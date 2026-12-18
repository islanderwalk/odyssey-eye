# Video spoken-content (口播) extraction for Odyssey Eye.
#
# Why this exists: keyword search over titles/body/comments misses facts that
# are only spoken inside a video. A traveller heard "iron pole on the Bamiyan
# road, foreigners kidnapped for ransom, hanged if unpaid" in a RedNote short
# video; 10 text keyword groups and 8x20 video titles found nothing because
# the claim lived only in the audio. Default crawl behaviour therefore
# includes the video tab + audio transcription, no reminder needed.
#
# Layering (honest about where this can run):
# - Cloud Worker: cannot log in to RedNote and cannot run Whisper within free
#   quotas. It only records video coverage as "phone_node_required".
# - Phone node (user IP/session): discovers video notes and returns note URLs
#   + metadata. It does NOT transcribe on-device by default (model size and
#   battery/thermal limits); it may optionally fetch platform subtitles.
# - Local agent pipeline (this module): downloads the lowest usable video
#   stream, extracts audio with ffmpeg, prefers platform subtitles, falls
#   back to faster-whisper locally. Free, no paid API.
#
# Licensing: written from scratch for this MIT repo. The parsing approach
# (reading the SSR-embedded initial state for stream URLs) follows the same
# public technique documented by MIT-licensed article-media-downloader
# (aga-j); no code copied. GPL-3.0 XHS-Downloader (JoeanAmier) was used only
# as a design reference; none of its code is vendored here.
from __future__ import annotations

import json
import re
import subprocess
from dataclasses import dataclass, field
from pathlib import Path

# Default-on: checking a platform means also crawling its video section.
VIDEO_SECTION_DEFAULT = True

# faster-whisper model sizes (approx download / RAM). "small" is the default
# balance for Chinese speech; "tiny"/"base" for weak machines, "medium" only
# when the user opts in. Models are cached locally, never committed to repo.
WHISPER_MODELS = {
    "tiny": {"download_mb": 75, "ram_mb": 400},
    "base": {"download_mb": 145, "ram_mb": 600},
    "small": {"download_mb": 488, "ram_mb": 1200},
    "medium": {"download_mb": 1530, "ram_mb": 3000},
}
DEFAULT_WHISPER_MODEL = "small"


@dataclass
class VideoNote:
    note_id: str
    url: str                      # must carry xsec_token for RedNote
    title: str | None = None
    author: str | None = None
    published_date: str | None = None
    duration_s: float | None = None
    stream_url: str | None = None     # lowest usable stream, audio is enough
    subtitle_url: str | None = None   # platform subtitle track if present


@dataclass
class TranscriptSegment:
    start_s: float
    end_s: float
    text: str
    # Whisper confidence proxy; low-confidence words must be flagged, never
    # silently presented as verbatim.
    avg_logprob: float | None = None

    @property
    def uncertain(self) -> bool:
        return self.avg_logprob is not None and self.avg_logprob < -0.8


@dataclass
class VideoCoverage:
    """Coverage-table fields for the video section of one platform run."""
    platform: str
    query_groups_run: int = 0
    video_titles_reviewed: int = 0
    videos_downloaded: int = 0
    videos_transcribed: int = 0
    subtitle_hits: int = 0          # platform subtitle used, no Whisper needed
    whisper_hits: int = 0
    keyword_hits: int = 0           # videos whose transcript matched a keyword
    failed: int = 0
    failure_reasons: list = field(default_factory=list)
    status: str = "planned"         # searched | phone_node_required | blocked | skipped_disabled

    def to_dict(self) -> dict:
        return {
            "platform": self.platform,
            "video_section": {
                "enabled_by_default": VIDEO_SECTION_DEFAULT,
                "status": self.status,
                "query_groups_run": self.query_groups_run,
                "video_titles_reviewed": self.video_titles_reviewed,
                "videos_downloaded": self.videos_downloaded,
                "videos_transcribed": self.videos_transcribed,
                "subtitle_hits": self.subtitle_hits,
                "whisper_hits": self.whisper_hits,
                "keyword_hits": self.keyword_hits,
                "failed": self.failed,
                "failure_reasons": self.failure_reasons,
            },
        }


_INITIAL_STATE_RE = re.compile(r"window\.__INITIAL_STATE__\s*=\s*")


def parse_initial_state(html: str) -> dict | None:
    """Extract the SSR-embedded JSON state from a note page, if present.

    Returns None when the page is a login wall / JS shell / security page;
    callers must record that as blocked, never as 'no video exists'.
    """
    m = _INITIAL_STATE_RE.search(html or "")
    if not m:
        return None
    # Brace-balanced scan: the state JSON contains nested objects and
    # "</script>"-like strings, so a non-greedy regex truncates it.
    start = html.find("{", m.end())
    if start < 0:
        return None
    depth, in_str, esc = 0, False, False
    end = None
    for i in range(start, len(html)):
        ch = html[i]
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                in_str = False
            continue
        if ch == '"':
            in_str = True
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                end = i + 1
                break
    if end is None:
        return None
    raw = html[start:end].replace("undefined", "null")
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return None


