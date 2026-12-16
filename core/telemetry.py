# Adaptive throttle + telemetry (integrated from Q q6 history-crawl telem.py).
# Slow down on errors, never speed up past the base interval, and stop the
# scope on rate-limit / access signals instead of routing around them.
from __future__ import annotations
import time


class Throttle:
    def __init__(self, base_interval=2.0, max_interval=60.0):
        self.base = base_interval
        self.max = max_interval
        self.interval = base_interval
        self.stopped = False
        self.stop_reason = None

    def on_success(self):
        self.interval = max(self.base, self.interval * 0.9)

    def on_error(self, http_status=None):
        if http_status in (401, 403, 429):
            self.stopped = True
            self.stop_reason = f"http_{http_status}: stop this scope, do not retry around it"
            return
        self.interval = min(self.max, self.interval * 2)

    def wait(self, sleeper=time.sleep):
        if self.stopped:
            raise RuntimeError(self.stop_reason)
        sleeper(self.interval)


class Telemetry:
    def __init__(self):
        self.events = []

    def log(self, platform, action, ok, detail=None):
        self.events.append({"platform": platform, "action": action,
                            "ok": ok, "detail": detail})

    def summary(self):
        out = {}
        for e in self.events:
            s = out.setdefault(e["platform"], {"total": 0, "ok": 0})
            s["total"] += 1; s["ok"] += int(e["ok"])
        return out
