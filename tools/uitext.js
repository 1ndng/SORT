#!/usr/bin/env node
/* =========================================================
 * 遊戲裡所有的字（介面文字）：從遊戲程式和手機引擎找出每一個「畫面上會顯示、可以換掉的字」，整理成 SORT 的清單
 *   用法：node tools/uitext.js [遊戲資料夾，預設 ../RiiiiZE]          → 寫入 js/uitext.js（SORT 設定 → 遊戲裡所有的字）
 *         node tools/uitext.js [遊戲資料夾] --check                   → 只檢查（tools/check-game.js 會用）：js/uitext.js 是不是最新、有沒有改不到的字
 *
 * 找的東西：
 *   1. 預設字典：T_DEFAULT = { … }、function T() { … d = { … } } → 每個字的資料路徑＋預設
 *   2. 程式裡「沒寫就用這個」的字：t.key || '預設'、t.key != null ? t.key : '預設'、PT('key', '預設')
 *   3. 寫死在程式裡、改不到的中文字（不在 ALLOW_INLINE 裡）→ 列為問題
 * ========================================================= */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SORT = path.resolve(__dirname, '..');
const args = process.argv.slice(2), CHECK = args.includes('--check');
const GAME = path.resolve(args.filter((a) => !a.startsWith('--'))[0] || path.join(SORT, '..', 'RiiiiZE'));
const read = (p) => fs.readFileSync(p, 'utf8');

// 每個檔案的主字典（T() / TX() 指的是哪裡）
const FILE_DICT = {
  'js/app.js': ['instagram', 'text'], 'js/apps/settings.js': ['game', 'settingsText'], 'js/apps/x.js': ['x', 'text'],
  'js/title.js': ['title'], 'js/intro.js': ['intro', 'text'], 'js/apps/kakaocall.js': ['kakao', 'text'], 'js/apps/kakao.js': ['kakao', 'text'],
  'js/plan.js': ['plan', 'text'], 'js/story.js': ['storyText'], 'js/ending.js': ['endingText'], 'js/rules.js': ['phoneText'], 'js/game.js': ['phoneText'], 'js/photo-save.js': ['phoneText'], 'js/hub.js': ['hub', 'text'], 'js/mini.js': ['hub', 'mini', 'text']
};
// 字典裡不是「字」的（圖片、已經在別的設定頁的）
const SKIP_KEYS = { title: ['name', 'subtitle', 'bg'] };
// 寫死但不用改的中文（程式內部用的字、語言名稱…）
const ALLOW_INLINE = [/^简体中文$|^繁體中文$/, /^日一二三四五六天$/, /^(玩家名字|名字|好感度|覺醒值|道具數|倒數|第幾天)$/, /^data\.js 有欄位填錯：$/, /^一二三四五六$/];
// 不算介面文字的「沒寫就用」（每一筆內容自己的欄位、玩家名字…）
const ALLOW_FALLBACK_BASE = /^(o|acc|backLabel|player|x|p|f|c|it|m\.text|item|n|a\.label|name|a|ct)$/;   // a = 主畫面按鈕自己的 closed；ct = 收藏模組自己的字

