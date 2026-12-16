# Self-improvement loop (spec section 09).
# Diagnose -> minimal repro -> fix on branch -> tests -> diff/changelog/PR.
# Never weaken access controls or verification standards to raise yield.
from __future__ import annotations
from collections import Counter


def analyze_run_logs(logs):
    # logs: [{platform, http_status, auth_status, selector_failures,
    #         pagination_ok, empty, duplicates, retrieved, relevant, cost_usd}]
    issues = []
    by_platform = {}
    for log in logs:
        by_platform.setdefault(log.get("platform", "unknown"), []).append(log)
    for platform, rows in sorted(by_platform.items()):
        statuses = Counter(r.get("http_status") for r in rows)
        retrieved = sum(r.get("retrieved", 0) for r in rows)
        relevant = sum(r.get("relevant", 0) for r in rows)
        if any((r.get("http_status") or 0) in (401, 403, 429) for r in rows):
            issues.append({"platform": platform, "kind": "access_or_rate_limit",
                           "detail": f"statuses={dict(statuses)}; stop that scope, do not retry around it",
                           "action": "record blocked_reason, switch to another authorized source"})
        if any(r.get("auth_status") == "login_page_only" for r in rows):
            issues.append({"platform": platform, "kind": "auth_not_verified",
                           "detail": "only login-page HTML obtained; login is NOT proven",
                           "action": "verify login away from target page before reporting a dropped login"})
        if any(r.get("selector_failures") for r in rows):
            issues.append({"platform": platform, "kind": "selector_failure",
                           "detail": "page schema may have changed",
                           "action": "minimal repro -> check adapter + upstream docs -> fix on branch -> regression test"})
        if retrieved and relevant / retrieved < 0.05:
            issues.append({"platform": platform, "kind": "low_yield",
                           "detail": f"relevant {relevant}/{retrieved}",
                           "action": "tighten query planner terms for this platform; do not lower evidence bar"})
        if any(r.get("empty") for r in rows) and retrieved == 0:
            issues.append({"platform": platform, "kind": "empty_result",
                           "detail": "empty is a result about this route only, not proof nothing exists",
                           "action": "try alternate spelling/language/strategy once, then record inaccessible/empty honestly"})
    return issues


def improvement_report(logs, metrics):
    issues = analyze_run_logs(logs)
    lines = ["# Crawler Performance / Self-Improvement Report", "",
             "## Metrics", ""]
    for k, v in metrics.items():
        lines.append(f"- {k}: {v}")
    lines += ["", "## Issues found", ""]
    if not issues:
        lines.append("- none recorded")
    for i in issues:
        lines.append(f"- [{i['platform']}] {i['kind']}: {i['detail']} -> {i['action']}")
    lines += ["", "## Fix protocol", "",
              "1. Minimal repro. 2. Check existing code + upstream docs. "
              "3. Fix on a branch. 4. Unit + integration + regression tests. "
              "5. Compare completeness before/after. 6. Diff + changelog + PR. "
              "7. Merge only after tests and review. "
              "Never bypass access control or lower verification standards.", ""]
    return "\n".join(lines)
