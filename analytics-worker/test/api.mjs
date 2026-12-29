// node test/api.mjs [base]   Worker 的規則：對帳、冪等、權限、隱私
const B = process.argv[2] || 'http://127.0.0.1:8787', KEY = 'local-test-key-000', now = Date.now(); let bad = 0;
const ok = (n, c, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + n, c ? '' : JSON.stringify(x).slice(0, 300)); if (!c) bad++; };
const IG = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/23A355 Instagram 405.1.0.27.75 (iPhone18,2; iOS 26_0_1; zh_TW; zh-Hant; scale=3.00; 1320x2868; 817093285)';
const post = (b, h = {}) => fetch(B + '/collect', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b), headers: { 'User-Agent': IG, 'Content-Type': 'text/plain', ...h } });
const get = async (q, k) => { const r = await fetch(B + '/stats' + q, { headers: k ? { Authorization: 'Bearer ' + k } : {} }); return [r.status, await r.json(), r.headers]; };
const R = Math.random().toString(36).slice(2, 8), vid = 'v' + R + 'aaaaaa', sid = 's' + R + 'aaaaaa';
const base = (x = {}) => ({ v: 2, now, vid, sid, n: 1, fa: now - 9e4, s: { t0: now - 9e4, src: 'bio', ref: 'https://l.instagram.com/', utm: { source: 'ig' }, qs: 'src=bio', entry: 'map:north', lang: 'zh-TW', langs: ['zh-TW', 'en'], tz: 'Asia/Taipei', tzo: 480, d: { sw: 440, sh: 956, dpr: 3, touch: 5, scheme: 'dark', cores: 8 } }, ...x });
const e1 = [[1, now - 9e4, 'node_enter', 'map:north', null], [2, now - 6e4, 'marker_tap', 'sight:shewaki', 'map:north'], [3, now - 6e4, 'node_enter', 'sight:shewaki', 'map:north']], e2 = [[4, now - 2e4, 'node_exit', 'sight:shewaki', null, 40000, '{"read":80,"p":4}'], [5, now - 2e4, 'outbound_click', 'out:maps', 'sight:shewaki', null, 'sight:shewaki']];
const r2 = { t1: now - 1e4, ms: 80000, ev: 5, flags: 7, exit: 'sight:shewaki', path: [['map:north', 30000], ['sight:shewaki', 40000]] }, r1 = { t1: now - 6e4, ms: 30000, ev: 3, flags: 3, exit: 'sight:shewaki', path: [['map:north', 30000]] };

ok('batch accepted', (await post(base({ e: e1, r: r1 }))).ok); ok('second batch', (await post(base({ e: e2, r: r2, p: { ttfb: 120, fcp: 800 } }))).ok);
await post(base({ e: e1, r: r1 }));                                                   // the first one again, late
let [st, j] = await get('?visitor_id=' + vid, KEY); const S = j.sessions?.[0];
ok('one session, five events, no doubles', st === 200 && j.sessions.length === 1 && j.events.length === 5, j);
ok('a late old batch does not undo newer totals', S?.ms === 80000 && S.path.length === 2 && S.ev === 5 && S.flags === 7, S);
ok('device read from Instagram UA', S?.model === 'iPhone 17 Pro Max' && S.osv === '26.0' && S.app === 'Instagram', [S?.model, S?.osv, S?.app]);
ok('what iPhone does not give stays empty', S?.d.mem === undefined && S.d.batt === undefined && S.d.net === undefined, S?.d); ok('speed kept', S?.perf?.fcp === 800, S?.perf);
ok('path order', j.events.map(e => e.seq).join() === '1,2,3,4,5' && j.events[1].prev === 'map:north', j.events);

ok('no key: single visitor refused', (await get('?visitor_id=' + vid))[0] === 401); ok('wrong key refused', (await get('?view=sessions', 'nope-nope-nope'))[0] === 401); ok('no key: log refused', (await get('?view=events'))[0] === 401);
let [ps, pub, ph] = await get('?days=30'); const t = JSON.stringify(pub);
ok('public page has totals only', ps === 200 && pub.total >= 0 && !/"ip"|"vid"|"isp"|"org"|"city"|"ua"|recent/.test(t) && !t.includes(vid) && !t.includes('127.0.0.1'), pub);
ok('bad json refused', (await post('{oops')).status === 400); ok('bad id refused', (await post(base({ sid: "x' OR 1=1" }))).status === 400); ok('too big refused', (await post('{"v":2,"x":"' + 'a'.repeat(60000) + '"}')).status === 413);
ok('other sites refused', (await post(base(), { Origin: 'https://evil.example' })).status === 403);
await post(base({ e: [[6, now, 'drop table', 'sight:x', null], [7, now, 'node_enter', "sight:x';--", null], [8, now, 'copy', 'sight:shewaki', null, null, 'x'.repeat(999)]], r: { ...r2, ev: 8 } }));
[, j] = await get('?session_id=' + sid, KEY); ok('unknown types dropped, bad node blanked, long text cut', j.events.length === 7 && j.events.find(e => e.seq === 7).node === null && j.events.find(e => e.seq === 8).val.length === 160, j.events.slice(-3));

