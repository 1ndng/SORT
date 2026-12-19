/* PhoneKit 手機引擎：購物（商品、訂單紀錄）
 *   正本在 SORT 的 engine/；遊戲裡的 js/engine/ 是複本（在 SORT 按「更新引擎」才會換）
 *   要先載入 engine/kit.js
 *   #/shop            商品
 *   #/shop/i/id       一個商品
 *   #/shop/orders     訂單紀錄
 *   #/shop/o/id       一筆訂單
 *
 * 資料：data.js 的 shop
 *   shop: {
 *     name: "購物", currency: "$",
 *     items: [{ id: "i1", name: "商品名稱", price: 590, image: "圖片", text: "商品說明",
 *               buy: true 或 { effects: { 效果 }, flag: "旗標" }（玩家可以買；沒寫 = 只能看）, soldOut: true（售完）,
 *               from, until, if（什麼時候出現）, clue, puzzle }],
 *     orders: [{ id: "o1", date: "2025/09/18", status: "已送達", to: "收件人", address: "地址", note: "備註",
 *                items: [{ name: "商品", price: 590, qty: 1, image: "圖片" }],
 *                from, until, if, clue: "線索"（打開就找到）, puzzle: { 謎題 }（打開前要解開） }],
 *     text: { … }
 *   }
 *   玩家買的東西會變成一筆訂單（存在 storeKey('shop')，重新開始會清掉）
 *   旗標：打開商品 shopitem_id；買了 buy_商品id（拿著成員的手機 = act_成員_buy_商品id）；打開訂單 order_訂單id */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };

  PK.apps.shop = function (host) {
  var K = PK.kit, KEY = host.storeKey ? host.storeKey('shop') : 'shop';
  var T_DEFAULT = { title: '購物', shopTab: '商品', ordersTab: '訂單', noItems: '沒有商品', noOrders: '沒有訂單', buy: '購買', bought: '已購買', soldOut: '售完', confirm: '確定要買「{name}」？', ok: '購買', cancel: '取消',
    paid: '訂購成功', status: '處理中', mine: '你', total: '合計', to: '收件人', address: '地址', note: '備註', items: '商品', orderNo: '訂單編號', back: '返回', qty: '×{n}' };
  var ICON = {
    bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12.5H6z" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>',
    list: '<svg viewBox="0 0 24 24"><rect x="5" y="3.5" width="14" height="17" rx="2" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };
  function S() { return host; }
  function DOC() { return host.doc || document; }
  function Sh() { return S().data.shop || {}; }
  function esc(s) { return S().esc(s); }
  function T() { var t = K.text(T_DEFAULT, Sh().text); if (Sh().name) t.title = Sh().name; return t; }
  function money(n) { return (Sh().currency != null ? Sh().currency : '$') + Number(n || 0).toLocaleString(); }
  function state() { var s = S().load(KEY, null) || {}; s.orders = s.orders || []; return s; }

  K.section(host, 'shop');
  K.style(host, 'pk-shop-css', [
    '.shop-app .app-scroll{background:#f4f4f6}',
    '.sh-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:4px 12px 20px}',
    '.sh-card{background:#fff;border-radius:12px;overflow:hidden;color:#000;text-decoration:none;position:relative}.sh-card .im{aspect-ratio:1;background:#e9e9ee;display:flex;align-items:center;justify-content:center;color:#b0b0b8}.sh-card .im img{width:100%;height:100%;object-fit:cover}.sh-card .im svg{width:40px;height:40px}',
    '.sh-card b{display:block;font-size:14px;font-weight:500;padding:8px 10px 0;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.sh-card span{display:block;padding:4px 10px 10px;font-size:15px;font-weight:700;color:#ee4d2d;overflow-wrap:anywhere}',
    '.sh-tag{position:absolute;left:8px;top:8px;background:rgba(0,0,0,.6);color:#fff;font-size:11px;border-radius:6px;padding:2px 7px}',
    '.sh-item{background:#fff;min-height:100%;padding-bottom:110px}.sh-item .im{aspect-ratio:1;background:#e9e9ee}.sh-item .im img{width:100%;height:100%;object-fit:cover}',
    '.sh-item h2{font-size:19px;margin:14px 16px 4px;line-height:1.4}.sh-item .pr{font-size:22px;font-weight:700;color:#ee4d2d;margin:0 16px 10px}.sh-item p{margin:0 16px;font-size:15px;line-height:1.6;color:#444;white-space:pre-wrap}',
    '.sh-buy{position:absolute;left:0;right:0;bottom:0;z-index:6;background:#fff;padding:10px 14px 30px;border-top:.5px solid #ddd}.sh-buy button{width:100%;border-radius:12px;background:#ee4d2d!important;color:#fff!important;font-size:17px!important;font-weight:600;padding:13px!important}.sh-buy button[disabled]{background:#c7c7cc!important}',
    '.sh-ord{display:block;background:#fff;border-radius:12px;margin:0 12px 10px;padding:12px 14px;color:#000;text-decoration:none}',
    '.sh-ord .top{display:flex;justify-content:space-between;font-size:13px;color:#8a8a8e;margin-bottom:8px}.sh-ord .top b{color:#ee4d2d;font-weight:600}',
    '.sh-line{display:flex;gap:10px;align-items:center;margin-top:8px}.sh-line .th{width:54px;height:54px;border-radius:8px;background:#e9e9ee;flex:none;overflow:hidden}.sh-line .th img{width:100%;height:100%;object-fit:cover}.sh-line div{flex:1;min-width:0;font-size:14px}.sh-line small{display:block;color:#8a8a8e;font-size:12.5px;margin-top:2px}',
    '.sh-sum{text-align:right;font-size:14px;margin-top:10px}.sh-sum b{color:#ee4d2d;font-size:16px}',
    '.sh-od{background:#fff;border-radius:12px;margin:0 12px 10px;padding:12px 14px}.sh-od h4{margin:0 0 8px;font-size:13px;color:#8a8a8e;font-weight:500}.sh-od .v{font-size:15px;white-space:pre-wrap;overflow-wrap:anywhere}.sh-st{font-size:20px;font-weight:700;margin:6px 16px 12px;color:#ee4d2d}',
    '.sh-pop{position:absolute;inset:0;z-index:9;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;padding:30px}.sh-pop div{background:#fff;border-radius:14px;width:100%;max-width:280px;text-align:center;overflow:hidden}.sh-pop p{margin:0;padding:20px 16px;font-size:15.5px}.sh-pop .bt{display:flex;border-top:.5px solid #ddd}.sh-pop button{flex:1;padding:12px!important;font-size:16px!important;color:#007aff!important}.sh-pop button+button{border-left:.5px solid #ddd!important;font-weight:600}'
  ].join('\n'));

  function items() { return (Sh().items || []).map(function (x, i) { return Object.assign({ _i: i }, x); }).filter(function (x) { return K.shows(host, x); }); }
  function item(id) { return items().filter(function (x) { return String(x.id) === String(id); })[0] || null; }
  function orders() {
    var mine = state().orders.slice().reverse().map(function (o) { return Object.assign({ mine: true }, o); });
    return mine.concat((Sh().orders || []).map(function (o, i) { return Object.assign({ _i: i }, o); }).filter(function (o) { return K.shows(host, o); }));
  }
  function order(id) { return orders().filter(function (o) { return String(o.id) === String(id); })[0] || null; }
  function bought(x) { return state().orders.some(function (o) { return o.item === x.id; }); }
  function total(o) { return (o.items || []).reduce(function (s, x) { return s + (+x.price || 0) * (+x.qty || 1); }, 0); }
  function thumb(src) { return '<span class="th">' + (src ? '<img src="' + esc(src) + '" alt="">' : '') + '</span>'; }
  function tabs(on) {
    var t = T();
    K.tabbar(host, 'shop', [{ id: 'shop', label: t.shopTab, href: '#/shop', icon: ICON.bag }, { id: 'orders', label: t.ordersTab, href: '#/shop/orders', icon: ICON.list }], on);
  }
  function scroll() { return S().$('#shop-scroll'); }
  function renderShop() {
    var t = T(), list = items();
    scroll().innerHTML = K.big(t.title) + (list.length ? '<div class="sh-grid">' + list.map(function (x) {
      return '<a class="sh-card" href="#/shop/i/' + encodeURIComponent(x.id) + '"><div class="im">' + (x.image ? '<img src="' + esc(x.image) + '" alt="" loading="lazy">' : ICON.bag) + '</div>' +
        (x.soldOut ? '<i class="sh-tag">' + esc(t.soldOut) + '</i>' : bought(x) ? '<i class="sh-tag">' + esc(t.bought) + '</i>' : '') +
        '<b>' + esc(x.name || '') + '</b><span>' + esc(money(x.price)) + '</span></a>';
    }).join('') + '</div>' : '<div class="pk-empty">' + esc(t.noItems) + '</div>');
    tabs('shop');
  }
  function renderItem(x) {
    var t = T(), can = x.buy && !x.soldOut && !bought(x);
    scroll().innerHTML = K.head({ back: '#/shop', backLabel: t.back, title: '' }) + '<div class="sh-item"><div class="im">' + (x.image ? '<img src="' + esc(x.image) + '" alt="">' : '') + '</div>' +
      '<h2>' + esc(x.name || '') + '</h2><div class="pr">' + esc(money(x.price)) + '</div>' + (x.text ? '<p>' + K.rich(x.text) + '</p>' : '') + '</div>';
    K.tabbar(host, 'shop', null);
    S().$('#shop-overlay').innerHTML = x.buy || x.soldOut ? '<div class="sh-buy"><button data-sh-buy="' + esc(x.id) + '"' + (can ? '' : ' disabled') + '>' + esc(x.soldOut ? t.soldOut : bought(x) ? t.bought : t.buy) + '</button></div>' : '';
    if (host.setFlag) host.setFlag('shopitem_' + x.id);
    if (x.clue) K.clue(host, x.clue);
  }
  function renderOrders() {
    var t = T(), list = orders();
    scroll().innerHTML = K.big(t.ordersTab) + (list.length ? list.map(function (o) {
      var its = o.items || [];
      return '<a class="sh-ord" href="#/shop/o/' + encodeURIComponent(o.id) + '"><div class="top"><span>' + esc(o.date || '') + (o.mine ? ' · ' + esc(t.mine) : '') + '</span><b>' + esc(o.status || t.status) + '</b></div>' +
        (K.locked(host, o) ? '<div class="sh-line"><span class="pk-lock">' + K.lockIcon + '</span></div>' : its.slice(0, 2).map(function (x) {
          return '<div class="sh-line">' + thumb(x.image) + '<div>' + esc(x.name || '') + '<small>' + esc(K.fill(t.qty, { n: x.qty || 1 })) + '</small></div></div>';
        }).join('') + '<div class="sh-sum">' + esc(t.total) + ' <b>' + esc(money(total(o))) + '</b></div>') + '</a>';
    }).join('') : '<div class="pk-empty">' + esc(t.noOrders) + '</div>');
    tabs('orders');
  }
  function renderOrder(o) {
    var t = T();
    scroll().innerHTML = K.head({ back: '#/shop/orders', backLabel: t.ordersTab, title: '' }) + '<div class="sh-st">' + esc(o.status || t.status) + '</div>' +
      '<div class="sh-od"><h4>' + esc(t.items) + '</h4>' + (o.items || []).map(function (x) {
        return '<div class="sh-line">' + thumb(x.image) + '<div>' + esc(x.name || '') + '<small>' + esc(money(x.price)) + ' ' + esc(K.fill(t.qty, { n: x.qty || 1 })) + '</small></div></div>';
      }).join('') + '<div class="sh-sum">' + esc(t.total) + ' <b>' + esc(money(total(o))) + '</b></div></div>' +
      (o.to ? '<div class="sh-od"><h4>' + esc(t.to) + '</h4><div class="v">' + esc(o.to) + '</div></div>' : '') +
      (o.address ? '<div class="sh-od"><h4>' + esc(t.address) + '</h4><div class="v">' + esc(o.address) + '</div></div>' : '') +
      (o.note ? '<div class="sh-od"><h4>' + esc(t.note) + '</h4><div class="v">' + esc(o.note) + '</div></div>' : '') +
      '<div class="sh-od"><h4>' + esc(t.orderNo) + '</h4><div class="v">' + esc(o.no || o.id) + (o.date ? ' · ' + esc(o.date) : '') + '</div></div>';
    K.tabbar(host, 'shop', null);
    if (host.setFlag && !o.mine) host.setFlag('order_' + o.id);
    if (o.clue) K.clue(host, o.clue);
  }
  function buy(x) {
    var t = T(), ov = S().$('#shop-overlay');
    var box = DOC().createElement('div'); box.className = 'sh-pop';
    box.innerHTML = '<div><p>' + esc(K.fill(t.confirm, { name: x.name || '' })) + '</p><div class="bt"><button data-sh-no>' + esc(t.cancel) + '</button><button data-sh-yes>' + esc(t.ok) + '</button></div></div>';
    ov.appendChild(box);
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-sh-no]')) { box.remove(); return; }
      if (!e.target.closest('[data-sh-yes]')) return;
      var s = state(), g = K.game(host), d = g && g.date ? g.date() : new Date();
      s.orders.push({ id: 'my' + Date.now().toString(36), item: x.id, date: d.getFullYear() + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0'), status: t.status, items: [{ name: x.name, price: x.price, qty: 1, image: x.image }] });
      S().save(KEY, s);
      if (host.ownFlag || host.setFlag) (host.ownFlag || host.setFlag)('buy_' + x.id);   // 拿著成員的手機 = act_成員_buy_商品
      if (host.setFlag) { if (x.buy && x.buy.flag) host.setFlag(x.buy.flag); }
      if (x.buy && x.buy.effects) K.apply(host, x.buy.effects);
      S().toast(t.paid);
      renderItem(x);
    });
  }

  var cur = null;
  function route(parts) {
    parts = parts || [];
    cur = null;
    var ov = S().$('#shop-overlay'); if (ov) ov.innerHTML = '';
    var a = parts[0];
    if (a === 'i') {
      var x = item(parts[1]); if (!x) { S().replaceHash('#/shop'); return; }
      cur = { list: 'items', i: x._i, id: x.id };
      if (K.locked(host, x)) { renderShop(); K.guard(host, x, function () { renderItem(x); }, '#/shop'); } else renderItem(x);
    } else if (a === 'o') {
      var o = order(parts[1]); if (!o) { S().replaceHash('#/shop/orders'); return; }
      if (!o.mine) cur = { list: 'orders', i: o._i, id: o.id };
      if (K.locked(host, o)) { renderOrders(); K.guard(host, o, function () { renderOrder(o); }, '#/shop/orders'); } else renderOrder(o);
    } else if (a === 'orders') renderOrders();
    else renderShop();
    scroll().scrollTop = 0;
  }

  DOC().addEventListener('click', function (e) {
    var app = DOC().getElementById('app-shop');
    if (!app || !app.contains(e.target)) return;
    var el;
    if ((el = e.target.closest('[data-sh-buy]'))) { if (!el.disabled) { var x = item(el.getAttribute('data-sh-buy')); if (x) buy(x); } return; }
    if ((el = e.target.closest('[data-pk-back]'))) { e.preventDefault(); S().goBack(el.getAttribute('data-pk-back')); return; }
  });

  return { route: route, api: { current: function () { return cur; } } };
  };
})(typeof window !== 'undefined' ? window : this);
