# Phone Node — 用使用者手機 IP 爬

## 為什麼
雲端 datacenter IP 被 DataDome/Cloudflare 擋（馬蜂窩、TripAdvisor、背包客棧搜尋頁），
登入型平台（小紅書/FB/Threads/IG）雲端不代登入。手機 IP＋使用者自己的
session 是零成本且合規的解法。

## 為什麼網頁版做不到
瀏覽器 CORS 禁止網頁跨站讀取平台內容。App 內嵌 WebView 不受此限。

## 架構
- 手機 App（Capacitor）：表單、平台勾選、內嵌瀏覽器開平台搜尋頁、
  注入擷取腳本（標題/連結）、證據回傳雲端
- Cloudflare Worker：查詢展開、公開平台雲端爬、證據合併分級、報告串流
- 憑證永遠不離開手機；雲端只收到擷取的標題與連結

## 原生橋合約
WebView plugin 需提供：
- open(url): 以使用者 session 開頁
- evaluate(script): 在頁面 context 執行並回傳 JSON
- close(): 關閉並回傳擷取結果
iOS 用 WKWebView evaluateJavaScript，Android 用 WebView evaluateJavascript。

## 建置
cd app && npm i && npx cap add ios && npx cap add android
