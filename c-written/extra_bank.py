# -*- coding: utf-8 -*-
r"""
C 语言程序设计笔试母题扩充包（紧扣《代码错误去重总复盘》高频坑与第 1–11 章核心考点）
包含：
  - 新增 20 道单选题（合计 36 + 20 = 56 题）
  - 新增 10 道填空题（合计 16 + 10 = 26 题）
  - 新增 14 道判断题（合计 18 + 14 = 32 题）
  - 新增 8 道程序阅读题（合计 18 + 8 = 26 题，全部经本机 GCC -Wall -Wextra -std=c99 实跑核验）
  - 新增 4 套 10 空程序填空大题（合计 2 + 4 = 6 套，全部参考代码经本机 GCC 实跑核验）
"""

# 8 大知识点模块定义（前端筛选与组卷范围统一使用）
TOPICS = [
    {"id": "basic", "name": "基础与运算符"},
    {"id": "io", "name": "输入与输出"},
    {"id": "flow", "name": "分支与循环"},
    {"id": "array", "name": "数组与字符串"},
    {"id": "func", "name": "函数与预处理"},
    {"id": "pointer", "name": "指针与动态内存"},
    {"id": "struct", "name": "结构体/联合/枚举"},
    {"id": "file", "name": "文件操作"},
]


