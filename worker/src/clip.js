// Phone clipper. The Safari script (app/safari/odyssey.user.js) sends the post the user is looking at; it is kept in D1.
// Everything sits behind one secret path, /s/<CLIP_KEY>/…; without the key every path answers 404, like an unknown page.
//   GET  /s/KEY/                      list of what was saved
//   GET  /s/KEY/odyssey.user.js       the script, with the address of this Worker filled in
//   POST /s/KEY/clip                  one post: text, author, date, addresses of its pictures
//   POST /s/KEY/grab/<id>/<name>      fetch one of those pictures from Instagram's picture server and keep it
//   POST /s/KEY/img/<id>/<name>       the phone sends the picture itself (when the line above could not get it)
//   GET  /s/KEY/img/<id>/<name>       show it
// Never sent and never stored: cookies, passwords, tokens, direct messages, stories.
import USERSCRIPT from "../../app/safari/odyssey.user.js";

const CDN = /(^|\.)(cdninstagram\.com|fbcdn\.net)$/;
const MAX_IMAGE = 1400000;   // stored as base64 text; one D1 row holds 2 MB
const HEAD = {
  "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type",
  "cache-control": "no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff"
};
const send = (body, type, status, more) => new Response(body, {status: status || 200, headers: {...HEAD, "content-type": type, ...more}});
const json = (o, status) => send(JSON.stringify(o), "application/json; charset=utf-8", status);
const cut = (v, n) => String(v === null || v === undefined ? "" : v).slice(0, n);

