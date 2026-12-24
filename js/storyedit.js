/* =========================================================
 * 劇情編輯器：劇情（scenes）
 *   劇情繼續存在遊戲的劇情檔（js/story/*.js）：SORT 只重寫改過的那一段（一句一行，句子上面的註解留著），其他地方不動
 *   每次改完：重新讀一次改過的檔案，確認「那段劇情 = 編輯器裡的樣子、其他內容完全沒變」才存成草稿
 *   草稿和其他修改一起按「送出」（同一個 commit）
 * ========================================================= */
(function () {
  'use strict';
  var A = window.SORT, S = A.S, esc = A.esc;
  var wrap = document.getElementById('story-wrap');
  var ST = {};          // 每個遊戲：{ state, error, files: { path: { orig, text, parts, error } }, order, scenes: { key: path } }
  var cur = { game: null, key: null, steps: null, sel: 0, q: '', open: {}, status: '' };

  /* ---------------- JS 原始碼工具 ---------------- */
  // 從 i（'[' 或 '{'）找到對應的結尾；跳過字串、樣板字串、註解；onTop(kind, a, b) = 第一層的東西
  function scan(s, i, onTop) {
    var depth = 0;
    for (; i < s.length; i++) {
      var c = s[i], n = s[i + 1], j;
      if (c === '/' && n === '/') { j = s.indexOf('\n', i); if (j < 0) j = s.length; if (onTop && depth === 1) onTop('comment', i, j); i = j - 1; continue; }
      if (c === '/' && n === '*') { j = s.indexOf('*/', i + 2); if (onTop && depth === 1) onTop('comment', i, j + 2); i = j + 1; continue; }
      if (c === '"' || c === "'" || c === '`') {
        for (j = i + 1; j < s.length; j++) { if (s[j] === '\\') { j++; continue; } if (s[j] === c) break; }
        if (onTop && depth === 1) onTop('token', i, j + 1);
        i = j; continue;
      }
      if (c === '[' || c === '{' || c === '(') { if (onTop && depth === 1) onTop('open', i, i + 1); depth++; continue; }
      if (c === ']' || c === '}' || c === ')') { depth--; if (depth === 0) return i; if (onTop && depth === 1) onTop('close', i, i + 1); continue; }
      if (onTop && depth === 1) { if (c === ',') onTop('comma', i, i + 1); else if (!/\s/.test(c)) onTop('token', i, i + 1); }
    }
    throw new Error('括號沒有對上');
  }
  // 陣列 [ … ] 每一筆的註解：{ before: [前面幾行的], after: [同一行後面的] }
  function elementComments(s, open) {
    var els = [], cur2 = { c: [], a: [], has: false }, lastEnd = -1;
    function lineOf(p) { return s.slice(0, p).split('\n').length; }
    scan(s, open, function (kind, a, b) {
      if (kind === 'comment') {
        var t = s.slice(a, b).replace(/^\/\/\s?|^\/\*\s?|\s?\*\/$/g, '').trim();
        if (els.length && !cur2.has && lineOf(a) === els[els.length - 1].endLine) els[els.length - 1].a.push(t);
        else if (cur2.has && lineOf(a) === lineOf(lastEnd)) cur2.a.push(t);
        else cur2.c.push(t);
      } else if (kind === 'comma') {
        if (cur2.has) { cur2.endLine = lineOf(lastEnd); els.push(cur2); cur2 = { c: [], a: [], has: false }; }
      } else { cur2.has = true; lastEnd = b; }
    });
    if (cur2.has) { cur2.endLine = lineOf(lastEnd); els.push(cur2); }
    return els.map(function (e) { return { before: e.c, after: e.a }; });
  }
  // 第一層深度：從 from 掃到 to，回傳 to 所在的括號深度
  function depthAt(s, from, to) {
    var d = 0;
    for (var i = from; i < to; i++) {
      var c = s[i], n = s[i + 1], j;
      // to 落在註解、字串裡面 = -1（不是真的欄位，例如註解寫的「text: { … }」）
      if (c === '/' && n === '/') { j = s.indexOf('\n', i); j = j < 0 ? s.length : j; if (to < j) return -1; i = j - 1; continue; }
      if (c === '/' && n === '*') { j = s.indexOf('*/', i + 2); if (j < 0 || to < j + 2) return -1; i = j + 1; continue; }
      if (c === '"' || c === "'" || c === '`') { for (j = i + 1; j < s.length; j++) { if (s[j] === '\\') { j++; continue; } if (s[j] === c) break; } if (to <= j) return -1; i = j; continue; }
      if (c === '[' || c === '{' || c === '(') d++;
      else if (c === ']' || c === '}' || c === ')') d--;
    }
    return d;
  }
  // RIIIZE_ADD({ … scenes: { … } … }) 裡的 scenes 物件
  function scenesBlock(s) {
    var re = /(["']?)\bscenes\1\s*:\s*\{/g, m;   // scenes: { 或 "scenes": {（JSON 寫法的劇情檔）
    while ((m = re.exec(s))) {
      var open = m.index + m[0].length - 1;
      if (depthAt(s, 0, m.index) === 2) return { open: open, close: scan(s, open) };   // RIIIZE_ADD( { scenes: {
    }
    return null;
  }
  function reEsc(k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // scenes 裡某一段劇情的陣列位置
  function sceneArray(s, key) {
    var b = scenesBlock(s);
    if (!b) return null;
    var re = new RegExp('(^|[\\s,{])(["\']?)' + reEsc(key) + '\\2\\s*:\\s*\\[', 'g'), m;
    re.lastIndex = b.open + 1;
    while ((m = re.exec(s)) && m.index < b.close) {
      var keyAt = m.index + m[1].length, open = m.index + m[0].length - 1;
      if (depthAt(s, b.open, keyAt) === 1) {
        var ls = s.lastIndexOf('\n', keyAt) + 1;
        return { block: b, keyAt: keyAt, lineStart: ls, indent: s.slice(ls, keyAt).replace(/\S.*$/, ''), open: open, close: scan(s, open) };
      }
    }
    return null;
  }

  /* ---------------- 寫成和現在一樣的寫法 ---------------- */
  var IDENT = /^[A-Za-z_$][\w$]*$/;
  function lit(v) {
    if (v === null) return 'null';
    if (typeof v === 'string') return JSON.stringify(v);
    if (typeof v !== 'object') return String(v);
    if (Array.isArray(v)) return !v.length ? '[]' : v.some(function (x) { return x && typeof x === 'object'; }) ? '[ ' + v.map(lit).join(', ') + ' ]' : '[' + v.map(lit).join(', ') + ']';
    var ks = Object.keys(v).filter(function (k) { return v[k] !== undefined && k.charAt(0) !== '_'; });
    return ks.length ? '{ ' + ks.map(function (k) { return (IDENT.test(k) ? k : JSON.stringify(k)) + ': ' + lit(v[k]); }).join(', ') + ' }' : '{}';
  }
  // 一個步驟：短的寫一行；選項一個一行；很長的（電話劇本、回覆）拆成好幾行
  function keyOf(k) { return IDENT.test(k) ? k : JSON.stringify(k); }
  function pretty(v, ind, force) {
    var one = lit(v);
    if (!force && (one.length + ind.length <= 140 || !v || typeof v !== 'object')) return one;
    if (Array.isArray(v)) {
      if (!v.length) return '[]';
      return '[\n' + v.map(function (x) { return ind + '  ' + pretty(x, ind + '  '); }).join(',\n') + '\n' + ind + ']';
    }
    var ks = Object.keys(v).filter(function (k) { return v[k] !== undefined && k.charAt(0) !== '_'; });
    // 全部都是物件的（例如電話的 nodes）：一個一行
    if (ks.length > 1 && ks.every(function (k) { return v[k] && typeof v[k] === 'object' && !Array.isArray(v[k]); }))
      return '{\n' + ks.map(function (k) { return ind + '  ' + keyOf(k) + ': ' + pretty(v[k], ind + '  '); }).join(',\n') + '\n' + ind + '}';
    return '{ ' + ks.map(function (k) {
      var big = (k === 'choices' && Array.isArray(v[k]) && v[k].length > 1) || lit(v[k]).length + ind.length > 110;
      return keyOf(k) + ': ' + (big && v[k] && typeof v[k] === 'object' ? pretty(v[k], ind, k === 'choices') : lit(v[k]));
    }).join(', ') + ' }';
  }
  function stepText(st, ind) { return pretty(st, ind, !!(st.choices && st.choices.length > 1)); }
  function stepsText(steps, indent) {
    var ind = indent + '  ';
    return '[\n' + steps.map(function (st, i) {
      var cm = (st._c || []).map(function (c) { return ind + '// ' + c.replace(/\n/g, ' ') + '\n'; }).join('');
      var after = (st._ct || []).length ? '   // ' + st._ct.join(' / ').replace(/\n/g, ' ') : '';
      return cm + ind + stepText(st, ind) + (i < steps.length - 1 ? ',' : '') + after;
    }).join('\n') + '\n' + indent + ']';
  }
  function replaceScene(text, key, steps) {
    var a = sceneArray(text, key);
    if (!a) throw new Error('在檔案裡找不到劇情「' + key + '」');
    return text.slice(0, a.open) + stepsText(steps, a.indent) + text.slice(a.close + 1);
  }
  function addScene(text, key, steps, title) {
    var b = scenesBlock(text);
    if (!b) throw new Error('這個檔案沒有 scenes');
    var before = text.slice(0, b.close).replace(/\s+$/, ''), ls = text.lastIndexOf('\n', b.close) + 1;
    var closeIndent = text.slice(ls, b.close).replace(/\S.*$/, ''), indent = closeIndent + '  ';
    var sep = /[{,]$/.test(before) ? '' : ',';
    return before + sep + '\n\n' + indent + (title ? '// 劇情名稱：' + String(title).replace(/\s+/g, ' ') : '// SORT 新增的劇情') + '\n' + indent + key + ': ' + stepsText(steps, indent) + '\n' + closeIndent + text.slice(b.close);
  }
  function removeScene(text, key) {
    var a = sceneArray(text, key);
    if (!a) throw new Error('找不到劇情「' + key + '」');
    var end = a.close + 1, rest = text.slice(end), m = /^\s*,?[ \t]*(\/\/[^\n]*)?\n?/.exec(rest);
    end += m ? m[0].length : 0;
    var start = a.lineStart;
    // 上一筆後面沒有逗號的話（這段是最後一段）：把上一筆後面的逗號也拿掉
    var out = text.slice(0, start) + text.slice(end);
    if (!/^\s*,/.test(rest)) { var bt = out.slice(0, start).replace(/,(\s*(\/\/[^\n]*)?\s*)$/, '$1'); out = bt + out.slice(start); }
    return out;
  }

  /* ---------------- 在隔離的 iframe 裡讀劇情檔（RIIIZE_ADD 換成記下來） ---------------- */
  function parseAll(game, dataText, files) {
    var G = A.GAMES[game], addFn = (G.story || {}).addFn || 'RIIIZE_ADD';
    return new Promise(function (resolve) {
      var f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-scripts'); f.style.display = 'none';
      var done = false;
      function finish(v) { if (done) return; done = true; window.removeEventListener('message', onMsg); f.remove(); resolve(v); }
      function onMsg(e) {
        if (e.source !== f.contentWindow || !e.data) return;
        if (e.data.ready) f.contentWindow.postMessage({ dataText: dataText, files: files, addFn: addFn }, '*');
        if (e.data.sortParsed) finish(e.data.sortParsed);
      }
      window.addEventListener('message', onMsg);
      f.srcdoc = '<script>' + '(' + function () {
        window.addEventListener('message', function (e) {
          var d = e.data, out = {};
          try { (0, eval)(d.dataText); } catch (err) {}
          d.files.forEach(function (x) {
            if (x.isData) {   // data.js：整個 SITE_DATA（即時訊息在 kakao.live）
              try { window.SITE_DATA = null; (0, eval)(x.text); out[x.path] = { site: JSON.parse(JSON.stringify(window.SITE_DATA)) }; }
              catch (err) { out[x.path] = { error: String(err && err.message || err) }; }
              return;
            }
            var parts = [];
            window[d.addFn] = function (p) { parts.push(p); };
            try { (0, eval)(x.text); out[x.path] = { parts: JSON.parse(JSON.stringify(parts)) }; }
            catch (err) { out[x.path] = { error: String(err && err.message || err) }; }
          });
          parent.postMessage({ sortParsed: out }, '*');
        });
        parent.postMessage({ ready: true }, '*');
      } + ')();' + '<\/script>';
      document.body.appendChild(f);
      setTimeout(function () { finish(null); }, 20000);
    });
  }
  function merged(parts) {
    var o = { scenes: {}, story: [], dayChats: [], specials: [], tweets: [] };
    (parts || []).forEach(function (p) {
      Object.keys(p.scenes || {}).forEach(function (k) { o.scenes[k] = p.scenes[k]; });
      ['story', 'dayChats', 'specials', 'tweets'].forEach(function (k) { if (p[k]) o[k] = o[k].concat(p[k]); });
    });
    return o;
  }
  var canon = function (v) { return Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce(function (o, k) { if (k.charAt(0) !== '_') o[k] = canon(v[k]); return o; }, {}) : v; };
  function same(a, b) { return JSON.stringify(canon(a)) === JSON.stringify(canon(b)); }
  function hashOf(t) { var h = 5381; t = String(t); for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return String(h); }

  /* ---------------- 讀取 ---------------- */
  function draftKey(game) { return 'storyDraft_' + game; }
  function draft(game) { return A.LS.get(draftKey(game), null) || { files: {} }; }
  // 草稿記住「開始改的時候 GitHub 上的檔案」（baseText）：送出前 GitHub 上被別的地方改過 → 一行一行合併，不會蓋掉
  function saveDraft(game, d) {
    var old = A.LS.get(draftKey(game), null), st = ST[game];
    Object.keys(d.files).forEach(function (p) {
      var f = d.files[p]; if (f.baseText != null) return;
      var o = old && old.files && old.files[p];
      if (o && o.baseText != null && o.base === f.base) { f.baseText = o.baseText; return; }
      var src = st && (p === 'js/data.js' ? st.data : st.files && st.files[p]);
      if (src && src.orig != null && hashOf(src.orig) === f.base) f.baseText = src.orig;
    });
    if (Object.keys(d.files).length) A.LS.set(draftKey(game), d); else A.LS.del(draftKey(game));
  }
  // 舊版 SORT 存的草稿沒有 baseText：從 GitHub 這個檔案最近的版本裡，找出 hash 和草稿的 base 一樣的那一版當 baseText
  function findBases(game, G, g, paths, remotes) {
    var d = draft(game), need = paths.filter(function (p, i) { var f = d.files[p]; return f && f.baseText == null && f.base !== hashOf(remotes[i]); });
    if (!need.length) return Promise.resolve();
    var repo = '/repos/' + G.repo;
    return Promise.all(need.map(function (p) {
      return A.gh(repo + '/commits?path=' + encodeURIComponent(p) + '&sha=' + encodeURIComponent(g.branch || '') + '&per_page=20').then(function (list) {
        var shas = (list || []).map(function (c) { return c.sha; });
        function next(i) {
          if (i >= shas.length) return null;
          return A.gh(repo + '/contents/' + p + '?ref=' + shas[i], { raw: true, allow404: true }).then(function (t) {
            return t != null && hashOf(t) === d.files[p].base ? t : next(i + 1);
          });
        }
        return next(0);
      }).then(function (t) { if (t != null) d.files[p].baseText = t; }).catch(function () {});
    })).then(function () { saveDraft(game, d); });
  }
  // 讀進來時：草稿是從舊版改的、GitHub 上已經是新版 → 先自動合併（合不起來才標成衝突）
  function rebaseDraft(d, path, remote) {
    var df = d.files[path];
    if (!df) return { text: remote, conflict: false };
    if (df.base === hashOf(remote)) return { text: df.text, conflict: false };
    var m = df.baseText != null ? A.merge3(df.baseText, df.text, remote) : null;
    if (m == null) return { text: df.text, conflict: true };
    if (m === remote) { delete d.files[path]; return { text: remote, conflict: false, changed: true }; }
    df.text = m; df.base = hashOf(remote); df.baseText = remote;
    return { text: m, conflict: false, changed: true };
  }
  function load(game, force) {
    var G = A.GAMES[game];
    if (!G || !G.story) return Promise.resolve();
    var st = ST[game] = ST[game] && !force ? ST[game] : { state: 'idle' };
    if (st.state === 'loading' || st.state === 'ready') return st.p || Promise.resolve();
    st.state = 'loading'; render();
    st.p = A.loadGame(game).then(function () {
      var g = S.g[game], repo = '/repos/' + G.repo + '/contents/', ref = '?ref=' + encodeURIComponent(g.branch || '');
      return A.gh(repo + 'js/data.js' + ref, { raw: true }).then(function (dataText) {
        var m = new RegExp(reEsc(G.story.listVar) + '\\s*=\\s*(\\[[^\\]]*\\])').exec(dataText);
        var names = m ? JSON.parse(m[1]) : [];
        st.order = names.map(function (n) { return G.story.dir + n + '.js'; });
        return Promise.all(st.order.map(function (path) { return A.gh(repo + path + ref, { raw: true }); })).then(function (texts) {
          return findBases(game, G, g, ['js/data.js'].concat(st.order), [dataText].concat(texts)).then(function () { return texts; });
        }).then(function (texts) {
          var d = draft(game);
          st.dataText = dataText;
          var rb = rebaseDraft(d, 'js/data.js', dataText), moved = rb.changed, dd = d.files['js/data.js'];
          st.data = { orig: dataText, text: rb.text, keys: dd ? dd.keys || [] : [], conflict: rb.conflict };
          st.files = {};
          st.order.forEach(function (path, i) {
            var r2 = rebaseDraft(d, path, texts[i]), df = d.files[path]; if (r2.changed) moved = true;
            st.files[path] = { orig: texts[i], text: r2.text, keys: df ? df.keys || [] : [], conflict: r2.conflict };
          });
          if (moved) { saveDraft(game, d); setTimeout(function () { A.toast('GitHub 上的檔案有更新，已經和你的草稿合併', 3500); }, 800); }
          return reparse(game);
        });
      });
    }).then(function () { st.state = 'ready'; if (draft(game).files['js/data.js'] && st.data && st.data.site && A.applyDataSite) A.applyDataSite(game, st.data.site); render(); A.refreshTop(); })
      .catch(function (e) { st.state = 'error'; st.error = A.errText(e); render(); });
    return st.p;
  }
  function reparse(game, only) {
    var st = ST[game], paths = only || st.order;
    var list = paths.map(function (p) { return { path: p, text: st.files[p].text }; });
    if (!only) list.push({ path: 'js/data.js', text: st.data.text, isData: true });
    return parseAll(game, st.dataText, list).then(function (out) {
      if (!out) throw new Error('讀劇情檔逾時');
      if (!only) { st.data.site = (out['js/data.js'] || {}).site || {}; st.data.error = (out['js/data.js'] || {}).error || ''; }
      paths.forEach(function (p) { st.files[p].parts = out[p].parts ? merged(out[p].parts) : null; st.files[p].error = out[p].error || ''; });
      st.scenes = {};
      st.order.forEach(function (p) { var pt = st.files[p].parts; if (pt) Object.keys(pt.scenes).forEach(function (k) { st.scenes[k] = p; }); });
    });
  }

  /* ---------------- 存成草稿（一定先驗證） ---------------- */
  var saveTimer = null, saving = Promise.resolve();
  function queueSave() { clearTimeout(saveTimer); cur.status = 'editing'; paintStatus(); saveTimer = setTimeout(saveNow, 500); }
  function saveNow() {
    clearTimeout(saveTimer);
    var game = cur.game, key = cur.key, steps = A.clone(cur.steps), st = ST[game], path = st.scenes[key];
    if (!path) return;
    saving = saving.then(function () { return writeScene(game, path, key, steps, 'edit'); });
  }
  // 復原：存檔前記下這個檔案原本的樣子
  function fileUndo(game, path, file, label, key) {
    var d0 = draft(game), sn = { text: file.text, parts: file.parts, site: file.site, entry: d0.files[path] ? A.clone(d0.files[path]) : null };
    A.pushUndo({ game: game, key: key, label: label, undo: function () {
      var st = ST[game];
      file.text = sn.text; if ('parts' in file) file.parts = sn.parts; if ('site' in file) file.site = sn.site;
      var d = draft(game); if (sn.entry) d.files[path] = sn.entry; else delete d.files[path]; saveDraft(game, d);
      if (path === 'js/data.js') { if (sn.entry && sn.site && A.applyDataSite) A.applyDataSite(game, sn.site); else if (A.resetDataOverlay) A.resetDataOverlay(game); }
      st.scenes = {}; st.order.forEach(function (p) { var pt = st.files[p].parts; if (pt) Object.keys(pt.scenes).forEach(function (k) { st.scenes[k] = p; }); });
      if (cur.game === game && cur.key) { if (st.scenes[cur.key]) { var sel = cur.sel, eo = cur.edOpen; openScene(cur.key); cur.sel = Math.min(sel, cur.steps.length - 1); cur.edOpen = eo; refreshSteps(); } else { cur.key = null; render(); } }
      else render();
      A.refreshTop(); if (window.SORT_SIM) window.SORT_SIM.render();
    } });
  }
  // kind：edit（改）／add（新增）／remove（刪除）
  function writeScene(game, path, key, steps, kind, title) {
    var st = ST[game], file = st.files[path], before = file.parts, newText;
    cur.status = 'checking'; paintStatus();
    try {
      newText = kind === 'add' ? addScene(file.text, key, steps, title) : kind === 'remove' ? removeScene(file.text, key) : replaceScene(file.text, key, steps);
    } catch (e) { cur.status = 'error'; cur.statusMsg = e.message; paintStatus(); return Promise.resolve(false); }
    if (kind === 'edit' && newText === file.text) { cur.status = ''; paintStatus(); return Promise.resolve(true); }   // 沒改：不用存
    return parseAll(game, st.dataText, [{ path: path, text: newText }]).then(function (out) {
      var r = out && out[path];
      if (!r || r.error) throw new Error('改完的檔案讀不起來：' + (r ? r.error : '逾時'));
      var after = merged(r.parts), expect = A.clone(before);
      if (kind === 'remove') delete expect.scenes[key]; else expect.scenes[key] = steps;
      if (!same(after, expect)) throw new Error('檢查沒過：改完的檔案和編輯器裡的不一樣，沒有存');
      fileUndo(game, path, file, ({ add: '新增劇情', remove: '刪除劇情', edit: '修改劇情' }[kind] || '修改劇情') + (title ? '「' + title + '」' : qScene(game, key)), kind === 'edit' ? 'scene:' + key : null);
      file.text = newText; file.parts = after;
      if (kind === 'add') st.scenes[key] = path;
      if (kind === 'remove') delete st.scenes[key];
      var d = draft(game);
      if (newText === file.orig) delete d.files[path];
      else {
        var keys = (d.files[path] && d.files[path].keys) || [];
        if (keys.indexOf(key) < 0) keys.push(key);
        var kinds0 = (d.files[path] || {}).kinds || {};
        d.files[path] = { text: newText, base: hashOf(file.orig), keys: keys, kinds: Object.assign({}, kinds0, (function () { var o = {}; o[key] = kinds0[key] === 'add' && kind === 'edit' ? 'add' : kind; return o; })()) };   // 新增後又改 = 還是新增
      }
      saveDraft(game, d);
      cur.status = 'saved'; paintStatus(); A.refreshTop();
      return true;
    }).catch(function (e) { cur.status = 'error'; cur.statusMsg = e.message; paintStatus(); return false; });
  }

  /* ---------------- 送出前檢查：會讓遊戲出錯、卡住、顯示不出來的地方 ---------------- */
  // fileOk(path) = 這個檔案在 GitHub 上（或這次要一起送出）
  function checkStory(game, fileOk) {
    return Promise.resolve(load(game)).then(function () {
      var st = ST[game], out = [];
      if (!st || st.state !== 'ready') return out;
      var base = baseOf(game), site = st.data.site || {}, K = site.kakao || base.kakao || {};
      var rooms = {}; (K.friends || []).concat(K.groups || []).forEach(function (r) { rooms[r.id] = 1; }); rooms.me = 1;
      var clues = site.clues || {};
      function img(p) { p = bgSplit(p)[0]; return !p || /^(phone|phone-dim|black)$/.test(p) || fileOk(p); }
      function condFlags(c, where) {
        (function walk(o) {
          if (!o) return;
          if (typeof o === 'string') o = { flag: o };
          if (Array.isArray(o)) { o.forEach(walk); return; }
          [].concat(o.flag || [], o.notFlag || []).forEach(function (f) {
            f = String(f);
            if (/^clue_/.test(f) && !clues[f.slice(5)]) out.push({ where: where, msg: '條件裡用到一個已經不存在的覺醒線索' });
            if (/^scene_/.test(f) && !st.scenes[f.slice(6)]) out.push({ where: where, msg: '條件裡用到一段已經不存在的劇情' });
          });
          if (o.any) walk(o.any); if (o.not) walk(o.not);
        })(c);
      }
      function chatSteps(steps, where) {
        (steps || []).forEach(function (s) {
          if (s.image && !img(s.image)) out.push({ where: where, msg: '找不到照片 ' + s.image });
          condFlags(s.if, where);
          (s.choices || []).forEach(function (c) { if (c.image && !img(c.image)) out.push({ where: where, msg: '找不到照片 ' + c.image }); condFlags(c.if, where); });
        });
      }
      // 對話框劇情
      Object.keys(st.scenes).forEach(function (k) {
        var steps = st.files[st.scenes[k]].parts.scenes[k] || [], labels = {};
        steps.forEach(function (s) { if (s && s.label) labels[s.label] = 1; });
        steps.forEach(function (s, i) {
          if (!s) return;
          var where = '劇情' + qScene(game, k) + ' 第 ' + (i + 1) + ' 句';
          if (s.goto && !labels[s.goto]) out.push({ where: where, msg: '「跳到另一句」指到的那句已經不在了' });
          (s.choices || []).forEach(function (c) { if (c.goto && !labels[c.goto]) out.push({ where: where, msg: '選項「' + fill(c.text || '') + '」選了之後要跳到的那句已經不在了' }); condFlags(c.if, where); });
          if (s.bg != null && !img(s.bg)) out.push({ where: where, msg: '這句的背景圖找不到了，請重新選一張' });
          if (s.image && !img(s.image)) out.push({ where: where, msg: '這句的圖片找不到了' });
          if (s.phone) { if (!rooms[s.phone.room]) out.push({ where: where, msg: '聊天室已經不存在' }); chatSteps(s.phone.steps, where); }
          condFlags(s.if, where);
        });
      });
      // 主線排程、每晚聊天
      st.order.forEach(function (p) {
        var pt = st.files[p].parts || {};
        (pt.story || []).forEach(function (e) { if (e.scene && !st.scenes[e.scene]) out.push({ where: '主線排程 ' + (e.date || ''), msg: '排的那段劇情已經不存在' }); });
        (pt.dayChats || []).forEach(function (v) {
          var where = '每晚聊天 ' + (v.date || '') + ' ' + roomName(v.room);
          if (!rooms[v.room]) out.push({ where: where, msg: '聊天室已經不存在' });
          if (v.intro && !st.scenes[v.intro]) out.push({ where: where, msg: '開頭要播的那段劇情已經不存在' });
          if (!(v.steps || []).length) out.push({ where: where, msg: '沒有任何訊息' });
          condFlags(v.if, where); chatSteps(v.steps, where);
        });
      });
      // 即時訊息、覺醒線索
      (K.live || []).forEach(function (v) {
        var where = '即時訊息' + (v.if && v.if.date ? ' ' + [].concat(v.if.date)[0] : '');
        if (!rooms[v.room]) out.push({ where: where, msg: '聊天室已經不存在' });
        if (v.image && !img(v.image)) out.push({ where: where, msg: '找不到照片 ' + v.image });
        condFlags(v.if, where);
      });
      Object.keys(clues).forEach(function (k) {
        var ch = clues[k].chat; if (!ch) return;
        if (!rooms[ch.room]) out.push({ where: '覺醒線索（' + nmClue(game, k) + '）', msg: '聊天室已經不存在' });
        chatSteps(ch.steps, '覺醒線索（' + nmClue(game, k) + '）');
      });
      // 這次新增的劇情：還沒排進任何地方
      var d = draft(game);
      Object.keys(d.files).forEach(function (p) {
        var kinds = d.files[p].kinds || {};
        Object.keys(kinds).forEach(function (k) {
          if (kinds[k] === 'add' && st.scenes[k] && !usedBy(k, game).length) out.push({ where: '劇情' + qScene(game, k), msg: '還沒排進任何一天，遊戲裡不會播（覺醒、生日這類自動觸發的劇情可以不用管）', soft: true });
        });
      });
      return out;
    });
  }
  // 和「送出」接起來
  A.addExt({
    check: checkStory,
    count: function (game) { return Object.keys(draft(game).files).length; },
    files: function (game) { var d = draft(game); return Object.keys(d.files).map(function (p) { return { path: p, content: d.files[p].text, base: d.files[p].baseText }; }); },
    rows: function (game) {
      var d = draft(game), st = ST[game];
      return Object.keys(d.files).map(function (p) {
        var f = d.files[p], kinds = f.kinds || {};
        return { kind: p === 'js/data.js' ? '設定' : '劇情', label: fileLabel(p, game), path: p,
          links: (f.keys || []).map(function (k) {
            var m = /^(排程|每晚聊天) (\d{1,2})-(\d{1,2})$/.exec(k);
            var go = st && st.scenes[k] && kinds[k] !== 'remove' ? 'scene:' + k + ':0' : m ? 'cal:' + A.pad(+m[2]) + '-' + A.pad(+m[3]) : '';
            return { label: keyLabel(game, p, k) + ({ add: '（新增）', remove: '（刪除）' }[kinds[k]] || ''), go: go };
          }),
          fields: [], conflict: !!(st && (p === 'js/data.js' ? st.data && st.data.conflict : st.files && st.files[p] && st.files[p].conflict)) };
      });
    },
    sent: function (game) {
      var d = draft(game), st = ST[game];
      Object.keys(d.files).forEach(function (p) { var f = st && (p === 'js/data.js' ? st.data : st.files[p]); if (f) { f.orig = d.files[p].text; f.conflict = false; } });
      A.LS.del(draftKey(game)); render();
    },
    // 分批送出：只有這幾個檔案送出去了
    sentFiles: function (game, paths, merged) {
      var d = draft(game), st = ST[game];
      paths.forEach(function (p) {
        var f = st && (p === 'js/data.js' ? st.data : st.files[p]);
        if (f && d.files[p]) { f.orig = merged != null ? merged : d.files[p].text; f.conflict = false; }
        delete d.files[p];
      });
      saveDraft(game, d); render();
      // 送出時合併了別的地方的修改：重新讀一次，畫面才會有那些修改
      if (merged != null) setTimeout(function () { load(game, true); }, 300);
    },
    discardFile: function (game, path) {
      var d = draft(game); if (!d.files[path]) return;
      delete d.files[path]; saveDraft(game, d);
      var st = ST[game];
      if (st && cur.game === game && cur.key && st.scenes && st.scenes[cur.key] === path) { cur.key = null; cur.steps = null; }
      if (st) { st.state = 'idle'; load(game, true); }
    },
    discard: function (game) { A.LS.del(draftKey(game)); if (ST[game]) { ST[game].state = 'idle'; if ((S.mode === 'story' || S.mode === 'cal') && S.game === game) load(game, true); } }
  });

  /* ---------------- 畫面 ---------------- */
  var kkGame = null;   // 手機模擬器呼叫條件表單時：用那個遊戲的資料
  function D() { var g = kkGame || cur.game; return S.g[g] && S.g[g].base || {}; }
  function castOf(id) { return (D().cast || []).filter(function (c) { return c.id === id; })[0]; }

  /* ---------------- 條件（不用寫 JSON） ---------------- */
  var PHASES = [['morning', '早上'], ['afterschool', '放學'], ['night', '晚上']], WD = '日一二三四五六';
  function sameOrder(n, o) { var r = {}; Object.keys(o || {}).forEach(function (k) { if (k in n) r[k] = n[k]; }); Object.keys(n).forEach(function (k) { if (!(k in r)) r[k] = n[k]; }); return r; }
  function splitFlags(f) {
    var o = { clue: [], scene: [], other: [] };
    [].concat(f == null ? [] : f).forEach(function (x) {
      x = String(x);
      if (/^clue_/.test(x)) o.clue.push(x.slice(5)); else if (/^scene_/.test(x)) o.scene.push(x.slice(6)); else o.other.push(x);
    });
    return o;
  }
  function nameOf(id) { var c = castOf(id); return c ? (c.short || c.name || id) : id; }
  function ruleOk(t) { return /^(>=|<=|>|<|==|=|!=)?-?\d+(\.\d+)?$/.test(t) || /^-?\d+(\.\d+)?~-?\d+(\.\d+)?$/.test(t); }
  function ruleWords(v) { return ruleSent(v); }
  var COND_FIELDS = ['date', 'phase', 'weekday', 'month', 'day', 'loop', 'chance', 'every', 'vars', 'since', 'missed', 'noReply', 'use', 'flag', 'notFlag', 'aff', 'pair', 'awake', 'awakened', 'notAwakened'];
  var EXTRA_FIELDS = ['before', 'notBefore', 'viewed', 'stayed', 'item', 'noItem', 'timeLeft', 'lover', 'notLover', 'couple', 'notCouple', 'pairTop', 'visits', 'allAwake', 'awakeCount', 'epLover', 'epFriend', 'epCouple', 'epPairFriend', 'any', 'not'];
  var EP_T = { epLover: '和誰的戀人版', epFriend: '和誰的友誼版', epCouple: '哪兩位在一起的那段', epPairFriend: '哪兩位的友誼版' };
  // 「不符合」：not 是一組條件；好幾組存成 { any: [...] }（任何一組成立就不算）
  function notList(v) { return v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 1 && Array.isArray(v.any) ? v.any.slice() : [v]; }
  function allAwakeT() { return (A.castCountText ? A.castCountText(G0()) : '六') + '位都覺醒了'; }
  function condObj(c) { return c == null || c === '' ? {} : typeof c === 'string' ? { flag: c } : c; }
  /* ---------------- 自訂數值（data.js 的 vars: [{ id: "v1", name: "拒接次數", start: 0 }]） ---------------- */
  function varsList() { return (D().vars || []).filter(function (v) { return v && v.id; }); }
  function varName(id) { var v = varsList().filter(function (x) { return x.id === id; })[0]; return v ? (v.name || '自訂數值') : '（刪掉的數值）'; }
  // 新增一個數值（馬上存成草稿）→ 回傳它的 id
  function newVar(game, name, start) {
    var list = ((S.g[game] && S.g[game].base && S.g[game].base.vars) || []).slice(), n = 1;
    list.forEach(function (v) { var m = /^v(\d+)$/.exec(v.id || ''); if (m && +m[1] >= n) n = +m[1] + 1; });
    var v = { id: 'v' + n, name: name }; if (+start) v.start = +start;
    list.push(v);
    return setData(game, [{ path: ['vars'], value: list, pretty: true }], '自訂數值').then(function (ok) { return ok ? v.id : null; });
  }
  function askNewVar(game) {
    return A.ask('新增自訂數值', [{ key: 'n', label: '名字（例：拒接次數、信任度）', value: '' }, { key: 's', label: '一開始是多少', type: 'number', signed: true, value: '0' }], '新增').then(function (r) {
      if (!r || !String(r.n).trim()) return null;
      return newVar(game, String(r.n).trim(), r.s);
    });
  }
  // 玩家的反應：漏接、已讀不回
  function rooms() { var K = D().kakao || {}; return (K.friends || []).concat(K.groups || []).filter(function (r) { return r && r.id; }).map(function (r) { return [String(r.id), r.name || String(r.id)]; }); }
  function roomN(id) { if (id === 'all') return '所有人'; var r = rooms().filter(function (x) { return x[0] === String(id); })[0]; return r ? r[1] : '那個聊天室'; }
  function incOfFlag(f) { return ((D().kakao || {}).incoming || []).filter(function (c) { return c.declineFlag === f; })[0]; }
  function incLabel(c) { var d = c.if && c.if.date, d0 = Array.isArray(d) ? d[0] : d, m = /(\d+)-(\d+)/.exec(String(d0 || '')); return roomN(c.room) + (m ? ' ' + (+m[1]) + '/' + (+m[2]) + (Array.isArray(d) ? ' 起' : '') : '') + ' 打來的電話'; }
  function dayRule(v, unit) {
    if (typeof v === 'number' || /^\s*(>=)?\s*\d+\s*$/.test(String(v))) return String(v).replace(/[^\d]/g, '') + ' ' + unit + '以上';
    var m = /^\s*<\s*(\d+)\s*$/.exec(String(v)); if (m) return '不到 ' + m[1] + ' ' + unit;
    return ruleSent(v) + ' ' + unit;
  }
  /* ---------------- 觸發關係：記號、線索、自訂數值、命名條件在哪裡記下、在哪裡用 ---------------- */
  var SYS_FLAG = /^(clue_|scene_|day_|daychat_|intro_|ending_|chat_|locked_|note_|photos_|ms_pending_|act_|unlock_|alarm_done$|phone_unlocked$)/;
  // 手機 App 引擎自己會記的記號（看網頁、解謎、拿到道具、倒數結束…）：在「檢查」另外核對指到的東西還在不在
  var ENG_FLAG = /^(puzzle_|web_|websearch_|map_|mapgo_|music_|playlist_|shopitem_|buy_|order_|sms_|smsc_|contact_|tel_|forum_|item_|itemview_|view_|app_)|^timer_up$/;
  var DATA_N = { kakao: 'KakaoTalk', instagram: 'IG', x: 'X', photos: '相簿', notes: '備忘錄', plan: '日程', endings: '結局', clues: '覺醒線索', conds: '命名條件', story: '主線排程', romance: '戀愛設定', game: '遊戲設定' };
  var APP_N = { ig: 'IG', x: 'X', photos: '相簿', notes: '備忘錄', kakao: 'KakaoTalk', react: '成員回應' };
  function triggerMap(game) {
    var st = ST[game], set = {}, use = {}, vset = {}, vuse = {}, cuse = {}, clueFx = {};
    if (!st || st.state !== 'ready') return null;
    function add(map, k, where) { (map[k] = map[k] || []); if (map[k].indexOf(where) < 0) map[k].push(where); }
    function cond(c, where) {
      if (c == null || c === true) return;
      if (typeof c === 'string') { add(use, c, where); return; }
      if (Array.isArray(c)) { c.forEach(function (x) { cond(x, where); }); return; }
      if (typeof c !== 'object') return;
      [].concat(c.flag || []).concat(c.notFlag || []).forEach(function (f) { add(use, String(f), where); });
      Object.keys(c.since || {}).forEach(function (f) { add(use, f, where); });
      Object.keys(c.vars || {}).forEach(function (v) { add(vuse, v, where); });
      [].concat(c.use || []).forEach(function (u) { add(cuse, u, where); });
      (c.any || []).forEach(function (x) { cond(x, where); });
      if (c.not != null) cond(c.not, where);
    }
    function fx(e, where) {
      if (!e || typeof e !== 'object') return;
      [].concat(e.flag || []).forEach(function (f) { add(set, String(f), where); });
      Object.keys(e.vars || {}).forEach(function (v) { add(vset, v, where); });
      [].concat(e.clue || []).forEach(function (k) { add(clueFx, k, where); });
    }
    function walk(o, where, key) {
      if (o == null || typeof o !== 'object') return;
      if (Array.isArray(o)) { o.forEach(function (x) { walk(x, where); }); return; }
      Object.keys(o).forEach(function (k) {
        var v = o[k];
        if (k === 'if') cond(v, where);
        else if (k === 'when' || k === 'unless') [].concat(v || []).forEach(function (f) { if (typeof f === 'string') add(use, f, where); });
        else if (k === 'effects' || k === 'missedFx') fx(v, where);
        else if ((k === 'flag' || k === 'declineFlag' || k === 'endFlag') && (typeof v === 'string' || Array.isArray(v))) [].concat(v).forEach(function (f) { if (typeof f === 'string') add(set, f, where); });
        else if (typeof v === 'object') walk(v, where, k);
      });
    }
    var site = (st.data && st.data.site) || {};
    Object.keys(site).forEach(function (k) {
      if (k === 'conds') { Object.keys(site.conds || {}).forEach(function (id) { cond((site.conds[id] || {})['if'], '命名條件「' + ((site.conds[id] || {}).name || id) + '」'); }); return; }
      walk(site[k], DATA_N[k] || '遊戲設定');
    });
    st.order.forEach(function (p) {
      var pt = st.files[p].parts || {};
      Object.keys(pt.scenes || {}).forEach(function (sk) { walk(pt.scenes[sk], '劇情「' + String(sceneMeta(sk).title).replace(/^「|」$/g, '') + '」'); });
      (pt.dayChats || []).forEach(function (d) { walk(d, '每晚聊天 ' + (mdOf(d.date) ? (+mdOf(d.date).slice(0, 2)) + '/' + (+mdOf(d.date).slice(3)) : '')); });
      (pt.story || []).forEach(function (x) { walk(x, '主線排程'); });
    });
    A.working(game).forEach(function (it) { walk(it.raw || {}, (APP_N[it.app] || '手機') + '的內容'); });
    var fm = flagMap(), sysUsed = function (f) { return SYS_FLAG.test(f) || /_missed$/.test(f); };
    var choices = Object.keys(set).filter(function (f) { return !sysUsed(f); }).map(function (f) { return { f: f, name: flagName(f), from: set[f], to: use[f] || [] }; });
    var never = Object.keys(use).filter(function (f) { return !set[f] && !SYS_FLAG.test(f) && !ENG_FLAG.test(f) && !(/_missed$/.test(f) && incOfFlag(f)); }).map(function (f) { return { f: f, name: flagName(f), at: use[f] }; });
    var R = (site.romance || {}).awake, need = R != null && typeof R === 'object' ? R.value : R; if (need == null) need = 10;
    var clues = {}; allClues().forEach(function (k) { var m = k.split('_')[0]; (clues[m] = clues[m] || []).push(k); });
    // romance.awake: false = 這個遊戲沒有覺醒（例如 LOVE KAMISAMA）：不列覺醒線索、不檢查
    var awake = R === false ? [] : (site.cast || []).map(function (c) { var L = clues[c.id] || []; return { id: c.id, name: c.short || c.name, have: L.length, need: +need, byChoice: L.filter(function (k) { return clueFx[k]; }).length, unusedClue: L.filter(function (k) { return !(use['clue_' + k]); }).length }; });
    var vars = (site.vars || []).map(function (v) { return { id: v.id, name: v.name || v.id, set: vset[v.id] || [], use: vuse[v.id] || [] }; });
    var cs = Object.keys(site.conds || {}).map(function (id) { return { id: id, name: (site.conds[id] || {}).name || id, use: cuse[id] || [] }; });
    return { choices: choices, never: never, awake: awake, vars: vars, conds: cs, fm: fm, use: use, set: set };
  }
  /* ---------------- 命名條件（data.js 的 conds: { c1: { name, if } }）：條件寫 use: "c1" ---------------- */
  function condsAll() { var o = D().conds || {}; return Object.keys(o).filter(function (k) { return o[k] && typeof o[k] === 'object'; }).map(function (k) { return [k, o[k].name || '命名條件']; }); }
  function condNm(id) { var o = (D().conds || {})[id]; return o ? (o.name || '命名條件') : '（刪掉的命名條件）'; }
  function newCond(game, name, c) {
    var all = A.clone((S.g[game] && S.g[game].base && S.g[game].base.conds) || {}), n = 1;
    Object.keys(all).forEach(function (k) { var m = /^c(\d+)$/.exec(k); if (m && +m[1] >= n) n = +m[1] + 1; });
    var id = 'c' + n; all[id] = { name: name, 'if': c };
    return setData(game, [{ path: ['conds'], value: all, pretty: true }], '命名條件').then(function (ok) { return ok ? id : null; });
  }
  function sinceSent(v) {
    if (typeof v === 'number' || /^\s*(>=)?\s*\d+\s*$/.test(String(v))) return '過了 ' + String(v).replace(/[^\d]/g, '') + ' 天以上';
    var m = /^\s*<\s*(\d+)\s*$/.exec(String(v)); if (m) return '還不到 ' + m[1] + ' 天';
    return '過了 ' + ruleSent(v) + ' 天';
  }
  // 給人看的條件
  /* ---------------- 名字對照：畫面上不出現代碼 ---------------- */
  function G0() { return kkGame || cur.game; }
  // 檔案、草稿裡的 key：給人看的名字
  var FILE_NAMES = { 'js/data.js': '遊戲設定', awake: '覺醒劇情', bond: '羈絆劇情', clues: '覺醒線索', common: '共通劇情', cp: 'CP 線', 'cp-ending': 'CP 結局', ending: '結局', 'friend-ending': '友情結局', gift: '送禮', schedule: '日程劇情', 'side-extra': '番外', weekend: '週末劇情' };
  function fileLabel(p, game) {
    if (FILE_NAMES[p]) return FILE_NAMES[p];
    var b = String(p).split('/').pop().replace(/\.\w+$/, ''), m = /^(\d{4})-(\d{2})$/.exec(b);
    return m ? (+m[2]) + ' 月的劇情' : FILE_NAMES[b] || '劇情檔（' + b + '）';
  }
  function keyLabel(game, p, k) {
    var st = ST[game];
    if (st && st.scenes[k]) return nmScene(game, k);
    var m = /^(.*\S)\s+(\d{1,2})-(\d{1,2})$/.exec(k); if (m) return m[1] + ' ' + (+m[2]) + '/' + (+m[3]);
    return /^[\w-]+$/.test(k) ? '一段劇情' : k;
  }
  function inG(game, fn) { var k0 = kkGame; kkGame = game || k0; try { return fn(); } finally { kkGame = k0; } }
  function nmClue(game, k) { return inG(game, function () { return clueName(k); }); }
  function nmScene(game, k) { return inG(game, function () { var st = ST[G0()]; return st && st.scenes[k] ? sceneMeta(k).title : '那段劇情'; }); }
  function qScene(game, k) { var t = nmScene(game, k); return /^「/.test(t) ? t : '「' + t + '」'; }
  function clueName(k) { var m = /^m(\d)_(\d+)$/.exec(k || ''); return m ? mName('m' + m[1]) + '・線索 ' + m[2] : '覺醒線索'; }
  var MUSIC_NAMES = { title: '標題畫面的音樂', main: '主題曲', aff: '好感度的音樂', home: '主畫面的音樂', awake: '覺醒的音樂', alarm: '鬧鐘', intro: '開場的音樂', ring: '來電鈴聲', ringStart: '來電鈴聲（開頭）', anotherlife: '〈Another Life〉' };
  var SFX_NAMES = { message: '訊息通知聲' };
  function musicName(k) { return k == null ? '換回原本的音樂' : MUSIC_NAMES[k] || '音樂'; }
  function sfxName(k) { return SFX_NAMES[k] || '音效'; }
  function endingName(k) { var e = (D().endings || {})[k]; return (e && (e.title || e.name)) || { 'true': 'TRUE END', dream1: 'DREAM END 1', dream2: 'DREAM END 2' }[k] || '結局'; }
  function short(t, n) { t = String(t || '').replace(/\s+/g, ' '); return t.length > (n || 14) ? t.slice(0, n || 14) + '…' : t; }
  // 標記（label）：用那個位置的第一句台詞表示
  function labelName(steps, label) {
    var i = -1; (steps || []).forEach(function (s, j) { if (s && s.label === label && i < 0) i = j; });
    if (i < 0) return '（找不到的位置）';
    for (var j = i; j < steps.length; j++) if (steps[j] && steps[j].text) return '「' + short(fill(steps[j].text)) + '」那句';
    return '這段的最後';
  }
  // 記號（flag）：從哪個選項、哪句劇情記下來的
  var flagCache = { at: 0, g: null, map: {} };
  function flagMap() {
    var g = G0(), st = ST[g];
    if (flagCache.g === g && Date.now() - flagCache.at < 3000) return flagCache.map;
    var map = {};
    if (st && st.state === 'ready') {
      Object.keys(st.scenes).forEach(function (k) {
        var title = sceneMeta(k).title;
        (st.files[st.scenes[k]].parts.scenes[k] || []).forEach(function (s, i, arr) {
          if (!s) return;
          [].concat(s.flag || []).forEach(function (f) { if (!map[f]) { var prev = null; for (var j = i; j >= 0 && !prev; j--) if (arr[j] && arr[j].text) prev = arr[j].text; map[f] = '看到「' + title + '」的「' + short(fill(prev || '')) + '」'; } });
          (s.choices || []).forEach(function (c) { [].concat(c.flag || []).forEach(function (f) { if (!map[f]) map[f] = '在「' + title + '」選了「' + short(fill(c.text)) + '」'; }); });
        });
      });
      (kkSegs(g) || []).forEach(function (sg) {
        var where = roomName(sg.room) + (sg.md ? ' ' + (+sg.md.slice(0, 2)) + '/' + (+sg.md.slice(3)) : '');
        sg.steps.forEach(function (s) {
          (s.choices || []).forEach(function (c) { [].concat(c.flag || []).forEach(function (f) { if (!map[f]) map[f] = '在聊天「' + where + '」回了「' + short(fill(c.text)) + '」'; }); });
          [].concat(s.flag || []).forEach(function (f) { if (!map[f]) map[f] = '聊天「' + where + '」聊到這裡'; });
        });
      });
    }
    flagCache = { at: Date.now(), g: g, map: map };
    return map;
  }
  // 條件「看了幾次、停多久」：可以選的東西（網頁、備忘錄、簡訊…＋照片、IG、X 貼文）→ [[群組名, [[名字key, 說明]]]]
  function viewGroups() {
    var SET = window.SORT_SET, out = [];
    if (SET) SET.WHEN_FLAGS.forEach(function (wf) {
      if (!/^(web|map|music|shopitem|order|sms|contact|note|forum|itemview)_$/.test(wf[0])) return;
      var l = SET.flagItems(G0(), wf).map(function (x) { return [wf[0] + x[0], x[1]]; });
      if (l.length) out.push([wf[1].replace(/^(打開|看了|在|播了)/, ''), l]);
    });
    return out.concat(window.SORT_SIM && window.SORT_SIM.viewTargets ? window.SORT_SIM.viewTargets() : []);
  }
  function viewName(k) {
    var hit = null; viewGroups().forEach(function (g) { g[1].forEach(function (x) { if (x[0] === k) hit = x[1]; }); });
    return hit ? '「' + String(hit).trim() + '」' : '「' + String(k).replace(/^[a-z]+_/, '') + '」';
  }
  // 玩家拿成員的手機做的事（遊戲 js/app.js、js/apps/x.js 的 actFlag → 記號 act_成員_動作；解開手機的密碼 → unlock_成員）
  var MEMBER_ACTS = [['unlock', '解開手機的密碼'], ['like', 'IG 按讚'], ['comment', 'IG 留言'], ['post', 'IG 發貼文'], ['story', 'IG 發限時動態'], ['follow', 'IG 追蹤別人'], ['repost', 'IG 轉發'],
    ['xlike', 'X 按喜歡'], ['xrt', 'X 轉推'], ['xpost', 'X 發文'], ['xreply', 'X 回覆']];
  function flagName(f) {
    f = String(f);
    var mg = /^act_(.+?)_(mapgo|buy)_(.+)$/.exec(f);
    if (mg) { var mn0 = ((D().cast || []).filter(function (c) { return c.id === mg[1]; })[0] || {}); mn0 = mn0.short || mn0.name || mg[1];
      var dd = SORT.phoneView ? SORT.phoneView(D(), mg[1]) : D(), arr = mg[2] === 'mapgo' ? ((dd.map || {}).pins || []) : ((dd.shop || {}).items || []), hit0 = arr.filter(function (x) { return String(x.id) === mg[3]; })[0];
      return '用' + mn0 + '的手機：' + (mg[2] === 'mapgo' ? '在地圖去了' : '買了') + '「' + (hit0 ? (hit0.name || hit0.title || mg[3]) : mg[3]) + '」'; }
    var ma = /^act_(.+?)_([a-z]+)$/.exec(f) || /^unlock_(.+)$/.exec(f);
    if (ma) { var g0 = G0(), s0 = (g0 && ST[g0] && ST[g0].data && ST[g0].data.site) || {}, mn = ((s0.cast || D().cast || []).filter(function (c) { return c.id === ma[1]; })[0] || {}); mn = mn.short || mn.name || ma[1];
      var act = ma[2] ? (MEMBER_ACTS.filter(function (a) { return a[0] === ma[2]; })[0] || [0, ma[2]])[1] : '解開手機的密碼';
      return '用' + mn + '的手機：' + act; }
    if (/^item_/.test(f)) return '拿到過道具「' + itemNm(f.slice(5)) + '」';
    var mp = /^(mapgo|buy)_(.+)$/.exec(f);
    if (mp) { var hit1 = (mp[1] === 'mapgo' ? ((D().map || {}).pins || []) : ((D().shop || {}).items || [])).filter(function (x) { return String(x.id) === mp[2]; })[0];
      return '自己的手機：' + (mp[1] === 'mapgo' ? '在地圖去了' : '買了') + '「' + (hit1 ? (hit1.name || hit1.title || mp[2]) : mp[2]) + '」'; }
    if (/^clue_/.test(f)) return '找到「' + clueName(f.slice(5)) + '」';
    if (/^scene_/.test(f)) return '看過「' + (ST[G0()] && ST[G0()].scenes[f.slice(6)] ? sceneMeta(f.slice(6)).title : '那段劇情') + '」';
    var m = /^daychat_(\d{2})-(\d{2})$/.exec(f); if (m) return '聊過 ' + (+m[1]) + '/' + (+m[2]) + ' 的每晚聊天';
    var ic = /_missed$/.test(f) && incOfFlag(f); if (ic) return '漏接' + incLabel(ic);
    return flagMap()[f] || '其他記號';
  }
  // 遊戲裡所有的覺醒線索（clues 的設定＋內容上寫的 clue）
  function allClues() {
    var set = {};
    Object.keys(D().clues || {}).forEach(function (k) { set[k] = 1; });
    A.working(G0()).forEach(function (it) { if ((it.raw || {}).clue) set[it.raw.clue] = 1; });
    return Object.keys(set).filter(function (k) { return A.isClue(G0(), k); }).sort();
  }
  function condSummary(c) {
    if (c == null || c === '' || c === true) return '不限';
    if (Array.isArray(c)) return '好幾組條件都要成立（' + c.length + ' 組）';
    c = condObj(c);
    var out = [];
    var mdS = function (md) { var m = /(\d{1,2})-(\d{1,2})/.exec(String(md)); return m ? (+m[1]) + '/' + (+m[2]) : String(md); };
    if (c.date != null) out.push(Array.isArray(c.date) ? mdS(c.date[0]) + '～' + mdS(c.date[1]) : mdS(c.date));
    if (c.phase) out.push([].concat(c.phase).map(function (p) { return (PHASES.filter(function (x) { return x[0] === p; })[0] || [0, p])[1]; }).join('、'));
    if (c.weekday != null) out.push('星期' + [].concat(c.weekday).map(function (d) { return WD[d] || d; }).join('、'));
    if (c.month != null) out.push([].concat(c.month).join('、') + ' 月');
    if (c.day != null) out.push('第幾天 ' + ruleWords(c.day));
    if (c.loop != null) out.push('第幾輪 ' + ruleWords(c.loop));
    if (c.chance != null) out.push('隨機（每天 ' + c.chance + '% 機會' + (c.every != null ? '，可以重複・至少隔 ' + c.every + ' 天' : '') + '）');
    if (c.vars) Object.keys(c.vars).forEach(function (id) { out.push('「' + varName(id) + '」' + ruleSent(c.vars[id])); });
    if (c.since) Object.keys(c.since).forEach(function (f) { out.push(flagName(f) + '之後' + sinceSent(c.since[f])); });
    if (c.use != null) out.push([].concat(c.use).map(function (id) { return '「' + condNm(id) + '」'; }).join('、'));
    if (c.missed) Object.keys(c.missed).forEach(function (r) { out.push('漏接' + roomN(r) + '的電話 ' + dayRule(c.missed[r], '次')); });
    if (c.noReply) Object.keys(c.noReply).forEach(function (r) { out.push(roomN(r) + '已讀不回 ' + dayRule(c.noReply[r], '天')); });
    var fl = splitFlags(c.flag);
    if (fl.clue.length) out.push('找到' + fl.clue.map(clueName).join('、'));
    if (fl.scene.length) out.push('看過' + fl.scene.map(function (k) { return '「' + (ST[G0()] && ST[G0()].scenes[k] ? sceneMeta(k).title : '那段劇情') + '」'; }).join('、'));
    fl.other.forEach(function (f) { out.push(flagName(f)); });
    if (c.notFlag) [].concat(c.notFlag).forEach(function (f) { out.push('沒有' + flagName(f)); });
    if (c.viewed) Object.keys(c.viewed).forEach(function (k) { out.push('看了' + viewName(k) + ' ' + dayRule(c.viewed[k], '次')); });
    if (c.stayed) Object.keys(c.stayed).forEach(function (k) { out.push('在' + viewName(k) + '停了 ' + dayRule(c.stayed[k], '秒')); });
    if (c.before) [].concat(c.before).forEach(function (f) { out.push('以前的輪：' + flagName(f)); });
    if (c.notBefore) [].concat(c.notBefore).forEach(function (f) { out.push('以前的輪沒有：' + flagName(f)); });
    [['aff', '好感度'], ['pair', '兩人關係'], ['awake', '覺醒值']].forEach(function (k) {
      var o = c[k[0]]; if (o && Object.keys(o).length) out.push(Object.keys(o).map(function (id) { return id.split('-').map(nameOf).join('×') + '的' + k[1] + ' ' + ruleSentK(o[id], k[0]); }).join('、'));
    });
    if (c.awakened) out.push('已覺醒 ' + [].concat(c.awakened).map(nameOf).join('、'));
    if (c.timeLeft != null) out.push('倒數剩下 ' + ruleWords(c.timeLeft) + ' 秒');
    if (c.item != null) out.push('有道具「' + [].concat(c.item).map(itemNm).join('、') + '」');
    if (c.noItem != null) out.push('沒有道具「' + [].concat(c.noItem).map(itemNm).join('、') + '」');
    if (c.notAwakened) out.push('還沒覺醒 ' + [].concat(c.notAwakened).map(nameOf).join('、'));
    if (c.lover) out.push([].concat(c.lover).map(nameOf).join('、') + ' 是戀人');
    if (c.notLover) out.push([].concat(c.notLover).map(nameOf).join('、') + ' 不是戀人');
    if (c.couple) out.push([].concat(c.couple).map(function (k) { return String(k).split('-').map(nameOf).join('×'); }).join('、') + ' 在一起');
    if (c.allAwake != null) out.push(c.allAwake ? allAwakeT() : '還沒有全部覺醒');
    var prN = function (k) { return String(k).split('-').map(nameOf).join('×'); };
    if (c.notCouple) out.push([].concat(c.notCouple).map(prN).join('、') + ' 沒有在一起');
    if (Array.isArray(c.pairTop) && c.pairTop.length > 1) out.push(prN(c.pairTop[0]) + ' 的關係比 ' + c.pairTop.slice(1).map(prN).join('、') + ' 都高');
    if (c.visits) out.push(Object.keys(c.visits).map(function (a) { return '去' + actLabel(a) + ' ' + ruleWords(c.visits[a]) + ' 次'; }).join('、'));
    if (c.awakeCount != null) out.push('已經覺醒的人數 ' + ruleWords(c.awakeCount));
    if (c.epLover) out.push('後日談：和' + nameOf(c.epLover) + '的戀人版');
    if (c.epFriend) out.push('後日談：和' + nameOf(c.epFriend) + '的友誼版');
    if (c.epCouple) out.push('後日談：' + prN(c.epCouple) + '在一起的那段');
    if (c.epPairFriend) out.push('後日談：' + prN(c.epPairFriend) + '的友誼版');
    if (Array.isArray(c.any) && c.any.length) out.push('其中一個符合就好：' + c.any.map(function (x) { return '（' + condSummary(x) + '）'; }).join(' 或 '));
    if (c.not != null) out.push('不能符合：' + notList(c.not).map(function (x) { return '（' + condSummary(x) + '）'; }).join('、'));
    var rest = Object.keys(c).filter(function (k) { return COND_FIELDS.indexOf(k) < 0 && EXTRA_FIELDS.indexOf(k) < 0; });
    if (rest.length) out.push('還有其他進階條件');
    return out.join('・') || '不限';
  }
  // 條件欄位的 HTML：摘要 + 按鈕；真正的值放在隱藏欄位（attr 例如 data-f="_if"）
  function condBox(attr, c, label) {
    return '<div class="sx-cond"><span class="sx-cond-l">' + esc(label || '條件') + '</span><span class="sx-cond-t">' + esc(condSummary(c)) + '</span>' +
      '<button type="button" data-sx="cond">' + (c == null || c === '' ? '加條件' : '改條件') + '</button>' +
      '<input type="hidden" ' + attr + ' value="' + esc(c == null || c === '' ? '' : JSON.stringify(c)) + '"></div>';
  }
  // 彈出條件表單；回傳新的條件（undefined = 不限；null = 取消）
  /* ---------------- 條件表單（點選，不用打代碼）：回傳新的條件（undefined = 不限；null = 取消） ---------------- */
  var RULE_OPS = [['', '不限'], ['>=', '至少'], ['>', '超過'], ['<=', '最多'], ['<', '少於'], ['==', '剛好'], ['[]', '介於']];
  function ruleParts(v) {
    if (v == null || v === '') return { op: '', a: '', b: '' };
    if (Array.isArray(v)) return { op: '[]', a: v[0], b: v[1] };
    if (typeof v === 'number') return { op: '>=', a: v, b: '' };
    var m = /^\s*(>=|<=|>|<|==|=|!=)?\s*(-?[\d.]+)\s*$/.exec(String(v));
    return m ? { op: m[1] === '=' ? '==' : (m[1] || '>='), a: +m[2], b: '' } : { op: '', a: '', b: '' };
  }
  // 條件表單：一個一個加（選種類 → 選誰 → 填數字）。已經有的條件用一句話列出來，點一下改、✕ 拿掉
  // 好感度、關係的門檻（plan.bond：心動 love1／曖昧 love2／告白 confess；關係用 plan.bond.cp，最後一段叫「在一起」）
  var THR_KEYS = ['love1', 'love2', 'confess'];
  function thrName(kind, k) { return { love1: '心動', love2: '曖昧', confess: kind === 'pair' ? '在一起' : '告白' }[k] || k; }
  function thrVal(kind, k) { var b = ((D().plan || {}).bond) || {}, src = kind === 'pair' ? (b.cp || {}) : b; return src[k] != null ? +src[k] : null; }
  function thrParse(v) { var m = /^\s*(>=|<)?\s*(love1|love2|confess)\s*$/.exec(String(v == null ? '' : v)); return m ? { op: m[1] || '>=', k: m[2] } : null; }
  // 遊戲支不支援用門檻名字寫條件（遊戲的 game.js 有 THRESHOLD_NAMES 才支援；還沒更新就先存成數字）
  var thrSupport = {};
  function checkThr(game) {
    if (thrSupport[game] !== undefined) return;
    thrSupport[game] = false;
    var G = A.GAMES[game], br = S.g[game] && S.g[game].branch;
    if (!G || !br) return;
    A.gh('/repos/' + G.repo + '/contents/js/game.js?ref=' + encodeURIComponent(br), { raw: true, allow404: true }).then(function (t) { thrSupport[game] = /THRESHOLD_NAMES/.test(t || ''); }).catch(function () { thrSupport[game] = undefined; });
  }
  function ruleSentK(v, kind) {
    var t = thrParse(v);
    if (t && (kind === 'aff' || kind === 'pair')) { var n = thrVal(kind, t.k); return (t.op === '<' ? '還沒到' : '到了') + thrName(kind, t.k) + (n != null ? (t.op === '<' ? '（不到 ' + n + '）' : '（' + n + ' 以上）') : ''); }
    return ruleSent(v);
  }
  function ruleSent(v) {
    if (Array.isArray(v)) return '在 ' + v[0] + '～' + v[1] + ' 之間';
    if (typeof v === 'number') return '大於等於 ' + v;
    var m = /^\s*(>=|<=|>|<|==|=|!=)?\s*(-?[\d.]+)\s*$/.exec(String(v)); if (!m) return String(v);
    return ({ '>=': '大於等於 ', '<=': '小於等於 ', '>': '大於 ', '<': '小於 ', '==': '剛好 ', '=': '剛好 ', '!=': '不是 ' }[m[1] || '>='] || '') + m[2];
  }
  function mdS2(md) { var m = /(\d{1,2})-(\d{1,2})/.exec(String(md)); return m ? (+m[1]) + '/' + (+m[2]) : String(md); }
  function pairN(k) { return String(k).split('-').map(nameOf).join('×'); }
  function sceneT(k) { return ST[G0()] && ST[G0()].scenes[k] ? sceneMeta(k).title.replace(/^「|」$/g, '') : '那段劇情'; }
  function rowText(r) {
    switch (r.t) {
      case 'date': return '日期：' + (Array.isArray(r.v) ? mdS2(r.v[0]) + '～' + mdS2(r.v[1]) : mdS2(r.v));
      case 'phase': return '時段：' + r.v.map(function (p) { return (PHASES.filter(function (x) { return x[0] === p; })[0] || [0, p])[1]; }).join('、');
      case 'weekday': return '星期' + r.v.map(function (d) { return WD[d] || d; }).join('、');
      case 'month': return '月份：' + r.v.map(function (m) { return m + ' 月'; }).join('、');
      case 'day': return '遊戲第幾天 ' + ruleSent(r.v);
      case 'loop': return '第幾輪 ' + ruleSent(r.v);
      case 'chance': return '隨機：每天 ' + r.v + '% 機會' + (r.e != null ? '（可以重複，至少隔 ' + r.e + ' 天）' : '（成立過就一直算）');
      case 'vars': return '「' + varName(r.m) + '」' + ruleSent(r.v);
      case 'since': return flagName(r.m) + '之後' + sinceSent(r.v);
      case 'use': return '命名條件：' + r.v.map(function (id) { return '「' + condNm(id) + '」'; }).join('、');
      case 'viewed': return '看了' + viewName(r.m) + ' ' + dayRule(r.v, '次');
      case 'stayed': return '在' + viewName(r.m) + '總共停了 ' + dayRule(r.v, '秒');
      case 'missed': return '漏接' + roomN(r.m) + '的電話 ' + dayRule(r.v, '次');
      case 'noReply': return roomN(r.m) + '已讀不回 ' + dayRule(r.v, '天');
      case 'aff': return nameOf(r.m) + '的好感度 ' + ruleSentK(r.v, 'aff');
      case 'pair': return pairN(r.m) + '的關係 ' + ruleSentK(r.v, 'pair');
      case 'awake': return nameOf(r.m) + '的覺醒值 ' + ruleSent(r.v);
      case 'awakened': return '已經覺醒：' + r.v.map(nameOf).join('、');
      case 'notAwakened': return '還沒覺醒：' + r.v.map(nameOf).join('、');
      case 'lover': return '是玩家的戀人：' + r.v.map(nameOf).join('、');
      case 'couple': return '在一起：' + r.v.map(pairN).join('、');
      case 'allAwake': return r.v ? allAwakeT() : '還沒有全部覺醒';
      case 'notLover': return '不是玩家的戀人：' + r.v.map(nameOf).join('、');
      case 'notCouple': return '沒有在一起：' + r.v.map(pairN).join('、');
      case 'pairTop': return pairN(r.v[0]) + '的關係比 ' + r.v.slice(1).map(pairN).join('、') + ' 都高';
      case 'visits': return '去' + actLabel(r.m) + ' ' + ruleSent(r.v) + ' 次';
      case 'awakeCount': return '已經覺醒的人數 ' + ruleSent(r.v);
      case 'timeLeft': return '倒數剩下的秒數 ' + ruleSent(r.v);
      case 'item': return '背包裡有：' + r.v.map(itemNm).join('、');
      case 'noItem': return '背包裡沒有：' + r.v.map(itemNm).join('、');
      case 'epLover': return '後日談：和' + nameOf(r.v) + '的戀人版';
      case 'epFriend': return '後日談：和' + nameOf(r.v) + '的友誼版';
      case 'epCouple': return '後日談：' + pairN(r.v) + '在一起的那段';
      case 'epPairFriend': return '後日談：' + pairN(r.v) + '的友誼版';
      case 'flag':
        var f = String(r.f);
        if (r.prev) return (r.neg ? '以前的輪都沒有：' : '以前某一輪：') + (/^clue_/.test(f) ? '找到 ' + clueName(f.slice(5)) : /^scene_/.test(f) ? '看過「' + sceneT(f.slice(6)) + '」' : flagName(f));
        if (/^clue_/.test(f)) return (r.neg ? '還沒找到 ' : '找到 ') + clueName(f.slice(5));
        if (/^scene_/.test(f)) return (r.neg ? '沒看過' : '看過') + '「' + sceneT(f.slice(6)) + '」';
        return (r.neg ? '沒有：' : '') + flagName(f);
    }
    return '其他條件';
  }
  var MULTI_T = ['use', 'phase', 'weekday', 'month', 'awakened', 'notAwakened', 'lover', 'couple', 'notLover', 'notCouple', 'item', 'noItem'];
  // 道具（data.js 的 items.list；有草稿的）
  function itemOpts() { return (((DS().items || {}).list) || []).filter(function (x) { return x && x.id != null; }).map(function (x) { return [String(x.id), x.name || String(x.id)]; }); }
  function itemNm(id) { var o = itemOpts().filter(function (x) { return x[0] === String(id); })[0]; return o ? o[1] : String(id); }
  function condEdit(c0, title) {
    var GG = G0(), cast = (D().cast || []).map(function (x) { return [x.id, x.short || x.name]; }), thrNoted = false;
    checkThr(GG);
    var isArr = Array.isArray(c0), c = isArr ? {} : A.clone(condObj(c0)), rows = [], rest = {}, anyL = [], notL = [];
    Object.keys(c).forEach(function (k) {
      var v = c[k];
      if (k === 'date') rows.push({ t: 'date', v: v });
      else if (MULTI_T.indexOf(k) >= 0) rows.push({ t: k, v: [].concat(v) });
      else if (k === 'day' || k === 'loop') rows.push({ t: k, v: v });
      else if (k === 'chance' && typeof v === 'number') rows.push({ t: k, v: v, e: c.every });
      else if (k === 'every' && typeof c.chance === 'number') { /* 跟著機率 */ }
      else if ((k === 'vars' || k === 'since' || k === 'missed' || k === 'noReply' || k === 'viewed' || k === 'stayed') && v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach(function (m) { rows.push({ t: k, m: m, v: v[m] }); });
      else if ((k === 'aff' || k === 'pair' || k === 'awake') && v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach(function (m) { rows.push({ t: k, m: m, v: v[m] }); });
      else if (k === 'allAwake') rows.push({ t: k, v: !!v });
      else if (k === 'flag' || k === 'notFlag') [].concat(v).forEach(function (f) { rows.push({ t: 'flag', f: f, neg: k === 'notFlag' }); });
      else if (k === 'before' || k === 'notBefore') [].concat(v).forEach(function (f) { rows.push({ t: 'flag', f: f, neg: k === 'notBefore', prev: true }); });
      else if (k === 'pairTop' && Array.isArray(v) && v.length > 1) rows.push({ t: k, v: v.slice() });
      else if (k === 'visits' && v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach(function (a) { rows.push({ t: 'visits', m: a, v: v[a] }); });
      else if (k === 'awakeCount' || k === 'timeLeft') rows.push({ t: k, v: v });
      else if (EP_T[k] && typeof v === 'string') rows.push({ t: k, v: v });
      else if (k === 'any' && Array.isArray(v)) anyL = v.slice();
      else if (k === 'not' && v != null) notL = notList(v);
      else rest[k] = v;
    });
    var restText = isArr ? JSON.stringify(c0) : Object.keys(rest).length ? JSON.stringify(rest) : '';
    var dirty = false, stack = [], el;
    function find(t, m) { for (var i = 0; i < rows.length; i++) if (rows[i].t === t && (m == null || rows[i].m === m)) return i; return -1; }
    function findFlag(f, prev) { for (var i = 0; i < rows.length; i++) if (rows[i].t === 'flag' && rows[i].f === f && !rows[i].prev === !prev) return i; return -1; }
    // 以前的輪（時間循環）做過：before / notBefore
    function prevPick(f) {
      var i = findFlag(f, true), nm = /^clue_/.test(f) ? clueName(f.slice(5)) : /^scene_/.test(f) ? '「' + sceneT(f.slice(6)) + '」' : flagName(f);
      return list('以前的輪：' + nm, [{ label: '以前某一輪做過', on: i >= 0 && !rows[i].neg, go: function () { put({ t: 'flag', f: f, neg: false, prev: true }, i); } }, { label: '以前的輪都沒做過', on: i >= 0 && rows[i].neg, go: function () { put({ t: 'flag', f: f, neg: true, prev: true }, i); } }]);
    }
    function put(r, i) { dirty = true; if (i != null && i >= 0) rows[i] = r; else rows.push(r); stack = []; paint(); }
    function drop(i) { dirty = true; rows.splice(i, 1); stack = []; paint(); }
    function list(title, items) { return { title: title, items: items }; }
    function memberList(title, fn, skip) { return list(title, cast.filter(function (x) { return x[0] !== skip; }).map(function (x) { return { label: x[1], go: function () { return fn(x[0]); } }; })); }
    // 數字：大於等於／小於
    // 好感度、關係：選門檻（到了／還沒到 心動、曖昧、告白），最後才是自訂數字
    function thrForm(t, m, title) {
      var i = find(t, m), v0 = i >= 0 ? rows[i].v : undefined, cur0 = thrParse(v0), items = [];
      ['>=', '<'].forEach(function (op) {
        THR_KEYS.forEach(function (k) {
          var n = thrVal(t, k); if (n == null) return;
          items.push({ label: (op === '<' ? '還沒到' : '到了') + thrName(t, k) + (op === '<' ? '（不到 ' + n + '）' : '（' + n + ' 以上）'), on: !!(cur0 && cur0.op === op && cur0.k === k) || (!cur0 && v0 !== undefined && JSON.stringify(ruleParts(v0)) === JSON.stringify(ruleParts(op === '<' ? '<' + n : n))), go: function () {
            var v = op + k;
            if (!thrSupport[GG]) { v = op === '<' ? '<' + n : n; if (!thrNoted) { thrNoted = true; A.toast('遊戲還沒更新到能用門檻名字，先存成 ' + n + '（合併遊戲後再選一次就會跟著門檻變）', 6000); } }
            else if (op === '>=') v = k;
            put({ t: t, m: m, v: v }, i);
          } });
        });
      });
      items.push({ label: '自訂數字…', on: v0 !== undefined && !cur0 && !items.some(function (x) { return x.on; }), go: function () { return ruleForm(t, m, title); } });
      return list(title, items);
    }
    function ruleForm(t, m, title) {
      var i = find(t, m), v0 = i >= 0 ? rows[i].v : undefined, rp = ruleParts(v0), op = rp.op === '<' ? '<' : '>=';
      return { title: title, form: '<div class="cq-ops"><button type="button" data-op=">="' + (op === '>=' ? ' class="on"' : '') + '>大於等於</button><button type="button" data-op="<"' + (op === '<' ? ' class="on"' : '') + '>小於</button></div>' +
          '<input type="number" inputmode="numeric" class="cq-num" value="' + esc(rp.a) + '" placeholder="數字">' +
          (v0 !== undefined && rp.op !== '>=' && rp.op !== '<' ? '<p class="cs-hint">原本是「' + esc(ruleSent(v0)) + '」，改了就會換成上面選的</p>' : ''),
        read: function () {
          var o = el.querySelector('.cq-ops .on').dataset.op, a = el.querySelector('.cq-num').value;
          if (a === '') { A.toast('請填數字'); return false; }
          var v = o === '>=' ? +a : '<' + (+a);
          if (v0 !== undefined && JSON.stringify(ruleParts(v0)) === JSON.stringify(ruleParts(v))) v = v0;
          put({ t: t, m: m, v: v }, i); return true;
        } };
    }
    // 好幾個選一些（時段、星期、月份、哪些人）
    function chipsForm(t, title, opts, head) {
      var i = find(t), on = i >= 0 ? rows[i].v.map(String) : [];
      if (head) on = i >= 0 && rows[i].v[0] === head ? rows[i].v.slice(1).map(String) : [];
      return { title: title, form: '<div class="cs-chips cq-chips">' + opts.map(function (o) { return '<button type="button" class="' + (on.indexOf(String(o[0])) >= 0 ? 'on' : '') + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div><p class="cs-hint">' + (head ? '可以選好幾組（每一組都要比較低）' : (/^not/.test(t) || t === 'use' || t === 'item') && t !== 'noItem' || t === 'awakened' || t === 'lover' || t === 'couple' ? '可以選好幾個（每一個都要符合）' : '可以選好幾個（其中一個符合就算）') + '</p>',
        read: function () {
          var v = [].map.call(el.querySelectorAll('.cq-chips .on'), function (b) { return b.dataset.v; });
          if (t === 'weekday' || t === 'month') v = v.map(Number);
          if (!v.length) { if (i >= 0) drop(i); else { stack = []; paint(); } return true; }
          if (head) v = [head].concat(v);
          put({ t: t, v: v }, i); return true;
        } };
    }
    function dateForm(fromOnly) {
      var i = find('date'), v = i >= 0 ? rows[i].v : '', d = Array.isArray(v) ? v : [v, ''];
      if (fromOnly === true && !d[1]) d[1] = String((D().game || {}).endDate || '').slice(5);
      var iso = function (md) { return md ? isoOfMd(GG, String(md).replace(/^(\d)-/, '0$1-').replace(/-(\d)$/, '-0$1')) : ''; };
      return { title: '日期', form: '<label class="cq-lbl">從哪一天<input type="date" class="cq-d1" value="' + esc(iso(d[0])) + '"' + (A.dateRange ? A.dateRange() : '') + '></label><label class="cq-lbl">到哪一天（只有一天就不用填）<input type="date" class="cq-d2" value="' + esc(iso(d[1])) + '"' + (A.dateRange ? A.dateRange() : '') + '></label>',
        read: function () {
          var a = el.querySelector('.cq-d1').value, b = el.querySelector('.cq-d2').value;
          if (!a) { A.toast('請選日期'); return false; }
          var nv = b && b.slice(5) !== a.slice(5) ? [a.slice(5), b.slice(5)] : a.slice(5);
          if (i >= 0 && JSON.stringify([].concat(rows[i].v).map(function (x) { return String(x).replace(/^(\d)-/, '0$1-').replace(/-(\d)$/, '-0$1'); })) === JSON.stringify([].concat(nv))) nv = rows[i].v;
          put({ t: 'date', v: nv }, i); return true;
        } };
    }
    // 機率：其他條件都成立的日子，每天有幾 % 機會成立（成立過一次就一直算成立）
    function chanceForm() {
      var i = find('chance'), v0 = i >= 0 ? rows[i].v : '', e0 = i >= 0 ? rows[i].e : undefined;
      return { title: '隨機（機率）', form: '<label class="cq-lbl">每天有幾 % 的機會<input type="number" inputmode="numeric" min="1" max="100" class="cq-num" value="' + esc(v0) + '" placeholder="例如 15"></label>' +
          '<label class="check cq-lbl"><input type="checkbox" class="cq-rep"' + (e0 != null ? ' checked' : '') + '> 可以重複（抽中的那天成立，之後還會再抽）</label>' +
          '<label class="cq-lbl">重複的話：抽中後至少隔幾天才再抽<input type="number" inputmode="numeric" min="1" class="cq-every" value="' + esc(e0 != null ? e0 : 7) + '"></label>' +
          '<p class="cs-hint">其他條件都成立的那幾天，每天抽一次</p>',
        read: function () {
          var a = +el.querySelector('.cq-num').value, rep = el.querySelector('.cq-rep').checked, ev = +el.querySelector('.cq-every').value;
          if (!(a > 0 && a <= 100)) { A.toast('請填 1～100'); return false; }
          if (rep && !(ev >= 1)) { A.toast('隔幾天請填 1 以上'); return false; }
          put({ t: 'chance', v: a, e: rep ? ev : undefined }, i); return true;
        } };
    }
    // 做過／沒做過；劇情、選項、線索再多「以前的輪」兩個（時間循環用；不用就不要選）
    function flagPick(title, f, yes, no, prevToo) {
      var i = findFlag(f), j = findFlag(f, true), its = [{ label: yes, on: i >= 0 && !rows[i].neg, go: function () { put({ t: 'flag', f: f, neg: false }, i); } }, { label: no, on: i >= 0 && rows[i].neg, go: function () { put({ t: 'flag', f: f, neg: true }, i); } }];
      if (prevToo) its.push({ label: '以前某一輪' + yes, hint: '時間循環', on: j >= 0 && !rows[j].neg, go: function () { put({ t: 'flag', f: f, neg: false, prev: true }, j); } },
        { label: '以前的輪都' + no, hint: '時間循環', on: j >= 0 && rows[j].neg, go: function () { put({ t: 'flag', f: f, neg: true, prev: true }, j); } });
      return list(title, its);
    }
    // 正反同一張表：上面選「是／不是」（例：已經覺醒／還沒覺醒），下面選人；idx = 正在改的那一行
    function negForm(tA, tB, lA, lB, title, opts, idx) {
      var r0 = idx != null && idx >= 0 ? rows[idx] : null, k0 = r0 ? r0.t : tA, on = r0 ? r0.v.map(String) : [];
      return { title: title, form: '<div class="cq-ops"><button type="button" data-op="' + tA + '"' + (k0 === tA ? ' class="on"' : '') + '>' + esc(lA) + '</button><button type="button" data-op="' + tB + '"' + (k0 === tB ? ' class="on"' : '') + '>' + esc(lB) + '</button></div>' +
          '<div class="cs-chips cq-chips">' + opts.map(function (o) { return '<button type="button" class="' + (on.indexOf(String(o[0])) >= 0 ? 'on' : '') + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>',
        read: function () {
          var k = el.querySelector('.cq-ops .on').dataset.op, v = [].map.call(el.querySelectorAll('.cq-chips .on'), function (b) { return b.dataset.v; });
          var j = find(k); if (j === idx) j = -1;
          if (!v.length) { if (r0) drop(idx); else { stack = []; paint(); } return true; }
          if (j >= 0) { rows[j].v = rows[j].v.map(String).concat(v.filter(function (x) { return rows[j].v.map(String).indexOf(x) < 0; })); if (r0) drop(idx); else put(rows[j], j); return true; }
          put({ t: k, v: v }, r0 ? idx : -1); return true;
        } };
    }
    // 兩位成員在一起／沒有在一起：先選是不是，再選兩個人
    function pgCouple() { return list('兩位成員', [{ label: '在一起', go: function () { return pgPair('couple'); } }, { label: '沒有在一起', go: function () { return pgPair('notCouple'); } }]); }
    // 已經覺醒的人數（包含「全部覺醒」「還沒全部覺醒」）
    function pgAwakeN() {
      var ia = find('allAwake'), ic = find('awakeCount');
      return list('已經覺醒的人數', [{ label: allAwakeT(), on: ia >= 0 && rows[ia].v, go: function () { put({ t: 'allAwake', v: true }, ia); } },
        { label: '還沒有全部覺醒', on: ia >= 0 && !rows[ia].v, go: function () { put({ t: 'allAwake', v: false }, ia); } },
        { label: '自訂人數…', on: ic >= 0, go: function () { return ruleForm('awakeCount', undefined, '已經覺醒幾位'); } }]);
    }
    // 道具：現在背包裡有／拿到過（用掉也算）／沒有
    function pgItem(id0) {
      var nm = itemNm(id0), has = function (t) { var i = find(t); return i >= 0 && rows[i].v.map(String).indexOf(String(id0)) >= 0; };
      var setT = function (t) {   // 拿掉這個道具在其他種類裡的，再加進 t
        ['item', 'noItem'].forEach(function (k) { var i = find(k); if (i >= 0 && k !== t) { rows[i].v = rows[i].v.filter(function (x) { return String(x) !== String(id0); }); if (!rows[i].v.length) rows.splice(i, 1); } });
        var fi = findFlag('item_' + id0); if (fi >= 0 && t !== 'got') rows.splice(fi, 1);
        if (t === 'got') { if (findFlag('item_' + id0) < 0) put({ t: 'flag', f: 'item_' + id0, neg: false }); else { stack = []; paint(); } return; }
        var i = find(t); if (i >= 0) { if (rows[i].v.map(String).indexOf(String(id0)) < 0) rows[i].v.push(String(id0)); put(rows[i], i); } else put({ t: t, v: [String(id0)] });
      };
      return list('「' + nm + '」', [{ label: '現在背包裡有', on: has('item'), go: function () { setT('item'); } },
        { label: '拿到過（用掉了也算）', on: findFlag('item_' + id0) >= 0, go: function () { setT('got'); } },
        { label: '背包裡沒有', on: has('noItem'), go: function () { setT('noItem'); } }]);
    }
    function pgItems() { return list('哪個道具', itemOpts().map(function (x) { return { label: x[1], go: function () { return pgItem(x[0]); } }; })); }
    // 漏接電話：某位成員幾次，或某一通
    function pgMissed() {
      var R = rooms(), inc = ((D().kakao || {}).incoming || []).filter(function (c) { return c.declineFlag; });
      return list('漏接電話', [['all', '所有人加起來']].concat(R).map(function (x) { return { label: x[1], hint: '幾次', go: function () { return ruleForm('missed', x[0], '漏接' + x[1] + '的電話幾次'); } }; })
        .concat(inc.map(function (c) { return { label: incLabel(c), hint: '這一通', go: function () { return flagPick(incLabel(c), c.declineFlag, '漏接了', '沒有漏接（接了或還沒打來）'); } }; })));
    }
    // 看過某個東西：看過／沒看過／自訂次數
    function pgViewOne(k) {
      var i = find('viewed', k), v0 = i >= 0 ? String(rows[i].v) : '';
      return list(viewName(k), [{ label: '看過', on: v0 === '1' || v0 === '>=1', go: function () { put({ t: 'viewed', m: k, v: 1 }, i); } },
        { label: '沒看過', on: v0 === '<1', go: function () { put({ t: 'viewed', m: k, v: '<1' }, i); } },
        { label: '看了幾次…', on: i >= 0 && ['1', '>=1', '<1'].indexOf(v0) < 0, go: function () { return ruleForm('viewed', k, '看了' + viewName(k) + '幾次'); } }]);
    }
    // 在手機做過…：先選誰的手機（自己／成員），再選做了什麼
    function phoneActs(m) {
      var mine = !m, dd = mine ? D() : (SORT.phoneView ? SORT.phoneView(D(), m) : D()), who = mine ? '自己的手機' : nameOf(m) + '的手機', pre = mine ? '' : 'act_' + m + '_';
      var its = mine ? [] : MEMBER_ACTS.map(function (a) { var f = (a[0] === 'unlock' ? 'unlock_' : 'act_' + m + '_') + (a[0] === 'unlock' ? m : a[0]);
        return { label: a[1], go: function () { return flagPick(who + '：' + a[1], f, '做過', '沒做過'); } }; });
      return list('用' + who, its.concat([
        { label: '在地圖「去」了某個地點', go: function () { var ps = ((dd.map || {}).pins || []).filter(function (p) { return p && p.go; });
          if (!ps.length) { A.toast('地圖還沒有勾「可以去這裡」的地標'); return; }
          return list('去了哪裡', ps.map(function (p) { return { label: p.name || p.id, go: function () { return flagPick(who + '：去了「' + (p.name || p.id) + '」', pre + 'mapgo_' + p.id, '去過', '沒去過'); } }; })); } },
        { label: '在購物買了某個商品', go: function () { var xs = ((dd.shop || {}).items || []).filter(function (x) { return x && x.buy; });
          if (!xs.length) { A.toast(who + '的購物還沒有可以買的商品'); return; }
          return list('買了什麼', xs.map(function (x) { return { label: x.name || x.id, go: function () { return flagPick(who + '：買了「' + (x.name || x.id) + '」', pre + 'buy_' + x.id, '買過', '沒買過'); } }; })); } },
        { label: '看過某個東西（網頁、備忘錄、照片…）', hint: mine ? '' : '自己的手機才有', go: function () { if (!mine) { A.toast('「看過」只記自己手機的'); return; } return pgView('viewed'); } }].filter(function (x) { return mine || !/^看過/.test(x.label); })));
    }
    function pgPhone() { return list('誰的手機', [{ label: '自己的手機', go: function () { return phoneActs(null); } }].concat(cast.map(function (x) { return { label: x[1] + '的手機', go: function () { return phoneActs(x[0]); } }; }))); }
    function pairKey(a, b) {
      var i = -1; [a + '-' + b, b + '-' + a].forEach(function (k) { if (i < 0) { var j = find('pair', k); if (j >= 0) i = j; } });
      return i >= 0 ? rows[i].m : [a, b].sort().join('-');
    }
    // 常用的幾種（捷徑：直接跳到那一頁）
    function pgScenes(onPick) {
      if (!ST[GG] || ST[GG].state !== 'ready') { A.toast('劇情讀取中…'); Promise.resolve(load(GG)).then(function () { if (ST[GG] && ST[GG].state === 'ready') inG(GG, function () { open(pgScenes(onPick)); }); }); return; }
      var cats = {}; Object.keys(ST[GG].scenes).forEach(function (k) { var m = sceneMeta(k); (cats[m.cat] = cats[m.cat] || []).push({ k: k, m: m }); });
      return list('哪一類', SCAT.filter(function (c2) { return cats[c2]; }).map(function (c2) { return { label: c2, hint: cats[c2].length + ' 段', go: function () {
        return list(c2, cats[c2].sort(function (a, b) { return a.m.sort - b.m.sort || (a.k < b.k ? -1 : 1); }).map(function (x) { return { label: x.m.title, go: function () { return onPick ? onPick('scene_' + x.k) : flagPick(x.m.title, 'scene_' + x.k, '看過', '沒看過', true); } }; }));
      } }; }));
    }
    function pgChoices(onPick) {
      if (!ST[GG] || ST[GG].state !== 'ready') { A.toast('劇情讀取中…'); Promise.resolve(load(GG)).then(function () { if (ST[GG] && ST[GG].state === 'ready') inG(GG, function () { open(pgChoices(onPick)); }); }); return; }
      var fm = flagMap(), fs = Object.keys(fm);
      if (!fs.length) { A.toast('劇情裡還沒有記下來的選擇'); return; }
      return list('玩家做過的選擇', fs.map(function (f) { return { label: fm[f], go: function () { return onPick ? onPick(f) : flagPick(fm[f], f, '做過', '沒做過', true); } }; }));
    }
    function pgClues(onPick) {
      return memberList('誰的線索', function (m) {
        return list(nameOf(m) + '的線索', allClues().filter(function (k) { return k.replace(/_\d+$/, '') === m; }).map(function (k) { return { label: clueName(k), go: function () { return onPick ? onPick('clue_' + k) : flagPick(clueName(k), 'clue_' + k, '找到了', '還沒找到', true); } }; }));
      });
    }
    // 延遲：某件事（看過劇情、選了選項、找到線索）之後過了幾天
    function sinceForm(f) {
      var i = find('since', f), v0 = i >= 0 ? rows[i].v : undefined, rp = ruleParts(v0), lt = rp.op === '<';
      return { title: '之後過了幾天', form: '<p class="cs-hint">' + esc(flagName(f)) + '</p><div class="cq-ops"><button type="button" data-op=">="' + (lt ? '' : ' class="on"') + '>過了至少</button><button type="button" data-op="<"' + (lt ? ' class="on"' : '') + '>還不到</button></div>' +
          '<input type="number" inputmode="numeric" min="0" class="cq-num" value="' + esc(rp.a === '' ? '' : rp.a) + '" placeholder="幾天"><p class="cs-hint">0 = 當天就算</p>',
        read: function () {
          var o = el.querySelector('.cq-ops .on').dataset.op, a = el.querySelector('.cq-num').value;
          if (a === '' || +a < 0) { A.toast('請填天數'); return false; }
          put({ t: 'since', m: f, v: o === '<' ? '<' + (+a) : +a }, i); return true;
        } };
    }
    function pgSince() {
      return list('哪件事之後', [
        { label: '看過某段劇情', go: function () { return pgScenes(sinceForm); } },
        { label: '玩家選了某個選項', go: function () { return pgChoices(sinceForm); } },
        { label: '找到某個覺醒線索', go: function () { return pgClues(sinceForm); } }]);
    }
    // 命名條件：選好幾個（每一個都要成立）；也可以新增
    function pgUse() {
      var opts = condsAll();
      if (!opts.length) return list('命名條件', [{ label: '＋ 新增命名條件…', go: addUse }]);
      var pg = chipsForm('use', '符合哪些命名條件', opts);
      pg.form += '<button type="button" class="cq-add ghost" data-cq="usenew">＋ 新增命名條件…</button>';
      return pg;
    }
    function addUse() {
      A.ask('新增命名條件', [{ key: 'n', label: '名字（例：第一次覺醒後的晚上）', value: '' }], '下一步：設條件').then(function (r) {
        if (!r || !String(r.n).trim()) return;
        inG(GG, function () { return condEdit(undefined, '「' + String(r.n).trim() + '」的條件'); }).then(function (nc) {
          if (nc == null) return;
          newCond(GG, String(r.n).trim(), nc).then(function (id) {
            if (!id) return;
            var i = find('use'), v = i >= 0 ? rows[i].v.slice() : []; v.push(id);
            inG(GG, function () { stack = []; put({ t: 'use', v: v }, i); });
          });
        });
      });
    }
    // 玩家的反應：漏接、已讀不回
    function pgReact() {
      var R = rooms();
      return list('玩家的反應', [
        { label: '漏接電話', go: pgMissed },
        { label: '已讀不回幾天', go: function () { return list('哪個聊天室', R.map(function (x) { return { label: x[1], go: function () { return ruleForm('noReply', x[0], x[1] + '已讀不回幾天'); } }; })); } },
        { label: '看過某個東西（幾次）', go: function () { return pgView('viewed'); } },
        { label: '在某個東西停了幾秒', go: function () { return pgView('stayed'); } },
        { label: '在手機做過…（自己或成員的手機）', go: pgPhone }]);
    }
    // 看了幾次（viewed）、停了幾秒（stayed，離開又回來會加起來）：網頁、備忘錄、照片、貼文…
    function pgView(t) {
      var gs = viewGroups();
      if (!gs.length) { A.toast('還沒有可以選的東西'); return; }
      return list(t === 'viewed' ? '看了什麼' : '停在什麼上面', gs.map(function (g) { return { label: g[0], hint: g[1].length + ' 個', go: function () {
        return list(g[0], g[1].map(function (x) { return { label: x[1], go: function () { return t === 'viewed' ? pgViewOne(x[0]) : ruleForm(t, x[0], '在' + viewName(x[0]) + '總共停了幾秒'); } }; }));
      } }; }));
    }
    // 自訂數值
    function pgVars() {
      return list('自訂數值', varsList().map(function (v) { return { label: v.name || v.id, hint: v.start ? '一開始 ' + v.start : '', go: function () { return ruleForm('vars', v.id, '「' + (v.name || v.id) + '」'); } }; })
        .concat([{ label: '＋ 新增一個數值…', go: function () {
          askNewVar(GG).then(function (id) { if (id) inG(GG, function () { open(ruleForm('vars', id, '「' + varName(id) + '」')); }); });
        } }]));
    }
    function pgAff() { return memberList('誰的好感度', function (m) { return thrForm('aff', m, nameOf(m) + '的好感度'); }); }
    function pgPair(t, title) {
      return memberList('第一位', function (a) { return memberList(nameOf(a) + '和誰', function (b) {
        if (t === 'pair') { var k = pairKey(a, b); return thrForm('pair', k, pairN(k) + '的關係'); }
        var i = find(t), k2 = [a, b].sort().join('-'), v = i >= 0 ? rows[i].v.slice() : [];
        if (v.indexOf(k2) < 0 && v.indexOf(b + '-' + a) < 0 && v.indexOf(a + '-' + b) < 0) v.push(k2);
        put({ t: t, v: v }, i);
      }, a); });
    }
    var TEMPLATES = [
      { label: '好感度到了', go: pgAff },
      { label: '看過某段劇情', go: pgScenes },
      { label: '玩家選過某個選項', go: pgChoices },
      { label: '找到覺醒線索', go: pgClues },
      { label: '某位成員覺醒後', go: function () { return negForm('awakened', 'notAwakened', '已經覺醒', '還沒覺醒', '覺醒', cast, find('awakened')); } },
      { label: '從某天開始', go: function () { return dateForm(true); } },
      { label: '隨機某一天', go: chanceForm },
      { label: '某件事之後過幾天', go: pgSince },
      { label: '自訂數值', go: pgVars }
    ];
    // 更多條件（比較少用）
    function pgMore() {
      var acts = (((D().plan || {}).activities) || []).map(function (y) { return y.id; });
      if (!acts.length) acts = ['club', 'volunteer', 'sports', 'council', 'games', 'karaoke'];
      var pairs = []; cast.forEach(function (a, i) { cast.slice(i + 1).forEach(function (b) { pairs.push([a[0] + '-' + b[0], a[1] + '×' + b[1]]); }); });
      return list('更多條件', [
        { label: '某一組的關係比其他組都高', go: function () { return memberList('第一位', function (a) { return memberList(nameOf(a) + '和誰', function (b) {
          var top = [a, b].sort().join('-'), i = find('pairTop');
          return chipsForm('pairTop', pairN(top) + '要比哪幾組高', pairs.filter(function (x) { return x[0] !== top; }), top);
        }, a); }); } },
        { label: '去過某個日程幾次', go: function () { return list('哪個日程', acts.map(function (a) { return { label: actLabel(a), go: function () { return ruleForm('visits', a, '去' + actLabel(a) + '幾次'); } }; })); } },
        { label: '後日談', go: function () { return list('後日談', [
          { label: '和某位成員的戀人版', go: function () { return memberList('和誰', function (m) { put({ t: 'epLover', v: m }, find('epLover')); }); } },
          { label: '和某位成員的友誼版', go: function () { return memberList('和誰', function (m) { put({ t: 'epFriend', v: m }, find('epFriend')); }); } },
          { label: '兩位成員在一起的那段', go: function () { return memberList('第一位', function (a) { return memberList(nameOf(a) + '和誰', function (b) { put({ t: 'epCouple', v: [a, b].sort().join('-') }, find('epCouple')); }, a); }); } },
          { label: '兩位成員的友誼版', go: function () { return memberList('第一位', function (a) { return memberList(nameOf(a) + '和誰', function (b) { put({ t: 'epPairFriend', v: [a, b].sort().join('-') }, find('epPairFriend')); }, a); }); } }]); } }
      ]);
    }
    function root() {
      return list('加條件', [
        { label: '時間', go: function () { return list('時間', [
          { label: '日期', go: dateForm },
          { label: '時段', go: function () { return chipsForm('phase', '時段', PHASES); } },
          { label: '星期幾', go: function () { return chipsForm('weekday', '星期幾', WD.split('').map(function (w, j) { return [j, '星期' + w]; })); } },
          { label: '幾月', go: function () { return chipsForm('month', '幾月', [9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8].map(function (m) { return [m, m + ' 月']; })); } },
          { label: '隨機（機率）', go: chanceForm },
          { label: '遊戲第幾天', go: function () { return ruleForm('day', undefined, '遊戲第幾天'); } },
          { label: '第幾輪（時間循環）', go: function () { return ruleForm('loop', undefined, '第幾輪'); } },
          { label: '倒數剩下幾秒', go: function () { return ruleForm('timeLeft', undefined, '倒數剩下的秒數'); } }]); } },
        { label: '好感度', go: pgAff },
        { label: '兩人關係', go: function () { return memberList('第一位', function (a) { return memberList(nameOf(a) + '和誰', function (b) { var k = pairKey(a, b); return thrForm('pair', k, pairN(k) + '的關係'); }, a); }); } },
        { label: '覺醒', go: function () { return list('覺醒', [
          { label: '覺醒值', go: function () { return memberList('誰的覺醒值', function (m) { return ruleForm('awake', m, nameOf(m) + '的覺醒值'); }); } },
          { label: '誰覺醒了／還沒覺醒', go: function () { return negForm('awakened', 'notAwakened', '已經覺醒', '還沒覺醒', '覺醒', cast, -1); } },
          { label: '已經覺醒的人數', hint: '含全部覺醒', go: pgAwakeN },
          { label: '找到的覺醒線索', go: pgClues }]); } },
        { label: '戀愛', go: function () { return list('戀愛', [
          { label: '是／不是玩家的戀人', go: function () { return negForm('lover', 'notLover', '是戀人', '不是戀人', '玩家的戀人', cast, -1); } },
          { label: '兩位成員在一起／沒有在一起', go: pgCouple }]); } },
        { label: '劇情進度', go: function () { return list('劇情進度', [
          { label: '看過的劇情', go: function () { return pgScenes(); } },
          { label: '玩家做過的選擇', go: function () { return pgChoices(); } },
          { label: '某件事之後過了幾天', go: pgSince }]); } },
        A.simple() ? null : { label: '自訂數值', go: pgVars },
        { label: '玩家的反應', go: pgReact },
        A.simple() ? null : { label: '命名條件', go: pgUse },
        itemOpts().length ? { label: '道具', go: pgItems } : null,
        A.simple() ? { label: '進階…', go: function () { return list('進階', [
          { label: '自訂數值', go: pgVars },
          { label: '命名條件', go: pgUse },
          { label: '更多條件', go: pgMore }]); } }
          : { label: '更多條件', go: pgMore }
      ].filter(Boolean));
    }
    // 點一句已經有的條件：打開那種條件的表單
    function editRow(i) {
      var r = rows[i];
      if (r.t === 'date') return dateForm();
      if (r.t === 'phase') return chipsForm('phase', '時段', PHASES);
      if (r.t === 'weekday') return chipsForm('weekday', '星期幾', WD.split('').map(function (w, j) { return [j, '星期' + w]; }));
      if (r.t === 'month') return chipsForm('month', '幾月', [9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8].map(function (m) { return [m, m + ' 月']; }));
      if (r.t === 'awakened' || r.t === 'notAwakened') return negForm('awakened', 'notAwakened', '已經覺醒', '還沒覺醒', '覺醒', cast, i);
      if (r.t === 'lover' || r.t === 'notLover') return negForm('lover', 'notLover', '是戀人', '不是戀人', '玩家的戀人', cast, i);
      if (r.t === 'couple') return chipsForm('couple', '在一起', r.v.map(function (k) { return [k, pairN(k)]; }));
      if (r.t === 'chance') return chanceForm();
      if (r.t === 'vars') return ruleForm('vars', r.m, '「' + varName(r.m) + '」');
      if (r.t === 'since') return sinceForm(r.m);
      if (r.t === 'use') return pgUse();
      if (r.t === 'viewed') return pgViewOne(r.m);
      if (r.t === 'stayed') return ruleForm('stayed', r.m, '在' + viewName(r.m) + '總共停了幾秒');
      if (r.t === 'missed') return ruleForm('missed', r.m, '漏接' + roomN(r.m) + '的電話幾次');
      if (r.t === 'noReply') return ruleForm('noReply', r.m, roomN(r.m) + '已讀不回幾天');
      if (r.t === 'day' || r.t === 'loop') return ruleForm(r.t, undefined, r.t === 'day' ? '遊戲第幾天' : '第幾輪');
      if (r.t === 'aff') return thrForm('aff', r.m, nameOf(r.m) + '的好感度');
      if (r.t === 'awake') return ruleForm(r.t, r.m, nameOf(r.m) + '的覺醒值');
      if (r.t === 'pair') return thrForm('pair', r.m, pairN(r.m) + '的關係');
      if (r.t === 'allAwake') return pgAwakeN();
      if (r.t === 'item' || r.t === 'noItem') return negForm('item', 'noItem', '背包裡有', '背包裡沒有', '道具', itemOpts(), i);
      if (r.t === 'notCouple') return chipsForm('notCouple', '沒有在一起', r.v.map(function (k) { return [k, pairN(k)]; }));
      if (r.t === 'pairTop') { var pairs = []; cast.forEach(function (a, j) { cast.slice(j + 1).forEach(function (b) { pairs.push([a[0] + '-' + b[0], a[1] + '×' + b[1]]); }); }); return chipsForm('pairTop', pairN(r.v[0]) + '要比哪幾組高', pairs.filter(function (x) { return x[0] !== r.v[0]; }), r.v[0]); }
      if (r.t === 'visits') return ruleForm('visits', r.m, '去' + actLabel(r.m) + '幾次');
      if (r.t === 'awakeCount') return pgAwakeN();
      if (r.t === 'timeLeft') return ruleForm('timeLeft', undefined, '倒數剩下的秒數');
      if (EP_T[r.t]) return pgMore().items[3].go();
      if (r.t === 'flag') { var f = String(r.f);
        if (/^item_/.test(f)) return pgItem(f.slice(5));
        return /^clue_/.test(f) ? flagPick(clueName(f.slice(5)), f, '找到了', '還沒找到', true) : /^scene_/.test(f) ? flagPick(sceneT(f.slice(6)), f, '看過', '沒看過', true) : r.prev ? prevPick(f) : flagPick(flagName(f), f, '做過', '沒做過', !!flagMap()[f]); }
    }
    function paint() {
      var card = el.querySelector('.cs-card'), pg = stack[stack.length - 1], h;
      if (!pg) {
        var empty = !rows.length && !restText && !anyL.length && !notL.length;
        var sub = function (L, kind, i) { return '<div class="cq-row"><button type="button" class="cq-t" data-sub="' + kind + ':' + i + '">' + esc(condSummary(L[i])) + '</button><button type="button" class="cq-x" data-subdel="' + kind + ':' + i + '" aria-label="拿掉">✕</button></div>'; };
        h = '<div class="cs-head"><button type="button" data-cs="cancel">取消</button><b>' + esc(title || '條件') + '</b><button type="button" class="ok" data-cs="ok">完成</button></div><div class="cs-body">' +
          (empty ? '<p class="cs-hint">沒有條件 = 一直都成立</p><div class="cq-tpl"><small>常用</small>' + TEMPLATES.map(function (t, i) { return '<button type="button" data-tpl="' + i + '">' + esc(t.label) + '</button>'; }).join('') + '</div>' : '') +
          (rows.length ? '<div class="cq-gh">全部都要符合</div>' : '') + '<div class="cq-rows">' +
          rows.map(function (r, i) { return '<div class="cq-row"><button type="button" class="cq-t" data-row="' + i + '">' + esc(rowText(r)) + '</button><button type="button" class="cq-x" data-del="' + i + '" aria-label="拿掉">✕</button></div>'; }).join('') +
          (restText ? '<div class="cq-row"><span class="cq-t">還有其他進階條件（在最下面的「進階」）</span></div>' : '') +
          '</div><button type="button" class="cq-add" data-cq="add">＋ 加條件</button>' +
          (anyL.length ? '<div class="cq-gh">其中一個符合就好<small>下面任何一組成立就算（和上面的條件一起看）</small></div><div class="cq-rows">' + anyL.map(function (x, i) { return (i ? '<div class="cq-or">或</div>' : '') + sub(anyL, 'any', i); }).join('') + '</div><button type="button" class="cq-add ghost" data-cq="anyadd">＋ 再加一組「或」</button>' : '') +
          (notL.length ? '<div class="cq-gh">不能符合<small>下面任何一組成立就不算</small></div><div class="cq-rows">' + notL.map(function (x, i) { return sub(notL, 'not', i); }).join('') + '</div><button type="button" class="cq-add ghost" data-cq="notadd">＋ 再加一組不能符合的</button>' : '') +
          (A.simple() ? '<details class="cs-adv"' + (cur.advOpen ? ' open' : '') + '><summary>進階…（其中一個符合就好、不能符合、直接寫）</summary>' : '') +
          (!title && (!anyL.length || !notL.length) ? '<div class="cq-more">' + (anyL.length ? '' : '<button type="button" data-cq="anyadd">＋ 其中一個符合就好…<small>例：好感度到了，或是看過某段劇情</small></button>') +
            (notL.length ? '' : '<button type="button" data-cq="notadd">＋ 不能符合…<small>例：已經和別人在一起就不出現</small></button>') + '</div>' : '') +
          '<details class="cs-adv"><summary>進階（給熟悉程式的人）</summary><textarea id="cs-rest" class="mono" rows="3">' + esc(restText) + '</textarea></details>' + (A.simple() ? '</details>' : '') + '</div>';
      } else {
        h = '<div class="cs-head"><button type="button" data-cq="back">‹ 返回</button><b>' + esc(pg.title) + '</b><span class="cq-sp"></span></div><div class="cs-body">' +
          (pg.items ? (pg.items.length ? '<div class="cq-list">' + pg.items.map(function (it, i) { return '<button type="button" data-pick="' + i + '" class="' + (it.on ? 'on' : '') + '"><span>' + esc(it.label) + (it.hint ? '<small>' + esc(it.hint) + '</small>' : '') + '</span><i>' + (it.on ? '✓' : '›') + '</i></button>'; }).join('') + '</div>' : '<p class="cs-hint">這裡還沒有可以選的</p>')
            : pg.form + '<button type="button" class="cq-ok" data-cq="formok">確定</button>') + '</div>';
      }
      card.innerHTML = h;
      var bd = card.querySelector('.cs-body'); if (bd) bd.scrollTop = 0;
      var num = card.querySelector('.cq-num'); if (num) setTimeout(function () { num.focus(); }, 50);
    }
    function inGame(fn) { return function (e) { var k0 = kkGame; kkGame = GG; try { fn(e); } finally { kkGame = k0; } }; }
    function open(pg) { if (pg) { stack.push(pg); paint(); } }
    return new Promise(function (res) {
      el = document.createElement('div'); el.className = 'cs cq'; el.innerHTML = '<div class="cs-bg" data-cs="cancel"></div><div class="cs-card"></div>'; document.body.appendChild(el);
      document.body.classList.add('noscroll');
      function close(v) { el.remove(); document.body.classList.remove('noscroll'); res(v); }
      inGame(paint)();
      el.addEventListener('input', function (e) { if (e.target.id === 'cs-rest') { restText = e.target.value.trim(); dirty = true; } });
      el.addEventListener('click', inGame(function (e) {
        var b = e.target.closest('button, [data-cs]'); if (!b) return;
        var d = b.dataset;
        if (d.cs === 'cancel') { close(null); return; }
        if (d.cq === 'back') { stack.pop(); paint(); return; }
        if (d.cq === 'add') { open(root()); return; }
        if (d.tpl != null) { open(TEMPLATES[+d.tpl].go()); return; }
        if (d.cq === 'anyadd' || d.cq === 'notadd' || d.sub != null) {
          var q = d.sub ? d.sub.split(':') : [d.cq === 'anyadd' ? 'any' : 'not', -1], L = q[0] === 'any' ? anyL : notL, ix = +q[1];
          condEdit(ix >= 0 ? L[ix] : undefined, q[0] === 'any' ? (ix >= 0 ? '這一組（或）' : '再加一組「或」') : '不能符合的條件').then(function (nc) {
            if (nc === null) return;
            if (nc === undefined) { if (ix >= 0) L.splice(ix, 1); }
            else if (ix >= 0) L[ix] = nc; else L.push(nc);
            dirty = true; inGame(paint)();
          });
          return;
        }
        if (d.subdel != null) { var q2 = d.subdel.split(':'); (q2[0] === 'any' ? anyL : notL).splice(+q2[1], 1); dirty = true; paint(); return; }
        if (d.del != null) { drop(+d.del); return; }
        if (d.row != null) { open(editRow(+d.row)); return; }
        if (d.pick != null) { var it = stack[stack.length - 1].items[+d.pick]; open(it.go()); return; }
        if (d.op) { b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); return; }
        if (b.closest('.cq-chips')) { b.classList.toggle('on'); return; }
        if (d.cq === 'formok') { stack[stack.length - 1].read(); return; }
        if (d.cq === 'usenew') { addUse(); return; }
        if (d.cs === 'ok') {
          if (!dirty) { close(c0 == null || c0 === '' ? undefined : c0); return; }
          var n = {};
          rows.forEach(function (r) {
            if (r.t === 'flag') { var k = r.prev ? (r.neg ? 'notBefore' : 'before') : r.neg ? 'notFlag' : 'flag'; (n[k] = n[k] || []).push(r.f); return; }
            if (r.t === 'aff' || r.t === 'pair' || r.t === 'awake' || r.t === 'visits' || r.t === 'vars' || r.t === 'since' || r.t === 'missed' || r.t === 'noReply' || r.t === 'viewed' || r.t === 'stayed') { (n[r.t] = n[r.t] || {})[r.m] = r.v; return; }
            if (r.t === 'chance') { n.chance = r.v; if (r.e != null) n.every = r.e; return; }
            if (MULTI_T.indexOf(r.t) >= 0) { if (r.v.length) n[r.t] = r.v.length === 1 ? r.v[0] : r.v.slice(); return; }
            n[r.t] = r.v;
          });
          ['flag', 'notFlag', 'before', 'notBefore'].forEach(function (k) { if (n[k] && n[k].length === 1) n[k] = n[k][0]; });
          if (anyL.length) n.any = anyL.slice();
          if (notL.length) n.not = notL.length === 1 ? notL[0] : { any: notL.slice() };
          if (restText) {
            var ro; try { ro = JSON.parse(restText); } catch (err) { A.toast('進階的格式有錯'); return; }
            if (Array.isArray(ro)) { close(rows.length ? [n].concat(ro) : ro); return; }
            Object.keys(ro).forEach(function (k) { n[k] = ro[k]; });
          }
          var o2 = {}; Object.keys(c).forEach(function (k) { if (k in n) o2[k] = n[k]; }); Object.keys(n).forEach(function (k) { if (!(k in o2)) o2[k] = n[k]; });
          if (!Object.keys(o2).length) { close(undefined); return; }
          if (typeof c0 === 'string' && Object.keys(o2).length === 1 && typeof o2.flag === 'string') { close(o2.flag); return; }
          close(o2);
        }
      }));
    });
  }
  function condClick(b) {
    var box = b.closest('.sx-cond'), inp = box.querySelector('input[type=hidden]'), c;
    try { c = inp.value ? JSON.parse(inp.value) : undefined; } catch (e) { c = undefined; }
    condEdit(c).then(function (nc) {
      if (nc === null) return;
      inp.value = nc === undefined ? '' : JSON.stringify(nc);
      box.querySelector('.sx-cond-t').textContent = condSummary(nc);
      b.textContent = nc === undefined ? '加條件' : '改條件';
      inp.dispatchEvent(new Event(inp.closest('.lv') || inp.closest('.sx-dchead') ? 'change' : 'input', { bubbles: true }));
    });
  }
  function whoName(who) {
    if (!who) return '';
    if (who === 'me') return '我（玩家）';
    var c = castOf(who); return c ? (c.short || c.name) : who;
  }
  var LK_APPS0 = [['kakao', 'KakaoTalk'], ['photos', '相簿'], ['notes', '備忘錄'], ['ig', 'Instagram'], ['x', 'X']];
  // 「拿手機查」可以開放的 App：主畫面上的 App（設定、道具除外）
  function lkAppList() {
    var site = (cur.game && ST[cur.game] && ST[cur.game].data && ST[cur.game].data.site) || {}, ic = ((site.home || D().home || {}).icons || []).filter(function (a) { return a && a.id && a.id !== 'settings' && a.id !== 'items'; });
    return ic.length ? ic.map(function (a) { return [a.id, a.label || a.id]; }) : LK_APPS0;
  }
  function lookupSummary(o) {
    o = o || {}; var site = (cur.game && ST[cur.game] && ST[cur.game].data && ST[cur.game].data.site) || {}, c = o.owner ? ((site.cast || D().cast || []).filter(function (x) { return x.id === o.owner; })[0]) : null;
    return (c ? (c.short || c.name) + ' 的手機' : '玩家的手機') + (o.apps && o.apps.length ? '（' + o.apps.map(function (a) { var x = lkAppList().filter(function (y) { return y[0] === a; })[0]; return x ? x[1] : a; }).join('、') + '）' : '') +
      (o.hint ? '・' + o.hint : '') + (o.until ? '・查到「' + condSummary(o.until) + '」才能回去' : '');
  }
  function stepKind(s) {
    if (s.choices) return 'choices';
    if (s.text != null) return 'text';
    if (s.puzzle) return 'puzzle';
    if (s.lookup) return 'lookup';
    if (s.media != null) return 'media';
    if (s.bg != null) return 'bg';
    if (s.wait || s.hold) return 'wait';
    return 'other';
  }

  function render() {
    if (play && (S.mode !== 'story' || !cur.key)) { clearTimeout(play.t); clearInterval(play.iv); play = null; }
    if (!wrap || (S.mode !== 'story' && S.mode !== 'cal')) return;
    var game = S.game, G = A.GAMES[game];
    if (cur.game !== game) { cur = { game: game, key: null, steps: null, sel: 0, q: cur.q || '', open: {}, status: '' }; }
    if (!G || !G.story) { wrap.innerHTML = '<div class="empty">這個遊戲的 sort.config.json 沒有設定 story，不能編輯劇情</div>'; return; }
    var st = ST[game];
    if (!st || st.state === 'idle') { load(game); return; }
    if (st.state === 'loading') { wrap.innerHTML = '<div class="empty"><span class="spin"></span><br>讀取劇情檔…</div>'; return; }
    if (st.state === 'error') { wrap.innerHTML = '<div class="banner err">讀不到劇情檔：' + esc(st.error) + '<br><button data-sx="reload">重新讀取</button></div>'; return; }
    cur.tab = S.mode === 'cal' ? 'cal' : 'scenes';   // 月曆：上面的「月曆」分頁
    var tab = cur.tab, tabs = '';   // 月曆：從劇情列表最上面那一列進去
    if (tab === 'cal') { wrap.innerHTML = tabs + calHTML(); paintStatus(); return; }
    wrap.innerHTML = tabs + '<div class="sx' + (cur.key ? ' has-scene' : '') + '">' + sideHTML() + '<div class="sx-main" id="sx-main">' + (cur.key ? mainHTML() : '<div class="empty">選一段劇情（或「新增」）</div>') + '</div></div>';
    if (cur.key) { setupPreview(); paintPreview(); paintStatus(); }
  }
  /* ---- 劇情的名字：代碼 → 看得懂的標題、分類 ---- */
  var SCAT = ['主畫面劇情', '主線劇情', '節日', '生日', '日程劇情', '日程劇情（隨機）', '14 日送禮', '愛情線', '告白', 'CP 線', '覺醒線索', '後日談', '結局', '開場與手機', '其他'];
  // 隨機劇情的名字用成員的編號（no：1 將太郎…6 炤熙、7 燦榮），不是成員 id
  function castByNo(d) { return (D().cast || []).filter(function (c) { return String(c.no != null ? c.no : String(c.id).replace(/^m/, '')) === String(d); })[0]; }
  function noName(d) { var c = castByNo(d); return c ? (c.short || c.name) : '成員'; }
  function noOf(id) { var c = castOf(id); return c ? String(c.no != null ? c.no : String(c.id).replace(/^m/, '')) : ''; }
  function mName(id) { var c = castOf(id); return c ? (c.short || c.name) : id; }
  function namesIn(t) { return String(t).replace(/m(\d)/g, function (x) { return mName(x); }).replace(/_/g, ' '); }
  function actLabel(a) { var x = (((D().plan || {}).activities) || []).filter(function (y) { return y.id === a; })[0]; return x ? (x.label || x.name || a) : ({ club: '社團', volunteer: '志工', sports: '運動', council: '學生會', games: '網咖', karaoke: 'KTV' }[a] || a); }
  function actOrder(a) { var acts = (((D().plan || {}).activities) || []).map(function (y) { return y.id; }), i = acts.indexOf(a); return i < 0 ? 99 : i; }
  function mdText2(md) { var m = /^(\d{1,2})-(\d{1,2})$/.exec(md || ''); if (!m) return md || ''; var iso = isoOfMd(cur.game, md), p = iso.split('-'); return (+m[1]) + '/' + (+m[2]) + '（' + '日一二三四五六'[new Date(+p[0], p[1] - 1, +p[2]).getDay()] + '）'; }
  function sceneMeta(k) {
    var r = sceneMeta0(k);
    if (!r.named && /[A-Za-z_]{2,}/.test(r.title.replace(/TRUE END|DREAM END|KTV|IG|X /g, ''))) {   // 還有代碼的樣子 → 用第一句台詞
      var st = ST[G0()], f = st && st.scenes[k] ? firstLine(st.files[st.scenes[k]].parts.scenes[k]) : '';
      r.title = f ? '「' + short(f, 16) + '」' : '（還沒有台詞的劇情）';
    }
    return r;
  }
  // 主畫面用到的劇情（開場、地圖地點、型態按鈕、回憶）
  function hubRef(k) {
    var H = D().hub || {}, has = function (list) { return [].concat(list || []).some(function (x) { return (x && typeof x === 'object' ? x.id : x) === k; }); };
    if (!(H.forms || []).length) return null;
    if (has(H.intro)) return { cat: '主畫面劇情', title: '開場' + ([].concat(H.intro).length > 1 ? ' ' + ([].concat(H.intro).indexOf(k) + 1) : ''), sort: 0 };
    var P = (H.map || {}).places || {}, pk = Object.keys(P).filter(function (q) { return has(P[q].scenes); })[0];
    if (pk) { var sc = [].concat(P[pk].scenes), i = sc.map(function (x) { return x && x.id || x; }).indexOf(k); return { cat: '主畫面劇情', title: '地點：' + (P[pk].name || pk) + (sc.length > 1 ? ' ' + (i + 1) : ''), sort: 100 + i }; }
    var hit = null; (H.forms || []).forEach(function (f) { (f.acts || []).forEach(function (a) { if (!hit && has(a.scenes)) { var sc = [].concat(a.scenes), i = sc.map(function (x) { return x && x.id || x; }).indexOf(k); hit = { cat: '主畫面劇情', title: (a.label || f.name) + (sc.length > 1 ? ' ' + (i + 1) : ''), sort: 50 + i }; } }); });
    if (hit) return hit;
    var PE = H.people || {}, mk = Object.keys(PE).filter(function (q) { return has(PE[q].memories); })[0];
    if (mk) return { cat: '主畫面劇情', title: '回憶：' + mName(mk), sort: 200 };
    return null;
  }
  function sceneMeta0(k) {
    var st = ST[G0()], m;
    var sch = []; st.order.forEach(function (p) { ((st.files[p].parts || {}).story || []).forEach(function (e) { if (e.scene === k) sch.push(e); }); });
    if (sch.length) { var e = sch[0]; return { cat: '主線劇情', title: mdText2(e.date), sort: mdKey(e.date) * 10 + ({ morning: 0, afterschool: 1, night: 2 }[e.phase] || 0) }; }
    var hol = (((D().plan || {}).holidays) || []).filter(function (h) { return h.scene === k; })[0];
    if (hol) return { cat: '節日', title: (hol.title || '節日') + '・' + mdText2(mdOf(hol.date)), sort: mdKey(mdOf(hol.date)) };
    if ((m = /^birthday_(m\d|me)$/.exec(k))) return { cat: '生日', title: (m[1] === 'me' ? '玩家' : mName(m[1])) + '的生日', sort: 0 };
    if ((m = /^act_([a-z]+)_(\d+)$/.exec(k))) return { cat: '日程劇情', title: actLabel(m[1]) + '・第 ' + m[2] + ' 次', sort: actOrder(m[1]) * 1000 + +m[2] };
    if ((m = /^rand_([a-z]+)_(\d+)$/.exec(k))) return { cat: '日程劇情（隨機）', title: actLabel(m[1]) + '・' + m[2].split('').map(noName).join('＋'), sort: actOrder(m[1]) * 1000 + +m[2] };
    if ((m = /^gift_(m\d)$/.exec(k))) return { cat: '14 日送禮', title: '送' + mName(m[1]) + '禮物', sort: 0 };
    if ((m = /^gift_by_(m\d)_(m\d)$/.exec(k))) return { cat: '14 日送禮', title: '請' + mName(m[1]) + '送' + mName(m[2]), sort: 1 };
    if ((m = /^love_(m\d)_(\d+)$/.exec(k))) return { cat: '愛情線', title: mName(m[1]) + '・第 ' + m[2] + ' 段', sort: +m[1].slice(1) * 10 + +m[2] };
    if ((m = /^confess_(m\d)$/.exec(k))) return { cat: '告白', title: '向' + mName(m[1]) + '告白', sort: 1 };
    if (/^confess_/.test(k)) return { cat: '告白', title: { confess_intro: '告白：開頭', confess_wait: '告白：等回覆' }[k] || namesIn(k), sort: 0 };
    if ((m = /^cp_(m\d)_(m\d)_(\d+)$/.exec(k))) return { cat: 'CP 線', title: mName(m[1]) + '×' + mName(m[2]) + '・第 ' + m[3] + ' 段', sort: 0 };
    if ((m = /^awake_(m\d)_(\d+)$/.exec(k))) return { cat: '覺醒線索', title: mName(m[1]) + '・線索 ' + m[2] + ' 之後', sort: +m[1].slice(1) * 10 + +m[2] };
    if ((m = /^clue_(.+_\d+)$/.exec(k)) && A.isClue(G0(), m[1])) return { cat: '覺醒線索', title: clueName(m[1]) + '（找到時）', sort: 99 };
    if ((m = /^ep_true_friend_(m\d)$/.exec(k))) return { cat: '後日談', title: mName(m[1]) + '（友情）', sort: 0 };
    if ((m = /^ep_true_pf_(m\d)_(m\d)$/.exec(k))) return { cat: '後日談', title: mName(m[1]) + '×' + mName(m[2]) + '（友情）', sort: 1 };
    if (/^ep_/.test(k)) return { cat: '後日談', title: namesIn(k.replace(/^ep_(true_)?/, '')).replace(/lover/, '戀人').replace(/couple/, '情侶'), sort: 2 };
    if (/^(ending|final)(_|$)/.test(k)) return { cat: '結局', title: { ending: '結局', ending_true: 'TRUE END', ending_dream1: 'DREAM END 1', ending_dream2: 'DREAM END 2', final_choice: '最後的選擇' }[k] || namesIn(k), sort: 0 };
    var hr = hubRef(k); if (hr) return hr;
    if (/^(intro|helper|free)_/.test(k)) return { cat: '開場與手機', title: { intro_wake: '開場：醒來', intro_bday: '開場：點了成員生日', intro_end: '開場：探索結束', helper_intro: '客服小精靈登場', free_phone: '自由使用手機', free_phone_ask: '要做什麼？' }[k] || namesIn(k), sort: 0 };
    var nm = sceneTitleComment(k);
    return { cat: '其他', title: nm || k, sort: 0, named: !!nm };
  }
  // 「其他」劇情：新增時取的名字寫在代碼前一行的註解（// 劇情名稱：…）
  function sceneTitleComment(k) {
    var st = ST[G0()], p = st && st.scenes[k]; if (!p) return '';
    var m = new RegExp('//\\s*劇情名稱：([^\\n]+)\\n\\s*["\']?' + reEsc(k) + '["\']?\\s*:').exec(st.files[p].text);
    return m ? m[1].trim() : '';
  }
  function firstLine(steps) { var f = (steps || []).filter(function (s) { return s && s.text; })[0]; return f ? fill(f.text) : ''; }
  // 劇情分頁的清單：上面篩選＋搜尋；主線依月份分組，左邊大日期；每列有幾句、待辦、文字問題、檢查完
  var SCAT_IC = { '主畫面劇情': '🏠', '主線劇情': '', '節日': '🎉', '生日': '🎂', '日程劇情': '🗓', '日程劇情（隨機）': '🎲', '14 日送禮': '🎁', '愛情線': '💗', '告白': '💌', 'CP 線': '👫', '覺醒線索': '🔑', '後日談': '📖', '結局': '🏁', '開場與手機': '📱', '其他': '📄' };
  function sideData() {
    var st = ST[cur.game], cats = {}, all = [], N = window.SORT_NOTES, todo = {}, txt = {};
    try { todoStory(cur.game).forEach(function (x) { if (x.type === 'scene') todo[x.key] = x.text; }); } catch (e) {}
    try { textCheck(cur.game).forEach(function (x) { var m = /^scene:(.+):\d+$/.exec(x.go || ''); if (m) txt[m[1]] = (txt[m[1]] || 0) + 1; }); } catch (e) {}
    Object.keys(st.scenes).forEach(function (k) {
      var steps = st.files[st.scenes[k]].parts.scenes[k] || [], meta = sceneMeta(k), sch = meta.cat === '主線劇情' ? schedOf(cur.game, k)[0] : null;
      var x = { k: k, meta: meta, steps: steps, first: firstLine(steps), n: steps.length, md: sch ? sch.e.date : null, todo: todo[k] || '', txt: txt[k] || 0, done: !!(N && N.sceneDone && N.sceneDone(cur.game, k)) };
      (cats[meta.cat] = cats[meta.cat] || []).push(x); all.push(x);
    });
    return { cats: cats, all: all };
  }
  function sideRow(x) {
    var tags = (x.meta.cat === '主線劇情' ? '' : '<span class="sx-tag">' + esc(x.meta.cat) + '</span>') + '<span class="sx-tag">' + x.n + ' 句</span>' +
      (x.todo ? '<span class="sx-tag t" title="' + esc(x.todo) + '">待辦</span>' : '') + (x.txt ? '<span class="sx-tag e">' + x.txt + ' 個文字問題</span>' : '') + (x.done ? '<span class="sx-tag ok">✓ 檢查完</span>' : '');
    var left;
    if (x.md) { var iso = isoOfMd(cur.game, x.md), p = iso.split('-'), d = new Date(+p[0], p[1] - 1, +p[2]); left = '<span class="sx-dp"><small>' + '日一二三四五六'[d.getDay()] + '</small><b>' + (+p[2]) + '</b></span>'; }
    else left = '<span class="sx-dp ic">' + (SCAT_IC[x.meta.cat] || '📄') + '</span>';
    var main = x.md ? '<b class="sx-2l">' + esc(x.first || x.meta.title) + '</b>' : '<b>' + esc(x.meta.title) + '</b><small>' + esc(x.first.slice(0, 60)) + '</small>';
    return '<button class="sx-item sx-row' + (x.k === cur.key ? ' on' : '') + (x.done ? ' done' : '') + '" data-sx="open" data-k="' + esc(x.k) + '">' +
      (cur.sxSel ? '<span class="sx-box" data-sx="done" data-k="' + esc(x.k) + '" role="checkbox" aria-checked="' + x.done + '" aria-label="檢查完了">' + (x.done ? '✓' : '') + '</span>' : '') +
      left + '<span class="sx-rt">' + main + '<span class="sx-tags">' + tags + '</span></span></button>';
  }
  function sideList(data) {
    var q = String(cur.sq || '').trim().toLowerCase(), f = cur.sf || 'all';
    var hit = function (x) { return !q || (x.meta.title + ' ' + x.k + ' ' + x.first).toLowerCase().indexOf(q) >= 0 || JSON.stringify(x.steps).toLowerCase().indexOf(q) >= 0; };
    var sortC = function (L) { return L.sort(function (a, b) { return (a.done - b.done) || a.meta.sort - b.meta.sort || (a.k < b.k ? -1 : 1); }); };
    var withDone = function (L) { return L.map(function (x, i) { return (x.done && (!i || !L[i - 1].done) ? '<div class="sx-donehr">檢查完的</div>' : '') + sideRow(x); }).join(''); };
    var mainHTML = function (L) {   // 主線：依月份分組
      var out = '', last = '';
      L.sort(function (a, b) { return a.meta.sort - b.meta.sort; }).forEach(function (x) {
        var iso = x.md ? isoOfMd(cur.game, x.md) : '', ym = iso.slice(0, 7);
        if (ym !== last) { last = ym; var n = L.filter(function (y) { return y.md && isoOfMd(cur.game, y.md).slice(0, 7) === ym; }).length; out += '<div class="sx-mh">' + (ym ? ym.slice(0, 4) + ' 年 ' + (+ym.slice(5)) + ' 月' : '沒有日期') + '<small>' + n + ' 段</small></div>'; }
        out += sideRow(x);
      });
      return out;
    };
    if (f === 'todo') { var T = data.all.filter(function (x) { return (x.todo || x.txt) && hit(x); }); return T.length ? T.map(sideRow).join('') : '<p class="nt-help" style="padding:12px">沒有待辦 ✓</p>'; }
    var cats = SCAT.filter(function (c) { return data.cats[c] && (f === 'all' || f === c); });
    var curCat = cur.key ? sceneMeta(cur.key).cat : null, html = '', total = 0;
    cats.forEach(function (c) {
      var L = data.cats[c].filter(hit); if (!L.length) return; total += L.length;
      var open = q || f !== 'all' || (cur.cats || {})[c] || c === curCat, nDone = L.filter(function (x) { return x.done; }).length;
      html += '<div class="sx-cat">' + (f === 'all' ? '<button class="sx-fh" data-sx="cat" data-c="' + esc(c) + '"><span class="sx-caret' + (open ? ' on' : '') + '">›</span>' + esc(c) + ' <small>' + (nDone ? '✓ ' + nDone + '／' : '') + L.length + '</small></button>' : '') +
        (open ? (c === '主線劇情' ? mainHTML(L) : withDone(sortC(L))) + (c === '結局' && Object.keys(D().endings || {}).length ? '<button class="sx-item sx-endset" data-sx="endset"><span class="sx-it"><b>✎ 結局的標題和文字</b></span><small>結局畫面、結局圖鑑、後日談上顯示的字</small></button>' : '') : '') + '</div>';
    });
    return total ? html : '<p class="nt-help" style="padding:12px">找不到「' + esc(q) + '」</p>';
  }
  function sideHTML() {
    cur.q = '';
    cur.cats = cur.cats || { '主線劇情': true };
    var data = sideData(), f = cur.sf || 'all', nTodo = data.all.filter(function (x) { return x.todo || x.txt; }).length;
    var chips = [['all', '全部', data.all.length]].concat(SCAT.filter(function (c) { return data.cats[c]; }).map(function (c) { return [c, c.replace('（隨機）', '・隨機'), data.cats[c].length]; }));
    if (nTodo) chips.push(['todo', '待辦', nTodo]);
    return '<div class="sx-side"><div class="sx-side-head"><b class="sx-side-t">劇情</b>' +
      '<button class="sx-selb' + (cur.sxSel ? ' on' : '') + '" data-sx="selmode">' + (cur.sxSel ? '完成' : '勾選') + '</button><button class="sx-new" data-sx="new">新增</button></div>' +
      '<div class="sx-find"><input id="sx-q" type="search" placeholder="找劇情、台詞…" value="' + esc(cur.sq || '') + '" autocomplete="off"></div>' +
      '<div class="sx-chips">' + chips.map(function (c) { return '<button class="sx-chip' + (f === c[0] ? ' on' : '') + (c[0] === 'todo' ? ' t' : '') + '" data-sx="sf" data-f="' + esc(c[0]) + '">' + esc(c[1]) + '<small>' + c[2] + '</small></button>'; }).join('') + '</div>' +
      (cur.sxSel ? '<p class="sx-selnote">點左邊的框 = 這段檢查完了（排到最下面）</p>' : '') +
      '<div class="sx-list">' + sideList(data) + '</div></div>';
  }
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'sx-q') return;
    cur.sq = e.target.value;
    clearTimeout(cur.sqT); cur.sqT = setTimeout(function () { var l = document.querySelector('.sx-side .sx-list'); if (l) l.innerHTML = sideList(sideData()); }, 150);
  });
  // 同一類劇情照列表的順序：前一段、後一段
  // 主線劇情改日期、時段：從原本那天拿掉，排到新的那天（換月份 = 換到那個月的檔案）
  var PH_OPTS = [['morning', '早上'], ['afterschool', '放學'], ['night', '晚上']];
  function schedOf(game, key) {
    var st = ST[game], out = [];
    st.order.forEach(function (p) { ((st.files[p].parts || {}).story || []).forEach(function (e, i) { if (e.scene === key) out.push({ p: p, i: i, e: e }); }); });
    return out;
  }
  function moveSchedule(game, p, i) {
    var e = listOf(game, 'story', p)[i]; if (!e) return Promise.resolve(false);
    var title = e.scene && ST[game].scenes[e.scene] ? nmScene(game, e.scene) : '這段劇情';
    return A.ask('改日期：' + title, [
      { key: 'd', label: '哪一天', type: 'date', value: isoOfMd(game, e.date) }
    ], '改好了').then(function (v) {
      if (!v || !v.d) return false;
      var md = v.d.slice(5);
      if (md === e.date) return false;
      // 同一天有好幾段也可以：在月曆那天的「播放順序」拖曳排先後
      return Promise.resolve(true).then(function (ok) {
        if (!ok) return false;
        var ne = A.clone(e); ne.date = md; delete ne.phase;
        return writeList(game, 'story', p, { kind: 'remove', idx: i }, '排程 ' + e.date).then(function (ok1) {
          if (!ok1) { A.toast(cur.statusMsg || '沒有改成功', 4000); return false; }
          var np = fileForDate(game, 'story', md), arr = listOf(game, 'story', np);
          return writeList(game, 'story', np, { kind: 'add', idx: insertIndex('story', arr, md), value: ne }, '排程 ' + md).then(function (ok2) {
            if (!ok2) { A.toast('從原本那天拿掉了，但排到新的那天時失敗：' + (cur.statusMsg || '') + '（可以按復原）', 6000); return false; }
            A.toast('改到 ' + (+md.slice(0, 2)) + '/' + (+md.slice(3)) + ' 了（同一天的先後在月曆拖曳）');
            return true;
          });
        });
      });
    });
  }
  // 結局：結局畫面的大字（title）、下面那句（text）、後日談的名稱（圖鑑上顯示）
  function endingsEdit(game) {
    Promise.resolve(load(game)).then(function () {
      var site = (ST[game].data || {}).site || {}, E0 = site.endings || {}, f = [], map = [];
      Object.keys(E0).forEach(function (k) {
        var e = E0[k] || {}, nm = endingName(k);
        f.push({ key: 'f' + f.length, label: nm + '：結局畫面的標題', value: e.title || '' }); map.push(['endings', k, 'title']);
        f.push({ key: 'f' + f.length, label: nm + '：標題下面的一句話', type: 'textarea', link: false, value: e.text || '' }); map.push(['endings', k, 'text']);
        (e.epilogues || []).forEach(function (ep, j) { f.push({ key: 'f' + f.length, label: nm + ' 的後日談 ' + (j + 1) + '：名稱（圖鑑上顯示）', value: ep.title || '' }); map.push(['endings', k, 'epilogues', j, 'title']); });
      });
      if (!f.length) { A.toast('遊戲設定裡沒有結局'); return; }
      A.ask('結局的標題和文字', f, '存起來').then(function (v) {
        if (!v) return;
        var edits = [];
        f.forEach(function (fd, i) { var nv = v[fd.key]; if (nv != null && nv !== fd.value) edits.push({ path: map[i], value: nv }); });
        if (!edits.length) return;
        setData(game, edits, '結局的標題和文字').then(function (ok) { if (ok) { A.toast('存成草稿了'); render(); } });
      });
    });
  }
  function sceneNoteEdit(key) {
    var N = window.SORT_NOTES; if (!N) return;
    var game = cur.game, val = N.sceneNote(game, key);
    A.sheetPop('這段的筆記：' + sceneMeta(key).title, '<div class="sn-box"><textarea id="sn-ta" class="nt-ta" rows="6" placeholder="例：這段要埋的伏筆、之後要改的地方">' + esc(val) + '</textarea></div>', '存起來', '取消').then(function (ok) {
      if (!ok) return;
      N.setSceneNote(game, key, val); A.toast(val.trim() ? '筆記存好了' : '筆記拿掉了');
      var sm = wrap.querySelector('.sx-title small'); if (sm && cur.key === key) render();
    });
    var ta = document.getElementById('sn-ta'); if (ta) { ta.addEventListener('input', function () { val = ta.value; }); setTimeout(function () { ta.focus(); }, 50); }
  }
  function sceneNeighbors(key) {
    var st = ST[cur.game], cat = sceneMeta(key).cat;
    var list = Object.keys(st.scenes).filter(function (k) { return sceneMeta(k).cat === cat; }).map(function (k) { return { k: k, m: sceneMeta(k) }; })
      .sort(function (a, b) { return a.m.sort - b.m.sort || (a.k < b.k ? -1 : 1); });
    var i = list.map(function (x) { return x.k; }).indexOf(key);
    return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
  }
  function mainHTML() {
    var refs = usedBy(cur.key), meta = sceneMeta(cur.key);
    return '<div class="sx-head"><button class="sx-back" data-sx="close" aria-label="回到列表">‹</button><div class="sx-title"><b>' + esc(meta.title) + '</b><small>' + esc(meta.cat) + (refs.length && meta.cat !== '主線劇情' ? '・用在：' + esc(refs.join('、')) : '') + '</small></div>' +
        (function () { var nb = sceneNeighbors(cur.key); return '<span class="sx-nav"><button data-sx="scnav" data-d="-1" aria-label="前一段"' + (nb.prev ? '' : ' disabled') + '>‹</button><button data-sx="scnav" data-d="1" aria-label="後一段"' + (nb.next ? '' : ' disabled') + '>›</button></span>'; })() +
        '<span class="sx-status" id="sx-status"></span><button class="sx-link sx-playbtn" data-sx="play">' + (play ? '■ 停止' : '▶ 試播') + '</button><button class="sx-link" data-sx="scenemenu" aria-label="更多">⋯</button></div>' +
      '<div class="sx-prevwrap"><iframe class="sx-prev" id="sx-prev" title="預覽"></iframe>' +
        '<div class="sx-prevbar"><button data-sx="prev">上一句</button><button data-sx="play" class="sx-play">▶ 試播</button><span id="sx-pos"></span><button data-sx="next">下一句</button></div></div>' +
      '<div class="sx-steps" id="sx-steps">' + stepsHTML() + '</div>' +
      (function () { var nb = sceneNeighbors(cur.key); return nb.prev || nb.next ? '<div class="sx-scnav">' + (nb.prev ? '<button data-sx="scnav" data-d="-1">‹ 前一段<small>' + esc(nb.prev.m.title) + '</small></button>' : '<span></span>') + (nb.next ? '<button data-sx="scnav" data-d="1" class="r">後一段 ›<small>' + esc(nb.next.m.title) + '</small></button>' : '<span></span>') + '</div>' : ''; })();
  }
  // 一句的樣子（像劇本）：誰說的＋台詞；旁白灰色；換背景、停頓、標記、跳轉是細的分隔線
  // 生日許願之後的獨白：wishIs = 只在玩家選了那種願望時播（遊戲 story.js 照這個跳過）
  var WISH_IS = { aff: '只在許願「我和某位成員」時播', pair: '只在許願「某兩人」時播' };
  function hasWish() { return (cur.steps || []).some(function (x) { return x && x.wish; }); }
  function lineHTML(s) {
    var k = stepKind(s), tags = [];
    if (s.wishIs) tags.push(WISH_IS[s.wishIs] || '許願之後'); if (s.if) tags.push('有條件'); if (s.shake) tags.push('晃動'); if (s.headache) tags.push('頭痛'); if (s.sfx) tags.push('音效'); if (s.effects) tags.push('效果'); if (s.flag) tags.push('旗標');
    var tg = tags.length ? '<em class="sx-tags">' + esc(tags.join('・')) + '</em>' : '';
    var cm = (s._c || []).concat(s._ct || []);
    var note = cm.length ? '<small class="sx-note">' + esc(cm.join(' / ')) + '</small>' : '';
    if (k === 'text') {
      if (!s.who) return '<span class="sx-narr">' + esc(fill(s.text)).replace(/\n/g, '<br>') + '</span>' + tg + note;
      return '<span class="sx-who">' + esc(s.who === 'me' ? '我' : whoName(s.who) || fill(s.who)) + '</span><span class="sx-say">' + esc(fill(s.text)).replace(/\n/g, '<br>') + '</span>' + tg + note;
    }
    if (k === 'choices') return '<span class="sx-who">玩家選</span><span class="sx-opts">' + (s.title ? '<i>' + esc(fill(s.title)) + '</i>' : '') + s.choices.map(function (c) { return '<b>' + esc(fill(c.text)) + (c.goto ? ' → ' + esc(labelName(cur.steps, c.goto)) : '') + (c.effects ? '（' + esc(fxSummary(c.effects)) + '）' : '') + '</b>'; }).join('') + '</span>' + tg + note;
    var sys = k === 'bg' ? '換背景：' + bgName(s.bg) + (s.cg ? '（CG，收進圖鑑）' : '')
      : k === 'media' ? (/\.(mp4|mov|webm|m4v)$/i.test(s.media || '') ? '插入影片' : '插入圖片') + '：' + (s.media ? String(s.media).split('/').pop() : '（還沒選）') + (s.next === 'auto' ? '（播完自動接下一句）' : '（點一下繼續）')
      : k === 'lookup' ? '拿手機查：' + lookupSummary(s.lookup)
      : k === 'puzzle' ? '謎題：' + puzzleSummary(s.puzzle) + (s.fail ? '（失敗跳到' + labelName(cur.steps, s.fail) + '）' : '')
      : k === 'wait' ? ('figure' in s ? (s.figure ? '畫面中間淡入圖：' + String(s.figure).split('/').pop() + (s.figureGlow ? '（描邊）' : '') + '，' : '中間的圖淡出，') : '') + (s.wait ? '停頓 ' : '停住 ') + ((s.wait || s.hold) / 1000) + ' 秒'
      : otherKind(s) === 'label' ? '可以跳過來的位置'
      : otherKind(s) === 'goto' ? (s.goto ? '跳到' + labelName(cur.steps, s.goto) : '跳到（還沒選）') + (s.if ? '（如果：' + condSummary(s.if) + '）' : '')
      : otherKind(s) === 'music' ? '換音樂：' + musicName(s.music)
      : otherKind(s) === 'effects' ? '效果：' + fxSummary(s.effects)
      : otherKind(s) === 'end' ? '劇情在這裡結束'
      : otherKind(s) === 'ending' ? '進入結局：' + endingName(s.ending)
      : s.phone ? '手機畫面：' + roomName(s.phone.room) + ' 傳來訊息'
      : s.call ? '來電：' + roomName(s.call.room)
      : s.askName ? '問玩家名字（取名方塊）'
      : s.pickPlace ? '跳出地圖' + (s.pickPlace.only ? '（只開放：' + [].concat(s.pickPlace.only).join('、') + '）' : '')
      : s.pickForm ? '跳出型態轉換' + (s.pickForm.only ? '（只能選：' + [].concat(s.pickForm.only).join('、') + '）' : '')
      : 'figure' in s ? (s.figure ? '畫面中間淡入圖：' + String(s.figure).split('/').pop() : '中間的圖淡出')
      : s.card ? '跳出方塊：' + (s.card.title || '') + (s.card.photo ? (s.card.mustPhoto ? '（附照片，要先點開）' : '（附照片）') : '')
      : '進階設定';
    return '<span class="sx-sys">' + esc(sys) + '</span>' + (s.goto ? '' : tg) + note;
  }
  function stepsHTML() {
    return cur.steps.map(function (s, i) {
      var on = i === cur.sel, k = stepKind(s);
      return '<div class="sx-step k-' + k + (on ? ' on' : '') + '" data-i="' + i + '">' +
        '<button class="sx-line" data-sx="sel" data-i="' + i + '">' + lineHTML(s) + '</button>' +
        (on && cur.edOpen ? editorHTML(s, i) : '') + '</div>';
    }).join('') + '<div class="sx-addend"><button class="add-line" data-sx="addmenu" data-at="' + cur.steps.length + '">＋ 在最後加一句</button></div>';
  }
  var ADD_KINDS = [['text', '台詞'], ['narr', '旁白'], ['choices', '玩家選項'], ['bg', '換背景'], ['media', '插入圖片／影片（CG）'], ['puzzle', '謎題（解開才往下）'], ['lookup', '拿手機查（查完才往下）'], ['wait', '停頓'], ['goto', '跳到另一句'], ['fx', '加好感度、關係（效果）'], ['music', '換音樂'], ['end', '劇情在這裡結束'], ['other', '進階（自己寫）']];
  function whoChips(v) {
    var opts = [['', '旁白'], ['me', '我']].concat((D().cast || []).map(function (c) { return [c.id, c.short || c.name]; }));
    var known = opts.some(function (o) { return o[0] === (v || ''); });
    return '<div class="sx-who-pick">' + opts.map(function (o) { return '<button type="button" class="' + (o[0] === (v || '') ? 'on' : '') + '" data-sx="who" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') +
      '<button type="button" class="' + (known ? '' : 'on') + '" data-sx="who" data-v="__other">其他…</button></div><input type="hidden" data-f="who" value="' + esc(known ? (v || '') : '__other') + '">';
  }
  var KNOWN = { text: ['who', 'text', 'center', 'shake', 'headache', 'sfx', 'if', 'wishIs', '_c', '_ct'], choices: ['choices', 'title', 'if', '_c', '_ct'], bg: ['bg', 'cg', 'if', '_c', '_ct'], media: ['media', 'next', 'sound', 'if', '_c', '_ct'], puzzle: ['puzzle', 'fail', 'noGiveUp', 'if', '_c', '_ct'], lookup: ['lookup', 'if', '_c', '_ct'], wait: ['wait', 'hold', 'figure', 'figureGlow', 'if', '_c', '_ct'] };
  function extraOf(s) {
    var k = stepKind(s), keep = KNOWN[k];
    if (!keep) return null;
    var o = {}; Object.keys(s).forEach(function (x) { if (keep.indexOf(x) < 0) o[x] = s[x]; });
    return Object.keys(o).length ? o : null;
  }
  /* ---- 背景：看圖選，不用打路徑 ---- */
  var BG_WORDS = { heaven: '天界', world: '人間', classroom: '教室', club: '社團教室', council: '學生會辦公室', council_door: '學生會辦公室門口', games: '網咖', home: '家裡', karaoke: 'KTV', outing: '出遊', pool: '泳池', school: '學校', sports: '體育館', stall: '校門口的攤車', volunteer: '志工活動', wander: '街上', street: '街上', park: '公園', cafe: '咖啡廳', room: '房間', bedroom: '房間', library: '圖書館', beach: '海邊', station: '車站', hospital: '醫院', office: '辦公室', stage: '舞台', rooftop: '頂樓' };
  var BG_SPECIAL = [['phone', '手機畫面'], ['phone-dim', '手機畫面（變暗）'], ['black', '全黑']];
  var bgFiles = {};
  function loadBgFiles(game) {
    if (bgFiles[game]) return;
    bgFiles[game] = [];
    var G = A.GAMES[game], g = S.g[game];
    A.gh('/repos/' + G.repo + '/git/trees/' + encodeURIComponent(g.branch) + '?recursive=1').then(function (t) {
      bgFiles[game] = (t.tree || []).filter(function (x) { return x.type === 'blob' && /^images\/bg\/.+\.(jpe?g|png|webp|gif)$/i.test(x.path); }).map(function (x) { return x.path; });
      if (cur.game === game && cur.key && cur.edOpen && stepKind(cur.steps[cur.sel] || {}) === 'bg') refreshSteps();
    }).catch(function () {});
  }
  // 劇情檔的註解寫了「背景：教室」就用那個名字
  function bgNames() {
    var st = ST[cur.game], names = {};
    Object.keys(st.scenes).forEach(function (k) {
      (st.files[st.scenes[k]].parts.scenes[k] || []).forEach(function (s) {
        if (!s || typeof s.bg !== 'string') return;
        (s._c || []).concat(s._ct || []).forEach(function (c) { var m = /背景[：:]\s*([^\s/／，,。]+)/.exec(c); if (m && !names[s.bg]) names[s.bg] = m[1]; });
      });
    });
    // 註解是在 parts 之外讀的（elementComments）：只有打開過的劇情有；再從原始檔案的文字找一次
    st.order.forEach(function (p) {
      var re = /bg:\s*"([^"]+)"[^\n]*?\/\/\s*背景[：:]\s*([^\s/／，,。]+)/g, m, t = st.files[p].text;
      while ((m = re.exec(t))) if (!names[m[1]]) names[m[1]] = m[2];
    });
    return names;
  }
  // 背景可以在圖片後面空一格寫只用哪一塊（"images/cg/cg2_card.jpg 152,0,568,1009" = 左,上,寬,高）：[圖片, 範圍]
  function bgSplit(v) { var m = typeof v === 'string' && /^(\S+)\s+(\d+,\d+,\d+,\d+)$/.exec(v); return m ? [m[1], m[2]] : [v, '']; }
  function bgName(p, names) {
    p = bgSplit(p)[0];
    if (p == null || p === '') return '（沒有背景）';
    var sp = BG_SPECIAL.filter(function (x) { return x[0] === p; })[0]; if (sp) return sp[1];
    names = names || bgNames();
    var base = String(p).split('/').pop().replace(/\.\w+$/, '');
    return names[p] || BG_WORDS[base] || BG_WORDS[base.replace(/[_-]?\d+$/, '')] || (S.blobs[p] ? '新上傳的背景' : base);
  }
  function bgCatalog() {
    var st = ST[cur.game], set = {};
    loadBgFiles(cur.game);
    (bgFiles[cur.game] || []).forEach(function (p) { set[p] = 1; });
    Object.keys(st.scenes).forEach(function (k) { (st.files[st.scenes[k]].parts.scenes[k] || []).forEach(function (s) { if (s && typeof s.bg === 'string' && !BG_SPECIAL.some(function (x) { return x[0] === s.bg; })) set[bgSplit(s.bg)[0]] = 1; }); });
    if (D().storyBg) set[D().storyBg] = 1;
    return Object.keys(set).filter(function (p) { return p && !/^images\/ui\//.test(p) && !/xxx/.test(p); }).sort();
  }
  function bgPickHTML(v) {
    var names = bgNames(), list = bgCatalog();
    if (v && list.indexOf(v) < 0 && !BG_SPECIAL.some(function (x) { return x[0] === v; })) list.unshift(v);
    return '<div class="sx-bg-pick">' + BG_SPECIAL.map(function (x) {
        return '<button type="button" class="sx-bg sp-' + x[0] + (v === x[0] ? ' on' : '') + '" data-sx="bgpick" data-v="' + x[0] + '"><span class="sx-bg-img"></span><span>' + esc(x[1]) + '</span></button>';
      }).join('') + list.map(function (p) {
        return '<button type="button" class="sx-bg' + (v === p ? ' on' : '') + '" data-sx="bgpick" data-v="' + esc(p) + '"><span class="sx-bg-img" style="background-image:url(\'' + esc(A.imgUrl(cur.game, p)) + '\')"></span><span>' + esc(bgName(p, names)) + '</span></button>';
      }).join('') + '<button type="button" class="sx-bg add" data-sx="bgup"><span class="sx-bg-img">＋</span><span>上傳新的背景</span></button></div>' +
      '<input type="hidden" data-f="bg" value="' + esc(v == null ? '' : v) + '">';
  }
  /* ---- 選項「選了之後」、跳轉、效果、音樂、結束：都用表單，不寫代碼 ---- */
  function otherKind(s) {
    var ks = Object.keys(s || {}).filter(function (k) { return k.charAt(0) !== '_' && k !== 'if'; });
    if (ks.length === 1 && ks[0] === 'label') return 'label';
    if (ks.length === 1 && ks[0] === 'goto') return 'goto';
    if (ks.length === 1 && ks[0] === 'music') return 'music';
    if (ks.length && ks.every(function (k) { return k === 'effects' || k === 'flag'; })) return 'effects';
    if (ks.length === 1 && ks[0] === 'end') return 'end';
    if (ks.length === 1 && ks[0] === 'ending') return 'ending';
    return 'adv';
  }
  function sign(n) { n = +n || 0; return (n >= 0 ? '+' : '') + n; }
  function fxSummary(e) {
    if (!e || typeof e !== 'object') return '沒有';
    var out = [];
    Object.keys(e.aff || {}).forEach(function (id) { out.push(mName(id) + '好感度 ' + sign(e.aff[id])); });
    Object.keys(e.pair || {}).forEach(function (k) { out.push(String(k).split('-').map(mName).join('×') + '關係 ' + sign(e.pair[k])); });
    [].concat(e.clue || []).forEach(function (k) { out.push('找到' + clueName(k)); });
    Object.keys(e.vars || {}).forEach(function (id) { var v = e.vars[id], m = /^\s*=\s*(-?[\d.]+)/.exec(String(v)); out.push('「' + varName(id) + '」' + (m ? '設成 ' + m[1] : sign(v))); });
    phoneFxLines(e, DS()).forEach(function (t) { out.push(t); });
    if (Object.keys(e).some(function (k) { return FX_KEYS.concat(PHONE_FX).indexOf(k) < 0; })) out.push('還有其他效果');
    return out.join('、') || '沒有';
  }
  // 效果：一個選單，上面寫著現在有哪些效果；點一項改（先選要改誰再填數字），改完回到選單，按「✓ 完成」結束
  function fxEdit(e0) {
    var e = A.clone(e0 && typeof e0 === 'object' ? e0 : {}), cast = (D().cast || []).map(function (x) { return [x.id, x.short || x.name]; });
    var GG = G0(), DD = DS(), SCN = sceneOpts(), start = JSON.stringify(e), KG = kkGame;
    var inG = function (f) { return function () { var o = kkGame; kkGame = KG; try { return f.apply(this, arguments); } finally { kkGame = o; } }; };   // 從遊戲設定頁打開的：之後的每一步也用那個遊戲
    var sg = function (n) { return (n > 0 ? '+' : '') + n; };
    var num = function (t) { t = String(t == null ? '' : t).trim(); return t !== '' && +t ? +t : 0; };
    function put(k, o) { if (o && Object.keys(o).length) e[k] = o; else delete e[k]; }
    function lines() {
      var out = [];
      Object.keys(e.aff || {}).forEach(function (id) { out.push(mName(id) + ' 好感 ' + sg(e.aff[id])); });
      Object.keys(e.pair || {}).forEach(function (k) { out.push(String(k).split('-').map(mName).join('×') + ' 關係 ' + sg(e.pair[k])); });
      [].concat(e.clue || []).forEach(function (k) { if (k) out.push('找到' + clueName(k)); });
      var VL = varsList(); Object.keys(e.vars || {}).forEach(function (id) { var x = VL.filter(function (v) { return v.id === id; })[0], v = e.vars[id]; out.push((x ? x.name || id : id) + (/^=/.test(String(v)) ? ' 設成 ' + String(v).slice(1) : ' ' + sg(v))); });
      return out.concat(phoneFxLines(e, DD, SCN));
    }
    function one(title, label, v0) { return A.ask(title, [{ key: 'n', label: label, type: 'number', signed: true, value: v0 == null ? '' : v0 }], '好').then(function (v) { return v ? num(v.n) : null; }); }
    function aff() {
      var a = e.aff || {};
      return A.menu('要改誰的好感度？', cast.map(function (x) { return { label: x[1], value: x[0], hint: a[x[0]] ? '現在 ' + sg(a[x[0]]) : '' }; })).then(function (id) {
        if (!id) return;
        return one(mName(id) + '的好感度', '增加多少（扣分按 ± 變負數；清空 = 不變）', a[id]).then(function (n) {
          if (n === null) return; var o = Object.assign({}, a); if (n) o[id] = n; else delete o[id]; put('aff', o); return aff();
        });
      });
    }
    function pair() {
      var p = e.pair || {};
      return A.menu('兩人關係', Object.keys(p).map(function (k) { return { label: String(k).split('-').map(mName).join('×'), value: k, hint: sg(p[k]) }; }).concat([{ label: '＋ 新增一組', value: '+' }])).then(function (k) {
        if (!k) return;
        var who = k === '+' ? A.ask('哪兩個人', [{ key: 'a', label: '成員 1', type: 'select', value: '', options: cast }, { key: 'b', label: '成員 2', type: 'select', value: '', options: cast }], '好').then(function (v) { return v && v.a && v.b && v.a !== v.b ? [v.a, v.b].sort().join('-') : null; }) : Promise.resolve(k);
        return who.then(function (kk) {
          if (!kk) return;
          return one(String(kk).split('-').map(mName).join('×') + '的關係', '增加多少（清空 = 拿掉）', p[kk]).then(function (n) {
            if (n === null) return; var o = Object.assign({}, p); if (n) o[kk] = n; else delete o[kk]; put('pair', o); return pair();
          });
        });
      });
    }
    function clue() {
      var cur = [].concat(e.clue || [])[0] || '';
      return A.menu('找到覺醒線索（覺醒度 +1；找過的不會再算）', [{ label: '（不用）', value: '-', on: !cur }].concat(allClues().map(function (k) { return { label: clueName(k), value: k, on: k === cur }; }))).then(function (k) {
        if (!k) return; if (k === '-') delete e.clue; else e.clue = k;
      });
    }
    function vars() {
      var VL = varsList(), o = e.vars || {};
      return A.menu('自訂數值', VL.map(function (x) { var v = o[x.id]; return { label: x.name || x.id, value: x.id, hint: v == null ? '' : /^=/.test(String(v)) ? '設成 ' + String(v).slice(1) : sg(v) }; }).concat([{ label: '＋ 新增一個自訂數值', value: '+' }])).then(function (id) {
        if (!id) return;
        if (id === '+') return A.ask('新增自訂數值', [{ key: 'nv', label: '名字（例：拒接次數）', value: '' }, { key: 'n', label: '這次加多少', type: 'number', signed: true, value: '1' }], '好').then(function (v) {
          if (!v || !String(v.nv || '').trim()) return;
          return newVar(GG, String(v.nv).trim(), 0).then(function (nid) { if (nid && num(v.n)) { var x = Object.assign({}, e.vars); x[nid] = num(v.n); put('vars', x); } return vars(); });
        });
        var x = VL.filter(function (q) { return q.id === id; })[0];
        return A.ask(x.name || id, [{ key: 'n', label: '加多少（扣寫負數；直接設成某個數字寫 =0；清空 = 不變）', value: o[id] != null ? String(o[id]) : '' }], '好').then(function (v) {
          if (!v) return;
          var t = String(v.n == null ? '' : v.n).trim().replace(/＝/g, '='), q = Object.assign({}, o);
          if (/^=\s*-?\d+(\.\d+)?$/.test(t)) q[id] = '=' + t.replace(/^=\s*/, ''); else if (num(t)) q[id] = num(t); else delete q[id];
          put('vars', q); return vars();
        });
      });
    }
    function hub() {
      var L = lines(), aN = Object.keys(e.aff || {}).length, pN = Object.keys(e.pair || {}).length, ph = phoneFxLines(e, DD, SCN);
      var opts = [{ head: L.length ? '現在：' + L.join('、') : '還沒有效果，選一項加上去' }];
      if (cast.length) opts.push({ label: '好感度', value: 'aff', hint: aN ? Object.keys(e.aff).map(function (id) { return mName(id) + ' ' + sg(e.aff[id]); }).join('、') : '先選成員，再填加多少' });
      var vN = Object.keys(e.vars || {}).length, sm = A.simple(), adv = [];
      (sm && !pN ? adv : opts).push(cast.length > 1 ? { label: '兩人關係', value: 'pair', hint: pN ? pN + ' 組' : '' } : null);
      if (allClues().length) opts.push({ label: '找到覺醒線索', value: 'clue', hint: e.clue ? clueName([].concat(e.clue)[0]) : '' });
      opts.push({ label: '手機動作', value: 'phone', hint: ph.length ? ph.join('、') : '傳訊息、來電、App 出現、通知、播劇情、給道具、倒數…' });
      (sm && !vN ? adv : opts).push({ label: '自訂數值', value: 'vars', hint: vN ? vN + ' 個' : '例：拒接次數、金錢' });
      opts = opts.filter(Boolean); adv = adv.filter(Boolean);
      if (adv.length) opts.push({ label: '進階…', value: 'adv', hint: adv.map(function (o) { return o.label; }).join('、') });
      opts.push({ label: '✓ 完成', value: 'ok' });
      return A.menu('選了之後的效果', opts).then(function (c) {
        if (c === 'ok') return fin();
        if (c == null) {
          if (JSON.stringify(e) === start) return null;
          return A.menu('剛剛改的效果要留著嗎？', [{ label: '留著', value: 'keep' }, { label: '不要，維持原本的', value: 'drop', danger: true }]).then(function (k) { return k === 'drop' ? null : k === 'keep' ? fin() : hub(); });
        }
        if (c === 'adv') return A.menu('進階的效果', adv).then(function (k) { return k === 'pair' ? pair() : k === 'vars' ? vars() : null; }).then(hub);
        var step = c === 'aff' ? aff() : c === 'pair' ? pair() : c === 'clue' ? clue() : c === 'vars' ? vars() : phoneFxEdit(e, GG, DD, SCN).then(function (x) { e = x; });
        return step.then(hub);
      });
    }
    function fin() { return Object.keys(e).length ? e : undefined; }
    lines = inG(lines); aff = inG(aff); pair = inG(pair); clue = inG(clue); vars = inG(vars); hub = inG(hub);
    return hub();
  }
  /* ---- 手機動作（遊戲的 js/rules.js）：效果裡的 kakao、sms、call、recent、showApp、hideApp、notify、buzz、wallpaper、scene、go ---- */
  function DS() { var st = ST[G0()]; return (st && st.data && st.data.site) || D(); }   // 有草稿的資料（手機 App 的設定）
  var FX_KEYS = ['aff', 'pair', 'clue', 'flag', 'vars'];   // 遊戲 game.js apply() 認得的效果（tools/check-game.js 會比對）
  var PHONE_FX = ['kakao', 'sms', 'call', 'recent', 'showApp', 'hideApp', 'notify', 'buzz', 'wallpaper', 'scene', 'go', 'give', 'take', 'timer'];
  function sceneOpts() { var st = ST[G0()]; if (!st || !st.scenes) return []; return Object.keys(st.scenes).map(function (k) { return [k, sceneMeta(k).title]; }).sort(function (a, b) { return a[1] < b[1] ? -1 : 1; }); }
  function pfRooms(DD) { var k = DD.kakao || {}; return (k.friends || []).filter(function (f) { return f.id !== 'helper'; }).map(function (f) { return [f.id, f.name || f.id]; }).concat((k.groups || []).map(function (g) { return [g.id, (g.name || g.id) + '（群組）']; })); }
  function pfName(list, id) { var x = list.filter(function (o) { return String(o[0]) === String(id); })[0]; return x ? x[1] : String(id); }
  function pfApps(DD) { return ((DD.home || {}).icons || []).map(function (a) { return [a.id, a.label || a.id]; }); }
  function pfThreads(DD) { return ((DD.sms || {}).threads || []).map(function (t) { return [t.id, t.name || t.number || t.id]; }); }
  function pfCalls(DD) { var f = pfRooms(DD); return ((DD.kakao || {}).incoming || []).map(function (c) { return [c.id, pfName(f, c.from || c.friend || c.room || '') + '打來' + (c.id ? '（' + c.id + '）' : '')]; }); }
  function pfWho(DD) { return ((DD.phone || {}).contacts || []).map(function (c) { return [c.id, c.name || c.number || c.id]; }); }
  function timerText(v) {
    var mm = function (n) { n = Math.abs(parseInt(n, 10)) || 0; return n >= 60 ? Math.floor(n / 60) + ' 分' + (n % 60 ? n % 60 + ' 秒' : '') : n + ' 秒'; };
    if (v === 'stop' || v === 0) return '停止倒數';
    if (/^\s*\+/.test(String(v))) return '倒數加 ' + mm(v);
    if (/^\s*-/.test(String(v))) return '倒數減 ' + mm(v);
    return '開始倒數 ' + mm(v);
  }
  /* ---- 「拿手機查」時發生的事：events [{ after: 秒, do: 手機動作 }]（遊戲 js/story.js 的 lookupScene） ---- */
  function lkData(lk) { var site = (cur.game && ST[cur.game] && ST[cur.game].data && ST[cur.game].data.site) || DS(); return lk.owner && A.phoneView ? A.phoneView(site, lk.owner) : site; }
  function lkEvSummary(lk) {
    var ev = lk.events || []; if (!ev.length) return '沒有（例：查到一半，他的手機收到新訊息、有人打來）';
    var DD = lkData(lk);
    return ev.map(function (x) { return (+x.after || 0) + ' 秒後：' + (phoneFxLines(x['do'] || {}, DD).join('、') || '（沒有內容）'); }).join('；');
  }
  function lkEvEdit(lk) {
    var list = (lk.events || []).slice(), DD = lkData(lk), GG = cur.game;
    function loop() {
      return A.menu('查的時候發生的事（時間從拿到手機、解開密碼開始算）', list.map(function (x, i) { return { label: (+x.after || 0) + ' 秒後', hint: phoneFxLines(x['do'] || {}, DD).join('、') || '（沒有內容）', value: 'e' + i }; })
        .concat([{ label: '＋ 新增', value: 'add' }, { label: '完成', value: 'done' }])).then(function (c) {
        if (c == null || c === 'done') return list;
        var i = c === 'add' ? -1 : +c.slice(1), x0 = i >= 0 ? list[i] : { after: 10 };
        return A.ask(i >= 0 ? '改這一件' : '新增一件', [{ key: 'a', label: '拿到手機後幾秒', type: 'number', value: String(x0.after != null ? x0.after : 10) }].concat(i >= 0 ? [{ key: 'del', label: '刪掉這一件', type: 'check', value: false }] : []), '下一步').then(function (v) {
          if (!v) return loop();
          if (v.del) { list.splice(i, 1); return loop(); }
          return phoneFxEdit(x0['do'] || {}, GG, DD).then(function (fx) {
            if (fx && Object.keys(fx).length) { var o = { after: Math.max(0, +v.a || 0), 'do': fx }; if (i >= 0) list[i] = o; else list.push(o); }
            return loop();
          });
        });
      });
    }
    return loop();
  }
  function phoneFxLines(e, DD, SCN) {
    if (!e || typeof e !== 'object') return [];
    var out = [], rooms = pfRooms(DD), apps = pfApps(DD), sh = function (t) { t = String(t || ''); return t.length > 12 ? t.slice(0, 12) + '…' : t; };
    [].concat(e.kakao || []).forEach(function (m) { if (m) out.push(pfName(rooms, m.room) + '傳來「' + sh(m.text || '照片') + '」'); });
    [].concat(e.sms || []).forEach(function (m) { if (m) out.push('收到' + pfName(pfThreads(DD), m.thread) + '的簡訊「' + sh(m.text || '照片') + '」'); });
    if (e.call) out.push('來電：' + pfName(pfCalls(DD), e.call));
    [].concat(e.recent || []).forEach(function (r) { if (r) out.push('通話紀錄多一筆' + ({ missed: '未接', 'in': '打來', out: '打出' }[r.type || 'missed'] || '') + '：' + pfName(pfWho(DD), r.who)); });
    if (e.showApp) out.push('出現 App：' + [].concat(e.showApp).map(function (id) { return pfName(apps, id); }).join('、'));
    if (e.hideApp) out.push('藏起 App：' + [].concat(e.hideApp).map(function (id) { return pfName(apps, id); }).join('、'));
    [].concat(e.notify || []).forEach(function (n) { if (n) out.push('通知「' + sh(n.title || n.text) + '」'); });
    if (e.buzz) out.push('震動');
    if (e.wallpaper) out.push('換桌布');
    if (e.scene) out.push('播劇情「' + sh(SCN ? pfName(SCN, e.scene) : nmScene(G0(), e.scene)) + '」');
    if (e.go) out.push('打開畫面 ' + e.go);
    if (e.give) out.push('得到道具：' + [].concat(e.give).map(itemNm).join('、'));
    if (e.take) out.push('拿走道具：' + [].concat(e.take).map(itemNm).join('、'));
    if (e.timer != null) out.push(timerText(e.timer));
    return out;
  }
  // 選單一直開著：選一項改，改完回到選單；按「完成」或取消 = 結束
  function phoneFxEdit(e, game, DD, SCN) {
    e = Object.assign({}, e);
    var rooms = pfRooms(DD), apps = pfApps(DD), threads = pfThreads(DD), calls = pfCalls(DD), who = pfWho(DD);
    var kfr = ((DD.kakao || {}).friends || []).filter(function (f) { return f.cast; }).map(function (f) { return [f.id, f.name || f.id]; });
    var isGroup = function (id) { return ((DD.kakao || {}).groups || []).some(function (g) { return g.id === id; }); };
    var L = function (k) { var x = {}; x[k] = e[k]; return phoneFxLines(x, DD, SCN).join('、'); };
    var put = function (k, v) { if (v == null || v === '' || v === false || (Array.isArray(v) && !v.length)) delete e[k]; else e[k] = v; };
    // 多筆的（訊息、簡訊、通話紀錄、通知）：選一筆改或刪，或新增
    function many(k, title, form, read) {
      var list = [].concat(e[k] || []);
      return A.menu(title, list.map(function (x, i) { var o = {}; o[k] = [x]; return { label: phoneFxLines(o, DD)[0] || '第 ' + (i + 1) + ' 筆', value: 'e' + i }; }).concat([{ label: '＋ 新增', value: 'add' }])).then(function (c) {
        if (c == null) return;
        var i = c === 'add' ? -1 : +c.slice(1), x0 = i >= 0 ? list[i] : {};
        return A.ask(title, form(x0).concat(i >= 0 ? [{ key: '_del', label: '刪掉這一筆', type: 'check', value: false }] : []), '好').then(function (v) {
          if (!v) return;
          if (v._del) list.splice(i, 1);
          else { var x = read(v, x0); if (!x) return; if (i >= 0) list[i] = x; else list.push(x); }
          put(k, list);
        });
      });
    }
    function step() {
      var opts = [{ head: '訊息・電話' },
        { label: 'KakaoTalk 傳來訊息', hint: L('kakao') || (rooms.length ? '' : '還沒有好友、群組'), value: 'kakao' },
        { label: '收到簡訊', hint: L('sms') || (threads.length ? '' : '簡訊 App 還沒有對話'), value: 'sms' },
        { label: 'KakaoTalk 來電', hint: L('call') || (calls.length ? '' : '還沒有設定來電（KakaoTalk 的來電）'), value: 'call' },
        { label: '電話的通話紀錄多一筆', hint: L('recent'), value: 'recent' },
        { head: '手機' },
        { label: 'App 出現／藏起來', hint: [L('showApp'), L('hideApp')].filter(Boolean).join('；'), value: 'apps' },
        { label: '跳通知', hint: L('notify'), value: 'notify' },
        { label: e.buzz ? '震動：會（點一下取消）' : '震動', value: 'buzz', on: !!e.buzz },
        { label: '換桌布', hint: e.wallpaper ? '換了（點一下重選或拿掉）' : '', value: 'wallpaper' },
        { head: '畫面' },
        { label: '播一段劇情', hint: L('scene') || '等目前的劇情、電話結束、手機解鎖才播', value: 'scene' },
        { label: '打開某個畫面', hint: L('go'), value: 'go' },
        { head: '道具' },
        { label: '給玩家道具／拿走道具', hint: [L('give'), L('take')].filter(Boolean).join('；') || (itemOpts().length ? '' : '道具 App 還沒有道具'), value: 'items' },
        { head: '倒數' },
        { label: '倒數：開始、加減時間、停止', hint: L('timer') || '設定 → 全域倒數', value: 'timer' },
        { label: '完成', value: 'done' }];
      return A.menu('手機動作' + (phoneFxLines(e, DD, SCN).length ? '（' + phoneFxLines(e, DD, SCN).length + ' 項）' : ''), opts).then(function (c) {
        if (c == null || c === 'done') return e;
        var p;
        if (c === 'kakao') p = many('kakao', 'KakaoTalk 傳來訊息', function (x) {
          return [{ key: 'room', label: '哪個聊天室', type: 'select', value: x.room || (rooms[0] || [''])[0], options: rooms },
            { key: 'from', label: '群組的話：誰傳的', type: 'select', value: x.from || '', options: [['', '（一對一聊天不用選）']].concat(kfr) },
            { key: 'text', label: '訊息', type: 'textarea', value: x.text || '', placeholder: '{name} = 玩家的名字' }];
        }, function (v, x0) { if (!v.room || !String(v.text || '').trim()) return null; var o = Object.assign({}, x0, { room: v.room, text: String(v.text).trim() }); if (isGroup(v.room) && v.from) o.from = v.from; else delete o.from; return o; });
        else if (c === 'sms') p = threads.length ? many('sms', '收到簡訊', function (x) {
          return [{ key: 'thread', label: '哪個對話', type: 'select', value: x.thread || threads[0][0], options: threads }, { key: 'text', label: '簡訊內容', type: 'textarea', value: x.text || '' }];
        }, function (v, x0) { return v.thread && String(v.text || '').trim() ? Object.assign({}, x0, { thread: v.thread, text: String(v.text).trim() }) : null; }) : Promise.resolve(A.toast('先在簡訊 App 新增一個對話'));
        else if (c === 'call') p = A.ask('KakaoTalk 來電', [{ key: 'c', label: '哪一通（不管它原本設定的時間，現在就打來）', type: 'select', value: e.call || '', options: [['', '（不用）']].concat(calls) }], '好').then(function (v) { if (v) put('call', v.c); });
        else if (c === 'recent') p = many('recent', '通話紀錄多一筆', function (x) {
          var known = who.some(function (o) { return o[0] === x.who; });
          return [{ key: 'who', label: '聯絡人', type: 'select', value: known ? x.who : '', options: [['', '（用下面的號碼）']].concat(who) },
            { key: 'num', label: '或是號碼', value: known ? '' : (x.who || ''), placeholder: '0912-345-678' },
            { key: 'type', label: '種類', type: 'select', value: x.type || 'missed', options: [['missed', '未接來電'], ['in', '打來（接了）'], ['out', '打出去']] },
            { key: 'time', label: '時間（空白 = 現在）', value: x.time || '', placeholder: '例：21:30、昨天' }];
        }, function (v, x0) { var w = v.who || String(v.num || '').trim(); if (!w) return null; var o = Object.assign({}, x0, { who: w, type: v.type || 'missed' }); if (String(v.time || '').trim()) o.time = String(v.time).trim(); else delete o.time; return o; });
        else if (c === 'timer') {
          var tv = e.timer, tk = tv == null ? 'start' : tv === 'stop' || tv === 0 ? 'stop' : /^\s*\+/.test(String(tv)) ? 'add' : /^\s*-/.test(String(tv)) ? 'sub' : 'start';
          p = A.ask('倒數', [{ key: 'k', label: '做什麼', type: 'select', value: tk, options: [['start', '開始倒數（重新開始）'], ['add', '加時間'], ['sub', '減時間'], ['stop', '停止倒數'], ['', '（不用）']] },
            { key: 'n', label: '幾秒（開始：倒數多久；加減：加減幾秒）', type: 'number', value: tv != null && tv !== 'stop' ? Math.abs(parseInt(tv, 10)) || '' : ((DD.countdown || {}).seconds || 1800) }], '好').then(function (v) {
            if (!v) return; var n = Math.abs(Math.round(+v.n || 0));
            if (!v.k) put('timer', null); else if (v.k === 'stop') e.timer = 'stop'; else if (!n) A.toast('請填秒數'); else e.timer = v.k === 'start' ? n : (v.k === 'add' ? '+' : '-') + n;
          });
        }
        // 同一張表：每一個選「不變／A／B」（給道具・拿走；App 出現・藏起來）
        else if (c === 'items' || c === 'apps') {
          var isI = c === 'items', OP = isI ? itemOpts() : apps, kA = isI ? 'give' : 'showApp', kB = isI ? 'take' : 'hideApp', inA = [].concat(e[kA] || []).map(String), inB = [].concat(e[kB] || []).map(String);
          p = OP.length ? A.ask(isI ? '道具：給玩家／拿走' : 'App 出現／藏起來', OP.map(function (a) {
            return { key: 'o_' + a[0], label: a[1], type: 'select', value: inA.indexOf(String(a[0])) >= 0 ? 'a' : inB.indexOf(String(a[0])) >= 0 ? 'b' : '', options: [['', '不變'], ['a', isI ? '給玩家（放進背包）' : '出現'], ['b', isI ? '拿走' : '藏起來']] };
          }), '好').then(function (v) {
            if (!v) return;
            put(kA, OP.filter(function (a) { return v['o_' + a[0]] === 'a'; }).map(function (a) { return a[0]; }));
            put(kB, OP.filter(function (a) { return v['o_' + a[0]] === 'b'; }).map(function (a) { return a[0]; }));
          }) : Promise.resolve(A.toast('先在道具 App 新增道具（手機模擬 → 道具）'));
        }
        else if (c === 'notify') p = many('notify', '跳通知', function (x) {
          return [{ key: 'title', label: '標題', value: x.title || '' }, { key: 'text', label: '內容', type: 'textarea', value: x.text || '' },
            { key: 'go', label: '點了打開哪個畫面', type: 'select', value: x.go || '', options: [['', '（只是通知）']].concat(apps.map(function (a) { return ['#/' + a[0], a[1]]; })).concat(x.go && !apps.some(function (a) { return '#/' + a[0] === x.go; }) ? [[x.go, x.go]] : []) }];
        }, function (v, x0) { if (!String(v.title || '').trim() && !String(v.text || '').trim()) return null; var o = Object.assign({}, x0, { title: String(v.title || '').trim(), text: String(v.text || '').trim() }); if (v.go) o.go = v.go; else delete o.go; return o; });
        else if (c === 'buzz') { put('buzz', !e.buzz); p = Promise.resolve(); }
        else if (c === 'wallpaper') p = A.menu('換桌布', [{ label: '選一張圖片（主畫面和鎖定畫面都換）', value: 'both' }, { label: '只換主畫面', value: 'home' }, { label: '只換鎖定畫面', value: 'lock' }].concat(e.wallpaper ? [{ label: '不換了', value: 'rm', danger: true }] : [])).then(function (k) {
          if (!k) return; if (k === 'rm') { put('wallpaper', null); return; }
          return A.pickMedia(game, 'wall_' + Date.now().toString(36), { multiple: false }).then(function (ms) {
            var m = ms && ms[0]; if (!m || m.video) return;
            if (k === 'both') put('wallpaper', m.path);
            else { var w = typeof e.wallpaper === 'string' ? { home: e.wallpaper, lock: e.wallpaper } : Object.assign({}, e.wallpaper || {}); w[k] = m.path; put('wallpaper', w); }
          });
        });
        else if (c === 'scene') p = A.ask('播一段劇情', [{ key: 's', label: '哪一段（等目前的劇情、電話結束、手機解鎖才播）', type: 'select', value: e.scene || '', options: [['', '（不用）']].concat(SCN) }], '好').then(function (v) { if (v) put('scene', v.s); });
        else if (c === 'go') p = A.ask('打開某個畫面', [{ key: 'g', label: '哪個 App', type: 'select', value: /^#\/([^/]+)$/.test(e.go || '') ? e.go : '', options: [['', '（不用）']].concat(apps.map(function (a) { return ['#/' + a[0], a[1]]; })) },
          { key: 'h', label: '或是畫面網址（進階）', value: e.go && !/^#\/([^/]+)$/.test(e.go) ? e.go : '', placeholder: '#/browser/p/w1' }], '好').then(function (v) { if (v) put('go', String(v.h || '').trim() || v.g); });
        return Promise.resolve(p).then(step);
      });
    }
    return step();
  }
  // 這段劇情裡可以跳過去的位置
  function gotoOptionsHTML(v) {
    var labels = cur.steps.filter(function (x) { return x && x.label; }).map(function (x) { return x.label; }), found = !v || labels.indexOf(v) >= 0;
    return '<option value=""' + (v ? '' : ' selected') + '>接著往下（不跳）</option>' + labels.map(function (l) { return '<option value="' + esc(l) + '"' + (l === v ? ' selected' : '') + '>跳到 ' + esc(labelName(cur.steps, l)) + '</option>'; }).join('') +
      (found ? '' : '<option value="' + esc(v) + '" selected>（找不到的位置）</option>') + '<option value="__pick">另外選一句…</option>';
  }
  // 選一句 → 在那句前面放一個「可以跳過來的位置」，回傳它的名字（使用者看不到）
  function pickLineAsTarget() {
    var lines = cur.steps.map(function (s, i) { return { s: s, i: i }; }).filter(function (x) { return x.s && (x.s.text || x.s.choices); });
    return A.menu('跳到哪一句？', lines.slice(0, 80).map(function (x) { return { label: (x.i + 1) + '. ' + short(fill(x.s.text || ('玩家選：' + x.s.choices.map(function (c) { return c.text; }).join('／'))), 22), value: String(x.i) }; })).then(function (v) {
      if (v == null) return null;
      var idx = +v, prev = cur.steps[idx - 1];
      if (prev && otherKind(prev) === 'label') return prev.label;
      var name = 'p' + Date.now().toString(36).slice(-5);
      cur.steps.splice(idx, 0, { label: name });
      if (idx <= cur.sel) cur.sel++;
      return name;
    });
  }
  function musicChipsHTML(v) {
    var keys = Object.keys((D().game || {}).music || MUSIC_NAMES).filter(function (k) { return k !== 'volume'; });
    return '<div class="sx-who-pick">' + [['__null', '換回原本的音樂']].concat(keys.map(function (k) { return [k, musicName(k)]; })).map(function (o) {
      var on = (v === null && o[0] === '__null') || v === o[0];
      return '<button type="button" class="' + (on ? 'on' : '') + '" data-sx="music" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '</button>';
    }).join('') + '</div><input type="hidden" data-f="music" value="' + esc(v === null ? '__null' : v || '') + '">';
  }
  function editorHTML(s, i) {
    var k = stepKind(s), h = '<div class="sx-ed"><div class="sx-ed-head"><b>' + ({ text: s.who ? '台詞' : '旁白', choices: '玩家選項', bg: '換背景', media: '插入圖片／影片', puzzle: '謎題', lookup: '拿手機查', wait: '停頓' }[k] || { label: '可以跳過來的位置', goto: '跳到另一句', music: '換音樂', effects: '效果', end: '結束', ending: '進入結局', adv: '進階' }[otherKind(s)]) + '・第 ' + (i + 1) + ' 句</b><button type="button" class="sx-link sx-edmore" data-sx="edmore" aria-label="更多">⋯</button><button type="button" class="sx-link" data-sx="edclose">完成</button></div>';
    var more = '';
    if (k === 'text') {
      var known = !s.who || s.who === 'me' || !!castOf(s.who);
      h += '<label>誰說的</label>' + whoChips(s.who) + (known ? '' : '<label>名字<input data-f="whoName" value="' + esc(s.who) + '" placeholder="例：？？？"></label>') +
        '<label>' + (s.who ? '台詞' : '旁白') + '<textarea data-f="text" rows="3" placeholder="{name} = 玩家的名字">' + esc(s.text) + '</textarea></label>' +
        '<div class="sx-toggles"><label class="check"><input type="checkbox" data-f="shake"' + (s.shake ? ' checked' : '') + '>畫面晃動</label>' +
        '<label class="check"><input type="checkbox" data-f="headache"' + (s.headache ? ' checked' : '') + '>頭痛（模糊）</label>' +
        (s.who ? '' : '<label class="check"><input type="checkbox" data-f="center"' + (s.center ? ' checked' : '') + '>字放在畫面中間（不用對話框）</label>') + '</div>' +
        '<label>音效</label>' + sfxChips(s.sfx);
    } else if (k === 'choices') {
      h += '<label>選項上面的問題（選填）<input data-f="title" value="' + esc(s.title || '') + '"></label>' +
        s.choices.map(function (c, j) {
          var ex = Object.assign({}, c); ['text', 'goto', 'flag', 'if', 'effects'].forEach(function (k) { delete ex[k]; });
          return '<div class="sx-choice"><div class="sx-row2"><label>選項 ' + (j + 1) + '<input data-c="' + j + '" data-cf="text" value="' + esc(c.text) + '"></label>' +
            '<button class="del" data-sx="delchoice" data-j="' + j + '">刪除</button></div>' +
            '<label>選了之後<select data-c="' + j + '" data-cf="goto">' + gotoOptionsHTML(c.goto) + '</select></label>' +
            '<label class="check"><input type="checkbox" data-c="' + j + '" data-cf="remember"' + (c.flag ? ' checked' : '') + '>記住玩家選了這個（之後可以當條件）</label>' +
            '<input type="hidden" data-c="' + j + '" data-cf="flag" value="' + esc(c.flag ? JSON.stringify(c.flag) : '') + '">' +
            '<div class="sx-cond"><span class="sx-cond-l">效果</span><span class="sx-cond-t">' + esc(fxSummary(c.effects)) + '</span><button type="button" data-sx="fx" data-j="' + j + '">' + (c.effects ? '改效果' : '加效果') + '</button>' +
            '<input type="hidden" data-c="' + j + '" data-cf="_fx" value="' + esc(c.effects ? JSON.stringify(c.effects) : '') + '"></div>' +
            condBox('data-c="' + j + '" data-cf="_if"', c.if, '條件') +
            (Object.keys(ex).length ? '<details class="sx-more"><summary>進階</summary><textarea class="mono" data-c="' + j + '" data-cf="_json" rows="2">' + esc(JSON.stringify(ex)) + '</textarea></details>' : '') + '</div>';
        }).join('') + '<button class="add-line" data-sx="addchoice">再加一個選項</button>';
    } else if (k === 'bg') {
      h += '<label>換成哪個背景</label>' + bgPickHTML(bgSplit(s.bg)[0]) + '<label>只用照片的一塊（選填）<input data-f="bgpos" value="' + esc(bgSplit(s.bg)[1]) + '" placeholder="左,上,寬,高（照片的像素），例：152,0,568,1009；空白 = 整張"></label><label>CG 代碼（選填）<input data-f="cg" value="' + esc(s.cg || '') + '" placeholder="例：cg3；填了 = 看到這張就收進圖鑑"></label>';
    } else if (k === 'media') {
      var isV = /\.(mp4|mov|webm|m4v)$/i.test(s.media || '');
      h += '<label>圖片或影片（蓋住整個畫面，對話框先收起來）</label>' +
        (s.media ? (isV ? '<video class="sx-media-pv" src="' + esc(A.imgUrl(cur.game, s.media)) + '" muted playsinline preload="metadata"></video>' : '<img class="sx-media-pv" src="' + esc(A.imgUrl(cur.game, s.media)) + '" alt="">') : '') +
        '<button type="button" class="add-line" data-sx="mediaup">' + (s.media ? '換一個' : '選圖片或影片') + '</button><input type="hidden" data-f="media" value="' + esc(s.media || '') + '">' +
        '<label>看完之後<select data-f="next"><option value=""' + (s.next !== 'auto' ? ' selected' : '') + '>停在畫面上，玩家點一下才繼續</option><option value="auto"' + (s.next === 'auto' ? ' selected' : '') + '>' + (isV ? '影片播完自動接下一句' : '3 秒後自動接下一句') + '</option></select></label>' +
        (isV ? '<label class="sx-chk"><input type="checkbox" data-f="sound"' + (s.sound ? ' checked' : '') + '> 播影片本身的聲音（不勾 = 靜音，背景音樂照常）</label>' : '');
    } else if (k === 'lookup') {
      var lk = s.lookup || {}, lkApps = lk.apps || [], site = (ST[cur.game] && ST[cur.game].data && ST[cur.game].data.site) || {}, lkCast = site.cast || D().cast || [];
      h += '<p class="hint">對話框先收起來，玩家拿著手機自由查看；按畫面上方的「回到劇情」才繼續。</p>' +
        '<label>上方的提示<input data-f="lk_hint" value="' + esc(lk.hint || '') + '" placeholder="例：看看他的手機裡有什麼"></label>' +
        '<label>誰的手機<select data-f="lk_owner"><option value="">玩家自己的手機</option>' + lkCast.map(function (c) { return '<option value="' + esc(c.id) + '"' + (lk.owner === c.id ? ' selected' : '') + '>' + esc((c.short || c.name || c.id) + ' 的手機' + (((site.phones || {})[c.id]) ? '' : '（還沒設定，到設定分頁「成員的手機」）')) + '</option>'; }).join('') + '</select></label>' +
        '<label>只開放這些 App（都不勾 = ' + (lk.owner ? '照「成員的手機」設定' : '全部') + '）</label><div class="sx-chips">' + lkAppList().map(function (a) { return '<label class="sx-chk"><input type="checkbox" data-lkapp="' + a[0] + '"' + (lkApps.indexOf(a[0]) >= 0 ? ' checked' : '') + '> ' + esc(a[1]) + '</label>'; }).join('') + '</div>' +
        '<label>一開始打開<select data-f="lk_open">' + [['', '主畫面']].concat(lkAppList().map(function (a) { return ['#/' + a[0], a[1]]; })).map(function (o) { return '<option value="' + esc(o[0]) + '"' + ((lk.open || '') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>' +
        condBox('data-f="lk_until"', lk.until, '查到什麼才能回去') +
        '<label>回去的按鈕字<input data-f="lk_button" value="' + esc(lk.button || '') + '" placeholder="回到劇情"></label>' +
        (lk.until ? '<label>還沒查到就按的話，跳出的提示<input data-f="lk_notYet" value="' + esc(lk.notYet || '') + '" placeholder="好像還沒找到…"></label>' : '') +
        '<div class="sx-cond"><span class="sx-cond-l">查的時候發生的事</span><span class="sx-cond-t">' + esc(lkEvSummary(lk)) + '</span><button type="button" data-sx="lkev">' + ((lk.events || []).length ? '改' : '加') + '</button></div>';
    } else if (k === 'puzzle') {
      h += '<div class="sx-cond"><span class="sx-cond-l">謎題</span><span class="sx-cond-t">' + esc(puzzleSummary(s.puzzle)) + '</span><button type="button" data-sx="pzedit">改謎題</button>' +
        '<input type="hidden" data-f="_pz" value="' + esc(JSON.stringify(s.puzzle || {})) + '"></div>' +
        (s.puzzle && s.puzzle.q ? '<p class="hint">題目：' + esc(s.puzzle.q) + '</p>' : '') +
        '<label class="sx-chk"><input type="checkbox" data-f="noGiveUp"' + (s.noGiveUp ? ' checked' : '') + '> 不能放棄</label>' +
        '<label>' + (s.puzzle && s.puzzle.limit ? '時間到或放棄的話' : '放棄的話') + '<select data-f="fail">' + gotoOptionsHTML(s.fail) + '</select></label>' +
        '';
    } else if (k === 'wait') {
      h += '<label>' + (s.wait ? '停頓幾毫秒（對話框收起來）' : '停住幾毫秒（點了沒反應）') + '<input type="number" data-f="' + (s.wait ? 'wait' : 'hold') + '" value="' + esc(s.wait || s.hold) + '"></label>' +
        ('figure' in s ? '<label>畫面中間淡入的圖（空白 = 把圖淡出）<input data-f="figure" value="' + esc(s.figure || '') + '" placeholder="例：images/hub/form-angel.png"></label>' +
          '<label class="check"><input type="checkbox" data-f="figureGlow"' + (s.figureGlow ? ' checked' : '') + '>加上主畫面型態圖的描邊</label>' : '');
    }
    var ex2 = k === 'other' ? (function () { var o = Object.assign({}, s); delete o._c; delete o._ct; delete o.if; return o; })() : extraOf(s);
    if (k === 'other') {
      var ok2 = otherKind(s);
      if (ok2 === 'label') h += '<p class="hint">跳轉點：' + esc(labelName(cur.steps, s.label)) + '</p>';
      else if (ok2 === 'goto') h += '<label>跳到哪裡<select data-f="goto">' + gotoOptionsHTML(s.goto) + '</select></label>' + condBox('data-f="_if"', s.if, '什麼時候才跳');
      else if (ok2 === 'music') h += '<label>換成哪首音樂</label>' + musicChipsHTML(s.music);
      else if (ok2 === 'effects') h += '<div class="sx-cond"><span class="sx-cond-l">效果</span><span class="sx-cond-t">' + esc(fxSummary(s.effects)) + '</span><button type="button" data-sx="fx">改效果</button>' +
        '<input type="hidden" data-f="_fx" value="' + esc(s.effects ? JSON.stringify(s.effects) : '') + '"></div>';
      else if (ok2 === 'end') h += '<p class="hint">劇情結束</p>';
      else if (ok2 === 'ending') h += '<label>進入哪個結局<select data-f="ending">' + Object.keys(D().endings || {}).map(function (k) { return '<option value="' + esc(k) + '"' + (k === s.ending ? ' selected' : '') + '>' + esc(endingName(k)) + '</option>'; }).join('') + '</select></label>';
      else h += (s.call ? '<button type="button" class="add-line" data-sx="calledit">✎ 編輯通話劇本（' + esc(roomName(s.call.room)) + '）</button>' : '') +
        '<label>進階設定（給熟悉程式的人）<textarea class="mono" data-f="_all" rows="3">' + esc(JSON.stringify(ex2, null, 1)) + '</textarea></label>';
    }
    if (k === 'text' && (s.wishIs || hasWish())) more += '<label>許願之後<select data-f="wishIs"><option value="">一律播</option>' + Object.keys(WISH_IS).map(function (w) { return '<option value="' + w + '"' + (s.wishIs === w ? ' selected' : '') + '>' + esc(WISH_IS[w]) + '</option>'; }).join('') + '</select></label>';
    more += (k === 'other' && otherKind(s) === 'goto' ? '' : condBox('data-f="_if"', s.if)) +
      (k !== 'other' && ex2 ? '<label>進階設定（給熟悉程式的人）<textarea class="mono" data-f="_extra" rows="2">' + esc(JSON.stringify(ex2)) + '</textarea></label>' : '') +
      '<label>註解（只有劇情檔看得到）<input data-f="_c" value="' + esc((s._c || []).concat(s._ct || []).join(' / ')) + '"></label>';
    h += '<details class="sx-more"' + (s.if || (k !== 'other' && ex2) ? ' open' : '') + '><summary>更多（條件、註解）</summary>' + more + '</details>' +
      '<div class="sx-tools"><button class="sx-addbtn" data-sx="addmenu" data-at="' + (i + 1) + '">＋ 在下面加一句</button></div></div>';
    return h;
  }
  // 音效：用按鈕選（點了會試聽）
  function sfxChips(v) {
    var snd = (D().game || {}).sounds || {}, keys = Object.keys(snd).filter(function (k) { return typeof snd[k] === 'string'; });
    if (v && keys.indexOf(v) < 0) keys.push(v);
    return '<div class="sx-who-pick sx-sfx">' + [['', '不要音效']].concat(keys.map(function (k) { return [k, sfxName(k)]; })).map(function (o) {
      return '<button type="button" class="' + (o[0] === (v || '') ? 'on' : '') + '" data-sx="sfxpick" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '</button>';
    }).join('') + '</div><input type="hidden" data-f="sfx" value="' + esc(v || '') + '">';
  }
  // 這段劇情用在哪裡（主線排程、日程、其他劇情的 goto…）
  function usedBy(key, game) {
    var out = [], st = ST[game || cur.game];
    st.order.forEach(function (p) {
      var pt = st.files[p].parts; if (!pt) return;
      pt.story.forEach(function (x) { if (x.scene === key) out.push(x.date || ''); });
    });
    // 節日要播的劇情（看草稿裡的設定，剛改的也算）
    ((((st.data || {}).site || {}).plan || {}).holidays || []).forEach(function (h) { if (h.scene === key) out.push((h.title || '節日') + ' ' + (h.date || '')); });
    var re = new RegExp('["\']' + reEsc(key) + '["\']'), files = [];
    [{ p: 'js/data.js', text: (st.data && st.data.text) || st.dataText }].concat(st.order.map(function (p) { return { p: p, text: st.files[p].text }; })).forEach(function (f) {
      var t = f.text.replace(new RegExp('(^|[\\s,{])(["\']?)' + reEsc(key) + '\\2\\s*:\\s*\\['), '').replace(new RegExp('["\']?scene["\']?\\s*:\\s*["\']' + reEsc(key) + '["\']', 'g'), '');
      if (re.test(t)) files.push(fileLabel(f.p, game));
    });
    return out.concat(files.length ? ['（' + files.join('、') + ' 裡有提到）'] : []);
  }
  function paintStatus() {
    var el = document.getElementById('sx-status');
    if (!el) return;
    el.className = 'sx-status ' + (cur.status || '');
    el.textContent = { editing: '…', checking: '檢查中…', saved: '已存成草稿', error: '沒有存：' + (cur.statusMsg || '') }[cur.status] || '';
  }

  /* ---------------- 預覽：遊戲的對話框 ---------------- */
  var pv = null;
  function setupPreview() {
    var G = A.GAMES[cur.game], base = A.pagesOf(cur.game), f = document.getElementById('sx-prev');
    pv = null;
    f.onload = function () {
      pv = f.contentDocument; themePreview(); paintPreview();
      pv.addEventListener('click', function (e) {
        if (play) {   // 試播中：點選項 = 選這個；點其他地方 = 這句直接顯示完／下一句
          var cb = e.target.closest('#vn-choices button');
          if (cb && play.choice) play.choice(+cb.dataset.j); else if (play.next) play.next();
          return;
        }
        if (e.target.closest('[contenteditable]')) return; move(1);
      });
      var tx = pv.getElementById('vn-text');
      // 直接在對話框裡改字：點到字就變成原文（{name} 不代換），打的字同步到下面的欄位
      tx.addEventListener('focus', function () { var s = cur.steps[cur.sel]; if (s && s.text != null) tx.innerText = s.text; });
      tx.addEventListener('input', function () {
        var s = cur.steps[cur.sel]; if (!s || s.text == null) return;
        s.text = tx.innerText.replace(/\n$/, '');
        var ta = wrap.querySelector('.sx-ed [data-f=text]'); if (ta) ta.value = s.text;
        paintRow(); queueSave();
      });
      tx.addEventListener('keydown', function (e) { if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Escape') { e.preventDefault(); tx.blur(); } });
      tx.addEventListener('blur', function () { paintPreview(); });
    };
    f.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base href="' + esc(base) + '">' +
      (G.story.fonts || []).map(function (u) { return '<link rel="stylesheet" href="' + esc(u) + '">'; }).join('') +
      G.css.concat(G.story.css || []).map(function (c) { return '<link rel="stylesheet" href="' + esc(c) + '">'; }).join('') +
      '<style>html,body{background:#1b1b1f}.phone{max-height:none}.vn-tools{display:none!important}[contenteditable]{cursor:text;outline:1px dashed rgba(127,127,127,.55);outline-offset:3px;border-radius:4px}[contenteditable]:focus{outline:2px solid #5b8cff;outline-offset:3px}</style></head><body>' +
      '<div class="phone story-full" id="phone"><div class="screens"><section class="home" id="home"></section></div>' +
      '<div class="vn show" id="vn"><div class="vn-bg in" id="vn-bg"></div><div class="vn-black"></div>' +
      '<div class="vn-tools"><button type="button">自動</button><button type="button">快轉</button><button type="button">紀錄</button><button type="button">存檔</button></div>' +
      '<div class="vn-choices" id="vn-choices"></div>' +
      '<div class="vn-box done" id="vn-box"><img class="vn-face" id="vn-face" alt="" hidden><div class="vn-who" id="vn-who"></div><div class="vn-text" id="vn-text"></div><i class="vn-next"></i></div></div></div></body></html>';
  }
  function fill(t) {
    var nm = (D().storyText || {}).defaultName || '轉學生';
    return String(t || '').replace(/\{name\}/g, nm).replace(/\{member\}/g, '（成員）').replace(/\{wish\}/g, '（許願的對象）');
  }
  /* ---- 試播：從選的那一句開始，像遊戲一樣播（逐字出現、自動往下；點預覽 = 快一點；選項點了照 goto 走） ---- */
  var play = null;
  function paintPlayBtn() {
    wrap.querySelectorAll('[data-sx=play]').forEach(function (b) { b.textContent = play ? '■ 停止' : '▶ 試播'; b.classList.toggle('on', !!play); });
    var mn = document.getElementById('sx-main'); if (mn) mn.classList.toggle('playing', !!play);
    document.body.classList.toggle('sx-playing', !!play);
  }
  function playStop(natural) {
    if (!play) return;
    clearTimeout(play.t); clearInterval(play.iv); play = null;
    paintPlayBtn(); paintAssume(); paintPreview();
    if (dayPlay) { if (natural === true) setTimeout(dayNext, 900); else dayPlayEnd(); }
  }
  /* ---- 試玩整天：照「這天的播放順序」一段一段播（劇情自動接下一段；聊天在手機打開，看完按「下一個」） ---- */
  var dayPlay = null;
  function dayPlayBar() {
    var el = document.getElementById('dayplay');
    if (!dayPlay) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'dayplay'; document.body.appendChild(el);
      el.addEventListener('click', function (e) { var t = e.target.closest('button'); if (!t) return; if (t.dataset.dp === 'next') { if (play) { clearTimeout(play.t); clearInterval(play.iv); play = null; paintPlayBtn(); paintAssume(); paintPreview(); } dayNext(); } if (t.dataset.dp === 'end') dayPlayEnd(true); }); }
    var d = dayPlay, x = d.list[d.i] || {}, nx = d.list[d.i + 1];
    el.innerHTML = '<div class="dp-t"><b>' + d.title + ' 試玩 ' + (d.i + 1) + '/' + d.list.length + '</b><span>' + esc((x.tag ? x.tag + '｜' : '') + (x.label || '')) + '</span>' +
      (x.note ? '<small>' + esc(x.note) + '</small>' : '') + '</div>' +
      '<button data-dp="next">' + (nx ? '下一個 ›' : '結束') + '</button><button data-dp="end" class="dp-x" aria-label="停止試玩">✕</button>';
  }
  function dayPlayEnd(byUser) {
    if (!dayPlay) return;
    var t = dayPlay.title; dayPlay = null; dayPlayBar();
    if (play) playStop();
    A.toast(byUser ? '停止試玩' : t + ' 試玩完了');
  }
  function dayPlayStart(game, iso) {
    var r = dayOrderItems(game, iso), st = ST[game], list = [];
    r.list.forEach(function (x) {
      var sc = x.scene || (/^story:/.test(x.key) ? x.key.slice(6) : '');
      if (sc && st.scenes[sc]) list.push({ kind: 'scene', scene: sc, tag: x.tag, label: x.label });
      else if (x.room) list.push({ kind: 'chat', room: x.room, tag: x.tag, label: x.label, note: '在手機裡看完，按「下一個」' });
      else if (x.key === 'activity') list.push({ kind: 'pick', pick: 'activity', tag: x.tag, label: '玩家排的日程', note: '選要去哪裡、看哪一段' });
      else if (x.key === 'bond') list.push({ kind: 'pick', pick: 'bond', tag: x.tag, label: '愛情線／CP 線', note: '選要看誰的' });
      else if (x.key === 'gift') list.push({ kind: 'pick', pick: 'gift', tag: x.tag, label: x.label, note: '選送給誰' });
    });
    if (!list.length) { A.toast('這天沒有可以試玩的內容'); return; }
    var p = iso.split('-');
    if (window.SORT_SIM && window.SORT_SIM.setPreview) window.SORT_SIM.setPreview(iso); else A.LS.set('preview_' + game, Object.assign({}, A.LS.get('preview_' + game, null) || {}, { date: iso }));
    dayPlay = { game: game, iso: iso, list: list, i: -1, title: (+p[1]) + '/' + (+p[2]) };
    dayNext();
  }
  function dayNext() {
    if (!dayPlay) return;
    var d = dayPlay; d.i++;
    if (d.i >= d.list.length) { dayPlayEnd(); return; }
    var x = d.list[d.i]; dayPlayBar();
    if (x.kind === 'scene') {
      openSceneAt(d.game, x.scene, 0).then(function () { setTimeout(function () { if (dayPlay === d && !play) { playStart(); } }, 350); });
    } else if (x.kind === 'chat') {
      if (window.SORT_SIM) window.SORT_SIM.openChat(x.room, d.iso);
    } else if (x.kind === 'pick') dayPick(d, x);
  }
  // 試玩這一天：日程、愛情線、送禮 → 讓你選（玩家在遊戲裡會選的），選了就播那段劇情
  function dayPick(d, x) {
    var game = d.game, sc = ST[game].scenes, keys = Object.keys(sc), cast = (D().cast || []).filter(function (c) { return /^m\d/.test(c.id); });
    var nm = function (k) { return nmScene(game, k); };
    function chooseScene(title, ks) {
      if (!ks.length) { A.toast('還沒有寫這裡的劇情'); return dayPick(d, x); }
      return A.menu(title, ks.map(function (k) { return { label: nm(k), value: k }; }).concat([{ label: '不看，下一個', value: '-' }])).then(function (k) {
        if (dayPlay !== d) return;
        if (!k) return;
        if (k !== '-') d.list.splice(d.i + 1, 0, { kind: 'scene', scene: k, tag: x.tag, label: nm(k) });
        dayNext();
      });
    }
    function who(title) {
      return A.menu(title, cast.map(function (c) { return { label: c.name || c.id, value: c.id }; }).concat([{ label: '跳過', value: '-' }]));
    }
    if (x.pick === 'activity') {
      var acts = (((D().plan || {}).activities) || []);
      A.menu('去哪裡？', acts.map(function (a) { return { label: a.label + (a.place ? '（' + a.place + '）' : ''), value: a.id }; }).concat([{ label: '回家／跳過', value: '-' }])).then(function (id) {
        if (dayPlay !== d || !id) return;
        if (id === '-') return dayNext();
        var sp = ((D().plan || {}).specials || []).filter(function (e) { return e.activity === id && sc[e.scene]; }).map(function (e) { return e.scene; });
        var re = new RegExp('^(act|rand|sp)_' + id + '_');
        chooseScene('在' + ((acts.filter(function (a) { return a.id === id; })[0] || {}).label || id) + '看哪一段？', sp.concat(keys.filter(function (k) { return re.test(k) && sp.indexOf(k) < 0; })));
      });
    } else if (x.pick === 'bond') {
      who('看誰的愛情線、CP 線？').then(function (m) {
        if (dayPlay !== d || !m) return;
        if (m === '-') return dayNext();
        var re = new RegExp('^(love_' + m + '_|fr_' + m + '|confess_' + m + '$|cp_(.*_)?' + m + '(_|$))');
        chooseScene(nameOf(m) + '：看哪一段？', keys.filter(function (k) { return re.test(k); }));
      });
    } else {
      who('送禮給誰？').then(function (m) {
        if (dayPlay !== d || !m) return;
        if (m === '-') return dayNext();
        var ks = keys.filter(function (k) { return k === 'gift_' + m || new RegExp('^gift_by_.*' + m).test(k); });
        if (!ks.length) { A.toast('沒有寫送給' + nameOf(m) + '的劇情（遊戲會顯示一句旁白）'); return dayNext(); }
        chooseScene('送給' + nameOf(m) + '：看哪一段？', ks);
      });
    }
  }
  function labelAt(name) { for (var j = 0; j < cur.steps.length; j++) if (cur.steps[j] && cur.steps[j].label === name) return j; return -1; }
  function playStart(as) { if (!cur.steps || !readEditor()) return; play = { as: as || null }; paintPlayBtn(); paintAssume(); playStep(cur.sel); }
  /* ---- 試播時假設數值：只問這段劇情的條件用到的東西 ---- */
  function sceneConds() {
    var out = [];
    (cur.steps || []).forEach(function (s) { if (!s) return; if (s.if) out.push(s.if); (s.choices || []).forEach(function (c) { if (c.if) out.push(c.if); }); });
    return out;
  }
  function condVars() {
    var v = { aff: {}, pair: {}, awake: {}, flag: {}, who: {}, date: false, phase: false, day: false, loop: false, allAwake: false, lover: false };
    (function walk(c) {
      if (c == null) return;
      if (typeof c === 'string') { v.flag[c] = 1; return; }
      if (Array.isArray(c)) { c.forEach(walk); return; }
      ['aff', 'pair', 'awake'].forEach(function (k) { Object.keys(c[k] || {}).forEach(function (m) { v[k][m] = 1; }); });
      if (Array.isArray(c.pairTop)) c.pairTop.forEach(function (k) { v.pair[k] = 1; });
      [].concat(c.flag || [], c.notFlag || []).forEach(function (f) { v.flag[f] = 1; });
      [].concat(c.awakened || [], c.notAwakened || []).forEach(function (m) { v.who[m] = 1; });
      if (c.lover || c.notLover || c.couple || c.notCouple) v.lover = true;
      if (c.date != null || c.weekday != null || c.month != null) v.date = true;
      if (c.phase) v.phase = true; if (c.day != null) v.day = true; if (c.loop != null) v.loop = true; if (c.allAwake != null) v.allAwake = true;
      if (c.any) walk(c.any); if (c.not) walk(c.not);
    })(sceneConds());
    return v;
  }
  function assumeForm(as0) {
    var v = condVars(), f = [], cast = (D().cast || []);
    if (v.date) f.push({ key: 'date', label: '假設今天是', type: 'date', value: as0.date || (A.LS.get('preview_' + cur.game, null) || {}).date || String((D().game || {}).startDate || '') });
    if (v.phase) f.push({ key: 'phase', label: '假設時段', type: 'select', value: as0.phase || 'afterschool', options: PHASES });
    if (v.day) f.push({ key: 'day', label: '假設是遊戲第幾天', type: 'number', value: as0.day != null ? as0.day : 1 });
    if (v.loop) f.push({ key: 'loop', label: '假設是第幾輪', type: 'number', value: as0.loop != null ? as0.loop : 1 });
    Object.keys(v.aff).forEach(function (m) { f.push({ key: 'aff.' + m, label: nameOf(m) + '的好感度', type: 'number', signed: true, value: ((as0.aff || {})[m]) || 0 }); });
    Object.keys(v.pair).forEach(function (k) { f.push({ key: 'pair.' + k, label: pairN(k) + '的關係', type: 'number', signed: true, value: ((as0.pair || {})[k]) || 0 }); });
    Object.keys(v.awake).forEach(function (m) { f.push({ key: 'awake.' + m, label: nameOf(m) + '的覺醒值', type: 'number', value: ((as0.awake || {})[m]) || 0 }); });
    Object.keys(v.who).forEach(function (m) { f.push({ key: 'woke.' + m, label: nameOf(m) + '已經覺醒', type: 'check', value: !!((as0.woke || {})[m]) }); });
    if (v.allAwake) f.push({ key: 'allAwake', label: allAwakeT(), type: 'check', value: !!as0.allAwake });
    if (v.lover) cast.forEach(function (c) { f.push({ key: 'lover.' + c.id, label: (c.short || c.name) + '是玩家的戀人', type: 'check', value: !!((as0.lover || {})[c.id]) }); });
    Object.keys(v.flag).forEach(function (fl) { f.push({ key: 'flag.' + fl, label: flagName(fl).replace(/^看過/, '已經看過').replace(/^找到/, '已經找到'), type: 'check', value: !!((as0.flag || {})[fl]) }); });
    return A.ask('試播時假設', f, '開始試播').then(function (r) {
      if (!r) return null;
      var as = { aff: {}, pair: {}, awake: {}, woke: {}, lover: {}, flag: {} };
      Object.keys(r).forEach(function (k) {
        var m = /^(aff|pair|awake|woke|lover|flag)\.(.+)$/.exec(k);
        if (m) { if (m[1] === 'aff' || m[1] === 'pair' || m[1] === 'awake') as[m[1]][m[2]] = +r[k] || 0; else if (r[k]) as[m[1]][m[2]] = true; }
        else if (k === 'day' || k === 'loop') as[k] = +r[k] || 0;
        else if (k === 'allAwake') as.allAwake = !!r[k];
        else as[k] = r[k];
      });
      return as;
    });
  }
  function assumeText(as) {
    var t = [];
    if (as.date) t.push(mdS2(as.date.slice(5))); if (as.phase) t.push(PH_NAME[as.phase] || '');
    Object.keys(as.aff || {}).forEach(function (m) { t.push(nameOf(m) + '好感 ' + as.aff[m]); });
    Object.keys(as.pair || {}).forEach(function (k) { t.push(pairN(k) + ' ' + as.pair[k]); });
    Object.keys(as.awake || {}).forEach(function (m) { t.push(nameOf(m) + '覺醒 ' + as.awake[m]); });
    Object.keys(as.flag || {}).forEach(function (f) { t.push(flagName(f)); });
    return t.filter(Boolean).join('、') || '都不成立';
  }
  function ruleOk(v, n, kind) {
    n = +n || 0;
    var tp = thrParse(v); if (tp) { var tv = thrVal(kind || 'aff', tp.k); if (tv == null) return true; v = tp.op === '<' ? '<' + tv : tv; }
    if (Array.isArray(v)) return n >= v[0] && n <= v[1];
    if (typeof v === 'number') return n >= v;
    var m = /^\s*(>=|<=|>|<|==|=|!=)?\s*(-?[\d.]+)\s*$/.exec(String(v)); if (!m) return true;
    var x = +m[2]; switch (m[1] || '>=') { case '>=': return n >= x; case '<=': return n <= x; case '>': return n > x; case '<': return n < x; case '!=': return n !== x; default: return n === x; }
  }
  function condOk(c, as) {
    if (c == null || c === '' || c === true) return true;
    if (typeof c === 'string') return !!as.flag[c];
    if (Array.isArray(c)) return c.every(function (x) { return condOk(x, as); });
    var mdN = as.date ? as.date.slice(5) : null, ok = true;
    var mk = function (md) { var m = /^(\d{1,2})-(\d{1,2})$/.exec(String(md)); return m ? mdKey(A.pad(+m[1]) + '-' + A.pad(+m[2])) : 0; };
    Object.keys(c).forEach(function (k) {
      if (!ok) return; var v = c[k];
      if (k === 'date' && mdN) ok = Array.isArray(v) ? mk(mdN) >= mk(v[0]) && mk(mdN) <= mk(v[1]) : mk(mdN) === mk(v);
      else if (k === 'weekday' && as.date) ok = [].concat(v).indexOf(new Date(as.date + 'T12:00').getDay()) >= 0;
      else if (k === 'month' && as.date) ok = [].concat(v).indexOf(+as.date.slice(5, 7)) >= 0;
      else if (k === 'phase' && as.phase) ok = [].concat(v).indexOf(as.phase) >= 0;
      else if ((k === 'day' || k === 'loop') && as[k] != null) ok = ruleOk(v, as[k]);
      else if (k === 'aff' || k === 'pair' || k === 'awake') ok = Object.keys(v || {}).every(function (m) { var val = as[k][m]; if (val == null && k === 'pair') val = as.pair[m.split('-').reverse().join('-')]; return ruleOk(v[m], val, k); });
      else if (k === 'flag') ok = [].concat(v).every(function (f) { return as.flag[f]; });
      else if (k === 'notFlag') ok = [].concat(v).every(function (f) { return !as.flag[f]; });
      else if (k === 'awakened') ok = [].concat(v).every(function (m) { return as.woke[m]; });
      else if (k === 'notAwakened') ok = [].concat(v).every(function (m) { return !as.woke[m]; });
      else if (k === 'lover') ok = [].concat(v).some(function (m) { return as.lover[m]; });
      else if (k === 'notLover') ok = [].concat(v).every(function (m) { return !as.lover[m]; });
      else if (k === 'allAwake') ok = !!v === !!as.allAwake;
      else if (k === 'pairTop' && Array.isArray(v)) { var pv = function (pk) { var x = as.pair[pk]; if (x == null) x = as.pair[pk.split('-').reverse().join('-')]; return +x || 0; }; ok = v.slice(1).every(function (pk) { return pv(v[0]) > pv(pk); }); }
      else if (k === 'any') ok = [].concat(v).some(function (x) { return condOk(x, as); });
      else if (k === 'not') ok = !condOk(v, as);
    });
    return ok;
  }
  function paintAssume() {
    var bar = wrap.querySelector('.sx-prevbar'); if (!bar) return;
    var t = bar.querySelector('.sx-assume'); if (t) t.remove();
    if (play && play.as) bar.insertAdjacentHTML('afterend', '<div class="sx-assume">假設：' + esc(assumeText(play.as)) + '</div>');
    else { var o = wrap.querySelector('.sx-assume'); if (o) o.remove(); }
  }
  function playStep(i) {
    if (!play) return;
    clearTimeout(play.t); clearInterval(play.iv); play.iv = null; play.next = null; play.choice = null;
    if (i < 0 || i >= cur.steps.length) { playStop(true); return; }
    var s = cur.steps[i];
    // 有假設：條件不成立的句子跳過；有條件的跳轉照假設決定
    if (play.as && s.if && !condOk(s.if, play.as)) { playStep(i + 1); return; }
    // 許願之後的獨白：遊戲只播玩家選的那種（試播用遇到的第一種）
    if (s.wish) play.wish = null;
    if (s.wishIs) { if (!play.wish) play.wish = s.wishIs; else if (play.wish !== s.wishIs) { playStep(i + 1); return; } }
    // 沒有條件的跳轉：直接跳過去（沒有假設時，有條件的跳轉照順序往下）
    if (s.goto && (!s.if || play.as) && !s.choices && s.text == null) { var g = labelAt(s.goto); playStep(g >= 0 ? g : i + 1); return; }
    cur.sel = i; refreshSteps();
    var on = wrap.querySelector('#sx-steps .sx-step.on'); if (on) on.scrollIntoView({ block: 'nearest' });
    // 劇情在這裡結束（或進入結局）：和遊戲一樣停下來（有條件的、沒有假設時照順序往下）
    if ((s.end || s.ending) && (!s.if || play.as)) { play.t = setTimeout(function () { var dp = !!dayPlay; playStop(!s.ending); if (!dp || s.ending) A.toast(s.ending ? '這裡進入結局，試播停在這裡' : '劇情在這裡結束'); }, 600); return; }
    if (s.choices) {
      play.choice = function (j) { var c = s.choices[j], to = c && c.goto ? labelAt(c.goto) : -1; playStep(to >= 0 ? to : i + 1); };
      return;
    }
    if (s.text != null && pv) {
      var tx = pv.getElementById('vn-text'), box = pv.getElementById('vn-box'), full = tx.textContent, n = 0;
      tx.textContent = ''; box.classList.remove('done');
      var done = function () { clearInterval(play.iv); play.iv = null; tx.textContent = full; box.classList.add('done'); play.t = setTimeout(function () { playStep(i + 1); }, 900 + full.length * 40); };
      play.iv = setInterval(function () { n++; tx.textContent = full.slice(0, n); if (n >= full.length) done(); }, 40);
      play.next = function () { if (play.iv) done(); else playStep(i + 1); };
      return;
    }
    // 拿手機查：遊戲裡要玩家查完才繼續 → 試播停在這裡，點一下才往下
    if (s.lookup) {
      if (pv && pv.getElementById('vn')) pv.getElementById('vn').classList.add('see-phone');
      A.toast('📱 拿手機查：' + lookupSummary(s.lookup) + '\n（遊戲裡玩家查完按「回到劇情」才繼續；點預覽往下）', 6000);
      play.next = function () { if (pv && pv.getElementById('vn')) pv.getElementById('vn').classList.remove('see-phone'); playStep(i + 1); };
      return;
    }
    var ms = s.wait || s.hold || (s.media || s.puzzle ? 1500 : s.bg != null ? 700 : 150);
    play.next = function () { playStep(i + 1); };
    play.t = setTimeout(function () { playStep(i + 1); }, ms);
  }
  // 外觀（data.js 的 theme）套到預覽：和遊戲同一份 engine/theme.js
  function themePreview() { var TH = window.PhoneKit && window.PhoneKit.theme, game = cur.game; if (TH && pv) TH.apply(D().theme, pv, function (p) { return A.imgUrl(game, p); }); }
  function paintPreview() {
    themePreview();
    var pos = document.getElementById('sx-pos');
    if (pos) pos.textContent = (cur.sel + 1) + ' / ' + cur.steps.length;
    if (!pv || !pv.getElementById('vn')) return;
    var steps = cur.steps, i = Math.min(cur.sel, steps.length - 1), bg = D().storyBg || '', line = null;
    for (var j = 0; j <= i; j++) { var s = steps[j]; if (s.bg != null) bg = s.bg; if (s.text != null) line = s; }
    var vn = pv.getElementById('vn'), bgEl = pv.getElementById('vn-bg'), h = D().home || {};
    vn.classList.toggle('see-phone', bg === 'phone' || bg === 'phone-dim');
    vn.classList.toggle('dim', bg === 'phone-dim');
    var home = pv.getElementById('home');
    home.style.backgroundImage = bg === 'phone' || bg === 'phone-dim' ? 'url("' + A.pagesOf(cur.game) + (h.wallpaper || 'images/wallpaper.jpg') + '")' : 'none';
    bg = bgSplit(bg)[0];
    bgEl.style.backgroundImage = bg && bg !== 'phone' && bg !== 'phone-dim' && bg !== 'black' ? 'url("' + (/^https?:/.test(bg) ? bg : A.imgUrl(cur.game, bg)) + '")' : 'none';
    var box = pv.getElementById('vn-box'), who = pv.getElementById('vn-who'), tx = pv.getElementById('vn-text'), face = pv.getElementById('vn-face');
    var cur2 = steps[i], ch = pv.getElementById('vn-choices');
    if (line) {
      var name = !line.who ? '' : line.who === 'me' ? ((D().storyText || {}).defaultName || '轉學生') : (castOf(line.who) ? (castOf(line.who).short || castOf(line.who).name) : fill(line.who));
      box.style.visibility = cur2.wait ? 'hidden' : '';
      box.classList.toggle('narration', !name);
      who.textContent = name; who.hidden = !name;
      var editable = cur2 === line && !play;
      if (editable) { try { tx.contentEditable = 'plaintext-only'; } catch (e) { tx.contentEditable = 'true'; } tx.title = '點一下就能直接改字'; }
      else { tx.removeAttribute('contenteditable'); tx.title = ''; }
      if (!editable || pv.activeElement !== tx) tx.textContent = fill(line.text);
      var pc = castOf(line.who);
      if (pc && pc.portrait) { face.src = A.pagesOf(cur.game) + pc.portrait; face.hidden = false; } else face.hidden = true;
    } else { box.style.visibility = 'hidden'; }
    if (cur2 && cur2.choices) {
      ch.innerHTML = (cur2.title ? '<p class="vn-ch-title">' + esc(fill(cur2.title)) + '</p>' : '') + cur2.choices.map(function (c, j) { return play && play.as && c.if && !condOk(c.if, play.as) ? '' : '<button type="button" data-j="' + j + '">' + esc(fill(c.text)) + '</button>'; }).join('');
      ch.classList.add('show');
    } else { ch.classList.remove('show'); ch.innerHTML = ''; }
    vn.classList.toggle('sort-shake', !!(cur2 && cur2.shake));
  }
  function move(d) {
    cur.sel = Math.max(0, Math.min(cur.steps.length - 1, cur.sel + d));
    var box = document.getElementById('sx-steps');
    if (box) { box.innerHTML = stepsHTML(); var on = box.querySelector('.sx-step.on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
    paintPreview();
  }

  /* ---------------- 操作 ---------------- */
  function openScene(key) {
    if (play) { clearTimeout(play.t); clearInterval(play.iv); play = null; }
    var st = ST[cur.game], path = st.scenes[key], text = st.files[path].text, a = sceneArray(text, key);
    var cms = a ? elementComments(text, a.open) : [];
    cur.key = key; cur.sel = 0; cur.status = ''; cur.edOpen = false;
    cur.steps = A.clone(st.files[path].parts.scenes[key]).map(function (s, i) { var c = cms[i]; if (c && c.before.length) s._c = c.before; if (c && c.after.length) s._ct = c.after; return s; });
    render();
  }
  // 讀編輯區的欄位 → 改 cur.steps
  // 這段劇情的旁白大多放在畫面中間 → 新加的旁白也一樣
  function narrCenter() { var a = (cur.steps || []).filter(function (x) { return x.text != null && !x.who; }); return a.length > 0 && a.filter(function (x) { return x.center; }).length * 2 >= a.length; }
  function readEditor() {
    var ed = wrap.querySelector('.sx-ed'); if (!ed) return true;
    var s = cur.steps[cur.sel], k = stepKind(s), ok = true;
    function val(f) { var el = ed.querySelector('[data-f="' + f + '"]'); return el ? (el.type === 'checkbox' ? el.checked : el.value) : undefined; }
    function json(t, f) { if (!t.trim()) return undefined; try { return JSON.parse(t); } catch (e) { ok = false; cur.status = 'error'; cur.statusMsg = f + ' 的 JSON 格式有錯'; return undefined; } }
    if (k === 'text') {
      var w = val('who'); s.who = w === '__other' ? (val('whoName') || s.who || '') : w; if (!s.who) delete s.who;
      s.text = val('text');
      ['shake', 'headache', 'center'].forEach(function (f) { if (val(f)) s[f] = true; else if (val(f) !== undefined || f !== 'center') delete s[f]; });
      if (val('sfx')) s.sfx = val('sfx'); else delete s.sfx;
    } else if (k === 'choices') {
      if (val('title')) s.title = val('title'); else delete s.title;
      s.choices = s.choices.map(function (c, j) {
        function cv(f) { var el = ed.querySelector('[data-c="' + j + '"][data-cf="' + f + '"]'); return el ? el.value : ''; }
        var o = json(cv('_json'), '選項 ' + (j + 1)) || {};
        var n = { text: cv('text') };
        var gv = cv('goto'); if (gv && gv !== '__pick') n.goto = gv;
        var fv = cv('flag'); if (fv) { try { n.flag = JSON.parse(fv); } catch (e) {} }
        var fxv = cv('_fx'); if (fxv) { try { n.effects = JSON.parse(fxv); } catch (e) {} }
        var ci = json(cv('_if'), '條件'); if (ci !== undefined) n.if = ci;
        Object.keys(o).forEach(function (x) { if (!(x in n)) n[x] = o[x]; });
        return sameOrder(n, c);
      });
    } else if (k === 'bg') { s.bg = val('bg'); var bp = String(val('bgpos') || '').trim(); bp = bp.replace(/[，\s]+/g, ','); if (bp && /^\d+,\d+,\d+,\d+$/.test(bp) && s.bg) s.bg += ' ' + bp; var cgv = String(val('cg') || '').trim(); if (cgv) s.cg = cgv; else delete s.cg; }
    else if (k === 'media') {
      s.media = val('media') || '';
      if (val('next') === 'auto') s.next = 'auto'; else delete s.next;
      if (val('sound')) s.sound = true; else delete s.sound;
    }
    else if (k === 'lookup') {
      var lk2 = Object.assign({}, s.lookup || {});
      ['hint', 'owner', 'open', 'button', 'notYet'].forEach(function (f) { var v = val('lk_' + f); if (v === undefined) return; v = String(v).trim(); if (v) lk2[f] = v; else delete lk2[f]; });
      var ap = [].filter.call(ed.querySelectorAll('[data-lkapp]'), function (el) { return el.checked; }).map(function (el) { return el.getAttribute('data-lkapp'); });
      if (ed.querySelector('[data-lkapp]')) { if (ap.length) lk2.apps = ap; else delete lk2.apps; }
      var un = val('lk_until'); if (un !== undefined) { var uc = json(un, '條件'); if (uc !== undefined) lk2.until = uc; else delete lk2.until; }
      s.lookup = Object.keys(lk2).length ? lk2 : { hint: '' };
    }
    else if (k === 'puzzle') {
      if (val('_pz')) { try { s.puzzle = JSON.parse(val('_pz')); } catch (e) {} }
      if (val('noGiveUp')) s.noGiveUp = true; else delete s.noGiveUp;
      var fl = val('fail'); if (fl !== undefined && fl !== '__pick') { if (fl) s.fail = fl; else delete s.fail; }
      if (s.noGiveUp && s.puzzle && !s.puzzle.limit) delete s.fail;
    }
    else if (k === 'wait') { if (s.wait != null) s.wait = +val('wait') || 0; else s.hold = +val('hold') || 0;
      if ('figure' in s) { s.figure = String(val('figure') || '').trim() || null; if (val('figureGlow') && s.figure) s.figureGlow = true; else delete s.figureGlow; } }
    if (k === 'other' && otherKind(s) !== 'adv') {
      var ok3 = otherKind(s), iff3 = json(val('_if') || '', '條件');
      if (ok3 === 'goto' && val('goto') !== '__pick') s.goto = val('goto') || '';
      if (ok3 === 'music' && val('music') !== undefined) s.music = val('music') === '__null' ? null : val('music');
      if (ok3 === 'effects' && val('_fx') !== undefined) { if (val('_fx')) s.effects = JSON.parse(val('_fx')); else delete s.effects; }
      if (ok3 === 'ending' && val('ending')) s.ending = val('ending');
      if (iff3 !== undefined) s.if = iff3; else if (ok) delete s.if;
    } else if (k === 'other') {
      var all = json(val('_all'), '這一步');
      var iff0 = json(val('_if') || '', '條件');
      if (all && ok) { var old = Object.assign({}, s); delete all.if; if (iff0 !== undefined) all.if = iff0; Object.keys(s).forEach(function (x) { delete s[x]; }); Object.assign(s, sameOrder(all, old)); if (old._c) s._c = old._c; if (old._ct) s._ct = old._ct; }
    } else {
      var iff = json(val('_if') || '', '條件'); if (iff !== undefined) s.if = iff; else if (ok) delete s.if;
      var wi = val('wishIs'); if (wi !== undefined && ok) { if (wi) s.wishIs = wi; else delete s.wishIs; }
      var ex = val('_extra');
      if (ex !== undefined) {
        var eo = json(ex, '其他設定');
        if (ok) { var keep = KNOWN[k]; Object.keys(s).forEach(function (x) { if (keep.indexOf(x) < 0) delete s[x]; }); if (eo) Object.keys(eo).forEach(function (x) { if (keep.indexOf(x) < 0) s[x] = eo[x]; }); }
      }
    }
    var cm = val('_c');
    if (cm !== undefined && cm !== (s._c || []).concat(s._ct || []).join(' / ')) {
      var arr = cm.split(' / ').map(function (x) { return x.trim(); }).filter(Boolean);
      delete s._c; if (arr.length) s._ct = arr; else delete s._ct;   // 改過的註解寫在那句的後面
    }
    if (!ok) paintStatus();
    return ok;
  }
  function paintRow() {
    var row = wrap.querySelector('.sx-step.on .sx-line');
    if (row) row.innerHTML = lineHTML(cur.steps[cur.sel]);
  }
  // 點兩下台詞：直接在原地打字（Enter 或點別的地方 = 存）
  var tapT = null;
  function inlineEdit(i) {
    if (!readEditor()) return;
    cur.sel = i; cur.edOpen = false; refreshSteps();
    var row = wrap.querySelector('.sx-step[data-i="' + i + '"] .sx-line'); if (!row) return;
    var s = cur.steps[i], box = document.createElement('div');
    box.className = 'sx-inline';
    box.innerHTML = (s.who ? '<span class="sx-who">' + esc(s.who === 'me' ? '我' : whoName(s.who) || fill(s.who)) + '</span>' : '') + '<textarea rows="1"></textarea>';
    row.replaceWith(box);
    var t = box.querySelector('textarea'); t.value = s.text || '';
    var fit = function () { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
    var done = false, finish = function () {
      if (done) return; done = true;
      if (t.value !== (s.text || '')) { s.text = t.value; queueSave(); }
      refreshSteps();
    };
    t.addEventListener('input', fit);
    t.addEventListener('blur', finish);
    t.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); t.blur(); } if (e.key === 'Escape') { t.value = s.text || ''; t.blur(); } });
    fit(); t.focus(); t.setSelectionRange(t.value.length, t.value.length);
  }
  // 長按句子拖曳換順序（手機長按、電腦按住不放）
  (function () {
    if (!wrap || typeof wrap.addEventListener !== 'function' || typeof document.addEventListener !== 'function') return;
    var hold = null, drag = null, suppress = 0;
    function lineOf(t) { var l = t && t.closest && t.closest('#sx-steps .sx-line'); return l && cur.key && !play ? l : null; }
    function start(x, y, line) { var st = line.closest('.sx-step'); if (!st) return; hold = { x: x, y: y, i: +st.dataset.i, t: setTimeout(function () { begin(y); }, 450) }; }
    function begin(y) {
      if (!hold) return; var i = hold.i; hold = null;
      if (!readEditor()) return;
      if (tapT) { clearTimeout(tapT.timer); tapT = null; }
      if (cur.edOpen) { cur.edOpen = false; refreshSteps(); }
      var st = wrap.querySelector('#sx-steps > .sx-step[data-i="' + i + '"]'); if (!st) return;
      drag = { st: st, from: i, to: i, y0: y };
      st.classList.add('dragging'); document.body.classList.add('sx-dragging');
      if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
    }
    function moveTo(y) {
      var steps = [].slice.call(wrap.querySelectorAll('#sx-steps > .sx-step')), others = steps.filter(function (el) { return el !== drag.st; });
      drag.st.style.transform = 'translateY(' + (y - drag.y0) + 'px)';
      others.forEach(function (el) { el.classList.remove('drop-before', 'drop-after'); });
      var to = 0; others.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top + r.height / 2 < y) to++; });
      drag.to = to;
      if (to !== drag.from) { if (to < others.length) others[to].classList.add('drop-before'); else if (others.length) others[others.length - 1].classList.add('drop-after'); }
      var box = document.getElementById('sx-steps'), sc = box && box.scrollHeight > box.clientHeight + 4 ? box : null;
      var top = sc ? sc.getBoundingClientRect().top : 0, bot = sc ? sc.getBoundingClientRect().bottom : window.innerHeight;
      if (y < top + 60) { if (sc) sc.scrollTop -= 14; else window.scrollBy(0, -14); }
      if (y > bot - 60) { if (sc) sc.scrollTop += 14; else window.scrollBy(0, 14); }
    }
    function end() {
      if (hold) { clearTimeout(hold.t); hold = null; }
      if (!drag) return;
      var from = drag.from, to = drag.to;
      document.body.classList.remove('sx-dragging');
      drag = null; suppress = Date.now();
      if (to !== from) { var it = cur.steps.splice(from, 1)[0]; cur.steps.splice(to, 0, it); cur.sel = to; queueSave(); A.toast('換好順序了'); }
      refreshSteps();
    }
    wrap.addEventListener('touchstart', function (e) { var l = lineOf(e.target); if (l && e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, l); }, { passive: true });
    wrap.addEventListener('touchmove', function (e) {
      var t = e.touches[0];
      if (hold && (Math.abs(t.clientX - hold.x) > 8 || Math.abs(t.clientY - hold.y) > 8)) { clearTimeout(hold.t); hold = null; }
      if (drag) { e.preventDefault(); moveTo(t.clientY); }
    }, { passive: false });
    wrap.addEventListener('touchend', end); wrap.addEventListener('touchcancel', end);
    wrap.addEventListener('mousedown', function (e) { if (e.button !== 0) return; var l = lineOf(e.target); if (l) start(e.clientX, e.clientY, l); });
    document.addEventListener('mousemove', function (e) {
      if (hold && (Math.abs(e.clientX - hold.x) > 6 || Math.abs(e.clientY - hold.y) > 6)) { clearTimeout(hold.t); hold = null; }
      if (drag) { e.preventDefault(); moveTo(e.clientY); }
    });
    document.addEventListener('mouseup', end);
    wrap.addEventListener('click', function (e) { if (Date.now() - suppress < 450 && e.target.closest('#sx-steps')) { e.stopPropagation(); e.preventDefault(); } }, true);
    wrap.addEventListener('contextmenu', function (e) { if (lineOf(e.target)) e.preventDefault(); });
  })();
  function refreshSteps() { var box = document.getElementById('sx-steps'); if (box) box.innerHTML = stepsHTML(); paintPreview(); }
  function newStep(t) {
    var cast = (D().cast || [])[0];
    return t === 'text' ? { who: 'me', text: '' } : t === 'narr' ? (narrCenter() ? { text: '', center: true } : { text: '' }) : t === 'choices' ? { choices: [{ text: '選項一' }, { text: '選項二' }] }
      : t === 'bg' ? { bg: D().storyBg || '' } : t === 'media' ? { media: '' } : t === 'lookup' ? { lookup: { hint: '' } } : t === 'puzzle' ? { puzzle: { id: 'pz' + Date.now().toString(36).slice(-6), type: 'code', answer: '' } } : t === 'wait' ? { wait: 1000 } : t === 'goto' ? { goto: '' } : t === 'fx' ? { effects: {} } : t === 'music' ? { music: 'main' } : t === 'end' ? { end: true }
      : { label: 'p' + Date.now().toString(36).slice(-5) };
  }

  wrap.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sx]');
    if (!b) return;
    var a = b.dataset.sx;
    if (a === 'cond') { condClick(b); return; }
    if (a === 'reload') { ST[cur.game] = null; load(cur.game, true); return; }
    if (a === 'tab') { saveNow(); dcSave(); cur.tab = b.dataset.t; cur.key = null; cur.dc = null; cur.q = ''; render(); return; }
    if (a === 'dcnew') { dcNew(); return; }
    if (a === 'dcopen') { dcSave(); dcOpen(b.dataset.p, +b.dataset.i); return; }
    if (a === 'dcdel') {
      var dc0 = cur.dc;
      A.confirmPop('刪除這個每晚聊天（' + dcLabel(dc0.v) + '）？', '刪除', true).then(function (ok) {
        if (!ok) return; clearTimeout(dcTimer);
        writeList(cur.game, 'dayChats', dc0.path, { kind: 'remove', idx: dc0.idx }, '每晚聊天 ' + (dc0.v.date || '')).then(function (done) { if (done) { cur.dc = null; render(); } else A.toast(cur.statusMsg || '沒有刪除', 4000); });
      });
      return;
    }
    if (cur.tab === 'cal' && calClick(a, b)) return;
    if (a === 'schgo') { cur.tab = 'scenes'; openScene(b.dataset.k); return; }
    if (a === 'schdel') {
      var tr = b.closest('tr');
      A.confirmPop('刪除這一行排程？', '刪除', true).then(function (ok) { if (ok) writeList(cur.game, 'story', tr.dataset.p, { kind: 'remove', idx: +tr.dataset.i }, '排程').then(function () { render(); }); });
      return;
    }
    if (a === 'schnew') {
      A.ask('新的主線排程', [
        { key: 'date', label: '日期（月-日，例如 09-15）', value: '' },
        { key: 'phase', label: '時段', type: 'select', value: 'afterschool', options: [['morning', '早上'], ['afterschool', '放學'], ['night', '晚上']] },
        { key: 'scene', label: '劇情 id', value: '', list: Object.keys(ST[cur.game].scenes).map(function (k) { return { id: k }; }) }
      ], '新增').then(function (v) {
        if (!v) return;
        if (!/^\d{2}-\d{2}$/.test(v.date.trim())) { A.toast('日期請寫「09-15」這樣'); return; }
        var path = fileForDate(cur.game, 'story', v.date.trim()), arr = listOf(cur.game, 'story', path);
        var value = { date: v.date.trim(), phase: v.phase, scene: v.scene.trim() };
        writeList(cur.game, 'story', path, { kind: 'add', idx: insertIndex('story', arr, value.date), value: value }, '排程 ' + value.date).then(function (ok) { if (ok) render(); else A.toast(cur.statusMsg || '沒有新增', 4000); });
      });
      return;
    }
    if (a === 'livenew') {
      var arrL = listOf(cur.game, 'live', 'js/data.js');
      var value2 = { id: 'live_' + Date.now().toString(36), when: 'phone_unlocked', room: (((D().kakao || {}).friends || [])[0] || {}).id, text: '' };
      writeList(cur.game, 'live', 'js/data.js', { kind: 'add', idx: arrL.length, value: value2 }, '即時訊息').then(function (ok) {
        if (!ok) { A.toast(cur.statusMsg || '沒有新增', 4000); return; }
        render(); var sb = wrap.querySelector('.sch-body'); if (sb) sb.scrollTop = sb.scrollHeight;
      });
      return;
    }
    if (a === 'livedel') {
      var card = b.closest('.lv');
      A.confirmPop('刪除這則即時訊息？', '刪除', true).then(function (ok) { if (ok) writeList(cur.game, 'live', 'js/data.js', { kind: 'remove', idx: +card.dataset.i }, '即時訊息').then(function () { render(); }); });
      return;
    }
    if (cur.tab === 'dayChats' && cur.dc) { dcClick(a, b); return; }
    if (a === 'toggle') { cur.open[b.dataset.p] = !cur.open[b.dataset.p]; render(); return; }
    if (a === 'cat') { cur.cats = cur.cats || {}; var cc = b.dataset.c, curC = cur.key ? sceneMeta(cur.key).cat : null; cur.cats[cc] = !(cur.cats[cc] || cc === curC); if (cc === curC && !cur.cats[cc]) cur.key = cur.key; var side = wrap.querySelector('.sx-side'); side.outerHTML = sideHTML(); return; }
    if (a === 'scenemenu') {
      var key0 = cur.key;
            A.menu(sceneMeta(key0).title, [{ label: '從第一句開始試播', value: 'play' }].concat(schedOf(cur.game, key0).length ? [{ label: '改日期', value: 'move', hint: '現在是 ' + schedOf(cur.game, key0).map(function (x) { return (+x.e.date.slice(0, 2)) + '/' + (+x.e.date.slice(3)); }).join('、') }] : []).concat([{ label: '刪除這段劇情', value: 'del', danger: true }])).then(function (v) {
        if (v === 'del') delScene();
        if (v === 'move') { var sc = schedOf(cur.game, key0); (sc.length > 1 ? A.menu('要改哪一天的？', sc.map(function (x, n) { return { label: (+x.e.date.slice(0, 2)) + '/' + (+x.e.date.slice(3)), value: String(n) }; })) : Promise.resolve('0')).then(function (n) { if (n == null) return; var x = sc[+n]; moveSchedule(cur.game, x.p, x.i).then(function (ok) { if (ok) render(); }); }); }
        if (v === 'note') sceneNoteEdit(key0);
        if (v === 'play') { cur.sel = 0; playStart(); }
      });
      return;
    }
    if (a === 'sf') { cur.sf = b.dataset.f; var sd = wrap.querySelector('.sx-side'); if (sd) sd.outerHTML = sideHTML(); return; }
    if (a === 'selmode') { cur.sxSel = !cur.sxSel; var sd2 = wrap.querySelector('.sx-side'); if (sd2) sd2.outerHTML = sideHTML(); return; }
    if (a === 'done') {
      var NN = window.SORT_NOTES; if (!NN || !NN.setSceneDone) return;
      var on = !NN.sceneDone(cur.game, b.dataset.k); NN.setSceneDone(cur.game, b.dataset.k, on);
      var sl = wrap.querySelector('.sx-list'), y = sl ? sl.scrollTop : 0; render(); sl = wrap.querySelector('.sx-list'); if (sl) sl.scrollTop = y;
      A.toast(on ? '勾好了，排到這一類最下面' : '取消勾選'); return;
    }
    if (a === 'open') { saveNow(); openScene(b.dataset.k); return; }
    if (a === 'endset') { endingsEdit(cur.game); return; }
    if (a === 'note') { sceneNoteEdit(cur.key); return; }
    if (a === 'scnav') { if (!readEditor()) return; var nb = sceneNeighbors(cur.key), to = +b.dataset.d < 0 ? nb.prev : nb.next; if (!to) return; saveNow(); openScene(to.k); var mn = document.getElementById('sx-main'); if (mn) mn.scrollTop = 0; window.scrollTo(0, 0); return; }
    if (a === 'close') { saveNow(); dcSave(); cur.key = null; cur.dc = null; render(); return; }
    if (a === 'new') { newScene(); return; }
    if (a === 'delscene') { delScene(); return; }
    if (!cur.key) return;
    if (a === 'play') {
      if (play) { playStop(); return; }
      if (!sceneConds().length) { playStart(); return; }
      var as0 = A.LS.get('assume_' + cur.game, null);
      A.menu('這段劇情有條件', [{ label: '全部照順序播', value: 'all' }, { label: '假設數值再播…', value: 'set' }]
        .concat(as0 ? [{ label: '用剛剛的假設再播', value: 'last', hint: assumeText(as0) }] : [])).then(function (v) {
        if (v === 'all') playStart();
        if (v === 'last') playStart(as0);
        if (v === 'set') assumeForm(as0 || {}).then(function (as) { if (as) { A.LS.set('assume_' + cur.game, as); playStart(as); } });
      });
      return;
    }
    if (play && a === 'next') { if (play.next) play.next(); return; }
    if (play && a === 'prev') { var pi = cur.sel - 1; while (pi > 0 && play.as && cur.steps[pi].if && !condOk(cur.steps[pi].if, play.as)) pi--; playStep(Math.max(0, pi)); return; }
    if (play) playStop();   // 試播中按了別的：先停下來
    if (a === 'prev') { if (readEditor()) move(-1); return; }
    if (a === 'next') { if (readEditor()) move(1); return; }
    if (a === 'sel') {
      var i = +b.dataset.i, tnow = Date.now();
      if (tapT && tapT.i === i && tnow - tapT.t < 350 && stepKind(cur.steps[i]) === 'text') { clearTimeout(tapT.timer); tapT = null; inlineEdit(i); return; }
      if (tapT) clearTimeout(tapT.timer);
      tapT = { i: i, t: tnow, timer: setTimeout(function () {
        tapT = null;
        if (i === cur.sel) { if (!cur.edOpen) { cur.edOpen = true; refreshSteps(); focusText(); } return; }
        if (!readEditor()) return; cur.sel = i; cur.edOpen = true; refreshSteps();
      }, stepKind(cur.steps[i]) === 'text' ? 300 : 0) };
      return;
    }
    if (a === 'edmore') {
      var n0 = cur.sel;
      A.menu('第 ' + (n0 + 1) + ' 句（也可以長按句子拖曳換順序）', [n0 > 0 ? { label: '往上移', value: 'up' } : null, n0 < cur.steps.length - 1 ? { label: '往下移', value: 'down' } : null, { label: '複製一句', value: 'dup' }, { label: '刪除這一句', value: 'del', danger: true }].filter(Boolean)).then(function (v) {
        if (!v) return;
        var ed = wrap.querySelector('.sx-ed'), fb = document.createElement('button'); fb.dataset.sx = v; fb.hidden = true;
        (ed || wrap).appendChild(fb); fb.click(); fb.remove();
      });
      return;
    }
    if (a === 'sfxpick') {
      var hs = wrap.querySelector('.sx-ed [data-f=sfx]'); if (!hs) return;
      hs.value = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      var snd = ((D().game || {}).sounds || {})[b.dataset.v];
      if (typeof snd === 'string') { try { var au = new Audio(A.pagesOf(cur.game) + snd); au.volume = 0.6; au.play().catch(function () {}); } catch (e2) {} }
      if (readEditor()) { queueSave(); paintRow(); }
      return;
    }
    if (a === 'edclose') { if (!readEditor()) return; cur.edOpen = false; refreshSteps(); return; }
    if (a === 'who') {
      var hw = wrap.querySelector('.sx-ed [data-f=who]'); if (!hw) return;
      hw.value = b.dataset.v; if (!readEditor()) return;
      if (b.dataset.v === '__other' && !cur.steps[cur.sel].who) cur.steps[cur.sel].who = '？？？';
      refreshSteps(); queueSave(); return;
    }
    if (a === 'calledit') {
      if (!readEditor()) return;
      callEdit(cur.steps[cur.sel].call).then(function (c) { if (!c) return; cur.steps[cur.sel].call = c; refreshSteps(); queueSave(); });
      return;
    }
    if (a === 'fx') {
      if (!readEditor()) return;
      var st0 = cur.steps[cur.sel], j0 = b.dataset.j, cur0 = j0 != null ? st0.choices[+j0].effects : st0.effects;
      fxEdit(cur0).then(function (e) {
        if (e === null) return;
        var tgt = j0 != null ? cur.steps[cur.sel].choices[+j0] : cur.steps[cur.sel];
        if (e === undefined) delete tgt.effects; else tgt.effects = e;
        refreshSteps(); queueSave();
      });
      return;
    }
    if (a === 'music') { var hm = wrap.querySelector('.sx-ed [data-f=music]'); if (!hm) return; hm.value = b.dataset.v; if (!readEditor()) return; refreshSteps(); queueSave(); return; }
    if (a === 'lkev') {
      if (!readEditor()) return;
      var stL = cur.steps[cur.sel], lkx = stL.lookup = stL.lookup || {};
      lkEvEdit(lkx).then(function (evs) { if (!evs) return; if (evs.length) lkx.events = evs; else delete lkx.events; refreshSteps(); queueSave(); });
      return;
    }
    if (a === 'pzedit') {
      if (!readEditor()) return;
      var stp = cur.steps[cur.sel];
      puzzleEdit(pzOk(stp.puzzle || {}) ? stp.puzzle : null, '劇情裡的謎題').then(function (pz) {
        if (pz === null) return;
        if (pz === undefined) { A.toast('要拿掉謎題，刪掉這一句就好'); return; }
        stp.puzzle = pz; if (!pz.limit) delete stp.fail;
        refreshSteps(); queueSave();
      });
      return;
    }
    if (a === 'mediaup') {
      var hmd = wrap.querySelector('.sx-ed [data-f=media]'); if (!hmd) return;
      A.pickMedia(cur.game, 'cg', { video: true, multiple: false }).then(function (ms) { if (!ms || !ms[0]) return; hmd.value = ms[0].path; if (!readEditor()) return; refreshSteps(); queueSave(); });
      return;
    }
    if (a === 'bgpick' || a === 'bgup') {
      var hb = wrap.querySelector('.sx-ed [data-f=bg]'); if (!hb) return;
      var setBg = function (v) { hb.value = v; if (!readEditor()) return; refreshSteps(); queueSave(); };
      if (a === 'bgpick') setBg(b.dataset.v);
      else A.pickImages(cur.game, 'bg', false).then(function (ps) { if (ps.length) setBg(ps[0]); });
      return;
    }
    if (a === 'addmenu') {
      var at2 = +b.dataset.at;
      if (!readEditor()) return;
      A.menu(at2 >= cur.steps.length ? '在最後加' : '在第 ' + at2 + ' 句下面加', ADD_KINDS.map(function (x) { return { label: x[1], value: x[0] }; })).then(function (t) {
        if (!t) return;
        cur.steps.splice(at2, 0, newStep(t)); cur.sel = at2; cur.edOpen = true; refreshSteps(); queueSave(); focusText();
        if (t === 'goto') pickLineAsTarget().then(function (label) { if (label) { cur.steps[cur.sel].goto = label; queueSave(); } refreshSteps(); });
        if (t === 'fx') fxEdit({}).then(function (e) { if (e) { cur.steps[cur.sel].effects = e; queueSave(); refreshSteps(); } });
      });
      return;
    }
    if (!readEditor()) return;
    var s = cur.steps[cur.sel];
    if (a === 'add') { var at = +b.dataset.at; cur.steps.splice(at, 0, newStep(b.dataset.t)); cur.sel = at; cur.edOpen = true; refreshSteps(); queueSave(); focusText(); return; }
    if (stepOp(a, b, s, '一段劇情至少要有一句')) { refreshSteps(); queueSave(); }
  });
  // 上移/下移/複製/刪除/加選項/刪選項：劇情編輯器和聊天編輯器共用。有動到回傳 true
  function stepOp(a, b, s, delMsg) {
    if (a === 'up' && cur.sel > 0) { cur.steps.splice(cur.sel - 1, 0, cur.steps.splice(cur.sel, 1)[0]); cur.sel--; }
    else if (a === 'down' && cur.sel < cur.steps.length - 1) { cur.steps.splice(cur.sel + 1, 0, cur.steps.splice(cur.sel, 1)[0]); cur.sel++; }
    else if (a === 'dup') { var cp = A.clone(s); delete cp._c; delete cp._ct; cur.steps.splice(cur.sel + 1, 0, cp); cur.sel++; }
    else if (a === 'del') { if (cur.steps.length === 1) { A.toast(delMsg); return false; } cur.steps.splice(cur.sel, 1); cur.sel = Math.min(cur.sel, cur.steps.length - 1); }
    else if (a === 'addchoice') s.choices.push({ text: '新的選項' });
    else if (a === 'delchoice') { if (s.choices.length < 2) { A.toast('至少要有一個選項'); return false; } s.choices.splice(+b.dataset.j, 1); }
    else return false;
    return true;
  }
  function dcClick(a, b) {
    if (a === 'prev' || a === 'next') { if (dcReadEditor()) { cur.sel = Math.max(0, Math.min(cur.steps.length - 1, cur.sel + (a === 'next' ? 1 : -1))); dcRefresh(); } return; }
    if (a === 'sel') { var i = +b.dataset.i; if (i === cur.sel) return; if (!dcReadEditor()) return; cur.sel = i; dcRefresh(); return; }
    if (a === 'pick') { cur.pick[cur.sel] = +b.dataset.j; dcPaint(); return; }
    if (!dcReadEditor()) return;
    var s = cur.steps[cur.sel];
    if (a === 'dcadd') {
      var t = b.dataset.t, at = +b.dataset.at, ms = membersOf(cur.dc.v.room);
      var ns = t === 'msg' ? (ms ? { from: (ms[0] || {}).id, text: '' } : { text: '' }) : t === 'choices' ? { choices: [{ text: '選項一' }, { text: '選項二' }] } : t === 'wait' ? { wait: 1000 } : { flag: '旗標' };
      cur.steps.splice(at, 0, ns); cur.sel = at; dcRefresh(); dcQueue(); focusText(); return;
    }
    if (stepOp(a, b, s, '至少要有一句')) { dcRefresh(); dcQueue(); }
  }
  function dcRefresh() { var box = document.getElementById('sx-steps'); if (box) { box.innerHTML = dcHead() + dcStepsHTML(); var on = box.querySelector('.sx-step.on'); if (on) on.scrollIntoView({ block: 'nearest' }); } dcPaint(); }
  function focusText() { setTimeout(function () { var t = wrap.querySelector('.sx-ed textarea[data-f=text], .sx-ed input'); if (t) t.focus(); }, 30); }
  wrap.addEventListener('input', function (e) {
    // 「記住玩家選了這個」：勾了就自動取一個名字（使用者看不到）
    if (e.target.matches && e.target.matches('[data-cf=remember]')) {
      var hf = e.target.parentNode.parentNode.querySelector('[data-c="' + e.target.dataset.c + '"][data-cf=flag]');
      if (hf) hf.value = e.target.checked ? (hf.value || JSON.stringify('pick_' + (cur.key || 'x') + '_' + Date.now().toString(36).slice(-4))) : '';
    }
    if (e.target.id === 'sx-q' && cur.tab === 'live') { cur.q = e.target.value; var pos0 = e.target.selectionStart; render(); var q0 = document.getElementById('sx-q'); q0.focus(); q0.setSelectionRange(pos0, pos0); return; }
    if (e.target.id === 'sx-q') { cur.q = e.target.value; var side = wrap.querySelector('.sx-side'); var pos = e.target.selectionStart; side.outerHTML = cur.tab === 'dayChats' ? dcSideHTML() : sideHTML(); var q2 = document.getElementById('sx-q'); q2.focus(); q2.setSelectionRange(pos, pos); return; }
    if (cur.tab === 'dayChats' && cur.dc && (e.target.closest('.sx-ed') || e.target.closest('.sx-dchead'))) {
      if (dcReadEditor()) {
        var r2 = wrap.querySelector('.sx-step.on .sx-tx');
        if (r2 && e.target.closest('.sx-ed')) { var s2 = cur.steps[cur.sel]; if (dcKind(s2) === 'msg') r2.innerHTML = '<b>' + esc(dcWho(s2.from)) + '</b><span>' + esc(s2.text || '').replace(/\n/g, '<br>') + '</span>'; }
        dcPaint(); dcQueue();
      }
      return;
    }
    if (!cur.key || !e.target.closest('.sx-ed')) return;
    if (readEditor()) {
      // 只更新那一列的摘要和預覽（不重畫編輯區，打字不會被打斷）
      paintRow(); paintPreview(); queueSave();
    }
  });
  wrap.addEventListener('change', function (e) {
    // 跳到：「另外選一句…」
    if (e.target.matches && e.target.matches('select[data-f=fail]') && e.target.value === '__pick') {
      if (!readEditor()) return;
      pickLineAsTarget().then(function (label) { if (label) { cur.steps[cur.sel].fail = label; queueSave(); } refreshSteps(); });
      return;
    }
    if (e.target.matches && e.target.matches('select[data-cf=goto], select[data-f=goto]') && e.target.value === '__pick') {
      var jj = e.target.dataset.c, isStep = e.target.matches('[data-f=goto]');
      if (!readEditor()) return;
      pickLineAsTarget().then(function (label) {
        if (label) { if (isStep) cur.steps[cur.sel].goto = label; else cur.steps[cur.sel].choices[+jj].goto = label; queueSave(); }
        refreshSteps();
      });
      return;
    }
    var tr = e.target.closest('.sch-t tr[data-p]'); if (tr) { schSaveRow(tr); return; }
    var card = e.target.closest('.lv'); if (card) { liveSaveCard(card); return; }
    if (cur.tab === 'dayChats' && cur.dc && (e.target.matches('[data-f=from]') || e.target.matches('[data-dh]'))) { if (dcReadEditor()) { dcRefresh(); dcQueue(); } return; }
    if (!cur.key || !e.target.closest('.sx-ed')) return;
    if (e.target.matches('[data-f=who]')) { if (readEditor()) { refreshSteps(); queueSave(); } }
  });

  // 新增劇情：先選種類 → 代碼、放哪個檔案自動決定（遊戲照代碼的名字觸發，例如 birthday_m1、act_club_3）；主線順便排進那天
  var MONTH_LETTER = { 9: 'd', 10: 'o', 11: 'n', 12: 'd', 1: 'j', 2: 'f', 3: 'm', 4: 'a', 5: 'y', 6: 'u', 7: 's', 8: 'g' };
  function fileForPrefix(re) {
    var st = ST[G0()], cnt = {};
    Object.keys(st.scenes).forEach(function (k) { if (re.test(k)) cnt[st.scenes[k]] = (cnt[st.scenes[k]] || 0) + 1; });
    var best = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
    if (best) return best;
    var withScenes = st.order.filter(function (p) { return scenesBlock(st.files[p].text); });
    return withScenes[withScenes.length - 1];
  }
  function sceneFileForDate(md) {
    var st = ST[cur.game], iso = isoOfMd(cur.game, md), p = A.GAMES[cur.game].story.dir + iso.slice(0, 7) + '.js';
    return st.files[p] && scenesBlock(st.files[p].text) ? p : fileForPrefix(/^[a-z]\d{4}/);
  }
  function castOpts() { return (D().cast || []).map(function (c) { return [c.id, c.short || c.name]; }); }
  function actOpts() { return (((D().plan || {}).activities) || []).map(function (a) { return [a.id, actLabel(a.id)]; }); }
  function newScene() {
    var st = ST[cur.game], cast = castOpts(), acts = actOpts();
    A.menu('新增哪一種劇情？', [
      { label: '主線劇情（某一天）', value: 'main' },
      acts.length ? { label: '日程劇情（第幾次去）', value: 'act' } : null,
      acts.length ? { label: '日程劇情（隨機）', value: 'rand' } : null,
      acts.length ? { label: '日程劇情（條件成立時）', value: 'special' } : null,
      cast.length ? { label: '生日', value: 'birthday' } : null,
      cast.length ? { label: '愛情線', value: 'love' } : null,
      cast.length > 1 ? { label: 'CP 線（兩位成員）', value: 'cp' } : null,
      cast.length ? { label: '覺醒線索之後', value: 'awake' } : null,
      { label: '其他（自己取名字）', value: 'other' }
    ].filter(Boolean)).then(function (kind) {
      if (!kind) return;
      var who = { key: 'm', label: '哪位成員', type: 'select', value: (cast[0] || [])[0], options: cast };
      var nth = function (label) { return { key: 'n', label: label, type: 'number', value: 1 }; };
      var fields = {
        main: [{ key: 'd', label: '哪一天', type: 'date', value: (A.LS.get('preview_' + cur.game, null) || {}).date || String((D().game || {}).startDate || '') }],
        act: [{ key: 'a', label: '哪個日程', type: 'select', value: (acts[0] || [])[0], options: acts }, nth('第幾次去')],
        rand: [{ key: 'a', label: '哪個日程', type: 'select', value: (acts[0] || [])[0], options: acts }].concat(cast.map(function (c) { return { key: 'c_' + c[0], label: c[1], type: 'check', value: false }; })),
        birthday: [{ key: 'm', label: '誰的生日', type: 'select', value: (cast[0] || [])[0], options: cast.concat([['me', '玩家']]) }],
        love: [who, nth('第幾段')],
        cp: [{ key: 'm', label: '成員 1', type: 'select', value: (cast[0] || [])[0], options: cast }, { key: 'm2', label: '成員 2', type: 'select', value: (cast[1] || [])[0], options: cast }, nth('第幾段')],
        awake: [who, nth('第幾個線索')],
        special: [{ key: 'a', label: '哪個日程', type: 'select', value: (acts[0] || [])[0], options: acts }, { key: 'name', label: '這段劇情叫什麼（自己看得懂就好）', value: '', placeholder: '例：練舞室只剩兩個人' }],
        other: [{ key: 'name', label: '這段劇情叫什麼（自己看得懂就好）', value: '', placeholder: '例：雨天在便利商店' },
          { key: 'p', label: '放在哪一類', type: 'select', value: fileForPrefix(/^$/), options: st.order.filter(function (p) { return scenesBlock(st.files[p].text); }).map(function (p) { return [p, fileLabel(p)]; }) }]
      }[kind];
      A.ask('新的劇情', fields, '新增').then(function (v) {
        if (!v) return;
        var k, path, sched = null, title = null, n = Math.max(1, +v.n || 1);
        if (kind === 'main') {
          if (!v.d) { A.toast('請選日期'); return; }
          var md = v.d.slice(5), base = MONTH_LETTER[+md.slice(0, 2)] + md.replace('-', '');
          k = base; for (var c = 0; st.scenes[k]; c++) k = base + 'abcdefghij'.charAt(c);
          path = sceneFileForDate(md); sched = { date: md, scene: k };
        } else if (kind === 'act') { k = 'act_' + v.a + '_' + n; path = fileForPrefix(/^act_/); }
        else if (kind === 'rand') {
          var ds = cast.filter(function (c) { return v['c_' + c[0]]; }).map(function (c) { return noOf(c[0]); });
          if (!ds.length) { A.toast('至少選一位成員'); return; }
          k = 'rand_' + v.a + '_' + ds.sort().join(''); path = fileForPrefix(/^rand_/);
        } else if (kind === 'birthday') { k = 'birthday_' + v.m; path = fileForPrefix(/^birthday_/); }
        else if (kind === 'love') { k = 'love_' + v.m + '_' + n; path = fileForPrefix(/^love_/); }
        else if (kind === 'cp') {
          if (v.m === v.m2) { A.toast('要選兩位不同的成員'); return; }
          var pr = [v.m, v.m2].sort(); k = 'cp_' + pr[0] + '_' + pr[1] + '_' + n; path = fileForPrefix(/^cp_/);
        } else if (kind === 'awake') { k = 'awake_' + v.m + '_' + n; path = fileForPrefix(/^awake_/); }
        else if (kind === 'special') {
          var nm1 = String(v.name || '').trim(); if (!nm1) { A.toast('幫這段劇情取個名字'); return; }
          k = 'x_' + Date.now().toString(36); path = fileForPrefix(/^act_/); title = actLabel(v.a) + '・' + nm1;
          var spAct = v.a;
        }
        else {
          var nm0 = String(v.name || '').trim(); if (!nm0) { A.toast('幫這段劇情取個名字'); return; }
          k = 'x_' + Date.now().toString(36); path = v.p; title = nm0;
        }
        if (st.scenes[k]) { A.toast('已經有這段劇情了，直接打開'); openScene(k); render(); return; }
        writeScene(cur.game, path, k, [{ text: '' }], 'add', title).then(function (ok) {
          if (!ok) { A.toast(cur.statusMsg || '沒有新增', 4000); return; }
          var after = function () { openScene(k); cur.edOpen = true; render(); focusText(); A.toast('已新增「' + sceneMeta(k).title + '」' + (sched ? '，也排進月曆了' : '')); };
          if (kind === 'special') {
            var game0 = cur.game;
            Promise.resolve(condEdit(undefined, '什麼時候播（去' + actLabel(spAct) + '那天，這些都成立）')).then(function (nc) {
              var sp = { activity: spAct, scene: k }; if (nc) sp['if'] = nc;
              var cur0 = ((D().plan || {}).specials) || [];
              setData(game0, [cur0.length ? { path: ['plan', 'specials'], push: sp } : { path: ['plan', 'specials'], value: [sp], pretty: true }], '日程特別劇情').then(after);
            });
            return;
          }
          if (!sched) { after(); return; }
          var sp = fileForDate(cur.game, 'story', sched.date), arr = listOf(cur.game, 'story', sp);
          writeList(cur.game, 'story', sp, { kind: 'add', idx: insertIndex('story', arr, sched.date), value: sched }, '排程 ' + sched.date).then(after);
        });
      });
    });
  }
  function delScene() {
    var key = cur.key, path = ST[cur.game].scenes[key], refs = usedBy(key);
    A.confirmPop('刪除劇情' + qScene(cur.game, key) + '？' + (refs.length ? '\n注意：它還用在' + refs.join('、') + '（那些地方也要改）' : ''), '刪除', true).then(function (ok) {
      if (!ok) return;
      clearTimeout(saveTimer);
      writeScene(cur.game, path, key, [], 'remove').then(function (done) {
        if (!done) { A.toast(cur.statusMsg || '沒有刪除', 4000); return; }
        cur.key = null; render(); A.toast('已刪除（按「送出」後遊戲裡才會拿掉）');
      });
    });
  }

  /* =========================================================
   * 每晚聊天（dayChats）、主線排程（story）、即時訊息（kakao.live）
   *   都是「檔案裡的一個陣列」：只重寫改到的那一筆（那一筆前後的註解不動），改完一樣重新讀檔確認
   * ========================================================= */
  var LISTS = {
    dayChats: { label: '每晚聊天', path: ['dayChats'], story: true },
    story: { label: '主線排程', path: ['story'], story: true },
    live: { label: '即時訊息', path: ['kakao', 'live'], data: true }
  };
  // 物件 { … } 裡第一層的 key：值開始的位置
  function keyIn(s, open, key) {
    var close = scan(s, open), re = new RegExp('(^|[\\s,{])(["\']?)' + reEsc(key) + '\\2\\s*:\\s*', 'g'), m;
    re.lastIndex = open + 1;
    while ((m = re.exec(s)) && m.index < close) {
      var keyAt = m.index + m[1].length;
      if (depthAt(s, open, keyAt) === 1) return m.index + m[0].length;
    }
    return -1;
  }
  function rootOpen(game, path, s) {
    var G = A.GAMES[game];
    var m = path === 'js/data.js' ? /window\.SITE_DATA\s*=\s*\{/.exec(s) : new RegExp(reEsc(G.story.addFn) + '\\s*\\(\\s*\\{').exec(s);
    return m ? m.index + m[0].length - 1 : -1;
  }
  function listArray(game, path, s, keyPath) {
    var at = rootOpen(game, path, s);
    for (var i = 0; i < keyPath.length && at >= 0; i++) {
      var v = keyIn(s, at, keyPath[i]);
      if (v < 0) return null;
      at = v;
      if (s[at] !== (i === keyPath.length - 1 ? '[' : '{')) return null;
    }
    return at < 0 ? null : { open: at, close: scan(s, at) };
  }
  // 陣列裡每一筆的位置 { start, end }（end = 那一筆最後一個字的下一個位置）
  function elementRanges(s, open) {
    var out = [], cur2 = null;
    scan(s, open, function (kind, a, b) {
      if (kind === 'comment') return;
      if (kind === 'comma') { if (cur2) { out.push(cur2); cur2 = null; } return; }
      if (!cur2) cur2 = { start: a, end: b };
      else cur2.end = Math.max(cur2.end, b);
    });
    if (cur2) out.push(cur2);
    // 'open' 只標到開頭：結尾要掃到對應的括號
    out.forEach(function (r) { if (s[r.start] === '{' || s[r.start] === '[') r.end = Math.max(r.end, scan(s, r.start) + 1); });
    return out;
  }
  function lineIndent(s, pos) { var ls = s.lastIndexOf('\n', pos - 1) + 1; return s.slice(ls, pos).replace(/\S.*$/, ''); }
  // 一筆寫成文字：每晚聊天 = 前面的設定一行，steps 一句一行；其他 = 一行
  function elemText(list, v, ind) {
    if (list === 'dayChats' && Array.isArray(v.steps)) {
      var head = Object.keys(v).filter(function (k) { return k !== 'steps' && v[k] !== undefined && k.charAt(0) !== '_'; })
        .map(function (k) { return keyOf(k) + ': ' + lit(v[k]); });
      return '{ ' + head.concat(['steps: ' + stepsText(v.steps, ind)]).join(', ') + ' }';
    }
    return pretty(v, ind);
  }
  // op：{ kind: 'edit' | 'add' | 'remove', idx, value }
  function listEditText(game, list, path, s, op) {
    var a = listArray(game, path, s, LISTS[list].path);
    if (!a) throw new Error(path + ' 裡找不到 ' + LISTS[list].path.join('.'));
    var rs = elementRanges(s, a.open);
    var ind = rs.length ? lineIndent(s, rs[0].start) : lineIndent(s, a.open) + '  ';
    if (op.kind === 'edit') { var r = rs[op.idx]; return s.slice(0, r.start) + elemText(list, op.value, ind) + s.slice(r.end); }
    if (op.kind === 'remove') {
      var rr = rs[op.idx], ls0 = s.lastIndexOf('\n', rr.start - 1) + 1;
      if (op.idx < rs.length - 1) {
        // 這一筆＋後面的逗號＋同一行的註解＋換行（上面的註解留著）
        var m = /^\s*,[ \t]*(\/\/[^\n]*)?\n?/.exec(s.slice(rr.end));
        return s.slice(0, ls0) + s.slice(rr.end + (m ? m[0].length : 0));
      }
      if (rs.length > 1) {
        // 最後一筆：拿掉上一筆後面的逗號
        var pe = rs[op.idx - 1].end, ci = s.indexOf(',', pe);
        var t1 = s.slice(0, ci) + s.slice(ci + 1, ls0 - 1 >= ci ? ls0 - 1 : ci + 1);
        return t1 + s.slice(rr.end).replace(/^[ \t]*,?[ \t]*(\/\/[^\n]*)?/, '');
      }
      return s.slice(0, ls0) + s.slice(rr.end).replace(/^\s*,?[ \t]*(\/\/[^\n]*)?\n?/, '');
    }
    // add：插在 idx 前面（idx = 長度 → 最後）
    var txt = elemText(list, op.value, ind);
    if (!rs.length) return s.slice(0, a.open + 1) + '\n' + ind + txt + '\n' + lineIndent(s, a.close) + s.slice(a.close);
    if (op.idx >= rs.length) { var e = rs[rs.length - 1].end; return s.slice(0, e) + ',\n' + ind + txt + s.slice(e); }
    var st0 = rs[op.idx].start, lsx = s.lastIndexOf('\n', st0 - 1) + 1;
    return s.slice(0, lsx) + ind + txt + ',\n' + s.slice(lsx);
  }
  // 讀出這個檔案裡的那個陣列（解析好的）
  function listOf(game, list, path) {
    var f = ST[game].files[path] || ST[game].data;
    if (!f) return [];
    if (LISTS[list].data) return ((f.site || {}).kakao || {})[LISTS[list].path[1]] || [];
    return (f.parts && f.parts[list]) || [];
  }
  // 改一筆 → 重新讀檔確認 → 存成草稿
  function writeList(game, list, path, op, label) {
    var st = ST[game], isData = !!LISTS[list].data, file = isData ? st.data : st.files[path], newText;
    cur.status = 'checking'; paintStatus();
    try { newText = listEditText(game, list, path, file.text, op); }
    catch (e) { cur.status = 'error'; cur.statusMsg = e.message; paintStatus(); return Promise.resolve(false); }
    var before = A.clone(listOf(game, list, path)), expect = before.slice();
    if (op.kind === 'edit') expect[op.idx] = op.value; else if (op.kind === 'remove') expect.splice(op.idx, 1); else expect.splice(op.idx, 0, op.value);
    return parseAll(game, st.dataText, [{ path: path, text: newText, isData: isData }]).then(function (out) {
      var r = out && out[path];
      if (!r || r.error) throw new Error('改完的檔案讀不起來：' + (r ? r.error : '逾時'));
      if (isData) {
        var got = r.site, want = A.clone(file.site);
        want.kakao[LISTS[list].path[1]] = expect;
        if (!same(got, want)) throw new Error('檢查沒過：改完的 data.js 和預期的不一樣，沒有存');
        fileUndo(game, path, file, ({ add: '新增', remove: '刪除' }[op.kind] || '修改') + label, op.kind === 'edit' ? 'list:' + path + ':' + label : null);
        file.text = newText; file.site = got;
      } else {
        var after = merged(r.parts), wantP = A.clone(file.parts); wantP[list] = expect;
        if (!same(after, wantP)) throw new Error('檢查沒過：改完的檔案和預期的不一樣，沒有存');
        fileUndo(game, path, file, ({ add: '新增', remove: '刪除' }[op.kind] || '修改') + label, op.kind === 'edit' ? 'list:' + path + ':' + label : null);
        file.text = newText; file.parts = after;
      }
      var d = draft(game);
      if (newText === file.orig) delete d.files[path];
      else {
        var f0 = d.files[path] || { keys: [], kinds: {} };
        if (f0.keys.indexOf(label) < 0) f0.keys.push(label);
        f0.kinds = f0.kinds || {}; f0.kinds[label] = op.kind;
        d.files[path] = { text: newText, base: hashOf(file.orig), keys: f0.keys, kinds: f0.kinds };
      }
      saveDraft(game, d);
      cur.status = 'saved'; paintStatus(); A.refreshTop();
      return true;
    }).catch(function (e) { cur.status = 'error'; cur.statusMsg = e.message; paintStatus(); return false; });
  }
  // 日期 "09-15" → 那個月的劇情檔（沒有的話用最後一個有這個陣列的檔案）
  function fileForDate(game, list, md) {
    var st = ST[game], G = A.GAMES[game], s0 = String((D().game || {}).startDate || '2025-09-01'), sy = +s0.slice(0, 4), sm = +s0.slice(5, 7);
    var m = /^(\d{1,2})-(\d{1,2})$/.exec(md || '');
    if (m) {
      var y = +m[1] >= sm ? sy : sy + 1, p = G.story.dir + y + '-' + A.pad(+m[1]) + '.js';
      if (st.files[p] && listArray(game, p, st.files[p].text, LISTS[list].path)) return p;
    }
    var withList = st.order.filter(function (p) { return listArray(game, p, st.files[p].text, LISTS[list].path); });
    return withList[withList.length - 1];
  }
  function mdKey(md) { var m = /^(\d{1,2})-(\d{1,2})$/.exec(md || ''); if (!m) return 9999; var mm = +m[1]; return (mm >= 9 ? mm - 9 : mm + 3) * 40 + (+m[2]); }
  // 照日期插在對的位置
  function insertIndex(list, arr, md) {
    var k = mdKey(md), i = 0;
    while (i < arr.length && mdKey(arr[i].date) <= k) i++;
    return i;
  }
  /* =========================================================
   * KakaoTalk 舊訊息（給手機模擬器用）：每晚聊天、即時訊息、覺醒線索的聊天、劇情裡的手機畫面
   *   segs(game) = 一段一段（room、日期 md、條件、步驟）；edit…() = 改完照樣驗證、存成草稿
   * ========================================================= */
  function mdOf(v) {
    var t = String(v || ''), m = /\d{4}\D+(\d{1,2})\D+(\d{1,2})/.exec(t) || /(\d{1,2})\D+(\d{1,2})/.exec(t);
    return m ? A.pad(+m[1]) + '-' + A.pad(+m[2]) : '';
  }
  function baseOf(game) { return S.g[game] && S.g[game].base || {}; }
  function earliest(list) { return list.filter(Boolean).sort(function (a, b) { return mdKey(a) - mdKey(b); })[0] || ''; }
  // 覺醒線索：找得到的線索內容（App 內容、即時訊息…）最早出現的日期
  function clueDate(game, k) {
    var found = [];
    A.working(game).forEach(function (it) {
      var raw = it.raw || {};
      if (raw.clue === k || it.clue === k) found.push(mdOf(it.fromISO || it.from || raw.from) || mdOf(it.dateISO));
    });
    (function walk(o, depth) {
      if (!o || typeof o !== 'object' || depth > 7) return;
      if (Array.isArray(o)) { o.forEach(function (x) { walk(x, depth + 1); }); return; }
      if (o.clue === k) found.push(mdOf(o.from) || mdOf(o.if && (Array.isArray(o.if.date) ? o.if.date[0] : o.if.date)) || mdOf(/^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date.slice(5) : o.date));
      Object.keys(o).forEach(function (x) { if (x !== 'clues') walk(o[x], depth + 1); });
    })(baseOf(game), 0);
    // 要先收到某則即時訊息才觸發（after）：用那則的日期
    var def = (ST[game].data.site.clues || {})[k] || {};
    if (def.after) (((ST[game].data.site.kakao || {}).live) || []).forEach(function (v) { if (v.id === def.after && v.if) found.push(mdOf(Array.isArray(v.if.date) ? v.if.date[0] : v.if.date)); });
    return earliest(found);
  }
  // 劇情：排程（主線、節日）裡用到這段劇情的日期
  function sceneDate(game, key) {
    var st = ST[game], found = [];
    st.order.forEach(function (p) { ((st.files[p].parts || {}).story || []).forEach(function (e) { if (e.scene === key) found.push(mdOf(e.date)); }); });
    (((baseOf(game).plan || {}).holidays) || []).forEach(function (h) { if (h.scene === key) found.push(mdOf(h.date)); });
    return earliest(found);
  }
  function kkSegs(game) {
    var st = ST[game];
    if (!st || st.state !== 'ready') return null;
    var out = [], site = st.data.site || {};
    st.order.forEach(function (p) {
      ((st.files[p].parts || {}).dayChats || []).forEach(function (v, i) {
        out.push({ type: 'dc', key: 'dc|' + p + '|' + i, path: p, idx: i, room: v.room, md: mdOf(v.date), phase: 'night', label: '每晚聊天', cond: v.if, before: v.before || [], steps: v.steps || [] });
      });
    });
    var LV = ((site.kakao || {}).live) || [];
    // 追問（after）、接著前一則傳的（when = 前一則的旗標）：沒有自己的日期 → 照前一則的日期往後推
    function liveMd(v, depth) {
      var c = v.if && typeof v.if === 'object' && !Array.isArray(v.if) ? v.if : {};
      if (c.date) return mdOf(Array.isArray(c.date) ? c.date[0] : c.date);
      if (depth > 5) return '';
      var par = v.after ? LV.filter(function (x) { return x.id === v.after; })[0] : LV.filter(function (x) { return x.flag && [].concat(v.when || []).indexOf(x.flag) >= 0; })[0];
      if (!par) return '';
      var pm = liveMd(par, depth + 1); if (!pm || !v.after) return pm;
      var iso = isoOfMd(game, pm); if (!iso) return pm;
      var d = new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8) + (+v.noReplyDays || 1));
      return A.pad(d.getMonth() + 1) + '-' + A.pad(d.getDate());
    }
    LV.forEach(function (v, i) {
      var c = v.if && typeof v.if === 'object' && !Array.isArray(v.if) ? v.if : {};
      out.push({ type: 'live', key: 'live|' + i, idx: i, room: v.room, md: liveMd(v, 0), phase: [].concat(c.phase || 'night')[0], label: v.after ? '追問（' + (+v.noReplyDays || 1) + ' 天沒回）' : '即時訊息', cond: v.if, when: v.when, before: [],
        steps: [{ from: v.from, text: v.text, image: v.image, video: v.video, voice: v.voice, voiceText: v.voiceText, recalled: v.recalled, time: v.time }] });
    });
    Object.keys(site.clues || {}).forEach(function (k) {
      var ch = site.clues[k].chat;
      if (ch && ch.room) out.push({ type: 'clue', key: 'clue|' + k, clue: k, room: ch.room, md: clueDate(game, k), label: '覺醒線索（' + nmClue(game, k) + '）', cond: null, before: ch.before || [], steps: ch.steps || [] });
    });
    Object.keys(st.scenes || {}).forEach(function (sk) {
      var p = st.scenes[sk];
      (((st.files[p].parts || {}).scenes || {})[sk] || []).forEach(function (s, i) {
        if (s && s.phone && s.phone.room) out.push({ type: 'scene', key: 'scene|' + sk + '|' + i, scene: sk, si: i, path: p, room: s.phone.room, md: sceneDate(game, sk), label: '劇情' + qScene(game, sk), cond: s.if, before: s.phone.before || [], steps: s.phone.steps || [] });
      });
    });
    return out;
  }
  // 新增一段每晚聊天：放進那個月的劇情檔，照日期排
  function kkAddDayChat(game, v) {
    kkGame = game;
    try {
      var path = fileForDate(game, 'dayChats', v.date), arr = listOf(game, 'dayChats', path), idx = insertIndex('dayChats', arr, v.date);
    } finally { kkGame = null; }
    if (!path) { cur.statusMsg = '找不到可以放每晚聊天的劇情檔'; return Promise.resolve(false); }
    saving = saving.then(function () { return writeList(game, 'dayChats', path, { kind: 'add', idx: idx, value: v }, '每晚聊天 ' + v.date); });
    return saving;
  }
  // 新增即時訊息：放在 data.js 的 kakao.live（after = 放在哪一則後面，不寫 = 最後）
  function kkAddLive(game, v, after) {
    var arr = listOf(game, 'live', 'js/data.js'), idx = after != null ? after + 1 : arr.length;
    saving = saving.then(function () { return writeList(game, 'live', 'js/data.js', { kind: 'add', idx: idx, value: v }, '即時訊息'); });
    return saving;
  }
  function segByKey(game, key) { return (kkSegs(game) || []).filter(function (x) { return x.key === key; })[0] || null; }
  function failMsg() { return cur.statusMsg || '沒有存'; }
  // 覺醒線索的聊天：data.js 的 clues.線索.chat（只重寫這一段，改完驗證）
  function codeMatches(text, re) {
    var out = [], i = 0, n = text.length, m;
    var skip = [];   // 註解的範圍
    while (i < n) {
      var c = text[i], d = text[i + 1];
      if (c === '/' && d === '/') { var e = text.indexOf('\n', i); e = e < 0 ? n : e; skip.push([i, e]); i = e; continue; }
      if (c === '/' && d === '*') { var e2 = text.indexOf('*/', i + 2); e2 = e2 < 0 ? n : e2 + 2; skip.push([i, e2]); i = e2; continue; }
      if (c === '"' || c === "'" || c === '`') { for (i++; i < n && text[i] !== c; i++) if (text[i] === '\\') i++; i++; continue; }
      i++;
    }
    re.lastIndex = 0;
    while ((m = re.exec(text))) { var at = m.index; if (!skip.some(function (r) { return at >= r[0] && at < r[1]; })) out.push(m); }
    return out;
  }
  function removeBaseClue(game, path, k, nth) {
    var st = ST[game], isData = path === 'js/data.js', file = isData ? st.data : st.files[path], s0 = file.text, newText;
    var ms = codeMatches(s0, new RegExp('\\bclue["\']?\\s*:\\s*(["\'])' + reEsc(k) + '\\1', 'g')), m = ms[(nth || 1) - 1];
    if (!m) return Promise.resolve(false);
    var a = m.index, b = a + m[0].length, j = a - 1;
    while (j >= 0 && /\s/.test(s0[j])) j--;
    if (s0[j] === ',') a = j; else { var q = b; while (q < s0.length && /\s/.test(s0[q])) q++; if (s0[q] === ',') { b = q + 1; while (b < s0.length && s0[b] === ' ') b++; } }
    newText = s0.slice(0, a) + s0.slice(b);
    var strip = function (o) { var t = JSON.stringify(o), re = new RegExp(',?"clue":"' + reEsc(k) + '"', 'g'), n = (t.match(re) || []).length; return { t: t.replace(re, '').replace(/\{,/g, '{'), n: n }; };
    return parseAll(game, st.dataText, [{ path: path, text: newText, isData: isData }]).then(function (out) {
      var r = out && out[path];
      if (!r || r.error) throw new Error('改完的檔案讀不起來');
      var before = strip(isData ? file.site : file.parts), after2 = strip(isData ? r.site : merged(r.parts));
      if (before.t !== after2.t || before.n - after2.n !== 1) throw new Error('檢查沒過：改完的內容和預期的不一樣，沒有存');
      var label = '覺醒線索（' + nmClue(game, k) + '）';
      fileUndo(game, path, file, '拿掉' + label + '的位置', null);
      file.text = newText; if (isData) file.site = r.site; else file.parts = merged(r.parts);
      var d = draft(game);
      if (newText === file.orig) delete d.files[path];
      else {
        var f0 = d.files[path] || { keys: [], kinds: {} };
        if (f0.keys.indexOf(label) < 0) f0.keys.push(label);
        f0.kinds = f0.kinds || {}; f0.kinds[label] = 'edit';
        d.files[path] = { text: newText, base: hashOf(file.orig), keys: f0.keys, kinds: f0.kinds };
      }
      saveDraft(game, d); A.refreshTop();
      return true;
    }).catch(function (e) { A.toast(e.message, 4000); return false; });
  }
  /* ---------- 改遊戲設定檔（data.js）裡的值：找到位置 → 只改那一小段文字 → 重讀確認和預期一樣 → 存成草稿 ----------
   *   edits：[{ path: ['romance', 'lover', 'aff'], value: 100 }]、{ path: [...陣列], push: 值 }、{ path: [...陣列, 3], remove: true }
   *   沒有的 key 會加在那個物件最後面（註解留著） */
  function commentRanges(s) {
    var out = [], i = 0, n = s.length;
    while (i < n) {
      var c = s[i], d = s[i + 1];
      if (c === '/' && d === '/') { var e = s.indexOf('\n', i); e = e < 0 ? n : e; out.push([i, e]); i = e; continue; }
      if (c === '/' && d === '*') { var e2 = s.indexOf('*/', i + 2); e2 = e2 < 0 ? n : e2 + 2; out.push([i, e2]); i = e2; continue; }
      if (c === '"' || c === "'" || c === '`') { for (i++; i < n && s[i] !== c; i++) if (s[i] === '\\') i++; i++; continue; }
      i++;
    }
    return out;
  }
  function valueEnd(s, vs) {
    var c = s[vs];
    if (c === '{' || c === '[') return scan(s, vs) + 1;
    if (c === '"' || c === "'" || c === '`') { var i = vs + 1; for (; i < s.length && s[i] !== c; i++) if (s[i] === '\\') i++; return i + 1; }
    var m = /^[\w$.+\-]+/.exec(s.slice(vs, vs + 200)), e = vs + (m ? m[0].length : 0);
    if (s[e] === '(') e = scan(s, e) + 1;
    return e;
  }
  function locateIn(s, root, path) {
    var at = root;
    for (var i = 0; i < path.length; i++) {
      var k = path[i], last = i === path.length - 1, vs;
      if (typeof k === 'number') { var rs = elementRanges(s, at); if (!rs[k]) return null; vs = rs[k].start; }
      else { vs = keyIn(s, at, k); if (vs < 0) return last ? { parent: at, key: k, vs: -1 } : null; }
      if (last) return { parent: at, key: k, vs: vs, ve: valueEnd(s, vs) };
      at = vs; if (s[at] !== '{' && s[at] !== '[') return null;
    }
    return { parent: -1, vs: root, ve: scan(s, root) + 1 };
  }
  function removeElemText(s, open, idx) {
    var rs = elementRanges(s, open), rr = rs[idx]; if (!rr) throw new Error('找不到要刪的那一筆');
    var ls0 = s.lastIndexOf('\n', rr.start - 1) + 1;
    if (idx < rs.length - 1) { var m = /^\s*,[ \t]*(\/\/[^\n]*)?\n?/.exec(s.slice(rr.end)); return s.slice(0, ls0) + s.slice(rr.end + (m ? m[0].length : 0)); }
    if (rs.length > 1) { var pe = rs[idx - 1].end, ci = s.indexOf(',', pe); var t1 = s.slice(0, ci) + s.slice(ci + 1, ls0 - 1 >= ci ? ls0 - 1 : ci + 1); return t1 + s.slice(rr.end).replace(/^[ \t]*,?[ \t]*(\/\/[^\n]*)?/, ''); }
    return s.slice(0, ls0) + s.slice(rr.end).replace(/^\s*,?[ \t]*(\/\/[^\n]*)?\n?/, '');
  }
  function editDataText(s, root, e) {
    var L = locateIn(s, root, e.path); if (!L) throw new Error('遊戲設定裡找不到要改的地方（' + e.path.join('.') + '）');
    if (e.remove) { if (typeof L.key !== 'number') throw new Error('只能刪陣列裡的一筆'); return removeElemText(s, L.parent, L.key); }
    if (e.push !== undefined) {
      if (L.vs < 0 || s[L.vs] !== '[') throw new Error('不是清單，不能加');
      var rs = elementRanges(s, L.vs), ind = rs.length ? lineIndent(s, rs[0].start) : lineIndent(s, L.vs) + '  ', tx = pretty(e.push, ind);
      if (!rs.length) return s.slice(0, L.vs + 1) + '\n' + ind + tx + '\n' + lineIndent(s, L.ve - 1) + s.slice(L.ve - 1);
      var en = rs[rs.length - 1].end; return s.slice(0, en) + ',\n' + ind + tx + s.slice(en);
    }
    // pretty：長的物件拆成好幾行（覺醒線索整段改寫時用）
    var txt = e.pretty ? pretty(e.value, L.vs >= 0 ? lineIndent(s, L.vs) : lineIndent(s, scan(s, L.parent)) + '  ') : lit(e.value);
    if (L.vs >= 0) return s.slice(0, L.vs) + txt + s.slice(L.ve);
    if (s[L.parent] !== '{') throw new Error('不能在這裡加欄位');
    var close = scan(s, L.parent), cr = commentRanges(s), j = close - 1;
    while (j > L.parent) { if (/\s/.test(s[j])) { j--; continue; } var rg = cr.filter(function (x) { return j >= x[0] && j < x[1]; })[0]; if (rg) { j = rg[0] - 1; continue; } break; }
    var ins = keyOf(L.key) + ': ' + txt;
    if (e.pretty && j > L.parent) { var ind2 = lineIndent(s, close) + '  ', cut = s.indexOf('\n', j); if (cut < 0 || cut > close) cut = j + 1; return s.slice(0, j + 1) + (s[j] === ',' ? '' : ',') + s.slice(j + 1, cut) + '\n' + ind2 + ins + s.slice(cut); }
    if (j === L.parent) return s.slice(0, j + 1) + ' ' + ins + ' ' + s.slice(close);
    if (s[j] === ',') return s.slice(0, j + 1) + ' ' + ins + s.slice(j + 1);
    return s.slice(0, j + 1) + ', ' + ins + s.slice(j + 1);
  }
  // 中間的層還不存在（例：phones.m1.apps，但還沒有 phones）→ 改成在最後一個存在的層加一整個物件
  function fillPath(o, e) {
    if (e.remove || e.push !== undefined) return e;
    var t = o, p = e.path;
    for (var i = 0; i < p.length - 1; i++) {
      var nx = t[p[i]];
      if (nx == null || typeof nx !== 'object') {
        var v = A.clone(e.value); for (var j = p.length - 1; j > i; j--) { var w = {}; w[p[j]] = v; v = w; }
        return Object.assign({}, e, { path: p.slice(0, i + 1), value: v });
      }
      t = nx;
    }
    return e;
  }
  function applyDataObj(o, e) {
    var t = o, p = e.path;
    for (var i = 0; i < p.length - 1; i++) { t = t[p[i]]; if (t == null) throw new Error('遊戲設定裡找不到要改的地方'); }
    var k = p[p.length - 1];
    if (e.remove) t.splice(k, 1); else if (e.push !== undefined) t[k].push(A.clone(e.push)); else t[k] = A.clone(e.value);
  }
  // 遊戲原本設定裡可以放覺醒線索的東西（行事曆、IG、X、相簿、備忘錄、KakaoTalk 訊息與回覆）：[{ group, label, path, str, clue }]
  function baseTargets(game) {
    return Promise.resolve(load(game)).then(function () {
      return inG(game, function () {
        var site = (ST[game].data || {}).site || {}, out = [];
        var SECS = { home: '主畫面行事曆', instagram: 'IG', x: 'X', photos: '相簿', notes: '備忘錄', kakao: 'KakaoTalk' };
        function walk(o, path, ctx, depth) {
          if (o == null || depth > 9) return;
          if (Array.isArray(o)) {
            o.forEach(function (x, i) {
              var p2 = path.concat(i);
              if (typeof x === 'string' && (ctx.bio || ctx.reply)) out.push({ group: ctx.g, label: short(fill(x), 22), path: p2, str: x });
              else if (x && typeof x === 'object' && !Array.isArray(x) && (x.text != null || x.title != null || x.caption != null || x.image)) out.push({ group: ctx.g, label: short(fill(String(x.title || x.text || x.caption || '（照片）')), 22), path: p2, clue: x.clue });
              walk(x, p2, ctx, depth + 1);
            });
            return;
          }
          if (typeof o !== 'object') return;
          var c2 = Object.assign({}, ctx);
          if (c2.sec === 'kakao' && o.id && o.name) c2.g = 'KakaoTalk ' + (o.name || roomName(o.id));
          if (c2.sec === 'instagram' && o.username) c2.g = 'IG @' + o.username;
          if (c2.sec === 'x' && o.handle) c2.g = 'X @' + o.handle;
          Object.keys(o).forEach(function (k) {
            if (k === 'if' || k === 'clues') return;
            var c3 = Object.assign({}, c2, { bio: k === 'bio', reply: k === 'reply' || c2.reply });
            if (k === 'live') c3.g = 'KakaoTalk 即時訊息';
            if (k === 'calendar') c3.g = '主畫面行事曆';
            if (k === 'keywords' || k === 'typing') return;
            walk(o[k], path.concat(k), c3, depth + 1);
          });
        }
        Object.keys(SECS).forEach(function (sec) { if (site[sec]) walk(site[sec], [sec], { sec: sec, g: SECS[sec] }, 0); });
        return out.filter(function (t) { return !(t.group === '主畫面行事曆' && t.path.indexOf('calendar') < 0); });
      });
    });
  }
  function putBaseClue(game, t, k) {
    var e = t.str != null ? { path: t.path, value: { text: t.str, clue: k } } : { path: t.path.concat('clue'), value: k };
    return setData(game, [e], '覺醒線索（' + nmClue(game, k) + '）的位置');
  }
  function setData(game, edits, label) {
    return Promise.resolve(load(game)).then(function () {
      var st = ST[game], file = st.data, s0 = file.text, s = s0, want = A.clone(file.site);
      // 新放進去的影片（還沒送出、有做好封面）：封面登記到 data.js 的 posters（遊戲才會用；送出時封面跟著上傳）
      var reg = (file.site.posters || []).slice(), addP = [];
      (JSON.stringify(edits).match(/[\w./-]+\.(mp4|mov|webm|m4v)/gi) || []).forEach(function (v) { var pp = A.posterPath(v); if (S.blobs[pp] && reg.indexOf(pp) < 0 && addP.indexOf(pp) < 0) addP.push(pp); });
      if (addP.length) edits = edits.concat(file.site.posters ? addP.map(function (pp) { return { path: ['posters'], push: pp }; }) : [{ path: ['posters'], value: addP }]);
      try { edits.forEach(function (e) { e = fillPath(want, e); s = editDataText(s, rootOpen(game, 'js/data.js', s), e); applyDataObj(want, e); }); }
      catch (e) { A.toast(e.message, 4000); return false; }
      if (s === s0) return true;
      return parseAll(game, st.dataText, [{ path: 'js/data.js', text: s, isData: true }]).then(function (out) {
        var r = out && out['js/data.js'];
        if (!r || r.error) throw new Error('改完的設定檔讀不起來：' + (r ? r.error : '逾時'));
        if (!same(r.site, want)) throw new Error('檢查沒過：改完的設定和預期的不一樣，沒有存');
        fileUndo(game, 'js/data.js', file, '修改' + label, null);
        file.text = s; file.site = r.site;
        var d = draft(game);
        if (s === file.orig) delete d.files['js/data.js'];
        else {
          var f0 = d.files['js/data.js'] || { keys: [], kinds: {} };
          if (f0.keys.indexOf(label) < 0) f0.keys.push(label);
          f0.kinds = f0.kinds || {}; f0.kinds[label] = 'edit';
          d.files['js/data.js'] = { text: s, base: hashOf(file.orig), keys: f0.keys, kinds: f0.kinds };
        }
        saveDraft(game, d);
        if (A.applyDataSite) A.applyDataSite(game, r.site);
        A.refreshTop();
        return true;
      }).catch(function (e) { A.toast(e.message, 4000); return false; });
    });
  }
  function writeClue(game, k, chat) {
    var st = ST[game], file = st.data, s = file.text, newText;
    cur.status = 'checking'; paintStatus();
    try {
      var root = rootOpen(game, 'js/data.js', s), a1 = root < 0 ? -1 : keyIn(s, root, 'clues'), a2 = a1 < 0 ? -1 : keyIn(s, a1, k), a3 = a2 < 0 ? -1 : keyIn(s, a2, 'chat');
      if (a3 < 0 || s[a3] !== '{') throw new Error('data.js 裡找不到 clues.' + k + '.chat');
      newText = s.slice(0, a3) + elemText('dayChats', chat, lineIndent(s, a3)) + s.slice(scan(s, a3) + 1);
    } catch (e) { cur.status = 'error'; cur.statusMsg = e.message; paintStatus(); return Promise.resolve(false); }
    return parseAll(game, st.dataText, [{ path: 'js/data.js', text: newText, isData: true }]).then(function (out) {
      var r = out && out['js/data.js'];
      if (!r || r.error) throw new Error('改完的檔案讀不起來：' + (r ? r.error : '逾時'));
      var want = A.clone(file.site); want.clues[k].chat = chat;
      if (!same(r.site, want)) throw new Error('檢查沒過：改完的 data.js 和預期的不一樣，沒有存');
      fileUndo(game, 'js/data.js', file, '修改覺醒線索（' + nmClue(game, k) + '）', 'clue:' + k);
      file.text = newText; file.site = r.site;
      var d = draft(game), label = '覺醒線索（' + nmClue(game, k) + '）';
      if (newText === file.orig) delete d.files['js/data.js'];
      else {
        var f0 = d.files['js/data.js'] || { keys: [], kinds: {} };
        if (f0.keys.indexOf(label) < 0) f0.keys.push(label);
        f0.kinds = f0.kinds || {}; f0.kinds[label] = 'edit';
        d.files['js/data.js'] = { text: newText, base: hashOf(file.orig), keys: f0.keys, kinds: f0.kinds };
      }
      saveDraft(game, d);
      cur.status = 'saved'; paintStatus(); A.refreshTop();
      return true;
    }).catch(function (e) { cur.status = 'error'; cur.statusMsg = e.message; paintStatus(); return false; });
  }
  // 改一段：fn(o) 改 o（o = 每晚聊天那一筆／即時訊息那一筆／線索的 chat／劇情裡那一步的 phone）；回傳 false = 刪掉整段（只有每晚聊天、即時訊息可以）
  function kkEdit(game, key, fn, condFn) {
    var seg = segByKey(game, key);
    if (!seg) return Promise.resolve(false);
    var st = ST[game], p;
    if (seg.type === 'dc') {
      var v = A.clone(listOf(game, 'dayChats', seg.path)[seg.idx]), r = fn ? fn(v) : (condFn(v), true);
      p = function () { return writeList(game, 'dayChats', seg.path, r === false ? { kind: 'remove', idx: seg.idx } : { kind: 'edit', idx: seg.idx, value: v }, '每晚聊天 ' + (v.date || '')); };
    } else if (seg.type === 'live') {
      var lv = A.clone(listOf(game, 'live', 'js/data.js')[seg.idx]), r2 = fn ? fn(lv) : (condFn(lv), true);
      p = function () { return writeList(game, 'live', 'js/data.js', r2 === false ? { kind: 'remove', idx: seg.idx } : { kind: 'edit', idx: seg.idx, value: lv }, '即時訊息'); };
    } else if (seg.type === 'clue') {
      if (!fn) return Promise.resolve(false);
      var ch = A.clone(st.data.site.clues[seg.clue].chat);
      if (fn(ch) === false) return Promise.resolve(false);
      p = function () { return writeClue(game, seg.clue, ch); };
    } else {
      var steps = A.clone(st.files[seg.path].parts.scenes[seg.scene]), s = steps[seg.si];
      if (fn ? fn(s.phone) === false : (condFn(s), false)) return Promise.resolve(false);
      p = function () { return writeScene(game, seg.path, seg.scene, steps, 'edit'); };
    }
    saving = saving.then(p);
    return saving;
  }
  /* ---- 強制聊天（每晚聊天、覺醒線索的聊天）的開頭劇情：intro = 劇情 id
   *   打開聊天室後先用劇情對話框播這段（背景 = 變暗的手機畫面），播完才開始傳訊息
   *   還沒有 → 新增一段空白劇情、接上 intro；有了 → 直接到「劇情」頁打開那段 */
  function kkIntroOf(game, seg) {
    var st = ST[game];
    if (seg.type === 'dc') return (listOf(game, 'dayChats', seg.path)[seg.idx] || {}).intro || null;
    if (seg.type === 'clue') return ((st.data.site.clues[seg.clue] || {}).chat || {}).intro || null;
    return null;
  }
  function kkIntro(game, key) {
    return Promise.resolve(load(game)).then(function () {
      var seg = segByKey(game, key), st = ST[game];
      if (!seg || (seg.type !== 'dc' && seg.type !== 'clue')) return false;
      var id = kkIntroOf(game, seg);
      if (id && st.scenes[id]) return openSceneAt(game, id, 0).then(function () { return 'open'; });
      var k = 'x_' + Date.now().toString(36), path = inG(game, function () { return fileForPrefix(/^x_/); });
      var title = '開頭劇情：' + (seg.type === 'clue' ? '覺醒線索（' + nmClue(game, seg.clue) + '）' : (seg.md ? (+seg.md.slice(0, 2)) + '/' + (+seg.md.slice(3)) + ' ' : '') + roomName(seg.room));
      return writeScene(game, path, k, [{ text: '' }], 'add', title).then(function (ok) {
        if (!ok) return false;
        return kkEdit(game, key, function (o) { o.intro = k; }).then(function (ok2) {
          if (!ok2) return false;
          return openSceneAt(game, k, 0).then(function () { cur.edOpen = true; render(); return 'new'; });
        });
      });
    });
  }
  function kkIntroRemove(game, key) {
    return kkEdit(game, key, function (o) { if (!o.intro) return false; delete o.intro; });
  }
  /* ---- 通話劇本（KakaoTalk 語音通話：劇情裡的來電、打給好友時的劇本）----
   *   { room, from, forced, start: "段落", nodes: { 段落: { lines: [{ who, text }], choices: [{ label, next, hangup }] } } }
   *   一段一段改：台詞一行一句「名字：台詞」；選項 = 玩家說的話 → 接到哪一段（或掛斷）
   *   回傳 Promise：改好的劇本（按「完成」）或 null（取消） */
  function callWho(room) {
    var K = D().kakao || {}, cast = D().cast || [], fr = K.friends || [], grp = (K.groups || []).some(function (g) { return g.id === room; });
    var nm = function (f) { var c = cast.filter(function (x) { return x.id === f.cast; })[0]; return c ? (c.short || c.name) : f.name || f.id; };
    var opts = [['me', '我']];
    if (grp) fr.forEach(function (f) { if (f.cast) opts.push([f.id, nm(f)]); });
    else { var f0 = fr.filter(function (f) { return f.id === room; })[0]; opts.push(['them', f0 ? nm(f0) : '對方']); }
    return opts;
  }
  function callLinesText(lines, who) {
    return (lines || []).map(function (l) { var w = who.filter(function (o) { return o[0] === l.who; })[0]; return (w ? w[1] : l.who || '') + '：' + (l.text || ''); }).join('\n');
  }
  function callParseLines(t, who, old) {
    var out = [], bad = [];
    String(t || '').replace(/\r/g, '').split('\n').forEach(function (line) {
      if (!line.trim()) return;
      var m = /^\s*([^：:]{1,12})\s*[：:]\s*(.*)$/.exec(line), w = null;
      if (m) w = who.filter(function (o) { return o[1] === m[1].trim() || o[0] === m[1].trim(); })[0] || (/^(玩家|自己)$/.test(m[1].trim()) ? ['me'] : null);
      if (!w) { bad.push(line); return; }
      var o = old[out.length] && old[out.length].text === m[2] ? Object.assign({}, old[out.length]) : {};
      o.who = w[0]; o.text = m[2]; out.push(o);
    });
    return { lines: out, bad: bad };
  }
  function callEdit(call0) {
    var c = A.clone(call0 || {}), who = callWho(c.room);
    c.nodes = c.nodes || {}; if (!c.start || !c.nodes[c.start]) { c.start = c.start || 'start'; c.nodes[c.start] = c.nodes[c.start] || { lines: [] }; }
    var nodeName = function (k) { return k === c.start ? '開頭' : k; };
    return new Promise(function (done) {
      function main() {
        var keys = Object.keys(c.nodes);
        A.menu('通話劇本：' + roomName(c.room), keys.map(function (k) {
          var n = c.nodes[k], ch = n.choices || [];
          return { label: '段落「' + nodeName(k) + '」：' + (n.lines || []).length + ' 句' + (ch.length ? '、' + ch.length + ' 個選項' : '（講完掛斷）'), value: 'n:' + k, hint: ((n.lines || [])[0] || {}).text ? String(n.lines[0].text).slice(0, 20) : '' };
        }).concat([
          { label: '＋ 新增段落', value: 'add' },
          c.id || c._out ? null : { label: '一定要接：' + (c.forced ? '是（拒絕沒反應）' : '否'), value: 'forced' },
          { label: c.id || c._out ? '✓ 完成' : '✓ 完成（存回劇情）', value: 'ok' }
        ]).filter(Boolean)).then(function (v) {
          if (v == null) { done(null); return; }
          if (v === 'ok') { delete c._out; done(c); return; }
          if (v === 'forced') { if (c.forced) delete c.forced; else c.forced = true; main(); return; }
          if (v === 'add') A.ask('新增段落', [{ key: 'k', label: '段落名稱（選項要接過來時用；例如：問原因）', value: '' }]).then(function (r) {
            var k = r && r.k.trim(); if (k && !c.nodes[k]) c.nodes[k] = { lines: [] }; if (k) node(k); else main();
          });
          else node(v.slice(2));
        });
      }
      function node(k) {
        var n = c.nodes[k], ch = n.choices || [];
        A.menu('段落「' + nodeName(k) + '」', [{ label: '改台詞（' + (n.lines || []).length + ' 句）', value: 'lines' }].concat(ch.map(function (o, j) {
          return { label: '選項：' + (o.label || '') + ' → ' + (o.hangup ? '掛斷' : o.next ? '段落「' + nodeName(o.next) + '」' : '（還沒選）'), value: 'c:' + j };
        })).concat([{ label: '＋ 加玩家選項', value: 'addc', hint: '沒有選項 = 這段講完就掛斷' }, k === c.start ? null : { label: '刪除這段', value: 'del', danger: true }, { label: '‹ 回到全部段落', value: 'back' }].filter(Boolean))).then(function (v) {
          if (v == null || v === 'back') { main(); return; }
          if (v === 'lines') A.ask('段落「' + nodeName(k) + '」的台詞', [{ key: 't', link: false, label: '一行一句「名字：台詞」（名字：' + who.map(function (o) { return o[1]; }).join('、') + '；{name} = 玩家的名字）', type: 'textarea', value: callLinesText(n.lines, who) }], '存起來').then(function (r) {
            if (!r) { node(k); return; }
            var p = callParseLines(r.t, who, n.lines || []);
            if (p.bad.length) A.toast('這幾行看不出是誰說的，沒有存：' + p.bad.slice(0, 2).join(' / '), 5000);
            else n.lines = p.lines;
            node(k);
          });
          else if (v === 'addc' || v.indexOf('c:') === 0) choice(k, v === 'addc' ? -1 : +v.slice(2));
          else if (v === 'del') { delete c.nodes[k]; Object.keys(c.nodes).forEach(function (x) { (c.nodes[x].choices || []).forEach(function (o) { if (o.next === k) delete o.next; }); }); main(); }
        });
      }
      function choice(k, j) {
        var n = c.nodes[k], o = j >= 0 ? n.choices[j] : {}, keys = Object.keys(c.nodes).filter(function (x) { return x !== k; });
        A.ask(j >= 0 ? '修改選項' : '加玩家選項', [
          { key: 'l', label: '玩家說的話', value: o.label || '' },
          { key: 'n', label: '選了之後', type: 'select', value: o.hangup ? '__hang' : o.next || '__new', options: keys.map(function (x) { return [x, '接到段落「' + nodeName(x) + '」']; }).concat([['__new', '接到新的段落'], ['__hang', '直接掛斷']]) },
          { key: 'fx', type: 'check', label: '接著設定選了之後的效果（現在：' + fxSummary(o.effects) + '）', value: false },
          { key: 'cd', type: 'check', label: '接著設定這個選項出現的條件（現在：' + condSummary(o.if) + '）', value: false },
          j >= 0 ? { key: 'd', type: 'check', label: '刪掉這個選項', value: false } : null
        ].filter(Boolean)).then(function (r) {
          if (!r) { node(k); return; }
          if (r.d) { n.choices.splice(j, 1); if (!n.choices.length) delete n.choices; node(k); return; }
          var after0 = r;
          if (!r.l.trim()) { A.toast('要寫玩家說的話'); node(k); return; }
          var no = Object.assign({}, o, { label: r.l.trim() }); delete no.next; delete no.hangup;
          if (r.n === '__hang') no.hangup = true;
          else if (r.n === '__new') { var nk = 'n' + (Object.keys(c.nodes).length + 1); while (c.nodes[nk]) nk += '_'; c.nodes[nk] = { lines: [] }; no.next = nk; }
          else no.next = r.n;
          n.choices = n.choices || []; if (j >= 0) n.choices[j] = no; else n.choices.push(no);
          var goOn = function () { if (r.n === '__new') { A.toast('開了新的段落「' + no.next + '」，接著寫它的台詞'); node(no.next); } else node(k); };
          var stepCond = function () {
            if (!after0.cd) { goOn(); return; }
            Promise.resolve(condEdit(no.if, '這個選項出現的條件')).then(function (nc) { if (nc !== null) { if (nc === undefined) delete no.if; else no.if = nc; } goOn(); });
          };
          if (after0.fx) fxEdit(no.effects).then(function (e) { if (e !== null) { if (e === undefined) delete no.effects; else no.effects = e; } stepCond(); });
          else stepCond();
        });
      }
      main();
    });
  }
  /* ---- 謎題（手機引擎 engine/kit.js 的謎題元件）----
   *   用在：劇情一句（{ puzzle, fail }）、主畫面 App 的鎖、新 App 一筆內容的鎖
   *   回傳 Promise：改好的謎題（按「完成」）、undefined（拿掉謎題）、null（取消） */
  var PZ_TYPES = [['code', '數字密碼', '輸入一組數字（像手機密碼）'], ['pattern', '圖形解鎖', '九宮格連線'], ['text', '打字回答', '打出答案（可以設成「有打到關鍵字就算」，搜尋框的樣子）'], ['order', '時間線排序', '把幾件事排成正確的順序'],
    ['who', '指認人物', '從幾個人裡選出是誰'], ['item', '要有道具才能打開', '背包裡有某個道具才行：可以設成看得到但鎖著，或整個看不到'], ['spot', '照片找東西', '在照片上點到對的地方']];
  function pzTypeName(t) { if (t === 'search') t = 'text'; var x = PZ_TYPES.filter(function (y) { return y[0] === t; })[0]; return x ? x[1] : '謎題'; }
  function pzAnswerText(p) {
    var t = p.type || 'code', a = p.answer;
    if (t === 'order') return (p.items || []).length ? (p.items || []).join(' → ') : '';
    if (t === 'pattern') return [].concat(a || []).join('-');
    if (t === 'who') { var c = castOf(a); return c ? (c.short || c.name) : a || ''; }
    if (t === 'item') return p.item ? itemNm(p.item) + (p.consume ? '（用掉）' : '') : '';
    if (t === 'spot') return (p.spots || []).length ? (p.spots.length > 1 ? p.spots.length + ' 個地方' + (p.all ? '都要找到' : '其中一個') : '1 個地方') : '';
    return [].concat(a == null ? [] : a).join('／');
  }
  function puzzleSummary(p) {
    if (!p) return '沒有';
    var a = pzAnswerText(p);
    return pzTypeName(p.type || 'code') + (a ? '（' + short(a, 18) + '）' : '（還沒寫答案）') + (p.limit ? '・限時 ' + p.limit + ' 秒' : '');
  }
  function pzOk(p) {
    var t = p.type || 'code';
    if (t === 'order') return (p.items || []).length >= 2;
    if (t === 'pattern') return [].concat(p.answer || []).length >= 2;
    if (t === 'item') return !!p.item;
    if (t === 'spot') return !!p.image && (p.spots || []).length > 0;
    return p.answer != null && String([].concat(p.answer).join('')).trim() !== '';
  }
  function puzzleEdit(p0, title) {
    var GG = G0();
    return new Promise(function (done) {
      var p = p0 ? A.clone(p0) : null;
      function inGame(fn) { var k0 = kkGame; kkGame = GG; try { return fn(); } finally { kkGame = k0; } }
      function pickType(then) {
        A.menu('哪一種謎題？', PZ_TYPES.map(function (x) { return { label: x[1], value: x[0], hint: x[2], on: p && ((p.type || 'code') === 'search' ? 'text' : (p.type || 'code')) === x[0] }; })).then(function (t) {
          if (!t) { if (p) main(); else done(null); return; }
          if (!p) p = { id: 'pz' + Date.now().toString(36).slice(-6) };
          if ((p.type || 'code') !== t || !p.type) { delete p.answer; delete p.items; delete p.options; delete p.item; delete p.consume; }
          p.type = t;
          (then || answer)();
        });
      }
      function answer() {
        var t = p.type || 'code', cast = inGame(function () { return (D().cast || []).map(function (c) { return [c.id, c.short || c.name || c.id]; }); });
        if (t === 'item') {
          var IO = itemOpts();
          if (!IO.length) { A.toast('先在道具 App 新增道具'); main(); return; }
          A.ask('要有道具才能打開', [{ key: 'it', label: '要哪個道具', type: 'select', value: p.item || IO[0][0], options: IO },
            { key: 'h', label: '還沒有這個道具時', type: 'select', value: p.hide ? '1' : '', options: [['', '看得到但鎖著（有了道具要按「使用」）'], ['1', '整個看不到（有了道具就自動出現；只對手機 App 裡的內容有用）']] },
            { key: 'c', label: '打開後道具就不見（從背包拿走）', type: 'check', value: !!p.consume },
            { key: 'need', label: '鎖著時說的話（空白 =「好像需要什麼東西才能打開」）', value: p.need || '' }], '好').then(function (v) {
            if (v) { p.item = v.it; if (v.c) p.consume = true; else delete p.consume; if (v.h) p.hide = true; else delete p.hide; if (String(v.need || '').trim()) p.need = String(v.need).trim(); else delete p.need; }
            main();
          });
          return;
        }
        if (t === 'spot') {
          if (!p.image) { A.toast('先選一張照片'); A.pickMedia(GG, 'puzzle', { multiple: false }).then(function (ms) { if (ms && ms[0]) { p.image = ms[0].path; answer(); } else main(); }); return; }
          spotEdit(A.imgUrl(GG, p.image), p.spots || [], !!p.all).then(function (r) { if (r) { p.spots = r.spots; if (r.all && r.spots.length > 1) p.all = true; else delete p.all; } main(); });
          return;
        }
        var f = t === 'code' ? [{ key: 'a', label: '密碼（只能數字，最多 8 位）', value: p.answer || '', placeholder: '例：0412' }]
          : t === 'pattern' ? [{ key: 'a', label: '依序連哪幾個點（1 2 3／4 5 6／7 8 9）', value: [].concat(p.answer || []).join(' '), placeholder: '例：1 2 3 6 9', hint: '九宮格由左到右、上到下是 1～9；至少連 2 個點' }]
          : t === 'text' || t === 'search' ? [{ key: 'a', label: '答案（一行一個；寫幾種都算對）', type: 'textarea', link: false, value: [].concat(p.answer || []).join('\n'), hint: '大小寫、空白、全形半形、標點都不管' }]
          : t === 'order' ? [{ key: 'a', label: '照正確順序寫，一行一件事（玩家看到的會打亂）', type: 'textarea', link: false, value: (p.items || []).join('\n') }]
          : [{ key: 'a', label: '答案是誰', type: 'select', value: p.answer || '', options: [['', '（選一個人）']].concat(cast) }].concat(cast.map(function (c) {
              return { key: 'o_' + c[0], type: 'check', label: '選項裡有' + c[1], value: !p.options || !p.options.length || p.options.indexOf(c[0]) >= 0 };
            }));
        A.ask(pzTypeName(t) + '：答案', f, '好').then(function (v) {
          if (!v) { main(); return; }
          if (t === 'code') { var d = String(v.a || '').replace(/\s/g, ''); if (!/^\d{1,8}$/.test(d)) { A.toast('密碼只能是 1～8 位數字'); answer(); return; } p.answer = d; }
          else if (t === 'pattern') {
            var ns = String(v.a || '').replace(/[^1-9]/g, '').split('').map(Number), ok = ns.length >= 2 && ns.every(function (n, i) { return ns.indexOf(n) === i; });
            if (!ok) { A.toast('寫 2 個以上、不重複的 1～9（例：1 2 3 6 9）'); answer(); return; } p.answer = ns;
          }
          else if (t === 'text' || t === 'search') {
            t = p.type = 'text'; delete p.found;   // 舊的「有打到就算」存檔時改成一般的打字回答
            var ls = String(v.a || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
            if (!ls.length) { A.toast('至少寫一個答案'); answer(); return; }
            p.answer = ls.length === 1 && t === 'text' ? ls[0] : ls;
          }
          else if (t === 'order') { var it = String(v.a || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); if (it.length < 2) { A.toast('至少寫 2 件事'); answer(); return; } p.items = it; delete p.answer; }
          else {
            if (!v.a) { A.toast('要選答案是誰'); answer(); return; }
            var ops = cast.map(function (c) { return c[0]; }).filter(function (id) { return v['o_' + id] || id === v.a; });
            p.answer = v.a; if (ops.length === cast.length) delete p.options; else p.options = ops;
          }
          main();
        });
      }
      function main() {
        var t = p.type || 'code';
        A.menu(title || '謎題', [
          { head: '基本' },
          { label: '種類：' + pzTypeName(t), value: 'type' },
          { label: '答案：' + (pzOk(p) ? short(pzAnswerText(p), 24) : '（還沒寫）'), value: 'ans' },
          { label: '標題、題目、提示：' + (p.q ? short(p.q, 16) : '（沒寫題目）'), value: 'q' },
          { label: p.image ? (t === 'spot' ? '換照片' : '換題目的圖片（或拿掉）') : t === 'spot' ? '＋ 選照片' : '＋ 題目的圖片', value: 'img', hint: t === 'who' ? '例：監視器畫面、背影' : t === 'spot' ? '玩家要在這張照片上找' : '可以不放' },
          { head: '限時、效果' },
          { label: '限時挑戰：' + (p.limit ? p.limit + ' 秒' : '不限時'), value: 'limit' },
          { label: '解開的效果：' + inGame(function () { return fxSummary(p.effects); }), value: 'fx' },
          p.limit ? { label: '失敗的效果：' + inGame(function () { return fxSummary(p.failEffects); }), value: 'ffx' } : null,
          { head: ' ' },
          p0 ? { label: '拿掉這個謎題', value: 'del', danger: true } : null,
          { label: '✓ 完成', value: 'ok' }
        ].filter(Boolean)).then(function (w) {
          if (w == null) { done(null); return; }
          if (w === 'type') pickType();
          else if (w === 'ans') answer();
          else if (w === 'q') A.ask('標題、題目、提示', [
            { key: 'title', label: '標題（空白 =「解開才能繼續」）', value: p.title || '' },
            { key: 'q', label: '題目', type: 'textarea', value: p.q || '' },
            { key: 'hint', label: '提示（玩家按「提示」才看得到；可以空白）', type: 'textarea', value: p.hint || '' },
            { key: 'wrong', label: '答錯時說的話（空白 =「不對，再想想」）', value: p.wrong || '' }
          ]).then(function (v) { if (v) ['title', 'q', 'hint', 'wrong'].forEach(function (k) { if (String(v[k] || '').trim()) p[k] = v[k]; else delete p[k]; }); main(); });
          else if (w === 'img') {
            if (p.image) A.menu('題目的圖片', [{ label: '換一張', value: 'sw' }, { label: '拿掉', value: 'rm', danger: true }]).then(function (x) {
              if (x === 'rm') { delete p.image; main(); } else if (x === 'sw') pickImg(); else main();
            }); else pickImg();
          }
          else if (w === 'limit') A.ask('限時挑戰', [{ key: 'n', label: '幾秒內要解開（0 或空白 = 不限時）', type: 'number', value: p.limit || '' }]).then(function (v) {
            if (v) { var n = Math.round(+v.n || 0); if (n > 0) p.limit = Math.max(3, n); else { delete p.limit; delete p.failEffects; } } main();
          });
          else if (w === 'fx' || w === 'ffx') { var key = w === 'fx' ? 'effects' : 'failEffects'; inGame(function () { return fxEdit(p[key] || {}); }).then(function (e) { if (e !== null) { if (e === undefined || !Object.keys(e || {}).length) delete p[key]; else p[key] = e; } main(); }); }
          else if (w === 'del') A.confirmPop('拿掉這個謎題？', '拿掉', true).then(function (ok) { if (ok) done(undefined); else main(); });
          else if (w === 'ok') { if (!pzOk(p)) { A.toast('還沒寫答案'); answer(); return; } done(p); }
        });
      }
      function pickImg() { A.pickMedia(GG, 'puzzle', { multiple: false }).then(function (ms) { if (ms && ms[0]) p.image = ms[0].path; main(); }); }
      if (!p) pickType(); else main();
    });
  }
  /* 照片找東西：在照片上拖曳畫框（可以畫好幾個），點框刪掉 → { spots: [{ x, y, w, h }]（百分比）, all } 或 null */
  function spotEdit(src, spots0, all0) {
    return new Promise(function (done) {
      var spots = (spots0 || []).map(function (a) { return { x: a.x, y: a.y, w: a.w, h: a.h }; }), all = all0;
      var w = document.createElement('div'); w.className = 'spe';
      w.innerHTML = '<div class="spe-card"><b>在照片上拖曳，框出要找的地方</b><p class="cs-hint">可以框好幾個；點一下框 = 刪掉</p>' +
        '<div class="spe-pic"><img src="' + esc(src) + '" draggable="false" alt=""></div>' +
        '<label class="check spe-all"><input type="checkbox"' + (all ? ' checked' : '') + '>每個框都要找到（沒勾 = 點到其中一個就算）</label>' +
        '<div class="spe-btns"><button type="button" data-spe="no">取消</button><button type="button" data-spe="ok" class="pri">好</button></div></div>';
      document.body.appendChild(w);
      var pic = w.querySelector('.spe-pic'), drag = null;
      function pct(e) { var r = pic.getBoundingClientRect(); return { x: Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)), y: Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100)) }; }
      function paint() {
        pic.querySelectorAll('i').forEach(function (x) { x.remove(); });
        spots.concat(drag && drag.a ? [drag.a] : []).forEach(function (a, i) { var m = document.createElement('i'); m.dataset.i = i; m.style.cssText = 'left:' + a.x + '%;top:' + a.y + '%;width:' + a.w + '%;height:' + a.h + '%'; pic.appendChild(m); });
        w.querySelector('.spe-all').style.display = spots.length > 1 ? '' : 'none';
      }
      pic.addEventListener('pointerdown', function (e) {
        if (e.target.tagName === 'I' && e.target.dataset.i != null && +e.target.dataset.i < spots.length) { spots.splice(+e.target.dataset.i, 1); paint(); return; }
        e.preventDefault(); pic.setPointerCapture(e.pointerId); drag = { s: pct(e) };
      });
      pic.addEventListener('pointermove', function (e) {
        if (!drag) return; var c = pct(e), s = drag.s;
        drag.a = { x: Math.min(s.x, c.x), y: Math.min(s.y, c.y), w: Math.abs(c.x - s.x), h: Math.abs(c.y - s.y) }; paint();
      });
      pic.addEventListener('pointerup', function (e) {
        if (!drag) return; var a = drag.a; drag = null;
        if (!a || a.w < 2 || a.h < 2) { var c = pct(e); a = { x: Math.max(0, c.x - 6), y: Math.max(0, c.y - 6), w: 12, h: 12 }; }   // 只點一下：放一個小框
        ['x', 'y', 'w', 'h'].forEach(function (k) { a[k] = Math.round(a[k] * 10) / 10; });
        spots.push(a); paint();
      });
      w.addEventListener('click', function (e) {
        var b = e.target.closest('[data-spe]'); if (!b) return;
        if (b.dataset.spe === 'ok' && !spots.length) { A.toast('至少框一個地方'); return; }
        var r = b.dataset.spe === 'ok' ? { spots: spots, all: w.querySelector('.spe-all input').checked } : null;
        w.remove(); done(r);
      });
      paint();
    });
  }
  function roomName(id) {
    var K = D().kakao || {}, f = (K.friends || []).concat(K.groups || []).filter(function (r) { return r.id === id; })[0];
    return f ? (f.name || id) : id === 'me' ? '自己的聊天室' : id;
  }
  function roomOptions(v) {
    var K = D().kakao || {};
    return (K.friends || []).concat(K.groups || []).map(function (r) { return '<option value="' + esc(r.id) + '"' + (r.id === v ? ' selected' : '') + '>' + esc(r.name || r.id) + '</option>'; }).join('');
  }
  function membersOf(roomId) {
    var K = D().kakao || {}, g = (K.groups || []).filter(function (x) { return x.id === roomId; })[0];
    return g ? (g.members || []).map(function (id) { var f = (K.friends || []).filter(function (x) { return x.id === id; })[0]; return { id: id, name: f ? f.name : id, avatar: f ? f.avatar : '' }; }) : null;
  }

  /* ---------------- 每晚聊天 ---------------- */
  // 所有每晚聊天：[{ path, idx, v }]
  function allDayChats() {
    var st = ST[cur.game], out = [];
    st.order.forEach(function (p) { listOf(cur.game, 'dayChats', p).forEach(function (v, i) { out.push({ path: p, idx: i, v: v }); }); });
    return out;
  }
  function dcLabel(v) { return (v.date || '??') + '　' + roomName(v.room); }
  function dcSideHTML() {
    var q = cur.q.trim().toLowerCase(), list = allDayChats().filter(function (x) { return !q || JSON.stringify(x.v).toLowerCase().indexOf(q) >= 0 || roomName(x.v.room).toLowerCase().indexOf(q) >= 0; });
    return '<div class="sx-side"><div class="sx-side-head"><input type="search" id="sx-q" placeholder="搜尋日期、聊天室或訊息" value="' + esc(cur.q) + '">' +
      '<button class="sx-new" data-sx="dcnew">新增</button></div><div class="sx-list">' + list.map(function (x) {
        var first = (x.v.steps || []).filter(function (s) { return s.text; })[0];
        var on = cur.dc && cur.dc.path === x.path && cur.dc.idx === x.idx;
        return '<button class="sx-item' + (on ? ' on' : '') + '" data-sx="dcopen" data-p="' + esc(x.path) + '" data-i="' + x.idx + '"><b>' + esc(dcLabel(x.v)) + '</b><small>' + esc(first ? first.text.slice(0, 30) : '') + '</small></button>';
      }).join('') + '</div></div>';
  }
  function dcOpen(path, idx) {
    var st = ST[cur.game], text = st.files[path].text, a = listArray(cur.game, path, text, LISTS.dayChats.path), r = elementRanges(text, a.open)[idx];
    var v = A.clone(listOf(cur.game, 'dayChats', path)[idx]);
    // steps 每一句的註解
    var so = keyIn(text, r.start, 'steps');
    if (so >= 0 && text[so] === '[') {
      var cms = elementComments(text, so);
      (v.steps || []).forEach(function (s, i) { var c = cms[i]; if (c && c.before.length) s._c = c.before; if (c && c.after.length) s._ct = c.after; });
    }
    cur.dc = { path: path, idx: idx, v: v };
    cur.steps = v.steps = v.steps || [];
    cur.sel = 0; cur.status = ''; cur.pick = {};
    render();
  }
  function dcHead() {
    var v = cur.dc.v, ex = Object.assign({}, v); ['date', 'room', 'steps', 'if'].forEach(function (k) { delete ex[k]; });
    return '<div class="sx-dchead"><label>日期<input data-dh="date" value="' + esc(v.date || '') + '" placeholder="09-15"></label>' +
      '<label>聊天室<select data-dh="room">' + roomOptions(v.room) + '</select></label>' +
      condBox('data-dh="if"', v.if) +
      (Object.keys(ex).length ? '<label>其他<input class="mono" data-dh="_extra" value="' + esc(JSON.stringify(ex)) + '"></label>' : '') + '</div>';
  }
  function dcKind(s) { return s.choices ? 'choices' : (s.text != null || s.image) ? 'msg' : (s.wait || s.typing) && s.text == null ? 'wait' : 'other'; }
  function dcWho(from) {
    var ms = membersOf(cur.dc.v.room);
    if (!from || from === 'them') return roomName(cur.dc.v.room);
    if (from === 'me') return '我';
    var m = (ms || []).filter(function (x) { return x.id === from; })[0];
    return m ? m.name : from;
  }
  function dcStepsHTML() {
    return cur.steps.map(function (s, i) {
      var k = dcKind(s), on = i === cur.sel, tag = { msg: '訊息', choices: '選項', wait: '停頓', other: '其他' }[k];
      var who = k === 'msg' ? dcWho(s.from) : k === 'choices' ? '玩家選' : '', text = k === 'msg' ? (s.text || '[照片] ' + (s.image || '')) : k === 'choices' ? s.choices.map(function (c) { return '・' + c.text + (c.reply ? '　→ ' + [].concat(c.reply).map(function (r) { return typeof r === 'string' ? r : r.text; }).join(' / ') : ''); }).join('\n') : k === 'wait' ? (s.wait || s.typing) + ' 毫秒' : lit(s).slice(0, 120);
      return '<div class="sx-step' + (on ? ' on' : '') + '"><button class="sx-step-row" data-sx="sel" data-i="' + i + '"><span class="sx-n">' + (i + 1) + '</span><span class="sx-ic k-' + (k === 'msg' ? 'text' : k) + '">' + tag + '</span>' +
        '<span class="sx-tx">' + (who ? '<b>' + esc(who) + '</b>' : '') + (s.if ? '<em>有條件</em>' : '') + '<span>' + esc(text).replace(/\n/g, '<br>') + '</span>' +
        ((s._c || []).concat(s._ct || []).length ? '<small>// ' + esc((s._c || []).concat(s._ct || []).join(' / ')) + '</small>' : '') + '</span></button>' +
        (on ? dcEditorHTML(s, i) : '') + '</div>';
    }).join('') + '<div class="sx-addrow end"><span>在最後加</span>' + dcAddButtons(cur.steps.length) + '</div>';
  }
  function dcAddButtons(at) {
    return [['msg', '訊息'], ['choices', '選項'], ['wait', '停頓'], ['other', '其他']].map(function (x) { return '<button data-sx="dcadd" data-at="' + at + '" data-t="' + x[0] + '">' + x[1] + '</button>'; }).join('');
  }
  function fromOptions(v) {
    var ms = membersOf(cur.dc.v.room);
    var opts = ms ? ms.map(function (m) { return [m.id, m.name]; }) : [['', roomName(cur.dc.v.room)]];
    return opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === (v || '') ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('');
  }
  function replyLines(c) {
    return [].concat(c.reply || []).map(function (r) { return typeof r === 'string' ? r : (r.from ? r.from + '：' : '') + r.text; }).join('\n');
  }
  function replySimple(c) { return [].concat(c.reply || []).every(function (r) { return typeof r === 'string' || (Object.keys(r).every(function (k) { return k === 'from' || k === 'text'; })); }); }
  function dcEditorHTML(s, i) {
    var k = dcKind(s), h = '<div class="sx-ed">', keep = { msg: ['from', 'text', 'image', 'typing', 'if', '_c', '_ct'], choices: ['choices', 'if', '_c', '_ct'], wait: ['wait', 'typing', 'if', '_c', '_ct'] }[k];
    if (k === 'msg') {
      h += '<div class="sx-row2"><label>誰傳的<select data-f="from">' + fromOptions(s.from) + '</select></label>' +
        '<label>「輸入中」顯示幾毫秒<input type="number" data-f="typing" value="' + esc(s.typing || '') + '" placeholder="不寫 = 照字數"></label></div>' +
        '<label>訊息<textarea data-f="text" rows="2">' + esc(s.text || '') + '</textarea></label>' +
        '<label>照片（選填）<input data-f="image" value="' + esc(s.image || '') + '" placeholder="images/…"></label>';
    } else if (k === 'choices') {
      var grp = !!membersOf(cur.dc.v.room);
      h += s.choices.map(function (c, j) {
        var ex = Object.assign({}, c); ['text', 'flag', 'if'].concat(replySimple(c) ? ['reply'] : []).forEach(function (x) { delete ex[x]; });
        return '<div class="sx-choice"><div class="sx-row2"><label>選項 ' + (j + 1) + '（玩家傳的話）<input data-c="' + j + '" data-cf="text" value="' + esc(c.text) + '"></label>' +
          '<button class="del" data-sx="delchoice" data-j="' + j + '">刪除</button></div>' +
          (replySimple(c) ? '<label>對方的回覆（一行一則' + (grp ? '；群組寫「f3：文字」= 誰回' : '') + '）<textarea data-c="' + j + '" data-cf="reply" rows="2">' + esc(replyLines(c)) + '</textarea></label>' : '') +
          '<div class="sx-row2"><label>記錄旗標<input data-c="' + j + '" data-cf="flag" value="' + esc([].concat(c.flag || []).join(', ')) + '"></label>' +
          '<label>預覽時選這個<input type="radio" name="pick' + i + '" data-sx="pick" data-j="' + j + '"' + ((cur.pick[i] || 0) === j ? ' checked' : '') + '></label></div>' +
          condBox('data-c="' + j + '" data-cf="_if"', c.if, '條件') +
          '<label>其他（效果 effects…，JSON）<textarea class="mono" data-c="' + j + '" data-cf="_json" rows="2">' + esc(Object.keys(ex).length ? JSON.stringify(ex) : '') + '</textarea></label></div>';
      }).join('') + '<button class="add-line" data-sx="addchoice">再一個選項</button>';
    } else if (k === 'wait') {
      h += '<label>停頓幾毫秒<input type="number" data-f="wait" value="' + esc(s.wait || s.typing || '') + '"></label>';
    }
    var ex2 = k === 'other' ? (function () { var o = Object.assign({}, s); delete o._c; delete o._ct; delete o.if; return o; })() : (function () { var o = {}; Object.keys(s).forEach(function (x) { if (keep.indexOf(x) < 0) o[x] = s[x]; }); return Object.keys(o).length ? o : null; })();
    if (k === 'other') h += '<label>這一步（JSON）<textarea class="mono" data-f="_all" rows="3">' + esc(JSON.stringify(ex2, null, 1)) + '</textarea></label>' + condBox('data-f="_if"', s.if);
    else h += condBox('data-f="_if"', s.if) + (ex2 ? '<details class="sx-more" open><summary>更多設定</summary><label>其他設定（JSON）<textarea class="mono" data-f="_extra" rows="2">' + esc(JSON.stringify(ex2)) + '</textarea></label></details>' : '');
    h += 
      '<div class="sx-tools"><button data-sx="up">上移</button><button data-sx="down">下移</button><button data-sx="dup">複製</button><button class="danger" data-sx="del">刪除</button></div>' +
      '<div class="sx-addrow"><span>在下面加</span>' + dcAddButtons(i + 1) + '</div></div>';
    return h;
  }
  function dcReadEditor() {
    var ed = wrap.querySelector('.sx-ed'), ok = true;
    // 上面的日期、聊天室、條件
    var hd = wrap.querySelector('.sx-dchead');
    if (hd) {
      var v = cur.dc.v;
      hd.querySelectorAll('[data-dh]').forEach(function (el) {
        var f = el.getAttribute('data-dh'), val = el.value.trim();
        if (f === 'date' || f === 'room') v[f] = val;
        else if (f === 'if') { if (!val) delete v.if; else { try { v.if = JSON.parse(val); } catch (e) { ok = false; cur.statusMsg = '條件 if 的 JSON 格式有錯'; } } }
        else if (f === '_extra') { try { var eo = JSON.parse(val || '{}'); Object.keys(v).forEach(function (x) { if (['date', 'room', 'steps', 'if'].indexOf(x) < 0) delete v[x]; }); Object.assign(v, eo); } catch (e) { ok = false; cur.statusMsg = '其他的 JSON 格式有錯'; } }
      });
    }
    if (!ed) { if (!ok) { cur.status = 'error'; paintStatus(); } return ok; }
    var s = cur.steps[cur.sel], k = dcKind(s);
    function val(f) { var el = ed.querySelector('[data-f="' + f + '"]'); return el ? el.value : undefined; }
    function json(t, label) { if (!t || !t.trim()) return undefined; try { return JSON.parse(t); } catch (e) { ok = false; cur.statusMsg = label + ' 的 JSON 格式有錯'; return undefined; } }
    if (k === 'msg') {
      var fr = val('from'); if (fr) s.from = fr; else delete s.from;
      var tx = val('text'); if (tx) s.text = tx; else delete s.text;
      var im = val('image'); if (im) s.image = im; else delete s.image;
      var ty = val('typing'); if (ty) s.typing = +ty; else delete s.typing;
      if (s.text == null && !s.image) s.text = '';
    } else if (k === 'choices') {
      var grp = !!membersOf(cur.dc.v.room);
      s.choices = s.choices.map(function (c, j) {
        function cv(f) { var el = ed.querySelector('[data-c="' + j + '"][data-cf="' + f + '"]'); return el ? el.value : null; }
        var n = { text: cv('text') };
        var rp = cv('reply');
        if (rp != null) {
          var lines = rp.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
            var m = grp && /^(f\w+|[a-z]\w*)\s*[:：]\s*(.*)$/.exec(l); return m ? { from: m[1], text: m[2] } : l;
          });
          if (lines.length) n.reply = lines;
        } else if (c.reply) n.reply = c.reply;
        var fl = (cv('flag') || '').split(/[,，\s]+/).filter(Boolean); if (fl.length) n.flag = fl.length === 1 ? fl[0] : fl;
        var ci = json(cv('_if'), '條件'); if (ci !== undefined) n.if = ci;
        var ex = json(cv('_json'), '選項 ' + (j + 1)) || {};
        Object.keys(ex).forEach(function (x) { if (!(x in n)) n[x] = ex[x]; });
        return sameOrder(n, c);
      });
    } else if (k === 'wait') { if (s.typing != null && s.wait == null) s.typing = +val('wait') || 0; else s.wait = +val('wait') || 0; }
    if (k === 'other') { var all = json(val('_all'), '這一步'), iff0 = json(val('_if'), '條件'); if (all && ok) { var old = Object.assign({}, s); delete all.if; if (iff0 !== undefined) all.if = iff0; Object.keys(s).forEach(function (x) { delete s[x]; }); Object.assign(s, sameOrder(all, old)); if (old._c) s._c = old._c; if (old._ct) s._ct = old._ct; } }
    else {
      var iff = json(val('_if'), '條件'); if (iff !== undefined) s.if = iff; else if (ok) delete s.if;
      var exs = val('_extra');
      if (exs !== undefined) { var eo2 = json(exs, '其他設定'); if (ok) { var keep = ['from', 'text', 'image', 'typing', 'wait', 'choices', 'if', '_c', '_ct']; Object.keys(s).forEach(function (x) { if (keep.indexOf(x) < 0) delete s[x]; }); if (eo2) Object.assign(s, eo2); } }
    }
    if (!ok) { cur.status = 'error'; paintStatus(); }
    return ok;
  }
  var dcTimer = null;
  function dcQueue() { clearTimeout(dcTimer); cur.status = 'editing'; paintStatus(); dcTimer = setTimeout(dcSave, 500); }
  function dcSave() {
    clearTimeout(dcTimer);
    if (!cur.dc) return;
    var dc = cur.dc, v = A.clone(dc.v);
    saving = saving.then(function () { return writeList(cur.game, 'dayChats', dc.path, { kind: 'edit', idx: dc.idx, value: v }, '每晚聊天 ' + (v.date || '')); });
  }
  function dcPaint() {
    var pos = document.getElementById('sx-pos'); if (pos) pos.textContent = (cur.sel + 1) + ' / ' + cur.steps.length;
    if (!pv || !pv.getElementById('ov')) return;
    if (pv.activeElement && pv.activeElement.closest && pv.activeElement.closest('[data-st]')) return;
    var room = cur.dc.v.room, ms = membersOf(room), K = D().kakao || {}, fr = (K.friends || []).filter(function (x) { return x.id === room; })[0] || {};
    var msgs = [], last = cur.steps.length ? Math.min(cur.sel, cur.steps.length - 1) : -1, showChoices = null;
    for (var i = 0; i <= last; i++) {
      var s = cur.steps[i];
      if (s.choices) {
        if (i === last) { showChoices = s.choices; break; }
        var c = s.choices[cur.pick[i] || 0] || s.choices[0];
        msgs.push({ from: 'me', text: c.text });
        [].concat(c.reply || []).forEach(function (r) { msgs.push(typeof r === 'string' ? { from: ms ? (ms[0] || {}).id : 'them', text: r } : { from: r.from || (ms ? (ms[0] || {}).id : 'them'), text: r.text }); });
      } else if (s.text != null || s.image) msgs.push({ from: s.from || (ms ? (ms[0] || {}).id : 'them'), text: s.text, image: s.image, st: s.text != null && !s.image ? i : null });
    }
    var nm = (D().storyText || {}).defaultName || '轉學生';
    function fillN(t) { return String(t || '').replace(/\{name\}/g, nm); }
    var out = '', url = function (p) { return p ? A.pagesOf(cur.game) + p : ''; };
    msgs.forEach(function (m, i) {
      var prev = msgs[i - 1], first = !prev || prev.from !== m.from;
      var body = m.image ? '<span class="kk-photo"><img src="' + esc(url(m.image)) + '" alt=""></span>' : '<div class="kk-bubble' + (first ? ' tail' : '') + '"' + (m.st != null ? ' data-st="' + m.st + '" contenteditable="plaintext-only" title="點一下就能直接改字"' : '') + '>' + esc(fillN(m.text)).replace(/\n/g, '<br>') + '</div>';
      if (m.from === 'me') out += '<div class="kk-msg me' + (first ? ' first' : '') + '"><span class="kk-meta"></span>' + body + '</div>';
      else {
        var who = ms ? (ms.filter(function (x) { return x.id === m.from; })[0] || { name: m.from }) : fr;
        out += '<div class="kk-msg them' + (first ? ' first' : '') + '">' + (first ? '<img class="kk-av" src="' + esc(url(who.avatar)) + '" alt="">' : '<span class="kk-av"></span>') +
          '<div class="kk-them-col">' + (first ? '<div class="kk-name">' + esc(who.name || '') + '</div>' : '') + '<div class="kk-row">' + body + '</div></div></div>';
      }
    });
    pv.getElementById('ov').innerHTML = '<div class="kk-chat"><div class="kk-chat-head"><span></span><b>' + esc(roomName(room)) + (ms ? '<em class="kk-count">' + (ms.length + 1) + '</em>' : '') + '</b></div>' +
      '<div class="kk-msgs" id="kk-msgs">' + out + '</div>' +
      '<div class="kk-choices' + (showChoices ? ' show' : '') + '">' + (showChoices || []).map(function (c) { return '<button type="button" class="kk-choice">' + esc(fillN(c.text)) + '</button>'; }).join('') + '</div>' +
      '<form class="kk-input"><label class="kk-field"><input placeholder="' + (showChoices ? '選擇要回覆的內容' : '輸入訊息') + '" readonly></label><button type="button" class="kk-send">' + ((window.SORT_ICONS || {}).kk || {}).send + '</button></form></div>';
    var box = pv.getElementById('kk-msgs'); box.scrollTop = box.scrollHeight;
  }
  function dcNew() {
    A.ask('新的每晚聊天', [
      { key: 'date', label: '日期（月-日，例如 09-15）', value: '' },
      { key: 'room', label: '聊天室', type: 'select', value: '', options: ((D().kakao || {}).friends || []).concat((D().kakao || {}).groups || []).map(function (r) { return [r.id, r.name || '聊天室']; }) }
    ], '新增').then(function (v) {
      if (!v) return;
      if (!/^\d{2}-\d{2}$/.test(v.date.trim())) { A.toast('日期請寫「09-15」這樣'); return; }
      var path = fileForDate(cur.game, 'dayChats', v.date.trim()), arr = listOf(cur.game, 'dayChats', path), idx = insertIndex('dayChats', arr, v.date.trim());
      var value = { date: v.date.trim(), room: v.room, steps: [{ text: '' }] };
      writeList(cur.game, 'dayChats', path, { kind: 'add', idx: idx, value: value }, '每晚聊天 ' + value.date).then(function (ok) {
        if (!ok) { A.toast(cur.statusMsg || '沒有新增', 4000); return; }
        dcOpen(path, idx);
      });
    });
  }


  /* ---------------- 說明書用：從遊戲整理出來的參考（只讀） ---------------- */
  var REL_KEYS = ['aff', 'pair', 'awake', 'lover', 'notLover', 'couple', 'notCouple', 'allAwake', 'pairTop', 'awakened', 'notAwakened'];
  function relWho(c) {   // 條件裡跟好感度、關係、覺醒有關的成員；沒有 = null
    var who = {}, hit = false;
    (function walk(o) {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) { o.forEach(walk); return; }
      REL_KEYS.forEach(function (k) {
        if (o[k] == null) return; hit = true; var v = o[k];
        if (k === 'aff' || k === 'awake') Object.keys(v).forEach(function (m) { who[m] = 1; });
        else if (k === 'pair') Object.keys(v).forEach(function (pr) { pr.split('-').forEach(function (m) { who[m] = 1; }); });
        else if (k === 'pairTop') [].concat(v).forEach(function (pr) { String(pr).split('-').forEach(function (m) { who[m] = 1; }); });
        else if (k === 'allAwake') who.all = 1;
        else [].concat(v).forEach(function (x) { String(x).split('-').forEach(function (m) { who[m] = 1; }); });
      });
      if (o.any) walk(o.any); if (o.not) walk(o.not);
    })(typeof c === 'object' ? c : null);
    return hit ? Object.keys(who) : null;
  }
  function refs(game) {
    return Promise.resolve(load(game)).then(function () {
      var st = ST[game]; if (!st || st.state !== 'ready') return null;
      return inG(game, function () {
        var site = st.data.site || {}, out = { romance: site.romance || baseOf(game).romance || {}, bond: ((site.plan || baseOf(game).plan || {}).bond) || null, plan: site.plan || baseOf(game).plan || {}, gameCfg: site.game || baseOf(game).game || {}, cast: site.cast || baseOf(game).cast || [], conds: [], clues: {} };
        function add(c, where, go) { var w = relWho(c); if (w) out.conds.push({ who: w, where: where, sum: condSummary(c), go: go || '' }); }
        Object.keys(st.scenes).forEach(function (k) {
          var t = sceneMeta(k).title;
          (st.files[st.scenes[k]].parts.scenes[k] || []).forEach(function (s, i) {
            if (!s) return;
            add(s.if, '劇情「' + t.replace(/^「|」$/g, '') + '」第 ' + (i + 1) + ' 句', 'scene:' + k + ':' + i);
            (s.choices || []).forEach(function (ch) { add(ch.if, '劇情「' + t.replace(/^「|」$/g, '') + '」的選項「' + short(fill(ch.text || ''), 12) + '」', 'scene:' + k + ':' + i); });
          });
        });
        (kkSegs(game) || []).forEach(function (sg) { add(sg.cond, 'KakaoTalk ' + roomName(sg.room) + '・' + sg.label.replace(/^劇情/, ''), 'chat:' + sg.room + ':' + (sg.md ? isoOfMd(game, sg.md) : '')); });
        A.working(game).forEach(function (it) { add((it.raw || {}).if, A.itemLabel ? A.itemLabel(game, it) : '手機內容', 'item:' + it.id); });
        var SEC = { plan: '日程安排', profiles: '人物資訊', calendar: '行事曆', endings: '結局', phone: '手機', bond: '感情線' };
        Object.keys(site).forEach(function (sec) {
          if (sec === 'kakao' || sec === 'clues' || sec === 'romance') return;
          (function walk(o, depth) {
            if (!o || typeof o !== 'object' || depth > 8) return;
            if (Array.isArray(o)) { o.forEach(function (x) { walk(x, depth + 1); }); return; }
            if (o.if) add(o.if, (SEC[sec] || '遊戲設定') + (o.title || o.label || o.text || o.name ? '「' + short(fill(String(o.title || o.label || o.text || o.name)), 14) + '」' : ''));
            Object.keys(o).forEach(function (x) { if (x !== 'if') walk(o[x], depth + 1); });
          })(site[sec], 0);
        });
        // 好感度、關係：選項取最多的、其他加起來 → 每位成員的上限，記下從哪裡來
        function gainOf(o, depth) {
          var g = { aff: {}, pair: {} };
          if (!o || typeof o !== 'object' || depth > 10) return g;
          function addTo(x) { ['aff', 'pair'].forEach(function (t) { Object.keys(x[t]).forEach(function (m) { g[t][m] = (g[t][m] || 0) + x[t][m]; }); }); }
          if (Array.isArray(o)) { o.forEach(function (x) { addTo(gainOf(x, depth + 1)); }); return g; }
          if (o.effects && typeof o.effects === 'object') ['aff', 'pair'].forEach(function (t) { Object.keys(o.effects[t] || {}).forEach(function (m) { var v = +o.effects[t][m]; if (v > 0) g[t][m] = (g[t][m] || 0) + v; }); });
          Object.keys(o).forEach(function (x) {
            if (x === 'effects' || x === 'if') return;
            if (x === 'choices' && Array.isArray(o.choices)) {
              var mx = { aff: {}, pair: {} };
              o.choices.forEach(function (c) { var cg = gainOf(c, depth + 1); ['aff', 'pair'].forEach(function (t) { Object.keys(cg[t]).forEach(function (m) { mx[t][m] = Math.max(mx[t][m] || 0, cg[t][m]); }); }); });
              addTo(mx); return;
            }
            if (typeof o[x] === 'object') addTo(gainOf(o[x], depth + 1));
          });
          return g;
        }
        var gains = { aff: {}, pair: {}, extra: [] };
        function addGain(g, where, go) {
          ['aff', 'pair'].forEach(function (t) { Object.keys(g[t]).forEach(function (m) { var e = gains[t][m] = gains[t][m] || { max: 0, src: [] }; e.max += g[t][m]; e.src.push({ where: where, go: go || '', n: g[t][m] }); }); });
        }
        Object.keys(st.scenes).forEach(function (k) { addGain(gainOf(st.files[st.scenes[k]].parts.scenes[k], 0), '劇情「' + sceneMeta(k).title.replace(/^「|」$/g, '') + '」', 'scene:' + k + ':0'); });
        (kkSegs(game) || []).forEach(function (sg) { addGain(gainOf(sg.steps, 0), 'KakaoTalk ' + roomName(sg.room) + '・' + sg.label.replace(/^劇情/, ''), 'chat:' + sg.room + ':' + (sg.md ? isoOfMd(game, sg.md) : '')); });
        A.working(game).forEach(function (it) { addGain(gainOf(it.raw || {}, 0), A.itemLabel ? A.itemLabel(game, it) : '手機內容', 'item:' + it.id); });
        var plan = site.plan || baseOf(game).plan || {};
        gains.extra.push('每次在日程遇到 +' + (plan.meetGain != null ? plan.meetGain : 1));
        if (plan.random) gains.extra.push('隨機劇情 +' + (plan.random.bonus != null ? plan.random.bonus : 1));
        if (plan.gift) gains.extra.push('14 日送禮 +' + (plan.gift.aff || 0));
        gains.extra.push('生日許願');
        out.gains = gains;
        // 覺醒線索：放在哪裡（玩家看到就算找到）、找到之後會發生什麼、找到後的劇情寫了沒
        var cl = {}, after = {};
        function put(k, pl) { if (A.isClue(game, k)) (cl[k] = cl[k] || []).push(pl); }
        A.working(game).forEach(function (it) {
          var lab = A.itemLabel ? A.itemLabel(game, it) : '手機內容';
          if ((it.raw || {}).clue) put(it.raw.clue, { kind: 'item', id: it.id, label: lab, md: mdOf(it.fromISO || it.dateISO), go: 'item:' + it.id });
          (it.messages || []).forEach(function (m, mi) { if ((m.raw || {}).clue) put(m.raw.clue, { kind: 'msg', id: it.id, mi: mi, label: 'KakaoTalk ' + roomName(it.room) + '「' + short(m.text || '（照片）', 14) + '」', md: mdOf(it.dateISO), go: 'chat:' + it.room + ':' + (it.dateISO || '') }); });
        });
        // 遊戲原本的設定（data.js、劇情檔）裡寫的 clue
        var ord = {};
        function walkBase(o, path, ctx, depth) {
          if (!o || typeof o !== 'object' || depth > 9) return;
          if (Array.isArray(o)) { o.forEach(function (x, i) { walkBase(x, path, Object.assign({}, ctx, { jp: (ctx.jp || []).concat(i) }), depth + 1); }); return; }
          var c2 = Object.assign({}, ctx);
          if (c2.sec === 'kakao' && o.id && o.name && !c2.room) c2.room = o.id; if (Array.isArray(o.keywords)) c2.kw = o.keywords; if (o.username) c2.who = '@' + o.username; if (o.handle) c2.who = '@' + o.handle; if (o.room) c2.room = o.room; if (o.date) c2.date = o.date;
          if (typeof o.clue === 'string') {
            var k = o.clue, n = ord[path + '|' + k] = (ord[path + '|' + k] || 0) + 1, sec = c2.sec, txt = short(fill(String(o.title || o.text || o.caption || '')), 14);
            var ks = c2.keys || [];
            if (ks.indexOf('calendar') >= 0) sec = 'calendar'; else if (sec === 'instagram') sec = 'ig'; else if (sec === 'dayChats') sec = 'dc';
            var lab = sec === 'calendar' ? '主畫面行事曆「' + txt + '」' : sec === 'dc' ? 'KakaoTalk 每晚聊天' + (c2.room ? ' ' + roomName(c2.room) : '') + '「' + txt + '」' : sec === 'ig' ? 'IG ' + (c2.who || '') + (c2.bio ? ' 的簡介' : '') + (txt ? '「' + txt + '」' : '') : sec === 'x' ? 'X ' + (c2.who || '') + '「' + txt + '」'
              : c2.room && c2.kw ? 'KakaoTalk ' + roomName(c2.room) + '：玩家提到「' + c2.kw.join('／') + '」時的回覆' : sec === 'photos' ? '相簿的照片' : sec === 'notes' ? '備忘錄「' + txt + '」' : c2.room ? 'KakaoTalk ' + roomName(c2.room) + '「' + txt + '」' : (txt ? '「' + txt + '」' : '遊戲設定');
            // 日期：from（從哪天起看得到）或 if.date（即時訊息）；data.js 裡的才能在說明書改
            var ifd = o.if && typeof o.if === 'object' && !Array.isArray(o.if) && o.if.date, dk = o.from != null ? 'from' : typeof ifd === 'string' ? 'ifdate' : sec === 'calendar' || sec === 'ig' || sec === 'x' ? 'from' : '';
            put(k, { kind: 'base', path: path, n: n, label: lab, md: mdOf(o.from) || mdOf(c2.date) || mdOf(o.if && (Array.isArray(o.if.date) ? o.if.date[0] : o.if.date)), go: c2.room ? 'chat:' + c2.room + ':' : '', fixed: true,
              jp: path === 'js/data.js' && dk ? c2.jp || [] : null, dk: dk, evDate: sec === 'calendar' ? o.date : '' });
          }
          Object.keys(o).forEach(function (x) { if (x !== 'clues' && x !== 'if') { var c3 = Object.assign({}, c2, { keys: (c2.keys || []).concat(isNaN(+x) ? [x] : []), jp: (c2.jp || []).concat(x) }); if (depth === 0) c3.sec = x; if (x === 'bio') c3.bio = true; walkBase(o[x], path, c3, depth + 1); } });
        }
        walkBase(site, 'js/data.js', {}, 0);
        st.order.forEach(function (pth) { var pt = st.files[pth].parts || {}; walkBase({ dayChats: pt.dayChats || [], scenes: pt.scenes || {} }, pth, {}, 0); });
        Object.keys(site.clues || {}).forEach(function (k) {
          var c = site.clues[k], a = after[k] = [];
          if (c.chat && c.chat.room) a.push({ label: 'KakaoTalk ' + roomName(c.chat.room) + ' 傳來訊息', go: 'chat:' + c.chat.room + ':' + (clueDate(game, k) ? isoOfMd(game, clueDate(game, k)) : '') });
          if (c.comment) a.push({ label: '收到留言', go: '' });
          if (c.onReply) { put(k, { kind: 'reply', label: '玩家在 KakaoTalk ' + roomName(c.onReply) + ' 主動回話', md: '', go: 'chat:' + c.onReply + ':', fixed: true, noDel: true }); }
        });
        Object.keys(cl).concat(Object.keys(after), Object.keys(st.scenes).map(function (k) { var m = /^awake_(.+_\d+)$/.exec(k); return m && m[1]; }).filter(Boolean)).forEach(function (k) {
          if (out.clues[k] || !A.isClue(game, k)) return;
          var sk = 'awake_' + k, steps = st.scenes[sk] ? st.files[st.scenes[sk]].parts.scenes[sk] || [] : null;
          out.clues[k] = { name: clueName(k), date: clueDate(game, k), places: cl[k] || [], after: after[k] || [], scene: steps ? { lines: steps.filter(function (x) { return x && x.text; }).length, go: 'scene:' + sk + ':0' } : null };
        });
        return out;
      });
    });
  }
  /* ---------------- 主線排程 ---------------- */
  function schSaveRow(tr) {
    var p = tr.dataset.p, i = +tr.dataset.i, v = A.clone(listOf(cur.game, 'story', p)[i]), ok = true;
    tr.querySelectorAll('[data-sf]').forEach(function (el) {
      var f = el.dataset.sf, val = el.value.trim();
      if (f === '_extra') { try { var eo = val ? JSON.parse(val) : {}; Object.keys(v).forEach(function (k) { if (['date', 'phase', 'scene', 'activity'].indexOf(k) < 0) delete v[k]; }); Object.assign(v, eo); } catch (e) { ok = false; } }
      else if (val) v[f] = val; else delete v[f];
    });
    if (!ok) { cur.status = 'error'; cur.statusMsg = '其他的 JSON 格式有錯'; paintStatus(); return; }
    saving = saving.then(function () { return writeList(cur.game, 'story', p, { kind: 'edit', idx: i, value: v }, '排程 ' + (v.date || '')); }).then(function (ok2) { if (ok2) render(); });
  }

  /* =========================================================
   * 月曆：每天有什麼（主線劇情、節日、每晚聊天、即時訊息、覺醒線索、貼文…），點一天看清單、排主線劇情
   * ========================================================= */
  function isoOfMd(game, md) {
    var s = String((baseOf(game).game || {}).startDate || '2025-09-01'), sy = +s.slice(0, 4), sm = +s.slice(5, 7), m = /^(\d{1,2})-(\d{1,2})$/.exec(md || '');
    return m ? (+m[1] >= sm ? sy : sy + 1) + '-' + A.pad(+m[1]) + '-' + A.pad(+m[2]) : '';
  }
  var PH_NAME = { morning: '早上', afterschool: '放學', night: '晚上' };
  function calEvents(game) {
    var st = ST[game], ev = {};
    function add(iso, x) { if (!iso) return; (ev[iso] = ev[iso] || []).push(x); }
    st.order.forEach(function (p) {
      listOf(game, 'story', p).forEach(function (v, i) { add(isoOfMd(game, v.date), { t: 'story', label: (v.scene && ST[game].scenes[v.scene] ? short(firstLine(ST[game].files[ST[game].scenes[v.scene]].parts.scenes[v.scene]), 20) || '（還沒有台詞）' : '（找不到這段劇情）'), scene: v.scene, p: p, i: i, ord: { morning: 0, afterschool: 1, night: 2 }[v.phase] || 0 }); });
    });
    // 主畫面行事曆的行程（只算寫了某一天的；每年、每月、每週重複的不放進月曆）
    (((((baseOf(game).home || {}).calendar) || {}).events) || []).forEach(function (e, ei) {
      var d = String(e.date || ''), iso = /^\d{4}-\d{1,2}-\d{1,2}$/.test(d) ? d.replace(/-(\d)(?=-|$)/g, '-0$1') : /^\d{1,2}-\d{1,2}$/.test(d) ? isoOfMd(game, d.replace(/^(\d)-/, '0$1-').replace(/-(\d)$/, '-0$1')) : '';
      if (iso) add(iso, { t: 'evt', label: (e.title || '行程') + (e.clue ? '（覺醒線索）' : ''), ei: ei, ord: 1 });
      // 行事曆更新：寫了 from 的行程 = 那天起才出現在玩家的行事曆上 → 在那天也列出來
      var fi = e.from ? isoOfMd(game, mdOf(e.from)) : '';
      if (fi && fi !== iso) add(fi, { t: 'calnew', label: '加上「' + (e.title || '行程') + '」' + (iso ? '（' + (+iso.slice(5, 7)) + '/' + (+iso.slice(8)) + ' 的行程）' : '') + (e.clue ? '（覺醒線索）' : ''), ei: ei, ord: 1 });
    });
    (((baseOf(game).plan || {}).holidays) || []).forEach(function (h, hi) { add(isoOfMd(game, mdOf(h.date)), { t: 'hol', label: (h.title || '節日'), scene: h.scene, hi: hi, ord: 0 }); });
    (kkSegs(game) || []).forEach(function (s) {
      if (!s.md) return;
      var first = s.steps.filter(function (x) { return x.text != null; })[0] || (s.steps[0] || {}).choices && { text: s.steps[0].choices[0].text } || {};
      add(isoOfMd(game, s.md), { t: s.type === 'dc' ? 'dc' : s.type === 'live' ? 'live' : s.type === 'clue' ? 'clue' : 'scene', label: roomName(s.room) + '｜' + String(first.text || '').slice(0, 24), room: s.room, clue: s.clue, ord: 3, seg: s.type === 'dc' ? { t: 'dc', path: s.path, idx: s.idx } : s.type === 'live' ? { t: 'live', idx: s.idx } : null });
    });
    A.working(game).forEach(function (it) {
      // 放在玩家看到的那天：有寫「出現日期」照它；沒寫 = 內容上的日期（和遊戲一樣）
      var f = it.from || (it.raw || {}).from || (it.fromISO ? String(it.fromISO).slice(5) : ''), at = f ? isoOfMd(game, mdOf(f)) : it.dateISO;
      if (!at) return;
      var t = it.app === 'photos' ? 'photo' : it.app === 'notes' ? 'note' : 'post';
      var name = { ig: 'IG', x: 'X', photos: '', notes: '' }[it.app], n = (it.images || []).length;
      var txt = String(it.text || '').split('\n')[0].slice(0, 24) || (t === 'photo' ? (n > 1 ? n + ' 張照片' : '照片') : '');
      var other = it.dateISO && it.dateISO !== at ? '（' + (+it.dateISO.slice(5, 7)) + '/' + (+it.dateISO.slice(8)) + (t === 'note' ? ' 寫的' : t === 'photo' ? ' 拍的' : ' 發的') + '）' : '';
      add(at, { t: t, label: (name == null ? it.app : name ? name + (it.account ? ' @' + it.account : '') + '｜' : '') + txt + other, id: it.id, ord: 5, n: Math.max(1, n) });
    });
    // 同一天好幾筆相簿：合成一行「新增 N 張照片」，點開才列出來
    Object.keys(ev).forEach(function (d) {
      var ph = ev[d].filter(function (x) { return x.t === 'photo'; });
      if (ph.length < 2) return;
      var tot = ph.reduce(function (a, x) { return a + (x.n || 1); }, 0);
      ev[d] = ev[d].filter(function (x) { return x.t !== 'photo'; }).concat([{ t: 'photo', label: '新增 ' + tot + ' 張照片', grp: ph, ord: 5 }]);
    });
    return ev;
  }
  /* ---- 一天的播放順序：和遊戲 js/plan.js 的 dayItems 同一套（主線、節日、生日、送禮、每晚聊天、日程、愛情線／CP）----
   *   排過的存在 data.js 的 plan.dayOrder：{ "09-08": ["chat:t", "story:a0908", …] }；沒排過 = 預設順序 */
  function dayOrderItems(game, iso) {
    var md = iso.slice(5), st = ST[game], base = baseOf(game), plan = base.plan || {}, out = [];
    var dt = new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8)), wd = dt.getDay();
    var hols = (plan.holidays || []).filter(function (h) { return mdOf(h.date) === md; });
    if (dt.getDate() === 14 && !hols.length) out.push({ key: 'gift', tag: '送禮', label: '14 日送禮（選一個人送禮物）' });
    var sts = [], forced = false;
    st.order.forEach(function (p) { listOf(game, 'story', p).forEach(function (v) { if (mdOf(v.date) === md) sts.push(v); }); });
    sts.map(function (v, i) { return { v: v, i: i }; }).sort(function (a, b) { return ((a.v.phase || 'morning') === 'morning' ? 0 : 1) - ((b.v.phase || 'morning') === 'morning' ? 0 : 1) || a.i - b.i; }).forEach(function (x) {
      var v = x.v; if (v.activity) forced = true;
      out.push({ key: 'story:' + v.scene, tag: '主線', label: v.scene && st.scenes[v.scene] ? short(firstLine(st.files[st.scenes[v.scene]].parts.scenes[v.scene]), 22) || '（還沒有台詞）' : '（找不到這段劇情）', scene: v.scene });
    });
    if (!forced && wd !== 0) out.push({ key: 'activity', tag: '日程', label: '玩家排的日程（那天去哪的一句話、日程劇情）', soft: true });
    hols.forEach(function (h) { out.push({ key: 'holiday:' + (h.scene || h.date), tag: '節日', label: h.title || '節日', scene: h.scene }); });
    (base.cast || []).forEach(function (c) { if (c.birthday && mdOf(c.birthday) === md) out.push({ key: 'bday:' + c.id, tag: '生日', label: (c.short || c.name) + '的生日', scene: 'birthday_' + c.id }); });
    out.push({ key: 'bond', tag: '愛情線', label: '愛情線／CP 線（好感夠才會有）', soft: true });
    // data.js 自己的每晚聊天（base 已經併了劇情檔的，會重複，所以用 data.js 本身那份）＋各劇情檔的
    var dsite = (st.data && st.data.site) || null, chats = ((((dsite || base).kakao || {}).dayChats) || []).slice();
    if (!dsite) { var inFiles = {}; st.order.forEach(function (p) { ((st.files[p].parts || {}).dayChats || []).forEach(function (v) { inFiles[JSON.stringify(v)] = 1; }); }); chats = chats.filter(function (v) { return !inFiles[JSON.stringify(v)]; }); }
    st.order.forEach(function (p) { ((st.files[p].parts || {}).dayChats || []).forEach(function (v) { chats.push(v); }); });
    chats.filter(function (v) { return mdOf(v.date) === md; }).forEach(function (v) {
      var f = (v.steps || []).filter(function (x) { return x.text != null; })[0] || {};
      out.push({ key: 'chat:' + (v.id || v.date), tag: '聊天', label: roomName(v.room) + '｜' + String(f.text || '').slice(0, 20), room: v.room });
    });
    var want = ((plan.dayOrder || {})[md]) || null;
    if (!want || !want.length) return { list: out, custom: false };
    var byKey = {}; out.forEach(function (x) { byKey[x.key] = x; });
    var res = want.filter(function (k) { return byKey[k]; }).map(function (k) { return byKey[k]; });
    out.forEach(function (x, n) {
      if (res.indexOf(x) >= 0) return;
      var at = 0; for (var j = n - 1; j >= 0; j--) { var q = res.indexOf(out[j]); if (q >= 0) { at = q + 1; break; } }
      res.splice(at, 0, x);
    });
    return { list: res, custom: true };
  }
  function dayOrderHTML(game, iso) {
    var r = dayOrderItems(game, iso), hard = r.list.filter(function (x) { return !x.soft; });
    if (!hard.length || r.list.length < 2) return '';
    return '<div class="cal-ord"><div class="cal-ord-h"><b>這天的播放順序</b><small>按住右邊的 ≡ 拖曳</small>' +
      (r.custom ? '<button class="sx-link" data-sx="calordreset" data-d="' + iso + '">恢復預設</button>' : '') + '</div>' +
      '<div class="cal-ord-list" data-d="' + iso + '">' + r.list.map(function (x, n) {
        return '<div class="cal-ord-row' + (x.soft ? ' soft' : '') + '" data-k="' + esc(x.key) + '"><em>' + (n + 1) + '</em><i class="cal-tag t-' + ({ 主線: 'story', 節日: 'hol', 聊天: 'dc', 生日: 'hol', 送禮: 'evt', 日程: 'evt', 愛情線: 'live' }[x.tag] || 'evt') + '">' + esc(x.tag) + '</i><span>' + esc(x.label) + '</span><b class="cal-ord-grip" aria-label="拖曳">≡</b></div>';
      }).join('') + '</div></div>';
  }
  function saveDayOrder(game, md, keys) {
    var plan = (((ST[game].data || {}).site) || {}).plan || {}, cur0 = A.clone(plan.dayOrder || {});
    if (keys) cur0[md] = keys; else delete cur0[md];
    var o = {}; Object.keys(cur0).sort().forEach(function (k) { o[k] = cur0[k]; });
    return setData(game, [{ path: ['plan', 'dayOrder'], value: o, pretty: true }], '一天的順序 ' + md);
  }
  // 拖曳：按住 ≡ 上下拖（手機、電腦都可以）；放開就存成草稿
  (function () {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    var drag = null;
    document.addEventListener('pointerdown', function (e) {
      var g = e.target.closest && e.target.closest('.cal-ord-grip'); if (!g) return;
      var row = g.closest('.cal-ord-row'), box = row.parentNode; e.preventDefault();
      drag = { row: row, box: box, y0: e.clientY, from: [].indexOf.call(box.children, row), to: -1 };
      drag.to = drag.from; row.classList.add('dragging');
      try { g.setPointerCapture(e.pointerId); } catch (er) {}
    });
    document.addEventListener('pointermove', function (e) {
      if (!drag) return; e.preventDefault();
      var y = e.clientY, others = [].filter.call(drag.box.children, function (el) { return el !== drag.row; });
      drag.row.style.transform = 'translateY(' + (y - drag.y0) + 'px)';
      others.forEach(function (el) { el.classList.remove('drop-before', 'drop-after'); });
      var to = 0; others.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top + r.height / 2 < y) to++; });
      drag.to = to;
      if (to !== drag.from) { if (to < others.length) others[to].classList.add('drop-before'); else others[others.length - 1].classList.add('drop-after'); }
    }, { passive: false });
    function end() {
      if (!drag) return;
      var d = drag; drag = null;
      d.row.classList.remove('dragging'); d.row.style.transform = '';
      [].forEach.call(d.box.children, function (el) { el.classList.remove('drop-before', 'drop-after'); });
      if (d.to === d.from) return;
      var keys = [].map.call(d.box.children, function (el) { return el.dataset.k; }), k = keys.splice(d.from, 1)[0];
      keys.splice(d.to, 0, k);
      var iso = d.box.dataset.d;
      saveDayOrder(cur.game, iso.slice(5), keys).then(function (ok) { if (ok) { render(); A.toast('換好順序了（草稿）'); } else A.toast(cur.statusMsg || '沒有存成功', 4000); });
    }
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
  })();
  /* ---- 月曆拖曳改日期：按住 ⠿ 拖到上面月曆的另一天（主線、節日、行程、每晚聊天、即時訊息、貼文、相簿、備忘錄） ---- */
  function calMoveRef(x) {
    if (x.t === 'story') return { k: 'story', p: x.p, i: x.i };
    if (x.t === 'hol') return { k: 'hol', hi: x.hi };
    if (x.t === 'evt') return { k: 'evt', ei: x.ei };
    if (x.id) return { k: 'item', id: x.id };
    if (x.seg && x.seg.t === 'dc') return { k: 'dc', p: x.seg.path, i: x.seg.idx };
    if (x.seg && x.seg.t === 'live') { var v = ((((ST[cur.game].data || {}).site || {}).kakao || {}).live || [])[x.seg.idx], c = v && v.if; if (c && typeof c === 'object' && !Array.isArray(c) && typeof c.date === 'string') return { k: 'live', i: x.seg.idx }; }
    return null;
  }
  // 複製一天：主線排程＋每晚聊天（data.js 本身的每晚聊天也算，複製進劇情檔）
  function dayCopySrc(game, md) {
    var st = ST[game], out = [];
    st.order.forEach(function (p) {
      listOf(game, 'story', p).forEach(function (e) { if (e.date === md) out.push({ list: 'story', v: e }); });
      listOf(game, 'dayChats', p).forEach(function (e) { if (mdOf(e.date) === md) out.push({ list: 'dayChats', v: e }); });
    });
    ((((st.data || {}).site || {}).kakao || {}).dayChats || []).forEach(function (e) { if (mdOf(e.date) === md) out.push({ list: 'dayChats', v: e }); });
    return out;
  }
  function dayCopy(game, src, md) {
    var n = 0;
    return src.reduce(function (pr, x) {
      return pr.then(function (ok) {
        if (ok === false) return false;
        var v = A.clone(x.v); v.date = md; if (x.list === 'story') delete v.phase;
        var np = fileForDate(game, x.list, md);
        return writeList(game, x.list, np, { kind: 'add', idx: insertIndex(x.list, listOf(game, x.list, np), md), value: v }, (x.list === 'story' ? '排程 ' : '每晚聊天 ') + md).then(function (r) { if (r) n++; return r; });
      });
    }, Promise.resolve(true)).then(function () { if (!n) A.toast(cur.statusMsg || '沒有複製成功', 4000); return n; });
  }
  function calMoveTo(game, r, iso) {
    var md = iso.slice(5), nice = (+md.slice(0, 2)) + '/' + (+md.slice(3)), done = function (ok) { if (ok) { cur.calDay = iso; cur.calMonth = iso.slice(0, 7); render(); A.toast('改到 ' + nice + ' 了（草稿）'); } else A.toast(cur.statusMsg || '沒有改成功', 4000); return ok; };
    var site = (ST[game].data || {}).site || {};
    if (r.k === 'story') {
      var e = listOf(game, 'story', r.p)[r.i]; if (!e || e.date === md) return Promise.resolve(false);
      var ne = A.clone(e); ne.date = md; delete ne.phase;
      return writeList(game, 'story', r.p, { kind: 'remove', idx: r.i }, '排程 ' + e.date).then(function (ok1) {
        if (!ok1) return done(false);
        var np = fileForDate(game, 'story', md);
        return writeList(game, 'story', np, { kind: 'add', idx: insertIndex('story', listOf(game, 'story', np), md), value: ne }, '排程 ' + md).then(done);
      });
    }
    if (r.k === 'dc') {
      var c0 = listOf(game, 'dayChats', r.p)[r.i]; if (!c0 || mdOf(c0.date) === md) return Promise.resolve(false);
      var nc = A.clone(c0); nc.date = md;
      return writeList(game, 'dayChats', r.p, { kind: 'remove', idx: r.i }, '每晚聊天 ' + c0.date).then(function (ok1) {
        if (!ok1) return done(false);
        var np = fileForDate(game, 'dayChats', md);
        return writeList(game, 'dayChats', np, { kind: 'add', idx: insertIndex('dayChats', listOf(game, 'dayChats', np), md), value: nc }, '每晚聊天 ' + md).then(done);
      });
    }
    if (r.k === 'live') {
      var lv = A.clone(((site.kakao || {}).live || [])[r.i]); if (!lv) return Promise.resolve(false);
      lv.if = Object.assign({}, lv.if, { date: md });
      return writeList(game, 'live', 'js/data.js', { kind: 'edit', idx: r.i, value: lv }, '即時訊息').then(done);
    }
    if (r.k === 'hol') {
      var h = (((site.plan || {}).holidays) || [])[r.hi]; if (!h) return Promise.resolve(false);
      return setData(game, [{ path: ['plan', 'holidays', r.hi], value: Object.assign({}, h, { date: md }) }], '節日「' + (h.title || '') + '」').then(done);
    }
    if (r.k === 'evt') {
      var ev = ((((site.home || {}).calendar) || {}).events || [])[r.ei]; if (!ev) return Promise.resolve(false);
      var d0 = String(ev.date || ''), ne2 = Object.assign({}, ev, { date: /^\d{4}-/.test(d0) ? iso : md });
      return setData(game, [{ path: ['home', 'calendar', 'events', r.ei], value: ne2 }], '主畫面行事曆「' + (ev.title || '') + '」').then(done);
    }
    if (r.k === 'item') {
      var it = A.working(game).filter(function (y) { return y.id === r.id; })[0]; if (!it) return Promise.resolve(false);
      var o = A.clone(it);
      // 和月曆放的位置同一套：有「出現日期」改它（內容上的日期不動），沒有就改內容日期
      var hasFrom = o.from || (o.raw || {}).from || o.fromISO;
      if (o.from) o.from = md;
      if ((o.raw || {}).from) o.raw = Object.assign({}, o.raw, { from: md });
      if (o.fromISO) o.fromISO = iso;
      if (!hasFrom) o.dateISO = iso;
      A.updateItem(game, o); return Promise.resolve(done(true));
    }
    return Promise.resolve(false);
  }
  (function () {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    var mv = null;
    function cellAt(x, y) { var el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('.cal-d[data-d]') : null; }
    document.addEventListener('pointerdown', function (e) {
      var g = e.target.closest && e.target.closest('.cal-mv'); if (!g) return;
      var row = g.closest('[data-mv]'); if (!row) return;
      e.preventDefault();
      var gh = document.createElement('div'); gh.className = 'cal-ghost'; gh.textContent = row.textContent.replace('⠿', '').slice(0, 30);
      document.body.appendChild(gh);
      mv = { row: row, ref: JSON.parse(row.dataset.mv), gh: gh, cell: null };
      row.classList.add('dragging'); document.body.classList.add('cal-moving');
      try { g.setPointerCapture(e.pointerId); } catch (er) {}
      gh.style.left = e.clientX + 'px'; gh.style.top = e.clientY + 'px';
    });
    document.addEventListener('pointermove', function (e) {
      if (!mv) return; e.preventDefault();
      mv.gh.style.left = e.clientX + 'px'; mv.gh.style.top = e.clientY + 'px';
      // 拖到上緣：月曆往上捲（清單很長、月曆捲出畫面時）
      var sc = mv.sc || (mv.sc = (function (el) { while (el && el !== document.body) { var o = getComputedStyle(el).overflowY; if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight) return el; el = el.parentElement; } return document.scrollingElement; })(mv.row.parentElement));
      var top = sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top;
      if (e.clientY < top + 60) sc.scrollTop -= 14;
      var c = cellAt(e.clientX, e.clientY);
      if (c !== mv.cell) { if (mv.cell) mv.cell.classList.remove('drop'); mv.cell = c; if (c) c.classList.add('drop'); }
    }, { passive: false });
    function end(e) {
      if (!mv) return;
      var m = mv; mv = null;
      m.gh.remove(); m.row.classList.remove('dragging'); document.body.classList.remove('cal-moving');
      if (m.cell) m.cell.classList.remove('drop');
      if (!e || e.type === 'pointercancel' || !m.cell) { if (m.row && !m.cell) A.toast('拖到上面月曆的某一天放開，就會改到那天'); return; }
      if (m.cell.dataset.d === cur.calDay) return;
      calMoveTo(cur.game, m.ref, m.cell.dataset.d);
    }
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
  })();
  var CAL_PRI = { story: 1, hol: 2, evt: 3, dc: 4, live: 4, scene: 4, clue: 5 };
  var CAL_TAGS = { evt: '行程', story: '主線', hol: '節日', dc: '聊天', live: '訊息', clue: '線索', scene: '劇情聊天', post: '貼文', photo: '相簿', note: '備忘錄', calnew: '行事曆' };
  function calHTML() {
    var game = cur.game, ev = calEvents(game), start = String((D().game || {}).startDate || '2025-09-01');
    var pvd = (A.LS.get('preview_' + game, null) || {}).date;
    var ym = cur.calMonth || (pvd || start).slice(0, 7), y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    var first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate(), sel = cur.calDay;
    var h = '<div class="cal"><div class="sx-head"><div class="cal-nav"><button data-sx="calmove" data-n="-1" aria-label="上個月">‹</button><b>' + y + ' 年 ' + m + ' 月</b><button data-sx="calmove" data-n="1" aria-label="下個月">›</button></div>' +
      '<span class="sx-status" id="sx-status"></span></div><div class="cal-body"><div class="cal-grid">' +
      '日一二三四五六'.split('').map(function (w) { return '<div class="cal-w">' + w + '</div>'; }).join('');
    for (var b = 0; b < first.getDay(); b++) h += '<div class="cal-d empty"></div>';
    for (var d = 1; d <= days; d++) {
      var iso = y + '-' + A.pad(m) + '-' + A.pad(d), list = ev[iso] || [], types = {};
      list.forEach(function (x) { types[x.t] = (types[x.t] || 0) + 1; });
      // 格子裡：前兩筆的短標題（主線、節日優先），其餘寫「+N」
      var mts = list.slice().sort(function (x1, x2) { return (CAL_PRI[x1.t] || 9) - (CAL_PRI[x2.t] || 9) || x1.ord - x2.ord; });
      h += '<button class="cal-d' + (iso === sel ? ' on' : '') + (iso === pvd ? ' pv' : '') + '" data-sx="calday" data-d="' + iso + '"><span class="cal-n">' + d + (iso === pvd ? '<em>遊戲今天</em>' : '') + '</span>' +
        '<span class="cal-mts">' + mts.slice(0, 2).map(function (x) { return '<i class="cal-mt t-' + x.t + '">' + esc(x.t === 'story' || x.t === 'hol' || x.t === 'evt' ? String(x.label).replace(/^[「『]/, '') : CAL_TAGS[x.t]) + '</i>'; }).join('') + (mts.length > 2 ? '<i class="cal-more">+' + (mts.length - 2) + '</i>' : '') + '</span></button>';
    }
    h += '</div>';
    // 顏色對照（手機上格子裡只看得到小點）
    if (!sel) h += '<div class="cal-legend">' + ['story', 'hol', 'dc', 'clue', 'photo', 'post', 'note', 'evt'].map(function (t) { return '<span><i class="cal-tag t-' + t + '"></i>' + CAL_TAGS[t] + '</span>'; }).join('') + '</div>';
    if (sel) {
      var items = (ev[sel] || []).slice().sort(function (a, b2) { return a.ord - b2.ord; }), p = sel.split('-');
      h += '<div class="cal-day"><i class="cal-grab"></i><div class="cal-day-h"><b>' + (+p[1]) + '/' + (+p[2]) + '（' + '日一二三四五六'[new Date(+p[0], p[1] - 1, +p[2]).getDay()] + '）<small>' + (items.length ? items.length + ' 件事' : '') + (sel === pvd ? '・遊戲今天' : '') + '</small></b>' +
        '<button class="sx-link" data-sx="calpv" data-d="' + sel + '">用這天預覽手機</button><button class="cal-x" data-sx="calday" data-d="' + sel + '" aria-label="關掉">✕</button></div>' +
        '<div class="cal-day-acts"><button class="cal-play" data-sx="calplay" data-d="' + sel + '">▶ 試玩這天</button><button class="cal-addb" data-sx="caladdmenu" data-d="' + sel + '">＋ 在這天加東西</button></div>' + dayOrderHTML(game, sel) +
        (items.length ? items.map(function (x, n) {
          if (x.grp) {
            var open = cur.calGrp === sel;
            return '<div class="cal-row"><i class="cal-tag t-photo">' + CAL_TAGS.photo + '</i><span>' + esc(x.label) + '</span><button class="sx-link" data-sx="calgrp" data-d="' + sel + '">' + (open ? '收起來' : '展開（' + x.grp.length + ' 筆）') + '</button></div>' +
              (open ? x.grp.map(function (y) { return '<div class="cal-row cal-sub" data-mv="' + esc(JSON.stringify({ k: 'item', id: y.id })) + '"><span class="cal-mv">⠿</span><span>' + esc(y.label) + '</span><button class="sx-link" data-sx="calpost" data-id="' + esc(y.id) + '" data-d="' + sel + '">在手機打開</button><button class="sx-link" data-sx="calmvd" data-d="' + sel + '">改日期</button></div>'; }).join('') : '');
          }
          var act = x.t === 'evt' || x.t === 'calnew' ? '<button class="sx-link" data-sx="calevt" data-ei="' + x.ei + '">改</button>' : x.t === 'story' || x.t === 'hol' ? (x.scene && ST[game].scenes[x.scene] ? '<button class="sx-link" data-sx="calscene" data-k="' + esc(x.scene) + '">打開</button>' : '') +
              (x.t === 'story' ? '<button class="sx-link" data-sx="calsmove" data-p="' + esc(x.p) + '" data-i="' + x.i + '">改日期</button>' : '') +
              (x.t === 'hol' ? '<button class="sx-link" data-sx="calhol" data-hi="' + x.hi + '">改</button>' : '') +
              (x.t === 'story' ? '<button class="sx-link danger" data-sx="calsdel" data-p="' + esc(x.p) + '" data-i="' + x.i + '">刪除</button>' : '')
            : x.room ? '<button class="sx-link" data-sx="calchat" data-room="' + esc(x.room) + '" data-d="' + sel + '">在手機打開</button>'
            : x.id ? '<button class="sx-link" data-sx="calpost" data-id="' + esc(x.id) + '" data-d="' + sel + '">在手機打開</button>' : '';
          var mv = calMoveRef(x);
          if (mv && mv.k !== 'story') act += '<button class="sx-link" data-sx="calmvd" data-d="' + sel + '">改日期</button>';
          return '<div class="cal-row"' + (mv ? ' data-mv="' + esc(JSON.stringify(mv)) + '"' : '') + '>' + (mv ? '<span class="cal-mv" title="按住拖到月曆上的另一天">⠿</span>' : '') + '<i class="cal-tag t-' + x.t + '">' + CAL_TAGS[x.t] + '</i><span>' + esc(x.label) + '</span>' + act + '</div>';
        }).join('') : '<div class="cal-none">這天沒有內容，按「＋ 在這天加東西」</div>') + '</div>';
    }
    return h + '</div></div>';
  }
  function calClick(a, b) {
    var game = cur.game;
    if (a === 'calmove') {
      var ym = cur.calMonth || ((A.LS.get('preview_' + game, null) || {}).date || String((D().game || {}).startDate || '2025-09-01')).slice(0, 7);
      var d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + (+b.dataset.n), 1);
      cur.calMonth = d.getFullYear() + '-' + A.pad(d.getMonth() + 1); render(); return true;
    }
    if (a === 'calordreset') {
      A.confirmPop('這天恢復成預設的播放順序？', '恢復').then(function (ok) { if (ok) saveDayOrder(game, b.dataset.d.slice(5), null).then(function (r) { if (r) { render(); A.toast('恢復預設了（草稿）'); } }); });
      return true;
    }
    if (a === 'calgrp') { cur.calGrp = cur.calGrp === b.dataset.d ? null : b.dataset.d; render(); return true; }
    if (a === 'caladdmenu') {
      var dd = b.dataset.d;
      A.menu(+dd.slice(5, 7) + '/' + (+dd.slice(8)) + ' 加什麼？', [
        { label: '排一段主線劇情', value: 'caladd' },
        { label: '把這天設成節日', value: 'calholadd' },
        { label: '在主畫面行事曆加行程', value: 'calevtadd' },
        { label: '複製這天的主線、每晚聊天到另一天', value: 'calcopy' }
      ]).then(function (v) { if (v) calClick(v, { dataset: { d: dd } }); });
      return true;
    }
    if (a === 'calday') { cur.calDay = cur.calDay === b.dataset.d ? null : b.dataset.d; render(); return true; }
    if (a === 'calscene') { openSceneAt(game, b.dataset.k, 0); return true; }
    if (a === 'calplay') { dayPlayStart(game, b.dataset.d); return true; }
    if (a === 'calpv') { if (window.SORT_SIM) window.SORT_SIM.previewDay(b.dataset.d); return true; }
    if (a === 'calchat') { if (window.SORT_SIM) window.SORT_SIM.openChat(b.dataset.room, b.dataset.d); return true; }
    if (a === 'calpost') { if (window.SORT_SIM) window.SORT_SIM.openItem(b.dataset.id, b.dataset.d); return true; }
    if (a === 'calevt' || a === 'calevtadd') {
      var evs = ((((ST[game].data || {}).site || {}).home || {}).calendar || {}).events, ei = a === 'calevt' ? +b.dataset.ei : -1, e0 = ei >= 0 && evs ? evs[ei] : null;
      if (ei >= 0 && !e0) return true;
      if (!evs) { A.toast('遊戲設定裡沒有主畫面行事曆'); return true; }
      var eform = function () {
        var d0 = e0 ? String(e0.date || '') : b.dataset.d, from0 = e0 && e0.from ? isoOfMd(game, e0.from) : '';
        return A.ask(e0 ? '改行程' : '在主畫面行事曆加行程', [
          { key: 't', label: '行程（玩家看到的字）', value: e0 ? e0.title || '' : '', placeholder: '例：🦌 球賽 16:00' },
          { key: 'd', label: '哪一天', type: 'date', value: /^\d{4}-/.test(d0) ? d0 : b.dataset.d || '' },
          { key: 'f', label: '從哪天起出現在行事曆上（選填；不填 = 一開始就有）', type: 'date', value: from0 }
        ], '存起來').then(function (v) {
          if (!v) return;
          if (!v.t.trim() || !v.d) { A.toast('要有行程和日期'); return; }
          var ne = Object.assign({}, e0 || {}, { date: v.d, title: v.t.trim() });
          if (v.f) ne.from = v.f.slice(5); else delete ne.from;
          var o = {}; ['date', 'title', 'from'].forEach(function (k) { if (k in ne) o[k] = ne[k]; }); Object.keys(ne).forEach(function (k) { if (!(k in o)) o[k] = ne[k]; });
          var ed = ei >= 0 ? { path: ['home', 'calendar', 'events', ei], value: o } : { path: ['home', 'calendar', 'events'], push: o };
          return setData(game, [ed], '主畫面行事曆「' + o.title + '」').then(function (ok) { if (ok) { cur.calDay = v.d; cur.calMonth = v.d.slice(0, 7); render(); A.toast('行程存成草稿了'); } });
        });
      };
      if (!e0) { eform(); return true; }
      A.menu(e0.title || '行程', [{ label: '改行程、日期', value: 'edit' }, { label: '刪除這個行程', value: 'del', danger: true, hint: e0.clue ? '它現在是覺醒線索，刪掉線索就沒有地方放了' : '' }]).then(function (v) {
        if (v === 'edit') eform();
        if (v === 'del') setData(game, [{ path: ['home', 'calendar', 'events', ei], remove: true }], '主畫面行事曆「' + (e0.title || '') + '」').then(function (ok) { if (ok) { render(); A.toast('已刪除（草稿）'); } });
      });
      return true;
    }
    if (a === 'calhol' || a === 'calholadd') {
      var site = (ST[game].data || {}).site || {}, hols = ((site.plan || {}).holidays) || [], hi = a === 'calhol' ? +b.dataset.hi : -1, h0 = hi >= 0 ? hols[hi] : null;
      if (hi >= 0 && !h0) return true;
      var sceneOpts = [['', '（不播劇情，只在行事曆上顯示）']].concat(Object.keys(ST[game].scenes).map(function (k) { return inG(game, function () { var m = sceneMeta(k); return [k, m.cat + '・' + m.title, SCAT.indexOf(m.cat) * 1e6 + (m.sort || 0)]; }); }).sort(function (x, y) { return x[2] - y[2]; }).map(function (o) { return [o[0], o[1]]; }));
      var form = function () {
        var iso0 = h0 ? isoOfMd(game, mdOf(h0.date)) : b.dataset.d;
        return A.ask(h0 ? '改節日：' + (h0.title || '') : '把這天設成節日', [
          { key: 't', label: '節日名稱', value: h0 ? h0.title || '' : '', placeholder: '例：兒童節' },
          { key: 'd', label: '日期（每年這天）', type: 'date', value: iso0 },
          { key: 's', label: '這天要播的劇情', type: 'select', value: h0 ? h0.scene || '' : '', options: sceneOpts }
        ], '存起來').then(function (v) {
          if (!v) return;
          if (!v.t.trim() || !v.d) { A.toast('要有名稱和日期'); return; }
          var nh = Object.assign({}, h0 || {}, { date: v.d.slice(5), title: v.t.trim() });
          if (v.s) nh.scene = v.s; else delete nh.scene;
          var ord = {}; ['date', 'title', 'scene'].forEach(function (k) { if (k in nh) ord[k] = nh[k]; }); Object.keys(nh).forEach(function (k) { if (!(k in ord)) ord[k] = nh[k]; });
          var ed = hi >= 0 ? { path: ['plan', 'holidays', hi], value: ord } : { path: ['plan', 'holidays'], push: ord };
          return setData(game, [ed], '節日「' + ord.title + '」').then(function (ok) { if (ok) { cur.calDay = isoOfMd(game, ord.date); cur.calMonth = cur.calDay.slice(0, 7); render(); A.toast('節日存成草稿了'); } });
        });
      };
      if (!h0) { form(); return true; }
      A.menu(h0.title || '節日', [{ label: '改名稱、日期、劇情', value: 'edit' }, { label: '不當節日了（刪除）', value: 'del', danger: true, hint: '劇情本身不會刪掉' }]).then(function (v) {
        if (v === 'edit') form();
        if (v === 'del') setData(game, [{ path: ['plan', 'holidays', hi], remove: true }], '節日「' + (h0.title || '') + '」').then(function (ok) { if (ok) { render(); A.toast('已刪除這個節日（草稿）'); } });
      });
      return true;
    }
    if (a === 'calcopy') {
      var from = b.dataset.d, src = dayCopySrc(game, from.slice(5));
      if (!src.length) { A.toast('這天沒有主線劇情或每晚聊天可以複製'); return true; }
      A.ask('複製 ' + src.length + ' 筆（' + src.map(function (x) { return x.list === 'story' ? '主線' : '聊天'; }).join('、') + '）', [{ key: 'd', label: '複製到哪一天', type: 'date', value: from }], '複製').then(function (v) {
        if (!v || !v.d || v.d === from) return;
        dayCopy(game, src, v.d.slice(5)).then(function (n) { if (n) { cur.calDay = v.d; cur.calMonth = v.d.slice(0, 7); render(); A.toast('複製了 ' + n + ' 筆到 ' + (+v.d.slice(5, 7)) + '/' + (+v.d.slice(8)) + '（草稿）'); } });
      });
      return true;
    }
    if (a === 'calmvd') {
      var row = b.closest('[data-mv]'), ref = row && JSON.parse(row.dataset.mv); if (!ref) return true;
      A.ask('改日期', [{ key: 'd', label: '改到哪一天', type: 'date', value: b.dataset.d }], '改好了').then(function (v) {
        if (v && v.d && v.d !== b.dataset.d) calMoveTo(game, ref, v.d);
      });
      return true;
    }
    if (a === 'calsmove') { moveSchedule(game, b.dataset.p, +b.dataset.i).then(function (ok) { if (ok) render(); }); return true; }
    if (a === 'calsdel') {
      A.confirmPop('從這天拿掉這段主線劇情？（劇情本身不會刪掉）', '拿掉', true).then(function (ok) { if (ok) writeList(game, 'story', b.dataset.p, { kind: 'remove', idx: +b.dataset.i }, '排程').then(function () { render(); }); });
      return true;
    }
    if (a === 'caladd') {
      var md = b.dataset.d.slice(5);
      A.ask('在 ' + (+md.slice(0, 2)) + '/' + (+md.slice(3)) + ' 排一段主線劇情', [
        { key: 'scene', label: '要播哪一段劇情', type: 'select', value: '', options: [['', '（選一段）']].concat(Object.keys(ST[game].scenes).map(function (k) { return inG(game, function () { var m = sceneMeta(k); return [k, m.cat + '・' + m.title, SCAT.indexOf(m.cat) * 1e6 + (m.sort || 0)]; }); }).sort(function (a, b) { return a[2] - b[2] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0); }).map(function (o) { return [o[0], o[1]]; })) }
      ], '排進去').then(function (v) {
        if (!v || !v.scene.trim()) return;
        var path = fileForDate(game, 'story', md), arr = listOf(game, 'story', path);
        var value = { date: md, scene: v.scene.trim() };
        writeList(game, 'story', path, { kind: 'add', idx: insertIndex('story', arr, md), value: value }, '排程 ' + md).then(function (ok) { if (ok) render(); else A.toast(cur.statusMsg || '沒有排進去', 4000); });
      });
      return true;
    }
    return false;
  }
  /* ---------------- 全部搜尋、待辦清單（劇情、KakaoTalk 的部分） ---------------- */
  function stepTexts(s) {
    var out = [];
    if (!s) return out;
    if (s.text) out.push(s.text);
    if (s.title) out.push(s.title);
    (s.choices || []).forEach(function (c) { if (c.text) out.push(c.text); [].concat(c.reply || []).forEach(function (r) { var t = typeof r === 'string' ? r : r && r.text; if (t) out.push(t); }); });
    return out;
  }
  function searchStory(game, q) {
    var st = ST[game], out = [];
    if (!st || st.state !== 'ready' || !q) return out;
    q = q.toLowerCase();
    var keep = cur.game; cur.game = game;
    try {
      Object.keys(st.scenes).forEach(function (k) {
        var meta = sceneMeta(k), steps = st.files[st.scenes[k]].parts.scenes[k] || [], titleHit = (meta.title + ' ' + k).toLowerCase().indexOf(q) >= 0, hit = false;
        steps.forEach(function (s, i) {
          stepTexts(s).forEach(function (t) {
            if (!hit && String(t).toLowerCase().indexOf(q) >= 0) { hit = true; out.push({ type: 'scene', key: k, idx: i, title: meta.title, sub: meta.cat, text: fill(t) }); }
          });
        });
        if (!hit && titleHit) out.push({ type: 'scene', key: k, idx: 0, title: meta.title, sub: meta.cat, text: firstLine(steps) });
      });
      (kkSegs(game) || []).forEach(function (sg) {
        var found = null;
        (sg.before || []).concat(sg.steps).forEach(function (s) { stepTexts(s).forEach(function (t) { if (!found && String(t).toLowerCase().indexOf(q) >= 0) found = t; }); });
        if (found) out.push({ type: 'chat', room: sg.room, iso: sg.md ? isoOfMd(game, sg.md) : '', title: roomName(sg.room), sub: sg.label + (sg.md ? ' ' + (+sg.md.slice(0, 2)) + '/' + (+sg.md.slice(3)) : ''), text: fill(found) });
      });
    } finally { cur.game = keep; }
    return out;
  }
  /* ---- 搜尋並取代：劇情、每晚聊天、即時訊息裡的文字（大小寫要一樣）；dry = 只算有幾處 ----
   *   一段一段照原本的方式存（改完重新讀檔確認），每一段都可以「復原」 */
  function repStr(t, f, r, n) { if (typeof t !== 'string' || t.indexOf(f) < 0) return t; n.c += t.split(f).length - 1; return t.split(f).join(r); }
  function repStep(s, f, r, n) {
    if (!s || typeof s !== 'object') return;
    ['text', 'title'].forEach(function (k) { if (typeof s[k] === 'string') s[k] = repStr(s[k], f, r, n); });
    (s.choices || []).forEach(function (c) {
      if (!c) return;
      if (typeof c.text === 'string') c.text = repStr(c.text, f, r, n);
      if (c.reply != null) {
        var arr = Array.isArray(c.reply), L = [].concat(c.reply).map(function (x) { if (typeof x === 'string') return repStr(x, f, r, n); if (x && typeof x.text === 'string') x.text = repStr(x.text, f, r, n); return x; });
        c.reply = arr ? L : L[0];
      }
    });
  }
  function replaceStory(game, f, r, dry) {
    var st = ST[game], res = { scenes: 0, chats: 0, live: 0, n: 0 }, jobs = [];
    if (!st || st.state !== 'ready' || !f) return Promise.resolve(res);
    Object.keys(st.scenes).forEach(function (k) {
      var path = st.scenes[k], steps = A.clone(st.files[path].parts.scenes[k] || []), n = { c: 0 };
      steps.forEach(function (x) { repStep(x, f, r, n); });
      if (n.c) { res.scenes++; res.n += n.c; jobs.push(function () { return writeScene(game, path, k, steps, 'edit'); }); }
    });
    st.order.forEach(function (path) {
      ((st.files[path].parts || {}).dayChats || []).forEach(function (v, i) {
        var o = A.clone(v), n = { c: 0 };
        (o.before || []).concat(o.steps || []).forEach(function (x) { repStep(x, f, r, n); });
        if (n.c) { res.chats++; res.n += n.c; jobs.push(function () { return writeList(game, 'dayChats', path, { kind: 'edit', idx: i, value: o }, '每晚聊天 ' + (o.date || '')); }); }
      });
    });
    ((((st.data || {}).site || {}).kakao || {}).live || []).forEach(function (v, i) {
      var o = A.clone(v), n = { c: 0 };
      repStep(o, f, r, n);
      if (n.c) { res.live++; res.n += n.c; jobs.push(function () { return writeList(game, 'live', 'js/data.js', { kind: 'edit', idx: i, value: o }, '即時訊息'); }); }
    });
    if (dry) return Promise.resolve(res);
    // 編輯中的那段：先存，取代完重新打開
    var open = cur.game === game && cur.key, sel = cur.sel;
    if (open) saveNow();
    res.failed = 0;
    return jobs.reduce(function (p, job) { return p.then(function () { return Promise.resolve(saving).then(job).then(function (ok) { if (!ok) res.failed++; }); }); }, Promise.resolve(saving)).then(function () {
      if (open && st.scenes[cur.key]) { openScene(cur.key); cur.sel = Math.min(sel, cur.steps.length - 1); refreshSteps(); }
      else render();
      if (window.SORT_SIM) window.SORT_SIM.render();
      return res;
    });
  }

  var TODO_RE = /待換|待補|待寫|待確認|待改|TODO|placeholder/i;
  /* ---- 文字檢查：空白的句子、連續重複、寫著待補、認不得的變數、大括號不成對、標點重複 ----
   *   劇情、每晚聊天、即時訊息、App 內容；回傳 [{ go, kind, title, sub, msg, text }] */
  var VAR_FIXED = ['name', 'nick', 'myname', 'member', 'wish', 'a', 'b', '玩家名字', '名字', '道具數', '倒數', '第幾天'];
  function varOk(inner) {
    var i = inner.indexOf(':'), a = (i < 0 ? inner : inner.slice(0, i)).trim();
    if (i >= 0) { var b = inner.slice(i + 1).trim(); return ['好感度', 'aff', '覺醒值', 'awake'].indexOf(a) >= 0 && (D().cast || []).some(function (c) { return c.id === b || c.name === b || c.short === b; }); }
    if (VAR_FIXED.indexOf(a) >= 0) return true;
    return (D().vars || []).some(function (v) { return v && (v.id === a || v.name === a); });
  }
  function textIssues(t) {
    var out = [], m, re = /\{([^{}\n]{1,30})\}/g;
    t = String(t || '');
    if (TODO_RE.test(t)) out.push('寫著待補、待改');
    while ((m = re.exec(t))) if (!varOk(m[1])) out.push('認不得的變數 {' + m[1] + '}');
    if ((t.match(/\{/g) || []).length !== (t.match(/\}/g) || []).length) out.push('大括號 { } 沒有成對');
    var dp = /([，。、])\1/.exec(t); if (dp) out.push('標點重複（' + dp[0] + '）');
    return out;
  }
  function textCheck(game) {
    var st = ST[game], out = [];
    if (!st || st.state !== 'ready') return out;
    var keep = cur.game; cur.game = game;
    function chk(steps, add) {
      var prev = null;
      (steps || []).forEach(function (x, i) {
        if (!x || typeof x !== 'object') { prev = null; return; }
        var hasText = typeof x.text === 'string';
        if (hasText && !x.text.trim() && !x.image && !x.video && !x.media) add(i, '空白的句子', '');
        if (hasText && x.text.trim()) {
          if (prev && prev.text === x.text && (prev.who || prev.from || '') === (x.who || x.from || '')) add(i, '連續兩句一樣', x.text);
          textIssues(x.text).forEach(function (msg) { add(i, msg, x.text); });
        }
        (x.choices || []).forEach(function (c) {
          if (!c) return;
          if (typeof c.text === 'string' && !c.text.trim()) add(i, '空白的選項', '');
          [c.text].concat([].concat(c.reply || []).map(function (r) { return typeof r === 'string' ? r : r && r.text; })).forEach(function (t) { if (t) textIssues(t).forEach(function (msg) { add(i, msg, t); }); });
        });
        prev = hasText && x.text.trim() ? x : null;
      });
    }
    try {
      Object.keys(st.scenes).forEach(function (k) {
        var meta = sceneMeta(k), steps = st.files[st.scenes[k]].parts.scenes[k] || [];
        chk(steps, function (i, msg, t) { out.push({ go: 'scene:' + k + ':' + i, kind: '劇情', title: meta.title, sub: meta.cat, msg: msg, text: fill(t) }); });
      });
      (kkSegs(game) || []).forEach(function (sg) {
        var go = 'chat:' + sg.room + ':' + (sg.md ? isoOfMd(game, sg.md) : ''), title = roomName(sg.room), sub = sg.label + (sg.md ? ' ' + (+sg.md.slice(0, 2)) + '/' + (+sg.md.slice(3)) : '');
        chk((sg.before || []).concat(sg.steps || []), function (i, msg, t) { out.push({ go: go, kind: 'Kakao', title: title, sub: sub, msg: msg, text: t }); });
      });
      (A.working ? A.working(game) : []).forEach(function (it) {
        if (it.status === 'draft') return;
        var title = A.itemLabel ? A.itemLabel(game, it) : it.app, add = function (msg, t) { out.push({ go: 'item:' + it.id, kind: ((A.APPS || {})[it.app] || {}).label || it.app, title: title, sub: '', msg: msg, text: t }); };
        [it.text, it.lockedTitle].forEach(function (t) { if (t) textIssues(t).forEach(function (msg) { add(msg, t); }); });
        var prevC = null;
        (it.comments || []).forEach(function (c) {
          if (!c) return;
          if (c.text) textIssues(c.text).forEach(function (msg) { add(msg, c.text); });
          if (prevC && c.text && prevC.text === c.text && prevC.by === c.by) add('連續兩則留言一樣', c.text);
          (c.replies || []).forEach(function (r) { if (r && r.text) textIssues(r.text).forEach(function (msg) { add(msg, r.text); }); });
          prevC = c;
        });
      });
    } finally { cur.game = keep; }
    return out;
  }
  function todoStory(game) {
    var st = ST[game], out = [];
    if (!st || st.state !== 'ready') return out;
    var keep = cur.game; cur.game = game;
    try {
      Object.keys(st.scenes).forEach(function (k) {
        var meta = sceneMeta(k), steps = st.files[st.scenes[k]].parts.scenes[k] || [];
        var reasons = [], at = 0;
        steps.forEach(function (s, i) {
          if (!s) return;
          if (s.text === '' && !reasons.length) { reasons.push('有空白的句子'); at = i; }
          if ((typeof s.bg === 'string' && /placeholder/i.test(s.bg)) || (s.image && /placeholder/i.test(s.image))) { if (reasons.indexOf('還在用佔位圖') < 0) reasons.push('還在用佔位圖'); at = at || i; }
          if ((s._c || []).concat(s._ct || []).some(function (c) { return TODO_RE.test(c); })) { if (reasons.indexOf('註解寫著待辦') < 0) reasons.push('註解寫著待辦'); at = at || i; }
        });
        if (meta.cat === '其他' && !usedBy(k, game).length) reasons.push('沒排進任何地方（遊戲裡不會播）');
        if (reasons.length) out.push({ type: 'scene', key: k, idx: at, title: meta.title, sub: meta.cat, text: reasons.join('、') });
      });
      (kkSegs(game) || []).forEach(function (sg) {
        var r = [];
        (sg.before || []).concat(sg.steps).forEach(function (s) {
          if (s.image && /placeholder/i.test(s.image) && r.indexOf('還在用佔位圖') < 0) r.push('還在用佔位圖');
          (s.choices || []).forEach(function (c) { if (c.image && /placeholder/i.test(c.image) && r.indexOf('還在用佔位圖') < 0) r.push('還在用佔位圖'); });
          if (s.text === '' && r.indexOf('有空白的訊息') < 0) r.push('有空白的訊息');
        });
        if (r.length) out.push({ type: 'chat', room: sg.room, iso: sg.md ? isoOfMd(game, sg.md) : '', title: roomName(sg.room), sub: sg.label, text: r.join('、') });
      });
    } finally { cur.game = keep; }
    return out;
  }
  // 從搜尋跳到某段劇情的某一句
  function openCalAt(game, md) {
    var b = document.querySelector('[data-mode=cal]'); if (b && S.mode !== 'cal') b.click();
    return Promise.resolve(load(game)).then(function () {
      saveNow(); cur.key = null; cur.tab = 'cal';
      var iso = isoOfMd(game, md); cur.calMonth = iso.slice(0, 7); cur.calDay = iso; render(); window.scrollTo(0, 0);
    });
  }
  function openSceneAt(game, key, idx) {
    var b = document.querySelector('[data-mode=story]'); if (b && S.mode !== 'story') b.click();
    return Promise.resolve(load(game)).then(function () {
      if (cur.key && ST[cur.game] && cur.key !== key) saveNow();
      cur.tab = 'scenes'; openScene(key);
      cur.sel = Math.max(0, Math.min(idx || 0, cur.steps.length - 1)); cur.edOpen = window.innerWidth > 700;
      refreshSteps();
      setTimeout(function () { var on = wrap.querySelector('#sx-steps .sx-step.on'); if (on) on.scrollIntoView({ block: 'center' }); }, 50);
    });
  }
  /* ---------------- 即時訊息 ---------------- */
  function liveSaveCard(card) {
    var i = +card.dataset.i, v = A.clone(listOf(cur.game, 'live', 'js/data.js')[i]), ok = true;
    card.querySelectorAll('[data-lf]').forEach(function (el) {
      var f = el.dataset.lf, val = el.value.trim();
      if (f === 'if' || f === '_extra') {
        if (!val) { if (f === 'if') delete v.if; else Object.keys(v).forEach(function (k) { if (['id', 'room', 'from', 'text', 'when', 'if', 'delay'].indexOf(k) < 0) delete v[k]; }); return; }
        try { var o = JSON.parse(val); if (f === 'if') v.if = o; else { Object.keys(v).forEach(function (k) { if (['id', 'room', 'from', 'text', 'when', 'if', 'delay'].indexOf(k) < 0) delete v[k]; }); Object.assign(v, o); } } catch (e) { ok = false; }
      } else if (f === 'when') { var w = val.split(/[,，\s]+/).filter(Boolean); if (!w.length) delete v.when; else v.when = w.length === 1 ? w[0] : w; }
      else if (f === 'delay') { if (val) v.delay = +val; else delete v.delay; }
      else if (val) v[f] = val; else delete v[f];
    });
    if (!ok) { cur.status = 'error'; cur.statusMsg = 'JSON 格式有錯'; paintStatus(); return; }
    saving = saving.then(function () { return writeList(cur.game, 'live', 'js/data.js', { kind: 'edit', idx: i, value: v }, '即時訊息'); });
  }

  A.onChange(function (what) {
    if (what === 'mode' || what === 'game' || what === 'sent' || what === 'init') render();
    // 一打開就在背景先讀劇情檔（之後打開 KakaoTalk、劇情頁不用等）
    if (what === 'init' || what === 'game') setTimeout(function () {
      var g = S.game;
      Promise.resolve(A.loadGame(g)).then(function () {
        var G = A.GAMES[g];
        if (G && G.story && (!ST[g] || ST[g].state === 'idle')) load(g);
      }).catch(function () {});
    }, 300);
  });
  // 送出前的 data.js（遊戲現在用的）：設定頁比對「改過的」用；同一份文字只讀一次
  var origCache = {};
  function origSite(game) {
    var st = ST[game]; if (!st || !st.data) return Promise.resolve(null);
    var t = st.data.orig, h = hashOf(t);
    if (origCache[game] && origCache[game].h === h) return origCache[game].p;
    var pr = t === st.data.text ? Promise.resolve(st.data.site) : parseAll(game, st.dataText, [{ path: 'js/data.js', text: t, isData: true }]).then(function (out) { return out && out['js/data.js'] && out['js/data.js'].site || null; });
    origCache[game] = { h: h, p: pr }; return pr;
  }
  window.SORT_STORY = { sceneLabel: function (game, k) { var kg = kkGame; kkGame = game; try { var m = ST[game] && sceneMeta0(k); return m ? (m.cat === '其他' ? m.title : m.title) : k; } catch (e) { return k; } finally { kkGame = kg; } }, openCalAt: openCalAt, origSite: origSite, load: load, state: function (g) { return ST[g]; }, render: render,
    search: searchStory, todo: todoStory, openSceneAt: openSceneAt, replaceText: replaceStory, textCheck: textCheck,
    // 從手機模擬器跳到「劇情」頁的那一段
    openFrom: function (game, seg) {
      var b = document.querySelector('[data-mode=story]'); if (b) b.click();
      Promise.resolve(load(game)).then(function () {
        if (cur.key && ST[cur.game]) saveNow();
        cur.key = null; cur.dc = null; cur.tab = 'scenes';
        if (seg.scene) openScene(seg.scene); else render();
      });
    },
    monthPlan: function (game) {
      return Promise.resolve(load(game)).then(function () {
        return inG(game, function () {
          var st = ST[game], out = {};
          function add(md, x) { var m = /^(\d{1,2})-(\d{1,2})$/.exec(md || ''); if (!m) return; (out[+m[1]] = out[+m[1]] || []).push(Object.assign({ md: md, k: mdKey(md) }, x)); }
          st.order.forEach(function (p) { listOf(game, 'story', p).forEach(function (v) { add(mdOf(v.date), { kind: '主線', label: mdText2(mdOf(v.date)) + '：' + (v.scene && st.scenes[v.scene] ? short(firstLine(st.files[st.scenes[v.scene]].parts.scenes[v.scene]), 18) || '（還沒有台詞）' : '（找不到劇情）'), go: v.scene && st.scenes[v.scene] ? 'scene:' + v.scene + ':0' : '', ph: { morning: 0, afterschool: 1, night: 2 }[v.phase] || 0 }); }); });
          (((baseOf(game).plan || {}).holidays) || []).forEach(function (h) { add(mdOf(h.date), { kind: '節日', label: mdText2(mdOf(h.date)) + '：' + (h.title || '節日'), go: h.scene && st.scenes[h.scene] ? 'scene:' + h.scene + ':0' : '', ph: -1 }); });
          Object.keys(out).forEach(function (m) { out[m].sort(function (a, b) { return a.k - b.k || a.ph - b.ph; }); });
          return out;
        });
      });
    },
    // 說明書「一年總覽・成員統計」：每天有什麼（和月曆同一份）＋每位成員出現幾次
    yearData: function (game) {
      return Promise.resolve(load(game)).then(function () {
        return inG(game, function () {
          var st = ST[game], site = st.data.site || {}, cast = baseOf(game).cast || site.cast || [], by = {};
          cast.forEach(function (c) { by[c.id] = { scenes: 0, lines: 0, kk: 0, kkGroup: 0, ig: 0, x: 0, xIn: 0, photos: 0, clues: 0 }; });
          // 劇情：有說話的段數、台詞句數
          var order = cast.map(function (c) { return c.id; }), pair = {};
          function pk(a, b) { return order.indexOf(a) < order.indexOf(b) ? a + '|' + b : b + '|' + a; }
          function slot(k) { return pair[k] = pair[k] || { n: 0, sc: 0, kk: 0, shots: [], scenes: [] }; }
          function together(ids, fn) { ids = ids.filter(function (id, i) { return by[id] && ids.indexOf(id) === i; }); for (var i = 0; i < ids.length; i++) for (var j = i + 1; j < ids.length; j++) fn(slot(pk(ids[i], ids[j]))); }
          Object.keys(st.scenes || {}).forEach(function (sk) {
            var seen = {};
            ((((st.files[st.scenes[sk]] || {}).parts || {}).scenes || {})[sk] || []).forEach(function (x) { if (x && by[x.who]) { by[x.who].lines++; seen[x.who] = 1; } });
            Object.keys(seen).forEach(function (c) { by[c].scenes++; });
            together(Object.keys(seen), function (o) { o.sc++; o.scenes.push(sk); });   // 組合：同一段劇情都有說話
          });
          // KakaoTalk：一對一聊天室的段數；群組裡他說的句數
          var K = site.kakao || {}, f2c = {};
          (K.friends || []).forEach(function (f) { if (f.cast) f2c[f.id] = f.cast; });
          (kkSegs(game) || []).forEach(function (sg) {
            if (by[f2c[sg.room]]) { by[f2c[sg.room]].kk++; return; }
            var spk = {};
            (sg.steps || []).forEach(function (x) { if (x && by[f2c[x.from]]) { by[f2c[x.from]].kkGroup++; spk[f2c[x.from]] = 1; } });
            together(Object.keys(spk), function (o) { o.kk++; });   // 組合：同一段群組聊天都有發言
          });
          // IG、X：帳號是誰的
          var a2c = {};
          (function walk(o, d) { if (!o || typeof o !== 'object' || d > 4) return; if (Array.isArray(o)) { o.forEach(function (x) { walk(x, d + 1); }); return; } if (o.username && o.cast) a2c['ig:' + o.username] = o.cast; Object.keys(o).forEach(function (k) { if (k !== 'posts' && k !== 'stories') walk(o[k], d + 1); }); })(site.instagram, 0);
          ((site.x || {}).accounts || []).forEach(function (a) { if (a.cast) a2c['x:' + a.handle] = a.cast; });
          (function walk(o, d) { if (!o || typeof o !== 'object' || d > 4) return; if (Array.isArray(o)) { o.forEach(function (x) { walk(x, d + 1); }); return; } if (o.username && Array.isArray(o.posts) && by[a2c['ig:' + o.username]]) by[a2c['ig:' + o.username]].ig += o.posts.length; Object.keys(o).forEach(function (k) { if (k !== 'posts') walk(o[k], d + 1); }); })(site.instagram, 0);
          var tw = ((site.x || {}).tweets || []).slice(); st.order.forEach(function (p) { tw = tw.concat(((st.files[p].parts || {}).tweets) || []); });
          tw.forEach(function (t) { var c = a2c['x:' + (t.by || t.handle || t.account)]; if (by[c]) by[c].x++; });   // by = 發文的帳號（from 是日期）
          A.working(game).forEach(function (it) {
            if (it.status === 'trash' || it.status === 'draft') return;
            if (it.app === 'ig' && by[a2c['ig:' + it.account]]) by[a2c['ig:' + it.account]].ig++;
            if (it.app === 'x' && by[a2c['x:' + it.account]]) by[a2c['x:' + it.account]].x++;
          });
          // 相簿：照片裡有誰（SORT 的照片 + 遊戲原本的照片）；組合 = 一起出現在同一張照片
          var group = {}, untagged = 0, nobody = 0;
          var shots = ((site.photos || {}).photos || []).map(function (ph) { return { people: ph && ph.people, image: ph && ph.image }; });
          // 放在有固定成員的相簿（cast）→ 照相簿算
          var albCast = {}; ((site.photos || {}).albums || []).forEach(function (a) { if (Array.isArray(a.cast)) albCast[String(a.id)] = a.cast; });
          A.working(game).forEach(function (it) { if (it.app === 'photos' && it.status !== 'draft') (it.images || []).forEach(function (src) { shots.push({ people: albCast[String((it.raw || {}).album)] || it.people, image: src, id: it.id }); }); });
          // X 貼文：照片／影片裡有誰（和發文的人分開算）；一起出現在同一則貼文也算進組合統計
          A.working(game).forEach(function (it) {
            if (it.app !== 'x' || it.status === 'trash' || it.status === 'draft') return;
            var ppl = (it.people || []).filter(function (id, i, a) { return by[id] && a.indexOf(id) === i; });
            ppl.forEach(function (id) { by[id].xIn++; });
            if ((it.images || []).length) together(ppl, function (o) { o.n++; o.shots.push({ image: it.images[0], id: it.id }); });
          });
          shots.forEach(function (sh) {
            var ppl = (sh.people || []).filter(function (id) { return by[id]; }).sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
            if (!(sh.people || []).length) untagged++;
            if ((sh.people || []).indexOf('_none') >= 0) nobody++;   // 選了「沒有人」
            ppl.forEach(function (id) { by[id].photos++; });
            together(ppl, function (o) { o.n++; o.shots.push({ image: sh.image, id: sh.id || '' }); });
            if (ppl.length >= 3) { var g = ppl.join('|'); group[g] = (group[g] || 0) + 1; }
          });
          var pairs = [];
          for (var i = 0; i < order.length; i++) for (var j = i + 1; j < order.length; j++) { var o = pair[order[i] + '|' + order[j]] || { n: 0, sc: 0, kk: 0, shots: [], scenes: [] }; pairs.push({ ids: [order[i], order[j]], n: o.n, sc: o.sc, kk: o.kk, shots: o.shots, scenes: o.scenes.map(function (k) { return { k: k, t: nmScene(game, k) }; }) }); }
          var groups = Object.keys(group).map(function (g) { return { ids: g.split('|'), n: group[g] }; }).sort(function (a, b) { return b.n - a.n; });
          // 覺醒線索：代碼開頭是成員（m1_1 → m1）
          Object.keys(site.clues || {}).forEach(function (k) { var c = k.split('_')[0]; if (by[c]) by[c].clues++; });
          return { ev: calEvents(game), start: String((site.game || {}).startDate || '2025-09-01'), cast: cast.map(function (c) { return { id: c.id, name: c.short || c.name || c.id, emoji: c.emoji || '', birthday: c.birthday || '', n: by[c.id] }; }), tags: CAL_TAGS, combos: { pairs: pairs, groups: groups, untagged: untagged, nobody: nobody, shots: shots.length } };
        });
      });
    },
    fileLabel: fileLabel, refs: refs, removeBaseClue: removeBaseClue, setData: setData, baseTargets: baseTargets, putBaseClue: putBaseClue, dataSite: function (game) { return ST[game] && ST[game].data && ST[game].data.site; },
    kk: { callEdit: function (game, c) { kkGame = game; try { return callEdit(c); } finally { kkGame = null; } }, clueName: nmClue, introOf: function (game, key) { var sg = segByKey(game, key); return sg ? kkIntroOf(game, sg) : null; }, intro: kkIntro, introRemove: kkIntroRemove, sceneTitle: nmScene, segs: kkSegs, edit: kkEdit, error: failMsg, addDayChat: kkAddDayChat, addLive: kkAddLive,
      condEdit: function (game, c) { kkGame = game; try { return condEdit(c); } finally { kkGame = null; } },
      puzzleEdit: function (game, p, title) { kkGame = game; try { return puzzleEdit(p, title); } finally { kkGame = null; } },
      puzzleSummary: function (game, p) { kkGame = game; try { return puzzleSummary(p); } finally { kkGame = null; } },
      condSummary: function (game, c) { kkGame = game; try { return condSummary(c); } finally { kkGame = null; } },
      fxSummary: function (game, e) { kkGame = game; try { return fxSummary(e); } finally { kkGame = null; } },
      fxEdit: function (game, e) { kkGame = game; try { return fxEdit(e); } finally { kkGame = null; } },
      sceneOpts: function (game) { kkGame = game; try { return sceneOpts(); } finally { kkGame = null; } },
      allClues: function (game) { kkGame = game; try { return allClues(); } finally { kkGame = null; } },
      flagMap: function (game) { kkGame = game; try { return flagMap(); } finally { kkGame = null; } },
      newCond: newCond,
      // 結局怎麼走到：{ 結局id: [{ scene, title, when: [劇情排在哪天…], how: ["玩家選「醒來吧」", "條件：還沒有全部覺醒"…] }] }
      endingRefs: function (game) {
        kkGame = game;
        try {
          var st = ST[game], out = {}; if (!st || st.state !== 'ready') return out;
          Object.keys(st.scenes).forEach(function (k) {
            var steps = st.files[st.scenes[k]].parts.scenes[k] || [];
            steps.forEach(function (x, i) {
              if (!x || x.ending == null) return;
              var lab = null; for (var j = i - 1; j >= 0 && !lab; j--) { if (steps[j] && steps[j].label) lab = steps[j].label; if (steps[j] && (steps[j].ending != null || steps[j].end)) break; }
              var how = [];
              if (x['if']) how.push('這句的條件：' + condSummary(x['if']));
              if (lab) steps.forEach(function (y) {
                if (!y) return;
                (y.choices || []).forEach(function (c) { if (c.goto === lab) how.push('玩家選「' + short(fill(c.text), 18).replace(/^「|」$/g, '') + '」' + (c['if'] ? '（這個選項的條件：' + condSummary(c['if']) + '）' : '')); });
                if (y.goto === lab && !y.choices) how.push(y['if'] ? '條件成立就跳過來：' + condSummary(y['if']) : '一定會跳過來');
              });
              if (!lab && !how.length) how.push('播到這段的最後就進入');
              var tt = sceneMeta(k).title;
              (out[x.ending] = out[x.ending] || []).push({ scene: k, title: tt, when: usedBy(k, game).filter(function (u) { return !/^（/.test(u); }).map(function (u) { return /^\d{2}-\d{2}$/.test(u) ? mdS2(u) : u; }).filter(function (u) { return String(tt).indexOf(u) < 0; }), how: how });
            });
          });
          return out;
        } finally { kkGame = null; }
      },
      triggers: function (game) { kkGame = game; try { return triggerMap(game); } finally { kkGame = null; } },
      // 不會播的劇情：「其他」類沒有任何地方用到；日程固定劇情的次數不在 milestones 裡
      unusedScenes: function (game) {
        kkGame = game;
        try {
          var st = ST[game], site = (st.data && st.data.site) || {}, refd = {};
          (function walk(o) { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach(walk); return; } Object.keys(o).forEach(function (k) { if (k === 'scene' && typeof o[k] === 'string') refd[o[k]] = 1; else walk(o[k]); }); })(site);
          var ms = {}; ((site.plan || {}).activities || []).forEach(function (a) { ms[a.id] = (a.milestones || []).map(Number); });
          var out = [];
          Object.keys(st.scenes).forEach(function (k) {
            var m = /^act_([a-z]+)_(\d+)$/.exec(k), meta = sceneMeta(k);
            if (m) { if (ms[m[1]] && ms[m[1]].indexOf(+m[2]) < 0) out.push({ k: k, title: meta.title, cat: '第 ' + m[2] + ' 次不在「第幾次有劇情」裡（設定 → 日程）' }); return; }
            if (meta.cat !== '其他' || refd[k] || usedBy(k, game).length) return;
            out.push({ k: k, title: meta.title, cat: '沒有排、也沒有其他地方用到' });
          });
          return out;
        } finally { kkGame = null; }
      },
      sceneExists: function (game, k) { return !!(ST[game] && ST[game].scenes[k]); },
      varName: function (game, id) { kkGame = game; try { return varName(id); } finally { kkGame = null; } },
      // 主線排程：[{ scene, iso }]（劇情檔的 story）
      storyList: function (game) {
        var st = ST[game], out = []; if (!st || st.state !== 'ready') return out;
        st.order.forEach(function (p) { var pt = st.files[p].parts; if (!pt) return; pt.story.forEach(function (x) { if (x.scene && x.date) out.push({ scene: x.scene, iso: isoOfMd(game, String(x.date)) }); }); });
        return out;
      } },
    _test: { condEdit: condEdit, condSummary: condSummary, sceneArray: sceneArray, replaceScene: replaceScene, addScene: addScene, removeScene: removeScene, elementComments: elementComments, stepsText: stepsText, listEditText: listEditText, listArray: listArray, elementRanges: elementRanges, keyIn: keyIn } };
})();
