# CLI: scaffold a research run, validate evidence, compute metrics.
# Usage:
#   python3 -m core.cli new --query "..." --country Afghanistan --cities Kabul,Kunduz
#   python3 -m core.cli crawl --run reports/<run>          # tieba + zhihu, no login
#   python3 -m core.cli crawl --query "阿富汗 民族" --platforms tieba
#   python3 -m core.cli validate reports/<run>/evidence.jsonl
#   python3 -m core.cli metrics reports/<run>/evidence.jsonl --coverage reports/<run>/coverage.json
from __future__ import annotations
import argparse, json, re, sys
from datetime import date
from pathlib import Path
from .query_planner import expand_queries, detect_topic
from .crawler_router import route, coverage_skeleton
from .evidence import load_jsonl, validate_record
from .metrics import compute_metrics
from .no_login import PLATFORMS as NO_LOGIN, crawl_all
from .search_ledger import SearchLedger

ROOT = Path(__file__).resolve().parent.parent


def slugify(text):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:60] or "research"


def cmd_new(args):
    cities = [c.strip() for c in args.cities.split(",") if c.strip()]
    run_id = f"{date.today().isoformat()}-{slugify(args.country + '-' + detect_topic(args.query))}"
    run_dir = ROOT / "reports" / run_id
    run_dir.mkdir(parents=True, exist_ok=True)
    run = {
        "research_run_id": run_id, "research_query": args.query,
        "target_country": args.country, "target_cities": cities,
        "traveler_profile": args.traveler, "date_range": args.date_range,
        "languages": args.languages.split(","), "research_depth": args.depth,
        "output_language": "zh-TW", "status": "scaffolded_not_executed",
        "database": "Google Drive: Travel-Intelligence-Agent-DB/01_runs/<research_run_id>/",
        "topic": detect_topic(args.query),
    }
    queries = expand_queries(args.query, args.country, cities,
                             languages=tuple(run["languages"]),
                             local_language=args.local_language)
    (run_dir / "run.json").write_text(json.dumps(run, ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "queries.json").write_text(json.dumps(queries, ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "coverage.json").write_text(
        json.dumps(coverage_skeleton(), ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "route.json").write_text(
        json.dumps(route(), ensure_ascii=False, indent=2), encoding="utf-8")
    (run_dir / "evidence.jsonl").touch()
    template = (ROOT / "templates" / "final_report.md").read_text(encoding="utf-8")
    (run_dir / "report.md").write_text(
        template.replace("{{RESEARCH_QUERY}}", args.query)
                .replace("{{RESEARCH_RUN_ID}}", run_id), encoding="utf-8")
    print(f"created {run_dir} with {len(queries)} expanded queries; status=scaffolded_not_executed")
    return 0


def cmd_crawl(args):
    platforms = [p.strip() for p in args.platforms.split(",") if p.strip()]
    unknown = [p for p in platforms if p not in NO_LOGIN]
    if unknown or not (args.query or args.run):
        print(f"no-login crawl covers {', '.join(NO_LOGIN)} and needs --query or --run")
        return 2
    run_dir = Path(args.run) if args.run else None
    run = json.loads((run_dir / "run.json").read_text(encoding="utf-8")) if run_dir else {}
    queries = args.query or [
        q["query"] for q in json.loads((run_dir / "queries.json").read_text(encoding="utf-8"))
        if q["language"] == "zh"][:args.max_queries]
    records, rows = crawl_all(platforms, queries, limit=args.limit,
                              country=args.country or run.get("target_country", ""),
                              run_id=run.get("research_run_id", ""))
    if not run_dir:
        print(json.dumps({"coverage": rows, "records": records}, ensure_ascii=False, indent=2))
        return 0
    evidence, cover = run_dir / "evidence.jsonl", run_dir / "coverage.json"
    known = {r["evidence_id"] for _, r in load_jsonl(evidence)} if evidence.exists() else set()
    new = [r for r in records if r["evidence_id"] not in known]
    with evidence.open("a", encoding="utf-8") as fh:
        fh.writelines(json.dumps(r, ensure_ascii=False) + "\n" for r in new)
    done = {row["platform"]: row for row in rows}
    kept = json.loads(cover.read_text(encoding="utf-8")) if cover.exists() else []
    kept = [done.pop(row["platform"], row) for row in kept] + list(done.values())
    cover.write_text(json.dumps(kept, ensure_ascii=False, indent=2), encoding="utf-8")
    ledger = SearchLedger(run_dir / "search_ledger.jsonl")
    for row in rows:
        for query in row["queries_run"]:
            hits = [r["topic_fields"] for r in records
                    if r["platform"] == row["platform"] and r["topic_fields"]["query"] == query]
            ledger.record(row["platform"], query, len(hits), sum(h["matches_query"] for h in hits),
                          status=row["status"], blocked_reason=row["blocked_reason"])
    for row in rows:
        print(f"{row['platform']}: {row['status']}, {row['attempted']} found, "
              f"{row['retrieved']} read in full, {row['relevant']} match the query"
              + (f"; {row['blocked_reason']}" if row["blocked_reason"] else ""))
    print(f"added {len(new)} new record(s) to {evidence}")
    return 0


def cmd_validate(args):
    bad = 0
    for lineno, record in load_jsonl(args.path):
        errors = validate_record(record)
        if errors:
            bad += 1
            print(f"line {lineno}: " + "; ".join(errors))
    print(f"validated {args.path}: {'OK' if bad == 0 else str(bad) + ' invalid record(s)'}")
    return 1 if bad else 0


def cmd_metrics(args):
    records = [r for _, r in load_jsonl(args.path)]
    coverage = None
    if args.coverage:
        coverage = json.loads(Path(args.coverage).read_text(encoding="utf-8"))
    print(json.dumps(compute_metrics(records, coverage=coverage), ensure_ascii=False, indent=2))
    return 0


def main(argv=None):
    p = argparse.ArgumentParser(prog="travel-intelligence-agent")
    sub = p.add_subparsers(dest="cmd", required=True)
    n = sub.add_parser("new")
    n.add_argument("--query", required=True)
    n.add_argument("--country", required=True)
    n.add_argument("--cities", default="")
    n.add_argument("--traveler", default="台灣護照持有人、自由行旅客")
    n.add_argument("--date-range", default="最近12個月，優先最近90天")
    n.add_argument("--languages", default="zh,en,ru")
    n.add_argument("--local-language", default=None)
    n.add_argument("--depth", default="Deep")
    n.set_defaults(fn=cmd_new)
    c = sub.add_parser("crawl")
    c.add_argument("--platforms", default=",".join(NO_LOGIN))
    c.add_argument("--query", action="append", help="repeat for several; default: the run's Chinese queries")
    c.add_argument("--run", default=None, help="run folder to write into; without it, print JSON")
    c.add_argument("--country", default="")
    c.add_argument("--limit", type=int, default=5, help="threads or articles per query")
    c.add_argument("--max-queries", type=int, default=4)
    c.set_defaults(fn=cmd_crawl)
    v = sub.add_parser("validate"); v.add_argument("path"); v.set_defaults(fn=cmd_validate)
    m = sub.add_parser("metrics"); m.add_argument("path")
    m.add_argument("--coverage", default=None); m.set_defaults(fn=cmd_metrics)
    args = p.parse_args(argv)
    return args.fn(args)


if __name__ == "__main__":
    sys.exit(main())
