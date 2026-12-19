/* PhoneKit 手機引擎：瀏覽器（Safari 風格；圖示用 sosho 的指南針）
 *   正本在 SORT 的 engine/；遊戲裡的 js/engine/ 是複本（在 SORT 按「更新引擎」才會換）
 *   要先載入 engine/kit.js
 *   #/browser          起始頁（書籤、最近瀏覽）
 *   #/browser/s/字     搜尋結果
 *   #/browser/p/id     一個網頁
 *
 * 資料：data.js 的 browser
 *   browser: {
 *     engine: "Google"（搜尋引擎的名字，可省略）,
 *     pages: [{
 *       id: "w1", url: "news.example.com/2025/0921", title: "標題", image: "封面圖", site: "網站名稱",
 *       text: "內文（一行一段；# 開頭 = 小標題；![](images/xxx.jpg) = 圖片；[文字](w2) = 連到另一頁）",
 *       keywords: ["搜尋得到的字", …]（打的字裡有其中一個就會出現在搜尋結果；沒寫 = 標題裡的字）,
 *       secret: true（只有完整打對網址或關鍵字才找得到，標題搜不到）, bookmark: true（放在書籤）,
 *       from, until, if（什麼時候出現）, clue: "線索"（打開就找到）, puzzle: { 謎題 }（打開前要解開）
 *     }],
 *     searches: ["手機裡原本就有的搜尋紀錄", …]（最上面 = 最近；玩家可以點來搜、逐條刪；成員手機各自一份）,
 *     text: { … }
 *   }
 *   旗標：打開網頁 web_網頁id；搜尋過某個字 websearch_字（去掉空白、小寫）
 *   瀏覽紀錄、搜尋紀錄存在 storeKey('browser')（每支手機分開）：sAdd = 玩家搜過的（新的在前）、sDel = 刪掉的 */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };

  PK.apps.browser = function (host) {
  var K = PK.kit, KEY = host.storeKey ? host.storeKey('browser') : 'browser';
  var T_DEFAULT = { title: '瀏覽器', search: '搜尋或輸入網址', bookmarks: '書籤', history: '最近瀏覽', noResult: '找不到「{q}」的相關結果', results: '約 {n} 項結果', back: '返回', cancel: '取消', empty: '沒有書籤', recent: '最近搜尋', del: '刪除' };
  var ICON = {
    search: '<svg viewBox="0 0 24 24" width="16" height="16"><circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="2" fill="none"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    lockS: '<svg viewBox="0 0 24 24" width="11" height="11"><rect x="5" y="10" width="14" height="11" rx="2.5" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>'
  };
  function S() { return host; }
  function DOC() { return host.doc || document; }
  function B() { return S().data.browser || { pages: [] }; }
  function esc(s) { return S().esc(s); }
  function T() { return K.text(T_DEFAULT, B().text); }
  function state() { var s = S().load(KEY, null) || {}; s.hist = s.hist || []; s.sAdd = s.sAdd || []; s.sDel = s.sDel || []; return s; }
  // 搜尋紀錄 = 玩家搜過的 ＋ 原本就有的（data 的 searches），拿掉刪過的；同一個字只留最新那次
  function searches() {
    var s = state(), seen = {};
    return s.sAdd.concat([].concat(B().searches || [])).filter(function (q) {
      q = String(q || '').trim(); var k = norm(q);
      if (!k || seen[k] || s.sDel.indexOf(k) >= 0) return false; seen[k] = 1; return true;
    }).slice(0, 15);
  }
  function addSearch(q) {
    var s = state(), k = norm(q);
    s.sAdd = [q].concat(s.sAdd.filter(function (x) { return norm(x) !== k; })).slice(0, 30);
    s.sDel = s.sDel.filter(function (x) { return x !== k; });
    S().save(KEY, s);
  }
  function delSearch(q) {
    var s = state(), k = norm(q);
    s.sAdd = s.sAdd.filter(function (x) { return norm(x) !== k; });
    if (s.sDel.indexOf(k) < 0) s.sDel.push(k);
    S().save(KEY, s);
  }

  K.section(host, 'browser');
  K.style(host, 'pk-browser-css', [
    '.browser-app .app-scroll{background:#f2f2f7}',
    '.br-bar{position:sticky;top:0;z-index:5;padding:48px 12px 10px;background:rgba(242,242,247,.95);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);display:flex;gap:8px;align-items:center}',
    '.br-bar form{flex:1;display:flex;align-items:center;gap:6px;background:#e3e3e8;border-radius:12px;padding:0 10px;color:#8a8a8e}',
    '.br-bar input{flex:1;min-width:0;border:0;background:none;font-size:16px;padding:9px 0;outline:0;color:#000;text-align:left}',
    '.br-bar .br-url{flex:1;text-align:center;font-size:15px;color:#000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:9px 0;display:flex;align-items:center;justify-content:center;gap:4px}',
    '.br-bar .pk-back{flex:none}',
    '.br-h{font-size:20px;font-weight:700;margin:16px 16px 10px}',
    '.br-bm{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 6px;padding:0 12px}.br-bm a{display:flex;flex-direction:column;align-items:center;gap:6px;color:#000;text-decoration:none;font-size:11.5px;text-align:center}',
    '.br-bm .ic{width:58px;height:58px;border-radius:13px;background:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;color:#555;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.08)}.br-bm .ic img{width:100%;height:100%;object-fit:cover}.br-bm span{max-width:70px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.br-card{background:#fff;border-radius:12px;margin:0 12px 10px;overflow:hidden}',
    '.br-res{display:block;padding:12px 14px;color:#000;text-decoration:none;border-bottom:.5px solid rgba(0,0,0,.1)}.br-res:last-child{border:0}.br-res small{display:block;color:#5f6368;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.br-res b{display:block;color:#1a0dab;font-size:17px;font-weight:500;margin:2px 0}.br-res p{margin:0;font-size:13.5px;color:#4d5156;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.br-sr{display:flex;align-items:center;gap:10px;padding:11px 8px 11px 14px;border-bottom:.5px solid rgba(0,0,0,.1);color:#000}.br-sr:last-child{border:0}.br-sr>svg{color:#8a8a8e;flex:none}',
    '.br-sr a{flex:1;min-width:0;color:#000;text-decoration:none;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.br-sr button{flex:none;border:0;background:none;color:#8a8a8e;font-size:18px;line-height:1;padding:4px 8px;cursor:pointer}',
    '.br-n{font-size:12.5px;color:#70757a;margin:0 16px 8px}',
    '.br-page{background:#fff;min-height:100%;padding:16px 18px 60px;font-size:16px;line-height:1.7;color:#222}.br-page .site{font-size:12.5px;color:#888;margin-bottom:6px}.br-page h1{font-size:23px;line-height:1.35;margin:0 0 12px}.br-page h2{font-size:18px;margin:18px 0 6px}',
    '.br-page p{margin:0 0 12px;white-space:pre-wrap;word-break:break-word}.br-page img,.br-page video{display:block;max-width:100%;border-radius:8px;margin:10px 0}.br-page a{color:#1a0dab}'
  ].join('\n'));

  function pages() { return (B().pages || []).map(function (p, i) { return Object.assign({ _i: i }, p); }).filter(function (p) { return K.shows(host, p); }); }
  function page(id) { return pages().filter(function (p) { return String(p.id) === String(id); })[0] || null; }
  var norm = PK.puzzle.norm;
  function urlOf(p) { return String(p.url || (p.id + '.web')).replace(/^https?:\/\//, ''); }
  function host1(p) { return urlOf(p).split('/')[0]; }
  // 搜尋：完整網址 → 直接打開；關鍵字 → 列出結果
  function find(q) {
    var n = norm(q); if (!n) return [];
    return pages().filter(function (p) {
      if (norm(urlOf(p)) === n || norm(p.url) === n) return true;
      var kw = [].concat(p.keywords || []).map(norm).filter(Boolean);
      if (kw.some(function (k) { return n.indexOf(k) >= 0 || (k.length >= 2 && k.indexOf(n) >= 0 && n.length >= 2 && !p.secret); })) return true;
      if (p.secret) return false;
      return n.length >= 2 && (norm(p.title).indexOf(n) >= 0 || norm(p.site).indexOf(n) >= 0);
    });
  }
  function snippet(p) { return String(p.text || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#+\s*/gm, '').replace(/\s+/g, ' ').trim().slice(0, 90); }
  function bar(o) {
    var t = T();
    return '<div class="br-bar">' + (o.back ? '<a class="pk-back" href="#/browser" data-pk-back="#/browser">' + K.ICON.back + '</a>' : '') +
      (o.url ? '<div class="br-url" data-br-edit>' + ICON.lockS + esc(o.url) + '</div>' :
        '<form data-br-form>' + ICON.search + '<input type="search" name="q" autocomplete="off" autocapitalize="off" placeholder="' + esc(t.search) + '" value="' + esc(o.q || '') + '"></form>') + '</div>';
  }
  function scroll() { return S().$('#browser-scroll'); }
  function renderHome() {
    var t = T(), bm = pages().filter(function (p) { return p.bookmark; }), hist = state().hist.map(page).filter(Boolean).slice(0, 10);
    scroll().innerHTML = bar({}) + '<div class="br-h">' + esc(t.bookmarks) + '</div>' +
      (bm.length ? '<div class="br-bm">' + bm.map(function (p) {
        return '<a href="#/browser/p/' + encodeURIComponent(p.id) + '"><span class="ic">' + (p.image ? '<img src="' + esc(p.image) + '" alt="">' : esc(String(p.site || p.title || '?').charAt(0))) + '</span><span>' + esc(p.site || p.title || '') + '</span></a>';
      }).join('') + '</div>' : '<div class="br-n">' + esc(t.empty) + '</div>') +
      recentHtml() +
      (hist.length ? '<div class="br-h">' + esc(t.history) + '</div><div class="br-card">' + hist.map(res).join('') + '</div>' : '');
  }
  function recentHtml() {
    var t = T(), list = searches(); if (!list.length) return '';
    return '<div class="br-h">' + esc(t.recent) + '</div><div class="br-card">' + list.map(function (q) {
      return '<div class="br-sr">' + ICON.search + '<a href="#/browser/s/' + encodeURIComponent(q) + '">' + esc(q) + '</a><button type="button" data-br-del="' + esc(q) + '" aria-label="' + esc(t.del) + '">✕</button></div>';
    }).join('') + '</div>';
  }
  function res(p) { return '<a class="br-res" href="#/browser/p/' + encodeURIComponent(p.id) + '"><small>' + esc(p.site ? p.site + ' › ' : '') + esc(host1(p)) + '</small><b>' + esc(p.title || urlOf(p)) + '</b><p>' + esc(snippet(p)) + '</p></a>'; }
  function renderSearch(q) {
    var t = T(), list = find(q);
    if (host.setFlag) host.setFlag('websearch_' + norm(q));
    addSearch(q);
    scroll().innerHTML = bar({ q: q, back: true }) + (list.length ? '<div class="br-n">' + esc(K.fill(t.results, { n: list.length })) + '</div><div class="br-card">' + list.map(res).join('') + '</div>' :
      '<div class="pk-empty">' + esc(K.fill(t.noResult, { q: q })) + '</div>');
  }
  // 內文：一行一段；# 小標題；![](圖)；[文字](網頁id)
  function body(text) {
    return String(text || '').split(/\n/).map(function (l) {
      if (!l.trim()) return '';
      var m = /^\s*!\[[^\]]*\]\(([^)]+)\)\s*$/.exec(l); if (m) return K.media(m[1].trim());
      var h = /^\s*#+\s*(.*)$/.exec(l); if (h) return '<h2>' + esc(h[1]) + '</h2>';
      var out = '', re = /\[([^\]]+)\]\(([^)]+)\)/g, last = 0, x;
      while ((x = re.exec(l))) { out += esc(l.slice(last, x.index)) + '<a href="' + (/^#\//.test(x[2].trim()) ? esc(x[2].trim()) : '#/browser/p/' + encodeURIComponent(x[2].trim())) + '">' + esc(x[1]) + '</a>'; last = re.lastIndex; }
      return '<p>' + out + esc(l.slice(last)) + '</p>';
    }).join('');
  }
  function renderPage(p) {
    scroll().innerHTML = bar({ url: host1(p), back: true }) + '<div class="br-page">' + (p.site ? '<div class="site">' + esc(p.site) + '</div>' : '') +
      (p.title ? '<h1>' + esc(p.title) + '</h1>' : '') + (p.image ? K.media(p.image) : '') + body(p.text) + '</div>';
    var s = state(); s.hist = [p.id].concat(s.hist.filter(function (k) { return k !== p.id; })).slice(0, 20); S().save(KEY, s);
    if (host.setFlag) host.setFlag('web_' + p.id);
    if (p.clue) K.clue(host, p.clue);
  }

  var cur = null;
  function route(parts) {
    parts = parts || [];
    cur = null;
    if (parts[0] === 's') { renderSearch(parts.slice(1).join('/')); scroll().scrollTop = 0; return; }
    if (parts[0] === 'p') {
      var p = page(parts[1]);
      if (!p) { scroll().innerHTML = bar({ back: true }) + '<div class="pk-empty">' + esc(K.fill(T().noResult, { q: parts[1] || '' })) + '</div>'; return; }
      cur = { list: 'pages', i: p._i, id: p.id };
      if (K.locked(host, p)) { renderHome(); K.guard(host, p, function () { renderPage(p); }, '#/browser'); } else renderPage(p);
      scroll().scrollTop = 0;
      return;
    }
    renderHome(); scroll().scrollTop = 0;
  }

  DOC().addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('[data-br-form]'); if (!f) return;
    var app = DOC().getElementById('app-browser'); if (!app || !app.contains(f)) return;
    e.preventDefault();
    var q = String(f.elements.q.value || '').trim(); if (!q) return;
    addSearch(q);
    var exact = pages().filter(function (p) { return norm(urlOf(p)) === norm(q); })[0];
    if (exact) { S().replaceHash('#/browser/p/' + encodeURIComponent(exact.id)); return; }
    S().replaceHash('#/browser/s/' + encodeURIComponent(q));
  }, true);
  DOC().addEventListener('click', function (e) {
    var app = DOC().getElementById('app-browser');
    if (!app || !app.contains(e.target)) return;
    var el;
    if ((el = e.target.closest('[data-br-del]'))) { delSearch(el.getAttribute('data-br-del')); var c = el.closest('.br-card'); if (c && c.children.length <= 1) { c.previousElementSibling.remove(); c.remove(); } else el.closest('.br-sr').remove(); return; }
    if (e.target.closest('[data-br-edit]')) { scroll().querySelector('.br-bar').outerHTML = bar({ back: true }); var i = scroll().querySelector('input'); if (i) i.focus(); return; }
    if ((el = e.target.closest('[data-pk-back]'))) { e.preventDefault(); S().goBack(el.getAttribute('data-pk-back')); return; }
  });

  return { route: route, api: { current: function () { return cur; }, find: find } };
  };
})(typeof window !== 'undefined' ? window : this);