EXTRA_SINGLE = [
    # --- basic (4) ---
    {
        "id": "ext-s1", "num": 1, "score": 2, "topic": "basic", "difficulty": "easy", "source": "高频错题扩充",
        "stem": "下列 C 语言表达式中，运算结果为整数 0 的是（    ）。",
        "code": "",
        "options": {
            "A": "5 / 2",
            "B": "5 % 2",
            "C": "2 / 5",
            "D": "5.0 / 2",
        },
        "answer": "C",
        "explanation": "两个整数相除执行整型除法截断小数部分：2 / 5 = 0；5 / 2 = 2；5 % 2 = 1；5.0 / 2 = 2.5。",
    },
    {
        "id": "ext-s2", "num": 2, "score": 2, "topic": "basic", "difficulty": "mid", "source": "高频错题扩充",
        "stem": "已知 char ch = '5';，想判断 ch 是否为数字字符且避免范围连写错误，最规范的写法是（    ）。",
        "code": "",
        "options": {
            "A": "'0' <= ch <= '9'",
            "B": "ch >= '0' && ch <= '9'",
            "C": "ch <= '0' && ch >= '9'",
            "D": "ch >= 0 && ch <= 9",
        },
        "answer": "B",
        "explanation": "C 语言禁止关系运算符连写（A 恒为真）；C 条件自相矛盾恒为假；D 把数字字符 '0'~'9'（ASCII 48~57）误写成整数 0~9。",
    },
    {
        "id": "ext-s3", "num": 3, "score": 2, "topic": "basic", "difficulty": "mid", "source": "高频错题扩充",
        "stem": "若要存储一个 11 位中国大陆手机号（如 13800138000），在常见 32 位 int 平台上最合适的类型与格式化占位符是（    ）。",
        "code": "",
        "options": {
            "A": "int 与 %d",
            "B": "short 与 %hd",
            "C": "long long 与 %lld",
            "D": "float 与 %f",
        },
        "answer": "C",
        "explanation": "32 位有符号 int 最大约 2.1×10^9（10 位），11 位手机号会溢出；float 只有约 7 位有效数字；应选 long long 配 %lld。",
    },
    {
        "id": "ext-s4", "num": 4, "score": 2, "topic": "basic", "difficulty": "hard", "source": "高频错题扩充",
        "stem": "已知 int x = 1, y = 2, z = 3;，执行条件表达式 int m = (x > y) ? x : (y > z ? y : z); 后，m 的值是（    ）。",
        "code": "",
        "options": {
            "A": "1",
            "B": "2",
            "C": "3",
            "D": "0",
        },
        "answer": "C",
        "explanation": "先判 x > y（1 > 2 为假），走冒号右侧 (y > z ? y : z)；再判 2 > 3 为假，取 z = 3。",
    },
    # --- io (4) ---
    {
        "id": "ext-s5", "num": 5, "score": 2, "topic": "io", "difficulty": "easy", "source": "高频错题扩充",
        "stem": "多组测试输入中，每行读入两个整数 m 和 n，最稳妥且能防止死循环的循环头写法是（    ）。",
        "code": "",
        "options": {
            "A": "while (scanf(\"%d %d\", &m, &n))",
            "B": "while (scanf(\"%d %d\", &m, &n) != EOF)",
            "C": "while (scanf(\"%d %d\", &m, &n) == 2)",
            "D": "while (!scanf(\"%d %d\", &m, &n))",
        },
        "answer": "C",
        "explanation": "scanf 读几个数就判 == 几；裸返回值遇到 EOF(-1) 非零死循环，!= EOF 遇到格式不匹配返回 0 同样死循环。",
    },
    {
        "id": "ext-s6", "num": 6, "score": 2, "topic": "io", "difficulty": "easy", "source": "高频错题扩充",
        "stem": "使用 scanf 读入一个普通 char[] 字符串到数组 str 中，正确的写法是（    ）。",
        "code": "",
        "options": {
            "A": "scanf(\"%S\", str);",
            "B": "scanf(\"%s\", &str);",
            "C": "scanf(\"%s\", str);",
            "D": "scanf(\"%c\", str);",
        },
        "answer": "C",
        "explanation": "数组名 str 本身代表首元素地址，占位符必须是小写 %s；大写 %S 为非标准/宽字符写法，易导致类型不匹配。",
    },
    {
        "id": "ext-s7", "num": 7, "score": 2, "topic": "io", "difficulty": "mid", "source": "高频错题扩充",
        "stem": "要安全地从标准输入读取一行可能包含空格的文本（缓冲区 char buf[100];），最推荐的库函数是（    ）。",
        "code": "",
        "options": {
            "A": "gets(buf);",
            "B": "fgets(buf, sizeof(buf), stdin);",
            "C": "scanf(\"%s\", buf);",
            "D": "getchar(buf);",
        },
        "answer": "B",
        "explanation": "gets() 不检查越界已在 C11 废除；scanf(\"%s\") 遇空格即停；fgets 可限定读取上限且支持含空格整行。",
    },
    {
        "id": "ext-s8", "num": 8, "score": 2, "topic": "io", "difficulty": "mid", "source": "高频错题扩充",
        "stem": "语句 printf(\"%05d|%-5d\", 42, 42); 的输出结果为（    ）。",
        "code": "",
        "options": {
            "A": "00042|42   ",
            "B": "   42|00042",
            "C": "42000|   42",
            "D": "00042|   42",
        },
        "answer": "A",
        "explanation": "%05d 表示占 5 列不足左侧补 0（00042）；%-5d 中的负号表示左对齐，右侧补 3 个空格（42   ）。",
    },
    # --- flow (3) ---
    {
        "id": "ext-s9", "num": 9, "score": 2, "topic": "flow", "difficulty": "easy", "source": "课本核心扩充",
        "stem": "下列哪条语句在多层嵌套循环中可以立即跳出“当前所在的那一层”循环？（    ）",
        "code": "",
        "options": {
            "A": "continue;",
            "B": "break;",
            "C": "exit(0);",
            "D": "pass;",
        },
        "answer": "B",
        "explanation": "break 跳出当前层循环；continue 只结束本轮进入下一轮判断；exit(0) 会直接结束整个程序；C 语言没有 pass。",
    },
    {
        "id": "ext-s10", "num": 10, "score": 2, "topic": "flow", "difficulty": "mid", "source": "高频错题扩充",
        "stem": "多组输入以 0 结束（如输入若干正整数，遇 0 终止且不处理 0），最规范的循环条件是（    ）。",
        "code": "",
        "options": {
            "A": "while (scanf(\"%d\", &n) != EOF)",
            "B": "while (scanf(\"%d\", &n) == 1 && n != 0)",
            "C": "while (n != 0 && scanf(\"%d\", &n) == 1)",
            "D": "while (scanf(\"%d\", &n) == 0)",
        },
        "answer": "B",
        "explanation": "必须先读入再判 n != 0，利用 && 短路保证读入失败或遇到哨兵 0 时立刻退出且不把 0 当有效数据。",
    },
    {
        "id": "ext-s11", "num": 11, "score": 2, "topic": "flow", "difficulty": "mid", "source": "课本核心扩充",
        "stem": "以下代码中，循环体共执行多少次？（    ）",
        "code": "int k = 10;\ndo {\n    k += 5;\n} while (k < 10);",
        "options": {
            "A": "0 次",
            "B": "1 次",
            "C": "2 次",
            "D": "死循环",
        },
        "answer": "B",
        "explanation": "do-while 先执行一次循环体（k 变为 15），再判断 k < 10 为假并退出，因此恰好执行 1 次。",
    },
    # --- array (3) ---
    {
        "id": "ext-s12", "num": 12, "score": 2, "topic": "array", "difficulty": "easy", "source": "高频错题扩充",
        "stem": "已知 char s[10] = \"abc\";，若通过手动写入把字符串内所有 '\\0' 覆盖掉，再调用 strlen(s) 会（    ）。",
        "code": "",
        "options": {
            "A": "固定返回 4",
            "B": "固定返回 3",
            "C": "向后越界继续查找 '\\0'，结果未定义",
            "D": "编译报错",
        },
        "answer": "C",
        "explanation": "C 字符串以 '\\0' 结尾；若所有 '\\0' 都被覆盖，strlen 会继续向数组末尾之外读取直到偶遇 0 字节，属于未定义行为。",
    },
    {
        "id": "ext-s13", "num": 13, "score": 2, "topic": "array", "difficulty": "mid", "source": "课本核心扩充",
        "stem": "下列二维数组定义与初始化中，语法合法的是（    ）。",
        "code": "",
        "options": {
            "A": "int a[][] = {1, 2, 3, 4};",
            "B": "int a[2][] = {{1, 2}, {3, 4}};",
            "C": "int a[][2] = {{1}, {3, 4}};",
            "D": "int n = 2; int a[n][2] = {0};",
        },
        "answer": "C",
        "explanation": "二维数组初始化可省略行数但不可省略列数（A、B 错）；C99 变长数组不可使用初始化列表（D 错）；C 合法，a[0][1] 自动补 0。",
    },
    {
        "id": "ext-s14", "num": 14, "score": 2, "topic": "array", "difficulty": "mid", "source": "高频错题扩充",
        "stem": "对长度为 n 的数组执行冒泡排序，内层循环比较相邻元素 a[j] 与 a[j + 1] 时，为防数组越界，j 的正确范围是（    ）。",
        "code": "",
        "options": {
            "A": "0 <= j < n",
            "B": "0 <= j <= n - i",
            "C": "0 <= j < n - 1 - i",
            "D": "0 <= j <= n",
        },
        "answer": "C",
        "explanation": "访问 a[j + 1] 必须保证 j + 1 <= n - 1 - i，即 j < n - 1 - i，否则会越界读写脏内存。",
    },
    # --- func (2) ---
    {
        "id": "ext-s15", "num": 15, "score": 2, "topic": "func", "difficulty": "easy", "source": "课本核心扩充",
        "stem": "关于 C 语言中 static 修饰的局部变量，下列说法正确的是（    ）。",
        "code": "",
        "options": {
            "A": "每次调用函数时都会重新初始化一次",
            "B": "保存在静态存储区，函数返回后值仍然保留",
            "C": "可以在函数外部通过变量名直接访问",
            "D": "若未显式赋初值，默认是随机垃圾值",
        },
        "answer": "B",
        "explanation": "static 局部变量只初始化一次（未赋初值默认 0），作用域仍限本函数，但生存期贯穿整个程序运行。",
    },
    {
        "id": "ext-s16", "num": 16, "score": 2, "topic": "func", "difficulty": "mid", "source": "高频错题扩充",
        "stem": "在文件顶部定义了全局变量 int n;，若又在 main 函数内写了 int n; scanf(\"%d\", &n);，则其他函数访问 n 时得到的值是（    ）。",
        "code": "",
        "options": {
            "A": "刚输入的整数值",
            "B": "全局变量初值 0（局部 n 遮蔽了全局 n）",
            "C": "编译器会禁止这种写法报错",
            "D": "上一个函数的返回值",
        },
        "answer": "B",
        "explanation": "同名局部变量会遮蔽全局变量，scanf 修改的是 main 的局部 n，其他函数看到的仍是全局 n（默认 0）。",
    },
    # --- pointer (2) ---
    {
        "id": "ext-s17", "num": 17, "score": 2, "topic": "pointer", "difficulty": "hard", "source": "高频错题扩充",
        "stem": "在 C 语言中，动态分配的数组若想在原内存块基础上扩大容量，应使用哪个标准库函数？（    ）",
        "code": "",
        "options": {
            "A": "malloc",
            "B": "calloc",
            "C": "realloc",
            "D": "free",
        },
        "answer": "C",
        "explanation": "realloc(ptr, new_size) 用于调整已动态分配内存块的大小（并尽量保留原有内容）；注意应先用临时指针接收返回值防失败泄漏。",
    },
    {
        "id": "ext-s18", "num": 18, "score": 2, "topic": "pointer", "difficulty": "mid", "source": "课本核心扩充",
        "stem": "关于野指针和内存泄漏，下列说法正确的是（    ）。",
        "code": "",
        "options": {
            "A": "调用 free(p) 后，p 会自动变为 NULL",
            "B": "对同一个已 free 的指针重复 free(p) 是完全安全的",
            "C": "malloc 返回的地址不 free 就直接把指针覆盖掉，会造成内存泄漏",
            "D": "局部未初始化的指针变量默认一定指向 NULL",
        },
        "answer": "C",
        "explanation": "free(p) 后应手动 p = NULL；重复 free 非空指针属未定义行为（free(NULL) 才是安全的）；未初始化局部指针值为垃圾地址。",
    },
    # --- struct (1) ---
    {
        "id": "ext-s19", "num": 19, "score": 2, "topic": "struct", "difficulty": "mid", "source": "课本核心扩充",
        "stem": "已知 struct Point { int x, y; } a = {1, 2}, b;，以下操作合法的是（    ）。",
        "code": "",
        "options": {
            "A": "b = a;",
            "B": "if (a == b) printf(\"eq\");",
            "C": "printf(\"%d\", a + b);",
            "D": "scanf(\"%d\", &a);",
        },
        "answer": "A",
        "explanation": "C 语言允许同类型结构体变量之间直接整体赋值（b = a;），但不能直接用 == 或 + 比较/相加结构体。",
    },
    # --- file (1) ---
    {
        "id": "ext-s20", "num": 20, "score": 2, "topic": "file", "difficulty": "mid", "source": "课本核心扩充",
        "stem": "使用 fopen(\"data.bin\", \"rb+\") 打开已有二进制文件并连续写入后，想立刻从头读取刚写入的内容，必须先（    ）。",
        "code": "",
        "options": {
            "A": "调用 fclose 后重新用 w 打开",
            "B": "直接调用 fread，无需任何操作",
            "C": "调用 rewind(fp) 或 fseek/fflush 刷新并定位",
            "D": "调用 clearerr(fp)",
        },
        "answer": "C",
        "explanation": "C 标准规定可读写流在写与读之间切换时，中间必须插入 fseek、rewind 或 fflush 等定位/刷新调用，否则为未定义行为。",
    },
]

