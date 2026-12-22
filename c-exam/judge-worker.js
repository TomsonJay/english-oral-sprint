/**
 * 浏览器端 WebAssembly C 判题 Web Worker（judge-worker.js）
 * 特点：
 * - 纯 ES Module Web Worker，完全不依赖 SharedArrayBuffer 与 COOP/COEP 响应头，可直接部署在纯静态 GitHub Pages
 * - 内置 Cache API 持久化缓存 + 分片 gzip 流式解压（DecompressionStream），仅首次加载下载约 22.4 MB
 * - 实时上报下载/编译/运行进度事件 { type: "status", stage, progress, message }
 * - 严格对齐 exam-system/app/judge.py 的判定语义（AC / PE / WA / TLE / MLE / OLE / RE / CE）
 */

import { compareByMode, VERDICT_ORDER } from "./compare.js";
import { runWasiModule, DEFAULT_OUTPUT_CAP } from "./wasi-shim.js";

// 默认 Cache API 缓存名称（随引擎版本变更可自动失效旧缓存）
const DEFAULT_CACHE_NAME = "c-exam-wasm-clang-v1";

/**
 * 兼容国产 C 教材 / Dev-C++ 习惯的 gets() 垫片头文件（仅在编译用户代码时通过 -include 注入）
 * 说明：C11 标准移除了 gets()，但题库中有 32 题历史参考答案及大量初学者代码仍使用 gets(s)。
 */
const EXAM_COMPAT_HEADER = `
#ifndef __EXAM_WASM_COMPAT_H__
#define __EXAM_WASM_COMPAT_H__
#include <stdio.h>
static inline char *__exam_compat_gets(char *s) {
  if (!s) return NULL;
  char *p = s;
  int c;
  while ((c = getchar()) != EOF && c != '\\n') {
    if (c != '\\r') *p++ = (char)c;
  }
  if (c == EOF && p == s) return NULL;
  *p = '\\0';
  return s;
}
#define gets(s) __exam_compat_gets(s)
#endif
`;

// 引擎单例状态
let initialized = false;
let initPromise = null;
let runClangFn = null;
const utf8Decoder = new TextDecoder("utf-8", { fatal: false });

/** 向主线程发送状态/进度消息 */
function emitStatus(stage, progress, message, extra = {}) {
  self.postMessage({
    type: "status",
    stage,
    progress,
    message,
    ...extra,
  });
}

/** 安全打开浏览器 Cache API（在非安全上下文或隐私模式不可用时降级返回 null） */
async function openSafeCache(cacheName) {
  try {
    if (typeof caches !== "undefined" && caches && typeof caches.open === "function") {
      return await caches.open(cacheName);
    }
  } catch {
    // 忽略 Cache API 不可用错误，直接回退网络请求
  }
  return null;
}

/**
 * 带 Cache API 缓存与进度统计的单个分片拉取函数
 */
async function fetchChunkWithCache(origFetch, cache, url, onBytes) {
  let resp = null;
  if (cache) {
    try {
      resp = await cache.match(url);
    } catch {
      resp = null;
    }
  }

  let fromCache = Boolean(resp && resp.ok);
  if (!fromCache) {
    resp = await origFetch(url);
    if (!resp.ok) {
      throw new Error(`拉取编译引擎资源失败 (${resp.status}): ${url}`);
    }
    if (cache) {
      try {
        // 克隆一份写入 Cache API，原响应流继续供下方读取
        await cache.put(url, resp.clone());
      } catch {
        // 配额不足或策略受限时忽略写入错误
      }
    }
  }

  // 流式读取以便精确上报下载进度
  if (!resp.body || typeof resp.body.getReader !== "function") {
    const buf = new Uint8Array(await resp.arrayBuffer());
    onBytes(buf.byteLength, fromCache);
    return buf;
  }

  const reader = resp.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.byteLength;
    onBytes(value.byteLength, fromCache);
  }
  const merged = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    merged.set(c, off);
    off += c.byteLength;
  }
  return merged;
}

/**
 * 将多个压缩分片按顺序拼成 ReadableStream，并通过浏览器原生 DecompressionStream("gzip") 流式解压
 */
function createChunkedGzipResponse(partBuffers, contentType) {
  const compressedStream = new ReadableStream({
    start(controller) {
      for (const buf of partBuffers) {
        controller.enqueue(buf);
      }
      controller.close();
    },
  });
  const decompressedStream = compressedStream.pipeThrough(new DecompressionStream("gzip"));
  return new Response(decompressedStream, {
    status: 200,
    headers: {
      "Content-Type": contentType || "application/octet-stream",
    },
  });
}

