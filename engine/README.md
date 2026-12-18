# PhoneKit 手機引擎

遊戲裡手機 App 的畫面程式。**正本在這裡**（SORT 的 `engine/`），遊戲 repo 裡的 `js/engine/` 是複本。

- 遊戲和 SORT 的手機畫面用的是同一份程式，所以 SORT 看到的就是玩家看到的
- 改了這裡的檔案，遊戲**不會**自動跟著換：在 SORT 的「設定 → 遊戲 → 檢查引擎／更新引擎」才會把新版放進那個遊戲（改壞了也只影響你更新的那個遊戲）
- **不要直接改遊戲裡 `js/engine/` 的檔案**，下次更新引擎會被蓋掉

## 目前有的 App

| 檔案 | App | 網址 |
| --- | --- | --- |
| `notes.js` | 備忘錄 | `#/notes`、`#/notes/n/id`、`#/notes/new` |
| `photos.js` | 相簿 | `#/photos`、`#/photos/albums`、`#/photos/album/id`、`#/photos/view/相簿/編號` |
| `forum.js` | RCARD（匿名論壇） | `#/forum`、`#/forum/p/id` |
| `phone.js` | 電話（sosho 的介面＋通話紀錄、聯絡人） | `#/phone`（鍵盤）、`#/phone/recents`、`#/phone/contacts`、`#/phone/c/id` |
| `sms.js` | 訊息 | `#/sms`、`#/sms/t/id` |
| `map.js` | 地圖（自己的地圖圖片＋圖釘） | `#/map`、`#/map/p/id` |
| `music.js` | 音樂 | `#/music`、`#/music/p/id` |
| `browser.js` | 瀏覽器 | `#/browser`、`#/browser/s/搜尋`、`#/browser/p/id` |
| `shop.js` | 購物 | `#/shop`、`#/shop/i/id`、`#/shop/orders`、`#/shop/o/id` |
| `items.js` | 道具（背包、組合；`PhoneKit.items` 給遊戲用：has／list／give／take） | `#/items`、`#/items/i/id` |
| `custom.js` | 自訂 App（作者取名的清單 → 一筆；`data.js` 的 `customApps`，每一個 App 的代碼就是網址；`PhoneKit.customIds(data)`、`PhoneKit.customIcon(字, 顏色)`） | `#/ca1`、`#/ca1/i/id` |
| `theme.js` | 外觀（不是 App）：`data.js` 的 `theme` → 對話框、名字牌、選項按鈕、字型、頭像相框、選單配色；`theme.skin = "pixel"` = 像素風（html 加 class `pk-px`，劇情畫面和手機 App 一起換；內建 App 圖示換成像素圖案，64px 以下的 SVG 小圖示自動轉點陣，加 `data-px-skip` 可排除；沒寫就不影響）；遊戲載入時自動套用，SORT 的預覽也用它（`PhoneKit.theme.apply`）。要在 `kit.js` 之後載入 | — |
| `kit.js` | 共用工具（上面六個 App 的共同樣式、頭貼、條件、線索）＋**謎題**（`PhoneKit.puzzle`） | — |

資料格式和以前一樣（`data.js` 的 `notes`、`photos`、`forum`、`phone`、`sms`、`map`、`music`、`browser`、`shop`、`items`，說明寫在每個檔案最上面的註解和 RIIIIZE 的 `data.js` 註解裡）。
`kit.js` 要在其他 App 之前載入。

### 新 App 的共同規則（kit.js）

- 每一筆都可以有 `from`／`until`（MM-DD）、`if`（條件，交給 `host.game().check`）、`clue`（打開就找到的覺醒線索，交給 `host.story().clue`）、`puzzle`（謎題鎖）
- 每個 App 的 `api.current()` 回傳畫面上那一筆 `{ list, i, id }`（`i` 是在 `data.js` 那個清單裡的位置），SORT 用它知道「編輯這個…」要改哪一筆
- 打開一筆會記錄旗標：`tel_id`、`contact_id`、`sms_id`、`map_id`、`music_id`、`web_id`、`shopitem_id`、`order_id`、`buy_id`、`item_id`（拿到道具）、`combo_id`、`itemview_id`……

