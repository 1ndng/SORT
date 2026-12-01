#!/usr/bin/env node
/* =========================================================
 * 把遊戲 data.js、js/story/ 裡原本的 App 內容（IG 貼文、X 貼文、相簿、備忘錄）搬進 SORT 管理
 *
 *   node tools/import-content.js ../RiiiiZE          檢查（不改檔案）
 *   node tools/import-content.js ../RiiiiZE --write  檢查通過才寫入
 *
 * 安全規則：搬完之後，遊戲讀到的資料必須和搬之前「完全一樣」（逐筆、逐欄位比對），不一樣就不寫任何檔案
 *   ・SORT 表示不了的欄位（clue、if、likedBy 陣列、原本的 id……）放進 raw，原封不動帶回遊戲
 *   ・每一筆前後的註解變成 SORT 的「備註」
 *   ・順序照原本（遊戲用編號記住玩家按讚、收藏、刪除，順序不能變）
 * ========================================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(process.argv[2] || '.');
const WRITE = process.argv.includes('--write');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'sort.config.json'), 'utf8'));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* ---------------- 照遊戲的方式載入資料（可以換掉某些檔案的內容） ---------------- */
function load(override, withSort) {
  override = override || {};
  const src = f => (f in override ? override[f] : read(f));
  const ctx = { console, Date, Math, JSON };
  ctx.window = ctx;
  vm.createContext(ctx);
  // story-load.js = 照 data.js 的 RIIIZE_STORY_FILES 載入 js/story/ 的劇情檔
  cfg.dataScripts.forEach(f => {
    const list = /story-load\.js$/.test(f)
      ? (vm.runInContext('typeof RIIIZE_STORY_FILES !== "undefined" ? RIIIZE_STORY_FILES : []', ctx) || []).map(n => 'js/story/' + n + '.js')
      : [f];
    list.forEach(x => vm.runInContext(src(x), ctx, { filename: x }));
  });
  if (withSort) {
    vm.runInContext(withSort, ctx, { filename: 'js/sort-data.js' });
    vm.runInContext(read('js/sort-merge.js'), ctx, { filename: 'js/sort-merge.js' });
  }
  return ctx.SITE_DATA;
}
function storyFiles() {
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(read('js/data.js'), ctx);
  return (vm.runInContext('typeof RIIIZE_STORY_FILES !== "undefined" ? RIIIZE_STORY_FILES : []', ctx) || []).map(n => 'js/story/' + n + '.js');
}

