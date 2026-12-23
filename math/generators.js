/**
 * 高等数学（上册）18 类参数化纯随机造题引擎（window.MATH_GENERATORS）
 * 特点：
 *   1. 覆盖第 1–6 章全部高频题型，每次调用随机生成干净系数与唯一答案；
 *   2. 内置精确有理数工具（gcd / 约分 / LaTeX 与纯文本同步输出），绝不出现 2/4、+-3、1x 等丑陋格式；
 *   3. 每道题均支持转化为目标题型（single / blank / calc / proof），自带去重干扰项与分步采分点（8 分 / 12 分）。
 */
(function (globalScope) {
  "use strict";

  // ---------------------- 基础随机与精确有理数工具 ----------------------

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function randNonZero(min, max) {
    let v = 0;
    while (v === 0) v = randInt(min, max);
    return v;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function uid(tag) {
    return "dyn-" + tag + "-" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  }

  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x || 1;
  }

  // 约分有理数，保证分母恒为正
  function normFrac(n, d) {
    if (d === 0) throw new Error("分母不能为 0");
    if (n === 0) return { n: 0, d: 1 };
    const sign = (n < 0) !== (d < 0) ? -1 : 1;
    const g = gcd(n, d);
    return { n: sign * Math.abs(n) / g, d: Math.abs(d) / g };
  }

  // 将分数转为 LaTeX（整数不画分数线，负号放分数线前）
  function fracTex(n, d) {
    const f = normFrac(n, d);
    if (f.d === 1) return String(f.n);
    if (f.n < 0) return "-\\frac{" + (-f.n) + "}{" + f.d + "}";
    return "\\frac{" + f.n + "}{" + f.d + "}";
  }

  // 将分数转为纯文本判分格式（如 "-3/2", "4"）
  function fracPlain(n, d) {
    const f = normFrac(n, d);
    if (f.d === 1) return String(f.n);
    return f.n + "/" + f.d;
  }

  // 格式化单项式的系数部分（如 1x -> x, -1x -> -x, 0 -> ""）
  function coefTerm(c, varPart, isFirst) {
    if (c === 0) return "";
    const absC = Math.abs(c);
    const signStr = c < 0 ? (isFirst ? "-" : " - ") : (isFirst ? "" : " + ");
    if (!varPart) return signStr + absC;
    return signStr + (absC === 1 ? "" : absC) + varPart;
  }

  // 生成多项式 LaTeX（按降幂数组，如 [1, -3, 2] -> "x^2 - 3x + 2"）
  function polyTex(terms) {
    let out = "";
    let first = true;
    for (const t of terms) {
      const s = coefTerm(t.c, t.v, first);
      if (s) {
        out += s;
        first = false;
      }
    }
    return out || "0";
  }

  // 生成 4 个互异的选项并随机洗牌，返回 { options, answer }
  function buildMcqFromCorrect(correctTex, distractorPool) {
    const seen = new Set([correctTex]);
    const list = [correctTex];
    for (const d of distractorPool) {
      if (list.length >= 4) break;
      if (d && !seen.has(d)) {
        seen.add(d);
        list.push(d);
      }
    }
    // 兜底保证永远满 4 项互异：若带 $...$ 包裹则把 " + k" 放进数学公式内部，避免破损排版
    let k = 1;
    while (list.length < 4) {
      const fallback = /^\$[^$]+\$$/.test(correctTex)
        ? `$${correctTex.slice(1, -1)} + ${k}$`
        : `${correctTex} + ${k}`;
      if (!seen.has(fallback)) {
        seen.add(fallback);
        list.push(fallback);
      }
      k++;
    }
    const shuffled = shuffle(list);
    return { options: shuffled, answer: shuffled.indexOf(correctTex) };
  }

  // 生成分数类题目的干扰项池（确保不与正确答案重复）
  function fracDistractors(n, d, extraTex) {
    const ans = fracTex(n, d);
    const candidates = extraTex ? extraTex.slice() : [];
    const offsets = [
      [n + d, d], [n - d, d], [-n, d], [d, n === 0 ? 1 : n],
      [n + 1, d], [n - 1, d], [n, d + 1], [n + 2, d], [n * 2, d]
    ];
    for (const [on, od] of offsets) {
      if (od === 0) continue;
      const t = fracTex(on, od);
      if (t !== ans) candidates.push(t);
    }
    return candidates;
  }

  // 把统一内部题描述打包为目标题型对象
  function wrapQuestion(spec, targetType) {
    const base = {
      id: uid(spec.genId),
      chapter: spec.chapter,
      topic: spec.topic,
      difficulty: spec.difficulty || 2,
      bookTag: "随机参数 · " + spec.bookTag,
      isDynamic: true,
      genId: spec.genId,
    };

    if (targetType === "single") {
      const mcq = buildMcqFromCorrect(spec.ansTexWrap, spec.distractors);
      return {
        ...base,
        stem: spec.mcqStem || spec.stem + "（　　）。",
        options: mcq.options,
        answer: mcq.answer,
        analysis: spec.analysis,
      };
    }

    if (targetType === "blank") {
      return {
        ...base,
        stem: spec.blankStem || spec.stem + " =",
        answerDisplay: spec.ansTexWrap,
        accepts: spec.accepts,
        requireC: Boolean(spec.requireC),
        analysis: spec.analysis,
      };
    }

    if (targetType === "proof") {
      // 只有自带 12 分采分点的应用/证明生成器才会作为 proof 使用
      const steps = spec.proofSteps || spec.steps;
      return {
        ...base,
        stem: spec.calcStem || spec.stem,
        finalAnswer: spec.ansTexWrap,
        steps: steps,
        analysisNote: spec.analysisNote || spec.analysis,
      };
    }

    // 默认 calc（8 分采分点）
    return {
      ...base,
      stem: spec.calcStem || spec.stem,
      finalAnswer: spec.ansTexWrap,
      steps: spec.steps,
      analysisNote: spec.analysisNote || spec.analysis,
    };
  }

  // ====================== 18 类参数化造题器 ======================

  // ---------- 第 1 章：函数与极限（4 类） ----------

  // 1. 等价无穷小 0/0 极限
  function genCh1EquivLimit(type) {
    const mode = pick(["sinTan", "oneMinusCos", "expArctan"]);
    let a, b, c, stemExpr, num, den, steps;
    if (mode === "sinTan") {
      a = randInt(1, 5);
      b = randInt(1, 4);
      c = randInt(2, 6);
      stemExpr = `\\lim_{x\\to 0}\\frac{\\sin ${a === 1 ? "" : a}x + \\tan ${b === 1 ? "" : b}x}{\\ln(1+${c}x)}`;
      num = a + b;
      den = c;
      steps = [
        { title: "判断型别并拆项", content: `代入 $x=0$ 为 $\\frac{0}{0}$ 型，拆成两项：$\\lim_{x\\to 0}\\left(\\frac{\\sin ${a === 1 ? "" : a}x}{\\ln(1+${c}x)}+\\frac{\\tan ${b === 1 ? "" : b}x}{\\ln(1+${c}x)}\\right)$。`, points: 3 },
        { title: "使用等价无穷小代换", content: `当 $x\\to 0$ 时 $\\sin ${a === 1 ? "" : a}x\\sim ${a}x$，$\\tan ${b === 1 ? "" : b}x\\sim ${b}x$，$\\ln(1+${c}x)\\sim ${c}x$。`, points: 3 },
        { title: "合并约分得出答案", content: `原式 $=\\frac{${a}+${b}}{${c}}=${fracTex(num, den)}$。`, points: 2 },
      ];
    } else if (mode === "oneMinusCos") {
      a = randInt(2, 6);
      b = randInt(1, 5);
      stemExpr = `\\lim_{x\\to 0}\\frac{1-\\cos(${a}x)}{${b === 1 ? "" : b}x^2}`;
      num = a * a;
      den = 2 * b;
      steps = [
        { title: "识别 $\\frac{0}{0}$ 型", content: "分子分母均趋于 $0$，适用等价无穷小代换。", points: 2 },
        { title: "应用 $1-\\cos u \\sim \\frac{1}{2}u^2$", content: `当 $x\\to 0$ 时 $1-\\cos(${a}x)\\sim \\frac{1}{2}(${a}x)^2=\\frac{${a * a}}{2}x^2$。`, points: 4 },
        { title: "约去 $x^2$ 化简", content: `原式 $=\\frac{${a * a}}{2\\times ${b}}=${fracTex(num, den)}$。`, points: 2 },
      ];
    } else {
      a = randInt(2, 6);
      b = randInt(1, 5);
      stemExpr = `\\lim_{x\\to 0}\\frac{e^{${a}x}-1}{\\arctan(${b === 1 ? "" : b}x)}`;
      num = a;
      den = b;
      steps = [
        { title: "识别 $\\frac{0}{0}$ 型", content: "分子 $e^{ax}-1\\to 0$，分母 $\\arctan(bx)\\to 0$。", points: 2 },
        { title: "分别作等价代换", content: `当 $x\\to 0$ 时 $e^{${a}x}-1\\sim ${a}x$，$\\arctan(${b === 1 ? "" : b}x)\\sim ${b}x$。`, points: 4 },
        { title: "约去 $x$ 得出结果", content: `原式 $=\\frac{${a}}{${b}}=${fracTex(num, den)}$。`, points: 2 },
      ];
    }
    const ans = fracTex(num, den);
    const valPlain = fracPlain(num, den);
    const f = normFrac(num, den);
    const dec = f.d === 1 ? [] : [(f.n / f.d).toFixed(4).replace(/0+$/, "").replace(/\.$/, "")];
    return wrapQuestion({
      genId: "ch1_equiv",
      chapter: "ch1",
      topic: "等价无穷小极限",
      difficulty: 1,
      bookTag: "等价代换",
      stem: `极限 $${stemExpr}$ 的结果是`,
      mcqStem: `极限 $${stemExpr}$ 等于（　　）。`,
      blankStem: `计算极限：$${stemExpr} =$ ________。`,
      calcStem: `求极限：$$${stemExpr}$$`,
      ansTexWrap: `$${ans}$`,
      accepts: [valPlain, ...dec],
      distractors: fracDistractors(num, den).map((t) => `$${t}$`),
      steps,
      analysis: `运用 $x\\to 0$ 时常用等价无穷小替换，化简得 $${ans}$。`,
    }, type);
  }

  // 2. 1^∞ 第二重要极限
  function genCh1ExpLimit(type) {
    const a = randNonZero(-4, 5);
    const b = randInt(1, 3);
    const c = randInt(1, 4);
    const d = randInt(-3, 5);
    const expN = a * c;
    const expD = b;
    const f = normFrac(expN, expD);
    const signA = a > 0 ? "+" : "-";
    const absA = Math.abs(a);
    const dStr = d === 0 ? "" : (d > 0 ? `+${d}` : `${d}`);
    const baseInner = b === 1 ? `1 ${signA} \\frac{${absA}}{x}` : `1 ${signA} \\frac{${absA}}{${b}x}`;
    const stemExpr = `\\lim_{x\\to\\infty}\\left(${baseInner}\\right)^{${c === 1 ? "" : c}x${dStr}}`;

    const ansTex = f.n === 0 ? "1" : (f.n === 1 && f.d === 1 ? "e" : `e^{${fracTex(f.n, f.d)}}`);
    const expPlain = fracPlain(f.n, f.d);
    const accepts = f.n === 1 && f.d === 1
      ? ["e", "e^1", "exp(1)"]
      : [`e^(${expPlain})`, `exp(${expPlain})`, ...(f.d === 1 ? [`e^${f.n}`] : [])];
    const distractors = [
      `$e^{${fracTex(f.n + 1, f.d)}}$`,
      `$e^{${fracTex(-f.n, f.d)}}$`,
      `$e^{${fracTex(f.n + 2, f.d)}}$`,
      `$e^{${fracTex(a, b)}}$`,
      `$e^{${fracTex(c, b)}}$`,
      `$e^{${fracTex(2 * f.n, f.d)}}$`,
      "$1$",
    ].map((x) => x.replace("e^{1}", "e").replace("e^{0}", "1"));

    // 格式化第二步中的 a*d/(b*x) 余项，消除 "+-6/(2x)" 或 "+0/(bx)" 以及 "1x"
    const adVal = a * d;
    const remStr = adVal === 0
      ? ""
      : (adVal > 0 ? `+\\frac{${adVal}}{${b === 1 ? "" : b}x}` : `-\\frac{${-adVal}}{${b === 1 ? "" : b}x}`);

    return wrapQuestion({
      genId: "ch1_important",
      chapter: "ch1",
      topic: "第二重要极限",
      difficulty: 2,
      bookTag: "1^∞ 极限",
      stem: `极限 $${stemExpr}$ 等于`,
      mcqStem: `极限 $${stemExpr}$ 等于（　　）。`,
      blankStem: `计算极限：$${stemExpr} =$ ________。`,
      calcStem: `求极限：$$${stemExpr}$$`,
      ansTexWrap: `$${ansTex}$`,
      accepts,
      distractors,
      steps: [
        { title: "判定为 $1^\\infty$ 型未定式", content: `当 $x\\to\\infty$ 时底数 $\\to 1$，指数 $\\to\\infty$，可用公式 $\\lim(1+u)^v=e^{\\lim uv}$。`, points: 3 },
        { title: "计算指数乘积极限", content: `$\\lim_{x\\to\\infty}\\left(${fracTex(a, b)}\\cdot\\frac{1}{x}\\right)(${c === 1 ? "" : c}x${dStr})=\\lim_{x\\to\\infty}\\left(${fracTex(expN, expD)}${remStr}\\right)=${fracTex(f.n, f.d)}$。`, points: 3 },
        { title: "还原为以 $e$ 为底的幂", content: `故原极限等于 $${ansTex}$。`, points: 2 },
      ],
      analysis: `对 $1^\\infty$ 型，直接计算 $\\lim u(x)v(x)=${fracTex(f.n, f.d)}$，最终结果为 $${ansTex}$。`,
    }, type);
  }

  // 3. 因式分解 0/0 极限
  function genCh1FactorLimit(type) {
    const r = randNonZero(-4, 4);
    let q = randNonZero(-4, 4);
    while (q === r) q = randNonZero(-4, 4);
    const numB = -(r + q);
    const numC = r * q;
    const numPoly = polyTex([{ c: 1, v: "x^2" }, { c: numB, v: "x" }, { c: numC, v: "" }]);
    const denPoly = r > 0 ? `x - ${r}` : `x + ${-r}`;
    const stemExpr = `\\lim_{x\\to ${r}}\\frac{${numPoly}}{${denPoly}}`;
    const ansVal = r - q;
    return wrapQuestion({
      genId: "ch1_factor",
      chapter: "ch1",
      topic: "因式分解求极限",
      difficulty: 1,
      bookTag: "消零因子",
      stem: `极限 $${stemExpr}$ 等于`,
      mcqStem: `极限 $${stemExpr}$ 等于（　　）。`,
      blankStem: `计算极限：$${stemExpr} =$ ________。`,
      calcStem: `求极限：$$${stemExpr}$$`,
      ansTexWrap: `$${ansVal}$`,
      accepts: [String(ansVal)],
      distractors: fracDistractors(ansVal, 1, [String(r + q), String(q - r), String(r * q)]).map((t) => `$${t}$`),
      steps: [
        { title: "验证为 $\\frac{0}{0}$ 型", content: `将 $x=${r}$ 代入分子分母均为 $0$，说明有公因式 $(${denPoly})$。`, points: 2 },
        { title: "分子因式分解并约分", content: `$${numPoly}=(${denPoly})(${q > 0 ? `x-${q}` : `x+${-q}`})$，约去零因子得 $${q > 0 ? `x-${q}` : `x+${-q}`}$。`, points: 4 },
        { title: `代入 $x=${r}$ 求值`, content: `$${r}${q > 0 ? `-${q}` : `+${-q}`}=${ansVal}$。`, points: 2 },
      ],
      analysis: `分解分子消去 $(${denPoly})$ 后直接代入 $x=${r}$，得 $${ansVal}$。`,
    }, type);
  }

  // 4. 含参分段函数连续求 k
  function genCh1Continuity(type) {
    const a = randInt(2, 7);
    const b = randInt(1, 5);
    const c = randNonZero(-4, 5);
    const x0 = randInt(1, 3);
    const kVal = b * x0 + c;
    const rhsPoly = polyTex([{ c: b, v: "x" }, { c, v: "" }]);
    const mode = pick(["trig", "poly"]);
    let stemTex, leftExpr, ansTex, accepts, num, den, steps;
    if (mode === "trig") {
      num = a;
      den = b;
      stemTex = `f(x)=\\begin{cases} \\frac{\\sin ${a}x}{${b === 1 ? "" : b}x}, & x\\neq 0 \\\\ k, & x=0 \\end{cases}`;
      ansTex = fracTex(num, den);
      accepts = [fracPlain(num, den)];
      steps = [
        { title: "求 $x\\to 0$ 时的极限", content: `$\\lim_{x\\to 0}\\frac{\\sin ${a}x}{${b === 1 ? "" : b}x}=\\lim_{x\\to 0}\\frac{${a}x}{${b}x}=${ansTex}$。`, points: 4 },
        { title: "写出连续充要条件", content: `函数在 $x=0$ 处连续 $\\iff \\lim_{x\\to 0}f(x)=f(0)=k$。`, points: 2 },
        { title: "得出 $k$ 值", content: `故 $k=${ansTex}$。`, points: 2 },
      ];
      return wrapQuestion({
        genId: "ch1_cont",
        chapter: "ch1",
        topic: "分段函数连续性",
        difficulty: 2,
        bookTag: "连续求参",
        stem: `若函数 $${stemTex}$ 在 $x=0$ 处连续，则常数 $k =$`,
        mcqStem: `若函数 $${stemTex}$ 在 $x=0$ 处连续，则常数 $k=$（　　）。`,
        blankStem: `若函数 $${stemTex}$ 在 $x=0$ 处连续，则 $k =$ ________。`,
        calcStem: `已知函数 $$${stemTex}$$ 在 $x=0$ 处连续，求常数 $k$ 的值。`,
        ansTexWrap: `$${ansTex}$`,
        accepts,
        distractors: fracDistractors(num, den).map((t) => `$${t}$`),
        steps,
        analysis: `利用第一重要极限与连续定义，得 $k=\\lim_{x\\to 0}f(x)=${ansTex}$。`,
      }, type);
    } else {
      leftExpr = `x+${kVal - x0}`;
      const p1 = polyTex([{ c: 1, v: "x" }, { c: kVal - x0, v: "" }]);
      stemTex = `f(x)=\\begin{cases} ${p1}, & x<${x0} \\\\ k, & x=${x0} \\\\ ${rhsPoly}, & x>${x0} \\end{cases}`;
      ansTex = String(kVal);
      accepts = [String(kVal)];
      steps = [
        { title: "求左、右极限", content: `$\\lim_{x\\to ${x0}^-}f(x)=${kVal}$，$\\lim_{x\\to ${x0}^+}f(x)=${kVal}$。`, points: 4 },
        { title: "写出连续条件", content: `由左极限 $=$ 右极限 $=f(${x0})=k$。`, points: 2 },
        { title: "得出答案", content: `故 $k=${kVal}$。`, points: 2 },
      ];
      return wrapQuestion({
        genId: "ch1_cont",
        chapter: "ch1",
        topic: "分段函数连续性",
        difficulty: 1,
        bookTag: "连续求参",
        stem: `若函数 $${stemTex}$ 在 $x=${x0}$ 处连续，则常数 $k =$`,
        mcqStem: `若函数 $${stemTex}$ 在 $x=${x0}$ 处连续，则 $k=$（　　）。`,
        blankStem: `若函数 $${stemTex}$ 在 $x=${x0}$ 处连续，则 $k =$ ________。`,
        calcStem: `已知函数 $$${stemTex}$$ 在 $x=${x0}$ 处连续，求常数 $k$ 的值。`,
        ansTexWrap: `$${ansTex}$`,
        accepts,
        distractors: fracDistractors(kVal, 1).map((t) => `$${t}$`),
        steps,
        analysis: `左右极限在 $x=${x0}$ 处均等于 $${kVal}$，故连续时 $k=${kVal}$。`,
      }, type);
    }
  }

  // ---------- 第 2 章：导数与微分（4 类） ----------

  // 5. 导数定义凑极限
  function genCh2DerivDef(type) {
    const a = randInt(1, 4);
    const b = randInt(1, 4);
    const c = randInt(1, 3);
    const fp = randNonZero(-3, 4);
    const num = (a + b) * fp;
    const den = c;
    const ans = fracTex(num, den);
    const stemExpr = `\\lim_{h\\to 0}\\frac{f(x_0+${a === 1 ? "" : a}h)-f(x_0-${b === 1 ? "" : b}h)}{${c === 1 ? "" : c}h}`;
    return wrapQuestion({
      genId: "ch2_def",
      chapter: "ch2",
      topic: "导数定义凑极限",
      difficulty: 2,
      bookTag: "导数定义",
      stem: `设 $f(x)$ 在 $x_0$ 处可导且 $f'(x_0)=${fp}$，则 $${stemExpr}$ 等于`,
      mcqStem: `设 $f(x)$ 在 $x_0$ 处可导且 $f'(x_0)=${fp}$，则 $${stemExpr}=$（　　）。`,
      blankStem: `设 $f'(x_0)=${fp}$，则 $${stemExpr} =$ ________。`,
      calcStem: `已知 $f(x)$ 在 $x_0$ 处可导，且 $f'(x_0)=${fp}$，求极限：$$${stemExpr}$$`,
      ansTexWrap: `$${ans}$`,
      accepts: [fracPlain(num, den)],
      distractors: fracDistractors(num, den, [fracTex((a - b) * fp, c), fracTex(a + b, c)]).map((t) => `$${t}$`),
      steps: [
        { title: "分子加减 $f(x_0)$ 拆项", content: `原式 $=\\frac{1}{${c}}\\lim_{h\\to 0}\\left[\\frac{f(x_0+${a === 1 ? "" : a}h)-f(x_0)}{h}-\\frac{f(x_0-${b === 1 ? "" : b}h)-f(x_0)}{h}\\right]$。`, points: 3 },
        { title: "凑成导数定义形式", content: `第一项 $= ${a}f'(x_0)$，第二项 $= -(-${b})f'(x_0)=+${b}f'(x_0)$，合计 $\\frac{${a}+${b}}{${c}}f'(x_0)$。`, points: 3 },
        { title: `代入 $f'(x_0)=${fp}$`, content: `原式 $=\\frac{${a + b}}{${c}}\\times(${fp})=${ans}$。`, points: 2 },
      ],
      analysis: `增量系数差为 $${a}-(-${b})=${a + b}$，再除以分母 $${c}$ 乘以 $f'(x_0)=${fp}$ 得 $${ans}$。`,
    }, type);
  }

  // 6. 复合函数在 x=0 处的导数求值
  function genCh2Composite(type) {
    const a = randNonZero(-3, 5);
    const b = randInt(1, 4);
    const c = randNonZero(-4, 4);
    // f(x) = e^{a x} + b sin(c x) -> f'(x) = a e^{a x} + b c cos(c x) -> f'(0) = a + b c
    const ansVal = a + b * c;
    const bc = b * c;
    const aExp = a === 1 ? "" : (a === -1 ? "-" : a);
    const cArg = c === 1 ? "" : (c === -1 ? "-" : c);
    const expr = `e^{${aExp}x} ${b === 1 ? "+ \\sin" : `+ ${b}\\sin`}(${cArg}x)`;
    // 消除 "+-" 符号并清理切线方程中 0x / 1x / -1x 的冗杂写法
    const bcTerm = bc > 0 ? `+ ${bc}\\cos(${cArg}x)` : `- ${-bc}\\cos(${cArg}x)`;
    const bcValTerm = bc > 0 ? `+ ${bc}\\cdot 1` : `- ${-bc}\\cdot 1`;
    const tanTex = ansVal === 0 ? "y = 1" : `y = ${ansVal === 1 ? "" : (ansVal === -1 ? "-" : ansVal)}x + 1`;
    return wrapQuestion({
      genId: "ch2_comp",
      chapter: "ch2",
      topic: "复合函数求导",
      difficulty: 1,
      bookTag: "复合求导",
      stem: `已知 $f(x)=${expr}$，则 $f'(0) =$`,
      mcqStem: `已知 $f(x)=${expr}$，则 $f'(0)=$（　　）。`,
      blankStem: `已知 $f(x)=${expr}$，则 $f'(0) =$ ________。`,
      calcStem: `已知函数 $f(x)=${expr}$，求 $f'(0)$ 及曲线在 $x=0$ 处的切线方程。`,
      ansTexWrap: type === "calc" ? `$f'(0) = ${ansVal}$，切线：$${tanTex}$` : `$${ansVal}$`,
      accepts: [String(ansVal)],
      distractors: fracDistractors(ansVal, 1, [String(a + b), String(a - b * c), String(a + c)]).map((t) => `$${t}$`),
      steps: [
        { title: "求一阶导数 $f'(x)$", content: `$f'(x)=${aExp}e^{${aExp}x} ${bcTerm}$。`, points: 4 },
        { title: "代入 $x=0$ 得斜率", content: `$f'(0)=${a}\\cdot 1 ${bcValTerm}=${ansVal}$。`, points: 2 },
        { title: "写出切线方程", content: `又 $f(0)=1$，切线方程为 $${tanTex}$。`, points: 2 },
      ],
      analysis: `注意内层导数系数：$(\\sin(${cArg}x))'=${cArg}\\cos(${cArg}x)$，代入 $x=0$ 得 $f'(0)=${ansVal}$。`,
    }, type);
  }

  // 7. 隐函数求导（ax^2 + bxy + y^2 = C）在指定点 (x0, y0)
  function genCh2Implicit(type) {
    const a = randInt(1, 3);
    const b = randInt(1, 2);
    const x0 = randInt(1, 2);
    const y0 = randInt(1, 3);
    const rhs = a * x0 * x0 + b * x0 * y0 + y0 * y0;
    // 2ax + by + bxy' + 2yy' = 0 => y' = -(2ax + by) / (bx + 2y)
    const num = -(2 * a * x0 + b * y0);
    const den = b * x0 + 2 * y0;
    const ans = fracTex(num, den);
    const eq = `${a === 1 ? "" : a}x^2 + ${b === 1 ? "" : b}xy + y^2 = ${rhs}`;
    return wrapQuestion({
      genId: "ch2_imp",
      chapter: "ch2",
      topic: "隐函数求导",
      difficulty: 2,
      bookTag: "隐函数求导",
      stem: `由方程 $${eq}$ 确定的隐函数在点 $(${x0},${y0})$ 处的导数 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$ 为`,
      mcqStem: `由方程 $${eq}$ 确定的隐函数在点 $(${x0},${y0})$ 处的导数 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}=$（　　）。`,
      blankStem: `由方程 $${eq}$ 确定的隐函数在 $(${x0},${y0})$ 处 $y' =$ ________。`,
      calcStem: `求由方程 $${eq}$ 确定的隐函数 $y=y(x)$ 在点 $(${x0},${y0})$ 处的导数 $\\left.\\frac{\\mathrm{d}y}{\\mathrm{d}x}\\right|_{(${x0},${y0})}$。`,
      ansTexWrap: `$${ans}$`,
      accepts: [fracPlain(num, den)],
      distractors: fracDistractors(num, den).map((t) => `$${t}$`),
      steps: [
        { title: "方程两边同时对 $x$ 求导", content: `$${2 * a}x+${b}(y+xy')+2yy'=0$。`, points: 3 },
        { title: "整理并解出 $y'$", content: `$(${b}x+2y)y'=-(${2 * a}x+${b}y) \\Rightarrow y'=-\\frac{${2 * a}x+${b}y}{${b}x+2y}$。`, points: 3 },
        { title: `代入点 $(${x0},${y0})$`, content: `$y'=-\\frac{${2 * a * x0 + b * y0}}{${b * x0 + 2 * y0}}=${ans}$。`, points: 2 },
      ],
      analysis: `对 $xy$ 求导时务必应用乘积法则得 $y+xy'$，代入点坐标得 $${ans}$。`,
    }, type);
  }

  // 8. 参数方程求一阶导数
  function genCh2Parametric(type) {
    const a = randInt(1, 3);
    const b = randInt(1, 3);
    const c = randNonZero(-3, 3);
    const t0 = randInt(1, 2);
    // x = a t^2 + 1, y = b t^3 + c t
    const dx = 2 * a * t0;
    const dy = 3 * b * t0 * t0 + c;
    const ans = fracTex(dy, dx);
    const eqTex = `\\begin{cases} x = ${a === 1 ? "" : a}t^2 + 1 \\\\ y = ${polyTex([{ c: b, v: "t^3" }, { c, v: "t" }])} \\end{cases}`;
    return wrapQuestion({
      genId: "ch2_param",
      chapter: "ch2",
      topic: "参数方程求导",
      difficulty: 2,
      bookTag: "参数求导",
      stem: `设参数方程 $${eqTex}$，则当 $t=${t0}$ 时，$\\frac{\\mathrm{d}y}{\\mathrm{d}x}$ 为`,
      mcqStem: `设 $${eqTex}$，当 $t=${t0}$ 时，$\\frac{\\mathrm{d}y}{\\mathrm{d}x}=$（　　）。`,
      blankStem: `设 $${eqTex}$，当 $t=${t0}$ 时，$\\frac{\\mathrm{d}y}{\\mathrm{d}x} =$ ________。`,
      calcStem: `已知参数方程 $$${eqTex}$$ 求 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$ 及其在 $t=${t0}$ 处的导数值。`,
      ansTexWrap: `$${ans}$`,
      accepts: [fracPlain(dy, dx)],
      distractors: fracDistractors(dy, dx).map((t) => `$${t}$`),
      steps: [
        { title: "分别计算 $x'(t)$ 与 $y'(t)$", content: `$x'(t)=${2 * a}t$，$y'(t)=${polyTex([{ c: 3 * b, v: "t^2" }, { c, v: "" }])}$。`, points: 3 },
        { title: "套用参数方程导数公式", content: `$\\frac{\\mathrm{d}y}{\\mathrm{d}x}=\\frac{y'(t)}{x'(t)}=\\frac{${polyTex([{ c: 3 * b, v: "t^2" }, { c, v: "" }])}}{${2 * a}t}$。`, points: 3 },
        { title: `代入 $t=${t0}$`, content: `$\\left.\\frac{\\mathrm{d}y}{\\mathrm{d}x}\\right|_{t=${t0}}=\\frac{${dy}}{${dx}}=${ans}$。`, points: 2 },
      ],
      analysis: `注意是 $y'(t)$ 在分子、$x'(t)$ 在分母，切勿颠倒！结果为 $${ans}$。`,
    }, type);
  }

  // ---------- 第 3 章：微分中值定理与导数应用（3 类） ----------

  // 9. 洛必达法则二阶未定式
  function genCh3Lhopital(type) {
    const a = randInt(1, 5);
    const b = randInt(1, 4);
    const num = a * a;
    const den = 2 * b;
    const ans = fracTex(num, den);
    const stemExpr = `\\lim_{x\\to 0}\\frac{e^{${a === 1 ? "" : a}x}-1-${a === 1 ? "" : a}x}{${b === 1 ? "" : b}x^2}`;
    return wrapQuestion({
      genId: "ch3_lhop",
      chapter: "ch3",
      topic: "洛必达法则",
      difficulty: 2,
      bookTag: "洛必达",
      stem: `用洛必达法则计算极限 $${stemExpr}$`,
      mcqStem: `极限 $${stemExpr}$ 等于（　　）。`,
      blankStem: `计算极限：$${stemExpr} =$ ________。`,
      calcStem: `求极限：$$${stemExpr}$$`,
      ansTexWrap: `$${ans}$`,
      accepts: [fracPlain(num, den)],
      distractors: fracDistractors(num, den, [fracTex(a, b), fracTex(a * a, b)]).map((t) => `$${t}$`),
      steps: [
        { title: "第一次应用洛必达法则（$\\frac{0}{0}$ 型）", content: `原式 $=\\lim_{x\\to 0}\\frac{${a}e^{${a === 1 ? "" : a}x}-${a}}{${2 * b}x}$。`, points: 3 },
        { title: "第二次应用洛必达法则", content: `仍为 $\\frac{0}{0}$ 型，再求导得 $\\lim_{x\\to 0}\\frac{${a * a}e^{${a === 1 ? "" : a}x}}{${2 * b}}$。`, points: 3 },
        { title: "代入 $x=0$ 得结果", content: `原式 $=\\frac{${a * a}}{${2 * b}}=${ans}$。`, points: 2 },
      ],
      analysis: `也可用泰勒展开校验：$e^{${a}x}=1+${a}x+\\frac{${a * a}}{2}x^2+o(x^2)$，比值为 $${ans}$。`,
    }, type);
  }

  // 10. 三次函数单调性、极值与拐点（预设整驻点反推整系数多项式）
  function genCh3CubicExtremum(type) {
    const r1 = randInt(-2, 0);
    const r2 = r1 + pick([2, 4]); // 保证拐点 (r1+r2)/2 也为整数！
    // f'(x) = 3(x - r1)(x - r2) = 3x^2 - 3(r1+r2)x + 3 r1 r2
    // f(x) = x^3 - (3/2)(r1+r2) x^2 + 3 r1 r2 x + d0  (r1+r2 必为偶数，保证全整数系数！)
    const sumR = r1 + r2;
    const prodR = r1 * r2;
    const c2 = -(3 * sumR) / 2;
    const c1 = 3 * prodR;
    const d0 = randInt(-4, 5);
    const fVal = (x) => x * x * x + c2 * x * x + c1 * x + d0;
    const fMax = fVal(r1);
    const fMin = fVal(r2);
    const inflX = sumR / 2;
    const fTex = polyTex([{ c: 1, v: "x^3" }, { c: c2, v: "x^2" }, { c: c1, v: "x" }, { c: d0, v: "" }]);
    const fpTex = polyTex([{ c: 3, v: "x^2" }, { c: -3 * sumR, v: "x" }, { c: 3 * prodR, v: "" }]);

    return wrapQuestion({
      genId: "ch3_cubic",
      chapter: "ch3",
      topic: "单调区间与极值",
      difficulty: 2,
      bookTag: "极值拐点",
      stem: `函数 $f(x)=${fTex}$ 的极小值点是`,
      mcqStem: `函数 $f(x)=${fTex}$ 的极小值点是（　　）。`,
      blankStem: `函数 $f(x)=${fTex}$ 的极小值 $f_{\\text{min}} =$ ________。`,
      calcStem: `求函数 $f(x)=${fTex}$ 的单调区间、极值与曲线拐点横坐标。`,
      ansTexWrap: type === "single" ? `$x=${r2}$` : (type === "blank" ? `$${fMin}$` : `极大值 $f(${r1})=${fMax}$，极小值 $f(${r2})=${fMin}$，拐点 $x=${inflX}$`),
      accepts: [String(fMin)],
      distractors: [`$x=${r1}$`, `$x=${inflX}$`, `$x=${r2 + 1}$`, `$x=${r1 - 1}$`],
      steps: [
        { title: "求一阶导数并解出驻点", content: `$f'(x)=${fpTex}=3(x${r1 < 0 ? `+${-r1}` : (r1 > 0 ? `-${r1}` : "")})(x${r2 < 0 ? `+${-r2}` : (r2 > 0 ? `-${r2}` : "")})=0$，得驻点 $x_1=${r1},\\ x_2=${r2}$。`, points: 3 },
        { title: "判定单调性与极值", content: `$(-\\infty,${r1})$ 与 $(${r2},+\\infty)$ 单增；$(${r1},${r2})$ 单减。极大值 $f(${r1})=${fMax}$，极小值 $f(${r2})=${fMin}$。`, points: 3 },
        { title: "求二阶导找拐点横坐标", content: `$f''(x)=6x${-3 * sumR === 0 ? "" : (-3 * sumR > 0 ? `+${-3 * sumR}` : `${-3 * sumR}`)}=0$，得拐点横坐标 $x=${inflX}$。`, points: 2 },
      ],
      analysis: `驻点为 $x=${r1}$（极大值点，$f=${fMax}$）与 $x=${r2}$（极小值点，$f=${fMin}$），拐点在 $x=${inflX}$。`,
    }, type);
  }

  // 11. 拉格朗日中值定理求 ξ
  function genCh3Lagrange(type) {
    const a = randInt(1, 3);
    const b = randNonZero(-4, 4);
    const p = randInt(-2, 1);
    const q = p + randInt(2, 4);
    // 二次函数满足 f'(ξ) = (f(q)-f(p))/(q-p) <=> ξ = (p+q)/2
    const xiTex = fracTex(p + q, 2);
    const xiPlain = fracPlain(p + q, 2);
    const fTex = polyTex([{ c: a, v: "x^2" }, { c: b, v: "x" }]);
    return wrapQuestion({
      genId: "ch3_lagrange",
      chapter: "ch3",
      topic: "拉格朗日中值定理",
      difficulty: 1,
      bookTag: "中值定理",
      stem: `函数 $f(x)=${fTex}$ 在区间 $[${p},${q}]$ 上满足拉格朗日中值定理的点 $\\xi =$`,
      mcqStem: `函数 $f(x)=${fTex}$ 在 $[${p},${q}]$ 上满足拉格朗日中值定理的点 $\\xi=$（　　）。`,
      blankStem: `函数 $f(x)=${fTex}$ 在 $[${p},${q}]$ 上满足拉格朗日中值定理的 $\\xi =$ ________。`,
      calcStem: `验证函数 $f(x)=${fTex}$ 在区间 $[${p},${q}]$ 上满足拉格朗日中值定理，并求出定理中的 $\\xi$。`,
      ansTexWrap: `$${xiTex}$`,
      accepts: [xiPlain],
      distractors: fracDistractors(p + q, 2, [String(p), String(q), String(p + q)]).map((t) => `$${t}$`),
      steps: [
        { title: "验证定理条件", content: `$f(x)$ 为多项式函数，在 $[${p},${q}]$ 连续、$(${p},${q})$ 可导，满足定理条件。`, points: 2 },
        { title: "写出中值等式", content: `$f'(\\xi)=2\\cdot ${a}\\xi${b > 0 ? `+${b}` : b}=\\frac{f(${q})-f(${p})}{${q}-${p < 0 ? `(${p})` : p}}$。`, points: 3 },
        { title: "化简求解 $\\xi$", content: `对任意二次函数，解得 $\\xi=\\frac{${p}+${q}}{2}=${xiTex}\\in(${p},${q})$。`, points: 3 },
      ],
      analysis: `二次函数在 $[p,q]$ 上的拉格朗日中值点永远恰好是区间中点 $\\xi=\\frac{p+q}{2}=${xiTex}$。`,
    }, type);
  }

  // ---------- 第 4 章：不定积分（2 类） ----------

  // 12. 凑微分不定积分
  function genCh4Subst(type) {
    const a = randInt(1, 5);
    const b = randInt(2, 5);
    const mode = pick(["exp", "linearLog"]);
    if (mode === "exp") {
      const coeffTex = fracTex(a, b);
      const coeffPlain = fracPlain(a, b);
      const rf = normFrac(a, b); // 约分后的分子/分母，用于接受约分形式如 e^(4x)/2+c
      const ansTex = `${coeffTex === "1" ? "" : coeffTex}e^{${b}x} + C`;
      const dispBase = coeffPlain === "1" ? `e^(${b}x)` : `${coeffPlain}*e^(${b}x)`;
      const decCoeff = rf.d === 1 ? "" : (rf.n / rf.d).toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
      const redFracForm = rf.d === 1 ? `${rf.n === 1 ? "" : rf.n}e^(${b}x)+c` : `${rf.n === 1 ? "" : rf.n}e^(${b}x)/${rf.d}+c`;
      return wrapQuestion({
        genId: "ch4_subst",
        chapter: "ch4",
        topic: "第一类换元积分",
        difficulty: 1,
        bookTag: "凑微分",
        stem: `不定积分 $\\int ${a === 1 ? "" : a}e^{${b}x}\\,\\mathrm{d}x =$`,
        mcqStem: `不定积分 $\\int ${a === 1 ? "" : a}e^{${b}x}\\,\\mathrm{d}x=$（　　）。`,
        blankStem: `计算：$\\int ${a === 1 ? "" : a}e^{${b}x}\\,\\mathrm{d}x =$ ________（别忘 $+C$）。`,
        calcStem: `计算不定积分：$$\\int ${a === 1 ? "" : a}e^{${b}x}\\,\\mathrm{d}x$$`,
        ansTexWrap: `$${ansTex}$`,
        requireC: true,
        accepts: [
          `${dispBase}+c`,
          `${coeffPlain}e^(${b}x)+c`,
          `(${coeffPlain})e^(${b}x)+c`,
          `${coeffPlain}*e^${b}x+c`,
          redFracForm,
          `${a === 1 ? "" : a}e^(${b}x)/${b}+c`,
          `${a === 1 ? "" : a}e^${b}x/${b}+c`,
          ...(decCoeff ? [`${decCoeff}*e^(${b}x)+c`, `${decCoeff}e^(${b}x)+c`, `${decCoeff}*e^${b}x+c`] : []),
        ],
        distractors: [
          `$${fracTex(a * b, 1)}e^{${b}x} + C$`,
          `$${fracTex(a, b)}e^{${b}x}$`,
          `$${fracTex(-a, b)}e^{${b}x} + C$`,
          `$${fracTex(a, b + 1)}e^{${b + 1}x} + C$`,
        ],
        steps: [
          { title: `凑出 $\\mathrm{d}(${b}x)$`, content: `原式 $=\\frac{${a}}{${b}}\\int e^{${b}x}\\,\\mathrm{d}(${b}x)$。`, points: 3 },
          { title: "套用指数基本积分公式", content: `$=${coeffTex === "1" ? "" : coeffTex}e^{${b}x} + C$。`, points: 3 },
          { title: "求导反向验证", content: `对结果求导得 $${a === 1 ? "" : a}e^{${b}x}$，与被积函数一致。`, points: 2 },
        ],
        analysis: `凑微分时记得除以系数 $${b}$，且不定积分千万不能漏写 $+C$。`,
      }, type);
    } else {
      const c = randInt(1, 5);
      const coeffTex = fracTex(a, b);
      const coeffPlain = fracPlain(a, b);
      const ansTex = `${coeffTex === "1" ? "" : coeffTex}\\ln|${b}x+${c}| + C`;
      const logAccepts = coeffPlain === "1"
        ? [
            // 当 a === b 时标准答案为 ln|bx+c|+C，必须直接收入无系数写法
            `ln|${b}x+${c}|+c`,
            `ln(${b}x+${c})+c`,
            `1*ln|${b}x+${c}|+c`,
            `1ln|${b}x+${c}|+c`,
            `(1)ln|${b}x+${c}|+c`,
          ]
        : [
            `${coeffPlain}*ln|${b}x+${c}|+c`,
            `${coeffPlain}ln|${b}x+${c}|+c`,
            `(${coeffPlain})ln|${b}x+${c}|+c`,
            `${coeffPlain}*ln(${b}x+${c})+c`,
            `${coeffPlain}ln(${b}x+${c})+c`,
          ];
      return wrapQuestion({
        genId: "ch4_subst",
        chapter: "ch4",
        topic: "第一类换元积分",
        difficulty: 1,
        bookTag: "凑微分",
        stem: `不定积分 $\\int \\frac{${a}}{${b}x+${c}}\\,\\mathrm{d}x =$`,
        mcqStem: `不定积分 $\\int \\frac{${a}}{${b}x+${c}}\\,\\mathrm{d}x=$（　　）。`,
        blankStem: `计算：$\\int \\frac{${a}}{${b}x+${c}}\\,\\mathrm{d}x =$ ________（可用 \`ln|${b}x+${c}|\`）。`,
        calcStem: `计算不定积分：$$\\int \\frac{${a}}{${b}x+${c}}\\,\\mathrm{d}x$$`,
        ansTexWrap: `$${ansTex}$`,
        requireC: true,
        accepts: logAccepts,
        distractors: [
          `$${fracTex(a * b, 1)}\\ln|${b}x+${c}| + C$`,
          `$${coeffTex === "1" ? "" : coeffTex}\\ln|${b}x+${c}|$`,
          `$${fracTex(-a, b)}\\frac{1}{(${b}x+${c})^2} + C$`,
          `$${fracTex(a, b + 1)}\\ln|${b}x+${c}| + C$`,
        ],
        steps: [
          { title: "凑出分母微分", content: `$\\mathrm{d}(${b}x+${c})=${b}\\mathrm{d}x$，故原式 $=\\frac{${a}}{${b}}\\int\\frac{\\mathrm{d}(${b}x+${c})}{${b}x+${c}}$。`, points: 4 },
          { title: "套用对数积分公式", content: `$=${ansTex}$。`, points: 4 },
        ],
        analysis: `原函数为 $${ansTex}$，注意保留绝对值与 $+C$。`,
      }, type);
    }
  }

  // 13. 分部积分法 ∫ x e^{kx} dx 或 ∫ x cos(kx) dx
  function genCh4ByParts(type) {
    const k = randInt(1, 3);
    const mode = pick(["xe", "xcos"]);
    if (mode === "xe") {
      const c1 = fracTex(1, k);
      const c2 = fracTex(1, k * k);
      const ansTex = `${c1 === "1" ? "" : c1}x e^{${k === 1 ? "" : k}x} - ${c2 === "1" ? "" : c2}e^{${k === 1 ? "" : k}x} + C`;
      const kx = k === 1 ? "x" : `${k}x`;
      return wrapQuestion({
        genId: "ch4_parts",
        chapter: "ch4",
        topic: "分部积分法",
        difficulty: 2,
        bookTag: "分部积分",
        stem: `不定积分 $\\int x e^{${kx}}\\,\\mathrm{d}x =$`,
        mcqStem: `不定积分 $\\int x e^{${kx}}\\,\\mathrm{d}x=$（　　）。`,
        blankStem: `计算：$\\int x e^{${kx}}\\,\\mathrm{d}x =$ ________（别忘 $+C$）。`,
        calcStem: `用分部积分法计算不定积分：$$\\int x e^{${kx}}\\,\\mathrm{d}x$$`,
        ansTexWrap: `$${ansTex}$`,
        requireC: true,
        accepts: k === 1
          ? [
              "x*e^(x)-e^(x)+c",
              "xe^(x)-e^(x)+c",
              "xe^x-e^x+c",
              "x*e^x-e^x+c",
              "(x-1)e^x+c",
              "(x-1)*e^x+c",
              "(x-1)e^(x)+c",
            ]
          : [
              `1/${k}*x*e^(${kx})-1/${k * k}*e^(${kx})+c`,
              `1/${k}xe^(${kx})-1/${k * k}e^(${kx})+c`,
              `(1/${k})xe^(${kx})-(1/${k * k})e^(${kx})+c`,
              `xe^(${kx})/${k}-e^(${kx})/${k * k}+c`,
              `x*e^(${kx})/${k}-e^(${kx})/${k * k}+c`,
            ],
        // 当 k=1 时绝不能生成 "$1x e^{x} - e^{x} + C$" 这种与标答数学等价的干扰项
        distractors: [
          `$${c1 === "1" ? "" : c1}x e^{${kx}} + ${c2 === "1" ? "" : c2}e^{${kx}} + C$`,
          k === 1 ? `$-x e^{x} - e^{x} + C$` : `$x e^{${kx}} - e^{${kx}} + C$`,
          k === 1 ? `$x e^{x} - 2e^{x} + C$` : `$${fracTex(1, k * k)}x e^{${kx}} - ${c1 === "1" ? "" : c1}e^{${kx}} + C$`,
          `$${c1 === "1" ? "" : c1}x e^{${kx}} - ${c2 === "1" ? "" : c2}e^{${kx}}$`,
        ],
        steps: [
          { title: "凑微分并选 $u,\\ \\mathrm{d}v$", content: `取 $u=x,\\ \\mathrm{d}v=e^{${kx}}\\mathrm{d}x$，即原式 $=${c1 === "1" ? "" : c1}\\int x\\,\\mathrm{d}(e^{${kx}})$。`, points: 3 },
          { title: "展开分部积分公式", content: `$=${c1 === "1" ? "" : c1}xe^{${kx}}-${c1 === "1" ? "" : c1}\\int e^{${kx}}\\mathrm{d}x$。`, points: 3 },
          { title: "算出剩余积分并加 $+C$", content: `$=${ansTex}$。`, points: 2 },
        ],
        analysis: `按照“反对幂指三”，幂函数 $x$ 设为 $u$，指数 $e^{${kx}}$ 凑进 $\\mathrm{d}v$。`,
      }, type);
    } else {
      const c1 = fracTex(1, k);
      const c2 = fracTex(1, k * k);
      const kx = k === 1 ? "x" : `${k}x`;
      const ansTex = `${c1 === "1" ? "" : c1}x\\sin(${kx}) + ${c2 === "1" ? "" : c2}\\cos(${kx}) + C`;
      return wrapQuestion({
        genId: "ch4_parts",
        chapter: "ch4",
        topic: "分部积分法",
        difficulty: 2,
        bookTag: "分部积分",
        stem: `不定积分 $\\int x\\cos(${kx})\\,\\mathrm{d}x =$`,
        mcqStem: `不定积分 $\\int x\\cos(${kx})\\,\\mathrm{d}x=$（　　）。`,
        blankStem: `计算：$\\int x\\cos(${kx})\\,\\mathrm{d}x =$ ________（别忘 $+C$）。`,
        calcStem: `用分部积分法计算不定积分：$$\\int x\\cos(${kx})\\,\\mathrm{d}x$$`,
        ansTexWrap: `$${ansTex}$`,
        requireC: true,
        accepts: k === 1
          ? [
              "x*sin(x)+cos(x)+c",
              "xsin(x)+cos(x)+c",
              "xsinx+cosx+c",
              "x*sinx+cosx+c",
            ]
          : [
              `1/${k}*x*sin(${kx})+1/${k * k}*cos(${kx})+c`,
              `1/${k}xsin(${kx})+1/${k * k}cos(${kx})+c`,
              `(1/${k})xsin(${kx})+(1/${k * k})cos(${kx})+c`,
              `xsin(${kx})/${k}+cos(${kx})/${k * k}+c`,
              `x*sin(${kx})/${k}+cos(${kx})/${k * k}+c`,
            ],
        distractors: [
          `$${c1 === "1" ? "" : c1}x\\sin(${kx}) - ${c2 === "1" ? "" : c2}\\cos(${kx}) + C$`,
          `$x\\sin(${kx}) + \\cos(${kx}) + C$`,
          `$${c1 === "1" ? "" : c1}x\\cos(${kx}) + ${c2 === "1" ? "" : c2}\\sin(${kx}) + C$`,
          `$${c1 === "1" ? "" : c1}x\\sin(${kx}) + ${c2 === "1" ? "" : c2}\\cos(${kx})$`,
        ],
        steps: [
          { title: "凑微分并分部", content: `原式 $=${c1 === "1" ? "" : c1}\\int x\\,\\mathrm{d}(\\sin ${kx})=${c1 === "1" ? "" : c1}x\\sin(${kx})-${c1 === "1" ? "" : c1}\\int\\sin(${kx})\\mathrm{d}x$。`, points: 4 },
          { title: "计算剩余三角积分", content: `因 $\\int\\sin(${kx})\\mathrm{d}x=-${c1 === "1" ? "" : c1}\\cos(${kx})+C$，负负得正。`, points: 2 },
          { title: "整理最终结果", content: `原式 $=${ansTex}$。`, points: 2 },
        ],
        analysis: `注意 $-\\int\\sin(${kx})\\mathrm{d}x=+${c1 === "1" ? "" : c1}\\cos(${kx})$ 的符号变化！`,
      }, type);
    }
  }

  // ---------- 第 5 章：定积分及其应用（3 类） ----------

  // 14. 变限积分 + 洛必达极限
  function genCh5VarLimit(type) {
    const a = randInt(1, 3);
    const b = randInt(1, 4);
    const c = randInt(1, 3);
    // lim_{x->0} (∫_0^{a x} sin(b t) dt) / (c x^2) = a^2 * b / (2 c)
    const num = a * a * b;
    const den = 2 * c;
    const ans = fracTex(num, den);
    const stemExpr = `\\lim_{x\\to 0}\\frac{\\int_0^{${a === 1 ? "" : a}x}\\sin(${b === 1 ? "" : b}t)\\,\\mathrm{d}t}{${c === 1 ? "" : c}x^2}`;
    return wrapQuestion({
      genId: "ch5_varlim",
      chapter: "ch5",
      topic: "变限积分求极限",
      difficulty: 2,
      bookTag: "变限积分",
      stem: `极限 $${stemExpr}$ 等于`,
      mcqStem: `极限 $${stemExpr}$ 等于（　　）。`,
      blankStem: `计算极限：$${stemExpr} =$ ________。`,
      calcStem: `利用洛必达法则与变限积分求导求极限：$$${stemExpr}$$`,
      ansTexWrap: `$${ans}$`,
      accepts: [fracPlain(num, den)],
      distractors: fracDistractors(num, den, [fracTex(a * b, 2 * c), fracTex(a * a * b, c)]).map((t) => `$${t}$`),
      steps: [
        { title: "判定 $\\frac{0}{0}$ 并对分子变限求导", content: `分子导数 $=\\sin(${a * b}x)\\cdot ${a}$；分母导数 $=${2 * c}x$。`, points: 4 },
        { title: "使用等价无穷小", content: `当 $x\\to 0$ 时 $\\sin(${a * b}x)\\sim ${a * b}x$。`, points: 2 },
        { title: "约分化简得答案", content: `原式 $=\\lim_{x\\to 0}\\frac{${a * a * b}x}{${2 * c}x}=${ans}$。`, points: 2 },
      ],
      analysis: `上限是 $${a}x$ 时，求导别漏乘内层导数 $${a}$，最终为 $${ans}$。`,
    }, type);
  }

  // 15. 对称区间奇偶性定积分
  function genCh5SymIntegral(type) {
    const a = randInt(1, 3);
    const p = randNonZero(-5, 5);
    const q = randInt(1, 4);
    const r = randInt(1, 3);
    const s = randNonZero(-3, 4);
    // ∫_{-a}^a (p x^3 + q sin x + r x^2 + s) dx = 2 ( r * a^3 / 3 + s * a )
    const num = 2 * (r * a * a * a + 3 * s * a);
    const den = 3;
    const ans = fracTex(num, den);
    const body = polyTex([
      { c: p, v: "x^3" },
      { c: q, v: "\\sin x" },
      { c: r, v: "x^2" },
      { c: s, v: "" },
    ]);
    return wrapQuestion({
      genId: "ch5_sym",
      chapter: "ch5",
      topic: "对称区间定积分",
      difficulty: 2,
      bookTag: "奇偶性积分",
      stem: `定积分 $\\int_{-${a}}^{${a}}\\left(${body}\\right)\\,\\mathrm{d}x =$`,
      mcqStem: `定积分 $\\int_{-${a}}^{${a}}\\left(${body}\\right)\\,\\mathrm{d}x=$（　　）。`,
      blankStem: `计算定积分：$\\int_{-${a}}^{${a}}\\left(${body}\\right)\\,\\mathrm{d}x =$ ________。`,
      calcStem: `利用对称区间奇偶性计算定积分：$$\\int_{-${a}}^{${a}}\\left(${body}\\right)\\,\\mathrm{d}x$$`,
      ansTexWrap: `$${ans}$`,
      accepts: [fracPlain(num, den)],
      distractors: fracDistractors(num, den, [fracTex(num, 6)]).map((t) => `$${t}$`),
      steps: [
        { title: "消去奇函数部分", content: `$${p}x^3$ 与 $${q}\\sin x$ 均为奇函数，在 $[-${a},${a}]$ 上积分为 $0$。`, points: 3 },
        { title: "偶函数折半倍增", content: `原式 $=2\\int_0^{${a}}(${polyTex([{ c: r, v: "x^2" }, { c: s, v: "" }])})\\,\\mathrm{d}x$。`, points: 2 },
        { title: "牛顿-莱布尼茨求值", content: `$=2\\left[${fracTex(r, 3)}x^3${coefTerm(s, "x", false)}\\right]_0^{${a}}=${ans}$。`, points: 3 },
      ],
      analysis: `奇函数项直接划掉为 $0$，偶函数项算 $2\\int_0^{${a}}$，得 $${ans}$。`,
    }, type);
  }

  // 16. 反常积分或抛物线与直线面积/体积（同时支持 proof 应用大题！）
  function genCh5ImproperOrGeo(type) {
    if (type === "proof" || Math.random() < 0.45) {
      // 抛物线 y = k x^2 与直线 y = k m x 所围面积与绕 x 轴旋转体体积
      const k = randInt(1, 2);
      const m = randInt(1, 3);
      // 交点 x=0 与 x=m；在 [0,m] 上 kmx >= kx^2
      // S = k * m^3 / 6 ; Vx = π * k^2 * 2 m^5 / 15
      const sNum = k * m * m * m;
      const sDen = 6;
      const vNum = 2 * k * k * Math.pow(m, 5);
      const vDen = 15;
      const sTex = fracTex(sNum, sDen);
      const vCoeff = fracTex(vNum, vDen);
      const vTex = `${vCoeff === "1" ? "" : vCoeff}\\pi`;
      const curve = k === 1 ? "x^2" : `${k}x^2`;
      const line = k * m === 1 ? "x" : `${k * m}x`;
      return wrapQuestion({
        genId: "ch5_geo",
        chapter: "ch5",
        topic: "平面面积与旋转体体积",
        difficulty: 2,
        bookTag: "定积分几何应用",
        stem: `抛物线 $y=${curve}$ 与直线 $y=${line}$ 所围成平面图形的面积 $S$ 等于`,
        mcqStem: `抛物线 $y=${curve}$ 与直线 $y=${line}$ 围成图形的面积 $S=$（　　）。`,
        blankStem: `抛物线 $y=${curve}$ 与直线 $y=${line}$ 围成图形的面积 $S =$ ________。`,
        calcStem: `求抛物线 $y=${curve}$ 与直线 $y=${line}$ 所围成的平面图形的面积 $S$ 及该图形绕 $x$ 轴旋转一周所得旋转体的体积 $V_x$。`,
        ansTexWrap: type === "single" || type === "blank" ? `$${sTex}$` : `$S=${sTex},\\quad V_x=${vTex}$`,
        accepts: [fracPlain(sNum, sDen)],
        distractors: fracDistractors(sNum, sDen, [fracTex(sNum, 3), fracTex(sNum, 2)]).map((t) => `$${t}$`),
        steps: [
          { title: "求交点确定积分区间", content: `联立 $${curve}=${line}$ 得交点 $x=0$ 与 $x=${m}$。`, points: 2 },
          { title: "计算面积 $S$", content: `$S=\\int_0^{${m}}(${line}-${curve})\\mathrm{d}x=${sTex}$。`, points: 3 },
          { title: "计算绕 $x$ 轴旋转体体积 $V_x$", content: `$V_x=\\pi\\int_0^{${m}}\\left[(${line})^2-(${curve})^2\\right]\\mathrm{d}x=${vTex}$。`, points: 3 },
        ],
        proofSteps: [
          { title: "联立方程求交点并判断上下曲线", content: `解 $${curve}=${line}$ 得 $x_1=0,\\ x_2=${m}$。在 $[0,${m}]$ 上有 $${line}\\ge ${curve}$。`, points: 3 },
          { title: "列式并计算平面图形面积 $S$", content: `$S=\\int_0^{${m}}(${line}-${curve})\\,\\mathrm{d}x=\\left[${fracTex(k * m, 2)}x^2-${fracTex(k, 3)}x^3\\right]_0^{${m}}=${sTex}$。`, points: 4 },
          { title: "列式并计算绕 $x$ 轴体积 $V_x$", content: `$V_x=\\pi\\int_0^{${m}}\\left(${k * k * m * m}x^2-${k * k}x^4\\right)\\mathrm{d}x=\\pi\\left[${fracTex(k * k * m * m, 3)}x^3-${fracTex(k * k, 5)}x^5\\right]_0^{${m}}=${vTex}$。`, points: 5 },
        ],
        analysis: `联立交点 $x=0$ 与 $x=${m}$，积分得面积 $S=${sTex}$，绕 $x$ 轴体积 $V_x=${vTex}$。`,
      }, type);
    } else {
      const a = randInt(1, 8);
      const b = randInt(1, 5);
      const ans = fracTex(a, b);
      const stemExpr = `\\int_0^{+\\infty} ${a === 1 ? "" : a}e^{-${b === 1 ? "" : b}x}\\,\\mathrm{d}x`;
      return wrapQuestion({
        genId: "ch5_improper",
        chapter: "ch5",
        topic: "无穷限反常积分",
        difficulty: 2,
        bookTag: "反常积分",
        stem: `反常积分 $${stemExpr}$ 的值等于`,
        mcqStem: `反常积分 $${stemExpr}$ 的值等于（　　）。`,
        blankStem: `计算反常积分：$${stemExpr} =$ ________。`,
        calcStem: `判定并计算无穷限反常积分：$$${stemExpr}$$`,
        ansTexWrap: `$${ans}$`,
        accepts: [fracPlain(a, b)],
        distractors: fracDistractors(a, b, ["\\text{发散}", String(a * b)]).map((t) => (t.startsWith("\\") ? `$${t}$` : `$${t}$`)),
        steps: [
          { title: "改写为有限区间积分极限", content: `原式 $=\\lim_{M\\to+\\infty}\\int_0^M ${a === 1 ? "" : a}e^{-${b === 1 ? "" : b}x}\\mathrm{d}x$。`, points: 3 },
          { title: "求原函数并代限", content: `$=\\lim_{M\\to+\\infty}\\left[-${ans}e^{-${b === 1 ? "" : b}x}\\right]_0^M=\\lim_{M\\to+\\infty}\\left(-${ans}e^{-${b === 1 ? "" : b}M}+${ans}\\right)$。`, points: 3 },
          { title: "得出收敛结论", content: `因 $e^{-${b === 1 ? "" : b}M}\\to 0$，故积分收敛且值为 $${ans}$。`, points: 2 },
        ],
        analysis: `原函数在 $+\\infty$ 处趋于 $0$，在 $0$ 处等于 $-${ans}$，相减得 $${ans}$。`,
      }, type);
    }
  }

  // ---------- 第 6 章：常微分方程（2 类） ----------

  // 17. 二阶常系数齐次线性微分方程（随机抽取 3 类特征根）
  function genCh6SecondOrderHom(type) {
    const kind = pick(["distinct", "double", "complex"]);
    if (kind === "distinct") {
      const r1 = randNonZero(-3, 3);
      let r2 = randNonZero(-3, 4);
      while (r2 === r1) r2 = randNonZero(-3, 4);
      const p = -(r1 + r2);
      const q = r1 * r2;
      const odeTex = polyTex([{ c: 1, v: "y''" }, { c: p, v: "y'" }, { c: q, v: "y" }]) + " = 0";
      const eTerm = (r) => r === 1 ? "e^x" : (r === -1 ? "e^{-x}" : `e^{${r}x}`);
      const sol = `y = C_1 ${eTerm(r1)} + C_2 ${eTerm(r2)}`;
      return wrapQuestion({
        genId: "ch6_ode2",
        chapter: "ch6",
        topic: "二阶常系数齐次方程",
        difficulty: 1,
        bookTag: "特征根法",
        stem: `二阶常系数齐次方程 $${odeTex}$ 的特征根之和为`,
        mcqStem: `微分方程 $${odeTex}$ 的通解是（　　）。`,
        blankStem: `微分方程 $${odeTex}$ 的两个特征根之和为 ________。`,
        calcStem: `求二阶常系数齐次线性微分方程的通解：$$${odeTex}$$`,
        ansTexWrap: type === "blank" ? `$${r1 + r2}$` : `$${sol}$`,
        accepts: [String(r1 + r2)],
        // 当 r2 === -r1 时交换正负根会得到与标答等价的通解，改为二重根形式避免双正确答案
        distractors: [
          r2 === -r1
            ? `$y = C_1 ${eTerm(r1)} + C_2 ${eTerm(r1 + (r1 > 0 ? 1 : -1))}$`
            : `$y = C_1 ${eTerm(-r1)} + C_2 ${eTerm(-r2)}$`,
          `$y = (C_1 + C_2 x)${eTerm(r1)}$`,
          `$y = ${eTerm(r1)}(C_1\\cos ${Math.abs(r2) === 1 ? "x" : Math.abs(r2) + "x"} + C_2\\sin ${Math.abs(r2) === 1 ? "x" : Math.abs(r2) + "x"})$`,
        ],
        steps: [
          { title: "写出特征方程", content: `$${polyTex([{ c: 1, v: "r^2" }, { c: p, v: "r" }, { c: q, v: "" }])} = 0$。`, points: 3 },
          { title: "求出两个不等实根", content: `$r_1 = ${r1},\\quad r_2 = ${r2}$。`, points: 2 },
          { title: "写出通解", content: `$${sol}$。`, points: 3 },
        ],
        analysis: `特征方程两不等实根为 $r_1=${r1},\\ r_2=${r2}$，通解为 $${sol}$。`,
      }, type);
    } else if (kind === "double") {
      const r = randNonZero(-3, 3);
      const p = -2 * r;
      const q = r * r;
      const odeTex = polyTex([{ c: 1, v: "y''" }, { c: p, v: "y'" }, { c: q, v: "y" }]) + " = 0";
      const er = r === 1 ? "e^x" : (r === -1 ? "e^{-x}" : `e^{${r}x}`);
      const sol = `y = (C_1 + C_2 x)${er}`;
      return wrapQuestion({
        genId: "ch6_ode2",
        chapter: "ch6",
        topic: "二阶常系数齐次方程",
        difficulty: 2,
        bookTag: "二重实根",
        stem: `微分方程 $${odeTex}$ 的特征根之和为`,
        mcqStem: `微分方程 $${odeTex}$ 的通解是（　　）。`,
        blankStem: `微分方程 $${odeTex}$ 的特征根之和 $r_1+r_2 =$ ________。`,
        calcStem: `求二阶常系数齐次线性微分方程的通解：$$${odeTex}$$`,
        ansTexWrap: type === "blank" ? `$${2 * r}$` : `$${sol}$`,
        accepts: [String(2 * r)],
        distractors: [
          `$y = C_1 ${er} + C_2 e^{${-r}x}$`,
          `$y = C_1 ${er} + C_2 ${er}$`,
          `$y = (C_1 + C_2 x)e^{${-r}x}$`,
        ],
        steps: [
          { title: "写出并配方特征方程", content: `$${polyTex([{ c: 1, v: "r^2" }, { c: p, v: "r" }, { c: q, v: "" }])}=(r${r > 0 ? `-${r}` : `+${-r}`})^2=0$。`, points: 3 },
          { title: "判定为二重实根", content: `$r_1=r_2=${r}$。`, points: 2 },
          { title: "写出通解", content: `$${sol}$。`, points: 3 },
        ],
        analysis: `二重实根通解必乘 $x$ 构成线性无关解组：$${sol}$。`,
      }, type);
    } else {
      const alpha = randInt(-2, 2);
      const beta = randInt(1, 3);
      const p = -2 * alpha;
      const q = alpha * alpha + beta * beta;
      const odeTex = polyTex([{ c: 1, v: "y''" }, { c: p, v: "y'" }, { c: q, v: "y" }]) + " = 0";
      const eAlpha = alpha === 0 ? "" : (alpha === 1 ? "e^x" : (alpha === -1 ? "e^{-x}" : `e^{${alpha}x}`));
      const bx = beta === 1 ? "x" : `${beta}x`;
      const sol = `y = ${eAlpha}(C_1\\cos ${bx} + C_2\\sin ${bx})`;
      return wrapQuestion({
        genId: "ch6_ode2",
        chapter: "ch6",
        topic: "二阶常系数齐次方程",
        difficulty: 2,
        bookTag: "共轭复根",
        stem: `微分方程 $${odeTex}$ 的通解是`,
        mcqStem: `微分方程 $${odeTex}$ 的通解是（　　）。`,
        blankStem: `若 $${odeTex}$ 的特征根为 $\\alpha\\pm\\beta i$（$\\beta>0$），则 $\\alpha+\\beta =$ ________。`,
        calcStem: `求二阶常系数齐次线性微分方程的通解：$$${odeTex}$$`,
        ansTexWrap: type === "blank" ? `$${alpha + beta}$` : `$${sol}$`,
        accepts: [String(alpha + beta)],
        // 当 alpha=0 且 beta=1 时 q=1=beta，需避开与标答相同的角频率
        distractors: [
          `$y = C_1 e^{${alpha + beta}x} + C_2 e^{${alpha - beta}x}$`,
          `$y = (C_1 + C_2 x)${eAlpha || `e^{${beta}x}`}$`,
          `$y = ${eAlpha}(C_1\\cos ${q === beta ? (beta + 1) + "x" : (q === 1 ? "x" : q + "x")} + C_2\\sin ${q === beta ? (beta + 1) + "x" : (q === 1 ? "x" : q + "x")})$`,
        ],
        steps: [
          { title: "求特征方程的复根", content: `$${polyTex([{ c: 1, v: "r^2" }, { c: p, v: "r" }, { c: q, v: "" }])}=0 \\Rightarrow r=${alpha === 0 ? "" : alpha}\\pm ${beta === 1 ? "" : beta}i$。`, points: 3 },
          { title: "识别实部 $\\alpha$ 与虚部 $\\beta$", content: `$\\alpha=${alpha},\\ \\beta=${beta}$。`, points: 2 },
          { title: "代入复根通解公式", content: `$${sol}$。`, points: 3 },
        ],
        analysis: `共轭复根通解形式：$y=e^{\\alpha x}(C_1\\cos\\beta x+C_2\\sin\\beta x)$。`,
      }, type);
    }
  }

  // 18. 一阶线性微分方程初值问题（y' + a y = b e^{c x}, y(0) = y0）
  // 反推设计：选定特解 y = k e^{c x} + m e^{-a x}，保证一切系数干净整洁！
  function genCh6FirstOrderIVP(type) {
    const a = randInt(1, 3);
    const c = randInt(0, 2); // c != -a 恒成立，因为 a>=1, c>=0
    const k = randInt(1, 3);
    const m = randNonZero(-2, 3);
    // y' + a y = k (c + a) e^{c x}
    const b = k * (c + a);
    const y0 = k + m;
    const rhsTex = c === 0 ? `${b}` : (c === 1 ? `${b}e^x` : `${b}e^{${c}x}`);
    const eCx = c === 0 ? "" : (c === 1 ? "e^x" : `e^{${c}x}`);
    const eNegAx = a === 1 ? "e^{-x}" : `e^{-${a}x}`;
    const solPart = `${k === 1 && eCx ? "" : k}${eCx}${m > 0 ? ` + ${m === 1 ? "" : m}${eNegAx}` : ` - ${Math.abs(m) === 1 ? "" : Math.abs(m)}${eNegAx}`}`;
    const odeTex = `y' + ${a === 1 ? "" : a}y = ${rhsTex}`;
    const y1Val = k * Math.exp(c) + m * Math.exp(-a);

    // 安全格式化干扰项系数，避免出现 "+ -2e^{-x}"、"+ 0e^{-x}" 或 "0e^{-x}"
    const d3Coeff = y0 - k - 1;
    const d3Tail = d3Coeff === 0
      ? ""
      : (d3Coeff > 0 ? ` + ${d3Coeff === 1 ? "" : d3Coeff}${eNegAx}` : ` - ${-d3Coeff === 1 ? "" : -d3Coeff}${eNegAx}`);
    const d2Tex = y0 === 0 ? `$y = ${eCx || "1"}$` : `$y = ${y0 === 1 ? "" : (y0 === -1 ? "-" : y0)}${eNegAx}$`;
    return wrapQuestion({
      genId: "ch6_ode1",
      chapter: "ch6",
      topic: "一阶线性微分方程",
      difficulty: 2,
      bookTag: "一阶线性初值",
      stem: `方程 $${odeTex}$ 满足初值 $y(0)=${y0}$ 的特解为`,
      mcqStem: `微分方程 $${odeTex}$ 满足 $y(0)=${y0}$ 的特解是（　　）。`,
      blankStem: `方程 $${odeTex}$ 满足 $y(0)=${y0}$ 的特解中，含 $e^{-${a === 1 ? "" : a}x}$ 项的系数是 ________。`,
      calcStem: `求一阶线性微分方程初值问题的特解：$$${odeTex},\\qquad y(0)=${y0}$$`,
      ansTexWrap: type === "blank" ? `$${m}$` : `$y = ${solPart}$`,
      accepts: [String(m)],
      distractors: [
        `$y = ${k === 1 && eCx ? "" : k}${eCx}${m > 0 ? ` - ${m === 1 ? "" : m}${eNegAx}` : ` + ${Math.abs(m) === 1 ? "" : Math.abs(m)}${eNegAx}`}$`,
        d2Tex,
        `$y = ${k + 1}${eCx}${d3Tail}$`,
      ],
      steps: [
        { title: `识别 $P(x)=${a}$ 并求通解`, content: `$y=e^{-${a === 1 ? "" : a}x}\\left(\\int ${rhsTex}\\cdot e^{${a === 1 ? "" : a}x}\\mathrm{d}x+C\\right)$。`, points: 3 },
        { title: "计算积分得到通解", content: `$y=e^{-${a === 1 ? "" : a}x}\\left(${k === 1 ? "" : k}e^{${c + a}x}+C\\right)=${k === 1 && eCx ? "" : k}${eCx}+C${eNegAx}$。`, points: 3 },
        { title: `代入初值 $y(0)=${y0}$ 定常数 $C$`, content: `$${k}+C=${y0} \\Rightarrow C=${m}$，故特解为 $y=${solPart}$。`, points: 2 },
      ],
      analysis: `代回检验：$y(0)=${k}${m > 0 ? `+${m}` : m}=${y0}$，且 $y'+${a}y=${rhsTex}$（数值校验 $y(1)\\approx ${y1Val.toFixed(3)}$）。`,
    }, type);
  }

  // 注册表：18 类造题器及其支持章节/题型
  const GENERATORS = [
    { id: "ch1_equiv", chapter: "ch1", types: ["single", "blank", "calc"], fn: genCh1EquivLimit },
    { id: "ch1_important", chapter: "ch1", types: ["single", "blank", "calc"], fn: genCh1ExpLimit },
    { id: "ch1_factor", chapter: "ch1", types: ["single", "blank", "calc"], fn: genCh1FactorLimit },
    { id: "ch1_cont", chapter: "ch1", types: ["single", "blank", "calc"], fn: genCh1Continuity },

    { id: "ch2_def", chapter: "ch2", types: ["single", "blank", "calc"], fn: genCh2DerivDef },
    { id: "ch2_comp", chapter: "ch2", types: ["single", "blank", "calc"], fn: genCh2Composite },
    { id: "ch2_imp", chapter: "ch2", types: ["single", "blank", "calc"], fn: genCh2Implicit },
    { id: "ch2_param", chapter: "ch2", types: ["single", "blank", "calc"], fn: genCh2Parametric },

    { id: "ch3_lhop", chapter: "ch3", types: ["single", "blank", "calc"], fn: genCh3Lhopital },
    { id: "ch3_cubic", chapter: "ch3", types: ["single", "blank", "calc"], fn: genCh3CubicExtremum },
    { id: "ch3_lagrange", chapter: "ch3", types: ["single", "blank", "calc"], fn: genCh3Lagrange },

    { id: "ch4_subst", chapter: "ch4", types: ["single", "blank", "calc"], fn: genCh4Subst },
    { id: "ch4_parts", chapter: "ch4", types: ["single", "blank", "calc"], fn: genCh4ByParts },

    { id: "ch5_varlim", chapter: "ch5", types: ["single", "blank", "calc"], fn: genCh5VarLimit },
    { id: "ch5_sym", chapter: "ch5", types: ["single", "blank", "calc"], fn: genCh5SymIntegral },
    { id: "ch5_impgeo", chapter: "ch5", types: ["single", "blank", "calc", "proof"], fn: genCh5ImproperOrGeo },

    { id: "ch6_ode2", chapter: "ch6", types: ["single", "blank", "calc"], fn: genCh6SecondOrderHom },
    { id: "ch6_ode1", chapter: "ch6", types: ["single", "blank", "calc"], fn: genCh6FirstOrderIVP },
  ];

  // 按指定章节（可选）和目标题型随机造 1 道题
  function generateQuestion(chapterId, targetType) {
    let pool = GENERATORS.filter((g) => {
      const chOk = !chapterId || g.chapter === chapterId;
      const typeOk = !targetType || g.types.includes(targetType);
      return chOk && typeOk;
    });
    if (!pool.length) {
      pool = GENERATORS.filter((g) => !targetType || g.types.includes(targetType));
    }
    const chosen = pick(pool);
    const useType = targetType || pick(chosen.types);
    return chosen.fn(useType);
  }

  // 在给定章节集合内批量生成 N 道混合题型新题（自由刷题用）
  function generateBatch(chapters, count) {
    const chList = Array.isArray(chapters) && chapters.length ? chapters : ["ch1", "ch2", "ch3", "ch4", "ch5", "ch6"];
    const out = [];
    for (let i = 0; i < count; i++) {
      const ch = chList[i % chList.length];
      const t = i % 3 === 0 ? "single" : (i % 3 === 1 ? "blank" : "calc");
      out.push(generateQuestion(ch, t));
    }
    return shuffle(out);
  }

  const API = {
    GENERATORS,
    generateQuestion,
    generateBatch,
    count: GENERATORS.length,
  };

  if (typeof globalScope !== "undefined") {
    globalScope.MATH_GENERATORS = API;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = API;
  }
})(typeof window !== "undefined" ? window : globalThis);
