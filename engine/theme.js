/* =========================================================
 * 外觀（PhoneKit.theme）：劇情對話框、名字牌、選項按鈕、字型、頭像相框、選單配色
 *   資料：data.js 的 theme（SORT「設定 → 外觀」）。沒寫的地方 = 遊戲自己的 css（css/theme.css）原本的樣子
 *   遊戲：載入時自動套用；SORT：劇情預覽、外觀頁的預覽也用這一份（PhoneKit.theme.apply）
 *
 * theme: {
 *   font:   { family: "Google 字型名稱" | "file", file: "fonts/sort/xx.woff2", fallback: "Google 字型名稱"（缺字用）,
 *             size: 16, weight: 500, lineHeight: 1.6 },
 *   colors: { text, name, accent, plate, plateLine, panel, soft, page },   // 文字、名字標題、強調、名字牌按鈕、按鈕框線、面板、淺格子、每月安排底色
 *   pattern: false,                                                       // false = 面板不要格紋
 *   box: { type: "image" | "color",
 *          image, narration, w, h,                                        // 設計圖（有名字／旁白）和圖的寬高（比例）
 *          text: { left, right, top, height }, who: { left, width, top, height },   // 百分比（從對話框左上角算）
 *          bg: "#hex", alpha: 0.85, radius: 18, border: 2, borderColor, height: 45,  // type = color：底色、不透明度、圓角、框線、高度（寬的幾 %）
 *          whoBg: "#hex" },
 *   choice: { radius: 18 },
 *   face: { right, bottom, width, shape: "circle" | "round" | "", border: "#hex" },
 *   bg: { week, ending, name, save },  // 其他畫面的背景圖：每週回顧、結局卡、輸入名字／生日、存檔
 *   skin: "pixel"                      // 整體風格：沒寫 = 遊戲原本的樣子；pixel = 像素風（劇情畫面＋手機 App 一起換）
 * }
 * 像素風的字型：Fusion Pixel 12px（TakWolf，SIL OFL 1.1，可以免費商用），從 jsDelivr 載入，只下載用到的字
 * ========================================================= */
