/* 照片草稿庫（上方「草稿庫」分頁）：只存在 SORT、不會進遊戲
 *   一張照片／影片 = 一筆 { app: 'lib', status: 'draft', images: [路徑], dateISO, timeHM, raw: { duration }, posters }
 *   放進來：直接上傳；或把貼文、相簿、KakaoTalk 訊息裡的照片「移到草稿庫」（移動，不是複製）
 *   拿出去：點照片打勾（可以複選）→ 移到 新的 IG／X 貼文、相簿、現有貼文、IG 限時動態、KakaoTalk 訊息 */
(function () {
  'use strict';
  var A = window.SORT, S = A.S, esc = A.esc;
  var wrap = document.getElementById('lib-wrap');
  var sel = {};   // 打勾的：{ id: 1 }
  var VID_RE = /\.(mp4|mov|webm|m4v)(#|\?|$)/i;

  function SIM() { return window.SORT_SIM || {}; }
  function list(game) {
    return A.libItems(game).slice().sort(function (a, b) { return (b.created || 0) - (a.created || 0); });
  }
  function isVid(p) { return VID_RE.test(p || ''); }
  function posterOf(game, it, p) {
    var pp = A.posterPath(p);
    if (S.blobs[pp] || (it && (it.posters || []).indexOf(pp) >= 0)) return A.imgUrl(game, pp);
    return '';
  }
  function thumbHTML(game, it, p) {
    if (isVid(p)) {
      var po = posterOf(game, it, p);
      return po ? '<img src="' + esc(po) + '" alt="" loading="lazy">' : '<video src="' + esc(A.vidLazy(game, p)) + '#t=0.1" muted playsinline preload="metadata"></video>';
    }
    return '<img src="' + esc(A.thumbUrl(game, p) || A.imgUrl(game, p)) + '" alt="" loading="lazy" onerror="if(this.dataset.f!=1){this.dataset.f=1;this.src=\'' + esc(A.imgUrl(game, p)) + '\'}">';
  }
  function durText(it) { var d = +((it.raw || {}).duration || 0); return d ? Math.floor(d / 60) + ':' + A.pad(Math.round(d % 60)) : ''; }

  /* ---------------- 畫面 ---------------- */
  function render() {
    if (!wrap || S.mode !== 'lib') return;
    var game = S.game, g = S.g[game];
    if (!g || g.state !== 'ready') { wrap.innerHTML = '<div class="lib"><div class="empty">讀取中…</div></div>'; return; }
    var L = list(game), ids = {}; L.forEach(function (it) { ids[it.id] = 1; });
    Object.keys(sel).forEach(function (id) { if (!ids[id]) delete sel[id]; });
    var n = Object.keys(sel).length, nv = L.filter(function (it) { return isVid((it.images || [])[0]); }).length;
    var F = { all: L, photo: L.filter(function (it) { return !isVid((it.images || [])[0]); }), video: L.filter(function (it) { return isVid((it.images || [])[0]); }),
      dirty: L.filter(function (it) { return A.isDirty(game, it.id); }), old: L.filter(function (it) { return it.created && Date.now() - it.created > 30 * 864e5; }) };
    if (!F[filt]) filt = 'all';
    var V = F[filt], tot = sizeOf(game, L);
    wrap.innerHTML = '<div class="lib' + (n ? ' has-sel' : '') + '">' +
      '<div class="lib-head"><div><b>草稿庫</b><small>' + L.length + ' 個' + (L.length ? '（照片 ' + (L.length - nv) + '・影片 ' + nv + '）' : '') + (tot ? '・共 ' + tot : '') + '</small></div>' +
        '<button class="btn" data-lib="up">＋ 上傳</button></div>' +
      (L.length ? '<div class="lib-chips">' + [['all', '全部'], ['photo', '照片'], ['video', '影片'], ['dirty', '還沒送出'], ['old', '放超過一個月']].filter(function (c) { return c[0] === 'all' || F[c[0]].length; }).map(function (c) {
          return '<button class="lib-chip' + (filt === c[0] ? ' on' : '') + '" data-lib="f" data-f="' + c[0] + '">' + c[1] + ' <small>' + F[c[0]].length + '</small></button>';
        }).join('') + '</div>' +
        '<p class="lib-help">只存在 SORT，不會進遊戲。點照片打勾 → 下面「移到…」。</p>' +
        '<div class="lib-grid">' + V.map(function (it) {
          var p = (it.images || [])[0] || '';
          return '<div class="lib-cell' + (sel[it.id] ? ' on' : '') + '" data-lib-id="' + esc(it.id) + '">' + thumbHTML(game, it, p) +
            '<span class="lib-ck">' + (sel[it.id] ? '✓' : '') + '</span>' +
            (isVid(p) ? '<span class="lib-vid">▶ ' + esc(durText(it)) + '</span>' : '') +
            (A.isDirty(game, it.id) ? '<span class="lib-dirty">未送出</span>' : '') +
            '<button class="lib-zoom" data-lib-zoom="' + esc(it.id) + '" aria-label="放大">⤢</button></div>';
        }).join('') + '</div>'
      : '<div class="lib-empty"><p>草稿庫是空的</p><p class="lib-help">按右上角「＋ 上傳」放照片進來；或在手機裡長按貼文、相簿的照片 →「照片移到草稿庫」。</p></div>') +
      (n ? '<div class="lib-bar"><button class="lib-bx" data-lib="none" aria-label="取消選取">✕</button><span>已選 ' + n + ' 個</span>' +
        '<button class="lib-bb" data-lib="all">' + (V.every(function (x) { return sel[x.id]; }) ? '取消全選' : '全選') + '</button>' +
        '<button class="lib-bb danger" data-lib="del">刪除</button>' +
        '<button class="lib-bb main" data-lib="move">移到…</button></div>' : '') +
      '</div>';
  }
  // 總大小：還沒送出的看檔案本身，送出過的看 GitHub 上的大小（健檢頁的資料，抓過一次就記著）
  var sizes = {};
  function sizeOf(game, L) {
    var t = 0, known = 0, all = 0, G = window.SORT_GRAPH;
    L.forEach(function (it) { (it.images || []).forEach(function (p) { all++; var b = S.blobs && S.blobs[p], sz = b && b.blob ? b.blob.size : (sizes[game] || {})[p]; if (sz != null) { t += sz; known++; } }); });
    if (!sizes[game] && G && G.filesCheck) { sizes[game] = {}; G.filesCheck(game).then(function (r) { sizes[game] = r.have || {}; render(); }, function () {}); }
    return known && known === all ? (G && G.mb ? G.mb(t) : Math.round(t / 1e5) / 10 + ' MB') : '';
  }
  var filt = 'all';

  function vis(game) { return [].slice.call(wrap.querySelectorAll('[data-lib-id]')).map(function (el) { return A.getItem(game, el.getAttribute('data-lib-id')); }).filter(Boolean); }
  /* ---------------- 上傳 ---------------- */
  function upload() {
    var game = S.game;
    A.pickMedia(game, A.uid(), { video: true }).then(function (ms) {
      if (!ms.length) return;
      ms.forEach(function (m) {
        var it = { id: A.uid(), app: 'lib', status: 'draft', images: [m.path], dateISO: m.dateISO || '', timeHM: m.timeHM || '' };
        if (m.video && m.duration) it.raw = { duration: m.duration };
        A.updateItem(game, A.finalize(it, game), true);
      });
      A.changed('item');
      A.toast('已放進草稿庫 ' + ms.length + ' 張（送出後別台裝置也看得到）', 3000);
    });
  }

  /* ---------------- 放進草稿庫（從別的地方移過來）---------------- */
  // entries：[{ path, dateISO, timeHM, duration, poster }]（poster = 已送出的影片封面路徑）
  function addEntries(game, entries) {
    entries.forEach(function (e) {
      var it = { id: A.uid(), app: 'lib', status: 'draft', images: [e.path], dateISO: e.dateISO || '', timeHM: e.timeHM || '' };
      if (e.duration) it.raw = { duration: e.duration };
      if (e.poster) it.posters = [e.poster];
      A.updateItem(game, A.finalize(it, game), true);
    });
  }
  // 選照片（有縮圖、可以複選）：回傳選了第幾張 [i…]；只有一張就直接回傳 [0]
  function pickIdx(game, it, title) {
    var ps = it.images || [];
    if (ps.length <= 1) return Promise.resolve(ps.length ? [0] : []);
    var picked = {};
    var p = A.sheetPop(title, '<div class="lib-pick">' + ps.map(function (src, i) {
      return '<label class="lib-pcell"><input type="checkbox" data-lib-pick="' + i + '">' + thumbHTML(game, it, src) + '<span>' + (i + 1) + '</span></label>';
    }).join('') + '</div><div class="lib-pick-all"><button type="button" class="btn ghost small" data-lib-pickall>全選</button></div>', '移到草稿庫', '取消');
    var pop = document.getElementById('pop');
    function onCh(e) { var b = e.target.closest && e.target.closest('[data-lib-pick]'); if (b) picked[b.getAttribute('data-lib-pick')] = b.checked; }
    function onClick(e) {
      if (e.target.closest && e.target.closest('[data-lib-pickall]')) pop.querySelectorAll('[data-lib-pick]').forEach(function (b) { b.checked = true; picked[b.getAttribute('data-lib-pick')] = true; });
    }
    pop.addEventListener('change', onCh); pop.addEventListener('click', onClick, true);
    return p.then(function (ok) {
      pop.removeEventListener('change', onCh); pop.removeEventListener('click', onClick, true);
      if (!ok) return null;
      return Object.keys(picked).filter(function (k) { return picked[k]; }).map(Number).sort(function (a, b) { return a - b; });
    });
  }
  // 把一筆（IG、X、相簿）裡的第 idx 張移到草稿庫；那筆一張照片都不剩 → 相簿那筆刪掉、貼文改成草稿
  function takeFromItem(game, id, idx) {
    var it = A.getItem(game, id); if (!it || !idx.length) return null;
    var ps = it.images || [], posters = it.posters || [], dur = (it.raw || {}).duration;
    var take = idx.map(function (i) { return ps[i]; }).filter(Boolean);
    addEntries(game, take.map(function (p) {
      var pp = A.posterPath(p);
      return { path: p, dateISO: it.dateISO, timeHM: it.timeHM, duration: isVid(p) && ps.length === 1 ? dur : 0, poster: isVid(p) && posters.indexOf(pp) >= 0 ? pp : '' };
    }));
    var x = A.clone(it), left = ps.filter(function (p, i) { return idx.indexOf(i) < 0; });
    x.images = left;
    x.posters = posters.filter(function (pp) { return left.some(function (p) { return A.posterPath(p) === pp; }); });
    var how = '';
    if (!left.length && it.app === 'photos') { A.removeItem(game, id); how = '相簿裡那張拿掉了'; }
    else {
      if (!left.length && (it.app === 'ig' || (it.app === 'x' && !(it.text || '').trim())) && x.status !== 'draft') { x.status = 'draft'; how = '貼文沒有照片了，先改成草稿'; }
      A.updateItem(game, A.finalize(x, game), true);
    }
    return { n: take.length, how: how };
  }
  function fromItem(game, id) {
    var it = A.getItem(game, id);
    if (!it || !(it.images || []).length) { A.toast('這一筆沒有照片'); return; }
    pickIdx(game, it, '哪幾張移到草稿庫？').then(function (idx) {
      if (!idx) return;
      if (!idx.length) { A.toast('沒有選照片'); return; }
      var r = takeFromItem(game, id, idx);
      if (!r) return;
      A.changed('item');
      A.toast('已移到草稿庫 ' + r.n + ' 張' + (r.how ? '；' + r.how : ''), 3500);
    });
  }
  // 相簿多選：{ 那筆的id: [第幾張…] }
  function fromItems(game, map) {
    var n = 0;
    Object.keys(map).forEach(function (id) { var r = takeFromItem(game, id, map[id]); if (r) n += r.n; });
    A.changed('item');
    return n;
  }

  /* ---------------- 拿出去：移到… ---------------- */
  function picked(game) { return list(game).filter(function (it) { return sel[it.id]; }).reverse(); }   // 照放進來的順序（舊的在前）
  function pathsOf(L) { return L.map(function (it) { return (it.images || [])[0]; }).filter(Boolean); }
  function postersFor(L) { var o = []; L.forEach(function (it) { (it.posters || []).forEach(function (p) { o.push(p); }); }); return o; }
  function done(game, L, msg) {
    L.forEach(function (it) { A.removeItem(game, it.id); });
    sel = {};
    A.changed('item');
    if (msg) A.toast(msg, 3500);
  }
  function goItem(id) {
    var s = SIM();
    if (s.goItem) s.goItem(id);
  }
  function moveMenu() {
    var game = S.game, L = picked(game), n = L.length; if (!n) return;
    A.menu('把 ' + n + ' 張移到哪裡？', [
      { label: '新的 IG 貼文', value: 'ig', hint: n > 20 ? '一則最多 20 張（已選 ' + n + ' 張）' : '這 ' + n + ' 張變成一則新貼文' },
      { label: '新的 X 貼文', value: 'x', hint: n > 4 ? '一則最多 4 張（已選 ' + n + ' 張）' : '這 ' + n + ' 張變成一則新貼文' },
      { label: '相簿', value: 'photos' },
      { label: '加到現有的 IG／X 貼文', value: 'post' },
      { label: 'IG 限時動態', value: 'story' },
      { label: 'KakaoTalk 訊息', value: 'kk' }
    ]).then(function (v) {
      if (v === 'ig' || v === 'x') toNewPost(game, L, v);
      if (v === 'photos') toAlbum(game, L);
      if (v === 'post') toPost(game, L);
      if (v === 'kk') toKakao(game, L);
      if (v === 'story') toStory(game, L);
    });
  }
  function pickAcc(app, game) {
    var accs = A.accountsFor(app, game);
    if (!accs.length) { A.toast('遊戲還在讀取，等一下再試'); return Promise.resolve(null); }
    var last = A.LS.get('lastAcc_' + game + '_' + app);
    return A.menu(app === 'ig' ? '用哪個 IG 帳號發？' : '用哪個 X 帳號發？', accs.map(function (a) { return { label: a.name || a.id, value: a.id, hint: '@' + a.id, on: a.id === last }; }));
  }
  function toNewPost(game, L, app) {
    var max = app === 'ig' ? 20 : 4;
    if (L.length > max) { A.toast((app === 'ig' ? 'IG' : 'X') + ' 一則最多 ' + max + ' 張，請少選幾張', 3500); return; }
    pickAcc(app, game).then(function (acc) {
      if (!acc) return;
      A.LS.set('lastAcc_' + game + '_' + app, acc);
      var s = SIM(), id = A.uid();
      var it = { id: id, app: app, status: 'public', account: acc, images: pathsOf(L), posters: postersFor(L),
        dateISO: (s.defISO && s.defISO()) || A.todayISO(), timeHM: (s.defHM && s.defHM()) || '', comments: [] };
      A.updateItem(game, A.finalize(it, game), true);
      done(game, L, '已移到新的' + (app === 'ig' ? ' IG ' : ' X ') + '貼文：點畫面上的內文、時間就能改');
      goItem(id);
    });
  }
  function albums(game) { var SS = window.SORT_STORY, site = SS && SS.dataSite && SS.dataSite(game); return ((site && site.photos) || {}).albums || []; }
  function toAlbum(game, L) {
    var al = albums(game);
    (al.length ? A.menu('放進哪個相簿？', al.map(function (a) { return { label: a.name, value: String(a.id) }; }).concat([{ label: '不放相簿（只在圖庫）', value: '__none' }]))
      : Promise.resolve('__none')).then(function (v) {
      if (!v) return;
      var s = SIM(), last = null;
      L.forEach(function (lib) {
        var p = (lib.images || [])[0], raw = {};
        if (v !== '__none') raw.album = v;
        if ((lib.raw || {}).duration) raw.duration = lib.raw.duration;
        var it = { id: A.uid(), app: 'photos', status: 'public', images: [p], posters: (lib.posters || []).slice(),
          dateISO: lib.dateISO || (s.defISO && s.defISO()) || A.todayISO(), timeHM: lib.timeHM || '', raw: raw };
        A.updateItem(game, A.finalize(it, game), true);
        last = it.id;
      });
      var name = v === '__none' ? '' : (al.filter(function (a) { return String(a.id) === v; })[0] || {}).name;
      done(game, L, '已移到相簿' + (name ? '「' + name + '」' : '') + ' ' + L.length + ' 張；日期是拍攝時間，可以在相簿裡改');
      if (last) goItem(last);
    });
  }
  function toPost(game, L) {
    var posts = A.working(game).filter(function (it) { return (it.app === 'ig' || it.app === 'x') && it.status !== 'trash'; })
      .sort(function (a, b) { var x = (b.dateISO || '') + (b.timeHM || ''), y = (a.dateISO || '') + (a.timeHM || ''); return x < y ? -1 : x > y ? 1 : 0; });
    if (!posts.length) { A.toast('還沒有 SORT 的 IG／X 貼文'); return; }
    A.menu('加到哪一則？', posts.slice(0, 80).map(function (it) {
      var max = it.app === 'ig' ? 20 : 4, have = (it.images || []).length;
      return { label: A.itemLabel(game, it), value: it.id, hint: (it.dateISO ? it.dateISO.slice(5).replace('-', '/') + '・' : '') + '現在 ' + have + ' 張' + (have + L.length > max ? '（最多 ' + max + ' 張，放不下）' : '') + (it.status === 'draft' ? '・草稿' : '') };
    })).then(function (id) {
      if (!id) return;
      var it = A.getItem(game, id), max = it.app === 'ig' ? 20 : 4;
      if ((it.images || []).length + L.length > max) { A.toast((it.app === 'ig' ? 'IG' : 'X') + ' 一則最多 ' + max + ' 張，放不下', 3500); return; }
      var x = A.clone(it);
      x.images = (x.images || []).concat(pathsOf(L));
      x.posters = (x.posters || []).concat(postersFor(L));
      A.updateItem(game, A.finalize(x, game), true);
      done(game, L, '已加到那則貼文（' + x.images.length + ' 張）' + (x.status === 'draft' ? '；那則現在是草稿，要發的話記得改回公開' : ''));
      goItem(id);
    });
  }
  // IG 限時動態：選帳號 → 哪天、幾點發的（js/sim.js 的 storyAdd）→ 存好才從草稿庫拿掉
  function toStory(game, L) {
    var s = SIM();
    if (!s.storyAdd) return;
    pickAcc('ig', game).then(function (acc) {
      if (!acc) return;
      A.LS.set('lastAcc_' + game + '_ig', acc);
      s.storyAdd(acc, pathsOf(L), function () { done(game, L, '已移到 @' + acc + ' 的限時動態（存成草稿）'); });
    });
  }
  function toKakao(game, L) {
    var s = SIM();
    if (!s.composeImages) return;
    var rooms = (s.kkRooms ? s.kkRooms() : []).filter(function (r) { return !r.self; });
    if (!rooms.length) { A.toast('遊戲還在讀取，等一下再試'); return; }
    A.menu('放到哪個聊天室？', rooms.map(function (r) { return { label: r.name + (r.group ? '（群組）' : ''), value: String(r.id) }; })).then(function (room) {
      if (!room) return;
      s.composeImages(room, pathsOf(L), function () { done(game, L, '已移到 KakaoTalk（存成草稿）'); });
    });
  }

  /* ---------------- 點擊 ---------------- */
  if (wrap) wrap.addEventListener('click', function (e) {
    var t = e.target, game = S.game, b;
    if ((b = t.closest('[data-lib-zoom]'))) {
      var it = A.getItem(game, b.getAttribute('data-lib-zoom')); if (!it) return;
      var p = (it.images || [])[0];
      A.sheetPop((it.dateISO ? A.zhDate(it.dateISO) + ' ' : '') + (isVid(p) ? '影片' : '照片'),
        '<div class="lib-big">' + (isVid(p) ? '<video src="' + esc(A.vidLazy(game, p)) + '" controls playsinline></video>' : '<img src="' + esc(A.imgUrl(game, p)) + '" alt="">') + '</div>', '', '關閉');
      return;
    }
    if ((b = t.closest('[data-lib-id]'))) { var id = b.getAttribute('data-lib-id'); if (sel[id]) delete sel[id]; else sel[id] = 1; render(); return; }
    if ((b = t.closest('[data-lib]'))) {
      var a = b.getAttribute('data-lib');
      if (a === 'up') upload();
      if (a === 'f') { filt = b.getAttribute('data-f'); render(); }
      if (a === 'none') { sel = {}; render(); }
      if (a === 'all') { var V = vis(game); if (V.every(function (x) { return sel[x.id]; })) sel = {}; else V.forEach(function (x) { sel[x.id] = 1; }); render(); }
      if (a === 'move') moveMenu();
      if (a === 'del') {
        var P = picked(game);
        A.confirmPop('把這 ' + P.length + ' 張從草稿庫刪掉？（送出後照片檔也會刪除）', '刪除', true).then(function (ok) { if (ok) done(game, P, '刪掉了'); });
      }
    }
  });
  A.onChange(function (w) {
    if (w === 'game') sel = {};
    if (S.mode === 'lib') render();
  });
  /* ---------------- 選照片之前：先問要不要用草稿庫的照片 ----------------
   *   草稿庫有照片 → 列出來勾選（用了就從草稿庫拿掉，跟「移到…」一樣是移動）；也可以按「從手機選」
   *   回傳 Promise：[路徑]（用草稿庫的）、'phone'（從手機選）、null（取消）、undefined（草稿庫沒有照片 → 直接從手機選） */
  // withVideo = 影片也可以選（KakaoTalk、限時動態）；不寫 = 只列照片
  function usable(game, withVideo) { return list(game).filter(function (it) { var p = (it.images || [])[0]; return p && (withVideo || !isVid(p)); }); }
  function choose(game, multiple, withVideo) {
    var L = usable(game, withVideo);   // 跟草稿庫頁一樣：新的在前
    if (!L.length) return Promise.resolve(undefined);
    var picked = {}, what = withVideo ? '照片／影片' : '照片';
    var p = A.sheetPop('要用草稿庫的' + what + '嗎？', '<p class="lib-ask-hint">勾選要用的' + (multiple ? '（可以複選）' : '（一個）') + '；用了會從草稿庫拿掉。沒有要的就按「從手機選」。</p>' +
      '<div class="lib-pick-all"><button type="button" class="btn ghost small" data-pop-val="phone">不用，從手機選' + what + '</button></div>' +
      '<div class="lib-pick">' + L.map(function (it, i) {
        return '<label class="lib-pcell"><input type="checkbox" data-lib-pick="' + i + '">' + thumbHTML(game, it, it.images[0]) + '</label>';
      }).join('') + '</div>', '用勾選的', '取消');
    var pop = document.getElementById('pop');
    function onCh(e) {
      var b = e.target.closest && e.target.closest('[data-lib-pick]'); if (!b) return;
      if (!multiple && b.checked) { picked = {}; pop.querySelectorAll('[data-lib-pick]').forEach(function (x) { if (x !== b) x.checked = false; }); }
      picked[b.getAttribute('data-lib-pick')] = b.checked;
    }
    pop.addEventListener('change', onCh);
    return p.then(function (r) {
      pop.removeEventListener('change', onCh);
      if (r === 'phone') return 'phone';
      if (!r) return null;
      var use = Object.keys(picked).filter(function (k) { return picked[k]; }).map(Number).sort(function (a, b) { return a - b; }).map(function (i) { return L[i]; });
      if (!use.length) { A.toast('沒有勾' + what); return null; }
      use.forEach(function (it) { A.removeItem(game, it.id); });
      A.changed('item');
      return pathsOf(use);
    });
  }
  window.SORT_LIB = { render: render, choose: choose, hasPhotos: function (game, withVideo) { return usable(game, withVideo).length > 0; }, fromItem: fromItem, fromItems: fromItems, addEntries: addEntries, count: function (game) { return A.libItems(game).length; } };
  if (S.mode === 'lib') setTimeout(render, 0);
})();
