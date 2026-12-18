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
 *   bg: { week, ending, name, save }   // 其他畫面的背景圖：每週回顧、結局卡、輸入名字／生日、存檔
 * }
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
    var out = imp.join('') + (v.length ? ':root{' + v.join(';') + '}' : '') + r.filter(Boolean).join('\n');
    return out;
  }
  // 套到某個畫面（遊戲本身或 SORT 的預覽 iframe）
  function apply(t, doc, url) {
    doc = doc || document;
    var el = doc.getElementById('pk-theme'), s = css(t, url);
    if (!s) { if (el) el.remove(); return; }
    if (!el) { el = doc.createElement('style'); el.id = 'pk-theme'; }
    if (el.textContent !== s) el.textContent = s;
    (doc.head || doc.documentElement).appendChild(el);   // 放在最後，蓋過遊戲的 css
  }
  var api = { FONTS: FONTS, css: css, apply: apply, gUrl: gUrl };
  window.PhoneKit = window.PhoneKit || {};
  window.PhoneKit.theme = api;
  // 遊戲裡：載入時套用 data.js 的 theme
  if (window.SITE_DATA && !window.SORT && typeof document !== 'undefined') {
    var go = function () { apply(window.SITE_DATA.theme, document); };
    if (document.head) go(); else document.addEventListener('DOMContentLoaded', go);
  }
})();
