/* =========================================================
 * 健檢（設定 → 工具）：只看，不會改到遊戲
 *   遊戲總大小、用到但找不到的檔案、太大的檔案；沒有地方會進入的結局
 *   玩家的選擇會影響什麼、永遠不會成立的條件、覺醒線索夠不夠、自訂數值和命名條件有沒有用到、沒排到的劇情
 * ========================================================= */
(function () {
  'use strict';
  var A = window.SORT, S = A.S, esc = A.esc;
  function SS() { return window.SORT_STORY; }
  function where(L) { return L.length ? '<ul class="tg-to">' + L.slice(0, 12).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + (L.length > 12 ? '<li>…還有 ' + (L.length - 12) + ' 個</li>' : '') + '</ul>' : ''; }
  function SET() { return window.SORT_SET; }
  // 把整個遊戲（設定＋全部劇情）走一遍：fn(key, value, 所在物件)
  function scan(game, fn) {
    var st = SS().state(game), seen = [];
    // area = 在哪裡（資料最上層的鍵：browser、sms、rules…；自訂 App = 它的 id；劇情 = story）
    function walk(o, area) {
      if (!o || typeof o !== 'object' || seen.indexOf(o) >= 0) return; seen.push(o);
      if (Array.isArray(o)) { o.forEach(function (x) { walk(x, area === 'customApps' && x && x.id ? x.id : area); }); return; }
      Object.keys(o).forEach(function (k) { var a = area || k; fn(k, o[k], o, a); walk(o[k], a); });
    }
    walk(SS().dataSite(game) || {}, null);
    (st.order || []).forEach(function (p) { walk((st.files[p] || {}).parts, 'story'); });
  }
  /* 刪掉之前：哪些地方用到它（刪了那些地方會失效）
   *   t = { app, list, x }（App 裡的一筆）、{ app }（整個自訂 App）、{ rule: id }、{ v: 自訂數值 id } */
  var AREA = { rules: '規則', browser: '瀏覽器', sms: '簡訊', phone: '電話', map: '地圖', music: '音樂', shop: '購物', items: '道具', notes: '備忘錄', forum: '論壇', customApps: '自訂 App', home: '主畫面', game: '遊戲設定', countdown: '全域倒數', kakao: 'KakaoTalk', conds: '命名條件', endings: '結局', plan: '日程', theme: '外觀', photos: '相簿', cast: '成員基本資料', instagram: 'Instagram', x: 'X', intro: '成員出場介紹', lock: '鎖定畫面', title: '標題畫面', music: '音樂', storyBg: '劇情播放' };
  function refsTo(game, t) {
    var d = SS().dataSite(game) || {}, st = SS().state(game), out = [], seen = [];
    var flags = {}, strs = [], skip = t.x || null, keyIds = {}, varId = t.v || null;
    var addF = function (f) { flags[f] = 1; };
    if (t.x) {
      var id = String(t.x.id);
      (SET().WHEN_FLAGS || []).forEach(function (wf) { if (wf[2][0] === t.app && wf[2][1] === t.list) addF(wf[0] + id); });
      if (t.app === 'sms') addF('smsc_' + id);
      if (t.app === 'items') { addF('item_' + id); addF('itemview_' + id); addF('combo_' + id); keyIds[id] = 1; }
      if (/^ca\d+$/.test(t.app)) addF('view_' + t.app + '_' + id);
      if (t.x.puzzle && t.x.puzzle.id) { addF('puzzle_' + t.x.puzzle.id); addF('puzzle_' + t.x.puzzle.id + '_fail'); }
      strs.push(new RegExp('#/' + t.app + '/[a-z]+/' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w-])'));
    } else if (t.app) { addF('app_' + t.app); strs.push(new RegExp('^view_' + t.app + '_'), new RegExp('#/' + t.app + '(?![\\w])')); }
    if (t.rule) addF('rule_' + t.rule);
    var hit = function (v) { if (typeof v !== 'string') return false; if (flags[v]) return true; return strs.some(function (re) { return re.test(v); }); };
    function walk(o, where, key) {
      if (o == null) return false;
      if (typeof o === 'string') return hit(o) || (key && keyIds[o] && /^(give|take|item|noItem|a|b|make)$/.test(key)) || (key && t.app && !t.x && o === t.app && /^(showApp|hideApp|app)$/.test(key));
      if (typeof o !== 'object' || o === skip || seen.indexOf(o) >= 0) return false; seen.push(o);
      var nm = !Array.isArray(o) && (o.name || o.title || o.label);
      var w = typeof nm === 'string' && nm ? where.replace(/「.*$/, '') + '「' + nm.slice(0, 16) + '」' : where;
      var found = false;
      if (Array.isArray(o)) o.forEach(function (x) { if (walk(x, w, key)) found = true; });
      else Object.keys(o).forEach(function (k) {
        if (varId && k === 'vars' && o.vars && typeof o.vars === 'object' && varId in o.vars) found = true;
        if (walk(o[k], w, k)) found = true;
      });
      if (found && !Array.isArray(o) && (nm || o === d) && out.indexOf(w) < 0) { out.push(w); return false; }
      return found;
    }
    Object.keys(d).forEach(function (k) { if (walk(d[k], AREA[k] || '設定', k) && out.indexOf(AREA[k] || '設定') < 0) out.push(AREA[k] || '設定'); });
    Object.keys(st.scenes || {}).forEach(function (k) {
      var f = st.files[st.scenes[k]]; if (walk(f && f.parts && f.parts.scenes && f.parts.scenes[k], '劇情') ) { var t2 = '劇情「' + SS().kk.sceneTitle(game, k).replace(/^「|」$/g, '') + '」'; if (out.indexOf(t2) < 0) out.push(t2); }
    });
    return out.filter(function (w) { return !/「」$/.test(w); });
  }
  // 刪除確認：有地方用到就列出來
  function confirmDel(game, title, t) {
    var L = []; try { L = refsTo(game, t); } catch (e) { console.warn('refsTo', e); }
    return A.menu(title, (L.length ? [{ head: '⚠ 這 ' + L.length + ' 個地方用到它，刪了會失效：' + L.slice(0, 6).join('、') + (L.length > 6 ? '…' : '') }] : []).concat([{ label: L.length ? '還是刪除' : '刪除', value: true, danger: true }])).then(function (v) { return !!v; });
  }
  /* 手機 App、謎題、道具、倒數：會解不開、永遠不會出現、指到不存在的東西 */
  function appProbs(game, T) {
    var d = SS().dataSite(game) || {}, out = [], bad = function (t, at) { out.push({ t: t, at: at || null }); };   // at = 問題在哪：App id、rule:第幾條
    var IT = d.items || {}, list = (IT.list || []).filter(function (x) { return x && x.id; }), combos = IT.combos || [];
    var itNm = function (id) { var x = list.filter(function (y) { return String(y.id) === String(id); })[0]; return x ? '「' + (x.name || x.id) + '」' : '「' + id + '」（已經刪掉的道具）'; };
    var hasIt = function (id) { return list.some(function (y) { return String(y.id) === String(id); }); };
    var cas = d.customApps || [], icons = (d.home || {}).icons || [];
    var pz = {}; SET().puzzlesOf(game).forEach(function (x) { pz[x[0]] = x[1]; });
    // 整個遊戲裡：給道具、用道具、讓 App 出現、開始倒數、謎題
    var give = {}, takeOrNeed = {}, shown = {}, timerFx = false, puzzles = [];
    scan(game, function (k, v, o) {
      if (k === 'give') [].concat(v || []).forEach(function (id) { give[id] = 1; });
      if (k === 'take' || k === 'item' || k === 'noItem') [].concat(v || []).forEach(function (id) { if (typeof id === 'string') takeOrNeed[id] = 1; });
      if (k === 'showApp') [].concat(v || []).forEach(function (id) { shown[id] = 1; });
      if (k === 'timer' && v != null && v !== 'stop' && typeof o === 'object' && !o.seconds) timerFx = true;
      if (k === 'puzzle' && v && typeof v === 'object' && v.id) puzzles.push({ p: v, at: arguments[3] });
    });
    combos.forEach(function (c) { if (c) { takeOrNeed[c.a] = 1; takeOrNeed[c.b] = 1; } });
    // 條件、規則用到的「玩家做了什麼」記號
    var used = Object.keys((T && T.use) || {});
    (d.rules || []).forEach(function (r) { if (r && r.when && r.when.flag) used.push(String(r.when.flag)); });
    used.forEach(function (f) { var m = /^(item|itemview)_(.+)$/.exec(f); if (m) takeOrNeed[m[2]] = 1; });
    var WF = SET().WHEN_FLAGS || [], wantApp = {};
    used.forEach(function (f) { WF.forEach(function (wf) { if (f.indexOf(wf[0]) === 0) wantApp[wf[2][0]] = 1; }); var m = /^app_(.+)$/.exec(f); if (m) wantApp[m[1]] = 1; });
    (d.rules || []).forEach(function (r) { if (r && r.when && r.when.app) wantApp[r.when.app] = 1; });
    // 道具拿不拿得到：被 give 的，或兩個拿得到的組合出來的
    var got = {}; Object.keys(give).forEach(function (id) { got[id] = 1; });
    for (var n = 0, ch = true; ch && n < 20; n++) { ch = false; combos.forEach(function (c) { if (c && c.make && got[c.a] && got[c.b] && !got[c.make]) { got[c.make] = 1; ch = true; } }); }
    list.forEach(function (x) {
      if (!got[x.id]) bad('道具' + itNm(x.id) + '：沒有任何地方會給玩家（劇情、規則、謎題的效果加「拿到道具」，或用組合做出來）', 'items');
      else if (!takeOrNeed[x.id]) bad('道具' + itNm(x.id) + '：拿到之後沒有用途（沒有謎題、組合、條件用到它）——只是收藏的話可以不用管', 'items');
    });
    Object.keys(give).forEach(function (id) { if (!hasIt(id)) bad('效果要給玩家道具' + itNm(id) + '，但道具 App 裡沒有這個道具', 'items'); });
    combos.forEach(function (c, i) {
      if (!c) return; var w = '道具組合 ' + (i + 1);
      [c.a, c.b, c.make].forEach(function (id) { if (id && !hasIt(id)) bad(w + '：用到' + itNm(id), 'items'); });
      if (!c.a || !c.b || !c.make) bad(w + '：還沒選好兩個道具和組合出來的東西', 'items');
      else if (hasIt(c.a) && hasIt(c.b) && (!got[c.a] || !got[c.b])) bad(w + '（' + itNm(c.a) + ' ＋ ' + itNm(c.b) + '）：其中一個道具拿不到，永遠組合不出來', 'items');
    });
    // 謎題：沒寫答案、要的道具拿不到
    puzzles.forEach(function (pp) {
      var p = pp.p, at = pp.at === 'story' ? 'story' : pp.at;
      var t = p.type || 'code', nm = '謎題' + (pz[p.id] ? '「' + pz[p.id] + '」' : '');
      var ok = t === 'spot' ? !!p.image && (p.spots || []).length > 0 : t === 'order' ? (p.items || []).length >= 2 : t === 'pattern' ? [].concat(p.answer || []).length >= 2 : t === 'item' ? !!p.item : p.answer != null && String([].concat(p.answer).join('')).trim() !== '';
      if (!ok) bad(nm + '：還沒寫答案，玩家解不開', at);
      else if (t === 'item' && !hasIt(p.item)) bad(nm + '：要用的道具已經不在道具 App 裡，解不開', at);
      else if (t === 'item' && !got[p.item]) bad(nm + '：要用的道具' + itNm(p.item) + '玩家拿不到，解不開', at);
    });
    // App 一直藏著
    icons.forEach(function (a) {
      if (!a || !a.hidden || shown[a.id] || a['if'] || a.from) return;
      if (a.id === 'items' ? !list.length || Object.keys(give).length : !wantApp[a.id] && !/^ca\d+$/.test(a.id)) return;   // 沒用到的 App 本來就可以藏著；道具 App 拿到第一個道具就會出現
      bad('App「' + (a.label || a.id) + '」藏起來了，也沒有任何規則讓它出現 → 玩家看不到', a.id);
    });
    // 自訂 App
    cas.forEach(function (c) {
      if (!c) return; var nm = '自訂 App「' + (c.name || c.id) + '」';
      if (!(c.list || []).length) bad(nm + '：裡面還沒有任何內容', c.id);
      if (!icons.some(function (a) { return a && a.id === c.id; })) bad(nm + '：主畫面上沒有它的圖示，玩家打不開', c.id);
    });
    // 倒數
    var cd = d.countdown;
    if (cd && +cd.seconds > 0) {
      if (!cd.auto && !timerFx) bad('全域倒數：沒有設「開場後自動開始」，也沒有效果會開始倒數 → 不會倒數');
      if (cd.ending && !(d.endings || {})[cd.ending]) bad('全域倒數：時間到要播的結局已經不在了');
    } else if (timerFx) bad('有效果要開始倒數，但「全域倒數」還沒設秒數（設定 → 遊戲流程 → 全域倒數）');
    // 條件、規則用到的「玩家做了什麼」：指到的東西還在嗎
    var miss0 = {};
    (d.rules || []).forEach(function (r, i) {
      if (!r || r.off) return; var rn = '規則「' + (r.name || '規則 ' + (i + 1)) + '」';
      if (r.when && r.when.app && !icons.some(function (a) { return a && a.id === r.when.app; })) bad(rn + '：要打開的 App 已經不在主畫面了', 'rule:' + i);
      if (!r.when || !Object.keys(r.when).length) bad(rn + '：還沒設定「當」（什麼時候）', 'rule:' + i);
      if (!r['do'] || !Object.keys(r['do']).length) bad(rn + '：還沒設定「就」（要做什麼）', 'rule:' + i);
      var rf = r.when && r.when.flag; if (rf && !miss0[rf]) miss0[rf] = 'rule:' + i;
    });
    var miss = {};
    used.forEach(function (f) {
      var m, gone = null;
      if ((m = /^puzzle_(.+?)(_fail)?$/.exec(f))) { if (!pz[m[1]]) gone = '一個已經不存在的謎題'; }
      else if ((m = /^(item|itemview)_(.+)$/.exec(f))) { if (!hasIt(m[2])) gone = '已經不存在的道具' + itNm(m[2]); else if (m[1] === 'item' && !got[m[2]]) gone = '道具' + itNm(m[2]) + '（玩家拿不到）'; }
      else if ((m = /^combo_(.+)$/.exec(f))) { if (!combos.some(function (c) { return c && String(c.make) === m[1]; })) gone = '一個不存在的道具組合'; }
      else if ((m = /^view_(ca\d+)_(.+)$/.exec(f))) { var c = cas.filter(function (x) { return x && x.id === m[1]; })[0]; if (!c) gone = '已經刪掉的自訂 App'; else if (!(c.list || []).some(function (e) { return e && String(e.id) === m[2]; })) gone = '自訂 App「' + (c.name || c.id) + '」裡已經刪掉的內容'; }
      else if (f === 'timer_up') { if (!(cd && +cd.seconds > 0)) gone = '「倒數時間到」，但全域倒數沒有設定'; }
      else if ((m = /^app_(.+)$/.exec(f))) { if (!icons.some(function (a) { return a && a.id === m[1]; })) gone = '已經不在主畫面的 App'; }
      else WF.forEach(function (wf) { if (gone == null && f.indexOf(wf[0]) === 0 && !(wf[0] === 'sms_' && /^smsc_/.test(f))) { var id = f.slice(wf[0].length); if (!SET().flagItems(game, wf).some(function (x) { return String(x[0]) === id; })) gone = wf[1] + '，但那個東西已經不在了'; } });
      if (gone && !miss[gone]) { miss[gone] = 1; bad('條件或規則用到' + gone + ' → 永遠不會成立', miss0[f] || null); }
    });
    // 內容上的覺醒線索：指到的線索還在嗎
    var clues = {}; (SS().kk.allClues(game) || []).forEach(function (k) { clues[k] = 1; });
    if (Object.keys(clues).length) scan(game, function (k, v, o, area) { if (k === 'clue' && typeof v === 'string' && v && (o.title || o.name) && !clues[v]) { if (!miss['clue' + v]) { miss['clue' + v] = 1; bad('「' + (o.title || o.name || '一筆內容') + '」打開時要找到的覺醒線索已經不存在', area); } } });
    return out;
  }
  // 全部問題：[{ t: 說明, at: 在哪（App id、rule:i、story、null） }]；劇情、設定還沒讀好 = null
  function allProbs(game) {
    var st = SS() && SS().state(game); if (!st || st.state !== 'ready') return null;
    var T = SS().kk.triggers(game); if (!T) return null;
    var out = [];
    T.never.forEach(function (x) { out.push({ t: '「' + x.name + '」沒有任何地方會記下來 → 用到它的條件永遠不成立（' + x.at.slice(0, 3).join('、') + (x.at.length > 3 ? '…' : '') + '）', at: null }); });
    T.awake.forEach(function (a) { if (a.have < a.need) out.push({ t: a.name + '：覺醒要 ' + a.need + ' 個線索，目前只有 ' + a.have + ' 個 → 不會覺醒', at: null }); });
    T.vars.forEach(function (v) { if (!v.set.length && v.use.length) out.push({ t: '自訂數值「' + v.name + '」沒有任何效果會加減它，條件只會看到一開始的數字', at: null }); });
    try { out = out.concat(appProbs(game, T)); } catch (err) { console.warn('appProbs', err); }
    try { out = out.concat(endProbs(game)); } catch (err) { console.warn('endProbs', err); }
    return out;
  }
  // 結局：沒有任何地方會進入（劇情的「進入結局」、破關條件、全域倒數、規則）；結局劇情不見了
  function endProbs(game) {
    var d = SS().dataSite(game) || {}, E = d.endings || {}, used = {}, st = SS().state(game), out = [];
    scan(game, function (k, v) { if (k === 'ending' && typeof v === 'string') used[v] = 1; });
    Object.keys(E).forEach(function (id) {
      var e = E[id] || {}, nm = e.title || e.name || id;
      if (!used[id]) out.push({ t: '結局「' + nm + '」沒有任何地方會進入（劇情的「進入結局」、破關條件、全域倒數都沒用到）→ 玩家看不到', at: null });
      if (e.scene && st.scenes && !st.scenes[e.scene]) out.push({ t: '結局「' + nm + '」要播的劇情不見了', at: null });
    });
    return out;
  }
  /* ---- 檔案：遊戲總大小、太大的檔案、用到但不存在的圖片／影片／音樂／字型 ---- */
  var MEDIA = /^(?!https?:|data:|blob:|\/\/)[^\s"'<>]*\/[^\s"'<>]+\.(jpe?g|png|webp|gif|avif|svg|mp4|webm|mov|m4v|mp3|m4a|ogg|wav|ttf|otf|woff2?)$/i;
  var CAT = [['圖片', /\.(jpe?g|png|webp|gif|avif|svg)$/i], ['影片', /\.(mp4|webm|mov|m4v)$/i], ['音樂', /\.(mp3|m4a|ogg|wav)$/i], ['字型', /\.(ttf|otf|woff2?)$/i], ['程式・文字', /\.(js|css|html|json|md|txt)$/i]];
  var BIG = { '圖片': 1.5e6, '影片': 30e6, '音樂': 10e6, '字型': 2e6 };
  var FC = {};
  function mb(n) { return n >= 1e9 ? (n / 1e9).toFixed(2) + ' GB' : n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB'; }
  function catOf(p) { for (var i = 0; i < CAT.length; i++) if (CAT[i][1].test(p)) return CAT[i][0]; return '其他'; }
  function filesCheck(game) {
    var c = FC[game]; if (c && Date.now() - c.at < 60000) return c.p;
    var G = A.GAMES[game], g = S.g[game];
    var p = A.gh('/repos/' + G.repo + '/git/trees/' + encodeURIComponent(g.branch) + '?recursive=1').then(function (t) {
      var have = {}, tot = 0, by = {}, files = [];
      (t.tree || []).forEach(function (x) { if (x.type !== 'blob') return; have[x.path] = x.size || 0; if (/^(\.|node_modules\/|tools\/|tests?\/)/.test(x.path)) return; tot += x.size || 0; var k = catOf(x.path); by[k] = (by[k] || 0) + (x.size || 0); files.push(x); });
      files.sort(function (a, b) { return (b.size || 0) - (a.size || 0); });
      var big = files.filter(function (x) { var k = catOf(x.path); return BIG[k] && x.size > BIG[k]; });
      // 用到的檔案（設定、劇情、手機內容）
      var miss = {}, add = function (path, w) { if (have[path] != null || (S.blobs && S.blobs[path])) return; (miss[path] = miss[path] || []).push(w); };
      scan(game, function (k, v, o, area) { if (typeof v === 'string' && MEDIA.test(v) && area !== 'story') add(v, { area: area }); });
      var st = SS().state(game);
      Object.keys(st.scenes || {}).forEach(function (sk) {
        var steps = ((st.files[st.scenes[sk]] || {}).parts || {}).scenes; steps = steps && steps[sk] || [];
        steps.forEach(function (s0, i) { (function walk(o) { if (typeof o === 'string') { if (MEDIA.test(o)) add(o, { scene: sk, i: i }); return; } if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { walk(o[k]); }); })(s0); });
      });
      (A.working ? A.working(game, true) : []).forEach(function (it) { (A.allImages ? A.allImages(it) : []).forEach(function (pp) { add(pp, { item: it.id }); }); });
      return { tot: tot, by: by, top: files.slice(0, 8), big: big, miss: miss, n: files.length, have: have };
    });
    FC[game] = { at: Date.now(), p: p };
    p.catch(function () { delete FC[game]; });
    return p;
  }
  function filesHTML(game, r) {
    var cats = Object.keys(r.by).sort(function (a, b) { return r.by[b] - r.by[a]; });
    var h = '<div class="tg-size"><b>' + mb(r.tot) + '</b><small>整個遊戲（' + r.n + ' 個檔案）</small></div><div class="tg-bar">' + cats.map(function (k, i) { return '<i class="c' + i + '" style="width:' + Math.max(1, r.by[k] / r.tot * 100) + '%"></i>'; }).join('') + '</div>' +
      '<div class="tg-legend">' + cats.map(function (k, i) { return '<span><i class="c' + i + '"></i>' + esc(k) + ' ' + mb(r.by[k]) + '</span>'; }).join('') + '</div>';
    var mk = Object.keys(r.miss);
    h += '<div class="tg-sub">' + (mk.length ? '<b class="tg-bad">用到但找不到的檔案（' + mk.length + '）</b>' : '<span class="tg-ok">用到的圖片、影片、音樂、字型都在 ✓</span>') + '</div>' + mk.slice(0, 40).map(function (pp) {
      var w = r.miss[pp][0], btn = '', txt = '';
      if (w.scene) { txt = '劇情' + String(SS().kk.sceneTitle(game, w.scene)).replace(/^(?!「)(.*)$/, '「$1」') + '第 ' + (w.i + 1) + ' 句'; btn = '<button type="button" class="nt-ref" data-tgopen="' + esc(w.scene) + '" data-i="' + w.i + '">打開</button>'; }
      else if (w.item) { txt = '手機內容：' + (A.itemLabel ? A.itemLabel(game, A.getItem(game, w.item) || {}) : ''); btn = '<button type="button" class="nt-ref" data-tgitem="' + esc(w.item) + '">打開</button>'; }
      else txt = AREA[w.area] || w.area || '設定';
      return '<div class="tg-row"><span>' + esc(A.fileLabel ? A.fileLabel(game, pp) : pp) + '</span><small>' + esc(txt) + (r.miss[pp].length > 1 ? '（還有 ' + (r.miss[pp].length - 1) + ' 個地方）' : '') + '</small>' + btn + '</div>';
    }).join('');
    h += '<div class="tg-sub">' + (r.big.length ? '<b class="tg-bad">太大的檔案（' + r.big.length + '）</b><small>手機網路載入會很慢：圖片 1.5 MB、影片 30 MB、音樂 10 MB、字型 2 MB 以上</small>' : '<b>最大的檔案</b>') + '</div>' +
      (r.big.length ? r.big : r.top).slice(0, 12).map(function (x) { return '<div class="tg-row"><span>' + esc(A.fileLabel ? A.fileLabel(game, x.path) : x.path) + '</span><small>' + mb(x.size) + (catOf(x.path) === '字型' && x.size > BIG['字型'] ? (/\.woff2$/i.test(x.path) ? '・可以只放遊戲用到的字（請 Claude 做字型子集）' : '・換成 .woff2 會小很多') : '') + '</small></div>'; }).join('');
    return h;
  }
  function paintFiles(game) {
    var box = document.getElementById('tg-files'); if (!box || !S.token) { if (box) box.querySelector('.tg-fin').innerHTML = '<p class="nt-help">要先登入 GitHub 才看得到</p>'; return; }
    filesCheck(game).then(function (r) { var b = document.getElementById('tg-files'); if (b && S.game === game) b.querySelector('.tg-fin').innerHTML = filesHTML(game, r); },
      function (e) { var b = document.getElementById('tg-files'); if (b) b.querySelector('.tg-fin').innerHTML = '<p class="nt-help">讀不到檔案清單：' + esc(A.errText(e)) + '</p>'; });
  }
  function html(game) {
    var st = SS() && SS().state(game);
    if (!st || st.state !== 'ready') return '<p class="nt-help">讀取遊戲內容中…</p>';
    var T = SS().kk.triggers(game); if (!T) return '<p class="nt-help">讀取中…</p>';
    var probs = (allProbs(game) || []).map(function (o) { return o.t; });
    var h = '<div class="tg">';
    h += '<div class="nt-box"><div class="nt-st-h">要注意的地方<small class="gs-sub">' + (probs.length ? probs.length + ' 個' : '') + '</small></div>' + (probs.length ? '<ul class="gs-probs">' + probs.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '<p class="nt-help">沒有發現問題 ✓</p>') + '</div>';
    h += '<div class="nt-box" id="tg-files"><div class="nt-st-h">檔案・大小<small class="gs-sub">遊戲總大小、找不到的檔案、太大的檔案</small></div><div class="tg-fin"><p class="nt-help">讀取中…</p></div></div>';
    setTimeout(function () { paintFiles(game); }, 0);
    // 覺醒線索
    h += '<div class="nt-box"><div class="nt-st-h">覺醒線索<small class="gs-sub">找到線索 → 覺醒值 +1 → 到了就覺醒</small></div>' + T.awake.map(function (a) {
      return '<div class="tg-row"><b>' + esc(a.name) + '</b><span class="' + (a.have < a.need ? 'tg-bad' : 'tg-ok') + '">' + a.have + ' / ' + a.need + ' 個</span><small>' + (a.byChoice ? a.byChoice + ' 個可以靠選項找到' : '') + '</small></div>';
    }).join('') + '</div>';
    // 玩家的選擇
    var ch = T.choices.filter(function (x) { return x.name !== '其他記號'; });
    h += '<details class="nt-card gs-card" open><summary><b>玩家的選擇會影響什麼</b><small>' + ch.length + ' 個記住的選擇・' + ch.filter(function (x) { return !x.to.length; }).length + ' 個還沒用到</small></summary>' +
      (ch.length ? ch.map(function (x) {
        return '<div class="tg-item"><div class="tg-from">' + esc(x.name) + '</div>' + (x.to.length ? '<div class="tg-arrow">→ 用在</div>' + where(x.to) : '<div class="tg-none">還沒有地方用到（之後的條件 → 劇情進度 → 玩家做過的選擇）</div>') + '</div>';
      }).join('') : '<p class="nt-help">還沒有</p>') + '</details>';
    // 自訂數值
    if (T.vars.length) h += '<details class="nt-card gs-card"><summary><b>自訂數值</b><small>在哪裡加減、在哪裡判斷</small></summary>' + T.vars.map(function (v) {
      return '<div class="tg-item"><div class="tg-from">「' + esc(v.name) + '」</div><div class="tg-arrow">加減：' + (v.set.length ? '' : '沒有') + '</div>' + where(v.set) + '<div class="tg-arrow">判斷：' + (v.use.length ? '' : '沒有') + '</div>' + where(v.use) + '</div>';
    }).join('') + '</details>';
    if (T.conds.length) h += '<details class="nt-card gs-card"><summary><b>命名條件</b><small>用在哪裡</small></summary>' + T.conds.map(function (c) {
      return '<div class="tg-item"><div class="tg-from">「' + esc(c.name) + '」</div>' + (c.use.length ? '<div class="tg-arrow">→ 用在</div>' + where(c.use) : '<div class="tg-none">還沒有地方用到</div>') + '</div>';
    }).join('') + '</details>';
    h += '<details class="nt-card gs-card" data-tg="unused"><summary><b>不會播的劇情</b><small>沒有排到、沒有其他地方用到；日程劇情的次數不對</small></summary><div class="tg-unused"><p class="nt-help">打開時才找（劇情多會花幾秒）</p></div></details>';
    return h + '</div>';
  }
  document.addEventListener('toggle', function (e) {
    var d = e.target; if (!d.matches || !d.matches('[data-tg="unused"]') || !d.open || d.dataset.done) return;
    d.dataset.done = 1;
    var box = d.querySelector('.tg-unused'), game = S.game;
    setTimeout(function () {
      var L = SS().kk.unusedScenes(game);
      box.innerHTML = L.length ? L.map(function (x) { return '<div class="tg-row"><span>' + esc(String(x.title).replace(/^「|」$/g, '')) + '</span><small>' + esc(x.cat || '') + '</small><button type="button" class="nt-ref" data-tgopen="' + esc(x.k) + '">打開</button></div>'; }).join('') : '<p class="nt-help">每段劇情都會播 ✓</p>';
    }, 30);
  }, true);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tgopen]'); if (b && SS().openSceneAt) SS().openSceneAt(S.game, b.dataset.tgopen, +(b.dataset.i || 0));
    var it = e.target.closest('[data-tgitem]'); if (it) A.openEditor(it.dataset.tgitem, S.game);
  });
  /* ---- 問題標在原地：主畫面 App 圖示的紅點、App 上方的「⚠ 幾個問題」、規則旁的紅點、右上角 ⚠ ---- */
  var PC = { game: null, at: 0, list: null };
  function probsNow(game) {
    if (PC.game !== game || Date.now() - PC.at > 1000) { var L = null; try { L = allProbs(game); } catch (e) {} if (!L) return PC.game === game ? PC.list || [] : []; PC = { game: game, at: Date.now(), list: L }; }
    return PC.list || [];
  }
  function probsAt(game, at) { return probsNow(game).filter(function (o) { return o.at === at; }); }
  function placeName(game, at) {
    if (!at) return '整個遊戲';
    if (at === 'story') return '劇情';
    var m = /^rule:(\d+)$/.exec(at); if (m) { var r = ((SS().dataSite(game) || {}).rules || [])[+m[1]] || {}; return '規則「' + (r.name || '規則 ' + (+m[1] + 1)) + '」'; }
    var a = (((SS().dataSite(game) || {}).home || {}).icons || []).filter(function (x) { return x && x.id === at; })[0];
    return a ? 'App「' + (a.label || a.id) + '」' : (AREA[at] || at);
  }
  function goPlace(game, at) {
    if (!at) { window.SORT_NOTES.open('graph'); return; }
    if (at === 'story') { var b = document.querySelector('[data-mode=story]'); if (b && !b.hidden) b.click(); return; }
    if (/^rule:/.test(at) || at === 'rules') { window.SORT_NOTES.open('set:rules'); return; }
    if (window.SORT_SIM && window.SORT_SIM.openApp) window.SORT_SIM.openApp(at);
  }
  function showProbs(game, only) {
    var L = only !== undefined ? probsAt(game, only) : probsNow(game), opts = [], seen = {};
    L.forEach(function (o) {
      var k = String(o.at);
      if (!seen[k]) { seen[k] = 1; opts.push({ head: placeName(game, o.at) }); }
      opts.push({ label: o.t, value: k + '\u0000' + opts.length, hint: only !== undefined ? '' : o.at ? '點了到那裡' : '點了打開檢查頁' });
    });
    opts.push({ label: '打開「檢查」頁看全部', value: 'graph' });
    return A.menu(L.length ? L.length + ' 個要注意的地方' : '沒有發現問題 ✓', opts).then(function (v) {
      if (v == null) return;
      if (v === 'graph') { window.SORT_NOTES.open('graph'); return; }
      var at = v.split('\u0000')[0]; if (only !== undefined) return; goPlace(game, at === 'null' ? null : at);
    });
  }
  function paintBadge() {
    var b = document.getElementById('btn-probs'); if (!b) return;
    var n = S.game ? probsNow(S.game).length : 0;
    b.hidden = !n; b.querySelector('i').textContent = n; b.title = n + ' 個要注意的地方（點了看）';
  }
  var bt = null;
  A.onChange(function () { clearTimeout(bt); bt = setTimeout(paintBadge, 400); });
  setInterval(function () { if (document.visibilityState === 'visible') paintBadge(); }, 5000);
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#btn-probs')) showProbs(S.game); });
  window.SORT_GRAPH = { probsAt: probsAt, probs: probsNow, showProbs: showProbs,  html: html, filesCheck: filesCheck, mb: mb, appProbs: appProbs, allProbs: allProbs, refsTo: refsTo, confirmDel: confirmDel };
})();
