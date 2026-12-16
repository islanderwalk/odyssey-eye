// ODYSSEY EYE Cloudflare Worker API.
// POST /runs {destination, question, platforms} -> SSE progress + evidence.
// Public platforms only; login-session platforms are never crawled in cloud.
const PUBLIC = ["reddit", "lonely_planet", "caravanistan", "official",
  "backpackers", "ptt", "dcard", "wikivoyage", "youtube", "tripadvisor",
  "web_official_forums"];
const LOGIN_ONLY = ["xiaohongshu", "facebook", "threads", "instagram"];
const OFFICIAL = [".gov", ".gov.", "embassy", "consulate", "immigration", "visa"];

function expandQueries(question, dest) {
  const topic = /atm|提款|取款|visa|mastercard/i.test(question) ? "atm" : "general";
  const en = topic === "atm"
    ? [`${dest} ATM foreign card`, `${dest} Visa cash advance`,
       `${dest} Mastercard withdrawal`, `${dest} foreign card ATM withdrawal failed`]
    : [`${dest} ${question}`, `${dest} travel experience ${question}`];
  return [question, ...en];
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
              title: m[2].replace(/<[^>]+>/g, "").trim()});
    if (out.length >= limit) break;
  }
  return out;
}

const grade = url => OFFICIAL.some(h => url.toLowerCase().includes(h)) ? "C" : "D";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const cors = {"Access-Control-Allow-Origin": "*",
                  "Access-Control-Allow-Headers": "Content-Type",
                  "Access-Control-Allow-Methods": "GET, POST, OPTIONS"};
    if (request.method === "OPTIONS") return new Response(null, {headers: cors});
    if (url.pathname === "/health")
      return Response.json({ok: true, service: "odyssey-eye"}, {headers: cors});
    if (url.pathname === "/runs" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const dest = (body.destination || "").slice(0, 60);
      const question = (body.question || "").slice(0, 200);
      if (!dest || question.length < 5)
        return Response.json({error: "destination and question required"},
                             {status: 400, headers: cors});
      const requested = body.platforms || PUBLIC;
      const skipped = requested.filter(p => LOGIN_ONLY.includes(p));
      const queries = expandQueries(question, dest);
      const stream = new ReadableStream({
        async start(controller) {
          const enc = new TextEncoder();
          const send = obj => controller.enqueue(
            enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
          try {
            send({stage: "expand", message: `展開 ${queries.length} 組查詢`});
            if (skipped.length)
              send({stage: "skip",
                    message: `登入型平台雲端不代登入，跳過：${skipped.join("、")}`});
            const seen = new Set(), evidence = [];
            for (const q of queries.slice(1, 4)) {
              send({stage: "crawl", message: `🔎 正在爬取公開來源：${q}`});
              try {
                for (const item of await ddg(q)) {
                  if (seen.has(item.url)) continue;
                  seen.add(item.url);
                  const e = {...item, grade: grade(item.url), query: q,
                             platform: "web_official_forums"};
                  evidence.push(e);
                  send({stage: "evidence", evidence: e,
                        message: `[${e.grade}] ${e.title}`});
                }
              } catch (err) {
                send({stage: "inaccessible",
                      message: `公開搜尋暫時不可達：${err.message}`});
              }
            }
            send({stage: "done", evidence_count: evidence.length,
                  message: evidence.length
                    ? `✅ 雲端研究完成，${evidence.length} 筆證據片段（原文未驗證不升級分級）`
                    : "查不到可用證據，明說：無證據，不得推論可行。"});
          } finally { controller.close(); }
        }});
      return new Response(stream, {headers: {...cors,
        "Content-Type": "text/event-stream", "Cache-Control": "no-cache"}});
    }
    return new Response("not found", {status: 404, headers: cors});
  }
};