/* ---------------- 讀 JS 原始碼：找陣列、切出每一筆和它的註解 ---------------- */
// 從 i（指向 '['）找到對應的 ']'；跳過字串、樣板字串、註解
function scan(s, i, onTop) {
  let depth = 0;
  for (; i < s.length; i++) {
    const c = s[i], n = s[i + 1];
    if (c === '/' && n === '/') { const j = s.indexOf('\n', i); if (onTop && depth === 1) onTop('comment', i, j < 0 ? s.length : j); i = j < 0 ? s.length : j - 1; continue; }
    if (c === '/' && n === '*') { const j = s.indexOf('*/', i + 2); if (onTop && depth === 1) onTop('comment', i, j + 2); i = j + 1; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      for (; j < s.length; j++) { if (s[j] === '\\') { j++; continue; } if (s[j] === c) break; }
      if (onTop && depth === 1) onTop('token', i, j + 1);
      i = j; continue;
    }
    if (c === '[' || c === '{' || c === '(') { if (onTop && depth === 1) onTop('open', i); depth++; continue; }
    if (c === ']' || c === '}' || c === ')') { depth--; if (depth === 0) return i; if (onTop && depth === 1) onTop('close', i); continue; }
    if (onTop && depth === 1) { if (c === ',') onTop('comma', i); else if (!/\s/.test(c)) onTop('token', i, i + 1); }
  }
  throw new Error('找不到對應的 ]');
}
// 陣列 [ ... ] 裡每一筆前面（和同一行後面）的註解
function elementComments(s, open, close) {
  const els = []; let cur = { comments: [], has: false, line: -1 }, lastTokEnd = -1;
  const lineOf = p => s.slice(0, p).split('\n').length;
  scan(s.slice(0, close + 1), open, (kind, a, b) => {
    if (kind === 'comment') {
      const text = s.slice(a, b).replace(/^\/\/\s?|^\/\*\s?|\s?\*\/$/g, '').trim();
      // 上一筆同一行後面的註解 → 算上一筆的
      if (els.length && !cur.has && lineOf(a) === els[els.length - 1].endLine) els[els.length - 1].comments.push(text);
      else cur.comments.push(text);
    } else if (kind === 'comma') {
      if (cur.has) { cur.endLine = lineOf(lastTokEnd); els.push(cur); cur = { comments: [], has: false }; }
    } else { cur.has = true; lastTokEnd = b || a; }
  });
  if (cur.has) { cur.endLine = lineOf(lastTokEnd); els.push(cur); }
  return els;
}
// 在 s 裡，從 from 開始找第一個「key: [」
function findArray(s, key, from) {
  const re = new RegExp('\\b' + key + '\\s*:\\s*\\[', 'g'); re.lastIndex = from || 0;
  const m = re.exec(s); if (!m) return null;
  const open = m.index + m[0].length - 1, close = scan(s, open);
  return { keyAt: m.index, open, close };
}

/* ---------------- 搬內容 ---------------- */
const BEFORE = load();
const files = { 'js/data.js': read('js/data.js') };
storyFiles().forEach(f => { files[f] = read(f); });
const startYear = +String((BEFORE.game || {}).startDate || '2025-09-01').slice(0, 4), startMonth = +String((BEFORE.game || {}).startDate || '2025-09-01').slice(5, 7);
const pad = n => (n < 10 ? '0' : '') + n;
function fromISO(from) {   // "09-15" → 學年裡的那一天
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(from || ''); if (!m) return '';
  return (+m[1] >= startMonth ? startYear : startYear + 1) + '-' + pad(+m[1]) + '-' + pad(+m[2]);
}
function parseZhDate(s) { const m = /(\d{4})\s*年\s*(\d+)\s*月\s*(\d+)/.exec(s || '') || /(\d{4})\/(\d+)\/(\d+)/.exec(s || ''); return m ? m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3]) : ''; }
function parseZhTime(s) { const m = /(上午|下午)\s*(\d{1,2}):(\d{2})/.exec(s || ''); return m ? pad((+m[2] % 12) + (m[1] === '下午' ? 12 : 0)) + ':' + m[3] : ''; }
const zhDate = iso => { const p = iso.split('-'); return iso ? (+p[0]) + '年' + (+p[1]) + '月' + (+p[2]) + '日' : ''; };
const zhTime = hm => { if (!hm) return ''; const h = +hm.slice(0, 2); return (h < 12 ? '上午 ' : '下午 ') + (h % 12 || 12) + ':' + hm.slice(3); };
const slash = iso => { const p = iso.split('-'); return iso ? (+p[0]) + '/' + (+p[1]) + '/' + (+p[2]) : ''; };

let seq = 0;
const nid = app => 'imp' + app + (++seq).toString(36);
const created = () => 1700000000000 + seq;
function base(app, extra) { return Object.assign({ id: nid(app), app, status: 'public', images: [], comments: [], text: '', created: created(), updated: created() }, extra); }
function setFrom(it, o) { if (o.from) { it.from = o.from; it.fromISO = fromISO(o.from); } }

