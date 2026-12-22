/* =========================================================
 * SORT：快速整理文字、照片，放進 RIIIIZE（和之後用 sort.config.json 加進來的遊戲）
 *   ・手機模擬器（js/sim.js）：和遊戲一模一樣的畫面，直接點上面的東西修改
 *   ・清單：全部內容，可以搜尋、篩選；點一筆打開「詳細設定」
 *   ・修改都先存成草稿（這台裝置的瀏覽器裡，照片也是），按「送出」才一次上傳到 GitHub
 *   遊戲的 js/sort-data.js（window.SORT_ITEMS）= 這裡整理的所有內容；遊戲的 js/sort-merge.js 把它併進遊戲
 * ========================================================= */
(function () {
  'use strict';

  /* ---------------- 設定 ---------------- */
  // 遊戲：每個遊戲 repo 放一個 sort.config.json 介紹自己（格式見 README）；這裡是讀不到時的預設
  var BUILTIN = {
    '1ndng/RiiiiZE': { id: 'riiiize', name: 'RIIIIZE', pages: 'https://1ndng.github.io/RiiiiZE/', apps: ['ig', 'x', 'photos', 'notes', 'kakao', 'forum', 'phone', 'sms', 'map', 'music', 'browser', 'shop', 'items'],
      css: ['css/style.css', 'css/apps.css', 'css/photos.css', 'css/x.css', 'css/notes.css'], dataScripts: ['js/data.js', 'js/story-load.js'],
      images: { dir: 'images/sort/', prefix: '' }, hasFrom: true, engine: { dir: 'js/engine/', apps: ['kit', 'notes', 'photos', 'forum', 'phone', 'sms', 'map', 'music', 'browser', 'shop', 'items', 'custom'] },
      story: { dir: 'js/story/', listVar: 'RIIIZE_STORY_FILES', addFn: 'RIIIZE_ADD', css: ['css/story.css', 'css/theme.css'], fonts: ['https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;700&display=swap'] } }
  };
  BUILTIN['1ndng/lovekamisama'] = {"id": "lovekamisama", "name": "LOVE KAMISAMA", "pages": "https://1ndng.github.io/lovekamisama/", "apps": ["ig", "x", "photos", "notes", "kakao", "forum", "phone", "sms", "map", "music", "browser", "shop", "items"], "css": ["css/style.css", "css/apps.css", "css/photos.css", "css/x.css", "css/notes.css"], "dataScripts": ["js/data.js", "js/story-load.js"], "images": {"dir": "images/sort/", "prefix": ""}, "hasFrom": true, "engine": {"dir": "js/engine/", "apps": ["kit", "notes", "photos", "forum", "phone", "sms", "map", "music", "browser", "shop", "items", "custom", "theme"]}, "story": {"dir": "js/story/", "listVar": "RIIIZE_STORY_FILES", "addFn": "RIIIZE_ADD", "css": ["css/story.css", "css/theme.css"], "fonts": ["https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;700&display=swap"]}};
  var ALL_APPS = ['ig', 'x', 'photos', 'notes', 'kakao', 'forum', 'phone', 'sms', 'map', 'music', 'browser', 'shop', 'items'];
  // 手機引擎的新 App：內容寫在遊戲的設定檔（data.js 的 phone、sms…），在手機模擬裡改（js/sim.js 的 pkCtx）
  var PK_APPS = ['phone', 'sms', 'map', 'music', 'browser', 'shop', 'items'];
  /* 成員的手機（data.js 的 phones[成員]）：個人的 App 用他自己的內容，其他 App 和玩家同一份
   *   和遊戲 js/app.js 的 setPhoneMode 一樣（改一邊要改另一邊） */
  var PHONE_OWN = ['kakao', 'photos', 'notes', 'phone', 'sms', 'music', 'shop'];   // 每支手機各自的 App（音樂 = 自己的歌、購物 = 自己的訂單）
  function phoneApps(ph) { return ph && ph.apps && ph.apps.length ? ph.apps : ['kakao', 'photos', 'notes', 'phone', 'sms', 'ig', 'x']; }
  function phoneView(b, m) {
    var ph = (b.phones || {})[m] || {}, o = Object.assign({}, b);
    o.kakao = Object.assign({}, b.kakao || {}, { friends: [], groups: [], live: [], dayChats: [], incoming: [], me: null, photoReplies: {}, shareReplies: {} }, ph.kakao || {});
    o.photos = Object.assign({}, b.photos || {}, { photos: [], albums: [], hiddenPasscode: undefined }, ph.photos || {});
    o.notes = Object.assign({}, b.notes || {}, { notes: [] }, ph.notes || {});
    ['phone', 'sms', 'music', 'shop'].forEach(function (k) { var x = b[k] || {}; o[k] = Object.assign({ text: x.text }, k === 'music' || k === 'shop' ? { name: x.name, sub: x.sub, currency: x.currency } : {}, ph[k] || {}); });   // App 名字、介面文字照玩家的；內容各自
    return o;
  }
  // 可以新增「一筆內容」的 App（KakaoTalk 的訊息都在手機畫面的聊天室裡改；論壇、新 App 改的是遊戲的設定檔）
  function itemApps(game) { return GAMES[game].apps.filter(function (a) { return a !== 'kakao' && a !== 'forum' && PK_APPS.indexOf(a) < 0; }); }
  function makeGame(repo, cfg) {
    cfg = cfg || {};
    var owner = repo.split('/')[0], name = repo.split('/')[1] || repo;
    var img = cfg.images || {};
    return {
      id: cfg.id || name.toLowerCase(), name: cfg.name || name, repo: repo,
      pages: cfg.pages || ('https://' + owner + '.github.io/' + name + '/'),
      apps: (cfg.apps || []).filter(function (a) { return ALL_APPS.indexOf(a) >= 0; }),
      css: cfg.css || ['css/style.css'], dataScripts: cfg.dataScripts || ['js/data.js'],
      imgDir: img.dir || 'images/sort/', imgPrefix: img.prefix || '',
      imgPath: function (id, k) { return (img.dir || 'images/sort/') + (img.prefix || '') + id + '_' + k + '.jpg'; },
      hasFrom: !!cfg.hasFrom, engine: cfg.engine || null, story: cfg.story || null, cfg: cfg
    };
  }
  var GAMES = {}, GAME_IDS = [];
  function setGames(list) {
    GAMES = {}; GAME_IDS = [];
    list.forEach(function (x) {
      var g = makeGame(x.repo, x.cfg || BUILTIN[x.repo]);
      if (GAMES[g.id]) return;
      GAMES[g.id] = g; GAME_IDS.push(g.id);
    });
  }
  var DATA_FILE = 'js/sort-data.js';
  var MAX_SIDE = 1440, JPEG_Q = 0.86;
  // SORT 上傳的照片（遊戲設定的照片資料夾＋開頭）
  function isSortImg(game, p) { var G = GAMES[game]; return !!G && !!p && p.indexOf(G.imgDir + G.imgPrefix) === 0 && (G.imgPrefix || G.imgDir !== 'images/'); }

  function appFull(a) { return (APPS[a] && APPS[a].full) || (({ forum: 'RCARD', custom: '自訂 App', settings: '設定' })[a]) || a; }   // 名單裡沒有的 App（新的引擎 App）也不會讓頁面壞掉
  var APPS = {
    ig:     { label: 'IG',     full: 'Instagram' },
    x:      { label: 'X',      full: 'X' },
    photos: { label: '相簿',   full: '相簿' },
    notes:  { label: '備忘錄', full: '備忘錄' },
    kakao:  { label: 'Kakao',  full: 'KakaoTalk' },
    forum:  { label: 'RCARD',  full: 'RCARD' },
    phone:  { label: '電話',   full: '電話' },
    sms:    { label: '訊息',   full: '訊息（簡訊）' },
    map:    { label: '地圖',   full: '地圖' },
    music:  { label: '音樂',   full: '音樂' },
    browser: { label: '瀏覽器', full: '瀏覽器' },
    shop:   { label: '購物',   full: '購物' },
    items:  { label: '道具',   full: '道具（背包）' },
    kit:    { label: '共用',   full: '共用工具＋謎題' },   // engine/kit.js：不是 App，其他新 App 和謎題都要用
    lib:    { label: '草稿庫', full: '草稿庫' }   // 照片草稿庫：只在 SORT，不進遊戲（一張一筆，status 一定是 draft）
  };
  var TRASH_HIDE = ['trash', '垃圾桶', '遊戲裡不顯示（留在 SORT，隨時可以改回來）'];
  var STATUS = {
    ig: [['public', '公開', '放在帳號的貼文裡'], ['private', '私密', '放在「典藏」：只有登入這個帳號才看得到'], ['draft', '草稿', '還沒要發：遊戲裡先不顯示'], TRASH_HIDE],
    x: [['public', '公開', '出現在時間軸、個人檔案'], ['draft', '草稿', '還沒要發：遊戲裡先不顯示'], TRASH_HIDE],
    photos: [['public', '公開', '放在圖庫'], ['private', '私密', '只在「已隱藏」相簿'], ['trash', '垃圾桶', '放在「最近刪除」'], ['draft', '草稿', '遊戲裡不顯示']],
    notes: [['public', '公開', '一般備忘錄'], ['private', '私密', '上鎖：要輸入密碼才看得到'], ['draft', '草稿', '還沒要發：遊戲裡先不顯示'], TRASH_HIDE],
    kakao: [],
    forum: [], phone: [], sms: [], map: [], music: [], browser: [], shop: [], items: [],
    lib: [['draft', '草稿庫', '只在 SORT，不會進遊戲']]
  };
  var STATUS_LABEL = { public: '公開', private: '私密', trash: '垃圾桶', draft: '草稿' };
  var NUMS = {
    ig: [['likes', '按讚數']],
    x:  [['likes', '喜歡數'], ['reposts', '轉推數']]
  };
  var MAX_IMAGES = { ig: 20, x: 4, photos: 30, notes: 0, kakao: 0, forum: 0, phone: 0, sms: 0, map: 0, music: 0, browser: 0, shop: 0, items: 0, lib: 1 };

  /* ---------------- 狀態 ---------------- */
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('sort_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('sort_' + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem('sort_' + k); } catch (e) {} }
  };
  var S = {
    token: LS.get('token', ''),
    branches: LS.get('branches', {}),
    game: LS.get('game', ''),
    mode: LS.get('mode', 'sim'),
    appFilter: 'all', statusFilter: 'all', q: '',
    g: {},
    blobs: {}          // 還沒上傳的照片：路徑 → { blob, url }
  };
  // 遊戲清單（repo＋上次讀到的設定）存在瀏覽器
  var REMOVED = ['1ndng/sosho'];   // 不再用 SORT 編輯的遊戲
  // 新加進 SORT 的遊戲（BUILTIN）：已經有清單的人也自動加一次（之後自己移除就不會再加）
  (function () {
    var list = LS.get('games', null), seen = LS.get('builtinSeen', null); if (!list) return;
    if (!seen) seen = list.map(function (x) { return String(x.repo).toLowerCase(); }).concat(['1ndng/riiiize']);
    Object.keys(BUILTIN).forEach(function (r) { var k = r.toLowerCase(); if (seen.indexOf(k) >= 0) return; seen.push(k); if (!list.some(function (x) { return String(x.repo).toLowerCase() === k; })) list.push({ repo: r }); });
    LS.set('games', list); LS.set('builtinSeen', seen);
  })();
  setGames((LS.get('games', null) || Object.keys(BUILTIN).map(function (r) { return { repo: r }; }))
    .filter(function (x) { return REMOVED.indexOf(String(x.repo).toLowerCase()) < 0; }));
  if (!LS.get('games', null) || LS.get('games').some(function (x) { return REMOVED.indexOf(String(x.repo).toLowerCase()) >= 0; }))
    LS.set('games', GAME_IDS.map(function (id) { return { repo: GAMES[id].repo, cfg: GAMES[id].cfg }; }));
  LS.del('draft_sosho');
  function initGame(id) {
    if (S.g[id]) return;
    S.g[id] = { state: 'idle', items: [], base: null, baseState: 'idle', accounts: { ig: [], x: [], kakao: [] },
      draft: LS.get('draft_' + id, null) || { changes: {}, order: [], deleted: {} } };
  }
  GAME_IDS.forEach(initGame);
  if (!GAMES[S.game]) S.game = GAME_IDS[0];
  function saveGames() { LS.set('games', GAME_IDS.map(function (id) { return { repo: GAMES[id].repo, cfg: GAMES[id].cfg }; })); }
  function pagesOf(game) { return LS.get('pages_' + game, '') || GAMES[game].pages; }   // 測試用可以換網址

  /* ---------------- 小工具 ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var toastT;
  function toast(msg, ms) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, ms || 2200);
  }
  var busyPre = '';   // 分批送出時：「第 2／5 批」放在前面
  function busy(msg) { $('#busy').hidden = !msg; if (msg) $('#busy-text').textContent = busyPre + msg; }
  function rawUrl(game, path) {
    return 'https://raw.githubusercontent.com/' + GAMES[game].repo + '/' + encodeURIComponent(S.g[game].branch || 'HEAD').replace(/%2F/g, '/') + '/' + path;
  }
  // 照片網址：還沒上傳的 → 瀏覽器裡的；SORT 上傳過的 → GitHub 原始檔（不用等網站更新）；遊戲原本的 → 遊戲網站
  // 影片的種類：GitHub 原始檔一律回「不知道是什麼檔案」而且不准瀏覽器猜，影片會播不出來 → 自己標上
  var VID_RE = /\.(mp4|mov|webm|m4v)(\?|#|$)/i;
  function vidType(path) { var e = (VID_RE.exec(path || '') || [])[1]; return e ? (/webm/i.test(e) ? 'video/webm' : 'video/mp4') : ''; }
  function typed(path, blob) { var t = vidType(path); return t && blob && blob.type !== t ? new Blob([blob], { type: t }) : blob; }
  // SORT 上傳過的影片：從 GitHub 原始檔抓下來、標上種類，放在這台（抓好之前先用遊戲網站的）
  var vidFetching = {}, vidCache = {};   // 另外放：不能放進 S.blobs，不然送出時會當成新照片再傳一次
  function fetchVideo(game, path) {
    if (vidFetching[path]) return;
    vidFetching[path] = 1;
    fetch(rawUrl(game, path)).then(function (r) { return r.ok ? r.blob() : null; }).then(function (bl) {
      if (!bl) return;
      vidCache[path] = URL.createObjectURL(typed(path, bl));
      changed('item');
    }).catch(function () {});
  }
  function imgUrl(game, path) {
    if (!path) return '';
    if (S.blobs[path]) return S.blobs[path].url;
    if (/^(https?:|data:|blob:)/.test(path)) return path;
    if (vidCache[path]) return vidCache[path];
    if (isSortImg(game, path) && vidType(path)) { fetchVideo(game, path); return pagesOf(game) + path.replace(/^\.?\//, ''); }
    if (isSortImg(game, path)) return rawUrl(game, path);
    return pagesOf(game) + path.replace(/^\.?\//, '');
  }
  // 影片先不下載（相簿格子很多支）：有抓過就用抓好的，不然先用遊戲網站的；要播的時候再 imgUrl 抓
  function vidLazy(game, path) {
    if (S.blobs[path]) return S.blobs[path].url;
    if (vidCache[path]) return vidCache[path];
    return /^(https?:|data:|blob:)/.test(path) ? path : pagesOf(game) + String(path).replace(/^\.?\//, '');
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function zhDate(iso) { var p = (iso || '').split('-'); return p.length === 3 ? (+p[0]) + '年' + (+p[1]) + '月' + (+p[2]) + '日' : ''; }
  function zhTime(hm) {
    var p = (hm || '').split(':'); if (p.length < 2) return '';
    var h = +p[0]; return (h < 12 ? '上午 ' : '下午 ') + (h % 12 || 12) + ':' + p[1];
  }
  function mdText(iso) { var p = (iso || '').split('-'); return p.length === 3 ? (+p[1]) + '月' + (+p[2]) + '日' : ''; }
  function slashDate(iso) { var p = (iso || '').split('-'); return p.length === 3 ? (+p[0]) + '/' + (+p[1]) + '/' + (+p[2]) : ''; }
  // IG、X 的時間：照「現在」（預覽的那天）自動換算；和遊戲的 js/sort-merge.js 一樣
  //   style：ig = 貼文（3天前）、igc = IG 留言（3天、2週）、x = X（5小時、9月1日）；now = null → 顯示日期
  function relTime(iso, hm, now, style) {
    var p = String(iso || '').split('-'), t = String(hm || '').split(':');
    if (p.length !== 3) return '';
    var at = new Date(+p[0], p[1] - 1, +p[2], +t[0] || 0, +t[1] || 0);
    var md = (now && at.getFullYear() !== now.getFullYear() ? at.getFullYear() + '年' : '') + (at.getMonth() + 1) + '月' + at.getDate() + '日';
    if (!now) return md;
    var min = Math.floor((now - at) / 6e4);
    if (min < 0) return style === 'igc' ? '剛剛' : md;
    if (min < 1) return '剛剛';
    var suf = style === 'ig' || style === 'igc' ? '前' : '';   // IG 貼文、留言：「3小時前」（和遊戲一樣）
    if (min < 60) return min + '分鐘' + suf;
    var h = Math.floor(min / 60);
    if (h < 24) return h + '小時' + suf;
    var day = Math.floor(h / 24);
    if (style === 'x') return md;
    if (day < 7) return day + '天' + suf;
    return style === 'igc' ? Math.floor(day / 7) + '週前' : md;
  }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hmOf(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  /* ---------------- 照片暫存（IndexedDB：重新整理也不會不見） ---------------- */
  var idbP = null;
  function idb() {
    if (!idbP) idbP = new Promise(function (res) {
      try {
        var r = indexedDB.open('sort', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('blobs'); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { res(null); };
      } catch (e) { res(null); }
    });
    return idbP;
  }
  function idbDo(mode, fn) {
    return idb().then(function (db) {
      if (!db) return null;
      return new Promise(function (res) {
        var tx = db.transaction('blobs', mode); fn(tx.objectStore('blobs'));
        tx.oncomplete = function () { res(); }; tx.onerror = function () { res(); };
      });
    });
  }
  function putBlob(path, blob) {
    if (S.blobs[path]) URL.revokeObjectURL(S.blobs[path].url);
    blob = typed(path, blob);
    S.blobs[path] = { blob: blob, url: URL.createObjectURL(blob) };
    idbDo('readwrite', function (st) { st.put(blob, path); });
    // SORT 的照片（含影片封面）：另外做一張小縮圖「檔名_s.jpg」，格子、清單用（送出時一起上傳）
    if (wantsThumb(path) && !S.blobs[thumbPath(path)]) makeThumb(blob).then(function (tb) { if (tb) { putBlob(thumbPath(path), tb); changed('thumb'); } });
  }
  /* ---------------- 小縮圖：xxx.jpg → xxx_s.jpg（短邊 360px） ----------------
   * 遊戲、SORT 的格子先用小圖；找不到小圖（還沒做好、舊照片）就自動換回原圖 */
  var THUMB_SIDE = 360;
  function thumbPath(p) { return String(p).replace(/\.\w+$/, '') + '_s.jpg'; }
  function wantsThumb(p) {
    p = String(p || '');
    return /\.(jpe?g|png|webp)$/i.test(p) && !/_s\.jpg$/i.test(p) && Object.keys(GAMES).some(function (g) { return isSortImg(g, p); });
  }
  function makeThumb(blob) {
    return new Promise(function (res) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, THUMB_SIDE / Math.min(w, h)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { res(b || null); }, 'image/jpeg', 0.8);
      };
      img.onerror = function () { URL.revokeObjectURL(url); res(null); };
      img.src = url;
    });
  }
  // 小圖的網址：還沒送出 → 瀏覽器裡的；送出過的 → GitHub（沒有的話 <img> 會換回原圖）；不是 SORT 的照片 → ''
  function thumbUrl(game, p) {
    if (!wantsThumb(p)) return '';
    var tp = thumbPath(p);
    if (S.blobs[tp]) return S.blobs[tp].url;
    if (S.blobs[p]) return '';   // 原圖還沒送出、小圖還沒做好
    return rawUrl(game, tp);
  }
  function dropBlobFromIdb(path) { idbDo('readwrite', function (st) { st.delete(path); }); }
  function loadBlobs() {
    return idb().then(function (db) {
      if (!db) return;
      return new Promise(function (res) {
        var tx = db.transaction('blobs', 'readonly'), req = tx.objectStore('blobs').openCursor();
        req.onsuccess = function () {
          var c = req.result;
          if (!c) return;
          if (!S.blobs[c.key]) {
            var bv = typed(c.key, c.value); S.blobs[c.key] = { blob: bv, url: URL.createObjectURL(bv) };
            // iPhone 的 Safari 從瀏覽器資料庫拿出來的影片常常播不出來 → 先整個複製到記憶體再用
            if (vidType(c.key) && bv.arrayBuffer) (function (k, b0) { b0.arrayBuffer().then(function (buf) { var nb = new Blob([buf], { type: vidType(k) }); URL.revokeObjectURL(S.blobs[k].url); S.blobs[k] = { blob: nb, url: URL.createObjectURL(nb) }; changed('item'); }).catch(function () {}); })(c.key, bv);
          }
          c.continue();
        };
        tx.oncomplete = res; tx.onerror = res;
      });
    });
  }

  /* ---------------- 照片：縮小、轉 JPG ---------------- */
  function processImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, MAX_SIDE / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('轉檔失敗')); }, 'image/jpeg', JPEG_Q);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('這個檔案打不開：' + file.name)); };
      img.src = url;
    });
  }
  // 選照片 → 縮小 → 存起來，回傳路徑（遊戲裡的檔名）
  function pickImages(game, itemId, multiple) {
    // 草稿庫有照片：先問要不要用（js/library.js）
    if (window.SORT_LIB && window.SORT_LIB.choose && window.SORT_LIB.hasPhotos(game)) return window.SORT_LIB.choose(game, multiple).then(function (r) {
      if (Array.isArray(r)) return r;
      if (r === null) return [];
      return pickFromPhone(game, itemId, multiple);
    });
    return pickFromPhone(game, itemId, multiple);
  }
  function pickFromPhone(game, itemId, multiple) {
    return new Promise(function (res) {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = !!multiple;
      inp.style.display = 'none';
      inp.onchange = function () {
        var fs = Array.prototype.slice.call(inp.files || []);
        inp.remove();
        if (!fs.length) { res([]); return; }
        res(storeFiles(game, itemId, fs));
      };
      document.body.appendChild(inp);
      inp.click();
    });
  }
  function storeFiles(game, itemId, fs) {
    busy('處理照片…');
    var stamp = Date.now().toString(36);
    return Promise.all(fs.map(function (f, i) {
      return processImage(f).then(function (b) {
        var p = GAMES[game].imgPath(itemId, stamp + (i + 1));
        putBlob(p, b); return p;
      }, function (e) { toast(e.message); return null; });
    })).then(function (ps) { busy(''); return ps.filter(Boolean); });
  }

  /* ---------------- 匯入：照片的拍攝時間、影片 ---------------- */
  // 照片的拍攝時間（JPEG 的 EXIF DateTimeOriginal）；讀不到 → null
  function readExifDate(file) {
    return new Promise(function (res) {
      if (!/jpe?g$/i.test(file.type || file.name)) { res(null); return; }
      var r = new FileReader();
      r.onload = function () {
        try {
          var v = new DataView(r.result), o = 2;
          if (v.getUint16(0) !== 0xFFD8) { res(null); return; }
          while (o < v.byteLength - 4) {
            var mk = v.getUint16(o), len = v.getUint16(o + 2);
            if (mk === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) {   // "Exif"
              var t = o + 10, le = v.getUint16(t) === 0x4949;
              var u16 = function (p) { return v.getUint16(t + p, le); }, u32 = function (p) { return v.getUint32(t + p, le); };
              var find = function (ifd, tag) {
                var n = u16(ifd);
                for (var i = 0; i < n; i++) { var e = ifd + 2 + i * 12; if (u16(e) === tag) return e; }
                return 0;
              };
              var ifd0 = u32(4), ex = find(ifd0, 0x8769), e = ex ? find(u32(ex + 8), 0x9003) : 0;
              if (!e) e = find(ifd0, 0x0132);
              if (!e) { res(null); return; }
              var off = u32(e + 8), s = '';
              for (var k = 0; k < 19; k++) s += String.fromCharCode(v.getUint8(t + off + k));
              var m = /(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})/.exec(s);
              res(m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : null); return;
            }
            if ((mk & 0xFF00) !== 0xFF00) break;
            o += 2 + len;
          }
        } catch (err) {}
        res(null);
      };
      r.onerror = function () { res(null); };
      r.readAsArrayBuffer(file.slice(0, 256 * 1024));
    });
  }
  function videoDuration(blob) {
    return new Promise(function (res) {
      var v = document.createElement('video'), u = URL.createObjectURL(blob);
      v.preload = 'metadata';
      v.onloadedmetadata = function () { var d = Math.round(v.duration || 0); URL.revokeObjectURL(u); res(Math.floor(d / 60) + ':' + pad(d % 60)); };
      v.onerror = function () { URL.revokeObjectURL(u); res(''); };
      v.src = u;
    });
  }
  // 影片的第一個畫面 → jpg（當封面、格子縮圖）；做不出來就回傳 null
  function videoThumb(blob) {
    return new Promise(function (res) {
      var v = document.createElement('video'), u = URL.createObjectURL(blob), done = false;
      function end(b) { if (done) return; done = true; URL.revokeObjectURL(u); v.removeAttribute('src'); res(b); }
      v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
      v.onloadeddata = function () { try { v.currentTime = Math.min(0.1, (v.duration || 1) / 2); } catch (e) { end(null); } };
      v.onseeked = function () {
        var w = v.videoWidth, h = v.videoHeight;
        if (!w || !h) { end(null); return; }
        var k = Math.min(1, 720 / Math.max(w, h)), c = document.createElement('canvas');
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(function (b) { end(b); }, 'image/jpeg', 0.82); } catch (e) { end(null); }
      };
      v.onerror = function () { end(null); };
      setTimeout(function () { end(null); }, 8000);
      v.src = u;
    });
  }
  // 選照片或影片：回傳 [{ path, video, dateISO, timeHM, duration }]（照拍攝時間排好，舊的在前）
  var MAX_VIDEO_MB = 40;
  function pickMedia(game, itemId, opt) {
    opt = opt || {};
    return new Promise(function (res) {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = opt.video ? 'image/*,video/*' : 'image/*'; inp.multiple = opt.multiple !== false;
      inp.style.display = 'none';
      inp.onchange = function () {
        var fs = Array.prototype.slice.call(inp.files || []);
        inp.remove();
        if (!fs.length) { res([]); return; }
        busy('處理照片…');
        var stamp = Date.now().toString(36);
        Promise.all(fs.map(function (f, i) {
          var isVideo = /^video\//.test(f.type) || /\.(mp4|mov|webm|m4v)$/i.test(f.name);
          return readExifDate(f).then(function (when) {
            when = when || (f.lastModified ? new Date(f.lastModified) : null);
            var info = { video: isVideo, when: when ? when.getTime() : 0,
              dateISO: when ? when.getFullYear() + '-' + pad(when.getMonth() + 1) + '-' + pad(when.getDate()) : '',
              timeHM: when ? pad(when.getHours()) + ':' + pad(when.getMinutes()) : '' };
            if (isVideo) {
              if (f.size > MAX_VIDEO_MB * 1024 * 1024) { toast('影片太大（' + f.name + '）：最多 ' + MAX_VIDEO_MB + 'MB', 4000); return null; }
              var ext = (/\.(\w+)$/.exec(f.name) || [0, 'mp4'])[1].toLowerCase();
              info.path = GAMES[game].imgDir + GAMES[game].imgPrefix + itemId + '_' + stamp + (i + 1) + '.' + (ext === 'webm' ? 'webm' : 'mp4');   // .mov、.m4v 存成 .mp4：遊戲網站才會當影片給（iPhone 的 .mov 本來就是同一種格式）
              putBlob(info.path, f);
              return Promise.all([videoDuration(f), videoThumb(f)]).then(function (r) {
                info.duration = r[0];
                if (r[1]) { info.poster = posterPath(info.path); putBlob(info.poster, r[1]); }
                return info;
              });
            }
            return processImage(f).then(function (b) {
              info.path = GAMES[game].imgPath(itemId, stamp + (i + 1));
              putBlob(info.path, b); return info;
            });
          }).catch(function (e) { toast(e.message || String(e)); return null; });
        })).then(function (list) {
          busy('');
          res(list.filter(Boolean).sort(function (a, b) { return a.when - b.when; }));
        });
      };
      document.body.appendChild(inp);
      inp.click();
    });
  }

  /* ---------------- GitHub API ---------------- */
  function gh(path, opt) {
    opt = opt || {};
    var headers = { 'Accept': opt.raw ? 'application/vnd.github.raw' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (S.token) headers.Authorization = 'Bearer ' + S.token;
    if (opt.body) headers['Content-Type'] = 'application/json';
    return fetch('https://api.github.com' + path + (path.indexOf('?') < 0 ? '?' : '&') + '_=' + Date.now(), {
      method: opt.method || 'GET', headers: headers, body: opt.body ? JSON.stringify(opt.body) : undefined, cache: 'no-store'
    }).then(function (r) {
      if (r.status === 404 && opt.allow404) return null;
      if (!r.ok) return r.text().then(function (t) {
        var msg = t; try { msg = JSON.parse(t).message; } catch (e) {}
        var err = new Error(r.status + ' ' + msg); err.status = r.status; throw err;
      });
      return opt.raw ? r.text() : r.json();
    });
  }
  function errText(e) {
    var raw = e && e.message ? '（GitHub：' + e.message + '）' : '';
    if (e && e.status === 401) return 'Token 無效或過期，請到設定重新輸入' + raw;
    if (e && e.status === 403) return (/rate limit|secondary/i.test(e.message || '') ? 'GitHub 暫時限制次數，等幾分鐘再送' : 'Token 沒有權限（需要這個 repo 的 Contents 讀寫權限），或 GitHub 暫時限制次數') + raw;
    if (e && e.status === 404) return '找不到 repo 或分支（Token 要能讀這個 repo）' + raw;
    if (e && /Failed to fetch|NetworkError|Load failed/i.test(e.message || '')) return '網路斷了或太慢，等一下再送' + raw;
    return (e && e.message) || String(e);
  }
  function parseItems(text) {
    if (text == null) return null;
    var i = text.indexOf('['), j = text.lastIndexOf(']');
    if (i < 0 || j < i) return [];
    return JSON.parse(text.slice(i, j + 1));
  }
  function itemsFile(items) {
    return '/* 自動產生，不用手動修改：SORT 網頁整理的內容（js/sort-merge.js 會併進遊戲） */\n' +
      'window.SORT_ITEMS = ' + JSON.stringify(items, null, 1) + ';\n';
  }
  function blobB64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1]); };
      r.onerror = rej; r.readAsDataURL(blob);
    });
  }
  // 一次 commit：照片＋sort-data.js；mutate(最新的 items) 回傳新的 items
  function commit(gameId, mutate, files, removePaths, message, textFiles) {
    var G = GAMES[gameId], g = S.g[gameId], base = '/repos/' + G.repo;
    if (!S.token) return Promise.reject(new Error('請先到右上角「設定」輸入 GitHub Token'));
    var blobShas = {};
    // 有小圖的照片：小圖一起上傳（直接加進 files，送出後呼叫的地方會一起從瀏覽器資料庫清掉）
    files.slice().forEach(function (f) {
      var tp = thumbPath(f.path);
      if (wantsThumb(f.path) && S.blobs[tp] && !files.some(function (x) { return x.path === tp; })) files.push({ path: tp, blob: S.blobs[tp].blob });
    });
    function uploadBlobs() {
      var i = 0;
      function next() {
        if (i >= files.length) return Promise.resolve();
        var f = files[i++];
        if (blobShas[f.path]) return next();
        busy('上傳照片 ' + i + '／' + files.length + '…');
        return blobB64(f.blob).then(function (b64) {
          return gh(base + '/git/blobs', { method: 'POST', body: { content: b64, encoding: 'base64' } });
        }).then(function (r) { blobShas[f.path] = r.sha; return next(); });
      }
      return next();
    }
    function attempt(n, withRemovals) {
      var headSha, newItems;
      busy('寫入 ' + G.name + '…');
      return gh(base + '/git/ref/heads/' + encodeURIComponent(g.branch)).then(function (ref) {
        headSha = ref.object.sha;
        return Promise.all([
          gh(base + '/git/commits/' + headSha),
          gh(base + '/contents/' + DATA_FILE + '?ref=' + headSha, { raw: true, allow404: true })
        ].concat((textFiles || []).map(function (f) {
          // 劇情檔、data.js：先拿 GitHub 上現在的版本，別的地方改過就合併，不要蓋掉
          return f.base != null && !f.sha ? gh(base + '/contents/' + f.path + '?ref=' + headSha, { raw: true, allow404: true }) : null;
        })));
      }).then(function (r) {
        (textFiles || []).forEach(function (f, i) {
          var now = r[2 + i];
          if (now == null || f.base == null || f.sha) return;
          if (f.content0 == null) f.content0 = f.content;
          var m = merge3(f.base, f.content0, now);
          if (m == null) { var e = new Error('「' + f.path + '」在別的地方（別台裝置或 GitHub）也改過同一段，沒辦法自動合併，所以沒有送出（避免蓋掉）。請到右上角「送出」的清單放棄這個檔案的草稿，重新整理後再改一次'); e.mergeFail = true; throw e; }
          if (m !== f.content0) f.merged = true;
          f.content = m;
        });
        var cur = parseItems(r[1]);
        if (cur == null) { var e = new Error('nosupport'); e.nosupport = true; throw e; }
        newItems = mutate(cur);
        var tree = files.map(function (f) { return { path: f.path, mode: '100644', type: 'blob', sha: blobShas[f.path] }; });
        tree.push({ path: DATA_FILE, mode: '100644', type: 'blob', content: itemsFile(newItems) });
        (textFiles || []).forEach(function (f) {
          tree.push(f.sha ? { path: f.path, mode: '100644', type: 'blob', sha: f.sha } : { path: f.path, mode: '100644', type: 'blob', content: f.content });
        });
        // 還有別筆在用的照片不刪
        var dels = [];
        if (withRemovals) (removePaths || []).forEach(function (p) {
          var used = newItems.some(function (x) { return mediaFiles(x).indexOf(p) >= 0; });
          if (!used && isSortImg(gameId, p)) dels.push(p);
        });
        // 刪掉的照片如果有小圖，也一起刪（先看 GitHub 上有沒有那張小圖）
        var th = dels.filter(wantsThumb).map(thumbPath);
        var pre = th.length ? gh(base + '/git/trees/' + r[0].tree.sha + '?recursive=1').then(function (t) {
          var have = {}; (t.tree || []).forEach(function (x) { have[x.path] = 1; }); return th.filter(function (p) { return have[p]; });
        }).catch(function () { return []; }) : Promise.resolve([]);
        return pre.then(function (thDel) {
          dels.concat(thDel).forEach(function (p) { tree.push({ path: p, mode: '100644', type: 'blob', sha: null }); });
          return gh(base + '/git/trees', { method: 'POST', body: { base_tree: r[0].tree.sha, tree: tree } });
        });
      }).then(function (tree) {
        return gh(base + '/git/commits', { method: 'POST', body: { message: message + '\n\n（由 SORT 網頁送出）', tree: tree.sha, parents: [headSha] } });
      }).then(function (c) {
        return gh(base + '/git/refs/heads/' + encodeURIComponent(g.branch), { method: 'PATCH', body: { sha: c.sha } });
      }).then(function () { return newItems; }).catch(function (e) {
        if (e.nosupport || e.mergeFail) throw e;
        if (e.status === 422 && withRemovals && removePaths && removePaths.length) return attempt(n, false);
        if (e.status === 422 && n < 3) return attempt(n + 1, withRemovals);
        throw e;
      });
    }
    return uploadBlobs().then(function () { return attempt(0, true); }).then(function (v) { busy(''); return v; }, function (e) { busy(''); throw e; });
  }

  /* ---------------- 三方合併（一行一行）：base = 草稿開始時的檔案，mine = 草稿，theirs = GitHub 上現在的檔案
   * 兩邊各改各的地方 → 合在一起；兩邊改到同一段而且改得不一樣 → null（不能自動合併） ---------------- */
  function lcsMap(a, b) {
    var m = new Array(a.length).fill(-1), n0 = 0, ea = a.length, eb = b.length;
    while (n0 < ea && n0 < eb && a[n0] === b[n0]) { m[n0] = n0; n0++; }
    while (ea > n0 && eb > n0 && a[ea - 1] === b[eb - 1]) { ea--; eb--; m[ea] = eb; }
    var R = ea - n0, C = eb - n0;
    if (!R || !C) return m;
    if (R * C > 30000000) return null;   // 太大：不合併
    var W = C + 1, L = new Uint32Array((R + 1) * W);
    for (var i = R - 1; i >= 0; i--) for (var j = C - 1; j >= 0; j--)
      L[i * W + j] = a[n0 + i] === b[n0 + j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
    i = 0; j = 0;
    while (i < R && j < C) {
      if (a[n0 + i] === b[n0 + j]) { m[n0 + i] = n0 + j; i++; j++; }
      else if (L[(i + 1) * W + j] >= L[i * W + j + 1]) i++; else j++;
    }
    return m;
  }
  function merge3(base, mine, theirs) {
    if (mine === theirs || theirs === base) return mine;
    if (mine === base) return theirs;
    var o = String(base).split('\n'), a = String(mine).split('\n'), b = String(theirs).split('\n');
    var ma = lcsMap(o, a), mb = lcsMap(o, b);
    if (!ma || !mb) return null;
    var out = [], i = 0, ia = 0, ib = 0;
    function eq(x, y) { return x.length === y.length && x.every(function (v, k) { return v === y[k]; }); }
    while (i < o.length || ia < a.length || ib < b.length) {
      while (i < o.length && ma[i] === ia && mb[i] === ib) { out.push(o[i]); i++; ia++; ib++; }
      if (i >= o.length && ia >= a.length && ib >= b.length) break;
      var k = i;
      while (k < o.length && !(ma[k] >= ia && mb[k] >= ib)) k++;
      var ka = k < o.length ? ma[k] : a.length, kb = k < o.length ? mb[k] : b.length;
      var O = o.slice(i, k), A2 = a.slice(ia, ka), B = b.slice(ib, kb);
      if (eq(A2, O)) out.push.apply(out, B);
      else if (eq(B, O) || eq(A2, B)) out.push.apply(out, A2);
      else return null;
      i = k; ia = ka; ib = kb;
    }
    return out.join('\n');
  }

  /* ---------------- 使用說明（右上角 ？）：讀 SORT 的 使用說明.md，顯示成一頁 ---------------- */
  function mdInline(t) {
    return esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (m, a, u) { return /^https?:/.test(u) ? '<a href="' + u + '" target="_blank" rel="noopener">' + a + '</a>' : a; });
  }
  function mdHTML(md) {
    var L = String(md).replace(/\r/g, '').split('\n'), out = [], i = 0;
    while (i < L.length) {
      var l = L[i], m;
      if (!l.trim()) { i++; continue; }
      if ((m = /^(#{1,4})\s+(.*)$/.exec(l))) { var n = m[1].length; out.push('<h' + (n + 1) + (n === 2 ? ' id="help-' + out.length + '"' : '') + '>' + mdInline(m[2]) + '</h' + (n + 1) + '>'); i++; continue; }
      if (/^---+\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
      if ((m = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(l))) { out.push('<figure class="help-img"><img loading="lazy" src="' + esc(m[2]) + '?v=1" alt="' + esc(m[1]) + '">' + (m[1] ? '<figcaption>' + esc(m[1]) + '</figcaption>' : '') + '</figure>'); i++; continue; }
      if (/^>/.test(l)) { var q = []; while (i < L.length && /^>/.test(L[i])) q.push(L[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + mdInline(q.join(' ')) + '</blockquote>'); continue; }
      if (/^\|/.test(l)) {
        var rows = []; while (i < L.length && /^\|/.test(L[i])) rows.push(L[i++]);
        var cells = function (r) { return r.replace(/^\||\|\s*$/g, '').split('|').map(function (c) { return c.trim(); }); };
        var h = '<div class="help-tw"><table><thead><tr>' + cells(rows[0]).map(function (c) { return '<th>' + mdInline(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
        rows.slice(1).filter(function (r) { return !/^\|[\s:|-]+\|?\s*$/.test(r); }).forEach(function (r) { h += '<tr>' + cells(r).map(function (c) { return '<td>' + mdInline(c) + '</td>'; }).join('') + '</tr>'; });
        out.push(h + '</tbody></table></div>'); continue;
      }
      if (/^\d+\.\s+/.test(l)) { var ol = ''; while (i < L.length && /^\d+\.\s+/.test(L[i])) ol += '<li>' + mdInline(L[i++].replace(/^\d+\.\s+/, '')) + '</li>'; out.push('<ol>' + ol + '</ol>'); continue; }
      if (/^\s*[-*]\s+/.test(l)) {
        var h2 = '', depth = -1;
        while (i < L.length && /^\s*[-*]\s+/.test(L[i])) {
          var d = Math.floor(/^(\s*)/.exec(L[i])[1].length / 2), txt = L[i].replace(/^\s*[-*]\s+/, '');
          while (depth < d) { h2 += '<ul>'; depth++; } while (depth > d) { h2 += '</ul>'; depth--; }
          h2 += '<li>' + mdInline(txt) + '</li>'; i++;
        }
        while (depth >= 0) { h2 += '</ul>'; depth--; }
        out.push(h2); continue;
      }
      var para = []; while (i < L.length && L[i].trim() && !/^(#|\||>|\s*[-*]\s|\d+\.\s|---|!\[)/.test(L[i])) para.push(L[i++]);
      out.push('<p>' + mdInline(para.join(' ')) + '</p>');
    }
    return out.join('');
  }
  var helpMd = null;
  function openHelp() {
    var p = helpMd ? Promise.resolve(helpMd) : fetch('使用說明.md?v=' + Date.now()).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) { helpMd = t; return t; });
    p.then(function (md) {
      var html = mdHTML(md.replace(/^# .*\n/, ''));
      var toc = (md.match(/^## .*$/gm) || []).map(function (h, k) { return '<button type="button" class="help-toc-b" data-help-go="' + k + '">' + esc(h.replace(/^##\s+/, '')) + '</button>'; }).join('');
      sheetPop('SORT 使用說明', '<div class="help-toc">' + toc + '</div><div class="help-doc" id="help-doc">' + html + '</div>', null, '關閉');
      var box = document.getElementById('help-doc');
      document.querySelectorAll('[data-help-go]').forEach(function (b) {
        b.addEventListener('click', function (e) { e.stopPropagation(); var hs = box.querySelectorAll('h3'); var h = hs[+b.getAttribute('data-help-go')]; if (h) box.scrollTop = h.offsetTop - box.offsetTop - 4; });
      });
    }).catch(function () { toast('讀不到使用說明，請檢查網路', 3000); });
  }
  document.getElementById('btn-help').addEventListener('click', openHelp);

  /* ---------------- 讀取遊戲 ---------------- */
  var listeners = [];
  function onChange(fn) { listeners.push(fn); }
  function changed(what) { renderTop(); if (S.mode === 'list') render(); listeners.forEach(function (fn) { try { fn(what); } catch (e) { console.error(e); } }); }

  function loadGame(id, force) {
    var g = S.g[id], G = GAMES[id];
    if (!force && g.state !== 'idle' && g.state !== 'error') return g.loadP || Promise.resolve();
    g.state = 'loading'; g.error = ''; changed('load');
    var branchP = S.branches[id] ? Promise.resolve(S.branches[id])
      : gh('/repos/' + G.repo).then(function (r) { return r.default_branch; });
    var itemsP = branchP.then(function (branch) {
      g.branch = branch;
      // 遊戲的設定檔：有更新就換掉（App、照片資料夾、CSS、引擎……）
      return gh('/repos/' + G.repo + '/contents/sort.config.json?ref=' + encodeURIComponent(branch), { raw: true, allow404: true }).then(function (cfg) {
        if (!cfg) return;
        try {
          var c = JSON.parse(cfg), ng = makeGame(G.repo, c);
          if (ng.id === id && JSON.stringify(c) !== JSON.stringify(G.cfg)) { GAMES[id] = ng; G = ng; saveGames(); }
          G.fromRepo = true;
        } catch (e) { toast(G.name + ' 的 sort.config.json 格式有錯：' + e.message, 4000); }
      }).then(function () {
        return gh('/repos/' + G.repo + '/contents/' + DATA_FILE + '?ref=' + encodeURIComponent(branch), { raw: true, allow404: true });
      });
    }).then(function (text) {
      if (text == null) { g.state = 'nosupport'; g.items = []; }
      else { g.items = parseItems(text) || []; g.state = 'ready'; }
    }).catch(function (e) { g.state = 'error'; g.error = errText(e); });
    var baseP = (force || !g.base) ? loadBase(id) : Promise.resolve();
    g.loadP = Promise.all([itemsP, baseP]).then(function () { changed('load'); });
    return g.loadP;
  }

  function refreshItems(id) {
    var g = S.g[id], G = GAMES[id];
    return gh('/repos/' + G.repo + '/contents/' + DATA_FILE + '?ref=' + encodeURIComponent(g.branch), { raw: true, allow404: true })
      .then(function (text) { if (text != null) { g.items = parseItems(text) || []; changed('load'); } })
      .catch(function () {});
  }

  // 在隔離的 iframe 裡跑遊戲網站的 data.js（RIIIIZE 再加上 js/story/ 的劇情檔），拿到遊戲原本的內容
  function loadBase(id) {
    var g = S.g[id], G = GAMES[id], base = pagesOf(id), t = Date.now();
    g.baseState = 'loading';
    return new Promise(function (resolve) {
      var f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-scripts');
      f.style.display = 'none';
      var done = false;
      function finish(D, err) {
        if (done) return; done = true;
        window.removeEventListener('message', onMsg); f.remove();
        if (D) { g.base = normalize(D, id); g.accounts = accountsOf(g.base); g.baseState = 'ready'; if (g.dataOverlay) overlayData(id); }
        else { g.baseState = 'error'; g.baseError = err || '讀不到遊戲的內容'; }
        resolve();
      }
      function onMsg(e) {
        if (e.source !== f.contentWindow || !e.data) return;
        if (e.data.sortBase !== undefined) finish(e.data.sortBase, e.data.sortBase ? '' : '遊戲網站沒有 SITE_DATA');
      }
      window.addEventListener('message', onMsg);
      f.srcdoc = '<!doctype html><html><head><base href="' + esc(base) + '"></head><body>' +
        G.dataScripts.map(function (src) { return '<script src="' + esc(src) + '?t=' + t + '"><\/script>'; }).join('') +
        '<script>parent.postMessage({ sortBase: window.SITE_DATA ? JSON.parse(JSON.stringify(window.SITE_DATA)) : null }, "*");<\/script>' +
        '</body></html>';
      document.body.appendChild(f);
      setTimeout(function () { finish(null, '讀取遊戲網站逾時'); }, 15000);
    });
  }

  // 設定檔（data.js）的草稿：手機畫面也照草稿顯示（劇情檔的部分不動）
  function overlayData(game) {
    var g = S.g[game], site = g.dataOverlay; if (!g.base || !site) return;
    var tmp = clone(g.base);
    Object.keys(site).forEach(function (k) { if (k !== 'scenes' && k !== 'story' && k !== 'dayChats') tmp[k] = clone(site[k]); });
    g.base = normalize(tmp, game); g.accounts = accountsOf(g.base);
  }
  function resetDataOverlay(game) { var g = S.g[game]; if (!g.dataOverlay) return; g.dataOverlay = null; loadBase(game).then(function () { changed('item'); }); }
  function applyDataSite(game, site) { S.g[game].dataOverlay = site; overlayData(game); changed('item'); }
  // 跟遊戲一樣整理資料：cast 的大頭照和名字、群組成員、預設大頭照
  function normalize(D, game) {
    var map = {};
    (D.cast || []).forEach(function (c) { map[c.id] = c; });
    function fill(o) {
      var c = o && map[o.cast];
      if (c) { if (c.avatar) o.avatar = c.avatar; if (!o.name) o.name = c.name; }
      if (o && !o.avatar && (GAMES[game].cfg.defaultAvatar || D.cast)) o.avatar = GAMES[game].cfg.defaultAvatar || 'images/default_avatar.png';
    }
    if (D.kakao) (D.kakao.friends || []).forEach(fill);
    if (D.instagram) [D.instagram].concat(D.instagram.otherAccounts || [], D.instagram.searchOnlyAccounts || []).forEach(fill);
    if (D.x) (D.x.accounts || []).forEach(fill);
    if (D.kakao) (D.kakao.groups || []).forEach(function (g) {
      if (!g.activity || g.members) return;
      var friends = D.kakao.friends || [];
      g.members = (D.cast || []).filter(function (c) { return (c.activities || []).indexOf(g.activity) >= 0; })
        .map(function (c) { return (friends.filter(function (f) { return f.cast === c.id; })[0] || {}).id; }).filter(Boolean);
      if (!g.name) {
        var act = ((D.plan || {}).activities || []).filter(function (x) { return x.id === g.activity; })[0];
        g.name = act ? act.label : g.activity;
      }
    });
    delete D.scenes; delete D.story;   // 劇情用不到，省記憶體
    return D;
  }

  function accountsOf(D) {
    var ig = D.instagram || {}, out = { ig: [], x: [], kakao: [] };
    if (ig.username) out.ig.push({ id: ig.username, name: ig.name || '' });
    (ig.otherAccounts || []).concat(ig.searchOnlyAccounts || []).forEach(function (a) { if (a.username) out.ig.push({ id: a.username, name: a.name || '' }); });
    ((D.x || {}).accounts || []).forEach(function (a) { if (a.handle) out.x.push({ id: a.handle, name: a.name || '' }); });
    var K = D.kakao || {}, fr = K.friends || [];
    function fname(id) { var f = fr.filter(function (x) { return x.id === id; })[0]; return f ? (f.name || id) : id; }
    if (K.me) out.kakao.push({ id: 'me', name: (K.me.name || '我') + '（自己的聊天室）', self: true, members: [] });
    fr.forEach(function (f) { if (f.id) out.kakao.push({ id: f.id, name: f.name || f.id, members: [] }); });
    (K.groups || []).forEach(function (g) {
      var ms = g.members || [];
      out.kakao.push({ id: g.id, name: g.name || ms.map(fname).join(', '), group: true, members: ms.map(function (id) { return { id: id, name: fname(id) }; }) });
    });
    return out;
  }

  /* ---------------- 草稿 ---------------- */
  // 目前的內容 = 已送出的＋草稿（新的在最前面）；草稿庫的照片（app: lib）另外用 libItems 拿
  function working(game, withLib) {
    var all = workingAll(game);
    return withLib ? all : all.filter(function (x) { return x.app !== 'lib'; });
  }
  function libItems(game) { return workingAll(game).filter(function (x) { return x.app === 'lib'; }); }
  function workingAll(game) {
    var g = S.g[game], d = g.draft, srvIds = {};
    var srv = g.items.filter(function (x) { srvIds[x.id] = 1; return !d.deleted[x.id]; }).map(function (x) { return d.changes[x.id] || x; });
    var news = d.order.filter(function (id) { return d.changes[id] && !srvIds[id]; }).map(function (id) { return d.changes[id]; });
    return news.concat(srv);
  }
  function getItem(game, id) { return working(game, true).filter(function (x) { return x.id === id; })[0] || null; }
  function isDirty(game, id) { var d = S.g[game].draft; return !!(d.changes[id] || d.deleted[id]); }
  function isNewItem(game, id) { return !S.g[game].items.some(function (x) { return x.id === id; }); }
  // 其他編輯器（劇情編輯器）：{ count(game), files(game) → [{ path, content }], rows(game) → 預覽的列, sent(game), discard(game) }
  var EXT = [];
  function addExt(x) { EXT.push(x); }
  function extCount(game) { return EXT.reduce(function (n, x) { return n + (x.count(game) || 0); }, 0); }
  function pending(game) { var d = S.g[game].draft; return Object.keys(d.changes).length + Object.keys(d.deleted).length + extCount(game); }
  function saveDraft(game) { LS.set('draft_' + game, S.g[game].draft); }
  function hashOf(o) { var t = JSON.stringify(o || null), h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return String(h); }
  function serverItem(game, id) { return S.g[game].items.filter(function (x) { return x.id === id; })[0] || null; }
  function markBase(game, id) {
    var d = S.g[game].draft; d.base = d.base || {};
    if (!(id in d.base)) { var sv = serverItem(game, id); d.base[id] = sv ? hashOf(sv) : ''; }
  }
  // 別台裝置送出過、而這台也在改的內容
  function conflicts(game) {
    var g = S.g[game], d = g.draft, base = d.base || {};
    if (g.state !== 'ready') return [];
    return Object.keys(d.changes).concat(Object.keys(d.deleted)).filter(function (id) {
      if (!(id in base)) return false;
      var sv = serverItem(game, id);
      return (sv ? hashOf(sv) : '') !== base[id];
    });
  }
  /* ---------------- 全部搜尋（右上角放大鏡）；沒打字時 = 待辦清單 ---------------- */
  function itemTexts(it) {
    var t = [it.text, memoNice(S.game, it.memo), it.account, it.place, it.lockedTitle, roomName(S.game, it.room)];
    (it.comments || []).forEach(function (c) { t.push(c.by, c.text); (c.replies || []).forEach(function (r) { t.push(r.by, r.text); }); });
    (it.messages || []).forEach(function (m) { t.push(m.text); });
    return t.filter(Boolean).join('\n');
  }
  function snippet(all, q) {
    var i = all.toLowerCase().indexOf(q); if (i < 0) return all.split('\n')[0].slice(0, 60);
    var line = all.slice(all.lastIndexOf('\n', i) + 1); var e = line.indexOf('\n'); if (e >= 0) line = line.slice(0, e);
    return line.slice(0, 80);
  }
  var TODO_ITEM_RE = /待換|待補|待寫|待確認|待改|TODO/i;
  // 照片日期在遊戲結束之後、同一年（多半是上傳時帶到拍攝日期）→ 待辦，可以一次把年份往前一年
  //   刻意放在很後面的年份（像 2032 的線索）不算
  function lateYear(game, it) {
    var G = ((S.g[game] || {}).base || {}).game || {}, d = it.dateISO || '';
    return it.app === 'photos' && G.endDate && d > G.endDate && d.slice(0, 4) === G.endDate.slice(0, 4);
  }
  // 待辦的「完成」：把備註裡寫「待換、待補…」的那段拿掉（存成草稿，送出後別台也不會再列）
  function memoDone(game, id) {
    var it = getItem(game, id); if (!it) return;
    var re = /[（(][^（）()]*(待換|待補|待寫|待確認|待改|TODO)[^（）()]*[）)]/gi, m = String(it.memo || '').replace(re, '');
    if (TODO_ITEM_RE.test(m)) m = m.replace(/待換|待補|待寫|待確認|待改|TODO/gi, '已完成');
    it = clone(it); it.memo = m.trim();
    updateItem(game, finalize(it, game));
    toast('完成了，按「送出」後就不會再列出來');
  }
  function shiftYear(d) { return (+d.slice(0, 4) - 1) + d.slice(4); }
  function srchResults(q) {
    var game = S.game, SS = window.SORT_STORY, out = [];
    if (q) {
      var ql = q.toLowerCase();
      working(game).forEach(function (it) {
        var all = itemTexts(it);
        if (all.toLowerCase().indexOf(ql) >= 0) out.push({ go: 'item:' + it.id, kind: (APPS[it.app] || {}).label || it.app, title: itemLabel(game, it), text: snippet(all, ql) });
      });
      if (SS && SS.search) SS.search(game, q).forEach(function (r) { out.push(r.type === 'scene' ? { go: 'scene:' + r.key + ':' + r.idx, kind: '劇情', title: r.title, sub: r.sub, text: r.text } : { go: 'chat:' + r.room + ':' + (r.iso || ''), kind: 'Kakao', title: r.title, sub: r.sub, text: r.text }); });
      return out;
    }
    // 待辦清單
    working(game).forEach(function (it) {
      var r = [];
      if (allImages(it).some(function (p) { return /placeholder/i.test(p); })) r.push('還在用佔位圖');
      var memoTodo = TODO_ITEM_RE.test(it.memo || '');
      if (memoTodo) r.push('備註：' + memoNice(game, it.memo).slice(0, 30));
      if (it.status === 'draft') r.push('草稿（遊戲裡不顯示）');
      if (lateYear(game, it)) r.push('日期 ' + it.dateISO + ' 在遊戲結束之後');
      if (r.length) out.push({ go: 'item:' + it.id, kind: (APPS[it.app] || {}).label || it.app, title: itemLabel(game, it), text: r.join('、'), done: memoTodo ? it.id : '' });
    });
    if (SS && SS.todo) SS.todo(game).forEach(function (r) { out.push(r.type === 'scene' ? { go: 'scene:' + r.key + ':' + r.idx, kind: '劇情', title: r.title, sub: r.sub, text: r.text } : { go: 'chat:' + r.room + ':' + (r.iso || ''), kind: 'Kakao', title: r.title, sub: r.sub, text: r.text }); });
    return out;
  }
  var srchF = '';
  function srchFilter(f) {
    var game = S.game, SS = window.SORT_STORY;
    if (f === 'todo') return srchResults('');
    if (f === 'text') return SS && SS.textCheck ? SS.textCheck(game).map(function (x) { return { go: x.go, kind: x.kind, title: x.title || '', sub: x.sub, text: x.msg + (x.text ? '：' + String(x.text).slice(0, 60) : '') }; }) : [];
    var wk = Date.now() - 7 * 864e5;
    return working(game).filter(function (it) { return (it.updated || 0) > wk; }).sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); }).map(function (it) {
      var d = new Date(it.updated);
      return { go: 'item:' + it.id, kind: (APPS[it.app] || {}).label || it.app, title: itemLabel(game, it), text: (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' 改過' + (isDirty(game, it.id) ? '・未送出' : '') };
    });
  }
  // 放大鏡 = 清單：沒打字時 → 最上面待辦，下面照 App 分類的卡片；打字 → 搜尋全部（含劇情、KakaoTalk）
  var srchApp = 'all', srchTodoAll = false;
  function paintSearch() {
    var q = $('#srch-q').value.trim(), SS = window.SORT_STORY, st = SS && SS.state(S.game);
    var loading = GAMES[S.game] && GAMES[S.game].story && !(st && st.state === 'ready');
    function rowsHTML(list) {
      return list.map(function (r) {
        return '<button class="srch-r" data-go="' + esc(r.go) + '"><span class="srch-k">' + esc(r.kind) + '</span><span class="srch-t"><b>' + esc(r.title) + '</b>' + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') +
          '<span>' + esc(r.text || '') + '</span></span>' + (r.done ? '<span class="srch-done" data-srch-done="' + esc(r.done) + '">完成</span>' : '') + '</button>';
      }).join('');
    }
    if (q) {
      var list = srchResults(q);
      $('#srch-body').innerHTML = (list.length && !loading ? '<button class="srch-more" data-srch-rep>取代「' + esc(q) + '」…</button>' : '') + (list.length ? rowsHTML(list.slice(0, 120)) + (list.length > 120 ? '<div class="srch-none">還有 ' + (list.length - 120) + ' 筆，打更多字縮小範圍</div>' : '')
        : '<div class="srch-none">找不到「' + esc(q) + '」</div>') + (loading ? '<div class="srch-none">劇情還在讀取，等一下會一起搜尋</div>' : '');
      return;
    }
    var G = GAMES[S.game], items = working(S.game);
    var late = items.filter(function (it) { return lateYear(S.game, it); });
    var h = late.length ? '<button class="srch-more" data-srch-fixyear>' + late.length + ' 張照片的日期在遊戲結束之後 → 年份全部往前一年</button>' : '';
    // 篩選：只看還沒做完的、文字有問題的、這週改過的
    h += '<div class="srch-apps srch-filt">' + [['todo', '待補'], ['text', '文字問題'], ['week', '這週改過']].map(function (f) {
      return '<button class="chip' + (srchF === f[0] ? ' on' : '') + '" data-srch-f="' + f[0] + '">' + f[1] + '</button>';
    }).join('') + '</div>';
    if (srchF) {
      var fl = srchFilter(srchF);
      $('#srch-body').innerHTML = h + (fl.length ? rowsHTML(fl.slice(0, 200)) + (fl.length > 200 ? '<div class="srch-none">還有 ' + (fl.length - 200) + ' 筆</div>' : '') : '<div class="srch-none">' + (loading ? '劇情還在讀取…' : '沒有') + '</div>');
      return;
    }
    var apps = G.apps.filter(function (a) { return APPS[a]; });
    if (srchApp !== 'all' && apps.indexOf(srchApp) < 0) srchApp = 'all';
    apps = apps.filter(function (a) { return items.some(function (it) { return it.app === a; }); });
    h += '<div class="srch-apps">' + [['all', '全部']].concat(apps.map(function (a) { return [a, appFull(a)]; })).map(function (a) {
      var n = a[0] === 'all' ? items.length : items.filter(function (it) { return it.app === a[0]; }).length;
      return '<button class="chip' + (srchApp === a[0] ? ' on' : '') + '" data-srch-app="' + a[0] + '">' + esc(a[1]) + '<b>' + n + '</b></button>';
    }).join('') + '</div>';
    (srchApp === 'all' ? apps : [srchApp]).forEach(function (a) {
      var list = items.filter(function (it) { return it.app === a; });
      if (!list.length) return;
      h += (srchApp === 'all' ? '<div class="srch-h">' + esc(appFull(a)) + '（' + list.length + '）</div>' : '') + '<div class="srch-cards">' + list.map(cardHTML).join('') + '</div>';
    });
    if (!items.length) h += '<div class="srch-none">還沒有任何內容。到「手機」打開 App 就能新增</div>';
    $('#srch-body').innerHTML = h;
  }
  // 搜尋並取代：SORT 的內容（內文、留言、回覆、訊息、地點、上鎖標題、備註）＋劇情、每晚聊天、即時訊息；大小寫要一樣
  function repItem(it, f, r) {
    var n = 0, rp = function (t) { if (typeof t !== 'string' || t.indexOf(f) < 0) return t; n += t.split(f).length - 1; return t.split(f).join(r); };
    ['text', 'place', 'lockedTitle', 'memo'].forEach(function (k) { if (typeof it[k] === 'string') it[k] = rp(it[k]); });
    (it.comments || []).forEach(function (c) { if (!c) return; c.text = rp(c.text); (c.replies || []).forEach(function (x) { if (x) x.text = rp(x.text); }); });
    (it.messages || []).forEach(function (m) { if (m) m.text = rp(m.text); });
    return n;
  }
  function replaceFlow(f) {
    var game = S.game, SS = window.SORT_STORY, items = [], ni = 0;
    working(game).forEach(function (it) { var c = clone(it), n = repItem(c, f, f); if (n) { items.push(it.id); ni += n; } });
    Promise.resolve(SS && SS.replaceText ? SS.replaceText(game, f, f, true) : { n: 0 }).then(function (ds) {
      var total = ni + (ds.n || 0);
      if (!total) { toast('找不到完全一樣的「' + f + '」（取代要大小寫一樣）'); return; }
      var parts = [items.length ? items.length + ' 筆 App 內容' : '', ds.scenes ? ds.scenes + ' 段劇情' : '', ds.chats ? ds.chats + ' 段每晚聊天' : '', ds.live ? ds.live + ' 則即時訊息' : ''].filter(Boolean).join('、');
      ask('取代「' + f + '」（共 ' + total + ' 處：' + parts + '）', [{ key: 'r', label: '換成', value: f }], '取代').then(function (v) {
        if (!v || v.r === f) return;
        var r = v.r;
        items.forEach(function (id) { var it = working(game).filter(function (x) { return x.id === id; })[0]; if (!it) return; var c = clone(it); repItem(c, f, r); updateItem(game, finalize(c, game), true); });
        if (items.length) changed('item');
        toast('取代中…', 2000);
        Promise.resolve(SS && SS.replaceText && (ds.n || 0) ? SS.replaceText(game, f, r) : { failed: 0 }).then(function (res) {
          toast('換好了：' + total + ' 處（存成草稿，可以按復原一段一段改回來）' + (res.failed ? '；有 ' + res.failed + ' 段沒換成功' : ''), 4000);
          if (!$('#search').hidden) { $('#srch-q').value = r; paintSearch(); }
        });
      });
    });
  }
  function openSearch() {
    $('#search').hidden = false; document.body.classList.add('noscroll');
    var q = $('#srch-q'); q.value = ''; paintSearch(); setTimeout(function () { q.focus(); }, 50);
    var SS = window.SORT_STORY;
    if (SS && GAMES[S.game] && GAMES[S.game].story) Promise.resolve(SS.load(S.game)).then(function () { if (!$('#search').hidden) paintSearch(); });
  }
  function closeSearch() { $('#search').hidden = true; document.body.classList.remove('noscroll'); }
  function searchGo(go) {
    var m = /^(item|scene|chat|cal):(.*)$/.exec(go); if (!m) return;
    if (m[1] === 'cal') { closeSearch(); window.SORT_STORY.openCalAt(S.game, m[2]); return; }
    closeSearch();
    if (m[1] === 'item') { S.mode = 'sim'; LS.set('mode', 'sim'); render(); changed('mode'); if (window.SORT_SIM) window.SORT_SIM.show(m[2]); return; }
    if (m[1] === 'scene') { var p = m[2].lastIndexOf(':'); window.SORT_STORY.openSceneAt(S.game, m[2].slice(0, p), +m[2].slice(p + 1)); return; }
    var c = m[2].lastIndexOf(':'); if (window.SORT_SIM) window.SORT_SIM.openChat(m[2].slice(0, c), m[2].slice(c + 1) || null);
  }
  /* ---------------- 復原：最近 50 個修改（App 內容、劇情檔） ---------------- */
  var UNDO = [];
  // entry = { game, label, key（一樣的 key 在 2 秒內連續改 = 算同一步）, undo: function }
  function pushUndo(e) {
    var last = UNDO[UNDO.length - 1];
    if (last && e.key && last.key === e.key && last.game === e.game && Date.now() - last.at < 2000) { last.at = Date.now(); return; }
    e.at = Date.now(); UNDO.push(e); if (UNDO.length > 50) UNDO.shift();
    paintUndo();
  }
  function paintUndo() {
    var b = $('#btn-undo'); if (!b) return;
    var mine = UNDO.filter(function (x) { return x.game === S.game; });
    b.hidden = !mine.length;
    if (mine.length) b.title = '復原：' + mine[mine.length - 1].label;
  }
  function undo() {
    for (var i = UNDO.length - 1; i >= 0; i--) {
      if (UNDO[i].game !== S.game) continue;
      var e = UNDO.splice(i, 1)[0];
      try { e.undo(); toast('已復原：' + e.label); } catch (err) { toast('沒辦法復原：' + err.message); }
      paintUndo(); return;
    }
  }
  function clearUndo(game) { UNDO = UNDO.filter(function (x) { return x.game !== game; }); paintUndo(); }
  function itemUndo(game, id, label) {
    var d = S.g[game].draft, sn = { ch: id in d.changes ? clone(d.changes[id]) : undefined, del: !!d.deleted[id], order: d.order.slice() };
    pushUndo({ game: game, key: label === '刪除' ? null : 'item:' + id, label: label, undo: function () {
      var dd = S.g[game].draft;
      if (sn.ch === undefined) delete dd.changes[id]; else dd.changes[id] = sn.ch;
      if (sn.del) dd.deleted[id] = 1; else delete dd.deleted[id];
      dd.order = sn.order; saveDraft(game); changed('item');
    } });
  }
  /* ---------------- 每一筆的修改紀錄（存在這台裝置；每筆最多 20 個版本，一分鐘內連續改算同一版） ---------------- */
  var HIST_MAX = 20, HIST_ITEMS = 300;
  function histAll(game) { return LS.get('hist_' + game, {}) || {}; }
  // 別台的修改紀錄（跟著草稿同步）：同一筆的版本照時間合在一起
  function histMerge(game, rh) {
    try {
      var all = histAll(game), n = 0;
      Object.keys(rh || {}).forEach(function (id) {
        var L = (all[id] || []).slice(), seen = {};
        L.forEach(function (h) { seen[h.at] = 1; });
        (rh[id] || []).forEach(function (h) { if (h && !seen[h.at]) { L.push(h); seen[h.at] = 1; n++; } });
        L.sort(function (a, b) { return a.at - b.at; });
        if (L.length > HIST_MAX) L = L.slice(L.length - HIST_MAX);
        all[id] = L;
      });
      if (!n) return;
      var ids = Object.keys(all);
      if (ids.length > HIST_ITEMS) ids.sort(function (a, b) { var x = all[a], y = all[b]; return x[x.length - 1].at - y[y.length - 1].at; }).slice(0, ids.length - HIST_ITEMS).forEach(function (id) { delete all[id]; });
      LS.set('hist_' + game, all);
    } catch (e) {}
  }
  function histOf(game, id) { return (histAll(game)[id] || []).slice(); }
  function histStrip(v) { if (!v) return null; var o = clone(v); delete o.updated; delete o.created; return o; }
  function histAdd(game, id, before, after) {
    try {
      var all = histAll(game), L = all[id] || [], now = Date.now();
      if (!L.length && before) L.push({ at: before.updated || now - 1, v: histStrip(before), first: 1 });
      var v = histStrip(after), last = L[L.length - 1];
      if (last && !last.first && now - last.at < 60000 && !!last.v === !!v) { last.at = now; last.v = v; }
      else if (!last || JSON.stringify(last.v) !== JSON.stringify(v)) L.push({ at: now, v: v });
      if (L.length > HIST_MAX) L = L.slice(L.length - HIST_MAX);
      all[id] = L;
      var ids = Object.keys(all);
      if (ids.length > HIST_ITEMS) ids.sort(function (x, y) { return all[x][all[x].length - 1].at - all[y][all[y].length - 1].at; }).slice(0, ids.length - HIST_ITEMS).forEach(function (x) { delete all[x]; });
      LS.set('hist_' + game, all);
    } catch (e) { /* 存不下就算了，不影響修改 */ }
  }
  var HIST_KEYS = { text: '文字', images: '照片', video: '影片', status: '狀態', date: '日期', time: '時間', app: '種類', comments: '留言', memo: '備註', raw: '遊戲設定', people: '照片裡的人', by: '發文的人', title: '標題' };
  function histDiff(a, b) {
    if (!a || !b) return '';
    var ks = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) { if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) ks[HIST_KEYS[k] || '其他'] = 1; });
    return Object.keys(ks).join('、');
  }
  function histWhen(t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function historyFlow(game, id) {
    var L = histOf(game, id);
    if (!L.length) { toast('這一筆還沒有修改紀錄（在這台裝置改過才會有）'); return; }
    var cur = histStrip(getItem(game, id));
    var opts = L.map(function (h, i) {
      var prev = i ? L[i - 1].v : null, same = JSON.stringify(h.v) === JSON.stringify(cur);
      var what = !h.v ? '刪除' : h.first ? '改之前' : prev ? (histDiff(prev, h.v) || '修改') : '新增';
      return { label: histWhen(h.at) + '　' + what + (same ? '（現在）' : ''), value: String(i), hint: h.v ? String(h.v.text || '').replace(/\s+/g, ' ').slice(0, 40) : '' };
    }).reverse();
    menu('修改紀錄（點一個版本可以看、還原）', opts).then(function (v) {
      if (v == null) return;
      var h = L[+v]; if (!h) return;
      if (!h.v) { toast('這個版本是「刪除」'); return; }
      var body = String(h.v.text || '（沒有文字）') + ((h.v.images || []).length ? '\n\n照片 ' + h.v.images.length + ' 張' : '');
      confirmPop(histWhen(h.at) + ' 的版本：\n\n' + body.slice(0, 600) + '\n\n要還原成這個版本嗎？', '還原', false).then(function (ok) {
        if (!ok) return;
        var o = clone(h.v); o.id = id; updateItem(game, o); toast('已還原成 ' + histWhen(h.at) + ' 的版本（存成草稿）', 3000);
      });
    });
  }
  function updateItem(game, item, quiet) {
    var d = S.g[game].draft;
    histAdd(game, item.id, getItem(game, item.id), item);
    itemUndo(game, item.id, isNewItem(game, item.id) && !(item.id in d.changes) ? '新增' : '修改');
    markBase(game, item.id);
    item.updated = Date.now(); if (!item.created) item.created = item.updated;
    d.changes[item.id] = clone(item);
    delete d.deleted[item.id];
    if (isNewItem(game, item.id) && d.order.indexOf(item.id) < 0) d.order.unshift(item.id);
    saveDraft(game);
    if (!quiet) changed('item');
  }
  function removeItem(game, id) {
    var d = S.g[game].draft;
    histAdd(game, id, getItem(game, id), null);
    itemUndo(game, id, '刪除');
    markBase(game, id);
    delete d.changes[id];
    d.order = d.order.filter(function (x) { return x !== id; });
    if (!isNewItem(game, id)) d.deleted[id] = 1;
    saveDraft(game); changed('item');
  }
  // 只放棄一筆草稿：'item:id' 或 'file:劇情檔'
  function discardOne(game, key) {
    var m = /^(item|file):(.*)$/.exec(key || ''); if (!m) return;
    if (m[1] === 'item') {
      var d = S.g[game].draft, id = m[2];
      delete d.changes[id]; delete d.deleted[id]; if (d.base) delete d.base[id];
      d.order = d.order.filter(function (x) { return x !== id; });
      saveDraft(game);
    } else { EXT.forEach(function (x) { if (x.discardFile) x.discardFile(game, m[2]); }); if (m[2] === 'js/data.js') resetDataOverlay(game); }
    clearUndo(game); changed('item');
  }
  function discardDraft(game) {
    EXT.forEach(function (x) { if (x.discard) x.discard(game); });
    resetDataOverlay(game);
    clearUndo(game);
    S.g[game].draft = { changes: {}, order: [], deleted: {} };
    LS.del('draft_' + game); changed('item');
  }
  // 一筆裡所有的照片（主照片＋留言、訊息裡的照片）
  // 遊戲的成員（劇情檔讀好之後才有）
  function castOf(game) { var SS = window.SORT_STORY, site = SS && SS.dataSite && SS.dataSite(game); return (site && site.cast) || []; }
  // 放在誰的手機（相簿、備忘錄；預設＝玩家自己的手機。成員的手機在劇情「拿手機查」時才看得到）
  function ownerHTML(it) {
    var cs = castOf(E.game); if (!cs.length || (it.app !== 'photos' && it.app !== 'notes')) return '';
    return field('放在誰的手機', '<select data-f="owner"><option value="">玩家自己的手機</option>' + cs.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (it.owner === c.id ? ' selected' : '') + '>' + esc((c.short || c.name || c.id) + ' 的手機') + '</option>';
    }).join('') + '</select>', it.owner ? '只會在劇情「拿手機查」看這個成員的手機時出現' : '');
  }
  // 照片裡有誰（點選；成員統計、組合統計用）
  function peopleHTML(it) {
    var cs = castOf(E.game); if (!cs.length) return '';
    return '<div class="row"><div class="lbl">' + (it.app === 'x' ? '照片／影片裡有誰（和發文的人分開算）' : '照片裡有誰') + '</div><div class="people-pick">' + cs.concat([{ id: '_none', short: '沒有人' }]).map(function (c) {
      return '<label class="chip"><input type="checkbox" data-person="' + esc(c.id) + '"' + ((it.people || []).indexOf(c.id) >= 0 ? ' checked' : '') + '><span>' + esc((c.emoji ? c.emoji + ' ' : '') + (c.short || c.name || c.id)) + '</span></label>';
    }).join('') + '</div></div>';
  }
  function allImages(it) {
    return (it.images || []).concat((it.comments || []).concat(it.messages || []).map(function (r) { return r.image || r.video; }).filter(Boolean));
  }
  // 影片的封面圖（xxx_poster.jpg）：選影片時自動產生的，或之前送出時記在 posters 裡的
  function posterPath(p) { return String(p).replace(/\.\w+$/, '') + '_poster.jpg'; }
  function postersOf(it) {
    var had = it.posters || [];
    return allImages(it).filter(function (p) { return VID_RE.test(p); }).map(posterPath)
      .filter(function (pp) { return S.blobs[pp] || had.indexOf(pp) >= 0; });
  }
  function mediaFiles(it) { return allImages(it).concat(postersOf(it)); }
  // 還沒有封面的影片（之前上傳的）：[{ id, path }]
  function noPosterVideos(game) {
    var out = [];
    working(game, true).forEach(function (it) {
      var have = postersOf(it);
      allImages(it).forEach(function (p) { if (VID_RE.test(p) && (S.blobs[p] || isSortImg(game, p)) && have.indexOf(posterPath(p)) < 0) out.push({ id: it.id, path: p }); });
    });
    return out;
  }
  // 一支一支截第一個畫面 → 存成封面；那幾筆變成草稿（送出時封面一起上傳）
  function makePosters(game) {
    var list = noPosterVideos(game), ok = 0, ids = {};
    if (!list.length) { toast('影片都有封面了'); return Promise.resolve(); }
    function one(i) {
      if (i >= list.length) return Promise.resolve();
      busy('做封面… ' + (i + 1) + '／' + list.length);
      var x = list[i], src = S.blobs[x.path] ? Promise.resolve(S.blobs[x.path].blob)
        : fetch(rawUrl(game, x.path)).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { return b && typed(x.path, b); });
      return src.then(function (b) { return b ? videoThumb(b) : null; }).then(function (th) {
        if (th) { putBlob(posterPath(x.path), th); ids[x.id] = 1; ok++; }
      }).catch(function () {}).then(function () { return one(i + 1); });
    }
    return one(0).then(function () {
      busy('');
      Object.keys(ids).forEach(function (id) { var it = getItem(game, id); if (it) updateItem(game, withPosters(clone(it)), true); });
      changed('item');
      toast(ok === list.length ? '做好 ' + ok + ' 張封面，按「送出」後遊戲就會用' : '做好 ' + ok + ' 張，' + (list.length - ok) + ' 支影片讀不到（可以重新選一次那支影片）', 4000);
    });
  }
  function withPosters(it) {
    var ps = postersOf(it);
    if (ps.length) it.posters = ps; else delete it.posters;
    return it;
  }

  // 送出前：列出這次要改什麼
  var FIELD_NAMES = { text: '內文', images: '照片', status: '狀態', comments: '留言／回覆', messages: '訊息', account: '帳號', room: '聊天室',
    dateISO: '日期', timeHM: '時間', time: '時間', place: '地點', likes: '按讚數', reposts: '轉發數', saves: '收藏數', shares: '分享數', views: '查看次數',
    commentsCount: '留言數', posters: '影片封面', people: '照片裡的人', likedBy: '按讚的人', fromISO: '出現日期', pinned: '釘選', favorite: '喜好', lockedTitle: '鎖住時的標題', memo: '備註', raw: '遊戲設定（線索、出現條件）' };
  function changedFields(a, b) {
    var keys = {};
    Object.keys(a || {}).concat(Object.keys(b || {})).forEach(function (k) { keys[k] = 1; });
    // 比內容：欄位順序不同、空字串和沒有欄位都當作一樣
    function canon(v) {
      if (v === '' || v == null || (Array.isArray(v) && !v.length)) return null;
      if (Array.isArray(v)) return v.map(canon);
      if (typeof v === 'object') { var o = {}; Object.keys(v).sort().forEach(function (k) { var c = canon(v[k]); if (c !== null) o[k] = c; }); return o; }
      return v;
    }
    var seen = {};
    return Object.keys(keys).filter(function (k) { return FIELD_NAMES[k] && JSON.stringify(canon((a || {})[k])) !== JSON.stringify(canon((b || {})[k])); })
      .map(function (k) { return FIELD_NAMES[k]; }).filter(function (n) { return seen[n] ? false : (seen[n] = 1); });
  }
  function itemLabel(game, it) {
    var t = (it.account ? '@' + it.account + ' ' : '') + (it.text || '').split('\n')[0];
    return (APPS[it.app] ? APPS[it.app].label : it.app) + '｜' + (t.trim() || (allImages(it).length + ' 張照片')).slice(0, 40);
  }
  // 送出前檢查：SORT 的內容＋劇情（EXT 的 check）。GitHub 上的檔案清單一次讀完，用來檢查照片在不在
  function sendChecks(game) {
    var G = GAMES[game], g = S.g[game];
    return gh('/repos/' + G.repo + '/git/trees/' + encodeURIComponent(g.branch) + '?recursive=1').then(function (t) {
      var have = {}; (t.tree || []).forEach(function (x) { have[x.path] = 1; }); return have;
    }).catch(function () { return null; }).then(function (have) {
      function fileOk(p) { return !p || /^(https?:|data:|blob:)/.test(p) || !have || !!have[p] || !!S.blobs[p]; }
      var out = [], acc = { ig: {}, x: {} };
      accountsFor('ig', game).forEach(function (a) { acc.ig[a.id] = 1; });
      accountsFor('x', game).forEach(function (a) { acc.x[a.id] = 1; });
      working(game).forEach(function (it) {
        if (it.status === 'draft') return;
        var where = itemLabel(game, it);
        allImages(it).forEach(function (p) { if (!fileOk(p)) out.push({ where: where, msg: '有一張照片找不到了，請重新選' }); });
        if ((it.app === 'ig' || it.app === 'x') && it.account && !acc[it.app][it.account]) out.push({ where: where, msg: '帳號 @' + it.account + ' 不在遊戲裡' });
        if (it.app === 'ig' && !(it.images || []).length) out.push({ where: where, msg: '沒有照片，遊戲裡不會顯示' });
        if (it.app === 'notes' && (it.status === 'public' || it.status === 'private') && !String(it.text || '').trim()) out.push({ where: where, msg: '沒有內文，遊戲裡不會顯示' });
      });
      return Promise.all(EXT.filter(function (x) { return x.check; }).map(function (x) { return Promise.resolve(x.check(game, fileOk)).catch(function () { return []; }); }))
        .then(function (rs) { return rs.reduce(function (a, r) { return a.concat(r || []); }, out); });
    });
  }
  function checksHTML(list) {
    if (!list.length) return '<div class="ck ok">檢查過了，沒有發現問題</div>';
    var hard = list.filter(function (x) { return !x.soft; }), soft = list.filter(function (x) { return x.soft; });
    function rows(l) { return l.map(function (x) { return '<div class="ck-row"><b>' + esc(x.where) + '</b><span>' + esc(x.msg) + '</span></div>'; }).join(''); }
    return '<details class="ck"' + (hard.length ? ' open' : '') + '><summary>' + (hard.length ? '發現 ' + hard.length + ' 個可能會讓遊戲出錯的地方' : '') + (hard.length && soft.length ? '，' : '') + (soft.length ? soft.length + ' 個提醒' : '') + '</summary>' + rows(hard) + rows(soft) + '</details>';
  }
  function previewSend(game) {
    var g = S.g[game], d = g.draft, cf = conflicts(game), rows = [];
    Object.keys(d.changes).forEach(function (id) {
      var sv = serverItem(game, id), it = d.changes[id];
      rows.push({ kind: sv ? '修改' : '新增', label: itemLabel(game, it), fields: sv ? changedFields(sv, it) : [], conflict: cf.indexOf(id) >= 0, sel: 'item:' + id, go: 'item:' + id });
    });
    Object.keys(d.deleted).forEach(function (id) {
      var sv = serverItem(game, id);
      if (d.changes[id]) return;
      rows.push({ kind: '刪除', label: sv ? itemLabel(game, sv) : '一筆內容', fields: [], conflict: cf.indexOf(id) >= 0, sel: 'item:' + id });
    });
    EXT.forEach(function (x) { rows = rows.concat((x.rows(game) || []).map(function (r) { r.sel = 'file:' + r.path; return r; })); });
    var skip = sendSkip = {};
    var html = '<div class="pv-list">' + rows.map(function (r) {
      var go = function (g, t) { return g ? '<a class="pv-go" data-pvgo="' + esc(g) + '">' + esc(t) + ' ›</a>' : esc(t); };
      return '<div class="pv-row"><label class="pv-ck"><input type="checkbox" checked data-sk="' + esc(r.sel) + '"></label><span class="pv-kind ' + (r.kind === '新增' ? 'add' : r.kind === '刪除' ? 'del' : 'mod') + '">' + r.kind + '</span>' +
        '<div><b>' + go(r.go, r.label) + '</b>' + (r.links ? '<small class="pv-links">' + r.links.map(function (l) { return go(l.go, l.label); }).join('、') + '</small>' : '') +
        (r.fields.length ? '<small>改了：' + esc(r.fields.join('、')) + '</small>' : '') +
        (r.conflict ? '<small class="pv-warn">別台裝置已經改過這一筆，送出會蓋掉它</small>' : '') + '</div>' +
        '<button type="button" class="pv-del" data-pvdel="' + esc(r.sel) + '" data-pvlabel="' + esc(r.label) + '" data-pvkind="' + esc(r.kind) + '">刪除草稿</button></div>';
    }).join('') + '</div><div id="send-checks" class="ck">送出前檢查中…</div>';
    var pr = sheetPop('送出到 ' + GAMES[game].name + '（' + rows.length + ' 筆）', html, cf.length ? '還是要送出' : '送出');
    var pop = $('#pop');
    var onCh = function (e) {
      var k = e.target.getAttribute && e.target.getAttribute('data-sk'); if (!k) return;
      if (e.target.checked) delete skip[k]; else skip[k] = 1;
      var ok = pop.querySelector('[data-pop-ok]'), n = rows.length - Object.keys(skip).length;
      if (ok) { ok.textContent = n ? (cf.length ? '還是要送出' : '送出') + '（' + n + ' 筆）' : '沒有要送的'; ok.disabled = !n; }
    };
    pop.addEventListener('change', onCh);
    var onGo = function (e) {
      var dl = e.target.closest('[data-pvdel]');
      if (dl) {
        e.stopPropagation(); closePop(null);
        var k = dl.getAttribute('data-pvdel'), kind = dl.getAttribute('data-pvkind');
        var what = kind === '新增' ? '這一筆會整個不見' : kind === '刪除' ? '這一筆會留在遊戲裡（不刪了）' : kind === '設定' ? '這次改的遊戲設定（數字、節日、帳號資料、線索位置…）都會回到遊戲裡現在的樣子' : kind === '劇情' ? '這個檔案這次改的劇情、排程都會回到遊戲裡現在的樣子' : '改的內容會回到遊戲裡現在的樣子';
        confirmPop('刪除「' + dl.getAttribute('data-pvlabel') + '」的草稿？\n' + what, '刪除草稿', true).then(function (ok) {
          if (ok) { discardOne(game, k); toast('已刪除這筆草稿'); }
          if (pending(game)) previewSend(game).then(function (ok2) { if (ok2) sendBatches(game); });
        });
        return;
      }
      var a = e.target.closest('[data-pvgo]'); if (!a) return;
      e.stopPropagation(); closePop(null); pop.removeEventListener('click', onGo, true);
      searchGo(a.getAttribute('data-pvgo'));
    };
    pop.addEventListener('click', onGo, true);
    pr.then(function () { pop.removeEventListener('click', onGo, true); pop.removeEventListener('change', onCh); });
    sendChecks(game).then(function (list) { var el = document.getElementById('send-checks'); if (el) el.outerHTML = checksHTML(list); });
    return pr;
  }
  var sendSkip = {};
  // 自訂內容的小視窗：按確定回傳 true
  function sheetPop(title, html, okLabel, cancelLabel) {
    return new Promise(function (res) {
      if (popResolve) closePop(null);
      popResolve = res;
      $('#pop').innerHTML = '<div class="pop-bg" data-pop-close></div><div class="pop-card form">' +
        '<div class="pop-title">' + esc(title) + '</div>' + html +
        '<div class="pop-btns"><button type="button" class="pop-btn ghost" data-pop-close>' + esc(cancelLabel || '取消') + '</button>' +
        (okLabel ? '<button type="button" class="pop-btn" data-pop-ok>' + esc(okLabel) + '</button>' : '') + '</div></div>';
      $('#pop').hidden = false;
      $('#pop').onclick = function (e) {
        if (e.target.closest('[data-pop-close]')) closePop(null);
        else if (e.target.closest('[data-pop-ok]')) closePop(true);
        else if (e.target.closest('[data-pop-val]')) closePop(e.target.closest('[data-pop-val]').getAttribute('data-pop-val'));
      };
    });
  }

  /* ---------------- 分批送出：幾筆一批、劇情檔一個檔一批；一批失敗就停下來，已送出的留在遊戲裡，剩下的還是草稿 ---------------- */
  var BATCH_ITEMS = 8, BATCH_BYTES = 12 * 1024 * 1024;
  function sendBatches(game) {
    var g = S.g[game], d = g.draft, G = GAMES[game];
    if (!pending(game)) return Promise.resolve();
    if (g.state !== 'ready') { toast(g.state === 'nosupport' ? '這個分支還沒有 SORT 支援，請看清單上的說明' : '還在讀取，請稍等'); return Promise.resolve(); }
    var skip = sendSkip || {}; sendSkip = {};
    var ids = Object.keys(d.changes).concat(Object.keys(d.deleted).filter(function (id) { return !d.changes[id]; })).filter(function (id) { return !skip['item:' + id]; });
    var batches = [], cur = null;
    ids.forEach(function (id) {
      var it = d.changes[id], size = 0;
      if (it) mediaFiles(it).forEach(function (p) { if (S.blobs[p]) size += S.blobs[p].blob.size || 0; });
      if (!cur || cur.ids.length >= BATCH_ITEMS || (cur.ids.length && cur.size + size > BATCH_BYTES)) { cur = { ids: [], size: 0 }; batches.push(cur); }
      cur.ids.push(id); cur.size += size;
    });
    EXT.forEach(function (x) { (x.files(game) || []).forEach(function (f) { if (!skip['file:' + f.path]) batches.push({ file: f, ext: x }); }); });
    if (!batches.length) return Promise.resolve();
    var total = batches.length, done = 0, sentItems = 0, sentFiles = 0;
    function one(b) {
      if (b.file) {
        // 劇情檔裡用到的、還沒上傳的照片（例如新上傳的背景）一起送
        var fimgs = Object.keys(S.blobs).filter(function (p) { return b.file.content && b.file.content.indexOf('"' + p + '"') >= 0; }).map(function (p) { return { path: p, blob: S.blobs[p].blob }; });
        return commit(game, function (items) { return items; }, fimgs, [], 'SORT：劇情 ' + b.file.path.split('/').pop(), [b.file]).then(function (items) {
          g.items = items; if (b.ext.sentFiles) b.ext.sentFiles(game, [b.file.path], b.file.merged ? b.file.content : null); sentFiles++;
          fimgs.forEach(function (f) { dropBlobFromIdb(f.path); });
        });
      }
      var dd = g.draft, changes = {}, deleted = {};
      b.ids.forEach(function (id) {
        if (dd.changes[id]) {
          // GitHub 上那筆已經有的封面（例如後來補做的）：草稿裡沒有也要留著，不然送出會被刪掉
          var c = clone(dd.changes[id]), sv = g.items.filter(function (x) { return x.id === id; })[0];
          if (sv && sv.posters) c.posters = (c.posters || []).concat(sv.posters.filter(function (pp) { return (c.posters || []).indexOf(pp) < 0 && allImages(c).some(function (v) { return posterPath(v) === pp; }); }));
          changes[id] = withPosters(c);
        } else if (dd.deleted[id]) deleted[id] = 1;
      });
      var order = dd.order.filter(function (id) { return changes[id]; });
      var mine = {}; Object.keys(changes).forEach(function (id) { mediaFiles(changes[id]).forEach(function (p) { mine[p] = 1; }); });
      var files = Object.keys(mine).filter(function (p) { return S.blobs[p]; }).map(function (p) { return { path: p, blob: S.blobs[p].blob }; });
      // 這批改掉、刪掉的那幾筆原本用的照片（commit 裡會再確認沒有別筆在用才刪）
      // 照片搬到別筆（草稿庫、別的貼文、KakaoTalk 訊息）時，新的那筆可能在下一批才送：還有草稿或劇情在用的照片不刪
      var keep = {}; Object.keys(dd.changes).forEach(function (id) { mediaFiles(dd.changes[id]).forEach(function (p) { keep[p] = 1; }); });
      var SST = window.SORT_STORY && window.SORT_STORY.state(game), texts = [];
      if (SST && SST.data) { texts.push(SST.data.text || '', SST.data.orig || ''); Object.keys(SST.files || {}).forEach(function (k) { texts.push(SST.files[k].text || '', SST.files[k].orig || ''); }); }
      function inStory(p) { return texts.some(function (t) { return t.indexOf(p) >= 0; }); }
      var removed = [];
      g.items.forEach(function (x) { if (changes[x.id] || deleted[x.id]) mediaFiles(x).forEach(function (p) { if (!mine[p] && !keep[p] && !inStory(p)) removed.push(p); }); });
      return commit(game, function (items) {
        items = items.filter(function (x) { return !deleted[x.id]; }).map(function (x) { return changes[x.id] || x; });
        var have = {}; items.forEach(function (x) { have[x.id] = 1; });
        order.slice().reverse().forEach(function (id) { if (changes[id] && !have[id]) items.unshift(changes[id]); });
        return items;
      }, files, removed, 'SORT：更新 ' + b.ids.length + ' 筆', []).then(function (items) {
        g.items = items;
        var d2 = g.draft;
        b.ids.forEach(function (id) { delete d2.changes[id]; delete d2.deleted[id]; if (d2.base) delete d2.base[id]; });
        d2.order = d2.order.filter(function (id) { return b.ids.indexOf(id) < 0; });
        saveDraft(game);
        files.forEach(function (f) { dropBlobFromIdb(f.path); });
        sentItems += b.ids.length;
      });
    }
    function next() {
      if (done >= total) return Promise.resolve();
      var b = batches[done];
      busyPre = total > 1 ? '第 ' + (done + 1) + '／' + total + ' 批：' : '';
      return one(b).then(function () { done++; changed('item'); return new Promise(function (r) { setTimeout(r, total > 1 ? 600 : 0); }); }).then(next);
    }
    return next().then(function () {
      busyPre = ''; busy('');
      if (!pending(game)) { EXT.forEach(function (x) { if (x.sent) x.sent(game); }); clearUndo(game); }
      changed('sent');
      toast('已送出' + (total > 1 ? '（分 ' + total + ' 批）' : '') + '！1～2 分鐘後 ' + G.name + ' 就會更新', 3500);
    }).catch(function (e) {
      busyPre = ''; busy('');
      changed('sent');
      if (e && e.nosupport) { g.state = 'nosupport'; changed('load'); toast('這個分支還沒有 SORT 支援', 3500); return; }
      var b = batches[done], what = b && b.file ? (window.SORT_STORY && window.SORT_STORY.fileLabel ? window.SORT_STORY.fileLabel(b.file.path) : '劇情檔') : '第 ' + (done + 1) + ' 批（' + ((b && b.ids.length) || 0) + ' 筆）';
      sheetPop('送出到一半停下來了', '<div class="ck">' + (done ? '已經送出 ' + done + ' 批（' + sentItems + ' 筆內容' + (sentFiles ? '、' + sentFiles + ' 個劇情檔' : '') + '），遊戲裡會更新。<br>' : '') +
        '送 ' + esc(what) + ' 的時候失敗：<br><b>' + esc(errText(e)) + '</b><br><br>還沒送出的都還是草稿，可以等一下再按一次「送出」，會從這裡接著送。</div>', null, '知道了');
    });
  }

  /* ---------------- 小視窗（選單、輸入、確認） ---------------- */
  var popResolve = null;
  // 長按開的選單：手指還沒放開前（和放開後一下下）點到的不算，免得放開時誤按到選項
  var popBlock = 0;
  function holdPop(on) { popBlock = Date.now() + (on ? 4000 : 450); }
  function popBlocked(e) { if (Date.now() < popBlock) { e.preventDefault(); e.stopPropagation(); return true; } return false; }
  function closePop(v) {
    var r = popResolve; popResolve = null;
    $('#pop').hidden = true; $('#pop').innerHTML = '';
    if (r) r(v);
  }
  // 選單：options = [{ label, value, danger, hint, on }]
  /* ---------------- 電腦也能捲：滾輪捲橫向的列、背景鎖住跟著畫面上的視窗走 ---------------- */
  // 滑鼠滾輪在橫向的列（按鈕列、分類、相簿…）上：上下滾 = 左右捲（捲到底就照常捲整頁）
  function hScroller(el) {
    for (; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
      if (el.scrollWidth <= el.clientWidth + 1) continue;
      var cs = getComputedStyle(el); if (!/(auto|scroll)/.test(cs.overflowX)) continue;
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) return null;   // 本來就能上下捲的就不動
      return el;
    }
    return null;
  }
  document.addEventListener('wheel', function (e) {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    var el = hScroller(e.target); if (!el) return;
    var max = el.scrollWidth - el.clientWidth, d = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    if ((d < 0 && el.scrollLeft <= 0) || (d > 0 && el.scrollLeft >= max - 1)) return;
    el.scrollLeft += d; e.preventDefault();
  }, { passive: false });
  // 背景不能捲（noscroll）只在真的有蓋在上面的視窗時：避免關掉視窗後整頁捲不動，或兩層視窗關掉一層就能捲
  function overlayOpen() {
    return ['search', 'editor', 'settings'].some(function (id) { var el = document.getElementById(id); return el && !el.hidden; }) || !!document.querySelector('body > .cs');
  }
  function syncScroll() { var want = overlayOpen(); if (document.body.classList.contains('noscroll') !== want) document.body.classList.toggle('noscroll', want); }
  new MutationObserver(syncScroll).observe(document.body, { childList: true, attributes: true, attributeFilter: ['class', 'hidden'], subtree: false });
  ['search', 'editor', 'settings'].forEach(function (id) { var el = document.getElementById(id); if (el) new MutationObserver(syncScroll).observe(el, { attributes: true, attributeFilter: ['hidden'] }); });
  // 說明文字（.nt-help）只露一行，點了展開／收起（點裡面的連結、按鈕照常）
  document.addEventListener('click', function (e) {
    var h = e.target.closest && e.target.closest('.nt-help'); if (!h || e.target.closest('a, button, input, select, textarea')) return;
    h.classList.toggle('open');
  });
  function menu(title, options) {
    return new Promise(function (res) {
      if (popResolve) closePop(null);
      popResolve = res;
      $('#pop').innerHTML = '<div class="pop-bg" data-pop-close></div><div class="pop-card menu">' +
        (title ? '<div class="pop-title' + (title.indexOf('\n') >= 0 ? ' pre' : '') + '">' + esc(title) + '</div>' : '') +
        options.map(function (o, i) {
          if (o.head) return '<div class="pop-head">' + esc(o.head) + '</div>';   // 分組標題（不能點）
          return '<button class="pop-opt' + (o.danger ? ' danger' : '') + (o.on ? ' on' : '') + '" data-pop-i="' + i + '">' + esc(o.label) +
            (o.hint ? '<small>' + esc(o.hint) + '</small>' : '') + '</button>';
        }).join('') +
        '<button class="pop-opt cancel" data-pop-close>取消</button></div>';
      $('#pop').hidden = false;
      $('#pop').onclick = function (e) {
        if (popBlocked(e)) return;
        var b = e.target.closest('[data-pop-i], [data-pop-close]');
        if (!b) return;
        if (b.hasAttribute('data-pop-close')) closePop(null);
        else closePop(options[+b.getAttribute('data-pop-i')].value);
      };
    });
  }
  // 輸入：fields = [{ key, label, type: text/textarea/number/date/time/select/check, value, options, placeholder, hint, list }]
  function ask(title, fields, okLabel) {
    return new Promise(function (res) {
      if (popResolve) closePop(null);
      popResolve = res;
      $('#pop').innerHTML = '<div class="pop-bg" data-pop-close></div><form class="pop-card form" autocomplete="off">' +
        '<div class="pop-title">' + esc(title) + '</div>' +
        fields.map(function (f, fi) {
          var v = f.value == null ? '' : f.value, h = '';
          if (f.type === 'textarea') h = '<textarea name="' + f.key + '" placeholder="' + esc(f.placeholder || '') + '">' + esc(v) + '</textarea>';
          // chips：一排按鈕（可以有頭貼），點一下就選好
          else if (f.type === 'chips') h = '<div class="pop-chips">' + f.options.map(function (o) {
            return '<button type="button" class="pop-chip' + (String(o[0]) === String(v) ? ' on' : '') + '" data-chip="' + esc(f.key) + '" data-v="' + esc(o[0]) + '">' +
              (o[2] ? '<img src="' + esc(o[2]) + '" alt="">' : '') + '<span>' + esc(o[1]) + '</span></button>';
          }).join('') + '</div><input type="hidden" name="' + f.key + '" value="' + esc(v) + '">';
          // multi：一排按鈕，可以選好幾個（值 = 陣列）
          else if (f.type === 'multi') { var mv = [].concat(v || []).map(String); h = '<div class="pop-chips">' + (f.options || []).map(function (o) {
            return '<button type="button" class="pop-chip' + (mv.indexOf(String(o[0])) >= 0 ? ' on' : '') + '" data-mchip="' + esc(f.key) + '" data-v="' + esc(o[0]) + '"><span>' + esc(o[1]) + '</span></button>';
          }).join('') + (f.options && f.options.length ? '' : '<small>（還沒有可以選的）</small>') + '</div><input type="hidden" name="' + f.key + '" value="' + esc(mv.join('\n')) + '">'; }
          else if (f.type === 'select') h = '<select name="' + f.key + '">' + f.options.map(function (o) {
            return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
          }).join('') + '</select>';
          else if (f.type === 'check') return '<label class="pop-check"><input type="checkbox" name="' + f.key + '"' + (v ? ' checked' : '') + '>' + esc(f.label) + '</label>';
          // signed：可以填負數的數字欄（加減分）。手機的數字鍵盤沒有負號，所以旁邊放一顆「±」切換正負
          else if (f.type === 'number' && f.signed) h = '<span class="pop-signed"><button type="button" class="pop-sign" data-sign="' + esc(f.key) + '" aria-label="切換正負">±</button>' +
            '<input type="text" name="' + f.key + '" value="' + esc(v) + '" placeholder="' + esc(f.placeholder || '') + '" inputmode="decimal" autocomplete="off" autocapitalize="off"></span>';
          else h = '<input type="' + (f.type || 'text') + '" name="' + f.key + '" value="' + esc(v) + '" placeholder="' + esc(f.placeholder || '') + '"' +
            (f.type === 'number' ? ' inputmode="decimal" min="0" step="any"' : '') + (f.type === 'date' ? dateRange(f.past) : '') + (f.list ? ' list="pop-dl-' + f.key + '"' : '') + ' autocapitalize="off">' +
            (f.list ? '<datalist id="pop-dl-' + f.key + '">' + f.list.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.name || '') + '</option>'; }).join('') + '</datalist>' : '');
          // 標籤括號裡的說明放到下面一行小字（只露一行，點了展開）
          var subOf = function (x) { var m = /^(.{1,40}?)\s*[（(](.+)[）)]\s*$/.exec(String((x && x.label) || '')); return m; };
          var lb = String(f.label || ''), lm = subOf(f), pm = fi > 0 ? subOf(fields[fi - 1]) : null;
          if (lm && pm && pm[2] === lm[2]) lm = [lm[0], lm[1], ''];   // 和上一欄一樣的說明不再重複
          return '<label class="pop-field"><span>' + (lm ? esc(lm[1]) + (lm[2] ? '<small class="pop-sub" data-sub>' + esc(lm[2]) + '</small>' : '') : esc(lb)) + '</span>' + h + (f.hint && !(fi > 0 && fields[fi - 1].hint === f.hint) ? '<small>' + esc(f.hint) + '</small>' : '') + '</label>' +
            (f.type === 'textarea' && f.link !== false && window.SORT_LINK ? '<div class="pop-tools"><button type="button" class="pop-link" data-link="' + esc(f.key) + '">🔗 連到別的 App</button><button type="button" class="pop-link" data-var="' + esc(f.key) + '">｛｝插入變數</button></div>' : '');   // 跨 App 連結、文字變數（js/links.js）
        }).join('') +
        '<div class="pop-btns"><button type="button" class="pop-btn ghost" data-pop-close>取消</button><button type="submit" class="pop-btn">' + esc(okLabel || '完成') + '</button></div>' +
        '</form>';
      $('#pop').hidden = false;
      var form = $('#pop form');
      var first = form.querySelector('textarea, input[type=text], input[type=number]');
      if (first) setTimeout(function () { first.focus(); }, 50);
      $('#pop').onclick = function (e) {
        if (popBlocked(e)) return;
        var sb = e.target.closest('[data-sub]'); if (sb) { e.preventDefault(); sb.classList.toggle('open'); return; }
        var sg = e.target.closest('[data-sign]');
        if (sg) {
          var inp = form.elements[sg.getAttribute('data-sign')], t = String(inp.value || '').trim();
          inp.value = t.charAt(0) === '-' ? t.slice(1) : '-' + t;
          inp.focus();
          return;
        }
        var lk = e.target.closest('[data-link]');
        if (lk) { window.SORT_LINK.open(lk, form.elements[lk.getAttribute('data-link')]); return; }
        var vk = e.target.closest('[data-var]');
        if (vk) { window.SORT_LINK.openVar(vk, form.elements[vk.getAttribute('data-var')]); return; }
        var mc = e.target.closest('[data-mchip]');
        if (mc) { var mk = mc.getAttribute('data-mchip'), mvv = mc.getAttribute('data-v'), ml = String(form.elements[mk].value || '').split('\n').filter(function (x) { return x && x !== mvv; });
          if (mc.classList.toggle('on')) ml.push(mvv);   // 照點的順序
          form.elements[mk].value = ml.join('\n'); return; }
        var ch = e.target.closest('[data-chip]');
        if (ch) {
          var k = ch.getAttribute('data-chip');
          form.elements[k].value = ch.getAttribute('data-v');
          [].forEach.call(form.querySelectorAll('[data-chip="' + k + '"]'), function (x) { x.classList.toggle('on', x === ch); });
          form.elements[k].dispatchEvent(new Event('change', { bubbles: true }));
          return;
        }
        if (e.target.closest('[data-pop-close]')) closePop(null);
      };
      form.onsubmit = function (e) {
        e.preventDefault();
        var out = {};
        fields.forEach(function (f) {
          var el = form.elements[f.key];
          out[f.key] = f.type === 'check' ? el.checked : f.type === 'multi' ? String(el.value || '').split('\n').filter(Boolean) : el.value;
          // 負數欄：全形／其他減號都當負號；不是數字（例如只按了 ±）就當空白
          if (f.signed) {
            var t = String(el.value || '').replace(/[－−–—]/g, '-').replace(/\s+/g, '');
            out[f.key] = t === '' || isNaN(+t) ? '' : String(+t);
          }
        });
        closePop(out);
      };
    });
  }
  function confirmPop(title, okLabel, danger) {
    return menu(title, [{ label: okLabel || '確定', value: true, danger: danger }]).then(function (v) { return !!v; });
  }

  /* ---------------- 上方 ---------------- */
  function renderTop() {
    $('#game-tabs').innerHTML = GAME_IDS.map(function (id) {
      var n = pending(id);
      return '<button data-game="' + id + '" class="' + (id === S.game ? 'on' : '') + '">' + GAMES[id].name + (n ? '<i class="dot"></i>' : '') + '</button>';
    }).join('');
    $('#game-tabs').hidden = GAME_IDS.length < 2;
    $$('#mode-tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === S.mode); });
    var n = pending(S.game);
    $('#btn-send').hidden = !n;
    $('#send-n').textContent = n;
    $('#sim-wrap').hidden = S.mode !== 'sim'; document.body.setAttribute('data-mode', S.mode);
    $('#list-wrap').hidden = S.mode !== 'list';
    var sw = $('#story-wrap'); if (sw) sw.hidden = S.mode !== 'story' && S.mode !== 'cal';
    var nw = $('#notes-wrap'); if (nw) nw.hidden = S.mode !== 'notes';
    var lw = $('#lib-wrap'); if (lw) lw.hidden = S.mode !== 'lib';
    // 遊戲類型（data.js 的 game.features）：沒有對話框劇情的遊戲 → 不顯示「劇情」分頁
    var feat = (((window.SORT_STORY && window.SORT_STORY.dataSite && window.SORT_STORY.dataSite(S.game)) || {}).game || {}).features || {};
    var off = { story: feat.story === false, cal: false };
    ['story', 'cal'].forEach(function (m) { var sb = document.querySelector('[data-mode=' + m + ']'); if (sb) sb.hidden = !(GAMES[S.game] && GAMES[S.game].story) || off[m]; });
    if ((S.mode === 'story' || S.mode === 'cal') && (!(GAMES[S.game] && GAMES[S.game].story) || off[S.mode])) { S.mode = 'sim'; renderTop(); }
  }

  /* ---------------- 清單 ---------------- */
  function cur() { return S.g[S.game]; }
  function render() {
    renderTop();
    if (S.mode !== 'list') return;
    var G = GAMES[S.game];
    if (S.appFilter !== 'all' && itemApps(S.game).indexOf(S.appFilter) < 0) S.appFilter = 'all';
    var items = working(S.game);
    function count(fn) { return items.filter(fn).length; }
    $('#app-filter').innerHTML = [['all', '全部']].concat(itemApps(S.game).map(function (a) { return [a, appFull(a)]; })).map(function (a) {
      var n = a[0] === 'all' ? items.length : count(function (it) { return it.app === a[0]; });
      return '<button class="chip' + (S.appFilter === a[0] ? ' on' : '') + '" data-appf="' + a[0] + '">' + esc(a[1]) + '<b>' + n + '</b></button>';
    }).join('');
    $('#status-filter').innerHTML = [['all', '所有狀態'], ['public', '公開'], ['private', '私密'], ['trash', '垃圾桶'], ['draft', '草稿']].map(function (s) {
      var n = s[0] === 'all' ? null : count(function (it) { return it.status === s[0] && (S.appFilter === 'all' || it.app === S.appFilter); });
      if (s[0] === 'draft' && !n) return '';
      return '<button class="chip' + (S.statusFilter === s[0] ? ' on' : '') + '" data-stf="' + s[0] + '">' + esc(s[1]) + (n != null ? '<b>' + n + '</b>' : '') + '</button>';
    }).join('');
    renderList(items);
  }
  function statusBanner() {
    var g = cur(), G = GAMES[S.game], b = '';
    var cf = conflicts(S.game);
    if (cf.length) b += '<div class="banner">注意：別台裝置已經送出了 ' + cf.length + ' 筆你也在改的內容（' + esc(cf.map(function (id) { var it = getItem(S.game, id) || serverItem(S.game, id); return it ? itemLabel(S.game, it) : id; }).slice(0, 3).join('；')) + '）。這台送出時會蓋掉它們；不想蓋掉的話，到設定放棄這台的草稿。</div>';
    if (!S.token) b += '<div class="banner">還沒有設定 GitHub Token：可以整理，但不能送出。<button data-open-settings>去設定</button></div>';
    if (g.state === 'error') b += '<div class="banner err">讀取失敗：' + esc(g.error) + '<br><button data-reload>重新讀取</button>　<button data-open-settings>設定</button></div>';
    if (g.state === 'nosupport') b += '<div class="banner err">' + G.name + ' 的分支「' + esc(g.branch) + '」還沒有 SORT 支援（找不到 ' + DATA_FILE + '）。請先合併加上 SORT 支援的分支，或在設定裡改用那個分支。<br><button data-reload>重新讀取</button></div>';
    if (g.baseState === 'error') b += '<div class="banner err">讀不到 ' + G.name + ' 網站上的內容（' + esc(g.baseError) + '），手機畫面只會顯示 SORT 的內容。<button data-reload>重新讀取</button></div>';
    return b;
  }
  function renderList(items) {
    var g = cur(), box = $('#list'), banner = statusBanner();
    if (g.state === 'loading' || g.state === 'idle') { box.innerHTML = banner + '<div class="empty"><span class="spin"></span><br>讀取 ' + GAMES[S.game].name + '…</div>'; return; }
    var q = S.q.trim().toLowerCase();
    var list = items.filter(function (it) {
      if (S.appFilter !== 'all' && it.app !== S.appFilter) return false;
      if (S.statusFilter !== 'all' && it.status !== S.statusFilter) return false;
      if (q) {
        var hay = [it.title, it.text, it.memo, it.account, it.place, it.time, it.date, roomName(S.game, it.room)]
          .concat((it.comments || []).map(function (c) { return c.by + ' ' + c.text; }))
          .concat((it.messages || []).map(function (m) { return m.text || ''; })).join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    if (!list.length) {
      box.innerHTML = banner + '<div class="empty">' + (items.length ? '沒有符合的內容' : '還沒有任何內容。到「手機」打開 App 就能新增') + '</div>';
      return;
    }
    box.innerHTML = banner + list.map(cardHTML).join('');
  }
  // 備註裡的代碼顯示成名字（備註本身不改）：覺醒線索 m5_3 → 炤熙・線索 3；x0913 → 那一則的開頭
  function memoNice(game, t) {
    var base = S.g[game] && S.g[game].base || {}, castN = {}, byId = {};
    (base.cast || []).forEach(function (c) { castN[c.id] = c.short || c.name; });
    working(game).forEach(function (x) { var id = (x.raw || {}).id; if (id) byId[id] = x; });
    return String(t || '')
      .replace(/\b(m\d)_(\d+)\b/g, function (a, m, n) { return castN[m] ? castN[m] + '・線索 ' + n : a; })
      .replace(/\b[a-z]{1,3}\d{3,4}[a-j]?\b/g, function (a) { var x = byId[a]; return x ? '「' + String(x.text || itemLabel(game, x)).split('\n')[0].slice(0, 12) + '」' : a; });
  }
  function cardHTML(it) {
      var imgs = allImages(it), first = imgs[0];
      var thumb = first ? '<div class="thumb" style="background-image:url(\'' + esc(imgUrl(S.game, first)) + '\')">' + (imgs.length > 1 ? '<span class="n">' + imgs.length + '</span>' : '') + '</div>'
        : '<div class="thumb txt">' + ({ notes: '備忘錄' }[it.app] || '文字') + '</div>';
      var when = (it.app === 'ig' || it.app === 'x') && it.dateISO ? slashDate(it.dateISO) : it.app === 'ig' ? it.time : it.date || it.time;
      var who = it.account ? '@' + it.account : '';
      var line = it.text;
      return '<div class="card-row"><button class="card" data-show="' + esc(it.id) + '">' + thumb +
        '<div class="body"><div class="meta"><span class="tag ' + it.app + '">' + esc(APPS[it.app] ? APPS[it.app].label : it.app) + '</span>' +
          '<span class="st ' + esc(it.status) + '">' + esc(STATUS_LABEL[it.status] || it.status) + '</span>' +
          (isDirty(S.game, it.id) ? '<span class="st dirty">未送出</span>' : '') +
          (who ? '<span>' + esc(who) + '</span>' : '') + (when ? '<span>· ' + esc(when) + '</span>' : '') + '</div>' +
          (line ? '<div class="txt">' + esc(line) + '</div>' : '') +
          (it.memo ? '<div class="memo">備註：' + esc(memoNice(S.game, it.memo)) + '</div>' : '') +
        '</div></button></div>';
  }
  function roomsOf(game) { return (S.g[game].accounts || {}).kakao || []; }
  function roomOf(game, id) { return roomsOf(game).filter(function (r) { return r.id === id; })[0] || null; }
  function roomName(game, id) { var r = roomOf(game, id); return r ? r.name : (id || ''); }

  /* ---------------- 詳細設定（完整表單） ---------------- */
  var E = null;   // { game, isNew, item, imgs: [路徑] }

  function blankItem(app) {
    return { id: uid(), app: app, account: '', images: [], text: '', memo: '', status: 'public', comments: [], messages: [] };
  }
  function openEditor(id, game, app) {
    game = game || S.game;
    var G = GAMES[game];
    var it = id ? getItem(game, id) : null;
    var apps = itemApps(game);
    app = app || (S.appFilter !== 'all' ? S.appFilter : (LS.get('lastApp_' + game) || apps[0]));
    if (apps.indexOf(app) < 0) app = apps[0];
    E = { game: game, isNew: !it, item: it ? clone(it) : blankItem(app) };
    E.item.comments = E.item.comments || [];
    E.item.messages = E.item.messages || [];
    E.imgs = (E.item.images || []).slice();
    if (E.isNew) prefill();
    renderEditor();
    E.snap = editorSnap();
    $('#editor').hidden = false; $('#editor').scrollTop = 0;
    document.body.classList.add('noscroll');
  }
  // 編輯中的內容快照：用來判斷有沒有還沒存的修改
  function editorSnap() { try { readForm(); return JSON.stringify([E.item, E.imgs]); } catch (e) { return ''; } }
  function prefill() {
    var it = E.item, app = it.app;
    var acc = accountsFor(app), lastA = LS.get('lastAcc_' + E.game + '_' + app);
    if (app === 'ig' || app === 'x') {
      if (!it.account || (acc.length && !acc.some(function (a) { return a.id === it.account; })))
        it.account = lastA || (acc[0] ? acc[0].id : '');
    }
  }
  function closeEditor() { E = null; $('#editor').hidden = true; document.body.classList.remove('noscroll'); }
  function accountsFor(app, game) {
    var a = S.g[game || (E ? E.game : S.game)].accounts || {};
    return app === 'x' ? (a.x || []) : app === 'ig' ? (a.ig || []) : [];
  }
  function field(label, html, hint) {
    return '<div class="row"><label>' + esc(label) + '</label>' + html + (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>';
  }
  // 日期只能選學年內（貼文、照片這類發生的日期可以更早，只限最後一天）
  function dateRange(past) {
    var G = ((S.g[S.game] || {}).base || {}).game || {};
    // 已發生的日期（照片、備忘錄、貼文…）不限制，線索可以用未來的日期
    if (past) return '';
    return (G.startDate ? ' min="' + esc(G.startDate) + '"' : '') + (G.endDate ? ' max="' + esc(G.endDate) + '"' : '');
  }
  function inp(name, val, ph, type, extra) {
    if (type === 'date') extra = (extra || '') + dateRange(name !== 'fromISO');
    return '<input type="' + (type || 'text') + '" data-f="' + name + '" value="' + esc(val == null ? '' : val) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (extra || '') + '>';
  }

  // 詳細設定：只放手機畫面上改不到的（內文、照片、日期、留言、狀態、刪除都在手機裡直接改）
  // 覺醒線索的代碼：成員 id ＋ _ ＋ 數字（RIIIIZE：m3_1）；成員 id 照遊戲的 cast，不限 m1～m6
  function castIds(game) { return ((S.g[game] && S.g[game].base && S.g[game].base.cast) || []).map(function (c) { return String(c.id); }); }
  function isClue(game, k) { var m = /^(.+)_(\d+)$/.exec(String(k || '')); return !!m && castIds(game).indexOf(m[1]) >= 0; }
  var CN_NUM = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'];
  function castCountText(game) { var n = castIds(game).length; return n <= 10 ? (n === 2 ? '兩' : CN_NUM[n]) : String(n); }
  function gameSettingsHTML(it) {
    var h = '';
    // 覺醒線索、出現條件：用名字選；其他遊戲欄位收進「進階」
    var raw = it.raw || {}, base = S.g[E.game].base || {}, castN = {}; (base.cast || []).forEach(function (c) { castN[c.id] = c.short || c.name; });
    var clueSet = {}; Object.keys(base.clues || {}).forEach(function (k) { clueSet[k] = 1; }); working(E.game).forEach(function (x) { if ((x.raw || {}).clue) clueSet[x.raw.clue] = 1; });
    var clueLabel = function (k) { var m = /^(.+)_(\d+)$/.exec(k); return m && castN[m[1]] ? castN[m[1]] + '・線索 ' + m[2] : '其他線索'; };
    var clues = Object.keys(clueSet).filter(function (k) { return isClue(E.game, k); }).sort();
    E.compact = true; E.origRaw = clone(raw);
    h += '<div class="group-title">遊戲裡的設定</div><div class="group">' +
      field('這是不是覺醒線索', '<select data-raw="clue"><option value="">不是線索</option>' + clues.map(function (k) { return '<option value="' + esc(k) + '"' + (raw.clue === k ? ' selected' : '') + '>' + esc(clueLabel(k)) + '</option>'; }).join('') +
        (raw.clue && clues.indexOf(raw.clue) < 0 ? '<option value="' + esc(raw.clue) + '" selected>（其他線索）</option>' : '') + '</select>', '玩家看到這一筆就算找到這個線索（覺醒值 +1）') +
      '<div class="row"><div class="lbl">條件</div><div class="cond-line"><span id="raw-if-t">' + esc(raw.if != null && window.SORT_STORY ? window.SORT_STORY.kk.condSummary(E.game, raw.if) : '不限') + '</span>' +
        '<button type="button" class="btn ghost small" data-rawif>' + (raw.if != null ? '改條件' : '加條件') + '</button></div><input type="hidden" id="raw-if" value="' + esc(raw.if != null ? JSON.stringify(raw.if) : '') + '"></div></div>';
    var rest = {}; Object.keys(raw).forEach(function (k) { if (k !== 'clue' && k !== 'if') rest[k] = raw[k]; });
    h += '<details class="adv-raw"><summary>進階（給熟悉程式的人）</summary><div class="group">' +
      field('', '<textarea class="small mono" id="raw-json" spellcheck="false">' + esc(Object.keys(rest).length ? JSON.stringify(rest, null, 1) : '') + '</textarea>', '其他遊戲設定，原封不動放進遊戲。不懂的話不用改') + '</div></details>';
    return h;
  }
  function renderCompact() {
    var it = E.item, G = GAMES[E.game], app = it.app;
    var h = '<div class="sheet-in"><div class="sheet-head"><button class="link" data-close>取消</button><b>詳細設定</b><button class="link r" data-save>完成</button></div>';
    var g1 = '';
    if (NUMS[app]) g1 += '<div class="row"><div class="lbl">' + (app === 'x' ? '互動數字' : '按讚') + '</div><div class="num-grid">' +
      NUMS[app].map(function (n) { return '<label>' + esc(n[1]) + inp(n[0], it[n[0]], '0', 'number', ' inputmode="numeric" min="0"') + '</label>'; }).join('') + '</div></div>';
    if (app === 'ig') g1 += field('按讚的人（帳號）', inp('likedBy', it.likedBy, '例：252525252_', 'text', ' list="dl-acc" autocapitalize="off"') +
      '<datalist id="dl-acc">' + accountsFor(app).map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + '</option>'; }).join('') + '</datalist>');
    if (G.hasFrom) g1 += field('哪天起出現在遊戲裡', inp('fromISO', it.fromISO, '', 'date'));
    if (app === 'x') g1 += peopleHTML(it);
    if (app === 'photos' && it.status === 'trash') g1 += field('最近刪除：剩幾天', inp('deletedDays', it.deletedDays, '30', 'number', ' inputmode="numeric" min="1"'));
    if (app === 'notes' && it.status === 'private') g1 += field('上鎖時列表顯示的標題', inp('lockedTitle', it.lockedTitle, '例：（已鎖定）'));
    g1 += ownerHTML(it);
    if (g1) h += '<div class="group">' + g1 + '</div>';
    h += '<div class="group-title">備註（只有 SORT 看得到）</div><div class="group">' +
      field('', '<textarea class="small" data-f="memo" placeholder="例：之後要換圖、要再確認日期">' + esc(it.memo) + '</textarea>') + '</div>';
    h += gameSettingsHTML(it);
    h += '<div class="danger-zone">' + (histOf(E.game, it.id).length ? '<button class="btn ghost" data-hist>修改紀錄</button>' : '') + '<button class="btn ghost" data-dup>複製成新的一筆</button></div>';
    h += '</div><div class="bottom-bar"><button class="btn" data-save>完成（存成草稿）</button></div>';
    $('#editor').innerHTML = h;
  }
  function renderEditor() {
    if (!E.isNew) { renderCompact(); return; }
    var it = E.item, G = GAMES[E.game], app = it.app, maxImg = MAX_IMAGES[app];
    var accs = accountsFor(app);
    var h = '<div class="sheet-in">' +
      '<div class="sheet-head"><button class="link" data-close>取消</button><b>' + (E.isNew ? '新增' : '詳細設定') + '</b><button class="link r" data-save>完成</button></div>';

    h += '<div class="group-title">放進哪裡</div><div class="group">' +
      '<div class="row"><div class="lbl">遊戲</div><div class="seg">' + GAME_IDS.map(function (id) {
        return '<button data-egame="' + id + '" class="' + (id === E.game ? 'on' : '') + '"' + (E.isNew ? '' : ' disabled') + '>' + GAMES[id].name + '</button>';
      }).join('') + '</div></div>' +
      '<div class="row"><div class="lbl">App</div><div class="seg wrap">' + itemApps(E.game).map(function (a) {
        return '<button data-eapp="' + a + '" class="' + (a === app ? 'on' : '') + '"' + (E.isNew ? '' : (a === app ? '' : ' disabled')) + '>' + esc(appFull(a)) + '</button>';
      }).join('') + '</div></div>';
    if (app === 'ig' || app === 'x') {
      h += field(app === 'x' ? '發文的帳號' : '帳號',
        inp('account', it.account, '選擇或輸入帳號', 'text', ' list="dl-acc" autocapitalize="off" autocomplete="off"') +
        '<datalist id="dl-acc">' + accs.map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + '</option>'; }).join('') + '</datalist>',
        accs.length ? '可選的帳號：' + accs.map(function (a) { return esc(a.id); }).join('、') : '');
    }
    h += '</div>';

    if (maxImg) {
      h += '<div class="group-title">照片、影片' + (app === 'x' ? '（最多 4 張）' : '') + (app === 'ig' || app === 'photos' ? '（至少 1 張）' : '') + '</div><div class="group"><div class="row"><div class="photo-grid">' +
        E.imgs.map(function (p, i) {
          var vid = /\.(mp4|mov|webm|m4v)(#|\?|$)/i.test(p);
          return '<div class="ph"' + (vid ? '' : ' style="background-image:url(\'' + esc(imgUrl(E.game, p)) + '\')"') + '>' +
            (vid ? '<video src="' + esc(imgUrl(E.game, p)) + '" muted loop autoplay playsinline preload="auto"></video><span class="ph-vid">▶</span>' : '') +
            '<span class="no">' + (i + 1) + '</span>' +
            '<button class="x" data-rmimg="' + i + '">移除</button>' +
            '<div class="mv">' + (i ? '<button data-mvimg="' + i + '" data-d="-1">前移</button>' : '<span></span>') +
            (i < E.imgs.length - 1 ? '<button data-mvimg="' + i + '" data-d="1">後移</button>' : '') + '</div></div>';
        }).join('') +
        (E.imgs.length < maxImg ? '<button class="ph-add" data-addimg>加照片、影片</button>' : '') +
        '</div>' + '' + '</div></div>';
    }

    {
      h += '<div class="group-title">內容</div><div class="group">';
      var textLabel = { ig: '內文', x: '內文', photos: '說明（照片資訊裡的一句話）', notes: '內容（第一行＝標題）' }[app];
      h += field(textLabel, '<textarea data-f="text">' + esc(it.text) + '</textarea>');
      if (app === 'x') h += peopleHTML(it);
      if (app === 'notes' && it.status === 'private') h += field('上鎖時列表顯示的標題', inp('lockedTitle', it.lockedTitle, '例：（已鎖定）'));
      h += '<div class="row"><div class="lbl">' + (app === 'ig' || app === 'x' ? '發文日期、時間' : '日期、時間') + '</div><div class="cols">' + inp('dateISO', it.dateISO, '', 'date') + inp('timeHM', it.timeHM, '', 'time') + '</div>' +
        (dateHint(it) ? '<div class="hint">' + dateHint(it) + '</div>' : '') + '</div>';
      if (G.hasFrom) h += field('哪天起出現在遊戲裡', inp('fromISO', it.fromISO, '', 'date'));
      if (app === 'photos') h += '<div class="row"><label class="check"><input type="checkbox" data-f="favorite"' + (it.favorite ? ' checked' : '') + '>放進「喜好項目」</label></div>';
      if (app === 'notes') h += '<div class="row"><label class="check"><input type="checkbox" data-f="pinned"' + (it.pinned ? ' checked' : '') + '>釘選</label></div>';
      if (app === 'photos' && it.status === 'trash') h += field('最近刪除：剩幾天', inp('deletedDays', it.deletedDays, '30', 'number', ' inputmode="numeric" min="1"'));
      h += ownerHTML(it);
      h += '</div>';
    }

    if (NUMS[app]) {
      h += '<div class="group-title">' + (app === 'x' ? '互動數字' : '按讚') + '</div><div class="group"><div class="row"><div class="num-grid">' +
        NUMS[app].map(function (n) { return '<label>' + esc(n[1]) + inp(n[0], it[n[0]], '0', 'number', ' inputmode="numeric" min="0"') + '</label>'; }).join('') + '</div></div>';
      if (app === 'ig') h += field('按讚的人（帳號）', inp('likedBy', it.likedBy, '例：252525252_', 'text', ' list="dl-acc" autocapitalize="off"'));
      var cl = app === 'x' ? '回覆' : '留言';
      h += '<div class="row"><div class="lbl">' + cl + '</div>' + it.comments.map(function (c, i) {
        return '<div class="cmt">' +
          '<input type="text" data-c="' + i + '" data-cf="by" value="' + esc(c.by) + '" placeholder="帳號" list="dl-acc" autocapitalize="off">' +
          '<button class="del" data-rmc="' + i + '">刪除</button>' +
          '<textarea data-c="' + i + '" data-cf="text" placeholder="' + cl + '內容">' + esc(c.text) + '</textarea>' +
          ((c.replies || []).length ? '<small class="cmt-reps">下面有 ' + c.replies.length + ' 則回覆（在手機的留言裡改）</small>' : '') +
          ((c.replyTo || (c.raw || {}).replyTo) ? '<small class="cmt-reps">回覆 @' + esc(c.replyTo || c.raw.replyTo) + '</small>' : '') +
          '<div class="cmt-when"><input type="date" data-c="' + i + '" data-cf="dateISO" value="' + esc(c.dateISO) + '" title="' + cl + '日期"><input type="time" data-c="' + i + '" data-cf="timeHM" value="' + esc(c.timeHM) + '" title="' + cl + '時間"><small>不填 = 跟貼文一樣</small></div></div>';
      }).join('') + '<button class="add-line" data-addc>新增' + cl + '</button></div></div>';
    }

    h += '<div class="group-title">遊戲裡的狀態</div><div class="group"><div class="status-pick">' + STATUS[app].map(function (s) {
      return '<button data-st="' + s[0] + '" class="' + (it.status === s[0] ? 'on' : '') + '"><span class="dot"></span><span><b>' + esc(s[1]) + '</b><small>' + esc(s[2]) + '</small></span></button>';
    }).join('') + '</div></div>';
    h += gameSettingsHTML(it);
    h += '<div class="group-title">備註（只有 SORT 看得到）</div><div class="group">' +
      field('', '<textarea class="small" data-f="memo" placeholder="例：之後要換圖、要再確認日期">' + esc(it.memo) + '</textarea>') + '</div>';
    if (!E.isNew) h += '<div class="danger-zone">' + (histOf(E.game, it.id).length ? '<button class="btn ghost" data-hist>修改紀錄</button>' : '') + '<button class="btn ghost" data-dup>複製成新的一筆</button><button class="btn danger" data-del>刪除這一筆</button></div>';
    h += '</div><div class="bottom-bar"><button class="btn" data-save>完成（存成草稿）</button></div>';
    $('#editor').innerHTML = h;
  }
  function dateHint(it) {
    if (it.app === 'ig' || it.app === 'x') return it.app === 'x' && it.dateISO ? '內頁顯示：' + esc([zhTime(it.timeHM), slashDate(it.dateISO)].filter(Boolean).join(' · ')) : '';
    if (!it.dateISO && !it.timeHM) return '';
    return '遊戲裡顯示：' + esc([zhDate(it.dateISO), zhTime(it.timeHM)].filter(Boolean).join(' '));
  }
  function sendersOf(game, roomId) {
    var room = roomOf(game, roomId) || { members: [] };
    return room.self ? [['me', '我']] : room.group
      ? [['me', '我']].concat(room.members.map(function (m) { return [m.id, m.name]; }))
      : [['me', '我'], ['them', room.name || '對方']];
  }
  function readForm() {
    var it = E.item;
    var rj = $('#raw-json');
    if (rj) { var t = rj.value.trim(); try { it.raw = t ? JSON.parse(t) : {}; E.rawError = ''; } catch (e) { E.rawError = '「進階」的格式有錯：' + e.message; } }
    if (E.compact && rj) {
      var cl = $('#editor [data-raw=clue]'), ri = $('#raw-if');
      if (cl) { if (cl.value) it.raw.clue = cl.value; else delete it.raw.clue; }
      if (ri) { if (ri.value) it.raw.if = JSON.parse(ri.value); else delete it.raw.if; }
      var o0 = E.origRaw || {}, o2 = {}; Object.keys(o0).forEach(function (k) { if (k in it.raw) o2[k] = it.raw[k]; }); Object.keys(it.raw).forEach(function (k) { if (!(k in o2)) o2[k] = it.raw[k]; }); it.raw = o2;
    }
    $$('#editor [data-f]').forEach(function (el) { it[el.getAttribute('data-f')] = el.type === 'checkbox' ? el.checked : el.value; });
    if ($$('#editor [data-person]').length) {
      it.people = $$('#editor [data-person]').filter(function (el) { return el.checked; }).map(function (el) { return el.getAttribute('data-person'); });
      if (it.people.indexOf('_none') >= 0) it.people = ['_none'];   // 沒有人：不能同時有成員
    }
    $$('#editor [data-c]').forEach(function (el) { var c = it.comments[+el.getAttribute('data-c')]; if (c) c[el.getAttribute('data-cf')] = el.value; });
    $$('#editor [data-m]').forEach(function (el) { var m = it.messages[+el.getAttribute('data-m')]; if (m) m[el.getAttribute('data-mf')] = el.type === 'checkbox' ? el.checked : el.value; });
  }

  // 依 App 整理成要存的欄位（換算遊戲用的日期格式、去掉用不到的欄位）
  function finalize(it, game) {
    var o = {
      id: it.id, app: it.app, status: it.status || 'public', text: (it.text || '').replace(/\s+$/, ''), memo: (it.memo || '').trim(),
      images: MAX_IMAGES[it.app] ? (it.images || []).slice(0, MAX_IMAGES[it.app]) : [], dateISO: it.dateISO || '', timeHM: it.timeHM || ''
    };
    if (it.app === 'ig' || it.app === 'x') o.account = (it.account || '').trim().replace(/^@/, '');
    if (NUMS[it.app]) {
      NUMS[it.app].forEach(function (n) { var v = String(it[n[0]] == null ? '' : it[n[0]]).trim(); if (v !== '') o[n[0]] = Math.max(0, Math.round(+v) || 0); });
      o.comments = (it.comments || []).map(function (c) {
        var x = { by: (c.by || '').trim().replace(/^@/, ''), text: c.text || '' };
        if (c.raw && Object.keys(c.raw).length) x.raw = c.raw;
        if (c.dateISO) { x.dateISO = c.dateISO; if (c.timeHM) x.timeHM = c.timeHM; }
        if (it.app === 'x' && (c.replyTo || '').trim()) x.replyTo = c.replyTo.trim().replace(/^@/, '');
        // IG：留言下面的回覆
        var reps = (c.replies || []).filter(function (r) { return r && (r.text || '').trim(); }).map(function (r) {
          var y = { by: (r.by || '').trim().replace(/^@/, ''), text: r.text };
          if (r.dateISO) { y.dateISO = r.dateISO; if (r.timeHM) y.timeHM = r.timeHM; }
          var fb2 = mdText(r.dateISO || c.dateISO || it.dateISO); if (fb2) y.time = fb2;
          return y;
        });
        if (reps.length) x.replies = reps;
        // time：遊戲會自己照當天換算，這裡只是備用（舊版遊戲用）
        var fb = mdText(c.dateISO || it.dateISO); if (fb) x.time = fb;
        return x;
      }).filter(function (c) { return c.text.trim(); });
    }
    if (it.app === 'ig') {
      o.time = mdText(it.dateISO) || (it.time || '').trim();   // 備用；遊戲會照當天換算
      if ((it.likedBy || '').trim()) o.likedBy = it.likedBy.trim().replace(/^@/, '');
    }
    if (it.app === 'x') { o.time = mdText(it.dateISO) || (it.time || '').trim(); o.date = [zhTime(it.timeHM), slashDate(it.dateISO)].filter(Boolean).join(' · '); }
    if (it.app === 'photos' || it.app === 'notes') { o.date = zhDate(it.dateISO); o.time = zhTime(it.timeHM); }
    if (it.app === 'photos') {
      if ((it.place || '').trim()) o.place = it.place.trim();
      if (it.favorite) o.favorite = true;
      if (it.status === 'trash' && it.deletedDays) o.deletedDays = Math.max(1, +it.deletedDays || 30);
      if (it.people && it.people.length) o.people = it.people.slice();   // 照片裡有誰（只在 SORT：成員統計用）
    }
    if (PHONE_OWN.indexOf(it.app) >= 0 && it.owner) o.owner = it.owner;   // 放在成員的手機
    if (it.posters && it.posters.length) o.posters = it.posters.slice();   // 影片封面（送出過的）：改內容時不能弄丟
    if (it.app === 'lib') { o.status = 'draft'; delete o.text; }
    if (it.app === 'notes') {
      if (it.pinned) o.pinned = true;
      if (it.status === 'private' && (it.lockedTitle || '').trim()) o.lockedTitle = it.lockedTitle.trim();
    }
    if (GAMES[game].hasFrom && it.fromISO) { o.fromISO = it.fromISO; o.from = it.fromISO.slice(5); }
    if (it.raw && typeof it.raw === 'object' && Object.keys(it.raw).length) o.raw = it.raw;
    o.created = it.created || Date.now();
    Object.keys(o).forEach(function (k) { if (o[k] === '' || o[k] == null) delete o[k]; });
    return o;
  }
  function validate(it) {
    if ((it.app === 'ig' || it.app === 'x') && !it.account) return '請選擇帳號';
    if ((it.app === 'ig' || it.app === 'photos') && !(it.images || []).length) return '請至少放一張照片';
    if (it.app === 'notes' && !(it.text || '').trim()) return '請輸入內容';
    if (it.app === 'x' && !(it.text || '').trim() && !(it.images || []).length) return '請輸入內文或放照片';
    return '';
  }
  function saveEditor() {
    readForm();
    E.item.images = E.imgs.slice();
    var err = E.rawError || validate(E.item);
    if (err) { toast(err); return; }
    var item = finalize(E.item, E.game), game = E.game;
    LS.set('lastApp_' + game, item.app);
    if (item.account) LS.set('lastAcc_' + game + '_' + item.app, item.account);
    if (item.room) LS.set('lastRoom_' + game, item.room);
    closeEditor();
    if (S.game !== game) { S.game = game; LS.set('game', game); loadGame(game); }
    updateItem(game, item);
    toast('已存成草稿，記得按右上角「送出」');
  }
  function editorDelete() {
    var id = E.item.id, game = E.game;
    confirmPop('刪除這一筆？（只是不想放進遊戲的話，選「垃圾桶」就好）', '刪除', true).then(function (ok) {
      if (!ok) return;
      closeEditor(); removeItem(game, id); toast('已刪除（按「送出」後遊戲裡才會拿掉）');
    });
  }
  function duplicate() {
    readForm();
    var it = clone(E.item);
    it.images = E.imgs.slice();
    it.id = uid(); delete it.created;
    E.isNew = true; E.item = it;
    renderEditor(); $('#editor').scrollTop = 0;
    toast('已複製，修改後按完成');
  }
  function rowByKey(key) { var p = String(key).split(':'); return (p[0] === 'm' ? E.item.messages : E.item.comments)[+p[1]]; }
  function fixStatus() {
    var ok = STATUS[E.item.app].map(function (s) { return s[0]; });
    if (ok.indexOf(E.item.status) < 0) E.item.status = 'public';
    var max = MAX_IMAGES[E.item.app];
    if (E.imgs.length > max) E.imgs.splice(max);
  }

  /* ---------------- 設定 ---------------- */
  // 介面簡單模式（預設）：不常用的條件、效果、設定收進「進階…」
  function simple() { return LS.get('uiSimple', true) !== false; }
  function renderSettings() {
    // 說明文字都放在「？使用說明」；這裡只留要用的東西
    var h = '<div class="sheet-in"><div class="sheet-head"><button class="link" data-sclose>完成</button><b>SORT 設定</b><span class="link"></span></div>' +
      '<div class="group-title">介面</div><div class="group"><div class="row"><div class="seg ui-seg"><button type="button" data-uisimple="1" class="' + (simple() ? 'on' : '') + '">簡單</button><button type="button" data-uisimple="0" class="' + (simple() ? '' : 'on') + '">完整</button></div></div></div>' +
      '<div class="group-title">草稿<small class="sync-note" id="sync-note"></small></div><div class="group">' + GAME_IDS.map(function (id) {
        var n = pending(id);
        return '<div class="row"><div class="lbl">' + GAMES[id].name + '：' + (n ? n + ' 筆還沒送出' : '沒有草稿') + '</div>' +
          (n ? '<button class="btn danger" data-discard="' + id + '" style="width:100%">放棄 ' + GAMES[id].name + ' 的草稿</button>' : '') + '</div>';
      }).join('') + '<div class="row"><div class="cols"><button class="btn" data-backup>下載備份</button><button class="btn" data-restore>從備份還原</button></div></div></div>' +
      '<div class="group-title">遊戲</div><div class="group">' + GAME_IDS.map(function (id) {
        var G = GAMES[id], eng = engineState[id];
        return '<div class="row"><div class="lbl"><b>' + esc(G.name) + '</b>' + (G.fromRepo ? '' : '<span class="warn">（讀不到 sort.config.json）</span>') + '</div>' +
          '<div class="cols" style="margin-top:6px">' +
            (G.engine ? '<button class="btn ' + (eng === 'diff' ? '' : 'ghost') + '" data-engcheck="' + id + '"' + (eng === 'checking' ? ' disabled' : '') + '>' + (eng === 'diff' ? '更新手機引擎' : eng === 'checking' ? '檢查中…' : eng === 'same' ? '引擎是最新版 ✓' : '檢查手機引擎') + '</button>' : '<span></span>') +
            '<button class="btn ghost" data-history="' + id + '">送出紀錄・退回</button>' +
          '</div>' +
          (GAME_IDS.length > 1 ? '<button class="btn danger" data-rmgame="' + id + '" style="width:100%;margin-top:6px">從清單拿掉</button>' : '') + '</div>';
      }).join('') +
      '<div class="row"><div class="cols"><input type="text" id="new-game" placeholder="帳號/repo" autocapitalize="off"><button class="btn" id="add-game">新增遊戲</button></div></div>' +
      '<div class="row"><button class="btn ghost" id="short-game" style="width:100%">開一個短篇遊戲</button></div>' +
      '</div>' +
      (function () {
        var rows = GAME_IDS.map(function (id) { var n = S.g[id] && S.g[id].state === 'ready' ? noPosterVideos(id).length : 0; return n ? '<div class="row"><button class="btn ghost" data-mkposters="' + id + '" style="width:100%">幫 ' + n + ' 支舊影片做封面' + (GAME_IDS.length > 1 ? '（' + esc(GAMES[id].name) + '）' : '') + '</button></div>' : ''; }).join('');
        return rows ? '<div class="group-title">影片封面</div><div class="group">' + rows + '</div>' : '';   // 都有封面就不顯示
      })() +
      '<div class="group-title">GitHub Token</div><div class="group">' +
      '<div class="row"><input type="password" id="tok" value="' + esc(S.token) + '" placeholder="github_pat_…" autocomplete="off" autocapitalize="off"></div>' +
      '<div class="row"><button class="btn" id="tok-save" style="width:100%">儲存並測試</button></div>' +
      '<details class="row tok-how"' + (S.token ? '' : ' open') + '><summary class="lbl">怎麼取得 Token</summary><ol class="steps">' +
        '<li>打開 <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub → Fine-grained token</a></li>' +
        '<li>Token name 隨便取（例如 SORT），Expiration 選久一點</li>' +
        '<li>Repository access 選「Only select repositories」，勾 <b>RiiiiZE</b>（之後的新遊戲也要勾）</li>' +
        '<li>Permissions → Repository permissions → <b>Contents</b> 改成「Read and write」</li>' +
        '<li>按 Generate token，複製貼到上面</li></ol></details>' +
      '</div>' +
      '<details class="adv"><summary class="group-title">進階：分支、遊戲網站</summary><div class="group">' +
      GAME_IDS.map(function (id) {
        var g = S.g[id];
        return field(GAMES[id].name + ' 的分支',
          '<input type="text" data-branch="' + id + '" value="' + esc(S.branches[id] || '') + '" placeholder="預設' + (g.branch && !S.branches[id] ? '：' + esc(g.branch) : '') + '" autocapitalize="off">');
      }).join('') +
      GAME_IDS.map(function (id) {
        return field(GAMES[id].name + ' 的遊戲網站',
          '<input type="text" data-pages="' + id + '" value="' + esc(LS.get('pages_' + id, '')) + '" placeholder="' + esc(GAMES[id].pages) + '" autocapitalize="off">');
      }).join('') + '<div class="row"><button class="btn ghost" id="br-save" style="width:100%">儲存並重新讀取</button></div></div></details></div>';
    $('#settings').innerHTML = h; renderSyncNote();
  }
  /* 短篇範本：把 RIIIIZE 的程式複製到一個空的 repo，設定檔換成只有一天的新遊戲（js/shortgame.js） */
  function ghBin(path) {
    var headers = { 'Accept': 'application/vnd.github.raw', 'X-GitHub-Api-Version': '2022-11-28', Authorization: 'Bearer ' + S.token };
    return fetch('https://api.github.com' + path, { headers: headers, cache: 'no-store' }).then(function (r) {
      if (!r.ok) { var e = new Error(r.status + ' ' + path); e.status = r.status; throw e; }
      return r.blob();
    }).then(blobB64);
  }
  function b64Text(t) { return btoa(unescape(encodeURIComponent(t))); }
  // 標題圖、桌布：用名字畫一張簡單的漸層圖（之後可以在 SORT 換成真的照片）
  function shortImage(w, h, name, sub) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'), g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#2b3a67'); g.addColorStop(0.55, '#7d6ba8'); g.addColorStop(1, '#f2a9b7');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (name) {
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = 'bold ' + Math.round(w * 0.11) + 'px sans-serif'; x.fillText(name, w / 2, h * 0.42);
      if (sub) { x.font = Math.round(w * 0.045) + 'px sans-serif'; x.globalAlpha = 0.85; x.fillText(sub, w / 2, h * 0.42 + w * 0.12); }
    }
    return c.toDataURL('image/jpeg', 0.88).split(',')[1];
  }
  function shortGame() {
    var SH = window.SORT_SHORT;
    if (!SH) { toast('短篇範本還沒載入，請重新整理'); return; }
    if (!S.token) { toast('請先在下面輸入 GitHub Token'); return; }
    var srcId = GAME_IDS.filter(function (id) { return /riiiize/i.test(GAMES[id].repo); })[0];
    var src = srcId ? GAMES[srcId].repo : '1ndng/RiiiiZE';
    ask('開一個短篇遊戲', [
      { key: 'type', label: '類型', type: 'chips', value: 'short', options: [['short', '短篇劇情（一天）'], ['phone', '純手機解謎']] },
      { key: 'repo', label: '空的 GitHub repo（帳號/repo）', placeholder: '1ndng/oneday' },
      { key: 'name', label: '遊戲名稱', placeholder: '一日' },
      { key: 'sub', label: '副標題（可以不寫）' },
      { key: 'date', label: '那一天的日期', type: 'date', past: true, value: new Date().getFullYear() + '-03-14' },
      { key: 'cast', type: 'textarea', link: false, label: '成員（一行一位；可以寫「全名,簡稱」）', placeholder: '金阿明,阿明\n小美' }
    ], '建立').then(function (v) {
      if (!v) return;
      var repo = String(v.repo || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '');
      if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { toast('請輸入「帳號/repo」，例如 1ndng/oneday'); return; }
      if (!String(v.name || '').trim()) { toast('請寫遊戲名稱'); return; }
      if (!/^\d{4}-\d\d-\d\d$/.test(v.date || '')) { toast('請選日期'); return; }
      var cast = String(v.cast || '').split('\n').map(function (l) {
        var p = l.split(/[,，、]/).map(function (x) { return x.trim(); });
        return p[0] ? { name: p[0], short: p[1] || '' } : null;
      }).filter(Boolean);
      var owner = repo.split('/')[0], rname = repo.split('/')[1];
      var opts = { type: v.type === 'phone' ? 'phone' : 'short', id: rname.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'short', name: v.name.trim(), sub: String(v.sub || '').trim(), date: v.date, cast: cast,
        pages: 'https://' + owner.toLowerCase() + '.github.io/' + rname + '/' };
      buildShort(src, repo, opts);
    });
  }
  function buildShort(src, repo, opts) {
    var SH = window.SORT_SHORT, base = '/repos/' + repo, srcBranch, branch, head = null, files = [];
    busy('檢查 ' + repo + '…');
    Promise.all([gh('/repos/' + src), gh(base)]).then(function (r) {
      srcBranch = (S.g[GAME_IDS.filter(function (id) { return GAMES[id].repo === src; })[0]] || {}).branch || r[0].default_branch;
      branch = r[1].default_branch || 'main';
      repo = r[1].full_name; base = '/repos/' + repo;
      return gh(base + '/git/ref/heads/' + encodeURIComponent(branch)).catch(function (e) { if (e.status === 404 || e.status === 409) return null; throw e; });
    }).then(function (ref) {
      if (!ref) return null;
      head = ref.object.sha;
      return gh(base + '/contents/index.html?ref=' + head, { raw: true, allow404: true }).then(function (t) {
        if (t != null) { var e = new Error('「' + repo + '」裡已經有遊戲了（有 index.html）。請開一個新的空 repo'); e.keep = true; throw e; }
      });
    }).then(function () {
      var q = '?ref=' + encodeURIComponent(srcBranch);
      return Promise.all([gh('/repos/' + src + '/contents/js/data.js' + q, { raw: true }), gh('/repos/' + src + '/contents/sort.config.json' + q, { raw: true })]);
    }).then(function (r) {
      // RIIIIZE 的設定檔（只拿來當底）
      var win = {}; new Function('window', 'document', r[0] + '\n;')(win, { write: function () {} });
      var D = SH.makeData(win.SITE_DATA, opts);
      files.push({ path: 'js/data.js', text: SH.dataText(D, opts) });
      files.push({ path: 'js/story/day.js', text: SH.storyText(opts) });
      files.push({ path: 'js/sort-data.js', text: 'window.SORT_ITEMS = [];\n' });
      files.push({ path: 'sort.config.json', text: SH.config(JSON.parse(r[1]), opts) });
      files.push({ path: 'images/wallpaper.jpg', b64: shortImage(736, 981, '', '') });
      files.push({ path: 'images/ui/title.jpg', b64: shortImage(1080, 1920, opts.name, opts.sub) });
      var i = 0, q = '?ref=' + encodeURIComponent(srcBranch);
      function next() {
        if (i >= SH.COPY.length) return Promise.resolve();
        var p = SH.COPY[i++];
        busy('複製程式 ' + i + '／' + SH.COPY.length + '…');
        var url = '/repos/' + src + '/contents/' + p.split('/').map(encodeURIComponent).join('/') + q;
        return (SH.BINARY.test(p) ? ghBin(url).then(function (b) { files.push({ path: p, b64: b }); })
          : gh(url, { raw: true }).then(function (t) { files.push({ path: p, text: p === 'index.html' ? SH.indexHtml(t, opts) : t }); })).then(next);
      }
      return next();
    }).then(function () {
      // 空的 repo：git 的 API 不能用，先用 contents 放一個 README 當第一筆
      if (head) return;
      busy('初始化 ' + repo + '…');
      return gh(base + '/contents/README.md', { method: 'PUT', body: { message: '建立 ' + opts.name, content: b64Text('# ' + opts.name + '\n\nSORT 短篇範本做的遊戲（' + opts.date + '）。用 SORT 編輯。\n'), branch: branch } })
        .then(function (r) { head = r.commit.sha; });
    }).then(function () {
      var i = 0, tree = [];
      function next() {
        if (i >= files.length) return Promise.resolve();
        var f = files[i++];
        busy('上傳 ' + i + '／' + files.length + '…');
        if (f.text != null && !f.b64) { tree.push({ path: f.path, mode: '100644', type: 'blob', content: f.text }); return next(); }
        return gh(base + '/git/blobs', { method: 'POST', body: { content: f.b64, encoding: 'base64' } })
          .then(function (b) { tree.push({ path: f.path, mode: '100644', type: 'blob', sha: b.sha }); return next(); });
      }
      return next().then(function () {
        busy('寫入 ' + repo + '…');
        return gh(base + '/git/commits/' + head);
      }).then(function (c) {
        return gh(base + '/git/trees', { method: 'POST', body: { base_tree: c.tree.sha, tree: tree } });
      }).then(function (t) {
        return gh(base + '/git/commits', { method: 'POST', body: { message: 'SORT 短篇範本：' + opts.name + '（' + opts.date + '）', tree: t.sha, parents: [head] } });
      }).then(function (c) {
        return gh(base + '/git/refs/heads/' + encodeURIComponent(branch), { method: 'PATCH', body: { sha: c.sha } });
      });
    }).then(function () {
      // 試著打開 GitHub Pages（Token 沒有 Pages 權限就請使用者自己開）
      return gh(base + '/pages', { method: 'POST', body: { source: { branch: branch, path: '/' } } }).then(function () { return true; }, function (e) { return e.status === 409; });
    }).then(function (pagesOn) {
      busy('');
      sheetPop('建好了：' + opts.name, '<div style="font-size:14px;line-height:1.7">' +
        (pagesOn ? '遊戲網站大約 1～2 分鐘後會在<br><b>' + esc(opts.pages) + '</b>' :
          '還差一步：到 GitHub 的 <b>' + esc(repo) + '</b> → Settings → Pages，Branch 選「' + esc(branch) + '」按 Save，遊戲網站（' + esc(opts.pages) + '）才會開') +
        '<br><br>接下來在 SORT 改：「劇情」寫那一天的早上、晚上和結局；「設定」換成員頭貼、桌布、標題圖。</div>', null, '好').then(function () { addGame(repo); });
    }).catch(function (e) {
      busy('');
      toast(e && e.keep ? e.message : '建立失敗：' + errText(e), 8000);
    });
  }

  // 新增遊戲：讀那個 repo 的 sort.config.json
  function addGame(repo) {
    repo = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '');
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { toast('請輸入「帳號/repo」，例如 1ndng/newgame'); return; }
    if (GAME_IDS.some(function (id) { return GAMES[id].repo.toLowerCase() === repo.toLowerCase(); })) { toast('已經在清單裡了'); return; }
    busy('讀取 ' + repo + '…');
    gh('/repos/' + repo).then(function (r) {
      return gh('/repos/' + r.full_name + '/contents/sort.config.json?ref=' + encodeURIComponent(r.default_branch), { raw: true, allow404: true })
        .then(function (text) { return { repo: r.full_name, text: text }; });
    }).then(function (x) {
      busy('');
      if (!x.text) { toast('這個 repo 還沒有 sort.config.json（範本在 SORT 的 README）', 5000); return; }
      var cfg = JSON.parse(x.text), g = makeGame(x.repo, cfg);
      if (GAMES[g.id]) { toast('已經有一個 id 是「' + g.id + '」的遊戲了，請改 sort.config.json 的 id'); return; }
      var list = LS.get('games', null) || GAME_IDS.map(function (id) { return { repo: GAMES[id].repo, cfg: GAMES[id].cfg }; });
      list.push({ repo: x.repo, cfg: cfg });
      LS.set('games', list); setGames(list); GAME_IDS.forEach(initGame);
      S.game = g.id; LS.set('game', g.id);
      renderSettings(); changed('game'); loadGame(g.id);
      toast('已加入 ' + g.name);
    }).catch(function (e) { busy(''); toast(e instanceof SyntaxError ? 'sort.config.json 格式有錯：' + e.message : errText(e), 4500); });
  }

  // 歷史紀錄：每一次改到 js/sort-data.js 的 commit；可以還原成那個時候的內容（照片也會拿回來）
  // 送出紀錄：每一次送出改了哪些檔案；可以「退回這次送出」（所有檔案，之後別的改動會保留）
  function fileLabel(id, path) {
    var G = GAMES[id], st = G.story || {};
    if (path === DATA_FILE) return '手機內容（訊息、貼文…）';
    if (path === 'js/data.js') return '遊戲設定（成員、日程、外觀…）';
    if (st.dir && path.indexOf(st.dir) === 0) { var k = path.slice(st.dir.length).replace(/\.js$/, ''); return '劇情檔：' + k; }
    if (/\.(jpe?g|png|webp|gif|avif)$/i.test(path)) return '圖片：' + path.split('/').pop();
    if (/\.(mp4|webm|mov|m4v)$/i.test(path)) return '影片：' + path.split('/').pop();
    if (/\.(mp3|m4a|ogg|wav)$/i.test(path)) return '音樂：' + path.split('/').pop();
    if (/\.(ttf|otf|woff2?)$/i.test(path)) return '字型：' + path.split('/').pop();
    if (/js\/engine\//.test(path)) return '手機引擎：' + path.split('/').pop();
    return path;
  }
  function isText(path) { return /\.(js|json|css|html|md|txt|svg)$/i.test(path); }
  function whenText(iso) { var d = new Date(iso); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function showHistory(id) {
    var G = GAMES[id], g = S.g[id];
    busy('讀取送出紀錄…');
    loadGame(id).then(function () {
      return gh('/repos/' + G.repo + '/commits?sha=' + encodeURIComponent(g.branch) + '&per_page=40');
    }).then(function (list) {
      busy('');
      var html = '<p class="hint" style="margin:0 0 8px">點一次送出可以看改了哪些檔案、整次退回。<small>（不是 SORT 送的也列出來，例如 Claude 改的）</small></p><div class="pv-list">' + list.map(function (c, i) {
        var msg = c.commit.message, bySort = /由 SORT 網頁送出|^SORT/.test(msg);
        return '<button type="button" class="pv-row hist-row" data-pop-val="v:' + esc(c.sha) + '"><span class="pv-kind ' + (bySort ? 'mod' : 'add') + '">' + whenText(c.commit.author.date) + '</span><div><b>' + esc(msg.split('\n')[0]) + '</b>' +
          '<small>' + (bySort ? 'SORT 送出' : '其他（' + esc((c.commit.author || {}).name || '') + '）') + (i ? '' : '・現在的版本') + '</small></div><span class="hist-go">›</span></button>';
      }).join('') + '</div>';
      return sheetPop(G.name + ' 的送出紀錄', html, '', '關閉');
    }).then(function (v) {
      if (!v || v === true) return;
      return showSend(id, v.slice(2));
    }).catch(function (e) { busy(''); toast(errText(e), 4500); });
  }
  function showSend(id, sha) {
    var G = GAMES[id], c;
    busy('讀取這次送出…');
    return gh('/repos/' + G.repo + '/commits/' + sha).then(function (r) {
      busy(''); c = r;
      var fs = c.files || [], st = { added: '新增', removed: '刪除', modified: '修改', renamed: '改名' };
      var html = '<div class="pv-list"><div class="pv-row"><div><b>' + esc(c.commit.message.split('\n')[0]) + '</b><small>' + whenText(c.commit.author.date) + '・改了 ' + fs.length + ' 個檔案</small></div></div>' +
        fs.slice(0, 60).map(function (f) {
          return '<div class="pv-row"><span class="pv-kind ' + (f.status === 'added' ? 'add' : f.status === 'removed' ? 'del' : 'mod') + '">' + (st[f.status] || f.status) + '</span><div>' + esc(fileLabel(id, f.filename)) +
            (isText(f.filename) && (f.additions || f.deletions) ? '<small>+' + f.additions + ' −' + f.deletions + ' 行</small>' : '') + '</div></div>';
        }).join('') + (fs.length > 60 ? '<div class="pv-row"><div><small>還有 ' + (fs.length - 60) + ' 個</small></div></div>' : '') + '</div>' +
        (c.parents && c.parents.length === 1 ? '<button class="add-line" data-pop-val="rv">退回這次送出</button><small class="hint">只把這次改的地方改回去；之後別的送出會保留。退回也是一次新的送出，可以再退回。</small>' : '<small class="hint">這是合併紀錄，不能退回</small>') +
        (fs.some(function (f) { return f.filename === DATA_FILE; }) ? '<button class="add-line" data-pop-val="rs">手機內容整個變回這次送出之後的樣子</button>' : '');
      return sheetPop('這次送出改了什麼', html, '', '關閉');
    }).then(function (v) {
      if (v === 'rv') { if (pending(id)) { toast('這台還有沒送出的草稿：請先送出或放棄草稿，再退回', 4000); return; } return revertSend(id, c); }
      if (v === 'rs') { if (pending(id)) { toast('這台還有沒送出的草稿：請先送出或放棄草稿，再還原', 4000); return; } return restoreVersion(id, sha); }
    }).catch(function (e) { busy(''); toast(errText(e), 4500); });
  }
  function revertSend(id, c) {
    var G = GAMES[id], g = S.g[id], R = '/repos/' + G.repo, after = c.sha, before = c.parents[0].sha, T = {}, out = [], skip = [], items = null;
    busy('準備退回…');
    var raw = function (path, ref) { return gh(R + '/contents/' + path + '?ref=' + encodeURIComponent(ref), { raw: true, allow404: true }); };
    return Promise.all([before, after, g.branch].map(function (ref) { return gh(R + '/git/trees/' + encodeURIComponent(ref) + '?recursive=1'); })).then(function (t) {
      ['b', 'a', 'n'].forEach(function (k, i) { var m = T[k] = {}; (t[i].tree || []).forEach(function (x) { m[x.path] = x.sha; }); });
      var fs = (c.files || []).filter(function (f) { return f.status !== 'renamed'; });
      return fs.reduce(function (p, f) {
        return p.then(function () {
          var path = f.filename, B = T.b[path], Aa = T.a[path], N = T.n[path];
          if (N === B) return;                         // 現在已經是送出前的樣子
          if (!B) { skip.push([path, '這次新增的檔案，退回時留著（不會影響遊戲）']); return; }
          if (N === Aa || !isText(path)) {
            if (N !== Aa) { skip.push([path, '之後又改過，不能自動退回']); return; }
            if (path === DATA_FILE) return raw(path, before).then(function (tx) { items = parseItems(tx); });
            out.push({ path: path, sha: B }); return;
          }
          // 文字檔、之後又改過：只把這次的改動拿掉
          return Promise.all([raw(path, after), raw(path, before), raw(path, g.branch)]).then(function (x) {
            var m = x[0] != null && x[2] != null ? merge3(x[0], x[1] || '', x[2]) : null;
            if (m == null) { skip.push([path, '之後改到同一段，不能自動退回']); return; }
            if (path === DATA_FILE) items = parseItems(m); else out.push({ path: path, content: m });
          });
        });
      }, Promise.resolve());
    }).then(function () {
      busy('');
      if (!out.length && !items) { toast(skip.length ? '沒有可以退回的：' + skip.map(function (x) { return fileLabel(id, x[0]) + '（' + x[1] + '）'; }).join('、') : '現在已經是這次送出之前的樣子了', 5000); return; }
      var html = '<div class="pv-list">' + (items ? '<div class="pv-row"><span class="pv-kind mod">退回</span><div>' + esc(fileLabel(id, DATA_FILE)) + '</div></div>' : '') +
        out.map(function (f) { return '<div class="pv-row"><span class="pv-kind mod">退回</span><div>' + esc(fileLabel(id, f.path)) + '</div></div>'; }).join('') +
        skip.map(function (x) { return '<div class="pv-row"><span class="pv-kind del">略過</span><div>' + esc(fileLabel(id, x[0])) + '<small>' + esc(x[1]) + '</small></div></div>'; }).join('') + '</div>';
      return sheetPop('退回「' + c.commit.message.split('\n')[0].slice(0, 30) + '」？', html, '退回').then(function (ok) {
        if (!ok) return;
        return commit(id, function (cur) { return items || cur; }, [], [], 'SORT：退回 ' + whenText(c.commit.author.date) + ' 的送出（' + c.commit.message.split('\n')[0].slice(0, 40) + '）', out).then(function (its) {
          g.items = its; changed('sent');
          if (window.SORT_STORY && GAMES[id].story) window.SORT_STORY.load(id, true);
          toast('退回了，1～2 分鐘後遊戲就會更新', 3500);
        });
      });
    }).catch(function (e) { busy(''); toast(errText(e), 4500); });
  }
  function restoreVersion(id, sha) {
    var G = GAMES[id], g = S.g[id], old, oldTree = {}, curTree = {};
    busy('讀取那個版本…');
    return gh('/repos/' + G.repo + '/contents/' + DATA_FILE + '?ref=' + sha, { raw: true }).then(function (text) {
      old = parseItems(text) || [];
      return Promise.all([
        gh('/repos/' + G.repo + '/git/trees/' + sha + '?recursive=1'),
        gh('/repos/' + G.repo + '/git/trees/' + encodeURIComponent(g.branch) + '?recursive=1')
      ]);
    }).then(function (t) {
      busy('');
      t[0].tree.forEach(function (x) { oldTree[x.path] = x.sha; });
      t[1].tree.forEach(function (x) { curTree[x.path] = x.sha; });
      // 那個版本用到、但現在已經被刪掉的照片 → 一起拿回來
      var back = [];
      old.forEach(function (x) { mediaFiles(x).forEach(function (p) { if (!curTree[p] && oldTree[p] && back.indexOf(p) < 0) back.push(p); }); });
      var cur = g.items, ids = {}, add = 0, del = 0, mod = 0;
      cur.forEach(function (x) { ids[x.id] = x; });
      old.forEach(function (x) { if (!ids[x.id]) add++; else if (hashOf(ids[x.id]) !== hashOf(x)) mod++; delete ids[x.id]; });
      del = Object.keys(ids).length;
      return sheetPop('還原 ' + G.name + '？', '<div class="pv-list"><div class="pv-row"><div>' +
        '會變回那個版本的內容：<b>加回 ' + add + ' 筆、改回 ' + mod + ' 筆、拿掉 ' + del + ' 筆</b>' + (back.length ? '，並拿回 ' + back.length + ' 張照片' : '') +
        '。<small>還原也是一次新的送出，之後還可以再還原回來。</small></div></div></div>', '還原').then(function (ok) {
        if (!ok) return;
        return commit(id, function () { return old; }, [], [], 'SORT：還原成 ' + sha.slice(0, 7) + ' 的內容',
          back.map(function (p) { return { path: p, sha: oldTree[p] }; })).then(function (items) {
          g.items = items; changed('sent'); toast('已還原，1～2 分鐘後遊戲就會更新', 3500);
        });
      });
    }).catch(function (e) { busy(''); toast(errText(e), 4500); });
  }

  // 手機引擎：SORT 的 engine/ 是正本，遊戲的 js/engine/ 是複本；不一樣就可以「更新引擎」
  var engineState = {};
  function engineFiles(id) {
    var G = GAMES[id];
    return Promise.all(G.engine.apps.map(function (a) {
      return fetch('engine/' + a + '.js?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (mine) {
        return gh('/repos/' + G.repo + '/contents/' + G.engine.dir + a + '.js?ref=' + encodeURIComponent(S.g[id].branch), { raw: true, allow404: true })
          .then(function (theirs) { return { path: G.engine.dir + a + '.js', mine: mine, theirs: theirs }; });
      });
    }));
  }
  function engineCheck(id, update) {
    var G = GAMES[id];
    engineState[id] = 'checking'; renderSettings();
    loadGame(id).then(function () { return engineFiles(id); }).then(function (fs) {
      var diff = fs.filter(function (f) { return f.mine !== f.theirs; });
      engineState[id] = diff.length ? 'diff' : 'same';
      renderSettings();
      if (!update || !diff.length) return;
      return confirmPop('把 ' + G.name + ' 的手機引擎更新成 SORT 的版本？（' + diff.map(function (f) { return f.path; }).join('、') + '）\n更新後請打開遊戲確認一下', '更新', false).then(function (ok) {
        if (!ok) return;
        return commit(id, function (items) { return items; }, [], [], 'SORT：更新手機引擎（' + diff.map(function (f) { return f.path.split('/').pop(); }).join('、') + '）',
          diff.map(function (f) { return { path: f.path, content: f.mine }; })).then(function () {
          engineState[id] = 'same'; renderSettings(); toast('已更新 ' + G.name + ' 的引擎，1～2 分鐘後遊戲就會換成新版', 3500);
        });
      });
    }).catch(function (e) { engineState[id] = ''; renderSettings(); toast(errText(e), 4500); });
  }

  function openSettings() { renderSettings(); $('#settings').hidden = false; document.body.classList.add('noscroll'); }
  function closeSettings() { $('#settings').hidden = true; document.body.classList.remove('noscroll'); }

  /* ---------------- 事件 ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, [data-edit]');
    if (!t || t.closest('#pop')) return;
    var d = t.dataset;
    if (d.game) { S.game = d.game; LS.set('game', S.game); loadGame(S.game); changed('game'); render(); return; }
    if (d.mode) { S.mode = d.mode; LS.set('mode', S.mode); changed('mode'); render(); return; }
    if (t.id === 'btn-send') {
      var gm = S.game;
      if (S.g[gm].state !== 'ready') { toast(S.g[gm].state === 'nosupport' ? '這個分支還沒有 SORT 支援' : '還在讀取，請稍等'); return; }
      // 先看看 GitHub 上有沒有別台裝置剛送出的修改，再列出這次要送出的內容
      busy('檢查中…');
      refreshItems(gm).then(function () { busy(''); return previewSend(gm); }).then(function (ok) { if (ok) sendBatches(gm); });
      return;
    }
    if (d.appf) { S.appFilter = d.appf; render(); return; }
    if (d.stf) { S.statusFilter = d.stf; render(); return; }
    if (d.edit) { openEditor(d.edit); return; }
    if (d.show) { closeSearch(); S.mode = 'sim'; LS.set('mode', 'sim'); render(); changed('mode'); if (window.SORT_SIM) window.SORT_SIM.show(d.show); return; }
    if (t.id === 'btn-new' || d.new !== undefined) { openEditor(null); return; }
    if (t.id === 'btn-settings' || d.openSettings !== undefined) { openSettings(); return; }
    if (d.reload !== undefined) { loadGame(S.game, true); return; }
    if (d.sclose !== undefined) { closeSettings(); return; }
    if (d.backup !== undefined) { downloadBackup(); return; }
    if (d.restore !== undefined) { restoreBackup(); return; }
    if (d.uisimple !== undefined) { LS.set('uiSimple', d.uisimple === '1'); renderSettings(); changed('ui'); if (window.SORT_NOTES && S.mode === 'notes' && window.SORT_NOTES.render) window.SORT_NOTES.render(); return; }
    if (t.id === 'add-game') { addGame(($('#new-game') || {}).value || ''); return; }
    if (t.id === 'short-game') { shortGame(); return; }
    if (d.rmgame) {
      confirmPop('把 ' + GAMES[d.rmgame].name + ' 從 SORT 的清單拿掉？（遊戲本身不會被改到；還沒送出的草稿會留著）', '拿掉', true).then(function (ok) {
        if (!ok) return;
        GAME_IDS = GAME_IDS.filter(function (x) { return x !== d.rmgame; });
        saveGames(); if (S.game === d.rmgame) { S.game = GAME_IDS[0]; LS.set('game', S.game); }
        setGames(LS.get('games')); GAME_IDS.forEach(initGame);
        renderSettings(); changed('game'); loadGame(S.game);
      });
      return;
    }
    if (d.history) { showHistory(d.history); return; }
    if (d.mkposters) { makePosters(d.mkposters).then(renderSettings); return; }
    if (d.engcheck) { engineCheck(d.engcheck, engineState[d.engcheck] === 'diff'); return; }
    if (d.discard) { confirmPop('放棄 ' + GAMES[d.discard].name + ' 所有還沒送出的修改？', '放棄', true).then(function (ok) { if (ok) { discardDraft(d.discard); renderSettings(); } }); return; }
    if (t.id === 'tok-save') {
      S.token = $('#tok').value.trim(); LS.set('token', S.token);
      busy('測試中…');
      gh('/repos/' + GAMES[S.game].repo).then(function (r) {
        busy('');
        if (r.permissions && !r.permissions.push) toast('Token 可以讀，但沒有寫入權限（Contents 要選 Read and write）', 4500);
        else toast('Token 可以用！');
        GAME_IDS.forEach(function (id) { S.g[id].state = 'idle'; }); loadGame(S.game, true);
      }).catch(function (err) { busy(''); toast(errText(err), 4500); });
      return;
    }
    if (t.id === 'br-save') {
      $$('[data-branch]').forEach(function (el) { var v = el.value.trim(); if (v) S.branches[el.dataset.branch] = v; else delete S.branches[el.dataset.branch]; });
      LS.set('branches', S.branches);
      $$('[data-pages]').forEach(function (el) {
        var v = el.value.trim();
        if (v && v.charAt(v.length - 1) !== '/') v += '/';
        if (v) LS.set('pages_' + el.dataset.pages, v); else LS.set('pages_' + el.dataset.pages, '');
      });
      GAME_IDS.forEach(function (id) { S.g[id].state = 'idle'; S.g[id].base = null; });
      if (window.SORT_SIM) window.SORT_SIM.reset();
      closeSettings(); loadGame(S.game, true); return;
    }
    // 詳細設定
    if (!E || !t.closest('#editor')) return;
    if (d.close !== undefined) { closeEditor(); return; }
    if (d.save !== undefined) { saveEditor(); return; }
    if (d.del !== undefined) { editorDelete(); return; }
    if (d.dup !== undefined) { duplicate(); return; }
    if (d.hist !== undefined) {
      var hid = E.item.id, hg = E.game, unsaved = E.snap && editorSnap() !== E.snap;
      if (!unsaved) { closeEditor(); historyFlow(hg, hid); return; }
      menu('這篇有還沒存的修改', [{ label: '先存起來再看紀錄', value: 's' }, { label: '不存，直接看紀錄', value: 'n', danger: true }]).then(function (v) {
        if (!v || !E) return;
        if (v === 's') { saveEditor(); if (E) return; } else closeEditor();
        historyFlow(hg, hid);
      });
      return;
    }
    if (t.hasAttribute && t.hasAttribute('data-rawif') && window.SORT_STORY) {
      var ri0 = $('#raw-if'), c0 = ri0.value ? JSON.parse(ri0.value) : undefined;
      Promise.resolve(window.SORT_STORY.kk.condEdit(E.game, c0)).then(function (c) {
        if (c === null) return;
        ri0.value = c === undefined ? '' : JSON.stringify(c);
        $('#raw-if-t').textContent = c === undefined ? '不限' : window.SORT_STORY.kk.condSummary(E.game, c);
        t.textContent = c === undefined ? '加條件' : '改條件';
      });
      return;
    }
    if (d.egame && E.isNew) {
      readForm(); E.game = d.egame;
      if (itemApps(E.game).indexOf(E.item.app) < 0) E.item.app = itemApps(E.game)[0];
      fixStatus(); prefill(); loadGame(E.game).then(function () { if (E) { prefill(); renderEditor(); } }); renderEditor(); return;
    }
    if (d.eapp) { readForm(); var was = E.item.app; E.item.app = d.eapp; if (was !== d.eapp) prefill(); fixStatus(); renderEditor(); return; }
    if (d.st) { readForm(); E.item.status = d.st; renderEditor(); return; }
    if (d.addimg !== undefined) {
      readForm();
      pickMedia(E.game, E.item.id, { video: true }).then(function (ms) {
        if (!E) return;
        var ps = ms.map(function (m) { return m.path; });
        var room = MAX_IMAGES[E.item.app] - E.imgs.length;
        if (ps.length > room) toast('最多再加 ' + room + ' 張');
        E.imgs = E.imgs.concat(ps.slice(0, room)); renderEditor();
      });
      return;
    }
    if (d.rmimg) { readForm(); E.imgs.splice(+d.rmimg, 1); renderEditor(); return; }
    if (d.mvimg) {
      readForm(); var i = +d.mvimg, j = i + (+d.d), a = E.imgs;
      if (j >= 0 && j < a.length) { var tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
      renderEditor(); return;
    }
    if (d.addc !== undefined) { readForm(); E.item.comments.push({ by: '', text: '', time: '' }); renderEditor(); return; }
    if (d.rmc) { readForm(); E.item.comments.splice(+d.rmc, 1); renderEditor(); return; }
    if (d.rowimg) {
      readForm(); var key = d.rowimg;
      pickImages(E.game, E.item.id, false).then(function (ps) { if (!E || !ps.length) return; var r = rowByKey(key); if (r) r.image = ps[0]; renderEditor(); });
      return;
    }
    if (d.rmrowimg) { readForm(); var rr = rowByKey(d.rmrowimg); if (rr) delete rr.image; renderEditor(); return; }
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!E || !el.closest || !el.closest('#editor')) return;
    if (el.matches('[data-person]') && el.checked) {   // 「沒有人」和成員只能選一邊
      var none = el.getAttribute('data-person') === '_none';
      $$('#editor [data-person]').forEach(function (x) { if (x !== el && (none || x.getAttribute('data-person') === '_none')) x.checked = false; });
      return;
    }
    if (el.matches('[data-re]')) { readForm(); renderEditor(); return; }
    if (el.matches('[data-f=dateISO], [data-f=timeHM]')) { readForm(); var hint = el.closest('.row').querySelector('.hint'); if (hint) hint.innerHTML = dateHint(E.item); }
  });
  window.addEventListener('beforeunload', function (e) { if (E && E.isNew) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------------- 給手機模擬器用 ---------------- */
  window.SORT = {
    get GAMES() { return GAMES; }, get GAME_IDS() { return GAME_IDS; },
    S: S, APPS: APPS, PK_APPS: PK_APPS, PHONE_OWN: PHONE_OWN, phoneView: phoneView, phoneApps: phoneApps, STATUS: STATUS, STATUS_LABEL: STATUS_LABEL, NUMS: NUMS, MAX_IMAGES: MAX_IMAGES,
    LS: LS, isClue: isClue, castCountText: castCountText, dateRange: dateRange, esc: esc, uid: uid, clone: clone, toast: toast, busy: busy, pad: pad,
    holdPop: holdPop, sendChecks: sendChecks, pushUndo: pushUndo, undo: undo, historyFlow: historyFlow, histOf: histOf, undoList: function () { return UNDO.map(function (e) { return e.game + ':' + e.label; }); }, zhDate: zhDate, zhTime: zhTime, mdText: mdText, slashDate: slashDate, todayISO: todayISO, relTime: relTime, isoOf: isoOf, hmOf: hmOf, isNewItem: isNewItem,
    imgUrl: imgUrl, vidLazy: vidLazy, thumbUrl: thumbUrl, thumbPath: thumbPath, pagesOf: pagesOf, pickImages: pickImages, pickMedia: pickMedia, putBlob: putBlob,
    loadGame: loadGame, onChange: onChange, working: working, libItems: libItems, isSortImg: isSortImg, getItem: getItem, isDirty: isDirty,
    updateItem: updateItem, removeItem: removeItem, finalize: finalize, validate: validate, allImages: allImages, posterPath: posterPath, postersOf: postersOf,
    roomsOf: roomsOf, roomOf: roomOf, sendersOf: sendersOf, accountsFor: accountsFor, 
    merge3: merge3, openEditor: openEditor, refreshTop: renderTop, changed: changed, addExt: addExt, gh: gh, errText: errText, applyDataSite: applyDataSite, resetDataOverlay: resetDataOverlay, go: searchGo, itemLabel: itemLabel, syncHead: syncHead, hashOf: hashOf, sheetPop: sheetPop, menu: menu, ask: ask, simple: simple, confirmPop: confirmPop, statusBanner: statusBanner, showHistory: showHistory, fileLabel: fileLabel
  };

  renderTop();
  loadBlobs().then(function () { render(); loadGame(S.game); changed('init'); });
  // 搜尋
  document.addEventListener('click', function (e) {
    if (e.target.closest('#btn-search')) { openSearch(); return; }
    if (e.target.closest('[data-srch-close]')) { closeSearch(); return; }
    if (e.target.closest('[data-srch-rep]')) { replaceFlow($('#srch-q').value.trim()); return; }
    var sf = e.target.closest('[data-srch-f]'); if (sf) { var fv = sf.getAttribute('data-srch-f'); srchF = srchF === fv ? '' : fv; paintSearch(); return; }
    var sa = e.target.closest('[data-srch-app]'); if (sa) { srchApp = sa.getAttribute('data-srch-app'); paintSearch(); return; }
    if (e.target.closest('[data-srch-todo]')) { srchTodoAll = !srchTodoAll; paintSearch(); return; }
    if (e.target.closest('[data-srch-fixyear]')) {
      var late = working(S.game).filter(function (it) { return lateYear(S.game, it); });
      if (!late.length || !confirm(late.length + ' 張照片的年份往前一年（例：' + late[0].dateISO + ' → ' + shiftYear(late[0].dateISO) + '），月日時間不變。改完是草稿，要按送出才會到遊戲。')) return;
      late.forEach(function (it) { var x = clone(it); x.dateISO = shiftYear(x.dateISO); updateItem(S.game, x, true); });
      changed('item'); toast(late.length + ' 張照片改好了，記得送出'); paintSearch(); return;
    }
    var dn = e.target.closest('[data-srch-done]');
    if (dn) { memoDone(S.game, dn.getAttribute('data-srch-done')); paintSearch(); return; }
    var r = e.target.closest('[data-go]'); if (r && r.closest('#search')) searchGo(r.getAttribute('data-go'));
  });
  $('#srch-q').addEventListener('input', function () { clearTimeout(window.__srchT); window.__srchT = setTimeout(paintSearch, 150); });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openSearch(); return; }
    var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    // Esc：關掉最上面那一層（小視窗 → 表單 → 編輯 → 設定 → 搜尋）；在劇情的文字框裡按 Esc 照舊（先離開文字框）
    if (e.key === 'Escape' && !e.isComposing) {
      var pop = $('#pop'), cs = [].slice.call(document.querySelectorAll('body > .cs')).pop(), x = null;
      if (pop && !pop.hidden) x = pop.querySelector('[data-pop-close]');
      else if (typing && !(t.closest && t.closest('#editor, #settings, #search'))) return;
      else if (cs) x = cs.querySelector('[data-cs="cancel"], [data-gsx="close"]');
      else if (!$('#editor').hidden) x = $('#editor [data-close]');
      else if (!$('#settings').hidden) x = $('#settings [data-sclose]');
      else if (!$('#search').hidden) { closeSearch(); e.preventDefault(); return; }
      else if (!typing) { x = document.querySelector('.nt-page [data-nt="back"]'); if (x && !x.offsetParent) x = null; }   // 設定裡的某一頁：回上一層
      if (x) { e.preventDefault(); x.click(); }
      return;
    }
    // 「/」：打開搜尋（沒在打字、沒開著視窗時）
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && !document.body.classList.contains('noscroll') && ($('#pop') || {}).hidden !== false) { e.preventDefault(); openSearch(); }
  });
  /* ---------------- 草稿跨裝置同步：自動存到 repo 的 sort-drafts 分支（不是遊戲網站用的分支） ----------------
   *   drafts/遊戲.json = 這台的草稿（App 內容＋劇情檔）；drafts/blobs/照片路徑 = 還沒送出的照片
   *   改完幾秒自動存上去；打開 SORT、切回這個分頁時看看別台有沒有更新的 */
  var SYNC_BRANCH = 'sort-drafts', syncBusy = {}, pulled = {};
  function deviceId() { var d = LS.get('deviceId'); if (!d) { d = uid(); LS.set('deviceId', d); } return d; }
  function draftBundle(game) {
    var d = S.g[game].draft;
    return { changes: d.changes || {}, order: d.order || [], deleted: d.deleted || {}, base: d.base || {}, story: LS.get('storyDraft_' + game, null) };
  }
  function bundleEmpty(b) { return !Object.keys(b.changes || {}).length && !Object.keys(b.deleted || {}).length && !(b.story && Object.keys(b.story.files || {}).length); }
  function syncInfo(game) { return LS.get('draftSync_' + game, {}) || {}; }
  function syncSet(game, o) { LS.set('draftSync_' + game, Object.assign(syncInfo(game), o)); renderSyncNote(); }
  function syncBase(game) { return '/repos/' + GAMES[game].repo; }
  function syncHead(game) {
    var base = syncBase(game);
    return gh(base + '/git/ref/heads/' + SYNC_BRANCH, { allow404: true }).then(function (r) {
      if (r) return r.object.sha;
      return gh(base + '/git/ref/heads/' + encodeURIComponent(S.g[game].branch)).then(function (h) {
        return gh(base + '/git/refs', { method: 'POST', body: { ref: 'refs/heads/' + SYNC_BRANCH, sha: h.object.sha } });
      }).then(function (r2) { return r2.object.sha; });
    });
  }
  /* ---- 備份：這台裝置的草稿、劇情草稿、筆記、試玩回報、介面設定（不含 Token）＋還沒送出的照片影片 → 一個檔案 ---- */
  function backupKeys() {
    var out = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('sort_') === 0 && k !== 'sort_token') out.push(k); }
    return out;
  }
  function blobToDataUrl(b) { return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { res(null); }; fr.readAsDataURL(b); }); }
  function downloadBackup() {
    var paths = Object.keys(S.blobs), size = paths.reduce(function (n, p) { return n + (S.blobs[p].blob.size || 0); }, 0);
    var go = function (withMedia) {
      busy('準備備份…');
      var o = { sortBackup: 1, at: Date.now(), ls: {}, blobs: {} };
      backupKeys().forEach(function (k) { o.ls[k] = localStorage.getItem(k); });
      (withMedia ? paths : []).reduce(function (pr, p) { return pr.then(function () { return blobToDataUrl(S.blobs[p].blob).then(function (u) { if (u) o.blobs[p] = u; }); }); }, Promise.resolve()).then(function () {
        var d = new Date(), name = 'SORT備份-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.json';
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = name;
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        busy(false); toast('備份下載好了：' + name, 3500);
      }).catch(function (e) { busy(false); toast('備份失敗：' + errText(e)); });
    };
    if (!paths.length) { go(false); return; }
    menu('還沒送出的照片、影片（' + paths.length + ' 個，約 ' + Math.max(1, Math.round(size / 1048576)) + ' MB）', [{ label: '一起備份', value: 'y' }, { label: '只備份文字（檔案比較小）', value: 'n' }]).then(function (v) { if (v) go(v === 'y'); });
  }
  function restoreBackup() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      f.text().then(function (t) {
        var o; try { o = JSON.parse(t); } catch (e) { o = null; }
        if (!o || o.sortBackup !== 1 || !o.ls) { toast('這不是 SORT 的備份檔'); return; }
        var d = new Date(o.at || 0), nb = Object.keys(o.blobs || {}).length;
        confirmPop('還原 ' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' 的備份？這台裝置現在的草稿、筆記會換成備份裡的' + (nb ? '（含 ' + nb + ' 個照片影片）' : ''), '還原', true).then(function (y) {
          if (!y) return;
          busy('還原中…');
          backupKeys().forEach(function (k) { localStorage.removeItem(k); });
          Object.keys(o.ls).forEach(function (k) { if (k.indexOf('sort_') === 0 && k !== 'sort_token' && k.indexOf('sort_draftSync_') !== 0) localStorage.setItem(k, o.ls[k]); });
          Promise.all(Object.keys(o.blobs || {}).map(function (p) { return fetch(o.blobs[p]).then(function (r) { return r.blob(); }).then(function (b) { putBlob(p, b); }).catch(function () {}); }))
            .then(function () { return new Promise(function (res) { setTimeout(res, 800); }); })
            .then(function () { busy(false); toast('還原好了，重新整理中…'); setTimeout(function () { location.reload(); }, 600); });
        });
      });
    };
    inp.click();
  }
  function pushDrafts(game) {
    var g = S.g[game];
    if (!S.token || !g || g.state !== 'ready' || syncBusy[game]) return Promise.resolve();
    var b = draftBundle(game), h = hashOf(b), si = syncInfo(game);
    if (h === si.hash) return Promise.resolve();
    if (bundleEmpty(b) && !si.hash) { syncSet(game, { hash: h }); return Promise.resolve(); }   // 一直都沒有草稿：不用存
    syncBusy[game] = true;
    var base = syncBase(game), shas = LS.get('draftBlobs_' + game, {}) || {}, at = Date.now();
    var imgs = {}; Object.keys(b.changes).forEach(function (id) { mediaFiles(b.changes[id]).forEach(function (p) { if (S.blobs[p]) imgs[p] = 1; }); });
    var stxt = b.story ? JSON.stringify(b.story) : ''; Object.keys(S.blobs).forEach(function (p) { if (stxt.indexOf(p) >= 0) imgs[p] = 1; });   // 劇情裡用到的新照片（背景）
    var up = Object.keys(imgs).filter(function (p) { return !shas[p]; });
    function upload(i) {
      if (i >= up.length) return Promise.resolve();
      return blobB64(S.blobs[up[i]].blob).then(function (b64) { return gh(base + '/git/blobs', { method: 'POST', body: { content: b64, encoding: 'base64' } }); })
        .then(function (r) { shas[up[i]] = r.sha; LS.set('draftBlobs_' + game, shas); return upload(i + 1); });
    }
    function attempt(n) {
      var head;
      return syncHead(game).then(function (sha) { head = sha; return gh(base + '/git/commits/' + sha); }).then(function (c) {
        var tree = [{ path: 'drafts/' + game + '.json', mode: '100644', type: 'blob', content: JSON.stringify({ v: 1, device: deviceId(), at: at, bundle: b, hist: histAll(game) }) }];
        Object.keys(imgs).forEach(function (p) { tree.push({ path: 'drafts/blobs/' + p, mode: '100644', type: 'blob', sha: shas[p] }); });
        return gh(base + '/git/trees', { method: 'POST', body: { base_tree: c.tree.sha, tree: tree } });
      }).then(function (t) {
        return gh(base + '/git/commits', { method: 'POST', body: { message: 'SORT 草稿（' + game + '）', tree: t.sha, parents: [head] } });
      }).then(function (c) {
        return gh(base + '/git/refs/heads/' + SYNC_BRANCH, { method: 'PATCH', body: { sha: c.sha } });
      }).catch(function (e) { if (e && e.status === 422 && n < 2) return attempt(n + 1); throw e; });
    }
    // 先看雲端有沒有別台存的、比較新的草稿：有的話先拿下來（或問要怎麼合併），不要直接蓋掉
    return gh(base + '/contents/drafts/' + game + '.json?ref=' + SYNC_BRANCH, { raw: true, allow404: true }).then(function (text) {
      var remote = null; try { remote = text ? JSON.parse(text) : null; } catch (e) {}
      if (remote && remote.hist && remote.device !== deviceId()) histMerge(game, remote.hist);
      if (remote && remote.device !== deviceId() && remote.at > (si.at || 0)) { syncBusy[game] = false; return pullDrafts(game); }
      return upload(0).then(function () { return attempt(0); }).then(function () {
        syncSet(game, { hash: h, at: at, err: '' });
      });
    }).catch(function (e) { syncSet(game, { err: errText(e) }); }).then(function () { syncBusy[game] = false; });
  }
  // 別台存的照片：從 sort-drafts 分支拿下來放進這台
  function pullBlob(game, p) {
    return fetch('https://api.github.com' + syncBase(game) + '/contents/drafts/blobs/' + p.split('/').map(encodeURIComponent).join('/') + '?ref=' + SYNC_BRANCH + '&_=' + Date.now(),
      { headers: { Accept: 'application/vnd.github.raw', Authorization: 'Bearer ' + S.token }, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.blob() : null; }).then(function (bl) { if (bl) putBlob(p, bl); }).catch(function () {});
  }
  function adoptBundle(game, rb, remoteAt) {
    S.g[game].draft = { changes: rb.changes || {}, order: rb.order || [], deleted: rb.deleted || {}, base: rb.base || {} };
    saveDraft(game);
    if (rb.story) LS.set('storyDraft_' + game, rb.story); else LS.del('storyDraft_' + game);
    var need = []; Object.keys(rb.changes || {}).forEach(function (id) { allImages(rb.changes[id]).forEach(function (p) { if (!S.blobs[p] && isSortImg(game, p)) need.push(p); if (VID_RE.test(p) && !S.blobs[posterPath(p)] && isSortImg(game, p)) need.push(posterPath(p)); }); });
    var G0 = GAMES[game], stxt = rb.story ? JSON.stringify(rb.story) : '', re = new RegExp('"(' + (G0.imgDir + G0.imgPrefix).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '[^"\\]+)\\?"', 'g'), mm;
    while ((mm = re.exec(stxt))) if (!S.blobs[mm[1]] && need.indexOf(mm[1]) < 0) need.push(mm[1]);
    syncSet(game, { hash: hashOf(draftBundle(game)), at: remoteAt });
    clearUndo(game);
    if (window.SORT_STORY) window.SORT_STORY.load(game, true);
    return Promise.all(need.map(function (p) { return pullBlob(game, p); })).then(function () { changed('item'); });
  }
  function mergeBundle(game, rb, remoteAt) {
    var lb = draftBundle(game), out = { changes: Object.assign({}, lb.changes), order: lb.order.slice(), deleted: Object.assign({}, lb.deleted), base: Object.assign({}, rb.base, lb.base), story: lb.story };
    Object.keys(rb.changes || {}).forEach(function (id) {
      var a = out.changes[id], r = rb.changes[id];
      if (!a || (r.updated || 0) > (a.updated || 0)) { out.changes[id] = r; delete out.deleted[id]; }
    });
    Object.keys(rb.deleted || {}).forEach(function (id) { if (!out.changes[id] || !lb.changes[id]) { out.deleted[id] = 1; delete out.changes[id]; } });
    (rb.order || []).forEach(function (id) { if (out.order.indexOf(id) < 0 && out.changes[id]) out.order.push(id); });
    var kept = [];
    if (rb.story && rb.story.files) {
      out.story = out.story || { files: {} };
      Object.keys(rb.story.files).forEach(function (p) {
        if (!out.story.files[p]) out.story.files[p] = rb.story.files[p];
        else if (out.story.files[p].text !== rb.story.files[p].text) kept.push(p.split('/').pop());
      });
    }
    return adoptBundle(game, out, remoteAt).then(function () {
      syncSet(game, { hash: '' }); pushDrafts(game);   // 合併後的版本要存回去，另一台才拿得到
      if (kept.length) toast('合併好了；' + kept.join('、') + ' 兩台都改過，留這台的版本', 4500);
      else toast('已合併另一台裝置的草稿');
    });
  }
  function pullDrafts(game, quiet) {
    var g = S.g[game];
    if (!S.token || !g || g.state !== 'ready' || syncBusy[game]) return Promise.resolve();
    return gh(syncBase(game) + '/contents/drafts/' + game + '.json?ref=' + SYNC_BRANCH, { raw: true, allow404: true }).then(function (text) {
      if (!text) return;
      var remote = JSON.parse(text), si = syncInfo(game);
      if (remote && remote.hist && remote.device !== deviceId()) histMerge(game, remote.hist);
      if (!remote || remote.device === deviceId() || remote.at <= (si.at || 0)) return;
      var rb = remote.bundle || {}, lb = draftBundle(game);
      if (hashOf(rb) === hashOf(lb)) { syncSet(game, { hash: hashOf(lb), at: remote.at }); return; }
      var localChanged = hashOf(lb) !== si.hash && !bundleEmpty(lb);
      if (!localChanged) return adoptBundle(game, rb, remote.at).then(function () { if (!bundleEmpty(rb)) toast('已拿到另一台裝置的草稿'); });
      if (bundleEmpty(rb)) { syncSet(game, { at: remote.at }); return; }   // 另一台都送出了，這台的留著
      var when = new Date(remote.at), t = (when.getMonth() + 1) + '/' + when.getDate() + ' ' + pad(when.getHours()) + ':' + pad(when.getMinutes());
      return menu('另一台裝置也有還沒送出的草稿（' + t + '）', [
        { label: '合併兩邊', value: 'merge', hint: '同一筆兩邊都改過：用比較新改的' },
        { label: '用另一台的', value: 'theirs', hint: '這台還沒送出的草稿會被取代' },
        { label: '保留這台的', value: 'mine', hint: '另一台的草稿下次同步會被這台的取代' }
      ]).then(function (v) {
        if (v === 'merge') return mergeBundle(game, rb, remote.at);
        if (v === 'theirs') return adoptBundle(game, rb, remote.at).then(function () { toast('已換成另一台裝置的草稿'); });
        if (v === 'mine') { syncSet(game, { at: remote.at, hash: '' }); pushDrafts(game); }
      });
    }).catch(function () {});
  }
  function renderSyncNote() {
    var el = $('#sync-note'); if (!el) return;
    var si = syncInfo(S.game), t = si.at ? new Date(si.at) : null;
    el.classList.toggle('err', !!si.err);
    el.textContent = si.err ? '同步失敗：' + si.err : t ? '已同步 ' + (t.getMonth() + 1) + '/' + t.getDate() + ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes()) : '';
  }
  // 沒有網路：上方提示（改的東西先存在這台裝置；連上後自動同步）
  /* 手機版：分頁列移到最下面（拇指好按） */
  (function () {
    var mq = window.matchMedia('(max-width: 560px)'), nav = document.createElement('nav');
    nav.id = 'bnav'; document.body.appendChild(nav);
    function place() {
      var tabs = document.getElementById('mode-tabs'); if (!tabs) return;
      if (mq.matches) { if (tabs.parentNode !== nav) nav.appendChild(tabs); }
      else if (tabs.parentNode === nav) { var sp = document.querySelector('.top .top-sp'); sp.parentNode.insertBefore(tabs, sp); }
      nav.hidden = !mq.matches; document.body.classList.toggle('bnav', mq.matches);
    }
    if (mq.addEventListener) mq.addEventListener('change', place); else mq.addListener(place);
    place();
  })();
  function paintOffline() {
    var el = document.getElementById('offline'); if (!el) { el = document.createElement('div'); el.id = 'offline'; document.body.appendChild(el); }
    el.textContent = '沒有網路：先存在這台裝置，連上後自動同步';
    el.hidden = navigator.onLine !== false;
  }
  window.addEventListener('offline', paintOffline);
  window.addEventListener('online', function () { paintOffline(); toast('連上網路了，草稿同步中'); if (S.game) { pullDrafts(S.game); setTimeout(function () { pushDrafts(S.game); }, 1500); } });
  paintOffline();
  setInterval(function () { if (S.game && document.visibilityState === 'visible') pushDrafts(S.game); }, 6000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && S.game) pullDrafts(S.game); else if (S.game) pushDrafts(S.game); });
  onChange(function (w) {
    if (w === 'load' && S.game && S.g[S.game].state === 'ready' && !pulled[S.game]) { pulled[S.game] = true; setTimeout(function () { pullDrafts(S.game); }, 500); }
    if (w === 'sent' && S.game) setTimeout(function () { pushDrafts(S.game); }, 300);
  });
  // 清單分頁拿掉了：以前停在清單的，改回手機
  if (S.mode === 'list') { S.mode = 'sim'; LS.set('mode', 'sim'); }
  // 復原：右上角的按鈕、Ctrl／⌘＋Z（在輸入框裡打字時不算）
  document.addEventListener('click', function (e) { if (e.target.closest('#btn-undo')) undo(); });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      e.preventDefault(); undo();
    }
  });
  onChange(function (w) { if (w === 'game') paintUndo(); });
})();
