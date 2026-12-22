/* ============================================================================
 * C 语言模拟考试 & 自由练习 —— 纯静态浏览器端主逻辑 (app.js)
 * 特点：
 *   - 零 Python 后端、零外链 CDN，全部题库与测试点通过相对路径按需懒加载
 *   - 考试模式（10 抽 8 满分 / 120 分钟 / A-D 评级）与自由练习模式一键切换
 *   - 原生 <dialog> 自定义题库筛选、难度徽章、多样例复制、代码草稿持久化
 *   - UTF-8-SIG + CRLF 对齐格式 .txt 成绩单浏览器端直接生成与下载
 *   - 统一通过 window.CloudJudge 对接 WASM C 编译器与判题引擎
 * ============================================================================ */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  // 本地持久化键名
  const STORAGE_KEYS = {
    excludedIds: "cexam_cloud_excluded_ids",
    session: "cexam_cloud_session",
    roundNo: "cexam_cloud_round_no",
    mode: "cexam_cloud_mode",
    draftPrefix: "cexam_draft_",
  };

  // 默认考试规则（与 exam-system/app/config.json 保持一致）
  const EXAM_DEFAULTS = {
    exam_title: "C 语言模拟考试",
    practice_title: "C 语言自由练习",
    duration_minutes: 120,
    problem_count: 10,
    full_score_solved: 8,
    grade_rules: [
      { min_solved: 8, grade: "A", label: "优秀·满分" },
      { min_solved: 6, grade: "B", label: "良好" },
      { min_solved: 5, grade: "C", label: "合格" },
      { min_solved: 0, grade: "D", label: "不合格" },
    ],
  };

  const DEFAULT_CODE = [
    "#include <stdio.h>",
    "",
    "int main(void) {",
    "    ",
    "    return 0;",
    "}",
    "",
  ].join("\n");

  const VERDICT_CLASS = {
    AC: "v-ac", PE: "v-pe", WA: "v-wa", TLE: "v-tle",
    MLE: "v-mle", OLE: "v-ole", RE: "v-re", CE: "v-ce", SYS: "v-sys",
  };

  const VERDICT_TEXT = (window.CloudJudge && window.CloudJudge.VERDICT_TEXT) || {
    AC: "通过", PE: "格式错误", WA: "答案错误", TLE: "时间超限",
    MLE: "内存超限", OLE: "输出超限", RE: "运行错误", CE: "编译错误", SYS: "系统错误",
  };

  const DIFF_CLASS = { "低": "diff-low", "中": "diff-mid", "高": "diff-high" };
  const DIFF_LEVELS = ["低", "中", "高"];

  // 内存缓存：按需懒加载单题详情和测试点，避免重复请求
  const problemCache = new Map();
  const testsCache = new Map();
  const utf8Encoder = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;

  // 全局运行时状态
  const S = {
    bankLoaded: false,
    catalog: [],            // bank_index.json 中的 367 题精简目录
    catalogMap: new Map(),  // id -> 目录条目
    phasesMeta: [],         // 预排序期次列表
    excludedIds: new Set(), // 已排除题号集合（持久化到 cexam_cloud_excluded_ids）
    selectedMode: "exam",   // 开始页当前选中的模式："exam" | "practice"

    phase: "idle",          // idle | running | finished
    sessionMode: "exam",    // 当前会话模式："exam" | "practice"
    student: "",
    startedAt: 0,           // 秒级时间戳
    deadline: 0,            // 0 表示不限时
    finishedAt: 0,
    problemIds: [],         // 当前会话抽中的题号列表（有序）
    submissions: {},        // { [pid]: 最近一次真实评测记录 }
    log: [],                // 全部提交记录
    nextRunId: 1,
    grade: null,
    score: null,
    solved: 0,
    roundNo: 0,
    txtFile: "",
    reportText: "",

    currentPid: null,
    judging: false,
    deadlineMs: 0,
    timerId: null,
    finished: false,
    fullScoreNotified: false,
  };

  // 自定义题库筛选弹窗的临时草稿状态
  const B = {
    draftExcluded: new Set(),
    diffFilter: "全部",
    phaseFilter: "全部",
    statusFilter: "全部",
    search: "",
  };

  /* ---------------- 通用工具 ---------------- */
  function safeGetStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeSetStorage(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (e) {
      // 隐私模式或空间不足时静默降级，不中断答题
    }
  }

  function safeRemoveStorage(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {}
  }

  function toast(msg, ms) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.add("hidden"), ms || 2800);
  }

  function announce(msg) {
    const el = $("sr-status");
    if (!el) return;
    el.textContent = "";
    setTimeout(() => { el.textContent = msg; }, 20);
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function normDiff(d) {
    return (d === "低" || d === "高") ? d : "中";
  }

  function diffBadgeHtml(diff, extraCls) {
    const d = normDiff(diff);
    return '<span class="diff-badge ' + DIFF_CLASS[d] + (extraCls ? " " + extraCls : "") + '">' + d + "</span>";
  }

  function utf8ByteLength(str) {
    if (utf8Encoder) return utf8Encoder.encode(str || "").length;
    return unescape(encodeURIComponent(str || "")).length;
  }

  function fmtScore(score) {
    if (score == null) return "0";
    const n = Number(score);
    if (!Number.isFinite(n)) return String(score);
    return Number.isInteger(n) ? String(n) : String(n);
  }

  function fmtHms(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((x) => String(x).padStart(2, "0")).join(":");
  }

  function fmtMem(kb) {
    if (kb == null) return "-";
    return kb >= 1024 ? (kb / 1024).toFixed(1) + " MB" : kb + " KB";
  }

  function currentConfig(modeOverride) {
    const mode = modeOverride || (S.phase === "idle" ? S.selectedMode : S.sessionMode);
    const practice = mode === "practice";
    const enabledCount = computeBankStats().enabled;
    return {
      exam_title: practice ? EXAM_DEFAULTS.practice_title : EXAM_DEFAULTS.exam_title,
      mode: mode,
      duration_minutes: practice ? 0 : EXAM_DEFAULTS.duration_minutes,
      problem_count: practice ? enabledCount : EXAM_DEFAULTS.problem_count,
      full_score_solved: practice ? 0 : EXAM_DEFAULTS.full_score_solved,
      grade_rules: practice ? [] : EXAM_DEFAULTS.grade_rules,
    };
  }

  /* ---------------- 静态 JSON 懒加载 ---------------- */
  async function fetchJson(url) {
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error("加载失败（HTTP " + resp.status + "）：" + url);
    }
    return await resp.json();
  }

  async function loadBankIndex() {
    const data = await fetchJson("./data/bank_index.json");
    const list = Array.isArray(data.problems) ? data.problems : [];
    S.catalog = list.map((p) => ({
      id: Number(p.id),
      title: String(p.title || ("题目 " + p.id)),
      difficulty: normDiff(p.difficulty),
      phase_label: String(p.phase_label || "未分类"),
      source: String(p.source || ""),
      judge_mode: String(p.judge_mode || "standard"),
      time_limit_ms: Number(p.time_limit_ms || 1000),
      memory_limit_mb: Number(p.memory_limit_mb || 128),
      test_count: Number(p.test_count || 0),
    }));
    S.catalogMap = new Map(S.catalog.map((p) => [p.id, p]));
    S.phasesMeta = (data.stats && Array.isArray(data.stats.phases)) ? data.stats.phases : [];
    S.bankLoaded = true;
    loadExcludedIds();
  }

  async function loadProblemDetail(pid) {
    const key = Number(pid);
    if (problemCache.has(key)) return problemCache.get(key);
    const data = await fetchJson("./data/problems/" + key + ".json");
    problemCache.set(key, data);
    return data;
  }

  async function loadProblemTests(pid) {
    const key = Number(pid);
    if (testsCache.has(key)) return testsCache.get(key);
    const data = await fetchJson("./data/tests/" + key + ".json");
    const list = Array.isArray(data) ? data : [];
    testsCache.set(key, list);
    return list;
  }

  /* ---------------- localStorage 持久化（题库筛选 + 会话） ---------------- */
  function loadExcludedIds() {
    const raw = safeGetStorage(STORAGE_KEYS.excludedIds);
    if (!raw) {
      S.excludedIds = new Set();
      return;
    }
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        S.excludedIds = new Set(arr.map(Number).filter((id) => S.catalogMap.has(id)));
      }
    } catch (e) {
      S.excludedIds = new Set();
    }
  }

  function saveExcludedIds() {
    const arr = Array.from(S.excludedIds).sort((a, b) => a - b);
    safeSetStorage(STORAGE_KEYS.excludedIds, JSON.stringify(arr));
  }

  function loadPreferredMode() {
    const m = safeGetStorage(STORAGE_KEYS.mode);
    return m === "practice" ? "practice" : "exam";
  }

  function savePreferredMode(mode) {
    safeSetStorage(STORAGE_KEYS.mode, mode === "practice" ? "practice" : "exam");
  }

  function nextRoundNumber() {
    const cur = parseInt(safeGetStorage(STORAGE_KEYS.roundNo) || "0", 10);
    const nxt = (Number.isFinite(cur) && cur > 0 ? cur : 0) + 1;
    safeSetStorage(STORAGE_KEYS.roundNo, String(nxt));
    return nxt;
  }

  function persistSession() {
    const payload = {
      phase: S.phase,
      mode: S.sessionMode,
      student: S.student,
      started_at: S.startedAt,
      deadline: S.deadline,
      finished_at: S.finishedAt,
      problem_ids: S.problemIds,
      submissions: S.submissions,
      log: S.log.slice(-120),
      next_run_id: S.nextRunId,
      grade: S.grade,
      score: S.score,
      solved: S.solved,
      round_no: S.roundNo,
      txt_file: S.txtFile,
      config: currentConfig(S.sessionMode),
    };
    safeSetStorage(STORAGE_KEYS.session, JSON.stringify(payload));
  }

  function restoreSession() {
    const raw = safeGetStorage(STORAGE_KEYS.session);
    if (!raw) return false;
    try {
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || data.phase === "idle") return false;
      const validIds = Array.isArray(data.problem_ids)
        ? data.problem_ids.map(Number).filter((id) => S.catalogMap.has(id))
        : [];
      if (!validIds.length) return false;

      S.phase = data.phase === "finished" ? "finished" : "running";
      S.sessionMode = data.mode === "practice" ? "practice" : "exam";
      S.selectedMode = S.sessionMode;
      S.student = String(data.student || "");
      S.startedAt = Number(data.started_at || Math.floor(Date.now() / 1000));
      S.deadline = Number(data.deadline || 0);
      S.finishedAt = Number(data.finished_at || 0);
      S.problemIds = validIds;
      S.submissions = data.submissions && typeof data.submissions === "object" ? data.submissions : {};
      S.log = Array.isArray(data.log) ? data.log : [];
      S.nextRunId = Number(data.next_run_id || (S.log.length + 1));
      S.grade = data.grade || null;
      S.score = data.score != null ? data.score : null;
      S.solved = Number(data.solved || countSolvedFromSubs());
      S.roundNo = Number(data.round_no || 0);
      S.txtFile = String(data.txt_file || "");
      S.finished = S.phase === "finished";
      if ($("student-name")) $("student-name").value = S.student;
      return true;
    } catch (e) {
      return false;
    }
  }

  function computeBankStats(excludedSet) {
    const ex = excludedSet || S.excludedIds;
    const byDiff = {
      "低": { total: 0, enabled: 0 },
      "中": { total: 0, enabled: 0 },
      "高": { total: 0, enabled: 0 },
    };
    let enabled = 0;
    S.catalog.forEach((p) => {
      const d = normDiff(p.difficulty);
      byDiff[d].total += 1;
      if (!ex.has(p.id)) {
        enabled += 1;
        byDiff[d].enabled += 1;
      }
    });
    return { total: S.catalog.length, enabled: enabled, by_difficulty: byDiff };
  }

  function formatBankSummary(stats) {
    if (!stats || !stats.total) return "暂无题库统计";
    const bd = stats.by_difficulty || {};
    const low = (bd["低"] && bd["低"].enabled) || 0;
    const mid = (bd["中"] && bd["中"].enabled) || 0;
    const high = (bd["高"] && bd["高"].enabled) || 0;
    return "当前启用 " + stats.enabled + " / " + stats.total + " 题：低 " + low + " · 中 " + mid + " · 高 " + high;
  }

  /* ---------------- 评分与评级计算 ---------------- */
  function fullScoreTarget() {
    return S.sessionMode === "practice" ? 0 : EXAM_DEFAULTS.full_score_solved;
  }

  function computeScore(solved) {
    const target = EXAM_DEFAULTS.full_score_solved;
    if (target <= 0) return solved > 0 ? 100 : 0;
    const raw = Math.min(100, Math.round((solved * 1000) / target) / 10);
    return Number.isInteger(raw) ? raw : raw;
  }

  function computeGrade(solved) {
    const rules = EXAM_DEFAULTS.grade_rules.slice().sort((a, b) => b.min_solved - a.min_solved);
    for (let i = 0; i < rules.length; i++) {
      if (solved >= rules[i].min_solved) return rules[i].grade;
    }
    return "D";
  }

  function gradeLabelFor(grade) {
    const hit = EXAM_DEFAULTS.grade_rules.find((r) => r.grade === grade);
    return hit ? hit.label : "";
  }

  function formatGradeRulesText(rules, fullSolved) {
    const rs = (rules || []).slice().sort((a, b) => b.min_solved - a.min_solved);
    const parts = rs.map((r, i) => {
      const lbl = r.label ? "（" + r.label + "）" : "";
      if (i === 0) return "答对 " + r.min_solved + " 题及以上 " + r.grade + lbl;
      const upper = rs[i - 1].min_solved - 1;
      if (r.min_solved === 0) return "答对 " + upper + " 题及以下 " + r.grade + lbl;
      if (r.min_solved === upper) return "答对 " + upper + " 题 " + r.grade + lbl;
      return "答对 " + r.min_solved + "–" + upper + " 题 " + r.grade + lbl;
    });
    const prefix = fullSolved > 0 ? "答对 " + fullSolved + " 题即得 100 分满分；" : "";
    return prefix + parts.join("，");
  }

  function statusOf(pid) {
    const s = S.submissions[String(pid)];
    if (!s) return "未作答";
    return s.verdict === "AC" ? "正确" : "错误";
  }

  function navDotOf(pid) {
    const s = S.submissions[String(pid)];
    if (!s) return "todo";
    return s.verdict === "AC" ? "ac" : "fail";
  }

  function countSolvedFromSubs() {
    return S.problemIds.filter((pid) => {
      const s = S.submissions[String(pid)];
      return s && s.verdict === "AC";
    }).length;
  }

  function sessionProblems() {
    return S.problemIds.map((pid) => S.catalogMap.get(pid)).filter(Boolean);
  }

  /* ---------------- 编译器加载 / 状态横幅渲染 ---------------- */
  function renderCompilerStatus(st) {
    const status = st || (window.CloudJudge ? window.CloudJudge.getStatus() : null);
    if (!status) return;

    const pctText = status.loading ? Math.max(0, Math.min(100, Math.round(status.progress || 0))) + "%" : "";
    let stateClass = "is-stub";
    let badgeClass = "cb-stub";
    let badgeText = "待接入";
    let titleText = "浏览器端 C 编译器占位模式";
    let defaultMsg = "首次使用需加载浏览器端 C 编译器，加载后自动缓存，之后秒开";

    if (status.loading) {
      stateClass = "is-loading";
      badgeClass = "cb-loading";
      badgeText = "加载中";
      titleText = status.fromCache
        ? "正在从本地缓存恢复 C 编译器…"
        : "正在加载浏览器端 C 编译器…";
      const stageTip = status.message || "正在初始化 LLVM/Clang 编译内核…";
      defaultMsg = status.fromCache
        ? stageTip
        : stageTip + "（首次使用需加载浏览器端 C 编译器，加载后自动缓存，之后秒开）";
    } else if (status.ready) {
      stateClass = "is-ready";
      badgeClass = "cb-ready";
      badgeText = "已就绪";
      titleText = "浏览器端 C 编译器已就绪";
      defaultMsg = status.message || "已缓存到本地浏览器，提交即可真编译评测";
    } else if (status.error) {
      stateClass = "is-error";
      badgeClass = "cb-error";
      badgeText = "加载失败";
      titleText = "浏览器端 C 编译器加载失败";
      defaultMsg = status.error;
    } else if (status.isStub) {
      stateClass = "is-stub";
      badgeClass = "cb-stub";
      badgeText = "待接入";
      titleText = "浏览器端 C 编译器占位模式";
      defaultMsg = (status.message || "") + "（首次使用需加载浏览器端 C 编译器，加载后自动缓存，之后秒开）";
    }

    // 开始页横幅
    const startBanner = $("compiler-banner-start");
    startBanner.className = "compiler-banner " + stateClass;
    $("cb-start-badge").className = "cb-badge " + badgeClass;
    $("cb-start-badge").textContent = badgeText;
    $("cb-start-title").textContent = titleText;
    $("cb-start-pct").textContent = pctText;
    $("cb-start-bar").classList.toggle("hidden", !status.loading);
    $("cb-start-fill").style.width = (status.loading ? Math.max(0, Math.min(100, status.progress || 0)) : 0) + "%";
    $("cb-start-msg").textContent = defaultMsg;
    $("btn-retry-compiler").classList.toggle("hidden", !status.error);

    // 考试页顶部紧凑提示条（仅在未就绪时显示，已就绪后自动隐藏以留出答题空间）
    const examStrip = $("compiler-banner-exam");
    examStrip.className = "compiler-strip " + stateClass + (status.ready ? " hidden" : "");
    $("cb-exam-badge").className = "cb-badge " + badgeClass;
    $("cb-exam-badge").textContent = badgeText;
    $("cb-exam-msg").textContent = defaultMsg;
    $("cb-exam-bar").classList.toggle("hidden", !status.loading);
    $("cb-exam-fill").style.width = (status.loading ? Math.max(0, Math.min(100, status.progress || 0)) : 0) + "%";
    $("cb-exam-pct").textContent = pctText;
    $("btn-retry-compiler-exam").classList.toggle("hidden", !status.error);
  }

  function triggerCompilerInit() {
    if (!window.CloudJudge || typeof window.CloudJudge.init !== "function") return;
    window.CloudJudge.init({
      onStatus: (st) => renderCompilerStatus(st),
    }).catch((err) => {
      renderCompilerStatus({
        ready: false,
        loading: false,
        error: String(err && err.message ? err.message : err),
        isStub: false,
      });
    });
  }

  /* ---------------- 复制功能（command="--copy" + 降级回退） ---------------- */
  function legacyCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  async function performCopy(targetEl, triggerBtn) {
    if (!targetEl) return;
    const text = targetEl.textContent || "";
    let ok = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (e) {
        ok = legacyCopy(text);
      }
    } else {
      ok = legacyCopy(text);
    }
    if (ok) {
      if (triggerBtn) {
        const old = triggerBtn.dataset.label || triggerBtn.textContent;
        triggerBtn.dataset.label = old;
        triggerBtn.textContent = "已复制";
        triggerBtn.classList.add("copied");
        clearTimeout(triggerBtn._copyTimer);
        triggerBtn._copyTimer = setTimeout(() => {
          triggerBtn.textContent = triggerBtn.dataset.label;
          triggerBtn.classList.remove("copied");
        }, 1400);
      }
      announce("已复制样例内容到剪贴板");
      toast("已复制到剪贴板", 1400);
    } else {
      toast("复制失败，请手动选中复制");
    }
  }

  const HAS_INVOKER_COMMANDS =
    typeof HTMLButtonElement !== "undefined" && "commandForElement" in HTMLButtonElement.prototype;

  /* ---------------- CodeMirror 代码编辑器 ---------------- */
  let editor = null;
  let textarea = null;

  function initEditor() {
    const host = $("editor-host");
    if (window.CodeMirror) {
      editor = CodeMirror(host, {
        value: DEFAULT_CODE,
        mode: "text/x-csrc",
        lineNumbers: true,
        indentUnit: 4,
        tabSize: 4,
        indentWithTabs: false,
        matchBrackets: true,
        autoCloseBrackets: true,
        styleActiveLine: true,
        lineWrapping: false,
        extraKeys: {
          Tab: function (cm) {
            if (cm.somethingSelected()) cm.indentSelection("add");
            else cm.replaceSelection("    ", "end");
          },
        },
      });
      editor.setSize("100%", "100%");
    } else {
      textarea = document.createElement("textarea");
      textarea.spellcheck = false;
      textarea.value = DEFAULT_CODE;
      host.appendChild(textarea);
    }
  }

  function getCode() {
    return editor ? editor.getValue() : (textarea ? textarea.value : "");
  }

  function setCode(v) {
    if (editor) {
      editor.setValue(v || "");
      editor.refresh();
    } else if (textarea) {
      textarea.value = v || "";
    }
  }

  function draftKey(pid) {
    return STORAGE_KEYS.draftPrefix + pid;
  }

  function saveDraft() {
    if (S.currentPid == null) return;
    safeSetStorage(draftKey(S.currentPid), getCode());
  }

  /* ---------------- 视图与顶栏 ---------------- */
  function showView(name) {
    ["view-start", "view-exam", "view-result"].forEach((id) => $(id).classList.add("hidden"));
    $("view-" + name).classList.remove("hidden");
    const inExam = name === "exam";
    $("timer-box").classList.toggle("hidden", !inExam);
    $("progress-box").classList.toggle("hidden", !inExam);
    if (!inExam) {
      $("btn-finish").classList.add("hidden");
      $("full-score-cue").classList.add("hidden");
    }
    if (inExam && editor) {
      setTimeout(() => editor.refresh(), 20);
    }
  }

  function updateFinishButton() {
    const running = S.phase === "running" && S.problemIds.length > 0;
    const btn = $("btn-finish");
    btn.classList.toggle("hidden", !running);
    const unlimited = S.sessionMode === "practice";
    btn.textContent = unlimited ? "结束练习" : "提前交卷";

    const solvedNow = countSolvedFromSubs();
    const target = fullScoreTarget();
    const reachedFull = running && !unlimited && target > 0 && solvedNow >= target;
    $("full-score-cue").classList.toggle("hidden", !reachedFull);
    btn.classList.toggle("is-full-score", reachedFull);
  }

  function renderStartPage() {
    const mode = S.selectedMode;
    const conf = currentConfig(mode);
    const practice = mode === "practice";

    document.querySelectorAll(".mode-btn").forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });

    $("exam-title").textContent = conf.exam_title;
    $("start-title").textContent = conf.exam_title;
    document.title = conf.exam_title + " · 云端练习台";

    $("rule-count").textContent = conf.problem_count + " 道编程题";
    $("rule-count-note").textContent = practice
      ? "（全部已启用题目）"
      : "（从已启用题库随机抽取，不足时全抽）";
    $("rule-duration").textContent = conf.duration_minutes > 0 ? conf.duration_minutes + " 分钟" : "不限时";
    $("rule-duration-note").textContent = practice ? "" : "，时间到自动结算";

    $("start-subtitle").textContent = practice
      ? "按勾选范围全出 · 不限时 · 纯黑盒评测"
      : "限时作答 · 纯黑盒评测 · 自动评分与评级";

    $("btn-start").textContent = practice ? "开始自由练习" : "开始模拟考试";
    $("result-heading").textContent = practice ? "练习结束" : "考试结束";

    $("rule-finish-text").textContent = practice
      ? "练习期间随时可点击右上角「结束练习」保存练习记录并下载成绩单"
      : "考试期间随时可点击右上角「提前交卷」；达到满分题数后会提示可随时交卷";

    $("rule-grade-item").classList.toggle("hidden", practice);
    if (!practice) {
      $("rule-grade").textContent = formatGradeRulesText(conf.grade_rules, conf.full_score_solved);
    }

    $("bank-summary").textContent = S.bankLoaded ? formatBankSummary(computeBankStats()) : "正在加载题库统计…";
  }

  /* ---------------- 倒计时 ---------------- */
  function syncTimer() {
    if (S.sessionMode === "practice" || !S.deadline) {
      if (S.timerId) clearInterval(S.timerId);
      S.timerId = null;
      $("timer").textContent = "不限时";
      $("timer-box").classList.remove("danger", "warn");
      return;
    }
    S.deadlineMs = S.deadline * 1000;
    if (S.timerId) clearInterval(S.timerId);
    S.timerId = setInterval(tick, 1000);
    tick();
  }

  function tick() {
    if (S.finished) return;
    const left = (S.deadlineMs - Date.now()) / 1000;
    $("timer").textContent = fmtHms(left);
    const box = $("timer-box");
    box.classList.toggle("danger", left <= 300);
    box.classList.toggle("warn", left > 300 && left <= 1800);
    if (left <= 0) {
      clearInterval(S.timerId);
      finishExam(true);
    }
  }

  /* ---------------- 开始新考试 / 练习 ---------------- */
  function pickRandomIds(pool, count) {
    const arr = pool.slice();
    // Fisher-Yates 洗牌确保随机均匀无偏
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr.slice(0, Math.min(count, arr.length));
  }

  function clearDrafts() {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.indexOf(STORAGE_KEYS.draftPrefix) === 0) localStorage.removeItem(k);
      });
    } catch (e) {}
  }

  function startSession() {
    if (!S.bankLoaded) {
      toast("题库仍在加载，请稍候");
      return;
    }
    const enabledIds = S.catalog.filter((p) => !S.excludedIds.has(p.id)).map((p) => p.id);
    if (!enabledIds.length) {
      $("start-hint").textContent = "当前没有启用任何题目，请先点击「自定义考试题库 / 难度筛选」勾选题目。";
      return;
    }

    clearDrafts();
    const mode = S.selectedMode;
    const practice = mode === "practice";
    const chosenIds = practice ? enabledIds : pickRandomIds(enabledIds, EXAM_DEFAULTS.problem_count);
    const nowSec = Math.floor(Date.now() / 1000);

    S.phase = "running";
    S.sessionMode = mode;
    S.student = $("student-name").value.trim();
    S.startedAt = nowSec;
    S.deadline = practice ? 0 : nowSec + EXAM_DEFAULTS.duration_minutes * 60;
    S.finishedAt = 0;
    S.problemIds = chosenIds;
    S.submissions = {};
    S.log = [];
    S.nextRunId = 1;
    S.grade = null;
    S.score = null;
    S.solved = 0;
    S.roundNo = 0;
    S.txtFile = "";
    S.reportText = "";
    S.currentPid = null;
    S.finished = false;
    S.fullScoreNotified = false;

    persistSession();
    enterExamView();
  }

  function enterExamView() {
    const conf = currentConfig(S.sessionMode);
    $("exam-title").textContent = conf.exam_title;
    document.title = conf.exam_title + " · 云端练习台";
    showView("exam");
    renderNav();
    renderLog();
    updateProgress();
    syncTimer();
    if (S.currentPid == null && S.problemIds.length) {
      openProblem(S.problemIds[0]);
    }
  }

  /* ---------------- 题目列表与进度 ---------------- */
  function renderNav() {
    const nav = $("problem-nav");
    nav.innerHTML = "";
    const probs = sessionProblems();
    $("sidebar-count").textContent = probs.length + " 题";
    const frag = document.createDocumentFragment();
    probs.forEach((p, idx) => {
      const st = navDotOf(p.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nav-item" + (p.id === S.currentPid ? " active" : "");
      btn.dataset.pid = p.id;
      btn.innerHTML =
        '<span class="num">' + (idx + 1) + "</span>" +
        '<span class="nav-title" title="' + escapeHtml(p.title) + '">' + escapeHtml(p.title) + "</span>" +
        diffBadgeHtml(p.difficulty) +
        '<i class="dot dot-' + st + '"></i>';
      btn.addEventListener("click", () => openProblem(p.id));
      frag.appendChild(btn);
    });
    nav.appendChild(frag);
  }

  function updateProgress() {
    const submittedCount = Object.keys(S.submissions).length;
    const solvedCount = countSolvedFromSubs();
    S.solved = solvedCount;
    $("prog-submitted").textContent = submittedCount;
    $("prog-total").textContent = S.problemIds.length;
    $("prog-solved").textContent = solvedCount;
    updateFinishButton();
  }

  /* ---------------- 渲染多组样例 + 无障碍复制按钮 ---------------- */
  function renderSamples(samples) {
    const host = $("stmt-samples");
    host.innerHTML = "";
    const list = (Array.isArray(samples) && samples.length) ? samples : [{ input: "", output: "" }];
    const multi = list.length > 1;
    list.forEach((smp, idx) => {
      const labelPrefix = multi ? "样例 " + (idx + 1) + " " : "样例";
      const inId = "sample-in-" + idx;
      const outId = "sample-out-" + idx;

      const secIn = document.createElement("div");
      secIn.className = "oj-section";
      secIn.innerHTML =
        "<h3><span>" + labelPrefix + "输入</span>" +
        '<button type="button" class="copy-btn" command="--copy" commandfor="' + inId + '" data-copy-target="' + inId + '">复制</button></h3>' +
        '<pre id="' + inId + '" class="oj-pre"></pre>';
      secIn.querySelector("pre").textContent = smp.input == null ? "" : smp.input;
      host.appendChild(secIn);

      const secOut = document.createElement("div");
      secOut.className = "oj-section";
      secOut.innerHTML =
        "<h3><span>" + labelPrefix + "输出</span>" +
        '<button type="button" class="copy-btn" command="--copy" commandfor="' + outId + '" data-copy-target="' + outId + '">复制</button></h3>' +
        '<pre id="' + outId + '" class="oj-pre"></pre>';
      secOut.querySelector("pre").textContent = smp.output == null ? "" : smp.output;
      host.appendChild(secOut);
    });
  }

  /* ---------------- 打开单题（懒加载 problems/<id>.json） ---------------- */
  async function openProblem(pid) {
    if (S.judging) { toast("正在评测，请稍候"); return; }
    saveDraft();
    S.currentPid = Number(pid);
    document.querySelectorAll(".nav-item").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.pid) === S.currentPid);
    });
    $("verdict-bar").classList.add("hidden");
    $("stmt-title").textContent = "加载中…";

    let p;
    try {
      p = await loadProblemDetail(S.currentPid);
    } catch (err) {
      toast(err.message || "题目加载失败");
      return;
    }
    // 防止快速切换时异步响应覆盖当前题面
    if (S.currentPid !== Number(pid)) return;

    $("stmt-title").textContent = p.title;
    const diff = normDiff(p.difficulty);
    const diffEl = $("stmt-diff");
    diffEl.textContent = diff;
    diffEl.className = "diff-badge " + DIFF_CLASS[diff];
    $("stmt-phase").textContent = p.phase_label || "-";
    $("stmt-time").textContent = ((p.time_limit_ms || 1000) / 1000).toFixed(0) + " Sec";
    $("stmt-mem").textContent = (p.memory_limit_mb || 128) + " MB";
    $("stmt-desc").innerHTML = p.description_html || "<p>（无描述）</p>";
    $("stmt-input").innerHTML = p.input_desc || "<p>（无）</p>";
    $("stmt-output").innerHTML = p.output_desc || "<p>（无）</p>";
    renderSamples(p.samples);

    const hint = (p.hint || "").trim();
    $("hint-section").classList.toggle("hidden", !hint);
    $("stmt-hint").innerHTML = hint ? hint : "";

    const draft = safeGetStorage(draftKey(S.currentPid));
    setCode(draft != null ? draft : DEFAULT_CODE);
    $("statement-pane").scrollTop = 0;

    const lastSub = S.submissions[String(S.currentPid)];
    if (lastSub) showVerdict(lastSub);
  }

  /* ---------------- 提交评测（懒加载 tests/<id>.json + 调用 CloudJudge） ---------------- */
  async function submit() {
    if (S.judging || S.currentPid == null) return;
    const code = getCode();
    if (!code.trim()) { toast("代码是空的"); return; }

    if (!window.CloudJudge || typeof window.CloudJudge.judgeProblem !== "function") {
      toast("判题模块 judge-client.js 未加载");
      return;
    }

    const pid = S.currentPid;
    const meta = S.catalogMap.get(pid) || {};
    S.judging = true;
    const btn = $("btn-submit");
    btn.disabled = true;
    btn.textContent = "评测中…";

    const bar = $("verdict-bar");
    bar.classList.remove("hidden");
    const setRunningBanner = (msg) => {
      bar.innerHTML =
        '<div class="verdict-line"><span class="tag v-sys">评测中</span>' +
        '<span style="font-weight:400;color:#6b7280">' + escapeHtml(msg) + "</span></div>";
    };
    setRunningBanner("正在按需加载测试数据…");

    const t0 = Date.now();
    let res;
    try {
      const tests = await loadProblemTests(pid);
      setRunningBanner("正在编译并运行 " + tests.length + " 组测试数据…");
      res = await window.CloudJudge.judgeProblem({
        code: code,
        tests: tests,
        timeLimitMs: meta.time_limit_ms || 1000,
        memoryLimitMb: meta.memory_limit_mb || 128,
        judgeMode: meta.judge_mode || "standard",
        onProgress: (info) => {
          if (!info) return;
          if (info.message) {
            setRunningBanner(info.message);
          } else if (info.caseIndex && info.totalCases) {
            setRunningBanner("正在运行测试点 " + info.caseIndex + " / " + info.totalCases + "…");
          }
        },
      });
    } catch (err) {
      res = {
        verdict: "SYS",
        verdict_text: VERDICT_TEXT.SYS,
        detail: "评测异常：" + String(err && err.message ? err.message : err),
        cases: [],
        compile_ms: 0,
        total_ms: 0,
      };
    }
    const waitMs = Date.now() - t0;

    S.judging = false;
    btn.disabled = false;
    btn.textContent = "提交评测";

    const verdict = res.verdict || "SYS";
    const verdictText = res.verdict_text || VERDICT_TEXT[verdict] || verdict;
    const cases = Array.isArray(res.cases) ? res.cases : [];
    const maxTimeMs = cases.length
      ? cases.reduce((acc, c) => Math.max(acc, Number(c.time_ms || 0)), 0)
      : (res.total_ms != null ? Number(res.total_ms) : null);
    const maxMemKb = cases.length
      ? cases.reduce((acc, c) => Math.max(acc, Number(c.mem_kb || 0)), 0)
      : null;
    const codeLen = utf8ByteLength(code);
    const judgeSecs = waitMs / 1000;

    // 占位模式或系统错误时提示原因，不误把题目判为“错误”污染成绩
    if (verdict === "SYS" && res.is_stub) {
      showVerdict({
        verdict: "SYS",
        verdict_text: "等待编译器接入",
        detail: res.detail || "",
        judge_seconds: judgeSecs,
      });
      saveDraft();
      return;
    }

    const prev = S.submissions[String(pid)];
    const submitCount = (prev ? Number(prev.submit_count || 0) : 0) + 1;
    const rec = {
      verdict: verdict,
      verdict_text: verdictText,
      submit_count: submitCount,
      judge_seconds: judgeSecs,
      time_ms: maxTimeMs,
      mem_kb: maxMemKb,
      code_len: codeLen,
      detail: res.detail || "",
    };

    if (verdict !== "SYS") {
      S.submissions[String(pid)] = rec;
    }

    S.log.push({
      run_id: S.nextRunId++,
      user: S.student || $("student-name").value.trim() || "匿名",
      pid: pid,
      title: meta.title || ("题目 " + pid),
      verdict: verdict,
      verdict_text: verdictText,
      mem_kb: maxMemKb,
      time_ms: maxTimeMs,
      lang: "C",
      code_len: codeLen,
      ts: Math.floor(Date.now() / 1000),
    });

    showVerdict(rec);
    renderNav();
    renderLog();
    updateProgress();
    saveDraft();
    persistSession();

    const solvedNow = countSolvedFromSubs();
    const target = fullScoreTarget();
    if (S.sessionMode === "exam" && target > 0 && solvedNow >= target && !S.fullScoreNotified) {
      S.fullScoreNotified = true;
      toast("已答对 " + solvedNow + " 题，已达满分！可随时点击右上角「提前交卷」", 4600);
    } else if (Object.keys(S.submissions).length === S.problemIds.length && verdict !== "SYS") {
      toast("全部 " + S.problemIds.length + " 道题都已提交，可点右上角「" + (S.sessionMode === "practice" ? "结束练习" : "提前交卷") + "」结算", 4200);
    } else if (verdict === "AC") {
      toast("正确！这道题已通过全部测试点");
    }
  }

  function showVerdict(rec) {
    const bar = $("verdict-bar");
    bar.classList.remove("hidden");
    const cls = VERDICT_CLASS[rec.verdict] || "v-sys";
    const secs = rec.judge_seconds != null ? Number(rec.judge_seconds) : null;
    let html = '<div class="verdict-line">' +
      '<span class="tag ' + cls + '">' + escapeHtml(rec.verdict_text || rec.verdict) + "</span>" +
      '<span style="font-weight:400">' + hintFor(rec.verdict) + "</span>" +
      '<span class="meta">' +
      (rec.submit_count ? "第 " + rec.submit_count + " 次提交" : "") +
      (rec.time_ms != null ? " · " + Number(rec.time_ms).toFixed(0) + " ms" : "") +
      (rec.mem_kb != null ? " · " + fmtMem(rec.mem_kb) : "") +
      (secs != null ? " · 评测 " + secs.toFixed(2) + "s" : "") +
      "</span></div>";
    if ((rec.verdict === "CE" || rec.verdict === "SYS") && rec.detail) {
      html += '<pre class="verdict-pre' + (rec.verdict === "SYS" ? " is-sys" : "") + '">' +
        escapeHtml(rec.detail) + "</pre>";
    }
    bar.innerHTML = html;
  }

  function hintFor(v) {
    const map = {
      AC: "所有测试数据全部通过",
      PE: "内容一致，但空格或换行格式与要求不符",
      WA: "程序能运行，但答案与预期不符",
      TLE: "运行太慢，超过时间限制",
      MLE: "占用的内存超过限制",
      OLE: "输出的内容过多",
      RE: "程序运行时出错（越界、除零、野指针等）",
      CE: "代码无法编译，请查看下方编译信息",
      SYS: "系统提示",
    };
    return map[v] || "";
  }

  /* ---------------- 提交记录表 ---------------- */
  function renderLog() {
    const body = $("log-body");
    body.innerHTML = "";
    $("log-count").textContent = S.log.length;
    $("log-empty").classList.toggle("hidden", S.log.length > 0);
    const frag = document.createDocumentFragment();
    S.log.slice().reverse().forEach((e) => {
      const tr = document.createElement("tr");
      const cls = e.verdict === "AC" ? "res-ok" : (e.verdict === "SYS" ? "res-none" : "res-fail");
      const t = new Date(e.ts * 1000);
      const p2 = (n) => String(n).padStart(2, "0");
      const stamp = t.getFullYear() + "-" + p2(t.getMonth() + 1) + "-" + p2(t.getDate()) +
        " " + p2(t.getHours()) + ":" + p2(t.getMinutes()) + ":" + p2(t.getSeconds());
      tr.innerHTML =
        "<td>" + e.run_id + "</td>" +
        "<td>" + escapeHtml(e.user) + "</td>" +
        '<td class="c-title" title="' + escapeHtml(e.title) + '">' + escapeHtml(e.title) + "</td>" +
        '<td class="' + cls + '">' + escapeHtml(e.verdict_text) + "</td>" +
        "<td>" + (e.mem_kb != null ? fmtMem(e.mem_kb) : "-") + "</td>" +
        "<td>" + (e.time_ms != null ? Number(e.time_ms).toFixed(0) + " ms" : "-") + "</td>" +
        "<td>" + escapeHtml(e.lang || "C") + "</td>" +
        "<td>" + (e.code_len || 0) + " B</td>" +
        "<td>" + stamp + "</td>";
      frag.appendChild(tr);
    });
    body.appendChild(frag);
  }

  /* ---------------- UTF-8-SIG + CRLF 对齐成绩单生成与下载 ---------------- */
  function dispWidth(s) {
    // 中文按两个字符宽计算，与 server.py:write_report() 严格一致
    let w = 0;
    const text = String(s == null ? "" : s);
    for (let i = 0; i < text.length; i++) {
      w += text.charCodeAt(i) > 0x2E80 ? 2 : 1;
    }
    return w;
  }

  function padText(s, width) {
    const str = String(s == null ? "" : s);
    return str + " ".repeat(Math.max(1, width - dispWidth(str)));
  }

  function buildReport() {
    const practice = S.sessionMode === "practice";
    const label = practice ? "练习" : "考试";
    const title = practice ? EXAM_DEFAULTS.practice_title : EXAM_DEFAULTS.exam_title;
    const ts = new Date((S.finishedAt || Math.floor(Date.now() / 1000)) * 1000);
    const p2 = (n) => String(n).padStart(2, "0");
    const stamp =
      ts.getFullYear() + p2(ts.getMonth() + 1) + p2(ts.getDate()) + "_" +
      p2(ts.getHours()) + p2(ts.getMinutes());
    const fullTime =
      ts.getFullYear() + "年" + p2(ts.getMonth() + 1) + "月" + p2(ts.getDate()) + "日 " +
      p2(ts.getHours()) + ":" + p2(ts.getMinutes()) + ":" + p2(ts.getSeconds());

    const roundNo = S.roundNo || 1;
    const fname = stamp + "_第" + roundNo + "次" + label + ".txt";
    const solved = countSolvedFromSubs();
    const total = S.problemIds.length;
    const used = Math.max(0, (S.finishedAt || Math.floor(Date.now() / 1000)) - S.startedAt);
    const score = practice ? null : (S.score != null ? S.score : computeScore(solved));
    const grade = practice ? "-" : (S.grade || computeGrade(solved));
    const glabel = practice ? "" : gradeLabelFor(grade);

    const lines = [];
    lines.push(title);
    lines.push("=".repeat(56));
    lines.push("第 " + roundNo + " 次" + label);
    lines.push("考试时间：" + fullTime);
    lines.push("姓名：" + (S.student || "（未填写）"));
    lines.push("用时：" + fmtHms(used));
    if (practice) {
      lines.push("成绩：答对 " + solved + " / " + total + " 题（练习模式，不评等级）");
    } else {
      const fullNote = "（答对 " + EXAM_DEFAULTS.full_score_solved + " 题即满分）";
      const gradeText = glabel ? grade + "（" + glabel + "）" : grade;
      lines.push(
        "成绩：答对 " + solved + " / " + total + " 题   得分：" +
        fmtScore(score) + " 分 " + fullNote + "   等级：" + gradeText
      );
    }
    lines.push("=".repeat(56));
    lines.push("");

    const rows = S.problemIds.map((pid) => {
      const p = S.catalogMap.get(pid) || {};
      return {
        title: p.title || String(pid),
        diff: normDiff(p.difficulty),
        phase: p.phase_label || "未分类",
        status: statusOf(pid),
      };
    });

    const wt = Math.max.apply(null, rows.map((r) => dispWidth(r.title)).concat([8])) + 2;
    const wp = Math.max.apply(null, rows.map((r) => dispWidth(r.phase)).concat([6])) + 2;
    lines.push(padText("题目", wt) + padText("难度", 6) + padText("来源", wp) + "状态");
    lines.push("-".repeat(56));
    rows.forEach((r) => {
      lines.push(padText(r.title, wt) + padText(r.diff, 6) + padText(r.phase, wp) + r.status);
    });
    lines.push("-".repeat(56));
    const wrongCount = S.problemIds.filter((pid) => statusOf(pid) === "错误").length;
    const todoCount = S.problemIds.filter((pid) => statusOf(pid) === "未作答").length;
    lines.push("共 " + total + " 题：正确 " + solved + "，错误 " + wrongCount + "，未作答 " + todoCount);

    // 使用 CRLF 换行并添加 UTF-8 BOM（\uFEFF），兼容 Windows 记事本与 Excel
    const content = "\uFEFF" + lines.join("\r\n") + "\r\n";
    return { filename: fname, content: content };
  }

  function downloadReportTxt() {
    const rep = buildReport();
    S.txtFile = rep.filename;
    S.reportText = rep.content;
    const blob = new Blob([rep.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = rep.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $("save-note").textContent = "已下载成绩单：" + rep.filename;
    toast("已开始下载 " + rep.filename);
  }

  /* ---------------- 提前交卷 / 结算 ---------------- */
  function finishExam(auto) {
    if (S.finished) return;
    const submittedCount = Object.keys(S.submissions).length;
    const solvedCount = countSolvedFromSubs();
    const totalCount = S.problemIds.length;
    const practice = S.sessionMode === "practice";

    if (!auto) {
      const unsub = Math.max(0, totalCount - submittedCount);
      const target = fullScoreTarget();
      const lines = [];
      if (!practice && target > 0 && solvedCount >= target) {
        lines.push("恭喜！你已答对 " + solvedCount + " 题，已达满分（100 分）。");
      }
      if (practice) {
        lines.push("当前还有 " + unsub + " 道题未提交（已答对 " + solvedCount + " 道）。确定要结束练习吗？");
      } else {
        lines.push("当前还有 " + unsub + " 道题未提交（已提交 " + submittedCount + "/" + totalCount + "，已答对 " + solvedCount + " 道）。");
        lines.push("确定要提前交卷吗？交卷后不能再修改答案，考试立即结束。");
      }
      if (!confirm(lines.join("\n"))) return;
    }

    S.finished = true;
    S.phase = "finished";
    S.finishedAt = Math.floor(Date.now() / 1000);
    S.solved = solvedCount;
    S.score = practice ? null : computeScore(solvedCount);
    S.grade = practice ? "-" : computeGrade(solvedCount);
    S.roundNo = nextRoundNumber();
    clearInterval(S.timerId);
    saveDraft();

    const rep = buildReport();
    S.txtFile = rep.filename;
    S.reportText = rep.content;
    persistSession();

    showView("result");
    renderResult();
  }

  function renderResult() {
    const practice = S.sessionMode === "practice" || S.grade === "-";
    const solved = countSolvedFromSubs();
    const total = S.problemIds.length;
    const used = Math.max(0, (S.finishedAt || Math.floor(Date.now() / 1000)) - S.startedAt);
    const badge = $("grade-badge");

    $("result-heading").textContent = practice ? "练习结束" : "考试结束";
    $("stat-score-box").classList.toggle("hidden", practice);
    $("result-stats").classList.toggle("practice-stats", practice);

    if (practice) {
      badge.textContent = "练习";
      badge.className = "grade-badge grade-practice";
      $("result-sub").textContent =
        (S.student ? S.student + " · " : "") + "自由练习模式 · 答对 " + solved + "/" + total + " 题";
    } else {
      const grade = S.grade || computeGrade(solved);
      const score = S.score != null ? S.score : computeScore(solved);
      badge.textContent = grade;
      badge.className = "grade-badge grade-" + grade.toLowerCase();
      const glabel = gradeLabelFor(grade);
      const fullHint = "（答对 " + EXAM_DEFAULTS.full_score_solved + " 题即满分）";
      $("result-sub").textContent =
        (S.student ? S.student + " · " : "") + glabel +
        " · 得分 " + fmtScore(score) + " 分" + fullHint +
        " · 答对 " + solved + "/" + total + " 题";
      $("stat-score").textContent = fmtScore(score);
    }

    $("stat-solved").textContent = solved;
    $("stat-total").textContent = total;
    $("stat-used").textContent = fmtHms(used);

    const tbody = $("result-rows");
    tbody.innerHTML = "";
    const frag = document.createDocumentFragment();
    S.problemIds.forEach((pid) => {
      const p = S.catalogMap.get(pid) || {};
      const stText = statusOf(pid);
      const sub = S.submissions[String(pid)];
      const tr = document.createElement("tr");
      const cls = stText === "正确" ? "res-ok" : (stText === "错误" ? "res-fail" : "res-none");
      tr.innerHTML =
        "<td>" + pid + "</td>" +
        "<td>" + escapeHtml(p.title || String(pid)) + "</td>" +
        "<td>" + diffBadgeHtml(p.difficulty) + "</td>" +
        "<td>" + escapeHtml(p.phase_label || "-") + "</td>" +
        '<td class="' + cls + '">' + escapeHtml(stText) + "</td>" +
        "<td>" + (sub ? (sub.submit_count || 0) : 0) + "</td>";
      frag.appendChild(tr);
    });
    tbody.appendChild(frag);

    $("save-note").textContent = S.txtFile
      ? "可点击下方按钮下载对齐版成绩单：" + S.txtFile
      : "可点击下方按钮下载对齐版 UTF-8 成绩单（.txt）";
  }

  /* ---------------- 自定义题库 / 难度筛选弹窗（原生 dialog） ---------------- */
  function draftStats() {
    const byDiff = { "低": 0, "中": 0, "高": 0 };
    let enabled = 0;
    S.catalog.forEach((p) => {
      if (!B.draftExcluded.has(p.id)) {
        enabled++;
        byDiff[normDiff(p.difficulty)] += 1;
      }
    });
    return { total: S.catalog.length, enabled: enabled, byDiff: byDiff };
  }

  function isBankDirty() {
    if (S.excludedIds.size !== B.draftExcluded.size) return true;
    for (const id of S.excludedIds) {
      if (!B.draftExcluded.has(id)) return true;
    }
    return false;
  }

  function filteredBankProblems() {
    const kw = B.search.trim().toLowerCase();
    return S.catalog.filter((p) => {
      if (B.diffFilter !== "全部" && p.difficulty !== B.diffFilter) return false;
      if (B.phaseFilter !== "全部" && p.phase_label !== B.phaseFilter) return false;
      const en = !B.draftExcluded.has(p.id);
      if (B.statusFilter === "enabled" && !en) return false;
      if (B.statusFilter === "excluded" && en) return false;
      if (kw) {
        if (String(p.id).indexOf(kw) === -1 && p.title.toLowerCase().indexOf(kw) === -1) {
          return false;
        }
      }
      return true;
    });
  }

  function renderBankModalStats() {
    const ds = draftStats();
    $("bank-dialog-stats").textContent =
      "已启用 " + ds.enabled + " / " + ds.total + " 题：低 " + ds.byDiff["低"] +
      " · 中 " + ds.byDiff["中"] + " · 高 " + ds.byDiff["高"];
    const note = $("bank-dirty-note");
    if (ds.enabled === 0) {
      note.textContent = "提醒：当前没有启用任何题目，保存后将无法开始考试";
    } else if (isBankDirty()) {
      note.textContent = "有未保存的筛选更改";
    } else {
      note.textContent = "";
    }
  }

  function populatePhaseSelect() {
    const sel = $("bank-phase");
    const cur = B.phaseFilter;
    sel.innerHTML = '<option value="全部">全部来源 / 期次</option>';
    S.phasesMeta.forEach((ph) => {
      const opt = document.createElement("option");
      opt.value = ph.phase_label;
      opt.textContent = ph.phase_label + "（" + ph.total + " 题）";
      sel.appendChild(opt);
    });
    if (Array.from(sel.options).some((o) => o.value === cur)) sel.value = cur;
    else { B.phaseFilter = "全部"; sel.value = "全部"; }
  }

  function renderBankTable() {
    const list = filteredBankProblems();
    const tbody = $("bank-tbody");
    tbody.innerHTML = "";
    $("bank-filtered-count").textContent = "显示 " + list.length + " 题";
    $("bank-empty").classList.toggle("hidden", list.length > 0);

    const frag = document.createDocumentFragment();
    list.forEach((p) => {
      const en = !B.draftExcluded.has(p.id);
      const tr = document.createElement("tr");
      if (!en) tr.className = "is-excluded";
      tr.dataset.pid = p.id;
      tr.innerHTML =
        '<td class="col-check"><input type="checkbox" ' + (en ? "checked" : "") +
        ' aria-label="启用题目 ' + p.id + " " + escapeHtml(p.title) + '"></td>' +
        '<td class="col-id">' + p.id + "</td>" +
        "<td>" + escapeHtml(p.title) + "</td>" +
        '<td class="col-diff">' + diffBadgeHtml(p.difficulty) + "</td>" +
        '<td class="col-phase">' + escapeHtml(p.phase_label) + "</td>" +
        '<td class="col-status"><span class="status-chip ' + (en ? "on" : "off") + '">' + (en ? "考" : "不考") + "</span></td>";

      const cb = tr.querySelector('input[type="checkbox"]');
      const syncRow = (checked) => {
        if (checked) B.draftExcluded.delete(p.id);
        else B.draftExcluded.add(p.id);
        tr.classList.toggle("is-excluded", !checked);
        const chip = tr.querySelector(".status-chip");
        chip.className = "status-chip " + (checked ? "on" : "off");
        chip.textContent = checked ? "考" : "不考";
        renderBankModalStats();
      };
      cb.addEventListener("change", () => syncRow(cb.checked));
      tr.addEventListener("click", (e) => {
        if (e.target === cb) return;
        cb.checked = !cb.checked;
        syncRow(cb.checked);
      });
      frag.appendChild(tr);
    });
    tbody.appendChild(frag);
    renderBankModalStats();
  }

  function openBankDialog() {
    if (!S.bankLoaded) {
      toast("题库尚未加载完成");
      return;
    }
    const dlg = $("bank-dialog");
    B.draftExcluded = new Set(S.excludedIds);
    populatePhaseSelect();
    renderBankTable();
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  }

  function closeBankDialog() {
    const dlg = $("bank-dialog");
    if (typeof dlg.close === "function" && dlg.open) dlg.close();
    else dlg.removeAttribute("open");
  }

  function applyBulkAction(action) {
    const filtered = filteredBankProblems();
    if (action === "select-filtered") {
      filtered.forEach((p) => B.draftExcluded.delete(p.id));
    } else if (action === "unselect-filtered") {
      filtered.forEach((p) => B.draftExcluded.add(p.id));
    } else if (action === "enable-all") {
      B.draftExcluded.clear();
    } else if (action === "only-low-mid") {
      B.draftExcluded = new Set(S.catalog.filter((p) => p.difficulty === "高").map((p) => p.id));
    } else if (action === "only-mid-high") {
      B.draftExcluded = new Set(S.catalog.filter((p) => p.difficulty === "低").map((p) => p.id));
    } else if (action === "only-high") {
      B.draftExcluded = new Set(S.catalog.filter((p) => p.difficulty !== "高").map((p) => p.id));
    }
    renderBankTable();
  }

  function saveBankSelection() {
    S.excludedIds = new Set(B.draftExcluded);
    saveExcludedIds();
    renderStartPage();
    closeBankDialog();
    toast("题库筛选已保存：" + formatBankSummary(computeBankStats()), 3000);
  }

  /* ---------------- 重置会话 ---------------- */
  function resetToStart() {
    if (!confirm("重新开始会清空本次考试/练习记录与代码草稿（不会清空你的题库难度筛选），确定吗？")) {
      return;
    }
    clearInterval(S.timerId);
    safeRemoveStorage(STORAGE_KEYS.session);
    clearDrafts();
    S.phase = "idle";
    S.finished = false;
    S.problemIds = [];
    S.submissions = {};
    S.log = [];
    S.currentPid = null;
    S.grade = null;
    S.score = null;
    S.solved = 0;
    S.txtFile = "";
    S.reportText = "";
    S.fullScoreNotified = false;
    renderStartPage();
    showView("start");
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindCopyHandlers() {
    if (HAS_INVOKER_COMMANDS) {
      $("stmt-samples").addEventListener("command", (e) => {
        if (e.command === "--copy") performCopy(e.target, e.source);
      }, true);
    } else {
      $("stmt-samples").addEventListener("click", (e) => {
        const btn = e.target.closest('button[command="--copy"]');
        if (!btn) return;
        const targetId = btn.getAttribute("data-copy-target") || btn.getAttribute("commandfor");
        performCopy($(targetId), btn);
      });
    }
  }

  function bindBankDialogEvents() {
    const dlg = $("bank-dialog");
    $("btn-open-bank").addEventListener("click", openBankDialog);
    $("btn-close-bank").addEventListener("click", closeBankDialog);
    $("btn-cancel-bank").addEventListener("click", closeBankDialog);
    $("btn-save-bank").addEventListener("click", saveBankSelection);

    // 兼容不支持 closedBy 的浏览器：点击对话框外侧遮罩关闭
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      dlg.addEventListener("click", (e) => {
        if (e.target !== dlg) return;
        const rect = dlg.getBoundingClientRect();
        const outside = e.clientX < rect.left || e.clientX > rect.right ||
          e.clientY < rect.top || e.clientY > rect.bottom;
        if (outside) dlg.close();
      });
    }

    $("bank-search").addEventListener("input", (e) => {
      B.search = e.target.value;
      renderBankTable();
    });
    $("bank-phase").addEventListener("change", (e) => {
      B.phaseFilter = e.target.value;
      renderBankTable();
    });
    $("bank-status-filter").addEventListener("change", (e) => {
      B.statusFilter = e.target.value;
      renderBankTable();
    });
    dlg.querySelectorAll(".pill-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        B.diffFilter = btn.dataset.diff;
        dlg.querySelectorAll(".pill-btn").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        renderBankTable();
      });
    });
    dlg.querySelectorAll("[data-bulk]").forEach((btn) => {
      btn.addEventListener("click", () => applyBulkAction(btn.dataset.bulk));
    });
  }

  function bind() {
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        S.selectedMode = btn.dataset.mode === "practice" ? "practice" : "exam";
        savePreferredMode(S.selectedMode);
        renderStartPage();
      });
    });

    $("btn-start").addEventListener("click", startSession);
    $("student-name").addEventListener("keydown", (e) => { if (e.key === "Enter") startSession(); });
    $("btn-submit").addEventListener("click", submit);
    $("btn-finish").addEventListener("click", () => finishExam(false));
    $("btn-download-txt").addEventListener("click", downloadReportTxt);
    $("btn-print").addEventListener("click", () => window.print());
    $("btn-again").addEventListener("click", resetToStart);
    $("btn-retry-compiler").addEventListener("click", triggerCompilerInit);
    $("btn-retry-compiler-exam").addEventListener("click", triggerCompilerInit);

    $("btn-reset-code").addEventListener("click", () => {
      if (!confirm("确定要重置为初始模板吗？当前代码会丢失。")) return;
      setCode(DEFAULT_CODE);
      saveDraft();
    });

    document.querySelectorAll(".tab").forEach((t) => {
      t.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((x) => x.classList.remove("active"));
        t.classList.add("active");
        const name = t.dataset.tab;
        $("pane-code").classList.toggle("hidden", name !== "code");
        $("pane-log").classList.toggle("hidden", name !== "log");
        document.querySelector(".workspace").classList.toggle("wide", name === "log");
        if (name === "code" && editor) setTimeout(() => editor.refresh(), 10);
      });
    });

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !$("view-exam").classList.contains("hidden")) {
        e.preventDefault();
        submit();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        saveDraft();
        toast("草稿已保存");
      }
    });

    bindCopyHandlers();
    bindBankDialogEvents();
    setInterval(saveDraft, 3000);

    window.addEventListener("beforeunload", (e) => {
      if (S.phase === "running" && !S.finished) {
        e.preventDefault();
        e.returnValue = "";
      }
    });
  }

  /* ---------------- 启动入口 ---------------- */
  async function waitForCloudJudge() {
    if (window.CloudJudge) return window.CloudJudge;
    if (window.CloudJudgeReady) return await window.CloudJudgeReady;
    return await new Promise((resolve) => {
      const done = () => resolve(window.CloudJudge || null);
      window.addEventListener("cloudjudge:ready", done, { once: true });
      setTimeout(done, 5000);
    });
  }

  async function boot() {
    S.selectedMode = loadPreferredMode();
    bind();
    initEditor();

    // 确保 ES Module 判题桥接模块已完成挂载后再订阅与预热（彻底杜绝加载竞态）
    await waitForCloudJudge();
    if (window.CloudJudge && typeof window.CloudJudge.onStatusChange === "function") {
      window.CloudJudge.onStatusChange(renderCompilerStatus);
    }
    triggerCompilerInit();

    try {
      await loadBankIndex();
    } catch (err) {
      $("bank-summary").textContent = "加载题库失败：" + err.message;
      $("start-hint").textContent = "请通过 HTTP 静态服务器访问本页面（例如 GitHub Pages 或本地 http.server）。";
      $("btn-start").disabled = true;
      showView("start");
      return;
    }

    const restored = restoreSession();
    renderStartPage();

    if (restored && S.phase === "running") {
      if (S.sessionMode === "exam" && S.deadline > 0 && Date.now() >= S.deadline * 1000) {
        enterExamView();
        finishExam(true);
      } else {
        enterExamView();
      }
    } else if (restored && S.phase === "finished") {
      showView("result");
      renderResult();
    } else {
      showView("start");
    }

    if (location.hash === "#log") {
      const t = document.querySelector('.tab[data-tab="log"]');
      if (t) t.click();
    }
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
