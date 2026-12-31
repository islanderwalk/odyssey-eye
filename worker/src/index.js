import puppeteer from "@cloudflare/puppeteer";
import { handleClip } from "./clip.js";
// ODYSSEY EYE Cloudflare Worker API v2.
// POST /runs -> SSE: per-platform site queries, original-page fetch for
// dates/snippets, dedupe, relevance ranking, honest coverage table.
// Public platforms only; login-session platforms are never crawled in cloud.
const LOGIN_ONLY = ["xiaohongshu", "facebook", "threads", "instagram"];
const SITE_QUERIES = {
  ptt: "site:ptt.cc", dcard: "site:dcard.tw",
  backpackers: "site:backpackers.com.tw", reddit: "site:reddit.com",
  tripadvisor: "site:tripadvisor.com", youtube: "site:youtube.com",
  lonely_planet: "site:lonelyplanet.com", caravanistan: "site:caravanistan.com",
  wikivoyage: "site:wikivoyage.org", mafengwo: "site:mafengwo.cn",
  zhihu: "site:zhihu.com", bilibili: "site:bilibili.com",
  google_maps: "site:google.com/maps", tieba: "site:tieba.baidu.com",
  wechat: "site:mp.weixin.qq.com", x: "site:x.com",
  telegram: "site:t.me", horizons: "site:horizonsunlimited.com",
  flyertalk: "site:flyertalk.com", blogs: "", official: "",
  web_official_forums: "",
};
const OFFICIAL = [".gov", ".gov.", "embassy", "consulate", "immigration"];

function shortQuery(question) {
  return question.replace(/[？?，。、！!]/g, " ")
    .replace(/我想吃|我想|哪裡可以吃到|哪裡|可以|請問|有沒有|怎麼|如何/g, " ")
    .replace(/\s+/g, " ").trim();
}
function expandQueries(question, dest) {
  const short = shortQuery(question);
  const atm = /atm|提款|取款|visa|mastercard/i.test(question);
  const base = atm
    ? [`${dest} ATM foreign card`, `${dest} Visa cash advance`,
       `${dest} Mastercard withdrawal`, `${dest} foreign card ATM failed`]
    : [`${short} 推薦`, `${short} 評價`, `${short} 2026`,
       `${short} 踩雷`, `${dest} ${short}`];
  return [question, ...base];
}

async function ddg(query, limit = 5) {
  const resp = await fetch(
    "https://lite.duckduckgo.com/lite/?q=" + encodeURIComponent(query),
    {headers: {"User-Agent": "Mozilla/5.0"}});
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const html = await resp.text();
  const out = [];
  const re = /href="\/\/duckduckgo\.com\/l\/\?uddg=([^&"]+)[^"]*" class='result-link'>(.*?)<\/a>/g;
  for (const m of html.matchAll(re)) {
    out.push({url: decodeURIComponent(m[1]),
              title: m[2].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim()});
    if (out.length >= limit) break;
  }
  return out;
}

async function bing(query, limit = 5) {
  const resp = await fetch(
    "https://www.bing.com/search?format=rss&q=" + encodeURIComponent(query),
    {headers: {"User-Agent": "Mozilla/5.0"}});
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const xml = await resp.text();
  const out = [];
  for (const m of xml.matchAll(/<item>.*?<title>(.*?)<\/title>.*?<link>(.*?)<\/link>/gs)) {
    out.push({url: m[2].trim(),
              title: m[1].replace(/&amp;/g, "&").trim()});
    if (out.length >= limit) break;
  }
  return out;
}
async function brave(query, limit = 5) {
  const resp = await fetch(
    "https://search.brave.com/search?q=" + encodeURIComponent(query),
    {headers: {"User-Agent": "Mozilla/5.0"}});
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const html = await resp.text();
  const out = [], seen = new Set();
  for (const m of html.matchAll(/href="(https?:\/\/[^"]+)"[^>]*>(?:<[^>]+>)*([^<]{6,90})/g)) {
    if (seen.has(m[1]) || /brave\.com/.test(m[1])) continue;
    seen.add(m[1]);
    out.push({url: m[1], title: m[2].trim()});
    if (out.length >= limit) break;
  }
  return out;
}
async function search(query, limit = 4) {
  // Index rotation: DDG -> Brave -> Bing, first with hits wins.
  for (const fn of query.includes('site:') ? [brave, ddg, bing] : [ddg, brave, bing]) {
    const hits = await fn(query, limit).catch(() => []);
    if (hits.length) return hits;
  }
  return [];
}

