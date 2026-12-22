/* =========================================================
 * 說明書：自己的大綱、筆記（三覺醒大綱、劇情大綱、好感度・關係值條件…）
 *   只存在 SORT：放在遊戲 repo 的 sort-drafts 分支（notes/遊戲.json），不是遊戲網站用的分支，送出也不會帶進遊戲
 *   每台裝置先存在這台，改完幾秒自動同步；兩台都改過同一頁 → 用比較新的，舊的放進「以前的版本」不會不見
 * ========================================================= */
(function () {
  'use strict';
  var A = window.SORT, S = A.S, esc = A.esc, LS = A.LS;
  var BRANCH = 'sort-drafts';
  var wrap = document.getElementById('notes-wrap');
  var cur = { page: null, refs: null, refsFor: null, busy: false };
  var STAGES = ['異常察覺', '記憶浮現', '認知與接受'];

  /* ---------------- 資料 ---------------- */
  function now() { return Date.now(); }
  function key(game) { return 'notes_' + game; }
  function base(game) { return S.g[game] && S.g[game].base || {}; }
  function cast(game) { return (base(game).cast || []).map(function (c) { return { id: c.id, name: c.short || c.name || c.id }; }); }
  function defaults(game) {
    var hasStory = A.GAMES[game] && A.GAMES[game].story, t = now();
    if (!hasStory) return { pages: [{ id: 'p1', kind: 'text', title: '筆記', body: '', updated: 0, hist: [] }], removed: {} };
    var start = String((base(game).game || {}).startDate || '2025-09-01'), m0 = +start.slice(5, 7) || 9, months = [];
    for (var i = 0; i < 12; i++) months.push('【' + ((m0 - 1 + i) % 12 + 1) + ' 月】\n');
    return { pages: [
      { id: 'awake', kind: 'awake', title: '三覺醒大綱', body: '', fields: {}, updated: 0, hist: [] },
      { id: 'plot', kind: 'text', title: '劇情大綱', body: months.join('\n'), updated: 0, hist: [] },
      { id: 'rel', kind: 'rel', title: '好感度・關係值規劃', body: '', updated: 0, hist: [] }
    ], removed: {}, made: t };
  }
  function get(game) {
    var n = LS.get(key(game), null);
    if (!n || !n.pages) { n = defaults(game); LS.set(key(game), n); }
    n.pages.forEach(function (p) { if (p.id === 'rel' && p.title === '好感度・關係值條件') p.title = '好感度・關係值規劃'; });
    return n;
  }
  function put(game, n) { LS.set(key(game), n); }
  // 「遊戲的數字」：不是筆記（沒有存在說明書裡），是遊戲設定檔的數字，改了會存成草稿、送出後進遊戲
  var NUMS_PAGE = { id: 'nums', kind: 'nums', title: '遊戲的數字（門檻、加分）', virtual: true, hist: [] };
  var TRIAL_PAGE = { id: 'trial', kind: 'trial', title: '開放進度（前方施工中）', virtual: true, hist: [] };
  var YEAR_PAGE = { id: 'year', kind: 'year', virtual: true, title: '一年總覽・成員統計' };
  var PLAY_PAGE = { id: 'play', kind: 'play', virtual: true, title: '從某個狀態試玩' };
  var REPORT_PAGE = { id: 'report', kind: 'report', virtual: true, title: '試玩回報' };
  var GRAPH_PAGE = { id: 'graph', kind: 'graph', virtual: true, title: '健檢' };
  var FLOW_PAGE = { id: 'flow', kind: 'flow', virtual: true, title: '流程圖' };
  var TEXT_PAGE = { id: 'text', kind: 'text', virtual: true, title: '文字檢查' };
  var AWAKE_PAGE = { id: 'awake', kind: 'awake', virtual: true, title: '覺醒線索', fields: {} };
  function page(game, id) {
    if (/^set:/.test(id || '')) { var sc = window.SORT_SET && window.SORT_SET.sec(id.slice(4)); return sc ? { id: id, kind: 'set', virtual: true, title: sc.title, sec: sc.id } : null; }
    if (id === 'awake') return A.GAMES[game] && A.GAMES[game].story ? AWAKE_PAGE : null;
    if (id === 'nums') return NUMS_PAGE; if (id === 'trial') return A.GAMES[game] && A.GAMES[game].story ? TRIAL_PAGE : null; if (id === 'year') return A.GAMES[game] && A.GAMES[game].story ? YEAR_PAGE : null; if (id === 'report') return window.SORT_REPORT ? REPORT_PAGE : null; if (id === 'play') return A.GAMES[game] && A.GAMES[game].story && window.SORT_PLAY ? PLAY_PAGE : null; if (id === 'flow') return A.GAMES[game] && A.GAMES[game].story && window.SORT_FLOW ? FLOW_PAGE : null; if (id === 'graph') return A.GAMES[game] && A.GAMES[game].story && window.SORT_GRAPH ? GRAPH_PAGE : null; if (id === 'text') return A.GAMES[game] && A.GAMES[game].story ? TEXT_PAGE : null; return get(game).pages.filter(function (p) { return p.id === id; })[0]; }
  function snap(p) { return { at: p.updated || now(), title: p.title, body: p.body, fields: A.clone(p.fields || {}) }; }
  function sameContent(a, b) { return a.title === b.title && a.body === b.body && JSON.stringify(a.fields || {}) === JSON.stringify(b.fields || {}); }
  // 改一頁：上一次改超過 20 分鐘 → 先把舊的存成「以前的版本」
  function edit(game, id, fn) {
    var n = get(game), p = n.pages.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var before = snap(p);
    fn(p);
    if (sameContent(before, p)) return;
    p.fat = p.fat || {};
    if (before.title !== p.title) p.fat._title = now();
    if (before.body !== p.body) p.fat._body = now();
    var fk = {}; Object.keys(before.fields).concat(Object.keys(p.fields || {})).forEach(function (k) { fk[k] = 1; });
    Object.keys(fk).forEach(function (k) { if ((before.fields[k] || '') !== ((p.fields || {})[k] || '')) p.fat[k] = now(); });
    if (p.updated && (!p.hist.length || now() - p.histAt > 20 * 60000) && (before.body || Object.keys(before.fields).length)) {
      p.hist.unshift(before); p.hist = p.hist.slice(0, 30); p.histAt = now();
    }
    p.updated = now();
    put(game, n); later(game);
  }

  // 劇情筆記：劇情頁「⋯」→「這段的筆記」
  function sceneNote(game, k) { var p = page(game, 'scenes'); return p && p.fields && p.fields[k] || ''; }
  function setSceneNote(game, k, text) {
    var n = get(game);
    if (!page(game, 'scenes')) { n.pages.push({ id: 'scenes', kind: 'scenes', title: '劇情筆記', body: '', fields: {}, updated: 0, hist: [] }); put(game, n); }
    edit(game, 'scenes', function (p) { p.fields = p.fields || {}; if (String(text || '').trim()) p.fields[k] = text; else delete p.fields[k]; });
    if (S.mode === 'notes') render();
  }
  // 劇情檢查進度：劇情頁勾的那幾段（存在說明書的隱藏頁「done」，跟筆記一起同步到別台）
  function sceneDone(game, k) { var p = page(game, 'done'); return !!(p && p.fields && p.fields[k]); }
  function setSceneDone(game, k, on) {
    var n = get(game);
    if (!page(game, 'done')) { n.pages.push({ id: 'done', kind: 'done', title: '劇情檢查進度', body: '', fields: {}, updated: 0, hist: [] }); put(game, n); }
    edit(game, 'done', function (p) { p.fields = p.fields || {}; if (on) p.fields[k] = String(Date.now()); else delete p.fields[k]; p.hist = []; });
  }
  function scenesHTML(p) {
    var f = p.fields || {}, SS = window.SORT_STORY, ks = Object.keys(f);
    var t = function (k) { return SS && SS.kk.sceneTitle ? SS.kk.sceneTitle(S.game, k) : '一段劇情'; };
    if (!ks.length) return '<p class="nt-help">還沒有筆記</p>';
    return ks.sort(function (a, b) { return t(a) < t(b) ? -1 : 1; }).map(function (k) {
      return '<div class="nt-card nt-sn"><div class="nt-sn-h"><b>' + esc(t(k)) + '</b>' + refsLine('scene:' + k + ':0', '打開這段') + '</div>' + ta('data-nf="' + esc(k) + '"', f[k], '', 2) + '</div>';
    }).join('');
  }

  /* ---------------- 同步（sort-drafts 分支的 notes/遊戲.json） ---------------- */
  var timer = null, syncing = false, again = false;
  function later(game) { clearTimeout(timer); timer = setTimeout(function () { sync(game); }, 2500); paintSync('有修改，等一下自動存到雲端'); }
  function merge(a, b) {   // a = 這台、b = 雲端
    var out = { pages: [], removed: Object.assign({}, b.removed || {}, a.removed || {}) }, ids = {};
    Object.keys(b.removed || {}).forEach(function (id) { out.removed[id] = Math.max(out.removed[id] || 0, b.removed[id]); });
    var bp = {}; (b.pages || []).forEach(function (p) { bp[p.id] = p; });
    (a.pages || []).concat((b.pages || []).filter(function (p) { return !(a.pages || []).some(function (x) { return x.id === p.id; }); })).forEach(function (p) {
      if (ids[p.id]) return; ids[p.id] = 1;
      var q = bp[p.id], w = p;
      if (q && q !== p) {
        w = (q.updated || 0) > (p.updated || 0) ? q : p;
        var lose = w === q ? p : q;
        w = A.clone(w);
        var seen = {}; (w.hist || []).forEach(function (h) { seen[h.at + '|' + h.body] = 1; });
        (lose.hist || []).forEach(function (h) { if (!seen[h.at + '|' + h.body]) { w.hist.push(h); seen[h.at + '|' + h.body] = 1; } });
        if (lose.updated && !sameContent(lose, w) && !seen[lose.updated + '|' + lose.body]) w.hist.push(Object.assign(snap(lose), { other: true }));
        // 每一格分開比：兩台改的是不同格 → 都留
        var fa = p.fat || {}, fb = q.fat || {}, keys = {};
        Object.keys(fa).concat(Object.keys(fb)).forEach(function (k) { keys[k] = 1; });
        w.fat = {}; w.fields = w.fields || {};
        Object.keys(keys).forEach(function (k) {
          var src = (fa[k] || 0) >= (fb[k] || 0) ? p : q; w.fat[k] = Math.max(fa[k] || 0, fb[k] || 0);
          if (k === '_title') w.title = src.title; else if (k === '_body') w.body = src.body;
          else { var v = (src.fields || {})[k]; if (v) w.fields[k] = v; else delete w.fields[k]; }
        });
        w.updated = Math.max(p.updated || 0, q.updated || 0);
        w.hist = w.hist.filter(function (h) { return !(h.other && sameContent(h, w)); });
        w.hist.sort(function (x, y) { return y.at - x.at; }); w.hist = w.hist.slice(0, 30);
      }
      if (out.removed[p.id] && out.removed[p.id] >= (w.updated || 0)) return;
      out.pages.push(w);
    });
    return out;
  }
  function sync(game, quiet) {
    if (!S.token || !A.GAMES[game]) { paintSync('還沒設定 Token：筆記先存在這台裝置'); return Promise.resolve(); }
    if (syncing) { again = true; return Promise.resolve(); }
    syncing = true; clearTimeout(timer);
    var repo = '/repos/' + A.GAMES[game].repo, remote = null;
    return A.gh(repo + '/contents/notes/' + game + '.json?ref=' + BRANCH, { raw: true, allow404: true }).then(function (t) {
      try { remote = t ? JSON.parse(t) : null; } catch (e) { remote = null; }
      var local = get(game), m = remote ? merge(local, remote) : local;
      if (JSON.stringify(m) !== JSON.stringify(local)) { put(game, m); if (S.mode === 'notes') render(); }
      if (remote && JSON.stringify(m.pages) === JSON.stringify(remote.pages) && JSON.stringify(m.removed || {}) === JSON.stringify(remote.removed || {})) return true;
      if (!remote && !m.pages.some(function (p) { return p.updated; })) return false;   // 還沒寫過東西：不用存
      var head;
      return A.syncHead(game).then(function (sha) { head = sha; return A.gh(repo + '/git/commits/' + sha); }).then(function (c) {
        return A.gh(repo + '/git/trees', { method: 'POST', body: { base_tree: c.tree.sha, tree: [{ path: 'notes/' + game + '.json', mode: '100644', type: 'blob', content: JSON.stringify({ v: 1, pages: m.pages, removed: m.removed || {}, at: now() }, null, 1) }] } });
      }).then(function (t) {
        return A.gh(repo + '/git/commits', { method: 'POST', body: { message: 'SORT 筆記（' + game + '）', tree: t.sha, parents: [head] } });
      }).then(function (c) { return A.gh(repo + '/git/refs/heads/' + BRANCH, { method: 'PATCH', body: { sha: c.sha } }); }).then(function () { return true; });
    }).then(function (saved) {
      if (saved) LS.set('notesAt_' + game, now()); paintSync();
    }).catch(function (e) {
      paintSync('同步失敗：' + A.errText(e) + '（內容還在這台，等一下會再試）');
      if (e && e.status === 422) again = true;
    }).then(function () {
      syncing = false;
      if (again) { again = false; setTimeout(function () { sync(game, true); }, 1500); }
    });
  }
  function paintSync(msg) {
    var el = document.getElementById('nt-sync'); if (!el) return;
    if (!msg) { var t = LS.get('notesAt_' + S.game, 0); msg = t ? '已同步 ' + when(t) : ''; }
    el.textContent = msg;
  }

  /* ---------------- 畫面 ---------------- */
  function when(t) { var d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + A.pad(d.getHours()) + ':' + A.pad(d.getMinutes()); }
  function md(m) { var x = /^(\d{1,2})-(\d{1,2})$/.exec(m || ''); return x ? (+x[1]) + '/' + (+x[2]) : ''; }
  function ta(attr, v, ph, rows) { return '<textarea class="nt-ta" ' + attr + ' rows="' + (rows || 3) + '" placeholder="' + esc(ph || '') + '">' + esc(v || '') + '</textarea>'; }
  // 設定分頁：遊戲的設定（改了會存成草稿、送出後進遊戲），照「角色／手機／遊戲流程」分；最下面是工具（只能看）
  // 設定首頁：最上面找設定（搜尋每一格）；常用（釘選＋最近）；照「要做的事」分組的卡片；最下面工具
  var GRPS = [['主畫面', '🏠'], ['角色與內容', '👤'], ['手機', '📱'], ['一天・日程', '🗓'], ['玩法・規則', '🎲'], ['開頭・結尾', '🎬'], ['看起來・聽起來', '🎨']];
  function pins(game) { return LS.get('setPins_' + game, []) || []; }
  function recents(game) { return LS.get('setRecent_' + game, []) || []; }
  function addRecent(game, id) { if (!id) return; var r = recents(game).filter(function (x) { return x !== id; }); r.unshift(id); LS.set('setRecent_' + game, r.slice(0, 6)); }
  function pageTitle(game, id) { var p = page(game, id); return p ? p.title : ''; }
  function listHTML() {
    var game = S.game, hasStory = A.GAMES[game] && A.GAMES[game].story, SET = window.SORT_SET;
    var item = function (id, title, small) { return '<button class="nt-item' + (cur.page === id ? ' on' : '') + '" data-nt="open" data-id="' + esc(id) + '"><b>' + esc(title) + '</b>' + (small ? '<small>' + esc(small) + '</small>' : '') + '</button>'; };
    var h = '<div class="nt-list"><div class="nt-head"><b>設定</b></div>';
    if (hasStory && SET) {
      h += '<div class="nt-find"><input id="nt-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="找設定：例如 字型、鬧鐘、好感" value="' + esc(cur.q || '') + '"></div><div id="nt-qres"></div>';
      h += '<div id="nt-home"' + (cur.q ? ' hidden' : '') + '>';
      // 常用：釘選的＋最近開過的
      var pn = pins(game).filter(function (id) { return page(game, id); }), rc = recents(game).filter(function (id) { return pn.indexOf(id) < 0 && page(game, id); }).slice(0, 3);
      if (pn.length || rc.length) h += '<div class="nt-grp">常用<small>頁面右上角的 ☆ 可以釘在這裡</small></div><div class="nt-chips">' +
        pn.map(function (id) { return '<button class="nt-chip pin" data-nt="open" data-id="' + esc(id) + '">★ ' + esc(pageTitle(game, id)) + '</button>'; }).join('') +
        rc.map(function (id) { return '<button class="nt-chip" data-nt="open" data-id="' + esc(id) + '">最近：' + esc(pageTitle(game, id)) + '</button>'; }).join('') + '</div>';
      // 簡單模式：不常改的設定收進「進階」（點開一樣找得到）
      var ADV = A.simple() ? ['nums', 'conds', 'vars', 'story', 'trial'] : [], advH = '';
      GRPS.forEach(function (g) {
        var rows = SET.list(g[0]).map(function (sc) {
          var id = sc.link || 'set:' + sc.id, x = item(id, sc.title, sc.link === 'trial' ? trialSmall() : sc.small);
          if (ADV.indexOf(sc.id) >= 0) { advH += x; return ''; }
          return x;
        }).join('');
        if (rows) h += '<div class="nt-gcard" data-grp="' + esc(g[0]) + '"><div class="nt-gcard-h"><i>' + g[1] + '</i>' + esc(g[0]) + '</div>' + rows + '</div>';
      });
      if (advH) h += '<details class="nt-adv nt-gcard"' + (/nt-item on/.test(advH) ? ' open' : '') + '><summary class="nt-gcard-h"><i>⚙️</i>進階</summary>' + advH + '</details>';
      h += '<div class="nt-grp">工具</div><div class="nt-chips">' + [window.SORT_PLAY ? ['play', '從某個狀態試玩'] : null, window.SORT_REPORT ? ['report', '試玩回報'] : null, window.SORT_FLOW ? ['flow', '流程圖'] : null,
        window.SORT_GRAPH ? ['graph', '健檢'] : null, ['text', '文字檢查'], ['year', '一年總覽・成員統計']].filter(Boolean).map(function (x) {
        var red = x[0] === 'report' && window.SORT_REPORT.errCount && window.SORT_REPORT.errCount(S.game);
        return '<button class="nt-chip' + (cur.page === x[0] ? ' on' : '') + (red ? ' red' : '') + '" data-nt="open" data-id="' + x[0] + '">' + esc(x[1]) + (red ? '<i class="nt-reddot" title="有遊戲錯誤"></i>' : '') + '</button>'; }).join('') +
        '<button class="nt-chip" data-nt="sendlog">送出紀錄・退回</button></div>' +
        (window.SORT_GRAPH && window.SORT_GRAPH.filesCheck ? '<button class="nt-size" data-nt="open" data-id="graph" id="nt-size">整個遊戲：<b>計算中…</b><small>健檢 ›</small></button>' : '');
      h += '</div>';
    } else if (window.SORT_REPORT) h += '<div class="nt-grp">工具</div>' + item('report', '試玩回報', '');
    if (!hasStory) h += '<p class="nt-help">這個遊戲沒有可以改的設定</p>';
    return h + '<div class="nt-sync" id="nt-sync"></div></div>';
  }
  // 找設定的結果：頁面＋每一格（寫在哪一頁、現在的值）
  function paintFind() {
    var el = document.getElementById('nt-qres'), home = document.getElementById('nt-home'); if (!el) return;
    var q = (cur.q || '').trim(), SET = window.SORT_SET;
    if (home) home.hidden = !!q;
    if (!q) { el.innerHTML = ''; return; }
    var st = window.SORT_STORY && window.SORT_STORY.state(S.game);
    if (!st || st.state !== 'ready') { el.innerHTML = '<p class="nt-help">讀取遊戲內容中…</p>'; return; }
    var L = SET.search(S.game, q), mark = function (t) {
      var out = esc(t); q.split(/\s+/).filter(Boolean).forEach(function (w) { var re = new RegExp('(' + esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'); out = out.replace(re, '<mark>$1</mark>'); }); return out;
    };
    var hitT = function (t) { t = String(t).toLowerCase(); return q.toLowerCase().split(/\s+/).filter(Boolean).every(function (w) { return t.indexOf(w) >= 0; }); };
    var secs = L.filter(function (x) { return x.kind === 'sec' && hitT(x.title); }), more = L.filter(function (x) { return x.kind === 'sec' && !hitT(x.title); }), fs = L.filter(function (x) { return x.kind === 'field'; });
    var secB = function (x) { return '<button class="nt-fres sec" data-nt="open" data-id="' + esc(pid(x)) + '"><small>頁面</small><b>' + mark(x.title) + '</b><span>' + mark(x.small) + '</span></button>'; };
    var pid = function (x) { var sc = SET.sec(x.sec); return sc.link || 'set:' + sc.id; };
    el.innerHTML = (!L.length ? '<p class="nt-help">找不到「' + esc(q) + '」。劇情、訊息裡的字請用右上角 🔍 搜尋全部</p>' : '') +
      secs.map(secB).join('') +
      (fs.length ? '<div class="nt-grp">' + fs.length + ' 個欄位</div>' : '') +
      fs.slice(0, 80).map(function (x) {
        return '<button class="nt-fres" data-nt="open" data-id="' + esc(pid(x)) + '" data-fi="' + x.i + '"><small>' + esc(x.title + (x.where ? ' › ' + x.where : '')) + '</small><b>' + mark(x.label) + '</b><span>現在：' + mark(x.val) + '</span></button>';
      }).join('') + (fs.length > 80 ? '<p class="nt-help">還有 ' + (fs.length - 80) + ' 個，打多一點字</p>' : '') +
      (more.length ? '<div class="nt-grp">說明裡有提到的頁面</div>' + more.map(secB).join('') : '');
  }
  // 改過（還沒送出）的設定頁：清單上亮橘點
  function paintDirty(game) {
    var SET = window.SORT_SET; if (!SET || !SET.changed) return;
    SET.changed(game).then(function (L) {
      if (S.game !== game || S.mode !== 'notes') return;
      var by = {}, idx = {}; L.forEach(function (x) { by[x.sec] = (by[x.sec] || 0) + 1; (idx[x.sec] = idx[x.sec] || {})[x.i] = 1; });
      cur.dirty = by; cur.dirtyIdx = idx;
      document.querySelectorAll('.nt-list .nt-item[data-id^="set:"], .nt-list .nt-chip[data-id^="set:"], .nt-list .nt-fres.sec[data-id^="set:"]').forEach(function (b) { b.classList.toggle('dirty', !!by[b.dataset.id.slice(4)]); });
      document.querySelectorAll('.nt-gcard').forEach(function (c) { c.classList.toggle('dirty', !!c.querySelector('.nt-item.dirty')); });
      var pg = document.querySelector('.nt-page[data-sec]'); if (pg) paintOnlyChanged(pg);
    });
  }
  function refsLine(go, text) { return go ? '<button class="nt-ref" data-nt="go" data-go="' + esc(go) + '">' + esc(text) + ' ›</button>' : '<span class="nt-ref">' + esc(text) + '</span>'; }
  function awakeHTML(p) {
    var R = cur.refs, f = p.fields || {};
    var grid = '<div class="nt-grid"><div></div>' + [1, 2, 3].map(function (i) { return '<div class="nt-gh">' + i + ' ' + STAGES[i - 1] + '</div>'; }).join('') +
      cast(S.game).map(function (c) {
        return '<div class="nt-gn">' + esc(c.name) + '</div>' + [1, 2, 3].map(function (i) {
          var r = R && R.clues[c.id + '_' + i], st = !R ? 'wait' : !r || !r.places.length ? 'none' : (r.scene && r.scene.lines) || r.after.length ? 'ok' : 'half';   // 找到後有強制訊息（或留言）或覺醒劇情其中一個就好
          var tip = { wait: '讀取中', none: '線索還沒放', half: '線索放了，找到後還沒有訊息或劇情', ok: '線索放了、找到後有訊息或劇情' }[st];
          return '<button class="nt-gc ' + st + '" data-nt="cell" data-cast="' + esc(c.id) + '" data-i="' + i + '" title="' + tip + '"></button>';
        }).join('');
      }).join('') + '</div><div class="nt-legend"><span class="ok"></span>線索放了、找到後有訊息或劇情<span class="half"></span>找到後還沒有訊息或劇情<span class="none"></span>線索還沒放</div>';
    return grid + '' +
      cast(S.game).map(function (c) {
        return '<details class="nt-card" ' + (cur.openCast === c.id ? 'open' : '') + ' data-cast="' + esc(c.id) + '"><summary><b>' + esc(c.name) + '</b><small>' + [1, 2, 3].map(function (i) { var r = R && R.clues[c.id + '_' + i]; return r && r.places.length ? '●' : '○'; }).join('') + '</small></summary>' +
          [1, 2, 3].map(function (i) {
            var k = c.id.replace(/^m/, 'm') + '_' + i, r = R && R.clues[k];
            var ref = !R ? '<span class="nt-ref">讀取遊戲內容中…</span>' :
              '<div class="nt-pl-h">線索放在（玩家看到就算找到）</div>' +
              (r && r.places.length ? r.places.map(function (x, pi) {
                return '<div class="nt-place">' + refsLine(x.go, x.label + (x.md ? '（' + md(x.md) + ' 起）' : '')) +
                  (canDate(x) ? '<button type="button" class="nt-x nt-cal" data-nt="cluedate" data-k="' + esc(k) + '" data-pi="' + pi + '" aria-label="改日期">📅</button>' : '') +
                  (x.noDel ? '' : '<button type="button" class="nt-x" data-nt="cluedel" data-k="' + esc(k) + '" data-pi="' + pi + '" aria-label="拿掉">✕</button>') + '</div>';
              }).join('') : '<span class="nt-ref">還沒放</span>') +
              '<button type="button" class="nt-addpl" data-nt="clueadd" data-k="' + esc(k) + '">＋ 放到' + (r && r.places.length ? '別的地方' : '某一則內容上') + '</button>' +
              clueEditHTML(k) +
              (r && r.scene ? refsLine(r.scene.go, '覺醒劇情：' + (r.scene.lines ? '寫了 ' + r.scene.lines + ' 句' : '還沒寫（不一定要有）')) : '');
            return '<div class="nt-stage" id="nt-st-' + esc(c.id) + '-' + i + '"><div class="nt-st-h">第 ' + i + ' 階段・' + STAGES[i - 1] + '</div><div class="nt-refs">' + ref + '</div></div>';
          }).join('') + '</details>';
      }).join('');
  }
  function relHTML(p) {
    var R = cur.refs, cs = cast(S.game), nm = {}; cs.forEach(function (c) { nm[c.id] = c.name; });
    var h = ta('data-nf="body"', p.body, '自己的規劃（例：告白要好感度幾分、哪段 CP 劇情要關係幾分才會出現）', 4);
    if (!R) return h + '<p class="nt-help">讀取遊戲內容中…</p>';
    return h + relRefsHTML(R, cs, nm);
  }
  /* 開放進度：data.js 的 game.trialEnd（這天開始前停下來 → 前方施工中）；沒有 trialEnd = 全部開放 */
  function trialCfg() { var R = cur.refs, sd = window.SORT_STORY && window.SORT_STORY.dataSite && window.SORT_STORY.dataSite(S.game); return (sd && sd.game) || (R && R.gameCfg) || null; }
  function mdShift(mmdd, days, startISO) {   // "09-29" 往前／後幾天 → "MM-DD"（照遊戲那一年算）
    var y0 = +String(startISO || '2025-09-01').slice(0, 4), m0 = +String(startISO || '2025-09-01').slice(5, 7), x = /^(\d{1,2})-(\d{1,2})$/.exec(mmdd || ''); if (!x) return '';
    var d = new Date(Date.UTC(+x[1] < m0 ? y0 + 1 : y0, +x[1] - 1, +x[2] + days));
    return A.pad(d.getUTCMonth() + 1) + '-' + A.pad(d.getUTCDate());
  }
  function mdISO(mmdd, startISO) { var y0 = +String(startISO || '2025-09-01').slice(0, 4), m0 = +String(startISO || '2025-09-01').slice(5, 7); return mmdd ? ((+mmdd.slice(0, 2) < m0 ? y0 + 1 : y0) + '-' + mmdd) : ''; }
  function trialSmall() { var g = trialCfg(); if (!g) return '試玩版到哪一天'; return g.trialEnd ? '開放到 ' + md(mdShift(g.trialEnd, -1, g.startDate)) : '全部開放'; }
  function cnDay(mmdd) { return (+mmdd.slice(0, 2)) + ' 月 ' + (+mmdd.slice(3)) + ' 日'; }
  function trialHTML() {
    var g = trialCfg();
    if (!g) return '<p class="nt-help">讀取遊戲內容中…</p>';
    var on = !!g.trialEnd, last = on ? mdShift(g.trialEnd, -1, g.startDate) : '', tt = g.trialText || {};
    var start = String(g.startDate || '2025-09-01'), y0 = +start.slice(0, 4);
    return '<div class="nt-box nt-nums nt-trial">' +
      '<label class="nt-num"><span>試玩版<small>關掉 = 全部開放</small></span><input type="checkbox" data-tr="on"' + (on ? ' checked' : '') + '></label>' +
      '<label class="nt-num"><span>玩得到最後一天<small>那天晚上按「睡覺」→ 前方施工中</small></span><input type="date" data-tr="last" min="' + esc(start) + '" max="' + (y0 + 1) + '-08-31" value="' + esc(on ? mdISO(last, start) : '') + '"' + (on ? '' : ' disabled') + '></label>' +
      '<div class="nt-st-h nt-mt">施工中卡片</div>' +
      '<label class="nt-field"><span>標題</span><input data-tr="title" value="' + esc(tt.title || '') + '" placeholder="前方施工中⋯"></label>' +
      '<label class="nt-field"><span>文字</span>' + ta('data-tr="text"', tt.text || '', '感謝你玩到這裡！', 3) + '</label>' +
      
      '<button type="button" class="nt-savenums" data-nt="trialsave">存起來</button></div>';
  }
  function numsHTML() {
    var R = cur.refs, cs = cast(S.game), h = '';
    if (!R) return '<p class="nt-help">讀取遊戲內容中…</p>';
    // 遊戲的數字：直接在這裡改（存成草稿，送出後遊戲照新的算）
    var ro = R.romance || {}, bd = R.bond || {}, pl = R.plan || {};
    var NUMS = [
      ['戀人：好感度要到', ['romance', 'lover', 'aff'], ro.lover && ro.lover.aff, '而且告白過'],
      ['兩位成員在一起：關係要到', ['romance', 'couple', 'pair'], ro.couple && ro.couple.pair, '而且 CP 線走到在一起'],
      ['覺醒：每位要找到幾個線索', ['romance', 'awake', 'value'], ro.awake ? ro.awake.value : null, (A.castCountText ? A.castCountText(S.game) : '六') + '位都覺醒，最後才能選「醒來吧。」'],
      ['心動：好感度', ['plan', 'bond', 'love1'], bd.love1, '愛情線第 1 段'], ['曖昧：好感度', ['plan', 'bond', 'love2'], bd.love2, '愛情線第 2 段'], ['告白：好感度', ['plan', 'bond', 'confess'], bd.confess, '可以告白'],
      ['心動：關係', ['plan', 'bond', 'cp', 'love1'], bd.cp && bd.cp.love1, 'CP 線第 1 段'], ['曖昧：關係', ['plan', 'bond', 'cp', 'love2'], bd.cp && bd.cp.love2, 'CP 線第 2 段'], ['告白（在一起）：關係', ['plan', 'bond', 'cp', 'confess'], bd.cp && bd.cp.confess, 'CP 線走到在一起'],
      ['日程每次遇到：好感度、關係 +', ['plan', 'meetGain'], pl.meetGain],
      ['隨機劇情機率（%）', ['plan', 'random', 'chance'], pl.random && pl.random.chance != null ? Math.round(pl.random.chance * 100) : null, '', 'pct'],
      ['隨機劇情：好感度、關係 +', ['plan', 'random', 'bonus'], pl.random && pl.random.bonus],
      ['每月 14 日送禮（自己送一位）：好感度 +', ['plan', 'gift', 'aff'], pl.gift && pl.gift.aff, '2、3 月的 14 日是節日，沒有送禮'], ['每月 14 日送禮（請 A 送給 B）：關係 +', ['plan', 'gift', 'pair'], pl.gift && pl.gift.pair]
    ].filter(function (n) { return n[2] != null; });
    cur.nums = NUMS;
    h += '<div class="nt-box nt-nums"><div class="nt-st-h">遊戲的數字（可以直接改；存成草稿，按「送出」後遊戲照新的算）</div>' +
      NUMS.map(function (n, i) { return '<label class="nt-num"><span>' + esc(n[0]) + (n[3] ? '<small>' + esc(n[3]) + '</small>' : '') + '</span><input type="number" inputmode="numeric" data-numi="' + i + '" value="' + esc(n[2]) + '"></label>'; }).join('') +
      '<button type="button" class="nt-savenums" data-nt="numsave">存起來</button></div>';
    h += schedHTML(R, cs);
    return h;
  }
  function relRefsHTML(R, cs, nm) {
    var h = '';
    if (R.gains) {
      var G = R.gains, rows = cs.map(function (c) {
        var g = G.aff[c.id] || { max: 0, src: [] };
        return '<details class="nt-card"><summary><b>' + esc(c.name) + '</b><small>最多 +' + g.max + '</small></summary>' +
          (g.src.length ? g.src.slice().sort(function (a, b) { return b.n - a.n; }).map(function (x) { return '<div class="nt-cond">' + refsLine(x.go, x.where) + '<div class="nt-sum">+' + x.n + '</div></div>'; }).join('') : '<div class="nt-sum">劇情、訊息裡沒有加這位好感度的選項</div>') + '</details>';
      }).join('');
      var pr = Object.keys(G.pair).sort(function (a, b) { return G.pair[b].max - G.pair[a].max; }).map(function (k) { return k.split('-').map(function (m) { return nm[m] || m; }).join('×') + ' +' + G.pair[k].max; });
      var anyG = Object.keys(G.aff).length || Object.keys(G.pair).length;
      if (!anyG) h += '<div class="nt-st-h nt-mt">好感度從哪裡加（自動整理）</div><div class="nt-box"><div class="nt-li">劇情、訊息的選項裡目前還沒有加好感度、關係的。現在都是從這些地方加：' + esc(G.extra.join('、')) + '。之後在選項加了「效果」，這裡會自動算出每位最多能拿幾分。</div></div>';
      else h += '<div class="nt-st-h nt-mt">好感度從哪裡加（劇情、訊息加起來的上限，自動整理）</div>' + ''+ rows +
        (pr.length ? '<div class="nt-box"><div class="nt-st-h">兩人關係（劇情、訊息加起來最多）</div><div class="nt-li">' + esc(pr.join('、')) + '</div></div>' : '');
    }
    var groups = {}; R.conds.forEach(function (c) { (c.who.length ? c.who : ['?']).forEach(function (w) { (groups[w] = groups[w] || []).push(c); }); });
    var order = cs.map(function (c) { return c.id; }).concat(['all', '?']);
    h += '<div class="nt-st-h nt-mt">遊戲裡用到好感度、關係、覺醒的地方（自動整理，共 ' + R.conds.length + ' 個）</div>';
    h += order.filter(function (w) { return groups[w]; }).map(function (w) {
      return '<details class="nt-card"><summary><b>' + esc(w === 'all' ? (A.castCountText ? A.castCountText(S.game) : '六') + '位都覺醒' : w === '?' ? '其他' : nm[w] || '成員') + '</b><small>' + groups[w].length + ' 個</small></summary>' +
        groups[w].map(function (c) { return '<div class="nt-cond">' + refsLine(c.go, c.where) + '<div class="nt-sum">' + esc(c.sum) + '</div></div>'; }).join('') + '</details>';
    }).join('');
    return h;
  }
  function pageHTML(p) {
    var pinned = pins(S.game).indexOf(p.id) >= 0, hp = pageHelp(p);
    var h = '<div class="nt-page"' + (p.kind === 'set' ? ' data-sec="' + esc(p.sec) + '"' : '') + '><div class="nt-head"><button class="sx-back" data-nt="back" aria-label="回到設定">‹</button>' +
      (p.virtual ? '<b class="nt-title">' + esc(p.title) + '</b>' + (hp ? '<button class="nt-hbtn" data-nt="phelp" aria-label="這一頁的說明">？</button>' : '') +
        '<button class="nt-hbtn' + (pinned ? ' on' : '') + '" data-nt="pin" aria-label="' + (pinned ? '從常用拿掉' : '釘到常用') + '">' + (pinned ? '★' : '☆') + '</button>'
        : '<input class="nt-title" data-nf="title" value="' + esc(p.title) + '" placeholder="標題"><button class="nt-more" data-nt="more" aria-label="更多">⋯</button>') + '</div>' +
      (hp && cur.helpOpen === p.id ? '<div class="nt-phelp">' + esc(hp).replace(/\n/g, '<br>') + '<button class="nt-ref" data-nt="phelp">知道了</button></div>' : '') +
      (p.kind === 'set' ? '<div class="nt-toc" id="nt-toc" hidden></div>' : '') + '<div class="nt-body">';
    if (p.kind === 'set') h += window.SORT_SET.html(S.game, p.sec);
    else if (p.kind === 'awake') h += awakeHTML(p);
    else if (p.kind === 'nums') h += numsHTML();
    else if (p.kind === 'trial') h += trialHTML();
    else if (p.kind === 'year') h += '<div id="nt-year"><p class="nt-help">讀取中…</p></div>';
    else if (p.kind === 'text') h += '<div id="nt-text"><p class="nt-help">讀取中…</p></div>';
    else if (p.kind === 'play') h += window.SORT_PLAY.html(S.game);
    else if (p.kind === 'report') h += window.SORT_REPORT.html(S.game);
    else if (p.kind === 'graph') h += window.SORT_GRAPH.html(S.game);
    else if (p.kind === 'flow') h += window.SORT_FLOW.html(S.game);
    else if (p.kind === 'rel') h += relHTML(p);
    else if (p.kind === 'scenes') h += scenesHTML(p);
    else h += ta('data-nf="body"', p.body, '寫點什麼…', 16) + (p.id === 'plot' ? '<div class="nt-st-h nt-mt">每個月排了哪些劇情</div><div id="nt-plan" class="nt-plan"><p class="nt-help">讀取中…</p></div>' : '');
    if ((p.hist || []).length) h += '<details class="nt-hist"><summary>以前的版本（' + p.hist.length + '）</summary>' + p.hist.map(function (x, i) {
      return '<div class="nt-hv"><span>' + when(x.at) + (x.other ? '・另一台裝置的' : '') + '</span><button class="btn ghost small" data-nt="hview" data-i="' + i + '">看</button><button class="btn ghost small" data-nt="hback" data-i="' + i + '">換回這個版本</button></div>';
    }).join('') + '</details>';
    return h + '</div></div>';
  }
  // 每一頁的說明（？）
  var TOOL_HELP = {
    play: '選一個時間點和狀態（好感、旗標、覺醒…），直接從那裡開始試玩，不用從頭玩。',
    report: '產生給朋友的試玩連結；朋友玩完傳回來的回報碼貼在這裡，看他卡在哪、選了什麼。',
    flow: '劇情、選項、條件、結局怎麼連在一起的圖。點一個方塊可以打開那段。',
    graph: '遊戲總大小、用到但找不到的檔案（點了到那裡）、太大的檔案；永遠不成立的條件、到不了的結局、覺醒線索夠不夠、沒排到的劇情。只看，不會改到遊戲。',
    text: '檢查劇情和訊息的文字：標點重複、認不得的變數、名字打錯…，點一筆到那裡改。',
    year: '一整年每個月有什麼（主線、節日、線索…）和每位成員出現的次數。'
  };
  function pageHelp(p) {
    var SET = window.SORT_SET; if (!p) return '';
    if (p.kind === 'set') { var sc = SET && SET.sec(p.sec); return sc && sc.help || ''; }
    var link = { awake: 'clues', nums: 'nums', trial: 'trial' }[p.kind];
    if (link && SET) { var s2 = SET.sec(link); return s2 && s2.help || ''; }
    return TOOL_HELP[p.kind] || '';
  }
  // 長的設定頁：上面一排小目錄（每個區塊的標題），點了跳過去
  function paintToc(pg) {
    var toc = pg.querySelector('#nt-toc'); if (!toc) return;
    var hs = [].slice.call(pg.querySelectorAll('.gs > .nt-box > .nt-st-h'));
    var dirty = cur.dirtyIdx && cur.dirtyIdx[pg.dataset.sec], nd = dirty ? Object.keys(dirty).length : 0;
    var chips = hs.length >= 3 ? hs.map(function (x, i) { var t = x.firstChild && x.firstChild.nodeType === 3 ? x.firstChild.textContent : x.textContent; return '<button class="nt-chip" data-nt="toc" data-i="' + i + '">' + esc(t.trim().slice(0, 12)) + '</button>'; }).join('') : '';
    var only = '<label class="nt-only"><input type="checkbox" data-nt-only' + (cur.onlyChanged ? ' checked' : '') + (nd ? '' : ' disabled') + '>只看改過的（' + nd + '）</label>';
    toc.innerHTML = (chips ? '<div class="nt-chips nt-toc-row">' + chips + '</div>' : '') + only;
    toc.hidden = false;
  }
  // 改過（和遊戲現在用的不一樣）的欄位：橘色；「只看改過的」把沒改的收起來
  function paintOnlyChanged(pg) {
    var gs = pg.querySelector('.gs'); if (!gs) return;
    var d = (cur.dirtyIdx || {})[pg.dataset.sec] || {}, only = !!cur.onlyChanged && Object.keys(d).length;
    gs.querySelectorAll('[data-gi]').forEach(function (el) {
      var row = el.closest('.nt-num, .nt-field') || el; row.classList.toggle('gs-changed', !!d[el.dataset.gi]);
      row.classList.toggle('gs-hide', !!only && !d[el.dataset.gi]);
    });
    gs.querySelectorAll('.nt-box, details').forEach(function (b) {
      var has = !!b.querySelector('.gs-changed');
      b.classList.toggle('gs-hide', !!only && !!b.querySelector('[data-gi]') && !has);
      if (only && has && b.tagName === 'DETAILS') b.open = true;
    });
    gs.classList.toggle('gs-only', !!only);
    paintToc(pg);
  }
  document.addEventListener('sort:setsaved', function (e) { if (S.mode === 'notes' && e.detail && e.detail.game === S.game) paintDirty(S.game); });
  function stReady(game) { var st = window.SORT_STORY && window.SORT_STORY.state(game); return !!st && st.state === 'ready'; }
  function render() {
    if (!wrap || S.mode !== 'notes') return;
    var game = S.game, n = get(game);
    if (cur.page && !page(game, cur.page)) cur.page = null;
    var p = cur.page && page(game, cur.page);
    wrap.innerHTML = '<div class="nt' + (p ? ' has-page' : '') + '">' + listHTML(n) + '<div class="nt-main">' + (p ? pageHTML(p) : '<div class="empty">選一項設定</div>') + '</div></div>';
    paintSync(); grow(); paintFind();
    var pg = wrap.querySelector('.nt-page[data-sec]'); if (pg) paintOnlyChanged(pg);
    var sz = document.getElementById('nt-size');
    if (sz && S.token && stReady(game)) window.SORT_GRAPH.filesCheck(game).then(function (r) { var e = document.getElementById('nt-size'); if (e) e.querySelector('b').textContent = window.SORT_GRAPH.mb(r.tot) + (Object.keys(r.miss).length + r.big.length ? '・' + (Object.keys(r.miss).length + r.big.length) + ' 個要注意' : ''); }, function () {});
    else if (sz) sz.hidden = true;
    var stR = window.SORT_STORY && window.SORT_STORY.state(game); if (stR && stR.state === 'ready') paintDirty(game);
    if (p && cur.focusFi != null) { var fi = cur.focusFi; cur.focusFi = null; setTimeout(function () { var bx = wrap.querySelector('.gs'); if (bx && window.SORT_SET.focusField) window.SORT_SET.focusField(bx, fi); }, 60); }
    // 遊戲設定要等劇情檔、設定檔讀好
    if (p && (p.kind === 'set' || p.kind === 'play' || p.kind === 'report' || p.kind === 'graph' || p.kind === 'flow') && window.SORT_STORY) { var st = window.SORT_STORY.state(game); if (!st || st.state !== 'ready') Promise.resolve(window.SORT_STORY.load(game)).then(function () { if (S.game === game && cur.page === p.id) render(); }); }
    if (p && p.id === 'plot') paintPlan(game);
    if (p && p.kind === 'year') paintYear(game);
    if (p && p.kind === 'text') paintText(game);
    if (p && (p.kind === 'awake' || p.kind === 'rel' || p.kind === 'nums' || p.kind === 'trial') && cur.refsFor !== game) loadRefs(game);
  }
  function paintPlan(game) {
    if (!window.SORT_STORY || !window.SORT_STORY.monthPlan) return;
    window.SORT_STORY.monthPlan(game).then(function (byM) {
      var el = document.getElementById('nt-plan'); if (!el) return;
      var st = String((base(game).game || {}).startDate || '2025-09-01'), m0 = +st.slice(5, 7), html = '';
      for (var i = 0; i < 12; i++) {
        var m = (m0 - 1 + i) % 12 + 1, L = byM[m] || [], nMain = L.filter(function (x) { return x.kind === '主線'; }).length, nHol = L.length - nMain;
        html += '<details class="nt-card"><summary' + (main.length && mDone === main.length ? ' class="nt-alldone"' : '') + '><b>' + m + ' 月</b><small>' + (L.length ? '主線 ' + nMain + ' 段' + (nHol ? '・節日 ' + nHol + ' 個' : '') : '還沒有排') + '</small></summary>' +
          (L.length ? L.map(function (x) { return '<div class="nt-cond">' + (x.go ? '<button class="nt-ref" data-nt="go" data-go="' + esc(x.go) + '">' : '<span class="nt-ref">') + '<i class="nt-tag' + (x.kind === '節日' ? ' hol' : '') + '">' + esc(x.kind) + '</i>' + esc(x.label) + (x.go ? ' ›</button>' : '</span>') + '</div>'; }).join('') : '<div class="nt-sum">這個月還沒有排主線劇情（到「月曆」排）</div>') + '</details>';
      }
      el.innerHTML = html;
    }).catch(function () {});
  }
  /* 一年總覽：每個月一張卡（各種東西幾個、主線和節日、線索），下面是成員統計 */
  var YEAR_SHOW = ['story', 'hol', 'clue', 'evt'];
  // 文字檢查：照問題分組，點一筆到那裡
  function paintText(game) {
    var SS = window.SORT_STORY; if (!SS || !SS.textCheck) return;
    Promise.resolve(SS.load(game)).then(function () {
      var el = document.getElementById('nt-text'); if (!el || S.game !== game) return;
      var L = SS.textCheck(game), by = {}, order = [];
      L.forEach(function (x) { var k = /^認不得的變數/.test(x.msg) ? '認不得的變數' : /^標點重複/.test(x.msg) ? '標點重複' : x.msg; if (!by[k]) { by[k] = []; order.push(k); } by[k].push(x); });
      el.innerHTML = !L.length ? '<p class="nt-help">沒有發現問題 ✓</p>' : order.map(function (k) {
        var rows = by[k];
        return '<details class="nt-card gs-card"' + (order.length <= 2 ? ' open' : '') + '><summary><b>' + esc(k) + '</b><small>' + rows.length + ' 處</small></summary>' + rows.slice(0, 200).map(function (x) {
          return '<button class="srch-r" data-nt="go" data-go="' + esc(x.go) + '"><span class="srch-k">' + esc(x.kind) + '</span><span class="srch-t"><b>' + esc(x.title || '') + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') +
            '<span>' + esc(x.msg !== k ? x.msg + '：' : '') + esc(String(x.text || '').slice(0, 80)) + '</span></span></button>';
        }).join('') + (rows.length > 200 ? '<p class="nt-help">還有 ' + (rows.length - 200) + ' 處</p>' : '') + '</details>';
      }).join('');
    });
  }
  function paintYear(game) {
    var SS = window.SORT_STORY; if (!SS || !SS.yearData) return;
    SS.yearData(game).then(function (Y) {
      var el = document.getElementById('nt-year'); if (!el || S.game !== game) return;
      var y0 = +Y.start.slice(0, 4), m0 = +Y.start.slice(5, 7), byM = {}, html = '';
      Object.keys(Y.ev).forEach(function (iso) { var k = iso.slice(0, 7); (byM[k] = byM[k] || []).push.apply(byM[k], Y.ev[iso].map(function (e) { return Object.assign({ iso: iso }, e); })); });
      html += '<div class="nt-st-h">每個月</div>';
      for (var i = 0; i < 12; i++) {
        var m = (m0 - 1 + i) % 12 + 1, y = y0 + Math.floor((m0 - 1 + i) / 12), k = y + '-' + A.pad(m), L = (byM[k] || []).sort(function (a, b) { return a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : (a.ord || 0) - (b.ord || 0); }), cnt = {};
        L.forEach(function (e) { cnt[e.t] = (cnt[e.t] || 0) + 1; });
        var bd = Y.cast.filter(function (c) { return +String(c.birthday).split('-')[0] === m; });
        // 主線：檢查完（劇情頁打勾）幾段／共幾段
        var main = L.filter(function (e) { return e.t === 'story' && e.scene; }), mDone = main.filter(function (e) { return sceneDone(game, e.scene); }).length;
        var sum = Object.keys(Y.tags).filter(function (t) { return cnt[t]; }).map(function (t) { return t === 'story' && main.length ? Y.tags[t] + ' ✓' + mDone + '／' + main.length : Y.tags[t] + ' ' + cnt[t]; }).join('・');
        var show = L.filter(function (e) { return YEAR_SHOW.indexOf(e.t) >= 0; });
        html += '<details class="nt-card"><summary' + (main.length && mDone === main.length ? ' class="nt-alldone"' : '') + '><b>' + m + ' 月</b><small>' + esc(sum || '還沒有東西') + (bd.length ? '・🎂' + esc(bd.map(function (c) { return c.name; }).join('、')) : '') + '</small></summary>' +
          (bd.length ? '<div class="nt-cond"><span class="nt-ref"><i class="nt-tag hol">生日</i>' + esc(bd.map(function (c) { return md(c.birthday) + ' ' + c.name; }).join('、')) + '</span></div>' : '') +
          show.map(function (e) {
            var go = e.scene ? 'scene:' + e.scene + ':0' : '', lab = (+e.iso.slice(5, 7)) + '/' + (+e.iso.slice(8)) + ' ' + (e.clue && SS.kk ? SS.kk.clueName(game, e.clue) + '（' + e.label.split('｜')[0] + '）' : String(e.label).replace(/\{name\}/g, '（玩家）'));
            return '<div class="nt-cond">' + (go ? '<button class="nt-ref" data-nt="go" data-go="' + esc(go) + '">' : '<span class="nt-ref">') + '<i class="nt-tag' + (e.t === 'hol' ? ' hol' : '') + '">' + esc(Y.tags[e.t]) + '</i>' + (e.t === 'story' && e.scene && sceneDone(game, e.scene) ? '✓ ' : '') + esc(lab) + (go ? ' ›</button>' : '</span>') + '</div>';
          }).join('') +
          ((L.length - show.length) ? '<div class="nt-sum">另外有 ' + (L.length - show.length) + ' 個聊天、訊息、貼文</div>' : '') + '</details>';
      }
      var cols = [['scenes', '劇情（段）'], ['lines', '台詞（句）'], ['kk', '聊天（段）'], ['kkGroup', '群組發言'], ['ig', 'IG 貼文'], ['x', 'X 發文'], ['xIn', 'X 照片裡'], ['photos', '照片'], ['clues', '覺醒線索']];
      var max = {}; cols.forEach(function (c) { max[c[0]] = Math.max.apply(null, Y.cast.map(function (x) { return x.n[c[0]]; }).concat([1])); });
      html += '<div class="nt-st-h nt-mt">成員統計</div><div class="nt-stat-wrap"><table class="nt-stat"><thead><tr><th></th>' + cols.map(function (c) { return '<th>' + esc(c[1]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        Y.cast.map(function (x) {
          return '<tr><th>' + esc(x.emoji + ' ' + x.name) + '</th>' + cols.map(function (c) {
            var v = x.n[c[0]], low = max[c[0]] >= 4 && v < max[c[0]] * 0.4;
            return '<td' + (low ? ' class="low"' : '') + '>' + v + '<i style="width:' + Math.round(v / max[c[0]] * 100) + '%"></i></td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>' +
        ((Y.combos || {}).nobody ? '<p class="nt-help">沒有人的照片：' + Y.combos.nobody + ' 張</p>' : '');
      // 組合統計：兩個人一起出現在幾張照片、幾段劇情、幾段群組聊天；點一列看是哪些照片、哪些劇情
      var CB = Y.combos || { pairs: [], groups: [] }, nm = {}; Y.cast.forEach(function (c) { nm[c.id] = c.emoji + ' ' + c.name; });
      var who = function (ids) { return ids.map(function (id) { return nm[id] || id; }).join('＋'); };
      var mx = {}; ['n', 'sc', 'kk'].forEach(function (k) { mx[k] = Math.max.apply(null, CB.pairs.map(function (x) { return x[k] || 0; }).concat([1])); });
      var cell = function (x, k) { var v = x[k] || 0; return '<td' + (mx[k] >= 3 && v < mx[k] * 0.3 ? ' class="low"' : '') + '>' + v + '<i style="width:' + Math.round(v / mx[k] * 100) + '%"></i></td>'; };
      html += '<div class="nt-st-h nt-mt">組合統計</div>' +
        (CB.untagged ? '<button class="nt-untag" data-nt="untagged">還有 ' + CB.untagged + ' 張照片沒放進相簿 ›</button>' : '') +
        '<div class="nt-stat-wrap"><table class="nt-stat nt-combo"><thead><tr><th></th><th>照片</th><th>劇情（段）</th><th>群組聊天</th></tr></thead><tbody>' +
        CB.pairs.slice().sort(function (a, b) { return (b.n + b.sc + b.kk) - (a.n + a.sc + a.kk); }).map(function (x) {
          var key = x.ids.join('|'), open = cur.comboOpen === key;
          return '<tr class="nt-cb-row' + (open ? ' on' : '') + '" data-nt="combo" data-k="' + esc(key) + '"><th>' + esc(who(x.ids)) + ' <small>' + (open ? '▾' : '›') + '</small></th>' + cell(x, 'n') + cell(x, 'sc') + cell(x, 'kk') + '</tr>' +
            (open ? '<tr class="nt-cb-detail"><td colspan="4">' +
              (x.shots.length ? '<div class="nt-cb-shots">' + x.shots.map(function (sh) {
                var u = A.imgUrl(game, sh.image), vid = /\.(mp4|mov|webm|m4v)(\?|#|$)/i.test(sh.image || '');
                return '<button class="nt-cb-shot" data-nt="shot" data-id="' + esc(sh.id) + '">' + (vid ? '<video src="' + esc(u) + '" muted playsinline preload="metadata"></video>' : '<img src="' + esc(u) + '" alt="" loading="lazy">') + '</button>';
              }).join('') + '</div>' : '<p class="nt-help">沒有一起的照片</p>') +
              (x.scenes.length ? '<div class="nt-cb-sc">' + x.scenes.slice(0, cur.comboAll ? 999 : 12).map(function (sc) { return '<button class="nt-ref" data-nt="go" data-go="' + esc('scene:' + sc.k + ':0') + '">' + esc(sc.t || sc.k) + ' ›</button>'; }).join('') +
                (x.scenes.length > 12 && !cur.comboAll ? '<button class="nt-ref" data-nt="comboall">還有 ' + (x.scenes.length - 12) + ' 段劇情…</button>' : '') + '</div>' : '') +
              '</td></tr>' : '');
        }).join('') + '</tbody></table></div>' +
        (CB.groups.length ? '<div class="nt-st-h nt-mt">三個人以上的合照</div><div class="nt-stat-wrap"><table class="nt-stat nt-combo"><tbody>' + CB.groups.map(function (x) {
          return '<tr><th>' + esc(who(x.ids)) + '</th><td>' + x.n + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '');
      el.innerHTML = html;
    }).catch(function (e) { var el = document.getElementById('nt-year'); if (el) el.innerHTML = '<p class="nt-help">讀不到：' + esc(e && e.message || String(e)) + '</p>'; });
  }
  function grow() { Array.prototype.forEach.call(wrap.querySelectorAll('.nt-ta'), fit); Array.prototype.forEach.call(wrap.querySelectorAll('.nt-ce-t'), function (t) { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight + 2, 34) + 'px'; }); }
  function fit(t) { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight + 2, 60) + 'px'; }
  function loadRefs(game) {
    cur.refsFor = game;
    if (!window.SORT_STORY || !window.SORT_STORY.refs) return;
    Promise.resolve(window.SORT_STORY.refs(game)).then(function (r) {
      if (S.game !== game) return;
      cur.refs = r; var open = wrap.querySelector('details.nt-card[open]'); cur.openCast = open && open.dataset.cast;
      var y = window.scrollY, act = document.activeElement && document.activeElement.closest && document.activeElement.closest('#notes-wrap');
      if (!act) { render(); window.scrollTo(0, y); }
    }).catch(function () {});
  }

  // 日程一年下來最多加幾分（照遊戲的規則估：每週選 perWeek 天、星期幾去哪裡固定、meet 名單裡的人 +meetGain）
  function schedHTML(R, cs) {
    var pl = R.plan || {}, meet = pl.meet || {}, wd = pl.weekdays || {}, per = pl.perWeek || 3, gain = pl.meetGain != null ? pl.meetGain : 1;
    if (!Object.keys(meet).length || !Object.keys(wd).length) return '';
    var gc = R.gameCfg || {}, st = String(gc.startDate || '2025-09-01'), en = String(gc.endDate || ''), y0 = +st.slice(0, 4), m0 = +st.slice(5, 7);
    var from = pl.planFrom ? ((+pl.planFrom.slice(0, 2) >= m0 ? y0 : y0 + 1) + '-' + pl.planFrom) : st;
    var d = new Date(from + 'T12:00'), end = new Date((en || (y0 + 1) + '-08-31') + 'T12:00'), weeks = {};
    for (; d <= end; d.setDate(d.getDate() + 1)) {
      var w = d.getDay(), act = wd[w]; if (!act) continue;
      var mon = new Date(d); mon.setDate(d.getDate() - ((w + 6) % 7)); var wk = mon.toISOString().slice(0, 10);
      (weeks[wk] = weeks[wk] || []).push(act);
    }
    var noOf = {}; (R.cast || []).forEach(function (c) { noOf[c.id] = String(c.no != null ? c.no : String(c.id).replace(/^m/, '')); });
    var rnd = pl.random || {}, chance = rnd.chance || 0, bonus = rnd.bonus != null ? rnd.bonus : 1, gift = (pl.gift || {}).aff || 0;
    var nWeeks = Object.keys(weeks).length, ro = R.romance || {}, need = ro.lover && ro.lover.aff;
    var holi14 = {}; (pl.holidays || []).forEach(function (h) { var m = /^(\d{1,2})-14$/.exec(String(h.date || '')); if (m) holi14[+m[1]] = 1; });
    var nGift = 12 - Object.keys(holi14).length;
    var rows = cs.map(function (c) {
      var no = noOf[c.id], max = 0, rexp = 0;
      Object.keys(weeks).forEach(function (wk) {
        var acts = weeks[wk].filter(function (a) { return (meet[a] || []).indexOf(no) >= 0; }).slice(0, per);
        max += acts.length * gain;
        acts.forEach(function (a) { var l = (rnd[a] || []); if (l.indexOf(no) >= 0) rexp += chance * bonus / l.length; });
      });
      var tot = max + Math.round(rexp) + gift * nGift;
      return '| ' + c.name + ' | ' + max + ' | 約 ' + Math.round(rexp) + ' | ' + (gift * nGift) + ' | ' + tot + ' | ' + (need ? (tot >= need ? '夠（' + need + '）' : '不夠（差 ' + (need - tot) + '）') : '') + ' |';
    });
    var table = '<table class="nt-tbl"><tr><th>成員</th><th>日程最多</th><th>隨機劇情平均</th><th>送禮最多</th><th>合計</th><th>到戀人門檻</th></tr>' +
      rows.map(function (r) { var c = r.split('|').slice(1, -1); return '<tr>' + c.map(function (x) { return '<td>' + esc(x.trim()) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
    return '<div class="nt-st-h nt-mt">一年下來好感度大概能拿到多少（照日程規則估）</div><p class="nt-help">假設玩家每週 ' + per + ' 天都去有他的日程（約 ' + nWeeks + ' 週），每次 +' + gain + '；隨機劇情照機率 ' + Math.round(chance * 100) + '% 估平均；每月 14 日都送他 +' + gift + '（一年 ' + nGift + ' 次；14 日是節日的月份沒有送禮）。劇情選項、生日許願另外加。</p>' + table;
  }

  /* ---------------- 覺醒線索：怎樣算找到、找到之後（data.js 的 clues），在說明書直接改 ----------------
   *   cur.ce[線索] = 正在改、還沒存的那份（按「存」才寫進遊戲設定，存成草稿） */
  function site() { var SS = window.SORT_STORY; return (SS && SS.dataSite && SS.dataSite(S.game)) || base(S.game); }
  function rooms() { var K = site().kakao || {}; return (K.friends || []).concat(K.groups || []).filter(function (r) { return r.id && r.id !== 'helper'; }); }
  function roomNm(id) { var r = rooms().filter(function (x) { return x.id === id; })[0]; return r ? r.name || id : id; }
  function igAccounts() {
    var out = [];
    (function walk(o, d) { if (!o || typeof o !== 'object' || d > 4) return; if (Array.isArray(o)) { o.forEach(function (x) { walk(x, d + 1); }); return; } if (o.username && out.indexOf(o.username) < 0) out.push({ u: o.username, cast: o.cast, name: o.name }); Object.keys(o).forEach(function (x) { if (x !== 'posts' && x !== 'stories') walk(o[x], d + 1); }); })(site().instagram, 0);
    var seen = {}; return out.filter(function (a) { if (seen[a.u]) return false; seen[a.u] = 1; return true; });
  }
  function memberOf(k) { var m = /^(m\d)_/.exec(k); return m ? m[1] : ''; }
  function ceOf(k) {
    cur.ce = cur.ce || {};
    if (!cur.ce[k]) cur.ce[k] = A.clone(((site().clues || {})[k]) || {});
    return cur.ce[k];
  }
  function ceKind(d) { return d.comment ? 'comment' : d.chat ? 'chat' : 'none'; }
  // 一句：me = 玩家（強制傳／留言），them = 成員，other = 進階的句子（只能移動、刪除）
  function stepRow(kind, st) {
    if (kind === 'chat') {
      if (st && Array.isArray(st.choices) && st.choices.length === 1 && !st.if && !st.choices[0].if) return { who: 'me', text: st.choices[0].text || '' };
      if (st && st.text != null && !st.choices && !st.scene) return { who: 'them', text: st.text };
    } else {
      if (st && st.me != null) return { who: 'me', text: st.me };
      if (st && st.user) return { who: 'them', text: st.text || '', user: st.user };
    }
    return { who: 'other' };
  }
  function stepSum(kind, st) {
    if (!st) return '（空的）';
    if (st.scene) { var SS = window.SORT_STORY, t = SS && SS.kk && SS.kk.sceneTitle ? SS.kk.sceneTitle(S.game, st.scene) : '一段劇情'; return '播劇情：' + t; }
    if (Array.isArray(st.choices)) return '玩家選：' + st.choices.map(function (c) { return '「' + String(c.text || '').split('\n')[0].slice(0, 16) + '」'; }).join('／') + (st.choices.some(function (c) { return c.if; }) ? '（看條件）' : '');
    if (st.image) return '傳照片';
    return '（進階的句子）';
  }
  function clueEditHTML(k) {
    var d = ceOf(k), kind = ceKind(d), dirty = JSON.stringify(d) !== JSON.stringify(((site().clues || {})[k]) || {});
    var see = d.see == null ? 1000 : +d.see, seeOpts = [[0, '一看到就算'], [1000, '看 1 秒才算'], [2000, '看 2 秒才算'], [3000, '看 3 秒才算']];
    if (!seeOpts.some(function (o) { return o[0] === see; })) seeOpts.push([see, '看 ' + see / 1000 + ' 秒才算']);
    var live = ((site().kakao || {}).live || []).filter(function (l) { return l.flag; });
    var h = '<div class="nt-ce" data-ck="' + esc(k) + '"><div class="nt-pl-h">怎樣算找到</div>' +
      '<div class="nt-ce-line"><select data-ce="see">' + seeOpts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === see ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>' +
      '<div class="nt-ce-line">還要玩家在 <select data-ce="onReply"><option value="">（不用）</option>' + rooms().map(function (r) { return '<option value="' + esc(r.id) + '"' + (d.onReply === r.id ? ' selected' : '') + '>' + esc(r.name || r.id) + '</option>'; }).join('') + '</select> 主動回話</div>' +
      (d.onReply ? '<div class="nt-ce-line">而且要先收到 <select data-ce="after"><option value="">（不用）</option>' + live.map(function (l) { var dt = l.if && l.if.date; return '<option value="' + esc(l.flag) + '"' + (d.after === l.flag ? ' selected' : '') + '>' + esc((dt ? md(String(dt)) + ' ' : '') + roomNm(l.room) + '「' + String(l.text || '').slice(0, 14) + '」') + '</option>'; }).join('') +
        (d.after && !live.some(function (l) { return l.flag === d.after; }) ? '<option value="' + esc(d.after) + '" selected>（其他）</option>' : '') + '</select></div>' : '') +
      '<div class="nt-pl-h">找到之後</div><div class="nt-ce-line"><select data-ce="kind">' + [['chat', '傳 KakaoTalk'], ['comment', 'IG 強制留言'], ['none', '什麼都不做（直接加覺醒度）']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === kind ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      (kind === 'chat' ? ' 在 <select data-ce="room">' + rooms().map(function (r) { return '<option value="' + esc(r.id) + '"' + (d.chat.room === r.id ? ' selected' : '') + '>' + esc(r.name || r.id) + '</option>'; }).join('') + '</select>' : '') + '</div>';
    if (kind !== 'none') {
      var steps = (kind === 'chat' ? d.chat.steps : d.comment.steps) || [], accs = igAccounts();
      h += '<div class="nt-ce-rows">' + (steps.length ? steps.map(function (st, i) {
        var r = stepRow(kind, st), ctl = '<button type="button" class="nt-x" data-nt="ceup" data-k="' + esc(k) + '" data-i="' + i + '" aria-label="往上移"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="nt-x" data-nt="cedel" data-k="' + esc(k) + '" data-i="' + i + '" aria-label="刪掉">✕</button>';
        if (r.who === 'other') return '<div class="nt-ce-row other"><span class="nt-ce-who">　</span><span class="nt-ce-sum">' + esc(stepSum(kind, st)) + '</span>' + ctl + '</div>';
        var who = r.who === 'me' ? (kind === 'chat' ? '我傳' : '我留言') : kind === 'chat' ? '他傳' :
          '<select data-ce="user" data-i="' + i + '">' + accs.map(function (a) { return '<option value="' + esc(a.u) + '"' + (a.u === r.user ? ' selected' : '') + '>' + esc((a.name || a.u) + ' 回') + '</option>'; }).join('') + (accs.some(function (a) { return a.u === r.user; }) ? '' : '<option selected value="' + esc(r.user) + '">@' + esc(r.user) + ' 回</option>') + '</select>';
        return '<div class="nt-ce-row ' + r.who + '"><span class="nt-ce-who">' + who + '</span><textarea class="nt-ce-t" rows="1" data-ce="txt" data-i="' + i + '" placeholder="要說的話（{name} = 玩家名字）">' + esc(r.text) + '</textarea>' + ctl + '</div>';
      }).join('') : '<span class="nt-ref">還沒有內容</span>') + '</div>' +
        '<div class="nt-ce-adds"><button type="button" class="nt-addpl" data-nt="ceadd" data-who="me" data-k="' + esc(k) + '">＋ ' + (kind === 'chat' ? '我傳' : '我留言') + '</button><button type="button" class="nt-addpl" data-nt="ceadd" data-who="them" data-k="' + esc(k) + '">＋ ' + (kind === 'chat' ? '他傳' : '他回') + '</button></div>';
    }
    h += '<div class="nt-ce-play"><button type="button" class="nt-btn" data-nt="ceplay" data-k="' + esc(k) + '">▶ 試播找到之後</button></div>';
    h += '<div class="nt-ce-save"' + (dirty ? '' : ' hidden') + '><button type="button" class="nt-btn" data-nt="cecancel" data-k="' + esc(k) + '">還原</button><button type="button" class="nt-btn pri" data-nt="cesave" data-k="' + esc(k) + '">存（草稿）</button></div></div>';
    return h;
  }
  /* 試播：照現在填的（還沒存也可以）一句一句跑「找到之後」的 KakaoTalk／留言，玩家要選的就點；最後可以接著播 awake_線索 */
  function cePlay(k) {
    var d = ceOf(k), kind = ceKind(d), steps = kind === 'chat' ? (d.chat.steps || []) : kind === 'comment' ? (d.comment.steps || []) : [];
    var SS = window.SORT_STORY, scene = 'awake_' + k, st = SS && SS.state(S.game), hasScene = !!(st && st.scenes && st.scenes[scene]);
    var title = kind === 'chat' ? 'KakaoTalk・' + roomNm(d.chat.room) : kind === 'comment' ? 'IG 留言' : '找到之後';
    var timer = null, i = 0;
    function nm(t) { return String(t == null ? '' : t).replace(/\{name\}/g, '（玩家）'); }
    function box() { return document.getElementById('nt-cp'); }
    function add(cls, who, text) { var b = box(); if (!b) return; var el = document.createElement('div'); el.className = 'nt-cp-m ' + cls; el.innerHTML = (who ? '<small>' + esc(who) + '</small>' : '') + '<span>' + esc(text) + '</span>'; b.appendChild(el); b.scrollTop = b.scrollHeight; }
    function end() { add('sys', '', hasScene ? '（接著會播覺醒劇情，按下面的按鈕看）' : '（覺醒度 +1，到這裡就結束；沒有覺醒劇情也可以）'); }
    function step() {
      var b = box(); if (!b) return;
      if (i >= steps.length) { end(); return; }
      var x = steps[i++];
      if (kind === 'chat' && Array.isArray(x.choices)) {
        var ch = document.createElement('div'); ch.className = 'nt-cp-ch';
        ch.innerHTML = x.choices.map(function (c, j) { return '<button type="button" data-cpj="' + j + '">' + esc(nm(c.text).split('\n')[0]) + (c.if ? '（看條件）' : '') + '</button>'; }).join('');
        b.appendChild(ch); b.scrollTop = b.scrollHeight;
        ch.onclick = function (e) { var t = e.target.closest('[data-cpj]'); if (!t) return; var c = x.choices[+t.dataset.cpj]; ch.remove(); add('me', '', nm(c.text)); timer = setTimeout(step, 700); };
        return;
      }
      if (kind === 'chat') add(x.text != null ? 'them' : 'sys', x.text != null ? roomNm(d.chat.room) : '', x.text != null ? nm(x.text) : stepSum(kind, x));
      else if (x.me != null) add('me', '我留言', nm(x.me));
      else if (x.user) add('them', '@' + x.user, nm(x.text));
      else add('sys', '', stepSum(kind, x));
      timer = setTimeout(step, 900 + Math.min(2000, String(x.text || x.me || '').length * 40));
    }
    var html = '<div class="nt-cp" id="nt-cp">' + (kind === 'none' ? '' : '<div class="nt-cp-m sys"><span>（找到線索' + (d.delay != null ? '，' + (d.delay / 1000) + ' 秒後' : '') + '）</span></div>') + '</div>';
    var pr = A.sheetPop('試播：' + title, html, hasScene ? '▶ 接著播覺醒劇情' : '', '關掉');
    if (!steps.length) end(); else timer = setTimeout(step, 500);
    pr.then(function (ok) {
      clearTimeout(timer);
      if (!ok || !hasScene) return;
      SS.openSceneAt(S.game, scene, 0).then(function () { setTimeout(function () { var pb = document.querySelector('[data-sx=play]'); if (pb) pb.click(); }, 300); });
    });
  }
  function ceDirty(k) { var box = wrap.querySelector('.nt-ce[data-ck="' + k + '"] .nt-ce-save'); if (box) box.hidden = JSON.stringify(cur.ce[k]) === JSON.stringify(((site().clues || {})[k]) || {}); }
  function ceSteps(d) { return d.chat ? (d.chat.steps = d.chat.steps || []) : d.comment ? (d.comment.steps = d.comment.steps || []) : []; }
  function ceChange(t) {
    var box = t.closest('.nt-ce'); if (!box) return false;
    var k = box.dataset.ck, d = ceOf(k), f = t.dataset.ce, kind = ceKind(d), steps = ceSteps(d), i = +t.dataset.i;
    if (f === 'see') { if (+t.value === 1000) delete d.see; else d.see = +t.value; }
    else if (f === 'onReply') { if (t.value) d.onReply = t.value; else { delete d.onReply; delete d.after; } render(); }
    else if (f === 'after') { if (t.value) d.after = t.value; else delete d.after; }
    else if (f === 'room') d.chat.room = t.value;
    else if (f === 'kind') {
      var old = { chat: d.chat, comment: d.comment }; cur.ceOld = cur.ceOld || {}; cur.ceOld[k] = Object.assign({}, cur.ceOld[k] || {}, old);
      delete d.chat; delete d.comment;
      var keep = (cur.ceOld[k] || {})[t.value];
      if (t.value === 'chat') d.chat = keep || { room: (rooms().filter(function (r) { return r.cast === memberOf(k); })[0] || rooms()[0] || {}).id, steps: [] };
      if (t.value === 'comment') d.comment = keep || { steps: [] };
      render();
    }
    else if (f === 'user') steps[i].user = t.value;
    else if (f === 'txt') {
      var st = steps[i];
      if (kind === 'chat') { if (st.choices) st.choices[0].text = t.value; else st.text = t.value; }
      else if (st.me != null) st.me = t.value; else st.text = t.value;
    } else return false;
    ceDirty(k); return true;
  }
  // 日期：放在 SORT 管理的內容 → 改那則內容的日期；遊戲原本的（data.js）→ 改它的 from／if.date
  function canDate(x) { return x.kind === 'item' || x.kind === 'msg' || (x.kind === 'base' && x.jp); }
  function isoOf(m) { var G = base(S.game).game || {}, y0 = +String(G.startDate || '2025-09-01').slice(0, 4), x = /^(\d{1,2})-(\d{1,2})$/.exec(m || ''); return x ? (+x[1] >= 9 ? y0 : y0 + 1) + '-' + ('0' + x[1]).slice(-2) + '-' + ('0' + x[2]).slice(-2) : ''; }
  function placeDate(game, k, pl) {
    var it = pl.kind !== 'base' && A.getItem(game, pl.id), fld = it && it.fromISO ? 'fromISO' : 'dateISO';
    var v0 = it ? it[fld] || '' : isoOf(pl.md);
    A.ask(clueText(k) + '從哪天開始看得到', [{ key: 'd', label: (it ? (fld === 'fromISO' ? '這則內容從哪天出現' : '這則內容的日期') : pl.label + '從哪天出現') + (pl.evDate ? '（行程本身是 ' + pl.evDate + '）' : ''), type: 'date', past: true, value: v0 }], '改').then(function (v) {
      if (!v || !v.d || v.d === v0) return;
      if (it) { var x = A.clone(it); x[fld] = v.d; A.updateItem(game, x); A.toast('改好了（存成草稿）'); refreshRefs(); return; }
      var path = pl.jp.concat(pl.dk === 'ifdate' ? ['if', 'date'] : ['from']);
      window.SORT_STORY.setData(game, [{ path: path, value: v.d.slice(5) }], '覺醒線索日期（' + clueText(k) + '）').then(function (ok) { if (ok) { A.toast('改好了（存成草稿）'); refreshRefs(); } });
    });
  }

  /* ---------------- 覺醒線索放在哪：拿掉、換地方 ---------------- */
  function clueText(k) { var m = /^(m\d)_(\d+)$/.exec(k), c = m && cast(S.game).filter(function (x) { return x.id === m[1]; })[0]; return c ? c.name + '的第 ' + m[2] + ' 個線索' : '這個線索'; }
  function refreshRefs() { cur.refsFor = null; cur.refs = null; render(); }
  function removePlace(game, k, pl) {
    if (pl.kind === 'item' || pl.kind === 'msg') {
      var it = A.clone(A.getItem(game, pl.id)); if (!it) return Promise.resolve(false);
      if (pl.kind === 'item') { it.raw = Object.assign({}, it.raw); if (it.raw.clue === k) delete it.raw.clue; }
      else { var m = it.messages[pl.mi]; if (m) { m.raw = Object.assign({}, m.raw); if (m.raw.clue === k) delete m.raw.clue; } }
      A.updateItem(game, it); return Promise.resolve(true);
    }
    if (pl.kind === 'base' && window.SORT_STORY) return window.SORT_STORY.removeBaseClue(game, pl.path, k, pl.n);
    return Promise.resolve(false);
  }
  // 遊戲原本的內容：先選哪一類（行事曆、哪個帳號、哪個聊天室），再選哪一則
  function pickBase(game, k) {
    return window.SORT_STORY.baseTargets(game).then(function (ts) {
      var groups = []; ts.forEach(function (t) { if (groups.indexOf(t.group) < 0) groups.push(t.group); });
      return A.menu('遊戲原本的哪裡？', groups.map(function (g) { return { label: g, value: g, hint: ts.filter(function (t) { return t.group === g; }).length + ' 則' }; })).then(function (g) {
        if (!g) return null;
        var list = ts.filter(function (t) { return t.group === g; });
        return A.menu(g + '：放在哪一則？', list.map(function (t, i) { return { label: t.label || '（沒有文字）', value: String(i), hint: t.clue ? (t.clue === k ? '（已經是這個線索）' : '（現在是' + clueText(t.clue) + '，會換掉）') : '' }; })).then(function (i) { return i == null ? null : { base: list[+i] }; });
      });
    });
  }
  function placeBase(game, k, t) {
    var old = ((cur.refs && cur.refs.clues[k]) || { places: [] }).places.filter(function (x) { return !x.noDel && !(x.kind === 'base' && x.label && t.label && x.path === 'js/data.js' && false); });
    return (old.length ? A.menu('原本放的地方（' + old.map(function (x) { return x.label; }).join('、') + '）要拿掉嗎？', [{ label: '換過來（原本的拿掉）', value: 'move' }, { label: '多加一個地方（兩邊都算）', value: 'add' }]) : Promise.resolve('add')).then(function (how) {
      if (!how) return;
      var chain = Promise.resolve(true);
      if (how === 'move') old.forEach(function (pl) { chain = chain.then(function () { return removePlace(game, k, pl); }); });
      return chain.then(function () { return window.SORT_STORY.putBaseClue(game, t, k); }).then(function (ok) { if (ok) { A.toast(how === 'move' ? '換好了（存成草稿）' : '加好了（存成草稿）'); refreshRefs(); } });
    });
  }
  function addPlace(game, k) {
    var items = A.working(game), apps = ['ig', 'x', 'photos', 'notes'].filter(function (a) { return items.some(function (it) { return it.app === a; }); });
    var clueOf = function (it) { return (it.raw || {}).clue; };
    A.menu('把' + clueText(k) + '放在哪裡？', apps.map(function (a) { return { label: (A.APPS[a] || {}).full || a, value: a, hint: '你在 SORT 管理的內容・' + items.filter(function (it) { return it.app === a; }).length + ' 則' }; })
      .concat([{ label: '遊戲原本的內容', value: '__base' }])).then(function (app) {
      if (!app) return;
      if (app === '__base') return pickBase(game, k);
      var list = items.filter(function (it) { return it.app === app && it.status !== 'trash'; });
      return A.menu('放在哪一則？（玩家看到就算找到）', list.map(function (it) {
        var o = clueOf(it); return { label: A.itemLabel(game, it), value: it.id, hint: (it.dateISO ? it.dateISO.slice(5).replace('-', '/') + ' ' : '') + (o ? (o === k ? '（已經是這個線索）' : '（現在是' + clueText(o) + '，會換掉）') : '') };
      })).then(function (id) {
        if (!id) return;
        return { id: id };
      });
    }).then(function (t) {
      if (!t) return;
      if (t.base) return placeBase(game, k, t.base);
      var old = ((cur.refs && cur.refs.clues[k]) || { places: [] }).places.filter(function (x) { return !x.noDel && !(x.id === t.id && (x.mi == null ? t.mi == null : x.mi === t.mi)); });
      return (old.length ? A.menu('原本放的地方（' + old.map(function (x) { return x.label; }).join('、') + '）要拿掉嗎？', [{ label: '換過來（原本的拿掉）', value: 'move' }, { label: '多加一個地方（兩邊都算）', value: 'add' }]) : Promise.resolve('add')).then(function (how) {
        if (!how) return;
        var it = A.clone(A.getItem(game, t.id));
        if (t.mi == null) it.raw = Object.assign({}, it.raw, { clue: k });
        else { var m = it.messages[t.mi]; m.raw = Object.assign({}, m.raw, { clue: k }); }
        A.updateItem(game, it);
        var chain = Promise.resolve();
        if (how === 'move') old.forEach(function (pl) { chain = chain.then(function () { return removePlace(game, k, pl); }); });
        return chain.then(function () { A.toast(how === 'move' ? '換好了（存成草稿）' : '加好了（存成草稿）'); refreshRefs(); });
      });
    });
  }

  /* ---------------- 操作 ---------------- */
  wrap && wrap.addEventListener('input', function (e) {
    var t = e.target, f = t.dataset && t.dataset.nf; if (!f || !cur.page) return;
    if (t.tagName === 'TEXTAREA') fit(t);
    edit(S.game, cur.page, function (p) {
      if (f === 'title') p.title = t.value;
      else if (f === 'body') p.body = t.value;
      else { p.fields = p.fields || {}; if (t.value) p.fields[f] = t.value; else delete p.fields[f]; }
    });
    var it = wrap.querySelector('.nt-item.on small'); if (it && f !== 'title') it.textContent = '剛剛改過';
    if (f === 'title') { var b = wrap.querySelector('.nt-item.on b'); if (b) b.textContent = t.value || '（沒有標題）'; }
  });
  wrap && wrap.addEventListener('input', function (e) { if (e.target.id === 'nt-q') { cur.q = e.target.value; paintFind(); } });
  wrap && wrap.addEventListener('change', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-nt-only')) { cur.onlyChanged = e.target.checked; var pg = wrap.querySelector('.nt-page[data-sec]'); if (pg) paintOnlyChanged(pg); } });
  wrap && wrap.addEventListener('input', function (e) { var t = e.target; if (t.dataset && t.dataset.ce === 'txt') { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; ceChange(t); } });
  wrap && wrap.addEventListener('change', function (e) {   // 開放進度：關掉試玩版 → 日期不能選；打開 → 預設上次的日期
    var t = e.target, d = t.dataset && t.dataset.tr === 'on' && wrap.querySelector('[data-tr="last"]'); if (!d) return;
    d.disabled = !t.checked;
    if (t.checked && !d.value) d.value = d.min;
  });
  wrap && wrap.addEventListener('change', function (e) { var t = e.target; if (t.dataset && t.dataset.ce && t.dataset.ce !== 'txt') ceChange(t); });
  wrap && wrap.addEventListener('toggle', function (e) { var d = e.target; if (d.classList && d.classList.contains('nt-card') && d.open && d.dataset.cast) { cur.openCast = d.dataset.cast; grow(); } }, true);
  wrap && wrap.addEventListener('click', function (e) {
    var b = e.target.closest('[data-nt]'); if (!b) return;
    var a = b.dataset.nt, game = S.game;
    if (a === 'open') { cur.page = b.dataset.id; cur.openCast = null; cur.focusFi = b.dataset.fi != null ? +b.dataset.fi : null; addRecent(game, cur.page); render(); if (cur.focusFi == null) window.scrollTo(0, 0); return; }
    if (a === 'pin') { var ps = pins(game), ix = ps.indexOf(cur.page); if (ix >= 0) ps.splice(ix, 1); else ps.unshift(cur.page); LS.set('setPins_' + game, ps.slice(0, 8)); A.toast(ix >= 0 ? '從常用拿掉了' : '釘到設定首頁的「常用」了'); render(); return; }
    if (a === 'phelp') { cur.helpOpen = cur.helpOpen === cur.page ? null : cur.page; render(); return; }
    if (a === 'toc') { var hs = wrap.querySelectorAll('.gs > .nt-box > .nt-st-h'), t = hs[+b.dataset.i]; if (t) { var bx2 = t.parentNode; bx2.classList.remove('gs-flash'); void bx2.offsetWidth; bx2.classList.add('gs-flash'); var tb = document.getElementById('nt-toc'), pv = wrap.querySelector('.gs-look-pv'), off = (pv ? pv.offsetHeight : (tb ? tb.offsetHeight + 53 : 100)) + 8; var sc = t.closest('.nt-main, .nt-body') ; window.scrollTo(0, window.scrollY + t.getBoundingClientRect().top - off); if (sc && sc.scrollHeight > sc.clientHeight) sc.scrollTop += t.getBoundingClientRect().top - off; } return; }
    if (a === 'mode') { var mb = document.querySelector('[data-mode=' + b.dataset.m + ']'); if (mb) mb.click(); if (b.dataset.m === 'sim' && window.SORT_SIM && window.SORT_SIM.home) window.SORT_SIM.home(); return; }
    if (a === 'sendlog') { A.showHistory(S.game); return; }
    if (a === 'back') { cur.page = null; render(); return; }
    if (a === 'go') { A.go(b.dataset.go); return; }
    if (a === 'cluedel') {
      var k0 = b.dataset.k, pl = cur.refs && cur.refs.clues[k0] && cur.refs.clues[k0].places[+b.dataset.pi]; if (!pl) return;
      A.confirmPop((/^「/.test(pl.label) ? pl.label : '「' + pl.label + '」') + ' 不再是' + clueText(k0) + '？\n（存成草稿，按「送出」後遊戲裡才會改）', '拿掉', true).then(function (ok) {
        if (!ok) return;
        removePlace(game, k0, pl).then(function (done) { if (done) { A.toast('拿掉了'); refreshRefs(); } });
      });
      return;
    }
    if (a === 'clueadd') { addPlace(game, b.dataset.k); return; }
    if (a === 'cluedate') { var kd = b.dataset.k, pd = cur.refs && cur.refs.clues[kd] && cur.refs.clues[kd].places[+b.dataset.pi]; if (pd) placeDate(game, kd, pd); return; }
    if (a === 'ceadd' || a === 'cedel' || a === 'ceup') {
      var ck = b.dataset.k, cd = ceOf(ck), ckind = ceKind(cd), ss = ceSteps(cd), ci = +b.dataset.i;
      if (a === 'ceadd') {
        var me = b.dataset.who === 'me';
        ss.push(ckind === 'chat' ? (me ? { choices: [{ text: '' }] } : { text: '' }) : me ? { me: '' } : { user: ((igAccounts().filter(function (x) { return x.cast === memberOf(ck); })[0]) || igAccounts()[0] || {}).u || '', text: '' });
      } else if (a === 'cedel') ss.splice(ci, 1);
      else if (ci > 0) { var tmp = ss[ci - 1]; ss[ci - 1] = ss[ci]; ss[ci] = tmp; }
      render();
      if (a === 'ceadd') { var ts = wrap.querySelectorAll('.nt-ce[data-ck="' + ck + '"] .nt-ce-t'); if (ts.length) ts[ts.length - 1].focus(); }
      return;
    }
    if (a === 'ceplay') { cePlay(b.dataset.k); return; }
    if (a === 'cecancel') { delete cur.ce[b.dataset.k]; render(); return; }
    if (a === 'cesave') {
      var sk = b.dataset.k, sd = A.clone(ceOf(sk));
      // 空白的句子不存
      ['chat', 'comment'].forEach(function (x) { if (sd[x] && sd[x].steps) sd[x].steps = sd[x].steps.filter(function (st) { var r = stepRow(x, st); return r.who === 'other' || String(r.text || '').trim(); }); });
      window.SORT_STORY.setData(game, [{ path: ['clues', sk], value: sd, pretty: true }], '覺醒線索（' + clueText(sk) + '）').then(function (ok) {
        if (ok) { delete cur.ce[sk]; A.toast('存成草稿了，按「送出」後遊戲照這個跑'); refreshRefs(); }
      });
      return;
    }
    if (a === 'comboall') { var y1 = window.scrollY; cur.comboAll = true; paintYear(game); setTimeout(function () { window.scrollTo(0, y1); }, 0); return; }
    if (a === 'combo') { var y0 = window.scrollY; cur.comboAll = false; cur.comboOpen = cur.comboOpen === b.dataset.k ? null : b.dataset.k; paintYear(game); setTimeout(function () { window.scrollTo(0, y0); }, 0); return; }
    if (a === 'shot') { if (b.dataset.id && window.SORT_SIM) window.SORT_SIM.openItem(b.dataset.id); else A.toast('遊戲原本的照片：在手機的相簿裡看'); return; }
    if (a === 'untagged') { if (window.SORT_SIM && window.SORT_SIM.photoSelect) window.SORT_SIM.photoSelect(); return; }
    if (a === 'trialsave') {
      var g = trialCfg(); if (!g) return;
      var q = function (k) { return wrap.querySelector('[data-tr="' + k + '"]'); };
      var on = q('on').checked, lastISO = q('last').value, tt = g.trialText || {}, ed = [];
      var title = q('title').value.trim(), text = q('text').value.replace(/\s+$/, '');
      if (on && !lastISO) { A.toast('請選玩得到的最後一天'); return; }
      var end = on ? mdShift(lastISO.slice(5), 1, g.startDate) : '';
      if (on && end !== g.trialEnd) {   // 文字裡的舊日期換成新的（沒有舊日期 → 換掉第一個「N 月 N 日」）
        if (g.trialEnd && text.indexOf(cnDay(g.trialEnd)) >= 0) text = text.split(cnDay(g.trialEnd)).join(cnDay(end));
        else text = text.replace(/\d{1,2} 月 \d{1,2} 日/, cnDay(end));
      }
      if (end !== (g.trialEnd || '')) ed.push({ path: ['game', 'trialEnd'], value: end });   // 空的 = 全部開放（遊戲裡 trialEnd 空的就不擋）
      if (title !== (tt.title || '') && (title || tt.title)) ed.push({ path: ['game', 'trialText', 'title'], value: title });
      if (text !== (tt.text || '') && (text || tt.text)) ed.push({ path: ['game', 'trialText', 'text'], value: text });
      if (!ed.length) { A.toast('沒有改到'); return; }
      window.SORT_STORY.setData(game, ed, '開放進度').then(function (ok) { if (ok) { A.toast(on ? '存成草稿了：開放到 ' + md(lastISO.slice(5)) + '，按「送出」後遊戲照這個' : '存成草稿了：全部開放，按「送出」後生效'); refreshRefs(); render(); } });
      return;
    }
    if (a === 'numsave') {
      var edits = [];
      wrap.querySelectorAll('[data-numi]').forEach(function (inp) {
        var n = cur.nums[+inp.dataset.numi], v = inp.value.trim(); if (v === '' || +v === +n[2]) return;
        edits.push({ path: n[1], value: n[4] === 'pct' ? +v / 100 : +v });
      });
      if (!edits.length) { A.toast('沒有改到數字'); return; }
      window.SORT_STORY.setData(game, edits, '遊戲數字').then(function (ok) { if (ok) { A.toast('存成草稿了，按「送出」後遊戲照新的數字算'); refreshRefs(); } });
      return;
    }
    if (a === 'cell') { cur.openCast = b.dataset.cast; render(); var el = document.getElementById('nt-st-' + b.dataset.cast + '-' + b.dataset.i); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); var t = el.querySelector('textarea'); if (t) setTimeout(function () { t.focus({ preventScroll: true }); }, 350); } return; }
    if (a === 'add') {
      A.ask('新增一頁', [{ key: 'title', label: '標題', value: '', placeholder: '例：角色設定、伏筆清單' }], '新增').then(function (v) {
        if (!v) return;
        var n = get(game), id = 'p' + A.uid();
        n.pages.push({ id: id, kind: 'text', title: (v.title || '').trim() || '新的一頁', body: '', updated: now(), hist: [] });
        put(game, n); later(game); cur.page = id; render();
      });
      return;
    }
    if (a === 'more') {
      var p = page(game, cur.page), n0 = get(game), idx = n0.pages.indexOf(p);
      A.menu(p.title, [
        idx > 0 ? { label: '往上移', value: 'up' } : null,
        idx < n0.pages.length - 1 ? { label: '往下移', value: 'down' } : null,
        { label: '刪除這一頁', value: 'del', danger: true }
      ].filter(Boolean)).then(function (v) {
        var n = get(game), i = n.pages.map(function (x) { return x.id; }).indexOf(cur.page);
        if (v === 'up' || v === 'down') { var j = v === 'up' ? i - 1 : i + 1, x = n.pages[i]; n.pages[i] = n.pages[j]; n.pages[j] = x; n.pages[j].updated = n.pages[j].updated || 1; put(game, n); later(game); render(); }
        if (v === 'del') A.confirmPop('刪除「' + p.title + '」？（別台裝置也會一起刪掉）', '刪除', true).then(function (ok) {
          if (!ok) return;
          var n2 = get(game); n2.pages = n2.pages.filter(function (x) { return x.id !== cur.page; }); n2.removed = n2.removed || {}; n2.removed[cur.page] = now();
          put(game, n2); later(game); cur.page = null; render(); A.toast('已刪除');
        });
      });
      return;
    }
    if (a === 'hview' || a === 'hback') {
      var pg = page(game, cur.page), h = pg.hist[+b.dataset.i];
      if (a === 'hview') {
        var txt = (h.title !== pg.title ? '標題：' + h.title + '\n\n' : '') + (h.body || '') + Object.keys(h.fields || {}).sort().map(function (k) {
          var c = cast(game).filter(function (x) { return x.id === k.split('.')[0]; })[0], s = +k.split('.')[1];
          return '\n\n【' + (c ? c.name : '') + (s ? '・第 ' + s + ' 階段' : '・整體') + '】\n' + h.fields[k];
        }).join('');
        A.sheetPop(when(h.at) + ' 的版本', '<div class="nt-view"><pre>' + esc(txt.trim() || '（空白）') + '</pre></div>', '換回這個版本', '關閉').then(function (ok) { if (ok) b.dataset.nt = 'hback', b.click(); });
        return;
      }
      A.confirmPop('換回 ' + when(h.at) + ' 的版本？（現在的內容會放進「以前的版本」）', '換回去').then(function (ok) {
        if (!ok) return;
        edit(game, cur.page, function (p) { p.hist.unshift(snap(p)); p.histAt = now(); p.title = h.title; p.body = h.body; p.fields = A.clone(h.fields || {}); });
        render(); A.toast('已換回去');
      });
    }
  });
  A.onChange(function (w) {
    if (w === 'mode' || w === 'game') { if (w === 'game') { cur.page = null; cur.refs = null; cur.refsFor = null; cur.ce = {}; } if (S.mode === 'notes') { render(); sync(S.game, true); } }
    if (w === 'load' && S.mode === 'notes') { cur.refsFor = null; render(); }
  });
  document.addEventListener('visibilitychange', function () { if (S.game && S.mode === 'notes') { if (document.visibilityState === 'visible') sync(S.game, true); else if (timer) sync(S.game, true); } });
  // 打開某一頁（例如 'set:cast'）：切到設定分頁
  function open(id) { cur.page = id; var tab = document.querySelector('#mode-tabs [data-mode="notes"]'); if (S.mode !== 'notes' && tab) tab.click(); else render(); window.scrollTo(0, 0); }
  window.SORT_NOTES = { open: open, render: render, sync: sync, get: get, sceneNote: sceneNote, setSceneNote: setSceneNote, sceneDone: sceneDone, setSceneDone: setSceneDone, _merge: merge };
  if (S.mode === 'notes') setTimeout(function () { render(); sync(S.game, true); }, 0);
})();
