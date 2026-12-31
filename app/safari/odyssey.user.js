// 天眼剪報：在 iPhone 的 Safari 打開 Instagram 貼文，按右下角的「存」，照片、文字、作者、日期就存進你自己的雲端資料庫。
// 看到這一頁就是還差最後一步：點網址列旁邊的按鈕 → Userscripts → Tap to install → Install。
// ==UserScript==
// @name         Odyssey Eye 剪報
// @description  在 Instagram 貼文上按「存」，照片、文字、作者、日期存進你自己的雲端資料庫
// @version      1.0.0
// @match        https://www.instagram.com/*
// @match        __HOME__/*
// @updateURL    __HOME__/odyssey.meta.js
// @downloadURL  __HOME__/odyssey.user.js
// @grant        GM.xmlHttpRequest
// @inject-into  content
// @run-at       document-end
// @noframes
// ==/UserScript==

(function () {
  'use strict';
  var HOME = '__HOME__', VERSION = '1.0.0';
  var POST = /^\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/([\w-]{5,40})/;

  /* ---------- 讀貼文：頁面裡的資料 → 再讀一次同一頁 → 畫面上看得到的 → 網頁標頭 ---------- */

  function codeOf(path) { var m = POST.exec(path || ''); return m ? m[1] : ''; }
  // 貼文的代碼前 11 個字就帶著發文時間，頁面是哪一種語言都讀得到。
  function timeOf(code) {
    if (code.length < 10) return '';
    var abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', n = 0, i;
    for (i = 0; i < code.length && i < 11; i++) n = n * 64 + abc.indexOf(code[i]);
    n = Math.floor((n / 8388608 + 1314220021721) / 1000) * 1000;
    return n < Date.now() + 864e5 ? new Date(n).toISOString() : '';
  }
  function fileOf(url) { return String(url || '').split('?')[0].split('/').pop().replace(/\.\w+$/, ''); }

  // Instagram 把整篇貼文放在 <script type="application/json"> 裡。沒登入叫 xig_polaris_media，登入叫 xdt_api__v1__media…，欄位名一樣。
  function findMedia(root, code) {
    var best = null, top = -1, stack = [root], n, k, v, s;
    while (stack.length) {
      n = stack.pop();
      if (!n || typeof n !== 'object') continue;
      if (n.code === code && (n.carousel_media || n.image_versions2 || n.display_uri)) {
        s = (n.carousel_media ? 8 : 0) + (n.image_versions2 ? 4 : 0) + (n.taken_at ? 2 : 0) + (n.caption ? 1 : 0);
        if (s > top) { top = s; best = n; }
      }
      for (k in n) { v = n[k]; if (v && typeof v === 'object') stack.push(v); }
    }
    return best;
  }

  // 最大、沒有裁切的那一張。登入時每個尺寸有寬高，沒登入時只有網址（網址裡的 c0.180.1440.1440 代表裁過）。
  function pickImage(m) {
    var list = ((m.image_versions2 || {}).candidates || []).filter(function (c) { return c && /^https:/.test(c.url || ''); });
    var ratio = m.original_width && m.original_height ? m.original_width / m.original_height : 0;
    var sized = list.filter(function (c) { return c.width && c.height; });
    var whole = list.filter(function (c) { return !/[=_]c\d+\.\d+\.\d+\.\d+/.test(c.url); });
    var hit;
    if (sized.length) {
      hit = sized.slice().sort(function (a, b) {
        var da = ratio ? Math.abs(a.width / a.height - ratio) : 0, db = ratio ? Math.abs(b.width / b.height - ratio) : 0;
        return Math.abs(da - db) > 0.03 ? da - db : b.width - a.width;
      })[0];
    } else hit = whole[0] || list[0];
    var url = hit ? hit.url : m.display_uri;
    if (!/^https:/.test(url || '')) return null;
    var mid = whole.filter(function (c) { return c !== hit && (c.width ? c.width <= 1080 && Math.abs(c.width / c.height - ratio) < 0.03 : /[=_]p1080x/.test(c.url)); })[0];
    return {
      url: url, small: mid ? mid.url : /^https:/.test(m.display_uri || '') ? m.display_uri : '', name: fileOf(url),
      w: m.original_width || (hit && hit.width) || 0, h: m.original_height || (hit && hit.height) || 0,
      alt: m.accessibility_caption || '', video: !!((m.video_versions && m.video_versions.length) || m.media_type === 2)
    };
  }

  function fromMedia(n) {
    var list = n.carousel_media && n.carousel_media.length ? n.carousel_media : [n], u = n.user || n.owner || {};
    var video = n.media_type === 2 || n.product_type === 'clips' || !!(n.video_versions && n.video_versions.length);
    return {
      author: u.username || '', author_name: u.full_name || '',
      posted_at: n.taken_at ? new Date(n.taken_at * 1000).toISOString() : '',
      place: (n.location && n.location.name) || '', text: (n.caption && n.caption.text) || '',
      kind: list.length > 1 ? 'carousel' : video ? 'video' : 'photo',
      part: !(n.carousel_media && n.carousel_media.length) && (n.media_type === 8 || n.carousel_media_count > 1),
      images: list.map(pickImage).filter(Boolean)
    };
  }

  function fromJson(doc, code) {
    var best = null, all = doc.querySelectorAll('script[type="application/json"]');
    for (var i = 0; i < all.length; i++) {
      var t = all[i].textContent;
      if (t.indexOf(code) < 0) continue;
      try { var m = findMedia(JSON.parse(t), code); } catch (e) { continue; }
      if (m && (!best || (m.carousel_media || []).length > (best.carousel_media || []).length || (!best.caption && m.caption))) best = m;
    }
    return best ? fromMedia(best) : null;
  }

  function widest(img) {
    var out = img.currentSrc || img.src || '', w = 0;
    (img.getAttribute('srcset') || '').split(',').forEach(function (s) {
      var p = s.trim().split(/\s+/), n = parseInt(p[1], 10) || 0;
      if (p[0] && n > w) { w = n; out = p[0]; }
    });
    return out;
  }

  // 輪播在畫面上一次只有兩三張，滑過的先記下來，按「存」的時候一起算。
  var seen = {};
  function note(img, code) {
    if (!code || !img || img.tagName !== 'IMG' || Math.max(img.naturalWidth, img.clientWidth) < 200) return;   // 頭像是 150
    if (/profile picture|大頭貼|头像/i.test(img.alt || '')) return;
    var a = img.closest('a[href]');
    if (a && codeOf(a.getAttribute('href')) && codeOf(a.getAttribute('href')) !== code) return;
    var url = widest(img), name = fileOf(url);
    if (!/^https:/.test(url) || !name) return;
    var box = seen[code] = seen[code] || {};
    if (!box[name]) box[name] = { url: url, small: '', name: name, w: img.naturalWidth, h: img.naturalHeight, alt: img.alt || '', video: false };
  }

  function linkText(a) { return (a && a.textContent || '').trim(); }

  function fromDom(root, code) {
    root.querySelectorAll('img').forEach(function (i) { note(i, code); });
    var time = root.querySelector('time[datetime]'), cap = root.querySelector('h1'), author = '', first = '', text = '', name = '', cutOff = false;
    // 兩個人合發時頭像的順序是反的，所以認寫出來的名字；沒登入時，作者的連結會變成「在 App 打開」。
    root.querySelectorAll('a[href]').forEach(function (a) {
      var href = a.getAttribute('href'), t = linkText(a), m = /^(?:https:\/\/www\.instagram\.com)?\/([\w.]{1,30})\/?(?:\?.*)?$/.exec(href);
      if (m && /^(explore|reels|direct|accounts|p)$/.test(m[1])) return;
      if (!author && /^[a-z0-9_.]{2,30}$/.test(t) && (m ? m[1] === t : /^(intent|instagram):|^https:\/\/(apps|itunes)\.apple\.com\//.test(href))) author = t;
      if (!first && m) first = m[1];
    });
    if (cap) {
      text = cap.innerText || cap.textContent || '';
      cutOff = !!cap.nextElementSibling && /^\s*(\.{3}|…)/.test(cap.nextElementSibling.textContent);   // 後面跟著「…更多」
    }
    else root.querySelectorAll('span[dir="auto"]').forEach(function (s) { var t = s.innerText || s.textContent || ''; if (t.length > text.length && t.length < 5000) text = t; });
    var images = Object.keys(seen[code] || {}).map(function (k) { return seen[code][k]; });
    images.forEach(function (i) { var m = /^(?:Photo|Video) by ([\s\S]{1,100}?) on [A-Z]\w+ \d{1,2}, \d{4}/.exec(i.alt); if (m && !name) name = m[1]; });
    return {
      author: author || first, author_name: name, short: cutOff, posted_at: time ? time.getAttribute('datetime') : '',
      place: linkText(root.querySelector('a[href*="/explore/locations/"]')), text: text.trim(),
      kind: root.querySelector('video') || /^\/reels?\//.test(location.pathname) ? 'video' : images.length > 1 ? 'carousel' : 'photo',
      part: !!root.querySelector('ul li img'), images: images
    };
  }

  function fromMeta(doc, code) {
    var get = function (p) { var m = doc.querySelector('meta[property="' + p + '"]'); return (m && m.getAttribute('content') || '').replace(/[\u200e\u200f\u202a-\u202e]/g, ''); };   // 去掉看不見的方向符號
    var url = get('og:url'), img = get('og:image'), d = get('og:description');
    if (url.indexOf(code) < 0) return null;
    var who = /instagram\.com\/([\w.]+)\/(?:p|reel|reels|tv)\//.exec(url), cap = /[:：]\s*["“「]([\s\S]*?)["”」]?[.。]?\s*$/.exec(d);
    var head = cap ? d.slice(0, cap.index) : d, en = /[A-Z][a-z]{2,8} \d{1,2}, \d{4}/.exec(head), zh = /(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})/.exec(head);
    var t = en ? new Date(en[0] + ' UTC') : zh ? new Date(Date.UTC(+zh[1], zh[2] - 1, +zh[3])) : null;
    var name = /^([\s\S]{1,120}?)\s*[:：]\s*["“「]/.exec(get('og:title'));
    name = name ? name[1].replace(/ on Instagram$|^Instagram 上的\s*|\s*在 ?Instagram[\s\S]*$/, '').trim() : '';
    return {
      author: who ? who[1] : '', author_name: /instagram/i.test(name) ? '' : name, posted_at: t && !isNaN(t) ? t.toISOString().slice(0, 10) : '', place: '', text: cap ? cap[1] : '',
      kind: /\/reels?\//.test(url) ? 'video' : 'photo', part: false,
      images: /^https:/.test(img) ? [{ url: img, small: '', name: fileOf(img), w: 0, h: 0, alt: '', video: /\/reels?\//.test(url) }] : []
    };
  }

  function fill(a, b) {
    if (!a) return b;
    if (!b) return a;
    ['author', 'author_name', 'posted_at', 'place', 'text'].forEach(function (k) { if (!a[k]) a[k] = b[k]; });
    if (!a.images.length || (a.part && b.images.length > a.images.length)) { a.images = b.images; a.kind = b.kind; a.part = b.part; }
    return a;
  }

  // 看的是哪一篇：畫面正中間那篇優先，沒有就看網址。
  function target() {
    var here = codeOf(location.pathname), best = null, d = 1e9, mid = innerHeight / 2;
    document.querySelectorAll('article').forEach(function (a) {
      var r = a.getBoundingClientRect(), k = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
      if (r.height && k < d) { d = k; best = a; }
    });
    var c = '';
    if (best && d < mid) {
      var t = best.querySelector('time'), up = t && t.closest('a[href]');
      c = up ? codeOf(up.getAttribute('href')) : '';
      if (!c) best.querySelectorAll('a[href]').forEach(function (a) { c = c || codeOf(a.getAttribute('href')); });
    }
    if (c && c !== here) return { code: c, root: best };
    return here ? { code: here, root: best || document.querySelector('main') || document.body } : null;
  }

  async function read(t) {
    var how = [], got = fromJson(document, t.code), again = null;
    if (got) how.push('page');
    if (!got || !got.images.length || got.part) {
      try {
        var r = await fetch(location.origin + '/p/' + t.code + '/', { credentials: 'same-origin' });
        if (r.ok) {
          again = new DOMParser().parseFromString(await r.text(), 'text/html');
          var j = fromJson(again, t.code);
          if (j) got = fill(got, j);
          how.push(j ? 'again' : 'again-empty');
        } else how.push('again-' + r.status);
      } catch (e) { how.push('again-failed'); }
    }
    // 畫面上真的是一篇貼文才信畫面；「在 App 裡看」那種擋頁，標頭比較準。
    var shown = t.root.tagName === 'ARTICLE' || !!t.root.querySelector('time[datetime]');
    function screen() { var full = got && got.images.length && !got.part, dom = fromDom(t.root, t.code); if (dom.images.length || dom.text) { got = fill(got, dom); if (!full) how.push('screen'); } }
    function lack() { return !got || !got.images.length || !got.author || !got.text; }
    var data = !!got;   // 頁面資料是完整的；畫面上的文字可能只有開頭，標頭的文字是整篇
    if (shown) screen();
    var meta = fromMeta(document, t.code) || (again && fromMeta(again, t.code));
    if (meta && (!data || lack())) {
      if (got && !data) {
        if (meta.text.length > got.text.length) { got.text = meta.text; got.short = false; }
        if (meta.author) got.author = meta.author;
      }
      got = fill(got, meta); how.push('meta');
    }
    if (!shown && lack()) screen();
    if (!got || (!got.images.length && !got.text)) return null;
    var born = got.posted_at.length > 10 ? '' : timeOf(t.code);   // 標頭只有日期（美國時間），代碼裡有幾點幾分
    if (born && (!got.posted_at || Math.abs(Date.parse(born) - Date.parse(got.posted_at)) < 1.3e8)) { got.posted_at = born; how.push('code'); }
    got.code = t.code; got.how = how.join('+'); got.v = VERSION;
    return got;
  }

  /* ---------- 送到雲端 ---------- */

  function call(method, path, data, type) {
    return GM.xmlHttpRequest({ method: method, url: HOME + path, data: data, headers: { 'content-type': type || 'text/plain;charset=utf-8' }, timeout: 90000, responseType: 'text' })
      .then(function (r) {
        if (!r || !r.status) throw new Error('連不上你的雲端。看一下網路或 VPN，再按一次。');
        if (r.status === 404) throw new Error('安裝連結已經失效，請重新安裝腳本。');
        var j = {};
        try { j = JSON.parse(r.responseText || r.response || '{}'); } catch (e) {}
        if (r.status !== 200) throw new Error(j.error || '雲端回了錯誤 ' + r.status + '，等一下再按一次。');
        return j;
      });
  }

  async function bytes(url) {
    try { var r = await fetch(url); if (r.ok) return await r.blob(); } catch (e) {}
    var g = await GM.xmlHttpRequest({ method: 'GET', url: url, headers: {}, timeout: 60000, responseType: 'blob' });
    return g && g.status === 200 ? g.response : null;
  }

  async function save(say) {
    var t = target();
    if (!t) throw new Error('先點開一篇貼文，再按「存」。');
    var post = await read(t);
    if (!post) throw new Error('這篇還讀不到。等照片出現在畫面上，再按一次。');
    var res = await call('POST', '/clip', JSON.stringify(post)), todo = res.todo || [], done = res.total - todo.length, i = 0;
    // 先請雲端自己抓照片（省你的流量）；它抓不到的，再由手機傳上去。
    async function next() {
      while (i < todo.length) {
        var one = todo[i++], ok = false, at = '/' + res.id + '/' + one.name;
        try { ok = (await call('POST', '/grab' + at, '')).ok; } catch (e) {}
        if (!ok) {
          try {
            var b = await bytes(one.url);
            if (b && b.size) ok = (await call('POST', '/img' + at, b, b.type || 'image/jpeg')).ok;
          } catch (e) {}
        }
        if (ok) say(++done + '/' + res.total);
      }
    }
    if (todo.length) say(done + '/' + res.total);
    await Promise.all([next(), next(), next()]);
    var who = post.author ? '，@' + post.author : '', what = post.kind === 'video' ? '影片封面和文字' : done + ' 張照片和文字';
    if (!done) return '只存到文字' + who + '。照片沒抓到，等畫面載完再按一次。';
    if (done < res.total) return '存了 ' + done + ' 張，還差 ' + (res.total - done) + ' 張' + who + '。再按一次會補。';
    if (post.short) return '存好了：' + what + who + '。文字只有開頭，點貼文裡的「更多」展開，再按一次就完整。';
    if (post.part) return '存了 ' + done + ' 張' + who + '。這篇如果還有別的照片，往右滑到最後一張，再按一次就會補齊。';
    return '存好了：' + what + who;
  }

  /* ---------- 畫面上的按鈕 ---------- */

  function start() {
    if (location.href.indexOf(HOME) === 0) {   // 自己的清單頁：告訴它腳本裝好了
      document.documentElement.setAttribute('data-clipper', VERSION);
      return;
    }
    if (document.getElementById('odyssey-clip')) return;
    var box = document.createElement('div'), b = document.createElement('button'), msg = document.createElement('div'), timer = 0;
    box.id = 'odyssey-clip';
    box.style.cssText = 'all:initial;position:fixed;z-index:2147483647;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 108px);display:flex;flex-direction:column;align-items:flex-end;gap:10px;pointer-events:none';
    msg.style.cssText = 'display:none;box-sizing:border-box;max-width:calc(100vw - 24px);padding:12px 14px;background:#22323e;color:#fdf5e3;font:16px/1.5 -apple-system,system-ui,sans-serif;border-radius:4px;overflow-wrap:anywhere;pointer-events:auto';
    msg.setAttribute('role', 'status');
    b.type = 'button'; b.textContent = '存'; b.setAttribute('aria-label', '存這篇貼文');
    b.style.cssText = 'all:initial;box-sizing:border-box;min-width:56px;height:56px;padding:0 10px;text-align:center;cursor:pointer;background:#22323e;color:#fdf5e3;border:2px solid #92aeba;border-radius:4px;font:600 20px/52px -apple-system,system-ui,sans-serif;pointer-events:auto;-webkit-tap-highlight-color:transparent';
    box.appendChild(msg); box.appendChild(b); document.documentElement.appendChild(box);
    function tell(t, stay) { clearTimeout(timer); msg.textContent = t; msg.style.display = 'block'; if (!stay) timer = setTimeout(function () { msg.style.display = 'none'; }, 7000); }
    msg.addEventListener('click', function () { msg.style.display = 'none'; });
    var busy = false;
    b.addEventListener('click', async function () {
      if (busy) return;
      busy = true; b.textContent = '存…'; msg.style.display = 'none';
      try { tell(await save(function (s) { b.textContent = s; })); b.textContent = '✓'; }
      catch (e) { tell('沒存到：' + (e && e.message || e), true); b.textContent = '存'; }
      busy = false; setTimeout(function () { if (!busy) b.textContent = '存'; }, 2500);
    });
    document.addEventListener('load', function (e) {
      if (e.target && e.target.tagName === 'IMG') { var a = e.target.closest('article'), t = a && a.querySelector('time'), up = t && t.closest('a[href]'); note(e.target, (up && codeOf(up.getAttribute('href'))) || codeOf(location.pathname)); }
    }, true);
    // 登入頁、私訊、限時動態不出現按鈕
    function show() { box.style.display = /^\/(accounts|direct|stories|challenge)\b/.test(location.pathname) ? 'none' : 'flex'; }
    show(); setInterval(show, 800);
  }

  if (typeof module === 'object' && module.exports) module.exports = { codeOf: codeOf, timeOf: timeOf, fileOf: fileOf, findMedia: findMedia, pickImage: pickImage, fromMedia: fromMedia };
  else start();
})();