// Instagram 自己加的參數、自己塞的程式
const s9 = 's' + R + 'iiiiii', bb = base({ sid: s9, vid: 'v' + R + 'iiiiii', e: [...e1, [4, now, 'error', 'map:north', null, null, 'promise: x ⏎ postMessage@[native code] ⏎ dispatchToBridge@https://a/:1:42'], [5, now, 'error', 'map:north', null, null, 'boom ⏎ show@https://a/:2000:5']], r: r1 });
bb.s = { ...bb.s, src: 'ig', utm: { source: 'ig', medium: 'social', content: 'link_in_bio' }, qs: 'utm_source=ig&utm_content=link_in_bio&fbclid=PAZXh0bgNh' }; await post(bb); [, j] = await get('?session_id=' + s9, KEY);
ok('Instagram bio link counts as bio, click id dropped', j.sessions[0].src === 'bio' && j.sessions[0].qs === 'utm_source=ig&utm_content=link_in_bio', j.sessions[0]);
ok('errors of Instagram\'s own script dropped, ours kept', j.events.filter(e => e.type === 'error').map(e => e.val).join() === 'boom ⏎ show@https://a/:2000:5', j.events);
bb.sid = 's' + R + 'jjjjjj'; bb.vid = 'v' + R + 'jjjjjj'; bb.s = { ...bb.s, utm: { source: 'ig' } }; await post(bb); [, j] = await get('?session_id=' + bb.sid, KEY); ok('other Instagram links count as Instagram', j.sessions[0].src === 'instagram', j.sessions[0]);

