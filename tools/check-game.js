#!/usr/bin/env node
/* =========================================================
 * SORT ↔ 遊戲 對應檢查：SORT 能設定的東西，遊戲是不是真的會用；遊戲有的設定，SORT 是不是看得到
 *   用法：node tools/check-game.js [遊戲資料夾，預設 ../RiiiiZE]
 *   全部對得上 → 結束碼 0；有對不上的 → 列出來，結束碼 1
 *
 * 檢查：
 *   1. 手機引擎：SORT engine/ 和遊戲 js/engine/ 的檔案一樣
 *   2. 條件：SORT 條件表單會寫的每一種（condSummary 裡的 c.xxx），遊戲 game.js check() 都認得；遊戲認得的每一種，SORT 手機預覽（pvCheck）也認得
 *   3. 效果：SORT 的效果（FX_KEYS）遊戲 game.js apply() 認得；手機動作（PHONE_FX）遊戲 rules.js act() 認得
 *   4. 事件規則的「當」：SORT 會寫的 when.xxx，遊戲 rules.js 都有處理
 *   5. 記號：SORT「看了／去了某個東西」的記號開頭（WHEN_FLAGS），遊戲真的會設
 *   6. SORT 送出的貼文欄位：finalize() 寫的欄位、互動數字（NUMS），遊戲 sort-merge.js 都會讀
 *   7. 設定頁欄位：field(game, [...]) 改的欄位，遊戲程式裡有用到
 *   8. 遊戲資料（data.js＋劇情檔）裡的每個欄位名稱，SORT 程式裡都有（= SORT 看得到、不會弄丟）
 *   9. 遊戲畫面上的每個字（按鈕、提示、日期星期…）SORT「遊戲裡所有的字」都改得到（tools/uitext.js）
 * ========================================================= */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

const SORT = path.resolve(__dirname, '..');
const GAME = path.resolve(process.argv[2] || path.join(SORT, '..', 'RiiiiZE'));

// 已知、刻意不處理的（寫原因）
const ALLOW = {
  dataKeys: {
    ampm: '已不用（上午／下午改在「遊戲裡所有的字 → 手機共用」）',
    deletePhoto: '只有 1～6 月的草稿線索用到（還沒開放）',
    replayList: '劇情回想清單（hub.replayList，可以只回想劇情裡的一段）SORT 不編輯、原樣保留',
    gotEnding: '條件：拿過某個結局（遊戲端 game.js）；SORT 預覽當成不知道',
    noMaxIf: '蒐集祈願可以無上限兌換的條件（hub.mini.catch.noMaxIf）SORT 不編輯、原樣保留',
    taskPlain: '任務畫面只有核心任務有框（hub.taskPlain）SORT 不編輯、原樣保留',
    shopBare: '地圖還沒選地點時兌換按鈕直接放在地圖下（hub.map.shopBare）SORT 不編輯、原樣保留',
    fontSize: '備忘錄內文字級（notes.fontSize）SORT 不編輯、原樣保留',
    titleGap: '備忘錄標題和內文間距（notes.titleGap）SORT 不編輯、原樣保留',
    variants: '劇情回想的同一項多版本（hub.replayList 裡）SORT 不編輯、原樣保留',
    allCG: 'CG 圖鑑清單（data.js 的 cg）SORT 不編輯、原樣保留；allCG = 全收集特別 CG'
  },
  itemFields: { memo: '備註只存在 SORT', fromISO: '遊戲讀 from', created: '' }
};

const read = (p) => fs.readFileSync(p, 'utf8');
const sortJs = (f) => read(path.join(SORT, 'js', f));
const gameJs = (f) => read(path.join(GAME, 'js', f));
const uniq = (a) => [...new Set(a)];
const all = (re, s, g = 1) => { const out = []; let m; const r = new RegExp(re.source, 'g' + (re.flags.replace('g', ''))); while ((m = r.exec(s))) out.push(m[g]); return out; };
// 取出一個 function 的內容（到下一個同層的 function 為止）
function fnBody(src, name) {
  const i = src.search(new RegExp('function ' + name + '\\s*\\('));
  if (i < 0) throw new Error('找不到 function ' + name);
  const rest = src.slice(i + 10), j = rest.search(/\n  function |\n  \/\* -/);
  return src.slice(i, j < 0 ? undefined : i + 10 + j);
}
function listVar(src, name) {
  const m = new RegExp('var ' + name + ' = \\[([^\\]]*)\\]').exec(src);
  if (!m) throw new Error('找不到 ' + name);
  return all(/'([^']+)'/, m[1]);
}

const problems = [];
let checks = 0;
function expect(group, list, ok, why) {
  list.forEach((k) => { checks++; if (!ok(k)) problems.push(group + '：' + k + (why ? '（' + why + '）' : '')); });
}

