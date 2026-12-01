/* =========================================================
 * SORT：快速整理文字、照片，直接上傳到 SOSHO／RIIIIZE 的 GitHub
 *   遊戲裡的 js/sort-data.js（window.SORT_ITEMS）= 這裡整理的所有內容
 *   遊戲的 js/sort-merge.js 會把它們併進遊戲資料（不改遊戲畫面）
 * ========================================================= */
(function () {
  'use strict';

  /* ---------------- 設定 ---------------- */
  var GAMES = {
    sosho: {
      name: 'SOSHO', repo: '1ndng/sosho', apps: ['ig', 'forum', 'kakao'],
      // SOSHO 的自動整理會把 images/ 底下子資料夾的圖片搬出來，所以直接放 images/
      imgPath: function (id, k) { return 'images/sort_' + id + '_' + k + '.jpg'; },
      hasFrom: false
    },
    riiiize: {
      name: 'RIIIIZE', repo: '1ndng/RiiiiZE', apps: ['ig', 'x', 'photos', 'notes', 'kakao'],
      imgPath: function (id, k) { return 'images/sort/' + id + '_' + k + '.jpg'; },
      hasFrom: true
    }
  };
  var GAME_IDS = ['sosho', 'riiiize'];
  var DATA_FILE = 'js/sort-data.js';
  var MAX_SIDE = 1440, JPEG_Q = 0.86;

  var APPS = {
    ig:     { label: 'IG',     full: 'Instagram' },
    x:      { label: 'X',      full: 'X' },
    photos: { label: '相簿',   full: '相簿' },
    notes:  { label: '備忘錄', full: '備忘錄' },
    forum:  { label: '論壇',   full: '論壇' },
    kakao:  { label: 'Kakao',  full: 'KakaoTalk' }
  };
  // 遊戲裡的狀態
  var STATUS = {
    ig: [
      ['public', '公開', '放在帳號的貼文裡'],
      ['private', '私密', '放在「典藏」：只有登入這個帳號才看得到'],
      ['trash', '垃圾桶', '遊戲裡不顯示（留在 SORT，隨時可以改回來）']
    ],
    x: [
      ['public', '公開', '出現在時間軸、個人檔案'],
      ['trash', '垃圾桶', '遊戲裡不顯示（留在 SORT，隨時可以改回來）']
    ],
    photos: [
      ['public', '公開', '放在圖庫'],
      ['private', '私密', '只在「已隱藏」相簿'],
      ['trash', '垃圾桶', '放在「最近刪除」'],
      ['draft', '草稿', '遊戲裡不顯示']
    ],
    notes: [
      ['public', '公開', '一般備忘錄'],
      ['private', '私密', '上鎖：要輸入密碼才看得到'],
      ['trash', '垃圾桶', '遊戲裡不顯示（留在 SORT，隨時可以改回來）']
    ],
    forum: [
      ['public', '公開', '放在論壇的文章列表'],
      ['trash', '垃圾桶', '遊戲裡不顯示（留在 SORT，隨時可以改回來）']
    ],
    kakao: [
      ['public', '公開', '放進聊天室（接在原本的訊息後面，照日期排）'],
      ['trash', '垃圾桶', '遊戲裡不顯示（留在 SORT，隨時可以改回來）']
    ]
  };
  // KakaoTalk 訊息種類
  var MSG_KINDS = [['text', '文字'], ['image', '照片'], ['recalled', '已收回'], ['expired', '過期照片'], ['voice', '語音通話'], ['video', '視訊通話']];
  var STATUS_LABEL = { public: '公開', private: '私密', trash: '垃圾桶', draft: '草稿' };
  var NUMS = {
    ig: [['likes', '按讚數'], ['commentsCount', '留言數'], ['reposts', '轉發數'], ['shares', '分享數'], ['saves', '收藏數']],
    x:  [['likes', '喜歡數'], ['reposts', '轉推數'], ['saves', '書籤數'], ['views', '查看次數']]
  };
  var MAX_IMAGES = { ig: 20, x: 4, photos: 30, notes: 0, forum: 0, kakao: 0 };

  /* ---------------- 狀態 ---------------- */
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('sort_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('sort_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var S = {
    token: LS.get('token', ''),
    branches: LS.get('branches', {}),   // 自己指定的分支（不寫 = repo 預設分支）
    game: LS.get('game', 'riiiize'),
    appFilter: 'all', statusFilter: 'all', q: '',
    g: {}                                 // 每個遊戲：{ state, branch, items, accounts, error }
  };
  if (!GAMES[S.game]) S.game = 'riiiize';
  GAME_IDS.forEach(function (id) { S.g[id] = { state: 'idle', items: [], accounts: { ig: [], x: [], kakao: [], forum: [] } }; });

  /* ---------------- 小工具 ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var toastT;
  function toast(msg, ms) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, ms || 2200);
  }
  function busy(msg) { $('#busy').hidden = !msg; if (msg) $('#busy-text').textContent = msg; }
  function rawUrl(game, path) {
    if (/^(https?:|data:|blob:)/.test(path)) return path;
    return 'https://raw.githubusercontent.com/' + GAMES[game].repo + '/' + encodeURIComponent(S.g[game].branch || 'HEAD').replace(/%2F/g, '/') + '/' + path;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // 2025-09-01 → 2025年9月1日；13:05 → 下午 1:05
  function zhDate(iso) { var p = (iso || '').split('-'); return p.length === 3 ? (+p[0]) + '年' + (+p[1]) + '月' + (+p[2]) + '日' : ''; }
  function zhTime(hm) {
    var p = (hm || '').split(':'); if (p.length < 2) return '';
    var h = +p[0]; return (h < 12 ? '上午 ' : '下午 ') + (h % 12 || 12) + ':' + p[1];
  }
  function mdText(iso) { var p = (iso || '').split('-'); return p.length === 3 ? (+p[1]) + '月' + (+p[2]) + '日' : ''; }
  function slashDate(iso) { var p = (iso || '').split('-'); return p.length === 3 ? (+p[0]) + '/' + (+p[1]) + '/' + (+p[2]) : ''; }

  /* ---------------- GitHub API ---------------- */
  function gh(path, opt) {
    opt = opt || {};
    var headers = { 'Accept': opt.raw ? 'application/vnd.github.raw' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (S.token) headers.Authorization = 'Bearer ' + S.token;
    if (opt.body) headers['Content-Type'] = 'application/json';
    return fetch('https://api.github.com' + path + (path.indexOf('?') < 0 ? '?' : '&') + '_=' + Date.now(), {
      method: opt.method || 'GET', headers: headers, body: opt.body ? JSON.stringify(opt.body) : undefined, cache: 'no-store'
    }).then(function (r) {
      if (r.status === 404 && opt.allow404) return null;
      if (!r.ok) return r.text().then(function (t) {
        var msg = t; try { msg = JSON.parse(t).message; } catch (e) {}
        var err = new Error(r.status + ' ' + msg); err.status = r.status; throw err;
      });
      return opt.raw ? r.text() : r.json();
    });
  }
  function errText(e) {
    if (e && e.status === 401) return 'Token 無效或過期，請到設定重新輸入';
    if (e && e.status === 403) return 'Token 沒有權限（需要這個 repo 的 Contents 讀寫權限），或 GitHub 暫時限制次數';
    if (e && e.status === 404) return '找不到 repo 或分支（Token 要能讀這個 repo）';
    return (e && e.message) || String(e);
  }

  function parseItems(text) {
    if (text == null) return null;
    var i = text.indexOf('['), j = text.lastIndexOf(']');
    if (i < 0 || j < i) return [];
    return JSON.parse(text.slice(i, j + 1));
  }
  function itemsFile(items) {
    return '/* 自動產生，不用手動修改：SORT 網頁整理的內容（js/sort-merge.js 會併進遊戲） */\n' +
      'window.SORT_ITEMS = ' + JSON.stringify(items, null, 1) + ';\n';
  }

  /* ---------------- 讀取遊戲資料 ---------------- */
  function loadGame(id, force) {
    var g = S.g[id], G = GAMES[id];
    if (!force && (g.state === 'loading' || g.state === 'ready')) return Promise.resolve();
    g.state = 'loading'; g.error = ''; render();
    var branchP = S.branches[id] ? Promise.resolve(S.branches[id])
      : gh('/repos/' + G.repo).then(function (r) { return r.default_branch; });
    return branchP.then(function (branch) {
      g.branch = branch;
      var q = '?ref=' + encodeURIComponent(branch);
      return Promise.all([
        gh('/repos/' + G.repo + '/contents/' + DATA_FILE + q, { raw: true, allow404: true }),
        gh('/repos/' + G.repo + '/contents/js/data.js' + q, { raw: true, allow404: true })
          .then(function (code) { return code ? readAccounts(code) : null; })
          .catch(function () { return null; })
      ]);
    }).then(function (res) {
      if (res[0] == null) { g.state = 'nosupport'; g.items = []; }
      else { g.items = parseItems(res[0]) || []; g.state = 'ready'; }
      if (res[1]) g.accounts = res[1];
      render();
    }).catch(function (e) { g.state = 'error'; g.error = errText(e); render(); });
  }

  // 在隔離的 iframe 裡執行遊戲的 data.js，只拿出帳號清單
  function readAccounts(code) {
    return new Promise(function (resolve) {
      var f = document.createElement('iframe');
      f.setAttribute('sandbox', 'allow-scripts');
      f.style.display = 'none';
      var done = false;
      function finish(v) { if (done) return; done = true; window.removeEventListener('message', onMsg); f.remove(); resolve(v); }
      function onMsg(e) { if (e.source === f.contentWindow && e.data && e.data.sortAccounts) finish(e.data.sortAccounts); }
      window.addEventListener('message', onMsg);
      var extract = '(' + function () {
        var D = window.SITE_DATA || {}, ig = D.instagram || {}, out = { ig: [], x: [] };
        function nm(a) { return a.name || ''; }
        if (ig.username) out.ig.push({ id: ig.username, name: nm(ig) });
        (ig.otherAccounts || []).concat(ig.searchOnlyAccounts || []).forEach(function (a) { if (a.username) out.ig.push({ id: a.username, name: nm(a) }); });
        ((D.x || {}).accounts || []).forEach(function (a) { if (a.handle) out.x.push({ id: a.handle, name: nm(a) }); });
        // KakaoTalk 聊天室：自己的聊天室、好友、群組（群組成員：members，或照 activity 從成員的 activities 找）
        var K = D.kakao || {}, fr = K.friends || [];
        function fname(id) { var f = fr.filter(function (x) { return x.id === id; })[0]; return f ? (f.name || id) : id; }
        out.kakao = [];
        if (K.me) out.kakao.push({ id: 'me', name: (K.me.name || '我') + '（自己的聊天室）', self: true, members: [] });
        fr.forEach(function (f) { if (f.id) out.kakao.push({ id: f.id, name: f.name || f.id, members: [] }); });
        (K.groups || []).forEach(function (g) {
          var ms = g.members;
          if (!ms && g.activity) ms = (D.cast || []).filter(function (c) { return (c.activities || []).indexOf(g.activity) >= 0; })
            .map(function (c) { return (fr.filter(function (f) { return f.cast === c.id; })[0] || {}).id; }).filter(Boolean);
          ms = ms || [];
          out.kakao.push({ id: g.id, name: g.name || ms.map(fname).join(', '), group: true, members: ms.map(function (id) { return { id: id, name: fname(id) }; }) });
        });
        // 論壇：出現過的匿名代碼
        out.forum = [];
        if (D.forum) {
          var seen = {};
          (D.forum.posts || []).forEach(function (p) {
            [p.author].concat((p.comments || []).map(function (c) { return c.name; })).forEach(function (n) {
              if (n && !seen[n]) { seen[n] = 1; out.forum.push({ id: n, name: '' }); }
            });
          });
        }
        parent.postMessage({ sortAccounts: out }, '*');
      } + ')();';
      f.srcdoc = '<script>' + code.replace(/<\/script/gi, '<\\/script') + '\n<\/script><script>' + extract + '<\/script>';
      document.body.appendChild(f);
      setTimeout(function () { finish(null); }, 6000);
    });
  }

  /* ---------------- 上傳（一次 commit：照片＋sort-data.js） ---------------- */
  function blobB64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1]); };
      r.onerror = rej; r.readAsDataURL(blob);
    });
  }
  // mutate(items) 回傳新的 items；files = [{ path, blob }]；removePaths = 不再用到的照片
  function commit(gameId, mutate, files, removePaths, message) {
    var G = GAMES[gameId], g = S.g[gameId], base = '/repos/' + G.repo;
    if (!S.token) return Promise.reject(new Error('請先到右上角「設定」輸入 GitHub Token'));
    var blobShas = {};
    function uploadBlobs() {
      var i = 0;
      function next() {
        if (i >= files.length) return Promise.resolve();
        var f = files[i++];
        if (blobShas[f.path]) return next();
        busy('上傳照片 ' + i + '／' + files.length + '…');
        return blobB64(f.blob).then(function (b64) {
          return gh(base + '/git/blobs', { method: 'POST', body: { content: b64, encoding: 'base64' } });
        }).then(function (r) { blobShas[f.path] = r.sha; return next(); });
      }
      return next();
    }
    function attempt(n, withRemovals) {
      var headSha, newItems;
      busy('寫入 ' + G.name + '…');
      return gh(base + '/git/ref/heads/' + encodeURIComponent(g.branch)).then(function (ref) {
        headSha = ref.object.sha;
        return Promise.all([
          gh(base + '/git/commits/' + headSha),
          gh(base + '/contents/' + DATA_FILE + '?ref=' + headSha, { raw: true, allow404: true })
        ]);
      }).then(function (r) {
        var cur = parseItems(r[1]);
        if (cur == null) { var e = new Error('nosupport'); e.nosupport = true; throw e; }
        newItems = mutate(cur);
        var tree = files.map(function (f) { return { path: f.path, mode: '100644', type: 'blob', sha: blobShas[f.path] }; });
        tree.push({ path: DATA_FILE, mode: '100644', type: 'blob', content: itemsFile(newItems) });
        // 還有別筆在用的照片不刪（例如「複製成新的一筆」共用同一張）
        if (withRemovals) (removePaths || []).forEach(function (p) {
          var used = newItems.some(function (x) { return (x.images || []).indexOf(p) >= 0; });
          if (!used && !/^(https?:|data:|blob:)/.test(p)) tree.push({ path: p, mode: '100644', type: 'blob', sha: null });
        });
        return gh(base + '/git/trees', { method: 'POST', body: { base_tree: r[0].tree.sha, tree: tree } });
      }).then(function (tree) {
        return gh(base + '/git/commits', { method: 'POST', body: { message: message + '\n\n（由 SORT 網頁送出）', tree: tree.sha, parents: [headSha] } });
      }).then(function (c) {
        return gh(base + '/git/refs/heads/' + encodeURIComponent(g.branch), { method: 'PATCH', body: { sha: c.sha } });
      }).then(function () {
        g.items = newItems; return newItems;
      }).catch(function (e) {
        if (e.nosupport) throw e;
        // 照片刪除失敗（例如檔案本來就不在）→ 不刪照片再試；同時有人推了新 commit → 重新來一次
        if (e.status === 422 && withRemovals && removePaths && removePaths.length) return attempt(n, false);
        if (e.status === 422 && n < 3) return attempt(n + 1, withRemovals);
        throw e;
      });
    }
    return uploadBlobs().then(function () { return attempt(0, true); }).then(function (v) { busy(''); return v; }, function (e) { busy(''); throw e; });
  }

  /* ---------------- 照片：縮小、轉 JPG ---------------- */
  function processImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, MAX_SIDE / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res({ blob: b, url: URL.createObjectURL(b) }) : rej(new Error('轉檔失敗')); }, 'image/jpeg', JPEG_Q);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('這個檔案打不開：' + file.name)); };
      img.src = url;
    });
  }

  /* ---------------- 主畫面 ---------------- */
  function cur() { return S.g[S.game]; }
  function render() {
    $('#game-tabs').innerHTML = GAME_IDS.map(function (id) {
      return '<button data-game="' + id + '" class="' + (id === S.game ? 'on' : '') + '">' + GAMES[id].name + '</button>';
    }).join('');
    var G = GAMES[S.game], g = cur();
    if (S.appFilter !== 'all' && G.apps.indexOf(S.appFilter) < 0) S.appFilter = 'all';
    var items = g.items;
    function count(fn) { return items.filter(fn).length; }
    $('#app-filter').innerHTML = [['all', '全部']].concat(G.apps.map(function (a) { return [a, APPS[a].full]; })).map(function (a) {
      var n = a[0] === 'all' ? items.length : count(function (it) { return it.app === a[0]; });
      return '<button class="chip' + (S.appFilter === a[0] ? ' on' : '') + '" data-appf="' + a[0] + '">' + esc(a[1]) + '<b>' + n + '</b></button>';
    }).join('');
    $('#status-filter').innerHTML = [['all', '所有狀態'], ['public', '公開'], ['private', '私密'], ['trash', '垃圾桶'], ['draft', '草稿']].map(function (s) {
      var n = s[0] === 'all' ? null : count(function (it) { return it.status === s[0] && (S.appFilter === 'all' || it.app === S.appFilter); });
      if (s[0] === 'draft' && !n) return '';
      return '<button class="chip' + (S.statusFilter === s[0] ? ' on' : '') + '" data-stf="' + s[0] + '">' + esc(s[1]) + (n != null ? '<b>' + n + '</b>' : '') + '</button>';
    }).join('');
    renderList();
  }

  function renderList() {
    var g = cur(), G = GAMES[S.game], box = $('#list'), banner = '';
    if (!S.token) banner += '<div class="banner">還沒有設定 GitHub Token：可以看，但不能送出。<button data-open-settings>去設定</button></div>';
    if (g.state === 'loading' || g.state === 'idle') { box.innerHTML = banner + '<div class="empty"><span class="spin"></span><br>讀取 ' + G.name + '…</div>'; return; }
    if (g.state === 'error') { box.innerHTML = banner + '<div class="banner err">讀取失敗：' + esc(g.error) + '<br><button data-reload>重新讀取</button>　<button data-open-settings>設定</button></div>'; return; }
    if (g.state === 'nosupport') {
      box.innerHTML = banner + '<div class="banner err">' + G.name + ' 的分支「' + esc(g.branch) + '」還沒有 SORT 支援（找不到 ' + DATA_FILE + '）。' +
        '<br>請先把加上 SORT 支援的分支（claude/busy-mccarthy-ki78al）合併進「' + esc(g.branch) + '」，或在設定裡改用那個分支。<br><button data-reload>重新讀取</button>　<button data-open-settings>設定</button></div>';
      return;
    }
    var q = S.q.trim().toLowerCase();
    var list = g.items.filter(function (it) {
      if (S.appFilter !== 'all' && it.app !== S.appFilter) return false;
      if (S.statusFilter !== 'all' && it.status !== S.statusFilter) return false;
      if (q) {
        var hay = [it.title, it.text, it.memo, it.account, it.place, it.time, it.date, roomName(S.game, it.room)]
          .concat((it.comments || []).map(function (c) { return c.by + ' ' + c.text; }))
          .concat((it.messages || []).map(function (m) { return m.text || ''; })).join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    if (!list.length) {
      box.innerHTML = banner + '<div class="empty">' + (g.items.length ? '沒有符合的內容' : '還沒有任何內容<br><button data-new>＋ 新增第一筆</button>') + '</div>';
      return;
    }
    box.innerHTML = banner + list.map(function (it) {
      var imgs = allImages(it), first = imgs[0];
      var thumb = first ? '<div class="thumb" style="background-image:url(\'' + esc(rawUrl(S.game, first)) + '\')">' + (imgs.length > 1 ? '<span class="n">' + imgs.length + '</span>' : '') + '</div>'
        : '<div class="thumb">' + ({ notes: '📝', kakao: '💬', forum: '🗨️' }[it.app] || 'Aa') + '</div>';
      var when = it.app === 'ig' ? it.time : it.date || it.time;
      var who = it.app === 'kakao' ? roomName(S.game, it.room) : it.account ? (it.app === 'forum' ? '' : '@') + it.account : '';
      var line = it.app === 'forum' ? it.title : it.app === 'kakao' ? msgPreview(it) : it.text;
      return '<button class="card" data-edit="' + esc(it.id) + '">' + thumb +
        '<div class="body"><div class="meta"><span class="tag ' + it.app + '">' + esc(APPS[it.app] ? APPS[it.app].label : it.app) + '</span>' +
          '<span class="st ' + esc(it.status) + '">' + esc(STATUS_LABEL[it.status] || it.status) + '</span>' +
          (who ? '<span>' + esc(who) + '</span>' : '') + (when ? '<span>· ' + esc(when) + '</span>' : '') + '</div>' +
          (line ? '<div class="txt">' + esc(line) + '</div>' : '') +
          (it.memo ? '<div class="memo">📌 ' + esc(it.memo) + '</div>' : '') +
        '</div></button>';
    }).join('');
  }

  // 一筆裡所有的照片（主照片＋留言、訊息裡的照片）
  function allImages(it) {
    return (it.images || []).concat((it.comments || []).concat(it.messages || []).map(function (r) { return r.image; }).filter(Boolean));
  }
  function roomsOf(game) { return (S.g[game].accounts || {}).kakao || []; }
  function roomOf(game, id) { return roomsOf(game).filter(function (r) { return r.id === id; })[0] || null; }
  function roomName(game, id) { var r = roomOf(game, id); return r ? r.name : (id || ''); }
  function msgPreview(it) {
    return (it.messages || []).map(function (m) {
      var k = m.kind || 'text';
      return k === 'text' ? m.text : '[' + (MSG_KINDS.filter(function (x) { return x[0] === k; })[0] || ['', ''])[1] + ']';
    }).filter(Boolean).join(' / ');
  }

  /* ---------------- 編輯 ---------------- */
  var E = null;   // { item, isNew, imgs: [{ path } | { blob, url }], game }

  function blankItem(app) {
    return { id: uid(), app: app, account: '', images: [], text: '', memo: '', status: 'public', comments: [] };
  }
  function openEditor(id) {
    var g = cur(), G = GAMES[S.game];
    var it = id ? g.items.filter(function (x) { return x.id === id; })[0] : null;
    var app = S.appFilter !== 'all' ? S.appFilter : (LS.get('lastApp_' + S.game) || G.apps[0]);
    if (G.apps.indexOf(app) < 0) app = G.apps[0];
    E = { game: S.game, isNew: !it, item: it ? clone(it) : blankItem(app) };
    E.item.comments = E.item.comments || [];
    E.item.messages = E.item.messages || [];
    // 留言、訊息裡的照片：_img = { path }（已上傳）或 { blob, url }（新加的）
    E.item.comments.concat(E.item.messages).forEach(function (r) { if (r.image) r._img = { path: r.image }; });
    E.imgs = (E.item.images || []).map(function (p) { return { path: p }; });
    E.origImages = allImages(E.item);
    if (E.isNew) prefill();
    renderEditor();
    $('#editor').hidden = false; $('#editor').scrollTop = 0;
    document.body.style.overflow = 'hidden';
  }
  // 新的一筆：帶入上次用的帳號／聊天室
  function prefill() {
    var it = E.item, app = it.app;
    if (app === 'kakao') {
      var rooms = roomsOf(E.game), last = LS.get('lastRoom_' + E.game);
      if (!roomOf(E.game, it.room)) it.room = roomOf(E.game, last) ? last : (rooms[0] ? rooms[0].id : '');
      if (!it.messages.length) it.messages.push({ from: 'me', kind: 'text', text: '' });
      return;
    }
    var acc = accountsFor(app), lastA = LS.get('lastAcc_' + E.game + '_' + app);
    if (app === 'ig' || app === 'x' || app === 'forum') {
      if (!it.account || (acc.length && !acc.some(function (a) { return a.id === it.account; }) && app !== 'forum'))
        it.account = lastA || (app === 'forum' ? '' : acc[0] ? acc[0].id : '');
    }
  }
  function closeEditor() {
    if (E) E.imgs.concat((E.item.comments || []).concat(E.item.messages || []).map(function (r) { return r._img; }).filter(Boolean))
      .forEach(function (x) { if (x.url) URL.revokeObjectURL(x.url); });
    E = null; $('#editor').hidden = true; document.body.style.overflow = '';
  }
  function accountsFor(app) {
    var a = (E ? S.g[E.game] : cur()).accounts || {};
    return app === 'x' ? (a.x || []) : app === 'ig' ? (a.ig || []) : app === 'forum' ? (a.forum || []) : [];
  }

  function field(label, html, hint) {
    return '<div class="row"><label>' + esc(label) + '</label>' + html + (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>';
  }
  function inp(name, val, ph, type, extra) {
    return '<input type="' + (type || 'text') + '" data-f="' + name + '" value="' + esc(val == null ? '' : val) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + (extra || '') + '>';
  }

  function renderEditor() {
    var it = E.item, G = GAMES[E.game], app = it.app, maxImg = MAX_IMAGES[app];
    var accs = accountsFor(app);
    var h = '<div class="sheet-in">' +
      '<div class="sheet-head"><button class="link" data-close>取消</button><b>' + (E.isNew ? '新增' : '編輯') + '</b><button class="link r" data-save>送出</button></div>';

    // 1. 放進哪個遊戲、哪個 App
    h += '<div class="group-title">放進哪裡</div><div class="group">' +
      '<div class="row"><div class="lbl">遊戲</div><div class="seg">' + GAME_IDS.map(function (id) {
        return '<button data-egame="' + id + '" class="' + (id === E.game ? 'on' : '') + '"' + (E.isNew ? '' : ' disabled') + '>' + GAMES[id].name + '</button>';
      }).join('') + '</div>' + (E.isNew ? '' : '<div class="hint">已送出的內容不能換遊戲（可以刪掉再新增）</div>') + '</div>' +
      '<div class="row"><div class="lbl">App</div><div class="seg">' + G.apps.map(function (a) {
        return '<button data-eapp="' + a + '" class="' + (a === app ? 'on' : '') + '">' + esc(APPS[a].full) + '</button>';
      }).join('') + '</div>' + (E.game === 'sosho' ? '<div class="hint">SOSHO 遊戲裡沒有 X、相簿、備忘錄；RIIIIZE 沒有論壇</div>' : '') + '</div>';
    if (app === 'kakao') {
      var rooms = roomsOf(E.game);
      h += field('聊天室', '<select data-f="room">' + (roomOf(E.game, it.room) || !it.room ? '' : '<option value="' + esc(it.room) + '">' + esc(it.room) + '</option>') +
        rooms.map(function (r) { return '<option value="' + esc(r.id) + '"' + (r.id === it.room ? ' selected' : '') + '>' + esc((r.group ? '👥 ' : '') + r.name) + '</option>'; }).join('') + '</select>',
        rooms.length ? '' : '讀不到聊天室清單（請到設定確認 Token），可以先存草稿');
    }
    if (app === 'ig' || app === 'x') {
      h += field(app === 'x' ? '發文的帳號' : '帳號',
        inp('account', it.account, accs.length ? '選擇或輸入帳號' : '輸入帳號', 'text', ' list="dl-acc" autocapitalize="off" autocomplete="off"') +
        '<datalist id="dl-acc">' + accs.map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + '</option>'; }).join('') + '</datalist>',
        accs.length ? '可選的帳號：' + accs.map(function (a) { return esc(a.id); }).join('、') : '');
    }
    h += '</div>';

    // 2. 照片
    if (maxImg) {
      h += '<div class="group-title">照片' + (app === 'x' ? '（最多 4 張）' : '') + (app === 'ig' || app === 'photos' ? '（至少 1 張）' : '') + '</div><div class="group"><div class="row"><div class="photos">' +
        E.imgs.map(function (x, i) {
          var src = x.url || rawUrl(E.game, x.path);
          return '<div class="ph" style="background-image:url(\'' + esc(src) + '\')"><span class="no">' + (i + 1) + '</span>' +
            '<button class="x" data-rmimg="' + i + '" aria-label="移除">✕</button>' +
            '<div class="mv">' + (i ? '<button data-mvimg="' + i + '" data-d="-1">◀</button>' : '<span></span>') +
            (i < E.imgs.length - 1 ? '<button data-mvimg="' + i + '" data-d="1">▶</button>' : '') + '</div></div>';
        }).join('') +
        (E.imgs.length < maxImg ? '<label class="ph-add"><span>＋</span>加照片<input type="file" accept="image/*" multiple hidden data-addimg></label>' : '') +
        '</div>' + (app === 'photos' && E.imgs.length > 1 ? '<div class="hint">每張照片會各自變成相簿裡的一張（日期、說明相同）</div>' : '') + '</div></div>';
    }

    // 3. 內容
    if (app === 'kakao') h += kakaoHTML(it);
    else if (app === 'forum') h += forumHTML(it);
    else {
    h += '<div class="group-title">內容</div><div class="group">';
    var textLabel = { ig: '內文', x: '內文', photos: '說明（照片資訊裡的一句話）', notes: '內容（第一行＝標題）' }[app];
    h += field(textLabel, '<textarea data-f="text" placeholder="' + (app === 'notes' ? '標題\n內容…' : '') + '">' + esc(it.text) + '</textarea>');
    if (app === 'photos') h += field('地點', inp('place', it.place, '例：首爾'));
    if (app === 'notes' && it.status === 'private') h += field('上鎖時列表顯示的標題', inp('lockedTitle', it.lockedTitle, '例：（已鎖定）'), '不寫 = 照樣顯示第一行');
    // 日期時間
    h += '<div class="row"><div class="lbl">日期、時間</div><div class="cols">' + inp('dateISO', it.dateISO, '', 'date') + inp('timeHM', it.timeHM, '', 'time') + '</div>' +
      '<div class="hint">' + dateHint(it) + '</div></div>';
    if (app === 'ig') h += field('貼文下方顯示的時間', inp('time', it.time, it.dateISO ? mdText(it.dateISO) : '例：7月16日'), '不寫 = 用上面的日期（' + esc(mdText(it.dateISO) || '月日') + '）');
    if (app === 'x') h += field('時間軸上的時間', inp('time', it.time, '例：1小時、3天、9月1日'));
    if (G.hasFrom) h += field('哪天起出現在遊戲裡', inp('fromISO', it.fromISO, '', 'date'), '遊戲裡的日期；不寫 = 一開始就有');
    if (app === 'photos') h += '<div class="row"><label class="check"><input type="checkbox" data-f="favorite"' + (it.favorite ? ' checked' : '') + '>放進「喜好項目」</label></div>';
    if (app === 'notes') h += '<div class="row"><label class="check"><input type="checkbox" data-f="pinned"' + (it.pinned ? ' checked' : '') + '>釘選</label></div>';
    if (app === 'photos' && it.status === 'trash') h += field('最近刪除：剩幾天', inp('deletedDays', it.deletedDays, '30', 'number', ' inputmode="numeric" min="1"'));
    h += '</div>';
    }

    // 4. 互動數字、留言
    if (NUMS[app]) {
      h += '<div class="group-title">' + (app === 'x' ? '互動數字' : '按讚、留言、收藏…') + '</div><div class="group"><div class="row"><div class="num-grid">' +
        NUMS[app].map(function (n) {
          return '<label>' + esc(n[1]) + inp(n[0], it[n[0]], '0', 'number', ' inputmode="numeric" min="0"') + '</label>';
        }).join('') + '</div></div>';
      if (app === 'ig') h += field('按讚的人（帳號）', inp('likedBy', it.likedBy, '例：252525252_', 'text', ' list="dl-acc" autocapitalize="off"'), '用這個帳號看時，愛心是紅的');
      var cl = app === 'x' ? '回覆' : '留言';
      h += '<div class="row"><div class="lbl">' + cl + '</div>' + it.comments.map(function (c, i) {
        return '<div class="cmt">' +
          '<input type="text" data-c="' + i + '" data-cf="by" value="' + esc(c.by) + '" placeholder="帳號" list="dl-acc" autocapitalize="off">' +
          '<input type="text" data-c="' + i + '" data-cf="time" value="' + esc(c.time) + '" placeholder="時間（例：1天）">' +
          '<button class="del" data-rmc="' + i + '">刪除</button>' +
          '<textarea data-c="' + i + '" data-cf="text" placeholder="' + cl + '內容">' + esc(c.text) + '</textarea></div>';
      }).join('') + '<button class="add-line" data-addc>＋ 新增' + cl + '</button></div></div>';
    }

    // 5. 遊戲裡的狀態
    h += '<div class="group-title">遊戲裡的狀態</div><div class="group"><div class="status-pick">' + STATUS[app].map(function (s) {
      return '<button data-st="' + s[0] + '" class="' + (it.status === s[0] ? 'on' : '') + '"><span class="dot"></span><span><b>' + esc(s[1]) + '</b><small>' + esc(s[2]) + '</small></span></button>';
    }).join('') + '</div></div>';

    // 6. 備註
    h += '<div class="group-title">備註（只有 SORT 看得到）</div><div class="group">' +
      field('', '<textarea class="small" data-f="memo" placeholder="例：線索 m5_3、之後要換圖">' + esc(it.memo) + '</textarea>') + '</div>';

    if (!E.isNew) h += '<div class="danger-zone"><button class="btn ghost" data-dup>複製成新的一筆</button><button class="btn danger" data-del>永久刪除（連照片一起從遊戲移除）</button></div>';
    h += '</div><div class="bottom-bar"><button class="btn" data-save>' + (E.isNew ? '送出到 ' : '更新 ') + esc(G.name) + '</button></div>';
    $('#editor').innerHTML = h;
  }
  // 留言、訊息附的照片
  function rowImgHTML(r, key) {
    if (r._img) return '<div class="row-img"><img src="' + esc(r._img.url || rawUrl(E.game, r._img.path)) + '" alt=""><button class="del" data-rmrowimg="' + key + '">移除照片</button></div>';
    return '<label class="add-line row-add">＋ 照片<input type="file" accept="image/*" hidden data-rowimg="' + key + '"></label>';
  }

  // KakaoTalk：一段對話
  function kakaoHTML(it) {
    var room = roomOf(E.game, it.room) || { members: [] };
    var senders = room.self ? [['me', '我']] : room.group
      ? [['me', '我']].concat(room.members.map(function (m) { return [m.id, m.name]; }))
      : [['me', '我'], ['them', room.name || '對方']];
    var h = '<div class="group-title">對話</div><div class="group">' +
      '<div class="row"><div class="lbl">日期（聊天室裡的日期線）</div>' + inp('dateISO', it.dateISO, '', 'date') +
      '<div class="hint">' + (it.dateISO ? '顯示：' + esc(zhDate(it.dateISO)) : '不寫 = 不加日期線，直接接在前面的訊息後面') + '</div></div>';
    h += '<div class="row">' + it.messages.map(function (m, i) {
      var k = m.kind || 'text', fromOk = senders.some(function (x) { return x[0] === m.from; });
      return '<div class="msg' + (m.from === 'me' ? ' me' : '') + '">' +
        '<div class="msg-top">' +
          '<select data-m="' + i + '" data-mf="from" data-re>' + (fromOk ? '' : '<option value="' + esc(m.from) + '">' + esc(m.from) + '</option>') +
            senders.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === m.from ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>' +
          '<select data-m="' + i + '" data-mf="kind" data-re>' + MSG_KINDS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === k ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' +
          '<input type="time" data-m="' + i + '" data-mf="timeHM" value="' + esc(m.timeHM || '') + '">' +
        '</div>' +
        (k === 'text' ? '<textarea data-m="' + i + '" data-mf="text" placeholder="訊息">' + esc(m.text) + '</textarea>' : '') +
        (k === 'image' ? rowImgHTML(m, 'm:' + i) : '') +
        (k === 'voice' || k === 'video' ? '<input type="text" data-m="' + i + '" data-mf="duration" value="' + esc(m.duration || '') + '" placeholder="通話長度，例：12:03（不寫 = 未接）">' : '') +
        '<div class="msg-ops">' +
          (m.from === 'me' && !room.self ? '<label class="check"><input type="checkbox" data-m="' + i + '" data-mf="read"' + (m.read ? ' checked' : '') + '>對方已讀</label>' : '<span></span>') +
          '<span>' + (i ? '<button data-mvm="' + i + '" data-d="-1">▲</button>' : '') + (i < it.messages.length - 1 ? '<button data-mvm="' + i + '" data-d="1">▼</button>' : '') +
          '<button class="del" data-rmm="' + i + '">刪除</button></span>' +
        '</div></div>';
    }).join('') +
      '<div class="msg-add">' + senders.map(function (x) { return '<button data-addm="' + esc(x[0]) + '">＋ ' + esc(x[1]) + '</button>'; }).join('') + '</div></div>' +
      '<div class="row"><div class="lbl">一次貼上很多句（每一行 = 一則）</div>' +
        '<textarea class="small" id="paste-lines" placeholder="我：吃飯了嗎\n還沒\n我：一起吃？"></textarea>' +
        '<div class="hint">開頭寫「我：」＝自己傳的' + (room.group ? '；寫「名字：」＝那位成員傳的；其他＝' + esc((room.members[0] || {}).name || '第一位成員') : room.self ? '' : '；其他＝對方傳的') + '；時間照最後一則訊息</div>' +
        '<button class="add-line" data-paste>加進對話</button></div>' +
      '</div>';
    return h;
  }

  // 論壇：文章＋留言
  function forumHTML(it) {
    var accs = accountsFor('forum');
    var h = '<div class="group-title">文章</div><div class="group">' +
      field('標題', inp('title', it.title, '文章標題')) +
      field('作者（匿名代碼）', inp('account', it.account, '例：taromilkteaaaa', 'text', ' list="dl-acc" autocapitalize="off" autocomplete="off"') +
        '<datalist id="dl-acc">' + accs.map(function (a) { return '<option value="' + esc(a.id) + '"></option>'; }).join('') + '</datalist>') +
      field('內文', '<textarea data-f="text">' + esc(it.text) + '</textarea>') +
      '<div class="row"><label class="check"><input type="checkbox" data-f="commentsDisabled"' + (it.commentsDisabled ? ' checked' : '') + '>樓主已限制留言（不顯示任何留言）</label></div>' +
      '<div class="row"><div class="lbl">放在文章列表的</div><div class="seg">' +
        [['bottom', '最下面'], ['top', '最上面']].map(function (x) { return '<button data-pos="' + x[0] + '" class="' + ((it.position || 'bottom') === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') +
      '</div></div></div>';
    h += '<div class="group-title">留言</div><div class="group"><div class="row">' + it.comments.map(function (c, i) {
      return '<div class="cmt">' +
        '<input type="text" data-c="' + i + '" data-cf="by" value="' + esc(c.by) + '" placeholder="匿名代碼" list="dl-acc" autocapitalize="off">' +
        '<input type="text" data-c="' + i + '" data-cf="replyTo" value="' + esc(c.replyTo) + '" placeholder="回覆誰（選填）" list="dl-acc" autocapitalize="off">' +
        '<button class="del" data-rmc="' + i + '">刪除</button>' +
        '<textarea data-c="' + i + '" data-cf="text" placeholder="留言內容">' + esc(c.text) + '</textarea>' +
        '<div class="cmt-img">' + rowImgHTML(c, 'c:' + i) + '</div></div>';
    }).join('') + '<button class="add-line" data-addc>＋ 新增留言</button>' +
      '<div class="hint">留言者和作者一樣時，遊戲會自動標「樓主」</div></div></div>';
    return h;
  }

  function dateHint(it) {
    if (!it.dateISO && !it.timeHM) return it.app === 'ig' ? '選填' : '選填；遊戲裡顯示的樣子會自動轉換';
    if (it.app === 'x') return '內頁顯示：' + esc([zhTime(it.timeHM), slashDate(it.dateISO)].filter(Boolean).join(' · '));
    if (it.app === 'ig') return '';
    return '遊戲裡顯示：' + esc([zhDate(it.dateISO), zhTime(it.timeHM)].filter(Boolean).join(' '));
  }

  // 把表單的值讀回 E.item
  function readForm() {
    var it = E.item;
    $$('#editor [data-f]').forEach(function (el) {
      var k = el.getAttribute('data-f');
      it[k] = el.type === 'checkbox' ? el.checked : el.value;
    });
    $$('#editor [data-c]').forEach(function (el) {
      var c = it.comments[+el.getAttribute('data-c')]; if (c) c[el.getAttribute('data-cf')] = el.value;
    });
    $$('#editor [data-m]').forEach(function (el) {
      var m = it.messages[+el.getAttribute('data-m')]; if (m) m[el.getAttribute('data-mf')] = el.type === 'checkbox' ? el.checked : el.value;
    });
  }

  // 依 App 整理成要存的欄位（換算遊戲用的日期格式、去掉用不到的欄位）
  function finalize(it) {
    var o = {
      id: it.id, app: it.app, status: it.status, text: (it.text || '').replace(/\s+$/, ''), memo: (it.memo || '').trim(),
      images: it.images || [], dateISO: it.dateISO || '', timeHM: it.timeHM || ''
    };
    if (it.app === 'ig' || it.app === 'x' || it.app === 'forum') o.account = (it.account || '').trim().replace(/^@/, '');
    if (it.app === 'forum') {
      o.title = (it.title || '').trim();
      if (it.commentsDisabled) o.commentsDisabled = true;
      if (it.position === 'top') o.position = 'top';
      o.comments = (it.comments || []).map(function (c) {
        var x = { by: (c.by || '').trim(), text: c.text || '' };
        if ((c.replyTo || '').trim()) x.replyTo = c.replyTo.trim();
        if (c.image) x.image = c.image;
        return x;
      }).filter(function (c) { return c.text.trim() || c.image; });
    }
    if (it.app === 'kakao') {
      o.room = it.room;
      o.date = zhDate(it.dateISO);
      o.messages = (it.messages || []).map(function (m) {
        var k = m.kind || 'text', x = { from: m.from || 'me', kind: k };
        if (m.timeHM) { x.timeHM = m.timeHM; x.time = zhTime(m.timeHM); }
        if (k === 'text') x.text = m.text || '';
        if (k === 'image') x.image = m.image;
        if ((k === 'voice' || k === 'video') && (m.duration || '').trim()) x.duration = m.duration.trim();
        if (m.read && x.from === 'me') x.read = true;
        return x;
      }).filter(function (x) { return x.kind === 'text' ? x.text.trim() : x.kind === 'image' ? x.image : true; });
      delete o.images; delete o.text; delete o.timeHM;
    }
    if (NUMS[it.app]) {
      NUMS[it.app].forEach(function (n) { var v = String(it[n[0]] == null ? '' : it[n[0]]).trim(); if (v !== '') o[n[0]] = Math.max(0, Math.round(+v) || 0); });
      o.comments = (it.comments || []).map(function (c) { var o2 = { by: (c.by || '').trim().replace(/^@/, ''), text: c.text || '' }; if ((c.time || '').trim()) o2.time = c.time.trim(); return o2; })
        .filter(function (c) { return c.text.trim(); });
    }
    if (it.app === 'ig') {
      o.time = (it.time || '').trim() || mdText(it.dateISO);
      if ((it.likedBy || '').trim()) o.likedBy = it.likedBy.trim().replace(/^@/, '');
    }
    if (it.app === 'x') {
      o.time = (it.time || '').trim();
      o.date = [zhTime(it.timeHM), slashDate(it.dateISO)].filter(Boolean).join(' · ');
    }
    if (it.app === 'photos' || it.app === 'notes') { o.date = zhDate(it.dateISO); o.time = zhTime(it.timeHM); }
    if (it.app === 'photos') {
      if ((it.place || '').trim()) o.place = it.place.trim();
      if (it.favorite) o.favorite = true;
      if (it.status === 'trash' && it.deletedDays) o.deletedDays = Math.max(1, +it.deletedDays || 30);
    }
    if (it.app === 'notes') {
      if (it.pinned) o.pinned = true;
      if (it.status === 'private' && (it.lockedTitle || '').trim()) o.lockedTitle = it.lockedTitle.trim();
    }
    if (GAMES[E.game].hasFrom && it.fromISO) { o.fromISO = it.fromISO; o.from = it.fromISO.slice(5); }
    o.created = it.created || Date.now(); o.updated = Date.now();
    Object.keys(o).forEach(function (k) { if (o[k] === '' || o[k] == null) delete o[k]; });
    return o;
  }

  function validate(it) {
    var accs = accountsFor(it.app);
    if ((it.app === 'ig' || it.app === 'x') && !it.account) return '請選擇帳號';
    if ((it.app === 'ig' || it.app === 'x') && accs.length && !accs.some(function (a) { return a.id === it.account; }))
      return '遊戲裡沒有「' + it.account + '」這個帳號';
    if ((it.app === 'ig' || it.app === 'photos') && !E.imgs.length) return '請至少放一張照片';
    if (it.app === 'notes' && !(it.text || '').trim()) return '請輸入內容';
    if (it.app === 'x' && !(it.text || '').trim() && !E.imgs.length) return '請輸入內文或放照片';
    if (it.app === 'forum' && !(it.title || '').trim()) return '請輸入標題';
    if (it.app === 'forum' && !(it.account || '').trim()) return '請輸入作者（匿名代碼）';
    if (it.app === 'forum' && it.comments.some(function (c) { return ((c.text || '').trim() || c._img) && !(c.by || '').trim(); })) return '每則留言都要寫匿名代碼';
    if (it.app === 'kakao' && !it.room) return '請選擇聊天室';
    if (it.app === 'kakao' && !it.messages.some(function (m) { var k = m.kind || 'text'; return k === 'text' ? (m.text || '').trim() : k === 'image' ? m._img : true; }))
      return '請至少輸入一則訊息';
    return '';
  }

  function save() {
    readForm();
    var err = validate(E.item);
    if (err) { toast(err); return; }
    var game = E.game, G = GAMES[game], files = [], stamp = Date.now().toString(36);
    var paths = E.imgs.map(function (x, i) {
      if (x.path) return x.path;
      var p = G.imgPath(E.item.id, stamp + (i + 1));
      files.push({ path: p, blob: x.blob });
      return p;
    });
    E.item.images = MAX_IMAGES[E.item.app] ? paths : [];
    var rk = 0;
    (E.item.comments || []).concat(E.item.messages || []).forEach(function (r) {
      if (!r._img) { delete r.image; return; }
      if (r._img.path) { r.image = r._img.path; return; }
      r.image = G.imgPath(E.item.id, stamp + 'r' + (++rk));
      files.push({ path: r.image, blob: r._img.blob });
    });
    var item = finalize(E.item);
    var used = allImages(item);
    files = files.filter(function (f) { return used.indexOf(f.path) >= 0; });   // 換了 App 之後用不到的照片不上傳
    var removed = E.origImages.filter(function (p) { return used.indexOf(p) < 0; });
    var isNew = E.isNew;
    LS.set('lastApp_' + game, item.app);
    if (item.account) LS.set('lastAcc_' + game + '_' + item.app, item.account);
    if (item.room) LS.set('lastRoom_' + game, item.room);
    commit(game, function (items) {
      var i = items.findIndex(function (x) { return x.id === item.id; });
      if (i >= 0) items[i] = item; else items.unshift(item);
      return items;
    }, files, removed, (isNew ? '新增' : '更新') + ' ' + APPS[item.app].full + '：' + summary(item)).then(function () {
      closeEditor(); S.game = game; render();
      toast((isNew ? '已送出' : '已更新') + '！1～2 分鐘後遊戲就會更新', 3000);
    }).catch(onSaveError);
  }
  function summary(it) {
    if (it.app === 'forum') return it.title || '';
    if (it.app === 'kakao') return roomName(E ? E.game : S.game, it.room) + ' ' + msgPreview(it).slice(0, 30);
    var s = (it.text || '').split('\n')[0].slice(0, 30);
    return (it.account ? '@' + it.account + ' ' : '') + (s || (it.images || []).length + ' 張照片');
  }
  function onSaveError(e) {
    if (e && e.nosupport) { toast('這個分支還沒有 SORT 支援，請看主畫面的說明', 3500); S.g[E ? E.game : S.game].state = 'nosupport'; render(); return; }
    toast('送出失敗：' + errText(e), 4500);
  }
  function removeItem() {
    if (!confirm('確定要永久刪除這一筆嗎？照片也會從遊戲裡移除。\n（只是不想放進遊戲的話，選「垃圾桶」就好）')) return;
    var id = E.item.id, game = E.game, imgs = E.origImages, label = summary(E.item);
    commit(game, function (items) { return items.filter(function (x) { return x.id !== id; }); }, [], imgs, '刪除：' + label)
      .then(function () { closeEditor(); render(); toast('已刪除'); })
      .catch(onSaveError);
  }
  function duplicate() {
    readForm();
    var src = E.item, it = clone(src);
    // 還沒上傳的照片（blob）複製不了 → 沿用同一個物件
    ['comments', 'messages'].forEach(function (k) { (src[k] || []).forEach(function (r, i) { if (r._img) it[k][i]._img = r._img; }); });
    it.id = uid(); delete it.created;
    E.isNew = true; E.item = it; E.origImages = [];
    // 原本的照片沿用同一個檔案（不會重複上傳）
    renderEditor(); $('#editor').scrollTop = 0;
    toast('已複製，修改後按送出');
  }

  /* ---------------- 設定 ---------------- */
  function renderSettings() {
    var h = '<div class="sheet-in"><div class="sheet-head"><button class="link" data-sclose>完成</button><b>設定</b><span class="link"></span></div>' +
      '<div class="group-title">GitHub Token</div><div class="group">' +
      field('Token', '<input type="password" id="tok" value="' + esc(S.token) + '" placeholder="github_pat_…" autocomplete="off" autocapitalize="off">',
        '只存在這台裝置的瀏覽器裡。不要給別人看、不要貼到別的地方。') +
      '<div class="row"><button class="btn" id="tok-save" style="width:100%">儲存並測試</button></div>' +
      '<div class="row"><div class="lbl">怎麼取得 Token</div><ol class="steps">' +
        '<li>打開 <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub → Fine-grained token</a></li>' +
        '<li>Token name 隨便取（例如 SORT），Expiration 選久一點</li>' +
        '<li>Repository access 選「Only select repositories」，勾 <b>sosho</b> 和 <b>RiiiiZE</b></li>' +
        '<li>Permissions → Repository permissions → <b>Contents</b> 改成「Read and write」</li>' +
        '<li>按 Generate token，複製貼到上面</li></ol></div>' +
      '</div>' +
      '<div class="group-title">要寫進哪個分支（GitHub Pages 用的分支）</div><div class="group">' +
      GAME_IDS.map(function (id) {
        var g = S.g[id];
        return field(GAMES[id].name + '（' + GAMES[id].repo + '）',
          '<input type="text" data-branch="' + id + '" value="' + esc(S.branches[id] || '') + '" placeholder="預設分支' + (g.branch && !S.branches[id] ? '：' + esc(g.branch) : '') + '" autocapitalize="off">',
          '不寫 = 用 repo 的預設分支');
      }).join('') + '<div class="row"><button class="btn ghost" id="br-save" style="width:100%">儲存分支並重新讀取</button></div></div>' +
      '<div class="group-title">說明</div><div class="group"><div class="row" style="font-size:13px;color:#4a4f5c">' +
        '送出時，SORT 會把照片（自動縮小成 JPG）和整理好的內容一起寫進遊戲的 <code>js/sort-data.js</code>，' +
        '遊戲會自動讀進去，大約 1～2 分鐘後網站就會更新。遊戲原本的 data.js 不會被改到。<br><br>' +
        '「備註」只存在 SORT；遊戲裡沒有對應位置的數字（例如 IG 的收藏數）會保存在 SORT，不會改變遊戲畫面。' +
      '</div></div></div>';
    $('#settings').innerHTML = h;
  }
  function openSettings() { renderSettings(); $('#settings').hidden = false; document.body.style.overflow = 'hidden'; }
  function closeSettings() { $('#settings').hidden = true; document.body.style.overflow = ''; }

  /* ---------------- 事件 ---------------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, [data-edit]');
    if (!t) return;
    var d = t.dataset;
    // 主畫面
    if (d.game) { S.game = d.game; LS.set('game', S.game); render(); loadGame(S.game); return; }
    if (d.appf) { S.appFilter = d.appf; render(); return; }
    if (d.stf) { S.statusFilter = d.stf; render(); return; }
    if (d.edit) { openEditor(d.edit); return; }
    if (t.id === 'btn-new' || d.new !== undefined) {
      if (cur().state !== 'ready') { toast(cur().state === 'loading' ? '還在讀取…' : '這個遊戲目前不能新增，請看說明'); return; }
      openEditor(null); return;
    }
    if (t.id === 'btn-settings' || d.openSettings !== undefined) { openSettings(); return; }
    if (d.reload !== undefined) { loadGame(S.game, true); return; }
    // 設定
    if (d.sclose !== undefined) { closeSettings(); return; }
    if (t.id === 'tok-save') {
      S.token = $('#tok').value.trim(); LS.set('token', S.token);
      busy('測試中…');
      gh('/repos/' + GAMES[S.game].repo).then(function (r) {
        busy('');
        if (r.permissions && !r.permissions.push) toast('Token 可以讀，但沒有寫入權限（Contents 要選 Read and write）', 4500);
        else toast('Token 可以用！');
        GAME_IDS.forEach(function (id) { S.g[id].state = 'idle'; }); loadGame(S.game, true);
      }).catch(function (e) { busy(''); toast(errText(e), 4500); });
      return;
    }
    if (t.id === 'br-save') {
      $$('[data-branch]').forEach(function (el) { var v = el.value.trim(); if (v) S.branches[el.dataset.branch] = v; else delete S.branches[el.dataset.branch]; });
      LS.set('branches', S.branches);
      GAME_IDS.forEach(function (id) { S.g[id].state = 'idle'; });
      closeSettings(); loadGame(S.game, true); return;
    }
    // 編輯
    if (!E) return;
    if (d.close !== undefined) {
      readForm();
      var dirty = E.imgs.length || (E.item.text || '').trim() || (E.item.title || '').trim() || E.item.messages.some(function (m) { return (m.text || '').trim() || m._img; });
      if (E.isNew && dirty && !confirm('還沒送出，確定要放棄嗎？')) return;
      closeEditor(); return;
    }
    if (d.save !== undefined) { save(); return; }
    if (d.del !== undefined) { removeItem(); return; }
    if (d.dup !== undefined) { duplicate(); return; }
    if (d.egame && E.isNew) {
      readForm(); E.game = d.egame;
      if (GAMES[E.game].apps.indexOf(E.item.app) < 0) E.item.app = GAMES[E.game].apps[0];
      fixStatus(); prefill(); loadGame(E.game).then(function () { if (E) { prefill(); renderEditor(); } }); renderEditor(); return;
    }
    if (d.eapp) {
      readForm(); var was = E.item.app; E.item.app = d.eapp;
      if (was !== d.eapp) prefill();
      if (E.imgs.length > MAX_IMAGES[d.eapp]) toast('這個 App 最多 ' + MAX_IMAGES[d.eapp] + ' 張照片，多的會在送出時拿掉');
      fixStatus(); renderEditor(); return;
    }
    if (d.st) { readForm(); E.item.status = d.st; renderEditor(); return; }
    if (d.rmimg) { readForm(); var x = E.imgs.splice(+d.rmimg, 1)[0]; if (x && x.url) URL.revokeObjectURL(x.url); renderEditor(); return; }
    if (d.mvimg) {
      readForm(); var i = +d.mvimg, j = i + (+d.d), a = E.imgs;
      if (j >= 0 && j < a.length) { var tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
      renderEditor(); return;
    }
    if (d.addc !== undefined) { readForm(); E.item.comments.push({ by: '', text: '', time: '' }); renderEditor(); var ins = $$('#editor .cmt input[data-cf=by]'); if (ins.length) ins[ins.length - 1].focus(); return; }
    if (d.rmc) { readForm(); E.item.comments.splice(+d.rmc, 1); renderEditor(); return; }
    if (d.pos) { readForm(); E.item.position = d.pos; renderEditor(); return; }
    if (d.addm) {
      readForm(); var ms = E.item.messages, prev = ms[ms.length - 1] || {};
      ms.push({ from: d.addm, kind: 'text', text: '', timeHM: prev.timeHM || '' });
      renderEditor(); var tas = $$('#editor .msg textarea'); if (tas.length) tas[tas.length - 1].focus(); return;
    }
    if (d.rmm) { readForm(); E.item.messages.splice(+d.rmm, 1); renderEditor(); return; }
    if (d.mvm) {
      readForm(); var mi = +d.mvm, mj = mi + (+d.d), mm = E.item.messages;
      if (mj >= 0 && mj < mm.length) { var mt = mm[mi]; mm[mi] = mm[mj]; mm[mj] = mt; }
      renderEditor(); return;
    }
    if (d.rmrowimg) { readForm(); var rr = rowByKey(d.rmrowimg); if (rr && rr._img) { if (rr._img.url) URL.revokeObjectURL(rr._img.url); delete rr._img; } renderEditor(); return; }
    if (d.paste !== undefined) { readForm(); pasteLines(); return; }
  });
  function rowByKey(key) {
    var p = String(key).split(':');
    return (p[0] === 'm' ? E.item.messages : E.item.comments)[+p[1]];
  }
  // 一次貼上很多句：每一行一則；「我：」= 自己；群組裡「名字：」= 那位成員
  function pasteLines() {
    var ta = $('#paste-lines'), lines = (ta ? ta.value : '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length) { toast('請先貼上文字'); return; }
    var room = roomOf(E.game, E.item.room) || { members: [] }, ms = E.item.messages;
    // 只有一則空白的訊息 → 直接取代
    if (ms.length === 1 && (ms[0].kind || 'text') === 'text' && !(ms[0].text || '').trim()) ms.length = 0;
    var time = (ms[ms.length - 1] || {}).timeHM || '';
    lines.forEach(function (l) {
      var from = room.self ? 'me' : room.group ? ((room.members[0] || {}).id || 'me') : 'them', text = l;
      var mm = /^([^：:]{1,20})[：:]\s*(.*)$/.exec(l);
      if (mm) {
        var who = mm[1].trim();
        if (who === '我' || who.toLowerCase() === 'me') { from = 'me'; text = mm[2]; }
        else if (room.group) { var hit = room.members.filter(function (x) { return x.name === who || x.id === who; })[0]; if (hit) { from = hit.id; text = mm[2]; } }
        else if (!room.self && (who === room.name || who === '對方')) { from = 'them'; text = mm[2]; }
      }
      if (text) ms.push({ from: from, kind: 'text', text: text, timeHM: time });
    });
    renderEditor();
    toast('已加入 ' + lines.length + ' 則');
  }
  function fixStatus() {
    var ok = STATUS[E.item.app].map(function (s) { return s[0]; });
    if (ok.indexOf(E.item.status) < 0) E.item.status = 'public';
    var max = MAX_IMAGES[E.item.app];
    if (E.imgs.length > max) E.imgs.splice(max).forEach(function (x) { if (x.url) URL.revokeObjectURL(x.url); });
  }

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.matches && el.matches('[data-addimg]') && E) {
      var fs = Array.prototype.slice.call(el.files || []), room = MAX_IMAGES[E.item.app] - E.imgs.length;
      if (fs.length > room) toast('最多再加 ' + room + ' 張');
      fs = fs.slice(0, room);
      if (!fs.length) return;
      readForm(); busy('處理照片…');
      Promise.all(fs.map(function (f) { return processImage(f).catch(function (err) { toast(err.message); return null; }); }))
        .then(function (list) { busy(''); list.forEach(function (x) { if (x) E.imgs.push(x); }); renderEditor(); });
      return;
    }
    if (el.matches && el.matches('[data-rowimg]') && E) {
      var f0 = (el.files || [])[0], key = el.getAttribute('data-rowimg');
      if (!f0) return;
      readForm(); busy('處理照片…');
      processImage(f0).then(function (x) { busy(''); var r = rowByKey(key); if (r) { if (r._img && r._img.url) URL.revokeObjectURL(r._img.url); r._img = x; } renderEditor(); },
        function (err) { busy(''); toast(err.message); });
      return;
    }
    // 換聊天室、換寄件人、換訊息種類 → 重畫
    if (el.matches && el.matches('#editor [data-re], #editor [data-f=room]') && E) { readForm(); renderEditor(); return; }
    if (el.matches && el.matches('#editor [data-f=dateISO], #editor [data-f=timeHM]') && E) { readForm(); var hint = el.closest('.row').querySelector('.hint'); if (hint) hint.innerHTML = dateHint(E.item); }
  });
  $('#search').addEventListener('input', function (e) { S.q = e.target.value; renderList(); });
  window.addEventListener('beforeunload', function (e) { if (E && E.isNew && E.imgs.length) { e.preventDefault(); e.returnValue = ''; } });

  render();
  loadGame(S.game);
})();
