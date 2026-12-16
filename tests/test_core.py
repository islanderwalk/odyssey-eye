import unittest
from core.query_planner import expand_queries, detect_topic
from core.evidence import validate_record, dedupe, completeness
from core.metrics import compute_metrics
from core.crawler_router import route, coverage_skeleton
from core.self_improvement import analyze_run_logs

BASE = {
    "evidence_id": "ev1", "platform": "facebook",
    "original_url": "https://facebook.com/groups/x/permalink/1/",
    "published_date": "2026-07-01", "event_date": "2026-06-20",
    "retrieved_at": "2026-12-16T00:00:00+08:00", "country": "Afghanistan",
    "city": "Mazar-i-Sharif", "source_language": "en",
    "excerpt_original": "withdrew cash with Revolut Visa", "excerpt_translated": None,
    "source_type": "First-hand", "outcome": "Success", "grade": "B",
    "verification_status": "verified", "retrieval_method": "D connector",
    "research_run_id": "test-run",
}


class TestQueryPlanner(unittest.TestCase):
    def test_atm_topic_wins_over_visa_word(self):
        self.assertEqual(detect_topic("台灣 Visa 信用卡能否在 ATM 提款"), "atm")

    def test_expansion_has_success_and_failure(self):
        qs = expand_queries("阿富汗 ATM 提款", "Afghanistan", ["Kabul"])
        intents = {q["intent"] for q in qs}
        self.assertTrue({"base", "success", "failure"} <= intents)
        self.assertTrue(any("Kabul" in q["query"] for q in qs))


class TestEvidence(unittest.TestCase):
    def test_valid_record(self):
        self.assertEqual(validate_record(BASE), [])

    def test_grade_a_needs_event_date_and_city(self):
        r = dict(BASE, grade="A", event_date=None)
        self.assertTrue(any("grade A" in e for e in validate_record(r)))

    def test_no_url_caps_grade(self):
        r = dict(BASE, original_url=None, grade="B")
        self.assertTrue(any("cannot exceed D" in e for e in validate_record(r)))

    def test_dedupe_repost(self):
        kept, dupes = dedupe([BASE, dict(BASE, evidence_id="ev2", platform="threads")])
        self.assertEqual((len(kept), len(dupes)), (1, 1))

    def test_completeness(self):
        self.assertGreater(completeness(BASE), 0.8)


class TestMetricsRouterImprovement(unittest.TestCase):
    def test_metrics(self):
        cov = [{"platform": "facebook", "status": "searched", "attempted": 10,
                "retrieved": 10, "relevant": 1},
               {"platform": "xiaohongshu", "status": "inaccessible", "attempted": 5,
                "retrieved": 0, "relevant": 0}]
        m = compute_metrics([BASE], coverage=cov)
        self.assertEqual(m["platform_coverage"], 0.5)
        self.assertEqual(m["first_hand_evidence_ratio"], 1.0)
        self.assertEqual(m["success_count"], 1)

    def test_route_unknown_platform_flagged(self):
        plan = route(["facebook", "nope"])
        self.assertEqual(plan[1]["status"], "unknown_platform")
        self.assertEqual(len(coverage_skeleton(["facebook"])), 1)

    def test_rate_limit_issue(self):
        issues = analyze_run_logs([{"platform": "facebook", "http_status": 429,
                                    "retrieved": 0, "relevant": 0}])
        self.assertEqual(issues[0]["kind"], "access_or_rate_limit")


if __name__ == "__main__":
    unittest.main()
