/* PhoneKit 手機引擎：校園匿名論壇
 *   正本在 SORT 的 engine/；遊戲裡的 js/engine/ 是複本（在 SORT 按「更新引擎」才會換）
 *   用法：PhoneKit.apps.forum(host) → { route, api }，host 由遊戲（或 SORT）提供，見 engine/README.md
 *   #/forum          文章列表（置頂的在最上面，其他新的在前）
 *   #/forum/p/id     打開一篇文章
 *
 * 資料：data.js 的 forum
 *   forum: {
 *     name: "OO大學 匿名版", sub: "一句副標（可省略）", color: "#3b6cf6"（主色，可省略）,
 *     me: "你"（玩家留言時顯示的名字，可省略）,
 *     noGuess: true（匿名的名字不能點來猜是誰；大家都叫「匿名」時用，可省略）,
 *     text: { … }（畫面上的字，見下面 T_DEFAULT，可省略）,
 *     posts: [{
 *       id: "f1", title: "標題", text: "內文", author: "B4F2"（匿名代碼）, time: "09/03 22:14"（不寫 = 用 from 的日期）,
 *       images: ["images/xxx.jpg", "images/xxx.mp4"], likes: 12, pin: true（置頂）,
 *       from: "09-03", until: "10-01", if: { 條件 }（什麼時候出現，和其他 App 一樣）,
 *       clue: "m3_2"（打開這篇 = 找到覺醒線索）,
 *       who: "m3", whoClue: "m3_3"（這個匿名其實是誰；玩家點匿名的名字猜對 → 找到 whoClue、記錄旗標 forumwho_文章id_匿名代碼）,
 *       comments: [{ by: "C77A", text: "…", time: "22:30", replyTo: "B4F2", image: "…", likes: 3, who, whoClue, from, until, if }],
 *       meTime: "21:38"（玩家留言顯示的時間，不寫 = 留言當下的現實時間）,
 *       choices: [{ text: "玩家可以留的一句話", if: { 條件 }, effects: { 效果 }, flag: "旗標",
 *                   replies: [{ by: "B4F2", text: "回覆玩家的話", wait: 20（過幾秒出現）, who, whoClue }] }]
 *     }]
 *   }
 *   旗標：打開文章 forum_文章id；留言 forumc_文章id；猜對身分 forumwho_文章id_匿名代碼
 *   玩家的進度（按讚、留言、猜過的身分、看過的文章）存在 storeKey('forum')，重新開始會清掉 */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };

  PK.apps.forum = function (host) {

  var KEY = host.storeKey ? host.storeKey('forum') : 'forum';
  var ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>',
    heartOn: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="currentColor"/></svg>',
    cmt: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg>'
  };
  var T_DEFAULT = {
    title: '校園匿名版', sub: '', pinned: '置頂', empty: '還沒有文章', back: '返回',
    comments: '留言', noComments: '還沒有人留言', likes: '{n}', write: '留言…', pick: '要留什麼？', cancel: '取消',
    commented: '你已經留過言了', noChoice: '現在想不到要說什麼', me: '你', meTag: '我',
    guessTitle: '你覺得「{name}」是誰？', guessHint: '', guessUnknown: '不知道',
    guessRight: '果然是{who}！', guessWrong: '好像猜錯了……', guessNone: '看不出來是誰', guessedTag: '{who}？', guessedWrong: '猜錯了',
    replying: '回覆 @{name}', isNew: 'NEW', anon: '匿名', noTitle: '（沒有標題）'
  };

  /* ---- 跟遊戲（或 SORT）溝通：全部經過 host ---- */
  function S() { return host; }
  function GAME() { return host.game ? host.game() : null; }
  function STORY() { return host.story ? host.story() : null; }
  function DOC() { return host.doc || document; }
  function E() { return host.edit || null; }   // SORT 的編輯掛勾（遊戲裡沒有）
  function F() { return S().data.forum || { posts: [] }; }
  function esc(s) { return S().esc(s); }
  function T() {
    var t = F().text || {}, o = {};
    Object.keys(T_DEFAULT).forEach(function (k) { o[k] = t[k] != null ? t[k] : T_DEFAULT[k]; });
    if (F().name) o.title = F().name;
    if (F().sub != null) o.sub = F().sub;
    if (F().me) o.me = F().me;
    return o;
  }
  function fill(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); }
  function state() {
    var st = S().load(KEY, null) || {};
    st.liked = st.liked || {}; st.read = st.read || {}; st.mine = st.mine || {}; st.guess = st.guess || {}; st.clikes = st.clikes || {};
    return st;
  }
  function save(st) { S().save(KEY, st); }
  function shows(x) { return !GAME() || !GAME().unlocked || GAME().unlocked(x); }
  function check(c) { var g = GAME(); return !c || !g || !g.check || g.check(c); }
  function cast() { return (S().data.cast || []).slice(); }
  function castName(id) { var c = cast().filter(function (x) { return x.id === id; })[0]; return c ? (c.short || c.name || id) : id; }
  function isVid(p) { return /\.(mp4|mov|webm|m4v)(\?|#|$)/i.test(String(p || '')); }
  function media(p, cls) {
    if (!p) return '';
    return isVid(p) ? '<video class="' + cls + '" src="' + esc(p) + '" controls playsinline preload="metadata"></video>'
      : '<img class="' + cls + '" src="' + esc(p) + '" alt="" loading="lazy">';
  }
  function lines(s) { return PK.kit && PK.kit.rich ? PK.kit.rich(s || '', true) : esc(s || '').replace(/\n/g, '<br>'); }

  // 文章：照「出現的日子」排，新的在前；同一天的照 data.js 的順序（後面的比較新）；置頂的在最上面
  function dayOf(md) { var g = GAME(); return md && g && g.dayOf ? g.dayOf(md) : 0; }
  function posts() {
    return (F().posts || []).map(function (p, i) { return { p: p, i: i }; })
      .filter(function (x) { return x.p && shows(x.p); })
      .sort(function (a, b) {
        if (!!b.p.pin !== !!a.p.pin) return b.p.pin ? 1 : -1;
        return (dayOf(b.p.from) - dayOf(a.p.from)) || (b.i - a.i);
      });
  }
  function find(id) { return posts().filter(function (x) { return String(x.p.id) === String(id); })[0] || null; }
  function timeOf(p) {
    if (p.time) return p.time;
    var m = /^(\d+)-(\d+)$/.exec(p.from || '');
    return m ? (PK.kit && PK.kit.mdText ? PK.kit.mdText(host, p.from, true) : (+m[1]) + '/' + (+m[2])) : '';   // 不是今年的會加年份
  }

  // 玩家留的言、成員的回覆（時間到了才出現）
  function mineOf(pid) { return state().mine[pid] || null; }
  function repliesOf(x) {
    var m = mineOf(x.p.id); if (!m) return [];
    var ch = (x.p.choices || [])[m.k]; if (!ch) return [];
    return (ch.replies || []).map(function (r, j) { return { r: r, j: j, due: m.ts + (r.wait != null ? +r.wait : 20) * 1000 }; });
  }
  // 留言串：原本的留言（看得到的）＋玩家的＋回覆
  function thread(x) {
    var out = [];
    (x.p.comments || []).forEach(function (c, ci) { if (c && shows(c)) out.push({ c: c, ci: ci }); });
    var m = mineOf(x.p.id), ch = m && (x.p.choices || [])[m.k];
    if (ch) {
      out.push({ c: { by: T().me, text: ch.text, time: m.time }, mine: true });
      repliesOf(x).forEach(function (y) { if (E() || y.due <= Date.now()) out.push({ c: Object.assign({ replyTo: T().me }, y.r), reply: y.j, k: m.k }); });
    }
    return out;
  }
  function pending(x) { var now = Date.now(); return repliesOf(x).filter(function (y) { return y.due > now; }).map(function (y) { return y.due; }).sort()[0] || 0; }
  function cmtCount(x) { return thread(x).length; }
  function likeCount(x) { return (+x.p.likes || 0) + (state().liked[x.p.id] ? 1 : 0); }

  /* ---- 樣式（引擎自己放進頁面，遊戲的 CSS 不用改） ---- */
  function css() {
    var d = DOC(); if (d.getElementById('pk-forum-css')) return;
    var st = d.createElement('style'); st.id = 'pk-forum-css';
    st.textContent = [
      '#app-forum{--fm:#3b6cf6;background:#f4f5f8;color:#1c1d21}',
      '#forum-scroll{font-family:-apple-system,"PingFang TC","Noto Sans TC",sans-serif;padding-top:0;padding-bottom:0}',
      '.fm-head{position:sticky;top:0;z-index:2;background:rgba(255,255,255,.96);padding:52px 18px 12px;border-bottom:1px solid rgba(0,0,0,.06)}',
      '.fm-head h1{margin:0;font-size:22px;font-weight:800;letter-spacing:.5px;color:var(--fm)}',
      '.fm-head p{margin:3px 0 0;font-size:12.5px;color:#8a8d96}',
      '.fm-hint{margin:10px 14px 2px;font-size:12px;color:#8a8d96}',
      '.fm-list{padding:6px 10px 40px}',
      '.fm-card{display:block;background:#fff;border-radius:14px;padding:13px 14px;margin:8px 0;color:inherit;text-decoration:none;box-shadow:0 1px 2px rgba(0,0,0,.04)}',
      '.fm-card .fm-meta{display:flex;align-items:center;gap:6px;font-size:12px;color:#8a8d96}',
      '.fm-card b{display:block;font-size:16px;margin:5px 0 3px;line-height:1.35}',
      '.fm-card .fm-ex{font-size:13.5px;color:#55585f;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '.fm-card .fm-thumb{float:right;width:62px;height:62px;object-fit:cover;border-radius:10px;margin:2px 0 4px 10px}',
      '.fm-foot{display:flex;gap:14px;margin-top:8px;font-size:12.5px;color:#8a8d96;clear:both}',
      '.fm-foot span{display:inline-flex;align-items:center;gap:4px}.fm-foot svg{width:15px;height:15px}',
      '.fm-tag{display:inline-block;font-size:11px;font-weight:600;padding:1px 7px;border-radius:99px;background:rgba(0,0,0,.06);color:#55585f}',
      '.fm-tag.pin{background:var(--fm);color:#fff}.fm-tag.new{background:#ff4d4f;color:#fff}',
      '.fm-empty{text-align:center;color:#8a8d96;padding:60px 0}',
      '.fm-nav{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:6px;background:#fff;padding:50px 10px 10px;border-bottom:1px solid rgba(0,0,0,.06)}',
      '.fm-nav a{display:inline-flex;align-items:center;color:var(--fm);text-decoration:none;font-size:15px}.fm-nav svg{width:22px;height:22px}',
      '.fm-nav span{flex:1;text-align:center;font-weight:600;font-size:15px;margin-right:40px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.fm-post{background:#fff;padding:16px 16px 12px;margin-bottom:8px}',
      '.fm-au{display:flex;align-items:center;gap:8px;font-size:13px;color:#55585f}',
      '.fm-av{width:30px;height:30px;border-radius:50%;background:#e3e6ee;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#8a8d96;flex:none}',
      '.fm-name{font-weight:600;color:#1c1d21;background:none;border:0;padding:0;font:inherit;cursor:pointer}',
      'span.fm-name{cursor:default}',
      '.fm-who{font-size:11px;padding:1px 7px;border-radius:99px;background:#eef3ff;color:var(--fm);margin-left:2px}.fm-who.x{background:#f3f3f5;color:#a0a3ab}',
      '.fm-post h2{font-size:19px;line-height:1.4;margin:12px 0 8px}',
      '.fm-text{font-size:15px;line-height:1.7;word-break:break-word}',
      '.fm-img{display:block;width:100%;border-radius:12px;margin-top:10px;background:#eee}',
      '.fm-acts{display:flex;gap:18px;margin-top:14px;font-size:13.5px;color:#8a8d96}',
      '.fm-acts button{display:inline-flex;align-items:center;gap:5px;background:none;border:0;padding:4px 0;font:inherit;color:inherit;cursor:pointer}',
      '.fm-acts svg{width:20px;height:20px}.fm-acts .on{color:#ff4d6a}',
      '.fm-cmts{background:#fff;padding:4px 16px 90px}',
      '.fm-cmts h3{font-size:14px;margin:10px 0 4px;color:#55585f}',
      '.fm-c{display:flex;gap:10px;padding:12px 0;border-bottom:1px solid rgba(0,0,0,.05)}',
      '.fm-c.rep{padding-left:26px}',
      '.fm-c .fm-cb{flex:1;min-width:0}',
      '.fm-c .fm-ct{font-size:14.5px;line-height:1.55;margin-top:3px;word-break:break-word}',
      '.fm-c .fm-ct i{font-style:normal;color:var(--fm)}',
      '.fm-c .fm-cm{font-size:11.5px;color:#a0a3ab;margin-top:4px}',
      '.fm-c.mine .fm-av{background:var(--fm);color:#fff}',
      '.fm-c .fm-img{width:62%;max-width:220px}',
      '.fm-box{position:absolute;left:0;right:0;bottom:0;z-index:3;background:#fff;border-top:1px solid rgba(0,0,0,.08);padding:9px 12px 36px}',
      '.fm-box button{width:100%;text-align:left;border:0;border-radius:99px;background:#f1f2f5;padding:10px 14px;font:inherit;font-size:14px;color:#8a8d96;cursor:pointer}',
      '.fm-sheet-wrap{position:absolute;inset:0;z-index:9;background:rgba(0,0,0,.35);display:flex;align-items:flex-end}',
      '.fm-sheet{width:100%;background:#fff;border-radius:16px 16px 0 0;padding:14px 14px 38px;max-height:70%;overflow:auto}',
      '.fm-sheet b{display:block;text-align:center;font-size:14px;color:#55585f;margin-bottom:8px}',
      '.fm-sheet button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;background:#f4f5f8;border-radius:12px;padding:12px 14px;margin:6px 0;font:inherit;font-size:15px;color:#1c1d21;cursor:pointer}',
      '.fm-sheet button img{width:30px;height:30px;border-radius:50%;object-fit:cover}',
      '.fm-sheet button.ghost{background:none;justify-content:center;color:#8a8d96}',
      '.fm-pop{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);z-index:10;background:rgba(20,20,25,.86);color:#fff;padding:12px 18px;border-radius:14px;font-size:14px;pointer-events:none;max-width:76%;text-align:center}'
    ].join('\n');
    (d.head || d.body).appendChild(st);
  }
  function color() { var a = DOC().getElementById('app-forum'); if (a) a.style.setProperty('--fm', F().color || '#3b6cf6'); }

  function avatar(name, mine) { return '<span class="fm-av">' + esc(mine ? T().meTag : String(name || '?').slice(0, 1).toUpperCase()) + '</span>'; }
  // 匿名的名字：點了可以猜是誰；猜過的旁邊標出來
  function guessKey(pid, by) { return pid + '/' + by; }
  function nameBtn(pid, by, ed, who) {
    var g = state().guess[guessKey(pid, by)], t = T();
    if (E()) return '<button type="button" class="fm-name"' + (ed || '') + '>' + esc(by || T().anon) + '</button>' + (who ? '<span class="fm-who">其實是' + esc(castName(who)) + '</span>' : '');
    if (F().noGuess) return '<span class="fm-name">' + esc(by || T().anon) + '</span>';   // noGuess：不能猜
    var tag = g ? (g.ok ? '<span class="fm-who">' + esc(fill(t.guessedTag, { who: castName(g.m) })) + '</span>' : (g.m ? '<span class="fm-who x">' + esc(t.guessedWrong) + '</span>' : '')) : '';
    return '<button type="button" class="fm-name" data-fguess="' + esc(by) + '"' + (ed || '') + '>' + esc(by || T().anon) + '</button>' + tag;
  }
  function edAttr(kind, i, c) { return E() ? ' data-fe="' + kind + '" data-fi="' + i + '"' + (c != null ? ' data-fc="' + c + '"' : '') : ''; }

  /* ---- 列表 ---- */
  function renderList() {
    var t = T(), st = state(), list = posts();
    S().$('#forum-overlay').innerHTML = '';
    S().$('#forum-scroll').innerHTML =
      '<div class="fm-head"' + edAttr('forum', -1) + '><h1>' + esc(t.title) + '</h1>' + (t.sub ? '<p>' + esc(t.sub) + '</p>' : '') + '</div>' +
      (list.length && t.guessHint ? '<div class="fm-hint">' + esc(t.guessHint) + '</div>' : '') +
      '<div class="fm-list">' + list.map(function (x) {
        var p = x.p, img = (p.images || []).filter(function (s) { return !isVid(s); })[0];
        var isNew = !E() && !st.read[p.id] && (p.from != null || p.if != null);
        return '<a class="fm-card" href="#/forum/p/' + encodeURIComponent(p.id) + '">' +
          '<div class="fm-meta">' + (p.pin ? '<span class="fm-tag pin">' + esc(t.pinned) + '</span>' : '') + (isNew ? '<span class="fm-tag new">' + esc(t.isNew) + '</span>' : '') +
            '<span>' + esc(p.author || T().anon) + '</span><span>·</span><span>' + esc(timeOf(p)) + '</span>' + '</div>' +
          (img ? '<img class="fm-thumb" src="' + esc(img) + '" alt="">' : '') +
          '<b>' + esc(p.title || T().noTitle) + '</b><div class="fm-ex">' + esc(String(p.text || '').replace(/\s+/g, ' ')) + '</div>' +
          '<div class="fm-foot"><span>' + (st.liked[p.id] ? ICON.heartOn : ICON.heart) + likeCount(x) + '</span><span>' + ICON.cmt + cmtCount(x) + '</span></div></a>';
      }).join('') + (!list.length ? '<div class="fm-empty">' + esc(t.empty) + '</div>' : '') + '</div>';
  }

  /* ---- 一篇文章 ---- */
  var timer = null;
  function renderPost(id) {
    var t = T(), x = find(id);
    if (!x) { S().replaceHash('#/forum'); return; }
    var p = x.p, st = state();
    if (!E()) {
      if (!st.read[p.id]) { st.read[p.id] = 1; save(st); }
      S().setFlag('forum_' + p.id);
      if (p.clue && STORY() && STORY().clue) STORY().clue(p.clue);   // 覺醒線索（clue）
    }
    var th = thread(x), m = mineOf(p.id);
    S().$('#forum-scroll').innerHTML =
      '<div class="fm-nav"><a href="#/forum" data-fback>' + ICON.back + esc(t.back) + '</a><span>' + esc(t.title) + '</span></div>' +
      '<div class="fm-post">' +
        '<div class="fm-au"' + edAttr('author', x.i) + '>' + avatar(p.author) + nameBtn(p.id, p.author || T().anon, E() ? ' data-fe="author" data-fi="' + x.i + '"' : '', p.who) + '<span>·</span><span' + edAttr('time', x.i) + '>' + esc(timeOf(p) || (E() ? '時間' : '')) + '</span>' + (p.pin ? ' <span class="fm-tag pin">' + esc(t.pinned) + '</span>' : '') + '</div>' +
        '<h2' + edAttr('ptitle', x.i) + '>' + esc(p.title || (E() ? '點這裡輸入標題' : '')) + '</h2>' +
        '<div class="fm-text"' + edAttr('ptext', x.i) + '>' + (p.text ? lines(p.text) : (E() ? '<span style="color:#a0a3ab">點這裡輸入內文</span>' : '')) + '</div>' +
        (p.images || []).map(function (s, j) { return '<div' + edAttr('pimg', x.i, j) + '>' + media(s, 'fm-img') + '</div>'; }).join('') +
        '<div class="fm-acts"><button type="button" data-flike class="' + (st.liked[p.id] ? 'on' : '') + '"' + edAttr('likes', x.i) + '>' + (st.liked[p.id] ? ICON.heartOn : ICON.heart) + likeCount(x) + '</button>' +
          '<span style="display:inline-flex;align-items:center;gap:5px">' + ICON.cmt + th.length + '</span></div>' +
      '</div>' +
      '<div class="fm-cmts"><h3>' + esc(t.comments) + '</h3>' + th.map(function (y) {
        var c = y.c, rep = !!c.replyTo;
        var ed = y.mine ? edAttr('choice', x.i, m ? m.k : null) : y.reply != null ? edAttr('reply', x.i, y.k + '.' + y.reply) : edAttr('cmt', x.i, y.ci);
        return '<div class="fm-c' + (rep ? ' rep' : '') + (y.mine ? ' mine' : '') + '"' + ed + '>' + avatar(c.by, y.mine) + '<div class="fm-cb">' +
          '<div class="fm-au">' + (y.mine ? '<b>' + esc(t.me) + '</b>' : nameBtn(p.id, c.by || T().anon, E() ? ed : '', c.who)) + '</div>' +
          '<div class="fm-ct">' + (rep ? '<i>@' + esc(c.replyTo) + '</i> ' : '') + lines(c.text) + '</div>' +
          (c.image ? media(c.image, 'fm-img') : '') +
          '<div class="fm-cm">' + esc(c.time || '') + '</div></div></div>';
      }).join('') + (!th.length ? '<div class="fm-empty" style="padding:30px 0">' + esc(t.noComments) + '</div>' : '') +
      (E() ? editTail(x) : '') + '</div>';
    S().$('#forum-overlay').innerHTML = E() ? '' : '<div class="fm-box"><button type="button" data-fwrite>' + esc(m ? t.commented : t.write) + '</button></div>';
    // 回覆還沒到：時間到了重畫一次（還停在這篇的話）
    clearTimeout(timer);
    var due = !E() && pending(x);
    if (due) timer = setTimeout(function () { if (String(S().hash()).indexOf('#/forum/p/' + encodeURIComponent(p.id)) === 0) route(['p', p.id]); }, Math.max(500, due - Date.now() + 200));
  }

  // SORT 編輯時：留言區下面列出「玩家可以留的話」和它們的回覆（遊戲裡看不到這塊）
  function editTail(x) {
    var p = x.p, row = 'display:block;width:100%;text-align:left;border:1px dashed #b9c3dd;background:#f7f9ff;border-radius:10px;padding:10px 12px;margin:8px 0;font:inherit;font-size:14px;color:#3b4a6b;cursor:pointer';
    return '<button type="button" style="' + row + '" data-fe="addcmt" data-fi="' + x.i + '">＋ 新增留言</button>' +
      '<h3 style="margin-top:22px">玩家可以留的話（遊戲裡按「留言…」從這裡選一句；一篇只能留一次）</h3>' +
      (p.choices || []).map(function (c, k) {
        return '<div style="' + row + ';border-style:solid;background:#fff" data-fe="choice" data-fi="' + x.i + '" data-fc="' + k + '"><b>' + esc(T().me) + '：</b>' + esc(c.text || '（空白）') +
          (c.if ? ' <span class="fm-tag">有條件</span>' : '') + (c.effects ? ' <span class="fm-tag">有效果</span>' : '') +
          (c.replies || []).map(function (r, j) {
            return '<div style="margin:6px 0 0 14px;color:#55585f" data-fe="reply" data-fi="' + x.i + '" data-fc="' + k + '.' + j + '">↳ ' + esc(r.by || T().anon) + '：' + esc(r.text || '') +
              ' <small style="color:#a0a3ab">（' + (r.wait != null ? +r.wait : 20) + ' 秒後）</small></div>';
          }).join('') + '</div>';
      }).join('') +
      '<button type="button" style="' + row + '" data-fe="addchoice" data-fi="' + x.i + '">＋ 新增一句玩家可以留的話</button>';
  }

  function pop(msg) {
    var d = DOC(), app = d.getElementById('app-forum'); if (!app) return;
    var w = d.createElement('div'); w.className = 'fm-pop'; w.textContent = msg; app.appendChild(w);
    setTimeout(function () { w.remove(); }, 1700);
  }
  function sheet(title, rows) {
    var w = DOC().createElement('div');
    w.className = 'fm-sheet-wrap';
    w.innerHTML = '<div class="fm-sheet"><b>' + esc(title) + '</b>' + rows.map(function (r, i) {
      return '<button type="button" data-fpick="' + i + '"' + (r.ghost ? ' class="ghost"' : '') + '>' + (r.img ? '<img src="' + esc(r.img) + '" alt="">' : '') + esc(r.label) + '</button>';
    }).join('') + '</div>';
    w.addEventListener('click', function (e) {
      var b = e.target.closest('[data-fpick]');
      if (b) { w.remove(); var r = rows[+b.dataset.fpick]; if (r.fn) r.fn(); return; }
      if (e.target === w) w.remove();
    });
    S().$('#forum-overlay').appendChild(w);
  }

  // 玩家留言：從 choices 裡選一句（條件符合的）；一篇只能留一次
  function write(id) {
    var t = T(), x = find(id); if (!x) return;
    if (mineOf(x.p.id)) { pop(t.commented); return; }
    var ch = (x.p.choices || []).map(function (c, k) { return { c: c, k: k }; }).filter(function (y) { return y.c && y.c.text && check(y.c.if); });
    if (!ch.length) { pop(t.noChoice); return; }
    sheet(t.pick, ch.map(function (y) {
      return { label: y.c.text, fn: function () {
        var st = state(), g = GAME(), now = g && g.clock ? g.clock() : new Date();
        st.mine[x.p.id] = { k: y.k, ts: Date.now(), time: x.p.meTime || (String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0')) };   // meTime：玩家留言顯示的時間（不寫 = 現實時間）
        save(st);
        S().setFlag('forumc_' + x.p.id);
        if (y.c.flag) S().setFlag(y.c.flag);
        if (y.c.effects && g && g.apply) g.apply(y.c.effects);
        route(['p', x.p.id]);
        var sc = S().$('#forum-scroll'); if (sc) sc.scrollTop = sc.scrollHeight;
      } };
    }).concat([{ label: t.cancel, ghost: true }]));
  }
  // 這個匿名是誰：文章作者、留言、回覆裡第一個寫了 who 的
  function whoOf(x, by) {
    var all = [x.p].map(function (p) { return { by: p.author, who: p.who, whoClue: p.whoClue }; })
      .concat((x.p.comments || []).map(function (c) { return c || {}; }))
      .concat([].concat.apply([], (x.p.choices || []).map(function (c) { return (c && c.replies) || []; })));
    return all.filter(function (o) { return String(o.by || '') === String(by) && o.who; })[0] || null;
  }
  function guess(id, by) {
    var t = T(), x = find(id); if (!x || !by || by === t.me) return;
    var key = guessKey(x.p.id, by), st = state();
    if (st.guess[key] && st.guess[key].m) return;   // 猜過了（猜對、猜錯都只能猜一次）
    var w = whoOf(x, by);
    sheet(fill(t.guessTitle, { name: by }), cast().map(function (c) {
      return { label: c.short || c.name || c.id, img: c.avatar, fn: function () {
        var s2 = state();
        if (!w) { pop(t.guessNone); return; }   // 這個匿名沒有設定是誰：不算猜過
        var ok = w.who === c.id;
        s2.guess[key] = { m: c.id, ok: ok }; save(s2);
        if (ok) {
          S().setFlag('forumwho_' + x.p.id + '_' + by);
          // 猜對 = 玩家自己做的事：不管現在能不能自由用手機都算（有 foundBy 就用它）
          var sy = STORY(); if (w.whoClue && sy) (sy.foundBy || sy.clue)(w.whoClue);
        }
        pop(ok ? fill(t.guessRight, { who: castName(c.id) }) : t.guessWrong);
        route(['p', x.p.id]);
      } };
    }).concat([{ label: t.guessUnknown, ghost: true }]));
  }

  var lastRoute = null;
  function route(parts) {
    css(); color();
    var sc = S().$('#forum-scroll'), key = parts.join('/'), keep = key === lastRoute ? sc.scrollTop : 0;
    lastRoute = key;
    sc.scrollTop = 0;
    if (parts[0] === 'p') renderPost(parts[1]);
    else renderList();
    if (keep) sc.scrollTop = keep;
  }
  function curId() { var m = /^#\/forum\/p\/([^/]+)/.exec(String(S().hash() || '')); return m ? decodeURIComponent(m[1]) : null; }

  DOC().addEventListener('click', function (e) {
    var app = DOC().getElementById('app-forum');
    if (!app || !app.contains(e.target)) return;
    var el;
    if (E() && (el = e.target.closest('[data-fe]'))) {
      e.preventDefault(); e.stopPropagation();
      var d = el.dataset; E().forum(d.fe, { i: +d.fi, c: d.fc, id: curId() });
      return;
    }
    if (e.target.closest('[data-fback]')) { e.preventDefault(); S().goBack('#/forum'); return; }
    if (e.target.closest('[data-flike]')) {
      var id = curId(), st = state(); if (!id) return;
      if (st.liked[id]) delete st.liked[id]; else st.liked[id] = 1;
      save(st); route(['p', id]); return;
    }
    if (e.target.closest('[data-fwrite]')) { write(curId()); return; }
    if ((el = e.target.closest('[data-fguess]'))) { e.preventDefault(); guess(curId(), el.dataset.fguess); return; }
  });

  // 首頁紅點用：現在看得到、還沒打開過的文章（後來才出現的）
  var API = {
    unread: function () { var st = state(); return posts().filter(function (x) { return !st.read[x.p.id] && (x.p.from != null || x.p.if != null); }).map(function (x) { return x.p.id; }); },
    current: function () { var id = curId(); return id ? find(id) : null; },
    find: find
  };
  return { route: route, api: API };
  };
})(window);
