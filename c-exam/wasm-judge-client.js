/**
 * 主线程判题控制器（judge-client.js）
 * 职责：
 * 1. 管理后台判题 Web Worker 的生命周期（懒加载初始化、串行队列调度）
 * 2. 通过独立墙钟定时器 + worker.terminate() 强杀死循环（如 while(1){}），精准返回 TLE 且不卡顿浏览器主线程
 * 3. TLE 强杀后自动重建全新 Worker（命中 Cache API 秒级恢复，无需重复下载）
 * 4. 透传编译引擎下载/初始化进度回调，供前端渲染加载进度条
 */

const DEFAULT_CACHE_NAME = "c-exam-wasm-clang-v1";

export class WasmJudgeClient {
  /**
   * @param {object} options 配置项
   * @param {string|URL} [options.workerUrl] judge-worker.js 的 URL（默认与本文件同目录）
   * @param {string|URL} [options.wasmBaseUrl] wasm 资源目录 URL（默认同目录下 ./wasm/）
   * @param {string} [options.cacheName] Cache API 缓存名称
   * @param {number} [options.compileTimeoutMs] 单次编译超时毫秒（默认 30000）
   * @param {number} [options.caseTimeoutGraceMs] 单测点墙钟宽限毫秒，抵消浏览器调度抖动（默认 200）
   * @param {(ev:{stage:string,progress:number,message:string})=>void} [options.onStatus] 状态回调
   */
  constructor(options = {}) {
    this.workerUrl = options.workerUrl || new URL("./judge-worker.js", import.meta.url);
    // 统一转为字符串，避免调用方传入 URL 对象时在 worker.postMessage 中触发 DataCloneError
    this.wasmBaseUrl = String(
      options.wasmBaseUrl || new URL("./wasm/", this.workerUrl).href
    );
    this.cacheName = options.cacheName || DEFAULT_CACHE_NAME;
    this.compileTimeoutMs = options.compileTimeoutMs ?? 30000;
    this.caseTimeoutGraceMs = options.caseTimeoutGraceMs ?? 200;
    this.onStatus = typeof options.onStatus === "function" ? options.onStatus : null;

    this._worker = null;
    this._ready = false;
    this._readyPromise = null;
    this._seq = 0;
    this._queue = Promise.resolve();
    this._activeTask = null;
  }

  /** 创建底层 ES Module Web Worker 实例 */
  _spawnWorker() {
    this._terminateWorkerQuietly();
    const w = new Worker(this.workerUrl, { type: "module" });
    w.onmessage = (ev) => this._handleMessage(ev.data || {});
    w.onerror = (err) => {
      const msg = err && err.message ? err.message : "判题 Worker 运行异常";
      this._failActiveTask(new Error(msg));
      this._terminateWorkerQuietly();
    };
    this._worker = w;
    this._ready = false;
    return w;
  }

  /** 静默销毁当前 Worker 并清理挂起定时器 */
  _terminateWorkerQuietly() {
    this._clearTimers();
    if (this._worker) {
      try {
        this._worker.terminate();
      } catch {
        // 忽略重复 terminate 错误
      }
      this._worker = null;
    }
    this._ready = false;
    this._readyPromise = null;
  }

  /** 清理当前任务的编译/单测试点定时器 */
  _clearTimers() {
    if (this._activeTask) {
      if (this._activeTask.compileTimer) {
        clearTimeout(this._activeTask.compileTimer);
        this._activeTask.compileTimer = null;
      }
      if (this._activeTask.caseTimer) {
        clearTimeout(this._activeTask.caseTimer);
        this._activeTask.caseTimer = null;
      }
    }
  }

  /** 将异常通知当前正在等待的任务 */
  _failActiveTask(err) {
    const task = this._activeTask;
    if (!task) return;
    this._clearTimers();
    this._activeTask = null;
    task.reject(err);
  }

