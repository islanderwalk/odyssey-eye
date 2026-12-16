#!/usr/bin/env python3
# Odyssey Eye local bridge: the web frontend talks to YOUR machine only.
#   python3 -m core.bridge            # http://127.0.0.1:8765
# Frontend POSTs a run; bridge expands queries, routes platforms, writes the
# run into ~/.odyssey-eye/queue/ for your agent to pick up, and streams
# progress events back so the page can show what is being crawled.
# Nothing leaves your machine except the agent's own authorized crawling.
import json, time
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from .query_planner import expand_queries, detect_topic
from .crawler_router import route

QUEUE = Path.home() / ".odyssey-eye" / "queue"


def build_run(payload):
    dest = payload.get("destination", "")
    query = payload.get("question", "")
    platforms = payload.get("platforms") or None
    run = {"research_query": query, "target_country": dest,
           "topic": detect_topic(query),
           "traveler_profile": payload.get("traveler", ""),
           "date_range": payload.get("range", ""),
           "research_depth": payload.get("depth", "Deep"),
           "status": "queued_for_agent",
           "queries": expand_queries(query, dest),
           "route": route(platforms)}
    QUEUE.mkdir(parents=True, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    path = QUEUE / f"run-{stamp}.json"
    path.write_text(json.dumps(run, ensure_ascii=False, indent=2), encoding="utf-8")
    run["queue_file"] = str(path)
    return run


def progress_events(run):
    yield {"stage": "expand", "message": f"展開 {len(run['queries'])} 組查詢（中／英／俄，成功＋失敗案例）"}
    for r in run["route"]:
        yield {"stage": "route", "platform": r["platform"],
               "message": f"{r['platform']}：策略 {'/'.join(r['strategy_order'])}，session={r['auth']}"}
    yield {"stage": "queued",
           "message": f"已寫入 agent queue：{run['queue_file']}，你的 agent 會接手三路平行爬取"}
    yield {"stage": "done", "message": "run 已建立。agent 執行後證據存入你自己的 Drive database。"}


class Handler(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()

    def do_GET(self):
        if self.path == "/health":
            body = json.dumps({"ok": True, "service": "odyssey-eye-bridge"}).encode()
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json"); self.end_headers()
            self.wfile.write(body)
        else:
            self.send_response(404); self._cors(); self.end_headers()

    def do_POST(self):
        if self.path != "/run":
            self.send_response(404); self._cors(); self.end_headers(); return
        payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        run = build_run(payload)
        self.send_response(200); self._cors()
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-cache"); self.end_headers()
        for event in progress_events(run):
            self.wfile.write(f"data: {json.dumps(event, ensure_ascii=False)}\n\n".encode())
            self.wfile.flush()
            time.sleep(0.35)  # readable pacing for the live console

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    print("Odyssey Eye bridge: http://127.0.0.1:8765 (Ctrl+C 停止)")
    HTTPServer(("127.0.0.1", 8765), Handler).serve_forever()
