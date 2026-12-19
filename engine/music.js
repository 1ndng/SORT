/* PhoneKit 手機引擎：音樂（音樂播放器）
 *   正本在 SORT 的 engine/；遊戲裡的 js/engine/ 是複本（在 SORT 按「更新引擎」才會換）
 *   要先載入 engine/kit.js
 *   #/music          歌曲列表（最上面是最近播放）
 *   #/music/p/id     播放中（封面、進度條、歌詞）
 *   #/music/l/id     播放清單（從清單點歌 = #/music/p/歌id/l/清單id，上一首／下一首照清單的順序）
 *
 * 資料：data.js 的 music
 *   music: {
 *     name: "音樂", sub: "一句副標（可省略）",
 *     tracks: [{ id: "t1", title: "歌名", artist: "歌手", cover: "images/xxx.jpg", src: "audio/xxx.mp3", lyrics: "一行一句的歌詞",
 *                from, until, if（什麼時候出現）, clue: "線索"（播放就找到）, puzzle: { 謎題 }（播放前要解開） }],
 *     playlists: [{ id: "l1", name: "清單名稱", sub: "一句說明", cover: "封面（空白 = 第一首歌的封面）", tracks: ["t1", "t2"],
 *                   from, until, if, clue（打開就找到）, puzzle（打開前要解開） }],
 *     text: { … }
 *   }
 *   播放中：頁面的 <html> 會加上 pk-music-playing（遊戲的背景音樂看到就先停）；離開這個 App 音樂就停
 *   旗標：播放 music_歌曲id；打開播放清單 playlist_清單id */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };

  PK.apps.music = function (host) {
  var K = PK.kit, KEY = host.storeKey ? host.storeKey('music') : 'music';
  var T_DEFAULT = { title: '音樂', sub: '', empty: '還沒有歌曲', back: '資料庫', lyrics: '歌詞', noLyrics: '沒有歌詞', recent: '最近播放', songs: '歌曲', playlists: '播放清單', nSongs: '{n} 首歌', emptyList: '這個清單沒有歌', noFile: '這首歌沒有檔案' };
  var ICON = {
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M11.5 12L21 5.5v13zM2.5 12L12 5.5v13z" fill="currentColor"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M12.5 12L3 5.5v13zM21.5 12L12 5.5v13z" fill="currentColor"/></svg>',
    note: '<svg viewBox="0 0 24 24"><path d="M9 18V6l11-2v12" stroke="currentColor" stroke-width="1.8" fill="none"/><circle cx="6.5" cy="18" r="2.6" fill="currentColor"/><circle cx="17.5" cy="16" r="2.6" fill="currentColor"/></svg>'
  };
  function S() { return host; }
  function DOC() { return host.doc || document; }
  function Mu() { return S().data.music || { tracks: [] }; }
  function esc(s) { return S().esc(s); }
  function T() { var t = K.text(T_DEFAULT, Mu().text); if (Mu().name) t.title = Mu().name; if (Mu().sub != null) t.sub = Mu().sub; return t; }
  function state() { var s = S().load(KEY, null) || {}; s.recent = s.recent || []; return s; }

  K.section(host, 'music');
  K.style(host, 'pk-music-css', [
    '.music-app .app-scroll{background:#fff}',
    '.mu-cv{width:52px;height:52px;border-radius:7px;object-fit:cover;flex:none;background:linear-gradient(135deg,#fa5c7c,#c643fc);color:#fff;display:flex;align-items:center;justify-content:center}.mu-cv svg{width:24px;height:24px}',
    '.mu-row.on .pk-row-t{color:#fa2d48}',
    '.mu-h{font-size:20px;font-weight:700;margin:14px 16px 6px}',
    '.mu-rec{display:flex;gap:12px;overflow-x:auto;padding:0 16px 6px;scrollbar-width:none}.mu-rec::-webkit-scrollbar{display:none}.mu-rec a{flex:none;width:130px;color:#000;text-decoration:none;font-size:13px}.mu-rec .mu-cv{width:130px;height:130px;border-radius:10px}.mu-rec .mu-cv svg{width:44px;height:44px}.mu-rec b{display:block;font-weight:500;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mu-rec span{color:#8a8a8e}',
    '.mu-mini{position:absolute;left:8px;right:8px;bottom:30px;z-index:6;display:flex;align-items:center;gap:10px;background:rgba(245,245,247,.96);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border-radius:14px;padding:8px 12px 8px 8px;box-shadow:0 4px 18px rgba(0,0,0,.18);color:#000;text-decoration:none}',
    '.mu-mini .mu-cv{width:40px;height:40px;border-radius:6px}.mu-mini b{flex:1;font-weight:500;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mu-mini button{width:32px;height:32px;color:#000!important}.mu-mini svg{width:24px;height:24px}',
    '.mu-np{min-height:100%;box-sizing:border-box;padding:56px 26px 40px;color:#fff;background:linear-gradient(170deg,var(--mu-c,#5b4b8a),#1c1726);display:flex;flex-direction:column}',
    '.mu-np .pk-back{color:#fff;align-self:flex-start;margin:-11px 0 -11px -6px}.mu-np .mu-big{width:100%;aspect-ratio:1;border-radius:12px;object-fit:cover;margin:18px 0 22px;box-shadow:0 14px 40px rgba(0,0,0,.4);background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center}.mu-np .mu-big svg{width:90px;height:90px;opacity:.6}',
    '.mu-np h2{margin:0;font-size:21px;font-weight:700}.mu-np h3{margin:2px 0 14px;font-size:17px;font-weight:400;opacity:.7}',
    '.mu-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.25);overflow:hidden;cursor:pointer}.mu-bar i{display:block;height:100%;width:0;background:rgba(255,255,255,.9)}',
    '.mu-tm{display:flex;justify-content:space-between;font-size:11.5px;opacity:.6;margin-top:5px}',
    '.mu-ctl{display:flex;justify-content:center;align-items:center;gap:40px;margin:16px 0}.mu-ctl button{color:#fff!important}.mu-ctl svg{width:34px;height:34px}.mu-ctl .pp svg{width:50px;height:50px}',
    '.mu-pl{padding:8px 16px 4px;text-align:center}.mu-pl .mu-cv{width:200px;height:200px;border-radius:12px;margin:6px auto 12px;box-shadow:0 8px 24px rgba(0,0,0,.15)}.mu-pl .mu-cv svg{width:70px;height:70px}.mu-pl h2{margin:0;font-size:21px;font-weight:700}.mu-pl p{margin:3px 0 0;color:#fa2d48;font-size:16px}.mu-pl small{display:block;color:#8a8a8e;font-size:13px;margin-top:4px}',
    '.mu-ly{margin-top:8px;font-size:19px;font-weight:600;line-height:1.6;white-space:pre-wrap;opacity:.88}.mu-ly small{display:block;font-size:12px;font-weight:500;opacity:.6;margin-bottom:6px;letter-spacing:.5px}'
  ].join('\n'));

  var audio = new Audio(); audio.preload = 'auto';
  var playing = null, cur = null, tick = null, qid = null;   // qid = 從哪個播放清單點進來的（上一首／下一首照清單）
  function tracks() { return (Mu().tracks || []).map(function (t, i) { return Object.assign({ _i: i }, t); }).filter(function (t) { return K.shows(host, t); }); }
  function track(id) { return tracks().filter(function (t) { return String(t.id) === String(id); })[0] || null; }
  function lists() { return (Mu().playlists || []).map(function (l, i) { return Object.assign({ _i: i }, l); }).filter(function (l) { return l && l.id != null && K.shows(host, l); }); }
  function listOf(id) { return lists().filter(function (l) { return String(l.id) === String(id); })[0] || null; }
  function listTracks(l) { return [].concat((l && l.tracks) || []).map(track).filter(Boolean); }
  function queue() { var l = qid != null && listOf(qid); return l ? listTracks(l) : tracks(); }
  function pHash(x) { return '#/music/p/' + encodeURIComponent(x.id) + (qid != null && listOf(qid) ? '/l/' + encodeURIComponent(qid) : ''); }
  function lcover(l, cls) { var f = listTracks(l)[0]; return l.cover ? cover({ cover: l.cover }, cls) : cover(f || {}, cls); }
  function cover(t, cls) { return t.cover ? '<img class="' + cls + '" src="' + esc(t.cover) + '" alt="">' : '<span class="' + cls + '">' + ICON.note + '</span>'; }
  function mark(on) { DOC().documentElement.classList.toggle('pk-music-playing', !!on); }
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function scroll() { return S().$('#music-scroll'); }

  function renderList() {
    var t = T(), list = tracks(), rec = state().recent.map(track).filter(Boolean).slice(0, 8), pls = lists();
    scroll().innerHTML = K.big(t.title, t.sub) +
      (pls.length ? '<div class="mu-h">' + esc(t.playlists) + '</div><div class="mu-rec">' + pls.map(function (l) { return '<a href="#/music/l/' + encodeURIComponent(l.id) + '">' + lcover(l, 'mu-cv') + '<b>' + esc(l.name || '') + (K.locked(host, l) ? ' ' + K.lockIcon : '') + '</b><span>' + esc(l.sub || K.fill(t.nSongs, { n: listTracks(l).length })) + '</span></a>'; }).join('') + '</div>' : '') +
      (rec.length ? '<div class="mu-h">' + esc(t.recent) + '</div><div class="mu-rec">' + rec.map(function (x) { return '<a href="#/music/p/' + encodeURIComponent(x.id) + '">' + cover(x, 'mu-cv') + '<b>' + esc(x.title || '') + '</b><span>' + esc(x.artist || '') + '</span></a>'; }).join('') + '</div>' : '') +
      (list.length ? '<div class="mu-h">' + esc(t.songs) + '</div><div class="pk-list">' + list.map(function (x) {
        return '<a class="pk-row mu-row' + (playing && playing.id === x.id ? ' on' : '') + '" href="#/music/p/' + encodeURIComponent(x.id) + '">' + cover(x, 'mu-cv') +
          '<div class="pk-row-b"><div class="pk-row-t">' + esc(x.title || '') + '</div><div class="pk-row-s">' + esc(x.artist || '') + '</div></div>' + (K.locked(host, x) ? '<span class="pk-lock">' + K.lockIcon + '</span>' : '') + '</a>';
      }).join('') + '</div>' : '<div class="pk-empty">' + esc(t.empty) + '</div>') + '<div style="height:110px"></div>';
    mini();
  }
  function renderPlaylist(l) {
    var t = T(), L = listTracks(l);
    scroll().innerHTML = K.head({ back: '#/music', backLabel: t.title, title: '' }) + '<div class="mu-pl">' + lcover(l, 'mu-cv') + '<h2>' + esc(l.name || '') + '</h2>' + (l.sub ? '<p>' + esc(l.sub) + '</p>' : '') + '<small>' + esc(K.fill(t.nSongs, { n: L.length })) + '</small></div>' +
      (L.length ? '<div class="pk-list">' + L.map(function (x) {
        return '<a class="pk-row mu-row' + (playing && playing.id === x.id ? ' on' : '') + '" href="#/music/p/' + encodeURIComponent(x.id) + '/l/' + encodeURIComponent(l.id) + '">' + cover(x, 'mu-cv') +
          '<div class="pk-row-b"><div class="pk-row-t">' + esc(x.title || '') + '</div><div class="pk-row-s">' + esc(x.artist || '') + '</div></div>' + (K.locked(host, x) ? '<span class="pk-lock">' + K.lockIcon + '</span>' : '') + '</a>';
      }).join('') + '</div>' : '<div class="pk-empty">' + esc(t.emptyList) + '</div>') + '<div style="height:110px"></div>';
    mini();
  }
  function mini() {
    var ov = S().$('#music-overlay'); if (!ov) return;
    ov.innerHTML = playing && !(cur && cur.list === 'tracks') ? '<a class="mu-mini" href="' + pHash(playing) + '">' + cover(playing, 'mu-cv') + '<b>' + esc(playing.title || '') + '</b><button data-mu-pp>' + (audio.paused ? ICON.play : ICON.pause) + '</button></a>' : '';
  }
  function renderNow(x) {
    var t = T(), ql = qid != null && listOf(qid), bk = ql ? '#/music/l/' + encodeURIComponent(qid) : '#/music', bl = ql ? ql.name || t.playlists : t.back;
    scroll().innerHTML = '<div class="mu-np" style="--mu-c:' + esc(x.color || '#5b4b8a') + '"><a class="pk-back" href="' + bk + '" data-pk-back="' + bk + '">' + K.ICON.back + '<span>' + esc(bl) + '</span></a>' +
      cover(x, 'mu-big') + '<h2>' + esc(x.title || '') + '</h2><h3>' + esc(x.artist || '') + '</h3>' +
      '<div class="mu-bar" data-mu-seek><i></i></div><div class="mu-tm"><span class="a">0:00</span><span class="b">' + fmt(audio.duration) + '</span></div>' +
      '<div class="mu-ctl"><button data-mu-step="-1">' + ICON.prev + '</button><button class="pp" data-mu-pp>' + (playing && playing.id === x.id && !audio.paused ? ICON.pause : ICON.play) + '</button><button data-mu-step="1">' + ICON.next + '</button></div>' +
      '<div class="mu-ly"><small>' + esc(t.lyrics) + '</small>' + esc(x.lyrics || t.noLyrics) + '</div></div>';
    paintBar();
  }
  function paintBar() {
    var sc = scroll(), b = sc && sc.querySelector('.mu-bar i'); if (!b) return;
    b.style.width = (audio.duration ? audio.currentTime / audio.duration * 100 : 0) + '%';
    sc.querySelector('.mu-tm .a').textContent = fmt(audio.currentTime);
    sc.querySelector('.mu-tm .b').textContent = fmt(audio.duration);
    var pp = sc.querySelector('.mu-ctl .pp'); if (pp) pp.innerHTML = playing && cur && cur.list === 'tracks' && playing.id === cur.id && !audio.paused ? ICON.pause : ICON.play;
  }
  function play(x) {
    if (!x.src) { S().toast(T().noFile); return; }
    if (!playing || playing.id !== x.id) { audio.src = x.src; playing = x; }
    var p = audio.play(); if (p && p.catch) p.catch(function () {});
    mark(true);
    var s = state(); s.recent = [x.id].concat(s.recent.filter(function (k) { return k !== x.id; })).slice(0, 12); S().save(KEY, s);
    if (host.setFlag) host.setFlag('music_' + x.id);
    if (x.clue) K.clue(host, x.clue);
    clearInterval(tick); tick = setInterval(paintBar, 500);
  }
  function stop() { audio.pause(); mark(false); clearInterval(tick); }
  audio.addEventListener('ended', function () { mark(false); var l = queue(), i = playing ? l.map(function (t) { return t.id; }).indexOf(playing.id) : -1, n = l[i + 1]; if (n && !K.locked(host, n) && cur && cur.list === 'tracks') S().replaceHash(pHash(n)); else paintBar(); });
  audio.addEventListener('loadedmetadata', paintBar);
  if (host.onHash) host.onHash(function () { var h = host.hash ? host.hash() : location.hash; if (String(h || '').indexOf('#/music') !== 0) stop(); });

  function route(parts) {
    parts = parts || [];
    cur = null;
    if (parts[0] === 'l') {
      var pl = listOf(parts[1]);
      if (!pl) { S().replaceHash('#/music'); return; }
      qid = pl.id; cur = { list: 'playlists', i: pl._i, id: pl.id };
      var open = function () { if (host.setFlag) host.setFlag('playlist_' + pl.id); if (pl.clue) K.clue(host, pl.clue); renderPlaylist(pl); };
      if (K.locked(host, pl)) { qid = null; renderList(); K.guard(host, pl, function () { qid = pl.id; open(); }, '#/music'); } else open();
      return;
    }
    if (parts[0] === 'p') {
      qid = parts[2] === 'l' && listOf(parts[3]) ? listOf(parts[3]).id : null;
      var x = track(parts[1]);
      if (!x) { S().replaceHash('#/music'); return; }
      cur = { list: 'tracks', i: x._i, id: x.id };
      var go = function () { renderNow(x); var o = S().$('#music-overlay'); if (o) o.innerHTML = ''; if (!playing || playing.id !== x.id || audio.paused) play(x); renderNow(x); };
      if (K.locked(host, x)) { renderList(); K.guard(host, x, go, '#/music'); } else go();
      return;
    }
    qid = null; renderList();
  }

  DOC().addEventListener('click', function (e) {
    var app = DOC().getElementById('app-music');
    if (!app || !app.contains(e.target)) return;
    var el;
    if (e.target.closest('[data-mu-pp]')) {
      e.preventDefault(); e.stopPropagation();
      var x = cur && cur.list === 'tracks' ? track(cur.id) : playing;
      if (x && playing && playing.id === x.id && !audio.paused) { audio.pause(); mark(false); } else if (x) play(x);
      paintBar(); mini(); return;
    }
    if ((el = e.target.closest('[data-mu-step]')) && cur && cur.list === 'tracks') {
      var l = queue().filter(function (t) { return !K.locked(host, t); }), i = l.map(function (t) { return t.id; }).indexOf(cur.id), n = l[i + (+el.getAttribute('data-mu-step'))];
      if (n) S().replaceHash(pHash(n)); return;
    }
    if ((el = e.target.closest('[data-mu-seek]')) && audio.duration) { var r = el.getBoundingClientRect(); audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; paintBar(); return; }
    if ((el = e.target.closest('[data-pk-back]'))) { e.preventDefault(); S().goBack(el.getAttribute('data-pk-back')); return; }
  });

  return { route: route, api: { current: function () { return cur; }, stop: stop } };
  };
})(typeof window !== 'undefined' ? window : this);