  /** 处理来自 Worker 的全部事件 */
  _handleMessage(msg) {
    if (msg.type === "status") {
      if (this.onStatus) {
        this.onStatus(msg);
      }
      return;
    }

    const task = this._activeTask;
    if (!task || (msg.id !== undefined && msg.id !== task.id)) {
      return;
    }

    if (msg.type === "init_done") {
      this._clearTimers();
      this._ready = true;
      this._activeTask = null;
      task.resolve();
      return;
    }

    if (msg.type === "stage") {
      if (msg.stage === "compiling") {
        // 开启编译超时保护
        if (task.compileTimer) clearTimeout(task.compileTimer);
        task.compileTimer = setTimeout(() => {
          this._handleCompileTimeout();
        }, this.compileTimeoutMs);
      } else if (msg.stage === "running") {
        // 编译完成，取消编译定时器并记录 compile_ms
        if (task.compileTimer) {
          clearTimeout(task.compileTimer);
          task.compileTimer = null;
        }
        task.compileMs = msg.compile_ms || 0;
      }
      return;
    }

    if (msg.type === "case_start") {
      // 为当前测试点启动独立的墙钟限时器（强杀死循环）
      if (task.caseTimer) clearTimeout(task.caseTimer);
      task.currentCaseIndex = msg.index;
      task.currentCaseLimitMs = msg.timeLimitMs || task.timeLimitMs;
      const hardMs = Math.max(200, task.currentCaseLimitMs) + this.caseTimeoutGraceMs;
      task.caseTimer = setTimeout(() => {
        this._handleCaseTimeout();
      }, hardMs);
      return;
    }

    if (msg.type === "case_done") {
      if (task.caseTimer) {
        clearTimeout(task.caseTimer);
        task.caseTimer = null;
      }
      if (msg.caseResult) {
        task.completedCases.push(msg.caseResult);
      }
      return;
    }

    if (msg.type === "result") {
      this._clearTimers();
      this._activeTask = null;
      task.resolve(msg.result);
      return;
    }

    if (msg.type === "error") {
      this._failActiveTask(new Error(msg.error || "判题 Worker 执行失败"));
    }
  }

  /** 编译阶段超时处理：强杀 Worker 并返回 CE，同时后台预热新 Worker */
  _handleCompileTimeout() {
    const task = this._activeTask;
    if (!task) return;
    this._terminateWorkerQuietly();
    this._activeTask = null;

    const result =
      task.kind === "run"
        ? {
            verdict: "CE",
            detail: `编译超时（超过 ${Math.round(this.compileTimeoutMs / 1000)} 秒）`,
            stdout: "",
            stderr: `编译超时（超过 ${Math.round(this.compileTimeoutMs / 1000)} 秒）`,
            time_ms: 0,
            mem_kb: 0,
            compile_ms: this.compileTimeoutMs,
          }
        : {
            verdict: "CE",
            detail: `编译超时（超过 ${Math.round(this.compileTimeoutMs / 1000)} 秒），请检查代码`,
            cases: [],
            compile_ms: this.compileTimeoutMs,
            total_ms: 0,
          };

    task.resolve(result);
    // 后台静默重建新 Worker，避免下次判题冷启动
    this._respawnInBackground();
  }

  /**
   * 单个测试点超时处理（如 while(1){} 死循环）：
   * 立即 terminate() 强杀卡死的 Worker -> 拼装标准 TLE 结果 -> 后台自动重建新 Worker
   */
  _handleCaseTimeout() {
    const task = this._activeTask;
    if (!task) return;

    const idx = task.currentCaseIndex || task.completedCases.length + 1;
    const limitMs = task.currentCaseLimitMs || task.timeLimitMs || 1000;
    const completed = [...task.completedCases];
    const compileMs = task.compileMs || 0;

    // 1. 强杀死循环 Worker
    this._terminateWorkerQuietly();
    this._activeTask = null;

    // 2. 返回对齐 judge.py 契约的 TLE 结构
    if (task.kind === "run") {
      task.resolve({
        verdict: "TLE",
        detail: `运行超时（超过 ${limitMs} ms，可能存在死循环）`,
        stdout: "",
        stderr: `运行超时（超过 ${limitMs} ms）`,
        time_ms: limitMs,
        mem_kb: 0,
        compile_ms: compileMs,
      });
    } else {
      completed.push({
        index: idx,
        verdict: "TLE",
        time_ms: limitMs,
        mem_kb: 0,
        stdout: "",
        stderr: "",
      });
      const totalMs =
        Math.round(completed.reduce((s, c) => s + (c.time_ms || 0), 0) * 10) / 10;
      task.resolve({
        verdict: "TLE",
        detail: "",
        cases: completed,
        compile_ms: compileMs,
        total_ms: totalMs,
      });
    }

    // 3. 后台静默重建 Worker（命中 Cache API 秒级恢复）
    this._respawnInBackground();
  }

  /** 强杀后在后台预热新 Worker（不阻塞当前返回结果） */
  _respawnInBackground() {
    this.init().catch(() => {
      // 若此时用户已关闭或销毁，静默忽略
    });
  }