def _walk(obj):
    if isinstance(obj, dict):
        yield obj
        for v in obj.values():
            yield from _walk(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from _walk(v)


def extract_video_note(html: str, url: str) -> VideoNote | None:
    """Pull note metadata + lowest-bitrate stream + subtitle URL from state."""
    state = parse_initial_state(html)
    if not state:
        return None
    note_id = None
    m = re.search(r"/(?:discovery/item|explore)/([0-9a-fA-F]+)", url)
    if m:
        note_id = m.group(1)
    streams, subtitles, title, author = [], [], None, None
    for node in _walk(state):
        for key in ("masterUrl", "backupUrls", "url"):
            val = node.get(key)
            urls = val if isinstance(val, list) else [val]
            for u in urls:
                if isinstance(u, str) and (".mp4" in u or "video" in u):
                    # Prefer smallest file: some notes expose only an HD
                    # stream (145MB for 11min observed), so size, not
                    # bitrate label, decides. Callers should warn on size.
                    size = node.get("size") or node.get("avgBitrate") or 0
                    streams.append((size, u))
        for key in ("subtitleUrl", "subtitle_url", "srtUrl", "vttUrl"):
            if isinstance(node.get(key), str):
                subtitles.append(node[key])
        if title is None and isinstance(node.get("title"), str) and node.get("type") == "video":
            title = node["title"]
        if author is None and isinstance(node.get("nickname"), str):
            author = node["nickname"]
    if not streams:
        return None
    streams.sort(key=lambda s: s[0])  # audio is enough: lowest bitrate first
    return VideoNote(note_id=note_id or "", url=url, title=title, author=author,
                     stream_url=streams[0][1],
                     subtitle_url=subtitles[0] if subtitles else None)


def extract_audio(video_path: Path, audio_path: Path) -> Path:
    """ffmpeg: mono 16 kHz WAV, what Whisper wants. Raises on failure."""
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(video_path), "-vn", "-ac", "1",
         "-ar", "16000", str(audio_path)],
        check=True, capture_output=True, text=True)
    return audio_path


def parse_subtitles(text: str) -> list[TranscriptSegment]:
    """Parse SRT/WebVTT platform subtitles into timed segments (tier 1/2)."""
    segments = []
    blocks = re.split(r"\n\s*\n", (text or "").strip())
    ts_re = re.compile(
        r"(\d+):(\d+):(\d+)[.,](\d+)\s*-->\s*(\d+):(\d+):(\d+)[.,](\d+)")
    for block in blocks:
        m = ts_re.search(block)
        if not m:
            continue
        g = [int(x) for x in m.groups()]
        start = g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000
        end = g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000
        lines = [ln.strip() for ln in block[m.end():].splitlines()
                 if ln.strip() and not ln.strip().isdigit()]
        body = re.sub(r"<[^>]+>", "", " ".join(lines)).strip()
        if body:
            segments.append(TranscriptSegment(start, end, body))
    return segments


def transcribe_whisper(audio_path: Path, model: str = DEFAULT_WHISPER_MODEL,
                       language: str = "zh") -> list[TranscriptSegment]:
    """Tier 3: local faster-whisper. Imported lazily; absence is an honest
    failure reason for coverage, not a silent skip."""
    try:
        from faster_whisper import WhisperModel
    except ImportError as e:
        raise RuntimeError(
            "faster-whisper not installed (pip install faster-whisper); "
            "record as failed, do not claim video section searched") from e
    wm = WhisperModel(model, device="cpu", compute_type="int8")
    segs, _info = wm.transcribe(str(audio_path), language=language,
                                vad_filter=True)
    return [TranscriptSegment(s.start, s.end, s.text.strip(),
                              getattr(s, "avg_logprob", None)) for s in segs]


def search_transcript(segments: list[TranscriptSegment], keywords: list[str],
                      context_chars: int = 60) -> list[dict]:
    """Full-transcript keyword search (not just title/body/comments).

    Returns hits with timestamp, excerpt and uncertainty flag so a Whisper
    mis-hearing is never quoted as verbatim fact.
    """
    hits = []
    for seg in segments:
        for kw in keywords:
            idx = seg.text.find(kw)
            if idx >= 0:
                lo = max(0, idx - context_chars)
                hi = min(len(seg.text), idx + len(kw) + context_chars)
                hits.append({
                    "keyword": kw,
                    "start_s": round(seg.start_s, 1),
                    "end_s": round(seg.end_s, 1),
                    "excerpt": seg.text[lo:hi],
                    "uncertain": seg.uncertain,
                    "source": "video_spoken_transcript",
                })
    return hits


def transcript_evidence_record(note: VideoNote, hit: dict, run_id: str,
                               retrieved_at: str, grade: str = "D") -> dict:
    """Build an evidence record from a transcript hit.

    Spoken claims default to grade D (second-hand until corroborated): a
    guide/traveller *saying* something on camera is not proof it happened.
    Upgrade only with independent corroboration, per existing A-E rules.
    """
    return {
        "evidence_id": f"vid-{note.note_id}-{int(hit['start_s'])}",
        "platform": "xiaohongshu",
        "original_url": note.url,
        "published_date": note.published_date,
        "event_date": None,
        "retrieved_at": retrieved_at,
        "country": None,
        "city": None,
        "source_language": "zh",
        "excerpt_original": hit["excerpt"],
        "excerpt_translated": None,
        "source_type": "Second-hand",
        "outcome": "Unknown",
        "grade": grade,
        "verification_status": "unverified",
        "retrieval_method": "D authenticated + video transcript",
        "research_run_id": run_id,
        "topic_fields": {
            "content_kind": "video_spoken",
            "timestamp_s": hit["start_s"],
            "transcript_uncertain": hit["uncertain"],
            "video_title": note.title,
            "video_author": note.author,
        },
    }
