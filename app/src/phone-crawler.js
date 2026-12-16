// Phone-IP crawler bridge.
// Runs inside the Capacitor app: opens platform pages in the in-app
// browser (user's IP + user's login session, no CORS limit), injects
// extraction scripts, and posts evidence to the cloud Worker for grading.
// The cloud never sees credentials; only extracted titles/links leave the phone.
import { Browser } from "@capacitor/browser";

export const PLATFORM_SEARCH = {
  xiaohongshu: q => `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(q)}`,
  mafengwo: q => `https://www.mafengwo.cn/search/q.php?q=${encodeURIComponent(q)}`,
  tripadvisor: q => `https://www.tripadvisor.com/Search?q=${encodeURIComponent(q)}`,
  zhihu: q => `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(q)}`,
  reddit: q => `https://www.reddit.com/search/?q=${encodeURIComponent(q)}`,
  facebook: q => `https://www.facebook.com/search/top?q=${encodeURIComponent(q)}`,
  threads: q => `https://www.threads.net/search?q=${encodeURIComponent(q)}`,
  instagram: q => `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(q)}`,
};

// Extraction script evaluated in the platform page context.
export const EXTRACT_SCRIPT = `
  [...document.querySelectorAll('a[href]')]
    .map(a => ({title: (a.textContent||'').trim().slice(0,90), url: a.href}))
    .filter(x => x.title.length >= 6)
    .slice(0, 30)`;

export async function crawlOnPhone(platform, query, workerUrl) {
  const url = PLATFORM_SEARCH[platform](query);
  // Capacitor Browser opens the system in-app browser with the user's
  // session. A custom WebView plugin evaluates EXTRACT_SCRIPT in-page;
  // see docs/PHONE_NODE.md for the native bridge contract.
  await Browser.open({ url, presentationStyle: "popover" });
  return { platform, url, status: "opened_on_phone",
           note: "extraction via native WebView bridge" };
}

export async function submitEvidence(workerUrl, run) {
  const resp = await fetch(`${workerUrl}/evidence`, {
    method: "POST", headers: {"Content-Type": "application/json"},
    body: JSON.stringify(run)});
  return resp.json();
}
