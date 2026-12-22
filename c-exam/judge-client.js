/* ============================================================================
 * 浏览器端 C 语言 WASM 判题桥接模块 (judge-client.js)
 * 说明：
 *   1. 基于 @yowasp/clang（LLVM 22 + LLD + musl wasi-libc）自托管 WebAssembly 编译内核。
 *   2. 将 WasmJudgeClient 与 compare.js 统一封装为 window.CloudJudge 契约，
 *      供 app.js 零耦合调用（无需 SharedArrayBuffer、无需 COOP/COEP 响应头）。
 *   3. 首次访问下载约 22.4 MB 压缩资源并写入 Browser Cache API，之后刷新或
 *      TLE 死循环强杀重建 Worker 均可直接命中本地缓存秒级恢复。
 * ============================================================================ */
import { WasmJudgeClient } from "./wasm-judge-client.js";
import {
  compareStrict,
  compareFloatEps,
  compareUnorderedLines,
  compareByMode,
} from "./compare.js";

// 判题结果英文代码与中文说明映射（与 exam-system/app/judge.py 保持一致）
const VERDICT_TEXT = {
  AC: "通过",
  PE: "格式错误",
  WA: "答案错误",
  TLE: "时间超限",
  MLE: "内存超限",
  OLE: "输出超限",
  RE: "运行错误",
  CE: "编译错误",
  SYS: "系统错误",
};

const listeners = new Set();

// 当前编译引擎状态快照（供前端开始页与考试页横幅订阅展示）
const state = {
  ready: false,
  loading: false,
  progress: 0,
  stage: "idle",
  message: "正在准备加载浏览器端 C 编译器…",
  error: "",
  fromCache: false,
  engineName: "yowasp-clang-wasm",
  isStub: false,
};

/** 获取状态浅拷贝，防止外部误改内部对象 */
function getStatus() {
  return Object.assign({}, state);
}

/** 合并状态并广播给全部订阅监听器 */
function emitStatus(patch) {
  Object.assign(state, patch);
  const snap = getStatus();
  listeners.forEach((fn) => {
    try {
      fn(snap);
    } catch (e) {
      // 单个 UI 监听器异常不影响判题主流程
    }
  });
  return snap;
}

/** 订阅编译器加载状态变化（注册后立刻回放一次当前状态） */
function onStatusChange(listener) {
  if (typeof listener !== "function") {
    return function () {};
  }
  listeners.add(listener);
  try {
    listener(getStatus());
  } catch (e) {}
  return function () {
    listeners.delete(listener);
  };
}

// 实例化底层 @yowasp/clang Web Worker 控制器（相对路径兼容任意二级子目录托管）
const engine = new WasmJudgeClient({
  workerUrl: new URL("./judge-worker.js", import.meta.url),
  wasmBaseUrl: new URL("./wasm/", import.meta.url),
  onStatus: (ev) => {
    const stage = ev.stage || "downloading";
    const pct = Number.isFinite(Number(ev.progress)) ? Number(ev.progress) : state.progress;
    const fromCache = Boolean(ev.fromCache);
    if (stage === "ready") {
      emitStatus({
        ready: true,
        loading: false,
        progress: 100,
        stage: "ready",
        fromCache: fromCache,
        error: "",
        message: ev.message || "浏览器端 C 编译器已就绪（已本地缓存，提交即可真编译评测）",
      });
    } else if (stage === "error") {
      emitStatus({
        ready: false,
        loading: false,
        stage: "error",
        error: ev.message || "编译引擎加载失败",
        message: ev.message || "编译引擎加载失败",
      });
    } else {
      emitStatus({
        ready: false,
        loading: true,
        progress: Math.max(0, Math.min(99, pct)),
        stage: stage,
        fromCache: fromCache,
        error: "",
        message: ev.message || "正在初始化浏览器端 C 编译器…",
      });
    }
  },
});

let initTask = null;

/**
 * 初始化并预热浏览器端 WASM C 编译器（幂等；加载失败后可再次调用重试）
 */
