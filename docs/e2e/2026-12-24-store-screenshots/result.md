# 2.0.4 商店截圖 — 2026-12-24

App：`2.0.4` @ `30c331c6`，iPhone 18 Pro 模擬器（iOS 27.2），開發版＋本機 Metro。
檔案在 `../creds-marketing-assets`（獨立 repo，已在本機 `main` commit，沒有 push）。沒有上傳到 App Store Connect 或 Play。

## 怎麼做的（和 2026-10-31 不同的地方）

- 版型照舊：`copy.json` ＋ `scripts/render.ts`，Chrome headless 輸出。原圖 1206×2622 放進 1320×2868 畫布，手機畫面是縮小的；只有浮出的區塊放大約 5%。
- **沒有發布到正式環境。** 上次把示範頁寫進正式目錄；這次示範頁由 App 自己的函式簽章，「已發布」與 `creds.id/credsdesign` 這個名稱是在模擬器裡直接設定的狀態，沒有送到 creds.id 或中繼站。
- 圖上的 QR 用 zbarimg 解出 `https://creds.id/credsdesign`。這個名稱在正式目錄存在，但屬於 11 月那把金鑰，線上內容不是圖上這個新版面。
- 畫面切換與資料由暫時的開發用腳本送進 App（未 commit，已移除）；新增與樣式面板是實際點開的。
- 掃到的頁面（林予安／Hana Sato）是虛構人物，用拋棄式金鑰真的簽章，走 App 的連結驗證流程；連結是 `.example` 網域。沒有經過相機。
- 護照介紹頁與「未加入」：在記憶體裡把模擬護照隱藏後拍的。
- 拍完把模擬器原本的 QA 資料還原並開 App 確認過，租約已釋放。

## 原始擷取 `raw/ios/{en,zh-Hant}/`（每張 1206×2622，中英各 22 張）

| 檔名 | 畫面 |
|---|---|
| `01-page` | 頁面分頁：封面、主按鈕、三個連結 |
| `02-editor` | 頁面編輯 |
| `06-add` | 新增面板，九個新區塊圖示 |
| `07-style` | 樣式面板 |
| `03-present`、`03-present-cover`、`03-present-steel`、`03-present-night` | 出示：素色、封面、鋼、夜空（沒有護照） |
| `12-proofs`、`12-proofs-cover`、`12-proofs-titanium` | 出示＋證明列（模擬護照；年齡、性別、姓名是灰的） |
| `11-scan` | 掃描（模擬器沒有相機，圈內是空的） |
| `05-verified` | 掃到的已簽署頁面 |
| `04-contacts`、`04-person` | 聯絡人列表、單一聯絡人 |
| `08-settings`、`09-pro`、`10-passport-intro` | 設定、方案、護照介紹 |
| `dark-04-contacts`、`dark-08-settings`、`dark-09-pro`、`dark-10-passport-intro` | 同上，深色 |

同資料夾的 `02-preview`、`07-received` 是 2.0.1 舊圖，已沒用到。

## 商店圖（每組 `en`、`zh-Hant` 各 `01`–`07.png`）

| 資料夾（`out/` 下） | 尺寸 | 張數 |
|---|---|---|
| `appstore/iphone-6.9/` | 1320×2868 | 7 × 2 |
| `appstore/iphone-6.3/` | 1206×2622（6.9" 縮小） | 7 × 2 |
| `play/phone/` | 1080×1920 | 7 × 2 |
| `play/tablet-7in/` | 1152×2048（手機介面） | 7 × 2 |
| `play/tablet-10in/` | 1440×2560（手機介面） | 7 × 2 |
| `play/feature-graphic/{en,zh-Hant}.png` | 1024×500 | 2 |
| `appstore/header/{default,creators,events}/{en,zh-Hant}.png` | 3840×1646 | 6 |

| # | 畫面 | en | zh-Hant |
|---|---|---|---|
| 01 | 頁面 | One page. Proof it’s you. | 一頁，證明你是你 |
| 02 | 掃到的頁面，放大「已簽署」 | Signed. Nothing altered. | 已簽署，內容沒被改過 |
| 03 | 出示（封面）＋對方掃到的頁面 | One scan. Cards swapped. | 一掃，名片就換好 |
| 04 | 新增面板，九個區塊 | Video or music. Tap to add. | 影片、音樂，一點就加 |
| 05 | 樣式面板 | Six palettes. Four fonts. | 六種配色，四款字體 |
| 06 | 聯絡人 | Contacts that stay current | 人脈自動更新 |
| 07 | 出示：鋼＋夜空 | Steel or night. Your pick. | 金屬或夜空，出示頁隨你換 |

01、03、06 沿用原本的文案，其餘是新的。創作者版頁首原本寫「每個都有綠勾」，新畫面沒有綠勾，改成「所有帳號，一個頁面」。
沒放進商店圖：邀請碼、分享擴充功能、網站驗證、當面出示證明。

檢查：每張輸出的尺寸與沒有透明通道用 `magick identify` 確認；6.9" 兩種語言與 Play 手機圖用縮圖看過，平板與 6.3" 只確認尺寸。
1320×2868 對過 [Apple 的截圖規格](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)。

## 沒拍到／沒做

- **iPad 13"**：這台機器只有 iPhone 18 Pro。`out/appstore/ipad-13/` 仍是 2.0.1 舊畫面。
- **iPhone Duo**：Apple 規格頁寫 2027 年 4 月起會要求 Duo 截圖（外螢幕 1398×2034、內螢幕 2007×2853）。沒有 Duo 模擬器，沒做。
- **頁面上的證明、連結綠勾**：模擬護照不算已驗證，頁面不會顯示；需要真機和真護照。
- **證明列選取後的 QR**：要輸入手機密碼，沒有輸入。
- **掃描的相機畫面、護照掃描步驟**：模擬器沒有相機與 NFC。
- **Android 實際畫面**：沒開 AVD（上次也沒有）。Play 圖用 iOS 畫面，裁掉狀態列。
- 頁面、編輯、樣式、出示的深色：頁面與出示用自己的配色，沒有另拍；編輯器外框的深色沒確認。
