// 自动生成：由 math/build_data.py 构建并通过数值验算，请勿手工直接编辑。
var __MATH_EXAM_DATA__ = {
  "meta": {
    "title": "高等数学（上册）纯随机出卷模拟考场",
    "textbook": "《简明高等数学（上册）》（韩兆秀、王海敏，浙工商社）",
    "note": "当前按上册通用 6 章架构组织，支持导入原书例题 JSON 及后续按实体书目录对齐。",
    "version": "1.0"
  },
  "chapters": [
    {
      "id": "ch1",
      "code": "第1章",
      "name": "函数与极限",
      "topics": [
        "函数定义域与奇偶性",
        "无穷小比较与等价代换",
        "两个重要极限",
        "函数连续性与间断点",
        "零点定理与介值定理"
      ],
      "pitfall": "等价无穷小代换只适合乘除因子，加减项不能盲目直接代换；$1^\\infty$ 型务必凑成 $(1+\\alpha)^{1/\\alpha}$。"
    },
    {
      "id": "ch2",
      "code": "第2章",
      "name": "导数与微分",
      "topics": [
        "导数定义与可导性",
        "复合函数求导法则",
        "高阶导数与莱布尼茨公式",
        "隐函数与参数方程求导",
        "对数求导法与微分"
      ],
      "pitfall": "复合函数求导别漏内层导数；可导必连续但连续未必可导（如 $|x|$ 在 $x=0$ 处）；参数方程二阶导必须再对 $t$ 求导后除以 $x'(t)$。"
    },
    {
      "id": "ch3",
      "code": "第3章",
      "name": "微分中值定理与导数应用",
      "topics": [
        "罗尔与拉格朗日中值定理",
        "洛必达法则求未定式",
        "泰勒/麦克劳林公式",
        "单调性、极值与最值",
        "凹凸性、拐点与渐近线"
      ],
      "pitfall": "洛必达法则只能用于 $\\frac{0}{0}$ 或 $\\frac{\\infty}{\\infty}$ 型，且求导后若极限不存在（如振荡）不能逆推原极限不存在。"
    },
    {
      "id": "ch4",
      "code": "第4章",
      "name": "不定积分",
      "topics": [
        "基本积分公式表",
        "第一类换元法（凑微分）",
        "第二类换元法",
        "分部积分法",
        "有理函数与三角函数积分"
      ],
      "pitfall": "不定积分结果绝对不能漏写任意常数 $+C$；分部积分选 $u$ 记住“反对幂指三”口诀，排前面的优先选作 $u$。"
    },
    {
      "id": "ch5",
      "code": "第5章",
      "name": "定积分及其应用",
      "topics": [
        "牛顿-莱布尼茨公式",
        "对称区间奇偶性",
        "变限积分求导",
        "反常积分敛散性",
        "平面面积与旋转体体积"
      ],
      "pitfall": "定积分换元时必须“换元必换限”；无穷限反常积分要看极限是否存在；旋转体绕 $x$ 轴体积公式别漏 $\\pi$ 和平方。"
    },
    {
      "id": "ch6",
      "code": "第6章",
      "name": "常微分方程",
      "topics": [
        "可分离变量方程",
        "齐次微分方程",
        "一阶线性微分方程",
        "二阶常系数齐次方程",
        "二阶常系数非齐次特解"
      ],
      "pitfall": "一阶线性通解公式内外两个符号（$e^{-\\int P(x)\\mathrm{d}x}$ 与 $e^{\\int P(x)\\mathrm{d}x}$）别记反；二阶复根通解含 $e^{\\alpha x}(C_1\\cos\\beta x+C_2\\sin\\beta x)$。"
    }
  ],
  "formulaSheets": [
    {
      "chapter": "ch1",
      "title": "第1章 · 极限与连续速查",
      "items": [
        {
          "label": "常见等价无穷小（$x \\to 0$）",
          "body": "$$\\sin x \\sim \\tan x \\sim \\arcsin x \\sim \\arctan x \\sim e^x - 1 \\sim \\ln(1+x) \\sim x$$\n$$1 - \\cos x \\sim \\frac{1}{2}x^2, \\qquad (1+x)^\\alpha - 1 \\sim \\alpha x$$"
        },
        {
          "label": "高阶等价差（加减常用）",
          "body": "$$x - \\sin x \\sim \\frac{1}{6}x^3, \\qquad \\tan x - x \\sim \\frac{1}{3}x^3, \\qquad x - \\ln(1+x) \\sim \\frac{1}{2}x^2$$"
        },
        {
          "label": "两个重要极限与 $1^\\infty$ 速算",
          "body": "$$\\lim_{x\\to 0}\\frac{\\sin x}{x}=1, \\qquad \\lim_{x\\to \\infty}\\left(1+\\frac{1}{x}\\right)^x = e$$\n若 $\\lim u(x)=0,\\ \\lim v(x)=\\infty$，则 $\\lim [1+u(x)]^{v(x)} = e^{\\lim u(x)v(x)}$。"
        },
        {
          "label": "间断点分类",
          "body": "第一类（左右极限均存在）：可去（左=右≠函数值或无定义）、跳跃（左≠右）。\n第二类（至少一侧极限不存在）：无穷间断点、振荡间断点。"
        }
      ]
    },
    {
      "chapter": "ch2",
      "title": "第2章 · 导数与微分速查",
      "items": [
        {
          "label": "核心求导公式",
          "body": "$$(x^\\alpha)'=\\alpha x^{\\alpha-1},\\quad (a^x)'=a^x\\ln a,\\quad (\\ln x)'=\\frac{1}{x},\\quad (\\tan x)'=\\sec^2 x$$\n$$(\\arcsin x)'=\\frac{1}{\\sqrt{1-x^2}},\\quad (\\arctan x)'=\\frac{1}{1+x^2},\\quad (\\sec x)'=\\sec x\\tan x$$"
        },
        {
          "label": "四则与复合法则",
          "body": "$$(uv)'=u'v+uv',\\quad \\left(\\frac{u}{v}\\right)'=\\frac{u'v-uv'}{v^2},\\quad \\frac{\\mathrm{d}y}{\\mathrm{d}x}=\\frac{\\mathrm{d}y}{\\mathrm{d}u}\\cdot\\frac{\\mathrm{d}u}{\\mathrm{d}x}$$"
        },
        {
          "label": "参数方程与隐函数求导",
          "body": "参数方程：$$\\frac{\\mathrm{d}y}{\\mathrm{d}x}=\\frac{y'(t)}{x'(t)},\\qquad \\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2}=\\frac{\\frac{\\mathrm{d}}{\\mathrm{d}t}\\left(\\frac{y'(t)}{x'(t)}\\right)}{x'(t)}$$\n隐函数：方程两边对 $x$ 求导（视 $y=y(x)$），再解出 $y'$。"
        },
        {
          "label": "微分近似计算",
          "body": "$$\\mathrm{d}y = f'(x)\\mathrm{d}x, \\qquad f(x_0+\\Delta x) \\approx f(x_0) + f'(x_0)\\Delta x$$"
        }
      ]
    },
    {
      "chapter": "ch3",
      "title": "第3章 · 中值定理与导数应用速查",
      "items": [
        {
          "label": "三大微分中值定理条件",
          "body": "均要求 $[a,b]$ 连续、$(a,b)$ 可导：\n1. 罗尔：再加 $f(a)=f(b)$ ⇒ $\\exists\\xi\\in(a,b),\\ f'(\\xi)=0$。\n2. 拉格朗日：$\\exists\\xi\\in(a,b),\\ f(b)-f(a)=f'(\\xi)(b-a)$。\n3. 柯西：再加 $g'(x)\\neq 0$ ⇒ $\\frac{f(b)-f(a)}{g(b)-g(a)}=\\frac{f'(\\xi)}{g'(\\xi)}$。"
        },
        {
          "label": "常用麦克劳林展开式（$x\\to 0$）",
          "body": "$$e^x = 1+x+\\frac{x^2}{2!}+\\frac{x^3}{3!}+o(x^3)$$\n$$\\sin x = x-\\frac{x^3}{3!}+o(x^3),\\qquad \\cos x = 1-\\frac{x^2}{2!}+\\frac{x^4}{4!}+o(x^4)$$\n$$\\ln(1+x) = x-\\frac{x^2}{2}+\\frac{x^3}{3}+o(x^3)$$"
        },
        {
          "label": "极值与拐点判别",
          "body": "极值第二充分条件：$f'(x_0)=0$ 且 $f''(x_0)>0$ 为极小值；$f''(x_0)<0$ 为极大值。\n凹凸性与拐点：$f''(x)>0$ 凹（下凸），$f''(x)<0$ 凸（上凸）；拐点要求两侧 $f''$ 异号。"
        }
      ]
    },
    {
      "chapter": "ch4",
      "title": "第4章 · 不定积分速查",
      "items": [
        {
          "label": "高频基本积分公式",
          "body": "$$\\int x^\\alpha\\mathrm{d}x=\\frac{x^{\\alpha+1}}{\\alpha+1}+C\\ (\\alpha\\neq -1),\\qquad \\int\\frac{1}{x}\\mathrm{d}x=\\ln|x|+C$$\n$$\\int\\frac{\\mathrm{d}x}{1+x^2}=\\arctan x+C,\\qquad \\int\\frac{\\mathrm{d}x}{\\sqrt{1-x^2}}=\\arcsin x+C$$\n$$\\int\\frac{\\mathrm{d}x}{a^2+x^2}=\\frac{1}{a}\\arctan\\frac{x}{a}+C,\\qquad \\int\\frac{\\mathrm{d}x}{x^2-a^2}=\\frac{1}{2a}\\ln\\left|\\frac{x-a}{x+a}\\right|+C$$"
        },
        {
          "label": "分部积分公式与口诀",
          "body": "$$\\int u\\,\\mathrm{d}v = uv - \\int v\\,\\mathrm{d}u$$\n选 $u$ 顺序口诀：**反**三角 > **对**数 > **幂**函数 > **指**数 > **三**角（靠前者设为 $u$）。"
        },
        {
          "label": "常见第二类换元",
          "body": "$\\sqrt{a^2-x^2}$ 令 $x=a\\sin t$；$\\sqrt{a^2+x^2}$ 令 $x=a\\tan t$；$\\sqrt{x^2-a^2}$ 令 $x=a\\sec t$。"
        }
      ]
    },
    {
      "chapter": "ch5",
      "title": "第5章 · 定积分及应用速查",
      "items": [
        {
          "label": "牛顿-莱布尼茨与对称性",
          "body": "$$\\int_a^b f(x)\\mathrm{d}x = F(b)-F(a)$$\n奇函数 $\\int_{-a}^a f(x)\\mathrm{d}x = 0$；偶函数 $\\int_{-a}^a f(x)\\mathrm{d}x = 2\\int_0^a f(x)\\mathrm{d}x$。"
        },
        {
          "label": "变限积分求导公式",
          "body": "$$\\frac{\\mathrm{d}}{\\mathrm{d}x}\\int_{\\varphi(x)}^{\\psi(x)} f(t)\\mathrm{d}t = f(\\psi(x))\\psi'(x) - f(\\varphi(x))\\varphi'(x)$$"
        },
        {
          "label": "无穷限反常积分 $p$-判别",
          "body": "$$\\int_1^{+\\infty}\\frac{\\mathrm{d}x}{x^p}\\begin{cases}\\text{收敛} & p>1\\\\ \\text{发散} & p\\le 1\\end{cases},\\qquad \\int_0^1\\frac{\\mathrm{d}x}{x^p}\\begin{cases}\\text{收敛} & p<1\\\\ \\text{发散} & p\\ge 1\\end{cases}$$"
        },
        {
          "label": "面积与旋转体体积",
          "body": "面积 $S = \\int_a^b |f(x)-g(x)|\\mathrm{d}x$；\n绕 $x$ 轴体积 $V_x = \\pi\\int_a^b [f(x)]^2\\mathrm{d}x$；绕 $y$ 轴（柱壳法）$V_y = 2\\pi\\int_a^b x|f(x)|\\mathrm{d}x$。"
        }
      ]
    },
    {
      "chapter": "ch6",
      "title": "第6章 · 常微分方程速查",
      "items": [
        {
          "label": "一阶线性微分方程通解",
          "body": "方程 $y'+P(x)y=Q(x)$ 的通解：\n$$y = e^{-\\int P(x)\\mathrm{d}x}\\left(\\int Q(x)e^{\\int P(x)\\mathrm{d}x}\\mathrm{d}x + C\\right)$$"
        },
        {
          "label": "二阶常系数齐次 $y''+py'+qy=0$",
          "body": "特征方程 $r^2+pr+q=0$：\n1. 两不等实根 $r_1,r_2$：$y=C_1e^{r_1x}+C_2e^{r_2x}$\n2. 二重实根 $r_1=r_2=r$：$y=(C_1+C_2x)e^{rx}$\n3. 共轭复根 $\\alpha\\pm i\\beta$：$y=e^{\\alpha x}(C_1\\cos\\beta x+C_2\\sin\\beta x)$"
        },
        {
          "label": "二阶非齐次特解待定形式",
          "body": "若 $f(x)=P_m(x)e^{\\lambda x}$，设 $y^*=x^k Q_m(x)e^{\\lambda x}$（$k$ 为 $\\lambda$ 是特征根的重数，取 $0,1,2$）。"
        }
      ]
    }
  ],
  "bank": {
    "single": [
      {
        "id": "m-s-101",
        "chapter": "ch1",
        "topic": "定义域",
        "difficulty": 1,
        "bookTag": "第1章·基础例题",
        "stem": "函数 $f(x)=\\ln(x-1)+\\sqrt{4-x^2}$ 的定义域是（　　）。",
        "options": [
          "$(1, 2]$",
          "$[1, 2]$",
          "$[-2, 2]$",
          "$(1, 2)$"
        ],
        "answer": 0,
        "analysis": "由对数真数大于 $0$ 得 $x-1>0 \\Rightarrow x>1$；由偶次根号内非负得 $4-x^2\\ge 0 \\Rightarrow -2\\le x\\le 2$。取交集得 $(1, 2]$。"
      },
      {
        "id": "m-s-102",
        "chapter": "ch1",
        "topic": "无穷小阶比较",
        "difficulty": 2,
        "bookTag": "第1章·高频考点",
        "stem": "当 $x \\to 0$ 时，$1-\\cos x$ 是 $x$ 的（　　）。",
        "options": [
          "二阶无穷小",
          "一阶无穷小",
          "三阶无穷小",
          "等价无穷小"
        ],
        "answer": 0,
        "analysis": "因为当 $x\\to 0$ 时，$1-\\cos x \\sim \\frac{1}{2}x^2$，所以 $\\lim_{x\\to 0}\\frac{1-\\cos x}{x^2}=\\frac{1}{2}\\neq 0$，是 $x$ 的二阶无穷小。"
      },
      {
        "id": "m-s-103",
        "chapter": "ch1",
        "topic": "重要极限",
        "difficulty": 1,
        "bookTag": "第1章·典型例题",
        "stem": "极限 $\\lim_{x\\to\\infty}\\left(1+\\frac{2}{x}\\right)^x$ 等于（　　）。",
        "options": [
          "$e^2$",
          "$e$",
          "$2e$",
          "$1$"
        ],
        "answer": 0,
        "analysis": "凑第二重要极限：$\\left(1+\\frac{2}{x}\\right)^x = \\left[\\left(1+\\frac{2}{x}\\right)^{\\frac{x}{2}}\\right]^2 \\to e^2$。"
      },
      {
        "id": "m-s-104",
        "chapter": "ch1",
        "topic": "间断点类型",
        "difficulty": 2,
        "bookTag": "第1章·高频考点",
        "stem": "点 $x=0$ 是函数 $f(x)=\\frac{\\sin x}{x}$ 的（　　）。",
        "options": [
          "可去间断点",
          "跳跃间断点",
          "无穷间断点",
          "振荡间断点"
        ],
        "answer": 0,
        "analysis": "$f(x)$ 在 $x=0$ 处无定义，但 $\\lim_{x\\to 0}\\frac{\\sin x}{x}=1$ 存在（左右极限相等），故 $x=0$ 为可去间断点。"
      },
      {
        "id": "m-s-105",
        "chapter": "ch1",
        "topic": "奇偶性",
        "difficulty": 1,
        "bookTag": "第1章·基础例题",
        "stem": "下列函数中，在定义域 $(-\\infty,+\\infty)$ 内为奇函数的是（　　）。",
        "options": [
          "$f(x)=\\ln\\left(x+\\sqrt{1+x^2}\\right)$",
          "$f(x)=x^2+\\cos x$",
          "$f(x)=e^x+e^{-x}$",
          "$f(x)=x\\sin x$"
        ],
        "answer": 0,
        "analysis": "计算 $f(-x)=\\ln\\left(-x+\\sqrt{1+x^2}\\right)=\\ln\\frac{1}{x+\\sqrt{1+x^2}}=-\\ln\\left(x+\\sqrt{1+x^2}\\right)=-f(x)$，故为奇函数；其余三项均为偶函数。"
      },
      {
        "id": "m-s-106",
        "chapter": "ch1",
        "topic": "函数极限",
        "difficulty": 2,
        "bookTag": "第1章·典型例题",
        "stem": "极限 $\\lim_{x\\to 0}\\frac{|x|}{x}$ 的结果是（　　）。",
        "options": [
          "不存在",
          "$1$",
          "$-1$",
          "$0$"
        ],
        "answer": 0,
        "analysis": "右极限 $\\lim_{x\\to 0^+}\\frac{x}{x}=1$，左极限 $\\lim_{x\\to 0^-}\\frac{-x}{x}=-1$。左右极限不相等，故该极限不存在。"
      },
      {
        "id": "m-s-201",
        "chapter": "ch2",
        "topic": "连续与可导",
        "difficulty": 1,
        "bookTag": "第2章·高频概念",
        "stem": "函数 $f(x)=|x|$ 在点 $x=0$ 处（　　）。",
        "options": [
          "连续但不可导",
          "可导但不连续",
          "既连续又可导",
          "既不连续也不可导"
        ],
        "answer": 0,
        "analysis": "$\\lim_{x\\to 0}|x|=0=f(0)$ 故连续；但左导数为 $-1$，右导数为 $1$，左右导数不相等，故不可导。"
      },
      {
        "id": "m-s-202",
        "chapter": "ch2",
        "topic": "导数定义",
        "difficulty": 2,
        "bookTag": "第2章·典型例题",
        "stem": "设 $f(x)$ 在 $x_0$ 处可导，则 $\\lim_{h\\to 0}\\frac{f(x_0+2h)-f(x_0-h)}{h}$ 等于（　　）。",
        "options": [
          "$3f'(x_0)$",
          "$f'(x_0)$",
          "$2f'(x_0)$",
          "$\\frac{3}{2}f'(x_0)$"
        ],
        "answer": 0,
        "analysis": "拆项凑导数定义：$\\lim_{h\\to 0}\\left[2\\cdot\\frac{f(x_0+2h)-f(x_0)}{2h}+\\frac{f(x_0-h)-f(x_0)}{-h}\\right]=2f'(x_0)+f'(x_0)=3f'(x_0)$。"
      },
      {
        "id": "m-s-203",
        "chapter": "ch2",
        "topic": "复合求导",
        "difficulty": 1,
        "bookTag": "第2章·基础例题",
        "stem": "已知 $y=\\ln(\\sin x)$，则 $y'=$（　　）。",
        "options": [
          "$\\cot x$",
          "$\\tan x$",
          "$\\frac{1}{\\sin x}$",
          "$-\\cot x$"
        ],
        "answer": 0,
        "analysis": "按复合函数求导法则：$y'=\\frac{1}{\\sin x}\\cdot(\\sin x)'=\\frac{\\cos x}{\\sin x}=\\cot x$。"
      },
      {
        "id": "m-s-204",
        "chapter": "ch2",
        "topic": "高阶导数",
        "difficulty": 2,
        "bookTag": "第2章·典型例题",
        "stem": "已知 $y=e^{2x}$，则其 $n$ 阶导数 $y^{(n)}=$（　　）。",
        "options": [
          "$2^n e^{2x}$",
          "$n e^{2x}$",
          "$2n e^{2x}$",
          "$2^{n-1} e^{2x}$"
        ],
        "answer": 0,
        "analysis": "$y'=2e^{2x}$，$y''=2^2 e^{2x}$，数学归纳可得 $y^{(n)}=2^n e^{2x}$。"
      },
      {
        "id": "m-s-205",
        "chapter": "ch2",
        "topic": "微分概念",
        "difficulty": 1,
        "bookTag": "第2章·基础例题",
        "stem": "已知 $y=\\arctan x$，则其微分 $\\mathrm{d}y=$（　　）。",
        "options": [
          "$\\frac{1}{1+x^2}\\mathrm{d}x$",
          "$\\frac{1}{\\sqrt{1-x^2}}\\mathrm{d}x$",
          "$-\\frac{1}{1+x^2}\\mathrm{d}x$",
          "$\\frac{1}{1-x^2}\\mathrm{d}x$"
        ],
        "answer": 0,
        "analysis": "微分公式 $\\mathrm{d}y=y'\\mathrm{d}x$，因为 $(\\arctan x)'=\\frac{1}{1+x^2}$，故 $\\mathrm{d}y=\\frac{1}{1+x^2}\\mathrm{d}x$。"
      },
      {
        "id": "m-s-206",
        "chapter": "ch2",
        "topic": "隐函数求导",
        "difficulty": 2,
        "bookTag": "第2章·典型例题",
        "stem": "由方程 $x^2+y^2=5$ 确定的隐函数在点 $(1,2)$ 处的切线斜率 $\\left.\\frac{\\mathrm{d}y}{\\mathrm{d}x}\\right|_{(1,2)}$ 为（　　）。",
        "options": [
          "$-\\frac{1}{2}$",
          "$\\frac{1}{2}$",
          "$-2$",
          "$2$"
        ],
        "answer": 0,
        "analysis": "两边对 $x$ 求导得 $2x+2yy'=0 \\Rightarrow y'=-\\frac{x}{y}$。代入 $(1,2)$ 得 $y'=-\\frac{1}{2}$。"
      },
      {
        "id": "m-s-301",
        "chapter": "ch3",
        "topic": "罗尔定理条件",
        "difficulty": 1,
        "bookTag": "第3章·高频概念",
        "stem": "下列函数中，在区间 $[-1, 1]$ 上满足罗尔中值定理全部条件的是（　　）。",
        "options": [
          "$f(x)=x^2$",
          "$f(x)=|x|$",
          "$f(x)=\\frac{1}{x}$",
          "$f(x)=x^3$"
        ],
        "answer": 0,
        "analysis": "$f(x)=x^2$ 在 $[-1,1]$ 连续、$(-1,1)$ 可导，且 $f(-1)=f(1)=1$。$|x|$ 在 $0$ 不可导；$1/x$ 不连续；$x^3$ 端点值不等。"
      },
      {
        "id": "m-s-302",
        "chapter": "ch3",
        "topic": "极值判定",
        "difficulty": 1,
        "bookTag": "第3章·基础例题",
        "stem": "函数 $f(x)=x^3-3x$ 的极小值点是（　　）。",
        "options": [
          "$x=1$",
          "$x=-1$",
          "$x=0$",
          "$x=3$"
        ],
        "answer": 0,
        "analysis": "$f'(x)=3x^2-3=0$ 得驻点 $x=\\pm 1$。又 $f''(x)=6x$，因 $f''(1)=6>0$，故 $x=1$ 是极小值点。"
      },
      {
        "id": "m-s-303",
        "chapter": "ch3",
        "topic": "洛必达法则",
        "difficulty": 2,
        "bookTag": "第3章·高频考点",
        "stem": "求极限 $\\lim_{x\\to 0}\\frac{e^x-1-x}{x^2}$ 的值是（　　）。",
        "options": [
          "$\\frac{1}{2}$",
          "$1$",
          "$0$",
          "$2$"
        ],
        "answer": 0,
        "analysis": "$\\frac{0}{0}$ 型连续两次用洛必达法则：$\\lim_{x\\to 0}\\frac{e^x-1}{2x}=\\lim_{x\\to 0}\\frac{e^x}{2}=\\frac{1}{2}$。"
      },
      {
        "id": "m-s-304",
        "chapter": "ch3",
        "topic": "拐点概念",
        "difficulty": 2,
        "bookTag": "第3章·高频考点",
        "stem": "曲线 $y=x^3-3x^2+2$ 的拐点坐标是（　　）。",
        "options": [
          "$(1, 0)$",
          "$(0, 2)$",
          "$(2, -2)$",
          "$(1, 1)$"
        ],
        "answer": 0,
        "analysis": "$y'=3x^2-6x$，$y''=6x-6=0$ 得 $x=1$；且两侧 $y''$ 由负变正，代入原曲线得 $y(1)=0$，故拐点为 $(1,0)$。"
      },
      {
        "id": "m-s-305",
        "chapter": "ch3",
        "topic": "渐近线",
        "difficulty": 2,
        "bookTag": "第3章·典型例题",
        "stem": "曲线 $y=\\frac{2x^2+1}{x^2-1}$ 的水平渐近线是（　　）。",
        "options": [
          "$y=2$",
          "$y=1$",
          "$y=0$",
          "$x=1$"
        ],
        "answer": 0,
        "analysis": "$\\lim_{x\\to\\infty}\\frac{2x^2+1}{x^2-1}=2$，故水平渐近线为 $y=2$（$x=\\pm 1$ 是铅直渐近线）。"
      },
      {
        "id": "m-s-306",
        "chapter": "ch3",
        "topic": "驻点与极值",
        "difficulty": 2,
        "bookTag": "第3章·易错辨析",
        "stem": "对于可导函数 $y=f(x)$，“$f'(x_0)=0$”是“$x_0$ 为 $f(x)$ 的极值点”的（　　）。",
        "options": [
          "必要非充分条件",
          "充分非必要条件",
          "充要条件",
          "既不充分也不必要条件"
        ],
        "answer": 0,
        "analysis": "费马引理说明可导极值点必有 $f'(x_0)=0$（必要）；但反例 $f(x)=x^3$ 在 $x=0$ 处 $f'(0)=0$ 却不是极值点（非充分）。"
      },
      {
        "id": "m-s-401",
        "chapter": "ch4",
        "topic": "原函数概念",
        "difficulty": 1,
        "bookTag": "第4章·基础例题",
        "stem": "若 $F(x)$ 是 $f(x)$ 的一个原函数，则 $\\int f(x)\\,\\mathrm{d}x=$（　　）。",
        "options": [
          "$F(x)+C$",
          "$F(x)$",
          "$F'(x)+C$",
          "$f'(x)+C$"
        ],
        "answer": 0,
        "analysis": "不定积分定义即为全体原函数族，必须加上任意常数 $C$。"
      },
      {
        "id": "m-s-402",
        "chapter": "ch4",
        "topic": "基本积分公式",
        "difficulty": 1,
        "bookTag": "第4章·基础例题",
        "stem": "不定积分 $\\int \\frac{1}{1+x^2}\\,\\mathrm{d}x=$（　　）。",
        "options": [
          "$\\arctan x + C$",
          "$\\arcsin x + C$",
          "$\\ln(1+x^2) + C$",
          "$-\\frac{1}{x} + C$"
        ],
        "answer": 0,
        "analysis": "因为 $(\\arctan x)'=\\frac{1}{1+x^2}$，故原函数为 $\\arctan x+C$。"
      },
      {
        "id": "m-s-403",
        "chapter": "ch4",
        "topic": "积分与求导互逆",
        "difficulty": 1,
        "bookTag": "第4章·高频概念",
        "stem": "设 $f(x)$ 连续，则 $\\mathrm{d}\\left(\\int f(x)\\,\\mathrm{d}x\\right)=$（　　）。",
        "options": [
          "$f(x)\\mathrm{d}x$",
          "$f(x)$",
          "$f(x)+C$",
          "$f'(x)\\mathrm{d}x$"
        ],
        "answer": 0,
        "analysis": "先积分再求微分相互抵消，注意微分结果自带 $\\mathrm{d}x$。"
      },
      {
        "id": "m-s-404",
        "chapter": "ch4",
        "topic": "第一类换元",
        "difficulty": 2,
        "bookTag": "第4章·典型例题",
        "stem": "不定积分 $\\int \\tan x\\,\\mathrm{d}x=$（　　）。",
        "options": [
          "$-\\ln|\\cos x|+C$",
          "$\\ln|\\sin x|+C$",
          "$\\sec^2 x+C$",
          "$\\ln|\\cos x|+C$"
        ],
        "answer": 0,
        "analysis": "凑微分：$\\int\\frac{\\sin x}{\\cos x}\\mathrm{d}x=-\\int\\frac{\\mathrm{d}(\\cos x)}{\\cos x}=-\\ln|\\cos x|+C$。"
      },
      {
        "id": "m-s-405",
        "chapter": "ch4",
        "topic": "分部积分选元",
        "difficulty": 1,
        "bookTag": "第4章·方法口诀",
        "stem": "计算 $\\int x\\ln x\\,\\mathrm{d}x$ 时，使用分部积分法 $\\int u\\,\\mathrm{d}v=uv-\\int v\\,\\mathrm{d}u$，最合理的选法是（　　）。",
        "options": [
          "$u=\\ln x,\\ \\mathrm{d}v=x\\mathrm{d}x$",
          "$u=x,\\ \\mathrm{d}v=\\ln x\\mathrm{d}x$",
          "$u=x\\ln x,\\ \\mathrm{d}v=\\mathrm{d}x$",
          "$u=1,\\ \\mathrm{d}v=x\\ln x\\mathrm{d}x$"
        ],
        "answer": 0,
        "analysis": "按“反对幂指三”口诀，对数函数排在幂函数前，设 $u=\\ln x$、$\\mathrm{d}v=x\\mathrm{d}x$，求导后对数消失最易积分。"
      },
      {
        "id": "m-s-406",
        "chapter": "ch4",
        "topic": "凑微分",
        "difficulty": 2,
        "bookTag": "第4章·典型例题",
        "stem": "不定积分 $\\int \\frac{\\ln x}{x}\\,\\mathrm{d}x=$（　　）。",
        "options": [
          "$\\frac{1}{2}(\\ln x)^2+C$",
          "$(\\ln x)^2+C$",
          "$\\ln(\\ln x)+C$",
          "$\\frac{1}{x}\\ln x+C$"
        ],
        "answer": 0,
        "analysis": "注意到 $\\frac{1}{x}\\mathrm{d}x=\\mathrm{d}(\\ln x)$，于是 $\\int \\ln x\\,\\mathrm{d}(\\ln x)=\\frac{1}{2}(\\ln x)^2+C$。"
      },
      {
        "id": "m-s-501",
        "chapter": "ch5",
        "topic": "奇偶性定积分",
        "difficulty": 1,
        "bookTag": "第5章·高频考点",
        "stem": "定积分 $\\int_{-1}^{1} (x^3\\cos x + x\\sin^2 x)\\,\\mathrm{d}x$ 的值是（　　）。",
        "options": [
          "$0$",
          "$2$",
          "$1$",
          "$\\frac{1}{2}$"
        ],
        "answer": 0,
        "analysis": "积分区间 $[-1,1]$ 关于原点对称，且 $x^3\\cos x$ 与 $x\\sin^2 x$ 均为奇函数，奇函数在对称区间积分为 $0$。"
      },
      {
        "id": "m-s-502",
        "chapter": "ch5",
        "topic": "反常积分敛散性",
        "difficulty": 2,
        "bookTag": "第5章·高频考点",
        "stem": "无穷限反常积分 $\\int_1^{+\\infty}\\frac{1}{x^p}\\,\\mathrm{d}x$ 收敛的充要条件是（　　）。",
        "options": [
          "$p>1$",
          "$p\\ge 1$",
          "$p<1$",
          "$0<p<1$"
        ],
        "answer": 0,
        "analysis": "$p>1$ 时原函数 $\\frac{x^{1-p}}{1-p}$ 在 $+\\infty$ 处趋于 $0$，收敛到 $\\frac{1}{p-1}$；$p\\le 1$ 时发散。"
      },
      {
        "id": "m-s-503",
        "chapter": "ch5",
        "topic": "变限积分求导",
        "difficulty": 2,
        "bookTag": "第5章·典型例题",
        "stem": "设 $F(x)=\\int_0^{x^2} \\cos t\\,\\mathrm{d}t$，则 $F'(x)=$（　　）。",
        "options": [
          "$2x\\cos(x^2)$",
          "$\\cos(x^2)$",
          "$\\sin(x^2)$",
          "$-2x\\sin(x^2)$"
        ],
        "answer": 0,
        "analysis": "由变限积分链式求导法则：$F'(x)=\\cos(x^2)\\cdot (x^2)'=2x\\cos(x^2)$。"
      },
      {
        "id": "m-s-504",
        "chapter": "ch5",
        "topic": "定积分几何意义",
        "difficulty": 1,
        "bookTag": "第5章·典型例题",
        "stem": "利用定积分的几何意义，$\\int_{-2}^{2}\\sqrt{4-x^2}\\,\\mathrm{d}x=$（　　）。",
        "options": [
          "$2\\pi$",
          "$4\\pi$",
          "$\\pi$",
          "$8$"
        ],
        "answer": 0,
        "analysis": "$y=\\sqrt{4-x^2}$ 表示半径 $R=2$ 的上半圆，其面积为 $\\frac{1}{2}\\pi R^2=2\\pi$。"
      },
      {
        "id": "m-s-505",
        "chapter": "ch5",
        "topic": "旋转体体积公式",
        "difficulty": 1,
        "bookTag": "第5章·基础例题",
        "stem": "由曲线 $y=x^2$、$x=0$、$x=1$ 及 $x$ 轴围成的图形绕 $x$ 轴旋转一周所得立体体积为（　　）。",
        "options": [
          "$\\frac{\\pi}{5}$",
          "$\\frac{\\pi}{3}$",
          "$\\frac{1}{5}$",
          "$\\frac{2\\pi}{5}$"
        ],
        "answer": 0,
        "analysis": "绕 $x$ 轴体积公式：$V=\\pi\\int_0^1 (x^2)^2\\mathrm{d}x=\\pi\\int_0^1 x^4\\mathrm{d}x=\\frac{\\pi}{5}$。"
      },
      {
        "id": "m-s-506",
        "chapter": "ch5",
        "topic": "瑕积分敛散性",
        "difficulty": 2,
        "bookTag": "第5章·高频考点",
        "stem": "下列反常积分中，收敛的是（　　）。",
        "options": [
          "$\\int_0^1 \\frac{1}{\\sqrt{x}}\\,\\mathrm{d}x$",
          "$\\int_0^1 \\frac{1}{x}\\,\\mathrm{d}x$",
          "$\\int_1^{+\\infty} \\frac{1}{\\sqrt{x}}\\,\\mathrm{d}x$",
          "$\\int_1^{+\\infty} \\frac{1}{x}\\,\\mathrm{d}x$"
        ],
        "answer": 0,
        "analysis": "瑕积分 $\\int_0^1 x^{-1/2}\\mathrm{d}x=\\left[2\\sqrt{x}\\right]_0^1=2$ 收敛（$p=1/2<1$）；其余三项均发散。"
      },
      {
        "id": "m-s-601",
        "chapter": "ch6",
        "topic": "阶数与线性",
        "difficulty": 1,
        "bookTag": "第6章·基础概念",
        "stem": "微分方程 $x(y'')^2 + y' - 3y = \\sin x$ 的阶数是（　　）。",
        "options": [
          "$2$",
          "$1$",
          "$3$",
          "$4$"
        ],
        "answer": 0,
        "analysis": "微分方程的阶数是指未知函数导数的最高阶数（不是幂次）。方程中最高阶导数为 $y''$，故阶数为 $2$。"
      },
      {
        "id": "m-s-602",
        "chapter": "ch6",
        "topic": "二阶齐次特征根",
        "difficulty": 1,
        "bookTag": "第6章·高频考点",
        "stem": "微分方程 $y'' - 3y' + 2y = 0$ 的通解是（　　）。",
        "options": [
          "$y=C_1 e^x + C_2 e^{2x}$",
          "$y=C_1 e^{-x} + C_2 e^{-2x}$",
          "$y=(C_1+C_2 x)e^x$",
          "$y=C_1\\cos x + C_2\\sin x$"
        ],
        "answer": 0,
        "analysis": "特征方程 $r^2-3r+2=0$，解得 $(r-1)(r-2)=0 \\Rightarrow r_1=1,\\ r_2=2$，故通解为 $C_1e^x+C_2e^{2x}$。"
      },
      {
        "id": "m-s-603",
        "chapter": "ch6",
        "topic": "重根通解",
        "difficulty": 2,
        "bookTag": "第6章·高频考点",
        "stem": "微分方程 $y'' - 4y' + 4y = 0$ 的通解是（　　）。",
        "options": [
          "$y=(C_1+C_2 x)e^{2x}$",
          "$y=C_1 e^{2x}+C_2 e^{-2x}$",
          "$y=C_1 e^{2x}+C_2 e^{2x}$",
          "$y=e^{2x}(C_1\\cos 2x+C_2\\sin 2x)$"
        ],
        "answer": 0,
        "analysis": "特征方程 $(r-2)^2=0$ 有二重实根 $r_1=r_2=2$，通解必乘 $x$ 凑线性无关解：$(C_1+C_2x)e^{2x}$。"
      },
      {
        "id": "m-s-604",
        "chapter": "ch6",
        "topic": "复根通解",
        "difficulty": 2,
        "bookTag": "第6章·典型例题",
        "stem": "微分方程 $y'' + 4y = 0$ 的通解是（　　）。",
        "options": [
          "$y=C_1\\cos 2x + C_2\\sin 2x$",
          "$y=C_1 e^{2x} + C_2 e^{-2x}$",
          "$y=(C_1+C_2 x)e^{2x}$",
          "$y=C_1\\cos 4x + C_2\\sin 4x$"
        ],
        "answer": 0,
        "analysis": "特征方程 $r^2+4=0$ 得共轭虚根 $r=\\pm 2i$（$\\alpha=0,\\ \\beta=2$），通解为 $C_1\\cos 2x+C_2\\sin 2x$。"
      },
      {
        "id": "m-s-605",
        "chapter": "ch6",
        "topic": "待定特解形式",
        "difficulty": 3,
        "bookTag": "第6章·高频难点",
        "stem": "二阶非齐次微分方程 $y'' - y = e^x$ 的特解应设为（　　）。",
        "options": [
          "$y^* = A x e^x$",
          "$y^* = A e^x$",
          "$y^* = A x^2 e^x$",
          "$y^* = (Ax+B)e^x$"
        ],
        "answer": 0,
        "analysis": "特征根为 $r=\\pm 1$，右端指数 $\\lambda=1$ 是单特征根（$k=1$），故应设特解 $y^*=Axe^x$。"
      },
      {
        "id": "m-s-606",
        "chapter": "ch6",
        "topic": "可分离变量",
        "difficulty": 1,
        "bookTag": "第6章·基础例题",
        "stem": "微分方程 $y' = 2xy$ 的通解（$C$ 为任意常数）为（　　）。",
        "options": [
          "$y = C e^{x^2}$",
          "$y = e^{x^2} + C$",
          "$y = C e^{2x}$",
          "$y = C x^2$"
        ],
        "answer": 0,
        "analysis": "分离变量 $\\frac{\\mathrm{d}y}{y}=2x\\mathrm{d}x$，积分得 $\\ln|y|=x^2+C_1 \\Rightarrow y=Ce^{x^2}$。"
      }
    ],
    "blank": [
      {
        "id": "m-b-101",
        "chapter": "ch1",
        "topic": "等价无穷小",
        "difficulty": 1,
        "bookTag": "第1章·基础例题",
        "stem": "计算极限：$\\lim_{x\\to 0}\\frac{\\sin 3x}{\\ln(1+2x)} =$ ________。",
        "answerDisplay": "$\\frac{3}{2}$",
        "accepts": [
          "3/2",
          "1.5"
        ],
        "analysis": "当 $x\\to 0$ 时 $\\sin 3x\\sim 3x$，$\\ln(1+2x)\\sim 2x$，故原极限 $=\\lim_{x\\to 0}\\frac{3x}{2x}=\\frac{3}{2}$。"
      },
      {
        "id": "m-b-102",
        "chapter": "ch1",
        "topic": "有理函数无穷极限",
        "difficulty": 1,
        "bookTag": "第1章·基础例题",
        "stem": "计算极限：$\\lim_{x\\to\\infty}\\frac{3x^2-x+5}{2x^2+4x-1} =$ ________。",
        "answerDisplay": "$\\frac{3}{2}$",
        "accepts": [
          "3/2",
          "1.5"
        ],
        "analysis": "分子分母同除以最高次 $x^2$，得首项系数之比 $\\frac{3}{2}$。"
      },
      {
        "id": "m-b-103",
        "chapter": "ch1",
        "topic": "重要极限",
        "difficulty": 2,
        "bookTag": "第1章·典型例题",
        "stem": "计算极限：$\\lim_{x\\to 0}(1+3x)^{\\frac{2}{x}} =$ ________。",
        "answerDisplay": "$e^6$",
        "accepts": [
          "e^6",
          "exp(6)"
        ],
        "analysis": "凑第二重要极限：$\\lim_{x\\to 0}\\left[(1+3x)^{\\frac{1}{3x}}\\right]^6=e^6$。"
      },
      {
        "id": "m-b-104",
        "chapter": "ch1",
        "topic": "分段函数连续",
        "difficulty": 2,
        "bookTag": "第1章·高频考点",
        "stem": "若函数 $f(x)=\\begin{cases} \\frac{\\sin 4x}{x}, & x\\neq 0 \\\\ k, & x=0 \\end{cases}$ 在 $x=0$ 处连续，则常数 $k =$ ________。",
        "answerDisplay": "$4$",
        "accepts": [
          "4"
        ],
        "analysis": "连续要求 $\\lim_{x\\to 0}f(x)=f(0)$，而 $\\lim_{x\\to 0}\\frac{\\sin 4x}{x}=4$，故 $k=4$。"
      },
      {
        "id": "m-b-105",
        "chapter": "ch1",
        "topic": "根式有理化极限",
        "difficulty": 2,
        "bookTag": "第1章·典型例题",
        "stem": "计算极限：$\\lim_{x\\to 0}\\frac{\\sqrt{1+x}-1}{x} =$ ________。",
        "answerDisplay": "$\\frac{1}{2}$",
        "accepts": [
          "1/2",
          "0.5"
        ],
        "analysis": "分子有理化：$\\frac{1+x-1}{x(\\sqrt{1+x}+1)}=\\frac{1}{\\sqrt{1+x}+1}\\to\\frac{1}{2}$（也可直接用 $(1+x)^{1/2}-1\\sim\\frac{1}{2}x$）。"
      },
      {
        "id": "m-b-201",
        "chapter": "ch2",
        "topic": "复合导数求值",
        "difficulty": 1,
        "bookTag": "第2章·基础例题",
        "stem": "设 $f(x)=e^{3x}\\cos x$，则 $f'(0) =$ ________。",
        "answerDisplay": "$3$",
        "accepts": [
          "3"
        ],
        "analysis": "$f'(x)=3e^{3x}\\cos x - e^{3x}\\sin x$，代入 $x=0$ 得 $f'(0)=3\\cdot 1-0=3$。"
      },
      {
        "id": "m-b-202",
        "chapter": "ch2",
        "topic": "反三角复合导数",
        "difficulty": 2,
        "bookTag": "第2章·典型例题",
        "stem": "设 $y=\\arctan(2x)$，则 $y'\\left(\\frac{1}{2}\\right) =$ ________。",
        "answerDisplay": "$1$",
        "accepts": [
          "1"
        ],
        "analysis": "$y'=\\frac{2}{1+(2x)^2}=\\frac{2}{1+4x^2}$，代入 $x=\\frac{1}{2}$ 得 $\\frac{2}{1+1}=1$。"
      },
      {
        "id": "m-b-203",
        "chapter": "ch2",
        "topic": "参数方程求导",
        "difficulty": 2,
        "bookTag": "第2章·高频考点",
        "stem": "设参数方程 $\\begin{cases} x=t^2+1 \\\\ y=t^3-t \\end{cases}$，则当 $t=1$ 时，$\\frac{\\mathrm{d}y}{\\mathrm{d}x} =$ ________。",
        "answerDisplay": "$1$",
        "accepts": [
          "1"
        ],
        "analysis": "$\\frac{\\mathrm{d}y}{\\mathrm{d}x}=\\frac{y'(t)}{x'(t)}=\\frac{3t^2-1}{2t}$，代入 $t=1$ 得 $\\frac{2}{2}=1$。"
      },
      {
        "id": "m-b-204",
        "chapter": "ch2",
        "topic": "高阶导数求值",
        "difficulty": 2,
        "bookTag": "第2章·典型例题",
        "stem": "设 $f(x)=\\ln(1+2x)$，则 $f''(0) =$ ________。",
        "answerDisplay": "$-4$",
        "accepts": [
          "-4"
        ],
        "analysis": "$f'(x)=\\frac{2}{1+2x}$，$f''(x)=-\\frac{4}{(1+2x)^2}$，故 $f''(0)=-4$。"
      },
      {
        "id": "m-b-205",
        "chapter": "ch2",
        "topic": "隐函数导数求值",
        "difficulty": 2,
        "bookTag": "第2章·典型例题",
        "stem": "由方程 $e^y + xy = e$ 确定 $y=y(x)$，则在点 $(0,1)$ 处 $y'(0) =$ ________。",
        "answerDisplay": "$-\\frac{1}{e}$",
        "accepts": [
          "-1/e",
          "-e^(-1)",
          "-e^-1",
          "-exp(-1)"
        ],
        "analysis": "两边求导：$e^y y' + y + x y' = 0$。代入 $x=0,\\ y=1$ 得 $e\\cdot y'(0)+1=0 \\Rightarrow y'(0)=-\\frac{1}{e}$。"
      },
      {
        "id": "m-b-301",
        "chapter": "ch3",
        "topic": "洛必达法则",
        "difficulty": 2,
        "bookTag": "第3章·典型例题",
        "stem": "计算极限：$\\lim_{x\\to 0}\\frac{x-\\sin x}{x^3} =$ ________。",
        "answerDisplay": "$\\frac{1}{6}$",
        "accepts": [
          "1/6"
        ],
        "analysis": "洛必达法则连续求导：$\\lim_{x\\to 0}\\frac{1-\\cos x}{3x^2}=\\lim_{x\\to 0}\\frac{\\frac{1}{2}x^2}{3x^2}=\\frac{1}{6}$。"
      },
      {
        "id": "m-b-302",
        "chapter": "ch3",
        "topic": "拉格朗日中值",
        "difficulty": 1,
        "bookTag": "第3章·基础例题",
        "stem": "函数 $f(x)=x^2$ 在区间 $[1, 3]$ 上满足拉格朗日中值定理的点 $\\xi =$ ________。",
        "answerDisplay": "$2$",
        "accepts": [
          "2"
        ],
        "analysis": "$f'(\\xi)=2\\xi=\\frac{f(3)-f(1)}{3-1}=\\frac{9-1}{2}=4 \\Rightarrow \\xi=2$。"
      },
      {
        "id": "m-b-303",
        "chapter": "ch3",
        "topic": "闭区间最值",
        "difficulty": 2,
        "bookTag": "第3章·典型例题",
        "stem": "函数 $f(x)=x^3-3x$ 在闭区间 $[0, 2]$ 上的最大值是 ________。",
        "answerDisplay": "$2$",
        "accepts": [
          "2"
        ],
        "analysis": "$f'(x)=3x^2-3=0$ 在 $[0,2]$ 内驻点为 $x=1$。比较端点与驻点：$f(0)=0,\\ f(1)=-2,\\ f(2)=2$，故最大值为 $2$。"
      },
      {
        "id": "m-b-304",
        "chapter": "ch3",
        "topic": "对数型未定式",
        "difficulty": 2,
        "bookTag": "第3章·高频考点",
        "stem": "计算极限：$\\lim_{x\\to 0^+} x\\ln x =$ ________。",
        "answerDisplay": "$0$",
        "accepts": [
          "0"
        ],
        "analysis": "化为 $\\frac{\\infty}{\\infty}$ 型：$\\lim_{x\\to 0^+}\\frac{\\ln x}{1/x}=\\lim_{x\\to 0^+}\\frac{1/x}{-1/x^2}=\\lim_{x\\to 0^+}(-x)=0$。"
      },
      {
        "id": "m-b-305",
        "chapter": "ch3",
        "topic": "切线斜率极值",
        "difficulty": 2,
        "bookTag": "第3章·综合小题",
        "stem": "函数 $f(x)=x e^{-x}$ 的极大值为 ________。",
        "answerDisplay": "$\\frac{1}{e}$",
        "accepts": [
          "1/e",
          "e^(-1)",
          "e^-1",
          "exp(-1)"
        ],
        "analysis": "$f'(x)=(1-x)e^{-x}=0 \\Rightarrow x=1$。$x<1$ 时增，$x>1$ 时减，故极大值为 $f(1)=\\frac{1}{e}$。"
      },
      {
        "id": "m-b-401",
        "chapter": "ch4",
        "topic": "凑微分不定积分",
        "difficulty": 1,
        "bookTag": "第4章·基础例题",
        "stem": "计算不定积分：$\\int e^{2x}\\,\\mathrm{d}x =$ ________（别忘任意常数 $+C$）。",
        "answerDisplay": "$\\frac{1}{2}e^{2x}+C$",
        "accepts": [
          "1/2*e^(2x)+c",
          "(1/2)e^(2x)+c",
          "e^(2x)/2+c",
          "0.5e^(2x)+c",
          "0.5*e^(2x)+c",
          "1/2e^(2x)+c",
          "1/2*e^2x+c",
          "e^2x/2+c",
          "1/2e^2x+c",
          "(1/2)e^2x+c",
          "0.5*e^2x+c",
          "0.5e^2x+c",
          "exp(2x)/2+c",
          "1/2*exp(2x)+c",
          "(1/2)exp(2x)+c",
          "0.5*exp(2x)+c",
          "0.5exp(2x)+c"
        ],
        "requireC": true,
        "analysis": "凑微分：$\\int e^{2x}\\mathrm{d}x=\\frac{1}{2}\\int e^{2x}\\mathrm{d}(2x)=\\frac{1}{2}e^{2x}+C$。"
      },
      {
        "id": "m-b-402",
        "chapter": "ch4",
        "topic": "一次分式积分",
        "difficulty": 1,
        "bookTag": "第4章·基础例题",
        "stem": "计算不定积分：$\\int \\frac{1}{2x+1}\\,\\mathrm{d}x =$ ________（别忘 $+C$，可用 `ln|2x+1|`）。",
        "answerDisplay": "$\\frac{1}{2}\\ln|2x+1|+C$",
        "accepts": [
          "1/2*ln|2x+1|+c",
          "(1/2)ln|2x+1|+c",
          "ln|2x+1|/2+c",
          "0.5ln|2x+1|+c",
          "0.5*ln|2x+1|+c",
          "1/2ln|2x+1|+c",
          "1/2*ln(2x+1)+c",
          "ln(2x+1)/2+c",
          "0.5*ln(2x+1)+c",
          "0.5ln(2x+1)+c",
          "(1/2)ln(2x+1)+c",
          "1/2ln(2x+1)+c"
        ],
        "requireC": true,
        "analysis": "$\\int\\frac{1}{2x+1}\\mathrm{d}x=\\frac{1}{2}\\int\\frac{\\mathrm{d}(2x+1)}{2x+1}=\\frac{1}{2}\\ln|2x+1|+C$。"
      },
      {
        "id": "m-b-403",
        "chapter": "ch4",
        "topic": "三角平方积分",
        "difficulty": 2,
        "bookTag": "第4章·典型例题",
        "stem": "计算不定积分：$\\int \\sec^2(3x)\\,\\mathrm{d}x =$ ________（别忘 $+C$）。",
        "answerDisplay": "$\\frac{1}{3}\\tan(3x)+C$",
        "accepts": [
          "1/3*tan(3x)+c",
          "(1/3)tan(3x)+c",
          "tan(3x)/3+c",
          "1/3tan(3x)+c",
          "tan3x/3+c",
          "1/3*tan3x+c",
          "(1/3)tan3x+c",
          "1/3tan3x+c"
        ],
        "requireC": true,
        "analysis": "$\\int\\sec^2(3x)\\mathrm{d}x=\\frac{1}{3}\\int\\sec^2(3x)\\mathrm{d}(3x)=\\frac{1}{3}\\tan(3x)+C$。"
      },
      {
        "id": "m-b-404",
        "chapter": "ch4",
        "topic": "已知原函数求值",
        "difficulty": 2,
        "bookTag": "第4章·基础例题",
        "stem": "若 $F(x)=x^2+\\sin x$ 是 $f(x)$ 的一个原函数，则 $f(\\pi) =$ ________。",
        "answerDisplay": "$2\\pi - 1$",
        "accepts": [
          "2pi-1",
          "2*pi-1"
        ],
        "analysis": "$f(x)=F'(x)=2x+\\cos x$，故 $f(\\pi)=2\\pi+\\cos\\pi=2\\pi-1$。"
      },
      {
        "id": "m-b-405",
        "chapter": "ch4",
        "topic": "凑微分求值",
        "difficulty": 2,
        "bookTag": "第4章·典型例题",
        "stem": "计算不定积分：$\\int \\frac{x}{1+x^2}\\,\\mathrm{d}x =$ ________（别忘 $+C$）。",
        "answerDisplay": "$\\frac{1}{2}\\ln(1+x^2)+C$",
        "accepts": [
          "1/2*ln(1+x^2)+c",
          "(1/2)ln(1+x^2)+c",
          "ln(1+x^2)/2+c",
          "0.5ln(1+x^2)+c",
          "0.5*ln(1+x^2)+c",
          "1/2ln(1+x^2)+c",
          "1/2*ln|1+x^2|+c",
          "ln|1+x^2|/2+c",
          "0.5*ln|1+x^2|+c",
          "0.5ln|1+x^2|+c",
          "(1/2)ln|1+x^2|+c",
          "1/2ln|1+x^2|+c",
          "1/2*ln(x^2+1)+c",
          "(1/2)ln(x^2+1)+c",
          "ln(x^2+1)/2+c",
          "0.5ln(x^2+1)+c",
          "0.5*ln(x^2+1)+c",
          "1/2ln(x^2+1)+c",
          "1/2*ln|x^2+1|+c",
          "ln|x^2+1|/2+c",
          "0.5*ln|x^2+1|+c",
          "0.5ln|x^2+1|+c",
          "(1/2)ln|x^2+1|+c",
          "1/2ln|x^2+1|+c"
        ],
        "requireC": true,
        "analysis": "因 $x\\mathrm{d}x=\\frac{1}{2}\\mathrm{d}(1+x^2)$ 且 $1+x^2>0$，故原函数为 $\\frac{1}{2}\\ln(1+x^2)+C$。"
      },
      {
        "id": "m-b-501",
        "chapter": "ch5",
        "topic": "牛顿-莱布尼茨",
        "difficulty": 1,
        "bookTag": "第5章·基础例题",
        "stem": "计算定积分：$\\int_0^{\\pi} \\sin x\\,\\mathrm{d}x =$ ________。",
        "answerDisplay": "$2$",
        "accepts": [
          "2"
        ],
        "analysis": "$\\int_0^\\pi \\sin x\\mathrm{d}x=[-\\cos x]_0^\\pi=-(-1)-(-1)=2$。"
      },
      {
        "id": "m-b-502",
        "chapter": "ch5",
        "topic": "基本定积分",
        "difficulty": 1,
        "bookTag": "第5章·基础例题",
        "stem": "计算定积分：$\\int_0^1 \\frac{1}{1+x^2}\\,\\mathrm{d}x =$ ________。",
        "answerDisplay": "$\\frac{\\pi}{4}$",
        "accepts": [
          "pi/4"
        ],
        "analysis": "$\\left[\\arctan x\\right]_0^1=\\arctan 1-\\arctan 0=\\frac{\\pi}{4}$。"
      },
      {
        "id": "m-b-503",
        "chapter": "ch5",
        "topic": "无穷限反常积分",
        "difficulty": 2,
        "bookTag": "第5章·高频考点",
        "stem": "计算反常积分：$\\int_0^{+\\infty} e^{-2x}\\,\\mathrm{d}x =$ ________。",
        "answerDisplay": "$\\frac{1}{2}$",
        "accepts": [
          "1/2",
          "0.5"
        ],
        "analysis": "$\\lim_{b\\to+\\infty}\\left[-\\frac{1}{2}e^{-2x}\\right]_0^b=\\lim_{b\\to+\\infty}\\left(-\\frac{1}{2}e^{-2b}+\\frac{1}{2}\\right)=\\frac{1}{2}$。"
      },
      {
        "id": "m-b-504",
        "chapter": "ch5",
        "topic": "对数定积分",
        "difficulty": 2,
        "bookTag": "第5章·典型例题",
        "stem": "计算定积分：$\\int_1^e \\frac{1}{x}\\,\\mathrm{d}x =$ ________。",
        "answerDisplay": "$1$",
        "accepts": [
          "1"
        ],
        "analysis": "$\\left[\\ln x\\right]_1^e=\\ln e-\\ln 1=1-0=1$。"
      },
      {
        "id": "m-b-505",
        "chapter": "ch5",
        "topic": "变限积分求导求值",
        "difficulty": 2,
        "bookTag": "第5章·高频考点",
        "stem": "设 $g(x)=\\int_1^{x^2} \\frac{\\ln t}{t}\\,\\mathrm{d}t$，则 $g'(e) =$ ________。",
        "answerDisplay": "$\\frac{4}{e}$",
        "accepts": [
          "4/e",
          "4e^(-1)"
        ],
        "analysis": "$g'(x)=\\frac{\\ln(x^2)}{x^2}\\cdot 2x=\\frac{4\\ln x}{x}$，代入 $x=e$ 得 $\\frac{4}{e}$。"
      },
      {
        "id": "m-b-601",
        "chapter": "ch6",
        "topic": "一阶初值特解",
        "difficulty": 1,
        "bookTag": "第6章·基础例题",
        "stem": "微分方程 $y'=2y$ 满足初值条件 $y(0)=3$ 的特解在 $x=1$ 处的值 $y(1) =$ ________。",
        "answerDisplay": "$3e^2$",
        "accepts": [
          "3e^2",
          "3*e^2",
          "3exp(2)"
        ],
        "analysis": "通解为 $y=Ce^{2x}$，由 $y(0)=3$ 得 $C=3$，故 $y=3e^{2x}$，$y(1)=3e^2$。"
      },
      {
        "id": "m-b-602",
        "chapter": "ch6",
        "topic": "特征方程求和",
        "difficulty": 1,
        "bookTag": "第6章·基础例题",
        "stem": "二阶齐次微分方程 $y''-5y'+6y=0$ 的两个特征根之和为 ________。",
        "answerDisplay": "$5$",
        "accepts": [
          "5"
        ],
        "analysis": "特征方程 $r^2-5r+6=0$，由韦达定理知两根之和 $r_1+r_2=5$（两根为 $2$ 和 $3$）。"
      },
      {
        "id": "m-b-603",
        "chapter": "ch6",
        "topic": "已知通解反求系数",
        "difficulty": 2,
        "bookTag": "第6章·典型例题",
        "stem": "若 $y=(C_1+C_2x)e^{-3x}$ 是方程 $y''+py'+qy=0$ 的通解，则 $p+q =$ ________。",
        "answerDisplay": "$15$",
        "accepts": [
          "15"
        ],
        "analysis": "特征根为二重根 $r=-3$，故特征方程为 $(r+3)^2=r^2+6r+9=0$，得 $p=6,\\ q=9$，故 $p+q=15$。"
      },
      {
        "id": "m-b-604",
        "chapter": "ch6",
        "topic": "二阶初值特解",
        "difficulty": 2,
        "bookTag": "第6章·典型例题",
        "stem": "微分方程 $y''+y=0$ 满足 $y(0)=1,\\ y'(0)=0$ 的特解在 $x=\\pi$ 处的值 $y(\\pi) =$ ________。",
        "answerDisplay": "$-1$",
        "accepts": [
          "-1"
        ],
        "analysis": "通解 $y=C_1\\cos x+C_2\\sin x$，代入初值得 $C_1=1,\\ C_2=0$，特解为 $y=\\cos x$，故 $y(\\pi)=-1$。"
      },
      {
        "id": "m-b-605",
        "chapter": "ch6",
        "topic": "可分离变量求值",
        "difficulty": 2,
        "bookTag": "第6章·典型例题",
        "stem": "方程 $xy'=y$ 满足 $y(1)=2$ 的特解在 $x=5$ 处的值 $y(5) =$ ________。",
        "answerDisplay": "$10$",
        "accepts": [
          "10"
        ],
        "analysis": "分离变量 $\\frac{\\mathrm{d}y}{y}=\\frac{\\mathrm{d}x}{x}$，积分得 $y=Cx$，代入 $y(1)=2$ 得 $y=2x$，故 $y(5)=10$。"
      }
    ],
    "calc": [
      {
        "id": "m-c-101",
        "chapter": "ch1",
        "topic": "等价无穷小极限",
        "difficulty": 1,
        "bookTag": "第1章·例题原型",
        "stem": "求极限：$$\\lim_{x\\to 0}\\frac{e^{2x}-1-\\sin x}{\\ln(1+3x)}$$",
        "finalAnswer": "$\\frac{1}{3}$",
        "steps": [
          {
            "title": "拆项判断型别",
            "content": "代入 $x=0$ 得 $\\frac{0}{0}$ 型，拆成两项分式：$\\lim_{x\\to 0}\\left(\\frac{e^{2x}-1}{\\ln(1+3x)}-\\frac{\\sin x}{\\ln(1+3x)}\\right)$。",
            "points": 3
          },
          {
            "title": "分别使用等价无穷小",
            "content": "当 $x\\to 0$ 时，$e^{2x}-1\\sim 2x$，$\\sin x\\sim x$，$\\ln(1+3x)\\sim 3x$。",
            "points": 3
          },
          {
            "title": "合并得出结果",
            "content": "原式 $=\\frac{2}{3}-\\frac{1}{3}=\\frac{1}{3}$。",
            "points": 2
          }
        ],
        "analysisNote": "拆项后两项各自极限均存在才能拆分，切忌直接对分子的减法盲目代换。"
      },
      {
        "id": "m-c-102",
        "chapter": "ch1",
        "topic": "重要极限 1^∞",
        "difficulty": 2,
        "bookTag": "第1章·高频大题",
        "stem": "求极限：$$\\lim_{x\\to\\infty}\\left(\\frac{x+2}{x-1}\\right)^{2x}$$",
        "finalAnswer": "$e^6$",
        "steps": [
          {
            "title": "改写底数为 $1+$ 无穷小",
            "content": "$\\frac{x+2}{x-1}=1+\\frac{3}{x-1}$，属于 $1^\\infty$ 型未定式。",
            "points": 3
          },
          {
            "title": "凑第二重要极限标准形式",
            "content": "原式 $=\\lim_{x\\to\\infty}\\left[\\left(1+\\frac{3}{x-1}\\right)^{\\frac{x-1}{3}}\\right]^{\\frac{6x}{x-1}}$。",
            "points": 3
          },
          {
            "title": "分别取极限得答案",
            "content": "因 $\\lim_{x\\to\\infty}\\frac{6x}{x-1}=6$，故原式 $=e^6$。",
            "points": 2
          }
        ],
        "analysisNote": "通用速算校验：$e^{\\lim u(x)v(x)}=e^{\\lim \\frac{3}{x-1}\\cdot 2x}=e^6$。"
      },
      {
        "id": "m-c-103",
        "chapter": "ch1",
        "topic": "含参分段连续",
        "difficulty": 2,
        "bookTag": "第1章·例题原型",
        "stem": "确定常数 $a, b$ 的值，使函数 $$f(x)=\\begin{cases} ax+1, & x<1 \\\\ 3, & x=1 \\\\ bx^2+x, & x>1 \\end{cases}$$ 在 $x=1$ 处连续。",
        "finalAnswer": "$a=2,\\ b=2$",
        "steps": [
          {
            "title": "计算左极限",
            "content": "$\\lim_{x\\to 1^-}f(x)=\\lim_{x\\to 1^-}(ax+1)=a+1$。",
            "points": 3
          },
          {
            "title": "计算右极限",
            "content": "$\\lim_{x\\to 1^+}f(x)=\\lim_{x\\to 1^+}(bx^2+x)=b+1$。",
            "points": 3
          },
          {
            "title": "利用连续充要条件求解",
            "content": "由左极限 $=$ 右极限 $=f(1)=3$，得 $a+1=3$ 且 $b+1=3$，解得 $a=2,\\ b=2$。",
            "points": 2
          }
        ],
        "analysisNote": "分段点连续题必写清左极限、右极限与函数值三者相等。"
      },
      {
        "id": "m-c-104",
        "chapter": "ch1",
        "topic": "因式分解与根式有理化",
        "difficulty": 2,
        "bookTag": "第1章·典型例题",
        "stem": "求极限：$$\\lim_{x\\to 2}\\frac{x^2-4}{\\sqrt{x+2}-2}$$",
        "finalAnswer": "$16$",
        "steps": [
          {
            "title": "分母有理化",
            "content": "分子分母同乘 $\\sqrt{x+2}+2$，分母化为 $(x+2)-4=x-2$。",
            "points": 3
          },
          {
            "title": "分子因式分解并约分",
            "content": "分子 $x^2-4=(x-2)(x+2)$，约去零因子 $(x-2)$ 得 $(x+2)(\\sqrt{x+2}+2)$。",
            "points": 3
          },
          {
            "title": "代入求极限",
            "content": "代入 $x=2$ 得 $(2+2)(2+2)=4\\times 4=16$。",
            "points": 2
          }
        ],
        "analysisNote": "遇到 $\\frac{0}{0}$ 根式分式优先有理化消去零因子。"
      },
      {
        "id": "m-c-105",
        "chapter": "ch1",
        "topic": "无穷远根式差极限",
        "difficulty": 2,
        "bookTag": "第1章·典型例题",
        "stem": "求极限：$$\\lim_{x\\to+\\infty}\\left(\\sqrt{x^2+4x}-x\\right)$$",
        "finalAnswer": "$2$",
        "steps": [
          {
            "title": "分子有理化消去 $\\infty-\\infty$",
            "content": "原式 $=\\lim_{x\\to+\\infty}\\frac{(x^2+4x)-x^2}{\\sqrt{x^2+4x}+x}=\\lim_{x\\to+\\infty}\\frac{4x}{\\sqrt{x^2+4x}+x}$。",
            "points": 4
          },
          {
            "title": "分子分母同除 $x$（$x>0$）",
            "content": "原式 $=\\lim_{x\\to+\\infty}\\frac{4}{\\sqrt{1+\\frac{4}{x}}+1}$。",
            "points": 2
          },
          {
            "title": "得出结果",
            "content": "当 $x\\to+\\infty$ 时 $\\frac{4}{x}\\to 0$，故原式 $=\\frac{4}{1+1}=2$。",
            "points": 2
          }
        ],
        "analysisNote": "注意若题目是 $x\\to -\\infty$，提根号时必须带负号 $\\sqrt{x^2}=-x$。"
      },
      {
        "id": "m-c-201",
        "chapter": "ch2",
        "topic": "对数求导法",
        "difficulty": 2,
        "bookTag": "第2章·高频大题",
        "stem": "求幂指函数 $y=x^{\\sin x}\\ (x>0)$ 的导数 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$。",
        "finalAnswer": "$x^{\\sin x}\\left(\\cos x\\ln x+\\frac{\\sin x}{x}\\right)$",
        "steps": [
          {
            "title": "两边取自然对数",
            "content": "$\\ln y = \\sin x\\cdot\\ln x$。",
            "points": 2
          },
          {
            "title": "两边同时对 $x$ 求导",
            "content": "$\\frac{y'}{y} = \\cos x\\cdot\\ln x + \\sin x\\cdot\\frac{1}{x}$。",
            "points": 4
          },
          {
            "title": "回代 $y$ 得结果",
            "content": "$y' = x^{\\sin x}\\left(\\cos x\\ln x+\\frac{\\sin x}{x}\\right)$。",
            "points": 2
          }
        ],
        "analysisNote": "凡底数和指数都含 $x$ 的幂指函数，一律先取对数或写成 $e^{v\\ln u}$ 再求导。"
      },
      {
        "id": "m-c-202",
        "chapter": "ch2",
        "topic": "隐函数求导与切线",
        "difficulty": 2,
        "bookTag": "第2章·高频大题",
        "stem": "求由方程 $x^3+y^3-3xy=0$ 确定的隐函数在点 $\\left(\\frac{3}{2},\\frac{3}{2}\\right)$ 处的切线方程。",
        "finalAnswer": "$x+y=3$",
        "steps": [
          {
            "title": "方程两边对 $x$ 求导",
            "content": "$3x^2+3y^2y'-3(y+xy')=0$，整理得 $(y^2-x)y'=y-x^2$。",
            "points": 4
          },
          {
            "title": "代入切点求斜率",
            "content": "代入 $x=y=\\frac{3}{2}$：$y'=\\frac{\\frac{3}{2}-\\frac{9}{4}}{\\frac{9}{4}-\\frac{3}{2}}=-1$。",
            "points": 2
          },
          {
            "title": "写出切线点斜式并化简",
            "content": "$y-\\frac{3}{2}=-1\\left(x-\\frac{3}{2}\\right)$，即 $x+y=3$。",
            "points": 2
          }
        ],
        "analysisNote": "乘积项 $3xy$ 求导时极易漏括号或漏 $y'$。"
      },
      {
        "id": "m-c-203",
        "chapter": "ch2",
        "topic": "参数方程二阶导",
        "difficulty": 3,
        "bookTag": "第2章·高频大题",
        "stem": "设参数方程 $\\begin{cases} x=a(t-\\sin t) \\\\ y=a(1-\\cos t) \\end{cases}\\ (a>0)$，求 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$ 及 $\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2}$。",
        "finalAnswer": "$\\frac{\\mathrm{d}y}{\\mathrm{d}x}=\\cot\\frac{t}{2},\\quad \\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2}=-\\frac{1}{4a\\sin^4(t/2)}$",
        "steps": [
          {
            "title": "计算一阶导数 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$",
            "content": "$x'(t)=a(1-\\cos t),\\ y'(t)=a\\sin t$，故 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}=\\frac{\\sin t}{1-\\cos t}=\\cot\\frac{t}{2}$。",
            "points": 3
          },
          {
            "title": "对一阶导再对 $t$ 求导",
            "content": "$\\frac{\\mathrm{d}}{\\mathrm{d}t}\\left(\\cot\\frac{t}{2}\\right)=-\\frac{1}{2\\sin^2(t/2)}$。",
            "points": 2
          },
          {
            "title": "除以 $x'(t)$ 得二阶导",
            "content": "$\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2}=\\frac{-\\frac{1}{2\\sin^2(t/2)}}{a(1-\\cos t)}=\\frac{-\\frac{1}{2\\sin^2(t/2)}}{2a\\sin^2(t/2)}=-\\frac{1}{4a\\sin^4(t/2)}$。",
            "points": 3
          }
        ],
        "analysisNote": "二阶导千万记住分母还要再除一次 $x'(t)$！"
      },
      {
        "id": "m-c-204",
        "chapter": "ch2",
        "topic": "分段函数可导求参",
        "difficulty": 2,
        "bookTag": "第2章·典型例题",
        "stem": "设 $f(x)=\\begin{cases} x^2, & x\\le 1 \\\\ ax+b, & x>1 \\end{cases}$ 在 $x=1$ 处可导，求常数 $a, b$。",
        "finalAnswer": "$a=2,\\ b=-1$",
        "steps": [
          {
            "title": "可导必连续",
            "content": "$\\lim_{x\\to 1^+}f(x)=a+b=f(1)=1$，得 $a+b=1$。",
            "points": 3
          },
          {
            "title": "求左、右导数",
            "content": "$f'_-(1)=\\lim_{x\\to 1^-}\\frac{x^2-1}{x-1}=2$；$f'_+(1)=\\lim_{x\\to 1^+}\\frac{(ax+b)-1}{x-1}=a$。",
            "points": 3
          },
          {
            "title": "联立求解",
            "content": "由 $f'_-(1)=f'_+(1)$ 得 $a=2$，代回 $a+b=1$ 得 $b=-1$。",
            "points": 2
          }
        ],
        "analysisNote": "分段点讨论可导性固定两步：先连续，再左右导数相等。"
      },
      {
        "id": "m-c-205",
        "chapter": "ch2",
        "topic": "复合求导与微分",
        "difficulty": 2,
        "bookTag": "第2章·例题原型",
        "stem": "设 $y=\\ln\\left(x+\\sqrt{x^2+1}\\right)$，求 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$ 并化简。",
        "finalAnswer": "$\\frac{1}{\\sqrt{x^2+1}}$",
        "steps": [
          {
            "title": "套用对数与根式链式法则",
            "content": "$y'=\\frac{1}{x+\\sqrt{x^2+1}}\\cdot\\left(1+\\frac{2x}{2\\sqrt{x^2+1}}\\right)$。",
            "points": 4
          },
          {
            "title": "通分括号内表达式",
            "content": "$1+\\frac{x}{\\sqrt{x^2+1}}=\\frac{\\sqrt{x^2+1}+x}{\\sqrt{x^2+1}}$。",
            "points": 2
          },
          {
            "title": "约分化简得经典结果",
            "content": "约去 $x+\\sqrt{x^2+1}$ 得 $y'=\\frac{1}{\\sqrt{x^2+1}}$。",
            "points": 2
          }
        ],
        "analysisNote": "记住这个经典导数，不定积分里 $\\int\\frac{\\mathrm{d}x}{\\sqrt{x^2+1}}=\\ln(x+\\sqrt{x^2+1})+C$ 会直接用到！"
      },
      {
        "id": "m-c-301",
        "chapter": "ch3",
        "topic": "0^0 与 1^∞ 洛必达",
        "difficulty": 3,
        "bookTag": "第3章·高频大题",
        "stem": "求极限：$$\\lim_{x\\to 0}\\left(\\frac{\\sin x}{x}\\right)^{\\frac{1}{x^2}}$$",
        "finalAnswer": "$e^{-\\frac{1}{6}}$",
        "steps": [
          {
            "title": "取对数转化为 $\\frac{0}{0}$ 型",
            "content": "设 $L=\\lim_{x\\to 0}\\frac{\\ln(\\frac{\\sin x}{x})}{x^2}$。",
            "points": 2
          },
          {
            "title": "使用洛必达法则或等价代换",
            "content": "$\\ln\\left(1+\\frac{\\sin x-x}{x}\\right)\\sim\\frac{\\sin x-x}{x}$，故 $L=\\lim_{x\\to 0}\\frac{\\sin x-x}{x^3}$。",
            "points": 3
          },
          {
            "title": "再次洛必达并还原指数",
            "content": "$L=\\lim_{x\\to 0}\\frac{\\cos x-1}{3x^2}=\\lim_{x\\to 0}\\frac{-\\frac{1}{2}x^2}{3x^2}=-\\frac{1}{6}$，故原式 $=e^{-1/6}$。",
            "points": 3
          }
        ],
        "analysisNote": "幂指型极限先算指数极限 $L$，最后千万别忘了答 $e^L$ 而不是 $L$。"
      },
      {
        "id": "m-c-302",
        "chapter": "ch3",
        "topic": "单调区间与极值",
        "difficulty": 2,
        "bookTag": "第3章·必考大题",
        "stem": "求函数 $f(x)=x^3-3x^2-9x+5$ 的单调区间和极值。",
        "finalAnswer": "增区间 $(-\\infty,-1),(3,+\\infty)$；减区间 $(-1,3)$；极大值 $10$，极小值 $-22$",
        "steps": [
          {
            "title": "求导并找驻点",
            "content": "$f'(x)=3x^2-6x-9=3(x+1)(x-3)$，令 $f'(x)=0$ 得 $x_1=-1,\\ x_2=3$。",
            "points": 3
          },
          {
            "title": "列表分析导数符号",
            "content": "$(-\\infty,-1)$ 上 $f'>0$ 单增；$(-1,3)$ 上 $f'<0$ 单减；$(3,+\\infty)$ 上 $f'>0$ 单增。",
            "points": 3
          },
          {
            "title": "计算极值",
            "content": "极大值 $f(-1)=-1-3+9+5=10$；极小值 $f(3)=27-27-27+5=-22$。",
            "points": 2
          }
        ],
        "analysisNote": "作答单调区间时用逗号/“和”隔开，不要用并集符号 $\\cup$ 连接两个单调增区间。"
      },
      {
        "id": "m-c-303",
        "chapter": "ch3",
        "topic": "凹凸性与拐点",
        "difficulty": 2,
        "bookTag": "第3章·高频大题",
        "stem": "求曲线 $y=\\frac{1}{4}x^4-\\frac{3}{2}x^2+2$ 的凹凸区间与拐点。",
        "finalAnswer": "凹：$(-\\infty,-1),(1,+\\infty)$；凸：$(-1,1)$；拐点 $(-1,\\frac{3}{4}),(1,\\frac{3}{4})$",
        "steps": [
          {
            "title": "求一阶与二阶导数",
            "content": "$y'=x^3-3x$，$y''=3x^2-3=3(x+1)(x-1)$。",
            "points": 3
          },
          {
            "title": "分析 $y''$ 符号确定凹凸区间",
            "content": "$y''>0$ 在 $(-\\infty,-1)$ 与 $(1,+\\infty)$ 上凹（下凸）；$y''<0$ 在 $(-1,1)$ 上凸（上凸）。",
            "points": 3
          },
          {
            "title": "写出拐点坐标",
            "content": "因 $x=\\pm 1$ 两侧 $y''$ 均异号，且 $y(\\pm 1)=\\frac{1}{4}-\\frac{3}{2}+2=\\frac{3}{4}$，故拐点为 $(-1,\\frac{3}{4})$ 和 $(1,\\frac{3}{4})$。",
            "points": 2
          }
        ],
        "analysisNote": "拐点必须写成二维坐标 $(x_0, y_0)$，只写 $x_0$ 会扣分。"
      },
      {
        "id": "m-c-304",
        "chapter": "ch3",
        "topic": "泰勒公式求极限",
        "difficulty": 3,
        "bookTag": "第3章·进阶例题",
        "stem": "用麦克劳林公式（或洛必达法则）求极限：$$\\lim_{x\\to 0}\\frac{\\cos x - e^{-\\frac{x^2}{2}}}{x^4}$$",
        "finalAnswer": "$-\\frac{1}{12}$",
        "steps": [
          {
            "title": "展开 $\\cos x$ 到 $x^4$ 项",
            "content": "$\\cos x = 1 - \\frac{x^2}{2} + \\frac{x^4}{24} + o(x^4)$。",
            "points": 3
          },
          {
            "title": "展开 $e^{-x^2/2}$ 到 $x^4$ 项",
            "content": "$e^{-x^2/2} = 1 - \\frac{x^2}{2} + \\frac{1}{2}\\left(-\\frac{x^2}{2}\\right)^2 + o(x^4) = 1 - \\frac{x^2}{2} + \\frac{x^4}{8} + o(x^4)$。",
            "points": 3
          },
          {
            "title": "相减并除以 $x^4$",
            "content": "分子 $=\\left(\\frac{1}{24}-\\frac{1}{8}\\right)x^4+o(x^4)=-\\frac{1}{12}x^4+o(x^4)$，故原极限 $=-\\frac{1}{12}$。",
            "points": 2
          }
        ],
        "analysisNote": "分母是 $x^4$，分子相减时只需展开到 $x^4$ 项，比连用 4 次洛必达快且不易算错！"
      },
      {
        "id": "m-c-305",
        "chapter": "ch3",
        "topic": "曲线全部渐近线",
        "difficulty": 2,
        "bookTag": "第3章·典型例题",
        "stem": "求曲线 $y=\\frac{x^2+1}{x-1}$ 的所有渐近线方程。",
        "finalAnswer": "铅直：$x=1$；斜渐近线：$y=x+1$",
        "steps": [
          {
            "title": "求铅直渐近线",
            "content": "$\\lim_{x\\to 1}\\frac{x^2+1}{x-1}=\\infty$，故铅直渐近线为 $x=1$。",
            "points": 2
          },
          {
            "title": "检查水平渐近线",
            "content": "$\\lim_{x\\to\\infty}\\frac{x^2+1}{x-1}=\\infty$，故无水平渐近线。",
            "points": 2
          },
          {
            "title": "求斜渐近线 $y=kx+b$",
            "content": "$k=\\lim_{x\\to\\infty}\\frac{x^2+1}{x(x-1)}=1$；$b=\\lim_{x\\to\\infty}\\left(\\frac{x^2+1}{x-1}-x\\right)=\\lim_{x\\to\\infty}\\frac{x+1}{x-1}=1$，故斜渐近线为 $y=x+1$。",
            "points": 4
          }
        ],
        "analysisNote": "多项式长除法：$\\frac{x^2+1}{x-1}=(x+1)+\\frac{2}{x-1}$，一眼看出斜渐近线 $y=x+1$。"
      },
      {
        "id": "m-c-401",
        "chapter": "ch4",
        "topic": "分部积分法",
        "difficulty": 2,
        "bookTag": "第4章·必考大题",
        "stem": "计算不定积分：$$\\int x e^{2x}\\,\\mathrm{d}x$$",
        "finalAnswer": "$\\frac{1}{2}x e^{2x} - \\frac{1}{4}e^{2x} + C$",
        "steps": [
          {
            "title": "凑微分选 $u,\\ \\mathrm{d}v$",
            "content": "原式 $=\\frac{1}{2}\\int x\\,\\mathrm{d}(e^{2x})$。",
            "points": 3
          },
          {
            "title": "套用分部积分公式",
            "content": "$=\\frac{1}{2}x e^{2x} - \\frac{1}{2}\\int e^{2x}\\,\\mathrm{d}x$。",
            "points": 3
          },
          {
            "title": "完成积分并加 $+C$",
            "content": "$=\\frac{1}{2}x e^{2x} - \\frac{1}{4}e^{2x} + C$。",
            "points": 2
          }
        ],
        "analysisNote": "可逆向求导自检：$\\left(\\frac{1}{2}xe^{2x}-\\frac{1}{4}e^{2x}\\right)'=\\frac{1}{2}e^{2x}+xe^{2x}-\\frac{1}{2}e^{2x}=xe^{2x}$。"
      },
      {
        "id": "m-c-402",
        "chapter": "ch4",
        "topic": "分部积分含反三角",
        "difficulty": 2,
        "bookTag": "第4章·高频大题",
        "stem": "计算不定积分：$$\\int \\arctan x\\,\\mathrm{d}x$$",
        "finalAnswer": "$x\\arctan x - \\frac{1}{2}\\ln(1+x^2) + C$",
        "steps": [
          {
            "title": "直接套用分部积分",
            "content": "取 $u=\\arctan x,\\ \\mathrm{d}v=\\mathrm{d}x$，得 $x\\arctan x - \\int\\frac{x}{1+x^2}\\mathrm{d}x$。",
            "points": 4
          },
          {
            "title": "剩余项凑微分",
            "content": "$\\int\\frac{x}{1+x^2}\\mathrm{d}x=\\frac{1}{2}\\int\\frac{\\mathrm{d}(1+x^2)}{1+x^2}=\\frac{1}{2}\\ln(1+x^2)+C$。",
            "points": 2
          },
          {
            "title": "合并并写 $+C$",
            "content": "原式 $=x\\arctan x - \\frac{1}{2}\\ln(1+x^2) + C$。",
            "points": 2
          }
        ],
        "analysisNote": "$\\int\\ln x\\mathrm{d}x$、$\\int\\arctan x\\mathrm{d}x$、$\\int\\arcsin x\\mathrm{d}x$ 全部是直接“强行分部”。"
      },
      {
        "id": "m-c-403",
        "chapter": "ch4",
        "topic": "第二类三角换元",
        "difficulty": 3,
        "bookTag": "第4章·典型例题",
        "stem": "计算不定积分：$$\\int \\frac{1}{x^2\\sqrt{x^2+1}}\\,\\mathrm{d}x\\ (x>0)$$",
        "finalAnswer": "$-\\frac{\\sqrt{x^2+1}}{x}+C$",
        "steps": [
          {
            "title": "作三角代换",
            "content": "令 $x=\\tan t\\ (0<t<\\frac{\\pi}{2})$，则 $\\mathrm{d}x=\\sec^2 t\\mathrm{d}t$，$\\sqrt{x^2+1}=\\sec t$。",
            "points": 3
          },
          {
            "title": "代入并化简积分",
            "content": "原式 $=\\int\\frac{\\sec^2 t}{\\tan^2 t\\sec t}\\mathrm{d}t=\\int\\frac{\\cos t}{\\sin^2 t}\\mathrm{d}t=\\int\\frac{\\mathrm{d}(\\sin t)}{\\sin^2 t}=-\\frac{1}{\\sin t}+C$。",
            "points": 3
          },
          {
            "title": "画直角三角形回代 $x$",
            "content": "因 $\\tan t=x$，故 $\\sin t=\\frac{x}{\\sqrt{x^2+1}}$，得 $-\\frac{\\sqrt{x^2+1}}{x}+C$。",
            "points": 2
          }
        ],
        "analysisNote": "也可使用倒代换 $x=1/t$，计算更简洁！"
      },
      {
        "id": "m-c-404",
        "chapter": "ch4",
        "topic": "有理分式拆分",
        "difficulty": 2,
        "bookTag": "第4章·高频大题",
        "stem": "计算不定积分：$$\\int \\frac{1}{x^2-3x+2}\\,\\mathrm{d}x$$",
        "finalAnswer": "$\\ln\\left|\\frac{x-2}{x-1}\\right|+C$",
        "steps": [
          {
            "title": "部分分式裂项",
            "content": "$\\frac{1}{(x-1)(x-2)}=\\frac{1}{x-2}-\\frac{1}{x-1}$。",
            "points": 4
          },
          {
            "title": "逐项积分",
            "content": "$\\int\\left(\\frac{1}{x-2}-\\frac{1}{x-1}\\right)\\mathrm{d}x=\\ln|x-2|-\\ln|x-1|+C$。",
            "points": 2
          },
          {
            "title": "合并对数并加绝对值",
            "content": "$=\\ln\\left|\\frac{x-2}{x-1}\\right|+C$。",
            "points": 2
          }
        ],
        "analysisNote": "不确定裂项符号时通分回算一遍分子即可，绝对值符号不能丢。"
      },
      {
        "id": "m-c-405",
        "chapter": "ch4",
        "topic": "循环分部积分",
        "difficulty": 3,
        "bookTag": "第4章·经典例题",
        "stem": "计算不定积分：$$\\int e^x \\sin x\\,\\mathrm{d}x$$",
        "finalAnswer": "$\\frac{1}{2}e^x(\\sin x - \\cos x) + C$",
        "steps": [
          {
            "title": "第一次分部积分",
            "content": "记 $I=\\int e^x\\sin x\\mathrm{d}x=\\int\\sin x\\mathrm{d}(e^x)=e^x\\sin x-\\int e^x\\cos x\\mathrm{d}x$。",
            "points": 3
          },
          {
            "title": "第二次分部积分出现循环项",
            "content": "再对 $\\int e^x\\cos x\\mathrm{d}x=e^x\\cos x+I$，代回得 $I=e^x\\sin x-e^x\\cos x-I$。",
            "points": 3
          },
          {
            "title": "移项求解 $I$ 并加 $+C$",
            "content": "$2I=e^x(\\sin x-\\cos x)$，故 $I=\\frac{1}{2}e^x(\\sin x-\\cos x)+C$。",
            "points": 2
          }
        ],
        "analysisNote": "两次分部务必保持同一种凑法（都凑 $e^x$），不然会白白抵消回到原点。"
      },
      {
        "id": "m-c-501",
        "chapter": "ch5",
        "topic": "定积分分部",
        "difficulty": 2,
        "bookTag": "第5章·高频大题",
        "stem": "计算定积分：$$\\int_1^e x\\ln x\\,\\mathrm{d}x$$",
        "finalAnswer": "$\\frac{e^2+1}{4}$",
        "steps": [
          {
            "title": "凑微分分部积分",
            "content": "原式 $=\\frac{1}{2}\\int_1^e \\ln x\\,\\mathrm{d}(x^2)=\\left[\\frac{1}{2}x^2\\ln x\\right]_1^e - \\frac{1}{2}\\int_1^e x^2\\cdot\\frac{1}{x}\\mathrm{d}x$。",
            "points": 4
          },
          {
            "title": "计算剩余积分",
            "content": "前项 $=\\frac{1}{2}e^2-0=\\frac{e^2}{2}$；后项 $=\\frac{1}{2}\\left[\\frac{x^2}{2}\\right]_1^e=\\frac{e^2-1}{4}$。",
            "points": 2
          },
          {
            "title": "相减化简",
            "content": "原式 $=\\frac{e^2}{2}-\\frac{e^2-1}{4}=\\frac{e^2+1}{4}$。",
            "points": 2
          }
        ],
        "analysisNote": "定积分分部时上下限随时带入结算，能显著减少代数混乱。"
      },
      {
        "id": "m-c-502",
        "chapter": "ch5",
        "topic": "定积分换元（换元换限）",
        "difficulty": 2,
        "bookTag": "第5章·典型例题",
        "stem": "计算定积分：$$\\int_0^1 \\sqrt{1-x^2}\\,\\mathrm{d}x$$",
        "finalAnswer": "$\\frac{\\pi}{4}$",
        "steps": [
          {
            "title": "三角换元并同步换限",
            "content": "令 $x=\\sin t$，$\\mathrm{d}x=\\cos t\\mathrm{d}t$。当 $x=0$ 时 $t=0$；当 $x=1$ 时 $t=\\frac{\\pi}{2}$。",
            "points": 3
          },
          {
            "title": "降幂化简被积函数",
            "content": "原式 $=\\int_0^{\\pi/2}\\cos^2 t\\,\\mathrm{d}t=\\int_0^{\\pi/2}\\frac{1+\\cos 2t}{2}\\,\\mathrm{d}t$。",
            "points": 3
          },
          {
            "title": "代入上下限得结果",
            "content": "$=\\left[\\frac{t}{2}+\\frac{\\sin 2t}{4}\\right]_0^{\\pi/2}=\\frac{\\pi}{4}$。",
            "points": 2
          }
        ],
        "analysisNote": "几何意义秒验：半径为 $1$ 的四分之一圆面积 $=\\frac{\\pi}{4}$。"
      },
      {
        "id": "m-c-503",
        "chapter": "ch5",
        "topic": "变限积分配洛必达",
        "difficulty": 2,
        "bookTag": "第5章·必考大题",
        "stem": "求极限：$$\\lim_{x\\to 0}\\frac{\\int_0^x \\sin(t^2)\\,\\mathrm{d}t}{x^3}$$",
        "finalAnswer": "$\\frac{1}{3}$",
        "steps": [
          {
            "title": "判定型别并应用洛必达",
            "content": "为 $\\frac{0}{0}$ 型，分子分母同时求导（用变限积分求导公式）：$\\lim_{x\\to 0}\\frac{\\sin(x^2)}{3x^2}$。",
            "points": 4
          },
          {
            "title": "等价无穷小化简",
            "content": "当 $x\\to 0$ 时 $\\sin(x^2)\\sim x^2$。",
            "points": 2
          },
          {
            "title": "计算最终极限",
            "content": "原式 $=\\lim_{x\\to 0}\\frac{x^2}{3x^2}=\\frac{1}{3}$。",
            "points": 2
          }
        ],
        "analysisNote": "遇到积分号在分子里的 $\\frac{0}{0}$ 极限，直接想到洛必达+变限求导！"
      },
      {
        "id": "m-c-504",
        "chapter": "ch5",
        "topic": "对称区间奇偶性+定积分",
        "difficulty": 2,
        "bookTag": "第5章·典型例题",
        "stem": "计算定积分：$$\\int_{-1}^{1} \\left(x^5 e^{x^2} + 3x^2 + 1\\right)\\,\\mathrm{d}x$$",
        "finalAnswer": "$4$",
        "steps": [
          {
            "title": "利用奇函数在对称区间积分为 $0$",
            "content": "$x^5 e^{x^2}$ 是奇函数，故 $\\int_{-1}^1 x^5 e^{x^2}\\mathrm{d}x = 0$。",
            "points": 3
          },
          {
            "title": "利用偶函数折半倍增",
            "content": "原式 $=2\\int_0^1 (3x^2+1)\\mathrm{d}x$。",
            "points": 2
          },
          {
            "title": "牛顿-莱布尼茨求值",
            "content": "$=2\\left[x^3+x\\right]_0^1=2(1+1)=4$。",
            "points": 3
          }
        ],
        "analysisNote": "看到 $[-a,a]$ 对称区间，第一反应永远是先拆奇偶！"
      },
      {
        "id": "m-c-505",
        "chapter": "ch5",
        "topic": "反常积分计算",
        "difficulty": 2,
        "bookTag": "第5章·高频考点",
        "stem": "判定并计算反常积分：$$\\int_0^{+\\infty} \\frac{1}{1+x^2}\\,\\mathrm{d}x$$",
        "finalAnswer": "收敛，值为 $\\frac{\\pi}{2}$",
        "steps": [
          {
            "title": "写成有限区间积分的极限",
            "content": "$\\int_0^{+\\infty}\\frac{1}{1+x^2}\\mathrm{d}x=\\lim_{b\\to+\\infty}\\int_0^b\\frac{1}{1+x^2}\\mathrm{d}x$。",
            "points": 3
          },
          {
            "title": "求原函数并代限",
            "content": "$=\\lim_{b\\to+\\infty}\\left[\\arctan x\\right]_0^b=\\lim_{b\\to+\\infty}(\\arctan b-0)$。",
            "points": 3
          },
          {
            "title": "给出敛散性与数值",
            "content": "因为 $\\lim_{b\\to+\\infty}\\arctan b=\\frac{\\pi}{2}$ 存在，故积分收敛，值为 $\\frac{\\pi}{2}$。",
            "points": 2
          }
        ],
        "analysisNote": "考试中反常积分一定要写 $\\lim_{b\\to+\\infty}$ 极限步骤，不要直接把 $+\\infty$ 当普通数代入。"
      },
      {
        "id": "m-c-601",
        "chapter": "ch6",
        "topic": "一阶线性微分方程",
        "difficulty": 2,
        "bookTag": "第6章·必考大题",
        "stem": "求一阶线性微分方程 $y' + \\frac{1}{x}y = \\frac{\\sin x}{x}\\ (x>0)$ 的通解。",
        "finalAnswer": "$y = \\frac{-\\cos x + C}{x}$",
        "steps": [
          {
            "title": "识别 $P(x),\\ Q(x)$ 并算积分因子",
            "content": "$P(x)=\\frac{1}{x},\\ Q(x)=\\frac{\\sin x}{x}$，故 $\\int P(x)\\mathrm{d}x=\\ln x$，$e^{\\int P\\mathrm{d}x}=x$。",
            "points": 3
          },
          {
            "title": "代入一阶线性通解公式",
            "content": "$y=\\frac{1}{x}\\left(\\int \\frac{\\sin x}{x}\\cdot x\\,\\mathrm{d}x + C\\right)=\\frac{1}{x}\\left(\\int\\sin x\\,\\mathrm{d}x+C\\right)$。",
            "points": 3
          },
          {
            "title": "求出积分得通解",
            "content": "$y=\\frac{-\\cos x + C}{x}$。",
            "points": 2
          }
        ],
        "analysisNote": "两侧同乘 $x$ 可一眼看出 $(xy)'=\\sin x$，积分更不易出错！"
      },
      {
        "id": "m-c-602",
        "chapter": "ch6",
        "topic": "可分离变量初值问题",
        "difficulty": 1,
        "bookTag": "第6章·基础大题",
        "stem": "求微分方程 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}=\\frac{x}{y}$ 满足初值条件 $y(0)=2$ 的特解。",
        "finalAnswer": "$y=\\sqrt{x^2+4}$",
        "steps": [
          {
            "title": "分离变量",
            "content": "$y\\,\\mathrm{d}y = x\\,\\mathrm{d}x$。",
            "points": 2
          },
          {
            "title": "两边积分得通解",
            "content": "$\\frac{1}{2}y^2=\\frac{1}{2}x^2+C_1 \\Rightarrow y^2-x^2=C$。",
            "points": 3
          },
          {
            "title": "代入初值并确定正负号",
            "content": "代入 $x=0,\\ y=2$ 得 $C=4$。因 $y(0)=2>0$，取正根得 $y=\\sqrt{x^2+4}$。",
            "points": 3
          }
        ],
        "analysisNote": "开平方写显式解时务必根据初值 $y(0)$ 的符号确定正负号！"
      },
      {
        "id": "m-c-603",
        "chapter": "ch6",
        "topic": "二阶齐次初值问题",
        "difficulty": 2,
        "bookTag": "第6章·必考大题",
        "stem": "求微分方程 $y''-2y'+y=0$ 满足 $y(0)=1,\\ y'(0)=2$ 的特解。",
        "finalAnswer": "$y=(1+x)e^x$",
        "steps": [
          {
            "title": "求特征根与通解",
            "content": "特征方程 $r^2-2r+1=(r-1)^2=0$，二重根 $r=1$，通解 $y=(C_1+C_2x)e^x$。",
            "points": 3
          },
          {
            "title": "求导并代入初值条件",
            "content": "$y'=(C_1+C_2+C_2x)e^x$。由 $y(0)=1$ 得 $C_1=1$；由 $y'(0)=2$ 得 $C_1+C_2=2 \\Rightarrow C_2=1$。",
            "points": 3
          },
          {
            "title": "回代写出特解",
            "content": "$y=(1+x)e^x$。",
            "points": 2
          }
        ],
        "analysisNote": "代回检验：$y(0)=1,\\ y'(x)=(2+x)e^x \\Rightarrow y'(0)=2$，正确。"
      },
      {
        "id": "m-c-604",
        "chapter": "ch6",
        "topic": "二阶常系数非齐次",
        "difficulty": 3,
        "bookTag": "第6章·高频大题",
        "stem": "求微分方程 $y''-3y'+2y=e^{3x}$ 的通解。",
        "finalAnswer": "$y=C_1 e^x + C_2 e^{2x} + \\frac{1}{2}e^{3x}$",
        "steps": [
          {
            "title": "求对应齐次方程通解",
            "content": "特征方程 $r^2-3r+2=0$ 得 $r_1=1,\\ r_2=2$，故 $Y=C_1e^x+C_2e^{2x}$。",
            "points": 3
          },
          {
            "title": "待定系数法求特解 $y^*$",
            "content": "因 $\\lambda=3$ 不是特征根，设 $y^*=Ae^{3x}$，代入得 $(9-9+2)Ae^{3x}=e^{3x} \\Rightarrow A=\\frac{1}{2}$。",
            "points": 3
          },
          {
            "title": "齐次通解加特解",
            "content": "通解为 $y=C_1e^x+C_2e^{2x}+\\frac{1}{2}e^{3x}$。",
            "points": 2
          }
        ],
        "analysisNote": "待定系数前务必先解特征方程，确认 $\\lambda$ 是不是特征根。"
      },
      {
        "id": "m-c-605",
        "chapter": "ch6",
        "topic": "齐次微分方程",
        "difficulty": 3,
        "bookTag": "第6章·典型例题",
        "stem": "求齐次微分方程 $x\\frac{\\mathrm{d}y}{\\mathrm{d}x}=y+x\\sin\\frac{y}{x}\\ (x>0)$ 的通解。",
        "finalAnswer": "$\\tan\\frac{y}{2x}=Cx$",
        "steps": [
          {
            "title": "令 $u=\\frac{y}{x}$ 换元",
            "content": "则 $y=ux$，$\\frac{\\mathrm{d}y}{\\mathrm{d}x}=u+x\\frac{\\mathrm{d}u}{\\mathrm{d}x}$。代入原方程得 $u+x\\frac{\\mathrm{d}u}{\\mathrm{d}x}=u+\\sin u$。",
            "points": 3
          },
          {
            "title": "分离变量积分",
            "content": "$\\frac{\\mathrm{d}u}{\\sin u}=\\frac{\\mathrm{d}x}{x}$，积分得 $\\ln\\left|\\tan\\frac{u}{2}\\right|=\\ln x+C_1 \\Rightarrow \\tan\\frac{u}{2}=Cx$。",
            "points": 3
          },
          {
            "title": "回代 $u=\\frac{y}{x}$",
            "content": "得通解 $\\tan\\frac{y}{2x}=Cx$（另有特解 $y=(2k+1)\\pi x,\\ k\\in\\mathbb{Z}$；若限定 $C\\neq 0$，则另有特解 $y=k\\pi x,\\ k\\in\\mathbb{Z}$）。",
            "points": 2
          }
        ],
        "analysisNote": "看到方程中只出现 $\\frac{y}{x}$ 的函数，果断令 $u=y/x$ 化为可分离变量方程。"
      }
    ],
    "proof": [
      {
        "id": "m-p-01",
        "chapter": "ch1",
        "topic": "零点定理证明",
        "difficulty": 2,
        "bookTag": "第1章·证明大题",
        "stem": "证明方程 $x^3 - 3x + 1 = 0$ 在区间 $(0, 1)$ 内至少有一个实根。",
        "finalAnswer": "由闭区间连续函数零点定理得证",
        "steps": [
          {
            "title": "构造辅助函数并说明连续性",
            "content": "令 $f(x)=x^3-3x+1$，它是初等函数，在闭区间 $[0,1]$ 上连续。",
            "points": 4
          },
          {
            "title": "计算区间端点函数值",
            "content": "$f(0)=1>0$，$f(1)=1-3+1=-1<0$，满足 $f(0)\\cdot f(1)<0$。",
            "points": 4
          },
          {
            "title": "引用零点定理得出结论",
            "content": "由零点定理，至少存在一点 $\\xi\\in(0,1)$ 使得 $f(\\xi)=0$，即方程在 $(0,1)$ 内至少有一个实根。",
            "points": 4
          }
        ],
        "analysisNote": "若题目再问“有且仅有”，只需补证 $f'(x)=3x^2-3<0$ 在 $(0,1)$ 严格单调减。"
      },
      {
        "id": "m-p-02",
        "chapter": "ch3",
        "topic": "罗尔定理辅助函数",
        "difficulty": 3,
        "bookTag": "第3章·必考证明",
        "stem": "设函数 $f(x)$ 在 $[0,1]$ 上连续，在 $(0,1)$ 内可导，且 $f(0)=0,\\ f(1)=1$。证明：存在 $\\xi\\in(0,1)$，使得 $f'(\\xi)=1$。",
        "finalAnswer": "构造函数 $F(x)=f(x)-x$ 用罗尔定理（或直接用拉格朗日定理）",
        "steps": [
          {
            "title": "说明定理适用条件",
            "content": "$f(x)$ 在闭区间 $[0,1]$ 上连续，在开区间 $(0,1)$ 内可导。",
            "points": 4
          },
          {
            "title": "应用拉格朗日中值定理（或构造 $F(x)=f(x)-x$）",
            "content": "存在 $\\xi\\in(0,1)$ 使得 $f'(\\xi)=\\frac{f(1)-f(0)}{1-0}=\\frac{1-0}{1}=1$。",
            "points": 5
          },
          {
            "title": "完整表述结论",
            "content": "故存在 $\\xi\\in(0,1)$，使得 $f'(\\xi)=1$。证毕。",
            "points": 3
          }
        ],
        "analysisNote": "证明“某点导数等于常数”最简洁用拉格朗日；如题目涉及 $f'(\\xi)+g(\\xi)f(\\xi)=0$ 则需用积分因子构造辅助函数再套罗尔定理。"
      },
      {
        "id": "m-p-03",
        "chapter": "ch3",
        "topic": "单调性证明不等式",
        "difficulty": 2,
        "bookTag": "第3章·高频证明",
        "stem": "证明不等式：当 $x>0$ 时，$\\ln(1+x) > x - \\frac{x^2}{2}$。",
        "finalAnswer": "构造 $f(x)=\\ln(1+x)-x+\\frac{x^2}{2}$，证 $f'(x)>0$ 且 $f(0)=0$",
        "steps": [
          {
            "title": "构造差函数并算端点值",
            "content": "令 $f(x)=\\ln(1+x)-x+\\frac{x^2}{2}\\ (x\\ge 0)$，则 $f(0)=0$。",
            "points": 4
          },
          {
            "title": "求导判断符号",
            "content": "$f'(x)=\\frac{1}{1+x}-1+x=\\frac{1-(1+x)+x(1+x)}{1+x}=\\frac{x^2}{1+x}$。当 $x>0$ 时 $f'(x)>0$。",
            "points": 5
          },
          {
            "title": "由严格单调性得证",
            "content": "$f(x)$ 在 $[0,+\\infty)$ 上严格单调递增，故当 $x>0$ 时 $f(x)>f(0)=0$，即 $\\ln(1+x)>x-\\frac{x^2}{2}$。",
            "points": 3
          }
        ],
        "analysisNote": "证明不等式万能三步曲：移项构造差函数 → 求导看正负 → 代入边界值 $f(0)=0$。"
      },
      {
        "id": "m-p-04",
        "chapter": "ch3",
        "topic": "实际最值应用题",
        "difficulty": 2,
        "bookTag": "第3章·应用大题",
        "stem": "用铁皮制作一个容积为 $V=16\\pi$（单位：立方分米）的**无盖**圆柱形水桶，问底面半径 $r$ 和高 $h$ 各取多少时用料最省？",
        "finalAnswer": "$r=2\\sqrt[3]{2},\\ h=2\\sqrt[3]{2}$（满足 $h=r$）",
        "steps": [
          {
            "title": "建立表面积目标函数",
            "content": "由 $\\pi r^2 h=16\\pi$ 得 $h=\\frac{16}{r^2}$。无盖水桶表面积 $S(r)=\\pi r^2+2\\pi rh=\\pi r^2+\\frac{32\\pi}{r}\\ (r>0)$。",
            "points": 4
          },
          {
            "title": "求导找唯一驻点",
            "content": "$S'(r)=2\\pi r-\\frac{32\\pi}{r^2}=0 \\Rightarrow r^3=16 \\Rightarrow r=2\\sqrt[3]{2}$。",
            "points": 4
          },
          {
            "title": "验证极小值即最小值并求 $h$",
            "content": "$S''(r)=2\\pi+\\frac{64\\pi}{r^3}>0$，唯一驻点必为最小值点。此时 $h=\\frac{16}{r^2}=r=2\\sqrt[3]{2}$。",
            "points": 4
          }
        ],
        "analysisNote": "注意题干是“无盖”还是“有盖”！无盖最省用料满足 $h=r$，有盖满足 $h=2r$。"
      },
      {
        "id": "m-p-05",
        "chapter": "ch3",
        "topic": "拉格朗日证明不等式",
        "difficulty": 3,
        "bookTag": "第3章·高频证明",
        "stem": "利用拉格朗日中值定理证明：当 $x>0$ 时，$\\frac{x}{1+x} < \\ln(1+x) < x$。",
        "finalAnswer": "对 $f(t)=\\ln(1+t)$ 在 $[0,x]$ 用拉格朗日中值定理得证",
        "steps": [
          {
            "title": "设函数并应用拉格朗日定理",
            "content": "令 $f(t)=\\ln(1+t)$，在 $[0,x]$ 上连续、$(0,x)$ 内可导。故 $\\exists\\xi\\in(0,x)$ 使 $\\ln(1+x)-\\ln 1=\\frac{1}{1+\\xi}(x-0)$。",
            "points": 5
          },
          {
            "title": "放缩分母 $1+\\xi$",
            "content": "因为 $0<\\xi<x$，所以 $1<1+\\xi<1+x$，取倒数得 $\\frac{1}{1+x}<\\frac{1}{1+\\xi}<1$。",
            "points": 4
          },
          {
            "title": "同乘 $x>0$ 得出双边不等式",
            "content": "两边同乘 $x>0$ 得 $\\frac{x}{1+x}<\\frac{x}{1+\\xi}=\\ln(1+x)<x$。证毕。",
            "points": 3
          }
        ],
        "analysisNote": "见到同函数的差值 $\\ln(1+x)-\\ln 1$，优先联想拉格朗日定理。"
      },
      {
        "id": "m-p-06",
        "chapter": "ch3",
        "topic": "罗尔定理带指数辅助函数",
        "difficulty": 3,
        "bookTag": "第3章·压轴证明",
        "stem": "设 $f(x)$ 在 $[0,1]$ 上连续，在 $(0,1)$ 内可导，且 $f(0)=f(1)=0$。证明：存在 $\\xi\\in(0,1)$，使得 $f'(\\xi)+f(\\xi)=0$。",
        "finalAnswer": "构造辅助函数 $F(x)=e^x f(x)$，套用罗尔定理得证",
        "steps": [
          {
            "title": "构造辅助函数",
            "content": "令 $F(x)=e^x f(x)$。由 $f(x)$ 与 $e^x$ 性质知 $F(x)$ 在 $[0,1]$ 连续，在 $(0,1)$ 可导。",
            "points": 4
          },
          {
            "title": "检验罗尔定理端点条件",
            "content": "$F(0)=e^0 f(0)=0$，$F(1)=e^1 f(1)=0$，故 $F(0)=F(1)$。",
            "points": 4
          },
          {
            "title": "应用罗尔定理并约去正因子",
            "content": "存在 $\\xi\\in(0,1)$ 使 $F'(\\xi)=e^\\xi[f'(\\xi)+f(\\xi)]=0$。因 $e^\\xi>0$，故 $f'(\\xi)+f(\\xi)=0$。",
            "points": 4
          }
        ],
        "analysisNote": "见到 $f'(\\xi)+k f(\\xi)=0$ 的证明，永远用积分因子法构造 $F(x)=e^{kx}f(x)$。"
      },
      {
        "id": "m-p-07",
        "chapter": "ch5",
        "topic": "平面面积与旋转体体积",
        "difficulty": 2,
        "bookTag": "第5章·必考应用",
        "stem": "求由抛物线 $y=x^2$ 与直线 $y=x$ 所围成的平面图形的面积 $S$ 及该图形绕 $x$ 轴旋转一周所得旋转体的体积 $V_x$。",
        "finalAnswer": "$S=\\frac{1}{6},\\quad V_x=\\frac{2\\pi}{15}$",
        "steps": [
          {
            "title": "求交点确定积分区间",
            "content": "联立 $x^2=x$ 得交点 $x=0$ 与 $x=1$。在 $[0,1]$ 上有 $x\\ge x^2$。",
            "points": 3
          },
          {
            "title": "计算平面图形面积 $S$",
            "content": "$S=\\int_0^1 (x-x^2)\\mathrm{d}x=\\left[\\frac{x^2}{2}-\\frac{x^3}{3}\\right]_0^1=\\frac{1}{2}-\\frac{1}{3}=\\frac{1}{6}$。",
            "points": 4
          },
          {
            "title": "计算绕 $x$ 轴旋转体体积 $V_x$",
            "content": "$V_x=\\pi\\int_0^1 \\left(x^2-(x^2)^2\\right)\\mathrm{d}x=\\pi\\left[\\frac{x^3}{3}-\\frac{x^5}{5}\\right]_0^1=\\pi\\left(\\frac{1}{3}-\\frac{1}{5}\\right)=\\frac{2\\pi}{15}$。",
            "points": 5
          }
        ],
        "analysisNote": "体积是“上平方减下平方”，切勿写成“（上减下）的平方”！"
      },
      {
        "id": "m-p-08",
        "chapter": "ch5",
        "topic": "绕 y 轴旋转体体积",
        "difficulty": 2,
        "bookTag": "第5章·高频应用",
        "stem": "求由曲线 $y=\\sqrt{x}$、$y=0$、$x=4$ 所围成的平面图形分别绕 $x$ 轴和 $y$ 轴旋转一周所得立体的体积 $V_x$ 和 $V_y$。",
        "finalAnswer": "$V_x=8\\pi,\\quad V_y=\\frac{128\\pi}{5}$",
        "steps": [
          {
            "title": "计算绕 $x$ 轴体积 $V_x$",
            "content": "$V_x=\\pi\\int_0^4 (\\sqrt{x})^2\\mathrm{d}x=\\pi\\int_0^4 x\\,\\mathrm{d}x=\\pi\\left[\\frac{x^2}{2}\\right]_0^4=8\\pi$。",
            "points": 5
          },
          {
            "title": "计算绕 $y$ 轴体积 $V_y$（圆盘减或柱壳法）",
            "content": "用柱壳法：$V_y=2\\pi\\int_0^4 x\\sqrt{x}\\,\\mathrm{d}x=2\\pi\\int_0^4 x^{3/2}\\mathrm{d}x$。",
            "points": 4
          },
          {
            "title": "代入上下限求解",
            "content": "$V_y=2\\pi\\left[\\frac{2}{5}x^{5/2}\\right]_0^4=\\frac{4\\pi}{5}\\cdot 32=\\frac{128\\pi}{5}$。",
            "points": 3
          }
        ],
        "analysisNote": "绕 $y$ 轴用圆盘法校验：$V_y=\\pi\\int_0^2 (4^2-y^4)\\mathrm{d}y=\\pi(32-\\frac{32}{5})=\\frac{128\\pi}{5}$，一致！"
      },
      {
        "id": "m-p-09",
        "chapter": "ch5",
        "topic": "平面面积与切线综合",
        "difficulty": 2,
        "bookTag": "第5章·综合应用",
        "stem": "求曲线 $y=x^2$ 与直线 $y=2x+3$ 所围成平面图形的面积。",
        "finalAnswer": "$\\frac{32}{3}$",
        "steps": [
          {
            "title": "求曲线与直线交点",
            "content": "解 $x^2=2x+3 \\Rightarrow (x-3)(x+1)=0$，交点横坐标为 $x=-1$ 和 $x=3$。",
            "points": 4
          },
          {
            "title": "列定积分面积式",
            "content": "在 $[-1,3]$ 上直线位于抛物线上方，故 $S=\\int_{-1}^3 (2x+3-x^2)\\mathrm{d}x$。",
            "points": 4
          },
          {
            "title": "牛顿-莱布尼茨计算",
            "content": "$S=\\left[x^2+3x-\\frac{x^3}{3}\\right]_{-1}^3=(9+9-9)-\\left(1-3+\\frac{1}{3}\\right)=9+\\frac{5}{3}=\\frac{32}{3}$。",
            "points": 4
          }
        ],
        "analysisNote": "抛物线与直线围成面积速算校验：$\\frac{|a|}{6}(x_2-x_1)^3=\\frac{1}{6}\\cdot 4^3=\\frac{32}{3}$！"
      },
      {
        "id": "m-p-10",
        "chapter": "ch5",
        "topic": "变限积分零点与单调证明",
        "difficulty": 3,
        "bookTag": "第5章·压轴证明",
        "stem": "证明：当 $x>0$ 时，$\\int_0^x e^{-t^2}\\,\\mathrm{d}t > x e^{-x^2}$。",
        "finalAnswer": "构造 $F(x)=\\int_0^x e^{-t^2}\\mathrm{d}t - x e^{-x^2}$ 求导得证",
        "steps": [
          {
            "title": "构造辅助函数并算初值",
            "content": "令 $F(x)=\\int_0^x e^{-t^2}\\mathrm{d}t - x e^{-x^2}\\ (x\\ge 0)$，则 $F(0)=0$。",
            "points": 4
          },
          {
            "title": "利用变限求导与乘积求导",
            "content": "$F'(x)=e^{-x^2}-\\left(e^{-x^2}-2x^2 e^{-x^2}\\right)=2x^2 e^{-x^2}$。",
            "points": 5
          },
          {
            "title": "由单调性得出不等式",
            "content": "当 $x>0$ 时 $F'(x)>0$，故 $F(x)$ 在 $[0,+\\infty)$ 严格递增，从而 $F(x)>F(0)=0$。",
            "points": 3
          }
        ],
        "analysisNote": "看到定积分不等式，把变上限设为 $x$ 构造 $F(x)$ 求导即可去掉积分号！"
      },
      {
        "id": "m-p-11",
        "chapter": "ch6",
        "topic": "微分方程几何应用",
        "difficulty": 2,
        "bookTag": "第6章·应用大题",
        "stem": "一条曲线通过点 $(1, 2)$，且该曲线上任一点 $(x, y)$ 处的切线斜率等于该点横坐标的 $2$ 倍，求此曲线方程；再求与 $x=0,\\ x=2$ 及 $x$ 轴围成的面积。",
        "finalAnswer": "曲线 $y=x^2+1$；面积 $S=\\frac{14}{3}$",
        "steps": [
          {
            "title": "列出一阶微分方程与初值",
            "content": "由切线斜率几何意义得 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}=2x$，且 $y(1)=2$。",
            "points": 4
          },
          {
            "title": "求解初值问题得到曲线方程",
            "content": "积分得 $y=x^2+C$，代入 $(1,2)$ 得 $C=1$，故曲线方程为 $y=x^2+1$。",
            "points": 4
          },
          {
            "title": "定积分求面积",
            "content": "$S=\\int_0^2 (x^2+1)\\mathrm{d}x=\\left[\\frac{x^3}{3}+x\\right]_0^2=\\frac{8}{3}+2=\\frac{14}{3}$。",
            "points": 4
          }
        ],
        "analysisNote": "高数综合大题常把第 6 章（由切线条件建模）与第 5 章（求面积/体积）拼在一起考。"
      },
      {
        "id": "m-p-12",
        "chapter": "ch6",
        "topic": "冷却定律/增长模型",
        "difficulty": 2,
        "bookTag": "第6章·应用大题",
        "stem": "设某物质的衰变速率与当前质量 $m(t)$ 成正比，即 $\\frac{\\mathrm{d}m}{\\mathrm{d}t}=-km\\ (k>0)$。已知初始质量 $m(0)=100$ 克，经过 $2$ 小时后剩余 $50$ 克，求 $m(t)$ 表达式及经过 $6$ 小时后剩余质量。",
        "finalAnswer": "$m(t)=100\\cdot 2^{-t/2}$；$6$ 小时后剩 $12.5$ 克",
        "steps": [
          {
            "title": "分离变量求解通解",
            "content": "$\\frac{\\mathrm{d}m}{m}=-k\\mathrm{d}t \\Rightarrow m(t)=Ce^{-kt}$。",
            "points": 4
          },
          {
            "title": "代入两个条件确定常数",
            "content": "由 $m(0)=100$ 得 $C=100$；由 $m(2)=50$ 得 $e^{-2k}=\\frac{1}{2} \\Rightarrow k=\\frac{\\ln 2}{2}$，故 $m(t)=100\\cdot 2^{-t/2}$。",
            "points": 5
          },
          {
            "title": "代入 $t=6$ 计算剩余质量",
            "content": "$m(6)=100\\cdot 2^{-3}=12.5$（克）。",
            "points": 3
          }
        ],
        "analysisNote": "也可理解为经过 3 个半衰期：$100\\times(1/2)^3=12.5$ 克。"
      },
      {
        "id": "m-p-13",
        "chapter": "ch3",
        "topic": "方程根唯一性",
        "difficulty": 2,
        "bookTag": "第3章·必考证明",
        "stem": "证明方程 $e^x + x - 2 = 0$ 在区间 $(0, 1)$ 内**有且仅有**一个实根。",
        "finalAnswer": "零点定理证存在性 + 单调性证唯一性",
        "steps": [
          {
            "title": "存在性（零点定理）",
            "content": "令 $f(x)=e^x+x-2$，在 $[0,1]$ 连续。且 $f(0)=-1<0$，$f(1)=e-1>0$，由零点定理至少存在一根 $\\xi\\in(0,1)$。",
            "points": 5
          },
          {
            "title": "唯一性（导数严格单调）",
            "content": "$f'(x)=e^x+1>0$ 对所有 $x\\in(0,1)$ 恒成立，故 $f(x)$ 在 $[0,1]$ 严格单调递增。",
            "points": 5
          },
          {
            "title": "综合得出结论",
            "content": "因此方程在 $(0,1)$ 内有且仅有一个实根。证毕。",
            "points": 2
          }
        ],
        "analysisNote": "“有且仅有”必写两段：存在性用零点定理，唯一性用单调性（或罗尔反证）。"
      },
      {
        "id": "m-p-14",
        "chapter": "ch5",
        "topic": "定积分方程与极值",
        "difficulty": 3,
        "bookTag": "第5章·综合证明",
        "stem": "设 $f(x)$ 连续且满足 $f(x)=x+2\\int_0^1 f(t)\\,\\mathrm{d}t$，求函数 $f(x)$ 的表达式。",
        "finalAnswer": "$f(x)=x-1$",
        "steps": [
          {
            "title": "设常数为未知量 $A$",
            "content": "注意到 $\\int_0^1 f(t)\\mathrm{d}t$ 是一个常数，令 $A=\\int_0^1 f(t)\\mathrm{d}t$，则 $f(x)=x+2A$。",
            "points": 4
          },
          {
            "title": "两端在 $[0,1]$ 上同时积分",
            "content": "$\\int_0^1 f(x)\\mathrm{d}x=\\int_0^1 (x+2A)\\mathrm{d}x=\\frac{1}{2}+2A$。",
            "points": 4
          },
          {
            "title": "解出 $A$ 并回代",
            "content": "即 $A=\\frac{1}{2}+2A \\Rightarrow A=-\\frac{1}{2}$，故 $f(x)=x-1$。",
            "points": 4
          }
        ],
        "analysisNote": "见到等式里出现“定积分”（上下限全为常数），第一反应就是“整个定积分设为常数 $A$”！"
      }
    ]
  }
};
if (typeof window !== "undefined") { window.MATH_EXAM_DATA = __MATH_EXAM_DATA__; }
if (typeof module !== "undefined" && module.exports) { module.exports = __MATH_EXAM_DATA__; }
