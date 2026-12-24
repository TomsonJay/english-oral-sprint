/**
 * 大学生心理健康教育模拟考场 —— 双题库独立主交互逻辑（纯原生 JS · 零外部依赖）
 * 核心设计：
 *   1. 双题库注册表 BANKS 彻底隔离两套题库的数据、会话、成绩、错题本、筛选与自定义题：
 *      - quiz   : 章节测验库（200 题，data.js，localStorage 键 psychology_exam_v2，完全兼容旧存档）
 *      - course : 课程全题库（1601 题，data_full.js，localStorage 键 psychology_course_v1）
 *   2. 无障碍 tablist 双题库切换器（支持 focusgroup 与左右/Home/End 键盘降级）
 *   3. 大题库高性能支撑：刷题/分章/错题本超过 50 题自动分页 + 关键词搜索 + qMap 缓存
 *   4. 模拟考试（60/30 分钟倒计时 + 交卷评分 + 10 章诊断）与刷题解析双模式
 *   5. 本地自定义 JSON 导入（全程 escHtml 防 XSS）、成绩单 .txt 导出、打印试卷/答案与主题切换
 */
(function () {
  "use strict";

  // ---------------------- 双题库注册与基础常量 ----------------------
  const ACTIVE_BANK_KEY = "psychology_active_bank";
  const THEME_KEY = "portal_theme";
  const DURATION_MIN = 60;
  const CHAPTER_DURATION_MIN = 30;
  const PAGE_SIZE = 50;             // 大题库每页渲染题数上限，避免千题一次性挂载卡顿
  const PRINT_MAX_QUESTIONS = 200;  // 单次打印上限，防止未筛选全库 1601 题卡死打印预览
  const SCORE_MAP = { single: 1.5, multi: 2, judge: 1 };
  const TYPE_LABELS = { single: "单选题", multi: "多选题", judge: "判断题" };
  const OPTION_KEYS = ["A", "B", "C", "D", "E", "F"];

  // 双题库配置：两套数据对象与 localStorage 存储键完全分离，互不混题
  const BANKS = {
    quiz: {
      id: "quiz",
      tabId: "tabBankQuiz",
      label: "章节测验库",
      shortLabel: "题库一 · 章节测验",
      storageKey: "psychology_exam_v2",
      data: window.PSYCHOLOGY_EXAM_DATA,
      chapterTimed: true,           // 测验库每章 20 题为 30 分钟/100 分原卷
      chapterSectionTitle: "章节原卷",
      chapterSectionHint: "每章 20 题 · 30 分钟",
      printSubtitle: "课程第 1–10 章章节测验原卷库（200 题）",
    },
    course: {
      id: "course",
      tabId: "tabBankCourse",
      label: "课程全题库",
      shortLabel: "题库二 · 课程全库",
      storageKey: "psychology_course_v1",
      data: window.PSYCHOLOGY_COURSE_BANK_DATA,
      chapterTimed: false,          // 课程全库每章 141–178 题，采用不限时分章刷题
      chapterSectionTitle: "分章题库",
      chapterSectionHint: "每章 141–178 题 · 不限时刷题",
      printSubtitle: "超星学习通《大学生心理健康》课程全题库（1601 题）",
    },
  };

  // 校验题库是否可用；两套都缺失时给出明确提示
  function isBankValid(bank) {
    return Boolean(bank && bank.data && Array.isArray(bank.data.questions) && Array.isArray(bank.data.modules));
  }

  /** 按 URL ?bank= 参数 -> 上次选定库 -> 默认 quiz 的顺序确定初始题库 */
  function resolveInitialBankId() {
    let preferred = "quiz";
    try {
      const urlBank = new URLSearchParams(window.location.search).get("bank");
      const savedBank = localStorage.getItem(ACTIVE_BANK_KEY);
      if (urlBank && BANKS[urlBank]) preferred = urlBank;
      else if (savedBank && BANKS[savedBank]) preferred = savedBank;
    } catch (e) {}

    if (isBankValid(BANKS[preferred])) return preferred;
    const fallback = Object.keys(BANKS).find((id) => isBankValid(BANKS[id]));
    return fallback || null;
  }

  const initialBankId = resolveInitialBankId();
  if (!initialBankId) {
    document.body.innerHTML = "<p style='padding:24px'>题库数据 data.js / data_full.js 未能加载，请检查文件路径。</p>";
    return;
  }

  // ---------------------- 基础工具与状态变量 ----------------------
  const $ = (id) => document.getElementById(id);

  let activeBankId = initialBankId;
  let DATA = BANKS[activeBankId].data;
  let modMap = new Map(DATA.modules.map((m) => [m.id, m]));
  let store = loadStore(BANKS[activeBankId].storageKey);

  let activeKey = null;         // "random" | "paperA" | "paperB" | "bank" | "wrong" | "ch1".."ch10"
  let currentPage = 1;          // 大题库当前页码（1 起算）
  let searchQuery = "";         // 刷题/分章/错题本搜索关键词
  let searchDebounce = null;    // 搜索输入防抖定时器
  let timerHandle = null;       // 倒计时句柄
  let toastTimer = null;        // Toast 提示句柄
  // 缓存最近一次渲染的答题卡上下文，避免单击选项时反复全量筛选 1601 题
  let lastSheetCtx = { items: [], slice: [], paginated: false };

  /** 获取当前激活的题库配置对象 */
  function getActiveBank() {
    return BANKS[activeBankId];
  }

  /** 默认本地存储结构（两个题库各自独立保存一份） */
  function defaultStore() {
    return {
      lastMode: "exam",
      sessions: {},          // 每个入口独立的作答会话
      wrongIds: [],          // 本题库专属错题本题目 ID 数组
      customQuestions: [],   // 本题库专属自定义导入题
      drillFilter: { moduleId: "all", type: "all" },
    };
  }

  /** 按指定存储键安全读取 localStorage */
  function loadStore(storageKey) {
    try {
      const raw = localStorage.getItem(storageKey);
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

  /** 将当前题库状态保存到其独立存储键 */
  function saveStore() {
    try {
      localStorage.setItem(getActiveBank().storageKey, JSON.stringify(store));
    } catch (e) {}
  }

  /** HTML 安全转义（渲染题干、选项、解析及自定义导入内容前必须调用，防 XSS） */
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /** 底部轻提示 Toast */
  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  /** 返回当前题库合并后的全量题目列表（内置题 + 本库自定义导入题） */
  function getAllQuestions() {
    return DATA.questions.concat(store.customQuestions);
  }

  /** 构造当前题库的题目 ID -> 题目对象映射表（单次渲染内应缓存复用） */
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
    // 目标主题与系统一致时移除覆盖键，恢复自动跟随系统偏好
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

  // ---------------------- 双题库无障碍 Tab 切换 ----------------------
  const hasNativeFocusGroup = typeof HTMLElement !== "undefined" && Object.hasOwn(HTMLElement.prototype, "focusGroup");
  const bankTabButtons = Array.from(document.querySelectorAll("#bankTabList [role='tab']"));

  /** 同步 Tab 的选中态、focusgroupstart 标记及面板的 aria-labelledby */
  function syncBankTabsUI() {
    const activeBank = getActiveBank();
    bankTabButtons.forEach((btn) => {
      const bid = btn.dataset.bank;
      const available = isBankValid(BANKS[bid]);
      const selected = bid === activeBankId;
      btn.disabled = !available;
      btn.setAttribute("aria-selected", String(selected));
      btn.toggleAttribute("focusgroupstart", selected);
      // 浏览器未原生支持 focusgroup 时，由 roving tabindex 保证仅选中 Tab 留在 Tab 键序中
      if (!hasNativeFocusGroup) btn.tabIndex = selected ? 0 : -1;
    });
    const panel = $("bankPanel");
    if (panel) panel.setAttribute("aria-labelledby", activeBank.tabId);
  }

  /** 切换当前激活题库并完整重载其独立进度、章节目录与速记卡 */
  function switchBank(bankId, forceRefresh) {
    if (!BANKS[bankId] || !isBankValid(BANKS[bankId])) {
      showToast("该题库数据未加载，无法切换");
      return;
    }
    if (!forceRefresh && bankId === activeBankId) return;

    // 切换前先保存旧题库状态并停止倒计时
    if (!forceRefresh) saveStore();
    stopTimer();

    activeBankId = bankId;
    DATA = BANKS[activeBankId].data;
    modMap = new Map(DATA.modules.map((m) => [m.id, m]));
    store = loadStore(BANKS[activeBankId].storageKey);

    try { localStorage.setItem(ACTIVE_BANK_KEY, activeBankId); } catch (e) {}

    // 重置分页与搜索状态
    currentPage = 1;
    searchQuery = "";
    if ($("inpSearch")) $("inpSearch").value = "";

    syncBankTabsUI();
    renderGuidePanel();
    renderStartView();
  }

  // 点击 Tab 切换题库
  $("bankTabList").addEventListener("click", (e) => {
    const tab = e.target.closest("[role='tab']");
    if (!tab || tab.disabled) return;
    switchBank(tab.dataset.bank, false);
  });

  // 键盘左右 / Home / End 切换（selection follows focus，兼顾无 focusgroup 的 Firefox/Safari）
  $("bankTabList").addEventListener("keydown", (e) => {
    const enabledTabs = bankTabButtons.filter((b) => !b.disabled);
    const curIdx = enabledTabs.indexOf(document.activeElement);
    if (curIdx === -1) return;
    let nextIdx = null;
    if (e.key === "ArrowRight") nextIdx = (curIdx + 1) % enabledTabs.length;
    else if (e.key === "ArrowLeft") nextIdx = (curIdx - 1 + enabledTabs.length) % enabledTabs.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = enabledTabs.length - 1;
    if (nextIdx === null) return;
    e.preventDefault();
    const target = enabledTabs[nextIdx];
    target.focus();
    switchBank(target.dataset.bank, false);
  });

  // ---------------------- 抽卷与入口类型工具 ----------------------
  /** Fisher-Yates 洗牌算法，保证等概率随机抽题 */
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /** 判断是否为章节入口 key（ch1..ch10） */
  function isChapterKey(key) {
    return typeof key === "string" && /^ch([1-9]|10)$/.test(key);
  }

  /** 判断是否为限时计分的章节原卷（仅题库一的 ch1..ch10） */
  function isTimedChapter(key) {
    return Boolean(getActiveBank().chapterTimed && isChapterKey(key));
  }

  /** 判断是否为不限时刷题/筛选/分页入口（全库刷题、错题本、以及题库二的分章题库） */
  function isDrillEntry(key) {
    return key === "bank" || key === "wrong" || (!getActiveBank().chapterTimed && isChapterKey(key));
  }

  /** 单题分值：测验库章节原卷每题 5 分（20×5=100），其余按题型 1.5/2/1 分 */
  function getQuestionPoints(q, key) {
    return isTimedChapter(key) ? 5 : (SCORE_MAP[q.type] || 1);
  }

  /** 考试时长（分钟）：测验库章节原卷 30 分钟，综合卷 60 分钟 */
  function getDurationMin(key) {
    return isTimedChapter(key) ? CHAPTER_DURATION_MIN : DURATION_MIN;
  }

  /** 按 10 章分层随机抽取 40 单选 + 10 多选 + 20 判断 = 70 题（严格满分 100 分） */
  function drawBalancedRandomIds() {
    const singles = [];
    const singlePoolRest = [];
    const multis = [];
    const judges = [];
    // 若每章单选均不少于 4 道（如题库二 1601 题），则每章严格抽 4 单 + 1 多 + 2 判
    const everyModHas4Single = DATA.modules.every(
      (m) => DATA.questions.filter((q) => q.moduleId === m.id && q.type === "single").length >= 4
    );

    DATA.modules.forEach((m) => {
      const pool = DATA.questions.filter((q) => q.moduleId === m.id);
      const shuffledSingles = shuffle(pool.filter((q) => q.type === "single"));
      if (everyModHas4Single) {
        singles.push(...shuffledSingles.slice(0, 4).map((q) => q.id));
      } else {
        // 兼容题库一（200 题）：每章先保底抽 3 道单选（共 30 题），剩余单选入池再补 10 道
        singles.push(...shuffledSingles.slice(0, 3).map((q) => q.id));
        singlePoolRest.push(...shuffledSingles.slice(3).map((q) => q.id));
      }
      multis.push(...shuffle(pool.filter((q) => q.type === "multi")).slice(0, 1).map((q) => q.id));
      judges.push(...shuffle(pool.filter((q) => q.type === "judge")).slice(0, 2).map((q) => q.id));
    });

    if (!everyModHas4Single) {
      singles.push(...shuffle(singlePoolRest).slice(0, 10));
    }
    return [...shuffle(singles), ...shuffle(multis), ...shuffle(judges)];
  }

  /** 根据入口 key 获取试卷标题与元信息（兼容双题库差异） */
  function getEntryMeta(key) {
    if (isChapterKey(key)) {
      const mod = modMap.get(key);
      const shortTitle = mod ? mod.name.replace(/^第\d+章\s*/, "") : key;
      const chNo = mod && mod.chapter ? mod.chapter : key;
      const title = `${chNo} ${shortTitle}`;
      if (isTimedChapter(key)) {
        const meta = "20 题 · 100 分 · 30 分钟";
        return { title, cardTitle: title, meta, sub: meta, badge: `${chNo} 原卷`, timed: true };
      }
      const chLen = (DATA.chapterPapers && DATA.chapterPapers[key] ? DATA.chapterPapers[key].length : 0);
      const meta = `${chLen} 题 · 不限时刷题`;
      return { title, cardTitle: title, meta, sub: meta, badge: `${chNo} 题库`, timed: false };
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

  /** 读取或初始化当前题库下指定入口的独立会话 */
  function getSession(key, cachedQMap) {
    if (!store.sessions[key]) {
      let ids = [];
      if (key === "random") ids = drawBalancedRandomIds();
      else if (key === "paperA") ids = DATA.fixedPapers.paperA.slice();
      else if (key === "paperB") ids = DATA.fixedPapers.paperB.slice();
      else if (isChapterKey(key)) ids = (DATA.chapterPapers && DATA.chapterPapers[key] ? DATA.chapterPapers[key].slice() : []);
      else if (key === "bank") ids = getAllQuestions().map((q) => q.id);
      else if (key === "wrong") ids = store.wrongIds.slice();

      const meta = getEntryMeta(key);
      store.sessions[key] = {
        mode: meta.timed ? (store.lastMode || "exam") : "practice",
        phase: "idle", // idle | running | finished
        questionIds: ids,
        answers: {},   // single/judge 存字符串；multi 存排序后的字母数组
        revealed: {},  // 刷题模式已核对题目 ID
        flags: {},     // 标疑题目 ID
        remainingSec: getDurationMin(key) * 60,
        lastScore: null,
        bestScore: null,
        finishedAt: null,
      };
    }

    const s = store.sessions[key];
    // 全库刷题与错题本始终按最新题库/错题集同步题目列表
    if (key === "bank") {
      s.questionIds = getAllQuestions().map((q) => q.id);
    } else if (key === "wrong") {
      const qMap = cachedQMap || getQuestionMap();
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
      return val.slice().sort().join("") === q.answer.slice().sort().join("");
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

  /** 向当前题库专属错题本添加错题 */
  function addWrongId(qid) {
    if (!store.wrongIds.includes(qid)) {
      store.wrongIds.push(qid);
      saveStore();
    }
  }

  /** 从当前题库专属错题本移除已掌握题目 */
  function removeWrongId(qid) {
    const idx = store.wrongIds.indexOf(qid);
    if (idx !== -1) {
      store.wrongIds.splice(idx, 1);
      saveStore();
    }
  }

  /** 统计本次成绩、各题型得分与 10 章正确率 */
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

    const pctScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 1000) / 10 : 0;
    return { totalScore, maxScore, pctScore, byType, byMod };
  }

  // ---------------------- 视图 1：渲染选卷首页 ----------------------
  function renderStartView() {
    stopTimer();
    activeKey = null;
    const bank = getActiveBank();
    const qMap = getQuestionMap();
    const totalAll = getAllQuestions().length;

    $("viewStart").classList.remove("hidden");
    $("viewExam").classList.add("hidden");
    $("examModeBadge").classList.add("hidden");
    $("timerBox").classList.add("hidden");
    $("btnToggleSheet").classList.add("hidden");
    $("btnSubmitTop").classList.add("hidden");

    // 同步当前题库标题、副标题与章节区提示
    $("headerSub").textContent = `${bank.label} · ${DATA.questions.length} 题（双库独立）`;
    $("heroSub").textContent = `当前：${bank.label}（${DATA.questions.length} 题）· 两套题库与进度完全分开`;
    $("chapterSectionTitle").textContent = bank.chapterSectionTitle;
    $("chapterSectionHint").textContent = bank.chapterSectionHint;

    // 同步模式单选框
    document.querySelectorAll('input[name="runMode"]').forEach((r) => {
      r.checked = r.value === (store.lastMode || "exam");
    });

    // 渲染综合练习 4 张精简卡片
    const cards = ["random", "paperA", "paperB", "bank"];
    $("paperGrid").innerHTML = cards.map((key) => {
      const meta = getEntryMeta(key);
      const s = getSession(key, qMap);
      let statusText = "待开始";
      let doneCls = "";
      if (s.phase === "running" && key !== "bank") {
        const answeredCount = s.questionIds.filter((id) => {
          const q = qMap.get(id);
          return q && isAnswered(q, s.answers[id]);
        }).length;
        statusText = `${answeredCount}/${s.questionIds.length}`;
      } else if (s.bestScore != null && key !== "bank") {
        statusText = `${s.bestScore} 分`;
        doneCls = " done";
      } else if (key === "bank") {
        const revCount = Object.keys(s.revealed || {}).length;
        statusText = revCount > 0 ? `已核对 ${revCount}/${totalAll}` : "待开始";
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

    // 渲染 10 张章节卡片（题库一为 20 题原卷，题库二显示单/多/判分布与核对进度）
    $("chapterGrid").innerHTML = DATA.modules.map((m) => {
      const s = getSession(m.id, qMap);
      const ids = s.questionIds;
      const shortTitle = m.name.replace(/^第\d+章\s*/, "");
      let stText = "待开始";
      let stCls = "";
      let metaLine = "";

      if (bank.chapterTimed) {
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
      } else {
        // 统计本章单选 / 多选 / 判断数量用于展示精简副行
        let sCnt = 0;
        let mCnt = 0;
        let jCnt = 0;
        let revCount = 0;
        let ansCount = 0;
        ids.forEach((id) => {
          const q = qMap.get(id);
          if (!q) return;
          if (q.type === "single") sCnt += 1;
          else if (q.type === "multi") mCnt += 1;
          else if (q.type === "judge") jCnt += 1;
          if (s.revealed && s.revealed[id]) revCount += 1;
          if (isAnswered(q, s.answers[id])) ansCount += 1;
        });
        metaLine = `<span class="chapter-meta">${ids.length} 题 · ${sCnt}单 ${mCnt}多 ${jCnt}判</span>`;
        if (revCount > 0) {
          stText = `已核对 ${revCount}/${ids.length}`;
          stCls = " done";
        } else if (ansCount > 0) {
          stText = `已答 ${ansCount}/${ids.length}`;
        }
      }

      return `
        <button type="button" class="chapter-card" data-open-entry="${escHtml(m.id)}">
          <div class="chapter-card-top">
            <span class="chapter-tag">${escHtml(m.chapter || m.id)}</span>
            <span class="chapter-status${stCls}">${escHtml(stText)}</span>
          </div>
          <span class="chapter-title">${escHtml(shortTitle)}</span>
          ${metaLine}
        </button>`;
    }).join("");

    // 更新当前题库专属错题数与自定义题数角标
    const validWrong = store.wrongIds.filter((id) => qMap.has(id));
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

  // ---------------------- 渲染考点速记与筛选选项 ----------------------
  function renderGuidePanel() {
    const html = `<div class="guide-grid">${DATA.modules.map((m) => `
      <div class="guide-card">
        <h4>${escHtml(m.name)}</h4>
        <ul>${m.keyPoints.map((kp) => `<li>${escHtml(kp)}</li>`).join("")}</ul>
      </div>`).join("")}</div>`;
    $("checklistPanel").innerHTML = html;
  }

  /** 填充模块筛选下拉选项（含当前库自定义导入题分类） */
  function populateModuleSelect() {
    const sel = $("selModule");
    sel.innerHTML = `<option value="all">全部模块</option>` +
      DATA.modules.map((m) => `<option value="${escHtml(m.id)}">${escHtml(m.name)}</option>`).join("") +
      `<option value="custom">自定义导入题</option>`;
    const curVal = store.drillFilter.moduleId || "all";
    sel.value = Array.from(sel.options).some((opt) => opt.value === curVal) ? curVal : "all";
    $("selType").value = store.drillFilter.type || "all";
  }

  // ---------------------- 视图 2：进入并渲染考场 ----------------------
  function openEntry(key, forceNewRandom) {
    const qMap = getQuestionMap();
    if (key === "wrong") {
      const validWrong = store.wrongIds.filter((id) => qMap.has(id));
      if (!validWrong.length) {
        showToast(`${getActiveBank().label}错题本目前为空，先去做几道题吧！`);
        return;
      }
    }

    activeKey = key;
    currentPage = 1;
    searchQuery = "";
    $("inpSearch").value = "";

    const bank = getActiveBank();
    const s = getSession(key, qMap);
    const meta = getEntryMeta(key);
    const isDrill = isDrillEntry(key);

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
    }

    saveStore();
    $("viewStart").classList.add("hidden");
    $("viewExam").classList.remove("hidden");
    $("btnToggleSheet").classList.remove("hidden");
    $("activePaperTitle").textContent = meta.title;
    $("activePaperSub").textContent = meta.sub;
    // 更新做题页顶部的题库徽章颜色与文案
    const bankBadge = $("activeBankBadge");
    bankBadge.textContent = bank.shortLabel;
    bankBadge.classList.toggle("course", activeBankId === "course");

    $("chkWrongOnly").checked = false;
    $("chkFlagOnly").checked = false;
    $("checklistPanel").classList.add("hidden");

    // 刷题/错题本/课程全库分章刷题均展示筛选与搜索工具条；单章内部隐藏“按模块筛选”
    $("drillFilters").classList.toggle("hidden", !isDrill);
    $("wrapModuleFilter").classList.toggle("hidden", isChapterKey(key));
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

  /** 根据筛选条件、关键词搜索与标记过滤当前题单 */
  function getFilteredQuestions(s, cachedQMap) {
    const qMap = cachedQMap || getQuestionMap();
    const wrongOnly = $("chkWrongOnly").checked;
    const flagOnly = $("chkFlagOnly").checked;
    const isDrill = isDrillEntry(activeKey);
    const inSingleChapter = isChapterKey(activeKey);
    const kw = searchQuery.trim().toLowerCase();

    return s.questionIds
      .map((id, idx) => ({ q: qMap.get(id), origIdx: idx }))
      .filter(({ q }) => {
        if (!q) return false;
        if (isDrill) {
          // 关键防护：在单章题库内不应用 moduleId 筛选，防止误把本章所有题过滤空
          if (!inSingleChapter && store.drillFilter.moduleId !== "all" && q.moduleId !== store.drillFilter.moduleId) {
            return false;
          }
          if (store.drillFilter.type !== "all" && q.type !== store.drillFilter.type) {
            return false;
          }
          if (kw) {
            const hitStem = (q.stem || "").toLowerCase().includes(kw);
            const hitOpt = (q.options || []).some((o) => (o.text || "").toLowerCase().includes(kw));
            const hitExp = (q.explanation || "").toLowerCase().includes(kw);
            if (!hitStem && !hitOpt && !hitExp) return false;
          }
        }
        const revealed = s.phase === "finished" || Boolean(s.revealed[q.id]);
        if (wrongOnly && (!revealed || checkCorrect(q, s.answers[q.id]))) return false;
        if (flagOnly && !s.flags[q.id]) return false;
        return true;
      });
  }

  /** 渲染上下双分页条（仅当刷题/分章/错题本筛选结果超过 PAGE_SIZE 时显示） */
  function renderPagerBars(totalItems, totalPages) {
    const show = isDrillEntry(activeKey) && totalItems > PAGE_SIZE;
    const topEl = $("pagerTop");
    const botEl = $("pagerBottom");
    if (!show) {
      topEl.classList.add("hidden");
      botEl.classList.add("hidden");
      topEl.innerHTML = "";
      botEl.innerHTML = "";
      return;
    }

    const optHtml = Array.from({ length: totalPages }, (_, i) => {
      const p = i + 1;
      const from = i * PAGE_SIZE + 1;
      const to = Math.min(totalItems, p * PAGE_SIZE);
      return `<option value="${p}"${p === currentPage ? " selected" : ""}>第 ${p} 页 (${from}–${to})</option>`;
    }).join("");

    const barHtml = `
      <span class="pager-info">第 ${currentPage} / ${totalPages} 页 · 共 ${totalItems} 题</span>
      <div class="pager-controls">
        <button type="button" class="btn btn-sm btn-ghost" data-page-go="prev" ${currentPage <= 1 ? "disabled" : ""}>上一页</button>
        <select class="pager-select" data-page-jump="1" aria-label="跳转页码">${optHtml}</select>
        <button type="button" class="btn btn-sm btn-ghost" data-page-go="next" ${currentPage >= totalPages ? "disabled" : ""}>下一页</button>
      </div>`;

    topEl.classList.remove("hidden");
    botEl.classList.remove("hidden");
    topEl.innerHTML = barHtml;
    botEl.innerHTML = barHtml;
  }

  /** 渲染交卷成绩与 10 章正确率诊断条 */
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
        <div class="module-diag-title">10 章正确率诊断（薄弱章节建议打开对应章节或考点速记复盘）</div>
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

  /** 渲染题目区（自动分页） + 右侧粘性答题卡 */
  function renderExamContent() {
    const qMap = getQuestionMap();
    const s = getSession(activeKey, qMap);
    const isDrill = isDrillEntry(activeKey);
    renderResultBanner(s);

    const list = getFilteredQuestions(s, qMap);
    // 刷题/分章/错题本超过 PAGE_SIZE 时自动启用分页切片，防止 DOM 过大卡顿
    const paginated = isDrill && list.length > PAGE_SIZE;
    const totalPages = paginated ? Math.max(1, Math.ceil(list.length / PAGE_SIZE)) : 1;
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const startIdx = paginated ? (currentPage - 1) * PAGE_SIZE : 0;
    const pageSlice = paginated ? list.slice(startIdx, startIdx + PAGE_SIZE) : list;
    renderPagerBars(list.length, totalPages);

    // 预统计整卷各题型题数，避免在循环中重复扫表
    const paperTypeCounts = { single: 0, multi: 0, judge: 0 };
    s.questionIds.forEach((id) => {
      const item = qMap.get(id);
      if (item && paperTypeCounts[item.type] != null) paperTypeCounts[item.type] += 1;
    });

    const container = $("questionsContainer");
    if (!pageSlice.length) {
      container.innerHTML = `<div class="empty-state">当前筛选或搜索条件下没有可显示的题目，试着调整条件或清空搜索词。</div>`;
    } else {
      let lastType = null;
      const chunks = [];
      pageSlice.forEach(({ q, origIdx }) => {
        if (q.type !== lastType && !isDrill) {
          lastType = q.type;
          const cnt = paperTypeCounts[q.type] || 0;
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

        // 单章视图内每题均属同一章，隐藏重复的章节标签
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

    lastSheetCtx = { items: list, slice: pageSlice, paginated };
    renderAnswerSheet(s, qMap);
  }

  /** 渲染右侧粘性答题卡（分页模式下仅渲染当前页题号，总进度仍统计整个入口） */
  function renderAnswerSheet(s, cachedQMap) {
    const qMap = cachedQMap || getQuestionMap();
    const total = s.questionIds.length;
    const answered = s.questionIds.filter((id) => {
      const q = qMap.get(id);
      return q && isAnswered(q, s.answers[id]);
    }).length;
    const pct = total ? Math.round((answered / total) * 100) : 0;
    $("sheetProgressText").textContent = `${answered} / ${total}`;
    $("sheetProgressBar").value = pct;
    $("sheetProgressBar").textContent = `${pct}%`;

    const buildDot = (id, idx, q) => {
      const ans = isAnswered(q, s.answers[id]);
      const rev = s.phase === "finished" || Boolean(s.revealed[id]);
      let cls = "sheet-num";
      if (rev) cls += checkCorrect(q, s.answers[id]) ? " right" : " wrong";
      else if (ans) cls += " answered";
      if (s.flags[id]) cls += " flagged";
      return `<button type="button" class="${cls}" data-jump="${escHtml(id)}">${idx + 1}</button>`;
    };

    if (lastSheetCtx.paginated) {
      const dots = lastSheetCtx.slice
        .map(({ q, origIdx }) => buildDot(q.id, origIdx, q))
        .join("");
      $("sheetGridWrap").innerHTML =
        `<div><div class="sheet-group-title">当前第 ${currentPage} 页（${lastSheetCtx.slice.length} 题）</div><div class="sheet-dots">${dots}</div></div>`;
      return;
    }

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
      const dots = items.map(({ id, idx, q }) => buildDot(id, idx, q)).join("");
      return `<div><div class="sheet-group-title">${g.label}（${items.length}）</div><div class="sheet-dots">${dots}</div></div>`;
    }).join("");
  }

  // ---------------------- 交卷、重做与导出 ----------------------
  function finishExam(key) {
    const qMap = getQuestionMap();
    const s = getSession(key, qMap);
    s.phase = "finished";
    s.finishedAt = new Date().toISOString();
    const st = computeScoreStats(s, key);
    s.lastScore = st.pctScore;
    if (s.bestScore == null || st.pctScore > s.bestScore) s.bestScore = st.pctScore;

    // 交卷后自动将答错题收录进当前题库专属错题本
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
    const bank = getActiveBank();
    const qMap = getQuestionMap();
    const s = getSession(activeKey, qMap);
    const meta = getEntryMeta(activeKey);
    const st = computeScoreStats(s, activeKey);
    const lines = [
      `《大学生心理健康教育》模拟考场成绩单`,
      `题库：${bank.label}`,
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
    a.download = `心理健康_${activeBankId}_${activeKey}.txt`;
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

  /** 严格校验并标准化用户粘贴的自定义题数组（按题库前缀区分 ID） */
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
    const prefix = activeBankId === "course" ? "CC" : "C";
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
      const id = `${prefix}${String(seq).padStart(3, "0")}_${Date.now().toString(36).slice(-3)}`;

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
        const localKeys = OPTION_KEYS.slice(0, item.options.length);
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
    $("importCountInfo").textContent = `当前「${getActiveBank().label}」已导入 ${store.customQuestions.length} 道自定义题。`;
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
    if (rerollBtn) openEntry("random", true);
  });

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
      showToast(`已追加导入 ${added.length} 道题到「${getActiveBank().label}」`);
    } catch (err) {
      errEl.textContent = err.message || "导入失败";
      errEl.classList.remove("hidden");
    }
  });

  $("btnClearCustom").addEventListener("click", () => {
    if (!store.customQuestions.length) {
      showToast("当前题库没有可清空的自定义题目");
      return;
    }
    const customIds = new Set(store.customQuestions.map((q) => q.id));
    store.customQuestions = [];
    store.wrongIds = store.wrongIds.filter((id) => !customIds.has(id));
    saveStore();
    refreshImportDialogInfo();
    renderStartView();
    showToast("已清空当前题库的全部自定义题目");
  });

  // 筛选、防抖搜索与分页事件
  $("selModule").addEventListener("change", (e) => {
    store.drillFilter.moduleId = e.target.value;
    currentPage = 1;
    saveStore();
    renderExamContent();
  });
  $("selType").addEventListener("change", (e) => {
    store.drillFilter.type = e.target.value;
    currentPage = 1;
    saveStore();
    renderExamContent();
  });
  $("inpSearch").addEventListener("input", (e) => {
    clearTimeout(searchDebounce);
    const val = e.target.value;
    // 150ms 防抖避免连续键入时频繁重绘
    searchDebounce = setTimeout(() => {
      searchQuery = val;
      currentPage = 1;
      renderExamContent();
    }, 150);
  });
  $("chkWrongOnly").addEventListener("change", () => {
    currentPage = 1;
    renderExamContent();
  });
  $("chkFlagOnly").addEventListener("change", () => {
    currentPage = 1;
    renderExamContent();
  });

  // 上下分页栏统一事件委托
  function handlePagerClick(e) {
    const btn = e.target.closest("[data-page-go]");
    if (!btn || btn.disabled) return;
    currentPage += btn.dataset.pageGo === "next" ? 1 : -1;
    renderExamContent();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function handlePagerChange(e) {
    const sel = e.target.closest("select[data-page-jump]");
    if (!sel) return;
    currentPage = parseInt(sel.value, 10) || 1;
    renderExamContent();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  ["pagerTop", "pagerBottom"].forEach((id) => {
    $(id).addEventListener("click", handlePagerClick);
    $(id).addEventListener("change", handlePagerChange);
  });

  $("btnToggleChecklist").addEventListener("click", () => {
    $("checklistPanel").classList.toggle("hidden");
  });
  $("btnReroll").addEventListener("click", () => openEntry("random", true));
  $("btnExportTxt").addEventListener("click", exportReportTxt);

  // 交卷确认弹窗
  function askSubmit() {
    const qMap = getQuestionMap();
    const s = getSession(activeKey, qMap);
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
      currentPage = 1;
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

  // 试题区作答与核对代理事件
  $("questionsContainer").addEventListener("change", (e) => {
    const inp = e.target;
    if (!inp.dataset || !inp.dataset.qid || !activeKey) return;
    const s = getSession(activeKey);
    if (s.phase === "finished") return;
    const qid = inp.dataset.qid;
    const qtype = inp.dataset.qtype;
    // 刷题模式核对后锁定本题，避免答题卡与已显示判分高亮不同步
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
      showToast("已将该题移出当前题库错题本");
      renderExamContent();
    }
  });

  // ---------------------- 打印试卷 / 打印答案 ----------------------
  function printPsychologyExam(mode) {
    if (!activeKey || !window.EXAM_PRINT) {
      showToast("打印模块未加载，请刷新页面重试");
      return;
    }
    const bank = getActiveBank();
    const qMap = getQuestionMap();
    const s = getSession(activeKey, qMap);
    const isDrill = isDrillEntry(activeKey);

    let list = isDrill
      ? getFilteredQuestions(s, qMap).map((x) => x.q)
      : (s.questionIds || []).map((id) => qMap.get(id)).filter(Boolean);

    if (!list.length) {
      showToast("当前范围暂无题目可打印");
      return;
    }
    // 超过 200 题时自动截取当前页，防止浏览器打印预览卡顿或崩溃
    if (isDrill && list.length > PRINT_MAX_QUESTIONS) {
      const start = (currentPage - 1) * PAGE_SIZE;
      list = list.slice(start, start + PAGE_SIZE);
      showToast(`题量超过 ${PRINT_MAX_QUESTIONS} 题，已自动改为打印当前页 ${list.length} 题`);
    }

    const isAns = mode === "answer";
    const parts = [];
    const typeGroups = [
      { key: "single", label: "一、单项选择题" },
      { key: "multi", label: "二、多项选择题" },
      { key: "judge", label: "三、判断题" },
    ];
    // 先按单选 -> 多选 -> 判断统一排序，保证顶部答案速查表与下方题号 100% 对齐
    const orderedGroups = typeGroups
      .map((grp) => ({ ...grp, items: list.filter((q) => q.type === grp.key) }))
      .filter((grp) => grp.items.length > 0);
    const orderedList = orderedGroups.flatMap((grp) => grp.items);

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
      const pts = getQuestionPoints(items[0], activeKey);
      parts.push(`<div class="p-sec-title">${grp.label}（共 ${items.length} 题，每题 ${pts} 分，共 ${items.length * pts} 分）</div>`);
      items.forEach((q) => {
        const no = globalNo++;
        const modName = modMap.get(q.moduleId) ? modMap.get(q.moduleId).name : "";
        if (!isAns) {
          if (q.type === "judge") {
            parts.push(`<div class="p-q"><p class="p-stem"><b class="p-no">${no}.</b>${escHtml(q.stem)}　（　　）</p></div>`);
          } else {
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
      docTitle: `${bank.label} · ${paperTitle}${isAns ? " - 参考答案" : " - 试卷"}`,
      title: `${bank.label} · ${paperTitle}`,
      subtitle: bank.printSubtitle,
      metaLine: `共 ${list.length} 题 · 打印模式：${isAns ? "参考答案与解析" : "空白试卷"}`,
      mode,
      bodyHtml: parts.join(""),
    });
  }

  $("btnPrintPaper").addEventListener("click", () => printPsychologyExam("paper"));
  $("btnPrintAnswer").addEventListener("click", () => printPsychologyExam("answer"));

  // ---------------------- 初始化 ----------------------
  switchBank(activeBankId, true);
})();
