/**
 * C 语言程序设计笔试动态考场 v2.0 —— 临时组卷引擎 + 自由练习模式
 * 核心能力：
 *   1. 按考纲蓝图从 GCC 核验母题库现场抽题组卷（智能防重 / 完全随机 / 错题强化 / 难度倾向 / 知识点筛选）
 *   2. 内置 5 类参数化动态出题器（每次随机数字与代码，确定性求值生成答案与逐行追踪解析，绝不产生未定义行为）
 *   3. 完整保留并增强「自由练习模式」：多维筛选 + 随机打乱 + 抽5题快练 + 现造3道追踪题 + 错题本与掌握度互通
 */
(function () {
  "use strict";

  const DATA = window.C_WRITTEN_DATA;
  const STORAGE_KEY = "c_written_v2";
  const THEME_KEY = "portal_theme";

  if (!DATA || !DATA.bank) {
    document.body.innerHTML = "<p style='padding:24px'>题库数据 data.js 未能加载，请检查文件路径。</p>";
    return;
  }

  const BANK = DATA.bank;
  const TOPIC_NAME = {};
  DATA.topics.forEach((t) => (TOPIC_NAME[t.id] = t.name));

  const $ = (id) => document.getElementById(id);
  let store = loadStore();
  let activeExam = null;       // 当前打开的临时试卷对象
  let practiceItems = [];      // 自由练习当前展示的题目列表（对象含 __type）
  let practiceTempDyn = [];    // 自由练习中现造的动态追踪题
  let practiceState = { answers: {}, revealed: {}, overrides: {} };
  let timerHandle = null;
  let toastTimer = null;

  function defaultStore() {
    return {
      seq: 0,                  // 试卷递增编号
      examHistory: [],         // 历史临时生成试卷（倒序）
      wrongIds: {},            // 错题本（qid -> true）
      masteredIds: {},         // 已掌握（qid -> true）
      flagIds: {},             // 标疑（qid -> true）
      seenIds: {},             // 已做/已出过（防重用）
    };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultStore();
      const parsed = JSON.parse(raw);
      return { ...defaultStore(), ...parsed };
    } catch (e) {
      return defaultStore();
    }
  }

  function saveStore() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch (e) {}
  }

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  // ---------------------- 主题切换（Modern Web Guidance） ----------------------
  function getSysDark() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function applyTheme(stored) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (stored === "dark" || stored === "light") {
      if (meta) meta.content = stored;
      document.documentElement.setAttribute("data-theme", stored);
    } else {
      if (meta) meta.content = "light dark";
      document.documentElement.removeAttribute("data-theme");
    }
  }
  $("themeToggleBtn").addEventListener("click", () => {
    let cur = null;
    try { cur = localStorage.getItem(THEME_KEY); } catch (e) {}
    const target = (cur ? cur === "dark" : getSysDark()) ? "light" : "dark";
    const sys = getSysDark() ? "dark" : "light";
    try {
      if (target === sys) localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, target);
    } catch (e) {}
    applyTheme(target === sys ? null : target);
  });
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_KEY) applyTheme(e.newValue);
  });

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const out = (e, dlg) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dlg) => {
      let downOut = false;
      dlg.addEventListener("pointerdown", (e) => { downOut = out(e, dlg); });
      dlg.addEventListener("pointerup", (e) => { if (downOut && out(e, dlg)) dlg.close(); });
    });
  }

  // ---------------------- 轻量 C 语言语法高亮 ----------------------
  const C_KW = new Set(["if", "else", "for", "while", "do", "switch", "case", "default", "break", "continue", "return", "sizeof", "typedef", "struct", "union", "enum", "const", "static", "extern"]);
  const C_TYPES = new Set(["int", "char", "float", "double", "void", "long", "short", "signed", "unsigned", "FILE", "size_t", "Node", "Stu", "Rec", "Student", "StuBin"]);

  function highlightCCode(rawCode, fillState) {
    const src = String(rawCode || "");
    const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|^[ \t]*#[a-zA-Z]+[^\n]*|___\(\d+\)___|\b\d+(?:\.\d+)?[uUlLfF]*\b|\b[A-Za-z_]\w*\b)/gm;
    let out = "", last = 0, m;
    while ((m = re.exec(src)) !== null) {
      out += escHtml(src.slice(last, m.index));
      const tok = m[0];
      if (tok.startsWith("//") || tok.startsWith("/*")) out += `<span class="tok-cmt">${escHtml(tok)}</span>`;
      else if (tok.startsWith('"') || tok.startsWith("'")) out += `<span class="tok-str">${escHtml(tok)}</span>`;
      else if (/^[ \t]*#/.test(tok)) out += `<span class="tok-pre">${escHtml(tok)}</span>`;
      else if (fillState && /^___\((\d+)\)___$/.test(tok)) {
        const num = tok.match(/\d+/)[0];
        const filled = Boolean((fillState.answers[fillState.keyPrefix + num] || "").trim());
        const targetId = `inp-${(fillState.idPrefix || fillState.keyPrefix) + num}`;
        out += `<button type="button" class="blank-anchor${filled ? " filled" : ""}" data-focus-blank="${fillState.keyPrefix + num}" data-focus-input="${targetId}" title="点击填第 (${num}) 空">(${num})</button>`;
      } else if (/^\d/.test(tok)) out += `<span class="tok-num">${escHtml(tok)}</span>`;
      else if (C_KW.has(tok)) out += `<span class="tok-kw">${escHtml(tok)}</span>`;
      else if (C_TYPES.has(tok)) out += `<span class="tok-type">${escHtml(tok)}</span>`;
      else out += escHtml(tok);
      last = m.index + tok.length;
    }
    return out + escHtml(src.slice(last));
  }

  // ---------------------- 5 类现场参数化动态出题器（100% 确定性无 UB） ----------------------
  /** 1) 随机枚举递增单选题 */
  function genEnumSingle() {
    const start1 = randInt(1, 5);
    const jump = randInt(start1 + 3, start1 + 8);
    const ans1 = start1 + 1;
    const ans2 = jump + 1;
    const correctTxt = `${ans1} 和 ${ans2}`;
    const optsRaw = new Set([correctTxt]);
    const cands = [
      `${start1} 和 ${jump}`,
      `${ans1} 和 ${jump}`,
      `1 和 ${ans2}`,
      `${start1 + 2} 和 ${ans2 + 1}`,
      `0 和 ${ans2}`,
    ];
    for (const c of shuffle(cands)) {
      if (optsRaw.size >= 4) break;
      optsRaw.add(c);
    }
    const shuffled = shuffle(Array.from(optsRaw));
    const keys = ["A", "B", "C", "D"];
    const options = {};
    let answer = "A";
    shuffled.forEach((v, i) => {
      options[keys[i]] = v;
      if (v === correctTxt) answer = keys[i];
    });
    return {
      id: uid("dyn-enum"), score: 2, topic: "struct", difficulty: "easy",
      source: "现场动态生成", isDynamic: true,
      stem: "【动态题】已知枚举定义如下，常量 BETA 和 DELTA 的值分别是（    ）。",
      code: `enum Tag { ALPHA = ${start1}, BETA, GAMMA = ${jump}, DELTA };`,
      options, answer,
      explanation: `枚举成员在前一个成员值的基础上依次加 1：ALPHA=${start1} → BETA=${ans1}；GAMMA=${jump} → DELTA=${ans2}。`,
    };
  }

  /** 2) 随机逗号优先级填空题 */
  function genCommaBlank() {
    const p = randInt(2, 6), q = randInt(1, 5), r = randInt(2, 5), s = randInt(3, 6);
    const aVal = r * s;
    const bVal = p + q;
    return {
      id: uid("dyn-comma"), score: 2, topic: "basic", difficulty: "mid",
      source: "现场动态生成", isDynamic: true,
      stem: `【动态题】已知 int a, b;，执行 a = (${p} + ${q}, ${r} * ${s}); 后，a 的值为 __________；执行 b = ${p} + ${q}, ${r} * ${s}; 后，b 的值为 __________。`,
      blanks: [
        { index: 1, answer: String(aVal), accepts: [String(aVal)] },
        { index: 2, answer: String(bVal), accepts: [String(bVal)] },
      ],
      rawAnswer: `${aVal} ； ${bVal}`,
      explanation: `赋值 = 优先级高于逗号 ,！带括号先算逗号表达式取最右值 ${r}*${s}=${aVal}；无括号先执行 b=${p}+${q}=${bVal}。`,
    };
  }

  /** 3) 随机短路求值 + 自增程序阅读题（保证每个变量在单表达式内最多修改一次，零 UB） */
  function genLogicReading() {
    const a0 = randInt(1, 4), b0 = randInt(a0 + 1, a0 + 4), c0 = randInt(2, 6);
    let a = a0, b = b0, c = c0;
    const r1 = (a > b) && (++b > 0) ? 1 : 0; // a < b 必短路
    const r2 = (a < b) || (++c > 0) ? 1 : 0; // a < b 必短路
    const prevA = a++;
    const nextB = ++b;
    const r3 = prevA + nextB;
    const ans = `${r1} ${r2} ${r3} | ${a} ${b} ${c}`;
    return {
      id: uid("dyn-logic"), score: 5, topic: "basic", difficulty: "mid",
      source: "现场动态生成", isDynamic: true,
      title: "【动态题】逻辑短路求值与前/后自增追踪",
      prompt: "",
      code: `#include <stdio.h>\n\nint main(void) {\n    int a = ${a0}, b = ${b0}, c = ${c0};\n    int r1 = (a > b) && (++b > 0);\n    int r2 = (a < b) || (++c > 0);\n    int r3 = a++ + ++b;\n    printf("%d %d %d | %d %d %d\\n", r1, r2, r3, a, b, c);\n    return 0;\n}`,
      answer: ans,
      explanation: `初值 a=${a0}, b=${b0}, c=${c0}。(a>b) 为假导致 && 短路，r1=0 且 b 不变；(a<b) 为真导致 || 短路，r2=1 且 c 不变；r3 = ${prevA} + ${nextB} = ${r3}，结束后 a=${a}, b=${b}, c=${c}。`,
    };
  }

  /** 4) 随机 switch 穿透 + continue 程序阅读题 */
  function genSwitchReading() {
    const vA = randInt(1, 3), vB = randInt(2, 4), vD = randInt(2, 5), vDef = randInt(3, 6);
    const skipChoices = ["C", "D"];
    const skip = skipChoices[randInt(0, 1)];
    let score = 0;
    const trace = [];
    for (const ch of ["A", "B", "C", "D", "E"]) {
      if (ch === skip) { trace.push(`'${ch}' continue 跳过`); continue; }
      if (ch === "A") { score += vA; trace.push(`'A': +${vA}→${score}`); }
      else if (ch === "B") { score += vB + vD; trace.push(`'B'穿透'D': +${vB}+${vD}→${score}`); }
      else if (ch === "D") { score += vD; trace.push(`'D': +${vD}→${score}`); }
      else { score += vDef; trace.push(`'${ch}'(default): +${vDef}→${score}`); }
    }
    return {
      id: uid("dyn-sw"), score: 5, topic: "flow", difficulty: "mid",
      source: "现场动态生成", isDynamic: true,
      title: "【动态题】字符循环 + continue + switch 穿透",
      prompt: "",
      code: `#include <stdio.h>\n\nint main(void) {\n    int score = 0;\n    for (char ch = 'A'; ch <= 'E'; ch++) {\n        if (ch == '${skip}') continue;\n        switch (ch) {\n            case 'A': score += ${vA}; break;\n            case 'B': score += ${vB};\n            case 'D': score += ${vD}; break;\n            default:  score += ${vDef}; break;\n        }\n    }\n    printf("score=%d\\n", score);\n    return 0;\n}`,
      answer: `score=${score}`,
      explanation: `追踪：${trace.join("；")}。注意 case 'B' 缺少 break，会直接穿透执行 case 'D'！`,
    };
  }

  /** 5) 随机数组指针运算 *p++ / (*p)++ / *++p 程序阅读题 */
  function genPtrReading() {
    const base = randInt(1, 5) * 10;
    const step = randInt(3, 8);
    const arr = [base, base + step, base + step * 2, base + step * 3, base + step * 4];
    const x = arr[1];
    const y = arr[2];
    const a2After = arr[2] + 1;
    const z = arr[3];
    const ans = `${x} ${y} ${z} | ${a2After} 3`;
    return {
      id: uid("dyn-ptr"), score: 5, topic: "pointer", difficulty: "hard",
      source: "现场动态生成", isDynamic: true,
      title: "【动态题】指针运算优先级 *p++ / (*p)++ / *++p",
      prompt: "",
      code: `#include <stdio.h>\n\nint main(void) {\n    int a[5] = {${arr.join(", ")}};\n    int *p = a + 1;\n    int x = *p++;\n    int y = (*p)++;\n    int z = *++p;\n    printf("%d %d %d | %d %d\\n", x, y, z, a[2], (int)(p - a));\n    return 0;\n}`,
      answer: ans,
      explanation: `初态 p 指向 a[1]=${arr[1]}。① *p++ 取 x=${x} 后 p 移至 a[2]；② (*p)++ 取 y=${y} 后 a[2] 变为 ${a2After}（p 不动）；③ *++p 先 p 移至 a[3] 再取 z=${z}。最后 p - a = 3。`,
    };
  }

  // ---------------------- 选项洗牌与智能抽题引擎 ----------------------
  // 安全地按原->新映射替换解析中明确指向选项字母的 A/B/C/D（避免误改 C 字符常量或英文单词）
  function remapExplanationLetters(text, origToNew) {
    if (!text) return text;
    // 用私有区字符做两阶段占位，防止 A->B 后再被 B->C 连锁覆盖
    const placeholders = { A: "\uE000", B: "\uE001", C: "\uE002", D: "\uE003" };
    // 先保护引号字面量以及“C 语言/C 标准/C 规范/C 程序/C 字符串”等指代编程语言本身而非选项 C 的词组
    const stash = [];
    let s = String(text).replace(/'[^']*'|"[^"]*"|\bC\s*(?:语言|标准|规范|程序|代码|编译器|字符串|数组)/g, (m) => {
      stash.push(m);
      return `\uE100${stash.length - 1}\uE101`;
    });
    // 替换在中文选项语境下独立出现的选项字母 A/B/C/D（右侧紧跟中文/标点或串尾，绝不触碰英文标识符或代码）
    s = s.replace(/(^|[；;，,。：:\s（(、])([A-D])(?=\s*(?:[\u4e00-\u9fa5、，,；;。：:（()）]|$))/g, (_, pre, letter) => {
      return pre + placeholders[origToNew[letter] || letter];
    });
    s = s
      .replace(/\uE000/g, "A")
      .replace(/\uE001/g, "B")
      .replace(/\uE002/g, "C")
      .replace(/\uE003/g, "D");
    return s.replace(/\uE100(\d+)\uE101/g, (_, idx) => stash[Number(idx)]);
  }

  function shuffleSingleOptions(item) {
    const copy = JSON.parse(JSON.stringify(item));
    const keys = ["A", "B", "C", "D"];
    const entries = keys.map((k) => ({ origKey: k, text: copy.options[k] }));
    const mixed = shuffle(entries);
    const newOpts = {};
    const origToNew = {};
    let newAns = copy.answer;
    mixed.forEach((ent, i) => {
      newOpts[keys[i]] = ent.text;
      origToNew[ent.origKey] = keys[i];
      if (ent.origKey === copy.answer) newAns = keys[i];
    });
    copy.options = newOpts;
    copy.answer = newAns;
    // 同步重映射解析中的原选项字母，避免洗牌后解析与选项打架
    copy.explanation = remapExplanationLetters(copy.explanation, origToNew);
    return copy;
  }

  /** 按策略、难度倾向和知识点范围从题池抽取 k 道不重复题目 */
  function pickQuestions(pool, k, opts) {
    const { strategy, difficulty, topics } = opts;
    let candidates = pool.filter((q) => topics.includes(q.topic));
    if (candidates.length < k) candidates = pool.slice(); // 范围过窄时自动回退全池确保凑满考纲题量

    // 按优先级给每题打权排序（加入随机抖动保证每次不同）
    const scored = candidates.map((q) => {
      let weight = Math.random() * 10;
      const isWrong = Boolean(store.wrongIds[q.id]);
      const isSeen = Boolean(store.seenIds[q.id]);
      if (strategy === "smart") {
        if (isWrong) weight += 16;
        else if (!isSeen) weight += 12;
      } else if (strategy === "wrong") {
        if (isWrong) weight += 30;
        else if (!isSeen) weight += 6;
      }
      if (difficulty === "easy" && q.difficulty === "easy") weight += 9;
      if (difficulty === "easy" && q.difficulty === "mid") weight += 4;
      if (difficulty === "hard" && q.difficulty === "hard") weight += 10;
      if (difficulty === "hard" && q.difficulty === "mid") weight += 4;
      return { q, weight };
    });
    scored.sort((a, b) => b.weight - a.weight);
    return scored.slice(0, k).map((x) => JSON.parse(JSON.stringify(x.q)));
  }

  /** 核心：临时生成一套全新试卷 */
  function generateNewPaper(opts) {
    const isStd = opts.blueprint === "standard";
    const needS = isStd ? 10 : 5;
    const needB = isStd ? 5 : 3;
    const needJ = isStd ? 5 : 3;
    const needR = isStd ? 8 : 4;

    // 1) 视开关混入现场参数化动态题
    const dynSingle = opts.parametric && opts.topics.includes("struct") ? [genEnumSingle()] : [];
    const dynBlank = opts.parametric && opts.topics.includes("basic") ? [genCommaBlank()] : [];
    const dynReadPool = [];
    if (opts.parametric) {
      const builders = [genLogicReading, genSwitchReading, genPtrReading];
      shuffle(builders).slice(0, isStd ? 2 : 1).forEach((fn) => dynReadPool.push(fn()));
    }

    let singles = dynSingle.concat(pickQuestions(BANK.single, needS - dynSingle.length, opts));
    if (opts.shuffleOpts) {
      singles = singles.map((q) => (q.isDynamic ? q : shuffleSingleOptions(q)));
    }
    singles = shuffle(singles).map((q, i) => ({ ...q, paperNum: i + 1 }));

    const blanks = shuffle(dynBlank.concat(pickQuestions(BANK.blank, needB - dynBlank.length, opts)))
      .map((q, i) => ({ ...q, paperNum: i + 1 }));

    const judges = shuffle(pickQuestions(BANK.judge, needJ, opts))
      .map((q, i) => ({ ...q, paperNum: i + 1 }));

    const readings = shuffle(dynReadPool.concat(pickQuestions(BANK.reading, needR - dynReadPool.length, opts)))
      .map((q, i) => ({ ...q, paperNum: i + 1 }));

    const codeFill = isStd ? pickQuestions(BANK.codeFill, 1, opts)[0] : null;

    // 标记抽中静态题为已见（供后续“智能防重”优先抽未做题）
    [...singles, ...blanks, ...judges, ...readings].forEach((q) => {
      if (!q.isDynamic) store.seenIds[q.id] = true;
    });
    if (codeFill) store.seenIds[codeFill.id] = true;

    store.seq += 1;
    const tag = `C-${String(store.seq).padStart(2, "0")}`;
    const totalScore = needS * 2 + needB * 2 + needJ * 2 + needR * 5 + (codeFill ? 20 : 0);
    const exam = {
      id: uid("exam"),
      code: tag,
      title: `临时模拟卷 #${tag}${isStd ? "（标准考纲卷）" : "（快速热身卷）"}`,
      createdAt: new Date().toLocaleString("zh-CN", { hour12: false }),
      durationMinutes: isStd ? 90 : 30,
      remainingSec: (isStd ? 90 : 30) * 60,
      totalScore,
      strategyLabel: opts.strategy === "smart" ? "智能防重" : opts.strategy === "wrong" ? "错题强化" : "完全随机",
      hasDynamic: Boolean(dynSingle.length || dynBlank.length || dynReadPool.length),
      phase: "running", // running | finished
      answers: {},
      overrides: {},
      lastScore: null,
      single: singles,
      blank: blanks,
      judge: judges,
      reading: readings,
      codeFill,
    };
    store.examHistory.unshift(exam);
    if (store.examHistory.length > 25) store.examHistory.pop(); // 仅保留最近 25 套防 localStorage 膨胀
    saveStore();
    return exam;
  }

  // ---------------------- 判分辅助 ----------------------
  const normBlank = (s) => String(s || "").replace(/\s+/g, "").replace(/;+$/, "");
  const normOutput = (s) => String(s || "").replace(/\r\n/g, "\n").split("\n").map((x) => x.replace(/\s+$/g, "")).join("\n").replace(/^\n+|\n+$/g, "");
  // preserveSpace 为 true 时仅剥离末尾分号与尾随换行，严格保留前导/内部空格（如 scanf " %c"）
  const matchSlot = (u, accepts, preserveSpace) => {
    if (preserveSpace) {
      const rawU = String(u || "").replace(/;+$/, "").replace(/\r?\n/g, "");
      return rawU.length > 0 && accepts.some((c) => String(c || "").replace(/;+$/, "") === rawU);
    }
    const nu = normBlank(u);
    return Boolean(nu) && accepts.some((c) => normBlank(c) === nu);
  };

  function evaluateExam(ex) {
    const res = { total: 0, max: ex.totalScore, sections: {}, items: {} };
    let gs = 0;
    ex.single.forEach((q) => {
      const ok = String(ex.answers[q.id] || "").toUpperCase() === q.answer;
      res.items[q.id] = { ok, got: ok ? 2 : 0, max: 2 };
      gs += ok ? 2 : 0;
    });
    res.sections.single = { label: "单选", got: gs, max: ex.single.length * 2 };

    let gb = 0;
    ex.blank.forEach((q) => {
      const per = 2 / q.blanks.length;
      let qGot = 0;
      const usedMulti = new Set(); // 针对可互换多空（如 fileio-b5），禁止两空填同一个答案白拿满分
      const slots = q.blanks.map((b) => {
        const key = `${q.id}-${b.index}`;
        const rawAns = ex.answers[key];
        const autoBase = matchSlot(rawAns, b.accepts, Boolean(b.preserveSpace));
        let auto = autoBase;
        if (auto && q.id === "fileio-b5") {
          const canon = normBlank(rawAns).replace(/\(\)$/, "");
          if (usedMulti.has(canon)) auto = false;
          else usedMulti.add(canon);
        }
        const ok = Object.prototype.hasOwnProperty.call(ex.overrides, key) ? ex.overrides[key] : auto;
        if (ok) qGot += per;
        return { key, ok, answer: b.answer };
      });
      qGot = Math.round(qGot * 10) / 10;
      gb += qGot;
      res.items[q.id] = { ok: slots.every((x) => x.ok), got: qGot, max: 2, slots };
    });
    res.sections.blank = { label: "填空", got: Math.round(gb * 10) / 10, max: ex.blank.length * 2 };

    let gj = 0;
    ex.judge.forEach((q) => {
      const ok = String(ex.answers[q.id] || "").toUpperCase() === q.answer;
      res.items[q.id] = { ok, got: ok ? 2 : 0, max: 2 };
      gj += ok ? 2 : 0;
    });
    res.sections.judge = { label: "判断", got: gj, max: ex.judge.length * 2 };

    let gr = 0;
    ex.reading.forEach((q) => {
      const auto = normOutput(ex.answers[q.id]) !== "" && normOutput(ex.answers[q.id]) === normOutput(q.answer);
      const ok = Object.prototype.hasOwnProperty.call(ex.overrides, q.id) ? ex.overrides[q.id] : auto;
      res.items[q.id] = { ok, got: ok ? 5 : 0, max: 5 };
      gr += ok ? 5 : 0;
    });
    res.sections.reading = { label: "程序阅读", got: gr, max: ex.reading.length * 5 };

    if (ex.codeFill) {
      const cf = ex.codeFill;
      let gc = 0;
      const slots = cf.blanks.map((b) => {
        const key = `${cf.id}-${b.num}`;
        const auto = matchSlot(ex.answers[key], b.accepts);
        const ok = Object.prototype.hasOwnProperty.call(ex.overrides, key) ? ex.overrides[key] : auto;
        if (ok) gc += 2;
        return { key, num: b.num, ok, answer: b.answer };
      });
      res.sections.codeFill = { label: "程序填空", got: gc, max: 20 };
      res.items[cf.id] = { ok: slots.every((x) => x.ok), got: gc, max: 20, slots };
    }

    res.total = Math.round(Object.values(res.sections).reduce((a, s) => a + s.got, 0) * 10) / 10;
    return res;
  }

  // ---------------------- 通用题目卡片渲染（考场与自由练习复用） ----------------------
  function renderSingleCard(q, ctx) {
    const u = ctx.answers[q.id] || "";
    const show = ctx.isRevealed(q.id);
    const ok = u === q.answer;
    const opts = ["A", "B", "C", "D"].map((k) => {
      let cls = "";
      if (show) {
        if (k === q.answer) cls = " opt-right";
        else if (k === u && u !== q.answer) cls = " opt-wrong";
      }
      return `<label class="opt-label${cls}"><input type="radio" name="${ctx.ns}-${q.id}" data-radio-qid="${q.id}" value="${k}" ${u === k ? "checked" : ""} /><span><b class="opt-key">${k}.</b>${escHtml(q.options[k])}</span></label>`;
    }).join("");
    const maxLen = Math.max(...Object.values(q.options).map((x) => x.length));
    return `
      <article class="q-card${show ? (ok ? " state-ok" : " state-wrong") : ""}" id="card-${q.id}">
        <div class="q-head">
          <div class="q-title">
            <span class="q-num">${ctx.labelPrefix || "单选"} ${q.paperNum || ""}</span>${escHtml(q.stem)}
            <span class="q-tag">${escHtml(TOPIC_NAME[q.topic] || q.topic)}</span>
            ${q.isDynamic ? `<span class="q-tag dyn">现造动态题</span>` : ""}
          </div>
          <div class="q-actions">${ctx.actionsHtml(q.id, show)}</div>
        </div>
        ${q.code ? `<div class="code-wrap"><pre>${highlightCCode(q.code)}</pre></div>` : ""}
        <div class="opts-grid${maxLen > 32 ? " single-col" : ""}">${opts}</div>
        ${show ? `<div class="exp-box ${ok ? "is-ok" : "is-wrong"}">
          <div class="exp-head"><span class="verdict-badge ${ok ? "ok" : "wrong"}">${ok ? "✅ 正确" : "❌ 有误"}</span><span>答案：<code>${q.answer}</code></span></div>
          <div>${escHtml(q.explanation)}</div>
        </div>` : ""}
      </article>`;
  }

  function renderBlankCard(q, ctx) {
    const show = ctx.isRevealed(q.id);
    const usedMulti = new Set();
    const slotEvs = q.blanks.map((b) => {
      const key = `${q.id}-${b.index}`;
      const rawAns = ctx.answers[key];
      let auto = matchSlot(rawAns, b.accepts, Boolean(b.preserveSpace));
      if (auto && q.id === "fileio-b5") {
        const canon = normBlank(rawAns).replace(/\(\)$/, "");
        if (usedMulti.has(canon)) auto = false;
        else usedMulti.add(canon);
      }
      const ok = Object.prototype.hasOwnProperty.call(ctx.overrides, key) ? ctx.overrides[key] : auto;
      return { b, key, ok };
    });
    const allOk = slotEvs.every((x) => x.ok);
    const inputs = slotEvs.map((s) => `
      <div class="blank-field">
        <label for="inp-${ctx.ns}-${s.key}">第 ${s.b.index} 空</label>
        <input id="inp-${ctx.ns}-${s.key}" class="text-input${show ? (s.ok ? " input-ok" : " input-wrong") : ""}" type="text" value="${escHtml(ctx.answers[s.key] || "")}" placeholder="输入答案…" data-ans-key="${s.key}" />
      </div>`).join("");
    const ovRow = show ? `<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px">${slotEvs.map((s) => {
      const hasOv = Object.prototype.hasOwnProperty.call(ctx.overrides, s.key);
      return `<span class="small" style="display:inline-flex;align-items:center;gap:4px">空${s.b.index}: <code>${escHtml(s.b.answer)}</code>
        <button type="button" class="override-btn${s.ok && hasOv ? " active-ok" : ""}" data-override="${s.key}" data-val="1">对</button>
        <button type="button" class="override-btn${!s.ok && hasOv ? " active-wrong" : ""}" data-override="${s.key}" data-val="0">错</button></span>`;
    }).join("")}</div>` : "";
    return `
      <article class="q-card${show ? (allOk ? " state-ok" : " state-wrong") : ""}" id="card-${q.id}">
        <div class="q-head">
          <div class="q-title">
            <span class="q-num">${ctx.labelPrefix || "填空"} ${q.paperNum || ""}</span>${escHtml(q.stem)}
            <span class="q-tag">${escHtml(TOPIC_NAME[q.topic] || q.topic)}</span>
            ${q.isDynamic ? `<span class="q-tag dyn">现造动态题</span>` : ""}
          </div>
          <div class="q-actions">${ctx.actionsHtml(q.id, show)}</div>
        </div>
        <div class="blank-inputs">${inputs}</div>
        ${show ? `<div class="exp-box ${allOk ? "is-ok" : "is-wrong"}">
          <div class="exp-head"><span class="verdict-badge ${allOk ? "ok" : "wrong"}">${allOk ? "✅ 全部正确" : "❌ 有待订正"}</span></div>
          <div><strong>参考答案：</strong>${escHtml(q.rawAnswer)}</div>
          ${ovRow}
          <div style="margin-top:6px"><strong>解析：</strong>${escHtml(q.explanation)}</div>
        </div>` : ""}
      </article>`;
  }

  function renderJudgeCard(q, ctx) {
    const u = ctx.answers[q.id] || "";
    const show = ctx.isRevealed(q.id);
    const ok = u === q.answer;
    const opts = [["T", "√ 正确"], ["F", "× 错误"]].map(([val, lbl]) => {
      let cls = "";
      if (show) {
        if (val === q.answer) cls = " opt-right";
        else if (val === u && u !== q.answer) cls = " opt-wrong";
      }
      return `<label class="opt-label${cls}"><input type="radio" name="${ctx.ns}-${q.id}" data-radio-qid="${q.id}" value="${val}" ${u === val ? "checked" : ""} /><span>${lbl}</span></label>`;
    }).join("");
    return `
      <article class="q-card${show ? (ok ? " state-ok" : " state-wrong") : ""}" id="card-${q.id}">
        <div class="q-head">
          <div class="q-title"><span class="q-num">${ctx.labelPrefix || "判断"} ${q.paperNum || ""}</span>${escHtml(q.stem)}<span class="q-tag">${escHtml(TOPIC_NAME[q.topic] || q.topic)}</span></div>
          <div class="q-actions">${ctx.actionsHtml(q.id, show)}</div>
        </div>
        <div class="opts-grid">${opts}</div>
        ${show ? `<div class="exp-box ${ok ? "is-ok" : "is-wrong"}">
          <div class="exp-head"><span class="verdict-badge ${ok ? "ok" : "wrong"}">${ok ? "✅ 正确" : "❌ 有误"}</span><span>答案：<code>${q.answer === "T" ? "√ 正确" : "× 错误"}</code></span></div>
          <div>${escHtml(q.explanation)}</div>
        </div>` : ""}
      </article>`;
  }

  function renderReadingCard(q, ctx) {
    const u = ctx.answers[q.id] || "";
    const show = ctx.isRevealed(q.id);
    const auto = normOutput(u) !== "" && normOutput(u) === normOutput(q.answer);
    const ok = Object.prototype.hasOwnProperty.call(ctx.overrides, q.id) ? ctx.overrides[q.id] : auto;
    const hasOv = Object.prototype.hasOwnProperty.call(ctx.overrides, q.id);
    return `
      <article class="q-card${show ? (ok ? " state-ok" : " state-wrong") : ""}" id="card-${q.id}">
        <div class="q-head">
          <div class="q-title">
            <span class="q-num">${ctx.labelPrefix || "阅读"} ${q.paperNum || ""}</span>${escHtml(q.title)}
            <span class="q-tag">${escHtml(TOPIC_NAME[q.topic] || q.topic)}</span>
            ${q.isDynamic ? `<span class="q-tag dyn">现造动态题</span>` : ""}
          </div>
          <div class="q-actions">${ctx.actionsHtml(q.id, show)}</div>
        </div>
        ${q.prompt ? `<p class="q-desc">${escHtml(q.prompt)}</p>` : ""}
        <div class="code-wrap"><pre>${highlightCCode(q.code)}</pre></div>
        <textarea class="text-area${show ? (ok ? " input-ok" : " input-wrong") : ""}" data-ans-key="${q.id}" placeholder="${escHtml(q.hint || "请写出程序的完整屏幕输出…")}">${escHtml(u)}</textarea>
        ${show ? `<div class="exp-box ${ok ? "is-ok" : "is-wrong"}">
          <div class="exp-head">
            <span class="verdict-badge ${ok ? "ok" : "wrong"}">${ok ? "✅ 正确" : "❌ 有误"}</span>
            <span class="override-btns">
              <button type="button" class="override-btn${ok && hasOv ? " active-ok" : ""}" data-override="${q.id}" data-val="1">判对</button>
              <button type="button" class="override-btn${!ok && hasOv ? " active-wrong" : ""}" data-override="${q.id}" data-val="0">判错</button>
            </span>
          </div>
          <div class="diff-compare">
            <div class="diff-box"><strong>你的输出</strong><pre>${escHtml(u || "(未作答)")}</pre></div>
            <div class="diff-box"><strong>标准输出</strong><pre>${escHtml(q.answer)}</pre></div>
          </div>
          <div><strong>追踪解析：</strong>${escHtml(q.explanation)}</div>
        </div>` : ""}
      </article>`;
  }

  function renderCodeFillCard(cf, ctx) {
    const show = ctx.isRevealed(cf.id);
    const slotEvs = cf.blanks.map((b) => {
      const key = `${cf.id}-${b.num}`;
      const auto = matchSlot(ctx.answers[key], b.accepts);
      const ok = Object.prototype.hasOwnProperty.call(ctx.overrides, key) ? ctx.overrides[key] : auto;
      return { b, key, ok };
    });
    const got = slotEvs.filter((s) => s.ok).length * 2;
    const inputs = slotEvs.map((s) => `
      <div class="blank-field">
        <label for="inp-${ctx.ns}-${s.key}">第 (${s.b.num}) 空</label>
        <input id="inp-${ctx.ns}-${s.key}" class="text-input${show ? (s.ok ? " input-ok" : " input-wrong") : ""}" type="text" value="${escHtml(ctx.answers[s.key] || "")}" placeholder="补全代码…" data-ans-key="${s.key}" />
      </div>`).join("");
    return `
      <article class="q-card${show ? (got === 20 ? " state-ok" : " state-wrong") : ""}" id="card-${cf.id}">
        <div class="q-head">
          <div class="q-title"><span class="q-num">程序填空</span>${escHtml(cf.title)}<span class="q-tag">${escHtml(TOPIC_NAME[cf.topic] || cf.topic)}</span></div>
          <div class="q-actions">${ctx.actionsHtml(cf.id, show)}</div>
        </div>
        <p class="q-desc">${escHtml(cf.description)}</p>
        <div class="code-wrap"><pre>${highlightCCode(cf.code, { answers: ctx.answers, keyPrefix: `${cf.id}-`, idPrefix: `${ctx.ns}-${cf.id}-` })}</pre></div>
        <div class="blank-inputs">${inputs}</div>
        ${show ? `<div class="exp-box ${got === 20 ? "is-ok" : "is-wrong"}">
          <div class="exp-head"><span class="verdict-badge ${got === 20 ? "ok" : "wrong"}">得分：${got} / 20 分</span></div>
          <div style="display:grid;gap:6px">${slotEvs.map((s) => {
            const hasOv = Object.prototype.hasOwnProperty.call(ctx.overrides, s.key);
            return `<div class="small" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
              <b>(${s.b.num})</b> <code>${escHtml(s.b.answer)}</code> — ${escHtml(s.b.explanation)}
              <button type="button" class="override-btn${s.ok && hasOv ? " active-ok" : ""}" data-override="${s.key}" data-val="1">对</button>
              <button type="button" class="override-btn${!s.ok && hasOv ? " active-wrong" : ""}" data-override="${s.key}" data-val="0">错</button>
            </div>`;
          }).join("")}</div>
          <p class="small" style="margin:8px 0 0"><strong>GCC 实跑验证输出：</strong>${escHtml(cf.verifyOutput)}</p>
          <details class="ref-details"><summary>展开完整参考代码（含逐步中文注释）</summary><div class="code-wrap"><pre>${highlightCCode(cf.refCode)}</pre></div></details>
        </div>` : ""}
      </article>`;
  }

  // ---------------------- 视图 1：动态组卷与自由练习首页 ----------------------
  function switchView(name) {
    $("viewStart").classList.toggle("hidden", name !== "start");
    $("viewExam").classList.toggle("hidden", name !== "exam");
    $("viewPractice").classList.toggle("hidden", name !== "practice");
    if (name !== "exam") {
      stopTimer();
      $("timerBox").classList.add("hidden");
      $("btnToggleSheet").classList.add("hidden");
      $("btnSubmitTop").classList.add("hidden");
      $("examModeBadge").classList.add("hidden");
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderStartView() {
    activeExam = null;
    switchView("start");
    $("headerSub").textContent = "动态组卷 · GCC 核验";
    $("bankSummaryText").textContent =
      `单选 ${BANK.single.length} · 填空 ${BANK.blank.length} · 判断 ${BANK.judge.length} · 阅读 ${BANK.reading.length} · 程序填空 ${BANK.codeFill.length} · 5 类造题`;

    // 初始化 8 大模块复选框（只渲染一次避免丢勾选）
    if (!$("cfgTopicBoxes").children.length) {
      $("cfgTopicBoxes").innerHTML = DATA.topics.map((t) =>
        `<label class="topic-chip"><input type="checkbox" value="${t.id}" checked /><span>${escHtml(t.name)}</span></label>`
      ).join("");
    }

    const totalPool = BANK.single.length + BANK.blank.length + BANK.judge.length + BANK.reading.length + BANK.codeFill.length;
    const masteredCnt = Object.keys(store.masteredIds).length;
    const wrongCnt = Object.keys(store.wrongIds).length;
    $("practiceStatsGrid").innerHTML = `
      <div class="stat-mini"><strong>${totalPool}</strong><span>母题库总量</span></div>
      <div class="stat-mini"><strong>${masteredCnt}</strong><span>已掌握</span></div>
      <div class="stat-mini"><strong style="color:var(--err)">${wrongCnt}</strong><span>错题本</span></div>`;

    $("historyCount").textContent = `${store.examHistory.length} 套`;
    const list = $("historyList");
    if (!store.examHistory.length) {
      list.innerHTML = `<p class="muted small" style="margin:6px 0">还没有临时出过试卷～点击上方「🎲 临时出一套新试卷」立即开考吧！</p>`;
      return;
    }
    list.innerHTML = store.examHistory.map((ex) => {
      const done = ex.phase === "finished";
      return `
        <div class="hist-row">
          <div class="hist-info">
            <strong>${escHtml(ex.title)}</strong>
            <span class="hist-badge${done ? " done" : ""}">${done ? `已交卷 ${ex.lastScore}/${ex.totalScore}` : "作答进行中"}</span>
            <div class="muted small" style="margin-top:3px">${escHtml(ex.createdAt)} · ${escHtml(ex.strategyLabel)}${ex.hasDynamic ? " · 含现场动态题" : ""}</div>
          </div>
          <div class="hist-actions">
            <button type="button" class="btn btn-sm btn-ghost" data-print-paper-hist="${ex.id}">🖨️ 试卷</button>
            <button type="button" class="btn btn-sm btn-ghost" data-print-ans-hist="${ex.id}">📋 答案</button>
            <button type="button" class="btn btn-sm btn-primary" data-open-hist="${ex.id}">${done ? "复盘解析" : "继续作答"}</button>
            <button type="button" class="btn btn-sm btn-ghost danger-text" data-del-hist="${ex.id}">删除</button>
          </div>
        </div>`;
    }).join("");

    list.querySelectorAll("[data-open-hist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ex = store.examHistory.find((x) => x.id === btn.dataset.openHist);
        if (ex) openExam(ex);
      });
    });
    list.querySelectorAll("[data-del-hist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        store.examHistory = store.examHistory.filter((x) => x.id !== btn.dataset.delHist);
        saveStore();
        renderStartView();
        showToast("已删除该条历史试卷");
      });
    });
    // 历史列表支持一键打印空白试卷或参考答案
    list.querySelectorAll("[data-print-paper-hist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ex = store.examHistory.find((x) => x.id === btn.dataset.printPaperHist);
        if (ex) printCExam(ex, "paper");
      });
    });
    list.querySelectorAll("[data-print-ans-hist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ex = store.examHistory.find((x) => x.id === btn.dataset.printAnsHist);
        if (ex) printCExam(ex, "answer");
      });
    });
  }

  // ---------------------- 视图 2：临时试卷考场 ----------------------
  function stopTimer() { clearInterval(timerHandle); timerHandle = null; }
  function fmtClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }
  function updateTimerUI() {
    if (!activeExam || activeExam.phase !== "running") {
      $("timerBox").classList.add("hidden");
      return;
    }
    $("timerBox").classList.remove("hidden");
    $("timerText").textContent = fmtClock(activeExam.remainingSec);
    $("timerBox").classList.toggle("urgent", activeExam.remainingSec <= 300);
  }
  function startTimer() {
    stopTimer();
    if (!activeExam || activeExam.phase !== "running") return;
    updateTimerUI();
    timerHandle = setInterval(() => {
      activeExam.remainingSec = Math.max(0, activeExam.remainingSec - 1);
      updateTimerUI();
      if (activeExam.remainingSec % 5 === 0) saveStore();
      if (activeExam.remainingSec <= 0) {
        stopTimer();
        finishExam(true);
      }
    }, 1000);
  }

  function openExam(exam) {
    activeExam = exam;
    switchView("exam");
    $("activePaperTitle").textContent = exam.title;
    $("activePaperSub").textContent = `${exam.createdAt} · ${exam.strategyLabel} · 满分 ${exam.totalScore} 分${exam.hasDynamic ? " · 含现场动态参数题" : ""}`;
    $("headerSub").textContent = exam.code;
    $("btnToggleSheet").classList.remove("hidden");

    const badge = $("examModeBadge");
    badge.classList.remove("hidden");
    badge.textContent = exam.phase === "finished" ? "已交卷批改" : "限时模拟考";

    $("btnSubmitTop").classList.toggle("hidden", exam.phase === "finished");
    $("btnSubmitSheet").classList.toggle("hidden", exam.phase === "finished");
    $("btnRetakeSheet").classList.toggle("hidden", exam.phase !== "finished");
    $("chkWrongOnly").checked = false;
    $("chkFlagOnly").checked = false;

    renderExamBody();
    renderSheet();
    if (exam.phase === "running") startTimer();
    else updateTimerUI();
  }

  function renderExamBody() {
    const ex = activeExam;
    const ev = evaluateExam(ex);
    const wrongOnly = $("chkWrongOnly").checked;
    const flagOnly = $("chkFlagOnly").checked;

    const banner = $("resultBanner");
    if (ex.phase === "finished") {
      const pct = (ev.total / ev.max) * 100;
      const grade = pct >= 90 ? "A · 优秀" : pct >= 80 ? "B · 良好" : pct >= 60 ? "C · 及格" : "D · 需冲刺";
      const gCls = pct >= 80 ? "" : pct >= 60 ? " mid" : " low";
      banner.classList.remove("hidden");
      banner.innerHTML = `<div class="score-hero"><strong>${ev.total}</strong><span class="muted">/ ${ev.max} 分</span><span class="grade-badge${gCls}">${grade}</span></div>
        <div class="breakdown-chips">${Object.values(ev.sections).map((s) => `<span class="breakdown-chip">${s.label} <b>${s.got}</b>/${s.max}</span>`).join("")}</div>`;
    } else banner.classList.add("hidden");

    const ctx = {
      ns: "ex",
      answers: ex.answers,
      overrides: ex.overrides,
      isRevealed: () => ex.phase === "finished",
      actionsHtml: (qid) => `<button type="button" class="flag-btn${store.flagIds[qid] ? " flagged" : ""}" data-flag="${qid}">${store.flagIds[qid] ? "已标疑" : "标疑"}</button>`,
    };

    const showItem = (qid) => {
      if (flagOnly && !store.flagIds[qid]) return false;
      if (wrongOnly && ex.phase === "finished" && ev.items[qid] && ev.items[qid].ok) return false;
      return true;
    };

    const parts = [];
    const sHtml = ex.single.filter((q) => showItem(q.id)).map((q) => renderSingleCard(q, { ...ctx, labelPrefix: "单选" })).join("");
    if (sHtml) parts.push(`<section class="section-block"><div class="section-head"><h3>一、单项选择题</h3><span>${ex.single.length} 题 × 2 分</span></div>${sHtml}</section>`);
    const bHtml = ex.blank.filter((q) => showItem(q.id)).map((q) => renderBlankCard(q, { ...ctx, labelPrefix: "填空" })).join("");
    if (bHtml) parts.push(`<section class="section-block"><div class="section-head"><h3>二、填空题</h3><span>${ex.blank.length} 题 × 2 分</span></div>${bHtml}</section>`);
    const jHtml = ex.judge.filter((q) => showItem(q.id)).map((q) => renderJudgeCard(q, { ...ctx, labelPrefix: "判断" })).join("");
    if (jHtml) parts.push(`<section class="section-block"><div class="section-head"><h3>三、判断题</h3><span>${ex.judge.length} 题 × 2 分</span></div>${jHtml}</section>`);
    const rHtml = ex.reading.filter((q) => showItem(q.id)).map((q) => renderReadingCard(q, { ...ctx, labelPrefix: "阅读" })).join("");
    if (rHtml) parts.push(`<section class="section-block"><div class="section-head"><h3>四、程序阅读题</h3><span>${ex.reading.length} 题 × 5 分</span></div>${rHtml}</section>`);
    if (ex.codeFill && showItem(ex.codeFill.id)) {
      parts.push(`<section class="section-block"><div class="section-head"><h3>五、程序填空题</h3><span>1 大题 10 空 × 2 分 = 20 分</span></div>${renderCodeFillCard(ex.codeFill, ctx)}</section>`);
    }

    $("questionsContainer").innerHTML = parts.length ? parts.join("") : `<div class="q-card" style="text-align:center;padding:36px"><p class="muted">当前筛选条件下没有题目啦～</p></div>`;
    bindContainerEvents($("questionsContainer"), ex.answers, ex.overrides, () => {
      if (ex.phase === "finished") {
        const ev2 = evaluateExam(ex);
        ex.lastScore = ev2.total;
        // 交卷后手动判对/判错时同步更新错题本与已掌握集合
        Object.entries(ev2.items).forEach(([qid, rec]) => {
          if (qid.startsWith("dyn-")) return;
          if (rec.ok) { store.masteredIds[qid] = true; delete store.wrongIds[qid]; }
          else { store.wrongIds[qid] = true; delete store.masteredIds[qid]; }
        });
      }
      saveStore();
      renderExamBody();
      renderSheet();
    }, () => { saveStore(); renderSheet(); });
  }

  function isAnswered(q, type, answers) {
    if (type === "blank") return q.blanks.some((b) => Boolean((answers[`${q.id}-${b.index}`] || "").trim()));
    if (type === "codeFill") return q.blanks.some((b) => Boolean((answers[`${q.id}-${b.num}`] || "").trim()));
    return Boolean((answers[q.id] || "").trim());
  }

  function renderSheet() {
    if (!activeExam) return;
    const ex = activeExam;
    const ev = evaluateExam(ex);
    const groups = [
      { title: "一、单选", type: "single", list: ex.single },
      { title: "二、填空", type: "blank", list: ex.blank },
      { title: "三、判断", type: "judge", list: ex.judge },
      { title: "四、阅读", type: "reading", list: ex.reading },
    ];
    if (ex.codeFill) groups.push({ title: "五、程序填空", type: "codeFill", list: [ex.codeFill] });

    let total = 0, done = 0;
    $("sheetGridWrap").innerHTML = groups.map((g) => {
      const dots = g.list.map((q) => {
        total++;
        const ans = isAnswered(q, g.type, ex.answers);
        if (ans) done++;
        const cls = ["sheet-num"];
        if (ex.phase === "finished" && ev.items[q.id]) cls.push(ev.items[q.id].ok ? "right" : "wrong");
        else if (ans) cls.push("answered");
        if (store.flagIds[q.id]) cls.push("flagged");
        return `<button type="button" class="${cls.join(" ")}" data-jump="${q.id}">${q.paperNum || "综合"}</button>`;
      }).join("");
      return `<div><div class="sheet-group-title">${g.title}</div><div class="sheet-dots">${dots}</div></div>`;
    }).join("");
    $("sheetProgressText").textContent = `${done} / ${total}`;
    $("sheetProgressBar").value = total ? Math.round((done / total) * 100) : 0;
    $("sheetGridWrap").querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const el = document.getElementById(`card-${btn.dataset.jump}`);
        if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); $("sheetAside").classList.remove("open"); }
      });
    });
  }

  function finishExam(auto) {
    if (!activeExam) return;
    stopTimer();
    const ex = activeExam;
    ex.phase = "finished";
    const ev = evaluateExam(ex);
    ex.lastScore = ev.total;
    // 自动将错题收入错题本、做对的静态题移出或标记掌握
    Object.entries(ev.items).forEach(([qid, rec]) => {
      if (qid.startsWith("dyn-")) return;
      if (rec.ok) { store.masteredIds[qid] = true; delete store.wrongIds[qid]; }
      else { store.wrongIds[qid] = true; }
    });
    saveStore();
    openExam(ex);
    showToast(auto ? "时间到，已自动交卷评分！" : `交卷成功！得分 ${ev.total} / ${ev.max} 分，错题已自动收录`);
  }

  // ---------------------- 视图 3：自由练习大厅 ----------------------
  function getFullPracticePool() {
    const out = [];
    BANK.single.forEach((q) => out.push({ ...q, __type: "single" }));
    BANK.blank.forEach((q) => out.push({ ...q, __type: "blank" }));
    BANK.judge.forEach((q) => out.push({ ...q, __type: "judge" }));
    BANK.reading.forEach((q) => out.push({ ...q, __type: "reading" }));
    BANK.codeFill.forEach((q) => out.push({ ...q, __type: "codeFill" }));
    if (BANK.fileExtra) {
      out.push({ ...BANK.fileExtra.debug, __type: "debug" });
      BANK.fileExtra.short.forEach((q) => out.push({ ...q, __type: "short" }));
      BANK.fileExtra.coding.forEach((q) => out.push({ ...q, __type: "coding" }));
    }
    return out;
  }

  function openPractice(presetStatus) {
    switchView("practice");
    $("headerSub").textContent = "自由练习大厅（不限时）";
    if (!$("pracTopic").children.length) {
      $("pracTopic").innerHTML = `<option value="all">全部知识点</option>` +
        DATA.topics.map((t) => `<option value="${t.id}">${escHtml(t.name)}</option>`).join("");
    }
    if (presetStatus) $("pracStatus").value = presetStatus;
    applyPracticeFilter(false);
  }

  function applyPracticeFilter(doShuffle, limitN) {
    practiceTempDyn = [];
    const tVal = $("pracType").value;
    const tpVal = $("pracTopic").value;
    const stVal = $("pracStatus").value;
    let pool = getFullPracticePool().filter((q) => {
      if (tVal === "fileExtra") {
        if (!["debug", "short", "coding"].includes(q.__type)) return false;
      } else if (tVal !== "all" && q.__type !== tVal) return false;
      if (tpVal !== "all" && q.topic !== tpVal) return false;
      if (stVal === "todo" && (store.seenIds[q.id] || store.masteredIds[q.id])) return false;
      if (stVal === "wrong" && !store.wrongIds[q.id]) return false;
      if (stVal === "flag" && !store.flagIds[q.id]) return false;
      if (stVal === "mastered" && !store.masteredIds[q.id]) return false;
      return true;
    });
    if (doShuffle) pool = shuffle(pool);
    if (limitN) pool = pool.slice(0, limitN);
    practiceItems = pool;
    renderPracticeBody();
  }

  function renderPracticeBody() {
    const items = practiceTempDyn.length ? practiceTempDyn : practiceItems;
    $("pracCountBadge").textContent = `${items.length} 题`;
    const ctx = {
      ns: "pr",
      answers: practiceState.answers,
      overrides: practiceState.overrides,
      isRevealed: (qid) => Boolean(practiceState.revealed[qid]),
      actionsHtml: (qid, show) => `
        <button type="button" class="btn btn-sm btn-ghost" data-reveal="${qid}">${show ? "隐藏解析" : "核对解析"}</button>
        <button type="button" class="flag-btn${store.masteredIds[qid] ? " mastered" : ""}" data-master="${qid}">${store.masteredIds[qid] ? "已掌握" : "标掌握"}</button>
        <button type="button" class="flag-btn${store.flagIds[qid] ? " flagged" : ""}" data-flag="${qid}">${store.flagIds[qid] ? "已标疑" : "标疑"}</button>`,
    };

    if (!items.length) {
      $("practiceContainer").innerHTML = `<div class="q-card" style="text-align:center;padding:38px"><p class="muted">当前筛选下没有题目啦～可以切换筛选条件或点击「✨ 现造 3 道追踪题」。</p></div>`;
      return;
    }

    $("practiceContainer").innerHTML = items.map((q, idx) => {
      const itemWithNum = { ...q, paperNum: idx + 1 };
      if (q.__type === "single") return renderSingleCard(itemWithNum, ctx);
      if (q.__type === "blank") return renderBlankCard(itemWithNum, ctx);
      if (q.__type === "judge") return renderJudgeCard(itemWithNum, ctx);
      if (q.__type === "reading") return renderReadingCard(itemWithNum, ctx);
      if (q.__type === "codeFill") return renderCodeFillCard(itemWithNum, ctx);
      // 文件操作改错 / 简答 / 编程主观卡
      const show = ctx.isRevealed(q.id);
      const refHtml = q.__type === "debug"
        ? `<ul style="margin:4px 0 0;padding-left:18px">${q.answers.map((a) => `<li>${escHtml(a)}</li>`).join("")}</ul>`
        : q.__type === "short"
          ? `<div>${escHtml(q.refAnswer)}</div>`
          : `<div class="code-wrap"><pre>${highlightCCode(q.refCode)}</pre></div>`;
      return `<article class="q-card" id="card-${q.id}">
        <div class="q-head">
          <div class="q-title"><span class="q-num">${q.__type === "debug" ? "改错" : q.__type === "short" ? "简答" : "编程"} ${idx + 1}</span>${escHtml(q.title || q.stem).replace(/\n/g, "<br>")}<span class="q-tag">文件操作</span></div>
          <div class="q-actions">${ctx.actionsHtml(q.id, show)}</div>
        </div>
        ${q.prompt ? `<p class="q-desc">${escHtml(q.prompt)}</p>` : ""}
        ${q.code ? `<div class="code-wrap"><pre>${highlightCCode(q.code)}</pre></div>` : ""}
        <textarea class="text-area" data-ans-key="${q.id}" placeholder="在此记录解题要点或代码…">${escHtml(practiceState.answers[q.id] || "")}</textarea>
        ${show ? `<div class="exp-box"><strong>参考答案：</strong>${refHtml}</div>` : ""}
      </article>`;
    }).join("");

    bindContainerEvents($("practiceContainer"), practiceState.answers, practiceState.overrides, () => renderPracticeBody(), () => {});
  }

  /** 考场与自由练习共享的题目事件绑定 */
  function bindContainerEvents(container, answers, overrides, onRerender, onSilentChange) {
    container.querySelectorAll("[data-radio-qid]").forEach((el) => {
      el.addEventListener("change", () => {
        answers[el.dataset.radioQid] = el.value;
        store.seenIds[el.dataset.radioQid] = true;
        onSilentChange();
        if (activeExam && activeExam.phase === "finished") onRerender();
        else if (!activeExam && practiceState.revealed[el.dataset.radioQid]) onRerender();
      });
    });
    container.querySelectorAll("[data-ans-key]").forEach((el) => {
      el.addEventListener("input", () => {
        answers[el.dataset.ansKey] = el.value;
        onSilentChange();
        const anchor = container.querySelector(`[data-focus-blank="${el.dataset.ansKey}"]`);
        if (anchor) anchor.classList.toggle("filled", Boolean(el.value.trim()));
      });
    });
    container.querySelectorAll("[data-focus-blank]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = document.getElementById(btn.dataset.focusInput || `inp-${btn.dataset.focusBlank}`);
        if (inp) { inp.focus(); inp.scrollIntoView({ behavior: "smooth", block: "center" }); }
      });
    });
    container.querySelectorAll("[data-flag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.flag;
        if (store.flagIds[qid]) delete store.flagIds[qid];
        else store.flagIds[qid] = true;
        saveStore();
        btn.classList.toggle("flagged", Boolean(store.flagIds[qid]));
        btn.textContent = store.flagIds[qid] ? "已标疑" : "标疑";
        if (activeExam) renderSheet();
      });
    });
    container.querySelectorAll("[data-master]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.master;
        if (store.masteredIds[qid]) delete store.masteredIds[qid];
        else { store.masteredIds[qid] = true; delete store.wrongIds[qid]; }
        saveStore();
        btn.classList.toggle("mastered", Boolean(store.masteredIds[qid]));
        btn.textContent = store.masteredIds[qid] ? "已掌握" : "标掌握";
      });
    });
    container.querySelectorAll("[data-reveal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.reveal;
        practiceState.revealed[qid] = !practiceState.revealed[qid];
        store.seenIds[qid] = true;
        saveStore();
        onRerender();
      });
    });
    container.querySelectorAll("[data-override]").forEach((btn) => {
      btn.addEventListener("click", () => {
        overrides[btn.dataset.override] = btn.dataset.val === "1";
        onRerender();
      });
    });
  }

  // ---------------------- 全局事件与导出 ----------------------
  function readConfigAndLaunch() {
    const topics = Array.from(document.querySelectorAll('#cfgTopicBoxes input:checked')).map((el) => el.value);
    if (!topics.length) {
      showToast("请至少勾选 1 个知识点模块！");
      return;
    }
    const opts = {
      blueprint: $("cfgBlueprint").value,
      strategy: $("cfgStrategy").value,
      difficulty: $("cfgDifficulty").value,
      parametric: $("cfgParametric").checked,
      shuffleOpts: $("cfgShuffleOpts").checked,
      topics,
    };
    const exam = generateNewPaper(opts);
    openExam(exam);
    showToast(`已现场生成全新试卷 #${exam.code}！`);
  }

  $("btnGoHome").addEventListener("click", renderStartView);
  $("btnTopPractice").addEventListener("click", () => openPractice("all"));
  $("btnGeneratePaper").addEventListener("click", readConfigAndLaunch);
  $("btnNewFromExam").addEventListener("click", readConfigAndLaunch);
  $("btnTopicsAll").addEventListener("click", () => document.querySelectorAll("#cfgTopicBoxes input").forEach((el) => (el.checked = true)));
  $("btnTopicsCore").addEventListener("click", () => document.querySelectorAll("#cfgTopicBoxes input").forEach((el) => (el.checked = ["pointer", "struct", "file"].includes(el.value))));

  $("btnEnterPractice").addEventListener("click", () => openPractice("all"));
  $("btnPracticeWrong").addEventListener("click", () => {
    openPractice("wrong");
    if (!practiceItems.length) showToast("错题本目前是空的，先做题或抽 5 题快练吧！");
  });
  $("btnQuickFive").addEventListener("click", () => {
    openPractice("all");
    applyPracticeFilter(true, 5);
    showToast("已为你随机抽取 5 题快练！");
  });
  $("btnGenDynamicDrill").addEventListener("click", () => {
    switchView("practice");
    practiceTempDyn = [
      { ...genLogicReading(), __type: "reading" },
      { ...genSwitchReading(), __type: "reading" },
      { ...genPtrReading(), __type: "reading" },
    ];
    $("pracHeading").textContent = "✨ 现场现造 · 3 道动态程序追踪题";
    renderPracticeBody();
    showToast("已现造 3 道全新随机参数追踪题！");
  });

  $("pracType").addEventListener("change", () => applyPracticeFilter(false));
  $("pracTopic").addEventListener("change", () => applyPracticeFilter(false));
  $("pracStatus").addEventListener("change", () => applyPracticeFilter(false));
  $("btnPracShuffle").addEventListener("click", () => applyPracticeFilter(true));
  $("btnPracQuick5").addEventListener("click", () => applyPracticeFilter(true, 5));
  $("btnPracShowAll").addEventListener("click", () => { $("pracHeading").textContent = "📘 自由练习大厅"; applyPracticeFilter(false); });
  $("btnPracDyn3").addEventListener("click", () => $("btnGenDynamicDrill").click());

  $("chkWrongOnly").addEventListener("change", renderExamBody);
  $("chkFlagOnly").addEventListener("change", renderExamBody);
  $("btnToggleSheet").addEventListener("click", () => {
    const open = $("sheetAside").classList.toggle("open");
    $("btnToggleSheet").setAttribute("aria-expanded", String(open));
  });
  $("btnCloseSheet").addEventListener("click", () => {
    $("sheetAside").classList.remove("open");
    $("btnToggleSheet").setAttribute("aria-expanded", "false");
  });

  // ---------------------- C 语言笔试打印试卷 / 打印答案 ----------------------
  function printCExam(ex, mode) {
    if (!ex || !window.EXAM_PRINT) {
      showToast("打印模块未加载，请刷新页面重试");
      return;
    }
    const isAns = mode === "answer";
    const parts = [];

    // 答案模式顶部先输出单选 / 判断快速核对总表
    if (isAns) {
      const cells = [];
      (ex.single || []).forEach((q) => cells.push(`<div class="p-ans-cell"><b>单${q.paperNum}.</b> ${escHtml(q.answer)}</div>`));
      (ex.judge || []).forEach((q) => cells.push(`<div class="p-ans-cell"><b>判${q.paperNum}.</b> ${q.answer === "T" ? "√" : "×"}</div>`));
      if (cells.length) {
        parts.push(`<div class="p-ans-grid-wrap"><div class="p-ans-grid-title">客观选择与判断题答案速查表</div><div class="p-ans-grid">${cells.join("")}</div></div>`);
      }
    }

    // 一、单项选择题
    if (ex.single && ex.single.length) {
      parts.push(`<div class="p-sec-title">一、单项选择题（共 ${ex.single.length} 题，每题 2 分，共 ${ex.single.length * 2} 分）</div>`);
      ex.single.forEach((q) => {
        const stem = `<p class="p-stem"><b class="p-no">${q.paperNum}.</b>${escHtml(q.stem)}</p>`;
        const code = q.code ? `<pre class="p-code">${escHtml(q.code)}</pre>` : "";
        if (!isAns) {
          const maxLen = Math.max(...Object.values(q.options).map((v) => String(v).length));
          const optCls = maxLen <= 14 ? "p-opts-2" : "p-opts";
          const opts = ["A", "B", "C", "D"].map((k) => `<div class="p-opt"><b>${k}.</b> ${escHtml(q.options[k])}</div>`).join("");
          parts.push(`<div class="p-q">${stem}${code}<div class="${optCls}">${opts}</div></div>`);
        } else {
          parts.push(`<div class="p-q">${stem}${code}<div class="p-ans-box"><div class="p-ans-key">答案：${escHtml(q.answer)}. ${escHtml(q.options[q.answer])}</div><div>解析：${escHtml(q.explanation || "")}</div></div></div>`);
        }
      });
    }

    // 二、填空题
    if (ex.blank && ex.blank.length) {
      parts.push(`<div class="p-sec-title">二、填空题（共 ${ex.blank.length} 题，每题 2 分，共 ${ex.blank.length * 2} 分）</div>`);
      ex.blank.forEach((q) => {
        const stem = `<p class="p-stem"><b class="p-no">${q.paperNum}.</b>${escHtml(q.stem)}</p>`;
        const code = q.code ? `<pre class="p-code">${escHtml(q.code)}</pre>` : "";
        if (!isAns) {
          parts.push(`<div class="p-q">${stem}${code}</div>`);
        } else {
          const ansList = (q.blanks || []).map((b) => `(${b.index}) ${escHtml(b.answer)}`).join("；");
          parts.push(`<div class="p-q">${stem}${code}<div class="p-ans-box"><div class="p-ans-key">答案：${ansList}</div><div>解析：${escHtml(q.explanation || "")}</div></div></div>`);
        }
      });
    }

    // 三、判断题
    if (ex.judge && ex.judge.length) {
      parts.push(`<div class="p-sec-title">三、判断题（共 ${ex.judge.length} 题，每题 2 分，共 ${ex.judge.length * 2} 分）</div>`);
      ex.judge.forEach((q) => {
        const stem = `<p class="p-stem"><b class="p-no">${q.paperNum}.</b>${escHtml(q.stem)}${isAns ? "" : "　（　　）"}</p>`;
        if (!isAns) {
          parts.push(`<div class="p-q">${stem}</div>`);
        } else {
          parts.push(`<div class="p-q">${stem}<div class="p-ans-box"><div class="p-ans-key">答案：${q.answer === "T" ? "正确（√）" : "错误（×）"}</div><div>解析：${escHtml(q.explanation || "")}</div></div></div>`);
        }
      });
    }

    // 四、程序阅读题
    if (ex.reading && ex.reading.length) {
      parts.push(`<div class="p-sec-title">四、程序阅读题（写出程序运行结果，共 ${ex.reading.length} 题，每题 5 分，共 ${ex.reading.length * 5} 分）</div>`);
      ex.reading.forEach((q) => {
        const stem = `<p class="p-stem"><b class="p-no">${q.paperNum}.</b>${escHtml(q.title || "写出下列程序的输出结果：")}</p>`;
        // 打印程序阅读题时必须保留题干前提（如 fileio-r1/r2 的初始文件内容）
        const promptHtml = q.prompt ? `<p class="p-note">${escHtml(q.prompt)}</p>` : "";
        const code = `<pre class="p-code">${escHtml(q.code || "")}</pre>`;
        if (!isAns) {
          parts.push(`<div class="p-q">${stem}${promptHtml}${code}<div class="p-write-box h-sm">输出结果：</div></div>`);
        } else {
          parts.push(`<div class="p-q">${stem}${promptHtml}${code}<div class="p-ans-box"><div class="p-ans-key">标准输出：<code>${escHtml(q.answer || "")}</code></div><div>追踪解析：${escHtml(q.explanation || "")}</div></div></div>`);
        }
      });
    }

    // 五、程序填空题
    if (ex.codeFill) {
      const cf = ex.codeFill;
      parts.push(`<div class="p-sec-title">五、程序填空题（共 20 分，每空 2 分）</div>`);
      const desc = `<p class="p-stem"><b>${escHtml(cf.title || "程序填空")}</b>：${escHtml(cf.description || cf.stem || "")}</p>`;
      const code = `<pre class="p-code">${escHtml(cf.code || cf.template || "")}</pre>`;
      if (!isAns) {
        const slotsLine = (cf.blanks || []).map((b) => `(${b.num}) ________________`).join("　　");
        parts.push(`<div class="p-q-flow">${desc}${code}<div class="p-write-box h-sm" style="color:#111;line-height:2">${slotsLine}</div></div>`);
      } else {
        const ansLine = (cf.blanks || []).map((b) => `(${b.num}) <code>${escHtml(b.answer)}</code>`).join("； ");
        const ref = cf.refCode ? `<div style="margin-top:4pt"><b>完整参考代码：</b></div><pre class="p-code">${escHtml(cf.refCode)}</pre>` : "";
        const verify = cf.verifyOutput ? `<div class="p-note"><b>GCC 实跑输出：</b>${escHtml(cf.verifyOutput)}</div>` : "";
        parts.push(`<div class="p-q-flow">${desc}<div class="p-ans-box"><div class="p-ans-key">参考填空：${ansLine}</div>${ref}${verify}</div></div>`);
      }
    }

    window.EXAM_PRINT.printDocument({
      docTitle: `${ex.code}_C语言笔试${isAns ? "参考答案" : "试卷"}`,
      title: `C 语言程序设计笔试试卷 · #${ex.code}`,
      subtitle: isAns ? "参考答案、执行追踪与完整参考代码" : "闭卷笔试模拟卷",
      metaLine: `${ex.strategyLabel} · 满分 ${ex.totalScore} 分 · 时长 ${ex.durationMinutes} 分钟 · 生成时间：${ex.createdAt}`,
      mode,
      bodyHtml: parts.join(""),
    });
  }

  $("btnPrintPaper").addEventListener("click", () => activeExam && printCExam(activeExam, "paper"));
  $("btnPrintAnswer").addEventListener("click", () => activeExam && printCExam(activeExam, "answer"));
  $("btnExportTxt").addEventListener("click", () => {
    if (!activeExam) return;
    const ev = evaluateExam(activeExam);
    const lines = [
      `${activeExam.title} - 成绩单`,
      `生成时间：${activeExam.createdAt}`,
      `总得分：${ev.total} / ${ev.max} 分`,
      `各模块：${Object.values(ev.sections).map((s) => `${s.label} ${s.got}/${s.max}`).join(" | ")}`,
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${activeExam.code}_C笔试成绩单.txt`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    showToast("已导出 .txt 成绩单");
  });

  function openSubmitDlg() {
    if (!activeExam) return;
    $("dlgSubmitMsg").textContent = `确认提交「${activeExam.title}」并立即评分？答错的静态题目会自动收录进错题本。`;
    $("dlgSubmit").showModal();
  }
  $("btnSubmitTop").addEventListener("click", openSubmitDlg);
  $("btnSubmitSheet").addEventListener("click", openSubmitDlg);
  $("dlgSubmit").addEventListener("close", function () {
    const v = this.returnValue; this.returnValue = "";
    if (v === "confirm") finishExam(false);
  });

  $("btnResetPaper").addEventListener("click", () => $("dlgReset").showModal());
  $("btnRetakeSheet").addEventListener("click", () => $("dlgReset").showModal());
  $("dlgReset").addEventListener("close", function () {
    const v = this.returnValue; this.returnValue = "";
    if (v === "reset" && activeExam) {
      activeExam.answers = {};
      activeExam.overrides = {};
      activeExam.phase = "running";
      activeExam.remainingSec = activeExam.durationMinutes * 60;
      activeExam.lastScore = null;
      saveStore();
      openExam(activeExam);
      showToast("已清空本卷作答，重新开考！");
    }
  });

  renderStartView();
})();
