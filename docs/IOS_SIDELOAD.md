# iOS 免費側載教學（AltStore / SideStore）

> **2026-12-31：目前沒有可以安裝的 IPA。** iPhone App 沒有做完，照這份做到最後一步沒有東西可以裝。
> 要在手機上存貼文，用 Safari 就可以，不用自簽：看 [PHONE_NODE.md](PHONE_NODE.md)。

## 先講清楚
- iOS 沒有 APK；App 必須用你的 Apple ID 簽名才能裝
- 免費 Apple ID：App 有效 7 天，AltStore/SideStore 自動續簽
- 同時最多 3 個自簽 App

## 方法一：SideStore（推薦，免電腦續簽）
1. 電腦（Win/Mac）下載 SideServer：https://sidestore.io
2. iPhone 接電腦，SideServer 安裝 SideStore 到手機
3. 手機 設定 → 一般 → VPN 與裝置管理 → 信任你的 Apple ID
4. 開 SideStore，登入免費 Apple ID
5. SideStore 內選 IPA 安裝 ODYSSEY EYE
6. 之後每 7 天 SideStore 在手機上自動續簽（需連 Wi-Fi）

## 方法二：AltStore
1. 電腦裝 AltServer + iTunes/iCloud（Windows）或 Xcode（Mac）
2. https://altstore.io 下載，安裝 AltStore 到 iPhone
3. AltStore 內用 Apple ID 簽名安裝 IPA
4. 電腦開著 AltServer 時，手機同 Wi-Fi 自動續簽

## 方法三：Xcode 直裝（有 Mac）
1. Xcode 開 app/ios 工程，Team 選免費 Apple ID
2. iPhone 接線 Run，7 天後重 Run

## IPA 從哪來
- 有 Mac：Xcode Archive 匯出，或 GitHub Actions macOS runner 打包（免費額度）
- 無 Mac：用 GitHub Actions 打 unsigned IPA，再用 SideStore 簽名安裝

## 裝好之後
開 App → 登入中心點平台登入 → cookie 驗證亮綠燈 → 搜尋自動爬登入型平台

## 方法零：免電腦（iOS 27+，SideInstaller）
2026 年新技術：手機自己配對自己、自己簽名，完全不用電腦。
1. App Store 裝 a-Shell mini + WireGuard（免費）
2. WireGuard 匯入 Loopback.conf（sideinstaller.net 下載）
3. 設定 → 隱私與安全性 → 開發者模式 開啟並重開機
4. 開 WireGuard Loopback，a-Shell mini 貼上執行：
   curl -fsSL https://raw.githubusercontent.com/FrizzleM/siboot/main/ashell/install.sh | sh
5. 開 SideInstaller，登入免費 Apple ID，點 Install SideStore + LiveContainer
6. SideStore 內安裝 ODYSSEY EYE IPA，之後手機自動續簽
注意：只用官方 sideinstaller.net / github.com/FrizzleM/SideInstaller，
假站 sideinstaller.com 是惡意站。iOS 26 以下仍需電腦做 pairing file。
