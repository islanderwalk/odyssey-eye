# iOS 全免費安裝（不付 Apple Developer US$99）

## 方法一：Xcode 免費 Apple ID 直裝（需 Mac）
1. Mac 裝 Xcode（免費），開 app/ios 工程
2. Signing & Capabilities → Team 選你的免費 Apple ID（Personal Team）
3. iPhone 接線，Run。App 有效 7 天，過期重 Run 一次
4. 手機 設定 → 一般 → VPN 與裝置管理 → 信任開發者

## 方法二：AltStore / SideStore（免 Mac 長期）
1. 電腦裝 AltServer（免費），或 SideStore（手機端，免電腦續簽）
2. 用免費 Apple ID 簽名安裝 IPA
3. 每 7 天自動續簽（SideStore 在手機上完成）

## 限制（免費簽名）
- 同時最多 3 個自簽 App、每週 10 個 App ID
- 無 TestFlight、無推播 entitlement
- 功能不受影響：WKWebView 手機 IP 爬蟲橋完整可用

## 成本總覽（全產品）
- Cloudflare Worker + Browser Rendering：免費額度
- GitHub Pages + Actions：免費
- Android APK：免費自簽
- iOS：免費 Apple ID 自簽
- 總成本：0
