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
 *   skin: "pixel"                      // 整體風格：沒寫 = 遊戲原本的樣子；pixel = 像素風（劇情畫面＋手機 App 一起換）；glass = 玻璃風（卡片、面板、紀錄、存檔）
 *   glass: { line, bg, alpha, text, star, // 玻璃風的顏色：框線、底色、透明度、字、星星
 *            frame: { image, w, h, slice, shape, scale, small },   // 方塊用設計圖（九宮格延伸，星星不變形）
 *            round: { image, size, circle } }                     // 右上圓形按鈕用設計圖
 *   glass.unify: true                   // 小按鈕、提示膠囊、方塊裡的小卡、劇情紀錄／存檔統一成方塊同一套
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
    // 選項按鈕用圖（可不放）：左右兩端（slice %）照原比例不拉長，只拉中間 → 字多字少都不變形；w/h = 圖的原始大小，height = 按鈕高（px）
    if (ch.image) {
      var cw = num(ch.w) ? +ch.w : 500, chh = num(ch.h) ? +ch.h : 270, sl = num(ch.slice) ? +ch.slice : 30, bh = num(ch.height) ? +ch.height : 80;
      var side = Math.round(bh * (cw * sl / 100) / chh);
      r.push('.vn-choices button{height:' + bh + 'px;padding:0 !important;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden;background:none !important;box-shadow:none !important;border-radius:0 !important;' +
        'border-style:solid !important;border-color:transparent !important;border-width:0 ' + side + 'px !important;border-image:url(' + q(url(ch.image)) + ') 0 ' + sl + '% fill / 0 ' + side + 'px stretch !important}');
      r.push('.vn-choices{gap:0}.vn-choices button+button{margin-top:-' + Math.round(bh * 0.3) + 'px}');
      if (ch.wrap) r.push('.vn-choices button{white-space:normal;text-align:center;line-height:1.35;font-size:15px}');   // wrap: true = 字太長時換行（最多兩行），不會被切掉
    }
    // 劇情右上角的按鈕（自動、快轉、紀錄、存檔）：glass = 半透明灰底＋細格線＋細框線＋白光，旁邊點綴星星（line = 框線色，bg = 底色）
    var tl = t.tools || {};
    if (tl.style === 'glass') {
      var tline = col(tl.line) || '#8fe6cc', tbg = rgba(tl.bg || '#dedede', num(tl.alpha) ? tl.alpha : 0.8);
      r.push('.vn-tools button{background-color:' + tbg + ' !important;background-image:linear-gradient(rgba(255,255,255,.2) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.2) 1px,transparent 1px) !important;background-size:6px 6px !important;' +
        'border:1.5px solid ' + tline + ' !important;border-radius:99px !important;box-shadow:0 0 10px 2px rgba(255,255,255,.55) !important;font-weight:500}');
      r.push('.vn-tools button.on{background-color:' + tline + ' !important;background-image:none !important;color:#3d3340 !important;border-color:' + tline + ' !important}');
      r.push('.vn-tools::before,.vn-tools::after{content:"\\2605";position:absolute;pointer-events:none;line-height:1}');
      r.push('.vn-tools::after{right:-7px;top:-11px;font-size:17px;color:' + tline + ';text-shadow:0 0 6px rgba(255,255,255,.7)}');
      r.push('.vn-tools::before{left:-6px;bottom:-9px;font-size:12px;color:#fff;text-shadow:0 0 6px rgba(255,255,255,.8)}');
    }
    // 頭像相框
    var fc = t.face || {};
    r.push(pos('.vn-face', fc, ['right', 'bottom', 'width']));
    if (fc.shape === 'circle' || fc.shape === 'round') r.push('.vn-face{aspect-ratio:1;height:auto;object-fit:cover;border-radius:' + (fc.shape === 'circle' ? '50%' : '18%') + ';border:3px solid ' + (col(fc.border) || 'var(--pk-plate-line)') + ';box-shadow:0 4px 14px rgba(0,0,0,.18)}');
    // 其他畫面的背景圖
    var bgs = t.bg || {};
    Object.keys(BG_SEL).forEach(function (k) { if (bgs[k]) r.push(BG_SEL[k] + '{background:url(' + q(url(bgs[k])) + ') center / cover no-repeat !important}'); });
    if (t.skin === 'glass') r.push(glassCss(t, url));
    if (t.skin === 'pixel') {
      imp.push('@import url(' + q(PX_FONT) + ');'); r.unshift(PX + '\n' + pxIconCss());
      // 像素風跟著「顏色」設定：有填的顏色換掉像素風預設的粉紫
      var pv = [];
      Object.keys(PX_COL).forEach(function (k) { var x = col(c[k]); if (x) PX_COL[k].forEach(function (n) { pv.push(n + ':' + x); }); });
      if (pv.length) r.splice(1, 0, ':root.pk-px{' + pv.join(';') + '}');
    }
    var out = imp.join('') + (v.length ? ':root{' + v.join(';') + '}' : '') + r.filter(Boolean).join('\n');
    return out;
  }


  /* ---------------- 整體風格：玻璃風（skin: "glass"）----------------
   *   半透明底（glass.bg、alpha，沒寫 = 淡灰）＋細白格線＋薄荷綠細框＋白光＋星星點綴
   *   套用在：輸入名字等卡片、作者疊甲、標題的讀檔面板、紀錄、存檔、iOS 提示框、結局畫面
   *   按鈕：有設定選項按鈕圖（choice.image）就用那張圖，沒有就是薄荷綠框的膠囊 */
  function glassCss(t, url) {
    var ch = t.choice || {}, gl = t.glass || {};
    var line = col(gl.line) || '#8fe6cc', bg = rgba(gl.bg || '#dedede', num(gl.alpha) ? gl.alpha : 0.9), ink = col(gl.text) || '#3d3340', star = col(gl.star) || '#79f2cc';
    var grid = 'linear-gradient(rgba(255,255,255,.28) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.28) 1px,transparent 1px)';
    var panel = 'background-color:var(--gl-bg) !important;background-image:' + grid + ' !important;background-size:12px 12px !important;border:2px solid var(--gl-line) !important;border-radius:22px !important;box-shadow:0 0 18px 4px rgba(255,255,255,.55),inset 0 0 0 1px rgba(255,255,255,.5) !important;color:var(--gl-ink) !important;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)';
    var P = '.vn-name form,.title-panel,.ios-alert,.vn-log-line,.vn-save-list button';
    var r = [':root{--gl-line:' + line + ';--gl-bg:' + bg + ';--gl-ink:' + ink + ';--gl-star:' + star + '}',
      // 後面變暗的那層：淡淡的灰紫＋模糊
      '.vn-name,.ios-alert-wrap,.vn-choices{background:rgba(60,56,72,.35) !important;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}',
      P + '{' + panel + '}',
      '.vn-name form,.title-panel{position:relative;padding:28px 22px 24px !important}',
      '.vn-log-line,.vn-save-list button{border-radius:16px !important;border-width:1.5px !important;box-shadow:0 0 10px 2px rgba(255,255,255,.45) !important}',
      // 星星：右上角薄荷綠大顆、左下角白色小顆
      '.vn-name form::after,.title-panel::after,.ios-alert::after{content:"\\2605";position:absolute;right:-9px;top:-14px;font-size:24px;line-height:1;color:var(--gl-star);text-shadow:0 0 8px rgba(255,255,255,.8);pointer-events:none}',
      '.vn-name form::before,.title-panel::before,.ios-alert::before{content:"\\2605";position:absolute;left:-7px;bottom:-10px;font-size:16px;line-height:1;color:#fff;text-shadow:0 0 8px rgba(255,255,255,.9);pointer-events:none}',
      '.ios-alert{position:relative;overflow:visible !important}.ob-notice-card form{overflow:visible !important}',
      // 字
      '.vn-name b,.title-panel > b,.ios-alert b,.vn-log-head b,.vn-save-head b,.ob-sum strong{color:var(--gl-ink) !important;letter-spacing:1px}',
      '.vn-name p,.title-panel p,.ios-alert p,.ob-notice,.ob-sum small,.vn-save-note{color:var(--gl-ink) !important;opacity:.85}',
      '.vn-log-line b,.vn-log-choice{color:color-mix(in srgb,var(--gl-line) 45%,var(--gl-ink)) !important}',
      // 輸入框
      '.vn-name input,.vn-name select,.vn-bday select{background:rgba(255,255,255,.75) !important;border:1.5px solid var(--gl-line) !important;border-radius:99px !important;color:var(--gl-ink) !important;box-shadow:0 0 8px rgba(255,255,255,.6) !important}',
      '.ob-photo img,.ob-sum img{border-color:var(--gl-line) !important;box-shadow:0 0 12px 3px rgba(255,255,255,.6) !important}',
      '.ob-photo span{background:rgba(255,255,255,.6) !important;border-color:var(--gl-line) !important;color:var(--gl-ink) !important}',
      '.vn-name .ob-remove{color:var(--gl-ink) !important}',
      // 紀錄、存檔整頁：白色格子底
      '.vn-log,.vn-save{background-color:rgba(255,255,255,.9) !important;background-image:' + grid.replace(/\.28/g, '.7') + ' !important;background-size:14px 14px !important;color:var(--gl-ink) !important}',
      '.vn-log-head,.vn-save-head{border-bottom:1.5px solid var(--gl-line) !important}',
      '.vn-log-head button,.vn-save-head button{color:var(--gl-ink) !important}',
      // 結局畫面
      '.end-card{background:radial-gradient(circle at 50% 40%,rgba(255,255,255,.95),rgba(255,255,255,.85)) !important;color:var(--gl-ink) !important}',
      '.end-eps span{color:var(--gl-ink) !important}.end-share{border-color:var(--gl-line) !important;color:var(--gl-ink) !important;background:rgba(255,255,255,.6) !important}',
      // iOS 提示框的按鈕列
      '.ios-alert-btns{border-top:1.5px solid var(--gl-line) !important}.ios-alert-btns button{color:var(--gl-ink) !important}.ios-alert-btns button+button{border-left:1.5px solid var(--gl-line) !important}'];
    var B = '.vn-name button:not(.ob-remove),.title-panel button' + (ch.image ? ',.hub-card-ok,.hub-ask-btns button' : '');   // 有選項按鈕圖：主畫面的 OK、確定／取消也用同一張
    if (ch.image) {
      var cw = num(ch.w) ? +ch.w : 500, chh = num(ch.h) ? +ch.h : 270, sl = num(ch.slice) ? +ch.slice : 30, bh = 58;
      var side = Math.round(bh * (cw * sl / 100) / chh);
      r.push(B + '{height:' + bh + 'px;padding:0 !important;display:flex;align-items:center;justify-content:center;white-space:nowrap;background:none !important;box-shadow:none !important;border-radius:0 !important;border-style:solid !important;border-color:transparent !important;border-width:0 ' + side + 'px !important;' +
        'border-image:url(' + q(url(ch.image)) + ') 0 ' + sl + '% fill / 0 ' + side + 'px stretch !important;color:var(--pk-name,var(--gl-ink)) !important;font-weight:500 !important;width:100%}');
      r.push('.vn-name .ob-btns{gap:0 !important}.vn-name .ob-btns button{min-width:0}');
      r.push('.title-list button{height:auto;min-height:64px;flex-direction:column;align-items:center;text-align:center}');
    } else {
      r.push(B + '{background:rgba(255,255,255,.65) !important;border:1.5px solid var(--gl-line) !important;border-radius:99px !important;box-shadow:0 0 10px 2px rgba(255,255,255,.55) !important;color:var(--gl-ink) !important;font-weight:500 !important}');
      r.push('.vn-name button[type=submit]{background:var(--gl-line) !important}');
    }
    r.push('.vn-name button:disabled{opacity:.5}');
    // type：所有方塊的字統一成同一套（標題／標題下小字／內文／項目名稱／內文下小字／按鈕／小按鈕）
    //   true = 用預設大小；或 { title, sub, body, item, note, btn, small } 各是 px
    if (gl.type) {
      var ty = gl.type === true ? {} : gl.type, z = function (k, d) { return (num(ty[k]) ? +ty[k] : d) + 'px'; };
      var I = ' !important';
      r.push(':root{--ty-title:' + z('title', 18) + ';--ty-sub:' + z('sub', 12) + ';--ty-body:' + z('body', 14) + ';--ty-item:' + z('item', 14.5) + ';--ty-note:' + z('note', 12) + ';--ty-btn:' + z('btn', 15) + ';--ty-small:' + z('small', 13) + '}');
      // 1 標題
      r.push('.hub-pop h3,.vn-name form > b,.title-panel > b,.ios-alert b,.hub-det-card h2,.mg-help b{font-size:var(--ty-title)' + I + ';font-weight:600' + I + ';letter-spacing:3px' + I + ';line-height:1.4' + I + '}');
      // 2 標題下方說明小字
      r.push('.hub-h,.vn-name form > p,.title-panel > p,.hub-det-card h2 small,.hub-tk small,.hub-sec{font-size:var(--ty-sub)' + I + ';font-weight:400' + I + ';line-height:1.5' + I + '}');
      r.push('.hub-h,.vn-name form > p,.title-panel > p,.hub-det-card h2 small{opacity:.75' + I + ';letter-spacing:1px' + I + '}');
      // 3 內文
      r.push('.hub-card-lines p,.hub-none,.hub-ask-t,.ios-alert p,.hub-map-sheet p,.hub-intro,.mg-help span,.mg-wal{font-size:var(--ty-body)' + I + ';line-height:1.85' + I + ';font-weight:400' + I + ';letter-spacing:0' + I + '}');
      r.push('.hub-card-lines p,.hub-none,.hub-ask-t,.hub-map-sheet p,.hub-intro{opacity:.85' + I + '}');
      // 方塊裡的說明句（施工中、兌換完成、確認的問句…）：置中、不要框，和「你什麼都沒聽到。」一樣；任務、兌換商店的列表不變
      r.push('.hub-card-lines{background:none' + I + ';border:0' + I + ';box-shadow:none' + I + ';padding:0 6px' + I + ';margin-top:16px' + I + ';text-align:center' + I + '}');
      // 4 項目名稱（列表裡每一列的名字）
      r.push('.hub-row b,.hub-tk b,.hub-pc-t b,.hub-ch b,.hub-map-sheet b,.mg-prow b,.hub-row > span:first-child{font-size:var(--ty-item)' + I + ';letter-spacing:1px' + I + ';line-height:1.5' + I + '}');
      r.push('.hub-row b,.hub-tk b,.hub-pc-t b,.hub-ch b,.hub-map-sheet b,.mg-prow b{font-weight:600' + I + '}');
      // 5 內文下方小字
      r.push('.hub-row small,.hub-row em,.hub-bar,.hub-tk:not(.hub-card-lines) p,.hub-map-mini,.hub-ch small,.mg-cost,.hub-say,.hub-cg-t b{font-size:var(--ty-note)' + I + ';line-height:1.5' + I + ';letter-spacing:0' + I + '}');
      r.push('.hub-row small,.hub-row em,.hub-tk:not(.hub-card-lines) p,.hub-map-mini,.hub-ch small{opacity:.7' + I + ';font-weight:400' + I + '}');
      // 6 按鈕
      r.push('.hub-card-ok,.hub-ask-btns button,.vn-name button:not(.ob-remove),.title-panel button,.hub-map-go,.hub-mem-btn,.mg-sub{font-size:var(--ty-btn)' + I + ';font-weight:500' + I + ';letter-spacing:2px' + I + '}');
      r.push('.mg-sub{font-weight:400' + I + ';opacity:.7' + I + '}');
      // 7 小按鈕（列表右邊、標籤）
      r.push('.hub-row button,.hub-seg button,.mg-chip,.hub-pback,.hub-det-back,.hub-two button,.hub-tags span{font-size:var(--ty-small)' + I + ';font-weight:400' + I + ';letter-spacing:1px' + I + '}');
      r.push('.mg-chip small{font-size:11px' + I + ';letter-spacing:0' + I + '}');
    }
    // frame：方塊、對話框改用設計圖（九宮格：四個角連星星保持原比例，只延伸中間）
    //   { image, w, h, slice: [上, 右, 下, 左], shape: [上, 右, 下, 左], scale }：slice = 四個角要固定的大小、shape = 圖邊到方塊本體的距離（都是圖上的 px）；scale = 圖是畫面的幾倍
    var fm = gl.frame;
    if (fm && fm.image && fm.slice && fm.shape) {
      var sc = num(fm.scale) ? +fm.scale : 2;
      var fcss = function (k) {
        var d = k / sc, px = function (a) { return a.map(function (x) { return (Math.round(x * d * 10) / 10) + 'px'; }).join(' '); };
        return 'background:none !important;box-shadow:none !important;border:0 solid transparent !important;border-image-source:url(' + q(url(fm.image)) + ') !important;border-image-slice:' + fm.slice.join(' ') + ' fill !important;' +
          'border-image-width:' + px(fm.slice) + ' !important;border-image-outset:' + px(fm.shape) + ' !important;border-image-repeat:round !important';
      };
      var big = '.hub-pop,.hub-me,.vn-card-box,.vn-name form,.title-panel,.ios-alert', small = '.hub-talk,.hub-ch';
      r.push(big + '{' + fcss(1) + '}');
      r.push(small + '{' + fcss(num(fm.small) ? +fm.small : 0.55) + '}');
      r.push(big.split(',').map(function (x) { return x + '::before,' + x + '::after'; }).join(',') + '{content:none !important}');
    }
    // unify: true = 小按鈕、提示膠囊、方塊裡面的小卡統一成同一種：白色半透明＋細格線＋薄荷綠細框＋白光（跟方塊設計圖同一套）
    //   劇情的「紀錄」「存檔」也從整頁改成一個大方塊（有 frame 時用方塊設計圖）
    if (gl.unify) {
      var I2 = ' !important', ugrid = 'linear-gradient(rgba(130,100,120,.11) 1px,transparent 1px),linear-gradient(90deg,rgba(130,100,120,.11) 1px,transparent 1px)';
      var ubase = 'background-color:rgba(255,255,255,.74)' + I2 + ';background-image:' + ugrid + I2 + ';border:1.2px solid var(--gl-line)' + I2 + ';box-shadow:0 0 10px 2px rgba(255,255,255,.6)' + I2 + ';color:var(--gl-ink)' + I2;
      // 膠囊：小按鈕、提示
      var CHIP = '.hub-lb,.hub-say,.vn-tools button,.hub-map-go,.hub-map-toast,.hub-row button,.hub-two button,.hub-pback,.hub-det-back,.mg-btn,.mg-pill,.mg-tip,.mg-pause,.mg-chip,.mg-toast';
      r.push(CHIP + '{' + ubase + ';background-size:6px 6px' + I2 + ';border-radius:99px' + I2 + ';backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}');
      r.push('.hub-map-go{height:46px;font-weight:500' + I2 + '}');
      r.push('.mg-help,.mg-say{border-radius:18px' + I2 + '}');
      r.push('.vn-tools button.on,.hub-two button + button,.mg-btn.on,.hub-seg button.on{background-color:rgba(143,230,204,.6)' + I2 + '}');
      r.push('.vn-tools::before,.vn-tools::after{content:none' + I2 + '}');
      r.push('.hub-seg{background-color:rgba(255,255,255,.74);border:1.2px solid var(--gl-line)' + I2 + ';box-shadow:0 0 8px rgba(255,255,255,.6)}');
      // 切換鈕（例：繁體／简体）：外框一個膠囊，裡面的按鈕不再各自有框，選中的那個填薄荷綠
      r.push('.hub-seg{padding:3px' + I2 + ';gap:2px' + I2 + ';align-items:center}');
      r.push('.hub-seg button{border:none' + I2 + ';box-shadow:none' + I2 + ';background:transparent' + I2 + ';backdrop-filter:none' + I2 + ';-webkit-backdrop-filter:none' + I2 + ';border-radius:99px' + I2 + ';padding:5px 14px' + I2 + ';margin:0' + I2 + ';line-height:1.3' + I2 + '}');
      r.push('.hub-seg button.on{background:rgba(143,230,204,.6)' + I2 + '}');
      // 方塊裡的小卡
      var CARD = '.hub-list,.hub-tk:not(.hub-card-lines),.hub-map-sheet,.hub-det-card,.mg-wal > span,.vn-log-line,.vn-save-list button,.title-list button';
      r.push(CARD + '{' + ubase + ';background-size:8px 8px' + I2 + ';border-radius:16px' + I2 + '}');
      // 標題頁的讀檔清單：存檔是兩行（名字＋時間）的小卡，不用按鈕圖
      r.push('.title-list button{border-image:none' + I2 + ';border-width:1.2px' + I2 + ';border-style:solid' + I2 + ';height:auto' + I2 + ';min-height:0' + I2 + ';padding:10px 14px' + I2 + ';display:flex' + I2 + ';flex-direction:column;align-items:center;gap:3px;line-height:1.35' + I2 + '}.title-list button small{font-size:12px' + I2 + ';letter-spacing:1px' + I2 + ';opacity:.75}');
      r.push('.hub-pc{border:1.2px solid var(--gl-line)' + I2 + ';box-shadow:0 0 10px 2px rgba(255,255,255,.6)' + I2 + ';border-radius:16px' + I2 + '}');
      r.push('.vn-log-line{padding:10px 14px' + I2 + ';margin-bottom:10px' + I2 + '}.vn-save-list button{margin-bottom:8px' + I2 + '}');
      // 字色：標題、按鈕 = 梅紫（跟按鈕圖同色）；內文 = 深灰紫；小標 = 薄荷深綠（.hub-sec、.hub-tk small 原本就是）
      var PLUM = 'var(--pk-name,#7a3d66)';
      r.push('.hub-pop h3,.vn-card-box h3,.mg-help b,.vn-log-head b,.vn-save-head b,.hub-det-card h2,.vn-name form > b,.title-panel > b,.ios-alert b{color:' + PLUM + I2 + '}');
      r.push('.vn-tools button,.hub-map-go,.hub-row button,.hub-two button,.hub-pback,.hub-det-back,.mg-btn,.mg-pause,.mg-sub,.vn-log-head button,.vn-save-head button{color:' + PLUM + I2 + '}');
      // 並排的兩個按鈕一樣大：暫停的「離開」、離開確認的「再想想」也用按鈕圖（跟「繼續」「離開」同一種）
      if (ch.image) {
        var cw2 = num(ch.w) ? +ch.w : 500, chh2 = num(ch.h) ? +ch.h : 270, sl2 = num(ch.slice) ? +ch.slice : 30, side2 = Math.round(58 * (cw2 * sl2 / 100) / chh2);
        r.push('.hub-pop .mg-sub{height:58px' + I2 + ';width:100%' + I2 + ';margin:0' + I2 + ';padding:0' + I2 + ';opacity:1' + I2 + ';display:flex' + I2 + ';align-items:center;justify-content:center;white-space:nowrap;background:none' + I2 + ';box-shadow:none' + I2 + ';border-radius:0' + I2 + ';border-style:solid' + I2 + ';border-color:transparent' + I2 + ';border-width:0 ' + side2 + 'px' + I2 + ';border-image:url(' + q(url(ch.image)) + ') 0 ' + sl2 + '% fill / 0 ' + side2 + 'px stretch' + I2 + ';font-size:var(--ty-btn,15px)' + I2 + ';font-weight:500' + I2 + ';letter-spacing:2px' + I2 + '}');
      }
      // 紀錄、存檔：整頁 → 一個大方塊（後面的劇情畫面變暗模糊）
      r.push('.vn-log,.vn-save{inset:calc(92px + env(safe-area-inset-top,0px)) 16px calc(28px + env(safe-area-inset-bottom,0px))' + I2 + ';padding:14px 12px 10px' + I2 + ';border-radius:24px' + I2 + ';background:rgba(255,255,255,.72)' + I2 + ';border:1.5px solid var(--gl-line)' + I2 + ';box-shadow:0 0 0 100vmax rgba(60,56,72,.35),0 0 18px 4px rgba(255,255,255,.6)' + I2 + ';color:var(--gl-ink)' + I2 + ';overflow:visible' + I2 + ';backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}');
      r.push('.vn-log-head,.vn-save-head{border-bottom:0' + I2 + ';padding:4px 8px 10px' + I2 + '}.vn-log-list,.vn-save-list{padding:4px 4px 10px' + I2 + '}');
      if (fm && fm.image && fm.slice && fm.shape) {
        var sc2 = num(fm.scale) ? +fm.scale : 2, px2 = function (a) { return a.map(function (x) { return (Math.round(x / sc2 * 10) / 10) + 'px'; }).join(' '); };
        r.push('.vn-log,.vn-save{background:none' + I2 + ';border:0 solid transparent' + I2 + ';box-shadow:0 0 0 100vmax rgba(60,56,72,.35)' + I2 + ';border-image-source:url(' + q(url(fm.image)) + ')' + I2 + ';border-image-slice:' + fm.slice.join(' ') + ' fill' + I2 + ';border-image-width:' + px2(fm.slice) + I2 + ';border-image-outset:' + px2(fm.shape) + I2 + ';border-image-repeat:round' + I2 + '}');
      }
    }
    // round：右上的圓形按鈕改用設計圖 { image, size, circle }：size = 圖的寬、circle = 圖上圓的直徑（px）
    var rd = gl.round;
    if (rd && rd.image) {
      var ins = -Math.round(((num(rd.size) ? +rd.size : 230) / (num(rd.circle) ? +rd.circle : 125) - 1) / 2 * 1000) / 10;
      r.push('.hub-rb{background:none !important;box-shadow:none !important;border:0 !important;isolation:isolate}');
      r.push('.hub-rb::before{content:"";position:absolute;inset:' + ins + '%;z-index:-1;pointer-events:none;background:url(' + q(url(rd.image)) + ') center / 100% 100% no-repeat}');
    }
    return r.join('\n');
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
    // iPhone 原生的藍色（連結、按鈕、選中、簡訊泡泡、IG／X 的藍）→ 跟著像素風的顏色（名字標題色）
    ':root.pk-px{--pk-blue:var(--px-deep);--pk-blue-soft:var(--px-soft);--pk-blue-ring:color-mix(in srgb,var(--px-deep) 25%,transparent)}',
    '.pk-px [stroke="#007aff" i]{stroke:var(--px-deep)}.pk-px [fill="#007aff" i]{fill:var(--px-deep)}.pk-px [fill^="rgba(0,122,255"]{fill:color-mix(in srgb,var(--px-deep) 14%,transparent)}',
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
    // 像素風的對話框是固定高度：頭像整個放在框的上面，不蓋到字
    '.pk-px .vn-face{bottom:calc(100% + 6px);right:8px;width:46%}',
    // 選項、所有粉紅名字牌風格的按鈕
    '.pk-px .vn-choices{background:rgba(59,42,74,.4)}',
    '.pk-px .vn-choices button,.pk-px .vn-name button,.pk-px .sch-col button,.pk-px .sch-cast button,.pk-px .sch-actions button,.pk-px .pl-actions button,.pk-px .title-scr button,.pk-px .title-box .title-v,.pk-px .ios-alert-btns button{background:var(--px-btn) !important;color:var(--px-ink) !important;border:3px solid var(--px-line) !important;box-shadow:var(--px-sm) !important;font-weight:400 !important;text-shadow:none !important}',
    '.pk-px .vn-choices button{padding:14px 16px;font-size:17px}',
    '.pk-px .vn-choices button:active,.pk-px .title-scr button:active,.pk-px .vn-name button:active{transform:translate(3px,3px) !important;box-shadow:inset -3px -3px 0 var(--px-shade) !important;filter:none}',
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
    '.pk-px .kk-input textarea,.pk-px .kk-field{border:2px solid var(--px-line) !important;background:#fff !important}',
    // IG、X：貼文之間、按鈕
    '.pk-px .ig-feed-post{border-bottom:3px solid var(--px-line)}',
    '.pk-px .x-tw{border-bottom:2px solid var(--px-line)}',
    '.pk-px .x-fab{border:3px solid var(--px-line);box-shadow:3px 3px 0 var(--px-line)}',
    '.pk-px .ig-btns button,.pk-px .ig-btns a,.pk-px .ig-edit-row input{border:2px solid var(--px-line) !important;box-shadow:2px 2px 0 var(--px-line)}',
    // 設定、相簿、備忘錄：一塊一塊的面板
    '.pk-px .st-group,.pk-px .pt-card,.pk-px .nt-group{border:3px solid var(--px-line);box-shadow:3px 3px 0 var(--px-line)}',
    '.pk-px .st-ico,.pk-px .pt-cell img,.pk-px .pt-acover{border:2px solid var(--px-line)}',
    // iOS 藍色字 → 主題深色
    '.pk-px .photos-app{--pt-blue:var(--px-deep)}',
    '.pk-px .st-nav a,.pk-px .ios-alert-btns button,.pk-px .nt-alert-btns button,.pk-px .ps-grp button,.pk-px .ps-cancel,.pk-px .st-sheet-grp button,.pk-px .pk-link,.pk-px .st-stat button,.pk-px .st-wp-btn,.pk-px .st-wp-reset{color:var(--px-deep) !important}',
    '.pk-px .ig-sr-plus{background:var(--px-pink) !important;border-color:var(--px-paper) !important}',
    // 相簿：格子描邊、相簿封面像拍立得
    '.pk-px .pt-cell{outline:1px solid var(--px-line);outline-offset:-1px}',
    '.pk-px .pt-acard{border:0 !important;box-shadow:none !important}',
    '.pk-px .pt-acover{border:3px solid var(--px-line) !important;background:var(--px-soft) !important}',
    '.pk-px .pt-acard b{font-weight:400 !important;margin-top:7px !important}.pk-px .pt-acard small{font-size:13px !important;color:#8a7a99 !important}',
    // 點開的照片：拍立得（下面留白）；點一下全黑的模式不加框
    '.pk-px .pt-viewer:not(.bare){background-color:var(--px-page) !important;background-image:linear-gradient(rgba(59,42,74,.07) 2px,transparent 2px),linear-gradient(90deg,rgba(59,42,74,.07) 2px,transparent 2px) !important;background-size:16px 16px !important}',
    '.pk-px .pt-viewer:not(.bare) .pt-slide img,.pk-px .pt-viewer:not(.bare) .pt-slide video{max-width:calc(100% - 44px) !important;max-height:calc(100% - 30px) !important;box-sizing:border-box;background:#fff;padding:10px 10px 46px;border:3px solid var(--px-line);box-shadow:5px 5px 0 var(--px-line)}',
    '.pk-px .pt-vtop{background:var(--px-paper);border-bottom:3px solid var(--px-line)}.pk-px .pt-vbar{background:var(--px-paper);border-top:3px solid var(--px-line)}',
    '.pk-px .pt-sec-t,.pk-px .pt-libhead b{color:var(--px-ink)}',
    // KakaoTalk：日期標籤
    '.pk-px .kk-date span{background:var(--px-line);color:var(--px-paper);padding:3px 10px}',
    // IG：限動、精選方框
    '.pk-px .ig-hl-img{border:2px solid var(--px-line) !important;box-shadow:2px 2px 0 var(--px-line)}',
    '.pk-px .ig-stories-row{border-bottom:2px dashed rgba(59,42,74,.2)}',
    // 設定：分組小標題
    '.pk-px .st-sec{color:var(--px-deep)}',
    // 備忘錄：內頁像橫線筆記紙
    '.pk-px .notes-app .app-scroll:has(.nt-text){background:color-mix(in srgb,#ffe066 22%,var(--px-paper))}',
    '.pk-px .nt-text{font-size:16px !important;line-height:26px !important;background-image:repeating-linear-gradient(transparent 0,transparent 24px,rgba(59,42,74,.16) 24px,rgba(59,42,74,.16) 26px) !important;background-attachment:local}',
    // 電話：方鍵、通話鍵
    '.pk-px .ph-key{background:var(--px-paper) !important;border:3px solid var(--px-line);box-shadow:var(--px-sm)}',
    '.pk-px .ph-key:active{transform:translate(3px,3px);box-shadow:inset -3px -3px 0 var(--px-shade)}',
    '.pk-px .ph-kp-call,.pk-px .ph-end,.pk-px .kc-green,.pk-px .kc-red{border:3px solid var(--px-line) !important;box-shadow:3px 3px 0 var(--px-line)}',
    '.pk-px .ph-seg,.pk-px .pt-seg{border:2px solid var(--px-line)}',
    // 通話紀錄的「全部／未接來電」：和下面的標題列隔開，按鈕做成像素風
    '.pk-px .ph-seg{margin-bottom:12px;padding:3px;background:var(--px-paper);border-radius:0}.pk-px .ph-seg a{border-radius:0;padding:6px 0;color:var(--px-ink)}.pk-px .ph-seg a.on{background:var(--px-pink);color:#fff;box-shadow:inset 2px 2px 0 var(--px-deep);font-weight:400}',
    // 聯絡人頁：訊息／撥打按鈕、電話號碼、備註的框
    '.pk-px .ph-ct-btns button,.pk-px .ph-ct-btns a,.pk-px .ph-ct-box{background:var(--px-paper) !important;border:3px solid var(--px-line);box-shadow:var(--px-sm)}',
    '.pk-px .ph-ct-btns button:active,.pk-px .ph-ct-btns a:active{transform:translate(3px,3px);box-shadow:inset -3px -3px 0 var(--px-shade)}',
    '.pk-px .ph-ct-btns svg{image-rendering:pixelated;shape-rendering:crispEdges}.pk-px .ph-ct-box small{color:var(--px-ink)}.pk-px .ph-ct-box.note div{color:var(--px-ink)}',
    // 鎖定畫面、通知
    '.pk-px .lc-time{text-shadow:4px 4px 0 var(--px-line) !important;font-weight:400}',
    '.pk-px .lc-note,.pk-px .kk-banner{border:3px solid var(--px-line) !important;box-shadow:3px 3px 0 var(--px-line) !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important}',
    // 簡訊、音樂、道具、論壇、瀏覽器
    '.pk-px .sms-b{border:2px solid var(--px-line);box-shadow:2px 2px 0 var(--px-line)}',
    '.pk-px .mu-cv,.pk-px .fm-thumb,.pk-px .fm-img,.pk-px .it-pic{border:2px solid var(--px-line)}',
    '.pk-px .it-card,.pk-px .fm-card,.pk-px .br-card,.pk-px .fm-post{border:3px solid var(--px-line) !important;box-shadow:3px 3px 0 var(--px-line) !important}',
    // ---- 視窗風：各 App 上方標題列變成深色「視窗標題列」，裡面的鍵變成凸起小方塊 ----
    '.pk-px .kk-head,.pk-px .kk-chat-head,.pk-px .x-top,.pk-px .x-bar,.pk-px .st-h1,.pk-px .st-nav,.pk-px .nt-h1,.pk-px .nt-nav,.pk-px .pt-libhead,.pk-px .fm-head{background:var(--px-deep) !important;color:#fff !important;border-bottom:3px solid var(--px-line) !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important}',
    '.pk-px .x-top::before,.pk-px .x-bar::before,.pk-px .nt-nav::before{background:var(--px-paper) !important}',
    '.pk-px .kk-head h1,.pk-px .pt-libhead h1,.pk-px .fm-head h1{font-size:18px !important;font-weight:400 !important;color:#fff !important;letter-spacing:0}',
    '.pk-px .st-h1,.pk-px .nt-h1{font-size:18px !important;font-weight:400 !important;padding:9px 14px !important;margin:0 0 12px !important}',
    '.pk-px .kk-head{padding:9px 14px !important;margin-bottom:4px}.pk-px .pt-libhead{padding:9px 14px !important;margin-bottom:12px}',
    '.pk-px .fm-head p,.pk-px .pt-libhead small{color:rgba(255,255,255,.85) !important}',
    '.pk-px .kk-chat-head b,.pk-px .x-bar b,.pk-px .x-bar small{color:#fff !important;font-weight:400}',
    '.pk-px .kk-chat-head .kk-count,.pk-px .kk-chat-head .kk-me-tag{color:rgba(255,255,255,.75) !important}',
    '.pk-px .x-logo,.pk-px .x-logo svg{color:#fff !important}.pk-px .x-me img{border:2px solid #fff !important}',
    '.pk-px .kk-chat-head a,.pk-px .kk-chat-head .kk-callbtn,.pk-px .x-bar > a,.pk-px .st-nav a,.pk-px .nt-nav a,.pk-px .nt-nav button{background:var(--px-paper) !important;color:var(--px-ink) !important;border:2px solid var(--px-line) !important;box-shadow:inset -2px -2px 0 var(--px-shade) !important;height:30px !important;min-width:30px;padding:0 9px 0 6px;display:inline-flex !important;align-items:center;justify-content:center;justify-self:start;gap:2px;font-size:14px !important}',
    '.pk-px .kk-chat-head .kk-callbtn svg,.pk-px .kk-chat-head a svg,.pk-px .x-bar > a svg,.pk-px .st-nav a svg,.pk-px .nt-nav svg{width:18px !important;height:18px !important}',
    '.pk-px .kk-head-btns{display:flex;gap:4px;justify-content:flex-end}',
    // KakaoTalk：泡泡上方「名字 [時間]:」、連續訊息之間空一點
    '.pk-px .kk-ntime{display:inline}',
    '.pk-px .kk-name + .kk-row .kk-meta{display:none}',
    '.pk-px span.kk-av{border:0 !important;visibility:hidden}',
    '.pk-px .kk-msg.me .kk-bubble{background:var(--px-soft) !important;color:var(--px-ink) !important}',
    '.pk-px .kk-name{color:var(--px-deep) !important;font-size:13px !important}',
    '.pk-px .kk-msg{margin-top:11px}.pk-px .kk-msg.first{margin-top:18px}',
    '.pk-px .kk-input{border-top:3px solid var(--px-line) !important;background:var(--px-paper) !important}',
    '.pk-px .kk-field{box-shadow:inset 3px 3px 0 var(--px-shade)}',
    '.pk-px .kk-send{background:var(--px-pink) !important;color:#fff !important;border:3px solid var(--px-line);box-shadow:inset -3px -3px 0 var(--px-deep),3px 3px 0 var(--px-line);width:42px !important}',
    '.pk-px .kk-send:disabled{background:var(--px-paper) !important;color:var(--px-shade) !important;box-shadow:inset -3px -3px 0 var(--px-shade) !important}',
    // X：白色面板、虛線分隔；個人頁分頁變凸起按鈕、追蹤數放凹槽框
    '.pk-px .x-app .app-scroll{background:var(--px-paper)}',
    '.pk-px .x-tw{border-bottom:2px dashed rgba(59,42,74,.25) !important}',
    '.pk-px .x-ptabs{gap:6px;padding:8px 6px;border-bottom:3px solid var(--px-line) !important}',
    '.pk-px .x-ptabs button{background:var(--px-paper);color:var(--px-ink) !important;border:3px solid var(--px-line) !important;box-shadow:inset -3px -3px 0 var(--px-shade),2px 2px 0 var(--px-line);padding:6px 0 !important;font-weight:400 !important;font-size:14px !important}',
    '.pk-px .x-ptabs .on{background:var(--px-pink);color:#fff !important;box-shadow:inset 3px 3px 0 var(--px-deep) !important;transform:translate(2px,2px)}',
    '.pk-px .x-prof-cnt a,.pk-px .x-prof-cnt span{background:#fff;border:2px solid var(--px-line);box-shadow:inset 3px 3px 0 var(--px-shade);padding:2px 8px;color:var(--px-ink) !important}',
    '.pk-px .x-fab{background:var(--px-pink) !important;color:#fff !important;box-shadow:inset -3px -3px 0 var(--px-deep),3px 3px 0 var(--px-line) !important}',
    // 設定：人物資訊像「檔案資料」名片：左邊照片，右邊名字和資料一格一格
    '.pk-px #settings-scroll:has(> .pf-head){display:grid;grid-template-columns:118px minmax(0,1fr);column-gap:10px;padding-left:10px !important;padding-right:10px !important;align-content:start}',
    '.pk-px #settings-scroll:has(> .pf-head) > *{grid-column:1 / -1}',
    '.pk-px #settings-scroll:has(> .pf-head) > .st-nav{margin:0 -10px 12px}',
    '.pk-px .pf-head{display:contents !important}',
    '.pk-px .pf-head img{grid-column:1 !important;grid-row:2 / span 2;width:118px !important;height:150px !important;border:3px solid var(--px-line);box-shadow:3px 3px 0 var(--px-line) !important;align-self:start}',
    '.pk-px .pf-head h1{grid-column:2 !important;grid-row:2;align-self:start;margin:0 0 6px !important;font-size:17px !important;font-weight:400 !important;background:#fff;border:2px solid var(--px-line);box-shadow:inset 3px 3px 0 var(--px-shade);padding:6px 9px}',
    '.pk-px .pf-info{grid-column:2 !important;grid-row:3;align-self:start;border:0 !important;box-shadow:none !important;background:none !important;padding:0 !important;margin:0 0 16px !important}',
    '.pk-px .pf-line{flex-direction:column;gap:2px !important;background:#fff;border:2px solid var(--px-line);box-shadow:inset 3px 3px 0 var(--px-shade);margin:0 0 6px;padding:5px 9px !important;font-size:14px !important}',
    '.pk-px .pf-line::before{display:none !important}.pk-px .pf-line span{color:var(--px-deep) !important;width:auto !important;font-size:12px}',
    // 設定的子頁：「＜ 返回」和頁面標題放在同一條標題列（不要兩條）
    '.pk-px .st-nav{height:44px !important;box-sizing:content-box}',
    '.pk-px .st-nav + .st-h1-s{position:relative;z-index:3;height:44px;margin:-47px 0 12px !important;padding:0 14px 0 118px !important;display:flex;align-items:center;justify-content:flex-start;text-align:left;background:none !important;border:0 !important;pointer-events:none;white-space:nowrap;overflow:hidden}',
    '.pk-px .pf-tile{border:3px solid var(--px-line) !important;box-shadow:3px 3px 0 var(--px-line);background:var(--px-paper) !important}',
    '.pk-px .st-wp-btn,.pk-px .st-wp-reset,.pk-px .st-endcards button{background:var(--px-paper) !important;border:2px solid var(--px-line) !important;box-shadow:inset -2px -2px 0 var(--px-shade),2px 2px 0 var(--px-line) !important}',
    '.pk-px .pf-tile img{border:2px solid var(--px-line)}.pk-px .pf-tile b{font-weight:400 !important}.pk-px .pf-tile small{color:var(--px-deep) !important}',
    '.pk-px .kk-field input{border:0 !important;box-shadow:none !important;background:none !important}',
    // 共用元件（簡訊、音樂、道具、地圖、瀏覽器、購物…）：大標題、上方列、分頁列、謎題卡
    '.pk-px .pk-big{background:var(--px-deep) !important;color:#fff !important;font-size:18px !important;font-weight:400 !important;border-bottom:3px solid var(--px-line);margin-bottom:10px;padding-bottom:10px !important}',
    '.pk-px .pk-big small{color:rgba(255,255,255,.85) !important}',
    '.pk-px .pk-head{background:var(--px-deep) !important;border-bottom:3px solid var(--px-line) !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important}',
    '.pk-px .pk-head-t{color:#fff !important;font-weight:400 !important}',
    '.pk-px .pk-back,.pk-px .pk-head-r button{background:var(--px-paper) !important;color:var(--px-ink) !important;border:2px solid var(--px-line) !important;box-shadow:inset -2px -2px 0 var(--px-shade) !important;min-height:30px !important;margin:0 !important;padding:0 10px 0 7px !important;font-size:14px !important}',
    '.pk-px .pk-tabs,.pk-px .pt-tabs{background:var(--px-paper) !important;border-top:3px solid var(--px-line) !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important}',
    '.pk-px .pk-tabs a{color:#8a7a99 !important}.pk-px .pk-tabs a.on,.pk-px .pt-tabs .on{color:var(--px-deep) !important}',
    '.pk-px .pk-av{border:2px solid var(--px-line)}',
    '.pk-px .pk-pz-card{border:4px solid var(--px-line);box-shadow:var(--px-box) !important;background:var(--px-paper) !important}',
    '.pk-px .pk-pz-x{background:var(--px-paper) !important;border:2px solid var(--px-line) !important;color:var(--px-ink) !important}',
    '.pk-px .x-av{border:0 !important;align-self:flex-start}.pk-px .x-av img{border:2px solid var(--px-line)}',
    '.pk-px .x-banner-back{background:var(--px-paper) !important;color:var(--px-ink) !important;border:2px solid var(--px-line);box-shadow:inset -2px -2px 0 var(--px-shade)}',
    '.pk-px .pt-ua-plus{margin-left:8px}',
    '.pk-px .x-follow{background:var(--px-pink) !important;color:#fff !important;border:3px solid var(--px-line) !important;box-shadow:inset -3px -3px 0 var(--px-deep),2px 2px 0 var(--px-line) !important}',
    '.pk-px .x-follow.on{background:var(--px-paper) !important;color:var(--px-ink) !important;box-shadow:inset -3px -3px 0 var(--px-shade),2px 2px 0 var(--px-line) !important}',
    // ---- Instagram（參考 Instagram.exe）----
    '.pk-px .ig-top,.pk-px .ig-home-top{background:var(--px-deep) !important;color:#fff !important;border-bottom:3px solid var(--px-line) !important;height:46px !important}',
    '.pk-px .ig-top .ig-user,.pk-px .ig-home-top .ig-logo{color:#fff !important;font-family:var(--px-font) !important;font-size:17px !important;font-weight:400 !important}',
    '.pk-px .ig-top .ig-ico,.pk-px .ig-home-top .ig-ico{background:var(--px-paper) !important;color:var(--px-ink) !important;border:2px solid var(--px-line) !important;box-shadow:inset -2px -2px 0 var(--px-shade) !important;width:32px !important;height:32px !important}',
    '.pk-px .ig-top .ig-ico svg,.pk-px .ig-home-top .ig-ico svg{width:20px !important;height:20px !important}',
    '.pk-px .ig-top .ig-user svg{width:14px !important;height:14px !important}',
    // 個人頁：名字在頭貼上方、數字在頭貼右邊、按鈕在數字下面（頭貼右邊）
    '.pk-px #ig-scroll:has(> .ig-profile){display:grid;grid-template-columns:118px minmax(0,1fr);align-content:start}',
    '.pk-px #ig-scroll:has(> .ig-profile) > *{grid-column:1 / -1}',
    '.pk-px #ig-scroll > .ig-top{grid-row:1}',
    '.pk-px #ig-scroll > .ig-profile,.pk-px .ig-profile > .ig-right{display:contents}',
    '.pk-px .ig-profile .ig-name{grid-column:1 / -1;grid-row:2;padding:12px 14px 6px;margin:0 !important;font-size:16px !important;font-weight:400 !important}',
    '.pk-px .ig-profile .ig-avatar{grid-column:1;grid-row:3 / span 2;justify-self:center;align-self:start;margin-top:6px}',
    '.pk-px .ig-profile .ig-stats{grid-column:2;grid-row:3;display:grid !important;grid-template-columns:repeat(3,1fr);padding:4px 12px 0 4px;align-self:start}',
    '.pk-px .ig-stats > *{text-align:center !important;font-size:13px !important}.pk-px .ig-stats b{font-weight:400 !important;font-size:18px !important}',
    '.pk-px .ig-stats > a{text-decoration:underline;text-underline-offset:3px}',
    '.pk-px #ig-scroll > .ig-btns{grid-column:2;grid-row:4;align-self:end;margin:8px 12px 0 4px !important;padding:0 !important;display:flex;gap:6px}',
    '.pk-px .ig-btns > *{flex:1;font-size:13px !important;font-weight:400 !important;background:var(--px-paper) !important;color:var(--px-ink) !important;border:3px solid var(--px-line) !important;box-shadow:inset -3px -3px 0 var(--px-shade),2px 2px 0 var(--px-line) !important;height:34px !important}',
    '.pk-px .ig-btns .ig-follow{background:var(--px-pink) !important;color:#fff !important;box-shadow:inset -3px -3px 0 var(--px-deep),2px 2px 0 var(--px-line) !important}',
    '.pk-px .ig-bio{padding:14px 14px 0 !important;font-size:14px;line-height:1.55}',
    '.pk-px .ig-music{background:#fff;border:2px solid var(--px-line);box-shadow:inset 3px 3px 0 var(--px-shade);padding:4px 8px;margin:10px 14px 0 !important}',
    '.pk-px .ig-music b{font-weight:400 !important}',
    '.pk-px .ig-tabs{margin:12px 10px 0 !important}',
    '.pk-px .ig-tabs button{background:var(--px-paper);border:3px solid var(--px-line) !important;box-shadow:inset -3px -3px 0 var(--px-shade);height:34px !important;color:var(--px-ink) !important}',
    '.pk-px .ig-tabs button.active{background:var(--px-pink);color:#fff !important;box-shadow:inset 3px 3px 0 var(--px-deep)}',
    '.pk-px .ig-tabs svg{width:18px !important;height:18px !important}',
    '.pk-px [data-pane] > .ig-grid{margin:6px 10px 12px;padding:4px;gap:4px;background:#fff;border:2px solid var(--px-line);box-shadow:inset 3px 3px 0 var(--px-shade)}',
    '.pk-px .ig-grid a{border:2px solid var(--px-line)}',
    // 頭貼：方形；24 小時內有動態 → 外面方框（還沒看：深粉＋粉兩圈；摯友：綠兩圈；看過：灰一圈）
    '.pk-px .ig-avatar,.pk-px .ig-fav{padding:0 !important;background:none !important}',
    '.pk-px .ig-profile .ig-avatar{width:92px !important;height:92px !important}',
    '.pk-px .ig-avatar{border:0 !important;display:block}.pk-px .ig-avatar img{display:block;box-sizing:border-box;border:2px solid var(--px-line) !important}.pk-px .ig-fav img{border:2px solid var(--px-line) !important}',
    '.pk-px .has-story{box-shadow:0 0 0 2px var(--px-paper),0 0 0 4px var(--px-deep) !important}',
    '.pk-px .has-story.cf{box-shadow:0 0 0 2px var(--px-paper),0 0 0 4px #2fa84a !important}',
    '.pk-px .has-story.seen{box-shadow:0 0 0 2px var(--px-paper),0 0 0 4px #c4bacd !important}',
    '.pk-px .ig-sr .ig-avatar{width:64px !important;height:64px !important;margin:6px}',
    '.pk-px .ig-sr .ig-avatar:not(.has-story){box-shadow:none !important}',
    '.pk-px .ig-sr{width:76px !important}.pk-px .ig-sr small{font-size:11px !important}',
    '.pk-px .ig-sr-plus{width:22px !important;height:22px !important;right:-4px !important;bottom:-4px !important;font-size:16px !important;line-height:16px !important;border:2px solid var(--px-line) !important}',
    // 下面那排：整條有底，按鈕是凸起方塊，圖示不擠
    '.pk-px .ig-tabbar{background:var(--px-paper) !important;border-top:3px solid var(--px-line) !important;gap:10px;padding:10px 12px 30px !important;height:auto !important}',
    '.pk-px .ig-tabbar > a,.pk-px .ig-tabbar > button{flex:1;width:auto !important;height:40px !important;background:var(--px-paper) !important;border:3px solid var(--px-line) !important;box-shadow:inset -3px -3px 0 var(--px-shade),2px 2px 0 var(--px-line) !important;color:var(--px-ink) !important}',
    '.pk-px .ig-tabbar > a.on{background:var(--px-pink) !important;color:#fff !important;box-shadow:inset 3px 3px 0 var(--px-deep) !important}',
    '.pk-px .ig-tabbar svg{width:22px !important;height:22px !important}',
    '.pk-px .ig-tabbar img{width:24px !important;height:24px !important;border:2px solid var(--px-line);box-shadow:none !important}',
    // 備忘錄：每一則是一張小卡
    '.pk-px .nt-group{border:0 !important;box-shadow:none !important;background:none !important;margin:0 10px !important}',
    '.pk-px .nt-row{margin:0 0 9px !important;padding:8px 10px !important;background:#fff;border:2px solid var(--px-line) !important;box-shadow:2px 2px 0 var(--px-line)}',
    '.pk-px .nt-row b{font-weight:400 !important}',
    '.pk-px .nt-bottom .nt-ico{border:2px solid var(--px-line);background:var(--px-paper);box-shadow:inset -2px -2px 0 var(--px-shade);color:var(--px-deep) !important;padding:2px}',
    // 相簿：相簿卡一排兩張往下排
    '.pk-px .pt-acards{grid-template-rows:none !important;grid-auto-flow:row !important;grid-template-columns:1fr 1fr;grid-auto-columns:auto !important;overflow:visible !important;gap:16px 14px !important}',
    '.pk-px .pt-sec-t{font-size:16px !important;font-weight:400 !important;border-top:3px solid var(--px-line) !important;color:var(--px-deep)}',
    '.pk-px .pt-libhead + .pt-sec-t{border-top:0 !important}',
    '.pk-px .pt-ua-plus{border:2px solid var(--px-line);background:var(--px-paper);box-shadow:inset -2px -2px 0 var(--px-shade);color:var(--px-ink) !important}',
    // 論壇：置頂文章粉色框
    '.pk-px .fm-card:has(.fm-tag.pin){border-color:var(--px-deep) !important;box-shadow:3px 3px 0 var(--px-deep) !important}',
    '.pk-px .fm-tag{background:var(--px-line) !important;color:#fff !important}.pk-px .fm-tag.pin{background:var(--px-deep) !important}',
    '.pk-px .fm-nav,.pk-px .vn-log-head,.pk-px .vn-save-head{background:var(--px-deep) !important;color:#fff !important;border-bottom:3px solid var(--px-line) !important}',
    '.pk-px .fm-nav span,.pk-px .vn-log-head b,.pk-px .vn-save-head b{color:#fff !important;font-weight:400 !important}',
    '.pk-px .fm-nav a,.pk-px .vn-log-head button,.pk-px .vn-save-head button{background:var(--px-paper) !important;color:var(--px-ink) !important;border:2px solid var(--px-line) !important;box-shadow:inset -2px -2px 0 var(--px-shade) !important;border-radius:0 !important;min-height:30px;padding:0 8px !important;display:inline-flex !important;align-items:center;font-size:14px !important}',
    '.pk-px .fm-nav svg{width:18px !important;height:18px !important}',
    '.pk-px .fm-cmts{background:var(--px-paper) !important}.pk-px .fm-box{background:var(--px-paper) !important;border-top:3px solid var(--px-line) !important}.pk-px .fm-box button{border-radius:0 !important;background:#fff !important;border:2px solid var(--px-line) !important;box-shadow:inset 3px 3px 0 var(--px-shade) !important;color:var(--px-ink) !important}',
    '.pk-px #app-forum{background:var(--px-page) !important}',
    '.pk-px .phone:has(> .end-card) .statusbar{color:var(--px-ink) !important;filter:none !important}.pk-px .phone:has(> .end-card) .home-indicator{background:var(--px-ink) !important}',
    '.pk-px .end-eps i,.pk-px .end-tap{color:var(--px-ink) !important;opacity:.75 !important}.pk-px .end-eps span{color:var(--px-deep) !important}',
    '.pk-px .end-share{background:var(--px-btn,var(--px-paper)) !important;color:var(--px-ink) !important;border:3px solid var(--px-line) !important;border-radius:0 !important;box-shadow:var(--px-sm) !important}',
    // 謎題、提示
    '.pk-px .toast{border:3px solid var(--px-line);box-shadow:3px 3px 0 var(--px-line)}'
  ].join('\n');

  /* 像素風的 App 圖示（16×16 格）：遊戲內建的 images/icon_xxx.png 換成這些；作者自己上傳的圖示不換 */
  var PX_ICONS = {
    'icon_photos': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#fff3c4"/><rect x="0" y="1" width="16" height="1" fill="#fff3c4"/><rect x="0" y="2" width="16" height="1" fill="#fff3c4"/><rect x="0" y="3" width="2" height="1" fill="#fff3c4"/><rect x="2" y="3" width="12" height="1" fill="#3b2a4a"/><rect x="14" y="3" width="2" height="1" fill="#fff3c4"/><rect x="0" y="4" width="2" height="1" fill="#fff3c4"/><rect x="2" y="4" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="4" width="10" height="1" fill="#a8dcff"/><rect x="13" y="4" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="4" width="2" height="1" fill="#fff3c4"/><rect x="0" y="5" width="2" height="1" fill="#fff3c4"/><rect x="2" y="5" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="5" width="7" height="1" fill="#a8dcff"/><rect x="10" y="5" width="2" height="1" fill="#ffcc33"/><rect x="12" y="5" width="1" height="1" fill="#a8dcff"/><rect x="13" y="5" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="5" width="2" height="1" fill="#fff3c4"/><rect x="0" y="6" width="2" height="1" fill="#fff3c4"/><rect x="2" y="6" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="6" width="7" height="1" fill="#a8dcff"/><rect x="10" y="6" width="2" height="1" fill="#ffcc33"/><rect x="12" y="6" width="1" height="1" fill="#a8dcff"/><rect x="13" y="6" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="6" width="2" height="1" fill="#fff3c4"/><rect x="0" y="7" width="2" height="1" fill="#fff3c4"/><rect x="2" y="7" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="7" width="3" height="1" fill="#a8dcff"/><rect x="6" y="7" width="1" height="1" fill="#5cbf6a"/><rect x="7" y="7" width="6" height="1" fill="#a8dcff"/><rect x="13" y="7" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="7" width="2" height="1" fill="#fff3c4"/><rect x="0" y="8" width="2" height="1" fill="#fff3c4"/><rect x="2" y="8" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="8" width="2" height="1" fill="#a8dcff"/><rect x="5" y="8" width="3" height="1" fill="#5cbf6a"/><rect x="8" y="8" width="2" height="1" fill="#a8dcff"/><rect x="10" y="8" width="1" height="1" fill="#5cbf6a"/><rect x="11" y="8" width="2" height="1" fill="#a8dcff"/><rect x="13" y="8" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="8" width="2" height="1" fill="#fff3c4"/><rect x="0" y="9" width="2" height="1" fill="#fff3c4"/><rect x="2" y="9" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="9" width="1" height="1" fill="#a8dcff"/><rect x="4" y="9" width="9" height="1" fill="#5cbf6a"/><rect x="13" y="9" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="9" width="2" height="1" fill="#fff3c4"/><rect x="0" y="10" width="2" height="1" fill="#fff3c4"/><rect x="2" y="10" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="10" width="10" height="1" fill="#5cbf6a"/><rect x="13" y="10" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="10" width="2" height="1" fill="#fff3c4"/><rect x="0" y="11" width="2" height="1" fill="#fff3c4"/><rect x="2" y="11" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="11" width="10" height="1" fill="#5cbf6a"/><rect x="13" y="11" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="11" width="2" height="1" fill="#fff3c4"/><rect x="0" y="12" width="2" height="1" fill="#fff3c4"/><rect x="2" y="12" width="12" height="1" fill="#3b2a4a"/><rect x="14" y="12" width="2" height="1" fill="#fff3c4"/><rect x="0" y="13" width="16" height="1" fill="#fff3c4"/><rect x="0" y="14" width="16" height="1" fill="#fff3c4"/><rect x="0" y="15" width="16" height="1" fill="#fff3c4"/></svg>',
    'icon_notes': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#ffd84a"/><rect x="0" y="1" width="16" height="1" fill="#ffd84a"/><rect x="0" y="2" width="16" height="1" fill="#ffd84a"/><rect x="0" y="3" width="16" height="1" fill="#ffd84a"/><rect x="0" y="4" width="16" height="1" fill="#e0b400"/><rect x="0" y="5" width="16" height="1" fill="#ffffff"/><rect x="0" y="6" width="16" height="1" fill="#ffffff"/><rect x="0" y="7" width="2" height="1" fill="#ffffff"/><rect x="2" y="7" width="8" height="1" fill="#3b2a4a"/><rect x="10" y="7" width="4" height="1" fill="#c9c2cf"/><rect x="14" y="7" width="2" height="1" fill="#ffffff"/><rect x="0" y="8" width="16" height="1" fill="#ffffff"/><rect x="0" y="9" width="16" height="1" fill="#ffffff"/><rect x="0" y="10" width="2" height="1" fill="#ffffff"/><rect x="2" y="10" width="10" height="1" fill="#3b2a4a"/><rect x="12" y="10" width="2" height="1" fill="#c9c2cf"/><rect x="14" y="10" width="2" height="1" fill="#ffffff"/><rect x="0" y="11" width="16" height="1" fill="#ffffff"/><rect x="0" y="12" width="16" height="1" fill="#ffffff"/><rect x="0" y="13" width="2" height="1" fill="#ffffff"/><rect x="2" y="13" width="6" height="1" fill="#3b2a4a"/><rect x="8" y="13" width="6" height="1" fill="#c9c2cf"/><rect x="14" y="13" width="2" height="1" fill="#ffffff"/><rect x="0" y="14" width="16" height="1" fill="#ffffff"/><rect x="0" y="15" width="16" height="1" fill="#ffffff"/></svg>',
    'icon_kakao': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#ffe23d"/><rect x="0" y="1" width="16" height="1" fill="#ffe23d"/><rect x="0" y="2" width="16" height="1" fill="#ffe23d"/><rect x="0" y="3" width="4" height="1" fill="#ffe23d"/><rect x="4" y="3" width="8" height="1" fill="#3c1e1e"/><rect x="12" y="3" width="4" height="1" fill="#ffe23d"/><rect x="0" y="4" width="3" height="1" fill="#ffe23d"/><rect x="3" y="4" width="10" height="1" fill="#3c1e1e"/><rect x="13" y="4" width="3" height="1" fill="#ffe23d"/><rect x="0" y="5" width="2" height="1" fill="#ffe23d"/><rect x="2" y="5" width="12" height="1" fill="#3c1e1e"/><rect x="14" y="5" width="2" height="1" fill="#ffe23d"/><rect x="0" y="6" width="2" height="1" fill="#ffe23d"/><rect x="2" y="6" width="2" height="1" fill="#3c1e1e"/><rect x="4" y="6" width="2" height="1" fill="#ffe23d"/><rect x="6" y="6" width="1" height="1" fill="#3c1e1e"/><rect x="7" y="6" width="2" height="1" fill="#ffe23d"/><rect x="9" y="6" width="1" height="1" fill="#3c1e1e"/><rect x="10" y="6" width="2" height="1" fill="#ffe23d"/><rect x="12" y="6" width="2" height="1" fill="#3c1e1e"/><rect x="14" y="6" width="2" height="1" fill="#ffe23d"/><rect x="0" y="7" width="2" height="1" fill="#ffe23d"/><rect x="2" y="7" width="2" height="1" fill="#3c1e1e"/><rect x="4" y="7" width="2" height="1" fill="#ffe23d"/><rect x="6" y="7" width="1" height="1" fill="#3c1e1e"/><rect x="7" y="7" width="2" height="1" fill="#ffe23d"/><rect x="9" y="7" width="1" height="1" fill="#3c1e1e"/><rect x="10" y="7" width="2" height="1" fill="#ffe23d"/><rect x="12" y="7" width="2" height="1" fill="#3c1e1e"/><rect x="14" y="7" width="2" height="1" fill="#ffe23d"/><rect x="0" y="8" width="2" height="1" fill="#ffe23d"/><rect x="2" y="8" width="12" height="1" fill="#3c1e1e"/><rect x="14" y="8" width="2" height="1" fill="#ffe23d"/><rect x="0" y="9" width="3" height="1" fill="#ffe23d"/><rect x="3" y="9" width="10" height="1" fill="#3c1e1e"/><rect x="13" y="9" width="3" height="1" fill="#ffe23d"/><rect x="0" y="10" width="4" height="1" fill="#ffe23d"/><rect x="4" y="10" width="8" height="1" fill="#3c1e1e"/><rect x="12" y="10" width="4" height="1" fill="#ffe23d"/><rect x="0" y="11" width="4" height="1" fill="#ffe23d"/><rect x="4" y="11" width="2" height="1" fill="#3c1e1e"/><rect x="6" y="11" width="10" height="1" fill="#ffe23d"/><rect x="0" y="12" width="3" height="1" fill="#ffe23d"/><rect x="3" y="12" width="2" height="1" fill="#3c1e1e"/><rect x="5" y="12" width="11" height="1" fill="#ffe23d"/><rect x="0" y="13" width="16" height="1" fill="#ffe23d"/><rect x="0" y="14" width="16" height="1" fill="#ffe23d"/><rect x="0" y="15" width="16" height="1" fill="#ffe23d"/></svg>',
    'icon_insta': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="9" height="1" fill="#8a4fd8"/><rect x="9" y="0" width="7" height="1" fill="#e8508f"/><rect x="0" y="1" width="8" height="1" fill="#8a4fd8"/><rect x="8" y="1" width="8" height="1" fill="#e8508f"/><rect x="0" y="2" width="3" height="1" fill="#8a4fd8"/><rect x="3" y="2" width="10" height="1" fill="#ffffff"/><rect x="13" y="2" width="3" height="1" fill="#e8508f"/><rect x="0" y="3" width="2" height="1" fill="#8a4fd8"/><rect x="2" y="3" width="1" height="1" fill="#ffffff"/><rect x="3" y="3" width="3" height="1" fill="#8a4fd8"/><rect x="6" y="3" width="7" height="1" fill="#e8508f"/><rect x="13" y="3" width="1" height="1" fill="#ffffff"/><rect x="14" y="3" width="2" height="1" fill="#e8508f"/><rect x="0" y="4" width="2" height="1" fill="#8a4fd8"/><rect x="2" y="4" width="1" height="1" fill="#ffffff"/><rect x="3" y="4" width="2" height="1" fill="#8a4fd8"/><rect x="5" y="4" width="6" height="1" fill="#e8508f"/><rect x="11" y="4" width="1" height="1" fill="#ffffff"/><rect x="12" y="4" width="1" height="1" fill="#e8508f"/><rect x="13" y="4" width="1" height="1" fill="#ffffff"/><rect x="14" y="4" width="1" height="1" fill="#e8508f"/><rect x="15" y="4" width="1" height="1" fill="#ffa63d"/><rect x="0" y="5" width="2" height="1" fill="#8a4fd8"/><rect x="2" y="5" width="1" height="1" fill="#ffffff"/><rect x="3" y="5" width="1" height="1" fill="#8a4fd8"/><rect x="4" y="5" width="2" height="1" fill="#e8508f"/><rect x="6" y="5" width="3" height="1" fill="#ffffff"/><rect x="9" y="5" width="4" height="1" fill="#e8508f"/><rect x="13" y="5" width="1" height="1" fill="#ffffff"/><rect x="14" y="5" width="2" height="1" fill="#ffa63d"/><rect x="0" y="6" width="2" height="1" fill="#8a4fd8"/><rect x="2" y="6" width="1" height="1" fill="#ffffff"/><rect x="3" y="6" width="2" height="1" fill="#e8508f"/><rect x="5" y="6" width="1" height="1" fill="#ffffff"/><rect x="6" y="6" width="3" height="1" fill="#e8508f"/><rect x="9" y="6" width="1" height="1" fill="#ffffff"/><rect x="10" y="6" width="3" height="1" fill="#e8508f"/><rect x="13" y="6" width="1" height="1" fill="#ffffff"/><rect x="14" y="6" width="2" height="1" fill="#ffa63d"/><rect x="0" y="7" width="2" height="1" fill="#8a4fd8"/><rect x="2" y="7" width="1" height="1" fill="#ffffff"/><rect x="3" y="7" width="2" height="1" fill="#e8508f"/><rect x="5" y="7" width="1" height="1" fill="#ffffff"/><rect x="6" y="7" width="3" height="1" fill="#e8508f"/><rect x="9" y="7" width="1" height="1" fill="#ffffff"/><rect x="10" y="7" width="2" height="1" fill="#e8508f"/><rect x="12" y="7" width="1" height="1" fill="#ffa63d"/><rect x="13" y="7" width="1" height="1" fill="#ffffff"/><rect x="14" y="7" width="2" height="1" fill="#ffa63d"/><rect x="0" y="8" width="1" height="1" fill="#8a4fd8"/><rect x="1" y="8" width="1" height="1" fill="#e8508f"/><rect x="2" y="8" width="1" height="1" fill="#ffffff"/><rect x="3" y="8" width="2" height="1" fill="#e8508f"/><rect x="5" y="8" width="1" height="1" fill="#ffffff"/><rect x="6" y="8" width="3" height="1" fill="#e8508f"/><rect x="9" y="8" width="1" height="1" fill="#ffffff"/><rect x="10" y="8" width="1" height="1" fill="#e8508f"/><rect x="11" y="8" width="2" height="1" fill="#ffa63d"/><rect x="13" y="8" width="1" height="1" fill="#ffffff"/><rect x="14" y="8" width="2" height="1" fill="#ffa63d"/><rect x="0" y="9" width="2" height="1" fill="#e8508f"/><rect x="2" y="9" width="1" height="1" fill="#ffffff"/><rect x="3" y="9" width="3" height="1" fill="#e8508f"/><rect x="6" y="9" width="3" height="1" fill="#ffffff"/><rect x="9" y="9" width="1" height="1" fill="#e8508f"/><rect x="10" y="9" width="3" height="1" fill="#ffa63d"/><rect x="13" y="9" width="1" height="1" fill="#ffffff"/><rect x="14" y="9" width="2" height="1" fill="#ffa63d"/><rect x="0" y="10" width="2" height="1" fill="#e8508f"/><rect x="2" y="10" width="1" height="1" fill="#ffffff"/><rect x="3" y="10" width="6" height="1" fill="#e8508f"/><rect x="9" y="10" width="4" height="1" fill="#ffa63d"/><rect x="13" y="10" width="1" height="1" fill="#ffffff"/><rect x="14" y="10" width="2" height="1" fill="#ffa63d"/><rect x="0" y="11" width="2" height="1" fill="#e8508f"/><rect x="2" y="11" width="1" height="1" fill="#ffffff"/><rect x="3" y="11" width="5" height="1" fill="#e8508f"/><rect x="8" y="11" width="5" height="1" fill="#ffa63d"/><rect x="13" y="11" width="1" height="1" fill="#ffffff"/><rect x="14" y="11" width="2" height="1" fill="#ffa63d"/><rect x="0" y="12" width="2" height="1" fill="#e8508f"/><rect x="2" y="12" width="1" height="1" fill="#ffffff"/><rect x="3" y="12" width="4" height="1" fill="#e8508f"/><rect x="7" y="12" width="6" height="1" fill="#ffa63d"/><rect x="13" y="12" width="1" height="1" fill="#ffffff"/><rect x="14" y="12" width="2" height="1" fill="#ffa63d"/><rect x="0" y="13" width="3" height="1" fill="#e8508f"/><rect x="3" y="13" width="10" height="1" fill="#ffffff"/><rect x="13" y="13" width="3" height="1" fill="#ffa63d"/><rect x="0" y="14" width="5" height="1" fill="#e8508f"/><rect x="5" y="14" width="11" height="1" fill="#ffa63d"/><rect x="0" y="15" width="4" height="1" fill="#e8508f"/><rect x="4" y="15" width="12" height="1" fill="#ffa63d"/></svg>',
    'icon_x': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#111111"/><rect x="0" y="1" width="16" height="1" fill="#111111"/><rect x="0" y="2" width="16" height="1" fill="#111111"/><rect x="0" y="3" width="3" height="1" fill="#111111"/><rect x="3" y="3" width="2" height="1" fill="#ffffff"/><rect x="5" y="3" width="7" height="1" fill="#111111"/><rect x="12" y="3" width="1" height="1" fill="#ffffff"/><rect x="13" y="3" width="3" height="1" fill="#111111"/><rect x="0" y="4" width="4" height="1" fill="#111111"/><rect x="4" y="4" width="2" height="1" fill="#ffffff"/><rect x="6" y="4" width="5" height="1" fill="#111111"/><rect x="11" y="4" width="1" height="1" fill="#ffffff"/><rect x="12" y="4" width="4" height="1" fill="#111111"/><rect x="0" y="5" width="5" height="1" fill="#111111"/><rect x="5" y="5" width="2" height="1" fill="#ffffff"/><rect x="7" y="5" width="3" height="1" fill="#111111"/><rect x="10" y="5" width="1" height="1" fill="#ffffff"/><rect x="11" y="5" width="5" height="1" fill="#111111"/><rect x="0" y="6" width="6" height="1" fill="#111111"/><rect x="6" y="6" width="2" height="1" fill="#ffffff"/><rect x="8" y="6" width="1" height="1" fill="#111111"/><rect x="9" y="6" width="1" height="1" fill="#ffffff"/><rect x="10" y="6" width="6" height="1" fill="#111111"/><rect x="0" y="7" width="7" height="1" fill="#111111"/><rect x="7" y="7" width="2" height="1" fill="#ffffff"/><rect x="9" y="7" width="7" height="1" fill="#111111"/><rect x="0" y="8" width="7" height="1" fill="#111111"/><rect x="7" y="8" width="3" height="1" fill="#ffffff"/><rect x="10" y="8" width="6" height="1" fill="#111111"/><rect x="0" y="9" width="6" height="1" fill="#111111"/><rect x="6" y="9" width="1" height="1" fill="#ffffff"/><rect x="7" y="9" width="2" height="1" fill="#111111"/><rect x="9" y="9" width="2" height="1" fill="#ffffff"/><rect x="11" y="9" width="5" height="1" fill="#111111"/><rect x="0" y="10" width="5" height="1" fill="#111111"/><rect x="5" y="10" width="1" height="1" fill="#ffffff"/><rect x="6" y="10" width="4" height="1" fill="#111111"/><rect x="10" y="10" width="2" height="1" fill="#ffffff"/><rect x="12" y="10" width="4" height="1" fill="#111111"/><rect x="0" y="11" width="4" height="1" fill="#111111"/><rect x="4" y="11" width="1" height="1" fill="#ffffff"/><rect x="5" y="11" width="6" height="1" fill="#111111"/><rect x="11" y="11" width="2" height="1" fill="#ffffff"/><rect x="13" y="11" width="3" height="1" fill="#111111"/><rect x="0" y="12" width="3" height="1" fill="#111111"/><rect x="3" y="12" width="1" height="1" fill="#ffffff"/><rect x="4" y="12" width="8" height="1" fill="#111111"/><rect x="12" y="12" width="2" height="1" fill="#ffffff"/><rect x="14" y="12" width="2" height="1" fill="#111111"/><rect x="0" y="13" width="16" height="1" fill="#111111"/><rect x="0" y="14" width="16" height="1" fill="#111111"/><rect x="0" y="15" width="16" height="1" fill="#111111"/></svg>',
    'icon_settings': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#b9b9c3"/><rect x="0" y="1" width="7" height="1" fill="#b9b9c3"/><rect x="7" y="1" width="2" height="1" fill="#6b6b78"/><rect x="9" y="1" width="7" height="1" fill="#b9b9c3"/><rect x="0" y="2" width="7" height="1" fill="#b9b9c3"/><rect x="7" y="2" width="2" height="1" fill="#6b6b78"/><rect x="9" y="2" width="7" height="1" fill="#b9b9c3"/><rect x="0" y="3" width="3" height="1" fill="#b9b9c3"/><rect x="3" y="3" width="1" height="1" fill="#6b6b78"/><rect x="4" y="3" width="2" height="1" fill="#b9b9c3"/><rect x="6" y="3" width="4" height="1" fill="#6b6b78"/><rect x="10" y="3" width="2" height="1" fill="#b9b9c3"/><rect x="12" y="3" width="1" height="1" fill="#6b6b78"/><rect x="13" y="3" width="3" height="1" fill="#b9b9c3"/><rect x="0" y="4" width="4" height="1" fill="#b9b9c3"/><rect x="4" y="4" width="8" height="1" fill="#6b6b78"/><rect x="12" y="4" width="4" height="1" fill="#b9b9c3"/><rect x="0" y="5" width="4" height="1" fill="#b9b9c3"/><rect x="4" y="5" width="8" height="1" fill="#6b6b78"/><rect x="12" y="5" width="4" height="1" fill="#b9b9c3"/><rect x="0" y="6" width="3" height="1" fill="#b9b9c3"/><rect x="3" y="6" width="3" height="1" fill="#6b6b78"/><rect x="6" y="6" width="4" height="1" fill="#b9b9c3"/><rect x="10" y="6" width="3" height="1" fill="#6b6b78"/><rect x="13" y="6" width="3" height="1" fill="#b9b9c3"/><rect x="0" y="7" width="1" height="1" fill="#b9b9c3"/><rect x="1" y="7" width="5" height="1" fill="#6b6b78"/><rect x="6" y="7" width="4" height="1" fill="#b9b9c3"/><rect x="10" y="7" width="5" height="1" fill="#6b6b78"/><rect x="15" y="7" width="1" height="1" fill="#b9b9c3"/><rect x="0" y="8" width="1" height="1" fill="#b9b9c3"/><rect x="1" y="8" width="5" height="1" fill="#6b6b78"/><rect x="6" y="8" width="4" height="1" fill="#b9b9c3"/><rect x="10" y="8" width="5" height="1" fill="#6b6b78"/><rect x="15" y="8" width="1" height="1" fill="#b9b9c3"/><rect x="0" y="9" width="3" height="1" fill="#b9b9c3"/><rect x="3" y="9" width="3" height="1" fill="#6b6b78"/><rect x="6" y="9" width="4" height="1" fill="#b9b9c3"/><rect x="10" y="9" width="3" height="1" fill="#6b6b78"/><rect x="13" y="9" width="3" height="1" fill="#b9b9c3"/><rect x="0" y="10" width="4" height="1" fill="#b9b9c3"/><rect x="4" y="10" width="8" height="1" fill="#6b6b78"/><rect x="12" y="10" width="4" height="1" fill="#b9b9c3"/><rect x="0" y="11" width="4" height="1" fill="#b9b9c3"/><rect x="4" y="11" width="8" height="1" fill="#6b6b78"/><rect x="12" y="11" width="4" height="1" fill="#b9b9c3"/><rect x="0" y="12" width="3" height="1" fill="#b9b9c3"/><rect x="3" y="12" width="1" height="1" fill="#6b6b78"/><rect x="4" y="12" width="2" height="1" fill="#b9b9c3"/><rect x="6" y="12" width="4" height="1" fill="#6b6b78"/><rect x="10" y="12" width="2" height="1" fill="#b9b9c3"/><rect x="12" y="12" width="1" height="1" fill="#6b6b78"/><rect x="13" y="12" width="3" height="1" fill="#b9b9c3"/><rect x="0" y="13" width="7" height="1" fill="#b9b9c3"/><rect x="7" y="13" width="2" height="1" fill="#6b6b78"/><rect x="9" y="13" width="7" height="1" fill="#b9b9c3"/><rect x="0" y="14" width="7" height="1" fill="#b9b9c3"/><rect x="7" y="14" width="2" height="1" fill="#6b6b78"/><rect x="9" y="14" width="7" height="1" fill="#b9b9c3"/><rect x="0" y="15" width="16" height="1" fill="#b9b9c3"/></svg>',
    'icon_forum': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#7b6cf0"/><rect x="0" y="1" width="16" height="1" fill="#7b6cf0"/><rect x="0" y="2" width="16" height="1" fill="#7b6cf0"/><rect x="0" y="3" width="3" height="1" fill="#7b6cf0"/><rect x="3" y="3" width="10" height="1" fill="#ffcf4a"/><rect x="13" y="3" width="3" height="1" fill="#7b6cf0"/><rect x="0" y="4" width="3" height="1" fill="#7b6cf0"/><rect x="3" y="4" width="10" height="1" fill="#ffcf4a"/><rect x="13" y="4" width="3" height="1" fill="#7b6cf0"/><rect x="0" y="5" width="3" height="1" fill="#7b6cf0"/><rect x="3" y="5" width="10" height="1" fill="#ffcf4a"/><rect x="13" y="5" width="3" height="1" fill="#7b6cf0"/><rect x="0" y="6" width="3" height="1" fill="#7b6cf0"/><rect x="3" y="6" width="10" height="1" fill="#ffffff"/><rect x="13" y="6" width="3" height="1" fill="#7b6cf0"/><rect x="0" y="7" width="3" height="1" fill="#7b6cf0"/><rect x="3" y="7" width="10" height="1" fill="#ffffff"/><rect x="13" y="7" width="3" height="1" fill="#7b6cf0"/><rect x="0" y="8" width="3" height="1" fill="#7b6cf0"/><rect x="3" y="8" width="2" height="1" fill="#ffffff"/><rect x="5" y="8" width="6" height="1" fill="#3b2a4a"/><rect x="11" y="8" width="2" height="1" fill="#ffffff"/><rect x="13" y="8" width="3" height="1" fill="#7b6cf0"/><rect x="0" y="9" width="3" height="1" fill="#7b6cf0"/><rect x="3" y="9" width="10" height="1" fill="#ffffff"/><rect x="13" y="9" width="3" height="1" fill="#7b6cf0"/><rect x="0" y="10" width="3" height="1" fill="#7b6cf0"/><rect x="3" y="10" width="2" height="1" fill="#ffffff"/><rect x="5" y="10" width="4" height="1" fill="#3b2a4a"/><rect x="9" y="10" width="4" height="1" fill="#ffffff"/><rect x="13" y="10" width="3" height="1" fill="#7b6cf0"/><rect x="0" y="11" width="3" height="1" fill="#7b6cf0"/><rect x="3" y="11" width="10" height="1" fill="#ffffff"/><rect x="13" y="11" width="3" height="1" fill="#7b6cf0"/><rect x="0" y="12" width="3" height="1" fill="#7b6cf0"/><rect x="3" y="12" width="10" height="1" fill="#ffffff"/><rect x="13" y="12" width="3" height="1" fill="#7b6cf0"/><rect x="0" y="13" width="16" height="1" fill="#7b6cf0"/><rect x="0" y="14" width="16" height="1" fill="#7b6cf0"/><rect x="0" y="15" width="16" height="1" fill="#7b6cf0"/></svg>',
    'icon_phone': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#4cd964"/><rect x="0" y="1" width="16" height="1" fill="#4cd964"/><rect x="0" y="2" width="3" height="1" fill="#4cd964"/><rect x="3" y="2" width="2" height="1" fill="#ffffff"/><rect x="5" y="2" width="11" height="1" fill="#4cd964"/><rect x="0" y="3" width="3" height="1" fill="#4cd964"/><rect x="3" y="3" width="3" height="1" fill="#ffffff"/><rect x="6" y="3" width="10" height="1" fill="#4cd964"/><rect x="0" y="4" width="3" height="1" fill="#4cd964"/><rect x="3" y="4" width="3" height="1" fill="#ffffff"/><rect x="6" y="4" width="10" height="1" fill="#4cd964"/><rect x="0" y="5" width="4" height="1" fill="#4cd964"/><rect x="4" y="5" width="2" height="1" fill="#ffffff"/><rect x="6" y="5" width="10" height="1" fill="#4cd964"/><rect x="0" y="6" width="4" height="1" fill="#4cd964"/><rect x="4" y="6" width="3" height="1" fill="#ffffff"/><rect x="7" y="6" width="9" height="1" fill="#4cd964"/><rect x="0" y="7" width="5" height="1" fill="#4cd964"/><rect x="5" y="7" width="3" height="1" fill="#ffffff"/><rect x="8" y="7" width="8" height="1" fill="#4cd964"/><rect x="0" y="8" width="6" height="1" fill="#4cd964"/><rect x="6" y="8" width="4" height="1" fill="#ffffff"/><rect x="10" y="8" width="6" height="1" fill="#4cd964"/><rect x="0" y="9" width="7" height="1" fill="#4cd964"/><rect x="7" y="9" width="6" height="1" fill="#ffffff"/><rect x="13" y="9" width="3" height="1" fill="#4cd964"/><rect x="0" y="10" width="9" height="1" fill="#4cd964"/><rect x="9" y="10" width="4" height="1" fill="#ffffff"/><rect x="13" y="10" width="3" height="1" fill="#4cd964"/><rect x="0" y="11" width="11" height="1" fill="#4cd964"/><rect x="11" y="11" width="2" height="1" fill="#ffffff"/><rect x="13" y="11" width="3" height="1" fill="#4cd964"/><rect x="0" y="12" width="16" height="1" fill="#4cd964"/><rect x="0" y="13" width="16" height="1" fill="#4cd964"/><rect x="0" y="14" width="16" height="1" fill="#4cd964"/><rect x="0" y="15" width="16" height="1" fill="#4cd964"/></svg>',
    'icon_sms': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#34c759"/><rect x="0" y="1" width="16" height="1" fill="#34c759"/><rect x="0" y="2" width="16" height="1" fill="#34c759"/><rect x="0" y="3" width="4" height="1" fill="#34c759"/><rect x="4" y="3" width="8" height="1" fill="#ffffff"/><rect x="12" y="3" width="4" height="1" fill="#34c759"/><rect x="0" y="4" width="3" height="1" fill="#34c759"/><rect x="3" y="4" width="10" height="1" fill="#ffffff"/><rect x="13" y="4" width="3" height="1" fill="#34c759"/><rect x="0" y="5" width="2" height="1" fill="#34c759"/><rect x="2" y="5" width="12" height="1" fill="#ffffff"/><rect x="14" y="5" width="2" height="1" fill="#34c759"/><rect x="0" y="6" width="2" height="1" fill="#34c759"/><rect x="2" y="6" width="12" height="1" fill="#ffffff"/><rect x="14" y="6" width="2" height="1" fill="#34c759"/><rect x="0" y="7" width="2" height="1" fill="#34c759"/><rect x="2" y="7" width="12" height="1" fill="#ffffff"/><rect x="14" y="7" width="2" height="1" fill="#34c759"/><rect x="0" y="8" width="3" height="1" fill="#34c759"/><rect x="3" y="8" width="10" height="1" fill="#ffffff"/><rect x="13" y="8" width="3" height="1" fill="#34c759"/><rect x="0" y="9" width="4" height="1" fill="#34c759"/><rect x="4" y="9" width="8" height="1" fill="#ffffff"/><rect x="12" y="9" width="4" height="1" fill="#34c759"/><rect x="0" y="10" width="3" height="1" fill="#34c759"/><rect x="3" y="10" width="2" height="1" fill="#ffffff"/><rect x="5" y="10" width="11" height="1" fill="#34c759"/><rect x="0" y="11" width="2" height="1" fill="#34c759"/><rect x="2" y="11" width="2" height="1" fill="#ffffff"/><rect x="4" y="11" width="12" height="1" fill="#34c759"/><rect x="0" y="12" width="16" height="1" fill="#34c759"/><rect x="0" y="13" width="16" height="1" fill="#34c759"/><rect x="0" y="14" width="16" height="1" fill="#34c759"/><rect x="0" y="15" width="16" height="1" fill="#34c759"/></svg>',
    'icon_map': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#dff3d6"/><rect x="0" y="1" width="16" height="1" fill="#dff3d6"/><rect x="0" y="2" width="5" height="1" fill="#dff3d6"/><rect x="5" y="2" width="2" height="1" fill="#c8efb4"/><rect x="7" y="2" width="3" height="1" fill="#ff4d4d"/><rect x="10" y="2" width="6" height="1" fill="#dff3d6"/><rect x="0" y="3" width="1" height="1" fill="#dff3d6"/><rect x="1" y="3" width="4" height="1" fill="#a9dcff"/><rect x="5" y="3" width="1" height="1" fill="#c8efb4"/><rect x="6" y="3" width="5" height="1" fill="#ff4d4d"/><rect x="11" y="3" width="4" height="1" fill="#a9dcff"/><rect x="15" y="3" width="1" height="1" fill="#dff3d6"/><rect x="0" y="4" width="1" height="1" fill="#dff3d6"/><rect x="1" y="4" width="4" height="1" fill="#a9dcff"/><rect x="5" y="4" width="1" height="1" fill="#c8efb4"/><rect x="6" y="4" width="2" height="1" fill="#ff4d4d"/><rect x="8" y="4" width="1" height="1" fill="#ffffff"/><rect x="9" y="4" width="2" height="1" fill="#ff4d4d"/><rect x="11" y="4" width="4" height="1" fill="#a9dcff"/><rect x="15" y="4" width="1" height="1" fill="#dff3d6"/><rect x="0" y="5" width="1" height="1" fill="#dff3d6"/><rect x="1" y="5" width="4" height="1" fill="#a9dcff"/><rect x="5" y="5" width="1" height="1" fill="#c8efb4"/><rect x="6" y="5" width="5" height="1" fill="#ff4d4d"/><rect x="11" y="5" width="4" height="1" fill="#a9dcff"/><rect x="15" y="5" width="1" height="1" fill="#dff3d6"/><rect x="0" y="6" width="1" height="1" fill="#dff3d6"/><rect x="1" y="6" width="4" height="1" fill="#a9dcff"/><rect x="5" y="6" width="2" height="1" fill="#c8efb4"/><rect x="7" y="6" width="3" height="1" fill="#ff4d4d"/><rect x="10" y="6" width="5" height="1" fill="#a9dcff"/><rect x="15" y="6" width="1" height="1" fill="#dff3d6"/><rect x="0" y="7" width="1" height="1" fill="#dff3d6"/><rect x="1" y="7" width="4" height="1" fill="#a9dcff"/><rect x="5" y="7" width="3" height="1" fill="#c8efb4"/><rect x="8" y="7" width="1" height="1" fill="#ff4d4d"/><rect x="9" y="7" width="1" height="1" fill="#c8efb4"/><rect x="10" y="7" width="5" height="1" fill="#a9dcff"/><rect x="15" y="7" width="1" height="1" fill="#dff3d6"/><rect x="0" y="8" width="1" height="1" fill="#dff3d6"/><rect x="1" y="8" width="4" height="1" fill="#a9dcff"/><rect x="5" y="8" width="10" height="1" fill="#ffffff"/><rect x="15" y="8" width="1" height="1" fill="#dff3d6"/><rect x="0" y="9" width="1" height="1" fill="#dff3d6"/><rect x="1" y="9" width="4" height="1" fill="#a9dcff"/><rect x="5" y="9" width="5" height="1" fill="#c8efb4"/><rect x="10" y="9" width="5" height="1" fill="#a9dcff"/><rect x="15" y="9" width="1" height="1" fill="#dff3d6"/><rect x="0" y="10" width="1" height="1" fill="#dff3d6"/><rect x="1" y="10" width="4" height="1" fill="#a9dcff"/><rect x="5" y="10" width="5" height="1" fill="#c8efb4"/><rect x="10" y="10" width="5" height="1" fill="#a9dcff"/><rect x="15" y="10" width="1" height="1" fill="#dff3d6"/><rect x="0" y="11" width="1" height="1" fill="#dff3d6"/><rect x="1" y="11" width="4" height="1" fill="#a9dcff"/><rect x="5" y="11" width="5" height="1" fill="#c8efb4"/><rect x="10" y="11" width="5" height="1" fill="#a9dcff"/><rect x="15" y="11" width="1" height="1" fill="#dff3d6"/><rect x="0" y="12" width="1" height="1" fill="#dff3d6"/><rect x="1" y="12" width="4" height="1" fill="#a9dcff"/><rect x="5" y="12" width="5" height="1" fill="#c8efb4"/><rect x="10" y="12" width="5" height="1" fill="#a9dcff"/><rect x="15" y="12" width="1" height="1" fill="#dff3d6"/><rect x="0" y="13" width="1" height="1" fill="#dff3d6"/><rect x="1" y="13" width="4" height="1" fill="#a9dcff"/><rect x="5" y="13" width="5" height="1" fill="#dff3d6"/><rect x="10" y="13" width="5" height="1" fill="#a9dcff"/><rect x="15" y="13" width="1" height="1" fill="#dff3d6"/><rect x="0" y="14" width="16" height="1" fill="#dff3d6"/><rect x="0" y="15" width="16" height="1" fill="#dff3d6"/></svg>',
    'icon_music': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#ff5e8a"/><rect x="0" y="1" width="16" height="1" fill="#ff5e8a"/><rect x="0" y="2" width="16" height="1" fill="#ff5e8a"/><rect x="0" y="3" width="6" height="1" fill="#ff5e8a"/><rect x="6" y="3" width="7" height="1" fill="#ffffff"/><rect x="13" y="3" width="3" height="1" fill="#ff5e8a"/><rect x="0" y="4" width="6" height="1" fill="#ff5e8a"/><rect x="6" y="4" width="7" height="1" fill="#ffffff"/><rect x="13" y="4" width="3" height="1" fill="#ff5e8a"/><rect x="0" y="5" width="6" height="1" fill="#ff5e8a"/><rect x="6" y="5" width="1" height="1" fill="#ffffff"/><rect x="7" y="5" width="5" height="1" fill="#ff5e8a"/><rect x="12" y="5" width="1" height="1" fill="#ffffff"/><rect x="13" y="5" width="3" height="1" fill="#ff5e8a"/><rect x="0" y="6" width="6" height="1" fill="#ff5e8a"/><rect x="6" y="6" width="1" height="1" fill="#ffffff"/><rect x="7" y="6" width="5" height="1" fill="#ff5e8a"/><rect x="12" y="6" width="1" height="1" fill="#ffffff"/><rect x="13" y="6" width="3" height="1" fill="#ff5e8a"/><rect x="0" y="7" width="6" height="1" fill="#ff5e8a"/><rect x="6" y="7" width="1" height="1" fill="#ffffff"/><rect x="7" y="7" width="5" height="1" fill="#ff5e8a"/><rect x="12" y="7" width="1" height="1" fill="#ffffff"/><rect x="13" y="7" width="3" height="1" fill="#ff5e8a"/><rect x="0" y="8" width="6" height="1" fill="#ff5e8a"/><rect x="6" y="8" width="1" height="1" fill="#ffffff"/><rect x="7" y="8" width="5" height="1" fill="#ff5e8a"/><rect x="12" y="8" width="1" height="1" fill="#ffffff"/><rect x="13" y="8" width="3" height="1" fill="#ff5e8a"/><rect x="0" y="9" width="6" height="1" fill="#ff5e8a"/><rect x="6" y="9" width="1" height="1" fill="#ffffff"/><rect x="7" y="9" width="2" height="1" fill="#ff5e8a"/><rect x="9" y="9" width="4" height="1" fill="#ffffff"/><rect x="13" y="9" width="3" height="1" fill="#ff5e8a"/><rect x="0" y="10" width="3" height="1" fill="#ff5e8a"/><rect x="3" y="10" width="4" height="1" fill="#ffffff"/><rect x="7" y="10" width="2" height="1" fill="#ff5e8a"/><rect x="9" y="10" width="4" height="1" fill="#ffffff"/><rect x="13" y="10" width="3" height="1" fill="#ff5e8a"/><rect x="0" y="11" width="3" height="1" fill="#ff5e8a"/><rect x="3" y="11" width="4" height="1" fill="#ffffff"/><rect x="7" y="11" width="2" height="1" fill="#ff5e8a"/><rect x="9" y="11" width="4" height="1" fill="#ffffff"/><rect x="13" y="11" width="3" height="1" fill="#ff5e8a"/><rect x="0" y="12" width="3" height="1" fill="#ff5e8a"/><rect x="3" y="12" width="4" height="1" fill="#ffffff"/><rect x="7" y="12" width="9" height="1" fill="#ff5e8a"/><rect x="0" y="13" width="16" height="1" fill="#ff5e8a"/><rect x="0" y="14" width="16" height="1" fill="#ff5e8a"/><rect x="0" y="15" width="16" height="1" fill="#ff5e8a"/></svg>',
    'icon_browser': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#2f8cff"/><rect x="0" y="1" width="16" height="1" fill="#2f8cff"/><rect x="0" y="2" width="6" height="1" fill="#2f8cff"/><rect x="6" y="2" width="4" height="1" fill="#ffffff"/><rect x="10" y="2" width="6" height="1" fill="#2f8cff"/><rect x="0" y="3" width="4" height="1" fill="#2f8cff"/><rect x="4" y="3" width="2" height="1" fill="#ffffff"/><rect x="6" y="3" width="4" height="1" fill="#2f8cff"/><rect x="10" y="3" width="2" height="1" fill="#ffffff"/><rect x="12" y="3" width="4" height="1" fill="#2f8cff"/><rect x="0" y="4" width="3" height="1" fill="#2f8cff"/><rect x="3" y="4" width="2" height="1" fill="#ffffff"/><rect x="5" y="4" width="6" height="1" fill="#2f8cff"/><rect x="11" y="4" width="2" height="1" fill="#ffffff"/><rect x="13" y="4" width="3" height="1" fill="#2f8cff"/><rect x="0" y="5" width="3" height="1" fill="#2f8cff"/><rect x="3" y="5" width="1" height="1" fill="#ffffff"/><rect x="4" y="5" width="6" height="1" fill="#2f8cff"/><rect x="10" y="5" width="1" height="1" fill="#ff4d4d"/><rect x="11" y="5" width="1" height="1" fill="#2f8cff"/><rect x="12" y="5" width="1" height="1" fill="#ffffff"/><rect x="13" y="5" width="3" height="1" fill="#2f8cff"/><rect x="0" y="6" width="2" height="1" fill="#2f8cff"/><rect x="2" y="6" width="1" height="1" fill="#ffffff"/><rect x="3" y="6" width="6" height="1" fill="#2f8cff"/><rect x="9" y="6" width="2" height="1" fill="#ff4d4d"/><rect x="11" y="6" width="2" height="1" fill="#2f8cff"/><rect x="13" y="6" width="1" height="1" fill="#ffffff"/><rect x="14" y="6" width="2" height="1" fill="#2f8cff"/><rect x="0" y="7" width="2" height="1" fill="#2f8cff"/><rect x="2" y="7" width="1" height="1" fill="#ffffff"/><rect x="3" y="7" width="5" height="1" fill="#2f8cff"/><rect x="8" y="7" width="2" height="1" fill="#ff4d4d"/><rect x="10" y="7" width="3" height="1" fill="#2f8cff"/><rect x="13" y="7" width="1" height="1" fill="#ffffff"/><rect x="14" y="7" width="2" height="1" fill="#2f8cff"/><rect x="0" y="8" width="2" height="1" fill="#2f8cff"/><rect x="2" y="8" width="1" height="1" fill="#ffffff"/><rect x="3" y="8" width="4" height="1" fill="#2f8cff"/><rect x="7" y="8" width="2" height="1" fill="#ffffff"/><rect x="9" y="8" width="4" height="1" fill="#2f8cff"/><rect x="13" y="8" width="1" height="1" fill="#ffffff"/><rect x="14" y="8" width="2" height="1" fill="#2f8cff"/><rect x="0" y="9" width="2" height="1" fill="#2f8cff"/><rect x="2" y="9" width="1" height="1" fill="#ffffff"/><rect x="3" y="9" width="3" height="1" fill="#2f8cff"/><rect x="6" y="9" width="2" height="1" fill="#ffffff"/><rect x="8" y="9" width="5" height="1" fill="#2f8cff"/><rect x="13" y="9" width="1" height="1" fill="#ffffff"/><rect x="14" y="9" width="2" height="1" fill="#2f8cff"/><rect x="0" y="10" width="3" height="1" fill="#2f8cff"/><rect x="3" y="10" width="1" height="1" fill="#ffffff"/><rect x="4" y="10" width="1" height="1" fill="#2f8cff"/><rect x="5" y="10" width="2" height="1" fill="#ffffff"/><rect x="7" y="10" width="5" height="1" fill="#2f8cff"/><rect x="12" y="10" width="1" height="1" fill="#ffffff"/><rect x="13" y="10" width="3" height="1" fill="#2f8cff"/><rect x="0" y="11" width="3" height="1" fill="#2f8cff"/><rect x="3" y="11" width="2" height="1" fill="#ffffff"/><rect x="5" y="11" width="6" height="1" fill="#2f8cff"/><rect x="11" y="11" width="2" height="1" fill="#ffffff"/><rect x="13" y="11" width="3" height="1" fill="#2f8cff"/><rect x="0" y="12" width="4" height="1" fill="#2f8cff"/><rect x="4" y="12" width="2" height="1" fill="#ffffff"/><rect x="6" y="12" width="4" height="1" fill="#2f8cff"/><rect x="10" y="12" width="2" height="1" fill="#ffffff"/><rect x="12" y="12" width="4" height="1" fill="#2f8cff"/><rect x="0" y="13" width="6" height="1" fill="#2f8cff"/><rect x="6" y="13" width="4" height="1" fill="#ffffff"/><rect x="10" y="13" width="6" height="1" fill="#2f8cff"/><rect x="0" y="14" width="16" height="1" fill="#2f8cff"/><rect x="0" y="15" width="16" height="1" fill="#2f8cff"/></svg>',
    'icon_shop': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#ff9d3c"/><rect x="0" y="1" width="16" height="1" fill="#ff9d3c"/><rect x="0" y="2" width="16" height="1" fill="#ff9d3c"/><rect x="0" y="3" width="6" height="1" fill="#ff9d3c"/><rect x="6" y="3" width="4" height="1" fill="#ffffff"/><rect x="10" y="3" width="6" height="1" fill="#ff9d3c"/><rect x="0" y="4" width="6" height="1" fill="#ff9d3c"/><rect x="6" y="4" width="1" height="1" fill="#ffffff"/><rect x="7" y="4" width="2" height="1" fill="#ff9d3c"/><rect x="9" y="4" width="1" height="1" fill="#ffffff"/><rect x="10" y="4" width="6" height="1" fill="#ff9d3c"/><rect x="0" y="5" width="6" height="1" fill="#ff9d3c"/><rect x="6" y="5" width="1" height="1" fill="#ffffff"/><rect x="7" y="5" width="2" height="1" fill="#ff9d3c"/><rect x="9" y="5" width="1" height="1" fill="#ffffff"/><rect x="10" y="5" width="6" height="1" fill="#ff9d3c"/><rect x="0" y="6" width="3" height="1" fill="#ff9d3c"/><rect x="3" y="6" width="10" height="1" fill="#ffffff"/><rect x="13" y="6" width="3" height="1" fill="#ff9d3c"/><rect x="0" y="7" width="3" height="1" fill="#ff9d3c"/><rect x="3" y="7" width="10" height="1" fill="#ffffff"/><rect x="13" y="7" width="3" height="1" fill="#ff9d3c"/><rect x="0" y="8" width="3" height="1" fill="#ff9d3c"/><rect x="3" y="8" width="2" height="1" fill="#ffffff"/><rect x="5" y="8" width="1" height="1" fill="#ff9d3c"/><rect x="6" y="8" width="4" height="1" fill="#ffffff"/><rect x="10" y="8" width="1" height="1" fill="#ff9d3c"/><rect x="11" y="8" width="2" height="1" fill="#ffffff"/><rect x="13" y="8" width="3" height="1" fill="#ff9d3c"/><rect x="0" y="9" width="3" height="1" fill="#ff9d3c"/><rect x="3" y="9" width="10" height="1" fill="#ffffff"/><rect x="13" y="9" width="3" height="1" fill="#ff9d3c"/><rect x="0" y="10" width="3" height="1" fill="#ff9d3c"/><rect x="3" y="10" width="10" height="1" fill="#ffffff"/><rect x="13" y="10" width="3" height="1" fill="#ff9d3c"/><rect x="0" y="11" width="3" height="1" fill="#ff9d3c"/><rect x="3" y="11" width="10" height="1" fill="#ffffff"/><rect x="13" y="11" width="3" height="1" fill="#ff9d3c"/><rect x="0" y="12" width="3" height="1" fill="#ff9d3c"/><rect x="3" y="12" width="10" height="1" fill="#ffffff"/><rect x="13" y="12" width="3" height="1" fill="#ff9d3c"/><rect x="0" y="13" width="3" height="1" fill="#ff9d3c"/><rect x="3" y="13" width="10" height="1" fill="#ffffff"/><rect x="13" y="13" width="3" height="1" fill="#ff9d3c"/><rect x="0" y="14" width="16" height="1" fill="#ff9d3c"/><rect x="0" y="15" width="16" height="1" fill="#ff9d3c"/></svg>',
    'icon_items': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="0" y="0" width="16" height="1" fill="#9b6be0"/><rect x="0" y="1" width="16" height="1" fill="#9b6be0"/><rect x="0" y="2" width="16" height="1" fill="#9b6be0"/><rect x="0" y="3" width="16" height="1" fill="#9b6be0"/><rect x="0" y="4" width="16" height="1" fill="#9b6be0"/><rect x="0" y="5" width="2" height="1" fill="#9b6be0"/><rect x="2" y="5" width="12" height="1" fill="#3b2a4a"/><rect x="14" y="5" width="2" height="1" fill="#9b6be0"/><rect x="0" y="6" width="2" height="1" fill="#9b6be0"/><rect x="2" y="6" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="6" width="10" height="1" fill="#a8692a"/><rect x="13" y="6" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="6" width="2" height="1" fill="#9b6be0"/><rect x="0" y="7" width="2" height="1" fill="#9b6be0"/><rect x="2" y="7" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="7" width="4" height="1" fill="#a8692a"/><rect x="7" y="7" width="2" height="1" fill="#ffd84a"/><rect x="9" y="7" width="4" height="1" fill="#a8692a"/><rect x="13" y="7" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="7" width="2" height="1" fill="#9b6be0"/><rect x="0" y="8" width="2" height="1" fill="#9b6be0"/><rect x="2" y="8" width="5" height="1" fill="#3b2a4a"/><rect x="7" y="8" width="2" height="1" fill="#ffd84a"/><rect x="9" y="8" width="5" height="1" fill="#3b2a4a"/><rect x="14" y="8" width="2" height="1" fill="#9b6be0"/><rect x="0" y="9" width="2" height="1" fill="#9b6be0"/><rect x="2" y="9" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="9" width="4" height="1" fill="#c98a3d"/><rect x="7" y="9" width="2" height="1" fill="#ffd84a"/><rect x="9" y="9" width="4" height="1" fill="#c98a3d"/><rect x="13" y="9" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="9" width="2" height="1" fill="#9b6be0"/><rect x="0" y="10" width="2" height="1" fill="#9b6be0"/><rect x="2" y="10" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="10" width="10" height="1" fill="#c98a3d"/><rect x="13" y="10" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="10" width="2" height="1" fill="#9b6be0"/><rect x="0" y="11" width="2" height="1" fill="#9b6be0"/><rect x="2" y="11" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="11" width="10" height="1" fill="#c98a3d"/><rect x="13" y="11" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="11" width="2" height="1" fill="#9b6be0"/><rect x="0" y="12" width="2" height="1" fill="#9b6be0"/><rect x="2" y="12" width="1" height="1" fill="#3b2a4a"/><rect x="3" y="12" width="10" height="1" fill="#c98a3d"/><rect x="13" y="12" width="1" height="1" fill="#3b2a4a"/><rect x="14" y="12" width="2" height="1" fill="#9b6be0"/><rect x="0" y="13" width="2" height="1" fill="#9b6be0"/><rect x="2" y="13" width="12" height="1" fill="#3b2a4a"/><rect x="14" y="13" width="2" height="1" fill="#9b6be0"/><rect x="0" y="14" width="16" height="1" fill="#9b6be0"/><rect x="0" y="15" width="16" height="1" fill="#9b6be0"/></svg>'
  };
  function pxIconCss() {
    return Object.keys(PX_ICONS).map(function (k) {
      return '.pk-px img[src$="' + k + '.png"]{content:url("data:image/svg+xml,' + encodeURIComponent(PX_ICONS[k]).replace(/'/g, '%27') + '");image-rendering:pixelated;background:none}';
    }).join('\n');
  }

  /* 介面裡的小圖示（返回、愛心、分頁列…都是 SVG 線條）：像素風時自動變成點陣
   *   做法：把 SVG 畫到小格子（每 2px 一格）→ 只留「有／沒有」→ 放大回原本大小，當遮罩；顏色還是跟著文字顏色（currentColor）
   *   多色的圖示（有寫死顏色的）直接畫成點陣圖；比 64px 大的不動；關掉像素風會還原 */
  var PX_SVG_CACHE = {}, pxSeq = 0;
  var PX_STYLE = ['fill', 'stroke', 'stroke-width', 'fill-rule', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'fill-opacity', 'stroke-opacity'];
  function pxColorful(svg) {
    var multi = false;
    [svg].concat([].slice.call(svg.querySelectorAll('*'))).forEach(function (el) {
      ['fill', 'stroke', 'stop-color'].forEach(function (a) {
        var v = (el.getAttribute(a) || '').trim().toLowerCase();
        if (v && v !== 'none' && v !== 'currentcolor' && v !== 'inherit' && v.indexOf('url(') !== 0) multi = true;
      });
      if (el.tagName.toLowerCase() === 'image' || el.tagName.toLowerCase() === 'lineargradient') multi = true;
    });
    return multi;
  }
  function pxConvert(svg) {
    if (svg.getAttribute('data-px')) return;
    if (svg.closest('[data-px-skip]')) { svg.setAttribute('data-px', 'skip'); return; }
    var win = svg.ownerDocument.defaultView, r = svg.getBoundingClientRect(), cs0 = win.getComputedStyle(svg);
    if (!r.width || !r.height) return;
    // 用排版大小（不是畫面上被縮放、動畫中的大小），不然轉場中轉出來會糊成一塊
    var w = Math.round(parseFloat(cs0.width) || r.width), h = Math.round(parseFloat(cs0.height) || r.height);
    if (!w || !h) return;                                  // 看不到（還沒打開的畫面）：之後再轉
    if (w > 64 || h > 64) { svg.setAttribute('data-px', 'skip'); return; }
    svg.setAttribute('data-px', '1');
    var multi = pxColorful(svg), clone = svg.cloneNode(true), els = [svg].concat([].slice.call(svg.querySelectorAll('*'))), cels = [clone].concat([].slice.call(clone.querySelectorAll('*')));
    // 線太細（換成格子後會不見）：加粗到至少一格
    var vb = svg.viewBox && svg.viewBox.baseVal, sc = vb && vb.width ? w / vb.width : 1, minW = 1.4 / sc;
    els.forEach(function (el, i) {
      var cs = win.getComputedStyle(el), st = PX_STYLE.map(function (k) {
        var v = cs.getPropertyValue(k);
        if (k === 'stroke-width' && v && cs.getPropertyValue('stroke') !== 'none' && parseFloat(v) < minW) v = minW + 'px';
        return v ? k + ':' + v : '';
      }).filter(Boolean).join(';');
      cels[i].setAttribute('style', st + (multi ? '' : ';color:#000'));
    });
    clone.setAttribute('width', w); clone.setAttribute('height', h); clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.removeAttribute('class');
    var src = new XMLSerializer().serializeToString(clone), dpr = Math.max(1, Math.round(win.devicePixelRatio || 1)), key = src + '|' + dpr;
    var orig = { html: svg.innerHTML, vb: svg.getAttribute('viewBox'), par: svg.getAttribute('preserveAspectRatio') };
    svg.__pxOrig = orig;
    function put(url) {
      if (svg.getAttribute('data-px') !== '1') return;
      var id = 'pxm' + (++pxSeq);
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); svg.setAttribute('preserveAspectRatio', 'none');
      svg.innerHTML = multi ? '<image href="' + url + '" width="' + w + '" height="' + h + '" style="image-rendering:pixelated"/>'
        : '<defs><mask id="' + id + '" maskUnits="userSpaceOnUse" x="0" y="0" width="' + w + '" height="' + h + '"><image href="' + url + '" width="' + w + '" height="' + h + '" style="image-rendering:pixelated"/></mask></defs><rect width="' + w + '" height="' + h + '" fill="currentColor" stroke="none" mask="url(#' + id + ')"/>';
    }
    if (PX_SVG_CACHE[key]) { if (PX_SVG_CACHE[key].url) put(PX_SVG_CACHE[key].url); else PX_SVG_CACHE[key].wait.push(put); return; }
    var job = PX_SVG_CACHE[key] = { wait: [put] };
    var img = new Image();
    img.onload = function () {
      var b = w > 28 ? 2 : 1, gw = Math.max(1, Math.round(w / b)), gh = Math.max(1, Math.round(h / b));
      var c1 = document.createElement('canvas'); c1.width = gw; c1.height = gh;
      var x1 = c1.getContext('2d'); x1.drawImage(img, 0, 0, gw, gh);
      var d = x1.getImageData(0, 0, gw, gh), a = d.data;
      for (var i = 0; i < a.length; i += 4) {
        var on = a[i + 3] >= 110;
        if (multi) { a[i + 3] = on ? 255 : 0; }
        else { a[i] = a[i + 1] = a[i + 2] = on ? 255 : 0; a[i + 3] = 255; }   // 遮罩：白 = 看得到
      }
      x1.putImageData(d, 0, 0);
      var c2 = document.createElement('canvas'); c2.width = w * dpr; c2.height = h * dpr;
      var x2 = c2.getContext('2d'); x2.imageSmoothingEnabled = false; x2.drawImage(c1, 0, 0, c2.width, c2.height);
      job.url = c2.toDataURL('image/png'); job.wait.forEach(function (f) { f(job.url); }); job.wait = [];
    };
    img.onerror = function () { job.url = ''; job.wait = []; svg.setAttribute('data-px', 'skip'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
  }
  function pxStart(doc) {
    if (doc.__pxObs) return;
    var queued = false;
    function run() { queued = false; if (!doc.documentElement.classList.contains('pk-px')) return; [].forEach.call(doc.querySelectorAll('svg:not([data-px])'), function (s) { try { pxConvert(s); } catch (e) { s.setAttribute('data-px', 'skip'); } }); }
    function later() { if (!queued) { queued = true; (doc.defaultView || window).requestAnimationFrame(run); } }
    var obs = new (doc.defaultView || window).MutationObserver(later);
    obs.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style', 'open'] });
    doc.__pxObs = obs; doc.__pxLater = later;
    (doc.defaultView || window).addEventListener('hashchange', later);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(later);
    later();
  }
  function pxStop(doc) {
    if (!doc.__pxObs) return;
    doc.__pxObs.disconnect(); doc.__pxObs = null;
    [].forEach.call(doc.querySelectorAll('svg[data-px]'), function (s) {
      var o = s.__pxOrig;
      if (o) { s.innerHTML = o.html; if (o.vb == null) s.removeAttribute('viewBox'); else s.setAttribute('viewBox', o.vb); if (o.par == null) s.removeAttribute('preserveAspectRatio'); else s.setAttribute('preserveAspectRatio', o.par); }
      s.removeAttribute('data-px');
    });
  }
  // 套到某個畫面（遊戲本身或 SORT 的預覽 iframe）
  function apply(t, doc, url) {
    doc = doc || document;
    var el = doc.getElementById('pk-theme'), s = css(t, url);
    var px = !!(t && t.skin === 'pixel');
    doc.documentElement.classList.toggle('pk-px', px);
    if (px) pxStart(doc); else pxStop(doc);
    if (!s) { if (el) el.remove(); return; }
    if (!el) { el = doc.createElement('style'); el.id = 'pk-theme'; }
    if (el.textContent !== s) el.textContent = s;
    (doc.head || doc.documentElement).appendChild(el);   // 放在最後，蓋過遊戲的 css
  }
  var api = { FONTS: FONTS, css: css, apply: apply, gUrl: gUrl, SKINS: [['', '原本的樣子'], ['pixel', '像素風'], ['glass', '玻璃風（半透明灰底＋薄荷框＋星星）']] };
  window.PhoneKit = window.PhoneKit || {};
  window.PhoneKit.theme = api;
  // 遊戲裡：載入時套用 data.js 的 theme
  if (window.SITE_DATA && !window.SORT && typeof document !== 'undefined') {
    var go = function () { apply(window.SITE_DATA.theme, document); };
    if (document.head) go(); else document.addEventListener('DOMContentLoaded', go);
  }
})();
