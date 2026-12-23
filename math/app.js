/**
 * 高等数学（上册）纯随机出卷与刷题网站主逻辑（app.js）
 * 核心能力：
 *   1. 三种试卷蓝图（全真期末 100 分 / 快速热身 50 分 / 纯客观速刷 100 分）+ 三种抽题策略（纯随机 / 智能防重 / 错题优先）；
 *   2. 融合 110 道精选课本母题 + 18 类参数化无限造题器 + 本地自定义导入 JSON 题库；
 *   3. 单选/填空自动判分（数学等价 + 漏写 +C 提示），计算/证明题提供分步采分点与一键分档自评；
 *   4. 6 大章节得分率诊断、错题本专项重练、自由刷题大厅、公式速查弹窗与主题跨站同步。
 */
(function () {
  "use strict";

  const DATA = window.MATH_EXAM_DATA;
  const RENDER = window.MATH_RENDER;
  const GEN = window.MATH_GENERATORS;

  if (!DATA || !RENDER || !GEN) {
    document.body.innerHTML = "<p style='padding:24px'>核心脚本未完整加载，请确认 math_render.js / data.js / generators.js 均在同一目录。</p>";
    return;
  }

  const STORAGE_KEY = "math_exam_v1";
  const THEME_KEY = "portal_theme";
  const $ = (id) => document.getElementById(id);

  // 章节快速索引表
  const CH_MAP = {};
  DATA.chapters.forEach((c) => { CH_MAP[c.id] = c; });

  // 试卷蓝图定义
  const BLUEPRINTS = {
    standard: {
      name: "全真期末卷",
      minutes: 120,
      sections: [
        { type: "single", label: "一、单项选择题", count: 6, points: 4 },
        { type: "blank", label: "二、填空题", count: 6, points: 4 },
        { type: "calc", label: "三、计算题", count: 5, points: 8 },
        { type: "proof", label: "四、应用与证明题", count: 1, points: 12 },
      ],
    },
    quick: {
      name: "快速热身卷",
      minutes: 45,
      sections: [
        { type: "single", label: "一、单项选择题", count: 4, points: 4 },
        { type: "blank", label: "二、填空题", count: 4, points: 4 },
        { type: "calc", label: "三、计算题", count: 2, points: 9 },
      ],
    },
    objective: {
      name: "纯客观速刷卷",
      minutes: 60,
      sections: [
        { type: "single", label: "一、单项选择题", count: 15, points: 4 },
        { type: "blank", label: "二、填空题", count: 10, points: 4 },
      ],
    },
  };

  // 填空题快捷数学符号按钮
  const QUICK_SYMS = [
    { label: "π", val: "pi" },
    { label: "∞", val: "inf" },
    { label: "√()", val: "sqrt()" },
    { label: "ln()", val: "ln()" },
    { label: "e^", val: "e^" },
    { label: "1/2", val: "1/2" },
    { label: "-", val: "-" },
    { label: "^", val: "^" },
    { label: "+C", val: "+C" },
  ];

  // ---------------------- 本地状态持久化 ----------------------

  function defaultStore() {
    return {
      seq: 0,
      examHistory: [],    // 历史试卷数组（倒序存放）
      wrongIds: {},       // 错题本：{ qid: snapshot | true }
      masteredIds: {},    // 已掌握：{ qid: true }
      flagIds: {},        // 标疑：{ qid: true }
      seenIds: {},        // 已出过（智能防重用）
      customBank: [],     // 用户通过 JSON 导入的原书例题（每项含 type）
    };
  }

  let store = loadStore();
  let activeExam = null;
  let timerHandle = null;
  let toastTimer = null;
  let practiceTempDyn = [];
  let practiceItems = [];
  let practiceAnswers = {};
  let practiceRevealed = {};
  let practiceSelfScores = {};

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultStore();
      return { ...defaultStore(), ...JSON.parse(raw) };
    } catch (e) {
      return defaultStore();
    }
  }

  function saveStore() {
    try {
      // 控制历史记录上限，防止 localStorage 膨胀
      if (store.examHistory.length > 20) store.examHistory = store.examHistory.slice(0, 20);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  function mathHtml(str) {
    return RENDER.renderMathText(str);
  }

  function totalStaticCount() {
    return DATA.bank.single.length + DATA.bank.blank.length + DATA.bank.calc.length + DATA.bank.proof.length;
  }

  // 汇总某题型的静态母题 + 自定义导入题
  function getPoolByType(type) {
    const base = (DATA.bank[type] || []).map((q) => ({ ...q, __type: type, __source: "static" }));
    const custom = (store.customBank || [])
      .filter((q) => q.type === type)
      .map((q) => ({ ...q, __type: type, __source: "custom" }));
    return base.concat(custom);
  }

  // 在所有可见题（静态+自定义+临时随机新题）里按 id 查找
  function findQuestionSnapshot(qid) {
    const allTypes = ["single", "blank", "calc", "proof"];
    for (const t of allTypes) {
      const hit = getPoolByType(t).find((q) => q.id === qid);
      if (hit) return hit;
    }
    const stored = store.wrongIds[qid];
    if (stored && typeof stored === "object" && stored.id) return stored;
    return null;
  }

  // 标记错题（若是随机动态题，直接把完整题目快照存入错题本，便于重练）
  function addWrong(q) {
    if (!q || !q.id) return;
    store.wrongIds[q.id] = q.isDynamic ? deepClone(q) : true;
    delete store.masteredIds[q.id];
    saveStore();
  }

  function removeWrong(qid) {
    delete store.wrongIds[qid];
    saveStore();
  }

  function toggleMastered(qid) {
    if (store.masteredIds[qid]) delete store.masteredIds[qid];
    else {
      store.masteredIds[qid] = true;
      delete store.wrongIds[qid];
    }
    saveStore();
    updateHomeStats();
  }

  function toggleFlag(qid) {
    if (store.flagIds[qid]) delete store.flagIds[qid];
    else store.flagIds[qid] = true;
    saveStore();
  }

  // ---------------------- 主题切换与 Dialog 兼容（Modern Web Guidance） ----------------------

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
    const sys = getSysDark() ? "dark" : "light";
    const target = (cur ? cur === "dark" : getSysDark()) ? "light" : "dark";
    try {
      // 目标与当前系统一致时移除存储键，避免隐性锁死
      if (target === sys) localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, target);
    } catch (e) {}
    applyTheme(target === sys ? null : target);
  });

  window.addEventListener("storage", (e) => {
    if (e.key === THEME_KEY) applyTheme(e.newValue);
  });

  // 为不支持 <dialog closedby="any"> 的浏览器（如 Safari）补充 backdrop 点击关闭降级
  function setupDialogFallback(dlg) {
    if (!dlg || "closedBy" in HTMLDialogElement.prototype) return;
    dlg.addEventListener("click", (event) => {
      if (event.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dlg.close();
    });
  }
  setupDialogFallback($("formulaDialog"));
  setupDialogFallback($("importDialog"));

  // ---------------------- 视图切换 ----------------------

  function stopTimer() {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
  }

  function showView(name) {
    stopTimer();
    $("viewStart").classList.toggle("hidden", name !== "start");
    $("viewExam").classList.toggle("hidden", name !== "exam");
    $("viewPractice").classList.toggle("hidden", name !== "practice");

    const inExam = name === "exam";
    $("timerBox").classList.toggle("hidden", !inExam || (activeExam && activeExam.phase === "finished"));
    $("examModeBadge").classList.toggle("hidden", !inExam);
    $("btnToggleSheet").classList.toggle("hidden", !inExam);
    $("btnSubmitTop").classList.toggle("hidden", !inExam || (activeExam && activeExam.phase === "finished"));
    $("btnTopPractice").classList.toggle("hidden", name === "practice");

    if (name === "start") {
      activeExam = null;
      updateHomeStats();
      renderHistory();
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // ---------------------- 首页初始化与统计 ----------------------

  function renderChapterCheckboxes() {
    const box = $("chapterCheckList");
    box.innerHTML = DATA.chapters
      .map(
        (c) =>
          `<label class="ch-chip"><input type="checkbox" name="cfgChapter" value="${c.id}" checked /><span>${c.code} ${escHtml(c.name)}</span></label>`
      )
      .join("");
  }

  function getSelectedChapters() {
    const checked = Array.from(document.querySelectorAll('input[name="cfgChapter"]:checked')).map((el) => el.value);
    return checked.length ? checked : DATA.chapters.map((c) => c.id);
  }

  function updateHomeStats() {
    const stCount = totalStaticCount();
    const customCount = (store.customBank || []).length;
    const wrongCount = Object.keys(store.wrongIds || {}).length;
    const masteredCount = Object.keys(store.masteredIds || {}).length;

    $("bankSummaryText").textContent =
      `${stCount} 母题 + ${GEN.count} 类随机造题器` +
      (customCount ? ` + ${customCount} 导入题` : "");

    $("statTotalBank").textContent = String(stCount + customCount);
    $("statGenCount").textContent = String(GEN.count);
    $("statMastered").textContent = String(masteredCount);
    $("statWrong").textContent = String(wrongCount);
    $("wrongBookCount").textContent = `错题 ${wrongCount} 道`;
    $("customCountBadge").textContent = `已导入 ${customCount} 题`;
  }

  function renderHistory() {
    const box = $("historyList");
    if (!store.examHistory.length) {
      box.innerHTML = `<div class="empty-box">还没有出卷记录，点上方「🎲 立即纯随机出卷」开始第一套！</div>`;
      return;
    }
    box.innerHTML = store.examHistory
      .map((ex, idx) => {
        const statusLabel =
          ex.phase === "finished"
            ? `${ex.lastScore != null ? ex.lastScore : 0} / ${ex.totalPoints} 分${ex.pendingSelf > 0 ? "（含待自评）" : ""}`
            : `作答中 · 剩 ${fmtTime(ex.remainingSec || 0)}`;
        return `
          <div class="history-item">
            <div class="history-info">
              <strong>${escHtml(ex.title)}</strong>
              <span>${escHtml(ex.createdAt)} · ${escHtml(ex.strategyLabel)} · ${ex.chapterCount} 章范围</span>
            </div>
            <div class="history-actions">
              <span class="score-chip">${escHtml(statusLabel)}</span>
              <button type="button" class="btn btn-sm btn-ghost" data-print-paper-hist="${idx}">🖨️ 试卷</button>
              <button type="button" class="btn btn-sm btn-ghost" data-print-ans-hist="${idx}">📋 答案</button>
              <button type="button" class="btn btn-sm btn-ghost" data-open-hist="${idx}">${ex.phase === "finished" ? "查看解析" : "继续作答"}</button>
              <button type="button" class="btn btn-sm btn-ghost danger-text" data-del-hist="${idx}">删除</button>
            </div>
          </div>`;
      })
      .join("");

    box.querySelectorAll("[data-open-hist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.openHist);
        activeExam = store.examHistory[idx];
        openExamView();
      });
    });
    box.querySelectorAll("[data-del-hist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.delHist);
        store.examHistory.splice(idx, 1);
        saveStore();
        renderHistory();
      });
    });
    // 历史记录里可直接打印任意一套随机卷的空白试卷或参考答案
    box.querySelectorAll("[data-print-paper-hist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ex = store.examHistory[Number(btn.dataset.printPaperHist)];
        if (ex) printMathExam(ex, "paper");
      });
    });
    box.querySelectorAll("[data-print-ans-hist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ex = store.examHistory[Number(btn.dataset.printAnsHist)];
        if (ex) printMathExam(ex, "answer");
      });
    });
  }

  // ---------------------- 纯随机组卷引擎 ----------------------

  // 根据选项洗牌开关打乱单选题 A/B/C/D，并更新正确答案下标
  function maybeShuffleOptions(q, doShuffle) {
    if (!doShuffle || !Array.isArray(q.options)) return q;
    const correctText = q.options[q.answer];
    const nextOpts = shuffle(q.options);
    return { ...q, options: nextOpts, answer: nextOpts.indexOf(correctText) };
  }

  // 按策略对静态候选池排序
  function orderPool(pool, strategy) {
    const shuffled = shuffle(pool);
    if (strategy === "pure_random") return shuffled;
    if (strategy === "smart") {
      return shuffled.sort((a, b) => {
        const wa = store.wrongIds[a.id] ? -2 : (store.seenIds[a.id] ? 1 : 0);
        const wb = store.wrongIds[b.id] ? -2 : (store.seenIds[b.id] ? 1 : 0);
        return wa - wb;
      });
    }
    if (strategy === "wrong") {
      return shuffled.sort((a, b) => {
        const wa = store.wrongIds[a.id] ? 0 : 1;
        const wb = store.wrongIds[b.id] ? 0 : 1;
        return wa - wb;
      });
    }
    return shuffled;
  }

  function generateNewExam(customOnlyIds) {
    const bpKey = $("cfgBlueprint").value;
    const strategy = $("cfgStrategy").value;
    const allowParam = $("cfgParametric").checked;
    const doShuffleOpts = $("cfgShuffleOpts").checked;
    const chapters = getSelectedChapters();
    const bp = BLUEPRINTS[bpKey] || BLUEPRINTS.standard;

    const strategyNames = {
      pure_random: "纯随机出卷",
      smart: "智能防重",
      wrong: "错题优先",
    };

    const usedIds = new Set();
    const items = [];
    const sectionsMeta = [];

    if (Array.isArray(customOnlyIds) && customOnlyIds.length) {
      // 仅重练本卷错题模式
      let no = 1;
      const picked = customOnlyIds
        .map((qid) => findQuestionSnapshot(qid))
        .filter(Boolean)
        .map((raw) => {
          const t = raw.__type || "calc";
          const pts = t === "single" ? 4 : (t === "blank" ? 4 : (t === "proof" ? 12 : 8));
          const q = t === "single" ? maybeShuffleOptions(deepClone(raw), doShuffleOpts) : deepClone(raw);
          return { ...q, __no: no++, __type: t, __points: pts };
        });
      items.push(...picked);
      sectionsMeta.push({ type: "mixed", label: "本卷错题重练专卷", points: 0, count: picked.length });
    } else {
      let no = 1;
      for (const sec of bp.sections) {
        const typePool = getPoolByType(sec.type);
        let inRangePool = typePool.filter((q) => chapters.includes(q.chapter));
        if (!inRangePool.length) inRangePool = typePool; // 选中范围无此题型时自动兜底全库
        const ordered = orderPool(inRangePool, strategy);

        // 尽量跨章节均衡抽取，同时保留真随机性
        const dynRatio = allowParam
          ? (sec.type === "proof" ? 0.25 : 0.45)
          : 0;
        const secItems = [];
        const targetDyn = allowParam ? Math.max(sec.count >= 4 ? 1 : 0, Math.round(sec.count * dynRatio)) : 0;

        // 1. 先插入现场参数化随机新题（每次数字系数都完全不一样！）
        const chShuffled = shuffle(chapters);
        let dynMade = 0;
        for (let k = 0; k < targetDyn && secItems.length < sec.count; k++) {
          if (sec.type === "proof" && !chShuffled.includes("ch5")) break;
          const targetCh = sec.type === "proof" ? "ch5" : chShuffled[k % chShuffled.length];
          try {
            const gq = GEN.generateQuestion(targetCh, sec.type);
            if (gq) {
              secItems.push({ ...gq, __type: sec.type, __points: sec.points });
              dynMade++;
            }
          } catch (e) {}
        }

        // 2. 再从母题库补齐剩余题数
        for (const cand of ordered) {
          if (secItems.length >= sec.count) break;
          if (usedIds.has(cand.id)) continue;
          usedIds.add(cand.id);
          const q = sec.type === "single" ? maybeShuffleOptions(deepClone(cand), doShuffleOpts) : deepClone(cand);
          secItems.push({ ...q, __type: sec.type, __points: sec.points });
          store.seenIds[cand.id] = true;
        }

        // 3. 若某题型母题仍不够，继续用参数造题器补足
        let guard = 0;
        while (secItems.length < sec.count && guard < 20) {
          guard++;
          const gq = GEN.generateQuestion(chShuffled[guard % chShuffled.length], sec.type === "proof" ? "calc" : sec.type);
          if (gq) secItems.push({ ...gq, __type: sec.type, __points: sec.points });
        }

        // 将本大题内静态题与动态题再次纯随机打乱顺序
        const finalSec = shuffle(secItems);
        finalSec.forEach((it) => {
          it.__no = no++;
          items.push(it);
        });
        sectionsMeta.push({
          type: sec.type,
          label: `${sec.label}（共 ${finalSec.length} 题，每题 ${sec.points} 分）`,
          points: sec.points,
          count: finalSec.length,
        });
      }
    }

    const totalPoints = items.reduce((s, it) => s + it.__points, 0);
    store.seq = (store.seq || 0) + 1;
    const now = new Date();
    const createdAt = `${now.getMonth() + 1}-${now.getDate()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const exam = {
      id: "exam-" + store.seq + "-" + Date.now().toString(36),
      title: Array.isArray(customOnlyIds) ? `高数错题重练卷 #${store.seq}` : `${bp.name} #${store.seq}`,
      strategyLabel: Array.isArray(customOnlyIds) ? "错题重练" : strategyNames[strategy] || "纯随机",
      chapterCount: chapters.length,
      createdAt,
      phase: "running",
      totalPoints,
      remainingSec: Array.isArray(customOnlyIds) ? Math.max(20, items.length * 6) * 60 : bp.minutes * 60,
      sections: sectionsMeta,
      items,
      answers: {},       // qid -> 选择下标 / 填空字符串 / 草稿文本
      selfScores: {},    // qid -> 自评分数值（主观题）
      lastScore: null,
      pendingSelf: 0,
    };

    store.examHistory.unshift(exam);
    saveStore();
    activeExam = exam;
    openExamView();
    showToast(`已生成「${exam.title}」，祝刷题顺利！`);
  }

  // ---------------------- 考场渲染与交互 ----------------------

  function isAnswered(exam, q) {
    const val = exam.answers[q.id];
    if (q.__type === "single") return typeof val === "number";
    return typeof val === "string" && val.trim().length > 0;
  }

  // 判分单题：返回 { status: "ok"|"err"|"self", score, max, hint? }
  function gradeItem(exam, q) {
    const max = q.__points;
    const ans = exam.answers[q.id];
    if (q.__type === "single") {
      const ok = ans === q.answer;
      return { status: ok ? "ok" : "err", score: ok ? max : 0, max };
    }
    if (q.__type === "blank") {
      const res = RENDER.checkBlankAnswer(ans || "", q.accepts, { requireC: q.requireC });
      return { status: res.ok ? "ok" : "err", score: res.ok ? max : 0, max, hint: res.hint || "" };
    }
    // 计算/证明主观题：读用户自评分
    const sv = exam.selfScores[q.id];
    if (typeof sv === "number" && !Number.isNaN(sv)) {
      const clamped = Math.max(0, Math.min(max, sv));
      return { status: clamped >= max * 0.6 ? "ok" : "err", score: clamped, max, isSelfDone: true };
    }
    return { status: "self", score: 0, max, isSelfDone: false };
  }

  function recalcExamScore(exam) {
    let total = 0;
    let pending = 0;
    const chStats = {};
    DATA.chapters.forEach((c) => { chStats[c.id] = { name: c.code + " " + c.name, got: 0, max: 0 }; });

    exam.items.forEach((q) => {
      const g = gradeItem(exam, q);
      total += g.score;
      if (g.status === "self") pending++;
      if (!chStats[q.chapter]) chStats[q.chapter] = { name: q.chapter, got: 0, max: 0 };
      chStats[q.chapter].max += g.max;
      chStats[q.chapter].got += g.score;
    });

    exam.lastScore = Math.round(total * 10) / 10;
    exam.pendingSelf = pending;
    return { total: exam.lastScore, max: exam.totalPoints, pending, chStats };
  }

  function gradeLabel(score, max, pending) {
    if (pending > 0) return `待自评 ${pending} 题`;
    const pct = max > 0 ? (score / max) * 100 : 0;
    if (pct >= 90) return "优秀";
    if (pct >= 80) return "良好";
    if (pct >= 70) return "中等";
    if (pct >= 60) return "及格";
    return "需加强";
  }

  function buildSymBarHtml(targetInputId) {
    return `<div class="sym-bar">${QUICK_SYMS.map(
      (s) => `<button type="button" class="sym-btn" data-insert-target="${targetInputId}" data-insert-val="${escHtml(s.val)}">${escHtml(s.label)}</button>`
    ).join("")}</div>`;
  }

  function renderStepsHtml(q) {
    if (!Array.isArray(q.steps)) return "";
    return `<div class="step-list">${q.steps
      .map(
        (st, i) => `
          <div class="step-item">
            <div class="step-item-head"><span>第 ${i + 1} 步 · ${mathHtml(st.title)}</span><span>${st.points} 分</span></div>
            <div>${mathHtml(st.content)}</div>
          </div>`
      )
      .join("")}</div>`;
  }

  function renderAnalysisHtml(q, gResult) {
    if (q.__type === "single") {
      const rightKey = ["A", "B", "C", "D"][q.answer];
      return `
        <div class="analysis-box">
          <div class="analysis-ans">${gResult && gResult.status === "ok" ? "✅ 回答正确！" : `❌ 正确答案：${rightKey}. ${mathHtml(q.options[q.answer])}`}</div>
          <div><strong>解析：</strong>${mathHtml(q.analysis || "")}</div>
        </div>`;
    }
    if (q.__type === "blank") {
      const hintLine = gResult && gResult.hint ? `<p style="color:var(--warn);font-weight:700;margin:4px 0">⚠️ ${escHtml(gResult.hint)}</p>` : "";
      return `
        <div class="analysis-box">
          <div class="analysis-ans">${gResult && gResult.status === "ok" ? "✅ 判分正确！" : `❌ 参考答案：${mathHtml(q.answerDisplay)}`}</div>
          ${hintLine}
          <div><strong>解析：</strong>${mathHtml(q.analysis || "")}</div>
        </div>`;
    }
    // 计算 / 证明主观题
    return `
      <div class="analysis-box">
        <div class="analysis-ans">🎯 参考结论：${mathHtml(q.finalAnswer || "")}</div>
        ${renderStepsHtml(q)}
        ${q.analysisNote ? `<p class="muted small" style="margin:8px 0 0"><strong>💡 易错点拨：</strong>${mathHtml(q.analysisNote)}</p>` : ""}
      </div>`;
  }

  function renderSelfGradeBar(q, curScore, prefix) {
    const max = q.__points || (q.__type === "proof" ? 12 : 8);
    const presets = max === 12 ? [0, 3, 6, 9, 12] : max === 9 ? [0, 3, 6, 9] : [0, 2, 4, 6, 8];
    const btns = presets
      .map((v) => `<button type="button" class="sg-btn ${curScore === v ? "active" : ""}" data-sg-prefix="${prefix}" data-sg-id="${q.id}" data-sg-val="${v}">${v}分</button>`)
      .join("");
    return `
      <div class="self-grade-bar">
        <span><strong>对照采分点自评</strong>（满分 ${max} 分）：</span>
        <div class="self-grade-btns">
          ${btns}
          <input type="number" class="sg-input" min="0" max="${max}" step="1" value="${typeof curScore === "number" ? curScore : ""}" placeholder="分" data-sg-input-prefix="${prefix}" data-sg-input-id="${q.id}" />
        </div>
      </div>`;
  }

  function renderExamQuestionCard(exam, q) {
    const finished = exam.phase === "finished";
    const g = finished ? gradeItem(exam, q) : null;
    const cardCls = finished ? (g.status === "ok" ? "is-ok" : (g.status === "err" ? "is-err" : "")) : "";
    const chInfo = CH_MAP[q.chapter] || { code: q.chapter, name: "" };
    const flagged = Boolean(store.flagIds[q.id]);
    const inWrong = Boolean(store.wrongIds[q.id]);
    const ansVal = exam.answers[q.id];

    let bodyHtml = "";
    if (q.__type === "single") {
      const letters = ["A", "B", "C", "D"];
      bodyHtml = `<div class="opt-list">${q.options
        .map((opt, idx) => {
          const isSel = ansVal === idx;
          let cls = isSel ? "selected" : "";
          if (finished) {
            if (idx === q.answer) cls = "correct";
            else if (isSel && idx !== q.answer) cls = "wrong";
          }
          return `<button type="button" class="opt-btn ${cls}" ${finished ? "disabled" : ""} data-opt-qid="${q.id}" data-opt-idx="${idx}">
            <span class="opt-key">${letters[idx]}</span><span>${mathHtml(opt)}</span>
          </button>`;
        })
        .join("")}</div>`;
    } else if (q.__type === "blank") {
      const inputId = `blank-${q.id}`;
      const pvHtml = ansVal ? RENDER.previewUserMath(ansVal) : `<span class="muted small">实时公式预览</span>`;
      bodyHtml = `
        <div class="blank-box">
          <div class="blank-input-row">
            <input type="text" id="${inputId}" class="blank-input" value="${escHtml(ansVal || "")}" ${finished ? "disabled" : ""} placeholder="支持 3/2、0.5、pi/4、e^2、ln(2)、sqrt(2) 等写法" data-blank-qid="${q.id}" />
            <div class="blank-preview" id="pv-${q.id}">${pvHtml}</div>
          </div>
          ${finished ? "" : buildSymBarHtml(inputId)}
        </div>`;
    } else {
      bodyHtml = `
        <textarea class="draft-area" rows="3" placeholder="可在此记录你的关键步骤或最终答案（草稿仅本地保存，交卷后对照分步采分点自评）…" ${finished ? "disabled" : ""} data-draft-qid="${q.id}">${escHtml(ansVal || "")}</textarea>`;
    }

    const statusBadge = finished
      ? g.status === "ok"
        ? `<span class="badge badge-ok">得分 ${g.score}/${g.max}</span>`
        : g.status === "err"
          ? `<span class="badge badge-err">得分 ${g.score}/${g.max}</span>`
          : `<span class="badge badge-warn">待自评（${g.max}分）</span>`
      : `<span class="badge">${q.__points} 分</span>`;

    return `
      <article class="q-card ${cardCls}" id="qcard-${q.__no}">
        <div class="q-head">
          <div class="q-badges">
            <span class="q-no">${q.__no}</span>
            <span class="badge">${escHtml(chInfo.code)} · ${escHtml(q.topic)}</span>
            ${q.isDynamic ? `<span class="badge badge-dyn">🎲 随机参数题</span>` : ""}
            ${statusBadge}
          </div>
          <div class="q-tools">
            <button type="button" class="icon-btn ${flagged ? "active" : ""}" data-flag-qid="${q.id}">${flagged ? "🚩 已标疑" : "标疑"}</button>
            <button type="button" class="icon-btn ${inWrong ? "wrong-active" : ""}" data-wrong-qid="${q.id}">${inWrong ? "已收错题" : "+ 错题本"}</button>
          </div>
        </div>
        <div class="q-stem">${mathHtml(q.stem)}</div>
        ${bodyHtml}
        ${finished ? renderAnalysisHtml(q, g) : ""}
        ${finished && (q.__type === "calc" || q.__type === "proof") ? renderSelfGradeBar(q, exam.selfScores[q.id], "exam") : ""}
      </article>`;
  }

  function renderResultBanner(exam) {
    const banner = $("resultBanner");
    if (exam.phase !== "finished") {
      banner.classList.add("hidden");
      return;
    }
    const stat = recalcExamScore(exam);
    banner.classList.remove("hidden");
    $("resultScoreLine").textContent = `${stat.total} / ${stat.max} 分`;
    $("resultGradeBadge").textContent = gradeLabel(stat.total, stat.max, stat.pending);
    $("resultHint").textContent =
      stat.pending > 0
        ? `客观题已自动判分！还有 ${stat.pending} 道计算/证明题请对照下方分步解析点按钮自评，总分将实时刷新。`
        : "全部题目已评定完毕！可重点查看得分率低于 60% 的薄弱章节，或直接点击「仅重练本卷错题」。";

    const diagHtml = DATA.chapters
      .filter((c) => stat.chStats[c.id] && stat.chStats[c.id].max > 0)
      .map((c) => {
        const s = stat.chStats[c.id];
        const pct = Math.round((s.got / s.max) * 100);
        return `
          <div class="diag-card">
            <strong><span>${escHtml(s.name)}</span><span>${pct}%（${s.got}/${s.max}）</span></strong>
            <div class="diag-bar"><i style="width:${pct}%"></i></div>
          </div>`;
      })
      .join("");
    $("chapterDiagGrid").innerHTML = diagHtml;
  }

  function renderAnswerSheet(exam) {
    const finished = exam.phase === "finished";
    const grouped = [];
    exam.items.forEach((q) => {
      const label = q.__type === "single" ? "单选" : (q.__type === "blank" ? "填空" : (q.__type === "proof" ? "证明" : "计算"));
      let g = grouped.find((x) => x.label === label);
      if (!g) {
        g = { label, list: [] };
        grouped.push(g);
      }
      g.list.push(q);
    });

    $("sheetBody").innerHTML = grouped
      .map(
        (grp) => `
          <div class="sheet-group">
            <div class="sheet-group-title">${grp.label}</div>
            <div class="sheet-grid">${grp.list
              .map((q) => {
                const cls = [];
                if (finished) {
                  const gr = gradeItem(exam, q);
                  cls.push(gr.status);
                } else if (isAnswered(exam, q)) {
                  cls.push("answered");
                }
                if (store.flagIds[q.id]) cls.push("flagged");
                return `<button type="button" class="sheet-btn ${cls.join(" ")}" data-jump-no="${q.__no}">${q.__no}</button>`;
              })
              .join("")}</div>
          </div>`
      )
      .join("");

    $("sheetBody").querySelectorAll("[data-jump-no]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const el = document.getElementById("qcard-" + btn.dataset.jumpNo);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        $("sheetAside").classList.remove("open");
      });
    });

    $("btnSubmitSheet").classList.toggle("hidden", finished);
  }

  function bindExamEvents() {
    const exam = activeExam;
    const container = $("examSections");

    // 单选作答
    container.querySelectorAll("[data-opt-qid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (exam.phase === "finished") return;
        const qid = btn.dataset.optQid;
        const idx = Number(btn.dataset.optIdx);
        exam.answers[qid] = idx;
        saveStore();
        btn.parentElement.querySelectorAll(".opt-btn").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        renderAnswerSheet(exam);
      });
    });

    // 填空作答 + 实时公式预览
    container.querySelectorAll("[data-blank-qid]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const qid = inp.dataset.blankQid;
        exam.answers[qid] = inp.value;
        saveStore();
        const pv = document.getElementById("pv-" + qid);
        if (pv) pv.innerHTML = inp.value.trim() ? RENDER.previewUserMath(inp.value) : `<span class="muted small">实时公式预览</span>`;
        renderAnswerSheet(exam);
      });
    });

    // 快捷数学符号插入
    container.querySelectorAll("[data-insert-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = document.getElementById(btn.dataset.insertTarget);
        if (!inp || inp.disabled) return;
        const ins = btn.dataset.insertVal;
        const start = inp.selectionStart ?? inp.value.length;
        const end = inp.selectionEnd ?? inp.value.length;
        inp.value = inp.value.slice(0, start) + ins + inp.value.slice(end);
        const caret = ins.endsWith("()") ? start + ins.length - 1 : start + ins.length;
        inp.focus();
        inp.setSelectionRange(caret, caret);
        inp.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });

    // 主观题草稿输入
    container.querySelectorAll("[data-draft-qid]").forEach((ta) => {
      ta.addEventListener("input", () => {
        exam.answers[ta.dataset.draftQid] = ta.value;
        saveStore();
        renderAnswerSheet(exam);
      });
    });

    // 标疑与收错题本
    container.querySelectorAll("[data-flag-qid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.flagQid;
        toggleFlag(qid);
        btn.classList.toggle("active", Boolean(store.flagIds[qid]));
        btn.textContent = store.flagIds[qid] ? "🚩 已标疑" : "标疑";
        renderAnswerSheet(exam);
      });
    });
    container.querySelectorAll("[data-wrong-qid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.wrongQid;
        const q = exam.items.find((x) => x.id === qid);
        if (store.wrongIds[qid]) {
          removeWrong(qid);
          btn.classList.remove("wrong-active");
          btn.textContent = "+ 错题本";
        } else {
          addWrong(q);
          btn.classList.add("wrong-active");
          btn.textContent = "已收错题";
        }
      });
    });

    // 主观题自评按钮与输入框
    container.querySelectorAll("[data-sg-prefix='exam']").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.sgId;
        const val = Number(btn.dataset.sgVal);
        exam.selfScores[qid] = val;
        const q = exam.items.find((x) => x.id === qid);
        if (q && val < q.__points * 0.6) addWrong(q);
        else if (q && val >= q.__points * 0.8) {
          store.masteredIds[q.id] = true;
          delete store.wrongIds[q.id];
        }
        saveStore();
        renderExamContent(exam);
      });
    });
    container.querySelectorAll("[data-sg-input-prefix='exam']").forEach((inp) => {
      inp.addEventListener("change", () => {
        const qid = inp.dataset.sgInputId;
        const q = exam.items.find((x) => x.id === qid);
        if (!q || inp.value === "") return;
        const val = Math.max(0, Math.min(q.__points, Number(inp.value)));
        exam.selfScores[qid] = val;
        // 与预设分值按钮保持一致：同步更新错题本与已掌握状态
        if (val < q.__points * 0.6) addWrong(q);
        else if (val >= q.__points * 0.8) {
          store.masteredIds[q.id] = true;
          delete store.wrongIds[q.id];
        }
        saveStore();
        renderExamContent(exam);
      });
    });
  }

  function renderExamContent(exam) {
    $("activePaperTitle").textContent = exam.title;
    $("activePaperMeta").textContent = ` · ${exam.strategyLabel} · 共 ${exam.items.length} 题 · 满分 ${exam.totalPoints} 分`;
    $("examModeBadge").textContent = exam.phase === "finished" ? "已交卷解析" : "模拟考试中";
    $("btnSubmitTop").classList.toggle("hidden", exam.phase === "finished");
    $("btnSubmitBottom").classList.toggle("hidden", exam.phase === "finished");
    $("timerBox").classList.toggle("hidden", exam.phase === "finished");

    // 按大题类型分段渲染
    const order = [
      { key: "single", label: "一、单项选择题" },
      { key: "blank", label: "二、填空题" },
      { key: "calc", label: "三、计算题" },
      { key: "proof", label: "四、应用与证明题" },
    ];
    let html = "";
    order.forEach((sec) => {
      const list = exam.items.filter((q) => q.__type === sec.key);
      if (!list.length) return;
      const ptsSum = list.reduce((s, q) => s + q.__points, 0);
      html += `<div class="section-heading"><span>${sec.label}（共 ${list.length} 题）</span><span>${ptsSum} 分</span></div>`;
      html += list.map((q) => renderExamQuestionCard(exam, q)).join("");
    });

    $("examSections").innerHTML = html;
    renderResultBanner(exam);
    renderAnswerSheet(exam);
    bindExamEvents();
  }

  function startExamTimer() {
    stopTimer();
    const tick = () => {
      if (!activeExam || activeExam.phase === "finished") {
        stopTimer();
        return;
      }
      $("timerText").textContent = fmtTime(activeExam.remainingSec);
      $("timerBox").classList.toggle("urgent", activeExam.remainingSec <= 300);
      if (activeExam.remainingSec <= 0) {
        submitActiveExam(true);
        return;
      }
      activeExam.remainingSec--;
      if (activeExam.remainingSec % 5 === 0) saveStore();
    };
    tick();
    timerHandle = setInterval(tick, 1000);
  }

  function openExamView() {
    showView("exam");
    renderExamContent(activeExam);
    if (activeExam.phase === "running") startExamTimer();
  }

  function submitActiveExam(autoSubmit) {
    if (!activeExam || activeExam.phase === "finished") return;
    const unanswered = activeExam.items.filter((q) => !isAnswered(activeExam, q)).length;
    if (!autoSubmit && unanswered > 0) {
      if (!window.confirm(`还有 ${unanswered} 道题未作答，确定现在交卷评分吗？`)) return;
    }
    stopTimer();
    activeExam.phase = "finished";

    // 自动把答错的客观题收入错题本，答对的记为已掌握
    activeExam.items.forEach((q) => {
      if (q.__type === "single" || q.__type === "blank") {
        const g = gradeItem(activeExam, q);
        if (g.status === "ok") {
          store.masteredIds[q.id] = true;
          delete store.wrongIds[q.id];
        } else addWrong(q);
      }
    });
    recalcExamScore(activeExam);
    saveStore();
    renderExamContent(activeExam);
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast(autoSubmit ? "时间到，已自动交卷！" : "已交卷出分！主观题可对照步骤自评。");
  }

  // ---------------------- 自由刷题大厅 ----------------------

  function populatePracticeFilters() {
    const sel = $("fltChapter");
    sel.innerHTML = `<option value="all">全部 6 章</option>` +
      DATA.chapters.map((c) => `<option value="${c.id}">${c.code} ${escHtml(c.name)}</option>`).join("");
  }

  function collectPracticeItems() {
    const ch = $("fltChapter").value;
    const ty = $("fltType").value;
    const diff = $("fltDiff").value;
    const src = $("fltSource").value;

    const types = ty === "all" ? ["single", "blank", "calc", "proof"] : [ty];
    let list = [];
    types.forEach((t) => {
      list = list.concat(getPoolByType(t));
    });
    // 追加当前会话现造的临时随机新题
    practiceTempDyn.forEach((q) => {
      if (ty === "all" || q.__type === ty) list.push(q);
    });
    // 如果选“只看错题本”，补进不在静态库中的动态错题快照
    if (src === "wrong") {
      Object.entries(store.wrongIds || {}).forEach(([qid, val]) => {
        if (typeof val === "object" && val.id && !list.some((x) => x.id === qid)) {
          if (ty === "all" || val.__type === ty) list.push({ ...val, __source: "dynamic" });
        }
      });
    }

    return list.filter((q) => {
      if (ch !== "all" && q.chapter !== ch) return false;
      if (diff !== "all" && String(q.difficulty || 2) !== diff) return false;
      if (src === "static" && q.__source !== "static") return false;
      if (src === "dynamic" && !q.isDynamic) return false;
      if (src === "custom" && q.__source !== "custom") return false;
      if (src === "wrong" && !store.wrongIds[q.id]) return false;
      if (src === "flag" && !store.flagIds[q.id]) return false;
      return true;
    });
  }

  function renderPracticeList(keepOrder) {
    if (!keepOrder) practiceItems = collectPracticeItems();
    $("practiceCountText").textContent = `当前筛选共 ${practiceItems.length} 题`;
    const box = $("practiceList");
    if (!practiceItems.length) {
      box.innerHTML = `<div class="empty-box">当前筛选条件下暂无题目，试试放宽筛选条件或点「✨ 现场再造 6 道随机新题」！</div>`;
      return;
    }

    box.innerHTML = practiceItems
      .map((q, idx) => {
        const chInfo = CH_MAP[q.chapter] || { code: q.chapter, name: "" };
        const revealed = Boolean(practiceRevealed[q.id]);
        const ansVal = practiceAnswers[q.id];
        const mastered = Boolean(store.masteredIds[q.id]);
        const flagged = Boolean(store.flagIds[q.id]);
        const inWrong = Boolean(store.wrongIds[q.id]);
        const letters = ["A", "B", "C", "D"];

        let gRes = null;
        if (revealed) {
          if (q.__type === "single") {
            const ok = ansVal === q.answer;
            gRes = { status: ok ? "ok" : "err" };
          } else if (q.__type === "blank") {
            const r = RENDER.checkBlankAnswer(ansVal || "", q.accepts, { requireC: q.requireC });
            gRes = { status: r.ok ? "ok" : "err", hint: r.hint };
          }
        }

        let bodyHtml = "";
        if (q.__type === "single") {
          bodyHtml = `<div class="opt-list">${q.options
            .map((opt, oi) => {
              const isSel = ansVal === oi;
              let cls = isSel ? "selected" : "";
              if (revealed) {
                if (oi === q.answer) cls = "correct";
                else if (isSel && oi !== q.answer) cls = "wrong";
              }
              return `<button type="button" class="opt-btn ${cls}" data-popt-id="${q.id}" data-popt-idx="${oi}">
                <span class="opt-key">${letters[oi]}</span><span>${mathHtml(opt)}</span>
              </button>`;
            })
            .join("")}</div>`;
        } else if (q.__type === "blank") {
          const inpId = `pblank-${q.id}`;
          bodyHtml = `
            <div class="blank-box">
              <div class="blank-input-row">
                <input type="text" id="${inpId}" class="blank-input" value="${escHtml(ansVal || "")}" placeholder="输入答案后点“核对答案与解析”…" data-pblank-id="${q.id}" />
                <div class="blank-preview" id="ppv-${q.id}">${ansVal ? RENDER.previewUserMath(ansVal) : `<span class="muted small">实时预览</span>`}</div>
              </div>
              ${buildSymBarHtml(inpId)}
            </div>`;
        } else {
          bodyHtml = `<textarea class="draft-area" rows="2" placeholder="可选：先写下你的解题思路或结果，再点下方展开课本分步解析…" data-pdraft-id="${q.id}">${escHtml(ansVal || "")}</textarea>`;
        }

        const typeName = q.__type === "single" ? "单选" : (q.__type === "blank" ? "填空" : (q.__type === "proof" ? "证明/应用" : "计算"));
        const maxPts = q.__type === "proof" ? 12 : 8;
        const stars = "★".repeat(q.difficulty || 2);

        return `
          <article class="q-card ${revealed && gRes ? (gRes.status === "ok" ? "is-ok" : "is-err") : ""}">
            <div class="q-head">
              <div class="q-badges">
                <span class="q-no">${idx + 1}</span>
                <span class="badge">${escHtml(chInfo.code)} · ${typeName}</span>
                <span class="badge">${escHtml(q.topic)} · ${stars}</span>
                ${q.isDynamic ? `<span class="badge badge-dyn">🎲 随机新题</span>` : ""}
              </div>
              <div class="q-tools">
                <button type="button" class="icon-btn ${mastered ? "ok-active" : ""}" data-pmaster="${q.id}">${mastered ? "✅ 已掌握" : "标掌握"}</button>
                <button type="button" class="icon-btn ${flagged ? "active" : ""}" data-pflag="${q.id}">${flagged ? "🚩 标疑" : "标疑"}</button>
                <button type="button" class="icon-btn ${inWrong ? "wrong-active" : ""}" data-pwrong="${q.id}">${inWrong ? "移出错题" : "+ 错题"}</button>
              </div>
            </div>
            <div class="q-stem">${mathHtml(q.stem)}</div>
            ${bodyHtml}
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-sm btn-primary" data-preveal="${q.id}">${revealed ? "隐藏答案解析" : "核对答案与解析"}</button>
            </div>
            ${revealed ? renderAnalysisHtml({ ...q, __points: maxPts }, gRes) : ""}
          </article>`;
      })
      .join("");

    // 绑定刷题卡片交互
    box.querySelectorAll("[data-popt-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.poptId;
        practiceAnswers[qid] = Number(btn.dataset.poptIdx);
        btn.parentElement.querySelectorAll(".opt-btn").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
      });
    });
    box.querySelectorAll("[data-pblank-id]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const qid = inp.dataset.pblankId;
        practiceAnswers[qid] = inp.value;
        const pv = document.getElementById("ppv-" + qid);
        if (pv) pv.innerHTML = inp.value.trim() ? RENDER.previewUserMath(inp.value) : `<span class="muted small">实时预览</span>`;
      });
    });
    box.querySelectorAll("[data-insert-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = document.getElementById(btn.dataset.insertTarget);
        if (!inp) return;
        const ins = btn.dataset.insertVal;
        const start = inp.selectionStart ?? inp.value.length;
        inp.value = inp.value.slice(0, start) + ins + inp.value.slice(inp.selectionEnd ?? inp.value.length);
        inp.focus();
        inp.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });
    box.querySelectorAll("[data-pdraft-id]").forEach((ta) => {
      ta.addEventListener("input", () => { practiceAnswers[ta.dataset.pdraftId] = ta.value; });
    });
    box.querySelectorAll("[data-preveal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.preveal;
        practiceRevealed[qid] = !practiceRevealed[qid];
        if (practiceRevealed[qid]) {
          const q = practiceItems.find((x) => x.id === qid);
          if (q && (q.__type === "single" || q.__type === "blank")) {
            const ok = q.__type === "single"
              ? practiceAnswers[qid] === q.answer
              : RENDER.checkBlankAnswer(practiceAnswers[qid] || "", q.accepts, { requireC: q.requireC }).ok;
            if (!ok) addWrong(q);
            else {
              store.masteredIds[qid] = true;
              delete store.wrongIds[qid];
              saveStore();
            }
          }
        }
        renderPracticeList(true);
      });
    });
    box.querySelectorAll("[data-pmaster]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleMastered(btn.dataset.pmaster);
        renderPracticeList(true);
      });
    });
    box.querySelectorAll("[data-pflag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleFlag(btn.dataset.pflag);
        renderPracticeList(true);
      });
    });
    box.querySelectorAll("[data-pwrong]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.pwrong;
        const q = practiceItems.find((x) => x.id === qid);
        if (store.wrongIds[qid]) removeWrong(qid);
        else addWrong(q);
        renderPracticeList(true);
      });
    });
  }

  function openPractice(presetSource) {
    if (presetSource) $("fltSource").value = presetSource;
    showView("practice");
    renderPracticeList(false);
  }

  // ---------------------- 公式速查弹窗 ----------------------

  function openFormulaDialog(chapterId) {
    const dlg = $("formulaDialog");
    const sheets = DATA.formulaSheets || [];
    const activeCh = chapterId || (sheets[0] && sheets[0].chapter);

    const renderSheet = (ch) => {
      const sheet = sheets.find((s) => s.chapter === ch) || sheets[0];
      $("formulaTabs").querySelectorAll(".dlg-tab").forEach((t) => t.classList.toggle("active", t.dataset.ch === sheet.chapter));
      $("formulaBody").innerHTML = sheet.items
        .map(
          (it) => `<div class="formula-card"><h3>${mathHtml(it.label)}</h3><div>${mathHtml(it.body)}</div></div>`
        )
        .join("");
    };

    $("formulaTabs").innerHTML = sheets
      .map((s) => `<button type="button" class="dlg-tab" data-ch="${s.chapter}">${escHtml(s.title.split("·")[0].trim())}</button>`)
      .join("");
    $("formulaTabs").querySelectorAll(".dlg-tab").forEach((tab) => {
      tab.addEventListener("click", () => renderSheet(tab.dataset.ch));
    });
    renderSheet(activeCh);
    if (!dlg.open) dlg.showModal();
  }

  // ---------------------- 导入原书例题 JSON 弹窗 ----------------------

  const IMPORT_TEMPLATE = JSON.stringify(
    [
      {
        type: "single",
        chapter: "ch1",
        topic: "原书例题",
        difficulty: 2,
        bookTag: "教材例1.1",
        stem: "函数 $f(x)=\\frac{\\sin 5x}{x}$ 当 $x\\to 0$ 时的极限是（　　）。",
        options: ["$5$", "$1$", "$\\frac{1}{5}$", "$0$"],
        answer: 0,
        analysis: "由第一重要极限得 $\\lim_{x\\to 0}\\frac{\\sin 5x}{x}=5$。",
      },
      {
        type: "blank",
        chapter: "ch2",
        topic: "课后习题",
        difficulty: 2,
        bookTag: "教材习题2.1",
        stem: "若 $f(x)=x^3+2x$，则 $f'(1) =$ ________。",
        answerDisplay: "$5$",
        accepts: ["5"],
        analysis: "$f'(x)=3x^2+2$，代入 $x=1$ 得 $5$。",
      },
      {
        type: "calc",
        chapter: "ch5",
        topic: "例题计算",
        difficulty: 2,
        bookTag: "教材例5.2",
        stem: "计算定积分：$$\\int_0^1 3x^2\\,\\mathrm{d}x$$",
        finalAnswer: "$1$",
        steps: [
          { title: "求原函数", content: "$\\int 3x^2\\mathrm{d}x=x^3+C$。", points: 4 },
          { title: "代入上下限", content: "$\\left[x^3\\right]_0^1=1-0=1$。", points: 4 },
        ],
      },
    ],
    null,
    2
  );

  function doImportCustomJson() {
    const raw = $("importTextarea").value.trim();
    const msg = $("importMsg");
    if (!raw) {
      msg.textContent = "请先粘贴 JSON 数组内容。";
      return;
    }
    let arr;
    try {
      arr = JSON.parse(raw);
    } catch (e) {
      msg.textContent = "JSON 解析失败：" + e.message;
      return;
    }
    if (!Array.isArray(arr) || !arr.length) {
      msg.textContent = "格式要求：顶层必须是非空 JSON 数组 [...]";
      return;
    }
    const validTypes = new Set(["single", "blank", "calc", "proof"]);
    const validCh = new Set(DATA.chapters.map((c) => c.id));
    let added = 0;
    for (const rawItem of arr) {
      if (!rawItem || !validTypes.has(rawItem.type) || !validCh.has(rawItem.chapter) || !rawItem.stem) {
        msg.textContent = "存在字段缺失项：每题需包含合法的 type、chapter(ch1-ch6)、stem。";
        return;
      }
      if (rawItem.type === "single" && (!Array.isArray(rawItem.options) || rawItem.options.length !== 4)) {
        msg.textContent = "单选题 options 必须是长度为 4 的数组。";
        return;
      }
      if (rawItem.type === "blank" && (!Array.isArray(rawItem.accepts) || !rawItem.accepts.length)) {
        msg.textContent = "填空题 accepts 必须是非空数组。";
        return;
      }
      store.customBank.push({
        ...rawItem,
        id: rawItem.id || `cust-${Date.now().toString(36)}-${added}`,
        topic: rawItem.topic || "原书例题",
        difficulty: rawItem.difficulty || 2,
      });
      added++;
    }
    saveStore();
    updateHomeStats();
    msg.textContent = `✅ 成功追加导入 ${added} 道原书例题，已立即参与纯随机出卷！`;
    showToast(`已导入 ${added} 道自定义例题`);
  }

  // ---------------------- 高等数学打印试卷 / 打印答案 ----------------------

  function printMathExam(exam, mode) {
    if (!exam || !window.EXAM_PRINT) {
      showToast("打印模块未加载，请刷新页面重试");
      return;
    }
    const isAns = mode === "answer";
    const letters = ["A", "B", "C", "D"];
    const parts = [];

    // 答案模式顶部先输出单选与填空的快速核对总表
    if (isAns) {
      const objItems = exam.items.filter((q) => q.__type === "single" || q.__type === "blank");
      if (objItems.length) {
        const cells = objItems
          .map((q) => {
            const val = q.__type === "single" ? letters[q.answer] : mathHtml(q.answerDisplay || "");
            return `<div class="p-ans-cell"><b>${q.__no}.</b> ${val}</div>`;
          })
          .join("");
        parts.push(`<div class="p-ans-grid-wrap"><div class="p-ans-grid-title">客观题答案速查表</div><div class="p-ans-grid">${cells}</div></div>`);
      }
    }

    const order = [
      { key: "single", label: "一、单项选择题" },
      { key: "blank", label: "二、填空题" },
      { key: "calc", label: "三、计算题" },
      { key: "proof", label: "四、应用与证明题" },
    ];

    order.forEach((sec) => {
      const list = exam.items.filter((q) => q.__type === sec.key);
      if (!list.length) return;
      const secPts = list.reduce((s, q) => s + (q.__points || 0), 0);
      parts.push(`<div class="p-sec-title">${sec.label}（共 ${list.length} 题，共 ${secPts} 分）</div>`);

      list.forEach((q) => {
        const ch = CH_MAP[q.chapter] ? `${CH_MAP[q.chapter].code}·${q.topic}` : (q.topic || "");
        const head = `<p class="p-stem"><b class="p-no">${q.__no}.</b>${mathHtml(q.stem)}<span class="p-tag">${q.__points}分</span></p>`;

        if (!isAns) {
          // 空白试卷模式：绝不透出答案与解析
          if (q.__type === "single") {
            const optsHtml = q.options
              .map((opt, oi) => `<div class="p-opt"><b>${letters[oi]}.</b> ${mathHtml(opt)}</div>`)
              .join("");
            parts.push(`<div class="p-q">${head}<div class="p-opts-2">${optsHtml}</div></div>`);
          } else if (q.__type === "blank") {
            parts.push(`<div class="p-q">${head}</div>`);
          } else if (q.__type === "calc") {
            parts.push(`<div class="p-q">${head}<div class="p-write-box h-md">解题过程与答案区：</div></div>`);
          } else {
            parts.push(`<div class="p-q">${head}<div class="p-write-box h-lg">解答 / 证明过程区：</div></div>`);
          }
        } else {
          // 参考答案与分步采分点模式
          if (q.__type === "single") {
            parts.push(`<div class="p-q">${head}<div class="p-ans-box"><div class="p-ans-key">答案：${letters[q.answer]}. ${mathHtml(q.options[q.answer])} <span style="font-weight:400;color:#555">（${escHtml(ch)}）</span></div><div>解析：${mathHtml(q.analysis || "")}</div></div></div>`);
          } else if (q.__type === "blank") {
            parts.push(`<div class="p-q">${head}<div class="p-ans-box"><div class="p-ans-key">答案：${mathHtml(q.answerDisplay || "")} <span style="font-weight:400;color:#555">（${escHtml(ch)}）</span></div><div>解析：${mathHtml(q.analysis || "")}</div></div></div>`);
          } else {
            const stepsHtml = (q.steps || [])
              .map((st, idx) => `<div class="p-step"><b>第 ${idx + 1} 步 · ${mathHtml(st.title)}</b><span class="p-step-pts">（${st.points}分）</span>：${mathHtml(st.content)}</div>`)
              .join("");
            const noteHtml = q.analysisNote ? `<div class="p-note"><b>易错点拨：</b>${mathHtml(q.analysisNote)}</div>` : "";
            parts.push(`<div class="p-q-flow">${head}<div class="p-ans-box"><div class="p-ans-key">参考结论：${mathHtml(q.finalAnswer || "")} <span style="font-weight:400;color:#555">（${escHtml(ch)}）</span></div>${stepsHtml}${noteHtml}</div></div>`);
          }
        }
      });
    });

    window.EXAM_PRINT.printDocument({
      docTitle: `${exam.title}${isAns ? " - 参考答案" : " - 试卷"}`,
      title: `高等数学（上册）模拟试卷 · ${exam.title}`,
      subtitle: "适用教材：《简明高等数学（上册）》（韩兆秀、王海敏，浙工商社）",
      metaLine: `${exam.strategyLabel} · 共 ${exam.items.length} 题 · 满分 ${exam.totalPoints} 分 · 生成时间：${exam.createdAt}`,
      mode,
      bodyHtml: parts.join(""),
    });
  }

  // ---------------------- 全局事件绑定 ----------------------

  $("btnGoHome").addEventListener("click", () => showView("start"));
  $("btnBackHomeFromResult").addEventListener("click", () => showView("start"));
  $("btnPracticeHome").addEventListener("click", () => showView("start"));
  $("btnTopPractice").addEventListener("click", () => openPractice("all"));
  $("btnOpenPractice").addEventListener("click", () => openPractice("all"));
  $("btnWrongBook").addEventListener("click", () => openPractice("wrong"));

  $("btnToggleAllChapters").addEventListener("click", () => {
    const boxes = Array.from(document.querySelectorAll('input[name="cfgChapter"]'));
    const allChecked = boxes.every((b) => b.checked);
    boxes.forEach((b) => { b.checked = !allChecked; });
    if (allChecked && boxes[0]) boxes[0].checked = true; // 至少保留一章
  });

  $("btnGenerateExam").addEventListener("click", () => generateNewExam(null));
  $("btnNewExamFromResult").addEventListener("click", () => generateNewExam(null));
  $("btnRetryWrongFromResult").addEventListener("click", () => {
    if (!activeExam) return;
    const wrongIds = activeExam.items
      .filter((q) => {
        const g = gradeItem(activeExam, q);
        return g.status === "err";
      })
      .map((q) => q.id);
    if (!wrongIds.length) {
      showToast("本卷暂无已判错题目，太强啦！");
      return;
    }
    generateNewExam(wrongIds);
  });

  $("btnSubmitTop").addEventListener("click", () => submitActiveExam(false));
  $("btnSubmitBottom").addEventListener("click", () => submitActiveExam(false));
  $("btnSubmitSheet").addEventListener("click", () => submitActiveExam(false));
  $("btnPrintPaper").addEventListener("click", () => activeExam && printMathExam(activeExam, "paper"));
  $("btnPrintAnswer").addEventListener("click", () => activeExam && printMathExam(activeExam, "answer"));
  $("btnPrintPaperResult").addEventListener("click", () => activeExam && printMathExam(activeExam, "paper"));
  $("btnPrintAnswerResult").addEventListener("click", () => activeExam && printMathExam(activeExam, "answer"));

  $("btnToggleSheet").addEventListener("click", () => {
    const open = $("sheetAside").classList.toggle("open");
    $("btnToggleSheet").setAttribute("aria-expanded", String(open));
  });
  $("btnCloseSheet").addEventListener("click", () => {
    $("sheetAside").classList.remove("open");
    $("btnToggleSheet").setAttribute("aria-expanded", "false");
  });

  $("btnClearHistory").addEventListener("click", () => {
    if (!store.examHistory.length) return;
    if (!window.confirm("确定清空所有历史随机试卷记录吗？（错题本和自定义题库会保留）")) return;
    store.examHistory = [];
    saveStore();
    renderHistory();
    showToast("已清空历史记录");
  });

  // 自由刷题筛选与造题
  ["fltChapter", "fltType", "fltDiff", "fltSource"].forEach((id) => {
    $(id).addEventListener("change", () => renderPracticeList(false));
  });
  $("btnShufflePractice").addEventListener("click", () => {
    practiceItems = shuffle(practiceItems);
    renderPracticeList(true);
    showToast("已随机打乱当前题目顺序");
  });
  $("btnSpawnBatch").addEventListener("click", () => {
    const ch = $("fltChapter").value === "all" ? DATA.chapters.map((c) => c.id) : [$("fltChapter").value];
    const newly = GEN.generateBatch(ch, 6).map((q) => ({
      ...q,
      __type: q.options ? "single" : (q.accepts ? "blank" : "calc"),
      __source: "dynamic",
    }));
    practiceTempDyn = newly.concat(practiceTempDyn);
    $("fltSource").value = "dynamic";
    renderPracticeList(false);
    showToast("✨ 已现场新造 6 道随机参数高数题！");
  });
  $("btnClearTempDyn").addEventListener("click", () => {
    practiceTempDyn = [];
    if ($("fltSource").value === "dynamic") $("fltSource").value = "all";
    renderPracticeList(false);
    showToast("已清除临时随机新题");
  });

  // 弹窗按钮
  $("btnOpenFormulas").addEventListener("click", () => openFormulaDialog("ch1"));
  $("btnOpenFormulasInExam").addEventListener("click", () => openFormulaDialog("ch1"));
  $("btnCloseFormulaDlg").addEventListener("click", () => $("formulaDialog").close());

  $("btnOpenImport").addEventListener("click", () => {
    $("importMsg").textContent = "";
    $("importDialog").showModal();
  });
  $("btnCloseImportDlg").addEventListener("click", () => $("importDialog").close());
  $("btnCopyTemplate").addEventListener("click", () => {
    $("importTextarea").value = IMPORT_TEMPLATE;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(IMPORT_TEMPLATE).catch(() => {});
    }
    showToast("已填入示例模板，可直接修改后点击导入");
  });
  $("btnDoImport").addEventListener("click", doImportCustomJson);
  $("btnClearCustomBank").addEventListener("click", () => {
    if (!store.customBank.length) return;
    if (!window.confirm("确定清空所有自定义导入的原书例题吗？")) return;
    store.customBank = [];
    saveStore();
    updateHomeStats();
    $("importMsg").textContent = "已清空全部自定义导入例题。";
  });

  // 初始化启动
  renderChapterCheckboxes();
  populatePracticeFilters();
  showView("start");
})();
