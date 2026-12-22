/**
 * 纯 JS 零依赖 WASI Preview 1 运行时与内存虚拟文件系统（wasi-shim.js）
 * 同时兼容浏览器 Web Worker 与 Node.js，不依赖 SharedArrayBuffer。
 * 支持：
 * 1. 运行编译好的用户 C 程序（stdin / stdout / stderr 内存重定向、OLE 输出上限、MLE 内存检查、退出码/异常捕获）
 * 2. 运行 WASI 工具链程序（如 tyfkda/xcc 的 wcc 编译器，提供完整内存 VFS 目录/文件读写）
 */

const textEncoder = new TextEncoder();
const textDecoderUtf8 = new TextDecoder("utf-8", { fatal: false });

// WASI errno 常量
const ERRNO_SUCCESS = 0;
const ERRNO_BADF = 8;
const ERRNO_EXIST = 20;
const ERRNO_INVAL = 28;
const ERRNO_ISDIR = 31;
const ERRNO_NOENT = 44;
const ERRNO_NOSYS = 52;
const ERRNO_NOTDIR = 54;
const ERRNO_NOTEMPTY = 55;
const ERRNO_SPIPE = 70;

// WASI filetype 常量
const FILETYPE_CHARACTER_DEVICE = 2;
const FILETYPE_DIRECTORY = 3;
const FILETYPE_REGULAR_FILE = 4;

// WASI oflags 位掩码
const OFLAGS_CREAT = 1;
const OFLAGS_DIRECTORY = 2;
const OFLAGS_EXCL = 4;
const OFLAGS_TRUNC = 8;

// WASI fdflags 位掩码
const FDFLAGS_APPEND = 1;

// 默认输出上限（与 judge.py 的 OUTPUT_CAP = 4 MB 对齐）
export const DEFAULT_OUTPUT_CAP = 4 * 1024 * 1024;
export const DEFAULT_STDERR_CAP = 64 * 1024;

/** 正常调用 proc_exit 时抛出的控制流异常 */
export class WasiExit extends Error {
  constructor(code) {
    super(`WASI exit(${code})`);
    this.name = "WasiExit";
    this.code = code;
  }
}

/** 标准输出超过上限时立即中断执行（判定 OLE） */
export class WasiOleError extends Error {
  constructor() {
    super("Output Limit Exceeded");
    this.name = "WasiOleError";
  }
}

/** 线性内存超过上限时中断执行（判定 MLE） */
export class WasiMleError extends Error {
  constructor(bytes) {
    super(`Memory Limit Exceeded (${bytes} bytes)`);
    this.name = "WasiMleError";
    this.bytes = bytes;
  }
}

/** 规范化 POSIX 路径，去除多余斜杠、. 与 .. */
export function normalizePath(p) {
  if (!p) return "/";
  const parts = p.split("/");
  const out = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (out.length > 0) out.pop();
    } else {
      out.push(part);
    }
  }
  return "/" + out.join("/");
}

/** 拼接基准目录与相对/绝对路径 */
function resolvePath(baseDir, relPath) {
  if (!relPath) return normalizePath(baseDir);
  if (relPath.startsWith("/")) return normalizePath(relPath);
  return normalizePath(baseDir + "/" + relPath);
}

/**
 * 轻量内存虚拟文件系统（支持文件读写、创建目录、删除文件、克隆）
 */
export class MemFS {
  constructor() {
    // 目录集合（存储规范化绝对路径，如 "/", "/usr", "/usr/include"）
    this.dirs = new Set(["/"]);
    // 文件映射表：绝对路径 -> Uint8Array
    this.files = new Map();
  }

  /** 递归创建目录 */
  mkdirp(dirPath) {
    const norm = normalizePath(dirPath);
    if (norm === "/") return;
    const parts = norm.split("/").filter(Boolean);
    let cur = "";
    for (const part of parts) {
      cur += "/" + part;
      this.dirs.add(cur);
    }
  }

  /** 写入文件（自动创建父目录） */
  writeFile(filePath, data) {
    const norm = normalizePath(filePath);
    const slash = norm.lastIndexOf("/");
    const parent = slash > 0 ? norm.slice(0, slash) : "/";
    this.mkdirp(parent);
    const bytes =
      typeof data === "string"
        ? textEncoder.encode(data)
        : data instanceof Uint8Array
          ? data
          : new Uint8Array(data);
    this.files.set(norm, bytes);
  }