  /**
   * 初始化并预热编译引擎（幂等；多次调用复用同一个 Promise）
   */
  init() {
    if (this._ready && this._worker) {
      return Promise.resolve();
    }
    if (this._readyPromise) {
      return this._readyPromise;
    }

    const p = this._enqueue(async () => {
      if (this._ready && this._worker) return;
      const w = this._spawnWorker();
      const id = ++this._seq;
      await new Promise((resolve, reject) => {
        this._activeTask = { id, kind: "init", resolve, reject, completedCases: [] };
        w.postMessage({
          type: "init",
          id,
          wasmBaseUrl: this.wasmBaseUrl,
          cacheName: this.cacheName,
        });
      });
    });

    this._readyPromise = p.catch((err) => {
      this._readyPromise = null;
      throw err;
    });
    return this._readyPromise;
  }

  /** 将异步任务串行排入队列，保证同一时间只有一个任务占用 Worker */
  _enqueue(fn) {
    const run = this._queue.then(fn, fn);
    this._queue = run.catch(() => {});
    return run;
  }

  /**
   * 评测一道题目的全部测试点
   * @param {object} params
   * @param {string} params.code 学生 C 源码
   * @param {Array<{input:string, output:string}>} params.tests 测试点列表
   * @param {number} [params.timeLimitMs=1000] 单测点时限（毫秒）
   * @param {number} [params.memoryLimitMb=128] 内存限制（MB）
   * @param {string} [params.judgeMode="standard"] 比对模式（standard / float_eps / unordered_lines）
   * @param {boolean} [params.stopOnFirstFailure=true] 是否遇首个非 AC 即停止
   * @returns {Promise<{verdict:string, detail:string, cases:Array, compile_ms:number, total_ms:number}>}
   */
  judge({
    code,
    tests = [],
    timeLimitMs = 1000,
    memoryLimitMb = 128,
    judgeMode = "standard",
    stopOnFirstFailure = true,
  }) {
    return this._enqueue(async () => {
      if (!this._ready || !this._worker) {
        const w = this._spawnWorker();
        const initId = ++this._seq;
        await new Promise((resolve, reject) => {
          this._activeTask = { id: initId, kind: "init", resolve, reject, completedCases: [] };
          w.postMessage({
            type: "init",
            id: initId,
            wasmBaseUrl: this.wasmBaseUrl,
            cacheName: this.cacheName,
          });
        });
      }

      const id = ++this._seq;
      return await new Promise((resolve, reject) => {
        this._activeTask = {
          id,
          kind: "judge",
          timeLimitMs,
          compileMs: 0,
          completedCases: [],
          currentCaseIndex: 0,
          currentCaseLimitMs: timeLimitMs,
          compileTimer: null,
          caseTimer: null,
          resolve,
          reject,
        };
        this._worker.postMessage({
          type: "judge",
          id,
          code,
          tests,
          timeLimitMs,
          memoryLimitMb,
          judgeMode,
          stopOnFirstFailure,
          wasmBaseUrl: this.wasmBaseUrl,
          cacheName: this.cacheName,
        });
      });
    });
  }

  /**
   * 自测运行（自定义输入 stdin，直接返回 stdout / stderr / verdict）
   */
  runCustom({ code, stdin = "", timeLimitMs = 2000, memoryLimitMb = 128 }) {
    return this._enqueue(async () => {
      if (!this._ready || !this._worker) {
        const w = this._spawnWorker();
        const initId = ++this._seq;
        await new Promise((resolve, reject) => {
          this._activeTask = { id: initId, kind: "init", resolve, reject, completedCases: [] };
          w.postMessage({
            type: "init",
            id: initId,
            wasmBaseUrl: this.wasmBaseUrl,
            cacheName: this.cacheName,
          });
        });
      }

      const id = ++this._seq;
      return await new Promise((resolve, reject) => {
        this._activeTask = {
          id,
          kind: "run",
          timeLimitMs,
          compileMs: 0,
          completedCases: [],
          currentCaseIndex: 1,
          currentCaseLimitMs: timeLimitMs,
          compileTimer: null,
          caseTimer: null,
          resolve,
          reject,
        };
        this._worker.postMessage({
          type: "run",
          id,
          code,
          stdin,
          timeLimitMs,
          memoryLimitMb,
          wasmBaseUrl: this.wasmBaseUrl,
          cacheName: this.cacheName,
        });
      });
    });
  }

  /** 主动销毁控制器与后台 Worker */
  dispose() {
    this._failActiveTask(new Error("判题控制器已销毁"));
    this._terminateWorkerQuietly();
  }

  /** 清理浏览器 Cache API 中保存的 WASM 引擎缓存 */
  static async clearCache(cacheName = DEFAULT_CACHE_NAME) {
    if (typeof caches !== "undefined" && caches && typeof caches.delete === "function") {
      return await caches.delete(cacheName);
    }
    return false;
  }
}

export default WasmJudgeClient;
