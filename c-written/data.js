// 自动生成：C 语言笔试动态出卷母题库 v2.0（所有程序阅读与程序填空均已通过本机 GCC -Wall -Wextra -std=c99 实跑校验）
window.C_WRITTEN_DATA = {
  "version": "2.0.0",
  "generatedAt": "2026-12-23",
  "topics": [
    {
      "id": "basic",
      "name": "基础与运算符"
    },
    {
      "id": "io",
      "name": "输入与输出"
    },
    {
      "id": "flow",
      "name": "分支与循环"
    },
    {
      "id": "array",
      "name": "数组与字符串"
    },
    {
      "id": "func",
      "name": "函数与预处理"
    },
    {
      "id": "pointer",
      "name": "指针与动态内存"
    },
    {
      "id": "struct",
      "name": "结构体/联合/枚举"
    },
    {
      "id": "file",
      "name": "文件操作"
    }
  ],
  "bank": {
    "single": [
      {
        "id": "paper1-s1",
        "num": 1,
        "score": 2,
        "topic": "basic",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "下列各组字符串中，全部属于 C 语言合法用户标识符的是（    ）。",
        "code": "",
        "options": {
          "A": "_total, stuName, num_2",
          "B": "2nd, max_val, score",
          "C": "int, _sum, a1",
          "D": "a-b, float_1, PI"
        },
        "answer": "A",
        "explanation": "标识符只能由字母、数字和下划线组成，不能以数字开头，且不能是关键字。B 中 2nd 以数字开头；C 中 int 是关键字；D 中 a-b 含非法减号；A 全部合法。"
      },
      {
        "id": "paper1-s2",
        "num": 2,
        "score": 2,
        "topic": "basic",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "已知 int a = 5, b = 2; char c = 'A';，下列关于表达式计算结果的说法正确的是（    ）。",
        "code": "",
        "options": {
          "A": "a / b 为 2.5，(double)(a / b) 为 2.5，c + 3 为 'D'",
          "B": "a / b 为 2，(double)a / b 为 2.5，c + 32 为 'a'",
          "C": "a / b 为 2，(double)(a / b) 为 2.5，'5' - '0' 为 '5'",
          "D": "a / b 为 2.5，(double)a / b 为 2.0，c + 32 为 'a'"
        },
        "answer": "B",
        "explanation": "两个 int 相除执行整型除法截断小数，故 5 / 2 = 2，(double)(a / b) 是先算 2 再转 2.0；(double)a / b 先把 a 转为 5.0 再除 2，结果为 2.5；大写字母 ASCII 加 32 得到对应小写字母 'a'（97）；'5' - '0' 得到整数 5 而非字符 '5'。"
      },
      {
        "id": "paper1-s3",
        "num": 3,
        "score": 2,
        "topic": "io",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "若程序运行时的输入为“10”后按回车，再输入“A”后按回车，希望变量 x 得到 10、字符变量 ch 得到 'A'，下列最规范的输入语句是（    ）。",
        "code": "",
        "options": {
          "A": "scanf(\"%d%c\", &x, &ch);",
          "B": "scanf(\"%d,%c\", &x, &ch);",
          "C": "scanf(\"%d%S\", &x, &ch);",
          "D": "scanf(\"%d %c\", &x, &ch);"
        },
        "answer": "D",
        "explanation": "【历史踩坑关联】%c 不会自动跳过空白字符，A 会把回车符 '\\n' 读进 ch；B 要求输入带逗号，与输入格式不符；C 把占位符写成大写 %S（ISO C 标准里并无 %S，属非标准或部分实现的扩展写法，且与 char 不匹配；宽字符串读入应为 %ls）；D 在 %c 前加一个空格，会自动跳过空格、Tab 和换行符，最稳妥。"
      },
      {
        "id": "paper1-s4",
        "num": 4,
        "score": 2,
        "topic": "flow",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "下列关于 C 语言分支与循环结构的说法，正确的是（    ）。",
        "code": "",
        "options": {
          "A": "switch 语句后面的控制表达式可以是 double 类型",
          "B": "while 循环体至少执行一次，do-while 循环体可能一次也不执行",
          "C": "switch 语句中若某个 case 分支漏写 break，程序会继续顺序执行后续 case 的语句",
          "D": "在循环体内执行 continue 语句会立即结束整个循环"
        },
        "answer": "C",
        "explanation": "switch 控制表达式只能是整型或字符型（A 错）；do-while 先执行后判断故至少一次，while 可能零次（B 说反）；continue 只跳过本轮剩余语句直接进入下一轮判断，break 才跳出当前循环（D 错）；case 漏写 break 会发生经典“穿透”现象（C 正确）。"
      },
      {
        "id": "paper1-s5",
        "num": 5,
        "score": 2,
        "topic": "array",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "阅读下面的代码片段，关于其运行结果与错误原因的说法正确的是（    ）。",
        "code": "char s1[20] = \"apple\", s2[20] = \"apple\";\nif (strcpy(s1, s2) == 0)\n    printf(\"Same\");\nelse\n    printf(\"Diff\");",
        "options": {
          "A": "误把 strcmp 写成了 strcpy：strcpy(s1, s2) 返回 s1 的首地址（非 NULL），不等于 0，故输出 Diff；判断相等应写 strcmp(s1, s2) == 0",
          "B": "两个字符串内容完全相同，程序会正常输出 Same",
          "C": "strcmp 在两个字符串相等时返回 1，不相等时返回 0",
          "D": "C 语言中可以直接用 if (s1 == s2) 比较两个字符数组的内容是否相等"
        },
        "answer": "A",
        "explanation": "【strcmp 与 strcpy 互写易错点】strcpy 是“复制”函数，返回目标数组 s1 的首地址（一定非零），拿它和 0 比较恒为假，因此输出 Diff（A 对，B 错）！正确判等应使用 strcmp(s1, s2) == 0（相等返回 0，不等返回正/负数，C 错）。另外 s1 == s2 比的是两个数组的首地址而非字符串内容（D 错）。"
      },
      {
        "id": "paper1-s6",
        "num": 6,
        "score": 2,
        "topic": "array",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "下列关于数组与字符串的叙述中，错误的是（    ）。",
        "code": "",
        "options": {
          "A": "定义 int a[][3] = {1, 2, 3, 4}; 是合法的，该数组为 2 行 3 列",
          "B": "若定义 char s[] = \"hello\";，则 sizeof(s) 为 6，strlen(s) 为 5",
          "C": "scanf(\"%s\", s) 遇空白字符停止；gets(s) 可读入含空格整行但不检查边界易溢出（C11 已废除）",
          "D": "若有 int a[5] = {1, 2, 3};，可执行语句 a++; 让数组名指向元素 a[1]"
        },
        "answer": "D",
        "explanation": "二维数组初始化可省略行数但不能省略列数，未给元素自动补 0（A 对）；字符串字面量末尾自带 '\\0'，故占 6 字节而长度为 5（B 对）；C 描述准确；数组名 a 代表数组首地址常量，不是可修改的左值指针变量，不能执行 a++（D 错）。"
      },
      {
        "id": "paper1-s7",
        "num": 7,
        "score": 2,
        "topic": "func",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "下列关于函数与编译预处理的说法，正确的是（    ）。",
        "code": "",
        "options": {
          "A": "C 语言允许在一个函数内部再定义另一个函数（嵌套定义）",
          "B": "普通变量作为实参传给形参时采用值传递，修改形参不会影响实参的值",
          "C": "#include <stdio.h> 会先在当前源文件所在目录查找，找不到再去系统目录查找",
          "D": "写 #define N 100; 时，末尾多加的分号不会对任何宏展开产生影响"
        },
        "answer": "B",
        "explanation": "C 语言只允许嵌套调用函数，不允许嵌套定义（A 错）；普通变量传参均为值传递（B 对）；尖括号 <...> 直接从系统头文件目录查找，双引号 \"...\" 才先查当前目录（C 错）；宏是纯文本替换，int a[N]; 会展开成 int a[100;]; 导致编译报错（D 错）。"
      },
      {
        "id": "paper1-s8",
        "num": 8,
        "score": 2,
        "topic": "pointer",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "下列关于指针声明、void * 与指针运算的说法，正确的是（    ）。",
        "code": "",
        "options": {
          "A": "int *p[4]; 定义的是一个指向含 4 个整型元素数组的指针（数组指针）",
          "B": "int (*p)[4]; 定义的是一个存放 4 个整型指针的数组（指针数组）",
          "C": "void *vp; 可以接收任意类型变量的地址，但不能直接 *vp 解引用，须先强制类型转换",
          "D": "若 p1 和 p2 指向同一数组中的元素，表达式 p1 + p2 可得到两元素的中间地址"
        },
        "answer": "C",
        "explanation": "[] 优先级高于 *，所以 int *p[4]; 是指针数组，int (*p)[4]; 才是数组指针（A、B 刚好说反）；C 语言禁止对两个指针执行加法（只允许同数组指针相减得到元素个数），D 错；void * 是无类型指针，接任意地址没问题，解引用或算术运算前必须强转（C 对）。"
      },
      {
        "id": "paper1-s9",
        "num": 9,
        "score": 2,
        "topic": "struct",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "（小考点）已知枚举定义如下，则枚举常量 GREEN 和 YELLOW 的值分别是（    ）。",
        "code": "enum Color { RED = 1, GREEN, BLUE = 5, YELLOW };",
        "options": {
          "A": "2 和 6",
          "B": "0 和 6",
          "C": "2 和 5",
          "D": "1 和 6"
        },
        "answer": "A",
        "explanation": "枚举常量默认从 0 开始递增；若某成员显式赋值，后续未赋值的成员在前一个成员值的基础上依次加 1。故 RED=1 → GREEN=2；BLUE=5 → YELLOW=6。"
      },
      {
        "id": "paper1-s10",
        "num": 10,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "若当前目录下不存在文件 data.txt，执行下列哪条语句会打开失败并返回 NULL？（    ）",
        "code": "",
        "options": {
          "A": "fopen(\"data.txt\", \"w\")",
          "B": "fopen(\"data.txt\", \"a+\")",
          "C": "fopen(\"data.txt\", \"w+\")",
          "D": "fopen(\"data.txt\", \"r+\")"
        },
        "answer": "D",
        "explanation": "带 \"r\" 的模式（\"r\"、\"r+\"、\"rb\"、\"rb+\"）都要求目标文件必须已经存在，不存在则返回 NULL；而 \"w\"、\"w+\"、\"a\"、\"a+\" 在文件不存在时都会自动创建新文件。"
      },
      {
        "id": "paper2-s1",
        "num": 1,
        "score": 2,
        "topic": "basic",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "已知 int i = 2, n = 5; char ch = '9';，表达式 !i < n 和 'A' <= ch <= 'Z' 的求值结果分别是（    ）。",
        "code": "",
        "options": {
          "A": "0 和 0",
          "B": "0 和 1",
          "C": "1 和 1",
          "D": "1 和 0"
        },
        "answer": "C",
        "explanation": "【历史踩坑关联】① ! 的优先级高于 <，!i < n 按 (!2) < 5 → 0 < 5 → 1 计算。② 字符 '9'（ASCII 57）明明不是大写字母，规范写法 'A' <= ch && ch <= 'Z' 的结果应为 0；但连写式 'A' <= ch <= 'Z' 是不规范的逻辑陷阱，关系运算符左结合，实际按 ('A' <= '9') <= 'Z' → 0 <= 90 → 1 计算！判断区间必须写成 'A' <= ch && ch <= 'Z'，切忌连写。"
      },
      {
        "id": "paper2-s2",
        "num": 2,
        "score": 2,
        "topic": "io",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "下列关于数据类型、输入输出函数及格式控制的叙述中，错误的是（    ）。",
        "code": "",
        "options": {
          "A": "getchar() 的返回值类型是 char，因此用 char 变量接收永不会与 EOF 发生冲突",
          "B": "scanf(\"%d %d\", &a, &b) 遇到输入 \"12 abc\" 时返回 1 而非 EOF，故 != EOF 仍可能死循环",
          "C": "printf(\"%-6.2f\", 3.14159); 按左对齐、总宽 6 列、保留 2 位小数输出",
          "D": "11 位手机号超过 32 位有符号 int 的表示范围，应改用 long long 配 %lld 读写"
        },
        "answer": "A",
        "explanation": "getchar() 返回类型是 int，用 char 接收会把字节 0xFF 误判为 EOF(-1)（A 错）；【历史踩坑关联】scanf 返回成功赋值项数，遇格式不匹配返回 0 或 1 而非 EOF（B 对）；%-6.2f 中负号表示左对齐（C 对）；32 位 int 上限约 2.1×10^9（10 位），11 位手机号必须用 long long（D 对）。"
      },
      {
        "id": "paper2-s3",
        "num": 3,
        "score": 2,
        "topic": "flow",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "分别执行下面两段独立的代码片段，关于执行结果的判断正确的是（    ）。",
        "code": "// 片段①\nint t = 3, n = 4;\nif (t <= n) t *= 2;\nif (t > n) t -= 1;\n\n// 片段②\nint i = 0;\nwhile (i < 5) {\n    if (i == 2) continue;\n    i++;\n}",
        "options": {
          "A": "① 结束后 t = 6；② 正常结束且 i = 5",
          "B": "① 结束后 t = 5；② 当 i == 2 时陷入死循环",
          "C": "① 结束后 t = 5；② 正常结束且 i = 5",
          "D": "① 结束后 t = 6；② 当 i == 2 时陷入死循环"
        },
        "answer": "B",
        "explanation": "【高频历史踩坑】片段① 两个相邻互斥 if 漏写 else：t 先由 3 乘 2 变 6，紧接着又满足 t > n，再减 1 变成 5！片段② 在 while 中执行 continue 会直接跳回条件判断，跳过后面的 i++，导致 i 永远卡在 2 死循环。"
      },
      {
        "id": "paper2-s4",
        "num": 4,
        "score": 2,
        "topic": "array",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "在常见 64 位编译环境（指针占 8 字节）下，执行下列代码，屏幕输出的结果及 str 的有效长度是（    ）。",
        "code": "void test(char s[]) {\n    printf(\"%zu\", sizeof(s));\n}\n\nint main(void) {\n    char str[20] = {'A', 'B', 'C'};\n    test(str);\n    return 0;\n}",
        "options": {
          "A": "输出 20，且 strlen(str) 结果不确定",
          "B": "输出 3，且 strlen(str) 为 3",
          "C": "输出 4，且 strlen(str) 为 20",
          "D": "输出 8，且 str[3..19] 自动补 '\\0'，strlen(str) 为 3"
        },
        "answer": "D",
        "explanation": "数组作为函数形参时会退化为指针，所以 test 函数内 sizeof(s) 算出的是 char * 指针大小（64 位下为 8）；在 main 中 str 采用部分初始化，未显式赋值的 str[3..19] 自动初始化为 0（即 '\\0'），故 strlen(str) 为 3。"
      },
      {
        "id": "paper2-s5",
        "num": 5,
        "score": 2,
        "topic": "func",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "若有如下定义：#define PTR1 int * 和 typedef int *PTR2;，紧接着执行 PTR1 a, b; PTR2 c, d;，则四个变量的类型分别是（    ）。",
        "code": "",
        "options": {
          "A": "a, b, c, d 全部是 int *",
          "B": "a, b 是 int *，c, d 是 int",
          "C": "a, c, d 是 int *，b 是 int",
          "D": "a 是 int *，b, c, d 都是 int"
        },
        "answer": "C",
        "explanation": "#define 只是机械文本替换：PTR1 a, b; 展开成 int *a, b;，* 只修饰 a，故 b 是普通 int！而 typedef 创建的是真正的类型别名，PTR2 c, d; 中 c 和 d 都是 int * 指针。"
      },
      {
        "id": "paper2-s6",
        "num": 6,
        "score": 2,
        "topic": "pointer",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "已知有函数定义 int add(int x, int y) { return x + y; }，下面正确利用“函数名作为函数指针”来定义并调用该函数的选项是（    ）。",
        "code": "",
        "options": {
          "A": "int (*pf)(int, int) = add; int r = pf(3, 4);",
          "B": "int *pf(int, int) = add; int r = pf(3, 4);",
          "C": "int (*pf)[2] = add; int r = (*pf)(3, 4);",
          "D": "int pf(int, int) = &add; int r = pf(3, 4);"
        },
        "answer": "A",
        "explanation": "A 中 (*pf) 的括号必不可少，正确声明了一个函数指针，函数名 add 自动代表其入口地址，可通过 pf(3, 4) 或 (*pf)(3, 4) 调用；B 声明的是返回 int * 的“指针函数”；C 声明的是数组指针；D 语法非法。"
      },
      {
        "id": "paper2-s7",
        "num": 7,
        "score": 2,
        "topic": "pointer",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "已知二维数组 int a[3][4] = {{1,2,3,4},{5,6,7,8},{9,10,11,12}};，下列四个表达式中，不能正确表示元素 a[1][2]（值 7）的是（    ）。",
        "code": "",
        "options": {
          "A": "*(*(a + 1) + 2)",
          "B": "*(a[1] + 2)",
          "C": "(*(a + 1))[2]",
          "D": "*(a + 1 * 4 + 2)"
        },
        "answer": "D",
        "explanation": "数组名 a 是“行指针”，类型为 int (*)[4]，步长为一行（4 个 int）。所以 a + 1 指向第 1 行，*(a + 1) 与 a[1] 均为 int[4] 行数组并在多数表达式中退化为列指针（int *）。D 中的 a + 1 * 4 + 2 即 a + 6，向后跳了 6 整行（已经越界），且解引用 *(a + 6) 得到的是 int[4] 类型的数组（在多数表达式中退化为 int * 指针），而非元素值 7！"
      },
      {
        "id": "paper2-s8",
        "num": 8,
        "score": 2,
        "topic": "pointer",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "以下是小明排查手写 C 代码时发现的两处经典错误写法，下列修正方案完全正确的是（    ）。",
        "code": "// ① 统计 p 指向的字符串长度（p 已指向字符数组首元素）\nwhile (p != NULL) { cnt++; p++; }\n\n// ② 希望通过指针参数把 arr[1] 的值写回调用方的 max 变量\nvoid setMax(int *m, int *arr) { m = arr + 1; }",
        "options": {
          "A": "① 改为 while (p != '\\0')；② 保持不变",
          "B": "① 改为 while (*p != '\\0')；② 改为 *m = *(arr + 1);",
          "C": "① 保持不变；② 改为 *m = arr + 1;",
          "D": "① 改为 while (*p != NULL)；② 改为 m = *(arr + 1);"
        },
        "answer": "B",
        "explanation": "【高频历史踩坑】① 混淆“地址为空 NULL”与“指向字符为 '\\0'”：p++ 永远不会变成 NULL，必须解引用判 *p != '\\0'。② 混淆“改形参指针指向”与“改它指向的值”：想修改调用方变量必须解引用 *m，右侧也须解引用 *(arr + 1) 取 int 值。"
      },
      {
        "id": "paper2-s9",
        "num": 9,
        "score": 2,
        "topic": "struct",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "已知联合体 union Data { int i; double d; char s[6]; } u;，下列叙述错误的是（    ）。",
        "code": "",
        "options": {
          "A": "成员 i、d、s 共用同一段起始内存空间",
          "B": "在常见 64 位对齐环境下，sizeof(union Data) 至少为 8",
          "C": "先执行 u.i = 100; 再执行 u.d = 3.14; 后，仍可同时准确读出 u.i == 100 和 u.d == 3.14",
          "D": "可以用 typedef union Data Data_t; 为该联合体起类型别名"
        },
        "answer": "C",
        "explanation": "联合体（union）所有成员共享同一块内存，总大小至少等于最大成员（double 占 8 字节）；后写入 u.d = 3.14 会直接覆盖原本存放 u.i 的字节，故 u.i 不再是 100（C 错）。"
      },
      {
        "id": "paper2-s10",
        "num": 10,
        "score": 2,
        "topic": "file",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "下列关于 C 语言文件操作进阶细节的说法，正确的是（    ）。",
        "code": "",
        "options": {
          "A": "用 while (!feof(fp)) { ch = fgetc(fp); putchar(ch); } 读取非空文本文件，通常会多输出一次",
          "B": "执行 fwrite(arr, sizeof(double), 5, fp) 全部成功时，返回值为 5 * sizeof(double)",
          "C": "rewind(fp) 与 fseek(fp, 0L, SEEK_SET) 一样，都会返回 int 类型状态码",
          "D": "以 \"a+\" 方式打开已有文件，执行 rewind(fp) 后再写入数据会从文件开头覆盖原内容"
        },
        "answer": "A",
        "explanation": "feof 标志滞后触发，读完最后一字节后标志仍为 0，再多进一次循环读到 EOF 才置非零（A 对）；fread/fwrite 返回值是成功读写的“数据项个数”（此处为 5），不是字节数（B 错）；rewind 返回值是 void（C 错）；\"a+\" 强制追加写，即使先 rewind，新数据仍写到文件末尾（D 错）。"
      },
      {
        "id": "fileio-s1",
        "num": 1,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "下列关于 C 语言“文件”和 FILE *fp 的说法，正确的是（    ）。",
        "code": "",
        "options": {
          "A": "fp 直接指向磁盘上该文件的数据内容首地址",
          "B": "FILE 是由系统预定义的一个结构体类型，存放文件的相关信息（如缓冲区位置、读写位置指针、状态标志等）",
          "C": "文本文件和二进制文件在内存中存放的格式完全不同",
          "D": "标准流 stdin、stdout、stderr 使用前必须先调用 fopen 打开"
        },
        "answer": "B",
        "explanation": "FILE* 指向描述文件状态与缓冲区的结构体，不直接指向磁盘数据；stdin/stdout/stderr 由系统在程序启动时自动打开。"
      },
      {
        "id": "fileio-s2",
        "num": 2,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "将整数 12345（int 占 4 字节）分别以文本文件和二进制文件方式写入磁盘，它们各自占用的磁盘字节数分别是（    ）。",
        "code": "",
        "options": {
          "A": "4，4",
          "B": "5，4",
          "C": "5，5",
          "D": "4，5"
        },
        "answer": "B",
        "explanation": "文本文件存 5 个 ASCII 字符 '1','2','3','4','5'（5 字节）；二进制文件按 4 字节 int 原样存入（4 字节）。"
      },
      {
        "id": "fileio-s3",
        "num": 3,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "下列 fopen 打开方式中，若目标文件已存在则清空原内容，若不存在则新建，且允许读写的是（    ）。",
        "code": "",
        "options": {
          "A": "\"r+\"",
          "B": "\"w+\"",
          "C": "\"a+\"",
          "D": "\"rb\""
        },
        "answer": "B",
        "explanation": "r+ 不建新文件、不清空；w+ 必清空且不存在则建；a+ 追加写，无论怎么 rewind/fseek，写入仍强制落到文件末尾。"
      },
      {
        "id": "fileio-s4",
        "num": 4,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "若文件 \"a.txt\" 不存在，执行下列哪个语句会打开失败并返回 NULL？（    ）",
        "code": "",
        "options": {
          "A": "fopen(\"a.txt\", \"w\")",
          "B": "fopen(\"a.txt\", \"a\")",
          "C": "fopen(\"a.txt\", \"r+\")",
          "D": "fopen(\"a.txt\", \"w+\")"
        },
        "answer": "C",
        "explanation": "r+ 不建新文件、不清空；w+ 必清空且不存在则建；a+ 追加写，无论怎么 rewind/fseek，写入仍强制落到文件末尾。"
      },
      {
        "id": "fileio-s5",
        "num": 5,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "以 \"a+\" 方式打开一个已有内容的文件后，下列操作说法正确的是（    ）。",
        "code": "",
        "options": {
          "A": "初始时文件已存在的内容会被全部清空",
          "B": "即使先执行 rewind(fp)，调用写入函数时新数据仍会强制追加到文件末尾",
          "C": "只能写入，不能读取",
          "D": "若文件不存在，函数返回 NULL"
        },
        "answer": "B",
        "explanation": "r+ 不建新文件、不清空；w+ 必清空且不存在则建；a+ 追加写，无论怎么 rewind/fseek，写入仍强制落到文件末尾。"
      },
      {
        "id": "fileio-s6",
        "num": 6,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "在 Windows 环境下打开 D:\\test\\note.txt，下列写法正确的是（    ）。",
        "code": "",
        "options": {
          "A": "fopen(\"D:\\test\\note.txt\", \"r\")",
          "B": "fopen(\"D:\\\\test\\\\note.txt\", \"r\")",
          "C": "fopen(\"D:\\test\\\\note.txt\", \"r\")",
          "D": "fopen('D:\\\\test\\\\note.txt', \"r\")"
        },
        "answer": "B",
        "explanation": "C 字符串中反斜杠 \\ 是转义符，Windows 路径需写成双反斜杠 \\\\（或正斜杠 /）。"
      },
      {
        "id": "fileio-s7",
        "num": 7,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "关于 fclose(fp) 的作用和返回值，下列描述错误的是（    ）。",
        "code": "",
        "options": {
          "A": "关闭文件时会自动把输出缓冲区中尚未写入磁盘的数据刷新写入文件",
          "B": "释放该文件对应的 FILE 结构体及缓冲区资源",
          "C": "关闭成功时返回 0，关闭失败时返回非零值（如 EOF）",
          "D": "即使程序不调用 fclose(fp)，在异常中断/断电等情况下缓冲区数据也一定不会丢失"
        },
        "answer": "D",
        "explanation": "若未调用 fclose 刷新缓冲，程序异常终止或断电会导致缓冲区内未落盘数据丢失。"
      },
      {
        "id": "fileio-s8",
        "num": 8,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "若用 fgetc(fp) 读取二进制文件，下列关于接收变量类型和结束判断的说法正确的是（    ）。",
        "code": "",
        "options": {
          "A": "必须用 char ch 接收，再用 ch != EOF 判断是否结束",
          "B": "fgetc(fp) 返回类型是 int；若用 char 接收，读到字节 0xFF（有符号 char 下为 -1）可能会被误判为 EOF",
          "C": "fgetc(fp) 读取成功时返回读取到的字符数 1",
          "D": "EOF 是一个必须为 0 的宏常量"
        },
        "answer": "B",
        "explanation": "fgetc 返回 int（范围 0~255 或 EOF 即 -1）；存进有符号 char 时字节 0xFF 会变成 -1，被误判成 EOF。"
      },
      {
        "id": "fileio-s9",
        "num": 9,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "已知 char s[10];，文件当前内容为 \"Hello\\nWorld\"，执行 fgets(s, 6, fp); 后，数组 s 中的字符串是（    ）。",
        "code": "",
        "options": {
          "A": "\"Hello\\n\"",
          "B": "\"Hello\"",
          "C": "\"Hello \"",
          "D": "\"Hell\""
        },
        "answer": "B",
        "explanation": "fgets(s, 6, fp) 最多读 6-1 = 5 个字符，即 \"Hello\"，末尾自动补 '\\0'，还没读到第 6 个字符 '\\n'。"
      },
      {
        "id": "fileio-s10",
        "num": 10,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "比较 fputs(str, fp) 和 puts(str)，下列叙述正确的是（    ）。",
        "code": "",
        "options": {
          "A": "两者都会在输出完 str 后自动追加一个换行符 '\\n'",
          "B": "fputs 会把 str 末尾的 '\\0' 一并写入文件",
          "C": "fputs 不会自动追加换行符 '\\n'，而 puts 会自动追加 '\\n'",
          "D": "fputs 的参数顺序是 fputs(fp, str)"
        },
        "answer": "C",
        "explanation": "fputs(str, fp) 参数顺序是字符串在前、文件指针在后，不写 '\\0' 也不自动加 '\\n'。"
      },
      {
        "id": "fileio-s11",
        "num": 11,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "关于 fscanf(fp, \"%d%c\", &a, &ch);，若文件内容为 \"123 A\"（3 和 A 之间有一个空格），执行后 a 和 ch 的值分别是（    ）。",
        "code": "",
        "options": {
          "A": "a = 123，ch = 'A'",
          "B": "a = 123，ch = ' '",
          "C": "a = 123，ch = '\\0'",
          "D": "读取失败，返回值是 0"
        },
        "answer": "B",
        "explanation": "%d 读到 123 后遇空格停止，%c 不跳过空白字符，直接把空格 ' ' 读入 ch。"
      },
      {
        "id": "fileio-s12",
        "num": 12,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "有定义 struct Stu s[10];，若执行 int k = fwrite(s, sizeof(struct Stu), 5, fp); 且写入完全成功，则 k 的值是（    ）。",
        "code": "",
        "options": {
          "A": "5 * sizeof(struct Stu)",
          "B": "10 * sizeof(struct Stu)",
          "C": "5",
          "D": "1"
        },
        "answer": "C",
        "explanation": "fread/fwrite 的返回值是成功读/写的数据项个数（count 单位），不是字节数。"
      },
      {
        "id": "fileio-s13",
        "num": 13,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "执行 fseek(fp, 0L, SEEK_END); 后紧接着调用 ftell(fp)，通常用来获取（    ）。",
        "code": "",
        "options": {
          "A": "文件中字符的行数",
          "B": "文件从开头到当前末尾的字节总数（即文件大小）",
          "C": "文件中最后写入的那个字节的值",
          "D": "当前剩余可写入的磁盘空间"
        },
        "answer": "B",
        "explanation": "fseek(fp, 0L, SEEK_END) 将文件位置指针移动到文件末尾（偏移量等于文件总字节数），紧接着调用 ftell(fp) 即可返回文件从开头到末尾的总字节数（即文件大小）。"
      },
      {
        "id": "fileio-s14",
        "num": 14,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "对一个已有 20 字节的二进制文件，fp 当前指向偏移量 12 处，想让 fp 移动到偏移量 4 的位置，下列写法错误的是（    ）。",
        "code": "",
        "options": {
          "A": "fseek(fp, 4L, SEEK_SET);",
          "B": "fseek(fp, -8L, SEEK_CUR);",
          "C": "fseek(fp, -16L, SEEK_END);",
          "D": "fseek(fp, 4L, SEEK_CUR);"
        },
        "answer": "D",
        "explanation": "文件共 20 字节，当前偏移量为 12。A（从头移至 4）、B（12-8=4）、C（20-16=4）均正确；而 D 中 fseek(fp, 4L, SEEK_CUR) 会向后移动到偏移量 16，写法错误。"
      },
      {
        "id": "fileio-s15",
        "num": 15,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "假设结构体 struct Node 占 16 字节，要把文件指针从当前位置向前移动 1 个结构体长度，下列写法最安全、规范的是（    ）。",
        "code": "",
        "options": {
          "A": "fseek(fp, -sizeof(struct Node), SEEK_CUR);",
          "B": "fseek(fp, -(long)sizeof(struct Node), SEEK_CUR);",
          "C": "fseek(fp, sizeof(struct Node), SEEK_SET);",
          "D": "rewind(fp, -16);"
        },
        "answer": "B",
        "explanation": "sizeof 返回无符号 size_t 类型，直接写 -sizeof(struct Node) 会发生无符号下溢变成超大整数；应先强转为有符号 long 再取负，即 -(long)sizeof(struct Node)。rewind 只接受 1 个参数 fp。"
      },
      {
        "id": "fileio-s16",
        "num": 16,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "下列关于 feof、ferror、clearerr、fflush 的说法，正确的是（    ）。",
        "code": "",
        "options": {
          "A": "只要文件位置指针刚好到达最后一个字节的后面，feof(fp) 就立刻返回非零值",
          "B": "ferror(fp) 返回 0 表示文件发生了读写错误",
          "C": "clearerr(fp) 只能清除错误标志，不能清除文件结束标志",
          "D": "fflush(fp) 可将输出流缓冲区的数据立即写入文件，但对输入流执行 fflush(stdin) 不是标准 C 的可移植行为"
        },
        "answer": "D",
        "explanation": "feof 只有尝试读越过文件尾后才返回非零；ferror 非零表示出错；clearerr 同时清除 EOF 标志和错误标志；fflush(stdin) 属非标准用法。"
      },
      {
        "id": "ext-s1",
        "num": 1,
        "score": 2,
        "topic": "basic",
        "difficulty": "easy",
        "source": "高频错题扩充",
        "stem": "下列 C 语言表达式中，运算结果为整数 0 的是（    ）。",
        "code": "",
        "options": {
          "A": "5 / 2",
          "B": "5 % 2",
          "C": "2 / 5",
          "D": "5.0 / 2"
        },
        "answer": "C",
        "explanation": "两个整数相除执行整型除法截断小数部分：2 / 5 = 0；5 / 2 = 2；5 % 2 = 1；5.0 / 2 = 2.5。"
      },
      {
        "id": "ext-s2",
        "num": 2,
        "score": 2,
        "topic": "basic",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "已知 char ch = '5';，想判断 ch 是否为数字字符且避免范围连写错误，最规范的写法是（    ）。",
        "code": "",
        "options": {
          "A": "'0' <= ch <= '9'",
          "B": "ch >= '0' && ch <= '9'",
          "C": "ch <= '0' && ch >= '9'",
          "D": "ch >= 0 && ch <= 9"
        },
        "answer": "B",
        "explanation": "C 语言禁止关系运算符连写（A 恒为真）；C 条件自相矛盾恒为假；D 把数字字符 '0'~'9'（ASCII 48~57）误写成整数 0~9。"
      },
      {
        "id": "ext-s3",
        "num": 3,
        "score": 2,
        "topic": "basic",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "若要存储一个 11 位中国大陆手机号（如 13800138000），在常见 32 位 int 平台上最合适的类型与格式化占位符是（    ）。",
        "code": "",
        "options": {
          "A": "int 与 %d",
          "B": "short 与 %hd",
          "C": "long long 与 %lld",
          "D": "float 与 %f"
        },
        "answer": "C",
        "explanation": "32 位有符号 int 最大约 2.1×10^9（10 位），11 位手机号会溢出；float 只有约 7 位有效数字；应选 long long 配 %lld。"
      },
      {
        "id": "ext-s4",
        "num": 4,
        "score": 2,
        "topic": "basic",
        "difficulty": "hard",
        "source": "高频错题扩充",
        "stem": "已知 int x = 1, y = 2, z = 3;，执行条件表达式 int m = (x > y) ? x : (y > z ? y : z); 后，m 的值是（    ）。",
        "code": "",
        "options": {
          "A": "1",
          "B": "2",
          "C": "3",
          "D": "0"
        },
        "answer": "C",
        "explanation": "先判 x > y（1 > 2 为假），走冒号右侧 (y > z ? y : z)；再判 2 > 3 为假，取 z = 3。"
      },
      {
        "id": "ext-s5",
        "num": 5,
        "score": 2,
        "topic": "io",
        "difficulty": "easy",
        "source": "高频错题扩充",
        "stem": "多组测试输入中，每行读入两个整数 m 和 n，最稳妥且能防止死循环的循环头写法是（    ）。",
        "code": "",
        "options": {
          "A": "while (scanf(\"%d %d\", &m, &n))",
          "B": "while (scanf(\"%d %d\", &m, &n) != EOF)",
          "C": "while (scanf(\"%d %d\", &m, &n) == 2)",
          "D": "while (!scanf(\"%d %d\", &m, &n))"
        },
        "answer": "C",
        "explanation": "scanf 读几个数就判 == 几；裸返回值遇到 EOF(-1) 非零死循环，!= EOF 遇到格式不匹配返回 0 同样死循环。"
      },
      {
        "id": "ext-s6",
        "num": 6,
        "score": 2,
        "topic": "io",
        "difficulty": "easy",
        "source": "高频错题扩充",
        "stem": "使用 scanf 读入一个普通 char[] 字符串到数组 str 中，正确的写法是（    ）。",
        "code": "",
        "options": {
          "A": "scanf(\"%S\", str);",
          "B": "scanf(\"%s\", &str);",
          "C": "scanf(\"%s\", str);",
          "D": "scanf(\"%c\", str);"
        },
        "answer": "C",
        "explanation": "数组名 str 本身代表首元素地址，占位符必须是小写 %s；大写 %S 为非标准/宽字符写法，易导致类型不匹配。"
      },
      {
        "id": "ext-s7",
        "num": 7,
        "score": 2,
        "topic": "io",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "要安全地从标准输入读取一行可能包含空格的文本（缓冲区 char buf[100];），最推荐的库函数是（    ）。",
        "code": "",
        "options": {
          "A": "gets(buf);",
          "B": "fgets(buf, sizeof(buf), stdin);",
          "C": "scanf(\"%s\", buf);",
          "D": "getchar(buf);"
        },
        "answer": "B",
        "explanation": "gets() 不检查越界已在 C11 废除；scanf(\"%s\") 遇空格即停；fgets 可限定读取上限且支持含空格整行。"
      },
      {
        "id": "ext-s8",
        "num": 8,
        "score": 2,
        "topic": "io",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "语句 printf(\"%05d|%-5d\", 42, 42); 的输出结果为（    ）。",
        "code": "",
        "options": {
          "A": "00042|42   ",
          "B": "   42|00042",
          "C": "42000|   42",
          "D": "00042|   42"
        },
        "answer": "A",
        "explanation": "%05d 表示占 5 列不足左侧补 0（00042）；%-5d 中的负号表示左对齐，右侧补 3 个空格（42   ）。"
      },
      {
        "id": "ext-s9",
        "num": 9,
        "score": 2,
        "topic": "flow",
        "difficulty": "easy",
        "source": "课本核心扩充",
        "stem": "下列哪条语句在多层嵌套循环中可以立即跳出“当前所在的那一层”循环？（    ）",
        "code": "",
        "options": {
          "A": "continue;",
          "B": "break;",
          "C": "exit(0);",
          "D": "pass;"
        },
        "answer": "B",
        "explanation": "break 跳出当前层循环；continue 只结束本轮进入下一轮判断；exit(0) 会直接结束整个程序；C 语言没有 pass。"
      },
      {
        "id": "ext-s10",
        "num": 10,
        "score": 2,
        "topic": "flow",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "多组输入以 0 结束（如输入若干正整数，遇 0 终止且不处理 0），最规范的循环条件是（    ）。",
        "code": "",
        "options": {
          "A": "while (scanf(\"%d\", &n) != EOF)",
          "B": "while (scanf(\"%d\", &n) == 1 && n != 0)",
          "C": "while (n != 0 && scanf(\"%d\", &n) == 1)",
          "D": "while (scanf(\"%d\", &n) == 0)"
        },
        "answer": "B",
        "explanation": "必须先读入再判 n != 0，利用 && 短路保证读入失败或遇到哨兵 0 时立刻退出且不把 0 当有效数据。"
      },
      {
        "id": "ext-s11",
        "num": 11,
        "score": 2,
        "topic": "flow",
        "difficulty": "mid",
        "source": "课本核心扩充",
        "stem": "以下代码中，循环体共执行多少次？（    ）",
        "code": "int k = 10;\ndo {\n    k += 5;\n} while (k < 10);",
        "options": {
          "A": "0 次",
          "B": "1 次",
          "C": "2 次",
          "D": "死循环"
        },
        "answer": "B",
        "explanation": "do-while 先执行一次循环体（k 变为 15），再判断 k < 10 为假并退出，因此恰好执行 1 次。"
      },
      {
        "id": "ext-s12",
        "num": 12,
        "score": 2,
        "topic": "array",
        "difficulty": "easy",
        "source": "高频错题扩充",
        "stem": "已知 char s[10] = \"abc\";，若通过手动写入把字符串内所有 '\\0' 覆盖掉，再调用 strlen(s) 会（    ）。",
        "code": "",
        "options": {
          "A": "固定返回 4",
          "B": "固定返回 3",
          "C": "向后越界继续查找 '\\0'，结果未定义",
          "D": "编译报错"
        },
        "answer": "C",
        "explanation": "C 字符串以 '\\0' 结尾；若所有 '\\0' 都被覆盖，strlen 会继续向数组末尾之外读取直到偶遇 0 字节，属于未定义行为。"
      },
      {
        "id": "ext-s13",
        "num": 13,
        "score": 2,
        "topic": "array",
        "difficulty": "mid",
        "source": "课本核心扩充",
        "stem": "下列二维数组定义与初始化中，语法合法的是（    ）。",
        "code": "",
        "options": {
          "A": "int a[][] = {1, 2, 3, 4};",
          "B": "int a[2][] = {{1, 2}, {3, 4}};",
          "C": "int a[][2] = {{1}, {3, 4}};",
          "D": "int n = 2; int a[n][2] = {0};"
        },
        "answer": "C",
        "explanation": "二维数组初始化可省略行数但不可省略列数（A、B 错）；C99 变长数组不可使用初始化列表（D 错）；C 合法，a[0][1] 自动补 0。"
      },
      {
        "id": "ext-s14",
        "num": 14,
        "score": 2,
        "topic": "array",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "对长度为 n 的数组执行冒泡排序，内层循环比较相邻元素 a[j] 与 a[j + 1] 时，为防数组越界，j 的正确范围是（    ）。",
        "code": "",
        "options": {
          "A": "0 <= j < n",
          "B": "0 <= j <= n - i",
          "C": "0 <= j < n - 1 - i",
          "D": "0 <= j <= n"
        },
        "answer": "C",
        "explanation": "访问 a[j + 1] 必须保证 j + 1 <= n - 1 - i，即 j < n - 1 - i，否则会越界读写脏内存。"
      },
      {
        "id": "ext-s15",
        "num": 15,
        "score": 2,
        "topic": "func",
        "difficulty": "easy",
        "source": "课本核心扩充",
        "stem": "关于 C 语言中 static 修饰的局部变量，下列说法正确的是（    ）。",
        "code": "",
        "options": {
          "A": "每次调用函数时都会重新初始化一次",
          "B": "保存在静态存储区，函数返回后值仍然保留",
          "C": "可以在函数外部通过变量名直接访问",
          "D": "若未显式赋初值，默认是随机垃圾值"
        },
        "answer": "B",
        "explanation": "static 局部变量只初始化一次（未赋初值默认 0），作用域仍限本函数，但生存期贯穿整个程序运行。"
      },
      {
        "id": "ext-s16",
        "num": 16,
        "score": 2,
        "topic": "func",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "在文件顶部定义了全局变量 int n;，若又在 main 函数内写了 int n; scanf(\"%d\", &n);，则其他函数访问 n 时得到的值是（    ）。",
        "code": "",
        "options": {
          "A": "刚输入的整数值",
          "B": "全局变量初值 0（局部 n 遮蔽了全局 n）",
          "C": "编译器会禁止这种写法报错",
          "D": "上一个函数的返回值"
        },
        "answer": "B",
        "explanation": "同名局部变量会遮蔽全局变量，scanf 修改的是 main 的局部 n，其他函数看到的仍是全局 n（默认 0）。"
      },
      {
        "id": "ext-s17",
        "num": 17,
        "score": 2,
        "topic": "pointer",
        "difficulty": "hard",
        "source": "高频错题扩充",
        "stem": "在 C 语言中，动态分配的数组若想在原内存块基础上扩大容量，应使用哪个标准库函数？（    ）",
        "code": "",
        "options": {
          "A": "malloc",
          "B": "calloc",
          "C": "realloc",
          "D": "free"
        },
        "answer": "C",
        "explanation": "realloc(ptr, new_size) 用于调整已动态分配内存块的大小（并尽量保留原有内容）；注意应先用临时指针接收返回值防失败泄漏。"
      },
      {
        "id": "ext-s18",
        "num": 18,
        "score": 2,
        "topic": "pointer",
        "difficulty": "mid",
        "source": "课本核心扩充",
        "stem": "关于野指针和内存泄漏，下列说法正确的是（    ）。",
        "code": "",
        "options": {
          "A": "调用 free(p) 后，p 会自动变为 NULL",
          "B": "对同一个已 free 的指针重复 free(p) 是完全安全的",
          "C": "malloc 返回的地址不 free 就直接把指针覆盖掉，会造成内存泄漏",
          "D": "局部未初始化的指针变量默认一定指向 NULL"
        },
        "answer": "C",
        "explanation": "free(p) 后应手动 p = NULL；重复 free 非空指针属未定义行为（free(NULL) 才是安全的）；未初始化局部指针值为垃圾地址。"
      },
      {
        "id": "ext-s19",
        "num": 19,
        "score": 2,
        "topic": "struct",
        "difficulty": "mid",
        "source": "课本核心扩充",
        "stem": "已知 struct Point { int x, y; } a = {1, 2}, b;，以下操作合法的是（    ）。",
        "code": "",
        "options": {
          "A": "b = a;",
          "B": "if (a == b) printf(\"eq\");",
          "C": "printf(\"%d\", a + b);",
          "D": "scanf(\"%d\", &a);"
        },
        "answer": "A",
        "explanation": "C 语言允许同类型结构体变量之间直接整体赋值（b = a;），但不能直接用 == 或 + 比较/相加结构体。"
      },
      {
        "id": "ext-s20",
        "num": 20,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "课本核心扩充",
        "stem": "使用 fopen(\"data.bin\", \"rb+\") 打开已有二进制文件并连续写入后，想立刻从头读取刚写入的内容，必须先（    ）。",
        "code": "",
        "options": {
          "A": "调用 fclose 后重新用 w 打开",
          "B": "直接调用 fread，无需任何操作",
          "C": "调用 rewind(fp) 或 fseek/fflush 刷新并定位",
          "D": "调用 clearerr(fp)"
        },
        "answer": "C",
        "explanation": "C 标准规定可读写流在写与读之间切换时，中间必须插入 fseek、rewind 或 fflush 等定位/刷新调用，否则为未定义行为。"
      }
    ],
    "blank": [
      {
        "id": "paper1-b1",
        "num": 1,
        "score": 2,
        "topic": "basic",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "已知 int a, b;，执行 a = (3 + 2, 4 * 5); 后，a 的值为 __________；执行 b = 3 + 2, 4 * 5; 后，b 的值为 __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "20",
            "accepts": [
              "20"
            ]
          },
          {
            "index": 2,
            "answer": "5",
            "accepts": [
              "5"
            ]
          }
        ],
        "rawAnswer": "20 ； 5",
        "explanation": "赋值运算符 = 的优先级高于逗号运算符 ,！带括号时先算完逗号表达式（取最右值 20）再赋给 a；不带括号时先执行 b = 3 + 2（得 5），4 * 5 的结果被丢弃。"
      },
      {
        "id": "paper1-b2",
        "num": 2,
        "score": 2,
        "topic": "array",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "调用库函数 strcpy(s1, s2) 时，传入的两个参数本质上是字符数组的 __________；该函数的作用是将 __________ 中的字符串（连同末尾 '\\0'）复制到另一个数组中。",
        "blanks": [
          {
            "index": 1,
            "answer": "首地址",
            "accepts": [
              "首地址",
              "地址",
              "指针",
              "首元素地址",
              "起始地址"
            ]
          },
          {
            "index": 2,
            "answer": "s2",
            "accepts": [
              "s2"
            ]
          }
        ],
        "rawAnswer": "首地址（或 地址） ； s2",
        "explanation": "C 语言字符串库函数接收的参数都是字符地址（char *）；strcpy(dest, src) 第 1 个参数是目标数组，第 2 个参数是源字符串，方向千万不能写反（【历史踩坑关联】）。"
      },
      {
        "id": "paper1-b3",
        "num": 3,
        "score": 2,
        "topic": "pointer",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "动态申请 n 个 int 型元素的连续内存，应写 int *p = (int *)malloc(____________);；使用完毕调用 free(p); 后，为防止出现野指针，通常紧接着写 __________;。",
        "blanks": [
          {
            "index": 1,
            "answer": "n * sizeof(int)",
            "accepts": [
              "n * sizeof(int)",
              "sizeof(int)*n",
              "n * sizeof(*p)",
              "sizeof(*p) * n"
            ]
          },
          {
            "index": 2,
            "answer": "p = NULL",
            "accepts": [
              "p = NULL"
            ]
          }
        ],
        "rawAnswer": "n * sizeof(int) ； p = NULL",
        "explanation": "malloc 参数是申请的总字节数，所以要乘 sizeof(int)；free 仅归还内存不会自动清空指针变量，手动置 NULL 可杜绝野指针误用。"
      },
      {
        "id": "paper1-b4",
        "num": 4,
        "score": 2,
        "topic": "struct",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "已知 struct Stu { int id; double score; } s = {101, 92.5}, *p = &s;，成员访问表达式 p->score 的等价写法为 ____________。",
        "blanks": [
          {
            "index": 1,
            "answer": "(*p).score",
            "accepts": [
              "(*p).score"
            ]
          }
        ],
        "rawAnswer": "(*p).score",
        "explanation": "成员运算符 . 的优先级高于解引用 *，必须加括号写成 (*p).score；若写成 *p.score 会被编译器解析为 *(p.score) 而报错。"
      },
      {
        "id": "paper1-b5",
        "num": 5,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "用 fgetc(fp) 读取文件字符时，接收返回值的变量规范类型应为 __________；调用 rewind(fp); 等价于调用 fseek(fp, 0L, __________);。",
        "blanks": [
          {
            "index": 1,
            "answer": "int",
            "accepts": [
              "int"
            ]
          },
          {
            "index": 2,
            "answer": "SEEK_SET",
            "accepts": [
              "SEEK_SET",
              "0",
              "0L"
            ]
          }
        ],
        "rawAnswer": "int ； SEEK_SET（写 0 也对）",
        "explanation": "fgetc 返回 0~255 或 EOF(-1) 共 257 种状态，必须用 int 接收才能区分字节 0xFF 与 EOF；SEEK_SET（数值 0）表示从文件开头偏移 0 字节。"
      },
      {
        "id": "paper2-b1",
        "num": 1,
        "score": 2,
        "topic": "pointer",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "已知 int a[4] = {10, 20, 30, 40}, *p = &a[3];，则表达式 p - a 的值为 __________，表达式 *(p - 2) 的值为 __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "3",
            "accepts": [
              "3"
            ]
          },
          {
            "index": 2,
            "answer": "20",
            "accepts": [
              "20"
            ]
          }
        ],
        "rawAnswer": "3 ； 20",
        "explanation": "同数组指针相减按元素个数算，&a[3] - &a[0] = 3；p - 2 指向 a[1]，解引用得 20。"
      },
      {
        "id": "paper2-b2",
        "num": 2,
        "score": 2,
        "topic": "pointer",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "在 <stdlib.h> 中，能够动态申请内存并自动将所有字节初始化为 0 的函数是 __________；若 void *vp 指向一个 int 变量，强转并解引用取出该整数值的表达式为 ____________。",
        "blanks": [
          {
            "index": 1,
            "answer": "calloc",
            "accepts": [
              "calloc",
              "calloc()"
            ]
          },
          {
            "index": 2,
            "answer": "*(int *)vp",
            "accepts": [
              "*(int *)vp",
              "*((int *)vp)"
            ]
          }
        ],
        "rawAnswer": "calloc ； *(int *)vp",
        "explanation": "malloc 不清零（里头是垃圾值），calloc(count, size) 会全部清零；void * 不能直接解引用，先强转为 (int *) 再加 * 取值。"
      },
      {
        "id": "paper2-b3",
        "num": 3,
        "score": 2,
        "topic": "func",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "为防止头文件被重复包含，通常在头文件顶部写 __________ UTILS_H，紧接着写 #define UTILS_H，并在文件末尾写 __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "#ifndef",
            "accepts": [
              "#ifndef"
            ]
          },
          {
            "index": 2,
            "answer": "#endif",
            "accepts": [
              "#endif"
            ]
          }
        ],
        "rawAnswer": "#ifndef ； #endif",
        "explanation": "经典头文件保护三件套：#ifndef 宏名 / #define 宏名 / ... / #endif（“如果没定义就定义并编译，已定义就整段跳过”）。"
      },
      {
        "id": "paper2-b4",
        "num": 4,
        "score": 2,
        "topic": "struct",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "已知嵌套结构体 struct Date { int y, m, d; }; struct Student { char name[10]; struct Date birth; } stu = {\"Tom\", {2006, 5, 1}}, *p = &stu;，用指针 p 访问出生年份的表达式为 ____________。",
        "blanks": [
          {
            "index": 1,
            "answer": "p->birth.y",
            "accepts": [
              "p->birth.y",
              "(*p).birth.y"
            ]
          }
        ],
        "rawAnswer": "p->birth.y（或 (*p).birth.y）",
        "explanation": "p 是结构体指针用 -> 取出成员 birth（它是 struct Date 值变量，不是指针！），所以再往下访问年份 y 必须用点运算符 .。"
      },
      {
        "id": "paper2-b5",
        "num": 5,
        "score": 2,
        "topic": "file",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "二进制文件 stu.dat 中依次存放着 10 个 struct Student 记录，以 \"rb+\" 打开后直接定位到第 4 条记录（下标 3）开头的语句是 fseek(fp, ________________________, SEEK_SET);；ftell(fp) 调用出错时返回 __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "3L * sizeof(struct Student)",
            "accepts": [
              "3L * sizeof(struct Student)",
              "3*sizeof(struct Student)",
              "sizeof(struct Student) * 3",
              "3L * (long)sizeof(struct Student)",
              "3 * (long)sizeof(struct Student)",
              "sizeof(struct Student) * 3L",
              "(long)(3 * sizeof(struct Student))"
            ]
          },
          {
            "index": 2,
            "answer": "-1L",
            "accepts": [
              "-1L",
              "-1"
            ]
          }
        ],
        "rawAnswer": "3L * sizeof(struct Student) ； -1L",
        "explanation": "第 4 条记录下标为 3，前面跳过 3 条完整结构体；offset 参数是 long 型，乘 3L 防止溢出并匹配参数类型；ftell 返回 long，失败返回 -1L。"
      },
      {
        "id": "fileio-b1",
        "num": 1,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "fopen 打开文件失败时返回 ______________；fgetc 和 fputc 出错或遇到文件尾时通常返回 ______________；fgets 读到文件尾且未读入任何字符时返回 ______________。",
        "blanks": [
          {
            "index": 1,
            "answer": "NULL",
            "accepts": [
              "NULL",
              "0"
            ]
          },
          {
            "index": 2,
            "answer": "EOF",
            "accepts": [
              "EOF",
              "-1"
            ]
          },
          {
            "index": 3,
            "answer": "NULL",
            "accepts": [
              "NULL",
              "0"
            ]
          }
        ],
        "rawAnswer": "NULL ； EOF ； NULL",
        "explanation": "标准答案：NULL ； EOF ； NULL"
      },
      {
        "id": "fileio-b2",
        "num": 2,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "rewind(fp); 的功能等价于调用 fseek(fp, ____________, ____________);。",
        "blanks": [
          {
            "index": 1,
            "answer": "0L",
            "accepts": [
              "0L",
              "0"
            ]
          },
          {
            "index": 2,
            "answer": "SEEK_SET",
            "accepts": [
              "SEEK_SET",
              "0"
            ]
          }
        ],
        "rawAnswer": "0L ； SEEK_SET（写 0 也对）",
        "explanation": "标准答案：0L ； SEEK_SET（写 0 也对）"
      },
      {
        "id": "fileio-b3",
        "num": 3,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "使用 fseek(fp, offset, origin) 时，offset 的类型是 ______________；origin 的三个符号常量 SEEK_SET、SEEK_CUR、SEEK_END 对应的整数值分别是 0、1、2，其中相对文件当前位置偏移应选 ______________。",
        "blanks": [
          {
            "index": 1,
            "answer": "long",
            "accepts": [
              "long",
              "long int"
            ]
          },
          {
            "index": 2,
            "answer": "SEEK_CUR",
            "accepts": [
              "SEEK_CUR",
              "1"
            ]
          }
        ],
        "rawAnswer": "long ； SEEK_CUR（写 1 也对）",
        "explanation": "标准答案：long ； SEEK_CUR（写 1 也对）"
      },
      {
        "id": "fileio-b4",
        "num": 4,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "现有语句 fread(buffer, size, count, fp);，若要从文件中一次性读取 n 个 double 类型元素到数组 arr 中，应写成 fread(________, ________________, ________, fp);。",
        "blanks": [
          {
            "index": 1,
            "answer": "arr",
            "accepts": [
              "arr",
              "&arr[0]"
            ]
          },
          {
            "index": 2,
            "answer": "sizeof(double)",
            "accepts": [
              "sizeof(double)",
              "sizeof(*arr)",
              "sizeof(arr[0])"
            ]
          },
          {
            "index": 3,
            "answer": "n",
            "accepts": [
              "n"
            ]
          }
        ],
        "rawAnswer": "arr ； sizeof(double) ； n",
        "explanation": "标准答案：arr ； sizeof(double) ； n"
      },
      {
        "id": "fileio-b5",
        "num": 5,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "在使用 \"r+\"、\"w+\"、\"a+\" 等可读写模式操作同一文件时，从写操作切换为读操作可用 ______________、______________ 或 fflush；从读操作切换为写操作则需插入定位函数（如 fseek/rewind/fsetpos），否则属于未定义行为。",
        "blanks": [
          {
            "index": 1,
            "answer": "fseek",
            "accepts": [
              "fseek",
              "rewind",
              "fsetpos",
              "fseek()",
              "rewind()",
              "fsetpos()"
            ]
          },
          {
            "index": 2,
            "answer": "rewind",
            "accepts": [
              "rewind",
              "fseek",
              "fsetpos",
              "fseek()",
              "rewind()",
              "fsetpos()"
            ]
          }
        ],
        "rawAnswer": "fseek ； rewind（两空顺序可互换）",
        "explanation": "按 C99 标准：写切读可用 fflush/fseek/rewind/fsetpos；读切写（未到 EOF）必须调用 fseek/rewind/fsetpos 等定位函数，对输入流调用 fflush 属于未定义行为。两空顺序可互换且不要填重复函数。"
      },
      {
        "id": "fileio-b6",
        "num": 6,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "fscanf 函数成功执行时返回的是 __________________________________。",
        "blanks": [
          {
            "index": 1,
            "answer": "成功赋值的输入项个数",
            "accepts": [
              "成功赋值的输入项个数",
              "成功读取并赋值的输入项个数",
              "成功匹配的项数",
              "成功赋值的项数",
              "成功读入的项数"
            ]
          }
        ],
        "rawAnswer": "成功赋值的输入项个数（若在赋值任何项前到达文件尾或出错，则返回 EOF）",
        "explanation": "标准答案：成功赋值的输入项个数（若在赋值任何项前到达文件尾或出错，则返回 EOF）"
      },
      {
        "id": "ext-b1",
        "num": 1,
        "score": 2,
        "topic": "basic",
        "difficulty": "easy",
        "source": "高频错题扩充",
        "stem": "已知 int x = 238;，取其十位数字的表达式为 __________；要把 x 更新为去掉个位后的值，应写复合赋值语句 __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "x / 10 % 10",
            "accepts": [
              "x/10%10",
              "(x / 10) % 10",
              "(x/10)%10",
              "(x % 100) / 10",
              "x % 100 / 10"
            ]
          },
          {
            "index": 2,
            "answer": "x /= 10",
            "accepts": [
              "x/=10",
              "x = x / 10",
              "x=x/10"
            ]
          }
        ],
        "rawAnswer": "x / 10 % 10 ； x /= 10",
        "explanation": "先整除 10 去掉个位得 23，再 % 10 得十位 3；注意单独写 x / 10 不会修改 x，必须赋值回去。"
      },
      {
        "id": "ext-b2",
        "num": 2,
        "score": 2,
        "topic": "io",
        "difficulty": "easy",
        "source": "高频错题扩充",
        "stem": "若希望先读入整数 n 再跳过回车读入字符 ch，应写 scanf(\"%d__________\", &n, &ch);；若要整行读入 stdin 后去掉末尾可能存在的换行符，常用 str[strcspn(str, \"__________\")] = '\\0';。",
        "blanks": [
          {
            "index": 1,
            "answer": " %c",
            "accepts": [
              " %c"
            ],
            "preserveSpace": true
          },
          {
            "index": 2,
            "answer": "\\r\\n",
            "accepts": [
              "\\n",
              "\\r\\n",
              "\\n\\r"
            ]
          }
        ],
        "rawAnswer": " %c ； \\r\\n（写 \\n 也对）",
        "explanation": "%c 前必须加空格才能跳过空白字符与回车；strcspn(str, \"\\r\\n\") 可同时兼容 Windows 的 CRLF 和 Linux 的 LF。"
      },
      {
        "id": "ext-b3",
        "num": 3,
        "score": 2,
        "topic": "flow",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "判断整数 y 是否为闰年（能被 4 整除且不能被 100 整除，或者能被 400 整除）的 C 语言条件表达式为 __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "(y % 4 == 0 && y % 100 != 0) || (y % 400 == 0)",
            "accepts": [
              "(y%4==0&&y%100!=0)||(y%400==0)",
              "y%4==0&&y%100!=0||y%400==0",
              "(y % 4 == 0 && y % 100 != 0) || y % 400 == 0",
              "y%400==0||(y%4==0&&y%100!=0)",
              "(y%400==0)||(y%4==0&&y%100!=0)",
              "y%400==0||y%4==0&&y%100!=0",
              "(y%100!=0&&y%4==0)||y%400==0"
            ]
          }
        ],
        "rawAnswer": "(y % 4 == 0 && y % 100 != 0) || (y % 400 == 0)",
        "explanation": "&& 优先级高于 ||，加上括号可读性最好，记得判断相等用双等号 ==。"
      },
      {
        "id": "ext-b4",
        "num": 4,
        "score": 2,
        "topic": "array",
        "difficulty": "easy",
        "source": "课本核心扩充",
        "stem": "比较两个字符串 s1 和 s2 内容是否完全相等，应写 __________ == 0；获取字符串有效字符个数（不含末尾 '\\0'）的函数是 __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "strcmp(s1, s2)",
            "accepts": [
              "strcmp(s1,s2)",
              "strcmp(s2, s1)",
              "strcmp(s2,s1)"
            ]
          },
          {
            "index": 2,
            "answer": "strlen",
            "accepts": [
              "strlen",
              "strlen()",
              "strlen(s)",
              "strlen(s1)"
            ]
          }
        ],
        "rawAnswer": "strcmp(s1, s2) ； strlen",
        "explanation": "切忌把 strcmp 写成 strcpy，也不要用 s1 == s2 比较字符数组内容；strlen 计算长度不含 '\\0'。"
      },
      {
        "id": "ext-b5",
        "num": 5,
        "score": 2,
        "topic": "array",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "每组多组测试开始前，将整型数组 cnt[100] 所有字节快速清零可调用 __________（需包含 <string.h>）。",
        "blanks": [
          {
            "index": 1,
            "answer": "memset(cnt, 0, sizeof(cnt))",
            "accepts": [
              "memset(cnt,0,sizeof(cnt))",
              "memset(cnt, 0, 100 * sizeof(int))",
              "memset(cnt, 0, sizeof(int) * 100)",
              "memset",
              "memset()"
            ]
          }
        ],
        "rawAnswer": "memset(cnt, 0, sizeof(cnt))",
        "explanation": "memset 按字节填充，清零时第三个参数传数组总字节数 sizeof(cnt)；注意不能用 memset 初始化 int 数组为 1！"
      },
      {
        "id": "ext-b6",
        "num": 6,
        "score": 2,
        "topic": "func",
        "difficulty": "mid",
        "source": "课本核心扩充",
        "stem": "定义一个安全的求平方带参宏，避免展开优先级与副作用外至少应给参数和整体加括号：#define SQ(x) __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "((x) * (x))",
            "accepts": [
              "((x)*(x))",
              "((x) * (x))"
            ]
          }
        ],
        "rawAnswer": "((x) * (x))",
        "explanation": "若只写 x * x，SQ(1 + 2) 会展开成 1 + 2 * 1 + 2 = 5；若少了最外层括号，10 / SQ(2) 会变成 10 / 2 * 2 = 10。"
      },
      {
        "id": "ext-b7",
        "num": 7,
        "score": 2,
        "topic": "pointer",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "已知函数 void swap(int *a, int *b) 用于交换两个外部整数，函数体第 1 句保存 *a 为 int t = *a;，第 2 句是 __________，第 3 句是 __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "*a = *b",
            "accepts": [
              "*a=*b",
              "*a = *b;"
            ]
          },
          {
            "index": 2,
            "answer": "*b = t",
            "accepts": [
              "*b=t",
              "*b = t;"
            ]
          }
        ],
        "rawAnswer": "*a = *b ； *b = t",
        "explanation": "通过指针修改调用方变量值必须解引用（加 *）；若写成 a = b 仅改了形参指针指向，对外部毫无影响。"
      },
      {
        "id": "ext-b8",
        "num": 8,
        "score": 2,
        "topic": "pointer",
        "difficulty": "hard",
        "source": "课本核心扩充",
        "stem": "定义一个指向“返回类型为 double、形参为 (int, int)”的函数的指针变量 fp，声明语句为 __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "double (*fp)(int, int)",
            "accepts": [
              "double(*fp)(int,int)",
              "double (*fp)(int, int);"
            ]
          }
        ],
        "rawAnswer": "double (*fp)(int, int)",
        "explanation": "(*fp) 的括号必不可少，否则 double *fp(int, int); 会被解析为返回 double * 的函数声明。"
      },
      {
        "id": "ext-b9",
        "num": 9,
        "score": 2,
        "topic": "struct",
        "difficulty": "mid",
        "source": "课本核心扩充",
        "stem": "在单链表中，若要在节点 cur 之后插入新节点 p，防止断链的两条赋值语句顺序必须是：先 __________，再 __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "p->next = cur->next",
            "accepts": [
              "p->next=cur->next",
              "p->next = cur->next;"
            ]
          },
          {
            "index": 2,
            "answer": "cur->next = p",
            "accepts": [
              "cur->next=p",
              "cur->next = p;"
            ]
          }
        ],
        "rawAnswer": "p->next = cur->next ； cur->next = p",
        "explanation": "必须先让新节点 p 牵住原后继 cur->next，再改写 cur->next 指向 p；写反会导致原后半条链表丢失！"
      },
      {
        "id": "ext-b10",
        "num": 10,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "课本核心扩充",
        "stem": "已知已打开文件指针 fp，将结构数组 s 的 1 个元素（sizeof(Stu) 字节）写入文件时，fwrite 成功返回 __________；若要从当前位置向前退 1 个结构体，最安全偏移应写 __________。",
        "blanks": [
          {
            "index": 1,
            "answer": "1",
            "accepts": [
              "1"
            ]
          },
          {
            "index": 2,
            "answer": "-(long)sizeof(Stu)",
            "accepts": [
              "-(long)sizeof(Stu)",
              "-1L*(long)sizeof(Stu)",
              "-(long)sizeof(struct Stu)",
              "-1L*(long)sizeof(struct Stu)",
              "-(long)sizeof(*s)",
              "-(long)sizeof(s[0])"
            ]
          }
        ],
        "rawAnswer": "1 ； -(long)sizeof(Stu)",
        "explanation": "fwrite 返回成功写入的数据项个数；sizeof 返回无符号 size_t，直接加负号会溢出成极大正数，务必先强转 long。"
      }
    ],
    "judge": [
      {
        "id": "paper1-j1",
        "num": 1,
        "score": 2,
        "topic": "basic",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "在 C 语言中，语句 char ch, int num; 可以合法地在同一行同时定义字符型和整型变量。",
        "answer": "F",
        "explanation": "【历史踩坑关联】不同类型变量声明之间必须用分号 ; 分隔，正确写法是 char ch; int num;。"
      },
      {
        "id": "paper1-j2",
        "num": 2,
        "score": 2,
        "topic": "io",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "循环头 while (scanf(\"%d\", &n)) 可以在输入结束遇到 EOF 时正确退出循环。",
        "answer": "F",
        "explanation": "【高频历史踩坑】EOF 通常是 -1，在 C 语言中非零即为“真”！输入结束时反而死循环。正确写法是判断等于读取项数：while (scanf(\"%d\", &n) == 1)。"
      },
      {
        "id": "paper1-j3",
        "num": 3,
        "score": 2,
        "topic": "array",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "在 C99 标准下，定义变长数组 int a[n]; 时不允许使用初始化列表（如 = {0}）对其进行初始化，且使用前需确保 n > 0。",
        "answer": "T",
        "explanation": "表述正确。C99 规定变长数组（VLA，如 int a[n];）的长度在运行时才确定，定义时不允许使用初始化列表 {0}，且使用前须确保 n > 0。"
      },
      {
        "id": "paper1-j4",
        "num": 4,
        "score": 2,
        "topic": "pointer",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "若指针 p 指向数组 int num[10] 的元素，可以使用 p = (p + 1) % 10; 让指针循环回到数组开头。",
        "answer": "F",
        "explanation": "【历史踩坑关联】C 语言禁止对指针执行取模 % 运算！循环绕回开头应写：p++; if (p == num + 10) p = num;。"
      },
      {
        "id": "paper1-j5",
        "num": 5,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "stem": "在 Windows 环境下，由于 C 字符串中反斜杠 \\ 是转义字符，使用 fopen 打开 D:\\test\\a.txt 时可将路径写成 \"D:\\\\test\\\\a.txt\" 或 \"D:/test/a.txt\"。",
        "answer": "T",
        "explanation": "表述正确。若直接写单反斜杠 \"D:\\test\\a.txt\"，其中 \\t 会被转义成制表符、\\a 会被转义成响铃符，因此必须写成双反斜杠 \\\\ 或正斜杠 /。"
      },
      {
        "id": "paper2-j1",
        "num": 1,
        "score": 2,
        "topic": "basic",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "已知 int x = 27;，单独执行语句 x % 10; 后，变量 x 的值会变成 7。",
        "answer": "F",
        "explanation": "【历史踩坑关联】x % 10; 只计算了余数但没有存回变量 x！必须写成复合赋值 x %= 10; 或 x = x % 10;。"
      },
      {
        "id": "paper2-j2",
        "num": 2,
        "score": 2,
        "topic": "array",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "已知 char a[10] = \"cat\", b[10] = \"dog\";，执行 strcmp(a, b); 后，数组 a 的内容会被修改为 \"dog\"。",
        "answer": "F",
        "explanation": "【strcmp 与 strcpy 互写易错点】strcmp 只负责“比较”大小并返回一个整数，绝不会修改数组 a 的内容！要复制字符串得用 strcpy(a, b);。"
      },
      {
        "id": "paper2-j3",
        "num": 3,
        "score": 2,
        "topic": "func",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "在 C 语言中，f(g(2), h(3)) 这种把一个函数调用的返回值直接作为另一个函数实参的嵌套调用是合法的。",
        "answer": "T",
        "explanation": "C 语言支持任意合法的函数嵌套调用（先分别求 g(2) 与 h(3) 的返回值，再作为实参传入 f）；不支持的只是“嵌套定义”。"
      },
      {
        "id": "paper2-j4",
        "num": 4,
        "score": 2,
        "topic": "pointer",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "已知 int x = 5, *p = &x, **pp = &p;，执行 **pp = 9; 后，变量 x 的值会变为 9。",
        "answer": "T",
        "explanation": "pp 保存 p 的地址，*pp 就是 p（即 &x），再解引用一次 **pp 就是 x 本身，所以 **pp = 9; 直接把 x 改成了 9。"
      },
      {
        "id": "paper2-j5",
        "num": 5,
        "score": 2,
        "topic": "file",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "stem": "函数 fputs(\"hello\", fp); 会自动在输出字符串后追加换行符 '\\n'，而 puts(\"hello\"); 不会自动追加换行符。",
        "answer": "F",
        "explanation": "刚好说反啦！fputs 不会自动加 '\\n'（也不写入 '\\0'），而 puts 会在输出结束后自动追加一个换行符 '\\n'。"
      },
      {
        "id": "fileio-j1",
        "num": 1,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "在 C 语言中，fscanf 和 fprintf 通常用于文本文件的格式化读写，不宜直接用来按内存原样读写二进制结构体。",
        "answer": "T",
        "explanation": "虽然 C99 允许对二进制流调用 fscanf/fprintf，但它们会做文本格式化转换，不会按内存二进制原样读写结构体；二进制结构体应使用 fread/fwrite。"
      },
      {
        "id": "fileio-j2",
        "num": 2,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "以 \"r\" 方式打开文件后，执行 fputc('a', fp) 一定会导致编译报错。",
        "answer": "F",
        "explanation": "编译能正常通过，但运行时写入失败并返回 EOF，同时设置错误标志。"
      },
      {
        "id": "fileio-j3",
        "num": 3,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "执行 fgets(str, 10, fp); 读取一行内容为 \"abc\\n\" 的文本时，str 中实际保存的是 \"abc\\n\\0\"。",
        "answer": "T",
        "explanation": "fgets 会保留读到的换行符 '\\n' 并自动在末尾补 '\\0'。"
      },
      {
        "id": "fileio-j4",
        "num": 4,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "fwrite(a, 1, 20, fp) 与 fwrite(a, 20, 1, fp) 在磁盘上写入的字节总数相同；但当只写入 15 字节就遇错时，前者返回 15，后者返回 0。",
        "answer": "T",
        "explanation": "写入总字节数都是 20；出错时返回值按单个数据项 size 计。"
      },
      {
        "id": "fileio-j5",
        "num": 5,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "调用 fseek(fp, 0L, SEEK_SET) 和 rewind(fp) 都会把文件位置指针移回开头，而且二者都具有整型返回值用于判断是否成功。",
        "answer": "F",
        "explanation": "fseek 返回 int（成功 0，失败非零）；rewind 的返回值类型是 void（无返回值）！"
      },
      {
        "id": "fileio-j6",
        "num": 6,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "只要在每次 fgetc 前先检查 while (!feof(fp))，就能保证循环次数恰好等于文件中的字符总数，不会多读一次。",
        "answer": "F",
        "explanation": "feof 滞后触发：读完最后一个字符时 EOF 标志仍为 0，再多读一次越界后才变非零。"
      },
      {
        "id": "fileio-j7",
        "num": 7,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "ftell(fp) 出错时返回 -1L。",
        "answer": "T",
        "explanation": "ftell 返回类型为 long，失败返回 -1L。"
      },
      {
        "id": "fileio-j8",
        "num": 8,
        "score": 2,
        "topic": "file",
        "difficulty": "mid",
        "source": "文件操作专项",
        "stem": "文件一旦用 fclose(fp) 关闭后，原来指向它的 fp 变量就会自动被系统赋值为 NULL。",
        "answer": "F",
        "explanation": "fclose 不会自动把指针置为 NULL，释放后 fp 成野指针，建议手动写 fp = NULL;"
      },
      {
        "id": "ext-j1",
        "num": 1,
        "score": 2,
        "topic": "basic",
        "difficulty": "easy",
        "source": "高频错题扩充",
        "stem": "在 C 语言中，表达式 'A' + 32 的值是小写字母 'a'（ASCII 97）。",
        "answer": "T",
        "explanation": "大写字母 'A' 为 65，加 32 得到 97 即 'a'。"
      },
      {
        "id": "ext-j2",
        "num": 2,
        "score": 2,
        "topic": "basic",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "表达式 1 && 0 || 1 的运算结果是 1。",
        "answer": "T",
        "explanation": "&& 优先级高于 ||，按 (1 && 0) || 1 -> 0 || 1 -> 1 计算。"
      },
      {
        "id": "ext-j3",
        "num": 3,
        "score": 2,
        "topic": "basic",
        "difficulty": "easy",
        "source": "课本核心扩充",
        "stem": "在 C 语言中，逗号运算符的优先级是所有运算符中最低的。",
        "answer": "T",
        "explanation": "逗号运算符优先级最低，甚至低于赋值运算符 =。"
      },
      {
        "id": "ext-j4",
        "num": 4,
        "score": 2,
        "topic": "io",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "执行 scanf(\"%[^\\n]\", s); 后，末尾的换行符 '\\n' 会自动从输入缓冲区中被取走丢弃。",
        "answer": "F",
        "explanation": "%[^\\n] 读到换行符即停止并把它留在缓冲区里，下一轮读取若不清缓冲会直接卡住或读空。"
      },
      {
        "id": "ext-j5",
        "num": 5,
        "score": 2,
        "topic": "io",
        "difficulty": "easy",
        "source": "课本核心扩充",
        "stem": "调用 printf(\"%d\", 3.14); 会自动把浮点数 3.14 四舍五入打印成 3。",
        "answer": "F",
        "explanation": "%d 与 double 参数类型不匹配，属于未定义行为（会输出乱码数值）。"
      },
      {
        "id": "ext-j6",
        "num": 6,
        "score": 2,
        "topic": "flow",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "在 switch 语句中，default 分支必须写在所有 case 的最后面，否则编译报错。",
        "answer": "F",
        "explanation": "default 可以放在 switch 中的任意位置，但同样需要注意是否写 break 防穿透。"
      },
      {
        "id": "ext-j7",
        "num": 7,
        "score": 2,
        "topic": "flow",
        "difficulty": "easy",
        "source": "课本核心扩充",
        "stem": "for (int i = 0; i < 5; i++) 与 for (int i = 0; i < 5; ++i) 在循环执行次数上完全相同。",
        "answer": "T",
        "explanation": "当自增表达式独立作为循环更新子句且不使用返回值时，前自增与后自增效果完全一致。"
      },
      {
        "id": "ext-j8",
        "num": 8,
        "score": 2,
        "topic": "array",
        "difficulty": "mid",
        "source": "高频错题扩充",
        "stem": "已知 char a[10] = \"hi\", b[10] = \"ok\";，可以直接写 a = b; 把字符串复制到 a 中。",
        "answer": "F",
        "explanation": "数组名是地址常量，不能出现在赋值号左侧；应调用 strcpy(a, b);。"
      },
      {
        "id": "ext-j9",
        "num": 9,
        "score": 2,
        "topic": "array",
        "difficulty": "mid",
        "source": "课本核心扩充",
        "stem": "对于 char s[20] = \"abc\";，sizeof(s) 等于 20，而 strlen(s) 等于 3。",
        "answer": "T",
        "explanation": "sizeof 求整个数组分配的字节容量（20），strlen 求到 '\\0' 为止的有效字符数（3）。"
      },
      {
        "id": "ext-j10",
        "num": 10,
        "score": 2,
        "topic": "func",
        "difficulty": "mid",
        "source": "课本核心扩充",
        "stem": "递归函数如果没有正确的终止条件（递归出口），通常会引发栈溢出（Stack Overflow）。",
        "answer": "T",
        "explanation": "每次递归调用都会压栈保存现场，无出口会耗尽调用栈空间。"
      },
      {
        "id": "ext-j11",
        "num": 11,
        "score": 2,
        "topic": "func",
        "difficulty": "easy",
        "source": "课本核心扩充",
        "stem": "宏定义 #define PI 3.14 在编译的“链接”阶段进行类型检查和数值计算。",
        "answer": "F",
        "explanation": "宏定义是在“预处理”阶段进行纯文本替换，不做类型检查。"
      },
      {
        "id": "ext-j12",
        "num": 12,
        "score": 2,
        "topic": "pointer",
        "difficulty": "hard",
        "source": "课本核心扩充",
        "stem": "函数可以安全地返回一个指向其内部普通局部变量（非 static）的指针供调用方长期使用。",
        "answer": "F",
        "explanation": "普通局部变量随函数返回被销毁，返回其地址会得到悬空（野）指针，解引用属未定义行为。"
      },
      {
        "id": "ext-j13",
        "num": 13,
        "score": 2,
        "topic": "struct",
        "difficulty": "mid",
        "source": "课本核心扩充",
        "stem": "在常见内存对齐规则下，结构体 struct A { char c; int i; }; 的大小通常大于 sizeof(char) + sizeof(int) = 5。",
        "answer": "T",
        "explanation": "为了 CPU 高效访问，int 成员通常会按 4 字节对齐，c 后会填充 3 字节，故 sizeof(struct A) 通常为 8。"
      },
      {
        "id": "ext-j14",
        "num": 14,
        "score": 2,
        "topic": "file",
        "difficulty": "easy",
        "source": "课本核心扩充",
        "stem": "使用 \"w\" 模式打开一个已存在且非空的文件时，文件原有内容会被立即清空。",
        "answer": "T",
        "explanation": "\"w\" 与 \"w+\" 在文件已存在时都会截断清空原内容；想保留原内容追加应使用 \"a\" 或 \"a+\"。"
      }
    ],
    "reading": [
      {
        "id": "paper1-r1",
        "num": 1,
        "score": 5,
        "topic": "basic",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "title": "优先级 + 短路 + 前/后自增",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint main(void) {\n    int a = 1, b = 2, c = 3;\n    int r1 = (a > b) && (++b > 0);\n    int r2 = (a < b) || (++c > 0);\n    int r3 = a++ + ++b;\n    printf(\"%d %d %d | %d %d %d\\n\", r1, r2, r3, a, b, c);\n    return 0;\n}",
        "answer": "0 1 4 | 2 3 3",
        "explanation": "初始 a=1, b=2, c=3。第 1 行 (a > b) 为假，&& 短路，右侧 ++b 不执行，r1=0，b 仍为 2。第 2 行 (a < b) 为真，|| 短路，右侧 ++c 不执行，r2=1，c 仍为 3。第 3 行 a++ 先取 1（算完 a 变 2），++b 先自增为 3 再取值，r3 = 1 + 3 = 4。最终输出 0 1 4 | 2 3 3。"
      },
      {
        "id": "paper1-r2",
        "num": 2,
        "score": 5,
        "topic": "flow",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "title": "字符 for 循环 + continue + switch 穿透",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint main(void) {\n    int score = 0;\n    for (char ch = 'A'; ch <= 'E'; ch++) {\n        if (ch == 'C') continue;\n        switch (ch) {\n            case 'A':\n                score += 1;\n                break;\n            case 'B':\n                score += 2;\n            case 'D':\n                score += 3;\n                break;\n            default:\n                score += 5;\n                break;\n        }\n    }\n    printf(\"score=%d\\n\", score);\n    return 0;\n}",
        "answer": "score=14",
        "explanation": "ch='A'：score += 1 → 1（break）。ch='B'：匹配 case 'B'，score += 2 → 3，但无 break 继续穿透到 case 'D'，再 score += 3 → 6（break）。ch='C'：continue 跳过本轮。ch='D'：score += 3 → 9（break）。ch='E'：走 default，score += 5 → 14。输出 score=14。"
      },
      {
        "id": "paper1-r3",
        "num": 3,
        "score": 5,
        "topic": "func",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "title": "带参宏括号陷阱 + 条件编译",
        "prompt": "",
        "code": "#include <stdio.h>\n#define MUL(x, y) x * y\n#define ADD(x, y) ((x) + (y))\n#define DEBUG 1\n\nint main(void) {\n    int a = MUL(2 + 3, 4 + 1);\n    int b = 100 / ADD(2, 3);\n#ifdef DEBUG\n    printf(\"a=%d, b=%d\\n\", a, b);\n#else\n    printf(\"a=%d\\n\", a);\n#endif\n    return 0;\n}",
        "answer": "a=15, b=20",
        "explanation": "宏是纯文本替换！MUL(2 + 3, 4 + 1) 直接展开成 2 + 3 * 4 + 1 = 2 + 12 + 1 = 15（不是 25！）。ADD 加足了括号，100 / ((2) + (3)) = 100 / 5 = 20。已定义 DEBUG，故 #ifdef 分支生效，输出 a=15, b=20。"
      },
      {
        "id": "paper1-r4",
        "num": 4,
        "score": 5,
        "topic": "func",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "title": "局部变量遮蔽全局变量 + static 静态局部变量",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint x = 10;\n\nvoid f(void) {\n    static int s = 1;\n    int x = 5;\n    s += x;\n    printf(\"%d \", s);\n}\n\nint main(void) {\n    f();\n    x += 20;\n    f();\n    printf(\"x=%d\\n\", x);\n    return 0;\n}",
        "answer": "6 11 x=30",
        "explanation": "【历史踩坑关联】f() 内的局部 x=5 遮蔽了全局 x=10；static int s = 1 只初始化一次，跨调用保留值。第 1 次 f()：s=1+5=6，打印 \"6 \"。回到 main，x += 20 操作的是全局 x（10 → 30）。第 2 次 f()：s=6+5=11，打印 \"11 \"。最后打印全局 x=30。"
      },
      {
        "id": "paper1-r5",
        "num": 5,
        "score": 5,
        "topic": "func",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "title": "递归调用与回溯输出顺序",
        "prompt": "",
        "code": "#include <stdio.h>\n\nvoid show(int n) {\n    if (n <= 0) return;\n    printf(\"%d \", n);\n    show(n - 2);\n    printf(\"%d \", n);\n}\n\nint main(void) {\n    show(5);\n    printf(\"\\n\");\n    return 0;\n}",
        "answer": "5 3 1 1 3 5",
        "explanation": "递推下去打印前半段：show(5) 打印 5 → show(3) 打印 3 → show(1) 打印 1 → show(-1) 触发出口返回。然后逐层回溯打印后半段：回到 show(1) 打印 1 → 回到 show(3) 打印 3 → 回到 show(5) 打印 5。注意最后一个 5 后面还带一个空格。"
      },
      {
        "id": "paper1-r6",
        "num": 6,
        "score": 5,
        "topic": "array",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "title": "字符串 '\\0' 截断 + 库函数传地址",
        "prompt": "",
        "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n    char a[20] = \"hello\", b[20] = \"world\";\n    a[2] = '\\0';\n    strcat(a, b + 2);\n    printf(\"%s %d %d\\n\", a, (int)strlen(a), strcmp(a, \"herld\") == 0);\n    return 0;\n}",
        "answer": "herld 5 1",
        "explanation": "a[2] = '\\0' 把 a 从 \"hello\" 提前截断为 \"he\"。b + 2 是指向 b[2]（字符 'r'）的地址，即字符串 \"rld\"。strcat(a, b + 2) 把 \"rld\" 接到 \"he\" 后面得 \"herld\"（含末尾 '\\0'），strlen(a) 为 5，strcmp(a, \"herld\") 相等返回 0，故 == 0 的逻辑值为 1。"
      },
      {
        "id": "paper1-r7",
        "num": 7,
        "score": 5,
        "topic": "pointer",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "title": "指针运算优先级 + 指针相减",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint main(void) {\n    int a[5] = {10, 20, 30, 40, 50};\n    int *p = a + 1;\n    int x = *p++;\n    int y = (*p)++;\n    int z = *++p;\n    printf(\"%d %d %d | %d %d\\n\", x, y, z, a[2], (int)(p - a));\n    return 0;\n}",
        "answer": "20 30 40 | 31 3",
        "explanation": "初始 p 指向 a[1](20)。① *p++ 等价 *(p++)：先取 *p 得 x=20，再 p 移到 a[2](30)。② (*p)++：取出 a[2] 给 y=30，再把 a[2] 的值加 1 变为 31（p 不动）。③ *++p 等价 *(++p)：先 p 移到 a[3](40)，再取值给 z=40。最后 a[2]=31，p - a = 3。"
      },
      {
        "id": "paper1-r8",
        "num": 8,
        "score": 5,
        "topic": "file",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "title": "结构体指针 -> + 文本文件 fprintf/fgets",
        "prompt": "",
        "code": "#include <stdio.h>\n\nstruct Item {\n    char name[10];\n    int price;\n};\n\nint main(void) {\n    struct Item it[2] = {{\"Pen\", 5}, {\"Book\", 28}};\n    struct Item *p = it;\n    FILE *fp = fopen(\"shop.txt\", \"w\");\n    if (fp == NULL) return 1;\n    fprintf(fp, \"%s %d\\n\", p->name, (p + 1)->price);\n    fclose(fp);\n\n    char buf[20];\n    fp = fopen(\"shop.txt\", \"r\");\n    if (fp == NULL) return 1;\n    fgets(buf, 7, fp);\n    printf(\"[%s]\\n\", buf);\n    fclose(fp);\n    return 0;\n}",
        "answer": "[Pen 28]",
        "explanation": "p 指向 it[0]，p->name 为 \"Pen\"；p + 1 指向 it[1]，(p + 1)->price 为 28。写入 shop.txt 的内容为 \"Pen 28\\n\"（共 7 字符）。fgets(buf, 7, fp) 最多读 7 - 1 = 6 个字符，恰好读到 \"Pen 28\" 并补 '\\0'，没读到换行符 '\\n'，所以打印 [Pen 28]。"
      },
      {
        "id": "paper2-r1",
        "num": 1,
        "score": 5,
        "topic": "basic",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "title": "逗号运算符 + 强转截断 + 整除 + 字符计算",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint main(void) {\n    char c = 'D';\n    int a = 7, b = 2, k;\n    k = (a = a / b, b += c - 'A', (int)(b + 0.9));\n    printf(\"%d %d %d %c\\n\", a, b, k, (char)(c + 32));\n    return 0;\n}",
        "answer": "3 5 5 d",
        "explanation": "逗号表达式从左到右依次求值：① a = 7 / 2 = 3（整型除法）；② c - 'A' = 'D' - 'A' = 3，b = 2 + 3 = 5；③ (int)(5 + 0.9) = (int)5.9 = 5（直接截断，不四舍五入！），并作为整个逗号表达式的值赋给 k = 5。最后 c + 32 = 'd'。输出 3 5 5 d。"
      },
      {
        "id": "paper2-r2",
        "num": 2,
        "score": 5,
        "topic": "flow",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "title": "do-while + putchar + 字符转换 + %03d 补零",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint main(void) {\n    char s[] = \"A1b2C\";\n    int i = 0, sum = 0;\n    do {\n        if (s[i] >= '0' && s[i] <= '9') {\n            sum += s[i] - '0';\n        } else if (s[i] >= 'A' && s[i] <= 'Z') {\n            putchar(s[i] + 32);\n        }\n        i++;\n    } while (s[i] != '\\0');\n    printf(\"-%03d\\n\", sum);\n    return 0;\n}",
        "answer": "ac-003",
        "explanation": "逐字符扫描 \"A1b2C\"：'A' 是大写 → putchar('a')；'1' 是数字 → sum=1；'b' 是小写 → 无操作；'2' 是数字 → sum=3；'C' 是大写 → putchar('c')。遇到 '\\0' 退出循环。%03d 规定占 3 位、不足左侧补 0，故打印 -003。合并输出 ac-003。"
      },
      {
        "id": "paper2-r3",
        "num": 3,
        "score": 5,
        "topic": "func",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "title": "带参宏重复求值副作用 + 函数嵌套调用 + 值传递",
        "prompt": "",
        "code": "#include <stdio.h>\n#define MAX(a, b) ((a) > (b) ? (a) : (b))\n\nint inc(int x) {\n    x += 2;\n    return x;\n}\n\nint main(void) {\n    int x = 3, y = 5;\n    int m = MAX(x++, y++);\n    int r = inc(inc(x));\n    printf(\"m=%d x=%d y=%d r=%d\\n\", m, x, y, r);\n    return 0;\n}",
        "answer": "m=6 x=4 y=7 r=8",
        "explanation": "MAX(x++, y++) 展开为 ((x++) > (y++) ? (x++) : (y++))。先比条件 3 > 5（假），比较后 x 变 4、y 变 6；因三目运算符 ?: 的条件后存在顺序点，进入冒号右侧再算一次 y++，返回 6 赋给 m，同时 y 再自增变 7！（y 被加了两次！）。接着 inc(inc(4)) = inc(6) = 8，值传递不改变 main 里的 x（仍为 4）。"
      },
      {
        "id": "paper2-r4",
        "num": 4,
        "score": 5,
        "topic": "flow",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "title": "DFS 递归 + used[] 回溯全排列",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint used[4] = {0};\nint path[4];\nint cnt = 0;\n\nvoid dfs(int step) {\n    if (step == 3) {\n        cnt++;\n        if (cnt <= 2) {\n            printf(\"%d%d%d \", path[0], path[1], path[2]);\n        }\n        return;\n    }\n    for (int i = 1; i <= 3; i++) {\n        if (!used[i]) {\n            used[i] = 1;\n            path[step] = i;\n            dfs(step + 1);\n            used[i] = 0;\n        }\n    }\n}\n\nint main(void) {\n    dfs(0);\n    printf(\"cnt=%d\\n\", cnt);\n    return 0;\n}",
        "answer": "123 132 cnt=6",
        "explanation": "【历史踩坑关联】标准 DFS 回溯模板：used[i]=1 占位，递归返回后 used[i]=0 恢复现场。按字典序从小到大枚举 1~3 的全排列，前 2 个解依次是 123 和 132，总排列数 3! = 6。故输出 123 132 cnt=6。"
      },
      {
        "id": "paper2-r5",
        "num": 5,
        "score": 5,
        "topic": "array",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "title": "指针数组排序 + strcmp（原数组内容不变）",
        "prompt": "",
        "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n    char s1[10] = \"pear\", s2[10] = \"apple\", s3[10] = \"peach\";\n    char *p[3] = {s1, s2, s3};\n    for (int i = 0; i < 2; i++) {\n        for (int j = i + 1; j < 3; j++) {\n            if (strcmp(p[i], p[j]) > 0) {\n                char *tmp = p[i];\n                p[i] = p[j];\n                p[j] = tmp;\n            }\n        }\n    }\n    printf(\"%s %s %s | %s\\n\", p[0], p[1], p[2], s1);\n    return 0;\n}",
        "answer": "apple peach pear | pear",
        "explanation": "p[3] 是指针数组，排序交换的只是 p[i] 和 p[j] 存放的地址（指向），完全没有搬动 s1、s2、s3 里的字符！字典序 apple < peach < pear，因此 p[0..2] 依次指向 \"apple\"、\"peach\"、\"pear\"，而 s1 本身依然是 \"pear\"。"
      },
      {
        "id": "paper2-r6",
        "num": 6,
        "score": 5,
        "topic": "pointer",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "title": "数组指针 + void * 强转 + 函数指针回调",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint sq(int x) { return x * x; }\nint dbl(int x) { return x * 2; }\n\nint apply(int val, int (*fn)(int)) {\n    return fn(val);\n}\n\nint main(void) {\n    int a[2][3] = {{1, 2, 3}, {4, 5, 6}};\n    int (*p)[3] = a;\n    void *vp = &p[1][1];\n    int v = *(int *)vp;\n    printf(\"%d %d\\n\", apply(v, sq), apply(*(*(p + 1) + 0), dbl));\n    return 0;\n}",
        "answer": "25 8",
        "explanation": "p 是指向含 3 个 int 行的数组指针，p[1][1] 即 a[1][1] = 5。vp 接住它的地址，通过 *(int *)vp 强转解引用得 v = 5。apply(5, sq) 调用 sq(5) = 25；*(*(p + 1) + 0) 即 a[1][0] = 4，apply(4, dbl) 调用 dbl(4) = 8。输出 25 8。"
      },
      {
        "id": "paper2-r7",
        "num": 7,
        "score": 5,
        "topic": "struct",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "title": "二级指针修改外部指向 + calloc 清零 + 结构体嵌套联合体",
        "prompt": "",
        "code": "#include <stdio.h>\n#include <stdlib.h>\n\ntypedef struct {\n    int id;\n    union {\n        int score;\n        char grade;\n    } info;\n} Rec;\n\nvoid redirect(int **pp, int *target) {\n    *pp = target;\n    **pp += 10;\n}\n\nint main(void) {\n    int x = 5, y = 20, *p = &x;\n    redirect(&p, &y);\n    int *arr = (int *)calloc(3, sizeof(int));\n    if (arr == NULL) return 1;\n    arr[1] = *p;\n    Rec r = {101, {95}};\n    r.info.grade = 'B';\n    printf(\"%d %d %d %c\\n\", x, *p, arr[0] + arr[1], r.info.grade);\n    free(arr);\n    return 0;\n}",
        "answer": "5 30 30 B",
        "explanation": "redirect 接收 &p（二级指针），*pp = &y 把 main 中的 p 改指向了 y，随后 **pp += 10 把 y 从 20 改成 30，x 未被改动仍为 5！calloc 把 arr[0..2] 全部清零，arr[0]=0, arr[1]=30，和为 30。联合体 r.info.grade 后写入 'B'，打印 B。输出 5 30 30 B。"
      },
      {
        "id": "paper2-r8",
        "num": 8,
        "score": 5,
        "topic": "file",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "title": "二进制文件 wb+ + fwrite 返回项数 + fseek/SEEK_END + fread + ftell",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint main(void) {\n    int a[4] = {10, 20, 30, 40};\n    FILE *fp = fopen(\"nums.bin\", \"wb+\");\n    if (fp == NULL) return 1;\n    int w = (int)fwrite(a, sizeof(int), 4, fp);\n    fseek(fp, -(long)sizeof(int) * 2, SEEK_END);\n    int val = 0;\n    fread(&val, sizeof(int), 1, fp);\n    long pos = ftell(fp) / (long)sizeof(int);\n    fclose(fp);\n    printf(\"%d %d %ld\\n\", w, val, pos);\n    return 0;\n}",
        "answer": "4 30 3",
        "explanation": "fwrite 写入 4 个 int（共 16 字节，假设 int 占 4 字节），返回成功写入的“项数” w = 4。fseek 从文件末尾向前退 2 个 int，定位到下标 2（元素 30）开头。fread 读出 val = 30，同时文件指针前进 1 个 int 到下标 3 开头，因此 ftell(fp) / sizeof(int) = 3。输出 4 30 3。"
      },
      {
        "id": "fileio-r1",
        "num": 1,
        "score": 5,
        "topic": "file",
        "difficulty": "hard",
        "source": "文件操作专项",
        "title": "rb+ + fseek + ftell 综合",
        "prompt": "假设当前目录下的二进制文件 test.dat 初始内容为 ABCDEFGH（共 8 字节，无换行符），请写出程序最终屏幕输出以及 test.dat 的最终内容。",
        "code": "#include <stdio.h>\n\nint main(void) {\n    FILE *fp = fopen(\"test.dat\", \"rb+\"); // 以可读写二进制方式打开已有文件\n    char c1, c2;                         // 定义两个字符变量存放读取结果\n    long pos;                            // 存放文件位置指针的偏移量\n\n    fseek(fp, 2L, SEEK_SET);             // 从文件开头向后移动 2 字节\n    c1 = (char)fgetc(fp);                // 读取 1 个字节存入 c1\n    fseek(fp, 1L, SEEK_CUR);             // 从当前位置向后移动 1 字节\n    fputc('X', fp);                      // 向当前位置写入字符 'X'\n    fseek(fp, -2L, SEEK_END);            // 从文件末尾向前移动 2 字节\n    c2 = (char)fgetc(fp);                // 读取 1 个字节存入 c2\n    pos = ftell(fp);                     // 获取当前位置指针的字节偏移量\n\n    fclose(fp);                          // 刷新缓冲并关闭文件\n    printf(\"%c %c %ld\\n\", c1, c2, pos);  // 按格式输出两个字符和偏移量\n    return 0;                            // 程序正常结束\n}",
        "answer": "C G 7 | ABCDXFGH",
        "hint": "格式：屏幕输出 | 文件最终内容（示例：A B 5 | ABCDEFGH）",
        "explanation": "下标 0~7 依次为 A B C D E F G H。fseek(2L, SEEK_SET)→2('C')；fgetc 得 c1='C'，指针→3('D')；fseek(1L, SEEK_CUR)→4('E')；fputc('X') 将 'E' 覆盖为 'X'，指针→5('F')；fseek(-2L, SEEK_END)→8-2=6('G')；fgetc 得 c2='G'，指针→7('H')；ftell 返回 7。"
      },
      {
        "id": "fileio-r2",
        "num": 2,
        "score": 5,
        "topic": "file",
        "difficulty": "hard",
        "source": "文件操作专项",
        "title": "fgets 截断与换行符追踪",
        "prompt": "假设文本文件 lines.txt 的内容为 abcd\\nef（共 7 个字符，最后没有换行符），请写出下列程序的输出结果。",
        "code": "#include <stdio.h>\n\nint main(void) {\n    FILE *fp = fopen(\"lines.txt\", \"r\");            // 以只读文本方式打开文件\n    char buf[4];                                   // 定义长度为 4 的行缓冲区\n    int cnt = 0;                                   // 统计循环读取的次数\n\n    while (fgets(buf, sizeof(buf), fp) != NULL) {  // 循环按缓冲区大小读取字符串\n        cnt++;                                     // 成功读取一次，计数加 1\n        printf(\"[%d:%s]\", cnt, buf);               // 输出本次编号和读到的内容\n    }\n\n    fclose(fp);                                    // 关闭文件\n    return 0;                                      // 程序正常结束\n}",
        "answer": "[1:abc][2:d\n][3:ef]",
        "hint": "注意第 2 次读到的 '\\n' 会实际换行！",
        "explanation": "buf 长度为 4，每次最多读 3 字符并补 '\\0'。第 1 次读 \"abc\"；第 2 次读 \"d\\n\"（遇换行符立即停止并把 '\\n' 存入）；第 3 次读 \"ef\"；第 4 次在文件尾未读到字符，返回 NULL 退出循环。"
      },
      {
        "id": "ext-r1",
        "num": 1,
        "score": 5,
        "topic": "basic",
        "difficulty": "mid",
        "source": "GCC实跑扩充",
        "title": "运算符优先级 + 复合赋值 + 三目表达式",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint main(void) {\n    int a = 5, b = 3, c = 2;\n    int r = (a % b > c) ? (a += b) : (b *= c);\n    a /= 2;\n    printf(\"%d %d %d\\n\", r, a, b);\n    return 0;\n}",
        "answer": "6 2 6",
        "explanation": "5 % 3 = 2，2 > 2 为假，执行冒号右侧 b *= c 得 b = 6、r = 6（a += b 不执行，a 仍为 5）。随后 a /= 2 整除得 a = 2。最终输出 6 2 6。"
      },
      {
        "id": "ext-r2",
        "num": 2,
        "score": 5,
        "topic": "flow",
        "difficulty": "mid",
        "source": "GCC实跑扩充",
        "title": "嵌套循环 break 仅跳内层 + 计数累加",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint main(void) {\n    int sum = 0;\n    for (int i = 1; i <= 3; i++) {\n        for (int j = 1; j <= 4; j++) {\n            if (j == i + 1) break;\n            sum += i * j;\n        }\n    }\n    printf(\"sum=%d\\n\", sum);\n    return 0;\n}",
        "answer": "sum=25",
        "explanation": "break 只跳出内层 j 循环：i=1 时 j=1 加 1；i=2 时 j=1,2 加 2+4=6；i=3 时 j=1,2,3 加 3+6+9=18。总计 1+6+18 = 25。"
      },
      {
        "id": "ext-r3",
        "num": 3,
        "score": 5,
        "topic": "array",
        "difficulty": "mid",
        "source": "GCC实跑扩充",
        "title": "字符数组原地逆序 + ASCII 大小写互转",
        "prompt": "",
        "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void) {\n    char s[] = \"AbC12\";\n    int n = (int)strlen(s);\n    for (int i = 0; i < n / 2; i++) {\n        char t = s[i];\n        s[i] = s[n - 1 - i];\n        s[n - 1 - i] = t;\n    }\n    for (int i = 0; i < n; i++) {\n        if (s[i] >= 'a' && s[i] <= 'z') s[i] -= 32;\n        else if (s[i] >= 'A' && s[i] <= 'Z') s[i] += 32;\n    }\n    printf(\"%s\\n\", s);\n    return 0;\n}",
        "answer": "21cBa",
        "explanation": "先原地逆序得 \"21CbA\"，再大小写互转（'C'->'c'、'b'->'B'、'A'->'a'），最终输出 21cBa。"
      },
      {
        "id": "ext-r4",
        "num": 4,
        "score": 5,
        "topic": "func",
        "difficulty": "mid",
        "source": "GCC实跑扩充",
        "title": "静态变量累加 + 值传递隔离",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint acc(int x) {\n    static int total = 0;\n    total += x;\n    x += 100;\n    return total;\n}\n\nint main(void) {\n    int k = 3;\n    printf(\"%d \", acc(k));\n    printf(\"%d \", acc(4));\n    printf(\"%d\\n\", k);\n    return 0;\n}",
        "answer": "3 7 3",
        "explanation": "static total 跨调用累计：第 1 次 acc(3) 得 total=3；第 2 次 acc(4) 得 total=7；x 是值传递副本，main 中的 k 仍为 3。"
      },
      {
        "id": "ext-r5",
        "num": 5,
        "score": 5,
        "topic": "pointer",
        "difficulty": "hard",
        "source": "GCC实跑扩充",
        "title": "指针遍历字符串 + 二级位移差值",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint main(void) {\n    char s[] = \"hello world\";\n    char *p = s;\n    int cnt = 0;\n    while (*p != '\\0') {\n        if (*p == 'l') cnt++;\n        if (*p == ' ') break;\n        p++;\n    }\n    printf(\"%d %d %c\\n\", cnt, (int)(p - s), *(p + 1));\n    return 0;\n}",
        "answer": "2 5 w",
        "explanation": "p 逐字符扫到空格 s[5] 停下，期间遇 2 个 'l'；指针相减 p - s = 5；空格后一字符 *(p + 1) 为 'w'。"
      },
      {
        "id": "ext-r6",
        "num": 6,
        "score": 5,
        "topic": "struct",
        "difficulty": "mid",
        "source": "GCC实跑扩充",
        "title": "枚举默认值 + 结构体数组指针偏移",
        "prompt": "",
        "code": "#include <stdio.h>\n\nenum Level { LOW, MID = 3, HIGH };\nstruct Box { int id; int val; };\n\nint main(void) {\n    struct Box b[3] = {{1, LOW}, {2, MID}, {3, HIGH}};\n    struct Box *p = b + 1;\n    p->val += 2;\n    printf(\"%d %d %d\\n\", b[0].val, b[1].val, (p + 1)->val);\n    return 0;\n}",
        "answer": "0 5 4",
        "explanation": "LOW=0, MID=3, HIGH=4。p 指向 b[1]，p->val += 2 把 b[1].val 改为 5，(p + 1)->val 即 b[2].val 为 4。"
      },
      {
        "id": "ext-r7",
        "num": 7,
        "score": 5,
        "topic": "func",
        "difficulty": "hard",
        "source": "GCC实跑扩充",
        "title": "递归辗转相除求 gcd + 静态计数调用次数",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint calls = 0;\n\nint gcd(int a, int b) {\n    calls++;\n    if (b == 0) return a;\n    return gcd(b, a % b);\n}\n\nint main(void) {\n    int g = gcd(18, 12);\n    printf(\"%d %d\\n\", g, calls);\n    return 0;\n}",
        "answer": "6 3",
        "explanation": "调用序列：gcd(18,12) -> gcd(12,6) -> gcd(6,0) 返回 6，共进入函数 3 次，故输出 6 3。"
      },
      {
        "id": "ext-r8",
        "num": 8,
        "score": 5,
        "topic": "file",
        "difficulty": "mid",
        "source": "GCC实跑扩充",
        "title": "文本文件写后 rewind 逐字符统计大写字母",
        "prompt": "",
        "code": "#include <stdio.h>\n\nint main(void) {\n    FILE *fp = fopen(\"up_demo.txt\", \"w+\");\n    if (fp == NULL) return 1;\n    fputs(\"AbCdE12\", fp);\n    rewind(fp);\n    int ch, cnt = 0;\n    while ((ch = fgetc(fp)) != EOF) {\n        if (ch >= 'A' && ch <= 'Z') cnt++;\n    }\n    fclose(fp);\n    printf(\"%d\\n\", cnt);\n    return 0;\n}",
        "answer": "3",
        "explanation": "写入 \"AbCdE12\" 后用 rewind 回到开头（不可省略定位函数！），fgetc 用 int 接收，共读到大写字母 A、C、E 计 3 个。"
      }
    ],
    "codeFill": [
      {
        "id": "paper1-cf1",
        "topic": "struct",
        "difficulty": "mid",
        "source": "卷一 · 标准夯实",
        "title": "单链表综合操作（尾插建表 + 遍历打印 + 按值删除节点 + 释放内存）",
        "description": "下面程序利用数组 arr 建立一个不带头节点的单链表（尾插法），删除第一个数据域等于 target 的节点，打印剩余节点后释放全部动态内存。若输入数组 {10, 20, 30, 40} 并删除 20，预期屏幕输出：10 30 40 。请补全 (1)–(10) 共 10 处空缺。",
        "code": "#include <stdio.h>\n#include <stdlib.h>\n\ntypedef struct Node {\n    int data;\n    ___(1)___ next;\n} Node;\n\nNode *createList(const int arr[], int n) {\n    Node *head = NULL, *tail = NULL;\n    for (int i = 0; i < n; i++) {\n        Node *p = (Node *)malloc(___(2)___);\n        if (p == NULL) return head;\n        p->data = arr[i];\n        ___(3)___;\n        if (head == NULL) {\n            head = p;\n        } else {\n            ___(4)___ = p;\n        }\n        tail = p;\n    }\n    return head;\n}\n\nvoid printList(const Node *head) {\n    const Node *p = head;\n    while (___(5)___) {\n        printf(\"%d \", p->data);\n        p = p->next;\n    }\n    printf(\"\\n\");\n}\n\nNode *deleteNode(Node *head, int target) {\n    Node *prev = NULL, *cur = head;\n    while (cur != NULL && ___(6)___) {\n        ___(7)___;\n        cur = cur->next;\n    }\n    if (cur == NULL) return head;\n    if (prev == NULL) {\n        head = ___(8)___;\n    } else {\n        ___(9)___;\n    }\n    free(cur);\n    return head;\n}\n\nvoid freeList(Node *head) {\n    Node *p = head;\n    while (p != NULL) {\n        Node *tmp = p->next;\n        ___(10)___;\n        p = tmp;\n    }\n}\n\nint main(void) {\n    int arr[] = {10, 20, 30, 40};\n    Node *head = createList(arr, 4);\n    head = deleteNode(head, 20);\n    printList(head);\n    freeList(head);\n    return 0;\n}",
        "scorePerBlank": 2,
        "score": 20,
        "blanks": [
          {
            "num": 1,
            "answer": "struct Node *",
            "accepts": [
              "struct Node *"
            ],
            "explanation": "自引用结构体定义尚未结束，此时别名 Node 还没生效，必须写 struct Node * 来声明指针成员 next。"
          },
          {
            "num": 2,
            "answer": "sizeof(Node)",
            "accepts": [
              "sizeof(Node)",
              "sizeof(struct Node)",
              "sizeof(*p)"
            ],
            "explanation": "为单个链表节点动态分配内存，传入 sizeof(Node)（或 sizeof(struct Node)）。"
          },
          {
            "num": 3,
            "answer": "p->next = NULL",
            "accepts": [
              "p->next = NULL",
              "(*p).next = NULL",
              "p->next = 0"
            ],
            "explanation": "尾插法新建的节点是当前最后一个节点，必须将其 next 域置为 NULL 防止成为野指针。"
          },
          {
            "num": 4,
            "answer": "tail->next",
            "accepts": [
              "tail->next",
              "(*tail).next"
            ],
            "explanation": "链表非空时，让原来的尾节点 tail 的 next 指针指向新节点 p，完成“接尾”。"
          },
          {
            "num": 5,
            "answer": "p != NULL",
            "accepts": [
              "p != NULL",
              "NULL!=p",
              "p"
            ],
            "explanation": "链表遍历终止条件是游标指针走到空指针 NULL，故循环条件为 p != NULL。"
          },
          {
            "num": 6,
            "answer": "cur->data != target",
            "accepts": [
              "cur->data != target",
              "target!=cur->data"
            ],
            "explanation": "在未走到表尾且当前节点数据还不等于 target 时继续向后查找，防止 cur 为 NULL 时解引用崩溃。"
          },
          {
            "num": 7,
            "answer": "prev = cur",
            "accepts": [
              "prev = cur"
            ],
            "explanation": "cur 后移之前，先用 prev 记住当前节点作为下一步的前驱节点。"
          },
          {
            "num": 8,
            "answer": "cur->next",
            "accepts": [
              "cur->next",
              "head->next",
              "(*cur).next"
            ],
            "explanation": "若 prev == NULL 说明待删节点就是头节点，把头指针 head 移到下一个节点 cur->next。"
          },
          {
            "num": 9,
            "answer": "prev->next = cur->next",
            "accepts": [
              "prev->next = cur->next"
            ],
            "explanation": "若待删的是中间或尾节点，先让前驱节点跳过 cur 直接连上 cur->next，再释放 cur，防断链！"
          },
          {
            "num": 10,
            "answer": "free(p)",
            "accepts": [
              "free(p)"
            ],
            "explanation": "已经提前用 tmp 备份了下一节点地址，此时可安全调用 free(p) 释放当前节点，避免释放后再读 p->next。"
          }
        ],
        "refCode": "#include <stdio.h>   // 引入标准输入输出头文件，使用 printf\n#include <stdlib.h>  // 引入动态内存管理头文件，使用 malloc 和 free\n\n// 定义单链表节点结构体，并使用 typedef 起别名 Node\ntypedef struct Node {\n    int data;          // 节点存放的整数数据域\n    struct Node *next; // 指向下一个节点的指针（此处 Node 尚未生效，须用 struct Node *）\n} Node;\n\n// 用尾插法根据数组 arr[0..n-1] 创建单链表，返回链表头指针\nNode *createList(const int arr[], int n) {\n    Node *head = NULL, *tail = NULL;                 // 初始化头指针和尾指针为空\n    for (int i = 0; i < n; i++) {                    // 依次遍历数组中的每个元素\n        Node *p = (Node *)malloc(sizeof(Node));      // 为新节点申请一个 Node 大小的堆内存\n        if (p == NULL) return head;                  // 内存申请失败时直接返回已建部分\n        p->data = arr[i];                            // 将数组元素写入新节点的数据域\n        p->next = NULL;                              // 新节点暂时作为尾节点，next 必须置空\n        if (head == NULL) {                          // 若当前链表为空（插入第 1 个节点）\n            head = p;                                // 头指针直接指向新节点\n        } else {                                     // 若链表已有节点\n            tail->next = p;                          // 原尾节点的 next 挂上新节点\n        }\n        tail = p;                                    // 更新尾指针为刚刚插入的新节点\n    }\n    return head;                                     // 返回创建完成的链表头指针\n}\n\n// 遍历并打印链表中所有节点的值\nvoid printList(const Node *head) {\n    const Node *p = head;                            // 定义游标指针从头节点开始\n    while (p != NULL) {                              // 只要还没走到链表末尾 NULL 就继续\n        printf(\"%d \", p->data);                      // 打印当前节点的数据\n        p = p->next;                                 // 指针后移到下一个节点\n    }\n    printf(\"\\n\");                                    // 所有节点打印完毕后换行\n}\n\n// 删除链表中第一个 data 等于 target 的节点，返回更新后的头指针\nNode *deleteNode(Node *head, int target) {\n    Node *prev = NULL, *cur = head;                  // prev 记录前驱节点，cur 为当前检查节点\n    while (cur != NULL && cur->data != target) {     // 未到表尾且没找到目标值时继续向后找\n        prev = cur;                                  // 先保存当前节点为下一步的前驱\n        cur = cur->next;                             // 当前指针向后移动一个节点\n    }\n    if (cur == NULL) return head;                    // 若没找到目标值，原样返回头指针\n    if (prev == NULL) {                              // 若目标节点恰好是头节点\n        head = cur->next;                            // 头指针后移，跳过待删头节点\n    } else {                                         // 若目标节点在链表中间或末尾\n        prev->next = cur->next;                      // 前驱节点直接连接后继节点，绕过 cur\n    }\n    free(cur);                                       // 安全释放被删除节点的堆内存\n    return head;                                     // 返回删除操作后的新头指针\n}\n\n// 逐个释放整条单链表的动态内存\nvoid freeList(Node *head) {\n    Node *p = head;                                  // 从头节点开始释放\n    while (p != NULL) {                              // 链表还有剩余节点就继续\n        Node *tmp = p->next;                         // 释放前必须先备份下一个节点的地址\n        free(p);                                     // 释放当前节点占用的堆内存\n        p = tmp;                                     // 移动到刚才备份的下一个节点\n    }\n}\n\nint main(void) {\n    int arr[] = {10, 20, 30, 40};                    // 准备测试数据数组\n    Node *head = createList(arr, 4);                 // 用数组构建含 4 个节点的单链表\n    head = deleteNode(head, 20);                     // 删除值为 20 的节点并接住新头指针\n    printList(head);                                 // 打印删除后的链表（10 30 40 ）\n    freeList(head);                                  // 释放整条链表，防止内存泄漏\n    return 0;                                        // 程序正常结束\n}",
        "verifyOutput": "10 30 40 （注意数字 40 后带有一个空格，随后换行）。"
      },
      {
        "id": "paper2-cf1",
        "topic": "file",
        "difficulty": "hard",
        "source": "卷二 · 进阶拔高",
        "title": "综合实战（结构体数组 + 文本文件读写 + 指针统计最值与均值 + 多关键字冒泡排序）",
        "description": "程序从文本文件 scores.txt 读取若干名学生姓名与成绩（最多 50 人），先调用 analyze 算出平均分并通过指针参数 maxIdx 带回最高分下标（同分取先读入者），在排序前打印最高分学生信息；再调用 sortStu 按成绩降序排序（成绩相同时按姓名字典序升序），最后写入 rank.txt 并关闭文件。已知 scores.txt 内容为 Bob 88.0 / David 96.0 / Alice 96.0 / Cindy 80.0，预期屏幕输出：Avg=90.00 Top=David。请补全 (1)–(10) 共 10 处空缺。",
        "code": "#include <stdio.h>\n#include <string.h>\n\ntypedef struct {\n    char name[20];\n    double score;\n} ___(1)___;\n\ndouble analyze(const Stu a[], int n, int *maxIdx) {\n    double sum = 0.0;\n    ___(2)___ = 0;\n    for (int i = 0; i < n; i++) {\n        sum += a[i].score;\n        if (a[i].score > a[*maxIdx].score) {\n            *maxIdx = i;\n        }\n    }\n    return ___(3)___;\n}\n\nvoid sortStu(Stu a[], int n) {\n    for (int i = 0; i < n - 1; i++) {\n        for (int j = 0; j < ___(4)___; j++) {\n            if (a[j].score < a[j + 1].score ||\n                (a[j].score == a[j + 1].score && ___(5)___ > 0)) {\n                Stu tmp = a[j];\n                a[j] = a[j + 1];\n                ___(6)___;\n            }\n        }\n    }\n}\n\nint main(void) {\n    Stu list[50];\n    int n = 0, best = 0;\n    FILE *fin = fopen(\"scores.txt\", \"r\");\n    if (___(7)___) {\n        printf(\"Open error\\n\");\n        return 1;\n    }\n    while (n < 50 && fscanf(fin, \"%19s %lf\", list[n].name, ___(8)___) == 2) {\n        n++;\n    }\n    fclose(fin);\n    if (n == 0) return 0;\n\n    double avg = analyze(list, n, ___(9)___);\n    printf(\"Avg=%.2f Top=%s\\n\", avg, list[best].name);\n\n    sortStu(list, n);\n    FILE *fout = fopen(\"rank.txt\", \"w\");\n    if (fout == NULL) return 1;\n    for (int i = 0; i < n; i++) {\n        fprintf(fout, \"%s %.1f\\n\", list[i].name, list[i].score);\n    }\n    ___(10)___;\n    return 0;\n}",
        "scorePerBlank": 2,
        "score": 20,
        "blanks": [
          {
            "num": 1,
            "answer": "Stu",
            "accepts": [
              "Stu"
            ],
            "explanation": "后面函数原型和 main 均使用类型名 Stu，故 typedef 别名须填 Stu。"
          },
          {
            "num": 2,
            "answer": "*maxIdx",
            "accepts": [
              "*maxIdx"
            ],
            "explanation": "【历史踩坑关联】必须解引用 *maxIdx = 0 才能初始化调用方传入的 best 变量；若写成 maxIdx = 0 就变成把指针本身置空了！"
          },
          {
            "num": 3,
            "answer": "sum / n",
            "accepts": [
              "sum / n"
            ],
            "explanation": "sum 为 double 类型，sum / n 自动执行浮点除法得到平均分并返回。"
          },
          {
            "num": 4,
            "answer": "n - 1 - i",
            "accepts": [
              "n - 1 - i",
              "n - i - 1"
            ],
            "explanation": "经典冒泡排序内层上界，每轮末尾已沉底 i 个元素，同时保证 a[j + 1] 不会越界（【历史踩坑关联】）。"
          },
          {
            "num": 5,
            "answer": "strcmp(a[j].name, a[j + 1].name)",
            "accepts": [
              "strcmp(a[j].name, a[j + 1].name)"
            ],
            "explanation": "成绩相同时按姓名字典序升序：前面大于后面（strcmp > 0）才交换，千万别误写成 strcpy！"
          },
          {
            "num": 6,
            "answer": "a[j + 1] = tmp",
            "accepts": [
              "a[j + 1] = tmp"
            ],
            "explanation": "结构体变量支持整体赋值交换，最后一步将备份 tmp 写回 a[j + 1]。"
          },
          {
            "num": 7,
            "answer": "fin == NULL",
            "accepts": [
              "fin == NULL",
              "NULL == fin",
              "!fin"
            ],
            "explanation": "fopen 打开失败返回 NULL，操作文件前必须先判空保护。"
          },
          {
            "num": 8,
            "answer": "&list[n].score",
            "accepts": [
              "&list[n].score"
            ],
            "explanation": "list[n].name 本身是数组首地址不用加 &，但 double 成员 score 是普通变量，fscanf 必须传地址 &list[n].score。"
          },
          {
            "num": 9,
            "answer": "&best",
            "accepts": [
              "&best"
            ],
            "explanation": "形参 maxIdx 是 int *，调用 analyze 时必须传变量 best 的地址 &best（且在 sortStu 之前调用并打印，保证 best 下标仍对应最高分）。"
          },
          {
            "num": 10,
            "answer": "fclose(fout)",
            "accepts": [
              "fclose(fout)"
            ],
            "explanation": "写完文件后必须调用 fclose(fout) 刷新输出缓冲区并释放文件资源，防止数据丢失。"
          }
        ],
        "refCode": "#include <stdio.h>   // 引入标准输入输出和文件操作头文件\n#include <string.h>  // 引入字符串库头文件，使用 strcmp\n\n// 使用 typedef 定义学生结构体类型 Stu\ntypedef struct {\n    char name[20];   // 存放学生姓名字符串（最多 19 个可见字符 + '\\0'）\n    double score;    // 存放学生成绩（双精度浮点）\n} Stu;\n\n// 计算平均分并通过指针参数 maxIdx 带回最高分学生下标（同分取先读入者）\ndouble analyze(const Stu a[], int n, int *maxIdx) {\n    double sum = 0.0;                                // 累加总分变量声明时必须初始化为 0\n    *maxIdx = 0;                                     // 解引用初始化调用方变量，假定第 0 人暂为最高\n    for (int i = 0; i < n; i++) {                    // 遍历全部 n 名学生\n        sum += a[i].score;                           // 累加当前学生成绩\n        if (a[i].score > a[*maxIdx].score) {         // 仅在严格大于时更新，保证同分保留先读入者\n            *maxIdx = i;                             // 解引用修改调用方保存的最高分下标\n        }\n    }\n    return sum / n;                                  // sum 为 double，直接返回浮点平均分\n}\n\n// 冒泡排序：按成绩降序；成绩相同时按姓名字典序升序\nvoid sortStu(Stu a[], int n) {\n    for (int i = 0; i < n - 1; i++) {                // 外层控制排序轮数（共 n-1 轮）\n        for (int j = 0; j < n - 1 - i; j++) {        // 内层两两比较，防止 j+1 越界且跳过已排好尾段\n            if (a[j].score < a[j + 1].score ||       // 情况 1：前低后高，需要交换\n                (a[j].score == a[j + 1].score && strcmp(a[j].name, a[j + 1].name) > 0)) { // 情况 2：同分但前名字典序更大\n                Stu tmp = a[j];                      // 临时结构体变量保存 a[j]\n                a[j] = a[j + 1];                     // 后一个元素前移（同类型结构体可整体赋值）\n                a[j + 1] = tmp;                      // 把临时备份写回后一个位置\n            }\n        }\n    }\n}\n\nint main(void) {\n    Stu list[50];                                    // 最多存储 50 名学生的结构体数组\n    int n = 0, best = 0;                             // n 记录实际人数，best 记录最高分下标\n    FILE *fin = fopen(\"scores.txt\", \"r\");            // 以只读文本方式打开成绩文件\n    if (fin == NULL) {                               // 打开失败必须先判空并提示退出\n        printf(\"Open error\\n\");\n        return 1;\n    }\n    // 严格判断 fscanf 返回值 == 2（且限制 %19s 防越界、n < 50 防溢出）\n    while (n < 50 && fscanf(fin, \"%19s %lf\", list[n].name, &list[n].score) == 2) {\n        n++;                                         // 成功读入一条完整记录后人数加 1\n    }\n    fclose(fin);                                     // 读取完毕及时关闭输入文件\n    if (n == 0) return 0;                            // 空文件直接退出，防止后续 sum / n 除零\n\n    double avg = analyze(list, n, &best);            // 传 &best 获取平均分和排序前最高分下标\n    printf(\"Avg=%.2f Top=%s\\n\", avg, list[best].name); // 先打印均值与最高分学生（排序前 best 有效）\n\n    sortStu(list, n);                                // 对结构体数组按成绩降序、姓名升序排序\n    FILE *fout = fopen(\"rank.txt\", \"w\");             // 以只写文本方式创建/覆盖排名文件\n    if (fout == NULL) return 1;                      // 打开失败直接返回错误码\n    for (int i = 0; i < n; i++) {                    // 按排好序的顺序逐条写入文件\n        fprintf(fout, \"%s %.1f\\n\", list[i].name, list[i].score); // 写入姓名与保留 1 位小数的成绩\n    }\n    fclose(fout);                                    // 关闭输出文件，确保缓冲区数据刷新落盘\n    return 0;                                        // 程序正常结束\n}",
        "verifyOutput": "屏幕输出：Avg=90.00 Top=David；生成的 rank.txt 依次为：Alice 96.0 / David 96.0 / Bob 88.0 / Cindy 80.0。"
      },
      {
        "id": "ext-cf1",
        "topic": "array",
        "difficulty": "mid",
        "source": "GCC实跑扩充",
        "title": "字符串与双指针综合（去除首尾空白 + 统计单词数 + 判断回文）",
        "description": "程序使用双指针剔除字符串首尾空格，统计单词个数，并忽略大小写判断整理后的字符串是否为回文。测试串为 \"  AbBa  \"，预期输出：words=1 pal=1。",
        "scorePerBlank": 2,
        "score": 20,
        "code": "#include <stdio.h>\n#include <string.h>\n\nint isSpace(char c) {\n    return c == ' ' || c == '\\t';\n}\n\nchar toLow(char c) {\n    if (c >= 'A' && c <= 'Z') return (char)(c + ___(1)___);\n    return c;\n}\n\nint isPalindrome(const char *s, int left, int right) {\n    while (___(2)___) {\n        if (toLow(s[left]) != toLow(___(3)___)) {\n            return 0;\n        }\n        left++;\n        ___(4)___;\n    }\n    return 1;\n}\n\nint countWords(const char *s) {\n    int inWord = 0, cnt = 0;\n    for (int i = 0; ___(5)___; i++) {\n        if (!isSpace(s[i]) && !inWord) {\n            inWord = 1;\n            ___(6)___;\n        } else if (isSpace(s[i])) {\n            ___(7)___;\n        }\n    }\n    return cnt;\n}\n\nint main(void) {\n    char s[] = \"  AbBa  \";\n    int l = 0, r = (int)___(8)___ - 1;\n    while (l <= r && isSpace(s[l])) ___(9)___;\n    while (r >= l && isSpace(s[r])) r--;\n    int w = countWords(s);\n    int p = ___(10)___(s, l, r);\n    printf(\"words=%d pal=%d\\n\", w, p);\n    return 0;\n}",
        "blanks": [
          {
            "num": 1,
            "answer": "32",
            "accepts": [
              "32",
              "'a' - 'A'",
              "'a'-'A'"
            ],
            "explanation": "大写字母 ASCII 加 32（即 'a' - 'A'）转为对应小写字母。"
          },
          {
            "num": 2,
            "answer": "left < right",
            "accepts": [
              "left<right",
              "right>left"
            ],
            "explanation": "双指针相向逼近，只要 left < right 就继续比对两端字符。"
          },
          {
            "num": 3,
            "answer": "s[right]",
            "accepts": [
              "s[right]"
            ],
            "explanation": "右侧对应位置字符是 s[right]。"
          },
          {
            "num": 4,
            "answer": "right--",
            "accepts": [
              "right--",
              "--right",
              "right-=1"
            ],
            "explanation": "左侧右移 left++，右侧同步左移 right--。"
          },
          {
            "num": 5,
            "answer": "s[i] != '\\0'",
            "accepts": [
              "s[i]!='\\0'",
              "s[i]"
            ],
            "explanation": "遍历字符串到结束符 '\\0' 为止。"
          },
          {
            "num": 6,
            "answer": "cnt++",
            "accepts": [
              "cnt++",
              "++cnt",
              "cnt+=1"
            ],
            "explanation": "从空白进入单词开头时计数加 1。"
          },
          {
            "num": 7,
            "answer": "inWord = 0",
            "accepts": [
              "inWord=0"
            ],
            "explanation": "遇到空白说明当前单词结束，重置状态标记 inWord = 0。"
          },
          {
            "num": 8,
            "answer": "strlen(s)",
            "accepts": [
              "strlen(s)"
            ],
            "explanation": "字符串最后有效字符下标是 strlen(s) - 1。"
          },
          {
            "num": 9,
            "answer": "l++",
            "accepts": [
              "l++",
              "++l",
              "l+=1"
            ],
            "explanation": "跳过前导空白时左边界 l 向右推进。"
          },
          {
            "num": 10,
            "answer": "isPalindrome",
            "accepts": [
              "isPalindrome"
            ],
            "explanation": "调用上方定义好的回文判断函数 isPalindrome。"
          }
        ],
        "verifyOutput": "words=1 pal=1",
        "refCode": "#include <stdio.h>   // 引入标准输入输出头文件，使用 printf\n#include <string.h>  // 引入字符串头文件，使用 strlen\n\n// 判断字符是否为空格或制表符\nint isSpace(char c) {\n    return c == ' ' || c == '\\t';\n}\n\n// 大写字母转小写字母\nchar toLow(char c) {\n    if (c >= 'A' && c <= 'Z') return (char)(c + 32); // ASCII 加 32 转小写\n    return c;\n}\n\n// 双指针忽略大小写判断回文\nint isPalindrome(const char *s, int left, int right) {\n    while (left < right) {                             // 两端尚未相遇时循环\n        if (toLow(s[left]) != toLow(s[right])) {       // 首尾字符不等则非回文\n            return 0;\n        }\n        left++;                                        // 左指针右移\n        right--;                                       // 右指针左移\n    }\n    return 1;                                          // 全部匹配则为回文\n}\n\n// 统计字符串中的单词数量\nint countWords(const char *s) {\n    int inWord = 0, cnt = 0;                           // 记录是否处于单词内及总数\n    for (int i = 0; s[i] != '\\0'; i++) {              // 扫描至字符串结束符\n        if (!isSpace(s[i]) && !inWord) {               // 进入新单词首字符\n            inWord = 1;                                // 标记在单词中\n            cnt++;                                     // 单词数加 1\n        } else if (isSpace(s[i])) {                    // 遇到空白退出单词状态\n            inWord = 0;                                // 重置标记\n        }\n    }\n    return cnt;\n}\n\nint main(void) {\n    char s[] = \"  AbBa  \";                             // 待测试字符串\n    int l = 0, r = (int)strlen(s) - 1;                 // 初始化有效区间两端\n    while (l <= r && isSpace(s[l])) l++;               // 跳过前导空白\n    while (r >= l && isSpace(s[r])) r--;               // 跳过末尾空白\n    int w = countWords(s);                             // 统计单词个数\n    int p = isPalindrome(s, l, r);                     // 判断是否为回文\n    printf(\"words=%d pal=%d\\n\", w, p);                // 输出结果\n    return 0;\n}"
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
        "code": "#include <stdio.h>\n#include <stdlib.h>\n\nint **allocMat(int r, int c) {\n    int **m = (int **)malloc((size_t)r * sizeof(___(1)___));\n    for (int i = 0; i < r; i++) {\n        m[i] = (int *)___(2)___((size_t)c, sizeof(int));\n    }\n    return m;\n}\n\nvoid freeMat(int **m, int r) {\n    for (int i = 0; i < r; i++) {\n        ___(3)___;\n    }\n    ___(4)___;\n}\n\nint main(void) {\n    int r = 2, c = 3, val = 1;\n    int **a = allocMat(r, c);\n    for (int i = 0; i < r; i++) {\n        for (int j = 0; j < c; j++) {\n            a[i][j] = ___(5)___;\n        }\n    }\n    int **t = allocMat(___(6)___, ___(7)___);\n    for (int i = 0; i < r; i++) {\n        for (int j = 0; j < c; j++) {\n            t[j][i] = ___(8)___;\n        }\n    }\n    for (int i = 0; i < c; i++) {\n        int sum = ___(9)___;\n        for (int j = 0; j < r; j++) sum += t[i][j];\n        printf(\"T%d=%d%c\", i, sum, i == c - 1 ? '\\n' : ' ');\n    }\n    freeMat(a, r);\n    ___(10)___;\n    return 0;\n}",
        "blanks": [
          {
            "num": 1,
            "answer": "int *",
            "accepts": [
              "int*",
              "int *"
            ],
            "explanation": "行指针数组每个元素都是 int *，不是 int！"
          },
          {
            "num": 2,
            "answer": "calloc",
            "accepts": [
              "calloc"
            ],
            "explanation": "双参数 (count, size) 并自动清零的动态分配函数是 calloc。"
          },
          {
            "num": 3,
            "answer": "free(m[i])",
            "accepts": [
              "free(m[i])",
              "free(*(m+i))"
            ],
            "explanation": "释放二维动态数组须先逐行释放每一块子数组 m[i]。"
          },
          {
            "num": 4,
            "answer": "free(m)",
            "accepts": [
              "free(m)"
            ],
            "explanation": "所有行释放完后，再释放外层的行指针数组 m，防内存泄漏。"
          },
          {
            "num": 5,
            "answer": "val++",
            "accepts": [
              "val++"
            ],
            "explanation": "按行顺序填入 1, 2, 3, 4, 5, 6，使用后自增 val++。"
          },
          {
            "num": 6,
            "answer": "c",
            "accepts": [
              "c"
            ],
            "explanation": "转置矩阵的行数等于原矩阵列数 c。"
          },
          {
            "num": 7,
            "answer": "r",
            "accepts": [
              "r"
            ],
            "explanation": "转置矩阵的列数等于原矩阵行数 r。"
          },
          {
            "num": 8,
            "answer": "a[i][j]",
            "accepts": [
              "a[i][j]",
              "*(*(a+i)+j)"
            ],
            "explanation": "矩阵转置核心关系：t[j][i] = a[i][j]。"
          },
          {
            "num": 9,
            "answer": "0",
            "accepts": [
              "0"
            ],
            "explanation": "每行求和前累加变量 sum 必须清零初始化！"
          },
          {
            "num": 10,
            "answer": "freeMat(t, c)",
            "accepts": [
              "freeMat(t,c)"
            ],
            "explanation": "释放转置矩阵 t（其行数为 c），别传错成 r！"
          }
        ],
        "verifyOutput": "T0=5 T1=7 T2=9",
        "refCode": "#include <stdio.h>   // 引入标准输入输出头文件\n#include <stdlib.h>  // 引入动态内存管理头文件\n\n// 申请 r 行 c 列的二维动态整型数组\nint **allocMat(int r, int c) {\n    int **m = (int **)malloc((size_t)r * sizeof(int *)); // 先申请 r 个行指针\n    for (int i = 0; i < r; i++) {\n        m[i] = (int *)calloc((size_t)c, sizeof(int));    // 再为每行申请 c 个清零 int\n    }\n    return m;\n}\n\n// 按“先内层行、后外层指针数组”顺序释放二维矩阵\nvoid freeMat(int **m, int r) {\n    for (int i = 0; i < r; i++) {\n        free(m[i]);                                      // 释放第 i 行内存\n    }\n    free(m);                                             // 最后释放行指针数组\n}\n\nint main(void) {\n    int r = 2, c = 3, val = 1;                           // 定义原矩阵 2x3 与填充初值\n    int **a = allocMat(r, c);                            // 申请原矩阵 a\n    for (int i = 0; i < r; i++) {\n        for (int j = 0; j < c; j++) {\n            a[i][j] = val++;                             // 按行依次填入 1..6\n        }\n    }\n    int **t = allocMat(c, r);                            // 申请转置矩阵 t（3x2）\n    for (int i = 0; i < r; i++) {\n        for (int j = 0; j < c; j++) {\n            t[j][i] = a[i][j];                           // 执行转置赋值\n        }\n    }\n    for (int i = 0; i < c; i++) {                        // 逐行计算转置矩阵行和\n        int sum = 0;                                     // 每行累加前初始化为 0\n        for (int j = 0; j < r; j++) sum += t[i][j];\n        printf(\"T%d=%d%c\", i, sum, i == c - 1 ? '\\n' : ' '); // 末尾换行无多余空格\n    }\n    freeMat(a, r);                                       // 释放原矩阵 a（r 行）\n    freeMat(t, c);                                       // 释放转置矩阵 t（c 行）\n    return 0;\n}"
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
        "code": "#include <stdio.h>\n\nint steps = 0;\n\nint binSearch(const int a[], int low, int high, int key) {\n    if (___(1)___) {\n        return ___(2)___;\n    }\n    ___(3)___;\n    int mid = low + (___(4)___) / 2;\n    if (a[mid] == key) {\n        return ___(5)___;\n    } else if (a[mid] > key) {\n        return binSearch(a, low, ___(6)___, key);\n    } else {\n        return binSearch(a, ___(7)___, high, key);\n    }\n}\n\nint main(void) {\n    int arr[] = {3, 7, 12, 18, 25, 31, 42};\n    int n = (int)(sizeof(arr) / sizeof(___(8)___));\n    int idx = binSearch(arr, 0, ___(9)___, 25);\n    printf(\"idx=%d steps=%d\\n\", idx, ___(10)___);\n    return 0;\n}",
        "blanks": [
          {
            "num": 1,
            "answer": "low > high",
            "accepts": [
              "low>high",
              "high<low"
            ],
            "explanation": "查找区间变为空（左边界大于右边界）时递归终止。"
          },
          {
            "num": 2,
            "answer": "-1",
            "accepts": [
              "-1"
            ],
            "explanation": "未找到目标元素时通常返回无效下标 -1。"
          },
          {
            "num": 3,
            "answer": "steps++",
            "accepts": [
              "steps++",
              "++steps",
              "steps+=1"
            ],
            "explanation": "每次有效进入查找区间即累计步数加 1。"
          },
          {
            "num": 4,
            "answer": "high - low",
            "accepts": [
              "high-low"
            ],
            "explanation": "写 low + (high - low) / 2 可防止 low + high 整型溢出。"
          },
          {
            "num": 5,
            "answer": "mid",
            "accepts": [
              "mid"
            ],
            "explanation": "命中目标值时返回其下标 mid。"
          },
          {
            "num": 6,
            "answer": "mid - 1",
            "accepts": [
              "mid-1"
            ],
            "explanation": "a[mid] > key 说明目标在左半区间 [low, mid - 1]。"
          },
          {
            "num": 7,
            "answer": "mid + 1",
            "accepts": [
              "mid+1"
            ],
            "explanation": "a[mid] < key 说明目标在右半区间 [mid + 1, high]。"
          },
          {
            "num": 8,
            "answer": "arr[0]",
            "accepts": [
              "arr[0]",
              "int",
              "*arr"
            ],
            "explanation": "sizeof(arr) / sizeof(arr[0]) 是求静态数组元素个数的经典写法。"
          },
          {
            "num": 9,
            "answer": "n - 1",
            "accepts": [
              "n-1"
            ],
            "explanation": "闭区间查找的上界是末尾元素下标 n - 1。"
          },
          {
            "num": 10,
            "answer": "steps",
            "accepts": [
              "steps"
            ],
            "explanation": "打印全局统计变量 steps。"
          }
        ],
        "verifyOutput": "idx=4 steps=3",
        "refCode": "#include <stdio.h>  // 引入标准输入输出头文件\n\nint steps = 0;      // 全局变量记录有效递归比较次数\n\n// 在升序数组 closed 区间 [low, high] 内递归二分查找 key\nint binSearch(const int a[], int low, int high, int key) {\n    if (low > high) {                                   // 区间为空，未找到\n        return -1;\n    }\n    steps++;                                            // 有效查找步数加 1\n    int mid = low + (high - low) / 2;                   // 防溢出的中点计算\n    if (a[mid] == key) {                                // 命中目标\n        return mid;\n    } else if (a[mid] > key) {                          // 目标位于左半区间\n        return binSearch(a, low, mid - 1, key);\n    } else {                                            // 目标位于右半区间\n        return binSearch(a, mid + 1, high, key);\n    }\n}\n\nint main(void) {\n    int arr[] = {3, 7, 12, 18, 25, 31, 42};             // 升序测试数组\n    int n = (int)(sizeof(arr) / sizeof(arr[0]));        // 计算元素个数 n = 7\n    int idx = binSearch(arr, 0, n - 1, 25);             // 查找 25 的下标\n    printf(\"idx=%d steps=%d\\n\", idx, steps);           // 输出结果：idx=4 steps=3\n    return 0;\n}"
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
        "code": "#include <stdio.h>\n\ntypedef struct {\n    int id;\n    char name[16];\n    float score;\n} StuBin;\n\nint main(void) {\n    StuBin list[3] = {{1, \"Ann\", 80.0f}, {2, \"Lee\", 85.0f}, {3, \"Kim\", 90.0f}};\n    FILE *fp = fopen(\"stu_bin.dat\", ___(1)___);\n    if (fp == NULL) return 1;\n    int w = (int)fwrite(list, sizeof(StuBin), ___(2)___, fp);\n    fseek(fp, ___(3)___ * (long)sizeof(StuBin), ___(4)___);\n    StuBin s;\n    if (fread(&s, sizeof(StuBin), 1, fp) != 1) { fclose(fp); return 1; }\n    float oldS = s.score;\n    s.score += 5.0f;\n    fseek(fp, ___(5)___, ___(6)___);\n    fwrite(___(7)___, sizeof(StuBin), 1, fp);\n    fflush(fp);\n    fseek(fp, 1L * (long)sizeof(StuBin), SEEK_SET);\n    StuBin chk;\n    fread(&chk, ___(8)___, 1, fp);\n    ___(9)___;\n    printf(\"w=%d %s %.1f->%.1f\\n\", w, chk.name, oldS, ___(10)___);\n    return 0;\n}",
        "blanks": [
          {
            "num": 1,
            "answer": "\"wb+\"",
            "accepts": [
              "\"wb+\""
            ],
            "explanation": "需要同时创建/清空文件并支持二进制读写，使用 \"wb+\"。"
          },
          {
            "num": 2,
            "answer": "3",
            "accepts": [
              "3"
            ],
            "explanation": "数组共有 3 名学生，故写入项数为 3。"
          },
          {
            "num": 3,
            "answer": "1L",
            "accepts": [
              "1L",
              "1"
            ],
            "explanation": "跳过第 1 条记录（下标 0）才能定位到第 2 条记录（下标 1）。"
          },
          {
            "num": 4,
            "answer": "SEEK_SET",
            "accepts": [
              "SEEK_SET",
              "0"
            ],
            "explanation": "从文件开头偏移，基准常量为 SEEK_SET。"
          },
          {
            "num": 5,
            "answer": "-(long)sizeof(StuBin)",
            "accepts": [
              "-(long)sizeof(StuBin)",
              "-1L*(long)sizeof(StuBin)"
            ],
            "explanation": "fread 读完第 2 条后指针移到第 3 条，须强转 -(long)sizeof(StuBin) 回退。"
          },
          {
            "num": 6,
            "answer": "SEEK_CUR",
            "accepts": [
              "SEEK_CUR",
              "1"
            ],
            "explanation": "相对当前文件位置指针向前退回，基准为 SEEK_CUR。"
          },
          {
            "num": 7,
            "answer": "&s",
            "accepts": [
              "&s"
            ],
            "explanation": "fwrite 第 1 个参数需要待写入数据的内存地址 &s。"
          },
          {
            "num": 8,
            "answer": "sizeof(StuBin)",
            "accepts": [
              "sizeof(StuBin)",
              "sizeof(chk)"
            ],
            "explanation": "单个记录字节数为 sizeof(StuBin)。"
          },
          {
            "num": 9,
            "answer": "fclose(fp)",
            "accepts": [
              "fclose(fp)"
            ],
            "explanation": "结束前关闭文件刷新缓冲并释放资源。"
          },
          {
            "num": 10,
            "answer": "chk.score",
            "accepts": [
              "chk.score"
            ],
            "explanation": "打印重新读回验证后的成绩 chk.score。"
          }
        ],
        "verifyOutput": "w=3 Lee 85.0->90.0",
        "refCode": "#include <stdio.h>  // 引入标准输入输出及文件操作头文件\n\n// 定义学生二进制记录结构体\ntypedef struct {\n    int id;         // 学号\n    char name[16];  // 姓名\n    float score;    // 成绩\n} StuBin;\n\nint main(void) {\n    StuBin list[3] = {{1, \"Ann\", 80.0f}, {2, \"Lee\", 85.0f}, {3, \"Kim\", 90.0f}};\n    FILE *fp = fopen(\"stu_bin.dat\", \"wb+\");                      // 二进制可读写新建\n    if (fp == NULL) return 1;                                    // 打开失败判空退出\n    int w = (int)fwrite(list, sizeof(StuBin), 3, fp);            // 写入 3 条记录，返回 3\n    fseek(fp, 1L * (long)sizeof(StuBin), SEEK_SET);              // 定位到第 2 条记录开头\n    StuBin s;\n    if (fread(&s, sizeof(StuBin), 1, fp) != 1) { fclose(fp); return 1; } // 读出第 2 条\n    float oldS = s.score;                                        // 备份原成绩 85.0\n    s.score += 5.0f;                                             // 成绩加 5.0 变为 90.0\n    fseek(fp, -(long)sizeof(StuBin), SEEK_CUR);                  // 强转 long 回退 1 条记录\n    fwrite(&s, sizeof(StuBin), 1, fp);                           // 原地覆盖写回第 2 条\n    fflush(fp);                                                  // 写切读前刷新缓冲区\n    fseek(fp, 1L * (long)sizeof(StuBin), SEEK_SET);              // 重新定位到第 2 条开头\n    StuBin chk;\n    fread(&chk, sizeof(StuBin), 1, fp);                          // 读回校验\n    fclose(fp);                                                  // 关闭文件释放资源\n    printf(\"w=%d %s %.1f->%.1f\\n\", w, chk.name, oldS, chk.score);\n    return 0;\n}"
      }
    ],
    "fileExtra": {
      "debug": {
        "id": "fileio-d1",
        "topic": "file",
        "title": "程序改错（找出全部 6 处错误或严重隐患）",
        "prompt": "下面程序的功能是：把 D:\\data\\in.txt 的内容原样复制到 D:\\data\\out.txt，并在屏幕输出实际复制的字符个数。请一次性找出全部 6 处错误或严重隐患，并说明每处如何做最小改动。",
        "code": "#include <stdio.h>\n\nint main(void) {\n    FILE *in, *out;                          // 定义输入与输出文件指针\n    char ch;                                 // 定义变量用于保存读取结果\n    int count = 0;                           // 定义变量统计字符个数\n\n    in = fopen(\"D:\\data\\in.txt\", \"r\");       // 打开输入文件\n    out = fopen(\"D:\\\\data\\\\out.txt\", \"r\");   // 打开输出文件\n    if (in == NULL || out == NULL) {         // 检查两个文件是否打开成功\n        return 1;                            // 失败则直接返回非零值\n    }\n\n    while (!feof(in)) {                      // 循环读取直到文件结束\n        ch = fgetc(in);                      // 从输入文件读取一个字符\n        fputc(out, ch);                      // 将字符写入输出文件\n        count++;                             // 字符个数加 1\n    }\n\n    fclose(in);                              // 关闭输入文件\n    printf(\"count = %d\\n\", count);           // 输出统计到的字符个数\n    return 0;                                // 程序正常结束\n}",
        "score": 12,
        "answers": [
          "① 输入文件路径未转义：\"D:\\data\\in.txt\" 改为 \"D:\\\\data\\\\in.txt\"（或 \"D:/data/in.txt\"）。",
          "② 输出文件打开模式错：\"r\" 只读无法写入，应改为 \"w\"（若要追加则用 \"a\"）。",
          "③ ch 类型过窄：char ch; 应改为 int ch;，确保能无损区分 0xFF 字节与 EOF(-1)。",
          "④ 循环条件用 !feof(in) 会多读/多写/多统计一次 EOF：应改为 while ((ch = fgetc(in)) != EOF) {，并删掉循环体内重复的 ch = fgetc(in);。",
          "⑤ fputc 参数顺序写反：fputc(out, ch); 应改为 fputc(ch, out);。",
          "⑥ 遗漏关闭输出文件：在 fclose(in); 后补上 fclose(out);，防止缓冲数据丢失与资源泄漏。（进阶加分：打开失败判空分支中若 in != NULL 而 out == NULL，也应先 fclose(in); 再返回。）"
        ]
      },
      "short": [
        {
          "id": "fileio-sh1",
          "num": 1,
          "score": 4,
          "topic": "file",
          "stem": "简述文本文件和二进制文件的主要区别（至少从存储方式、占用空间、可读性三个角度回答）。",
          "refAnswer": "文本文件 vs 二进制文件：① 存储方式：文本文件把每个字符/数字逐位转为 ASCII 码字符存储，二进制文件按内存中的字节原样转储；② 占用空间：文本文件长度随数字位数变化（如 int 型 12345 占 5 字节），二进制文件长度固定（4 字节 int 始终占 4 字节）；③ 可读性：文本文件可用记事本直接阅读，二进制文件通常不可直接阅读但读写效率高、无格式转换损耗。"
        },
        {
          "id": "fileio-sh2",
          "num": 2,
          "score": 4,
          "topic": "file",
          "stem": "为什么 fgetc(fp) 的返回值类型必须定义为 int 而不是 char？",
          "refAnswer": "为什么 fgetc 返回 int：一个字节的取值范围是 0~255（共 256 种可能），而文件结束标志 EOF 通常是 -1，共有 257 种不同状态。char 只占 1 字节（256 种状态），若用 char 接收就无法把字节 0xFF 与 EOF 区分开，因此必须返回范围更大的 int。"
        },
        {
          "id": "fileio-sh3",
          "num": 3,
          "score": 4,
          "topic": "file",
          "stem": "为什么初学者常用的 while (!feof(fp)) { ch = fgetc(fp); putchar(ch); } 会比预期多输出一次？应如何规范改写？",
          "refAnswer": "为什么 while (!feof(fp)) 会多执行一次：C 语言中 feof(fp) 只检查“文件结束标志”，而不是预判下一个位置是否到尾。读完最后一个有效字符时该标志仍为 0，循环会再进去多调用一次 fgetc；这次读取失败返回 EOF 后，标志才置为非零。规范写法：while ((ch = fgetc(fp)) != EOF) { putchar(ch); }。"
        }
      ],
      "coding": [
        {
          "id": "fileio-c1",
          "num": 1,
          "score": 7,
          "topic": "file",
          "stem": "【文本文件综合】 编写程序：读取当前目录下的文本文件 article.txt，统计其中的总字符数、行数，并将文件中所有小写字母转换为大写字母后写入新文件 upper.txt（要求：做好打开失败判空与关闭文件处理；每步加中文注释）。",
          "refCode": "#include <stdio.h>\n\nint main(void) {\n    FILE *in = fopen(\"article.txt\", \"r\");          // 以只读文本方式打开源文件\n    FILE *out = fopen(\"upper.txt\", \"w\");           // 以只写文本方式创建目标文件\n    int ch;                                        // 必须定义为 int，区分 0xFF 与 EOF\n    int chars = 0, lines = 0;                      // 分别统计总字符数和行数\n    int last_ch = EOF;                             // 记录最后一个读到的字符，处理末行无换行\n\n    if (in == NULL || out == NULL) {               // 检查两个文件是否都打开成功\n        printf(\"文件打开失败！\\n\");                // 给出错误提示\n        if (in != NULL) fclose(in);                // 若源文件已打开则先关闭，防泄漏\n        if (out != NULL) fclose(out);              // 若目标文件已打开则先关闭，防泄漏\n        return 1;                                  // 异常退出\n    }\n\n    while ((ch = fgetc(in)) != EOF) {              // 规范读取循环：遇 EOF 立即结束\n        chars++;                                   // 每读到一个字符，总字符数加 1\n        if (ch == '\\n') {                          // 若读到换行符\n            lines++;                               // 说明完整结束了一行，行数加 1\n        }\n        last_ch = ch;                              // 更新最后一个读取到的字符\n\n        if (ch >= 'a' && ch <= 'z') {              // 判断是否为小写英文字母\n            ch = ch - ('a' - 'A');                 // 转换为对应的大写字母\n        }\n        fputc(ch, out);                            // 将处理后的字符写入目标文件\n    }\n\n    if (chars > 0 && last_ch != '\\n') {            // 若文件非空且末行末尾没有换行符\n        lines++;                                   // 补上最后这一行\n    }\n\n    fclose(in);                                    // 关闭源文件\n    fclose(out);                                   // 刷新输出缓冲区并关闭目标文件\n\n    printf(\"总字符数：%d，行数：%d\\n\", chars, lines); // 输出统计结果\n    return 0;                                      // 程序正常结束\n}"
        },
        {
          "id": "fileio-c2",
          "num": 2,
          "score": 7,
          "topic": "file",
          "stem": "【二进制结构体随机读写】 已知结构体 typedef struct { int id; char name[20]; float score; } Student;。编写程序：\n① 将包含 3 名学生数据的 Student 数组用 fwrite 写入二进制文件 stu.dat；\n② 重新打开 stu.dat，直接用 fseek 跳过前 1 名学生，读取第 2 名学生信息并打印；\n③ 将第 2 名学生的 score 修改为 95.5f，使用 fseek 回退到该记录起始位置，原地覆盖写回文件并关闭。",
          "refCode": "#include <stdio.h>\n\n// 定义学生信息结构体\ntypedef struct {\n    int id;                                        // 学号\n    char name[20];                                 // 姓名\n    float score;                                   // 成绩\n} Student;\n\nint main(void) {\n    // ① 初始化 3 名学生的数据\n    Student list[3] = {\n        {101, \"Alice\", 85.0f},\n        {102, \"Bob\",   78.5f},\n        {103, \"Carol\", 91.0f}\n    };\n    Student temp;                                  // 存放单独读出的第 2 名学生记录\n    FILE *fp;                                      // 文件指针\n\n    fp = fopen(\"stu.dat\", \"wb\");                   // 以只写二进制方式创建文件\n    if (fp == NULL) {                              // 打开失败判空\n        printf(\"创建 stu.dat 失败！\\n\");\n        return 1;\n    }\n    fwrite(list, sizeof(Student), 3, fp);          // 一次性写入 3 个 Student 结构体\n    fclose(fp);                                    // 刷新缓冲区并关闭文件\n\n    // ② 重新打开文件并直接定位读取第 2 名学生（下标 1）\n    fp = fopen(\"stu.dat\", \"rb+\");                  // 以可读写二进制方式打开已有文件\n    if (fp == NULL) {                              // 打开失败判空\n        printf(\"打开 stu.dat 失败！\\n\");\n        return 1;\n    }\n    fseek(fp, 1L * (long)sizeof(Student), SEEK_SET); // 从文件头跳过第 1 名学生\n    if (fread(&temp, sizeof(Student), 1, fp) != 1) { // 读取 1 条学生记录并检查返回值\n        printf(\"读取失败！\\n\");\n        fclose(fp);\n        return 1;\n    }\n    printf(\"修改前：%d %s %.1f\\n\", temp.id, temp.name, temp.score); // 打印原信息\n\n    // ③ 修改成绩并回退一条记录长度原地覆盖写回\n    temp.score = 95.5f;                            // 修改内存中的成绩字段\n    fseek(fp, -(long)sizeof(Student), SEEK_CUR);   // 强转 long 后取负，回退到该记录开头\n    fwrite(&temp, sizeof(Student), 1, fp);         // 原地覆盖写入修改后的记录\n    fflush(fp);                                    // 读写切换/结束前刷新缓冲区\n    fclose(fp);                                    // 关闭文件\n\n    printf(\"修改后：%d %s %.1f（已写回 stu.dat）\\n\", temp.id, temp.name, temp.score);\n    return 0;                                      // 程序正常结束\n}"
        }
      ]
    }
  }
};
