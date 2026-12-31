# 登入型平台產品化（小紅書 / Facebook / Threads / Instagram）

> **2026-12-31：這是當初的設計，沒有做完。** 登入中心的按鈕沒有作用，已經從網頁拿掉。
> Instagram 現在的做法是在 Safari 平常登入，打開貼文按「存」：看 [PHONE_NODE.md](PHONE_NODE.md)。
> 小紅書、Facebook、Threads 還沒有手機版。

## 原則
- 使用者在 App 內建瀏覽器親自登入，帳密只進平台官網
- Session/cookie 只存在手機 WebView，永遠不上傳雲端
- 雲端只收到擷取的標題/連結證據（/evidence）
- 不代登入、不存憑證、不借帳號

## 產品流程
1. App「登入中心」列 4 平台，各有「登入」按鈕
2. 點開平台官方登入頁（WebView），使用者自行登入（含 2FA/驗證碼）
3. 登入成功後 WebView 保留 session，下次免登入
4. 搜尋時勾選登入型平台 → App 依序開各平台搜尋頁（手機 IP+session）
   → 注入擷取腳本 → 證據回傳雲端分級 → 與雲端結果合併呈現
5. 登入過期/被要求驗證 → 該平台標「需重新登入」，不自動重試

## 平台登入入口
- 小紅書 https://www.xiaohongshu.com/login
- Facebook https://www.facebook.com/login
- Threads https://www.threads.net/login
- Instagram https://www.instagram.com/accounts/login/

## 合規邊界
- 只讀公開/已加入社團內容，不繞私密社團
- 頻率節制（每平台每搜尋 1 頁），遇驗證/限流即停
- 使用者可隨時在登入中心清除 session
