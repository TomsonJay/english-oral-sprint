/* ============================================================================
 * 大学生思想文化素养冲刺台 —— 交互与本地存档逻辑（纯原生零外链）
 * 兼容旧版存档键 culture_sprint_v1 (v: 'culture1')，并同步全站主题键 portal_theme
 * ============================================================================ */
'use strict';

// 从纯静态 data.js 读取 567 道题库
const Q = Array.isArray(window.CULTURE_Q) ? window.CULTURE_Q : [];
const $ = (s) => document.querySelector(s);
const main = $('#main');
const dlg = $('#dialog');

const KEY = 'culture_sprint_v1';
const THEME_KEY = 'portal_theme';
const AB = 'ABCDEFGHI';
const types = ['单选题', '填空题', '简答题'];

// 内联 SVG 图标路径表（零图标字体外链）
const icons = {
  home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3z',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  wrong: 'M5 4a2 2 0 0 1 2-2h12v20H7a2 2 0 0 1-2-2zM5 19q0-2 2-2h12M10 7l5 5m0-5-5 5',
  target: 'M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5m0 5 9-9m-4 0v4h4',
  radio: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  multi: 'M3 6l2 2 4-5M3 16l2 2 4-5M13 6h8M13 16h8',
  moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2m0-16-2 2M6 18l-2 2',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  copy: 'M9 9h12v12H9zM15 5V3H3v12h2'
};

const icon = (k, w = 18) =>
  `<svg width="${w}" height="${w}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[k]}"/></svg>`;

// 总览 Hero 背景装饰插画（纯内联 SVG）
const art = `<svg class="art" viewBox="0 0 480 230" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
<defs><linearGradient id="cover" x2="1" y2="1"><stop stop-color="#ffe4a8"/><stop offset="1" stop-color="#c78e4f"/></linearGradient><linearGradient id="page"><stop stop-color="#f5ddb7"/><stop offset="1" stop-color="#fff9e9"/></linearGradient></defs>
<g fill="none" stroke="#b3d1dd" opacity=".22">${Array.from({ length: 12 }, (_, i) => '<circle cx="327" cy="125" r="' + (88 + 9 * i) + '"/>').join('')}</g>
<circle cx="350" cy="81" r="49" fill="#fad696"/>
<path d="M215 118l55-39 34 24 44-47 57 60 26-7 49 30v54H215z" fill="#668c95"/>
<path d="M200 130l50-31 41 21 31-23 21 12 48-34 89 55v74H200z" fill="#39606c"/>
<path d="M187 139l54-31 58 31 77-30 40 11 64-26v136H187z" fill="#214652"/>
<g stroke="#ffd795" stroke-width="2" fill="none"><path d="M231 69q8-3 14 4 4-10 13-10m-2-15q7-2 10 3 3-7 11-7m118 2q8 0 11 5 4-7 10-7"/></g>
<g transform="translate(208 101)"><path d="M0 17Q50 7 109 29Q163 6 218 17L236 89Q165 82 109 103Q44 82-18 89Z" fill="url(#cover)"/>
<path d="M0 11Q51 2 109 26Q163 2 218 11L229 82Q166 73 109 98Q54 75-10 82Z" fill="#cfb68f"/>
<path d="M6 0Q65-6 109 26V96Q68 68-5 77Z" fill="url(#page)"/>
<path d="M212 0Q153-6 109 26V96Q150 68 223 77Z" fill="#fff4da"/>
<g fill="none" stroke="#c8ad82" stroke-width="1.6">${[0, 1, 2, 3, 4].map((i) => '<path transform="translate(0 ' + i * 10 + ')" d="M20 15Q63 13 94 33M124 33Q163 11 200 15"/>').join('')}</g>
<path d="M145 11q8-3 14-4l9 93-8-6-7 9Z" fill="#b64d3d"/></g></svg>`;

// 基础安全转义与小工具（所有按钮明确加 type="button"，避免隐式表单提交）
const esc = (x) => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const btn = (a, l, c = 'btn', dis = false) =>
  `<button type="button" data-do="${a}" class="${c}" ${dis ? 'disabled' : ''}>${l}</button>`;
const small = (a, l) => btn(a, l, 'btn btn-sm');
const prime = (a, l, dis) => btn(a, l, 'btn btn-primary', dis);
const plain = (a, l) => btn(a, l, 'plain');
const badge = (text, col = 'primary') => `<span class="badge badge-${col}">${text}</span>`;
const percent = (x, n) => Math.round((x * 100) / (n || 1));
const track = (x, n) => `<div class="track"><i style="width:${percent(x, n)}%"></i></div>`;

// 系统主题检测与全站 portal_theme 同步
const sysDark = () => !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
function getPortalTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch (e) {}
  return null;
}
function applyPortalTheme(theme) {
  const effective = theme === 'dark' || theme === 'light' ? theme : null;
  const isDark = effective ? effective === 'dark' : sysDark();
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = effective || 'light dark';
  // 始终显式写入实际生效的 data-theme，确保系统深色模式下与 CSS color-scheme 一致
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  return isDark;
}

const ids = Q.map((q) => q.id);
const labels = [...types, '全部题目', '错题本', '我的收藏', '未练习', '随机练习'];
const MAX_HISTORY = 20;
const fresh = () => ({
  v: 'culture1',
  answers: {},
  stars: {},
  draft: {},
  theme: getPortalTheme() || (sysDark() ? 'dark' : 'light'),
  last: null,
  exam: null,
  result: null,
  history: []
});

let db = fresh();
let screen = 'home';
let run = null;
let checked = false;
let reveal = false;
let redoMode = false; // 标记用户主动点击了「重做本题」
let recFilter = 'all'; // 答题记录筛选：all / ok / bad / s0 / s1 / s2
let recLimit = 50;     // 答题记录分页条数上限
let timerId = null;