async function same(a, b) {
  const h = s => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  const [x, y] = (await Promise.all([h(a), h(b)])).map(d => new Uint8Array(d));
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

const okUrl = u => { try { const x = new URL(u); return x.protocol === "https:" && CDN.test(x.hostname); } catch { return false; } };

function clean(b) {
  const code = /^[\w-]{5,40}$/.test(b.code || "") ? b.code : "";
  if (!code) return null;
  const kind = ["photo", "carousel", "video"].includes(b.kind) ? b.kind : "photo";
  const day = cut(b.posted_at, 30);
  return {
    id: "ig-" + code, url: "https://www.instagram.com/" + (kind === "video" ? "reel" : "p") + "/" + code + "/", kind,
    author: /^[\w.]{1,30}$/.test(b.author || "") ? b.author : "", author_name: cut(b.author_name, 100),
    posted_at: /^\d{4}-\d\d-\d\d(T[\d:.]+Z)?$/.test(day) ? day : "", place: cut(b.place, 200), text: cut(b.text, 10000), how: cut(b.how, 60) + " v" + cut(b.v, 12),
    images: (Array.isArray(b.images) ? b.images : []).filter(i => i && okUrl(i.url) && /^[\w.-]{1,150}$/.test(i.name || "")).slice(0, 20)
      .map(i => ({name: i.name, url: i.url, small: okUrl(i.small) ? i.small : "", w: +i.w || 0, h: +i.h || 0, alt: cut(i.alt, 500), video: i.video ? 1 : 0}))
  };
}

const now = () => new Date().toISOString();
const b64 = buf => { const u = new Uint8Array(buf); if (u.toBase64) return u.toBase64(); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
const unb64 = t => Uint8Array.fromBase64 ? Uint8Array.fromBase64(t) : Uint8Array.from(atob(t), c => c.charCodeAt(0));

async function saveClip(env, c) {
  // A second tap on the same post fills gaps; it never empties a field that was already there.
  const old = await env.DB.prepare("SELECT kind,images FROM clips WHERE id = ?").bind(c.id).first();
  const all = old ? JSON.parse(old.images || "[]") : [];
  if (old && c.images.length < all.length) c.kind = old.kind;
  if (c.images.length >= all.length) { const rest = all.filter(o => !c.images.some(i => i.name === o.name)); all.splice(0, all.length, ...c.images, ...rest); }
  else for (const i of c.images) { const k = all.findIndex(o => o.name === i.name); if (k < 0) all.push(i); else all[k] = i; }
  await env.DB.prepare("INSERT INTO clips (id,url,kind,author,author_name,posted_at,place,text,how,images,saved_at,updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?11) " +
    "ON CONFLICT(id) DO UPDATE SET url=?2, kind=?3, author=COALESCE(NULLIF(?4,''),author), author_name=COALESCE(NULLIF(?5,''),author_name), posted_at=CASE WHEN length(?6)>=length(posted_at) THEN ?6 ELSE posted_at END, " +
    "place=COALESCE(NULLIF(?7,''),place), text=CASE WHEN length(?8)>=length(text) THEN ?8 ELSE text END, how=?9, images=?10, updated_at=?11")
    .bind(c.id, c.url, c.kind, c.author, c.author_name, c.posted_at, c.place, c.text, c.how, JSON.stringify(all.slice(0, 40)), now()).run();
  const have = new Set((await env.DB.prepare("SELECT name FROM clip_images WHERE clip_id = ?").bind(c.id).all()).results.map(r => r.name));
  return json({ok: true, id: c.id, total: c.images.length, todo: c.images.filter(i => !have.has(i.name)).map(i => ({name: i.name, url: i.url}))});
}

async function known(env, id, name) {
  const row = await env.DB.prepare("SELECT images FROM clips WHERE id = ?").bind(id).first();
  return row ? JSON.parse(row.images || "[]").find(i => i.name === name) || null : null;
}

async function keep(env, id, im, buf, type, via) {
  if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/.test(type)) return json({ok: false, error: "這不是照片"}, 415);
  if (!buf.byteLength || buf.byteLength > MAX_IMAGE) return json({ok: false, error: "照片太大"}, 413);
  await env.DB.prepare("INSERT OR REPLACE INTO clip_images (clip_id,name,w,h,mime,size,via,saved_at,data) VALUES (?,?,?,?,?,?,?,?,?)")
    .bind(id, im.name, im.w, im.h, type, buf.byteLength, via, now(), b64(buf)).run();
  return json({ok: true, size: buf.byteLength});
}

async function grab(env, id, im) {
  let why = "";
  for (const u of [im.url, im.small]) {
    if (!u || !okUrl(u)) continue;
    try {
      const r = await fetch(u, {headers: {accept: "image/jpeg,image/png,image/webp"}, redirect: "manual", signal: AbortSignal.timeout(20000)});
      const type = (r.headers.get("content-type") || "").split(";")[0];
      if (r.status !== 200 || !type.startsWith("image/")) { why = "http " + r.status; continue; }
      const buf = await r.arrayBuffer();
      if (buf.byteLength > MAX_IMAGE) { why = "too big"; continue; }
      return keep(env, id, im, buf, type, "cloud");
    } catch (e) { why = e.name; }
  }
  return json({ok: false, error: why || "no address"});
}

const PAGE = [
  '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>天眼剪報</title><style>',
  'body{margin:0;background:#22323e;color:#fdf5e3;font:17px/1.65 -apple-system,system-ui,"Noto Sans TC",sans-serif;padding:20px 16px calc(40px + env(safe-area-inset-bottom));overflow-wrap:anywhere}',
  'main{max-width:680px;margin:auto}h1{font-size:26px;line-height:1.3;margin:0 0 6px}p{margin:0 0 12px}a{color:#cfdfec;display:inline-block;padding:9px 0;text-underline-offset:4px}',
  '#s{color:#b9cbd6}#s.ok{color:#f3cf92}article{border-top:1px solid #4f6c7a;margin-top:22px;padding-top:18px}.r{display:flex;gap:8px;overflow-x:auto;margin:0 -16px 10px;padding:0 16px}',
  '.r img{display:block;flex:none;height:min(56vh,420px);width:auto;max-width:calc(100vw - 32px);object-fit:contain;background:#2b3e4d}.t{white-space:pre-wrap}',
  'ol{margin:0 0 6px;padding:0 0 0 1.4em}li{margin:0 0 8px}li a{margin:-9px 0}#g{display:none}#g.on{display:block}',
  '</style></head><body><main><h1>天眼剪報</h1><p id="s">讀取中…</p>',
  '<ol id="g"><li>安裝免費的 <a href="https://apps.apple.com/app/id1463298887">Userscripts</a>，裝好打開一次。</li>',
  '<li>設定 → App → Safari → 延伸功能 → Userscripts：打開，網站權限選「允許」。</li>',
  '<li>用 Safari 打開這一頁，按 <a href="odyssey.user.js">安裝腳本</a>，會看到一整頁文字。點網址列旁邊的按鈕 → Userscripts → Tap to install → Install。</li>',
  '<li>在 Safari 打開 Instagram 貼文，按右下角的「存」。貼文在 Instagram App 裡：分享 → 複製連結 → 貼到 Safari 的網址列。</li></ol>',
  '<p id="u" style="display:none"><a href="odyssey.user.js">更新腳本</a></p><div id="l"></div></main><script nonce="NONCE">',
  'var s=document.getElementById("s"),l=document.getElementById("l"),g=document.getElementById("g"),u=document.getElementById("u"),n=0,done="";',
  'function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e}',
  'function say(){var v=document.documentElement.getAttribute("data-clipper"),no=!v&&n>4;s.className=v?"ok":"";s.textContent=(v?"腳本已經裝好（"+v+"）。":no?"這個瀏覽器還沒裝腳本，照下面做一次就好。":"")+done||"讀取中…";g.className=no?"on":"";u.style.display=v?"":"none"}',
  'say();var k=setInterval(function(){say();if(++n>20)clearInterval(k)},300);',
  'fetch("list").then(function(r){return r.json()}).then(function(j){done="存了 "+j.clips.length+" 篇、"+j.clips.reduce(function(a,c){return a+c.images.length},0)+" 張照片。";say();',
  'j.clips.forEach(function(c){var a=el("article"),r=el("div","r");c.images.forEach(function(i){var g=el("img");g.loading="lazy";g.src="img/"+c.id+"/"+i.name;g.alt=i.alt||"";if(i.w)g.width=i.w;if(i.h)g.height=i.h;r.appendChild(g)});',
  'if(c.images.length)a.appendChild(r);var u=el("a","",(c.author?"@"+c.author:"Instagram")+(c.posted_at?"・"+c.posted_at.slice(0,10):""));u.href=c.url;u.rel="noreferrer";a.appendChild(u);',
  'if(c.place)a.appendChild(el("p","",c.place));if(c.text)a.appendChild(el("p","t",c.text));l.appendChild(a)})}).catch(function(){done="清單讀不到，重新整理一次。";say()});',
  '</script></body></html>'
].join("");

async function list(env) {
  const [c, i] = await env.DB.batch([
    env.DB.prepare("SELECT id,url,kind,author,author_name,posted_at,place,text,how,images,saved_at,updated_at FROM clips ORDER BY updated_at DESC LIMIT 200"),
    env.DB.prepare("SELECT clip_id,name,w,h,mime,size,via FROM clip_images")
  ]);
  const got = {};
  for (const r of i.results) (got[r.clip_id] = got[r.clip_id] || {})[r.name] = r;
  return json({clips: c.results.map(r => ({...r, images: JSON.parse(r.images || "[]").filter(x => got[r.id] && got[r.id][x.name]).map(x => ({name: x.name, w: x.w, h: x.h, alt: x.alt, video: x.video, size: got[r.id][x.name].size, via: got[r.id][x.name].via}))}))});
}

export async function handleClip(request, env) {
  const url = new URL(request.url), m = /^\/s\/([\w-]{20,80})(\/.*)?$/.exec(url.pathname);
  if (!m) return null;
  if (!env.CLIP_KEY || !env.DB || !(await same(m[1], env.CLIP_KEY))) return send("not found", "text/plain", 404);
  const path = m[2] || "", home = url.origin + "/s/" + m[1], get = request.method === "GET" || request.method === "HEAD", post = request.method === "POST";
  if (request.method === "OPTIONS") return new Response(null, {status: 204, headers: HEAD});
  if (get && path === "") return new Response(null, {status: 302, headers: {...HEAD, location: home + "/"}});
  if (get && path === "/") {
    const nonce = crypto.randomUUID();
    return send(PAGE.replace("NONCE", nonce), "text/html; charset=utf-8", 200, {"content-security-policy": "default-src 'none'; img-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; script-src 'nonce-" + nonce + "'; base-uri 'none'; form-action 'none'"});
  }
  if (get && path === "/odyssey.user.js") return send(USERSCRIPT.replaceAll("__HOME__", home), "text/javascript; charset=utf-8");
  if (get && path === "/odyssey.meta.js") return send(USERSCRIPT.replaceAll("__HOME__", home).match(/\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==/)[0] + "\n", "text/javascript; charset=utf-8");
  if (get && path === "/list") return list(env);
  if (post && path === "/clip") {
    const body = await request.text();
    if (body.length > 300000) return json({ok: false, error: "內容太長"}, 413);
    let b; try { b = JSON.parse(body); } catch { return json({ok: false, error: "內容不完整，再按一次"}, 400); }
    const c = b && typeof b === "object" ? clean(b) : null;
    if (!c || (!c.text && !c.images.length)) return json({ok: false, error: "沒有讀到貼文內容"}, 400);
    return saveClip(env, c);
  }
  const p = /^\/(img|grab)\/(ig-[\w-]{5,40})\/([\w.-]{1,150})$/.exec(path);
  if (p && get && p[1] === "img") {
    const r = await env.DB.prepare("SELECT mime,data FROM clip_images WHERE clip_id = ? AND name = ?").bind(p[2], p[3]).first();
    return r ? send(unb64(r.data), r.mime, 200, {"cache-control": "private, max-age=86400"}) : send("not found", "text/plain", 404);
  }
  if (p && post) {
    const im = await known(env, p[2], p[3]);
    if (!im) return json({ok: false, error: "沒有這張照片"}, 400);
    if (p[1] === "grab") return grab(env, p[2], im);
    if (+(request.headers.get("content-length") || 0) > MAX_IMAGE) return json({ok: false, error: "照片太大"}, 413);
    return keep(env, p[2], im, await request.arrayBuffer(), (request.headers.get("content-type") || "").split(";")[0], "phone");
  }
  return send("not found", "text/plain", 404);
}
