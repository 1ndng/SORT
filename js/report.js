/* =========================================================
 * 試玩回報（設定 → 工具）
 *   試玩連結：遊戲網址加 #tester → 朋友的遊戲右上角有「回報」→ 寫下問題 → 產生回報碼（RZR1:…）傳給你
 *   貼上回報碼 → 列出來：寫了什麼、第幾天、在哪個畫面、哪段劇情第幾句；可以從那個狀態試玩、打開那段劇情
 *   回報存在這台裝置（A.LS reports_遊戲），也同步到 repo 的 sort-drafts 分支 drafts/reports-遊戲.json（別台裝置打開回報頁就拿得到）
 * ========================================================= */
(function () {
  'use strict';
  var A = window.SORT, S = A.S, esc = A.esc;
  function SS() { return window.SORT_STORY; }
  function D(game) { return (SS() && SS().dataSite(game)) || (S.g[game] && S.g[game].base) || {}; }
  function list(game) { return A.LS.get('reports_' + game, []) || []; }
  function put(game, L, quiet) { A.LS.set('reports_' + game, L); if (!quiet) later(game); }
  /* ---- 跨裝置同步：每筆用 at|t 當鑰匙，u = 最後改的時間（比較新的贏）；刪掉的記在 gone（別台才知道要刪） ---- */
  function key(r) { return r.at + '|' + r.t; }
  function gone(game) { return A.LS.get('reportsGone_' + game, {}) || {}; }
  function touch(r) { r.u = Date.now(); return r; }
  function mergeR(a, b) {
    var m = {}, g = Object.assign({}, a.gone || {});
    Object.keys(b.gone || {}).forEach(function (k) { g[k] = Math.max(g[k] || 0, b.gone[k]); });
    [].concat(a.items || [], b.items || []).forEach(function (r) { var k = key(r), o = m[k]; if (!o || (r.u || 0) > (o.u || 0)) m[k] = r; });
    var items = Object.keys(m).filter(function (k) { return !(g[k] && g[k] >= (m[k].u || 0)); }).map(function (k) { return m[k]; }).sort(function (x, y) { return (y.at || 0) - (x.at || 0); });
    return { items: items, gone: g };
  }
  var busy = {}, tmr = {};
  function later(game) { clearTimeout(tmr[game]); tmr[game] = setTimeout(function () { sync(game); }, 1500); }
  function sync(game) {
    var G = A.GAMES[game]; if (!S.token || !G || !G.repo || busy[game]) return Promise.resolve();
    busy[game] = true;
    var base = '/repos/' + G.repo, path = 'drafts/reports-' + game + '.json', local = { items: list(game), gone: gone(game) };
    return A.gh(base + '/contents/' + path + '?ref=sort-drafts', { raw: true, allow404: true }).then(function (text) {
      var remote = { items: [], gone: {} }; try { if (text) remote = JSON.parse(text) || remote; } catch (e) {}
      var m = mergeR(local, remote), mj = JSON.stringify(m);
      if (mj !== JSON.stringify({ items: local.items, gone: local.gone })) {
        A.LS.set('reports_' + game, m.items); A.LS.set('reportsGone_' + game, m.gone);
        var pg = document.querySelector('.rp'); if (pg && S.game === game && !(document.activeElement && document.activeElement.classList.contains('rp-in'))) rerender();
      }
      if (text && mj === JSON.stringify(mergeR(remote, { items: [], gone: {} }))) return;   // 雲端已經是最新的
      if (!text && !m.items.length && !Object.keys(m.gone).length) return;
      var attempt = function (n) {
        var head;
        return A.syncHead(game).then(function (sha) { head = sha; return A.gh(base + '/git/commits/' + sha); }).then(function (c) {
          return A.gh(base + '/git/trees', { method: 'POST', body: { base_tree: c.tree.sha, tree: [{ path: path, mode: '100644', type: 'blob', content: mj }] } });
        }).then(function (t) { return A.gh(base + '/git/commits', { method: 'POST', body: { message: 'SORT 試玩回報（' + game + '）', tree: t.sha, parents: [head] } }); })
          .then(function (c) { return A.gh(base + '/git/refs/heads/sort-drafts', { method: 'PATCH', body: { sha: c.sha } }); })
          .catch(function (e) { if (e && e.status === 422 && n < 2) return attempt(n + 1); throw e; });
      };
      return attempt(0);
    }).catch(function () {}).then(function () { busy[game] = false; });
  }
  function link(game) { var G = A.GAMES[game]; return G && G.pages ? G.pages + '#tester' : ''; }
  function decode(code) { try { return JSON.parse(decodeURIComponent(escape(atob(code)))); } catch (e) { return null; } }
  function parse(text) { var out = [], re = /RZR1[:：]\s*([A-Za-z0-9+/=]+)/g, m; while ((m = re.exec(String(text || '')))) { var o = decode(m[1]); if (o && o.t != null) out.push(o); } return out; }
  var PH = { morning: '早上', afterschool: '放學', night: '晚上' };
  function dateOf(game, day) { var a = String((D(game).game || {}).startDate || '2025-09-01').split('-'), d = new Date(+a[0], a[1] - 1, +a[2] + (day - 1)); return (d.getMonth() + 1) + '/' + d.getDate(); }
  function screenName(game, h) {
    var m = /^#\/([^/]+)/.exec(h || ''); if (!m) return h ? '畫面 ' + h : '主畫面';
    var a = ((D(game).home || {}).icons || []).filter(function (x) { return x.id === m[1]; })[0];
    return (a ? '「' + (a.label || a.id) + '」' : '「' + m[1] + '」') + (h.split('/').length > 2 ? '裡面' : '');
  }
  function sceneName(game, k) { try { return SS().kk.sceneTitle(game, k); } catch (e) { return '一段劇情'; } }
  // 遊戲自己記到的錯誤（errlog.js）：哪一天、哪段劇情、哪個檔案
  function errsHTML(game, r, i) {
    if (!r.e || !r.e.length) return '';
    return '<div class="rp-errs"><b>遊戲記到 ' + r.e.length + ' 個錯誤</b>' + r.e.map(function (x, k) {
      var w = [x.day ? '第 ' + x.day + ' 天' + (PH[x.ph] || '') : '', x.sc ? '劇情' + sceneName(game, x.sc).replace(/^(?!「)(.*)$/, '「$1」') + (x.st != null ? '第 ' + (x.st + 1) + ' 句' : '') : ''].filter(Boolean).join('・');
      var f = x.f ? (A.fileLabel ? A.fileLabel(game, x.f) : x.f) : '';
      return '<div class="rp-e"><span class="rp-ek">' + esc(x.kind === 'file' ? x.m : '程式出錯') + (x.n > 1 ? ' ×' + x.n : '') + '</span>' +
        '<div>' + esc(x.kind === 'file' ? f : x.m) + (x.kind !== 'file' && f ? '<small>' + esc(f + (x.l ? ' 第 ' + x.l + ' 行' : '')) + '</small>' : '') + (w ? '<small>' + esc(w) + '</small>' : '') +
        (x.kind !== 'file' ? '<small>程式錯誤要請 Claude 修：把這段複製給 Claude</small>' : '') +
        (x.sc ? '<button type="button" class="nt-ref" data-rp="escene" data-i="' + i + '" data-k="' + k + '">打開劇情</button>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  function errCount(game) { return list(game).filter(function (r) { return !r.done && r.e && r.e.length; }).length; }
  function html(game) {
    var L = list(game), url = link(game), open = L.filter(function (r) { return !r.done; }).length;
    var h = '<div class="rp"><div class="nt-box"><div class="nt-st-h">試玩連結</div>' +
      (url ? '<input class="rp-url" readonly value="' + esc(url) + '"><div class="gs-btns"><button type="button" class="nt-ref" data-rp="copy">複製連結</button>' + (navigator.share ? '<button type="button" class="nt-ref" data-rp="share">分享</button>' : '') + '</div>' : '<p class="nt-help">找不到遊戲網址</p>') + '</div>';
    h += '<div class="nt-box"><div class="nt-st-h">貼上回報碼</div><textarea class="rp-in" placeholder="RZR1:…（一次貼好幾個也可以）"></textarea><div class="gs-btns"><button type="button" class="nt-ref" data-rp="add">加入</button></div></div>';
    h += '<div class="nt-box"><div class="nt-st-h">回報<small class="gs-sub">' + (L.length ? open + ' 個還沒處理・共 ' + L.length + ' 個' : '') + '</small></div>' + (L.length ? L.map(function (r, i) {
      var where = [r.day ? '第 ' + r.day + ' 天（' + dateOf(game, r.day) + '）' + (PH[r.ph] || '') : '', screenName(game, r.h), r.sc ? '劇情' + sceneName(game, r.sc).replace(/^(?!「)(.*)$/, '「$1」') + (r.st != null ? '第 ' + (r.st + 1) + ' 句' : '') : ''].filter(Boolean).join('・');
      var t = new Date(r.at || 0);
      return '<div class="gs-item rp-item' + (r.done ? ' gs-off' : '') + (r.e && r.e.length && !r.done ? ' rp-err' : '') + '"><div class="gs-item-h"><b>' + esc(r.who || '朋友') + '</b><small class="gs-sub">' + (t.getMonth() + 1) + '/' + t.getDate() + ' ' + t.getHours() + ':' + String(t.getMinutes()).padStart(2, '0') + (r.done ? '・處理好了' : '') + '</small></div>' +
        '<div class="rp-t">' + esc(r.t) + '</div><small class="gs-sub">' + esc(where) + '</small>' + errsHTML(game, r, i) +
        '<div class="gs-btns">' + (r.day ? '<button type="button" class="nt-ref" data-rp="play" data-i="' + i + '">從這裡試玩</button>' : '') + (r.sc ? '<button type="button" class="nt-ref" data-rp="scene" data-i="' + i + '">打開劇情</button>' : '') +
        '<button type="button" class="nt-ref" data-rp="done" data-i="' + i + '">' + (r.done ? '還沒好' : '處理好了') + '</button><button type="button" class="nt-ref danger" data-rp="rm" data-i="' + i + '">刪除</button></div></div>';
    }).join('') : '<p class="nt-help">還沒有回報</p>') + '</div>';
    if (S.token && !tmr['open' + game]) { tmr['open' + game] = 1; setTimeout(function () { tmr['open' + game] = 0; }, 20000); setTimeout(function () { sync(game); }, 300); }   // 打開回報頁：看看別台有沒有新的
    return h + '</div>';
  }
  function rerender() { if (window.SORT_NOTES && window.SORT_NOTES.open) window.SORT_NOTES.open('report'); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-rp]'); if (!b) return;
    var game = S.game, a = b.dataset.rp, L = list(game), i = +b.dataset.i;
    if (a === 'copy') { var u = link(game); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { A.toast('複製好了'); }, function () { var inp = document.querySelector('.rp-url'); inp.select(); try { document.execCommand('copy'); A.toast('複製好了'); } catch (er) { A.toast('請長按網址複製'); } }); return; }
    if (a === 'share') { navigator.share({ text: link(game) }).catch(function () {}); return; }
    if (a === 'add') {
      var got = parse((document.querySelector('.rp-in') || {}).value);
      if (!got.length) { A.toast('看不懂這段回報碼：要包含 RZR1: 開頭的整段', 4000); return; }
      var have = {}; L.forEach(function (r) { have[r.at + '|' + r.t] = 1; });
      var nw = got.filter(function (r) { return !have[r.at + '|' + r.t]; }).map(touch);
      put(game, nw.concat(L).sort(function (x, y) { return (y.at || 0) - (x.at || 0); }));
      A.toast(nw.length ? '加入 ' + nw.length + ' 個回報' : '這些回報已經加過了'); rerender(); return;
    }
    var r = L[i]; if (!r) return;
    if (a === 'done') { r.done = !r.done; touch(r); put(game, L); rerender(); return; }
    if (a === 'rm') { A.confirmPop('刪除這個回報？', '刪除', true).then(function (y) { if (y) { var gg = gone(game); gg[key(r)] = Date.now(); A.LS.set('reportsGone_' + game, gg); L.splice(i, 1); put(game, L); rerender(); } }); return; }
    if (a === 'escene') { var ex = r.e[+b.dataset.k]; if (ex && SS().openSceneAt) SS().openSceneAt(game, ex.sc, ex.st || 0); return; }
    if (a === 'scene') { if (SS().openSceneAt) SS().openSceneAt(game, r.sc, r.st || 0); return; }
    if (a === 'play') {
      var G = A.GAMES[game]; if (!G || !G.pages) return;
      var url = G.pages + '#sortplay=' + encodeURIComponent(JSON.stringify({ day: r.day, phase: r.ph || 'morning', stats: r.s || {}, flags: (r.f || []).filter(function (f) { return !/^day_/.test(f); }) }));
      var w = window.open(url, '_blank'); if (!w) location.href = url;
    }
  });
  window.SORT_REPORT = { html: html, parse: parse, merge: mergeR, sync: sync, errCount: errCount };
})();