const title = (q) => types[q.s] + ' ' + q.n;
const norm = (v) => String(v).normalize('NFKC').replace(/[\s，,。、“”‘’"'.！？?!；;：:]/g, '').toLowerCase();

// 增强版填空题匹配：兼容全角/半角括号、斜杠备选以及去除括号备注后的主体表达
function blankCandidates(q) {
  const raw = String(q.a || '');
  const list = [raw];
  // 去掉括号内容保留主体，例如 "无功利性（无利害性）" -> "无功利性"
  const stripped = raw.replace(/[（(][^）)]*[）)]/g, '').trim();
  if (stripped) list.push(stripped);
  // 按全/半角括号、冒号、斜杠拆分备选答案
  for (const part of raw.split(/[（）()：/]/)) {
    if (part.trim()) list.push(part.trim());
  }
  // 原题 #53 特例：允许阿拉伯数字 "5000" 等价 "五千"
  if (q.s === 1 && q.n === 53) list.push('5000');
  return list;
}

const match = (q, v) =>
  q.s === 0
    ? q.a === v
    : blankCandidates(q).some((cand) => norm(cand) && norm(cand) === norm(v));

const valid = (q, v) =>
  typeof v === 'string' && (q.s === 0 ? /^[A-D]$/.test(v) : v.length <= (q.s === 1 ? 200 : 5000));
const scoreOK = (x) => Number.isInteger(x) && x >= 0 && x <= 10;
const state = (i) => (!db.answers[i] ? '' : db.answers[i].ok ? 'good' : 'bad');

// 校验并还原单个模考卷对象（兼容保留 id 与交卷时间戳 at）
function restoreExamObj(x, isResult, strict) {
  if (!x || typeof x !== 'object') return null;
  const okExam =
    Array.isArray(x.list) &&
    x.list.length === 53 &&
    new Set(x.list).size === 53 &&
    x.list.every((i, j) => ids.includes(i) && Q[i].s === (j < 40 ? 0 : j < 50 ? 1 : 2)) &&
    Number.isInteger(x.pos) &&
    x.pos >= 0 &&
    x.pos < 53 &&
    Number.isFinite(x.end);
  if (!okExam) {
    if (strict) throw Error('bad exam');
    return null;
  }
  const y = { list: x.list, pos: x.pos, end: x.end, picks: {}, points: {}, accept: {} };
  if (isResult) {
    if (typeof x.id === 'string' && x.id) y.id = x.id;
    if (Number.isFinite(x.at) && x.at > 0) y.at = x.at;
  }
  for (const i of x.list) {
    if (x.picks && x.picks[i] != null) {
      if (valid(Q[i], x.picks[i])) y.picks[i] = x.picks[i];
      else if (strict) throw Error('bad pick');
    }
    if (isResult && Q[i].s === 2 && x.points && scoreOK(x.points[i])) y.points[i] = x.points[i];
    if (isResult && Q[i].s === 1 && x.accept && x.accept[i] === true && y.picks[i]) y.accept[i] = true;
  }
  return y;
}

// 还原本地存档或导入的 JSON 进度：
// - strict=true（手动导入 JSON）：严格校验，出错直接抛异常提示
// - strict=false（启动读取 localStorage）：单条字段异常仅跳过该条，绝不整库清零
function restore(d, strict = true) {
  if (!d || d.v !== 'culture1') throw Error('invalid version');
  const data = fresh();
  for (const k of ['answers', 'stars', 'draft']) {
    if (!d[k] || typeof d[k] !== 'object') continue;
    for (const [id, x] of Object.entries(d[k])) {
      const badId = !ids.includes(+id) || String(+id) !== id;
      if (badId) {
        if (strict) throw Error('bad id');
        continue;
      }
      const q = Q[id];
      if (k === 'stars') {
        if (x !== true) {
          if (strict) throw Error('bad star');
          continue;
        }
        data.stars[id] = true;
      } else if (k === 'draft') {
        if (!valid(q, x)) {
          if (strict) throw Error('bad draft');
          continue;
        }
        data.draft[id] = x;
      } else {
        const okAns = x && valid(q, x.v) && typeof x.ok === 'boolean' && (q.s !== 2 || scoreOK(x.points));
        if (!okAns) {
          if (strict) throw Error('bad answer');
          continue;
        }
        const entry = { v: x.v, ok: x.ok, points: q.s === 2 ? x.points : Number(x.ok) };
        // 向下兼容保留作答时间戳 at（旧存档无该字段时自动省略）
        if (Number.isFinite(x.at) && x.at > 0) entry.at = x.at;
        data.answers[id] = entry;
      }
    }
  }
  if (['dark', 'light'].includes(d.theme)) data.theme = d.theme;
  if (ids.includes(d.last)) data.last = d.last;
  if (d.exam) data.exam = restoreExamObj(d.exam, false, strict);
  if (d.result) data.result = restoreExamObj(d.result, true, strict);
  if (Array.isArray(d.history)) {
    data.history = d.history
      .map((item) => restoreExamObj(item, true, false))
      .filter(Boolean)
      .slice(0, MAX_HISTORY);
  }
  // 兼容旧版存档：有 result 但还没有 history 时自动补成 1 条历史
  if (!data.history.length && data.result) {
    data.history.push(data.result);
  }
  return data;
}

// 从 localStorage 读取并容错还原进度（供启动、跨标签页同步与 bfcache 恢复复用）
function loadFromStorage() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      db = restore(JSON.parse(raw), false);
    } else {
      db = fresh();
    }
  } catch (e) {
    // 仅在整段 JSON 都损坏不可解析时才回退空库，避免覆盖正常缓存
    db = fresh();
  }
  const initPortal = getPortalTheme();
  if (initPortal) db.theme = initPortal;
}

loadFromStorage();

function pool(k) {
  return ids.filter((i) =>
    k <= 2 ? Q[i].s === k : k === 4 ? state(i) === 'bad' : k === 5 ? db.stars[i] : k === 6 ? !db.answers[i] : true
  );
}

function shuffle(l) {
  const a = [...l];
  for (let j = a.length - 1; j > 0; j--) {
    const k = Math.floor(Math.random() * (j + 1));
    [a[k], a[j]] = [a[j], a[k]];
  }
  return a;
}

const stats = () => ({
  done: Object.keys(db.answers).length,
  wrong: pool(4).length,
  ok: ids.filter((i) => state(i) === 'good').length
});

function toast(msg) {
  clearTimeout(timerId);
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  timerId = setTimeout(() => { el.hidden = true; }, 2200);
}

function save() {
  db.stats = stats();
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (e) {
    toast('浏览器无法保存，请导出备份。');
  }
}

// 渲染顶栏与底栏（关键修复：只选中 .desktop-nav 和 .mobile，绝不覆盖上方 .portal-links）
function header() {
  const portalPref = getPortalTheme();
  const isDark = applyPortalTheme(portalPref || db.theme);
  $('#logo').innerHTML = icon('book', 22);
  $('#theme').innerHTML = icon(isDark ? 'sun' : 'moon', 20);
  $('#theme').setAttribute('title', isDark ? '切换为浅色模式' : '切换为深色模式');
  $('#count').textContent = `已练 ${stats().done}/567`;
  const tab = screen === 'study' && run && run.k === 4 ? 'wrong' : ['test', 'result'].includes(screen) ? 'mock' : screen;
  const nav = [
    ['home', 'home', '总览'],
    ['study', 'book', '专项练习'],
    ['wrong', 'wrong', '错题本'],
    ['mock', 'target', '模拟考场']
  ]
    .map(([a, ic, t]) => btn(a, icon(ic) + t, 'nav-tab ' + (tab === a ? 'is-active' : '')))
    .join('');
  document.querySelectorAll('.desktop-nav, .mobile').forEach((el) => { el.innerHTML = nav; });
}

// 跨标签页同步全站深浅色主题与思想文化素养答题记录
window.addEventListener('storage', (e) => {
  if (e.key === THEME_KEY) {
    const p = getPortalTheme();
    db.theme = p || (sysDark() ? 'dark' : 'light');
    header();
  } else if (e.key === KEY) {
    loadFromStorage();
    render(false);
  }
});

// 浏览器后退或 bfcache 恢复时重新读取最新本地存档并刷新视图
window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    loadFromStorage();
    render(false);
  }
});

// 格式化时间戳为可读日期时间（旧数据无 at 时返回空串）
function formatDateTime(ts) {
  if (!Number.isFinite(ts) || ts <= 0) return '';
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// 截断长文本用于记录列表摘要展示
function truncateText(text, maxLen = 70) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return s.length > maxLen ? s.slice(0, maxLen) + '…' : s;
}

// 生成单条作答记录的简洁摘要文案（供「重做提示条」与「答题记录列表」复用）
function formatUserAnswer(q, rec) {
  if (!rec) return '';
  if (q.s === 0) return `选 ${rec.v}`;
  const raw = String(rec.v || '').trim();
  if (q.s === 1) return raw ? `「${truncateText(raw, 40)}」` : '（未填写）';
  return raw ? `自评 ${rec.points}/10 分 · ${truncateText(raw, 46)}` : `自评 ${rec.points}/10 分`;
}

