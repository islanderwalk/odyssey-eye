# No-login crawl for the tieba and zhihu routes in core/crawler_router.py.
#   python3 -m core.cli crawl --query "阿富汗 民族" --country Afghanistan
# tieba: this repo's own reader (core/tieba.py) searches every forum and reads
#        the opening post and the first page of replies; search-engine results
#        fill in when it finds nothing.
# zhihu: search-engine results give links and summaries, and columns found the
#        same way are read in full from Zhihu's open column interface. Single
#        answers and articles outside a column stay summary-only.
# A method that is refused or asks for verification does not stop the platform:
# the reason is written to coverage and the next method runs.
from __future__ import annotations
import json, re, threading, time, urllib.error, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html import unescape
from . import tieba
from .cloud_crawl import clean, fetch

PLATFORMS = ("tieba", "zhihu")
SITES = {
    "tieba": ("site:tieba.baidu.com", r"https?://(?:[a-z]+\.)?tieba\.baidu\.com/p/\d+"),
    "zhihu": ("site:zhihu.com", r"https?://(?:www\.zhihu\.com/question/\d+(?:/answer/\d+)?"
                                r"|zhuanlan\.zhihu\.com/p/\d+)"),
    "zhihu_column": ("site:zhihu.com/column", r"https?://(?:www|zhuanlan)\.zhihu\.com/column/(?!p/)[\w-]+"),
}
COLUMN_API = "https://zhuanlan.zhihu.com/api/columns/%s/items"
EXCERPT = 1500  # longest excerpt_original; the complete text is in topic_fields.text
ENGINE_GAP = 5  # seconds between search-engine requests; faster gets refused
_engine_lock, _engine_last = threading.Lock(), [0.0]


class Refused(RuntimeError):
    """A method answered with something other than data; the text says what."""


def reason(err):
    """One line for the coverage table: what this method got instead of data."""
    if isinstance(err, urllib.error.HTTPError):
        note = {401: "要求登入", 403: "拒絕或要求驗證", 429: "請求太頻繁"}.get(err.code, "")
        return f"HTTP {err.code} {note}".strip()
    if isinstance(err, (urllib.error.URLError, TimeoutError, ConnectionError)):
        return f"連線失敗：{getattr(err, 'reason', None) or type(err).__name__}"
    if isinstance(err, tieba.TiebaError):
        return f"貼吧回覆：{err}"
    if isinstance(err, Refused):
        return str(err)
    return f"回覆不是預期資料（{type(err).__name__}）"


def _matches(query, *texts):
    joined = " ".join(t or "" for t in texts).lower()
    return all(word in joined for word in query.lower().split())


def _paragraphs(html):
    text = re.sub(r"(?i)<br\s*/?>|</(?:p|h\d|li|blockquote|figure)>", "\n", html or "")
    text = unescape(re.sub(r"<[^>]+>", "", text))
    return re.sub(r"\s*\n\s*", "\n", re.sub(r"[ \t\u00a0\u200b]+", " ", text)).strip()


