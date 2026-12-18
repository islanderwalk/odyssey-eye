import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from core.video_transcript import (
    VIDEO_SECTION_DEFAULT, VideoCoverage, extract_video_note,
    parse_initial_state, parse_subtitles, search_transcript,
    transcript_evidence_record, TranscriptSegment)

_STATE = {"note": {"noteDetailMap": {"abc123": {"note": {
    "type": "video", "title": "喀布尔到巴米扬",
    "user": {"nickname": "啊聪"},
    "video": {"media": {"stream": {"h264": [
        {"bitrate": 800000, "size": 90000000, "masterUrl": "https://cdn.example/v_high.mp4"},
        {"bitrate": 200000, "size": 20000000, "masterUrl": "https://cdn.example/v_low.mp4"}]}},
        "subtitleUrl": "https://cdn.example/sub.srt"}}}}}}
HTML = ("<html><script>window.__INITIAL_STATE__="
        + json.dumps(_STATE, ensure_ascii=False) + "</script></html>")

URL = "https://www.rednote.com/discovery/item/abc123?xsec_token=TEST&xsec_source="


class TestVideoTranscript(unittest.TestCase):
    def test_default_on(self):
        self.assertTrue(VIDEO_SECTION_DEFAULT)

    def test_parse_state_and_lowest_stream(self):
        self.assertIsNotNone(parse_initial_state(HTML))
        note = extract_video_note(HTML, URL)
        self.assertEqual(note.note_id, "abc123")
        self.assertEqual(note.stream_url, "https://cdn.example/v_low.mp4")
        self.assertEqual(note.subtitle_url, "https://cdn.example/sub.srt")
        self.assertEqual(note.author, "啊聪")

    def test_login_wall_is_none_not_empty(self):
        self.assertIsNone(parse_initial_state("<html>login</html>"))
        self.assertIsNone(extract_video_note("<html>login</html>", URL))

    def test_subtitle_parse_and_keyword_hit_with_timestamp(self):
        srt = ("1\n00:01:10,000 --> 00:01:16,500\n"
               "导游说以前这根铁杆绑过外国人要赎金\n\n"
               "2\n00:01:17,000 --> 00:01:20,000\n不给钱就吊死在杆子上\n")
        segs = parse_subtitles(srt)
        self.assertEqual(len(segs), 2)
        hits = search_transcript(segs, ["铁杆", "赎金", "吊死", "不存在的词"])
        self.assertEqual({h["keyword"] for h in hits}, {"铁杆", "赎金", "吊死"})
        self.assertEqual(hits[0]["start_s"], 70.0)
        self.assertFalse(hits[0]["uncertain"])

    def test_uncertain_flag_and_evidence_grade_d(self):
        seg = TranscriptSegment(5.0, 9.0, "好像说铁杆绑人", avg_logprob=-1.2)
        hits = search_transcript([seg], ["铁杆"])
        self.assertTrue(hits[0]["uncertain"])
        note = extract_video_note(HTML, URL)
        rec = transcript_evidence_record(note, hits[0], "run1", "2026-12-18")
        self.assertEqual(rec["grade"], "D")
        self.assertEqual(rec["topic_fields"]["content_kind"], "video_spoken")
        self.assertTrue(rec["topic_fields"]["transcript_uncertain"])

    def test_coverage_fields(self):
        cov = VideoCoverage(platform="xiaohongshu", status="searched",
                            query_groups_run=8, video_titles_reviewed=160,
                            videos_downloaded=3, videos_transcribed=3,
                            keyword_hits=0, failed=1,
                            failure_reasons=["one note: login wall"])
        d = cov.to_dict()["video_section"]
        self.assertTrue(d["enabled_by_default"])
        self.assertEqual(d["videos_transcribed"], 3)
        self.assertEqual(d["failure_reasons"], ["one note: login wall"])


if __name__ == "__main__":
    unittest.main()