// 格式化参考答案：先 HTML 转义防止 XSS，再把简答题的 "（3分）" / "(3分)" 高亮为徽章
function keyText(q) {
  if (q.s === 0) return q.a + '　' + esc(q.o[AB.indexOf(q.a)]);
  const escaped = esc(q.a);
  if (q.s === 2) {
    return escaped.replace(/[（(]\s*(\d+(?:\.\d+)?\s*分)\s*[）)]/g, '<span class="pt-tag">$1</span>');
  }
  return escaped;
}

// 高亮搜索结果中的关键词（纯文本转义后再包裹 <mark>）
function highlightText(text, query) {
  const safe = esc(text);
  const q = query.trim();
  if (!q) return safe;
  const escapedQ = esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return safe.replace(new RegExp(escapedQ, 'gi'), (m) => `<mark>${m}</mark>`);
}

// 复制文本（兼容非 HTTPS 与 file:// 场景）
async function copyText(str, okMsg) {
  try {
    await navigator.clipboard.writeText(str);
    toast(okMsg);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) {}
    ta.remove();
    if (ok) toast(okMsg);
    else prompt('请手动复制以下内容：', str);
  }
}

// 简答题快捷自评分数芯片 + 原生下拉框（方便手机单手快速打分）
function gradeControl(i, val) {
  const chips = [0, 4, 6, 8, 10]
    .map(
      (n) =>
        `<button type="button" class="score-chip ${val === n ? 'is-active' : ''}" data-do="score:${i}:${n}">${n} 分</button>`
    )
    .join('');
  return `<div class="score-box">
    <div class="score-chips" role="group" aria-label="快捷自评得分">
      <span class="muted">快捷打分：</span>${chips}
    </div>
    <label class="inline">精确得分
      <select data-score="${i}" aria-label="简答题 ${Q[i].n} 自评得分">
        <option value="">请选择</option>
        ${Array.from({ length: 11 }, (_, j) => `<option ${val === j ? 'selected' : ''} value="${j}">${j} 分</option>`).join('')}
      </select>
    </label>
  </div>`;
}

// 总览首页
function home() {
  const { done, wrong } = stats();
  return `<section class="hero card">${art}
    <div class="kicker">期末复习　/　思想文化素养</div>
    <h1>${done === 567 ? '已练完全部题目' : done ? '继续上次的练习' : '大学生思想文化素养'}</h1>
    <p>${done ? `已练 ${done} 道 · 还有 ${567 - done} 道未练` : '单选 405 题 · 填空 135 题 · 简答 27 题'}</p>
    <div class="tools">${btn('resume', (done ? '继续练习' : '开始练习') + icon('arrow'), 'btn start')}${btn('mock', db.exam ? '继续模考' : '80 分模考', 'btn alt')}</div>
  </section>
  <section class="card nums">${[
    ['records', done, '已练习', ''],
    ['set:6', 567 - done, '未练习', ''],
    ['set:4', wrong, '待巩固', 'red'],
    ['set:5', pool(5).length, '已收藏', 'gold']
  ].map(([act, n, t, c]) => btn(act, `<strong class="${c}">${n}</strong><span>${t}</span>`, 'stat')).join('')}</section>
  <div class="between heading"><h2>专项练习</h2><div class="tools">${plain('set:7', '随机刷题')}${plain('browse', '题号与全文检索　›')}</div></div>
  <section class="routes">${types.map((t, k) => {
    const l = pool(k);
    const n = l.filter((i) => db.answers[i]).length;
    return btn(
      'set:' + k,
      `<div class="between"><div class="row"><div class="round">${icon(['radio', 'multi', 'book'][k], 25)}</div><div><b>${t}</b><div class="muted">${['40 题 × 1 分 · 点选即判', '10 题 × 1 分 · 默写核对', '3 题 × 10 分 · 要点高亮自评'][k]}</div></div></div>${icon('arrow')}</div>${track(n, l.length)}<div class="between muted"><span>已练 ${n} / ${l.length}</span><span>${percent(n, l.length)}%</span></div>`,
      'route card'
    );
  }).join('')}
  <div class="card route reserved"><div class="row"><div class="round">${icon('book', 24)}</div><div><b>材料题</b><div class="muted">1 题 × 20 分 · 暂留空</div></div></div><div class="muted" style="margin-top:10px">暂未收录 · 模考按 80 分计</div></div></section>
  <div class="between heading"><h2>复习工具</h2>${done > 0 || (db.history && db.history.length) ? plain('records', `答题记录 (${done})　›`) : db.result ? plain('result', '上次答卷　›') : ''}</div>
  <section class="card">
    <div class="tools">${small('records', '答题记录')}${small('export', '导出进度')}${small('import', '导入进度')}${small('set:2', '简答背诵')}${btn('resetAll', '重置本地进度', 'btn btn-sm btn-danger')}</div>
  </section>`;
}

function begin(k, id, custom) {
  const list = custom || (k === 7 ? shuffle(ids) : pool(k));
  let pos = list.indexOf(id);
  if (pos < 0 && k < 4) pos = list.findIndex((i) => !db.answers[i]);
  run = { k, list, pos: Math.max(0, pos) };
  screen = 'study';
  if (list.length) jump(run.pos);
  else render();
}

const current = () => (screen === 'test' ? db.exam : run);
const here = () => current().list[current().pos];

function jump(pos, opts = {}) {
  const session = current();
  if (!session || pos < 0 || pos >= session.list.length) return;
  session.pos = pos;
  const qid = session.list[pos];
  // 核心修复：非错题/重练模式下切回已做题且没有未提交草稿时，自动还原上次作答与解析
  const shouldRestore =
    screen === 'study' &&
    !opts.redo &&
    session.k !== 4 &&
    session.k !== 8 &&
    !db.draft[qid] &&
    Boolean(db.answers[qid]);
  if (shouldRestore) {
    checked = true;
    reveal = false;
    redoMode = false;
  } else {
    checked = false;
    reveal = false;
    redoMode = Boolean(opts.redo);
  }
  if (screen === 'study') db.last = qid;
  save();
  render();
}

function options(q, v, done) {
  return q.o
    .map((o, j) => {
      const ch = AB[j];
      const on = v === ch;
      const right = q.a === ch;
      let style = on ? 'on' : '';
      let mark = on ? '✓' : '';
      if (done) {
        style = right ? 'good' : on ? 'bad' : '';
        mark = right ? '✓' : on ? '✕' : '';
      }
      return `<button type="button" class="opt ${style}" data-do="pick:${ch}" aria-pressed="${on}" ${done ? 'disabled' : ''}><b>${ch}</b><span>${esc(o)}</span><span class="mark">${mark}</span></button>`;
    })
    .join('');
}