(function () {
  'use strict';
  // 免費、可以商用的字型（Google Fonts）：[字型名稱, 中文名, 風格, 'jp' = 日文字型（中文缺字多，要搭配缺字用的字型）]
  var FONTS = [
    ['Noto Serif TC', '思源宋體', '明體'], ['Noto Sans TC', '思源黑體', '黑體'], ['LXGW WenKai TC', '霞鶩文楷', '楷書'],
    ['Huninn', 'jf 粉圓', '圓體'], ['Iansui', '芫荽', '手寫'], ['Chiron Hei HK', '昭源黑體', '黑體'], ['Chiron Sung HK', '昭源宋體', '明體'],
    ['Cactus Classical Serif', '仙人掌明體', '明體'],
    ['Kaisei Decol', 'Kaisei Decol', '明體', 'jp'], ['Zen Maru Gothic', 'Zen Maru Gothic', '圓體', 'jp'], ['Klee One', 'Klee One', '手寫', 'jp'],
    ['Kiwi Maru', 'Kiwi Maru', '圓體', 'jp'], ['Hina Mincho', 'Hina Mincho', '明體', 'jp'], ['Yuji Syuku', 'Yuji Syuku', '毛筆', 'jp'], ['Mochiy Pop One', 'Mochiy Pop One', '可愛', 'jp']
  ];
  var COLOR_VARS = { text: '--pk-text', name: '--pk-name', accent: '--pk-accent', plate: '--pk-plate', plateLine: '--pk-plate-line', panel: '--pk-panel', soft: '--pk-soft', page: '--pk-page' };
  // 輸入名字、生日、頭貼的卡片 = class 只有 vn-name 的那種（其他提示卡片有第二個 class）
  var BG_SEL = { week: '.wk-in', ending: '.end-card', name: '[class="vn-name"] form', save: '.vn-save' };
  function num(v) { return v != null && v !== '' && !isNaN(+v); }
  function q(s) { return '"' + String(s).replace(/["\\\n]/g, '') + '"'; }
  function col(s) { s = String(s || '').trim(); return /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i.test(s) ? s : ''; }
  function rgba(hex, a) {
    var m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || ''); if (!m) return col(hex) || 'rgba(255,255,255,.9)';
    return 'rgba(' + parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) + ',' + (num(a) ? Math.max(0, Math.min(1, +a)) : 1) + ')';
  }
  function gUrl(fam) { return 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(fam).replace(/%20/g, '+') + ':wght@400;700&display=swap'; }
  function pos(sel, p, keys) {
    if (!p) return '';
    var o = keys.filter(function (k) { return num(p[k]); }).map(function (k) { return k + ':' + (+p[k]) + '%'; });
    return o.length ? sel + '{' + o.join(';') + '}' : '';
  }
  // theme → css 文字；url(路徑) = 圖、字型檔的網址（SORT 預覽時還沒送出的檔案用暫時網址）
  function css(t, url) {
    t = t || {}; url = url || function (p) { return p; };
    var imp = [], r = [], v = [];
    var c = t.colors || {};
    Object.keys(COLOR_VARS).forEach(function (k) { var x = col(c[k]); if (x) v.push(COLOR_VARS[k] + ':' + x); });
    if (t.pattern === false) v.push('--pk-gingham:linear-gradient(transparent,transparent)');
    // 字型
    var f = t.font || {}, fam = '';
    if (f.family === 'file' && f.file) { r.push('@font-face{font-family:"SORT Font";src:url(' + q(url(f.file)) + ');font-weight:100 900;font-display:swap}'); fam = '"SORT Font"'; }
    else if (f.family && f.family !== 'file') { imp.push('@import url(' + q(gUrl(f.family)) + ');'); fam = q(f.family); }
    if (fam) {
      var fb = f.fallback && f.fallback !== f.family ? f.fallback : '';
      if (fb) imp.push('@import url(' + q(gUrl(fb)) + ');');
      v.push('--pk-font:' + fam + (fb ? ',' + q(fb) : '') + ',"Noto Serif TC","Songti TC","PMingLiU",serif');
    }
    var tx = [];
    if (num(f.size)) tx.push('font-size:' + (+f.size) + 'px');
    if (num(f.weight)) tx.push('font-weight:' + (+f.weight));
    if (num(f.lineHeight)) tx.push('line-height:' + (+f.lineHeight));
    if (tx.length) r.push('.vn-text{' + tx.join(';') + '}');
    // 對話框
    var b = t.box || {};
    if (b.type === 'color') {
      var bg = rgba(b.bg || '#ffffff', num(b.alpha) ? b.alpha : 0.9), bd = num(b.border) ? +b.border : 2, rad = num(b.radius) ? +b.radius : 18;
      var line = col(b.borderColor) || 'var(--pk-plate-line)';
      r.push('.vn-box{aspect-ratio:100 / ' + (num(b.height) ? +b.height : 45) + '}');
      r.push('.vn-box::before,.vn-box.narration::before{background:' + bg + ';background-image:none;border-radius:' + rad + 'px;border:' + bd + 'px solid ' + line + ';box-shadow:0 6px 20px rgba(0,0,0,.18)}');
      r.push('.vn-text{left:6%;right:6%;top:16%;height:70%}');
      r.push('.vn-who{left:5%;top:0;width:auto;height:auto;transform:translateY(-55%);padding:5px 18px;border-radius:99px;background:' + (col(b.whoBg) || 'var(--pk-plate)') + ';border:' + Math.max(1, bd) + 'px solid ' + line + '}');
      r.push('.vn-next{right:5%;bottom:10%}');
    } else if (b.image) {
      r.push('.vn-box::before{background-image:url(' + q(url(b.image)) + ')}');
      r.push('.vn-box.narration::before{background-image:url(' + q(url(b.narration || b.image)) + ')}');
      if (num(b.w) && num(b.h)) r.push('.vn-box{aspect-ratio:' + (+b.w) + ' / ' + (+b.h) + '}');
    }
    r.push(pos('.vn-text', b.text, ['left', 'right', 'top', 'height']));
    r.push(pos('.vn-who', b.who, ['left', 'width', 'top', 'height']));
    // 選項按鈕
    var ch = t.choice || {};
    if (num(ch.radius)) r.push('.vn-choices button,.sch-col button,.sch-actions button,.title-scr button{border-radius:' + (+ch.radius) + 'px !important}');
    // 頭像相框
    var fc = t.face || {};
    r.push(pos('.vn-face', fc, ['right', 'bottom', 'width']));
    if (fc.shape === 'circle' || fc.shape === 'round') r.push('.vn-face{aspect-ratio:1;height:auto;object-fit:cover;border-radius:' + (fc.shape === 'circle' ? '50%' : '18%') + ';border:3px solid ' + (col(fc.border) || 'var(--pk-plate-line)') + ';box-shadow:0 4px 14px rgba(0,0,0,.18)}');
    // 其他畫面的背景圖
    var bgs = t.bg || {};
    Object.keys(BG_SEL).forEach(function (k) { if (bgs[k]) r.push(BG_SEL[k] + '{background:url(' + q(url(bgs[k])) + ') center / cover no-repeat !important}'); });
    if (t.skin === 'pixel') {
      imp.push('@import url(' + q(PX_FONT) + ');'); r.unshift(PX);
      // 像素風跟著「顏色」設定：有填的顏色換掉像素風預設的粉紫
      var pv = [];
      Object.keys(PX_COL).forEach(function (k) { var x = col(c[k]); if (x) PX_COL[k].forEach(function (n) { pv.push(n + ':' + x); }); });
      if (pv.length) r.splice(1, 0, ':root.pk-px{' + pv.join(';') + '}');
    }
    var out = imp.join('') + (v.length ? ':root{' + v.join(';') + '}' : '') + r.filter(Boolean).join('\n');
    return out;
  }

  /* ---------------- 整體風格：像素風（skin: "pixel"）----------------
   *   html 加上 class="pk-px"，下面的樣式全部只在這個 class 底下生效 → 沒選的遊戲完全不受影響
   *   顏色：--px-ink 字、--px-line 框線和陰影、--px-paper 面板、--px-btn 按鈕底、--px-pink 主要按鈕、--px-deep 名字牌陰影和標題、--px-soft 淡底、--px-page 日程存檔的底、--px-shade 面板內側陰影
   *   有在「顏色」設定填的顏色會換掉這裡的預設（PX_COL） */
  var PX_FONT = 'https://cdn.jsdelivr.net/npm/@vp-tw/cjk-web-fonts-fusion-pixel-font@0.0.1/dist/12px/proportional/zh_hant/Fusion-Pixel-12px-Proportional-Traditional-Chinese.css';
  // 「顏色」設定 → 像素風的哪個顏色：對話的字 = 字、名字標題 = 名字牌陰影和標題、名字牌按鈕 = 按鈕底、按鈕框線 = 所有框線和陰影、
  //   選中強調 = 主要按鈕（確定、開始）、選單面板 = 面板和對話框、面板裡的格子 = 淡底和聊天室底色、每月安排底色 = 日程、存檔、紀錄的底
  var PX_COL = { text: ['--px-ink'], name: ['--px-deep'], plate: ['--px-btn'], plateLine: ['--px-line'], accent: ['--px-pink'], panel: ['--px-paper'], soft: ['--px-soft', '--px-sky'], page: ['--px-page'] };
  var PX = [
    ':root.pk-px{--px-ink:#3b2a4a;--px-paper:#fff8fb;--px-pink:#ff8fbf;--px-deep:#d94f8a;--px-soft:#ffe3ef;--px-shade:#f2c1d8;--px-sky:#cfe6ff;--px-line:var(--px-ink);--px-shade:color-mix(in srgb,var(--px-pink) 40%,var(--px-paper));--px-narr:#f4efff;--px-narr:color-mix(in srgb,var(--px-soft) 60%,var(--px-paper));--px-btn:var(--px-paper);--px-page:var(--px-soft);',
    '--px-font:"Fusion Pixel 12px Proportional Traditional Chinese",var(--pk-font,"Noto Sans TC"),sans-serif;--px-box:inset -4px -4px 0 var(--px-shade),4px 4px 0 var(--px-line);--px-sm:inset -3px -3px 0 var(--px-shade),3px 3px 0 var(--px-line)}',
    // 字型、全部直角
    '.pk-px body,.pk-px body *{font-family:var(--px-font) !important;font-synthesis:none;-webkit-font-smoothing:none;-moz-osx-font-smoothing:grayscale;letter-spacing:0 !important}',
    '.pk-px *,.pk-px *::before,.pk-px *::after{border-radius:0 !important}',
    '.pk-px .kk-gav,.pk-px .kk-gav *,.pk-px .kk-av,.pk-px .ig-avatar,.pk-px .x-av{clip-path:none !important;-webkit-mask:none !important;mask:none !important}',
    '.pk-px .app-icon img,.pk-px .kk-av,.pk-px .kk-av img,.pk-px .ig-avatar,.pk-px .x-av,.pk-px .vn-face{image-rendering:pixelated}',
    // ---- 劇情：對話框 ----
    '.pk-px .vn-box{left:10px;right:10px;bottom:26px;aspect-ratio:auto;height:168px;min-height:0}',
    '.pk-px .vn-box::before,.pk-px .vn-box.narration::before{background:var(--px-paper) !important;background-image:none !important;border:4px solid var(--px-line);box-shadow:inset -5px -5px 0 var(--px-shade),6px 6px 0 var(--px-line)}',
    '.pk-px .vn-box.narration::before{background:var(--px-narr) !important}',
    '.pk-px .vn-text{left:20px;right:20px;top:30px;height:auto;bottom:20px;color:var(--px-ink);font-size:18px;line-height:1.6;font-weight:400;text-shadow:none}',
    '.pk-px .vn-who{left:14px;top:-18px;width:auto;height:auto;padding:5px 14px;background:var(--px-line);color:#fff;border:0;box-shadow:4px 4px 0 var(--px-deep);font-size:16px;font-weight:400}',
    '.pk-px .vn-next{right:18px;bottom:14px;border-top-color:var(--px-deep);animation-timing-function:steps(2)}',
    '.pk-px .vn-face{border:4px solid var(--px-line);background:var(--px-soft);box-shadow:4px 4px 0 var(--px-line)}',
    // 選項、所有粉紅名字牌風格的按鈕
    '.pk-px .vn-choices{background:rgba(59,42,74,.4)}',
    '.pk-px .vn-choices button,.pk-px .vn-name button,.pk-px .sch-col button,.pk-px .sch-cast button,.pk-px .sch-actions button,.pk-px .pl-blk,.pk-px .pl-actions button,.pk-px .title-scr button,.pk-px .title-box .title-v,.pk-px .ios-alert-btns button{background:var(--px-btn) !important;color:var(--px-ink) !important;border:3px solid var(--px-line) !important;box-shadow:var(--px-sm) !important;font-weight:400 !important;text-shadow:none !important}',
    '.pk-px .vn-choices button{padding:14px 16px;font-size:17px}',
    '.pk-px .vn-choices button:active,.pk-px .title-scr button:active,.pk-px .vn-name button:active,.pk-px .pl-blk:active{transform:translate(3px,3px) !important;box-shadow:inset -3px -3px 0 var(--px-shade) !important;filter:none}',
    '.pk-px .vn-name button[type=submit],.pk-px .pl-actions button:last-child,.pk-px .title-box .title-v:first-child{background:var(--px-pink) !important;color:#fff !important;box-shadow:inset -3px -3px 0 var(--px-deep),3px 3px 0 var(--px-line) !important}',
    '.pk-px .title-box .title-v[disabled]{opacity:.5;box-shadow:none !important}',
    '.pk-px .vn-tools button{background:var(--px-paper);color:var(--px-ink);border:2px solid var(--px-line);box-shadow:2px 2px 0 var(--px-line);font-weight:400}',
    // 面板：輸入名字、日程、每週回顧、存檔、紀錄、標題選單
    '.pk-px .vn-name form,.pk-px .pl-in,.pk-px .sch-in,.pk-px .wk-in,.pk-px .title-box,.pk-px .end-card{background:var(--px-paper) !important;background-image:none !important;border:4px solid var(--px-line) !important;box-shadow:var(--px-box) !important;color:var(--px-ink) !important}',
    '.pk-px .pl-in,.pk-px .sch-in,.pk-px .wk-in{box-sizing:border-box;padding:14px 10px}',
    '.pk-px .vn-name form input,.pk-px .vn-name form select{background:#fff;border:3px solid var(--px-line) !important;box-shadow:inset 3px 3px 0 var(--px-shade)}',
    '.pk-px .vn-name,.pk-px .pl,.pk-px .sch{background:rgba(59,42,74,.45) !important}',
    '.pk-px .pl,.pk-px .sch,.pk-px .wk,.pk-px .vn-log,.pk-px .vn-save{background-color:var(--px-page) !important;background-image:linear-gradient(rgba(59,42,74,.07) 2px,transparent 2px),linear-gradient(90deg,rgba(59,42,74,.07) 2px,transparent 2px) !important;background-size:16px 16px !important;color:var(--px-ink)}',
    '.pk-px .vn-log-line,.pk-px .vn-save-list button{background:var(--px-paper);border:3px solid var(--px-line);box-shadow:var(--px-sm)}',
    '.pk-px .vn-log-line b,.pk-px .vn-log-choice,.pk-px .pl-title,.pk-px .vn-name b{color:var(--px-deep) !important;font-weight:400}',
    // ---- 手機 ----
    '.pk-px .statusbar{font-weight:400}',
    '.pk-px .home-grid .app-icon img{border:3px solid var(--px-line);box-shadow:3px 3px 0 var(--px-line)}',
    '.pk-px .home-grid .app-icon span{text-shadow:1px 1px 0 var(--px-line),-1px 0 0 var(--px-line),0 -1px 0 var(--px-line),1px 0 0 var(--px-line) !important}',
    '.pk-px .home-sleep{color:var(--px-ink) !important;text-shadow:none !important}',
    '.pk-px .cal-widget,.pk-px .home-sleep,.pk-px .ios-alert,.pk-px .ig-sheet,.pk-px .ps-sheet,.pk-px .pt-sheet,.pk-px .st-sheet,.pk-px .nt-alert{border:3px solid var(--px-line) !important;box-shadow:4px 4px 0 var(--px-line) !important;background:var(--px-paper) !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important}',
    // 各 App 的上方、下方列：粗線
    '.pk-px .kk-head,.pk-px .kk-chat-head,.pk-px .ig-top,.pk-px .x-top,.pk-px .pt-libhead,.pk-px .nt-nav{border-bottom:3px solid var(--px-line) !important}',
    '.pk-px .ig-tabbar,.pk-px .x-tabbar,.pk-px .pt-tabs,.pk-px .kk-input,.pk-px .nt-bottom{border-top:3px solid var(--px-line) !important}',
    // 頭貼：方形加框
    '.pk-px .kk-av,.pk-px .kk-chatrow-av img,.pk-px .ig-avatar,.pk-px .x-av,.pk-px .kk-gav img{border:2px solid var(--px-line) !important}',
    // KakaoTalk：泡泡
    '.pk-px .kk-chat,.pk-px .kk-msgs{background-color:var(--px-sky)}',
    '.pk-px .kk-bubble{border:2px solid var(--px-line);box-shadow:2px 2px 0 var(--px-line);font-size:15px}',
    '.pk-px .kk-bubble::before,.pk-px .kk-bubble::after{display:none}',
    '.pk-px .kk-chatrow{border-bottom:2px dashed rgba(59,42,74,.15)}',
    '.pk-px .kk-input input,.pk-px .kk-input textarea,.pk-px .kk-field{border:2px solid var(--px-line) !important;background:#fff !important}',
    // IG、X：貼文之間、按鈕
    '.pk-px .ig-feed-post{border-bottom:3px solid var(--px-line)}',
    '.pk-px .x-tw{border-bottom:2px solid var(--px-line)}',
    '.pk-px .x-fab{border:3px solid var(--px-line);box-shadow:3px 3px 0 var(--px-line)}',
    '.pk-px .ig-btns button,.pk-px .ig-btns a,.pk-px .ig-edit-row input{border:2px solid var(--px-line) !important;box-shadow:2px 2px 0 var(--px-line)}',
    // 設定、相簿、備忘錄：一塊一塊的面板
    '.pk-px .st-group,.pk-px .pt-card,.pk-px .pt-acard,.pk-px .nt-group{border:3px solid var(--px-line);box-shadow:3px 3px 0 var(--px-line)}',
    '.pk-px .st-ico,.pk-px .pt-cell img,.pk-px .pt-acover{border:2px solid var(--px-line)}',
    // 謎題、提示
    '.pk-px .toast{border:3px solid var(--px-line);box-shadow:3px 3px 0 var(--px-line)}'
  ].join('\n');
  // 套到某個畫面（遊戲本身或 SORT 的預覽 iframe）
  function apply(t, doc, url) {
    doc = doc || document;
    var el = doc.getElementById('pk-theme'), s = css(t, url);
    doc.documentElement.classList.toggle('pk-px', !!(t && t.skin === 'pixel'));
    if (!s) { if (el) el.remove(); return; }
    if (!el) { el = doc.createElement('style'); el.id = 'pk-theme'; }
    if (el.textContent !== s) el.textContent = s;
    (doc.head || doc.documentElement).appendChild(el);   // 放在最後，蓋過遊戲的 css
  }
  var api = { FONTS: FONTS, css: css, apply: apply, gUrl: gUrl, SKINS: [['', '原本的樣子'], ['pixel', '像素風']] };
  window.PhoneKit = window.PhoneKit || {};
  window.PhoneKit.theme = api;
  // 遊戲裡：載入時套用 data.js 的 theme
  if (window.SITE_DATA && !window.SORT && typeof document !== 'undefined') {
    var go = function () { apply(window.SITE_DATA.theme, document); };
    if (document.head) go(); else document.addEventListener('DOMContentLoaded', go);
  }
})();
