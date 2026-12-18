/* 相簿（iPhone 內建「照片」風格）
 *   #/photos                 相簿列表（打開 App 的預設畫面）
 *   #/photos/library         圖庫（年／月／所有照片）
 *   #/photos/albums          相簿列表
 *   #/photos/album/相簿id     某個相簿（fav = 喜好項目、videos = 影片、hidden = 已隱藏、deleted = 最近刪除、all = 最近項目）
 *   #/photos/view/相簿id/編號 看照片（左右滑動換張）
 * 玩家按的「收藏」「刪除」存在瀏覽器（riiiize-photos），重新開始會清掉 */
/* PhoneKit 手機引擎：相簿（iPhone 內建「照片」風格）
 *   正本在 SORT 的 engine/；遊戲裡的 js/engine/ 是複本（在 SORT 按「更新引擎」才會換）
 *   用法：PhoneKit.apps.photos(host) → { route }，host 由遊戲（或 SORT）提供，見 engine/README.md
 *   #/photos                 相簿列表（打開 App 的預設畫面）
 *   #/photos/library         圖庫（年／月／所有照片）
 *   #/photos/albums          相簿列表
 *   #/photos/album/相簿id     某個相簿（fav = 喜好項目、videos = 影片、hidden = 已隱藏、deleted = 最近刪除、all = 最近項目）
 *   #/photos/view/相簿id/編號 看照片（左右滑動換張）
 * 玩家按的「收藏」「刪除」存在瀏覽器（riiiize-photos），重新開始會清掉
 * 玩家自己建的相簿（id 開頭是 u）也存在 riiiize-photos 的 albums：相簿列表「＋」新增、看照片時「加入相簿」 */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };

  PK.apps.photos = function (host) {

  var KEY = host.storeKey ? host.storeKey('photos') : 'riiiize-photos';
  var ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20.5s-8-4.9-8-11A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8 2.9c0 6.1-8 11-8 11z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>',
    heartFill: '<svg viewBox="0 0 24 24"><path d="M12 20.5s-8-4.9-8-11A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8 2.9c0 6.1-8 11-8 11z" fill="currentColor"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 10.5H6.5A1.5 1.5 0 0 0 5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12a1.5 1.5 0 0 0-1.5-1.5H16" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M12 11v6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="7.8" r="1.1" fill="currentColor"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 6.5h16M9.5 6.5V4.5h5v2M6.5 6.5l1 13.5h9l1-13.5M10 10v7M14 10v7" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2.5" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>',
    video: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="13" height="12" rx="2.5" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M15.5 10.5 21 7.5v9l-5.5-3z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" stroke="currentColor" stroke-width="1.8" fill="none"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M4 20 20 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    addAlbum: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="13" height="13" rx="2.5" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M7 4h11a3 3 0 0 1 3 3v11" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M9.5 10.5v6M6.5 13.5h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    chevron: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    // 下方分頁列
    tabLibrary: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="15" height="14" rx="2.5" fill="currentColor"/><path d="M6.5 3.5h11A3 3 0 0 1 20.5 6.5v10" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
    tabAlbums: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="14" height="13" rx="2.5" fill="currentColor"/><path d="M6.5 5h11A2.5 2.5 0 0 1 20 7.5V17" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
    del: '<svg viewBox="0 0 32 22"><path d="M10 1.5h19a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H10L1.5 11z" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linejoin="round"/><path d="M15.5 7l7 8M22.5 7l-7 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
  };


  /* ---- 跟遊戲（或 SORT）溝通：全部經過 host ---- */
  function S() { return host; }
  function GAME() { return host.game ? host.game() : null; }
  function STORY() { return host.story ? host.story() : null; }
  function MEDIA() { return host.media ? host.media() : []; }
  function DOC() { return host.doc || document; }
  function HASH() { return host.hash ? host.hash() : location.hash; }
  function E() { return host.edit || null; }   // SORT 的編輯掛勾（遊戲裡沒有）
  function P() { return S().data.photos || { photos: [], albums: [] }; }
  function esc(s) { return S().esc(s); }
  var T_DEFAULT = {
    libraryTitle: '圖庫', albumsTitle: '相簿',
    years: '年', months: '月', allPhotos: '所有照片', edit: '編輯',
    myAlbums: '我的相簿', mediaTypes: '媒體類型', utilities: '其他',
    recents: '最近項目', favorites: '喜好項目', videos: '影片', hidden: '已隱藏', deleted: '最近刪除',
    photosUnit: '張照片', videosUnit: '部影片', empty: '沒有照片或影片',
    deleteConfirm: '刪除照片', deleteNote: '此照片將從所有裝置中刪除，並會保留在「最近刪除」中 30 天。',
    deleteForever: '永久刪除', recover: '復原', cancel: '取消',
    daysLeft: '{n} 天', deletedNote: '照片和影片會在刪除前顯示剩餘天數。之後將永久刪除。',
    hiddenLocked: '「已隱藏」相簿已鎖定', hiddenHint: '輸入密碼來檢視', passcodeTitle: '輸入密碼',
    infoTitle: '資訊', caption: '加入說明',
    newAlbum: '新增相簿', albumName: '名稱', saveBtn: '儲存', done: '完成', pickTitle: '選取照片', picked: '已選取 {n} 項',
    shareTo: '傳送給', saveImage: '儲存影像', shared: '已傳送', addToAlbum: '加入相簿', addedToAlbum: '已加入相簿', alreadyIn: '已經在這個相簿裡', addPhotos: '加入照片', rename: '重新命名',
    deleteAlbum: '刪除相簿', deleteAlbumNote: '要刪除相簿「{name}」嗎？相簿裡的照片不會被刪除。', noUserAlbums: '還沒有自己建的相簿'
  };
  function T() {
    var t = P().text || {}, out = {};
    Object.keys(T_DEFAULT).forEach(function (k) { out[k] = t[k] != null ? t[k] : T_DEFAULT[k]; });
    return out;
  }

  /* ---- 狀態：fav（收藏，玩家按過的蓋過 data.js）、deleted（最近刪除）、gone（永久刪除）、hiddenOpen（已解鎖「已隱藏」） ---- */
  function state() {
    var st = S().load(KEY, null) || {};
    st.fav = st.fav || {}; st.deleted = st.deleted || {}; st.gone = st.gone || {}; st.albums = st.albums || [];
    return st;
  }
  function save(st) { S().save(KEY, st); }
  // 玩家建的相簿：{ id: 'u' + 時間, name, items: [照片編號（list() 的位置）] }
  function userAlbums() { return state().albums; }
  function userAlbum(id) { return userAlbums().filter(function (a) { return a.id === String(id); })[0] || null; }
  function setUserAlbum(id, fn) {
    var st = state(), a = st.albums.filter(function (x) { return x.id === String(id); })[0];
    if (!a) return null;
    fn(a, st); save(st); return a;
  }

  function list() { return P().photos || []; }
  // video: true / poster：SORT 預覽用（草稿的影片網址沒有副檔名、封面另外給）
  function isVideo(p) { return !!p.video || /\.(mp4|mov|webm|m4v)$/i.test(p.image || ''); }
  function poster(ph) {
    if (ph.poster) return ph.poster;
    var p = String(ph.image || '').replace(/\.\w+$/, '') + '_poster.jpg';
    return MEDIA().indexOf(p) >= 0 ? p : '';
  }
  // 格子用的小圖：SORT 給 ph.thumb；遊戲裡 images/sort/xxx.jpg → xxx_s.jpg（找不到就換回原圖）
  function guessThumb(p) { p = String(p || ''); return /(^|\/)images\/sort\/[^?#]+\.(jpe?g|png|webp)$/i.test(p) && !/_s\.jpg$/i.test(p) ? p.replace(/\.\w+$/, '') + '_s.jpg' : ''; }
  function cellMedia(p) {
    var v = isVideo(p), full = v ? poster(p) : p.image;
    if (v && !full) return '<video src="' + esc(p.image) + '" muted playsinline preload="metadata"></video>';   // 沒有封面的影片
    var th = (v ? p.posterThumb : p.thumb) || guessThumb(full);
    return '<img src="' + esc(th || full) + '"' + (th ? ' data-full="' + esc(full) + '" onerror="this.onerror=null;this.src=this.getAttribute(\'data-full\')"' : '') + ' alt="" loading="lazy" decoding="async">';
  }
  function isFav(i) { var st = state(); return i in st.fav ? !!st.fav[i] : !!list()[i].favorite; }
  // data.js 寫 deleted: true = 一開始就在「最近刪除」（剩幾天照 deletedDays，不寫 = 12 天）
  function isDeleted(i) { var st = state(); return (i in st.deleted ? !!st.deleted[i] : !!list()[i].deleted) && !st.gone[i]; }
  function isGone(i) { return !!state().gone[i]; }
  // 一般看得到的照片：沒刪除、沒隱藏
  // 照片什麼時候出現：from: "09-15"（那天起）或 if（條件）；js/game.js 的 GAME.unlocked
  function unlocked(i) { return !GAME() || GAME().unlocked(list()[i]); }
  function visible(i) { return unlocked(i) && !isDeleted(i) && !isGone(i) && !list()[i].hidden; }

  // 日期「2026年1月1日」→ [年, 月, 日]
  function ymd(p) {
    var m = /(\d{4})\s*年\s*(\d+)\s*月\s*(\d+)/.exec(p.date || '');
    return m ? [+m[1], +m[2], +m[3]] : [0, 0, 0];
  }

  // 照日期排（舊的在前、新的在最後，和 iPhone 一樣）；沒寫日期的放最後，同一天照原本的順序
  function byDate(items) {
    var key = function (i) { var d = ymd(list()[i]); return d[0] ? d[0] * 10000 + d[1] * 100 + d[2] : 99999999; };
    return items.map(function (i, n) { return { i: i, n: n, k: key(i) }; }).sort(function (a, b) { return a.k - b.k || a.n - b.n; }).map(function (x) { return x.i; });
  }
  // 相簿 id → { title, items: [照片編號] }
  function albumOf(id) { var r = albumOf0(id); if (r) r.items = byDate(r.items); return r; }
  function albumOf0(id) {
    var t = T(), all = list().map(function (_, i) { return i; });
    if (id === 'all') return { title: t.recents, items: all.filter(visible) };
    if (id === 'fav') return { title: t.favorites, items: all.filter(function (i) { return visible(i) && isFav(i); }) };
    if (id === 'videos') return { title: t.videos, items: all.filter(function (i) { return visible(i) && isVideo(list()[i]); }) };
    if (id === 'hidden') return { title: t.hidden, items: all.filter(function (i) { return unlocked(i) && list()[i].hidden && !isDeleted(i) && !isGone(i); }) };
    if (id === 'deleted') return { title: t.deleted, items: all.filter(function (i) { return unlocked(i) && isDeleted(i); }) };
    // SORT 才有：還沒放進相簿的照片（遊戲裡沒有這個相簿）
    if (id === 'unsorted' && S().unsortedAlbum) {
      var ids = {}; (P().albums || []).forEach(function (a) { ids[String(a.id)] = a; });
      return { title: S().unsortedAlbum(), items: all.filter(function (i) { var p = list()[i]; return visible(i) && !(p.album && ids[String(p.album)]) && !(P().albums || []).some(function (a) { return (a.photos || []).indexOf(i) >= 0; }); }) };
    }
    var ua = userAlbum(id);
    if (ua) return { title: ua.name, user: true, items: (ua.items || []).filter(function (i) { return list()[i] && visible(i); }) };   // 刪除、隱藏的照片不顯示
    var a = (P().albums || []).filter(function (x) { return String(x.id) === String(id); })[0];
    if (!a) return null;
    // 照片寫 album: "相簿id"（SORT 用這個）或相簿寫 photos: [照片編號]（舊寫法）
    return { title: a.name, items: all.filter(function (i) { return visible(i) && (String(list()[i].album) === String(a.id) || (a.photos || []).indexOf(i) >= 0); }) };
  }

  function thumb(i, ctx, extra) {
    var p = list()[i], v = isVideo(p);
    return '<a class="pt-cell' + (E() && p._sort ? E().cls(p) : '') + '" href="#/photos/view/' + ctx + '/' + i + '">' +
      cellMedia(p) +
      (v ? '<span class="pt-dur">' + esc(p.duration || '') + '</span>' : '') +
      (isFav(i) && ctx !== 'deleted' ? '<span class="pt-fav">' + ICON.heartFill + '</span>' : '') +
      (extra || '') + (E() && p._sort ? E().badge(p) : '') +
    '</a>';
  }
  function countLine(items) {
    var t = T(), v = items.filter(function (i) { return isVideo(list()[i]); }).length, ph = items.length - v;
    if (!items.length) return t.empty;
    return [ph ? ph + ' ' + t.photosUnit : '', v ? v + ' ' + t.videosUnit : ''].filter(Boolean).join('、');
  }
  function dateText(p) { var d = ymd(p); return d[0] ? d[0] + '年' + d[1] + '月' + d[2] + '日' : ''; }

  function tabbar(on) {
    var t = T();
    return '<nav class="pt-tabs">' +
      '<a href="#/photos/library"' + (on === 'lib' ? ' class="on"' : '') + '>' + ICON.tabLibrary + '<span>' + esc(t.libraryTitle) + '</span></a>' +
      '<a href="#/photos/albums"' + (on === 'albums' ? ' class="on"' : '') + '>' + ICON.tabAlbums + '<span>' + esc(t.albumsTitle) + '</span></a>' +
    '</nav>';
  }

  /* ---- 圖庫 ---- */
  var libMode = 'all';      // years / months / all
  var jumpTo = null;        // 從年／月點進來時要捲到的位置（"2026" 或 "2026-1"）
  function renderLibrary() {
    var t = T(), items = albumOf('all').items, body = '';
    if (libMode === 'all') {
      body = items.length
        ? '<div class="pt-grid">' + items.map(function (i) {
            var d = ymd(list()[i]);
            return thumb(i, 'all').replace('<a ', '<a data-ym="' + d[0] + '-' + d[1] + '" data-y="' + d[0] + '" ');
          }).join('') + '</div>' +
          '<div class="pt-count">' + esc(countLine(items)) + '</div>'
        : '<div class="pt-empty">' + esc(t.empty) + '</div>';
    } else {
      // 年／月：每組一張大卡片（用那組最後一張當封面）
      var groups = [], idx = {};
      items.forEach(function (i) {
        var d = ymd(list()[i]), k = libMode === 'years' ? String(d[0]) : d[0] + '-' + d[1];
        if (!(k in idx)) { idx[k] = groups.length; groups.push({ k: k, d: d, items: [] }); }
        groups[idx[k]].items.push(i);
      });
      body = '<div class="pt-cards">' + groups.map(function (g) {
        var cover = list()[g.items[g.items.length - 1]];
        var src = isVideo(cover) ? poster(cover) : cover.image;
        return '<button type="button" class="pt-card" data-jump="' + g.k + '">' +
          '<img src="' + esc(src) + '" alt="">' +
          '<span class="pt-card-t"><b>' + (libMode === 'years' ? g.d[0] + '年' : g.d[1] + '月') + '</b>' +
            (libMode === 'months' ? '<small>' + g.d[0] + '年</small>' : '') + '</span>' +
        '</button>';
      }).join('') + '</div>';
    }
    var first = items.length ? dateText(list()[items[0]]) : '', last = items.length ? dateText(list()[items[items.length - 1]]) : '';
    S().$('#photos-overlay').innerHTML = '';
    S().$('#photos-scroll').innerHTML =
      '<div class="pt-libhead">' +
        '<div><h1>' + esc(t.libraryTitle) + '</h1><small>' + esc(first === last ? first : first + ' – ' + last) + '</small></div>' +
      '</div>' + body +
      '<div class="pt-seg">' + ['years', 'months', 'all'].map(function (m) {
        return '<button type="button" data-mode="' + m + '"' + (m === libMode ? ' class="on"' : '') + '>' + esc(t[m === 'all' ? 'allPhotos' : m]) + '</button>';
      }).join('') + '</div>' +
      tabbar('lib');
    var sc = S().$('#photos-scroll');
    if (libMode === 'all') {
      var target = jumpTo && sc.querySelector(jumpTo.indexOf('-') > 0 ? '[data-ym="' + jumpTo + '"]' : '[data-y="' + jumpTo + '"]');
      // 和 iPhone 一樣：一打開就在最新的照片（最下面）
      requestAnimationFrame(function () { sc.scrollTop = target ? target.offsetTop - 100 : sc.scrollHeight; });
    } else {
      // 從「年」點進「月」：捲到那一年的第一個月
      var card = jumpTo && sc.querySelector('[data-jump^="' + jumpTo + '-"]');
      requestAnimationFrame(function () { sc.scrollTop = card ? card.offsetTop - 100 : sc.scrollHeight; });
    }
    jumpTo = null;
  }

  /* ---- 相簿列表 ---- */
  function renderAlbums() {
    var t = T();
    // 自己建的相簿：裡面有看得到的照片才顯示（SORT 預覽時空的也顯示，才能放照片進去）
    var mine = [{ id: 'all' }, { id: 'fav' }].concat(S().unsortedAlbum ? [{ id: 'unsorted' }] : [], (P().albums || []).filter(function (a) { return (S().showEmptyAlbums && S().showEmptyAlbums()) || albumOf(a.id).items.length; }).map(function (a) { return { id: a.id }; }))
      .concat(userAlbums().map(function (a) { return { id: a.id }; }));   // 玩家建的：排在後面，空的也顯示
    function card(id) {
      var a = albumOf(id), c = a.items[a.items.length - 1], cp = c != null ? list()[c] : null;
      var src = cp ? (isVideo(cp) ? poster(cp) : cp.image) : '';
      return '<a class="pt-acard" href="#/photos/album/' + encodeURIComponent(id) + '">' +
        '<span class="pt-acover">' + (src ? '<img src="' + esc(src) + '" alt="">' : '') + '</span>' +
        '<b>' + esc(a.title) + '</b><small>' + a.items.length + '</small></a>';
    }
    function row(id, icon, locked) {
      var a = albumOf(id);
      return '<a class="pt-row" href="#/photos/album/' + id + '">' +
        '<span class="pt-row-ico">' + icon + '</span><span class="pt-row-l">' + esc(a.title) + '</span>' +
        '<span class="pt-row-r">' + (locked ? ICON.lock : a.items.length) + ICON.chevron + '</span></a>';
    }
    S().$('#photos-overlay').innerHTML = '';
    S().$('#photos-scroll').innerHTML =
      '<div class="pt-libhead"><div><h1>' + esc(t.albumsTitle) + '</h1></div></div>' +
      '<div class="pt-sec-t pt-sec-add">' + esc(t.myAlbums) + '<button type="button" class="pt-ua-plus" data-ua-new aria-label="' + esc(t.newAlbum) + '">＋</button></div>' +
      '<div class="pt-acards">' + mine.map(function (x) { return card(x.id); }).join('') + '</div>' +
      '<div class="pt-sec-t">' + esc(t.mediaTypes) + '</div>' +
      '<div class="pt-rows">' + row('videos', ICON.video) + '</div>' +
      '<div class="pt-sec-t">' + esc(t.utilities) + '</div>' +
      '<div class="pt-rows">' + row('hidden', ICON.eye, !!P().hiddenPasscode) + row('deleted', ICON.trash, false) + '</div>' +
      tabbar('albums');
  }

  /* ---- 單一相簿 ---- */
  var hiddenOpen = false;   // 這次打開 App 期間解鎖過「已隱藏」（離開相簿 App 就重新上鎖）
  function renderAlbum(id) {
    var t = T(), a = albumOf(id);
    if (!a) { S().replaceHash('#/photos/albums'); return; }
    if (id === 'hidden' && P().hiddenPasscode && !hiddenOpen) { renderHiddenLock(); return; }
    var del = id === 'deleted', st = state(), now = Date.now();
    S().$('#photos-overlay').innerHTML = '';
    S().$('#photos-scroll').innerHTML =
      '<div class="pt-nav"><a href="#/photos/albums" data-pback>' + ICON.back + '<span>' + esc(t.albumsTitle) + '</span></a>' +
        (a.user ? '<button type="button" class="pt-ua-more" data-ua-menu="' + esc(id) + '" aria-label="⋯">⋯</button>' : '') + '</div>' +
      '<div class="pt-libhead pt-libhead-s"><div><h1>' + esc(a.title) + '</h1><small>' + esc(countLine(a.items)) + '</small></div></div>' +
      (del ? '<div class="pt-note">' + esc(t.deletedNote) + '</div>' : '') +
      (a.items.length
        ? '<div class="pt-grid">' + a.items.map(function (i) {
            var left = del ? (st.deleted[i] ? Math.max(1, 30 - Math.floor((now - st.deleted[i]) / 864e5)) : (list()[i].deletedDays || 12)) : 0;
            return thumb(i, encodeURIComponent(id), del ? '<span class="pt-days">' + esc(t.daysLeft.replace('{n}', left)) + '</span>' : '');
          }).join('') + '</div>'
        : '<div class="pt-empty">' + esc(t.empty) + '</div>');
  }

  // 「已隱藏」的密碼畫面（data.js 的 photos.hiddenPasscode；留空 = 不鎖；wrongHint = 輸錯 wrongHintAfter 次後的提示）
  var typed = '';
  // 輸錯幾次（data.js 的 photos.wrongHintAfter，預設 5）之後，提示改成 photos.wrongHint（記在 riiiize-photos 的 wrong）
  function lockHint() {
    var p = P(), n = p.wrongHintAfter || 5;
    return p.wrongHint && (state().wrong || 0) >= n ? p.wrongHint : T().hiddenHint;
  }
  function renderHiddenLock() {
    var t = T(), keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
    typed = '';
    S().$('#photos-scroll').innerHTML =
      '<div class="pt-nav"><a href="#/photos/albums" data-pback>' + ICON.back + '<span>' + esc(t.albumsTitle) + '</span></a></div>' +
      '<div class="kk-lock pt-lock">' +
        '<div class="pt-lock-ico">' + ICON.lock + '</div>' +
        '<div class="kk-lock-title">' + esc(t.hiddenLocked) + '</div>' +
        '<div class="kk-lock-hint" id="pt-lock-hint">' + esc(lockHint()) + '</div>' +
        '<div class="kk-lock-dots" id="pt-lock-dots">' + String(P().hiddenPasscode).split('').map(function () { return '<i></i>'; }).join('') + '</div>' +
        '<div class="kk-lock-keys">' + keys.map(function (k) {
          if (!k) return '<span></span>';
          return k === 'del'
            ? '<button type="button" class="kk-lock-del" data-ppin="del">' + ICON.del + '</button>'
            : '<button type="button" class="kk-lock-key" data-ppin="' + k + '">' + k + '</button>';
        }).join('') + '</div>' +
      '</div>';
  }
  function pressPin(k) {
    var code = String(P().hiddenPasscode), dots = S().$('#pt-lock-dots');
    if (!dots) return;
    if (k === 'del') typed = typed.slice(0, -1); else if (typed.length < code.length) typed += k;
    dots.querySelectorAll('i').forEach(function (d, i) { d.classList.toggle('on', i < typed.length); });
    if (typed.length < code.length) return;
    if (typed === code && !P().hiddenAlwaysWrong) {   // hiddenAlwaysWrong：目前不管輸入什麼都算錯（之後再開放）
      hiddenOpen = true;
      S().setFlag('photos_hidden_unlocked');
      setTimeout(function () { renderAlbum('hidden'); }, 150);
    } else {
      var st = state(); st.wrong = (st.wrong || 0) + 1; save(st);
      setTimeout(function () {
        var h = S().$('#pt-lock-hint'); if (h) h.textContent = lockHint();
        dots.classList.add('shake');
        setTimeout(function () { typed = ''; dots.classList.remove('shake'); dots.querySelectorAll('i').forEach(function (d) { d.classList.remove('on'); }); }, 400);
      }, 120);
    }
  }

  /* ---- 存圖：手機（支援分享檔案）→ 跳出分享選單（可以「儲存影像」）；其他 → 直接下載 ---- */
  function savePhoto() {
    if (!view) return;
    var p = list()[view.items[view.pos]];
    if (!p || !p.image) return;
    var name = p.image.split('/').pop().split('?')[0];
    function download() { var a = DOC().createElement('a'); a.href = p.image; a.download = name; DOC().body.appendChild(a); a.click(); a.remove(); }
    if (!window.fetch || !navigator.canShare || !window.File) { download(); return; }
    fetch(p.image).then(function (r) { return r.blob(); }).then(function (b) {
      var f = new File([b], name, { type: b.type || 'image/jpeg' });
      if (navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(function () {});
      else download();
    }).catch(download);
  }

  /* ---- 分享：遊戲有提供聊天室（host.shareTargets／shareTo）→ 先選要傳給誰（最下面也能存圖）；沒有 → 直接存圖 ---- */
  function shareSheet() {
    if (!view) return;
    var t = T(), targets = S().shareTargets() || [];
    ensureCss();
    sheet('<div class="pt-act pt-ualist"><p>' + esc(t.shareTo) + '</p>' +
      targets.map(function (x) {
        return '<button type="button" data-share-to="' + esc(x.id) + '"><i>' + (x.avatar ? '<img src="' + esc(x.avatar) + '" alt="">' : '') + '</i><span>' + esc(x.name) + '</span></button>';
      }).join('') +
      '<button type="button" data-share-save><i></i><span>' + esc(t.saveImage) + '</span></button></div>' +
      '<button type="button" class="pt-act-cancel" data-sheet-close>' + esc(t.cancel) + '</button>');
  }

  /* ---- 看照片 ---- */
  var view = null;   // { ctx, items, pos }
  function renderViewer(ctx, idx) {
    var t = T(), a = albumOf(ctx);
    if (!a) { S().replaceHash('#/photos'); return; }
    if (ctx === 'hidden' && P().hiddenPasscode && !hiddenOpen) { S().replaceHash('#/photos/album/hidden'); return; }
    var pos = a.items.indexOf(idx);
    if (pos < 0) { S().replaceHash(ctx === 'all' ? '#/photos/library' : '#/photos/album/' + encodeURIComponent(ctx)); return; }
    // 背後保留原本的頁面
    if (ctx === 'all') renderLibrary(); else renderAlbum(ctx);
    view = { ctx: ctx, items: a.items, pos: pos };
    var del = ctx === 'deleted';
    S().$('#photos-overlay').innerHTML =
      '<div class="pt-viewer" id="pt-viewer">' +
        '<div class="pt-vtop">' +
          '<a href="#/photos" data-pback>' + ICON.back + '</a>' +
          '<div class="pt-vtitle"><b id="pt-vdate"></b><small id="pt-vtime"></small></div>' +
          '<span class="pt-vedit"></span>' +   // 編輯鍵拿掉（留空位讓日期置中）
        '</div>' +
        '<div class="pt-strip" id="pt-strip">' + a.items.map(function (i) {
          var p = list()[i];
          return '<div class="pt-slide">' + (isVideo(p)
            ? '<video src="' + esc(p.image) + '"' + (poster(p) ? ' poster="' + esc(poster(p)) + '"' : '') + ' playsinline controls preload="metadata"></video>'
            : '<img src="' + esc(p.image) + '" alt="">') + '</div>';
        }).join('') + '</div>' +
        '<div class="pt-vbar">' + (del
          ? '<button type="button" class="pt-red" data-forever>' + esc(t.deleteForever) + '</button>' +
            '<button type="button" class="pt-blue" data-recover>' + esc(t.recover) + '</button>'
          : '<button type="button" data-save>' + ICON.share + '</button>' +   // 分享鍵 = 存圖
            '<button type="button" data-fav id="pt-favbtn"></button>' +
            '<button type="button" data-info>' + ICON.info + '</button>' +
            '<button type="button" data-ua-add aria-label="' + esc(t.addToAlbum) + '">' + ICON.addAlbum + '</button>' +
            '<button type="button" data-delete>' + ICON.trash + '</button>') +
        '</div>' +
      '</div>';
    var strip = S().$('#pt-strip');
    strip.scrollLeft = pos * strip.clientWidth;
    paintViewer();
    var timer;
    strip.addEventListener('scroll', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!view) return;   // 已經離開照片
        var p = Math.round(strip.scrollLeft / strip.clientWidth);
        if (p !== view.pos && view.items[p] != null) {
          view.pos = p; paintViewer();
          strip.querySelectorAll('video').forEach(function (v) { v.pause(); });
          // 網址跟著換（取代目前這一頁，不會多一筆「上一頁」）
          quietHash('#/photos/view/' + encodeURIComponent(view.ctx) + '/' + view.items[p]);
        }
      }, 80);
    });
  }
  function paintViewer() {
    if (!view) return;
    var p = list()[view.items[view.pos]];
    if (!p) return;   // 畫面重畫的時候，舊的那排照片還在捲（位置對不上）
    if (p.clue) if (STORY() && STORY().clue) STORY().clue(p.clue);   // 覺醒線索（clue）
    if (S().touch) S().touch('photo_' + (p.id || String(p.image || view.items[view.pos]).split('/').pop().replace(/\.\w+$/, '')));   // 條件「看了幾次、停多久」
    S().$('#pt-vdate').textContent = dateText(p);
    S().$('#pt-vtime').textContent = p.time || '';
    var fb = S().$('#pt-favbtn');
    if (fb) { var on = isFav(view.items[view.pos]); fb.innerHTML = on ? ICON.heartFill : ICON.heart; fb.classList.toggle('on', on); }
  }
  function sheet(html) {
    var w = DOC().createElement('div');
    w.className = 'pt-sheet-wrap';
    w.innerHTML = '<div class="pt-sheet-bg" data-sheet-close></div><div class="pt-sheet">' + html + '</div>';
    (S().$('#pt-viewer') || S().$('#photos-overlay')).appendChild(w);
    void w.offsetWidth; w.classList.add('show');
  }
  function closeSheet() { var w = DOC().querySelector('.pt-sheet-wrap'); if (w) w.remove(); }
  // 刪除／復原後：留在檢視畫面看下一張；這個相簿沒照片了就回到相簿
  function afterChange() {
    var a = albumOf(view.ctx), next = a.items[Math.min(view.pos, a.items.length - 1)];
    if (next == null) { S().replaceHash(view.ctx === 'all' ? '#/photos/library' : '#/photos/album/' + encodeURIComponent(view.ctx)); return; }
    route(['view', view.ctx, String(next)]);
    quietHash('#/photos/view/' + encodeURIComponent(view.ctx) + '/' + next);
  }

  /* ---- 玩家自己建的相簿 ---- */
  // 畫面樣式：遊戲的 css/photos.css 沒有這幾個元素，由引擎自己放一次
  function ensureCss() {
    var d = DOC(); if (d.getElementById('pk-photos-ua')) return;
    var st = d.createElement('style'); st.id = 'pk-photos-ua';
    st.textContent = [
      '.pt-sec-add{display:flex;align-items:center;justify-content:space-between}',
      '.pt-ualist{max-height:60vh;overflow-y:auto}',
      '.pt-ua-plus{color:var(--pt-blue,#007aff);font-size:26px;font-weight:400;line-height:1;padding:0 2px;background:none;border:0}',
      '.pt-ua-more{color:var(--pt-blue,#007aff);font-size:24px;line-height:1;padding:4px 6px;background:none;border:0;letter-spacing:1px}',
      '.pt-dlg-wrap{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.3)}',
      '.pt-dlg{width:270px;border-radius:14px;background:rgba(245,245,247,.97);text-align:center;overflow:hidden;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}',
      '.pt-dlg b{display:block;padding:18px 16px 4px;font-size:17px;font-weight:600}',
      '.pt-dlg input{display:block;width:calc(100% - 32px);margin:10px 16px 16px;box-sizing:border-box;padding:7px 8px;border:.5px solid #c8c8cc;border-radius:7px;font-size:15px;background:#fff;color:#000}',
      '.pt-dlg-btns{display:flex;border-top:.5px solid #c8c8cc}',
      '.pt-dlg-btns button{flex:1;height:44px;font-size:17px;color:var(--pt-blue,#007aff);background:none;border:0}',
      '.pt-dlg-btns button+button{border-left:.5px solid #c8c8cc;font-weight:600}',
      '.pt-dlg-btns button:disabled{color:#b0b0b5}',
      '.pt-pick{position:absolute;inset:0;z-index:15;display:flex;flex-direction:column;background:#fff}',
      '.pt-pick-top{flex:none;display:flex;align-items:center;justify-content:space-between;height:44px;margin-top:44px;padding:0 12px;border-bottom:.5px solid #e2e2e6}',
      '.pt-pick-top b{font-size:16px;font-weight:600}',
      '.pt-pick-top button{min-width:56px;font-size:17px;color:var(--pt-blue,#007aff);background:none;border:0}',
      '.pt-pick-top button[data-pick-done]{font-weight:600;text-align:right}',
      '.pt-pick-top button[data-pick-cancel]{text-align:left}',
      '.pt-pick-body{flex:1;overflow-y:auto}',
      '.pt-pick .pt-cell{position:relative;padding:0;border:0;background:#f0f0f2}',
      '.pt-pick .pt-cell.on img,.pt-pick .pt-cell.on video{opacity:.75}',
      '.pt-pick .pt-chk{position:absolute;right:5px;bottom:5px;width:22px;height:22px;border-radius:50%;border:1.5px solid #fff;box-shadow:0 0 2px rgba(0,0,0,.4);box-sizing:border-box}',
      '.pt-pick .pt-cell.on .pt-chk{background:var(--pt-blue,#007aff)}',
      '.pt-pick .pt-cell.on .pt-chk::after{content:"";position:absolute;left:6px;top:2.5px;width:5px;height:10px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}',
      '.pt-ualist button{display:flex;align-items:center;gap:12px;text-align:left;padding:0 16px;font-size:17px;height:56px}',
      '.pt-ualist button i{flex:none;width:36px;height:36px;border-radius:6px;overflow:hidden;background:#e5e5ea;font-style:normal}',
      '.pt-ualist button i img{width:100%;height:100%;object-fit:cover;display:block}',
      '.pt-ualist button span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.pt-ualist button+button{border-top:.5px solid #d8d8dc}',
      '.pt-ualist .pt-ua-newrow{color:var(--pt-blue,#007aff)}'
    ].join('');
    (d.head || d.body).appendChild(st);
  }
  function overlay() { return S().$('#photos-overlay'); }
  function coverOf(items) { var c = items[items.length - 1], cp = c != null ? list()[c] : null; return cp ? (isVideo(cp) ? poster(cp) : cp.image) : ''; }

  // 輸入名稱的視窗（新增、重新命名）：名稱空白不能按「儲存」
  var dlgDone = null;
  function askName(title, value, fn) {
    ensureCss(); closeDlg();
    var t = T(), w = DOC().createElement('div');
    w.className = 'pt-dlg-wrap';
    w.innerHTML = '<div class="pt-dlg"><b>' + esc(title) + '</b>' +
      '<input type="text" id="pt-ua-name" maxlength="40" placeholder="' + esc(t.albumName) + '" value="' + esc(value || '') + '" autocomplete="off">' +
      '<div class="pt-dlg-btns"><button type="button" data-dlg-cancel>' + esc(t.cancel) + '</button><button type="button" data-dlg-save' + (String(value || '').trim() ? '' : ' disabled') + '>' + esc(t.saveBtn) + '</button></div></div>';
    overlay().appendChild(w);
    dlgDone = fn;
    var inp = w.querySelector('input'); setTimeout(function () { inp.focus(); inp.select(); }, 30);
  }
  function closeDlg() { var w = DOC().querySelector('.pt-dlg-wrap'); if (w) w.remove(); dlgDone = null; }
  function dlgSave() {
    var inp = S().$('#pt-ua-name'), name = inp ? inp.value.trim() : '';
    if (!name) return;
    var fn = dlgDone; closeDlg(); if (fn) fn(name);
  }
  function newUserAlbum(name, items) {
    var st = state(), a = { id: 'u' + Date.now().toString(36), name: name, items: byDate(items || []) };
    st.albums.push(a); save(st);
    return a;
  }

  // 選取照片：圖庫的格子（看得到的照片和影片），點一下打勾，「完成」放進相簿
  var pick = null;   // { id, sel: {編號: 1}, after }
  function openPicker(id, after) {
    var ua = userAlbum(id); if (!ua) return;
    ensureCss(); closeSheet();
    pick = { id: id, sel: {}, after: after };
    (ua.items || []).forEach(function (i) { pick.sel[i] = 1; });
    var t = T(), items = albumOf('all').items;
    var w = DOC().createElement('div');
    w.className = 'pt-pick'; w.id = 'pt-pick';
    w.innerHTML = '<div class="pt-pick-top"><button type="button" data-pick-cancel>' + esc(t.cancel) + '</button><b id="pt-pick-n"></b><button type="button" data-pick-done>' + esc(t.done) + '</button></div>' +
      '<div class="pt-pick-body">' + (items.length ? '<div class="pt-grid">' + items.map(function (i) {
        var p = list()[i], v = isVideo(p);
        return '<button type="button" class="pt-cell' + (pick.sel[i] ? ' on' : '') + '" data-pick="' + i + '">' +
          cellMedia(p) + (v ? '<span class="pt-dur">' + esc(p.duration || '') + '</span>' : '') + '<span class="pt-chk"></span></button>';
      }).join('') + '</div>' : '<div class="pt-empty">' + esc(t.empty) + '</div>') + '</div>';
    overlay().appendChild(w);
    paintPick();
    var body = w.querySelector('.pt-pick-body'); requestAnimationFrame(function () { body.scrollTop = body.scrollHeight; });   // 和圖庫一樣從最新的開始
  }
  function paintPick() {
    var n = S().$('#pt-pick-n'); if (!n || !pick) return;
    var vis = albumOf('all').items, c = vis.filter(function (i) { return pick.sel[i]; }).length;
    n.textContent = c ? T().picked.replace('{n}', c) : T().pickTitle;
  }
  function closePicker() { var w = S().$('#pt-pick'); if (w) w.remove(); pick = null; }
  function pickDone() {
    if (!pick) return;
    var p = pick, vis = albumOf('all').items;
    setUserAlbum(p.id, function (a) {
      // 現在看不到的（最近刪除、隱藏）原本在相簿裡的留著，復原後還在
      var keep = (a.items || []).filter(function (i) { return vis.indexOf(i) < 0; });
      a.items = byDate(keep.concat(vis.filter(function (i) { return p.sel[i]; })));
    });
    closePicker();
    if (p.after) p.after();
  }

  // 相簿頁「⋯」：加入照片、重新命名、刪除相簿
  function albumMenu(id) {
    var t = T(); if (!userAlbum(id)) return;
    sheet('<div class="pt-act">' +
      '<button type="button" class="pt-blue" data-ua-act="add" data-id="' + esc(id) + '">' + esc(t.addPhotos) + '</button>' +
      '<button type="button" class="pt-blue" data-ua-act="rename" data-id="' + esc(id) + '">' + esc(t.rename) + '</button>' +
      '<button type="button" class="pt-red" data-ua-act="del" data-id="' + esc(id) + '">' + esc(t.deleteAlbum) + '</button></div>' +
      '<button type="button" class="pt-act-cancel" data-sheet-close>' + esc(t.cancel) + '</button>');
  }
  // 看照片時「加入相簿」：玩家的相簿列表（最上面是「＋ 新增相簿」）
  function addToAlbumSheet(i) {
    var t = T();
    sheet('<div class="pt-act pt-ualist">' +
      '<button type="button" class="pt-ua-newrow" data-ua-pickfor="' + i + '" data-id=""><i></i><span>＋ ' + esc(t.newAlbum) + '</span></button>' +
      userAlbums().map(function (a) {
        var src = coverOf(albumOf(a.id).items);
        return '<button type="button" data-ua-pickfor="' + i + '" data-id="' + esc(a.id) + '"><i>' + (src ? '<img src="' + esc(src) + '" alt="">' : '') + '</i><span>' + esc(a.name) + '</span></button>';
      }).join('') + '</div>' +
      '<button type="button" class="pt-act-cancel" data-sheet-close>' + esc(t.cancel) + '</button>');
  }
  function addOne(id, i) {
    var t = T(), already = false;
    setUserAlbum(id, function (a) { a.items = a.items || []; if (a.items.indexOf(i) >= 0) already = true; else a.items = byDate(a.items.concat([i])); });
    closeSheet();
    S().toast(already ? t.alreadyIn : t.addedToAlbum);
  }
  function rerender() { var h = HASH(); route(h.replace(/^#\/photos\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)); }

  // 換網址但不重畫畫面（檢視照片時滑動換張、刪除後換下一張）
  var skipRoute = false;
  function quietHash(h) {
    if (HASH() === h) return;
    skipRoute = true;
    S().replaceHash(h);
  }
  // 停在原來的地方：同一頁重畫 → 捲動位置不變；從照片回到圖庫／相簿 → 捲到剛剛看的那張
  var lastRoute = null;
  function route(parts) {
    if (skipRoute) { skipRoute = false; return; }
    var sc = S().$('#photos-scroll'), key = parts.join('/');
    var keep = key === lastRoute && parts[0] !== 'view' ? sc.scrollTop : null;
    var was = view && lastRoute && lastRoute.indexOf('view/') === 0 ? { ctx: view.ctx, i: view.items[view.pos] } : null;
    lastRoute = key;
    view = null; pick = null;
    S().setDarkStatus(false);
    sc.scrollTop = 0;
    if (!parts[0] || parts[0] === 'albums') renderAlbums();   // 打開相簿 App 預設 = 相簿列表
    else if (parts[0] === 'album') renderAlbum(parts[1]);
    else if (parts[0] === 'view') { renderViewer(parts[1], +parts[2]); return; }
    else renderLibrary();   // #/photos/library
    requestAnimationFrame(function () {
      if (keep != null) { sc.scrollTop = keep; return; }
      if (!was || was.i == null) return;
      var cell = sc.querySelector('[href="#/photos/view/' + was.ctx + '/' + was.i + '"]');
      if (cell) sc.scrollTop = Math.max(0, cell.offsetTop - (sc.clientHeight - cell.offsetHeight) / 2);
    });
  }
  // 離開相簿 App →「已隱藏」重新上鎖
  host.onHash(function () { if (HASH().indexOf('#/photos') !== 0) hiddenOpen = false; });

  var API = { current: function () { return view ? { i: view.items[view.pos], p: list()[view.items[view.pos]], ctx: view.ctx } : null; },
    // 「最近項目」裡看得到的照片／影片（新的在前）：KakaoTalk 聊天室的「傳照片」用
    library: function () { var a = albumOf('all'); return a ? a.items.map(function (i) { return list()[i]; }).filter(Boolean) : []; } };

  DOC().addEventListener('click', function (e) {
    var app = DOC().getElementById('app-photos');
    if (!app || !app.contains(e.target)) return;
    var el;
    if ((el = e.target.closest('[data-pback]'))) { e.preventDefault(); S().goBack(el.getAttribute('href')); return; }
    if ((el = e.target.closest('[data-mode]'))) { libMode = el.dataset.mode; renderLibrary(); return; }
    if ((el = e.target.closest('[data-jump]'))) { jumpTo = el.dataset.jump; libMode = libMode === 'years' ? 'months' : 'all'; renderLibrary(); return; }
    if ((el = e.target.closest('[data-ppin]'))) { pressPin(el.dataset.ppin); return; }
    if (e.target.closest('[data-sheet-close]')) { closeSheet(); return; }
    // 玩家自己建的相簿
    if (e.target.closest('[data-dlg-cancel]')) { closeDlg(); return; }
    if (e.target.closest('[data-dlg-save]')) { dlgSave(); return; }
    if ((el = e.target.closest('[data-pick]')) && pick) { var pi = +el.dataset.pick; if (pick.sel[pi]) delete pick.sel[pi]; else pick.sel[pi] = 1; el.classList.toggle('on', !!pick.sel[pi]); paintPick(); return; }
    if (e.target.closest('[data-pick-done]')) { pickDone(); return; }
    if (e.target.closest('[data-pick-cancel]')) { var pa = pick && pick.after; closePicker(); if (pa) pa(); return; }
    if (e.target.closest('[data-ua-new]')) {
      askName(T().newAlbum, '', function (name) {
        var a = newUserAlbum(name, []);
        openPicker(a.id, function () { S().replaceHash('#/photos/album/' + encodeURIComponent(a.id)); });
      });
      return;
    }
    if ((el = e.target.closest('[data-ua-menu]'))) { albumMenu(el.dataset.uaMenu); return; }
    if ((el = e.target.closest('[data-ua-act]'))) {
      var uid = el.dataset.id, ua = userAlbum(uid), ut = T(); closeSheet();
      if (!ua) return;
      if (el.dataset.uaAct === 'add') openPicker(uid, rerender);
      else if (el.dataset.uaAct === 'rename') askName(ut.rename, ua.name, function (name) { setUserAlbum(uid, function (a) { a.name = name; }); rerender(); });
      else if (el.dataset.uaAct === 'del') {
        sheet('<div class="pt-act"><p>' + esc(ut.deleteAlbumNote.replace('{name}', ua.name)) + '</p>' +
          '<button type="button" class="pt-red" data-ua-delok="' + esc(uid) + '">' + esc(ut.deleteAlbum) + '</button></div>' +
          '<button type="button" class="pt-act-cancel" data-sheet-close>' + esc(ut.cancel) + '</button>');
      }
      return;
    }
    if ((el = e.target.closest('[data-ua-delok]'))) {
      var did = el.dataset.uaDelok, st0 = state();
      st0.albums = st0.albums.filter(function (a) { return a.id !== did; }); save(st0);
      closeSheet(); S().replaceHash('#/photos/albums'); return;
    }
    if ((el = e.target.closest('[data-ua-pickfor]'))) {
      var ii = +el.dataset.uaPickfor;
      if (el.dataset.id) { addOne(el.dataset.id, ii); return; }
      closeSheet();
      askName(T().newAlbum, '', function (name) { newUserAlbum(name, [ii]); S().toast(T().addedToAlbum); });
      return;
    }
    if (view && (el = e.target.closest('[data-share-to]'))) {
      closeSheet();
      if (S().shareTo(el.dataset.shareTo, list()[view.items[view.pos]]) !== false) S().toast(T().shared);
      return;
    }
    if (view && e.target.closest('[data-share-save]')) { closeSheet(); savePhoto(); return; }
    if (view && e.target.closest('[data-ua-add]')) { ensureCss(); addToAlbumSheet(view.items[view.pos]); return; }
    if (view) {
      var i = view.items[view.pos], st = state(), t = T();
      // SORT：收藏、資訊、刪除交給 SORT（SORT 的照片 = 修改；遊戲原本的照片 = 只能看）
      var act = E() && e.target.closest('[data-fav], [data-info], [data-delete], [data-recover], [data-forever], .pt-vtitle');
      if (act && E().photoAction(act.className === 'pt-vtitle' || act.classList.contains('pt-vtitle') ? 'title' : Object.keys(act.dataset)[0], list()[i], i) !== false) return;
      if (e.target.closest('[data-fav]')) { st.fav[i] = isFav(i) ? 0 : 1; save(st); paintViewer(); return; }
      if (e.target.closest('[data-info]')) {
        var p = list()[i];
        sheet('<div class="pt-info">' +
          '<div class="pt-info-cap">' + (p.caption ? esc(p.caption) : '<span>' + esc(t.caption) + '</span>') + '</div>' +
          '<div class="pt-info-row"><b>' + esc(dateText(p)) + '</b><span>' + esc(p.time || '') + '</span></div>' +
          (p.device ? '<div class="pt-info-row"><span>' + esc(p.device) + '</span></div>' : '') +
        '</div>');
        return;
      }
      if (e.target.closest('[data-delete]')) {
        sheet('<div class="pt-act"><p>' + esc(t.deleteNote) + '</p>' +
          '<button type="button" class="pt-red" data-confirm-delete>' + esc(t.deleteConfirm) + '</button></div>' +
          '<button type="button" class="pt-act-cancel" data-sheet-close>' + esc(t.cancel) + '</button>');
        return;
      }
      if (e.target.closest('[data-confirm-delete]')) { st.deleted[i] = Date.now(); save(st); closeSheet(); afterChange(); return; }
      if (e.target.closest('[data-recover]')) { if (list()[i].deleted) st.deleted[i] = 0; else delete st.deleted[i]; save(st); afterChange(); return; }
      if (e.target.closest('[data-forever]')) {
        sheet('<div class="pt-act"><p>' + esc(t.deleteNote.split('，')[0]) + '</p>' +
          '<button type="button" class="pt-red" data-confirm-forever>' + esc(t.deleteForever) + '</button></div>' +
          '<button type="button" class="pt-act-cancel" data-sheet-close>' + esc(t.cancel) + '</button>');
        return;
      }
      if (e.target.closest('[data-confirm-forever]')) { st.gone[i] = 1; save(st); closeSheet(); afterChange(); return; }
      // 點照片：隱藏／顯示上下工具列（黑底全螢幕）
      if (e.target.closest('.pt-slide') && !e.target.closest('video')) {
        var v = S().$('#pt-viewer');
        v.classList.toggle('bare');
        S().setDarkStatus(v.classList.contains('bare'));
        return;
      }
    }
    if (e.target.closest('[data-na]')) S().toast();
    if (e.target.closest('[data-save]')) { if (S().shareTargets && S().shareTo) shareSheet(); else savePhoto(); }
  });

  DOC().addEventListener('input', function (e) {
    if (e.target && e.target.id === 'pt-ua-name') { var b = DOC().querySelector('[data-dlg-save]'); if (b) b.disabled = !e.target.value.trim(); }
  });
  DOC().addEventListener('keydown', function (e) {
    if (e.target && e.target.id === 'pt-ua-name') { if (e.key === 'Enter') { e.preventDefault(); dlgSave(); } else if (e.key === 'Escape') closeDlg(); }
  });

  return { route: route, api: API };
  };
})(window);
