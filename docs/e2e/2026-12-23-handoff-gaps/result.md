# 2.0.4 改版補洞：通知框、方案頁、護照相機畫面 — 2026-12-23

分支 `feat/handoff-gaps`（基底 `2.0.4` a6baa8a9）。對照 `creds-design` `uiux-2026-12/handoff/HANDOFF.md`。
iPhone 18 Pro 模擬器、zh-Hant、開發版＋本機 Metro。這台模擬器開著開發者模式，護照相機畫面的字因此是英文的開發用字。

## 改了什麼
- 確認、提示、錯誤回報：置中卡片＋陰影 → 底部面板（`FeedbackSheet`：16 圓角、上緣一條線、左標題右文字動作、一顆全寬按鈕）。呼叫端沒動。
- Toast：白卡＋陰影 → 一條色帶（粉＝失敗、奶油＝提醒、墨色＝完成／一般），沒有陰影。
- 設定 › 重設與刪除 ›「刪除護照證明」原本點了直接刪，沒有確認；現在先問（沿用設定 › 護照的確認文案）。
- 方案頁：漸層盒＋兩張卡 → 設定頁版型＋分隔線清單。內容改成現在真的有的東西（Pro 字體是粗明、古典宋；自訂背景色已經沒有）。
- 護照相機：沒有相機／沒有權限時，背景用深色頁底，「手動輸入」移到底部（同 `new/Mrz`）；狀態列改白字。手動輸入與確認卡的字改走 `ThemedText`。

## 跑過
| 項目 | 結果 | 截圖 |
|---|---|---|
| 確認面板（淺） | 符合 `new/PersonDel` 的版型 | `confirm-sheet.png` |
| 確認面板（深） | 可讀 | `confirm-sheet-dark.png` |
| 取消 → 什麼都沒刪；確認 → 完成 toast | ✓ | `toast-success.png` |
| 失敗 toast（深色，護照號碼太短） | 粉色帶 | `toast-error-dark-before-icon-fix.png` |
| 方案頁（淺），上下兩段 | ✓ | `pro-before.png` → `pro-after.png`、`pro-after-bottom.png` |
| 護照：沒有相機 | ✓ | `passport-camera-off-before.png` → `passport-camera-off-after.png` |
| 護照：手動輸入，關掉相機後狀態列回到深字 | ✓ | `passport-manual.png` |
| `bun run typecheck && bun run lint && bun run test` | 0 errors；1329 unit＋54 parity 通過 | — |

## Not run
- Android 全部。
- 英文介面（只改了字串，沒在畫面上看）。
- 錯誤回報面板、多顆按鈕的提示（`appAlert` 帶 buttons）、提醒（奶油）toast：沒在畫面上叫出來。
- 失敗 toast 拿掉前導圖示之後沒有重截（截圖是拿掉前）。
- 方案頁深色、已訂閱、寬限期、價格載入失敗。
- 相機權限被拒（模擬器只有「沒有相機」）、真的相機畫面、掃到之後的確認卡。
- 蓋在原生 sheet 上面的確認面板、iPad、Reduce Motion、VoiceOver。

## 沒做（不在這次範圍）
- 破壞性按鈕在設計稿是實心紅，App 的 `ThemedButton destructive` 是外框；那是全 App 共用元件，沒動。
- 區塊圖示仍是 SF Symbols 暫代，等 owner 核定圖示組（handoff「Before release」）。
- §14 當面出示證明、§17 邀請碼、分享擴充功能、iPhone Duo：見 `docs/ref/19-plan-2-0-4-remaining.md`。