function question() {
  const exam = screen === 'test';
  const session = current();
  const { list, pos, k } = session;
  if (!list.length) {
    return `<div class="card"><h2>${labels[k]}</h2><p class="note">${({
      4: '还没有错题。客观题答错或简答自评未满分，会进入错题本。重练满分后自动移出。',
      5: '还没有收藏。点击题目右上方的星标即可收藏。',
      6: '全部题目都练过了！'
    })[k]}</p>${prime('home', '返回总览')}</div>`;
  }
  const i = list[pos];
  const q = Q[i];
  const done = !exam && checked;
  const v = (exam ? session.picks[i] : done && !reveal ? (db.answers[i] ? db.answers[i].v : '') : db.draft[i]) || '';
  const record = db.answers[i];
  const head = exam
    ? `<div class="row"><b>模拟考场</b><span class="timer" id="timer"></span></div>`
    : `<select aria-label="练习范围" id="range">${[...labels, ...(k === 8 ? ['模考重练'] : [])]
        .map((t, j) => `<option value="${j}" ${k === j ? 'selected' : ''}>${t} · ${j === 8 ? list.length : pool(j).length} 题</option>`)
        .join('')}</select>`;
  const point = q.s === 2 ? 10 : 1;
  const field =
    q.s === 0
      ? options(q, v, done)
      : q.s === 1
      ? `<input id="response" autocomplete="off" maxlength="200" aria-label="填空题答案" placeholder="请输入答案（回车提交，再按回车下一题）" value="${esc(v)}" ${done ? 'readonly' : ''}>`
      : `<textarea id="response" maxlength="5000" rows="7" aria-label="简答题答案" placeholder="${exam ? '请分点写下你的答案，输入时自动保存。' : '写下答题要点，或先在心中背诵，再展开参考答案。'}" ${done ? 'readonly' : ''}>${esc(v)}</textarea>`;

  let feedback = '';
  if (done) {
    const tag =
      q.s === 2
        ? reveal
          ? '请对照要点自评'
          : '自评 ' + record.points + ' / 10 分'
        : reveal
        ? '查看答案'
        : record.ok
        ? '回答正确'
        : '回答错误';
    feedback = `<div class="feedback" role="status">
      <div class="between">
        <div class="tools">${badge(tag, reveal ? 'primary' : record.ok ? 'green' : 'coral')}<b>参考答案</b></div>
        ${q.s === 2 ? btn('copyans:' + i, icon('copy', 15) + '复制答案', 'btn btn-sm') : ''}
      </div>
      <div class="answer">${keyText(q)}</div>
      ${
        q.s === 2
          ? `<div class="foot">${gradeControl(i, reveal ? undefined : record.points)}<p class="muted" style="margin-top:8px">自评不足 10 分的题目会收进错题本，点「10 分」即视为掌握。</p></div>`
          : q.s === 1 && !reveal
          ? `<div style="margin-top:8px">${plain('override', record.ok ? '改为答错' : '意思相同，改为答对')}</div>`
          : ''
      }
    </div>`;
  }

  const action = exam
    ? small('finish', '交卷')
    : done
    ? small('redo', '重做本题')
    : q.s === 1
    ? prime('check', '提交答案')
    : q.s === 2
    ? prime('show', '展开要点')
    : '';
  const end = pos === list.length - 1;

  // 在错题本/模考重练/重做本题时，题干上方展示上次作答记录与快捷查看解析入口
  const prevBar =
    !exam && !done && record
      ? `<div class="prev-record-bar">
          <span>上次作答：<b>${esc(formatUserAnswer(q, record))}</b>（${q.s === 2 ? (record.points === 10 ? '已掌握' : '待巩固') : (record.ok ? '已掌握' : '答错')}）${record.at ? `<small> · ${formatDateTime(record.at)}</small>` : ''}</span>
          ${plain('viewprev', '查看上次解析')}
        </div>`
      : '';

  return `<section class="card">
    <div class="between">${head}<div class="tools"><b>${pos + 1} / ${list.length}</b>${exam ? small('printpaper', '🖨️ 试卷') + small('printanswer', '📋 答案') : ''}${small('grid', '答题卡')}</div></div>
    ${track(pos + 1, list.length)}
    <div class="between">
      <div class="tools">${badge(types[q.s])}${badge(exam ? `第 ${pos + 1} 题 · ${point} 分` : `第 ${q.n} 题`, '')}</div>
      ${exam ? `<small id="nanswered">已答 ${answered(session)} 题</small>` : plain('star', db.stars[i] ? '★ 已收藏' : '☆ 收藏')}
    </div>
    ${prevBar}
    <h2 class="stem">${esc(q.t)}</h2>${field}
    ${q.s === 2 ? `<div class="between muted"><span>${exam ? '交卷后对照要点自评' : '可默背后直接查看要点'}</span><span id="chars">${v.trim().length} 字</span></div>` : ''}
    ${feedback}
    <div class="between foot">${btn('prev', '← 上一题', 'btn', !pos)}${end && exam ? '' : action}${end ? (exam ? prime('finish', '交卷评分') : prime('end', '完成练习')) : prime('next', '下一题 →')}</div>
    ${!exam ? `<div class="between" style="margin-top:12px">${!done && q.s < 2 ? plain('show', '查看参考答案') : ''}<small>${record && !done ? '上次得分 ' + record.points + ' / ' + point + ' 分' : q.s === 1 ? '忽略空格标点，兼容全/半角括号与备选答案。' : ''}</small></div>` : ''}
  </section>
  ${exam ? `<p class="note">本卷满分 80 分。答题内容自动保存。${session.end ? '退出页面后继续计时，到时自动交卷。' : '本次不限时。'}</p>` : `<div class="between"><small>题库原答案 · 本地保存</small>${plain('home', '返回总览')}</div>`}`;
}

function recordAnswer(i, v, points) {
  if (screen === 'study' && run && run.list[run.pos] === i && checked) delete db.draft[i];
  // 写入最新作答并附带时间戳，供答题记录页按时间倒序展示
  db.answers[i] = { v, points, ok: points === (Q[i].s === 2 ? 10 : 1), at: Date.now() };
}