const groups = [];   // { app, file, open, close, items: [...] }
// IG：每個帳號的 posts（data.js 的 instagram 區塊裡，照帳號出現的順序）
(function () {
  const s = files['js/data.js'], igStart = s.indexOf('instagram: {'), igEnd = s.indexOf('photos: {', igStart);
  const accs = [BEFORE.instagram].concat(BEFORE.instagram.otherAccounts || [], BEFORE.instagram.searchOnlyAccounts || []);
  let pos = igStart, k = 0;
  while (true) {
    const a = findArray(s, 'posts', pos);
    if (!a || a.keyAt > igEnd) break;
    pos = a.close;
    if (/archive\s*:\s*\{[^}]*$/.test(s.slice(Math.max(0, a.keyAt - 80), a.keyAt))) continue;   // 典藏的 posts 不搬
    // 這個 posts 屬於哪個帳號：找它前面最近的 username（主帳號的 username 寫在前面）
    const before = s.slice(igStart, a.keyAt), names = [...before.matchAll(/username:\s*"([^"]+)"/g)].map(m => m[1]);
    const acc = accs.filter(x => x.username === names[names.length - 1])[0];
    if (!acc) throw new Error('找不到 posts 屬於哪個帳號');
    const cm = elementComments(s, a.open, a.close);
    const posts = acc.posts || [];
    if (cm.length !== posts.length) throw new Error(acc.username + ' 的貼文數對不上：原始碼 ' + cm.length + '、資料 ' + posts.length);
    groups.push({ app: 'ig', file: 'js/data.js', open: a.open, close: a.close, label: 'IG @' + acc.username, items: posts.map((p, i) => {
      p = typeof p === 'string' ? { images: [p] } : p;
      const it = base('ig', { account: acc.username, images: (p.images || []).slice(), text: p.caption || '', time: p.time || '',
        comments: (p.comments || []).map(c => ({ by: c.user, text: c.text, time: c.time })) });
      if (p.likes != null) it.likes = p.likes;
      if (p.likedBy && p.likedBy.name) it.likedBy = p.likedBy.name;
      setFrom(it, p);
      it.memo = cm[i].comments.join(' / ');
      return { it, orig: p };
    }) });
    k++;
  }
})();
// 相簿、備忘錄：data.js 裡的 photos.photos、notes.notes
(function () {
  const s = files['js/data.js'];
  const ph = findArray(s, 'photos', s.indexOf('photos: {') + 'photos: {'.length);
  const phc = elementComments(s, ph.open, ph.close), list = BEFORE.photos.photos || [];
  if (phc.length !== list.length) throw new Error('相簿照片數對不上');
  groups.push({ app: 'photos', file: 'js/data.js', open: ph.open, close: ph.close, label: '相簿', items: list.map((p, i) => {
    const it = base('photos', { images: [p.image], text: p.caption || '', place: p.place || '', dateISO: parseZhDate(p.date), timeHM: parseZhTime(p.time) });
    it.date = zhDate(it.dateISO); it.time = zhTime(it.timeHM);
    if (p.favorite) it.favorite = true;
    if (p.hidden) it.status = 'private';
    if (p.deleted) { it.status = 'trash'; it.deletedDays = p.deletedDays || 12; }
    setFrom(it, p);
    it.memo = phc[i].comments.join(' / ');
    return { it, orig: p };
  }) });
  const nt = findArray(s, 'notes', s.indexOf('notes: {') + 'notes: {'.length);
  const ntc = elementComments(s, nt.open, nt.close), notes = BEFORE.notes.notes || [];
  if (ntc.length !== notes.length) throw new Error('備忘錄數對不上');
  groups.push({ app: 'notes', file: 'js/data.js', open: nt.open, close: nt.close, label: '備忘錄', items: notes.map((n, i) => {
    const it = base('notes', { text: n.text || '', dateISO: parseZhDate(n.date), timeHM: parseZhTime(n.time) });
    it.date = zhDate(it.dateISO); it.time = zhTime(it.timeHM);
    if (n.pinned) it.pinned = true;
    if (n.locked) { it.status = 'private'; if (n.lockedTitle) it.lockedTitle = n.lockedTitle; }
    setFrom(it, n);
    it.memo = ntc[i].comments.join(' / ');
    return { it, orig: n };
  }) });
})();
// X：data.js 的 x.tweets ＋ 每個劇情檔的 tweets（照載入順序）
(function () {
  const order = ['js/data.js'].concat(storyFiles());
  const all = BEFORE.x.tweets || []; let k = 0;
  order.forEach(f => {
    const s = files[f];
    const from = f === 'js/data.js' ? s.indexOf('  x: {') : 0;
    const a = findArray(s, 'tweets', from);
    if (!a || (f === 'js/data.js' && a.keyAt > s.indexOf('notes: {'))) return;
    const cm = elementComments(s, a.open, a.close);
    const mine = all.slice(k, k + cm.length); k += cm.length;
    groups.push({ app: 'x', file: f, open: a.open, close: a.close, label: 'X（' + f + '）', items: mine.map((t, i) => {
      const it = base('x', { account: t.by, text: t.text || '', images: (t.images || []).slice(), time: t.time || '',
        dateISO: parseZhDate(t.date), timeHM: parseZhTime(t.date),
        comments: (t.replies || []).map(r => ({ by: r.by, text: r.text, time: r.time })) });
      it.date = [zhTime(it.timeHM), slash(it.dateISO)].filter(Boolean).join(' · ');
      if (t.likes != null) it.likes = t.likes;
      if (t.retweets != null) it.reposts = t.retweets;
      setFrom(it, t);
      it.memo = cm[i].comments.join(' / ');
      return { it, orig: t };
    }) });
  });
  if (k !== all.length) throw new Error('X 貼文數對不上：原始碼 ' + k + '、資料 ' + all.length);
})();

