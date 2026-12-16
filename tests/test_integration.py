import tempfile, unittest
from pathlib import Path
from core.queue_state import Queue
from core.search_ledger import SearchLedger
from core.telemetry import Throttle
from core.verify import verify_run
from tests.test_core import BASE


class TestIntegration(unittest.TestCase):
    def test_queue_blocked_is_terminal(self):
        with tempfile.TemporaryDirectory() as d:
            q = Queue(Path(d) / "q.json")
            q.add("n1"); q.add("n1")  # dedupe
            q.claim("n1"); q.finish("n1", "blocked", "security restriction")
            with self.assertRaises(ValueError):
                q.claim("n1")
            self.assertEqual(q.summary()["blocked"], 1)

    def test_ledger_coverage(self):
        with tempfile.TemporaryDirectory() as d:
            led = SearchLedger(Path(d) / "ledger.jsonl")
            led.record("facebook", "kabul atm", 10, 2)
            led.record("xiaohongshu", "阿富汗取現", 0, 0,
                       status="inaccessible", blocked_reason="login required")
            cov = led.coverage()
            self.assertEqual(cov["facebook"]["relevant"], 2)
            self.assertEqual(cov["xiaohongshu"]["statuses"], ["inaccessible"])

    def test_throttle_stops_on_429(self):
        t = Throttle()
        t.on_error(429)
        self.assertTrue(t.stopped)
        with self.assertRaises(RuntimeError):
            t.wait(sleeper=lambda s: None)

    def test_verify_flags_missing_failure_and_coverage(self):
        cov = [{"platform": "reddit", "status": "searched"}]
        result = verify_run([BASE], cov)
        self.assertFalse(result["ok"])
        self.assertTrue(any("failure" in p for p in result["problems"]))
        self.assertTrue(any("coverage" in p for p in result["problems"]))


if __name__ == "__main__":
    unittest.main()