const BROWSER_URLS = {
  dcard: q => "https://www.dcard.tw/search?query=" + encodeURIComponent(q),
  backpackers: q => "https://www.backpackers.com.tw/forum/search.php?query=" + encodeURIComponent(q),
  reddit: q => "https://www.reddit.com/search/?q=" + encodeURIComponent(q),
  bilibili: q => "https://search.bilibili.com/all?keyword=" + encodeURIComponent(q),
};
async function browserCrawl(env, platform, q) {
  if (!env.BROWSER || !BROWSER_URLS[platform]) throw new Error("no browser binding");
  const browser = await puppeteer.launch(env.BROWSER);
  try {
    const page = await browser.newPage();
    await page.goto(BROWSER_URLS[platform](q),
                    {waitUntil: "networkidle2", timeout: 25000});
    if (platform === "bilibili") {
      const posts = await page.evaluate(async query => {
        const r = await fetch("https://api.bilibili.com/x/web-interface/search/all/v2?keyword=" +
                              encodeURIComponent(query), {credentials: "include"});
        if (!r.ok) return [];
        const j = await r.json();
        const v = (j.data?.result || []).find(x => x.result_type === "video");
        return (v?.data || []).map(x => ({
          title: x.title.replace(/<[^>]+>/g, ""),
          url: "https://www.bilibili.com/video/" + x.bvid}));
      }, q);
      if (posts.length) return posts.slice(0, 4).map(x => ({...x, api: true}));
    }
    if (platform === "reddit" || platform === "zhihu") {
      const api = platform === "reddit"
        ? "/search.json?limit=10&q=" + encodeURIComponent(q)
        : "/api/v4/search_v3?t=general&q=" + encodeURIComponent(q);
      const posts = await page.evaluate(async url => {
        const r = await fetch(url);
        if (!r.ok) return [];
        const j = await r.json();
        if (j.data?.children)
          return j.data.children.map(c => ({title: c.data.title,
            url: "https://www.reddit.com" + c.data.permalink}));
        return (j.data || []).filter(x => x.object).map(x => ({
          title: (x.object.title || x.object.excerpt || "").replace(/<[^>]+>/g, ""),
          url: x.object.url || ""})).filter(x => x.url);
      }, api);
      if (posts.length) return posts.slice(0, 4).map(x => ({...x, api: true}));
    }
    if (platform === "dcard") {
      // Q technique: replay the platform API from inside the page context.
      const posts = await page.evaluate(async query => {
        const r = await fetch("/service/api/v2/search/posts?limit=10&query=" +
                              encodeURIComponent(query));
        if (!r.ok) return [];
        const j = await r.json();
        return (j || []).map(post => ({
          title: post.title,
          url: `https://www.dcard.tw/f/${post.forumAlias}/p/${post.id}`}));
      }, q);
      if (posts.length) return posts.slice(0, 4).map(x => ({...x, api: true}));
    }
    await new Promise(r => setTimeout(r, 3000));
    await page.evaluate(() => window.scrollBy(0, 1500)).catch(() => {});
    await new Promise(r => setTimeout(r, 2000));
    const links = await page.evaluate(() =>
      [...document.querySelectorAll("a[href]")]
        .map(a => ({title: (a.textContent || "").trim().slice(0, 80), url: a.href}))
        .filter(x => x.title.length >= 6));
    const PATTERNS = {dcard: /\/f\/[^/]+\/p\/\d+/,
      backpackers: /showthread/, reddit: /\/comments\//,
      bilibili: /\/video\//,
      mafengwo: /mafengwo\.cn\/(i|poi)\//, zhihu: /zhihu\.com\/(question|p)\//,
      tieba: /tieba\.baidu\.com\/p\//, wechat: /mp\.weixin\.qq\.com\/s/,
      flyertalk: /flyertalk\.com\/forum\/.+\.html/,
      tripadvisor: /tripadvisor\.com\/(Restaurant|Attraction|Hotel)_Review/,
      google_maps: /google\.com\/maps\/place\//};
    const seen = new Set(), out = [];
    for (const l of links) {
      if (PATTERNS[platform] && !PATTERNS[platform].test(l.url)) continue;
      if (seen.has(l.url)) continue; seen.add(l.url);
      out.push(l); if (out.length >= 4) break;
    }
    return out;
  } finally { await browser.close(); }
}
// ---- Real per-platform adapters: fetch the platform itself. ----
const UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"};
async function fetchText(url) {
  const r = await fetch(url, {headers: UA, signal: AbortSignal.timeout(8000)});
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}
const ADAPTERS = {
  async wikivoyage(q) {
    const j = JSON.parse(await fetchText(
      "https://en.wikivoyage.org/w/api.php?action=query&list=search&format=json&srsearch=" +
      encodeURIComponent(q)));
    return j.query.search.slice(0, 4).map(s => ({
      title: s.title,
      url: "https://en.wikivoyage.org/wiki/" + encodeURIComponent(s.title)}));
  },
  async bilibili(q) {
    const j = JSON.parse(await fetchText(
      "https://api.bilibili.com/x/web-interface/search/all/v2?keyword=" +
      encodeURIComponent(q)));
    const videos = (j.data.result || []).find(r => r.result_type === "video");
    return (videos?.data || []).slice(0, 4).map(v => ({
      title: v.title.replace(/<[^>]+>/g, ""),
      url: "https://www.bilibili.com/video/" + v.bvid}));
  },
  async youtube(q) {
    const html = await fetchText(
      "https://www.youtube.com/results?search_query=" + encodeURIComponent(q));
    const out = [], seen = new Set();
    for (const m of html.matchAll(/"videoId":"([\w-]{11})".*?"title":\{"runs":\[\{"text":"([^"]+)"/g)) {
      if (seen.has(m[1])) continue; seen.add(m[1]);
      out.push({title: m[2], url: "https://www.youtube.com/watch?v=" + m[1]});
      if (out.length >= 4) break;
    }
    return out;
  },
  async ptt(q) {
    const board = /吃|餐廳|美食|麵|咖啡/.test(q) ? "Food" : "Travel";
    const html = await fetchText(
      `https://www.ptt.cc/bbs/${board}/search?q=` + encodeURIComponent(q));
    const out = [];
    for (const m of html.matchAll(/<a href="(\/bbs\/[^"]+)">([^<]+)<\/a>/g)) {
      out.push({title: m[2].trim(), url: "https://www.ptt.cc" + m[1]});
      if (out.length >= 4) break;
    }
    return out;
  },
  async dcard(q) {
    const j = JSON.parse(await fetchText(
      "https://www.dcard.tw/service/api/v2/search/posts?limit=5&query=" +
      encodeURIComponent(q)));
    return (j || []).slice(0, 4).map(post => ({
      title: post.title,
      url: `https://www.dcard.tw/f/${post.forumAlias}/p/${post.id}`}));
  },
  async reddit(q) {
    const j = JSON.parse(await fetchText(
      "https://www.reddit.com/search.json?limit=5&q=" + encodeURIComponent(q)));
    return j.data.children.slice(0, 4).map(c => ({
      title: c.data.title, url: "https://www.reddit.com" + c.data.permalink}));
  },
  async backpackers(q) {
    // Zero-cost public channel: the forum RSS feed is not bot-walled.
    const xml = await fetchText(
      "https://www.backpackers.com.tw/forum/external.php?type=RSS2");
    const kw = [...q.split(" ").filter(w => w.length >= 2),
      ...[...q.replace(/\s/g, "")].slice(0, -1)
        .map((c, i, a) => c + a[i + 1])];
    const out = [];
    for (const m of xml.matchAll(/<item>.*?<title>(.*?)<\/title>.*?<link>(.*?)<\/link>/gs)) {
      const title = m[1].replace(/&amp;/g, "&").trim();
      if (kw.some(w => title.includes(w)))
        out.push({title, url: m[2].trim(), api: true});
      if (out.length >= 4) break;
    }
    if (!out.length) throw new Error("RSS 無相關新文");
    return out;
  },
};


// Generic real-crawl adapters for remaining public platforms:
// direct fetch of the platform search page, link extraction by pattern.
const SEARCH_URLS = {
  mafengwo: q => "https://www.mafengwo.cn/search/q.php?q=" + encodeURIComponent(q),
  zhihu: q => "https://www.zhihu.com/search?type=content&q=" + encodeURIComponent(q),
  tieba: q => "https://tieba.baidu.com/mo/q/search?word=" + encodeURIComponent(q),
  wechat: q => "https://weixin.sogou.com/weixin?type=2&query=" + encodeURIComponent(q),
  x: q => "https://x.com/search?q=" + encodeURIComponent(q),
  telegram: q => "https://t.me/s/" + encodeURIComponent(q.replace(/\s/g, "")),
  lonely_planet: q => "https://www.lonelyplanet.com/search?q=" + encodeURIComponent(q),
  caravanistan: q => "https://caravanistan.com/?feed=rss2&s=" + encodeURIComponent(q),
  flyertalk: q => "https://www.flyertalk.com/forum/search.php?query=" + encodeURIComponent(q),
  horizons: q => "https://www.horizonsunlimited.com/search/node/" + encodeURIComponent(q),
  tripadvisor: q => "https://www.tripadvisor.com/Search?q=" + encodeURIComponent(q),
  google_maps: q => "https://www.google.com/maps/search/" + encodeURIComponent(q),
};
const URL_PATTERNS = {
  mafengwo: /mafengwo\.cn\/(i|poi)\//, zhihu: /zhihu\.com\/(question|p)\//,
  tieba: /tieba\.baidu\.com\/p\//, wechat: /mp\.weixin\.qq\.com\/s/,
  lonely_planet: /lonelyplanet\.com\/(articles|destinations)\//,
  caravanistan: /caravanistan\.com\/(?!wp-|category|tag)[a-z0-9-]+\//,
  flyertalk: /flyertalk\.com\/forum\/.+\.html/,
  horizons: /horizonsunlimited\.com\/(hubb|travellers|destinations)\//,
  tripadvisor: /tripadvisor\.com\/(Restaurant|Attraction|Hotel)_Review/,
  google_maps: /google\.com\/maps\/place\//, x: /x\.com\/\w+\/status\//,
  telegram: /t\.me\/[a-z0-9_]+\/\d+/i,
};
function genericAdapter(platform) {
  return async q => {
    const html = await fetchText(SEARCH_URLS[platform](q));
    const out = [], seen = new Set();
    for (const m of html.matchAll(/<item>.*?<title>(.*?)<\/title>.*?<link>(.*?)<\/link>/gs)) {
      out.push({title: m[1].replace(/&amp;/g, "&").trim(), url: m[2].trim(), api: true});
      if (out.length >= 4) return out;
    }
    for (const m of html.matchAll(/href="(https?:\/\/[^"]+)"[^>]*>([^<]{6,80})<\/a>/g)) {
      const title = m[2].trim();
      if (URL_PATTERNS[platform] && !URL_PATTERNS[platform].test(m[1])) continue;
      if (seen.has(m[1]) || /login|sign|註冊|登入/i.test(title)) continue;
      seen.add(m[1]); out.push({title, url: m[1]});
      if (out.length >= 4) break;
    }
    if (!out.length) throw new Error("頁面無文章連結");
    return out;
  };
}
ADAPTERS.tieba = async q => {
  const kw = q.split(" ")[0];
  const j = JSON.parse(await fetchText(
    "https://tieba.baidu.com/mg/f/getFrsData?rn=10&kw=" + encodeURIComponent(kw)));
  const posts = j.data?.thread_list || [];
  const out = posts.slice(0, 4).map(post => ({
    title: post.title, api: true,
    url: "https://tieba.baidu.com/p/" + post.tid}));
  if (!out.length) throw new Error("貼吧 API 無帖");
  return out;
};
ADAPTERS.lonely_planet = async q => {
  const html = await fetchText(SEARCH_URLS.lonely_planet(q));
  const out = [], seen = new Set();
  for (const m of html.matchAll(/href="(\/(?:articles|destinations)\/[^"]+)"[^>]*>([^<]{6,80})</g)) {
    const url = "https://www.lonelyplanet.com" + m[1];
    if (seen.has(url)) continue; seen.add(url);
    out.push({title: m[2].trim(), url});
    if (out.length >= 4) break;
  }
  if (!out.length) throw new Error("LP 頁面無文章連結");
  return out;
};

