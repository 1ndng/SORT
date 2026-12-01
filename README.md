# SORT

快速整理文字、照片，直接放進 **SOSHO** 或 **RIIIIZE** 的網頁（手機優先）。

## 兩種畫面

- **📱 手機**：和遊戲一模一樣的畫面（直接載入遊戲網站的 CSS、讀遊戲網站的內容）
  - 遊戲原本的內容：只能看
  - SORT 的內容（粉紅色虛線框）：**直接點畫面上的東西修改**——點內文就能打字、點照片可以加／換／排順序、點時間改時間……
  - 上方的工具列：返回、主畫面、＋新增、狀態、詳細設定、刪除
  - Instagram：右上角 ＋ 選照片就是一篇新貼文；點留言圖示可以用任何帳號留言
  - X：右下角的筆 = 新貼文；下面的回覆框可以換帳號回覆
  - 相簿：＋ 加照片；點上面的日期改日期、說明、地點；愛心＝喜好項目；垃圾桶＝公開／已隱藏／最近刪除
  - 備忘錄：直接打字
  - 論壇（SOSHO）：＋ 新文章，點標題、作者、內文修改；＋ 留言
  - KakaoTalk：打開聊天室直接打字送出；工具列換「傳送者」、時間、傳照片、一次貼上很多句（「我：」＝自己）、新的一段（換日期）；點 SORT 的訊息可以改字、換人、改時間、改成已收回／通話、刪除
- **☰ 清單**：全部內容，可以搜尋、篩選；點一筆打開「詳細設定」（所有欄位，包括遊戲畫面上沒有的按讚數、收藏數、轉發數、備註），點 📱 跳到手機畫面

## 草稿和送出

修改都會先存成草稿（這台裝置的瀏覽器裡，照片也是，重新整理也不會不見），右上角「送出」會把所有修改**一次**上傳：
照片＋遊戲的 `js/sort-data.js` 一個 commit，1～2 分鐘後遊戲就會更新。遊戲原本的 `data.js` 不會被改到。
不想要的草稿：設定 → 草稿 → 放棄。

## 第一次使用

1. GitHub → Settings → Developer settings → **Fine-grained token** → Generate new token
   - Repository access：只勾 `sosho`、`RiiiiZE`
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
| 論壇（SOSHO） | 文章列表（可選最上面／最下面） | — | 不顯示 | — |
| KakaoTalk | 放進聊天室 | — | 不顯示 | — |

SOSHO 可以放 Instagram、論壇、KakaoTalk；RIIIIZE 可以放 Instagram、X、相簿、備忘錄、KakaoTalk。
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
| `apps` | 可以放內容的 App：`ig`、`x`、`photos`、`notes`、`forum`、`kakao` |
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

- SOSHO：`images/sort_{編號}_{序號}.jpg`（SOSHO 的自動整理會把子資料夾的圖片搬出來，所以直接放 `images/`）
- RIIIIZE：`images/sort/{編號}_{序號}.jpg`
- 上傳前會自動縮小成最長邊 1440px 的 JPG

## 發布

Repo → Settings → Pages → Deploy from a branch → 選這個分支、`/(root)`。網址：<https://1ndng.github.io/SORT/>