if (!fs.existsSync(path.join(GAME, 'js', 'game.js'))) { console.error('找不到遊戲資料夾：' + GAME); process.exit(2); }
const gameAll = fs.readdirSync(path.join(GAME, 'js')).filter((f) => /\.js$/.test(f) && f !== 'sort-data.js').map((f) => gameJs(f))
  .concat(fs.readdirSync(path.join(GAME, 'js', 'apps')).map((f) => gameJs('apps/' + f)))
  .concat(fs.readdirSync(path.join(GAME, 'js', 'engine')).filter((f) => /\.js$/.test(f)).map((f) => gameJs('engine/' + f))).join('\n');
const sortAll = fs.readdirSync(path.join(SORT, 'js')).filter((f) => /\.js$/.test(f)).map(sortJs)
  .concat(fs.readdirSync(path.join(SORT, 'engine')).filter((f) => /\.js$/.test(f)).map((f) => read(path.join(SORT, 'engine', f)))).join('\n');
const word = (src, k) => new RegExp('(^|[^A-Za-z0-9_$])' + k.replace(/[$]/g, '\\$') + '($|[^A-Za-z0-9_$])').test(src);

/* 1. 手機引擎 */
const eng = fs.readdirSync(path.join(SORT, 'engine')).filter((f) => /\.(js|css)$/.test(f));
expect('手機引擎檔案和 SORT 不一樣（要複製到遊戲 js/engine/）', eng, (f) => {
  const g = path.join(GAME, 'js', 'engine', f);
  const keyName = (t) => t.replace(/(host\.storeKey \? host\.storeKey\('\w+'\) : )'[\w-]+'/g, "$1''");   // 沒有 storeKey 時的備用存檔名：每個遊戲自己取
  return fs.existsSync(g) && keyName(read(g)) === keyName(read(path.join(SORT, 'engine', f)));
});

/* 2. 條件 */
const story = sortJs('storyedit.js'), gameSrc = gameJs('game.js');
const condKeys = uniq(all(/\bc\.([a-zA-Z_]+)/, fnBody(story, 'condSummary'))).filter((k) => k !== 'length');
const checkBody = fnBody(gameSrc, 'check');
const gameCond = gameSrc.slice(gameSrc.indexOf('/* ---- 條件'), gameSrc.indexOf('function check(') + checkBody.length);
expect('條件：遊戲不認得', condKeys, (k) => word(gameCond, 'c.' + k) || new RegExp("['\"]" + k + "['\"]").test(gameCond));
// SORT 手機預覽（sim.js 的 pvCheck）：遊戲認得的每一種條件，預覽要嘛自己算、要嘛當成「要玩了才知道」（沒列到的話預覽會一直當成成立）
{ const sim = sortJs('sim.js'), arr = (n) => { const m = sim.match(new RegExp('var ' + n + ' = \\[([^\\]]*)\\]')); return m ? m[1].match(/'(\w+)'/g).map((x) => x.slice(1, -1)) : []; };
  const pv = new Set(arr('PV_UNKNOWN').concat(arr('PV_KNOWN')));
  expect('條件：SORT 預覽不認得（預覽會一直當成成立）', uniq(all(/\bc\.([a-zA-Z_]+)/, checkBody)).filter((k) => k !== 'length'), (k) => pv.has(k)); }

/* 3. 效果 */
const applyBody = fnBody(gameSrc, 'apply');
expect('效果：遊戲 apply() 不認得', listVar(story, 'FX_KEYS'), (k) => new RegExp("fx\\." + k + "\\b|'" + k + "'").test(applyBody));
const rules = gameJs('rules.js'), actBody = fnBody(rules, 'act');
expect('手機動作：遊戲 rules.js 不認得', listVar(story, 'PHONE_FX'), (k) => new RegExp('fx\\.' + k + '\\b').test(actBody));
// SORT 手機動作選單的每一項，都要在 PHONE_FX 裡（不然摘要會說「還有其他效果」）
const pfMenu = uniq(all(/value: '([a-zA-Z]+)'/, /var opts = \[([\s\S]*?)\];/.exec(fnBody(story, 'step'))[1])).filter((v) => v !== 'done')
  .flatMap((v) => ({ apps: ['showApp', 'hideApp'], items: ['give', 'take'] }[v] || [v]));   // 合在一起的選項（一張表選 A／B）
expect('手機動作選單有、但 PHONE_FX 沒列', pfMenu, (k) => listVar(story, 'PHONE_FX').includes(k));