async function init(options) {
  const onStatus = options && typeof options.onStatus === "function" ? options.onStatus : null;
  if (onStatus) {
    onStatus(getStatus());
  }
  if (state.ready) {
    return getStatus();
  }
  if (initTask) {
    return initTask;
  }

  emitStatus({
    ready: false,
    loading: true,
    progress: Math.max(0, state.progress || 0),
    stage: "downloading",
    error: "",
    message: "正在读取编译引擎清单…",
  });

  initTask = engine
    .init()
    .then(() => {
      const snap = emitStatus({
        ready: true,
        loading: false,
        progress: 100,
        stage: "ready",
        error: "",
        message: state.message && state.stage === "ready"
          ? state.message
          : "浏览器端 C 编译器已就绪（已本地缓存，提交即可真编译评测）",
      });
      if (onStatus) onStatus(snap);
      return snap;
    })
    .catch((err) => {
      const msg = String((err && err.message) || err || "编译引擎初始化失败");
      const snap = emitStatus({
        ready: false,
        loading: false,
        stage: "error",
        error: msg,
        message: msg,
      });
      if (onStatus) onStatus(snap);
      throw err;
    })
    .finally(() => {
      initTask = null;
    });

  return initTask;
}

/**
 * 评测一道 C 语言编程题的全部测试点
 * @param {object} params
 * @param {string} params.code           - 学生提交的 C 源码
 * @param {Array<{input:string, output:string}>} params.tests - 测试点数组
 * @param {number} [params.timeLimitMs=1000]  - 单测试点时限（毫秒）
 * @param {number} [params.memoryLimitMb=128] - 内存限制（MB）
 * @param {string} [params.judgeMode="standard"] - standard | float_eps | unordered_lines
 * @param {Function} [params.onProgress] - 评测进度回调
 */
async function judgeProblem(params) {
  const opts = params || {};
  const tests = Array.isArray(opts.tests) ? opts.tests : [];
  const reportProgress = typeof opts.onProgress === "function" ? opts.onProgress : null;

  // 若用户提前点击提交而引擎尚未完成初始化，先平滑等待初始化完成
  if (!state.ready) {
    if (reportProgress) {
      reportProgress({
        stage: "init",
        caseIndex: 0,
        totalCases: tests.length,
        message: "正在等待浏览器端 C 编译器就绪（首次加载完成后会自动缓存）…",
      });
    }
    await init();
  }

  if (reportProgress) {
    reportProgress({
      stage: "compiling",
      caseIndex: 0,
      totalCases: tests.length,
      message: "正在浏览器内用 Clang 编译并运行 " + tests.length + " 组测试数据…",
    });
  }

  const res = await engine.judge({
    code: String(opts.code || ""),
    tests: tests,
    timeLimitMs: Number(opts.timeLimitMs || 1000),
    memoryLimitMb: Number(opts.memoryLimitMb || 128),
    judgeMode: String(opts.judgeMode || "standard"),
    stopOnFirstFailure: true,
  });

  const verdict = res.verdict || "SYS";
  return {
    verdict: verdict,
    verdict_text: VERDICT_TEXT[verdict] || verdict,
    detail: res.detail || "",
    cases: Array.isArray(res.cases) ? res.cases : [],
    compile_ms: Number(res.compile_ms || 0),
    total_ms: Number(res.total_ms || 0),
  };
}

/** 可选：自定义输入自测运行 */
async function runCustom(params) {
  const opts = params || {};
  if (!state.ready) await init();
  const res = await engine.runCustom({
    code: String(opts.code || ""),
    stdin: String(opts.stdin || ""),
    timeLimitMs: Number(opts.timeLimitMs || 2000),
    memoryLimitMb: Number(opts.memoryLimitMb || 128),
  });
  const verdict = res.verdict || "SYS";
  return Object.assign({}, res, {
    verdict: verdict,
    verdict_text: VERDICT_TEXT[verdict] || verdict,
  });
}

// 挂载到全局，遵循既有 window.CloudJudge 接口契约
const api = {
  VERDICT_TEXT: VERDICT_TEXT,
  compareStrict: compareStrict,
  compareFloatEps: compareFloatEps,
  compareUnorderedLines: compareUnorderedLines,
  compareByMode: compareByMode,
  getStatus: getStatus,
  onStatusChange: onStatusChange,
  init: init,
  judgeProblem: judgeProblem,
  runCustom: runCustom,
  clearCache: () => WasmJudgeClient.clearCache(),
};

window.CloudJudge = api;
window.CloudJudgeReady = Promise.resolve(api);
window.dispatchEvent(new CustomEvent("cloudjudge:ready", { detail: api }));
