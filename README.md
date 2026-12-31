# Odyssey Eye — Travel Intelligence Agent

旅行天眼：Odyssey（漫長旅程）＋ Eye（全視查證）。

跨平台、多語言、第一手證據查證的旅遊情報研究系統。
不是整理攻略，而是回答實際旅遊問題：簽證、陸路過境、ATM 提款、交通、
機場轉機、旅行許可、SIM 卡——附正反案例、證據分級與原始連結。

## 架構
- **GitHub（本 repo）**：流程、程式、adapters、schemas、prompts、測試。
- **Google Drive `Travel-Intelligence-Agent-DB/`**：database。
  每 run 一資料夾，evidence.jsonl 一行一筆，global index 可重建。
  佈局與寫入規則見 `persistence/drive_layout.md`。
- **執行者**：Muse（客製化 skill 自動觸發）或其他 agent（讀 `SKILL.md` +
  `prompts/master_prompt.md`）。三路平行：中文平台／Meta 社群／論壇＋官方。

## 目錄
```
SKILL.md                  agent 入口與硬規則
prompts/master_prompt.md  可直接交給 agent 的完整 spec
adapters/                 每平台存取策略與已知限制
app/safari/               iPhone Safari 腳本：在 Instagram 貼文上按一下就存
worker/                   Cloudflare 雲端程式與資料表
core/                     query_planner / crawler_router / evidence / metrics
                          self_improvement / cli（stdlib only）
schemas/                  evidence JSON schema
templates/                12 節最終報告模板
persistence/              Drive database 佈局
examples/                 範例參數（未執行）
tests/                    unit tests
reports/                  本機 run scaffold（權威副本在 Drive）
```

## 串接你自己的 Agent
MCP server 是主串接面，一鍵安裝：
```sh
curl -fsSL https://raw.githubusercontent.com/islanderwalk/odyssey-eye/master/install.sh | bash
```
自動下載、偵測 Claude Code／Codex／Cursor 並寫好設定、測試工具箱。示範見 `docs/DEMO.md`。
之後 agent 自動呼叫工具（create_run、expand_queries、route_platforms、
validate_evidence、compute_metrics、verify_run）。Codex／Cursor 設定與
架構說明見 `docs/AGENT_INTEGRATION.md`。

## 前端查詢產生器
**[islanderwalk.github.io/odyssey-eye](https://islanderwalk.github.io/odyssey-eye/)**
填目的地、問題、時間範圍、旅客條件與平台，產生受模板限制的研究指令
（複製貼給 AI agent，或下載 run.json 給 CLI）。欄位與選項受限，
使用限制固定寫入指令不可修改。GitHub Issue 也走受限表單
（.github/ISSUE_TEMPLATE/research-request.yml，blank issue 已關閉）。

## 用手機存 Instagram 貼文
在 iPhone 的 Safari 打開貼文，按右下角的「存」，照片、文字、作者、日期就進你自己的
雲端資料庫，agent 直接從那裡讀。用的是手機自己的網路和你平常的登入，不用電腦。
安裝和限制見 `docs/PHONE_NODE.md`。

## 使用
開新研究（產生 run scaffold、展開查詢、平台路由、報告模板）：
```sh
python3 -m core.cli new --query "台灣發行的 Visa 信用卡能否在阿富汗 ATM 提款？" \
  --country Afghanistan --cities Kabul,Kunduz,Mazar-i-Sharif,Herat \
  --local-language Dari
```
爬貼吧和知乎（不用帳號，結果寫進同一個 run；不給 `--run` 就直接印出 JSON）：
```sh
python3 -m core.cli crawl --run reports/<run>
python3 -m core.cli crawl --query "阿富汗 民族" --platforms tieba
```
驗證證據與算指標：
```sh
python3 -m core.cli validate reports/<run>/evidence.jsonl
python3 -m core.cli metrics reports/<run>/evidence.jsonl --coverage reports/<run>/coverage.json
python3 -m unittest discover -s tests
```

一句話觸發（給 Muse）：「爬蟲查 <問題>」或
「執行 Travel Intelligence Agent：國家 X，問題 Y，時間 Z，旅客條件 W」。

## 整合與客製化
既有爬蟲技術整合地圖見 `docs/INTEGRATION_MAP.md`
（Rednote-agent 小紅書管線＋Q 的 Meta GraphQL／PTT／telemetry／verify）。
其他旅人客製化見 `docs/CUSTOMIZE.md` 與 `config/*.example.json`：
自己的 Drive database、自己的帳號 session、自己的旅客條件。

## 硬規則
- 成功與失敗案例都要找；官方規定與現場實測分開；發文日與事件日分開。
- 證據分級 A–E；同一篇轉載只算一份；矛盾保留雙方；缺欄位填 null。
- CAPTCHA、未加入的私人社團、存取限制、429：停該路並記錄，不繞過。
  知乎、貼吧例外：免登入讀取，一個方法被擋就記錄並換下一個方法，不停下來。
- 憑證、cookie、session token 永不進 repo、Drive 或報告。
- 關鍵平台無法存取時，不宣稱完成該平台研究。
- 設計原則：不只越來越會爬，而是越來越懂得辨別哪些資料值得相信。

## License
MIT — 見 LICENSE。公開 repo 只有 owner 能直接修改；
其他人請 fork 後開 Pull Request，由 owner 審核合併。


## 影片區塊（預設開）

勾選平台預設含影片口播：視頻分頁同時爬、下載音軌、字幕三層（平台字幕→自動字幕→faster-whisper 本地轉寫）、轉寫稿全文搜關鍵詞。未跑影片區塊必須明說。詳見 [docs/VIDEO_SECTION.md](docs/VIDEO_SECTION.md)。
