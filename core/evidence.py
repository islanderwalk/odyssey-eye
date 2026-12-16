# Evidence records: grading A-E, dedupe, completeness.
# Missing fields stay null. Nothing is inferred to fill a gap.
from __future__ import annotations
import hashlib, json, re
from urllib.parse import urlparse, parse_qsl, urlencode

REQUIRED_FIELDS = [
    "evidence_id", "platform", "original_url", "published_date", "event_date",
    "retrieved_at", "country", "city", "source_language", "excerpt_original",
    "excerpt_translated", "source_type", "outcome", "grade",
    "verification_status", "retrieval_method", "research_run_id",
]
GRADES = {
    "A": "具體第一手實測：時間、地點、操作細節齊全，有可驗證圖片或紀錄",
    "B": "具體第一手實測，缺部分佐證",
    "C": "官方文件／機構聲明／專業來源：證明制度，不證明現場可行",
    "D": "二手、匿名轉述或缺細節的攻略",
    "E": "無法驗證、過時、內容農場或疑似 AI 生成",
}
OUTCOMES = {"Success", "Failure", "Partial", "Unknown"}
SOURCE_TYPES = {"First-hand", "Second-hand", "Official"}
# Legacy note: pre-2026-12-16 reports used A/B/C only. New runs use A-E;
# when citing a legacy case, restate its grade under this scale, do not copy it.


def canonical_url(url: str) -> str:
    if not url:
        return ""
    p = urlparse(url.strip())
    keep = [(k, v) for k, v in parse_qsl(p.query)
            if k not in {"utm_source", "utm_medium", "utm_campaign", "xsec_source"}]
    # xsec_token is kept: it is part of the verified access path for RedNote.
    return f"{p.scheme}://{p.netloc}{p.path.rstrip('/')}" + (f"?{urlencode(keep)}" if keep else "")


def dedupe_key(record: dict) -> str:
    # Same article reposted on several platforms = one independent evidence.
    basis = canonical_url(record.get("original_url") or "")
    if not basis:
        basis = re.sub(r"\s+", "", (record.get("excerpt_original") or ""))[:200]
    return hashlib.sha256(basis.encode("utf-8")).hexdigest()[:16]


def validate_record(record: dict) -> list:
    errors = []
    for f in REQUIRED_FIELDS:
        if f not in record:
            errors.append(f"missing field: {f} (use null, do not omit)")
    if record.get("grade") not in GRADES:
        errors.append(f"grade must be A-E, got {record.get('grade')!r}")
    if record.get("outcome") not in OUTCOMES:
        errors.append(f"outcome must be one of {sorted(OUTCOMES)}")
    if record.get("source_type") not in SOURCE_TYPES:
        errors.append(f"source_type must be one of {sorted(SOURCE_TYPES)}")
    if record.get("grade") in {"A", "B"} and record.get("source_type") != "First-hand":
        errors.append("grade A/B requires source_type=First-hand")
    if record.get("grade") == "A" and not (record.get("event_date") and record.get("city")):
        errors.append("grade A requires event_date and city")
    if not record.get("original_url"):
        errors.append("original_url is required for traceability (null only if truly none, then grade <= D)")
        if record.get("grade") in {"A", "B", "C"}:
            errors.append("no original_url -> grade cannot exceed D")
    return errors


def completeness(record: dict) -> float:
    filled = sum(1 for f in REQUIRED_FIELDS if record.get(f) not in (None, "", []))
    return round(filled / len(REQUIRED_FIELDS), 3)


def load_jsonl(path):
    records = []
    with open(path, encoding="utf-8") as fh:
        for i, line in enumerate(fh, 1):
            line = line.strip()
            if line:
                records.append((i, json.loads(line)))
    return records


def dedupe(records):
    seen, kept, dupes = {}, [], []
    for r in records:
        k = dedupe_key(r)
        if k in seen:
            dupes.append(r)
        else:
            seen[k] = r
            kept.append(r)
    return kept, dupes
