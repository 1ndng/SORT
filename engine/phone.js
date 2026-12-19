/* PhoneKit 手機引擎：電話（介面和 sosho 的電話一樣：數字鍵盤、撥號畫面、接通後的字幕對話）
 *   正本在 SORT 的 engine/；遊戲裡的 js/engine/ 是複本（在 SORT 按「更新引擎」才會換）
 *   要先載入 engine/kit.js
 *   #/phone            數字鍵盤
 *   #/phone/recents    通話紀錄
 *   #/phone/contacts   聯絡人
 *   #/phone/c/id       一個聯絡人
 *
 * 資料：data.js 的 phone
 *   phone: {
 *     contacts: [{ id: "c1", name: "名字", number: "0912-345-678", avatar: "images/xxx.jpg", note: "備註",
 *                  call: 通話劇本（打過去接通後說的話；沒寫 = 無人接聽）, from, until, if（什麼時候出現）, puzzle: { 謎題 }（打開聯絡人前要解開） }],
 *     recents: [{ who: "c1"（聯絡人 id）或 "0912345678"（號碼）, type: "missed" 未接 / "in" 打來 / "out" 打出, time: "昨天" 或 "21:30", count: 2, from, if }],
 *     dialable: [{ number: "046-882-3916", name: "顯示的名字（可省略）", call: 通話劇本 }]   不在聯絡人裡、但打得通的號碼
 *     text: { … }（畫面上的字，見 T_DEFAULT）
 *   }
 *   通話劇本：{ start: "start", nodes: { start: { lines: [{ who: "them" / "me", text, sub }], choices: [{ label, say, next, hangup, effects, if }], flag, effects } } }
 *     （和 KakaoTalk 通話一樣；也可以是好幾個版本 [{ if: 條件, start, nodes }, …]，第一個條件成立的版本會被用）
 *   旗標：打通 tel_聯絡人id（或 tel_號碼）；段落寫 flag 走到就記錄
 *   玩家自己打的電話會加進通話紀錄（存在 storeKey('phone')，重新開始會清掉） */
