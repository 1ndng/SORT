/* =========================================================
 * 試玩回報（設定 → 工具）
 *   試玩連結：遊戲網址加 #tester → 朋友的遊戲右上角有「回報」→ 寫下問題 → 產生回報碼（RZR1:…）傳給你
 *   貼上回報碼 → 列出來：寫了什麼、第幾天、在哪個畫面、哪段劇情第幾句；可以從那個狀態試玩、打開那段劇情
 *   回報存在這台裝置（A.LS reports_遊戲）
 * ========================================================= */
(function () {
  'use strict';
  var A = window.SORT, S = A.S, esc = A.esc;
  function SS() { return window.SORT_STORY; }
  function D(game) { return (SS() && SS().dataSite(game)) || (S.g[game] && S.g[game].base) || {}; }
  function list(game) { return A.LS.get('reports_' + game, []) || []; }
  function put(game, L) { A.LS.set('reports_' + game, L); }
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
  function html(game) {
    var L = list(game), url = link(game), open = L.filter(function (r) { return !r.done; }).length;
    var h = '<div class="rp"><div class="nt-box"><div class="nt-st-h">試玩連結</div><p class="nt-help">傳給朋友。打開後遊戲右上角有「回報」，朋友寫好會得到一段回報碼，傳回來貼到下面。</p>' +
      (url ? '<input class="rp-url" readonly value="' + esc(url) + '"><div class="gs-btns"><button type="button" class="nt-ref" data-rp="copy">複製連結</button>' + (navigator.share ? '<button type="button" class="nt-ref" data-rp="share">分享</button>' : '') + '</div>' : '<p class="nt-help">找不到遊戲網址</p>') + '</div>';
    h += '<div class="nt-box"><div class="nt-st-h">貼上回報碼</div><textarea class="rp-in" placeholder="RZR1:…（一次貼好幾個也可以）"></textarea><div class="gs-btns"><button type="button" class="nt-ref" data-rp="add">加入</button></div></div>';
    h += '<div class="nt-box"><div class="nt-st-h">回報<small class="gs-sub">' + (L.length ? open + ' 個還沒處理・共 ' + L.length + ' 個' : '') + '</small></div>' + (L.length ? L.map(function (r, i) {
      var where = [r.day ? '第 ' + r.day + ' 天（' + dateOf(game, r.day) + '）' + (PH[r.ph] || '') : '', screenName(game, r.h), r.sc ? '劇情' + sceneName(game, r.sc).replace(/^(?!「)(.*)$/, '「$1」') + (r.st != null ? '第 ' + (r.st + 1) + ' 句' : '') : ''].filter(Boolean).join('・');
      var t = new Date(r.at || 0);
      return '<div class="gs-item rp-item' + (r.done ? ' gs-off' : '') + '"><div class="gs-item-h"><b>' + esc(r.who || '朋友') + '</b><small class="gs-sub">' + (t.getMonth() + 1) + '/' + t.getDate() + ' ' + t.getHours() + ':' + String(t.getMinutes()).padStart(2, '0') + (r.done ? '・處理好了' : '') + '</small></div>' +
        '<div class="rp-t">' + esc(r.t) + '</div><small class="gs-sub">' + esc(where) + '</small>' +
        '<div class="gs-btns">' + (r.day ? '<button type="button" class="nt-ref" data-rp="play" data-i="' + i + '">從這裡試玩</button>' : '') + (r.sc ? '<button type="button" class="nt-ref" data-rp="scene" data-i="' + i + '">打開劇情</button>' : '') +
        '<button type="button" class="nt-ref" data-rp="done" data-i="' + i + '">' + (r.done ? '還沒好' : '處理好了') + '</button><button type="button" class="nt-ref danger" data-rp="rm" data-i="' + i + '">刪除</button></div></div>';
    }).join('') : '<p class="nt-help">還沒有回報</p>') + '</div>';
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
      var nw = got.filter(function (r) { return !have[r.at + '|' + r.t]; });
      put(game, nw.concat(L).sort(function (x, y) { return (y.at || 0) - (x.at || 0); }));
      A.toast(nw.length ? '加入 ' + nw.length + ' 個回報' : '這些回報已經加過了'); rerender(); return;
    }
    var r = L[i]; if (!r) return;
    if (a === 'done') { r.done = !r.done; put(game, L); rerender(); return; }
    if (a === 'rm') { A.confirmPop('刪除這個回報？', '刪除', true).then(function (y) { if (y) { L.splice(i, 1); put(game, L); rerender(); } }); return; }
    if (a === 'scene') { if (SS().openSceneAt) SS().openSceneAt(game, r.sc, r.st || 0); return; }
    if (a === 'play') {
      var G = A.GAMES[game]; if (!G || !G.pages) return;
      var url = G.pages + '#sortplay=' + encodeURIComponent(JSON.stringify({ day: r.day, phase: r.ph || 'morning', stats: r.s || {}, flags: (r.f || []).filter(function (f) { return !/^day_/.test(f); }) }));
      var w = window.open(url, '_blank'); if (!w) location.href = url;
    }
  });
  window.SORT_REPORT = { html: html, parse: parse };
})();
