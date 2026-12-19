/* PhoneKit 手機引擎：地圖（iPhone 地圖風格）
 *   正本在 SORT 的 engine/；遊戲裡的 js/engine/ 是複本（在 SORT 按「更新引擎」才會換）
 *   要先載入 engine/kit.js
 *   #/map          地圖（可以拖曳、放大縮小；點紅色圖釘看地點）
 *   #/map/p/id     打開某個地標
 *
 * 資料：data.js 的 map
 *   map: {
 *     draw: "1"（自己畫的地圖；沒有或 "0" = 用 image 那張圖片）, sizeW: 600, sizeH: 900（自己畫的地圖多大：寬、高幾公尺；也可以寫 size: [600, 900]）,
 *     image: "images/map.jpg"（用圖片時的地圖圖片）, zoom: 1.6（一開始放大幾倍，1 = 剛好螢幕寬）, start: [50, 50]（一開始看的中心，百分比）,
 *     me: [50, 60]（藍點＝玩家在哪裡；沒有就不顯示）,
 *     roads: [{ id, name: "星光大道", kind: "main"（大道）/ "road"（一般道路）/ "alley"（小巷）/ "walk"（步道）,
 *               pts: [[x, y], …]（轉彎點，百分比）, length: 420（公尺；沒寫 = 照轉彎點自動算）, hideName: true, from, until, if }],
 *     areas: [{ id, kind: "park"（公園）/ "water"（河、湖）/ "building"（建築）, name, pts: [[x, y], …], from, until, if }],
 *     pins: [{ id: "p1", x: 42, y: 61（在地圖上的位置：左上角 0,0、右下角 100,100）, name: "地點名稱", text: "說明",
 *              image: "照片", images: ["更多照片"], fields: ["營業時間：10:00–22:00", …]（自己加的欄位：「名稱：內容」一行一個）,
 *              from, until, if（什麼時候出現）, clue: "線索"（打開就找到）, puzzle: { 謎題 }（打開前要解開）,
 *              go: true（卡片多一個「去這裡」：按了藍點移過去、記號 mapgo_地標id）, goText: "到了之後的一句話", goFx: { 效果 }（第一次去的時候）,
 *              goIf: { 條件 }（什麼時候能去；不符合 = 按鈕變灰、顯示 noGoText）, noGoText: "現在不能去的時候顯示的一句話" }],
 *     text: { … }
 *   }
 *   旗標：打開地標 map_地標id；按「去這裡」mapgo_地標id（拿著成員的手機 = act_成員_mapgo_地標id；現在在哪裡、去過哪裡存在 storeKey('map')，每支手機分開） */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };

  PK.apps.map = function (host) {
  var K = PK.kit;
  var T_DEFAULT = { title: '地圖', noMap: '還沒有地圖', places: '地點', close: '關閉', locked: '這個地點被鎖住了', search: '搜尋地圖', noResult: '找不到', meters: '公尺', go: '去這裡', here: '你在這裡', noGo: '現在去不了' };
  function S() { return host; }
  function DOC() { return host.doc || document; }
  function E() { return host.edit || null; }
  function Mp() { return S().data.map || {}; }
  function esc(s) { return S().esc(s); }
  // 玩家現在在哪裡（按過「去這裡」的地標）
  var GKEY = host.storeKey ? host.storeKey('map') : 'map';
  function gst() { return S().load(GKEY, null) || {}; }
  function meAt() { var g = gst(), p = g.at && (Mp().pins || []).filter(function (x) { return String(x.id) === String(g.at); })[0]; return p ? [+p.x || 0, +p.y || 0] : Mp().me; }
  function T() { var t = K.text(T_DEFAULT, Mp().text); if (Mp().name) t.title = Mp().name; return t; }
  var PIN = '<svg viewBox="0 0 30 40" width="30" height="40"><path d="M15 1C7.3 1 1.5 6.8 1.5 14.2 1.5 24 15 39 15 39s13.5-15 13.5-24.8C28.5 6.8 22.7 1 15 1z" fill="currentColor" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14" r="5" fill="#fff"/></svg>';
  var ROAD = { main: { w: 16, edge: '#e9b949', fill: '#fbd970', txt: '#6b5a2a', fs: 9 }, road: { w: 10, edge: '#d9d2c2', fill: '#fff', txt: '#777', fs: 8 },
    alley: { w: 7, edge: '#ddd6c6', fill: '#fff', txt: '#888', fs: 7 }, walk: { w: 4, edge: '#cfc7b4', fill: '#fbf9f4', txt: '#8a8a7a', fs: 7, dash: true } };
  var AREA = { park: { fill: '#cfe8b8', txt: '#4f7d3a' }, water: { fill: '#a9d4f5', txt: '#3f7bb5' }, building: { fill: '#e6e0d2', txt: '#8a7f6a' } };

  K.section(host, 'map');
  K.style(host, 'pk-map-css', [
    '.map-app .app-scroll{overflow:hidden;background:#f4f1ea}',
    '.map-view{position:absolute;inset:0;overflow:auto;touch-action:pan-x pan-y;scrollbar-width:none}.map-view::-webkit-scrollbar{display:none}',
    '.map-box{position:relative;transform-origin:0 0}.map-box>img,.map-box>svg{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none}.map-box>img{pointer-events:none}',
    '.map-svg .hit{stroke:transparent;fill:none;cursor:pointer}.map-svg text{pointer-events:none;font-family:-apple-system,"PingFang TC","Noto Sans TC",sans-serif}',
    '.map-pin{position:absolute;width:30px;height:40px;margin:-38px 0 0 -15px;color:#ff3b30;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));cursor:pointer;transition:transform .15s;transform-origin:50% 100%}.map-pin.on{transform:scale(1.3)}.map-pin.r span{left:auto;right:0;transform:none}.map-pin.l span{left:0;transform:none}',
    '.map-pin span{position:absolute;left:50%;top:40px;transform:translateX(-50%);white-space:nowrap;max-width:120px;overflow:hidden;text-overflow:ellipsis;font-size:11px;font-weight:700;color:#222;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff,0 0 3px #fff}',
    '.map-pin i{position:absolute;right:-4px;top:-4px;width:16px;height:16px;border-radius:50%;background:#333;color:#fff;display:flex;align-items:center;justify-content:center}.map-pin i svg{width:10px;height:10px}',
    '.map-go{display:block;width:100%;margin:12px 0 2px;padding:12px;border:0;border-radius:12px;background:var(--pk-blue,#007aff);color:#fff;font:600 16px -apple-system,sans-serif;cursor:pointer}.map-go.at{background:var(--pk-blue-soft,#e5f0ff);color:var(--pk-blue,#007aff);cursor:default}.map-go.no{background:#e5e5ea;color:#8e8e93;cursor:default}',
    '.map-me{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:var(--pk-blue,#007aff);border:3px solid #fff;box-shadow:0 0 0 9px var(--pk-blue-ring,rgba(0,122,255,.18)),0 1px 4px rgba(0,0,0,.3);pointer-events:none}',
    '.map-fab{position:absolute;right:10px;top:54px;z-index:4;display:flex;flex-direction:column;border-radius:10px;overflow:hidden;background:rgba(255,255,255,.94);box-shadow:0 2px 10px rgba(0,0,0,.15)}.map-fab button{width:40px;height:40px;background:none!important;font-size:17px!important;color:var(--pk-blue,#007aff)!important;display:flex;align-items:center;justify-content:center}.map-fab button+button{border-top:.5px solid #ddd!important}.map-fab svg{width:18px;height:18px}',
    '.map-zoom{position:absolute;right:10px;bottom:96px;z-index:4;display:flex;flex-direction:column;border-radius:10px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,.15)}.map-zoom button{width:40px;height:38px;background:rgba(255,255,255,.94)!important;font-size:20px!important;color:#333!important}.map-zoom button+button{border-top:.5px solid #ddd!important}',
    '.map-app:has(.map-card,.map-list,.map-rcard) .map-zoom{display:none}',
    '.map-sheet{position:absolute;left:0;right:0;bottom:0;z-index:5;background:rgba(255,255,255,.95);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border-radius:16px 16px 0 0;box-shadow:0 -4px 20px rgba(0,0,0,.12);padding:8px 14px 30px}',
    '.map-grab{width:36px;height:5px;border-radius:3px;background:#ccc;margin:0 auto 10px}',
    '.map-search{display:flex;align-items:center;gap:7px;background:rgba(118,118,128,.12);border-radius:10px;padding:0 10px;height:38px;color:#8a8a8e;font-size:16px;cursor:text}.map-search svg{width:16px;height:16px;flex:none}.map-search input{flex:1;border:0;background:none;font-size:16px;outline:none;color:#000;min-width:0;padding:0}',
    '.map-card,.map-list,.map-rcard{position:absolute;left:0;right:0;bottom:0;z-index:8;background:#fff;border-radius:16px 16px 0 0;padding:8px 16px 34px;box-shadow:0 -8px 30px rgba(0,0,0,.2);max-height:62%;overflow:auto;animation:pkSheet .25s}@keyframes pkSheet{from{transform:translateY(100%)}}',
    '.map-card h3{margin:4px 40px 10px 0;font-size:22px}.map-card .x,.map-rcard .x{position:absolute;right:12px;top:14px;width:30px;height:30px;border-radius:50%;background:#e9e9ee!important;color:#777!important;font-size:16px!important}',
    '.map-photos{display:flex;gap:6px;overflow-x:auto;margin:0 -16px 10px;padding:0 16px;scrollbar-width:none}.map-photos::-webkit-scrollbar{display:none}.map-photos img,.map-photos video{height:150px;width:auto;max-width:82%;border-radius:12px;object-fit:cover;flex:none;display:block}.map-photos.one img,.map-photos.one video{width:100%;max-width:100%;height:auto;max-height:240px}',
    '.map-box2{background:#f2f2f7;border-radius:12px;padding:11px 12px;font-size:15px;line-height:1.55;margin-bottom:8px;white-space:pre-wrap;color:#222}',
    '.map-kv{background:#f2f2f7;border-radius:12px;padding:2px 12px;margin-bottom:8px}.map-kv div{display:flex;justify-content:space-between;gap:12px;padding:9px 0;font-size:15px}.map-kv div+div{border-top:.5px solid #d8d8dd}.map-kv span{color:#555;flex:none}.map-kv b{font-weight:600;text-align:right;white-space:pre-wrap}',
    '.map-rcard h3{margin:4px 40px 2px 0;font-size:19px}.map-rcard p{margin:0;color:#8a8a8e;font-size:14px}',
    '.map-list{padding-top:8px}.map-list .map-search{margin-bottom:8px}.map-list .pk-row svg{width:22px;height:30px;flex:none;color:#ff3b30}.map-list .pk-empty{padding:20px 0}',
    // SORT 編輯工具
    '.map-tools{position:absolute;left:8px;right:56px;top:54px;z-index:6;display:flex;gap:5px}.map-tools button{flex:1;height:34px;border-radius:9px;background:rgba(255,255,255,.95)!important;box-shadow:0 2px 8px rgba(0,0,0,.15);font-size:12px!important;color:#222!important;white-space:nowrap}.map-tools button.on{background:#1c1c1e!important;color:#fff!important}',
    '.map-draftbar{position:absolute;left:10px;right:10px;bottom:24px;z-index:9;background:#1c1c1e;color:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 6px 20px rgba(0,0,0,.3);font-size:13px}.map-draftbar p{margin:0 0 8px;line-height:1.4}.map-draftbar div{display:flex;gap:6px}.map-draftbar button{flex:1;height:34px;border-radius:9px;background:#3a3a3c!important;color:#fff!important;font-size:13px!important}.map-draftbar button.ok{background:var(--pk-blue,#007aff)!important}',
    '.map-svg .hd{cursor:grab;touch-action:none;pointer-events:all}.map-app:has(.map-draftbar) .map-sheet{display:none}'
  ].join('\n'));

  function shows(x) { return K.shows(host, x); }
  function pins() { return (Mp().pins || []).map(function (p, i) { return Object.assign({ _i: i }, p); }).filter(shows); }
  function pin(id) { return pins().filter(function (p) { return String(p.id) === String(id); })[0] || null; }
  function drawn() { var d = Mp().draw; return !!d && d !== '0' && d !== 'false'; }
  function size() { var s = Mp().size || [Mp().sizeW, Mp().sizeH]; return [Math.max(50, +s[0] || 600), Math.max(50, +s[1] || 900)]; }
  // 一條路有多長（公尺）：轉彎點之間的距離加起來
  function lengthOf(pts) {
    var sz = size(), n = 0;
    for (var i = 1; i < (pts || []).length; i++) { var dx = (pts[i][0] - pts[i - 1][0]) * sz[0] / 100, dy = (pts[i][1] - pts[i - 1][1]) * sz[1] / 100; n += Math.sqrt(dx * dx + dy * dy); }
    return Math.round(n / 10) * 10;
  }
  function roadLen(r) { return +r.length > 0 ? +r.length : lengthOf(r.pts); }

  /* ---- 畫地圖（SVG，單位 = 公尺）---- */
  function P(p) { var sz = size(); return [+(p[0] * sz[0] / 100).toFixed(1), +(p[1] * sz[1] / 100).toFixed(1)]; }
  // 路：轉彎點用平滑曲線連起來
  function smooth(pts) {
    var q = pts.map(P); if (!q.length) return '';
    if (q.length < 3) return 'M' + q.map(function (a) { return a.join(' '); }).join(' L');
    var d = 'M' + q[0].join(' ');
    for (var i = 0; i < q.length - 1; i++) {
      var p0 = q[i - 1] || q[i], p1 = q[i], p2 = q[i + 1], p3 = q[i + 2] || p2;
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2.join(' ');
    }
    return d;
  }
  function poly(pts) { return pts.map(P).map(function (a) { return a.join(','); }).join(' '); }
  function centroid(pts) { var x = 0, y = 0; pts.forEach(function (p) { x += +p[0]; y += +p[1]; }); return P([x / pts.length, y / pts.length]); }
  function svgMap() {
    var sz = size(), m = Mp(), h = '<svg class="map-svg" viewBox="0 0 ' + sz[0] + ' ' + sz[1] + '" xmlns="http://www.w3.org/2000/svg"><rect width="' + sz[0] + '" height="' + sz[1] + '" fill="#f4f1ea"/>';
    var areas = (m.areas || []).map(function (a, i) { return Object.assign({ _i: i }, a); }).filter(function (a) { return shows(a) && (a.pts || []).length > 2; });
    var order = { building: 0, water: 1, park: 2 };
    areas.sort(function (a, b) { return (order[a.kind] || 0) - (order[b.kind] || 0); }).forEach(function (a) {
      var st = AREA[a.kind] || AREA.building;
      h += '<polygon points="' + poly(a.pts) + '" fill="' + st.fill + '" stroke="' + st.fill + '" stroke-width="3" stroke-linejoin="round" data-area="' + a._i + '"/>';
    });
    var roads = (m.roads || []).map(function (r, i) { return Object.assign({ _i: i }, r); }).filter(function (r) { return shows(r) && (r.pts || []).length > 1; });
    var rank = { walk: 0, alley: 1, road: 2, main: 3 };
    roads.sort(function (a, b) { return (rank[a.kind] || 2) - (rank[b.kind] || 2); });
    var defs = '', edges = '', fills = '', names = '', hits = '';
    roads.forEach(function (r) {
      var st = ROAD[r.kind] || ROAD.road, d = smooth(r.pts), id = 'mr' + r._i;
      edges += '<path d="' + d + '" stroke="' + st.edge + '" stroke-width="' + (st.w + 2.5) + '"/>';
      fills += '<path d="' + d + '" stroke="' + st.fill + '" stroke-width="' + st.w + '"' + (st.dash ? ' stroke-dasharray="1 7"' : '') + '/>';
      if (r.name && !r.hideName) {
        var pts = r.pts[0][0] > r.pts[r.pts.length - 1][0] ? r.pts.slice().reverse() : r.pts;   // 字不要倒過來
        defs += '<path id="' + id + '" d="' + smooth(pts) + '"/>';
        names += '<text font-size="' + st.fs + '" fill="' + st.txt + '" font-weight="600" letter-spacing="1" dy="' + (st.fs * .35).toFixed(1) + '"><textPath href="#' + id + '" startOffset="50%" text-anchor="middle">' + esc(r.name) + '</textPath></text>';
      }
      hits += '<path class="hit" d="' + d + '" stroke-width="' + Math.max(st.w + 10, 18) + '" data-road="' + r._i + '"/>';
    });
    h += '<defs>' + defs + '</defs><g fill="none" stroke-linecap="round" stroke-linejoin="round">' + edges + fills + '</g>' + names;
    areas.forEach(function (a) { if (!a.name) return; var c = centroid(a.pts), st = AREA[a.kind] || AREA.building; h += '<text x="' + c[0] + '" y="' + c[1] + '" font-size="10" font-weight="700" fill="' + st.txt + '" text-anchor="middle" stroke="' + st.fill + '" stroke-width="2.5" paint-order="stroke">' + esc(a.name) + '</text>'; });
    h += '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' + hits + '</g><g class="map-draft"></g></svg>';
    return h;
  }

  var zoom = null, cur = null, viewKey = '', tool = 'view', draft = null, dragged = false;
  function scroll() { return S().$('#map-scroll'); }
  function view() { var sc = scroll(); return sc && sc.querySelector('.map-view'); }
  function ICON(k) {
    return k === 'loc' ? '<svg viewBox="0 0 24 24"><path d="M21 3 3 10.5l7.5 3 3 7.5z" fill="currentColor"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.5-4.5"/></svg>';
  }
  function editing() { return !!(E() && E().pk); }
  function render(openId) {
    var t = T(), m = Mp(), sc = scroll();
    if (zoom == null) zoom = Math.max(1, +m.zoom || 1.6);
    if (!drawn() && !m.image) {
      sc.innerHTML = '<div class="pk-empty" style="padding-top:140px">' + esc(t.noMap) + (E() ? '<br><small>（SORT：上面「地圖」設定選「自己畫」，或放一張地圖圖片）</small>' : '') + '</div>';
      return;
    }
    var key = drawn() ? 'draw' : m.image;
    var keep = viewKey === key ? view() : null, sx = keep ? keep.scrollLeft : null, sy = keep ? keep.scrollTop : null;
    sc.innerHTML = '<div class="map-view"><div class="map-box" style="width:' + (zoom * 100) + '%">' + (drawn() ? svgMap() : '<img src="' + esc(m.image) + '" alt="" draggable="false">') +
      (meAt() ? '<div class="map-me" style="left:' + (+meAt()[0] || 0) + '%;top:' + (+meAt()[1] || 0) + '%"></div>' : '') +
      pins().map(function (p) {
        return '<div class="map-pin' + (openId === p.id ? ' on' : '') + (+p.x > 85 ? ' r' : +p.x < 15 ? ' l' : '') + '" data-pin="' + esc(p.id) + '" style="left:' + (+p.x || 0) + '%;top:' + (+p.y || 0) + '%' + (p.color ? ';color:' + esc(p.color) : '') + '">' + PIN +
          (K.locked(host, p) ? '<i>' + K.lockIcon + '</i>' : '') + '<span>' + esc(p.name || '') + '</span></div>';
      }).join('') + '</div></div>' +
      (editing() && drawn() ? '<div class="map-tools">' + [['view', '✋ 看'], ['road', '〰 畫路'], ['area', '▭ 區域'], ['pin', '📍 地標']].map(function (b) { return '<button data-map-tool="' + b[0] + '" class="' + (tool === b[0] ? 'on' : '') + '">' + b[1] + '</button>'; }).join('') + '</div>' : '') +
      '<div class="map-fab"><button data-map-me aria-label="位置">' + ICON('loc') + '</button></div>' +
      '<div class="map-zoom"><button data-map-z="1">＋</button><button data-map-z="-1">－</button></div>' +
      '<div class="map-sheet"><div class="map-grab"></div><div class="map-search" data-map-list>' + ICON('s') + '<span>' + esc(t.search) + '</span></div></div>';
    var v = view(), img = v.querySelector('img');
    function place() {
      fit(v);
      if (sx != null) { v.scrollLeft = sx; v.scrollTop = sy; return; }
      var st = m.start || m.me || [50, 50], box = v.firstChild;
      v.scrollLeft = box.offsetWidth * st[0] / 100 - v.clientWidth / 2;
      v.scrollTop = box.offsetHeight * st[1] / 100 - v.clientHeight / 2;
    }
    if (!img || img.complete) place(); else img.onload = place;
    viewKey = key;
    if (draft) paintDraft();
  }
  function dims(v) {
    if (drawn()) return size();
    var img = v && v.querySelector('img'); return img ? [img.naturalWidth, img.naturalHeight] : [0, 0];
  }
  // 最小的放大倍數：地圖至少蓋滿整個畫面
  function minZoom(v) {
    var d = dims(v), w = d[0], h = d[1];
    return w && h && v.clientWidth ? Math.max(1, v.clientHeight * w / (v.clientWidth * h)) : 1;
  }
  function fit(v) {
    var mz = minZoom(v);
    if (zoom < mz) { zoom = mz; v.firstChild.style.width = (zoom * 100) + '%'; }
  }
  function photosHTML(p) {
    var L = [].concat(p.image || [], p.images || []).filter(Boolean);
    if (!L.length) return '';
    return '<div class="map-photos' + (L.length === 1 ? ' one' : '') + '">' + L.map(function (src) { return K.media(src); }).join('') + '</div>';
  }
  function fieldsOf(p) {
    return [].concat(p.fields || []).map(function (f) {
      if (Array.isArray(f)) return [f[0], f[1]];
      if (f && typeof f === 'object') return [f.k || f.label, f.v || f.value];
      var s = String(f || ''), m = s.match(/^([^：:]+)[：:]\s*(.*)$/); return m ? [m[1].trim(), m[2]] : ['', s];
    }).filter(function (f) { return f[0] || f[1]; });
  }
  function card(p) {
    var t = T(), ov = S().$('#map-overlay'), fs = fieldsOf(p);
    ov.innerHTML = '<div class="map-card"><div class="map-grab"></div><button class="x" data-map-close aria-label="' + esc(t.close) + '">✕</button><h3>' + esc(p.name || '') + '</h3>' +
      photosHTML(p) + (p.text ? '<div class="map-box2">' + K.rich(p.text) + '</div>' : '') +
      (fs.length ? '<div class="map-kv">' + fs.map(function (f) { return '<div><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></div>'; }).join('') + '</div>' : '') + goHTML(p) + '</div>';
  }
  function goHTML(p) {
    if (!p.go) return '';
    var t = T(), at = String(gst().at || '') === String(p.id), can = at || host.edit || K.check(host, p.goIf);
    if (!can) return '<button class="map-go no" disabled>' + esc(t.noGo) + '</button>' + (p.noGoText ? '<div class="map-box2">' + K.rich(p.noGoText) + '</div>' : '');   // 現在不能去（goIf 不符合）
    return '<button class="map-go' + (at ? ' at' : '') + '" data-map-go="' + esc(p.id) + '"' + (at ? ' disabled' : '') + '>' + esc(at ? t.here : t.go) + '</button>' +
      (at && p.goText ? '<div class="map-box2">' + K.rich(p.goText) + '</div>' : '');
  }
  function roadCard(r) {
    var t = T(), ov = S().$('#map-overlay'), n = roadLen(r);
    ov.innerHTML = '<div class="map-rcard"><div class="map-grab"></div><button class="x" data-map-close aria-label="' + esc(t.close) + '">✕</button><h3>' + esc(r.name) + '</h3>' + (n ? '<p>' + n + ' ' + esc(t.meters) + '</p>' : '') + '</div>';
  }
  function zoomBy(d) {
    var v = view(); if (!v) return;
    var cx = (v.scrollLeft + v.clientWidth / 2) / v.firstChild.offsetWidth, cy = (v.scrollTop + v.clientHeight / 2) / v.firstChild.offsetHeight, mz = minZoom(v);
    zoom = Math.min(Math.max(6, mz), Math.max(mz, zoom * (d > 0 ? 1.4 : 1 / 1.4)));
    v.firstChild.style.width = (zoom * 100) + '%';
    v.scrollLeft = cx * v.firstChild.offsetWidth - v.clientWidth / 2; v.scrollTop = cy * v.firstChild.offsetHeight - v.clientHeight / 2;
    if (draft) paintDraft();
  }
  function centerOn(x, y, up) {
    var v = view(); if (!v) return; var box = v.firstChild;
    v.scrollTo({ left: box.offsetWidth * x / 100 - v.clientWidth / 2, top: box.offsetHeight * y / 100 - v.clientHeight * (up || .5), behavior: 'smooth' });
  }
  function listSheet(q) {
    var t = T(), ov = S().$('#map-overlay');
    ov.innerHTML = '<div class="map-list"><div class="map-grab"></div><div class="map-search">' + ICON('s') + '<input type="search" data-map-q placeholder="' + esc(t.search) + '" value="' + esc(q || '') + '"></div><div class="map-res"></div></div>';
    paintList(q || '');
    var inp = ov.querySelector('[data-map-q]'); if (inp && !q) setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
  }
  function paintList(q) {
    var t = T(), box = S().$('#map-overlay .map-res'); if (!box) return;
    q = String(q || '').trim().toLowerCase();
    var L = pins().filter(function (p) { return !q || (String(p.name || '') + ' ' + String(p.text || '') + ' ' + fieldsOf(p).map(function (f) { return f.join(' '); }).join(' ')).toLowerCase().indexOf(q) >= 0; });
    box.innerHTML = L.length ? '<h4 style="margin:4px 0 4px;font-size:13px;color:#8a8a8e;font-weight:500">' + esc(t.places) + '</h4><div class="pk-list" style="margin-left:0">' + L.map(function (p) {
      return '<div class="pk-row" data-pin="' + esc(p.id) + '"><span>' + PIN + '</span><div class="pk-row-b"><div class="pk-row-t">' + esc(p.name || '') + '</div></div>' + (K.locked(host, p) ? '<span class="pk-lock">' + K.lockIcon + '</span>' : '') + '</div>';
    }).join('') + '</div>' : '<div class="pk-empty">' + esc(t.noResult) + '</div>';
  }
  function openPin(p) {
    cur = { list: 'pins', i: p._i, id: p.id };
    var show = function () {
      if (host.setFlag) host.setFlag('map_' + p.id);
      if (p.clue) K.clue(host, p.clue);
      render(p.id); card(p);
      var v = view(), box = v && v.firstChild, img = box && box.querySelector('img');
      // 地標移到畫面上方（下面是說明卡片）；圖還沒載完就等載完
      var go = function () { fit(v); box.style.marginBottom = Math.round(v.clientHeight * .7) + 'px'; v.scrollLeft = box.offsetWidth * p.x / 100 - v.clientWidth / 2; v.scrollTop = box.offsetHeight * p.y / 100 - v.clientHeight * .25; };
      if (box) { if (!img || (img.complete && img.naturalWidth)) go(); else img.addEventListener('load', go); }
    };
    if (K.locked(host, p)) { render(); K.guard(host, p, show, '#/map'); } else show();
  }

  /* ---- SORT：畫路、畫區域、調整轉彎點 ---- */
  function startDraft(kind, target, pts) { draft = { kind: kind, target: target == null ? null : target, pts: (pts || []).map(function (p) { return [+p[0], +p[1]]; }) }; render(); }
  function endDraft() { draft = null; render(); }
  function paintDraft() {
    var v = view(), g = v && v.querySelector('.map-draft'); if (!g || !draft) return;
    var sz = size(), k = sz[0] / v.firstChild.offsetWidth, pts = draft.pts, d = '';   // k = 一個螢幕點是幾公尺
    if (pts.length > 1) d = draft.kind === 'area' ? 'M' + pts.map(P).map(function (a) { return a.join(' '); }).join(' L') + ' Z' : smooth(pts);
    g.innerHTML = (d ? '<path d="' + d + '" fill="' + (draft.kind === 'area' ? 'rgba(0,122,255,.12)' : 'none') + '" stroke="#007aff" stroke-width="' + (3 * k).toFixed(2) + '" stroke-dasharray="' + (6 * k).toFixed(1) + ' ' + (4 * k).toFixed(1) + '"/>' : '') +
      pts.map(function (p, i) { var q = P(p); return '<circle class="hd" data-h="' + i + '" cx="' + q[0] + '" cy="' + q[1] + '" r="' + (8 * k).toFixed(2) + '" fill="#fff" stroke="#007aff" stroke-width="' + (3 * k).toFixed(2) + '"/>'; }).join('');
    var bar = scroll().querySelector('.map-draftbar');
    if (!bar) { bar = DOC().createElement('div'); bar.className = 'map-draftbar'; scroll().appendChild(bar); }
    var n = pts.length, len = lengthOf(pts);
    bar.innerHTML = '<p>' + (draft.kind === 'area' ? (n < 3 ? '點地圖圍出一塊區域（至少 3 個點）' : n + ' 個點') : (n < 2 ? '點地圖加轉彎點（至少 2 個點）' : n + ' 個點・長 ' + len + ' 公尺')) + '<br><small style="opacity:.7">拖曳白點可以移動；點白點可以拿掉</small></p>' +
      '<div><button data-map-d="cancel">取消</button><button data-map-d="undo"' + (n ? '' : ' disabled') + '>復原一點</button><button class="ok" data-map-d="ok"' + (n >= (draft.kind === 'area' ? 3 : 2) ? '' : ' disabled') + '>完成</button></div>';
  }
  function pctAt(e) {
    var box = view().firstChild, r = box.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) / r.width * 1000) / 10, Math.round((e.clientY - r.top) / r.height * 1000) / 10];
  }
  // 拖曳白點
  DOC().addEventListener('pointerdown', function (e) {
    var h = e.target.closest && e.target.closest('#app-map .hd'); if (!h || !draft) return;
    e.preventDefault(); var i = +h.getAttribute('data-h'), moved = false;
    var mv = function (ev) { moved = true; draft.pts[i] = pctAt(ev); paintDraft(); };
    var up = function () { DOC().removeEventListener('pointermove', mv); DOC().removeEventListener('pointerup', up); dragged = true;
      if (!moved) { draft.pts.splice(i, 1); paintDraft(); } setTimeout(function () { dragged = false; }, 50); };
    DOC().addEventListener('pointermove', mv); DOC().addEventListener('pointerup', up);
  });

  function route(parts) {
    parts = parts || [];
    var ov = S().$('#map-overlay'); if (ov) ov.innerHTML = '';
    cur = null;
    if (parts[0] === 'p') { var p = pin(parts[1]); if (p) { openPin(p); return; } S().replaceHash('#/map'); return; }
    render();
  }

  DOC().addEventListener('input', function (e) { if (e.target.matches && e.target.matches('#app-map [data-map-q]')) paintList(e.target.value); });
  DOC().addEventListener('click', function (e) {
    var app = DOC().getElementById('app-map');
    if (!app || !app.contains(e.target)) return;
    var el;
    if (dragged) return;
    if ((el = e.target.closest('[data-map-d]'))) {
      var w = el.getAttribute('data-map-d');
      if (w === 'cancel') endDraft();
      else if (w === 'undo') { draft.pts.pop(); paintDraft(); }
      else if (w === 'ok') { var dd = draft; draft = null; tool = 'view'; render(); E().pk('map', dd.kind, { pts: dd.pts, i: dd.target, length: lengthOf(dd.pts) }); }
      return;
    }
    if ((el = e.target.closest('[data-map-tool]'))) {
      tool = el.getAttribute('data-map-tool');
      if (tool === 'road' || tool === 'area') startDraft(tool); else { draft = null; render(); }
      return;
    }
    if (draft && e.target.closest('.map-box')) { if (!e.target.closest('.hd')) { draft.pts.push(pctAt(e)); paintDraft(); } return; }
    if ((el = e.target.closest('[data-pin]'))) { S().replaceHash('#/map/p/' + encodeURIComponent(el.getAttribute('data-pin'))); return; }
    if ((el = e.target.closest('[data-map-z]'))) { zoomBy(+el.getAttribute('data-map-z')); return; }
    if (e.target.closest('[data-map-me]')) { var mm = meAt() || Mp().start || [50, 50]; centerOn(+mm[0], +mm[1]); return; }
    if ((el = e.target.closest('[data-map-go]'))) {
      var gp = pin(el.getAttribute('data-map-go')); if (!gp || (!host.edit && !K.check(host, gp.goIf))) return;
      var g = gst(), first = !(g.went || {})[gp.id];
      g.at = gp.id; g.went = g.went || {}; g.went[gp.id] = 1; S().save(GKEY, g);
      if (host.ownFlag || host.setFlag) (host.ownFlag || host.setFlag)('mapgo_' + gp.id);   // 拿著成員的手機 = act_成員_mapgo_地標
      if (first && gp.goFx && !host.edit) K.apply(host, gp.goFx);
      render(gp.id); card(gp); centerOn(+gp.x, +gp.y, .25);
      return;
    }
    if (e.target.closest('[data-map-list]')) { listSheet(); return; }
    if (e.target.closest('[data-map-close]')) { S().replaceHash('#/map'); return; }
    if (e.target.closest('.map-list,.map-card,.map-rcard')) return;
    var box = e.target.closest('.map-box');
    if ((el = e.target.closest('[data-road]'))) {
      var r = (Mp().roads || [])[+el.getAttribute('data-road')];
      if (editing()) { E().pk('map', 'roadTap', { i: +el.getAttribute('data-road') }); return; }
      if (r && r.name) { roadCard(r); return; }
    }
    if (editing() && (el = e.target.closest('[data-area]')) && tool === 'view') { E().pk('map', 'areaTap', { i: +el.getAttribute('data-area') }); return; }
    // SORT：點地圖上的空白地方 = 在這裡放地標（或移過來）
    if (box && editing()) {
      var pc = pctAt(e);
      E().pk('map', tool === 'pin' ? 'pinAt' : 'tap', { x: pc[0], y: pc[1] });
      return;
    }
    if (e.target.closest('.map-view') && S().$('#map-overlay').firstChild) S().replaceHash('#/map');
  });

  return { route: route, api: {
    current: function () { return cur; },
    // SORT：調整某條路／某塊區域的轉彎點
    reshape: function (kind, i) { var L = (Mp()[kind === 'area' ? 'areas' : 'roads'] || [])[i]; if (L) { tool = kind; startDraft(kind, i, L.pts); } },
    length: lengthOf
  } };
  };
})(typeof window !== 'undefined' ? window : this);
