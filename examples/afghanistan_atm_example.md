# 範例參數（未執行）

- RESEARCH_QUERY：台灣發行的 Visa 或 Mastercard 信用卡能否在阿富汗 ATM 提款？
- TARGET_COUNTRY：Afghanistan
- TARGET_CITIES：Kabul、Kunduz、Mazar-i-Sharif、Herat
- TRAVELER_PROFILE：台灣護照、台灣發行銀行卡、自由行
- DATE_RANGE：不限時間，優先最新資料
- LANGUAGES：繁中、簡中、英文、俄文、達里語

啟動指令：
```sh
python3 -m core.cli new --query "台灣發行的 Visa 或 Mastercard 信用卡能否在阿富汗 ATM 提款？" \
  --country Afghanistan --cities Kabul,Kunduz,Mazar-i-Sharif,Herat --local-language Dari
```

Seed 線索（2026-12-16 使用者提供，來源連結為佔位符、未查核，
登記為 seed_unverified，上限 D 級，執行時必須逐筆找到原始 URL 重新分級）：
- Globetrotting Detective 指南稱德國 ING-DiBa Visa、Revolut Visa、
  N26 Mastercard 在 AIB 成功，AUB Visa 失敗、Mastercard 成功。
- 背包客棧 2025-05-27 更新稱 AIB／AUB 部分 ATM 可用外卡。
- ATM Fee Saver Forum 2025-07-13 多名使用者回報正反結果。
- AIB LinkedIn 官方公告稱指定 ATM 支援國際 Visa／Mastercard 等（官方＝C 級）。
注意：以上與 2026-12-16 三路爬蟲定案（喀布爾與 Mazar 有 2025–2026
Visa／Mastercard 成功紀錄、Kunduz 與邊境零證據、無台灣卡案例）
需在執行時逐筆對照，不得直接合併為結論。
