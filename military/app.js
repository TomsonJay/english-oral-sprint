/* ============================================================================
 * 军事理论答案速查系统 —— 检索、高亮、内联校对与备份逻辑（不含模拟考）
 * 兼容旧版存档键：
 *   - mil-search-bm-v1：收藏题号数组
 *   - military_sprint_v1.overrides：我的校对字典（安全合并保留原有其他字段）
 *   - portal_theme：全站统一深浅色主题键
 * ============================================================================ */
'use strict';

const DATA = window.MILITARY_DATA || { Q: [], P: [] };
const Q = Array.isArray(DATA.Q) ? DATA.Q : [];
const P = Array.isArray(DATA.P) ? DATA.P : [];

const $ = (s) => document.querySelector(s);
const input = $('#query');
const names = ['单选题', '多选题', '判断题', '阅读理解'];
const abc = 'ABCDEFGHI';

const BM_KEY = 'mil-search-bm-v1';
const OVERRIDE_KEY = 'military_sprint_v1';
const THEME_KEY = 'portal_theme';

// 内联 SVG 图标路径表
const paths = {
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0m-2 6 6 6',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  star: 'M6 3h12q1 0 1 1v17l-7-5-7 5V4q0-1 1-1Z',
  copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
  close: 'M6 6l12 12M18 6 6 18',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2m0-16-2 2M6 18l-2 2',
  moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
  chev: 'M6 9l6 6 6-6',
  warn: 'M12 3 1.5 21h21L12 3Zm0 6v5m0 3v.1',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z'
};
const ico = (n, w = 18, fill = false) =>
  `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9"><path d="${paths[n]}"/></svg>`;

// 绘制头图等高线背景与固定图标
$('#contours').innerHTML = Array.from(
  { length: 28 },
  (_, i) =>
    `<path transform="translate(${i * 15 - 50} ${-i * 3})" d="M-30-20C155 16 203-30 166 32S22 118 139 143 260 113 275 177 153 236 242 293 358 293 368 415"/>`
).join('');
$('#logo').innerHTML = ico('book', 20);
$('#glass').innerHTML = ico('search', 22);
$('#clear').innerHTML = ico('close');

// 字符串工具与规范化（忽略大小写、全半角与标点差异）
const esc = (t) => String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const norm = (v) => String(v).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const number = (q) => (q.g ? q.g + '-' + (((q.n - 1) % 5) + 1) : String(q.n));
const selected = (q) => [...q.a].map((c) => [c, q.o[abc.indexOf(c)]]);

// 状态变量
const waitTotal = Q.filter((q) => q.wait).length;
let saved = new Set();
let tab = -1;
let book = false;
let waitOnly = false;
let reviewedOnly = false;
let expandAll = false;
let editingId = null;
let limit = 20;
let found = [];
let terms = [];
let toastTimer = null;

// ---------------- 主题管理（与全站 portal_theme 实时互通） ----------------
const sysDark = () => !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
function getPortalTheme() {
  try {
    const p = localStorage.getItem(THEME_KEY);
    if (p === 'dark' || p === 'light') return p;
  } catch (e) {}
  return null;
}
function applyTheme() {
  let theme = getPortalTheme();
  if (!theme) {
    try {
      const old = localStorage.getItem('mil-find-theme');
      if (old === 'dark' || old === 'light') theme = old;
    } catch (e) {}
  }
  const isDark = theme ? theme === 'dark' : sysDark();
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = theme || 'light dark';
  if (theme) document.documentElement.setAttribute('data-theme', theme);
  else document.documentElement.removeAttribute('data-theme');
  document.documentElement.classList.toggle('dark', isDark);
  $('#theme').innerHTML = ico(isDark ? 'sun' : 'moon', 19);
  $('#theme').setAttribute('title', isDark ? '切换为浅色模式' : '切换为深色模式');
}
applyTheme();

// ---------------- 读取收藏与校对存档 ----------------
try {
  const arr = JSON.parse(localStorage.getItem(BM_KEY) || '[]');
  if (Array.isArray(arr)) saved = new Set(arr.filter((n) => Q[n]));
} catch (e) {}

