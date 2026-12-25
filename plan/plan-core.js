/**
 * 学习计划核心模块（解析 + 存储 + 渲染 + 导入/导出）
 * 零外部依赖，兼容 file:// 与 HTTPS，同时支持浏览器 window.StudyPlan 与 Node CommonJS。
 */
(function (globalScope) {
  "use strict";

  // 本地存储键名：存放全部已导入学习计划与勾选状态
  const STORAGE_KEY = "study_plan_v1";
  // 导出 JSON 协议版本号，导入时用来识别计划包
  const EXPORT_VERSION = "study-plan-export-v1";
  // 单个计划源文件上限（500 KB），避免撑爆 localStorage 配额
  const MAX_SOURCE_BYTES = 500 * 1024;
  // 最多保留 10 个学习计划，超出时自动淘汰最旧的
  const MAX_PLANS = 10;

  // ========================== 基础工具函数 ==========================

  /** 去掉 UTF-8 BOM 并统一换行符为 \n */
  function normalizeText(text) {
    return String(text == null ? "" : text)
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n");
  }

  /** 计算字符串的 UTF-8 字节长度（兼容没有 TextEncoder 的旧环境） */
  function byteLength(str) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(str).length;
    }
    return unescape(encodeURIComponent(str)).length;
  }

  /** 生成轻量的唯一计划 ID */
  function makeId() {
    return "plan_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  /** HTML 转义，防止 Markdown 原文夹带脚本或特殊符号造成 XSS */
  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /** 安全读取 localStorage，在隐私模式或 Node 环境下优雅降级 */
  function safeStorageGet(key) {
    try {
      if (typeof localStorage !== "undefined") {
        return localStorage.getItem(key);
      }
    } catch (e) {}
    return null;
  }

  /** 安全写入 localStorage */
  function safeStorageSet(key, val) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(key, val);
        return true;
      }
    } catch (e) {}
    return false;
  }

  /** 构造空存储结构 */
  function defaultStore() {
    return { v: 1, activeId: null, plans: [] };
  }

  /** 清洗单个计划对象，避免异常存档导致页面崩溃 */
  function sanitizePlan(raw) {
    if (!raw || typeof raw !== "object" || typeof raw.source !== "string") {
      return null;
    }
    const checks = {};
    if (raw.checks && typeof raw.checks === "object") {
      Object.keys(raw.checks).forEach(function (k) {
        if (typeof raw.checks[k] === "boolean") {
          checks[k] = raw.checks[k];
        }
      });
    }
    const nowTs = Date.now();
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : makeId(),
      title: typeof raw.title === "string" ? raw.title : "",
      fileName: typeof raw.fileName === "string" ? raw.fileName : "学习计划.md",
      source: normalizeText(raw.source),
      importedAt: typeof raw.importedAt === "number" ? raw.importedAt : nowTs,
      updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : nowTs,
      checks: checks,
    };
  }

  // ========================== 存储操作 API ==========================

  /** 读取全部学习计划 */
  function load() {
    const raw = safeStorageGet(STORAGE_KEY);
    if (!raw) return defaultStore();
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.plans)) {
        return defaultStore();
      }
      const plans = parsed.plans.map(sanitizePlan).filter(Boolean).slice(0, MAX_PLANS);
      let activeId = typeof parsed.activeId === "string" ? parsed.activeId : null;
      if (activeId && !plans.some(function (p) { return p.id === activeId; })) {
        activeId = plans.length ? plans[0].id : null;
      }
      if (!activeId && plans.length) activeId = plans[0].id;
      return { v: 1, activeId: activeId, plans: plans };
    } catch (e) {
      return defaultStore();
    }
  }

  /** 保存学习计划存储对象到 localStorage */
  function save(store) {
    const data = store && typeof store === "object" ? store : defaultStore();
    return safeStorageSet(STORAGE_KEY, JSON.stringify({
      v: 1,
      activeId: data.activeId || null,
      plans: Array.isArray(data.plans) ? data.plans : [],
    }));
  }

  /** 获取当前激活的计划对象（不存在则返回 null） */
  function getActive(store) {
    if (!store || !Array.isArray(store.plans) || !store.plans.length) return null;
    if (store.activeId) {
      const hit = store.plans.find(function (p) { return p.id === store.activeId; });
      if (hit) return hit;
    }
    return store.plans[0];
  }

  /** 从标题或文件名推导计划显示标题 */
  function deriveTitle(source, fileName) {
    const parsed = parsePlan(source);
    if (parsed.title) return parsed.title;
    if (fileName) {
      return String(fileName).replace(/\.(md|markdown|txt|json)$/i, "").trim() || "未命名学习计划";
    }
    return "未命名学习计划";
  }

  /** 按导入时间淘汰最旧计划，确保最多保留 MAX_PLANS 个 */
  function enforceLimit(store) {
    while (store.plans.length > MAX_PLANS) {
      let oldestIdx = 0;
      for (let i = 1; i < store.plans.length; i++) {
        const curTs = store.plans[i].importedAt || 0;
        const oldTs = store.plans[oldestIdx].importedAt || 0;
        if (curTs < oldTs) oldestIdx = i;
      }
      const removed = store.plans.splice(oldestIdx, 1)[0];
      if (store.activeId === removed.id) {
        store.activeId = store.plans.length ? store.plans[0].id : null;
      }
    }
  }

  /**
   * 添加一份 Markdown 学习计划到 store
   * - 去 BOM、统一换行
   * - 若已有相同 source 的计划，只将其设为当前激活计划，不重复新建
   * - 超过 500 KB 时拒绝导入并返回错误信息
   */
  function addPlan(store, source, fileName) {
    const targetStore = store || defaultStore();
    if (!Array.isArray(targetStore.plans)) targetStore.plans = [];
    const cleanSource = normalizeText(source);
    if (!cleanSource.trim()) {
      return { ok: false, error: "内容为空，请导入或粘贴有效的学习计划文本。" };
    }
    if (byteLength(cleanSource) > MAX_SOURCE_BYTES) {
      return { ok: false, error: "文件超过 500 KB 上限，请精简后再导入。" };
    }

    // 去重检查：正文完全一致直接切换到已有计划
    const existed = targetStore.plans.find(function (p) { return p.source === cleanSource; });
    if (existed) {
      targetStore.activeId = existed.id;
      return { ok: true, plan: existed, duplicate: true, store: targetStore };
    }

    const nowTs = Date.now();
    const safeName = fileName ? String(fileName).trim() : "学习计划.md";
    const plan = {
      id: makeId(),
      title: deriveTitle(cleanSource, safeName),
      fileName: safeName,
      source: cleanSource,
      importedAt: nowTs,
      updatedAt: nowTs,
      checks: {},
    };
    targetStore.plans.unshift(plan);
    targetStore.activeId = plan.id;
    enforceLimit(targetStore);
    return { ok: true, plan: plan, duplicate: false, store: targetStore };
  }

  /** 删除指定计划，并自动把激活项切到剩余第一项 */
  function removePlan(store, planId) {
    if (!store || !Array.isArray(store.plans)) return store;
    store.plans = store.plans.filter(function (p) { return p.id !== planId; });
    if (store.activeId === planId) {
      store.activeId = store.plans.length ? store.plans[0].id : null;
    }
    return store;
  }

  /** 切换当前激活计划 */
  function setActive(store, planId) {
    if (!store || !Array.isArray(store.plans)) return store;
    if (store.plans.some(function (p) { return p.id === planId; })) {
      store.activeId = planId;
    }
    return store;
  }

  /** 判断某条任务当前的勾选状态（本地覆盖优先，否则回退到原文件 [x]） */
  function isChecked(plan, task) {
    if (!task) return false;
    if (plan && plan.checks && Object.prototype.hasOwnProperty.call(plan.checks, String(task.idx))) {
      return Boolean(plan.checks[String(task.idx)]);
    }
    return Boolean(task.checked);
  }

  /** 更新某条任务的勾选状态 */
  function setCheck(store, planId, idx, checked) {
    if (!store || !Array.isArray(store.plans)) return false;
    const plan = store.plans.find(function (p) { return p.id === planId; });
    if (!plan) return false;
    if (!plan.checks || typeof plan.checks !== "object") plan.checks = {};
    plan.checks[String(idx)] = Boolean(checked);
    plan.updatedAt = Date.now();
    return true;
  }

  /**
   * 统一导入入口：
   * - 若为 .json 且 v === "study-plan-export-v1"，合并其中全部 plans（保留勾选记录）
   * - 其他扩展名（.md / .markdown / .txt 等）一律按 Markdown 解析新增
   * 注：支持 importFile(text, fileName)（自动读写 localStorage）或传第三参 store 对象。
   */
  function importFile(text, fileName, optStore) {
    const cleanText = normalizeText(text);
    const name = fileName ? String(fileName).trim() : "学习计划.md";
    const isJsonName = /\.json$/i.test(name);
    const autoPersist = !optStore;
    const store = optStore || load();

    if (isJsonName || /^\s*\{/.test(cleanText)) {
      let json = null;
      try {
        json = JSON.parse(cleanText);
      } catch (e) {
        // 如果后缀是 .json 但解析失败，给出明确错误；否则当成普通文本继续走 Markdown
        if (isJsonName) {
          return { ok: false, error: "JSON 格式解析失败，请确认文件没有损坏。", store: store };
        }
      }
      if (json && json.v === EXPORT_VERSION && Array.isArray(json.plans)) {
        let added = 0;
        let updated = 0;
        let lastPlan = null;
        json.plans.forEach(function (raw) {
          const item = sanitizePlan(raw);
          if (!item || byteLength(item.source) > MAX_SOURCE_BYTES) return;
          const dup = store.plans.find(function (p) { return p.source === item.source; });
          if (dup) {
            // 同源计划：以导入记录中更新时间较新的勾选为准，并合并缺项
            if ((item.updatedAt || 0) >= (dup.updatedAt || 0)) {
              dup.checks = Object.assign({}, dup.checks, item.checks);
              dup.updatedAt = item.updatedAt;
            } else {
              dup.checks = Object.assign({}, item.checks, dup.checks);
            }
            lastPlan = dup;
            updated++;
          } else {
            if (!item.title) item.title = deriveTitle(item.source, item.fileName);
            store.plans.push(item);
            lastPlan = item;
            added++;
          }
        });
        enforceLimit(store);
        if (lastPlan) store.activeId = lastPlan.id;
        else if (!store.activeId && store.plans.length) store.activeId = store.plans[0].id;
        if (added === 0 && updated === 0) {
          return { ok: false, error: "JSON 备份中没有可导入的有效计划。", store: store };
        }
        if (autoPersist) save(store);
        return {
          ok: true,
          isJson: true,
          added: added,
          updated: updated,
          plan: lastPlan,
          store: store,
        };
      }
      if (isJsonName) {
        return { ok: false, error: "不支持的 JSON 格式（需要 study-plan-export-v1）。", store: store };
      }
    }

    const res = addPlan(store, cleanText, name);
    if (res.ok && autoPersist) save(store);
    return res;
  }

  /** 导出完整计划包 JSON 对象 */
  function exportJson(store) {
    const s = store || load();
    return {
      v: EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      plans: Array.isArray(s.plans) ? s.plans : [],
    };
  }

  /** 将当前勾选状态回写到原始 Markdown 的对应任务行 */
  function exportMarkdown(plan) {
    if (!plan || typeof plan.source !== "string") return "";
    const parsed = parsePlan(plan.source);
    const lines = normalizeText(plan.source).split("\n");
    parsed.tasks.forEach(function (task) {
      const lineIdx = task.lineNo;
      if (lineIdx < 0 || lineIdx >= lines.length) return;
      const mark = isChecked(plan, task) ? "x" : " ";
      // 仅替换列表任务标记 [ ] / [x] / [X]，保持原始缩进与正文不动
      lines[lineIdx] = lines[lineIdx].replace(/^(\s*(?:[-*+]|\d+[.)])\s+)\[[ xX]\]/, "$1[" + mark + "]");
    });
    return lines.join("\n");
  }

  // ========================== 日期与时间识别 ==========================

  /** 选出离 now 最近的年份（在去年/今年/明年中比较） */
  function pickNearestYear(month, day, now) {
    const ref = now instanceof Date ? now : new Date();
    const refDay = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()).getTime();
    const candidates = [ref.getFullYear() - 1, ref.getFullYear(), ref.getFullYear() + 1];
    let bestYear = ref.getFullYear();
    let bestDiff = Infinity;
    candidates.forEach(function (y) {
      const dt = new Date(y, month - 1, day);
      // 防止非法日期（例如 2 月 30 日）进位后误判
      if (dt.getMonth() !== month - 1 || dt.getDate() !== day) return;
      const diff = Math.abs(dt.getTime() - refDay);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestYear = y;
      }
    });
    return bestYear;
  }

  /** 两位数字补零 */
  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  /** 从 ## / ### 标题文本提取日期 */
  function extractDate(title, now) {
    if (!title) return null;
    // 优先匹配中文“12 月 25 日”
    let m = /(\d{1,2})\s*月\s*(\d{1,2})\s*日/.exec(title);
    if (!m) {
      // 备用匹配“12/25”“12-25”（排除紧贴冒号的时间片段及带小数/字母单位的区间）
      m = /(?<![\d:.])(\d{1,2})[\/-](\d{1,2})(?![\d:.hHmMsS小时分])/.exec(title);
    }
    if (!m) {
      // 备用匹配点分日期“12.25”（要求日为两位数字，避免把“4.5–5h”之类小数误判为日期）
      m = /(?<![\d:.])(\d{1,2})\.(\d{2})(?![\d:.])/.exec(title);
    }
    if (!m) return null;
    const month = parseInt(m[1], 10);
    const day = parseInt(m[2], 10);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const year = pickNearestYear(month, day, now);
    const check = new Date(year, month - 1, day);
    if (check.getMonth() !== month - 1 || check.getDate() !== day) return null;
    return {
      year: year,
      month: month,
      day: day,
      key: year + "-" + pad2(month) + "-" + pad2(day),
      label: month + "/" + day,
      dashLabel: pad2(month) + "-" + pad2(day),
      dayNum: year * 10000 + month * 100 + day,
    };
  }

  /** 从 ### 标题文本提取时间段（支持 24:00 = 1440 分钟） */
  function extractTime(title) {
    if (!title) return null;
    const m = /(\d{1,2}):(\d{2})\s*[–—\-~～至到]\s*(\d{1,2}):(\d{2})/.exec(title);
    if (!m) return null;
    const sh = parseInt(m[1], 10);
    const sm = parseInt(m[2], 10);
    const eh = parseInt(m[3], 10);
    const em = parseInt(m[4], 10);
    if (sh > 24 || sm > 59 || eh > 24 || em > 59) return null;
    if (sh === 24 && sm > 0) return null;
    if (eh === 24 && em > 0) return null;
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    if (endMin < startMin) return null;
    return {
      startMin: startMin,
      endMin: endMin,
      label: pad2(sh) + ":" + pad2(sm) + "–" + pad2(eh) + ":" + pad2(em),
    };
  }

  /** 计算某个时段相对当前时间的状态：now / past / future / null */
  function statusOf(sub, now) {
    if (!sub || !sub.date || !sub.time) return null;
    const ref = now instanceof Date ? now : new Date();
    const todayNum = ref.getFullYear() * 10000 + (ref.getMonth() + 1) * 100 + ref.getDate();
    if (sub.date.dayNum < todayNum) return "past";
    if (sub.date.dayNum > todayNum) return "future";
    const curMin = ref.getHours() * 60 + ref.getMinutes();
    if (sub.time.startMin <= curMin && curMin < sub.time.endMin) return "now";
    if (sub.time.endMin <= curMin) return "past";
    return "future";
  }

  /** 判断某个日期对象是否为今天 */
  function isToday(dateObj, now) {
    if (!dateObj) return false;
    const ref = now instanceof Date ? now : new Date();
    return dateObj.year === ref.getFullYear() &&
      dateObj.month === ref.getMonth() + 1 &&
      dateObj.day === ref.getDate();
  }

  /**
   * 定位“正在进行”的时段；若当前无进行中时段，则返回今天或之后最近的一段未来时段。
   * 返回 { sectionIdx, subIdx, section, sub, kind: "now" | "next" } 或 null。
   */
  function findCurrent(parsed, _plan, now) {
    if (!parsed || !Array.isArray(parsed.sections)) return null;
    const ref = now instanceof Date ? now : new Date();
    let bestNext = null;
    let bestNextOrder = Infinity;

    for (let si = 0; si < parsed.sections.length; si++) {
      const sec = parsed.sections[si];
      for (let bi = 0; bi < sec.subs.length; bi++) {
        const sub = sec.subs[bi];
        const st = statusOf(sub, ref);
        if (st === "now") {
          return { sectionIdx: si, subIdx: bi, section: sec, sub: sub, kind: "now" };
        }
        if (st === "future") {
          const order = sub.date.dayNum * 10000 + sub.time.startMin;
          if (order < bestNextOrder) {
            bestNextOrder = order;
            bestNext = { sectionIdx: si, subIdx: bi, section: sec, sub: sub, kind: "next" };
          }
        }
      }
    }
    return bestNext;
  }

  // ========================== Markdown 块级解析 ==========================

  /** 统计行首缩进宽度（制表符按 4 个空格计算） */
  function measureIndent(line) {
    let count = 0;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === " ") count += 1;
      else if (ch === "\t") count += 4;
      else break;
    }
    return count;
  }

  /** 识别表格分隔行，并返回各列对齐方式（left/center/right） */
  function parseTableAlign(line) {
    const trimmed = line.trim();
    if (!trimmed.includes("|") && !trimmed.includes("-")) return null;
    const stripped = trimmed.replace(/^\|/, "").replace(/\|$/, "");
    const cells = stripped.split("|");
    if (!cells.length) return null;
    const aligns = [];
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i].trim();
      if (!/^:?-{1,}:?$/.test(c)) return null;
      if (c.startsWith(":") && c.endsWith(":")) aligns.push("center");
      else if (c.endsWith(":")) aligns.push("right");
      else aligns.push("left");
    }
    return aligns;
  }

  /** 拆分 GFM 表格单行单元格（保留转义 \|） */
  function splitTableRow(line) {
    let s = line.trim();
    if (s.startsWith("|")) s = s.slice(1);
    if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
    const cells = [];
    let buf = "";
    for (let i = 0; i < s.length; i++) {
      if (s[i] === "\\" && s[i + 1] === "|") {
        buf += "|";
        i++;
      } else if (s[i] === "|") {
        cells.push(buf.trim());
        buf = "";
      } else {
        buf += s[i];
      }
    }
    cells.push(buf.trim());
    return cells;
  }

  /** 判断某行是否为特殊块起始（用于终止普通段落累积） */
  function isBlockStart(lines, i) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) return true;
    if (/^(```|~~~)/.test(trimmed)) return true;
    if (/^#{1,4}\s+/.test(trimmed)) return true;
    if (/^([-*_])\s*\1\s*\1[\s\-*_]*$/.test(trimmed)) return true;
    if (/^>\s?/.test(trimmed)) return true;
    if (/^(\s*)([-*+]|\d+[.)])\s+/.test(line)) return true;
    if (line.includes("|") && i + 1 < lines.length && parseTableAlign(lines[i + 1])) return true;
    return false;
  }

  /**
   * 将一段行切片解析为块列表（递归支持 blockquote）
   * @param {string[]} lines 原始全部行
   * @param {number} start 起始行号（含）
   * @param {number} end 结束行号（不含）
   * @param {object} ctx 解析上下文（包含 tasks、sectionIdx、subIdx、lineOffsetMap）
   */
  function parseBlockSlice(lines, start, end, ctx) {
    const blocks = [];
    let i = start;

    while (i < end) {
      const line = lines[i];
      const trimmed = line.trim();

      // 跳过空行
      if (!trimmed) {
        i++;
        continue;
      }

      // 1. 代码块（围栏内内容原样保留，绝不识别为任务）
      const fenceMatch = /^(```|~~~)(.*)$/.exec(trimmed);
      if (fenceMatch) {
        const fence = fenceMatch[1];
        const lang = fenceMatch[2].trim();
        const codeLines = [];
        i++;
        while (i < end && !lines[i].trim().startsWith(fence)) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < end) i++; // 跳过闭合围栏
        blocks.push({ type: "code", lang: lang, text: codeLines.join("\n") });
        continue;
      }

      // 2. 分隔线（--- / *** / ___）
      if (/^([-*_])\s*\1\s*\1[\s\-*_]*$/.test(trimmed)) {
        blocks.push({ type: "hr" });
        i++;
        continue;
      }

      // 3. 块内标题（主要用于 #### 或引用内标题）
      const hMatch = /^(#{1,4})\s+(.*)$/.exec(trimmed);
      if (hMatch) {
        blocks.push({ type: "heading", level: hMatch[1].length, text: hMatch[2].trim() });
        i++;
        continue;
      }

      // 4. 引用块（连续以 > 开头）
      if (/^>\s?/.test(trimmed)) {
        const quoteLines = [];
        const quoteLineNos = [];
        while (i < end && /^>\s?/.test(lines[i].trim())) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
          quoteLineNos.push(ctx.mapLine(i));
          i++;
        }
        const subCtx = {
          tasks: ctx.tasks,
          sectionIdx: ctx.sectionIdx,
          subIdx: ctx.subIdx,
          mapLine: function (k) { return quoteLineNos[k]; },
        };
        blocks.push({
          type: "blockquote",
          blocks: parseBlockSlice(quoteLines, 0, quoteLines.length, subCtx),
        });
        continue;
      }

      // 5. GFM 表格（表头行含 | 且下一行是合法分隔行）
      if (line.includes("|") && i + 1 < end) {
        const aligns = parseTableAlign(lines[i + 1]);
        if (aligns) {
          const header = splitTableRow(line);
          const rows = [];
          i += 2;
          while (i < end && lines[i].trim() && lines[i].includes("|")) {
            rows.push(splitTableRow(lines[i]));
            i++;
          }
          blocks.push({ type: "table", aligns: aligns, header: header, rows: rows });
          continue;
        }
      }

      // 6. 无序 / 有序 / 任务列表（支持多层嵌套和缩进续行）
      const firstList = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(line);
      if (firstList) {
        const items = [];
        while (i < end) {
          const cur = lines[i];
          if (!cur.trim()) {
            // 列表之间允许空行？只在紧跟仍是列表行时继续，否则结束列表
            if (i + 1 < end && /^(\s*)([-*+]|\d+[.)])\s+/.test(lines[i + 1])) {
              i++;
              continue;
            }
            break;
          }
          const lm = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(cur);
          if (lm) {
            const indent = measureIndent(lm[1]);
            const level = Math.floor(indent / 2);
            const ordered = /^\d/.test(lm[2]);
            let body = lm[3];
            let isTask = false;
            let checked = false;
            let taskIdx = -1;
            const tm = /^\[([ xX])\](?:\s+(.*))?$/.exec(body);
            if (tm) {
              isTask = true;
              checked = tm[1].toLowerCase() === "x";
              body = tm[2] || "";
              taskIdx = ctx.tasks.length;
              ctx.tasks.push({
                idx: taskIdx,
                text: body,
                checked: checked,
                lineNo: ctx.mapLine(i),
                sectionIdx: ctx.sectionIdx,
                subIdx: ctx.subIdx,
              });
            }
            items.push({
              level: level,
              ordered: ordered,
              isTask: isTask,
              checked: checked,
              taskIdx: taskIdx,
              text: body,
            });
            i++;
            continue;
          }
          // 缩进的非列表行接到上一项后面（续行）
          if (items.length && measureIndent(cur) >= 2 && !isBlockStart(lines, i)) {
            const cont = cur.trim();
            const lastItem = items[items.length - 1];
            lastItem.text += " " + cont;
            if (lastItem.isTask && lastItem.taskIdx >= 0) {
              ctx.tasks[lastItem.taskIdx].text = lastItem.text;
            }
            i++;
            continue;
          }
          break;
        }
        blocks.push({ type: "list", items: items });
        continue;
      }

      // 7. 普通段落（连续普通行合并）
      const paraLines = [trimmed];
      i++;
      while (i < end && !isBlockStart(lines, i)) {
        paraLines.push(lines[i].trim());
        i++;
      }
      blocks.push({ type: "paragraph", text: paraLines.join(" ") });
    }

    return blocks;
  }

  /**
   * 解析整份学习计划 Markdown
   * @param {string} md Markdown 原文
   * @param {Date} [now] 可选参考时间（用于年份推断与时段计算）
   */
  function parsePlan(md, now) {
    const ref = now instanceof Date ? now : new Date();
    const lines = normalizeText(md).split("\n");
    let title = "";
    const tasks = [];

    // 先把全文按代码块外部的 # / ## / ### 切分成 preamble 与 sections/subs
    const preambleLines = [];
    const sections = [];
    let curSection = null;
    let curSub = null;
    let inFence = false;
    let fenceMark = "";

    function pushTarget(text, lineNo) {
      if (curSub) {
        curSub._lines.push(text);
        curSub._lineNos.push(lineNo);
      } else if (curSection) {
        curSection._lines.push(text);
        curSection._lineNos.push(lineNo);
      } else {
        preambleLines.push({ text: text, lineNo: lineNo });
      }
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      // 追踪代码围栏状态，避免把代码示例里的 # 误判为标题
      const fm = /^(```|~~~)/.exec(trimmed);
      if (fm) {
        if (!inFence) {
          inFence = true;
          fenceMark = fm[1];
        } else if (trimmed.startsWith(fenceMark)) {
          inFence = false;
          fenceMark = "";
        }
        pushTarget(line, i);
        continue;
      }

      if (!inFence) {
        const h1 = /^#\s+(.*)$/.exec(trimmed);
        if (h1 && !title && !curSection) {
          title = h1[1].trim();
          continue;
        }
        const h2 = /^##\s+(.*)$/.exec(trimmed);
        if (h2) {
          const secTitle = h2[1].trim();
          curSection = {
            title: secTitle,
            date: extractDate(secTitle, ref),
            blocks: [],
            subs: [],
            _lines: [],
            _lineNos: [],
          };
          sections.push(curSection);
          curSub = null;
          continue;
        }
        const h3 = /^###\s+(.*)$/.exec(trimmed);
        if (h3 && curSection) {
          const subTitle = h3[1].trim();
          const subDate = extractDate(subTitle, ref) || curSection.date;
          curSub = {
            title: subTitle,
            date: subDate,
            time: extractTime(subTitle),
            blocks: [],
            _lines: [],
            _lineNos: [],
          };
          curSection.subs.push(curSub);
          continue;
        }
      }

      pushTarget(line, i);
    }

    // 解析 preamble 块
    const preTexts = preambleLines.map(function (x) { return x.text; });
    const preNos = preambleLines.map(function (x) { return x.lineNo; });
    const preamble = parseBlockSlice(preTexts, 0, preTexts.length, {
      tasks: tasks,
      sectionIdx: -1,
      subIdx: -1,
      mapLine: function (k) { return preNos[k]; },
    });

    // 依次解析每个 section 的导言块与每个 sub 的内容块
    sections.forEach(function (sec, si) {
      sec.blocks = parseBlockSlice(sec._lines, 0, sec._lines.length, {
        tasks: tasks,
        sectionIdx: si,
        subIdx: -1,
        mapLine: function (k) { return sec._lineNos[k]; },
      });
      delete sec._lines;
      delete sec._lineNos;

      sec.subs.forEach(function (sub, bi) {
        sub.blocks = parseBlockSlice(sub._lines, 0, sub._lines.length, {
          tasks: tasks,
          sectionIdx: si,
          subIdx: bi,
          mapLine: function (k) { return sub._lineNos[k]; },
        });
        delete sub._lines;
        delete sub._lineNos;
      });
    });

    return {
      title: title,
      preamble: preamble,
      sections: sections,
      tasks: tasks,
    };
  }

  // ========================== 行内安全渲染 ==========================

  /** 校验 Markdown 链接 URL 协议，仅允许 http/https、锚点与安全相对路径 */
  function sanitizeUrl(rawUrl) {
    const url = String(rawUrl || "").trim();
    if (!url) return null;
    // 排除控制字符与空白注入
    if (/[\u0000-\u001f\u007f]/.test(url)) return null;
    if (/^https?:\/\//i.test(url)) return url;
    if (/^#/.test(url)) return url;
    if (/^\.{0,2}\//.test(url) && !/^\/\//.test(url)) return url;
    // 无协议冒号的普通相对路径允许通过，其余协议（如 javascript:/data:）一律拦截
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url) && !/^\/\//.test(url)) return url;
    return null;
  }

  /** 将行内 Markdown 转为安全 HTML（先提取 code/link 并全部转义） */
  function renderInline(rawText) {
    const tokens = [];
    function stash(html) {
      const id = "\u0000T" + tokens.length + "\u0000";
      tokens.push(html);
      return id;
    }

    let text = String(rawText == null ? "" : rawText);

    // 1. 提取行内代码 `...`，防止内部符号被进一步解析
    text = text.replace(/`([^`]+)`/g, function (_, code) {
      return stash("<code>" + escHtml(code) + "</code>");
    });

    // 2. 提取 Markdown 链接 [label](url)（支持 URL 内含一层成对括号，如维基链接或函数调用）
    text = text.replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g, function (_, label, url) {
      const safeLabel = renderInlineBasic(label, tokens);
      const safeUrl = sanitizeUrl(url);
      if (!safeUrl) {
        // 不安全的协议仅输出纯文本 label，绝不输出 href
        return stash(safeLabel);
      }
      const isExternal = /^https?:\/\//i.test(safeUrl);
      const extra = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
      return stash('<a href="' + escHtml(safeUrl) + '"' + extra + ">" + safeLabel + "</a>");
    });

    // 3. 处理基础转义 + 粗体/斜体
    text = renderInlineBasic(text, tokens);

    // 4. 还原占位符
    return text.replace(/\u0000T(\d+)\u0000/g, function (_, idx) {
      return tokens[parseInt(idx, 10)] || "";
    });
  }

  /** 对非链接文本做 HTML 转义并渲染粗体与斜体（保护占位符不被误处理） */
  function renderInlineBasic(input, tokens) {
    // 保护已有的占位符 \u0000T\d+\u0000
    const escaped = escHtml(input);
    let out = escaped.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    // 匹配成对单星号斜体（避免误伤粗体或孤立星号）
    out = out.replace(/(^|[^\*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    if (tokens) {
      out = out.replace(/\u0000T(\d+)\u0000/g, function (_, idx) {
        return tokens[parseInt(idx, 10)] || "";
      });
    }
    return out;
  }

  // ========================== 块级 HTML 渲染 ==========================

  /** 渲染嵌套列表结构，保证父子层级语义清晰且任务复选框可无障碍操作 */
  function renderListBlock(items, plan) {
    if (!items || !items.length) return "";
    // 用栈维护嵌套的 <ul> / <ol> 标签
    const stack = [];
    const html = [];

    function openList(ordered, level) {
      const tag = ordered ? "ol" : "ul";
      const cls = level > 0 ? "plan-list is-nested" : "plan-list";
      html.push("<" + tag + ' class="' + cls + '">');
      stack.push({ tag: tag, level: level, liOpen: false });
    }

    function closeTopList() {
      const top = stack.pop();
      if (!top) return;
      if (top.liOpen) html.push("</li>");
      html.push("</" + top.tag + ">");
    }

    items.forEach(function (item) {
      const targetLevel = Math.max(0, item.level);
      while (stack.length > 0 && stack[stack.length - 1].level > targetLevel) {
        closeTopList();
      }
      if (stack.length === 0) {
        openList(item.ordered, targetLevel);
      } else if (stack[stack.length - 1].level < targetLevel) {
        openList(item.ordered, targetLevel);
      } else if (stack[stack.length - 1].tag !== (item.ordered ? "ol" : "ul")) {
        closeTopList();
        openList(item.ordered, targetLevel);
      } else if (stack[stack.length - 1].liOpen) {
        html.push("</li>");
        stack[stack.length - 1].liOpen = false;
      }

      if (item.isTask) {
        const checked = isChecked(plan, { idx: item.taskIdx, checked: item.checked });
        const doneCls = checked ? " is-done" : "";
        html.push('<li class="task-li' + doneCls + '">');
        html.push(
          '<label class="task' + doneCls + '">' +
            '<input type="checkbox" class="task-check" data-task-idx="' + item.taskIdx + '"' +
            (checked ? " checked" : "") + " />" +
            '<span class="task-text">' + renderInline(item.text) + "</span>" +
          "</label>"
        );
      } else {
        html.push('<li class="note-li">' + renderInline(item.text));
      }
      stack[stack.length - 1].liOpen = true;
    });

    while (stack.length > 0) closeTopList();
    return html.join("");
  }

  /** 将块列表渲染为 HTML 字符串 */
  function renderBlocks(blocks, plan) {
    if (!Array.isArray(blocks) || !blocks.length) return "";
    return blocks.map(function (b) {
      switch (b.type) {
        case "heading": {
          const lv = Math.min(4, Math.max(2, b.level || 4));
          return "<h" + lv + ' class="plan-sub-h">' + renderInline(b.text) + "</h" + lv + ">";
        }
        case "paragraph":
          return '<p class="plan-p">' + renderInline(b.text) + "</p>";
        case "hr":
          return '<hr class="plan-hr" />';
        case "blockquote":
          return '<blockquote class="plan-quote">' + renderBlocks(b.blocks, plan) + "</blockquote>";
        case "code":
          return '<pre class="plan-pre"><code>' + escHtml(b.text) + "</code></pre>";
        case "table": {
          const headHtml = b.header.map(function (cell, ci) {
            const align = b.aligns[ci] || "left";
            return '<th style="text-align:' + align + '">' + renderInline(cell) + "</th>";
          }).join("");
          const bodyHtml = b.rows.map(function (row) {
            const tds = b.header.map(function (_, ci) {
              const align = b.aligns[ci] || "left";
              return '<td style="text-align:' + align + '">' + renderInline(row[ci] || "") + "</td>";
            }).join("");
            return "<tr>" + tds + "</tr>";
          }).join("");
          return '<div class="plan-table-wrap"><table class="plan-table"><thead><tr>' +
            headHtml + "</tr></thead><tbody>" + bodyHtml + "</tbody></table></div>";
        }
        case "list":
          return renderListBlock(b.items, plan);
        default:
          return "";
      }
    }).join("");
  }

  /** 统计某组任务（或整份计划）的完成进度 */
  function countTasks(tasks, plan) {
    const list = Array.isArray(tasks) ? tasks : [];
    let done = 0;
    list.forEach(function (t) {
      if (isChecked(plan, t)) done++;
    });
    const total = list.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { done: done, total: total, pct: pct };
  }

  /** 获取某个 section 下所有任务（包含 section 自身与全部 sub） */
  function getSectionTasks(parsed, sectionIdx) {
    if (!parsed || !Array.isArray(parsed.tasks)) return [];
    return parsed.tasks.filter(function (t) { return t.sectionIdx === sectionIdx; });
  }

  /** 获取某个 sub 下所有任务 */
  function getSubTasks(parsed, sectionIdx, subIdx) {
    if (!parsed || !Array.isArray(parsed.tasks)) return [];
    return parsed.tasks.filter(function (t) {
      return t.sectionIdx === sectionIdx && t.subIdx === subIdx;
    });
  }

  const API = {
    STORAGE_KEY: STORAGE_KEY,
    EXPORT_VERSION: EXPORT_VERSION,
    MAX_SOURCE_BYTES: MAX_SOURCE_BYTES,
    MAX_PLANS: MAX_PLANS,
    load: load,
    save: save,
    getActive: getActive,
    addPlan: addPlan,
    removePlan: removePlan,
    setActive: setActive,
    setCheck: setCheck,
    isChecked: isChecked,
    importFile: importFile,
    exportJson: exportJson,
    exportMarkdown: exportMarkdown,
    parsePlan: parsePlan,
    statusOf: statusOf,
    isToday: isToday,
    findCurrent: findCurrent,
    renderBlocks: renderBlocks,
    renderInline: renderInline,
    countTasks: countTasks,
    getSectionTasks: getSectionTasks,
    getSubTasks: getSubTasks,
    escHtml: escHtml,
  };

  if (typeof window !== "undefined") {
    window.StudyPlan = API;
  } else if (globalScope) {
    globalScope.StudyPlan = API;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = API;
  }
})(typeof window !== "undefined" ? window : globalThis);
