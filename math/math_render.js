/**
 * 高等数学（上册）零外链 LaTeX 子集 → 原生 MathML 渲染引擎 + 智能填空判分器
 * 特点：
 *   1. 纯前端原生实现，不依赖任何 CDN（KaTeX/MathJax），离线双击 file:// 与 GitHub Pages 秒开；
 *   2. 使用递归下降花括号配对解析器，正确处理任意嵌套分式、根式、上下标、极限、积分、分段函数；
 *   3. 填空判分器同时支持“规范化字符串等价”与“白名单安全数值求值”，并能识别不定积分漏写 +C。
 */
(function (globalScope) {
  "use strict";

  // ---------------------- 基础工具函数 ----------------------

  // 将普通文本安全转义为 HTML/XML 实体，防止注入或破坏 MathML 结构
  function escXml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // 常见函数名集合：渲染为正体 <mi mathvariant="normal">
  const FUNC_NAMES = new Set([
    "sin", "cos", "tan", "cot", "sec", "csc",
    "arcsin", "arccos", "arctan", "arccot",
    "sinh", "cosh", "tanh",
    "ln", "lg", "log", "exp", "max", "min", "sup", "inf", "det"
  ]);

  // 希腊字母与常见数学变量映射
  const GREEK_MAP = {
    alpha: "α", beta: "β", gamma: "γ", delta: "δ",
    epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η",
    theta: "θ", vartheta: "ϑ", iota: "ι", kappa: "κ",
    lambda: "λ", mu: "μ", nu: "ν", xi: "ξ",
    pi: "π", rho: "ρ", sigma: "σ", tau: "τ",
    phi: "φ", varphi: "ϕ", chi: "χ", psi: "ψ", omega: "ω",
    Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ",
    Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω"
  };

  // 数学运算符与关系符映射
  const SYMBOL_MAP = {
    infty: "∞",
    to: "→",
    rightarrow: "→",
    leftarrow: "←",
    Rightarrow: "⇒",
    Leftrightarrow: "⇔",
    iff: "⇔",
    le: "≤",
    leq: "≤",
    ge: "≥",
    geq: "≥",
    neq: "≠",
    ne: "≠",
    pm: "±",
    mp: "∓",
    cdot: "·",
    times: "×",
    div: "÷",
    approx: "≈",
    sim: "∼",
    equiv: "≡",
    forall: "∀",
    exists: "∃",
    in: "∈",
    notin: "∉",
    subset: "⊂",
    subseteq: "⊆",
    cup: "∪",
    cap: "∩",
    emptyset: "∅",
    varnothing: "∅",
    partial: "∂",
    nabla: "∇",
    cdots: "⋯",
    ldots: "…",
    dots: "…",
    prime: "′",
    circ: "∘",
    angle: "∠",
    perp: "⊥",
    parallel: "∥",
    because: "∵",
    therefore: "∴",
    quad: "\u2003",
    qquad: "\u2003\u2003"
  };

  // ---------------------- LaTeX 递归下降解析器 ----------------------

  function createParser(src) {
    return { s: String(src || ""), i: 0, len: String(src || "").length };
  }

  // 跳过空白字符
  function skipWs(p) {
    while (p.i < p.len && /\s/.test(p.s[p.i])) p.i++;
  }

  // 读取一对平衡的花括号 {...} 内的原始字符串（不含最外层花括号）
  function readBraceRaw(p) {
    skipWs(p);
    if (p.i >= p.len || p.s[p.i] !== "{") return null;
    p.i++; // 跳过 '{'
    let depth = 1;
    let out = "";
    while (p.i < p.len && depth > 0) {
      const ch = p.s[p.i++];
      if (ch === "\\" && p.i < p.len) {
        // 转义字符连同反斜杠一起保留，避免 \{ \} 误影响花括号深度
        out += ch + p.s[p.i++];
        continue;
      }
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) break;
      }
      out += ch;
    }
    return out;
  }

  // 读取方括号可选参数 [...] 内的原始字符串
  function readBracketRaw(p) {
    skipWs(p);
    if (p.i >= p.len || p.s[p.i] !== "[") return null;
    p.i++;
    let depth = 1;
    let out = "";
    while (p.i < p.len && depth > 0) {
      const ch = p.s[p.i++];
      if (ch === "[") depth++;
      else if (ch === "]") {
        depth--;
        if (depth === 0) break;
      }
      out += ch;
    }
    return out;
  }

  // 读取直到 \end{envName} 的环境体原始字符串
  function readEnvBody(p, envName) {
    const endToken = "\\end{" + envName + "}";
    const idx = p.s.indexOf(endToken, p.i);
    if (idx === -1) {
      const rest = p.s.slice(p.i);
      p.i = p.len;
      return rest;
    }
    const body = p.s.slice(p.i, idx);
    p.i = idx + endToken.length;
    return body;
  }

  // 按顶层分隔符（不切开内层 {} 和 \begin...\end）分割环境行或列
  function splitTopLevel(str, delim) {
    const parts = [];
    let cur = "";
    let brace = 0;
    let envDepth = 0;
    for (let i = 0; i < str.length; i++) {
      if (str.startsWith("\\begin{", i)) {
        envDepth++;
        cur += "\\begin{";
        i += 6;
        continue;
      }
      if (str.startsWith("\\end{", i)) {
        envDepth = Math.max(0, envDepth - 1);
        cur += "\\end{";
        i += 4;
        continue;
      }
      if (brace === 0 && envDepth === 0 && str.startsWith(delim, i)) {
        parts.push(cur);
        cur = "";
        i += delim.length - 1;
        continue;
      }
      const ch = str[i];
      if (ch === "\\" && i + 1 < str.length) {
        cur += ch + str[i + 1];
        i++;
        continue;
      }
      if (ch === "{") brace++;
      else if (ch === "}") brace = Math.max(0, brace - 1);
      cur += ch;
    }
    parts.push(cur);
    return parts;
  }

  // 判断当前解析器是否处于一个非空白的单个原子（用于上下标/分式参数）
  function parseAtom(p) {
    skipWs(p);
    if (p.i >= p.len) return "<mrow></mrow>";
    const ch = p.s[p.i];

    // 花括号分组：递归解析组内表达式
    if (ch === "{") {
      const inner = readBraceRaw(p);
      return "<mrow>" + parseSequence(createParser(inner), false) + "</mrow>";
    }

    // 反斜杠命令
    if (ch === "\\") {
      return parseCommand(p);
    }

    // 数字序列（支持小数点）
    if (/[0-9]/.test(ch)) {
      let num = "";
      while (p.i < p.len && /[0-9.]/.test(p.s[p.i])) num += p.s[p.i++];
      return "<mn>" + escXml(num) + "</mn>";
    }

    // 单个英文字母作为斜体变量
    if (/[a-zA-Z]/.test(ch)) {
      p.i++;
      return "<mi>" + escXml(ch) + "</mi>";
    }

    // 中文或全角字符（兜底放到 mtext）
    if (/[\u4e00-\u9fa5]/.test(ch)) {
      let txt = "";
      while (p.i < p.len && /[\u4e00-\u9fa5]/.test(p.s[p.i])) txt += p.s[p.i++];
      return "<mtext>" + escXml(txt) + "</mtext>";
    }

    // 运算符、括号、标点
    p.i++;
    if (ch === "-") return "<mo>−</mo>";
    if (ch === "'") return "<mo>′</mo>";
    if (ch === "*" ) return "<mo>·</mo>";
    return "<mo>" + escXml(ch) + "</mo>";
  }

  // 解析 \left...\right 内部的伸缩定界符字符
  function readDelim(p) {
    skipWs(p);
    if (p.i >= p.len) return "";
    if (p.s[p.i] === "\\") {
      p.i++;
      if (p.i >= p.len) return "";
      const next = p.s[p.i];
      if (next === "{" || next === "}" || next === "|") {
        p.i++;
        return next;
      }
      let cmd = "";
      while (p.i < p.len && /[a-zA-Z]/.test(p.s[p.i])) cmd += p.s[p.i++];
      if (cmd === "langle") return "⟨";
      if (cmd === "rangle") return "⟩";
      if (cmd === "lvert" || cmd === "rvert" || cmd === "vert") return "|";
      if (cmd === "lVert" || cmd === "rVert" || cmd === "Vert") return "‖";
      if (cmd === "lfloor") return "⌊";
      if (cmd === "rfloor") return "⌋";
      if (cmd === "lceil") return "⌈";
      if (cmd === "rceil") return "⌉";
      return cmd;
    }
    const ch = p.s[p.i++];
    if (ch === ".") return ""; // \left. 或 \right. 表示隐形定界符
    return ch;
  }

  // 解析一个反斜杠命令并返回 MathML 字符串（不含后续可能的上下标附加）
  function parseCommand(p) {
    p.i++; // 跳过 '\'
    if (p.i >= p.len) return "";
    const ch = p.s[p.i];

    // 间距与转义单字符命令
    if (!/[a-zA-Z]/.test(ch)) {
      p.i++;
      if (ch === "," || ch === ";" || ch === ":") return "<mspace width=\"0.18em\"/>";
      if (ch === "!") return "<mspace width=\"-0.1em\"/>";
      if (ch === " ") return "<mspace width=\"0.25em\"/>";
      if (ch === "{") return "<mo>{</mo>";
      if (ch === "}") return "<mo>}</mo>";
      if (ch === "|") return "<mo>‖</mo>";
      if (ch === "%") return "<mo>%</mo>";
      if (ch === "\\") return "<mo linebreak=\"newline\"></mo>";
      return "<mo>" + escXml(ch) + "</mo>";
    }

    let cmd = "";
    while (p.i < p.len && /[a-zA-Z]/.test(p.s[p.i])) cmd += p.s[p.i++];

    // 分式 \frac{a}{b} / \dfrac{a}{b} / \tfrac{a}{b}
    if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
      const num = parseAtom(p);
      const den = parseAtom(p);
      return "<mfrac>" + num + den + "</mfrac>";
    }

    // 根式 \sqrt{x} 或 \sqrt[n]{x}
    if (cmd === "sqrt") {
      const idx = readBracketRaw(p);
      const body = parseAtom(p);
      if (idx !== null) {
        return "<mroot>" + body + "<mrow>" + parseSequence(createParser(idx), false) + "</mrow></mroot>";
      }
      return "<msqrt>" + body + "</msqrt>";
    }

    // 文本与正体包裹 \text / \mathrm / \operatorname / \mathbf
    if (cmd === "text" || cmd === "textrm" || cmd === "mbox") {
      const raw = readBraceRaw(p);
      return "<mtext>" + escXml(raw != null ? raw : "") + "</mtext>";
    }
    if (cmd === "mathrm" || cmd === "operatorname") {
      const raw = readBraceRaw(p);
      if (raw == null) return "";
      const trimmed = raw.trim();
      if (/^[a-zA-Z]+$/.test(trimmed)) {
        return "<mi mathvariant=\"normal\">" + escXml(trimmed) + "</mi>";
      }
      return "<mrow>" + escXml(trimmed) + "</mrow>";
    }
    if (cmd === "mathbf" || cmd === "boldsymbol") {
      const raw = readBraceRaw(p);
      return "<mi mathvariant=\"bold\">" + escXml(raw != null ? raw : "") + "</mi>";
    }

    // \left ... \right 自适应括号
    if (cmd === "left") {
      const openDelim = readDelim(p);
      const inner = parseSequence(p, true);
      const openEl = openDelim ? "<mo stretchy=\"true\">" + escXml(openDelim) + "</mo>" : "";
      const closeDelim = p._lastRightDelim || "";
      p._lastRightDelim = "";
      const closeEl = closeDelim ? "<mo stretchy=\"true\">" + escXml(closeDelim) + "</mo>" : "";
      return "<mrow>" + openEl + inner + closeEl + "</mrow>";
    }
    if (cmd === "right") {
      // 交回外层 \left 处理
      p._lastRightDelim = readDelim(p);
      p._stopRight = true;
      return "";
    }

    // 大型算子：\lim, \int, \sum, \prod（把上下限交给 munder / munderover / msubsup）
    if (cmd === "lim") {
      return { base: "<mo>lim</mo>", underOver: true };
    }
    if (cmd === "sum") {
      return { base: "<mo>∑</mo>", underOver: true };
    }
    if (cmd === "prod") {
      return { base: "<mo>∏</mo>", underOver: true };
    }
    if (cmd === "int") {
      return { base: "<mo>∫</mo>", underOver: false };
    }
    if (cmd === "iint") {
      return { base: "<mo>∬</mo>", underOver: false };
    }

    // 装饰：\overline, \underline, \hat, \bar, \vec, \tilde, \dot, \ddot
    if (cmd === "overline" || cmd === "bar") {
      return "<mover accent=\"true\">" + parseAtom(p) + "<mo>¯</mo></mover>";
    }
    if (cmd === "underline") {
      return "<munder accentunder=\"true\">" + parseAtom(p) + "<mo>_</mo></munder>";
    }
    if (cmd === "vec") {
      return "<mover accent=\"true\">" + parseAtom(p) + "<mo>→</mo></mover>";
    }
    if (cmd === "hat") {
      return "<mover accent=\"true\">" + parseAtom(p) + "<mo>^</mo></mover>";
    }
    if (cmd === "tilde") {
      return "<mover accent=\"true\">" + parseAtom(p) + "<mo>~</mo></mover>";
    }
    if (cmd === "dot") {
      return "<mover accent=\"true\">" + parseAtom(p) + "<mo>˙</mo></mover>";
    }
    if (cmd === "ddot") {
      return "<mover accent=\"true\">" + parseAtom(p) + "<mo>¨</mo></mover>";
    }

    // 环境 \begin{cases}...\end{cases} 及 matrix 系列
    if (cmd === "begin") {
      const envName = (readBraceRaw(p) || "").trim();
      const body = readEnvBody(p, envName);
      const rows = splitTopLevel(body, "\\\\")
        .map((r) => r.trim())
        .filter((r) => r.length > 0);
      const rowXml = rows
        .map((r) => {
          const cols = splitTopLevel(r, "&");
          const cellXml = cols
            .map((c) => "<mtd columnalign=\"left\">" + parseSequence(createParser(c), false) + "</mtd>")
            .join("");
          return "<mtr>" + cellXml + "</mtr>";
        })
        .join("");
      if (envName === "cases") {
        return "<mrow><mo stretchy=\"true\">{</mo><mtable rowspacing=\"0.35em\" columnspacing=\"0.9em\">" + rowXml + "</mtable></mrow>";
      }
      if (envName === "pmatrix") {
        return "<mrow><mo stretchy=\"true\">(</mo><mtable>" + rowXml + "</mtable><mo stretchy=\"true\">)</mo></mrow>";
      }
      if (envName === "bmatrix") {
        return "<mrow><mo stretchy=\"true\">[</mo><mtable>" + rowXml + "</mtable><mo stretchy=\"true\">]</mo></mrow>";
      }
      if (envName === "vmatrix") {
        return "<mrow><mo stretchy=\"true\">|</mo><mtable>" + rowXml + "</mtable><mo stretchy=\"true\">|</mo></mrow>";
      }
      return "<mtable>" + rowXml + "</mtable>";
    }

    // 正体初等函数
    if (FUNC_NAMES.has(cmd)) {
      return "<mi mathvariant=\"normal\">" + escXml(cmd) + "</mi>";
    }

    // 常见变体符号
    if (cmd === "displaystyle") return "";
    if (cmd === "limits") return "";
    if (cmd === "nolimits") return "";
    if (cmd === "big" || cmd === "Big" || cmd === "bigg" || cmd === "Bigg") return "";
    if (cmd === "langle") return "<mo>⟨</mo>";
    if (cmd === "rangle") return "<mo>⟩</mo>";
    if (cmd === "lvert" || cmd === "rvert" || cmd === "vert") return "<mo>|</mo>";
    if (cmd === "lVert" || cmd === "rVert" || cmd === "Vert") return "<mo>‖</mo>";

    if (Object.prototype.hasOwnProperty.call(GREEK_MAP, cmd)) {
      return "<mi>" + escXml(GREEK_MAP[cmd]) + "</mi>";
    }
    if (Object.prototype.hasOwnProperty.call(SYMBOL_MAP, cmd)) {
      return "<mo>" + escXml(SYMBOL_MAP[cmd]) + "</mo>";
    }

    // 未识别的命令优雅保留名称，避免白屏或吞掉内容
    return "<mi mathvariant=\"normal\">" + escXml(cmd) + "</mi>";
  }

  // 解析一串相邻节点并处理其紧随的上下标 _ / ^
  function parseSequence(p, stopAtRight) {
    let out = "";
    while (p.i < p.len) {
      skipWs(p);
      if (p.i >= p.len) break;

      // 提前探测 \right 结束当前定界符组
      if (stopAtRight && p.s.startsWith("\\right", p.i) && !/[a-zA-Z]/.test(p.s[p.i + 6] || "")) {
        p.i += 6;
        p._lastRightDelim = readDelim(p);
        break;
      }

      const rawNode = parseAtom(p);
      let baseXml = typeof rawNode === "string" ? rawNode : rawNode.base;
      const useUnderOver = typeof rawNode === "object" && rawNode.underOver;

      // 处理可能同时出现的下标与上标（支持 _a^b 与 ^b_a 两种顺序）
      let subXml = null;
      let supXml = null;
      while (true) {
        skipWs(p);
        if (p.i < p.len && p.s[p.i] === "_") {
          p.i++;
          subXml = parseAtom(p);
        } else if (p.i < p.len && p.s[p.i] === "^") {
          p.i++;
          supXml = parseAtom(p);
        } else {
          break;
        }
      }

      if (subXml !== null && supXml !== null) {
        baseXml = useUnderOver
          ? "<munderover>" + baseXml + subXml + supXml + "</munderover>"
          : "<msubsup>" + baseXml + subXml + supXml + "</msubsup>";
      } else if (subXml !== null) {
        baseXml = useUnderOver
          ? "<munder>" + baseXml + subXml + "</munder>"
          : "<msub>" + baseXml + subXml + "</msub>";
      } else if (supXml !== null) {
        baseXml = useUnderOver
          ? "<mover>" + baseXml + supXml + "</mover>"
          : "<msup>" + baseXml + supXml + "</msup>";
      }

      out += baseXml;
    }
    return out;
  }

  // 把一段纯 LaTeX 源码渲染为原生 MathML 标签
  function latexToMathML(latex, displayMode) {
    try {
      const inner = parseSequence(createParser(latex), false);
      const disp = displayMode ? "display=\"block\" displaystyle=\"true\"" : "display=\"inline\" displaystyle=\"true\"";
      return "<math xmlns=\"http://www.w3.org/1998/Math/MathML\" class=\"" + (displayMode ? "math-block" : "math-inline") + "\" " + disp + ">" + inner + "</math>";
    } catch (e) {
      // 兜底：绝不抛出异常中断页面渲染
      return "<span class=\"math-fallback\">" + escXml(latex) + "</span>";
    }
  }

  // 将混合中文与 $...$ / $$...$$ 的字符串转换为安全的 HTML 片段
  function renderMathText(text) {
    const src = String(text == null ? "" : text);
    let out = "";
    let i = 0;

    while (i < src.length) {
      // 块级公式 $$...$$
      if (src[i] === "$" && src[i + 1] === "$") {
        const end = src.indexOf("$$", i + 2);
        if (end !== -1) {
          const formula = src.slice(i + 2, end).trim();
          out += "<div class=\"math-display-wrap\">" + latexToMathML(formula, true) + "</div>";
          i = end + 2;
          continue;
        }
      }
      // 行内公式 $...$
      if (src[i] === "$") {
        let end = i + 1;
        while (end < src.length) {
          if (src[end] === "$" && src[end - 1] !== "\\") break;
          end++;
        }
        if (end < src.length && src[end] === "$") {
          const formula = src.slice(i + 1, end).trim();
          out += latexToMathML(formula, false);
          i = end + 1;
          continue;
        }
      }
      // 普通文本：逐段收集直到下一个 $ 或换行
      if (src[i] === "\n") {
        out += "<br/>";
        i++;
        continue;
      }
      let nextDollar = src.indexOf("$", i);
      let nextNl = src.indexOf("\n", i);
      if (nextDollar === -1) nextDollar = src.length;
      if (nextNl === -1) nextNl = src.length;
      const stop = Math.min(nextDollar, nextNl);
      // 若停在孤立的未闭合 $ 位置，至少推进 1 字符防止死循环
      if (stop === i) {
        out += escXml(src[i]);
        i++;
      } else {
        out += escXml(src.slice(i, stop));
        i = stop;
      }
    }
    return out;
  }

  // ---------------------- 填空题规范化与安全等价判分 ----------------------

  // 全角字符转半角并统一数学符号写法
  function normalizeExpr(raw) {
    let s = String(raw == null ? "" : raw);
    // 全角 ASCII 转半角
    s = s.replace(/[\uff01-\uff5e]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
    s = s.replace(/\u3000/g, " ");
    // 统一常见符号与空白
    s = s.replace(/\s+/g, "")
      .replace(/[−–—﹣]/g, "-")
      .replace(/[＋]/g, "+")
      .replace(/[×·•⋅]/g, "*")
      .replace(/[÷]/g, "/")
      .replace(/π/g, "pi")
      .replace(/∞/g, "inf")
      .replace(/√/g, "sqrt")
      .replace(/≤/g, "<=")
      .replace(/≥/g, ">=")
      .replace(/≠/g, "!=")
      .replace(/（/g, "(")
      .replace(/）/g, ")")
      .replace(/［/g, "[")
      .replace(/］/g, "]")
      .replace(/，/g, ",")
      .replace(/；/g, ";")
      .replace(/\*\*/g, "^")
      .toLowerCase();
    // 去掉常见的 "+∞" 前导加号
    if (s === "+inf") s = "inf";
    // 兼容用户写 "\pi"、"\\frac{a}{b}"、"e^{2x}" 等常见简写
    s = s
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "(($1)/($2))")
      .replace(/\{([^{}]+)\}/g, "($1)")
      .replace(/\\pi/g, "pi").replace(/\\infty/g, "inf").replace(/\\ln/g, "ln")
      .replace(/\\sin/g, "sin").replace(/\\cos/g, "cos").replace(/\\tan/g, "tan")
      .replace(/\\cdot/g, "*").replace(/\\times/g, "*").replace(/\\left|\\right/g, "");
    return s;
  }

  // 检测并剥离不定积分末尾的 "+c" 或开头的 "c+" 常数项
  function stripTrailingC(norm) {
    const mTail = norm.match(/^(.*)\+c$/);
    if (mTail && mTail[1].length > 0) return { hasC: true, body: mTail[1] };
    const mHead = norm.match(/^c\+(.*)$/);
    if (mHead && mHead[1].length > 0) return { hasC: true, body: mHead[1] };
    return { hasC: false, body: norm };
  }

  // 通用安全表达式求值（allowX=true 时把未知数 x 代入给定实数，支持 |...| 绝对值及一元负号幂）
  function compileSafeExpr(norm, allowX) {
    if (!norm) return null;
    // 仅允许纯数学字符集合（allowX 时允许竖线用于绝对值）
    const allowedChars = allowX ? /^[0-9+\-*/^().a-z|]+$/ : /^[0-9+\-*/^().a-z]+$/;
    if (!allowedChars.test(norm)) return null;
    let expr = norm;
    // 将成对绝对值 |...| 替换为 abs(...)
    if (allowX && expr.includes("|")) {
      expr = expr.replace(/\|([^|]+)\|/g, "abs($1)");
      if (expr.includes("|")) return null;
    }
    // 处理无括号的常见写法，如 ln2 -> ln(2), sin3x -> sin(3x), e^2x 保持
    expr = expr.replace(/(sqrt|ln|log|exp|sin|cos|tan|abs)(\d+(?:\.\d+)?x?)(?![a-z0-9])/g, "$1($2)");
    if (allowX) {
      expr = expr.replace(/(sqrt|ln|log|exp|sin|cos|tan|abs)(x)(?![a-z0-9])/g, "$1($2)");
      // 把 e^2x 这类紧跟数字与 x 的指数补全括号（仅匹配单字母 e 后接简单系数 x）
      expr = expr.replace(/\be\^(-?\d+(?:\.\d+)?x)(?![0-9a-z(])/g, "e^($1)");
    }
    // 处理 "x" 与函数名连写如 "xsin(x)" -> "x*sin(x)"、"xe^(x)" -> "x*e^(x)"
    if (allowX) {
      expr = expr.replace(/x(pi|e|sqrt|ln|log|exp|sin|cos|tan|abs|\()/g, "x*$1");
    }
    // 校验所有英文单词均在严格白名单内
    const wordsCheck = expr.match(/[a-z]+/g) || [];
    const allowedPre = allowX
      ? new Set(["pi", "e", "x", "sqrt", "ln", "log", "exp", "sin", "cos", "tan", "abs"])
      : new Set(["pi", "e", "sqrt", "ln", "log", "exp", "sin", "cos", "tan", "abs"]);
    for (const w of wordsCheck) {
      if (!allowedPre.has(w)) return null;
    }
    // 处理隐式乘号：如 2pi、3e、2x、2(、)(、)x
    const varToken = allowX ? "x|pi|e|sqrt|ln|log|exp|sin|cos|tan|abs|\\(" : "pi|e|sqrt|ln|log|exp|sin|cos|tan|abs|\\(";
    expr = expr
      .replace(new RegExp("(\\d)(" + varToken + ")", "g"), "$1*$2")
      .replace(new RegExp("(\\))(" + (allowX ? "x|" : "") + "pi|e|sqrt|ln|log|exp|sin|cos|tan|abs|\\d|\\()", "g"), "$1*$2")
      .replace(/\b(pi)\s*(?=[0-9(a-z])/g, "$1*");
    if (allowX) {
      expr = expr.replace(/\bx(?=\d)/g, "x*");
    }

    // 用小型递归下降解析器处理 ^、一元正负号与四则运算，彻底根治 JS 中 "-(2)**2" 语法错误
    let i = 0;
    const len = expr.length;
    const eat = (ch) => { if (expr[i] === ch) { i++; return true; } return false; };
    const parsePrimary = (xVal) => {
      if (eat("(")) {
        const v = parseAdd(xVal);
        if (!eat(")")) throw new Error("unclosed paren");
        return v;
      }
      // 读取标识符（函数名或常量/变量）
      const mId = expr.slice(i).match(/^[a-z]+/);
      if (mId) {
        const id = mId[0];
        i += id.length;
        if (id === "pi") return Math.PI;
        if (id === "e") return Math.E;
        if (allowX && id === "x") return xVal;
        if (!eat("(")) throw new Error("fn missing (");
        const arg = parseAdd(xVal);
        if (!eat(")")) throw new Error("fn missing )");
        if (id === "sqrt") return Math.sqrt(arg);
        if (id === "ln") return Math.log(arg);
        if (id === "log") return Math.log10(arg);
        if (id === "exp") return Math.exp(arg);
        if (id === "sin") return Math.sin(arg);
        if (id === "cos") return Math.cos(arg);
        if (id === "tan") return Math.tan(arg);
        if (id === "abs") return Math.abs(arg);
        throw new Error("unknown id");
      }
      // 读取十进制数字
      const mNum = expr.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/);
      if (mNum) {
        i += mNum[0].length;
        return Number(mNum[0]);
      }
      throw new Error("unexpected token");
    };
    const parsePower = (xVal) => {
      const base = parsePrimary(xVal);
      if (eat("^")) {
        // 指数位允许一元正负号（如 e^-1），且 ^ 右结合
        const exp = parseUnary(xVal);
        return Math.pow(base, exp);
      }
      return base;
    };
    const parseUnary = (xVal) => {
      if (eat("+")) return parseUnary(xVal);
      // 数学惯例：-a^b 等价 -(a^b)，而非 (-a)^b
      if (eat("-")) return -parseUnary(xVal);
      return parsePower(xVal);
    };
    const parseMul = (xVal) => {
      let left = parseUnary(xVal);
      while (i < len) {
        if (eat("*")) left *= parseUnary(xVal);
        else if (eat("/")) left /= parseUnary(xVal);
        else break;
      }
      return left;
    };
    const parseAdd = (xVal) => {
      let left = parseMul(xVal);
      while (i < len) {
        if (eat("+")) left += parseMul(xVal);
        else if (eat("-")) left -= parseMul(xVal);
        else break;
      }
      return left;
    };

    return (xVal) => {
      i = 0;
      try {
        const val = parseAdd(xVal);
        if (i !== len || typeof val !== "number" || !Number.isFinite(val)) return null;
        return val;
      } catch (e) {
        return null;
      }
    };
  }

  // 白名单安全数值求值：把 "2pi", "ln2", "-e^-1", "sqrt(3)/2" 等转成精确数值
  function safeEvalNumeric(norm) {
    const fn = compileSafeExpr(norm, false);
    return fn ? fn(0) : null;
  }

  // 检测两个含 x 的不定积分原函数是否只差一个常数（多点安全数值采样）
  function areAntiderivativesEquiv(userBody, accBody) {
    const fu = compileSafeExpr(userBody, true);
    const fa = compileSafeExpr(accBody, true);
    if (!fu || !fa) return false;
    const samplePts = [0.27, 0.43, 0.83, 1.19, 1.73];
    const diffs = [];
    let maxMag = 1;
    for (const xv of samplePts) {
      const uv = fu(xv);
      const av = fa(xv);
      if (uv === null || av === null) continue;
      diffs.push(uv - av);
      maxMag = Math.max(maxMag, Math.abs(uv), Math.abs(av));
    }
    if (diffs.length < 3) return false;
    const minD = Math.min(...diffs);
    const maxD = Math.max(...diffs);
    // 所有采样点差值几乎相等（允许常数偏移为 0 或任意有限常数，但防止误判相差倍数或导数不同的式子）
    return (maxD - minD) <= 1e-4 * maxMag && Math.abs(minD) <= 1e-4 * maxMag;
  }

  // 判分入口：返回 { ok: boolean, hint?: string }
  function checkBlankAnswer(userRaw, accepts, meta) {
    const userNorm = normalizeExpr(userRaw);
    if (!userNorm) return { ok: false, hint: "" };
    const accList = (Array.isArray(accepts) ? accepts : [accepts]).map(normalizeExpr).filter(Boolean);

    // 1. 直接匹配规范化等价答案集合
    if (accList.includes(userNorm)) return { ok: true };

    // 2. 若题目是不定积分并要求 +C，支持漏写 +C 提示以及等价变形数值采样核验
    if (meta && meta.requireC) {
      const uStrip = stripTrailingC(userNorm);
      for (const acc of accList) {
        const aStrip = stripTrailingC(acc);
        const bodyMatch = uStrip.body === aStrip.body || areAntiderivativesEquiv(uStrip.body, aStrip.body);
        if (bodyMatch) {
          if (uStrip.hasC) return { ok: true };
          if (aStrip.hasC) return { ok: false, hint: "主表达式正确，但不定积分漏写了任意常数 +C！" };
        }
      }
      return { ok: false, hint: "" };
    }

    // 3. 尝试安全数值等价判定（如 0.5 vs 1/2，pi/4 vs 0.785398，-e^-1 vs -1/e）
    const uVal = safeEvalNumeric(userNorm);
    if (uVal !== null) {
      for (const acc of accList) {
        const aVal = safeEvalNumeric(acc);
        if (aVal !== null) {
          const tol = 1e-5 * Math.max(1, Math.abs(aVal));
          if (Math.abs(uVal - aVal) <= tol) {
            return { ok: true };
          }
        }
      }
    }

    return { ok: false, hint: "" };
  }

  // 将用户输入的轻量纯文本数学式转成 MathML 实时预览
  function previewUserMath(raw) {
    const trimmed = String(raw == null ? "" : raw).trim();
    if (!trimmed) return "";
    let tex = trimmed
      .replace(/−/g, "-")
      .replace(/×/g, "\\times ")
      .replace(/·/g, "\\cdot ")
      .replace(/∞/g, "\\infty ")
      .replace(/π/g, "\\pi ")
      .replace(/\bpi\b/gi, "\\pi ")
      .replace(/\binf\b/gi, "\\infty ")
      .replace(/√\(([^)]+)\)/g, "\\sqrt{$1}")
      .replace(/sqrt\(([^)]+)\)/gi, "\\sqrt{$1}")
      .replace(/\bln\b/gi, "\\ln ")
      .replace(/\bsin\b/gi, "\\sin ")
      .replace(/\bcos\b/gi, "\\cos ")
      .replace(/\btan\b/gi, "\\tan ")
      .replace(/([+-]?[0-9a-zA-Z\\]+)\/([0-9a-zA-Z\\]+)/g, "\\frac{$1}{$2}")
      .replace(/\^([+-]?[0-9a-zA-Z]+)/g, "^{$1}");
    return latexToMathML(tex, false);
  }

  const API = {
    renderMathText,
    latexToMathML,
    normalizeExpr,
    checkBlankAnswer,
    previewUserMath,
    safeEvalNumeric
  };

  // 同时挂载到浏览器 window 与 Node CommonJS，便于双重测试复用
  if (typeof globalScope !== "undefined") {
    globalScope.MATH_RENDER = API;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = API;
  }
})(typeof window !== "undefined" ? window : globalThis);
