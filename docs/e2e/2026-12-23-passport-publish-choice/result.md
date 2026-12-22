# 掃護照不再自動公開（docs/ref/17）— 2026-12-23

分支 `feat/passport-publish-choice`（基底 `feat/ui-redesign-2.0.4`）。
iPhone 18 Pro 模擬器、zh-Hant。App 暫時改連本機 relay（`ws://127.0.0.1:7447`，記錄收到的每一筆 EVENT），沒有資料送到公開 relay；暫時程式已全部還原。

## 跑過
| 項目 | 結果 | 證據 |
|---|---|---|
| 舊版自動公開的聲明（本機 relay 上一筆無 `n` 的假聲明，用這支 app 的 key 簽） | 換成空內容＋kind 5，跳出通知 | 01；relay 紀錄見下 |
| 手動輸入 → 模擬晶片讀取 → 儲存（未驗證） | 儲存後 relay **沒有收到任何新 EVENT** | 05、06 |
| 移除護照（未公開過） | relay 沒有收到任何 EVENT | — |
| 不支援 NFC、護照過期、讀晶片（淺／深）畫面 | 符合設計稿 | 02、03、04、09 |
| 相機權限被拒 | 有關閉鈕與手動輸入 | — |
| 讀取失敗畫面（暫時讓模擬讀取丟錯） | 符合設計稿 | 08 |
| 「算我一個真人」停用列（暫時強制顯示） | 停用＋重掃提示 | 07 |

relay 收到的全部 EVENT：
```
30078 creds.passport n=false empty=false   ← 暫時程式種下的舊聲明
30078 creds.passport n=false empty=true    ← 撤回
5                                          ← 刪除請求
```

`bun run typecheck`、`bun run lint`、`bun run test`（unit＋parity）通過。

## Not run（要實機，沒有跑）
- 真護照掃描 → 儲存後公開 relay 上什麼都沒有（iPhone、Android）。模擬晶片本來就不簽章，上面「沒有新 EVENT」證明力有限；擋住它的是 `passportStatementLifecycle.test.ts`。
- L3 簽章（App Attest／Key Attestation）、「算我一個真人」實際開、關、續簽、撤回。
- 真 NFC 讀取、讀取失敗、台灣護照晶片位置是否符合插圖。
- Android 任何畫面（含「NFC 未開啟」）。
- 相機實際掃描照片頁（模擬器沒有相機）、「護照已驗證」完成畫面、英文文案。
- 截圖之後又改了三處（讀取範圍改成全部 relay、存檔不排隊、相機畫面按鈕換 ThemedText），只跑了 typecheck／lint／test。

## 已知、沒處理
- 設定裡「重新掃描」同一本護照，存檔時仍會被判定「已儲存」（原有行為）。
- 掃描流程中途切換系統深淺色會回到第一步。
- 合併前補上：撤回還沒送達時，開關下方會一直寫著還沒撤回（原本只跳一次提示）。只跑 typecheck／lint／test。
