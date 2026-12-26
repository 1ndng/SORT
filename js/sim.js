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
  var ui = { kkPick: {}, kkPre: {}, igCmtAs: '', xRepAs: '' };

  /* ---------------- iframe ---------------- */
  var SIM_CSS = [
    'html,body{overscroll-behavior:none}',
    '@media (min-width:600px){html,body{background:#e9e9ec!important}}',
    '@media (hover:hover){.sort-mine:hover{outline:1px dashed rgba(107,124,255,.8)!important;outline-offset:-1px}}',
    '.sort-mine:active{outline:1px dashed rgba(107,124,255,.8)!important;outline-offset:-1px}',
    '.sort-edit{cursor:pointer}',
    '@media (hover:hover){.sort-edit:hover{outline:1px dashed rgba(107,124,255,.7);outline-offset:1px}}',
    '.sort-edit:active{background:rgba(107,124,255,.08)}',
    '.sort-ph{color:#b4b4bc!important;font-weight:400!important}',
    '.sort-dim{opacity:.42}',
    '.sort-sel{position:relative}',
    '.sort-sel::after{content:"✓";position:absolute;right:5px;bottom:5px;z-index:6;width:22px;height:22px;border-radius:50%;background:#2f7cf6;color:#fff;border:2px solid #fff;font:700 13px/22px -apple-system,sans-serif;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.3)}',
    '.sort-sel img,.sort-sel video{opacity:.72}',
    '.sort-selmode .pt-cell{cursor:pointer}',
    '.sort-badge{position:absolute;left:4px;top:4px;z-index:5;background:rgba(44,44,49,.82);color:#fff;font:600 10px/16px -apple-system,sans-serif;padding:0 6px;border-radius:8px;pointer-events:none;white-space:nowrap}',
    '.sort-pill{display:inline-block;vertical-align:middle;margin:0 4px;background:#2c2c31!important;color:#fff!important;font:600 10px/16px -apple-system,sans-serif;padding:0 6px;border-radius:8px;white-space:nowrap}',
    '.sort-pill.gray{background:#9a9aa3}',
    '.sort-inline{display:block;width:100%;box-sizing:border-box;font:inherit;color:inherit;line-height:inherit;border:1px solid rgba(107,124,255,.8);border-radius:8px;padding:6px 8px;background:#fff;resize:none;outline:none;overflow:hidden;min-height:2.2em}',
    '.sort-add{display:flex;align-items:center;justify-content:center;gap:6px;min-height:120px;margin:8px 12px;border:1px dashed rgba(107,124,255,.6);border-radius:14px;color:#ff5a8a;font:600 15px -apple-system,sans-serif;cursor:pointer;background:rgba(255,90,138,.04)}',
    '.sort-empty{padding:40px 20px;text-align:center;color:#8e8e93;font-size:14px;line-height:1.7}',
    '.sort-rel{position:relative}',
    '.sort-roommenu{display:flex;align-items:center;justify-content:center;height:40px;color:#191919;cursor:pointer}.sort-roommenu svg{width:24px;height:24px}',
    '.sort-flash{animation:sortflash 1.6s ease}@keyframes sortflash{0%,60%{background:#ffe066;color:#191919;border-color:#e0b800}}',
    '.sort-seg{margin:10px auto 4px;max-width:88%;text-align:center;font:500 11px/1.4 -apple-system,sans-serif;color:#8a8a93;cursor:pointer;padding:2px 10px;border:1px dashed rgba(138,138,147,.45);border-radius:10px;width:fit-content}',
    '.sort-choices{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;align-items:center;margin:6px 12px}',
    '.sort-choices small{font:500 11px -apple-system,sans-serif;color:#8a8a93}',
    '.sort-choices button{font:500 12px/1.3 -apple-system,sans-serif;padding:5px 10px;border-radius:14px;border:1px solid #c9c9d1;background:#fff;color:#333;max-width:80%;text-align:left;cursor:pointer}',
    '.sort-choices button.on{background:#fee500;border-color:#e6cf00;color:#191919}',
    '[data-s=kkstory]{cursor:pointer}',
    '.sort-armed{transform:scale(1.03);transition:transform .12s;filter:drop-shadow(0 4px 10px rgba(0,0,0,.18))}',
    '.sort-ghost{transform:scale(1.03);filter:drop-shadow(0 8px 18px rgba(0,0,0,.25))}',
    '.sort-drop-before{box-shadow:0 -3px 0 0 #6b7cff}',
    '.sort-drop-after{box-shadow:0 3px 0 0 #6b7cff}',
    '.sort-mine,.sort-mine *,[data-s=kkstory],[data-s=kkstory] *,.ig-cmt,.x-rep,.ig-car img{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}',
    '.sort-lp{transition:filter .15s;filter:brightness(.82)}',
    '.sort-ring{box-shadow:0 0 0 2.5px #fff,0 0 0 5px #e1306c;border-radius:50%}',
    '.ig-story .ig-story-note.sort-edit{pointer-events:auto}',
    '.sort-stlate{position:absolute;left:12px;top:128px;z-index:3;background:rgba(255,160,0,.92);color:#fff;font-size:12px;padding:3px 9px;border-radius:10px}',
    '.sort-stlikes{position:absolute;left:14px;right:14px;top:104px;z-index:3;text-shadow:0 1px 3px rgba(0,0,0,.5);font-size:12px;color:rgba(255,255,255,.85);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ig-story-foot .ig-ico{color:#fff}.ig-story-foot .ig-ico.on-like{color:#ff3040}',
    '.sort-sthome{display:flex;align-items:center}.sort-sthome svg{width:24px;height:24px}',
    '.sort-stadd{background:none;border:0;padding:0;font:inherit;color:inherit}',
    '.sort-archhl{position:absolute;left:4px;bottom:4px;background:rgba(0,0,0,.6);color:#fff;font-size:11px;padding:2px 6px;border-radius:8px;max-width:90%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.sort-xwk{display:flex;gap:6px;padding:8px 14px;border-bottom:1px solid rgba(0,0,0,.08)}.sort-xwk button{flex:1;padding:6px 8px;border-radius:99px;border:1px solid rgba(0,0,0,.15);background:#fff;font-size:13px;color:#536471}.sort-xwk button.on{background:#0f1419;border-color:#0f1419;color:#fff}',
    '.sort-bad{position:absolute;top:-5px;right:2px;z-index:2;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;background:#ff3b30;color:#fff;font:700 11px/18px -apple-system,sans-serif;font-style:normal;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.3)}',
    '#home{overflow-y:auto;overscroll-behavior:contain}#home .home-grid{padding-bottom:70px}',   // App 很多、視窗矮（電腦）：主畫面可以往下捲
    '.kk-plus{flex:none;align-self:center;width:34px;height:34px;margin-right:2px;border:0;background:none;font-size:26px;line-height:1;color:#8a8a8f;cursor:pointer}',
    '.sb-time{pointer-events:auto;cursor:pointer;display:inline-flex;align-items:center;gap:2px;white-space:nowrap}.sb-time .sb-pv{font-size:13px;font-weight:600}.sb-time .sb-ar{padding:2px 7px;font-weight:600;opacity:.75}.sb-time .sb-car{font-size:9px;opacity:.55;margin-left:3px}'
  ].join('\n');
  // 電腦：左右捲動的區塊可以拖曳（和遊戲的 desktop.js 一樣）
  var DRAG_JS = '(' + function () {
    function sc(el) { for (; el && el !== document.body; el = el.parentElement) { if (el.scrollWidth <= el.clientWidth + 1) continue; var o = getComputedStyle(el).overflowX; if (o === 'auto' || o === 'scroll') return el; } return null; }
    var d = null;
    document.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; var s = sc(e.target); if (s) d = { s: s, x: e.clientX, l: s.scrollLeft, m: false, snap: s.style.scrollSnapType }; }, true);
    document.addEventListener('pointermove', function (e) { if (!d) return; var dx = e.clientX - d.x; if (!d.m && Math.abs(dx) < 5) return; if (!d.m) { d.m = true; d.s.style.scrollSnapType = 'none'; } d.s.scrollLeft = d.l - dx; e.preventDefault(); }, true);
    function end() { if (!d) return; if (d.m) { window.__sortEat = true; setTimeout(function () { window.__sortEat = false; }, 0); d.s.style.scrollSnapType = d.snap; } d = null; }
    document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
    document.addEventListener('wheel', function (e) {   // 滑鼠滾輪：上下滾 = 左右捲（相簿列、限動列…）；捲到底照常
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      var s = sc(e.target); if (!s) return; var o = getComputedStyle(s); if (/(auto|scroll)/.test(o.overflowY) && s.scrollHeight > s.clientHeight + 1) return;
      var max = s.scrollWidth - s.clientWidth, dd = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      if ((dd < 0 && s.scrollLeft <= 0) || (dd > 0 && s.scrollLeft >= max - 1)) return;
      s.scrollLeft += dd; e.preventDefault();
    }, { passive: false });
    document.addEventListener('dragstart', function (e) { if (e.target.tagName === 'IMG') e.preventDefault(); }, true);
  } + ')();';

  function skeleton() {
    var sec = {
      ig: '<section class="app ig" id="app-ig" data-app="ig"><div class="app-scroll" id="ig-scroll"></div><div id="ig-overlay"></div></section>',
      kakao: '<section class="app kakao-app" id="app-kakao" data-app="kakao"><div class="app-scroll" id="kakao-scroll"></div><div class="app-overlay" id="kakao-overlay"></div></section>',
      photos: '<section class="app photos-app" id="app-photos" data-app="photos"><div class="app-scroll" id="photos-scroll"></div><div class="app-overlay" id="photos-overlay"></div></section>',
      x: '<section class="app x-app" id="app-x" data-app="x"><div class="app-scroll" id="x-scroll"></div><div class="app-overlay" id="x-overlay"></div></section>',
      notes: '<section class="app notes-app" id="app-notes" data-app="notes"><div class="app-scroll" id="notes-scroll"></div><div class="app-overlay" id="notes-overlay"></div></section>',
      forum: '<section class="app forum-app" id="app-forum" data-app="forum"><div class="app-scroll" id="forum-scroll"></div><div class="app-overlay" id="forum-overlay"></div></section>'
    };
    var d = new Date();
    return '<div class="phone on-home" id="phone">' +
      '<div class="statusbar" id="statusbar"><span class="sb-time">' + d.getHours() + ':' + A.pad(d.getMinutes()) + '</span><span class="sb-icons">' +
        '<svg viewBox="0 0 18 12" width="18" height="12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>' +
        '<svg viewBox="0 0 16 12" width="16" height="12" style="fill:none"><path d="M1.4 4.3a9.4 9.4 0 0 1 13.2 0M3.6 6.6a6.2 6.2 0 0 1 8.8 0M5.8 8.8a3.1 3.1 0 0 1 4.4 0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="7" y="10" width="2" height="2" rx=".4" fill="currentColor"/></svg>' +
        '<span class="sb-battery"><span></span></span></span></div>' +
      '<div class="screens"><section class="home" id="home"></section>' + A.GAMES[game].apps.map(function (a) { return sec[a] || ''; }).join('') + '</div>' +
      '<div class="home-gesture" id="home-gesture"><div class="home-indicator"></div></div>' +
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
      doc.addEventListener('pointerdown', lpStart, true);
      doc.addEventListener('pointerdown', dragMouseDown, true);
      doc.addEventListener('pointermove', function (e) { if (drag && e.pointerType === 'mouse') dragMove(e.clientX, e.clientY); }, true);
      doc.addEventListener('pointerup', function (e) { if (mouseArm) { clearTimeout(mouseArm); mouseArm = null; } if (drag && e.pointerType === 'mouse') { e.preventDefault(); dragEnd(); } }, true);
      doc.addEventListener('touchmove', function (e) { if (drag) { e.preventDefault(); var t0 = e.touches[0]; dragMove(t0.clientX, t0.clientY); } }, { capture: true, passive: false });
      doc.addEventListener('touchend', function () { if (drag) dragEnd(); }, true);
      doc.addEventListener('touchcancel', function () { if (drag) dragEnd(); }, true);
      ['pointermove', 'pointerup', 'pointercancel'].forEach(function (t) { doc.addEventListener(t, lpCancel, true); });
      doc.addEventListener('scroll', lpCancel, true);
      doc.addEventListener('contextmenu', lpMenu, true);
      // 在手機畫面裡按 Ctrl／⌘＋Z 也能復原
      doc.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
          var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
          e.preventDefault(); A.undo();
        }
      });
      swipeHome();
      loadEngine(function () { render(); });
    };
    frame.srcdoc = '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">' +
      '<base href="' + esc(base) + '">' +
      G.css.map(function (c) { return '<link rel="stylesheet" href="' + c + '?d=' + v + '">'; }).join('') +
      '<style>' + SIM_CSS + '</style></head><body>' + skeleton() + '<script>' + DRAG_JS + '<\/script></body></html>';
  }

  /* ---------------- 共用 ---------------- */
  function D() { var b = (game && S.g[game] && S.g[game].base) || {}; return who ? A.phoneView(b, who) : b; }
  /* ---- 誰的手機：'' = 玩家；成員 id = 那個成員的手機（設定 → 成員的手機）
   *   個人的 App（KakaoTalk、相簿、備忘錄、電話、簡訊）= 那個成員自己的內容，改的都存在 phones[成員]；
   *   其他 App（IG、X、論壇、地圖、音樂、瀏覽器、購物、自訂 App）= 和玩家同一份（網路上的東西大家看到的一樣） */
  var who = '';
  function memE(edits) {
    if (!who) return edits;
    return (edits || []).map(function (e) { return e && e.path && A.PHONE_OWN.indexOf(e.path[0]) >= 0 ? Object.assign({}, e, { path: ['phones', who].concat(e.path) }) : e; });
  }
  function memSet(g, edits, label) { return window.SORT_STORY.setData(g, memE(edits), label); }
  function whoName(id) { var c = ((D().cast || []).filter(function (x) { return x.id === id; })[0]) || {}; return c.short || c.name || id; }
  function setWho(id) { who = id || ''; engCache = null; engStore = {}; hist = []; V = { page: 'home', p: {} }; render(true); A.toast(who ? '現在是「' + whoName(who) + ' 的手機」：KakaoTalk、相簿、備忘錄、電話、簡訊都是他自己的' : '回到玩家的手機'); }
  function pickWho() {
    var cast = D().cast || [], P = D().phones || {};
    return A.menu('看誰的手機', [{ label: '玩家的手機', value: '_', on: !who }].concat(cast.map(function (c) { var ph = P[c.id] || {};
      return { label: (c.short || c.name || c.id) + ' 的手機', hint: (ph.apps || []).length ? ph.apps.length + ' 個 App' : '還沒設定（設定 → 成員的手機）', value: c.id, on: who === c.id }; }))).then(function (v) { if (v) setWho(v === '_' ? '' : v); });
  }
  function $(s) { return doc ? doc.querySelector(s) : null; }
  function $$(s) { return doc ? Array.prototype.slice.call(doc.querySelectorAll(s)) : []; }
  function url(p) { return A.imgUrl(game, p); }
  function multiline(s) { return esc(s || '').replace(/\n/g, '<br>'); }
  // 預覽某一天時，那天還看不到的不顯示
  function items(app) { return A.working(game).filter(function (x) { return x.app === app && (A.PHONE_OWN.indexOf(app) >= 0 ? (x.owner || '') === who : !x.owner) && pvShows(x); }); }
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
    var it = Object.assign({ id: A.uid(), app: app, status: 'public', images: [], comments: [], messages: [], text: '' }, who && A.PHONE_OWN.indexOf(app) >= 0 ? { owner: who } : {}, fields || {});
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
  function appOf(page) { return page === 'home' ? null : page === 'eng' ? engApp() : page.split('-')[0]; }
  function openSection(app) {
    var ph = $('#phone');
    $$('.app').forEach(function (s) { s.classList.toggle('open', s.dataset.app === app); });
    ph.classList.toggle('on-home', !app);
    if (app) ph.setAttribute('data-open', app); else ph.removeAttribute('data-open');
    if (V.page !== 'eng') ph.classList.remove('dark-status');
  }
  function statusMenu(id) {
    var it = item(id);
    return A.menu('遊戲裡的狀態', A.STATUS[it.app].map(function (s) { return { label: s[1], hint: s[2], value: s[0], on: it.status === s[0] }; }))
      .then(function (v) { if (v) edit(id, function (x) { x.status = v; }); });
  }
  function pickAccount(title, list, cur) {
    return A.menu(title, list.map(function (a) { return { label: a.id + (a.name && a.name !== a.id ? '（' + a.name + '）' : ''), value: a.id, on: a.id === cur }; }));
  }

  /* ================= 預覽某一天：遊戲進行到那天、那個時段時，玩家看得到哪些內容 =================
   * from（那天起出現）、if 裡的 day／date／weekday／month／phase／loop／覺醒，照遊戲（js/game.js）的規則算
   * 旗標、好感度、日程次數、戀人……要玩了才知道 → 由「其他條件」決定當作成立或不成立 */
  var PV_KEY = function () { return 'preview_' + game; };
  // 預覽：沒選過 = 遊戲的最後一天晚上（全部內容都已經出現）；選了才換
  function pvDefault() { var G = D().game || {}; return G.endDate ? { date: String(G.endDate), phase: 'night', loop: 1, awake: [], other: true, def: true } : null; }
  function pv() { return A.LS.get(PV_KEY(), null) || pvDefault(); }   // { date: "2025-09-14", phase: "night", loop: 1, awake: ["m1"], other: true } 或 null = 全部
  function pvStart() { var s = String((D().game || {}).startDate || '2025-09-01').split('-'); return new Date(+s[0], s[1] - 1, +s[2]); }
  function pvDayOf(md) {
    var m = /(\d+)\D+(\d+)/.exec(String(md)); if (!m) return 0;
    var s = pvStart(), y = s.getFullYear() + (+m[1] < s.getMonth() + 1 ? 1 : 0);
    return Math.round((new Date(y, m[1] - 1, +m[2]) - s) / 864e5) + 1;
  }
  function pvDayFromISO(iso) { var p = iso.split('-'); return Math.round((new Date(+p[0], p[1] - 1, +p[2]) - pvStart()) / 864e5) + 1; }
  function pvDate(day) { var d = pvStart(); d.setDate(d.getDate() + day - 1); return d; }
  function pvCmp(val, rule) {
    if (rule == null) return true;
    if (Array.isArray(rule)) return val >= rule[0] && val <= rule[1];
    var m = /^\s*(>=|<=|>|<|==|=|!=)?\s*(-?\d+(?:\.\d+)?)\s*$/.exec(String(rule)); if (!m) return true;
    var n = +m[2];
    switch (m[1] || '>=') { case '>': return val > n; case '<': return val < n; case '<=': return val <= n; case '=': case '==': return val === n; case '!=': return val !== n; default: return val >= n; }
  }
  var PV_UNKNOWN = ['flag', 'notFlag', 'visits', 'aff', 'pair', 'awake', 'pairTop', 'lover', 'notLover', 'couple', 'notCouple', 'epLover', 'epFriend', 'epCouple', 'epPairFriend',
    'before', 'notBefore', 'chance', 'item', 'noItem', 'missed', 'noReply', 'since', 'stayed', 'timeLeft', 'vars', 'viewed', 'seen', 'gotEnding'];
  // 預覽自己算得出來的條件（和上面 PV_UNKNOWN 合起來 = 遊戲認得的所有條件）
  var PV_KNOWN = ['any', 'not', 'day', 'date', 'weekday', 'month', 'phase', 'loop', 'awakened', 'notAwakened', 'allAwake', 'awakeCount', 'use', 'every'];
  function pvCheck(c, P, day) {
    if (c == null || c === true) return true;
    if (typeof c === 'string') return !!P.other;   // 旗標
    if (Array.isArray(c)) return c.every(function (x) { return pvCheck(x, P, day); });
    if (c.any) { if (!c.any.some(function (x) { return pvCheck(x, P, day); })) return false; }
    if (c.not && pvCheck(c.not, P, day)) return false;
    if (c.day != null && !pvCmp(day, c.day)) return false;
    if (c.date != null) {
      if (Array.isArray(c.date)) { if (day < pvDayOf(c.date[0]) || day > pvDayOf(c.date[1])) return false; }
      else if (pvDayOf(c.date) !== day) return false;
    }
    var d = pvDate(day);
    if (c.weekday != null && [].concat(c.weekday).indexOf(d.getDay()) < 0) return false;
    if (c.month != null && [].concat(c.month).indexOf(d.getMonth() + 1) < 0) return false;
    if (c.phase && [].concat(c.phase).indexOf(P.phase || 'night') < 0) return false;
    if (c.loop != null && !pvCmp(P.loop || 1, c.loop)) return false;
    var aw = P.awake || [], n = ((D().cast || []).length);
    if (c.awakened && ![].concat(c.awakened).every(function (id) { return aw.indexOf(id) >= 0; })) return false;
    if (c.notAwakened && [].concat(c.notAwakened).some(function (id) { return aw.indexOf(id) >= 0; })) return false;
    if (c.allAwake != null && (aw.length >= n && n > 0) !== !!c.allAwake) return false;
    if (c.awakeCount != null && !pvCmp(aw.length, c.awakeCount)) return false;
    // 要玩了才知道的條件
    // 命名條件：照它的內容判斷
    if (c.use != null && ![].concat(c.use).every(function (id) { var d = (D().conds || {})[id]; return !!d && pvCheck(d['if'], P, day); })) return false;
    // 要玩了才知道的條件（遊戲 js/game.js 的 check 有新的條件時，要加在這裡；tools/check-game.js 會檢查有沒有漏）
    var unknown = PV_UNKNOWN
      .some(function (k) { return c[k] != null; });
    if (unknown && !P.other) return false;
    return true;
  }
  // 遊戲裡的 GAME（給引擎、SORT 的畫面用）；沒有設定預覽 = null（全部看得到）
  function pvGame() {
    var P = pv();
    if (!P || !P.date) return null;
    var day = pvDayFromISO(P.date);
    return {
      day: day, phase: P.phase || 'night',
      date: function (dd) { return pvDate(dd || day); },
      clock: function () { var t = new Date(pvDate(day)), hm = { morning: [7, 30], afterschool: [16, 30], night: [22, 0] }[P.phase || 'night']; t.setHours(hm[0], hm[1]); return t; },
      dayOf: pvDayOf,
      check: function (c) { return pvCheck(c, P, day); },
      unlocked: function (o) {
        if (!o || typeof o !== 'object') return true;
        if (o.from != null && day < pvDayOf(o.from)) return false;
        if (o.until != null && day >= pvDayOf(o.until)) return false;   // 那天起消失
        return !o.if || pvCheck(o.if, P, day);
      }
    };
  }
  // SORT 的一筆在預覽的那天看不看得到（from ＋ 其他遊戲欄位裡的 if）
  // 哪天起看得到：有寫「出現日期」照它；沒寫的貼文、照片、備忘錄 = 發文日期那天（在遊戲期間內才算；和遊戲的 sort-merge.js 一樣）
  function fromOf(it) {
    var f = it.from || (it.raw || {}).from; if (f) return f;
    var G = D().game || {}, d = it.dateISO || '';
    return /^(ig|x|photos|notes|kakao)$/.test(it.app) && G.startDate && G.endDate && d > String(G.startDate) && d <= String(G.endDate) ? d.slice(5) : undefined;
  }
  // 留言、回覆：自己的日期比貼文晚 → 那天起才看得到（和遊戲一樣）
  function cmtShows(c, it) { var g = pvGame(); return !g || !c.dateISO || c.dateISO <= (it.dateISO || '') || g.unlocked({ from: fromOf({ app: 'ig', dateISO: c.dateISO }) }); }
  function pvShows(it) {
    var g = pvGame();
    if (!g || !it) return true;
    return g.unlocked({ from: fromOf(it), until: (it.raw || {}).until, if: (it.raw || {}).if });
  }
  function pvLabel() {
    var P = pv();
    if (!P || !P.date) return '預覽：全部';
    var p = P.date.split('-');
    return '預覽：' + (+p[1]) + '/' + (+p[2]) + ' ' + ({ morning: '早上', afterschool: '放學', night: '晚上' }[P.phase || 'night']) + ((P.loop || 1) > 1 ? ' 第' + P.loop + '輪' : '');
  }
  function pvPick() {
    var P = pv() || {}, cast = D().cast || [];
    var G = D().game || {};
    A.ask('預覽遊戲裡的某一天', [
      { key: 'date', label: '日期（不填 = 遊戲最後一天 ' + String(G.endDate || '').replace(/^\d+-0?(\d+)-0?(\d+)$/, '$1/$2') + '）', type: 'date', value: P.def ? '' : P.date || '', hint: '學年：' + (G.startDate || '') + ' ～ ' + (G.endDate || '') },
      { key: 'phase', label: '時段', type: 'select', value: P.phase || 'night', options: [['morning', '早上'], ['afterschool', '放學'], ['night', '晚上']] },
      { key: 'loop', label: '第幾輪（時間循環）', type: 'number', value: P.loop || 1 },
    ].concat(cast.map(function (c) { return { key: 'aw_' + c.id, label: (c.short || c.name) + '已經覺醒', type: 'check', value: (P.awake || []).indexOf(c.id) >= 0 }; })).concat([
      { key: 'other', label: '旗標、好感度、日程次數、戀人等要玩了才知道的條件：當作成立', type: 'check', value: P.other !== false }
    ]), '預覽').then(function (v) {
      if (!v) return;
      var aw = cast.filter(function (c) { return v['aw_' + c.id]; }).map(function (c) { return c.id; });
      if (!v.date && v.phase === 'night' && (+v.loop || 1) === 1 && !aw.length && v.other) { A.LS.set(PV_KEY(), null); }
      else A.LS.set(PV_KEY(), { date: v.date || String(G.endDate || ''), phase: v.phase, loop: Math.max(1, +v.loop || 1), awake: aw, other: v.other });
      render();
    });
  }

  /* ---------------- 上方工具列 ---------------- */
  function pvButton() {
    var btn = document.getElementById('btn-pv'), grp = document.getElementById('pv-group'); if (!btn) return;
    var show = S.mode === 'sim' && !!(S.g[game] && D().game);
    grp.hidden = true;   // 預覽日期改在上面的日期列（手機的狀態列也可以點）
    paintSbTime(); paintDbar();
    var hasDate = !!(pv() && pv().date);
    document.getElementById('btn-pv-prev').hidden = document.getElementById('btn-pv-next').hidden = !hasDate;
    if (show) { var on = !!(pv() && pv().date); btn.textContent = on ? pvLabel().replace(/^預覽：/, '') : '預覽日期'; btn.title = on ? pvLabel() + '（點一下換日期）' : '選遊戲裡的某一天來預覽'; btn.classList.toggle('on', on); }
  }
  // 手機上面的日期列：‹ 9/3（三）第 3 天 › ＋ 早上／放學／晚上
  function paintDbar() {
    var el = document.getElementById('sim-dbar'); if (!el) return;
    var P = pv(), on = S.mode === 'sim' && !!(P && P.date && D().game);
    el.hidden = !on; if (!on) return;
    var p = P.date.split('-'), d = new Date(+p[0], p[1] - 1, +p[2]), day = pvDayFromISO(P.date), ph = P.phase || 'night';
    el.innerHTML = '<div class="dpill"><button type="button" data-db="prev" aria-label="前一天">‹</button><button type="button" class="dp-d" data-db="pick"><b>' + (+p[1]) + '/' + (+p[2]) + '（' + '日一二三四五六'[d.getDay()] + '）</b><small>' + (day >= 1 ? '第 ' + day + ' 天' : '開學前') + ((P.loop || 1) > 1 ? '・第 ' + P.loop + ' 輪' : '') + '</small></button><button type="button" data-db="next" aria-label="後一天">›</button></div>' +
      '<div class="dseg">' + [['morning', '早上'], ['afterschool', '放學'], ['night', '晚上']].map(function (x) { return '<button type="button" data-db="ph" data-ph="' + x[0] + '"' + (x[0] === ph ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  }
  document.getElementById('sim-dbar').addEventListener('click', function (e) {
    var b = e.target.closest('[data-db]'); if (!b) return;
    var w = b.dataset.db;
    if (w === 'prev') pvShift(-1); else if (w === 'next') pvShift(1); else if (w === 'pick') pvPick();
    else if (w === 'ph') { var P = pv(); if (!P) return; P = A.clone(P); delete P.def; P.phase = b.dataset.ph; A.LS.set(PV_KEY(), P); render(); }
  });
  // 狀態列的時間：選了預覽日期 → 顯示那天（‹ › 換前一天／後一天）；點一下 = 選日期
  function paintSbTime() {
    var el = doc && doc.querySelector('.sb-time'); if (!el) return;
    var P = pv(), on = !!(P && P.date && D().game);
    if (on) { var p = P.date.split('-'), d = new Date(+p[0], p[1] - 1, +p[2]); el.innerHTML = '<span class="sb-pv" data-sb="pick">' + (+p[1]) + '/' + (+p[2]) + '（' + '日一二三四五六'[d.getDay()] + '）' + ({ morning: '早上', afterschool: '放學', night: '晚上' }[P.phase || 'night']) + ((P.loop || 1) > 1 ? ' 第' + P.loop + '輪' : '') + '</span>'; el.title = '點日期換一天'; }
    else { var n = new Date(); el.innerHTML = '<span data-sb="pick">' + n.getHours() + ':' + A.pad(n.getMinutes()) + '</span>' + (D().game ? '<span class="sb-car" data-sb="pick">▼</span>' : ''); el.title = '點這裡選遊戲裡的某一天來預覽'; }
  }
  function setCtx(title, actions) {
    var b = '';
    pvButton();
    ctxActions = actions || [];
    // 新增的按鈕有兩個以上：合成一顆「＋ 新增」，點了選要加什麼
    var plus = ctxActions.filter(function (a) { return /^＋/.test(a.label); });
    if (plus.length >= 2) {
      var at = ctxActions.indexOf(plus[0]);
      ctxActions = ctxActions.filter(function (a) { return plus.indexOf(a) < 0; });
      ctxActions.splice(Math.min(at, ctxActions.length), 0, { label: '＋ 新增', primary: true, fn: function () {
        A.menu('要加什麼', plus.map(function (a, i) { return { label: a.label.replace(/^＋\s*(新增)?/, ''), value: String(i) }; })).then(function (i) { if (i != null) plus[+i].fn(); });
      } });
    }
    // 這個 App 有問題（檢查找到的）：最前面一顆紅色的「⚠ 幾個問題」
    var PG = window.SORT_GRAPH, here = V.page === 'eng' ? engApp() : null, pr = here && PG && PG.probsAt ? PG.probsAt(game, here) : [];
    if (pr.length) ctxActions.unshift({ label: '⚠ ' + pr.length + ' 個問題', danger: true, fn: function () { PG.showProbs(game, here); } });
    b += ctxActions.map(function (a, i) { return '<button class="cx-act' + (a.primary ? ' primary' : '') + (a.danger ? ' danger' : '') + '" data-cxi="' + i + '">' + esc(a.label) + '</button>'; }).join('');
    ctxbar.innerHTML = b;
    ctxbar.hidden = !ctxActions.length;   // 沒有按鈕就整列不顯示（不放說明文字）
    ctxbar.scrollLeft = 0;
  }
  var ctxActions = [];
  ctxbar.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cx === 'back') back();
    else if (b.dataset.cx === 'home') home();
    else if (b.dataset.cx === 'pv') pvPick();
    else if (b.dataset.cxi) { var a = ctxActions[+b.dataset.cxi]; if (a) a.fn(); }
  });
  function itemActions(id) {
    if (!item(id)) return [];
    return [{ label: '這一筆…', fn: function () { itemMenu(id, true); } }];
  }
  // IG／X 的設定集中成一個選單：這個帳號的東西＋所有帳號共用的（成員回應）
  function igMenu(acc, fromHome) {
    var g = igAcc(acc) || { username: acc, story: [] }, n = (g.story || []).length;
    A.menu('IG 設定', [
      { head: '@' + acc },
      { label: '改帳號資料', value: 'acc' },
      { label: '＋ 限時動態' + (n ? '（已有 ' + n + ' 則）' : ''), value: 'story' },
      { label: '＋ 精選動態', value: 'hl' },
      n ? { label: '典藏的限動', value: 'arch' } : null,
      fromHome ? { label: '打開個人檔案', value: 'prof' } : null,
      { head: '所有帳號' },
      { label: '成員回應玩家' + reactCount('ig'), value: 'react' }
    ].filter(Boolean)).then(function (v) {
      if (v === 'acc') editAccount('ig', acc);
      if (v === 'story') igStory(acc);
      if (v === 'hl') igHlAdd(acc);
      if (v === 'arch') go('ig-archive', { acc: acc });
      if (v === 'prof') go('ig-profile', { acc: acc });
      if (v === 'react') reactMenu('ig');
    });
  }
  function xMenu(handle) {
    A.menu('X 設定', [
      handle ? { head: '@' + handle } : null,
      handle ? { label: '改帳號資料', value: 'acc' } : null,
      handle ? { label: '換封面', value: 'banner' } : null,
      { head: '所有帳號' },
      { label: '成員回應玩家' + reactCount('x'), value: 'react' }
    ].filter(Boolean)).then(function (v) {
      if (v === 'acc') editAccount('x', handle);
      if (v === 'banner') accBanner(handle);
      if (v === 'react') reactMenu('x');
    });
  }
  /* ---- 成員回應（data.js 的 reactions，遊戲 js/react.js）：玩家在 IG 留言、X 回覆、自己發文 → 成員回覆／按讚 ---- */
  var REACT_ON = { ig: [['igComment', '玩家在貼文底下留言'], ['igPost', '玩家自己發貼文']], x: [['xReply', '玩家回覆貼文'], ['xPost', '玩家自己發貼文']] };
  function reactList(app) {
    var ons = REACT_ON[app].map(function (o) { return o[0]; }), L = (D().reactions || []);
    return L.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return x.r && ons.indexOf(x.r.on) >= 0; });
  }
  function reactCount(app) { var n = reactList(app).length; return n ? '（' + n + '）' : ''; }
  function reactName(r) {
    var on = (REACT_ON.ig.concat(REACT_ON.x).filter(function (o) { return o[0] === r.on; })[0] || ['', ''])[1];
    var kw = [].concat(r.keywords || []).filter(Boolean);
    return on + (r.owner ? '（@' + r.owner + ' 的貼文）' : '') + (kw.length ? '，寫到「' + kw.join('／') + '」' : '');
  }
  function reactMenu(app) {
    var SS = window.SORT_STORY; if (!SS) return;
    Promise.resolve(SS.load(game)).then(function () {
      var L = reactList(app);
      A.menu((app === 'ig' ? 'IG' : 'X') + '：成員回應玩家', [{ label: '＋ 新增成員回應', value: 'new' }].concat(L.map(function (x) {
        var r = x.r; return { label: reactName(r), value: String(x.i), hint: '@' + r.by + (r.text ? ' 回「' + String(r.text).slice(0, 16) + '」' : '') + (r.like ? (r.text ? '＋' : ' ') + '按讚' : '') + (r.if ? '・有條件' : '') + (r.repeat ? '・每次' : '・只一次') };
      }))).then(function (v) {
        if (v == null) return;
        if (v === 'new') { reactEdit(app, null); return; }
        var i = +v, r = (D().reactions || [])[i];
        A.menu(reactName(r), [
          { label: '修改', value: 'edit' },
          { label: '條件：' + (r.if ? SS.kk.condSummary(game, r.if) : '不限'), value: 'cond' },
          { label: '刪除', value: 'del', danger: true }
        ]).then(function (w) {
          if (w === 'edit') reactEdit(app, i);
          if (w === 'cond') Promise.resolve(SS.kk.condEdit(game, r.if)).then(function (c) {
            if (c === null) return;
            var o = A.clone(r); if (c === undefined) delete o.if; else o.if = c;
            memSet(game, [{ path: ['reactions', i], value: o, pretty: true }], '成員回應').then(function (ok) { if (ok) { A.toast('存成草稿了'); render(); } });
          });
          if (w === 'del') A.confirmPop('刪掉這個成員回應？', '刪除', true).then(function (y) {
            if (y) memSet(game, [{ path: ['reactions', i], remove: true }], '成員回應').then(function (ok) { if (ok) { A.toast('刪掉了（存成草稿）'); render(); } });
          });
        });
      });
    });
  }
  function reactEdit(app, i) {
    var SS = window.SORT_STORY, r0 = i == null ? {} : (D().reactions || [])[i] || {};
    var accs = A.accountsFor(app, game).map(function (a) { return [a.id, '@' + a.id + (a.name ? ' ' + a.name : '')]; });
    var meId = app === 'ig' ? igDefault() : xD().me;
    var others = accs.filter(function (a) { return a[0] !== meId; });
    if (!others.length) { A.toast('找不到帳號'); return; }
    A.ask(i == null ? '新增成員回應' : '修改成員回應', [
      { key: 'on', label: '什麼時候', type: 'chips', value: r0.on || REACT_ON[app][0][0], options: REACT_ON[app] },
      { key: 'owner', label: '在誰的貼文底下（玩家發貼文時不用選）', type: 'select', value: r0.owner || '', options: [['', '誰的貼文都算']].concat(others) },
      { key: 'k', label: '玩家寫到這些字才算（用「、」分開；空著 = 寫什麼都算）', value: [].concat(r0.keywords || []).join('、') },
      { key: 'by', label: '誰回應', type: 'select', value: r0.by || others[0][0], options: others },
      { key: 't', label: '回覆的內容（{name} = 玩家的名字；空著 = 只按讚）', type: 'textarea', value: r0.text || '' },
      { key: 'like', type: 'check', label: '順便按讚', value: i == null ? true : !!r0.like },
      { key: 'wait', label: '過幾秒才出現', type: 'number', value: r0.wait != null ? r0.wait : 20 },
      { key: 'rep', type: 'check', label: '每次都會（不勾 = 只會一次）', value: !!r0.repeat }
    ], i == null ? '下一步' : '存起來').then(function (a) {
      if (!a) return;
      if (!a.t.trim() && !a.like) { A.toast('要寫回覆或勾「順便按讚」'); return; }
      var o = { id: r0.id || 're_' + Date.now().toString(36), on: a.on };
      if (a.owner && /Comment|Reply/.test(a.on)) o.owner = a.owner;
      var ks = a.k.split(/[、,，\n]/).map(function (x) { return x.trim(); }).filter(Boolean); if (ks.length) o.keywords = ks;
      if (r0.if) o.if = r0.if;
      if (a.rep) o.repeat = true;
      o.by = a.by; if (a.t.trim()) o.text = a.t.trim(); if (a.like) o.like = true;
      if (+a.wait !== 20 && a.wait !== '') o.wait = +a.wait;
      ['effects', 'flag'].forEach(function (k) { if (r0[k] != null) o[k] = r0[k]; });
      function save(o2) {
        var list = D().reactions, e = i != null ? { path: ['reactions', i], value: o2, pretty: true } : list ? { path: ['reactions'], push: o2 } : { path: ['reactions'], value: [o2], pretty: true };
        memSet(game, [e], '成員回應').then(function (ok) { if (ok) { A.toast((i == null ? '已新增' : '已修改') + '：' + reactName(o2) + '（存成草稿）', 3500); render(); } });
      }
      if (i != null) { save(o); return; }
      A.toast('最後一步：要不要設條件（例如好感度、日期）？不用就直接按完成', 4000);
      Promise.resolve(SS.kk.condEdit(game, undefined)).then(function (c) { if (c === null) return; if (c !== undefined) o.if = c; save(o); });
    });
  }
  // 消失日期：raw.until = "03-01"（那天起遊戲裡就看不到；相簿的照片連「最近刪除」也沒有）
  function untilText(it) { var u = String((it.raw || {}).until || ''); return u ? (+u.slice(0, 2)) + '/' + (+u.slice(3)) + ' 起' : ''; }
  function itemUntil(id) {
    var it = item(id); if (!it) return;
    var u = (it.raw || {}).until, iso = u ? kkISO(String(u)) : '';
    A.ask('某天起消失', [{ key: 'd', label: '從哪一天開始遊戲裡看不到（清空 = 不會消失）', type: 'date', value: iso }]).then(function (r) {
      if (!r) return;
      edit(id, function (x) { x.raw = Object.assign({}, x.raw || {}); if (r.d) x.raw.until = mdOfISO(r.d); else delete x.raw.until; });
      A.toast(r.d ? (+r.d.slice(5, 7)) + '/' + (+r.d.slice(8)) + ' 起消失（存成草稿）' : '不會消失了（存成草稿）', 3000);
    });
  }
  // 出現條件：好感度、兩人關係、日期、旗標、覺醒…（存在 raw.if，遊戲照這個決定看不看得到）
  function itemCond(id) {
    var it = item(id), SS = window.SORT_STORY; if (!it || !SS) return;
    var c0 = (it.raw || {}).if;
    Promise.resolve(SS.kk.condEdit(game, c0)).then(function (c) {
      if (c === null) return;
      edit(id, function (x) {
        x.raw = Object.assign({}, x.raw || {});
        if (c === undefined) delete x.raw.if; else x.raw.if = c;
      });
      A.toast(c === undefined ? '已拿掉條件' : '條件：' + SS.kk.condSummary(game, c), 3500);
    });
  }
  function delItem(id, goBack) {
    var it = item(id); if (!it) return;
    A.confirmPop('刪除這一筆？' + (A.isNewItem && A.isNewItem(game, id) ? '' : '（送出後遊戲裡就會拿掉）'), '刪除', true).then(function (ok) {
      if (!ok) return;
      A.removeItem(game, id);
      if (goBack) back(); else render();
      A.toast('已刪除，按「送出」後遊戲裡才會拿掉');
    });
  }

  /* ---------------- 上滑回主畫面（和遊戲一樣：從最下面往上滑；電腦拖底部的橫條） ---------------- */
  function swipeHome() {
    var zone = doc.getElementById('home-gesture'), startY = null, dy = 0, appEl = null, touchId = null, EDGE = 80;
    function drag(y) {
      dy = Math.min(0, y - startY);
      var sc = Math.max(0.6, 1 + dy / 900);
      appEl.style.transform = 'translateY(' + dy * 0.6 + 'px) scale(' + sc + ')';
      appEl.style.borderRadius = Math.min(40, -dy / 3) + 'px';
    }
    function begin(y) {
      if (V.page === 'home') return false;
      appEl = doc.querySelector('.app.open'); if (!appEl) return false;
      startY = y; dy = 0; return true;
    }
    function finish() {
      if (startY === null) return;
      var go = dy < -45, el = appEl;
      el.classList.remove('dragging'); el.style.borderRadius = ''; el.style.transform = '';
      startY = null; appEl = null; touchId = null;
      if (go) { lpCancel(); home(); }
    }
    doc.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      var t = e.touches[0], ph = doc.getElementById('phone'), r = ph ? ph.getBoundingClientRect() : null;
      if (!r || t.clientY < r.bottom - EDGE) return;
      if (begin(t.clientY)) touchId = t.identifier;
    }, { passive: true });
    doc.addEventListener('touchmove', function (e) {
      if (touchId === null) return;
      var t = [].filter.call(e.changedTouches, function (x) { return x.identifier === touchId; })[0];
      if (t && t.clientY - startY < -10) { lpCancel(); appEl.classList.add('dragging'); drag(t.clientY); }
    }, { passive: true });
    doc.addEventListener('touchend', function () { if (touchId !== null) finish(); });
    doc.addEventListener('touchcancel', function () { if (touchId !== null) finish(); });
    zone.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || !begin(e.clientY)) return;
      appEl.classList.add('dragging'); zone.setPointerCapture(e.pointerId);
    });
    zone.addEventListener('pointermove', function (e) { if (startY !== null && touchId === null) drag(e.clientY); });
    zone.addEventListener('pointerup', function () { if (touchId === null) finish(); });
    zone.addEventListener('pointercancel', function () { if (touchId === null) finish(); });
  }

  /* ---------------- 長按（電腦：按右鍵）：刪除、改成草稿 ---------------- */
  var lp = null, lpAt = 0, lpHeld = false;
  function lpTarget(t) {
    if (!t || !t.closest) return null;
    var el;
    if ((el = t.closest('[data-s=igcmt]')) && curIt()) return { el: el, kind: 'igcmt' };
    if ((el = t.closest('[data-s=igrep]')) && curIt()) return { el: el, kind: 'igrep' };
    if ((el = t.closest('[data-s=xrep]'))) { var tw = xTweet(V.p.id); if (tw && tw.it) return { el: el, kind: 'xrep' }; }
    if ((el = t.closest('[data-s=kkstory]'))) return { el: el, kind: 'kkstory' };
    if (V.page === 'home' && (el = t.closest('[data-s=open][data-app]'))) return { el: el, kind: 'app', id: el.dataset.app };
    if ((el = t.closest('[data-s=igpost]')) && /^s:/.test(el.dataset.k)) return { el: el, kind: 'item', id: el.dataset.k.slice(2) };
    if ((el = t.closest('[data-s=xopen]')) && /^s:/.test(el.dataset.id)) return { el: el, kind: 'item', id: el.dataset.id.slice(2) };
    if (V.page === 'ig-post' && (el = t.closest('.ig-car-wrap')) && curIt()) return { el: el, kind: 'item', id: curIt().id };
    if (V.page === 'x-tweet' && (el = t.closest('.x-detail'))) { var t2 = xTweet(V.p.id); if (t2 && t2.it) return { el: el, kind: 'item', id: t2.it.id }; }
    if (V.page === 'eng') {
      var a = t.closest('a[href]'), h = a ? a.getAttribute('href') : '', m;
      if ((m = /^#\/photos\/view\/[^/]+\/(\d+)$/.exec(h))) { var ph = (engData().photos.photos || [])[+m[1]]; if (ph && ph._sort) return { el: a, kind: 'item', id: ph._sort.id }; }
      if ((m = /^#\/notes\/n\/(.+)$/.exec(h))) { var nid = decodeURIComponent(m[1]); if (nid.indexOf('sort_') === 0 && item(nid.slice(5))) return { el: a, kind: 'item', id: nid.slice(5) }; }
      if (t.closest('.pt-view, .pt-viewer, #pt-view') && ENG.photos) { var cur = ENG.photos.api.current(); if (cur && cur.p && cur.p._sort) return { el: t, kind: 'item', id: cur.p._sort.id, page: true }; }
    }
    return null;
  }
  function lpStart(e) {
    if (e.pointerType === 'mouse') return;   // 電腦用右鍵
    var t = lpTarget(e.target); if (!t) return;
    lp = { t: t, x: e.clientX, y: e.clientY };
    lp.timer = setTimeout(function () {
      var x = lp; lp = null; if (!x) return;
      lpAt = Date.now();
      if (x.t.kind === 'kkstory' && dragArm(x.t, x.x, x.y)) return;   // 聊天訊息：先等看看要不要拖
      lpHeld = true; A.holdPop(true); longPress(x.t);
    }, 480);
  }
  /* ---------------- KakaoTalk：長按訊息後拖到新的位置（同一段裡）；長按放開沒動 = 原本的選單 ---------------- */
  var drag = null;
  function dragUnit(el) {
    if (!el) return null;
    if (el.matches('[data-s=kkstory]')) { var p = el.dataset.p; if (!/^\d+$/.test(p)) return null; return { type: 'story', group: el.dataset.k, from: +p }; }
    return null;
  }
  // 同一段裡可以放的位置：每一則訊息（選項、回覆算它那一步）
  function dropSlots(u) {
    var sel = '[data-s=kkstory][data-k="' + u.group + '"]';
    return [].map.call(doc.querySelectorAll(sel), function (el) {
      var idx = /^b\./.test(el.dataset.p) ? -1 : +el.dataset.p.split('.')[0];
      return { el: el, idx: idx };
    }).filter(function (x) { return x.idx >= 0; });
  }
  function dragArm(t, x, y) {
    var u = dragUnit(t.el); if (!u) return false;
    drag = { t: t, u: u, el: t.el, x: x, y: y, moved: false };
    t.el.classList.add('sort-armed');
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    return true;
  }
  function dragMove(x, y) {
    if (!drag) return;
    if (!drag.moved && Math.abs(x - drag.x) + Math.abs(y - drag.y) < 8) return;
    if (!drag.moved) {
      drag.moved = true;
      var r = drag.el.getBoundingClientRect(), g = drag.el.cloneNode(true);
      g.className += ' sort-ghost'; g.removeAttribute('data-s');
      g.style.cssText = 'position:fixed;left:' + r.left + 'px;width:' + r.width + 'px;top:' + r.top + 'px;z-index:999;pointer-events:none;opacity:.92';
      doc.body.appendChild(g); drag.ghost = g; drag.dy = y - r.top;
      drag.el.style.opacity = '.3';
    }
    drag.ghost.style.top = (y - drag.dy) + 'px';
    // 找放的位置：手指在哪一則的上半部 → 放在它前面
    var slots = dropSlots(drag.u), to = null;
    slots.forEach(function (s) { s.el.classList.remove('sort-drop-before', 'sort-drop-after'); });
    for (var i = 0; i < slots.length; i++) { var rr = slots[i].el.getBoundingClientRect(); if (y < rr.top + rr.height / 2) { to = slots[i]; break; } }
    if (to) { to.el.classList.add('sort-drop-before'); drag.to = to.idx; }
    else if (slots.length) { slots[slots.length - 1].el.classList.add('sort-drop-after'); drag.to = slots[slots.length - 1].idx + 1; }
    // 拖到上下邊緣：聊天室跟著捲
    var box = $('#kk-msgs');
    if (box) { var br = box.getBoundingClientRect(); if (y < br.top + 40) box.scrollTop -= 12; else if (y > br.bottom - 40) box.scrollTop += 12; }
  }
  function dragEnd() {
    if (!drag) return;
    var d = drag; drag = null;
    d.el.classList.remove('sort-armed'); d.el.style.opacity = '';
    doc.querySelectorAll('.sort-drop-before, .sort-drop-after').forEach(function (x) { x.classList.remove('sort-drop-before', 'sort-drop-after'); });
    if (d.ghost) d.ghost.remove();
    lpAt = Date.now();
    if (!d.moved) { lpHeld = true; A.holdPop(true); longPress(d.t); A.holdPop(false); lpHeld = false; return; }   // 沒拖 = 原本的長按選單
    var from = d.u.from, to = d.to;
    if (to == null || to === from || to === from + 1) return;
    function mv(list) { var x = list.splice(from, 1)[0]; list.splice(to > from ? to - 1 : to, 0, x); }
    kkSave(d.u.group, function (o) { mv(o.steps); });
  }
  // 電腦：滑鼠按住 0.3 秒再拖
  var mouseArm = null;
  function dragMouseDown(e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    var el = e.target.closest && e.target.closest('[data-s=kkstory]'); if (!el || !dragUnit(el)) return;
    var x = e.clientX, y = e.clientY;
    mouseArm = setTimeout(function () { mouseArm = null; dragArm({ el: el, kind: 'kkstory' }, x, y); }, 300);
  }
  function lpCancel(e) {
    if (lpHeld && e && (e.type === 'pointerup' || e.type === 'pointercancel')) { lpHeld = false; A.holdPop(false); }
    if (!lp) return;
    if (e && e.type === 'pointermove' && Math.abs(e.clientX - lp.x) + Math.abs(e.clientY - lp.y) < 10) return;
    clearTimeout(lp.timer); lp = null;
  }
  function lpMenu(e) {
    var t = lpTarget(e.target); if (!t) return;
    e.preventDefault();
    var touch = !!lp || e.pointerType === 'touch', x0 = lp ? lp.x : e.clientX, y0 = lp ? lp.y : e.clientY;
    if (lp) { clearTimeout(lp.timer); lp = null; }
    if (drag || Date.now() - lpAt < 700) return;   // 手機：計時器已經開過選單（或已經準備拖了）
    lpAt = Date.now();
    if (touch && t.kind === 'kkstory' && dragArm(t, x0, y0)) return;   // 手機長按聊天訊息：先等看看要不要拖
    longPress(t);
  }
  function longPress(t) {
    if (t.el && t.el.classList) { t.el.classList.add('sort-lp'); setTimeout(function () { t.el.classList.remove('sort-lp'); }, 300); }
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    if (t.kind === 'igcmt') { HANDLERS.igcmt(t.el, t.el.dataset); return; }
    if (t.kind === 'igrep') { HANDLERS.igrep(t.el, t.el.dataset); return; }
    if (t.kind === 'xrep') { HANDLERS.xrep(t.el, t.el.dataset); return; }
    if (t.kind === 'kkstory') { HANDLERS.kkstory(t.el, t.el.dataset); return; }
    if (t.kind === 'app') { appCard(t.id); return; }
    var it = item(t.id); if (!it) return;
    var here = (V.page === 'ig-post' && curIt() && curIt().id === it.id) || (V.page === 'x-tweet' && /^s:/.test(V.p.id) && V.p.id.slice(2) === it.id) || t.page;
    itemMenu(it.id, here);
  }
  // 分組選單：[['基本', [選項…]], ['條件', […]]…]；空的組不顯示標題
  function groups(gs) {
    var out = [];
    gs.forEach(function (g) { var xs = g[1].filter(Boolean); if (xs.length) out.push.apply(out, [{ head: g[0] }].concat(xs)); });
    return out;
  }
  // 一筆內容的選單（長按、上方「這一筆…」共用）
  function visText(it) {
    var r = it.raw || {}, c = r.if && window.SORT_STORY ? window.SORT_STORY.kk.condSummary(game, r.if) : '';
    return (c || '一直看得到') + (r.until ? '；' + untilText(it) + '消失' : '');
  }
  function itemMenu(id, here) {
    var it = item(id); if (!it) return;
    A.menu(itemTitle(it), groups([
      ['基本', [
        { label: '狀態：' + (A.STATUS_LABEL[it.status] || it.status), value: 'status' },
        { label: it.status === 'draft' ? '改回公開' : '改成草稿（遊戲裡先不顯示）', value: 'draft' }]],
      ['條件', [{ label: '條件：' + visText(it), value: 'vis' }]],
      ['其他', [
        (it.images || []).length && window.SORT_LIB ? { label: '照片移到草稿庫', value: 'lib', hint: '移動，不是複製：貼文裡就沒有這幾張了' } : null,
        { label: '詳細設定', value: 'form' },
        A.histOf && A.histOf(game, it.id).length ? { label: '修改紀錄', value: 'hist' } : null,
        { label: '刪除', value: 'del', danger: true }]]
    ])).then(function (v) {
      if (v === 'lib') window.SORT_LIB.fromItem(game, it.id);
      if (v === 'del') delItem(it.id, here);
      if (v === 'draft') edit(it.id, function (x) { x.status = x.status === 'draft' ? 'public' : 'draft'; });
      if (v === 'status') statusMenu(it.id);
      if (v === 'vis') itemVis(it.id);
      if (v === 'form') A.openEditor(it.id, game);
      if (v === 'hist') A.historyFlow(game, it.id);
    });
  }
  function itemVis(id) {
    var it = item(id); if (!it) return;
    var r = it.raw || {};
    A.menu('條件（出現、消失）', [
      { label: '從什麼時候出現：' + (r.if && window.SORT_STORY ? window.SORT_STORY.kk.condSummary(game, r.if) : '一直都在'), value: 'cond' },
      { label: '哪天起消失：' + (r.until ? untilText(it) : '不會消失'), value: 'until' }
    ]).then(function (v) { if (v === 'cond') itemCond(id); if (v === 'until') itemUntil(id); });
  }
  function itemTitle(it) {
    var t = String(it.text || '').split('\n')[0].slice(0, 24);
    return ({ ig: 'IG 貼文', x: 'X 貼文', photos: '照片', notes: '備忘錄', kakao: '對話' }[it.app] || '這一筆') + (t ? '：' + t : '');
  }

  /* ---------------- 畫面 ---------------- */
  var lastKey = '';
  function render(fresh) {
    if (S.mode !== 'sim') return;
    if (S.game !== game) { game = S.game; hist = []; V = { page: 'home', p: {} }; }
    if (frameGame !== game) { setupFrame(); setCtx('讀取中…'); return; }
    if (!doc) return;
    engCache = null;
    // 整體風格（像素風…）：手機畫面跟著換，和遊戲一樣（其他外觀設定只影響劇情畫面，這裡不套）
    var TH = window.PhoneKit && window.PhoneKit.theme, th0 = D().theme || {}, sk = th0.skin || '', skKey = sk ? sk + JSON.stringify(th0.colors || {}) : '';
    if (TH && doc.documentElement.getAttribute('data-skin') !== skKey) { doc.documentElement.setAttribute('data-skin', skKey); TH.apply(sk ? { skin: sk, colors: th0.colors } : null, doc); }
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
    var icons = (h.icons || h.apps || []), wp = h.wallpaper;
    if (who) { var ph0 = (D().phones || {})[who] || {}, pa = A.phoneApps(ph0); icons = icons.filter(function (a) { return pa.indexOf(a.id) >= 0; }); if (ph0.wallpaper) wp = ph0.wallpaper; }
    el.style.backgroundImage = 'linear-gradient(rgba(0,0,0,.28), rgba(0,0,0,0) 30%), url("' + url(wp || 'images/wallpaper.jpg') + '")';
    // 遊戲主畫面藏起來、還沒出現的 App：這裡淡淡的顯示、標「隱藏」「10/1 起」「有條件」，還是可以打開編輯
    var pg = pvGame();
    el.innerHTML = '<div class="home-grid" style="top:84px">' + icons.map(function (a) {
      var tag = who ? '' : hmTag(a), off = !who && (a.hidden || (pg && !pg.unlocked(a)));   // 成員的手機：勾了的 App 都在
      var nb = window.SORT_GRAPH && window.SORT_GRAPH.probsAt ? window.SORT_GRAPH.probsAt(game, a.id).length : 0;
      return '<a class="app-icon" href="#" data-s="open" data-app="' + esc(a.id) + '"' + (nb ? ' title="' + nb + ' 個問題"' : '') + '>' + (nb ? '<i class="sort-bad">' + nb + '</i>' : '') + '<img src="' + esc(url(a.icon)) + '" alt=""' + (off || (apps.indexOf(a.id) < 0 && !isCA(a.id) && !(a.id === 'settings' && A.GAMES[game].story)) ? ' style="opacity:.45"' : '') + '><span>' + esc(a.label) + (tag ? '（' + esc(tag) + '）' : '') + '</span></a>';
    }).join('') + '</div>';
    var hasPh = (D().cast || []).length && A.GAMES[game].story;
    if (who) setCtx(whoName(who) + ' 的手機：點 App 打開、新增內容（和玩家的手機一樣）', [{ label: '換手機：' + whoName(who), primary: true, fn: pickWho }, { label: '這支手機有哪些 App、桌布、上鎖', fn: function () { if (window.SORT_SET) window.SORT_SET.openSheet(game, 'phones'); } }]);
    else setCtx(A.GAMES[game].name + '：點 App 打開，長按看設定', (icons.length ? [{ label: '主畫面 App：顯示、出現日期、條件', fn: hmMenu }] : []).concat(engPK && engPK.apps.custom ? [{ label: '＋ 新增自訂 App', fn: caNew }] : [], hasPh ? [{ label: '換手機：玩家', fn: pickWho }] : []));
  };

  /* ---- 主畫面 App 的顯示：data.js 的 home.icons[i] 的 hidden、from（"10-01"）、if（條件） ---- */
  function hmTag(a) {
    if (a.hidden) return '隱藏';
    var t = [];
    if (a.from) t.push((+a.from.slice(0, 2)) + '/' + (+a.from.slice(3)) + ' 起');
    if (a.if) t.push('有條件');
    if (a.puzzle) t.push('謎題鎖');
    return t.join('、');
  }
  // 長按主畫面的 App：打開／這個 App 的設定／什麼時候出現在主畫面／看問題
  var APP_SET = { kakao: 'kakao', ig: 'ig', instagram: 'ig', photos: 'apppass', notes: 'apppass' };
  function appCard(id) {
    var icons = (D().home || {}).icons || [], i = -1;
    icons.some(function (a, k) { if (a.id === id) { i = k; return true; } });
    var a = icons[i] || { id: id, label: id }, PG = window.SORT_GRAPH, pr = PG && PG.probsAt ? PG.probsAt(game, id) : [], SET = window.SORT_SET;
    var sec = APP_SET[id], story = A.GAMES[game].story;
    A.menu(a.label + (pr.length ? '・' + pr.length + ' 個問題' : ''), [
      { label: '打開 App', value: 'open' },
      id === 'settings' && SET && story ? { label: '設定 App 會出現的東西', value: 'setapp', hint: '存檔、人物資訊、要顯示哪些區塊' } : null,
      sec && SET && story ? { label: '這個 App 的設定', value: 'sec', hint: (SET.sec(sec) || {}).title || '' } : null,
      i >= 0 ? { label: '什麼時候出現在主畫面', value: 'when', hint: hmTag(a) || '一直顯示' } : null,
      pr.length ? { label: '看問題（' + pr.length + ' 個）', value: 'probs', danger: true } : null
    ].filter(Boolean)).then(function (v) {
      if (v === 'open') HANDLERS.open(null, { app: id });
      if (v === 'setapp') SET.openSheet(game, 'setapp');
      if (v === 'sec') SET.openSheet(game, sec);
      if (v === 'when') hmEdit(i);
      if (v === 'probs') PG.showProbs(game, id);
    });
  }
  function hmMenu() {
    var icons = (D().home || {}).icons || [];
    A.menu('主畫面 App（遊戲裡玩家看到的）', icons.map(function (a, i) {
      return { label: a.label + '：' + (hmTag(a) || '一直顯示'), value: String(i) };
    })).then(function (v) { if (v != null && v !== '') hmEdit(+v); });
  }
  function hmWrite(i, fn, label) {
    var a = A.clone(((D().home || {}).icons || [])[i]); if (!a) return;
    fn(a);
    ptSetData([{ path: ['home', 'icons', i], value: a }], '主畫面 App：' + label, '改好了（存成草稿）');
  }
  function hmEdit(i) {
    var a = ((D().home || {}).icons || [])[i], SS = window.SORT_STORY; if (!a) return;
    A.menu(a.label, [
      { label: a.hidden ? '目前：隱藏 → 改成顯示' : '目前：顯示 → 改成隱藏', value: 'hide' },
      { label: '哪天起出現：' + (a.from ? (+a.from.slice(0, 2)) + '/' + (+a.from.slice(3)) : '一開始就有'), value: 'from' },
      { label: '條件：' + (a.if && SS ? SS.kk.condSummary(game, a.if) : '不限'), value: 'cond' },
      SS && SS.kk.puzzleEdit ? { label: '整個 App 上鎖（謎題鎖）：' + (a.puzzle ? SS.kk.puzzleSummary(game, a.puzzle) : '沒有'), value: 'pz' } : null,
      // 相簿、備忘錄另外有「只鎖一部分」的密碼（隱藏相簿、鎖住的備忘錄）：和整個 App 的鎖放在一起
      (a.id === 'photos' || a.id === 'notes') && window.SORT_SET ? { label: a.id === 'photos' ? '只鎖隱藏相簿：' + ((D().photos || {}).hiddenAlwaysWrong ? '怎麼輸入都錯' : (D().photos || {}).hiddenPasscode ? '密碼 ' + D().photos.hiddenPasscode : '不用密碼') : '只鎖「鎖住的備忘錄」：' + ((D().notes || {}).passcode ? '密碼 ' + D().notes.passcode : '不用密碼'), value: 'part' } : null
    ].filter(Boolean)).then(function (w) {
      if (w === 'part') window.SORT_SET.openSheet(game, 'apppass');
      if (w === 'pz') Promise.resolve(SS.kk.puzzleEdit(game, a.puzzle, a.label + '的謎題鎖')).then(function (pz) {
        if (pz === null) return;
        hmWrite(i, function (x) { if (pz === undefined) delete x.puzzle; else x.puzzle = pz; }, a.label + ' 謎題鎖');
      });
      if (w === 'hide') hmWrite(i, function (x) { if (x.hidden) delete x.hidden; else x.hidden = true; }, a.label + (a.hidden ? ' 顯示' : ' 隱藏'));
      if (w === 'from') A.ask(a.label + '：哪天起出現（空白 = 一開始就有）', [{ key: 'd', label: '日期', type: 'date', past: true, value: isoOfMD(a.from) }]).then(function (v) {
        if (v) hmWrite(i, function (x) { fmFrom(x, v.d, 'from'); }, a.label + ' 出現日期');
      });
      if (w === 'cond' && SS) Promise.resolve(SS.kk.condEdit(game, a.if)).then(function (c) {
        if (c === null) return;
        hmWrite(i, function (x) { if (c === undefined) delete x.if; else x.if = c; }, a.label + ' 條件');
      });
    });
  }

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
    var mine = items('ig').filter(function (x) { return x.account === name; }).map(function (x) { return { k: 's:' + x.id, it: x, at: postAt(x, true) }; });
    var base = (g.posts || []).map(function (p, i) { return { k: 'b:' + name + ':' + i, p: postObj(p), at: postAt(p) }; });
    return byTime(mine.concat(base));
  }
  // 貼文照時間排（新的在前，和真的 App、遊戲的 sort-merge.js 一樣）：SORT 的用日期＋時間；遊戲原本的用 from、date 或 time 裡的「10月3日」；都沒有的放最後
  function postAt(o, sort) {
    if (!o || typeof o !== 'object') return '';
    if (sort) return o.dateISO ? o.dateISO + ' ' + (o.timeHM || '00:00') : '';
    var y0 = +String((D().game || {}).startDate || '2025-09-01').slice(0, 4), p2 = function (n) { return ('0' + n).slice(-2); };
    var f = /^(\d{1,2})-(\d{1,2})$/.exec(o.from || '');
    if (f) return (+f[1] >= 9 ? y0 : y0 + 1) + '-' + p2(f[1]) + '-' + p2(f[2]) + ' 00:00';
    var t = /(?:(\d{4})\s*[年\/.-]\s*)?(\d{1,2})\s*[月\/.-]\s*(\d{1,2})/.exec(String(o.date || '') + ' ' + String(o.time || ''));
    return t ? (t[1] || (+t[2] >= 9 ? y0 : y0 + 1)) + '-' + p2(t[2]) + '-' + p2(t[3]) + ' 00:00' : '';
  }
  function byTime(list) {
    return list.map(function (o, i) { return { o: o, i: i }; }).sort(function (a, b) {
      var x = a.o.at || '', y = b.o.at || '';
      if (x === y) return a.i - b.i; if (!x) return 1; if (!y) return -1; return x < y ? 1 : -1;
    }).map(function (z) { return z.o; });
  }
  function igPostByKey(k) {
    var parts = k.split(':');
    if (parts[0] === 's') { var it = item(parts[1]); return it ? { it: it, owner: it.account } : null; }
    var g = igAcc(parts[1]); if (!g) return null;
    var p = (g.posts || [])[+parts[2]];
    return p != null ? { p: postObj(p), owner: parts[1] } : null;
  }
  // 其他遊戲欄位：只補 SORT 沒設定的（和遊戲的 sort-merge.js 一樣；預覽時 id 用 SORT 的）
  function fillRaw(o, raw) { if (raw) Object.keys(raw).forEach(function (k) { if (k !== 'id' && (o[k] === undefined || o[k] === '')) o[k] = raw[k]; }); return o; }
  // 時間：照預覽的那天自動算（3天前、5小時…）；沒設定預覽 = 顯示日期
  function autoTime(iso, hm, style, fallback) {
    var g = pvGame(), now = g && g.clock ? g.clock() : null;
    if (!iso) return fallback || '';
    return A.relTime(iso, hm, now, style);
  }
  function cmtTime(c, it, style) { return c.dateISO ? autoTime(c.dateISO, c.timeHM, style) : autoTime(it.dateISO, it.timeHM, style, c.time); }
  function sortPostObj(it) {
    return { images: it.images && it.images.length ? it.images : [''], caption: it.text || '', time: autoTime(it.dateISO, it.timeHM, 'ig', it.time), likedBy: it.likedBy ? { name: it.likedBy } : null,
      comments: (it.comments || []).map(function (c) {
        return fillRaw({ user: c.by, text: c.text, time: cmtTime(c, it, 'igc'), _later: !cmtShows(c, it),
          replies: (c.replies || []).map(function (r) { return { _later: !cmtShows({ dateISO: r.dateISO || c.dateISO }, it), user: r.by, text: r.text, time: r.dateISO ? autoTime(r.dateISO, r.timeHM, 'igc') : cmtTime(c, it, 'igc') }; }) }, c.raw);
      }) };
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
      '<div class="ig-top"><a class="ig-ico sort-sthome" href="#" data-s="ighome" aria-label="首頁">' + IG_HOME + '</a><button class="ig-user" data-s="igswitch">' + esc(g.username) + IGI.chevron + '</button>' +
        '<span class="ig-top-r"><a class="ig-ico" href="#" data-s="ignew">' + IGI.plus + '</a></span></div>' +
      '<div class="ig-profile"><button class="ig-avatar' + stRing(g) + '" type="button" data-s="igstory"><img src="' + esc(url(g.avatar)) + '" alt=""></button>' +
        '<div class="ig-right"><div class="ig-name">' + esc(g.name || g.username) + '</div><div class="ig-stats">' +
          '<div><b>' + (g.postsCount != null ? g.postsCount : shown.length) + '</b>' + esc(L.postsLabel || '貼文') + '</div>' +
          '<div><b>' + followers + '</b>' + esc(L.followersLabel || '位粉絲') + '</div>' +
          '<div><b>' + following + '</b>' + esc(L.followingLabel || '追蹤中') + '</div></div></div></div>' +
      ((g.bio || []).length ? '<div class="ig-bio">' + g.bio.map(function (l) { return '<div>' + esc(typeof l === 'string' ? l : (l && l.text) || '') + '</div>'; }).join('') + '</div>' : '') +
      '<div class="ig-btns"><a class="ig-btn-a" href="#">' + esc(L.editProfileLabel || '編輯個人檔案') + '</a><button>' + esc(L.shareProfileLabel || '分享個人檔案') + '</button></div>' +
      (hl.length ? '<div class="ig-hl">' + hl.map(function (h) {
        return '<a class="ig-hl-item" href="#" data-s="ighl" data-i="' + hl.indexOf(h) + '"><span class="ig-hl-img">' + smallImg(h.image || ((h.items || [])[0] || {}).image || '') + '</span><span class="ig-hl-label">' + esc(h.label || '') + '</span></a>';
      }).join('') + '</div>' : '') +
      '<div class="ig-tabs"><button class="active">' + IGI.grid + '</button></div>' +
      (posts.length ? '<div class="ig-grid">' + posts.map(function (x) {
        var po = x.it ? sortPostObj(x.it) : x.p;
        return '<a href="#" data-s="igpost" data-k="' + esc(x.k) + '" class="sort-rel' + (x.it ? ' sort-mine' + (x.it.status === 'trash' ? ' sort-dim' : '') : '') + '">' +
          (isVid(po.images[0]) ? (posterUrl(po.images[0]) ? smallImg(po.images[0]) : '<video src="' + esc(vsrc(url(po.images[0]))) + '"' + VATTR + ' style="width:100%;height:100%;object-fit:cover;display:block"></video>') + '<span class="ig-multi" style="color:#fff;font-size:13px">▶</span>'
            : smallImg(po.images[0]) + (po.images.length > 1 ? '<span class="ig-multi">' + IGI.multi + '</span>' : '')) + badge(x.it, true) + '</a>';
      }).join('') + '</div>' : '<div class="sort-empty">還沒有貼文</div>');
    $('#ig-overlay').innerHTML = '';
    setCtx('點頭貼看限時動態、點精選看精選；右上角新增貼文，點帳號名稱換帳號；長按貼文可以刪除、改成草稿', [{ label: 'IG 設定', fn: function () { igMenu(g.username, false); } }]);
  };
  /* ---- IG、X 帳號資料（遊戲設定檔裡的）：名稱、簡介、鎖帳、封面 → 存成草稿 ---- */
  function accPath(site, app, h) {
    if (app === 'x') { var i = ((site.x || {}).accounts || []).map(function (a) { return a.handle; }).indexOf(h); return i < 0 ? null : ['x', 'accounts', i]; }
    var ig = site.instagram || {}; if (ig.username === h) return ['instagram'];
    var j = (ig.otherAccounts || []).map(function (a) { return a.username; }).indexOf(h); if (j >= 0) return ['instagram', 'otherAccounts', j];
    var k = (ig.searchOnlyAccounts || []).map(function (a) { return a.username; }).indexOf(h); if (k >= 0) return ['instagram', 'searchOnlyAccounts', k];
    return null;
  }
  function withAcc(app, h, fn) {
    var SS = window.SORT_STORY; if (!SS) return;
    Promise.resolve(SS.load(game)).then(function () {
      var site = SS.dataSite(game), path = site && accPath(site, app, h);
      if (!path) { A.toast('遊戲設定檔裡找不到這個帳號'); return; }
      var a = path.reduce(function (o, k) { return o[k]; }, site);
      fn(a, path, SS);
    });
  }
  function editAccount(app, h) {
    withAcc(app, h, function (a, path, SS) {
      var bio = a.bio, lines = Array.isArray(bio) ? bio.map(function (l) { return typeof l === 'string' ? l : (l && l.text) || ''; }) : String(bio || '').split('\n');
      var lockKey = app === 'x' ? 'protected' : 'private';
      var hasSpecial = Array.isArray(bio) && bio.some(function (l) { return l && typeof l === 'object' && Object.keys(l).some(function (k) { return k !== 'text'; }); });
      A.ask((app === 'x' ? 'X' : 'IG') + ' @' + h + ' 的帳號資料', [
        { key: 'name', label: '名稱（成員帳號不填 = 用成員的名字）', value: a.name || '' },
        { key: 'bio', label: '簡介（一行一句）' + (hasSpecial ? '：有幾行設了出現日期或覺醒線索，改字會保留那些設定' : ''), type: 'textarea', value: lines.join('\n') },
        { key: 'lock', label: app === 'x' ? '鎖帳（玩家要先跟隨才看得到貼文）' : '私人帳號（沒追蹤看不到貼文）', type: 'check', value: !!a[lockKey] }
      ], '存起來').then(function (v) {
        if (!v) return;
        var edits = [];
        if ((v.name || '') !== (a.name || '')) edits.push({ path: path.concat('name'), value: v.name });
        var nl = v.bio.replace(/\r/g, '').split('\n');
        if (nl.join('\n') !== lines.join('\n')) {
          var nb;
          if (Array.isArray(bio)) nb = nl.filter(function (l, i) { return l !== '' || i < bio.length; }).map(function (l, i) { var o = bio[i]; return o && typeof o === 'object' ? Object.assign({}, o, { text: l }) : l; });
          else nb = app === 'ig' ? nl.filter(Boolean) : nl.join('\n');
          edits.push({ path: path.concat('bio'), value: nb });
        }
        if (!!v.lock !== !!a[lockKey]) edits.push({ path: path.concat(lockKey), value: !!v.lock });
        if (!edits.length) return;
        memSet(game, edits, (app === 'x' ? 'X' : 'IG') + ' @' + h + ' 的帳號資料').then(function (ok) { if (ok) { A.toast('存成草稿了'); render(); } });
      });
    });
  }
  // IG 限時動態（頭像的彩色圈）、精選動態（頭像下面的圓圈）：存在遊戲設定檔的帳號裡
  function mdWord(iso) { var p = String(iso).split('-'); return (+p[1]) + '月' + (+p[2]) + '日'; }
  function igStory(h) {
    withAcc('ig', h, function (a, path, SS) {
      var list = a.story || [];
      A.menu('@' + h + ' 的限時動態', [{ label: '＋ 新增限時動態', value: 'add' }].concat(list.map(function (st, i) { return { label: '第 ' + (i + 1) + ' 則' + (st.time ? '・' + st.time : '') + (st.hm ? ' ' + st.hm : ''), value: 'x' + i, hint: (stLive(st) ? '現在在限動列・' : '') + '點了打開來看、編輯' }; }))).then(function (v) {
        if (!v) return;
        if (v === 'add') {
          var fromPhone = function () { return A.pickMedia(game, 'igstory_' + h, { video: true }).then(function (ms) { return (ms || []).map(function (m) { return m.path; }); }); };
          // 草稿庫有照片／影片：先問要不要用
          (window.SORT_LIB && window.SORT_LIB.hasPhotos(game, true) ? window.SORT_LIB.choose(game, true, true).then(function (r) { return Array.isArray(r) ? r : r === null ? [] : fromPhone(); }) : fromPhone())
            .then(function (ps) { igStoryAdd(h, ps); });
          return;
        }
        go('ig-story', { acc: h, i: +v.slice(1) });
      });
    });
  }
  // 新增限時動態：ps = 照片／影片路徑（從手機選的、或草稿庫移過來的）；onSaved = 存好後（草稿庫用來拿掉移走的）
  function igStoryAdd(h, ps, onSaved) {
    if (!ps || !ps.length) return;
    withAcc('ig', h, function (a, path, SS) {
      A.ask('限時動態', [{ key: 'd', label: '哪天發的', type: 'date', value: defISO(), past: true }, { key: 't', label: '幾點發的（從這時候起在限動列 24 小時）', type: 'time', value: '' }], '加上去').then(function (r) {
        if (!r || !r.d) return;
        var n0 = (a.story || []).length;
        var edits = ps.map(function (src) { var o = stDated({ image: src }, r.d); if (r.t) o.hm = r.t; return { path: path.concat('story'), push: o }; });
        if (!Array.isArray(a.story)) edits.unshift({ path: path.concat('story'), value: [] });
        memSet(game, edits, 'IG @' + h + ' 的限時動態').then(function (ok) { if (ok) { if (onSaved) onSaved(); A.toast('限時動態存成草稿了：點上面「編輯這則」可以加按讚的人、留言、放進精選'); toSim(); go('ig-story', { acc: h, i: n0 }); } });
      });
    });
  }
  function igHlAdd(h) {
    withAcc('ig', h, function (a, path, SS) {
      var fromArch = (a.story || []).length ? A.menu('新的精選：放什麼？', [{ label: '從典藏選（已發的限動）', value: 'arch' }, { label: '選新的照片', value: 'new' }]) : Promise.resolve('new');
      fromArch.then(function (v) {
        if (v === 'arch') stPickArch(a, '新的精選：選限動', null).then(function (picked) {
          if (!picked.length) return;
          A.ask('新的精選動態', [{ key: 'l', label: '名稱（頭像下面的字）', value: '' }], '加上去').then(function (r) {
            if (!r) return;
            var edits = []; if (!Array.isArray(a.highlights)) edits.push({ path: path.concat('highlights'), value: [] });
            edits.push({ path: path.concat('highlights'), push: { label: r.l || '', image: picked[0].image, stories: picked.map(stCopy) } });
            memSet(game, edits, 'IG @' + h + ' 的精選動態').then(function (ok) { if (ok) { A.toast('精選動態存成草稿了'); render(); } });
          });
        });
        return v === 'new' ? A.pickImages(game, 'ighl_' + h, true) : null;
      }).then(function (ps) {
        if (!ps || !ps.length) return;
        A.ask('新的精選動態', [{ key: 'l', label: '名稱（頭像下面的字）', value: '' }], '加上去').then(function (r) {
          if (!r) return;
          var o = { label: r.l || '', image: ps[0], stories: ps.map(function (src) { return { image: src }; }) }, edits = [];
          if (!Array.isArray(a.highlights)) edits.push({ path: path.concat('highlights'), value: [] });
          edits.push({ path: path.concat('highlights'), push: o });
          memSet(game, edits, 'IG @' + h + ' 的精選動態').then(function (ok) { if (ok) { A.toast('精選動態存成草稿了'); render(); } });
        });
      });
    });
  }
  function igHl(h, i) {
    withAcc('ig', h, function (a, path, SS) {
      var hl = (a.highlights || [])[i]; if (!hl) { A.toast('這是 SORT 裡的精選，請在詳細設定改'); return; }
      var hp = path.concat('highlights', i);
      A.menu('精選「' + (hl.label || '') + '」', [{ label: '打開來看、編輯每一則', value: 'view' }, { label: '改名稱', value: 'name' }, { label: '從典藏加（已發的限動）', value: 'arch' }, { label: '加新的照片', value: 'add' }, { label: '刪除這個精選', value: 'del', danger: true }]).then(function (v) {
        if (v === 'view') go('ig-story', { acc: h, hl: i, i: 0 });
        if (v === 'arch') stPickArch(a, '加到精選「' + (hl.label || '') + '」', hl).then(function (picked) {
          if (!picked.length) return;
          var cur = hl.stories && hl.stories.length ? hl.stories.slice() : (hl.image ? [{ image: hl.image }] : []);
          memSet(game, [{ path: hp.concat('stories'), value: cur.concat(picked.map(stCopy)) }], 'IG @' + h + ' 的精選動態').then(function (ok) { if (ok) { A.toast('加好了：遊戲裡照時間排'); render(); } });
        });
        if (v === 'name') A.ask('精選的名稱', [{ key: 'l', label: '名稱', value: hl.label || '' }], '存起來').then(function (r) { if (r) memSet(game, [{ path: hp.concat('label'), value: r.l }], 'IG @' + h + ' 的精選動態').then(function (ok) { if (ok) render(); }); });
        if (v === 'add') A.pickImages(game, 'ighl_' + h, true).then(function (ps) {
          if (!ps || !ps.length) return;
          var edits = Array.isArray(hl.stories) ? ps.map(function (src) { return { path: hp.concat('stories'), push: { image: src } }; }) : [{ path: hp.concat('stories'), value: [{ image: hl.image }].filter(function (x) { return x.image; }).concat(ps.map(function (src) { return { image: src }; })) }];
          memSet(game, edits, 'IG @' + h + ' 的精選動態').then(function (ok) { if (ok) { A.toast('加好了'); render(); } });
        });
        if (v === 'del') A.confirmPop('刪除精選「' + (hl.label || '') + '」？', '刪除', true).then(function (ok) { if (ok) memSet(game, [{ path: hp, remove: true }], 'IG @' + h + ' 的精選動態').then(function (d) { if (d) render(); }); });
      });
    });
  }
  /* ---- 限時動態：看（和遊戲一樣的畫面）、編輯每一則 ---- */
  var IG_HOME = '<svg viewBox="0 0 24 24"><path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg>';
  // 限動列：和遊戲一樣只顯示 24 小時（from 那天的 hm 起算；沒寫 from = 遊戲開始前發的，已過期）
  function stLive(it) { return stWhen(it) === 0; }
  // -1 = 預覽這時候還沒發、0 = 在限動列、1 = 過了 24 小時（或遊戲開始前發的）
  function stWhen(it) {
    var g = pvGame(); if (!g) return 0;
    if (!it.from) return 1;
    if (!g.unlocked(it)) return -1;
    var hm = /^\d{1,2}:\d{2}$/.test(it.hm || '') ? it.hm.split(':') : [0, 0], c = g.clock();
    var at = g.dayOf(it.from) * 1440 + (+hm[0]) * 60 + (+hm[1]), now = g.day * 1440 + c.getHours() * 60 + c.getMinutes();
    return now < at ? -1 : now - at < 1440 ? 0 : 1;
  }
  function isoOfMD(md) { var f = /^(\d{1,2})-(\d{1,2})$/.exec(md || ''); if (!f) return ''; var y0 = +String((D().game || {}).startDate || '2025-09-01').slice(0, 4); return (+f[1] >= 9 ? y0 : y0 + 1) + '-' + A.pad(+f[1]) + '-' + A.pad(+f[2]); }
  // 日期 → time（「9月15日」）＋ from（遊戲期間內才寫：那天起看得到；期間以前的 = 一開始就有）
  function stDated(o, iso) {
    var G = D().game || {};
    o.time = mdWord(iso);
    if (G.startDate && iso > String(G.startDate) && iso <= String(G.endDate || '9999')) o.from = iso.slice(5); else delete o.from;
    return o;
  }
  function stItemsOf(g, hl) {
    if (hl == null) return g.story || [];
    var h = (g.highlights || [])[hl]; if (!h) return [];
    return h.stories && h.stories.length ? h.stories : (h.image ? [{ image: h.image }] : []);
  }
  function stRing(g) { return (g.story || []).some(stLive) ? ' has-story' : ''; }   // 摯友功能遊戲裡先藏起來：不分綠色
  function stNotes(it) { return it.notes || (it.note ? [{ text: it.note, by: it.noteBy }] : []); }
  function igFollows(a, b) { return (a.following || []).some(function (f) { return (f && f.username || f) === b.username; }); }

  var IG_PLUS = '<svg viewBox="0 0 24 24"><path d="M12 3.5v17M3.5 12h17" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none"/></svg>';
  // 首頁的說明文字：和遊戲一樣，太長只放一行「… 更多」（點了展開）
  function feedCap(user, cap, k) {
    var first = String(cap).split('\n')[0], room = 15 - String(user).length * 0.55, w = 0, cut = first.length;
    for (var ci = 0; ci < first.length; ci++) { w += /[\u2e80-\uffff]/.test(first[ci]) ? 1 : 0.55; if (w > room) { cut = ci; break; } }
    var head = '<b>' + esc(user) + '</b> ';
    if ((cut >= first.length && String(cap).indexOf('\n') < 0) || ui.capOpen === k) return '<div class="ig-caption">' + head + multiline(cap) + '</div>';
    return '<div class="ig-caption ig-cap-cut">' + head + esc(first.slice(0, cut)) + '… <button type="button" data-s="igcapmore" data-k="' + esc(k) + '">更多</button></div>';
  }
  PAGES['ig-home'] = function () {
    var me = igAcc(igDefault()) || { username: igDefault() }, IGI = IC.ig, L = D().instagram || {}, pg = pvGame();
    var mine = function (g) { return g === me || igFollows(me, g); };
    var others = igAll().filter(function (g) { return g !== me && mine(g) && (g.story || []).some(stLive); });
    var feed = [];
    igAll().forEach(function (g) {
      if (!mine(g)) return;
      igPosts(g.username).forEach(function (x) {
        if (x.it ? x.it.status !== 'public' : (pg && !pg.unlocked((g.posts || [])[+x.k.split(':')[2]]))) return;
        feed.push({ g: g, x: x, n: feed.length });
      });
    });
    feed.sort(function (a, b) { var x = a.x.at || '', y = b.x.at || ''; return x === y ? a.n - b.n : !x ? 1 : !y ? -1 : x < y ? 1 : -1; });
    $('#ig-overlay').innerHTML = '';
    $('#ig-scroll').innerHTML =
      '<div class="ig-home-top"><a class="ig-ico" href="#" data-s="ignewme" aria-label="新貼文">' + IG_PLUS + '</a><b class="ig-logo">Instagram</b><span class="ig-ico">' + IGI.heart + '</span></div>' +
      '<div class="ig-stories-row">' +
        ((me.story || []).some(stLive)
          ? '<a class="ig-sr" href="#" data-s="igstopen" data-acc="' + esc(me.username) + '"><span class="ig-avatar' + stRing(me) + '"><img src="' + esc(url(me.avatar)) + '" alt=""></span><small>限時動態</small></a>'
          : '<button type="button" class="ig-sr sort-stadd" data-s="igstopen" data-acc="' + esc(me.username) + '"><span class="ig-avatar"><img src="' + esc(url(me.avatar)) + '" alt=""><i class="ig-sr-plus">+</i></span><small>限時動態</small></button>') +
        others.map(function (g) {
          return '<a class="ig-sr" href="#" data-s="igstopen" data-acc="' + esc(g.username) + '"><span class="ig-avatar' + stRing(g) + '"><img src="' + esc(url(g.avatar)) + '" alt=""></span><small>' + esc(g.username) + '</small></a>';
        }).join('') +
      '</div>' +
      (feed.length ? feed.slice(0, ui.igFeedN || 10).map(function (f) {
        var g = f.g, x = f.x, po = x.it ? sortPostObj(x.it) : x.p;
        return '<article class="ig-feed-post' + (x.it ? ' sort-mine' : '') + '">' +
          '<div class="ig-post-user"><a class="ig-post-user-link" href="#" data-s="igacc" data-acc="' + esc(g.username) + '"><span class="ig-fav' + stRing(g) + '"><img src="' + esc(url(g.avatar)) + '" alt=""></span><b>' + esc(g.username) + '</b></a>' + badge(x.it) + '</div>' +
          '<div class="ig-car-wrap" data-s="igpost" data-k="' + esc(x.k) + '"><div class="ig-car ig-feed-car">' +
            // 手機記憶體有限：每篇只放第一張（影片放封面、不自動播），點進去才看全部
            (function (src) { var ps = isVid(src) && posterUrl(src); return isVid(src) && !ps ? '<video src="' + esc(vsrc(url(src))) + '" muted playsinline preload="none" style="flex:none;width:100%;aspect-ratio:var(--ar,0.8);object-fit:cover;display:block;background:#000"></video>' : '<img src="' + esc(ps || url(src)) + '" alt="" loading="lazy" decoding="async">'; })(po.images[0]) + '</div>' +
            (po.images.length > 1 ? '<span class="ig-car-count">1/' + po.images.length + '</span>' : '') + '</div>' +
          '<div class="ig-actions"><button>' + IGI.heart + '</button><button class="ig-cmt-n" data-s="igpost" data-k="' + esc(x.k) + '">' + IGI.comment + ((po.comments || []).length ? '<span>' + po.comments.length + '</span>' : '') + '</button><button class="ig-act-save">' + IGI.bookmark + '</button></div>' +
          (po.likedBy && po.likedBy.name ? '<div class="ig-likedby"><b>' + esc(po.likedBy.name) + ' 和其他人都說讚</b></div>' : '') +
          (po.caption ? feedCap(g.username, po.caption, x.k) : '') +
          (po.time ? '<div class="ig-time">' + esc(po.time) + '</div>' : '') +
        '</article>';
      }).join('') + (feed.length > (ui.igFeedN || 10) ? '<button type="button" class="sort-more" data-s="igmore" style="display:block;width:100%;padding:16px;border:0;background:none;color:#0095f6;font-size:15px">再看 ' + Math.min(10, feed.length - (ui.igFeedN || 10)) + ' 篇（共 ' + feed.length + ' 篇）</button>' : '') : '<div class="ig-empty">還沒有貼文</div>');
    setCtx('IG 首頁：上面是預覽這時候還在 24 小時內的限動（' + me.username + ' 和追蹤的人），下面是動態；點頭貼看限動', [{ label: 'IG 設定', fn: function () { igMenu(me.username, true); } }]);
  };

  // 精選裡照時間排（舊的在前，和遊戲一樣）；ks[i] = 畫面上第 i 則在設定檔裡是第幾則
  function stKey(it) {
    if (it.from) { var hm = /^\d{1,2}:\d{2}$/.test(it.hm || '') ? it.hm.split(':') : [0, 0]; return 'B' + ('00000000' + (pvDayOf(it.from) * 1440 + (+hm[0]) * 60 + (+hm[1]))).slice(-8); }
    var t = /(?:(\d{4})年)?(\d+)月(\d+)日/.exec(it.time || '');
    return t ? 'A' + (t[1] || '2026') + ('0' + t[2]).slice(-2) + ('0' + t[3]).slice(-2) : '';
  }
  function stOrder(g, hl) {
    var raw = stItemsOf(g, hl), ks = raw.map(function (_, k) { return k; });
    if (hl != null) ks.sort(function (a, b) { var x = stKey(raw[a]), y = stKey(raw[b]); return x === y ? a - b : x < y ? -1 : 1; });
    return ks;
  }
  PAGES['ig-story'] = function (p) {
    var g = igAcc(p.acc) || { username: p.acc }, raw = stItemsOf(g, p.hl), ks = stOrder(g, p.hl), list = ks.map(function (k) { return raw[k]; }), IGI = IC.ig;
    if (!list.length) { back(); return; }
    if (p.k != null) { p.i = Math.max(0, ks.indexOf(p.k)); delete p.k; }   // 存完：停在剛剛改的那則（排序可能變了）
    var i = Math.max(0, Math.min(list.length - 1, p.i || 0)), it = list[i], ki = ks[i], h = p.hl != null ? (g.highlights || [])[p.hl] : null;
    var notes = stNotes(it), liked = it.likedBy || [], src = it.image || '';
    var nAv = function (by) { return by ? igAvatar(by) || url(g.avatar) : url(g.avatar); };
    $('#ig-scroll').innerHTML = '';
    $('#ig-overlay').innerHTML = '<div class="ig-story">' +
      '<div class="ig-story-bars">' + list.map(function (_, k) { return '<i class="' + (k <= i ? 'done' : '') + '"><b></b></i>'; }).join('') + '</div>' +
      '<div class="ig-story-head"><img src="' + esc(url(h ? h.image || src : g.avatar)) + '" alt=""><b>' + esc(h ? h.label || '' : g.username) + '</b>' +
        '<span class="ig-story-time sort-edit" data-s="igstedit">' + esc((it.time || '（沒有日期）') + (it.hm ? ' ' + it.hm : '')) + '</span>' +
        '<button class="ig-ico" type="button" data-s="back">' + IGI.close + '</button></div>' +
      (p.hl != null || stLive(it) ? '' : '<span class="sort-stlate">' + (!it.from ? '遊戲開始前發的：限動列不會出現' : stWhen(it) > 0 ? '預覽這時候已經過了 24 小時：在精選、典藏' : '預覽這時候還沒發：' + esc(mdWord(isoOfMD(it.from))) + (it.hm ? ' ' + esc(it.hm) : '') + '發') + '</span>') +
      '<div class="ig-story-img">' + (isVid(src) ? '<video src="' + esc(vsrc(url(src))) + '"' + vpos(src) + ' autoplay muted playsinline></video>' : '<img src="' + esc(url(src)) + '" alt="">') + '</div>' +
      '<div class="ig-story-tap"><span data-s="igstnav" data-d="-1"></span><span data-s="igstnav" data-d="1"></span></div>' +
      (notes.length ? '<div class="ig-story-note sort-edit' + (notes.length > 1 ? ' multi' : '') + '" data-s="igstedit"><img src="' + esc(nAv(notes[0].by)) + '" alt=""><span>' + esc(notes[0].text) + (notes.length > 1 ? '（共 ' + notes.length + ' 則）' : '') + '</span></div>' : '') +
      (liked.length ? '<div class="sort-stlikes sort-edit" data-s="igstedit">♥ ' + esc(liked.join('、')) + ' 按了讚</div>' : '') +
      '<div class="ig-story-foot"><span class="ig-story-msg" style="display:flex;align-items:center;opacity:.8">' + esc((D().instagram || {}).storyMessagePlaceholder || '傳送訊息……') + '</span>' +
        '<button type="button" class="ig-ico' + (liked.indexOf(igDefault()) >= 0 ? ' on-like' : '') + '" data-s="igstedit">' + (liked.indexOf(igDefault()) >= 0 ? IGI.heartFill : IGI.heart) + '</button></div>' +
      '</div>';
    var acts = [{ label: '編輯這則', primary: true, fn: function () { igStoryEdit(p.acc, p.hl, ki); } }];
    if (p.hl == null && i > 0) acts.push({ label: '往前移', fn: function () { igStoryMove(p.acc, p.hl, i, -1); } });
    if (p.hl == null && i < list.length - 1) acts.push({ label: '往後移', fn: function () { igStoryMove(p.acc, p.hl, i, 1); } });
    acts.push({ label: '＋ 新增', fn: function () { if (p.hl == null) igStory(p.acc); else igHl(p.acc, p.hl); } });
    acts.push({ label: '刪除', danger: true, fn: function () { igStoryDel(p.acc, p.hl, ki); } });
    setCtx((h ? '精選「' + (h.label || '') + '」（照時間排，和遊戲一樣）' : '@' + g.username + ' 的限時動態') + '：第 ' + (i + 1) + '／' + list.length + ' 則，點左右兩邊換一則；點時間、留言、愛心可以改', acts);
  };
  // 這則限動在設定檔裡的位置（精選只有封面、沒有 stories 的：先把封面變成第一則）
  function stPath(a, path, hl) { return hl == null ? path.concat('story') : path.concat('highlights', hl, 'stories'); }
  function stArr(a, hl) { if (hl == null) return a.story || []; var h = (a.highlights || [])[hl] || {}; return h.stories && h.stories.length ? h.stories : (h.image ? [{ image: h.image }] : []); }
  function stSaveAll(h, hl, label, fn) {
    withAcc('ig', h, function (a, path, SS) {
      var arr = JSON.parse(JSON.stringify(stArr(a, hl))), r = fn(arr, a);
      if (r === false) return;
      memSet(game, [{ path: stPath(a, path, hl), value: arr }], 'IG @' + h + (hl == null ? ' 的限時動態' : ' 的精選動態')).then(function (ok) { if (ok) { if (label) A.toast(label); if (typeof r === 'number') { if (hl != null) V.p.k = r; else V.p.i = r; } render(); } });
    });
  }
  function igStoryMove(h, hl, i, d) { stSaveAll(h, hl, '', function (arr) { var x = arr.splice(i, 1)[0]; arr.splice(i + d, 0, x); return i + d; }); }
  function igStoryDel(h, hl, i) {
    A.confirmPop('刪除這則限時動態？', '刪除', true).then(function (ok) {
      if (!ok) return;
      stSaveAll(h, hl, '刪掉了', function (arr) { arr.splice(i, 1); if (!arr.length) setTimeout(back, 0); return Math.max(0, i - 1); });
    });
  }
  // 精選裡放的那則：跟限動同一張，帶日期（遊戲照時間排）
  function stCopy(it) { var c = { image: it.image }; if (it.time) c.time = it.time; if (it.from) c.from = it.from; if (it.hm) c.hm = it.hm; return c; }
  // 從典藏（這個帳號發過的限動）勾選幾則；已經在這個精選裡的不列
  function stPickArch(a, title, hl) {
    var has = {}; ((hl && hl.stories) || []).forEach(function (y) { has[y.image] = 1; });
    var list = (a.story || []).filter(function (x) { return x.image && !has[x.image]; });
    if (!list.length) { A.toast(hl ? '典藏的限動都已經在這個精選裡了' : '這個帳號還沒有發過限動'); return Promise.resolve([]); }
    return A.ask(title, list.map(function (x, k) { return { key: 's' + k, label: (x.time || '沒有日期') + (x.hm ? ' ' + x.hm : '') + '・' + String(x.image).split('/').pop() + (stHlOf(a, x) ? '（已在「' + ((a.highlights || [])[+stHlOf(a, x)] || {}).label + '」）' : ''), type: 'check', value: false }; }), '加進去')
      .then(function (r) { return r ? list.filter(function (x, k) { return r['s' + k]; }) : []; });
  }
  // 典藏：這個帳號發過的限動（過了 24 小時、還在限動列的都在）；點一則 → 編輯這則 → 放進精選
  PAGES['ig-archive'] = function (p) {
    var g = igAcc(p.acc) || { username: p.acc }, list = g.story || [], IGI = IC.ig;
    var hlName = function (it) { var k = stHlOf(g, it); return k ? ((g.highlights || [])[+k] || {}).label || '精選' : ''; };
    $('#ig-overlay').innerHTML = '';
    $('#ig-scroll').innerHTML = '<div class="ig-pagehead"><a class="ig-round-back" href="#" data-s="back">' + IGI.back + '</a><div class="ig-pagehead-t"><b>典藏</b><small>' + esc(g.username) + ' 的限時動態</small></div></div>' +
      (list.length ? '<div class="ig-grid ig-arch-grid">' + list.map(function (it, i) {
        var src = it.image || '', ps = isVid(src) && posterUrl(src), n = hlName(it);
        return '<a href="#" data-s="igarch" data-i="' + i + '" style="position:relative">' +
          (isVid(src) && !ps ? '<video src="' + esc(vsrc(url(src))) + '" muted playsinline preload="metadata"></video>' : smallImg(src)) +
          (it.time ? '<span class="ig-arch-date">' + esc(it.time) + '</span>' : '') +
          (n ? '<span class="sort-archhl">★ ' + esc(n) + '</span>' : '') + '</a>';
      }).join('') + '</div>' : '<div class="ig-empty">還沒有發過限動</div>');
    setCtx('點一則 → 「編輯這則」→「放進哪個精選」；有 ★ 的已經在精選裡', [{ label: '＋ 精選動態', fn: function () { igHlAdd(g.username); } }]);
  };
  function stHlOf(a, it) { var k = (a.highlights || []).map(function (x) { return (x.stories || []).some(function (y) { return y.image === it.image; }) ? 1 : 0; }).indexOf(1); return k < 0 ? '' : String(k); }
  function igStoryEdit(h, hl, i) {
    withAcc('ig', h, function (a, path, SS) {
      var it = stArr(a, hl)[i]; if (!it) return;
      var accs = igAll().map(function (g) { return g.username; }).filter(function (u) { return u !== h; });
      var notes = stNotes(it), liked = it.likedBy || [];
      var fields = [
        { key: 'd', label: '哪天發的', type: 'date', value: it.from ? isoOfMD(it.from) : '', past: true, hint: it.from ? '' : '沒選 = 遊戲開始前發的（限動列不會出現，只在精選、典藏）' },
        { key: 't', label: '幾點發的（從這時候起在限動列 24 小時；沒寫 = 那天 0 點）', type: 'time', value: it.hm || '' }].concat(hl == null ? [
        { key: 'hl', label: '放進哪個精選（過了 24 小時還看得到；沒放 = 只在典藏）', type: 'select', value: stHlOf(a, it), options: [['', '不放']].concat((a.highlights || []).map(function (x, k) { return [String(k), x.label || '（沒有名稱）']; })).concat([['new', '新的精選（下面寫名稱）']]) },
        { key: 'hlname', label: '新精選的名稱', value: '' }] : []).concat([
        { key: 'notes', label: '限動左下角的留言（一行一則；別人的寫「帳號：內容」，沒寫帳號 = @' + h + ' 自己）', type: 'textarea', value: notes.map(function (n) { return (n.by && n.by !== h ? n.by + '：' : '') + (n.text || ''); }).join('\n') },
        { key: 'media', label: '換照片／影片', type: 'check', value: false }
      ]).concat(accs.map(function (u) { return { key: 'lk_' + u, label: '♥ ' + u + ' 按了讚', type: 'check', value: liked.indexOf(u) >= 0 }; }));
      A.ask('編輯這則限時動態', fields, '存起來').then(function (r) {
        if (!r) return;
        var o = JSON.parse(JSON.stringify(it));
        if (r.d) stDated(o, r.d); else { delete o.from; }
        if (r.t) o.hm = r.t; else delete o.hm;
        var ns = String(r.notes || '').replace(/\r/g, '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
          var m = /^@?([\w.]{1,40})\s*[：:]\s*(.+)$/.exec(l);
          return m && accs.concat([h]).indexOf(m[1]) >= 0 ? (m[1] === h ? { text: m[2] } : { text: m[2], by: m[1] }) : { text: l };
        });
        delete o.note; delete o.noteBy; delete o.notes;
        if (ns.length === 1) { o.note = ns[0].text; if (ns[0].by) o.noteBy = ns[0].by; } else if (ns.length > 1) o.notes = ns;
        var lk = accs.filter(function (u) { return r['lk_' + u]; }).concat(liked.filter(function (u) { return accs.indexOf(u) < 0; }));
        if (lk.length) o.likedBy = lk; else delete o.likedBy;
        var save = function () {
          if (hl != null || (r.hl || '') === stHlOf(a, it) && r.hl !== 'new' && !(r.hl && o.image !== it.image)) { stSaveAll(h, hl, '存成草稿了', function (arr) { arr[i] = o; return i; }); return; }
          // 換精選：從原本的精選拿掉這則，放進新的（精選裡的那則跟限動一樣，不過不用日期以外的東西）
          var hls = JSON.parse(JSON.stringify(a.highlights || [])), img = it.image, edits = [];
          hls.forEach(function (x) { if (x.stories) x.stories = x.stories.filter(function (y) { return y.image !== img; }); });
          var copy = { image: o.image }; if (o.time) copy.time = o.time; if (o.from) copy.from = o.from;
          if (r.hl === 'new') hls.push({ label: (r.hlname || '').trim() || '精選', image: o.image, stories: [copy] });
          else if (r.hl !== '') { var x = hls[+r.hl]; x.stories = (x.stories && x.stories.length ? x.stories : (x.image ? [{ image: x.image }] : [])).concat([copy]); if (!x.image) x.image = o.image; }
          hls = hls.filter(function (x) { return x.stories ? x.stories.length : x.image; });
          var arr = JSON.parse(JSON.stringify(a.story || [])); arr[i] = o;
          edits.push({ path: path.concat('story'), value: arr }, { path: path.concat('highlights'), value: hls });
          memSet(game, edits, 'IG @' + h + ' 的限時動態').then(function (ok) { if (ok) { A.toast('存成草稿了'); render(); } });
        };
        if (!r.media) { save(); return; }
        A.pickMedia(game, 'igstory_' + h, { video: true, multiple: false }).then(function (ms) { if (ms && ms[0]) o.image = ms[0].path; save(); });
      });
    });
  }
  function accBanner(h) {
    withAcc('x', h, function (a, path, SS) {
      A.pickImages(game, 'xbanner_' + h, false).then(function (ps) {
        if (!ps || !ps.length) return;
        memSet(game, [{ path: path.concat('banner'), value: ps[0] }], 'X @' + h + ' 的封面').then(function (ok) { if (ok) { A.toast('封面存成草稿了'); render(); } });
      });
    });
  }
  function igSwitch() {
    pickAccount('要看哪個帳號？', A.accountsFor('ig', game), V.p.acc || igDefault()).then(function (v) { if (v) go('ig-profile', { acc: v }, true); });
  }
  function igNewPost(name) {
    var id = A.uid();
    A.pickMedia(game, id, { video: true }).then(function (ms) {
      var ps = ms.map(function (m) { return m.path; });
      if (!ps.length) return;
      A.LS.set('lastAcc_' + game + '_ig', name);
      newItem('ig', { id: id, account: name, images: ps.slice(0, 20), dateISO: defISO(), timeHM: defHM() });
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
        '<div class="ig-car" id="ig-car">' + po.images.map(function (src, i) {
          if (isVid(src)) return '<video src="' + esc(vsrc(url(src))) + '"' + vpos(src) + VATTR + ' style="flex:none;width:100%;aspect-ratio:var(--ar,0.8);object-fit:cover;scroll-snap-align:center;display:block;background:#000" data-s="igimg" data-i="' + i + '"></video>';
          return '<img src="' + esc(url(src)) + '" alt="" data-s="igimg" data-i="' + i + '">'; }).join('') + '</div>' +
        (n > 1 ? '<span class="ig-car-count" id="ig-car-count">1/' + n + '</span>' : '') +
      '</div>' +
      (n > 1 ? '<div class="ig-dots" id="ig-dots">' + po.images.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' : '<div class="ig-dots"></div>') +
      '<div id="ig-post-actions"><div class="ig-actions">' +
        '<button data-s="iglike">' + IGI.heart + '</button><button data-s="igcomments">' + IGI.comment + '</button>' +
        '<button class="ig-act-save" data-s="iglike">' + IGI.bookmark + '</button></div>' +
        (po.likedBy && po.likedBy.name ? '<div class="ig-likedby' + ed + '" data-s="iglikedby"><img src="' + esc(igAvatar(po.likedBy.name)) + '" alt=""><b>' + esc(po.likedBy.name) + '</b>' + esc(L.likedBySuffix || '說讚') + '</div>' : '') +
        (po.caption || it ? '<div class="ig-caption' + ed + '" data-s="igcaption"><b>' + esc(owner.username) + '</b> ' + (po.caption ? multiline(po.caption) : '<span class="sort-ph">點這裡輸入內文…</span>') + '</div>' : '') +
        (po.time || it ? '<div class="ig-time' + ed + '" data-s="igtime">' + (po.time ? esc(po.time) : '<span class="sort-ph">日期</span>') + '</div>' : '') +
      '</div>';
    $('#ig-overlay').innerHTML = '';
    var car = $('#ig-car'), first = car.firstElementChild, fv = first && first.tagName === 'VIDEO';
    function fit() { var w = fv ? first.videoWidth : first.naturalWidth, h = fv ? first.videoHeight : first.naturalHeight; if (w) car.style.setProperty('--ar', Math.min(1.91, Math.max(0.75, w / h))); }
    if (first) { if (fv ? first.readyState >= 1 : first.complete) fit(); else first.addEventListener(fv ? 'loadedmetadata' : 'load', fit); }
    if (n > 1) car.addEventListener('scroll', function () {
      var i = Math.round(car.scrollLeft / car.clientWidth), c = $('#ig-car-count');
      if (c) c.textContent = (i + 1) + '/' + n;
      $$('#ig-dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
    });
    if (p.img != null) requestAnimationFrame(function () { car.scrollLeft = p.img * car.clientWidth; });
    if (p.comments) igComments();
    setCtx(it ? '點內文、日期、照片修改' : '遊戲原本的貼文，只能看', it ? itemActions(it.id) : []);
    if (p.editCaption && it) { p.editCaption = false; igEditCaption(); }
  };
  function curIt() { var ref = V.page === 'ig-post' ? igPostByKey(V.p.k) : null; return ref && ref.it ? ref.it : null; }
  function igAddImages(id) {
    A.pickMedia(game, id, { video: true }).then(function (ms) {
      var ps = ms.map(function (m) { return m.path; });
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
            function one(x, attrs, cls) {
              return '<div class="ig-cmt' + cls + (it ? ' sort-edit' : '') + (x._later ? ' sort-dim' : '') + '"' + attrs + '><img src="' + esc(igAvatar(x.user) || url(x.avatar || '')) + '" alt="">' +
                '<div class="ig-cmt-body"><div class="ig-cmt-head"><b>' + esc(x.user) + '</b><span>' + esc(x.time || '') + '</span></div>' +
                '<div class="ig-cmt-text">' + multiline(x.text) + '</div><button class="ig-cmt-reply">' + esc(t.reply) + '</button></div>' +
                '<button class="ig-cmt-like">' + IGI.heart + '</button></div>';
            }
            var reps = c.replies || [];
            return one(c, ' data-s="igcmt" data-i="' + i + '"', '') +
              (reps.length ? '<div class="ig-cmt-more"><button><i></i>' + esc('隱藏回覆') + '</button></div>' : '') +
              reps.map(function (r, k) { return one(r, ' data-s="igrep" data-i="' + i + '" data-r="' + k + '"', ' ig-cmt-sub'); }).join('');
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
  function rich(s) { return esc(s).replace(/\n/g, '<br>').replace(/(^|[^\w])([@#][\w\u0080-￿.]+)/g, function (m, pre, tag) { var a = tag.charAt(0) === '@' && xAcc(tag.slice(1)); return pre + '<span class="x-blue"' + (a ? ' data-s="xprof" data-h="' + esc(a.handle) + '"' : '') + '>' + tag + '</span>'; }); }
  function nameLine(a, extra) {
    return '<b class="x-name">' + esc(a.name || a.handle) + '</b>' + (a.protected ? '<span class="x-lock">' + IC.x.lock + '</span>' : '') +
      '<span class="x-handle">@' + esc(a.handle) + (extra || '') + '</span>';
  }
  // 影片網址：草稿（blob:）不能加 #t=0.1（iPhone 會讀不到）；iPhone 不讓影片先載入，所以都靜音自動循環播放才看得到畫面
  function vsrc(u) { return /^blob:/.test(u) ? u : u + '#t=0.1'; }
  var VATTR = ' muted loop autoplay playsinline preload="auto"';
  function isVid(src) { return /\.(mp4|mov|webm|m4v)(\?|#|$)/i.test(String(src || '')); }
  // 影片封面（上傳影片時自動做的 xxx_poster.jpg）：有的話回傳網址
  function knownPosters() {
    var out = Object.keys(S.blobs).filter(function (p) { return /_poster\.jpg$/.test(p); });
    A.working(game).forEach(function (x) { (x.posters || []).forEach(function (p) { if (out.indexOf(p) < 0) out.push(p); }); });
    (D().posters || []).forEach(function (p) { if (out.indexOf(p) < 0) out.push(p); });   // data.js 裡影片的封面
    return out;
  }
  // 格子用的小圖（xxx_s.jpg）；影片用封面的小圖；小圖找不到就換回原圖
  function smallImg(src) {
    var v = isVid(src), full = v ? posterUrl(src) : url(src);
    var th = v ? (full ? A.thumbUrl(game, A.posterPath(src)) : '') : A.thumbUrl(game, src);
    return '<img src="' + esc(th || full) + '"' + (th ? ' data-full="' + esc(full) + '" onerror="this.onerror=null;this.src=this.getAttribute(\'data-full\')"' : '') + ' alt="" loading="lazy" decoding="async">';
  }
  function posterUrl(src) {
    if (!isVid(src)) return '';
    var pp = A.posterPath(src);
    return S.blobs[pp] || knownPosters().indexOf(pp) >= 0 ? url(pp) : '';
  }
  function vpos(src) { var u = posterUrl(src); return u ? ' poster="' + esc(u) + '"' : ''; }
  function xImages(list, editable) {
    list = list || [];
    if (!list.length) return '';
    return '<div class="x-imgs n' + Math.min(list.length, 4) + '">' + list.slice(0, 4).map(function (src, i) {
      // 影片：遊戲裡有播放鍵；SORT 編輯時點了是選單（換掉、刪除），所以不放播放鍵
      if (isVid(src)) return '<video src="' + esc(vsrc(url(src))) + '"' + vpos(src) + VATTR + ' style="width:100%;height:100%;object-fit:cover;display:block;background:#000"' + (editable ? ' data-s="ximg" data-i="' + i + '" class="sort-edit"' : ' controls') + '></video>';
      return '<img src="' + esc(url(src)) + '" alt=""' + (editable ? ' data-s="ximg" data-i="' + i + '" class="sort-edit"' : '') + '>';
    }).join('') + '</div>';
  }
  function xTweets() {
    var mine = items('x').map(function (x) {
      return fillRaw({ id: 's:' + x.id, it: x, from: fromOf(x), by: x.account, text: x.text, images: x.images, time: autoTime(x.dateISO, x.timeHM, 'x', x.time), date: x.date, likes: x.likes, retweets: x.reposts,
        replies: (x.comments || []).map(function (c) { return fillRaw({ _later: !cmtShows(c, x), by: c.by, text: c.text, time: cmtTime(c, x, 'x'), replyTo: c.replyTo }, c.raw); })
          .filter(function (r) { var g = pvGame(); return !g || g.unlocked(r); }) }, x.raw);
    });
    mine.forEach(function (t) { t.at = postAt(t.it, true); });
    return byTime(mine.concat((xD().tweets || []).map(function (t) { return Object.assign({}, t, { id: 'b:' + t.id, at: postAt(t) }); })));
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
    var m = xMe(), X = IC.x, list = xTweets(), pg = pvGame();
    // 預覽某一天：首頁只有那一週（星期一～那天）的貼文，和遊戲一樣；SORT 可以切到「全部」方便找舊貼文
    if (pg && ui.xAll) list = list.filter(function (t) { return !t.from || pg.dayOf(t.from) <= pg.day; });
    else if (pg) {
      var wd = pg.date().getDay(), monday = pg.day - ((wd + 6) % 7);
      list = list.filter(function (t) { if (!t.from) return false; var dd = pg.dayOf(t.from); return dd >= monday && dd <= pg.day; })
;
    }
    $('#x-overlay').innerHTML = '<button type="button" class="x-fab" data-s="xnew">' + X.compose + '</button>';
    $('#x-scroll').innerHTML =
      '<div class="x-top"><span class="x-me" data-s="xprof" data-h="' + esc(m.handle) + '"><img src="' + esc(url(m.avatar)) + '" alt=""></span><span class="x-logo">' + X.logo + '</span><span></span></div>' +
      (pg ? '<div class="sort-xwk"><button type="button" data-s="xwk" data-v="0" class="' + (ui.xAll ? '' : 'on') + '">這週</button><button type="button" data-s="xwk" data-v="1" class="' + (ui.xAll ? 'on' : '') + '">全部</button></div>' : '') +
      (list.length ? list.map(function (t) { return xRow(t); }).join('') : (pg ? '<p class="x-empty">這週沒有新的貼文</p>' +
        (xD().accounts || []).filter(function (a) { return a.handle !== xD().me; }).map(function (a0) { var a = xAccOr(a0.handle); return '<article class="x-tw" data-s="xprof" data-h="' + esc(a.handle) + '"><div class="x-tw-in"><span class="x-av"><img src="' + esc(url(a.avatar)) + '" alt=""></span><div class="x-body"><div class="x-head">' + nameLine(a) + '</div>' + (a.bio ? '<div class="x-text">' + rich(a.bio) + '</div>' : '') + '</div></div></article>'; }).join('') : '<p class="x-empty">還沒有貼文</p>'));
    setCtx('右下角新增貼文；點頭貼進那個人的主頁；長按貼文可以刪除、改成草稿', [{ label: 'X 設定', fn: function () { xMenu(null); } }]);
  };
  function xRow(t, rtAcc) {
    var a = xAccOr(t.by), X = IC.x, rb = rtAcc || (t.retweetedBy && xAcc(t.retweetedBy));
    return '<article class="x-tw' + (t.it ? ' sort-mine' + (t.it.status === 'trash' ? ' sort-dim' : '') : '') + '" data-s="xopen" data-id="' + esc(t.id) + '">' +
      (rb ? '<div class="x-rtby">' + X.rt + esc(xT().retweetedBy.replace('{name}', rb.name || rb.handle)) + '</div>' : '') +
      '<div class="x-tw-in"><span class="x-av" data-s="xprof" data-h="' + esc(a.handle) + '"><img src="' + esc(url(a.avatar)) + '" alt=""></span><div class="x-body">' +
      '<div class="x-head" data-s="xprof" data-h="' + esc(a.handle) + '">' + nameLine(a, ' · ' + esc(t.time || '')) + badge(t.it) + '</div>' +
      (t.text ? '<div class="x-text">' + rich(t.text) + '</div>' : '') + xImages(t.images) + xActions(t) + '</div></div></article>';
  }
  // 個人主頁：和遊戲一樣（封面、頭貼、簡介、跟隨數字、貼文／回覆／轉推／喜歡）；SORT 裡鎖帳也看得到
  PAGES['x-profile'] = function (p) {
    var a = xAccOr(p.h), tt = xT(), X = IC.x, pg = pvGame(), tab = ui.xTab || 'posts';
    var all = xTweets().filter(function (t) { return !pg || pg.unlocked(t); });
    var bid = function (t) { return String(t.id).replace(/^[bs]:/, ''); };
    var cnt = function (k) { return a[k] != null ? a[k] : (a[k + 'List'] || []).length; };
    var lists = {
      posts: all.filter(function (t) { return t.by === a.handle; }),
      replies: [], rts: all.filter(function (t) { return t.retweetedBy === a.handle || (a.retweets || []).indexOf(bid(t)) >= 0; }),
      likes: all.filter(function (t) { return (a.likes || []).indexOf(bid(t)) >= 0; })
    };
    all.forEach(function (t) { (t.replies || []).forEach(function (r) { if (r.by === a.handle) lists.replies.push({ t: t, r: r }); }); });
    var repRow = function (x) {
      var r = x.r;
      return '<article class="x-tw" data-s="xopen" data-id="' + esc(x.t.id) + '"><div class="x-tw-in"><span class="x-av"><img src="' + esc(url(a.avatar)) + '" alt=""></span><div class="x-body">' +
        '<div class="x-head">' + nameLine(a, ' · ' + esc(r.time || '')) + '</div>' +
        '<div class="x-replying">' + esc(tt.replyingTo) + ' <span class="x-blue">@' + esc(r.replyTo || x.t.by) + '</span></div>' +
        '<div class="x-text">' + rich(r.text) + '</div>' + xImages(r.images) + '</div></div></article>';
    };
    var empty = { posts: tt.noPosts, replies: tt.noReplies, rts: tt.noRetweets, likes: tt.noLikes };
    $('#x-overlay').innerHTML = '<a href="#" data-s="back" class="x-banner-back">' + X.back + '</a>';
    $('#x-scroll').innerHTML =
      '<div class="x-banner"' + (a.banner ? ' style="background-image:url(&quot;' + esc(url(a.banner)) + '&quot;)"' : '') + '></div>' +
      '<div class="x-prof"><div class="x-prof-top"><img class="x-prof-av" src="' + esc(url(a.avatar)) + '" alt="">' +
        (a.handle === xD().me ? '<span class="x-follow on">' + esc(tt.editProfile) + '</span>' : '<span class="x-follow' + (a.followed ? ' on' : '') + '">' + esc(a.followed ? tt.followingBtn : tt.follow) + '</span>') + '</div>' +
        '<div class="x-prof-name">' + nameLine(a) + '</div>' +
        (a.bio ? '<div class="x-prof-bio">' + rich(a.bio) + '</div>' : '') +
        '<div class="x-prof-cnt">' + ['following', 'followers'].map(function (k) { return '<span><b>' + esc(cnt(k)) + '</b> ' + esc(tt[k]) + '</span>'; }).join('') + '</div></div>' +
      '<div class="x-ptabs">' + [['posts', tt.posts], ['replies', tt.repliesTab], ['rts', tt.retweetsTab], ['likes', tt.likesTab]].map(function (x) {
        return '<button type="button" data-s="xptab" data-k="' + x[0] + '"' + (tab === x[0] ? ' class="on"' : '') + '>' + esc(x[1]) + '</button>';
      }).join('') + '</div>' +
      (lists[tab].length ? lists[tab].map(function (x) { return tab === 'replies' ? repRow(x) : xRow(x, tab === 'rts' ? a : null); }).join('') : '<div class="x-empty">' + esc(empty[tab]) + '</div>');
    setCtx('', [{ label: 'X 設定', fn: function () { xMenu(a.handle); } }]);
  };
  function xNew() {
    var acc = A.LS.get('lastAcc_' + game + '_x') || ((A.accountsFor('x', game)[1] || A.accountsFor('x', game)[0] || {}).id) || '';
    var g = pvGame(), now = g && g.clock ? g.clock() : new Date();
    var id = newItem('x', { account: acc, dateISO: A.isoOf(now), timeHM: A.hmOf(now) });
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
        '<a class="x-dhead' + ed + '" href="#" data-s="' + (it ? 'xacc' : 'xprof') + '" data-h="' + esc(a.handle) + '"><img src="' + esc(url(a.avatar)) + '" alt="" data-s="xprof" data-h="' + esc(a.handle) + '"><div>' + nameLine(a) + badge(it) + '</div></a>' +
        (t.text || it ? '<div class="x-dtext' + ed + '" data-s="xtext">' + (t.text ? rich(t.text) : '<span class="sort-ph">點這裡輸入內文…</span>') + '</div>' : '') +
        xImages(t.images, !!it) +
        (it && (t.images || []).length < 4 ? '<div class="sort-add" data-s="xaddimg" style="min-height:56px;margin:8px 0">加照片、影片</div>' : '') +
        (t.date || it ? '<div class="x-date' + ed + '" data-s="xdate">' + (t.date ? esc(t.date) : '<span class="sort-ph">日期、時間</span>') + '</div>' : '') +
        ((+t.retweets || +t.likes || it) ? '<div class="x-stats' + ed + '" data-s="xnums">' +
          (+t.retweets ? '<span><b>' + (+t.retweets) + '</b> ' + esc(tt.retweets) + '</span>' : '') +
          (+t.likes ? '<span><b>' + (+t.likes) + '</b> ' + esc(tt.likes) + '</span>' : '') +
          (it && !+t.retweets && !+t.likes ? '<span class="sort-ph">轉推數、喜歡數</span>' : '') + '</div>' : '') +
        xActions(t, true) +
      '</div>' +
      '<div class="x-replies">' + (t.replies || []).map(function (r, i) {
        var ra = xAccOr(r.by), next = (t.replies || [])[i + 1], thread = next && next.replyTo === r.by;
        return '<div class="x-rep' + (thread ? ' thread' : '') + (it ? ' sort-edit' : '') + (r._later ? ' sort-dim' : '') + '" data-s="xrep" data-i="' + i + '">' +
          '<span class="x-av"' + (xAcc(r.by) ? ' data-s="xprof" data-h="' + esc(r.by) + '"' : '') + '><img src="' + esc(url(ra.avatar || r.avatar || '')) + '" alt=""></span><div class="x-body">' +
          '<div class="x-head">' + nameLine(ra, ' · ' + esc(r.time || '')) + '</div>' +
          '<div class="x-replying">' + esc(tt.replyingTo) + ' <span class="x-blue">@' + esc(r.replyTo || t.by) + '</span></div>' +
          '<div class="x-text">' + rich(r.text) + '</div>' + xImages(r.images) + '</div></div>';
      }).join('') + '</div>' +
      (it ? '<form class="x-replybox" id="x-replybox" autocomplete="off"><img src="' + esc(url(xAccOr(as).avatar)) + '" alt="" data-s="xrepas" class="sort-edit">' +
        '<input name="r" placeholder="以 @' + esc(as) + ' 回覆" autocomplete="off"><button type="submit">' + esc(tt.reply) + '</button></form>' : '');
    setCtx(it ? '點帳號、內文、日期、數字修改' : '遊戲原本的貼文，只能看', it ? itemActions(it.id) : []);
    if (p.editText && it) { p.editText = false; xEditText(); }
  };
  function xEditText() {
    var t = xTweet(V.p.id), el = $('.x-dtext');
    if (!t || !t.it || !el) return;
    inline(el, t.it.text, '有什麼新鮮事？', function (v) { edit(t.it.id, function (x) { x.text = v; }); });
  }

  /* ================= 手機引擎（PhoneKit）：相簿、備忘錄、論壇 =================
   * 畫面和遊戲是同一份程式（SORT 的 engine/ 是正本）；SORT 這邊只提供 host：
   *   資料 = 遊戲原本的＋SORT 的（SORT 的帶著 _sort），玩家的操作只存在記憶體裡（不會動到遊戲進度）
   *   edit = 編輯掛勾：SORT 的內容可以改，遊戲原本的只能看 */
  var engHost = null, ENG = {}, engCache = null, engHashFns = [], engLastHash = '', pendingHref = null, engStore = {};
  function engApp() { return V.page === 'eng' ? (V.p.hash || '').split('/')[1] : null; }
  function engData() {
    if (engCache) return engCache;
    var D0 = D(), out = Object.assign({}, D0);
    if (ENG.photos) {
      var ph = [];
      items('photos').slice().reverse().forEach(function (it) {
        (it.images || []).forEach(function (src, j) {
          ph.push(fillRaw({ image: isVid(src) ? A.vidLazy(game, src) : url(src), video: isVid(src) || undefined, poster: posterUrl(src) || undefined,
            thumb: isVid(src) ? undefined : A.thumbUrl(game, src) || undefined, posterThumb: isVid(src) && posterUrl(src) ? A.thumbUrl(game, A.posterPath(src)) || undefined : undefined, date: it.date, time: it.time, caption: it.text, favorite: !!it.favorite,
            hidden: it.status === 'private' || it.status === 'draft', deleted: it.status === 'trash', deletedDays: it.deletedDays || 30, _sort: { id: it.id, j: j } }, it.raw));
        });
      });
      // SORT 裡「已隱藏」不用密碼（才看得到 SORT 放進去的私密照片）
      out.photos = Object.assign({}, D0.photos || {}, { hiddenPasscode: '', hiddenAlwaysWrong: false, photos: ((D0.photos || {}).photos || []).concat(ph) });
    }
    if (ENG.notes) {
      var nt = items('notes').slice().reverse().map(function (it) {
        return fillRaw({ id: 'sort_' + it.id, text: it.text || '', date: it.date, time: it.time, pinned: !!it.pinned, locked: it.status === 'private', lockedTitle: it.lockedTitle, _sort: { id: it.id } }, it.raw);
      });
      out.notes = Object.assign({}, D0.notes || {}, { notes: ((D0.notes || {}).notes || []).concat(nt) });
    }
    if (ENG.forum && D0.forum) {
      var fm = A.clone(D0.forum);
      (fm.posts || []).forEach(function (p) {
        if (!p) return;
        if (p.images) p.images = p.images.map(function (x) { return isVid(x) ? A.vidLazy(game, x) : url(x); });
        (p.comments || []).forEach(function (c) { if (c && c.image) c.image = url(c.image); });
      });
      out.forum = fm;
    }
    // 新 App（電話、訊息…）：圖片、音樂的路徑換成 SORT 看得到的網址（還沒送出的檔案也看得到）
    A.PK_APPS.forEach(function (a) { if (ENG[a] && D0[a]) out[a] = pkMedia(A.clone(D0[a])); });
    if (D0.customApps) out.customApps = pkMedia(A.clone(D0.customApps));
    engCache = out;
    return out;
  }
  var PK_MEDIA_KEYS = ['avatar', 'image', 'cover', 'src', 'foundImage'];
  function pkMedia(o) {
    if (Array.isArray(o)) return o.map(pkMedia);
    if (!o || typeof o !== 'object') return o;
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (k === 'text' && typeof v === 'string' && v.indexOf('![') >= 0) o[k] = v.replace(/(!\[[^\]]*\]\()([^)]+)(\))/g, function (m, a, pth, b) { return a + (/^(https?:|blob:|data:)/.test(pth) ? pth : url(pth.trim())) + b; });
      else if (typeof v === 'string' && v && PK_MEDIA_KEYS.indexOf(k) >= 0 && !/^(https?:|blob:|data:)/.test(v)) o[k] = isVid(v) ? A.vidLazy(game, v) : url(v);
      else if (v && typeof v === 'object') o[k] = pkMedia(v);
    });
    return o;
  }
  var engPK = null;
  // 自訂 App：用到才建（新增的 App 也一樣）
  function caEng(id) {
    if (!ENG[id] && engPK && engPK.apps.custom && engHost && isCA(id)) ENG[id] = engPK.apps.custom(engHost, id);
    return ENG[id];
  }
  function engNav(hash, replace) {
    pendingHref = null;
    if (replace && V.page === 'eng') { V.p.hash = hash; render(true); return; }
    go('eng', { hash: hash }, replace);
  }
  var noteTimer = null;
  function makeHost() {
    var host = {
      doc: doc,
      $: function (sel) { return doc.querySelector(sel); },
      esc: esc,
      toast: function (m) { A.toast(m || '（遊戲裡這裡會顯示「尚未更新」）'); },
      load: function (k, d) { return k in engStore ? JSON.parse(engStore[k]) : d; },
      save: function (k, v) { engStore[k] = JSON.stringify(v); },
      setFlag: function () {},
      hasFlag: function () { return false; },
      replaceHash: function (h) { engNav(h, true); },
      goBack: function (h) { pendingHref = null; if (hist.length) back(); else engNav(h || '#/' + engApp(), true); },
      setDarkStatus: function (on) { var ph = $('#phone'); if (ph) ph.classList.toggle('dark-status', !!on); },
      game: function () { return pvGame(); },      // SORT：沒設定預覽 = 全部看得到；有設定 = 那一天看得到的
      showEmptyAlbums: function () { return true; },
      unsortedAlbum: function () { return '未分類（遊戲裡不顯示）'; },   // SORT：沒放進相簿的照片   // SORT：還沒有照片的相簿也顯示（遊戲裡要有照片才顯示）
      story: function () { return null; },
      media: function () { return knownPosters(); },
      hash: function () { return V.page === 'eng' ? V.p.hash : ''; },
      onHash: function (fn) { engHashFns.push(fn); },
      storeKey: function (app) { return 'sort-preview-' + app + (who ? '@' + who : ''); },
      edit: {
        cls: function (o) { var it = item(o._sort.id); return ' sort-mine' + (it && (it.status === 'draft' || (it.status === 'trash' && !o.image)) ? ' sort-dim' : ''); },
        badge: function (o) { var it = item(o._sort.id); return badge(it, !!o.image); },
        photoAction: function (act, p) {
          if (!p || !p._sort) { if (act === 'info' || act === 'title') return false; readOnly(); return true; }
          var it = item(p._sort.id);
          if (!it) return true;
          if (act === 'fav') { edit(it.id, function (y) { y.favorite = !y.favorite; }); return true; }
          if (act === 'info' || act === 'title') {
            A.ask('照片資訊', [
              { key: 'd', label: '日期', type: 'date', past: true, value: it.dateISO }, { key: 'h', label: '時間', type: 'time', value: it.timeHM },
              { key: 'text', label: '說明（照片資訊裡的一句話）', type: 'textarea', value: it.text }
            ]).then(function (v) { if (v) edit(it.id, function (y) { y.dateISO = v.d; y.timeHM = v.h; y.text = v.text; }); });
            return true;
          }
          var n = (it.images || []).length;
          A.menu('這張照片（SORT）', [
            { label: '公開（放在圖庫）', value: 'public', on: it.status === 'public' },
            { label: '私密（只在「已隱藏」）', value: 'private', on: it.status === 'private' },
            { label: '垃圾桶（放在「最近刪除」）', value: 'trash', on: it.status === 'trash' },
            n > 1 ? { label: '從這一組拿掉這張', value: 'one', danger: true } : { label: '從 SORT 刪掉', value: 'all', danger: true }
          ]).then(function (v) {
            if (!v) return;
            if (v === 'one') edit(it.id, function (y) { y.images.splice(p._sort.j, 1); });
            else if (v === 'all') { A.removeItem(game, it.id); back(); }
            else edit(it.id, function (y) { y.status = v; });
          });
          return true;
        },
        noteText: function (n, text) {
          clearTimeout(noteTimer);
          noteTimer = setTimeout(function () { edit(n._sort.id, function (x) { x.text = text; }, true); engCache = null; A.refreshTop(); }, 400);
        },
        noteDelete: function (n) {
          if (!n || !n._sort) { readOnly(); return; }
          A.confirmPop('刪除這則備忘錄？（只是不想放進遊戲的話，改成「垃圾桶」就好）', '刪除', true).then(function (ok) { if (ok) { A.removeItem(game, n._sort.id); back(); } });
        },
        noteNew: function () { ntNew(true); },
        forum: function (kind, o) { fmEdit(kind, o || {}); },
        pk: function (app, kind, o) { pkHook(app, kind, o || {}); }
      }
    };
    Object.defineProperty(host, 'data', { get: engData });
    return host;
  }
  // 遊戲的設定檔有寫 engine：把 SORT 的 engine/（正本）載入手機裡
  function loadEngine(cb) {
    // kit = 共用工具＋謎題（新 App 都要用），一定要載入
    var G = A.GAMES[game], list = ((G.engine || {}).apps || []).filter(function (a) { return a === 'kit' || a === 'custom' || G.apps.indexOf(a) >= 0; });
    ENG = {}; engStore = {}; engHashFns = []; engCache = null;
    if (!list.length) { cb(); return; }
    var left = list.length;
    list.forEach(function (a) {
      var sc = doc.createElement('script');
      sc.src = new URL('engine/' + a + '.js?d=' + new Date().toISOString().slice(0, 13), location.href).href;
      sc.onload = sc.onerror = function () {
        if (--left) return;
        var host = makeHost(), PK = frame.contentWindow.PhoneKit;
        list.forEach(function (x) { if (PK && PK.apps[x] && x !== 'custom') ENG[x] = PK.apps[x](host); });
        engPK = PK;
        engHost = host;
        cb();
      };
      doc.body.appendChild(sc);
    });
  }
  PAGES.eng = function (p) {
    var parts = (p.hash || '').replace(/^#\//, '').split('/'), app = parts[0];
    if (!ENG[app] && !caEng(app)) { home(); return; }
    if (p.hash !== engLastHash) { engLastHash = p.hash; engHashFns.forEach(function (fn) { try { fn(); } catch (e) {} }); }
    ENG[app].route(parts.slice(1).map(decodeURIComponent));
    if (app === 'photos') {
      var grid = !parts[1] || parts[1] === 'album';
      if (!grid) ptSel = null;
      ptSelHook(); ptSelPaint();
      if (ptSel) { ptSelCtx(); return; }
      var cur = parts[1] === 'view' && ENG.photos.api.current(), sp = cur && cur.p && cur.p._sort ? item(cur.p._sort.id) : null;
      var alb = parts[1] === 'album' && ptAlbums().filter(function (a) { return String(a.id) === parts[2]; })[0];
      // 打開的是 SORT 的影片：這時候才下載（抓好會自動換上）
      if (sp && cur.p.video) { var vsrc0 = (sp.images || [])[cur.p._sort.j]; if (vsrc0) A.imgUrl(game, vsrc0); }
      if (cur && cur.p) {
        var albNow = ptAlbums().filter(function (a) { return String(a.id) === String(cur.p.album); })[0];
        setCtx(sp ? '點日期、愛心、資訊、垃圾桶修改' : '遊戲原本的照片：可以換照片、放進相簿',
          [{ label: '換照片', primary: true, fn: function () { ptSwap(cur); } }, { label: '傳給成員時的回覆' + (ptReplies(cur) ? '（有寫）' : ''), fn: function () { ptRepliesEdit(cur); } }, { label: '相簿：' + (albNow ? albNow.name : '沒有') + (ptAlbumCast(cur.p.album) ? '（' + ptPeopleNames(ptAlbumCast(cur.p.album)) + '）' : ''), fn: function () { ptPickAlbum(cur); } }].concat(sp ? itemActions(sp.id) : []));
      } else if (alb) setCtx('自己建的相簿：照片在「換照片」旁的「相簿」選這個相簿就會放進來；遊戲裡有照片才會顯示這個相簿',
        [{ label: '成員：' + ptCastText(alb.cast), fn: function () { ptAlbumCastEdit(alb); } }, { label: '改名稱', fn: function () { ptAlbumRename(alb); } }, { label: '刪除相簿', danger: true, fn: function () { ptAlbumDel(alb); } }]);
      else setCtx(parts[1] === 'albums' ? '「＋ 新增相簿」建立分類；遊戲裡相簿有照片才會顯示' : '長按照片可以刪除、改成草稿',
        (parts[1] === 'albums' ? [{ label: '＋ 新增相簿', primary: true, fn: function () { ptAlbumNew(); } }, { label: '改相簿名稱', fn: ptRenameAny }] : []).concat([{ label: '加照片', primary: parts[1] !== 'albums', fn: ptAdd }], grid ? [{ label: '選取', fn: function () { ptSel = {}; render(true); } }] : []));
    } else if (app === 'forum') {
      fmCtx(parts);
    } else if (A.PK_APPS.indexOf(app) >= 0 || isCA(app)) {
      pkCtx(app, parts);
    } else if (app === 'notes') {
      var nid = parts[1] === 'n' ? decodeURIComponent(parts[2] || '') : '', it = nid.indexOf('sort_') === 0 ? item(nid.slice(5)) : null;
      setCtx(it ? '直接打字；點日期修改日期' : nid ? '遊戲原本的備忘錄，只能看' : '備忘錄：右下角新增', it ? [
        { label: it.pinned ? '取消釘選' : '釘選', fn: function () { edit(it.id, function (x) { x.pinned = !x.pinned; }); } }
      ].concat(itemActions(it.id)) : []);
    }
  };
  /* ================= 新 App（電話、訊息、地圖、音樂、瀏覽器、購物；手機引擎 engine/*.js）=================
   *   內容寫在遊戲的設定檔（data.js 的 phone、sms、map、music、browser、shop），跟其他設定一樣先存成草稿
   *   PK_SCHEMA = 每個 App 有哪些清單、每一筆有哪些欄位；上方的按鈕照這裡產生（新增、清單、編輯這筆）
   *   欄位 type：text（預設）、textarea、number、check、select、lines（一行一個 → 陣列）；media = 圖片、音樂的欄位 */
  function pkContacts() { return (((D().phone || {}).contacts) || []).map(function (c) { return [c.id, c.name || c.number || c.id]; }); }
  var PK_SCHEMA = {
    phone: { title: '電話', home: '#/phone/contacts', meta: [{ k: 'keypadOnly', label: '畫面', type: 'select', options: [['', '通話紀錄＋聯絡人＋鍵盤'], ['1', '只有鍵盤（和 SOSHO 一樣）']] }], lists: [
      { key: 'contacts', one: '聯絡人', name: function (x) { return x.name || x.number; }, nav: function (x) { return '#/phone/c/' + encodeURIComponent(x.id); }, idp: 'c',
        fields: [{ k: 'name', label: '名字' }, { k: 'number', label: '電話號碼', placeholder: '0912-345-678' }, { k: 'note', label: '備註（聯絡人頁最下面）', type: 'textarea' }],
        media: [{ k: 'avatar', label: '頭貼' }], call: true, clue: true },
      { key: 'recents', one: '通話紀錄', name: function (x) { var c = pkContacts().filter(function (o) { return o[0] === x.who; })[0]; return (c ? c[1] : x.who || '?') + '（' + ({ missed: '未接', in: '打來', out: '打出' }[x.type] || '') + (x.time ? ' ' + x.time : '') + '）'; }, nav: function () { return '#/phone/recents'; },
        fields: [{ k: 'who', label: '誰（聯絡人）', type: 'select', options: function () { return [['', '（不是聯絡人：寫在下面的號碼）']].concat(pkContacts()); } }, { k: '_num', label: '號碼（不是聯絡人才寫）' },
          { k: 'type', label: '種類', type: 'select', options: [['missed', '未接來電（紅字）'], ['in', '打來的'], ['out', '打出去的']] }, { k: 'time', label: '時間（例：昨天、21:30、週一）' }, { k: 'count', label: '幾通（2 以上才顯示）', type: 'number' }],
        nolock: true },
      { key: 'dialable', one: '打得通的號碼', name: function (x) { return (x.name || x.number) + '（不在聯絡人）'; }, nav: function () { return '#/phone'; },
        fields: [{ k: 'number', label: '電話號碼（玩家在鍵盤打這個號碼）' }, { k: 'name', label: '撥號時顯示的名字（可以空白 = 只顯示號碼）' }], call: true, nolock: true }
    ] },
    sms: { title: '訊息', home: '#/sms', lists: [
      { key: 'threads', one: '對話', name: function (x) { return x.name || x.number; }, nav: function (x) { return '#/sms/t/' + encodeURIComponent(x.id); }, idp: 's',
        fields: [{ k: 'name', label: '對方的名字' }, { k: 'number', label: '電話號碼（可以空白）' }, { k: 'contact', label: '電話 App 的聯絡人（聯絡人頁的「訊息」會打開這裡）', type: 'select', options: function () { return [['', '（沒有）']].concat(pkContacts()); } }],
        media: [{ k: 'avatar', label: '頭貼' }], msgs: true, choices: true, clue: true }
    ] },
    map: { title: '地圖', home: '#/map', meta: [{ k: 'name', label: 'App 的名稱（搜尋列、標題）', placeholder: '地圖' },
        { k: 'draw', label: '地圖', type: 'select', options: [['0', '用一張地圖圖片'], ['1', '自己畫（路、區域、地標）']] },
        { k: 'sizeW', label: '自己畫的地圖：寬幾公尺（空白 = 600）', type: 'number' }, { k: 'sizeH', label: '自己畫的地圖：高幾公尺（空白 = 900）', type: 'number' },
        { k: 'zoom', label: '一開始放大幾倍（1 = 剛好螢幕寬）', type: 'number' }], metaMedia: [{ k: 'image', label: '地圖圖片（用圖片時）' }], lists: [
      { key: 'pins', one: '地標', name: function (x) { return x.name || '地標'; }, nav: function (x) { return '#/map/p/' + encodeURIComponent(x.id); }, idp: 'p',
        fields: [{ k: 'name', label: '名字' }, { k: 'text', label: '說明', type: 'textarea' }, { k: 'fields', label: '自己加的欄位（一行一個「名稱：內容」，例：營業時間：10:00–22:00）', type: 'lines' },
          { k: 'x', label: '左右位置（0 = 最左、100 = 最右；也可以點地圖移過去）', type: 'number' }, { k: 'y', label: '上下位置（0 = 最上、100 = 最下）', type: 'number' },
          { k: 'go', label: '玩家可以「去這裡」（卡片多一個按鈕；去了藍點移過去、留下記號，條件、事件規則用得到）', type: 'check' }, { k: 'goText', label: '去了之後卡片上的一句話（選填）', type: 'textarea' }, { k: 'noGoText', label: '「現在去不了」時卡片上的一句話（有設能去的條件才用得到；選填）', type: 'textarea' }],
        media: [{ k: 'image', label: '第一張照片' }], photos: true, clue: true, goIf: true },
      { key: 'roads', one: '路', name: function (x) { return (x.name || '沒有名字的路') + '（' + ({ main: '大道', road: '一般道路', alley: '小巷', walk: '步道' }[x.kind] || '一般道路') + '）'; }, nav: function () { return '#/map'; }, idp: 'r',
        fields: [{ k: 'name', label: '路名' }, { k: 'kind', label: '種類', type: 'select', options: [['main', '大道（黃色、最粗）'], ['road', '一般道路'], ['alley', '小巷'], ['walk', '步道（虛線）']] },
          { k: 'length', label: '長度（公尺；空白 = 照畫的自動算）', type: 'number' }, { k: 'hideName', label: '不顯示路名', type: 'check' }], reshape: 'road', nolock: true },
      { key: 'areas', one: '區域', name: function (x) { return (x.name || '') + '（' + ({ park: '公園', water: '河、湖', building: '建築' }[x.kind] || '建築') + '）'; }, nav: function () { return '#/map'; }, idp: 'a',
        fields: [{ k: 'kind', label: '種類', type: 'select', options: [['park', '公園（綠色）'], ['water', '河、湖（藍色）'], ['building', '建築、街區（灰色）']] }, { k: 'name', label: '名字（顯示在區域中間；可以空白）' }], reshape: 'area', nolock: true }
    ] },
    music: { title: '音樂', home: '#/music', meta: [{ k: 'name', label: 'App 最上面的名稱', placeholder: '音樂' }, { k: 'sub', label: '一句副標（可以空白）' }], lists: [
      { key: 'tracks', one: '歌', name: function (x) { return x.title || '歌'; }, nav: function (x) { return '#/music/p/' + encodeURIComponent(x.id); }, idp: 't',
        fields: [{ k: 'title', label: '歌名' }, { k: 'artist', label: '歌手' }, { k: 'lyrics', label: '歌詞（一行一句）', type: 'textarea', link: false }, { k: 'color', label: '播放畫面的底色（例：#5b4b8a）' }],
        media: [{ k: 'cover', label: '封面' }, { k: 'src', label: '音樂檔', audio: true }], clue: true },
      { key: 'playlists', one: '播放清單', name: function (x) { return (x.name || '播放清單') + '（' + (x.tracks || []).length + ' 首）'; }, nav: function (x) { return '#/music/l/' + encodeURIComponent(x.id); }, idp: 'l',
        fields: [{ k: 'name', label: '清單名稱' }, { k: 'sub', label: '一句說明（例：誰做的；可以空白）' }, { k: 'tracks', label: '有哪些歌（照點的順序）', type: 'multi', options: function () { return ((pkObj('music') || {}).tracks || []).map(function (t) { return [t.id, t.title || t.id]; }); } }],
        media: [{ k: 'cover', label: '清單封面（空白 = 第一首歌的封面）' }], clue: true }
    ] },
    browser: { title: '瀏覽器', home: '#/browser', meta: [{ k: 'searches', label: '手機裡原本就有的搜尋紀錄（一行一個；最上面 = 最近搜的。玩家可以點來搜、逐條刪掉）', type: 'lines' }], lists: [
      { key: 'pages', one: '網頁', name: function (x) { return x.title || x.url || '網頁'; }, nav: function (x) { return '#/browser/p/' + encodeURIComponent(x.id); }, idp: 'w',
        fields: [{ k: 'title', label: '標題' }, { k: 'site', label: '網站名稱（例：校園新聞）' }, { k: 'url', label: '網址（玩家打完整網址會直接打開）', placeholder: 'news.example.com/0921' },
          { k: 'text', label: '內文（一行一段；# 開頭 = 小標題；![](圖片路徑) = 圖片；[文字](網頁id) = 連到另一頁）', type: 'textarea' },
          { k: 'keywords', label: '搜尋得到的字（一行一個）', type: 'lines' }, { k: 'bookmark', label: '放在書籤（起始頁）', type: 'check' }, { k: 'secret', label: '隱藏網頁：只有打對網址或關鍵字才找得到（標題搜不到）', type: 'check' }],
        media: [{ k: 'image', label: '封面圖' }], clue: true }
    ] },
    shop: { title: '購物', home: '#/shop', meta: [{ k: 'name', label: 'App 最上面的名稱', placeholder: '購物' }, { k: 'currency', label: '錢的符號（例：$、NT$、₩）' }], lists: [
      { key: 'items', one: '商品', name: function (x) { return x.name || '商品'; }, nav: function (x) { return '#/shop/i/' + encodeURIComponent(x.id); }, idp: 'i',
        fields: [{ k: 'name', label: '商品名稱' }, { k: 'price', label: '價格', type: 'number' }, { k: 'text', label: '商品說明', type: 'textarea' }, { k: '_buy', label: '玩家可以買（買了變成一筆訂單）', type: 'check' }, { k: 'soldOut', label: '售完', type: 'check' }],
        media: [{ k: 'image', label: '商品圖' }], buyFx: true, clue: true },
      { key: 'orders', one: '訂單', name: function (x) { return (x.date || '') + ' ' + ((x.items || [])[0] || {}).name; }, nav: function (x) { return '#/shop/o/' + encodeURIComponent(x.id); }, idp: 'o',
        fields: [{ k: 'date', label: '日期（例：2025/09/18）' }, { k: 'status', label: '狀態（例：已送達、運送中）' }, { k: 'to', label: '收件人' }, { k: 'note', label: '備註', type: 'textarea' }, { k: 'no', label: '訂單編號（可以空白）' }],
        lines: true, clue: true }
    ] },
    // 道具：SORT 裡背包顯示全部道具（遊戲裡只顯示拿到的）；拿到 = 效果「給道具」，條件「有道具」
    items: { title: '道具', home: '#/items', meta: [{ k: 'name', label: 'App 最上面的名稱', placeholder: '道具' }], lists: [
      { key: 'list', one: '道具', name: function (x) { return x.name || '道具'; }, nav: function (x) { return '#/items/i/' + encodeURIComponent(x.id); }, idp: 'it',
        fields: [{ k: 'name', label: '道具名稱' }, { k: 'text', label: '說明（玩家打開道具看到的字）', type: 'textarea' }],
        media: [{ k: 'image', label: '道具圖' }], nolock: true, nocond: true }
    ] }
  };
  function itOpts() { return (((D().items || {}).list) || []).map(function (x) { return [x.id, x.name || x.id]; }); }
  // 自訂 App（data.js 的 customApps）：每一個的設定、清單都在 customApps[第幾個]
  function caList() { return (D().customApps || []); }
  function caIdx(app) { var L = caList(); for (var i = 0; i < L.length; i++) if (L[i] && String(L[i].id) === String(app)) return i; return -1; }
  function isCA(app) { return !!app && !PK_SCHEMA[app] && caIdx(app) >= 0; }
  function pkBase(app) { return isCA(app) ? ['customApps', caIdx(app)] : [app]; }
  function pkObj(app) { return isCA(app) ? caList()[caIdx(app)] : D()[app]; }
  var CA_STYLES = [['list', '清單：一行一筆（標題、日期、第一句）'], ['grid', '卡片：兩欄大圖（相簿、商品、收藏）'], ['feed', '動態：一篇一篇往下滑，不用點進去（新聞、貼文）']];
  function caSchema(app) {
    var a = pkObj(app) || {};
    return { title: a.name || '自訂 App', home: '#/' + app, custom: true,
      meta: [{ k: 'name', label: 'App 的名稱（最上面的大標題）' }, { k: 'sub', label: '名稱下面的一句小字（可以空白）' }, { k: 'style', label: '樣式', type: 'select', options: CA_STYLES, def: 'list' },
        { k: 'color', label: '主色（例：#5b4b8a；空白 = 紫色）' }, { k: 'bg', label: '底色（例：#fdf6e3；空白 = 淺灰）' }, { k: 'empty', label: '沒有內容時顯示的字（空白 =「還沒有內容」）' }],
      lists: [{ key: 'list', one: '內容', name: function (x) { return x.title || '（沒有標題）'; }, nav: function (x) { return '#/' + app + '/i/' + encodeURIComponent(x.id); }, idp: 'e',
        fields: [{ k: 'title', label: '標題' }, { k: 'sub', label: '小字（日期、作者、地點…可以空白）' }, { k: 'text', label: '內文（![](圖片路徑) = 插圖）', type: 'textarea' }],
        media: [{ k: 'image', label: '圖片' }], clue: true, fx: true, fxLabel: '第一次打開的效果' }] };
  }
  function pkSc(app) { return PK_SCHEMA[app] || caSchema(app); }
  function pkList(app, key) { return (((pkObj(app) || {})[key]) || []); }
  function pkDef(app, key) { return pkSc(app).lists.filter(function (l) { return l.key === key; })[0]; }
  function pkLabel(app, L, x) { return pkSc(app).title + '：' + L.one + '「' + String(L.name(x) || '').slice(0, 14) + '」'; }
  // 整筆改好再寫回去
  function pkWrite(app, key, i, fn, msg) {
    var x0 = pkList(app, key)[i]; if (!x0) return Promise.resolve(false);
    var x = A.clone(x0); if (fn(x) === false) return Promise.resolve(false);
    return ptSetData([{ path: pkBase(app).concat([key, i]), value: x, pretty: true }], pkLabel(app, pkDef(app, key), x), msg || '改好了（存成草稿）');
  }
  function pkPush(app, key, x, label) {
    var cur0 = pkObj(app), ed = !cur0 ? [{ path: pkBase(app), value: (function () { var o = {}; o[key] = [x]; return o; })(), pretty: true }]
      : cur0[key] ? [{ path: pkBase(app).concat([key]), push: x }] : [{ path: pkBase(app).concat([key]), value: [x], pretty: true }];
    // 第一次加內容：主畫面上藏起來的這個 App 打開（道具 App 預設藏著）
    var icons = ((D().home || {}).icons || []), hi = -1;
    icons.forEach(function (a, j) { if (a && a.id === app && a.hidden) hi = j; });
    if (!who && hi >= 0 && !pkList(app, key).length) { ed.push({ path: ['home', 'icons', hi, 'hidden'], value: false }); A.toast('主畫面的「' + (icons[hi].label || pkSc(app).title) + '」打開了（可以在主畫面的 App 設定再藏起來）', 5000); }
    return ptSetData(ed, label, '新增好了（存成草稿）');
  }
  function pkVal(f, x) {
    if (f.k === '_num') return x.who && !pkContacts().some(function (o) { return o[0] === x.who; }) ? x.who : '';
    if (f.k === '_buy') return !!x.buy;
    if (f.k === 'who') return pkContacts().some(function (o) { return o[0] === x.who; }) ? x.who : '';
    var v = x[f.k];
    return f.type === 'lines' ? [].concat(v || []).join('\n') : f.type === 'multi' ? [].concat(v || []) : v == null ? '' : v;
  }
  function pkFields(L, x) {
    return L.fields.map(function (f) {
      return { key: f.k, label: f.label, type: f.type === 'lines' ? 'textarea' : f.type, value: pkVal(f, x), placeholder: f.placeholder || '', options: typeof f.options === 'function' ? f.options() : f.options, link: f.type === 'lines' ? false : f.link };
    });
  }
  function pkSet(L, x, v) {
    L.fields.forEach(function (f) {
      var val = v[f.k];
      if (f.k === '_num') return;
      if (f.k === 'who') { var w = val || String(v._num || '').trim(); if (w) x.who = w; else delete x.who; return; }
      if (f.k === '_buy') { if (val && !x.buy) x.buy = true; if (!val) delete x.buy; return; }
      if (f.type === 'check') { if (val) x[f.k] = true; else delete x[f.k]; return; }
      if (f.type === 'number') { if (String(val).trim() !== '' && !isNaN(+val)) x[f.k] = +val; else delete x[f.k]; return; }
      if (f.type === 'multi') { var ms = [].concat(val || []).filter(Boolean); if (ms.length) x[f.k] = ms; else delete x[f.k]; return; }
      if (f.type === 'lines') { var ls = String(val || '').split('\n').map(function (t) { return t.trim(); }).filter(Boolean); if (ls.length) x[f.k] = ls; else delete x[f.k]; return; }
      if (String(val == null ? '' : val).trim() !== '') x[f.k] = f.type === 'textarea' ? val : String(val).trim(); else delete x[f.k];
    });
    return x;
  }
  function pkNewId(app, L) {
    var ids = pkList(app, L.key).map(function (x) { return String(x.id); }), n = ids.length + 1;
    while (ids.indexOf((L.idp || 'x') + n) >= 0) n++;
    return (L.idp || 'x') + n;
  }
  function pkNew(app, key, extra) {
    var L = pkDef(app, key);
    A.ask('新增' + L.one, pkFields(L, extra || {}), '新增').then(function (v) {
      if (!v) return;
      var x = pkSet(L, Object.assign({}, extra || {}), v);
      if (L.idp) x = Object.assign({ id: pkNewId(app, L) }, x);
      if (app === 'map' && key === 'pins' && x.x == null) { x.x = 50; x.y = 50; }
      pkPush(app, key, x, pkSc(app).title + '：新增' + L.one).then(function (ok) { if (ok && L.nav && L.idp) engNav(L.nav(x)); });
    });
  }
  function pkPickMedia(app, m) {
    if (m.audio) return new Promise(function (res) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*'; inp.style.display = 'none';
      inp.onchange = function () {
        var fl = (inp.files || [])[0]; inp.remove(); if (!fl) { res(null); return; }
        if (fl.size > 15 * 1024 * 1024) { A.toast('音樂檔太大（最多 15MB）'); res(null); return; }
        var ext = (/\.(\w+)$/.exec(fl.name) || [0, 'mp3'])[1].toLowerCase(), path = 'audio/' + app + '_' + Date.now().toString(36) + '.' + ext;
        A.putBlob(path, fl); res(path);
      };
      document.body.appendChild(inp); inp.click();
    });
    return A.pickMedia(game, app, { multiple: false }).then(function (ms) { return ms && ms[0] && !ms[0].video ? ms[0].path : null; });
  }
  // 一筆的選單
  function pkItem(app, key, i) {
    var L = pkDef(app, key), x = pkList(app, key)[i], SS = window.SORT_STORY; if (!x) return;
    var nm = L.name(x), md = function (d) { return d ? (+d.slice(0, 2)) + '/' + (+d.slice(3)) : ''; };
    A.menu(L.one + '：' + String(nm || '').slice(0, 16), groups([
      ['基本', [{ label: '改內容', value: 'edit' }].concat((L.media || []).map(function (m) { return { label: (x[m.k] ? '換' : '＋ ') + m.label + (x[m.k] ? '（或拿掉）' : ''), value: 'm:' + m.k }; }),
        L.photos ? [{ label: '更多照片（' + (x.images || []).length + ' 張）', value: 'photos' }] : [],
        L.reshape ? [{ label: '調整轉彎點（在地圖上拖曳）', value: 'reshape' }] : [],
        L.call ? [{ label: (x.call ? '通話劇本（' + pkCallLines(x.call) + ' 句）' : '＋ 打過去接通後說的話（通話劇本）'), value: 'call', hint: x.call ? '' : '沒寫 = 無人接聽' }] : [],
        L.msgs ? [{ label: '訊息內容（' + (x.messages || []).length + ' 則）', value: 'msgs' }, { label: '＋ 傳一張照片', value: 'msgimg' }] : [],
        L.choices ? [{ label: '玩家可以回的話（' + (x.choices || []).length + ' 句）', value: 'choices' }] : [],
        L.lines ? [{ label: '訂單裡的商品（' + (x.items || []).length + ' 樣）', value: 'lines' }] : [],
        L.fx ? [{ label: (L.fxLabel || '組合之後') + '：' + (x.effects && SS ? SS.kk.fxSummary(game, x.effects) : '沒有其他效果'), value: 'fx' }] : [],
        L.buyFx && x.buy ? [{ label: '買了之後：' + (x.buy.effects && SS ? SS.kk.fxSummary(game, x.buy.effects) : '只記錄旗標 buy_' + x.id), value: 'buyfx' }] : [])],
      L.nocond ? ['條件', []] : ['條件', [{ label: '哪天出現：' + (md(x.from) || '一開始就有'), value: 'from' }, { label: '哪天起消失：' + (md(x.until) || '不會消失'), value: 'until' },
        { label: '條件：' + (x.if && SS ? SS.kk.condSummary(game, x.if) : '不限'), value: 'cond' }].concat(L.goIf && x.go ? [{ label: '什麼時候能「去這裡」：' + (x.goIf && SS ? SS.kk.condSummary(game, x.goIf) : '隨時都能去'), value: 'goif', hint: '不符合時按鈕變灰「現在去不了」' }] : [])],
      ['互動', [L.clue && SS ? { label: (L.hint && /線索/.test(L.hint) ? '播放' : '打開') + '就找到的線索：' + (x.clue ? SS.kk.clueName(game, x.clue) : '沒有'), value: 'clue' } : null,
        !L.nolock && SS && SS.kk.puzzleEdit ? { label: '謎題鎖：' + (x.puzzle ? SS.kk.puzzleSummary(game, x.puzzle) : '沒有'), value: 'pz' } : null]],
      ['其他', [i > 0 ? { label: '往上移', value: 'up' } : null, i < pkList(app, key).length - 1 ? { label: '往下移', value: 'down' } : null, { label: '刪除這' + (L.one === '歌' ? '首' : '個') + L.one, value: 'del', danger: true }]]
    ])).then(function (w) {
      if (!w) return;
      var wr = function (fn, msg) { return pkWrite(app, key, i, fn, msg); };
      if (w === 'edit') A.ask(L.one, pkFields(L, x)).then(function (v) { if (v) wr(function (y) { pkSet(L, y, v); }); });
      else if (w.indexOf('m:') === 0) {
        var m = L.media.filter(function (z) { return z.k === w.slice(2); })[0];
        (x[m.k] ? A.menu(m.label, [{ label: '換一個', value: 'sw' }, { label: '拿掉', value: 'rm', danger: true }]) : Promise.resolve('sw')).then(function (z) {
          if (z === 'rm') wr(function (y) { delete y[m.k]; });
          if (z === 'sw') pkPickMedia(app, m).then(function (path) { if (path) wr(function (y) { y[m.k] = path; }); });
        });
      }
      else if (w === 'photos') {
        var ims = x.images || [];
        A.menu('更多照片（卡片上第一張後面）', [{ label: '＋ 匯入照片（可以一次選很多張）', value: 'add' }].concat(ims.map(function (src, k) { return { label: '拿掉第 ' + (k + 2) + ' 張（' + String(src).split('/').pop() + '）', value: 'rm' + k, danger: true }; }))).then(function (z) {
          if (z === 'add') A.pickMedia(game, app, { multiple: true }).then(function (ms) { var ps = (ms || []).filter(function (m) { return m && m.path; }).map(function (m) { return m.path; }); if (ps.length) wr(function (y) { y.images = (y.images || []).concat(ps); }, '加好了'); });
          else if (z && z.indexOf('rm') === 0) wr(function (y) { y.images.splice(+z.slice(2), 1); if (!y.images.length) delete y.images; }, '拿掉了');
        });
      }
      else if (w === 'reshape') { engNav('#/map', true); setTimeout(function () { if (ENG.map && ENG.map.api.reshape) ENG.map.api.reshape(L.reshape, i); }, 300); }
      else if (w === 'call') pkCall(app, key, i);
      else if (w === 'msgs') pkMsgs(app, key, i);
      else if (w === 'msgimg') A.menu('誰傳的照片？', [{ label: '對方', value: 'them' }, { label: '我（玩家）', value: 'me' }]).then(function (who) {
        if (who) A.pickMedia(game, 'sms', { multiple: false }).then(function (ms) { if (ms && ms[0]) wr(function (y) { y.messages = (y.messages || []).concat([{ who: who, image: ms[0].path }]); }, '加好了'); });
      });
      else if (w === 'choices') pkChoices(app, key, i);
      else if (w === 'lines') pkLines(app, key, i);
      else if (w === 'fx') Promise.resolve(SS.kk.fxEdit(game, x.effects || {})).then(function (e) { if (e === null) return; wr(function (y) { if (e === undefined || !Object.keys(e).length) delete y.effects; else y.effects = e; }); });
      else if (w === 'buyfx') Promise.resolve(SS.kk.fxEdit(game, (x.buy && x.buy.effects) || {})).then(function (e) { if (e === null) return; wr(function (y) { y.buy = typeof y.buy === 'object' ? y.buy : {}; if (e === undefined || !Object.keys(e).length) delete y.buy.effects; else y.buy.effects = e; if (!Object.keys(y.buy).length) y.buy = true; }); });
      else if (w === 'from' || w === 'until') A.ask(w === 'from' ? '哪天出現（空白 = 一開始就有）' : '哪天起消失（空白 = 不會消失）', [{ key: 'd', label: '日期', type: 'date', past: true, value: isoOfMD(x[w]) }]).then(function (v) { if (v) wr(function (y) { fmFrom(y, v.d, w); }); });
      else if (w === 'cond') Promise.resolve(SS.kk.condEdit(game, x.if)).then(function (c) { if (c === null) return; wr(function (y) { if (c === undefined) delete y.if; else y.if = c; }); });
      else if (w === 'goif') Promise.resolve(SS.kk.condEdit(game, x.goIf)).then(function (c) { if (c === null) return; wr(function (y) { if (c === undefined) delete y.goIf; else y.goIf = c; }); });
      else if (w === 'clue') A.ask('找到的覺醒線索', [{ key: 'c', label: '覺醒線索', type: 'select', value: x.clue || '', options: [['', '（沒有）']].concat(fmClues()) }]).then(function (v) { if (v) wr(function (y) { if (v.c) y.clue = v.c; else delete y.clue; }); });
      else if (w === 'pz') Promise.resolve(SS.kk.puzzleEdit(game, x.puzzle, L.one + '的謎題鎖')).then(function (pz) { if (pz === null) return; wr(function (y) { if (pz === undefined) delete y.puzzle; else y.puzzle = pz; }); });
      else if (w === 'up' || w === 'down') {
        var arr = A.clone(pkList(app, key)), j = w === 'up' ? i - 1 : i + 1, t = arr[j]; arr[j] = arr[i]; arr[i] = t;
        ptSetData([{ path: pkBase(app).concat([key]), value: arr, pretty: true }], pkLabel(app, L, x) + ' 移動', '移好了');
      }
      else if (w === 'del') delConfirm('刪除' + L.one + '「' + (nm || '') + '」？', { app: app, list: key, x: x }).then(function (ok) {
        if (ok) ptSetData([{ path: pkBase(app).concat([key, i]), remove: true }], pkLabel(app, L, x) + ' 刪除', '刪掉了').then(function (d) { if (d && pkSc(app).home) engNav(pkSc(app).home, true); });
      });
    });
  }
  function pkCallLines(c) { var n = 0; [].concat(c || []).forEach(function (v) { Object.keys((v && v.nodes) || {}).forEach(function (k) { n += ((v.nodes[k] || {}).lines || []).length; }); }); return n; }
  // 通話劇本：沿用 KakaoTalk 的通話劇本編輯器（只有一個版本）
  function pkCall(app, key, i) {
    var x = pkList(app, key)[i], SS = window.SORT_STORY; if (!x || !SS) return;
    var c0 = Array.isArray(x.call) ? x.call[0] : x.call;
    var go = function () {
      var c = Object.assign({ room: x.name || x.number || '對方', _out: true }, c0 ? A.clone(c0) : { start: 'start', nodes: { start: { lines: [] } } });
      Promise.resolve(SS.kk.callEdit(game, c)).then(function (c2) {
        if (!c2) return; delete c2.room; delete c2._out; delete c2.forced;
        pkWrite(app, key, i, function (y) { if (Array.isArray(y.call)) y.call[0] = c2; else y.call = c2; });
      });
    };
    if (!c0) { go(); return; }
    A.menu('打給' + (x.name || x.number) + '時', [{ label: '通話內容（' + pkCallLines(x.call) + ' 句）', value: 'e' }, { label: '刪除通話劇本（變成無人接聽）', value: 'd', danger: true }]).then(function (v) {
      if (v === 'e') go();
      if (v === 'd') A.confirmPop('刪除通話劇本？', '刪除', true).then(function (ok) { if (ok) pkWrite(app, key, i, function (y) { delete y.call; }, '刪掉了'); });
    });
  }
  // 簡訊：一行一則「對方：…」「我：…」；「--- 9/21 20:10」= 時間分隔線；照片那則寫成「對方：[照片] 路徑」
  function pkMsgs(app, key, i) {
    var x = pkList(app, key)[i]; if (!x) return;
    var old = x.messages || [];
    var txt = old.map(function (m) { return (m.time ? '--- ' + m.time + '\n' : '') + (m.who === 'me' ? '我' : '對方') + '：' + (m.image ? '[照片] ' + m.image + (m.text ? ' ' : '') : '') + (m.text || ''); }).join('\n');
    A.ask('和' + (x.name || x.number || '對方') + '的訊息', [{ key: 't', label: '一行一則「對方：…」或「我：…」；「--- 9/21 20:10」= 時間；照片：「對方：[照片] 路徑」（用「＋ 傳一張照片」加比較方便）', type: 'textarea', value: txt }], '存起來').then(function (v) {
      if (!v) return;
      var out = [], bad = [], time = null;
      String(v.t || '').replace(/\r/g, '').split('\n').forEach(function (line) {
        if (!line.trim()) return;
        var tm = /^\s*-{2,}\s*(.*)$/.exec(line); if (tm) { time = tm[1].trim(); return; }
        var m = /^\s*([^：:\t]{1,12})\s*[：:\t]\s*(.*)$/.exec(line); if (!m) { bad.push(line); return; }
        var who = /^(我|me|玩家)$/i.test(m[1].trim()) ? 'me' : 'them', body = m[2], img = /^\[照片\]\s*(\S+)\s*(.*)$/.exec(body);
        var o = {}, prev = old[out.length];
        if (prev && (prev.text || '') === (img ? img[2] : body)) Object.keys(prev).forEach(function (k) { if (k !== 'time') o[k] = prev[k]; });
        o.who = who; delete o.text; delete o.image;
        if (img) { o.image = img[1]; if (img[2]) o.text = img[2]; } else o.text = body;
        if (time) { o.time = time; time = null; }
        out.push(o);
      });
      if (bad.length) { A.toast('這幾行看不出是誰傳的，沒有存：' + bad.slice(0, 2).join(' / '), 5000); return; }
      pkWrite(app, key, i, function (y) { y.messages = out; });
    });
  }
  // 玩家可以回的話：每一句可以有條件、選了之後的效果、對方的回覆
  function pkChoices(app, key, i) {
    var x = pkList(app, key)[i], SS = window.SORT_STORY; if (!x) return;
    var cs = x.choices || [];
    A.menu('玩家可以回的話', [{ label: '＋ 加一句', value: 'add' }].concat(cs.map(function (c, k) {
      return { label: c.text + (c.replies && c.replies.length ? '（對方回 ' + c.replies.length + ' 則）' : ''), value: String(k), hint: (c.if && SS ? '條件：' + SS.kk.condSummary(game, c.if) + '　' : '') + (c.effects && SS ? '效果：' + SS.kk.fxSummary(game, c.effects) : '') };
    }))).then(function (w) {
      if (w == null) return;
      if (w === 'add') { pkChoiceForm({}, '加一句').then(function (c) { if (c) pkWrite(app, key, i, function (y) { y.choices = (y.choices || []).concat([c]); }, '加好了'); }); return; }
      var k = +w, c = cs[k];
      A.menu(c.text, [{ label: '改這句、對方的回覆', value: 'e' }, { label: '什麼時候可以選：' + (c.if && SS ? SS.kk.condSummary(game, c.if) : '一直可以'), value: 'cond' },
        { label: '選了之後：' + (c.effects && SS ? SS.kk.fxSummary(game, c.effects) : '沒有效果'), value: 'fx' }, { label: '刪除這句', value: 'del', danger: true }]).then(function (z) {
        if (z === 'e') pkChoiceForm(c, '改這句').then(function (c2) { if (c2) pkWrite(app, key, i, function (y) { y.choices[k] = c2; }); });
        if (z === 'cond') Promise.resolve(SS.kk.condEdit(game, c.if)).then(function (cc) { if (cc === null) return; pkWrite(app, key, i, function (y) { if (cc === undefined) delete y.choices[k].if; else y.choices[k].if = cc; }); });
        if (z === 'fx') Promise.resolve(SS.kk.fxEdit(game, c.effects || {})).then(function (e) { if (e === null) return; pkWrite(app, key, i, function (y) { if (e === undefined || !Object.keys(e).length) delete y.choices[k].effects; else y.choices[k].effects = e; }); });
        if (z === 'del') pkWrite(app, key, i, function (y) { y.choices.splice(k, 1); if (!y.choices.length) delete y.choices; }, '刪掉了');
      });
    });
  }
  function pkChoiceForm(c, title) {
    return A.ask(title, [{ key: 't', label: '玩家回的話', type: 'textarea', value: c.text || '' },
      { key: 'r', label: '對方的回覆（一行一則；可以空白）', type: 'textarea', value: (c.replies || []).map(function (r) { return r.text || ''; }).join('\n') },
      { key: 'w', label: '對方過幾秒回（每一則）', type: 'number', value: c.replies && c.replies[0] && c.replies[0].wait != null ? c.replies[0].wait : 3 }]).then(function (v) {
      if (!v || !String(v.t || '').trim()) return null;
      var n = A.clone(c); n.text = v.t.trim();
      var rs = String(v.r || '').split('\n').map(function (t) { return t.trim(); }).filter(Boolean), wt = String(v.w).trim() === '' ? 3 : +v.w;
      if (rs.length) n.replies = rs.map(function (t, j) { var o = Object.assign({}, (c.replies || [])[j] || {}); o.text = t; if (wt !== 3) o.wait = wt; else delete o.wait; return o; }); else delete n.replies;
      return n;
    });
  }
  // 訂單裡的商品：一行一樣「名稱｜價格｜數量」
  function pkLines(app, key, i) {
    var x = pkList(app, key)[i]; if (!x) return;
    A.ask('訂單裡的商品', [{ key: 't', label: '一行一樣「名稱｜價格｜數量」（例：玫瑰花｜300｜2）', type: 'textarea', link: false, value: (x.items || []).map(function (it) { return [it.name || '', it.price != null ? it.price : '', it.qty || 1].join('｜'); }).join('\n') }], '存起來').then(function (v) {
      if (!v) return;
      var old = x.items || [];
      var out = String(v.t || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l, j) {
        var p = l.split(/[｜|]/).map(function (t) { return t.trim(); }), o = Object.assign({}, old[j] || {});
        o.name = p[0]; if (p[1] !== undefined && p[1] !== '' && !isNaN(+p[1])) o.price = +p[1]; else delete o.price;
        if (+p[2] > 1) o.qty = +p[2]; else delete o.qty;
        return o;
      });
      pkWrite(app, key, i, function (y) { y.items = out; });
    });
  }
  function pkMeta(app) {
    var sc = pkSc(app), M0 = pkObj(app) || {};
    A.ask(sc.title + '：App 設定', sc.meta.map(function (f) { return { key: f.k, label: f.label, type: f.type, options: f.options, value: M0[f.k] == null ? (f.def || '') : f.type === 'lines' ? [].concat(M0[f.k]).join('\n') : M0[f.k], type: f.type === 'lines' ? 'textarea' : f.type, link: f.type === 'lines' ? false : f.link, placeholder: f.placeholder || '' }; })).then(function (v) {
      if (!v) return;
      // 清空的欄位：原本有填 → 拿掉（遊戲改回預設）；原本就沒有 → 不動
      var ed = sc.meta.map(function (f) {
        var val = String(v[f.k] == null ? '' : v[f.k]).trim(), out;
        if (f.type === 'lines') { out = val.split('\n').map(function (t) { return t.trim(); }).filter(Boolean); if (!out.length) out = ''; }
        else out = f.type === 'number' ? (val === '' ? '' : +val) : val;
        if (out === '') out = M0[f.k] != null ? null : undefined;
        return { path: pkBase(app).concat([f.k]), value: out };
      }).filter(function (e) { return e.value !== undefined; });
      if (!pkObj(app)) { var o = {}; ed.forEach(function (e) { o[e.path[e.path.length - 1]] = e.value; }); ptSetData([{ path: pkBase(app), value: o, pretty: true }], sc.title + '設定', '改好了（存成草稿）'); return; }
      if (sc.custom) { var hi = caIcons(app); if (hi >= 0 && String(v.name || '').trim()) ed.push({ path: ['home', 'icons', hi, 'label'], value: String(v.name).trim() }); }
      if (ed.length) ptSetData(ed, sc.title + '設定', '改好了（存成草稿）');
    });
  }
  function pkMetaMedia(app, m) {
    pkPickMedia(app, m).then(function (path) {
      if (!path) return;
      ptSetData(pkObj(app) ? [{ path: pkBase(app).concat([m.k]), value: path }] : [{ path: pkBase(app), value: (function () { var o = {}; o[m.k] = path; return o; })(), pretty: true }], pkSc(app).title + '：' + m.label, '換好了（存成草稿）');
    });
  }
  /* ---------------- 從試算表貼上很多筆（Google 試算表、Excel 選起來複製 → 貼上；第一列是欄位名稱） ---------------- */
  function sheetParse(t) {
    t = String(t || '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');
    var first = t.split('\n')[0], sep = first.indexOf('\t') >= 0 ? '\t' : first.indexOf(',') >= 0 ? ',' : first.indexOf('，') >= 0 ? '，' : '\t';
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; continue; }
      if (c === '"' && cell === '') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    row.push(cell); rows.push(row);
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim(); }); });
  }
  function shortLabel(s) { return String(s || '').split(/[（(]/)[0].trim(); }
  function pkImportCols(L) {
    return L.fields.filter(function (f) { return f.k.charAt(0) !== '_' || f.k === '_buy'; }).map(function (f) { return { f: f, name: shortLabel(f.label) }; })
      .concat((L.media || []).filter(function (m) { return !m.audio; }).map(function (m) { return { m: m, name: shortLabel(m.label) + '（圖片路徑）' }; }));
  }
  function pkImport(app, key) {
    var L = pkDef(app, key), cols = pkImportCols(L);
    A.ask('從試算表貼上' + L.one, [{ key: 't', type: 'textarea', value: '', link: false,
      label: '在試算表選起來複製，貼在這裡。第一列寫欄位名稱：' + cols.map(function (c) { return c.name; }).join('、') + '（用得到的就好，順序不拘）' }], '下一步').then(function (v) {
      if (!v || !String(v.t || '').trim()) return;
      var rows = sheetParse(v.t); if (rows.length < 2) { A.toast('至少要兩列：第一列欄位名稱，下面每列一個' + L.one, 4000); return; }
      var norm = function (s) { return shortLabel(s).replace(/\s/g, '').toLowerCase(); };
      var map = rows[0].map(function (h) { var n = norm(h); return cols.filter(function (c) { return norm(c.name) === n || c.f && c.f.k.toLowerCase() === n || c.m && c.m.k.toLowerCase() === n; })[0] || null; });
      var unknown = rows[0].filter(function (h, j) { return !map[j] && String(h).trim(); });
      if (!map.some(Boolean)) { A.toast('第一列的欄位名稱都認不得。可以用：' + cols.map(function (c) { return c.name; }).join('、'), 6000); return; }
      var ids = pkList(app, key).map(function (x) { return String(x.id); }), n = ids.length + 1;
      var newId = function () { while (ids.indexOf((L.idp || 'x') + n) >= 0) n++; ids.push((L.idp || 'x') + n); return (L.idp || 'x') + n; };
      var yes = /^(1|是|有|要|v|✓|✔|y|yes|true|o|○|◯)$/i;
      var xs = rows.slice(1).map(function (r) {
        var val = {}, med = {};
        L.fields.forEach(function (f) { val[f.k] = f.type === 'check' ? false : ''; });
        map.forEach(function (c, j) {
          if (!c) return; var cell = String(r[j] == null ? '' : r[j]).trim();
          if (c.m) { if (cell) med[c.m.k] = cell; return; }
          var f = c.f;
          if (f.type === 'check') val[f.k] = yes.test(cell);
          else if (f.type === 'select') { var os = typeof f.options === 'function' ? f.options() : f.options || [], o = os.filter(function (x) { return String(x[0]) === cell || shortLabel(x[1]) === cell || x[1] === cell; })[0]; val[f.k] = o ? o[0] : cell; }
          else if (f.type === 'lines') val[f.k] = cell.replace(/[、／|]/g, '\n');
          else val[f.k] = cell;
        });
        var x = pkSet(L, {}, val); Object.keys(med).forEach(function (k) { x[k] = med[k]; });
        if (!Object.keys(x).length) return null;
        if (L.idp) x = Object.assign({ id: newId() }, x);
        if (app === 'map' && x.x == null) { x.x = 50; x.y = 50; }
        return x;
      }).filter(Boolean);
      if (!xs.length) { A.toast('下面的列都是空的', 3000); return; }
      A.menu('加入 ' + xs.length + ' 個' + L.one + '？', [{ head: xs.slice(0, 6).map(function (x) { return L.name(x) || '（沒有名字）'; }).join('、') + (xs.length > 6 ? '…' : '') + (unknown.length ? '｜認不得、略過的欄位：' + unknown.join('、') : '') },
        { label: '加入', value: 'ok' }]).then(function (ok) {
        if (ok !== 'ok') return;
        var cur0 = pkObj(app), ed;
        if (!cur0) { var o = {}; o[key] = xs; ed = [{ path: pkBase(app), value: o, pretty: true }]; }
        else if (!cur0[key]) ed = [{ path: pkBase(app).concat([key]), value: xs, pretty: true }];
        else ed = xs.map(function (x) { return { path: pkBase(app).concat([key]), push: x }; });
        var icons = ((D().home || {}).icons || []);
        icons.forEach(function (a, j) { if (!who && a && a.id === app && a.hidden && !pkList(app, key).length) ed.push({ path: ['home', 'icons', j, 'hidden'], value: false }); });
        ptSetData(ed, pkSc(app).title + '：從試算表加入 ' + xs.length + ' 個' + L.one, '加好了 ' + xs.length + ' 個（存成草稿）');
      });
    });
  }
  // 清單：點一筆 → 打開它（看得到的話）＋選單
  function pkListMenu(app, key) {
    var L = pkDef(app, key), xs = pkList(app, key);
    A.menu(L.one + '（' + xs.length + '）', [{ label: '＋ 新增' + L.one, value: 'add' }, { label: '＋ 從試算表貼上很多個', value: 'imp' }].concat(xs.map(function (x, i) {
      return { label: L.name(x) || '（沒有名字）', value: String(i), hint: [x.from ? (+x.from.slice(0, 2)) + '/' + (+x.from.slice(3)) + ' 起' : '', x.if ? '有條件' : '', x.puzzle ? '謎題鎖' : ''].filter(Boolean).join('、') };
    }))).then(function (w) {
      if (w == null) return;
      if (w === 'add') { pkNew(app, key); return; }
      if (w === 'imp') { pkImport(app, key); return; }
      var x = xs[+w];
      if (L.nav && L.idp && x && x.id != null) engNav(L.nav(x));
      setTimeout(function () { pkItem(app, key, +w); }, L.nav && L.idp ? 250 : 0);
    });
  }
  // 引擎裡的編輯掛勾（目前：地圖點空白的地方）
  function pkHook(app, kind, o) {
    if (app !== 'map') return;
    if (kind === 'tap') {
      var cur = ENG.map && ENG.map.api.current(), pin = cur ? pkList('map', 'pins')[cur.i] : null, me = (pkObj('map') || {}).me;
      A.menu('地圖上的這裡（' + o.x + ', ' + o.y + '）', [{ label: '＋ 在這裡放新地標', value: 'new' }, pin ? { label: '把「' + (pin.name || '地標') + '」移到這裡', value: 'mv' } : null,
        { label: '把「玩家的位置」（藍點）放在這裡', value: 'me' }, me ? { label: '拿掉藍點', value: 'nome', danger: true } : null].filter(Boolean)).then(function (w) {
        if (w === 'new') pkNew('map', 'pins', { x: o.x, y: o.y });
        if (w === 'mv') pkWrite('map', 'pins', cur.i, function (y) { y.x = o.x; y.y = o.y; }, '移好了');
        if (w === 'me') ptSetData([{ path: ['map', 'me'], value: [o.x, o.y] }], '地圖：玩家的位置', '放好了（存成草稿）');
        if (w === 'nome') ptSetData([{ path: ['map', 'me'], value: null }], '地圖：玩家的位置', '拿掉了');
      });
    }
    else if (kind === 'pinAt') pkNew('map', 'pins', { x: o.x, y: o.y });
    else if (kind === 'road' || kind === 'area') {
      var key = kind === 'road' ? 'roads' : 'areas';
      if (o.i != null) pkWrite('map', key, o.i, function (y) { y.pts = o.pts; }, kind === 'road' ? '路改好了（長 ' + o.length + ' 公尺）' : '區域改好了');
      else pkNew('map', key, kind === 'road' ? { kind: 'road', pts: o.pts } : { kind: 'park', pts: o.pts });
    }
    else if (kind === 'roadTap') pkItem('map', 'roads', o.i);
    else if (kind === 'areaTap') pkItem('map', 'areas', o.i);
  }
  function caIcons(app) { var L = (D().home || {}).icons || []; for (var j = 0; j < L.length; j++) if (L[j] && L[j].id === app) return j; return -1; }
  // 新增自訂 App：名稱、樣式、顏色 → customApps 多一個、主畫面多一個圖示（自動產生：色塊＋第一個字）
  function caNew() {
    A.ask('新增自訂 App', [{ key: 'name', label: 'App 的名稱（例：日記、病歷、校園新聞、相簿）' }, { key: 'style', label: '樣式', type: 'select', value: 'list', options: CA_STYLES },
      { key: 'color', label: '圖示和主色（例：#5b4b8a）', value: '#6f52e8' }], '新增').then(function (v) {
      if (!v || !String(v.name || '').trim()) return;
      var ids = caList().map(function (a) { return a.id; }), n = ids.length + 1; while (ids.indexOf('ca' + n) >= 0 || PK_SCHEMA['ca' + n]) n++;
      var id = 'ca' + n, nm = String(v.name).trim(), col = /^#[0-9a-f]{3,8}$/i.test(String(v.color || '').trim()) ? String(v.color).trim() : '#6f52e8';
      var app = { id: id, name: nm, style: v.style || 'list', list: [] }; if (col !== '#6f52e8') app.color = col;
      var ic = { id: id, label: nm, icon: engPK.customIcon(nm, col) };
      var ed = [D().customApps ? { path: ['customApps'], push: app } : { path: ['customApps'], value: [app], pretty: true }, (D().home || {}).icons ? { path: ['home', 'icons'], push: ic } : { path: ['home', 'icons'], value: [ic] }];
      ptSetData(ed, '新增自訂 App「' + nm + '」', '新增好了（存成草稿）').then(function (ok) { if (ok && caEng(id)) go('eng', { hash: '#/' + id }); });
    });
  }
  function caIcon(app) {
    var hi = caIcons(app), a = pkObj(app) || {};
    if (hi < 0) { A.toast('主畫面沒有這個 App 的圖示'); return; }
    A.menu('圖示', [{ label: '選一張圖片', value: 'img' }, { label: '用色塊＋一個字（可以是 emoji）', value: 'gen' }]).then(function (w) {
      if (w === 'img') A.pickMedia(game, 'icon', { multiple: false }).then(function (ms) { if (ms && ms[0] && !ms[0].video) ptSetData([{ path: ['home', 'icons', hi, 'icon'], value: ms[0].path }], a.name + '：換圖示', '換好了'); });
      if (w === 'gen') A.ask('色塊圖示', [{ key: 'ch', label: '一個字或 emoji', value: Array.from(String(a.name || '？'))[0] }, { key: 'c', label: '顏色（例：#5b4b8a）', value: a.color || '#6f52e8' }]).then(function (v) {
        if (v) ptSetData([{ path: ['home', 'icons', hi, 'icon'], value: engPK.customIcon(v.ch || a.name, String(v.c || '').trim() || '#6f52e8') }], a.name + '：換圖示', '換好了');
      });
    });
  }
  function delConfirm(title, t) { return window.SORT_GRAPH && window.SORT_STORY && window.SORT_STORY.state(game) ? window.SORT_GRAPH.confirmDel(game, title, t) : A.confirmPop(title, '刪除', true); }
  function caDel(app) {
    var a = pkObj(app) || {}, i = caIdx(app), hi = caIcons(app);
    delConfirm('刪除自訂 App「' + (a.name || app) + '」和裡面的 ' + (a.list || []).length + ' 筆內容？', { app: app }).then(function (ok) {
      if (!ok) return;
      var ed = [{ path: ['customApps', i], remove: true }]; if (hi >= 0) ed.push({ path: ['home', 'icons', hi], remove: true });
      ptSetData(ed, '刪除自訂 App「' + (a.name || app) + '」', '刪掉了').then(function (d) { if (d) { delete ENG[app]; home(); } });
    });
  }
  function pkCtx(app, parts) {
    var sc = pkSc(app), cur = ENG[app] && ENG[app].api.current && ENG[app].api.current();
    if (cur && cur.list && pkList(app, cur.list)[cur.i]) {
      var L = pkDef(app, cur.list), x = pkList(app, cur.list)[cur.i];
      setCtx('', [{ label: '編輯這' + (L.one === '歌' ? '首' : '個') + L.one, primary: true, fn: function () { pkItem(app, cur.list, cur.i); } }]
        .concat(L.call ? [{ label: x.call ? '通話劇本' : '＋ 通話劇本', fn: function () { pkCall(app, cur.list, cur.i); } }] : [])
        .concat(L.msgs ? [{ label: '訊息內容', fn: function () { pkMsgs(app, cur.list, cur.i); } }, { label: '玩家可以回的話', fn: function () { pkChoices(app, cur.list, cur.i); } }] : [])
        .concat([{ label: '回到列表', fn: function () { engNav(sc.home, true); } }]));
      return;
    }
    var acts = [];
    sc.lists.forEach(function (L, k) {
      acts.push({ label: '＋ 新增' + L.one, primary: k === 0, fn: function () { pkNew(app, L.key); } });
      if (pkList(app, L.key).length) acts.push({ label: L.one + '（' + pkList(app, L.key).length + '）', fn: function () { pkListMenu(app, L.key); } });
    });
    var impL = sc.lists.filter(function (L) { return !L.lines; });
    if (impL.length) acts.push({ label: '從試算表匯入', fn: function () { if (impL.length === 1) pkImport(app, impL[0].key); else A.menu('匯入什麼', impL.map(function (L) { return { label: L.one, value: L.key }; })).then(function (k) { if (k) pkImport(app, k); }); } });
    (sc.metaMedia || []).forEach(function (m) { acts.push({ label: ((pkObj(app) || {})[m.k] ? '換' : '＋ ') + m.label, primary: !(pkObj(app) || {})[m.k], fn: function () { pkMetaMedia(app, m); } }); });
    if (sc.meta) acts.push({ label: 'App 設定', fn: function () { pkMeta(app); } });
    if (sc.custom) acts.push({ label: '換圖示', fn: function () { caIcon(app); } }, { label: '刪除這個 App', danger: true, fn: function () { caDel(app); } });
    setCtx('', acts);
  }
  /* ================= 論壇（data.js 的 forum；手機引擎 engine/forum.js）=================
   *   點文章的標題、內文、匿名、時間、留言直接改；上方的按鈕新增文章、設定出現的時間和條件
   *   改的是遊戲的設定檔（js/data.js），跟其他設定一樣先存成草稿，按「送出」才上傳 */
  function fmD() { return D().forum || null; }
  function fmPost(i) { return ((fmD() || {}).posts || [])[i] || null; }
  function fmCode() { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var k = 0; k < 4; k++) s += c[Math.floor(Math.random() * c.length)]; return s; }
  function fmLabel(p) { return '論壇文章「' + String((p && p.title) || '').slice(0, 14) + '」'; }
  // 整篇文章改好再寫回去（欄位可以加、可以拿掉）
  function fmWrite(i, fn, msg) {
    var p0 = fmPost(i); if (!p0) return Promise.resolve(false);
    var p = A.clone(p0); if (fn(p) === false) return Promise.resolve(false);
    return ptSetData([{ path: ['forum', 'posts', i], value: p, pretty: true }], fmLabel(p), msg || '改好了（存成草稿）');
  }
  function fmCast() { return (D().cast || []).map(function (c) { return [c.id, c.short || c.name || c.id]; }); }
  function fmClues() { var SS = window.SORT_STORY; return SS && SS.kk.allClues ? SS.kk.allClues(game).map(function (k) { return [k, SS.kk.clueName(game, k)]; }) : []; }
  function fmWhoFields(o) {
    return [
      { key: 'who', label: '這個匿名其實是誰（玩家點名字猜對才算）', type: 'select', value: o.who || '', options: [['', '（不設定：猜了只會說看不出來）']].concat(fmCast()) },
      { key: 'whoClue', label: '猜對的話找到的覺醒線索', type: 'select', value: o.whoClue || '', options: [['', '（不用：猜對只記錄旗標）']].concat(fmClues()) }
    ];
  }
  function fmSetWho(o, v) { if (v.who) o.who = v.who; else delete o.who; if (v.who && v.whoClue) o.whoClue = v.whoClue; else delete o.whoClue; }
  // 遊戲期間內的日期 → from（那天起出現）；期間以前的 = 一開始就有
  function fmFrom(o, iso, key) {
    var G = D().game || {};
    if (iso && (!G.startDate || (iso > String(G.startDate) && iso <= String(G.endDate || '9999')))) o[key] = iso.slice(5); else delete o[key];
  }
  function fmAuthors(p) {
    var out = []; [p.author].concat((p.comments || []).map(function (c) { return c && c.by; })).forEach(function (b) { if (b && out.indexOf(b) < 0) out.push(b); });
    return out;
  }
  function fmImgs(p) { return p.images || []; }
  function fmAddImg(i) {
    A.pickMedia(game, 'forum_' + i, { video: true }).then(function (ms) {
      if (!ms || !ms.length) return;
      fmWrite(i, function (p) { p.images = fmImgs(p).concat(ms.map(function (m) { return m.path; })); }, '加好了');
    });
  }
  function fmNewPost() {
    var iso = pvISO() || '', hm = defHM() || '22:00';   // 有在預覽某一天 = 那天；沒有 = 空白（一開始就有）
    return A.ask('新增文章', [
      { key: 'title', label: '標題', value: '' },
      { key: 'text', label: '內文', type: 'textarea', value: '' },
      { key: 'author', label: '匿名代碼（發文的人顯示的名字）', value: fmCode() },
      { key: 'd', label: '發文日期（遊戲期間內的日期 = 那天起才看得到；空白 = 一開始就有）', type: 'date', past: true, value: iso },
      { key: 'h', label: '時間', type: 'time', value: hm }
    ], '新增').then(function (v) {
      if (!v || !String(v.title || v.text || '').trim()) return;
      var p = { id: 'p' + A.uid().slice(-6), title: v.title.trim(), text: v.text, author: (v.author || '').trim() || fmCode() };
      if (v.d) { var d = v.d.split('-'); p.time = (+d[1]) + '/' + (+d[2]) + (v.h ? ' ' + v.h : ''); fmFrom(p, v.d, 'from'); }
      p.comments = [];
      var F0 = fmD(), ed = F0 ? (F0.posts ? [{ path: ['forum', 'posts'], push: p }] : [{ path: ['forum', 'posts'], value: [p], pretty: true }])
        : [{ path: ['forum'], value: { name: 'RCARD', posts: [p] }, pretty: true }];
      ptSetData(ed, '論壇：新增文章「' + p.title.slice(0, 14) + '」', '新增好了（存成草稿）').then(function (ok) { if (ok) engNav('#/forum/p/' + encodeURIComponent(p.id)); });
    });
  }
  function fmMeta() {
    var F0 = fmD() || {};
    A.ask('論壇', [
      { key: 'name', label: '論壇名稱（App 裡最上面）', value: F0.name || 'RCARD' },
      { key: 'sub', label: '一句說明（名稱下面，可以空白）', value: F0.sub || '' },
      { key: 'me', label: '玩家留言時顯示的名字', value: F0.me || '你' },
      { key: 'color', label: '主色（例：#3b6cf6）', value: F0.color || '#3b6cf6' }
    ]).then(function (v) {
      if (!v) return;
      if (!fmD()) { ptSetData([{ path: ['forum'], value: { name: v.name, sub: v.sub, me: v.me, color: v.color, posts: [] }, pretty: true }], '論壇設定', '改好了（存成草稿）'); return; }
      ptSetData(['name', 'sub', 'me', 'color'].map(function (k) { return { path: ['forum', k], value: String(v[k] || '').trim() }; }), '論壇設定', '改好了（存成草稿）');
    });
  }
  function fmWhen(i) {
    var p = fmPost(i), SS = window.SORT_STORY; if (!p) return;
    A.menu('出現、消失', [
      { label: '哪天出現：' + (p.from ? (+p.from.slice(0, 2)) + '/' + (+p.from.slice(3)) : '一開始就有'), value: 'from' },
      { label: '條件：' + (p.if && SS ? SS.kk.condSummary(game, p.if) : '不限'), value: 'cond' },
      { label: '哪天起消失：' + (p.until ? (+p.until.slice(0, 2)) + '/' + (+p.until.slice(3)) : '不會消失'), value: 'until' }
    ]).then(function (w) {
      if (w === 'cond') Promise.resolve(SS.kk.condEdit(game, p.if)).then(function (c) { if (c === null) return; fmWrite(i, function (x) { if (c === undefined) delete x.if; else x.if = c; }); });
      if (w === 'from' || w === 'until') A.ask(w === 'from' ? '哪天出現（空白 = 一開始就有）' : '哪天起消失（空白 = 不會消失）', [{ key: 'd', label: '日期', type: 'date', past: true, value: isoOfMD(p[w]) }]).then(function (v) {
        if (v) fmWrite(i, function (x) { fmFrom(x, v.d, w); });
      });
    });
  }
  function fmCmtForm(p, c, title) {
    var who = fmAuthors(p).filter(function (b) { return b !== c.by; });
    return A.ask(title, [
      { key: 'by', label: '匿名代碼（留言的人）', value: c.by || fmCode(), list: fmAuthors(p).map(function (b) { return { id: b }; }) },
      { key: 'text', label: '內容', type: 'textarea', value: c.text || '' },
      { key: 'replyTo', label: '回覆誰（會往右縮排、前面加 @）', type: 'select', value: c.replyTo || '', options: [['', '（不是回覆）']].concat(who.map(function (b) { return [b, '@' + b]; })) },
      { key: 'time', label: '時間（例：23:50、9/21 08:10）', value: c.time || '' }
    ].concat(fmWhoFields(c)));
  }
  function fmCmtOut(c, v) {
    c.by = String(v.by || '').trim() || fmCode(); c.text = v.text;
    if (v.replyTo) c.replyTo = v.replyTo; else delete c.replyTo;
    if (String(v.time || '').trim()) c.time = v.time.trim(); else delete c.time;
    fmSetWho(c, v); return c;
  }
  function fmCmt(i, ci) {
    var p = fmPost(i), c = p && (p.comments || [])[ci], SS = window.SORT_STORY; if (!c) return;
    var n = p.comments.length;
    A.menu('留言：' + String(c.text || '').slice(0, 16), groups([
      ['基本', [{ label: '改內容、匿名、回覆誰', value: 'edit' }, c.image ? { label: '拿掉照片', value: 'noimg' } : { label: '加一張照片', value: 'img' }]],
      ['條件', [{ label: '哪天出現：' + (c.from ? (+c.from.slice(0, 2)) + '/' + (+c.from.slice(3)) : '跟文章一起'), value: 'from' },
        { label: '條件：' + (c.if && SS ? SS.kk.condSummary(game, c.if) : '不限'), value: 'cond' }]],
      ['其他', [ci > 0 ? { label: '往上移', value: 'up' } : null, ci < n - 1 ? { label: '往下移', value: 'down' } : null, { label: '刪除這則留言', value: 'del', danger: true }]]
    ])).then(function (w) {
      if (w === 'edit') fmCmtForm(p, c, '改留言').then(function (v) { if (v) fmWrite(i, function (x) { fmCmtOut(x.comments[ci], v); }); });
      if (w === 'img') A.pickMedia(game, 'forum_' + i, { video: true, multiple: false }).then(function (ms) { if (ms && ms[0]) fmWrite(i, function (x) { x.comments[ci].image = ms[0].path; }); });
      if (w === 'noimg') fmWrite(i, function (x) { delete x.comments[ci].image; });
      if (w === 'from') A.ask('這則留言哪天出現（空白 = 跟文章一起）', [{ key: 'd', label: '日期', type: 'date', past: true, value: isoOfMD(c.from) }]).then(function (v) { if (v) fmWrite(i, function (x) { fmFrom(x.comments[ci], v.d, 'from'); }); });
      if (w === 'cond') Promise.resolve(SS.kk.condEdit(game, c.if)).then(function (cc) { if (cc === null) return; fmWrite(i, function (x) { if (cc === undefined) delete x.comments[ci].if; else x.comments[ci].if = cc; }); });
      if (w === 'up' || w === 'down') fmWrite(i, function (x) { var j = w === 'up' ? ci - 1 : ci + 1, t = x.comments[j]; x.comments[j] = x.comments[ci]; x.comments[ci] = t; }, '移好了');
      if (w === 'del') A.confirmPop('刪除這則留言？', '刪除', true).then(function (ok) { if (ok) fmWrite(i, function (x) { x.comments.splice(ci, 1); }, '刪掉了'); });
    });
  }
  function fmChoice(i, k) {
    var p = fmPost(i), c = p && (p.choices || [])[k], SS = window.SORT_STORY; if (!c) return;
    A.menu('玩家可以留的話：' + String(c.text || '').slice(0, 14), groups([
      ['基本', [{ label: '改這句話', value: 'edit' }, { label: '＋ 加一則別人的回覆', value: 'rep' }]],
      ['條件', [{ label: '什麼時候可以選：' + (c.if && SS ? SS.kk.condSummary(game, c.if) : '一直可以'), value: 'cond' },
        { label: '選了之後：' + (c.effects && SS ? SS.kk.fxSummary(game, c.effects) : '沒有效果'), value: 'fx' }]],
      ['其他', [{ label: '刪除這句', value: 'del', danger: true }]]
    ])).then(function (w) {
      if (w === 'edit') A.ask('玩家可以留的話', [{ key: 't', label: '內容', type: 'textarea', value: c.text || '' }]).then(function (v) { if (v && v.t.trim()) fmWrite(i, function (x) { x.choices[k].text = v.t; }); });
      if (w === 'rep') fmReplyForm(p, {}, '新增回覆').then(function (v) { if (v) fmWrite(i, function (x) { var cc = x.choices[k]; cc.replies = (cc.replies || []).concat([fmReplyOut({}, v)]); }); });
      if (w === 'cond') Promise.resolve(SS.kk.condEdit(game, c.if)).then(function (cc) { if (cc === null) return; fmWrite(i, function (x) { if (cc === undefined) delete x.choices[k].if; else x.choices[k].if = cc; }); });
      if (w === 'fx') Promise.resolve(SS.kk.fxEdit(game, c.effects || {})).then(function (e) { if (e === null) return; fmWrite(i, function (x) { if (e === undefined) delete x.choices[k].effects; else x.choices[k].effects = e; }); });
      if (w === 'del') A.confirmPop('刪除這句（和它的回覆）？', '刪除', true).then(function (ok) { if (ok) fmWrite(i, function (x) { x.choices.splice(k, 1); if (!x.choices.length) delete x.choices; }, '刪掉了'); });
    });
  }
  function fmReplyForm(p, r, title) {
    return A.ask(title, [
      { key: 'by', label: '匿名代碼（回覆的人）', value: r.by || p.author || fmCode(), list: fmAuthors(p).map(function (b) { return { id: b }; }) },
      { key: 'text', label: '回覆玩家的話', type: 'textarea', value: r.text || '' },
      { key: 'wait', label: '玩家留言後過幾秒出現', type: 'number', value: r.wait != null ? r.wait : 20 }
    ].concat(fmWhoFields(r)));
  }
  function fmReplyOut(r, v) { r.by = String(v.by || '').trim() || fmCode(); r.text = v.text; if (v.wait !== '' && +v.wait !== 20) r.wait = +v.wait; else delete r.wait; fmSetWho(r, v); return r; }
  function fmReply(i, kj) {
    var a = String(kj).split('.'), k = +a[0], j = +a[1], p = fmPost(i), r = p && ((p.choices || [])[k] || {}).replies && p.choices[k].replies[j]; if (!r) return;
    A.menu('回覆：' + String(r.text || '').slice(0, 16), [{ label: '改回覆', value: 'edit' }, { label: '刪除這則回覆', value: 'del', danger: true }]).then(function (w) {
      if (w === 'edit') fmReplyForm(p, r, '改回覆').then(function (v) { if (v) fmWrite(i, function (x) { fmReplyOut(x.choices[k].replies[j], v); }); });
      if (w === 'del') fmWrite(i, function (x) { x.choices[k].replies.splice(j, 1); }, '刪掉了');
    });
  }
  function fmDelPost(i) {
    var p = fmPost(i); if (!p) return;
    delConfirm('刪除文章「' + (p.title || '') + '」？', { app: 'forum', list: 'posts', x: p }).then(function (ok) {
      if (ok) ptSetData([{ path: ['forum', 'posts', i], remove: true }], '論壇：刪除文章「' + String(p.title || '').slice(0, 14) + '」', '刪掉了').then(function (d) { if (d) engNav('#/forum', true); });
    });
  }
  // 引擎裡點了可以改的地方（data-fe）
  function fmEdit(kind, o) {
    var i = o.i, p = fmPost(i), SS = window.SORT_STORY;
    if (kind === 'forum') return fmMeta();
    if (!p && i >= 0) return;
    if (kind === 'ptitle') A.ask('標題', [{ key: 't', label: '標題', value: p.title || '' }]).then(function (v) { if (v) fmWrite(i, function (x) { x.title = v.t; }); });
    if (kind === 'ptext') A.ask('內文', [{ key: 't', label: '內文', type: 'textarea', value: p.text || '' }]).then(function (v) { if (v) fmWrite(i, function (x) { x.text = v.t; }); });
    if (kind === 'author') A.ask('發文的匿名', [{ key: 'by', label: '匿名代碼', value: p.author || '' }].concat(fmWhoFields(p))).then(function (v) {
      if (v) fmWrite(i, function (x) {
        var old = x.author; x.author = String(v.by || '').trim() || fmCode(); fmSetWho(x, v);
        // 改了代碼：留言裡「回覆 @舊代碼」、同一個人的留言一起換
        if (old && old !== x.author) (x.comments || []).forEach(function (c) { if (c.by === old) c.by = x.author; if (c.replyTo === old) c.replyTo = x.author; });
      });
    });
    if (kind === 'time') A.ask('發文時間（文章上顯示的字）', [{ key: 't', label: '例：9/20 23:41（空白 = 用出現的日期）', value: p.time || '' }]).then(function (v) { if (v) fmWrite(i, function (x) { if (String(v.t).trim()) x.time = v.t.trim(); else delete x.time; }); });
    if (kind === 'likes') A.ask('按讚數（玩家按讚會再 +1）', [{ key: 'n', label: '按讚數', type: 'number', value: p.likes || 0 }]).then(function (v) { if (v) fmWrite(i, function (x) { if (+v.n) x.likes = +v.n; else delete x.likes; }); });
    if (kind === 'pimg') A.menu('這張照片', [{ label: '換一張', value: 'swap' }, { label: '拿掉', value: 'del', danger: true }]).then(function (w) {
      var j = +o.c;
      if (w === 'del') fmWrite(i, function (x) { x.images.splice(j, 1); if (!x.images.length) delete x.images; });
      if (w === 'swap') A.pickMedia(game, 'forum_' + i, { video: true, multiple: false }).then(function (ms) { if (ms && ms[0]) fmWrite(i, function (x) { x.images[j] = ms[0].path; }); });
    });
    if (kind === 'cmt') fmCmt(i, +o.c);
    if (kind === 'addcmt') fmCmtForm(p, {}, '新增留言').then(function (v) { if (v && String(v.text || '').trim()) fmWrite(i, function (x) { x.comments = (x.comments || []).concat([fmCmtOut({}, v)]); }, '加好了'); });
    if (kind === 'choice') fmChoice(i, +o.c);
    if (kind === 'reply') fmReply(i, o.c);
    if (kind === 'addchoice') A.ask('玩家可以留的話', [{ key: 't', label: '內容（玩家按「留言…」會看到這句可以選）', type: 'textarea', value: '' }]).then(function (v) {
      if (v && v.t.trim()) fmWrite(i, function (x) { x.choices = (x.choices || []).concat([{ text: v.t }]); }, '加好了：點這句可以加別人的回覆、選了之後的效果');
    });
  }
  function fmCtx(parts) {
    var id = parts[1] === 'p' ? decodeURIComponent(parts[2] || '') : '', cur = ENG.forum && ENG.forum.api.current(), i = cur ? cur.i : -1, p = fmPost(i);
    if (!id || !p) { setCtx('點文章打開；點最上面的名稱改論壇名稱', [{ label: '＋ 新增文章', primary: true, fn: fmNewPost }, { label: '論壇名稱、說明', fn: fmMeta }]); return; }
    var SS = window.SORT_STORY;
    setCtx('點標題、內文、匿名、時間、留言修改', [
      { label: '出現、消失：' + (p.from ? (+p.from.slice(0, 2)) + '/' + (+p.from.slice(3)) + ' 起' : '一開始就有') + (p.if ? '＋條件' : ''), fn: function () { fmWhen(i); } },
      { label: p.pin ? '取消置頂' : '置頂', fn: function () { fmWrite(i, function (x) { if (x.pin) delete x.pin; else x.pin = true; }); } },
      { label: '打開就找到的線索：' + (p.clue && SS ? SS.kk.clueName(game, p.clue) : '沒有'), fn: function () {
        A.ask('打開這篇就找到的覺醒線索', [{ key: 'c', label: '覺醒線索', type: 'select', value: p.clue || '', options: [['', '（沒有）']].concat(fmClues()) }]).then(function (v) { if (v) fmWrite(i, function (x) { if (v.c) x.clue = v.c; else delete x.clue; }); });
      } },
      { label: '加照片、影片', fn: function () { fmAddImg(i); } },
      { label: '刪除文章', danger: true, fn: function () { fmDelPost(i); } }
    ]);
  }
  // 加照片、影片：一張一筆，日期和時間用拍攝時間（讀不到就用檔案的時間），照時間排進圖庫
  function ptAdd() {
    var batch = A.uid();
    A.pickMedia(game, batch, { video: true }).then(function (ms) {
      if (!ms.length) return;
      var last = null;
      ms.forEach(function (x) {
        last = newItem('photos', { images: [x.path], dateISO: defISO(), timeHM: defHM(), raw: x.video && x.duration ? { duration: x.duration } : undefined });
      });
      engCache = null;
      var i = (engData().photos.photos || []).findIndex(function (p) { return p._sort && p._sort.id === last && p._sort.j === 0; });
      engNav('#/photos/view/all/' + i);
      A.toast('已加入 ' + ms.length + ' 張：日期是拍攝時間，點上面的日期可以改');
    });
  }
  /* 相簿：自己建的相簿存在遊戲設定 photos.albums；照片寫 album: 相簿id（一張只放一個相簿）
   *   SORT 的照片存在那筆的 raw.album；遊戲原本的照片改遊戲設定 */
  function ptAlbums() { return ((D().photos || {}).albums || []); }
  // 相簿的固定成員（data.js 相簿的 cast）：放進這個相簿 = 照片裡就是這幾位，不用另外選；"many" 或沒寫 = 照片自己選
  function ptAlbumById(id) { return ptAlbums().filter(function (a) { return String(a.id) === String(id); })[0]; }
  function ptAlbumCast(id) { var a = id ? ptAlbumById(id) : null; return a && Array.isArray(a.cast) ? a.cast : null; }
  function ptSetAlbum(x, id) { x.raw = Object.assign({}, x.raw); if (id) x.raw.album = id; else delete x.raw.album; var c = ptAlbumCast(id); if (c) x.people = c.slice(); }
  function ptCastFields(cur) {
    var many = cur === 'many';
    return ptCast().map(function (c) { return { key: 'c_' + c.id, label: (c.emoji ? c.emoji + ' ' : '') + (c.short || c.name || c.id), type: 'check', value: Array.isArray(cur) && cur.indexOf(c.id) >= 0 }; })
      .concat([{ key: 'many', label: '人數不固定（例：好多人）', type: 'check', value: many }]);
  }
  function ptCastOut(v) { if (v.many) return 'many'; var l = ptCast().filter(function (c) { return v['c_' + c.id]; }).map(function (c) { return c.id; }); return l.length ? l : undefined; }
  function ptCastText(c) { return c === 'many' ? '不固定' : Array.isArray(c) && c.length ? ptPeopleNames(c) : '沒設'; }
  function ptAlbumCastEdit(a) {
    var i = ptAlbums().indexOf(a);
    A.ask('「' + a.name + '」是哪幾位', ptCastFields(a.cast), '好').then(function (v) {
      if (!v) return;
      var c = ptCastOut(v);
      items('photos').forEach(function (it) { if ((it.raw || {}).album === a.id && Array.isArray(c)) edit(it.id, function (x) { x.people = c.slice(); }, true); });
      ptSetData([c === undefined ? { path: ['photos', 'albums', i, 'cast'], remove: true } : { path: ['photos', 'albums', i, 'cast'], value: c }], '相簿「' + a.name + '」的成員', '改好了（存成草稿）');
    });
  }
  function ptBaseIdx(cur) { return cur && cur.p && !cur.p._sort ? cur.i : -1; }
  function ptSetData(edits, label, msg) {
    var SS = window.SORT_STORY; if (!SS || !SS.setData) { A.toast('遊戲設定還在讀取，等一下再試'); return Promise.resolve(false); }
    return memSet(game, edits, label).then(function (ok) { if (ok) { engCache = null; if (msg) A.toast(msg); render(); } return ok; });
  }
  function ptAlbumNew() {
    return A.ask('新增相簿', [{ key: 'n', label: '相簿名稱', value: '', placeholder: '例：旅行、學生會', hint: ptCast().length ? '下面勾這個相簿是哪幾位：放進來的照片就自動算這幾位' : '' }].concat(ptCastFields()), '新增').then(function (v) {
      var n = v && (v.n || '').trim(); if (!n) return null;
      var a = { id: 'a' + A.uid().slice(0, 6), name: n }, P0 = D().photos || {}, c = ptCastOut(v);
      if (c !== undefined) a.cast = c;
      return ptSetData([Array.isArray(P0.albums) ? { path: ['photos', 'albums'], push: a } : { path: ['photos', 'albums'], value: [a] }], '相簿「' + n + '」', '相簿建好了（存成草稿）').then(function (ok) { return ok ? a : null; });
    });
  }
  function ptAlbumRename(a) {
    var i = ptAlbums().indexOf(a);
    A.ask('相簿名稱', [{ key: 'n', label: '名稱', value: a.name || '' }], '改').then(function (v) {
      var n = v && (v.n || '').trim(); if (!n || n === a.name) return;
      ptSetData([{ path: ['photos', 'albums', i, 'name'], value: n }], '相簿「' + n + '」', '改好了（存成草稿）');
    });
  }
  // 改相簿名稱：自己建的相簿，或內建的（最近項目、喜好項目…，存在 photos.text）
  var PT_BUILTIN = [['recents', '最近項目'], ['favorites', '喜好項目'], ['videos', '影片'], ['hidden', '已隱藏'], ['deleted', '最近刪除']];
  function ptRenameAny() {
    var tx = (D().photos || {}).text || {};
    A.menu('改哪個相簿的名稱？', ptAlbums().map(function (a) { return { label: a.name, value: 'a:' + a.id, hint: '自己建的' }; })
      .concat(PT_BUILTIN.map(function (b) { return { label: tx[b[0]] || b[1], value: 'b:' + b[0], hint: '內建' }; }))).then(function (v) {
      if (!v) return;
      if (v.indexOf('a:') === 0) { var a = ptAlbums().filter(function (x) { return 'a:' + x.id === v; })[0]; if (a) ptAlbumRename(a); return; }
      var k = v.slice(2), def = PT_BUILTIN.filter(function (b) { return b[0] === k; })[0][1], cur0 = tx[k] || def;
      A.ask('相簿名稱', [{ key: 'n', label: '名稱（清空 = 用原本的「' + def + '」）', value: cur0 }], '改').then(function (r) {
        if (!r) return; var n = (r.n || '').trim() || def; if (n === cur0) return;
        var hasText = (D().photos || {}).text && typeof D().photos.text === 'object';
        ptSetData([hasText ? { path: ['photos', 'text', k], value: n } : { path: ['photos', 'text'], value: (function () { var o = {}; o[k] = n; return o; })() }], '相簿「' + n + '」', '改好了（存成草稿）');
      });
    });
  }
  function ptAlbumDel(a) {
    var i = ptAlbums().indexOf(a);
    A.confirmPop('刪除相簿「' + a.name + '」？（照片不會刪掉，只是不在這個相簿）', '刪除', true).then(function (ok) {
      if (!ok) return;
      items('photos').forEach(function (it) { if ((it.raw || {}).album === a.id) edit(it.id, function (x) { x.raw = Object.assign({}, x.raw); delete x.raw.album; }); });
      ptSetData([{ path: ['photos', 'albums', i], remove: true }], '刪除相簿「' + a.name + '」', '相簿刪掉了（存成草稿）').then(function (ok2) { if (ok2) engNav('#/photos/albums', true); });
    });
  }
  function ptPickAlbum(cur) {
    var now = cur.p.album || '';
    A.menu('放進哪個相簿？（一張只能放一個）', ptAlbums().map(function (a) { return { label: a.name, value: String(a.id), hint: String(a.id) === String(now) ? '（現在在這裡）' : '' }; })
      .concat([{ label: '＋ 新增相簿', value: '__new' }, now ? { label: '不放相簿', value: '__none' } : null].filter(Boolean))).then(function (v) {
      if (!v) return;
      (v === '__new' ? ptAlbumNew().then(function (a) { return a && a.id; }) : Promise.resolve(v === '__none' ? '' : v)).then(function (id) {
        if (id == null || id === now) return;
        if (cur.p._sort) { edit(cur.p._sort.id, function (x) { ptSetAlbum(x, id); }); engCache = null; A.toast(id ? '放進相簿了' : '拿出相簿了'); return; }
        ptSetData([{ path: ['photos', 'photos', ptBaseIdx(cur), 'album'], value: id || '' }], '照片的相簿', id ? '放進相簿了（存成草稿）' : '拿出相簿了（存成草稿）');
      });
    });
  }
  /* 多選：圖庫、相簿裡按「選取」，點照片打勾，一次放進相簿、改日期、改狀態、刪除
   *   選到的照片記成 's:SORT那筆id:第幾張' 或 'b:遊戲原本的第幾張'（資料重算後還找得到） */
  var ptSel = null;
  function ptKey(p, i) { return p && p._sort ? 's:' + p._sort.id + ':' + (p._sort.j || 0) : 'b:' + i; }
  function ptCellIdx(a) { var m = /#\/photos\/view\/[^/]+\/(\d+)/.exec(a.getAttribute('href') || ''); return m ? +m[1] : -1; }
  function ptSelHook() {
    if (!doc || doc._ptSel) return;
    doc._ptSel = true;
    // 掛在 window 的捕獲階段：比模擬器自己處理連結更早，點照片不會打開
    doc.defaultView.addEventListener('click', function (e) {
      if (!ptSel) return;
      var a = e.target.closest && e.target.closest('#app-photos .pt-cell');
      if (!a) return;
      e.preventDefault(); e.stopImmediatePropagation();
      var i = ptCellIdx(a), p = (engData().photos.photos || [])[i]; if (!p) return;
      var k = ptKey(p, i);
      if (ptSel[k]) delete ptSel[k]; else ptSel[k] = 1;
      ptSelPaint(); ptSelCtx();
    }, true);
  }
  function ptSelPaint() {
    if (!doc) return;
    var app = doc.getElementById('app-photos'); if (!app) return;
    app.classList.toggle('sort-selmode', !!ptSel);
    var L = engData().photos.photos || [];
    app.querySelectorAll('.pt-cell').forEach(function (a) {
      var i = ptCellIdx(a), p = L[i]; a.classList.toggle('sort-sel', !!(ptSel && p && ptSel[ptKey(p, i)]));
    });
  }
  // 選到的照片：{ mine: {SORT那筆id: [第幾張…]}, base: [遊戲原本的第幾張…], n }
  function ptSelList() {
    var mine = {}, base = [], n = 0;
    Object.keys(ptSel || {}).forEach(function (k) {
      var q = k.split(':');
      if (q[0] === 's') { if (!item(q[1])) return; (mine[q[1]] = mine[q[1]] || []).push(+q[2]); }
      else base.push(+q[1]);
      n++;
    });
    return { mine: mine, base: base, n: n };
  }
  function ptSelCtx() {
    var s = ptSelList(), none = !s.n;
    function need(fn) { return function () { if (none) { A.toast('先點照片打勾'); return; } fn(s); }; }
    setCtx('', [
      { label: '完成（已選 ' + s.n + ' 張）', primary: true, fn: function () { ptSel = null; render(true); } },
      { label: '全選', fn: function () {
        var app = doc && doc.getElementById('app-photos'), L = engData().photos.photos || [];
        if (app) app.querySelectorAll('.pt-cell').forEach(function (a) { var i = ptCellIdx(a); if (L[i]) ptSel[ptKey(L[i], i)] = 1; });
        ptSelPaint(); ptSelCtx();
      } },
      { label: '放進相簿', fn: need(ptSelAlbum) },
      { label: '改日期', fn: need(ptSelDate) },
      { label: '狀態', fn: need(ptSelStatus) },
      { label: '移到草稿庫', fn: need(ptSelLib) },
      { label: '刪除', danger: true, fn: need(ptSelDel) }
    ]);
  }
  // 相簿多選 → 草稿庫（只有 SORT 的照片可以搬；遊戲原本的照片不動）
  function ptSelLib(s) {
    if (!window.SORT_LIB) return;
    if (!Object.keys(s.mine).length) { A.toast('遊戲原本的照片不能搬到草稿庫（只有 SORT 加的照片可以）', 3500); return; }
    var n = window.SORT_LIB.fromItems(game, s.mine);
    ptSelDone('已移到草稿庫 ' + n + ' 張' + (s.base.length ? '（遊戲原本的 ' + s.base.length + ' 張不能搬，沒動）' : ''));
  }
  // keep = 改完還留著勾選（同一批常常要連續改有誰、相簿、日期）；刪掉、搬走的才清掉
  function ptSelDone(msg, keep) { if (!keep) ptSel = {}; engCache = null; A.changed('item'); render(); if (msg) A.toast(msg); }
  function ptSelAlbum(s) {
    A.menu('把 ' + s.n + ' 張放進哪個相簿？', ptAlbums().map(function (a) { return { label: a.name, value: String(a.id) }; })
      .concat([{ label: '＋ 新增相簿', value: '__new' }, { label: '拿出相簿（不放）', value: '__none' }])).then(function (v) {
      if (!v) return;
      (v === '__new' ? ptAlbumNew().then(function (a) { return a && a.id; }) : Promise.resolve(v === '__none' ? '' : v)).then(function (id) {
        if (id == null) return;
        Object.keys(s.mine).forEach(function (sid) { edit(sid, function (x) { ptSetAlbum(x, id); }, true); });
        var msg = id ? '放進相簿了' : '拿出相簿了';
        if (s.base.length) ptSetData(s.base.map(function (i) { return { path: ['photos', 'photos', i, 'album'], value: id }; }), '照片的相簿').then(function () { ptSelDone(msg + '（存成草稿）', true); });
        else ptSelDone(msg, true);
      });
    });
  }
  // 照片裡有誰（成員統計、組合統計用；SORT 的照片存在 people，遊戲原本的照片存在 data.js 那張照片的 people）
  function ptCast() { var SS = window.SORT_STORY, site = SS && SS.dataSite && SS.dataSite(game); return (site && site.cast && site.cast.length ? site.cast : D().cast) || []; }
  // 成員用表符顯示（🧋🪨🦌…）；沒有表符才用名字
  function ptPeopleNames(ids) { if (ids.indexOf('_none') >= 0) return '沒有人'; var cs = ptCast(); return ids.map(function (id) { var c = cs.filter(function (x) { return x.id === id; })[0]; return c ? (c.emoji || c.short || c.name || id) : id; }).join(''); }
  function ptSelDate(s) {
    A.ask('把 ' + s.n + ' 張改成同一天', [{ key: 'd', label: '日期', type: 'date', past: true, value: defISO() }, { key: 'h', label: '時間（留空 = 時間不變）', type: 'time', value: '' }]).then(function (v) {
      if (!v || !v.d) return;
      Object.keys(s.mine).forEach(function (sid) { edit(sid, function (x) { x.dateISO = v.d; if (v.h) x.timeHM = v.h; }, true); });
      if (s.base.length) {
        var ed = [];
        s.base.forEach(function (i) { ed.push({ path: ['photos', 'photos', i, 'date'], value: A.zhDate(v.d) }); if (v.h) ed.push({ path: ['photos', 'photos', i, 'time'], value: v.h }); });
        ptSetData(ed, '照片的日期').then(function () { ptSelDone('日期改好了（存成草稿）', true); });
      } else ptSelDone('日期改好了', true);
    });
  }
  function ptSelStatus(s) {
    var ids = Object.keys(s.mine);
    if (!ids.length) { readOnly(); return; }
    A.menu(ids.length + ' 筆改成', [
      { label: '公開（放在圖庫）', value: 'public' }, { label: '私密（只在「已隱藏」）', value: 'private' },
      { label: '垃圾桶（放在「最近刪除」）', value: 'trash' }, { label: '草稿（不進遊戲）', value: 'draft' }
    ]).then(function (v) {
      if (!v) return;
      ids.forEach(function (sid) { edit(sid, function (x) { x.status = v; }, true); });
      ptSelDone('改好了' + (s.base.length ? '（遊戲原本的照片沒有狀態，跳過 ' + s.base.length + ' 張）' : ''), true);
    });
  }
  function ptSelDel(s) {
    var ids = Object.keys(s.mine);
    if (!ids.length) { readOnly(); return; }
    A.confirmPop('從 SORT 刪掉 ' + (s.n - s.base.length) + ' 張？' + (s.base.length ? '（遊戲原本的 ' + s.base.length + ' 張不能刪，會跳過）' : '') + '（只是不想放進遊戲的話，改「狀態」成垃圾桶或草稿就好）', '刪除', true).then(function (ok) {
      if (!ok) return;
      ids.forEach(function (sid) {
        var it = item(sid), js = s.mine[sid].slice().sort(function (a, b) { return b - a; });
        if (js.length >= (it.images || []).length) A.removeItem(game, sid);
        else edit(sid, function (x) { js.forEach(function (j) { x.images.splice(j, 1); }); }, true);
      });
      ptSelDone('刪掉了，按「送出」後遊戲裡才會拿掉');
    });
  }
  // 這張照片傳給成員（KakaoTalk）時的回覆：存在 data.js 的 kakao.photoReplies[照片代號] = { 成員id: "回覆", other: "其他人" }
  function ptKey(cur) {
    var bn = function (p) { return String(p || '').split('/').pop().replace(/\.\w+$/, ''); };
    if (cur.p._sort) { var it = item(cur.p._sort.id); return bn(((it && it.images) || [])[cur.p._sort.j || 0]); }
    return cur.p.id || bn(cur.p.image);
  }
  function ptReplies(cur) { var SS = window.SORT_STORY, site = SS && SS.dataSite && SS.dataSite(game); return (((site && site.kakao) || {}).photoReplies || {})[ptKey(cur)] || null; }
  function ptRepliesEdit(cur) {
    var old = ptReplies(cur) || {}, cs = ptCast(), k = ptKey(cur);
    A.ask('傳這張照片給成員時的回覆', cs.map(function (c) { return { key: c.id, label: (c.emoji ? c.emoji + ' ' : '') + (c.short || c.name || c.id) + '（照片裡有他時）', value: old[c.id] || '', placeholder: '空著 = 用 KakaoTalk 設定的回覆' }; })
      .concat([{ key: 'other', label: '照片裡沒有對方時', value: old.other || '', placeholder: '空著 = 用 KakaoTalk 設定的回覆' }]), '存起來').then(function (v) {
      if (!v) return;
      var o = {}; Object.keys(v).forEach(function (x) { if (String(v[x] || '').trim()) o[x] = String(v[x]).trim(); });
      var SS = window.SORT_STORY, site = SS && SS.dataSite && SS.dataSite(game), all = A.clone((((site && site.kakao) || {}).photoReplies) || {});
      if (Object.keys(o).length) all[k] = o; else delete all[k];
      ptSetData([{ path: ['kakao', 'photoReplies'], value: all, pretty: true }], '照片的回覆', '存成草稿了（玩家傳這張照片時用）');
    });
  }
  // 換照片：日期、愛心、相簿都留著，只換圖
  function ptSwap(cur) {
    var sid = cur.p._sort ? cur.p._sort.id : 'photo_' + ptBaseIdx(cur);
    A.pickImages(game, sid, false).then(function (ps) {
      if (!ps || !ps.length) return;
      if (cur.p._sort) { var j = cur.p._sort.j || 0; edit(cur.p._sort.id, function (x) { x.images[j] = ps[0]; }); engCache = null; A.toast('換好了'); return; }
      ptSetData([{ path: ['photos', 'photos', ptBaseIdx(cur), 'image'], value: ps[0] }], '換照片', '換好了（存成草稿）');
    });
  }
  function ntNew(replace) {
    var now = new Date(), id = A.uid(), target = '#/notes/n/sort_' + id;
    // 先換網址（新增的時候畫面會重畫：不能還停在 #/notes/new，不然會一直新增）
    if (replace && V.page === 'eng') V.p.hash = target;
    newItem('notes', { id: id, text: '', dateISO: defISO(), timeHM: defHM() || A.pad(now.getHours()) + ':' + A.pad(now.getMinutes()) });
    engCache = null;
    engNav(target, replace);
    setTimeout(function () { var ta = $('#nt-text'); if (ta) ta.focus(); }, 50);
  }
  function ntDate(id) {
    var n = item(id);
    A.ask('日期、時間', [{ key: 'd', label: '日期', type: 'date', past: true, value: n.dateISO }, { key: 'h', label: '時間', type: 'time', value: n.timeHM }])
      .then(function (v) { if (v) edit(id, function (x) { x.dateISO = v.d; x.timeHM = v.h; }); });
  }

  /* ================= KakaoTalk ================= */
  function K() { return D().kakao || { friends: [], groups: [], text: {} }; }
  function TX() { return K().text || {}; }
  function kkFriend(id) { return (K().friends || []).filter(function (f) { return String(f.id) === String(id); })[0]; }
  function kkRooms() {
    var groups = (K().groups || []).map(function (g) {
      var ms = (g.members || []).map(kkFriend).filter(Boolean);
      return { id: g.id, group: true, members: ms, name: g.name || ms.map(function (m) { return m.name; }).join(', '), avatar: (ms[0] || {}).avatar, messages: g.messages || [], olderHidden: g.olderHidden, replies: g.replies };
    });
    var me = K().me ? [{ id: 'me', name: K().me.name, avatar: K().me.avatar, messages: K().me.messages || [], self: true }] : [];
    var own = groups.concat(K().friends || [], me), ids = {};
    own.forEach(function (r) { ids[r.id] = 1; });
    return own.concat(kkLinked().filter(function (r) { return !ids[r.id]; }));
  }
  // 成員的手機：玩家手機裡「和他的一對一」「有他的群組」也會出現（和遊戲 js/app.js 的 linkKakao 一樣；內容在自己的手機改，這裡只能看，他說的在右邊）
  function kkLinked() {
    if (!who) return [];
    var w0 = who, out = [];
    try {
      who = null;
      var mine = (K().friends || []).filter(function (f) { return f.cast === w0; })[0]; if (!mine) return [];
      var pl = { id: '__player', name: (K().text || {}).meName || '玩家', avatar: 'images/default_avatar.png' };
      var strip = function (m) { if (m._segChip || m._choices) return null; var o = Object.assign({}, m); delete o._seg; delete o._p; delete o._segk; return o; };
      var KT = (engPK && engPK.kit) || (window.PhoneKit || {}).kit; if (!KT) return [];
      var one = kkMessages(kkRoom(mine.id) || mine).map(strip).filter(Boolean).map(function (m) { return KT.kkFlip(m); });
      out.push({ id: '__player', name: pl.name, avatar: pl.avatar, linked: true, noCall: true, messages: one, olderHidden: mine.olderHidden });
      kkRooms().filter(function (r) { return r.group && (r.members || []).some(function (x) { return x.id === mine.id; }); }).forEach(function (g) {
        var ms = kkMessages(g).map(strip).filter(Boolean).map(function (m) { return KT.kkFlip(m, mine.id); });
        out.push({ id: g.id, group: true, linked: true, noCall: true, name: g.name, members: [pl].concat(g.members.filter(function (x) { return x.id !== mine.id; })), messages: ms, olderHidden: g.olderHidden });
      });
    } finally { who = w0; }
    return out;
  }
  function kkRoom(id) { return kkRooms().filter(function (r) { return String(r.id) === String(id); })[0] || null; }
  /* ---- 遊戲原本的 KakaoTalk 內容：每晚聊天、即時訊息、覺醒線索的聊天、劇情裡的手機畫面（從劇情檔讀，點了直接改） ---- */
  function SS() { return window.SORT_STORY; }
  var kkLoading = {};
  function kkStoryReady() {
    var ss = SS(), G = A.GAMES[game];
    if (!ss || !G || !G.story) return false;
    var st = ss.state(game);
    if (st && st.state === 'ready') return true;
    if (!kkLoading[game] && !(st && st.state === 'error')) {
      kkLoading[game] = 1;
      Promise.resolve(ss.load(game)).then(function () { kkLoading[game] = 0; if (/^kakao/.test(V.page)) render(); });
    }
    return false;
  }
  // "09-15" → 學年裡的那一天（ISO）
  function kkISO(md) {
    var s = String((D().game || {}).startDate || '2025-09-01'), sy = +s.slice(0, 4), sm = +s.slice(5, 7), m = /^(\d{2})-(\d{2})$/.exec(md || '');
    return m ? (+m[1] >= sm ? sy : sy + 1) + '-' + m[1] + '-' + m[2] : '';
  }
  var PH_ORDER = { morning: 0, afterschool: 1, night: 2 }, TYPE_ORDER = { scene: 0, dc: 1, clue: 2, live: 3 };
  // 預覽某一天：那天（含）以前、條件成立的才顯示
  function segShows(seg) {
    var g = pvGame(); if (!g) return true;
    var P = pv() || {};
    if ((seg.type === 'clue' || seg.type === 'scene') && P.other === false) return false;
    if (seg.md) {
      var d = g.dayOf(seg.md);
      if (d > g.day) return false;
      if (d === g.day && (PH_ORDER[seg.phase] != null ? PH_ORDER[seg.phase] : 2) > PH_ORDER[P.phase || 'night']) return false;
    }
    var c = seg.cond;
    if (c && typeof c === 'object' && !Array.isArray(c)) { c = Object.assign({}, c); delete c.date; delete c.phase; }
    return g.check(c);
  }
  function kkStorySegs(roomId) {
    if (!kkStoryReady() || who) return [];   // 成員的手機：劇情裡的聊天（每晚聊天、即時訊息…）是玩家手機的
    return (SS().kk.segs(game) || []).filter(function (s) { return String(s.room) === String(roomId) && segShows(s); });
  }
  function fillName(t) { return t == null ? t : String(t).replace(/\{name\}/g, (D().storyText || {}).defaultName || '轉學生'); }
  // 一段 → 訊息（選項：照選的那個；同一段裡選項記的旗標，後面的 if 照著判斷）
  function segMsgs(seg, room) {
    var out = [], first = room.group ? ((room.members || [])[0] || {}).id : 'them', flags = {}, mine = {}, g = pvGame();
    function who(f) { return f === 'me' ? 'me' : room.group ? (f || first) : 'them'; }
    seg.steps.forEach(function (s) { [].concat(s.flag || []).forEach(function (f) { mine[f] = 1; }); (s.choices || []).forEach(function (c) { [].concat(c.flag || []).forEach(function (f) { mine[f] = 1; }); }); });
    function ok(c) {
      if (!c) return true;
      var o = typeof c === 'string' ? { flag: c } : c;
      if (!Array.isArray(o) && Object.keys(o).every(function (k) { return k === 'flag' || k === 'notFlag'; }) &&
        [].concat(o.flag || [], o.notFlag || []).every(function (f) { return mine[f]; }))
        return [].concat(o.flag || []).every(function (f) { return flags[f]; }) && ![].concat(o.notFlag || []).some(function (f) { return flags[f]; });
      return g ? g.check(c) : true;
    }
    var base = { _seg: seg.key };
    (seg.before || []).forEach(function (m, k) { out.push(Object.assign({ from: who(m.from), text: fillName(m.text), image: m.image, video: m.video, time: m.time, _p: 'b.' + k }, base)); });
    seg.steps.forEach(function (s, i) {
      if (!ok(s.if)) return;
      if (s.choices) {
        var vis = s.choices.map(function (c, j) { return { c: c, j: j }; }).filter(function (x) { return ok(x.c.if); });
        if (!vis.length) return;
        var pk = seg.key + ':' + i, j = ui.kkPick[pk];
        if (!vis.some(function (x) { return x.j === j; })) j = vis[0].j;
        if (vis.length > 1) out.push(Object.assign({ _choices: vis, _i: i, _sel: j }, base));
        var c = s.choices[j];
        [].concat(c.flag || []).forEach(function (f) { flags[f] = 1; });
        out.push(Object.assign({ from: 'me', text: fillName(c.text), image: c.image, video: c.video, time: c.time, _p: i + '.c.' + j }, base));
        [].concat(c.reply || []).forEach(function (r, k) {
          out.push(Object.assign({ from: who(typeof r === 'string' ? null : r.from), text: fillName(typeof r === 'string' ? r : r.text), image: typeof r === 'string' ? undefined : r.image, video: typeof r === 'string' ? undefined : r.video, time: typeof r === 'string' ? undefined : r.time, _p: i + '.c.' + j + '.r.' + k }, base));
        });
        return;
      }
      [].concat(s.flag || []).forEach(function (f) { flags[f] = 1; });
      if (s.text == null && !s.image && !s.video && !s.voice && !s.recalled) return;
      out.push(Object.assign({ from: who(s.from), text: fillName(s.text), image: s.image, video: s.video, voice: s.voice, voiceText: s.voiceText, recalled: s.recalled, time: s.time, _p: String(i) }, base));
    });
    return out;
  }
  function segLabel(seg) {
    var c = seg.cond, t = seg.label;
    if (seg.type === 'live') { var cc = c && typeof c === 'object' && !Array.isArray(c) ? Object.assign({}, c) : c; if (cc && typeof cc === 'object') { delete cc.date; delete cc.phase; if (!Object.keys(cc).length) cc = null; } c = cc; }
    if (seg.type === 'clue') return t + '・找到線索時';
    if (!seg.md && seg.type === 'scene') t += '・播這段劇情時';
    return t + (c ? '・條件：' + SS().kk.condSummary(game, c) : '');
  }
  // 聊天室裡的每一段（每晚聊天、即時訊息…），照日期排
  function kkBlocks(room) {
    if (!room) return [];
    return kkStorySegs(room.id).map(function (seg, n) { return { iso: seg.md ? kkISO(seg.md) : '9999-12-31', o: TYPE_ORDER[seg.type], n: n, seg: seg }; })
      .sort(function (a, b) { return a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : a.o - b.o || a.n - b.n; });
  }
  // 聊天室全部訊息：data.js 的 messages＋劇情檔裡的聊天，照日期排
  function kkMessages(room) {
    var out = (room.messages || []).slice(), last = '';
    out.forEach(function (m) { if (m.date) last = m.date; });
    kkBlocks(room).forEach(function (b) {
      var seg = b.seg, dl = seg.md ? A.zhDate(kkISO(seg.md)) : '';
      if (dl && dl !== last) { out.push({ date: dl, _segk: seg.key }); last = dl; }
      out.push({ _segChip: seg });
      segMsgs(seg, room).forEach(function (m) { out.push(m); });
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
    return m.text || (m.recalled ? t.recalledText || '已收回訊息' : '') || (m.link ? m.linkTitle || m.link : '') || (m.voice ? t.voiceLabel || '語音訊息' : '') || (m.video ? t.videoLabel || '影片' : m.image || m.expired ? t.photoLabel || '照片' : m.call ? (m.call === 'voice' ? t.voiceCall || '語音通話' : t.videoCall || '視訊通話') : '');
  }
  PAGES['kakao-list'] = function () {
    var t = TX();
    $('#kakao-overlay').innerHTML = '';
    $('#kakao-scroll').innerHTML = '<div class="kk-head"><h1>' + esc(t.chatsTitle || '聊天') + '</h1></div>' +
      kkRooms().map(function (f) {
        var msgs = kkMessages(f).filter(function (m) { return !m.date && !m._segChip && !m._choices; }), last = msgs[msgs.length - 1] || {};
        var tm = /(\d{1,2}:\d{2})/.exec(last.time || '');
        return '<a class="kk-chatrow" href="#" data-s="kkopen" data-id="' + esc(f.id) + '">' + kkAvatar(f, 'kk-chatrow-av') +
          '<span class="kk-chatrow-mid"><b>' + esc(f.name) + (f.group ? '<em class="kk-count">' + (f.members.length + 1) + '</em>' : '') + (f.self ? '<i class="kk-me-tag">' + esc(t.meTag || '我') + '</i>' : '') + '</b>' +
          '<small>' + esc(kkPreview(last)) + '</small></span><span class="kk-chatrow-r"><small>' + esc(tm ? tm[1] : '') + '</small></span></a>';
      }).join('');
    setCtx(who ? 'KakaoTalk（' + whoName(who) + ' 的手機）：點聊天室新增訊息' : 'KakaoTalk：點聊天室，直接打字', who ? [{ label: '＋ 新增聊天室', primary: true, fn: kkMemRoomNew }] : []);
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
    if (m.voice) return '<div class="kk-voicebox"><span class="kk-bubble kk-voice' + (first ? ' tail' : '') + '"><i class="kk-vplay"></i><span class="kk-vwave">' + new Array(15).join('<b></b>') + '</span><small class="kk-vlen">語音</small></span>' + (m.voiceText ? '<div class="kk-vtextbox">' + multiline(fillName(m.voiceText)) + '</div>' : '') + '</div>';
    return '<div class="kk-bubble' + (first ? ' tail' : '') + '">' + multiline(m.text) + '</div>';
  }
  function kkBubbles(f) {
    var msgs = kkMessages(f), out = '';
    msgs.forEach(function (m, i) {
      if (m._segChip) { out += '<div class="sort-seg" data-s="kkseg" data-k="' + esc(m._segChip.key) + '">' + esc(segLabel(m._segChip)) + '</div>'; return; }
      if (m._choices) {
        out += '<div class="sort-choices"><small>玩家選</small>' + m._choices.map(function (x) {
          return '<button type="button" class="' + (x.j === m._sel ? 'on' : '') + '" data-s="kkpick" data-k="' + esc(m._seg) + '" data-i="' + m._i + '" data-j="' + x.j + '">' + esc(fillName(x.c.text)) + '</button>';
        }).join('') + '</div>';
        return;
      }
      if (m.date) { out += '<div class="kk-date"><span>' + esc(m.date) + '</span></div>'; return; }
      var prev = msgs[i - 1], next = msgs[i + 1];
      var first = !prev || prev.date || prev._segChip || prev._choices || prev.from !== m.from;
      var showTime = !next || next.date || next._segChip || next._choices || next.from !== m.from || next.time !== m.time;
      var attr = m._seg ? ' data-s="kkstory" data-k="' + esc(m._seg) + '" data-p="' + esc(m._p) + '"' : '';
      var cls = '';
      if (m.from === 'me') {
        var later = msgs.slice(i + 1), unread = 0, isOld = later.some(function (x) { return x.date; });
        if (m.read !== true && !isOld && !f.self && !m._seg) unread = f.group ? f.members.filter(function (mem) { return !later.some(function (x) { return x.from === mem.id; }); }).length : (later.some(function (x) { return x.from === 'them'; }) ? 0 : 1);
        out += '<div class="kk-msg me' + (first ? ' first' : '') + cls + '"' + attr + '><span class="kk-meta">' + (unread ? '<i>' + unread + '</i>' : '') + (showTime ? '<small>' + esc(m.time || '') + '</small>' : '') + '</span>' + kkContent(m, first) + '</div>';
      } else {
        var who = f.group ? (kkFriend(m.from) || f.members.filter(function (x) { return String(x.id) === String(m.from); })[0] || { name: m.from, avatar: '' }) : f;
        out += '<div class="kk-msg them' + (first ? ' first' : '') + cls + '"' + attr + '>' +
          (first ? '<img class="kk-av" src="' + esc(url(who.avatar)) + '" alt="">' : '<span class="kk-av"></span>') +
          '<div class="kk-them-col">' + (first ? '<div class="kk-name">' + esc(who.name) + '</div>' : '') +
          '<div class="kk-row">' + kkContent(m, first) + (showTime ? '<small class="kk-meta">' + esc(m.time || '') + '</small>' : '') + '</div></div></div>';
      }
    });
    return out;
  }
  PAGES['kakao-chat'] = function (p) {
    var f = kkRoom(p.id);
    if (!f) { back(); return; }
    PAGES['kakao-list']();
    var t = TX(), KI = IC.kk;
    var older = f.olderHidden != null ? f.olderHidden : (!!D().cast && (f.group || !!f.cast));
    $('#kakao-overlay').innerHTML = '<div class="kk-chat"><div class="kk-chat-head"><a href="#" data-s="back">' + KI.back + '</a>' +
      '<b>' + esc(f.name) + (f.group ? '<em class="kk-count">' + (f.members.length + 1) + '</em>' : '') + (f.self ? '<i class="kk-me-tag">' + esc(t.meTag || '我') + '</i>' : '') + '</b>' +
      (f.self ? (D().cast ? '<span class="kk-head-btns"></span>' : '') : '<a href="#" class="sort-roommenu" data-s="kkroom" aria-label="聊天室設定"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></a>') + '</div>' +
      '<div class="kk-msgs" id="kk-msgs">' + (older ? '<div class="kk-older"><span>' + esc(t.olderHiddenText || '無法顯示更早的訊息') + '</span></div>' : '') + kkBubbles(f) + '</div>' +
      '<form class="kk-input" id="kk-form" autocomplete="off" data-s="kkcompose"><button type="button" class="kk-plus" data-s="kkplus" aria-label="加照片">＋</button><label class="kk-field"><input name="m" placeholder="點這裡新增訊息" readonly autocomplete="off"></label>' +
      '<button type="submit" class="kk-send">' + KI.send + '</button></form></div>';
    if (f.linked) { var fm = $('#kk-form'); if (fm) fm.style.display = 'none'; var rm = document.querySelector('#kakao-overlay .sort-roommenu'); if (rm) rm.style.display = 'none'; }
    setCtx(f.linked ? '和玩家的手機連動的聊天室：內容在「自己的手機」的這個聊天室改，這裡照玩家那邊顯示（' + whoName(who) + '說的在右邊）' : f.self ? '' : '右上角 ≡：自動回覆、電話、這個聊天室的所有內容（照日期，點了跳過去）', []);
    if (ui.kkJump) { var jk = ui.kkJump; ui.kkJump = null; setTimeout(function () { kkFlashSeg(jk); }, 60); }
  };
  // 聊天室右上角 ≡：這個聊天室的設定集中在這裡
  function kkRoomMenu(roomId) {
    var f = kkRoom(roomId); if (!f) return;
    var rr = (f.replies || []).filter(function (r) { return r && r.keywords; });
    var segs = kkStoryReady() && !who ? (SS().kk.segs(game) || []).filter(function (s) { return String(s.room) === String(roomId); }) : [];
    var inc = kkIncoming(roomId);
    A.menu(f.name, [
      { head: '自動回覆' },
      { label: '關鍵字回覆' + (rr.length ? '（' + rr.length + '）' : ''), value: 'kw' },
      f.noCall ? null : { head: '電話' },
      f.noCall || f.group ? null : { label: (f.call ? '' : '＋ ') + '玩家打給' + f.name + '時的通話劇本', value: 'call', hint: f.call ? '' : '沒寫 = 對方未接聽' },
      f.noCall ? null : { label: (f.group ? '群組' : f.name) + '打來' + (inc.length ? '（' + inc.length + '）' : ''), value: 'inc' },
      f.group ? null : { head: '個人頁' },
      f.group ? null : { label: '個人頁背景圖：' + (f.profileBg ? '自己選的圖' : '預設（模糊的頭貼）'), value: 'bg', hint: '點頭貼打開的個人頁後面那張圖' },
      { head: '這個聊天室的內容' },
      { label: '全部內容（' + segs.length + ' 段）', value: 'segs' },
      { label: '＋ 新增訊息／新的一段', value: 'new' }
    ].filter(Boolean)).then(function (v) {
      if (v === 'kw') kkReplies(roomId);
      if (v === 'bg') kkProfileBg(roomId);
      if (v === 'call') kkCallScript(roomId);
      if (v === 'inc') kkIncomingMenu(roomId);
      if (v === 'segs') kkSegList(roomId, segs);
      if (v === 'new') kkCompose(roomId);
    });
  }
  // 好友個人頁的背景圖（kakao.friends[].profileBg；沒有 = 頭貼模糊放大）
  function kkProfileBg(roomId) {
    var f = kkRoom(roomId), path = kkRoomPath(roomId); if (!f || !path) return;
    (f.profileBg ? A.menu('個人頁背景圖', [{ label: '換一張', value: 'sw' }, { label: '改回預設（模糊的頭貼）', value: 'rm', danger: true }]) : Promise.resolve('sw')).then(function (z) {
      if (z === 'rm') memSet(game, [{ path: path.concat('profileBg'), remove: true }], 'KakaoTalk ' + f.name + ' 個人頁背景').then(function (ok) { if (ok) A.toast('改回預設了（存成草稿）'); });
      if (z === 'sw') A.pickMedia(game, 'kakao', { multiple: false }).then(function (ms) {
        var m = ms && ms[0]; if (!m || !m.path) return;
        if (m.video) { A.toast('背景只能用照片'); return; }
        memSet(game, [{ path: path.concat('profileBg'), value: m.path }], 'KakaoTalk ' + f.name + ' 個人頁背景').then(function (ok) { if (ok) A.toast('換好了（存成草稿）'); });
      });
    });
  }
  // 這個聊天室的全部內容：同一天同一種合成一行
  function kkSegList(roomId, segs) {
    if (!segs.length) { A.toast(kkStoryReady() ? '這個聊天室還沒有每晚聊天、即時訊息' : '還在讀取劇情檔，等一下再試'); return; }
    var rows = [], seen = {};
    segs.slice().sort(function (a, b) { var da = a.md ? kkISO(a.md) : '9999', db = b.md ? kkISO(b.md) : '9999'; return da === db ? (TYPE_ORDER[a.type] || 0) - (TYPE_ORDER[b.type] || 0) : (da < db ? -1 : 1); }).forEach(function (s) {
      var k = (s.md || '') + '|' + s.type + '|' + (s.type === 'live' ? s.label : s.key);
      if (seen[k]) { seen[k].n++; return; }
      var first = (s.steps || []).filter(function (x) { return x.text || x.image; })[0];
      seen[k] = { seg: s, n: 1, preview: first ? (first.text ? String(fillName(first.text)).slice(0, 16) : '（照片）') : '' };
      rows.push(seen[k]);
    });
    A.menu('全部內容（點了跳過去）', rows.map(function (r, i) {
      var s = r.seg, d = s.md ? (+s.md.slice(0, 2)) + '/' + (+s.md.slice(3)) : '沒有日期';
      return { label: d + '　' + s.label + (r.n > 1 ? '（' + r.n + ' 則）' : ''), value: String(i), hint: r.preview ? '「' + r.preview + '」' : '' };
    })).then(function (v) {
      if (v == null) return;
      var s = rows[+v].seg;
      if (s.md) { setPreviewDate(kkISO(s.md)); var P = pv(); if (P && P.phase !== 'night') { P.phase = 'night'; A.LS.set(PV_KEY(), P); } }
      ui.kkJump = s.key; ui.kkBottom = false; render(true);
    });
  }
  function kkFlashSeg(key) {
    var el = doc && Array.prototype.filter.call(doc.querySelectorAll('[data-s=kkseg]'), function (x) { return x.getAttribute('data-k') === key; })[0];
    if (!el) { A.toast('這一段在目前的預覽條件下看不到（可能要先達成條件）', 3500); return; }
    el.scrollIntoView({ block: 'center' }); el.classList.add('sort-flash'); setTimeout(function () { el.classList.remove('sort-flash'); }, 1600);
  }
  // 關鍵字回覆（玩家打了某個字，對方怎麼回）：新增（可以附照片、設條件，只回一次）、改回覆的文字、改條件、刪除
  //   只回一次 = 第一句回覆記一個旗標 kw_聊天室_時間，條件加「沒有這個旗標」
  function kwOnce(r) { var nf = [].concat(((r && r.if) || {}).notFlag || []); return nf.filter(function (x) { return /^kw_/.test(x); })[0] || ''; }
  function kwCondOut(c, once) {   // 給條件表單看的條件（拿掉只回一次的旗標）
    if (!c || !once) return c;
    var o = A.clone(c), nf = [].concat(o.notFlag || []).filter(function (x) { return x !== once; });
    if (nf.length) o.notFlag = nf.length === 1 ? nf[0] : nf; else delete o.notFlag;
    return Object.keys(o).length ? o : undefined;
  }
  function kwCondIn(c, once) {   // 存回去：條件 + 只回一次的旗標
    if (!once) return c;
    var o = c && typeof c === 'object' && !Array.isArray(c) ? A.clone(c) : c ? { flag: c } : {};
    o.notFlag = [].concat(o.notFlag || []).concat([once]); if (o.notFlag.length === 1) o.notFlag = o.notFlag[0];
    return o;
  }
  /* ---- 成員主動打來（data.js 的 kakao.incoming；遊戲 js/apps/kakaocall.js）：某天某個時段、解鎖手機後過幾秒響 ---- */
  function kkIncAll() { var ss = SS(); return ss ? (((ss.dataSite(game) || {}).kakao || {}).incoming || []) : []; }
  function kkIncoming(roomId) { return kkIncAll().map(function (c, i) { return { c: c, i: i }; }).filter(function (x) { return String(x.c.room) === String(roomId); }); }
  var PH_TX = { morning: '早上', afterschool: '放學', night: '晚上' };
  function incName(c) {
    var d = c.if && c.if.date, d0 = Array.isArray(d) ? d[0] : d, ph = c.if && c.if.phase ? '（' + (PH_TX[c.if.phase] || c.if.phase) + '）' : '';
    if (Array.isArray(d) && c.if.chance != null) return mdText(String(d[0])) + '～' + mdText(String(d[1])) + (c.repeat ? ' 不定期' : ' 隨機某天') + ph + ' 打來';
    return (d0 ? mdText(String(d0)) + (Array.isArray(d) ? '～' + mdText(String(d[1])) : '') + ph : '沒有日期') + ' 打來';
  }
  function incCondOut(c) { if (!c.if || typeof c.if !== 'object' || Array.isArray(c.if)) return c.if; var o = A.clone(c.if); delete o.date; delete o.phase; delete o.chance; delete o.every; return Object.keys(o).length ? o : undefined; }
  function kkIncomingMenu(roomId) {
    var SSx = SS(); if (!SSx) return;
    Promise.resolve(SSx.load(game)).then(function () {
      var room = kkRoom(roomId), L = kkIncoming(roomId), label = 'KakaoTalk ' + room.name + '打來';
      function save(edits, msg) { return memSet(game, edits, label).then(function (ok) { if (ok) { A.toast(msg || '存成草稿了'); render(); } return ok; }); }
      function when(c0) {
        var c = c0 || {}, cf = c.if && typeof c.if === 'object' && !Array.isArray(c.if) ? c.if : {}, d = Array.isArray(cf.date) ? cf.date[0] : cf.date, d2 = Array.isArray(cf.date) ? cf.date[1] : '';
        return A.ask(c0 ? '什麼時候打來' : '新增：' + room.name + '打來', [
          { key: 'm', label: '日期', type: 'chips', value: c.repeat ? 'rep' : cf.chance != null ? 'rand' : 'one', options: [['one', '固定某一天'], ['rand', '一段期間內隨機某天'], ['rep', '一段期間內不定期打來（會重複）']] },
          { key: 'd', label: '哪一天（隨機：從哪一天開始）', type: 'date', value: d ? kkISO(String(d)) : '' },
          { key: 'd2', label: '隨機：到哪一天（固定某一天不用填）', type: 'date', value: d2 ? kkISO(String(d2)) : '' },
          { key: 'p', label: '隨機：每天有幾 % 機會打來', type: 'number', value: cf.chance != null ? cf.chance : 10 },
          { key: 'e', label: '不定期：打來之後至少隔幾天才會再打', type: 'number', value: cf.every != null ? cf.every : 7 },
          { key: 'ph', label: '時段', type: 'chips', value: cf.phase || 'night', options: [['morning', '早上'], ['afterschool', '放學'], ['night', '晚上']] },
          { key: 'w', label: '玩家解鎖手機後過幾秒響', type: 'number', value: Math.round((c.delay || 3000) / 1000) },
          { key: 'r', label: '響幾秒沒接就算未接', type: 'number', value: Math.round((c.ringFor || 30000) / 1000) }
        ], c0 ? '存起來' : '下一步：通話內容');
      }
      function apply(c, r) {
        var cf = c.if && typeof c.if === 'object' && !Array.isArray(c.if) ? A.clone(c.if) : {};
        if (r.d) cf.date = mdOfISO(r.d); else delete cf.date;
        delete cf.every; delete c.repeat;
        if ((r.m === 'rand' || r.m === 'rep') && r.d && r.d2 && r.d2 > r.d) {
          cf.date = [mdOfISO(r.d), mdOfISO(r.d2)]; cf.chance = Math.min(100, Math.max(1, +r.p || 10));
          if (r.m === 'rep') { cf.every = Math.max(1, +r.e || 7); c.repeat = true; }
        }
        else { delete cf.chance; if (r.m !== 'one') A.toast('隨機要填開始和結束兩天（結束要比開始晚），先存成固定那一天', 5000); }
        cf.phase = r.ph || 'night';
        c.if = cf; c.when = c.when || 'phone_unlocked';
        c.delay = Math.max(0, +r.w || 0) * 1000; c.ringFor = Math.max(5, +r.r || 30) * 1000;
        return c;
      }
      A.menu(room.name + '打來', [{ label: '＋ 新增來電', value: 'new' }].concat(L.map(function (x, k) {
        var n = 0; Object.keys(x.c.nodes || {}).forEach(function (nk) { n += ((x.c.nodes[nk] || {}).lines || []).length; });
        return { label: incName(x.c), value: String(k), hint: n + ' 句' + (incCondOut(x.c) ? '・條件：' + SSx.kk.condSummary(game, incCondOut(x.c)) : '') };
      }))).then(function (v) {
        if (v == null) return;
        if (v === 'new') {
          when(null).then(function (r) {
            if (!r) return;
            var id = 'call_' + roomId + '_' + (r.d ? mdOfISO(r.d).replace('-', '') : '') + '_' + Date.now().toString(36).slice(-4);
            var c = apply({ id: id, room: roomId, declineFlag: id + '_missed', start: 'start', nodes: { start: { lines: [] } } }, r);
            Promise.resolve(SSx.kk.callEdit(game, A.clone(c))).then(function (c2) {
              if (!c2) return;
              c2.room = roomId; ['id', 'when', 'if', 'delay', 'ringFor', 'declineFlag'].forEach(function (k) { if (c2[k] == null) c2[k] = c[k]; });
              var all = kkIncAll();
              save([all.length ? { path: ['kakao', 'incoming'], push: c2 } : { path: ['kakao', 'incoming'], value: [c2], pretty: true }], '已新增：' + incName(c2) + '（存成草稿）');
            });
          });
          return;
        }
        var x = L[+v], c = x.c, path = ['kakao', 'incoming', x.i];
        A.menu(incName(c), groups([['基本', [
          { label: '什麼時候：' + incName(c).replace(' 打來', '') + '，解鎖後 ' + Math.round((c.delay || 0) / 1000) + ' 秒', value: 'when' }]],
          ['條件', [{ label: '條件：' + (incCondOut(c) ? SSx.kk.condSummary(game, incCondOut(c)) : '不限'), value: 'cond' }]],
          ['互動', [{ label: '通話內容（接起來之後）', value: 'script' }, { label: '沒接的話：' + (c.missedFx ? SSx.kk.fxSummary(game, c.missedFx) : '沒有效果'), value: 'missfx' }]],
          ['其他', [{ label: '刪除這通來電', value: 'del', danger: true }]]
        ])).then(function (w) {
          if (w === 'when') when(c).then(function (r) { if (r) save([{ path: path, value: apply(A.clone(c), r), pretty: true }]); });
          if (w === 'cond') Promise.resolve(SSx.kk.condEdit(game, incCondOut(c))).then(function (nc) {
            if (nc === null) return;
            var o = A.clone(c), cf = o.if && typeof o.if === 'object' && !Array.isArray(o.if) ? o.if : {}, keep = { date: cf.date, phase: cf.phase, chance: cf.chance, every: cf.every };
            o.if = Object.assign({}, nc && typeof nc === 'object' && !Array.isArray(nc) ? nc : nc ? { flag: nc } : {});
            if (keep.date) o.if.date = keep.date; if (keep.phase) o.if.phase = keep.phase; if (keep.chance != null) o.if.chance = keep.chance; if (keep.every != null) o.if.every = keep.every;
            save([{ path: path, value: o, pretty: true }]);
          });
          if (w === 'missfx') Promise.resolve(SSx.kk.fxEdit(game, c.missedFx)).then(function (e) { if (e === null) return; var o = A.clone(c); if (e === undefined) delete o.missedFx; else o.missedFx = e; save([{ path: path, value: o, pretty: true }]); });
          if (w === 'script') Promise.resolve(SSx.kk.callEdit(game, A.clone(c))).then(function (c2) { if (c2) { c2.room = c.room; save([{ path: path, value: c2, pretty: true }]); } });
          if (w === 'del') A.confirmPop('刪除「' + incName(c) + '」這通來電？', '刪除', true).then(function (y) { if (y) save([{ path: path, remove: true }], '刪掉了（存成草稿）'); });
        });
      });
    });
  }
  // 玩家打給這個聊天室時的通話劇本（data.js 好友／群組的 call；沒寫 = 對方未接聽）
  //   可以有好幾個版本（各自的條件）：從上往下，第一個條件成立的版本會被用；都不成立 = 未接
  function kkCallScript(roomId) {
    var SS = window.SORT_STORY; if (!SS) return;
    Promise.resolve(SS.load(game)).then(function () {
      var K0 = (SS.dataSite(game) || {}).kakao || {}, path = null, room = null;
      ['friends', 'groups'].some(function (k) { var i = (K0[k] || []).map(function (r) { return String(r.id); }).indexOf(String(roomId)); if (i >= 0) { path = ['kakao', k, i, 'call']; room = K0[k][i]; return true; } return false; });
      if (!room) { A.toast('遊戲設定檔裡找不到這個聊天室'); return; }
      var L = Array.isArray(room.call) ? A.clone(room.call) : room.call ? [A.clone(room.call)] : [];
      var label = 'KakaoTalk ' + room.name + '的通話劇本';
      function save(list, msg) {
        var v = list.length === 1 ? list[0] : list;
        var ed = list.length ? { path: path, value: v, pretty: true } : { path: path, remove: true };
        return memSet(game, [ed], label).then(function (ok) { if (ok) { A.toast(msg || '存成草稿了'); render(); } return ok; });
      }
      function lines(c) { var n = 0; Object.keys(c.nodes || {}).forEach(function (k) { n += ((c.nodes[k] || {}).lines || []).length; }); return n; }
      function edit(c0, done) {
        var c = Object.assign({ room: roomId, _out: true }, c0 || { start: 'start', nodes: { start: { lines: [] } } });
        Promise.resolve(SS.kk.callEdit(game, c)).then(function (c2) { if (!c2) return; delete c2.room; delete c2.forced; delete c2._out; done(c2); });
      }
      if (!L.length) { edit(null, function (c) { save([c]); }); return; }
      if (L.length === 1 && !L[0].if && !L[0].flag) {
        A.menu('玩家打給' + room.name + '時', [{ label: '通話內容（' + lines(L[0]) + ' 句）', value: 'e' }, { label: '＋ 加另一個版本（不同條件說不同的話）', value: 'add' }, { label: '刪除通話劇本（變成未接）', value: 'del', danger: true }]).then(function (v) {
          if (v === 'e') edit(L[0], function (c) { save([c]); });
          if (v === 'add') addVer();
          if (v === 'del') A.confirmPop('刪除通話劇本？玩家打來會變成未接', '刪除', true).then(function (y) { if (y) save([], '刪掉了（存成草稿）'); });
        });
        return;
      }
      function addVer() {
        Promise.resolve(SS.kk.condEdit(game, undefined)).then(function (nc) {
          if (nc === null) return;
          if (nc === undefined) { A.toast('新版本要有條件（沒有條件的版本要放在最後）'); return; }
          edit(null, function (c) { c.if = nc; var list = L.slice(); list.unshift(c); save(list, '加好了：條件成立時用這個版本（存成草稿）'); });
        });
      }
      A.menu('玩家打給' + room.name + '時', [{ label: '＋ 加一個版本', value: 'add' }].concat(L.map(function (c, i) {
        return { label: '版本 ' + (i + 1) + '：' + (c.if || c.flag ? SS.kk.condSummary(game, c.if || c.flag) : '不限（其他情況）'), value: String(i), hint: lines(c) + ' 句' };
      }))).then(function (v) {
        if (v == null) return;
        if (v === 'add') { addVer(); return; }
        var i = +v, c = L[i];
        A.menu('版本 ' + (i + 1), [{ label: '通話內容（' + lines(c) + ' 句）', value: 'e' }, { label: '條件：' + (c.if ? SS.kk.condSummary(game, c.if) : '不限'), value: 'c' },
          i > 0 ? { label: '往上移（優先用）', value: 'up' } : null, { label: '刪除這個版本', value: 'del', danger: true }].filter(Boolean)).then(function (w) {
          var list = L.slice();
          if (w === 'e') edit(c, function (c2) { if (c.if) c2.if = c.if; if (c.flag) c2.flag = c.flag; list[i] = c2; save(list); });
          if (w === 'c') Promise.resolve(SS.kk.condEdit(game, c.if)).then(function (nc) { if (nc === null) return; var o = A.clone(c); if (nc === undefined) delete o.if; else o.if = nc; list[i] = o; save(list); });
          if (w === 'up') { list[i] = list[i - 1]; list[i - 1] = c; save(list); }
          if (w === 'del') A.confirmPop('刪除版本 ' + (i + 1) + '？', '刪除', true).then(function (y) { if (y) { list.splice(i, 1); save(list, '刪掉了（存成草稿）'); } });
        });
      });
    });
  }
  function kkReplies(roomId) {
    var SS = window.SORT_STORY; if (!SS) return;
    Promise.resolve(SS.load(game)).then(function () {
      var site = SS.dataSite(game), K0 = (site && site.kakao) || {}, path = null, room = null;
      ['friends', 'groups'].some(function (k) { var i = (K0[k] || []).map(function (r) { return String(r.id); }).indexOf(String(roomId)); if (i >= 0) { path = ['kakao', k, i]; room = K0[k][i]; return true; } return false; });
      if (!room) { A.toast('遊戲設定檔裡找不到這個聊天室'); return; }
      var reps = room.replies || [], idx = reps.map(function (r, i) { return r && r.keywords ? i : -1; }).filter(function (i) { return i >= 0; });
      var label = 'KakaoTalk ' + room.name + '的關鍵字回覆';
      function kwName(r) { var k = [].concat(r.keywords || []); return k.length ? '「' + k.join('／') + '」' : '（玩家回任何話）'; }
      function lineTxt(l) { return typeof l === 'string' ? l : l && l.image && !l.text ? '（照片）' : (l && l.text) || ''; }
      A.menu(room.name + '：玩家傳訊息時自動回覆', [{ label: '＋ 新增關鍵字回覆', value: 'new', hint: '玩家打到某些字（或回任何話）→ ' + room.name + '回（可以附照片、設條件）' }].concat(idx.map(function (i) {
        var r = reps[i], first = [].concat(r.reply || [])[0], c = kwCondOut(r.if, kwOnce(r));
        return { label: kwName(r), value: String(i), hint: '回：' + lineTxt(first).slice(0, 24) + (c ? '・條件：' + SS.kk.condSummary(game, c) : '') + (kwOnce(r) ? '・只回一次' : '') + (r.random ? '・隨機一則（共 ' + [].concat(r.reply || []).length + ' 則）' : '') };
      })).concat([{ label: '都沒打到的時候：' + ([].concat(room.defaultReply || []).length ? '回「' + lineTxt([].concat(room.defaultReply)[0]).slice(0, 14) + '」…' : '不回'), value: 'def', hint: '玩家傳的訊息沒有符合上面任何一個 → 回這些（同一天只回一次；空著 = 不回）' }, { label: '之後再沒打到：' + ([].concat(room.missReplies || []).length ? '隨機回一句（共 ' + [].concat(room.missReplies).length + ' 句）' : '不回'), value: 'miss', hint: '同一天第二次以後沒打到關鍵字 → 從這些裡隨機挑一句回（例：？、你在說什麼、ㅋㅋ）；空著 = 不回' }])).then(function (v) {
        if (v == null) return;
        if (v === 'new') { kwNew(); return; }
        if (v === 'miss') {
          var m0 = [].concat(room.missReplies || []);
          A.ask('之後再沒打到關鍵字時，' + room.name + '隨機回', [{ key: 't', label: '可以回的話（一行一句，每次隨機挑一句；全部清空 = 不回）', type: 'textarea', value: m0.map(lineTxt).join('\n'), placeholder: '？\n你在說什麼ㅋㅋ\n嗯嗯' }], '存起來').then(function (a) {
            if (!a) return;
            var nl = a.t.replace(/\r/g, '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
            memSet(game, [{ path: path.concat('missReplies'), value: nl }], label).then(function (ok) { if (ok) A.toast(nl.length ? '存成草稿了' : '已改成不回（存成草稿）'); });
          });
          return;
        }
        if (v === 'def') {
          var d0 = [].concat(room.defaultReply || []);
          A.ask('都沒打到關鍵字時，' + room.name + '回', [{ key: 't', label: '回覆（一行一則訊息；全部清空 = 不回）', type: 'textarea', value: d0.map(lineTxt).join('\n') }], '存起來').then(function (a) {
            if (!a) return;
            var nl = a.t.replace(/\r/g, '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
            memSet(game, [{ path: path.concat('defaultReply'), value: nl }], label).then(function (ok) { if (ok) A.toast(nl.length ? '存成草稿了' : '已改成不回（存成草稿）'); });
          });
          return;
        }
        var i = +v, r = reps[i], once = kwOnce(r);
        A.menu(kwName(r), groups([
          ['基本', [{ label: '改回覆的文字', value: 'text' }, { label: '改關鍵字', value: 'kw', hint: '空著 = 玩家回任何話都觸發' },
            { label: '排除字：' + ([].concat(r.exclude || []).length ? [].concat(r.exclude).join('、') : '沒有'), value: 'ex' },
            { label: '回法：' + (r.random ? '隨機傳一則（傳過的不再傳）' : '全部依序傳'), value: 'how' },
            r.random ? { label: '加照片（多一則可以抽到）', value: 'addimg' } : null]],
          ['條件', [{ label: '條件：' + (kwCondOut(r.if, once) ? SS.kk.condSummary(game, kwCondOut(r.if, once)) : '不限'), value: 'cond' }]],
          ['其他', [{ label: '刪除這個關鍵字回覆', value: 'del', danger: true }]]
        ])).then(function (w) {
          if (w === 'text') kwText(i, r);
          else if (w === 'how') A.ask('回法', [{ key: 'h', label: '玩家打到關鍵字時', type: 'chips', value: r.random ? 'random' : 'all', options: [['all', '全部依序傳'], ['random', '隨機傳一則（傳過的不再傳）']] }], '存起來').then(function (a) {
            if (!a || (a.h === 'random') === !!r.random) return;
            var o = A.clone(r); if (a.h === 'random') o.random = true; else delete o.random;
            memSet(game, [{ path: path.concat('replies', i), value: o, pretty: true }], label).then(function (ok) { if (ok) { A.toast(o.random ? '改成隨機傳一則（存成草稿）' : '改成全部依序傳（存成草稿）'); render(); } });
          });
          else if (w === 'addimg') kkPick(true).then(function (ps) {
            if (!ps.length) return;
            memSet(game, [{ path: path.concat('replies', i, 'reply'), value: [].concat(r.reply || []).concat(ps.map(kkMedia)) }], label).then(function (ok) { if (ok) A.toast('加了 ' + ps.length + ' 個（存成草稿）'); });
          });
          else if (w === 'kw') A.ask('關鍵字', [{ key: 'k', label: '關鍵字（玩家的訊息裡有其中一個就算；用「、」或逗號分開；空著 = 回任何話都觸發）', value: [].concat(r.keywords).join('、') }], '存起來').then(function (a) {
            if (!a) return; var ks = kwSplit(a.k);
            memSet(game, [{ path: path.concat('replies', i, 'keywords'), value: ks }], label).then(function (ok) { if (ok) { A.toast('存成草稿了'); render(); } });
          });
          else if (w === 'ex') A.ask('排除字', [{ key: 'k', label: '打到這些字就不算（例：關鍵字「討厭你」、排除「不討厭你」；用「、」分開）', value: [].concat(r.exclude || []).join('、') }], '存起來').then(function (a) {
            if (!a) return; var ex = kwSplit(a.k), o = A.clone(r);
            if (ex.join('、') === [].concat(r.exclude || []).join('、')) return;
            if (ex.length) o.exclude = ex; else delete o.exclude;
            memSet(game, [{ path: path.concat('replies', i), value: o, pretty: true }], label).then(function (ok) { if (ok) { A.toast('存成草稿了'); render(); } });
          });
          else if (w === 'cond') Promise.resolve(SS.kk.condEdit(game, kwCondOut(r.if, once))).then(function (c) {
            if (c === null) return;
            var nc = kwCondIn(c, once);
            if (nc === undefined && r.if === undefined) return;
            var e = nc === undefined ? null : { path: path.concat('replies', i, 'if'), value: nc };
            if (!e) { var o = A.clone(r); delete o.if; e = { path: path.concat('replies', i), value: o, pretty: true }; }
            memSet(game, [e], label).then(function (ok) { if (ok) A.toast('條件：' + (c ? SS.kk.condSummary(game, c) : '不限') + '（存成草稿）', 3500); });
          });
          else if (w === 'del') A.confirmPop('刪掉' + kwName(r) + '這個自動回覆？', '刪除', true).then(function (y) {
            if (y) memSet(game, [{ path: path.concat('replies', i), remove: true }], label).then(function (ok) { if (ok) { A.toast('刪掉了（存成草稿）'); render(); } });
          });
        });
      });
      function kwSplit(t) { return String(t || '').split(/[、,，\n]/).map(function (x) { return x.trim(); }).filter(Boolean); }
      function kwText(i, r) {
        var lines = [].concat(r.reply || []), txt = lines.map(function (l) { return typeof l === 'string' ? l : (l && l.text) || ''; });
        var special = lines.some(function (l) { return l && typeof l === 'object' && Object.keys(l).some(function (k) { return k !== 'text'; }); });
        A.ask('玩家' + ([].concat(r.keywords).length ? '打「' + [].concat(r.keywords).join('／') + '」' : '回任何話') + '時，' + room.name + '回', [
          { key: 't', label: '回覆（一行一則訊息）' + (special ? '：有幾行設了照片、覺醒線索或其他設定，改字會保留那些設定（照片那行空著 = 只傳照片）' : ''), type: 'textarea', value: txt.join('\n') }
        ], '存起來').then(function (a) {
          if (!a) return;
          var nl = a.t.replace(/\r/g, '').split('\n').filter(function (l, j) { return l.trim() !== '' || (lines[j] && typeof lines[j] === 'object'); });
          if (!nl.length) { A.toast('至少要回一句'); return; }
          if (nl.join('\n') === txt.join('\n')) return;
          var nr = nl.map(function (l, j) { var o = lines[j]; if (!(o && typeof o === 'object')) return l; o = Object.assign({}, o); if (l) o.text = l; else delete o.text; return o; });
          var val = Array.isArray(r.reply) ? nr : nr.length === 1 ? nr[0] : nr;
          memSet(game, [{ path: path.concat('replies', i, 'reply'), value: val }], label).then(function (ok) { if (ok) A.toast('存成草稿了'); });
        });
      }
      function kwNew() {
        A.ask('新增關鍵字回覆（' + room.name + '）', [
          { key: 'mode', label: '什麼時候回', type: 'chips', value: 'kw', options: [['kw', '打到關鍵字'], ['any', '玩家回任何話']] },
          { key: 'k', label: '關鍵字（選「打到關鍵字」才要填；玩家的訊息裡有其中一個就算；用「、」或逗號分開）', value: '', placeholder: '例如：蜘蛛人、好看嗎' },
          { key: 't', label: room.name + '回（一行一則訊息；只傳照片可以空著）', type: 'textarea', value: '' },
          { key: 'img', label: '附照片', type: 'chips', value: 'end', options: [['none', '不用'], ['end', '放在文字後面'], ['start', '放在文字前面']] },
          { key: 'how', label: '回法', type: 'chips', value: 'all', options: [['all', '全部依序傳'], ['random', '隨機傳一則（傳過的不再傳）']] },
          { key: 'once', label: '回幾次（「全部依序傳」才看）', type: 'chips', value: '1', options: [['1', '只回一次'], ['n', '每次打都回']] }
        ], '下一步').then(function (a) {
          if (!a) return;
          var ks = a.mode === 'any' ? [] : kwSplit(a.k), tl = a.t.replace(/\r/g, '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
          if (!ks.length && a.mode !== 'any') { A.toast('至少要一個關鍵字（或選「玩家回任何話」）'); return; }
          if (!tl.length && a.img === 'none') { A.toast('至少要回一句或一張照片'); return; }
          (a.img === 'none' ? Promise.resolve([]) : kkPick(true)).then(function (ps) {
            if (a.img !== 'none' && !ps.length && !tl.length) return;
            var imgs = ps.map(kkMedia), lines = a.img === 'start' ? imgs.concat(tl) : tl.concat(imgs);
            var once = a.how !== 'random' && a.once === '1' ? 'kw_' + room.id + '_' + Date.now().toString(36) : '';
            if (once) lines[0] = typeof lines[0] === 'string' ? { text: lines[0], flag: once } : Object.assign({}, lines[0], { flag: once });
            A.toast('最後一步：要不要設條件（例如好感度、日期）？不用就直接按完成', 4000);
            Promise.resolve(SS.kk.condEdit(game, undefined)).then(function (c) {
              if (c === null) return;
              var r = { keywords: ks };
              var ci = kwCondIn(c, once); if (ci !== undefined) r.if = ci;
              r.typing = [1500, 600, 1500]; r.reply = lines; if (a.how === 'random') r.random = true;
              // 有關鍵字的要排在「回任何話」前面（遊戲從上往下找第一個符合的）
              var reps0 = room.replies || [], anyAt = ks.length ? reps0.map(function (x) { return x && x.keywords && ![].concat(x.keywords).length && !x.flag; }).indexOf(true) : -1;
              var e = !room.replies ? { path: path.concat('replies'), value: [r], pretty: true }
                : anyAt >= 0 ? { path: path.concat('replies'), value: reps0.slice(0, anyAt).concat([r], reps0.slice(anyAt)), pretty: true }
                : { path: path.concat('replies'), push: r };
              memSet(game, [e], label).then(function (ok) {
                if (!ok) return;
                A.toast('已新增：玩家' + (ks.length ? '打「' + ks.join('／') + '」' : '回任何話') + ' → ' + room.name + (r.random ? '從 ' + lines.length + ' 則裡隨機回一則' : '回 ' + lines.length + ' 則') + (once ? '（只回一次）' : '') + '（存成草稿）', 4000);
                render();
              });
            });
          });
        });
      }
    });
  }

  /* ---------------- 點擊 ---------------- */
  function onSubmit(e) {
    e.preventDefault();
    var f = e.target;
    if (f.id === 'kk-form') {
      kkCompose(V.p.id);
    } else if (f.id === 'ig-cmt-form') {
      var it = curIt(), c = f.c.value.trim();
      if (!it || !c) return;
      edit(it.id, function (x) { x.comments = (x.comments || []).concat([{ by: ui.igCmtAs || igDefault(), text: c }]); });
      igComments(); var l = $('#ig-cmt-list'); if (l) l.scrollTop = l.scrollHeight;
      var ci = $('#ig-cmt-form input'); if (ci) ci.focus();
    } else if (f.id === 'x-replybox') {
      var t = xTweet(V.p.id), r = f.r.value.trim();
      if (!t || !t.it || !r) return;
      edit(t.it.id, function (x) { x.comments = (x.comments || []).concat([{ by: ui.xRepAs || xD().me || '', text: r }]); });
    }
  }
  function onClick(e) {
    if (frame.contentWindow.__sortEat || Date.now() - lpAt < 700) { e.preventDefault(); e.stopPropagation(); return; }
    var sb = e.target.closest('.sb-time');
    if (sb) { e.preventDefault(); e.stopPropagation(); if (!D().game) return; var w = (e.target.closest('[data-sb]') || {}).dataset; w = w && w.sb; if (w === 'prev') pvShift(-1); else if (w === 'next') pvShift(1); else pvPick(); return; }
    var a = e.target.closest('a');
    if (a) e.preventDefault();
    var el = e.target.closest('[data-s]');
    if (!el && V.page === 'eng') {
      var nid = engApp() === 'notes' && (V.p.hash.split('/')[3] || '');
      if (e.target.closest('.nt-date') && nid.indexOf('sort_') === 0) { ntDate(decodeURIComponent(nid).slice(5)); return; }
      var href = a && a.getAttribute('href');
      // 連結（#/photos/...）：引擎自己沒處理（返回鍵等）的話，就換到那一頁
      if (href && href.indexOf('#/') === 0) {
        pendingHref = href;
        setTimeout(function () { if (pendingHref === href) engNav(href); }, 0);
      }
      return;
    }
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
      var page = { ig: 'ig-home', x: 'x-home', photos: 'photos-lib', notes: 'notes-list', kakao: 'kakao-list' }[d.app];
      // 設定 App：遊戲設定 App 裡會出現的東西（存檔、人物資訊、顯示哪些區塊）
      if (d.app === 'settings' && window.SORT_SET && A.GAMES[game].story) { window.SORT_SET.openSheet(game, 'setapp'); return; }
      if (isCA(d.app) && caEng(d.app)) { go('eng', { hash: '#/' + d.app }); return; }
      if (A.GAMES[game].apps.indexOf(d.app) < 0) { A.toast('SORT 不能放內容到這個 App'); return; }
      if (ENG[d.app]) { go('eng', { hash: '#/' + d.app }); return; }
      if (!page) { A.toast('SORT 不能放內容到這個 App'); return; }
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
        { label: '再加照片、影片', value: 'add' }, { label: '換掉（照片或影片）', value: 'swap' },
        i > 0 ? { label: '往前移', value: 'left' } : null, i < n - 1 ? { label: '往後移', value: 'right' } : null,
        n > 1 ? { label: '刪除這張', value: 'del', danger: true } : null
      ].filter(Boolean)).then(function (v) {
        if (v === 'add') igAddImages(it.id);
        else if (v === 'swap') A.pickMedia(game, it.id, { video: true, multiple: false }).then(function (ms) { if (ms.length) edit(it.id, function (x) { x.images[i] = ms[0].path; }); });
        else if (v === 'left' || v === 'right') { var j = v === 'left' ? i - 1 : i + 1; V.p.img = j; edit(it.id, function (x) { var t = x.images[i]; x.images[i] = x.images[j]; x.images[j] = t; }); }
        else if (v === 'del') edit(it.id, function (x) { x.images.splice(i, 1); });
      });
    },
    igcaption: function () { if (!curIt()) return; igEditCaption(); },
    igtime: function () {
      var it = curIt(); if (!it) return;
      A.ask('發文日期、時間', [{ key: 'd', label: '日期', type: 'date', past: true, value: it.dateISO }, { key: 'h', label: '時間（選填）', type: 'time', value: it.timeHM }])
        .then(function (v) { if (v) edit(it.id, function (x) { x.dateISO = v.d; x.timeHM = v.h; }); });
    },
    iglike: function () { if (curIt()) A.toast('按讚數、按讚的人在上方「詳細設定」'); },
    iglikedby: function () {
      var it = curIt(); if (!it) return;
      pickAccount('按讚的人（用這個帳號看時愛心是紅的）', [{ id: '', name: '不要' }].concat(A.accountsFor('ig', game)), it.likedBy).then(function (v) { if (v != null) edit(it.id, function (x) { x.likedBy = v; }); });
    },
    igcomments: function () { igComments(); },
    igsheetclose: function () { V.p.comments = false; var sh = $('#ig-sheet'); if (sh) sh.classList.remove('show'); setTimeout(function () { var o = $('#ig-overlay'); if (o) o.innerHTML = ''; }, 250); },
    igcmtas: function () {
      pickAccount('用哪個帳號留言？', A.accountsFor('ig', game), ui.igCmtAs || igDefault()).then(function (v) { if (v) { ui.igCmtAs = v; igComments(); } });
    },
    igrep: function (el, d) {
      var it = curIt(); if (!it) return;
      var i = +d.i, k = +d.r, c = (it.comments || [])[i], r = c && (c.replies || [])[k]; if (!r) return;
      A.menu(r.by + '：' + r.text.slice(0, 30), [{ label: '修改', value: 'edit' }, { label: '刪除', value: 'del', danger: true }]).then(function (v) {
        if (v === 'del') { edit(it.id, function (x) { x.comments[i].replies.splice(k, 1); }); igComments(); }
        if (v === 'edit') A.ask('修改回覆', [
          { key: 'by', label: '帳號', value: r.by, list: A.accountsFor('ig', game) },
          { key: 'text', label: '內容', type: 'textarea', value: r.text },
          { key: 'd', label: '日期（選填）', type: 'date', past: true, value: r.dateISO, hint: '不填 = 跟留言一樣' }, { key: 'h', label: '時間（選填）', type: 'time', value: r.timeHM }
        ]).then(function (q) { if (q) { edit(it.id, function (x) { x.comments[i].replies[k] = cmtFrom(r, q); }); igComments(); } });
      });
    },
    igcmt: function (el, d) {
      var it = curIt(); if (!it) return;
      var i = +d.i, c = (it.comments || [])[i]; if (!c) return;
      A.menu(c.by + '：' + c.text.slice(0, 30), [{ label: '回覆這則留言', value: 'reply' }, { label: '修改', value: 'edit' }, { label: '刪除', value: 'del', danger: true }]).then(function (v) {
        if (v === 'reply') askReply('ig', '回覆 ' + c.by, c.by).then(function (r) { if (r) { edit(it.id, function (x) { var cc = x.comments[i]; cc.replies = (cc.replies || []).concat([r]); }); igComments(); } });
        if (v === 'del') { edit(it.id, function (x) { x.comments.splice(i, 1); }); igComments(); }
        if (v === 'edit') A.ask('修改留言', [
          { key: 'by', label: '帳號', value: c.by, list: A.accountsFor('ig', game) },
          { key: 'text', label: '內容', type: 'textarea', value: c.text },
          { key: 'd', label: '留言日期（選填）', type: 'date', past: true, value: c.dateISO, hint: '不填 = 跟貼文一樣' }, { key: 'h', label: '留言時間（選填）', type: 'time', value: c.timeHM }
        ]).then(function (r) { if (r) { edit(it.id, function (x) { x.comments[i] = cmtFrom(c, r); }); igComments(); } });
      });
    },
    // X
    xopen: function (el, d) { go('x-tweet', { id: d.id }); },
    xwk: function (el, d) { ui.xAll = d.v === '1'; render(true); },
    igstory: function () { var h = V.p.acc || igDefault(), g = igAcc(h); if (g && (g.story || []).length) go('ig-story', { acc: h, i: 0 }); else igStory(h); },
    ighl: function (el, d) { var h = V.p.acc || igDefault(), g = igAcc(h); if (g && (g.highlights || [])[+d.i]) go('ig-story', { acc: h, hl: +d.i, i: 0 }); else igHl(h, +d.i); },
    ighome: function () { ui.igFeedN = 10; go('ig-home', {}); },
    igcapmore: function (el, d) { ui.capOpen = d.k; render(); },
    ignewme: function () { igNewPost(igDefault()); },
    igmore: function () { ui.igFeedN = (ui.igFeedN || 10) + 10; render(); },
    igacc: function (el, d) { go('ig-profile', { acc: d.acc }); },
    igstopen: function (el, d) { var g = igAcc(d.acc), n = g ? (g.story || []).map(function (x, k) { return stLive(x) ? k : -1; }).filter(function (k) { return k >= 0; }) : []; if (n.length) go('ig-story', { acc: d.acc, i: n[0] }); else igStory(d.acc); },
    igstnav: function (el, d) { var g = igAcc(V.p.acc) || {}, n = stItemsOf(g, V.p.hl).length, j = (V.p.i || 0) + (+d.d); if (j < 0 || j >= n) { back(); return; } V.p.i = j; render(); },
    igarch: function (el, d) { go('ig-story', { acc: V.p.acc, i: +d.i }); },
    igstedit: function () { igStoryEdit(V.p.acc, V.p.hl, stOrder(igAcc(V.p.acc) || {}, V.p.hl)[V.p.i || 0]); },
    xprof: function (el, d) { if (!d.h) return; ui.xTab = 'posts'; go('x-profile', { h: d.h }); },
    xptab: function (el, d) { ui.xTab = d.k; render(); },
    xnew: xNew,
    xacc: function () {
      var t = xTweet(V.p.id); if (!t || !t.it) return;
      pickAccount('誰發的？', A.accountsFor('x', game), t.it.account).then(function (v) { if (v) { edit(t.it.id, function (x) { x.account = v; }); A.LS.set('lastAcc_' + game + '_x', v); } });
    },
    xtext: function () { xEditText(); },
    xaddimg: function () {
      var t = xTweet(V.p.id); if (!t || !t.it) return;
      A.pickMedia(game, t.it.id, { video: true }).then(function (ms) { var ps = ms.map(function (m) { return m.path; }); if (ps.length) edit(t.it.id, function (x) { x.images = (x.images || []).concat(ps).slice(0, 4); }); });
    },
    ximg: function (el, d) {
      var t = xTweet(V.p.id); if (!t || !t.it) return;
      var i = +d.i;
      var vd = isVid((t.it.images || [])[i]), n = (t.it.images || []).length;
      A.menu('第 ' + (i + 1) + (vd ? ' 個（影片）' : ' 張照片'), [{ label: '換掉（照片或影片）', value: 'swap' },
        i > 0 ? { label: '往前移', value: 'left' } : null, i < n - 1 ? { label: '往後移', value: 'right' } : null,
        { label: '刪除', value: 'del', danger: true }].filter(Boolean)).then(function (v) {
        if (v === 'del') edit(t.it.id, function (x) { x.images.splice(i, 1); });
        if (v === 'left' || v === 'right') { var j = v === 'left' ? i - 1 : i + 1; edit(t.it.id, function (x) { var tmp = x.images[i]; x.images[i] = x.images[j]; x.images[j] = tmp; }); }
        if (v === 'swap') A.pickMedia(game, t.it.id, { video: true, multiple: false }).then(function (ms) { if (ms.length) edit(t.it.id, function (x) { x.images[i] = ms[0].path; }); });
      });
    },
    xdate: function () {
      var t = xTweet(V.p.id); if (!t || !t.it) return;
      var it = t.it;
      A.ask('發文日期、時間', [
        { key: 'd', label: '日期', type: 'date', past: true, value: it.dateISO }, { key: 'h', label: '時間', type: 'time', value: it.timeHM }
      ]).then(function (v) { if (v) edit(it.id, function (x) { x.dateISO = v.d; x.timeHM = v.h; }); });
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
      A.menu('@' + c.by + '：' + c.text.slice(0, 30), [{ label: '回覆這則', value: 'reply' }, { label: '修改', value: 'edit' }, { label: '刪除', value: 'del', danger: true }]).then(function (v) {
        if (v === 'reply') askReply('x', '回覆 @' + c.by, c.by).then(function (r) {
          if (!r) return;
          r.replyTo = c.by;
          // 接在這則（和接著回它的那串）後面
          edit(it.id, function (x) { x.comments.splice(i + 1, 0, r); });
        });
        if (v === 'del') edit(it.id, function (x) { x.comments.splice(i, 1); });
        if (v === 'edit') A.ask('修改回覆', [
          { key: 'by', label: '帳號', value: c.by, list: A.accountsFor('x', game) },
          { key: 'text', label: '內容', type: 'textarea', value: c.text },
          { key: 'd', label: '回覆日期（選填）', type: 'date', past: true, value: c.dateISO, hint: '不填 = 跟貼文一樣' }, { key: 'h', label: '回覆時間（選填）', type: 'time', value: c.timeHM }
        ]).then(function (r) { if (r) edit(it.id, function (x) { x.comments[i] = cmtFrom(c, r); }); });
      });
    },
    xrepas: function () {
      pickAccount('用哪個帳號回覆？', A.accountsFor('x', game), ui.xRepAs || xD().me).then(function (v) { if (v) { ui.xRepAs = v; render(); } });
    },
    // KakaoTalk
    // 遊戲原本的聊天（劇情檔）：選項切換、點訊息修改
    kkcompose: function () { kkCompose(V.p.id); },
    // 輸入框左邊的 ＋ → 加照片
    kkplus: function () {
      var rid = V.p.id;
      ui.kkPre[rid] = Object.assign({}, ui.kkPre[rid] || {}, { kind: 'image' });
      kkCompose(rid);
    },
    kkpick: function (el, d) { ui.kkPick[d.k + ':' + d.i] = +d.j; render(); },
    kkseg: function (el, d) { kkSegMenu(d.k); },
    kkroom: function (el, d) { kkRoomMenu(V.p.id); },
    kkstory: function (el, d) { kkStoryMenu(d.k, d.p); },
    kkopen: function (el, d) { go('kakao-chat', { id: d.id, focus: true }); },
  };

  /* ---- 新增：每晚聊天、即時訊息；在中間插訊息、選項 ---- */
  function kkSenderOpts(room) {
    // 第三個 = 頭貼（新增訊息的表單用）
    var o = room && room.group ? room.members.map(function (m) { return [m.id, m.name, url(m.avatar || '')]; }) : [['them', (room && room.name) || '對方', url((room && room.avatar) || '')]];
    return o.concat([['me', '我（玩家）', url((K().me || {}).avatar || '')]]);
  }
  function mdOfISO(iso) { return iso ? iso.slice(5) : ''; }
  function pvISO() { var P = pv(); return P && P.date ? P.date : ''; }
  function defISO() { return pvISO() || String((D().game || {}).endDate || A.todayISO()); }
  function defHM() { var g = pvGame(), t = g && g.clock ? g.clock() : null; return t ? A.pad(t.getHours()) + ':' + A.pad(t.getMinutes()) : ''; }
  // 一則新訊息：玩家傳的 = 只有一個選項的 choices（強制傳送）
  function newStep(room, from, text) {
    if (from === 'me') return { choices: [{ text: text }] };
    return room && room.group ? { from: from, text: text } : { text: text };
  }
  function askMsg(room, title, defFrom) {
    var opts = kkSenderOpts(room);
    return A.ask(title, [
      { key: 'from', label: '誰傳的', type: 'chips', value: defFrom || opts[0][0], options: opts },
      { key: 't', label: '訊息（{name} = 玩家的名字）', type: 'textarea', value: '' },
      { key: 'mode', label: '換行的意思', type: 'chips', value: 'line', options: [['line', '一行一則'], ['one', '整段是一則（照樣換行）']] }
    ]).then(function (v) {
      if (!v || !v.t.trim()) return null;
      if (v.mode === 'one') return [newStep(room, v.from, v.t.replace(/\r/g, '').replace(/^\s*\n|\n\s*$/g, ''))];
      return v.t.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return newStep(room, v.from, l); });
    });
  }
  function askChoices(title) {
    return A.ask(title, [{ key: 't', label: '玩家可以選的話', type: 'textarea', value: '' },
      { key: 'mode', label: '換行的意思', type: 'chips', value: 'line', options: [['line', '一行一個選項'], ['one', '整段是一個選項（照樣換行）']] }]).then(function (v) {
      if (!v || !v.t.trim()) return null;
      if (v.mode === 'one') return { choices: [{ text: v.t.replace(/\r/g, '').replace(/^\s*\n|\n\s*$/g, '') }] };
      return { choices: v.t.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return { text: l }; }) };
    });
  }
  /* ---- 改遊戲原本的聊天（寫回劇情檔／data.js，照樣驗證、存成草稿） ---- */
  function segOf(k) { return (SS().kk.segs(game) || []).filter(function (s) { return s.key === k; })[0] || null; }
  function kkSave(k, fn, condFn) {
    return SS().kk.edit(game, k, fn, condFn).then(function (ok) {
      if (ok) { render(); A.toast('已存成草稿'); } else A.toast(SS().kk.error(), 4000);
      return ok;
    });
  }
  function kkEditText(title, val) {
    return A.ask(title, [{ key: 't', label: '文字（{name} = 玩家的名字）', type: 'textarea', value: val || '' }]).then(function (v) { return v ? v.t : null; });
  }
  function kkCond(c) { return SS().kk.condEdit(game, c); }
  function setIf(o, c) { if (c === undefined) delete o.if; else o.if = c; }
  // 即時訊息：分成「什麼時候傳」「玩家怎麼回應」兩組
  function liveCondOut(c) { if (!c || typeof c !== 'object' || Array.isArray(c)) return c; var o = A.clone(c); delete o.date; delete o.phase; return Object.keys(o).length ? o : undefined; }
  function liveSegMenu(k, seg) {
    var lv = liveRaw(seg), cf = lv.if && typeof lv.if === 'object' && !Array.isArray(lv.if) ? lv.if : {}, own = !!cf.date || !seg.md;
    var whenTx = (seg.md ? mdText(seg.md) : '沒有日期') + ' ' + (PH_TX[cf.phase || seg.phase] || '晚上') + (own ? '' : '（接在前一則後面）') + (lv.delay ? '，過 ' + (+(lv.delay / 1000).toFixed(1)) + ' 秒' : '');
    var c2 = liveCondOut(lv.if), ch = liveChoiceSet(seg);
    A.menu('即時訊息' + (seg.md ? '（' + mdText(seg.md) + '）' : ''), [
      { head: '什麼時候傳' },
      { label: '日期、時段：' + whenTx, value: 'when', hint: own ? '解鎖手機（在用手機）的時候傳來' : '前一則傳了才會傳；這裡改時段、過幾秒' },
      { label: '條件：' + (c2 ? SS().kk.condSummary(game, c2) : '不限'), value: 'cond' },
      { label: '不傳的情況：' + liveSkipText(seg), value: 'skip' },
      { head: '玩家怎麼回應' },
      { label: '回覆的選項' + (ch ? '（' + ch.options.length + ' 個）' : '：沒有（玩家可以自由打字）'), value: 'livech' },
      { label: lv.after ? '追問：' + liveFollowText(lv) : '玩家沒回的話，過幾天追問', value: lv.after ? 'followed' : 'follow', hint: lv.after ? '改天數' : '這則傳來之後，玩家過了幾天都沒回 → 再傳一則' },
      { head: '其他' },
      { label: '自動收回：' + (lv.unsend ? '傳來 ' + lv.unsend + ' 秒後收回' : '不收回'), value: 'unsend', hint: '過幾秒變成「已收回訊息」；條件可以用「看了某個東西幾次」→ 會收回的訊息，判斷玩家有沒有在收回前看到' },
      { label: '同一天再加一則', value: 'addlive' },
      { label: '刪除這一則', value: 'del', danger: true }
    ]).then(function (v) {
      if (v === 'when') A.ask('什麼時候傳', [
        own ? { key: 'd', label: '哪一天', type: 'date', value: seg.md ? kkISO(seg.md) : '' } : null,
        { key: 'ph', label: '時段', type: 'chips', value: cf.phase || 'night', options: [['morning', '早上'], ['afterschool', '放學'], ['night', '晚上']] },
        { key: 'w', label: '過幾秒傳（從解鎖手機或前一則算起）', type: 'number', value: +((lv.delay || 0) / 1000).toFixed(1) }
      ].filter(Boolean), '存起來').then(function (r) {
        if (!r) return;
        kkSave(k, function (o) {
          var c = o.if && typeof o.if === 'object' && !Array.isArray(o.if) ? o.if : {};
          if (own && r.d) c.date = mdOfISO(r.d);
          if (r.ph && r.ph !== 'night') c.phase = r.ph; else if (c.date || c.phase) c.phase = 'night';
          o.if = c; var ms = Math.round(Math.max(0, parseFloat(r.w) || 0) * 1000); if (ms) o.delay = ms; else delete o.delay;
        });
      });
      if (v === 'cond') kkCond(c2).then(function (c) {
        if (c === null) return;
        kkSave(k, function (o) {
          var old = o.if && typeof o.if === 'object' && !Array.isArray(o.if) ? o.if : {}, n = c && typeof c === 'object' && !Array.isArray(c) ? A.clone(c) : c ? { flag: c } : {};
          if (old.date) n.date = old.date; if (old.phase) n.phase = old.phase;
          if (Object.keys(n).length) o.if = n; else delete o.if;
        });
      });
      if (v === 'skip') liveSkip(seg);
      if (v === 'livech') liveChoices(seg);
      if (v === 'follow') liveFollow(seg);
      if (v === 'followed') A.ask('追問', [{ key: 'n', label: '前一則傳來之後，玩家幾天都沒回就傳（遊戲裡的天數）', type: 'number', value: lv.noReplyDays || 1 }]).then(function (r) {
        if (r && +r.n > 0) kkSave(k, function (o) { o.noReplyDays = +r.n; });
      });
      if (v === 'unsend') A.ask('自動收回', [{ key: 'n', label: '傳來後過幾秒收回（0 = 不收回）', type: 'number', value: lv.unsend || 0 }]).then(function (r) {
        if (!r) return; var n = Math.max(0, Math.round(parseFloat(r.n) || 0));
        if (n && !lv.id) { A.toast('這則即時訊息沒有代號，不能設定收回'); return; }
        kkSave(k, function (o) { if (n) o.unsend = n; else delete o.unsend; }).then(function (ok) { if (ok) A.toast(n ? '傳來 ' + n + ' 秒後收回（存成草稿）' : '不收回了（存成草稿）', 3000); });
      });
      if (v === 'addlive') kkAddLiveAfter(seg);
      if (v === 'del') A.confirmPop('刪除這則即時訊息？', '刪除', true).then(function (ok) { if (ok) kkSave(k, function () { return false; }); });
    });
  }
  function kkSegMenu(k) {
    var seg = segOf(k); if (!seg) return;
    if (seg.type === 'live') { liveSegMenu(k, seg); return; }
    var canCond = seg.type !== 'clue', canDel = seg.type === 'dc' || seg.type === 'live';
    A.menu(seg.label + (seg.md ? '（' + (+seg.md.slice(0, 2)) + '/' + (+seg.md.slice(3)) + '）' : ''), groups([['基本', [
      canDel && !(seg.type === 'live' && !(liveRaw(seg).if || {}).date && seg.md) ? { label: '改日期' + (seg.md ? '（' + (+seg.md.slice(0, 2)) + '/' + (+seg.md.slice(3)) + '）' : ''), value: 'date' } : null,
      seg.type !== 'live' ? { label: '在最後加訊息', value: 'addmsg' } : { label: '同一天再加一則', value: 'addlive' },
      seg.type === 'scene' ? { label: '到「劇情」頁看這段劇情', value: 'story' } : null,
      seg.type === 'dc' || seg.type === 'clue' ? (SS().kk.introOf(game, k)
        ? { label: '開頭劇情：' + SS().kk.sceneTitle(game, SS().kk.introOf(game, k)), value: 'intro' }
        : { label: '＋ 開頭劇情（訊息前先播幾句對話框）', value: 'intro' }) : null,
      seg.type === 'dc' || seg.type === 'clue' ? (SS().kk.introOf(game, k) ? { label: '拿掉開頭劇情', value: 'introdel' } : null) : null]], ['條件', [
      canCond ? { label: '條件：' + (seg.cond ? SS().kk.condSummary(game, seg.cond) : '不限'), value: 'cond', hint: seg.type === 'live' ? '日期、時段也在這裡改' : '日期以外的條件：好感度、旗標、覺醒線索、看過的劇情…' } : { label: '找到覺醒線索（' + SS().kk.clueName(game, seg.clue) + '）時出現', value: 'none' },
      seg.type === 'live' ? { label: '不傳的情況：' + liveSkipText(seg), value: 'skip' } : null,
      seg.type === 'live' ? { label: liveRaw(seg).after ? '追問：' + liveFollowText(liveRaw(seg)) : '玩家沒回的話，過幾天追問', value: liveRaw(seg).after ? 'followed' : 'follow', hint: liveRaw(seg).after ? '改天數' : '這則傳來之後，玩家過了幾天都沒在這個聊天室回話 → 再傳一則' } : null]], ['互動', [
      seg.type !== 'live' ? { label: '在最後加玩家選項', value: 'addch' } : { label: '玩家回覆的選項' + (liveChoiceSet(seg) ? '（' + liveChoiceSet(seg).options.length + ' 個）' : ''), value: 'livech' }]],
      ['其他', [canDel ? { label: '刪除這一段', value: 'del', danger: true } : null]]
    ])).then(function (v) {
      if (v === 'cond') kkCond(seg.cond).then(function (c) { if (c !== null) kkSave(k, null, function (o) { setIf(o, c); }); });
      if (v === 'story') SS().openFrom(game, seg);
      if (v === 'intro') SS().kk.intro(game, k).then(function (r) { if (r === 'new') A.toast('已新增開頭劇情：在這裡寫對話框（存成草稿）', 4000); else if (!r) A.toast(SS().kk.error(), 4000); });
      if (v === 'introdel') A.confirmPop('拿掉這段聊天的開頭劇情？（劇情本身會留著）', '拿掉', true).then(function (ok) { if (ok) SS().kk.introRemove(game, k).then(function (r) { render(); A.toast(r ? '已拿掉（存成草稿）' : SS().kk.error(), 4000); }); });
      if (v === 'date') A.ask('日期', [{ key: 'd', label: '哪一天', type: 'date', value: seg.md ? kkISO(seg.md) : '' }]).then(function (r) {
        if (!r || !r.d) return;
        kkSave(k, function (o) { if (seg.type === 'dc') o.date = mdOfISO(r.d); else { o.if = o.if && typeof o.if === 'object' && !Array.isArray(o.if) ? o.if : {}; o.if.date = mdOfISO(r.d); } });
      });
      if (v === 'addmsg') askMsg(kkRoom(seg.room), '在最後加訊息').then(function (st) { if (st) kkSave(k, function (o) { o.steps = (o.steps || []).concat(st); }); });
      if (v === 'addch') askChoices('在最後加玩家選項').then(function (st) { if (st) kkSave(k, function (o) { o.steps = (o.steps || []).concat([st]); }); });
      if (v === 'addlive') kkAddLiveAfter(seg);
      if (v === 'skip') liveSkip(seg);
      if (v === 'livech') liveChoices(seg);
      if (v === 'follow') liveFollow(seg);
      if (v === 'followed') A.ask('追問', [{ key: 'n', label: '前一則傳來之後，玩家幾天都沒回就傳（遊戲裡的天數）', type: 'number', value: liveRaw(seg).noReplyDays || 1 }]).then(function (r) {
        if (r && +r.n > 0) kkSave(k, function (o) { o.noReplyDays = +r.n; });
      });
      if (v === 'del') A.confirmPop('刪除這一段（' + seg.label + '）？', '刪除', true).then(function (ok) { if (ok) kkSave(k, function () { return false; }); });
    });
  }
  // 即時訊息：原始設定、不傳的情況、追問
  function liveRaw(seg) { return ((SS().state(game).data.site.kakao || {}).live || [])[seg.idx] || {}; }
  function liveAll() { return (SS().state(game).data.site.kakao || {}).live || []; }
  function liveName(lv) { var c = lv.if && lv.if.date, d = Array.isArray(c) ? c[0] : c; return (d ? mdText(String(d)) + ' ' : '') + '「' + String(lv.text || (lv.image ? '（照片）' : '')).slice(0, 14) + '」'; }
  function liveSkipText(seg) {
    var lv = liveRaw(seg), t = [];
    if (lv.unlessReplied) t.push('回過話');
    if (lv.unlessSent) { var o = liveAll().filter(function (x) { return x.id === lv.unlessSent; })[0]; t.push((o ? liveName(o) : '某則') + '傳過'); }
    if (lv.unless) t.push('有特定旗標');
    return t.length ? t.join('、') + '就不傳' : '沒有（照條件一定傳）';
  }
  // 即時訊息的回覆選項：存在 data.js 那個聊天室的 choices（id = live_即時訊息id；這則傳來時記的旗標成立才出現；選過就不再出現）
  function roomPath(roomId) {
    var K0 = (SS().dataSite(game) || {}).kakao || {}, out = null;
    ['friends', 'groups'].some(function (k) { var i = (K0[k] || []).map(function (r) { return String(r.id); }).indexOf(String(roomId)); if (i >= 0) { out = { path: ['kakao', k, i], room: K0[k][i] }; return true; } return false; });
    return out;
  }
  function liveChoiceSet(seg) {
    var lv = liveRaw(seg), rp = lv.id && roomPath(seg.room);
    return rp ? ((rp.room.choices || []).filter(function (c) { return c && c.id === 'live_' + lv.id; })[0] || null) : null;
  }
  function askChoiceReply(room, text, old) {
    var rOpts = kkReplyOpts(room), lines = [].concat(old || []);
    var from0 = lines[0] && typeof lines[0] === 'object' && lines[0].from ? lines[0].from : rOpts[0][0];
    return A.ask('玩家選「' + text + '」之後', [
      { key: 'from', label: '誰回', type: 'chips', value: from0, options: rOpts },
      { key: 't', label: '回覆（一行一則；空著 = 不回）', type: 'textarea', value: lines.map(function (l) { return typeof l === 'string' ? l : (l && l.text) || ''; }).join('\n') }
    ]).then(function (r) {
      if (!r) return null;
      return r.t.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return r.from === 'them' ? l : { from: r.from, text: l }; });
    });
  }
  function liveChoices(seg) {
    var lv = liveRaw(seg), rp = roomPath(seg.room), room = kkRoom(seg.room), set = liveChoiceSet(seg);
    if (!lv.id || !rp) { A.toast('找不到這則即時訊息的聊天室'); return; }
    var cpath = rp.path.concat('choices'), list = rp.room.choices || [], si = set ? list.indexOf(set) : -1;
    function save(opts, msg) {
      var e;
      if (!opts) e = { path: cpath.concat(si), remove: true };
      else if (si >= 0) e = { path: cpath.concat(si, 'options'), value: opts, pretty: true };
      else { var ns = { id: 'live_' + lv.id, if: { flag: lv.flag || lv.id + '_sent' }, options: opts }; e = rp.room.choices ? { path: cpath, push: ns } : { path: cpath, value: [ns], pretty: true }; }
      // 這則傳來時要記旗標，選項才知道什麼時候出現
      var pre = !lv.flag && opts ? kkSave(seg.key, function (o) { o.flag = lv.id + '_sent'; }) : Promise.resolve(true);
      pre.then(function (ok) { if (ok) memSet(game, [e], 'KakaoTalk ' + rp.room.name + '的回覆選項').then(function (ok2) { if (ok2) { render(); A.toast(msg, 3500); } }); });
    }
    if (!set) {
      askChoices('玩家怎麼回這則即時訊息').then(function (st) {
        if (!st) return;
        var opts = st.choices;
        (function one(j) {
          if (j >= opts.length) { save(opts, '已加上 ' + opts.length + ' 個回覆選項（存成草稿）'); return; }
          askChoiceReply(room, opts[j].text, null).then(function (rep) { if (rep && rep.length) opts[j].reply = rep; one(j + 1); });
        })(0);
      });
      return;
    }
    var opts = A.clone(set.options || []);
    A.menu('玩家回覆的選項', opts.map(function (o, j) { var r0 = [].concat(o.reply || [])[0]; return { label: o.text, value: String(j), hint: r0 ? '對方回：' + (typeof r0 === 'string' ? r0 : r0.text || '').slice(0, 20) : '選了之後沒有回覆' }; })
      .concat([{ label: '＋ 再加一個選項', value: 'add' }, { label: '刪除全部選項', value: 'delall', danger: true }])).then(function (v) {
      if (v == null) return;
      if (v === 'delall') { A.confirmPop('刪掉這則即時訊息的回覆選項？', '刪除', true).then(function (y) { if (y) save(null, '刪掉了（存成草稿）'); }); return; }
      if (v === 'add') { A.ask('再加一個選項', [{ key: 't', label: '玩家說的話', value: '' }]).then(function (r) { if (!r || !r.t.trim()) return; askChoiceReply(room, r.t.trim(), null).then(function (rep) { var o = { text: r.t.trim() }; if (rep && rep.length) o.reply = rep; opts.push(o); save(opts, '已加上（存成草稿）'); }); }); return; }
      var j = +v, o = opts[j];
      A.menu(o.text, [{ label: '改玩家說的話', value: 'text' }, { label: '改選了之後的回覆', value: 'rep' }, { label: '刪除這個選項', value: 'del', danger: true }]).then(function (w) {
        if (w === 'text') A.ask('玩家說的話', [{ key: 't', label: '', value: o.text }]).then(function (r) { if (r && r.t.trim()) { o.text = r.t.trim(); save(opts, '存成草稿了'); } });
        if (w === 'rep') askChoiceReply(room, o.text, o.reply).then(function (rep) { if (rep === null) return; if (rep.length) o.reply = rep; else delete o.reply; save(opts, '存成草稿了'); });
        if (w === 'del') { opts.splice(j, 1); save(opts.length ? opts : null, '刪掉了（存成草稿）'); }
      });
    });
  }
  function liveFollowText(lv) { var o = liveAll().filter(function (x) { return x.id === lv.after; })[0]; return (o ? liveName(o) : '前一則') + '傳來後 ' + (lv.noReplyDays || 1) + ' 天沒回'; }
  function liveSkip(seg) {
    var lv = liveRaw(seg), others = liveAll().filter(function (x) { return x.id && x.id !== lv.id && x.room === seg.room; });
    A.ask('這則即時訊息不傳的情況', [
      { key: 'r', type: 'check', label: '玩家在這個聊天室回過話就不傳', value: !!lv.unlessReplied },
      others.length ? { key: 's', type: 'select', label: '這則傳過就不傳（同一個聊天室的即時訊息）', value: lv.unlessSent || '', options: [['', '（不用）']].concat(others.map(function (x) { return [x.id, liveName(x)]; })) } : null
    ].filter(Boolean)).then(function (r) {
      if (!r) return;
      kkSave(seg.key, function (o) {
        if (r.r) o.unlessReplied = true; else delete o.unlessReplied;
        if (r.s) o.unlessSent = r.s; else if (others.length) delete o.unlessSent;
      }).then(function (ok) { if (ok) A.toast('不傳的情況：' + liveSkipText(seg) + '（存成草稿）', 3500); });
    });
  }
  function liveFollow(seg) {
    var lv = liveRaw(seg), room = kkRoom(seg.room);
    if (!lv.id) { A.toast('這則即時訊息沒有代號，不能追問'); return; }
    A.ask('玩家沒回的話追問', [
      { key: 'n', label: '這則傳來之後，玩家幾天都沒在這個聊天室回話就追問（遊戲裡的天數）', type: 'number', value: 1 },
      room && room.group ? { key: 'from', label: '誰傳的', type: 'chips', value: lv.from || room.members[0].id, options: room.members.map(function (m) { return [m.id, m.name, url(m.avatar || '')]; }) } : null,
      { key: 't', label: '追問的訊息（一行一則）', type: 'textarea', value: '', placeholder: '例如：？\n在忙嗎' }
    ].filter(Boolean), '加上去').then(function (r) {
      if (!r || !r.t.trim() || !(+r.n > 0)) return;
      var lines = r.t.split('\n').map(function (x) { return x.trim(); }).filter(Boolean), base = lv.id + '_f' + Date.now().toString(36).slice(-4);
      // 第一則追問：前一則傳來後 N 天沒回才傳；後面幾則接著第一則傳
      lines.reduce(function (pr, t, j) {
        return pr.then(function (ok) {
          if (!ok) return false;
          var v2 = { id: base + (j ? '_' + j : ''), when: lv.when || 'phone_unlocked', room: seg.room };
          if (j) { v2.when = base; v2.delay = 1500 * j; } else { v2.after = lv.id; v2.noReplyDays = +r.n; v2.flag = base; }
          if (r.from) v2.from = r.from; v2.text = t;
          return SS().kk.addLive(game, v2, seg.idx + j);
        });
      }, Promise.resolve(true)).then(function (ok) { render(); A.toast(ok ? '已加上追問（存成草稿）' : SS().kk.error(), 4000); });
    });
  }
  // 單則搬移（遊戲原本的聊天）：從原本那段拿掉 → 放到那天同一個聊天室的每晚聊天最後面（沒有就開一段新的）
  function mdText(md) { return (+md.slice(0, 2)) + '/' + (+md.slice(3)); }
  function kkMoveStep(seg, si) {
    var live = seg.type === 'live';
    A.ask('搬到其他天', [{ key: 'd', label: live ? '這則即時訊息改到哪一天' : '搬到哪一天（同一個聊天室）', type: 'date', value: seg.md ? kkISO(seg.md) : '' }], '搬過去').then(function (r) {
      if (!r || !r.d) return;
      var md = mdOfISO(r.d);
      if (live) {
        kkSave(seg.key, function (o) { o.if = o.if && typeof o.if === 'object' && !Array.isArray(o.if) ? o.if : {}; o.if.date = md; }).then(function (ok) { if (ok) A.toast('已搬到 ' + mdText(md) + '（存成草稿）'); });
        return;
      }
      if (seg.type === 'dc' && seg.md === md) { A.toast('已經在這天了'); return; }
      var step = A.clone(seg.steps[si]);
      if (!step) return;
      // 1. 從原本那段拿掉（每晚聊天拿到沒東西 = 整段刪掉）
      kkSave(seg.key, function (o) {
        o.steps.splice(si, 1);
        if (seg.type === 'dc' && !o.steps.length && !(o.before || []).length) return false;
      }).then(function (ok) {
        if (!ok) return;
        // 2. 放到新的那天（拿掉之後段落的編號會變，重新找一次）
        var t = (SS().kk.segs(game) || []).filter(function (x) { return x.type === 'dc' && x.room === seg.room && x.md === md; })[0];
        var put = t ? SS().kk.edit(game, t.key, function (o) { o.steps = (o.steps || []).concat([step]); })
          : SS().kk.addDayChat(game, { date: md, room: seg.room, steps: [step] });
        return put.then(function (ok2) {
          render();
          A.toast(ok2 ? '已搬到 ' + mdText(md) + ' 的每晚聊天' + (t ? '最後面' : '（新的一段）') + '（存成草稿）' : '原本那則已拿掉，但放到新的那天失敗：' + SS().kk.error() + '（可以按「復原」）', 5000);
        });
      });
    });
  }
  function kkAddLiveAfter(seg) {
    var room = kkRoom(seg.room), lv = (SS().state(game).data.site.kakao.live || [])[seg.idx] || {};
    A.ask('同一天再加一則', [
      room && room.group ? { key: 'from', label: '誰傳的', type: 'chips', value: lv.from || room.members[0].id, options: room.members.map(function (m) { return [m.id, m.name, url(m.avatar || '')]; }) } : null,
      { key: 'k', label: '種類', type: 'chips', value: 'text', options: [['text', '文字'], ['image', '照片／影片']] },
      { key: 't', label: '訊息（選照片／影片的話不用寫）', type: 'textarea', value: '' }
    ].filter(Boolean)).then(function (r) {
      if (!r || (r.k !== 'image' && !r.t.trim())) return;
      (r.k === 'image' ? kkPick(false) : Promise.resolve(null)).then(function (ps) {
        if (r.k === 'image' && !(ps && ps.length)) return;
        var v2 = { id: (lv.id || seg.room) + '_' + Date.now().toString(36).slice(-4), when: lv.when || 'phone_unlocked' };
        if (lv.if) v2.if = A.clone(lv.if);
        v2.room = seg.room; if (r.from) v2.from = r.from; v2.delay = 1500;
        if (ps) Object.assign(v2, kkMedia(ps[0])); else v2.text = r.t.trim();
        SS().kk.addLive(game, v2, seg.idx).then(function (ok) { if (ok) { render(); A.toast('已存成草稿'); } else A.toast(SS().kk.error(), 4000); });
      });
    });
  }
  // "下午 9:30" ↔ "21:30"
  function hmOfZh(t) {
    var m = /(上午|下午|오전|오후)?\s*(\d{1,2}):(\d{2})/.exec(t || ''); if (!m) return '';
    var h = +m[2] % 12 + (/下午|오후/.test(m[1] || '') ? 12 : 0); if (!m[1]) h = +m[2];
    return A.pad(h) + ':' + m[3];
  }
  // 點遊戲原本的聊天訊息：編輯文字、編輯時間、編輯條件、編輯選項、刪除訊息
  function kkStoryMenu(k, p) {
    var seg = segOf(k); if (!seg) return;
    var room = kkRoom(seg.room), parts = String(p).split('.'), live = seg.type === 'live';
    var isBefore = parts[0] === 'b', isChoice = parts.length === 3, isReply = parts.length === 5;
    // 找到那一則（o = 每晚聊天那一筆／線索的 chat／劇情的 phone）
    function target(o) {
      if (live) return { obj: o };
      if (isBefore) return { list: o.before, i: +parts[1], obj: o.before[+parts[1]] };
      var st = o.steps[+parts[0]];
      if (parts.length === 1) return { list: o.steps, i: +parts[0], obj: st };
      var ch = st.choices[+parts[2]];
      if (isChoice) return { list: st.choices, i: +parts[2], obj: ch };
      var rs = [].concat(ch.reply || []); ch.reply = rs;
      if (typeof rs[+parts[4]] === 'string') rs[+parts[4]] = { text: rs[+parts[4]] };   // 要改時間、傳送者時換成物件
      return { list: rs, i: +parts[4], obj: rs[+parts[4]] };
    }
    var probe = live ? { obj: seg.steps[0] } : target({ before: A.clone(seg.before), steps: A.clone(seg.steps) }), obj = probe.obj || {};
    var them = !isChoice && obj.from !== 'me', image = (obj.image || obj.video) && !obj.text;
    // 這則對應的那組玩家選項：選項、回覆 = 自己那組；一般訊息 = 下一步是選項的話就是那組
    var chIdx = live || isBefore ? null : (isChoice || isReply) ? +parts[0] : ((seg.steps[+parts[0] + 1] || {}).choices ? +parts[0] + 1 : null);
    A.menu(String(obj.text || (image ? (obj.video ? '影片' : '照片') : '')).slice(0, 30), groups([['基本', [
      { label: image ? '換照片／影片' : '編輯文字', value: 'text' },
      { label: '編輯時間' + (obj.time ? '（' + obj.time + '）' : ''), value: 'time' },
      live || (!isBefore && parts.length === 1) ? { label: '搬到其他天', value: 'move', hint: live ? '即時訊息：直接改這則的日期' : '搬到那天同一個聊天室的每晚聊天（那天沒有就開一段新的）' } : null]],
      ['條件', [{ label: '條件：' + ((live || isBefore ? seg.cond : obj.if) ? SS().kk.condSummary(game, (live || isBefore ? seg.cond : obj.if)) : '不限'), value: 'cond' }]],
      ['互動', [live ? null : { label: '編輯選項' + (chIdx != null ? '（' + seg.steps[chIdx].choices.length + ' 個）' : ''), value: 'choices' }]],
      ['其他', [obj.image && !obj.text && !isChoice && window.SORT_LIB ? { label: '照片移到草稿庫', value: 'lib', hint: '這則照片訊息會拿掉，照片放進草稿庫' } : null,
      { label: '刪除訊息', value: 'del', danger: true }]]
    ])).then(function (v) {
      if (v === 'move') { kkMoveStep(seg, live ? null : +parts[0]); return; }
      if (v === 'lib') {
        var img = obj.image;
        SS().kk.edit(game, k, function (o) {
          if (live) return false;
          var x = target(o);
          x.list.splice(x.i, 1);
          if (isReply && !x.list.length) delete o.steps[+parts[0]].choices[+parts[2]].reply;
        }).then(function (ok) {
          if (!ok) { A.toast(SS().kk.error(), 4000); return; }
          window.SORT_LIB.addEntries(game, [{ path: img, dateISO: seg.md ? kkISO(seg.md) : '' }]);
          A.changed('item'); render(); A.toast('照片移到草稿庫了（這則訊息拿掉了，存成草稿）', 3500);
        });
        return;
      }
      if (v === 'text') {
        if (image) { kkPick(false).then(function (ps) { if (ps.length) kkSave(k, function (o) { var ob = target(o).obj; delete ob.image; delete ob.video; Object.assign(ob, kkMedia(ps[0])); }); }); return; }
        var opts = isReply ? kkReplyOpts(room) : room && room.group && them ? room.members.map(function (m) { return [m.id, m.name, url(m.avatar || '')]; }) : null;
        var from0 = obj.from || (isReply && !(room && room.group) ? 'them' : opts && opts[0][0]);
        A.ask('編輯文字', [opts ? { key: 'from', label: '誰傳的', type: 'chips', value: from0, options: opts } : null,
          { key: 't', label: '文字（{name} = 玩家的名字）', type: 'textarea', value: obj.text || '' }].filter(Boolean)).then(function (r) {
          if (!r || !r.t.trim()) return;
          kkSave(k, function (o) { var x = target(o).obj; x.text = r.t; if (r.from === 'them') delete x.from; else if (r.from) x.from = r.from; });
        });
      }
      if (v === 'time') A.ask('編輯時間', [{ key: 'h', label: '時間（不填 = 遊戲裡傳來的那一刻）', type: 'time', value: hmOfZh(obj.time) }]).then(function (r) {
        if (!r) return;
        kkSave(k, function (o) { var x = target(o).obj; if (r.h) x.time = A.zhTime(r.h); else delete x.time; });
      });
      if (v === 'cond') {
        if (live || isBefore) kkCond(seg.cond).then(function (c) { if (c !== null) kkSave(k, null, function (o) { setIf(o, c); }); });
        else kkCond(obj.if).then(function (c) { if (c !== null) kkSave(k, function (o) { setIf(target(o).obj, c); }); });
      }
      if (v === 'choices') kkChoicesMenu(k, chIdx, +parts[0]);
      if (v === 'del') A.confirmPop('刪除這則訊息？', '刪除', true).then(function (ok) {
        if (!ok) return;
        kkSave(k, function (o) {
          if (live) return false;
          var x = target(o);
          if (isChoice && x.list.length < 2) { o.steps.splice(+parts[0], 1); return; }
          x.list.splice(x.i, 1);
          if (isReply && !x.list.length) delete o.steps[+parts[0]].choices[+parts[2]].reply;
        });
      });
    });
  }
  // 選項回覆的傳送者：一對一 = 對方／玩家；群組 = 每位成員／玩家
  function kkReplyOpts(room) {
    var o = room && room.group ? room.members.map(function (m) { return [m.id, m.name, url(m.avatar || '')]; }) : [['them', (room && room.name) || '對方', url((room && room.avatar) || '')]];
    return o.concat([['me', '我（玩家）', url((K().me || {}).avatar || '')]]);
  }
  // 編輯玩家選項：si = 那組選項在第幾步（null = 還沒有：在 after 這一步下面新增一組）
  function kkChoicesMenu(k, si, after) {
    var seg = segOf(k); if (!seg) return;
    if (si == null) {
      askChoices('在這則下面加玩家選項').then(function (st) { if (st) kkSave(k, function (o) { o.steps.splice(after + 1, 0, st); }); });
      return;
    }
    var room = kkRoom(seg.room), cs = seg.steps[si].choices;
    A.menu('玩家選項', cs.map(function (c, j) { return { label: '「' + fillName(c.text) + '」' + (c.reply ? '（回覆 ' + [].concat(c.reply).length + ' 則）' : ''), value: 'c' + j }; })
      .concat([{ label: '再加一個選項', value: 'add' }, { label: '刪除這組選項', value: 'delall', danger: true }])).then(function (v) {
      if (!v) return;
      if (v === 'add') { kkEditText('新的選項', '').then(function (t) { if (t && t.trim()) kkSave(k, function (o) { o.steps[si].choices.push({ text: t.trim() }); }); }); return; }
      if (v === 'delall') { A.confirmPop('刪除這組玩家選項？', '刪除', true).then(function (ok) { if (ok) kkSave(k, function (o) { o.steps.splice(si, 1); }); }); return; }
      var j = +v.slice(1), c = cs[j];
      A.menu('「' + fillName(c.text) + '」', groups([
        ['基本', [{ label: '改文字', value: 'text' }]],
        ['條件', [{ label: '條件：' + (c.if ? SS().kk.condSummary(game, c.if) : '不限'), value: 'cond' }]],
        ['互動', [{ label: '加回覆（對方或玩家自己）', value: 'rep' },
          { label: '選了之後的效果：' + SS().kk.fxSummary(game, c.effects), value: 'fx' },
          { label: c.flag ? '不用記住玩家選了這個' : '記住玩家選了這個（之後可以當條件）', value: 'remember' }]],
        ['其他', [{ label: '刪除這個選項', value: 'del', danger: true }]]
      ])).then(function (w) {
        if (w === 'text') kkEditText('選項的文字', c.text).then(function (t) { if (t && t.trim()) kkSave(k, function (o) { o.steps[si].choices[j].text = t.trim(); }); });
        if (w === 'cond') kkCond(c.if).then(function (cc) { if (cc !== null) kkSave(k, function (o) { setIf(o.steps[si].choices[j], cc); }); });
        if (w === 'fx') SS().kk.fxEdit(game, c.effects).then(function (e) { if (e !== null) kkSave(k, function (o) { var cc2 = o.steps[si].choices[j]; if (e === undefined) delete cc2.effects; else cc2.effects = e; }); });
        if (w === 'remember') kkSave(k, function (o) { var cc3 = o.steps[si].choices[j]; if (cc3.flag) delete cc3.flag; else cc3.flag = 'pick_' + String(k).replace(/\W+/g, '_').slice(-12) + '_' + Date.now().toString(36).slice(-4); });
        if (w === 'del') kkSave(k, function (o) { if (o.steps[si].choices.length < 2) o.steps.splice(si, 1); else o.steps[si].choices.splice(j, 1); });
        if (w === 'rep') {
          // 誰傳：對方（群組 = 選哪位成員）或玩家自己（選了之後玩家再多說幾句）
          var rOpts = kkReplyOpts(room);
          A.ask('選了之後的回覆', [{ key: 'from', label: '誰傳的', type: 'chips', value: rOpts[0][0], options: rOpts },
            { key: 't', label: '回覆（一行一則）', type: 'textarea', value: '' }]).then(function (r) {
            if (!r || !r.t.trim()) return;
            var add = r.t.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return r.from === 'them' ? l : { from: r.from, text: l }; });
            kkSave(k, function (o) { var cc = o.steps[si].choices[j]; cc.reply = [].concat(cc.reply || []).concat(add); });
          });
        }
      });
    });
  }

  /* ---- 點輸入框：選誰傳、種類、時間、加到哪裡，再打內容 ---- */
  var KINDS = [['text', '文字'], ['image', '照片／影片'], ['voice', '語音']];
  // KakaoTalk 選照片或影片：草稿庫有照片先問；沒有（或不用）→ 從手機選（照片、影片都可以）
  function kkPick(multiple) {
    function phone() { return A.pickMedia(game, 'story', { video: true, multiple: !!multiple }).then(function (ms) { return (ms || []).map(function (m) { return m.path; }); }); }
    if (window.SORT_LIB && window.SORT_LIB.hasPhotos(game, true)) return window.SORT_LIB.choose(game, multiple, true).then(function (r) { if (Array.isArray(r)) return r; if (r === null) return []; return phone(); });
    return phone();
  }
  function kkMedia(p) { return isVid(p) ? { video: p } : { image: p }; }
  function kkLastBlock(roomId) { var bs = kkBlocks(kkRoom(roomId)); return bs[bs.length - 1] || null; }
  function blockLabel(b) {
    if (!b) return '';
    var d = b.seg.md ? (+b.seg.md.slice(0, 2)) + '/' + (+b.seg.md.slice(3)) : '';
    return b.seg.label + (d ? ' ' + d : '');
  }
  // opt：{ images: [路徑]（草稿庫的照片，不用再選）, onDone: 存好後 }
  // 成員的手機：聊天記錄直接寫在他的聊天室裡（phones[成員].kakao 的 messages）
  function kkRoomPath(roomId) {
    var K0 = K(), out = null;
    ['friends', 'groups'].some(function (k) { var i = (K0[k] || []).map(function (r) { return String(r.id); }).indexOf(String(roomId)); if (i >= 0) { out = ['kakao', k, i]; return true; } return false; });
    return out;
  }
  function kkMemCompose(roomId) {
    var room = kkRoom(roomId), path = kkRoomPath(roomId); if (!room || !path) return;
    A.ask('新增訊息（' + whoName(who) + ' 的手機・' + room.name + '）', [
      { key: 'from', label: '誰傳的', type: 'chips', value: 'them', options: kkSenderOpts(room).map(function (o) { return [o[0] === 'me' ? 'me' : o[0], o[0] === 'me' ? whoName(who) + '（手機主人）' : o[1]]; }) },
      { key: 't', label: '內容（一行一則）', type: 'textarea', value: '' },
      { key: 'h', label: '時間（選填）', type: 'time', value: '' },
      { key: 'd', label: '日期（選填：訊息上面會出現那天的日期）', type: 'date', value: '' },
      { key: 'img', label: '改成傳照片／影片（按新增後再選）', type: 'check', value: false }
    ], '新增').then(function (r) {
      if (!r) return;
      var tm = r.h ? A.zhTime(r.h) : undefined, from = r.from === 'me' ? 'me' : (room.group ? r.from : 'them');
      function put(list) {
        if (!list.length) { A.toast('請寫內容'); return; }
        var add = (r.d ? [{ date: A.zhDate(r.d) }] : []).concat(list.map(function (x) { return Object.assign({ from: from }, x, tm ? { time: tm } : {}); }));
        memSet(game, [{ path: path.concat('messages'), value: (room.messages || []).concat(add), pretty: true }], 'KakaoTalk ' + whoName(who) + ' 的手機・' + room.name).then(function (ok) { if (ok) { engCache = null; render(); setTimeout(function () { kkMemCompose(roomId); }, 80); } });
      }
      if (r.img) A.pickMedia(game, 'kakao', { multiple: true }).then(function (ms) { if (ms && ms.length) put(ms.map(function (m) { return kkMedia(m.path); })); });
      else put(String(r.t || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return { text: l }; }));
    });
  }
  function kkMemRoomNew() {
    var cast = D().cast || [];
    A.ask('新增聊天室（' + whoName(who) + ' 的手機）', [{ key: 'n', label: '對方的名字', value: '' }, { key: 'c', label: '對方是成員的話（頭貼用成員的）', type: 'select', value: '', options: [['', '（不是成員）']].concat(cast.filter(function (c) { return c.id !== who; }).map(function (c) { return [c.id, c.short || c.name || c.id]; })) }], '新增').then(function (v) {
      var n = v && String(v.n || '').trim(); if (!n) return;
      var r = { id: 'p' + who + '_' + Date.now().toString(36), name: n, messages: [] }; if (v.c) r.cast = v.c;
      var L = K().friends || [];
      memSet(game, [L.length || ((D().phones || {})[who] || {}).kakao ? { path: ['kakao', 'friends'], value: L.concat([r]), pretty: true } : { path: ['kakao'], value: { friends: [r] }, pretty: true }], 'KakaoTalk ' + whoName(who) + ' 的手機：新增聊天室').then(function (ok) { if (ok) { A.toast('聊天室建好了'); render(); } });
    });
  }
  function kkCompose(roomId, opt) {
    opt = opt || {};
    if (who) { kkMemCompose(roomId); return; }
    var room = kkRoom(roomId), last = kkLastBlock(roomId), story = kkStoryReady();
    var targets = (last ? [['last', '接在最後一段（' + blockLabel(last) + '）']] : [])
      .concat(story ? [['newdc', '新的一段每晚聊天'], ['newlive', '新的一段即時訊息']] : []);
    if (!targets.length) { A.toast('劇情檔還在載入，等一下再試'); return; }
    var pre = ui.kkPre[roomId] || {}, preset = opt.images && opt.images.length ? opt.images : null;
    A.ask(preset ? '草稿庫的 ' + preset.length + ' 個照片／影片 → ' + room.name : '新增訊息（存好會再打開，按取消就停）', [
      { key: 'from', label: '誰傳的', type: 'chips', value: pre.from || kkSenderOpts(room)[0][0], options: kkSenderOpts(room) },
      preset ? null : { key: 'kind', label: '種類', type: 'chips', value: pre.kind || 'text', options: KINDS },
      preset ? null : { key: 't', label: '內容（照片／影片：按新增後再選；語音：這裡寫的是「轉成文字」的內容，可以空著）', type: 'textarea', value: '' },
      preset ? null : { key: 'mode', label: '文字換行的意思', type: 'chips', value: pre.mode || 'line', options: [['line', '一行一則'], ['one', '整段是一則（照樣換行）']] },
      { key: 'h', label: '時間（選填）', type: 'time', value: pre.h || '' },
      { key: 'to', label: '加到', type: 'select', value: targets.some(function (t) { return t[0] === pre.to; }) ? pre.to : targets[0][0], options: targets },
      { key: 'd', label: '日期（開新的一段才要）', type: 'date', value: defISO() }
    ].filter(Boolean), preset ? '放進去' : '新增').then(function (r) {
      if (!r) return;
      if (preset) { r.kind = 'image'; r.t = ''; }
      // 下一次：接在剛剛那段的最後（開新的一段之後也是）
      ui.kkPre[roomId] = { to: 'last', from: r.from, kind: r.kind, h: r.h, mode: r.mode };
      // 文字訊息：存好後表單再打開，可以接著打下一則（按取消就停）
      function again() { if (preset) { if (opt.onDone) opt.onDone(); return; } if (r.kind === 'text') setTimeout(function () { if (V.page === 'kakao-chat' && V.p.id === roomId) kkCompose(roomId); }, 80); }
      var blk = r.to === 'last' ? last : null;
      var lines = r.mode === 'one' ? [r.t.replace(/\r/g, '').replace(/^\s*\n|\n\s*$/g, '')].filter(function (l) { return l.trim(); }) : r.t.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      if (r.kind === 'text' && !lines.length) { A.toast('請寫內容'); return; }
      if (r.kind === 'voice' && r.from === 'me') { A.toast('語音訊息是對方傳來的', 3000); return; }
      var tm = r.h ? A.zhTime(r.h) : null;
      function steps(imgs) {
        var src = imgs && r.kind === 'voice' ? [Object.assign({ voice: imgs[0] }, r.t.trim() ? { voiceText: r.t.trim() } : {})] : imgs ? imgs.map(kkMedia) : lines.map(function (l) { return { text: l }; });
        return src.map(function (x) {
          var s0 = r.from === 'me' ? { choices: [Object.assign({ text: x.text || (x.video ? '影片' : '照片') }, x.image ? { image: x.image } : {}, x.video ? { video: x.video } : {})] } : Object.assign(room && room.group ? { from: r.from } : {}, x);
          if (tm) { if (s0.choices) s0.choices[0].time = tm; else s0.time = tm; }
          return s0;
        });
      }
      function run(imgs) {
        var st = steps(imgs);
        if (r.to === 'newdc') {
          SS().kk.addDayChat(game, { date: mdOfISO(r.d), room: roomId, steps: st }).then(done);
        } else if (r.to === 'newlive' || blk.seg.type === 'live') {
          if (r.from === 'me') { A.toast('即時訊息是對方傳來的；玩家傳的話請加到每晚聊天', 4000); return; }
          var lv = blk && blk.seg.type === 'live' ? (SS().state(game).data.site.kakao.live || [])[blk.seg.idx] : null;
          var cond = lv && lv.if ? A.clone(lv.if) : { date: mdOfISO(r.d), phase: 'night' }, after = lv ? blk.seg.idx : null;
          st.reduce(function (pr, s0, n) {
            return pr.then(function (ok) {
              if (ok === false) return false;
              var v2 = { id: roomId + '_' + (cond.date || '').replace('-', '') + '_' + Date.now().toString(36).slice(-4) + n, when: (lv && lv.when) || 'phone_unlocked', if: cond, room: roomId };
              if (s0.from) v2.from = s0.from;
              if (s0.text) v2.text = s0.text; if (s0.image) v2.image = s0.image; if (s0.video) v2.video = s0.video; if (s0.voice) v2.voice = s0.voice; if (s0.voiceText) v2.voiceText = s0.voiceText; if (s0.time) v2.time = s0.time;
              if (n || lv) v2.delay = 1500;
              var p2 = SS().kk.addLive(game, v2, after); if (after != null) after++;
              return p2;
            });
          }, Promise.resolve(true)).then(done);
        } else kkSave(blk.seg.key, function (o) { o.steps = (o.steps || []).concat(st); }).then(function (ok) { if (ok) { ui.kkBottom = true; render(); again(); } });
      }
      function done(ok) { if (ok) { ui.kkBottom = true; render(); A.toast('已存成草稿'); again(); } else A.toast(SS().kk.error(), 4000); }
      if (preset) run(preset);
      else if (r.kind === 'image') kkPick(true).then(function (ps) { if (ps.length) run(ps); });
      else if (r.kind === 'voice') pkPickMedia('kakao', { audio: true }).then(function (p) { if (p) run([p]); });
      else run(null);
    });
  }
  function askReply(app, title, to) {
    return A.ask(title, [
      { key: 'by', label: '誰回的（帳號）', value: '', list: A.accountsFor(app, game) },
      { key: 'text', label: '內容', type: 'textarea', value: app === 'ig' ? '@' + to + ' ' : '' },
      { key: 'd', label: '日期（選填）', type: 'date', past: true, value: '', hint: '不填 = 跟留言一樣' }, { key: 'h', label: '時間（選填）', type: 'time', value: '' }
    ], '回覆').then(function (q) {
      if (!q || !q.by.trim() || !q.text.trim()) { if (q) A.toast('要寫帳號和內容'); return null; }
      return cmtFrom({}, q);
    });
  }
  function cmtFrom(c, r) {
    var n = { by: r.by.trim(), text: r.text };
    if (r.d) { n.dateISO = r.d; if (r.h) n.timeHM = r.h; }
    if (c.raw) n.raw = c.raw;
    if (c.replies) n.replies = c.replies;   // 留言下面的回覆、回覆的對象留著
    if (c.replyTo) n.replyTo = c.replyTo;
    return n;
  }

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
    engCache = null;
    var phi = it.app === 'photos' && ENG.photos ? (engData().photos.photos || []).findIndex(function (p) { return p._sort && p._sort.id === id; }) : -1;
    var phctx = it.status === 'private' || it.status === 'draft' ? 'hidden' : it.status === 'trash' ? 'deleted' : 'all';
    var page = { ig: ['ig-post', { k: 's:' + id }], x: ['x-tweet', { id: 's:' + id }], photos: ['eng', { hash: '#/photos/view/' + phctx + '/' + phi }],
      notes: ['eng', { hash: '#/notes/n/sort_' + id }], kakao: ['kakao-chat', { id: it.room }] }[it.app];
    hist = [{ page: 'home', p: {} }];
    var list = { ig: ['ig-profile', { acc: it.account }], x: ['x-home', {}], photos: ['eng', { hash: '#/photos' }], notes: ['eng', { hash: '#/notes' }], kakao: ['kakao-list', {}] }[it.app];
    hist.push({ page: list[0], p: list[1] });
    V = { page: page[0], p: page[1] };
    render(true);
  }

  document.getElementById('btn-pv').addEventListener('click', function () { if (S.mode === 'sim') pvPick(); });
  // 前一天／後一天：時段、輪數、覺醒的設定不變
  function pvShift(n) {
    var P = pv(); if (!P || !P.date) return;
    var p = P.date.split('-'), d = new Date(+p[0], p[1] - 1, +p[2] + n);
    P.date = A.isoOf(d); A.LS.set(PV_KEY(), P); render();
  }
  document.getElementById('btn-pv-prev').addEventListener('click', function () { pvShift(-1); });
  document.getElementById('btn-pv-next').addEventListener('click', function () { pvShift(1); });
  A.onChange(function (what) {
    pvButton();
    if (S.mode !== 'sim') return;
    if (what === 'game' && S.game !== game) { render(true); return; }
    render(what === 'mode' || what === 'init');
  });
  // 從月曆過來：用那天預覽，切到手機
  function setPreviewDate(iso) {
    if (!iso || !D().game) return;
    var P = pv() || { phase: 'night', loop: 1, awake: [], other: true };
    P.date = iso; A.LS.set(PV_KEY(), P);
  }
  function toSim() { var b = document.querySelector('[data-mode=sim]'); if (S.mode !== 'sim' && b) b.click(); }
  // 上方的 HOME 鍵：切到手機、回到主畫面（桌布）
  document.getElementById('btn-home').addEventListener('click', function () { toSim(); home(); });
  window.SORT_SIM = { home: function () { toSim(); home(); }, show: show, openApp: function (id) { toSim(); hist = []; V = { page: 'home', p: {} }; HANDLERS.open(null, { app: id }); }, render: render, reset: function () { frameGame = null; hist = []; V = { page: 'home', p: {} }; },
    previewDay: function (iso) { setPreviewDate(iso); hist = []; V = { page: 'home', p: {} }; toSim(); render(true); },
    openChat: function (room, iso) { setPreviewDate(iso); hist = [{ page: 'home', p: {} }, { page: 'kakao-list', p: {} }]; V = { page: 'kakao-chat', p: { id: room } }; ui.kkBottom = true; toSim(); render(true); },
    openItem: function (id, iso) { setPreviewDate(iso); toSim(); show(id); },
    goItem: function (id) { toSim(); show(id); },
    defISO: function () { return defISO(); }, defHM: function () { return defHM(); },
    kkRooms: function () { return kkRooms(); }, callScript: function (id) { kkCallScript(id); }, incoming: function (id) { kkIncomingMenu(id); },
    storyAdd: function (h, paths, onSaved) { igStoryAdd(h, paths, onSaved); },
    composeImages: function (room, paths, onDone) { var h0 = [{ page: 'home', p: {} }, { page: 'kakao-list', p: {} }]; toSim(); hist = h0; V = { page: 'kakao-chat', p: { id: room } }; ui.kkBottom = true; render(true); setTimeout(function () { kkCompose(room, { images: paths, onDone: onDone }); }, 120); },
    // 條件「看了幾次、停多久」可以選的東西（名字跟遊戲 js/app.js 的 touch 一樣）：照片、IG 貼文、X 貼文
    viewTargets: function () {
      var bn = function (p) { return String(p || '').split('/').pop().replace(/\.\w+$/, ''); }, sh = function (t) { t = String(t || '').replace(/\s+/g, ' '); return t.length > 18 ? t.slice(0, 18) + '…' : t; };
      var ph = [], ig = [], xs = [], DD = D();
      items('photos').forEach(function (it) { (it.images || []).forEach(function (src, j) { ph.push(['photo_' + bn(src), (it.date || '') + ' ' + (sh(it.text) || '照片') + ((it.images || []).length > 1 ? '（第 ' + (j + 1) + ' 張）' : '')]); }); });
      (((DD.photos || {}).photos) || []).forEach(function (p, i) { if (p && p.image) ph.push(['photo_' + (p.id || bn(p.image)), (p.date || '') + ' ' + (sh(p.caption) || '照片 ' + (i + 1))]); });
      items('ig').forEach(function (it) { var im = (it.images || [])[0]; if (im) ig.push(['igpost_' + bn(im), '@' + (it.account || '') + ' ' + (sh(it.text) || it.date || '貼文')]); });
      items('x').forEach(function (it) { xs.push(['xpost_sort_' + it.id, '@' + (it.account || '') + ' ' + (sh(it.text) || '貼文')]); });
      (((DD.x || {}).tweets) || []).forEach(function (t) { if (t && t.id) xs.push(['xpost_' + t.id, '@' + (t.by || '') + ' ' + sh(t.text)]); });
      var kk = [], KL = ((DD.kakao || {}).live || []);
      try { var sd = SS().state(game).data; KL = ((sd && sd.site && sd.site.kakao) || {}).live || KL; } catch (e) {}
      KL.forEach(function (lv) { if (lv && lv.unsend && lv.id) kk.push(['kkmsg_' + lv.id, (sh(lv.text) || (lv.image ? '（照片）' : '訊息')) + '（' + lv.unsend + ' 秒後收回）']); });
      var vo = [], vseen = {};
      try { kkRooms().forEach(function (f) { kkMessages(f).forEach(function (m) { if (m && m.voice && !vseen[m.voice]) { vseen[m.voice] = 1; vo.push(['voice_' + bn(m.voice), f.name + '：' + (sh(m.voiceText) || '語音訊息')]); } }); }); } catch (e) {}
      var sp = ph.map(function (x) { return ['sendphoto_' + x[0].slice(6), x[1]]; });
      return [['相簿的照片', ph], ['傳給成員的照片（傳了幾次）', sp], ['IG 貼文', ig], ['X 貼文', xs], ['會收回的 KakaoTalk 訊息（收回前看到）', kk], ['KakaoTalk 語音訊息（聽了幾次）', vo]].filter(function (g) { return g[1].length; });
    },
    photoSelect: function () { toSim(); ptSel = null; go('eng', { hash: '#/photos/album/unsorted' }); } };
})();
