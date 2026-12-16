# Search ledger (integrated from Rednote-agent xhs/search_ledger.py concept).
# Proves coverage: every query actually run, per platform, with yield.
# A platform with no ledger entries was not searched, whatever the report says.
from __future__ import annotations
import json
from datetime import datetime, timezone
from pathlib import Path


class SearchLedger:
    def __init__(self, path):
        self.path = Path(path)
        self.entries = []
        if self.path.exists():
            self.entries = [json.loads(l) for l in
                            self.path.read_text(encoding="utf-8").splitlines() if l.strip()]

    def record(self, platform, query, retrieved, relevant, status="searched",
               blocked_reason=None):
        entry = {"platform": platform, "query": query, "retrieved": retrieved,
                 "relevant": relevant, "status": status,
                 "blocked_reason": blocked_reason,
                 "at": datetime.now(timezone.utc).isoformat()}
        self.entries.append(entry)
        with self.path.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(entry, ensure_ascii=False) + "\n")
        return entry

    def coverage(self):
        out = {}
        for e in self.entries:
            c = out.setdefault(e["platform"], {"queries": 0, "retrieved": 0,
                                               "relevant": 0, "statuses": set()})
            c["queries"] += 1; c["retrieved"] += e["retrieved"]
            c["relevant"] += e["relevant"]; c["statuses"].add(e["status"])
        for c in out.values():
            c["statuses"] = sorted(c["statuses"])
        return out
