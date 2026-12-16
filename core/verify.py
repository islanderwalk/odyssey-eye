# Claim verification gates (integrated from Q q1 checks / q3 verify invariants).
# Run before a report ships: every important claim needs a traceable source,
# success and failure both searched, dates separated, no summary-as-verbatim.
from __future__ import annotations
from .evidence import validate_record, dedupe


def verify_run(records, coverage):
    problems = []
    kept, dupes = dedupe(records)
    for r in kept:
        for e in validate_record(r):
            problems.append(f"{r.get('evidence_id')}: {e}")
        if r.get("verification_status") == "seed_unverified" and r.get("grade") not in ("D", "E"):
            problems.append(f"{r.get('evidence_id')}: seed_unverified must grade D/E")
    outcomes = {r.get("outcome") for r in kept}
    if kept and "Failure" not in outcomes:
        problems.append("no failure case in evidence: confirm failure queries were run")
    searched = {c["platform"] for c in coverage if c.get("status") == "searched"}
    claimed = {r.get("platform") for r in kept}
    for p in claimed - searched:
        problems.append(f"evidence from {p} but coverage does not mark it searched")
    for c in coverage:
        if c.get("status") == "inaccessible" and not c.get("blocked_reason"):
            problems.append(f"{c['platform']}: inaccessible without blocked_reason")
    return {"ok": not problems, "problems": problems,
            "independent_evidence": len(kept), "duplicates": len(dupes)}