let corrections = {};
function loadCorrections() {
  corrections = {};
  try {
    const m = JSON.parse(localStorage.getItem(OVERRIDE_KEY));
    for (const q of Q) {
      const a = m && m.overrides && m.overrides[q.id];
      if (
        typeof a === 'string' &&
        a.length > 0 &&
        a.length <= (q.multi ? q.o.length : 1) &&
        [...a].every((c) => abc.slice(0, q.o.length).includes(c))
      ) {
        corrections[q.id] = a;
      }
    }
  } catch (e) {}
}
loadCorrections();

// 安全写回 military_sprint_v1.overrides，不丢弃原有其他字段
function saveOverride(id, val) {
  let base = {};
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') base = parsed;
    }
  } catch (e) {}
  if (!base.overrides || typeof base.overrides !== 'object') base.overrides = {};
  if (val) {
    base.overrides[id] = val;
    corrections[id] = val;
  } else {
    delete base.overrides[id];
    delete corrections[id];
  }
  try {
    localStorage.setItem(OVERRIDE_KEY, JSON.stringify(base));
  } catch (e) {
    message('浏览器无法保存校对记录');
  }
}

function saveBookmarks() {
  try {
    localStorage.setItem(BM_KEY, JSON.stringify([...saved]));
  } catch (e) {
    message('当前浏览器仅能临时收藏');
  }
}

window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    loadCorrections();
    applyTheme();
    render(false);
  }
});
window.addEventListener('storage', (e) => {
  if (e.key === THEME_KEY) applyTheme();
  if (e.key === OVERRIDE_KEY) {
    const before = JSON.stringify(corrections);
    loadCorrections();
    if (before !== JSON.stringify(corrections)) render(false);
  }
});

function message(s) {
  clearTimeout(toastTimer);
  const el = $('.toast');
  el.hidden = false;
  el.textContent = s;
  toastTimer = setTimeout(() => { el.hidden = true; }, 2000);
}

// ---------------- 检索索引（包含题干、选项、解析说明、阅读材料） ----------------
const searchIndex = Q.map((q) => ({
  t: norm(q.t),
  opts: q.o.map(norm),
  note: norm(q.note || ''),
  mat: norm(P[q.g - 1] || '')
}));

