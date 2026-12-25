/* ============================================================================
 * 英语口语期末 30s 冲刺台 —— 核心交互逻辑 (app.js)
 * 零外部依赖纯原生 JS，同时兼容双击离线 file:// 打开与 GitHub Pages HTTPS 访问。
 * 功能模块：
 *   1. localStorage 状态持久化（key: oral_sprint_v1）+ 导出/导入/重置
 *   2. Web Speech API 语音朗读（美音/英音切换、语速调节、点词即读）
 *   3. Web Audio 轻量提示音（开考、最后 5 秒、时间到）
 *   4. 高精度倒计时引擎（30s 朗读 / 10s 翻译闪测 / 模拟考场双阶段）
 *   5. MediaRecorder 可选本地录音回放（纯内存，不上传服务器）
 *   6. 四视图渲染：总览路线图 / 朗读 50 篇 / 翻译 60 句 / 30 秒模拟考场
 * ============================================================================ */

(function () {
  "use strict";

  // ---------------------- 常量与全局题库引用 ----------------------
  const STORAGE_KEY = "oral_sprint_v1"; // 本地存储键名
  const DATA = window.ORAL_EXAM_DATA;   // 由 data.js 挂载的权威清洗题库

  if (!DATA || !Array.isArray(DATA.passages) || !Array.isArray(DATA.translations)) {
    document.body.innerHTML =
      '<div style="padding:32px;font-family:sans-serif;text-align:center;">' +
      '<h2>未找到题库数据 data.js</h2><p>请确认 data.js 与 index.html 位于同一目录。</p></div>';
    return;
  }

  // 生成默认持久化状态，方便初始化与重置复用
  function createDefaultStore() {
    return {
      readStatus: {},       // 朗读掌握状态：{ [id]: "ok" | "wrong" }
      transStatus: {},      // 翻译掌握状态：{ [id]: "ok" | "wrong" }
      prefs: {
        theme: "light",     // 主题："light" | "dark"
        accent: "en-US",    // 口音："en-US" | "en-GB"
        rate: 1.0,          // 朗读语速倍率
        assistMode: true,   // 朗读是否默认开启断句与难词标注
      },
      stats: {
        mockDate: "",       // 最近模拟日期 YYYY-MM-DD（用于统计“今日模拟次数”）
        mockTodayCount: 0,  // 今日完成模拟轮数
        mockTotalCount: 0,  // 累计完成模拟轮数
        mockBestScore: null,// 历史最高模拟估算总分
        lastMockScore: null,// 最近一次模拟估算总分
      },
    };
  }

  // 读取 localStorage，异常（如隐私模式禁用存储）时安全降级为内存对象
  function loadStore() {
    const base = createDefaultStore();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return {
        readStatus: parsed.readStatus && typeof parsed.readStatus === "object" ? parsed.readStatus : {},
        transStatus: parsed.transStatus && typeof parsed.transStatus === "object" ? parsed.transStatus : {},
        prefs: Object.assign({}, base.prefs, parsed.prefs || {}),
        stats: Object.assign({}, base.stats, parsed.stats || {}),
      };
    } catch (_) {
      return base;
    }
  }

  // 持久化当前状态到 localStorage
  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {
      // 存储不可用时静默降级，不打断练习
    }
  }

  // 返回今天本地日期字符串（YYYY-MM-DD）
  function todayStr() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
  }

  // 持久化数据对象
  let store = loadStore();

  // 运行时 UI 状态（刷新页面后无需持久化）
  const ui = {
    activeTab: "overview",    // 当前视图：overview | read | trans | mock
    // 朗读视图状态
    readFilter: "all",        // all | hard | long | textbook | wrong | unmastered
    readSearch: "",
    readCurrentId: 1,
    readTimerResult: null,    // 最近一次计时结果对象
    // 翻译视图状态
    transFilter: "all",       // all | A | B | C | D | wrong | unmastered
    transSearch: "",
    transShuffle: false,
    transOrder: [],           // 乱序时缓存的 ID 序列
    transOverviewMode: false, // 是否开启“全文对照速览模式”
    transCurrentId: 1,
    transShowTriggers: false, // 当前卡片是否展开触发词
    transShowAnswer: false,   // 当前卡片是否展开官方译文
    // 模拟考场视图状态
    mockScope: "all",         // all | focus | hard
    mockPassageId: null,
    mockTransIds: [],
    mockReadTimerResult: null,
    mockReadShowReview: false,
    mockReadScore: null,      // 95 | 80 | 60
    mockTransRevealed: false,
    mockTransGrades: {},      // { [id]: "ok" | "wrong" }
    mockRoundRecorded: false, // 防止同一轮模拟被重复计入次数
    mockActiveTimer: null,    // "mock-read" | "mock-trans" | null
    // 弹窗上下文
    gridModalKind: null,      // "read" | "trans"
  };

  // ---------------------- 基础工具函数 ----------------------
  // HTML 转义，防止插入 innerHTML 时出现 XSS 或引号破坏标签
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // 显示底部轻量提示条（2.4 秒后自动隐藏）
  let toastTimer = null;
  function showToast(msg, duration = 2400) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, duration);
  }

  // 清洗单个单词的标点（用于点词发音）
  function stripEdgePunct(word) {
    return word.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "");
  }

  // 数组洗牌（Fisher-Yates 算法）
  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // 判断字符是否为英文字母，用于实现短语精确边界匹配
  function isAsciiLetter(ch) {
    return ch !== undefined && /[A-Za-z]/.test(ch);
  }

  // 按 ID 快速获取朗读篇目或翻译句子
  function getPassageById(id) {
    return DATA.passages.find((p) => p.id === id) || null;
  }
  function getTransById(id) {
    return DATA.translations.find((t) => t.id === id) || null;
  }

  // ---------------------- 主题切换与顶栏进度 ----------------------
  function applyTheme() {
    const theme = store.prefs.theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    const btn = document.getElementById("themeToggleBtn");
    if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", theme === "dark" ? "#0f1621" : "#1e3a5f");
  }

  function updateMiniProgress() {
    const readOk = DATA.passages.filter((p) => store.readStatus[p.id] === "ok").length;
    const transOk = DATA.translations.filter((t) => store.transStatus[t.id] === "ok").length;
    const el = document.getElementById("miniProgressBadge");
    if (el) el.textContent = `${readOk + transOk}/110`;
  }

  // ---------------------- Web Audio 轻提示音 ----------------------
  let audioCtx = null;
  function playBeep(freq = 880, durationMs = 110, volume = 0.08) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.value = volume;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      const now = audioCtx.currentTime;
      osc.start(now);
      // 柔和淡出避免爆音
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
      osc.stop(now + durationMs / 1000 + 0.02);
    } catch (_) {
      // 浏览器禁止自动播音时忽略，不影响计时
    }
  }

  // ---------------------- 预置 Neural 音频 + 在线词典 + Web Speech 兜底 ----------------------
  let cachedVoices = [];
  function refreshVoices() {
    if ("speechSynthesis" in window) {
      cachedVoices = window.speechSynthesis.getVoices() || [];
    }
  }
  if ("speechSynthesis" in window) {
    refreshVoices();
    if (typeof window.speechSynthesis.onvoiceschanged !== "undefined") {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  // 与 gen_oral_audio.py 严格一致的单词索引键归一化规则
  function normalizeWordKey(word) {
    return String(word || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
  }

  // 读取预置微软 Neural 音频清单（通过 manifest.js 挂载，兼容 file:// 与 HTTPS）
  function getAudioManifest() {
    return window.ORAL_AUDIO_MANIFEST || null;
  }

  // 获取当前口音对应的目录与展示标签
  function getAccentConfig(accent) {
    const manifest = getAudioManifest();
    const code = accent === "en-GB" ? "en-GB" : "en-US";
    if (manifest && manifest.voices && manifest.voices[code]) {
      return manifest.voices[code];
    }
    return {
      dir: code === "en-GB" ? "gb" : "us",
      name: "",
      label: code === "en-GB" ? "英音" : "美音",
    };
  }

  // 严格筛选英文声源并按音质打分（绝不让中文语音如 Microsoft Huihui 硬读英文）
  function pickBestVoice(accent) {
    if (!cachedVoices.length) refreshVoices();
    const target = String(accent || "en-US").toLowerCase();
    // 仅允许英文语音进入候选列表
    const enVoices = cachedVoices.filter((v) => v.lang && v.lang.toLowerCase().startsWith("en"));
    if (!enVoices.length) return null;

    const scoreVoice = (v) => {
      const name = String(v.name || "");
      const lang = String(v.lang || "").toLowerCase();
      let score = 0;
      if (lang === target) score += 30;
      if (/natural|neural|online/i.test(name)) score += 100;
      if (/google/i.test(name)) score += 75;
      if (/enhanced|premium|siri|samantha|daniel|ava|zoe|karen|moira/i.test(name)) score += 50;
      // 降低老式机械音 SAPI5 / eSpeak 优先级，避免覆盖高质量神经网络语音
      if (/microsoft\s+(david|zira|mark|george|hazel)|espeak/i.test(name)) score -= 40;
      return score;
    };

    const ranked = enVoices.slice().sort((a, b) => scoreVoice(b) - scoreVoice(a));
    return ranked[0];
  }

  // 统一复用单个 HTMLAudioElement，避免移动端多次 new Audio() 触发自动播放限制
  const audioEl = new Audio();
  audioEl.preload = "auto";
  let audioMode = null;     // "mp3" | "tts" | null
  let isSpeaking = false;
  let isPaused = false;
  let playToken = 0;        // 每次播放/停止自增，防止快速连点时旧回调串台
  let loadTimeoutId = null; // 在线词典请求超时句柄

  // 设置播放速率并开启不变调处理（兼容各内核属性名）
  function applyPlaybackRate(el, rate) {
    const safeRate = Math.min(2.0, Math.max(0.5, Number(rate) || 1.0));
    el.playbackRate = safeRate;
    if ("preservesPitch" in el) el.preservesPitch = true;
    if ("webkitPreservesPitch" in el) el.webkitPreservesPitch = true;
    if ("mozPreservesPitch" in el) el.mozPreservesPitch = true;
  }

  // 清理在线词典加载超时定时器
  function clearLoadTimeout() {
    if (loadTimeoutId) {
      clearTimeout(loadTimeoutId);
      loadTimeoutId = null;
    }
  }

  // 停止当前语音播报（resetElement=false 用于紧接着切歌/重播时避免多余 load() 触发 AbortError）
  function stopSpeech(resetElement = true) {
    playToken += 1;
    clearLoadTimeout();
    try {
      audioEl.onended = null;
      audioEl.onerror = null;
      audioEl.onplaying = null;
      audioEl.pause();
      if (resetElement) {
        audioEl.removeAttribute("src");
        audioEl.load();
      }
    } catch (e) {}
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    audioMode = null;
    isSpeaking = false;
    isPaused = false;
    syncSpeechButtons();
  }

  // 播放指定音频 URL（预置本地 MP3 或在线词典音频），失败时回调 onFail 回退
  function playAudioUrl(url, rate, onFail, timeoutMs) {
    // 不调用 load() 重置空 src，防止紧跟其后的 play() 被 Chrome 偶发中断报 AbortError
    stopSpeech(false);
    const myToken = playToken;
    audioMode = "mp3";
    isSpeaking = true;
    isPaused = false;
    syncSpeechButtons();

    let settledFail = false;
    const triggerFail = () => {
      if (myToken !== playToken || settledFail) return;
      settledFail = true;
      clearLoadTimeout();
      audioEl.onended = null;
      audioEl.onerror = null;
      audioEl.onplaying = null;
      try {
        audioEl.pause();
        audioEl.removeAttribute("src");
      } catch (e) {}
      audioMode = null;
      isSpeaking = false;
      isPaused = false;
      syncSpeechButtons();
      if (typeof onFail === "function") onFail();
    };

    audioEl.onplaying = () => {
      if (myToken !== playToken) return;
      clearLoadTimeout();
    };
    audioEl.onended = () => {
      if (myToken !== playToken) return;
      clearLoadTimeout();
      audioMode = null;
      isSpeaking = false;
      isPaused = false;
      syncSpeechButtons();
    };
    audioEl.onerror = () => {
      if (myToken !== playToken || !audioEl.error) return;
      triggerFail();
    };

    if (timeoutMs && timeoutMs > 0) {
      loadTimeoutId = setTimeout(triggerFail, timeoutMs);
    }

    audioEl.src = url;
    applyPlaybackRate(audioEl, rate || store.prefs.rate || 1.0);
    const playPromise = audioEl.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch((err) => {
        if (myToken !== playToken) return;
        const name = err && err.name ? err.name : "";
        // 被新的播放/停止操作打断时直接忽略，不误报失败
        if (name === "AbortError") return;
        // 自动播放策略拦截时仅复位状态并提示再点一次，不误回退成系统中文语音
        if (name === "NotAllowedError") {
          clearLoadTimeout();
          audioMode = null;
          isSpeaking = false;
          isPaused = false;
          syncSpeechButtons();
          showToast("浏览器拦截了自动播放，请再点一次播放按钮。");
          return;
        }
        triggerFail();
      });
    }
  }

  // 兜底：修复版浏览器内置 Web Speech API（仅在无音频文件且词典不可用时使用）
  function speakWithWebSpeech(text, customRate) {
    if (!("speechSynthesis" in window)) {
      showToast("当前浏览器不支持语音朗读，建议使用 Chrome/Edge/Safari。");
      return;
    }
    const clean = String(text || "").trim();
    if (!clean) return;
    const accent = store.prefs.accent || "en-US";
    const voice = pickBestVoice(accent);
    // 系统没有英文语音包时直接提示，避免拿中文 Huihui 硬读塑料英语
    if (!voice) {
      showToast("当前浏览器离线且未安装英文语音包，请播放预置的真人标准语音。");
      return;
    }

    stopSpeech();
    const myToken = playToken;
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = voice.lang;
    utter.voice = voice;
    utter.rate = Number(customRate || store.prefs.rate || 1.0);
    utter.pitch = 1.0;

    audioMode = "tts";
    isSpeaking = true;
    isPaused = false;
    syncSpeechButtons();

    utter.onend = () => {
      if (myToken !== playToken) return;
      audioMode = null;
      isSpeaking = false;
      isPaused = false;
      syncSpeechButtons();
    };
    utter.onerror = () => {
      if (myToken !== playToken) return;
      audioMode = null;
      isSpeaking = false;
      isPaused = false;
      syncSpeechButtons();
    };
    window.speechSynthesis.speak(utter);
  }

  // 朗读整篇课文（优先播放预置微软 Neural MP3，失败时回退 Web Speech）
  function speakPassage(passage) {
    if (!passage) return;
    const manifest = getAudioManifest();
    const cfg = getAccentConfig(store.prefs.accent);
    const file = manifest && manifest.passages ? manifest.passages[String(passage.id)] : null;
    if (file) {
      playAudioUrl(
        `./audio/${cfg.dir}/${file}`,
        store.prefs.rate || 1.0,
        () => speakWithWebSpeech(passage.text)
      );
      return;
    }
    speakWithWebSpeech(passage.text);
  }

  // 朗读翻译参考译文（优先播放预置微软 Neural MP3，失败时回退 Web Speech）
  function speakTranslation(item) {
    if (!item) return;
    const fallbackText = item.ttsEn || item.en;
    const manifest = getAudioManifest();
    const cfg = getAccentConfig(store.prefs.accent);
    const file = manifest && manifest.translations ? manifest.translations[String(item.id)] : null;
    if (file) {
      playAudioUrl(
        `./audio/${cfg.dir}/${file}`,
        store.prefs.rate || 1.0,
        () => speakWithWebSpeech(fallbackText)
      );
      return;
    }
    speakWithWebSpeech(fallbackText);
  }

  // 点读单词或短语：本地 Neural 难词 MP3 -> 有道标准词典发音 -> 修复版英文 Web Speech
  function speakWord(word, customRate) {
    const clean = String(word || "").trim();
    if (!clean) return;
    const rate = Number(customRate || store.prefs.rate || 1.0);
    const accent = store.prefs.accent || "en-US";
    const manifest = getAudioManifest();
    const cfg = getAccentConfig(accent);
    const key = normalizeWordKey(clean);
    const rawKey = clean.toLowerCase();
    const file = manifest && manifest.words
      ? (manifest.words[key] || manifest.words[rawKey])
      : null;

    if (file) {
      playAudioUrl(
        `./audio/${cfg.dir}/${file}`,
        rate,
        () => speakWithWebSpeech(clean, rate)
      );
      return;
    }

    // 未命中预置难词时，若联网且是短词组（<=4 词），优先尝试有道标准词典音频（type=1 英音, type=2 美音）
    const wordCount = clean.split(/\s+/).filter(Boolean).length;
    if (navigator.onLine !== false && wordCount <= 4) {
      const dictType = accent === "en-GB" ? 1 : 2;
      const dictUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${dictType}`;
      playAudioUrl(dictUrl, rate, () => speakWithWebSpeech(clean, rate), 2500);
      return;
    }

    speakWithWebSpeech(clean, rate);
  }

  // 兼容旧调用入口：短文本走单词三层点读，长文本走英文 Web Speech
  function speakText(text, customRate) {
    const clean = String(text || "").trim();
    if (!clean) return;
    if (clean.split(/\s+/).length <= 4) {
      speakWord(clean, customRate);
    } else {
      speakWithWebSpeech(clean, customRate);
    }
  }

  // 暂停或恢复朗读（兼容 MP3 与 Web Speech）
  function togglePauseSpeech() {
    if (!isSpeaking) return;
    if (audioMode === "mp3") {
      if (isPaused) {
        isPaused = false;
        const p = audioEl.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } else {
        audioEl.pause();
        isPaused = true;
      }
      syncSpeechButtons();
      return;
    }
    if (!("speechSynthesis" in window)) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      isPaused = false;
    } else {
      window.speechSynthesis.pause();
      isPaused = true;
    }
    syncSpeechButtons();
  }

  // 同步页面上朗读控制按钮文字与禁用态
  function syncSpeechButtons() {
    const playBtn = document.getElementById("readPlayBtn");
    if (playBtn) {
      playBtn.textContent = isSpeaking && !isPaused ? "🔊 朗读中…" : "▶ 朗读全文";
    }
    const pauseBtn = document.getElementById("readPauseBtn");
    if (pauseBtn) {
      pauseBtn.disabled = !isSpeaking;
      pauseBtn.textContent = isPaused ? "▶ 继续" : "⏸ 暂停";
    }
    const stopBtn = document.getElementById("readStopTtsBtn");
    if (stopBtn) stopBtn.disabled = !isSpeaking;
  }

  // ---------------------- 通用高精度倒计时引擎 ----------------------
  const timerState = {
    handle: null,      // setInterval 句柄
    mode: null,        // "read" | "trans10" | "mock-read" | "mock-trans"
    durationSec: 30,   // 总时长（秒）
    startMs: 0,        // 启动时间戳（用 performance/Date 防漂移）
    lastWholeSec: -1,  // 用于确保每秒仅触发一次提示音
    onTick: null,
    onDone: null,
  };

  // 停止当前计时器并可选返回已用秒数
  function stopTimer(triggerDone = false) {
    if (!timerState.handle) return 0;
    const elapsed = Math.min(timerState.durationSec, (Date.now() - timerState.startMs) / 1000);
    clearInterval(timerState.handle);
    timerState.handle = null;
    const doneCb = timerState.onDone;
    const mode = timerState.mode;
    timerState.mode = null;
    timerState.onTick = null;
    timerState.onDone = null;
    if (triggerDone && typeof doneCb === "function") {
      doneCb(elapsed, mode);
    }
    return elapsed;
  }

  // 启动一个新的倒计时任务
  function startTimer(mode, durationSec, onTick, onDone) {
    stopTimer(false); // 启动前先停掉可能存在的其他计时器
    timerState.mode = mode;
    timerState.durationSec = durationSec;
    timerState.startMs = Date.now();
    timerState.lastWholeSec = durationSec;
    timerState.onTick = onTick;
    timerState.onDone = onDone;
    playBeep(660, 90, 0.06); // 开始提示音

    onTick(durationSec, 0);
    timerState.handle = setInterval(() => {
      const elapsed = (Date.now() - timerState.startMs) / 1000;
      const remain = Math.max(0, durationSec - elapsed);
      const whole = Math.ceil(remain);

      // 最后 5 秒每秒轻滴提醒（避免 0 秒重复滴）
      if (whole !== timerState.lastWholeSec) {
        timerState.lastWholeSec = whole;
        if (whole <= 5 && whole >= 1) {
          playBeep(520, 70, 0.05);
        }
      }

      if (remain <= 0) {
        playBeep(980, 260, 0.09); // 结束响亮提示音
        stopTimer(true);
      } else if (typeof onTick === "function") {
        onTick(remain, elapsed);
      }
    }, 60);
  }

  // ---------------------- 可选本地录音自查（MediaRecorder） ----------------------
  const recorder = {
    mediaRecorder: null,
    stream: null,
    chunks: [],
    audioUrl: null,
    isRecording: false,
    msg: "",
  };

  // 释放录音资源并停止麦克风指示灯
  function cleanupRecorder(clearAudio = true) {
    if (recorder.mediaRecorder && recorder.isRecording) {
      try { recorder.mediaRecorder.stop(); } catch (_) {}
    }
    if (recorder.stream) {
      recorder.stream.getTracks().forEach((t) => t.stop());
      recorder.stream = null;
    }
    recorder.isRecording = false;
    if (clearAudio && recorder.audioUrl) {
      URL.revokeObjectURL(recorder.audioUrl);
      recorder.audioUrl = null;
    }
  }

  // 开始/停止本地录音
  async function toggleRecording() {
    // 正在录音 -> 停止
    if (recorder.isRecording && recorder.mediaRecorder) {
      recorder.mediaRecorder.stop();
      return;
    }
    // 能力检测（file:// 或老旧浏览器可能没有 mediaDevices / MediaRecorder）
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      recorder.msg = "当前环境不支持网页录音（HTTPS 云端地址 + 新版浏览器可用）。";
      renderReadView();
      return;
    }
    try {
      stopSpeech(); // 录音前先停掉 TTS 避免录进系统声音
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recorder.stream = stream;
      recorder.chunks = [];
      const mr = new MediaRecorder(stream);
      recorder.mediaRecorder = mr;
      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recorder.chunks.push(ev.data);
      };
      mr.onstop = () => {
        if (recorder.audioUrl) URL.revokeObjectURL(recorder.audioUrl);
        const blob = new Blob(recorder.chunks, { type: mr.mimeType || "audio/webm" });
        recorder.audioUrl = URL.createObjectURL(blob);
        recorder.isRecording = false;
        recorder.msg = "录音已保存（仅在本地内存，不会上传）。点播放自查哪里卡壳！";
        if (recorder.stream) {
          recorder.stream.getTracks().forEach((t) => t.stop());
          recorder.stream = null;
        }
        if (ui.activeTab === "read") renderReadView();
      };
      mr.start();
      recorder.isRecording = true;
      recorder.msg = "正在录音中……读完后点击「停止录音」即可回放。";
      renderReadView();
    } catch (_) {
      recorder.isRecording = false;
      recorder.msg = "未获取麦克风权限，已跳过录音功能（不影响其他练习）。";
      renderReadView();
    }
  }

  // ---------------------- 文本安全高亮 + 点词即读渲染器 ----------------------
  // 将普通文本切片，把每个英文单词包装成可点击发音的 span
  function wrapPlainWordsHtml(segment) {
    // 拆分空白与非空白词块，保留原始空格与标点排版
    const parts = segment.split(/(\s+)/);
    return parts.map((part) => {
      if (!part) return "";
      if (/^\s+$/.test(part)) return part;
      const cleanWord = stripEdgePunct(part);
      if (!cleanWord || !/[A-Za-z]/.test(cleanWord)) {
        return escapeHtml(part);
      }
      return `<span class="word-tap" data-speak="${escapeHtml(cleanWord)}" title="点击听发音">${escapeHtml(part)}</span>`;
    }).join("");
  }

  // 在单段意群文本中高亮 hardWords 短语并支持点读
  function highlightSegmentHtml(segment, sortedWords) {
    if (!sortedWords.length) return wrapPlainWordsHtml(segment);
    const lowerSeg = segment.toLowerCase();
    const hits = []; // 记录所有不重叠的命中区间 [start, end, wordObj]

    for (const hw of sortedWords) {
      const target = hw.word.toLowerCase();
      let from = 0;
      while (from <= lowerSeg.length - target.length) {
        const idx = lowerSeg.indexOf(target, from);
        if (idx === -1) break;
        const end = idx + target.length;
        // 边界检查：左右不能紧贴英文字母，避免短词误匹配进长单词内部
        const leftOk = !isAsciiLetter(segment[idx - 1]);
        const rightOk = !isAsciiLetter(segment[end]);
        // 冲突检查：不与已选中的更长短语重叠
        const overlap = hits.some((h) => idx < h.end && end > h.start);
        if (leftOk && rightOk && !overlap) {
          hits.push({ start: idx, end, hw });
        }
        from = idx + target.length;
      }
    }

    if (!hits.length) return wrapPlainWordsHtml(segment);
    hits.sort((a, b) => a.start - b.start);

    let html = "";
    let cursor = 0;
    for (const h of hits) {
      if (h.start > cursor) {
        html += wrapPlainWordsHtml(segment.slice(cursor, h.start));
      }
      const matchedText = segment.slice(h.start, h.end);
      const tip = `${h.hw.ipa} ${h.hw.meaning}（点击听发音）`;
      html += `<mark class="hw-mark" data-speak="${escapeHtml(h.hw.word)}" title="${escapeHtml(tip)}">${escapeHtml(matchedText)}</mark>`;
      cursor = h.end;
    }
    if (cursor < segment.length) {
      html += wrapPlainWordsHtml(segment.slice(cursor));
    }
    return html;
  }

  // 生成朗读正文 HTML：assistMode=true 时显示意群 / 与难词高亮，否则纯净考场视角
  function buildPassageHtml(passage, assistMode) {
    if (!assistMode) {
      return wrapPlainWordsHtml(passage.text);
    }
    const sortedWords = passage.hardWords
      .slice()
      .sort((a, b) => b.word.length - a.word.length);
    const pieces = passage.chunks.split(" / ");
    return pieces
      .map((seg) => highlightSegmentHtml(seg, sortedWords))
      .join('<span class="slash-sep"> / </span>');
  }

  // ---------------------- 筛选列表计算 ----------------------
  function getFilteredPassages() {
    const kw = ui.readSearch.trim().toLowerCase();
    return DATA.passages.filter((p) => {
      const st = store.readStatus[p.id] || "none";
      if (ui.readFilter === "hard" && p.category !== "hard") return false;
      if (ui.readFilter === "long" && !p.isLong) return false;
      if (ui.readFilter === "textbook" && p.category !== "textbook") return false;
      if (ui.readFilter === "wrong" && st !== "wrong") return false;
      if (ui.readFilter === "unmastered" && st === "ok") return false;
      if (kw) {
        const hitId = String(p.id) === kw || `#${p.id}` === kw;
        const hitText = p.topic.toLowerCase().includes(kw) ||
          p.subCategory.toLowerCase().includes(kw) ||
          p.text.toLowerCase().includes(kw);
        if (!hitId && !hitText) return false;
      }
      return true;
    });
  }

  function getFilteredTranslations() {
    const kw = ui.transSearch.trim().toLowerCase();
    let list = DATA.translations.filter((t) => {
      const st = store.transStatus[t.id] || "none";
      if (["A", "B", "C", "D"].includes(ui.transFilter) && t.groupCode !== ui.transFilter) return false;
      if (ui.transFilter === "wrong" && st !== "wrong") return false;
      if (ui.transFilter === "unmastered" && st === "ok") return false;
      if (kw) {
        const hitId = String(t.id) === kw || `#${t.id}` === kw;
        const hitText = t.zh.toLowerCase().includes(kw) ||
          t.en.toLowerCase().includes(kw) ||
          t.triggers.some((tr) => tr.toLowerCase().includes(kw));
        if (!hitId && !hitText) return false;
      }
      return true;
    });

    // 若开启随机乱序，按缓存的乱序序列排布
    if (ui.transShuffle && list.length > 1) {
      if (!ui.transOrder.length) {
        ui.transOrder = shuffleArray(list.map((x) => x.id));
      }
      const orderMap = new Map(ui.transOrder.map((id, idx) => [id, idx]));
      list = list.slice().sort((a, b) => (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999));
    }
    return list;
  }

  // ---------------------- 视图切换 ----------------------
  function switchTab(tab) {
    if (!["overview", "read", "trans", "mock"].includes(tab)) return;
    stopTimer(false);
    stopSpeech();
    if (ui.activeTab === "read" && tab !== "read") {
      cleanupRecorder(false); // 切离朗读视图时确保麦克风已关
    }
    ui.activeTab = tab;
    ui.mockActiveTimer = null;

    // 同步桌面与手机导航栏高亮状态
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === tab);
    });
    document.querySelectorAll(".view").forEach((sec) => {
      sec.classList.toggle("is-active", sec.id === `view-${tab}`);
    });

    // 首次进入模拟考场时自动抽一套题
    if (tab === "mock" && ui.mockPassageId === null) {
      drawMockPaper();
    } else {
      renderActiveView();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderActiveView() {
    updateMiniProgress();
    if (ui.activeTab === "overview") renderOverviewView();
    else if (ui.activeTab === "read") renderReadView();
    else if (ui.activeTab === "trans") renderTransView();
    else if (ui.activeTab === "mock") renderMockView();
  }

  // ---------------------- 视图 1：冲刺总览（四关路线图） ----------------------
  function renderOverviewView() {
    const el = document.getElementById("view-overview");
    const readOk = DATA.passages.filter((p) => store.readStatus[p.id] === "ok").length;
    const readWrong = DATA.passages.filter((p) => store.readStatus[p.id] === "wrong").length;
    const transOk = DATA.translations.filter((t) => store.transStatus[t.id] === "ok").length;
    const transWrong = DATA.translations.filter((t) => store.transStatus[t.id] === "wrong").length;
    const totalWrong = readWrong + transWrong;

    const hardPassages = DATA.passages.filter((p) => p.category === "hard");
    const hardOk = hardPassages.filter((p) => store.readStatus[p.id] === "ok").length;
    const tbPassages = DATA.passages.filter((p) => p.category === "textbook");
    const tbOk = tbPassages.filter((p) => store.readStatus[p.id] === "ok").length;
    const longCount = DATA.passages.filter((p) => p.isLong).length;

    const todayMock = store.stats.mockDate === todayStr() ? store.stats.mockTodayCount : 0;

    // 统计翻译 A/B/C/D 四组进度
    const groupStats = ["A", "B", "C", "D"].map((code) => {
      const items = DATA.translations.filter((t) => t.groupCode === code);
      const ok = items.filter((t) => store.transStatus[t.id] === "ok").length;
      const labels = {
        A: "A组 · 课内重点 (#01–12)",
        B: "B组 · 文化名胜 (#13–28)",
        C: "C组 · 热点古文 (#29–44)",
        D: "D组 · 文化理念 (#45–60)",
      };
      return { code, label: labels[code], ok, total: items.length };
    });

    el.innerHTML = `
      <div class="card hero">
        <div class="hero-top">
          <div>
            <h1>英语口语 30s 冲刺</h1>
            <p>朗读 + 翻译各 30s · 进度存本机</p>
          </div>
          <button type="button" class="btn btn-primary" id="heroStartMockBtn" style="background:#ffffff;color:#1e3a5f;">🎯 30s 模拟</button>
        </div>
        <div class="stats-grid">
          <div class="stat-box">
            <div class="stat-num">${readOk}<small style="font-size:14px;opacity:0.75;">/50</small></div>
            <div class="stat-label">朗读已稳过</div>
          </div>
          <div class="stat-box">
            <div class="stat-num">${transOk}<small style="font-size:14px;opacity:0.75;">/60</small></div>
            <div class="stat-label">翻译已秒答</div>
          </div>
          <div class="stat-box">
            <div class="stat-num">${totalWrong}</div>
            <div class="stat-label">待清零错题</div>
          </div>
          <div class="stat-box">
            <div class="stat-num">${todayMock}</div>
            <div class="stat-label">今日模拟轮数</div>
          </div>
        </div>
      </div>

      <div class="section-heading">
        <h2>四关速通路线图</h2>
        <span>按提分性价比排序，点卡片直达</span>
      </div>

      <div class="stage-grid">
        <div class="stage-card">
          <div class="stage-head">
            <div>
              <h3 class="stage-title">第一关 · 60 句翻译</h3>
              <p class="stage-desc">遮罩背触发词与语序</p>
            </div>
            <span class="badge badge-primary">${transOk}/60</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${Math.round((transOk / 60) * 100)}%"></div></div>
          <div class="stage-actions">
            ${groupStats.map((g) => `
              <button type="button" class="group-chip-btn" data-jump-trans="${g.code}">
                <strong>${g.label}</strong>
                <small>已秒答 ${g.ok}/${g.total}</small>
              </button>
            `).join("")}
          </div>
        </div>

        <div class="stage-card">
          <div class="stage-head">
            <div>
              <h3 class="stage-title">第二关 · 朗读硬骨头 14 篇</h3>
              <p class="stage-desc">#37–50 专有名词与长段</p>
            </div>
            <span class="badge badge-amber">${hardOk}/14</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${Math.round((hardOk / 14) * 100)}%"></div></div>
          <div class="stage-actions">
            <button type="button" class="btn btn-amber" style="flex:1;" data-jump-read="hard">🔥 先啃 #37–#50 硬骨头</button>
            <button type="button" class="btn" data-jump-read-id="41">直达 #41</button>
          </div>
        </div>

        <div class="stage-card">
          <div class="stage-head">
            <div>
              <h3 class="stage-title">第三关 · 课文 36 篇</h3>
              <p class="stage-desc">#01–36 课文，盯紧 #24 与超长篇</p>
            </div>
            <span class="badge badge-green">${tbOk}/36</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${Math.round((tbOk / 36) * 100)}%"></div></div>
          <div class="stage-actions">
            <button type="button" class="btn btn-primary" style="flex:1;" data-jump-read="textbook">📖 刷课文 36 篇</button>
            <button type="button" class="btn" data-jump-read="long">⚠️ 超长 ${longCount} 篇</button>
            <button type="button" class="btn" data-jump-read-id="24">盯紧 #24</button>
          </div>
        </div>

        <div class="stage-card">
          <div class="stage-head">
            <div>
              <h3 class="stage-title">第四关 · 30s 模拟 &amp; 错题</h3>
              <p class="stage-desc">1 朗读 + 3 翻译，掐 30s 估分</p>
            </div>
            <span class="badge ${store.stats.mockBestScore !== null ? "badge-green" : ""}">
              ${store.stats.mockBestScore !== null ? `最高 ${store.stats.mockBestScore} 分` : "待开考"}
            </span>
          </div>
          <div class="stage-actions" style="margin-top:auto;">
            <button type="button" class="btn btn-primary" style="flex:1;" id="stageStartMockBtn">🎯 进入模拟考场</button>
            <button type="button" class="btn btn-wrong" data-jump-read="wrong">朗读错题 (${readWrong})</button>
            <button type="button" class="btn btn-wrong" data-jump-trans="wrong">翻译错题 (${transWrong})</button>
          </div>
        </div>
      </div>

      <div class="card card-tight" style="margin-top:16px;">
        <div class="utility-bar">
          <div>
            <strong style="font-size:14px;">进度管理（纯本地存储，手机电脑可互导）</strong>
            <div style="font-size:12px;color:var(--ink-muted);margin-top:2px;">
              小提示：朗读点击正文任意英文词即可发音；桌面端可用 <kbd>Space</kbd> 启停计时、<kbd>←</kbd><kbd>→</kbd> 切题。
            </div>
          </div>
          <div class="utility-group">
            <button type="button" class="btn btn-sm" id="exportProgressBtn">📤 导出进度</button>
            <button type="button" class="btn btn-sm" id="importProgressBtn">📥 导入进度</button>
            <button type="button" class="btn btn-sm btn-wrong" id="resetProgressBtn">🗑 重置</button>
          </div>
        </div>
      </div>
    `;

    // 绑定总览页面点击事件
    document.getElementById("heroStartMockBtn")?.addEventListener("click", () => switchTab("mock"));
    document.getElementById("stageStartMockBtn")?.addEventListener("click", () => switchTab("mock"));

    el.querySelectorAll("[data-jump-trans]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.transFilter = btn.dataset.jumpTrans;
        ui.transSearch = "";
        ui.transShuffle = false;
        ui.transOrder = [];
        ui.transOverviewMode = false;
        const first = getFilteredTranslations()[0];
        if (first) ui.transCurrentId = first.id;
        ui.transShowTriggers = false;
        ui.transShowAnswer = false;
        switchTab("trans");
      });
    });

    el.querySelectorAll("[data-jump-read]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.readFilter = btn.dataset.jumpRead;
        ui.readSearch = "";
        const first = getFilteredPassages()[0];
        if (first) ui.readCurrentId = first.id;
        ui.readTimerResult = null;
        switchTab("read");
      });
    });

    el.querySelectorAll("[data-jump-read-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.readFilter = "all";
        ui.readSearch = "";
        ui.readCurrentId = Number(btn.dataset.jumpReadId);
        ui.readTimerResult = null;
        switchTab("read");
      });
    });

    document.getElementById("exportProgressBtn")?.addEventListener("click", exportProgress);
    document.getElementById("importProgressBtn")?.addEventListener("click", () => {
      document.getElementById("importFileInput")?.click();
    });
    document.getElementById("resetProgressBtn")?.addEventListener("click", () => {
      if (!confirm("确定清空所有已掌握标记、错题和模拟统计吗？建议先导出备份。")) return;
      store = createDefaultStore();
      saveStore();
      applyTheme();
      renderActiveView();
      showToast("进度已重置");
    });
  }

  // ---------------------- 导出 / 导入进度 JSON ----------------------
  function exportProgress() {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `英语口语冲刺进度_${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("已导出进度 JSON 文件");
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (typeof parsed !== "object" || !parsed) throw new Error("格式无效");
        const base = createDefaultStore();
        store = {
          readStatus: parsed.readStatus && typeof parsed.readStatus === "object" ? parsed.readStatus : {},
          transStatus: parsed.transStatus && typeof parsed.transStatus === "object" ? parsed.transStatus : {},
          prefs: Object.assign({}, base.prefs, parsed.prefs || {}),
          stats: Object.assign({}, base.stats, parsed.stats || {}),
        };
        saveStore();
        applyTheme();
        renderActiveView();
        showToast("进度导入成功！");
      } catch (_) {
        showToast("导入失败：请确认选择的是本网页导出的 JSON 文件。");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  // ---------------------- 视图 2：朗读 50 篇精练 ----------------------
  function renderReadView() {
    const el = document.getElementById("view-read");
    const list = getFilteredPassages();
    const readCounts = {
      all: DATA.passages.length,
      hard: DATA.passages.filter((p) => p.category === "hard").length,
      long: DATA.passages.filter((p) => p.isLong).length,
      textbook: DATA.passages.filter((p) => p.category === "textbook").length,
      wrong: DATA.passages.filter((p) => store.readStatus[p.id] === "wrong").length,
      unmastered: DATA.passages.filter((p) => store.readStatus[p.id] !== "ok").length,
    };

    // 确保当前题号在筛选列表内
    let curIdx = list.findIndex((p) => p.id === ui.readCurrentId);
    if (curIdx === -1 && list.length > 0) {
      curIdx = 0;
      ui.readCurrentId = list[0].id;
    }
    const passage = list.length ? list[curIdx] : null;
    const status = passage ? (store.readStatus[passage.id] || "none") : "none";

    const pills = [
      { id: "all", label: `全部 (${readCounts.all})` },
      { id: "hard", label: `🔥 硬骨头 (${readCounts.hard})` },
      { id: "long", label: `⚠️ 超长预警 (${readCounts.long})` },
      { id: "textbook", label: `📖 课文 (${readCounts.textbook})` },
      { id: "wrong", label: `❌ 错题本 (${readCounts.wrong})` },
      { id: "unmastered", label: `未掌握 (${readCounts.unmastered})` },
    ];

    const filterHtml = `
      <div class="filter-bar">
        <div class="pill-row">
          ${pills.map((pl) => `
            <button type="button" class="pill ${ui.readFilter === pl.id ? "is-active" : ""}" data-rfilter="${pl.id}">${pl.label}</button>
          `).join("")}
        </div>
        <div class="toolbar-row">
          <input type="search" class="search-input" id="readSearchInput" placeholder="搜题号（如 24）/ 主题 / 单词……" value="${escapeHtml(ui.readSearch)}" />
          <button type="button" class="toggle-chip ${store.prefs.assistMode ? "is-on" : ""}" id="toggleAssistBtn">
            ${store.prefs.assistMode ? "✨ 辅助模式：开" : "📝 裸考无标注"}
          </button>
          <button type="button" class="btn btn-sm" id="openReadGridBtn">🔢 题号网格</button>
        </div>
      </div>
    `;

    if (!passage) {
      el.innerHTML = filterHtml + `
        <div class="card empty-state">
          <strong>当前筛选下没有匹配的朗读篇目</strong>
          <p>可以清空搜索词或切回「全部 (50)」。</p>
          <button type="button" class="btn btn-primary" id="clearReadFilterBtn">查看全部 50 篇</button>
        </div>
      `;
      bindReadCommonEvents();
      document.getElementById("clearReadFilterBtn")?.addEventListener("click", () => {
        ui.readFilter = "all";
        ui.readSearch = "";
        renderReadView();
      });
      return;
    }

    const bodyHtml = buildPassageHtml(passage, store.prefs.assistMode);
    const timerRunning = timerState.mode === "read";
    const resultHtml = ui.readTimerResult ? `
      <div class="timer-result is-${ui.readTimerResult.level}">
        用时 ${ui.readTimerResult.elapsed.toFixed(1)}s · 预估语速 ${ui.readTimerResult.wpm} 词/分 · ${ui.readTimerResult.label}
      </div>
    ` : "";

    el.innerHTML = filterHtml + `
      <div class="card">
        <div class="item-meta">
          <div class="meta-badges">
            <span class="badge badge-primary">#${String(passage.id).padStart(2, "0")}</span>
            <span class="badge">${escapeHtml(passage.subCategory)}</span>
            <span class="badge">${escapeHtml(passage.topic)}</span>
            <span class="badge ${passage.isLong ? "badge-amber" : ""}">${passage.wordCount} 词${passage.isLong ? " · ⚠️超长预警" : ""}</span>
            ${status === "ok" ? '<span class="badge badge-green">✅ 已稳过</span>' : ""}
            ${status === "wrong" ? '<span class="badge badge-coral">⚠️ 易卡壳</span>' : ""}
          </div>
          <span style="font-size:12px;color:var(--ink-muted);font-variant-numeric:tabular-nums;">第 ${curIdx + 1} / ${list.length} 篇</span>
        </div>

        <div class="source-line">来源：${escapeHtml(passage.source)}</div>

        ${passage.examNote ? `<div class="exam-note-banner">⚠️ ${escapeHtml(passage.examNote)}</div>` : ""}

        <div class="reading-text" id="readingTextArea">${bodyHtml}</div>
        <div class="tap-hint">
          💡 点击正文中任意英文单词${store.prefs.assistMode ? "或黄色高亮难词" : ""}，均可直接听发音。
          ${store.prefs.assistMode ? '蓝色 <strong>/</strong> 为建议意群停顿处。' : ""}
        </div>

        <div class="control-panel">
          <div class="sub-box">
            <div class="sub-box-title">
              <span>🔊 标准语音跟读</span>
              <span id="readVoiceMeta" style="font-weight:600;">${escapeHtml(getAccentConfig(store.prefs.accent).label)} · ${store.prefs.rate}x</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-primary btn-sm" id="readPlayBtn">${isSpeaking && !isPaused ? "🔊 朗读中…" : "▶ 朗读全文"}</button>
              <button type="button" class="btn btn-sm" id="readPauseBtn" ${isSpeaking ? "" : "disabled"}>${isPaused ? "▶ 继续" : "⏸ 暂停"}</button>
              <button type="button" class="btn btn-sm" id="readStopTtsBtn" ${isSpeaking ? "" : "disabled"}>⏹ 停止</button>
            </div>
            <div class="btn-row">
              <select class="select-sm" id="accentSelect" aria-label="选择口音">
                <option value="en-US" ${store.prefs.accent === "en-US" ? "selected" : ""}>美音 en-US</option>
                <option value="en-GB" ${store.prefs.accent === "en-GB" ? "selected" : ""}>英音 en-GB</option>
              </select>
              <select class="select-sm" id="rateSelect" aria-label="选择语速">
                <option value="0.75" ${Number(store.prefs.rate) === 0.75 ? "selected" : ""}>0.75x 慢速</option>
                <option value="0.9" ${Number(store.prefs.rate) === 0.9 ? "selected" : ""}>0.9x 稍慢</option>
                <option value="1" ${Number(store.prefs.rate) === 1 ? "selected" : ""}>1.0x 常速</option>
                <option value="1.15" ${Number(store.prefs.rate) === 1.15 ? "selected" : ""}>1.15x 冲刺</option>
              </select>
            </div>
          </div>

          <div class="sub-box">
            <div class="sub-box-title">
              <span>⏱ 30 秒朗读计时器</span>
              <span>目标 ≥${Math.ceil(passage.wordCount * 2)} 词/分</span>
            </div>
            <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;">
              <div class="timer-display" id="readTimerText">30.0s</div>
              <div class="btn-row">
                <button type="button" class="btn btn-primary btn-sm" id="readTimerToggleBtn">${timerRunning ? "⏹ 我读完了" : "▶ 开始 30s"}</button>
                <button type="button" class="btn btn-sm" id="readTimerResetBtn">↺</button>
              </div>
            </div>
            <div class="timer-track"><div class="timer-fill" id="readTimerFill" style="width:100%"></div></div>
            ${resultHtml}
          </div>
        </div>

        <div class="recorder-box">
          <button type="button" class="btn btn-sm ${recorder.isRecording ? "btn-wrong" : ""}" id="recordToggleBtn">
            ${recorder.isRecording ? "⏹ 停止录音" : "🎙 本地录音自查"}
          </button>
          ${recorder.audioUrl ? `
            <audio controls src="${recorder.audioUrl}"></audio>
            <button type="button" class="btn btn-sm" id="clearRecordBtn">清除录音</button>
          ` : ""}
          <span class="recorder-msg">${escapeHtml(recorder.msg || "纯本地内存录音，可回放检查卡壳处，不上传。")}</span>
        </div>

        ${store.prefs.assistMode ? `
          <div style="margin-top:14px;">
            <strong style="font-size:13px;color:var(--ink-muted);">本篇难词与易嘴瓢专有名词（点击卡片听发音）</strong>
            <div class="hw-grid">
              ${passage.hardWords.map((hw) => `
                <button type="button" class="hw-card" data-speak="${escapeHtml(hw.word)}">
                  <span class="hw-word">🔊 ${escapeHtml(hw.word)}</span>
                  <span class="hw-ipa">${escapeHtml(hw.ipa)}</span>
                  <span class="hw-meaning">${escapeHtml(hw.meaning)}</span>
                </button>
              `).join("")}
            </div>
          </div>
        ` : ""}

        <div class="nav-footer" style="margin-top:16px;">
          <div class="btn-row">
            <button type="button" class="btn btn-ok ${status === "ok" ? "is-selected" : ""}" id="markReadOkBtn">✅ 已稳过</button>
            <button type="button" class="btn btn-wrong ${status === "wrong" ? "is-selected" : ""}" id="markReadWrongBtn">⚠️ 易卡壳(错题)</button>
          </div>
          <div class="btn-row">
            <button type="button" class="btn" id="readPrevBtn" ${curIdx <= 0 ? "disabled" : ""}>← 上一篇</button>
            <button type="button" class="btn btn-primary" id="readNextBtn" ${curIdx >= list.length - 1 ? "disabled" : ""}>下一篇 →</button>
          </div>
        </div>
        <div class="kbd-hint">快捷键：<kbd>Space</kbd> 启停 30s 计时 · <kbd>←</kbd>/<kbd>→</kbd> 切换上下篇</div>
      </div>
    `;

    bindReadCommonEvents();

    // 正文点词即读（事件委托，走三层点读引擎）
    document.getElementById("readingTextArea")?.addEventListener("click", (ev) => {
      const target = ev.target.closest("[data-speak]");
      if (target) speakWord(target.dataset.speak, 0.95);
    });

    // 难词卡片点读（优先播放预置微软 Neural 难词 MP3）
    el.querySelectorAll(".hw-card[data-speak]").forEach((btn) => {
      btn.addEventListener("click", () => speakWord(btn.dataset.speak, 0.95));
    });

    // 全文跟读控制
    document.getElementById("readPlayBtn")?.addEventListener("click", () => speakPassage(passage));
    document.getElementById("readPauseBtn")?.addEventListener("click", togglePauseSpeech);
    document.getElementById("readStopTtsBtn")?.addEventListener("click", () => stopSpeech(true));
    document.getElementById("accentSelect")?.addEventListener("change", (ev) => {
      stopSpeech();
      store.prefs.accent = ev.target.value;
      saveStore();
      renderReadView();
    });
    document.getElementById("rateSelect")?.addEventListener("change", (ev) => {
      const nextRate = Number(ev.target.value);
      store.prefs.rate = nextRate;
      saveStore();
      // 若当前正在播放预置 MP3，实时调整语速且不打断播放
      if (isSpeaking && audioMode === "mp3") {
        applyPlaybackRate(audioEl, nextRate);
        const metaEl = document.getElementById("readVoiceMeta");
        if (metaEl) metaEl.textContent = `${getAccentConfig(store.prefs.accent).label} · ${nextRate}x`;
      } else {
        renderReadView();
      }
    });

    // 30 秒朗读计时器按钮
    document.getElementById("readTimerToggleBtn")?.addEventListener("click", () => toggleReadTimer(passage));
    document.getElementById("readTimerResetBtn")?.addEventListener("click", () => {
      stopTimer(false);
      ui.readTimerResult = null;
      renderReadView();
    });

    // 本地录音按钮
    document.getElementById("recordToggleBtn")?.addEventListener("click", toggleRecording);
    document.getElementById("clearRecordBtn")?.addEventListener("click", () => {
      cleanupRecorder(true);
      recorder.msg = "已清除本地录音。";
      renderReadView();
    });

    // 掌握 / 错题标记
    document.getElementById("markReadOkBtn")?.addEventListener("click", () => {
      store.readStatus[passage.id] = store.readStatus[passage.id] === "ok" ? "none" : "ok";
      if (store.readStatus[passage.id] === "none") delete store.readStatus[passage.id];
      saveStore();
      showToast(store.readStatus[passage.id] === "ok" ? `朗读 #${passage.id} 已标记稳过！` : "已取消标记");
      renderReadView();
      updateMiniProgress();
    });
    document.getElementById("markReadWrongBtn")?.addEventListener("click", () => {
      store.readStatus[passage.id] = store.readStatus[passage.id] === "wrong" ? "none" : "wrong";
      if (store.readStatus[passage.id] === "none") delete store.readStatus[passage.id];
      saveStore();
      showToast(store.readStatus[passage.id] === "wrong" ? `朗读 #${passage.id} 已加入错题本` : "已移出错题本");
      renderReadView();
      updateMiniProgress();
    });

    // 上一篇 / 下一篇
    document.getElementById("readPrevBtn")?.addEventListener("click", () => moveReadItem(-1));
    document.getElementById("readNextBtn")?.addEventListener("click", () => moveReadItem(1));
  }

  function bindReadCommonEvents() {
    document.querySelectorAll("[data-rfilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopTimer(false);
        stopSpeech();
        ui.readFilter = btn.dataset.rfilter;
        ui.readTimerResult = null;
        const first = getFilteredPassages()[0];
        if (first) ui.readCurrentId = first.id;
        renderReadView();
      });
    });

    const searchInput = document.getElementById("readSearchInput");
    searchInput?.addEventListener("input", (ev) => {
      ui.readSearch = ev.target.value;
      const pos = ev.target.selectionStart;
      renderReadView();
      const refreshed = document.getElementById("readSearchInput");
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(pos, pos);
      }
    });

    document.getElementById("toggleAssistBtn")?.addEventListener("click", () => {
      store.prefs.assistMode = !store.prefs.assistMode;
      saveStore();
      renderReadView();
    });

    document.getElementById("openReadGridBtn")?.addEventListener("click", () => openGridModal("read"));
  }

  function moveReadItem(delta) {
    const list = getFilteredPassages();
    if (!list.length) return;
    const idx = list.findIndex((p) => p.id === ui.readCurrentId);
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= list.length) return;
    stopTimer(false);
    stopSpeech();
    cleanupRecorder(true);
    recorder.msg = "";
    ui.readCurrentId = list[nextIdx].id;
    ui.readTimerResult = null;
    renderReadView();
  }

  // 启动或手动结束朗读 30 秒计时，并计算预估语速（词/分）
  function toggleReadTimer(passage) {
    if (timerState.mode === "read") {
      const elapsed = stopTimer(false);
      applyReadTimerResult(passage, elapsed, false);
      return;
    }
    stopSpeech();
    ui.readTimerResult = null;
    const btn = document.getElementById("readTimerToggleBtn");
    if (btn) btn.textContent = "⏹ 我读完了";

    startTimer(
      "read",
      30,
      (remain) => {
        const textEl = document.getElementById("readTimerText");
        const fillEl = document.getElementById("readTimerFill");
        if (textEl) {
          textEl.textContent = `${remain.toFixed(1)}s`;
          textEl.classList.toggle("is-warn", remain <= 10 && remain > 5);
          textEl.classList.toggle("is-danger", remain <= 5);
        }
        if (fillEl) {
          fillEl.style.width = `${(remain / 30) * 100}%`;
          fillEl.classList.toggle("is-warn", remain <= 10 && remain > 5);
          fillEl.classList.toggle("is-danger", remain <= 5);
        }
      },
      (elapsed) => {
        applyReadTimerResult(passage, elapsed, true);
      }
    );
  }

  function applyReadTimerResult(passage, elapsed, timedOut) {
    const safeElapsed = Math.max(1, elapsed);
    const wpm = Math.round((passage.wordCount / safeElapsed) * 60);
    let level = "good";
    let label = "✅ 稳稳读进 30 秒！";
    if (timedOut) {
      level = "bad";
      label = "⏰ 30 秒时间到，建议再提速/扫生词";
    } else if (safeElapsed > 27) {
      level = "mid";
      label = "⚠️ 贴线过关，考场易紧张超时";
    }
    ui.readTimerResult = { elapsed: safeElapsed, wpm, level, label };
    renderReadView();
  }

  // ---------------------- 视图 3：翻译 60 句遮罩快刷 ----------------------
  function renderTransView() {
    const el = document.getElementById("view-trans");
    const list = getFilteredTranslations();
    const counts = {
      all: DATA.translations.length,
      A: DATA.translations.filter((t) => t.groupCode === "A").length,
      B: DATA.translations.filter((t) => t.groupCode === "B").length,
      C: DATA.translations.filter((t) => t.groupCode === "C").length,
      D: DATA.translations.filter((t) => t.groupCode === "D").length,
      wrong: DATA.translations.filter((t) => store.transStatus[t.id] === "wrong").length,
      unmastered: DATA.translations.filter((t) => store.transStatus[t.id] !== "ok").length,
    };

    let curIdx = list.findIndex((t) => t.id === ui.transCurrentId);
    if (curIdx === -1 && list.length > 0) {
      curIdx = 0;
      ui.transCurrentId = list[0].id;
    }

    const pills = [
      { id: "all", label: `全部 (${counts.all})` },
      { id: "A", label: `A组 课内 (${counts.A})` },
      { id: "B", label: `B组 文化 (${counts.B})` },
      { id: "C", label: `C组 热点古文 (${counts.C})` },
      { id: "D", label: `D组 理念 (${counts.D})` },
      { id: "wrong", label: `❌ 错题本 (${counts.wrong})` },
      { id: "unmastered", label: `未掌握 (${counts.unmastered})` },
    ];

    const filterHtml = `
      <div class="filter-bar">
        <div class="pill-row">
          ${pills.map((pl) => `
            <button type="button" class="pill ${ui.transFilter === pl.id ? "is-active" : ""}" data-tfilter="${pl.id}">${pl.label}</button>
          `).join("")}
        </div>
        <div class="toolbar-row">
          <input type="search" class="search-input" id="transSearchInput" placeholder="搜题号（如 39）/ 中文 / 英文关键词……" value="${escapeHtml(ui.transSearch)}" />
          <button type="button" class="toggle-chip ${ui.transShuffle ? "is-on" : ""}" id="toggleShuffleBtn">🔀 随机乱序</button>
          <button type="button" class="toggle-chip ${ui.transOverviewMode ? "is-on" : ""}" id="toggleTransOverviewBtn">📋 全文速览</button>
          <button type="button" class="btn btn-sm" id="openTransGridBtn">🔢 题号网格</button>
        </div>
      </div>
    `;

    if (!list.length) {
      el.innerHTML = filterHtml + `
        <div class="card empty-state">
          <strong>当前筛选下没有匹配的翻译句</strong>
          <p>可以清空搜索词或切回「全部 (60)」。</p>
          <button type="button" class="btn btn-primary" id="clearTransFilterBtn">查看全部 60 句</button>
        </div>
      `;
      bindTransCommonEvents();
      document.getElementById("clearTransFilterBtn")?.addEventListener("click", () => {
        ui.transFilter = "all";
        ui.transSearch = "";
        renderTransView();
      });
      return;
    }

    // 全文对照速览模式（适合考前几分钟快速过一遍整组）
    if (ui.transOverviewMode) {
      el.innerHTML = filterHtml + `
        <div class="overview-list">
          ${list.map((t) => {
            const st = store.transStatus[t.id] || "none";
            return `
              <div class="overview-item">
                <div class="overview-item-head">
                  <div class="meta-badges">
                    <span class="badge badge-primary">#${String(t.id).padStart(2, "0")}</span>
                    <span class="badge">${escapeHtml(t.groupCode)}组</span>
                    <span class="badge">${t.wordCount} 词</span>
                    ${st === "ok" ? '<span class="badge badge-green">已秒答</span>' : ""}
                    ${st === "wrong" ? '<span class="badge badge-coral">易卡壳</span>' : ""}
                  </div>
                  <div class="btn-row">
                    <button type="button" class="btn btn-sm" data-speak-trans="${t.id}">🔊 听</button>
                    <button type="button" class="btn btn-sm" data-jump-card="${t.id}">单卡练</button>
                  </div>
                </div>
                <div class="overview-item-zh">${escapeHtml(t.zh)}</div>
                <div class="overview-item-en">${escapeHtml(t.en)}</div>
                <div class="overview-item-tip">触发词：${t.triggers.map(escapeHtml).join(" / ")} · ${escapeHtml(t.tip)}</div>
              </div>
            `;
          }).join("")}
        </div>
      `;
      bindTransCommonEvents();
      el.querySelectorAll("[data-speak-trans]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = getTransById(Number(btn.dataset.speakTrans));
          if (item) speakTranslation(item);
        });
      });
      el.querySelectorAll("[data-jump-card]").forEach((btn) => {
        btn.addEventListener("click", () => {
          ui.transCurrentId = Number(btn.dataset.jumpCard);
          ui.transOverviewMode = false;
          ui.transShowTriggers = false;
          ui.transShowAnswer = false;
          renderTransView();
        });
      });
      return;
    }

    // 三阶遮罩单卡背诵模式
    const item = list[curIdx];
    const status = store.transStatus[item.id] || "none";
    const isFlashRunning = timerState.mode === "trans10";

    el.innerHTML = filterHtml + `
      <div class="card">
        <div class="item-meta">
          <div class="meta-badges">
            <span class="badge badge-primary">#${String(item.id).padStart(2, "0")}</span>
            <span class="badge">${escapeHtml(item.groupLabel)}</span>
            <span class="badge">${escapeHtml(item.sourceGroup)}</span>
            <span class="badge">${item.wordCount} 词</span>
            ${status === "ok" ? '<span class="badge badge-green">✅ 已秒答</span>' : ""}
            ${status === "wrong" ? '<span class="badge badge-coral">⚠️ 易卡壳</span>' : ""}
          </div>
          <span style="font-size:12px;color:var(--ink-muted);font-variant-numeric:tabular-nums;">第 ${curIdx + 1} / ${list.length} 句</span>
        </div>

        <div class="trans-zh">${escapeHtml(item.zh)}</div>

        <div class="btn-row" style="justify-content:space-between;">
          <div class="btn-row">
            <button type="button" class="btn btn-amber" id="toggleTriggersBtn">
              ${ui.transShowTriggers ? "🙈 隐藏触发词" : "💡 看触发词"}
            </button>
            <button type="button" class="btn btn-ok" id="toggleAnswerBtn">
              ${ui.transShowAnswer ? "🙈 隐藏译文" : "👀 看官方译文"}
            </button>
          </div>
          <button type="button" class="btn btn-primary" id="transFlashTimerBtn">
            ${isFlashRunning ? "⏹ 停止计时" : "⏱ 10s 闪测"}
          </button>
        </div>

        <div id="transFlashBar" style="margin-top:10px;" ${isFlashRunning ? "" : "hidden"}>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span style="font-size:12px;color:var(--ink-muted);">考场平均每句仅 10 秒！</span>
            <strong id="transFlashText" style="font-variant-numeric:tabular-nums;font-size:18px;color:var(--primary);">10.0s</strong>
          </div>
          <div class="timer-track"><div class="timer-fill" id="transFlashFill" style="width:100%"></div></div>
        </div>

        ${ui.transShowTriggers ? `
          <div class="trans-reveal-box is-triggers">
            <div class="reveal-label" style="color:var(--amber);">💡 核心触发词（看到中文 1 秒内弹出这几个词）</div>
            <div class="trigger-list">
              ${item.triggers.map((tr) => `<span class="trigger-chip">${escapeHtml(tr)}</span>`).join("")}
            </div>
          </div>
        ` : ""}

        ${ui.transShowAnswer ? `
          <div class="trans-reveal-box is-answer">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <div class="reveal-label" style="color:var(--green);margin-bottom:0;">✅ 官方参考译文</div>
              <button type="button" class="btn btn-sm" id="speakTransAnswerBtn">🔊 朗读译文</button>
            </div>
            <div class="trans-en">${escapeHtml(item.en)}</div>
            <div class="trans-tip">📌 ${escapeHtml(item.tip)}</div>
            ${item.ttsEn !== item.en ? `<div style="font-size:11px;color:var(--ink-muted);margin-top:4px;">注：考纲原稿印作原样，朗读已自动优化连字符发音。</div>` : ""}
          </div>
        ` : ""}

        <div class="nav-footer" style="margin-top:18px;">
          <div class="btn-row">
            <button type="button" class="btn btn-ok ${status === "ok" ? "is-selected" : ""}" id="markTransOkBtn">✅ 已秒答</button>
            <button type="button" class="btn btn-wrong ${status === "wrong" ? "is-selected" : ""}" id="markTransWrongBtn">⚠️ 易卡壳(错题)</button>
          </div>
          <div class="btn-row">
            <button type="button" class="btn" id="transPrevBtn" ${curIdx <= 0 ? "disabled" : ""}>← 上一句</button>
            <button type="button" class="btn btn-primary" id="transNextBtn" ${curIdx >= list.length - 1 ? "disabled" : ""}>下一句 →</button>
          </div>
        </div>
        <div class="kbd-hint">快捷键：<kbd>Space</kbd> 启停 10s 闪测 · <kbd>←</kbd>/<kbd>→</kbd> 切换上下句</div>
      </div>
    `;

    bindTransCommonEvents();

    document.getElementById("toggleTriggersBtn")?.addEventListener("click", () => {
      ui.transShowTriggers = !ui.transShowTriggers;
      renderTransView();
    });
    document.getElementById("toggleAnswerBtn")?.addEventListener("click", () => {
      ui.transShowAnswer = !ui.transShowAnswer;
      renderTransView();
    });
    document.getElementById("speakTransAnswerBtn")?.addEventListener("click", () => {
      speakTranslation(item);
    });
    document.getElementById("transFlashTimerBtn")?.addEventListener("click", toggleTransFlashTimer);

    document.getElementById("markTransOkBtn")?.addEventListener("click", () => {
      store.transStatus[item.id] = store.transStatus[item.id] === "ok" ? "none" : "ok";
      if (store.transStatus[item.id] === "none") delete store.transStatus[item.id];
      saveStore();
      showToast(store.transStatus[item.id] === "ok" ? `翻译 #${item.id} 已标记秒答！` : "已取消标记");
      renderTransView();
      updateMiniProgress();
    });
    document.getElementById("markTransWrongBtn")?.addEventListener("click", () => {
      store.transStatus[item.id] = store.transStatus[item.id] === "wrong" ? "none" : "wrong";
      if (store.transStatus[item.id] === "none") delete store.transStatus[item.id];
      saveStore();
      showToast(store.transStatus[item.id] === "wrong" ? `翻译 #${item.id} 已加入错题本` : "已移出错题本");
      renderTransView();
      updateMiniProgress();
    });

    document.getElementById("transPrevBtn")?.addEventListener("click", () => moveTransItem(-1));
    document.getElementById("transNextBtn")?.addEventListener("click", () => moveTransItem(1));
  }

  function bindTransCommonEvents() {
    document.querySelectorAll("[data-tfilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopTimer(false);
        stopSpeech();
        ui.transFilter = btn.dataset.tfilter;
        ui.transOrder = [];
        ui.transShowTriggers = false;
        ui.transShowAnswer = false;
        const first = getFilteredTranslations()[0];
        if (first) ui.transCurrentId = first.id;
        renderTransView();
      });
    });

    const searchInput = document.getElementById("transSearchInput");
    searchInput?.addEventListener("input", (ev) => {
      ui.transSearch = ev.target.value;
      const pos = ev.target.selectionStart;
      renderTransView();
      const refreshed = document.getElementById("transSearchInput");
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(pos, pos);
      }
    });

    document.getElementById("toggleShuffleBtn")?.addEventListener("click", () => {
      ui.transShuffle = !ui.transShuffle;
      ui.transOrder = [];
      const first = getFilteredTranslations()[0];
      if (first) ui.transCurrentId = first.id;
      ui.transShowTriggers = false;
      ui.transShowAnswer = false;
      renderTransView();
    });

    document.getElementById("toggleTransOverviewBtn")?.addEventListener("click", () => {
      ui.transOverviewMode = !ui.transOverviewMode;
      renderTransView();
    });

    document.getElementById("openTransGridBtn")?.addEventListener("click", () => openGridModal("trans"));
  }

  function moveTransItem(delta) {
    const list = getFilteredTranslations();
    if (!list.length) return;
    const idx = list.findIndex((t) => t.id === ui.transCurrentId);
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= list.length) return;
    stopTimer(false);
    stopSpeech();
    ui.transCurrentId = list[nextIdx].id;
    ui.transShowTriggers = false;
    ui.transShowAnswer = false;
    renderTransView();
  }

  // 翻译 10 秒闪测计时器
  function toggleTransFlashTimer() {
    if (timerState.mode === "trans10") {
      stopTimer(false);
      renderTransView();
      return;
    }
    const bar = document.getElementById("transFlashBar");
    const btn = document.getElementById("transFlashTimerBtn");
    if (bar) bar.hidden = false;
    if (btn) btn.textContent = "⏹ 停止计时";

    startTimer(
      "trans10",
      10,
      (remain) => {
        const textEl = document.getElementById("transFlashText");
        const fillEl = document.getElementById("transFlashFill");
        if (textEl) {
          textEl.textContent = `${remain.toFixed(1)}s`;
          textEl.style.color = remain <= 3 ? "var(--coral)" : remain <= 6 ? "var(--amber)" : "var(--primary)";
        }
        if (fillEl) {
          fillEl.style.width = `${(remain / 10) * 100}%`;
          fillEl.classList.toggle("is-warn", remain <= 6 && remain > 3);
          fillEl.classList.toggle("is-danger", remain <= 3);
        }
      },
      () => {
        showToast("⏰ 10 秒到！点开触发词或译文对答案");
        renderTransView();
      }
    );
  }

  // ---------------------- 视图 4：30 秒全真模拟考场 ----------------------
  // 按出题范围抽取 1 篇朗读 + 3 句翻译
  function drawMockPaper() {
    stopTimer(false);
    stopSpeech();

    let pPool = DATA.passages.slice();
    let tPool = DATA.translations.slice();

    if (ui.mockScope === "focus") {
      const pFocus = pPool.filter((p) => store.readStatus[p.id] !== "ok");
      const tFocus = tPool.filter((t) => store.transStatus[t.id] !== "ok");
      if (pFocus.length >= 1) pPool = pFocus;
      if (tFocus.length >= 3) tPool = tFocus;
      else if (tFocus.length > 0) {
        // 未掌握不足 3 句时，优先塞入未掌握的，再随机补足 3 句
        const rest = shuffleArray(tPool.filter((t) => !tFocus.some((x) => x.id === t.id)));
        tPool = tFocus.concat(rest.slice(0, 3 - tFocus.length));
      }
    } else if (ui.mockScope === "hard") {
      pPool = pPool.filter((p) => p.category === "hard" || p.isLong || p.id === 24);
      tPool = tPool.filter((t) => t.wordCount >= 16 || t.groupCode === "C" || store.transStatus[t.id] === "wrong");
      if (tPool.length < 3) tPool = DATA.translations.slice();
    }

    const pickedP = shuffleArray(pPool)[0];
    const pickedT = shuffleArray(tPool).slice(0, 3);

    ui.mockPassageId = pickedP.id;
    ui.mockTransIds = pickedT.map((t) => t.id);
    ui.mockReadTimerResult = null;
    ui.mockReadShowReview = false;
    ui.mockReadScore = null;
    ui.mockTransRevealed = false;
    ui.mockTransGrades = {};
    ui.mockRoundRecorded = false;
    ui.mockActiveTimer = null;

    renderMockView();
  }

  // 计算当前模拟翻译分（0 / 33 / 67 / 100）
  function calcMockTransScore() {
    const ids = ui.mockTransIds;
    if (ids.length < 3) return null;
    const allGraded = ids.every((id) => ui.mockTransGrades[id] === "ok" || ui.mockTransGrades[id] === "wrong");
    if (!allGraded) return null;
    const okCount = ids.filter((id) => ui.mockTransGrades[id] === "ok").length;
    if (okCount === 3) return 100;
    return Math.round((okCount / 3) * 100);
  }

  // 结算并记录本轮成绩（每轮只计入 1 次）
  function maybeRecordMockRound() {
    if (ui.mockRoundRecorded) return;
    const tScore = calcMockTransScore();
    if (ui.mockReadScore === null || tScore === null) return;
    const total = Math.round(((ui.mockReadScore + tScore) / 2) * 10) / 10;
    const today = todayStr();
    if (store.stats.mockDate !== today) {
      store.stats.mockDate = today;
      store.stats.mockTodayCount = 0;
    }
    store.stats.mockTodayCount += 1;
    store.stats.mockTotalCount += 1;
    store.stats.lastMockScore = total;
    if (store.stats.mockBestScore === null || total > store.stats.mockBestScore) {
      store.stats.mockBestScore = total;
    }
    ui.mockRoundRecorded = true;
    saveStore();
    updateMiniProgress();
  }

  function renderMockView() {
    const el = document.getElementById("view-mock");
    const passage = getPassageById(ui.mockPassageId);
    const transItems = ui.mockTransIds.map(getTransById).filter(Boolean);
    if (!passage || transItems.length < 3) {
      drawMockPaper();
      return;
    }

    const tScore = calcMockTransScore();
    const totalScore = ui.mockReadScore !== null && tScore !== null
      ? Math.round(((ui.mockReadScore + tScore) / 2) * 10) / 10
      : null;
    const readTimerRunning = timerState.mode === "mock-read";
    const transTimerRunning = timerState.mode === "mock-trans";
    const todayMock = store.stats.mockDate === todayStr() ? store.stats.mockTodayCount : 0;

    el.innerHTML = `
      <div class="card card-tight">
        <div class="utility-bar">
          <div>
            <strong style="font-size:16px;">🎯 30 秒全真模拟考场</strong>
            <div style="font-size:12px;color:var(--ink-muted);margin-top:2px;">
              公式：总分 = (朗读 + 翻译) ÷ 2 · 今日已完成 ${todayMock} 轮
              ${store.stats.mockBestScore !== null ? ` · 历史最高 ${store.stats.mockBestScore} 分` : ""}
            </div>
          </div>
          <div class="utility-group">
            <select class="select-sm" id="mockScopeSelect" aria-label="出题范围">
              <option value="all" ${ui.mockScope === "all" ? "selected" : ""}>全题库随机</option>
              <option value="focus" ${ui.mockScope === "focus" ? "selected" : ""}>优先未掌握与错题</option>
              <option value="hard" ${ui.mockScope === "hard" ? "selected" : ""}>硬骨头与高频易错</option>
            </select>
            <button type="button" class="btn btn-primary btn-sm" id="drawMockBtn">🎲 抽取新试卷</button>
          </div>
        </div>
      </div>

      ${totalScore !== null ? `
        <div class="card mock-score-card">
          <div style="font-size:13px;opacity:0.9;">🎉 本轮全真模拟估算总分</div>
          <div class="mock-score-num">${totalScore}</div>
          <div class="mock-score-detail">
            朗读 ${ui.mockReadScore} 分 + 翻译 ${tScore} 分 → (${ui.mockReadScore} + ${tScore}) ÷ 2
            · 累计模拟 ${store.stats.mockTotalCount} 轮
          </div>
          <button type="button" class="btn" id="mockAgainBtn" style="background:#ffffff;color:#065f46;border:0;">🔁 再来一轮</button>
        </div>
      ` : ""}

      <!-- 阶段 A：朗读 30s -->
      <div class="card">
        <div class="item-meta">
          <div class="meta-badges">
            <span class="badge badge-primary">阶段 A · 朗读 30s</span>
            <span class="badge">#${String(passage.id).padStart(2, "0")} · ${escapeHtml(passage.topic)}</span>
            <span class="badge ${passage.isLong ? "badge-amber" : ""}">${passage.wordCount} 词</span>
          </div>
          <button type="button" class="btn btn-sm" id="mockReadReviewBtn">
            ${ui.mockReadShowReview ? "收起标注复盘" : "查看难词/断句复盘"}
          </button>
        </div>

        ${passage.examNote ? `<div class="exam-note-banner">⚠️ ${escapeHtml(passage.examNote)}</div>` : ""}

        <div class="reading-text" id="mockReadText">${buildPassageHtml(passage, ui.mockReadShowReview)}</div>

        <div class="sub-box" style="margin-bottom:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <div class="timer-display" id="mockReadTimerText">30.0s</div>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="mockReadTimerBtn">${readTimerRunning ? "⏹ 我读完了" : "▶ 开始 30s 朗读"}</button>
              <button type="button" class="btn btn-sm" id="mockReadSpeakBtn">🔊 听标准朗读</button>
            </div>
          </div>
          <div class="timer-track"><div class="timer-fill" id="mockReadTimerFill" style="width:100%"></div></div>
          ${ui.mockReadTimerResult ? `
            <div class="timer-result is-${ui.mockReadTimerResult.level}">
              用时 ${ui.mockReadTimerResult.elapsed.toFixed(1)}s · 预估语速 ${ui.mockReadTimerResult.wpm} 词/分 · ${ui.mockReadTimerResult.label}
            </div>
          ` : ""}
        </div>

        ${ui.mockReadShowReview ? `
          <div class="hw-grid" style="margin-bottom:12px;">
            ${passage.hardWords.map((hw) => `
              <button type="button" class="hw-card" data-speak="${escapeHtml(hw.word)}">
                <span class="hw-word">🔊 ${escapeHtml(hw.word)}</span>
                <span class="hw-ipa">${escapeHtml(hw.ipa)}</span>
                <span class="hw-meaning">${escapeHtml(hw.meaning)}</span>
              </button>
            `).join("")}
          </div>
        ` : ""}

        <div style="font-size:13px;color:var(--ink-muted);margin-bottom:8px;">朗读自评（选 80/60 会自动加入错题本，选 95 标记已稳过）：</div>
        <div class="btn-row">
          <button type="button" class="btn btn-ok ${ui.mockReadScore === 95 ? "is-selected" : ""}" data-mock-read-score="95">😄 顺畅过关 (95)</button>
          <button type="button" class="btn btn-amber ${ui.mockReadScore === 80 ? "is-selected" : ""}" data-mock-read-score="80">😅 偶有卡壳 (80)</button>
          <button type="button" class="btn btn-wrong ${ui.mockReadScore === 60 ? "is-selected" : ""}" data-mock-read-score="60">😵 没读完 (60)</button>
        </div>
      </div>

      <!-- 阶段 B：翻译 30s（3 句连考） -->
      <div class="card">
        <div class="item-meta">
          <div class="meta-badges">
            <span class="badge badge-primary">阶段 B · 翻译 30s（3 句连考）</span>
            <span class="badge">平均 10 秒 1 句</span>
          </div>
          <button type="button" class="btn btn-sm" id="mockTransRevealBtn">
            ${ui.mockTransRevealed ? "隐藏官方译文" : "👀 展开 3 句官方译文复盘"}
          </button>
        </div>

        <div class="sub-box" style="margin-bottom:14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <div class="timer-display" id="mockTransTimerText">30.0s</div>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" id="mockTransTimerBtn">${transTimerRunning ? "⏹ 我答完了" : "▶ 开始 30s 翻译"}</button>
            </div>
          </div>
          <div class="timer-track"><div class="timer-fill" id="mockTransTimerFill" style="width:100%"></div></div>
          <div class="pace-ticks">
            <span>0s（第1句）</span>
            <span>10s（第2句）</span>
            <span>20s（第3句）</span>
            <span>30s（结束）</span>
          </div>
        </div>

        ${transItems.map((t, idx) => {
          const g = ui.mockTransGrades[t.id] || null;
          return `
            <div class="mock-trans-item">
              <div class="mock-trans-head">
                <div class="meta-badges">
                  <span class="badge badge-primary">句 ${idx + 1}</span>
                  <span class="badge">#${String(t.id).padStart(2, "0")} · ${escapeHtml(t.groupCode)}组</span>
                </div>
                <div class="btn-row">
                  <button type="button" class="btn btn-sm btn-ok ${g === "ok" ? "is-selected" : ""}" data-mock-tgrade="${t.id}" data-val="ok">秒出</button>
                  <button type="button" class="btn btn-sm btn-wrong ${g === "wrong" ? "is-selected" : ""}" data-mock-tgrade="${t.id}" data-val="wrong">卡壳(入错题)</button>
                </div>
              </div>
              <div class="mock-trans-zh">${escapeHtml(t.zh)}</div>
              ${ui.mockTransRevealed ? `
                <div class="trans-reveal-box is-answer" style="margin-top:10px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
                    <span class="reveal-label" style="color:var(--green);margin-bottom:0;">官方参考译文</span>
                    <button type="button" class="btn btn-sm" data-mock-tspeak="${t.id}">🔊 读</button>
                  </div>
                  <div class="trans-en" style="font-size:17px;">${escapeHtml(t.en)}</div>
                  <div class="trans-tip">触发词：${t.triggers.map(escapeHtml).join(" / ")} · ${escapeHtml(t.tip)}</div>
                </div>
              ` : ""}
            </div>
          `;
        }).join("")}
      </div>
    `;

    // 绑定模拟考场事件
    document.getElementById("mockScopeSelect")?.addEventListener("change", (ev) => {
      ui.mockScope = ev.target.value;
    });
    document.getElementById("drawMockBtn")?.addEventListener("click", drawMockPaper);
    document.getElementById("mockAgainBtn")?.addEventListener("click", () => {
      drawMockPaper();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("mockReadReviewBtn")?.addEventListener("click", () => {
      ui.mockReadShowReview = !ui.mockReadShowReview;
      renderMockView();
    });
    document.getElementById("mockReadSpeakBtn")?.addEventListener("click", () => speakPassage(passage));
    document.getElementById("mockReadText")?.addEventListener("click", (ev) => {
      const target = ev.target.closest("[data-speak]");
      if (target) speakWord(target.dataset.speak, 0.95);
    });
    el.querySelectorAll(".hw-card[data-speak]").forEach((btn) => {
      btn.addEventListener("click", () => speakWord(btn.dataset.speak, 0.95));
    });

    // 模拟阶段 A：朗读计时
    document.getElementById("mockReadTimerBtn")?.addEventListener("click", () => {
      if (timerState.mode === "mock-read") {
        const elapsed = stopTimer(false);
        const wpm = Math.round((passage.wordCount / Math.max(1, elapsed)) * 60);
        ui.mockReadTimerResult = {
          elapsed,
          wpm,
          level: elapsed <= 27 ? "good" : "mid",
          label: elapsed <= 27 ? "✅ 稳稳读进 30 秒！" : "⚠️ 贴线完成，注意考场控速",
        };
        renderMockView();
        return;
      }
      stopSpeech();
      ui.mockReadTimerResult = null;
      const btn = document.getElementById("mockReadTimerBtn");
      if (btn) btn.textContent = "⏹ 我读完了";
      startTimer(
        "mock-read",
        30,
        (remain) => {
          const textEl = document.getElementById("mockReadTimerText");
          const fillEl = document.getElementById("mockReadTimerFill");
          if (textEl) {
            textEl.textContent = `${remain.toFixed(1)}s`;
            textEl.classList.toggle("is-warn", remain <= 10 && remain > 5);
            textEl.classList.toggle("is-danger", remain <= 5);
          }
          if (fillEl) {
            fillEl.style.width = `${(remain / 30) * 100}%`;
            fillEl.classList.toggle("is-warn", remain <= 10 && remain > 5);
            fillEl.classList.toggle("is-danger", remain <= 5);
          }
        },
        (elapsed) => {
          const wpm = Math.round((passage.wordCount / Math.max(1, elapsed)) * 60);
          ui.mockReadTimerResult = {
            elapsed,
            wpm,
            level: "bad",
            label: "⏰ 30 秒时间到！请自评并展开标注复盘",
          };
          ui.mockReadShowReview = true;
          renderMockView();
        }
      );
    });

    // 朗读自评
    el.querySelectorAll("[data-mock-read-score]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const score = Number(btn.dataset.mockReadScore);
        ui.mockReadScore = score;
        if (score === 95) {
          store.readStatus[passage.id] = "ok";
        } else {
          store.readStatus[passage.id] = "wrong";
        }
        saveStore();
        maybeRecordMockRound();
        renderMockView();
        updateMiniProgress();
      });
    });

    // 模拟阶段 B：翻译计时
    document.getElementById("mockTransTimerBtn")?.addEventListener("click", () => {
      if (timerState.mode === "mock-trans") {
        stopTimer(false);
        ui.mockTransRevealed = true;
        renderMockView();
        return;
      }
      const btn = document.getElementById("mockTransTimerBtn");
      if (btn) btn.textContent = "⏹ 我答完了";
      startTimer(
        "mock-trans",
        30,
        (remain) => {
          const textEl = document.getElementById("mockTransTimerText");
          const fillEl = document.getElementById("mockTransTimerFill");
          if (textEl) {
            textEl.textContent = `${remain.toFixed(1)}s`;
            textEl.classList.toggle("is-warn", remain <= 10 && remain > 5);
            textEl.classList.toggle("is-danger", remain <= 5);
          }
          if (fillEl) {
            fillEl.style.width = `${(remain / 30) * 100}%`;
            fillEl.classList.toggle("is-warn", remain <= 10 && remain > 5);
            fillEl.classList.toggle("is-danger", remain <= 5);
          }
        },
        () => {
          ui.mockTransRevealed = true;
          showToast("⏰ 30 秒到！已展开 3 句官方译文，请逐句自评");
          renderMockView();
        }
      );
    });

    document.getElementById("mockTransRevealBtn")?.addEventListener("click", () => {
      ui.mockTransRevealed = !ui.mockTransRevealed;
      renderMockView();
    });

    el.querySelectorAll("[data-mock-tspeak]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = getTransById(Number(btn.dataset.mockTspeak));
        if (t) speakTranslation(t);
      });
    });

    el.querySelectorAll("[data-mock-tgrade]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tid = Number(btn.dataset.mockTgrade);
        const val = btn.dataset.val;
        ui.mockTransGrades[tid] = val;
        // 同步写入主错题/掌握记录
        store.transStatus[tid] = val === "ok" ? "ok" : "wrong";
        saveStore();
        maybeRecordMockRound();
        renderMockView();
        updateMiniProgress();
      });
    });
  }

  // ---------------------- 弹窗：题号快速跳转网格 ----------------------
  function openGridModal(kind) {
    ui.gridModalKind = kind;
    const modal = document.getElementById("gridModal");
    const title = document.getElementById("gridModalTitle");
    const body = document.getElementById("gridModalBody");
    const legend = document.getElementById("gridLongLegend");
    if (!modal || !title || !body) return;

    const items = kind === "read" ? DATA.passages : DATA.translations;
    const statusMap = kind === "read" ? store.readStatus : store.transStatus;
    const currentId = kind === "read" ? ui.readCurrentId : ui.transCurrentId;

    title.textContent = kind === "read" ? "朗读 50 篇题号跳转" : "翻译 60 句题号跳转";
    if (legend) legend.hidden = kind !== "read";

    body.innerHTML = items.map((item) => {
      const st = statusMap[item.id] || "none";
      const cls = [
        "grid-cell",
        st === "ok" ? "is-ok" : st === "wrong" ? "is-wrong" : "",
        item.id === currentId ? "is-current" : "",
      ].filter(Boolean).join(" ");
      const longDot = kind === "read" && item.isLong ? '<i class="cell-flag" title="≥69词超长预警"></i>' : "";
      const noteStar = kind === "read" && item.examNote ? '<span class="cell-star" title="考纲特别提示">!</span>' : "";
      return `<button type="button" class="${cls}" data-grid-id="${item.id}">${item.id}${longDot}${noteStar}</button>`;
    }).join("");

    body.querySelectorAll("[data-grid-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.gridId);
        stopTimer(false);
        stopSpeech();
        if (kind === "read") {
          ui.readFilter = "all";
          ui.readSearch = "";
          ui.readCurrentId = id;
          ui.readTimerResult = null;
          renderReadView();
        } else {
          ui.transFilter = "all";
          ui.transSearch = "";
          ui.transShuffle = false;
          ui.transOrder = [];
          ui.transOverviewMode = false;
          ui.transCurrentId = id;
          ui.transShowTriggers = false;
          ui.transShowAnswer = false;
          renderTransView();
        }
        closeGridModal();
      });
    });

    modal.hidden = false;
  }

  function closeGridModal() {
    const modal = document.getElementById("gridModal");
    if (modal) modal.hidden = true;
  }

  // ---------------------- 全局事件绑定与初始化 ----------------------
  function init() {
    applyTheme();

    // 品牌 Logo 返回总览
    document.getElementById("brandHomeBtn")?.addEventListener("click", () => switchTab("overview"));

    // 顶部与底部 Tab 导航切换
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // 深色/浅色护眼模式切换
    document.getElementById("themeToggleBtn")?.addEventListener("click", () => {
      store.prefs.theme = store.prefs.theme === "dark" ? "light" : "dark";
      saveStore();
      applyTheme();
    });

    // 弹窗关闭按钮与背景点击关闭
    document.getElementById("gridModalCloseBtn")?.addEventListener("click", closeGridModal);
    document.getElementById("gridModal")?.addEventListener("click", (ev) => {
      if (ev.target.id === "gridModal") closeGridModal();
    });

    // 导入 JSON 文件监听
    document.getElementById("importFileInput")?.addEventListener("change", (ev) => {
      const file = ev.target.files?.[0];
      handleImportFile(file);
      ev.target.value = "";
    });

    // 桌面端快捷键：Space 启停当前视图倒计时，← / → 切换上下题
    document.addEventListener("keydown", (ev) => {
      const tag = (ev.target && ev.target.tagName) || "";
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tag)) return;
      if (ev.key === "Escape") {
        closeGridModal();
        return;
      }
      if (ui.activeTab === "read") {
        if (ev.code === "Space") {
          ev.preventDefault();
          const p = getPassageById(ui.readCurrentId);
          if (p) toggleReadTimer(p);
        } else if (ev.key === "ArrowLeft") {
          moveReadItem(-1);
        } else if (ev.key === "ArrowRight") {
          moveReadItem(1);
        }
      } else if (ui.activeTab === "trans" && !ui.transOverviewMode) {
        if (ev.code === "Space") {
          ev.preventDefault();
          toggleTransFlashTimer();
        } else if (ev.key === "ArrowLeft") {
          moveTransItem(-1);
        } else if (ev.key === "ArrowRight") {
          moveTransItem(1);
        }
      }
    });

    // 渲染初始总览视图
    renderActiveView();
  }

  init();
})();
