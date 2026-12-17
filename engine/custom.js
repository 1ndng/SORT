/* =========================================================
 * 自訂 App（PhoneKit）：作者自己取名、自己放圖示的「清單 → 一筆」App（日記、相簿、新聞、病歷、筆記本…）
 *   一個遊戲可以有好幾個；每個 App 的代碼（id）就是網址：#/ca1、#/ca1/i/一筆的id
 *
 * 資料：data.js 的 customApps
 *   customApps: [{
 *     id: "ca1", name: "日記", sub: "上面的一句副標（可省略）",
 *     style: "list"（一行一筆：標題、日期、摘要）| "grid"（兩欄卡片：大圖＋標題）| "feed"（直接一篇一篇往下滑，不用點進去）,
 *     color: "#5b4b8a"（App 的主色，可省略）, bg: "#f4f3f8"（底色，可省略）,
 *     list: [{ id: "e1", title: "標題", sub: "日期或一句小字", text: "內文（可以放 [文字](#/…) 連結；![](圖片) 插圖）", image: "圖片",
 *              from, until, if（什麼時候出現）, clue（打開就找到的覺醒線索）, puzzle（打開前要解開）, effects（打開時的效果，只算一次） }],
 *     empty: "沒有內容時的字"
 *   }]
 *   主畫面：home.icons 放 { id: "ca1", label: "日記", icon: "圖片或 data:image/svg+xml…" }
 *   旗標：打開一筆 view_ca1_e1（App 代碼_一筆代碼）
 * ========================================================= */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };

  // 給遊戲、SORT 用：有哪些自訂 App
  PK.customIds = function (data) { return ((data || {}).customApps || []).filter(function (a) { return a && /^[a-z][a-z0-9_]*$/i.test(String(a.id || '')); }).map(function (a) { return String(a.id); }); };
  // 沒有放圖示時的圖示：色塊＋一個字（或 emoji）
  PK.customIcon = function (label, color) {
    var ch = Array.from(String(label || '？').trim())[0] || '？', c = color || '#6f52e8';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="27" fill="' + c + '"/><text x="60" y="62" font-family="-apple-system,PingFang TC,Noto Sans TC,sans-serif" font-size="58" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="central">' +
      ch.replace(/[<>&"]/g, '') + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };

  PK.apps.custom = function (host, appId) {
    var K = PK.kit, id = String(appId), KEY = host.storeKey ? host.storeKey('custom_' + id) : 'custom_' + id;
    function S() { return host; }
    function DOC() { return host.doc || document; }
    function esc(s) { return K.esc(s); }
    function A() { var a = ((host.data || {}).customApps || []).filter(function (x) { return x && String(x.id) === id; })[0]; return a || { id: id, list: [] }; }
    function scroll() { return S().$('#' + id + '-scroll'); }
    function items() { return (A().list || []).map(function (x, i) { return Object.assign({ _i: i }, x); }).filter(function (x) { return x && x.id != null && (host.edit || K.shows(host, x)); }); }
    function item(xid) { return items().filter(function (x) { return String(x.id) === String(xid); })[0] || null; }
    function seen() { return S().load(KEY, null) || {}; }
    var ICON = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9.5" cy="9.5" r="1.8" fill="currentColor"/><path d="M5 18l5-5 3 3 2.5-2.5L20 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';

    var sec = K.section(host, id);
    sec.classList.add('ca-app');
    K.style(host, 'pk-custom-css', [
      '.ca-app .app-scroll{background:var(--ca-bg,#f4f3f8)}',
      '.ca-list{margin:0 14px 24px;background:#fff;border-radius:14px;overflow:hidden}',
      '.ca-row{display:flex;gap:12px;align-items:center;padding:12px 14px;color:#111;text-decoration:none;border-bottom:.5px solid #e4e4ea;position:relative}.ca-row:last-child{border-bottom:0}',
      '.ca-row .th{width:52px;height:52px;border-radius:10px;object-fit:cover;flex:none;background:#eee}',
      '.ca-row div{flex:1;min-width:0}.ca-row b{display:block;font-size:16px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ca-row small{display:block;font-size:12.5px;color:#8a8a8e;margin-top:2px}.ca-row p{margin:3px 0 0;font-size:14px;color:#555;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ca-dot{position:absolute;right:12px;top:12px;width:8px;height:8px;border-radius:50%;background:var(--ca-c,#6f52e8)}',
      '.ca-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:0 14px 24px}',
      '.ca-card{background:#fff;border-radius:14px;overflow:hidden;color:#111;text-decoration:none;position:relative}.ca-card .im{aspect-ratio:1;background:#ebe8f5;display:flex;align-items:center;justify-content:center;color:var(--ca-c,#6f52e8)}.ca-card .im img{width:100%;height:100%;object-fit:cover}.ca-card .im svg{width:34px;height:34px}',
      '.ca-card b{display:block;font-size:14px;font-weight:600;padding:8px 10px 0;line-height:1.35}.ca-card small{display:block;font-size:12px;color:#8a8a8e;padding:2px 10px 10px}',
      '.ca-feed{padding:0 14px 30px}.ca-post{background:#fff;border-radius:14px;padding:14px 16px;margin-bottom:12px}.ca-post h3{margin:0 0 2px;font-size:17px}.ca-post small{color:#8a8a8e;font-size:12.5px}.ca-post img.im{width:100%;border-radius:10px;margin-top:10px;display:block}.ca-post p{margin:10px 0 0;font-size:15px;line-height:1.65;white-space:pre-wrap}',
      '.ca-post.locked{display:flex;align-items:center;gap:8px;color:#8a8a8e;cursor:pointer}',
      '.ca-page{background:#fff;min-height:100%;padding-bottom:40px}.ca-page img.hero{width:100%;display:block;max-height:60vh;object-fit:cover}',
      '.ca-page h2{margin:16px 18px 4px;font-size:22px;line-height:1.35}.ca-page .sub{margin:0 18px 12px;font-size:13px;color:#8a8a8e}.ca-page .tx{margin:0 18px;font-size:16px;line-height:1.7;color:#222;white-space:pre-wrap;overflow-wrap:anywhere}.ca-page .tx img{max-width:100%;border-radius:10px;display:block;margin:8px 0}',
      '.ca-lock{color:#8a8a8e;font-size:13px;display:inline-flex;align-items:center;gap:4px}'
    ].join('\n'));
    function paintVars() { var a = A(); sec.style.setProperty('--ca-c', a.color || '#6f52e8'); sec.style.setProperty('--ca-bg', a.bg || '#f4f3f8'); }
    // 內文：連結（K.rich）＋ ![](圖片) 插圖
    function body(t) {
      var imgs = [], s = String(t || '').replace(/!\[[^\]]*\]\(([^)\s]+)\)/g, function (m, src) { imgs.push(src); return '\u0000' + (imgs.length - 1) + '\u0000'; });
      return K.rich(s).replace(/\u0000(\d+)\u0000/g, function (m, i) { return '<img src="' + esc(imgs[+i]) + '" alt="" loading="lazy">'; });
    }
    function opened(x) {
      if (host.setFlag) host.setFlag('view_' + id + '_' + x.id);
      if (x.clue) K.clue(host, x.clue);
      var s = seen();
      if (!s[x.id]) { s[x.id] = 1; S().save(KEY, s); if (x.effects && !host.edit) K.apply(host, x.effects); }
    }
    function renderList() {
      var a = A(), L = items(), st = a.style || 'list', s = seen(), lk = function (x) { return K.locked(host, x) && !host.edit; };
      var h = K.big(a.name || '', a.sub || '');
      if (!L.length) h += '<div class="pk-empty">' + esc(a.empty || '還沒有內容') + '</div>';
      else if (st === 'grid') h += '<div class="ca-grid">' + L.map(function (x) {
        return '<a class="ca-card" href="#/' + id + '/i/' + encodeURIComponent(x.id) + '"><div class="im">' + (x.image && !lk(x) ? '<img src="' + esc(x.image) + '" alt="" loading="lazy">' : lk(x) ? K.lockIcon : ICON) + '</div><b>' + esc(x.title || '') + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '<small></small>') + '</a>';
      }).join('') + '</div>';
      else if (st === 'feed') {
        h += '<div class="ca-feed">' + L.map(function (x) {
          if (lk(x)) return '<a class="ca-post locked" href="#/' + id + '/i/' + encodeURIComponent(x.id) + '">' + K.lockIcon + '<b>' + esc(x.title || '') + '</b></a>';
          return '<div class="ca-post"><h3>' + esc(x.title || '') + '</h3>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + (x.image ? '<img class="im" src="' + esc(x.image) + '" alt="" loading="lazy">' : '') + (x.text ? '<p>' + body(x.text) + '</p>' : '') + '</div>';
        }).join('') + '</div>';
      }
      else h += '<div class="ca-list">' + L.map(function (x) {
        var first = String(x.text || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').split('\n').filter(Boolean)[0] || '';
        return '<a class="ca-row" href="#/' + id + '/i/' + encodeURIComponent(x.id) + '">' + (x.image && !lk(x) ? '<img class="th" src="' + esc(x.image) + '" alt="" loading="lazy">' : '') +
          '<div><b>' + esc(x.title || '') + '</b>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + (lk(x) ? '<span class="ca-lock">' + K.lockIcon + '</span>' : first ? '<p>' + esc(first) + '</p>' : '') + '</div>' + (!s[x.id] && !host.edit ? '<i class="ca-dot"></i>' : '') + '</a>';
      }).join('') + '</div>';
      scroll().innerHTML = h;
      // 一篇一篇往下滑：看得到的就算打開過
      if (st === 'feed') L.forEach(function (x) { if (!lk(x)) opened(x); });
    }
    function renderItem(x) {
      var a = A();
      scroll().innerHTML = K.head({ back: '#/' + id, backLabel: a.name || '', title: '' }) + '<div class="ca-page">' + (x.image ? '<img class="hero" src="' + esc(x.image) + '" alt="">' : '') +
        '<h2>' + esc(x.title || '') + '</h2>' + (x.sub ? '<div class="sub">' + esc(x.sub) + '</div>' : '') + (x.text ? '<div class="tx">' + body(x.text) + '</div>' : '') + '</div>';
      opened(x);
    }
    var cur = null;
    function route(parts) {
      parts = parts || []; cur = null; paintVars();
      var ov = S().$('#' + id + '-overlay'); if (ov) ov.innerHTML = '';
      if (parts[0] === 'i') {
        var x = item(parts[1]); if (!x) { S().replaceHash('#/' + id); return; }
        cur = { list: 'list', i: x._i, id: x.id };
        if (K.locked(host, x)) { renderList(); K.guard(host, x, function () { renderItem(x); }, '#/' + id); } else renderItem(x);
      } else renderList();
      if (scroll()) scroll().scrollTop = 0;
    }
    DOC().addEventListener('click', function (e) {
      var app = DOC().getElementById('app-' + id);
      if (!app || !app.contains(e.target)) return;
      var el = e.target.closest('[data-pk-back]');
      if (el) { e.preventDefault(); S().goBack(el.getAttribute('data-pk-back')); }
    });
    return { route: route, api: { current: function () { return cur; } } };
  };
})(typeof window !== 'undefined' ? window : this);
