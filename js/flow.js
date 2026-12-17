/* =========================================================
 * 流程圖（設定 → 工具）：把解謎的流程畫成方塊和箭頭，只看，不會改到遊戲
 *   玩家做的事（看網頁、打開 App…）、謎題 → 事件規則 → 讓 App 出現、播劇情、記號 → 破關的結局
 *   點方塊：事件規則 → 打開「事件規則」；劇情 → 打開那段劇情
 * ========================================================= */
(function () {
  'use strict';
  var A = window.SORT, S = A.S, esc = A.esc;
  function SS() { return window.SORT_STORY; }
  function SET() { return window.SORT_SET; }
  function D(game) { return (SS() && SS().dataSite(game)) || {}; }
  // 旗標開頭 → 哪個 App 裡的動作
  var PRE = [['web_', 'browser'], ['websearch_', 'browser'], ['map_', 'map'], ['music_', 'music'], ['shopitem_', 'shop'], ['buy_', 'shop'], ['order_', 'shop'],
    ['smsc_', 'sms'], ['sms_', 'sms'], ['contact_', 'phone'], ['tel_', 'phone'], ['note_', 'notes'], ['forum_', 'forum'], ['itemview_', 'items'], ['item_', 'items'], ['combo_', 'items'], ['app_', null]];
  function appOfFlag(f) { var m = /^view_(ca\d+)_/.exec(f); if (m) return m[1]; for (var i = 0; i < PRE.length; i++) if (f.indexOf(PRE[i][0]) === 0) return PRE[i][1] || f.slice(4); return null; }
  function flagsIn(c, out) {
    out = out || [];
    if (!c || typeof c !== 'object') return out;
    if (Array.isArray(c)) { c.forEach(function (x) { flagsIn(x, out); }); return out; }
    Object.keys(c).forEach(function (k) { if (k === 'flag' || k === 'flags') [].concat(c[k]).forEach(function (f) { if (typeof f === 'string') out.push(f); }); else flagsIn(c[k], out); });
    return out;
  }
  function build(game) {
    var d = D(game), N = {}, E = [], rules = (d.rules || []).filter(function (r) { return r && r.id; });
    var apps = {}; ((d.home || {}).icons || []).forEach(function (a) { apps[a.id] = a; });
    var appName = function (id) { return (apps[id] && apps[id].label) || id; };
    var pz = {}; (SET().puzzlesOf(game) || []).forEach(function (x) { pz[x[0]] = x[1]; });
    var node = function (id, type, label, sub, go) { if (!N[id]) N[id] = { id: id, type: type, label: label, sub: sub || '', go: go || '' }; return id; };
    var edge = function (a, b, dash) { if (a && b && a !== b && !E.some(function (e) { return e.a === a && e.b === b; })) E.push({ a: a, b: b, dash: !!dash }); };
    // 誰會記下這個旗標（事件規則的 do.flag）
    var setBy = {}; rules.forEach(function (r) { flagsIn(r['do'] ? { flag: r['do'].flag } : null).forEach(function (f) { (setBy[f] = setBy[f] || []).push('rule:' + r.id); }); });
    // 一個旗標 → 它的來源方塊
    function src(f) {
      if (setBy[f]) return setBy[f];
      var m = /^puzzle_(.+?)(_fail)?$/.exec(f);
      if (m) return [node('pz:' + f, 'pz', (m[2] ? '放棄／沒解開' : '解開') + '謎題', pz[m[1]] || m[1])];
      if (/^scene_/.test(f)) return [node('scene:' + f.slice(6), 'scene', '看完劇情', SS().kk.sceneTitle(game, f.slice(6)), f.slice(6))];
      return [node('act:' + f, 'act', '玩家', SET().whenSummary(game, { flag: f }))];
    }
    rules.forEach(function (r) {
      var w = r.when || {}, fx = SS().kk.fxSummary(game, r['do']), fl = flagsIn(r['do'] ? { flag: r['do'].flag } : null);
      if (fx === '沒有') fx = fl.length ? '記下記號「' + fl.join('、') + '」' : '（還沒設定要做什麼）';
      var rid = node('rule:' + r.id, 'rule', r.name || '事件規則', fx + (r.delay ? '（等 ' + r.delay + ' 秒）' : ''), 'rule');
      if (r.off) N[rid].off = true;
      var from = [];
      if (w.flag) from = src(w.flag);
      else if (w.app) from = [node('act:app_' + w.app, 'act', '玩家', '打開「' + appName(w.app) + '」')];
      else if (w.stay) from = [node('act:stay:' + w.stay + w.sec, 'act', '玩家', SET().whenSummary(game, w))];
      else if (w.cond) from = [node('cond:' + r.id, 'cond', '條件成立', SS().kk.condSummary(game, r['if']))];
      from.forEach(function (f) { edge(f, rid); });
      if (r['if'] && !w.cond) flagsIn(r['if']).forEach(function (f) { if (setBy[f]) setBy[f].forEach(function (s) { edge(s, rid, true); }); });
      var x = r['do'] || {};
      if (x.scene) edge(rid, node('scene:' + x.scene, 'scene', '播劇情', SS().kk.sceneTitle(game, x.scene), x.scene));
      [].concat(x.showApp || []).forEach(function (id) { edge(rid, node('app:' + id, 'app', 'App 出現', appName(id))); });
    });
    // App 有謎題鎖：解開 → 才能做那個 App 裡的事
    Object.keys(apps).forEach(function (id) { var a = apps[id]; if (a.puzzle && a.puzzle.id) node('pz:puzzle_' + a.puzzle.id, 'pz', '解開謎題', pz[a.puzzle.id] || appName(id) + '的鎖'); });
    // App 出現／解鎖 → 那個 App 裡的動作、謎題
    Object.keys(N).forEach(function (k) {
      var n = N[k]; if (n.type !== 'act') return;
      var f = k.slice(4), ap = appOfFlag(f); if (!ap) return;
      if (N['app:' + ap]) edge('app:' + ap, k);
      var lk = apps[ap] && apps[ap].puzzle && apps[ap].puzzle.id; if (lk) edge('pz:puzzle_' + lk, k);
    });
    Object.keys(N).forEach(function (k) {   // 內容上的謎題（網頁、聯絡人…）：在那個 App 出現之後
      if (N[k].type !== 'pz') return; var id = k.replace(/^pz:puzzle_/, '').replace(/_fail$/, ''), where = pz[id] || '';
      Object.keys(apps).forEach(function (ap) { if (N['app:' + ap] && where.indexOf('（' + appName(ap) + '）') >= 0) edge('app:' + ap, k); });
    });
    // 破關
    var fin = (d.game || {}).finish || {};
    if (fin['if']) {
      var en = fin.ending ? (((d.endings || {})[fin.ending] || {}).title || fin.ending) : '（還沒選結局）';
      var eid = node('end', 'end', '破關 → 結局', en);
      flagsIn(fin['if']).forEach(function (f) { src(f).forEach(function (s) { edge(s, eid); }); });
      if (!flagsIn(fin['if']).length) edge(node('cond:finish', 'cond', '條件成立', SS().kk.condSummary(game, fin['if'])), eid);
    }
    return { N: N, E: E };
  }
  // 分層：每個方塊放在「最長的來源路徑」那一層
  function layout(G) {
    var ids = Object.keys(G.N), lv = {}, i, ch = true, n = 0;
    ids.forEach(function (k) { lv[k] = 0; });
    while (ch && n++ < ids.length + 2) { ch = false; G.E.forEach(function (e) { if (lv[e.b] < lv[e.a] + 1 && lv[e.a] < ids.length) { lv[e.b] = lv[e.a] + 1; ch = true; } }); }
    var rows = []; ids.forEach(function (k) { (rows[lv[k]] = rows[lv[k]] || []).push(k); });
    return rows.filter(Boolean);
  }
  var TYPE = { act: '玩家', pz: '謎題', rule: '事件規則', scene: '劇情', app: 'App', cond: '條件', end: '破關' };
  function html(game) {
    var st = SS() && SS().state(game);
    if (!st || st.state !== 'ready') return '<p class="nt-help">讀取遊戲內容中…</p>';
    if (!SET() || !SET().whenSummary) return '<p class="nt-help">讀取中…</p>';
    var G = build(game), rows = layout(G);
    var h = '<div class="fl"><p class="nt-help">從上往下：玩家做的事、解開的謎題 → 事件規則 → App 出現、播劇情 → 破關。虛線 = 條件要先成立。點「事件規則」「劇情」的方塊可以去改。</p>' +
      '<div class="fl-legend">' + Object.keys(TYPE).map(function (t) { return '<span class="fl-n fl-' + t + '">' + TYPE[t] + '</span>'; }).join('') + '</div>';
    if (!Object.keys(G.N).length) return h + '<p class="nt-help">還沒有東西可以畫。到「事件規則」新增規則，或到「片段範本」放一段進來；遊戲類型設了破關條件也會畫出來。</p></div>';
    var W = 156, GAP = 22, RH = 128, maxw = Math.max.apply(null, rows.map(function (r) { return r.length; })), width = Math.max(320, maxw * (W + GAP) + GAP), pos = {};
    rows.forEach(function (r, y) { var off = (width - (r.length * (W + GAP) - GAP)) / 2; r.forEach(function (k, x) { pos[k] = { x: off + x * (W + GAP), y: GAP + y * RH }; }); });
    var height = rows.length * RH + GAP;
    var svg = '<svg class="fl-svg" width="' + width + '" height="' + height + '"><defs><marker id="fl-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#9aa3b5"/></marker></defs>' +
      G.E.map(function (e) {
        var a = pos[e.a], b = pos[e.b]; if (!a || !b) return '';
        var x1 = a.x + W / 2, y1 = a.y + 84, x2 = b.x + W / 2, y2 = b.y - 2;
        if (y2 <= y1) { y1 = a.y + 42; x1 = a.x + W; y2 = b.y + 42; x2 = b.x; }   // 同一層：從旁邊接
        var my = (y1 + y2) / 2;
        return '<path d="M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + my + ' ' + x2 + ' ' + my + ' ' + x2 + ' ' + y2 + '" fill="none" stroke="#9aa3b5" stroke-width="1.6"' + (e.dash ? ' stroke-dasharray="5 4"' : '') + ' marker-end="url(#fl-ar)"/>';
      }).join('') + '</svg>';
    var boxes = Object.keys(G.N).map(function (k) {
      var n = G.N[k], p = pos[k];
      return '<button type="button" class="fl-n fl-' + n.type + (n.off ? ' off' : '') + '" style="left:' + p.x + 'px;top:' + p.y + 'px;width:' + W + 'px" data-fl="' + esc(n.type) + '" data-go="' + esc(n.go) + '">' +
        '<small>' + esc(n.label) + (n.off ? '（關掉了）' : '') + '</small><b>' + esc(n.sub) + '</b></button>';
    }).join('');
    return h + '<div class="fl-scroll"><div class="fl-canvas" style="width:' + width + 'px;height:' + height + 'px">' + svg + boxes + '</div></div></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.fl-canvas [data-fl]'); if (!b) return;
    var t = b.dataset.fl, go = b.dataset.go;
    if (t === 'rule' && window.SORT_NOTES) window.SORT_NOTES.open('set:rules');
    else if (t === 'scene' && go && SS().openSceneAt) SS().openSceneAt(S.game, go, 0);
    else if (t === 'end' && window.SORT_NOTES) window.SORT_NOTES.open('set:gtype');
  });
  window.SORT_FLOW = { html: html, build: build };
})();
