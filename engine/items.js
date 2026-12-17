/* =========================================================
 * 道具 App（PhoneKit）：撿到的東西放進背包，可以看、可以組合；也可以拿去開鎖（謎題 type: "item"）
 *   #/items          背包（拿到的道具）
 *   #/items/i/id     一個道具（圖片、說明、「和別的道具組合」）
 *
 * 資料：data.js 的 items
 *   items: {
 *     name: "道具"（App 的標題，可省略）,
 *     list: [{ id: "key", name: "生鏽的鑰匙", image: "images/xxx.jpg", text: "說明（可以放 [文字](#/…) 連結）" }],
 *     combos: [{ a: "photo1", b: "photo2", make: "photo", keep: false（true = 組合後原本的不會不見）, text: "組合成功時的字", effects: { 效果 } }],
 *     text: { … }（畫面上的字，見 T_DEFAULT）
 *   }
 *   拿到道具：效果寫 give: ["key"]；用掉：take: ["key"]（遊戲的 js/rules.js 接）
 *   條件：item: "key"（有這個道具）、item: ["a", "b"]（都有）
 *   開鎖：謎題 { type: "item", item: "key", consume: true（用掉）, q: "門鎖住了" }（js/engine/kit.js）
 *   旗標：拿到 item_道具id；組合 combo_組合出來的id；打開道具 itemview_道具id
 *   玩家拿到的道具存在 storeKey('items')，重新開始會清掉
 * ========================================================= */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };
  var T_DEFAULT = { title: '道具', empty: '還沒有道具', got: '得到「{name}」', combine: '和別的道具組合', pick: '要和哪個組合？', noOther: '沒有別的道具可以組合', cantCombine: '好像沒辦法組合', made: '組合成「{name}」', cancel: '取消', used: '用掉了「{name}」' };
  function store(host) { return host.storeKey ? host.storeKey('items') : 'items'; }
  function I(host) { return (host.data || {}).items || { list: [] }; }
  function T(host) { var t = PK.kit.text(T_DEFAULT, I(host).text); if (I(host).name) t.title = I(host).name; return t; }
  function state(host) { var s = host.load(store(host), null) || {}; s.have = s.have || []; s.fresh = s.fresh || {}; return s; }
  function def(host, id) { return (I(host).list || []).filter(function (x) { return String(x.id) === String(id); })[0] || null; }
  function nameOf(host, id) { var d = def(host, id); return d ? d.name || d.id : String(id); }

  // 給遊戲用：有沒有、給、拿走（quiet = 不跳提示）
  PK.items = {
    has: function (host, id) { return [].concat(id).every(function (x) { return state(host).have.indexOf(String(x)) >= 0; }); },
    list: function (host) { return state(host).have.slice(); },
    give: function (host, ids, quiet) {
      var s = state(host), got = [];
      [].concat(ids || []).forEach(function (id) { id = String(id); if (!id || s.have.indexOf(id) >= 0) return; s.have.push(id); s.fresh[id] = 1; got.push(id); });
      if (!got.length) return [];
      host.save(store(host), s);
      got.forEach(function (id) { if (host.setFlag) host.setFlag('item_' + id); });
      if (!quiet && host.toast) host.toast(PK.kit.fill(T(host).got, { name: got.map(function (id) { return nameOf(host, id); }).join('、') }));
      return got;
    },
    take: function (host, ids) {
      var s = state(host), n = s.have.length;
      [].concat(ids || []).forEach(function (id) { s.have = s.have.filter(function (x) { return x !== String(id); }); delete s.fresh[id]; });
      if (s.have.length !== n) host.save(store(host), s);
    },
    name: nameOf,
    fresh: function (host) { return Object.keys(state(host).fresh).length; }
  };

  PK.apps.items = function (host) {
    var K = PK.kit;
    function S() { return host; }
    function DOC() { return host.doc || document; }
    function esc(s) { return K.esc(s); }
    function scroll() { return S().$('#items-scroll'); }
    function overlay() { return S().$('#items-overlay'); }
    // SORT（host.edit）：全部道具都看得到，才能編輯；遊戲裡 = 拿到的
    function owned() { if (host.edit) return (I(host).list || []).filter(function (x) { return x && x.id != null; }); var s = state(host); return s.have.map(function (id) { return def(host, id) || { id: id, name: id }; }); }
    var cur = null;
    function pic(x, cls) { return x.image ? '<img class="' + cls + '" src="' + esc(x.image) + '" alt="">' : '<span class="' + cls + ' none">' + ICON + '</span>'; }
    var ICON = '<svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="13" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M4 12h16" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';

    K.section(host, 'items');
    K.style(host, 'pk-items-css', [
      '.items-app .app-scroll{background:#f4f3f8}',
      '.it-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:4px 14px 24px}',
      '.it-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px 9px;border-radius:14px;background:#fff;color:#111;text-decoration:none;box-shadow:0 1px 3px rgba(0,0,0,.06)}',
      '.it-card b{font-size:12.5px;font-weight:600;text-align:center;line-height:1.25;max-width:100%;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
      '.it-card i{position:absolute;top:6px;right:6px;width:9px;height:9px;border-radius:50%;background:#ff3b30}',
      '.it-pic{width:64px;height:64px;border-radius:12px;object-fit:cover;background:#efeaff;display:flex;align-items:center;justify-content:center;color:#6f52e8}.it-pic svg{width:30px;height:30px}',
      '.it-empty{text-align:center;color:#8a8a8e;padding:60px 20px;font-size:15px}',
      '.it-page{padding:0 18px 30px;display:flex;flex-direction:column;align-items:center}',
      '.it-big{width:100%;max-width:300px;aspect-ratio:1;border-radius:18px;object-fit:cover;background:#efeaff;display:flex;align-items:center;justify-content:center;color:#6f52e8;margin:8px 0 14px}.it-big svg{width:90px;height:90px}',
      '.it-page h2{margin:0 0 8px;font-size:21px}.it-page p{margin:0 0 18px;font-size:15px;line-height:1.6;color:#333;white-space:pre-wrap;align-self:stretch}',
      '.it-btn{border:0;border-radius:12px;background:#6f52e8;color:#fff;font-size:16px;font-weight:600;padding:12px 20px;min-height:44px;cursor:pointer}',
      '.it-sheet{position:absolute;inset:0;z-index:30;background:rgba(0,0,0,.35);display:flex;align-items:flex-end}',
      '.it-sheet-c{width:100%;background:#fff;border-radius:16px 16px 0 0;padding:14px 14px 30px;max-height:70%;overflow:auto}',
      '.it-sheet h4{margin:2px 4px 12px;font-size:16px;text-align:center}',
      '.it-sheet .it-grid{padding:0 0 12px}.it-sheet .it-card{border:0;font:inherit;background:#f4f3f8;cursor:pointer}',
      '.it-sheet .c{display:block;width:100%;border:0;background:#f2f2f6;border-radius:12px;padding:12px;font-size:16px;color:#007aff;cursor:pointer}',
      '.it-msg{margin:-4px 0 14px;font-size:14px;color:#6f52e8;text-align:center;min-height:1em}'
    ].join('\n'));

    function renderList() {
      var t = T(host), L = owned(), s = state(host);
      cur = null;
      scroll().innerHTML = K.big(t.title) + (L.length ? '<div class="it-grid">' + L.map(function (x) {
        return '<a class="it-card" href="#/items/i/' + encodeURIComponent(x.id) + '">' + pic(x, 'it-pic') + '<b>' + esc(x.name || x.id) + '</b>' + (s.fresh[x.id] ? '<i></i>' : '') + '</a>';
      }).join('') + '</div>' : '<div class="it-empty">' + esc(t.empty) + '</div>');
      overlay().innerHTML = '';
    }
    function renderItem(id, note) {
      var t = T(host), s = state(host);
      if (!host.edit && s.have.indexOf(String(id)) < 0) { S().replaceHash('#/items'); return; }
      var x = def(host, id) || { id: id, name: id };
      cur = { list: 'list', i: (I(host).list || []).indexOf(def(host, id)), id: id };
      if (s.fresh[id]) { delete s.fresh[id]; host.save(store(host), s); }
      if (host.setFlag) host.setFlag('itemview_' + id);
      scroll().innerHTML = K.head({ back: '#/items', backLabel: t.title, title: '' }) + '<div class="it-page">' + (x.image ? '<img class="it-big" src="' + esc(x.image) + '" alt="">' : '<span class="it-big">' + ICON + '</span>') +
        '<h2>' + esc(x.name || x.id) + '</h2><div class="it-msg" id="it-msg">' + esc(note || '') + '</div>' + (x.text ? '<p>' + K.rich(x.text) + '</p>' : '') +
        '<button type="button" class="it-btn" data-it-combine="' + esc(x.id) + '">' + esc(t.combine) + '</button></div>';
      overlay().innerHTML = '';
    }
    function pickOther(id) {
      var t = T(host), L = owned().filter(function (x) { return String(x.id) !== String(id); });
      overlay().innerHTML = '<div class="it-sheet" data-it-close><div class="it-sheet-c"><h4>' + esc(L.length ? t.pick : t.noOther) + '</h4>' +
        (L.length ? '<div class="it-grid">' + L.map(function (x) { return '<button type="button" class="it-card" data-it-with="' + esc(x.id) + '" data-it-a="' + esc(id) + '">' + pic(x, 'it-pic') + '<b>' + esc(x.name || x.id) + '</b></button>'; }).join('') + '</div>' : '') +
        '<button type="button" class="c" data-it-close>' + esc(t.cancel) + '</button></div></div>';
    }
    function combine(a, b) {
      var t = T(host), c = (I(host).combos || []).filter(function (x) { return (String(x.a) === String(a) && String(x.b) === String(b)) || (String(x.a) === String(b) && String(x.b) === String(a)); })[0];
      overlay().innerHTML = '';
      if (!c || !c.make) { var m = S().$('#it-msg'); if (m) m.textContent = t.cantCombine; return; }
      if (!c.keep && !host.edit) PK.items.take(host, [a, b]);
      PK.items.give(host, [c.make], true);
      if (host.setFlag) host.setFlag('combo_' + c.make);
      K.apply(host, c.effects);
      var note = c.text || K.fill(t.made, { name: nameOf(host, c.make) });
      S().replaceHash('#/items/i/' + encodeURIComponent(c.make));
      setTimeout(function () { var m = S().$('#it-msg'); if (m) m.textContent = note; }, 50);
    }
    function route(parts) {
      parts = parts || [];
      if (parts[0] === 'i') { renderItem(parts[1]); return; }
      renderList();
    }
    DOC().addEventListener('click', function (e) {
      var app = DOC().getElementById('app-items');
      if (!app || !app.contains(e.target)) return;
      var el;
      if ((el = e.target.closest('[data-it-combine]'))) { pickOther(el.getAttribute('data-it-combine')); return; }
      if ((el = e.target.closest('[data-it-with]'))) { combine(el.getAttribute('data-it-a'), el.getAttribute('data-it-with')); return; }
      if (e.target.closest('.it-sheet-c') && !e.target.closest('button.c')) return;
      if (e.target.closest('[data-it-close]')) { overlay().innerHTML = ''; return; }
      if ((el = e.target.closest('[data-pk-back]'))) { e.preventDefault(); S().goBack(el.getAttribute('data-pk-back')); return; }
    });
    return { route: route, api: { current: function () { return cur && cur.i >= 0 ? cur : null; } } };
  };
})(typeof window !== 'undefined' ? window : this);
