// ODYSSEY EYE Cloudflare Worker API (migration target from GitHub Actions).
// POST /runs {destination, question, platforms} -> SSE progress stream.
// Public platforms only; login-session platforms are never crawled in cloud.
const PUBLIC_PLATFORMS = ["reddit", "lonely_planet", "caravanistan", "official",
  "backpackers", "ptt", "dcard", "wikivoyage", "youtube", "tripadvisor"];

function expandQueries(question, dest) {
  const bases = [question, `${dest} ${question}`];
  const suffixes = ["", " experience", " 2026", " 失敗", " cannot", " site:reddit.com"];
  return bases.flatMap(b => suffixes.map(s => b + s));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {"Access-Control-Allow-Origin": "*",
                  "Access-Control-Allow-Headers": "Content-Type",
                  "Access-Control-Allow-Methods": "GET, POST, OPTIONS"};
    if (request.method === "OPTIONS") return new Response(null, {headers: cors});
    if (url.pathname === "/health")
      return Response.json({ok: true, service: "odyssey-eye"}, {headers: cors});
    if (url.pathname === "/runs" && request.method === "POST") {
      const {destination = "", question = "", platforms = PUBLIC_PLATFORMS} =
        await request.json();
      const chosen = platforms.filter(p => PUBLIC_PLATFORMS.includes(p));
      const queries = expandQueries(question, destination);
      const stream = new ReadableStream({
        async start(controller) {
          const send = obj => controller.enqueue(
            new TextEncoder().encode(`data: ${JSON.stringify(obj)}\n\n`));
          send({stage: "expand", message: `展開 ${queries.length} 組查詢`});
          for (const p of chosen) {
            send({stage: "crawl", platform: p, message: `🔎 正在爬取 ${p}…`});
            // TODO(CF phase): fetch public search/API per platform,
            // grade evidence A-E with LLM, store run in D1/R2.
          }
          send({stage: "done", message: "✅ 雲端研究完成"});
          controller.close();
        }});
      return new Response(stream, {headers: {...cors,
        "Content-Type": "text/event-stream", "Cache-Control": "no-cache"}});
    }
    return new Response("not found", {status: 404, headers: cors});
  }
};
