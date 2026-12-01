# SORT

快速整理文字、照片，直接放進 **SOSHO** 或 **RIIIIZE** 的網頁（手機優先）。

- 選遊戲（SOSHO／RIIIIZE）→ 選 App（IG、X、相簿、備忘錄、論壇、KakaoTalk）→ 加照片、內文、留言、按讚數、收藏數、轉發數、備註 → 選遊戲裡的狀態 → 送出
- KakaoTalk：選聊天室（好友、群組、自己的聊天室）→ 一則一則加訊息（文字、照片、已收回、過期照片、語音／視訊通話），或一次貼上很多行（開頭寫「我：」＝自己傳的）
- 送出後 SORT 會直接寫進遊戲的 GitHub（照片＋`js/sort-data.js` 一次 commit），1～2 分鐘後遊戲就會更新
- 遊戲原本的 `data.js` 不會被改到；遊戲的 `js/sort-merge.js` 會把 SORT 的內容併進遊戲資料，不改遊戲畫面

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

## 照片放哪裡

- SOSHO：`images/sort_{編號}_{序號}.jpg`（SOSHO 的自動整理會把子資料夾的圖片搬出來，所以直接放 `images/`）
- RIIIIZE：`images/sort/{編號}_{序號}.jpg`
- 上傳前會自動縮小成最長邊 1440px 的 JPG

## 發布

Repo → Settings → Pages → Deploy from a branch → 選這個分支、`/(root)`。網址：<https://1ndng.github.io/SORT/>