// 答题记录视图：展示总览统计、历次模考成绩与可筛选的已答题明细列表
function records() {
  const { done, ok, wrong } = stats();
  const acc = done ? Math.round((ok * 100) / done) : 0;
  const hist = Array.isArray(db.history) ? db.history : [];

  // 组装全部已答题并按时间倒序排列（旧数据无 at 时按题号倒序）
  const answeredIds = Object.keys(db.answers)
    .map((k) => Number(k))
    .filter((id) => Q[id] && db.answers[id])
    .sort((a, b) => ((db.answers[b].at || 0) - (db.answers[a].at || 0)) || (b - a));

  const filterDefs = [
    ['all', `全部 (${answeredIds.length})`],
    ['ok', `已掌握 (${answeredIds.filter((i) => db.answers[i].ok).length})`],
    ['bad', `待巩固 (${answeredIds.filter((i) => !db.answers[i].ok).length})`],
    ['s0', `单选 (${answeredIds.filter((i) => Q[i].s === 0).length})`],
    ['s1', `填空 (${answeredIds.filter((i) => Q[i].s === 1).length})`],
    ['s2', `简答 (${answeredIds.filter((i) => Q[i].s === 2).length})`]
  ];

  const filtered = answeredIds.filter((i) => {
    if (recFilter === 'ok') return db.answers[i].ok;
    if (recFilter === 'bad') return !db.answers[i].ok;
    if (recFilter === 's0') return Q[i].s === 0;
    if (recFilter === 's1') return Q[i].s === 1;
    if (recFilter === 's2') return Q[i].s === 2;
    return true;
  });

  const shown = filtered.slice(0, recLimit);
  const remain = Math.max(0, filtered.length - shown.length);

  const histHtml = hist.length
    ? `<section class="card">
        <div class="between"><h2>历次模考记录</h2><span class="muted">保留最近 ${MAX_HISTORY} 次</span></div>
        <div class="hist-list">
          ${hist.map((h, idx) => {
            const t = totals(h);
            const timeLabel = formatDateTime(h.at) || `第 ${hist.length - idx} 次记录`;
            const scoreLabel = t.remaining ? `待自评 ${t.remaining} 题` : `${t.total} / 80 分`;
            return `<div class="hist-item">
              <div class="hist-info">
                <strong>${esc(scoreLabel)}</strong>
                <span class="muted">${esc(timeLabel)} · 单选 ${t.values[0]}/40 · 填空 ${t.values[1]}/10 · 简答 ${t.values[2]}/30</span>
              </div>
              <button type="button" class="btn btn-sm" data-do="openhist:${idx}">查看答卷</button>
            </div>`;
          }).join('')}
        </div>
      </section>`
    : '';

  const listHtml = shown.length
    ? `<div class="rec-list">
        ${shown.map((i) => {
          const q = Q[i];
          const rec = db.answers[i];
          const ansPreview = q.s === 0 ? `${q.a} · ${truncateText(q.o[AB.indexOf(q.a)] || '', 30)}` : truncateText(q.a, 46);
          return `<button type="button" class="rec-item" data-do="open:${i}">
            <div class="rec-head">
              <div class="tools">${badge(title(q))}${badge(rec.ok ? '已掌握' : '待巩固', rec.ok ? 'green' : 'coral')}</div>
              ${rec.at ? `<span class="rec-time">${esc(formatDateTime(rec.at))}</span>` : ''}
            </div>
            <div class="rec-stem">${esc(truncateText(q.t, 92))}</div>
            <div class="rec-meta">
              <span><b>你的作答：</b>${esc(formatUserAnswer(q, rec))}</span>
              <span><b>参考答案：</b>${esc(ansPreview)}</span>
            </div>
          </button>`;
        }).join('')}
      </div>
      ${remain > 0 ? `<div class="center" style="margin-top:14px">${btn('recmore', `加载更多（剩余 ${remain} 题）`, 'btn btn-sm')}</div>` : ''}`
    : `<p class="note">${answeredIds.length ? '当前筛选下没有匹配的作答记录。' : '还没有任何答题记录，快去刷几道题吧！'}</p>
       <div class="tools">${prime('set:0', '去刷单选题')}${small('home', '返回总览')}</div>`;

  return `<section class="card">
    <div class="between">
      <h2>答题记录</h2>
      <div class="tools">${small('home', '← 返回总览')}</div>
    </div>
    <div class="nums" style="padding:14px 0 4px">
      <div class="stat"><strong>${done}</strong><span>已练习 / 567</span></div>
      <div class="stat"><strong class="green">${ok}</strong><span>已掌握</span></div>
      <div class="stat"><strong class="red">${wrong}</strong><span>待巩固</span></div>
      <div class="stat"><strong>${acc}%</strong><span>正确率</span></div>
    </div>
    ${track(done, 567)}
  </section>
  ${histHtml}
  <section class="card">
    <div class="between"><h2>已答题明细</h2><span class="muted">点击任意题目可回看作答与解析</span></div>
    <div class="rec-filters">
      ${filterDefs.map(([k, lb]) => `<button type="button" class="rec-chip ${recFilter === k ? 'is-active' : ''}" data-do="recf:${k}">${lb}</button>`).join('')}
    </div>
    ${listHtml}
  </section>`;
}

function check(show = false) {
  if (screen !== 'study' || checked) return;
  const i = here();
  const q = Q[i];
  const v = db.draft[i] || '';
  if (!show && !v.trim()) {
    toast('请先输入答案。');
    return;
  }
  checked = true;
  reveal = show;
  if (!show) recordAnswer(i, v, +match(q, v));
  save();
  render(false);
  const box = $('.feedback');
  if (box && box.getBoundingClientRect().bottom > innerHeight - 75) box.scrollIntoView({ block: 'start' });
}

function openDialog(heading, html) {
  dlg.innerHTML = `<div class="between"><h2>${heading}</h2><button type="button" class="icon-btn" aria-label="关闭弹窗" data-do="close">✕</button></div>${html}`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}

// 点击模态对话框遮罩层关闭（仅当点击落在 dialog 本身空白外部时触发）
dlg.addEventListener('click', (e) => {
  if (e.target === dlg) dlg.close();
});

// 答题卡 / 题库检索弹窗：输入关键词时切换为带题干高亮预览的搜索结果列表
function grid(all = false) {
  const exam = screen === 'test';
  const session = all ? { list: ids } : current();
  const draw = () => {
    const queryRaw = $('#find').value.trim();
    const query = queryRaw.toLowerCase();
    const wrap = $('#cells');
    if (query) {
      // 有搜索词：渲染可读的题干预览列表，点击直达对应题目
      const matches = [];
      session.list.forEach((i, j) => {
        const q = Q[i];
        const hay = (title(q) + ' ' + q.t + ' ' + q.o.join(' ') + ' ' + q.a).toLowerCase();
        if (hay.includes(query)) matches.push({ i, j, q });
      });
      if (!matches.length) {
        wrap.className = '';
        wrap.innerHTML = '<p class="muted" style="padding:14px 0">没有匹配的题目，换个关键词试试。</p>';
        return;
      }
      wrap.className = 'search-list';
      wrap.innerHTML = matches
        .slice(0, 80)
        .map(
          ({ i, j, q }) =>
            `<button type="button" class="search-item" data-do="${all ? 'open' : 'jump'}:${all ? i : j}">
              <div class="search-item-meta">${badge(title(q))}${!exam && state(i) === 'good' ? badge('已掌握', 'green') : !exam && state(i) === 'bad' ? badge('待巩固', 'coral') : ''}</div>
              <div class="search-item-stem">${highlightText(q.t, queryRaw)}</div>
            </button>`
        )
        .join('') + (matches.length > 80 ? `<p class="muted">共命中 ${matches.length} 题，已展示前 80 题，请输入更具体的关键词缩小范围。</p>` : '');
      return;
    }
    // 无搜索词：保持紧凑题号宫格方便快速跳题
    let section = -1;
    wrap.className = 'cells';
    const out = session.list
      .map((i, j) => {
        const q = Q[i];
        const style = exam ? (session.picks[i] && session.picks[i].trim() ? 'on' : '') : state(i);
        let prefix = '';
        if ((all || exam) && section !== q.s) {
          section = q.s;
          prefix = `<h3 style="grid-column:1/-1">${types[q.s]}</h3>`;
        }
        return (
          prefix +
          `<button type="button" title="${esc(title(q) + ' ' + q.t)}" data-do="${all ? 'open' : 'jump'}:${all ? i : j}" class="cell ${style} ${session.pos === j ? 'current' : ''}">${all || session.k < 3 ? q.n : j + 1}</button>`
        );
      })
      .join('');
    wrap.innerHTML = out || '没有匹配的题目';
  };

  openDialog(
    all ? '题库全文检索' : '答题卡',
    `<input id="find" type="search" placeholder="输入题号、题干、选项或答案关键词" aria-label="查找题目" autocomplete="off">
     <div class="muted">${exam ? '蓝色为已作答，空白为未作答。' : '绿色为已掌握，红色为待巩固；输入关键词可预览题干。'}</div>
     <div id="cells" style="margin-top:10px"></div>`
  );
  draw();
  $('#find').oninput = draw;
}

const answered = (x) => x.list.filter((i) => x.picks[i] && x.picks[i].trim()).length;
const objScore = (x, i) => Number(!!x.accept[i] || match(Q[i], x.picks[i] || ''));

function totals(x) {
  const values = [0, 0, 0];
  let remaining = 0;
  for (const i of x.list) {
    const q = Q[i];
    if (q.s === 2) {
      if (scoreOK(x.points[i])) values[2] += x.points[i];
      else remaining++;
    } else values[q.s] += objScore(x, i);
  }
  return { values, remaining, total: values.reduce((a, b) => a + b, 0) };
}

