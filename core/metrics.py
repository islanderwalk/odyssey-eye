# Quantified self-improvement metrics (spec section 4).
from __future__ import annotations
import statistics
from datetime import date
from .evidence import completeness, dedupe


def compute_metrics(records, coverage=None, retrieved_total=None,
                    regression=None, cost_usd=0.0, today=None):
    # records: evidence dicts. coverage: list of {platform, status, retrieved, relevant}
    # status: searched | inaccessible | not_applicable
    today = today or date.today()
    kept, dupes = dedupe(records)
    n = len(records)
    ages = []
    for r in kept:
        d = r.get("event_date") or r.get("published_date")
        if d:
            try:
                y, m, dd = (int(x) for x in str(d)[:10].split("-"))
                ages.append((today - date(y, m, dd)).days)
            except ValueError:
                pass
    cov = coverage or []
    applicable = [c for c in cov if c.get("status") != "not_applicable"]
    searched = [c for c in applicable if c.get("status") == "searched"]
    retrieved = retrieved_total if retrieved_total is not None else sum(c.get("retrieved", 0) for c in cov)
    return {
        "platform_coverage": round(len(searched) / len(applicable), 3) if applicable else None,
        "retrieval_success_rate": (
            round(sum(c.get("retrieved", 0) for c in searched) /
                  max(1, sum(c.get("attempted", c.get("retrieved", 0)) for c in searched)), 3)
            if searched else None),
        "relevant_evidence_yield": round(len(kept) / retrieved, 3) if retrieved else None,
        "first_hand_evidence_ratio": (
            round(sum(1 for r in kept if r.get("source_type") == "First-hand") / len(kept), 3)
            if kept else None),
        "extraction_completeness": (
            round(statistics.mean(completeness(r) for r in kept), 3) if kept else None),
        "duplicate_rate": round(len(dupes) / n, 3) if n else None,
        "evidence_freshness_median_age_days": int(statistics.median(ages)) if ages else None,
        "regression_pass_rate": (
            round(regression["passed"] / regression["total"], 3)
            if regression and regression.get("total") else None),
        "cost_per_evidence_usd": round(cost_usd / len(kept), 4) if kept else None,
        "evidence_count_independent": len(kept),
        "evidence_count_raw": n,
        "success_count": sum(1 for r in kept if r.get("outcome") == "Success"),
        "failure_count": sum(1 for r in kept if r.get("outcome") == "Failure"),
        "grade_counts": {g: sum(1 for r in kept if r.get("grade") == g) for g in "ABCDE"},
    }
