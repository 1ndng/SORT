/* PhoneKit 手機引擎：共用工具＋謎題元件
 *   正本在 SORT 的 engine/；遊戲裡的 js/engine/ 是複本（在 SORT 按「更新引擎」才會換）
 *   其他 App（電話、簡訊、地圖、音樂、瀏覽器、購物）都用這裡的東西，所以要比它們先載入
 *
 * ── 共用 ──
 *   PhoneKit.kit.section(host, 'phone')   手機裡沒有 #app-phone 就自己加一個（遊戲的 index.html 不用改）
 *   PhoneKit.kit.style(host, id, css)     把 App 的樣式放進頁面（只放一次）
 *   PhoneKit.kit.text(預設, data.text)    畫面上的字（data.js 可以改）
 *   PhoneKit.kit.shows(host, x)           這一筆現在看得到嗎（from / until / if，和其他 App 一樣）
 *
 * ── 謎題元件（PhoneKit.puzzle）──
 *   一個謎題 = { id, type, title, q（題目）, hint（提示）, answer, effects（解開的效果）, limit（限時秒數）… }
 *     type: "code"    數字密碼     answer: "0412"
 *           "pattern" 圖形解鎖     answer: [1, 2, 3, 6, 9]（九宮格由左到右、上到下 1～9）
 *           "text"    文字問答     answer: "答案" 或 ["答案", "另一種寫法"]（大小寫、空白、全形半形都不管）
 *           "order"   時間線排序   items: ["第一件事", "第二件事", …]（照正確順序寫，玩家看到的會打亂）
 *           "who"     指認人物     options: ["m1", "m2", …]（成員代碼，或 { name, avatar }）、answer: "m3"、image: "照片（可省略）"
 *           "search"  搜尋關鍵字   answer: ["關鍵字", …]（打的字裡有其中一個就對）、found: "找到後顯示的字"、foundImage: "圖片"
 *           "item"    用道具開     item: "key"（背包裡有這個道具才打得開，js/engine/items.js）、consume: true = 用掉、need: "沒有道具時顯示的字"
 *     limit: 30 = 限時挑戰（秒）；時間到：failGo / 劇情的 fail 有寫 = 算失敗、接下去；沒寫 = 再試一次
 *     effects: { … }（和選項的效果一樣：好感度、旗標、找到線索…）；failEffects：失敗時的效果
 *     解開會記錄旗標 puzzle_謎題id（條件可以用）；失敗記錄 puzzle_謎題id_fail
 *   用在哪裡：
 *     鎖住 App：主畫面 App 圖示寫 puzzle: { … }        打開 App 前要先解開
 *     劇情一句：劇情步驟 { puzzle: { … }, fail: "標記" }  解開才往下；失敗（限時到）跳到 fail 那個 label
 *     鎖住內容：新 App 的一筆（聯絡人、簡訊、地圖圖釘、歌、網頁、訂單）寫 puzzle: { … } 打開前要先解開
 *   PhoneKit.puzzle.open(host, 謎題, { cancel: true/false, root: 放在哪個元素 }) → Promise：true 解開／false 失敗／null 取消 */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };
  PK.apps = PK.apps || {};

  function D(host) { return host.doc || document; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // 文字裡的連結：[文字](#/map/p/p1) → 點了打開另一個 App 的那一筆（跨 App 連結）；br = 換行變 <br>
  // 文字變數（{玩家名字}、{自訂數值}…）：遊戲設定 PhoneKit.fill = function (文字) { … }，有設定才換
  function rich(s, br) {
    s = String(s == null ? '' : s);
    if (typeof PK.fill === 'function' && s.indexOf('{') >= 0) { try { s = String(PK.fill(s)); } catch (e) {} }
    var out = '', re = /\[([^\]\n]+)\]\((#\/[^)\s]+)\)/g, last = 0, x;
    while ((x = re.exec(s))) { out += esc(s.slice(last, x.index)) + '<a class="pk-link" href="' + esc(x[2]) + '">' + esc(x[1]) + '</a>'; last = re.lastIndex; }
    out += esc(s.slice(last));
    return br ? out.replace(/\n/g, '<br>') : out;
  }
  var kit = PK.kit = {
    esc: esc, rich: rich,
    section: function (host, name) {
      var doc = D(host), el = doc.getElementById('app-' + name);
      if (el) return el;
      var box = doc.querySelector('.screens') || doc.getElementById('phone') || doc.body;
      el = doc.createElement('section');
      el.className = 'app ' + name + '-app pk-app';
      el.id = 'app-' + name; el.setAttribute('data-app', name);
      el.innerHTML = '<div class="app-scroll" id="' + name + '-scroll"></div><div class="app-overlay" id="' + name + '-overlay"></div>';
      var set = doc.getElementById('app-settings');
      if (set && set.parentNode === box) box.insertBefore(el, set); else box.appendChild(el);
      return el;
    },
    style: function (host, id, css) {
      var doc = D(host);
      if (doc.getElementById(id)) return;
      var st = doc.createElement('style'); st.id = id; st.textContent = css;
      (doc.head || doc.body).appendChild(st);
    },
    text: function (def, t) { var o = {}; t = t || {}; Object.keys(def).forEach(function (k) { o[k] = t[k] != null ? t[k] : def[k]; }); return o; },
    fill: function (s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); },
    game: function (host) { return host.game ? host.game() : null; },
    shows: function (host, x) {
      var g = kit.game(host); if (x && g && g.unlocked && !g.unlocked(x)) return false;
      // 要有道具才能打開、設成「整個看不到」：還沒有道具（也還沒打開過）就不出現
      var z = x && x.puzzle; if (z && z.type === 'item' && z.hide && !(PK.items && PK.items.has(host, z.item)) && !(PK.puzzle && PK.puzzle.solved(host, z))) return false;
      return true;
    },
    check: function (host, c) { var g = kit.game(host); return !c || !g || !g.check || g.check(c); },
    apply: function (host, fx) { var g = kit.game(host); if (fx && g && g.apply) g.apply(fx); },
    clue: function (host, c) { var s = host.story ? host.story() : null; if (c && s && s.clue) s.clue(c); },
    // "09-21"、"9/21"（後面可以接時間 "9/21 22:10"）→「9月21日」／「9/21」；不是遊戲裡今年的 → 前面加年份（2025年9月21日、2025/9/21）
    mdText: function (host, md, slash) {
      var m = /^\s*(\d{1,2})[-/](\d{1,2})(.*)$/.exec(String(md == null ? '' : md)); if (!m) return md;
      var g = kit.game(host), pre = '';
      if (g && g.dayOf && g.date) { var y = g.date(g.dayOf(m[1] + '-' + m[2])).getFullYear(); if (y !== g.date().getFullYear()) pre = y + (slash ? '/' : '年'); }
      return pre + (+m[1]) + (slash ? '/' : '月') + (+m[2]) + (slash ? '' : '日') + m[3];
    },
    // 遊戲裡的日期（月/日）
    today: function (host) { var g = kit.game(host), d = g && g.date ? g.date() : new Date(); return d; },
    isVid: function (p) { return /\.(mp4|mov|webm|m4v)(\?|#|$)/i.test(String(p || '')); },
    media: function (p, cls) {
      if (!p) return '';
      return kit.isVid(p) ? '<video class="' + (cls || '') + '" src="' + esc(p) + '" controls playsinline preload="metadata"></video>'
        : '<img class="' + (cls || '') + '" src="' + esc(p) + '" alt="" loading="lazy">';
    },
    // 頭貼：有圖用圖；沒有 = 名字第一個字的灰色圓
    avatar: function (src, name, cls) {
      return src ? '<img class="pk-av ' + (cls || '') + '" src="' + esc(src) + '" alt="">'
        : '<span class="pk-av pk-av-t ' + (cls || '') + '">' + esc(String(name || '?').trim().charAt(0) || '?') + '</span>';
    },
    // 成員代碼 → { name, avatar }
    person: function (host, x) {
      if (x && typeof x === 'object') return { id: x.id || x.name, name: x.name || '', avatar: x.avatar || '' };
      var c = ((host.data || {}).cast || []).filter(function (m) { return m.id === x; })[0];
      return c ? { id: c.id, name: c.short || c.name || c.id, avatar: c.avatar || c.photo || '' } : { id: x, name: String(x || ''), avatar: '' };
    },
    // 上方的標題列：返回、標題、右邊的按鈕
    head: function (o) {
      return '<div class="pk-head">' + (o.back ? '<a class="pk-back" href="' + esc(o.back) + '" data-pk-back="' + esc(o.back) + '">' + kit.ICON.back + '<span>' + esc(o.backLabel || '') + '</span></a>' : '<span></span>') +
        '<div class="pk-head-t">' + esc(o.title || '') + '</div><div class="pk-head-r">' + (o.right || '') + '</div></div>';
    },
    big: function (t, sub) { return '<div class="pk-big">' + esc(t) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>'; },
    // 下方的分頁列（放在捲動區外面，才不會跟著捲）；tabs = null → 拿掉
    tabbar: function (host, name, tabs, on) {
      var sec = D(host).getElementById('app-' + name); if (!sec) return;
      var w = sec.querySelector(':scope > .pk-tabwrap');
      if (!tabs) { if (w) w.innerHTML = ''; sec.classList.remove('pk-has-tabs'); return; }
      if (!w) { w = D(host).createElement('div'); w.className = 'pk-tabwrap'; sec.appendChild(w); }
      sec.classList.add('pk-has-tabs');
      w.innerHTML = '<nav class="pk-tabs">' + tabs.map(function (t) {
        return '<a href="' + esc(t.href) + '" class="' + (t.id === on ? 'on' : '') + '">' + (t.icon || '') + '<span>' + esc(t.label) + '</span></a>';
      }).join('') + '</nav>';
    },
    lockIcon: '<svg viewBox="0 0 24 24" width="13" height="13"><rect x="5" y="10" width="14" height="11" rx="2.5" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
    ICON: {
      back: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      chev: '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    // 一筆內容被謎題鎖住：還沒解開 → 先出謎題；解開了（或沒有謎題）→ fn()
    guard: function (host, x, fn, back) {
      // SORT（host.edit）：不擋，直接打開，才能編輯被鎖住的內容
      if (!x || !x.puzzle || host.edit || PK.puzzle.solved(host, x.puzzle)) { fn(); return; }
      PK.puzzle.open(host, x.puzzle).then(function (ok) { if (ok) fn(); else if (back) host.replaceHash(back); });
    },
    locked: function (host, x) { return !!(x && x.puzzle && !PK.puzzle.solved(host, x.puzzle)); }
  };

  kit.style({ doc: document }, 'pk-kit-css', [
    '.pk-app{background:#fff;color:#000}',
    '.pk-app .app-scroll{background:#fff;padding-top:0}.pk-app.pk-has-tabs .app-scroll{padding-bottom:84px}',
    '.pk-app .app-overlay{position:absolute;inset:0;z-index:7;pointer-events:none}.pk-app .app-overlay>*{pointer-events:auto}',
    '@keyframes pkcapin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
    '.pk-app button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}',
    '.pk-head{position:sticky;top:0;z-index:5;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px;padding:46px 10px 8px;background:rgba(249,249,249,.94);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border-bottom:.5px solid rgba(0,0,0,.12)}',
    '.pk-head-t{font-weight:600;font-size:16px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px}',
    '.pk-link{color:#007aff;text-decoration:underline;text-underline-offset:2px}',
    '.pk-back{display:inline-flex;align-items:center;gap:1px;color:#007aff;text-decoration:none;font-size:16px;justify-self:start;min-height:44px;margin:-11px 0;padding:0 8px 0 0;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pk-back svg{width:22px;height:22px}',
    '.pk-head-r{justify-self:end;display:flex;gap:10px;align-items:center}.pk-head-r button{border:0;background:none;color:#007aff;font-size:16px;padding:0}',
    '.pk-big{font-size:32px;font-weight:700;padding:52px 16px 8px;letter-spacing:.2px}.pk-big small{display:block;font-size:14px;font-weight:400;color:#8a8a8e;margin-top:2px}',
    '.pk-list{margin:0 0 0 16px;border-top:.5px solid rgba(0,0,0,.12)}.pk-row{display:flex;align-items:center;gap:12px;padding:10px 16px 10px 0;border-bottom:.5px solid rgba(0,0,0,.12);color:inherit;text-decoration:none;min-height:44px;cursor:pointer}',
    '.pk-row-b{flex:1;min-width:0}.pk-row-t{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pk-row-s{font-size:13.5px;color:#8a8a8e;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pk-row-r{color:#8a8a8e;font-size:14px;display:flex;align-items:center;gap:4px;flex:none}',
    '.pk-av{width:40px;height:40px;border-radius:50%;object-fit:cover;flex:none;background:#c7c7cc}.pk-av-t{display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:17px;font-weight:600;background:linear-gradient(#a5a9b3,#878b94)}',
    '.pk-lock{display:inline-flex;align-items:center;gap:3px;color:#8a8a8e;font-size:12px}',
    '.pk-empty{padding:60px 20px;text-align:center;color:#8a8a8e;font-size:15px}',
    '.pk-tabs{position:absolute;left:0;right:0;bottom:0;z-index:6;display:flex;justify-content:space-around;padding:6px 0 26px;background:rgba(249,249,249,.96);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border-top:.5px solid rgba(0,0,0,.15)}',
    '.pk-tabs a{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;color:#8e8e93;text-decoration:none;font-size:10.5px}.pk-tabs a.on{color:#007aff}.pk-tabs svg{width:26px;height:26px}',
    '.pk-pad{height:90px}',
    /* 謎題 */
    '.pk-pz{position:absolute;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.45);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);opacity:0;transition:opacity .25s;font-family:inherit}',
    '.pk-pz.show{opacity:1}',
    '.pk-pz-card{position:relative;width:100%;max-width:340px;max-height:92%;overflow:auto;background:#fff;color:#111;border-radius:22px;padding:22px 18px 16px;box-shadow:0 18px 50px rgba(0,0,0,.35);text-align:center}',
    '.pk-pz-card.shake{animation:pkShake .45s}@keyframes pkShake{0%,100%{transform:none}20%,60%{transform:translateX(-9px)}40%,80%{transform:translateX(9px)}}',
    '.pk-pz-x{position:absolute;top:10px;right:12px;width:30px;height:30px;border:0;border-radius:50%;background:#f0f0f3;color:#555;font-size:18px;line-height:30px;cursor:pointer}',
    '.pk-pz-title{font-size:18px;font-weight:700;margin:0 26px 6px}.pk-pz-q{font-size:14.5px;color:#444;line-height:1.55;white-space:pre-wrap;margin-bottom:12px}',
    '.pk-pz-img{display:block;max-width:100%;max-height:180px;margin:0 auto 12px;border-radius:12px;object-fit:cover}',
    '.pk-pz-msg{min-height:20px;font-size:13.5px;color:#e5484d;margin-top:10px}.pk-pz-msg.ok{color:#1f9d55}',
    '.pk-pz-use{display:block;margin:6px auto;border:0;border-radius:12px;background:#6f52e8;color:#fff;font-size:16px;font-weight:600;padding:12px 20px;min-height:44px;cursor:pointer}.pk-pz-need{text-align:center;color:#8a8a8e;font-size:15px;padding:14px 0}',
    '.pk-pz-foot{display:flex;justify-content:center;gap:10px;margin-top:6px}.pk-pz-foot button{border:0;background:none;color:#007aff;font-size:14px;cursor:pointer;padding:6px}.pk-pz-foot .pk-pz-give{color:#8a8a8e}.pk-pz-foot .pk-pz-give.sure{color:#ff3b30;font-weight:600}',
    '.pk-pz-hint{font-size:13.5px;color:#6b6b70;background:#f5f5f7;border-radius:10px;padding:8px 10px;margin-top:8px;white-space:pre-wrap}',
    '.pk-pz-timer{height:5px;border-radius:3px;background:#eee;overflow:hidden;margin:0 0 12px}.pk-pz-timer i{display:block;height:100%;background:#ff9f0a;transform-origin:left;transition:transform 1s linear}.pk-pz-timer.low i{background:#ff3b30}',
    '.pk-pz-left{font-size:12.5px;color:#8a8a8e;margin:-6px 0 8px}',
    '.pk-pz-done{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.92);border-radius:22px;font-size:58px;color:#1f9d55;animation:pkPop .35s}@keyframes pkPop{from{transform:scale(.7);opacity:0}}',
    /* 數字密碼 */
    '.pk-code-dots{display:flex;justify-content:center;gap:12px;margin:4px 0 16px}.pk-code-dots i{width:13px;height:13px;border-radius:50%;border:1.6px solid #333}.pk-code-dots i.on{background:#333}',
    '.pk-code-keys{display:grid;grid-template-columns:repeat(3,64px);gap:12px;justify-content:center}.pk-code-keys button{width:64px;height:64px;border-radius:50%;border:0;background:#eeeef1;font-size:26px;color:#111;cursor:pointer}.pk-code-keys button:active{background:#d4d4d9}.pk-code-keys button.nb{background:none;font-size:15px;color:#007aff}',
    // 矮的螢幕（iPhone SE 之類）：圖、鍵盤縮小，整張卡片一次放得下，不用捲
    '@media (max-height:700px){.pk-pz{padding:12px}.pk-pz-card{padding:16px 14px 10px;max-height:96%}.pk-pz-img{max-height:96px;margin-bottom:8px}.pk-pz-q{margin-bottom:8px}.pk-code-dots{margin:2px 0 10px}.pk-code-keys{grid-template-columns:repeat(3,52px);gap:9px 14px}.pk-code-keys button{width:52px;height:52px;font-size:22px}.pk-pat{width:200px;height:200px}.pk-ord-slot{min-height:34px;padding:4px 10px}.pk-ord-slots{gap:4px}}',
    /* 圖形解鎖 */
    '.pk-pat{position:relative;width:240px;height:240px;margin:6px auto;touch-action:none;user-select:none;-webkit-user-select:none}.pk-pat svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}',
    '.pk-pat b{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#c7c7cc;transition:transform .12s,background .12s}.pk-pat b.on{background:#007aff;transform:scale(1.35)}.pk-pat.bad b.on{background:#ff3b30}',
    /* 文字問答、搜尋 */
    '.pk-pz input.pk-in{width:100%;box-sizing:border-box;font-size:17px;padding:11px 12px;border:1px solid #d1d1d6;border-radius:12px;outline:0;text-align:center;background:#fff;color:#111}.pk-pz input.pk-in:focus{border-color:#007aff}',
    '.pk-pz-btn{display:block;width:100%;margin-top:10px;border:0;border-radius:12px;background:#007aff;color:#fff;font-size:16px;font-weight:600;padding:11px;cursor:pointer}',
    '.pk-srch{display:flex;align-items:center;gap:8px;background:#eeeef1;border-radius:11px;padding:0 10px}.pk-srch svg{width:18px;height:18px;color:#8a8a8e;flex:none}.pk-srch input{flex:1;border:0;background:none;font-size:16px;padding:10px 0;outline:0;color:#111}',
    '.pk-srch-res{text-align:left;font-size:14px;color:#555;margin-top:12px;white-space:pre-wrap}.pk-srch-res img{display:block;max-width:100%;border-radius:10px;margin-top:8px}',
    /* 時間線排序 */
    '.pk-ord-slots{display:flex;flex-direction:column;gap:6px;margin-bottom:12px}.pk-ord-slot{display:flex;align-items:center;gap:8px;min-height:40px;border:1.5px dashed #d1d1d6;border-radius:12px;padding:6px 10px;text-align:left;font-size:14.5px;cursor:pointer}',
    '.pk-ord-slot em{flex:none;width:22px;height:22px;border-radius:50%;background:#e9e9ee;color:#666;font-style:normal;font-size:12px;display:flex;align-items:center;justify-content:center}.pk-ord-slot.on{border-style:solid;border-color:#007aff;background:#f2f7ff}.pk-ord-slot.on em{background:#007aff;color:#fff}',
    '.pk-ord-pool{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.pk-ord-pool button{border:0;border-radius:18px;background:#eeeef1;padding:8px 13px;font-size:14px;color:#111;cursor:pointer;max-width:100%}.pk-ord-pool button[disabled]{opacity:.25}',
    /* 指認人物 */
    '.pk-who{display:grid;grid-template-columns:repeat(3,1fr);gap:12px 8px}.pk-who button{border:0;background:none;display:flex;flex-direction:column;align-items:center;gap:5px;font-size:13px;color:#111;cursor:pointer;padding:4px}',
    '.pk-spot{position:relative;margin:0 auto;max-width:100%;cursor:crosshair;line-height:0;touch-action:manipulation}.pk-spot img{display:block;width:100%;max-height:52vh;object-fit:contain;border-radius:10px;-webkit-user-select:none;user-select:none}',
    '.pk-spot-m{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid #34c759;box-shadow:0 0 0 2px rgba(255,255,255,.8);pointer-events:none}.pk-spot-m.bad{border-color:#ff3b30;width:20px;height:20px;margin:-10px 0 0 -10px;animation:pkSpotBad .7s forwards}',
    '@keyframes pkSpotBad{to{opacity:0;transform:scale(1.6)}}.pk-spot-n{text-align:center;font-size:13px;color:#8a8d96;margin-top:8px;min-height:1px}',
    '.pk-who .pk-av{width:62px;height:62px;font-size:24px;box-shadow:0 0 0 2px transparent;transition:box-shadow .15s}.pk-who button.bad .pk-av{box-shadow:0 0 0 3px #ff3b30}'
  ].join('\n'));

  /* ================= 謎題元件 ================= */
  function store(host) { return host.storeKey ? host.storeKey('puzzles') : 'pk-puzzles'; }
  function state(host) { var s = (host.load && host.load(store(host), null)) || {}; s.ok = s.ok || {}; s.fail = s.fail || {}; return s; }
  function hashId(def) {
    var o = {}; Object.keys(def || {}).sort().forEach(function (k) { if (k !== 'effects' && k !== 'failEffects' && k !== 'hint') o[k] = def[k]; });
    var s = JSON.stringify(o), h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'z' + (h >>> 0).toString(36);
  }
  function pid(def) { return String(def.id || hashId(def)); }
  function norm(s) {
    return String(s == null ? '' : s).replace(/[\uff01-\uff5e]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xfee0); })
      .replace(/[\s\u3000]+/g, '').replace(/[，。、．,.!?！？「」『』"'~～·・\-_]/g, '').toLowerCase();
  }
  function answers(def) { return [].concat(def.answer == null ? [] : def.answer).map(norm).filter(Boolean); }
  var TYPES = { code: '數字密碼', pattern: '圖形解鎖', text: '文字問答', order: '時間線排序', who: '指認人物', search: '搜尋關鍵字', spot: '照片找東西' };
  var TX = { title: '解開才能繼續', hint: '提示', giveUp: '放棄', giveUpSure: '確定放棄？', wrong: '不對，再想想', retry: '再試一次', timeUp: '時間到！', left: '剩 {n} 秒', ok: '確定', search: '搜尋', noResult: '找不到「{q}」的相關結果', who: '是誰？', clear: '重來', solved: '解開了', useItem: '使用「{name}」', needItem: '好像需要什麼東西才能打開' };

  var P = PK.puzzle = {
    TYPES: TYPES,
    id: pid,
    norm: norm,
    solved: function (host, def) {
      if (!def) return true;
      var id = pid(def);
      if (host.hasFlag && host.hasFlag('puzzle_' + id)) return true;
      return !!state(host).ok[id];
    },
    // 檢查答案（SORT 也用來確認答案寫對了）
    right: function (def, val) {
      var t = def.type || 'code';
      if (t === 'pattern') return [].concat(def.answer || []).join('-') === [].concat(val || []).join('-');
      if (t === 'order') return JSON.stringify(def.items || []) === JSON.stringify(val || []);
      if (t === 'who') return String(def.answer) === String(val);
      if (t === 'item') return String(def.item) === String(val);
      if (t === 'spot') return !!val && P.spotAt(def, val.x, val.y) >= 0;
      if (t === 'search') { var q = norm(val); return !!q && answers(def).some(function (a) { return q.indexOf(a) >= 0; }); }
      if (t === 'code') return String(val) === String(def.answer == null ? '' : def.answer).replace(/\s/g, '');
      return answers(def).indexOf(norm(val)) >= 0;
    },
    // 照片找東西：點的位置（照片的百分比 0～100）在第幾個框裡（-1 = 都不在）；spots: [{ x, y, w, h }]（左上角、寬高，百分比）
    spotAt: function (def, x, y) {
      var sp = def.spots || [];
      for (var i = 0; i < sp.length; i++) { var a = sp[i]; if (x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) return i; }
      return -1;
    },
    open: function (host, def, opts) {
      opts = opts || {};
      return new Promise(function (resolve) { show(host, def || {}, opts, resolve); });
    }
  };

  function show(host, def, opts, resolve) {
    var doc = D(host), t = kit.text(TX, (host.data || {}).puzzleText), type = def.type || 'code', id = pid(def);
    var rootEl = opts.root || doc.getElementById('phone') || doc.body;
    var w = doc.createElement('div'); w.className = 'pk-pz';
    var cancel = opts.cancel !== false;
    w.innerHTML = '<div class="pk-pz-card">' + (cancel ? '<button class="pk-pz-x" data-pz-x aria-label="關閉">×</button>' : '') +
      '<div class="pk-pz-title">' + esc(def.title || t.title) + '</div>' +
      (def.q ? '<div class="pk-pz-q">' + esc(def.q) + '</div>' : '') +
      (def.image && type !== 'spot' ? '<img class="pk-pz-img" src="' + esc(def.image) + '" alt="">' : '') +
      (def.limit ? '<div class="pk-pz-timer"><i></i></div><div class="pk-pz-left"></div>' : '') +
      '<div class="pk-pz-body"></div><div class="pk-pz-msg"></div>' +
      '<div class="pk-pz-foot">' + (def.hint ? '<button data-pz-hint>' + esc(t.hint) + '</button>' : '') + (opts.giveUp ? '<button data-pz-give class="pk-pz-give">' + esc(t.giveUp) + '</button>' : '') + '</div>' +
      '</div>';
    if (getComputedStyle(rootEl).position === 'static') rootEl.style.position = 'relative';
    rootEl.appendChild(w);
    void w.offsetWidth; w.classList.add('show');
    var card = w.firstChild, body = w.querySelector('.pk-pz-body'), msg = w.querySelector('.pk-pz-msg'), ended = false, timer = null, left = 0;

    function finish(v) {
      if (ended) return; ended = true; clearInterval(timer);
      setTimeout(function () { w.classList.remove('show'); setTimeout(function () { w.remove(); }, 260); resolve(v); }, v ? 650 : 0);
    }
    function win() {
      if (ended) return;
      clearInterval(timer);
      var s = state(host); s.ok[id] = 1; if (host.save) host.save(store(host), s);
      if (host.setFlag) host.setFlag('puzzle_' + id);
      kit.apply(host, def.effects);
      var d = doc.createElement('div'); d.className = 'pk-pz-done'; d.textContent = '✓'; card.appendChild(d);
      finish(true);
    }
    function lose() {
      var s = state(host); s.fail[id] = 1; if (host.save) host.save(store(host), s);
      if (host.setFlag) host.setFlag('puzzle_' + id + '_fail');
      kit.apply(host, def.failEffects);
      finish(false);
    }
    function wrong(text) {
      msg.className = 'pk-pz-msg'; msg.textContent = text || def.wrong || t.wrong;
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    }
    function startTimer() {
      if (!def.limit) return;
      left = Math.max(3, +def.limit || 30);
      var bar = w.querySelector('.pk-pz-timer'), lt = w.querySelector('.pk-pz-left');
      function paint() { bar.firstChild.style.transform = 'scaleX(' + (left / (+def.limit || 30)) + ')'; bar.classList.toggle('low', left <= 5); lt.textContent = kit.fill(t.left, { n: left }); }
      bar.firstChild.style.transition = 'none'; paint(); void bar.offsetWidth; bar.firstChild.style.transition = '';
      clearInterval(timer);
      timer = setInterval(function () {
        left--; paint();
        if (left > 0) return;
        clearInterval(timer);
        if (opts.failGo || def.failGo) { msg.textContent = t.timeUp; setTimeout(lose, 900); return; }
        msg.className = 'pk-pz-msg'; msg.innerHTML = esc(t.timeUp) + ' <button data-pz-retry style="border:0;background:none;color:#007aff;font-size:14px;cursor:pointer">' + esc(t.retry) + '</button>';
        body.style.pointerEvents = 'none'; body.style.opacity = '.4';
      }, 1000);
    }
    function try1(val) {
      if (ended || (def.limit && left <= 0)) return false;
      if (P.right(def, val)) { msg.className = 'pk-pz-msg ok'; msg.textContent = def.solvedText || t.solved; win(); return true; }
      wrong(); return false;
    }
    w.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.target.closest('[data-pz-x]')) { finish(null); return; }
      // 放棄：按第一下變成「確定放棄？」，再按一下才算（= 失敗：記錄 puzzle_id_fail、套用失敗之後的效果）
      var gv = e.target.closest('[data-pz-give]');
      if (gv) { if (gv.classList.contains('sure')) lose(); else { gv.classList.add('sure'); gv.textContent = t.giveUpSure; setTimeout(function () { if (!ended) { gv.classList.remove('sure'); gv.textContent = t.giveUp; } }, 3000); } return; }
      if (e.target.closest('[data-pz-hint]')) { var f = w.querySelector('.pk-pz-foot'); if (!w.querySelector('.pk-pz-hint')) f.insertAdjacentHTML('afterend', '<div class="pk-pz-hint">' + esc(def.hint) + '</div>'); return; }
      if (e.target.closest('[data-pz-retry]')) { msg.textContent = ''; body.style.pointerEvents = ''; body.style.opacity = ''; build(); startTimer(); return; }
    });
    ['pointerdown', 'touchstart', 'mousedown'].forEach(function (ev) { w.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });

    function build() {
      var f = BUILD[type] || BUILD.text;
      body.innerHTML = '';
      f(host, def, body, try1, t, msg);
    }
    build(); startTimer();
  }

  var BUILD = {
    // 道具：背包裡有那個道具（js/engine/items.js）才能用；consume: true = 用掉
    item: function (host, def, body, try1, t) {
      var I = PK.items, has = !!(I && def.item && I.has(host, def.item)), nm = I && I.name ? I.name(host, def.item) : def.item;
      body.innerHTML = has ? '<button type="button" class="pk-pz-use" data-pz-use>' + esc(kit.fill(t.useItem, { name: nm })) + '</button>' : '<div class="pk-pz-need">' + esc(def.need || t.needItem) + '</div>';
      var b = body.querySelector('[data-pz-use]');
      if (b) b.addEventListener('click', function () { if (try1(String(def.item)) && def.consume && I) I.take(host, [def.item]); });
    },
    code: function (host, def, body, try1) {
      var len = String(def.answer == null ? '' : def.answer).replace(/\s/g, '').length || 4, cur = '';
      body.innerHTML = '<div class="pk-code-dots">' + new Array(len + 1).join('<i></i>') + '</div><div class="pk-code-keys">' +
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map(function (k) { return k ? '<button data-k="' + k + '"' + (k === '⌫' ? ' class="nb"' : '') + '>' + k + '</button>' : '<span></span>'; }).join('') + '</div>';
      function paint() { [].forEach.call(body.querySelectorAll('.pk-code-dots i'), function (d, i) { d.classList.toggle('on', i < cur.length); }); }
      body.addEventListener('click', function (e) {
        var b = e.target.closest('[data-k]'); if (!b) return;
        var k = b.getAttribute('data-k');
        if (k === '⌫') cur = cur.slice(0, -1); else if (cur.length < len) cur += k;
        paint();
        if (cur.length === len) setTimeout(function () { if (!try1(cur)) { cur = ''; paint(); } }, 120);
      });
    },
    pattern: function (host, def, body, try1) {
      var size = 240, pos = [];
      for (var i = 0; i < 9; i++) pos.push([40 + (i % 3) * 80, 40 + Math.floor(i / 3) * 80]);
      body.innerHTML = '<div class="pk-pat"><svg viewBox="0 0 240 240"><polyline fill="none" stroke="#007aff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/></svg>' +
        pos.map(function (p, i) { return '<b data-n="' + (i + 1) + '" style="left:' + (p[0] / 2.4) + '%;top:' + (p[1] / 2.4) + '%"></b>'; }).join('') + '</div>';
      var pad = body.firstChild, line = pad.querySelector('polyline'), seq = [], down = false, tip = null;
      function paint() {
        [].forEach.call(pad.querySelectorAll('b'), function (b) { b.classList.toggle('on', seq.indexOf(+b.getAttribute('data-n')) >= 0); });
        var pts = seq.map(function (n) { return pos[n - 1].join(','); }); if (tip && down) pts.push(tip.join(','));
        line.setAttribute('points', pts.join(' '));
      }
      function at(e) {
        var r = pad.getBoundingClientRect(), x = (e.clientX - r.left) * size / r.width, y = (e.clientY - r.top) * size / r.height;
        tip = [x, y];
        for (var i = 0; i < 9; i++) { var dx = x - pos[i][0], dy = y - pos[i][1]; if (dx * dx + dy * dy < 30 * 30 && seq.indexOf(i + 1) < 0) { seq.push(i + 1); break; } }
        paint();
      }
      pad.addEventListener('pointerdown', function (e) { if (pad.classList.contains('bad')) return; down = true; seq = []; try { pad.setPointerCapture(e.pointerId); } catch (x) {} at(e); e.preventDefault(); });
      pad.addEventListener('pointermove', function (e) { if (down) at(e); });
      function up() {
        if (!down) return; down = false; tip = null; paint();
        if (seq.length < 2) { seq = []; paint(); return; }
        if (!try1(seq.slice())) { pad.classList.add('bad'); setTimeout(function () { pad.classList.remove('bad'); seq = []; paint(); }, 700); }
      }
      pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    },
    text: function (host, def, body, try1, t) {
      body.innerHTML = '<input class="pk-in" type="text" autocomplete="off" autocapitalize="off" placeholder="' + esc(def.placeholder || '') + '"><button class="pk-pz-btn">' + esc(t.ok) + '</button>';
      var inp = body.firstChild;
      function go() { if (String(inp.value).trim() && !try1(inp.value)) inp.select(); }
      body.querySelector('button').addEventListener('click', go);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 300);
    },
    search: function (host, def, body, try1, t, msg) {
      body.innerHTML = '<div class="pk-srch"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="2" fill="none"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
        '<input type="search" autocomplete="off" autocapitalize="off" placeholder="' + esc(def.placeholder || t.search) + '"></div><div class="pk-srch-res"></div>';
      var inp = body.querySelector('input'), res = body.querySelector('.pk-srch-res');
      inp.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return; e.preventDefault();
        var q = String(inp.value).trim(); if (!q) return;
        if (P.right(def, q)) { res.innerHTML = (def.found ? esc(def.found) : '') + (def.foundImage ? '<img src="' + esc(def.foundImage) + '" alt="">' : ''); try1(q); }
        else { res.textContent = ''; msg.textContent = ''; try1('\u0000'); msg.textContent = kit.fill(t.noResult, { q: q }); }
      });
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 300);
    },
    order: function (host, def, body, try1, t) {
      var items = (def.items || []).map(String), n = items.length, pick = [];
      var pool = items.map(function (x, i) { return i; });
      for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
      if (n > 1 && pool.every(function (x, i) { return x === i; })) pool.push(pool.shift());   // 打亂後剛好是正確順序：換一下
      function paint() {
        body.innerHTML = '<div class="pk-ord-slots">' + items.map(function (x, i) {
          var k = pick[i]; return '<div class="pk-ord-slot' + (k != null ? ' on' : '') + '" data-slot="' + i + '"><em>' + (i + 1) + '</em><span>' + (k != null ? esc(items[k]) : '') + '</span></div>';
        }).join('') + '</div><div class="pk-ord-pool">' + pool.map(function (k) { return '<button data-pk="' + k + '"' + (pick.indexOf(k) >= 0 ? ' disabled' : '') + '>' + esc(items[k]) + '</button>'; }).join('') + '</div>';
      }
      body.addEventListener('click', function (e) {
        var b = e.target.closest('[data-pk]'), s = e.target.closest('[data-slot]');
        if (b && !b.disabled) { pick.push(+b.getAttribute('data-pk')); paint(); if (pick.length === n) setTimeout(function () { if (!try1(pick.map(function (k) { return items[k]; }))) { pick = []; paint(); } }, 200); }
        else if (s && pick[+s.getAttribute('data-slot')] != null) { pick = pick.slice(0, +s.getAttribute('data-slot')); paint(); }
      });
      paint();
    },
    who: function (host, def, body, try1) {
      var ops = (def.options && def.options.length ? def.options : ((host.data || {}).cast || []).map(function (c) { return c.id; })).map(function (x) { return kit.person(host, x); });
      body.innerHTML = '<div class="pk-who">' + ops.map(function (p) { return '<button data-who="' + esc(p.id) + '">' + kit.avatar(p.avatar, p.name) + '<span>' + esc(p.name) + '</span></button>'; }).join('') + '</div>';
      body.addEventListener('click', function (e) {
        var b = e.target.closest('[data-who]'); if (!b) return;
        if (!try1(b.getAttribute('data-who'))) { b.classList.add('bad'); setTimeout(function () { b.classList.remove('bad'); }, 900); }
      });
    }
  };
  /* 照片找東西：點照片上對的地方。all: true = 每個框都要找到；只有一個框或沒寫 all = 點到任何一個就算
   *   { type: "spot", image: "照片", spots: [{ x: 40, y: 22, w: 12, h: 10 }], all: false } */
  BUILD.spot = function (host, def, body, try1, t, msg) {
    var found = {}, n = (def.spots || []).length;
    body.innerHTML = '<div class="pk-spot"><img src="' + esc(def.image || '') + '" alt="" draggable="false"></div><div class="pk-spot-n"></div>';
    var box = body.querySelector('.pk-spot'), cnt = body.querySelector('.pk-spot-n');
    function paint() { cnt.textContent = def.all && n > 1 ? Object.keys(found).length + ' / ' + n : ''; }
    function mark(x, y, cls) { var m = D(host).createElement('i'); m.className = 'pk-spot-m ' + cls; m.style.left = x + '%'; m.style.top = y + '%'; box.appendChild(m); if (cls === 'bad') setTimeout(function () { m.remove(); }, 700); }
    box.addEventListener('click', function (e) {
      var r = box.getBoundingClientRect(); if (!r.width) return;
      var x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100, i = P.spotAt(def, x, y);
      if (i < 0) { mark(x, y, 'bad'); try1({ x: -1, y: -1 }); return; }
      if (found[i]) return;
      found[i] = 1; if (msg) msg.textContent = ''; var a = def.spots[i]; mark(a.x + a.w / 2, a.y + a.h / 2, 'ok'); paint();
      if (!def.all || Object.keys(found).length >= n) try1({ x: x, y: y });
    });
    paint();
  };
  BUILD.timed = BUILD.code;
})(typeof window !== 'undefined' ? window : this);
