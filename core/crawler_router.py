# Platform registry + strategy routing (spec sections 03 and 05).
# Strategy A official/authorized API, B public web, C browser automation,
# D authenticated research with the user's own authorized session.
# Hard rule: CAPTCHA, account verification, private groups the user has not
# joined, or any access control -> stop that path, record it, use other sources.
from __future__ import annotations

PLATFORMS = {
    # Chinese platforms
    "xiaohongshu": {"group": "chinese", "strategies": ["D", "C"], "adapter": "adapters/rednote.md", "video_section": True,
                    "auth": "user session", "notes": "裸連結缺 xsec_token 會回安全限制；從站內搜尋/主頁點入。見 xiaohongshu_note_extraction skill。"},
    "backpackers_tw": {"group": "chinese", "strategies": ["B"], "adapter": "adapters/chinese_platforms.md",
                       "auth": "none", "notes": "背包客棧：台灣旅客第一手串，查更新日期與回覆串。"},
    "backpackers": {"group": "chinese", "strategies": ["B"], "adapter": "adapters/chinese_platforms.md",
                    "auth": "none", "notes": "背包客棧 alias。"},
    "mafengwo": {"group": "chinese", "strategies": ["B", "C"], "adapter": "adapters/chinese_platforms.md", "auth": "none"},
    "zhihu": {"group": "chinese", "strategies": ["B", "C"], "adapter": "adapters/chinese_platforms.md", "auth": "optional"},
    "tieba": {"group": "chinese", "strategies": ["B"], "adapter": "adapters/chinese_platforms.md", "auth": "none"},
    "wechat_public": {"group": "chinese", "strategies": ["B"], "adapter": "adapters/chinese_platforms.md", "auth": "none"},
    "ptt": {"group": "chinese", "strategies": ["B"], "adapter": "adapters/ptt.md",
            "auth": "none", "notes": "index 回翻、20 槽 invariant、刪文 404；見 adapters/ptt.md（整合自 Q）。"},
    "dcard": {"group": "chinese", "strategies": ["B"], "adapter": "adapters/chinese_platforms.md", "auth": "none"},
    "google_maps": {"group": "forums", "strategies": ["B"], "adapter": "adapters/travel_forums.md",
                    "auth": "none", "notes": "評論為留言級證據，查評論日期與是否親訪。"},
    "bilibili": {"group": "chinese", "strategies": ["B", "C"], "adapter": "adapters/chinese_platforms.md", "video_section": True,
                 "auth": "none", "notes": "影片字幕與留言分開擷取；標題黨不等於實測。"},
    # International social
    "facebook": {"group": "social", "strategies": ["D", "C"], "adapter": "adapters/facebook.md",
                 "auth": "user session", "notes": "只查公開貼文與使用者已加入的社團；未加入的私人社團不繞過。留言級證據通常 C/D 級。"},
    "threads": {"group": "social", "strategies": ["D", "C", "B"], "adapter": "adapters/threads.md", "auth": "user session"},
    "reddit": {"group": "social", "strategies": ["A", "B"], "adapter": "adapters/reddit.md", "auth": "none/api"},
    "instagram": {"group": "social", "strategies": ["D", "C"], "adapter": "adapters/threads.md", "auth": "user session"},
    "youtube": {"group": "social", "strategies": ["A", "B"], "adapter": "adapters/reddit.md", "video_section": True,
                "auth": "none", "notes": "字幕 + 留言 + 影片發布日 vs 旅行日分開。"},
    "x_twitter": {"group": "social", "strategies": ["B", "C"], "adapter": "adapters/threads.md", "auth": "optional"},
    "telegram_public": {"group": "social", "strategies": ["B"], "adapter": "adapters/threads.md", "auth": "none"},
    # Travel forums
    "lonely_planet": {"group": "forums", "strategies": ["B"], "adapter": "adapters/travel_forums.md",
                      "auth": "none", "notes": "Thorn Tree 已關閉刪檔（2021）；只剩文章與歷史殘留，查不到要明說。"},
    "caravanistan": {"group": "forums", "strategies": ["B"], "adapter": "adapters/travel_forums.md", "auth": "none"},
    "tripadvisor": {"group": "forums", "strategies": ["B"], "adapter": "adapters/travel_forums.md", "auth": "none"},
    "horizons_unlimited": {"group": "forums", "strategies": ["B"], "adapter": "adapters/travel_forums.md", "auth": "none"},
    "wikivoyage": {"group": "forums", "strategies": ["A", "B"], "adapter": "adapters/travel_forums.md", "auth": "none"},
    "flyertalk": {"group": "forums", "strategies": ["B"], "adapter": "adapters/travel_forums.md", "auth": "none"},
    "independent_blogs": {"group": "forums", "strategies": ["B"], "adapter": "adapters/travel_forums.md", "auth": "none"},
    # Official / professional
    "official": {"group": "official", "strategies": ["B", "A"], "adapter": "adapters/official_sources.md",
                 "auth": "none", "notes": "政府/使館/移民局/銀行/支付網路/航空公司。官方說法 = C 級，不證明現場可行。"},
}

DEFAULT_PLATFORMS = list(PLATFORMS.keys())


def route(platforms=None):
    names = platforms or DEFAULT_PLATFORMS
    plan = []
    for name in names:
        info = PLATFORMS.get(name)
        if not info:
            plan.append({"platform": name, "status": "unknown_platform",
                         "action": "agent must add adapter + registry entry before claiming coverage"})
            continue
        plan.append({"platform": name, "group": info["group"],
                     "strategy_order": info["strategies"], "adapter": info["adapter"],
                     "auth": info["auth"], "notes": info.get("notes", ""),
                     "video_section": bool(info.get("video_section")),
                     "status": "planned"})
    return plan


def coverage_skeleton(platforms=None):
    rows = []
    for p in route(platforms):
        row = {"platform": p["platform"], "status": "planned", "attempted": 0,
               "retrieved": 0, "relevant": 0, "blocked_reason": None,
               "queries_run": []}
        if p.get("video_section"):
            # Video section is on by default; login-session platforms are
            # discovered on the phone node and transcribed locally, so the
            # cloud marks them phone_node_required instead of pretending.
            status = ("phone_node_required"
                      if p.get("auth") == "user session" else "planned")
            row["video_section"] = {
                "enabled_by_default": True, "status": status,
                "query_groups_run": 0, "video_titles_reviewed": 0,
                "videos_downloaded": 0, "videos_transcribed": 0,
                "subtitle_hits": 0, "whisper_hits": 0, "keyword_hits": 0,
                "failed": 0, "failure_reasons": []}
        rows.append(row)
    return rows