function parse(raw) {
  let str = raw.normalize('NFKC').trim().toLowerCase();
  let type = -1;
  let num = null;
  const prefix = str.match(/^[【\[]?(单选题?|多选题?|判断题?|阅读(?:理解)?)[】\]]?(?=\s|第|[：:、#\d]|$)[\s:、#]*/);
  if (prefix) {
    type = names.findIndex((x) => x.startsWith(prefix[1]));
    str = str.slice(prefix[0].length);
  }
  const numberMatch = str.match(/^(?:第|#)?\s*(\d{1,3})(?:\s*[-.—至/]\s*(\d{1,2}))?\s*题?[\s.、]*$/);
  if (numberMatch) {
    num = [+numberMatch[1], +numberMatch[2] || 0];
    str = '';
  } else {
    str = str
      .replace(/^(?:第\s*)?\d{1,3}\s*(?:[.、]|题)\s*(?:【[^】]{1,8}】)?\s*/, '')
      .replace(/^[【\[][^】\]]{1,8}[】\]]/, '')
      .replace(/^[a-i][.、]\s*/, '');
  }
  const words = str.split(/\s+/).map(norm).filter(Boolean);
  return {
    type,
    num,
    words,
    all: norm(str),
    plain: type === -1 && /^[\d.-]+$/.test(raw.trim().normalize('NFKC')) ? norm(raw) : ''
  };
}

// 相关性打分：题干 > 选项 > 多词组合 > 阅读材料 > 解析说明
function matchScore(q, query) {
  const { type, num, words, all } = query;
  if (type !== -1 && q.s !== type) return 0;
  const fields = searchIndex[q.id];
  if (num) {
    const exact = num[1]
      ? q.g === num[0] && ((q.n - 1) % 5) + 1 === num[1]
      : q.g && type === 3 && num[0] <= 6
      ? q.g === num[0]
      : q.n === num[0];
    if (exact) return 120;
    if (query.plain && fields.opts.includes(query.plain)) return 70;
    return 0;
  }
  if (!all) return 1;
  if (fields.t === all) return 120;
  if (
    all.length > 5 &&
    fields.t.length > 5 &&
    all.includes(fields.t.slice(0, Math.min(fields.t.length, 16))) &&
    all.includes(fields.t.slice(-Math.min(fields.t.length, 10)))
  ) {
    return 115;
  }
  if (fields.t.includes(all)) return fields.t.startsWith(all) ? 110 : 100;
  if (all.includes(fields.t) && fields.t.length >= 5) return 92;
  if (fields.opts.some((a) => a === all)) return 88;
  if (fields.opts.some((a) => a.includes(all))) return 80;
  const allArr = [fields.t, ...fields.opts, fields.mat, fields.note];
  if (words.length > 1 && words.every((w) => allArr.some((a) => a.includes(w)))) {
    return 50 + Math.min(20, words.filter((w) => fields.t.includes(w)).length);
  }
  if (fields.mat.includes(all)) return 35;
  if (fields.note.includes(all)) return 25;
  return 0;
}

// 关键词高亮（按规范化字符映射回原文本区间，避免破坏原标点）
function highlight(t) {
  if (!terms.length) return esc(t);
  let normalized = '';
  const pos = [];
  for (let i = 0; i < t.length; i++) {
    const z = norm(t[i]);
    normalized += z;
    for (let k = 0; k < z.length; k++) pos.push(i);
  }
  const ranges = [];
  for (const term of terms) {
    let k = 0;
    while (term && (k = normalized.indexOf(term, k)) !== -1) {
      ranges.push([pos[k], pos[k + term.length - 1] + 1]);
      k += term.length;
    }
  }
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  let last = 0;
  let r = '';
  for (const [a, b] of ranges) {
    if (a < last) continue;
    r += esc(t.slice(last, a)) + '<mark>' + esc(t.slice(a, b)) + '</mark>';
    last = b;
  }
  return r + esc(t.slice(last));
}

// 渲染卡片内的「校对答案」编辑面板（单选/判断用 radio，多选用 checkbox）
function renderReviewPanel(q) {
  const cur = corrections[q.id] || q.a;
  const isMulti = !!q.multi;
  const optsHtml = q.o
    .map((o, j) => {
      const ch = abc[j];
      const checked = cur.includes(ch) ? 'checked' : '';
      return `<label class="review-opt">
        <input type="${isMulti ? 'checkbox' : 'radio'}" name="rev-${q.id}" value="${ch}" ${checked} />
        <span><b>${ch}.</b> ${esc(o)}</span>
      </label>`;
    })
    .join('');
  return `<div class="review-panel" data-panel="${q.id}">
    <div class="review-panel-title">${isMulti ? '勾选多个正确选项' : '选择正确答案'}，保存后仅在本机高亮为「我的校对」</div>
    <div class="review-opts">${optsHtml}</div>
    <div class="review-actions">
      <button type="button" class="btn-save" data-save-rev="${q.id}">保存校对</button>
      ${corrections[q.id] ? `<button type="button" class="btn-clear-rev" data-clear-rev="${q.id}">清除校对</button>` : ''}
      <button type="button" class="btn-muted" data-cancel-rev>取消</button>
    </div>
  </div>`;
}

// 渲染单道题卡（不含任何模拟考或练习链接）
function card(q) {
  const i = q.id;
  const isSaved = saved.has(i);
  const label = names[q.s] + ' ' + number(q);
  const local = corrections[i];
  const mine = local
    ? '<div class="mine"><b>我的校对</b>　' + [...local].map((c) => c + '. ' + highlight(q.o[abc.indexOf(c)])).join('　') + '</div>'
    : '';
  const ans = selected(q).map(([c, t]) => `<span class="line"><em>${c}</em><span>${highlight(t)}</span></span>`).join('');
  const opts = q.o.map((o, j) => `<div class="opt ${q.a.includes(abc[j]) ? 'chosen' : ''}"><b>${abc[j]}.</b><span>${highlight(o)}</span></div>`).join('');
  const mat = q.g ? `<div class="material"><b>材料 ${q.g}</b>\n${highlight(P[q.g - 1])}</div>` : '';
  const ref = q.ref ? ` <a href="${esc(q.ref[1])}" rel="noopener noreferrer" target="_blank">${esc(q.ref[0])}</a>` : '';
  const note = q.note || ref ? `<div class="note">${highlight(q.note || '')}${ref}</div>` : '';

  // 命中解析、选项或阅读材料时自动展开详情，避免用户以为没搜到
  const fields = searchIndex[i];
  const autoOpen =
    expandAll ||
    (terms.length > 0 &&
      terms.some(
        (w) =>
          (fields.mat.includes(w) || fields.note.includes(w) || fields.opts.some((o) => o.includes(w))) &&
          !fields.t.includes(w)
      ));

  return `<article data-id="${i}" class="${q.wait ? 'uncertain' : ''}">
    <div class="meta">
      <div class="row">
        <span class="tag">${label}</span>
        ${q.wait ? '<span class="warn">待核对</span>' : ''}
        ${local ? '<span class="tag-reviewed">已校对</span>' : ''}
        <a class="page" href="./military-reference.pdf#page=${q.page}" target="_blank" rel="noopener" aria-label="查看 PDF 第 ${q.page} 页">PDF 第 ${q.page} 页</a>
      </div>
      <div class="actions">
        <button type="button" data-edit="${i}" aria-expanded="${editingId === i}" title="内联校对答案">${ico('edit', 16)}<span class="action-label">校对答案</span></button>
        <button type="button" data-copy="${i}" aria-label="复制${label}答案" title="复制答案">${ico('copy', 16)}<span class="action-label">复制答案</span></button>
        <button type="button" data-star="${i}" aria-label="${isSaved ? '取消收藏' : '收藏'}${label}" aria-pressed="${isSaved}" title="${isSaved ? '取消收藏' : '收藏'}">${ico('star', 18, isSaved)}</button>
      </div>
    </div>
    <h2>${highlight(q.t)}</h2>
    <div class="answer"><span>${q.wait ? '暂定答案' : '参考答案'}${q.multi ? ' · ' + q.a : ''}</span><strong>${ans}</strong></div>
    ${mine}
    ${editingId === i ? renderReviewPanel(q) : ''}
    <details ${autoOpen ? 'open' : ''}>
      <summary>${ico('chev', 16)}${q.g ? '阅读材料与选项' : '全部选项'}${note ? '与说明' : ''}</summary>
      ${mat}
      <div class="options">${opts}</div>
      ${note}
    </details>
  </article>`;
}

function updateButtons() {
  $('#stars').innerHTML = ico('star', 17, book) + '收藏 ' + saved.size;
  $('#stars').setAttribute('aria-pressed', book);
  // 全部题目已对齐官方标准答案时（waitTotal === 0），隐藏冗余的“待核对”筛选按钮
  $('#pending').hidden = waitTotal === 0;
  if (waitTotal === 0) waitOnly = false;
  $('#pending').innerHTML = ico('warn', 16) + (waitOnly ? '已筛待核对' : '只看待核对') + ' ' + waitTotal;
  $('#pending').setAttribute('aria-pressed', waitOnly);
  const revCount = Object.keys(corrections).length;
  $('#reviewed').innerHTML = ico('edit', 15) + (reviewedOnly ? '已筛校对' : '已校对') + ' ' + revCount;
  $('#reviewed').setAttribute('aria-pressed', reviewedOnly);
  $('#toggleAll').textContent = expandAll ? '收起全部选项' : '展开全部选项';
}

function render(reset = true) {
  if (reset) limit = 20;
  $('#clear').hidden = !input.value;
  updateButtons();
  const query = parse(input.value);
  terms = [...new Set(query.plain ? [query.plain] : query.words)].slice(0, 20);
  const scored = Q.filter(
    (q) => (!book || saved.has(q.id)) && (!waitOnly || q.wait) && (!reviewedOnly || !!corrections[q.id])
  )
    .map((q) => [q, matchScore(q, query)])
    .filter((x) => x[1])
    .sort((a, b) => b[1] - a[1])
    .map((x) => x[0]);

  const filters = ['全部', ...names];
  $('.tabs').innerHTML = filters
    .map(
      (name, i) =>
        `<button type="button" data-tab="${i - 1}" aria-pressed="${tab === i - 1}">${name}<small>${i ? scored.filter((q) => q.s === i - 1).length : scored.length}</small></button>`
    )
    .join('');

  found = scored.filter((q) => tab < 0 || q.s === tab);
  const headingLabel = book
    ? '我的收藏'
    : input.value.trim()
    ? '搜索结果'
    : reviewedOnly
    ? '已校对题目'
    : waitOnly
    ? '待核对题目'
    : filters[tab + 1] + (tab < 0 ? '题目' : '');
  $('#count').innerHTML = headingLabel + '　<b>' + found.length + '</b> 题';

  const empty = book && !saved.size
    ? ['还没有收藏', '点题目右上角的书签，下次可以直接查看。']
    : reviewedOnly && !Object.keys(corrections).length
    ? ['还没有校对记录', '点击任意题卡上的「校对答案」即可记录你的核对结果。']
    : scored.length
    ? ['当前题型没有匹配项', '请切换到其他题型。']
    : ['没有找到相关题目', '试着缩短关键词，或用空格分隔两个词。'];

  $('#list').innerHTML = found.length
    ? found.slice(0, limit).map(card).join('')
    : `<div class="empty"><h2>${empty[0]}</h2><p>${empty[1]}</p><button type="button" class="primary" data-reset>${scored.length ? '搜索全部题型' : '查看全部题目'}</button></div>`;
  $('#more').hidden = found.length <= limit;
  $('#more').textContent = '加载更多（剩余 ' + Math.max(0, found.length - limit) + ' 题）';
}

async function copyCard(i) {
  const q = Q[i];
  const str = `${names[q.s]} ${number(q)}　${q.t}\n${q.wait ? '暂定答案（待核对）' : '参考答案'}　${selected(q).map(([c, v]) => c + '. ' + v).join('　')}${
    corrections[i] ? '\n我的校对　' + [...corrections[i]].map((c) => c + '. ' + q.o[abc.indexOf(c)]).join('　') : ''
  }`;
  try {
    await navigator.clipboard.writeText(str);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0';
    document.body.append(ta);
    ta.select();
    let done = false;
    try { done = document.execCommand('copy'); } catch (err) {}
    ta.remove();
    if (!done) {
      prompt('请复制题目与答案', str);
      return;
    }
  }
  message('已复制题目和答案');
}

function search() {
  if (parse(input.value).type !== -1) tab = -1;
  render();
}

// 事件绑定
input.addEventListener('input', search);
$('form').onsubmit = (e) => {
  e.preventDefault();
  input.blur();
  search();
};
$('#clear').onclick = () => {
  input.value = '';
  render();
  input.focus();
};
$('#theme').onclick = () => {
  const curPortal = getPortalTheme();
  const isDarkNow = curPortal ? curPortal === 'dark' : document.documentElement.classList.contains('dark');
  const next = isDarkNow ? 'light' : 'dark';
  const sysPref = sysDark() ? 'dark' : 'light';
  try {
    if (next === sysPref) localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, next);
    localStorage.setItem('mil-find-theme', next);
  } catch (e) {}
  applyTheme();
};
$('#more').onclick = () => {
  const old = limit;
  limit += 30;
  $('#list').insertAdjacentHTML('beforeend', found.slice(old, limit).map(card).join(''));
  $('#more').hidden = found.length <= limit;
  $('#more').textContent = '加载更多（剩余 ' + Math.max(0, found.length - limit) + ' 题）';
};
$('#pending').onclick = () => {
  waitOnly = !waitOnly;
  if (waitOnly) reviewedOnly = false;
  render();
};
$('#reviewed').onclick = () => {
  reviewedOnly = !reviewedOnly;
  if (reviewedOnly) waitOnly = false;
  render();
};
$('#stars').onclick = () => {
  book = !book;
  waitOnly = false;
  reviewedOnly = false;
  tab = -1;
  input.value = '';
  render();
};
$('#toggleAll').onclick = () => {
  expandAll = !expandAll;
  updateButtons();
  document.querySelectorAll('#list details').forEach((d) => { d.open = expandAll; });
};

// 导出 / 导入收藏与校对备份
$('#exportData').onclick = () => {
  const payload = { v: 'mil-search-backup-v1', bookmarks: [...saved], overrides: corrections };
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  link.download = '军事理论-收藏与校对备份.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  message('已导出收藏与校对备份');
};
$('#importData').onclick = () => $('#importFile').click();
$('#importFile').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || (!Array.isArray(data.bookmarks) && typeof data.overrides !== 'object')) throw Error('bad format');
    if (!confirm('导入会合并备份中的收藏与校对记录，确定继续吗？')) return;
    if (Array.isArray(data.bookmarks)) {
      data.bookmarks.forEach((n) => { if (Q[n]) saved.add(n); });
      saveBookmarks();
    }
    if (data.overrides && typeof data.overrides === 'object') {
      for (const [k, v] of Object.entries(data.overrides)) {
        const id = Number(k);
        const q = Q[id];
        if (
          q &&
          typeof v === 'string' &&
          v.length > 0 &&
          v.length <= (q.multi ? q.o.length : 1) &&
          [...v].every((c) => abc.slice(0, q.o.length).includes(c))
        ) {
          saveOverride(id, [...new Set([...v])].sort().join(''));
        }
      }
    }
    render(false);
    message('已导入备份');
  } catch (err) {
    message('导入失败，请选择有效的备份 JSON 文件');
  }
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.closest('.examples')) {
    input.value = b.textContent;
    tab = -1;
    book = waitOnly = reviewedOnly = false;
    render();
  } else if (b.hasAttribute('data-tab')) {
    tab = +b.dataset.tab;
    render();
  } else if (b.hasAttribute('data-reset')) {
    if (b.textContent !== '搜索全部题型') {
      input.value = '';
      waitOnly = book = reviewedOnly = false;
    }
    tab = -1;
    render();
  } else if (b.hasAttribute('data-copy')) {
    copyCard(+b.dataset.copy);
  } else if (b.hasAttribute('data-star')) {
    const i = +b.dataset.star;
    if (saved.has(i)) saved.delete(i);
    else saved.add(i);
    saveBookmarks();
    if (book) render(false);
    else {
      b.innerHTML = ico('star', 18, saved.has(i));
      b.title = saved.has(i) ? '取消收藏' : '收藏';
      b.setAttribute('aria-label', b.title + names[Q[i].s] + ' ' + number(Q[i]));
      b.setAttribute('aria-pressed', saved.has(i));
      updateButtons();
    }
  } else if (b.hasAttribute('data-edit')) {
    const i = +b.dataset.edit;
    editingId = editingId === i ? null : i;
    render(false);
  } else if (b.hasAttribute('data-cancel-rev')) {
    editingId = null;
    render(false);
  } else if (b.hasAttribute('data-save-rev')) {
    const i = +b.dataset.saveRev;
    const panel = document.querySelector(`[data-panel="${i}"]`);
    if (!panel) return;
    const picked = [...panel.querySelectorAll('input:checked')].map((el) => el.value).sort().join('');
    if (!picked) {
      message('请至少选择一个选项');
      return;
    }
    saveOverride(i, picked);
    editingId = null;
    render(false);
    message('已保存校对：' + picked);
  } else if (b.hasAttribute('data-clear-rev')) {
    const i = +b.dataset.clearRev;
    saveOverride(i, '');
    editingId = null;
    render(false);
    message('已清除校对');
  }
});

window.addEventListener('scroll', () => { $('#toTop').hidden = scrollY < 300; }, { passive: true });
$('#toTop').onclick = () => { scrollTo(0, 0); input.focus(); };

// 快捷键（IME 安全：拦截 isComposing 与 Safari keyCode === 229，避开表单元素）
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key === 'Escape' && document.activeElement === input) {
    $('#clear').click();
    return;
  }
  const tag = document.activeElement ? document.activeElement.tagName : '';
  if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) {
    e.preventDefault();
    scrollTo(0, 0);
    input.focus();
  }
});

// 支持 URL ?q= 参数直达搜索
input.value = (new URLSearchParams(location.search).get('q') || '').slice(0, 500);
render();
