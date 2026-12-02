# SORT

快速整理文字、照片，直接放進 **RIIIIZE**（和之後用 `sort.config.json` 加進來的遊戲）的網頁（手機優先）。

## 三個畫面（上方切換：手機／清單／劇情）

- **手機**：和遊戲一模一樣的畫面（載入遊戲網站的 CSS、讀遊戲的內容）。遊戲原本的內容只能看；SORT 的內容（粉紅色虛線框）直接點就能改
  - 新增都在手機裡：IG 右上角的加號、X 右下角的筆、備忘錄右下角的圖示；相簿用上方的「加照片」
  - 點內文就能打字、點照片可以加／換／排順序、點日期改日期、點帳號換帳號
  - KakaoTalk 裡有遊戲原本的聊天（每晚聊天、即時訊息、覺醒線索的聊天、劇情裡的手機畫面），照日期排；點訊息可以改字、換傳送者、設條件、刪除，玩家的選項可以切換來看；點訊息上面的小標籤設定這一段的顯示條件（好感度、旗標、找到哪個覺醒線索、看過哪段劇情…）、改日期、在最後加訊息或玩家選項；點訊息可以在下面插訊息、選項、回覆；上方「新的一段」可以新增每晚聊天、即時訊息或 SORT 的聊天紀錄。改完寫回劇情檔、data.js（一樣先驗證、存成草稿）
  - KakaoTalk：打開聊天室直接打字送出；上方可以換傳送者、時間、傳照片、「貼上／匯入」（一行一則，或 KakaoTalk 匯出的聊天紀錄）、開新的一段（換日期）
  - 回主畫面：和遊戲一樣從最下面往上滑（電腦：拖底部的橫條）
  - 「預覽」（最上面那一列的藍色按鈕）：選遊戲裡的某一天、時段，只顯示那時玩家看得到的內容
  - **長按**（電腦按右鍵）貼文、照片、備忘錄、留言、訊息：刪除、改成草稿（遊戲裡先不顯示）
  - 上方的「刪除」「狀態」「詳細設定」= 目前這一筆；詳細設定有所有欄位（按讚數、收藏數、備註、出現日期、其他遊戲欄位）
  - IG、X 的時間不用填：只填發文日期、時間，遊戲照當天的日期自動顯示成「3天前」「5小時」「7月16日」；留言、回覆可以另外選日期時間（不填 = 跟貼文一樣）
- **清單**：全部內容，可以搜尋、篩選；點一筆就到手機裡的那一筆
- **劇情**：直接改劇情檔（只重寫改到的那一段，註解留著，改完會檢查其他內容完全沒變）
  - 對話框劇情：上面是遊戲的對話框預覽，下面是句子清單；點一句就能改字、換說話的人、加選項、上下移
  - 主線排程：哪一天、哪個時段播哪一段劇情
  - 直接點預覽裡的對話框就能改字（Enter 完成，Shift+Enter 換行）
  - 每晚聊天、即時訊息在「手機」的 KakaoTalk 裡改（見上面）
  - 條件（哪一天、時段、星期、旗標、好感度、覺醒…）按「加條件／改條件」用表單填，不用寫 JSON

## 草稿和送出

修改都會先存成草稿（這台裝置的瀏覽器裡，照片也是，重新整理也不會不見），右上角「送出」會把所有修改**一次**上傳：
照片＋遊戲的 `js/sort-data.js` 一個 commit，1～2 分鐘後遊戲就會更新。遊戲原本的 `data.js` 不會被改到。
不想要的草稿：設定 → 草稿 → 放棄。送出前會列出這次要改什麼；別台裝置改過同一筆會提醒；設定 → 歷史紀錄可以還原成以前的版本（照片也會拿回來）。

## 第一次使用

1. GitHub → Settings → Developer settings → **Fine-grained token** → Generate new token
   - Repository access：只勾 `RiiiiZE`（之後的新遊戲也要勾）
   - Permissions → **Contents：Read and write**
2. 打開 SORT → 右上角齒輪 → 貼上 Token → 儲存並測試（Token 只存在這台裝置的瀏覽器）
3. 手機 Safari → 分享 → 加入主畫面，就能像 App 一樣打開

## 各 App 的「遊戲裡的狀態」