/**
 * 初始化 @yowasp/clang WebAssembly 编译引擎：
 * 1. 读取 manifest.json
 * 2. 在动态导入 bundle.js 前劫持 globalThis.fetch，透明实现 Cache API 缓存 + gzip 分片解压 + 精确进度条
 * 3. 预热一次空编译以完成 WASM 模块编译与 sysroot 解包
 */
async function initEngine(wasmBaseUrl, cacheName = DEFAULT_CACHE_NAME) {
  if (initialized) {
    emitStatus("ready", 100, "C 语言编译引擎已就绪");
    return;
  }
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const baseUrl = new URL(
      wasmBaseUrl ? (wasmBaseUrl.endsWith("/") ? wasmBaseUrl : wasmBaseUrl + "/") : "./wasm/",
      import.meta.url
    ).href;

    emitStatus("downloading", 0, "正在读取编译引擎清单...");
    const origFetch = globalThis.fetch.bind(globalThis);
    const cache = await openSafeCache(cacheName);

    // 1. 拉取 manifest.json（带缓存降级）
    const manifestUrl = new URL("manifest.json", baseUrl).href;
    const manifestResp = await origFetch(manifestUrl);
    if (!manifestResp.ok) {
      throw new Error(`无法加载引擎清单 manifest.json (${manifestResp.status})`);
    }
    const manifest = await manifestResp.json();
    const totalDownloadBytes = manifest.totalDownloadBytes || 23450000;

    let loadedBytes = 0;
    let lastEmitTime = 0;
    let emittedCompiling = false;
    const reportProgress = (deltaBytes, fromCache) => {
      loadedBytes += deltaBytes;
      const now = performance.now();
      const pct = Math.min(92, Math.floor((loadedBytes / totalDownloadBytes) * 92));
      if (now - lastEmitTime >= 80 || loadedBytes >= totalDownloadBytes) {
        lastEmitTime = now;
        const mbDone = (loadedBytes / 1048576).toFixed(1);
        const mbTotal = (totalDownloadBytes / 1048576).toFixed(1);
        emitStatus(
          "downloading",
          pct,
          fromCache
            ? `正在从本地缓存加载编译引擎 (${mbDone}/${mbTotal} MB)...`
            : `正在下载 C 语言编译引擎 (${mbDone}/${mbTotal} MB)...`,
          { loadedBytes, totalBytes: totalDownloadBytes, fromCache }
        );
        // 资源全部分片读取完毕后平滑切换到内核编译阶段，确保进度条单调递增
        if (!emittedCompiling && loadedBytes >= totalDownloadBytes * 0.98) {
          emittedCompiling = true;
          emitStatus("compiling_engine", 95, "正在初始化 LLVM/Clang 编译内核...", { fromCache });
        }
      }
    };

    // 2. 安装 fetch 拦截器（必须在 import bundle.js 之前完成，因为 bundle.js 会在加载时捕获 globalThis.fetch）
    const assetsMap = manifest.assets || {};
    globalThis.fetch = async (input, init) => {
      const urlStr = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (urlStr && urlStr.startsWith(baseUrl)) {
        const fileName = urlStr.slice(baseUrl.length).split("?")[0];
        // 若命中 manifest 中的分片 gzip 资源，则先从缓存/网络拉取全部分片，再流式解压返回
        if (Object.prototype.hasOwnProperty.call(assetsMap, fileName)) {
          const spec = assetsMap[fileName];
          const partBuffers = await Promise.all(
            spec.parts.map((p) =>
              fetchChunkWithCache(origFetch, cache, new URL(p.file, baseUrl).href, reportProgress)
            )
          );
          if (spec.gzip) {
            return createChunkedGzipResponse(partBuffers, spec.contentType);
          }
          const total = partBuffers.reduce((s, b) => s + b.byteLength, 0);
          const merged = new Uint8Array(total);
          let off = 0;
          for (const b of partBuffers) {
            merged.set(b, off);
            off += b.byteLength;
          }
          return new Response(merged, {
            status: 200,
            headers: { "Content-Type": spec.contentType || "application/octet-stream" },
          });
        }
        // 其他小文件（如 llvm.core2/3/4.wasm）同样走 Cache API
        if (fileName.endsWith(".wasm")) {
          const buf = await fetchChunkWithCache(origFetch, cache, urlStr, reportProgress);
          return new Response(buf, {
            status: 200,
            headers: { "Content-Type": "application/wasm" },
          });
        }
      }
      return origFetch(input, init);
    };

    // 3. 动态导入 @yowasp/clang bundle.js
    const bundleUrl = new URL("bundle.js", baseUrl).href;
    const mod = await import(bundleUrl);
    runClangFn = mod.runClang;

    // 4. 执行一次极简预热编译，触发 WASM 模块流式拉取/缓存命中、编译与 sysroot 解包
    await runClangFn(
      ["clang", "-O0", "-w", "warm.c", "-o", "warm.wasm"],
      { "warm.c": "int main(void){return 0;}\n" },
      {
        fetchProgress: () => {},
        stdout: () => {},
        stderr: () => {},
      }
    );

    initialized = true;
    emitStatus("ready", 100, "C 语言编译引擎已就绪");
  })();

  try {
    await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

/**
 * 编译用户提交的 C 源代码，返回 { ok, module, error, compileMs }
 */
async function compileUserC(code) {
  const t0 = performance.now();
  let stderrText = "";
  let stdoutText = "";
  const decOut = new TextDecoder("utf-8", { fatal: false });
  const decErr = new TextDecoder("utf-8", { fatal: false });

  const files = {
    "main.c": String(code ?? ""),
    "__exam_compat.h": EXAM_COMPAT_HEADER,
  };

  // 编译参数说明：
  // -O2: 保持与 judge.py 一致的优化等级
  // -std=gnu11: 兼容 C99/C11 与常用 GNU 扩展
  // -w -Wno-implicit-function-declaration: 兼容部分旧教材/Dev-C++ 写法
  // -include __exam_compat.h: 补充 gets() 兼容
  // -Wl,-z,stack-size=8388608: 将 WASM 栈从默认 64KB 扩大至 8MB，防止局部大数组爆栈
  const args = [
    "clang",
    "-O2",
    "-std=gnu11",
    "-w",
    "-Wno-implicit-function-declaration",
    "-include",
    "__exam_compat.h",
    "-Wl,-z,stack-size=8388608",
    "main.c",
    "-o",
    "main.wasm",
    "-lm",
  ];

  try {
    const outFiles = await runClangFn(args, files, {
      stdout: (bytes) => {
        if (bytes) stdoutText += decOut.decode(bytes, { stream: true });
      },
      stderr: (bytes) => {
        if (bytes) stderrText += decErr.decode(bytes, { stream: true });
      },
    });
    const compileMs = Math.round(performance.now() - t0);
    const wasmBytes = outFiles["main.wasm"];
    if (!wasmBytes || wasmBytes.byteLength === 0) {
      const detail = (stderrText || stdoutText || "编译未生成可执行模块").trim().slice(0, 4000);
      return { ok: false, module: null, error: detail, compileMs };
    }
    const wasmModule = await WebAssembly.compile(wasmBytes);
    return { ok: true, module: wasmModule, error: "", compileMs };
  } catch (err) {
    const compileMs = Math.round(performance.now() - t0);
    const rawMsg = (stderrText || stdoutText || (err && err.message) || String(err)).trim();
    return { ok: false, module: null, error: rawMsg.slice(0, 4000) || "编译失败", compileMs };
  }
}

/**
 * 处理判题请求（完全对齐 judge.py 的 judge_problem 返回结构）
 */
async function handleJudge(msg) {
  const {
    id,
    code,
    tests = [],
    timeLimitMs = 1000,
    memoryLimitMb = 128,
    judgeMode = "standard",
    stopOnFirstFailure = true,
  } = msg;

  // 1. 通知主线程进入编译阶段（主线程开启编译超时保护）
  self.postMessage({ type: "stage", id, stage: "compiling" });
  const comp = await compileUserC(code);
  if (!comp.ok) {
    self.postMessage({
      type: "result",
      id,
      result: {
        verdict: "CE",
        detail: comp.error,
        cases: [],
        compile_ms: comp.compileMs,
        total_ms: 0,
      },
    });
    return;
  }

  // 2. 通知主线程进入测试点运行阶段
  self.postMessage({ type: "stage", id, stage: "running", compile_ms: comp.compileMs });

  const memLimitBytes = (memoryLimitMb || 128) * 1024 * 1024;
  const cases = [];
  let worst = "AC";
  let totalMs = 0;

  for (let i = 0; i < tests.length; i++) {
    const tc = tests[i] || {};
    // 运行前通知主线程开启当前测试点的独立墙钟超时计时器（防止 while(1){} 死循环）
    self.postMessage({
      type: "case_start",
      id,
      index: i + 1,
      total: tests.length,
      timeLimitMs,
    });

    const r = await runWasiModule(comp.module, {
      args: ["main.wasm"],
      stdin: tc.input ?? "",
      outputCap: DEFAULT_OUTPUT_CAP,
      memLimitBytes,
    });

    const timeMs = Math.round(r.timeMs * 10) / 10;
    totalMs += timeMs;

    let v;
    if (r.status === "OK") {
      if (timeMs > timeLimitMs) {
        v = "TLE";
      } else {
        v = compareByMode(tc.output ?? "", r.stdout, judgeMode);
      }
    } else {
      v = r.status;
    }

    const caseResult = {
      index: i + 1,
      verdict: v,
      time_ms: timeMs,
      mem_kb: Math.floor(r.memBytes / 1024),
      stdout: r.stdout.slice(0, 2000),
      stderr: (r.stderr || r.error || "").slice(0, 1000),
    };
    cases.push(caseResult);

    // 通知主线程当前测试点已结束，取消该测试点超时计时器
    self.postMessage({ type: "case_done", id, caseResult });

    if ((VERDICT_ORDER[v] ?? 9) > (VERDICT_ORDER[worst] ?? 0)) {
      worst = v;
    }
    if (stopOnFirstFailure && v !== "AC") {
      break;
    }
  }

  self.postMessage({
    type: "result",
    id,
    result: {
      verdict: worst,
      detail: "",
      cases,
      compile_ms: comp.compileMs,
      total_ms: Math.round(totalMs * 10) / 10,
    },
  });
}

/**
 * 处理学生自测运行请求（单组自定义 stdin，直接返回 stdout/stderr 与状态）
 */
async function handleRunCustom(msg) {
  const { id, code, stdin = "", timeLimitMs = 2000, memoryLimitMb = 128 } = msg;

  self.postMessage({ type: "stage", id, stage: "compiling" });
  const comp = await compileUserC(code);
  if (!comp.ok) {
    self.postMessage({
      type: "result",
      id,
      result: {
        verdict: "CE",
        detail: comp.error,
        stdout: "",
        stderr: comp.error,
        time_ms: 0,
        mem_kb: 0,
        compile_ms: comp.compileMs,
      },
    });
    return;
  }

  self.postMessage({ type: "stage", id, stage: "running", compile_ms: comp.compileMs });
  self.postMessage({ type: "case_start", id, index: 1, total: 1, timeLimitMs });

  const r = await runWasiModule(comp.module, {
    args: ["main.wasm"],
    stdin,
    outputCap: DEFAULT_OUTPUT_CAP,
    memLimitBytes: (memoryLimitMb || 128) * 1024 * 1024,
  });

  const timeMs = Math.round(r.timeMs * 10) / 10;
  const verdict = r.status === "OK" ? (timeMs > timeLimitMs ? "TLE" : "OK") : r.status;
  self.postMessage({
    type: "result",
    id,
    result: {
      verdict,
      detail: r.error || "",
      stdout: r.stdout,
      stderr: r.stderr || r.error || "",
      exit_code: r.exitCode,
      time_ms: timeMs,
      mem_kb: Math.floor(r.memBytes / 1024),
      compile_ms: comp.compileMs,
    },
  });
}

// Worker 消息主循环
self.onmessage = async (ev) => {
  const msg = ev.data || {};
  try {
    if (msg.type === "init") {
      await initEngine(msg.wasmBaseUrl, msg.cacheName || DEFAULT_CACHE_NAME);
      self.postMessage({ type: "init_done", id: msg.id });
    } else if (msg.type === "judge") {
      if (!initialized) {
        await initEngine(msg.wasmBaseUrl, msg.cacheName || DEFAULT_CACHE_NAME);
      }
      await handleJudge(msg);
    } else if (msg.type === "run") {
      if (!initialized) {
        await initEngine(msg.wasmBaseUrl, msg.cacheName || DEFAULT_CACHE_NAME);
      }
      await handleRunCustom(msg);
    }
  } catch (err) {
    self.postMessage({
      type: "error",
      id: msg.id,
      error: err && err.message ? err.message : String(err),
    });
  }
};
