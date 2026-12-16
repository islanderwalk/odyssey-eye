#!/usr/bin/env python3
# Cloud crawler: public platforms only, stdlib only, runs in GitHub Actions
# now and Cloudflare later. Honest coverage: blocked = inaccessible, never
# fabricated. Search-snippet evidence is grade D; official domains grade C.
import json, os, re, sys, urllib.parse, urllib.request
from html import unescape
from .query_planner import expand_queries, detect_topic
from .crawler_router import route, coverage_skeleton

UA = {"User-Agent": "OdysseyEye/1.0 (travel research; public sources)"}
OFFICIAL_HINTS = (".gov", ".gov.", "embassy", "consulate", "immigration",
                  "visa", "centralbank", "daafghanistanbank")


def fetch(url, timeout=15):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "ignore")


def clean(text):
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", text))).strip()


def duckduckgo(query, limit=5):
    html = fetch("https://lite.duckduckgo.com/lite/?q=" + urllib.parse.quote(query))
    out = []
    for m in re.finditer(r'href="//duckduckgo\.com/l/\?uddg=([^&"]+)[^"]*" class=\'result-link\'>(.*?)</a>', html):
        out.append({"url": urllib.parse.unquote(m.group(1)), "title": clean(m.group(2))})
        if len(out) >= limit:
            break
    return out


def reddit(query, limit=5):
    data = json.loads(fetch("https://www.reddit.com/search.json?limit=%d&q=%s"
                            % (limit, urllib.parse.quote(query))))
    return [{"url": "https://www.reddit.com" + c["data"]["permalink"],
             "title": c["data"]["title"]} for c in data["data"]["children"]]


def ptt(query, limit=5):
    html = fetch("https://www.ptt.cc/bbs/Travel/search?q=" + urllib.parse.quote(query))
    out = []
    for m in re.finditer(r'href="(/bbs/Travel/M\.[^"]+)"[^>]*>(.*?)</a>', html):
        out.append({"url": "https://www.ptt.cc" + m.group(1), "title": clean(m.group(2))})
        if len(out) >= limit:
            break
    return out


SOURCES = [("reddit", reddit), ("ptt", ptt), ("web_official_forums", duckduckgo)]


def grade(url):
    return "C" if any(h in url.lower() for h in OFFICIAL_HINTS) else "D"


def crawl(question, dest, max_queries=6):
    queries = expand_queries(question, dest)
    # Prefer short, searchable queries for cloud public sources.
    texts = [q["query"] if isinstance(q, dict) else q for q in queries]
    keywords = [dest.lower(), "atm", "visa", "mastercard", "border", "transit"]
    scored = sorted(texts, key=lambda q: (
        -sum(k in q.lower() for k in keywords if k),
        0 if all(ord(c) < 128 for c in q) else 1, len(q)))
    picked = [q for q in scored if len(q) <= 80][:max_queries] or texts[:max_queries]
    evidence, coverage, seen = [], [], set()
    for name, fn in SOURCES:
        hits, status = 0, "searched"
        for q in picked[:3]:
            try:
                for item in fn(q):
                    if item["url"] in seen:
                        continue
                    seen.add(item["url"]); hits += 1
                    evidence.append({
                        "platform": name, "url": item["url"], "title": item["title"],
                        "query": q, "grade": grade(item["url"]),
                        "evidence_type": "search_snippet", "first_hand": None,
                        "event_date": None, "publish_date": None,
                        "note": "雲端公開搜尋片段，未開原文驗證前不得升級分級"})
            except Exception as e:
                status = f"inaccessible: {type(e).__name__}"
                break
        coverage.append({"platform": name, "status": status, "hits": hits})
    return queries, evidence, coverage


def main():
    body = os.environ.get("ISSUE_BODY", "")
    title = os.environ.get("ISSUE_TITLE", "")
    dest = (re.search(r"目的地[^\n]*\n+([^\n]+)", body) or [None, ""])[1].strip()
    question = (re.search(r"研究問題[^\n]*\n+([^\n]+)", body) or [None, title])[1].strip()
    platforms = ["reddit", "lonely_planet", "caravanistan", "official",
                 "backpackers", "ptt", "wikivoyage", "youtube"]
    queries, evidence, coverage = crawl(question, dest)
    run = {"research_query": question, "target_country": dest,
           "topic": detect_topic(question), "status": "cloud_crawled",
           "queries": queries, "route": route(platforms),
           "coverage": coverage, "evidence_count": len(evidence)}
    json.dump(run, open("run.json", "w"), ensure_ascii=False, indent=2)
    with open("evidence.jsonl", "w", encoding="utf-8") as f:
        for e in evidence:
            f.write(json.dumps(e, ensure_ascii=False) + "\n")
    lines = ["👁️ **ODYSSEY EYE 雲端研究報告（公開來源）**", "",
             f"- 目的地：{dest or '（未填）'}", f"- 問題：{question}",
             f"- 主題：{run['topic']}，展開 {len(queries)} 組查詢，"
             f"取得 {len(evidence)} 筆證據片段", "", "**平台覆蓋：**"]
    lines += [f"- {c['platform']}：{c['status']}，{c['hits']} 筆" for c in coverage]
    lines += ["", "**證據（搜尋片段級，原文未驗證）：**"]
    if evidence:
        lines += [f"- [{e['grade']}] [{e['title'] or e['url']}]({e['url']})"
                  f"（{e['platform']}）" for e in evidence[:20]]
    else:
        lines.append("- 本輪公開來源查不到可用證據，明說：無證據，不得推論可行。")
    lines += ["", "登入型平台（小紅書／Facebook／Threads）雲端不代登入；"
              "片段證據需開原文、查日期與第一手性後才能升級分級。"]
    open("comment.md", "w", encoding="utf-8").write("\n".join(lines))
    print(f"evidence={len(evidence)} coverage={coverage}")


if __name__ == "__main__":
    sys.exit(main())