/* ---------------- 照 sort-merge 的結果補上 raw，直到和原本一模一樣 ---------------- */
// 比對：欄位順序不算
const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { o[k] = canon(v[k]); return o; }, {}) : v;
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const blankish = v => v === undefined || v === '';
function sortItems() {
  // 順序：IG、X 用 unshift（SORT 清單順序 = 遊戲順序）；相簿、備忘錄用 push（要倒過來）
  const out = [];
  groups.forEach(g => {
    const its = g.items.map(x => x.it);
    (g.app === 'photos' || g.app === 'notes' ? its.slice().reverse() : its).forEach(it => out.push(it));
  });
  return out;
}
function merged(D) {
  const accs = [D.instagram].concat(D.instagram.otherAccounts || [], D.instagram.searchOnlyAccounts || []);
  return { ig: accs.map(a => (a.posts || [])), photos: D.photos.photos || [], notes: D.notes.notes || [], x: D.x.tweets || [] };
}
function emptied() {
  const out = Object.assign({}, files);
  const byFile = {};
  groups.forEach(g => { (byFile[g.file] = byFile[g.file] || []).push(g); });
  Object.keys(byFile).forEach(f => {
    let s = out[f];
    byFile[f].sort((a, b) => b.open - a.open).forEach(g => {
      s = s.slice(0, g.open) + '[]' + s.slice(g.close + 1);
      // 同一行後面加說明
      const eol = s.indexOf('\n', g.open);
      const line = s.slice(g.open, eol);
      if (!/已搬到 SORT/.test(line)) s = s.slice(0, eol) + '   // 已搬到 SORT 管理（js/sort-data.js），請在 SORT 編輯' + s.slice(eol);
    });
    out[f] = s;
  });
  return out;
}
const before = merged(BEFORE);
function diffFix(after) {
  let fixes = 0;
  function fix(orig, got, it) {
    const keys = new Set(Object.keys(orig).concat(Object.keys(got)));
    keys.forEach(k => {
      if (k === 'sort') return;
      if (k === 'comments' || k === 'replies') {
        (orig[k] || []).forEach((c, j) => {
          const g2 = (got[k] || [])[j] || {}, cm = it.comments[j];
          Object.keys(c).concat(Object.keys(g2)).forEach(kk => {
            if (!same(c[kk], g2[kk])) { cm.raw = cm.raw || {}; cm.raw[kk] = c[kk]; fixes++; }
          });
        });
        if (!same((orig[k] || []).length, (got[k] || []).length)) { it.raw = it.raw || {}; it.raw[k] = orig[k]; fixes++; }
        return;
      }
      if (!same(orig[k], got[k])) { it.raw = it.raw || {}; it.raw[k] = orig[k]; fixes++; }
    });
  }
  // IG 照帳號的順序；X 照 groups 的順序接起來
  let igi = 0, xi = 0;
  groups.forEach(g => {
    if (g.app === 'ig') { const arr = after.ig[igi++] || []; g.items.forEach((x, i) => fix(x.orig, arr[i] || {}, x.it)); }
    if (g.app === 'photos') g.items.forEach((x, i) => fix(x.orig, after.photos[i] || {}, x.it));
    if (g.app === 'notes') g.items.forEach((x, i) => fix(x.orig, after.notes[i] || {}, x.it));
    if (g.app === 'x') g.items.forEach(x => fix(x.orig, after.x[xi++] || {}, x.it));
  });
  return fixes;
}
function check() {
  const srcs = emptied();
  const data = '/* 自動產生，不用手動修改：SORT 網頁整理的內容（js/sort-merge.js 會併進遊戲） */\nwindow.SORT_ITEMS = ' + JSON.stringify(sortItems(), null, 1) + ';\n';
  const after = merged(load(srcs, data));
  return { srcs, data, after };
}
let r = check(), fixes = diffFix(r.after), round = 1;
while (fixes && round < 4) { r = check(); fixes = diffFix(r.after); round++; }
// 最後比對：每一筆、每一個欄位（IG 貼文多出來的 sort 不算）
const strip = a => a.map(p => { if (p && typeof p === 'object') { const o = Object.assign({}, p); delete o.sort; return o; } return p; });
const okIG = before.ig.every((arr, i) => same(arr.map(p => (typeof p === 'string' ? { images: [p] } : p)), strip(r.after.ig[i])));
const ok = { ig: okIG, photos: same(before.photos, r.after.photos), notes: same(before.notes, r.after.notes), x: same(before.x, r.after.x) };
console.log('搬移：' + groups.map(g => g.label + ' ' + g.items.length + ' 筆').join('、'));
console.log('比對：' + Object.keys(ok).map(k => k + (ok[k] ? ' ✓' : ' ✗')).join('  '));
if (!Object.values(ok).every(Boolean)) {
  ['photos', 'notes', 'x'].forEach(k => { if (!ok[k]) (before[k]).forEach((o, i) => { if (!same(o, r.after[k][i])) console.log(k, i, JSON.stringify(o).slice(0, 200), '\n   ≠', JSON.stringify(r.after[k][i]).slice(0, 200)); }); });
  console.log('不一樣，沒有寫入任何檔案'); process.exit(1);
}
const old = (() => { try { return read('js/sort-data.js'); } catch (e) { return ''; } })();
if (/\{/.test(old.replace(/\/\*[\s\S]*?\*\//, ''))) { console.log('js/sort-data.js 已經有內容，這個工具只用在第一次搬移；沒有寫入'); process.exit(1); }
if (!WRITE) { console.log('檢查通過（加上 --write 才會寫入）'); process.exit(0); }
Object.keys(r.srcs).forEach(f => { if (r.srcs[f] !== files[f]) fs.writeFileSync(path.join(ROOT, f), r.srcs[f]); });
fs.writeFileSync(path.join(ROOT, 'js/sort-data.js'), r.data);
console.log('已寫入：js/sort-data.js、' + Object.keys(r.srcs).filter(f => r.srcs[f] !== files[f]).join('、'));
