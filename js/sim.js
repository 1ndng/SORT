/* =========================================================
 * SORT 手機模擬器：畫面和遊戲一模一樣（iframe 裡載入遊戲自己的 CSS，用遊戲的 HTML 結構畫）
 *   遊戲原本的內容：只能看
 *   SORT 的內容（粉紅色虛線框）：直接點上面的東西修改
 *   上方的工具列：返回、新增、狀態、詳細設定……
 * ========================================================= */
(function () {
  'use strict';
  var A = window.SORT, S = A.S, esc = A.esc, IC = window.SORT_ICONS;
  var frame = document.getElementById('sim'), ctxbar = document.getElementById('ctxbar');
  var doc = null, game = null, frameGame = null;
  var V = { page: 'home', p: {} }, hist = [];
  var ui = { kkFrom: {}, kkTime: {}, kkConv: {}, igCmtAs: '', xRepAs: '' };

  /* ---------------- iframe ---------------- */
  var SIM_CSS = [
    'html,body{overscroll-behavior:none}',
    '.sort-mine{outline:2px dashed rgba(255,90,138,.9)!important;outline-offset:-2px}',
    '.sort-edit{cursor:pointer;outline:1.5px dashed rgba(255,90,138,.55);outline-offset:2px;border-radius:3px}',
    '.sort-edit:active{background:rgba(255,90,138,.08)}',
    '.sort-ph{color:#b4b4bc!important;font-weight:400!important}',
    '.sort-dim{opacity:.42}',
    '.sort-badge{position:absolute;left:4px;top:4px;z-index:5;background:#ff5a8a;color:#fff;font:600 10px/16px -apple-system,sans-serif;padding:0 6px;border-radius:8px;pointer-events:none;white-space:nowrap}',
    '.sort-pill{display:inline-block;vertical-align:middle;margin:0 4px;background:#ff5a8a;color:#fff;font:600 10px/16px -apple-system,sans-serif;padding:0 6px;border-radius:8px;white-space:nowrap}',
    '.sort-pill.gray{background:#9a9aa3}',
    '.sort-inline{display:block;width:100%;box-sizing:border-box;font:inherit;color:inherit;line-height:inherit;border:1.5px solid #ff5a8a;border-radius:8px;padding:6px 8px;background:#fff8fb;resize:none;outline:none;overflow:hidden;min-height:2.2em}',
    '.sort-add{display:flex;align-items:center;justify-content:center;gap:6px;min-height:120px;margin:8px 12px;border:2px dashed rgba(255,90,138,.6);border-radius:14px;color:#ff5a8a;font:600 15px -apple-system,sans-serif;cursor:pointer;background:rgba(255,90,138,.04)}',
    '.sort-empty{padding:40px 20px;text-align:center;color:#8e8e93;font-size:14px;line-height:1.7}',
    '.sort-rel{position:relative}',
    '.kk-date.sort-conv span{background:rgba(255,90,138,.85)!important;color:#fff!important;cursor:pointer}',
    '.sort-noconv{border:1.5px dashed rgba(255,90,138,.7);border-radius:12px;margin:10px 16px;padding:8px;text-align:center;font-size:12px;color:#c03a6b;background:rgba(255,255,255,.7)}'
  ].join('\n');
  // 電腦：左右捲動的區塊可以拖曳（和遊戲的 desktop.js 一樣）
  var DRAG_JS = '(' + function () {
    function sc(el) { for (; el && el !== document.body; el = el.parentElement) { if (el.scrollWidth <= el.clientWidth + 1) continue; var o = getComputedStyle(el).overflowX; if (o === 'auto' || o === 'scroll') return el; } return null; }
    var d = null;
    document.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; var s = sc(e.target); if (s) d = { s: s, x: e.clientX, l: s.scrollLeft, m: false, snap: s.style.scrollSnapType }; }, true);
    document.addEventListener('pointermove', function (e) { if (!d) return; var dx = e.clientX - d.x; if (!d.m && Math.abs(dx) < 5) return; if (!d.m) { d.m = true; d.s.style.scrollSnapType = 'none'; } d.s.scrollLeft = d.l - dx; e.preventDefault(); }, true);
    function end() { if (!d) return; if (d.m) { window.__sortEat = true; setTimeout(function () { window.__sortEat = false; }, 0); d.s.style.scrollSnapType = d.snap; } d = null; }
    document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
    document.addEventListener('dragstart', function (e) { if (e.target.tagName === 'IMG') e.preventDefault(); }, true);
  } + ')();';

  function skeleton() {
    var sec = {
      ig: '<section class="app ig" id="app-ig" data-app="ig"><div class="app-scroll" id="ig-scroll"></div><div id="ig-overlay"></div></section>',
      forum: '<section class="app forum" id="app-forum" data-app="forum"><div class="app-scroll" id="forum-scroll"></div></section>',
      kakao: '<section class="app kakao-app" id="app-kakao" data-app="kakao"><div class="app-scroll" id="kakao-scroll"></div><div class="app-overlay" id="kakao-overlay"></div></section>',
      photos: '<section class="app photos-app" id="app-photos" data-app="photos"><div class="app-scroll" id="photos-scroll"></div><div class="app-overlay" id="photos-overlay"></div></section>',
      x: '<section class="app x-app" id="app-x" data-app="x"><div class="app-scroll" id="x-scroll"></div><div class="app-overlay" id="x-overlay"></div></section>',
      notes: '<section class="app notes-app" id="app-notes" data-app="notes"><div class="app-scroll" id="notes-scroll"></div><div class="app-overlay" id="notes-overlay"></div></section>'
    };
    var d = new Date();
    return '<div class="phone on-home" id="phone">' +
      '<div class="statusbar" id="statusbar"><span class="sb-time">' + d.getHours() + ':' + A.pad(d.getMinutes()) + '</span><span class="sb-icons">' +
        '<svg viewBox="0 0 18 12" width="18" height="12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>' +
        '<svg viewBox="0 0 16 12" width="16" height="12" style="fill:none"><path d="M1.4 4.3a9.4 9.4 0 0 1 13.2 0M3.6 6.6a6.2 6.2 0 0 1 8.8 0M5.8 8.8a3.1 3.1 0 0 1 4.4 0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="7" y="10" width="2" height="2" rx=".4" fill="currentColor"/></svg>' +
        '<span class="sb-battery"><span></span></span></span></div>' +
      '<div class="screens"><section class="home" id="home"></section>' + A.GAMES[game].apps.map(function (a) { return sec[a]; }).join('') + '</div>' +
      '<div class="home-gesture" id="home-gesture" data-s="home"><div class="home-indicator"></div></div>' +
      '</div>';
  }
  function setupFrame() {
    frameGame = game;
    var G = A.GAMES[game], base = A.pagesOf(game), v = new Date().toISOString().slice(0, 10);
    doc = null;
    frame.onload = function () {
      doc = frame.contentDocument;
      doc.addEventListener('click', onClick, true);
      doc.addEventListener('submit', onSubmit, true);
      render();
    };
    frame.srcdoc = '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">' +
      '<base href="' + esc(base) + '">' +
      G.css.map(function (c) { return '<link rel="stylesheet" href="' + c + '?d=' + v + '">'; }).join('') +
      '<style>' + SIM_CSS + '</style></head><body>' + skeleton() + '<script>' + DRAG_JS + '<\/script></body></html>';
  }

  /* ---------------- 共用 ---------------- */
  function D() { return S.g[game].base || {}; }
  function $(s) { return doc ? doc.querySelector(s) : null; }
  function $$(s) { return doc ? Array.prototype.slice.call(doc.querySelectorAll(s)) : []; }
  function url(p) { return A.imgUrl(game, p); }
  function multiline(s) { return esc(s || '').replace(/\n/g, '<br>'); }
  function items(app) { return A.working(game).filter(function (x) { return x.app === app; }); }
  function item(id) { return A.getItem(game, id); }
  function badge(it, abs) {
    if (!it) return '';
    var lab = { private: '私密', trash: '垃圾桶', draft: '草稿' }[it.status];
    var dirty = A.isDirty(game, it.id);
    if (!lab && !dirty) return '';
    var t = lab ? lab + (dirty ? '・未送出' : '') : '未送出';
    return abs ? '<span class="sort-badge">' + esc(t) + '</span>' : '<span class="sort-pill">' + esc(t) + '</span>';
  }
  // 修改一筆：fn(item) 改完 → 整理 → 存草稿
  function edit(id, fn, quiet) {
    var it = item(id);
    if (!it) return;
    it = A.clone(it);
    fn(it);
    A.updateItem(game, A.finalize(it, game), quiet);
  }
  function newItem(app, fields) {
    var it = Object.assign({ id: A.uid(), app: app, status: 'public', images: [], comments: [], messages: [], text: '' }, fields || {});
    A.updateItem(game, A.finalize(it, game));
    return it.id;
  }
  function readOnly() { A.toast('這是遊戲原本的內容，SORT 只能看、不能改'); }
  function go(page, p, replace) {
    if (!replace) hist.push({ page: V.page, p: V.p });
    V = { page: page, p: p || {} };
    render(true);
  }
  function back() {
    var h = hist.pop();
    V = h || { page: 'home', p: {} };
    render(true);
  }
  function home() { hist = []; V = { page: 'home', p: {} }; render(true); }
  function appOf(page) { return page === 'home' ? null : page.split('-')[0]; }
  function openSection(app) {
    var ph = $('#phone');
    $$('.app').forEach(function (s) { s.classList.toggle('open', s.dataset.app === app); });
    ph.classList.toggle('on-home', !app);
    if (app) ph.setAttribute('data-open', app); else ph.removeAttribute('data-open');
    ph.classList.toggle('dark-status', V.page === 'photos-view');
  }
  function statusMenu(id) {
    var it = item(id);
    return A.menu('遊戲裡的狀態', A.STATUS[it.app].map(function (s) { return { label: s[1], hint: s[2], value: s[0], on: it.status === s[0] }; }))
      .then(function (v) { if (v) edit(id, function (x) { x.status = v; }); });
  }
  function pickAccount(title, list, cur) {
    return A.menu(title, list.map(function (a) { return { label: a.id + (a.name && a.name !== a.id ? '（' + a.name + '）' : ''), value: a.id, on: a.id === cur }; }));
  }

  /* ---------------- 上方工具列 ---------------- */
  function setCtx(title, actions) {
    var b = '';
    if (V.page !== 'home') b += '<button class="cx-btn" data-cx="back">‹</button><button class="cx-btn" data-cx="home">⌂</button>';
    b += '<span class="cx-title">' + esc(title || '') + '</span>';
    ctxActions = actions || [];
    b += ctxActions.map(function (a, i) { return '<button class="cx-act' + (a.primary ? ' primary' : '') + '" data-cxi="' + i + '">' + esc(a.label) + '</button>'; }).join('');
    ctxbar.innerHTML = b;
    ctxbar.scrollLeft = 0;
  }
  var ctxActions = [];
  ctxbar.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cx === 'back') back();
    else if (b.dataset.cx === 'home') home();
    else if (b.dataset.cxi) { var a = ctxActions[+b.dataset.cxi]; if (a) a.fn(); }
  });
  function itemActions(id) {
    var it = item(id);
    if (!it) return [];
    return [
      { label: '狀態：' + (A.STATUS_LABEL[it.status] || it.status) + ' ▾', fn: function () { statusMenu(id); } },
      { label: '詳細設定', fn: function () { A.openEditor(id, game); } },
      { label: '🗑', fn: function () { A.confirmPop('刪除這一筆？（只是不想放進遊戲的話，改成「垃圾桶」就好）', '刪除', true).then(function (ok) { if (ok) { A.removeItem(game, id); back(); } }); } }
    ];
  }

  /* ---------------- 畫面 ---------------- */
  var lastKey = '';
  function render(fresh) {
    if (S.mode !== 'sim') return;
    if (S.game !== game) { game = S.game; hist = []; V = { page: 'home', p: {} }; }
    if (frameGame !== game) { setupFrame(); setCtx('讀取中…'); return; }
    if (!doc) return;
    var note = document.getElementById('sim-note'), banner = A.statusBanner();
    note.hidden = !banner; note.innerHTML = banner;
    var app = appOf(V.page);
    // 重畫時保持捲動位置
    var scrollEl = app ? $('#' + app + '-scroll') : null, keep = !fresh && scrollEl ? scrollEl.scrollTop : 0;
    var kkBox = $('#kk-msgs'), kkKeep = !fresh && kkBox ? kkBox.scrollTop : null;
    if (!S.g[game].base && S.g[game].baseState !== 'error') {
      openSection(null); $('#home').innerHTML = '<div class="sort-empty" style="color:#fff">讀取遊戲內容中…</div>';
      setCtx('讀取中…'); return;
    }
    try { (PAGES[V.page] || PAGES.home)(V.p); }
    catch (e) { console.error(e); V = { page: 'home', p: {} }; hist = []; PAGES.home({}); }
    openSection(appOf(V.page));
    scrollEl = appOf(V.page) ? $('#' + appOf(V.page) + '-scroll') : null;
    if (scrollEl && !fresh) scrollEl.scrollTop = keep;
    else if (scrollEl && fresh && !V.p.keepScroll) scrollEl.scrollTop = 0;
    kkBox = $('#kk-msgs');
    if (kkBox) {
      var toBottom = kkKeep == null || ui.kkBottom;
      kkBox.scrollTop = toBottom ? kkBox.scrollHeight : kkKeep;
      // 照片載入後聊天室會變高：還在最下面的話，繼續停在最新的訊息
      if (toBottom) Array.prototype.forEach.call(kkBox.querySelectorAll('img'), function (img) {
        if (!img.complete) img.addEventListener('load', function () { kkBox.scrollTop = kkBox.scrollHeight; });
      });
    }
    ui.kkBottom = false;
  }
  var PAGES = {};

  /* ---- 主畫面 ---- */
  PAGES.home = function () {
    var h = D().home || {}, el = $('#home'), apps = A.GAMES[game].apps;
    var icons = (h.icons || h.apps || []);
    if (game === 'riiiize') {
      el.style.backgroundImage = 'linear-gradient(rgba(0,0,0,.28), rgba(0,0,0,0) 30%), url("' + url(h.wallpaper || 'images/wallpaper.jpg') + '")';
      el.innerHTML = '<div class="home-grid" style="top:84px">' + icons.map(function (a) {
        return '<a class="app-icon" href="#" data-s="open" data-app="' + esc(a.id) + '"><img src="' + esc(url(a.icon)) + '" alt=""' + (apps.indexOf(a.id) < 0 ? ' style="opacity:.45"' : '') + '><span>' + esc(a.label) + '</span></a>';
      }).join('') + '</div>';
    } else {
      el.style.backgroundImage = 'url("' + url(h.wallpaper || '') + '")';
      var memo = h.memo || {};
      el.innerHTML = (h.memo ? '<div class="home-widget"><label class="memo-widget"><span class="memo-head">' + esc(memo.label || '備忘錄') + '</span><textarea disabled placeholder="' + esc(memo.placeholder || '') + '"></textarea></label><span class="home-widget-name">' + esc(memo.label || '備忘錄') + '</span></div>' : '') +
        (h.clock ? '<div class="home-widget home-widget-r"><div class="clock-widget"><div class="clock-tiles"><b>' + A.pad(new Date().getHours()) + '</b><b>' + A.pad(new Date().getMinutes()) + '</b></div><span>' + esc(h.clock.date || '') + '</span></div><span class="home-widget-name">' + esc(h.clock.label || '時鐘') + '</span></div>' : '') +
        '<div class="home-dock">' + icons.map(function (a) {
          return '<a class="app-icon" href="#" data-s="open" data-app="' + esc(a.id) + '"><img src="' + esc(url(a.icon)) + '" alt=""' + (apps.indexOf(a.id) < 0 ? ' style="opacity:.45"' : '') + '></a>';
        }).join('') + '</div>';
    }
    setCtx(A.GAMES[game].name + '：點 App 打開', []);
  };

  /* ================= Instagram ================= */
  function igT() { var t = (D().instagram || {}).text || {}, out = {}; Object.keys(IC.igT).forEach(function (k) { out[k] = t[k] != null ? t[k] : IC.igT[k]; }); return out; }
  function igAll() { var ig = D().instagram; return ig ? [ig].concat(ig.otherAccounts || [], ig.searchOnlyAccounts || []) : []; }
  function igAcc(name) { return igAll().filter(function (a) { return a.username === name; })[0] || null; }
  function igDefault() { var ig = D().instagram || {}; return ig.defaultAccount || ig.username || ((A.accountsFor('ig', game)[0] || {}).id); }
  function igAvatar(name) { var a = igAcc(name); return a ? url(a.avatar) : ''; }
  function postObj(p) {
    if (typeof p === 'string') return { images: [p], comments: [], caption: '', time: '' };
    p = p || {};
    return { images: p.images && p.images.length ? p.images : [''], caption: p.caption, time: p.time, comments: p.comments || [], likedBy: p.likedBy };
  }
  // 一個帳號的貼文：SORT 的（新的在前）＋遊戲原本的
  function igPosts(name) {
    var g = igAcc(name) || {};
    var mine = items('ig').filter(function (x) { return x.account === name; }).map(function (x) { return { k: 's:' + x.id, it: x }; });
    var base = (g.posts || []).map(function (p, i) { return { k: 'b:' + name + ':' + i, p: postObj(p) }; });
    return mine.concat(base);
  }
  function igPostByKey(k) {
    var parts = k.split(':');
    if (parts[0] === 's') { var it = item(parts[1]); return it ? { it: it, owner: it.account } : null; }
    var g = igAcc(parts[1]); if (!g) return null;
    var p = (g.posts || [])[+parts[2]];
    return p != null ? { p: postObj(p), owner: parts[1] } : null;
  }
  function sortPostObj(it) {
    return { images: it.images && it.images.length ? it.images : [''], caption: it.text || '', time: it.time || '', likedBy: it.likedBy ? { name: it.likedBy } : null,
      comments: (it.comments || []).map(function (c) { return { user: c.by, text: c.text, time: c.time }; }) };
  }

  PAGES['ig-profile'] = function (p) {
    var name = p.acc || igDefault(), g = igAcc(name) || { username: name }, L = D().instagram || {}, IGI = IC.ig;
    var posts = igPosts(name), shown = posts.filter(function (x) { return !x.it || x.it.status === 'public'; });
    var others = igAll();
    var followers = g.followersCount != null ? g.followersCount : g.followersList ? g.followersList.length
      : others.filter(function (o) { return (o.following || []).some(function (f) { return (f.username || f) === g.username; }); }).length;
    var following = g.followingCount != null ? g.followingCount : g.followingList ? g.followingList.length : (g.following || []).length;
    var hl = g.highlights || [];
    $('#ig-scroll').innerHTML =
      '<div class="ig-top"><span></span><button class="ig-user" data-s="igswitch">' + esc(g.username) + IGI.chevron + '</button>' +
        '<span class="ig-top-r"><a class="ig-ico" href="#" data-s="ignew">' + IGI.plus + '</a></span></div>' +
      '<div class="ig-profile"><button class="ig-avatar" type="button"><img src="' + esc(url(g.avatar)) + '" alt=""></button>' +
        '<div class="ig-right"><div class="ig-name">' + esc(g.name || g.username) + '</div><div class="ig-stats">' +
          '<div><b>' + (g.postsCount != null ? g.postsCount : shown.length) + '</b>' + esc(L.postsLabel || '貼文') + '</div>' +
          '<div><b>' + followers + '</b>' + esc(L.followersLabel || '位粉絲') + '</div>' +
          '<div><b>' + following + '</b>' + esc(L.followingLabel || '追蹤中') + '</div></div></div></div>' +
      ((g.bio || []).length ? '<div class="ig-bio">' + g.bio.map(function (l) { return '<div>' + esc(typeof l === 'string' ? l : (l && l.text) || '') + '</div>'; }).join('') + '</div>' : '') +
      '<div class="ig-btns"><a class="ig-btn-a" href="#">' + esc(L.editProfileLabel || '編輯個人檔案') + '</a><button>' + esc(L.shareProfileLabel || '分享個人檔案') + '</button></div>' +
      (hl.length ? '<div class="ig-hl">' + hl.map(function (h) {
        return '<a class="ig-hl-item" href="#"><span class="ig-hl-img"><img src="' + esc(url(h.image || ((h.items || [])[0] || {}).image || '')) + '" alt=""></span><span class="ig-hl-label">' + esc(h.label || '') + '</span></a>';
      }).join('') + '</div>' : '') +
      '<div class="ig-tabs"><button class="active">' + IGI.grid + '</button></div>' +
      (posts.length ? '<div class="ig-grid">' + posts.map(function (x) {
        var po = x.it ? sortPostObj(x.it) : x.p;
        return '<a href="#" data-s="igpost" data-k="' + esc(x.k) + '" class="sort-rel' + (x.it ? ' sort-mine' + (x.it.status === 'trash' ? ' sort-dim' : '') : '') + '">' +
          '<img src="' + esc(url(po.images[0])) + '" alt="">' + (po.images.length > 1 ? '<span class="ig-multi">' + IGI.multi + '</span>' : '') + badge(x.it, true) + '</a>';
      }).join('') + '</div>' : '<div class="sort-empty">還沒有貼文<br>按右上角 ＋ 或上方「＋ 新貼文」</div>');
    $('#ig-overlay').innerHTML = '';
    setCtx('Instagram：' + g.username, [
      { label: '＋ 新貼文', primary: true, fn: function () { igNewPost(name); } },
      { label: '換帳號', fn: igSwitch }
    ]);
  };
  function igSwitch() {
    pickAccount('要看哪個帳號？', A.accountsFor('ig', game), V.p.acc || igDefault()).then(function (v) { if (v) go('ig-profile', { acc: v }, true); });
  }
  function igNewPost(name) {
    var id = A.uid();
    A.pickImages(game, id, true).then(function (ps) {
      if (!ps.length) return;
      A.LS.set('lastAcc_' + game + '_ig', name);
      newItem('ig', { id: id, account: name, images: ps.slice(0, 20), dateISO: A.todayISO() });
      go('ig-post', { k: 's:' + id, editCaption: true });
      A.toast('已新增：點畫面上的內文、時間、照片就能改');
    });
  }

  PAGES['ig-post'] = function (p) {
    var ref = igPostByKey(p.k);
    if (!ref) { back(); return; }
    var it = ref.it, po = it ? sortPostObj(it) : ref.p, owner = igAcc(ref.owner) || { username: ref.owner, avatar: '' }, n = po.images.length;
    var IGI = IC.ig, L = D().instagram || {}, t = igT(), ed = it ? ' sort-edit' : '';
    $('#ig-scroll').innerHTML =
      '<div class="ig-pagehead"><a class="ig-round-back" href="#" data-s="back">' + IGI.back + '</a>' +
        '<div class="ig-pagehead-t"><b>' + esc(L.postTitle || '貼文') + '</b><small>' + esc(owner.username) + '</small></div></div>' +
      '<div class="ig-post-user"><a class="ig-post-user-link' + ed + '" href="#" data-s="igpostacc"><img src="' + esc(url(owner.avatar)) + '" alt=""><b>' + esc(owner.username) + '</b></a>' +
        badge(it) + '<button class="ig-ico" data-s="igpostmore">' + IGI.more + '</button></div>' +
      '<div class="ig-car-wrap">' +
        '<div class="ig-car" id="ig-car">' + po.images.map(function (src, i) { return '<img src="' + esc(url(src)) + '" alt="" data-s="igimg" data-i="' + i + '">'; }).join('') + '</div>' +
        (n > 1 ? '<span class="ig-car-count" id="ig-car-count">1/' + n + '</span>' : '') +
      '</div>' +
      (n > 1 ? '<div class="ig-dots" id="ig-dots">' + po.images.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' : '<div class="ig-dots"></div>') +
      '<div id="ig-post-actions"><div class="ig-actions">' +
        '<button data-s="iglike">' + IGI.heart + '</button><button data-s="igcomments">' + IGI.comment + '</button>' +
        '<button class="ig-act-save" data-s="iglike">' + IGI.bookmark + '</button></div>' +
        (po.likedBy && po.likedBy.name ? '<div class="ig-likedby' + ed + '" data-s="iglikedby"><img src="' + esc(igAvatar(po.likedBy.name)) + '" alt=""><b>' + esc(po.likedBy.name) + '</b>' + esc(L.likedBySuffix || '說讚') + '</div>' : '') +
        (po.caption || it ? '<div class="ig-caption' + ed + '" data-s="igcaption"><b>' + esc(owner.username) + '</b> ' + (po.caption ? multiline(po.caption) : '<span class="sort-ph">點這裡輸入內文…</span>') + '</div>' : '') +
        (po.time || it ? '<div class="ig-time' + ed + '" data-s="igtime">' + (po.time ? esc(po.time) : '<span class="sort-ph">時間（例：7月16日）</span>') + '</div>' : '') +
      '</div>';
    $('#ig-overlay').innerHTML = '';
    var car = $('#ig-car'), first = car.querySelector('img');
    function fit() { if (first.naturalWidth) car.style.setProperty('--ar', Math.min(1.91, Math.max(0.75, first.naturalWidth / first.naturalHeight))); }
    if (first.complete) fit(); else first.addEventListener('load', fit);
    if (n > 1) car.addEventListener('scroll', function () {
      var i = Math.round(car.scrollLeft / car.clientWidth), c = $('#ig-car-count');
      if (c) c.textContent = (i + 1) + '/' + n;
      $$('#ig-dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
    });
    if (p.img != null) requestAnimationFrame(function () { car.scrollLeft = p.img * car.clientWidth; });
    if (p.comments) igComments();
    setCtx(it ? 'IG 貼文（點畫面上的東西修改）' : 'IG 貼文（遊戲原本的，只能看）', it ? [{ label: '＋ 照片', fn: function () { igAddImages(it.id); } }].concat(itemActions(it.id)) : []);
    if (p.editCaption && it) { p.editCaption = false; igEditCaption(); }
  };
  function curIt() { var ref = V.page === 'ig-post' ? igPostByKey(V.p.k) : null; return ref && ref.it ? ref.it : null; }
  function igAddImages(id) {
    A.pickImages(game, id, true).then(function (ps) {
      if (!ps.length) return;
      edit(id, function (x) { x.images = (x.images || []).concat(ps).slice(0, 20); });
    });
  }
  function igEditCaption() {
    var it = curIt(), el = $('.ig-caption');
    if (!it || !el) return;
    inline(el, it.text, '輸入內文…', function (v) { edit(it.id, function (x) { x.text = v; }); }, { prefix: '<b>' + esc(it.account) + '</b> ' });
  }
  function igComments() {
    var ref = igPostByKey(V.p.k);
    if (!ref) return;
    var it = ref.it, po = it ? sortPostObj(it) : ref.p, t = igT(), IGI = IC.ig;
    var as = ui.igCmtAs || igDefault();
    V.p.comments = true;
    $('#ig-overlay').innerHTML =
      '<div class="ig-sheet-wrap" id="ig-sheet"><div class="ig-sheet-bg" data-s="igsheetclose"></div>' +
        '<div class="ig-sheet ig-sheet-tall"><div class="ig-sheet-handle" data-s="igsheetclose"></div>' +
          '<div class="ig-sheet-title">' + esc(t.commentsTitle) + '</div>' +
          '<div class="ig-cmt-list" id="ig-cmt-list">' + (po.comments.length ? po.comments.map(function (c, i) {
            return '<div class="ig-cmt' + (it ? ' sort-edit' : '') + '" data-s="igcmt" data-i="' + i + '"><img src="' + esc(igAvatar(c.user) || url(c.avatar || '')) + '" alt="">' +
              '<div class="ig-cmt-body"><div class="ig-cmt-head"><b>' + esc(c.user) + '</b><span>' + esc(c.time || '') + '</span></div>' +
              '<div class="ig-cmt-text">' + multiline(c.text) + '</div><button class="ig-cmt-reply">' + esc(t.reply) + '</button></div>' +
              '<button class="ig-cmt-like">' + IGI.heart + '</button></div>';
          }).join('') : '<div class="ig-empty">' + esc(t.noComments) + '</div>') + '</div>' +
          (it ? '<form class="ig-cmt-form" id="ig-cmt-form" autocomplete="off">' +
            '<img src="' + esc(igAvatar(as)) + '" alt="" data-s="igcmtas" class="sort-edit" title="換留言的帳號">' +
            '<input name="c" placeholder="以 ' + esc(as) + ' 留言……" autocomplete="off">' +
            '<button type="submit">' + esc(t.postButton) + '</button></form>' : '') +
        '</div></div>';
    var sh = $('#ig-sheet'); void sh.offsetWidth; sh.classList.add('show');
  }

  /* ================= X ================= */
  function xD() { return D().x || { accounts: [], tweets: [] }; }
  function xT() { var t = xD().text || {}, out = {}; Object.keys(IC.xT).forEach(function (k) { out[k] = t[k] != null ? t[k] : IC.xT[k]; }); return out; }
  function xAcc(h) { return (xD().accounts || []).filter(function (a) { return a.handle === h; })[0] || null; }
  function xAccOr(h) { return xAcc(h) || { handle: h || '?', name: h || '?', avatar: '' }; }
  function xMe() { return xAcc(xD().me) || { handle: xD().me || 'me', name: xD().me || 'me', avatar: '' }; }
  function rich(s) { return esc(s).replace(/\n/g, '<br>').replace(/(^|[^\w])([@#][\w\u0080-￿.]+)/g, function (m, pre, tag) { return pre + '<span class="x-blue">' + tag + '</span>'; }); }
  function nameLine(a, extra) {
    return '<b class="x-name">' + esc(a.name || a.handle) + '</b>' + (a.protected ? '<span class="x-lock">' + IC.x.lock + '</span>' : '') +
      '<span class="x-handle">@' + esc(a.handle) + (extra || '') + '</span>';
  }
  function xImages(list, editable) {
    list = list || [];
    if (!list.length) return '';
    return '<div class="x-imgs n' + Math.min(list.length, 4) + '">' + list.slice(0, 4).map(function (src, i) {
      return '<img src="' + esc(url(src)) + '" alt=""' + (editable ? ' data-s="ximg" data-i="' + i + '" class="sort-edit"' : '') + '>';
    }).join('') + '</div>';
  }
  function xTweets() {
    var mine = items('x').map(function (x) {
      return { id: 's:' + x.id, it: x, by: x.account, text: x.text, images: x.images, time: x.time, date: x.date, likes: x.likes, retweets: x.reposts,
        replies: (x.comments || []).map(function (c) { return { by: c.by, text: c.text, time: c.time }; }) };
    });
    return mine.concat((xD().tweets || []).map(function (t) { return Object.assign({}, t, { id: 'b:' + t.id }); }));
  }
  function xTweet(id) { return xTweets().filter(function (t) { return t.id === id; })[0] || null; }
  function xNum(n) { return n ? String(n) : ''; }
  function xActions(t, big) {
    var X = IC.x;
    return '<div class="x-acts' + (big ? ' big' : '') + '">' +
      '<span class="x-act">' + X.reply + (big ? '' : '<span>' + xNum((t.replies || []).length) + '</span>') + '</span>' +
      '<span class="x-act">' + X.rt + (big ? '' : '<span>' + xNum(+t.retweets || 0) + '</span>') + '</span>' +
      '<span class="x-act">' + X.heart + (big ? '' : '<span>' + xNum(+t.likes || 0) + '</span>') + '</span>' +
      '<span class="x-act">' + X.share + '</span></div>';
  }
  PAGES['x-home'] = function () {
    var m = xMe(), X = IC.x, list = xTweets();
    $('#x-overlay').innerHTML = '<button type="button" class="x-fab" data-s="xnew">' + X.compose + '</button>';
    $('#x-scroll').innerHTML =
      '<div class="x-top"><span class="x-me"><img src="' + esc(url(m.avatar)) + '" alt=""></span><span class="x-logo">' + X.logo + '</span><span></span></div>' +
      (list.length ? list.map(function (t) {
        var a = xAccOr(t.by);
        return '<article class="x-tw' + (t.it ? ' sort-mine' + (t.it.status === 'trash' ? ' sort-dim' : '') : '') + '" data-s="xopen" data-id="' + esc(t.id) + '">' +
          (t.retweetedBy && xAcc(t.retweetedBy) ? '<div class="x-rtby">' + X.rt + esc(xT().retweetedBy.replace('{name}', xAcc(t.retweetedBy).name)) + '</div>' : '') +
          '<div class="x-tw-in"><span class="x-av"><img src="' + esc(url(a.avatar)) + '" alt=""></span><div class="x-body">' +
          '<div class="x-head">' + nameLine(a, ' · ' + esc(t.time || '')) + badge(t.it) + '</div>' +
          (t.text ? '<div class="x-text">' + rich(t.text) + '</div>' : '') + xImages(t.images) + xActions(t) + '</div></div></article>';
      }).join('') : '<p class="x-empty">還沒有貼文</p>');
    setCtx('X 時間軸（全部貼文）', [{ label: '＋ 新貼文', primary: true, fn: xNew }]);
  };
  function xNew() {
    var acc = A.LS.get('lastAcc_' + game + '_x') || ((A.accountsFor('x', game)[1] || A.accountsFor('x', game)[0] || {}).id) || '';
    var id = newItem('x', { account: acc, dateISO: A.todayISO(), time: '剛剛' });
    go('x-tweet', { id: 's:' + id, editText: true });
  }
  PAGES['x-tweet'] = function (p) {
    var t = xTweet(p.id);
    if (!t) { back(); return; }
    var it = t.it, a = xAccOr(t.by), tt = xT(), X = IC.x, ed = it ? ' sort-edit' : '';
    var as = ui.xRepAs || xD().me || '';
    $('#x-overlay').innerHTML = '';
    $('#x-scroll').innerHTML =
      '<div class="x-bar"><a href="#" data-s="back">' + X.back + '</a><b>' + esc(tt.postTitle) + '</b><span></span></div>' +
      '<div class="x-detail">' +
        '<a class="x-dhead' + ed + '" href="#" data-s="xacc"><img src="' + esc(url(a.avatar)) + '" alt=""><div>' + nameLine(a) + badge(it) + '</div></a>' +
        (t.text || it ? '<div class="x-dtext' + ed + '" data-s="xtext">' + (t.text ? rich(t.text) : '<span class="sort-ph">點這裡輸入內文…</span>') + '</div>' : '') +
        xImages(t.images, !!it) +
        (it && (t.images || []).length < 4 ? '<div class="sort-add" data-s="xaddimg" style="min-height:56px;margin:8px 0">＋ 照片</div>' : '') +
        (t.date || it ? '<div class="x-date' + ed + '" data-s="xdate">' + (t.date ? esc(t.date) : '<span class="sort-ph">日期、時間</span>') + '</div>' : '') +
        ((+t.retweets || +t.likes || it) ? '<div class="x-stats' + ed + '" data-s="xnums">' +
          (+t.retweets ? '<span><b>' + (+t.retweets) + '</b> ' + esc(tt.retweets) + '</span>' : '') +
          (+t.likes ? '<span><b>' + (+t.likes) + '</b> ' + esc(tt.likes) + '</span>' : '') +
          (it && !+t.retweets && !+t.likes ? '<span class="sort-ph">轉推數、喜歡數</span>' : '') + '</div>' : '') +
        xActions(t, true) +
      '</div>' +
      '<div class="x-replies">' + (t.replies || []).map(function (r, i) {
        var ra = xAccOr(r.by), next = (t.replies || [])[i + 1], thread = next && next.replyTo === r.by;
        return '<div class="x-rep' + (thread ? ' thread' : '') + (it ? ' sort-edit' : '') + '" data-s="xrep" data-i="' + i + '">' +
          '<span class="x-av"><img src="' + esc(url(ra.avatar || r.avatar || '')) + '" alt=""></span><div class="x-body">' +
          '<div class="x-head">' + nameLine(ra, ' · ' + esc(r.time || '')) + '</div>' +
          '<div class="x-replying">' + esc(tt.replyingTo) + ' <span class="x-blue">@' + esc(r.replyTo || t.by) + '</span></div>' +
          '<div class="x-text">' + rich(r.text) + '</div>' + xImages(r.images) + '</div></div>';
      }).join('') + '</div>' +
      (it ? '<form class="x-replybox" id="x-replybox" autocomplete="off"><img src="' + esc(url(xAccOr(as).avatar)) + '" alt="" data-s="xrepas" class="sort-edit">' +
        '<input name="r" placeholder="以 @' + esc(as) + ' 回覆" autocomplete="off"><button type="submit">' + esc(tt.reply) + '</button></form>' : '');
    setCtx(it ? 'X 貼文（點畫面上的東西修改）' : 'X 貼文（遊戲原本的，只能看）', it ? itemActions(it.id) : []);
    if (p.editText && it) { p.editText = false; xEditText(); }
  };
  function xEditText() {
    var t = xTweet(V.p.id), el = $('.x-dtext');
    if (!t || !t.it || !el) return;
    inline(el, t.it.text, '有什麼新鮮事？', function (v) { edit(t.it.id, function (x) { x.text = v; }); });
  }

  /* ================= 相簿 ================= */
  function ptT() { var t = (D().photos || {}).text || {}, out = {}; Object.keys(IC.ptT).forEach(function (k) { out[k] = t[k] != null ? t[k] : IC.ptT[k]; }); return out; }
  // 圖庫：遊戲原本看得到的照片＋SORT 的照片（每一筆的每一張）
  function ptList() {
    var base = ((D().photos || {}).photos || []).map(function (p, i) { return { k: 'b:' + i, p: p }; }).filter(function (x) { return !x.p.hidden && !x.p.deleted; });
    var mine = [];
    items('photos').slice().reverse().forEach(function (it) {
      (it.images || []).forEach(function (src, j) { mine.push({ k: 's:' + it.id + ':' + j, it: it, j: j, p: { image: src, date: it.date, time: it.time, place: it.place, caption: it.text, favorite: it.favorite } }); });
    });
    return base.concat(mine);
  }
  PAGES['photos-lib'] = function () {
    var t = ptT(), list = ptList(), P = IC.pt;
    $('#photos-overlay').innerHTML = '';
    $('#photos-scroll').innerHTML =
      '<div class="pt-libhead"><div><h1>' + esc(t.libraryTitle) + '</h1><small>' + esc(list.length ? (list[0].p.date || '') + ' – ' + (list[list.length - 1].p.date || '') : '') + '</small></div></div>' +
      (list.length ? '<div class="pt-grid">' + list.map(function (x) {
        return '<a class="pt-cell sort-rel' + (x.it ? ' sort-mine' + (x.it.status !== 'public' ? ' sort-dim' : '') : '') + '" href="#" data-s="ptview" data-k="' + esc(x.k) + '">' +
          '<img src="' + esc(url(x.p.image)) + '" alt="" loading="lazy">' +
          (x.p.favorite ? '<span class="pt-fav">' + P.heartFill + '</span>' : '') + (x.it ? badge(x.it, true) : '') + '</a>';
      }).join('') + '</div><div class="pt-count">' + list.length + ' ' + esc(t.photosUnit) + '</div>' : '<div class="pt-empty">' + esc(t.empty) + '</div>') +
      '<div class="sort-add" data-s="ptadd">＋ 加照片</div>' +
      '<nav class="pt-tabs"><a href="#" class="on">' + P.tabLibrary + '<span>' + esc(t.libraryTitle) + '</span></a><a href="#">' + P.tabAlbums + '<span>' + esc(t.albumsTitle) + '</span></a></nav>';
    setCtx('相簿（SORT 的照片在最後面）', [{ label: '＋ 加照片', primary: true, fn: ptAdd }]);
    if (!V.p.keepScroll) requestAnimationFrame(function () { var sc = $('#photos-scroll'); if (sc) sc.scrollTop = sc.scrollHeight; });
  };
  function ptAdd() {
    var id = A.uid();
    A.pickImages(game, id, true).then(function (ps) {
      if (!ps.length) return;
      newItem('photos', { id: id, images: ps.slice(0, 30), dateISO: A.todayISO() });
      go('photos-view', { k: 's:' + id + ':0' });
      A.toast('已加入相簿：點上面的日期可以改日期、說明、地點');
    });
  }
  PAGES['photos-view'] = function (p) {
    var list = ptList(), pos = list.map(function (x) { return x.k; }).indexOf(p.k), P = IC.pt, t = ptT();
    if (pos < 0) { back(); return; }
    PAGES['photos-lib']({ keepScroll: true });
    var x = list[pos], it = x.it;
    $('#photos-overlay').innerHTML =
      '<div class="pt-viewer" id="pt-viewer"><div class="pt-vtop"><a href="#" data-s="back">' + P.back + '</a>' +
        '<div class="pt-vtitle' + (it ? ' sort-edit' : '') + '" data-s="ptinfo"><b>' + esc(x.p.date || (it ? '點這裡設定日期' : '')) + '</b><small>' + esc(x.p.time || '') + '</small></div><span class="pt-vedit"></span></div>' +
        '<div class="pt-strip" id="pt-strip">' + list.map(function (y) { return '<div class="pt-slide"><img src="' + esc(url(y.p.image)) + '" alt=""></div>'; }).join('') + '</div>' +
        '<div class="pt-vbar"><button type="button">' + P.share + '</button><button type="button" data-s="ptfav">' + (x.p.favorite ? P.heartFill : P.heart) + '</button>' +
        '<button type="button" data-s="ptinfo">' + P.info + '</button><button type="button" data-s="pttrash">' + P.trash + '</button></div></div>';
    var strip = $('#pt-strip');
    requestAnimationFrame(function () { strip.scrollLeft = pos * strip.clientWidth; });
    var timer;
    strip.addEventListener('scroll', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var i = Math.round(strip.scrollLeft / strip.clientWidth);
        if (list[i] && list[i].k !== V.p.k) { V.p.k = list[i].k; render(); }
      }, 120);
    });
    var cap = it ? (it.text ? '說明：' + it.text : '') : (x.p.caption ? '說明：' + x.p.caption : '');
    setCtx(it ? '相簿照片（點日期、愛心、垃圾桶修改）' + (cap ? '｜' + cap : '') : '遊戲原本的照片（只能看）' + (cap ? '｜' + cap : ''), it ? itemActions(it.id) : []);
  };
  function ptCur() { var l = ptList(); return l.filter(function (x) { return x.k === V.p.k; })[0] || null; }

  /* ================= 備忘錄 ================= */
  function ntT() { var t = (D().notes || {}).text || {}, out = {}; Object.keys(IC.ntT).forEach(function (k) { out[k] = t[k] != null ? t[k] : IC.ntT[k]; }); return out; }
  function ntAll() {
    var mine = items('notes').map(function (it) { return { id: 's:' + it.id, it: it, text: it.text, date: it.date, time: it.time, pinned: !!it.pinned, locked: it.status === 'private' }; });
    var base = ((D().notes || {}).notes || []).map(function (n) { return { id: 'b:' + n.id, text: n.text || '', date: n.date, time: n.time, pinned: !!n.pinned, locked: !!n.locked }; });
    return mine.concat(base);
  }
  function ntRow(n) {
    var t = ntT(), ls = String(n.text || '').split('\n').filter(function (l) { return l.trim(); }), title = ls[0] || t.newNote;
    var m = /(\d{4})\D+(\d+)\D+(\d+)/.exec(n.date || '');
    return '<a class="nt-row' + (n.it ? ' sort-mine' + (n.it.status === 'trash' ? ' sort-dim' : '') : '') + '" href="#" data-s="ntopen" data-id="' + esc(n.id) + '">' +
      '<b>' + (n.locked ? '<i class="nt-lockico">' + IC.nt.lock + '</i>' : '') + esc(title) + badge(n.it) + '</b>' +
      '<span><em>' + esc(m ? m[1] + '/' + m[2] + '/' + m[3] : (n.time || '')) + '</em>' + esc(ls[1] || t.noText) + '</span></a>';
  }
  PAGES['notes-list'] = function () {
    var t = ntT(), list = ntAll(), pins = list.filter(function (n) { return n.pinned; }), rest = list.filter(function (n) { return !n.pinned; });
    $('#notes-overlay').innerHTML = '<div class="nt-bottom"><span></span><small>' + esc(t.count.replace('{n}', list.length)) + '</small>' +
      '<a href="#" class="nt-ico" data-s="ntnew">' + IC.nt.compose + '</a></div>';
    $('#notes-scroll').innerHTML = '<h1 class="nt-h1">' + esc(t.title) + '</h1>' +
      (pins.length ? '<div class="nt-sec">' + esc(t.pinned) + '</div><div class="nt-group">' + pins.map(ntRow).join('') + '</div>' : '') +
      (rest.length ? (pins.length ? '<div class="nt-sec">' + esc(t.others) + '</div>' : '') + '<div class="nt-group">' + rest.map(ntRow).join('') + '</div>' : '') +
      (!list.length ? '<div class="nt-empty">' + esc(t.empty) + '</div>' : '');
    setCtx('備忘錄', [{ label: '＋ 新備忘錄', primary: true, fn: ntNew }]);
  };
  function ntNew() {
    var id = newItem('notes', { text: '', dateISO: A.todayISO(), timeHM: A.pad(new Date().getHours()) + ':' + A.pad(new Date().getMinutes()) });
    go('notes-note', { id: 's:' + id, focus: true });
  }
  PAGES['notes-note'] = function (p) {
    var n = ntAll().filter(function (x) { return x.id === p.id; })[0], t = ntT();
    if (!n) { back(); return; }
    var it = n.it;
    $('#notes-overlay').innerHTML = '';
    $('#notes-scroll').innerHTML =
      '<div class="nt-nav"><a href="#" data-s="back">' + IC.nt.back + '<span>' + esc(t.back) + '</span></a>' +
        '<span class="nt-nav-r">' + (it ? '<button type="button" class="nt-done" data-s="back">' + esc(t.done) + '</button>' : '') + '</span></div>' +
      '<div class="nt-date' + (it ? ' sort-edit' : '') + '" data-s="ntdate">' + esc(((n.date || '') + ' ' + (n.time || '')).trim() || (it ? '點這裡設定日期' : '')) + badge(it) + '</div>' +
      '<textarea class="nt-text" id="nt-text" spellcheck="false"' + (it ? ' placeholder="輸入內容（第一行＝標題）"' : ' readonly') + '>' + esc(n.text) + '</textarea>';
    var ta = $('#nt-text');
    function fit() { ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, 300) + 'px'; }
    fit();
    if (it) {
      var timer;
      ta.addEventListener('input', function () {
        fit(); clearTimeout(timer);
        timer = setTimeout(function () { edit(it.id, function (x) { x.text = ta.value; }, true); A.refreshTop(); }, 400);
      });
      ta.addEventListener('blur', function () { clearTimeout(timer); if (ta.value !== (item(it.id) || {}).text) { edit(it.id, function (x) { x.text = ta.value; }, true); A.refreshTop(); } });
      if (p.focus) { p.focus = false; ta.focus(); }
    } else ta.addEventListener('focus', readOnly);
    setCtx(it ? '備忘錄（直接打字修改）' : '遊戲原本的備忘錄（只能看）', it ? [
      { label: it.pinned ? '取消釘選' : '釘選', fn: function () { edit(it.id, function (x) { x.pinned = !x.pinned; }); } }
    ].concat(itemActions(it.id)) : []);
  };

  /* ================= 論壇 ================= */
  function fD() { return D().forum || { posts: [] }; }
  function fPosts() {
    var top = [], bottom = [];
    items('forum').slice().reverse().forEach(function (it) {
      var x = { id: 's:' + it.id, it: it, title: it.title, author: it.account, content: it.text, comments: (it.comments || []).map(function (c) { return { name: c.by, text: c.text, replyTo: c.replyTo, image: c.image }; }), commentsDisabled: it.commentsDisabled };
      if (it.position === 'top') top.unshift(x); else bottom.push(x);
    });
    return top.concat((fD().posts || []).map(function (p) { return Object.assign({}, p, { id: 'b:' + p.id }); }), bottom);
  }
  PAGES['forum-list'] = function () {
    var f = fD();
    var notices = (f.notices || []).map(function (n) { var v = (n.versions || [n]).filter(function (x) { return (x.stage || 0) === 0; })[0]; return v; }).filter(Boolean);
    $('#forum-scroll').innerHTML = '<div class="f-body"><main class="f-main">' +
      (notices.length ? '<div class="f-box f-notice"><div class="f-box-title">' + esc(f.noticeTitle || '公告') + '</div><ul class="f-list">' + notices.map(function (n) {
        return '<li><a href="#"><span class="mark">❕</span><span class="p-title">' + esc(n.title) + '</span></a></li>';
      }).join('') + '</ul></div>' : '') +
      '<div class="f-box"><div class="f-box-title">' + esc(f.listTitle || '文章') + '</div><ul class="f-list">' + fPosts().map(function (p) {
        return '<li><a href="#" data-s="fopen" data-id="' + esc(p.id) + '"' + (p.it ? ' class="sort-mine' + (p.it.status === 'trash' ? ' sort-dim' : '') + '"' : '') + '>' +
          '<span class="mark">❕</span><span class="p-title">' + (p.title ? esc(p.title) : '<span class="sort-ph">（還沒有標題）</span>') + badge(p.it) + '</span></a></li>';
      }).join('') + '</ul></div></main>' +
      '<aside class="f-ads">' + (f.ads || []).map(function (a) {
        return '<div class="ad">' + (/\.mp4$/i.test(a.image || '') ? '<video src="' + esc(url(a.image)) + '" muted autoplay loop playsinline></video>' : '<img src="' + esc(url(a.image)) + '" alt="">') + '</div>';
      }).join('') + '</aside></div>';
    setCtx('論壇', [{ label: '＋ 新文章', primary: true, fn: fNew }]);
  };
  function fNew() {
    var id = newItem('forum', { title: '', account: A.LS.get('lastAcc_' + game + '_forum') || '' });
    go('forum-post', { id: 's:' + id, editTitle: true });
  }
  function fPost(id) { return fPosts().filter(function (p) { return p.id === id; })[0] || null; }
  PAGES['forum-post'] = function (p) {
    var post = fPost(p.id), f = fD();
    if (!post) { back(); return; }
    var it = post.it, ed = it ? ' sort-edit' : '';
    var cs = (post.comments || []).filter(function (c) { return !c.flag; });
    $('#forum-scroll').innerHTML = '<div class="pd"><div class="pd-top">' +
      '<a class="pd-back" href="#" data-s="back">‹ ' + esc(f.backLabel || '返回') + '</a>' +
      '<div class="pd-head' + ed + '" data-s="ftitle">' + (post.title ? esc(post.title) : '<span class="sort-ph">點這裡輸入標題…</span>') + badge(it) + '</div>' +
      '<div class="pd-author' + ed + '" data-s="fauthor">' + (post.author ? esc(post.author) : '<span class="sort-ph">作者（匿名代碼）</span>') + '</div>' +
      '<div class="pd-content' + ed + '" data-s="fcontent">' + (post.content ? multiline(post.content) : (it ? '<span class="sort-ph">點這裡輸入內文…</span>' : '')) + '</div></div>' +
      '<div class="pd-sep"></div>' +
      (post.commentsDisabled ? '<div class="pd-cbar pd-closed' + ed + '" data-s="fcadd">' + esc(f.commentsDisabledText || '樓主已限制留言。') + '</div>'
        : '<div class="pd-cbar' + ed + '" data-s="fcadd">' + esc(f.commentLabel || '留言') + ' (' + cs.length + ')' + (it ? '　<span class="sort-pill">＋ 留言</span>' : '') + '</div>') +
      (post.commentsDisabled && !it ? '' : cs.map(function (c, i) {
        var op = c.name === post.author ? '<i class="pd-op">' + esc(f.opLabel || '樓主') + '</i>' : '';
        return '<div class="pd-comment' + (c.replyTo ? ' pd-reply' : '') + (it ? ' sort-edit' : '') + (post.commentsDisabled ? ' sort-dim' : '') + '" data-s="fcmt" data-i="' + i + '"><b>' + esc(c.name) + op + '</b><span class="pd-colon">:</span>' +
          '<span class="pd-ctext">' + (c.replyTo ? '<span class="pd-at">@' + esc(c.replyTo) + '</span> ' : '') + (c.text ? multiline(c.text) : '') +
          (c.video ? '<span class="pd-cvid-row"><video class="pd-cvid" src="' + esc(url(c.video)) + '" controls playsinline preload="metadata"></video></span>' : '') +
          (c.image ? '<span class="pd-cvid-row"><img class="pd-cimg" src="' + esc(url(c.image)) + '" alt=""></span>' : '') +
          (c.link ? '<span class="pd-cvid-row"><span class="pd-clink">' + esc(c.linkText || c.link) + '</span></span>' : '') +
          '</span></div>';
      }).join('')) + '</div>';
    setCtx(it ? '論壇文章（點畫面上的東西修改）' : '論壇文章（遊戲原本的，只能看）', it ? [
      { label: '＋ 留言', primary: true, fn: fAddComment },
      { label: '位置：' + (it.position === 'top' ? '最上面' : '最下面'), fn: function () { edit(it.id, function (x) { x.position = x.position === 'top' ? 'bottom' : 'top'; }); } }
    ].concat(itemActions(it.id)) : []);
    if (p.editTitle && it) { p.editTitle = false; fEdit('title'); }
  };
  function fCur() { var p = fPost(V.p.id); return p && p.it ? p.it : null; }
  function fEdit(which) {
    var it = fCur();
    if (!it) return;
    if (which === 'title') inline($('.pd-head'), it.title, '標題', function (v) { edit(it.id, function (x) { x.title = v.replace(/\n/g, ' '); }); }, { single: true });
    if (which === 'content') inline($('.pd-content'), it.text, '內文', function (v) { edit(it.id, function (x) { x.text = v; }); });
  }
  function fCommentForm(c, it) {
    return A.ask(c ? '修改留言' : '新增留言', [
      { key: 'by', label: '匿名代碼', value: c ? c.by : (A.LS.get('lastFc_' + game) || ''), list: A.accountsFor('forum', game).concat([{ id: it.account, name: '樓主' }]) },
      { key: 'replyTo', label: '回覆誰（選填）', value: c ? c.replyTo : '', list: A.accountsFor('forum', game) },
      { key: 'text', label: '內容', type: 'textarea', value: c ? c.text : '' }
    ]);
  }
  function fAddComment() {
    var it = fCur();
    if (!it) return;
    fCommentForm(null, it).then(function (v) {
      if (!v || !(v.text.trim())) return;
      if (!v.by.trim()) { A.toast('要寫匿名代碼'); return; }
      A.LS.set('lastFc_' + game, v.by.trim());
      edit(it.id, function (x) { x.comments = (x.comments || []).concat([{ by: v.by.trim(), replyTo: v.replyTo.trim(), text: v.text }]); });
    });
  }

  /* ================= KakaoTalk ================= */
  function K() { return D().kakao || { friends: [], groups: [], text: {} }; }
  function TX() { return K().text || {}; }
  function kkFriend(id) { return (K().friends || []).filter(function (f) { return String(f.id) === String(id); })[0]; }
  function kkRooms() {
    var groups = (K().groups || []).map(function (g) {
      var ms = (g.members || []).map(kkFriend).filter(Boolean);
      return { id: g.id, group: true, members: ms, name: g.name || ms.map(function (m) { return m.name; }).join(', '), avatar: (ms[0] || {}).avatar, messages: g.messages || [], olderHidden: g.olderHidden };
    });
    var me = K().me ? [{ id: 'me', name: K().me.name, avatar: K().me.avatar, messages: K().me.messages || [], self: true }] : [];
    return groups.concat(K().friends || [], me);
  }
  function kkRoom(id) { return kkRooms().filter(function (r) { return String(r.id) === String(id); })[0] || null; }
  // SORT 的對話：照日期（同一天照新增順序）
  function kkConvs(roomId) {
    return items('kakao').filter(function (x) { return x.room === roomId; }).sort(function (a, b) {
      var da = a.dateISO || '', db = b.dateISO || '';
      return da === db ? (a.created || 0) - (b.created || 0) : (da < db ? -1 : 1);
    });
  }
  // 聊天室全部訊息：遊戲原本的＋SORT 的（每則 SORT 訊息記住是哪一筆、第幾則）
  function kkMessages(room) {
    var out = (room.messages || []).slice(), last = '';
    out.forEach(function (m) { if (m.date) last = m.date; });
    kkConvs(room.id).forEach(function (it) {
      var dim = it.status !== 'public';
      if (it.date && it.date !== last) { out.push({ date: it.date, _conv: it.id, _dim: dim }); last = it.date; }
      else out.push({ _convChip: it.id, _dim: dim, _date: it.date });
      (it.messages || []).forEach(function (m, i) {
        var k = m.kind || 'text', o = { from: m.from || 'me', time: m.time, read: m.read, _sid: it.id, _mi: i, _dim: dim };
        if (k === 'text') o.text = m.text; else if (k === 'image') o.image = m.image; else if (k === 'recalled') o.recalled = true;
        else if (k === 'expired') o.expired = true; else { o.call = k; o.duration = m.duration; }
        out.push(o);
      });
    });
    return out;
  }
  function kkAvatar(f, cls) {
    if (!f.group) return '<img class="' + cls + '" src="' + esc(url(f.avatar)) + '" alt="">';
    var ms = f.members.slice(0, 4);
    return '<span class="' + cls + ' kk-gav n' + ms.length + '">' + ms.map(function (m) { return '<img src="' + esc(url(m.avatar)) + '" alt="">'; }).join('') + '</span>';
  }
  function kkPreview(m) {
    var t = TX();
    return m.text || (m.recalled ? t.recalledText || '已收回訊息' : '') || (m.link ? m.linkTitle || m.link : '') || (m.image || m.expired ? t.photoLabel || '照片' : m.call ? (m.call === 'voice' ? t.voiceCall || '語音通話' : t.videoCall || '視訊通話') : '');
  }
  PAGES['kakao-list'] = function () {
    var t = TX();
    $('#kakao-overlay').innerHTML = '';
    $('#kakao-scroll').innerHTML = '<div class="kk-head"><h1>' + esc(t.chatsTitle || '聊天') + '</h1></div>' +
      kkRooms().map(function (f) {
        var msgs = kkMessages(f).filter(function (m) { return !m.date && !m._convChip; }), last = msgs[msgs.length - 1] || {}, mine = kkConvs(f.id).length;
        var tm = /(\d{1,2}:\d{2})/.exec(last.time || '');
        return '<a class="kk-chatrow' + (mine ? ' sort-mine' : '') + '" href="#" data-s="kkopen" data-id="' + esc(f.id) + '">' + kkAvatar(f, 'kk-chatrow-av') +
          '<span class="kk-chatrow-mid"><b>' + esc(f.name) + (f.group ? '<em class="kk-count">' + (f.members.length + 1) + '</em>' : '') + (f.self ? '<i class="kk-me-tag">' + esc(t.meTag || '我') + '</i>' : '') + '</b>' +
          '<small>' + esc(kkPreview(last)) + '</small></span><span class="kk-chatrow-r"><small>' + esc(tm ? tm[1] : '') + '</small></span></a>';
      }).join('');
    setCtx('KakaoTalk：點聊天室，直接打字加訊息', []);
  };
  function kkContent(m, first) {
    var t = TX(), KI = IC.kk;
    if (m.recalled) return '<div class="kk-bubble kk-recalled' + (first ? ' tail' : '') + '">' + KI.info + esc(t.recalledText || '已收回訊息') + '</div>';
    if (m.link) return '<span class="kk-bubble kk-link' + (first ? ' tail' : '') + '"><small>' + esc(m.linkSite || '') + '</small><b>' + esc(m.linkTitle || m.link) + '</b><span>' + esc(m.link) + '</span></span>';
    if (m.call) {
      var label = m.call === 'voice' ? (t.voiceCall || '語音通話') : (t.videoCall || '視訊通話');
      return '<div class="kk-bubble kk-call' + (first ? ' tail' : '') + '">' + (m.call === 'voice' ? KI.phone : KI.video) + '<span><b>' + esc(label) + '</b><small>' + esc(m.duration || t.missedCall || '未接') + '</small></span></div>';
    }
    if (m.expired) return m.expired === 'video' ? '<div class="kk-expired">' + KI.video + '<span>' + esc(t.expiredVideoText || '影片已過期') + '</span></div>'
      : '<div class="kk-expired">' + KI.photo + '<span>' + esc(t.expiredText || '照片已過期') + '</span></div>';
    if (m.video) return '<span class="kk-photo kk-video"><video src="' + esc(url(m.video)) + '" muted playsinline preload="metadata"></video><i class="kk-play"></i></span>';
    if (m.image) return '<span class="kk-photo"><img src="' + esc(url(m.image)) + '" alt=""></span>';
    return '<div class="kk-bubble' + (first ? ' tail' : '') + '">' + multiline(m.text) + '</div>';
  }
  function kkBubbles(f) {
    var msgs = kkMessages(f), out = '';
    msgs.forEach(function (m, i) {
      if (m._convChip) { out += '<div class="sort-noconv' + (m._dim ? ' sort-dim' : '') + '" data-s="kkconv" data-id="' + esc(m._convChip) + '">SORT 的一段對話' + (m._date ? '（' + esc(m._date) + '，和上面同一天）' : '（沒有日期線）') + '・點這裡設定</div>'; return; }
      if (m.date) { out += '<div class="kk-date' + (m._conv ? ' sort-conv' : '') + (m._dim ? ' sort-dim' : '') + '"' + (m._conv ? ' data-s="kkconv" data-id="' + esc(m._conv) + '"' : '') + '><span>' + esc(m.date) + '</span></div>'; return; }
      var prev = msgs[i - 1], next = msgs[i + 1];
      var first = !prev || prev.date || prev._convChip || prev.from !== m.from;
      var showTime = !next || next.date || next._convChip || next.from !== m.from || next.time !== m.time;
      var attr = m._sid ? ' data-s="kkmsg" data-id="' + esc(m._sid) + '" data-i="' + m._mi + '"' : '';
      var cls = (m._sid ? ' sort-mine' : '') + (m._dim ? ' sort-dim' : '');
      if (m.from === 'me') {
        var later = msgs.slice(i + 1), unread = 0, isOld = later.some(function (x) { return x.date; });
        if (m.read !== true && !isOld && !f.self) unread = f.group ? f.members.filter(function (mem) { return !later.some(function (x) { return x.from === mem.id; }); }).length : (later.some(function (x) { return x.from === 'them'; }) ? 0 : 1);
        out += '<div class="kk-msg me' + (first ? ' first' : '') + cls + '"' + attr + '><span class="kk-meta">' + (unread ? '<i>' + unread + '</i>' : '') + (showTime ? '<small>' + esc(m.time || '') + '</small>' : '') + '</span>' + kkContent(m, first) + '</div>';
      } else {
        var who = f.group ? (kkFriend(m.from) || { name: m.from, avatar: '' }) : f;
        out += '<div class="kk-msg them' + (first ? ' first' : '') + cls + '"' + attr + '>' +
          (first ? '<img class="kk-av" src="' + esc(url(who.avatar)) + '" alt="">' : '<span class="kk-av"></span>') +
          '<div class="kk-them-col">' + (first ? '<div class="kk-name">' + esc(who.name) + '</div>' : '') +
          '<div class="kk-row">' + kkContent(m, first) + (showTime ? '<small class="kk-meta">' + esc(m.time || '') + '</small>' : '') + '</div></div></div>';
      }
    });
    return out;
  }
  function kkSenders(roomId) { return A.sendersOf(game, roomId); }
  function kkFrom(roomId) {
    var s = kkSenders(roomId), cur = ui.kkFrom[roomId];
    return s.some(function (x) { return x[0] === cur; }) ? cur : 'me';
  }
  function kkSenderName(roomId, id) { var s = kkSenders(roomId).filter(function (x) { return x[0] === id; })[0]; return s ? s[1] : id; }
  // 新訊息加到哪一段：選過的那段；沒有就最後一段
  function kkCurConv(roomId) {
    var cs = kkConvs(roomId), want = ui.kkConv[roomId];
    return cs.filter(function (c) { return c.id === want; })[0] || cs[cs.length - 1] || null;
  }
  PAGES['kakao-chat'] = function (p) {
    var f = kkRoom(p.id);
    if (!f) { back(); return; }
    PAGES['kakao-list']();
    var t = TX(), KI = IC.kk, from = kkFrom(f.id), conv = kkCurConv(f.id);
    var older = f.olderHidden != null ? f.olderHidden : (game === 'riiiize' && (f.group || !!f.cast));
    $('#kakao-overlay').innerHTML = '<div class="kk-chat"><div class="kk-chat-head"><a href="#" data-s="back">' + KI.back + '</a>' +
      '<b>' + esc(f.name) + (f.group ? '<em class="kk-count">' + (f.members.length + 1) + '</em>' : '') + (f.self ? '<i class="kk-me-tag">' + esc(t.meTag || '我') + '</i>' : '') + '</b>' +
      (game === 'riiiize' ? '<span class="kk-head-btns"></span>' : '') + '</div>' +
      '<div class="kk-msgs" id="kk-msgs">' + (older ? '<div class="kk-older"><span>' + esc(t.olderHiddenText || '無法顯示更早的訊息') + '</span></div>' : '') + kkBubbles(f) + '</div>' +
      '<form class="kk-input" id="kk-form" autocomplete="off"><label class="kk-field"><input name="m" placeholder="以「' + esc(kkSenderName(f.id, from)) + '」傳送…" autocomplete="off"></label>' +
      '<button type="submit" class="kk-send">' + KI.send + '</button></form></div>';
    var tm = ui.kkTime[f.id] || ((conv && (conv.messages || []).slice(-1)[0]) || {}).timeHM || '';
    setCtx('', [
      { label: '傳送者：' + kkSenderName(f.id, from) + ' ▾', primary: true, fn: function () { kkPickFrom(f.id); } },
      { label: '🕘 ' + (tm ? A.zhTime(tm) : '時間'), fn: function () { kkPickTime(f.id); } },
      { label: '📷 照片', fn: function () { kkSendImage(f.id); } },
      { label: '貼上多句', fn: function () { kkPaste(f.id); } },
      { label: '＋ 新的一段（換日期）', fn: function () { kkNewConv(f.id); } }
    ]);
    var inp = $('#kk-form input');
    if (p.focus) { p.focus = false; inp.focus(); }
  };
  function kkPickFrom(roomId) {
    A.menu('誰傳的？', kkSenders(roomId).map(function (x) { return { label: x[1], value: x[0], on: x[0] === kkFrom(roomId) }; }))
      .then(function (v) { if (v) { ui.kkFrom[roomId] = v; render(); var i = $('#kk-form input'); if (i) i.focus(); } });
  }
  function kkPickTime(roomId) {
    var conv = kkCurConv(roomId);
    A.ask('接下來傳的訊息的時間', [{ key: 't', label: '時間', type: 'time', value: ui.kkTime[roomId] || ((conv && (conv.messages || []).slice(-1)[0]) || {}).timeHM || '' }])
      .then(function (v) { if (v) { ui.kkTime[roomId] = v.t; render(); } });
  }
  function kkEnsureConv(roomId) {
    var conv = kkCurConv(roomId);
    if (conv) return conv.id;
    var id = newItem('kakao', { room: roomId, dateISO: '' });
    ui.kkConv[roomId] = id;
    return id;
  }
  function kkAppend(roomId, msgs) {
    var id = kkEnsureConv(roomId), time = ui.kkTime[roomId];
    ui.kkBottom = true;
    edit(id, function (x) {
      var last = (x.messages || []).slice(-1)[0] || {};
      var now = new Date(), nowHM = A.pad(now.getHours()) + ':' + A.pad(now.getMinutes());
      msgs.forEach(function (m) { if (!m.timeHM) m.timeHM = time || last.timeHM || nowHM; });
      x.messages = (x.messages || []).concat(msgs);
    });
    A.LS.set('lastRoom_' + game, roomId);
  }
  function kkSendImage(roomId) {
    A.pickImages(game, kkEnsureConv(roomId), true).then(function (ps) {
      if (!ps.length) return;
      kkAppend(roomId, ps.map(function (p) { return { from: kkFrom(roomId), kind: 'image', image: p }; }));
    });
  }
  function kkPaste(roomId) {
    var room = A.roomOf(game, roomId);
    A.ask('一次貼上很多句', [{ key: 't', label: '每一行 = 一則；開頭寫「我：」＝自己傳的' + (room && room.group ? '；「名字：」＝那位成員' : ''), type: 'textarea', placeholder: '我：吃飯了嗎\n還沒\n我：一起吃？' }], '加進對話')
      .then(function (v) {
        if (!v || !v.t.trim()) return;
        var ms = [], n = A.pasteLines(v.t, room, ms, kkFrom(roomId) === 'me' ? null : kkFrom(roomId));
        if (n) { kkAppend(roomId, ms); A.toast('已加入 ' + n + ' 則'); }
      });
  }
  function kkNewConv(roomId) {
    A.ask('新的一段對話', [{ key: 'd', label: '日期（聊天室裡的日期線）', type: 'date', value: A.todayISO() }], '開始').then(function (v) {
      if (!v) return;
      var id = newItem('kakao', { room: roomId, dateISO: v.d });
      ui.kkConv[roomId] = id;
      render(); var i = $('#kk-form input'); if (i) i.focus();
    });
  }

  /* ---------------- 點擊 ---------------- */
  function onSubmit(e) {
    e.preventDefault();
    var f = e.target;
    if (f.id === 'kk-form') {
      var v = f.m.value;
      if (!v.trim()) return;
      var roomId = V.p.id;
      kkAppend(roomId, [{ from: kkFrom(roomId), kind: 'text', text: v.trim() }]);
      setTimeout(function () { var i = $('#kk-form input'); if (i) i.focus(); }, 0);
    } else if (f.id === 'ig-cmt-form') {
      var it = curIt(), c = f.c.value.trim();
      if (!it || !c) return;
      edit(it.id, function (x) { x.comments = (x.comments || []).concat([{ by: ui.igCmtAs || igDefault(), text: c, time: '' }]); });
      igComments(); var l = $('#ig-cmt-list'); if (l) l.scrollTop = l.scrollHeight;
      var ci = $('#ig-cmt-form input'); if (ci) ci.focus();
    } else if (f.id === 'x-replybox') {
      var t = xTweet(V.p.id), r = f.r.value.trim();
      if (!t || !t.it || !r) return;
      edit(t.it.id, function (x) { x.comments = (x.comments || []).concat([{ by: ui.xRepAs || xD().me || '', text: r, time: '' }]); });
    }
  }
  function onClick(e) {
    if (frame.contentWindow.__sortEat) { e.preventDefault(); e.stopPropagation(); return; }
    var a = e.target.closest('a');
    if (a) e.preventDefault();
    var el = e.target.closest('[data-s]');
    if (!el) return;
    if (el.closest('textarea.sort-inline') || e.target.tagName === 'TEXTAREA' && e.target.classList.contains('sort-inline')) return;
    e.preventDefault();
    var s = el.dataset.s, d = el.dataset;
    var H = HANDLERS[s];
    if (H) H(el, d, e);
  }
  var HANDLERS = {
    back: function () { back(); },
    home: function () { home(); },
    open: function (el, d) {
      var page = { ig: 'ig-profile', x: 'x-home', photos: 'photos-lib', notes: 'notes-list', forum: 'forum-list', kakao: 'kakao-list' }[d.app];
      if (!page || A.GAMES[game].apps.indexOf(d.app) < 0) { A.toast('SORT 不能放內容到這個 App'); return; }
      go(page, {});
    },
    // IG
    igswitch: igSwitch,
    ignew: function () { igNewPost(V.p.acc || igDefault()); },
    igpost: function (el, d) { go('ig-post', { k: d.k }); },
    igpostacc: function () {
      var it = curIt(); if (!it) { var ref = igPostByKey(V.p.k); if (ref) go('ig-profile', { acc: ref.owner }); return; }
      pickAccount('這篇貼文放在哪個帳號？', A.accountsFor('ig', game), it.account).then(function (v) { if (v) { edit(it.id, function (x) { x.account = v; }); A.LS.set('lastAcc_' + game + '_ig', v); } });
    },
    igpostmore: function () { var it = curIt(); if (!it) { readOnly(); return; } statusMenu(it.id); },
    igimg: function (el, d) {
      var it = curIt(); if (!it) return;
      var i = +d.i, n = (it.images || []).length;
      A.menu('第 ' + (i + 1) + ' 張照片', [
        { label: '＋ 再加照片', value: 'add' }, { label: '換掉這張', value: 'swap' },
        i > 0 ? { label: '往前移', value: 'left' } : null, i < n - 1 ? { label: '往後移', value: 'right' } : null,
        n > 1 ? { label: '刪除這張', value: 'del', danger: true } : null
      ].filter(Boolean)).then(function (v) {
        if (v === 'add') igAddImages(it.id);
        else if (v === 'swap') A.pickImages(game, it.id, false).then(function (ps) { if (ps.length) edit(it.id, function (x) { x.images[i] = ps[0]; }); });
        else if (v === 'left' || v === 'right') { var j = v === 'left' ? i - 1 : i + 1; V.p.img = j; edit(it.id, function (x) { var t = x.images[i]; x.images[i] = x.images[j]; x.images[j] = t; }); }
        else if (v === 'del') edit(it.id, function (x) { x.images.splice(i, 1); });
      });
    },
    igcaption: function () { if (!curIt()) return; igEditCaption(); },
    igtime: function () {
      var it = curIt(); if (!it) return;
      A.ask('貼文下方顯示的時間', [{ key: 't', label: '例：7月16日、3天前', value: it.time }, { key: 'd', label: '或選日期（自動變成「月日」）', type: 'date', value: it.dateISO }])
        .then(function (v) { if (v) edit(it.id, function (x) { x.dateISO = v.d; x.time = v.t.trim() && v.t !== it.time ? v.t.trim() : (v.d !== it.dateISO ? A.mdText(v.d) : v.t.trim()); }); });
    },
    iglike: function () { if (curIt()) A.toast('按讚數、收藏數在上方「詳細設定」；按讚的人也可以在那裡設定'); },
    iglikedby: function () {
      var it = curIt(); if (!it) return;
      pickAccount('按讚的人（用這個帳號看時愛心是紅的）', [{ id: '', name: '不要' }].concat(A.accountsFor('ig', game)), it.likedBy).then(function (v) { if (v != null) edit(it.id, function (x) { x.likedBy = v; }); });
    },
    igcomments: function () { igComments(); },
    igsheetclose: function () { V.p.comments = false; var sh = $('#ig-sheet'); if (sh) sh.classList.remove('show'); setTimeout(function () { var o = $('#ig-overlay'); if (o) o.innerHTML = ''; }, 250); },
    igcmtas: function () {
      pickAccount('用哪個帳號留言？', A.accountsFor('ig', game), ui.igCmtAs || igDefault()).then(function (v) { if (v) { ui.igCmtAs = v; igComments(); } });
    },
    igcmt: function (el, d) {
      var it = curIt(); if (!it) return;
      var i = +d.i, c = (it.comments || [])[i]; if (!c) return;
      A.menu(c.by + '：' + c.text.slice(0, 30), [{ label: '修改', value: 'edit' }, { label: '刪除', value: 'del', danger: true }]).then(function (v) {
        if (v === 'del') { edit(it.id, function (x) { x.comments.splice(i, 1); }); igComments(); }
        if (v === 'edit') A.ask('修改留言', [
          { key: 'by', label: '帳號', value: c.by, list: A.accountsFor('ig', game) },
          { key: 'time', label: '時間（例：1天）', value: c.time },
          { key: 'text', label: '內容', type: 'textarea', value: c.text }
        ]).then(function (r) { if (r) { edit(it.id, function (x) { x.comments[i] = { by: r.by.trim(), time: r.time.trim(), text: r.text }; }); igComments(); } });
      });
    },
    // X
    xopen: function (el, d) { go('x-tweet', { id: d.id }); },
    xnew: xNew,
    xacc: function () {
      var t = xTweet(V.p.id); if (!t || !t.it) return;
      pickAccount('誰發的？', A.accountsFor('x', game), t.it.account).then(function (v) { if (v) { edit(t.it.id, function (x) { x.account = v; }); A.LS.set('lastAcc_' + game + '_x', v); } });
    },
    xtext: function () { xEditText(); },
    xaddimg: function () {
      var t = xTweet(V.p.id); if (!t || !t.it) return;
      A.pickImages(game, t.it.id, true).then(function (ps) { if (ps.length) edit(t.it.id, function (x) { x.images = (x.images || []).concat(ps).slice(0, 4); }); });
    },
    ximg: function (el, d) {
      var t = xTweet(V.p.id); if (!t || !t.it) return;
      var i = +d.i;
      A.menu('第 ' + (i + 1) + ' 張照片', [{ label: '換掉這張', value: 'swap' }, { label: '刪除這張', value: 'del', danger: true }]).then(function (v) {
        if (v === 'del') edit(t.it.id, function (x) { x.images.splice(i, 1); });
        if (v === 'swap') A.pickImages(game, t.it.id, false).then(function (ps) { if (ps.length) edit(t.it.id, function (x) { x.images[i] = ps[0]; }); });
      });
    },
    xdate: function () {
      var t = xTweet(V.p.id); if (!t || !t.it) return;
      var it = t.it;
      A.ask('日期、時間', [
        { key: 'd', label: '日期', type: 'date', value: it.dateISO }, { key: 'h', label: '時間', type: 'time', value: it.timeHM },
        { key: 't', label: '時間軸上顯示的時間（例：1小時、3天）', value: it.time }
      ]).then(function (v) { if (v) edit(it.id, function (x) { x.dateISO = v.d; x.timeHM = v.h; x.time = v.t.trim(); }); });
    },
    xnums: function () {
      var t = xTweet(V.p.id); if (!t || !t.it) return;
      var it = t.it;
      A.ask('互動數字', A.NUMS.x.map(function (n) { return { key: n[0], label: n[1], type: 'number', value: it[n[0]] }; }))
        .then(function (v) { if (v) edit(it.id, function (x) { A.NUMS.x.forEach(function (n) { x[n[0]] = v[n[0]]; }); }); });
    },
    xrep: function (el, d) {
      var t = xTweet(V.p.id); if (!t || !t.it) { return; }
      var it = t.it, i = +d.i, c = (it.comments || [])[i]; if (!c) return;
      A.menu('@' + c.by + '：' + c.text.slice(0, 30), [{ label: '修改', value: 'edit' }, { label: '刪除', value: 'del', danger: true }]).then(function (v) {
        if (v === 'del') edit(it.id, function (x) { x.comments.splice(i, 1); });
        if (v === 'edit') A.ask('修改回覆', [
          { key: 'by', label: '帳號', value: c.by, list: A.accountsFor('x', game) },
          { key: 'time', label: '時間（例：1小時）', value: c.time },
          { key: 'text', label: '內容', type: 'textarea', value: c.text }
        ]).then(function (r) { if (r) edit(it.id, function (x) { x.comments[i] = { by: r.by.trim(), time: r.time.trim(), text: r.text }; }); });
      });
    },
    xrepas: function () {
      pickAccount('用哪個帳號回覆？', A.accountsFor('x', game), ui.xRepAs || xD().me).then(function (v) { if (v) { ui.xRepAs = v; render(); } });
    },
    // 相簿
    ptview: function (el, d) { go('photos-view', { k: d.k }); },
    ptadd: ptAdd,
    ptinfo: function () {
      var x = ptCur(); if (!x || !x.it) { if (x) readOnly(); return; }
      var it = x.it;
      A.ask('照片資訊', [
        { key: 'd', label: '日期', type: 'date', value: it.dateISO }, { key: 'h', label: '時間', type: 'time', value: it.timeHM },
        { key: 'place', label: '地點', value: it.place }, { key: 'text', label: '說明（照片資訊裡的一句話）', type: 'textarea', value: it.text }
      ]).then(function (v) { if (v) edit(it.id, function (y) { y.dateISO = v.d; y.timeHM = v.h; y.place = v.place; y.text = v.text; }); });
    },
    ptfav: function () { var x = ptCur(); if (!x || !x.it) { if (x) readOnly(); return; } edit(x.it.id, function (y) { y.favorite = !y.favorite; }); },
    pttrash: function () {
      var x = ptCur(); if (!x || !x.it) { if (x) readOnly(); return; }
      var it = x.it, n = (it.images || []).length;
      A.menu('這張照片', [
        { label: '公開（放在圖庫）', value: 'public', on: it.status === 'public' },
        { label: '私密（只在「已隱藏」）', value: 'private', on: it.status === 'private' },
        { label: '垃圾桶（放在「最近刪除」）', value: 'trash', on: it.status === 'trash' },
        n > 1 ? { label: '從這一組拿掉這張', value: 'one', danger: true } : { label: '從 SORT 刪掉', value: 'all', danger: true }
      ]).then(function (v) {
        if (!v) return;
        if (v === 'one') { edit(it.id, function (y) { y.images.splice(x.j, 1); }); V.p.k = 's:' + it.id + ':0'; render(); }
        else if (v === 'all') { A.removeItem(game, it.id); back(); }
        else edit(it.id, function (y) { y.status = v; });
      });
    },
    // 備忘錄
    ntopen: function (el, d) { go('notes-note', { id: d.id }); },
    ntnew: ntNew,
    ntdate: function () {
      var n = V.p.id.indexOf('s:') === 0 ? item(V.p.id.slice(2)) : null;
      if (!n) { readOnly(); return; }
      A.ask('日期、時間', [{ key: 'd', label: '日期', type: 'date', value: n.dateISO }, { key: 'h', label: '時間', type: 'time', value: n.timeHM }])
        .then(function (v) { if (v) edit(n.id, function (x) { x.dateISO = v.d; x.timeHM = v.h; }); });
    },
    // 論壇
    fopen: function (el, d) { go('forum-post', { id: d.id }); },
    ftitle: function () { fEdit('title'); },
    fcontent: function () { fEdit('content'); },
    fauthor: function () {
      var it = fCur(); if (!it) return;
      A.ask('作者（匿名代碼）', [{ key: 'a', label: '匿名代碼', value: it.account, list: A.accountsFor('forum', game) }]).then(function (v) {
        if (v) { edit(it.id, function (x) { x.account = v.a.trim(); }); A.LS.set('lastAcc_' + game + '_forum', v.a.trim()); }
      });
    },
    fcadd: function () {
      var it = fCur(); if (!it) return;
      A.menu('留言', [{ label: '＋ 新增留言', value: 'add' }, { label: it.commentsDisabled ? '開放留言' : '樓主限制留言（不顯示留言）', value: 'toggle' }]).then(function (v) {
        if (v === 'add') fAddComment();
        if (v === 'toggle') edit(it.id, function (x) { x.commentsDisabled = !x.commentsDisabled; });
      });
    },
    fcmt: function (el, d) {
      var it = fCur(); if (!it) return;
      var i = +d.i, c = (it.comments || [])[i]; if (!c) return;
      var n = it.comments.length;
      A.menu(c.by + '：' + (c.text || '').slice(0, 30), [
        { label: '修改', value: 'edit' }, { label: c.image ? '換照片' : '＋ 加照片', value: 'img' }, c.image ? { label: '拿掉照片', value: 'noimg' } : null,
        i > 0 ? { label: '往上移', value: 'up' } : null, i < n - 1 ? { label: '往下移', value: 'down' } : null,
        { label: '刪除', value: 'del', danger: true }
      ].filter(Boolean)).then(function (v) {
        if (v === 'edit') fCommentForm(c, it).then(function (r) { if (r) edit(it.id, function (x) { x.comments[i] = Object.assign({}, x.comments[i], { by: r.by.trim(), replyTo: r.replyTo.trim(), text: r.text }); }); });
        if (v === 'img') A.pickImages(game, it.id, false).then(function (ps) { if (ps.length) edit(it.id, function (x) { x.comments[i].image = ps[0]; }); });
        if (v === 'noimg') edit(it.id, function (x) { delete x.comments[i].image; });
        if (v === 'up' || v === 'down') edit(it.id, function (x) { var j = v === 'up' ? i - 1 : i + 1, t = x.comments[i]; x.comments[i] = x.comments[j]; x.comments[j] = t; });
        if (v === 'del') edit(it.id, function (x) { x.comments.splice(i, 1); });
      });
    },
    // KakaoTalk
    kkopen: function (el, d) { go('kakao-chat', { id: d.id, focus: true }); },
    kkconv: function (el, d) {
      var it = item(d.id); if (!it) return;
      A.menu('這一段對話（' + (it.date || '沒有日期線') + '）', [
        { label: '新訊息加到這一段', value: 'use', on: kkCurConv(it.room) && kkCurConv(it.room).id === it.id },
        { label: '改日期', value: 'date' },
        { label: '狀態：' + A.STATUS_LABEL[it.status], value: 'status' },
        { label: '詳細設定（一則一則改）', value: 'form' },
        { label: '刪除整段', value: 'del', danger: true }
      ]).then(function (v) {
        if (v === 'use') { ui.kkConv[it.room] = it.id; render(); }
        if (v === 'date') A.ask('日期線', [{ key: 'd', label: '日期（不寫 = 沒有日期線）', type: 'date', value: it.dateISO }]).then(function (r) { if (r) edit(it.id, function (x) { x.dateISO = r.d; }); });
        if (v === 'status') statusMenu(it.id);
        if (v === 'form') A.openEditor(it.id, game);
        if (v === 'del') A.confirmPop('刪除這一段對話？', '刪除', true).then(function (ok) { if (ok) A.removeItem(game, it.id); });
      });
    },
    kkmsg: function (el, d) {
      var it = item(d.id); if (!it) return;
      var i = +d.i, m = it.messages[i]; if (!m) return;
      var k = m.kind || 'text', n = it.messages.length;
      A.menu(kkSenderName(it.room, m.from) + '：' + (k === 'text' ? m.text.slice(0, 30) : (A.MSG_KINDS.filter(function (x) { return x[0] === k; })[0] || ['', ''])[1]), [
        k === 'text' ? { label: '修改文字', value: 'text' } : null,
        k === 'image' ? { label: '換照片', value: 'img' } : null,
        k === 'voice' || k === 'video' ? { label: '通話長度', value: 'dur' } : null,
        { label: '換成誰傳的', value: 'from' },
        { label: '時間' + (m.timeHM ? '（' + A.zhTime(m.timeHM) + '）' : ''), value: 'time' },
        { label: '改成…（文字／照片／已收回／通話）', value: 'kind' },
        m.from === 'me' ? { label: m.read ? '取消「對方已讀」' : '對方已讀', value: 'read' } : null,
        i > 0 ? { label: '往上移', value: 'up' } : null, i < n - 1 ? { label: '往下移', value: 'down' } : null,
        { label: '刪除這則', value: 'del', danger: true }
      ].filter(Boolean)).then(function (v) {
        function set(fn) { edit(it.id, function (x) { fn(x.messages[i], x); }); }
        if (v === 'text') A.ask('修改訊息', [{ key: 't', label: '訊息', type: 'textarea', value: m.text }]).then(function (r) { if (r && r.t.trim()) set(function (y) { y.text = r.t; }); });
        if (v === 'img') A.pickImages(game, it.id, false).then(function (ps) { if (ps.length) set(function (y) { y.image = ps[0]; }); });
        if (v === 'dur') A.ask('通話長度', [{ key: 't', label: '例：12:03（不寫 = 未接）', value: m.duration }]).then(function (r) { if (r) set(function (y) { y.duration = r.t; }); });
        if (v === 'from') A.menu('誰傳的？', kkSenders(it.room).map(function (x) { return { label: x[1], value: x[0], on: x[0] === m.from }; })).then(function (r) { if (r) set(function (y) { y.from = r; }); });
        if (v === 'time') A.ask('時間', [{ key: 't', label: '時間', type: 'time', value: m.timeHM }]).then(function (r) { if (r) set(function (y) { y.timeHM = r.t; }); });
        if (v === 'kind') A.menu('改成', A.MSG_KINDS.map(function (x) { return { label: x[1], value: x[0], on: x[0] === k }; })).then(function (r) {
          if (!r || r === k) return;
          if (r === 'image') { A.pickImages(game, it.id, false).then(function (ps) { if (ps.length) set(function (y) { y.kind = 'image'; y.image = ps[0]; }); }); return; }
          if (r === 'text') { A.ask('訊息', [{ key: 't', label: '訊息', type: 'textarea', value: m.text || '' }]).then(function (q) { if (q && q.t.trim()) set(function (y) { y.kind = 'text'; y.text = q.t; }); }); return; }
          set(function (y) { y.kind = r; });
        });
        if (v === 'read') set(function (y) { y.read = !y.read; });
        if (v === 'up' || v === 'down') edit(it.id, function (x) { var j = v === 'up' ? i - 1 : i + 1, t = x.messages[i]; x.messages[i] = x.messages[j]; x.messages[j] = t; });
        if (v === 'del') {
          if (n === 1) A.confirmPop('這段對話只剩這一則，刪掉整段？', '刪除', true).then(function (ok) { if (ok) A.removeItem(game, it.id); });
          else edit(it.id, function (x) { x.messages.splice(i, 1); });
        }
      });
    }
  };

  /* ---------------- 直接在畫面上打字 ---------------- */
  function inline(el, value, placeholder, onSave, opt) {
    opt = opt || {};
    if (!el || el.querySelector('textarea.sort-inline')) return;
    var ta = doc.createElement('textarea');
    ta.className = 'sort-inline'; ta.value = value || ''; ta.placeholder = placeholder || ''; ta.rows = 1;
    el.innerHTML = opt.prefix || '';
    el.appendChild(ta);
    function fit() { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
    fit(); ta.focus();
    try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (err) {}
    var done = false;
    function finish() { if (done) return; done = true; if (ta.value !== (value || '')) onSave(ta.value); else render(); }
    ta.addEventListener('input', fit);
    ta.addEventListener('blur', finish);
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (opt.single || e.metaKey || e.ctrlKey)) { e.preventDefault(); ta.blur(); }
      if (e.key === 'Escape') { done = true; render(); }
    });
    setCtx('正在輸入…（點別的地方就會存起來）', [{ label: '完成', primary: true, fn: function () { ta.blur(); } }]);
  }

  /* ---------------- 從清單跳過來 ---------------- */
  function show(id) {
    var it = A.getItem(S.game, id);
    if (!it) return;
    game = S.game;
    var page = { ig: ['ig-post', { k: 's:' + id }], x: ['x-tweet', { id: 's:' + id }], photos: ['photos-view', { k: 's:' + id + ':0' }],
      notes: ['notes-note', { id: 's:' + id }], forum: ['forum-post', { id: 's:' + id }], kakao: ['kakao-chat', { id: it.room }] }[it.app];
    if (it.app === 'kakao') ui.kkConv[it.room] = id;
    hist = [{ page: 'home', p: {} }];
    var list = { ig: ['ig-profile', { acc: it.account }], x: ['x-home', {}], photos: ['photos-lib', {}], notes: ['notes-list', {}], forum: ['forum-list', {}], kakao: ['kakao-list', {}] }[it.app];
    hist.push({ page: list[0], p: list[1] });
    V = { page: page[0], p: page[1] };
    render(true);
  }

  A.onChange(function (what) {
    if (S.mode !== 'sim') return;
    if (what === 'game' && S.game !== game) { render(true); return; }
    render(what === 'mode' || what === 'init');
  });
  window.SORT_SIM = { show: show, render: render, reset: function () { frameGame = null; hist = []; V = { page: 'home', p: {} }; } };
})();