function mock() {
  const hist = Array.isArray(db.history) ? db.history : [];
  const recentList = hist.slice(0, 3);
  return `<section class="card">
    <div class="between"><h2>期末模拟考试</h2>${badge('53 题 · 满分 80 分')}</div>
    <div class="breakdown">${['单选题', '填空题', '简答题', '材料题']
      .map((t, i) => `<div class="between"><strong>${t}</strong><span class="muted">${['40 题 × 1 分', '10 题 × 1 分', '3 题 × 10 分', '1 题 × 20 分'][i]}</span><b>${['40 分', '10 分', '30 分', '留空'][i]}</b></div>`)
      .join('')}</div>
    <p class="note">随机抽题，同一张卷内题干不重复。单选和填空自动评分，填空可复核。交卷后按参考答案为简答题自评。材料题暂不出题，成绩按 80 分计算。</p>
    ${db.exam
      ? `<p class="note">正在考试，已答 ${answered(db.exam)} / 53 题。</p><div class="tools">${prime('backexam', '返回考场')}${small('printpaper', '🖨️ 打印试卷')}${small('printanswer', '📋 打印答案')}</div>`
      : `<div class="between"><label>时长　<select id="minutes"><option value="0">不限时</option>${[45, 60, 90, 120].map((n) => `<option value="${n}">${n} 分钟</option>`).join('')}</select></label>${prime('start', '开始模考')}</div>`}
  </section>
  ${recentList.length ? `<section class="card">
    <div class="between"><h3>历史模考（共 ${hist.length} 次）</h3>${plain('records', '全部记录　›')}</div>
    <div class="hist-list">
      ${recentList.map((h, idx) => {
        const r = totals(h);
        const timeStr = formatDateTime(h.at) || `第 ${hist.length - idx} 次记录`;
        return `<div class="hist-item">
          <div class="hist-info">
            <strong>${r.remaining ? '待自评 ' + r.remaining + ' 题' : r.total + ' / 80 分'}</strong>
            <span class="muted">${esc(timeStr)}</span>
          </div>
          <div class="tools">${idx === 0 ? small('printpaper', '🖨️ 试卷') + small('printanswer', '📋 答案') : ''}<button type="button" class="btn btn-sm" data-do="openhist:${idx}">查看答卷</button></div>
        </div>`;
      }).join('')}
    </div>
  </section>` : ''}`;
}

function paper() {
  return types.flatMap((_, k) => {
    const seen = new Set();
    const a = [];
    for (const i of shuffle(pool(k))) {
      const stem = norm(Q[i].t);
      if (seen.has(stem)) continue;
      seen.add(stem);
      a.push(i);
      if (a.length === [40, 10, 3][k]) break;
    }
    return a;
  });
}

function start() {
  const mins = Number($('#minutes').value);
  db.exam = { list: paper(), pos: 0, picks: {}, points: {}, accept: {}, end: mins ? Date.now() + 60000 * mins : 0 };
  screen = 'test';
  save();
  render();
}

function finish(auto = false) {
  const x = db.exam;
  if (!x) return;
  const left = 53 - answered(x);
  if (!auto && !confirm(`确定交卷吗？${left ? '还有 ' + left + ' 题未答，未答题按 0 分计算。' : ''}`)) return;
  if (dlg.open) dlg.close();
  for (const i of x.list) {
    const v = x.picks[i] || '';
    if (Q[i].s === 2) {
      if (!v.trim()) x.points[i] = 0;
    } else if (v.trim()) {
      recordAnswer(i, v, objScore(x, i));
    }
  }
  x.id = 'exam_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  x.at = Date.now();
  if (!Array.isArray(db.history)) db.history = [];
  // 保留最近 20 次模考答卷历史，方便多次对比与回看
  db.history.unshift(x);
  if (db.history.length > MAX_HISTORY) db.history = db.history.slice(0, MAX_HISTORY);
  db.result = x;
  db.exam = null;
  save();
  screen = 'result';
  render();
  if (auto) toast('时间到，已自动交卷');
}

// 同步当前正在修改评分/复核的答卷回到 db.history 对应记录
function syncResultToHistory() {
  if (!db.result || !Array.isArray(db.history)) return;
  const idx = db.history.findIndex((h) => (db.result.id && h.id === db.result.id) || h === db.result);
  if (idx >= 0) db.history[idx] = db.result;
}

function tick() {
  if (!db.exam) return;
  const sec = Math.ceil((db.exam.end - Date.now()) / 1000);
  if (db.exam.end && sec <= 0) {
    finish(true);
    return;
  }
  const el = $('#timer');
  if (el) el.textContent = db.exam.end ? [Math.floor(sec / 60), sec % 60].map((n) => String(n).padStart(2, '0')).join(':') : '不限时';
}

function summary() {
  const x = db.result;
  const { values, remaining, total } = totals(x);
  return `<div class="between"><h2>模考成绩</h2>${badge('满分 80 分')}</div>
    <div class="score">${remaining ? '客观题 ' + (values[0] + values[1]) + ' / 50' : total + ' / 80 分'}</div>
    <p class="note">单选 ${values[0]} / 40　填空 ${values[1]} / 10　简答 ${values[2]} / 30<br>${remaining ? `还有 ${remaining} 道简答待自评，评完后显示总分。` : `已答 ${answered(x)} / 53 题。材料题不计分。`}</p>
    <div class="tools">${remaining ? prime('pending', '去自评') : total < 80 ? prime('retry', '重练未得满分题') : ''}${small('printpaper', '🖨️ 打印试卷')}${small('printanswer', '📋 打印答案')}${small('mock', '回到考场')}${small('home', '返回总览')}</div>`;
}

function result() {
  const x = db.result;
  return `<section class="card" id="summary">${summary()}</section>
  <section class="card"><h2>简答题自评</h2>
    <p class="note">对照高亮得分点选择分值（支持快捷按钮或下拉框），分数自动保存。未作答记 0 分。</p>
    ${x.list.slice(50).map((i, j) => {
      const q = Q[i];
      const v = x.picks[i] || '';
      return `<article class="foot" id="grade-${i}">
        <h3>${j + 51}. ${esc(q.t)}</h3>
        <p class="muted">你的答案</p>
        <div class="answer">${esc(v.trim() || '未作答')}</div>
        <details open>
          <summary>参考答案与得分点</summary>
          <div style="margin-top:8px">${btn('copyans:' + i, icon('copy', 15) + '复制参考答案', 'btn btn-sm')}</div>
          <div class="answer">${keyText(q)}</div>
        </details>
        <div class="between foot">${v.trim() ? gradeControl(i, x.points[i]) : badge('未答 · 0 分')}${plain('top', '查看总分 ↑')}</div>
      </article>`;
    }).join('')}
  </section>
  <section class="card"><h2>客观题核对</h2>
    ${x.list.slice(0, 50).map((i, j) => {
      const q = Q[i];
      const a = x.picks[i] || '';
      const ok = objScore(x, i);
      return `<details id="item-${i}">
        <summary>${j + 1}. ${types[q.s]}　${badge(!a.trim() ? '未答' : ok ? '正确' : '错误', ok ? 'green' : 'coral')} <span>${esc(q.t)}</span></summary>
        ${q.s === 0 ? options(q, a, true) : ''}
        <p>你的答案　${esc(a.trim() || '未作答')}</p>
        <p>参考答案　${keyText(q)}</p>
        ${q.s === 1 && a.trim() && !match(q, a) ? plain('accept:' + i, x.accept[i] ? '撤销复核' : '意思相同，改为答对') : ''}
      </details>`;
    }).join('')}
  </section>
  ${plain('top', '返回成绩 ↑')}`;
}

