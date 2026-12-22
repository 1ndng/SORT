/* =========================================================
 * 短篇範本：一鍵開一個只有一天的新遊戲
 *   做法：拿 RIIIIZE 現在的程式（手機、劇情、結局…）當底，設定檔（data.js）的內容全部清空，
 *        換成新的遊戲名稱、成員、日期，再放一段「那一天」的劇情和一個結局
 *   SORT：⚙ → 遊戲 → 「開一個短篇遊戲」；先在 GitHub 建一個空的 repo（token 要能寫它）
 *   這個檔案在瀏覽器（window.SORT_SHORT）和 Node（require）都能用
 * ========================================================= */
(function (root) {
  'use strict';

  // 要從 RIIIIZE 複製過去的檔案（程式、樣式、字型、App 圖示、對話框）；照片、音樂、影片、劇情不複製
  var COPY = [
    '.nojekyll', 'index.html',
    'css/apps.css', 'css/notes.css', 'css/photos.css', 'css/schedule.css', 'css/settings.css', 'css/story.css', 'css/style.css', 'css/theme.css', 'css/x.css', 'css/hub.css', 'css/mini.css',
    'fonts/JiangChengJieXingTi-sub.woff2', 'fonts/KaiseiDecol-Regular.woff2', 'fonts/UoqMunThenKhung-sub.woff2',
    'images/default_avatar.png', 'images/placeholder.jpg', 'images/ui/dialog-box.webp', 'images/ui/dialog-narration.webp',
    'images/icon_insta.png', 'images/icon_kakao.png', 'images/icon_notes.png', 'images/icon_photos.png', 'images/icon_settings.png', 'images/icon_x.png', 'images/icon_forum.png',
    'images/icon_phone.png', 'images/icon_sms.png', 'images/icon_map.png', 'images/icon_music.png', 'images/icon_browser.png', 'images/icon_shop.png', 'images/icon_items.png',
    'js/app.js', 'js/bgm.js', 'js/desktop.js', 'js/ending.js', 'js/engine-host.js', 'js/errlog.js', 'js/tester.js', 'js/game.js', 'js/intro.js', 'js/lang.js', 'js/photo-save.js',
    'js/plan.js', 'js/react.js', 'js/sort-merge.js', 'js/rules.js', 'js/story-load.js', 'js/story.js', 'js/title.js', 'js/hub.js', 'js/mini.js', 'js/vendor/opencc-t2cn.js',
    'js/apps/kakao.js', 'js/apps/kakaocall.js', 'js/apps/settings.js', 'js/apps/x.js',
    'js/engine/kit.js', 'js/engine/notes.js', 'js/engine/photos.js', 'js/engine/forum.js',
    'js/engine/phone.js', 'js/engine/sms.js', 'js/engine/map.js', 'js/engine/music.js', 'js/engine/browser.js', 'js/engine/shop.js', 'js/engine/items.js', 'js/engine/custom.js', 'js/engine/theme.js'
  ];
  var BINARY = /\.(png|jpe?g|webp|gif|woff2?|mp3|mp4)$/i;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* 設定檔：RIIIIZE 的 SITE_DATA（D0）→ 新遊戲的 SITE_DATA
   *   opts = { name, sub, date: "2026-03-14", cast: [{ name, short }], player: "我" } */
  function makeData(D0, opts) {
    var D = clone(D0), date = opts.date, md = date.slice(5);
    var cast = (opts.cast || []).filter(function (c) { return c && c.name; }).map(function (c, i) {
      return { id: 'm' + (i + 1), no: i + 1, name: c.name, short: c.short || c.name, emoji: '', birthday: '', activities: [], avatar: 'images/default_avatar.png' };
    });
    D.cast = cast;
    D.profiles = {}; D.posters = []; D.reactions = []; D.clues = {}; D.scenes = {}; D.story = []; D.hideScenes = [];
    D.introVideos = {}; delete D.introVideo;
    D.title = { name: opts.name, subtitle: opts.sub || '', bg: 'images/ui/title.jpg' };
    D.storyBg = '';
    // 日程（社團、打工…）：短篇不用
    D.plan = { activities: [], weekdays: {}, perWeek: 0, meet: {}, meetGain: 0, specials: [], gift: false };   // gift: false = 14 日不送禮
    D.endings = { end: { title: 'END', text: '', scene: 'ending', after: 'explore' } };
    D.endingText = { end: '' };
    var G = D.game || {};
    D.game = { version: '0.1.0', startDate: date, endDate: date, saveSlots: G.saveSlots || 10, debug: false, hideCollect: true, hidePeopleStats: true, pairBlock: false, music: {}, sounds: {} };
    Object.keys(G).forEach(function (k) { if (/Label$|Title$|Text$|text$/.test(k) && typeof G[k] === 'string') D.game[k] = G[k]; });
    // 類型：phone = 純手機解謎（沒有對話框、不分天、不問名字）；其他 = 短篇劇情（沒有日程、好感度）
    D.game.features = opts.type === 'phone' ? { player: false, alarm: false, story: false, days: false, plan: false, stats: false } : { plan: false, stats: false };
    D.lock = Object.assign({}, D0.lock || {}, { wallpaper: 'images/wallpaper.jpg' });
    if (opts.type === 'phone') D.lock.passcode = opts.passcode || '0000';   // 沒有玩家生日：密碼直接寫（解謎的第一關）
    D.home = Object.assign({}, D0.home || {}, { wallpaper: 'images/wallpaper.jpg', calendar: { events: [] } });
    // IG：只留玩家自己的帳號（名字、頭貼開場時換成玩家的）
    var I = D.instagram || {};
    ['posts', 'reposts', 'highlights', 'story', 'following', 'closeFriendsList', 'otherAccounts', 'searchOnlyAccounts'].forEach(function (k) { if (I[k] != null) I[k] = []; });
    I.bio = []; I.followersCount = 0; I.followingCount = 0; delete I.cast;
    I.username = I.defaultAccount = 'me'; I.name = opts.player || '我';
    // X：只留玩家自己
    D.x = { me: 'me', accounts: [{ handle: 'me', name: opts.player || '我', avatar: 'images/default_avatar.png' }], tweets: [] };
    D.photos = Object.assign({}, D0.photos || {}, { photos: [], albums: [] });
    D.notes = { passcode: '0000', notes: [] };
    if (D.forum) D.forum = { name: (D0.forum || {}).name || 'RCARD', posts: [] };
    // 電話、訊息、地圖、音樂、瀏覽器、購物：內容清空（App 圖示照 RIIIIZE，一開始隱藏）
    ['phone', 'sms', 'map', 'music', 'browser', 'shop', 'items', 'customApps'].forEach(function (k) { delete D[k]; });
    // KakaoTalk：每位成員一個聊天室
    var K = D.kakao || {};
    K.live = []; K.incoming = []; K.dayChats = []; K.shareReplies = {}; K.groups = [];
    K.friends = cast.map(function (c) { return { id: c.id, cast: c.id, name: c.name, status: '', unread: 0, messages: [], replies: [], defaultReply: [] }; });
    return D;
  }

  // 那一天的劇情：開場（解鎖手機後）、早上、晚上（播完進入結局）
  function storyText(opts) {
    var md = opts.date.slice(5), who = ((opts.cast || [])[0] || {}).name ? 'm1' : 'me';
    var S = {
      story: [
        { date: md, phase: 'morning', scene: 'day_morning' },
        { date: md, phase: 'night', scene: 'day_night' }
      ],
      scenes: {
        intro_wake: [{ bg: 'phone-dim' }, { text: '（開場：解鎖手機之後的第一段話。在 SORT 的「劇情」改這裡。）' }],
        intro_end: [{ bg: 'phone-dim' }, { text: '（打開 App 之後：故事開始。）' }],
        day_morning: [{ text: '（早上：這一天的第一段劇情。）' }, { who: who, text: '早安！' },
          { choices: [{ text: '早安', effects: { aff: { m1: 1 } } }, { text: '……', effects: {} }] }],
        day_night: [{ text: '（晚上：這一天的最後一段劇情。播完進入結局。）' }, { ending: 'end' }],
        ending: [{ text: '（結局的劇情。）' }]
      }
    };
    return '/* ' + opts.name + '：那一天（' + opts.date + '）的劇情。在 SORT 的「劇情」改；格式見 data.js 的註解 */\n' +
      'RIIIZE_ADD(' + JSON.stringify(S, null, 2) + ');\n';
  }

  function dataText(D, opts) {
    return '/* =========================================================\n' +
      ' * ' + opts.name + '（SORT 短篇範本做的遊戲）\n' +
      ' *   程式和 RIIIIZE 一樣；設定的寫法可以參考 RIIIIZE 的 js/data.js 裡的註解\n' +
      ' *   大部分內容都可以在 SORT 改：手機模擬、劇情、月曆、設定\n' +
      ' * ========================================================= */\n' +
      'window.SITE_DATA = ' + JSON.stringify(D, null, 2) + ';\n\n' +
      '/* js/story/ 的劇情檔用這個把內容併進 SITE_DATA */\n' +
      'function RIIIZE_ADD(part) {\n' +
      '  var D = window.SITE_DATA;\n' +
      '  if (part.scenes) Object.keys(part.scenes).forEach(function (k) { D.scenes[k] = part.scenes[k]; });\n' +
      '  if (part.story) D.story = D.story.concat(part.story);\n' +
      '  if (part.dayChats) D.kakao.dayChats = D.kakao.dayChats.concat(part.dayChats);\n' +
      '  if (part.tweets) D.x.tweets = D.x.tweets.concat(part.tweets);\n' +
      '  if (part.specials) D.plan.specials = (D.plan.specials || []).concat(part.specials);\n' +
      '}\n' +
      'var RIIIZE_STORY_FILES = ["day"];\n';
  }

  function config(base, opts) {
    var c = clone(base || {});
    c.id = opts.id; c.name = opts.name; c.pages = opts.pages;
    delete c._說明;
    return JSON.stringify(Object.assign({ '_說明': 'SORT 編輯器讀這個檔案來認識這個遊戲（格式說明在 SORT 的 README）' }, c), null, 2) + '\n';
  }

  // index.html：標題換成新遊戲的名字
  function indexHtml(html, opts) {
    return String(html).replace(/<title>[^<]*<\/title>/, '<title>' + opts.name.replace(/[<&]/g, '') + '</title>');
  }

  var API = { COPY: COPY, BINARY: BINARY, makeData: makeData, storyText: storyText, dataText: dataText, config: config, indexHtml: indexHtml };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SORT_SHORT = API;
})(typeof window !== 'undefined' ? window : this);
