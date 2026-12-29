/* 舊版統計（2026-12-18 到 12-29）存在 Durable Object 裡。這個類別留著當原始備份，只讀不寫，新資料都進 D1。
   LEGACY_COPY 有設值時（只在搬家那幾分鐘），打開 /<值> 會把原始紀錄一頁一頁抄進 legacy 表，不回傳內容；整理成來訪的 SQL 在 legacy.sql */
export class AnalyticsStore {
  constructor(state) { this.state = state; }
  async fetch(req) {
    const after = new URL(req.url).searchParams.get('after');
    return Response.json([...await this.state.storage.list({ prefix: 'evt:', limit: 150, ...(after ? { startAfter: after } : {}) })]);
  }
}
export async function copyLegacy(env) {
  const after = await env.DB.prepare('SELECT max(id) a FROM legacy').first('a');
  const rows = await (await env.ANALYTICS_DO.get(env.ANALYTICS_DO.idFromName('main')).fetch('https://do/page' + (after ? '?after=' + encodeURIComponent(after) : ''))).json();
  if (rows.length) await env.DB.prepare(`INSERT OR IGNORE INTO legacy(id,raw) SELECT json_extract(value,'$[0]'), json_extract(value,'$[1]') FROM json_each(?1)`).bind(JSON.stringify(rows)).run();
  return { copied: rows.length, total: await env.DB.prepare('SELECT count(*) c FROM legacy').first('c') };
}