(function (root) {
  'use strict';
  var PK = root.PhoneKit = root.PhoneKit || { apps: {} };

  // 事件規則（遊戲的手機動作 recent）：通話紀錄多一筆（例如突然多一通未接來電）
  PK.phoneRecent = function (host, r) {
    var KEY = host.storeKey ? host.storeKey('phone') : 'phone', s = host.load(KEY, null) || {};
    s.log = s.log || []; s.log.push({ who: r.who, type: r.type || 'missed', time: r.time || '' });
    host.save(KEY, s);
  };
  PK.apps.phone = function (host) {
  var K = PK.kit, KEY = host.storeKey ? host.storeKey('phone') : 'phone';
  var ICON = {
    call: '<svg viewBox="0 0 24 24"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    del: '<svg viewBox="0 0 34 24"><path d="M10 2h20a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H10L1 12z" fill="#e5e5ea"/><path d="M15 8l8 8M23 8l-8 8" stroke="#000" stroke-width="2.2" stroke-linecap="round"/></svg>',
    end: '<svg viewBox="0 0 24 24" style="transform:rotate(135deg)"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.9" fill="none"/><path d="M12 7v5l3.2 2" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round"/></svg>',
    person: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="currentColor"/><circle cx="12" cy="9.6" r="3.4" fill="#fff"/><path d="M5.8 18.2c1.3-2.5 3.5-3.7 6.2-3.7s4.9 1.2 6.2 3.7" fill="#fff"/></svg>',
    pad: '<svg viewBox="0 0 24 24">' + [5, 12, 19].map(function (x) { return [4.5, 10, 15.5].map(function (y) { return '<circle cx="' + x + '" cy="' + y + '" r="2.1" fill="currentColor"/>'; }).join(''); }).join('') + '<circle cx="12" cy="21" r="2.1" fill="currentColor"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9.2" stroke="#007aff" stroke-width="1.5" fill="none"/><path d="M12 11v6" stroke="#007aff" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.1" fill="#007aff"/></svg>',
    msg: '<svg viewBox="0 0 24 24"><path d="M12 4c-4.97 0-9 3.36-9 7.5 0 2.4 1.36 4.53 3.47 5.9L6 21l3.7-2.2c.74.13 1.5.2 2.3.2 4.97 0 9-3.36 9-7.5S16.97 4 12 4z" fill="currentColor"/></svg>',
    missed: '<svg viewBox="0 0 24 24" width="13" height="13"><path d="M5 9l7 7 7-7M5 9h4M5 9v4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    out: '<svg viewBox="0 0 24 24" width="13" height="13"><path d="M7 17L17 7M17 7h-7M17 7v7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'
  };
  var T_DEFAULT = {
    recents: '通話紀錄', contacts: '聯絡人', keypad: '鍵盤', all: '全部', missedTab: '未接來電', noRecents: '沒有通話紀錄', noContacts: '沒有聯絡人',
    mobile: '行動電話', unknown: '未知', missed: '未接來電', in: '來電', out: '撥出電話', call: '撥打', message: '訊息', note: '備註', today: '今天', now: '剛剛',
    callingText: '正在撥號⋯', noAnswerText: '無人接聽', endedText: '通話結束', endLabel: '結束',
    cb1: '靜音', cb2: '鍵盤', cb3: '擴音', cb4: '加入通話', cb5: 'FaceTime', cb6: '聯絡人', back: '聯絡人', backRecents: '通話紀錄',
    noThread: '還沒有和{name}的訊息'
  };

  function S() { return host; }
  function DOC() { return host.doc || document; }
  function P() { return S().data.phone || {}; }
  function esc(s) { return S().esc(s); }
  function T() { var t = K.text(T_DEFAULT, P().text); t.callButtons = [t.cb1, t.cb2, t.cb3, t.cb4, t.cb5, t.cb6]; ['callingText', 'noAnswerText', 'endedText', 'endLabel', 'callButtons'].forEach(function (k) { if (P()[k] != null) t[k] = P()[k]; }); return t; }
  function state() { var s = S().load(KEY, null) || {}; s.log = s.log || []; return s; }
  function save(s) { S().save(KEY, s); }
  function digits(n) { return String(n || '').replace(/\D/g, ''); }

  K.section(host, 'phone');
  K.style(host, 'pk-phone-css', [
    '.phone-app .app-scroll{background:#fff;color:#000;padding-top:0}',
    '.phone-app button{border:0;background:none;font:inherit;color:inherit;cursor:pointer;padding:0}',
    '.phone-app .app-overlay{position:absolute;inset:0;z-index:7;pointer-events:none}.phone-app .app-overlay>*{pointer-events:auto}',
    '.phone-app .ph-kpwrap{position:absolute;inset:0 0 84px;container-type:size}.phone-app .app-scroll:has(.ph-kpwrap){overflow:hidden}',
    '.ph-kp{--k:min(80px,calc((100cqh - 120px)/5.6));display:flex;flex-direction:column;align-items:center;height:100%;padding-top:48px;box-sizing:border-box}',
    '.ph-kp-num{height:70px;font-size:40px;font-weight:400;letter-spacing:1px;margin-top:6px;max-width:92%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.ph-kp-num.long{font-size:28px;line-height:70px}',
    '.ph-kp-name{height:20px;font-size:15px;color:#007aff;margin-top:-6px}',
    '.ph-kp-keys{display:grid;grid-template-columns:repeat(3,var(--k));gap:calc(var(--k)*.2) calc(var(--k)*.32);margin-top:auto}',
    '.ph-key{width:var(--k);height:var(--k);border-radius:50%;background:#f2f2f4!important;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#000;box-shadow:0 2px 10px rgba(0,0,0,.05)}.ph-key:active{background:#d9d9de!important}',
    '.ph-key b{font-size:calc(var(--k)*.42);font-weight:400;line-height:1}.ph-key small{font-size:9.5px;font-weight:700;letter-spacing:2.5px;margin-top:2px}',
    '.ph-kp-bottom{display:grid;grid-template-columns:repeat(3,var(--k));gap:0 calc(var(--k)*.32);margin:calc(var(--k)*.2) 0 6px;align-items:center;justify-items:center}',
    '.ph-kp-call{width:var(--k);height:var(--k);border-radius:50%;background:#34c759!important;color:#fff!important;display:flex;align-items:center;justify-content:center}.ph-kp-call:active{background:#2aa84a!important}.ph-kp-call svg{width:40px;height:40px}',
    '.ph-kp-del{width:44px;height:32px}.ph-kp-del svg{width:40px;height:28px}',
    '.ph-calling{position:absolute;inset:0;z-index:3;color:#fff;text-align:center;background:linear-gradient(160deg,#3f4a5c,#1d222c 60%,#12151b);padding-top:clamp(60px,13vh,110px);display:flex;flex-direction:column;align-items:center}',
    '.ph-calling-status{font-size:17px;opacity:.8}.ph-calling-name{font-size:34px;margin-top:6px;padding:0 20px}',
    '.ph-calling-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:22px 0;margin:auto 34px 0;align-self:stretch}',
    '.ph-calling-grid button{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:13px;color:#fff!important}.ph-calling-grid span{width:72px;height:72px;border-radius:50%;background:rgba(255,255,255,.18);transition:background .15s}.ph-calling-grid button.on span{background:#fff}',
    '.ph-end{width:72px;height:72px;border-radius:50%;background:#ff3b30!important;color:#fff!important;margin-top:auto;display:inline-flex;align-items:center;justify-content:center;flex:none}.ph-end svg{width:38px;height:38px}',
    '.ph-end-label{font-size:13px;margin-top:6px;margin-bottom:58px}',
    '.ph-call-av{width:72px;height:72px;border-radius:50%;object-fit:cover;margin-top:18px;flex:none}',
    '.ph-captions,.ph-choices{display:none}.ph-calling.connected .ph-calling-grid{display:none}',
    '.ph-calling.connected .ph-captions{display:block;width:100%;flex:1;min-height:0;overflow-y:auto;padding:26px 22px 10px;text-align:left;box-sizing:border-box}',
    '.ph-calling.connected .ph-choices{display:flex;flex-direction:column;gap:8px;width:100%;padding:0 22px 14px;box-sizing:border-box}',
    '.ph-cap{margin-bottom:14px;animation:pkcapin .35s ease-out;max-width:88%;cursor:pointer}.ph-cap.me{margin-left:auto;text-align:right}',
    '.ph-cap-text{font-size:17px;line-height:1.45}.ph-cap.them .ph-cap-text{color:#fff}.ph-cap.me .ph-cap-text{color:#8fd3ff}.ph-cap-sub{font-size:13px;color:rgba(255,255,255,.6);margin-top:3px}',
    '@keyframes pkcapin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
    '.ph-choice{width:100%;padding:12px 16px!important;border-radius:14px;background:rgba(255,255,255,.16)!important;color:#fff!important;font-size:15px;text-align:left;line-height:1.35;animation:pkcapin .3s ease-out}.ph-choice:active{background:rgba(255,255,255,.3)!important}.ph-choice small{display:block;font-size:12px;color:rgba(255,255,255,.6);margin-top:2px}',
    '.ph-seg{display:flex;margin:52px auto 0;width:200px;background:#eeeef0;border-radius:9px;padding:2px}.ph-seg a{flex:1;text-align:center;font-size:13px;padding:5px 0;border-radius:7px;color:#000;text-decoration:none}.ph-seg a.on{background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.12);font-weight:600}',
    '.ph-recents .pk-big{padding-top:10px}.ph-rc .pk-row-t.miss{color:#ff3b30}.ph-rc .pk-row-s{display:flex;align-items:center;gap:3px}.ph-rc .pk-av{width:36px;height:36px}',
    '.ph-rc-i{display:inline-flex;padding:4px!important}',
    '.ph-ct{display:flex;flex-direction:column;align-items:center;padding:96px 16px 0}.ph-ct .pk-av{width:96px;height:96px;font-size:40px}',
    '.ph-ct-n{font-size:28px;font-weight:600;margin-top:10px;text-align:center}',
    '.ph-ct-btns{display:flex;gap:10px;margin:16px 0 18px;align-self:stretch}.ph-ct-btns button,.ph-ct-btns a{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;background:#f2f2f6!important;border-radius:12px;padding:9px 0!important;color:#007aff!important;font-size:12px;text-decoration:none}.ph-ct-btns svg{width:22px;height:22px}',
    '.ph-ct-box{align-self:stretch;background:#f2f2f6;border-radius:12px;padding:10px 14px;margin-bottom:10px;text-align:left}.ph-ct-box small{display:block;font-size:13px;color:#000}.ph-ct-box div{font-size:16px;color:#007aff;margin-top:2px;white-space:pre-wrap}.ph-ct-box.note div{color:#000}',
    '.ph-ct-head{position:absolute;top:0;left:0;right:0;padding:50px 10px 0;z-index:2}'
  ].join('\n'));

  /* ---- 資料 ---- */
  function contacts() { return (P().contacts || []).map(function (c, i) { return Object.assign({ _i: i }, c); }).filter(function (c) { return K.shows(host, c); }); }
  function contact(id) { return contacts().filter(function (c) { return String(c.id) === String(id); })[0] || null; }
  function byNumber(num) {
    var d = digits(num); if (!d) return null;
    var c = contacts().filter(function (x) { return digits(x.number) === d; })[0];
    if (c) return { name: c.name, number: c.number, call: c.call, avatar: c.avatar, id: c.id, contact: c };
    var x = (P().dialable || []).filter(function (y) { return digits(y.number) === d && K.shows(host, y); })[0];
    return x ? { name: x.name || x.number, number: x.number, call: x.call || x.script, id: d } : null;
  }
  function who(w) {
    var c = contact(w); if (c) return { name: c.name, number: c.number, avatar: c.avatar, id: c.id, contact: c };
    var b = byNumber(w); return b || { name: w, number: w, id: digits(w) };
  }
  // 通話紀錄：data.js 的（舊的在下）＋玩家自己打的（新的在上）
  function recents() {
    var t = T(), mine = state().log.slice().reverse().map(function (r) { return { who: r.who, type: r.type, time: r.time, mine: true }; });
    var base = (P().recents || []).map(function (r, i) { return Object.assign({ _i: i }, r); }).filter(function (r) { return K.shows(host, r); });
    return mine.concat(base);
  }
  function clock() { var g = K.game(host), d = g && g.clock ? g.clock() : new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function addLog(w, type) { var s = state(); s.log.push({ who: w, type: type, time: clock() }); if (s.log.length > 60) s.log.shift(); save(s); }
  // 好幾個版本的通話劇本：第一個條件成立的
  function pickScript(c) {
    if (!c) return null;
    var list = Array.isArray(c) ? c : [c];
    return list.filter(function (x) { return x && K.check(host, x.if) && (!x.flag || !host.hasFlag || host.hasFlag(x.flag)); })[0] || null;
  }

  /* ---- 數字鍵盤 ---- */
  var dialed = '', callTimer = null, tab = 'keypad', cur = null;
  var KEYS = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
  // keypadOnly: true = 和 SOSHO 一樣只有數字鍵盤（沒有通話紀錄、聯絡人分頁）
  function tabs(on) {
    var t = T();
    if (P().keypadOnly) { K.tabbar(host, 'phone', null, on); return ''; }
    K.tabbar(host, 'phone', [
      { id: 'recents', label: t.recents, href: '#/phone/recents', icon: ICON.clock },
      { id: 'contacts', label: t.contacts, href: '#/phone/contacts', icon: ICON.person },
      { id: 'keypad', label: t.keypad, href: '#/phone', icon: ICON.pad }
    ], on);
    return '';
  }
  function scroll() { return S().$('#phone-scroll'); }
  function renderKeypad() {
    scroll().innerHTML = '<div class="ph-kpwrap"><div class="ph-kp">' +
      '<div class="ph-kp-num" id="ph-kp-num"></div><div class="ph-kp-name" id="ph-kp-name"></div>' +
      '<div class="ph-kp-keys">' + KEYS.map(function (k) { return '<button class="ph-key" data-key="' + esc(k[0]) + '"><b>' + esc(k[0]) + '</b>' + (k[1] ? '<small>' + esc(k[1]) + '</small>' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="ph-kp-bottom"><span></span><button class="ph-kp-call" data-dial>' + ICON.call + '</button><button class="ph-kp-del" id="ph-kp-del" data-del>' + ICON.del + '</button></div>' +
      '</div></div>' + tabs('keypad');
    paintNumber();
  }
  function paintNumber() {
    var n = DOC().getElementById('ph-kp-num'); if (!n) return;
    n.textContent = dialed; n.classList.toggle('long', dialed.length > 11);
    var hit = byNumber(dialed), nm = DOC().getElementById('ph-kp-name');
    if (nm) nm.textContent = hit && hit.contact ? hit.name : '';
    DOC().getElementById('ph-kp-del').style.visibility = dialed ? 'visible' : 'hidden';
  }

  /* ---- 通話紀錄 ---- */
  function renderRecents(onlyMissed) {
    var t = T(), list = recents().filter(function (r) { return !onlyMissed || r.type === 'missed'; });
    scroll().innerHTML = '<div class="ph-recents"><div class="ph-seg"><a href="#/phone/recents" class="' + (onlyMissed ? '' : 'on') + '">' + esc(t.all) + '</a><a href="#/phone/recents/missed" class="' + (onlyMissed ? 'on' : '') + '">' + esc(t.missedTab) + '</a></div>' +
      K.big(t.recents) +
      (list.length ? '<div class="pk-list">' + list.map(function (r) {
        var w = who(r.who);
        return '<div class="pk-row ph-rc" data-rc="' + esc(r.who) + '">' + K.avatar(w.avatar, w.name) +
          '<div class="pk-row-b"><div class="pk-row-t' + (r.type === 'missed' ? ' miss' : '') + '">' + esc(w.name || t.unknown) + (r.count > 1 ? ' (' + (+r.count) + ')' : '') + '</div>' +
          '<div class="pk-row-s">' + (r.type === 'out' ? ICON.out : '') + esc(r.type === 'missed' ? t.missed : w.contact ? t.mobile : r.type === 'out' ? t.out : t.in) + '</div></div>' +
          '<div class="pk-row-r">' + esc(r.time || '') + (w.contact ? '<a class="ph-rc-i" href="#/phone/c/' + encodeURIComponent(w.id) + '" data-info>' + ICON.info + '</a>' : '') + '</div></div>';
      }).join('') + '</div>' : '<div class="pk-empty">' + esc(t.noRecents) + '</div>') + '<div class="pk-pad"></div></div>' + tabs('recents');
  }

  /* ---- 聯絡人 ---- */
  function renderContacts() {
    var t = T(), list = contacts().slice().sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || ''), 'zh-Hant'); });
    scroll().innerHTML = K.big(t.contacts) +
      (list.length ? '<div class="pk-list">' + list.map(function (c) {
        return '<a class="pk-row" href="#/phone/c/' + encodeURIComponent(c.id) + '">' + K.avatar(c.avatar, c.name) + '<div class="pk-row-b"><div class="pk-row-t">' + esc(c.name || c.number) + '</div></div>' +
          (K.locked(host, c) ? '<span class="pk-lock">' + K.lockIcon + '</span>' : '') + '</a>';
      }).join('') + '</div>' : '<div class="pk-empty">' + esc(t.noContacts) + '</div>') + '<div class="pk-pad"></div>' + tabs('contacts');
  }
  function renderContact(id) {
    var t = T(), c = contact(id);
    if (!c) { S().replaceHash('#/phone/contacts'); return; }
    var sms = PK.smsThreadFor ? PK.smsThreadFor(host, c) : null;
    scroll().innerHTML = '<div class="ph-ct-head">' + '<a class="pk-back" href="#/phone/contacts" data-pk-back="#/phone/contacts">' + K.ICON.back + '<span>' + esc(t.back) + '</span></a></div>' +
      '<div class="ph-ct">' + K.avatar(c.avatar, c.name) + '<div class="ph-ct-n">' + esc(c.name || '') + '</div>' +
      '<div class="ph-ct-btns">' + (sms ? '<a href="#/sms/t/' + encodeURIComponent(sms) + '">' + ICON.msg + esc(t.message) + '</a>' : '<button data-nothread="' + esc(c.name || '') + '">' + ICON.msg + esc(t.message) + '</button>') +
        '<button data-callc="' + esc(c.id) + '">' + ICON.call + esc(t.call) + '</button></div>' +
      (c.number ? '<div class="ph-ct-box" data-callc="' + esc(c.id) + '"><small>' + esc(t.mobile) + '</small><div>' + esc(c.number) + '</div></div>' : '') +
      (c.note ? '<div class="ph-ct-box note"><small>' + esc(t.note) + '</small><div>' + K.rich(c.note) + '</div></div>' : '') +
      '</div><div class="pk-pad"></div>' + tabs('contacts');
    if (c.clue) K.clue(host, c.clue);
    if (host.setFlag) host.setFlag('contact_' + c.id);
  }

  /* ---- 撥號、接通 ---- */
  function startCall(w) {
    var t = T(), ov = callOverlay(w.name || w.number, t.callingText, w.avatar), sc = pickScript(w.call);
    addLog(w.contact ? w.id : (w.number || dialed), 'out');
    clearTimeout(callTimer);
    if (sc) callTimer = setTimeout(function () { if (host.setFlag) host.setFlag('tel_' + (w.contact ? w.id : digits(w.number))); connect(ov, w.name, sc); }, sc.ringMs || 2200);
    else callTimer = setTimeout(function () { var st = DOC().getElementById('ph-status'); if (st) st.textContent = t.noAnswerText; }, 3000);
  }
  function callOverlay(name, status, avatar) {
    var t = T(), ov = DOC().createElement('div');
    ov.className = 'ph-calling';
    ov.innerHTML = '<div class="ph-calling-status" id="ph-status">' + esc(status) + '</div><div class="ph-calling-name">' + esc(name) + '</div>' +
      (avatar ? '<img class="ph-call-av" src="' + esc(avatar) + '" alt="">' : '') +
      '<div class="ph-calling-grid">' + (t.callButtons || []).map(function (b) { return '<button data-cbtn><span></span>' + esc(b) + '</button>'; }).join('') + '</div>' +
      '<div class="ph-captions" id="ph-captions"></div><div class="ph-choices" id="ph-choices"></div>' +
      '<button class="ph-end" data-end>' + ICON.end + '</button><div class="ph-end-label">' + esc(t.endLabel) + '</div>';
    var o = S().$('#phone-overlay'); o.innerHTML = ''; o.appendChild(ov);
    S().setDarkStatus(true);
    return ov;
  }
  var talk = null;
  function fmt(n) { return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); }
  function connect(ov, name, script) {
    ov.classList.add('connected'); stopTalk();
    talk = { script: script, name: name, secs: 0 };
    var st = DOC().getElementById('ph-status'); st.textContent = fmt(0);
    talk.clock = setInterval(function () { if (!talk) return; talk.secs++; st.textContent = fmt(talk.secs); }, 1000);
    goNode(script.start || 'start');
  }
  function stopTalk() { if (!talk) return; clearInterval(talk.clock); clearTimeout(talk.timer); talk = null; }
  function goNode(id) {
    if (!talk) return;
    var node = (talk.script.nodes || {})[id];
    if (!node) { hangUp(); return; }
    talk.node = node; talk.line = 0;
    if (node.flag && host.setFlag) host.setFlag(node.flag);
    K.apply(host, node.effects);
    S().$('#ph-choices').innerHTML = '';
    nextLine();
  }
  function nextLine() {
    if (!talk) return;
    clearTimeout(talk.timer);
    var lines = talk.node.lines || [];
    if (talk.line >= lines.length) { afterLines(); return; }
    var l = lines[talk.line++], box = S().$('#ph-captions'), el = DOC().createElement('div');
    el.className = 'ph-cap ' + (l.who === 'me' ? 'me' : 'them');
    el.innerHTML = '<div class="ph-cap-text">' + esc(l.text) + '</div>' + (l.sub ? '<div class="ph-cap-sub">' + esc(l.sub) + '</div>' : '');
    box.appendChild(el); box.scrollTop = box.scrollHeight;
    var len = String(l.text || '').length + String(l.sub || '').length * .5;
    talk.timer = setTimeout(nextLine, l.ms || Math.min(4500, 1200 + len * 60));
  }
  function choicesNow() { return ((talk && talk.node.choices) || []).map(function (c, i) { return { c: c, i: i }; }).filter(function (x) { return K.check(host, x.c.if); }); }
  function afterLines() {
    var node = talk.node, ch = choicesNow();
    if (ch.length) {
      S().$('#ph-choices').innerHTML = ch.map(function (x) {
        return '<button class="ph-choice" data-choice="' + x.i + '">' + esc(x.c.label) + (x.c.sub && x.c.sub !== x.c.label ? '<small>' + esc(x.c.sub) + '</small>' : '') + '</button>';
      }).join('');
      var box = S().$('#ph-captions'); box.scrollTop = box.scrollHeight;
      return;
    }
    talk.timer = setTimeout(function () { if (node.endFlag && host.setFlag) host.setFlag(node.endFlag); hangUp(); }, node.waitMs || 1600);
  }
  function choose(i) {
    if (!talk) return;
    var c = (talk.node.choices || [])[i]; if (!c) return;
    S().$('#ph-choices').innerHTML = '';
    K.apply(host, c.effects);
    if (c.flag && host.setFlag) host.setFlag(c.flag);
    if (c.hangup) { hangUp(); return; }
    if (c.say !== false) {
      var box = S().$('#ph-captions'), el = DOC().createElement('div');
      el.className = 'ph-cap me';
      el.innerHTML = '<div class="ph-cap-text">' + esc(c.say || c.label) + '</div>' + (c.sub ? '<div class="ph-cap-sub">' + esc(c.sub) + '</div>' : '');
      box.appendChild(el); box.scrollTop = box.scrollHeight;
    }
    talk.timer = setTimeout(function () { goNode(c.next); }, 900);
  }
  function hangUp() {
    stopTalk();
    var st = DOC().getElementById('ph-status'); if (st) st.textContent = T().endedText;
    setTimeout(endCall, 900);
  }
  function endCall() {
    clearTimeout(callTimer); stopTalk();
    S().$('#phone-overlay').innerHTML = '';
    S().setDarkStatus(false);
    route(current);
  }

  var current = [];
  function route(parts) {
    current = parts || [];
    clearTimeout(callTimer); stopTalk();
    var o = S().$('#phone-overlay'); if (o) o.innerHTML = '';
    S().setDarkStatus(false);
    cur = null;
    var a = current[0] || '';
    if (P().keypadOnly && a) { S().replaceHash('#/phone'); return; }
    if (a === 'recents') { tab = 'recents'; renderRecents(current[1] === 'missed'); }
    else if (a === 'contacts') { tab = 'contacts'; renderContacts(); }
    else if (a === 'c') {
      tab = 'contacts';
      var c = contact(current[1]);
      if (!c) { S().replaceHash('#/phone/contacts'); return; }
      cur = { list: 'contacts', i: c._i, id: c.id };
      if (K.locked(host, c)) { renderContacts(); K.guard(host, c, function () { renderContact(c.id); }, '#/phone/contacts'); }
      else renderContact(c.id);
    }
    else { tab = 'keypad'; renderKeypad(); }
    scroll().scrollTop = 0;
  }

  DOC().addEventListener('click', function (e) {
    var app = DOC().getElementById('app-phone');
    if (!app || !app.contains(e.target)) return;
    var el;
    if ((el = e.target.closest('[data-key]'))) { if (dialed.length < 20) dialed += el.getAttribute('data-key'); paintNumber(); return; }
    if (e.target.closest('[data-del]')) { dialed = dialed.slice(0, -1); paintNumber(); return; }
    if (e.target.closest('[data-dial]')) { if (dialed) { var hit = byNumber(dialed) || { name: dialed, number: dialed }; startCall(hit); } return; }
    if ((el = e.target.closest('[data-choice]'))) { choose(+el.getAttribute('data-choice')); return; }
    if (e.target.closest('.ph-cap') && talk && !(choicesNow().length && talk.line >= (talk.node.lines || []).length)) { nextLine(); return; }
    if (e.target.closest('[data-end]')) { endCall(); return; }
    if (e.target.closest('[data-info]')) return;
    if ((el = e.target.closest('[data-callc]'))) { var c = contact(el.getAttribute('data-callc')); if (c) startCall({ name: c.name, number: c.number, avatar: c.avatar, call: c.call, id: c.id, contact: c }); return; }
    if ((el = e.target.closest('[data-rc]'))) { var w = who(el.getAttribute('data-rc')); if (w.contact && K.locked(host, w.contact)) { K.guard(host, w.contact, function () { startCall(w); }); return; } startCall(w); return; }
    if ((el = e.target.closest('[data-pk-back]'))) { e.preventDefault(); S().goBack(el.getAttribute('data-pk-back')); return; }
    if ((el = e.target.closest('[data-cbtn]'))) { el.classList.toggle('on'); return; }   // 通話中的按鈕：點了亮起來／再點關掉（和 iPhone 一樣）
    if ((el = e.target.closest('[data-nothread]'))) { S().toast(K.fill(T().noThread, { name: el.getAttribute('data-nothread') })); return; }
    if (e.target.closest('[data-na]')) S().toast();
  });

  return {
    route: route,
    api: {
      current: function () { return cur; },
      tab: function () { return tab; },
      dial: function (num) { dialed = digits(num); paintNumber(); }
    }
  };
  };
})(typeof window !== 'undefined' ? window : this);