ADAPTERS.bilibili = async q => {
  // WBI signature: nav API gives keys, mixin reorder, md5 sign.
  const spi = JSON.parse(await fetchText("https://api.bilibili.com/x/frontend/finger/spi"));
  const cookie = `buvid3=${spi.data.b_3}; buvid4=${spi.data.b_4}`;
  const bfetch = async url => {
    const r = await fetch(url, {headers: {...UA, Cookie: cookie,
      Referer: "https://www.bilibili.com/"}});
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  const nav = JSON.parse(await bfetch("https://api.bilibili.com/x/web-interface/nav"));
  const img = nav.data.wbi_img.img_url.split("/").pop().split(".")[0];
  const sub = nav.data.wbi_img.sub_url.split("/").pop().split(".")[0];
  const table = [46,47,18,2,53,8,23,32,15,50,10,31,58,3,45,35,27,43,5,49,33,9,42,19,29,28,14,39,12,38,41,13,37,48,7,16,24,55,40,61,26,17,0,1,60,51,30,4,22,25,54,21,56,59,6,63,57,62,11,36,20,34,44,52];
  const mixin = table.map(i => (img + sub)[i]).join("").slice(0, 32);
  const params = new URLSearchParams({search_type: "video", keyword: q,
    wts: String(Math.floor(Date.now() / 1000))});
  const sorted = [...params.entries()].sort().map(([k, v]) =>
    `${k}=${encodeURIComponent(v.replace(/[!'()*]/g, ""))}`).join("&");
  const hash = await crypto.subtle.digest("MD5",
    new TextEncoder().encode(sorted + mixin)).catch(() => null);
  if (!hash) throw new Error("MD5 不支援");
  const w_rid = [...new Uint8Array(hash)]
    .map(b => b.toString(16).padStart(2, "0")).join("");
  const j = JSON.parse(await bfetch(
    `https://api.bilibili.com/x/web-interface/search/type?${sorted}&w_rid=${w_rid}`));
  const out = (j.data?.result || []).slice(0, 4).map(v => ({
    title: v.title.replace(/<[^>]+>/g, ""), api: true,
    url: "https://www.bilibili.com/video/" + v.bvid}));
  if (!out.length) throw new Error("bilibili WBI 無結果");
  return out;
};

for (const p of Object.keys(SEARCH_URLS))
  if (!ADAPTERS[p] && p !== "telegram" && p !== "x")
    ADAPTERS[p] = genericAdapter(p);
// Browser fallback URLs for every public platform
for (const [p, fn] of Object.entries(SEARCH_URLS))
  if (!BROWSER_URLS[p]) BROWSER_URLS[p] = fn;

async function enrich(item) {
  // Open the original: extract publish date + text snippet. Failure is
  // recorded, never invented.
  try {
    const resp = await fetch(item.url, {headers: {"User-Agent": "Mozilla/5.0"},
                                        signal: AbortSignal.timeout(6000)});
    if (!resp.ok) return {...item, fetch_status: `HTTP ${resp.status}`};
    const html = (await resp.text()).slice(0, 200000);
    const date = (html.match(/20\d\d[-/]\d{1,2}[-/]\d{1,2}/) || [null])[0];
    const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ")
                     .replace(/<style[\s\S]*?<\/style>/gi, " ")
                     .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return {...item, fetch_status: "opened", publish_date: date,
            snippet: text.slice(0, 220)};
  } catch (e) {
    return {...item, fetch_status: `inaccessible: ${e.name}`};
  }
}

const grade = url => OFFICIAL.some(h => url.toLowerCase().includes(h)) ? "C" : "D";
const normTitle = t => t.toLowerCase().replace(/[\s｜|!！:：\-—]/g, "").slice(0, 24);

export default {
  async fetch(request, env) {
    const clip = await handleClip(request, env);   // phone clipper, /s/<key>/…
    if (clip) return clip;
    const url = new URL(request.url);
    const cors = {"Access-Control-Allow-Origin": "*",
                  "Access-Control-Allow-Headers": "Content-Type",
                  "Access-Control-Allow-Methods": "GET, POST, OPTIONS"};
    if (request.method === "OPTIONS") return new Response(null, {headers: cors});
    if (url.pathname === "/health")
      return Response.json({ok: true, service: "odyssey-eye", version: 2},
                           {headers: cors});
    if (url.pathname === "/runs" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const dest = (body.destination || "").slice(0, 60);
      const question = (body.question || "").slice(0, 200);
      if (!dest || question.length < 5)
        return Response.json({error: "destination and question required"},
                             {status: 400, headers: cors});
      const requested = body.platforms || Object.keys(SITE_QUERIES);
      const skipped = requested.filter(p => LOGIN_ONLY.includes(p));
      const publicPlatforms = requested.filter(p => p in SITE_QUERIES);
      const queries = expandQueries(question, dest);
      const stream = new ReadableStream({
        async start(controller) {
          const enc = new TextEncoder();
          const send = obj => controller.enqueue(
            enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
          try {
            send({stage: "expand",
                  message: `展開 ${queries.length} 組查詢，逐平台 site 查詢 ${publicPlatforms.length} 個公開平台`});
            if (skipped.length)
              send({stage: "skip",
                    message: `登入型平台雲端不代登入，跳過：${skipped.join("、")}`});
            const seenUrl = new Set(), seenTitle = new Set(); let browserUsed = 0;
            const evidence = [], coverage = {};
            const jobs = [];
            // General web queries first, then one site query per platform.
            for (const q of queries.slice(1, 3))
              jobs.push(["web_official_forums", q]);
            const PRIORITY = ["ptt","dcard","backpackers","youtube","bilibili",
              "tieba","wikivoyage","caravanistan","reddit","zhihu","mafengwo",
              "lonely_planet","tripadvisor","flyertalk","wechat","horizons",
              "google_maps","x","telegram"];
            const ordered = [...publicPlatforms].sort((a, b) =>
              PRIORITY.indexOf(a) - PRIORITY.indexOf(b));
            for (const p of ordered.slice(0, 12)) {
              if (p === "web_official_forums" || p === "official") continue;
              jobs.push([p, `${SITE_QUERIES[p]} ${shortQuery(question)}`]);
            }
            if (ordered.length > 12)
              send({stage: "budget",
                    message: `免費額度預算：本次先爬優先 12 個平台，其餘下次分批`});
            for (const [platform, q] of jobs) {
              const adapter = ADAPTERS[platform];
              send({stage: "crawl", platform,
                    message: adapter
                      ? `🕷️ 真爬 ${platform}：${shortQuery(question)}`
                      : `🔎 索引查 ${platform}：${q}`});
              try {
                let hits;
                if (adapter) {
                  try { hits = await adapter(platform === 'tieba' ? dest : shortQuery(question)); }
                  catch (err) {
                    if (browserUsed >= 4) {
                      send({stage: "budget", platform,
                            message: `${platform} 瀏覽器額度用完，改索引備援`});
                      hits = await search(q, 4);
                    } else {
                    browserUsed++;
                    send({stage: "browser", platform,
                          message: `${platform} 直連被擋（${err.message}），開雲端瀏覽器真爬…`});
                    try {
                      hits = (await browserCrawl(env, platform, shortQuery(question)))
                        .filter(h => h.api || shortQuery(question).split(" ")
                          .some(w => w.length >= 2 && h.title.includes(w)));
                      send({stage: "browser", platform,
                            message: `${platform} 雲端瀏覽器抓回 ${hits.length} 筆文章連結`});
                      if (!hits.length) hits = await search(q, 4);
                      await new Promise(r => setTimeout(r, 11000));
                    }
                    catch (berr) {
                      send({stage: "inaccessible", platform,
                            message: `${platform} 瀏覽器真爬失敗（${berr.message}），改索引備援`});
                      hits = await search(q, 4);
                    }
                    }
                  }
                } else hits = await search(q, 4);
                const siteMatch = q.match(/site:([a-z0-9.-]+)/i);
                if (siteMatch) {
                  hits = hits.filter(h => h.url.includes(siteMatch[1]));
                  if (!hits.length) {
                    const alt = await search(
                      shortQuery(question) + " " + siteMatch[1], 8)
                      .catch(() => []);
                    hits = alt.filter(h => h.url.includes(siteMatch[1]));
                  }
                }
                coverage[platform] = (coverage[platform] || 0);
                const kw = shortQuery(question).split(" ").filter(w => w.length >= 2);
                for (const item of hits) {
                  if (!item.api && kw.length && !kw.some(w => item.title.includes(w))) continue;
                  const key = normTitle(item.title);
                  if (seenUrl.has(item.url) || seenTitle.has(key)) continue;
                  seenUrl.add(item.url); seenTitle.add(key);
                  const e = {...item, grade: grade(item.url), query: q, platform};
                  evidence.push(e); coverage[platform]++;
                  send({stage: "evidence", evidence: e,
                        message: `[${e.grade}] (${platform}) ${e.title}`});
                }
                if (!hits.length)
                  send({stage: "empty", platform,
                        message: `${platform}：查無結果`});
              } catch (err) {
                coverage[platform] = coverage[platform] || 0;
                send({stage: "inaccessible", platform,
                      message: `${platform}：inaccessible（${err.message}）`});
              }
            }
            send({stage: "enrich",
                  message: `開原文驗證前 ${Math.min(4, evidence.length)} 筆（日期／片段）…`});
            for (const e of evidence.slice(0, 4)) {
              const rich = await enrich(e);
              Object.assign(e, rich);
              send({stage: "enriched", evidence: e,
                    message: `📄 ${e.title}｜${e.fetch_status}` +
                      (e.publish_date ? `｜日期 ${e.publish_date}` : "｜日期未標示")});
            }
            const opened = evidence.filter(e => e.fetch_status === "opened").length;
            for (const lp of skipped) coverage[lp] = "跳過(登入型)";
            if (requested.includes("official") && !("official" in coverage)) coverage.official = coverage.web_official_forums || 0;
            send({stage: "coverage", coverage,
                  message: "覆蓋：" + Object.entries(coverage)
                    .map(([p, n]) => `${p} ${n}`).join("、")});
            send({stage: "done", evidence_count: evidence.length, coverage,
                  message: evidence.length
                    ? `✅ 完成：${evidence.length} 筆證據，${opened} 筆已開原文。` +
                      "搜尋片段級證據未驗證第一手性前不升級分級；SEO 懶人包不等於實測。"
                    : "查不到可用證據，明說：無證據，不得推論可行。"});
          } finally { controller.close(); }
        }});
      return new Response(stream, {headers: {...cors,
        "Content-Type": "text/event-stream", "Cache-Control": "no-cache"}});
    }
    if (url.pathname === "/evidence" && request.method === "POST") {
      // Phone-node evidence ingest: grade + dedupe, never store credentials.
      const body = await request.json().catch(() => ({}));
      const items = (body.evidence || []).slice(0, 100)
        .filter(e => e.url && e.title)
        .map(e => ({title: String(e.title).slice(0, 120), url: String(e.url),
                    platform: body.platform || "phone",
                    grade: grade(String(e.url)), method: "phone_ip"}));
      const seen = new Set();
      const deduped = items.filter(e => !seen.has(e.url) && seen.add(e.url));
      return Response.json({ok: true, accepted: deduped.length,
                            evidence: deduped}, {headers: cors});
    }
    return new Response("not found", {status: 404, headers: cors});
  }
};
