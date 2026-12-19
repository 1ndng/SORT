/* PhoneKit 手機引擎：簡訊（iPhone「訊息」風格）
 *   正本在 SORT 的 engine/；遊戲裡的 js/engine/ 是複本（在 SORT 按「更新引擎」才會換）
 *   要先載入 engine/kit.js
 *   #/sms         對話列表
 *   #/sms/t/id    一個對話
 *
 * 資料：data.js 的 sms
 *   sms: {
 *     threads: [{
 *       id: "s1", name: "顯示的名字", number: "0912…", avatar: "images/xxx.jpg", contact: "c1"（電話 App 的聯絡人 id，聯絡人頁的「訊息」會打開這裡）,
 *       messages: [{ who: "them" / "me", text: "…", image: "images/xxx.jpg", time: "9/21 22:10"（時間分隔線，可省略）, from, until, if }],
 *       choices: [{ text: "玩家可以回的話", if: { 條件 }, effects: { 效果 }, flag: "旗標", replies: [{ text: "對方的回覆", image, wait: 3（過幾秒） }] }],
 *       from, until, if（什麼時候出現）, clue: "線索"（打開就找到）, puzzle: { 謎題 }（打開前要解開）
 *     }],
 *     text: { … }（畫面上的字，見 T_DEFAULT）
 *   }
 *   選項：每一句只能選一次；選了之後，當時看得到的其他句子就不見了（之後條件成立的新句子會再出現）
 *   旗標：打開對話 sms_對話id；回覆 smsc_對話id
 *   玩家的進度（看過、回過的話、對方的回覆）存在 storeKey('sms')，重新開始會清掉 */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };

  // 電話 App 的聯絡人 → 簡訊對話 id（沒有就 null）
  PK.smsThreadFor = function (host, c) {
    var th = ((host.data || {}).sms || {}).threads || [], d = String(c.number || '').replace(/\D/g, '');
    var t = th.filter(function (x) { return x.contact === c.id || (d && String(x.number || '').replace(/\D/g, '') === d); })[0];
    return t && PK.kit.shows(host, t) ? t.id : null;
  };

  // 事件規則（遊戲的手機動作 sms）：對方傳來一則簡訊；那個對話就算還沒到出現的日子也會出現，變成未讀
  PK.smsPush = function (host, id, m) {
    var KEY = host.storeKey ? host.storeKey('sms') : 'sms', s = host.load(KEY, null) || {};
    s.log = s.log || {}; s.read = s.read || {}; s.forced = s.forced || {};
    var o = { who: m.who === 'me' ? 'me' : 'them', at: Date.now() };
    if (m.text) o.text = m.text; if (m.image) o.image = m.image; if (m.time) o.time = m.time;
    (s.log[id] = s.log[id] || []).push(o);
    delete s.read[id]; s.forced[id] = 1;
    host.save(KEY, s);
  };
  PK.apps.sms = function (host) {
  var K = PK.kit, KEY = host.storeKey ? host.storeKey('sms') : 'sms';
  var T_DEFAULT = { title: '訊息', empty: '沒有訊息', back: '訊息', reply: '回覆…', pick: '要回什麼？', cancel: '取消', noChoice: '現在想不到要回什麼', image: '[照片]', read: '已讀', delivered: '已送達', today: '今天' };
  function S() { return host; }
  function DOC() { return host.doc || document; }
  function M() { return S().data.sms || { threads: [] }; }
  function esc(s) { return S().esc(s); }
  function T() { return K.text(T_DEFAULT, M().text); }
  function state() { var s = S().load(KEY, null) || {}; s.read = s.read || {}; s.picked = s.picked || {}; s.closed = s.closed || {}; s.log = s.log || {}; s.forced = s.forced || {}; return s; }
  function save(s) { S().save(KEY, s); }

  K.section(host, 'sms');
  K.style(host, 'pk-sms-css', [
    '.sms-app .app-scroll{background:#fff}',
    '.sms-row{display:flex;gap:10px;align-items:center;padding:10px 14px 10px 6px;color:#000;text-decoration:none;position:relative}',
    '.sms-row .pk-av{width:46px;height:46px}.sms-row .sms-b{flex:1;min-width:0;border-bottom:.5px solid rgba(0,0,0,.13);padding-bottom:10px;margin-bottom:-10px}',
    '.sms-dot{width:10px;height:10px;border-radius:50%;background:var(--pk-blue,#007aff);flex:none}.sms-dot.off{background:none}',
    '.sms-top{display:flex;justify-content:space-between;gap:8px}.sms-top b{font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sms-top span{font-size:14px;color:#8a8a8e;flex:none}',
    '.sms-pv{font-size:14.5px;color:#8a8a8e;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:2px;overflow-wrap:anywhere}',
    '.sms-th{display:flex;flex-direction:column;min-height:100%}',
    '.sms-thead{position:sticky;top:0;z-index:5;display:flex;flex-direction:column;align-items:center;padding:46px 10px 8px;background:rgba(246,246,246,.94);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border-bottom:.5px solid rgba(0,0,0,.12)}',
    '.sms-thead .pk-back{position:absolute;left:8px;top:58px}.sms-thead .pk-av{width:44px;height:44px}.sms-thead b{font-size:12px;font-weight:400;margin-top:4px;color:#000}',
    '.sms-msgs{flex:1;padding:10px 12px 8px;display:flex;flex-direction:column;gap:3px}',
    '.sms-time{text-align:center;font-size:11.5px;color:#8a8a8e;margin:12px 0 6px}',
    '.sms-m{max-width:75%;padding:7px 12px;border-radius:18px;font-size:16px;line-height:1.32;white-space:pre-wrap;word-break:break-word;animation:pkcapin .3s ease-out}',
    '.sms-m.them{align-self:flex-start;background:#e9e9eb;color:#000}.sms-m.me{align-self:flex-end;background:var(--pk-blue,#007aff);color:#fff}',
    '.sms-m.img{padding:0;background:none;overflow:hidden}.sms-m.img img{display:block;max-width:220px;max-height:280px;border-radius:16px}',
    '.sms-st{align-self:flex-end;font-size:11px;color:#8a8a8e;margin:1px 4px 0}',
    '.sms-bar{position:sticky;bottom:0;display:flex;align-items:center;gap:8px;padding:8px 10px 30px;background:#fff}',
    '.sms-in{flex:1;border:1px solid #d1d1d6;border-radius:18px;padding:8px 14px;font-size:15px;color:#8a8a8e;text-align:left;cursor:pointer}',
    '.sms-sheet{position:absolute;left:0;right:0;bottom:0;z-index:10;background:#f2f2f7;border-radius:14px 14px 0 0;padding:14px 12px 34px;box-shadow:0 -8px 30px rgba(0,0,0,.18);animation:pkSheet .25s}@keyframes pkSheet{from{transform:translateY(100%)}}',
    '.sms-sheet h4{margin:0 0 10px;text-align:center;font-size:13px;color:#8a8a8e;font-weight:500}',
    '.sms-sheet button{display:block;width:100%;background:#fff!important;border-radius:12px;padding:12px 14px!important;margin-bottom:8px;text-align:left;font-size:15.5px}.sms-sheet button.c{text-align:center;color:var(--pk-blue,#007aff);font-weight:600}',
    '.sms-typing{align-self:flex-start;background:#e9e9eb;border-radius:18px;padding:10px 14px;display:flex;gap:4px}.sms-typing i{width:7px;height:7px;border-radius:50%;background:#9a9aa0;animation:pkDot 1.2s infinite}.sms-typing i:nth-child(2){animation-delay:.2s}.sms-typing i:nth-child(3){animation-delay:.4s}@keyframes pkDot{0%,60%,100%{opacity:.35}30%{opacity:1}}'
  ].join('\n'));

  function threads() { var f = state().forced; return (M().threads || []).map(function (t, i) { return Object.assign({ _i: i }, t); }).filter(function (t) { return f[t.id] || K.shows(host, t); }); }
  function thread(id) { return threads().filter(function (t) { return String(t.id) === String(id); })[0] || null; }
  // 對話裡看得到的訊息：data.js 的 ＋ 玩家回的話、對方的回覆（照時間）
  function msgs(t) {
    var base = (t.messages || []).filter(function (m) { return K.shows(host, m); });
    var log = (state().log[t.id] || []).filter(function (m) { return m.at <= Date.now(); });
    return base.concat(log);
  }
  function choices(t) {
    var s = state(), picked = s.picked[t.id] || [], closed = s.closed[t.id] || [];
    return (t.choices || []).map(function (c, i) { return { c: c, i: i }; }).filter(function (x) { return picked.indexOf(x.i) < 0 && closed.indexOf(x.i) < 0 && K.check(host, x.c.if); });
  }
  function last(t) { var m = msgs(t); return m[m.length - 1] || null; }
  function preview(m) { return !m ? '' : m.text || (m.image ? T().image : ''); }

  var cur = null, timers = [];
  function scroll() { return S().$('#sms-scroll'); }
  function renderList() {
    var t = T(), s = state(), list = threads();
    scroll().innerHTML = K.big(t.title) + (list.length ? list.map(function (th) {
      var l = last(th), unread = !s.read[th.id];
      return '<a class="sms-row" href="#/sms/t/' + encodeURIComponent(th.id) + '"><span class="sms-dot' + (unread ? '' : ' off') + '"></span>' + K.avatar(th.avatar, th.name) +
        '<div class="sms-b"><div class="sms-top"><b>' + esc(th.name || th.number || '') + '</b><span>' + (K.locked(host, th) ? '<span class="pk-lock">' + K.lockIcon + '</span> ' : '') + esc(K.mdText(host, (l && l.time) || '', true)) + '</span></div>' +
        '<div class="sms-pv">' + esc(K.locked(host, th) ? '' : preview(l)) + '</div></div></a>';
    }).join('') : '<div class="pk-empty">' + esc(t.empty) + '</div>');
  }
  function renderThread(th) {
    var t = T(), list = msgs(th), lastMe = -1;
    list.forEach(function (m, i) { if (m.who === 'me') lastMe = i; });
    scroll().innerHTML = '<div class="sms-th"><div class="sms-thead"><a class="pk-back" href="#/sms" data-pk-back="#/sms">' + K.ICON.back + '<span>' + esc(t.back) + '</span></a>' +
      K.avatar(th.avatar, th.name) + '<b>' + esc(th.name || th.number || '') + '</b></div>' +
      '<div class="sms-msgs" id="sms-msgs">' + list.map(function (m, i) {
        return (m.time ? '<div class="sms-time">' + esc(K.mdText(host, m.time, true)) + '</div>' : '') +
          (m.image ? '<div class="sms-m img ' + (m.who === 'me' ? 'me' : 'them') + '"><img src="' + esc(m.image) + '" alt=""></div>' : '') +
          (m.text ? '<div class="sms-m ' + (m.who === 'me' ? 'me' : 'them') + '">' + K.rich(m.text) + '</div>' : '') +
          (i === lastMe && i === list.length - 1 ? '<div class="sms-st">' + esc(t.delivered) + '</div>' : '');
      }).join('') + (pendingFor(th.id) ? '<div class="sms-typing"><i></i><i></i><i></i></div>' : '') + '</div>' +
      ((th.choices || []).length ? '<div class="sms-bar"><div class="sms-in" data-sms-reply>' + esc(t.reply) + '</div></div>' : '<div style="height:30px"></div>') +
      '</div>';
    var sc = scroll(); sc.scrollTop = sc.scrollHeight;
  }
  function pendingFor(id) { return (state().log[id] || []).some(function (m) { return m.at > Date.now(); }); }
  function openSheet(th) {
    var t = T(), ch = choices(th), ov = S().$('#sms-overlay');
    ov.innerHTML = '<div class="sms-sheet"><h4>' + esc(ch.length ? t.pick : t.noChoice) + '</h4>' + ch.map(function (x) { return '<button data-sms-pick="' + x.i + '">' + esc(x.c.text) + '</button>'; }).join('') + '<button class="c" data-sms-cancel>' + esc(t.cancel) + '</button></div>';
  }
  function pick(th, i) {
    var c = (th.choices || [])[i]; if (!c) return;
    var s = state(), vis = choices(th).map(function (x) { return x.i; }), now = Date.now(), at = now, log = s.log[th.id] = s.log[th.id] || [];
    (s.picked[th.id] = s.picked[th.id] || []).push(i);
    s.closed[th.id] = (s.closed[th.id] || []).concat(vis.filter(function (k) { return k !== i; }));
    log.push({ who: 'me', text: c.text, at: now });
    (c.replies || []).forEach(function (r) { at += (r.wait != null ? +r.wait : 3) * 1000; log.push({ who: 'them', text: r.text, image: r.image, at: at }); });
    save(s);
    if (host.setFlag) { host.setFlag('smsc_' + th.id); if (c.flag) host.setFlag(c.flag); }
    K.apply(host, c.effects);
    S().$('#sms-overlay').innerHTML = '';
    renderThread(th);
    (c.replies || []).forEach(function (r, k) {
      timers.push(setTimeout(function () { if (cur && cur.id === th.id) renderThread(thread(th.id) || th); }, log[log.length - (c.replies.length - k)].at - now + 30));
    });
  }

  function route(parts) {
    parts = parts || [];
    timers.forEach(clearTimeout); timers = [];
    var ov = S().$('#sms-overlay'); if (ov) ov.innerHTML = '';
    cur = null;
    if (parts[0] === 't') {
      var th = thread(parts[1]);
      if (!th) { S().replaceHash('#/sms'); return; }
      cur = { list: 'threads', i: th._i, id: th.id };
      var show = function () {
        var s = state(); if (!s.read[th.id]) { s.read[th.id] = 1; save(s); }
        if (host.setFlag) host.setFlag('sms_' + th.id);
        if (th.clue) K.clue(host, th.clue);
        renderThread(th);
        // 還在等對方回：到時間再畫一次
        (state().log[th.id] || []).forEach(function (m) { if (m.at > Date.now()) timers.push(setTimeout(function () { if (cur && cur.id === th.id) renderThread(thread(th.id) || th); }, m.at - Date.now() + 30)); });
      };
      if (K.locked(host, th)) { renderList(); K.guard(host, th, show, '#/sms'); } else show();
      return;
    }
    renderList();
    scroll().scrollTop = 0;
  }

  DOC().addEventListener('click', function (e) {
    var app = DOC().getElementById('app-sms');
    if (!app || !app.contains(e.target)) return;
    var el;
    if (e.target.closest('[data-sms-reply]') && cur) { openSheet(thread(cur.id)); return; }
    if ((el = e.target.closest('[data-sms-pick]')) && cur) { pick(thread(cur.id), +el.getAttribute('data-sms-pick')); return; }
    if (e.target.closest('[data-sms-cancel]')) { S().$('#sms-overlay').innerHTML = ''; return; }
    if ((el = e.target.closest('[data-pk-back]'))) { e.preventDefault(); S().goBack(el.getAttribute('data-pk-back')); return; }
  });

  return { route: route, api: { current: function () { return cur; } } };
  };
})(typeof window !== 'undefined' ? window : this);