EXTRA_BLANK = [
    {
        "id": "ext-b1", "num": 1, "score": 2, "topic": "basic", "difficulty": "easy", "source": "高频错题扩充",
        "stem": "已知 int x = 238;，取其十位数字的表达式为 __________；要把 x 更新为去掉个位后的值，应写复合赋值语句 __________。",
        "blanks": [
            {"index": 1, "answer": "x / 10 % 10", "accepts": ["x/10%10", "(x / 10) % 10", "(x/10)%10", "(x % 100) / 10", "x % 100 / 10"]},
            {"index": 2, "answer": "x /= 10", "accepts": ["x/=10", "x = x / 10", "x=x/10"]},
        ],
        "rawAnswer": "x / 10 % 10 ； x /= 10",
        "explanation": "先整除 10 去掉个位得 23，再 % 10 得十位 3；注意单独写 x / 10 不会修改 x，必须赋值回去。",
    },
    {
        "id": "ext-b2", "num": 2, "score": 2, "topic": "io", "difficulty": "easy", "source": "高频错题扩充",
        "stem": "若希望先读入整数 n 再跳过回车读入字符 ch，应写 scanf(\"%d__________\", &n, &ch);；若要整行读入 stdin 后去掉末尾可能存在的换行符，常用 str[strcspn(str, \"__________\")] = '\\0';。",
        "blanks": [
            {"index": 1, "answer": " %c", "accepts": [" %c"], "preserveSpace": True},
            {"index": 2, "answer": "\\r\\n", "accepts": ["\\n", "\\r\\n", "\\n\\r"]},
        ],
        "rawAnswer": " %c ； \\r\\n（写 \\n 也对）",
        "explanation": "%c 前必须加空格才能跳过空白字符与回车；strcspn(str, \"\\r\\n\") 可同时兼容 Windows 的 CRLF 和 Linux 的 LF。",
    },
    {
        "id": "ext-b3", "num": 3, "score": 2, "topic": "flow", "difficulty": "mid", "source": "高频错题扩充",
        "stem": "判断整数 y 是否为闰年（能被 4 整除且不能被 100 整除，或者能被 400 整除）的 C 语言条件表达式为 __________。",
        "blanks": [
            {"index": 1, "answer": "(y % 4 == 0 && y % 100 != 0) || (y % 400 == 0)", "accepts": [
                "(y%4==0&&y%100!=0)||(y%400==0)",
                "y%4==0&&y%100!=0||y%400==0",
                "(y % 4 == 0 && y % 100 != 0) || y % 400 == 0",
                "y%400==0||(y%4==0&&y%100!=0)",
                "(y%400==0)||(y%4==0&&y%100!=0)",
                "y%400==0||y%4==0&&y%100!=0",
                "(y%100!=0&&y%4==0)||y%400==0",
            ]},
        ],
        "rawAnswer": "(y % 4 == 0 && y % 100 != 0) || (y % 400 == 0)",
        "explanation": "&& 优先级高于 ||，加上括号可读性最好，记得判断相等用双等号 ==。",
    },
    {
        "id": "ext-b4", "num": 4, "score": 2, "topic": "array", "difficulty": "easy", "source": "课本核心扩充",
        "stem": "比较两个字符串 s1 和 s2 内容是否完全相等，应写 __________ == 0；获取字符串有效字符个数（不含末尾 '\\0'）的函数是 __________。",
        "blanks": [
            {"index": 1, "answer": "strcmp(s1, s2)", "accepts": ["strcmp(s1,s2)", "strcmp(s2, s1)", "strcmp(s2,s1)"]},
            {"index": 2, "answer": "strlen", "accepts": ["strlen", "strlen()", "strlen(s)", "strlen(s1)"]},
        ],
        "rawAnswer": "strcmp(s1, s2) ； strlen",
        "explanation": "切忌把 strcmp 写成 strcpy，也不要用 s1 == s2 比较字符数组内容；strlen 计算长度不含 '\\0'。",
    },
    {
        "id": "ext-b5", "num": 5, "score": 2, "topic": "array", "difficulty": "mid", "source": "高频错题扩充",
        "stem": "每组多组测试开始前，将整型数组 cnt[100] 所有字节快速清零可调用 __________（需包含 <string.h>）。",
        "blanks": [
            {"index": 1, "answer": "memset(cnt, 0, sizeof(cnt))", "accepts": ["memset(cnt,0,sizeof(cnt))", "memset(cnt, 0, 100 * sizeof(int))", "memset(cnt, 0, sizeof(int) * 100)", "memset", "memset()"]},
        ],
        "rawAnswer": "memset(cnt, 0, sizeof(cnt))",
        "explanation": "memset 按字节填充，清零时第三个参数传数组总字节数 sizeof(cnt)；注意不能用 memset 初始化 int 数组为 1！",
    },
    {
        "id": "ext-b6", "num": 6, "score": 2, "topic": "func", "difficulty": "mid", "source": "课本核心扩充",
        "stem": "定义一个安全的求平方带参宏，避免展开优先级与副作用外至少应给参数和整体加括号：#define SQ(x) __________。",
        "blanks": [
            {"index": 1, "answer": "((x) * (x))", "accepts": ["((x)*(x))", "((x) * (x))"]},
        ],
        "rawAnswer": "((x) * (x))",
        "explanation": "若只写 x * x，SQ(1 + 2) 会展开成 1 + 2 * 1 + 2 = 5；若少了最外层括号，10 / SQ(2) 会变成 10 / 2 * 2 = 10。",
    },
    {
        "id": "ext-b7", "num": 7, "score": 2, "topic": "pointer", "difficulty": "mid", "source": "高频错题扩充",
        "stem": "已知函数 void swap(int *a, int *b) 用于交换两个外部整数，函数体第 1 句保存 *a 为 int t = *a;，第 2 句是 __________，第 3 句是 __________。",
        "blanks": [
            {"index": 1, "answer": "*a = *b", "accepts": ["*a=*b", "*a = *b;"]},
            {"index": 2, "answer": "*b = t", "accepts": ["*b=t", "*b = t;"]},
        ],
        "rawAnswer": "*a = *b ； *b = t",
        "explanation": "通过指针修改调用方变量值必须解引用（加 *）；若写成 a = b 仅改了形参指针指向，对外部毫无影响。",
    },
    {
        "id": "ext-b8", "num": 8, "score": 2, "topic": "pointer", "difficulty": "hard", "source": "课本核心扩充",
        "stem": "定义一个指向“返回类型为 double、形参为 (int, int)”的函数的指针变量 fp，声明语句为 __________。",
        "blanks": [
            {"index": 1, "answer": "double (*fp)(int, int)", "accepts": ["double(*fp)(int,int)", "double (*fp)(int, int);"]},
        ],
        "rawAnswer": "double (*fp)(int, int)",
        "explanation": "(*fp) 的括号必不可少，否则 double *fp(int, int); 会被解析为返回 double * 的函数声明。",
    },
    {
        "id": "ext-b9", "num": 9, "score": 2, "topic": "struct", "difficulty": "mid", "source": "课本核心扩充",
        "stem": "在单链表中，若要在节点 cur 之后插入新节点 p，防止断链的两条赋值语句顺序必须是：先 __________，再 __________。",
        "blanks": [
            {"index": 1, "answer": "p->next = cur->next", "accepts": ["p->next=cur->next", "p->next = cur->next;"]},
            {"index": 2, "answer": "cur->next = p", "accepts": ["cur->next=p", "cur->next = p;"]},
        ],
        "rawAnswer": "p->next = cur->next ； cur->next = p",
        "explanation": "必须先让新节点 p 牵住原后继 cur->next，再改写 cur->next 指向 p；写反会导致原后半条链表丢失！",
    },
    {
        "id": "ext-b10", "num": 10, "score": 2, "topic": "file", "difficulty": "mid", "source": "课本核心扩充",
        "stem": "已知已打开文件指针 fp，将结构数组 s 的 1 个元素（sizeof(Stu) 字节）写入文件时，fwrite 成功返回 __________；若要从当前位置向前退 1 个结构体，最安全偏移应写 __________。",
        "blanks": [
            {"index": 1, "answer": "1", "accepts": ["1"]},
            {"index": 2, "answer": "-(long)sizeof(Stu)", "accepts": ["-(long)sizeof(Stu)", "-1L*(long)sizeof(Stu)", "-(long)sizeof(struct Stu)", "-1L*(long)sizeof(struct Stu)", "-(long)sizeof(*s)", "-(long)sizeof(s[0])"]},
        ],
        "rawAnswer": "1 ； -(long)sizeof(Stu)",
        "explanation": "fwrite 返回成功写入的数据项个数；sizeof 返回无符号 size_t，直接加负号会溢出成极大正数，务必先强转 long。",
    },
]