function grade(i, n) {
  if (!scoreOK(n) || Q[i].s !== 2) return;
  if (screen === 'result') {
    const x = db.result;
    x.points[i] = n;
    recordAnswer(i, x.picks[i] || '', n);
    syncResultToHistory();
    save();
    header();
    $('#summary').innerHTML = summary();
    // 同步当前题目的快捷分值芯片与下拉框高亮
    const artEl = $('#grade-' + i);
    if (artEl) {
      artEl.querySelectorAll('.score-chip').forEach((chip) => {
        chip.classList.toggle('is-active', chip.dataset.do === `score:${i}:${n}`);
      });
      const sel = artEl.querySelector('select[data-score]');
      if (sel) sel.value = String(n);
    }
    const empty = totals(x).remaining;
    toast(empty ? '已保存，还有 ' + empty + ' 题待评' : '已评分，总分 ' + totals(x).total + ' / 80');
  } else {
    recordAnswer(i, (reveal ? db.draft[i] : db.answers[i] ? db.answers[i].v : '') || '', n);
    reveal = false;
    save();
    render(false);
    toast('已保存自评 ' + n + ' 分');
  }
}

// 思想文化素养 80 分模考打印试卷与打印答案（支持正在考试 db.exam 或已交卷 db.result）
function printCultureExam(examObj, mode) {
  if (!examObj || !Array.isArray(examObj.list) || !window.EXAM_PRINT) {
    toast('暂无可打印的模考卷或打印模块未加载');
    return;
  }
  const isAns = mode === 'answer';
  const parts = [];
  const singles = examObj.list.slice(0, 40).map((idx) => Q[idx]).filter(Boolean);
  const blanks = examObj.list.slice(40, 50).map((idx) => Q[idx]).filter(Boolean);
  const shorts = examObj.list.slice(50, 53).map((idx) => Q[idx]).filter(Boolean);

  // 答案模式顶部输出 40 单选 + 10 填空快速核对表
  if (isAns) {
    const cells = singles.map((q, k) => `<div class="p-ans-cell"><b>单${k + 1}.</b> ${esc(q.a)}</div>`)
      .concat(blanks.map((q, k) => `<div class="p-ans-cell"><b>填${k + 1}.</b> ${esc(q.a)}</div>`));
    parts.push(`<div class="p-ans-grid-wrap"><div class="p-ans-grid-title">客观题答案速查表（单选 40 + 填空 10）</div><div class="p-ans-grid">${cells.join('')}</div></div>`);
  }

  // 一、单项选择题
  parts.push(`<div class="p-sec-title">一、单项选择题（共 ${singles.length} 题，每题 1 分，共 ${singles.length} 分）</div>`);
  singles.forEach((q, k) => {
    const stem = `<p class="p-stem"><b class="p-no">${k + 1}.</b>${esc(q.t)}${isAns ? '' : '　（　　）'}</p>`;
    if (!isAns) {
      const opts = (q.o || []).map((opt, j) => `<div class="p-opt"><b>${AB[j]}.</b> ${esc(opt)}</div>`).join('');
      parts.push(`<div class="p-q">${stem}<div class="p-opts-2">${opts}</div></div>`);
    } else {
      const ansIdx = AB.indexOf(q.a);
      const ansText = ansIdx >= 0 && q.o[ansIdx] ? `${q.a}. ${q.o[ansIdx]}` : q.a;
      parts.push(`<div class="p-q">${stem}<div class="p-ans-box"><div class="p-ans-key">答案：${esc(ansText)}</div></div></div>`);
    }
  });

  // 二、填空题
  parts.push(`<div class="p-sec-title">二、填空题（共 ${blanks.length} 题，每题 1 分，共 ${blanks.length} 分）</div>`);
  blanks.forEach((q, k) => {
    const stem = `<p class="p-stem"><b class="p-no">${k + 41}.</b>${esc(q.t)}</p>`;
    if (!isAns) parts.push(`<div class="p-q">${stem}</div>`);
    else parts.push(`<div class="p-q">${stem}<div class="p-ans-box"><div class="p-ans-key">参考答案：${esc(q.a)}</div></div></div>`);
  });

  // 三、简答题
  parts.push(`<div class="p-sec-title">三、简答题（共 ${shorts.length} 题，每题 10 分，共 ${shorts.length * 10} 分）</div>`);
  shorts.forEach((q, k) => {
    const stem = `<p class="p-stem"><b class="p-no">${k + 51}.</b>${esc(q.t)}</p>`;
    if (!isAns) {
      const lines = Array.from({ length: 6 }, () => `<div class="p-line"></div>`).join('');
      parts.push(`<div class="p-q">${stem}<div class="p-lines">${lines}</div></div>`);
    } else {
      parts.push(`<div class="p-q-flow">${stem}<div class="p-ans-box"><div class="p-ans-key">参考答案与得分点：</div><div style="white-space:pre-line">${esc(q.a)}</div></div></div>`);
    }
  });

  // 四、材料分析题提示
  parts.push(`<div class="p-sec-title">四、材料分析题（1 题，20 分）</div><div class="p-q"><p class="p-stem">注：材料题见正式考场另附，本模拟卷按前三大题 80 分计分。</p></div>`);

  window.EXAM_PRINT.printDocument({
    docTitle: `思想文化素养80分模考${isAns ? '参考答案' : '试卷'}`,
    title: '大学生思想文化素养模拟试卷',
    subtitle: isAns ? '参考答案与简答核心得分点' : '闭卷模考卷（随机抽题去重版）',
    metaLine: '单选 40 分 + 填空 10 分 + 简答 30 分（+ 材料分析题 20 分另附）',
    mode,
    bodyHtml: parts.join('')
  });
}

function render(scroll = true) {
  header();
  main.innerHTML = ({ home, study: question, mock, test: question, result, records })[screen]();
  if (scroll) window.scrollTo(0, 0);
  tick();
}

function navigate(dest) {
  screen = dest;
  render();
}

