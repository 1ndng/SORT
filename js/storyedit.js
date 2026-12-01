/* =========================================================
 * 劇情編輯器：對話框劇情（scenes）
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
      if (c === '/' && n === '/') { j = s.indexOf('\n', i); i = (j < 0 ? s.length : j) - 1; continue; }
      if (c === '/' && n === '*') { j = s.indexOf('*/', i + 2); i = j + 1; continue; }
      if (c === '"' || c === "'" || c === '`') { for (j = i + 1; j < s.length; j++) { if (s[j] === '\\') { j++; continue; } if (s[j] === c) break; } i = j; continue; }
      if (c === '[' || c === '{' || c === '(') d++;
      else if (c === ']' || c === '}' || c === ')') d--;
    }
    return d;
  }
  // RIIIZE_ADD({ … scenes: { … } … }) 裡的 scenes 物件
  function scenesBlock(s) {
    var re = /\bscenes\s*:\s*\{/g, m;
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
  function addScene(text, key, steps) {
    var b = scenesBlock(text);
    if (!b) throw new Error('這個檔案沒有 scenes');
    var before = text.slice(0, b.close).replace(/\s+$/, ''), ls = text.lastIndexOf('\n', b.close) + 1;
    var closeIndent = text.slice(ls, b.close).replace(/\S.*$/, ''), indent = closeIndent + '  ';
    var sep = /[{,]$/.test(before) ? '' : ',';
    return before + sep + '\n\n' + indent + '// SORT 新增的劇情\n' + indent + key + ': ' + stepsText(steps, indent) + '\n' + closeIndent + text.slice(b.close);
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
  function saveDraft(game, d) { if (Object.keys(d.files).length) A.LS.set(draftKey(game), d); else A.LS.del(draftKey(game)); }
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
          st.dataText = dataText;
          st.files = {};
          var d = draft(game);
          st.order.forEach(function (path, i) {
            var df = d.files[path];
            st.files[path] = { orig: texts[i], text: df ? df.text : texts[i], keys: df ? df.keys || [] : [], conflict: !!df && df.base !== hashOf(texts[i]) };
          });
          return reparse(game);
        });
      });
    }).then(function () { st.state = 'ready'; render(); A.refreshTop(); })
      .catch(function (e) { st.state = 'error'; st.error = A.errText(e); render(); });
    return st.p;
  }
  function reparse(game, only) {
    var st = ST[game], paths = only || st.order;
    return parseAll(game, st.dataText, paths.map(function (p) { return { path: p, text: st.files[p].text }; })).then(function (out) {
      if (!out) throw new Error('讀劇情檔逾時');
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
  // kind：edit（改）／add（新增）／remove（刪除）
  function writeScene(game, path, key, steps, kind) {
    var st = ST[game], file = st.files[path], before = file.parts, newText;
    cur.status = 'checking'; paintStatus();
    try {
      newText = kind === 'add' ? addScene(file.text, key, steps) : kind === 'remove' ? removeScene(file.text, key) : replaceScene(file.text, key, steps);
    } catch (e) { cur.status = 'error'; cur.statusMsg = e.message; paintStatus(); return Promise.resolve(false); }
    return parseAll(game, st.dataText, [{ path: path, text: newText }]).then(function (out) {
      var r = out && out[path];
      if (!r || r.error) throw new Error('改完的檔案讀不起來：' + (r ? r.error : '逾時'));
      var after = merged(r.parts), expect = A.clone(before);
      if (kind === 'remove') delete expect.scenes[key]; else expect.scenes[key] = steps;
      if (!same(after, expect)) throw new Error('檢查沒過：改完的檔案和編輯器裡的不一樣，沒有存');
      file.text = newText; file.parts = after;
      if (kind === 'add') st.scenes[key] = path;
      if (kind === 'remove') delete st.scenes[key];
      var d = draft(game);
      if (newText === file.orig) delete d.files[path];
      else {
        var keys = (d.files[path] && d.files[path].keys) || [];
        if (keys.indexOf(key) < 0) keys.push(key);
        d.files[path] = { text: newText, base: hashOf(file.orig), keys: keys, kinds: Object.assign({}, (d.files[path] || {}).kinds || {}, (function () { var o = {}; o[key] = kind; return o; })()) };
      }
      saveDraft(game, d);
      cur.status = 'saved'; paintStatus(); A.refreshTop();
      return true;
    }).catch(function (e) { cur.status = 'error'; cur.statusMsg = e.message; paintStatus(); return false; });
  }

  // 和「送出」接起來
  A.addExt({
    count: function (game) { return Object.keys(draft(game).files).length; },
    files: function (game) { var d = draft(game); return Object.keys(d.files).map(function (p) { return { path: p, content: d.files[p].text }; }); },
    rows: function (game) {
      var d = draft(game), st = ST[game];
      return Object.keys(d.files).map(function (p) {
        var f = d.files[p], kinds = f.kinds || {};
        return { kind: '劇情', label: p.split('/').pop() + '：' + (f.keys || []).map(function (k) { return k + ({ add: '（新增）', remove: '（刪除）' }[kinds[k]] || ''); }).join('、'),
          fields: [], conflict: !!(st && st.files && st.files[p] && st.files[p].conflict) };
      });
    },
    sent: function (game) {
      var d = draft(game), st = ST[game];
      Object.keys(d.files).forEach(function (p) { if (st && st.files[p]) { st.files[p].orig = d.files[p].text; st.files[p].conflict = false; } });
      A.LS.del(draftKey(game)); render();
    },
    discard: function (game) { A.LS.del(draftKey(game)); if (ST[game]) { ST[game].state = 'idle'; if (S.mode === 'story' && S.game === game) load(game, true); } }
  });

  /* ---------------- 畫面 ---------------- */
  function D() { return S.g[cur.game] && S.g[cur.game].base || {}; }
  function castOf(id) { return (D().cast || []).filter(function (c) { return c.id === id; })[0]; }
  function whoName(who) {
    if (!who) return '';
    if (who === 'me') return '我（玩家）';
    var c = castOf(who); return c ? (c.short || c.name) : who;
  }
  function stepKind(s) {
    if (s.choices) return 'choices';
    if (s.text != null) return 'text';
    if (s.bg != null) return 'bg';
    if (s.wait || s.hold) return 'wait';
    return 'other';
  }
  function stepSummary(s) {
    var k = stepKind(s), extra = [];
    if (s.if) extra.push('有條件');
    if (s.effects) extra.push('效果');
    if (s.flag) extra.push('旗標');
    if (k === 'text') return { icon: s.who ? '台詞' : '旁白', who: s.who ? whoName(s.who) : '旁白', text: s.text, extra: extra.concat(s.shake ? ['晃動'] : [], s.headache ? ['頭痛'] : [], s.bg != null ? ['換背景'] : []) };
    if (k === 'choices') return { icon: '選項', who: '選項' + (s.title ? '：' + s.title : ''), text: s.choices.map(function (c) { return '・' + c.text; }).join('\n'), extra: extra };
    if (k === 'bg') return { icon: '背景', who: '換背景', text: s.bg, extra: extra };
    if (k === 'wait') return { icon: '停頓', who: s.wait ? '停頓' : '停住', text: (s.wait || s.hold) + ' 毫秒', extra: extra };
    var ks = Object.keys(s).filter(function (x) { return x.charAt(0) !== '_'; });
    return { icon: '其他', who: ks.join('、'), text: lit(s).slice(0, 120), extra: [] };
  }

  function render() {
    if (!wrap || S.mode !== 'story') return;
    var game = S.game, G = A.GAMES[game];
    if (cur.game !== game) { cur = { game: game, key: null, steps: null, sel: 0, q: cur.q || '', open: {}, status: '' }; }
    if (!G || !G.story) { wrap.innerHTML = '<div class="empty">這個遊戲的 sort.config.json 沒有設定 story，不能編輯劇情</div>'; return; }
    var st = ST[game];
    if (!st || st.state === 'idle') { load(game); return; }
    if (st.state === 'loading') { wrap.innerHTML = '<div class="empty"><span class="spin"></span><br>讀取劇情檔…</div>'; return; }
    if (st.state === 'error') { wrap.innerHTML = '<div class="banner err">讀不到劇情檔：' + esc(st.error) + '<br><button data-sx="reload">重新讀取</button></div>'; return; }
    wrap.innerHTML = '<div class="sx' + (cur.key ? ' has-scene' : '') + '">' + sideHTML() + '<div class="sx-main" id="sx-main">' + (cur.key ? mainHTML() : '<div class="empty">左邊選一段劇情（或「＋ 新劇情」）</div>') + '</div></div>';
    if (cur.key) { setupPreview(); paintPreview(); paintStatus(); }
  }
  function sideHTML() {
    var st = ST[cur.game], q = cur.q.trim().toLowerCase(), d = draft(cur.game);
    var groups = st.order.map(function (p) {
      var f = st.files[p], keys = f.parts ? Object.keys(f.parts.scenes) : [];
      if (q) keys = keys.filter(function (k) { return k.toLowerCase().indexOf(q) >= 0 || JSON.stringify(f.parts.scenes[k]).toLowerCase().indexOf(q) >= 0; });
      return { p: p, f: f, keys: keys, changed: !!d.files[p] };
    }).filter(function (g) { return g.keys.length || (!q && g.f.error); });
    return '<div class="sx-side"><div class="sx-side-head"><input type="search" id="sx-q" placeholder="搜尋劇情 id 或台詞" value="' + esc(cur.q) + '">' +
      '<button class="sx-new" data-sx="new">新增</button></div><div class="sx-list">' + groups.map(function (g) {
        var openG = q || cur.open[g.p] || (cur.key && ST[cur.game].scenes[cur.key] === g.p);
        return '<div class="sx-file"><button class="sx-fh" data-sx="toggle" data-p="' + esc(g.p) + '">' + (openG ? '▾ ' : '▸ ') + esc(g.p.split('/').pop()) +
          ' <small>' + g.keys.length + ' 段</small>' + (g.changed ? '<i class="sx-dot"></i>' : '') + (g.f.error ? ' <small class="err">讀不起來</small>' : '') + '</button>' +
          (openG ? g.keys.map(function (k) {
            var first = (g.f.parts.scenes[k] || []).filter(function (s) { return s.text; })[0];
            return '<button class="sx-item' + (k === cur.key ? ' on' : '') + '" data-sx="open" data-k="' + esc(k) + '"><b>' + esc(k) + '</b><small>' + esc(first ? first.text.slice(0, 30) : '') + '</small></button>';
          }).join('') : '') + '</div>';
      }).join('') + '</div></div>';
  }
  function mainHTML() {
    var st = ST[cur.game], path = st.scenes[cur.key], refs = usedBy(cur.key);
    return '<div class="sx-head"><button class="sx-back" data-sx="close" aria-label="劇情列表">‹</button><div><b>' + esc(cur.key) + '</b><small>' + esc(path) + (refs.length ? '　用在：' + esc(refs.join('、')) : '') + '</small></div>' +
        '<span class="sx-status" id="sx-status"></span><button class="sx-link danger" data-sx="delscene">刪除</button></div>' +
      '<div class="sx-prevwrap"><iframe class="sx-prev" id="sx-prev" title="預覽"></iframe>' +
        '<div class="sx-prevbar"><button data-sx="prev">上一句</button><span id="sx-pos"></span><button data-sx="next">下一句</button></div></div>' +
      '<div class="sx-steps" id="sx-steps">' + stepsHTML() + '</div>';
  }
  function stepsHTML() {
    return cur.steps.map(function (s, i) {
      var sm = stepSummary(s), on = i === cur.sel;
      return '<div class="sx-step' + (on ? ' on' : '') + '" data-i="' + i + '">' +
        '<button class="sx-step-row" data-sx="sel" data-i="' + i + '"><span class="sx-n">' + (i + 1) + '</span><span class="sx-ic k-' + stepKind(s) + '">' + sm.icon + '</span>' +
          '<span class="sx-tx"><b>' + esc(sm.who) + '</b>' + (sm.extra.length ? '<em>' + esc(sm.extra.join('・')) + '</em>' : '') +
          '<span>' + esc(sm.text || '').replace(/\n/g, '<br>') + '</span>' + ((s._c || []).concat(s._ct || []).length ? '<small>// ' + esc((s._c || []).concat(s._ct || []).join(' / ')) + '</small>' : '') + '</span></button>' +
        (on ? editorHTML(s, i) : '') + '</div>';
    }).join('') + '<div class="sx-addrow end"><span>在最後加</span>' + addButtons(cur.steps.length) + '</div>';
  }
  function addButtons(at) {
    return [['text', '台詞'], ['narr', '旁白'], ['choices', '選項'], ['bg', '背景'], ['wait', '停頓'], ['other', '其他']].map(function (x) {
      return '<button data-sx="add" data-at="' + at + '" data-t="' + x[0] + '">' + x[1] + '</button>';
    }).join('');
  }
  function whoOptions(v) {
    var opts = [['', '旁白'], ['me', '我（玩家）']].concat((D().cast || []).map(function (c) { return [c.id, (c.short || c.name) + '（' + c.id + '）']; }));
    var known = opts.some(function (o) { return o[0] === (v || ''); });
    return opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === (v || '') ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') +
      '<option value="__other"' + (known ? '' : ' selected') + '>其他名字…</option>';
  }
  var KNOWN = { text: ['who', 'text', 'shake', 'headache', 'sfx', 'if', '_c'], choices: ['choices', 'title', 'if', '_c'], bg: ['bg', 'if', '_c'], wait: ['wait', 'hold', 'if', '_c'] };
  function extraOf(s) {
    var k = stepKind(s), keep = KNOWN[k];
    if (!keep) return null;
    var o = {}; Object.keys(s).forEach(function (x) { if (keep.indexOf(x) < 0) o[x] = s[x]; });
    return Object.keys(o).length ? o : null;
  }
  function editorHTML(s, i) {
    var k = stepKind(s), h = '<div class="sx-ed">';
    if (k === 'text') {
      var known = !s.who || s.who === 'me' || !!castOf(s.who);
      h += '<div class="sx-row2"><label>誰說的<select data-f="who">' + whoOptions(s.who) + '</select></label>' +
        (known ? '' : '<label>名字<input data-f="whoName" value="' + esc(s.who) + '"></label>') + '</div>' +
        '<label>台詞<textarea data-f="text" rows="3">' + esc(s.text) + '</textarea></label>' +
        '<div class="sx-row2"><label class="check"><input type="checkbox" data-f="shake"' + (s.shake ? ' checked' : '') + '>畫面晃動</label>' +
        '<label class="check"><input type="checkbox" data-f="headache"' + (s.headache ? ' checked' : '') + '>頭痛（模糊）</label>' +
        '<label>音效<input data-f="sfx" value="' + esc(s.sfx || '') + '" placeholder="例：message"></label></div>' +
        '<div class="hint">{name} = 玩家的名字（成員說的話 = 成員對玩家的稱呼）</div>';
    } else if (k === 'choices') {
      h += '<label>選項上面的問題（選填）<input data-f="title" value="' + esc(s.title || '') + '"></label>' +
        s.choices.map(function (c, j) {
          var ex = Object.assign({}, c); delete ex.text; delete ex.goto; delete ex.flag;
          return '<div class="sx-choice"><div class="sx-row2"><label>選項 ' + (j + 1) + '<input data-c="' + j + '" data-cf="text" value="' + esc(c.text) + '"></label>' +
            '<button class="del" data-sx="delchoice" data-j="' + j + '">刪除</button></div>' +
            '<div class="sx-row2"><label>選了之後跳到（label）<input data-c="' + j + '" data-cf="goto" value="' + esc(c.goto || '') + '" list="sx-labels"></label>' +
            '<label>記錄旗標<input data-c="' + j + '" data-cf="flag" value="' + esc([].concat(c.flag || []).join(', ')) + '"></label></div>' +
            '<label>其他（效果 effects、條件 if…）<textarea class="mono" data-c="' + j + '" data-cf="_json" rows="2">' + esc(Object.keys(ex).length ? JSON.stringify(ex) : '') + '</textarea></label></div>';
        }).join('') + '<button class="add-line" data-sx="addchoice">＋ 再一個選項</button>' +
        '<datalist id="sx-labels">' + cur.steps.filter(function (x) { return x.label; }).map(function (x) { return '<option value="' + esc(x.label) + '">'; }).join('') + '</datalist>';
    } else if (k === 'bg') {
      h += '<label>背景圖片（或 phone、phone-dim、black）<input data-f="bg" value="' + esc(s.bg) + '" list="sx-bgs"></label>' + bgList();
    } else if (k === 'wait') {
      h += '<label>' + (s.wait ? '停頓幾毫秒（對話框收起來）' : '停住幾毫秒（點了沒反應）') + '<input type="number" data-f="' + (s.wait ? 'wait' : 'hold') + '" value="' + esc(s.wait || s.hold) + '"></label>';
    }
    var ex = k === 'other' ? (function () { var o = Object.assign({}, s); delete o._c; return o; })() : extraOf(s);
    h += '<label>' + (k === 'other' ? '這一步（JSON）' : '條件 if（選填，JSON）') +
      '<textarea class="mono" data-f="' + (k === 'other' ? '_all' : '_if') + '" rows="2" placeholder=\'{ "flag": "旗標" }\'>' + esc(k === 'other' ? JSON.stringify(ex, null, 1) : s.if ? JSON.stringify(s.if) : '') + '</textarea></label>' +
      (k !== 'other' && ex ? '<label>其他設定（JSON）<textarea class="mono" data-f="_extra" rows="2">' + esc(JSON.stringify(ex)) + '</textarea></label>' : '') +
      '<label>註解（只有劇情檔看得到）<input data-f="_c" value="' + esc((s._c || []).concat(s._ct || []).join(' / ')) + '"></label>' +
      '<div class="sx-tools"><button data-sx="up">上移</button><button data-sx="down">下移</button><button data-sx="dup">複製</button><button class="danger" data-sx="del">刪除</button></div>' +
      '<div class="sx-addrow"><span>在下面加</span>' + addButtons(i + 1) + '</div></div>';
    return h;
  }
  function bgList() {
    var set = {};
    Object.keys(ST[cur.game].files).forEach(function (p) {
      var pt = ST[cur.game].files[p].parts; if (!pt) return;
      Object.keys(pt.scenes).forEach(function (k) { pt.scenes[k].forEach(function (s) { if (typeof s.bg === 'string') set[s.bg] = 1; }); });
    });
    if (D().storyBg) set[D().storyBg] = 1;
    return '<datalist id="sx-bgs">' + Object.keys(set).map(function (b) { return '<option value="' + esc(b) + '">'; }).join('') + '</datalist>';
  }
  // 這段劇情用在哪裡（主線排程、日程、其他劇情的 goto…）
  function usedBy(key) {
    var out = [], st = ST[cur.game];
    st.order.forEach(function (p) {
      var pt = st.files[p].parts; if (!pt) return;
      pt.story.forEach(function (x) { if (x.scene === key) out.push((x.date || '') + ' ' + ({ morning: '早上', afterschool: '放學', night: '晚上' }[x.phase] || x.phase || '')); });
    });
    var re = new RegExp('["\']' + reEsc(key) + '["\']'), files = [];
    [{ p: 'js/data.js', text: st.dataText }].concat(st.order.map(function (p) { return { p: p, text: st.files[p].text }; })).forEach(function (f) {
      var t = f.text.replace(new RegExp('(^|[\\s,{])' + reEsc(key) + '\\s*:\\s*\\['), '').replace(new RegExp('scene\\s*:\\s*["\']' + reEsc(key) + '["\']', 'g'), '');
      if (re.test(t)) files.push(f.p.split('/').pop());
    });
    return out.concat(files.length ? ['（' + files.join('、') + ' 裡有提到）'] : []);
  }
  function paintStatus() {
    var el = document.getElementById('sx-status');
    if (!el) return;
    el.className = 'sx-status ' + (cur.status || '');
    el.textContent = { editing: '…', checking: '檢查中…', saved: '✓ 已存成草稿', error: '⚠ ' + (cur.statusMsg || '沒有存') }[cur.status] || '';
  }

  /* ---------------- 預覽：遊戲的對話框 ---------------- */
  var pv = null;
  function setupPreview() {
    var G = A.GAMES[cur.game], base = A.pagesOf(cur.game), f = document.getElementById('sx-prev');
    pv = null;
    f.onload = function () { pv = f.contentDocument; paintPreview(); pv.addEventListener('click', function () { move(1); }); };
    f.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base href="' + esc(base) + '">' +
      (G.story.fonts || []).map(function (u) { return '<link rel="stylesheet" href="' + esc(u) + '">'; }).join('') +
      G.css.concat(G.story.css || []).map(function (c) { return '<link rel="stylesheet" href="' + esc(c) + '">'; }).join('') +
      '<style>html,body{background:#1b1b1f}.phone{max-height:none}</style></head><body>' +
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
  function paintPreview() {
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
    bgEl.style.backgroundImage = bg && bg !== 'phone' && bg !== 'phone-dim' && bg !== 'black' ? 'url("' + (/^https?:/.test(bg) ? bg : A.pagesOf(cur.game) + bg) + '")' : 'none';
    var box = pv.getElementById('vn-box'), who = pv.getElementById('vn-who'), tx = pv.getElementById('vn-text'), face = pv.getElementById('vn-face');
    var cur2 = steps[i], ch = pv.getElementById('vn-choices');
    if (line) {
      var name = !line.who ? '' : line.who === 'me' ? ((D().storyText || {}).defaultName || '轉學生') : (castOf(line.who) ? (castOf(line.who).short || castOf(line.who).name) : fill(line.who));
      box.style.visibility = cur2.wait ? 'hidden' : '';
      box.classList.toggle('narration', !name);
      who.textContent = name; who.hidden = !name;
      tx.textContent = fill(line.text);
      var pc = castOf(line.who);
      if (pc && pc.portrait) { face.src = A.pagesOf(cur.game) + pc.portrait; face.hidden = false; } else face.hidden = true;
    } else { box.style.visibility = 'hidden'; }
    if (cur2 && cur2.choices) {
      ch.innerHTML = (cur2.title ? '<p class="vn-ch-title">' + esc(fill(cur2.title)) + '</p>' : '') + cur2.choices.map(function (c) { return '<button type="button">' + esc(fill(c.text)) + '</button>'; }).join('');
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
    var st = ST[cur.game], path = st.scenes[key], text = st.files[path].text, a = sceneArray(text, key);
    var cms = a ? elementComments(text, a.open) : [];
    cur.key = key; cur.sel = 0; cur.status = '';
    cur.steps = A.clone(st.files[path].parts.scenes[key]).map(function (s, i) { var c = cms[i]; if (c && c.before.length) s._c = c.before; if (c && c.after.length) s._ct = c.after; return s; });
    render();
  }
  // 讀編輯區的欄位 → 改 cur.steps
  function readEditor() {
    var ed = wrap.querySelector('.sx-ed'); if (!ed) return true;
    var s = cur.steps[cur.sel], k = stepKind(s), ok = true;
    function val(f) { var el = ed.querySelector('[data-f="' + f + '"]'); return el ? (el.type === 'checkbox' ? el.checked : el.value) : undefined; }
    function json(t, f) { if (!t.trim()) return undefined; try { return JSON.parse(t); } catch (e) { ok = false; cur.status = 'error'; cur.statusMsg = f + ' 的 JSON 格式有錯'; return undefined; } }
    if (k === 'text') {
      var w = val('who'); s.who = w === '__other' ? (val('whoName') || s.who || '') : w; if (!s.who) delete s.who;
      s.text = val('text');
      ['shake', 'headache'].forEach(function (f) { if (val(f)) s[f] = true; else delete s[f]; });
      if (val('sfx')) s.sfx = val('sfx'); else delete s.sfx;
    } else if (k === 'choices') {
      if (val('title')) s.title = val('title'); else delete s.title;
      s.choices = s.choices.map(function (c, j) {
        function cv(f) { var el = ed.querySelector('[data-c="' + j + '"][data-cf="' + f + '"]'); return el ? el.value : ''; }
        var o = json(cv('_json'), '選項 ' + (j + 1)) || {};
        var n = { text: cv('text') };
        if (cv('goto').trim()) n.goto = cv('goto').trim();
        var fl = cv('flag').split(/[,，\s]+/).filter(Boolean); if (fl.length) n.flag = fl.length === 1 ? fl[0] : fl;
        Object.keys(o).forEach(function (x) { if (!(x in n)) n[x] = o[x]; });
        return n;
      });
    } else if (k === 'bg') s.bg = val('bg');
    else if (k === 'wait') { if (s.wait != null) s.wait = +val('wait') || 0; else s.hold = +val('hold') || 0; }
    if (k === 'other') {
      var all = json(val('_all'), '這一步');
      if (all) { var c0 = s._c; Object.keys(s).forEach(function (x) { delete s[x]; }); Object.assign(s, all); if (c0) s._c = c0; }
    } else {
      var iff = json(val('_if') || '', '條件'); if (iff !== undefined) s.if = iff; else if (ok) delete s.if;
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
  function refreshSteps() { var box = document.getElementById('sx-steps'); if (box) box.innerHTML = stepsHTML(); paintPreview(); }
  function newStep(t) {
    var cast = (D().cast || [])[0];
    return t === 'text' ? { who: 'me', text: '' } : t === 'narr' ? { text: '' } : t === 'choices' ? { choices: [{ text: '選項一' }, { text: '選項二' }] }
      : t === 'bg' ? { bg: D().storyBg || '' } : t === 'wait' ? { wait: 1000 } : { label: '名稱' };
  }

  wrap.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sx]');
    if (!b) return;
    var a = b.dataset.sx;
    if (a === 'reload') { ST[cur.game] = null; load(cur.game, true); return; }
    if (a === 'toggle') { cur.open[b.dataset.p] = !cur.open[b.dataset.p]; render(); return; }
    if (a === 'open') { saveNow(); openScene(b.dataset.k); return; }
    if (a === 'close') { saveNow(); cur.key = null; render(); return; }
    if (a === 'new') { newScene(); return; }
    if (a === 'delscene') { delScene(); return; }
    if (!cur.key) return;
    if (a === 'prev') { if (readEditor()) move(-1); return; }
    if (a === 'next') { if (readEditor()) move(1); return; }
    if (a === 'sel') { var i = +b.dataset.i; if (i === cur.sel) return; if (!readEditor()) return; cur.sel = i; refreshSteps(); return; }
    if (!readEditor()) return;
    var s = cur.steps[cur.sel];
    if (a === 'add') { var at = +b.dataset.at; cur.steps.splice(at, 0, newStep(b.dataset.t)); cur.sel = at; refreshSteps(); queueSave(); focusText(); return; }
    if (a === 'up' && cur.sel > 0) { cur.steps.splice(cur.sel - 1, 0, cur.steps.splice(cur.sel, 1)[0]); cur.sel--; }
    else if (a === 'down' && cur.sel < cur.steps.length - 1) { cur.steps.splice(cur.sel + 1, 0, cur.steps.splice(cur.sel, 1)[0]); cur.sel++; }
    else if (a === 'dup') { var cp = A.clone(s); delete cp._c; delete cp._ct; cur.steps.splice(cur.sel + 1, 0, cp); cur.sel++; }
    else if (a === 'del') { if (cur.steps.length === 1) { A.toast('一段劇情至少要有一句'); return; } cur.steps.splice(cur.sel, 1); cur.sel = Math.min(cur.sel, cur.steps.length - 1); }
    else if (a === 'addchoice') s.choices.push({ text: '新的選項' });
    else if (a === 'delchoice') { if (s.choices.length < 2) { A.toast('至少要有一個選項'); return; } s.choices.splice(+b.dataset.j, 1); }
    else return;
    refreshSteps(); queueSave();
  });
  function focusText() { setTimeout(function () { var t = wrap.querySelector('.sx-ed textarea[data-f=text], .sx-ed input'); if (t) t.focus(); }, 30); }
  wrap.addEventListener('input', function (e) {
    if (e.target.id === 'sx-q') { cur.q = e.target.value; var side = wrap.querySelector('.sx-side'); var pos = e.target.selectionStart; side.outerHTML = sideHTML(); var q2 = document.getElementById('sx-q'); q2.focus(); q2.setSelectionRange(pos, pos); return; }
    if (!cur.key || !e.target.closest('.sx-ed')) return;
    if (readEditor()) {
      // 只更新那一列的摘要和預覽（不重畫編輯區，打字不會被打斷）
      var row = wrap.querySelector('.sx-step.on .sx-tx'), sm = stepSummary(cur.steps[cur.sel]);
      if (row) row.innerHTML = '<b>' + esc(sm.who) + '</b>' + (sm.extra.length ? '<em>' + esc(sm.extra.join('・')) + '</em>' : '') + '<span>' + esc(sm.text || '').replace(/\n/g, '<br>') + '</span>';
      paintPreview(); queueSave();
    }
  });
  wrap.addEventListener('change', function (e) {
    if (!cur.key || !e.target.closest('.sx-ed')) return;
    if (e.target.matches('[data-f=who]')) { if (readEditor()) { refreshSteps(); queueSave(); } }
  });

  function newScene() {
    var st = ST[cur.game], withScenes = st.order.filter(function (p) { return scenesBlock(st.files[p].text); });
    A.ask('新的劇情', [
      { key: 'k', label: '劇情 id（英文、數字、底線，例如 d0915）', value: '' },
      { key: 'p', label: '放在哪個檔案', type: 'select', value: withScenes[withScenes.length - 1], options: withScenes.map(function (p) { return [p, p.split('/').pop()]; }) }
    ], '新增').then(function (v) {
      if (!v) return;
      var k = v.k.trim();
      if (!/^[A-Za-z_][\w-]*$/.test(k)) { A.toast('劇情 id 只能用英文、數字、底線，開頭不能是數字'); return; }
      if (st.scenes[k]) { A.toast('已經有「' + k + '」了'); return; }
      var steps = [{ text: '' }];
      writeScene(cur.game, v.p, k, steps, 'add').then(function (ok) {
        if (!ok) { A.toast(cur.statusMsg || '沒有新增', 4000); return; }
        cur.open[v.p] = true; openScene(k); focusText();
        A.toast('已新增：記得到「主線排程」或其他地方把它排進遊戲');
      });
    });
  }
  function delScene() {
    var key = cur.key, path = ST[cur.game].scenes[key], refs = usedBy(key);
    A.confirmPop('刪除劇情「' + key + '」？' + (refs.length ? '\n⚠ 它還用在：' + refs.join('、') + '（那些地方也要改）' : ''), '刪除', true).then(function (ok) {
      if (!ok) return;
      clearTimeout(saveTimer);
      writeScene(cur.game, path, key, [], 'remove').then(function (done) {
        if (!done) { A.toast(cur.statusMsg || '沒有刪除', 4000); return; }
        cur.key = null; render(); A.toast('已刪除（按「送出」後遊戲裡才會拿掉）');
      });
    });
  }

  A.onChange(function (what) {
    if (what === 'mode' || what === 'game' || what === 'sent' || what === 'init') render();
  });
  window.SORT_STORY = { load: load, state: function (g) { return ST[g]; }, render: render,
    _test: { sceneArray: sceneArray, replaceScene: replaceScene, addScene: addScene, removeScene: removeScene, elementComments: elementComments, stepsText: stepsText } };
})();
