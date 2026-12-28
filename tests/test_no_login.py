import io, json, unittest, urllib.error
from pathlib import Path
from unittest import mock
from core import no_login, tieba
from core.crawler_router import PLATFORMS, route
from core.evidence import validate_record
from core.verify import verify_run

ROOT = Path(__file__).resolve().parent.parent


def refused(code=403):
    return urllib.error.HTTPError("https://example.invalid", code, "refused", {}, io.BytesIO())


def reply(data):
    """A Tieba app reply: field 2 holds the data message."""
    return tieba.encode({2: data})


def join(*messages):
    return b"".join(messages)


def field(num, message):
    """One nested message, so a repeated field can be built by joining."""
    raw = tieba.encode(message)
    return tieba._varint(num << 3 | 2) + tieba._varint(len(raw)) + raw


class TestTiebaReader(unittest.TestCase):
    def test_search_signs_the_request_and_reads_hits(self):
        body = json.dumps({"no": 0, "data": {"post_list": [
            {"tid": "123", "title": "標題", "content": "內文", "forum_name": "歷史",
             "create_time": 1728057600, "user": {"show_nickname": "暱稱"}}]}}).encode()
        with mock.patch.object(tieba, "_open", return_value=body) as opened:
            hits = tieba.search("阿富汗 民族", limit=10)
        # Signature computed with the original aiotieba code for the same request.
        self.assertIn("sign=330d233b7bbeeebdbde0c28cfd074938", opened.call_args.args[0])
        self.assertEqual(hits, [{
            "tid": 123, "url": "https://tieba.baidu.com/p/123", "title": "標題", "text": "內文",
            "forum": "歷史", "published": "2024-10-05", "author": "暱稱"}])

    def test_thread_reads_floors_and_nested_replies(self):
        user = lambda uid, name: field(13, {2: uid, 4: name})
        nested = {15: {2: {3: 1728144000, 4: 8, 2: {1: 0, 2: "樓中樓"}}}}
        data = join(
            field(2, {2: "阿富汗"}), field(3, {3: 1, 5: 2}),
            field(8, {3: "帖子標題", 4: 74, 45: 1728057600, 18: {2: 7}}),
            user(7, "樓主"), user(8, "回覆者"),
            field(6, {3: 1, 4: 1728057600, 19: 7, 5: {1: 0, 2: "第一樓"}}),
            field(6, {3: 2, 4: 1728057600, 19: 8, 5: {1: 3, 2: "圖片網址不算文字"}, **nested}))
        raw = tieba._varint(2 << 3 | 2) + tieba._varint(len(data)) + data
        with mock.patch.object(tieba, "_open", return_value=raw):
            page = tieba.thread(123)
        self.assertEqual((page["title"], page["forum"], page["published"], page["author"]),
                         ("帖子標題", "阿富汗", "2024-10-05", "樓主"))
        self.assertEqual((page["reply_num"], page["page"], page["pages"]), (74, 1, 2))
        first, second = page["floors"]
        self.assertEqual((first["floor"], first["text"], first["is_starter"]), (1, "第一樓", True))
        self.assertEqual((second["text"], second["images"], second["is_starter"]), ("", 1, False))
        self.assertEqual(second["replies"],
                         [{"published": "2024-10-06", "author": "回覆者", "text": "樓中樓"}])

    def test_error_reply_and_web_page_are_not_data(self):
        for raw, words in ((tieba.encode({1: {1: 4, 2: "贴子可能已被删除"}}), "贴子可能已被删除"),
                           ("<!DOCTYPE html><title>百度安全验证</title>".encode(), "not Tieba data"),
                           (b"", "not Tieba data")):
            with mock.patch.object(tieba, "_open", return_value=raw):
                with self.assertRaisesRegex(tieba.TiebaError, words):
                    tieba.thread(1)
        with mock.patch.object(tieba, "_open", return_value=b"<html>"):
            with self.assertRaisesRegex(tieba.TiebaError, "not Tieba data"):
                tieba.search("x")