### 跨 App 連結
- `PhoneKit.kit.rich(文字, 換行要不要變 <br>)`：跳脫 HTML，並把 `[文字](#/map/p/p1)` 變成 `<a class="pk-link" href="#/map/p/p1">`
- 簡訊、地圖地點說明、商品說明、論壇文章和留言、聯絡人備註都用它；瀏覽器內文的 `[文字](網頁id)` 也可以寫 `#/` 開頭的網址
- 遊戲要給 `.pk-link` 一個樣式（kit 的共同樣式裡有）；遊戲自己的文字（KakaoTalk、IG）用同樣的寫法

### 給遊戲的「手機動作」用
- `PhoneKit.smsPush(host, 對話id, { text, image, time })`：那個對話收到一則簡訊（還沒出現的對話也會出現、變未讀）
- `PhoneKit.phoneRecent(host, { who: 聯絡人id 或號碼, type: "missed"/"in"/"out", time })`：通話紀錄多一筆
- RIIIIZE 的 `js/rules.js`（事件規則、效果裡的 kakao、sms、call、recent、showApp、hideApp、notify、buzz、wallpaper、scene、go）用這兩個

### 謎題（PhoneKit.puzzle）

```js
PhoneKit.puzzle.open(host, { id, type, answer, title, q, hint, wrong, image, limit, effects, failEffects }, { cancel: true })
// → Promise：true = 解開、false = 限時到了或放棄、null = 玩家取消
// 第三個參數：cancel（右上角 ×）、giveUp（下面的「放棄」，按兩下確認 = 失敗）、failGo（時間到直接算失敗，不給再試一次）、root（蓋在哪個元素上）
```

- `type`：`code`（數字密碼）、`pattern`（九宮格，answer = [1,2,3…]）、`text`（文字，answer 可以是陣列）、`search`（關鍵字）、`order`（排序，`items` 照正確順序）、`who`（指認人物，`options` = 成員代碼）
- 解開會記錄旗標 `puzzle_<id>` 並套用 `effects`；限時失敗記錄 `puzzle_<id>_fail` 並套用 `failEffects`；解開過的存在 `storeKey('puzzles')`，下次不用再解
- 遊戲端：主畫面 App 的 `puzzle`（鎖 App）、劇情的一句 `{ puzzle: {…}, fail: '標籤', noGiveUp: true }`（劇情謎題預設有「放棄」，noGiveUp 拿掉）

### 相簿：玩家自己建立的相簿

- **新增**：相簿列表（`#/photos/albums`）「我的相簿」右邊的「＋」→ 輸入名稱（空白不能儲存）→ 接著選照片（點一下打勾、再點取消，「完成」放進相簿；不選也可以，就是空相簿）
- **看照片時**：下方工具列的「加入相簿」→ 選一個玩家的相簿就加進去（最上面也能「＋ 新增相簿」，新相簿會直接放這張）
- **相簿裡**：右上角「⋯」→ 加入照片（已經在裡面的先打勾）、重新命名、刪除相簿（只刪相簿，不刪照片）
- **列表**：排在 `data.js` 的相簿後面，封面是最後一張；空的也會顯示（灰色封面）
- **存在哪裡**：引擎自己的存檔（`storeKey('photos')`，RIIIIZE 是 `riiiize-photos`）的 `albums`：
  `[{ id: 'u' + 時間, name: '名稱', items: [照片編號] }]`；照片編號 = `data.js` 的 `photos.photos` 裡的位置，照日期排（`byDate`）
- 「最近刪除」裡的、被隱藏的照片不會出現在玩家的相簿裡（復原後會回來）；重新開始遊戲（清掉存檔）相簿也會清掉
- 這幾個畫面的樣式由引擎自己放進頁面（`<style id="pk-photos-ua">`），遊戲的 `css/photos.css` 不用改；文字可以在 `data.js` 的 `photos.text` 改（`newAlbum`、`addToAlbum`、`addedToAlbum`、`rename`、`deleteAlbum`……）

### 相簿：分享到聊天室

- 看照片時的分享鍵：host 有 `shareTargets()`（回傳 `[{ id, name, avatar }]`）和 `shareTo(id, 照片)` → 先跳出「傳送給」選單（最下面是「儲存影像」）；沒有 → 和以前一樣直接存圖
- RIIIIZE 的 host 把照片傳進 KakaoTalk，成員的回覆寫在 `data.js` 的 `kakao.shareReplies`

