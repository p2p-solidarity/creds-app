# 2026-11-11 — 刪帳號的名稱 7 天後釋放（G3a）＋ 封鎖腳本

## 範圍與 build
- 後端 `airmeishi-backend` main `db4b90f` 加上這次未 commit 的 diff（`repository.ts` G3a 認領、`constants.ts` `ERASED_NAME_COOLDOWN_SECONDS`、`availability.ts`、`scripts/nip05-block.sh`）。
- 本機 `wrangler dev -c wrangler.nip05.jsonc --local --port 8799`（launch.json `nip05-worker`），本機 D1 `solidarity_id` 已套 0000–0005 migration。
- 用戶端：scratchpad 的 `nip98.ts` 簽 NIP-98，`curl` 實打；金鑰是固定測試種子 A=0x0a、B=0x0b、C=0x0c、D=0x0d。
- wrangler dev 會把 route 的 host 交給 worker，所以 NIP-98 的 `u` 簽的是 `https://creds.id/...`；請求實際打到 `127.0.0.1:8799`。
- 原始紀錄：同資料夾的 `run.log`（本機保存，不進 git）。名稱 `erasedold134443` / `erasednew134443`。

## 唯一的模擬
第 3 步用 SQL 把 `erasedold…` 的 `updated_at` 往回調 8 天，代替真的等 7 天。其餘都是真的 HTTP 請求：註冊、`DELETE /id/account`、認領、封鎖腳本。

## 結果

| # | 案例 | 預期 | 實際（run.log） | 判定 |
|---|---|---|---|---|
| 1 | A、C 註冊 | 200 | 兩個都 200 | PASS |
| 2 | A、C 刪帳號（真的 erase） | 兩列變 `pubkey=erased`、`released` | `{"erased":[…]}` 200；DB 兩列都 `erased`/`released`、gen 0 | PASS |
| 4a | 冷卻期滿的 availability | `available` | `{"available":true}` | PASS |
| 4b | 冷卻期內的 availability | `tombstoned` | `reason:"tombstoned"` | PASS |
| 5a | B 認領冷卻期滿的名稱 | 200，綁到 B | 200，`pubkey=552c…`（B） | PASS |
| 5b | D 註冊冷卻期內的名稱 | 409 `name_taken` | 409 `name_taken` | PASS |
| 6a | `nostr.json` | B 的 pubkey | `names.erasedold…=552c…` | PASS |
| 6b | `/id/history` | active、`rebindGeneration` 1 | `status:"active"`、`rebindGeneration:1`、`reboundAt:1794372284` | PASS |
| 6c | DB 列 | 同一列；`created_at` 是新的；`released_at` NULL | `created_at=updated_at=rebound_at=1794372284`，gen 1，`released_at` null | PASS |
| 7 | B 之後 D 想拿 | 409；availability `taken` | 409 `name_taken`；`reason:"taken"` | PASS |
| 8a | `nip05-block.sh … --local` 封鎖 B 的名稱 | 印出前後列，變 `erased` | 前：B active gen 1 → 後：`erased`/`released` gen 1；顯示 7 天後可認領 | PASS |
| 8b | 封鎖從沒註冊過的名稱 | 中止，不寫入 | `✘ … was never registered`，exit 1 | PASS |
| 9a | 封鎖後 availability | `tombstoned` | `reason:"tombstoned"` | PASS |
| 9b | 封鎖後 history | `released`，gen 保留 | `status:"released"`、`rebindGeneration:1` | PASS |
| 9c | 封鎖後 D 想拿 | 409 | 409 `name_taken` | PASS |
| 10 | 封鎖後 `nostr.json` | 快取最多 300 秒內仍回 B，之後變空 | 13:45:30 `CF-Cache-Status: HIT` 回 B；13:49:55（封鎖後 310 秒）回 `{"names":{}}` | PASS |
| — | 名稱注入防護 | `x'; DROP` 被拒 | usage，exit 2 | PASS |

單元測試（`src/lib/nip05/repository.test.ts` 的 `erased-name release`，5 個）：
- 冷卻期內擋下；
- 期滿後在同一列 rebind；
- 時鐘用 `updated_at`，舊的 `released_at` 不算；
- 認領者已有名稱時照改名窗口；
- 認領後就是新持有人的 G3 tombstone。

後端 `bun run typecheck` 乾淨，`bun test` 128 pass / 0 fail。

## 程式碼閱讀（未測試）
- 封鎖後的 300 秒內，app 和 web 不會看到舊綁定：`packages/shared/src/handles/nip05.ts` 的 resolver 會同時查 `/id/history`，看到 `released` 就回 `notFound`。只有直接讀 `nostr.json` 的外部 Nostr app 會短暫看到舊綁定。
- recovery（G4）搶不走認領後的名稱：`recovery.ts` 第 3 步要求舊紀錄裡的 pubkey 等於目錄「目前」綁定的 pubkey（`recover.ts:119` 的 `findActiveDirectoryEntry`）。erased 期間 recovery 只接受 active 的名稱。

## Production（18:09，`solidarity-id` version `e47713f4`，backend `b2e2a72`；web PR #17 `d3b8a99`）
只做唯讀檢查，沒有在 production 認領或封鎖任何名稱。

| 檢查 | 部署前 | 部署後 | 判定 |
|---|---|---|---|
| `e2edel1031`（10-31 刪帳號 E2E 留下的 erased 名稱，已過 11 天） | `tombstoned` | `available`；history 仍 `released`、gen 0；`nostr.json` `{}` | PASS |
| `gimmy`（一般 release，非 erased） | — | `tombstoned` | PASS |
| `credsdesign`（active） | — | `taken` | PASS |
| `admin`（保留字） | — | `reserved` | PASS |
| creds.id web bundle 含換人提示 | `index-DYdMUNyc.js` 沒有 | 15:01 起 `index-Bhfhxso9.js` 含 "moved to a new key" | PASS |

## 沒跑的
- production 的實際認領和封鎖：沒有在 creds.id 上用真的 key 認領，也沒跑 `block:nip05`（本機已驗證）。
- 換人提示在 web / app 畫面上的樣子：另一個 session `rebind-notice-ui` 負責。
- 兩個 claimant 同時認領的 D1 競態：沿用既有 audit CHECK 斷言模式，沒有專門跑。

## 偏差
- 案例清單寫在 e2e 腳本裡（逐步列出預期），沒有先寫獨立的 `plan.md`。
- 第一次執行（13:43）失敗，原因是工具問題：NIP-98 `u` 簽成 localhost，以及寫入限流 5 次/分。修好腳本後 13:44 重跑，表格是第二次的結果。第一次的紀錄已被覆蓋。

## 遠端狀態
沒有動 production。本機 `.wrangler/state` D1 多了上面兩個測試名稱（已 gitignore）。
