# Generic crawl queue (integrated from Rednote-agent xhs/queue_state.py concept).
# States: pending -> running -> done | blocked | failed. Blocked is terminal
# for that route (access control / rate limit): never auto-retry around it.
from __future__ import annotations
import json
from pathlib import Path

STATES = {"pending", "running", "done", "blocked", "failed"}


class Queue:
    def __init__(self, path):
        self.path = Path(path)
        self.items = {}
        if self.path.exists():
            self.items = json.loads(self.path.read_text(encoding="utf-8"))

    def add(self, item_id, payload=None):
        if item_id not in self.items:  # dedupe on id, e.g. note_id / post_id
            self.items[item_id] = {"state": "pending", "attempts": 0,
                                   "payload": payload or {}, "error": None}
        return self.items[item_id]

    def claim(self, item_id):
        it = self.items[item_id]
        if it["state"] not in {"pending", "failed"}:
            raise ValueError(f"cannot claim {item_id} in state {it['state']}")
        it["state"] = "running"; it["attempts"] += 1
        return it

    def finish(self, item_id, state, error=None):
        if state not in {"done", "blocked", "failed"}:
            raise ValueError(state)
        it = self.items[item_id]
        it["state"] = state; it["error"] = error
        return it

    def summary(self):
        out = {s: 0 for s in STATES}
        for it in self.items.values():
            out[it["state"]] += 1
        return out

    def save(self):
        self.path.write_text(json.dumps(self.items, ensure_ascii=False, indent=2),
                             encoding="utf-8")