## 遊戲怎麼接上引擎

1. 複製 `engine/*.js` 到遊戲的 `js/engine/`（第一次手動放，之後用 SORT 的「更新引擎」）
2. 在 `index.html` 載入它們，再載入一個轉接檔（例如 RIIIIZE 的 `js/engine-host.js`），都要在 `js/app.js` 之前
3. 轉接檔準備一個 **host**，把每個 App 註冊給遊戲的換頁程式：

```js
var app = PhoneKit.apps.notes(host);   // → { route, api }
// 網址 #/notes/n/abc → app.route(['n', 'abc'])
```

畫面放在遊戲的 `#notes-scroll`、`#notes-overlay`（相簿是 `#photos-scroll`、`#photos-overlay`），外觀用遊戲自己的 CSS（`css/notes.css`、`css/photos.css`）。

## host 要有的東西

| 名稱 | 用途 |
| --- | --- |
| `data` | 遊戲資料（`SITE_DATA`；可以是 getter） |
| `doc` | 畫面所在的 `document` |
| `$(selector)` | 找畫面上的元素 |
| `esc(text)` | HTML 跳脫 |
| `toast(text)` | 小提示（不給文字 = 「尚未更新」） |
| `load(key, 預設)` / `save(key, 值)` | 玩家的進度（存在瀏覽器） |
| `storeKey(app)` | 存檔用的名稱（例如 `riiiize-notes`） |
| `setFlag(旗標)` | 記錄進度旗標 |
| `replaceHash(網址)` / `goBack(備用網址)` | 換頁、上一頁 |
| `hasFlag(旗標)` | 有沒有這個進度旗標（謎題、訊息選項用） |
| `edit`（只有 SORT 有） | SORT 的編輯掛勾；新 App 用 `edit.pk(app, 種類, 資料)`，例如地圖點空白處 = `pk('map', 'tap', { x, y })` |
| `hash()` / `onHash(fn)` | 目前的網址、網址換了要通知 |
| `setDarkStatus(true/false)` | 狀態列變白字（看照片全螢幕時） |
| `game()` | 遊戲時間（`date()`、`clock()`、`unlocked(物件)`）、條件和效果（`check(條件)`、`apply(效果)`）；沒有 = 全部顯示 |
| `story()` | 劇情（`clue(id)` 覺醒線索）；沒有也可以 |
| `media()` | 檔案清單（影片封面用）；沒有也可以 |
| `edit` | **只有 SORT 會給**：編輯掛勾（遊戲裡不要給） |

## 新增一個 App 到引擎

1. 把遊戲裡那個 App 的程式搬進 `engine/`：直接碰到遊戲的地方（`window.SOSHO`、`window.GAME`、`document`、`location.hash`……）都改成經過 host
2. 用截圖／畫面 HTML 比對，確定遊戲裡一模一樣（RIIIIZE 的相簿、備忘錄就是這樣搬的：31 個畫面和按鈕比對完全相同）
3. 在 SORT 的 `js/sim.js` 加上這個 App 的 `edit` 掛勾
4. 遊戲的 `sort.config.json` 的 `engine.apps` 加上它

### 道具
- 效果 `give: ["key"]`、`take: ["key"]`（遊戲的 `js/rules.js` 接）；條件 `item`（都要有）、`noItem`（有其中一個就不成立）（遊戲的 `GAME.check`）
- 謎題 `{ type: "item", item: "key", consume: true, need: "沒有時說的話" }`
- `host.edit` 存在（SORT）時，背包顯示全部道具、組合不會用掉道具

### 自訂 App
- 遊戲的 `engine-host.js` 照 `customApps` 一個一個建立：`PhoneKit.apps.custom(host, id)`
- 樣式 `style`：`list`、`grid`、`feed`；每一筆的 `effects` 只在第一次打開時套用（存在 `storeKey('custom_' + id)`）

### 文字變數
- `PhoneKit.fill = function (文字) { … }`：遊戲設定了的話，`kit.rich` 會先用它換文字（RIIIIZE 接到 `STORY.fill`：`{玩家名字}`、`{自訂數值}`、`{好感度:成員}`、`{道具數}`、`{倒數}`、`{第幾天}`）
