# 阿富汗地圖統計後端

Cloudflare Worker + D1。頁面在 `docs/afghanistan/`（`track.js` 送事件，`stats.js` 公開畫面，`stats-owner.js` 站主畫面）。

| 路徑 | 誰能用 | 做什麼 |
|---|---|---|
| `POST /collect` | 頁面 | 收一批事件，也接受舊版格式 |
| `GET /stats?days=30` | 所有人 | 只有加總：總數、今日、平均停留、每日、國家（少於 5 次併成其他）、熱門景點 |
| `GET /stats?view=…` | 站主 | `sessions` `events` `live` `nodes` `flow` `funnel` `retention` `hours`，或 `visitor_id=` `session_id=` `group_by=` |
| `POST /login` `/logout` | 站主 | 密碼換通行證（180 天） |
| `POST /own` `/rollup` | 站主 | 標記自己的瀏覽、重算每日加總 |

資料表見 `schema.sql`。拿不到的欄位存 NULL，畫面顯示「未收集」，不補假值。

## 本機測試

```sh
npm install
npx wrangler d1 execute afghanistan-analytics-v2 --local --file schema.sql
echo 'OWNER_KEY="local-test-key-000"' > .dev.vars
npx wrangler dev --local --port 8787 --ip 127.0.0.1
node test/api.mjs            # 規則：對帳、重送、權限、隱私、登入
node test/seed-local.mjs     # 編造的來訪，只給本機看畫面用
```

## 重設站主密碼

把一次性代碼的 SHA-256 寫進 `auth`，再打開 `…/afghanistan/#stats-owner=代碼` 設新密碼。舊的登入會全部失效。

```sql
INSERT OR REPLACE INTO auth VALUES('claim', '<代碼的 sha256>', <到期時間毫秒>);
```

## 舊資料

2026-12-18 到 12-29 的統計原本存在 Durable Object。`src/legacy.js` 把原始紀錄原樣抄進 `legacy` 表，`legacy.sql` 再整理成來訪：舊後端把同一次來訪記兩筆（打開、離開），這裡合成一次，所以 159 筆變成 136 次。Durable Object 留著當備份。

## 用量

一次來訪大約 5 個請求、30 個動作、90 列寫入（含索引）、6–7 KB 上傳。免費版一天 10 萬列寫入，約夠 1,100 次來訪；到 8 萬列時頁面會停送細碎動作，超過上限只是少記，不影響訪客看地圖。
