// User-Agent → device, model, OS, browser, app. Unknown stays null, never guessed.
const IPHONE = {
  '10,1': '8', '10,4': '8', '10,2': '8 Plus', '10,5': '8 Plus', '10,3': 'X', '10,6': 'X', '11,2': 'XS', '11,4': 'XS Max', '11,6': 'XS Max', '11,8': 'XR',
  '12,1': '11', '12,3': '11 Pro', '12,5': '11 Pro Max', '12,8': 'SE (2)', '13,1': '12 mini', '13,2': '12', '13,3': '12 Pro', '13,4': '12 Pro Max',
  '14,2': '13 Pro', '14,3': '13 Pro Max', '14,4': '13 mini', '14,5': '13', '14,6': 'SE (3)', '14,7': '14', '14,8': '14 Plus', '15,2': '14 Pro', '15,3': '14 Pro Max',
  '15,4': '15', '15,5': '15 Plus', '16,1': '15 Pro', '16,2': '15 Pro Max', '17,1': '16 Pro', '17,2': '16 Pro Max', '17,3': '16', '17,4': '16 Plus', '17,5': '16e',
  '18,1': '17 Pro', '18,2': '17 Pro Max', '18,3': '17', '18,4': 'Air'
};
const pick = (ua, re) => { const m = re.exec(ua); return m ? m[1] : null; };
const ver = s => s ? s.replace(/_/g, '.').split('.').slice(0, 2).join('.') : null;

export const BOT = /bot\b|crawl|spider|slurp|headless|lighthouse|facebookexternalhit|preview|monitor|curl|wget|python|node-fetch|axios|go-http|java\/|phantom|puppeteer|playwright|scrapy|pingdom|gtmetrix|bytespider/i;
export const DATACENTER = /amazon|aws|google (cloud|llc)|microsoft|azure|digitalocean|ovh|hetzner|linode|akamai|vultr|choopa|constant company|m247|datacamp|leaseweb|contabo|oracle|alibaba|tencent|cloudflare|fastly|zscaler|psychz|quadranet|colocrossing|clouvider|worldstream|hosting|host ?royale|server|data ?cent|\bcloud\b|\bvpn\b|nord|surfshark|proton|mullvad|expressvpn/i;

export function parseUA(ua, touch) {
  ua = ua || '';
  const r = { dev: null, model: null, os: null, osv: null, br: null, brv: null, engine: null, app: null };
  const ios = /iPhone|iPad|iPod/.test(ua), padAsMac = !ios && /Macintosh/.test(ua) && touch > 1;
  if (ios || padAsMac) {
    r.dev = 'ios'; r.os = /iPad/.test(ua) || padAsMac ? 'iPadOS' : 'iOS'; r.engine = 'WebKit';
    // apps by Meta add "(iPhone16,2; iOS 26_0_1; …)"; Safari itself never names the model and freezes its OS number at 18
    const m = /\((iPhone|iPad)(\d+,\d+);\s*(?:iOS|iPadOS)\s*([\d_]+)/.exec(ua);
    r.osv = m ? ver(m[3]) : padAsMac ? null : ver(pick(ua, /OS ([\d_]+) like Mac/));
    const sv = pick(ua, /Version\/([\d.]+)/); if (!m && sv && parseInt(sv) >= 26) r.osv = ver(sv);
    if (m) r.model = m[1] === 'iPhone' ? 'iPhone ' + (IPHONE[m[2]] || m[2]) : 'iPad ' + m[2];
  } else if (/Android/.test(ua)) {
    r.dev = 'android'; r.os = 'Android'; r.osv = ver(pick(ua, /Android ([\d.]+)/)); r.engine = /Firefox/.test(ua) ? 'Gecko' : 'Blink';
    const ig = /Instagram [\d.]+ Android \([^;]*;[^;]*;[^;]*; ([^;]+); ([^;]+);/.exec(ua);
    const model = ig ? ig[1].split('/')[0] + ' ' + ig[2] : pick(ua, /Android [\d.]+; ([^;)]+?)(?: Build|\)|;)/);
    if (model && model !== 'K' && !/^wv$/.test(model)) r.model = model.trim();
  } else if (ua) {
    r.dev = 'desktop';
    if (/Windows/.test(ua)) { r.os = 'Windows'; r.osv = /NT 10/.test(ua) ? '10/11' : pick(ua, /NT ([\d.]+)/); }
    else if (/Macintosh/.test(ua)) { r.os = 'macOS'; }                       // the number after "Mac OS X" is frozen, so it is not reported
    else if (/CrOS/.test(ua)) r.os = 'ChromeOS'; else if (/Linux/.test(ua)) r.os = 'Linux';
    r.engine = /Firefox/.test(ua) ? 'Gecko' : /Chrome|Edg/.test(ua) ? 'Blink' : /Safari/.test(ua) ? 'WebKit' : null;
  }
  for (const [name, re] of [['Instagram', /Instagram ([\d.]+)/], ['Facebook', /FBAV\/([\d.]+)/], ['LINE', /\bLine\/([\d.]+)/], ['WeChat', /MicroMessenger\/([\d.]+)/], ['TikTok', /(?:musical_ly|BytedanceWebview|trill)[_\/]?([\d.]*)/], ['小紅書', /discover\/([\d.]+)|xhs/i], ['WhatsApp', /WhatsApp\/([\d.]+)/], ['Telegram', /Telegram(?:Bot)?\/?([\d.]*)/], ['Threads', /Barcelona ([\d.]+)/]]) {
    const m = re.exec(ua); if (m) { r.app = name; break; }
  }
  for (const [name, re] of [['Edge', /Edg(?:iOS|A)?\/([\d.]+)/], ['Chrome', /(?:CriOS|Chrome)\/([\d.]+)/], ['Firefox', /(?:FxiOS|Firefox)\/([\d.]+)/], ['Samsung Internet', /SamsungBrowser\/([\d.]+)/], ['Safari', /Version\/([\d.]+).*Safari/]]) {
    if (name === 'Chrome' && /SamsungBrowser/.test(ua)) continue;
    const m = re.exec(ua); if (m) { r.br = name; r.brv = ver(m[1]); break; }
  }
  if (r.app) { r.br = r.app + ' 內建瀏覽器'; r.brv = ver(pick(ua, new RegExp((r.app === 'Facebook' ? 'FBAV\\/' : r.app === 'WeChat' ? 'MicroMessenger\\/' : r.app + '[ \\/]') + '([\\d.]+)'))); }
  return r;
}