function balanced(src, i) {   // src[i] === '{' → 回傳到對應的 '}'
  let d = 0, q = null;
  for (let j = i; j < src.length; j++) {
    const ch = src[j];
    if (q) { if (ch === '\\') { j++; continue; } if (ch === q) q = null; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { q = ch; continue; }
    if (ch === '{') d++; else if (ch === '}') { d--; if (!d) return src.slice(i, j + 1); }
  }
  return null;
}
function objAt(src, re) {
  const m = re.exec(src); if (!m) return null;
  const i = src.indexOf('{', m.index + m[0].length - 1);
  const lit = balanced(src, i); if (!lit) return null;
  try { return vm.runInNewContext('(' + lit + ')'); } catch (e) { return null; }
}
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"\\])\/\/[^\n]*/g, (m, a) => a + ' '.repeat(m.length - a.length));
const zh = /[\u4e00-\u9fff]/;

const entries = new Map();   // 'a.b.c' → { path, def, file }
const problems = [];
function add(p, def, file) { const k = p.join('.'); if (!entries.has(k)) entries.set(k, { path: p, def: String(def), file }); }

// 一個變數名字在這個位置之前最近一次被設成什麼 → 資料路徑
function resolve(src, name, pos, file) {
  if (name === 'T()' || name === 'TX()') return file === 'js/apps/kakaocall.js' || file === 'js/apps/kakao.js' ? ['kakao', 'text'] : FILE_DICT[file];
  if (/^\(?X\(\)\.text/.test(name)) return ['x', 'text'];
  let expr = name;
  if (/^[A-Za-z_$][\w$]*$/.test(name)) {
    const before = src.slice(0, pos), re = new RegExp('(?:\\bvar\\s+|,\\s*|\\(\\s*)' + name.replace(/\$/g, '\\$') + '\\s*=\\s*([^;\\n]+)', 'g');
    let m, last = null; while ((m = re.exec(before))) last = m[1];
    if (last == null) return null;
    expr = last.split(/,\s*[A-Za-z_$][\w$]*\s*=(?!=)/)[0].trim();
  }
  if (/^T\(\)|^TX\(\)/.test(expr)) return resolve(src, expr.slice(0, expr.indexOf(')') + 1), pos, file);
  // (D().game || {}).trialText || {} → D.game.trialText
  let e = expr.replace(/\s*\|\|\s*\{\s*\}/g, '').replace(/\b(?:S\(\)\.data|window\.SITE_DATA|SITE_DATA|D\(\))(?=\.)/g, 'D').replace(/\bK\(\)/g, 'D.kakao').replace(/\bX\(\)/g, 'D.x').replace(/\bC\(\)/g, 'D.plan').replace(/[()\s]/g, '');
  if (!/^D\.[\w.]+$/.test(e)) return null;
  return e.slice(2).split('.');
}

/* 1. 遊戲程式 */
const gameFiles = ['js/app.js', 'js/apps/settings.js', 'js/apps/x.js', 'js/apps/kakao.js', 'js/apps/kakaocall.js', 'js/title.js', 'js/intro.js', 'js/plan.js', 'js/story.js', 'js/ending.js', 'js/rules.js', 'js/game.js', 'js/photo-save.js', 'js/hub.js', 'js/mini.js'];
gameFiles.forEach((file) => {
  const raw = read(path.join(GAME, file)), src = stripComments(raw), base = FILE_DICT[file];
  // 預設字典
  const dict = objAt(src, /var T_DEFAULT = \{/) || objAt(src, /function T(?:X)?\(\) \{\s*(?:var t = [^\n]*?)?(?:var )?d = \{/);
  if (dict) Object.keys(dict).forEach((k) => { if (typeof dict[k] === 'string' && !(SKIP_KEYS[base[0]] || []).includes(k)) add(base.concat(k), dict[k], file); });
  // PT('key', '預設')（手機共用的字）
  src.replace(/\bPT\('([\w]+)',\s*'((?:[^'\\]|\\.)*)'\)/g, (m, k, d) => { add(['phoneText', k], d.replace(/\\n/g, '\n').replace(/\\'/g, "'"), file); return m; });
  // 沒寫就用預設：X.key || '…'、X.key != null ? X.key : '…'
  const re = /(\(\s*[A-Za-z_$][\w$]*(?:\(\))?(?:\.[\w$]+)*\s*\|\|\s*\{\s*\}\s*\)|[A-Za-z_$][\w$]*(?:\(\))?(?:\.[\w$]+)*)\.([\w$]+)\s*(?:\|\||!=\s*null\s*\?\s*[^:]+:)\s*'((?:[^'\\]|\\.)*)'/g;
  let m;
  while ((m = re.exec(src))) {
    if (!zh.test(m[3])) continue;
    const baseExpr = m[1].trim();
    if (ALLOW_FALLBACK_BASE.test(baseExpr)) { if (process.env.SHOWSKIP) console.log('skip', file, baseExpr + '.' + m[2], m[3]); continue; }
    const p = resolve(src, baseExpr, m.index, file);
    if (!p) { problems.push(file + '：找不到「' + baseExpr + '.' + m[2] + '」的「' + m[3] + '」存在哪裡'); continue; }
    add(p.concat(m[2]), m[3].replace(/\\n/g, '\n').replace(/\\'/g, "'"), file);
  }
  // 寫死的中文
  src.split('\n').forEach((line, i) => {
    let mm; const r2 = /'((?:[^'\\]|\\.)*)'/g;
    while ((mm = r2.exec(line))) {
      const s = mm[1]; if (!zh.test(s)) continue;
      const pre = line.slice(0, mm.index);
      if (/\|\|\s*$/.test(pre) || /!=\s*null\s*\?[^:]*:\s*$/.test(pre) || /[\w$]+\s*:\s*$/.test(pre) || /\bPT\('[\w]+',\s*$/.test(pre)) continue;   // 字典、預設
      if (ALLOW_INLINE.some((a) => a.test(s.replace(/<[^>]*>/g, '').trim()))) continue;
      if (/^[\s年月日（]*$/.test(s.replace(/<[^>]*>/g, ''))) continue;   // 日期的「年／月／日」（跟著繁簡）
      problems.push(file + ':' + (i + 1) + '：寫死的字「' + s.replace(/<[^>]*>/g, '').trim().slice(0, 30) + '」');
    }
  });
});

/* 2. 手機引擎（SORT 的 engine/） */
fs.readdirSync(path.join(SORT, 'engine')).filter((f) => /\.js$/.test(f)).forEach((f) => {
  const src = stripComments(read(path.join(SORT, 'engine', f))), app = f.replace(/\.js$/, '');
  const dict = objAt(src, /var T_DEFAULT = \{/);
  if (!dict) return;
  Object.keys(dict).forEach((k) => { if (typeof dict[k] === 'string') add([app, 'text', k], dict[k], 'engine/' + f); });
});

const list = [...entries.values()].sort((a, b) => a.path.join('.').localeCompare(b.path.join('.')));
const out = '/* 自動產生（node tools/uitext.js）：遊戲裡所有的字 → SORT 設定「遊戲裡所有的字」。不要手動改 */\nwindow.SORT_UITEXT = ' +
  JSON.stringify(list.map((e) => [e.path, e.def])) + ';\n';
const OUT = path.join(SORT, 'js', 'uitext.js');
if (CHECK) {
  const cur = fs.existsSync(OUT) ? read(OUT) : '';
  if (cur !== out) problems.push('js/uitext.js 不是最新的（執行 node tools/uitext.js 更新）');
  module.exports = { problems, count: list.length };
  if (require.main === module) { problems.forEach((p) => console.log('✗ ' + p)); console.log('介面文字：' + list.length + ' 個，' + (problems.length ? problems.length + ' 個問題' : '全部改得到')); process.exit(problems.length ? 1 : 0); }
} else {
  fs.writeFileSync(OUT, out);
  problems.forEach((p) => console.log('✗ ' + p));
  console.log('介面文字：' + list.length + ' 個 → js/uitext.js' + (problems.length ? '（' + problems.length + ' 個問題）' : ''));
}