| App | 公開 | 私密 | 垃圾桶 | 草稿 |
| --- | --- | --- | --- | --- |
| Instagram | 帳號的貼文 | 典藏（只有登入那個帳號看得到） | 不顯示 | — |
| X | 時間軸、個人檔案 | — | 不顯示 | — |
| 相簿 | 圖庫 | 已隱藏 | 最近刪除 | 不顯示 |
| 備忘錄 | 一般 | 上鎖 | 不顯示 | — |
| KakaoTalk | 放進聊天室 | — | 不顯示 | — |

RIIIIZE 可以放 Instagram、X、相簿、備忘錄、KakaoTalk。
KakaoTalk 的訊息會接在聊天室原本的訊息後面，SORT 裡的多段對話照日期排。

## 遊戲裡沒有對應位置的欄位

「備註」只存在 SORT。IG 的留言數、轉發數、分享數、收藏數，X 的書籤數、查看次數，遊戲畫面沒有顯示的位置，所以只保存在 SORT（`sort-data.js` 裡），不會改變遊戲畫面。
IG 的按讚數、X 的喜歡數／轉推數會帶進遊戲原本的欄位。

## 遊戲設定檔 `sort.config.json`

每個遊戲 repo 的最上層放一個 `sort.config.json`，SORT 讀它來認識這個遊戲。新遊戲只要放好這個檔案，在 SORT 的「設定 → 遊戲 → 新增遊戲」輸入 repo（例如 `1ndng/newgame`）就能用。

```json
{
  "id": "newgame",
  "name": "NEWGAME",
  "pages": "https://1ndng.github.io/newgame/",
  "apps": ["ig", "x", "photos", "notes", "kakao"],
  "css": ["css/style.css", "css/apps.css", "css/photos.css", "css/x.css", "css/notes.css"],
  "dataScripts": ["js/data.js"],
  "images": { "dir": "images/sort/", "prefix": "" },
  "hasFrom": false,
  "engine": { "dir": "js/engine/", "apps": ["notes", "photos"] }
}
```

| 欄位 | 意思 |
| --- | --- |
| `id` | SORT 裡用的代號（英文小寫，不要和別的遊戲重複；改了之後舊的草稿會找不到） |
| `name` | 顯示的名字 |
| `pages` | 遊戲網站（手機畫面從這裡讀內容和樣式） |
| `apps` | 可以放內容的 App：`ig`、`x`、`photos`、`notes`、`kakao` |
| `css` | 手機畫面要載入的遊戲 CSS |
| `dataScripts` | 遊戲內容的檔案（照順序載入，最後要有 `window.SITE_DATA`） |
| `images` | SORT 上傳的照片放哪：`dir` 資料夾、`prefix` 檔名開頭 |
| `hasFrom` | 遊戲有「哪天起出現」（`from: "09-15"`）的話寫 `true` |
| `engine` | 遊戲用了手機引擎的話：`dir` 引擎複本的資料夾、`apps` 哪些 App 用引擎（見 `engine/README.md`） |
| `defaultAvatar` | 沒有大頭照時用的圖（選填） |

遊戲那邊還要放 SORT 的兩個檔案：`js/sort-data.js`（內容是 `window.SORT_ITEMS = [];`）和 `js/sort-merge.js`（從 RIIIIZE 複製），並在 `index.html` 的 `data.js` 之後載入。

## 手機引擎（PhoneKit）

`engine/` 是遊戲手機 App 的畫面程式正本，RIIIIZE 的相簿、備忘錄已經改用它；SORT 的手機畫面也用同一份，所以一定和遊戲一樣。
遊戲裡的是複本：SORT「設定 → 遊戲 → 檢查引擎」會比對，有新版本時按「更新引擎」才會放進那個遊戲。詳細說明見 [`engine/README.md`](engine/README.md)。

## 照片放哪裡

照遊戲 `sort.config.json` 的 `images`（RIIIIZE：`images/sort/{編號}_{序號}.jpg`）；上傳前會自動縮小成最長邊 1440px 的 JPG。

## 發布

Repo → Settings → Pages → Deploy from a branch → 選這個分支、`/(root)`。網址：<https://1ndng.github.io/SORT/>

> SOSHO 已經不再用 SORT 編輯（2026/12/1 拿掉連接）。
