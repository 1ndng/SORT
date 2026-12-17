/* PhoneKit 手機引擎：地圖（設計者自己的地圖圖片＋圖釘）
 *   正本在 SORT 的 engine/；遊戲裡的 js/engine/ 是複本（在 SORT 按「更新引擎」才會換）
 *   要先載入 engine/kit.js
 *   #/map          地圖（可以拖曳、放大縮小；點圖釘看地點）
 *   #/map/p/id     打開某個圖釘
 *
 * 資料：data.js 的 map
 *   map: {
 *     name: "地圖", image: "images/map.jpg"（地圖圖片）, zoom: 1.6（一開始放大幾倍，1 = 剛好螢幕寬）, start: [50, 50]（一開始看的中心，百分比）,
 *     pins: [{ id: "p1", x: 42, y: 61（在圖上的位置：左上角 0,0、右下角 100,100）, name: "地點名稱", text: "說明", image: "照片",
 *              color: "#ff3b30", from, until, if（什麼時候出現）, clue: "線索"（打開就找到）, puzzle: { 謎題 }（打開前要解開） }],
 *     text: { … }
 *   }
 *   旗標：打開圖釘 map_圖釘id */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };

  PK.apps.map = function (host) {
  var K = PK.kit;
  var T_DEFAULT = { title: '地圖', noMap: '還沒有地圖', places: '地點', close: '關閉', locked: '這個地點被鎖住了' };
  function S() { return host; }
  function DOC() { return host.doc || document; }
  function E() { return host.edit || null; }
  function Mp() { return S().data.map || {}; }
  function esc(s) { return S().esc(s); }
  function T() { var t = K.text(T_DEFAULT, Mp().text); if (Mp().name) t.title = Mp().name; return t; }
  var PIN = '<svg viewBox="0 0 30 40" width="30" height="40"><path d="M15 1C7.3 1 1.5 6.8 1.5 14.2 1.5 24 15 39 15 39s13.5-15 13.5-24.8C28.5 6.8 22.7 1 15 1z" fill="currentColor" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14" r="5" fill="#fff"/></svg>';

  K.section(host, 'map');
  K.style(host, 'pk-map-css', [
    '.map-app .app-scroll{overflow:hidden;background:#e9e5dc}',
    '.map-view{position:absolute;inset:0;overflow:auto;touch-action:pan-x pan-y;scrollbar-width:none}.map-view::-webkit-scrollbar{display:none}',
    '.map-box{position:relative;transform-origin:0 0}.map-app:has(.map-card,.map-list) .map-zoom{display:none}.map-box>img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none;pointer-events:none}',
    '.map-pin{position:absolute;width:30px;height:40px;margin:-38px 0 0 -15px;color:#ff3b30;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));cursor:pointer;transition:transform .15s}.map-pin.on{transform:scale(1.25)}.map-pin.r span{left:auto;right:0;transform:none}.map-pin.l span{left:0;transform:none}',
    '.map-pin span{position:absolute;left:50%;top:40px;transform:translateX(-50%);white-space:nowrap;max-width:110px;overflow:hidden;text-overflow:ellipsis;font-size:11px;font-weight:600;color:#222;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff}',
    '.map-pin i{position:absolute;right:-4px;top:-4px;width:16px;height:16px;border-radius:50%;background:#333;color:#fff;display:flex;align-items:center;justify-content:center}.map-pin i svg{width:10px;height:10px}',
    '.map-top{position:absolute;left:10px;right:10px;top:50px;z-index:4;display:flex;gap:8px;align-items:center}',
    '.map-title{flex:1;background:rgba(255,255,255,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-radius:12px;padding:9px 14px;font-weight:600;font-size:16px;box-shadow:0 2px 10px rgba(0,0,0,.12)}',
    '.map-btn{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.92)!important;box-shadow:0 2px 10px rgba(0,0,0,.12);font-size:20px!important;display:flex;align-items:center;justify-content:center;color:#007aff!important}',
    '.map-zoom{position:absolute;right:10px;bottom:40px;z-index:4;display:flex;flex-direction:column;border-radius:12px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.15)}.map-zoom button{width:42px;height:42px;background:rgba(255,255,255,.94)!important;font-size:22px!important;color:#333!important}.map-zoom button+button{border-top:.5px solid #ddd!important}',
    '.map-card{position:absolute;left:0;right:0;bottom:0;z-index:8;background:#fff;border-radius:16px 16px 0 0;padding:16px 16px 36px;box-shadow:0 -8px 30px rgba(0,0,0,.2);max-height:62%;overflow:auto;animation:pkSheet .25s}@keyframes pkSheet{from{transform:translateY(100%)}}',
    '.map-card h3{margin:0 34px 4px 0;font-size:21px}.map-card p{margin:6px 0 0;font-size:15px;line-height:1.55;white-space:pre-wrap;color:#333}.map-card img{display:block;width:100%;border-radius:12px;margin-top:10px}',
    '.map-card .x{position:absolute;right:12px;top:12px;width:30px;height:30px;border-radius:50%;background:#eee!important;color:#666!important;font-size:18px!important}',
    '.map-list{position:absolute;left:0;right:0;bottom:0;z-index:8;background:#fff;border-radius:16px 16px 0 0;padding:12px 0 30px;max-height:60%;overflow:auto;box-shadow:0 -8px 30px rgba(0,0,0,.2);animation:pkSheet .25s}.map-list h4{margin:0 16px 6px;font-size:13px;color:#8a8a8e;font-weight:500}',
    '.map-list .pk-row svg{width:22px;height:30px;flex:none}'
  ].join('\n'));

  function pins() { return (Mp().pins || []).map(function (p, i) { return Object.assign({ _i: i }, p); }).filter(function (p) { return K.shows(host, p); }); }
  function pin(id) { return pins().filter(function (p) { return String(p.id) === String(id); })[0] || null; }

  var zoom = null, cur = null, viewKey = '';
  function scroll() { return S().$('#map-scroll'); }
  function render(openId) {
    var t = T(), m = Mp(), sc = scroll();
    if (zoom == null) zoom = Math.max(1, +m.zoom || 1.6);
    if (!m.image) {
      sc.innerHTML = '<div class="map-top"><div class="map-title">' + esc(t.title) + '</div></div><div class="pk-empty" style="padding-top:140px">' + esc(t.noMap) + (E() ? '<br><small>（SORT：上面「地圖圖片」放一張圖）</small>' : '') + '</div>';
      return;
    }
    var keep = viewKey === m.image ? sc.querySelector('.map-view') : null, sx = keep ? keep.scrollLeft : null, sy = keep ? keep.scrollTop : null;
    sc.innerHTML = '<div class="map-view"><div class="map-box" style="width:' + (zoom * 100) + '%"><img src="' + esc(m.image) + '" alt="" draggable="false">' +
      pins().map(function (p) {
        return '<div class="map-pin' + (openId === p.id ? ' on' : '') + (+p.x > 85 ? ' r' : +p.x < 15 ? ' l' : '') + '" data-pin="' + esc(p.id) + '" style="left:' + (+p.x || 0) + '%;top:' + (+p.y || 0) + '%;color:' + esc(p.color || '#ff3b30') + '">' + PIN +
          (K.locked(host, p) ? '<i>' + K.lockIcon + '</i>' : '') + '<span>' + esc(p.name || '') + '</span></div>';
      }).join('') + '</div></div>' +
      '<div class="map-top"><div class="map-title">' + esc(t.title) + '</div><button class="map-btn" data-map-list aria-label="' + esc(t.places) + '">☰</button></div>' +
      '<div class="map-zoom"><button data-map-z="1">＋</button><button data-map-z="-1">－</button></div>';
    var v = sc.querySelector('.map-view'), img = v.querySelector('img');
    function place() {
      fit(v, img);
      if (sx != null) { v.scrollLeft = sx; v.scrollTop = sy; return; }
      var st = m.start || [50, 50], box = v.firstChild;
      v.scrollLeft = box.offsetWidth * st[0] / 100 - v.clientWidth / 2;
      v.scrollTop = box.offsetHeight * st[1] / 100 - v.clientHeight / 2;
    }
    if (img.complete) place(); else img.onload = place;
    viewKey = m.image;
  }
  // 最小的放大倍數：地圖至少蓋滿整個畫面（直的圖不會下面空一塊、橫的圖不會左右空白）
  function minZoom(v, img) {
    var w = img.naturalWidth, h = img.naturalHeight;
    return w && h && v.clientWidth ? Math.max(1, v.clientHeight * w / (v.clientWidth * h)) : 1;
  }
  function fit(v, img) {
    var mz = minZoom(v, img);
    if (zoom < mz) { zoom = mz; v.firstChild.style.width = (zoom * 100) + '%'; }
  }
  function card(p) {
    var t = T(), ov = S().$('#map-overlay');
    ov.innerHTML = '<div class="map-card"><button class="x" data-map-close aria-label="' + esc(t.close) + '">×</button><h3>' + esc(p.name || '') + '</h3>' +
      (p.text ? '<p>' + K.rich(p.text) + '</p>' : '') + (p.image ? K.media(p.image) : '') + '</div>';
  }
  function zoomBy(d) {
    var v = scroll().querySelector('.map-view'); if (!v) return;
    var cx = (v.scrollLeft + v.clientWidth / 2) / v.firstChild.offsetWidth, cy = (v.scrollTop + v.clientHeight / 2) / v.firstChild.offsetHeight;
    zoom = Math.min(Math.max(5, minZoom(v, v.querySelector('img'))), Math.max(minZoom(v, v.querySelector('img')), zoom * (d > 0 ? 1.4 : 1 / 1.4)));
    v.firstChild.style.width = (zoom * 100) + '%';
    v.scrollLeft = cx * v.firstChild.offsetWidth - v.clientWidth / 2; v.scrollTop = cy * v.firstChild.offsetHeight - v.clientHeight / 2;
  }
  function listSheet() {
    var t = T(), ov = S().$('#map-overlay');
    ov.innerHTML = '<div class="map-list"><h4>' + esc(t.places) + '</h4><div class="pk-list" style="margin-left:0">' + pins().map(function (p) {
      return '<div class="pk-row" style="padding-left:16px" data-pin="' + esc(p.id) + '"><span style="color:' + esc(p.color || '#ff3b30') + '">' + PIN + '</span><div class="pk-row-b"><div class="pk-row-t">' + esc(p.name || '') + '</div></div>' + (K.locked(host, p) ? '<span class="pk-lock">' + K.lockIcon + '</span>' : '') + '</div>';
    }).join('') + '</div></div>';
  }
  function openPin(p) {
    cur = { list: 'pins', i: p._i, id: p.id };
    var show = function () {
      if (host.setFlag) host.setFlag('map_' + p.id);
      if (p.clue) K.clue(host, p.clue);
      render(p.id); card(p);
      var v = scroll().querySelector('.map-view'), box = v && v.firstChild, img = box && box.querySelector('img');
      // 圖釘移到畫面上方（下面是說明卡片）；圖還沒載完就等載完
      var go = function () { fit(v, img); box.style.marginBottom = Math.round(v.clientHeight * .7) + 'px'; v.scrollLeft = box.offsetWidth * p.x / 100 - v.clientWidth / 2; v.scrollTop = box.offsetHeight * p.y / 100 - v.clientHeight * .28; };
      if (box) { if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go); }
    };
    if (K.locked(host, p)) { render(); K.guard(host, p, show, '#/map'); } else show();
  }

  function route(parts) {
    parts = parts || [];
    var ov = S().$('#map-overlay'); if (ov) ov.innerHTML = '';
    cur = null;
    if (parts[0] === 'p') { var p = pin(parts[1]); if (p) { openPin(p); return; } S().replaceHash('#/map'); return; }
    render();
  }

  DOC().addEventListener('click', function (e) {
    var app = DOC().getElementById('app-map');
    if (!app || !app.contains(e.target)) return;
    var el;
    if ((el = e.target.closest('[data-pin]'))) { S().replaceHash('#/map/p/' + encodeURIComponent(el.getAttribute('data-pin'))); return; }
    if ((el = e.target.closest('[data-map-z]'))) { zoomBy(+el.getAttribute('data-map-z')); return; }
    if (e.target.closest('[data-map-list]')) { listSheet(); return; }
    if (e.target.closest('[data-map-close]')) { S().replaceHash('#/map'); return; }
    // SORT：點地圖上的空白地方 = 在這裡放一個圖釘
    var box = e.target.closest('.map-box');
    if (box && E() && E().pk) {
      var r = box.getBoundingClientRect();
      E().pk('map', 'tap', { x: Math.round((e.clientX - r.left) / r.width * 1000) / 10, y: Math.round((e.clientY - r.top) / r.height * 1000) / 10 });
      return;
    }
    if (e.target.closest('.map-view') && S().$('#map-overlay').firstChild) S().replaceHash('#/map');
  });

  return { route: route, api: { current: function () { return cur; } } };
  };
})(typeof window !== 'undefined' ? window : this);