def _excerpt(text, query):
    """Verbatim slice around the first query word; cuts are marked with …"""
    if len(text) <= EXCERPT:
        return text
    found = [text.lower().find(w) for w in query.lower().split()]
    start = max(0, min([i for i in found if i >= 0], default=0) - EXCERPT // 5)
    end = start + EXCERPT
    return ("…" if start else "") + text[start:end] + ("…" if end < len(text) else "")


# ---- search-engine results: link, title and summary only ----
def _engine_page(url):
    with _engine_lock:
        time.sleep(max(0, _engine_last[0] + ENGINE_GAP - time.monotonic()))
        try:
            return fetch(url)
        finally:
            _engine_last[0] = time.monotonic()


def _duckduckgo(query):
    page = _engine_page("https://lite.duckduckgo.com/lite/?q=" + urllib.parse.quote(query))
    rows = re.findall(r"uddg=([^&\"]+)[^>]*class='result-link'>(.*?)</a>(.*?)"
                      r"(?=class='result-link'|\Z)", page, re.S)
    if not rows and "No results" not in page and "No more results" not in page:
        raise Refused("DuckDuckGo 要求驗證")
    for link, title, rest in rows:
        summary = re.search(r"class='result-snippet'>(.*?)</td>", rest, re.S)
        yield urllib.parse.unquote(link), clean(title), clean(summary[1]) if summary else ""


def _bing(query):
    page = _engine_page("https://www.bing.com/search?format=rss&q=" + urllib.parse.quote(query))
    if "<rss" not in page:
        raise Refused("Bing 要求驗證")
    for item in re.findall(r"<item>(.*?)</item>", page, re.S):
        field = {k: clean(unescape(v)) for k, v in
                 re.findall(r"<(title|link|description)>(.*?)</\1>", item, re.S)}
        yield field.get("link", ""), field.get("title", ""), field.get("description", "")


def site_search(site, query, limit=5):
    """Results of one site. Bing mixes in other sites, so links are checked."""
    prefix, pattern = SITES[site]
    refused = []
    for engine in (_duckduckgo, _bing):
        try:
            hits = {}
            for link, title, summary in engine(f"{prefix} {query}"):
                found = re.match(pattern, link)
                if found:
                    hits.setdefault(found[0], {"url": found[0], "title": title, "text": summary})
            if hits:
                return list(hits.values())[:limit]
        except (OSError, Refused) as err:
            refused.append(reason(err))
    if refused:
        raise Refused("；".join(refused) + "，其餘沒有符合的結果" * (len(refused) == 1))
    return []


# ---- one method = one function: (query, limit, pause) -> hits ----
def _tieba_threads(query, limit, pause):
    hits, refused = {}, 0
    for found in tieba.search(query, limit * 3):
        if found["tid"] in hits:
            continue
        if len(hits) == limit:
            break
        hit = {**found, "post_id": str(found["tid"]), "full_text": False, "replies": []}
        hits[found["tid"]] = hit
        if refused > 1:  # refused twice in a row: keep the search text, stop asking
            continue
        time.sleep(pause)
        try:
            page = tieba.thread(found["tid"])
        except (OSError, tieba.TiebaError) as err:
            refused = refused + 1 if isinstance(err, urllib.error.HTTPError) else 0
            hit["note"] = reason(err)
            continue
        refused = 0
        floors = page["floors"]
        opening = floors[0]["text"] if floors and floors[0]["floor"] == 1 else ""
        hit.update(title=page["title"] or hit["title"], text=opening or page["title"],
                   published=page["published"] or hit["published"], author=page["author"],
                   full_text=True, reply_num=page["reply_num"], pages=page["pages"],
                   replies=[{k: f[k] for k in ("floor", "published", "author", "text", "replies")}
                            for f in floors if f["floor"] != 1 and (f["text"] or f["replies"])])
    return list(hits.values())


def _tieba_summaries(query, limit, pause):
    return [{**h, "post_id": h["url"].rsplit("/", 1)[1], "full_text": False}
            for h in site_search("tieba", query, limit)]


def _zhihu_summaries(query, limit, pause):
    return [{**h, "post_id": h["url"].rsplit("/", 1)[1], "full_text": False}
            for h in site_search("zhihu", query, limit)]


def zhihu_column(column, query):
    """Full articles of one column that contain every word of the query.
    Without login the interface serves only the first page (about 10 items)."""
    reply, hits = json.loads(fetch(COLUMN_API % urllib.parse.quote(column))), []
    for item in reply["data"]:
        if item.get("type") not in ("article", "answer"):
            continue
        question = item.get("question") or {}
        title = item.get("title") or question.get("title") or ""
        text = _paragraphs(item.get("content"))
        if not _matches(query, title, text):
            continue
        url = (item["url"] if item["type"] == "article" else
               f"https://www.zhihu.com/question/{question.get('id')}/answer/{item['id']}")
        hits.append({"url": url, "post_id": str(item["id"]), "title": title, "text": text,
                     "published": tieba.day(item.get("created") or item.get("created_time")),
                     "author": (item.get("author") or {}).get("name"), "full_text": True})
    return hits


def _zhihu_columns(query, limit, pause):
    """Yields articles column by column. A refused column is skipped; its
    reason is raised last, after the articles of the others were handed over."""
    found, refused = 0, []
    for column in site_search("zhihu_column", query, 3):
        time.sleep(pause)
        try:
            articles = zhihu_column(column["url"].rsplit("/", 1)[1], query)
        except (OSError, ValueError, KeyError, TypeError) as err:
            refused.append(reason(err))
            continue
        yield from articles[:limit - found]
        found += len(articles)
        if found >= limit:
            return
    if refused:
        raise Refused(f"{len(refused)} 個專欄讀不到（{refused[0]}）")


# Order matters. "fallback" methods run only when the ones before found nothing.
METHODS = {
    "tieba": [("貼吧讀取介面", _tieba_threads, False), ("搜尋引擎摘要", _tieba_summaries, True)],
    "zhihu": [("知乎專欄全文", _zhihu_columns, False), ("搜尋引擎摘要", _zhihu_summaries, False)],
}


def crawl(platform, queries, limit=5, country="", run_id="", pause=2.0):
    """Run every method of one platform. Returns (evidence records, coverage row)."""
    hits, notes, answered, asked = {}, [], False, []
    for query in queries:
        asked.append(query)
        found_any = False
        for name, method, fallback in METHODS[platform]:
            if fallback and found_any:
                continue
            found = []
            try:
                for hit in method(query, limit, pause):
                    found.append(hit)
            except (OSError, ValueError, KeyError, TypeError, tieba.TiebaError, Refused) as err:
                notes.append(f"{name}：{reason(err)}")
                if not found:
                    continue
            answered = True
            found_any = found_any or bool(found)
            for hit in found:
                old = hits.get(hit["post_id"])
                if old is None or (hit["full_text"] and not old["full_text"]):
                    hits[hit["post_id"]] = {**hit, "query": query, "method": name}
            time.sleep(pause)
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    records = [_record(platform, hit, country, run_id, now) for hit in hits.values()]
    notes = list(dict.fromkeys(notes)) if asked else ["沒有可用的查詢字，這個平台沒有搜尋"]
    row = {"platform": platform, "status": "searched" if answered else "inaccessible",
           "attempted": len(records),
           "retrieved": sum(r["topic_fields"]["full_text"] for r in records),
           "relevant": sum(r["topic_fields"]["matches_query"] for r in records),
           "blocked_reason": "；".join(notes) or None, "queries_run": asked}
    return records, row


def crawl_all(platforms, queries, **options):
    """Crawl several platforms side by side. Returns (records, coverage rows)."""
    with ThreadPoolExecutor() as pool:
        done = list(pool.map(lambda p: crawl(p, queries, **options), platforms))
    return [r for records, _ in done for r in records], [row for _, row in done]


def _record(platform, hit, country, run_id, now):
    replies = hit.get("replies") or []
    nested = [r["text"] for f in replies for r in [f, *f["replies"]]]
    return {
        "evidence_id": f"{platform}-{hit['post_id']}", "platform": platform,
        "post_id": hit["post_id"], "original_url": hit["url"],
        "published_date": hit.get("published"), "event_date": None, "retrieved_at": now,
        "country": country, "city": None, "source_language": "zh",
        "excerpt_original": _excerpt(hit["text"], hit["query"]) or None,
        "excerpt_translated": None,
        # Nobody has judged the post yet: lowest claim until a reader upgrades it.
        "source_type": "Second-hand", "outcome": "Unknown", "grade": "D",
        "verification_status": "unverified", "retrieval_method": f"B {hit['method']}",
        "research_run_id": run_id,
        "topic_fields": {
            "title": hit["title"], "query": hit["query"], "author": hit.get("author"),
            "forum": hit.get("forum"), "full_text": hit["full_text"],
            "text": hit["text"] if hit["full_text"] else None,
            "matches_query": _matches(hit["query"], hit["title"], hit["text"], *nested),
            "reply_num": hit.get("reply_num"), "pages": hit.get("pages"),
            "replies": replies, "note": hit.get("note")}}