// 统一事件分发
function handle(action) {
  const parts = action.split(':');
  const a = parts[0];
  const arg = parts[1];
  const j = Number(arg);
  if (db.exam && db.exam.end && Date.now() >= db.exam.end) {
    finish(true);
    return;
  }
  switch (a) {
    case 'theme': {
      // 同步写入全站统一主题键 portal_theme（若与系统一致则移除，恢复跟随系统）
      const curPortal = getPortalTheme();
      const currentlyDark = curPortal ? curPortal === 'dark' : db.theme === 'dark';
      const next = currentlyDark ? 'light' : 'dark';
      const sysPref = sysDark() ? 'dark' : 'light';
      db.theme = next;
      try {
        if (next === sysPref) localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, next);
      } catch (e) {}
      save();
      header();
      break;
    }
    case 'home':
    case 'mock':
    case 'result':
      navigate(a);
      break;
    case 'records':
      recLimit = 50;
      navigate('records');
      break;
    case 'recf':
      recFilter = arg || 'all';
      recLimit = 50;
      render(false);
      break;
    case 'recmore':
      recLimit += 50;
      render(false);
      break;
    case 'openhist': {
      const target = Array.isArray(db.history) ? db.history[j] : null;
      if (target) {
        db.result = target;
        navigate('result');
      }
      break;
    }
    case 'study':
      begin(3, db.last);
      break;
    case 'wrong':
      begin(4);
      break;
    case 'resume': {
      let n = db.last != null ? db.last : 0;
      if (db.answers[n]) n = [...ids.slice(n + 1), ...ids.slice(0, n)].find((i) => !db.answers[i]) ?? n;
      begin(3, n);
      break;
    }
    case 'set':
      begin(j);
      break;
    case 'close':
      dlg.close();
      break;
    case 'open':
      dlg.close();
      begin(Q[j].s, j);
      break;
    case 'jump':
      dlg.close();
      jump(j);
      break;
    case 'browse':
      grid(true);
      break;
    case 'grid':
      grid();
      break;
    case 'star': {
      const i = here();
      if (db.stars[i]) delete db.stars[i];
      else db.stars[i] = true;
      save();
      render(false);
      break;
    }
    case 'pick': {
      const i = here();
      if (screen === 'test') {
        db.exam.picks[i] = arg;
        save();
        render(false);
      } else if (!checked) {
        db.draft[i] = arg;
        check();
      }
      break;
    }
    case 'check':
      check();
      break;
    case 'show':
      check(true);
      break;
    case 'override': {
      const i = here();
      const x = db.answers[i];
      recordAnswer(i, x.v, +!x.ok);
      save();
      render(false);
      break;
    }
    case 'score': {
      const qIdx = Number(parts[1]);
      const pts = Number(parts[2]);
      grade(qIdx, pts);
      break;
    }
    case 'copyans': {
      const q = Q[j];
      copyText(`${title(q)}　${q.t}\n参考答案：\n${q.a}`, '已复制参考答案');
      break;
    }
    case 'redo':
      delete db.draft[here()];
      jump(run.pos, { redo: true });
      break;
    case 'viewprev':
      if (db.answers[here()]) {
        checked = true;
        reveal = false;
        redoMode = false;
        render(false);
      }
      break;
    case 'prev':
      jump(current().pos - 1);
      break;
    case 'next':
    case 'end': {
      if (screen === 'study' && Q[here()].s === 1 && db.draft[here()] && db.draft[here()].trim() && !checked) {
        check();
        return;
      }
      if (a === 'next') {
        jump(current().pos + 1);
        break;
      }
      const l = run.list;
      const doneCnt = l.filter((i) => db.answers[i]).length;
      openDialog(
        '练习小结',
        `<p class="note">按最近一次作答统计，已练 ${doneCnt} / ${l.length} 题，已掌握 ${l.filter((i) => state(i) === 'good').length} 题，待巩固 ${l.filter((i) => state(i) === 'bad').length} 题。</p>
         <div class="tools">${doneCnt < l.length ? prime('jump:' + l.findIndex((i) => !db.answers[i]), '继续未练题') : ''}${small('wrong', '查看错题本')}${small('home', '返回总览')}</div>`
      );
      break;
    }
    case 'start':
      start();
      break;
    case 'backexam':
      navigate('test');
      break;
    case 'finish':
      finish();
      break;
    case 'printpaper':
      printCultureExam(screen === 'result' ? db.result : (db.exam || db.result), 'paper');
      break;
    case 'printanswer':
      printCultureExam(screen === 'result' ? db.result : (db.exam || db.result), 'answer');
      break;
    case 'top':
      window.scrollTo(0, 0);
      break;
    case 'pending': {
      const i = db.result.list.slice(50).find((id) => !scoreOK(db.result.points[id]));
      const target = $('#grade-' + i);
      if (target) target.scrollIntoView();
      break;
    }
    case 'accept': {
      const x = db.result;
      if (x.accept[j]) delete x.accept[j];
      else x.accept[j] = true;
      recordAnswer(j, x.picks[j], objScore(x, j));
      syncResultToHistory();
      save();
      const opened = [...main.querySelectorAll('details')].map((d) => d.open);
      render(false);
      main.querySelectorAll('details').forEach((d, idx) => { d.open = opened[idx]; });
      toast('已更新填空题得分');
      break;
    }
    case 'retry': {
      const x = db.result;
      begin(8, null, x.list.filter((i) => (Q[i].s === 2 ? x.points[i] < 10 : !objScore(x, i))));
      break;
    }
    case 'export': {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' }));
      link.download = '大学生思想文化素养-复习进度.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      break;
    }
    case 'import':
      $('#upload').click();
      break;
    case 'resetAll': {
      if (confirm('确定清空本机保存的思想文化素养练习记录、错题、收藏和模考成绩吗？建议先点击「导出进度」备份。')) {
        const keepTheme = db.theme;
        db = fresh();
        db.theme = keepTheme;
        try { localStorage.removeItem(KEY); } catch (e) {}
        save();
        navigate('home');
        toast('已重置本地进度');
      }
      break;
    }
  }
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]');
  if (!b || b.disabled) return;
  if (dlg.open && ['wrong', 'home'].includes(b.dataset.do)) dlg.close();
  handle(b.dataset.do);
});

main.addEventListener('input', (e) => {
  if (e.target.id !== 'response') return;
  if (db.exam && db.exam.end && Date.now() >= db.exam.end) {
    finish(true);
    return;
  }
  const i = here();
  const v = e.target.value;
  if (screen === 'test') {
    db.exam.picks[i] = v;
    const ansEl = $('#nanswered');
    if (ansEl) ansEl.textContent = '已答 ' + answered(db.exam) + ' 题';
  } else {
    db.draft[i] = v;
  }
  const chEl = $('#chars');
  if (chEl) chEl.textContent = v.trim().length + ' 字';
  save();
});

main.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'range') begin(+el.value);
  if (el.dataset.score != null) {
    const i = +el.dataset.score;
    if (el.value === '') {
      el.value = (screen === 'result' ? db.result.points[i] : reveal ? undefined : db.answers[i] ? db.answers[i].points : undefined) ?? '';
      return;
    }
    grade(i, +el.value);
  }
});

$('#upload').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = restore(JSON.parse(await file.text()), true);
    if (confirm('导入会替换本机的进度、收藏和模考记录，确定导入吗？')) {
      db = data;
      save();
      navigate('home');
      toast('已导入进度');
    }
  } catch (err) {
    toast('导入失败，请使用本程序导出的 JSON 文件。');
  }
};

// 键盘快捷键（遵循 IME 安全规范：同时拦截 isComposing 与 Safari 的 keyCode === 229）
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.keyCode === 229) return;
  if (dlg.open || e.altKey || e.ctrlKey || e.metaKey || !['study', 'test'].includes(screen) || !current() || !current().list.length) return;
  if (e.target.id === 'response' && Q[here()].s === 1 && e.key === 'Enter' && screen === 'study') {
    e.preventDefault();
    if (checked) {
      if (current().pos < current().list.length - 1) handle('next');
    } else {
      check();
    }
    return;
  }
  if (e.target.matches('select,input,textarea')) return;
  const q = Q[here()];
  const key = e.key.toUpperCase();
  if (!q.s && /^[ABCD]$/.test(key)) {
    e.preventDefault();
    handle('pick:' + key);
  } else if (key === 'ARROWRIGHT' && current().pos < current().list.length - 1) {
    e.preventDefault();
    handle('next');
  } else if (key === 'ARROWLEFT') {
    e.preventDefault();
    handle('prev');
  }
});

setInterval(tick, 1000);
document.addEventListener('visibilitychange', tick);

if (db.exam) screen = 'test';
render();