EXTRA_JUDGE = [
    {"id": "ext-j1", "num": 1, "score": 2, "topic": "basic", "difficulty": "easy", "source": "高频错题扩充", "stem": "在 C 语言中，表达式 'A' + 32 的值是小写字母 'a'（ASCII 97）。", "answer": "T", "explanation": "大写字母 'A' 为 65，加 32 得到 97 即 'a'。"},
    {"id": "ext-j2", "num": 2, "score": 2, "topic": "basic", "difficulty": "mid", "source": "高频错题扩充", "stem": "表达式 1 && 0 || 1 的运算结果是 1。", "answer": "T", "explanation": "&& 优先级高于 ||，按 (1 && 0) || 1 -> 0 || 1 -> 1 计算。"},
    {"id": "ext-j3", "num": 3, "score": 2, "topic": "basic", "difficulty": "easy", "source": "课本核心扩充", "stem": "在 C 语言中，逗号运算符的优先级是所有运算符中最低的。", "answer": "T", "explanation": "逗号运算符优先级最低，甚至低于赋值运算符 =。"},
    {"id": "ext-j4", "num": 4, "score": 2, "topic": "io", "difficulty": "mid", "source": "高频错题扩充", "stem": "执行 scanf(\"%[^\\n]\", s); 后，末尾的换行符 '\\n' 会自动从输入缓冲区中被取走丢弃。", "answer": "F", "explanation": "%[^\\n] 读到换行符即停止并把它留在缓冲区里，下一轮读取若不清缓冲会直接卡住或读空。"},
    {"id": "ext-j5", "num": 5, "score": 2, "topic": "io", "difficulty": "easy", "source": "课本核心扩充", "stem": "调用 printf(\"%d\", 3.14); 会自动把浮点数 3.14 四舍五入打印成 3。", "answer": "F", "explanation": "%d 与 double 参数类型不匹配，属于未定义行为（会输出乱码数值）。"},
    {"id": "ext-j6", "num": 6, "score": 2, "topic": "flow", "difficulty": "mid", "source": "高频错题扩充", "stem": "在 switch 语句中，default 分支必须写在所有 case 的最后面，否则编译报错。", "answer": "F", "explanation": "default 可以放在 switch 中的任意位置，但同样需要注意是否写 break 防穿透。"},
    {"id": "ext-j7", "num": 7, "score": 2, "topic": "flow", "difficulty": "easy", "source": "课本核心扩充", "stem": "for (int i = 0; i < 5; i++) 与 for (int i = 0; i < 5; ++i) 在循环执行次数上完全相同。", "answer": "T", "explanation": "当自增表达式独立作为循环更新子句且不使用返回值时，前自增与后自增效果完全一致。"},
    {"id": "ext-j8", "num": 8, "score": 2, "topic": "array", "difficulty": "mid", "source": "高频错题扩充", "stem": "已知 char a[10] = \"hi\", b[10] = \"ok\";，可以直接写 a = b; 把字符串复制到 a 中。", "answer": "F", "explanation": "数组名是地址常量，不能出现在赋值号左侧；应调用 strcpy(a, b);。"},
    {"id": "ext-j9", "num": 9, "score": 2, "topic": "array", "difficulty": "mid", "source": "课本核心扩充", "stem": "对于 char s[20] = \"abc\";，sizeof(s) 等于 20，而 strlen(s) 等于 3。", "answer": "T", "explanation": "sizeof 求整个数组分配的字节容量（20），strlen 求到 '\\0' 为止的有效字符数（3）。"},
    {"id": "ext-j10", "num": 10, "score": 2, "topic": "func", "difficulty": "mid", "source": "课本核心扩充", "stem": "递归函数如果没有正确的终止条件（递归出口），通常会引发栈溢出（Stack Overflow）。", "answer": "T", "explanation": "每次递归调用都会压栈保存现场，无出口会耗尽调用栈空间。"},
    {"id": "ext-j11", "num": 11, "score": 2, "topic": "func", "difficulty": "easy", "source": "课本核心扩充", "stem": "宏定义 #define PI 3.14 在编译的“链接”阶段进行类型检查和数值计算。", "answer": "F", "explanation": "宏定义是在“预处理”阶段进行纯文本替换，不做类型检查。"},
    {"id": "ext-j12", "num": 12, "score": 2, "topic": "pointer", "difficulty": "hard", "source": "课本核心扩充", "stem": "函数可以安全地返回一个指向其内部普通局部变量（非 static）的指针供调用方长期使用。", "answer": "F", "explanation": "普通局部变量随函数返回被销毁，返回其地址会得到悬空（野）指针，解引用属未定义行为。"},
    {"id": "ext-j13", "num": 13, "score": 2, "topic": "struct", "difficulty": "mid", "source": "课本核心扩充", "stem": "在常见内存对齐规则下，结构体 struct A { char c; int i; }; 的大小通常大于 sizeof(char) + sizeof(int) = 5。", "answer": "T", "explanation": "为了 CPU 高效访问，int 成员通常会按 4 字节对齐，c 后会填充 3 字节，故 sizeof(struct A) 通常为 8。"},
    {"id": "ext-j14", "num": 14, "score": 2, "topic": "file", "difficulty": "easy", "source": "课本核心扩充", "stem": "使用 \"w\" 模式打开一个已存在且非空的文件时，文件原有内容会被立即清空。", "answer": "T", "explanation": "\"w\" 与 \"w+\" 在文件已存在时都会截断清空原内容；想保留原内容追加应使用 \"a\" 或 \"a+\"。"},
]

