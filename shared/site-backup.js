/**
 * 全站本地数据一键备份 / 恢复 / 持久存储申请模块（window.SiteBackup）
 * 零外部依赖，兼容 file:// 与 HTTPS。
 */
(function (globalScope) {
  "use strict";

  // 记录上次备份时间戳与数据签名，用于显示“未备份”提醒
  const META_KEY = "site_backup_meta";
  // 备份文件协议版本
  const BACKUP_VERSION = "site-backup-v1";
  // 超过 24 小时未备份且存在改动时提示 stale
  const STALE_MS = 24 * 3600 * 1000;

  // 缓存浏览器持久存储状态（true / false / null）
  let cachedPersist = null;

  /** 两位数字补零 */
  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  /** 生成带本地时间戳的文件名：期末备考总站备份_YYYYMMDD_HHmm.json */
  function makeBackupFileName(now) {
    const d = now instanceof Date ? now : new Date();
    const stamp = d.getFullYear() +
      pad2(d.getMonth() + 1) +
      pad2(d.getDate()) + "_" +
      pad2(d.getHours()) +
      pad2(d.getMinutes());
    return "期末备考总站备份_" + stamp + ".json";
  }

  /** 判断某个键是否属于“业务数据键”（排除备份元信息与各类主题偏好键） */
  function isDataKey(key) {
    if (!key || key === META_KEY) return false;
    return !/theme/i.test(key);
  }

  /** 读取 localStorage 全部键值对 */
  function readAllStorage() {
    const map = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k == null) continue;
        map[k] = localStorage.getItem(k);
      }
    } catch (e) {}
    return map;
  }

  /** 计算 FNV-1a 32 位哈希（返回 8 位十六进制字符串） */
  function fnv1a(str) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  /** 对全部业务数据键按字典序拼接并计算签名 */
  function computeDataSignature(allMap) {
    const src = allMap || readAllStorage();
    const keys = Object.keys(src).filter(isDataKey).sort();
    const joined = keys.map(function (k) { return k + "=" + src[k]; }).join("\n");
    return {
      count: keys.length,
      sig: keys.length ? fnv1a(joined) : "",
    };
  }

  /** 读取上次备份元信息 */
  function getMeta() {
    try {
      const raw = localStorage.getItem(META_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  /** 写入备份元信息 */
  function saveMeta(meta) {
    try {
      localStorage.setItem(META_KEY, JSON.stringify(meta));
    } catch (e) {}
  }

  /**
   * 判断当前是否需要提醒备份
   * - dirty: 存在数据键，且从未备份过或数据签名已变化
   * - stale: dirty 且从未备份或距上次备份超过 24 小时
   */
  function needsBackup() {
    const sigInfo = computeDataSignature();
    const meta = getMeta();
    const lastAt = meta && typeof meta.lastAt === "number" ? meta.lastAt : null;
    if (sigInfo.count === 0) {
      return { dirty: false, stale: false, lastAt: lastAt, count: 0 };
    }
    const dirty = !meta || meta.sig !== sigInfo.sig;
    const stale = dirty && (!lastAt || (Date.now() - lastAt > STALE_MS));
    return { dirty: dirty, stale: stale, lastAt: lastAt, count: sigInfo.count };
  }

  /** 触发浏览器下载文本文件 */
  function downloadJson(obj, fileName) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // 延迟释放 ObjectURL，避免部分移动端浏览器下载截断
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  /** 导出全站 localStorage 全部键为单个 JSON 备份文件 */
  function exportAll() {
    const allMap = readAllStorage();
    const allKeys = Object.keys(allMap);
    const payload = {
      v: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      source: typeof location !== "undefined" ? location.href : "",
      data: allMap,
    };
    const fileName = makeBackupFileName(new Date());
    downloadJson(payload, fileName);

    // 导出后记录数据签名与时间，消掉未备份小红点
    const sigInfo = computeDataSignature(allMap);
    const meta = { lastAt: Date.now(), sig: sigInfo.sig, count: allKeys.length };
    saveMeta(meta);
    return { ok: true, fileName: fileName, count: allKeys.length, meta: meta };
  }

  /** 从备份 JSON 文件恢复全部 localStorage 键，确认后逐键写入并刷新页面 */
  function importAll(file) {
    return new Promise(function (resolve) {
      if (!file) {
        resolve({ ok: false, error: "未选择文件。" });
        return;
      }
      const reader = new FileReader();
      reader.onerror = function () {
        resolve({ ok: false, error: "读取备份文件失败。" });
      };
      reader.onload = function () {
        let json = null;
        try {
          json = JSON.parse(String(reader.result || "").replace(/^\uFEFF/, ""));
        } catch (e) {
          resolve({ ok: false, error: "备份文件不是合法的 JSON。" });
          return;
        }
        if (!json || json.v !== BACKUP_VERSION || !json.data || typeof json.data !== "object" || Array.isArray(json.data)) {
          resolve({ ok: false, error: "备份格式不匹配（需要 " + BACKUP_VERSION + "）。" });
          return;
        }
        const keys = Object.keys(json.data);
        if (!keys.length) {
          resolve({ ok: false, error: "备份文件中没有任何数据项。" });
          return;
        }
        const okConfirm = window.confirm("将恢复 " + keys.length + " 项数据并覆盖本机同名进度，确定？");
        if (!okConfirm) {
          resolve({ ok: false, cancelled: true });
          return;
        }

        let written = 0;
        let failed = 0;
        keys.forEach(function (k) {
          try {
            const val = json.data[k];
            if (val === null || val === undefined) return;
            localStorage.setItem(k, String(val));
            written++;
          } catch (e) {
            failed++;
          }
        });

        // 恢复完成后同步更新备份签名，避免刚恢复又立即提醒未备份
        const sigInfo = computeDataSignature();
        if (failed === 0) {
          saveMeta({
            lastAt: json.exportedAt ? Date.parse(json.exportedAt) || Date.now() : Date.now(),
            sig: sigInfo.sig,
            count: written,
          });
        }
        resolve({ ok: true, written: written, failed: failed });
        if (written > 0) {
          setTimeout(function () { window.location.reload(); }, 120);
        }
      };
      reader.readAsText(file, "utf-8");
    });
  }

  /** 静默向浏览器申请持久存储权限，减少自动清理缓存误删进度风险 */
  function requestPersist() {
    if (typeof navigator === "undefined" || !navigator.storage || typeof navigator.storage.persist !== "function") {
      cachedPersist = null;
      return Promise.resolve(null);
    }
    return Promise.resolve()
      .then(function () {
        if (typeof navigator.storage.persisted === "function") {
          return navigator.storage.persisted();
        }
        return false;
      })
      .then(function (already) {
        if (already) {
          cachedPersist = true;
          return true;
        }
        return navigator.storage.persist().then(function (granted) {
          cachedPersist = Boolean(granted);
          return cachedPersist;
        });
      })
      .catch(function () {
        cachedPersist = null;
        return null;
      });
  }

  /** 同步获取已缓存的持久存储状态（true / false / null） */
  function persistStatus() {
    return cachedPersist;
  }

  /** 异步刷新并返回持久存储状态 */
  function checkPersist() {
    if (typeof navigator === "undefined" || !navigator.storage || typeof navigator.storage.persisted !== "function") {
      cachedPersist = null;
      return Promise.resolve(null);
    }
    return navigator.storage.persisted()
      .then(function (res) {
        cachedPersist = Boolean(res);
        return cachedPersist;
      })
      .catch(function () {
        cachedPersist = null;
        return null;
      });
  }

  /** 格式化时间为中文可读字符串 */
  function formatTime(ts) {
    if (!ts || typeof ts !== "number" || isNaN(ts)) return "从未备份";
    const d = new Date(ts);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) +
      " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  const API = {
    META_KEY: META_KEY,
    BACKUP_VERSION: BACKUP_VERSION,
    exportAll: exportAll,
    importAll: importAll,
    needsBackup: needsBackup,
    getMeta: getMeta,
    requestPersist: requestPersist,
    persistStatus: persistStatus,
    checkPersist: checkPersist,
    formatTime: formatTime,
  };

  if (typeof window !== "undefined") {
    window.SiteBackup = API;
  } else if (globalScope) {
    globalScope.SiteBackup = API;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = API;
  }
})(typeof window !== "undefined" ? window : globalThis);
