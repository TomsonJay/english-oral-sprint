/**
 * 新编大学英语 2 笔试动态考场 v2.0 —— 临时组卷引擎 + 自由练习 6 大专项
 * 核心亮点：
 *   1. 按考纲配比从模块化母题池现场拼满 100 分 / 120 分钟（conv2+conv3+pass2+pass3=10 听 + 动态 15选10 + 3 篇阅读 + 1 篇匹配 + 1 篇作文）
 *   2. U1–U5 真实教材选词填空基于精确字符区间 [start, end) 实时随机重挖 10 空并洗牌 A–O 词库，数学保证 100% 还原原文！
 *   3. 自由练习模式含 6 大专项 Tab：听力 / 选词填空（带“换一组挖空”按钮）/ 阅读 / 匹配（带“打乱题序”）/ 作文 / 错题回顾本
 */
(function () {
  "use strict";

  const DATA = window.ENGLISH_WRITTEN_DATA;
  const STORAGE_KEY = "english_written_v2";
  const THEME_KEY = "portal_theme";

  if (!DATA || !DATA.bank) {
    document.body.innerHTML = "<p style='padding:24px'>题库数据 data.js 未能加载，请检查文件路径。</p>";
    return;
  }

  const BANK = DATA.bank;
  const $ = (id) => document.getElementById(id);
  let store = loadStore();
  let activeExam = null;       // 当前打开的临时试卷
  let activeTab = "cloze";     // 自由练习当前 Tab
  let activeClozeBlank = 1;    // 选词填空当前激活空格（1..10）
  let practicePick = { listening: 0, cloze: 0, reading: 0, matching: 0, writing: 0 };
  let practiceClozeInst = {};  // unitId -> 动态挖空实例
  let practiceMatchOrder = {}; // matchId -> 打乱后的题序下标数组
  let practiceAnswers = {};    // 自由练习作答草稿
  let practiceRevealed = {};   // 自由练习核对解析状态
  let practiceScriptOpen = {}; // 自由练习听力原文开关
  let practiceEssays = {};     // 自由练习作文草稿
  let practiceRubrics = {};    // 自由练习作文四维自评
  let timerHandle = null;
  let toastTimer = null;
  let ttsPlayingId = null;

  const TRANSITION_WORDS = [
    "first", "firstly", "second", "secondly", "finally", "moreover", "furthermore",
    "however", "therefore", "consequently", "meanwhile", "nevertheless",
    "in addition", "on the other hand", "for example", "for instance",
    "in conclusion", "ultimately", "as a result", "over time", "instead",
  ];

  function defaultStore() {
    return {
      seq: 0,
      ttsAccent: "en-US",
      ttsRate: 1.0,
      examHistory: [],    // 临时生成的试卷记录
      seenModules: {},    // 防重记录
      wrongMap: {},       // 错题记录：qid -> { kind, title, stem, userAns, correctAns, explanation }
      practicedCount: 0,  // 自由练习已核对题数累计
    };
  }
  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...defaultStore(), ...JSON.parse(raw) } : defaultStore();
    } catch (e) { return defaultStore(); }
  }
  function saveStore() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch (e) {}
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
  function uid(p) { return `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`; }
  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
  }

  // ---------------------- 主题切换与 <dialog> 降级 ----------------------
  function getSysDark() { return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches; }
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
    let cur = null; try { cur = localStorage.getItem(THEME_KEY); } catch (e) {}
    const target = (cur ? cur === "dark" : getSysDark()) ? "light" : "dark";
    const sys = getSysDark() ? "dark" : "light";
    try {
      if (target === sys) localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, target);
    } catch (e) {}
    applyTheme(target === sys ? null : target);
  });
  window.addEventListener("storage", (e) => { if (e.key === THEME_KEY) applyTheme(e.newValue); });
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const out = (e, dlg) => { const r = dlg.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dlg) => {
      let down = false;
      dlg.addEventListener("pointerdown", (e) => { down = out(e, dlg); });
      dlg.addEventListener("pointerup", (e) => { if (down && out(e, dlg)) dlg.close(); });
    });
  }

  // ---------------------- 核心：动态重挖空引擎（精确字符区间切片） ----------------------
  /**
   * 从指定单元的 13 个非重叠候选词区间中实时随机挑选 10 个位置挖空，
   * 剩余 3 个候选词 + 随机干扰词凑满 5 个干扰词，洗牌分配 A–O，100% 还原原教材课文。
   */
  function buildDynamicCloze(unitObj, randomPick) {
    const cands = unitObj.candidates.slice();
    const chosen = (randomPick ? shuffle(cands) : cands).slice(0, 10).sort((a, b) => a.start - b.start);
    const chosenWords = new Set(chosen.map((c) => c.word.toLowerCase()));
    const unusedCands = cands.filter((c) => !chosenWords.has(c.word.toLowerCase())).map((c) => ({ word: c.word, pos: c.pos, zh: c.zh }));
    const extraDistPool = shuffle(unusedCands.concat(unitObj.distractors));
    const distractors = [];
    for (const d of extraDistPool) {
      if (distractors.length >= 5) break;
      if (!chosenWords.has(d.word.toLowerCase()) && !distractors.some((x) => x.word.toLowerCase() === d.word.toLowerCase())) {
        distractors.push({ word: d.word, pos: d.pos, zh: d.zh });
      }
    }

    // 从后往前替换字符区间，避免前序替换改变后续下标
    let template = unitObj.originalText;
    for (let i = chosen.length - 1; i >= 0; i--) {
      const c = chosen[i];
      template = template.slice(0, c.start) + `[[BLANK_${i + 1}]]` + template.slice(c.end);
    }

    const letters = "ABCDEFGHIJKLMNO";
    const pool = shuffle(
      chosen.map((c) => ({ word: c.word, pos: c.pos, zh: c.zh, isAns: true }))
        .concat(distractors.map((d) => ({ word: d.word, pos: d.pos, zh: d.zh, isAns: false })))
    );
    const wordBank = [];
    const ansMap = {};
    pool.forEach((entry, idx) => {
      const key = letters[idx];
      wordBank.push({ key, word: entry.word, pos: entry.pos, zh: entry.zh });
      if (entry.isAns) ansMap[entry.word] = key;
    });

    return {
      unitId: unitObj.id,
      unit: unitObj.unit,
      title: unitObj.title,
      sourceNote: unitObj.sourceNote,
      template,
      wordBank,
      items: chosen.map((c, idx) => ({
        num: idx + 1,
        answer: ansMap[c.word],
        word: c.word,
        pos: c.pos,
        zh: c.zh,
        explanation: c.explanation,
      })),
    };
  }

  /** 洗牌选择题的 A/B/C/D 选项并同步重映射答案字母 */
  function shuffleQuestionOpts(q) {
    const copy = JSON.parse(JSON.stringify(q));
    const keys = ["A", "B", "C", "D"];
    const mixed = shuffle(keys.map((k) => ({ orig: k, text: copy.options[k] })));
    const newOpts = {};
    let newAns = copy.answer;
    mixed.forEach((m, i) => {
      newOpts[keys[i]] = m.text;
      if (m.orig === copy.answer) newAns = keys[i];
    });
    copy.options = newOpts;
    copy.answer = newAns;
    return copy;
  }

  function pickModules(pool, k, strategy) {
    const scored = pool.map((item) => ({
      item,
      weight: Math.random() * 10 + (strategy === "smart" && !store.seenModules[item.id] ? 15 : 0),
    }));
    scored.sort((a, b) => b.weight - a.weight);
    return scored.slice(0, k).map((x) => x.item);
  }

  /** 核心：按考纲配比现场拼出一套全新 100 分 / 120 分钟英语笔试卷 */
  function generateNewPaper(opts) {
    const { strategy, clozeUnit, dynamicReblank, shuffleOpts } = opts;

    // Part I 听力：精确拼满 1 conv2 + 1 conv3 + 1 pass2 + 1 pass3 = 10 题 (20 分)
    const lPick = [
      pickModules(BANK.listening.filter((x) => x.kind === "conv2"), 1, strategy)[0],
      pickModules(BANK.listening.filter((x) => x.kind === "conv3"), 1, strategy)[0],
      pickModules(BANK.listening.filter((x) => x.kind === "pass2"), 1, strategy)[0],
      pickModules(BANK.listening.filter((x) => x.kind === "pass3"), 1, strategy)[0],
    ];
    let qCursor = 1;
    const listening = lPick.map((blk) => {
      store.seenModules[blk.id] = true;
      const copy = JSON.parse(JSON.stringify(blk));
      copy.questions = copy.questions.map((q) => {
        const out = shuffleOpts ? shuffleQuestionOpts(q) : q;
        out.num = qCursor++;
        return out;
      });
      return copy;
    });

    // Part II 选词填空：真实 U1–U5 原文动态挖 10 空 (20 分)
    const unitPool = clozeUnit === "random"
      ? BANK.clozeUnits
      : BANK.clozeUnits.filter((u) => u.id === clozeUnit);
    const chosenUnit = pickModules(unitPool, 1, strategy)[0];
    store.seenModules[chosenUnit.id] = true;
    const cloze = buildDynamicCloze(chosenUnit, dynamicReblank);

    // Part III 仔细阅读：抽 3 篇不重复四级文章 = 15 题 (30 分)
    const rPick = pickModules(BANK.reading, 3, strategy);
    const reading = rPick.map((psg) => {
      store.seenModules[psg.id] = true;
      const copy = JSON.parse(JSON.stringify(psg));
      copy.questions = copy.questions.map((q) => (shuffleOpts ? shuffleQuestionOpts(q) : q));
      return copy;
    });

    // Part IV 信息匹配：抽 1 篇 A–J 十段匹配 = 10 题 (15 分)
    const mRaw = pickModules(BANK.matching, 1, strategy)[0];
    store.seenModules[mRaw.id] = true;
    const matching = JSON.parse(JSON.stringify(mRaw));
    if (shuffleOpts) {
      matching.items = shuffle(matching.items).map((it, i) => ({ ...it, num: i + 1 }));
    }

    // Part V 作文：抽 1 题 (15 分)
    const wRaw = pickModules(BANK.writing, 1, strategy)[0];
    store.seenModules[wRaw.id] = true;
    const writing = JSON.parse(JSON.stringify(wRaw));

    store.seq += 1;
    const code = `EN-${String(store.seq).padStart(2, "0")}`;
    const exam = {
      id: uid("en"),
      code,
      title: `英语笔试临时模拟卷 #${code}`,
      createdAt: new Date().toLocaleString("zh-CN", { hour12: false }),
      durationMinutes: 120,
      remainingSec: 120 * 60,
      totalScore: 100,
      clozeLabel: cloze.unit,
      phase: "running",
      answers: {},
      scriptShown: {},
      essay: "",
      rubricScores: [0, 0, 0, 0],
      lastScore: null,
      listening, cloze, reading, matching, writing,
    };
    store.examHistory.unshift(exam);
    if (store.examHistory.length > 20) store.examHistory.pop();
    saveStore();
    return exam;
  }

  // ---------------------- TTS 语音朗读 ----------------------
  function stopTts() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    ttsPlayingId = null;
    document.querySelectorAll(".listen-audio-row.playing").forEach((el) => el.classList.remove("playing"));
    document.querySelectorAll("[data-tts-play]").forEach((btn) => { btn.textContent = "▶ 播放录音"; });
  }
  function playListeningBlock(block) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      showToast("当前浏览器不支持语音朗读，建议使用 Edge / Chrome 或查看原文。");
      return;
    }
    if (ttsPlayingId === block.id) { stopTts(); return; }
    stopTts();
    ttsPlayingId = block.id;
    const row = document.getElementById(`audio-row-${block.id}`);
    const btn = document.querySelector(`[data-tts-play="${block.id}"]`);
    if (row) row.classList.add("playing");
    if (btn) btn.textContent = "⏹ 停止朗读";

    const voices = window.speechSynthesis.getVoices();
    const lang = store.ttsAccent || "en-US";
    const matching = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(lang.toLowerCase()));
    const v1 = matching[0] || voices.find((v) => v.lang && v.lang.startsWith("en")) || null;
    const v2 = matching[1] || v1;
    let i = 0;
    function next() {
      if (ttsPlayingId !== block.id || i >= block.script.length) {
        if (ttsPlayingId === block.id) stopTts();
        return;
      }
      const ln = block.script[i++];
      const u = new SpeechSynthesisUtterance(ln.text);
      u.lang = lang; u.rate = Number(store.ttsRate || 1.0);
      if (ln.speaker === "M" && v2) u.voice = v2; else if (v1) u.voice = v1;
      u.onend = () => setTimeout(next, 320);
      u.onerror = () => stopTts();
      window.speechSynthesis.speak(u);
    }
    next();
  }

  // ---------------------- 作文统计与考卷评分 ----------------------
  function countWords(t) {
    const s = String(t || "").trim();
    return s ? s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length : 0;
  }
  function analyzeEssay(text) {
    const wc = countWords(text);
    const paras = String(text || "").split(/\n+/).map((x) => x.trim()).filter(Boolean).length;
    const transitions = TRANSITION_WORDS.filter((tw) => new RegExp(`\\b${tw.replace(/ /g, "\\s+")}\\b`, "i").test(text || ""));
    return { wc, paras, transitions };
  }
  function evaluateExam(ex) {
    const res = { total: 0, max: 100, sections: {}, items: {} };
    let lGot = 0;
    ex.listening.forEach((b) => b.questions.forEach((q) => {
      const ok = ex.answers[q.id] === q.answer;
      res.items[q.id] = { ok };
      if (ok) lGot += 2;
    }));
    res.sections.listening = { label: "听力", got: lGot, max: 20 };

    let cGot = 0;
    ex.cloze.items.forEach((it) => {
      const key = `${ex.id}-c${it.num}`;
      const ok = ex.answers[key] === it.answer;
      res.items[key] = { ok };
      if (ok) cGot += 2;
    });
    res.sections.cloze = { label: "选词填空", got: cGot, max: 20 };

    let rGot = 0;
    ex.reading.forEach((psg) => psg.questions.forEach((q) => {
      const ok = ex.answers[q.id] === q.answer;
      res.items[q.id] = { ok };
      if (ok) rGot += 2;
    }));
    res.sections.reading = { label: "仔细阅读", got: rGot, max: 30 };

    let mGot = 0;
    ex.matching.items.forEach((it) => {
      const ok = ex.answers[it.id] === it.answer;
      res.items[it.id] = { ok };
      if (ok) mGot += 1.5;
    });
    res.sections.matching = { label: "信息匹配", got: mGot, max: 15 };

    const wGot = (ex.rubricScores || [0, 0, 0, 0]).reduce((a, b) => a + Number(b || 0), 0);
    res.sections.writing = { label: "作文(自评)", got: Math.round(wGot * 10) / 10, max: 15 };
    res.total = Math.round((lGot + cGot + rGot + mGot + wGot) * 10) / 10;
    return res;
  }

  // ---------------------- 通用选词填空 HTML 构建器 ----------------------
  function renderClozeBox(cloze, keyPrefix, answers, showAns, wrongOnly, itemResultFn) {
    const wordMap = {};
    cloze.wordBank.forEach((w) => (wordMap[w.key] = w));
    const usedBy = {};
    cloze.items.forEach((it) => {
      const k = answers[`${keyPrefix}${it.num}`];
      if (k) usedBy[k] = usedBy[k] ? `${usedBy[k]},${it.num}` : String(it.num);
    });
    const bankHtml = cloze.wordBank.map((w) => {
      const used = usedBy[w.key];
      return `<button type="button" class="word-chip${used ? " used" : ""}" data-pick-word="${w.key}" data-prefix="${keyPrefix}">
        <span><b class="wk">${w.key}.</b>${escHtml(w.word)} <span class="wp">${escHtml(w.pos)}</span></span>
        ${used ? `<span class="used-tag">#${used}</span>` : ""}
      </button>`;
    }).join("");

    const parasHtml = cloze.template.split("\n\n").map((para) => {
      const rep = escHtml(para).replace(/\[\[BLANK_(\d+)\]\]/g, (_m, nStr) => {
        const n = Number(nStr);
        const key = `${keyPrefix}${n}`;
        const picked = answers[key] || "";
        const lbl = picked ? `${picked}. ${wordMap[picked] ? wordMap[picked].word : ""}` : `(${n}) 点此选词`;
        const cls = ["cloze-blank-btn"];
        if (activeClozeBlank === n && !showAns) cls.push("active");
        if (picked) cls.push("filled");
        if (showAns) cls.push(itemResultFn(n) ? "right" : "wrong");
        return `<button type="button" class="${cls.join(" ")}" data-activate-blank="${n}">${escHtml(lbl)}</button>`;
      });
      return `<p>${rep}</p>`;
    }).join("");

    const selectsHtml = cloze.items.map((it) => {
      const key = `${keyPrefix}${it.num}`;
      const picked = answers[key] || "";
      const opts = `<option value="">未选</option>` + cloze.wordBank.map((w) => `<option value="${w.key}" ${picked === w.key ? "selected" : ""}>${w.key}. ${w.word}</option>`).join("");
      return `<div class="cloze-sel-box"><label for="sel-${key}">(${it.num})</label><select id="sel-${key}" data-cloze-select="${key}" data-num="${it.num}">${opts}</select></div>`;
    }).join("");

    const expHtml = showAns ? `<div style="margin-top:12px">${cloze.items.filter((it) => !wrongOnly || !itemResultFn(it.num)).map((it) => {
      const key = `${keyPrefix}${it.num}`;
      const ok = itemResultFn(it.num);
      return `<div class="exp-inline ${ok ? "ok" : "wrong"}"><b>(${it.num})</b> 你的：<code>${answers[key] || "未答"}</code> · 正确：<code>${it.answer}. ${escHtml(it.word)}</code>（${escHtml(it.pos)} ${escHtml(it.zh)}）— ${escHtml(it.explanation)}</div>`;
    }).join("") || '<p class="muted small">选词填空全部正确！</p>'}</div>` : "";

    return `
      <div class="card" id="card-cloze">
        <p class="muted small" style="margin:0 0 10px">${escHtml(cloze.title)} · ${escHtml(cloze.sourceNote)}</p>
        <div class="word-bank">${bankHtml}</div>
        <div class="cloze-passage">${parasHtml}</div>
        <div class="cloze-selects">${selectsHtml}</div>
        ${expHtml}
      </div>`;
  }

  function ttsBarHtml() {
    return `<div class="tts-bar">
      <span>🔊 <strong>朗读设置：</strong></span>
      <label>口音 <select id="ttsAccentSel"><option value="en-US" ${(store.ttsAccent || "en-US") === "en-US" ? "selected" : ""}>美音 (en-US)</option><option value="en-GB" ${store.ttsAccent === "en-GB" ? "selected" : ""}>英音 (en-GB)</option></select></label>
      <label>语速 <select id="ttsRateSel"><option value="0.85" ${Number(store.ttsRate) === 0.85 ? "selected" : ""}>0.85x</option><option value="1" ${Number(store.ttsRate || 1) === 1 ? "selected" : ""}>1.0x</option><option value="1.15" ${Number(store.ttsRate) === 1.15 ? "selected" : ""}>1.15x</option></select></label>
      <button type="button" class="btn btn-sm btn-ghost" id="btnStopTts">停止朗读</button>
    </div>`;
  }

  function bindTtsBar() {
    const acc = $("ttsAccentSel"), rate = $("ttsRateSel"), stop = $("btnStopTts");
    if (acc) acc.addEventListener("change", () => { store.ttsAccent = acc.value; saveStore(); });
    if (rate) rate.addEventListener("change", () => { store.ttsRate = Number(rate.value); saveStore(); });
    if (stop) stop.addEventListener("click", stopTts);
  }

  // ---------------------- 视图切换与首页 ----------------------
  function switchView(name) {
    stopTts();
    $("viewStart").classList.toggle("hidden", name !== "start");
    $("viewExam").classList.toggle("hidden", name !== "exam");
    $("viewPractice").classList.toggle("hidden", name !== "practice");
    if (name !== "exam") {
      stopTimer();
      $("timerBox").classList.add("hidden");
      $("btnToggleSheet").classList.add("hidden");
      $("btnSubmitTop").classList.add("hidden");
      $("modeBadge").classList.add("hidden");
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderStartView() {
    activeExam = null;
    switchView("start");
    $("headerSub").textContent = "动态组卷 · 6 大专项";
    $("poolSummary").textContent =
      `听力 ${BANK.listening.length} 段 · U1–U5 选词 · 阅读 ${BANK.reading.length} 篇 · 匹配 ${BANK.matching.length} 篇 · 作文 ${BANK.writing.length} 题`;

    const wrongCnt = Object.keys(store.wrongMap).length;
    $("practiceStatsGrid").innerHTML = `
      <div class="stat-mini"><strong>${store.examHistory.length}</strong><span>已生成卷</span></div>
      <div class="stat-mini"><strong>${store.practicedCount}</strong><span>已核对练习</span></div>
      <div class="stat-mini"><strong style="color:var(--err)">${wrongCnt}</strong><span>错题回顾</span></div>`;

    $("historyCount").textContent = `${store.examHistory.length} 套`;
    const list = $("historyList");
    if (!store.examHistory.length) {
      list.innerHTML = `<p class="muted small" style="margin:6px 0">还没有临时出过英语试卷～点击上方「🎲 临时生成一套新试卷」立即体验！</p>`;
      return;
    }
    list.innerHTML = store.examHistory.map((ex) => {
      const done = ex.phase === "finished";
      return `<div class="hist-row">
        <div class="hist-info">
          <strong>${escHtml(ex.title)}</strong>
          <span class="hist-badge${done ? " done" : ""}">${done ? `已交卷 ${ex.lastScore}/100` : "进行中"}</span>
          <div class="muted small" style="margin-top:3px">${escHtml(ex.createdAt)} · 选词来源：${escHtml(ex.clozeLabel)}</div>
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
        saveStore(); renderStartView(); showToast("已删除历史试卷");
      });
    });
    // 历史试卷记录一键打印试卷或答案
    list.querySelectorAll("[data-print-paper-hist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ex = store.examHistory.find((x) => x.id === btn.dataset.printPaperHist);
        if (ex) printEnglishExam(ex, "paper");
      });
    });
    list.querySelectorAll("[data-print-ans-hist]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ex = store.examHistory.find((x) => x.id === btn.dataset.printAnsHist);
        if (ex) printEnglishExam(ex, "answer");
      });
    });
  }

  // ---------------------- 视图 2：临时试卷考场 ----------------------
  function stopTimer() { clearInterval(timerHandle); timerHandle = null; }
  function fmtClock(sec) { const s = Math.max(0, Math.floor(sec)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }
  function updateTimerUI() {
    if (!activeExam || activeExam.phase !== "running") { $("timerBox").classList.add("hidden"); return; }
    $("timerBox").classList.remove("hidden");
    $("timerText").textContent = fmtClock(activeExam.remainingSec);
    $("timerBox").classList.toggle("urgent", activeExam.remainingSec <= 600);
  }
  function startTimer() {
    stopTimer();
    if (!activeExam || activeExam.phase !== "running") return;
    updateTimerUI();
    timerHandle = setInterval(() => {
      activeExam.remainingSec = Math.max(0, activeExam.remainingSec - 1);
      updateTimerUI();
      if (activeExam.remainingSec % 5 === 0) saveStore();
      if (activeExam.remainingSec <= 0) { stopTimer(); finishExam(true); }
    }, 1000);
  }

  function openExam(ex) {
    activeExam = ex;
    activeClozeBlank = 1;
    switchView("exam");
    $("activeTitle").textContent = ex.title;
    $("activeSub").textContent = `${ex.createdAt} · Part II 选词取自 ${ex.clozeLabel} Reading 1 · 120 分钟 / 100 分`;
    $("headerSub").textContent = ex.code;
    $("btnToggleSheet").classList.remove("hidden");
    $("modeBadge").classList.remove("hidden");
    $("modeBadge").textContent = ex.phase === "finished" ? "已交卷批改" : "限时模拟考";
    $("btnSubmitTop").classList.toggle("hidden", ex.phase === "finished");
    $("btnSubmitSheet").classList.toggle("hidden", ex.phase === "finished");
    $("btnRetakeSheet").classList.toggle("hidden", ex.phase !== "finished");
    $("chkWrongOnly").checked = false;
    renderExamContent();
    renderSheet();
    if (ex.phase === "running") startTimer(); else updateTimerUI();
  }

  function renderExamContent() {
    const ex = activeExam;
    const ev = evaluateExam(ex);
    const done = ex.phase === "finished";
    const wrongOnly = $("chkWrongOnly").checked;

    const banner = $("resultBanner");
    if (done) {
      const g = ev.total >= 90 ? "A · 优秀" : ev.total >= 80 ? "B · 良好" : ev.total >= 60 ? "C · 及格" : "D · 需冲刺";
      const cls = ev.total >= 80 ? "" : ev.total >= 60 ? " mid" : " low";
      banner.classList.remove("hidden");
      banner.innerHTML = `<div class="score-hero"><strong>${ev.total}</strong><span class="muted">/ 100 分</span><span class="grade-badge${cls}">${g}</span></div>
        <div class="breakdown-chips">${Object.values(ev.sections).map((s) => `<span class="breakdown-chip">${s.label} <b>${s.got}</b>/${s.max}</span>`).join("")}</div>`;
    } else banner.classList.add("hidden");

    const parts = [];
    // Part I 听力
    const lHtml = ex.listening.map((b) => {
      const qs = b.questions.filter((q) => !wrongOnly || !done || !ev.items[q.id].ok);
      if (!qs.length) return "";
      const scriptOpen = done && Boolean(ex.scriptShown[b.id] !== false);
      const qHtml = qs.map((q) => {
        const u = ex.answers[q.id] || "";
        const ok = ev.items[q.id].ok;
        const opts = ["A", "B", "C", "D"].map((k) => {
          const c = done ? (k === q.answer ? " opt-right" : k === u ? " opt-wrong" : "") : "";
          return `<label class="opt-label${c}"><input type="radio" name="ex-${q.id}" data-radio-qid="${q.id}" value="${k}" ${u === k ? "checked" : ""} /><span><b>${k}.</b> ${escHtml(q.options[k])}</span></label>`;
        }).join("");
        return `<div class="q-item" id="card-${q.id}"><div class="q-stem"><span class="q-num">Q${q.num}</span>${escHtml(q.stem)}</div><div class="opts-list">${opts}</div>${done ? `<div class="exp-inline ${ok ? "ok" : "wrong"}">正确 <b>${q.answer}</b>：${escHtml(q.explanation)}</div>` : ""}</div>`;
      }).join("");
      return `<div class="card">
        <div class="listen-audio-row${ttsPlayingId === b.id ? " playing" : ""}" id="audio-row-${b.id}">
          <div><strong>${escHtml(b.section)} · ${escHtml(b.title)}</strong><div class="muted small">${escHtml(b.instruction)}</div></div>
          <div style="display:flex;gap:7px">
            <button type="button" class="btn btn-sm btn-primary" data-tts-play="${b.id}">${ttsPlayingId === b.id ? "⏹ 停止朗读" : "▶ 播放录音"}</button>
            ${done ? `<button type="button" class="btn btn-sm btn-ghost" data-toggle-script="${b.id}">${scriptOpen ? "隐藏原文" : "显示原文"}</button>` : `<span class="muted small">交卷后看原文</span>`}
          </div>
        </div>
        ${scriptOpen ? `<div class="script-box">${b.script.map((ln) => `<p class="script-line"><b>${escHtml(ln.speaker)}:</b>${escHtml(ln.text)}</p>`).join("")}<hr style="border:0;border-top:1px dashed var(--border);margin:8px 0"><p class="muted small" style="margin:0">${escHtml(b.translation)}</p></div>` : ""}
        ${qHtml}
      </div>`;
    }).join("");
    if (lHtml) parts.push(`<section class="part-block"><div class="part-head"><h3>Part I · 听力理解</h3><span>10 题 × 2 分 = 20 分</span></div>${ttsBarHtml()}${lHtml}</section>`);

    // Part II 选词填空
    parts.push(`<section class="part-block"><div class="part-head"><h3>Part II · 选词填空（${escHtml(ex.cloze.unit)} 原文动态挖空）</h3><span>10 题 × 2 分 = 20 分</span></div>${renderClozeBox(ex.cloze, `${ex.id}-c`, ex.answers, done, wrongOnly, (n) => ev.items[`${ex.id}-c${n}`] && ev.items[`${ex.id}-c${n}`].ok)}</section>`);

    // Part III 仔细阅读
    const rHtml = ex.reading.map((psg) => {
      const qs = psg.questions.filter((q) => !wrongOnly || !done || !ev.items[q.id].ok);
      if (!qs.length) return "";
      const qHtml = qs.map((q) => {
        const u = ex.answers[q.id] || "";
        const ok = ev.items[q.id].ok;
        const opts = ["A", "B", "C", "D"].map((k) => {
          const c = done ? (k === q.answer ? " opt-right" : k === u ? " opt-wrong" : "") : "";
          return `<label class="opt-label${c}"><input type="radio" name="ex-${q.id}" data-radio-qid="${q.id}" value="${k}" ${u === k ? "checked" : ""} /><span><b>${k}.</b> ${escHtml(q.options[k])}</span></label>`;
        }).join("");
        return `<div class="q-item" id="card-${q.id}"><div class="q-stem"><span class="q-num">Q${q.num}</span>${escHtml(q.stem)}</div><div class="opts-list">${opts}</div>${done ? `<div class="exp-inline ${ok ? "ok" : "wrong"}">答案 <b>${q.answer}</b>：${escHtml(q.explanation)}</div>` : ""}</div>`;
      }).join("");
      return `<div class="card"><div style="margin-bottom:10px"><strong>${escHtml(psg.title)}</strong> <span class="muted small">· ${escHtml(psg.sourceTag)}</span></div><div class="split-reading"><div class="passage-pane">${psg.paragraphs.map((p) => `<p>${escHtml(p)}</p>`).join("")}</div><div class="questions-pane">${qHtml}</div></div></div>`;
    }).join("");
    if (rHtml) parts.push(`<section class="part-block"><div class="part-head"><h3>Part III · 仔细阅读（四级难度）</h3><span>3 篇 × 5 题 × 2 分 = 30 分</span></div>${rHtml}</section>`);

    // Part IV 信息匹配
    const m = ex.matching;
    const mItems = m.items.filter((it) => !wrongOnly || !done || !ev.items[it.id].ok);
    if (mItems.length) {
      const pList = m.paragraphs.map((para) => `<div class="match-para" id="mp-${m.id}-${para.key}"><button type="button" class="match-key" data-hl-para="mp-${m.id}-${para.key}">${para.key}</button><div>${escHtml(para.text)}</div></div>`).join("");
      const sList = mItems.map((it) => {
        const u = ex.answers[it.id] || "";
        const ok = ev.items[it.id].ok;
        const opts = `<option value="">选段落</option>` + m.paragraphs.map((p) => `<option value="${p.key}" ${u === p.key ? "selected" : ""}>${p.key}</option>`).join("");
        return `<div class="match-row${done ? (ok ? " row-ok" : " row-wrong") : ""}" id="card-${it.id}"><div><span class="q-num">${it.num}</span>${escHtml(it.statement)}</div><div class="match-controls"><select data-match-id="${it.id}">${opts}</select>${u ? `<button type="button" class="btn btn-sm btn-ghost" data-jump-para="mp-${m.id}-${u}">定位 ${u} 段</button>` : ""}</div>${done ? `<div class="exp-inline ${ok ? "ok" : "wrong"}">正确 <b>${it.answer}</b>：${escHtml(it.explanation)}</div>` : ""}</div>`;
      }).join("");
      parts.push(`<section class="part-block"><div class="part-head"><h3>Part IV · 信息匹配（10 段）</h3><span>10 题 × 1.5 分 = 15 分</span></div><div class="card"><div style="margin-bottom:10px"><strong>${escHtml(m.title)}</strong> <span class="muted small">· ${escHtml(m.sourceTag)}</span></div><div class="split-reading"><div class="passage-pane">${pList}</div><div class="questions-pane">${sList}</div></div></div></section>`);
    }

    // Part V 作文
    if (!wrongOnly || !done) {
      const w = ex.writing;
      const stats = analyzeEssay(ex.essay);
      const rubricRows = w.rubric.map((r, ri) => {
        const val = Number((ex.rubricScores && ex.rubricScores[ri]) || 0);
        return `<div class="rubric-row"><div><b>${escHtml(r.name)}</b><div class="muted small">${escHtml(r.desc)}</div></div><input type="range" min="0" max="${r.max}" step="0.5" value="${val}" data-rubric-idx="${ri}" /><span><b>${val}</b> / ${r.max}</span></div>`;
      }).join("");
      parts.push(`<section class="part-block"><div class="part-head"><h3>${escHtml(w.title)}</h3><span>${escHtml(w.unitTag)}</span></div><div class="card" id="card-writing">
        <div class="essay-prompt">${escHtml(w.prompt)}</div>
        <textarea class="essay-area" id="essayInput" placeholder="Start writing here... (120–180 words)">${escHtml(ex.essay || "")}</textarea>
        <div class="word-meter"><span>词数：<span id="wcText" class="word-count-badge ${stats.wc >= 120 && stats.wc <= 180 ? "ok" : "warn"}">${stats.wc}</span> / 120–180</span><progress id="wcProgress" max="100" value="${Math.min(100, Math.round(stats.wc / 1.8))}"></progress><span class="muted small">段落：<b id="paraText">${stats.paras}</b></span></div>
        ${done ? `<div class="essay-check-box"><strong>作文自动体检：</strong>词数 <b>${stats.wc}</b>（${stats.wc >= 120 && stats.wc <= 180 ? "达标 ✅" : "建议调整至 120–180 词"}） · 段落 <b>${stats.paras}</b> · 衔接词：${stats.transitions.length ? stats.transitions.map((t) => `<code>${t}</code>`).join(" ") : "暂无"}<div class="rubric-grid">${rubricRows}</div><details open><summary style="cursor:pointer;font-weight:700;color:var(--brand)">高分参考范文（${countWords(w.sampleEssay)} 词）</summary><div class="sample-essay" style="margin-top:8px">${escHtml(w.sampleEssay)}</div><ul class="small" style="margin:8px 0 0;padding-left:18px">${w.keyPhrases.map((k) => `<li>${escHtml(k)}</li>`).join("")}</ul></details></div>` : ""}
      </div></section>`);
    }

    $("examContent").innerHTML = parts.join("");
    bindTtsBar();
    bindCommonEvents($("examContent"), ex.listening, ex.answers, () => { saveStore(); renderExamContent(); renderSheet(); }, () => { saveStore(); renderSheet(); });
    $("examContent").querySelectorAll("[data-toggle-script]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bid = btn.dataset.toggleScript;
        ex.scriptShown[bid] = ex.scriptShown[bid] === false;
        saveStore(); renderExamContent();
      });
    });
    const essay = $("essayInput");
    if (essay) essay.addEventListener("input", () => {
      ex.essay = essay.value;
      const info = analyzeEssay(ex.essay);
      $("wcText").textContent = String(info.wc);
      $("wcText").className = `word-count-badge ${info.wc >= 120 && info.wc <= 180 ? "ok" : "warn"}`;
      $("wcProgress").value = Math.min(100, Math.round(info.wc / 1.8));
      $("paraText").textContent = String(info.paras);
      saveStore(); renderSheet();
    });
    $("examContent").querySelectorAll("[data-rubric-idx]").forEach((sl) => {
      sl.addEventListener("input", () => {
        ex.rubricScores[Number(sl.dataset.rubricIdx)] = Number(sl.value);
        sl.nextElementSibling.innerHTML = `<b>${sl.value}</b> / ${sl.max}`;
        const ev2 = evaluateExam(ex);
        ex.lastScore = ev2.total;
        // 同步刷新顶部总分、等级徽章与作文分项得分芯片
        const pct2 = ev2.total;
        const grade2 = pct2 >= 90 ? "A · 优秀" : pct2 >= 80 ? "B · 良好" : pct2 >= 60 ? "C · 及格" : "D · 需冲刺";
        const gCls2 = pct2 >= 80 ? "" : pct2 >= 60 ? " mid" : " low";
        const banner = $("resultBanner");
        const st = banner.querySelector("strong");
        if (st) st.textContent = String(ev2.total);
        const gb = banner.querySelector(".grade-badge");
        if (gb) {
          gb.textContent = grade2;
          gb.className = `grade-badge${gCls2}`;
        }
        banner.querySelectorAll(".breakdown-chip").forEach((chip) => {
          if (chip.textContent.includes("作文")) {
            chip.innerHTML = `作文(自评) <b>${ev2.sections.writing.got}</b>/${ev2.sections.writing.max}`;
          }
        });
        saveStore();
      });
    });
  }

  function renderSheet() {
    if (!activeExam) return;
    const ex = activeExam, ev = evaluateExam(ex);
    const groups = [
      { title: "Part I 听力", items: ex.listening.flatMap((b) => b.questions.map((q) => ({ id: q.id, lbl: q.num, jump: `card-${q.id}`, ans: Boolean(ex.answers[q.id]) }))) },
      { title: "Part II 选词", items: ex.cloze.items.map((it) => ({ id: `${ex.id}-c${it.num}`, lbl: it.num, jump: "card-cloze", ans: Boolean(ex.answers[`${ex.id}-c${it.num}`]) })) },
      { title: "Part III 阅读", items: ex.reading.flatMap((p, pi) => p.questions.map((q) => ({ id: q.id, lbl: `${pi + 1}-${q.num}`, jump: `card-${q.id}`, ans: Boolean(ex.answers[q.id]) }))) },
      { title: "Part IV 匹配", items: ex.matching.items.map((it) => ({ id: it.id, lbl: it.num, jump: `card-${it.id}`, ans: Boolean(ex.answers[it.id]) })) },
      { title: "Part V 作文", items: [{ id: "writing", lbl: "写", jump: "card-writing", ans: countWords(ex.essay) >= 20 }] },
    ];
    let total = 0, done = 0;
    $("sheetGroups").innerHTML = groups.map((g) => {
      const dots = g.items.map((it) => {
        total++; if (it.ans) done++;
        const cls = ["sheet-num"];
        if (ex.phase === "finished" && ev.items[it.id]) cls.push(ev.items[it.id].ok ? "right" : "wrong");
        else if (it.ans) cls.push("answered");
        return `<button type="button" class="${cls.join(" ")}" data-jump="${it.jump}">${it.lbl}</button>`;
      }).join("");
      return `<div><div class="sheet-group-title">${g.title}</div><div class="sheet-dots">${dots}</div></div>`;
    }).join("");
    $("sheetProgressText").textContent = `${done} / ${total}`;
    $("sheetProgressBar").value = total ? Math.round((done / total) * 100) : 0;
    $("sheetGroups").querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => { const el = document.getElementById(btn.dataset.jump); if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); $("sheetAside").classList.remove("open"); } });
    });
  }

  function finishExam(auto) {
    if (!activeExam) return;
    stopTimer(); stopTts();
    const ex = activeExam;
    ex.phase = "finished";
    const ev = evaluateExam(ex);
    ex.lastScore = ev.total;
    // 将做错的听力/阅读/匹配题自动收入错题回顾本
    ex.listening.forEach((b) => b.questions.forEach((q) => {
      if (ex.answers[q.id] !== q.answer) store.wrongMap[q.id] = { kind: "听力", title: b.title, stem: q.stem, options: q.options, userAns: ex.answers[q.id] || "未答", correctAns: q.answer, explanation: q.explanation };
      else delete store.wrongMap[q.id];
    }));
    ex.reading.forEach((p) => p.questions.forEach((q) => {
      if (ex.answers[q.id] !== q.answer) store.wrongMap[q.id] = { kind: "仔细阅读", title: p.title, stem: q.stem, options: q.options, userAns: ex.answers[q.id] || "未答", correctAns: q.answer, explanation: q.explanation };
      else delete store.wrongMap[q.id];
    }));
    ex.matching.items.forEach((it) => {
      if (ex.answers[it.id] !== it.answer) store.wrongMap[it.id] = { kind: "信息匹配", title: ex.matching.title, stem: it.statement, userAns: ex.answers[it.id] || "未答", correctAns: it.answer, explanation: it.explanation };
      else delete store.wrongMap[it.id];
    });
    saveStore();
    openExam(ex);
    showToast(auto ? "时间到，已自动交卷！" : `交卷完成！客观+自评 ${ev.total}/100 分，错题已收录`);
  }

  // ---------------------- 视图 3：自由练习 6 大专项大厅 ----------------------
  function openPracticeTab(tab) {
    activeTab = tab || "cloze";
    switchView("practice");
    $("headerSub").textContent = "自由练习大厅（6 大专项 · 不限时）";
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === activeTab));
    renderPracticeTab();
  }

  function renderPracticeTab() {
    stopTts();
    const box = $("practiceBody");

    if (activeTab === "cloze") {
      const unitObj = BANK.clozeUnits[practicePick.cloze];
      if (!practiceClozeInst[unitObj.id]) practiceClozeInst[unitObj.id] = buildDynamicCloze(unitObj, true);
      const cloze = practiceClozeInst[unitObj.id];
      const prefix = `pr-${unitObj.id}-`;
      const show = Boolean(practiceRevealed[`cloze-${unitObj.id}`]);
      const pills = BANK.clozeUnits.map((u, i) => `<button type="button" class="pill-btn${i === practicePick.cloze ? " active" : ""}" data-pick-unit="${i}">${escHtml(u.unit)}</button>`).join("");
      box.innerHTML = `
        <div class="exam-toolbar">
          <div class="picker-pills" style="margin:0">${pills}</div>
          <div class="toolbar-controls">
            <button type="button" class="btn btn-sm btn-primary" id="btnReblankUnit">🎲 换一组挖空重练</button>
            <button type="button" class="btn btn-sm btn-ghost" id="btnRevealCloze">${show ? "隐藏解析" : "核对解析"}</button>
          </div>
        </div>
        ${renderClozeBox(cloze, prefix, practiceAnswers, show, false, (n) => practiceAnswers[`${prefix}${n}`] === cloze.items[n - 1].answer)}`;
      box.querySelectorAll("[data-pick-unit]").forEach((b) => b.addEventListener("click", () => { practicePick.cloze = Number(b.dataset.pickUnit); activeClozeBlank = 1; renderPracticeTab(); }));
      $("btnReblankUnit").addEventListener("click", () => {
        practiceClozeInst[unitObj.id] = buildDynamicCloze(unitObj, true);
        Object.keys(practiceAnswers).filter((k) => k.startsWith(prefix)).forEach((k) => delete practiceAnswers[k]);
        delete practiceRevealed[`cloze-${unitObj.id}`];
        activeClozeBlank = 1;
        renderPracticeTab();
        showToast(`已为 ${unitObj.unit} 重新随机挖空 10 处并洗牌词库！`);
      });
      $("btnRevealCloze").addEventListener("click", () => {
        practiceRevealed[`cloze-${unitObj.id}`] = !show;
        if (!show) store.practicedCount += 1;
        saveStore(); renderPracticeTab();
      });
      bindCommonEvents(box, [], practiceAnswers, renderPracticeTab, () => {});
      return;
    }

    if (activeTab === "listening") {
      const b = BANK.listening[practicePick.listening];
      const pills = BANK.listening.map((item, i) => `<button type="button" class="pill-btn${i === practicePick.listening ? " active" : ""}" data-pick-l="${i}">${item.kind.startsWith("conv") ? "对话" : "短文"} ${i + 1}</button>`).join("");
      const sOpen = Boolean(practiceScriptOpen[b.id]);
      const qHtml = b.questions.map((q) => {
        const u = practiceAnswers[q.id] || "";
        const qShow = Boolean(practiceRevealed[q.id]);
        const ok = u === q.answer;
        const opts = ["A", "B", "C", "D"].map((k) => `<label class="opt-label${qShow ? (k === q.answer ? " opt-right" : k === u ? " opt-wrong" : "") : ""}"><input type="radio" name="pr-${q.id}" data-radio-qid="${q.id}" value="${k}" ${u === k ? "checked" : ""} /><span><b>${k}.</b> ${escHtml(q.options[k])}</span></label>`).join("");
        return `<div class="q-item"><div class="q-stem"><span class="q-num">Q${q.num}</span>${escHtml(q.stem)} <button type="button" class="btn btn-sm btn-ghost" style="float:right;padding:2px 8px;font-size:12px" data-reveal="${q.id}">${qShow ? "隐藏" : "解析"}</button></div><div class="opts-list">${opts}</div>${qShow ? `<div class="exp-inline ${ok ? "ok" : "wrong"}">正确 <b>${q.answer}</b>：${escHtml(q.explanation)}</div>` : ""}</div>`;
      }).join("");
      box.innerHTML = `<div class="picker-pills">${pills}</div>${ttsBarHtml()}<div class="card"><div class="listen-audio-row${ttsPlayingId === b.id ? " playing" : ""}" id="audio-row-${b.id}"><div><strong>${escHtml(b.title)}</strong><div class="muted small">${escHtml(b.instruction)}</div></div><div style="display:flex;gap:7px"><button type="button" class="btn btn-sm btn-primary" data-tts-play="${b.id}">▶ 播放录音</button><button type="button" class="btn btn-sm btn-ghost" id="btnTogglePrScript">${sOpen ? "隐藏原文" : "显示原文/译文"}</button></div></div>${sOpen ? `<div class="script-box">${b.script.map((ln) => `<p class="script-line"><b>${escHtml(ln.speaker)}:</b>${escHtml(ln.text)}</p>`).join("")}<hr style="border:0;border-top:1px dashed var(--border);margin:8px 0"><p class="muted small" style="margin:0">${escHtml(b.translation)}</p></div>` : ""}${qHtml}</div>`;
      bindTtsBar();
      box.querySelectorAll("[data-pick-l]").forEach((btn) => btn.addEventListener("click", () => { practicePick.listening = Number(btn.dataset.pickL); renderPracticeTab(); }));
      $("btnTogglePrScript").addEventListener("click", () => { practiceScriptOpen[b.id] = !sOpen; renderPracticeTab(); });
      bindCommonEvents(box, BANK.listening, practiceAnswers, renderPracticeTab, () => {});
      return;
    }

    if (activeTab === "reading") {
      const psg = BANK.reading[practicePick.reading];
      const pills = BANK.reading.map((item, i) => `<button type="button" class="pill-btn${i === practicePick.reading ? " active" : ""}" data-pick-r="${i}">阅读 ${i + 1}</button>`).join("");
      const qHtml = psg.questions.map((q) => {
        const u = practiceAnswers[q.id] || "";
        const qShow = Boolean(practiceRevealed[q.id]);
        const ok = u === q.answer;
        const opts = ["A", "B", "C", "D"].map((k) => `<label class="opt-label${qShow ? (k === q.answer ? " opt-right" : k === u ? " opt-wrong" : "") : ""}"><input type="radio" name="pr-${q.id}" data-radio-qid="${q.id}" value="${k}" ${u === k ? "checked" : ""} /><span><b>${k}.</b> ${escHtml(q.options[k])}</span></label>`).join("");
        return `<div class="q-item"><div class="q-stem"><span class="q-num">Q${q.num}</span>${escHtml(q.stem)} <button type="button" class="btn btn-sm btn-ghost" style="float:right;padding:2px 8px;font-size:12px" data-reveal="${q.id}">${qShow ? "隐藏" : "解析"}</button></div><div class="opts-list">${opts}</div>${qShow ? `<div class="exp-inline ${ok ? "ok" : "wrong"}">正确 <b>${q.answer}</b>：${escHtml(q.explanation)}</div>` : ""}</div>`;
      }).join("");
      box.innerHTML = `<div class="picker-pills">${pills}</div><div class="card"><div style="margin-bottom:10px"><strong>${escHtml(psg.title)}</strong> <span class="muted small">· ${escHtml(psg.sourceTag)}</span></div><div class="split-reading"><div class="passage-pane">${psg.paragraphs.map((p) => `<p>${escHtml(p)}</p>`).join("")}</div><div class="questions-pane">${qHtml}</div></div></div>`;
      box.querySelectorAll("[data-pick-r]").forEach((btn) => btn.addEventListener("click", () => { practicePick.reading = Number(btn.dataset.pickR); renderPracticeTab(); }));
      bindCommonEvents(box, [], practiceAnswers, renderPracticeTab, () => {});
      return;
    }

    if (activeTab === "matching") {
      const m = BANK.matching[practicePick.matching];
      if (!practiceMatchOrder[m.id]) practiceMatchOrder[m.id] = m.items.map((_, i) => i);
      const pills = BANK.matching.map((item, i) => `<button type="button" class="pill-btn${i === practicePick.matching ? " active" : ""}" data-pick-m="${i}">匹配 ${i + 1}</button>`).join("");
      const pList = m.paragraphs.map((p) => `<div class="match-para" id="mp-pr-${p.key}"><button type="button" class="match-key" data-hl-para="mp-pr-${p.key}">${p.key}</button><div>${escHtml(p.text)}</div></div>`).join("");
      const sList = practiceMatchOrder[m.id].map((origIdx, showIdx) => {
        const it = m.items[origIdx];
        const u = practiceAnswers[it.id] || "";
        const mShow = Boolean(practiceRevealed[it.id]);
        const ok = u === it.answer;
        const opts = `<option value="">选段落</option>` + m.paragraphs.map((p) => `<option value="${p.key}" ${u === p.key ? "selected" : ""}>${p.key}</option>`).join("");
        return `<div class="match-row${mShow ? (ok ? " row-ok" : " row-wrong") : ""}"><div><span class="q-num">${showIdx + 1}</span>${escHtml(it.statement)}</div><div class="match-controls"><select data-match-id="${it.id}">${opts}</select>${u ? `<button type="button" class="btn btn-sm btn-ghost" data-jump-para="mp-pr-${u}">定位 ${u}</button>` : ""}<button type="button" class="btn btn-sm btn-ghost" data-reveal="${it.id}">${mShow ? "隐藏" : "解析"}</button></div>${mShow ? `<div class="exp-inline ${ok ? "ok" : "wrong"}">正确 <b>${it.answer}</b>：${escHtml(it.explanation)}</div>` : ""}</div>`;
      }).join("");
      box.innerHTML = `<div class="exam-toolbar"><div class="picker-pills" style="margin:0">${pills}</div><button type="button" class="btn btn-sm btn-primary" id="btnShuffleMatch">🔀 打乱题序重练</button></div><div class="card"><div style="margin-bottom:10px"><strong>${escHtml(m.title)}</strong> <span class="muted small">· ${escHtml(m.sourceTag)}</span></div><div class="split-reading"><div class="passage-pane">${pList}</div><div class="questions-pane">${sList}</div></div></div>`;
      box.querySelectorAll("[data-pick-m]").forEach((btn) => btn.addEventListener("click", () => { practicePick.matching = Number(btn.dataset.pickM); renderPracticeTab(); }));
      $("btnShuffleMatch").addEventListener("click", () => { practiceMatchOrder[m.id] = shuffle(m.items.map((_, i) => i)); renderPracticeTab(); showToast("已打乱 10 道陈述句顺序！"); });
      bindCommonEvents(box, [], practiceAnswers, renderPracticeTab, () => {});
      return;
    }

    if (activeTab === "writing") {
      const w = BANK.writing[practicePick.writing];
      // 从 unitTag 提取真实的单元标签，避免硬编码序号导致 Unit 2 / Unit 3 标反
      const pills = BANK.writing.map((item, i) => {
        const m = String(item.unitTag || "").match(/Unit\s*\d+(?:\s*&\s*Unit\s*\d+)?/i);
        const lbl = m ? m[0].replace(/\s*&\s*/g, " & ").replace(/Unit\s+/gi, "Unit ") : `作文 ${i + 1}`;
        return `<button type="button" class="pill-btn${i === practicePick.writing ? " active" : ""}" data-pick-w="${i}">${escHtml(lbl)}</button>`;
      }).join("");
      const text = practiceEssays[w.id] || "";
      const stats = analyzeEssay(text);
      const show = Boolean(practiceRevealed[w.id]);
      const rub = practiceRubrics[w.id] || [0, 0, 0, 0];
      box.innerHTML = `<div class="picker-pills">${pills}</div><div class="card">
        <div class="essay-prompt"><strong>${escHtml(w.unitTag)}</strong>\n${escHtml(w.prompt)}</div>
        <textarea class="essay-area" id="prEssayInput" placeholder="Start writing here... (120–180 words)">${escHtml(text)}</textarea>
        <div class="word-meter"><span>词数：<span id="prWc" class="word-count-badge ${stats.wc >= 120 && stats.wc <= 180 ? "ok" : "warn"}">${stats.wc}</span> / 120–180</span><progress id="prWcProg" max="100" value="${Math.min(100, Math.round(stats.wc / 1.8))}"></progress><span class="muted small">段落：<b id="prPara">${stats.paras}</b></span><button type="button" class="btn btn-sm btn-primary" id="btnRevealEssay">${show ? "隐藏范文与体检" : "作文体检与范文"}</button></div>
        ${show ? `<div class="essay-check-box"><strong>自动体检：</strong>词数 <b>${stats.wc}</b> · 段落 <b>${stats.paras}</b> · 衔接词：${stats.transitions.length ? stats.transitions.map((t) => `<code>${t}</code>`).join(" ") : "暂无"}<div class="rubric-grid">${w.rubric.map((r, ri) => `<div class="rubric-row"><div><b>${escHtml(r.name)}</b><div class="muted small">${escHtml(r.desc)}</div></div><input type="range" min="0" max="${r.max}" step="0.5" value="${rub[ri]}" data-pr-rubric="${ri}" /><span><b>${rub[ri]}</b> / ${r.max}</span></div>`).join("")}</div><details open><summary style="cursor:pointer;font-weight:700;color:var(--brand)">高分参考范文（${countWords(w.sampleEssay)} 词）</summary><div class="sample-essay" style="margin-top:8px">${escHtml(w.sampleEssay)}</div><ul class="small" style="margin:8px 0 0;padding-left:18px">${w.keyPhrases.map((k) => `<li>${escHtml(k)}</li>`).join("")}</ul></details></div>` : ""}
      </div>`;
      box.querySelectorAll("[data-pick-w]").forEach((btn) => btn.addEventListener("click", () => { practicePick.writing = Number(btn.dataset.pickW); renderPracticeTab(); }));
      $("prEssayInput").addEventListener("input", (e) => {
        practiceEssays[w.id] = e.target.value;
        const info = analyzeEssay(e.target.value);
        $("prWc").textContent = String(info.wc);
        $("prWc").className = `word-count-badge ${info.wc >= 120 && info.wc <= 180 ? "ok" : "warn"}`;
        $("prWcProg").value = Math.min(100, Math.round(info.wc / 1.8));
        $("prPara").textContent = String(info.paras);
      });
      $("btnRevealEssay").addEventListener("click", () => { practiceRevealed[w.id] = !show; renderPracticeTab(); });
      box.querySelectorAll("[data-pr-rubric]").forEach((sl) => sl.addEventListener("input", () => {
        practiceRubrics[w.id] = practiceRubrics[w.id] || [0, 0, 0, 0];
        practiceRubrics[w.id][Number(sl.dataset.prRubric)] = Number(sl.value);
        sl.nextElementSibling.innerHTML = `<b>${sl.value}</b> / ${sl.max}`;
      }));
      return;
    }

    // 错题回顾本
    const wrongs = Object.entries(store.wrongMap);
    if (!wrongs.length) {
      box.innerHTML = `<div class="card" style="text-align:center;padding:42px"><p class="muted">错题本目前干干净净～先生成一套临时模拟卷或去专项刷题吧！</p></div>`;
      return;
    }
    box.innerHTML = wrongs.map(([qid, w]) => {
      // 若记录了洗牌后的选项快照，一并显示选项文字，避免只看到字母 A/D 不知所云
      const userTxt = w.options && w.options[w.userAns] ? `${w.userAns}. ${w.options[w.userAns]}` : w.userAns;
      const rightTxt = w.options && w.options[w.correctAns] ? `${w.correctAns}. ${w.options[w.correctAns]}` : w.correctAns;
      const optsPreview = w.options
        ? `<div class="muted small" style="margin:6px 0 8px;display:grid;gap:2px">${Object.entries(w.options).map(([k, v]) => `<div><b>${escHtml(k)}.</b> ${escHtml(v)}</div>`).join("")}</div>`
        : "";
      return `<div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
        <span class="mode-pill">${escHtml(w.kind)} · ${escHtml(w.title)}</span>
        <button type="button" class="btn btn-sm btn-ghost" data-clear-wrong="${qid}">移出错题本</button>
      </div>
      <div class="q-stem">${escHtml(w.stem)}</div>
      ${optsPreview}
      <div class="exp-inline wrong">上次作答：<code>${escHtml(userTxt)}</code> · 正确答案：<code>${escHtml(rightTxt)}</code> — ${escHtml(w.explanation)}</div>
    </div>`;
    }).join("");
    box.querySelectorAll("[data-clear-wrong]").forEach((b) => b.addEventListener("click", () => {
      delete store.wrongMap[b.dataset.clearWrong];
      saveStore(); renderPracticeTab(); showToast("已移出错题本");
    }));
  }

  function bindCommonEvents(container, listeningList, answers, onRerender, onSilent) {
    container.querySelectorAll("[data-tts-play]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const blk = listeningList.find((x) => x.id === btn.dataset.ttsPlay);
        if (blk) playListeningBlock(blk);
      });
    });
    container.querySelectorAll("[data-radio-qid]").forEach((el) => {
      el.addEventListener("change", () => {
        answers[el.dataset.radioQid] = el.value;
        onSilent();
        if (activeExam && activeExam.phase === "finished") onRerender();
        else if (!activeExam && practiceRevealed[el.dataset.radioQid]) onRerender();
      });
    });
    container.querySelectorAll("[data-activate-blank]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeClozeBlank = Number(btn.dataset.activateBlank);
        container.querySelectorAll("[data-activate-blank]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });
    container.querySelectorAll("[data-pick-word]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.prefix;
        answers[`${p}${activeClozeBlank}`] = btn.dataset.pickWord;
        for (let i = 1; i <= 10; i++) {
          const nxt = ((activeClozeBlank + i - 1) % 10) + 1;
          if (!answers[`${p}${nxt}`]) { activeClozeBlank = nxt; break; }
        }
        onRerender();
      });
    });
    container.querySelectorAll("[data-cloze-select]").forEach((sel) => {
      sel.addEventListener("change", () => {
        answers[sel.dataset.clozeSelect] = sel.value;
        activeClozeBlank = Number(sel.dataset.num);
        onRerender();
      });
    });
    container.querySelectorAll("[data-match-id]").forEach((sel) => {
      sel.addEventListener("change", () => { answers[sel.dataset.matchId] = sel.value; onRerender(); });
    });
    container.querySelectorAll("[data-hl-para]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const el = document.getElementById(btn.dataset.hlPara);
        if (!el) return;
        const was = el.classList.contains("hl");
        container.querySelectorAll(".match-para.hl").forEach((x) => x.classList.remove("hl"));
        if (!was) el.classList.add("hl");
      });
    });
    container.querySelectorAll("[data-jump-para]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const el = document.getElementById(btn.dataset.jumpPara);
        if (!el) return;
        container.querySelectorAll(".match-para.hl").forEach((x) => x.classList.remove("hl"));
        el.classList.add("hl");
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
    container.querySelectorAll("[data-reveal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.reveal;
        practiceRevealed[id] = !practiceRevealed[id];
        if (practiceRevealed[id]) store.practicedCount += 1;
        saveStore(); onRerender();
      });
    });
  }

  // ---------------------- 全局事件 ----------------------
  function launchNewPaper() {
    const exam = generateNewPaper({
      strategy: $("cfgStrategy").value,
      clozeUnit: $("cfgClozeUnit").value,
      dynamicReblank: $("cfgDynamicReblank").checked,
      shuffleOpts: $("cfgShuffleOpts").checked,
    });
    openExam(exam);
    showToast(`已现场生成全新英语试卷 #${exam.code}（${exam.clozeLabel} 动态挖空）！`);
  }

  $("btnGoHome").addEventListener("click", renderStartView);
  $("btnTopPractice").addEventListener("click", () => openPracticeTab("cloze"));
  $("btnGeneratePaper").addEventListener("click", launchNewPaper);
  $("btnNewFromExam").addEventListener("click", launchNewPaper);
  document.querySelectorAll("[data-open-tab]").forEach((b) => b.addEventListener("click", () => openPracticeTab(b.dataset.openTab)));
  document.querySelectorAll(".tab-btn").forEach((b) => b.addEventListener("click", () => openPracticeTab(b.dataset.tab)));

  $("chkWrongOnly").addEventListener("change", renderExamContent);
  $("btnToggleSheet").addEventListener("click", () => {
    const open = $("sheetAside").classList.toggle("open");
    $("btnToggleSheet").setAttribute("aria-expanded", String(open));
  });
  $("btnCloseSheet").addEventListener("click", () => {
    $("sheetAside").classList.remove("open");
    $("btnToggleSheet").setAttribute("aria-expanded", "false");
  });

  // ---------------------- 英语笔试打印试卷 / 打印答案 ----------------------
  function printEnglishExam(ex, mode) {
    if (!ex || !window.EXAM_PRINT) {
      showToast("打印模块未加载，请刷新页面重试");
      return;
    }
    const isAns = mode === "answer";
    const parts = [];

    // 答案模式顶部先输出 45 道客观题答案速查总表
    if (isAns) {
      const cells = [];
      (ex.listening || []).forEach((b) => b.questions.forEach((q) => cells.push(`<div class="p-ans-cell"><b>听${q.num}.</b> ${escHtml(q.answer)}</div>`)));
      (ex.cloze && ex.cloze.items || []).forEach((it) => cells.push(`<div class="p-ans-cell"><b>选${it.num}.</b> ${escHtml(it.answer)}</div>`));
      (ex.reading || []).forEach((p, pi) => p.questions.forEach((q) => cells.push(`<div class="p-ans-cell"><b>阅${pi + 1}-${q.num}.</b> ${escHtml(q.answer)}</div>`)));
      (ex.matching && ex.matching.items || []).forEach((it) => cells.push(`<div class="p-ans-cell"><b>匹${it.num}.</b> ${escHtml(it.answer)}</div>`));
      if (cells.length) {
        parts.push(`<div class="p-ans-grid-wrap"><div class="p-ans-grid-title">客观题答案速查表（共 ${cells.length} 题）</div><div class="p-ans-grid">${cells.join("")}</div></div>`);
      }
    }

    // Part I 听力理解（试卷模式不输出原文防泄题）
    parts.push(`<div class="p-sec-title">Part I · Listening Comprehension（10 题 × 2 分 = 20 分）</div>`);
    (ex.listening || []).forEach((b) => {
      parts.push(`<div class="p-q-flow"><p class="p-stem"><b>${escHtml(b.section)} · ${escHtml(b.title)}</b>（${escHtml(b.instruction || "")}）</p>`);
      if (isAns) {
        const scriptLines = (b.script || []).map((ln) => `<div><b>${escHtml(ln.speaker)}:</b> ${escHtml(ln.text)}</div>`).join("");
        parts.push(`<div class="p-ans-box"><div class="p-ans-key">听力原文：</div>${scriptLines}<div class="p-note"><b>译文：</b>${escHtml(b.translation || "")}</div></div>`);
      }
      b.questions.forEach((q) => {
        const opts = ["A", "B", "C", "D"].map((k) => `<div class="p-opt"><b>${k}.</b> ${escHtml(q.options[k])}</div>`).join("");
        if (!isAns) {
          parts.push(`<div class="p-q"><p class="p-stem"><b class="p-no">Q${q.num}.</b>${escHtml(q.stem)}</p><div class="p-opts-2">${opts}</div></div>`);
        } else {
          parts.push(`<div class="p-q"><p class="p-stem"><b class="p-no">Q${q.num}.</b>${escHtml(q.stem)}</p><div class="p-ans-box"><div class="p-ans-key">答案：${escHtml(q.answer)}</div><div>解析：${escHtml(q.explanation || "")}</div></div></div>`);
        }
      });
      parts.push(`</div>`);
    });

    // Part II 选词填空（试卷模式展示 A-O 词库 + 带编号空位原文）
    if (ex.cloze) {
      const cl = ex.cloze;
      parts.push(`<div class="p-sec-title">Part II · Banked Cloze（${escHtml(cl.unit)}，10 题 × 2 分 = 20 分）</div>`);
      if (!isAns) {
        const bankHtml = (cl.wordBank || []).map((w) => `<div><b>${escHtml(w.key)}.</b> ${escHtml(w.word)} <span style="color:#555">${escHtml(w.pos)}</span></div>`).join("");
        const passageHtml = String(cl.template || "")
          .split("\n\n")
          .map((para) => `<p>${escHtml(para).replace(/\[\[BLANK_(\d+)\]\]/g, "<b> ($1) ________ </b>")}</p>`)
          .join("");
        parts.push(`<div class="p-q-flow"><div class="p-wordbank">${bankHtml}</div><div class="p-passage">${passageHtml}</div></div>`);
      } else {
        const itemsHtml = (cl.items || []).map((it) => `<div class="p-step"><b>(${it.num}) ${escHtml(it.answer)}. ${escHtml(it.word)}</b>（${escHtml(it.pos)} ${escHtml(it.zh)}）— ${escHtml(it.explanation || "")}</div>`).join("");
        parts.push(`<div class="p-q-flow"><div class="p-ans-box"><div class="p-ans-key">选词填空详解（${escHtml(cl.title)}）：</div>${itemsHtml}</div></div>`);
      }
    }

    // Part III 仔细阅读
    parts.push(`<div class="p-sec-title">Part III · Reading Comprehension（3 篇 × 5 题 × 2 分 = 30 分）</div>`);
    (ex.reading || []).forEach((psg, pi) => {
      parts.push(`<div class="p-q-flow"><p class="p-stem"><b>Passage ${pi + 1}: ${escHtml(psg.title)}</b></p>`);
      if (!isAns) {
        const paras = (psg.paragraphs || []).map((p) => `<p>${escHtml(p)}</p>`).join("");
        parts.push(`<div class="p-passage">${paras}</div>`);
      }
      psg.questions.forEach((q) => {
        if (!isAns) {
          const opts = ["A", "B", "C", "D"].map((k) => `<div class="p-opt"><b>${k}.</b> ${escHtml(q.options[k])}</div>`).join("");
          parts.push(`<div class="p-q"><p class="p-stem"><b class="p-no">${pi + 1}-${q.num}.</b>${escHtml(q.stem)}</p><div class="p-opts">${opts}</div></div>`);
        } else {
          parts.push(`<div class="p-q"><p class="p-stem"><b class="p-no">${pi + 1}-${q.num}.</b>${escHtml(q.stem)}</p><div class="p-ans-box"><div class="p-ans-key">答案：${escHtml(q.answer)}</div><div>解析：${escHtml(q.explanation || "")}</div></div></div>`);
        }
      });
      parts.push(`</div>`);
    });

    // Part IV 信息匹配
    if (ex.matching) {
      const m = ex.matching;
      parts.push(`<div class="p-sec-title">Part IV · Information Matching（10 题 × 1.5 分 = 15 分）</div>`);
      parts.push(`<div class="p-q-flow"><p class="p-stem"><b>${escHtml(m.title)}</b></p>`);
      if (!isAns) {
        const paras = (m.paragraphs || []).map((p) => `<p><b>${escHtml(p.key)}.</b> ${escHtml(p.text)}</p>`).join("");
        const stmts = (m.items || []).map((it) => `<div class="p-q"><p class="p-stem">（　　）<b class="p-no">${it.num}.</b>${escHtml(it.statement)}</p></div>`).join("");
        parts.push(`<div class="p-passage">${paras}</div>${stmts}`);
      } else {
        const rows = (m.items || []).map((it) => `<div class="p-step"><b>${it.num}. 答案 ${escHtml(it.answer)}</b> — ${escHtml(it.explanation || "")}</div>`).join("");
        parts.push(`<div class="p-ans-box">${rows}</div>`);
      }
      parts.push(`</div>`);
    }

    // Part V 写作
    if (ex.writing) {
      const w = ex.writing;
      parts.push(`<div class="p-sec-title">Part V · Writing（15 分，120–180 words）</div>`);
      parts.push(`<div class="p-q-flow"><p class="p-stem"><b>${escHtml(w.title)}</b></p><div class="p-passage"><p>${escHtml(w.prompt)}</p></div>`);
      if (!isAns) {
        const lines = Array.from({ length: 12 }, () => `<div class="p-line"></div>`).join("");
        parts.push(`<div class="p-lines">${lines}</div>`);
      } else {
        const rubrics = (w.rubric || []).map((r) => `<li><b>${escHtml(r.name)}（${r.max}分）：</b>${escHtml(r.desc)}</li>`).join("");
        const phrases = (w.keyPhrases || []).map((k) => `<li>${escHtml(k)}</li>`).join("");
        parts.push(`<div class="p-ans-box"><div class="p-ans-key">高分参考范文：</div><div style="white-space:pre-line;margin:4pt 0">${escHtml(w.sampleEssay || "")}</div><div class="p-note"><b>评分维度：</b><ul style="margin:2pt 0;padding-left:16pt">${rubrics}</ul></div><div class="p-note"><b>亮点短语：</b><ul style="margin:2pt 0;padding-left:16pt">${phrases}</ul></div></div>`);
      }
      parts.push(`</div>`);
    }

    window.EXAM_PRINT.printDocument({
      docTitle: `${ex.code}_英语笔试${isAns ? "参考答案" : "试卷"}`,
      title: `大学英语（2）笔试模拟卷 · #${ex.code}`,
      subtitle: isAns ? "参考答案、听力原文译文、解析与写作范文" : `动态选词来源：${ex.clozeLabel}`,
      metaLine: `满分 100 分 · 时长 120 分钟 · 生成时间：${ex.createdAt}`,
      mode,
      bodyHtml: parts.join(""),
    });
  }

  $("btnPrintPaper").addEventListener("click", () => activeExam && printEnglishExam(activeExam, "paper"));
  $("btnPrintAnswer").addEventListener("click", () => activeExam && printEnglishExam(activeExam, "answer"));
  $("btnExportTxt").addEventListener("click", () => {
    if (!activeExam) return;
    const ev = evaluateExam(activeExam);
    const lines = [
      `${activeExam.title} - 成绩单`,
      `生成时间：${activeExam.createdAt}`,
      `总得分：${ev.total} / 100 分`,
      `各模块：${Object.values(ev.sections).map((s) => `${s.label} ${s.got}/${s.max}`).join(" | ")}`,
    ];
    if (activeExam.essay) lines.push("----------------------------------------", "【Part V 作文草稿】", activeExam.essay);
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${activeExam.code}_英语笔试成绩单.txt`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    showToast("已导出 .txt 成绩单");
  });

  function openSubmitDlg() {
    if (!activeExam) return;
    $("dlgSubmitMsg").textContent = `当前作文词数 ${countWords(activeExam.essay)} 词。交卷后立即批改客观 85 分，并开放听力原文、解析与作文自评（15 分）。`;
    $("dlgSubmit").showModal();
  }
  $("btnSubmitTop").addEventListener("click", openSubmitDlg);
  $("btnSubmitSheet").addEventListener("click", openSubmitDlg);
  $("dlgSubmit").addEventListener("close", function () {
    const v = this.returnValue; this.returnValue = "";
    if (v === "confirm") finishExam(false);
  });

  $("btnResetSession").addEventListener("click", () => $("dlgReset").showModal());
  $("btnRetakeSheet").addEventListener("click", () => $("dlgReset").showModal());
  $("dlgReset").addEventListener("close", function () {
    const v = this.returnValue; this.returnValue = "";
    if (v === "reset" && activeExam) {
      activeExam.answers = {};
      activeExam.scriptShown = {};
      activeExam.essay = "";
      activeExam.rubricScores = [0, 0, 0, 0];
      activeExam.phase = "running";
      activeExam.remainingSec = 120 * 60;
      activeExam.lastScore = null;
      saveStore(); openExam(activeExam);
      showToast("已清空本卷作答，重新开考！");
    }
  });

  renderStartView();
})();