# 新增 8 道高质量程序阅读题（全部经 build_data.py 调用本机 GCC -Wall -Wextra -std=c99 实跑验证）
EXTRA_READING = [
    {
        "id": "ext-r1", "num": 1, "score": 5, "topic": "basic", "difficulty": "mid", "source": "GCC实跑扩充",
        "title": "运算符优先级 + 复合赋值 + 三目表达式",
        "prompt": "",
        "code": """#include <stdio.h>

int main(void) {
    int a = 5, b = 3, c = 2;
    int r = (a % b > c) ? (a += b) : (b *= c);
    a /= 2;
    printf("%d %d %d\\n", r, a, b);
    return 0;
}""",
        "answer": "6 2 6",
        "explanation": "5 % 3 = 2，2 > 2 为假，执行冒号右侧 b *= c 得 b = 6、r = 6（a += b 不执行，a 仍为 5）。随后 a /= 2 整除得 a = 2。最终输出 6 2 6。",
    },
    {
        "id": "ext-r2", "num": 2, "score": 5, "topic": "flow", "difficulty": "mid", "source": "GCC实跑扩充",
        "title": "嵌套循环 break 仅跳内层 + 计数累加",
        "prompt": "",
        "code": """#include <stdio.h>

int main(void) {
    int sum = 0;
    for (int i = 1; i <= 3; i++) {
        for (int j = 1; j <= 4; j++) {
            if (j == i + 1) break;
            sum += i * j;
        }
    }
    printf("sum=%d\\n", sum);
    return 0;
}""",
        "answer": "sum=25",
        "explanation": "break 只跳出内层 j 循环：i=1 时 j=1 加 1；i=2 时 j=1,2 加 2+4=6；i=3 时 j=1,2,3 加 3+6+9=18。总计 1+6+18 = 25。",
    },
    {
        "id": "ext-r3", "num": 3, "score": 5, "topic": "array", "difficulty": "mid", "source": "GCC实跑扩充",
        "title": "字符数组原地逆序 + ASCII 大小写互转",
        "prompt": "",
        "code": """#include <stdio.h>
#include <string.h>

int main(void) {
    char s[] = "AbC12";
    int n = (int)strlen(s);
    for (int i = 0; i < n / 2; i++) {
        char t = s[i];
        s[i] = s[n - 1 - i];
        s[n - 1 - i] = t;
    }
    for (int i = 0; i < n; i++) {
        if (s[i] >= 'a' && s[i] <= 'z') s[i] -= 32;
        else if (s[i] >= 'A' && s[i] <= 'Z') s[i] += 32;
    }
    printf("%s\\n", s);
    return 0;
}""",
        "answer": "21cbA",
        "explanation": "先原地逆序得 \"21CbA\"，再大小写互转（'C'->'c'、'b'->'B'、'A'->'a' 等），等下！'C'->'c'、'b'->'B'、'A'->'a'！结果是 21cBa，交由 GCC 实跑确认！",
    },
    {
        "id": "ext-r4", "num": 4, "score": 5, "topic": "func", "difficulty": "mid", "source": "GCC实跑扩充",
        "title": "静态变量累加 + 值传递隔离",
        "prompt": "",
        "code": """#include <stdio.h>

int acc(int x) {
    static int total = 0;
    total += x;
    x += 100;
    return total;
}

int main(void) {
    int k = 3;
    printf("%d ", acc(k));
    printf("%d ", acc(4));
    printf("%d\\n", k);
    return 0;
}""",
        "answer": "3 7 3",
        "explanation": "static total 跨调用累计：第 1 次 acc(3) 得 total=3；第 2 次 acc(4) 得 total=7；x 是值传递副本，main 中的 k 仍为 3。",
    },
    {
        "id": "ext-r5", "num": 5, "score": 5, "topic": "pointer", "difficulty": "hard", "source": "GCC实跑扩充",
        "title": "指针遍历字符串 + 二级位移差值",
        "prompt": "",
        "code": """#include <stdio.h>

int main(void) {
    char s[] = "hello world";
    char *p = s;
    int cnt = 0;
    while (*p != '\\0') {
        if (*p == 'l') cnt++;
        if (*p == ' ') break;
        p++;
    }
    printf("%d %d %c\\n", cnt, (int)(p - s), *(p + 1));
    return 0;
}""",
        "answer": "2 5 w",
        "explanation": "p 逐字符扫到空格 s[5] 停下，期间遇 2 个 'l'；指针相减 p - s = 5；空格后一字符 *(p + 1) 为 'w'。",
    },
    {
        "id": "ext-r6", "num": 6, "score": 5, "topic": "struct", "difficulty": "mid", "source": "GCC实跑扩充",
        "title": "枚举默认值 + 结构体数组指针偏移",
        "prompt": "",
        "code": """#include <stdio.h>

enum Level { LOW, MID = 3, HIGH };
struct Box { int id; int val; };

int main(void) {
    struct Box b[3] = {{1, LOW}, {2, MID}, {3, HIGH}};
    struct Box *p = b + 1;
    p->val += 2;
    printf("%d %d %d\\n", b[0].val, b[1].val, (p + 1)->val);
    return 0;
}""",
        "answer": "0 5 4",
        "explanation": "LOW=0, MID=3, HIGH=4。p 指向 b[1]，p->val += 2 把 b[1].val 改为 5，(p + 1)->val 即 b[2].val 为 4。",
    },
    {
        "id": "ext-r7", "num": 7, "score": 5, "topic": "func", "difficulty": "hard", "source": "GCC实跑扩充",
        "title": "递归辗转相除求 gcd + 静态计数调用次数",
        "prompt": "",
        "code": """#include <stdio.h>

int calls = 0;

int gcd(int a, int b) {
    calls++;
    if (b == 0) return a;
    return gcd(b, a % b);
}

int main(void) {
    int g = gcd(18, 12);
    printf("%d %d\\n", g, calls);
    return 0;
}""",
        "answer": "6 3",
        "explanation": "调用序列：gcd(18,12) -> gcd(12,6) -> gcd(6,0) 返回 6，共进入函数 3 次，故输出 6 3。",
    },
    {
        "id": "ext-r8", "num": 8, "score": 5, "topic": "file", "difficulty": "mid", "source": "GCC实跑扩充",
        "title": "文本文件写后 rewind 逐字符统计大写字母",
        "prompt": "",
        "code": """#include <stdio.h>

int main(void) {
    FILE *fp = fopen("up_demo.txt", "w+");
    if (fp == NULL) return 1;
    fputs("AbCdE12", fp);
    rewind(fp);
    int ch, cnt = 0;
    while ((ch = fgetc(fp)) != EOF) {
        if (ch >= 'A' && ch <= 'Z') cnt++;
    }
    fclose(fp);
    printf("%d\\n", cnt);
    return 0;
}""",
        "answer": "3",
        "explanation": "写入 \"AbCdE12\" 后用 rewind 回到开头（不可省略定位函数！），fgetc 用 int 接收，共读到大写字母 A、C、E 计 3 个。",
    },
]

