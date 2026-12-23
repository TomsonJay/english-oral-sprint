/**
 * 大学生心理健康教育模拟考场 —— 主交互逻辑（纯原生 JS · 零外部依赖）
 * 功能覆盖：
 *   1. 四种入口：均衡随机 70 题卷、固定卷 A（基础夯实）、固定卷 B（进阶辨析）、全库分模块专项刷
 *   2. 模拟考试（60 分钟倒计时 + 交卷评分 + 10 模块诊断条）与刷题解析（随做随查）双模式
 *   3. 错题本专项重练（错题自动收录，做对可一键移出错题本）
 *   4. 10 大模块高频考点速记折叠卡
 *   5. 本地自定义题库 JSON 导入/校验/清空（纯本地存储，全程 escHtml 防 XSS）
 *   6. 成绩单导出 .txt、浅/深色主题切换与 Safari closedby 降级
 */
(function () {
  "use strict";

  const DATA = window.PSYCHOLOGY_EXAM_DATA;
  // v2 独立存储键：避免与旧版 180 题存档的题目 ID 冲突
  const STORAGE_KEY = "psychology_exam_v2";
  const THEME_KEY = "portal_theme";
  const DURATION_MIN = 60;
  const CHAPTER_DURATION_MIN = 30;
  const SCORE_MAP = { single: 1.5, multi: 2, judge: 1 };
  const TYPE_LABELS = { single: "单选题", multi: "多选题", judge: "判断题" };
  const OPTION_KEYS = ["A", "B", "C", "D", "E", "F"];

  if (!DATA || !Array.isArray(DATA.questions) || !Array.isArray(DATA.modules)) {
    document.body.innerHTML = "<p style='padding:24px'>题库数据 data.js 未能加载，请检查文件路径。</p>";
    return;
  }

  // ---------------------- 基础工具函数 ----------------------
  const $ = (id) => document.getElementById(id);
  const modMap = new Map(DATA.modules.map((m) => [m.id, m]));

  let store = loadStore();
  let activeKey = null; // "random" | "paperA" | "paperB" | "bank" | "wrong"
  let timerHandle = null;
  let toastTimer = null;

  /** 默认本地存储结构 */
  function defaultStore() {
    return {
      lastMode: "exam",
      sessions: {},      // 每个入口独立的作答会话
      wrongIds: [],      // 错题本题目 ID 数组
      customQuestions: [], // 用户本地导入的自定义题
      drillFilter: { moduleId: "all", type: "all" },
    };
  }

  /** 安全读取 localStorage */
  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultStore();
      const parsed = JSON.parse(raw);
      return {
        ...defaultStore(),
        ...parsed,
        sessions: parsed.sessions || {},
        wrongIds: Array.isArray(parsed.wrongIds) ? parsed.wrongIds : [],
        customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
        drillFilter: parsed.drillFilter || { moduleId: "all", type: "all" },
      };
    } catch (e) {
      return defaultStore();
    }
  }

  /** 安全保存 localStorage */
  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  /** HTML 安全转义（渲染题干、解析、自定义导入内容前必须调用） */
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /** 底部轻提示 */
  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
  }

  /** 返回合并后的全量题库映射（内置 180 题 + 自定义导入题） */
  function getAllQuestions() {
    return DATA.questions.concat(store.customQuestions);
  }

  function getQuestionMap() {
    return new Map(getAllQuestions().map((q) => [q.id, q]));
  }

  // ---------------------- 主题切换（遵循 Modern Web Guidance 两态覆盖） ----------------------
  function getSystemDark() {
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
    let curStored = null;
    try { curStored = localStorage.getItem(THEME_KEY); } catch (e) {}
    const renderedDark = curStored ? curStored === "dark" : getSystemDark();
    const target = renderedDark ? "light" : "dark";
    const sysPref = getSystemDark() ? "dark" : "light";
    // 目标方案与系统当前一致时删除存储键，恢复跟随系统偏好
    try {
      if (target === sysPref) localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, target);
    } catch (e) {}
    applyTheme(target === sysPref ? null : target);
  });
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_KEY) applyTheme(e.newValue);
  });

  // ---------------------- Safari <dialog closedby="any"> 降级 ----------------------
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    document.querySelectorAll('dialog[closedby="any"]').forEach((dlg) => {
      dlg.addEventListener("click", (event) => {
        if (event.target !== dlg) return;
        const r = dlg.getBoundingClientRect();
        const inside = r.top <= event.clientY && event.clientY <= r.top + r.height
          && r.left <= event.clientX && event.clientX <= r.left + r.width;
        if (!inside) dlg.close();
      });
    });
  }

  // ---------------------- 抽卷与会话管理 ----------------------
  /** 洗牌工具（Fisher-Yates 算法） */
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** 判断是否为单章原卷 key（ch1..ch10） */
  function isChapterKey(key) {
    return typeof key === "string" && /^ch([1-9]|10)$/.test(key);
  }

  /** 按试卷类型计算单题分值：单章原卷 20 题每题 5 分，其余按题型分值 */
  function getQuestionPoints(q, key) {
    return isChapterKey(key) ? 5 : (SCORE_MAP[q.type] || 1);
  }

  /** 按试卷类型返回考试限时（分钟） */
  function getDurationMin(key) {
    return isChapterKey(key) ? CHAPTER_DURATION_MIN : DURATION_MIN;
  }

  /** 按 10 章分层随机抽取 40 单选 + 10 多选 + 20 判断 = 70 题（满分 100） */
  function drawBalancedRandomIds() {
    const singles = [];
    const singlePoolRest = [];
    const multis = [];
    const judges = [];
    DATA.modules.forEach((m) => {
      const pool = DATA.questions.filter((q) => q.moduleId === m.id);
      const shuffledSingles = shuffle(pool.filter((q) => q.type === "single"));
      // 每章先保底抽 3 道单选（共 30 题），剩余单选统一入池再补 10 题凑满 40 道
      singles.push(...shuffledSingles.slice(0, 3).map((q) => q.id));
      singlePoolRest.push(...shuffledSingles.slice(3).map((q) => q.id));
      multis.push(...shuffle(pool.filter((q) => q.type === "multi")).slice(0, 1).map((q) => q.id));
      judges.push(...shuffle(pool.filter((q) => q.type === "judge")).slice(0, 2).map((q) => q.id));
    });
    singles.push(...shuffle(singlePoolRest).slice(0, 10));
    return [...shuffle(singles), ...shuffle(multis), ...shuffle(judges)];
  }

  /** 根据入口 key 获取精简后的试卷元信息（cardTitle/meta 用于首页短卡片，title/sub 用于做题页） */
  function getEntryMeta(key) {
    if (isChapterKey(key)) {
      const mod = modMap.get(key);
      // 去掉“第X章 ”前缀，只保留编号 + 简洁章节名
      const shortTitle = mod ? mod.name.replace(/^第\d+章\s*/, "") : key;
      const chNo = mod && mod.chapter ? mod.chapter : key;
      const title = `${chNo} ${shortTitle}`;
      const meta = "20 题 · 100 分 · 30 分钟";
      return { title, cardTitle: title, meta, sub: meta, badge: `${chNo} 原卷`, timed: true };
    }
    if (key === "random") {
      const meta = "70 题 · 100 分 · 60 分钟";
      return { title: "全真随机模拟卷", cardTitle: "随机模拟卷", meta, sub: meta, badge: "随机组卷", timed: true };
    }
    if (key === "paperA") {
      const meta = "70 题 · 100 分 · 60 分钟";
      return { title: "固定模考卷 A", cardTitle: "模拟卷 A", meta, sub: meta, badge: "卷 A", timed: true };
    }
    if (key === "paperB") {
      const meta = "70 题 · 100 分 · 60 分钟";
      return { title: "固定模考卷 B", cardTitle: "模拟卷 B", meta, sub: meta, badge: "卷 B", timed: true };
    }
    if (key === "bank") {
      const meta = `${getAllQuestions().length} 题 · 不限时`;
      return { title: "全库专项刷题", cardTitle: "全库刷题", meta, sub: meta, badge: "全库专项", timed: false };
    }
    return { title: "错题本", cardTitle: "错题本", meta: "不限时", sub: "不限时", badge: "错题重练", timed: false };
  }

  /** 读取或初始化指定入口会话 */
  function getSession(key) {
    if (!store.sessions[key]) {
      let ids = [];
      if (key === "random") ids = drawBalancedRandomIds();
      else if (key === "paperA") ids = DATA.fixedPapers.paperA.slice();
      else if (key === "paperB") ids = DATA.fixedPapers.paperB.slice();
      else if (isChapterKey(key)) ids = (DATA.chapterPapers && DATA.chapterPapers[key] ? DATA.chapterPapers[key].slice() : []);
      else if (key === "bank") ids = getAllQuestions().map((q) => q.id);
      else if (key === "wrong") ids = store.wrongIds.slice();

      store.sessions[key] = {
        mode: (key === "bank" || key === "wrong") ? "practice" : (store.lastMode || "exam"),
        phase: "idle", // idle | running | finished
        questionIds: ids,
        answers: {},   // single/judge 为字符串；multi 为排序字母数组
        revealed: {},  // 刷题模式已核对题目 ID
        flags: {},     // 标疑题目 ID
        remainingSec: getDurationMin(key) * 60,
        lastScore: null,
        bestScore: null,
        finishedAt: null,
      };
    }
    // 全库与错题本始终按最新题库/错题集同步 ID
    const s = store.sessions[key];
    if (key === "bank") s.questionIds = getAllQuestions().map((q) => q.id);
    if (key === "wrong") {
      const qMap = getQuestionMap();
      s.questionIds = store.wrongIds.filter((id) => qMap.has(id));
    }
    return s;
  }

  /** 判断某道题是否已作答 */
  function isAnswered(q, val) {
    if (q.type === "multi") return Array.isArray(val) && val.length > 0;
    return typeof val === "string" && val.length > 0;
  }

  /** 判断某道题作答是否正确（多选题先排序再比对，避免勾选顺序影响判定） */
  function checkCorrect(q, val) {
    if (!isAnswered(q, val)) return false;
    if (q.type === "multi") {
      const userSig = val.slice().sort().join("");
      const ansSig = q.answer.slice().sort().join("");
      return userSig === ansSig;
    }
    return val === q.answer;
  }

  /** 格式化正确答案用于解析展示 */
  function formatAnswer(q) {
    if (q.type === "judge") return q.answer === "T" ? "正确（T）" : "错误（F）";
    if (q.type === "multi") return q.answer.join("、");
    return q.answer;
  }

  /** 格式化用户答案用于成绩单导出 */
  function formatUserAnswer(q, val) {
    if (!isAnswered(q, val)) return "（未作答）";
    if (q.type === "judge") return val === "T" ? "正确（T）" : "错误（F）";
    if (q.type === "multi") return val.slice().sort().join("、");
    return val;
  }

  /** 记录或移除错题 */
  function addWrongId(qid) {
    if (!store.wrongIds.includes(qid)) {
      store.wrongIds.push(qid);
      saveStore();
    }
  }
  function removeWrongId(qid) {
    const idx = store.wrongIds.indexOf(qid);
    if (idx !== -1) {
      store.wrongIds.splice(idx, 1);
      saveStore();
    }
  }

  /** 统计成绩与 10 章正确率（支持单章原卷每题 5 分计分） */
  function computeScoreStats(session, key) {
    const qMap = getQuestionMap();
    const byType = {
      single: { right: 0, total: 0, score: 0, max: 0 },
      multi: { right: 0, total: 0, score: 0, max: 0 },
      judge: { right: 0, total: 0, score: 0, max: 0 },
    };
    const byMod = {};
    DATA.modules.forEach((m) => { byMod[m.id] = { right: 0, total: 0 }; });
    let totalScore = 0;
    let maxScore = 0;

    session.questionIds.forEach((id) => {
      const q = qMap.get(id);
      if (!q) return;
      const pts = getQuestionPoints(q, key);
      const ok = checkCorrect(q, session.answers[id]);
      byType[q.type].total += 1;
      byType[q.type].max += pts;
      maxScore += pts;
      if (ok) {
        byType[q.type].right += 1;
        byType[q.type].score += pts;
        totalScore += pts;
      }
      if (!byMod[q.moduleId]) byMod[q.moduleId] = { right: 0, total: 0 };
      byMod[q.moduleId].total += 1;
      if (ok) byMod[q.moduleId].right += 1;
    });

    // 按满分折算 100 分制（综合卷与单章原卷 maxScore 均为 100）
    const pctScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 1000) / 10 : 0;
    return { totalScore, maxScore, pctScore, byType, byMod };
  }

  // ---------------------- 视图 1：渲染选卷首页 ----------------------
  function renderStartView() {
    stopTimer();
    activeKey = null;
    $("viewStart").classList.remove("hidden");
    $("viewExam").classList.add("hidden");
    $("examModeBadge").classList.add("hidden");
    $("timerBox").classList.add("hidden");
    $("btnToggleSheet").classList.add("hidden");
    $("btnSubmitTop").classList.add("hidden");

    // 同步模式单选框
    document.querySelectorAll('input[name="runMode"]').forEach((r) => {
      r.checked = r.value === (store.lastMode || "exam");
    });

    const cards = ["random", "paperA", "paperB", "bank"];
    const totalAll = getAllQuestions().length;
    $("headerSub").textContent = "10 章 · 200 题";

    // 精简综合练习卡片：只保留标题、状态、一行短信息与按钮
    $("paperGrid").innerHTML = cards.map((key) => {
      const meta = getEntryMeta(key);
      const s = getSession(key);
      let statusText = "待开始";
      let doneCls = "";
      if (s.phase === "running") {
        const answeredCount = s.questionIds.filter((id) => {
          const q = getQuestionMap().get(id);
          return q && isAnswered(q, s.answers[id]);
        }).length;
        statusText = `${answeredCount}/${s.questionIds.length}`;
      } else if (s.bestScore != null && key !== "bank") {
        statusText = `${s.bestScore} 分`;
        doneCls = " done";
      } else if (key === "bank") {
        const revCount = Object.keys(s.revealed || {}).length;
        statusText = revCount > 0 ? `${revCount}/${totalAll}` : "待开始";
        if (revCount > 0) doneCls = " done";
      }

      const primaryBtnText = s.phase === "running"
        ? "继续"
        : (key === "bank" ? "进入" : (s.phase === "finished" ? "查看" : "开始"));

      return `
        <article class="paper-card">
          <div class="paper-card-head">
            <h3>${escHtml(meta.cardTitle)}</h3>
            <span class="score-badge${doneCls}">${escHtml(statusText)}</span>
          </div>
          <span class="paper-line">${escHtml(meta.meta)}</span>
          <div class="paper-card-foot">
            <button type="button" class="btn btn-sm btn-primary" data-open-entry="${key}">${primaryBtnText}</button>
            ${key === "random" ? `<button type="button" class="btn btn-sm btn-ghost" data-reroll-entry="random">换一组</button>` : ""}
          </div>
        </article>`;
    }).join("");

    // 精简 10 张章节原卷卡片：只留编号、状态与去掉“第X章 ”前缀的短标题
    const qMap = getQuestionMap();
    $("chapterGrid").innerHTML = DATA.modules.map((m) => {
      const s = getSession(m.id);
      const ids = s.questionIds;
      const shortTitle = m.name.replace(/^第\d+章\s*/, "");
      let stText = "待开始";
      let stCls = "";
      if (s.phase === "running") {
        const done = ids.filter((id) => {
          const q = qMap.get(id);
          return q && isAnswered(q, s.answers[id]);
        }).length;
        stText = `${done}/${ids.length}`;
      } else if (s.bestScore != null) {
        stText = `${s.bestScore}分`;
        stCls = " done";
      }
      return `
        <button type="button" class="chapter-card" data-open-entry="${escHtml(m.id)}">
          <div class="chapter-card-top">
            <span class="chapter-tag">${escHtml(m.chapter || m.id)}</span>
            <span class="chapter-status${stCls}">${escHtml(stText)}</span>
          </div>
          <span class="chapter-title">${escHtml(shortTitle)}</span>
        </button>`;
    }).join("");

    // 工具胶囊只显示数字角标，数量为 0 时自动隐藏
    const validWrong = store.wrongIds.filter((id) => getQuestionMap().has(id));
    $("wrongBookCount").textContent = String(validWrong.length);
    $("wrongBookCount").classList.toggle("hidden", validWrong.length === 0);
    $("customCountBadge").textContent = String(store.customQuestions.length);
    $("customCountBadge").classList.toggle("hidden", store.customQuestions.length === 0);
  }

  // ---------------------- 倒计时控制 ----------------------
  function stopTimer() {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
  }

  function formatTime(sec) {
    const safe = Math.max(0, Math.floor(sec));
    const m = String(Math.floor(safe / 60)).padStart(2, "0");
    const s = String(safe % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function updateTimerDisplay(sec) {
    $("timerText").textContent = formatTime(sec);
    $("timerBox").classList.toggle("urgent", sec <= 300);
  }

  function startTimer(key) {
    stopTimer();
    const s = getSession(key);
    const meta = getEntryMeta(key);
    if (!meta.timed || s.mode !== "exam" || s.phase !== "running") {
      $("timerBox").classList.add("hidden");
      return;
    }
    $("timerBox").classList.remove("hidden");
    updateTimerDisplay(s.remainingSec);
    timerHandle = setInterval(() => {
      if (activeKey !== key) { stopTimer(); return; }
      s.remainingSec -= 1;
      updateTimerDisplay(s.remainingSec);
      if (s.remainingSec % 5 === 0) saveStore();
      if (s.remainingSec <= 0) {
        stopTimer();
        showToast("考试时间到，系统已自动交卷评分");
        finishExam(key);
      }
    }, 1000);
  }

  // ---------------------- 渲染考点速记面板 ----------------------
  function renderGuidePanel() {
    const html = `<div class="guide-grid">${DATA.modules.map((m) => `
      <div class="guide-card">
        <h4>${escHtml(m.name)}</h4>
        <ul>${m.keyPoints.map((kp) => `<li>${escHtml(kp)}</li>`).join("")}</ul>
      </div>`).join("")}</div>`;
    $("checklistPanel").innerHTML = html;
  }

  /** 填充模块筛选下拉选项（含自定义题分类） */
  function populateModuleSelect() {
    const sel = $("selModule");
    sel.innerHTML = `<option value="all">全部模块</option>` +
      DATA.modules.map((m) => `<option value="${escHtml(m.id)}">${escHtml(m.name)}</option>`).join("") +
      `<option value="custom">自定义导入题</option>`;
    sel.value = store.drillFilter.moduleId || "all";
    $("selType").value = store.drillFilter.type || "all";
  }

  // ---------------------- 视图 2：进入并渲染考场 ----------------------
  function openEntry(key, forceNewRandom) {
    if (key === "wrong") {
      const qMap = getQuestionMap();
      const validWrong = store.wrongIds.filter((id) => qMap.has(id));
      if (!validWrong.length) {
        showToast("错题本目前是空的，先去做一套模拟卷吧！");
        return;
      }
    }

    activeKey = key;
    const s = getSession(key);
    const meta = getEntryMeta(key);

    if (key === "random" && forceNewRandom) {
      s.questionIds = drawBalancedRandomIds();
      s.answers = {};
      s.revealed = {};
      s.flags = {};
      s.remainingSec = getDurationMin(key) * 60;
      s.phase = "running";
      s.mode = store.lastMode || "exam";
    } else if (s.phase === "idle") {
      s.mode = meta.timed ? (store.lastMode || "exam") : "practice";
      s.phase = "running";
      if (!s.questionIds.length && key === "random") s.questionIds = drawBalancedRandomIds();
    } else if (s.phase === "running" && meta.timed && key !== "bank" && key !== "wrong") {
      // 保留原运行中模式，避免误切丢失进度
    }

    saveStore();
    $("viewStart").classList.add("hidden");
    $("viewExam").classList.remove("hidden");
    $("btnToggleSheet").classList.remove("hidden");
    $("activePaperTitle").textContent = meta.title;
    $("activePaperSub").textContent = meta.sub;
    $("chkWrongOnly").checked = false;
    $("chkFlagOnly").checked = false;
    $("checklistPanel").classList.add("hidden");

    const isDrill = (key === "bank" || key === "wrong");
    $("drillFilters").classList.toggle("hidden", !isDrill);
    $("btnReroll").classList.toggle("hidden", key !== "random");

    if (isDrill) populateModuleSelect();
    updateExamHeaderUI(s, meta);
    renderExamContent();
    startTimer(key);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function updateExamHeaderUI(s, meta) {
    const isExamRunning = meta.timed && s.mode === "exam" && s.phase === "running";
    const isFinished = s.phase === "finished";
    $("examModeBadge").classList.remove("hidden");
    $("examModeBadge").textContent = isFinished
      ? "已交卷批改"
      : (s.mode === "exam" ? "模拟考试模式" : "刷题解析模式");
    $("btnSubmitTop").classList.toggle("hidden", !isExamRunning);
    $("btnSubmitSheet").classList.toggle("hidden", !meta.timed || isFinished || s.mode !== "exam");
    $("btnRetakeSheet").classList.toggle("hidden", !isFinished && meta.timed && s.mode === "exam");
  }

  /** 根据筛选条件获取当前要显示的题目列表 */
  function getFilteredQuestions(s) {
    const qMap = getQuestionMap();
    const wrongOnly = $("chkWrongOnly").checked;
    const flagOnly = $("chkFlagOnly").checked;
    const isDrill = (activeKey === "bank" || activeKey === "wrong");

    return s.questionIds
      .map((id, idx) => ({ q: qMap.get(id), origIdx: idx }))
      .filter(({ q }) => {
        if (!q) return false;
        if (isDrill) {
          if (store.drillFilter.moduleId !== "all" && q.moduleId !== store.drillFilter.moduleId) return false;
          if (store.drillFilter.type !== "all" && q.type !== store.drillFilter.type) return false;
        }
        const revealed = s.phase === "finished" || Boolean(s.revealed[q.id]);
        if (wrongOnly) {
          if (!revealed || checkCorrect(q, s.answers[q.id])) return false;
        }
        if (flagOnly && !s.flags[q.id]) return false;
        return true;
      });
  }

  /** 渲染交卷成绩与 10 章诊断条（单章原卷只显示本章题型汇总，避免 9 个空白条） */
  function renderResultBanner(s) {
    const box = $("resultBanner");
    const meta = getEntryMeta(activeKey);
    if (!meta.timed || s.phase !== "finished") {
      box.classList.add("hidden");
      return;
    }
    const st = computeScoreStats(s, activeKey);
    const grade = st.pctScore >= 90 ? "优秀" : st.pctScore >= 80 ? "良好" : st.pctScore >= 60 ? "合格" : "待加强";
    const gradeCls = st.pctScore >= 80 ? "" : st.pctScore >= 60 ? " warn" : " err";

    let diagHtml = "";
    if (!isChapterKey(activeKey)) {
      const modBars = DATA.modules.map((m) => {
        const bm = st.byMod[m.id] || { right: 0, total: 0 };
        const pct = bm.total ? Math.round((bm.right / bm.total) * 100) : 0;
        const fillCls = pct >= 80 ? "" : pct >= 60 ? " mid" : " low";
        return `
          <div class="mod-bar-item">
            <span class="mod-bar-name">${escHtml(m.shortName)}</span>
            <div class="mod-bar-track"><div class="mod-bar-fill${fillCls}" style="width:${pct}%"></div></div>
            <span class="mod-bar-val">${bm.right}/${bm.total} (${pct}%)</span>
          </div>`;
      }).join("");
      diagHtml = `
        <div class="module-diag-title">10 章正确率诊断（薄弱章节建议打开对应“原卷”或“考点速记”复盘）</div>
        <div class="module-bars">${modBars}</div>`;
    }

    box.classList.remove("hidden");
    box.innerHTML = `
      <div class="result-top">
        <div class="result-score-box">
          <span class="result-score-num">${st.pctScore}</span>
          <span class="muted">/ 100 分</span>
          <span class="result-grade${gradeCls}">${grade}</span>
        </div>
        <div class="result-breakdown">
          <span class="bd-pill">单选 <strong>${st.byType.single.right}/${st.byType.single.total}</strong>（${st.byType.single.score}分）</span>
          <span class="bd-pill">多选 <strong>${st.byType.multi.right}/${st.byType.multi.total}</strong>（${st.byType.multi.score}分）</span>
          <span class="bd-pill">判断 <strong>${st.byType.judge.right}/${st.byType.judge.total}</strong>（${st.byType.judge.score}分）</span>
        </div>
      </div>
      ${diagHtml}`;
  }

  /** 渲染题目区 + 答题卡 */
  function renderExamContent() {
    const s = getSession(activeKey);
    const meta = getEntryMeta(activeKey);
    renderResultBanner(s);

    const list = getFilteredQuestions(s);
    const container = $("questionsContainer");

    if (!list.length) {
      container.innerHTML = `<div class="empty-state">当前筛选条件下没有可显示的题目，试着关闭筛选或返回首页。</div>`;
    } else {
      let lastType = null;
      const chunks = [];
      list.forEach(({ q, origIdx }) => {
        if (q.type !== lastType && activeKey !== "bank" && activeKey !== "wrong") {
          lastType = q.type;
          const cnt = s.questionIds.filter((id) => (getQuestionMap().get(id) || {}).type === q.type).length;
          const unitPts = getQuestionPoints(q, activeKey);
          chunks.push(`
            <div class="section-head">
              <h3>${TYPE_LABELS[q.type]} · ${cnt} 题 · 每题 ${unitPts} 分</h3>
              ${q.type === "multi" ? "<span>全对才得分</span>" : ""}
            </div>`);
        }

        const modObj = modMap.get(q.moduleId);
        const modName = modObj ? modObj.shortName : "自定义";
        const val = s.answers[q.id];
        const revealed = s.phase === "finished" || Boolean(s.revealed[q.id]);
        const isRight = revealed && checkCorrect(q, val);
        const cardCls = revealed ? (isRight ? " is-right" : " is-wrong") : "";
        const flagged = Boolean(s.flags[q.id]);

        let optsHtml = "";
        if (q.type === "judge") {
          optsHtml = `<div class="judge-row">${q.options.map((o) => {
            const selected = val === o.key;
            let cls = "judge-btn";
            if (revealed) {
              if (o.key === q.answer) cls += " ans-correct";
              else if (selected && o.key !== q.answer) cls += " ans-wrong";
            } else if (selected) {
              cls += " selected";
            }
            return `<button type="button" class="${cls}" data-pick-judge="${escHtml(q.id)}" data-val="${o.key}" ${revealed ? "disabled" : ""}>${o.key === "T" ? "✓ " : "✗ "}${escHtml(o.text)}</button>`;
          }).join("")}</div>`;
        } else {
          const inputType = q.type === "multi" ? "checkbox" : "radio";
          optsHtml = `<div class="opts-grid">${q.options.map((o) => {
            const selected = q.type === "multi"
              ? (Array.isArray(val) && val.includes(o.key))
              : val === o.key;
            const isAnsKey = q.type === "multi"
              ? q.answer.includes(o.key)
              : q.answer === o.key;
            let cls = "opt-label";
            if (revealed) {
              if (isAnsKey) cls += " ans-correct";
              else if (selected && !isAnsKey) cls += " ans-wrong";
            } else if (selected) {
              cls += " selected";
            }
            return `
              <label class="${cls}">
                <input type="${inputType}" name="q_${escHtml(q.id)}" value="${o.key}" data-qid="${escHtml(q.id)}" data-qtype="${q.type}" ${selected ? "checked" : ""} ${revealed ? "disabled" : ""} />
                <span class="opt-key">${o.key}.</span>
                <span>${escHtml(o.text)}</span>
              </label>`;
          }).join("")}</div>`;
        }

        const inWrongBook = store.wrongIds.includes(q.id);
        const showCheckBtn = s.mode === "practice" && s.phase !== "finished" && !revealed;
        const showRemoveWrongBtn = activeKey === "wrong" && revealed && isRight && inWrongBook;

        let expHtml = "";
        if (revealed) {
          expHtml = `
            <div class="exp-box ${isRight ? "right" : "wrong"}">
              <div class="exp-verdict">
                <span>${isRight ? "✅ 回答正确" : (isAnswered(q, val) ? "❌ 回答有误" : "⚪ 未作答")}</span>
                <span>正确答案：${escHtml(formatAnswer(q))}</span>
                ${showRemoveWrongBtn ? `<button type="button" class="btn btn-sm btn-ghost" data-remove-wrong="${escHtml(q.id)}">已掌握，移出错题本</button>` : ""}
              </div>
              <div>${escHtml(q.explanation || "本原题未附带解析，请结合上方正确答案与考点记忆。")}</div>
              ${q.kp ? `<div class="exp-kp">考点：${escHtml(q.kp)}</div>` : ""}
            </div>`;
        }

        // 单章原卷里每题都属同一章，隐藏重复的章节标签；考点标签统一挪进解析区减少视觉干扰
        const showModTag = !isChapterKey(activeKey);
        chunks.push(`
          <article class="q-card${cardCls}" id="card_${escHtml(q.id)}">
            <div class="q-head">
              <div class="q-badges">
                <span class="q-num">#${origIdx + 1}</span>
                <span class="q-type-tag">${TYPE_LABELS[q.type]}</span>
                ${showModTag ? `<span class="q-mod-tag">${escHtml(modName)}</span>` : ""}
                <span class="q-score-tag">${getQuestionPoints(q, activeKey)} 分</span>
              </div>
              <div class="q-actions">
                <button type="button" class="flag-btn${flagged ? " flagged" : ""}" data-flag="${escHtml(q.id)}">${flagged ? "★ 已标疑" : "☆ 标疑"}</button>
              </div>
            </div>
            <p class="q-stem">${escHtml(q.stem)}</p>
            ${optsHtml}
            ${showCheckBtn ? `<div class="q-foot-bar"><button type="button" class="btn btn-sm btn-primary" data-reveal="${escHtml(q.id)}">核对答案与解析</button></div>` : ""}
            ${expHtml}
          </article>`);
      });
      container.innerHTML = chunks.join("");
    }

    renderAnswerSheet(s, meta);
  }

  /** 渲染右侧粘性答题卡 */
  function renderAnswerSheet(s) {
    const qMap = getQuestionMap();
    const total = s.questionIds.length;
    const answered = s.questionIds.filter((id) => {
      const q = qMap.get(id);
      return q && isAnswered(q, s.answers[id]);
    }).length;
    const pct = total ? Math.round((answered / total) * 100) : 0;
    $("sheetProgressText").textContent = `${answered} / ${total}`;
    $("sheetProgressBar").value = pct;
    $("sheetProgressBar").textContent = `${pct}%`;

    const groups = [
      { type: "single", label: "单选题" },
      { type: "multi", label: "多选题" },
      { type: "judge", label: "判断题" },
    ];
    $("sheetGridWrap").innerHTML = groups.map((g) => {
      const items = s.questionIds
        .map((id, idx) => ({ id, idx, q: qMap.get(id) }))
        .filter((x) => x.q && x.q.type === g.type);
      if (!items.length) return "";
      const dots = items.map(({ id, idx, q }) => {
        const ans = isAnswered(q, s.answers[id]);
        const rev = s.phase === "finished" || Boolean(s.revealed[id]);
        let cls = "sheet-num";
        if (rev) cls += checkCorrect(q, s.answers[id]) ? " right" : " wrong";
        else if (ans) cls += " answered";
        if (s.flags[id]) cls += " flagged";
        return `<button type="button" class="${cls}" data-jump="${escHtml(id)}">${idx + 1}</button>`;
      }).join("");
      return `<div><div class="sheet-group-title">${g.label}（${items.length}）</div><div class="sheet-dots">${dots}</div></div>`;
    }).join("");
  }

  // ---------------------- 交卷、重做与导出 ----------------------
  function finishExam(key) {
    const s = getSession(key);
    const qMap = getQuestionMap();
    s.phase = "finished";
    s.finishedAt = new Date().toISOString();
    const st = computeScoreStats(s, key);
    s.lastScore = st.pctScore;
    if (s.bestScore == null || st.pctScore > s.bestScore) s.bestScore = st.pctScore;

    // 交卷后自动将答错题收录进错题本
    s.questionIds.forEach((id) => {
      const q = qMap.get(id);
      if (q && !checkCorrect(q, s.answers[id])) addWrongId(id);
    });

    stopTimer();
    saveStore();
    updateExamHeaderUI(s, getEntryMeta(key));
    $("timerBox").classList.add("hidden");
    renderExamContent();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast(`交卷完成！得分 ${st.pctScore} 分`);
  }

  function exportReportTxt() {
    const s = getSession(activeKey);
    const meta = getEntryMeta(activeKey);
    const qMap = getQuestionMap();
    const st = computeScoreStats(s, activeKey);
    const lines = [
      `《大学生心理健康教育》模拟考场成绩单`,
      `试卷：${meta.title}`,
      `时间：${new Date().toLocaleString("zh-CN")}`,
      `得分：${st.pctScore} / 100 分`,
      `单选：${st.byType.single.right}/${st.byType.single.total} | 多选：${st.byType.multi.right}/${st.byType.multi.total} | 判断：${st.byType.judge.right}/${st.byType.judge.total}`,
      "",
      "---- 各模块正确率 ----",
    ];
    DATA.modules.forEach((m) => {
      const bm = st.byMod[m.id] || { right: 0, total: 0 };
      if (bm.total > 0) lines.push(`${m.name}：${bm.right}/${bm.total} (${Math.round(bm.right / bm.total * 100)}%)`);
    });
    lines.push("", "---- 错题与解析回顾 ----");
    let wrongCount = 0;
    s.questionIds.forEach((id, i) => {
      const q = qMap.get(id);
      if (!q || checkCorrect(q, s.answers[id])) return;
      wrongCount += 1;
      lines.push(
        `${wrongCount}. [原第${i + 1}题 · ${TYPE_LABELS[q.type]}] ${q.stem}`,
        `   我的作答：${formatUserAnswer(q, s.answers[id])} | 正确答案：${formatAnswer(q)}`,
        `   解析：${q.explanation || "本题暂无解析。"}`,
        ""
      );
    });
    if (!wrongCount) lines.push("恭喜！本卷全部答对，无错题记录。");

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `心理健康模拟成绩单_${activeKey}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("成绩单已导出");
  }

  // ---------------------- 自定义题库 JSON 导入与校验 ----------------------
  const SAMPLE_CUSTOM_JSON = [
    {
      type: "single",
      stem: "课堂补充：下列哪项是缓解急性焦虑的简便呼吸节奏？",
      options: ["快速浅喘", "吸气 4 秒、呼气 6~8 秒的慢深腹式呼吸", "长时间屏气", "边跑步边喝冰水"],
      answer: "B",
      kp: "课堂呼吸练习",
      explanation: "延长呼气能激活副交感神经，帮助身体从紧张警觉切换回平静状态。"
    },
    {
      type: "judge",
      stem: "课堂补充：考试前的轻度紧张可以提高专注度，不必强求自己完全零紧张。",
      answer: "T",
      kp: "考前焦虑",
      explanation: "适度生理唤醒有助调动注意资源，与耶克斯-多德森定律一致。"
    }
  ];

  /** 严格校验并标准化用户粘贴的自定义题数组 */
  function parseAndValidateCustom(rawText) {
    let arr;
    try {
      arr = JSON.parse(rawText);
    } catch (e) {
      throw new Error("JSON 格式解析失败，请检查引号、逗号和括号是否配对。");
    }
    if (!Array.isArray(arr) || !arr.length) {
      throw new Error("请提供非空的 JSON 数组（以 [ 开头、] 结尾）。");
    }
    const keys = OPTION_KEYS;
    let seq = store.customQuestions.length;
    const normalized = [];

    arr.forEach((item, idx) => {
      const no = idx + 1;
      if (!item || typeof item !== "object") throw new Error(`第 ${no} 题不是有效的对象。`);
      const type = item.type;
      if (!["single", "multi", "judge"].includes(type)) {
        throw new Error(`第 ${no} 题的 type 必须是 "single"、"multi" 或 "judge"。`);
      }
      const stem = String(item.stem || "").trim();
      if (!stem) throw new Error(`第 ${no} 题缺少题干 stem。`);
      const exp = String(item.explanation || "").trim();
      const kp = String(item.kp || "自定义导入").trim();
      seq += 1;
      const id = `C${String(seq).padStart(3, "0")}_${Date.now().toString(36).slice(-3)}`;

      if (type === "judge") {
        const ans = String(item.answer || "").toUpperCase();
        if (ans !== "T" && ans !== "F") throw new Error(`第 ${no} 道判断题的 answer 须为 "T" 或 "F"。`);
        normalized.push({
          id, type, moduleId: "custom", stem,
          options: [{ key: "T", text: "正确" }, { key: "F", text: "错误" }],
          answer: ans, kp, explanation: exp,
        });
      } else {
        if (!Array.isArray(item.options) || item.options.length < 2 || item.options.length > 6) {
          throw new Error(`第 ${no} 题的 options 须为包含 2~6 个选项的数组。`);
        }
        const localKeys = keys.slice(0, item.options.length);
        const opts = item.options.map((o, k) => {
          const text = typeof o === "string" ? o.trim() : String((o && o.text) || "").trim();
          if (!text) throw new Error(`第 ${no} 题第 ${k + 1} 个选项为空。`);
          return { key: localKeys[k], text };
        });
        if (type === "single") {
          const ans = String(item.answer || "").toUpperCase();
          if (!localKeys.includes(ans)) throw new Error(`第 ${no} 道单选题的 answer 须为 ${localKeys[0]}~${localKeys[localKeys.length - 1]}。`);
          normalized.push({ id, type, moduleId: "custom", stem, options: opts, answer: ans, kp, explanation: exp });
        } else {
          const ansArr = Array.isArray(item.answer)
            ? [...new Set(item.answer.map((x) => String(x).toUpperCase()))].sort()
            : [];
          if (ansArr.length < 2 || ansArr.some((x) => !localKeys.includes(x))) {
            throw new Error(`第 ${no} 道多选题的 answer 须为至少 2 个 ${localKeys[0]}~${localKeys[localKeys.length - 1]} 字母的数组。`);
          }
          normalized.push({ id, type, moduleId: "custom", stem, options: opts, answer: ansArr, kp, explanation: exp });
        }
      }
    });
    return normalized;
  }

  function refreshImportDialogInfo() {
    $("importCountInfo").textContent = `当前已导入 ${store.customQuestions.length} 道自定义题。`;
    $("importErrorMsg").classList.add("hidden");
  }

  // ---------------------- 全局事件绑定 ----------------------
  $("btnGoHome").addEventListener("click", renderStartView);

  document.querySelectorAll('input[name="runMode"]').forEach((radio) => {
    radio.addEventListener("change", (e) => {
      store.lastMode = e.target.value;
      saveStore();
    });
  });

  $("paperGrid").addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-open-entry]");
    if (openBtn) {
      openEntry(openBtn.dataset.openEntry, false);
      return;
    }
    const rerollBtn = e.target.closest("[data-reroll-entry]");
    if (rerollBtn) {
      openEntry("random", true);
    }
  });

  // 10 章原卷网格点击入口
  $("chapterGrid").addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-open-entry]");
    if (openBtn) openEntry(openBtn.dataset.openEntry, false);
  });

  $("btnWrongBook").addEventListener("click", () => openEntry("wrong", false));
  $("btnOpenGuide").addEventListener("click", () => {
    openEntry("bank", false);
    $("checklistPanel").classList.remove("hidden");
  });
  $("btnOpenImport").addEventListener("click", () => {
    refreshImportDialogInfo();
    $("dlgImport").showModal();
  });

  $("btnFillSample").addEventListener("click", () => {
    $("importJsonText").value = JSON.stringify(SAMPLE_CUSTOM_JSON, null, 2);
    $("importErrorMsg").classList.add("hidden");
  });

  $("importFileInput").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      $("importJsonText").value = String(reader.result || "");
      $("importErrorMsg").classList.add("hidden");
      showToast(`已读取 ${file.name}，点击“校验并追加导入”`);
    };
    reader.readAsText(file, "utf-8");
    e.target.value = "";
  });

  $("btnDoImport").addEventListener("click", () => {
    const raw = $("importJsonText").value.trim();
    const errEl = $("importErrorMsg");
    if (!raw) {
      errEl.textContent = "请先粘贴 JSON 题库内容或选择本地 .json 文件。";
      errEl.classList.remove("hidden");
      return;
    }
    try {
      const added = parseAndValidateCustom(raw);
      store.customQuestions.push(...added);
      saveStore();
      refreshImportDialogInfo();
      $("importJsonText").value = "";
      renderStartView();
      $("dlgImport").close();
      showToast(`成功追加导入 ${added.length} 道自定义题！`);
    } catch (err) {
      errEl.textContent = err.message || "导入失败";
      errEl.classList.remove("hidden");
    }
  });

  $("btnClearCustom").addEventListener("click", () => {
    if (!store.customQuestions.length) {
      showToast("当前没有可清空的自定义题目");
      return;
    }
    const customIds = new Set(store.customQuestions.map((q) => q.id));
    store.customQuestions = [];
    store.wrongIds = store.wrongIds.filter((id) => !customIds.has(id));
    saveStore();
    refreshImportDialogInfo();
    renderStartView();
    showToast("已清空全部自定义导入题目");
  });

  // 考试页工具栏事件
  $("selModule").addEventListener("change", (e) => {
    store.drillFilter.moduleId = e.target.value;
    saveStore();
    renderExamContent();
  });
  $("selType").addEventListener("change", (e) => {
    store.drillFilter.type = e.target.value;
    saveStore();
    renderExamContent();
  });
  $("chkWrongOnly").addEventListener("change", renderExamContent);
  $("chkFlagOnly").addEventListener("change", renderExamContent);
  $("btnToggleChecklist").addEventListener("click", () => {
    $("checklistPanel").classList.toggle("hidden");
  });
  $("btnReroll").addEventListener("click", () => openEntry("random", true));
  $("btnExportTxt").addEventListener("click", exportReportTxt);

  // 交卷确认弹窗
  function askSubmit() {
    const s = getSession(activeKey);
    const qMap = getQuestionMap();
    const unanswered = s.questionIds.filter((id) => {
      const q = qMap.get(id);
      return q && !isAnswered(q, s.answers[id]);
    }).length;
    $("dlgSubmitMsg").textContent = unanswered > 0
      ? `还有 ${unanswered} 道题尚未作答，确认现在交卷并查看成绩与模块诊断吗？`
      : `全部 ${s.questionIds.length} 道题均已作答，确认立即交卷评分吗？`;
    $("dlgSubmit").showModal();
  }
  $("btnSubmitTop").addEventListener("click", askSubmit);
  $("btnSubmitSheet").addEventListener("click", askSubmit);
  $("dlgSubmit").addEventListener("close", () => {
    if ($("dlgSubmit").returnValue === "confirm" && activeKey) finishExam(activeKey);
  });

  // 重做本卷弹窗
  function askReset() { $("dlgReset").showModal(); }
  $("btnResetPaper").addEventListener("click", askReset);
  $("btnRetakeSheet").addEventListener("click", askReset);
  $("dlgReset").addEventListener("close", () => {
    if ($("dlgReset").returnValue === "reset" && activeKey) {
      const s = getSession(activeKey);
      const meta = getEntryMeta(activeKey);
      s.answers = {};
      s.revealed = {};
      s.flags = {};
      s.remainingSec = getDurationMin(activeKey) * 60;
      s.phase = "running";
      s.mode = meta.timed ? (store.lastMode || "exam") : "practice";
      saveStore();
      updateExamHeaderUI(s, meta);
      renderExamContent();
      startTimer(activeKey);
      showToast("已清空本卷作答，重新开始");
    }
  });

  // 手机端答题卡抽屉开关
  $("btnToggleSheet").addEventListener("click", () => {
    const open = $("sheetAside").classList.toggle("open");
    $("btnToggleSheet").setAttribute("aria-expanded", String(open));
  });
  $("btnCloseSheet").addEventListener("click", () => {
    $("sheetAside").classList.remove("open");
    $("btnToggleSheet").setAttribute("aria-expanded", "false");
  });
  $("sheetAside").addEventListener("click", (e) => {
    if (e.target === $("sheetAside")) {
      $("sheetAside").classList.remove("open");
      $("btnToggleSheet").setAttribute("aria-expanded", "false");
    }
  });
  $("sheetGridWrap").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-jump]");
    if (!btn) return;
    const card = document.getElementById(`card_${btn.dataset.jump}`);
    if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
    $("sheetAside").classList.remove("open");
    $("btnToggleSheet").setAttribute("aria-expanded", "false");
  });

  // 试题区作答与操作代理事件
  $("questionsContainer").addEventListener("change", (e) => {
    const inp = e.target;
    if (!inp.dataset || !inp.dataset.qid || !activeKey) return;
    const s = getSession(activeKey);
    if (s.phase === "finished") return;
    const qid = inp.dataset.qid;
    const qtype = inp.dataset.qtype;
    // 刷题模式点击核对答案后锁定本题，避免答题卡与已显示判分高亮不同步
    if (s.revealed && s.revealed[qid]) return;

    if (qtype === "multi") {
      const prev = Array.isArray(s.answers[qid]) ? s.answers[qid].slice() : [];
      if (inp.checked && !prev.includes(inp.value)) prev.push(inp.value);
      if (!inp.checked) {
        const idx = prev.indexOf(inp.value);
        if (idx !== -1) prev.splice(idx, 1);
      }
      s.answers[qid] = prev.sort();
    } else {
      s.answers[qid] = inp.value;
    }
    // 更新卡片内选项高亮态并刷新答题卡
    const card = document.getElementById(`card_${qid}`);
    if (card) {
      card.querySelectorAll(".opt-label").forEach((lbl) => {
        const box = lbl.querySelector("input");
        lbl.classList.toggle("selected", Boolean(box && box.checked));
      });
    }
    saveStore();
    renderAnswerSheet(s);
  });

  $("questionsContainer").addEventListener("click", (e) => {
    if (!activeKey) return;
    const s = getSession(activeKey);

    const judgeBtn = e.target.closest("[data-pick-judge]");
    if (judgeBtn && s.phase !== "finished" && !(s.revealed && s.revealed[judgeBtn.dataset.pickJudge])) {
      const qid = judgeBtn.dataset.pickJudge;
      s.answers[qid] = judgeBtn.dataset.val;
      const card = document.getElementById(`card_${qid}`);
      if (card) {
        card.querySelectorAll(".judge-btn").forEach((b) => {
          b.classList.toggle("selected", b.dataset.val === s.answers[qid]);
        });
      }
      saveStore();
      renderAnswerSheet(s);
      return;
    }

    const flagBtn = e.target.closest("[data-flag]");
    if (flagBtn) {
      const qid = flagBtn.dataset.flag;
      s.flags[qid] = !s.flags[qid];
      saveStore();
      renderExamContent();
      return;
    }

    const revealBtn = e.target.closest("[data-reveal]");
    if (revealBtn) {
      const qid = revealBtn.dataset.reveal;
      const q = getQuestionMap().get(qid);
      s.revealed[qid] = true;
      if (q && !checkCorrect(q, s.answers[qid])) addWrongId(qid);
      saveStore();
      renderExamContent();
      return;
    }

    const removeBtn = e.target.closest("[data-remove-wrong]");
    if (removeBtn) {
      removeWrongId(removeBtn.dataset.removeWrong);
      showToast("已将该题移出错题本");
      renderExamContent();
    }
  });

  // ---------------------- 大学生心理健康打印试卷 / 打印答案 ----------------------
  function printPsychologyExam(mode) {
    if (!activeKey || !window.EXAM_PRINT) {
      showToast("打印模块未加载，请刷新页面重试");
      return;
    }
    const s = getSession(activeKey);
    const qMap = getQuestionMap();
    const list = (s.questionIds || []).map((id) => qMap.get(id)).filter(Boolean);
    if (!list.length) {
      showToast("当前试卷暂无题目可打印");
      return;
    }
    const isAns = mode === "answer";
    const parts = [];

    const typeGroups = [
      { key: "single", label: "一、单项选择题" },
      { key: "multi", label: "二、多项选择题" },
      { key: "judge", label: "三、判断题" },
    ];
    // 先按单选 -> 多选 -> 判断统一排序，保证顶部速查表与下方试卷/解析题号 100% 对齐
    const orderedGroups = typeGroups
      .map((grp) => ({ ...grp, items: list.filter((q) => q.type === grp.key) }))
      .filter((grp) => grp.items.length > 0);
    const orderedList = orderedGroups.flatMap((grp) => grp.items);

    // 答案模式顶部输出所有题目的快速答案速查总表
    if (isAns) {
      const cells = orderedList.map((q, idx) => {
        const val = q.type === "judge" ? (q.answer === "T" ? "√" : "×") : (q.type === "multi" ? q.answer.join("") : q.answer);
        return `<div class="p-ans-cell"><b>${idx + 1}.</b> ${escHtml(val)}</div>`;
      });
      parts.push(`<div class="p-ans-grid-wrap"><div class="p-ans-grid-title">参考答案速查表（共 ${orderedList.length} 题）</div><div class="p-ans-grid">${cells.join("")}</div></div>`);
    }

    let globalNo = 1;
    orderedGroups.forEach((grp) => {
      const items = grp.items;
      // 使用实际卷面分值函数（兼容综合卷 1.5/2/1 分 与 章节原卷每题 5 分）
      const pts = getQuestionPoints(items[0], activeKey);
      parts.push(`<div class="p-sec-title">${grp.label}（共 ${items.length} 题，每题 ${pts} 分，共 ${items.length * pts} 分）</div>`);
      items.forEach((q) => {
        const no = globalNo++;
        const modName = modMap.get(q.moduleId) ? modMap.get(q.moduleId).name : "";
        if (!isAns) {
          if (q.type === "judge") {
            parts.push(`<div class="p-q"><p class="p-stem"><b class="p-no">${no}.</b>${escHtml(q.stem)}　（　　）</p></div>`);
          } else {
            // q.options 是 [{ key, text }] 数组，不能当字典用 Object.keys 遍历
            const optsHtml = (q.options || [])
              .map((o) => `<div class="p-opt"><b>${escHtml(o.key)}.</b> ${escHtml(o.text)}</div>`)
              .join("");
            parts.push(`<div class="p-q"><p class="p-stem"><b class="p-no">${no}.</b>${escHtml(q.stem)}</p><div class="p-opts-2">${optsHtml}</div></div>`);
          }
        } else {
          parts.push(`<div class="p-q"><p class="p-stem"><b class="p-no">${no}.</b>${escHtml(q.stem)}</p><div class="p-ans-box"><div class="p-ans-key">答案：${escHtml(formatAnswer(q))} <span style="font-weight:400;color:#555">（${escHtml(modName)}）</span></div><div>解析：${escHtml(q.explanation || "本题暂无解析。")}</div></div></div>`);
        }
      });
    });

    const paperTitle = $("activePaperTitle").textContent || "大学生心理健康教育模拟卷";
    window.EXAM_PRINT.printDocument({
      docTitle: `${paperTitle}${isAns ? " - 参考答案" : " - 试卷"}`,
      title: paperTitle,
      subtitle: "依据教育部《普通高等学校学生心理健康教育课程教学基本要求》命制",
      metaLine: `共 ${list.length} 题 · 打印模式：${isAns ? "参考答案与解析" : "空白试卷"}`,
      mode,
      bodyHtml: parts.join(""),
    });
  }

  $("btnPrintPaper").addEventListener("click", () => printPsychologyExam("paper"));
  $("btnPrintAnswer").addEventListener("click", () => printPsychologyExam("answer"));

  // ---------------------- 初始化 ----------------------
  renderGuidePanel();
  renderStartView();
})();
