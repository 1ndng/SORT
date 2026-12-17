/* =========================================================
 * 跨 App 連結：文字裡寫 [文字](#/map/p/p1)，玩家點了就打開另一個 App 的那一筆
 *   SORT 的輸入框（多行文字）下面有「🔗 連到別的 App」：選 App → 選哪一筆 → 插進游標的位置
 *   遊戲那邊：手機引擎的 kit.rich、遊戲 js/app.js 的 multiline 會把它變成連結
 * ========================================================= */
(function () {
  'use strict';
  var A = window.SORT;
  function D(game) { return (window.SORT_STORY && window.SORT_STORY.dataSite && window.SORT_STORY.dataSite(game)) || (A.S.g[game] && A.S.g[game].base) || {}; }
  function list(o, path) { path.forEach(function (k) { o = o && o[k]; }); return Array.isArray(o) ? o.filter(function (x) { return x && x.id != null; }) : []; }
  // [App id, 名字, 資料路徑, 網址中間, 名字欄位]
  var KINDS = [
    ['kakao', 'KakaoTalk 聊天室', ['kakao', 'friends'], 'chat', 'name'], ['kakao', 'KakaoTalk 群組', ['kakao', 'groups'], 'chat', 'name'],
    ['phone', '電話的聯絡人', ['phone', 'contacts'], 'c', 'name'], ['sms', '簡訊的對話', ['sms', 'threads'], 't', 'name'],
    ['map', '地圖的地點', ['map', 'pins'], 'p', 'name'], ['music', '音樂的歌', ['music', 'tracks'], 'p', 'title'],
    ['browser', '瀏覽器的網頁', ['browser', 'pages'], 'p', 'title'], ['shop', '購物的商品', ['shop', 'items'], 'i', 'name'], ['shop', '購物的訂單', ['shop', 'orders'], 'o', 'id'],
    ['forum', '論壇的文章', ['forum', 'posts'], 'p', 'title'], ['notes', '備忘錄', ['notes', 'notes'], 'n', 'title']];
  // 可以連的地方：[{ label, items: [[網址, 名字]] }]
  function targets(game) {
    var d = D(game), out = [];
    var apps = ((d.home || {}).icons || []).filter(function (a) { return a.id; });
    if (apps.length) out.push({ label: 'App 本身（打開那個 App）', items: apps.map(function (a) { return ['#/' + (a.id === 'ig' ? 'ig/home' : a.id), a.label || a.id]; }) });
    KINDS.forEach(function (k) {
      var l = list(d, k[2]).filter(function (x) { return k[0] !== 'kakao' || x.id !== 'helper'; });
      if (l.length) out.push({ label: k[1], items: l.map(function (x) { return ['#/' + k[0] + '/' + k[3] + '/' + encodeURIComponent(x.id), String(x[k[4]] || x.name || x.title || x.number || x.id)]; }) });
    });
    // 道具、自訂 App
    var its = list(d, ['items', 'list']);
    if (its.length) out.push({ label: '道具', items: its.map(function (x) { return ['#/items/i/' + encodeURIComponent(x.id), String(x.name || x.id)]; }) });
    (d.customApps || []).forEach(function (a) {
      var l = (a && a.list || []).filter(function (x) { return x && x.id != null; });
      if (l.length) out.push({ label: (a.name || a.id) + '（自訂 App）', items: l.map(function (x) { return ['#/' + a.id + '/i/' + encodeURIComponent(x.id), String(x.title || x.id)]; }) });
    });
    return out;
  }
  function esc(s) { return A.esc(s); }
  // ask 表單裡的小工具：在按鈕的位置換成兩個選單＋插入
  function open(btn, ta, game) {
    var T = targets(game || A.S.game);
    if (!T.length) { A.toast('這個遊戲還沒有可以連的內容'); return; }
    var box = document.createElement('div'); box.className = 'pop-linkpick';
    box.innerHTML = '<select data-lk="k">' + T.map(function (t, i) { return '<option value="' + i + '">' + esc(t.label) + '</option>'; }).join('') + '</select>' +
      '<select data-lk="i"></select><input data-lk="t" placeholder="連結的字（空白 = 用名字）">' +
      '<div class="pop-linkbtns"><button type="button" class="pop-btn ghost" data-lk="x">不用了</button><button type="button" class="pop-btn" data-lk="ok">插入</button></div>';
    var row = btn.parentNode && btn.parentNode.classList.contains('pop-tools') ? btn.parentNode : btn;
    row.replaceWith(box);
    var sk = box.querySelector('[data-lk=k]'), si = box.querySelector('[data-lk=i]'), st = box.querySelector('[data-lk=t]');
    var fill = function () { si.innerHTML = T[+sk.value].items.map(function (x, j) { return '<option value="' + j + '">' + esc(x[1]) + '</option>'; }).join(''); };
    fill(); sk.onchange = fill;
    var back = function () { box.replaceWith(row); };
    box.querySelector('[data-lk=x]').onclick = back;
    box.querySelector('[data-lk=ok]').onclick = function () {
      var it = T[+sk.value].items[+si.value]; if (!it) return;
      var label = String(st.value || '').trim() || it[1], s = ta.selectionStart != null ? ta.selectionStart : ta.value.length, e = ta.selectionEnd != null ? ta.selectionEnd : s;
      if (!st.value.trim() && e > s) label = ta.value.slice(s, e);   // 先選了一段字：那段字變成連結
      var md = '[' + label.replace(/[\[\]\n]/g, '') + '](' + it[0] + ')';
      ta.value = ta.value.slice(0, s) + md + ta.value.slice(e);
      ta.focus(); try { ta.setSelectionRange(s + md.length, s + md.length); } catch (er) {}
      back();
    };
  }
  // 文字變數：遊戲裡會換成玩家的名字、數值…（遊戲的 js/story.js 的 fillVars）
  function varOpts(game) {
    var d = D(game), out = [['{玩家名字}', '玩家的名字']];
    (d.vars || []).forEach(function (v) { if (v && v.id) out.push(['{' + (v.name || v.id) + '}', '自訂數值「' + (v.name || v.id) + '」']); });
    (d.cast || []).forEach(function (c) { var n = c.short || c.name || c.id; out.push(['{好感度:' + n + '}', n + '的好感度']); });
    if (d.items && (d.items.list || []).length) out.push(['{道具數}', '背包裡有幾個道具']);
    if (d.countdown) out.push(['{倒數}', '倒數剩下的時間（分:秒）']);
    out.push(['{第幾天}', '遊戲第幾天']);
    return out;
  }
  function openVar(btn, ta, game) {
    var O = varOpts(game || A.S.game), box = document.createElement('div'); box.className = 'pop-linkpick';
    box.innerHTML = '<select data-lk="v">' + O.map(function (o, i) { return '<option value="' + i + '">' + esc(o[1] + '　' + o[0]) + '</option>'; }).join('') + '</select>' +
      '<div class="pop-linkbtns"><button type="button" class="pop-btn ghost" data-lk="x">不用了</button><button type="button" class="pop-btn" data-lk="ok">插入</button></div>';
    var row = btn.parentNode && btn.parentNode.classList.contains('pop-tools') ? btn.parentNode : btn;
    row.replaceWith(box);
    var back = function () { box.replaceWith(row); };
    box.querySelector('[data-lk=x]').onclick = back;
    box.querySelector('[data-lk=ok]').onclick = function () {
      var o = O[+box.querySelector('[data-lk=v]').value]; if (!o) return;
      var s = ta.selectionStart != null ? ta.selectionStart : ta.value.length, e = ta.selectionEnd != null ? ta.selectionEnd : s;
      ta.value = ta.value.slice(0, s) + o[0] + ta.value.slice(e);
      ta.focus(); try { ta.setSelectionRange(s + o[0].length, s + o[0].length); } catch (er) {}
      back();
    };
  }
  window.SORT_LINK = { targets: targets, open: open, varOpts: varOpts, openVar: openVar };
})();
