#!/usr/bin/env python3
# Odyssey Eye MCP server (stdio, stdlib only).
# The user's own agent connects once and calls these tools automatically;
# no copy-paste prompt needed. See docs/AGENT_INTEGRATION.md.
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from core.query_planner import expand_queries, detect_topic
from core.crawler_router import route, coverage_skeleton
from core.evidence import validate_record
from core.metrics import compute_metrics
from core.no_login import PLATFORMS as NO_LOGIN, crawl_all
from core.verify import verify_run

TOOLS = [
    {"name": "odyssey_create_run",
     "description": "Create a research run scaffold: expanded multilingual queries, platform routing with session types, coverage skeleton. Call this first for any travel research question.",
     "inputSchema": {"type": "object", "required": ["query", "country"],
                     "properties": {"query": {"type": "string"}, "country": {"type": "string"},
                                    "cities": {"type": "array", "items": {"type": "string"}},
                                    "platforms": {"type": "array", "items": {"type": "string"}},
                                    "traveler_profile": {"type": "string"},
                                    "date_range": {"type": "string"},
                                    "local_language": {"type": "string"}}}},
    {"name": "odyssey_expand_queries",
     "description": "Expand a research question into zh/en/ru success/failure/negation queries.",
     "inputSchema": {"type": "object", "required": ["query", "country"],
                     "properties": {"query": {"type": "string"}, "country": {"type": "string"},
                                    "cities": {"type": "array", "items": {"type": "string"}}}}},
    {"name": "odyssey_route_platforms",
     "description": "Platform routing table: strategy A-D, adapter doc, auth/session type per platform.",
     "inputSchema": {"type": "object",
                     "properties": {"platforms": {"type": "array", "items": {"type": "string"}}}}},
    {"name": "odyssey_crawl_no_login",
     "description": "Crawl Baidu Tieba and Zhihu without any account: the opening post and first page of replies of Tieba threads, Zhihu column articles in full, other Zhihu pages as search summaries. Returns evidence records (excerpt_original is a short quote, topic_fields.text the complete text) and coverage rows. Send 1-3 short Chinese queries per call; each takes about 30 seconds.",
     "inputSchema": {"type": "object", "required": ["queries"],
                     "properties": {"queries": {"type": "array", "items": {"type": "string"}},
                                    "platforms": {"type": "array", "items": {"type": "string", "enum": list(NO_LOGIN)}},
                                    "country": {"type": "string"},
                                    "limit": {"type": "integer", "description": "threads or articles per query, default 3"}}}},
    {"name": "odyssey_validate_evidence",
     "description": "Validate one evidence record against the A-E grading schema. Missing fields must be null.",
     "inputSchema": {"type": "object", "required": ["record"],
                     "properties": {"record": {"type": "object"}}}},
    {"name": "odyssey_compute_metrics",
     "description": "Compute the 9 quantified crawler metrics from evidence records and coverage.",
     "inputSchema": {"type": "object", "required": ["records"],
                     "properties": {"records": {"type": "array"},
                                    "coverage": {"type": "array"}}}},
    {"name": "odyssey_verify_run",
     "description": "Pre-ship verification gate: grading, failure cases present, coverage honesty.",
     "inputSchema": {"type": "object", "required": ["records", "coverage"],
                     "properties": {"records": {"type": "array"},
                                    "coverage": {"type": "array"}}}},
]


def call_tool(name, args):
    if name == "odyssey_create_run":
        cities = args.get("cities") or []
        return {"research_query": args["query"], "target_country": args["country"],
                "target_cities": cities, "topic": detect_topic(args["query"]),
                "traveler_profile": args.get("traveler_profile", "台灣護照、自由行"),
                "date_range": args.get("date_range", "最近一年，優先 90 天"),
                "status": "scaffolded_not_executed",
                "database": "user's own Google Drive: Travel-Intelligence-Agent-DB/01_runs/",
                "queries": expand_queries(args["query"], args["country"], cities,
                                          local_language=args.get("local_language")),
                "route": route(args.get("platforms")),
                "coverage": coverage_skeleton(args.get("platforms")),
                "next_steps": ["crawl in 3 parallel lanes (chinese / meta social / forums+official)",
                               "tieba and zhihu: call odyssey_crawl_no_login, no account needed",
                               "record every query in search ledger",
                               "store evidence.jsonl in user's Drive run folder",
                               "verify with odyssey_verify_run before reporting"]}
    if name == "odyssey_expand_queries":
        return expand_queries(args["query"], args["country"], args.get("cities") or [])
    if name == "odyssey_route_platforms":
        return route(args.get("platforms"))
    if name == "odyssey_crawl_no_login":
        records, coverage = crawl_all(args.get("platforms") or NO_LOGIN, args["queries"],
                                      limit=args.get("limit", 3), country=args.get("country", ""))
        return {"records": records, "coverage": coverage}
    if name == "odyssey_validate_evidence":
        errors = validate_record(args["record"])
        return {"ok": not errors, "errors": errors}
    if name == "odyssey_compute_metrics":
        return compute_metrics(args["records"], coverage=args.get("coverage"))
    if name == "odyssey_verify_run":
        return verify_run(args["records"], args["coverage"])
    raise ValueError(f"unknown tool {name}")


def handle(msg):
    method, mid = msg.get("method"), msg.get("id")
    if method == "initialize":
        result = {"protocolVersion": "2024-11-05",
                  "capabilities": {"tools": {}},
                  "serverInfo": {"name": "odyssey-eye", "version": "1.1.0"}}
    elif method == "tools/list":
        result = {"tools": TOOLS}
    elif method == "tools/call":
        params = msg.get("params") or {}
        try:
            out = call_tool(params.get("name"), params.get("arguments") or {})
            result = {"content": [{"type": "text",
                                   "text": json.dumps(out, ensure_ascii=False)}],
                      "isError": False}
        except Exception as e:  # report, never crash the session
            result = {"content": [{"type": "text", "text": f"error: {e}"}],
                      "isError": True}
    elif method and method.startswith("notifications/"):
        return None
    else:
        return {"jsonrpc": "2.0", "id": mid,
                "error": {"code": -32601, "message": f"method not found: {method}"}}
    return {"jsonrpc": "2.0", "id": mid, "result": result}


def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        response = handle(json.loads(line))
        if response is not None:
            sys.stdout.write(json.dumps(response, ensure_ascii=False) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    main()
