/* =========================================================
 * 觸發關係・檢查（設定 → 工具）：只看，不會改到遊戲
 *   玩家的選擇會影響什麼、永遠不會成立的條件、覺醒線索夠不夠、自訂數值和命名條件有沒有用到、沒排到的劇情
 * ========================================================= */
(function () {
  'use strict';
  var A = window.SORT, S = A.S, esc = A.esc;
  function SS() { return window.SORT_STORY; }
  function where(L) { return L.length ? '<ul class="tg-to">' + L.slice(0, 12).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + (L.length > 12 ? '<li>…還有 ' + (L.length - 12) + ' 個</li>' : '') + '</ul>' : ''; }
  function html(game) {
    var st = SS() && SS().state(game);
    if (!st || st.state !== 'ready') return '<p class="nt-help">讀取遊戲內容中…</p>';
    var T = SS().kk.triggers(game); if (!T) return '<p class="nt-help">讀取中…</p>';
    var probs = [];
    T.never.forEach(function (x) { probs.push('「' + x.name + '」沒有任何地方會記下來 → 用到它的條件永遠不成立（' + x.at.slice(0, 3).join('、') + (x.at.length > 3 ? '…' : '') + '）'); });
    T.awake.forEach(function (a) { if (a.have < a.need) probs.push(a.name + '：覺醒要 ' + a.need + ' 個線索，目前只有 ' + a.have + ' 個 → 不會覺醒'); });
    T.vars.forEach(function (v) { if (!v.set.length && v.use.length) probs.push('自訂數值「' + v.name + '」沒有任何效果會加減它，條件只會看到一開始的數字'); });
    var h = '<div class="tg"><p class="nt-help">掃過全部劇情、訊息、貼文、設定（包含還沒送出的草稿）。只是看，不會改到遊戲。</p>';
    h += '<div class="nt-box"><div class="nt-st-h">要注意的地方<small class="gs-sub">' + (probs.length ? probs.length + ' 個' : '') + '</small></div>' + (probs.length ? '<ul class="gs-probs">' + probs.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '<p class="nt-help">沒有發現問題 ✓</p>') + '</div>';
    // 覺醒線索
    h += '<div class="nt-box"><div class="nt-st-h">覺醒線索<small class="gs-sub">找到線索 → 覺醒值 +1 → 到了就覺醒</small></div>' + T.awake.map(function (a) {
      return '<div class="tg-row"><b>' + esc(a.name) + '</b><span class="' + (a.have < a.need ? 'tg-bad' : 'tg-ok') + '">' + a.have + ' / ' + a.need + ' 個</span><small>' + (a.byChoice ? a.byChoice + ' 個可以靠選項找到' : '') + '</small></div>';
    }).join('') + '</div>';
    // 玩家的選擇
    var ch = T.choices.filter(function (x) { return x.name !== '其他記號'; });
    h += '<details class="nt-card gs-card" open><summary><b>玩家的選擇會影響什麼</b><small>' + ch.length + ' 個記住的選擇・' + ch.filter(function (x) { return !x.to.length; }).length + ' 個還沒用到</small></summary>' +
      (ch.length ? ch.map(function (x) {
        return '<div class="tg-item"><div class="tg-from">' + esc(x.name) + '</div>' + (x.to.length ? '<div class="tg-arrow">→ 用在</div>' + where(x.to) : '<div class="tg-none">還沒有地方用到（之後的條件 → 劇情進度 → 玩家做過的選擇）</div>') + '</div>';
      }).join('') : '<p class="nt-help">還沒有記住的選擇。選項勾「記住玩家選了這個」就會出現在這裡</p>') + '</details>';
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
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-tgopen]'); if (b && SS().openSceneAt) SS().openSceneAt(S.game, b.dataset.tgopen, 0); });
  window.SORT_GRAPH = { html: html };
})();