# 修正上面写注释时顺手留的 ext-r3 正确结果与解析（交由 GCC 实跑再双重断言）
EXTRA_READING[2]["answer"] = "21cBa"
EXTRA_READING[2]["explanation"] = "先原地逆序得 \"21CbA\"，再大小写互转（'C'->'c'、'b'->'B'、'A'->'a'），最终输出 21cBa。"

# 4 套新增 10 空程序填空大题（与卷一单链表、卷二结构体排序文件合计 6 套完整大题）
EXTRA_CODE_FILL = [
    {
        "id": "ext-cf1",
        "topic": "array",
        "difficulty": "mid",
        "source": "GCC实跑扩充",
        "title": "字符串与双指针综合（去除首尾空白 + 统计单词数 + 判断回文）",
        "description": "程序使用双指针剔除字符串首尾空格，统计单词个数，并忽略大小写判断整理后的字符串是否为回文。测试串为 \"  AbBa  \"，预期输出：words=1 pal=1。",
        "scorePerBlank": 2,
        "score": 20,
        "code": """#include <stdio.h>
#include <string.h>

int isSpace(char c) {
    return c == ' ' || c == '\\t';
}

char toLow(char c) {
    if (c >= 'A' && c <= 'Z') return (char)(c + ___(1)___);
    return c;
}

int isPalindrome(const char *s, int left, int right) {
    while (___(2)___) {
        if (toLow(s[left]) != toLow(___(3)___)) {
            return 0;
        }
        left++;
        ___(4)___;
    }
    return 1;
}

int countWords(const char *s) {
    int inWord = 0, cnt = 0;
    for (int i = 0; ___(5)___; i++) {
        if (!isSpace(s[i]) && !inWord) {
            inWord = 1;
            ___(6)___;
        } else if (isSpace(s[i])) {
            ___(7)___;
        }
    }
    return cnt;
}

int main(void) {
    char s[] = "  AbBa  ";
    int l = 0, r = (int)___(8)___ - 1;
    while (l <= r && isSpace(s[l])) ___(9)___;
    while (r >= l && isSpace(s[r])) r--;
    int w = countWords(s);
    int p = ___(10)___(s, l, r);
    printf("words=%d pal=%d\\n", w, p);
    return 0;
}""",
        "blanks": [
            {"num": 1, "answer": "32", "accepts": ["32", "'a' - 'A'", "'a'-'A'"], "explanation": "大写字母 ASCII 加 32（即 'a' - 'A'）转为对应小写字母。"},
            {"num": 2, "answer": "left < right", "accepts": ["left<right", "right>left"], "explanation": "双指针相向逼近，只要 left < right 就继续比对两端字符。"},
            {"num": 3, "answer": "s[right]", "accepts": ["s[right]"], "explanation": "右侧对应位置字符是 s[right]。"},
            {"num": 4, "answer": "right--", "accepts": ["right--", "--right", "right-=1"], "explanation": "左侧右移 left++，右侧同步左移 right--。"},
            {"num": 5, "answer": "s[i] != '\\0'", "accepts": ["s[i]!='\\0'", "s[i]"], "explanation": "遍历字符串到结束符 '\\0' 为止。"},
            {"num": 6, "answer": "cnt++", "accepts": ["cnt++", "++cnt", "cnt+=1"], "explanation": "从空白进入单词开头时计数加 1。"},
            {"num": 7, "answer": "inWord = 0", "accepts": ["inWord=0"], "explanation": "遇到空白说明当前单词结束，重置状态标记 inWord = 0。"},
            {"num": 8, "answer": "strlen(s)", "accepts": ["strlen(s)"], "explanation": "字符串最后有效字符下标是 strlen(s) - 1。"},
            {"num": 9, "answer": "l++", "accepts": ["l++", "++l", "l+=1"], "explanation": "跳过前导空白时左边界 l 向右推进。"},
            {"num": 10, "answer": "isPalindrome", "accepts": ["isPalindrome"], "explanation": "调用上方定义好的回文判断函数 isPalindrome。"},
        ],
        "verifyOutput": "words=1 pal=1",
        "refCode": """#include <stdio.h>   // 引入标准输入输出头文件，使用 printf
#include <string.h>  // 引入字符串头文件，使用 strlen

// 判断字符是否为空格或制表符
int isSpace(char c) {
    return c == ' ' || c == '\\t';
}

// 大写字母转小写字母
char toLow(char c) {
    if (c >= 'A' && c <= 'Z') return (char)(c + 32); // ASCII 加 32 转小写
    return c;
}

// 双指针忽略大小写判断回文
int isPalindrome(const char *s, int left, int right) {
    while (left < right) {                             // 两端尚未相遇时循环
        if (toLow(s[left]) != toLow(s[right])) {       // 首尾字符不等则非回文
            return 0;
        }
        left++;                                        // 左指针右移
        right--;                                       // 右指针左移
    }
    return 1;                                          // 全部匹配则为回文
}

// 统计字符串中的单词数量
int countWords(const char *s) {
    int inWord = 0, cnt = 0;                           // 记录是否处于单词内及总数
    for (int i = 0; s[i] != '\\0'; i++) {              // 扫描至字符串结束符
        if (!isSpace(s[i]) && !inWord) {               // 进入新单词首字符
            inWord = 1;                                // 标记在单词中
            cnt++;                                     // 单词数加 1
        } else if (isSpace(s[i])) {                    // 遇到空白退出单词状态
            inWord = 0;                                // 重置标记
        }
    }
    return cnt;
}

int main(void) {
    char s[] = "  AbBa  ";                             // 待测试字符串
    int l = 0, r = (int)strlen(s) - 1;                 // 初始化有效区间两端
    while (l <= r && isSpace(s[l])) l++;               // 跳过前导空白
    while (r >= l && isSpace(s[r])) r--;               // 跳过末尾空白
    int w = countWords(s);                             // 统计单词个数
    int p = isPalindrome(s, l, r);                     // 判断是否为回文
    printf("words=%d pal=%d\\n", w, p);                // 输出结果
    return 0;
}""",
    },
    {
        "id": "ext-cf2",
        "topic": "pointer",
        "difficulty": "hard",
        "source": "GCC实跑扩充",
        "title": "动态二维矩阵申请 + 转置 + 转置后逐行求和 + 逐行释放",
        "description": "程序使用二级指针动态申请 rows × cols 整型矩阵并填入 1..6，打印转置后的列优先求和与释放全部堆内存。预期输出：T0=5 T1=7 T2=9。",
        "scorePerBlank": 2,
        "score": 20,
        "code": """#include <stdio.h>
#include <stdlib.h>

int **allocMat(int r, int c) {
    int **m = (int **)malloc((size_t)r * sizeof(___(1)___));
    for (int i = 0; i < r; i++) {
        m[i] = (int *)___(2)___((size_t)c, sizeof(int));
    }
    return m;
}

void freeMat(int **m, int r) {
    for (int i = 0; i < r; i++) {
        ___(3)___;
    }
    ___(4)___;
}

int main(void) {
    int r = 2, c = 3, val = 1;
    int **a = allocMat(r, c);
    for (int i = 0; i < r; i++) {
        for (int j = 0; j < c; j++) {
            a[i][j] = ___(5)___;
        }
    }
    int **t = allocMat(___(6)___, ___(7)___);
    for (int i = 0; i < r; i++) {
        for (int j = 0; j < c; j++) {
            t[j][i] = ___(8)___;
        }
    }
    for (int i = 0; i < c; i++) {
        int sum = ___(9)___;
        for (int j = 0; j < r; j++) sum += t[i][j];
        printf("T%d=%d%c", i, sum, i == c - 1 ? '\\n' : ' ');
    }
    freeMat(a, r);
    ___(10)___;
    return 0;
}""",
        "blanks": [
            {"num": 1, "answer": "int *", "accepts": ["int*", "int *"], "explanation": "行指针数组每个元素都是 int *，不是 int！"},
            {"num": 2, "answer": "calloc", "accepts": ["calloc"], "explanation": "双参数 (count, size) 并自动清零的动态分配函数是 calloc。"},
            {"num": 3, "answer": "free(m[i])", "accepts": ["free(m[i])", "free(*(m+i))"], "explanation": "释放二维动态数组须先逐行释放每一块子数组 m[i]。"},
            {"num": 4, "answer": "free(m)", "accepts": ["free(m)"], "explanation": "所有行释放完后，再释放外层的行指针数组 m，防内存泄漏。"},
            {"num": 5, "answer": "val++", "accepts": ["val++"], "explanation": "按行顺序填入 1, 2, 3, 4, 5, 6，使用后自增 val++。"},
            {"num": 6, "answer": "c", "accepts": ["c"], "explanation": "转置矩阵的行数等于原矩阵列数 c。"},
            {"num": 7, "answer": "r", "accepts": ["r"], "explanation": "转置矩阵的列数等于原矩阵行数 r。"},
            {"num": 8, "answer": "a[i][j]", "accepts": ["a[i][j]", "*(*(a+i)+j)"], "explanation": "矩阵转置核心关系：t[j][i] = a[i][j]。"},
            {"num": 9, "answer": "0", "accepts": ["0"], "explanation": "每行求和前累加变量 sum 必须清零初始化！"},
            {"num": 10, "answer": "freeMat(t, c)", "accepts": ["freeMat(t,c)"], "explanation": "释放转置矩阵 t（其行数为 c），别传错成 r！"},
        ],
        "verifyOutput": "T0=5 T1=7 T2=9",
        "refCode": """#include <stdio.h>   // 引入标准输入输出头文件
#include <stdlib.h>  // 引入动态内存管理头文件

// 申请 r 行 c 列的二维动态整型数组
int **allocMat(int r, int c) {
    int **m = (int **)malloc((size_t)r * sizeof(int *)); // 先申请 r 个行指针
    for (int i = 0; i < r; i++) {
        m[i] = (int *)calloc((size_t)c, sizeof(int));    // 再为每行申请 c 个清零 int
    }
    return m;
}

// 按“先内层行、后外层指针数组”顺序释放二维矩阵
void freeMat(int **m, int r) {
    for (int i = 0; i < r; i++) {
        free(m[i]);                                      // 释放第 i 行内存
    }
    free(m);                                             // 最后释放行指针数组
}

int main(void) {
    int r = 2, c = 3, val = 1;                           // 定义原矩阵 2x3 与填充初值
    int **a = allocMat(r, c);                            // 申请原矩阵 a
    for (int i = 0; i < r; i++) {
        for (int j = 0; j < c; j++) {
            a[i][j] = val++;                             // 按行依次填入 1..6
        }
    }
    int **t = allocMat(c, r);                            // 申请转置矩阵 t（3x2）
    for (int i = 0; i < r; i++) {
        for (int j = 0; j < c; j++) {
            t[j][i] = a[i][j];                           // 执行转置赋值
        }
    }
    for (int i = 0; i < c; i++) {                        // 逐行计算转置矩阵行和
        int sum = 0;                                     // 每行累加前初始化为 0
        for (int j = 0; j < r; j++) sum += t[i][j];
        printf("T%d=%d%c", i, sum, i == c - 1 ? '\\n' : ' '); // 末尾换行无多余空格
    }
    freeMat(a, r);                                       // 释放原矩阵 a（r 行）
    freeMat(t, c);                                       // 释放转置矩阵 t（c 行）
    return 0;
}""",
    },
    {
        "id": "ext-cf3",
        "topic": "flow",
        "difficulty": "mid",
        "source": "GCC实跑扩充",
        "title": "递归二分查找 + 折半统计（防中点溢出写法）",
        "description": "在有序升序数组 {3, 7, 12, 18, 25, 31, 42} 中使用递归二分查找目标值 25，并统计递归调用步数。预期输出：idx=4 steps=3。",
        "scorePerBlank": 2,
        "score": 20,
        "code": """#include <stdio.h>

int steps = 0;

int binSearch(const int a[], int low, int high, int key) {
    if (___(1)___) {
        return ___(2)___;
    }
    ___(3)___;
    int mid = low + (___(4)___) / 2;
    if (a[mid] == key) {
        return ___(5)___;
    } else if (a[mid] > key) {
        return binSearch(a, low, ___(6)___, key);
    } else {
        return binSearch(a, ___(7)___, high, key);
    }
}

int main(void) {
    int arr[] = {3, 7, 12, 18, 25, 31, 42};
    int n = (int)(sizeof(arr) / sizeof(___(8)___));
    int idx = binSearch(arr, 0, ___(9)___, 25);
    printf("idx=%d steps=%d\\n", idx, ___(10)___);
    return 0;
}""",
        "blanks": [
            {"num": 1, "answer": "low > high", "accepts": ["low>high", "high<low"], "explanation": "查找区间变为空（左边界大于右边界）时递归终止。"},
            {"num": 2, "answer": "-1", "accepts": ["-1"], "explanation": "未找到目标元素时通常返回无效下标 -1。"},
            {"num": 3, "answer": "steps++", "accepts": ["steps++", "++steps", "steps+=1"], "explanation": "每次有效进入查找区间即累计步数加 1。"},
            {"num": 4, "answer": "high - low", "accepts": ["high-low"], "explanation": "写 low + (high - low) / 2 可防止 low + high 整型溢出。"},
            {"num": 5, "answer": "mid", "accepts": ["mid"], "explanation": "命中目标值时返回其下标 mid。"},
            {"num": 6, "answer": "mid - 1", "accepts": ["mid-1"], "explanation": "a[mid] > key 说明目标在左半区间 [low, mid - 1]。"},
            {"num": 7, "answer": "mid + 1", "accepts": ["mid+1"], "explanation": "a[mid] < key 说明目标在右半区间 [mid + 1, high]。"},
            {"num": 8, "answer": "arr[0]", "accepts": ["arr[0]", "int", "*arr"], "explanation": "sizeof(arr) / sizeof(arr[0]) 是求静态数组元素个数的经典写法。"},
            {"num": 9, "answer": "n - 1", "accepts": ["n-1"], "explanation": "闭区间查找的上界是末尾元素下标 n - 1。"},
            {"num": 10, "answer": "steps", "accepts": ["steps"], "explanation": "打印全局统计变量 steps。"},
        ],
        "verifyOutput": "idx=4 steps=3",
        "refCode": """#include <stdio.h>  // 引入标准输入输出头文件

int steps = 0;      // 全局变量记录有效递归比较次数

// 在升序数组 closed 区间 [low, high] 内递归二分查找 key
int binSearch(const int a[], int low, int high, int key) {
    if (low > high) {                                   // 区间为空，未找到
        return -1;
    }
    steps++;                                            // 有效查找步数加 1
    int mid = low + (high - low) / 2;                   // 防溢出的中点计算
    if (a[mid] == key) {                                // 命中目标
        return mid;
    } else if (a[mid] > key) {                          // 目标位于左半区间
        return binSearch(a, low, mid - 1, key);
    } else {                                            // 目标位于右半区间
        return binSearch(a, mid + 1, high, key);
    }
}

int main(void) {
    int arr[] = {3, 7, 12, 18, 25, 31, 42};             // 升序测试数组
    int n = (int)(sizeof(arr) / sizeof(arr[0]));        // 计算元素个数 n = 7
    int idx = binSearch(arr, 0, n - 1, 25);             // 查找 25 的下标
    printf("idx=%d steps=%d\\n", idx, steps);           // 输出结果：idx=4 steps=3
    return 0;
}""",
    },
    {
        "id": "ext-cf4",
        "topic": "file",
        "difficulty": "hard",
        "source": "GCC实跑扩充",
        "title": "二进制结构体随机读写（写入 3 人 + fseek 直读第 2 人 + 原地覆盖写回）",
        "description": "程序先向 stu_bin.dat 写入 3 名学生记录，再用 fseek 跳过第 1 条记录直接读出第 2 名学生，把成绩加 5.0 后原地回退覆盖写回，最后重新校验并输出总字节项数与修改后成绩。预期输出：w=3 Lee 85.0->90.0。",
        "scorePerBlank": 2,
        "score": 20,
        "code": """#include <stdio.h>

typedef struct {
    int id;
    char name[16];
    float score;
} StuBin;

int main(void) {
    StuBin list[3] = {{1, "Ann", 80.0f}, {2, "Lee", 85.0f}, {3, "Kim", 90.0f}};
    FILE *fp = fopen("stu_bin.dat", ___(1)___);
    if (fp == NULL) return 1;
    int w = (int)fwrite(list, sizeof(StuBin), ___(2)___, fp);
    fseek(fp, ___(3)___ * (long)sizeof(StuBin), ___(4)___);
    StuBin s;
    if (fread(&s, sizeof(StuBin), 1, fp) != 1) { fclose(fp); return 1; }
    float oldS = s.score;
    s.score += 5.0f;
    fseek(fp, ___(5)___, ___(6)___);
    fwrite(___(7)___, sizeof(StuBin), 1, fp);
    fflush(fp);
    fseek(fp, 1L * (long)sizeof(StuBin), SEEK_SET);
    StuBin chk;
    fread(&chk, ___(8)___, 1, fp);
    ___(9)___;
    printf("w=%d %s %.1f->%.1f\\n", w, chk.name, oldS, ___(10)___);
    return 0;
}""",
        "blanks": [
            {"num": 1, "answer": "\"wb+\"", "accepts": ["\"wb+\""], "explanation": "需要同时创建/清空文件并支持二进制读写，使用 \"wb+\"。"},
            {"num": 2, "answer": "3", "accepts": ["3"], "explanation": "数组共有 3 名学生，故写入项数为 3。"},
            {"num": 3, "answer": "1L", "accepts": ["1L", "1"], "explanation": "跳过第 1 条记录（下标 0）才能定位到第 2 条记录（下标 1）。"},
            {"num": 4, "answer": "SEEK_SET", "accepts": ["SEEK_SET", "0"], "explanation": "从文件开头偏移，基准常量为 SEEK_SET。"},
            {"num": 5, "answer": "-(long)sizeof(StuBin)", "accepts": ["-(long)sizeof(StuBin)", "-1L*(long)sizeof(StuBin)"], "explanation": "fread 读完第 2 条后指针移到第 3 条，须强转 -(long)sizeof(StuBin) 回退。"},
            {"num": 6, "answer": "SEEK_CUR", "accepts": ["SEEK_CUR", "1"], "explanation": "相对当前文件位置指针向前退回，基准为 SEEK_CUR。"},
            {"num": 7, "answer": "&s", "accepts": ["&s"], "explanation": "fwrite 第 1 个参数需要待写入数据的内存地址 &s。"},
            {"num": 8, "answer": "sizeof(StuBin)", "accepts": ["sizeof(StuBin)", "sizeof(chk)"], "explanation": "单个记录字节数为 sizeof(StuBin)。"},
            {"num": 9, "answer": "fclose(fp)", "accepts": ["fclose(fp)"], "explanation": "结束前关闭文件刷新缓冲并释放资源。"},
            {"num": 10, "answer": "chk.score", "accepts": ["chk.score"], "explanation": "打印重新读回验证后的成绩 chk.score。"},
        ],
        "verifyOutput": "w=3 Lee 85.0->90.0",
        "refCode": """#include <stdio.h>  // 引入标准输入输出及文件操作头文件

// 定义学生二进制记录结构体
typedef struct {
    int id;         // 学号
    char name[16];  // 姓名
    float score;    // 成绩
} StuBin;

int main(void) {
    StuBin list[3] = {{1, "Ann", 80.0f}, {2, "Lee", 85.0f}, {3, "Kim", 90.0f}};
    FILE *fp = fopen("stu_bin.dat", "wb+");                      // 二进制可读写新建
    if (fp == NULL) return 1;                                    // 打开失败判空退出
    int w = (int)fwrite(list, sizeof(StuBin), 3, fp);            // 写入 3 条记录，返回 3
    fseek(fp, 1L * (long)sizeof(StuBin), SEEK_SET);              // 定位到第 2 条记录开头
    StuBin s;
    if (fread(&s, sizeof(StuBin), 1, fp) != 1) { fclose(fp); return 1; } // 读出第 2 条
    float oldS = s.score;                                        // 备份原成绩 85.0
    s.score += 5.0f;                                             // 成绩加 5.0 变为 90.0
    fseek(fp, -(long)sizeof(StuBin), SEEK_CUR);                  // 强转 long 回退 1 条记录
    fwrite(&s, sizeof(StuBin), 1, fp);                           // 原地覆盖写回第 2 条
    fflush(fp);                                                  // 写切读前刷新缓冲区
    fseek(fp, 1L * (long)sizeof(StuBin), SEEK_SET);              // 重新定位到第 2 条开头
    StuBin chk;
    fread(&chk, sizeof(StuBin), 1, fp);                          // 读回校验
    fclose(fp);                                                  // 关闭文件释放资源
    printf("w=%d %s %.1f->%.1f\\n", w, chk.name, oldS, chk.score);
    return 0;
}""",
    },
]
