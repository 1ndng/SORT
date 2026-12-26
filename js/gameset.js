/* =========================================================
 * 遊戲設定（「設定」分頁、手機模擬器的「設定」App）
 *   直接改遊戲的 js/data.js：存成草稿，按「送出」後才進遊戲
 *   每一區是一張表單：欄位寫在 SECTIONS（路徑、種類、說明），複雜的（成員、日程、音樂…）另外寫
 * ========================================================= */
(function () {
  'use strict';
  var A = window.SORT, S = A.S, esc = A.esc;
  function SS() { return window.SORT_STORY; }
  function D(game) { return (SS() && SS().dataSite(game)) || (S.g[game] && S.g[game].base) || {}; }
  function at(o, p) { for (var i = 0; i < p.length; i++) { if (o == null) return undefined; o = o[p[i]]; } return o; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  var WD = ['日', '一', '二', '三', '四', '五', '六'];

  /* ---------------- 名稱對照 ---------------- */
  var MUSIC_N = { all: '全部場景（標題頁開始都放這首）', title: '標題畫面', main: '主題曲（劇情）', aff: '好感度上升', home: '主畫面', awake: '覺醒', alarm: '鬧鐘', intro: '開場', ring: '來電鈴聲', anotherlife: 'Another Life' };
  var SOUND_N = { message: '訊息通知', click: '按鈕點擊（手機以外的按鈕）',
    type: '劇情：打字聲（每兩個字一聲）', choice: '劇情：選項出現', card: '劇情：小卡跳出',
    pop: '主畫面：方塊打開', form: '主畫面：型態轉換', map: '主畫面：打開地圖', wish: '傾聽祈願：聽到祈願', right: '傾聽祈願：猜對', wrong: '傾聽祈願：猜錯／不知道', power: '傾聽祈願：神力恢復',
    count: '小遊戲：倒數 3 2 1', go: '小遊戲：開始', star: '小遊戲：撿到星星', jump: '賽跑：跳', jump2: '賽跑：跳第二下', duck: '賽跑：趴下', hit: '賽跑：撞到', best: '賽跑：新紀錄',
    hidein: '不要被發現：躲好', soon: '不要被發現：他好像要回頭', turn: '不要被發現：他回頭了', caught: '不要被發現：被發現', win: '不要被發現：成功',
    drop: '蒐集祈願：接到水滴', level: '蒐集祈願：變難了', buy: '小遊戲：兌換成功', no: '小遊戲：不能換（星星不夠、換滿了）' };
  var KK_T = { olderHiddenText: '更早的訊息看不到時', chatsTitle: '聊天列表標題', inputPlaceholder: '輸入框提示', choicePlaceholder: '選項輸入框提示', photoLabel: '照片（列表）', videoLabel: '影片（列表）', recalledText: '收回的訊息', expiredText: '照片過期', expiredVideoText: '影片過期', voiceCall: '語音通話', cancelledCall: '已取消（通話）', missedCall: '未接', yesterday: '昨天', now: '現在', linkNotice: '傳了連結', meTag: '「我」的標籤', voiceLabel: '語音訊息（列表）', voiceToText: '語音轉文字的按鈕', pickPhoto: '選照片的標題', noPhotos: '相簿沒有照片時' };
  var IG_T = { commentsTitle: '留言標題', commentPlaceholder: '留言輸入框（{user} = 帳號）', postButton: '發佈', reply: '回覆', noComments: '沒有留言', justNow: '剛剛', linkCopied: '複製連結', reposted: '轉發了', unreposted: '取消轉發', savedTitle: '已儲存（標題）', noSaved: '沒有儲存', noReposts: '沒有轉發', noTagged: '沒有被標註', storyMessageSent: '限動訊息已傳送', editTitle: '編輯個人檔案（標題）', nameLabel: '名稱', bioLabel: '個人簡介', cancelLabel: '取消', doneLabel: '完成', closeFriendsTitle: '摯友（標題）', noCloseFriends: '沒有摯友', archiveTitle: '典藏（標題）', archiveStories: '典藏：限時動態', archivePosts: '典藏：貼文', noArchive: '沒有典藏', privateTitle: '不公開帳號（標題）', privateDesc: '不公開帳號（說明）', requestedLabel: '已要求追蹤' };
  var END_T = { end: '結局畫面最後的字' };
  function castL(game) { return (D(game).cast || []).map(function (c) { return [c.id, c.short || c.name || c.id]; }); }
  function actL(game) { return ((D(game).plan || {}).activities || []).map(function (a) { return [a.id, a.label || a.id]; }); }

  /* ---------------- 區塊 ----------------
   * f: [路徑, 標題, 種類, 說明, 選項]
   * 種類：text、area、num、check、uncheck（存反過來的 true/false）、iso（年-月-日）、md（月-日）、hm（時:分）、sec（存毫秒、填秒）、
   *       img、video、audio、select、chips（好幾個）、nums（數字用逗號分開）、dict（一個物件裡的每個字：選項放名稱對照）
   */
  var SECTIONS = [
    { id: 'cast', help: "每位成員一張卡：全名、簡稱（劇情、名字牌用）、emoji、生日、頭貼（手機裡）、立繪（劇情對話框旁的頭像）、常去的日程。\n生日那天會自動找「生日劇情」來播。", grp: '角色與內容', title: '成員基本資料', small: '名字、生日、頭貼、立繪、常去的日程', custom: 'cast' },
    { id: 'intro', help: "成員第一次出場時播的介紹影片（9:16、約 5 秒）。\n介紹文字會在設定的時間出現在影片的框裡；「乾淨版」是設定裡關掉對話框時播的。", grp: '角色與內容', need: 'story', title: '成員出場介紹', small: '介紹動畫影片、介紹文字、文字出現的時間', custom: 'introVideos' },
    { id: 'clues', help: "覺醒線索：每位成員三個階段，各自放在哪則內容上（貼文、聊天、照片…）。\n玩家看到那則內容 = 找到線索；可以設日期、加找到後的訊息或劇情。", grp: '角色與內容', title: '覺醒線索', small: '線索放在哪裡、找到後的訊息和劇情', link: 'awake' },

    { id: 'lock', help: "手機鎖定畫面的桌布、解鎖密碼和上面的字。\n密碼選「玩家生日」= 玩家一開始填的生日（月月日日）。", grp: '手機', title: '鎖定畫面', small: '桌布、解鎖密碼、文字', f: [
      [['lock', 'wallpaper'], '桌布', 'img'],
      [['lock', 'passcode'], '解鎖密碼', 'pass', '「玩家生日」= 玩家第一次玩時填的生日（月月日日）'],
      [['lock', 'title'], '輸入密碼的標題', 'text'],
      [['lock', 'swipeText'], '滑動解鎖的字', 'text'],
      [['lock', 'deleteLabel'], '「刪除」按鈕', 'text'],
      [['lock', 'cancelLabel'], '「取消」按鈕', 'text']] },
    { id: 'home', help: "手機主畫面：桌布、每個 App 的圖示和名字、排列順序。\n拖曳可以換順序；不想讓玩家看到的 App 可以藏起來。", grp: '手機', title: '主畫面', small: '桌布、App 圖示和名字、順序', custom: 'home' },
    { id: 'apppass', help: "只鎖一部分的密碼：相簿的「隱藏」資料夾、鎖住的備忘錄。\n「怎麼輸入都是錯的」= 劇情用、故意打不開；輸錯幾次後可以跳提示。\n要把整個 App 鎖起來（任何 App、任何謎題）：手機分頁上方「主畫面 App」→ 選那個 App →「整個 App 上鎖」；相簿、備忘錄的這一頁也在同一個選單裡。", grp: '手機', title: '密碼鎖（隱藏相簿、備忘錄）', small: '只鎖一部分；整個 App 上鎖在主畫面 App', f: [
      [['photos', 'hiddenPasscode'], '隱藏相簿的密碼', 'text', '空白 = 不用密碼'],
      [['photos', 'hiddenAlwaysWrong'], '隱藏相簿怎麼輸入都是錯的', 'check', '打不開的相簿（劇情用）'],
      [['photos', 'wrongHintAfter'], '輸錯幾次後出現提示', 'num'],
      [['photos', 'wrongHint'], '提示的文字', 'text'],
      [['notes', 'passcode'], '鎖住的備忘錄密碼', 'text'], [['notes', 'rich'], '遊戲寫的備忘錄照 iPhone 顯示（第一行粗體標題、照片和文字同寬；文字可以改，照片不能刪）', 'check'], [['notes', 'dateOnly'], '備忘錄列表只顯示年月日（不顯示時間）', 'check']] },
    { id: 'kakao', help: "KakaoTalk 的好友、群組名字、頭貼、狀態訊息，還有介面上的字。\n訊息內容本身在「手機」分頁的 KakaoTalk 裡改。", grp: '手機', title: 'KakaoTalk', small: '好友和群組的名字、頭貼、狀態；介面文字', custom: 'kakao' },
    { id: 'ig', help: "Instagram 的摯友名單和介面上的字。\n貼文、限動、帳號資料在「手機」分頁的 Instagram 裡改。", grp: '手機', title: 'Instagram', small: '摯友名單、登入其他帳號、介面文字', custom: 'ig' },
    { id: 'xacc', help: "X 可以登入的其他帳號（密碼）。\n貼文、帳號資料在「手機」分頁的 X 裡改。", grp: '手機', title: 'X', small: '登入其他帳號', custom: 'xacc' },
    { id: 'phones', help: "成員自己的手機：劇情用「拿手機查」時玩家看到的是誰的手機、有哪些 App。\n相簿、備忘錄的內容在「手機」分頁新增，詳細設定選「放在誰的手機」。", grp: '手機', title: '成員的手機', small: '劇情中拿手機查', custom: 'phones' },

    { id: 'look', help: "劇情畫面的長相：對話框（設計圖或顏色）、字型、顏色、選項按鈕、頭像相框，還有其他畫面的背景圖。\n上面的預覽可以直接拖文字和名字；沒改的地方 = 遊戲原本的樣子。", grp: '看起來・聽起來', title: '對話框・字型・配色', small: '對話框、名字牌、選項按鈕、字型、頭像相框、選單顏色', custom: 'look' },

    { id: 'gtype', help: "這個遊戲有哪些部分：劇情、分天、日程、好感度…，關掉的部分 SORT 也會藏起來。\n「怎樣算破關」決定結局什麼時候出現。", grp: '開頭・結尾', title: '遊戲類型', small: '要不要劇情、分不分天、日程、好感度；怎樣算破關', custom: 'gtype' },
    { id: 'title', help: "標題畫面的遊戲名、副標、背景圖。\n按鈕框 = 五個按鈕放在背景圖上的位置（百分比）；按鈕的字型、顏色跟著「外觀」。", grp: '開頭・結尾', title: '標題畫面', small: '遊戲名、副標、背景', f: [
      [['title', 'name'], '遊戲名', 'text'],
      [['title', 'subtitle'], '副標', 'text'],
      [['title', 'bg'], '背景圖', 'img'],
      [['title', 'endAsk'], '看過結局後按「繼續」先問要重新開始還是繼續遊玩', 'check', '重新開始會保留 CG 圖鑑和結局紀錄'],
      [['title', 'box', 'left'], '按鈕框：離左邊（%）', 'numx', '按鈕放在背景圖上的這個框裡；字型、顏色跟著「外觀」'],
      [['title', 'box', 'top'], '按鈕框：離上面（%）', 'numx'],
      [['title', 'box', 'width'], '按鈕框：寬（%）', 'numx'],
      [['title', 'box', 'height'], '按鈕框：高（%）', 'numx'],
      [['title', 'fill'], '背景圖填滿螢幕（上面對齊，多的裁掉，不留模糊邊）', 'check'],
      [['title', 'center'], '填滿時圖上下置中（多的從上下平均裁掉；要和上一個一起勾）', 'check'],
      [['title', 'stack'], '框裡的按鈕由上往下排（字橫寫）', 'check'],
      [['title', 'preloadFirst'], '讀取條只等一開始用到的檔案（其他進遊戲後在背景載）', 'check', '字型、標題、主畫面、音效、標題音樂、開場劇情；第一次打開比較快'],
      [['title', 'loadStyle'], '讀取條的樣式', 'select', '', [['', '粉紅（預設）'], ['glass', '方格玻璃（和主畫面一樣）']]],
      [['title', 'btnImg'], '按鈕圖（去背 PNG，可不放）', 'img'],
      [['title', 'credit'], '最下面的小字', 'text', '例：作者名字；淺色小字，置中'],
      [['title', 'creditColor'], '小字的顏色', 'color'],
      [['title', 'creditBottom'], '小字離圖片底部（%）', 'numx', '背景圖填滿螢幕時：沒填 = 放在螢幕最下面；填了 = 放在圖上這個高度']] },
    { id: 'hubforms', help: "主畫面左下的型態（例：人類、狗、天使）和每個型態右邊的按鈕。\n按鈕的動作：打開手機、打開地圖、播劇情（依順序播第一個還沒看過的，都看過 = 跳出「沒有劇情時」的一句，好幾行 = 隨機一句）、傾聽祈願、人物資訊。\n「開放條件」填旗標：還沒成立前按了只跳出「還沒開放時」那句。\n最下面空白的那一格 = 新增一個。", grp: '主畫面', need: 'hub', title: '型態・按鈕', small: '型態名稱、圖、每個型態能做的事', custom: 'hubforms' },
    { id: 'hubtasks', help: "主畫面右上「任務」：當前任務 = 第一個「出現條件」成立、「完成條件」還沒成立的。\n核心任務會一直放在最上面。條件填旗標（例：op_done）。\n開場後第一次進主畫面的說明方塊也在這裡（按 OK 才換下一張）。", grp: '主畫面', need: 'hub', title: '任務・說明方塊', small: '當前任務、核心任務、第一次進主畫面的說明', custom: 'hubtasks' },
    { id: 'hubwish', help: "天使型態的「傾聽祈願」：一次聽一則 → 猜是誰的祈願 → 選要怎麼做 → 結果。\n回答完自動接下一則，隨時可以按 ✕ 離開（中途離開的那則下次重聽）；做完一個行動的祈願不會再出現。\n猜對的次數到了就跳出方塊、記下旗標（例：狗型態開放）。猜對次數玩家看不到。", grp: '主畫面', need: 'hub', title: '傾聽祈願', small: '猜猜是誰的祈願、行動、結果', custom: 'hubwish' },
    { id: 'hubui', help: "主畫面的背景、按鈕圖和一些小開關。\n都是選填；沒勾 = 照原本的樣子。", grp: '主畫面', need: 'hub', title: '主畫面外觀・小開關', small: '背景、按鈕圖、方塊的樣子、轉場', f: [
      [['hub', 'bg'], '主畫面背景圖', 'img'],
      [['hub', 'btnImg'], '按鈕圖（去背 PNG）', 'img', '沒放 = 用標題畫面的按鈕圖'],
      [['hub', 'closeBelow'], '方塊的叉叉放在方塊下方', 'check', '不擋到右上角的星星'],
      [['hub', 'noneCenter'], '只有一句話的方塊，字放在正中間', 'check', '例：將太郎睡著了。'],
      [['hub', 'askBox'], '確認時用遊戲裡的方塊（確定／取消）', 'check', '沒勾 = 瀏覽器原本的確認視窗'],
      [['hub', 'wishNoTitle'], '沒有祈願時，方塊不顯示「傾聽祈願」標題', 'check'],
      [['hub', 'barNumNear'], '人物數值條的數字靠近條', 'check'],
      [['hub', 'barStyle'], '人物數值條的樣子', 'select', '', [['', '原本'], ['glass', '方格玻璃（和讀取條一樣）']]],
      [['hub', 'cgGlass'], '圖鑑的 CG 用玻璃框打開', 'check', '點任意處關掉'],
      [['hub', 'endingGrid'], '結局圖鑑跟 CG 圖鑑一樣排成圖卡', 'check', '用結局的 CG；沒寫 CG 的結局不列出'],
      [['hub', 'actDot'], '「與他對話」「打開地圖」有新東西時按鈕出現小紅點', 'check', '有還沒看過的劇情、地圖上有紅點'],
      [['hub', 'phoneDot'], '手機有新訊息時「查看手機」出現小紅點', 'check', '手機主畫面任何 App 有紅點'],
      [['hub', 'formMapDot'], '別的型態地圖上有紅點時「型態轉換」也出現紅點', 'check', '那個型態有小插曲、劇情可以看'],
      [['hub', 'noPull'], '主畫面往下滑不會拉出手機的通知', 'check'],
      [['hub', 'fade'], '從地圖進地點劇情的轉場（毫秒）', 'numx', '例：1400 = 慢慢暗下再亮起；空白 = 直接切換'],
      [['hub', 'intro'], '第一次進主畫面前播的劇情', 'text', '劇情代碼，例：op_01'],
      [['hub', 'inSettings'], '放進「設定」裡的按鈕（不放在右上）', 'chips', '', [['save', '存檔'], ['title', '回標題']]],
      [['hub', 'settingsHide'], '設定裡先不顯示', 'chips', '', [['replay', '劇情回放'], ['cg', '圖鑑'], ['gallery', '相簿']]],
      [['hub', 'phoneMusic'], '從主畫面進手機時不放音樂', 'checkoff'],
      [['game', 'hideMe'], '設定 App 不顯示「個人」那一區', 'check']] },
    { id: 'hubpeople', help: "主畫面右上「人物」裡的資訊卡和詳情頁（有設定主畫面型態的遊戲才會用到）。\n資訊卡圖：放在卡片右半邊；「圖的高度」= 露出圖的哪一段（0 = 最上面、100 = 最下面），「圖的大小」= 圖佔卡片寬度幾 %。\n數值條最多兩條；勾「有回憶按鈕」= 詳情頁下面出現回憶，看過的劇情可以重看。", grp: '主畫面', need: 'hub', title: '人物資訊', small: '資訊卡圖、全名、標籤、簡介、數值、回憶', custom: 'hubpeople' },
    { id: 'hubmap', help: "主畫面的兩個小功能（有設定主畫面型態的遊戲才會用到）。\n說話：玩家點主畫面背景，上方跳出一句（隨機、不會連續同一句）。\n地圖：型態按鈕的動作選「瀏覽地圖」時打開。地點的位置 = 從左邊幾 %、從上面幾 %；有還沒看過的劇情 = 紅點，按「過去看看」播第一個，都看過或沒放 = 跳出「沒有劇情時的一句」。", grp: '主畫面', need: 'hub', title: '說話・地圖', small: '點背景說的話、地圖地點', custom: 'hubmap' },
    { id: 'hubmini', help: "三個型態小遊戲（有設定主畫面型態的遊戲才會用到）。\n賽跑：這個型態打開地圖、點沒有劇情的地點就玩；背景用地點的「小遊戲背景圖」（在「點背景說的話・地圖」的每個地點裡設定），沒放就用下面的圖。\n不要被發現：這個型態打開地圖、點沒有劇情的地點就玩；背景也用地點的「小遊戲背景圖」，沒放就用下面的圖。\n蒐集祈願：型態按鈕（或選單按鈕）選「蒐集祈願小遊戲」；可以換每個人的好感度、親密值（看「人物」裡每個人有哪些數值）。\n星星每個遊戲分開存，中途離開也算。型態代碼空白 = 這個遊戲不出現。畫面上的字在「遊戲裡所有的字」的主畫面 → 小遊戲。", grp: '主畫面', need: 'hub', title: '型態小遊戲', small: '賽跑、不要被發現、蒐集祈願', f: [
      [['hub', 'mini', 'run', 'form'], '賽跑：哪個型態玩', 'text', '型態代碼，例：dog；空白 = 沒有賽跑'],
      [['hub', 'mini', 'run', 'bg'], '賽跑：地點沒放背景圖時用的圖', 'img'],
      [['hub', 'mini', 'run', 'stat', 'kind'], '賽跑：換的數值種類', 'select', '', [['vars', '自訂數值'], ['aff', '好感度'], ['pair', '親密值']]],
      [['hub', 'mini', 'run', 'stat', 'id'], '賽跑：換的數值代碼', 'text', '例：close（將太郎親近值）；好感度填成員代碼 m1，親密值填 m1-m2'],
      [['hub', 'mini', 'run', 'cost'], '賽跑：換一次數值 +1 要幾顆星星', 'numx', '空白 = 30'],
      [['hub', 'mini', 'run', 'max'], '賽跑：數值最多換幾次', 'numx', '空白 = 3'],
      [['hub', 'mini', 'run', 'doneFlag'], '賽跑：數值全部換完時記下的旗標', 'text', '任務的「完成條件」可以用；空白 = 不記'],
      [['hub', 'mini', 'run', 'sceneSlots'], '賽跑：每輪幾個地點放小插曲', 'numx', '空白 = 不輪流（沒劇情的地點都能跑）；例：3 = 隨機 3 個地點放小插曲、其他地點跑，看完或跑完一次就重抽；小插曲在每個地點的「狗型態小插曲」放'],
      [['hub', 'mini', 'run', 'storyCard'], '賽跑：小插曲用置中方塊顯示', 'check', '不換背景、不用對話框；數值照樣加'],
      [['hub', 'mini', 'run', 'cgCost'], '賽跑：換一張 CG 要幾顆星星', 'numx', '空白 = 50'],
      [['hub', 'mini', 'run', 'cgs'], '賽跑：可以換的 CG（照順序換）', 'lines', '一行一個 CG 代碼（CG 圖鑑裡的代碼，例：photo1）；空白 = 還不能換，按了會說「現在還無法兌換喔」'],
      [['hub', 'mini', 'hide', 'form'], '不要被發現：哪個型態玩', 'text', '型態代碼，例：human；空白 = 沒有這個遊戲'],
      [['hub', 'mini', 'hide', 'bg'], '不要被發現：背景圖', 'img'],
      [['hub', 'mini', 'hide', 'npc'], '不要被發現：走在前面的人（去背 PNG）', 'img'],
      [['hub', 'mini', 'hide', 'npcTurn'], '不要被發現：那個人回頭時的照片（去背 PNG；空白 = 不換）', 'img'],
      [['hub', 'mini', 'hide', 'cgNoWin'], '不要被發現：拿到 CG 時不再跳「跟蹤成功」方塊（按 OK 直接回地圖）', 'check'],
      [['hub', 'mini', 'hide', 'onePlace'], '不要被發現：一次只出現在一個地點（玩完隨機換地方；按「再玩一次」不換）', 'check'],
      [['hub', 'mini', 'hide', 'cgs'], '不要被發現：跟蹤成功時依序拿到的 CG', 'lines', '一行一個 CG 代碼（CG 圖鑑裡的代碼，例：follow1）；成功一次拿一張，拿完就只顯示成功；空白 = 沒有'],
      [['hub', 'mini', 'helpMarks'], '小遊戲開始前的說明：★ 上粉紅色（說明字寫 💧 一律換成水滴圖）', 'check'],
      [['hub', 'mini', 'catch', 'form'], '蒐集祈願：用哪個型態的形象', 'text', '型態代碼，例：angel；空白 = 沒有這個遊戲'],
      [['hub', 'mini', 'catch', 'bg'], '蒐集祈願：背景圖', 'img'],
      [['hub', 'mini', 'catch', 'cost'], '蒐集祈願：換一次 +1 要幾顆星星', 'numx', '空白 = 20'],
      [['hub', 'mini', 'catch', 'max'], '蒐集祈願：每個人的每個值最多換幾次', 'numx', '空白 = 3'],
      [['hub', 'mini', 'catch', 'doneFlag'], '蒐集祈願：每個人的好感度、親密值全部換完時記下的旗標', 'text', '任務的「完成條件」可以用；空白 = 不記']]] },
    { id: 'notice', help: "作者疊甲：填好名字等資料後、「準備好遊玩了嗎？」之前出現的說明卡片。\n標題和內容都空白 = 不出現。", grp: '開頭・結尾', title: '作者疊甲・開場資料', small: '遊玩前的說明卡片、不問生日／照片', f: [
      [['intro', 'notice', 'title'], '標題', 'text', '例：遊玩前請先閱讀'],
      [['intro', 'skip'], '開場不問的資料', 'chips', '點了 = 跳過那一頁（不問生日的話，手機密碼是 0000）', [['birthday', '生日'], ['photo', '照片']]],
      [['intro', 'notice', 'text'], '內容', 'area', '換行會照樣顯示'],
      [['hub', 'preBg'], '填名字那幾步的背景圖（有主畫面型態的遊戲）', 'img', '沒放 = 看得到後面的手機畫面'],
      [['intro', 'notice', 'ok'], '確定按鈕的字', 'text', '沒填 = 確定']] },
    { id: 'opening', help: "開場（第一次玩的那段）：手機上顯示的時間、看成員照片幾秒算想起來、最後停幾秒。", grp: '開頭・結尾', need: 'story', title: '開場', small: '開場的時間、等待秒數', f: [
      [['intro', 'dayTime'], '開場時手機上的時間', 'hm'],
      [['intro', 'seeMs'], '看到成員照片幾秒才算想起來', 'sec'],
      [['intro', 'endWait'], '開場最後停幾秒', 'sec']] },
    { id: 'time', help: "遊戲從哪天到哪天、睡覺按鈕和確認視窗的字、早上鬧鐘的時間和文字。\n秒數欄位填秒（例：1.5）。", grp: '一天・日程', title: '日期・睡覺・鬧鐘', small: '開始結束、睡覺、鬧鐘', f: [
      [['game', 'startDate'], '遊戲第一天', 'iso'],
      [['game', 'endDate'], '遊戲最後一天', 'iso'],
      [['game', 'nightTime'], '星期日晚上手機的時間從幾點開始', 'hm'],
      [['game', 'sleepLabel'], '「睡覺」按鈕', 'text'],
      [['game', 'sleepTitle'], '睡覺確認的標題', 'text'],
      [['game', 'sleepText'], '睡覺確認的說明', 'area'],
      [['game', 'cancelLabel'], '「取消」按鈕', 'text'],
      [['game', 'alarm', 'time'], '鬧鐘時間', 'hm'],
      [['game', 'alarm', 'label'], '鬧鐘名稱', 'text'],
      [['game', 'alarm', 'snooze'], '「稍後提醒」按鈕', 'text'],
      [['game', 'alarm', 'stop'], '「滑動來停止」的字', 'text'],
      [['game', 'alarm', 'snoozeMs'], '稍後提醒：幾秒後再響', 'sec']] },
    { id: 'plan', help: "日程：每個活動（名稱、地點、背景、第幾次有劇情）、星期幾去哪裡、每週選幾天、在哪裡會遇到誰（遇到 = 好感 +1）。\n下面還有日程特別劇情和日期畫面的小字。", grp: '一天・日程', need: 'plan', title: '日程', small: '活動、星期幾去哪裡、每週幾次、會遇到誰', custom: 'plan' },
    { id: 'nums', help: "好感度、關係、覺醒的門檻和每次加幾分。\n下面會自動整理遊戲裡用到這些數字的地方，改之前可以先看會影響哪裡。", grp: '玩法・規則', title: '遊戲的數字', small: '門檻、加分', link: 'nums' },
    { id: 'endings', help: "每個結局：怎麼走到（條件）、播哪段劇情、後日談。\n還沒寫劇情的結局會標出來。", grp: '開頭・結尾', title: '結局', small: '怎麼走到、後日談、哪裡還沒寫', custom: 'endings' },
    { id: 'conds', help: "把常用的條件取名字（例：「和將太郎很熟」），之後在任何條件表單都能直接選。\n改這裡 = 用到它的地方一起改。", grp: '玩法・規則', title: '命名條件', small: '常用的條件取名字，到處都能選', custom: 'conds' },
    { id: 'tpl', help: "常見的解謎片段（例：撿到手機一步步解鎖）一鍵放進遊戲，放進來後每一步都能再改。", grp: '玩法・規則', title: '片段範本', small: '常見的解謎片段一鍵放進來', custom: 'tpl' },
    { id: 'countdown', help: "真實時間的倒數（例：30 分鐘逃出房間）：從什麼時候開始、多久、時間到進哪個結局、畫面上要不要顯示。", grp: '玩法・規則', title: '全域倒數', small: '真實時間倒數，時間到進結局', custom: 'countdown' },
    { id: 'rules', help: "規則 = 「當 A 發生，就做 B」：例如看完某則貼文就傳訊息、找到道具就打開某個 App。\n一條一條加，可以設只做一次。", grp: '玩法・規則', title: '規則', small: '當 A 發生就做 B', custom: 'rules' },
    { id: 'vars', help: "自己取名的數字（例：信任度、金錢），可以在選項的效果加減、在條件裡比較大小。", grp: '玩法・規則', title: '自訂數值', small: '自己取名的數字（例：信任度）', custom: 'vars' },
    { id: 'story', help: "劇情播放：打字速度、預設背景、哪些劇情先藏起來不播、「尚未更新」要顯示的字。", grp: '看起來・聽起來', need: 'story', title: '劇情播放', small: '打字速度、預設背景、隱藏的劇情、尚未更新', custom: 'story' },
    { id: 'uitext', help: "遊戲畫面上所有固定的字：按鈕、提示、空白時的字、日期星期、上午下午…（每個 App、劇情畫面、標題、日程、結局都在這裡）。\n每一格上面是遊戲原本的字；空白 = 用原本的。{n}、{name} 這種大括號會換成數字、名字，要留著。", grp: '看起來・聽起來', title: '遊戲裡所有的字', small: '按鈕、提示、淺色小字、日期星期（全部）', custom: 'uitext' },
    { id: 'music', help: "每個畫面的背景音樂、音效檔和音量。\n換檔請用 mp3；太大的檔案玩家第一次打開會載比較久。", grp: '看起來・聽起來', title: '音樂・音效', small: '換音樂檔、音量', custom: 'music' },
    { id: 'trial', help: "試玩版開放到哪一天；之後的日子玩家會看到「前方施工中」。\n關掉 = 全部開放。", grp: '一天・日程', title: '開放進度', small: '試玩版到哪一天', link: 'trial' },

    // 手機模擬器的「設定」App（遊戲裡設定 App 會出現的東西）
    { id: 'setapp', help: "遊戲裡「設定」App 會出現的東西：存檔、人物資訊、要顯示哪些區塊。", app: true, title: '設定 App', small: '存檔、人物資訊、顯示哪些區塊', custom: 'setapp' }
  ];
  function sec(id) { return SECTIONS.filter(function (s) { return s.id === id; })[0]; }

  /* ---------------- 欄位 ---------------- */
  var cur = null;   // { game, sec, fields: [{ p, t, v0 }], box }
  function mdISO(game, md) { var st = String((D(game).game || {}).startDate || '2025-09-01'), y0 = +st.slice(0, 4), m0 = +st.slice(5, 7); if (!md) return ''; var m = /^(\d{1,2})-(\d{1,2})$/.exec(md); if (!m) return ''; return ((+m[1] < m0 ? y0 + 1 : y0) + '-' + A.pad(+m[1]) + '-' + A.pad(+m[2])); }
  function hm24(v) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '')); return m ? A.pad(+m[1]) + ':' + m[2] : ''; }
  function media(game, path, kind) {
    var u = path ? A.imgUrl(game, String(path).split('?')[0]) : '';
    if (!path) return '<div class="gs-media empty">沒有</div>';
    if (kind === 'audio') return '<audio class="gs-audio" controls preload="none" src="' + esc(u) + '"></audio>';
    if (kind === 'video') return '<video class="gs-media" src="' + esc(u) + '" muted playsinline preload="metadata"></video>';
    return '<img class="gs-media" src="' + esc(u) + '" alt="">';
  }
  // 一個欄位的 HTML；值放在 data-gi（cur.fields 的第幾個）
  function sceneL(game) { var d = D(game), st = SS() && SS().state(game), ks = Object.keys(d.scenes || {}); if (st && st.scenes) Object.keys(st.scenes).forEach(function (k) { if (ks.indexOf(k) < 0) ks.push(k); }); return ks.map(function (k) { return [k, k]; }); }
  function kid(x) { return x && typeof x === 'object' ? String(x.id) : String(x); }
  function field(game, p, label, t, hint, opts) {
    var v = at(D(game), p), i = cur.fields.length;
    cur.fields.push({ p: p, t: t, v0: v, opts: opts, label: label, hint: hint || '' });
    var a = ' data-gi="' + i + '"', h = '';
    var sm = hint ? '<small>' + esc(hint) + '</small>' : '';
    if (t === 'checkoff') return '<label class="nt-num gs-row"><span>' + esc(label) + sm + '</span><input type="checkbox"' + a + (v === false ? ' checked' : '') + '></label>';   // 勾 = 存 false
    if (t === 'check' || t === 'uncheck' || t === 'checkon') return '<label class="nt-num gs-row"><span>' + esc(label) + sm + '</span><input type="checkbox"' + a + ((t === 'check' ? !!v : t === 'checkon' ? v !== false : !v) ? ' checked' : '') + '></label>';
    if (t === 'numx') return '<label class="nt-num gs-row"><span>' + esc(label) + sm + '</span><input type="number" inputmode="decimal" step="any" placeholder="原本"' + a + ' value="' + esc(v == null ? '' : v) + '"></label>';
    if (t === 'color') return '<div class="nt-num gs-row gs-color"><span>' + esc(label) + sm + '</span><span class="gs-colw"><input type="color" data-gs-col="' + i + '" value="' + esc(/^#[0-9a-f]{6}$/i.test(v || '') ? v : (opts && opts.def) || '#ffffff') + '"' + (v ? '' : ' class="unset"') + '>' +
      '<input type="hidden"' + a + ' value="' + esc(v || '') + '"><button type="button" class="gs-colx" data-gs="colx" data-i="' + i + '"' + (v ? '' : ' hidden') + '>原本</button></span></div>';
    if (t === 'font') return '<div class="nt-field gs-mfield"><span>' + esc(label) + '</span><div class="gs-mrow"><span class="gs-fontname" data-gi-m="' + i + '">' + esc(v ? String(v).split('/').pop() : '還沒有上傳') + '</span>' +
      '<button type="button" class="btn ghost small" data-gs="pick" data-i="' + i + '">上傳字型檔</button></div><input type="hidden"' + a + ' value="' + esc(v || '') + '">' + sm + '</div>';
    if (t === 'num') return '<label class="nt-num gs-row"><span>' + esc(label) + sm + '</span><input type="number" inputmode="decimal"' + a + ' value="' + esc(v == null ? '' : v) + '"></label>';
    if (t === 'sec') return '<label class="nt-num gs-row"><span>' + esc(label) + '（秒）' + sm + '</span><input type="number" inputmode="decimal" step="0.1"' + a + ' value="' + esc(v == null ? '' : Math.round(v / 100) / 10) + '"></label>';
    if (t === 'iso') return '<label class="nt-num gs-row gs-wide"><span>' + esc(label) + sm + '</span><input type="date"' + a + ' value="' + esc(v || '') + '"></label>';
    if (t === 'md') return '<label class="nt-num gs-row gs-wide"><span>' + esc(label) + sm + '</span><input type="date"' + a + ' value="' + esc(mdISO(game, v)) + '"></label>';
    if (t === 'hm') return '<label class="nt-num gs-row gs-wide"><span>' + esc(label) + sm + '</span><input type="time"' + a + ' value="' + esc(hm24(v)) + '"></label>';
    // ut／ua：遊戲裡的字（清空 = 回到原本的字；placeholder 顯示原本的字）
    if (t === 'ut' || t === 'ua') { var ph = esc((opts && opts.def) || ''); return '<label class="nt-field"><span>' + esc(label) + '</span>' + (t === 'ua' ? '<textarea rows="3" placeholder="' + ph + '"' + a + '>' + esc(v == null ? '' : v) + '</textarea>' : '<input placeholder="' + ph + '"' + a + ' value="' + esc(v == null ? '' : v) + '">') + sm + '</label>'; }
    if (t === 'lines') return '<label class="nt-field"><span>' + esc(label) + '</span><textarea rows="3"' + a + '>' + esc([].concat(v == null ? [] : v).join('\n')) + '</textarea>' + sm + '</label>';
    if (t === 'area') return '<label class="nt-field"><span>' + esc(label) + '</span><textarea rows="3"' + a + '>' + esc(v || '') + '</textarea>' + sm + '</label>';
    if (t === 'nums') return '<label class="nt-field"><span>' + esc(label) + '</span><input inputmode="numeric"' + a + ' value="' + esc([].concat(v || []).join(', ')) + '">' + sm + '</label>';
    if (t === 'select') return '<label class="nt-field"><span>' + esc(label) + '</span><select' + a + '>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v == null ? '' : v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' + sm + '</label>';
    if (t === 'chips') { var on = [].concat(v || []).map(kid), ol = opts.concat(on.filter(function (x) { return !opts.some(function (o) { return String(o[0]) === x; }); }).map(function (x) { return [x, x]; })); return '<div class="nt-field"><span>' + esc(label) + '</span><div class="gs-chips"' + a + '>' + ol.map(function (o) { return '<button type="button" data-gs="chip" data-v="' + esc(o[0]) + '" class="' + (on.indexOf(String(o[0])) >= 0 ? 'on' : '') + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>' + sm + '</div>'; }
    if (t === 'pass') {
      var bd = v === 'birthday';
      return '<div class="nt-field"><span>' + esc(label) + '</span><div class="gs-chips gs-pass"' + a + '><button type="button" data-gs="pass" data-v="birthday" class="' + (bd ? 'on' : '') + '">玩家生日</button><button type="button" data-gs="pass" data-v="code" class="' + (bd ? '' : 'on') + '">自己設定</button></div>' +
        '<input inputmode="numeric" class="gs-passcode" placeholder="例如 0904" value="' + esc(bd ? '' : v || '') + '"' + (bd ? ' hidden' : '') + '>' + sm + '</div>';
    }
    if (t === 'img' || t === 'video' || t === 'audio') {
      return '<div class="nt-field gs-mfield"><span>' + esc(label) + '</span><div class="gs-mrow" data-gi-m="' + i + '">' + media(game, v, t) +
        '<button type="button" class="btn ghost small" data-gs="pick" data-i="' + i + '">換' + (t === 'audio' ? '音樂檔' : t === 'video' ? '影片' : '圖片') + '</button></div><input type="hidden"' + a + ' value="' + esc(v || '') + '">' + sm + '</div>';
    }
    if (t === 'dict') {
      var keys = Object.keys(opts.names || {}).concat(Object.keys(v || {}).filter(function (k) { return !(opts.names || {})[k] && typeof v[k] === 'string'; }));
      cur.fields.pop();
      return keys.filter(function (k) { return !v || v[k] == null || typeof v[k] === 'string'; }).map(function (k) { return field(game, p.concat(k), (opts.names || {})[k] || k, 'text', opts.def && opts.def[k] ? '預設：' + opts.def[k] : ''); }).join('');
    }
    return '<label class="nt-field"><span>' + esc(label) + '</span><input' + a + ' value="' + esc(v == null ? '' : v) + '">' + sm + '</label>';
  }
  function readField(box, i) {
    var f = cur.fields[i], el = box.querySelector('[data-gi="' + i + '"]'); if (!el) return f.v0;
    var t = f.t, v0 = f.v0;
    if (t === 'check') return el.checked ? true : (v0 == null ? undefined : false);
    if (t === 'uncheck') return !el.checked;
    if (t === 'checkoff') return el.checked ? false : (v0 === undefined ? undefined : true);
    if (t === 'checkon') return el.checked ? (v0 === undefined ? undefined : true) : false;
    if (t === 'num') return el.value.trim() === '' ? v0 : +el.value;
    if (t === 'numx') return el.value.trim() === '' ? (v0 == null ? undefined : '') : +el.value;
    if (t === 'color' || t === 'font') return el.value === '' ? (v0 == null ? undefined : '') : el.value;
    if (t === 'sec') return el.value.trim() === '' ? v0 : Math.round(+el.value * 1000);
    if (t === 'md') return el.value ? el.value.slice(5) : v0;
    if (t === 'iso') return el.value || v0;
    if (t === 'hm') { if (!el.value) return v0; var m = /^(\d{2}):(\d{2})$/.exec(el.value); var nv = (/^\d:/.test(String(v0 || '')) ? String(+m[1]) : m[1]) + ':' + m[2]; return hm24(v0) === el.value ? v0 : nv; }
    if (t === 'nums') { var a = el.value.split(/[,，、\s]+/).filter(Boolean).map(Number).filter(function (x) { return !isNaN(x); }); return a; }
    if (t === 'chips') { var on = [].map.call(el.querySelectorAll('.on'), function (b) { return b.dataset.v; }); var o0 = [].concat(v0 || []).map(kid); if (same(on.slice().sort(), o0.slice().sort())) return v0; return on.map(function (x) { var old = [].concat(v0 || []).filter(function (y) { return y && typeof y === 'object' && kid(y) === x; })[0]; return old || (f.opts.num ? +x : x); }); }   // 原本是 { id, if… } 的保留整個物件
    if (t === 'lines') { var ls = el.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); if (same(ls, [].concat(v0 == null ? [] : v0).map(String))) return v0; return !ls.length ? (v0 == null ? undefined : '') : ls.length === 1 && !Array.isArray(v0) ? ls[0] : ls; }
    if (t === 'pass') { var bd = el.querySelector('.on').dataset.v === 'birthday'; return bd ? 'birthday' : (box.querySelector('[data-gi="' + i + '"] + .gs-passcode') || {}).value || v0; }
    if (t === 'img' || t === 'video' || t === 'audio') return el.value || v0;
    if (t === 'ut' || t === 'ua') { var su = el.value; return su === '' ? (v0 == null ? undefined : null) : su; }
    var s = el.value; return (v0 == null && s === '') ? undefined : s;
  }
  function edits(box) {
    var out = [];
    cur.fields.forEach(function (f, i) {
      var v = readField(box, i);
      if (v === undefined || same(v, f.v0)) return;
      if (f.t === 'pass' && !/^(birthday|\d+)$/.test(String(v))) { throw new Error('解鎖密碼只能是數字'); }
      out.push({ path: f.p, value: v });
    });
    // 上一層還不存在（例：第一次設 game.features.story）：合併成「整個上一層」一次寫進去
    var d = D(cur.game), merged = [], byKey = {};
    out.forEach(function (e) {
      var i = 1; while (i < e.path.length && at(d, e.path.slice(0, i)) !== undefined) i++;
      if (i >= e.path.length) { merged.push(e); return; }
      var top = e.path.slice(0, i), k = JSON.stringify(top);
      var rest = e.path.slice(i);
      if (!byKey[k]) { byKey[k] = { path: top, value: typeof rest[0] === 'number' ? [] : {} }; merged.push(byKey[k]); }
      var o = byKey[k].value;
      rest.slice(0, -1).forEach(function (x, j) { o = o[x] = o[x] || (typeof rest[j + 1] === 'number' ? [] : {}); });
      o[rest[rest.length - 1]] = e.value;
    });
    // 清單最後面新增一個（例：新的型態、任務）：改成「加在最後」
    return merged.map(function (e) {
      var last = e.path[e.path.length - 1], par = at(d, e.path.slice(0, -1));
      return typeof last === 'number' && Array.isArray(par) && last === par.length ? { path: e.path.slice(0, -1), push: e.value } : e;
    });
  }

  /* ---------------- 各區的表單 ---------------- */
  /* ---------------- 規則的「當」（遊戲的 js/rules.js） ---------------- */
  var WHEN_FLAGS = [   // [旗標開頭, 說明, 資料路徑, 名字欄位]
    ['web_', '打開瀏覽器的網頁', ['browser', 'pages'], 'title'], ['map_', '在地圖點開地點', ['map', 'pins'], 'name'], ['mapgo_', '在地圖「去」了某個地點', ['map', 'pins'], 'name'], ['music_', '播了一首歌', ['music', 'tracks'], 'title'], ['playlist_', '打開音樂的播放清單', ['music', 'playlists'], 'name'],
    ['shopitem_', '看了購物的商品', ['shop', 'items'], 'name'], ['buy_', '買了商品', ['shop', 'items'], 'name'], ['order_', '看了訂單', ['shop', 'orders'], 'id'],
    ['sms_', '打開簡訊的對話', ['sms', 'threads'], 'name'], ['smsc_', '回了簡訊', ['sms', 'threads'], 'name'], ['contact_', '打開電話的聯絡人', ['phone', 'contacts'], 'name'], ['tel_', '打電話給聯絡人（打通）', ['phone', 'contacts'], 'name'],
    ['note_', '打開備忘錄', ['notes', 'notes'], 'title'], ['forum_', '打開論壇文章', ['forum', 'posts'], 'title'],
    ['item_', '拿到道具', ['items', 'list'], 'name'], ['itemview_', '在道具 App 打開道具', ['items', 'list'], 'name']];
  function puzzlesOf(game) {
    var out = [], seen = {};
    var walk = function (o, where) {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) { o.forEach(function (x) { walk(x, where); }); return; }
      if (o.puzzle && o.puzzle.id && !seen[o.puzzle.id]) { seen[o.puzzle.id] = 1; out.push([o.puzzle.id, (o.puzzle.q || o.puzzle.title || o.name || o.title || o.label || '謎題') + '（' + where + '）']); }
      Object.keys(o).forEach(function (k) { if (k !== 'puzzle') walk(o[k], where); });
    };
    var d = D(game); Object.keys(d).forEach(function (k) { walk(d[k], { home: '主畫面', phone: '電話', sms: '簡訊', map: '地圖', music: '音樂', browser: '瀏覽器', shop: '購物', items: '道具' }[k] || k); });
    var st = SS() && SS().state(game);
    if (st && st.scenes) Object.keys(st.scenes).forEach(function (k) { var f = st.files[st.scenes[k]]; walk(f && f.parts && f.parts.scenes && f.parts.scenes[k], '劇情「' + SS().kk.sceneTitle(game, k) + '」'); });
    return out;
  }
  function flagItems(game, wf) { var l = at(D(game), wf[2]) || []; return l.filter(function (x) { return x && x.id; }).map(function (x) { return [x.id, x[wf[3]] || x.name || x.number || x.id]; }); }
  function whenSummary(game, w) {
    w = w || {};
    var apps = ((D(game).home || {}).icons || []), an = function (id) { var a = apps.filter(function (x) { return x.id === id; })[0]; return a ? a.label || id : id; };
    if (w.app) return '打開「' + an(w.app) + '」';
    if (w.stay) { var m = /^#\/([^/]+)$/.exec(w.stay); return '在' + (m ? '「' + an(m[1]) + '」' : '畫面 ' + w.stay) + '停留 ' + (+w.sec || 0) + ' 秒'; }
    if (w.cond) return '條件成立的時候';
    var f = String(w.flag || ''); if (!f) return '（還沒設定）';
    var pm = /^puzzle_(.+?)(_fail)?$/.exec(f);
    if (pm) { var pz = puzzlesOf(game).filter(function (x) { return x[0] === pm[1]; })[0]; return (pm[2] ? '放棄／沒解開' : '解開') + '謎題「' + (pz ? pz[1] : pm[1]) + '」'; }
    if (/^scene_/.test(f)) return '看完劇情「' + SS().kk.sceneTitle(game, f.slice(6)) + '」';
    if (/^clue_/.test(f)) return '找到線索「' + SS().kk.clueName(game, f.slice(5)) + '」';
    if (f === 'timer_up') return '全域倒數時間到';
    if (/^kkseen_/.test(f)) { var kl = (((SS().state(game) || {}).data || {}).site || {}).kakao || {}, lv = (kl.live || []).filter(function (x) { return x && 'kkseen_' + x.id === f; })[0]; return '收回前看到 KakaoTalk 訊息「' + (lv ? String(lv.text || '照片').slice(0, 14) : f.slice(7)) + '」'; }
    var vm = /^view_(ca\d+)_(.+)$/.exec(f);
    if (vm) { var ca = (D(game).customApps || []).filter(function (x) { return x && x.id === vm[1]; })[0], ce = ca && (ca.list || []).filter(function (x) { return x && String(x.id) === vm[2]; })[0]; return '在「' + (ca ? ca.name || ca.id : '自訂 App') + '」打開「' + (ce ? ce.title || ce.id : vm[2]) + '」'; }
    for (var i = 0; i < WHEN_FLAGS.length; i++) { var wf = WHEN_FLAGS[i]; if (f.indexOf(wf[0]) === 0) { var id = f.slice(wf[0].length), it = flagItems(game, wf).filter(function (x) { return String(x[0]) === id; })[0]; return wf[1] + '「' + (it ? it[1] : id) + '」'; } }
    return '有了記號「' + f + '」';
  }
  // 選「當」：回傳 { when, if? }（if 只有「條件成立」會一起設）或 null
  function whenEdit(game, r) {
    var apps = ((D(game).home || {}).icons || []).map(function (a) { return [a.id, a.label || a.id]; });
    var pick = function (title, opts) { return opts.length ? A.ask(title, [{ key: 'v', label: title, type: 'select', value: opts[0][0], options: opts }], '好').then(function (v) { return v ? v.v : null; }) : (A.toast('還沒有可以選的'), Promise.resolve(null)); };
    var withFlag = function (f) { return f ? { when: { flag: f } } : null; };
    return A.menu('什麼時候', [{ head: '玩家做了什麼' },
      { label: '打開某個 App', value: 'app' }, { label: '在某個畫面停留幾秒', value: 'stay' }, { label: '看了／去了某個東西', value: 'item' },
      { label: '解開謎題', value: 'pz' }, { label: '放棄或沒解開謎題', value: 'pzf' }, { label: '看完一段劇情', value: 'scene' }, { label: '找到覺醒線索', value: 'clue' },
      { head: '其他' }, { label: '條件成立的時候', value: 'cond' }, { label: '有了某個記號（進階）', value: 'flag' }]).then(function (k) {
      if (!k) return null;
      if (k === 'app') return pick('打開哪個 App', apps).then(function (id) { return id ? { when: { app: id } } : null; });
      if (k === 'stay') return A.ask('在某個畫面停留幾秒', [{ key: 'a', label: '哪個 App', type: 'select', value: '', options: [['', '（用下面的網址）']].concat(apps) }, { key: 'h', label: '或是畫面網址（開頭一樣就算，進階）', value: '', placeholder: '#/browser/p/w1' }, { key: 's', label: '停留幾秒', type: 'number', value: '10' }], '好').then(function (v) {
        if (!v) return null; var h = String(v.h || '').trim() || (v.a ? '#/' + v.a : ''); return h ? { when: { stay: h, sec: +v.s || 5 } } : null; });
      if (k === 'item') return A.menu('看了／去了什麼', WHEN_FLAGS.map(function (wf, i) { var n = flagItems(game, wf).length; return { label: wf[1], hint: n ? n + ' 個' : '還沒有', value: String(i) }; })).then(function (i) {
        if (i == null) return null; var wf = WHEN_FLAGS[+i]; return pick(wf[1], flagItems(game, wf)).then(function (id) { return withFlag(id && wf[0] + id); }); });
      if (k === 'pz' || k === 'pzf') return pick('哪個謎題', puzzlesOf(game)).then(function (id) { return withFlag(id && 'puzzle_' + id + (k === 'pzf' ? '_fail' : '')); });
      if (k === 'scene') return pick('哪段劇情', SS().kk.sceneOpts(game)).then(function (id) { return withFlag(id && 'scene_' + id); });
      if (k === 'clue') return pick('哪個線索', SS().kk.allClues(game).map(function (c) { return [c, SS().kk.clueName(game, c)]; })).then(function (id) { return withFlag(id && 'clue_' + id); });
      if (k === 'cond') return Promise.resolve(SS().kk.condEdit(game, r && r['if'])).then(function (nc) { return nc ? { when: { cond: true }, 'if': nc } : null; });
      return A.ask('有了某個記號', [{ key: 'f', label: '記號', value: (r && r.when && r.when.flag) || '' }], '好').then(function (v) { return withFlag(v && String(v.f || '').trim()); });
    });
  }
  /* ---------------- 片段範本：一次加好幾個 App 的內容＋規則 ---------------- */
  var TPLS = [
    { id: 'stranger', title: '陌生號碼的簡訊', small: '未知號碼傳簡訊 → 玩家回覆 → 拿到提示 → 解開網頁的密碼 → 破關', apps: ['sms', 'browser'],
      make: function (u, d) {
        var page = 'w_' + u, th = 's_' + u, pz = 'pz_' + u, done = 'done_' + u;
        return {
          sms: [{ id: th, name: '未知號碼', number: '0987-654-321', messages: [{ who: 'them', text: '你終於開手機了。' }, { who: 'them', text: '想知道那天發生什麼事，就去看[這個網頁](#/browser/p/' + page + ')。' }],
            choices: [{ text: '你是誰？', replies: [{ text: '密碼是那天的日期，四個數字。', wait: 2 }] }] }],
          browser: [{ id: page, title: '加密的日記', site: '私人網誌', text: '# 9/21\n那天我們約在河邊。\n之後的事，我不敢寫下來。', puzzle: { id: pz, type: 'code', answer: '0921', q: '這一頁鎖住了，輸入密碼' } }],
          rules: [{ name: '解開日記 → 未知號碼再傳一句、破關', when: { flag: 'puzzle_' + pz }, delay: 2, 'do': { flag: done, sms: [{ thread: th, text: '你看到了吧。' }] } }],
          done: done, summary: '簡訊「未知號碼」、網頁「加密的日記」（密碼 0921）、規則'
        };
      } },
    { id: 'found', title: '撿到別人的手機：一步一步解鎖', small: '聯絡人備註有提示 → 解開訊息 App 的鎖 → 簡訊提到網站 → 瀏覽器出現 → 看到網頁就破關', apps: ['phone', 'sms'],
      make: function (u, d) {
        var th = 's_' + u, page = 'w_' + u, done = 'done_' + u;
        return {
          contacts: [{ id: 'c_' + u, name: '媽媽', number: '0912-000-111', note: '生日 3/14（訊息的密碼？）' }],
          lockApp: { app: 'sms', puzzle: { id: 'pz_' + u, type: 'code', answer: '0314', q: '訊息 App 鎖住了，輸入密碼' } },
          sms: [{ id: th, name: '學長', number: '0955-123-456', messages: [{ who: 'them', text: '東西我放在網站上了，搜尋「星光社」就找得到。' }] }],
          browser: [{ id: page, title: '星光社的公告', site: '星光社', keywords: ['星光社', '星光'], text: '# 最後的公告\n如果你看到這篇，代表手機已經在別人手上了。' }],
          rules: [{ name: '看了學長的簡訊 → 瀏覽器出現', when: { flag: 'sms_' + th }, 'do': { showApp: ['browser'], notify: [{ title: '瀏覽器', text: '有新的 App 可以用了', go: '#/browser' }] } },
            { name: '看到星光社的公告 → 破關', when: { flag: 'web_' + page }, 'do': { flag: done } }],
          hideBrowser: true, done: done, summary: '聯絡人「媽媽」、訊息 App 的密碼鎖（0314）、簡訊「學長」、網頁「星光社的公告」、兩條規則'
        };
      } },
    { id: 'escape', title: '30 分鐘逃出房間（限時）', small: '開始就倒數 30 分鐘 → 簡訊給提示 → 解開網頁密碼拿到鑰匙（道具）→ 拿到就破關；時間到進結局', apps: ['sms', 'browser', 'items'],
      make: function (u, d) {
        var th = 's_' + u, page = 'w_' + u, key = 'key_' + u, done = 'done_' + u, ends = Object.keys(d.endings || {});
        return {
          sms: [{ id: th, name: '未知號碼', number: '0900-000-000', messages: [{ who: 'them', text: '你醒了？天亮之前離開那個房間。' }, { who: 'them', text: '門的密碼他告訴過你：他的生日，四個數字。' },
            { who: 'them', text: '鑰匙在[這裡](#/browser/p/' + page + ')。' }] }],
          browser: [{ id: page, title: '房間的照片', site: '雲端相簿', text: '# 書桌\n抽屜上了密碼鎖，裡面好像有一把鑰匙。', puzzle: { id: 'pz_' + u, type: 'code', answer: '0412', q: '抽屜的密碼鎖', effects: { give: [key] } } }],
          items: [{ id: key, name: '生鏽的鑰匙', text: '打得開房間的門。' }],
          rules: [{ name: '拿到鑰匙 → 停止倒數、破關', when: { flag: 'item_' + key }, delay: 1, 'do': { timer: 'stop', flag: done, sms: [{ thread: th, text: '很好，快走。' }] } }],
          countdown: { seconds: 1800, auto: true, label: '離天亮還有', ending: ends.length > 1 ? ends[ends.length - 1] : '', effects: { notify: [{ title: '時間到了', text: '天亮了。' }] } },
          done: done, summary: '全域倒數 30 分鐘、簡訊「未知號碼」、網頁「房間的照片」（密碼 0412，解開拿到鑰匙）、道具「生鏽的鑰匙」、規則'
        };
      } }
  ];
  // 範本 → 草稿的修改
  function tplEdits(game, t) {
    var d = D(game), u = Date.now().toString(36).slice(-4), m = t.make(u, d), ed = [];
    var addList = function (top, key, items) {
      if (!items || !items.length) return;
      var o = d[top];
      if (!o) { var v = {}; v[key] = items; ed.push({ path: [top], value: v, pretty: true }); }
      else if (!o[key]) ed.push({ path: [top, key], value: items, pretty: true });
      else ed.push({ path: [top, key], value: o[key].concat(items), pretty: true });
    };
    addList('sms', 'threads', m.sms); addList('browser', 'pages', m.browser); addList('phone', 'contacts', m.contacts); addList('items', 'list', m.items);
    if (m.countdown && !d.countdown) ed.push({ path: ['countdown'], value: m.countdown, pretty: true });
    var rl = (d.rules || []).slice(), n = 1; rl.forEach(function (x) { var mm = /^r(\d+)$/.exec(x.id || ''); if (mm && +mm[1] >= n) n = +mm[1] + 1; });
    (m.rules || []).forEach(function (r) { rl.push(Object.assign({ id: 'r' + (n++) }, r)); });
    if (m.rules) ed.push({ path: ['rules'], value: rl, pretty: true });
    // 主畫面：用到的 App 打開；要鎖的 App 加謎題；之後才出現的先藏
    var icons = A.clone((d.home || {}).icons || []), ch = false;
    icons.forEach(function (ic) {
      if (t.apps.indexOf(ic.id) >= 0 && ic.hidden) { delete ic.hidden; ch = true; }
      if (m.lockApp && ic.id === m.lockApp.app) { ic.puzzle = m.lockApp.puzzle; delete ic.hidden; ch = true; }
      if (m.hideBrowser && ic.id === 'browser' && !ic.hidden) { ic.hidden = true; ch = true; }
    });
    if (ch) ed.push({ path: ['home', 'icons'], value: icons, pretty: true });
    // 還沒有破關條件：就用這個範本的
    var G = d.game || {}, ends = Object.keys(d.endings || {});
    if (!(G.finish && G.finish['if']) && m.done) ed.push({ path: ['game', 'finish'], value: { 'if': { flag: m.done }, ending: (G.finish && G.finish.ending) || ends[0] || '' } });
    return { edits: ed, summary: m.summary, finish: !(G.finish && G.finish['if']) };
  }
  function box(title, inner, sub) { return '<div class="nt-box">' + (title ? '<div class="nt-st-h">' + esc(title) + (sub ? '<small class="gs-sub">' + esc(sub) + '</small>' : '') + '</div>' : '') + inner + '</div>'; }
  // 遊戲裡所有的字（js/uitext.js：node tools/uitext.js 從遊戲程式整理出來）
  var UI_GROUPS = [['hub.text', '主畫面（任務、人物、存檔、設定、祈願…）'], ['phoneText', '手機共用（星期、上午下午、通知、登入…）'], ['lock', '鎖定畫面'], ['title', '標題畫面'], ['intro', '第一次玩（填資料）'], ['storyText', '劇情畫面（紀錄、存檔、拿手機查…）'],
    ['plan', '日程'], ['game.alarm', '鬧鐘'], ['game.trialText', '試玩版結束'], ['game.settingsText', '設定 App'], ['game', '睡覺'], ['endingText', '結局'],
    ['kakao', 'KakaoTalk（含通話）'], ['instagram', 'Instagram'], ['x', 'X'], ['photos', '相簿'], ['notes', '備忘錄'], ['phone', '電話'], ['sms', '訊息'], ['map', '地圖'], ['music', '音樂'],
    ['browser', '瀏覽器'], ['shop', '購物'], ['items', '道具'], ['forum', '論壇'], ['custom', '自訂 App']];
  function uiGroup(p) { var k = p.join('.'); for (var i = 0; i < UI_GROUPS.length; i++) if (k === UI_GROUPS[i][0] || k.indexOf(UI_GROUPS[i][0] + '.') === 0) return i; return -1; }
  var CUSTOM = {
    uitext: function (game) {
      var L = window.SORT_UITEXT || [], by = {};
      L.forEach(function (e) { var g = uiGroup(e[0]); if (g === 0 && !feat(game, 'hub')) return; (by[g] = by[g] || []).push(e); });   // 主畫面的字：有主畫面型態的遊戲才列
      return '<p class="gs-note">每一格上面灰色的是遊戲原本的字。改了就用你寫的；清空 = 回到原本的字。</p>' + Object.keys(by).sort(function (a, b) { return a - b; }).map(function (g) {
        var name = g >= 0 ? UI_GROUPS[g][1] : '其他';
        return '<details class="nt-card gs-card"><summary><b>' + esc(name) + '</b><small>' + by[g].length + ' 個</small></summary>' + by[g].map(function (e) {
          var d = String(e[1]), lab = d === '' ? '（原本是空白）' : '「' + (d.length > 40 ? d.slice(0, 40) + '…' : d) + '」';
          return field(game, e[0], lab, /\n/.test(d) || d.length > 34 ? 'ua' : 'ut', '', { def: d });
        }).join('') + '</details>';
      }).join('');
    },
    cast: function (game) {
      return (D(game).cast || []).map(function (c, i) {
        var p = ['cast', i];
        return '<details class="nt-card gs-card"><summary><img class="gs-av" src="' + esc(A.imgUrl(game, c.avatar || 'images/default_avatar.png')) + '" alt=""><b>' + esc((c.emoji || '') + ' ' + (c.short || c.name)) + '</b><small>' + esc(c.name || '') + '</small></summary>' +
          field(game, p.concat('name'), '全名', 'text') + field(game, p.concat('short'), '簡稱（畫面上用的名字）', 'text') + field(game, p.concat('emoji'), 'emoji', 'text') +
          field(game, p.concat('birthday'), '生日', 'md') + field(game, p.concat('avatar'), '頭貼', 'img') + field(game, p.concat('portrait'), '立繪（人物資訊、劇情用）', 'img') +
          field(game, p.concat('activities'), '常去的日程（出現地點）', 'chips', '', actL(game)) + '</details>';
      }).join('');
    },
    introVideos: function (game) {
      var iv = D(game).introVideos || {};
      return box('', field(game, ['introVideo', 'captionAt'], '介紹文字在影片第幾秒出現', 'sec')) +
        castL(game).filter(function (c) { return iv[c[0]]; }).map(function (c) {
          var p = ['introVideos', c[0]];
          return '<details class="nt-card gs-card"><summary><b>' + esc(c[1]) + '</b></summary>' + field(game, p.concat('video'), '介紹影片', 'video') + field(game, p.concat('clean'), '沒有字的版本（重看用）', 'video') + field(game, p.concat('caption'), '介紹文字', 'area') + '</details>';
        }).join('');
    },
    home: function (game) {
      var icons = (D(game).home || {}).icons || [];
      return box('', field(game, ['home', 'wallpaper'], '桌布', 'img')) +
        box('App 圖示', icons.map(function (ic, i) {
          return '<div class="gs-item"><div class="gs-item-h"><b>' + esc(ic.label || ic.id) + '</b>' +
            (i > 0 ? '<button type="button" class="nt-x" data-gs="iconup" data-i="' + i + '" aria-label="往前">↑</button>' : '') + '</div>' +
            field(game, ['home', 'icons', i, 'label'], '名字', 'text') + field(game, ['home', 'icons', i, 'icon'], '圖示', 'img') + '</div>';
        }).join(''));
    },
    kakao: function (game) {
      var K = D(game).kakao || {};
      var room = function (r, i, kind) {
        var p = ['kakao', kind, i];
        return '<details class="nt-card gs-card"><summary><b>' + esc(r.name || r.id) + '</b><small>' + (kind === 'groups' ? '群組' : '好友') + '</small></summary>' +
          field(game, p.concat('name'), '名字', 'text') + (kind === 'friends' ? field(game, p.concat('status'), '狀態訊息', 'text') : '') +
          field(game, p.concat('avatar'), '頭貼（沒有 = 用成員頭貼）', 'img') + '</details>';
      };
      return '<div class="nt-st-h">好友、群組</div>' + (K.friends || []).map(function (r, i) { return room(r, i, 'friends'); }).join('') + (K.groups || []).map(function (r, i) { return room(r, i, 'groups'); }).join('') +
        box('通話', field(game, ['kakao', 'noAnswerMs'], '打給成員：響幾秒沒接就算未接', 'sec')) +
        box('聊天室傳照片', field(game, ['kakao', 'chatPhotos'], '聊天室輸入框旁邊有「傳照片」鍵（從相簿選照片傳給成員）', 'check')) +
        box('分享照片給成員時的回覆', castL(game).concat([['other', '其他人']]).map(function (c) { return field(game, ['kakao', 'shareReplies', c[0]], c[1], 'text'); }).join('')) +
        '<details class="nt-card gs-card"><summary><b>介面文字</b><small>按鈕、提示、標籤</small></summary>' + field(game, ['kakao', 'text'], '', 'dict', '', { names: KK_T }) + '</details>';
    },
    ig: function (game) {
      var ig = D(game).instagram || {}, accs = [ig].concat(ig.otherAccounts || [], ig.searchOnlyAccounts || []).filter(function (a) { return a && a.username; }).map(function (a) { return [a.username, a.name ? a.name + '（@' + a.username + '）' : '@' + a.username]; });
      var def0 = ig.defaultAccount || ig.username, pwF = [[['instagram'], ig]].concat((ig.otherAccounts || []).map(function (a, i) { return [['instagram', 'otherAccounts', i], a]; }))
        .filter(function (x) { return x[1] && x[1].username && x[1].username !== def0; })
        .map(function (x) { return field(game, x[0].concat('password'), (x[1].name ? x[1].name + '（@' + x[1].username + '）' : '@' + x[1].username), 'text'); }).join('');
      return box('摯友', field(game, ['instagram', 'closeFriendsList'], '摯友名單', 'chips', '在玩家帳號的「摯友」裡', accs)) +
        box('登入其他帳號（密碼）', '<p class="gs-note">和 SOSHO 一樣：寫了密碼的帳號，玩家在切換帳號的清單按「新增帳號」，輸入帳號＋密碼就能登入（登入後記號 login_帳號）。全部空著 = 沒有「新增帳號」。</p>' + pwF +
          field(game, ['instagram', 'addAccountLabel'], '「新增帳號」', 'text') + field(game, ['instagram', 'login', 'errorText'], '帳密錯誤時的提示', 'text')) +
        box('玩家帳號的數字', field(game, ['instagram', 'followersCount'], '粉絲數', 'num') + field(game, ['instagram', 'followingCount'], '追蹤中', 'num')) +
        '<details class="nt-card gs-card"><summary><b>介面文字</b><small>按鈕、標籤、提示</small></summary>' +
        field(game, ['instagram', 'postsLabel'], '「貼文」', 'text') + field(game, ['instagram', 'followersLabel'], '「位粉絲」', 'text') + field(game, ['instagram', 'followingLabel'], '「追蹤中」', 'text') +
        field(game, ['instagram', 'editProfileLabel'], '「編輯個人檔案」', 'text') + field(game, ['instagram', 'shareProfileLabel'], '「分享個人檔案」', 'text') + field(game, ['instagram', 'postTitle'], '貼文頁標題', 'text') +
        field(game, ['instagram', 'likedBySuffix'], '「說讚」', 'text') + field(game, ['instagram', 'storyMessagePlaceholder'], '限動訊息輸入框', 'text') + field(game, ['instagram', 'followLabel'], '「追蹤」按鈕', 'text') + field(game, ['instagram', 'followingButtonLabel'], '「追蹤中」按鈕', 'text') +
        field(game, ['instagram', 'settings', 'title'], '設定頁（右上角三條線）的標題', 'text') +
        ((at(D(game), ['instagram', 'settings', 'sections']) || []).map(function (sc, si) { return field(game, ['instagram', 'settings', 'sections', si, 'title'], '設定頁的分類「' + (sc.title || '') + '」', 'text') +
          (sc.items || []).map(function (it, ii) { return field(game, ['instagram', 'settings', 'sections', si, 'items', ii, 'label'], '設定頁的一行「' + (it.label || '') + '」', 'text') +
            (/^(saved|archive|star|lock)$/.test(it.icon || '') ? '' : field(game, ['instagram', 'settings', 'sections', si, 'items', ii, 'link'], '「' + (it.label || '') + '」點了打開哪裡（例：#/browser/p/w1；空白 = 只是一行字）', 'text')); }).join(''); }).join('')) +
        field(game, ['instagram', 'text'], '', 'dict', '', { names: IG_T }) + '</details>';
    },
    xacc: function (game) {
      var X0 = D(game).x || {}, alts = {};
      (X0.accounts || []).forEach(function (a) { if (a && a.handle && a.handle !== X0.me) alts[a.handle] = (a.name ? a.name + '（@' + a.handle + '）' : '@' + a.handle); });
      return box('登入其他帳號（密碼）', '<p class="gs-note">寫了密碼的帳號，玩家可以在自己的個人頁按「切換帳號」→「登入其他帳號」登入（登入後記號 login_帳號；用那個帳號發的貼文算那個帳號的）。空著 = 不能登入。</p>' +
        field(game, ['x', 'altLogins'], '', 'dict', '', { names: alts }) + '<details><summary>忘記密碼的提示（選填）</summary>' + field(game, ['x', 'altHints'], '', 'dict', '', { names: alts }) + '</details>');
    },
    hubmap: function (game) {
      var d = D(game), M = ((d.hub || {}).map || {}).places || {};
      var scenes = sceneL(game);
      var h = box('右上按鈕', field(game, ['hub', 'titleBtn'], '加「標題」按鈕（回標題頁，按「繼續」回主畫面）', 'check')) + box('點背景說的話', field(game, ['hub', 'talkName'], '說話的人（小字）', 'text', '空白 = 不顯示名字') +
        field(game, ['hub', 'talk'], '要說的話', 'area', '一行一句，隨機出現'));
      h += box('地圖', field(game, ['hub', 'map', 'image'], '地圖圖', 'img', '沒放 = 用簡單的色塊地圖') +
        field(game, ['hub', 'map', 'empty'], '沒有劇情時的一句（全部地點）', 'text', '空白 = 這裡沒有人。') +
        field(game, ['hub', 'map', 'sheetBelow'], '地點說明框放在地圖下面（不擋到地點，地圖會變矮）', 'check') +
        field(game, ['hub', 'map', 'sheetH'], '說明框最小高度（px）', 'num', '說明框放下面時用：設成最高那格的高度，地圖就不會忽大忽小') +
        field(game, ['hub', 'map', 'pick'], '還沒點地點時框裡的字', 'text', '說明框放下面時用，例：點地圖上的地點看看。') +
        field(game, ['hub', 'map', 'shopBtn'], '還沒點地點時框裡的兌換按鈕（按鈕上的字）', 'text', '說明框放下面時用，例：兌換小舖；只有能兌換的型態（狗型態賽跑）會出現；空白 = 沒有'));
      return h + [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) {
        var k = 'p' + n, p = ['hub', 'map', 'places', k], x = M[k] || {};
        return '<details class="nt-card gs-card"><summary><b>地點 ' + n + '</b><small>' + esc(x.name || '還沒設定') + '</small></summary>' +
          field(game, p.concat('name'), '地點名稱', 'text', '空白 = 不出現') +
          field(game, p.concat('x'), '從左邊幾 %', 'numx', '0～100') +
          field(game, p.concat('y'), '從上面幾 %', 'numx', '0～100') +
          field(game, p.concat('text'), '一句描述', 'text') +
          field(game, p.concat('scenes'), '這裡的劇情', 'chips', '依順序播第一個還沒看過的', scenes) +
          field(game, p.concat('empty'), '沒有劇情時的一句', 'text', '空白 = 用上面那句') +
          field(game, p.concat(['miniScenes', 'run']), '賽跑型態的小插曲', 'chips', '「型態小遊戲 → 賽跑：每輪幾個地點放小插曲」有填才會用；每次隨機播一則沒看過的', scenes) +
          field(game, p.concat('bg'), '小遊戲背景圖（賽跑、跟蹤）', 'img', '這裡沒有劇情時玩賽跑／跟蹤用的背景；沒放 = 用「型態小遊戲」裡的圖') +
          (typeof x.if === 'object' && x.if ? '' : field(game, p.concat('if'), '出現條件（旗標）', 'text', '空白 = 一直在地圖上')) +
          [].concat(x.scenes || []).map(function (sc, si) { if (!sc || typeof sc !== 'object') return ''; var q = p.concat(['scenes', si]); return '<details class="gs-sub-d"><summary>劇情「' + esc(sc.id) + '」</summary>' +
            (typeof sc.if === 'object' && sc.if ? '' : field(game, q.concat('if'), '要什麼條件才播（旗標）', 'text')) +
            field(game, q.concat('toHub'), '播完回主畫面（不打開地圖）', 'check') + field(game, q.concat('thenCard'), '播完跳出下面的方塊', 'check') + '</details>'; }).join('') +
          '<details class="gs-sub-d"><summary>方塊（例：施工中）</summary><p class="gs-note">沒有劇情可播時跳出；勾了「播完跳出下面的方塊」的劇情播完也會跳。</p>' +
          field(game, p.concat(['card', 'title']), '標題', 'text', '例：★ 施工中 ★') + field(game, p.concat(['card', 'lines']), '內容', 'lines', '一行一段') +
          field(game, p.concat(['card', 'bg']), '方塊後面的整頁背景', 'img', '沒放 = 疊在主畫面上') +
          field(game, p.concat('cardBack'), '按 OK 後', 'select', '', [['', '回主畫面'], ['map', '回到地圖']]) + field(game, p.concat('cardOnce'), '方塊只跳一次（看過之後這裡顯示「這裡沒有人」）', 'check') + '</details></details>';
      }).join('');
    },
    hubforms: function (game) {
      var d = D(game), F = (d.hub || {}).forms || [];
      var scenes = sceneL(game);
      var dos = [['', '（選）'], ['phone', '打開手機'], ['app', '打開手機的某個 App'], ['map', '打開地圖'], ['scene', '播劇情'], ['wish', '傾聽祈願'], ['people', '人物資訊'], ['catch', '蒐集祈願小遊戲'], ['menu', '選單（方塊裡再放幾個按鈕）']];
      var out = '';
      for (var i = 0; i < Math.min(F.length + 1, 6); i++) {
        var f = F[i] || {}, p = ['hub', 'forms', i], A0 = f.acts || [];
        var acts = '';
        for (var j = 0; j < Math.min(A0.length + 1, 5); j++) {
          var a = A0[j] || {}, q = p.concat(['acts', j]);
          acts += '<details class="gs-sub-d"><summary>按鈕 ' + (j + 1) + '：' + esc(a.label || '（新增）') + '</summary>' +
            field(game, q.concat('label'), '按鈕的字', 'text', '例：查看手機') + field(game, q.concat('sub'), '下面的小字', 'text', '例：訊息・照片・社群') +
            field(game, q.concat('do'), '按了做什麼', 'select', '', dos) + field(game, q.concat('app'), '打開哪個 App（選「打開手機的某個 App」時）', 'text', '例：map') +
            field(game, q.concat('scenes'), '播哪些劇情（選「播劇情」時）', 'chips', '依順序播第一個還沒看過的', scenes) +
            field(game, q.concat('empty'), '沒有劇情時的一句', 'lines', '好幾行 = 隨機一句') +
            field(game, q.concat('open'), '開放條件（旗標）', 'text', '空白 = 一開始就能按；例：phone_open') +
            field(game, q.concat('closed'), '還沒開放時跳出的一句', 'text', '例：你還無法使用手機。') +
            (a.do === 'menu' ? [0, 1, 2, 3].slice(0, Math.min((a.items || []).length + 1, 4)).map(function (m) { var it = (a.items || [])[m] || {}, qi = q.concat(['items', m]);
              return '<div class="gs-item"><b>選單按鈕 ' + (m + 1) + '</b>' + field(game, qi.concat('label'), '按鈕的字', 'text', '例：傾聽祈願；空白 = 不出現') + field(game, qi.concat('do'), '按了做什麼', 'select', '', dos.filter(function (d) { return d[0] !== 'menu'; })) + '</div>'; }).join('') : '') + '</details>';
        }
        out += '<details class="nt-card gs-card"><summary><b>' + esc(f.name || '新增型態') + '</b><small>' + esc(A0.map(function (x) { return x.label; }).join('・') || (F[i] ? '' : '填名字和代碼就會新增')) + '</small></summary>' +
          field(game, p.concat('id'), '代碼（英文）', 'text', '新增時一定要填；例：human') + field(game, p.concat('name'), '名稱', 'text', '例：人類') +
          field(game, p.concat('label'), '形象上面的字', 'text', '例：★ 人類 ★') + field(game, p.concat('image'), '形象圖', 'img') +
          field(game, p.concat('short'), '型態轉換方塊裡的小字', 'text', '空白 = 列出按鈕名稱') +
          field(game, p.concat('open'), '開放條件（旗標）', 'text', '空白 = 一開始就能選；還沒成立 = 在型態轉換方塊裡變灰') +
          field(game, p.concat('lockText'), '還沒開放時點了跳出的字', 'text', '例：神力不足') + acts + '</details>';
      }
      return '<p class="gs-note">形象下面那句話（say）照情況換的設定比較複雜，目前請跟 Claude 說要改什麼。</p>' + out;
    },
    hubwish: function (game) {
      var d = D(game), W = (d.hub || {}).wishes || [], cast = d.cast || [], g = ['hub', 'wishGame'];
      var who = [['', '（選）']].concat(cast.map(function (c) { return [c.id, c.short || c.name || c.id]; }));
      var scenes = [['', '一開始就有'], ['wish_off', '先不出現']].concat(sceneL(game).map(function (x) { var nm = window.SORT_STORY && SORT_STORY.sceneLabel ? SORT_STORY.sceneLabel(game, x[0]) : x[1]; return ['scene_' + x[0], '「' + nm + '」看完後']; }));
      var cur0 = function (q) { var v = at(d, q); return v && scenes.every(function (o) { return o[0] !== v; }) ? [[v, '條件：' + (typeof v === 'string' ? v : '比較複雜')]] : []; };
      var on = !!(d.hub || {}).wishGame;
      var h = box('玩法', (on ? '' : '<p class="gs-note">現在是舊的祈願清單（點了播劇情）。填下面任一格就會換成「猜猜是誰」的玩法。</p>') +
        field(game, g.concat('guess'), '可以猜的人', 'chips', '空白 = 所有祈願裡出現的人', cast.map(function (c) { return [c.id, c.short || c.name || c.id]; })) +
        field(game, g.concat('right'), '猜對時的一句', 'text', '例：你感覺身體裡有什麼暖了一下。') +
        field(game, g.concat('wrong'), '猜錯／不知道時的一句', 'text', '例：你還聽不出來是誰。不公布答案') +
        field(game, g.concat('memo', 'title'), '記在備忘錄的標題', 'text', '填了 = 每聽完一則，把祈願、猜誰、做了什麼寫進同一篇備忘錄') +
        field(game, g.concat('dot'), '有沒聽過的祈願時，按鈕和型態轉換出現紅點', 'check') +
        field(game, g.concat('noMore'), '選完不顯示「還有幾則祈願」', 'check') +
        field(game, g.concat('random'), '已開放的祈願隨機出現（不照順序）', 'check') +
        field(game, g.concat('buttons'), '人名和動作做成一顆一顆分開的按鈕', 'check') +
        field(game, g.concat('mustAct'), '猜完人一定要選完動作才能離開（不能退出重猜）', 'check') +
        field(game, ['hub', 'text', 'wishNone'], '沒有祈願時的一句', 'text', '例：你什麼都沒聽到。'));
      h += box('完成條件', field(game, g.concat('goalBy'), '算什麼', 'select', '', [['', '猜對幾則'], ['answered', '回答了幾則（猜對猜錯都算）']]) +
        field(game, g.concat('goal'), '幾則（不管是誰的）', 'num', '例：3') +
        field(game, g.concat('doneFlag'), '記下的旗標', 'text', '例：dog_open（狗型態的開放條件）') +
        field(game, g.concat(['doneCard', 'title']), '跳出方塊的標題', 'text', '例：★ 神力恢復 ★') +
        field(game, g.concat(['doneCard', 'lines']), '方塊內容', 'lines', '一行一段') +
        field(game, g.concat(['doneScene']), '按 OK 後接著播的劇情（劇情代碼，空白 = 不播）', 'text', '例：dog_open'));
      h += '<details class="gs-sub-d"><summary>方塊上的其他字</summary>' + field(game, g.concat('ask'), '問題', 'text', '空白 = 這是誰的祈願？') +
        field(game, g.concat('dunno'), '「不知道」按鈕', 'text') + field(game, g.concat('actAsk'), '選行動前的字', 'text', '空白 = 要怎麼做？') +
        field(game, g.concat('more'), '還剩幾則', 'text', '空白 = 還有 {n} 則祈願') + field(game, g.concat('next'), '繼續的按鈕', 'text', '空白 = 繼續聽') +
        field(game, g.concat('end'), '最後一則的按鈕', 'text', '空白 = 好') + '</details>';
      var list = '';
      for (var i = 0; i < W.length + 1; i++) {
        var x = W[i] || {}, p = ['hub', 'wishes', i], A0 = x.acts || [], c = cast.filter(function (y) { return y.id === x.cast; })[0];
        var acts = '';
        for (var j = 0; j < Math.min(A0.length + 1, 6); j++) {
          var a = A0[j] || {}, q = p.concat(['acts', j]);
          acts += '<details class="gs-sub-d"><summary>行動 ' + (j + 1) + '：' + esc(a.text || '（新增）') + '</summary>' +
            field(game, q.concat('text'), '行動', 'text', '例：提醒將太郎多喝水。') +
            field(game, q.concat('stat'), '祈願主人的哪個數值', 'select', '', [['', '不變'], ['aff', '好感度'], ['pair', '和將太郎的親密值']]) +
            field(game, q.concat('n'), '加幾', 'num', '減就寫負的，例：-1') +
            (a.effects ? '<p class="gs-note">這個行動還有其他效果（這裡不能改）。</p>' : '') +
            field(game, q.concat('result'), '結果', 'area') + '</details>';
        }
        list += '<details class="nt-card gs-card"><summary><b>' + esc(x.text ? '「' + x.text + '」' : '新增祈願') + '</b><small>' + esc(c ? c.short || c.name : (W[i] ? '還沒選是誰' : '填代碼和內容就會新增')) + '</small></summary>' +
          field(game, p.concat('id'), '代碼（英文）', 'text', '新增時一定要填，不能和別則一樣；例：w11') +
          field(game, p.concat('text'), '祈願的內容', 'text') +
          field(game, p.concat('cast'), '是誰的祈願（答案）', 'select', '', who) +
          field(game, p.concat('hint'), '猜完之後的暗示句', 'text', '不公布答案；空白 = 不顯示') +
          (typeof x.if === 'object' && x.if ? '<p class="gs-note">出現條件比較複雜，這裡不能改。</p>' : field(game, p.concat('if'), '什麼時候出現', 'select', '', scenes.concat(cur0(p.concat('if'))))) +
          acts + '</details>';
      }
      return h + box('祈願（照順序一則一則聽）', list);
    },
    hubtasks: function (game) {
      var d = D(game), T0 = (d.hub || {}).tasks || [], C0 = (d.hub || {}).introCards || [], out = '';
      var cond = function (q, label, hint) { var v = at(d, q); return v == null || typeof v === 'string' ? field(game, q, label, 'text', hint) : '<p class="gs-note">' + esc(label) + '：條件比較複雜，這裡不能改。</p>'; };
      out += cond(['hub', 'tasksEnd'], '全部任務算完成的條件（旗標）', '成立後所有任務都列在「完成的任務」（例：玩到結局）；空白 = 沒有');
      for (var i = 0; i < T0.length + 1; i++) {
        var t = T0[i] || {}, p = ['hub', 'tasks', i];
        out += '<details class="nt-card gs-card"><summary><b>' + esc(t.title || '新增任務') + '</b><small>' + esc(t.pin ? '核心任務' : (t.hint || '')) + '</small></summary>' +
          field(game, p.concat('id'), '代碼（英文）', 'text', '新增時一定要填；例：t2') + field(game, p.concat('title'), '任務名稱', 'text') +
          field(game, p.concat('hint'), '提示', 'text', '例：多去探索各種地方吧！') + cond(p.concat('if'), '出現條件（旗標）', '空白 = 一開始就有') +
          cond(p.concat('done'), '完成條件（旗標）', '成立後換下一個任務') + cond(p.concat('fail'), '打叉條件（旗標）', '完成時這個成立 = 打 ✗（例：核心任務沒達成）') + field(game, p.concat('pin'), '核心任務（一直放在最上面）', 'check') + field(game, p.concat('also'), '跟目前的任務一起顯示（同時有兩個任務）', 'check') + '</details>';
      }
      var cards = '';
      for (var k = 0; k < C0.length + 1; k++) {
        var c = C0[k] || {}, q = ['hub', 'introCards', k];
        cards += '<details class="nt-card gs-card"><summary><b>說明方塊 ' + (k + 1) + '</b><small>' + esc(c.title || '新增') + '</small></summary>' +
          field(game, q.concat('title'), '標題', 'text', '例：★ 說明 ★') + field(game, q.concat('lines'), '內容', 'lines', '一行一段') +
          field(game, q.concat('ok'), '按鈕的字', 'text', '空白 = OK') + field(game, q.concat('toTitle'), '按完回到標題頁', 'check') +
          field(game, q.concat('again'), '之後每次回到主畫面都再跳出（例：施工中）', 'check') + cond(q.concat('if'), '跳出條件', '空白 = 一開始就跳；有條件 = 成立後才跳，看完劇情回主畫面也會跳') + '</details>';
      }
      var G0 = (d.hub || {}).gates || [], gs = '';
      for (var m = 0; m < G0.length + 1; m++) {
        var gg = G0[m] || {}, r = ['hub', 'gates', m], bs = [].concat(gg.buttons || []);
        gs += '<details class="nt-card gs-card"><summary><b>提醒方塊 ' + (m + 1) + '</b><small>' + esc(gg.title || '新增') + '</small></summary>' +
          field(game, r.concat('id'), '代碼（英文）', 'text', '新增時一定要填；例：fest') + cond(r.concat('if'), '跳出條件（旗標）', '第一次成立時跳一次') +
          field(game, r.concat('title'), '標題', 'text', '例：★ 提醒 ★') + field(game, r.concat('lines'), '內容', 'lines', '一行一段') +
          [0, 1].map(function (j) { var b = r.concat(['buttons', j]), bx = bs[j] || {}; return '<details class="gs-sub-d"><summary>按鈕 ' + (j + 1) + '：' + esc(bx.text || '（沒有）') + '</summary>' +
            field(game, b.concat('text'), '按鈕的字', 'text', j ? '例：再等等' : '例：現在就去') + field(game, b.concat('scene'), '按了播哪段劇情（代碼）', 'text', '空白 = 不播') +
            field(game, b.concat(['card', 'title']), '或跳出方塊：標題', 'text') + field(game, b.concat(['card', 'lines']), '方塊內容', 'lines', '一行一段') + '</details>'; }).join('') + '</details>';
      }
      return box('任務', out) + box('第一次進主畫面的說明方塊', cards) + box('條件成立時跳一次的提醒方塊（有按鈕可選）', gs);
    },
    hubpeople: function (game) {
      var d = D(game), cast = d.cast || [], P = (d.hub || {}).people || {};
      var kinds = [['aff', '好感度（這位成員）'], ['pair', '兩個人之間（配對數值）'], ['vars', '自訂數值']];
      var ids = cast.map(function (c) { return [c.id, c.short || c.name || c.id]; });
      cast.forEach(function (a, i) { cast.slice(i + 1).forEach(function (b) { ids.push([a.id + '-' + b.id, (a.short || a.name) + ' × ' + (b.short || b.name)]); }); });
      (d.vars || []).forEach(function (v) { ids.push([v.id, '自訂：' + (v.name || v.id)]); });
      var scenes = sceneL(game);
      return box('主畫面的小地方', field(game, ['hub', 'hints'], '顯示淺色說明小字（按鈕下面、型態轉換的說明）', 'checkon') + field(game, ['kakao', 'noHeart'], 'KakaoTalk 名字旁不顯示好感愛心', 'check') + field(game, ['kakao', 'dropOldChoices'], 'KakaoTalk 有新訊息傳來時，還沒回的舊選項就收掉（舊的不能再回）', 'check')) +
        '<p class="gs-note">每位成員一張卡。沒填資訊卡圖、全名等等也會出現（素色卡）；勾「不出現」= 不放進人物列表。</p>' + cast.map(function (c) {
        var p = ['hub', 'people', c.id], x = P[c.id] || {};
        var st = function (n) { var q = p.concat(['stats', n]); return '<details class="gs-sub-d"><summary>數值條 ' + (n + 1) + '</summary>' +
          field(game, q.concat('label'), '名稱', 'text', '例：好感度；空白 = 不顯示這條') + field(game, q.concat('kind'), '哪一種數值', 'select', '', kinds) +
          field(game, q.concat('id'), '誰的', 'select', '', [['', '（選）']].concat(ids)) + field(game, q.concat('color'), '顏色', 'select', '', [['', '粉紅'], ['mint', '薄荷綠']]) + '</details>'; };
        return '<details class="nt-card gs-card"><summary><b>' + esc((c.emoji ? c.emoji + ' ' : '') + (c.short || c.name || c.id)) + '</b><small>' + esc(x.title || (P[c.id] ? '已設定' : '還沒設定')) + '</small></summary>' +
          field(game, p.concat('hide'), '不出現在人物列表', 'check') +
          field(game, p.concat('sec'), '上面的分組標題', 'text', '和上一張一樣 = 不會重複出現；例：將太郎 × 對象') +
          field(game, p.concat('title'), '卡片上的名字', 'text', '空白 = 簡稱；例：將太郎 × 恩奭') +
          field(game, p.concat('card'), '資訊卡圖', 'img') +
          field(game, p.concat('cardY'), '圖的高度（%）', 'numx', '0 = 露出最上面、100 = 最下面；沒填 = 30') +
          field(game, p.concat('cardZoom'), '圖的大小（佔卡片寬 %）', 'numx', '沒填 = 64；數字越大圖越大') +
          field(game, p.concat('bg'), '詳情頁的大圖', 'img', '沒放 = 用資訊卡圖') +
          field(game, p.concat('full'), '全名（名字旁的小字）', 'text') +
          field(game, p.concat('tags'), '標籤', 'text', '生日會自動放第一個；其他用「、」分開，例：二年級、籃球社') +
          field(game, p.concat('intro'), '簡介', 'area') +
          st(0) + st(1) +
          field(game, p.concat('mem'), '有回憶按鈕', 'check') +
          field(game, p.concat('memories'), '回憶裡的劇情', 'chips', '點了 = 放進回憶；玩家看過才能重看', scenes) + '</details>';
      }).join('');
    },
    phones: function (game) {
      var d = D(game), cast = d.cast || [], ig = d.instagram || {}, X0 = d.x || {};
      var igs = [['', '（用玩家的）']].concat([ig].concat(ig.otherAccounts || []).filter(function (a) { return a && a.username; }).map(function (a) { return [a.username, '@' + a.username]; }));
      var xs = [['', '（用玩家的）']].concat((X0.accounts || []).filter(function (a) { return a && a.handle; }).map(function (a) { return [a.handle, '@' + a.handle]; }));
      var apps = ((d.home || {}).icons || []).filter(function (a) { return a && a.id && a.id !== 'settings' && a.id !== 'items'; }).map(function (a) { return [a.id, a.label || a.id]; });
      if (!apps.length) apps = [['kakao', 'KakaoTalk'], ['photos', '相簿'], ['notes', '備忘錄'], ['ig', 'Instagram'], ['x', 'X']];
      var W = A.working ? A.working(game) : [];
      return '<p class="gs-note">劇情裡加一句「拿手機查」並選這個成員，玩家就會拿到他的手機（只看得到下面勾的 App），查完按「回到劇情」繼續。沒有設定的成員不會有任何影響。<br>成員手機的內容：到「手機」分頁，主畫面上方「換手機」選這個成員，就能像玩家的手機一樣直接新增、修改（KakaoTalk、相簿、備忘錄、電話、簡訊是他自己的；IG、X、論壇、地圖、音樂、瀏覽器、購物和玩家同一份）。</p>' + cast.map(function (c) {
        var p = ['phones', c.id], ph = (d.phones || {})[c.id] || {}, rooms = ((ph.kakao || {}).friends || []);
        var nPh = W.filter(function (x) { return x.owner === c.id && x.app === 'photos'; }).length, nNt = W.filter(function (x) { return x.owner === c.id && x.app === 'notes'; }).length;
        return '<details class="nt-card gs-card"><summary><b>' + esc((c.emoji ? c.emoji + ' ' : '') + (c.short || c.name || c.id) + ' 的手機') + '</b><small>' + esc((ph.apps || []).length ? (ph.apps.length + ' 個 App') : '還沒設定') + '</small></summary>' +
          field(game, p.concat('apps'), '有哪些 App', 'chips', '', apps) +
          field(game, p.concat('wallpaper'), '桌布', 'img') +
          field(game, p.concat('ig'), 'Instagram 用哪個帳號', 'select', '', igs) +
          field(game, p.concat('x'), 'X 用哪個帳號', 'select', '', xs) +
          '<details class="gs-sub-d"><summary>手機上鎖（選填）</summary><p class="gs-note">寫了密碼 = 第一次拿到這支手機要先輸入密碼（像 iPhone 的數字鍵盤）。解開後記號「用' + esc(c.short || c.name || c.id) + '的手機解開手機的密碼」。</p>' +
          field(game, p.concat(['lock', 'code']), '密碼（4 或 6 個數字）', 'text') +
          field(game, p.concat(['lock', 'hint']), '輸錯幾次後出現的提示', 'text') +
          field(game, p.concat(['lock', 'hintAfter']), '輸錯幾次出現提示（預設 3）', 'num') +
          field(game, p.concat(['lock', 'clue']), '解開時找到的覺醒線索', 'select', '', [['', '（沒有）']].concat(SS().kk.allClues(game).map(function (k) { return [k, SS().kk.clueName(game, k)]; }))) + '</details>' +
          '<div class="nt-field"><span>KakaoTalk 聊天</span><small class="gs-sub">' + esc(rooms.length ? rooms.map(function (r) { return r.name + '（' + (r.messages || []).length + ' 句）'; }).join('、') : '沒有') + '</small>' +
          '<div class="gs-btns"><button type="button" class="nt-ref" data-gs="phchat" data-m="' + esc(c.id) + '">編輯聊天</button></div></div>' +
          '<p class="gs-note">相簿 ' + nPh + ' 筆、備忘錄 ' + nNt + ' 筆（在「手機」分頁新增，詳細設定選「放在誰的手機」）</p></details>';
      }).join('');
    },
    plan: function (game) {
      var pl = D(game).plan || {}, acts = actL(game), cast = D(game).cast || [];
      var noName = {}; cast.forEach(function (c) { noName[String(c.no != null ? c.no : String(c.id).replace(/^m/, ''))] = c.short || c.name; });
      var combos = []; var nos = Object.keys(noName).sort();
      nos.forEach(function (a) { combos.push([a, noName[a]]); });
      nos.forEach(function (a, i) { nos.slice(i + 1).forEach(function (b) { combos.push([a + b, noName[a] + '＋' + noName[b]]); }); });
      var h = box('排日程', field(game, ['plan', 'planFrom'], '從哪一天開始可以排日程', 'md') + field(game, ['plan', 'perWeek'], '每週可以去幾次', 'num') +
        field(game, ['plan', 'quietUntil'], '剛開始只開放部分日程，到哪一天', 'md') + field(game, ['plan', 'quietOpen'], '這段期間開放哪些', 'chips', '', acts) +
        field(game, ['plan', 'homeBg'], '「回家」的背景', 'img'));
      h += box('星期幾有什麼日程', [1, 2, 3, 4, 5, 6, 0].map(function (d) { return field(game, ['plan', 'weekdays', String(d)], '星期' + WD[d], 'select', '', [['', '（沒有）']].concat(acts)); }).join(''));
      h += '<div class="nt-st-h nt-mt">各個日程</div>' + (pl.activities || []).map(function (a, i) {
        var p = ['plan', 'activities', i];
        return '<details class="nt-card gs-card"><summary><b>' + esc(a.label || a.id) + '</b><small>' + esc(a.place || '') + '</small></summary>' +
          field(game, p.concat('label'), '名稱', 'text') + field(game, p.concat('place'), '地點', 'text') + field(game, p.concat('cell'), '月曆格子裡的字（| = 換行）', 'text') +
          field(game, p.concat('bg'), '背景', 'img') + field(game, p.concat('milestones'), '第幾次有劇情', 'nums', '例：3, 5, 10, 20') +
          field(game, ['plan', 'meet', a.id], '在這裡會遇到誰', 'chips', '單人 = 遇到那位；兩人 = 兩位一起', combos) + '</details>';
      }).join('');
      var spx = pl.specials || [], nmS = function (k) { return SS().kk.sceneTitle(game, k); }, alab = function (id) { var x = acts.filter(function (y) { return y[0] === id; })[0]; return x ? x[1] : id; };
      h += box('日程特別劇情', (spx.length ? spx.map(function (e, i) {
        return '<div class="gs-item"><div class="gs-item-h"><b>' + esc(nmS(e.scene).indexOf(alab(e.activity)) === 0 ? nmS(e.scene) : alab(e.activity) + '：' + nmS(e.scene)) + '</b></div><small class="gs-sub">' + esc('條件：' + SS().kk.condSummary(game, e['if'])) + (e.repeat ? '・可以重複' : '') + '</small>' +
          '<div class="gs-btns"><button type="button" class="nt-ref" data-gs="spcond" data-i="' + i + '">改條件</button><button type="button" class="nt-ref" data-gs="sprep" data-i="' + i + '">' + (e.repeat ? '改成只播一次' : '改成可以重複') + '</button><button type="button" class="nt-ref" data-gs="spopen" data-k="' + esc(e.scene) + '">打開劇情</button><button type="button" class="nt-ref danger" data-gs="sprm" data-i="' + i + '">拿掉</button></div></div>';
      }).join('') : '<p class="nt-help">沒有</p>'));
      var dl = pl.dayLabels || {};
      h += box('日期畫面的小字', Object.keys(dl).sort().map(function (k) { return '<div class="gs-item gs-inline">' + field(game, ['plan', 'dayLabels', k], (+k.slice(0, 2)) + '/' + (+k.slice(3)), 'text') + '<button type="button" class="nt-x" data-gs="dlrm" data-k="' + esc(k) + '" aria-label="拿掉">✕</button></div>'; }).join('') +
        '<button type="button" class="nt-addpl" data-gs="dladd">＋ 加一天</button>', '換天時黑底日期畫面多一行（例：9/1 開學日）');
      return h;
    },
    look: function (game) {
      var TH = window.PhoneKit && window.PhoneKit.theme, F = TH ? TH.FONTS : [];
      var t = ['theme'], b = t.concat('box'), fo = t.concat('font'), co = t.concat('colors'), fc = t.concat('face');
      var famOpts = [['', '遊戲原本的字型']].concat(F.map(function (x) { return [x[0], x[1] + '・' + x[2] + (x[3] ? '（日文字型，缺的中文字用下面的字型補）' : '')]; }), [['file', '用上傳的字型檔']]);
      var fbOpts = [['', '（不用）']].concat(F.filter(function (x) { return !x[3]; }).map(function (x) { return [x[0], x[1] + '・' + x[2]]; }));
      var ty = at(D(game), b.concat('type')) || '';
      var famField = field(game, fo.concat('family'), '字型', 'select', '', famOpts).replace('<select', '<select data-look-family');
      return '<div class="gs-look-pv"><iframe id="gs-look-pv" title="預覽" srcdoc="' + esc(lookDoc(game)) + '"></iframe>' +
          '<div class="gs-chips gs-look-mode"><button type="button" class="on" data-gs="lookmode" data-m="who">有人說話</button><button type="button" data-gs="lookmode" data-m="narr">旁白</button><button type="button" data-gs="lookmode" data-m="choice">選項</button><button type="button" data-gs="lookmode" data-m="title">標題畫面</button></div>' +
          '<small class="gs-sub">改了馬上看得到；按「存起來」才會存成草稿</small></div>' +
        box('整體風格', field(game, t.concat('skin'), '風格', 'select', '劇情畫面和手機 App 一起換（像素風：方框、像素字）。顏色沒填 = 粉紫；在下面「顏色」填了就跟著換：對話的字 = 字、按鈕框線 = 所有框線和陰影、名字牌按鈕 = 按鈕底、選中強調 = 確定／開始按鈕、選單面板 = 對話框和面板、面板裡的格子 = 淡底和聊天室底色、每月安排底色 = 日程和存檔的底', TH && TH.SKINS ? TH.SKINS : [['', '原本的樣子'], ['pixel', '像素風']]) +
          field(game, t.concat('glass', 'line'), '框線顏色（玻璃風）', 'color', '卡片、面板的細框和右上角星星旁的光', { def: '#8fe6cc' }) + field(game, t.concat('glass', 'bg'), '底色（玻璃風）', 'color', '', { def: '#dedede' }) +
          field(game, t.concat('glass', 'type'), '所有方塊的字統一（玻璃風）', 'check', '標題 18、標題下小字 12、內文 14、項目名稱 14.5、內文下小字 12、按鈕 15、小按鈕 13（px）') + field(game, t.concat('glass', 'text'), '字的顏色（玻璃風）', 'color', '', { def: '#3d3340' }) + field(game, t.concat('glass', 'star'), '星星顏色（玻璃風）', 'color', '', { def: '#79f2cc' }) +
          field(game, t.concat('glass', 'unify'), '小按鈕、提示、方塊裡的小卡統一（玻璃風）', 'check', '小按鈕和提示變成同一種白色半透明細格線膠囊；方塊裡的小卡同一種；劇情的紀錄、存檔改成大方塊')) +
        box('字型', famField + field(game, fo.concat('file'), '上傳的字型檔', 'font', '.ttf／.otf／.woff2；字型的授權要可以放在網站上') +
          field(game, fo.concat('fallback'), '缺字時用', 'select', '', fbOpts) +
          field(game, fo.concat('size'), '對話框的字大小（px）', 'numx') + field(game, fo.concat('weight'), '粗細', 'select', '', [['', '原本'], ['300', '細'], ['400', '一般'], ['500', '中'], ['700', '粗']]) +
          field(game, fo.concat('lineHeight'), '行距（倍）', 'numx')) +
        box('對話框', field(game, b.concat('type'), '樣式', 'select', '', [['', '遊戲原本的對話框'], ['image', '用設計圖'], ['color', '用顏色做']]).replace('<select', '<select data-look-type') +
          '<div class="gs-look-img"' + (ty === 'image' ? '' : ' hidden') + '>' +
            field(game, b.concat('image'), '設計圖（有人說話）', 'img') + field(game, b.concat('narration'), '設計圖（旁白，沒有 = 用上面那張）', 'img') +
            field(game, b.concat('w'), '設計圖的寬', 'numx', '換圖時自動填；寬高決定對話框的比例') + field(game, b.concat('h'), '設計圖的高', 'numx') + '</div>' +
          '<div class="gs-look-col"' + (ty === 'color' ? '' : ' hidden') + '>' +
            field(game, b.concat('bg'), '底色', 'color') + field(game, b.concat('alpha'), '不透明度（0～1）', 'numx') + field(game, b.concat('radius'), '圓角（px）', 'numx') +
            field(game, b.concat('border'), '框線粗細（px）', 'numx') + field(game, b.concat('borderColor'), '框線顏色', 'color') +
            field(game, b.concat('height'), '高度（寬的幾 %）', 'numx') + field(game, b.concat('whoBg'), '名字牌底色', 'color') + '</div>' +
          '<details class="gs-look-pos"><summary>文字、名字的位置（%，從對話框左上角算；也可以直接拖上面預覽裡的文字、名字）</summary>' +
            field(game, b.concat('text', 'left'), '文字：離左邊', 'numx') + field(game, b.concat('text', 'right'), '文字：離右邊', 'numx') +
            field(game, b.concat('text', 'top'), '文字：離上面', 'numx') + field(game, b.concat('text', 'height'), '文字：高', 'numx') +
            field(game, b.concat('who', 'left'), '名字：離左邊', 'numx') + field(game, b.concat('who', 'width'), '名字：寬', 'numx') +
            field(game, b.concat('who', 'top'), '名字：離上面', 'numx') + field(game, b.concat('who', 'height'), '名字：高', 'numx') +
            '<div class="gs-chips gs-look-al"><button type="button" data-gs="lookal" data-a="tcenter">文字左右置中</button><button type="button" data-gs="lookal" data-a="wcenter">名字置中</button>' +
            '<button type="button" data-gs="lookal" data-a="wleft">名字對齊文字左邊</button><button type="button" data-gs="lookal" data-a="reset">位置改回原本</button></div>' + '</details>') +
        box('顏色', field(game, co.concat('text'), '對話的字', 'color', '', { def: '#6b3358' }) + field(game, co.concat('name'), '名字、標題的字', 'color', '', { def: '#7a3d66' }) +
          field(game, co.concat('plate'), '名字牌、按鈕', 'color', '', { def: '#ffd6ef' }) + field(game, co.concat('plateLine'), '按鈕框線', 'color', '', { def: '#c98bb3' }) +
          field(game, co.concat('accent'), '選中、強調', 'color', '', { def: '#a3487f' }) + field(game, co.concat('panel'), '選單面板', 'color', '', { def: '#e2a0ca' }) +
          field(game, co.concat('soft'), '面板裡的格子', 'color', '', { def: '#fff0f8' }) + field(game, co.concat('page'), '每月安排的底色', 'color', '', { def: '#e7aed0' }) +
          field(game, t.concat('pattern'), '面板用格紋', 'checkon')) +
        box('選項按鈕', field(game, t.concat('choice', 'radius'), '圓角（px）', 'numx', '劇情選項、選人、標題畫面的按鈕') +
          field(game, t.concat('choice', 'image'), '劇情選項用圖（去背 PNG，可不放）', 'img', '左右兩端照原比例、只拉長中間；字太多會被切掉（勾下面的「換行」就不會）') +
          field(game, t.concat('choice', 'wrap'), '用圖時字太長就換行（最多兩行）', 'check') +
          field(game, t.concat('choice', 'height'), '用圖時按鈕高（px）', 'numx') + field(game, t.concat('choice', 'slice'), '用圖時兩端不拉長的寬（圖寬的 %）', 'numx') +
          field(game, t.concat('choice', 'w'), '圖寬（選圖後自動填）', 'numx') + field(game, t.concat('choice', 'h'), '圖高（選圖後自動填）', 'numx')) +
        box('劇情右上角按鈕', field(game, t.concat('tools', 'style'), '樣式', 'select', '自動、快轉、紀錄、存檔', [['', '原本的樣子'], ['glass', '半透明灰底＋框線＋白光＋星星']]) +
          field(game, t.concat('tools', 'line'), '框線顏色（glass）', 'color', '', { def: '#8fe6cc' }) + field(game, t.concat('tools', 'bg'), '底色（glass）', 'color', '', { def: '#dedede' })) +
        box('頭像相框', field(game, fc.concat('shape'), '形狀', 'select', '', [['', '照原圖（相框畫在圖上）'], ['circle', '圓形'], ['round', '圓角方形']]) +
          field(game, fc.concat('border'), '外框顏色（圓形、圓角時）', 'color') +
          field(game, fc.concat('width'), '大小（對話框寬的幾 %）', 'numx') + field(game, fc.concat('right'), '離右邊（%）', 'numx') + field(game, fc.concat('bottom'), '離對話框底（%）', 'numx'),
          '頭像圖在「成員基本資料 → 立繪」') +
        box('其他畫面的背景', field(game, t.concat('bg', 'week'), '每週回顧', 'img') + field(game, t.concat('bg', 'ending'), '結局卡', 'img') +
          field(game, t.concat('bg', 'name'), '輸入名字、生日', 'img') + field(game, t.concat('bg', 'save'), '存檔畫面', 'img'), '沒放 = 遊戲原本的樣子') +
        '<button type="button" class="nt-addpl" data-gs="lookreset">全部改回遊戲原本的樣子</button>';
    },
    story: function (game) {
      var d = D(game), hid = d.hideScenes || [];
      var nm = function (k) { return SS() && SS().kk && SS().kk.sceneTitle ? SS().kk.sceneTitle(game, k) : '一段劇情'; };
      return box('對話框', field(game, ['storySpeed'], '打字速度（每個字幾毫秒，越小越快）', 'num') + field(game, ['storyGap'], '一句播完到下一句（毫秒）', 'num') + field(game, ['storyBg'], '預設背景', 'img')) +
        box('文字', field(game, ['notUpdatedText'], '還沒有內容時顯示', 'text') + field(game, ['endingText'], '', 'dict', '', { names: END_T })) +
        box('隱藏的劇情（舊草稿，不會出現在遊戲裡）', (hid.length ? hid.map(function (k) { return '<div class="gs-item gs-inline"><span class="gs-hid">' + esc(nm(k)) + '</span><button type="button" class="nt-x" data-gs="hidrm" data-k="' + esc(k) + '" aria-label="拿掉">✕</button></div>'; }).join('') : '<p class="nt-help">沒有</p>') +
          '<button type="button" class="nt-addpl" data-gs="hidadd">＋ 隱藏一段劇情</button>', '✕ = 不再隱藏（馬上存成草稿）');
    },
    music: function (game) {
      var g = D(game).game || {}, mu = g.music || {}, so = g.sounds || {};
      var row = function (kind, k, nm) {
        return '<div class="gs-item"><div class="gs-item-h"><b>' + esc(nm) + '</b></div>' + field(game, ['game', kind, k], '檔案', 'audio') +
          field(game, ['game', kind, 'volume', k], '音量（0～1）', 'num') + (kind === 'music' && k === 'ring' ? field(game, ['game', 'music', 'ringStart'], '鈴聲從第幾秒開始', 'num') : '') + '</div>';
      };
      return box('音樂', Object.keys(mu).filter(function (k) { return typeof mu[k] === 'string'; }).map(function (k) { return row('music', k, MUSIC_N[k] || k); }).join('')) +
        box('音效', Object.keys(so).filter(function (k) { return typeof so[k] === 'string'; }).map(function (k) { return row('sounds', k, SOUND_N[k] || k); }).join('') +
          (function () { var rest = Object.keys(SOUND_N).filter(function (k) { return typeof so[k] !== 'string'; });
            return rest.length ? '<details class="gs-sub-d"><summary>還沒放的音效（' + rest.length + '）</summary><p class="gs-note">放了檔案才會響；沒放 = 安靜。</p>' + rest.map(function (k) { return row('sounds', k, SOUND_N[k]); }).join('') + '</details>' : ''; })());
    },
    endings: function (game) {
      var E = D(game).endings || {}, kk = SS().kk, refs = kk.endingRefs(game), ids = Object.keys(E);
      var has = function (k) { return k && kk.sceneExists(game, k); };
      var probs = [];
      ids.forEach(function (id) {
        var e = E[id] || {}, nm = e.title || id;
        var other = ((D(game).game || {}).finish || {}).ending === id || (D(game).countdown || {}).ending === id;   // 破關條件、倒數時間到也會走到
        if (!(refs[id] || []).length && !other) probs.push(nm + '：劇情裡沒有「進入結局」走到這裡（破關條件、倒數時間到也沒有選它）');
        if (e.scene && !has(e.scene)) probs.push(nm + '：結局劇情還沒寫');
        var miss = (e.epilogues || []).filter(function (x) { return !has(x.scene); }).length;
        if (miss) probs.push(nm + '：' + miss + ' 段後日談還沒寫');
      });
      Object.keys(refs).forEach(function (id) { if (!E[id]) probs.push('劇情裡進入了不存在的結局（' + refs[id].map(function (r) { return r.title; }).join('、') + '）'); });
      var h = box('檢查', probs.length ? '<ul class="gs-probs">' + probs.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '<p class="nt-help">每個結局都走得到，劇情也都寫好了 ✓</p>');
      return h + ids.map(function (id) {
        var e = E[id] || {}, p = ['endings', id], R = refs[id] || [], eps = e.epilogues || [], done = eps.filter(function (x) { return has(x.scene); }).length;
        return '<details class="nt-card gs-card"><summary><b>' + esc(e.title || id) + '</b><small>' + (R.length ? R.length + ' 個入口' : '⚠ 走不到') + (eps.length ? '・後日談 ' + done + '/' + eps.length : '') + '</small></summary>' +
          field(game, p.concat('title'), '結局名稱', 'text') + field(game, p.concat('text'), '結局畫面的一句話', 'area') +
          field(game, p.concat('after'), '看完之後', 'select', '', [['explore', '只能探索手機（不再換天）'], ['continue', '照常過日子'], ['loop', '時間循環（回到第一天重來）'], ['title', '回到標題頁（按「繼續」回主畫面，照常玩）']]) +
          field(game, p.concat('cg'), '結局畫面的 CG（CG 圖鑑的代碼，例：end_m2；看到就收進圖鑑；空白 = 沒有圖）', 'text') +
          field(game, p.concat('full'), 'CG 填滿全螢幕（淡出淡入，2 秒後才出現那一句話）', 'check') +
          field(game, p.concat('titleTop'), '全螢幕時：那一句話放畫面上方（左右★、方塊底）', 'check') +
          field(game, p.concat('music'), '結局畫面的音樂（game.music 裡的名字；空白 = 照原本）', 'text') +
          '<div class="gs-item"><div class="gs-item-h"><b>結局劇情</b></div><small class="gs-sub">' + (e.scene ? (has(e.scene) ? esc(kk.sceneTitle(game, e.scene)) : '⚠ 還沒寫') : '沒有（直接出結局畫面）') + '</small>' +
            (has(e.scene) ? '<div class="gs-btns"><button type="button" class="nt-ref" data-gs="spopen" data-k="' + esc(e.scene) + '">打開劇情</button></div>' : '') + '</div>' +
          '<div class="gs-item"><div class="gs-item-h"><b>怎麼走到</b></div>' + (R.length ? R.map(function (r) {
            return '<div class="gs-ref"><span>在「' + esc(String(r.title).replace(/^「|」$/g, '')) + '」' + (r.when.length ? '（' + esc(r.when.join('、')) + '）' : '') + '</span><ul>' + r.how.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
              '<div class="gs-btns"><button type="button" class="nt-ref" data-gs="spopen" data-k="' + esc(r.scene) + '">打開劇情</button></div></div>';
          }).join('') : '<p class="gs-bad">劇情裡沒有「進入結局」走到這裡</p>') + '</div>' +
          (eps.length ? '<details class="gs-sub-d"><summary>後日談（' + done + '/' + eps.length + ' 段寫好了）<small>結局劇情後，條件成立的依序播</small></summary>' + eps.map(function (x, i) {
            return '<div class="gs-item"><div class="gs-item-h"><b>' + esc(x.title || x.id) + '</b><small>' + (has(x.scene) ? '✓' : '⚠ 還沒寫') + '</small></div><small class="gs-sub">' + esc('條件：' + kk.condSummary(game, x['if'])) + '</small>' +
              '<div class="gs-btns"><button type="button" class="nt-ref" data-gs="epcond" data-e="' + esc(id) + '" data-i="' + i + '">改條件</button>' + (has(x.scene) ? '<button type="button" class="nt-ref" data-gs="spopen" data-k="' + esc(x.scene) + '">打開劇情</button>' : '') + '</div></div>';
          }).join('') + '</details>' : '') + '</details>';
      }).join('');
    },
    conds: function (game) {
      var cs = D(game).conds || {}, ks = Object.keys(cs).filter(function (k) { return cs[k] && typeof cs[k] === 'object'; });
      return box('', (ks.length ? ks.map(function (k) {
        return '<div class="gs-item"><div class="gs-item-h"><b>' + esc(cs[k].name || '命名條件') + '</b></div>' + field(game, ['conds', k, 'name'], '名字', 'text') +
          '<small class="gs-sub">' + esc('條件：' + SS().kk.condSummary(game, cs[k]['if'])) + '</small>' +
          '<div class="gs-btns"><button type="button" class="nt-ref" data-gs="cdedit" data-k="' + esc(k) + '">改條件</button><button type="button" class="nt-ref danger" data-gs="cdrm" data-k="' + esc(k) + '">刪掉</button></div></div>';
      }).join('') : '<p class="nt-help">還沒有</p>') +
        '<button type="button" class="nt-addpl" data-gs="cdadd">＋ 新增命名條件</button>', '改名字按「存起來」；改條件、新增、刪掉會馬上存成草稿');
    },
    tpl: function (game) {
      return box('', TPLS.map(function (t) {
        return '<button type="button" class="nt-item gs-preset" data-gs="tpladd" data-k="' + t.id + '"><b>' + esc(t.title) + '</b><small>' + esc(t.small) + '</small></button>';
      }).join(''));
    },
    rules: function (game) {
      var rs = D(game).rules || [];
      var chip = function (gs, i, t, empty) { return '<button type="button" class="rl-chip' + (empty ? ' empty' : '') + '" data-gs="' + gs + '" data-i="' + i + '">' + esc(t) + '</button>'; };
      return box('', (rs.length ? rs.map(function (r, i) {
        var p = ['rules', i], fx = SS().kk.fxSummary(game, r['do']), pr = window.SORT_GRAPH && window.SORT_GRAPH.probsAt ? window.SORT_GRAPH.probsAt(game, 'rule:' + i) : [];
        return '<div class="gs-item rl-item' + (r.off ? ' gs-off' : '') + '"><div class="gs-item-h"><b>' + (pr.length ? '<i class="bad-dot" title="有問題"></i>' : '') + esc(r.name || '規則 ' + (i + 1)) + (r.off ? '（關掉了）' : '') + '</b>' +
          (i > 0 ? '<button type="button" class="nt-x" data-gs="rlup" data-i="' + i + '" aria-label="往前">↑</button>' : '') + '<button type="button" class="nt-x" data-gs="rlrm" data-i="' + i + '" aria-label="刪掉">✕</button></div>' +
          '<div class="rl-sent"><span>當</span>' + chip('rlwhen', i, whenSummary(game, r.when)) +
          '<span>如果</span>' + chip('rlif', i, r['if'] ? SS().kk.condSummary(game, r['if']) : '（不用條件）', !r['if']) +
          '<span>就</span>' + chip('rldo', i, fx === '沒有' ? '（還沒設定）' : fx, fx === '沒有') + '</div>' +
          pr.map(function (o) { return '<div class="gs-bad">' + esc(o.t.replace(/^規則「[^」]*」：/, '')) + '</div>'; }).join('') +
          '<details class="rl-more"><summary>名字、等幾秒、重複、關掉</summary>' +
          field(game, p.concat('name'), '名字', 'text') + field(game, p.concat('delay'), '等幾秒才做', 'num') +
          field(game, p.concat('repeat'), '可以重複', 'check') + field(game, p.concat('off'), '先關掉', 'check') + '</details></div>';
      }).join('') : '<p class="nt-help">還沒有</p>') +
        '<button type="button" class="nt-addpl" data-gs="rladd">＋ 新增規則</button>', '點方框就能改；名字、等幾秒這些改完按「存起來」');
    },
    vars: function (game) {
      var vs = D(game).vars || [];
      return box('', (vs.length ? vs.map(function (v, i) {
        var p = ['vars', i];
        return '<div class="gs-item"><div class="gs-item-h"><b>' + esc(v.name || v.id) + '</b><button type="button" class="nt-x" data-gs="varrm" data-i="' + i + '" aria-label="刪掉">✕</button></div>' +
          field(game, p.concat('name'), '名字', 'text') + field(game, p.concat('start'), '一開始是多少', 'num') + field(game, p.concat('note'), '用途（只給自己看）', 'text') + '</div>';
      }).join('') : '<p class="nt-help">還沒有</p>') +
        '<button type="button" class="nt-addpl" data-gs="varadd">＋ 新增一個數值</button>', '玩家看不到；遊戲的設定 →「數值」（開發用）可以看和改');
    },
    gtype: function (game) {
      var G = D(game).game || {}, fin = G.finish || {}, ends = Object.keys(D(game).endings || {});
      var preset = function (k, t, d) { return '<button type="button" class="nt-item gs-preset" data-gs="gtpreset" data-k="' + k + '"><b>' + esc(t) + '</b><small>' + esc(d) + '</small></button>'; };
      return box('快速套用', preset('phone', '純手機解謎', '沒有對話框、不分天') +
          preset('one', '單一 App 作品', '只有一個 App') +
          preset('short', '短篇劇情', '幾天就結束') +
          preset('full', '完整（像 RIIIIZE）', '全部打開')) +
        box('功能', field(game, ['game', 'features', 'player'], '開場輸入名字、生日、照片', 'checkon') +
          field(game, ['game', 'features', 'alarm'], '開場的鬧鐘', 'checkon') +
          field(game, ['game', 'features', 'lock'], '鎖定畫面（輸入密碼才能用手機）', 'checkon', '') +
          field(game, ['game', 'singleApp'], '只有一個 App（單一 App 作品）', 'select', '', [['', '（不用，有主畫面）']].concat(((D(game).home || {}).icons || []).map(function (a) { return [a.id, a.label || a.id]; }))) +
          field(game, ['game', 'features', 'story'], '對話框劇情', 'checkon', '') +
          field(game, ['game', 'features', 'days'], '一天一天過（早上、晚上、睡覺）', 'checkon', '') +
          field(game, ['game', 'features', 'plan'], '日程（社團、打工…）和 14 日送禮', 'checkon') +
          field(game, ['game', 'features', 'stats'], '好感度、愛情線、人物數值', 'checkon')) +
        box('怎樣算破關（結束條件）', '' +
          '<button type="button" class="nt-addpl" data-gs="gtfinish">條件：' + esc(fin['if'] ? SS().kk.condSummary(game, fin['if']) : '沒有（不會自動結束）') + '</button>' +
          (ends.length ? field(game, ['game', 'finish', 'ending'], '進哪個結局', 'select', '', [['', '（選一個）']].concat(ends.map(function (e) { return [e, ((D(game).endings || {})[e] || {}).title || e]; }))) : '<p class="nt-help">還沒有結局，先到「結局」新增</p>'));
    },
    countdown: function (game) {
      var c = D(game).countdown || {}, ends = Object.keys(D(game).endings || {});
      return box('倒數', '' +
          field(game, ['countdown', 'seconds'], '倒數幾秒', 'num', '30 分鐘 = 1800；1 小時 = 3600') +
          field(game, ['countdown', 'auto'], '玩家開始遊戲就開始倒數', 'check', '不勾 = 要用效果「倒數：開始」才開始') +
          field(game, ['countdown', 'label'], '倒數旁邊的字', 'text', '例：離天亮還有、炸彈') +
          field(game, ['countdown', 'hide'], '不顯示倒數（玩家看不到剩多少）', 'check')) +
        box('時間到', '' +
          (ends.length ? field(game, ['countdown', 'ending'], '進哪個結局', 'select', '空白 = 不進結局（只套用下面的效果）', [['', '（不進結局）']].concat(ends.map(function (e) { return [e, ((D(game).endings || {})[e] || {}).title || e]; }))) : '<p class="nt-help">還沒有結局，可以到「結局」新增</p>') +
          '<button type="button" class="nt-addpl" data-gs="cdfx">時間到的效果：' + esc(c.effects ? SS().kk.fxSummary(game, c.effects) : '沒有') + '</button>');
    },
    setapp: function (game) {
      var pf = D(game).profiles || {};
      return box('存檔', field(game, ['game', 'saveSlots'], '存檔欄位有幾格', 'num')) +
        box('要顯示的區塊', field(game, ['game', 'hideCollect'], '顯示收集區（總收集率、劇情回放、CG、結局圖鑑）', 'uncheck') +
          field(game, ['game', 'hidePeopleStats'], '人物資訊顯示好感度、關係階段', 'uncheck') +
          field(game, ['game', 'pairBlock'], '「配對選擇」（第一次玩時選不想配對的組合）', 'checkon') +
          field(game, ['game', 'debug'], '開發者用的「數值」頁', 'check', '正式版請關掉')) +
        '<div class="nt-st-h nt-mt">人物資訊<small class="gs-sub">名字、生日、頭貼在「成員基本資料」</small></div>' +
        castL(game).filter(function (c) { return pf[c[0]]; }).map(function (c) {
          return '<details class="nt-card gs-card"><summary><b>' + esc(c[1]) + '</b><small>' + pf[c[0]].length + ' 段介紹（覺醒後才看得到）</small></summary>' +
            pf[c[0]].map(function (it, j) { var p = ['profiles', c[0], j]; return '<div class="gs-item"><div class="gs-item-h"><b>第 ' + (j + 1) + ' 段</b></div>' + field(game, p.concat('title'), '標題', 'text') + field(game, p.concat('text'), '內容', 'area') + '</div>'; }).join('') + '</details>';
        }).join('') +
        '<button type="button" class="nt-addpl" data-gs="gocast">成員基本資料 ›</button>';
    }
  };

  /* ---------------- 畫面 ---------------- */
  function html(game, id) {
    var s = sec(id); if (!s) return '';
    cur = { game: game, sec: id, fields: [] };
    var st = SS() && SS().state(game);
    if (!st || st.state !== 'ready') return '<p class="nt-help">讀取遊戲內容中…</p>';
    var inner = s.custom ? CUSTOM[s.custom](game) : box('', s.f.map(function (f) { return field(game, f[0], f[1], f[2], f[3], f[4]); }).join(''));
    return '<div class="gs" data-gs-sec="' + esc(id) + '">' + inner + '<button type="button" class="nt-savenums gs-save" data-gs="save">存起來</button></div>';
  }
  // 遊戲類型關掉的功能，那一區的設定不顯示（例：沒有日程就不顯示「日程」）
  function feat(game, k) { if (k === 'hub') return !!((D(game).hub || {}).forms || []).length;   // need: 'hub' = 有主畫面型態的遊戲才出現
    return ((D(game).game || {}).features || {})[k] !== false; }
  function list(group) { return SECTIONS.filter(function (s) { return !s.app && s.grp === group && (!s.need || feat(S.game, s.need)); }); }
  function save(boxEl) {
    var ed; try { ed = edits(boxEl); } catch (e) { A.toast(e.message, 4000); return Promise.resolve(false); }
    if (!ed.length) { A.toast('沒有改到'); return Promise.resolve(false); }
    return SS().setData(cur.game, ed, sec(cur.sec).title).then(function (ok) { if (ok) A.toast('存成草稿了（' + ed.length + ' 項），按「送出」後進遊戲'); return ok; });
  }
  function rerender(boxEl) {
    var id = cur.sec, game = cur.game, host = boxEl.parentNode;
    var y = host.scrollTop, op = [].map.call(boxEl.querySelectorAll('details[open]'), function (d) { return [].indexOf.call(boxEl.querySelectorAll('details'), d); });
    boxEl.outerHTML = html(game, id);
    var nb = host.querySelector('.gs'); if (nb) { var ds = nb.querySelectorAll('details'); op.forEach(function (k) { if (ds[k]) ds[k].open = true; }); }
    host.scrollTop = y;
    try { document.dispatchEvent(new CustomEvent('sort:setsaved', { detail: { game: game, sec: id } })); } catch (e) {}
  }
  /* ---------------- 外觀：預覽（遊戲的 css＋PhoneKit.theme） ---------------- */
  function lookDoc(game) {
    var G = A.GAMES[game], d = D(game), base = A.pagesOf(game), c = (d.cast || [])[0] || {};
    var st = G.story || {}, bg = d.storyBg && !/^(phone|black)/.test(d.storyBg) ? A.imgUrl(game, d.storyBg) : '';
    return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base href="' + esc(base) + '">' +
      (st.fonts || []).map(function (u) { return '<link rel="stylesheet" href="' + esc(u) + '">'; }).join('') +
      (G.css || []).concat(st.css || []).map(function (u) { return '<link rel="stylesheet" href="' + esc(u) + '">'; }).join('') +
      '<style>html,body{background:#1b1b1f;margin:0}.phone{max-height:none}.vn-tools{display:none!important}#title{display:none}body.m-title #title{display:block}body.m-title .vn{display:none}' +
      'body.m-choice .vn-choices{display:flex}body.m-narr .vn-face,body.m-narr .vn-who{display:none}' +
      'body.m-who .vn-text,body.m-narr .vn-text,body.m-who .vn-who{cursor:move;touch-action:none;outline:1px dashed rgba(255,255,255,.55);outline-offset:2px}body.lk-drag *{user-select:none}.vn-face,.vn-choices,.vn-choices *{pointer-events:auto!important;cursor:pointer}.lk-guide{position:absolute;z-index:5;background:#33b5ff;pointer-events:none;display:none}.lk-guide.v{top:-20%;bottom:-20%;width:1px}.lk-guide.h{left:-5%;right:-5%;height:1px}.lk-guide.on{display:block}</style></head><body class="m-who">' +
      '<div class="phone story-full" id="phone"><div class="screens"><section class="home" id="home"></section></div>' +
      '<div class="vn show" id="vn"><div class="vn-bg in" id="vn-bg"' + (bg ? ' style="background-image:url(&quot;' + esc(bg) + '&quot;)"' : '') + '></div>' +
      '<div class="vn-choices" id="vn-choices"><button type="button">去社辦看看</button><button type="button">直接回家</button></div>' +
      '<div class="vn-box done" id="vn-box">' + (c.portrait ? '<img class="vn-face" id="vn-face" alt="" src="' + esc(A.imgUrl(game, c.portrait)) + '">' : '') +
      '<div class="vn-who" id="vn-who">' + esc(c.short || c.name || '名字') + '</div><div class="vn-text" id="vn-text">今天放學一起走吧？我有件事想跟你說。</div><i class="vn-next"></i></div></div>' +
      lookTitle(game) + '</div></body></html>';
  }
  // 標題畫面：和遊戲（js/title.js）一樣的畫面：標題圖＋框裡五個直式按鈕；沒有框 = 遊戲名稱＋直排按鈕
  function lookTitle(game) {
    var d = D(game), t = d.title || {}, bg = t.bg || (d.home || {}).wallpaper || '', bx = t.box, u = bg ? A.imgUrl(game, bg) : '';
    var lab = function (k, def) { return esc(t[k] || def); };
    var btn = function (k, def, dis, extra) { return '<button type="button" class="title-v"' + (dis ? ' disabled' : '') + '>' + lab(k, def) + (extra ? '<small>' + extra + '</small>' : '') + '</button>'; };
    var btns = '<div class="title-btns ' + (t.stack ? 'title-col' : 'title-row') + '">' + btn('btnStart', '開始') + btn('btnCont', '繼續', true) + btn('btnLoad', '讀取') + btn('btnLang', '語言') + btn('btnSound', '音效', false, lab('on', '開')) + '</div>';
    var bu = t.btnImg ? A.imgUrl(game, t.btnImg) : ''; try { if (bu) bu = new URL(bu, location.href).href; } catch (e) {} var ra = 'this.parentNode.style.setProperty(&quot;--tr&quot;,this.naturalWidth+&quot; / &quot;+this.naturalHeight)';
    return '<div class="title-scr show' + (t.fill ? ' title-fill' : '') + (t.stack ? ' title-stack' : '') + '" id="title" style="opacity:1' + (bu ? ';--tbtn:url(&quot;' + esc(bu) + '&quot;)' : '') + '">' + (u ? '<div class="title-blur" style="background-image:url(&quot;' + esc(u) + '&quot;)"></div>' : '') +
      '<div class="title-art"' + (u ? ' style="background-image:url(&quot;' + esc(u) + '&quot;)"' : '') + '>' + (t.fill && u ? '<img class="title-ratio" alt="" src="' + esc(u) + '" onload="' + ra + '">' : '') +
      (bx ? '<div class="title-box" style="left:' + (+bx.left || 0) + '%;top:' + (+bx.top || 0) + '%;width:' + (+bx.width || 0) + '%;height:' + (+bx.height || 0) + '%">' + btns + '</div>' : '') + '</div>' +
      '<div class="title-layer">' + (bx ? '' : '<div class="title-logo"><b>' + lab('name', '標題') + '</b><span>' + lab('subtitle', '') + '</span></div>' + btns.replace(' title-row', '')) + '</div></div>';
  }
  // 表單現在的值 → theme（還沒存也看得到）
  function lookTheme(boxEl) {
    var th = A.clone(D(cur.game).theme || {});
    cur.fields.forEach(function (f, i) {
      if (f.p[0] !== 'theme') return;
      var v = readField(boxEl, i), o = th;
      if (v === undefined) return;
      f.p.slice(1, -1).forEach(function (k) { o = o[k] = (o[k] && typeof o[k] === 'object') ? o[k] : {}; });
      o[f.p[f.p.length - 1]] = v;
    });
    return th;
  }
  function lookPaint(boxEl) {
    if (!boxEl || !cur || cur.sec !== 'look') return;
    var ty = (boxEl.querySelector('[data-look-type]') || {}).value;
    var gi = boxEl.querySelector('.gs-look-img'), gc = boxEl.querySelector('.gs-look-col');
    if (gi) gi.hidden = ty !== 'image'; if (gc) gc.hidden = ty !== 'color';
    var f = document.getElementById('gs-look-pv'), doc = f && f.contentDocument; if (!doc || !doc.body) return;
    var m = (boxEl.querySelector('[data-gs=lookmode].on') || {}).dataset; m = (m && m.m) || 'who';
    doc.body.className = 'm-' + m;
    var bx = doc.getElementById('vn-box'); if (bx) bx.classList.toggle('narration', m === 'narr');
    var TH = window.PhoneKit && window.PhoneKit.theme, game = cur.game;
    if (TH) TH.apply(lookTheme(boxEl), doc, function (p) { return A.imgUrl(game, p); });
    lookDrag(boxEl, doc);
  }
  // 預覽裡直接拖文字、名字 → 寫進「位置」的欄位（%）
  function lookSet(boxEl, path, v) {
    cur.fields.forEach(function (f, i) { if (f.p.join('.') === path) { var el = boxEl.querySelector('[data-gi="' + i + '"]'); if (el) el.value = Math.round(v * 10) / 10; } });
  }
  function lookDrag(boxEl, doc) {
    if (doc.__lkDrag) return; doc.__lkDrag = 1;
    var dr = null;
    doc.addEventListener('pointerdown', function (e) {
      var el = e.target.closest && e.target.closest('.vn-text, .vn-who'); if (!el || !/\bm-(who|narr)\b/.test(doc.body.className)) return;
      var bx = doc.getElementById('vn-box'), R = bx.getBoundingClientRect(), cs = doc.defaultView.getComputedStyle(el);
      var ER = el.getBoundingClientRect(), tx = doc.getElementById('vn-text'), tcs = tx && doc.defaultView.getComputedStyle(tx);
      dr = { k: el.classList.contains('vn-text') ? 'text' : 'who', x: e.clientX, y: e.clientY, W: R.width, H: R.height, l: parseFloat(cs.left) || 0, t: parseFloat(cs.top) || 0, r: parseFloat(cs.right) || 0,
        w: ER.width / R.width * 100, h: ER.height / R.height * 100, oy: (ER.top - R.top) / R.height * 100 - (parseFloat(cs.top) || 0) / R.height * 100, tl: tcs ? (parseFloat(tcs.left) || 0) / R.width * 100 : null };
      lookGuides(doc);
      dr.moved = 0;
      e.preventDefault(); doc.body.classList.add('lk-drag');
      try { el.setPointerCapture(e.pointerId); } catch (er) {}
      var pd = boxEl.querySelector('.gs-look-pos'); if (pd) pd.open = true;
    });
    doc.addEventListener('pointermove', function (e) {
      if (!dr) return; e.preventDefault();
      var dx = e.clientX - dr.x, dy = e.clientY - dr.y, p = 'theme.box.' + dr.k + '.';
      if (!dr.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      dr.moved = 1; lkMoved = 1;
      var L = (dr.l + dx) / dr.W * 100, T = (dr.t + dy) / dr.H * 100, gv = null, gh = null, SN = 1.5;
      // 吸附：左右置中、名字對齊文字左邊、上下置中（藍線 = 對齊了）
      if (Math.abs(L + dr.w / 2 - 50) < SN) { L = 50 - dr.w / 2; gv = 50; }
      else if (dr.k === 'who' && dr.tl != null && Math.abs(L - dr.tl) < SN) { L = dr.tl; gv = dr.tl; }
      var vis = T + dr.oy;   // 畫面上的上緣（名字牌有往上移一點時）
      if (Math.abs(vis + dr.h / 2 - 50) < SN) { T = 50 - dr.h / 2 - dr.oy; gh = 50; }
      lookSet(boxEl, p + 'left', L);
      lookSet(boxEl, p + 'top', T);
      if (dr.k === 'text') lookSet(boxEl, p + 'right', 100 - L - dr.w);
      var g = lookGuides(doc); g.v.classList.toggle('on', gv != null); if (gv != null) g.v.style.left = gv + '%';
      g.h.classList.toggle('on', gh != null); if (gh != null) g.h.style.top = gh + '%';
      lookPaint(boxEl);
    });
    // 點一下（沒拖）：跳到那個東西的設定
    doc.addEventListener('click', function (e) {
      if (lkMoved) { lkMoved = 0; return; }
      var t = e.target, hit = LOOK_HIT.filter(function (x) { return t.closest && t.closest(x[0]); })[0]; if (!hit) return;
      e.preventDefault(); lookJump(boxEl, hit[1], hit[2]);
    }, true);
    ['pointerup', 'pointercancel'].forEach(function (ev) { doc.addEventListener(ev, function () { if (dr) { dr = null; doc.body.classList.remove('lk-drag'); var g = lookGuides(doc); g.v.classList.remove('on'); g.h.classList.remove('on'); } }); });
  }
  var lkMoved = 0;
  // 預覽裡點到的東西 → 對應的設定
  var LOOK_HIT = [['.vn-who', 'theme.colors.name', '名字的顏色（名字牌的底色在「對話框」）'], ['.vn-text', 'theme.font.family', '字型（字的顏色在「顏色」）'], ['.vn-face', 'theme.face.shape', '頭像相框'],
    ['.vn-choices, .title-v, .title-btns', 'theme.choice.radius', '選項按鈕（按鈕顏色在「顏色 → 名字牌、按鈕」）'], ['#vn-box, .vn-box', 'theme.box.type', '對話框樣式'], ['.title-box, .title-scr, #home', 'theme.colors.plate', '顏色']];
  function lookJump(boxEl, path, what) {
    var i = -1; (cur.fields || []).some(function (f, k) { if (f.p.join('.') === path) { i = k; return true; } });
    if (i < 0 || !focusField(boxEl, i)) return;
    A.toast('👉 ' + what, 2500);
  }
  function lookGuides(doc) {
    var bx = doc.getElementById('vn-box'), v = bx.querySelector('.lk-guide.v'), h = bx.querySelector('.lk-guide.h');
    if (!v) { v = doc.createElement('i'); v.className = 'lk-guide v'; bx.appendChild(v); }
    if (!h) { h = doc.createElement('i'); h.className = 'lk-guide h'; bx.appendChild(h); }
    return { v: v, h: h };
  }
  // 對齊按鈕：照預覽裡現在的位置算
  function lookAlign(boxEl, a) {
    var f = document.getElementById('gs-look-pv'), doc = f && f.contentDocument; if (!doc) return;
    var P = 'theme.box.';
    if (a === 'reset') { ['text.left', 'text.right', 'text.top', 'text.height', 'who.left', 'who.width', 'who.top', 'who.height'].forEach(function (k) { cur.fields.forEach(function (fd, i) { if (fd.p.join('.') === P + k) { var el = boxEl.querySelector('[data-gi="' + i + '"]'); if (el) el.value = ''; } }); }); lookPaint(boxEl); return; }
    var mb = (boxEl.querySelector('[data-gs=lookmode].on') || {}).dataset;
    if (!mb || (mb.m !== 'who' && mb.m !== 'narr')) { var bw = boxEl.querySelector('[data-gs=lookmode][data-m=who]'); if (bw) bw.click(); }
    var bx = doc.getElementById('vn-box'), R = bx.getBoundingClientRect(), W = doc.defaultView;
    var tx = doc.getElementById('vn-text'), wh = doc.getElementById('vn-who');
    var pc = function (el, k) { return (parseFloat(W.getComputedStyle(el)[k]) || 0) / R.width * 100; };
    if (a === 'tcenter' && tx) { var m = (pc(tx, 'left') + pc(tx, 'right')) / 2; lookSet(boxEl, P + 'text.left', m); lookSet(boxEl, P + 'text.right', m); }
    if (a === 'wcenter' && wh) lookSet(boxEl, P + 'who.left', 50 - wh.getBoundingClientRect().width / R.width * 50);
    if (a === 'wleft' && wh && tx) lookSet(boxEl, P + 'who.left', pc(tx, 'left'));
    lookPaint(boxEl);
  }
  // 換設計圖：讀圖的寬高（對話框的比例）
  function lookImgSize(boxEl, path, part) {
    var im = new Image(); part = part || 'box';
    im.onload = function () {
      ['w', 'h'].forEach(function (k) { cur.fields.forEach(function (f, i) { if (f.p.join('.') === 'theme.' + part + '.' + k) { var el = boxEl.querySelector('[data-gi="' + i + '"]'); if (el) el.value = k === 'w' ? im.naturalWidth : im.naturalHeight; } }); });
      lookPaint(boxEl);
    };
    im.src = A.imgUrl(cur.game, path);
  }
  document.addEventListener('load', function (e) { if (e.target && e.target.id === 'gs-look-pv') lookPaint(e.target.closest('.gs')); }, true);
  ['input', 'change'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var boxEl = e.target.closest && e.target.closest('.gs[data-gs-sec="look"]'); if (!boxEl) return;
      if (e.target.dataset && e.target.dataset.gsCol != null) {   // 選了顏色：寫進對應的欄位
        var i = e.target.dataset.gsCol, hx = boxEl.querySelector('[data-gi="' + i + '"]'); hx.value = e.target.value; e.target.classList.remove('unset');
        var x = boxEl.querySelector('[data-gs="colx"][data-i="' + i + '"]'); if (x) x.hidden = false;
      }
      lookPaint(boxEl);
    });
  });
  function pickMedia(game, f, kind) {
    // 外觀的設計圖：保留原檔（PNG、WebP 的透明背景不能變成 JPG）
    if (kind === 'img' && f.p[0] === 'theme') return new Promise(function (res) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/webp,image/jpeg,image/gif'; inp.style.display = 'none';
      inp.onchange = function () {
        var fl = (inp.files || [])[0]; inp.remove(); if (!fl) { res(null); return; }
        var ext = (/\.(png|webp|jpe?g|gif)$/i.exec(fl.name) || [])[1];
        if (!ext) { A.toast('要是 PNG、WebP、JPG 或 GIF 圖檔'); res(null); return; }
        if (fl.size > 6 * 1024 * 1024) { A.toast('圖太大（最多 6MB）'); res(null); return; }
        var path = 'images/sort/theme_' + f.p[f.p.length - 1] + '_' + Date.now().toString(36) + '.' + ext.toLowerCase().replace('jpeg', 'jpg');
        A.putBlob(path, fl); res(path);
      };
      document.body.appendChild(inp); inp.click();
    });
    if (kind === 'font') return new Promise(function (res) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.ttf,.otf,.woff,.woff2,font/*'; inp.style.display = 'none';
      inp.onchange = function () {
        var fl = (inp.files || [])[0]; inp.remove(); if (!fl) { res(null); return; }
        var ext = (/\.(ttf|otf|woff2?)$/i.exec(fl.name) || [])[1];
        if (!ext) { A.toast('要是 .ttf、.otf、.woff 或 .woff2 字型檔'); res(null); return; }
        if (fl.size > 25 * 1024 * 1024) { A.toast('字型檔太大（最多 25MB）'); res(null); return; }
        if (fl.size > 8 * 1024 * 1024) A.toast('字型檔有 ' + Math.round(fl.size / 1048576) + 'MB，玩家第一次打開會載比較久（可以先轉成 .woff2 或只留用到的字）', 6000);
        var nm = fl.name.replace(/\.[^.]+$/, '').replace(/[^\w\u4e00-\u9fff-]+/g, '_').slice(0, 40) || 'font';
        var path = 'fonts/sort/' + nm + '_' + Date.now().toString(36) + '.' + ext.toLowerCase();
        A.putBlob(path, fl); res(path);
      };
      document.body.appendChild(inp); inp.click();
    });
    if (kind === 'audio') return new Promise(function (res) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*'; inp.style.display = 'none';
      inp.onchange = function () {
        var fl = (inp.files || [])[0]; inp.remove(); if (!fl) { res(null); return; }
        if (fl.size > 15 * 1024 * 1024) { A.toast('音樂檔太大（最多 15MB）'); res(null); return; }
        var ext = (/\.(\w+)$/.exec(fl.name) || [0, 'mp3'])[1].toLowerCase(), path = 'audio/' + f.p[f.p.length - 1] + '_' + Date.now().toString(36) + '.' + ext;
        A.putBlob(path, fl); res(path);
      };
      document.body.appendChild(inp); inp.click();
    });
    return A.pickMedia(game, 'set_' + f.p.join('_'), { video: kind === 'video', multiple: false }).then(function (ms) { return ms && ms[0] && (kind === 'video' || !ms[0].video) ? ms[0].path : null; });
  }
  function click(e) {
    var b = e.target.closest('[data-gs]'); if (!b) return;
    var boxEl = b.closest('.gs'); if (!boxEl || !cur) return;
    var a = b.dataset.gs, game = cur.game;
    if (a === 'chip') { b.classList.toggle('on'); return; }
    if (a === 'colx') { var hx = boxEl.querySelector('[data-gi="' + b.dataset.i + '"]'); hx.value = ''; b.hidden = true; var ci = boxEl.querySelector('[data-gs-col="' + b.dataset.i + '"]'); if (ci) ci.classList.add('unset'); lookPaint(boxEl); return; }
    if (a === 'lookal') { lookAlign(boxEl, b.dataset.a); return; }
    if (a === 'lookmode') { boxEl.querySelectorAll('[data-gs=lookmode]').forEach(function (x) { x.classList.toggle('on', x === b); }); lookPaint(boxEl); return; }
    if (a === 'lookreset') {
      A.confirmPop('外觀全部改回遊戲原本的樣子？（上傳的圖、字型檔不會刪）', '改回原本', true).then(function (y) { if (y) SS().setData(game, [{ path: ['theme'], value: {}, pretty: true }], '外觀').then(function (ok) { if (ok) { A.toast('改回原本了（草稿）'); rerender(boxEl); } }); });
      return;
    }
    if (a === 'pass') { b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); var pc = b.parentNode.parentNode.querySelector('.gs-passcode'); if (pc) { pc.hidden = b.dataset.v === 'birthday'; if (!pc.hidden) pc.focus(); } return; }
    if (a === 'save') { save(boxEl).then(function (ok) { if (ok) rerender(boxEl); }); return; }
    if (a === 'pick') {
      var i = +b.dataset.i, f = cur.fields[i];
      pickMedia(game, f, f.t).then(function (path) {
        if (!path) return;
        boxEl.querySelector('[data-gi="' + i + '"]').value = path;
        if (f.t === 'font') { boxEl.querySelector('[data-gi-m="' + i + '"]').textContent = path.split('/').pop(); var fs = boxEl.querySelector('[data-look-family]'); if (fs) fs.value = 'file'; }
        else boxEl.querySelector('[data-gi-m="' + i + '"]').firstChild.outerHTML = media(game, path, f.t);
        if (f.p[0] === 'theme' && (f.p[1] === 'box' || f.p[1] === 'choice') && f.p[2] === 'image') lookImgSize(boxEl, path, f.p[1]);
        lookPaint(boxEl);
        A.toast('換好了，按「存起來」');
      });
      return;
    }
    if (a === 'gocast') { var sh = b.closest('.gs-sheet'); if (sh) { sh.remove(); document.body.classList.remove('noscroll'); } openTab('cast'); return; }
    // 下面這些會馬上存（加、刪、換順序）
    var d = D(game);
    if (a === 'iconup') {
      var ic = A.clone((d.home || {}).icons || []), k = +b.dataset.i, x = ic[k]; ic[k] = ic[k - 1]; ic[k - 1] = x;
      SS().setData(game, [{ path: ['home', 'icons'], value: ic, pretty: true }], '主畫面').then(function (ok) { if (ok) { A.toast('換好順序了（存成草稿）'); rerender(boxEl); } });
      return;
    }
    if (a === 'phchat') {
      var mid = b.dataset.m, ph0 = A.clone(((d.phones || {})[mid]) || {}), fr = ((ph0.kakao || {}).friends || []);
      // 照片、影片、語音寫成 [照片] [影片] [語音]（存回去時照順序接回原本那則）；「-- 9月1日 --」= 日期；時間、其他設定沒改那句就留著
      var MK = function (m) { return m.image ? '[照片]' : m.video ? '[影片]' : m.voice ? '[語音]' : null; };
      var txt = fr.map(function (r) { return '# ' + r.name + '\n' + (r.messages || []).map(function (m) { return m.date ? '-- ' + m.date + ' --' : (m.from === 'me' ? '我' : r.name) + '：' + (MK(m) || m.text || ''); }).join('\n'); }).join('\n\n');
      A.ask('KakaoTalk 聊天', [{ key: 't', type: 'textarea', label: '「# 名字」開一個聊天室，下面一行一句：「我：…」是手機主人說的，其他是對方說的。「-- 9月1日 --」= 日期；[照片] [影片] [語音] 是原本傳的檔案（照片要新增請到「手機」分頁換手機後加）', value: txt, placeholder: '# 媽媽\n媽媽：回家吃飯嗎\n我：不了' }]).then(function (r) {
        if (!r) return;
        var out = [], cur = null;
        String(r.t || '').split('\n').forEach(function (ln) {
          ln = ln.trim(); if (!ln) return;
          if (ln[0] === '#') { cur = { id: 'ph_' + mid + '_' + (out.length + 1), name: ln.replace(/^#+\s*/, '') || '聊天', messages: [] }; out.push(cur); return; }
          if (!cur) { cur = { id: 'ph_' + mid + '_1', name: '聊天', messages: [] }; out.push(cur); }
          var dm = /^-{2,}\s*(.+?)\s*-{2,}$/.exec(ln); if (dm) { cur.messages.push({ date: dm[1] }); return; }
          var mm = ln.match(/^([^：:]{1,12})[：:]\s*(.*)$/), me = mm && /^(我|me)$/i.test(mm[1].trim());
          cur.messages.push({ from: me ? 'me' : 'them', text: mm ? mm[2] : ln });
        });
        var old = fr; out.forEach(function (o) {
          var o0 = old.filter(function (x) { return x.name === o.name; })[0]; if (!o0) return;
          Object.keys(o0).forEach(function (k) { if (k !== 'messages' && k !== 'id') o[k] = o0[k]; }); o.id = o0.id;
          var om = (o0.messages || []).slice(), used = {};
          o.messages = o.messages.map(function (m) {
            if (m.date) return m;
            var mk = /^\[(照片|影片|語音)\]$/.exec(m.text || ''), j = -1;
            for (var i = 0; i < om.length && j < 0; i++) if (!used[i] && !om[i].date && (mk ? MK(om[i]) === m.text : !MK(om[i]) && om[i].text === m.text && (om[i].from === 'me') === (m.from === 'me'))) j = i;
            if (j < 0) return mk ? null : m;   // 新寫的 [照片] 沒有檔案 → 不放
            used[j] = 1; return Object.assign({}, om[j], { from: m.from === 'me' ? 'me' : (om[j].from === 'me' ? 'them' : om[j].from) });
          }).filter(Boolean);
        });
        SS().setData(game, [{ path: ['phones', mid, 'kakao', 'friends'], value: out, pretty: true }], '成員的手機').then(function (ok) { if (ok) rerender(boxEl); });
      });
      return;
    }
    if (a === 'dlrm' || a === 'dladd') {
      var dl = A.clone((d.plan || {}).dayLabels || {});
      var put = function () { return SS().setData(game, [{ path: ['plan', 'dayLabels'], value: dl, pretty: true }], '日程').then(function (ok) { if (ok) rerender(boxEl); }); };
      if (a === 'dlrm') { delete dl[b.dataset.k]; put(); return; }
      A.ask('日期畫面的小字', [{ key: 'd', label: '哪一天', type: 'date', value: '' }, { key: 't', label: '小字（例：開學日）', value: '' }]).then(function (r) { if (r && r.d && r.t.trim()) { dl[r.d.slice(5)] = r.t.trim(); put(); } });
      return;
    }
    if (a === 'spopen') { if (SS().openSceneAt) SS().openSceneAt(game, b.dataset.k, 0); return; }
    if (a === 'epcond') {
      var eid = b.dataset.e, ei = +b.dataset.i, ep = A.clone(((d.endings || {})[eid].epilogues || [])[ei]);
      Promise.resolve(SS().kk.condEdit(game, ep['if'])).then(function (nc) { if (nc === null) return; if (nc === undefined) delete ep['if']; else ep['if'] = nc;
        SS().setData(game, [{ path: ['endings', eid, 'epilogues', ei], value: ep }], '結局').then(function (ok) { if (ok) rerender(boxEl); }); });
      return;
    }
    if (a === 'gtpreset') {
      if (b.dataset.k === 'one') {
        var icons = ((d.home || {}).icons || []).map(function (a) { return [a.id, a.label || a.id]; });
        A.ask('單一 App 作品', [{ key: 'a', label: '整個遊戲只有哪個 App', type: 'select', value: (d.game || {}).singleApp || (icons[0] || [''])[0], options: icons }], '套用').then(function (r) {
          if (!r || !r.a) return;
          SS().setData(game, [{ path: ['game', 'features'], value: { player: false, alarm: false, lock: false, story: false, days: false, plan: false, stats: false } }, { path: ['game', 'singleApp'], value: r.a }], '遊戲類型').then(function (ok) { if (ok) { rerender(boxEl); if (A.refreshTop) A.refreshTop(); A.toast('套用了（存成草稿）。破關條件在下面設'); } });
        });
        return;
      }
      var PRE = { phone: { player: false, alarm: false, story: false, days: false, plan: false, stats: false }, short: { plan: false, stats: false }, full: {} };
      var fs = PRE[b.dataset.k] || {};
      SS().setData(game, [{ path: ['game', 'features'], value: fs }].concat((d.game || {}).singleApp ? [{ path: ['game', 'singleApp'], value: '' }] : []), '遊戲類型').then(function (ok) { if (ok) { rerender(boxEl); if (A.refreshTop) A.refreshTop(); A.toast('套用了（存成草稿）'); } });
      return;
    }
    if (a === 'cdfx') {
      var c0 = A.clone(d.countdown || {});
      Promise.resolve(SS().kk.fxEdit(game, c0.effects || {})).then(function (e) {
        if (e === null) return;
        if (e === undefined || !Object.keys(e).length) delete c0.effects; else c0.effects = e;
        SS().setData(game, [{ path: ['countdown'], value: c0 }], '全域倒數').then(function (ok) { if (ok) rerender(boxEl); });
      });
      return;
    }
    if (a === 'gtfinish') {
      var f0 = A.clone((d.game || {}).finish || {});
      Promise.resolve(SS().kk.condEdit(game, f0['if'])).then(function (nc) {
        if (nc === null) return;
        if (nc === undefined) delete f0['if']; else f0['if'] = nc;
        if (!f0.ending) { var e0 = Object.keys(d.endings || {})[0]; if (e0) f0.ending = e0; }
        SS().setData(game, [{ path: ['game', 'finish'], value: f0 }], '結束條件').then(function (ok) { if (ok) rerender(boxEl); });
      });
      return;
    }
    if (a === 'cdadd') {
      A.ask('新增命名條件', [{ key: 'n', label: '名字（例：第一次覺醒後的晚上）', value: '' }], '下一步：設條件').then(function (r) {
        if (!r || !String(r.n).trim()) return;
        Promise.resolve(SS().kk.condEdit(game, undefined)).then(function (nc) { if (nc == null) return; SS().kk.newCond(game, String(r.n).trim(), nc).then(function (id) { if (id) rerender(boxEl); }); });
      });
      return;
    }
    if (a === 'cdedit' || a === 'cdrm') {
      var cs = A.clone(d.conds || {}), ck = b.dataset.k;
      var putC = function () { return SS().setData(game, [{ path: ['conds'], value: cs, pretty: true }], '命名條件').then(function (ok) { if (ok) rerender(boxEl); }); };
      if (a === 'cdrm') { A.confirmPop('刪掉「' + (cs[ck].name || '命名條件') + '」？用到它的地方會變成永遠不成立', '刪掉', true).then(function (y) { if (y) { delete cs[ck]; putC(); } }); return; }
      Promise.resolve(SS().kk.condEdit(game, cs[ck]['if'])).then(function (nc) { if (nc === null) return; if (nc === undefined) delete cs[ck]['if']; else cs[ck]['if'] = nc; putC(); });
      return;
    }
    if (a === 'tpladd') {
      var tp = TPLS.filter(function (x) { return x.id === b.dataset.k; })[0]; if (!tp) return;
      A.confirmPop('加入「' + tp.title + '」？', '加入').then(function (y) {
        if (!y) return;
        var r = tplEdits(game, tp);
        SS().setData(game, r.edits, '片段範本').then(function (ok) { if (ok) A.toast('加好了（草稿）：' + r.summary + (r.finish ? '；破關條件也設好了' : '；破關條件沒改（原本已經有）'), 7000); });
      });
      return;
    }
    if (/^rl/.test(a)) {
      var rl = A.clone(d.rules || []), ri = +b.dataset.i;
      var putR = function () { return SS().setData(game, [{ path: ['rules'], value: rl, pretty: true }], '規則').then(function (ok) { if (ok) rerender(boxEl); }); };
      if (a === 'rlup') { var t = rl[ri]; rl[ri] = rl[ri - 1]; rl[ri - 1] = t; putR(); return; }
      if (a === 'rlrm') { window.SORT_GRAPH.confirmDel(game, '刪掉「' + (rl[ri].name || '這條規則') + '」？', { rule: rl[ri].id }).then(function (y) { if (y) { rl.splice(ri, 1); putR(); } }); return; }
      if (a === 'rlif') { Promise.resolve(SS().kk.condEdit(game, rl[ri]['if'])).then(function (nc) { if (nc === null) return; if (nc === undefined) delete rl[ri]['if']; else rl[ri]['if'] = nc; putR(); }); return; }
      if (a === 'rldo') { Promise.resolve(SS().kk.fxEdit(game, rl[ri]['do'])).then(function (fx) { if (fx === null) return; if (fx === undefined) delete rl[ri]['do']; else rl[ri]['do'] = fx; putR(); }); return; }
      if (a === 'rlwhen') { whenEdit(game, rl[ri]).then(function (w) { if (!w) return; rl[ri].when = w.when; if (w['if']) rl[ri]['if'] = w['if']; putR(); }); return; }
      if (a === 'rladd') {
        whenEdit(game, null).then(function (w) {
          if (!w) return;
          var n = 1; rl.forEach(function (x) { var m = /^r(\d+)$/.exec(x.id || ''); if (m && +m[1] >= n) n = +m[1] + 1; });
          var nr = { id: 'r' + n, name: whenSummary(game, w.when).slice(0, 24), when: w.when }; if (w['if']) nr['if'] = w['if'];
          A.toast('下一步：要做什麼（點「手機動作」可以傳訊息、來電、讓 App 出現…）', 5000);
          Promise.resolve(SS().kk.fxEdit(game, {})).then(function (fx) { if (fx) nr['do'] = fx; rl.push(nr); putR(); });
        });
      }
      return;
    }
    if (a === 'varadd' || a === 'varrm') {
      var vl = A.clone(d.vars || []);
      var putV = function () { return SS().setData(game, [{ path: ['vars'], value: vl, pretty: true }], '自訂數值').then(function (ok) { if (ok) rerender(boxEl); }); };
      if (a === 'varrm') { var vx = vl[+b.dataset.i]; window.SORT_GRAPH.confirmDel(game, '刪掉「' + (vx.name || vx.id) + '」？', { v: vx.id }).then(function (y) { if (y) { vl.splice(+b.dataset.i, 1); putV(); } }); return; }
      A.ask('新增自訂數值', [{ key: 'n', label: '名字（例：拒接次數、信任度）', value: '' }, { key: 's', label: '一開始是多少', type: 'number', signed: true, value: '0' }, { key: 'note', label: '用途（只給自己看，可以空白）', value: '' }], '新增').then(function (r) {
        if (!r || !String(r.n).trim()) return;
        var n = 1; vl.forEach(function (v) { var m = /^v(\d+)$/.exec(v.id || ''); if (m && +m[1] >= n) n = +m[1] + 1; });
        var nv = { id: 'v' + n, name: String(r.n).trim() }; if (+r.s) nv.start = +r.s; if (String(r.note || '').trim()) nv.note = String(r.note).trim();
        vl.push(nv); putV();
      });
      return;
    }
    if (a === 'spcond' || a === 'sprm' || a === 'sprep') {
      var spl = A.clone((d.plan || {}).specials || []), si = +b.dataset.i;
      var putS = function () { return SS().setData(game, [{ path: ['plan', 'specials'], value: spl, pretty: true }], '日程特別劇情').then(function (ok) { if (ok) rerender(boxEl); }); };
      if (a === 'sprep') { if (spl[si].repeat) delete spl[si].repeat; else spl[si].repeat = true; putS(); if (spl[si].repeat && !(spl[si]['if'] || {}).every) A.toast('可以重複：看過也會再播。建議條件加「隨機・可以重複」，不然每次去都會播', 6000); return; }
      if (a === 'sprm') { A.confirmPop('拿掉這段特別劇情？（劇情本身不會刪，只是不會再播）', '拿掉', true).then(function (y) { if (y) { spl.splice(si, 1); putS(); } }); return; }
      Promise.resolve(SS().kk.condEdit(game, spl[si]['if'])).then(function (nc) { if (nc === null) return; if (nc === undefined) delete spl[si]['if']; else spl[si]['if'] = nc; putS(); });
      return;
    }
    if (a === 'hidrm' || a === 'hidadd') {
      var hid = (d.hideScenes || []).slice();
      var putH = function () { return SS().setData(game, [{ path: ['hideScenes'], value: hid, pretty: true }], '隱藏的劇情').then(function (ok) { if (ok) rerender(boxEl); }); };
      if (a === 'hidrm') { hid = hid.filter(function (k) { return k !== b.dataset.k; }); putH(); return; }
      var st = SS().state(game), ks = st ? Object.keys(st.scenes || {}).filter(function (k) { return hid.indexOf(k) < 0; }) : [];
      var nm = function (k) { return SS().kk.sceneTitle(game, k); };
      ks.sort(function (x, y) { return nm(x) < nm(y) ? -1 : 1; });
      A.menu('隱藏哪一段？', ks.map(function (k) { return { label: nm(k), value: k }; })).then(function (k) { if (k) { hid.push(k); putH(); } });
    }
  }
  document.addEventListener('click', click);

  // 設定分頁：打開某一區（成員基本資料…）
  function openTab(id) { if (window.SORT_NOTES && window.SORT_NOTES.open) window.SORT_NOTES.open('set:' + id); }
  // 手機模擬器點「設定」App：整頁表單蓋在上面
  function openSheet(game, id) {
    return Promise.resolve(SS().load(game)).then(function () {
      var el = document.createElement('div'); el.className = 'cs gs-sheet';
      el.innerHTML = '<div class="cs-bg" data-gsx="close"></div><div class="cs-card"><div class="cs-head"><button type="button" data-gsx="close">關閉</button><b>' + esc(sec(id).title) + '</b><span class="cq-sp"></span></div><div class="cs-body">' + html(game, id) + '</div></div>';
      document.body.appendChild(el); document.body.classList.add('noscroll');
      el.addEventListener('click', function (e) { if (e.target.closest('[data-gsx="close"]')) { el.remove(); document.body.classList.remove('noscroll'); } });
    });
  }

  /* ---------------- 找設定：每一個欄位的索引（搜尋、跳到那一格、改過的） ---------------- */
  var IDX = {};
  function valText(f) {
    var v = f.v0, t = f.t;
    if (t === 'check') return v ? '開' : '關';
    if (t === 'uncheck') return v ? '關' : '開';
    if (t === 'checkon') return v === false ? '關' : '開';
    if (v == null || v === '') return t === 'numx' || t === 'color' || t === 'select' ? '原本' : '沒有';
    if (t === 'select') { var o = (f.opts || []).filter(function (x) { return String(x[0]) === String(v); })[0]; return o ? o[1] : String(v); }
    if (t === 'chips') { var on = [].concat(v).map(String); return (f.opts || []).filter(function (x) { return on.indexOf(String(x[0])) >= 0; }).map(function (x) { return x[1]; }).join('、') || '沒有'; }
    if (t === 'img' || t === 'video' || t === 'audio' || t === 'font') return String(v).split('?')[0].split('/').pop();
    if (t === 'sec') return Math.round(v / 100) / 10 + ' 秒';
    if (t === 'pass') return v === 'birthday' ? '玩家生日' : String(v);
    if (Array.isArray(v)) return v.join(', ');
    if (typeof v === 'object') return '';
    return String(v).replace(/\s+/g, ' ').slice(0, 60);
  }
  function words(el) { var t = [], w = el.ownerDocument.createTreeWalker(el, 4); while (w.nextNode()) { var v = w.currentNode.nodeValue.trim(); if (v) t.push(v); } return t.join(' ').replace(/\s+/g, ' '); }
  function index(game) {
    var st = SS() && SS().state(game); if (!st || st.state !== 'ready') return [];
    var k = String(st.data && st.data.text || '').length + ':' + (A.simple ? A.simple() : '') + ':' + JSON.stringify(D(game).game && D(game).game.features || {});
    var t0 = st.data && st.data.text;
    if (IDX[game] && IDX[game].t === t0 && IDX[game].k === k) return IDX[game].list;
    var save = cur, out = [], DP = new DOMParser();
    SECTIONS.forEach(function (s) {
      if (s.app || (s.need && !feat(game, s.need))) return;
      out.push({ kind: 'sec', sec: s.id, title: s.title, small: s.small || '' });
      if (s.link) return;
      var h; try { h = html(game, s.id); } catch (e) { return; }
      var fs = cur.fields, doc = DP.parseFromString('<div>' + h + '</div>', 'text/html');
      fs.forEach(function (f, i) {
        if (f.label == null) return;
        var el = doc.querySelector('[data-gi="' + i + '"]'), bx = el && el.closest('.nt-box'), bt = bx && bx.querySelector('.nt-st-h');
        var dt = el && el.closest('details'), ds = dt && dt.querySelector('summary');
        var bn = bt ? (bt.firstChild && bt.firstChild.nodeType === 3 ? bt.firstChild.textContent : bt.textContent) : '';
        var where = [bn, ds ? words(ds).slice(0, 30) : ''].filter(Boolean);
        out.push({ kind: 'field', sec: s.id, title: s.title, i: i, p: f.p, t: f.t, label: f.label, hint: f.hint, where: where.join(' › '), val: valText(f), v0: f.v0 });
      });
    });
    cur = save;
    IDX[game] = { t: t0, k: k, list: out };
    return out;
  }
  // 搜尋：頁面名稱、欄位名稱、說明、現在的值；空白分開 = 都要有
  function search(game, q) {
    var ws = String(q || '').toLowerCase().split(/\s+/).filter(Boolean); if (!ws.length) return [];
    var L = index(game), hit = function (txt) { txt = txt.toLowerCase(); return ws.every(function (w) { return txt.indexOf(w) >= 0; }); };
    var secs = L.filter(function (x) { return x.kind === 'sec' && hit(x.title + ' ' + x.small); });
    var fields = L.filter(function (x) { return x.kind === 'field' && hit(x.label + ' ' + x.hint + ' ' + x.where + ' ' + x.title + ' ' + x.val); });
    // 頁面名稱 → 欄位名稱 → 其他欄位 → 只有說明對到的頁面
    var rank = function (x) { return x.kind === 'sec' ? (hit(x.title) ? 0 : 3) : hit(x.label) ? 1 : 2; };
    return secs.concat(fields).map(function (x, i) { return [rank(x), i, x]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (r) { return r[2]; });
  }
  // 和遊戲現在用的（送出前）比，哪些欄位改過了 → [索引裡的欄位]
  function changed(game) {
    if (!SS() || !SS().origSite) return Promise.resolve([]);
    return SS().origSite(game).then(function (o) {
      if (!o) return [];
      return index(game).filter(function (x) { return x.kind === 'field' && !same(at(o, x.p), x.v0 === undefined ? undefined : x.v0); });
    }).catch(function () { return []; });
  }
  // 開頁面後捲到某一格、閃一下（收起來的先打開）
  function focusField(boxEl, i) {
    var el = boxEl && boxEl.querySelector('[data-gi="' + i + '"]'); if (!el) return false;
    for (var d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    var row = el.closest('.nt-num, .nt-field, .gs-row') || el;
    row.scrollIntoView({ block: 'center' });
    boxEl.querySelectorAll('.gs-flash').forEach(function (x) { x.classList.remove('gs-flash'); }); void row.offsetWidth; row.classList.add('gs-flash');
    setTimeout(function () { row.classList.remove('gs-flash'); }, 1700);
    return true;
  }
  window.SORT_SET = { whenSummary: whenSummary, puzzlesOf: puzzlesOf, WHEN_FLAGS: WHEN_FLAGS, flagItems: flagItems, sections: SECTIONS, sec: sec, list: list, html: html, index: index, search: search, changed: changed, focusField: focusField, valText: valText, openSheet: openSheet, _edits: function (boxEl) { return edits(boxEl); } };
})();
