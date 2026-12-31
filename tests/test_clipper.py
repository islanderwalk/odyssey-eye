"""Safari 剪報：腳本的標頭、讀貼文的函式、雲端的接點。資料全部是編的，不連網路。"""
import json, re, shutil, subprocess, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = (ROOT / "app/safari/odyssey.user.js").read_text(encoding="utf-8")
WORKER = (ROOT / "worker/src/clip.js").read_text(encoding="utf-8")
CDN = "https://scontent.cdninstagram.com/v/"


def node(expression, data=None):
    """Run one expression against the functions the script exports."""
    code = ("const m=require(process.argv[1]),d=JSON.parse(process.argv[2]);"
            "process.stdout.write(JSON.stringify(" + expression + "))")
    out = subprocess.run(["node", "-e", code, str(ROOT / "app/safari/odyssey.user.js"), json.dumps(data)],
                         capture_output=True, text=True, check=True, timeout=30)
    return json.loads(out.stdout)


def picture(name, sizes):
    return {"original_width": 1440, "original_height": 1800, "accessibility_caption": "alt " + name,
            "image_versions2": {"candidates": [dict(url=f"{CDN}{name}_n.jpg?stp={stp}", **size) for stp, size in sizes]}}


class TestScript(unittest.TestCase):
    def test_header(self):
        head = re.search(r"// ==UserScript==(.*?)// ==/UserScript==", SCRIPT, re.S)[1]
        lines = re.findall(r"@(\S+)[ \t]+(.+)", head)
        self.assertEqual([v for k, v in lines if k == "match"], ["https://www.instagram.com/*", "__HOME__/*"])
        self.assertEqual([v for k, v in lines if k == "grant"], ["GM.xmlHttpRequest"])
        self.assertIn(("updateURL", "__HOME__/odyssey.meta.js"), lines)
        self.assertIn("@noframes", head)
        self.assertEqual(dict(lines)["version"], re.search(r"VERSION = '([\d.]+)'", SCRIPT)[1])

    def test_reads_no_credentials(self):
        for word in ("document.cookie", "localStorage", "sessionStorage", "indexedDB", "password", "x-csrftoken"):
            self.assertNotIn(word, SCRIPT)

    def test_address_is_never_written_down(self):
        """The key in the address opens the user's own database; only the placeholder belongs here."""
        for path in ROOT.rglob("*"):
            if path.is_file() and path.suffix in {".js", ".md", ".html", ".toml", ".py", ".json", ".sql"} \
                    and not {".git", "node_modules", "reports"} & set(path.parts):
                found = re.search(r"workers\.dev/s/[\w-]{12,}", path.read_text(encoding="utf-8"))
                self.assertIsNone(found, path)


@unittest.skipUnless(shutil.which("node"), "needs node")
class TestReading(unittest.TestCase):
    def test_which_post(self):
        paths = ["/p/AbCdEfGhIjK/", "/some.one/reel/AbCdEfGhIjK/?hl=zh-tw", "/reels/AbCdEfGhIjK/", "/some.one/", "/explore/", ""]
        self.assertEqual(node("d.map(m.codeOf)", paths), ["AbCdEfGhIjK"] * 3 + [""] * 3)

    def test_time_from_the_address(self):
        """Eleven characters hold 66 bits; without the last 23 they are milliseconds since 2011-08-24."""
        abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
        n, code = (1774799377198 - 1314220021721) << 23 | 12345, ""
        for _ in range(11):
            n, code = n >> 6, abc[n & 63] + code
        self.assertEqual(node("d.map(m.timeOf)", [code, code + "x" * 28, "short"]),
                         ["2026-03-29T15:49:37.000Z"] * 2 + [""])

    def test_whole_picture_not_the_cropped_one(self):
        in_app = picture("a", [("dst-jpg_s640x640", {"width": 640, "height": 640}),
                               ("c0.180.1440.1440a_s1500", {"width": 1500, "height": 1500}),
                               ("dst-jpg_p1080x1080", {"width": 1080, "height": 1350}),
                               ("dst-jpg_e35", {"width": 1440, "height": 1800})])
        logged_out = picture("b", [("c0.180.1440.1440a_dst-jpg", {}), ("dst-jpg_e35", {}), ("dst-jpg_e35_p1080x1080", {})])
        got = node("d.map(m.pickImage)", [in_app, logged_out])
        self.assertEqual([g["url"].split("stp=")[1] for g in got], ["dst-jpg_e35"] * 2)
        self.assertEqual([(g["name"], g["w"], g["h"], g["alt"]) for g in got],
                         [("a_n", 1440, 1800, "alt a"), ("b_n", 1440, 1800, "alt b")])

    def test_post(self):
        post = {"code": "AbCdEfGhIjK", "taken_at": 1798577862, "user": {"username": "some.one", "full_name": "Some One"},
                "location": {"name": "Kabul"}, "caption": {"text": "第一行\n<b>second</b>"}, "media_type": 8,
                "carousel_media": [picture(n, [("dst-jpg_e35", {})]) for n in "xyz"]}
        page = {"require": [["x", None, [{"other": {"code": "ZZZZZZZZZZZ", "image_versions2": {}}}, {"data": {"items": [post]}}]]]}
        got = node("m.fromMedia(m.findMedia(d,'AbCdEfGhIjK'))", page)
        self.assertEqual([got[k] for k in ("author", "author_name", "posted_at", "place", "text", "kind", "part")],
                         ["some.one", "Some One", "2026-12-29T20:57:42.000Z", "Kabul", "第一行\n<b>second</b>", "carousel", False])
        self.assertEqual([i["name"] for i in got["images"]], ["x_n", "y_n", "z_n"])
        self.assertIsNone(node("m.findMedia(d,'QQQQQQQQQQQ')", page))


class TestCloud(unittest.TestCase):
    def test_worker_answers_the_clipper_first(self):
        index = (ROOT / "worker/src/index.js").read_text(encoding="utf-8")
        self.assertIn('import { handleClip } from "./clip.js";', index)
        self.assertLess(index.index("await handleClip(request, env)"), index.index("new URL(request.url)"))

    def test_only_instagram_pictures_and_images(self):
        self.assertIn(r"/(^|\.)(cdninstagram\.com|fbcdn\.net)$/", WORKER)
        self.assertIn(r"/^image\/(jpeg|png|webp|heic|heif|avif)$/", WORKER)

    def test_tables_match_the_program(self):
        schema = (ROOT / "worker/schema.sql").read_text(encoding="utf-8")
        for table in ("clips", "clip_images"):
            columns = set(re.findall(r"^\s*(\w+) (?:TEXT|INTEGER)|, (\w+) INTEGER",
                                     re.search(rf"CREATE TABLE IF NOT EXISTS {table} \((.*?)\n\);", schema, re.S)[1], re.M))
            columns = {a or b for a, b in columns}
            used = set(re.search(rf"INTO {table} \(([\w,]+)\)", WORKER)[1].split(","))
            self.assertEqual(columns, used, table)

    def test_page_promises_nothing_that_is_not_there(self):
        page = (ROOT / "docs/index.html").read_text(encoding="utf-8")
        for text in ("已交給手機節點", "真 App", "登入中心"):
            self.assertNotIn(text, page)


if __name__ == "__main__":
    unittest.main()