  /** 读取文件，不存在返回 null */
  readFile(filePath) {
    return this.files.get(normalizePath(filePath)) ?? null;
  }

  /** 删除文件 */
  unlink(filePath) {
    return this.files.delete(normalizePath(filePath));
  }

  /** 是否存在目录 */
  isDir(p) {
    return this.dirs.has(normalizePath(p));
  }

  /** 是否存在普通文件 */
  isFile(p) {
    return this.files.has(normalizePath(p));
  }

  /** 浅拷贝文件表（只读共享已加载的系统头文件/库字节数组，零开销隔离每次编译） */
  cloneShallow() {
    const copy = new MemFS();
    copy.dirs = new Set(this.dirs);
    copy.files = new Map(this.files);
    return copy;
  }
}

/** 合并若干 Uint8Array 块为单个 Uint8Array */
function concatChunks(chunks, totalBytes) {
  const out = new Uint8Array(totalBytes);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

/**
 * 构建 WASI Preview 1 importObject 并运行指定的 WebAssembly.Module
 * @param {WebAssembly.Module} wasmModule 已编译的 Wasm 模块
 * @param {object} options 运行配置
 * @returns {Promise<{exitCode:number, status:string, stdoutBytes:Uint8Array, stderrBytes:Uint8Array, stdout:string, stderr:string, memBytes:number, timeMs:number, error:string}>}
 */
export async function runWasiModule(wasmModule, options = {}) {
  const {
    args = ["program"],
    env = {},
    stdin = "",
    fs = null,
    preopens = fs ? { "/": "/" } : {},
    outputCap = DEFAULT_OUTPUT_CAP,
    stderrCap = DEFAULT_STDERR_CAP,
    memLimitBytes = 0,
  } = options;

  // 准备 stdin 字节流
  const stdinBytes =
    typeof stdin === "string"
      ? textEncoder.encode(stdin)
      : stdin instanceof Uint8Array
        ? stdin
        : new Uint8Array(0);
  let stdinPos = 0;

  // 准备 stdout / stderr 收集缓冲
  const stdoutChunks = [];
  let stdoutTotal = 0;
  const stderrChunks = [];
  let stderrTotal = 0;

  // 准备 argv / env 编码后的 UTF-8 字节数组（每项以 \0 结尾）
  const encodedArgs = args.map((s) => textEncoder.encode(String(s) + "\0"));
  const encodedEnv = Object.entries(env).map(([k, v]) =>
    textEncoder.encode(`${k}=${v}\0`)
  );

  // 文件描述符表：0=stdin, 1=stdout, 2=stderr, 3+=preopens 与打开的文件
  const fds = new Map();
  fds.set(0, { type: "stdin" });
  fds.set(1, { type: "stdout" });
  fds.set(2, { type: "stderr" });

  let nextFd = 3;
  for (const [guestPath, hostPath] of Object.entries(preopens)) {
    const normHost = normalizePath(hostPath);
    if (fs) fs.mkdirp(normHost);
    fds.set(nextFd++, {
      type: "preopen",
      guestPath,
      hostPath: normHost,
    });
  }

  // Wasm 实例线性内存引用（在 instantiate 后绑定）
  let memory = null;
  let peakMemBytes = 0;

  const getView = () => new DataView(memory.buffer);
  const getU8 = () => new Uint8Array(memory.buffer);

  /** 检查内存是否超出限制 */
  function checkMemoryLimit() {
    if (!memory) return;
    const cur = memory.buffer.byteLength;
    if (cur > peakMemBytes) peakMemBytes = cur;
    if (memLimitBytes > 0 && cur > memLimitBytes) {
      throw new WasiMleError(cur);
    }
  }

  /** 写入 WASI filestat 结构体（64 字节） */
  function writeFilestat(view, bufPtr, filetype, size) {
    // dev(8) + ino(8) + filetype(1) + pad(7) + nlink(8) + size(8) + atim(8) + mtim(8) + ctim(8) = 64 bytes
    for (let i = 0; i < 64; i += 8) {
      view.setBigUint64(bufPtr + i, 0n, true);
    }
    view.setUint8(bufPtr + 16, filetype);
    view.setBigUint64(bufPtr + 24, 1n, true);
    view.setBigUint64(bufPtr + 32, BigInt(size), true);
  }

  /** 将已打开的写缓冲区刷新回 MemFS */
  function flushFileDesc(entry) {
    if (entry && entry.type === "file" && entry.dirty && fs) {
      fs.writeFile(entry.path, entry.data.subarray(0, entry.size));
      entry.dirty = false;
    }
  }

  const wasiImport = {
    // 命令行参数长度与个数
    args_sizes_get(argcPtr, argvBufSizePtr) {
      const view = getView();
      let total = 0;
      for (const a of encodedArgs) total += a.byteLength;
      view.setUint32(argcPtr, encodedArgs.length, true);
      view.setUint32(argvBufSizePtr, total, true);
      return ERRNO_SUCCESS;
    },

    // 读取命令行参数数组
    args_get(argvPtr, argvBufPtr) {
      const view = getView();
      const u8 = getU8();
      let bufOff = argvBufPtr;
      for (let i = 0; i < encodedArgs.length; i++) {
        view.setUint32(argvPtr + i * 4, bufOff, true);
        u8.set(encodedArgs[i], bufOff);
        bufOff += encodedArgs[i].byteLength;
      }
      return ERRNO_SUCCESS;
    },

    // 环境变量长度与个数
    environ_sizes_get(countPtr, bufSizePtr) {
      const view = getView();
      let total = 0;
      for (const e of encodedEnv) total += e.byteLength;
      view.setUint32(countPtr, encodedEnv.length, true);
      view.setUint32(bufSizePtr, total, true);
      return ERRNO_SUCCESS;
    },

    // 读取环境变量
    environ_get(envPtr, envBufPtr) {
      const view = getView();
      const u8 = getU8();
      let bufOff = envBufPtr;
      for (let i = 0; i < encodedEnv.length; i++) {
        view.setUint32(envPtr + i * 4, bufOff, true);
        u8.set(encodedEnv[i], bufOff);
        bufOff += encodedEnv[i].byteLength;
      }
      return ERRNO_SUCCESS;
    },

    // 时钟分辨率
    clock_res_get(_clockId, resPtr) {
      getView().setBigUint64(resPtr, 1000n, true);
      return ERRNO_SUCCESS;
    },

    // 获取当前时间（纳秒）
    clock_time_get(clockId, _precision, timePtr) {
      let ns;
      if (clockId === 0) {
        // REALTIME
        ns = BigInt(Date.now()) * 1000000n;
      } else {
        // MONOTONIC / PROCESS_CPUTIME
        ns = BigInt(Math.floor(performance.now() * 1e6));
      }
      getView().setBigUint64(timePtr, ns, true);
      return ERRNO_SUCCESS;
    },

    // 伪随机数（优先用 crypto.getRandomValues）
    random_get(bufPtr, bufLen) {
      const slice = new Uint8Array(memory.buffer, bufPtr, bufLen);
      if (globalThis.crypto && globalThis.crypto.getRandomValues) {
        // getRandomValues 单次上限 65536 字节，分块填充
        for (let off = 0; off < bufLen; off += 65536) {
          const end = Math.min(off + 65536, bufLen);
          globalThis.crypto.getRandomValues(slice.subarray(off, end));
        }
      } else {
        for (let i = 0; i < bufLen; i++) {
          slice[i] = (Math.random() * 256) | 0;
        }
      }
      return ERRNO_SUCCESS;
    },

    // 进程退出
    proc_exit(code) {
      // 退出前刷新所有脏文件（确保 wcc 写出的 a.wasm 落入 MemFS）
      for (const entry of fds.values()) {
        flushFileDesc(entry);
      }
      throw new WasiExit(code >>> 0);
    },

    proc_raise(_sig) {
      return ERRNO_NOSYS;
    },

    sched_yield() {
      return ERRNO_SUCCESS;
    },

    // 获取预打开目录信息
    fd_prestat_get(fd, bufPtr) {
      const entry = fds.get(fd);
      if (!entry || entry.type !== "preopen") return ERRNO_BADF;
      const view = getView();
      const nameBytes = textEncoder.encode(entry.guestPath);
      view.setUint8(bufPtr, 0); // PREOPENTYPE_DIR = 0
      view.setUint32(bufPtr + 4, nameBytes.byteLength, true);
      return ERRNO_SUCCESS;
    },

    // 获取预打开目录名称
    fd_prestat_dir_name(fd, pathPtr, pathLen) {
      const entry = fds.get(fd);
      if (!entry || entry.type !== "preopen") return ERRNO_BADF;
      const nameBytes = textEncoder.encode(entry.guestPath);
      const u8 = getU8();
      u8.set(nameBytes.subarray(0, pathLen), pathPtr);
      return ERRNO_SUCCESS;
    },

    // 获取 fd 状态（filetype + flags + rights）
    fd_fdstat_get(fd, bufPtr) {
      const entry = fds.get(fd);
      if (!entry) return ERRNO_BADF;
      const view = getView();
      for (let i = 0; i < 24; i += 8) view.setBigUint64(bufPtr + i, 0n, true);
      let ft = FILETYPE_REGULAR_FILE;
      if (entry.type === "stdin" || entry.type === "stdout" || entry.type === "stderr") {
        ft = FILETYPE_CHARACTER_DEVICE;
      } else if (entry.type === "preopen" || entry.type === "dir") {
        ft = FILETYPE_DIRECTORY;
      }
      view.setUint8(bufPtr, ft);
      view.setUint16(bufPtr + 2, entry.fdflags || 0, true);
      view.setBigUint64(bufPtr + 8, 0xffffffffffffffffn, true);
      view.setBigUint64(bufPtr + 16, 0xffffffffffffffffn, true);
      return ERRNO_SUCCESS;
    },

    fd_fdstat_set_flags(fd, flags) {
      const entry = fds.get(fd);
      if (!entry) return ERRNO_BADF;
      entry.fdflags = flags;
      return ERRNO_SUCCESS;
    },

    // 获取已打开 fd 的 filestat
    fd_filestat_get(fd, bufPtr) {
      const entry = fds.get(fd);
      if (!entry) return ERRNO_BADF;
      const view = getView();
      if (entry.type === "stdin" || entry.type === "stdout" || entry.type === "stderr") {
        writeFilestat(view, bufPtr, FILETYPE_CHARACTER_DEVICE, 0);
      } else if (entry.type === "preopen" || entry.type === "dir") {
        writeFilestat(view, bufPtr, FILETYPE_DIRECTORY, 0);
      } else {
        writeFilestat(view, bufPtr, FILETYPE_REGULAR_FILE, entry.size);
      }
      return ERRNO_SUCCESS;
    },

    fd_filestat_set_size(fd, newSizeBig) {
      const entry = fds.get(fd);
      if (!entry || entry.type !== "file") return ERRNO_BADF;
      const newSize = Number(newSizeBig);
      if (newSize > entry.data.byteLength) {
        const grown = new Uint8Array(Math.max(newSize, entry.data.byteLength * 2));
        grown.set(entry.data.subarray(0, entry.size));
        entry.data = grown;
      }
      entry.size = newSize;
      entry.dirty = true;
      return ERRNO_SUCCESS;
    },

    // 读取 fd 数据（支持 stdin 与虚拟文件）
    fd_read(fd, iovsPtr, iovsLen, nreadPtr) {
      checkMemoryLimit();
      const entry = fds.get(fd);
      if (!entry) return ERRNO_BADF;
      const view = getView();
      const u8 = getU8();
      let totalRead = 0;

      if (entry.type === "stdin") {
        for (let i = 0; i < iovsLen; i++) {
          const ptr = view.getUint32(iovsPtr + i * 8, true);
          const len = view.getUint32(iovsPtr + i * 8 + 4, true);
          const avail = stdinBytes.byteLength - stdinPos;
          if (avail <= 0) break;
          const n = Math.min(len, avail);
          u8.set(stdinBytes.subarray(stdinPos, stdinPos + n), ptr);
          stdinPos += n;
          totalRead += n;
          if (n < len) break;
        }
        view.setUint32(nreadPtr, totalRead, true);
        return ERRNO_SUCCESS;
      }

      if (entry.type === "file") {
        for (let i = 0; i < iovsLen; i++) {
          const ptr = view.getUint32(iovsPtr + i * 8, true);
          const len = view.getUint32(iovsPtr + i * 8 + 4, true);
          const avail = entry.size - entry.pos;
          if (avail <= 0) break;
          const n = Math.min(len, avail);
          u8.set(entry.data.subarray(entry.pos, entry.pos + n), ptr);
          entry.pos += n;
          totalRead += n;
          if (n < len) break;
        }
        view.setUint32(nreadPtr, totalRead, true);
        return ERRNO_SUCCESS;
      }

      return ERRNO_BADF;
    },

    // 写入 fd 数据（支持 stdout、stderr 与虚拟文件，强制检查 OLE）
    fd_write(fd, iovsPtr, iovsLen, nwrittenPtr) {
      checkMemoryLimit();
      const entry = fds.get(fd);
      if (!entry) return ERRNO_BADF;
      const view = getView();
      const u8 = getU8();
      let totalWritten = 0;

      if (entry.type === "stdout") {
        for (let i = 0; i < iovsLen; i++) {
          const ptr = view.getUint32(iovsPtr + i * 8, true);
          const len = view.getUint32(iovsPtr + i * 8 + 4, true);
          if (len === 0) continue;
          stdoutTotal += len;
          if (outputCap > 0 && stdoutTotal > outputCap) {
            throw new WasiOleError();
          }
          stdoutChunks.push(u8.slice(ptr, ptr + len));
          totalWritten += len;
        }
        view.setUint32(nwrittenPtr, totalWritten, true);
        return ERRNO_SUCCESS;
      }

      if (entry.type === "stderr") {
        for (let i = 0; i < iovsLen; i++) {
          const ptr = view.getUint32(iovsPtr + i * 8, true);
          const len = view.getUint32(iovsPtr + i * 8 + 4, true);
          if (len === 0) continue;
          if (stderrTotal < stderrCap) {
            const take = Math.min(len, stderrCap - stderrTotal);
            stderrChunks.push(u8.slice(ptr, ptr + take));
            stderrTotal += take;
          }
          totalWritten += len;
        }
        view.setUint32(nwrittenPtr, totalWritten, true);
        return ERRNO_SUCCESS;
      }

      if (entry.type === "file") {
        if (entry.fdflags & FDFLAGS_APPEND) {
          entry.pos = entry.size;
        }
        for (let i = 0; i < iovsLen; i++) {
          const ptr = view.getUint32(iovsPtr + i * 8, true);
          const len = view.getUint32(iovsPtr + i * 8 + 4, true);
          if (len === 0) continue;
          const end = entry.pos + len;
          if (end > entry.data.byteLength) {
            const newCap = Math.max(end, entry.data.byteLength * 2, 4096);
            const grown = new Uint8Array(newCap);
            grown.set(entry.data.subarray(0, entry.size));
            entry.data = grown;
          }
          entry.data.set(u8.subarray(ptr, ptr + len), entry.pos);
          entry.pos = end;
          if (end > entry.size) entry.size = end;
          entry.dirty = true;
          totalWritten += len;
        }
        view.setUint32(nwrittenPtr, totalWritten, true);
        return ERRNO_SUCCESS;
      }

      return ERRNO_BADF;
    },

    // 文件定位
    fd_seek(fd, offsetBig, whence, newOffsetPtr) {
      const entry = fds.get(fd);
      if (!entry) return ERRNO_BADF;
      if (entry.type !== "file") return ERRNO_SPIPE;
      const offset = Number(offsetBig);
      let nextPos = entry.pos;
      if (whence === 0) nextPos = offset;
      else if (whence === 1) nextPos = entry.pos + offset;
      else if (whence === 2) nextPos = entry.size + offset;
      else return ERRNO_INVAL;
      if (nextPos < 0) return ERRNO_INVAL;
      entry.pos = nextPos;
      getView().setBigUint64(newOffsetPtr, BigInt(entry.pos), true);
      return ERRNO_SUCCESS;
    },

    fd_tell(fd, offsetPtr) {
      const entry = fds.get(fd);
      if (!entry || entry.type !== "file") return ERRNO_BADF;
      getView().setBigUint64(offsetPtr, BigInt(entry.pos), true);
      return ERRNO_SUCCESS;
    },

    // 关闭 fd 并把修改写回 MemFS
    fd_close(fd) {
      const entry = fds.get(fd);
      if (!entry) return ERRNO_BADF;
      flushFileDesc(entry);
      if (fd >= 3) fds.delete(fd);
      return ERRNO_SUCCESS;
    },

    fd_sync(fd) {
      const entry = fds.get(fd);
      if (!entry) return ERRNO_BADF;
      flushFileDesc(entry);
      return ERRNO_SUCCESS;
    },

    fd_datasync(fd) {
      const entry = fds.get(fd);
      if (!entry) return ERRNO_BADF;
      flushFileDesc(entry);
      return ERRNO_SUCCESS;
    },

    fd_advise() {
      return ERRNO_SUCCESS;
    },

    // 打开虚拟文件系统中的路径
    path_open(
      dirFd,
      _dirflags,
      pathPtr,
      pathLen,
      oflags,
      _fsRightsBase,
      _fsRightsInheriting,
      fdflags,
      openedFdPtr
    ) {
      if (!fs) return ERRNO_NOENT;
      const dirEntry = fds.get(dirFd);
      if (!dirEntry || (dirEntry.type !== "preopen" && dirEntry.type !== "dir")) {
        return ERRNO_BADF;
      }
      const relPath = textDecoderUtf8.decode(getU8().subarray(pathPtr, pathPtr + pathLen));
      const fullPath = resolvePath(dirEntry.hostPath, relPath);

      const existsDir = fs.isDir(fullPath);
      const existsFile = fs.isFile(fullPath);

      if (oflags & OFLAGS_DIRECTORY) {
        if (!existsDir) return existsFile ? ERRNO_NOTDIR : ERRNO_NOENT;
        const newFd = nextFd++;
        fds.set(newFd, { type: "dir", hostPath: fullPath, fdflags });
        getView().setUint32(openedFdPtr, newFd, true);
        return ERRNO_SUCCESS;
      }

      if (existsDir) {
        // 允许只读方式打开目录
        const newFd = nextFd++;
        fds.set(newFd, { type: "dir", hostPath: fullPath, fdflags });
        getView().setUint32(openedFdPtr, newFd, true);
        return ERRNO_SUCCESS;
      }

      if ((oflags & OFLAGS_CREAT) && (oflags & OFLAGS_EXCL) && existsFile) {
        return ERRNO_EXIST;
      }

      let data;
      let size;
      let dirty = false;

      if (existsFile) {
        if (oflags & OFLAGS_TRUNC) {
          data = new Uint8Array(4096);
          size = 0;
          dirty = true;
        } else {
          const existing = fs.readFile(fullPath);
          // 复制一份用于本次打开的缓冲，避免修改只读共享的系统文件
          data = new Uint8Array(existing.byteLength);
          data.set(existing);
          size = existing.byteLength;
        }
      } else if (oflags & OFLAGS_CREAT) {
        data = new Uint8Array(4096);
        size = 0;
        dirty = true;
        fs.writeFile(fullPath, new Uint8Array(0));
      } else {
        return ERRNO_NOENT;
      }

      const newFd = nextFd++;
      fds.set(newFd, {
        type: "file",
        path: fullPath,
        data,
        size,
        pos: 0,
        fdflags,
        dirty,
      });
      getView().setUint32(openedFdPtr, newFd, true);
      return ERRNO_SUCCESS;
    },

    // 查询路径的 filestat
    path_filestat_get(dirFd, _flags, pathPtr, pathLen, bufPtr) {
      if (!fs) return ERRNO_NOENT;
      const dirEntry = fds.get(dirFd);
      if (!dirEntry || (dirEntry.type !== "preopen" && dirEntry.type !== "dir")) {
        return ERRNO_BADF;
      }
      const relPath = textDecoderUtf8.decode(getU8().subarray(pathPtr, pathPtr + pathLen));
      const fullPath = resolvePath(dirEntry.hostPath, relPath);
      const view = getView();
      if (fs.isDir(fullPath)) {
        writeFilestat(view, bufPtr, FILETYPE_DIRECTORY, 0);
        return ERRNO_SUCCESS;
      }
      const f = fs.readFile(fullPath);
      if (f !== null) {
        writeFilestat(view, bufPtr, FILETYPE_REGULAR_FILE, f.byteLength);
        return ERRNO_SUCCESS;
      }
      return ERRNO_NOENT;
    },

    // 删除文件
    path_unlink_file(dirFd, pathPtr, pathLen) {
      if (!fs) return ERRNO_NOENT;
      const dirEntry = fds.get(dirFd);
      if (!dirEntry || (dirEntry.type !== "preopen" && dirEntry.type !== "dir")) {
        return ERRNO_BADF;
      }
      const relPath = textDecoderUtf8.decode(getU8().subarray(pathPtr, pathPtr + pathLen));
      const fullPath = resolvePath(dirEntry.hostPath, relPath);
      if (fs.isDir(fullPath)) return ERRNO_ISDIR;
      return fs.unlink(fullPath) ? ERRNO_SUCCESS : ERRNO_NOENT;
    },

    // 创建目录
    path_create_directory(dirFd, pathPtr, pathLen) {
      if (!fs) return ERRNO_NOENT;
      const dirEntry = fds.get(dirFd);
      if (!dirEntry || (dirEntry.type !== "preopen" && dirEntry.type !== "dir")) {
        return ERRNO_BADF;
      }
      const relPath = textDecoderUtf8.decode(getU8().subarray(pathPtr, pathPtr + pathLen));
      const fullPath = resolvePath(dirEntry.hostPath, relPath);
      if (fs.isDir(fullPath) || fs.isFile(fullPath)) return ERRNO_EXIST;
      fs.mkdirp(fullPath);
      return ERRNO_SUCCESS;
    },

    path_remove_directory(dirFd, pathPtr, pathLen) {
      if (!fs) return ERRNO_NOENT;
      const dirEntry = fds.get(dirFd);
      if (!dirEntry || (dirEntry.type !== "preopen" && dirEntry.type !== "dir")) {
        return ERRNO_BADF;
      }
      const relPath = textDecoderUtf8.decode(getU8().subarray(pathPtr, pathPtr + pathLen));
      const fullPath = resolvePath(dirEntry.hostPath, relPath);
      if (!fs.isDir(fullPath)) return ERRNO_NOENT;
      const prefix = fullPath === "/" ? "/" : fullPath + "/";
      for (const f of fs.files.keys()) {
        if (f.startsWith(prefix)) return ERRNO_NOTEMPTY;
      }
      fs.dirs.delete(fullPath);
      return ERRNO_SUCCESS;
    },

    path_rename(oldDirFd, oldPtr, oldLen, newDirFd, newPtr, newLen) {
      if (!fs) return ERRNO_NOENT;
      const oldDir = fds.get(oldDirFd);
      const newDir = fds.get(newDirFd);
      if (!oldDir || !newDir) return ERRNO_BADF;
      const oldRel = textDecoderUtf8.decode(getU8().subarray(oldPtr, oldPtr + oldLen));
      const newRel = textDecoderUtf8.decode(getU8().subarray(newPtr, newPtr + newLen));
      const oldFull = resolvePath(oldDir.hostPath, oldRel);
      const newFull = resolvePath(newDir.hostPath, newRel);
      const data = fs.readFile(oldFull);
      if (data === null) return ERRNO_NOENT;
      fs.writeFile(newFull, data);
      fs.unlink(oldFull);
      return ERRNO_SUCCESS;
    },

    poll_oneoff(_inPtr, _outPtr, _nsubscriptions, neventsPtr) {
      getView().setUint32(neventsPtr, 0, true);
      return ERRNO_SUCCESS;
    },
  };

  let status = "OK";
  let exitCode = 0;
  let errorMsg = "";
  const t0 = performance.now();

  try {
    const instance = await WebAssembly.instantiate(wasmModule, {
      wasi_snapshot_preview1: wasiImport,
    });
    memory = instance.exports.memory;
    checkMemoryLimit();

    if (typeof instance.exports._start === "function") {
      instance.exports._start();
    } else if (typeof instance.exports.main === "function") {
      exitCode = instance.exports.main(0, 0) | 0;
    }

    // 正常返回时也刷新所有未关闭的文件
    for (const entry of fds.values()) {
      flushFileDesc(entry);
    }
    checkMemoryLimit();
  } catch (err) {
    if (err instanceof WasiExit) {
      exitCode = err.code;
      checkMemoryLimit();
    } else if (err instanceof WasiOleError) {
      status = "OLE";
      exitCode = -1;
      errorMsg = err.message;
    } else if (err instanceof WasiMleError) {
      status = "MLE";
      exitCode = -1;
      errorMsg = err.message;
    } else {
      status = "RE";
      exitCode = -1;
      errorMsg = err && err.message ? err.message : String(err);
    }
  }

  const timeMs = performance.now() - t0;

  // 若退出码非 0 且尚未标记其他异常，则记为 RE
  if (status === "OK" && exitCode !== 0) {
    status = "RE";
  }

  const stdoutBytes = concatChunks(stdoutChunks, stdoutTotal);
  const stderrBytes = concatChunks(stderrChunks, stderrTotal);

  return {
    status,
    exitCode,
    stdoutBytes,
    stderrBytes,
    stdout: textDecoderUtf8.decode(stdoutBytes),
    stderr: textDecoderUtf8.decode(stderrBytes),
    memBytes: peakMemBytes,
    timeMs,
    error: errorMsg,
  };
}
