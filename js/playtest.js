/* =========================================================
 * 從某個狀態試玩（設定 → 工具）
 *   選日期、時段、找到的覺醒線索、誰覺醒了、好感度、自訂數值、做過的選擇
 *   → 用網址 #sortplay= 打開遊戲（遊戲 js/game.js 收到後換成那個狀態；存檔、玩家資料不動）
 *   遊戲用的是已經送出的內容：還沒送出的草稿不會在裡面
 * ========================================================= */
(function () {
  'use strict';
  var A = window.SORT, S = A.S, esc = A.esc;
  function SS() { return window.SORT_STORY; }
  function D(game) { return (SS() && SS().dataSite(game)) || (S.g[game] && S.g[game].base) || {}; }
  var PH = [['morning', '早上'], ['afterschool', '放學'], ['night', '晚上']];
  var memo = {};   // 上次填的（每個遊戲各一份，存在這台裝置）
  function last(game) { return memo[game] || (memo[game] = A.LS.get('playtest_' + game, {}) || {}); }
  function castL(game) { return (D(game).cast || []).map(function (c) { return [c.id, c.short || c.name || c.id]; }); }
  function startISO(game) { return String((D(game).game || {}).startDate || '2025-09-01'); }
  function dayOf(game, iso) { var a = startISO(game).split('-'), b = String(iso).split('-'); return Math.round((new Date(+b[0], b[1] - 1, +b[2]) - new Date(+a[0], a[1] - 1, +a[2])) / 864e5) + 1; }
  function awakeNeed(game) { var a = (D(game).romance || {}).awake; var n = a != null && typeof a === 'object' ? a.value : a; return n == null ? 10 : +n; }
  function awakeFlag(game) { var a = (D(game).romance || {}).awake; return a && typeof a === 'object' ? a.flag : null; }

  function html(game) {
    var st = SS() && SS().state(game);
    if (!st || st.state !== 'ready') return '<p class="nt-help">讀取遊戲內容中…</p>';
    var L = last(game), cast = castL(game), kk = SS().kk, clues = kk.allClues(game), fm = kk.flagMap(game), vars = D(game).vars || [];
    var chips = function (name, opts, on) { on = on || []; return '<div class="gs-chips" data-pt="' + name + '">' + opts.map(function (o) { return '<button type="button" data-ptc="1" data-v="' + esc(o[0]) + '" class="' + (on.indexOf(o[0]) >= 0 ? 'on' : '') + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; };
    var h = '<div class="pt"><p class="nt-help">選好狀態，按最下面的「打開遊戲試玩」：遊戲會從那一天開始（不用從頭玩）。<br>注意：會換掉這個瀏覽器裡遊戲目前的進度（存檔不影響）；遊戲用的是已經送出的內容，還沒送出的草稿不在裡面。</p>';
    h += '<div class="nt-box"><div class="nt-st-h">什麼時候</div>' +
      '<label class="nt-num gs-row gs-wide"><span>日期</span><input type="date" data-pt="date" value="' + esc(L.date || startISO(game)) + '"' + (A.dateRange ? A.dateRange() : '') + '></label>' +
      '<div class="nt-field"><span>時段</span>' + chips('phase', PH, [L.phase || 'morning']) + '</div>' +
      '<label class="nt-num gs-row"><span>之前的主線劇情都算看過<small>條件寫「看過某段劇情」的才會成立</small></span><input type="checkbox" data-pt="seen"' + (L.seen === false ? '' : ' checked') + '></label></div>';
    h += '<div class="nt-box"><div class="nt-st-h">覺醒<small class="gs-sub">勾「已經覺醒」= 覺醒值直接到 ' + awakeNeed(game) + '</small></div>' +
      '<div class="nt-field"><span>已經覺醒的人</span>' + chips('awakened', cast, L.awakened) + '</div>' +
      cast.map(function (c) {
        var mine = clues.filter(function (k) { return k.split('_')[0] === c[0]; });
        if (!mine.length) return '';
        return '<details class="nt-card gs-card"><summary><b>' + esc(c[1]) + '的線索</b><small>' + mine.length + ' 個</small></summary>' + chips('clues', mine.map(function (k) { return [k, kk.clueName(game, k)]; }), L.clues) + '</details>';
      }).join('') + '</div>';
    h += '<div class="nt-box"><div class="nt-st-h">好感度</div>' + cast.map(function (c) {
      return '<label class="nt-num gs-row"><span>' + esc(c[1]) + '</span><input type="number" inputmode="numeric" data-pt="aff" data-m="' + esc(c[0]) + '" value="' + esc(((L.aff || {})[c[0]]) || '') + '" placeholder="0"></label>';
    }).join('') + '</div>';
    if (vars.length) h += '<div class="nt-box"><div class="nt-st-h">自訂數值</div>' + vars.map(function (v) {
      return '<label class="nt-num gs-row"><span>' + esc(v.name || v.id) + '</span><input type="number" inputmode="numeric" data-pt="var" data-m="' + esc(v.id) + '" value="' + esc(((L.vars || {})[v.id]) != null ? L.vars[v.id] : (v.start || '')) + '" placeholder="0"></label>';
    }).join('') + '</div>';
    var fs = Object.keys(fm);
    if (fs.length) h += '<details class="nt-card gs-card"><summary><b>玩家做過的選擇</b><small>' + ((L.flags || []).length ? '選了 ' + L.flags.length + ' 個' : '劇情、聊天裡記住的選項') + '</small></summary>' + chips('flags', fs.map(function (f) { return [f, fm[f]]; }), L.flags) + '</details>';
    return h + '<button type="button" class="nt-savenums" data-pt="go">▶ 打開遊戲試玩</button></div>';
  }
  function read(game, el) {
    var on = function (n) { var box = el.querySelectorAll('[data-pt="' + n + '"]'), out = []; [].forEach.call(box, function (b) { [].forEach.call(b.querySelectorAll('.on'), function (x) { out.push(x.dataset.v); }); }); return out; };
    var L = { date: el.querySelector('[data-pt="date"]').value, phase: on('phase')[0] || 'morning', seen: el.querySelector('[data-pt="seen"]').checked,
      awakened: on('awakened'), clues: on('clues'), flags: on('flags'), aff: {}, vars: {} };
    [].forEach.call(el.querySelectorAll('[data-pt="aff"]'), function (i) { if (i.value !== '' && +i.value) L.aff[i.dataset.m] = +i.value; });
    [].forEach.call(el.querySelectorAll('[data-pt="var"]'), function (i) { if (i.value !== '') L.vars[i.dataset.m] = +i.value; });
    return L;
  }
  // 選好的 → 遊戲的狀態（js/game.js 的 sortPlay）
  function state(game, L) {
    var day = Math.max(1, dayOf(game, L.date)), flags = [], awake = {}, need = awakeNeed(game), af = awakeFlag(game);
    L.clues.forEach(function (k) { flags.push('clue_' + k); var m = k.split('_')[0]; awake[m] = (awake[m] || 0) + 1; });
    L.awakened.forEach(function (m) { awake[m] = Math.max(awake[m] || 0, need); if (af) flags.push(String(af).replace('{id}', m)); });
    flags = flags.concat(L.flags);
    if (L.seen) SS().kk.storyList(game).forEach(function (x) { if (x.iso && x.iso < L.date) flags.push('scene_' + x.scene); });
    return { day: day, phase: L.phase, stats: { aff: L.aff, awake: awake, vars: L.vars }, flags: flags };
  }
  function go(game, el) {
    var L = read(game, el);
    if (!L.date) { A.toast('請選日期'); return; }
    memo[game] = L; A.LS.set('playtest_' + game, L);
    var G = A.GAMES[game]; if (!G || !G.pages) { A.toast('找不到遊戲的網址'); return; }
    var url = G.pages + '#sortplay=' + encodeURIComponent(JSON.stringify(state(game, L)));
    var w = window.open(url, '_blank');
    if (!w) location.href = url;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ptc], [data-pt="go"]'); if (!b) return;
    var el = b.closest('.pt'); if (!el) return;
    if (b.dataset.ptc) {
      var box = b.parentNode;
      if (box.dataset.pt === 'phase') box.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      else b.classList.toggle('on');
      return;
    }
    go(S.game, el);
  });
  window.SORT_PLAY = { html: html, state: state, read: read };
})();