/* 4. 事件規則的「當」 */
const gs = sortJs('gameset.js');
const whenKeys = uniq(all(/when: \{ ([a-zA-Z]+)/, fnBody(gs, 'whenEdit')));
expect('事件規則的「當」：遊戲 rules.js 沒處理', whenKeys, (k) => new RegExp('when\\.' + k + '\\b|\\bw\\.' + k + '\\b').test(rules));

/* 5. 記號 */
const wfSrc = /var WHEN_FLAGS = \[([\s\S]*?)\];/.exec(gs)[1];
const prefixes = uniq(all(/\['([a-z]+_)', '/, wfSrc));
expect('記號：遊戲不會設', prefixes, (p) => gameAll.includes("'" + p + "' +") || gameAll.includes("'" + p + "'+"));
['scene_', 'clue_', 'puzzle_'].forEach((p) => expect('記號：遊戲不會設', [p], () => gameAll.includes("'" + p + "'")));

/* 6. SORT 送出的貼文欄位 */
const app = sortJs('app.js'), merge = gameJs('sort-merge.js');
const fin = fnBody(app, 'finalize');
const itemFields = uniq(all(/\bo\.([a-zA-Z]+) =/, fin).concat(all(/^\s+([a-zA-Z]+):/m, /var o = \{([\s\S]*?)\};/.exec(fin)[1])))
  .filter((k) => !(k in ALLOW.itemFields));
expect('貼文欄位：遊戲 sort-merge.js 沒讀', itemFields, (k) => new RegExp('\\bit\\.' + k + '\\b|\\bm\\.' + k + '\\b').test(merge));
const nums = /var NUMS = \{([\s\S]*?)\n  \};/.exec(app)[1];
expect('互動數字：遊戲 sort-merge.js 沒讀（遊戲不會顯示）', uniq(all(/\['([a-zA-Z]+)', '/, nums)), (k) => new RegExp('\\bit\\.' + k + '\\b').test(merge));

/* 7. 設定頁欄位 */
const setPaths = uniq(all(/field\(game, \[([^\]]*)\]/, sortAll)).map((p) => all(/'([^']+)'/, p).pop()).filter(Boolean);
expect('設定頁欄位：遊戲程式裡沒用到', setPaths, (k) => word(gameAll, k));

/* 8. 遊戲資料的欄位名稱 SORT 都看得到 */
const ctx = { console: { log() {}, warn() {}, error() {} }, document: {} };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(gameJs('data.js'), ctx);
const storyDir = path.join(GAME, 'js', 'story');
fs.readdirSync(storyDir).filter((f) => /\.js$/.test(f)).forEach((f) => { try { vm.runInContext(read(path.join(storyDir, f)), ctx); } catch (e) { problems.push('劇情檔讀不了：' + f + '（' + e.message + '）'); } });
const keys = new Set(), vals = new Set();   // vals = 資料裡出現過的字串值（id）：用 id 當 key 的不算欄位名稱
// 「對照表」（劇情、線索、成員…：key 是 id、值都是物件或陣列，5 個以上）只看值，不算欄位名稱
const isMap = (o) => { const v = Object.values(o); return v.length >= 5 && v.every((x) => x && typeof x === 'object'); };
(function walk(o, d) {
  if (d > 16 || !o || typeof o !== 'object') return;
  if (Array.isArray(o)) { o.forEach((x) => { if (typeof x === 'string' && x.length < 40) vals.add(x); walk(x, d + 1); }); return; }
  const map = isMap(o);
  Object.keys(o).forEach((k) => { if (!map && /^[A-Za-z_$][\w$]*$/.test(k)) keys.add(k); if (typeof o[k] === 'string' && o[k].length < 40) vals.add(o[k]); walk(o[k], d + 1); });
})(ctx.SITE_DATA, 0);
expect('遊戲資料的欄位 SORT 程式裡沒有（SORT 看不到或不會處理）', [...keys].filter((k) => !(k in ALLOW.dataKeys) && !vals.has(k)), (k) => word(sortAll, k));

/* 9. 遊戲裡所有的字：每個畫面上的字 SORT 都改得到（tools/uitext.js） */
{ const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'uitext.js'), GAME, '--check'], { encoding: 'utf8' });
  checks++; (r.stdout || '').split('\n').filter((l) => /^✗ /.test(l)).forEach((l) => problems.push('遊戲裡的字：' + l.slice(2))); }

console.log('SORT ↔ 遊戲對應檢查：' + checks + ' 項' + (problems.length ? '，' + problems.length + ' 個對不上' : '，全部對得上'));
problems.forEach((p) => console.log('  ✗ ' + p));
const allowed = Object.entries(ALLOW.dataKeys);
if (allowed.length) console.log('（已知不處理：' + allowed.map(([k, v]) => k + ' = ' + v).join('；') + '）');
process.exit(problems.length ? 1 : 0);
