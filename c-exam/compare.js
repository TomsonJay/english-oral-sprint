/**
 * 输出比对模块 compare.js
 * 严格 1:1 复刻 exam-system/app/judge.py 中的比对逻辑：
 * - compareStrict (standard)
 * - compareFloatEps (float_eps)
 * - compareUnorderedLines (unordered_lines)
 * - compareByMode
 */

/** 将 Windows/老 Mac 换行统一替换为 \n */
export function unifyNewlines(text) {
  return String(text ?? "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

/** 逐行去掉行尾空格与制表符（保留前导空格和内部空格），并去掉文末空行 */
export function normalizeLines(text) {
  const lines = unifyNewlines(text)
    .split("\n")
    .map((ln) => ln.replace(/[ \t]+$/, ""));
  while (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop();
  }
  return lines;
}

/** 比较两个字符串数组是否完全相等 */
function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/** 模拟 Python str.split()：按任意空白符切分并去除空串 */
function pySplitWhitespace(text) {
  const trimmed = text.trim();
  return trimmed === "" ? [] : trimmed.split(/\s+/);
}

/** 按 Unicode 码点升序比较（与 Python sorted() 一致） */
function codePointCompare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * 纯黑盒标准比对：
 * - AC：统一换行、去行尾空格/制表符及文末空行后完全一致
 * - PE：按行不一致，但折叠全部空白后的 token 序列一致
 * - WA：内容不同
 */
export function compareStrict(expected, actual) {
  const e = unifyNewlines(expected);
  const a = unifyNewlines(actual);
  if (arraysEqual(normalizeLines(e), normalizeLines(a))) {
    return "AC";
  }
  if (pySplitWhitespace(e).join(" ") === pySplitWhitespace(a).join(" ")) {
    return "PE";
  }
  return "WA";
}

/** 尝试将单个 token 解析为有限十进制浮点数（对齐 Python float() 行为） */
const PY_FLOAT_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
function tryParseFloat(token) {
  if (!PY_FLOAT_RE.test(token)) return null;
  const val = Number(token);
  return Number.isFinite(val) ? val : null;
}

/** 浮点容差比对：逐 token 比较，有限浮点数允许误差 <= eps */
export function compareFloatEps(expected, actual, eps = 1e-2) {
  if (compareStrict(expected, actual) === "AC") {
    return "AC";
  }
  const eToks = pySplitWhitespace(unifyNewlines(expected));
  const aToks = pySplitWhitespace(unifyNewlines(actual));
  if (eToks.length !== aToks.length) {
    return "WA";
  }
  for (let i = 0; i < eToks.length; i++) {
    if (eToks[i] === aToks[i]) continue;
    const fe = tryParseFloat(eToks[i]);
    const fa = tryParseFloat(aToks[i]);
    if (fe === null || fa === null) return "WA";
    // 增加极小相对松弛量，消除 |5788.13 - 5788.12| = 0.010000000000218279 的二进制误差
    const effEps = eps + Math.max(1, Math.abs(fe), Math.abs(fa)) * 1e-9;
    if (Math.abs(fe - fa) > effEps) {
      return "WA";
    }
  }
  return "AC";
}

/** 无序行比对：忽略行顺序，先按严格行比较，再按折叠空白后的行内容区分 PE */
export function compareUnorderedLines(expected, actual) {
  const eLines = normalizeLines(expected);
  const aLines = normalizeLines(actual);
  const eSorted = [...eLines].sort(codePointCompare);
  const aSorted = [...aLines].sort(codePointCompare);
  if (arraysEqual(eSorted, aSorted)) {
    return "AC";
  }
  const eNorm = eLines
    .filter((ln) => ln.trim() !== "")
    .map((ln) => pySplitWhitespace(ln).join(" "))
    .sort(codePointCompare);
  const aNorm = aLines
    .filter((ln) => ln.trim() !== "")
    .map((ln) => pySplitWhitespace(ln).join(" "))
    .sort(codePointCompare);
  if (arraysEqual(eNorm, aNorm)) {
    return "PE";
  }
  return "WA";
}

/** 按题目 judge_mode 选择比对策略 */
export function compareByMode(expected, actual, judgeMode = "standard") {
  const mode = String(judgeMode || "standard").trim().toLowerCase();
  if (mode === "float_eps") {
    return compareFloatEps(expected, actual);
  }
  if (mode === "unordered_lines") {
    return compareUnorderedLines(expected, actual);
  }
  return compareStrict(expected, actual);
}

/** 严重度排序（与 judge.py 保持一致） */
export const VERDICT_ORDER = {
  AC: 0,
  PE: 1,
  WA: 2,
  RE: 3,
  OLE: 4,
  MLE: 5,
  TLE: 6,
};