const s2 = 's' + R + 'bbbbbb'; await post(base({ sid: s2, vid: 'v' + R + 'bbbbbb', min: 1, e: e1, r: r1 }));
[, j] = await get('?session_id=' + s2, KEY); const M = j.sessions[0]; ok('opted out: counted, nothing else kept', M && !M.ip && !M.path && !M.city && !M.ua && !M.model && !M.tz && j.events.length === 0 && M.vid !== 'v' + R + 'bbbbbb', M);
const s3 = 's' + R + 'cccccc'; await post(base({ sid: s3, vid: 'v' + R + 'cccccc', e: e1, r: r1 }), { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' }); [, j] = await get('?session_id=' + s3, KEY); ok('bot flagged', j.sessions[0].kind === 'bot', j.sessions[0]?.kind);
const [, a0] = await get('?view=summary', KEY), ow = await fetch(B + '/own', { method: 'POST', body: JSON.stringify({ vid }), headers: { Authorization: 'Bearer ' + KEY } }); const [, a1] = await get('?view=summary', KEY);
ok('own visits leave the totals', ow.ok && a1.total === a0.total - 1, [a0, a1]); ok('own without key refused', (await fetch(B + '/own', { method: 'POST', body: '{}' })).status === 401);
await post(base({ e: [[9, now, 'copy', 'sight:shewaki', null]], r: { ...r2, ev: 9 } })); [, j] = await get('?session_id=' + sid, KEY); ok('and stay out on the next batch', j.sessions[0].kind === 'owner', j.sessions[0].kind);

[, j] = await get('?view=sessions&hide=', KEY); const i = Object.fromEntries(j.cols.map((c, k) => [c, k])), row = j.rows.find(r => r[i.id] === sid); ok('session table', row && row[i.path].length === 2 && row[i.utm].source === 'ig' && row.length === j.cols.length && j.total === j.rows.length, [j.total, j.rows.length, row]);
for (const v of ['nodes', 'flow', 'funnel', 'retention', 'hours', 'live']) { const [c, x] = await get(`?view=${v}&hide=`, KEY); ok('view ' + v, c === 200 && !x.error, x); }
for (const g of ['source', 'country', 'city', 'device', 'language', 'model', 'os', 'browser', 'isp', 'timezone', 'day', 'node']) { const [c, x] = await get(`?group_by=${g}&hide=`, KEY); ok('group ' + g, c === 200 && x.rows.length > 0, x); }
[, j] = await get('?view=flow&hide=', KEY); ok('flow: map → stupa counted', j.rows.some(r => r.a === 'map:north' && r.b === 'sight:shewaki' && r.n >= 1), j.rows);
[, j] = await get('?view=events&hide=&q=shewaki&type=outbound_click', KEY); ok('log search with a type filter', j.rows.length >= 1 && j.rows.every(r => r.type === 'outbound_click'), j.rows[0]);
[, j] = await get("?view=events&hide=&q=%27%20OR%201%3D1%20--", KEY); ok('log search is not injectable', Array.isArray(j.rows) && j.rows.length === 0, j); [, j] = await get('?view=events&hide=&q=%25', KEY); ok('percent sign is a character, not a wildcard', j.rows.length === 0, j.rows?.length);
const v1 = { src: 'bio', ref: '', path: '/odyssey-eye/afghanistan/', lang: 'zh-TW', tz: 'Asia/Taipei', screen: '390x844', dwell: 0 }, UA1 = { 'User-Agent': IG + ' t' + R }; await post(v1, UA1); await post({ ...v1, dwell: 42 }, UA1); await post({ ...v1, kind: 'click', action: 'spot', label: 'x' }, UA1);
[, j] = await get('?view=sessions&hide=', KEY); const o = j.rows.filter(r => r[i.v] === 1 && r[i.t0] >= now - 5000); ok('old page format still counts once, with its stay', o.length === 1 && o[0][i.ms] === 42000 && o[0][i.path] === null, o);
// public totals: rolled-up days plus today must equal a straight count
const [, before] = await get('?days=30'); await fetch(B + '/rollup', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY } }); const [, after] = await get('?days=30'); const [, own] = await get('?view=summary&days=90', KEY);
ok('public total equals the owner total, before and after the nightly sum', before.total === after.total && after.total === own.total, [before.total, after.total, own.total]); ok('trend adds up to the range', after.daily.reduce((a, d) => a + d[1], 0) === after.inRange, after.daily);
ok('rollup without key refused', (await fetch(B + '/rollup', { method: 'POST' })).status === 401);
// owner login: one-time code → own password → pass; every secret is stored as a hash only
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto';
const h = x => createHash('sha256').update(x).digest('hex'), code = 'code' + R + R + R, sql = q => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'afghanistan-analytics-v2', '--local', '--json', '--command', q], { stdio: ['ignore', 'pipe', 'ignore'] }))[0].results;
if (B.includes('127.0.0.1')) {
  sql(`DELETE FROM auth`); const J = (p, b, k, H = {}) => fetch(B + p, { method: 'POST', body: JSON.stringify(b), headers: { 'Content-Type': 'application/json', ...(k ? { Authorization: 'Bearer ' + k } : {}), ...H } }).then(async r => [r.status, await r.json()]);
  ok('login before a password exists says so', (await J('/login', { password: 'whatever12' }))[1].error === 'unset');
  sql(`INSERT INTO auth VALUES('claim','${h(code)}',${Date.now() + 6e5})`);
  ok('wrong code refused', (await J('/login', { code: 'nope', password: 'longenough1' }))[0] === 401); ok('short password refused, code still good', (await J('/login', { code, password: 'short' }))[1].error === 'short');
  let [c, x] = await J('/login', { code, password: 'my own words 9' }); const tk = x.token; ok('code sets the password and signs in', c === 200 && tk.length === 64, x);
  ok('code works once', (await J('/login', { code, password: 'another one 8' }))[0] === 401); ok('pass opens the visitor list', (await get('?view=sessions', tk))[0] === 200); ok('a made-up pass does not', (await get('?view=sessions', 'f'.repeat(64)))[0] === 401);
  const all = JSON.stringify(sql('SELECT * FROM auth')); ok('no password or pass in the database', !all.includes(tk) && !all.includes('my own words') && !all.includes(code), all);
  [c, x] = await J('/login', { password: 'my own words 9' }); ok('second browser signs in with the password', c === 200 && x.token !== tk, x);
  await J('/logout', {}, x.token); ok('signed out pass is dead, the other one lives', (await get('?view=sessions', x.token))[0] === 401 && (await get('?view=sessions', tk))[0] === 200);
  const n0 = (await get('?view=summary', tk))[1].total, [, tb] = await get('?view=sessions&hide=', tk), sid0 = tb.rows.find(r => r[i.kind] === 'visitor')[i.id];
  ok('single visits can be marked as mine', (await J('/own', { sids: [sid0] }, tk))[0] === 200 && (await get('?view=summary', tk))[1].total === n0 - 1); await J('/own', { sids: [sid0], on: false }, tk); ok('and put back', (await get('?view=summary', tk))[1].total === n0);
  let last; for (let k = 0; k < 9; k++) last = await J('/login', { password: 'guess ' + k + ' xxxx' }); ok('guessing is locked after 8 tries', last[0] === 429, last); ok('even the right password waits then', (await J('/login', { password: 'my own words 9' }))[0] === 429); ok('signed-in browsers are not affected', (await get('?view=summary', tk))[0] === 200);
  sql(`DELETE FROM auth`);
}
console.log(bad ? `${bad} FAILED` : 'ALL OK'); process.exit(bad ? 1 : 0);
