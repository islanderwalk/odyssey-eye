// 阿富汗地圖統計 v2 — Cloudflare Worker + D1
// POST /collect   頁面送事件（不需要鑰匙）
// GET  /stats     沒帶鑰匙：只有加總，沒有任何單一訪客的資料
//                 站主登入後（Authorization: Bearer <通行證>）：訪客、IP、路徑、log
// POST /login     密碼換通行證；第一次用一次性代碼設定密碼
// POST /own       站主：把某個瀏覽器或某幾次來訪標成自己，之後不計入統計
import { parseUA, BOT, DATACENTER } from './ua.js';
import { copyLegacy } from './legacy.js';
export { AnalyticsStore } from './legacy.js';

const SITES = [/^https:\/\/islanderwalk\.github\.io$/, /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/];
const TYPES = new Set(['node_enter', 'node_exit', 'node_click', 'marker_tap', 'map_tap', 'map_zoom', 'scroll_depth', 'language_switch', 'photo_view', 'video_play', 'video_progress', 'copy', 'outbound_click', 'error', 'perf']);
// Instagram、Facebook 會把自己的程式塞進頁面，它出錯不是這個網頁的錯
const INJECTED = /dispatchToBridge|sendPostMessage|webkit\.messageHandlers|_AutofillCallback|instantSearchSDK|^Script error\.?$/;
// Instagram 在個人檔案連結後面自己加 utm_source=ig&utm_content=link_in_bio
const srcOf = (x, utm) => x === 'ig' ? (utm && utm.content === 'link_in_bio' ? 'bio' : 'instagram') : x;
const params = x => typeof x === 'string' ? x.replace(/(^|&)(fbclid|igsh|igshid|gclid)=[^&]*/g, '').replace(/^&/, '') || null : null;
const DAY = 864e5, KABUL = 270, MAX_BODY = 48e3, MAX_EVENTS = 120, MAX_SEQ = 4000, WRITE_LIMIT = 80000;

const cut = (s, n) => typeof s === 'string' && s ? s.slice(0, n) : null;
const int = (x, lo, hi) => { x = Math.round(Number(x)); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : null; };
const num = x => { x = Number(x); return Number.isFinite(x) ? x : null; };
const ID = /^[A-Za-z0-9_-]{8,40}$/, NODE = /^[a-z]+:[A-Za-z0-9_.\/-]{1,60}$/;
const node = s => typeof s === 'string' && NODE.test(s) ? s : null;

function cors(req) {
  const o = req.headers.get('Origin');
  return o && SITES.some(r => r.test(o)) ? { 'Access-Control-Allow-Origin': o, 'Vary': 'Origin' } : { 'Vary': 'Origin' };
}
const json = (req, body, status = 200, more = {}) => new Response(typeof body === 'string' ? body : JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...cors(req), ...more }
});

// 每個機房節點各自計數；擋灌水用，不是精確配額
const seen = new Map();
function tooMany(key, limit) {
  const now = Date.now(); let r = seen.get(key);
  if (!r || now - r[1] > 60e3) { r = [0, now]; seen.set(key, r); if (seen.size > 5000) for (const [k, v] of seen) if (now - v[1] > 60e3) seen.delete(k); }
  return ++r[0] > limit;
}