class TestNoLoginCrawl(unittest.TestCase):
    def setUp(self):
        gap = mock.patch.object(no_login, "ENGINE_GAP", 0)
        gap.start()
        self.addCleanup(gap.stop)

    PAGE = ("<a href=\"//duckduckgo.com/l/?uddg=https%3A%2F%2Ftieba.baidu.com%2Fp%2F55&amp;rut=1\" "
            "class='result-link'>阿富汗吧</a><td class='result-snippet'>民族 摘要</td>"
            "<a href=\"//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com%2F&amp;rut=1\" "
            "class='result-link'>別站</a>")

    def test_refused_method_does_not_stop_the_platform(self):
        with mock.patch.object(tieba, "search", side_effect=refused()), \
                mock.patch.object(no_login, "fetch", return_value=self.PAGE):
            records, row = no_login.crawl("tieba", ["阿富汗 民族"], country="Afghanistan", pause=0)
        self.assertEqual([r["original_url"] for r in records], ["https://tieba.baidu.com/p/55"])
        self.assertEqual((row["status"], row["attempted"], row["retrieved"], row["relevant"]),
                         ("searched", 1, 0, 1))
        self.assertIn("HTTP 403", row["blocked_reason"])
        self.assertEqual(validate_record(records[0]), [])

    def test_all_methods_refused_is_reported_with_the_reason(self):
        with mock.patch.object(tieba, "search", side_effect=refused(429)), \
                mock.patch.object(no_login, "fetch", side_effect=refused(429)):
            records, row = no_login.crawl("tieba", ["阿富汗"], pause=0)
        self.assertEqual((records, row["status"]), ([], "inaccessible"))
        self.assertIn("HTTP 429", row["blocked_reason"])
        self.assertTrue(verify_run(records, [row])["ok"])

    def test_no_query_is_reported_with_the_reason(self):
        records, row = no_login.crawl("tieba", [])
        self.assertEqual((records, row["status"], row["queries_run"]), ([], "inaccessible", []))
        self.assertIn("查詢字", row["blocked_reason"])

    def test_challenge_page_names_the_engine_and_the_next_engine_runs(self):
        feed = ("<rss><item><title>阿富汗 民族</title><link>https://zhuanlan.zhihu.com/p/5</link>"
                "<description>摘要</description></item></rss>")
        page = lambda url: feed if "bing.com" in url else "<html>Unfortunately, bots use DuckDuckGo too"
        with mock.patch.object(no_login, "fetch", side_effect=page):
            self.assertEqual([h["url"] for h in no_login.site_search("zhihu", "阿富汗 民族")],
                             ["https://zhuanlan.zhihu.com/p/5"])
            with self.assertRaisesRegex(no_login.Refused, "DuckDuckGo 要求驗證"):
                no_login.site_search("tieba", "阿富汗 民族")

    def test_deleted_thread_keeps_the_search_text(self):
        hit = {"tid": 9, "url": "https://tieba.baidu.com/p/9", "title": "阿富汗", "text": "原句",
               "forum": "歷史", "published": "2024-10-05", "author": None}
        with mock.patch.object(tieba, "search", return_value=[hit]), \
                mock.patch.object(tieba, "thread", side_effect=tieba.TiebaError("已被删除 (4)")):
            records, row = no_login.crawl("tieba", ["阿富汗"], pause=0)
        self.assertEqual(records[0]["excerpt_original"], "原句")
        self.assertEqual((records[0]["topic_fields"]["full_text"], row["retrieved"]), (False, 0))
        self.assertIn("已被删除", records[0]["topic_fields"]["note"])
        self.assertIsNone(records[0]["topic_fields"]["text"])

    def test_column_article_replaces_its_own_summary(self):
        item = {"type": "article", "id": 77, "title": "哈扎拉人", "created": 1728057600,
                "url": "https://zhuanlan.zhihu.com/p/77", "author": {"name": "作者"},
                "content": "<p>阿富汗的民族</p><p>第二段&amp;結尾</p>"}
        other = {**item, "id": 78, "title": "無關", "content": "<p>別的</p>"}
        summary = [{"url": "https://zhuanlan.zhihu.com/p/77", "title": "哈扎拉人", "text": "民族…"}]
        search = lambda site, *_: ([{"url": "https://www.zhihu.com/column/c_1"}]
                                   if site == "zhihu_column" else summary)
        with mock.patch.object(no_login, "site_search", side_effect=search), \
                mock.patch.object(no_login, "fetch", return_value=json.dumps({"data": [item, other]})):
            records, row = no_login.crawl("zhihu", ["阿富汗 民族"], pause=0)
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["excerpt_original"], "阿富汗的民族\n第二段&結尾")
        self.assertEqual((records[0]["published_date"], row["retrieved"]), ("2024-10-05", 1))

    def test_refused_column_does_not_cost_the_others(self):
        item = {"type": "article", "id": 77, "title": "阿富汗", "created": 1728057600,
                "url": "https://zhuanlan.zhihu.com/p/77", "content": "<p>民族</p>"}
        columns = [{"url": f"https://www.zhihu.com/column/{c}"} for c in ("c_1", "c_2", "c_3")]
        pages = [refused(), json.dumps({"data": [item]}), refused()]
        search = lambda site, *_: columns if site == "zhihu_column" else []
        with mock.patch.object(no_login, "site_search", side_effect=search), \
                mock.patch.object(no_login, "fetch", side_effect=pages):
            records, row = no_login.crawl("zhihu", ["阿富汗 民族"], pause=0)
        self.assertEqual([r["original_url"] for r in records], ["https://zhuanlan.zhihu.com/p/77"])
        self.assertEqual((row["status"], row["retrieved"]), ("searched", 1))
        self.assertIn("2 個專欄讀不到（HTTP 403", row["blocked_reason"])

    def test_long_text_is_cut_around_the_match(self):
        text = "前" * 5000 + "民族" + "後" * 5000
        cut = no_login._excerpt(text, "民族")
        self.assertIn("民族", cut)
        self.assertEqual((cut[0], cut[-1], len(cut)), ("…", "…", no_login.EXCERPT + 2))

    def test_long_post_keeps_its_complete_text(self):
        text = "前" * 5000 + "民族" + "後" * 5000
        hit = {"tid": 9, "url": "https://tieba.baidu.com/p/9", "title": "阿富汗", "text": "摘要",
               "forum": "歷史", "published": "2024-10-05", "author": None}
        page = {"title": "阿富汗", "published": "2024-10-05", "author": "樓主", "reply_num": 0,
                "pages": 1, "floors": [{"floor": 1, "text": text, "replies": []}]}
        with mock.patch.object(tieba, "search", return_value=[hit]), \
                mock.patch.object(tieba, "thread", return_value=page):
            records, _ = no_login.crawl("tieba", ["民族"], pause=0)
        self.assertEqual(len(records[0]["excerpt_original"]), no_login.EXCERPT + 2)
        self.assertEqual(records[0]["topic_fields"]["text"], text)


class TestRouting(unittest.TestCase):
    def test_no_login_routes_have_a_runner(self):
        for row in route(["tieba", "zhihu"]):
            self.assertEqual(row["auth"], "none")
            self.assertIn(f"--platforms {row['platform']}", row["runner"])
        self.assertIsNone(route(["facebook"])[0]["runner"])

    def test_every_adapter_document_exists(self):
        for name, info in PLATFORMS.items():
            self.assertTrue((ROOT / info["adapter"]).is_file(), name)


if __name__ == "__main__":
    unittest.main()