/* 站主登入。密碼、代碼、通行證在資料庫裡都只有雜湊；密碼由站主自己設，不經過程式碼也不進 repo */
const enc = s => new TextEncoder().encode(s), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc(s))), rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const same = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
async function stretch(pw, salt) {              // 免費版一次請求約 10 毫秒運算，2 萬輪大約用掉一半
  const k = await crypto.subtle.importKey('raw', enc(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc(salt), iterations: 20000 }, k, 256));
}
async function isOwner(req, env) {
  const h = req.headers.get('Authorization') || '', k = h.startsWith('Bearer ') ? h.slice(7, 200) : ''; if (k.length < 12) return false;
  const d = await sha(k); if (env.OWNER_KEY && env.OWNER_KEY.length >= 12 && same(d, await sha(env.OWNER_KEY))) return true;   // 只有本機測試會設 OWNER_KEY
  return !!await env.DB.prepare('SELECT 1 x FROM auth WHERE k=?1 AND exp>?2').bind('t:' + d, Date.now()).first();
}
async function login(req, env) {
  const b = await req.json().catch(() => ({})), now = Date.now(), ip = req.headers.get('CF-Connecting-IP') || '', net = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip, fk = 'f:' + await sha(net);
  const pw = typeof b.password === 'string' ? b.password.slice(0, 200) : '', get = k => env.DB.prepare('SELECT v FROM auth WHERE k=?1 AND exp>?2').bind(k, now).first('v');
  if (Number(await get(fk)) >= 8) return json(req, { error: 'locked', minutes: 15 }, 429);
  const wrong = async e => { await env.DB.prepare(`INSERT INTO auth(k,v,exp) VALUES(?1,'1',?2) ON CONFLICT(k) DO UPDATE SET v=CASE WHEN exp>?3 THEN v+1 ELSE 1 END, exp=?2`).bind(fk, now + 9e5, now).run(); return json(req, { error: e }, 401); };
  const put = (k, v, exp) => env.DB.prepare('INSERT OR REPLACE INTO auth(k,v,exp) VALUES(?1,?2,?3)').bind(k, v, exp), q = [];
  if (b.code) {                                 // 一次性代碼：設新密碼，用過就作廢，舊的通行證全部失效
    const c = await get('claim'); if (!c || !same(c, await sha(String(b.code).slice(0, 100)))) return wrong('code');
    if (pw.length < 8) return json(req, { error: 'short' }, 400);
    const salt = rnd(16); q.push(env.DB.prepare(`DELETE FROM auth WHERE k='claim' OR k LIKE 't:%'`), put('pw', salt + ':' + await stretch(pw, salt), 9e15));
  } else {
    const v = await get('pw'); if (!v) return json(req, { error: 'unset' }, 409);
    const [salt, hash] = v.split(':'); if (!pw || !same(hash, await stretch(pw, salt))) return wrong('password');
  }
  const token = rnd(32); q.push(put('t:' + await sha(token), new Date(now).toISOString().slice(0, 10), now + 180 * DAY), env.DB.prepare('DELETE FROM auth WHERE k=?1').bind(fk));
  await env.DB.batch(q); return json(req, { token });
}
async function anon(...parts) {
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parts.join('|')))); return [...b.slice(0, 8)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const dayOf = (ts, off = KABUL) => new Date(ts + off * 6e4).toISOString().slice(0, 10);

/* ───────────── 收事件 ───────────── */
async function collect(req, env) {
  const origin = req.headers.get('Origin');
  if (origin && !SITES.some(r => r.test(origin))) return json(req, { error: 'origin' }, 403);
  const ip = req.headers.get('CF-Connecting-IP') || null;
  if (tooMany('c' + ip, 150)) return json(req, { error: 'slow down' }, 429);
  const raw = await req.text(); if (raw.length > MAX_BODY) return json(req, { error: 'too big' }, 413);
  let b; try { b = JSON.parse(raw); } catch { return json(req, { error: 'json' }, 400); }
  if (!b || typeof b !== 'object') return json(req, { error: 'json' }, 400);
  const now = Date.now(), cf = req.cf || {}, ua = req.headers.get('User-Agent') || '';
  if (b.v !== 2) return collectV1(req, env, b, { now, cf, ua, ip });
  if (!ID.test(b.sid || '') || (b.vid && !ID.test(b.vid))) return json(req, { error: 'id' }, 400);

  const s = b.s && typeof b.s === 'object' ? b.s : {}, d = s.d && typeof s.d === 'object' ? s.d : {}, r = b.r && typeof b.r === 'object' ? b.r : {};
  // 頁面時鐘可能不準：用伺服器時間校正，差太多就不採信
  const skew = num(b.now) ? now - b.now : 0, fix = t => { t = num(t); return t ? Math.min(now, Math.max(now - 2 * DAY, Math.round(t + skew))) : now; };
  const u = parseUA(ua, num(d.touch) || 0), org = cut(cf.asOrganization, 80);
  const kind = BOT.test(ua) || s.wd === true ? 'bot' : /example\.(com|org)/.test(s.ref || '') || (origin && /127\.0\.0\.1|localhost/.test(origin)) ? 'test' : 'visitor';
  const vid = b.min ? 'x' + await anon('min', ip, ua, dayOf(now)) : b.vid || 'x' + await anon(ip, ua, dayOf(now));
  const path = Array.isArray(r.path) ? r.path.slice(0, 200).map(p => Array.isArray(p) && node(p[0]) ? [p[0], int(p[1], 0, DAY) || 0] : null).filter(Boolean) : [];
  const t0 = fix(s.t0), utm = s.utm && typeof s.utm === 'object' ? Object.fromEntries(['source', 'medium', 'campaign', 'content', 'term'].map(k => [k, cut(s.utm[k], 80)]).filter(x => x[1])) : null;
  const clean = o => { const q = {}; for (const k of ['sw', 'sh', 'vw', 'vh', 'dpr', 'touch', 'cores', 'mem', 'batt', 'down', 'rtt']) if (num(o[k]) != null && o[k] !== null) q[k] = num(o[k]); for (const k of ['orient', 'scheme', 'net', 'etype']) if (cut(o[k], 24)) q[k] = cut(o[k], 24); for (const k of ['rm', 'save', 'charging']) if (typeof o[k] === 'boolean') q[k] = o[k]; return JSON.stringify(q); };
  const pf = b.p && typeof b.p === 'object' ? (() => { const q = {}; for (const k of ['ttfb', 'dcl', 'load', 'fcp', 'lcp', 'rerr']) if (b.p[k] != null && num(b.p[k]) != null) q[k] = int(b.p[k], 0, 6e5); return Object.keys(q).length ? JSON.stringify(q) : null; })() : null;
  const ev = (Array.isArray(b.e) ? b.e.slice(0, MAX_EVENTS) : []).map(e => {
    if (!Array.isArray(e) || !TYPES.has(e[2]) || (e[2] === 'error' && INJECTED.test(String(e[6])))) return null; const q = int(e[0], 0, 1e6); if (q == null || q > MAX_SEQ) return null;
    return [q, fix(e[1]), e[2], node(e[3]), node(e[4]), e[5] == null ? null : int(e[5], 0, DAY), e[6] == null ? null : cut(String(e[6]), e[2] === 'error' ? 600 : 160)];
  }).filter(Boolean);

  // 不想被記錄的人：只留一次來訪的計數，不留路徑、設備、位置細節和 IP
  const m = b.min ? 1 : 0, q = [];
  if (!m) q.push(env.DB.prepare(`INSERT INTO visitors(id,first_at,last_at,visits,kind) VALUES(?1,?2,?3,?4,?5)
    ON CONFLICT(id) DO UPDATE SET last_at=max(last_at,excluded.last_at), first_at=min(first_at,excluded.first_at), visits=max(visits,excluded.visits), kind=CASE WHEN kind='visitor' THEN excluded.kind ELSE kind END`)
    .bind(vid, fix(b.fa) || t0, now, int(b.n, 1, 1e5) || 1, kind));
  q.push(env.DB.prepare(`INSERT INTO sessions(id,vid,n,t0,t1,ms,ev,nodes,entry,exit,path,flags,src,ref,utm,qs,cc,region,city,lat,lon,ip,asn,org,colo,tls,http,dev,model,os,osv,br,brv,engine,app,ua,lang,langs,tz,tzo,d,perf,kind,dc)
    VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23,?24,?25,?26,?27,?28,?29,?30,?31,?32,?33,?34,?35,?36,?37,?38,?39,?40,?41,?42,
      COALESCE((SELECT kind FROM visitors WHERE id=?2 AND kind='owner'),?43),?44)
    ON CONFLICT(id) DO UPDATE SET t1=max(t1,excluded.t1), ms=max(COALESCE(ms,0),COALESCE(excluded.ms,0)), flags=flags|excluded.flags, perf=COALESCE(excluded.perf,perf),
      nodes=CASE WHEN excluded.ev>=ev THEN excluded.nodes ELSE nodes END, exit=CASE WHEN excluded.ev>=ev THEN excluded.exit ELSE exit END,
      path=CASE WHEN excluded.ev>=ev THEN excluded.path ELSE path END, lang=COALESCE(excluded.lang,lang), kind=CASE WHEN excluded.kind='owner' THEN 'owner' ELSE kind END, ev=max(ev,excluded.ev)`)
    .bind(b.sid, vid, m ? null : int(b.n, 1, 1e5), t0, fix(r.t1), int(r.ms, 0, DAY), int(r.ev, 0, 1e6) || 0, m ? null : path.length, m ? null : node(s.entry), m ? null : node(r.exit), m ? null : JSON.stringify(path), m ? 0 : int(r.flags, 0, 255) || 0,
      srcOf(cut(s.src, 60), utm), m ? null : cut(s.ref, 300), m || !utm || !Object.keys(utm).length ? null : JSON.stringify(utm), m ? null : cut(params(s.qs), 200),
      cut(cf.country, 2), m ? null : cut(cf.region, 60), m ? null : cut(cf.city, 60), m || num(cf.latitude) == null ? null : Math.round(cf.latitude * 10) / 10, m || num(cf.longitude) == null ? null : Math.round(cf.longitude * 10) / 10,
      m ? null : ip, m ? null : num(cf.asn), m ? null : org, m ? null : cut(cf.colo, 8), m ? null : cut(cf.tlsVersion, 12), m ? null : cut(cf.httpProtocol, 12),
      u.dev, m ? null : u.model, u.os, m ? null : u.osv, m ? null : u.br, m ? null : u.brv, m ? null : u.engine, u.app, m ? null : cut(ua, 400),
      cut(s.lang, 20), m ? null : cut(Array.isArray(s.langs) ? s.langs.join(',') : null, 120), m ? null : cut(s.tz, 50), m ? null : int(s.tzo, -900, 900), m ? null : clean(d), pf, kind, org && DATACENTER.test(org) ? 1 : 0));
  if (ev.length && !m) q.push(env.DB.prepare(`INSERT OR IGNORE INTO events(sid,seq,ts,type,node,prev,ms,val)
    SELECT ?1,json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),json_extract(value,'$[3]'),json_extract(value,'$[4]'),json_extract(value,'$[5]'),json_extract(value,'$[6]') FROM json_each(?2)`).bind(b.sid, JSON.stringify(ev)));
  const wk = 'w' + new Date(now).toISOString().slice(0, 10);
  q.push(env.DB.prepare(`INSERT INTO meta(k,v) VALUES(?1,?2) ON CONFLICT(k) DO UPDATE SET v=v+excluded.v RETURNING v`).bind(wk, 5 + ev.length * 2));
  try {
    const res = await env.DB.batch(q), used = res[res.length - 1].results?.[0]?.v || 0;
    return json(req, used > WRITE_LIMIT ? { ok: 1, lite: 1 } : { ok: 1 });         // 快到每日上限時，請頁面停送細碎事件
  } catch (e) {
    console.log('collect', e.message); return json(req, { ok: 0, full: 1 }, 202);   // 額度用完只是少記，不影響訪客看地圖
  }
}

/* 舊頁面還在快取裡的人送來的 v1 格式：沒有編號也沒有順序，只當成一次來訪 */
async function collectV1(req, env, b, { now, cf, ua, ip }) {
  if (typeof b.path !== 'string' && typeof b.src !== 'string') return json(req, { error: 'format' }, 400);
  const u = parseUA(ua, 0), org = cut(cf.asOrganization, 80), vid = 'x' + await anon(ip, ua, dayOf(now)), sid = 'o' + await anon(ip, ua, Math.floor(now / 18e5));
  const kind = BOT.test(ua) ? 'bot' : /example\.(com|org)/.test(b.ref || '') ? 'test' : 'visitor', w = /^(\d+)x(\d+)$/.exec(b.screen || '');
  try {
    await env.DB.prepare(`INSERT INTO sessions(id,vid,v,t0,t1,ms,src,ref,cc,region,city,lat,lon,ip,asn,org,dev,model,os,osv,br,brv,engine,app,ua,lang,tz,d,kind,dc)
      VALUES(?1,?2,1,?3,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23,?24,?25,?26,?27,?28) ON CONFLICT(id) DO UPDATE SET t1=max(t1,excluded.t1), ms=max(COALESCE(ms,0),COALESCE(excluded.ms,0))`)
      .bind(sid, vid, now, num(b.dwell) ? int(b.dwell * 1000, 0, DAY) : null, cut(b.src, 60), cut(b.ref, 300), cut(cf.country, 2), cut(cf.region, 60), cut(cf.city, 60), num(cf.latitude) == null ? null : Math.round(cf.latitude * 10) / 10, num(cf.longitude) == null ? null : Math.round(cf.longitude * 10) / 10,
        ip, num(cf.asn), org, u.dev, u.model, u.os, u.osv, u.br, u.brv, u.engine, u.app, cut(ua, 400), cut(b.lang, 20), cut(b.tz, 50), w ? JSON.stringify({ sw: +w[1], sh: +w[2] }) : null, kind, org && DATACENTER.test(org) ? 1 : 0).run();
  } catch (e) { console.log('v1', e.message); return json(req, { ok: 0 }, 202); }
  return json(req, { ok: 1 });
}

/* ───────────── 讀統計 ───────────── */
const range = p => {
  const now = Date.now(), days = int(p.get('days') || 30, 1, 400) || 30, to = num(p.get('to')) || now;
  return { from: num(p.get('from')) || to - days * DAY, to: to === now ? now + 6e4 : to, days };
};
// 篩選條件只允許白名單欄位，值一律用參數帶入
function filters(p, pre = 's.') {
  const w = [], a = [], many = (col, v) => { const x = v.split(',').filter(Boolean).slice(0, 30); w.push(`${pre}${col} IN (${x.map(() => '?').join(',')})`); a.push(...x.map(y => y.slice(0, 80))); };
  if (p.get('country')) many('cc', p.get('country')); if (p.get('device')) many('dev', p.get('device')); if (p.get('source')) many('src', p.get('source'));
  const hide = (p.get('hide') ?? 'owner,bot,test').split(',').filter(x => ['owner', 'bot', 'test'].includes(x)); if (hide.length) w.push(`${pre}kind NOT IN (${hide.map(x => `'${x}'`).join(',')})`);
  return { w, a };
}
const ROW = `json_array(id,vid,n,t0,ms,ev,nodes,entry,exit,json(COALESCE(path,'null')),flags,src,ref,json(COALESCE(utm,'null')),cc,region,city,lat,lon,ip,asn,org,dev,model,os,osv,br,brv,app,lang,tz,json(COALESCE(d,'null')),json(COALESCE(perf,'null')),kind,dc,v)`;
export const COLS = ['id', 'vid', 'n', 't0', 'ms', 'ev', 'nodes', 'entry', 'exit', 'path', 'flags', 'src', 'ref', 'utm', 'cc', 'region', 'city', 'lat', 'lon', 'ip', 'asn', 'org', 'dev', 'model', 'os', 'osv', 'br', 'brv', 'app', 'lang', 'tz', 'd', 'perf', 'kind', 'dc', 'v'];

async function owner(req, env, url) {
  const p = url.searchParams, DB = env.DB, R = range(p), view = p.get('visitor_id') ? 'visitor' : p.get('session_id') ? 'session' : p.get('view') || (p.get('group_by') ? 'group' : 'summary');
  const all = async (sql, ...a) => (await DB.prepare(sql).bind(...a).all()).results, off = int(p.get('tz') ?? KABUL, -900, 900) ?? KABUL;

  if (view === 'sessions') {                    // 一次來訪一列，畫面在手機上自己交叉篩選，不用每點一下就問一次後端
    const SIZE = 300, pages = 14, st = DB.prepare(`SELECT json_group_array(json(j)) j, count(*) c FROM (SELECT ${ROW} j FROM sessions WHERE t0>=?1 AND t0<?2 ORDER BY t0 DESC LIMIT ${SIZE} OFFSET ?3)`);
    const n = (await all('SELECT count(*) c FROM sessions WHERE t0>=?1 AND t0<?2', R.from, R.to))[0].c, k = Math.min(pages, Math.ceil(n / SIZE)), out = k ? await DB.batch(Array.from({ length: k }, (_, i) => st.bind(R.from, R.to, i * SIZE))) : [];
    const first = (await all('SELECT min(t0) a, (SELECT min(t0) FROM sessions WHERE v=2) b FROM sessions'))[0];
    return json(req, `{"cols":${JSON.stringify(COLS)},"total":${n},"sent":${Math.min(n, k * SIZE)},"since":${first.a || 'null'},"deepSince":${first.b || 'null'},"now":${Date.now()},"rows":[${out.map(x => x.results[0].j.slice(1, -1)).filter(Boolean).join(',')}]}`);
  }
  if (view === 'visitor' || view === 'session') {
    const S = view === 'visitor' ? await all('SELECT * FROM sessions WHERE vid=?1 ORDER BY t0 DESC LIMIT 60', p.get('visitor_id')) : await all('SELECT * FROM sessions WHERE id=?1', p.get('session_id'));
    if (!S.length) return json(req, { error: 'not found' }, 404);
    const E = await all(`SELECT sid,seq,ts,type,node,prev,ms,val FROM events WHERE sid IN (${S.map(() => '?').join(',')}) ORDER BY sid,seq LIMIT 4000`, ...S.map(s => s.id));
    for (const s of S) { for (const k of ['path', 'utm', 'd', 'perf']) s[k] = s[k] ? JSON.parse(s[k]) : null; }
    return json(req, { visitor: (await all('SELECT * FROM visitors WHERE id=?1', S[0].vid))[0] || null, sessions: S, events: E.filter(e => e.type !== 'error' || !INJECTED.test(e.val || '')) });
  }
  if (view === 'events' || view === 'live') {   // log：關鍵字比對節點、城市、設備、來源、電信商、IP
    const f = filters(p), w = [...f.w, `NOT (e.type='error' AND e.val LIKE '%dispatchToBridge%')`], a = f.a, inList = (col, v) => { const x = v.split(',').filter(Boolean).slice(0, 20); w.push(`e.${col} IN (${x.map(() => '?').join(',')})`); a.push(...x); };
    if (p.get('type')) inList('type', p.get('type')); if (p.get('node')) inList('node', p.get('node'));
    const q = (p.get('q') || '').trim().slice(0, 60); if (q) { const like = '%' + q.replace(/[\\%_]/g, '\\$&') + '%'; const c = ['e.node', 'e.val', 'e.type', 's.city', 's.region', 's.cc', 's.model', 's.br', 's.ref', 's.src', 's.org', 's.ip', 's.vid'], or = c.map(x => `${x} LIKE ? ESCAPE '\\'`), v = c.map(() => like);
      // 中文名稱在頁面那邊先換成代號再帶過來：謝瓦基 → sight:shewaki-stupa、台灣 → TW
      for (const [k, col] of [['qn', 'e.node'], ['qc', 's.cc'], ['qs', 's.src'], ['qd', 's.dev']]) { const x = (p.get(k) || '').split(',').filter(Boolean).slice(0, 25); if (x.length) { or.push(`${col} IN (${x.map(() => '?').join(',')})`); v.push(...x); } }
      w.push('(' + or.join(' OR ') + ')'); a.push(...v); }
    if (p.get('after')) { w.push('e.ts>?'); a.push(num(p.get('after')) || 0); } else { w.push('e.ts>=?', 'e.ts<=?'); a.push(R.from, num(p.get('before')) || R.to); }
    const lim = int(p.get('limit') || 60, 1, 1000), skip = int(p.get('skip') || 0, 0, 1e5);
    const rows = await all(`SELECT e.ts,e.type,e.node,e.prev,e.ms,e.val,e.sid,e.seq,s.vid,s.cc,s.city,s.dev,s.model,s.src,s.ref,s.ip,s.org,s.kind,s.dc FROM events e JOIN sessions s ON s.id=e.sid WHERE ${w.join(' AND ')} ORDER BY e.ts DESC,e.seq DESC LIMIT ${lim} OFFSET ${skip}`, ...a);
    const online = view === 'live' ? (await all(`SELECT count(DISTINCT vid) c FROM sessions WHERE t1>?1 AND kind='visitor'`, Date.now() - 3e5))[0].c : undefined;
    return json(req, { now: Date.now(), online, rows });
  }
  const f = filters(p, ''), W = ['t0>=?', 't0<?', ...f.w].join(' AND '), A = [R.from, R.to, ...f.a], EV = `FROM events e JOIN sessions s ON s.id=e.sid WHERE s.t0>=? AND s.t0<? ${filters(p).w.map(x => 'AND ' + x).join(' ')}`;
  if (view === 'nodes') return json(req, { rows: await all(`SELECT e.node, sum(e.type='node_enter') enters, count(DISTINCT CASE WHEN e.type='node_enter' THEN e.sid END) visits, sum(e.type IN ('marker_tap','node_click')) clicks, sum(CASE WHEN e.type='node_exit' THEN e.ms END) ms, sum(e.type='node_exit') timed, (SELECT count(*) FROM sessions x WHERE x.exit=e.node AND x.t0>=? AND x.t0<?) exits ${EV} AND e.node IS NOT NULL GROUP BY e.node ORDER BY enters DESC LIMIT 300`, R.from, R.to, ...A) });
  if (view === 'flow') return json(req, { rows: await all(`SELECT COALESCE(e.prev,'start:'||COALESCE(s.src,'direct')) a, e.node b, count(*) n ${EV} AND e.type='node_enter' GROUP BY 1,2 ORDER BY n DESC LIMIT 400`, ...A) });
  if (view === 'funnel') return json(req, (await all(`SELECT count(*) visits, sum(flags&1>0) map, sum(flags&2>0) sight, sum(flags&4>0) act FROM sessions WHERE v=2 AND ${W}`, ...A))[0]);
  if (view === 'retention') return json(req, { visits: await all(`SELECT min(n,10) n, count(*) c FROM sessions WHERE v=2 AND ${W} GROUP BY 1 ORDER BY 1`, ...A), ...(await all(`SELECT count(DISTINCT vid) visitors, count(DISTINCT CASE WHEN n>1 THEN vid END) again FROM sessions WHERE v=2 AND ${W}`, ...A))[0] });
  if (view === 'hours') return json(req, { tz: off, rows: await all(`SELECT cast(strftime('%w',(t0+?*60000)/1000,'unixepoch') AS int) d, cast(strftime('%H',(t0+?*60000)/1000,'unixepoch') AS int) h, count(*) c FROM sessions WHERE ${W} GROUP BY 1,2`, off, off, ...A) });
  const DIM = { source: 'src', country: 'cc', city: 'city', device: 'dev', language: 'lang', model: 'model', os: "os||' '||COALESCE(osv,'')", browser: 'br', isp: 'org', timezone: 'tz', day: `date((t0+${off}*60000)/1000,'unixepoch')` };
  if (view === 'group') {
    if (p.get('group_by') === 'node') { p.delete('group_by'); p.set('view', 'nodes'); return owner(req, env, url); }
    const c = DIM[p.get('group_by')]; if (!c) return json(req, { error: 'group_by', allowed: ['node', ...Object.keys(DIM)] }, 400);
    return json(req, { rows: await all(`SELECT ${c} name, count(*) visits, count(DISTINCT vid) visitors, round(avg(NULLIF(ms,0))) ms FROM sessions WHERE ${W} GROUP BY 1 ORDER BY visits DESC LIMIT 200`, ...A) });
  }
  return json(req, (await all(`SELECT count(*) total, count(DISTINCT vid) visitors, round(avg(NULLIF(ms,0))) ms, sum(kind='owner') owner, sum(kind='bot') bot, sum(kind='test') test, sum(v=1) v1 FROM sessions WHERE ${W}`, ...A))[0]);
}

/* 公開版：只有加總。國家少於 5 次的併進「其他」，免得從一兩筆猜出是誰 */
async function publicStats(req, env, url) {
  const days = int(url.searchParams.get('days') || 30, 1, 90) || 30, now = Date.now(), today = dayOf(now), from = dayOf(now - (days - 1) * DAY), start = d => Date.parse(d + 'T00:00:00Z') - KABUL * 6e4, q = s => env.DB.prepare(s);
  // 已經加總過的日子讀 daily，之後的日子（通常只有今天）直接數；跨過午夜到加總完成之間也不會少算
  const sum0 = (await q(`SELECT COALESCE(sum(visits),0) c, min(CASE WHEN visits>0 THEN day END) since, max(day) last FROM daily WHERE k='all' AND day<?1`).bind(today).first()) || {}, edge = sum0.last ? start(sum0.last) + DAY : 0, live = `kind='visitor' AND (t0>=${edge}${sum0.since ? ` OR t0<${start(sum0.since)}` : ''})`, D = `date((t0+${KABUL}*60000)/1000,'unixepoch')`;
  const [past, cur, curDim, uniq] = (await env.DB.batch([
    q(`SELECT day,k,v,visits,ms,timed FROM daily WHERE day>=?1 AND day<?2 AND k IN ('all','cc','node')`).bind(from, today),
    q(`SELECT ${D} day, count(*) visits, sum(ms) ms, sum(ms>0) timed FROM sessions WHERE ${live} GROUP BY 1`),
    q(`SELECT 'cc' k, COALESCE(cc,'') v, count(*) visits FROM sessions WHERE ${live} AND t0>=${start(from)} GROUP BY 2 UNION ALL SELECT 'node', e.node, count(DISTINCT e.sid) FROM events e JOIN sessions s ON s.id=e.sid WHERE s.kind='visitor' AND (s.t0>=${edge}${sum0.since ? ` OR s.t0<${start(sum0.since)}` : ''}) AND s.t0>=${start(from)} AND e.type IN ('node_enter','node_click') AND e.node LIKE 'sight:%' GROUP BY 2`),
    q(`SELECT count(DISTINCT vid) c, (SELECT min(e.ts) FROM events e JOIN sessions s ON s.id=e.sid WHERE s.kind='visitor' AND e.node LIKE 'sight:%') deep FROM sessions WHERE kind='visitor' AND t0>=${start(from)}`)
  ])).map(r => r.results);
  const T = {}, add = (k, v, n) => { (T[k] ||= {})[v] = (T[k]?.[v] || 0) + n; }; let ms = 0, timed = 0, total = sum0.c || 0; const daily = {};
  for (const r of past) { if (r.k === 'all') { daily[r.day] = r.visits; ms += r.ms || 0; timed += r.timed || 0; } else add(r.k, r.v, r.visits); }
  for (const r of cur) { total += r.visits; if (r.day >= from) { daily[r.day] = (daily[r.day] || 0) + r.visits; ms += r.ms || 0; timed += r.timed || 0; } }
  for (const r of curDim) add(r.k, r.v, r.visits); daily[today] ||= 0;
  const list = (k, name) => Object.entries(T[k] || {}).filter(x => x[0]).sort((a, b) => b[1] - a[1]).map(([v, c]) => ({ [name]: v, count: c }));
  const cc = list('cc', 'country'), big = cc.filter(c => c.count >= 5), rest = cc.filter(c => c.count < 5).reduce((a, c) => a + c.count, 0); if (rest) big.push({ country: '', count: rest });
  const sum = Object.values(daily).reduce((a, b) => a + b, 0);
  return json(req, { v: 2, public: true, days, since: [sum0.since, ...cur.map(r => r.day)].filter(Boolean).sort()[0] || today, total, inRange: sum, today: daily[today], uniqueVisitors: uniq[0].c, avgStaySec: timed ? Math.round(ms / timed / 1000) : null, daily: Object.entries(daily).sort(), countries: big, hotSpots: list('node', 'name').slice(0, 10), spotsSince: uniq[0].deep ? dayOf(uniq[0].deep) : null }, 200, { 'Cache-Control': 'public, max-age=60' });
}

/* 每天凌晨：把前幾天加總進 daily；RETENTION_DAYS 有設才刪舊的動作明細（預設不刪） */
export async function rollup(env, now = Date.now(), back = 3) {
  back = Math.min(back, 7);                       // 免費版一次執行最多 50 句查詢
  for (let i = 1; i <= back; i++) {
    const day = dayOf(now - i * DAY), a = Date.parse(day + 'T00:00:00Z') - KABUL * 6e4, b = a + DAY, S = `FROM sessions WHERE kind='visitor' AND t0>=${a} AND t0<${b}`, put = (k, v) => `INSERT OR REPLACE INTO daily(day,k,v,visits,visitors,ms,timed) SELECT '${day}','${k}',${v},count(*),count(DISTINCT vid),sum(ms),sum(ms>0) ${S} GROUP BY 3`;
    await env.DB.batch([env.DB.prepare(`DELETE FROM daily WHERE day='${day}'`), env.DB.prepare(`INSERT INTO daily(day,k,v,visits,visitors,ms,timed) SELECT '${day}','all','',count(*),count(DISTINCT vid),sum(ms),sum(ms>0) ${S}`),
      env.DB.prepare(put('cc', `COALESCE(cc,'')`)), env.DB.prepare(put('dev', `COALESCE(dev,'')`)), env.DB.prepare(put('src', `COALESCE(src,'direct')`)),
      env.DB.prepare(`INSERT OR REPLACE INTO daily(day,k,v,visits,visitors,ms,timed) SELECT '${day}','node',e.node,count(DISTINCT e.sid),count(DISTINCT s.vid),sum(CASE WHEN e.type='node_exit' THEN e.ms END),sum(e.type='node_exit') FROM events e JOIN sessions s ON s.id=e.sid WHERE s.kind='visitor' AND s.t0>=${a} AND s.t0<${b} AND e.type IN ('node_enter','node_exit','node_click') AND e.node LIKE 'sight:%' GROUP BY e.node`)]);
  }
  const keep = int(env.RETENTION_DAYS, 0, 5000); if (keep >= 30) await env.DB.prepare('DELETE FROM events WHERE ts<?1').bind(now - keep * DAY).run();
  await env.DB.prepare(`DELETE FROM meta WHERE k LIKE 'w%' AND k<?1`).bind('w' + new Date(now - 40 * DAY).toISOString().slice(0, 10)).run();
  await env.DB.prepare('DELETE FROM auth WHERE exp<?1').bind(now).run();
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), P = url.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors(req), 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Max-Age': '86400' } });
    try {
      if (P === '/collect' && req.method === 'POST') return await collect(req, env);
      const ip = req.headers.get('CF-Connecting-IP');
      if (P === '/stats' && req.method === 'GET') {
        if (tooMany('s' + ip, 120)) return json(req, { error: 'slow down' }, 429);
        if (await isOwner(req, env)) return await owner(req, env, url);
        // 帶了錯的鑰匙，或沒鑰匙卻要明細，都拒絕；不透露鑰匙有沒有設定以外的事
        if (req.headers.get('Authorization') || ['view', 'visitor_id', 'session_id', 'group_by'].some(k => url.searchParams.has(k))) { if (tooMany('k' + ip, 12)) return json(req, { error: 'slow down' }, 429); return json(req, { error: 'key' }, 401); }
        return await publicStats(req, env, url);
      }
      if (P === '/login' && req.method === 'POST') { if (tooMany('l' + ip, 20)) return json(req, { error: 'slow down' }, 429); return await login(req, env); }
      if (P === '/logout' && req.method === 'POST') {
        const h = (req.headers.get('Authorization') || '').slice(7, 200), all = (await req.json().catch(() => ({}))).all && await isOwner(req, env);
        await env.DB.prepare(`DELETE FROM auth WHERE k=?1${all ? ` OR k LIKE 't:%'` : ''}`).bind('t:' + await sha(h)).run(); return json(req, { ok: 1 });
      }
      if (P === '/own' && req.method === 'POST') {
        if (!await isOwner(req, env)) { tooMany('k' + ip, 12); return json(req, { error: 'key' }, 401); }
        const b = await req.json().catch(() => ({})), ids = (Array.isArray(b.vids) ? b.vids : [b.vid]).filter(x => ID.test(x || '')).slice(0, 50), sids = (Array.isArray(b.sids) ? b.sids : []).filter(x => ID.test(x || '')).slice(0, 1000), k = b.on === false ? 'visitor' : 'owner';
        if (!ids.length && !sids.length) return json(req, { error: 'id' }, 400);
        const q = ids.slice(0, 20).flatMap(id => [env.DB.prepare(`INSERT INTO visitors(id,first_at,last_at,visits,kind) VALUES(?1,?2,?2,1,?3) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind`).bind(id, Date.now(), k), env.DB.prepare('UPDATE sessions SET kind=?2 WHERE vid=?1').bind(id, k)]);
        if (sids.length) q.push(env.DB.prepare('UPDATE sessions SET kind=?2 WHERE id IN (SELECT value FROM json_each(?1))').bind(JSON.stringify(sids), k));
        const old = (await env.DB.prepare(`SELECT min(t0) a FROM sessions WHERE ${ids.length ? `vid IN (${ids.map(() => '?').join(',')})` : `id IN (SELECT value FROM json_each(?))`}`).bind(...(ids.length ? ids : [JSON.stringify(sids)])).first('a')) || Date.now();
        await env.DB.batch(q); await rollup(env, Date.now(), 7);           // 公開數字跟著改；更早的日子由頁面接著叫 /rollup
        return json(req, { ok: 1, marked: ids.length || sids.length, kind: k, oldest: old });
      }
      if (P === '/rollup' && req.method === 'POST') {   // 搬舊資料或改過標記後，重算某一天之前的 7 天
        if (!await isOwner(req, env)) { tooMany('k' + ip, 12); return json(req, { error: 'key' }, 401); }
        await rollup(env, (num(url.searchParams.get('before')) || Date.now()), 7); return json(req, { ok: 1 });
      }
      if (env.LEGACY_COPY && P === '/' + env.LEGACY_COPY) return json(req, await copyLegacy(env));
      if (P === '/health') return json(req, { ok: true, v: 2, owner: !!await env.DB.prepare(`SELECT 1 x FROM auth WHERE k='pw'`).first() });
      return json(req, { error: 'not found' }, 404);
    } catch (e) { console.log(P, e.stack || e.message); return json(req, { error: 'server' }, 500); }
  },
  async scheduled(_, env) { await rollup(env); }
};
