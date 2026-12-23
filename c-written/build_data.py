# -*- coding: utf-8 -*-
r"""
C 语言程序设计笔试母题库构建与本机 GCC 真编译核验脚本（v2.0 动态出卷版）
功能：
  1. 解析 D:\期末复习\ 下 3 份 .docx 模拟卷中的全部题目并标注知识点(topic)与难度(difficulty)；
  2. 合并 extra_bank.py 中的精选扩充题，形成精干高密的统一母题库 bank：
     - single: 56 题 | blank: 26 题 | judge: 32 题 | reading: 26 题 | codeFill: 6 套 | fileExtra: 改错/简答/编程
  3. 调用本机 gcc -Wall -Wextra -std=c99 在 D:\期末复习\_tmp_exp\gcc_verify\ 中
     逐一编译并实跑全部 26 道程序阅读题 + 6 套程序填空参考代码，断言实际输出与标准答案一致；
  4. 自动清理临时目录，输出 c-written/data.js（window.C_WRITTEN_DATA = {...};）。
"""

import json
import re
import shutil
import subprocess
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

# 确保可以导入同目录下的 extra_bank.py
CUR_DIR = Path(__file__).resolve().parent
if str(CUR_DIR) not in sys.path:
    sys.path.insert(0, str(CUR_DIR))

from extra_bank import (  # noqa: E402
    TOPICS,
    EXTRA_SINGLE,
    EXTRA_BLANK,
    EXTRA_JUDGE,
    EXTRA_READING,
    EXTRA_CODE_FILL,
)

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
ROOT_DIR = Path(r"D:\期末复习")
SITE_DIR = ROOT_DIR / "英语口语冲刺网页"
OUT_JS = CUR_DIR / "data.js"
VERIFY_DIR = ROOT_DIR / "_tmp_exp" / "gcc_verify"


# =========================
# 1. XML 解析辅助函数
# =========================

def extract_para_text(p: ET.Element, strip: bool = True) -> str:
    """提取单个 <w:p> 段落文本，保留换行与制表符。"""
    parts: list[str] = []
    for el in p.iter():
        tag = el.tag.split("}")[-1]
        if tag == "t" and el.text:
            parts.append(el.text)
        elif tag == "br":
            parts.append("\n")
        elif tag == "tab":
            parts.append("    ")
    text = "".join(parts).replace("\xa0", " ")
    return text.strip() if strip else text.rstrip()


def extract_cell_text(tc: ET.Element, preserve_code: bool = False) -> str:
    """提取表格单元格文本；代码模式下保留缩进与内部空行。"""
    lines = [extract_para_text(p, strip=not preserve_code) for p in tc.findall(f"{W}p")]
    if preserve_code:
        while lines and not lines[0].strip():
            lines.pop(0)
        while lines and not lines[-1].strip():
            lines.pop()
        return "\n".join(line.rstrip() for line in lines)
    return "\n".join(line for line in lines if line)


def extract_table_rows(tbl: ET.Element, preserve_code: bool = False) -> list[list[str]]:
    """将 Word 表格解析为二维字符串列表。"""
    return [
        [extract_cell_text(tc, preserve_code=preserve_code) for tc in tr.findall(f"{W}tc")]
        for tr in tbl.findall(f"{W}tr")
    ]


def load_body_elements(docx_path: Path) -> list[tuple[str, ET.Element]]:
    """读取 .docx 正文直接子元素（段落 p 与表格 tbl）。"""
    with zipfile.ZipFile(docx_path, "r") as zf:
        root = ET.fromstring(zf.read("word/document.xml"))
    body = root.find(f"{W}body")
    if body is None:
        raise ValueError(f"无法读取 body：{docx_path}")
    return [(c.tag.split("}")[-1], c) for c in body if c.tag.split("}")[-1] in ("p", "tbl")]


def find_section_idx(elems: list[tuple[str, ET.Element]], keyword: str, start: int = 0) -> int:
    """定位包含标题关键词的元素下标。"""
    for idx in range(start, len(elems)):
        tag, el = elems[idx]
        txt = extract_para_text(el) if tag == "p" else extract_table_rows(el)[0][0]
        if keyword in txt:
            return idx
    raise ValueError(f"未找到章节标记：{keyword}")


def split_options_from_line(line: str) -> dict[str, str]:
    """拆分同行多个选项（如 'A. xxx    B. yyy'）。"""
    matches = list(re.finditer(r"(?:^|\s{2,})([A-D])\.\s*", line.strip()))
    if not matches:
        return {}
    opts: dict[str, str] = {}
    for idx, m in enumerate(matches):
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(line.strip())
        opts[m.group(1)] = line.strip()[m.end() : end].strip()
    return opts


def normalize_token(s: str) -> str:
    return re.sub(r"\s+", "", s).rstrip(";")


def build_accepts(ans: str, extra: list[str] | None = None) -> list[str]:
    """生成去重后的等价填空答案列表。"""
    items: list[str] = []
    for cand in [ans] + (extra or []):
        cand = cand.strip()
        if cand and all(normalize_token(cand) != normalize_token(x) for x in items):
            items.append(cand)
    return items


STANDARD_EXTRA_ACCEPTS = {
    ("paper1", "blank", 2, 1): ["地址", "首地址", "指针"],
    ("paper1", "blank", 3, 1): ["sizeof(int)*n", "sizeof(int) * n", "n*sizeof(int)"],
    ("paper1", "blank", 3, 2): ["p=NULL", "p = NULL;"],
    ("paper1", "blank", 4, 1): ["(*p).score"],
    ("paper1", "blank", 5, 2): ["0", "0L", "SEEK_SET"],
    ("paper1", "codeFill", 1, 1): ["struct Node*", "struct Node *"],
    ("paper1", "codeFill", 1, 2): ["sizeof(struct Node)", "sizeof(*p)", "sizeof(Node)"],
    ("paper1", "codeFill", 1, 3): ["p->next=NULL", "(*p).next = NULL", "p->next = 0"],
    ("paper1", "codeFill", 1, 4): ["(*tail).next"],
    ("paper1", "codeFill", 1, 5): ["p!=NULL", "NULL!=p", "p"],
    ("paper1", "codeFill", 1, 6): ["target!=cur->data", "cur->data != target"],
    ("paper1", "codeFill", 1, 7): ["prev=cur"],
    ("paper1", "codeFill", 1, 8): ["head->next", "(*cur).next"],
    ("paper1", "codeFill", 1, 9): ["prev->next = cur->next;", "prev->next=cur->next"],
    ("paper1", "codeFill", 1, 10): ["free(p);"],
    ("paper2", "blank", 2, 1): ["calloc()", "calloc"],
    ("paper2", "blank", 2, 2): ["*((int *)vp)", "*(int*)vp"],
    ("paper2", "blank", 4, 1): ["(*p).birth.y", "p->birth.y"],
    ("paper2", "blank", 5, 1): ["3*sizeof(struct Student)", "3L * sizeof(struct Student)", "sizeof(struct Student) * 3"],
    ("paper2", "blank", 5, 2): ["-1", "-1L", "EOF"],
    ("paper2", "codeFill", 1, 2): ["*maxIdx"],
    ("paper2", "codeFill", 1, 3): ["sum/n", "sum / n"],
    ("paper2", "codeFill", 1, 4): ["n-1-i", "n - i - 1"],
    ("paper2", "codeFill", 1, 5): ["strcmp(a[j].name, a[j+1].name)", "strcmp(a[j].name,a[j+1].name)"],
    ("paper2", "codeFill", 1, 6): ["a[j+1]=tmp", "a[j + 1] = tmp;"],
    ("paper2", "codeFill", 1, 7): ["NULL == fin", "!fin", "fin==NULL"],
    ("paper2", "codeFill", 1, 8): ["&list[n].score"],
    ("paper2", "codeFill", 1, 9): ["&best"],
    ("paper2", "codeFill", 1, 10): ["fclose(fout);"],
    ("fileio", "blank", 1, 1): ["NULL", "0"],
    ("fileio", "blank", 1, 2): ["EOF", "-1"],
    ("fileio", "blank", 1, 3): ["NULL"],
    ("fileio", "blank", 2, 1): ["0", "0L"],
    ("fileio", "blank", 2, 2): ["SEEK_SET", "0"],
    ("fileio", "blank", 3, 1): ["long", "long int"],
    ("fileio", "blank", 3, 2): ["SEEK_CUR", "1"],
    ("fileio", "blank", 4, 2): ["sizeof(double)", "sizeof(*arr)"],
    ("fileio", "blank", 5, 1): ["fseek", "rewind", "fsetpos"],
    ("fileio", "blank", 5, 2): ["rewind", "fseek", "fsetpos"],
    ("fileio", "blank", 6, 1): ["成功赋值的输入项个数", "成功读取并赋值的输入项个数", "成功匹配的项数", "成功赋值的项数", "成功读入的项数"],
}

# 原有 3 份卷题目的精确知识点标签映射
TOPIC_MAP = {
    # paper1
    "paper1-s1": "basic", "paper1-s2": "basic", "paper1-s3": "io", "paper1-s4": "flow",
    "paper1-s5": "array", "paper1-s6": "array", "paper1-s7": "func", "paper1-s8": "pointer",
    "paper1-s9": "struct", "paper1-s10": "file",
    "paper1-b1": "basic", "paper1-b2": "array", "paper1-b3": "pointer", "paper1-b4": "struct", "paper1-b5": "file",
    "paper1-j1": "basic", "paper1-j2": "io", "paper1-j3": "array", "paper1-j4": "pointer", "paper1-j5": "file",
    "paper1-r1": "basic", "paper1-r2": "flow", "paper1-r3": "func", "paper1-r4": "func",
    "paper1-r5": "func", "paper1-r6": "array", "paper1-r7": "pointer", "paper1-r8": "file",
    "paper1-cf1": "struct",
    # paper2
    "paper2-s1": "basic", "paper2-s2": "io", "paper2-s3": "flow", "paper2-s4": "array",
    "paper2-s5": "func", "paper2-s6": "pointer", "paper2-s7": "pointer", "paper2-s8": "pointer",
    "paper2-s9": "struct", "paper2-s10": "file",
    "paper2-b1": "pointer", "paper2-b2": "pointer", "paper2-b3": "func", "paper2-b4": "struct", "paper2-b5": "file",
    "paper2-j1": "basic", "paper2-j2": "array", "paper2-j3": "func", "paper2-j4": "pointer", "paper2-j5": "file",
    "paper2-r1": "basic", "paper2-r2": "flow", "paper2-r3": "func", "paper2-r4": "flow",
    "paper2-r5": "array", "paper2-r6": "pointer", "paper2-r7": "struct", "paper2-r8": "file",
    "paper2-cf1": "file",
}


# =========================
# 2. 解析原有 3 份 .docx 模拟卷
# =========================

def parse_standard_paper(docx_path: Path, paper_id: str, difficulty: str, source_label: str) -> dict:
    """解析卷一 / 卷二为标准母题列表。"""
    elems = load_body_elements(docx_path)
    i_single = find_section_idx(elems, "一、单项选择题")
    i_blank = find_section_idx(elems, "二、填空题", i_single)
    i_judge = find_section_idx(elems, "三、判断题", i_blank)
    i_read = find_section_idx(elems, "四、程序阅读题", i_judge)
    i_fill = find_section_idx(elems, "五、程序填空题", i_read)
    i_ans = find_section_idx(elems, "参考答案与详细解析", i_fill)

    i_ans_single = find_section_idx(elems, "一、单项选择题参考答案", i_ans)
    i_ans_blank = find_section_idx(elems, "二、填空题参考答案", i_ans_single)
    i_ans_judge = find_section_idx(elems, "三、判断题参考答案", i_ans_blank)
    i_ans_read = find_section_idx(elems, "四、程序阅读题参考答案", i_ans_judge)
    i_ans_fill = find_section_idx(elems, "五、程序填空题参考答案", i_ans_read)

    single_ans_map, single_exp_map = {}, {}
    for idx in range(i_ans_single + 1, i_ans_blank):
        tag, el = elems[idx]
        if tag == "tbl":
            rows = extract_table_rows(el)
            for ci in range(len(rows[0])):
                if rows[0][ci].strip().isdigit():
                    single_ans_map[int(rows[0][ci].strip())] = rows[1][ci].strip().upper()
        else:
            m = re.match(r"^[•·]?\s*第\s*(\d+)\s*题[（(][A-D][）)]\s*[：:]\s*(.*)$", extract_para_text(el))
            if m:
                single_exp_map[int(m.group(1))] = m.group(2).strip()

    blank_ans_map = {}
    for idx in range(i_ans_blank + 1, i_ans_judge):
        tag, el = elems[idx]
        if tag != "p":
            continue
        m = re.match(r"^[•·]?\s*第\s*(\d+)\s*题[：:]\s*(.*?)\s*——\s*(.*)$", extract_para_text(el))
        if m:
            raw_ans = m.group(2).strip()
            parts = [re.sub(r"（(?:或|写|两空|若)[^）]*）", "", ps).strip() for ps in re.split(r"\s*；\s*", raw_ans)]
            blank_ans_map[int(m.group(1))] = (parts, raw_ans, m.group(3).strip())

    judge_ans_map = {}
    for idx in range(i_ans_judge + 1, i_ans_read):
        tag, el = elems[idx]
        if tag != "p":
            continue
        m = re.match(r"^[•·]?\s*第\s*(\d+)\s*题[（(]([√×对错])[）)]\s*[：:]\s*(.*)$", extract_para_text(el))
        if m:
            judge_ans_map[int(m.group(1))] = ("T" if m.group(2) in ("√", "对") else "F", m.group(3).strip())

    read_ans_map, cur_rn = {}, None
    for idx in range(i_ans_read + 1, i_ans_fill):
        tag, el = elems[idx]
        if tag != "p":
            continue
        txt = extract_para_text(el)
        mh = re.match(r"^第\s*(\d+)\s*题.*输出[：:]\s*(.*)$", txt)
        if mh:
            cur_rn = int(mh.group(1))
            read_ans_map[cur_rn] = (mh.group(2).strip(), "")
        elif cur_rn is not None and txt.startswith("解析追踪"):
            read_ans_map[cur_rn] = (read_ans_map[cur_rn][0], re.sub(r"^解析追踪[：:]\s*", "", txt).strip())

    fill_ans_map, fill_exp_map, fill_ref_code, fill_verify = {}, {}, "", ""
    for idx in range(i_ans_fill + 1, len(elems)):
        tag, el = elems[idx]
        if tag == "tbl":
            rows = extract_table_rows(el, preserve_code=False)
            if len(rows) == 2 and len(rows[0]) == 5:
                for r in rows:
                    for cell in r:
                        mc = re.match(r"^\((\d+)\)\s*(.*)$", cell.strip())
                        if mc:
                            fill_ans_map[int(mc.group(1))] = mc.group(2).strip()
            else:
                ct = extract_table_rows(el, preserve_code=True)[0][0]
                if "#include" in ct:
                    fill_ref_code = ct
        else:
            txt = extract_para_text(el)
            me = re.match(r"^[•·]?\s*第\s*\((\d+)\)\s*空\s+.*?[：:]\s*(.*)$", txt)
            if me:
                fill_exp_map[int(me.group(1))] = me.group(2).strip()
            elif txt.startswith("运行验证结果"):
                fill_verify = re.sub(r"^运行验证结果[：:]\s*", "", txt).strip()

    # 题干解析
    singles, cur_q = [], None
    for idx in range(i_single + 1, i_blank):
        tag, el = elems[idx]
        if tag == "p":
            txt = extract_para_text(el)
            if not txt:
                continue
            mq = re.match(r"^(\d+)\.\s*(.*)$", txt)
            if mq:
                if cur_q:
                    singles.append(cur_q)
                num = int(mq.group(1))
                qid = f"{paper_id}-s{num}"
                cur_q = {
                    "id": qid, "num": num, "score": 2,
                    "topic": TOPIC_MAP[qid], "difficulty": difficulty, "source": source_label,
                    "stem": mq.group(2).strip(), "code": "", "options": {},
                    "answer": single_ans_map[num], "explanation": single_exp_map[num],
                }
            elif cur_q is not None:
                cur_q["options"].update(split_options_from_line(txt))
        elif tag == "tbl" and cur_q is not None:
            rows = extract_table_rows(el, preserve_code=True)
            if re.match(r"^A\.\s*", rows[0][0].strip()):
                for r in rows:
                    for cell in r:
                        mo = re.match(r"^([A-D])\.\s*(.*)$", cell.strip(), re.S)
                        if mo:
                            cur_q["options"][mo.group(1)] = mo.group(2).strip()
            else:
                cur_q["code"] = rows[0][0]
    if cur_q:
        singles.append(cur_q)

    blanks = []
    for idx in range(i_blank + 1, i_judge):
        tag, el = elems[idx]
        if tag != "p":
            continue
        m = re.match(r"^(\d+)\.\s*(.*)$", extract_para_text(el))
        if m:
            num = int(m.group(1))
            qid = f"{paper_id}-b{num}"
            parts, raw_ans, exp = blank_ans_map[num]
            blanks.append({
                "id": qid, "num": num, "score": 2,
                "topic": TOPIC_MAP[qid], "difficulty": difficulty, "source": source_label,
                "stem": m.group(2).strip(),
                "blanks": [
                    {"index": bi, "answer": a, "accepts": build_accepts(a, STANDARD_EXTRA_ACCEPTS.get((paper_id, "blank", num, bi)))}
                    for bi, a in enumerate(parts, start=1)
                ],
                "rawAnswer": raw_ans, "explanation": exp,
            })

    judges = []
    for idx in range(i_judge + 1, i_read):
        tag, el = elems[idx]
        if tag != "p":
            continue
        m = re.match(r"^(\d+)\.\s*(?:[（(]\s*[）)])?\s*(.*)$", extract_para_text(el))
        if m:
            num = int(m.group(1))
            qid = f"{paper_id}-j{num}"
            ans_tf, exp = judge_ans_map[num]
            judges.append({
                "id": qid, "num": num, "score": 2,
                "topic": TOPIC_MAP[qid], "difficulty": difficulty, "source": source_label,
                "stem": m.group(2).strip(), "answer": ans_tf, "explanation": exp,
            })

    readings, cur_r = [], None
    for idx in range(i_read + 1, i_fill):
        tag, el = elems[idx]
        if tag == "p":
            m = re.match(r"^第\s*(\d+)\s*题\s*(.*)$", extract_para_text(el))
            if m:
                if cur_r:
                    readings.append(cur_r)
                num = int(m.group(1))
                qid = f"{paper_id}-r{num}"
                ans_val, exp = read_ans_map[num]
                cur_r = {
                    "id": qid, "num": num, "score": 5,
                    "topic": TOPIC_MAP[qid], "difficulty": difficulty, "source": source_label,
                    "title": m.group(2).strip().strip("（）()"),
                    "prompt": "", "code": "", "answer": ans_val, "explanation": exp,
                }
        elif tag == "tbl" and cur_r is not None:
            ct = extract_table_rows(el, preserve_code=True)[0][0]
            if not ct.startswith("作答区"):
                cur_r["code"] = ct
    if cur_r:
        readings.append(cur_r)

    fill_title, fill_desc, fill_code = "", "", ""
    for idx in range(i_fill + 1, i_ans):
        tag, el = elems[idx]
        if tag == "p":
            txt = extract_para_text(el)
            if not txt or txt.startswith("请在下方"):
                continue
            if not fill_title:
                fill_title = txt
            elif not fill_desc:
                fill_desc = txt
        elif tag == "tbl":
            ct = extract_table_rows(el, preserve_code=True)[0][0]
            if "#include" in ct:
                fill_code = ct

    cf_id = f"{paper_id}-cf1"
    code_fill = {
        "id": cf_id, "topic": TOPIC_MAP[cf_id], "difficulty": difficulty, "source": source_label,
        "title": fill_title, "description": fill_desc, "code": fill_code,
        "scorePerBlank": 2, "score": 20,
        "blanks": [
            {
                "num": k, "answer": fill_ans_map[k],
                "accepts": build_accepts(fill_ans_map[k], STANDARD_EXTRA_ACCEPTS.get((paper_id, "codeFill", 1, k))),
                "explanation": fill_exp_map[k],
            }
            for k in range(1, 11)
        ],
        "refCode": fill_ref_code, "verifyOutput": fill_verify,
    }
    return {"single": singles, "blank": blanks, "judge": judges, "reading": readings, "codeFill": code_fill}


def parse_fileio_paper(docx_path: Path) -> dict:
    """解析《C语言_文件操作_笔试全知识点模拟卷.docx》合并入统一母题库（所有题标为 topic='file'）。"""
    elems = load_body_elements(docx_path)
    i_single = find_section_idx(elems, "一、单项选择题")
    i_blank = find_section_idx(elems, "二、填空题", i_single)
    i_judge = find_section_idx(elems, "三、判断题", i_blank)
    i_read = find_section_idx(elems, "四、读程序写结果题", i_judge)
    i_debug = find_section_idx(elems, "五、程序改错题", i_read)
    i_short = find_section_idx(elems, "六、简答题", i_debug)
    i_coding = find_section_idx(elems, "七、综合编程题", i_short)
    i_ans = find_section_idx(elems, "参考答案与详细解析", i_coding)

    i_ans_single = find_section_idx(elems, "一、单项选择题答案与精析", i_ans)
    i_ans_blank = find_section_idx(elems, "二、填空题答案", i_ans_single)
    i_ans_judge = find_section_idx(elems, "三、判断题答案与纠错", i_ans_blank)
    i_ans_read = find_section_idx(elems, "四、读程序写结果答案与追踪", i_ans_judge)
    i_ans_debug = find_section_idx(elems, "五、程序改错参考答案", i_ans_read)
    i_ans_short = find_section_idx(elems, "六、简答题参考要点", i_ans_debug)
    i_ans_coding = find_section_idx(elems, "七、综合编程题参考代码", i_ans_short)

    single_ans_map, single_exp_map = {}, {}
    for idx in range(i_ans_single + 1, i_ans_blank):
        tag, el = elems[idx]
        if tag == "tbl":
            rows = extract_table_rows(el)
            for ri in range(0, len(rows), 2):
                for ci, cell in enumerate(rows[ri]):
                    mn = re.search(r"(\d+)", cell)
                    if mn:
                        single_ans_map[int(mn.group(1))] = rows[ri + 1][ci].strip().upper()
        else:
            txt = extract_para_text(el)
            m_rng = re.match(r"^[•·]?\s*第\s*(\d+)\s*[~～-]\s*(\d+)\s*题[（(][^）)]+[）)]\s*[：:]\s*(.*)$", txt)
            m_one = re.match(r"^[•·]?\s*第\s*(\d+)\s*题[（(][^）)]+[）)]\s*[：:]\s*(.*)$", txt)
            if m_rng:
                for k in range(int(m_rng.group(1)), int(m_rng.group(2)) + 1):
                    single_exp_map[k] = m_rng.group(3).strip()
            elif m_one:
                single_exp_map[int(m_one.group(1))] = m_one.group(2).strip()

    blank_ans_map = {}
    for idx in range(i_ans_blank + 1, i_ans_judge):
        tag, el = elems[idx]
        if tag != "p":
            continue
        m = re.match(r"^(\d+)\.\s*(.*)$", extract_para_text(el))
        if m:
            raw = m.group(2).strip()
            clean = re.sub(r"（(?:写|两空|若)[^）]*）", "", raw).strip()
            blank_ans_map[int(m.group(1))] = ([x.strip() for x in re.split(r"\s*；\s*", clean) if x.strip()], raw)

    judge_ans_map = {}
    for idx in range(i_ans_judge + 1, i_ans_read):
        tag, el = elems[idx]
        if tag != "p":
            continue
        m = re.match(r"^(\d+)\.\s*([√×])\s*(.*)$", extract_para_text(el))
        if m:
            judge_ans_map[int(m.group(1))] = ("T" if m.group(2) == "√" else "F", m.group(3).strip())

    read_ans_data = {
        1: {"answer": "C G 7 | ABCDXFGH", "explanation": "", "hint": "格式：屏幕输出 | 文件最终内容（如 C G 7 | ABCDXFGH）"},
        2: {"answer": "[1:abc][2:d\n][3:ef]", "explanation": "", "hint": "注意第 2 次读到的 '\\n' 会实际换行！"},
    }
    cur_rn = None
    for idx in range(i_ans_read + 1, i_ans_debug):
        tag, el = elems[idx]
        if tag == "p":
            txt = extract_para_text(el)
            mh = re.match(r"^第\s*(\d+)\s*题", txt)
            if mh:
                cur_rn = int(mh.group(1))
            elif txt.startswith("追踪") and cur_rn is not None:
                read_ans_data[cur_rn]["explanation"] = re.sub(r"^追踪[：:]\s*", "", txt).strip()

    debug_answers = [extract_para_text(el) for tag, el in elems[i_ans_debug + 1 : i_ans_short] if tag == "p" and extract_para_text(el)]
    short_ans_map = {}
    for tag, el in elems[i_ans_short + 1 : i_ans_coding]:
        if tag == "p":
            ms = re.match(r"^(\d+)\.\s*(.*)$", extract_para_text(el))
            if ms:
                short_ans_map[int(ms.group(1))] = ms.group(2).strip()
    coding_refs = [
        extract_table_rows(el, preserve_code=True)[0][0]
        for tag, el in elems[i_ans_coding + 1 :]
        if tag == "tbl" and "#include" in extract_table_rows(el, preserve_code=True)[0][0]
    ]

    singles, cur_q = [], None
    for tag, el in elems[i_single + 1 : i_blank]:
        if tag != "p":
            continue
        txt = extract_para_text(el)
        if not txt:
            continue
        mq = re.match(r"^(\d+)\.\s*(.*)$", txt)
        if mq:
            if cur_q:
                singles.append(cur_q)
            num = int(mq.group(1))
            cur_q = {
                "id": f"fileio-s{num}", "num": num, "score": 2,
                "topic": "file", "difficulty": "mid", "source": "文件操作专项",
                "stem": mq.group(2).strip(), "code": "", "options": {},
                "answer": single_ans_map[num], "explanation": single_exp_map[num],
            }
        elif cur_q is not None:
            cur_q["options"].update(split_options_from_line(txt))
    if cur_q:
        singles.append(cur_q)

    blanks = []
    for tag, el in elems[i_blank + 1 : i_judge]:
        if tag != "p":
            continue
        m = re.match(r"^(\d+)\.\s*(.*)$", extract_para_text(el))
        if m:
            num = int(m.group(1))
            parts, raw_ans = blank_ans_map[num]
            blanks.append({
                "id": f"fileio-b{num}", "num": num, "score": 2,
                "topic": "file", "difficulty": "mid", "source": "文件操作专项",
                "stem": m.group(2).strip(),
                "blanks": [
                    {"index": bi, "answer": a, "accepts": build_accepts(a, STANDARD_EXTRA_ACCEPTS.get(("fileio", "blank", num, bi)))}
                    for bi, a in enumerate(parts, start=1)
                ],
                "rawAnswer": raw_ans, "explanation": f"标准答案：{raw_ans}",
            })

    judges = []
    for tag, el in elems[i_judge + 1 : i_read]:
        if tag != "p":
            continue
        m = re.match(r"^(\d+)\.\s*(?:[（(]\s*[）)])?\s*(.*)$", extract_para_text(el))
        if m:
            num = int(m.group(1))
            ans_tf, exp = judge_ans_map[num]
            judges.append({
                "id": f"fileio-j{num}", "num": num, "score": 2,
                "topic": "file", "difficulty": "mid", "source": "文件操作专项",
                "stem": m.group(2).strip(), "answer": ans_tf, "explanation": exp,
            })

    readings, cur_r = [], None
    for tag, el in elems[i_read + 1 : i_debug]:
        if tag == "p":
            txt = extract_para_text(el)
            if not txt:
                continue
            m = re.match(r"^第\s*(\d+)\s*题\s*(.*)$", txt)
            if m:
                if cur_r:
                    readings.append(cur_r)
                num = int(m.group(1))
                meta_r = read_ans_data[num]
                cur_r = {
                    "id": f"fileio-r{num}", "num": num, "score": 5,
                    "topic": "file", "difficulty": "hard", "source": "文件操作专项",
                    "title": m.group(2).strip().strip("（）()"),
                    "prompt": "", "code": "", "answer": meta_r["answer"],
                    "hint": meta_r["hint"], "explanation": meta_r["explanation"],
                }
            elif cur_r is not None:
                cur_r["prompt"] = (cur_r["prompt"] + " " + txt).strip()
        elif tag == "tbl" and cur_r is not None:
            ct = extract_table_rows(el, preserve_code=True)[0][0]
            if not ct.startswith("作答区"):
                cur_r["code"] = ct
    if cur_r:
        readings.append(cur_r)

    debug_prompt, debug_code = "", ""
    for tag, el in elems[i_debug + 1 : i_short]:
        if tag == "p":
            txt = extract_para_text(el)
            if txt:
                debug_prompt = (debug_prompt + "\n" + txt).strip()
        elif tag == "tbl":
            ct = extract_table_rows(el, preserve_code=True)[0][0]
            if "#include" in ct:
                debug_code = ct

    shorts = []
    for tag, el in elems[i_short + 1 : i_coding]:
        if tag == "p":
            m = re.match(r"^(\d+)\.\s*(.*)$", extract_para_text(el))
            if m:
                num = int(m.group(1))
                shorts.append({"id": f"fileio-sh{num}", "num": num, "score": 4, "topic": "file", "stem": m.group(2).strip(), "refAnswer": short_ans_map[num]})

    codings, cur_c = [], None
    for tag, el in elems[i_coding + 1 : i_ans]:
        if tag == "p":
            txt = extract_para_text(el)
            if not txt:
                continue
            m = re.match(r"^(\d+)\.\s*(.*)$", txt)
            if m:
                if cur_c:
                    codings.append(cur_c)
                num = int(m.group(1))
                cur_c = {"id": f"fileio-c{num}", "num": num, "score": 7, "topic": "file", "stem": m.group(2).strip(), "refCode": coding_refs[num - 1]}
            elif cur_c is not None:
                cur_c["stem"] += "\n" + txt
    if cur_c:
        codings.append(cur_c)

    return {
        "single": singles, "blank": blanks, "judge": judges, "reading": readings,
        "fileExtra": {
            "debug": {"id": "fileio-d1", "topic": "file", "title": "程序改错（找出全部 6 处错误或严重隐患）", "prompt": debug_prompt, "code": debug_code, "score": 12, "answers": debug_answers},
            "short": shorts,
            "coding": codings,
        },
    }


# =========================
# 3. 本机 GCC -Wall -Wextra -std=c99 真编译实跑校验
# =========================

def run_gcc_verification(readings: list[dict], code_fills: list[dict]) -> None:
    """逐一编译并运行全部程序阅读题与程序填空参考代码，确认输出 100% 匹配标准答案。"""
    if VERIFY_DIR.exists():
        shutil.rmtree(VERIFY_DIR)
    VERIFY_DIR.mkdir(parents=True, exist_ok=True)

    try:
        # 1) 逐一核验 26 道程序阅读题
        for item in readings:
            qid = item["id"]
            sub = VERIFY_DIR / qid
            sub.mkdir(parents=True, exist_ok=True)
            # 为依赖外部文件的题目准备严格匹配的初始输入文件
            if qid == "fileio-r1":
                (sub / "test.dat").write_bytes(b"ABCDEFGH")
            elif qid == "fileio-r2":
                (sub / "lines.txt").write_bytes(b"abcd\nef")

            c_file = sub / "main.c"
            exe_file = sub / "main.exe"
            c_file.write_text(item["code"], encoding="utf-8")

            comp = subprocess.run(
                ["gcc", "-Wall", "-Wextra", "-std=c99", str(c_file), "-o", str(exe_file)],
                capture_output=True, text=True, encoding="utf-8", errors="replace",
            )
            if comp.returncode != 0:
                raise RuntimeError(f"GCC 编译失败 [{qid}]:\n{comp.stderr}")

            run = subprocess.run([str(exe_file)], cwd=str(sub), capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=5)
            if run.returncode != 0:
                raise RuntimeError(f"运行失败 [{qid}]: code={run.returncode} stderr={run.stderr}")

            actual = run.stdout.replace("\r\n", "\n").rstrip(" \n")
            if qid == "fileio-r1":
                file_after = (sub / "test.dat").read_bytes().decode("ascii")
                actual_combined = f"{actual} | {file_after}"
                expected = item["answer"]
                assert actual_combined == expected, f"输出不匹配 [{qid}]: actual={actual_combined!r} expected={expected!r}"
            else:
                expected = item["answer"].replace("\r\n", "\n").rstrip(" \n")
                assert actual == expected, f"输出不匹配 [{qid}]: actual={actual!r} expected={expected!r}"

        # 2) 逐一核验 6 套程序填空完整参考代码
        for cf in code_fills:
            cid = cf["id"]
            sub = VERIFY_DIR / cid
            sub.mkdir(parents=True, exist_ok=True)
            if cid == "paper2-cf1":
                (sub / "scores.txt").write_text("Bob 88.0\nDavid 96.0\nAlice 96.0\nCindy 80.0\n", encoding="utf-8")

            c_file = sub / "ref.c"
            exe_file = sub / "ref.exe"
            c_file.write_text(cf["refCode"], encoding="utf-8")

            comp = subprocess.run(
                ["gcc", "-Wall", "-Wextra", "-std=c99", str(c_file), "-o", str(exe_file)],
                capture_output=True, text=True, encoding="utf-8", errors="replace",
            )
            if comp.returncode != 0:
                raise RuntimeError(f"GCC 编译失败 [{cid}]:\n{comp.stderr}")

            run = subprocess.run([str(exe_file)], cwd=str(sub), capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=5)
            if run.returncode != 0:
                raise RuntimeError(f"运行失败 [{cid}]: code={run.returncode}")

            out_norm = run.stdout.replace("\r\n", "\n").strip()
            if cid == "paper1-cf1":
                assert out_norm == "10 30 40", f"[{cid}] 实跑输出异常: {out_norm!r}"
            elif cid == "paper2-cf1":
                assert out_norm == "Avg=90.00 Top=David", f"[{cid}] 实跑输出异常: {out_norm!r}"
                rank_txt = (sub / "rank.txt").read_text(encoding="utf-8").strip().splitlines()
                assert len(rank_txt) == 4 and rank_txt[0].startswith("Alice") and rank_txt[1].startswith("David"), f"[{cid}] rank.txt 异常: {rank_txt}"
            else:
                assert out_norm == cf["verifyOutput"].strip(), f"[{cid}] 实跑输出异常: {out_norm!r} != {cf['verifyOutput']!r}"

            # 校验 10 个占位符全部存在于题目代码中，并验证把标准答案代回模板后亦可正常 GCC 编译运行！
            sub_code = cf["code"]
            for b in cf["blanks"]:
                assert f"___({b['num']})___" in cf["code"], f"[{cid}] 缺少占位符 ___({b['num']})___"
                sub_code = sub_code.replace(f"___({b['num']})___", b["answer"])
            assert "___(" not in sub_code, f"[{cid}] 仍存在未替换的占位符！"
            sub_c = sub / "sub.c"
            sub_exe = sub / "sub.exe"
            sub_c.write_text(sub_code, encoding="utf-8")
            sub_comp = subprocess.run(
                ["gcc", "-Wall", "-Wextra", "-std=c99", str(sub_c), "-o", str(sub_exe)],
                capture_output=True, text=True, encoding="utf-8", errors="replace",
            )
            if sub_comp.returncode != 0:
                raise RuntimeError(f"GCC 代回模板编译失败 [{cid}]:\n{sub_comp.stderr}")
            sub_run = subprocess.run([str(sub_exe)], cwd=str(sub), capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=5)
            assert sub_run.stdout.replace("\r\n", "\n").strip() == out_norm, f"[{cid}] 代回模板输出与参考代码不一致: {sub_run.stdout!r} vs {out_norm!r}"

        print(f"GCC_VERIFY_OK: reading={len(readings)}/26 codeFill={len(code_fills)}/6 (all compiled & matched)")
    finally:
        # 无论成功或失败都彻底清理 D 盘临时验证目录
        if VERIFY_DIR.exists():
            shutil.rmtree(VERIFY_DIR, ignore_errors=True)


def main() -> int:
    """整合母题库 -> GCC 校验 -> 输出 c-written/data.js。"""
    p1 = parse_standard_paper(ROOT_DIR / "C语言笔试全知识点模拟卷_卷一(难度0.6).docx", "paper1", "mid", "卷一 · 标准夯实")
    p2 = parse_standard_paper(ROOT_DIR / "C语言笔试全知识点模拟卷_卷二(难度0.8).docx", "paper2", "hard", "卷二 · 进阶拔高")
    fio = parse_fileio_paper(ROOT_DIR / "C语言_文件操作_笔试全知识点模拟卷.docx")

    singles = p1["single"] + p2["single"] + fio["single"] + EXTRA_SINGLE
    blanks = p1["blank"] + p2["blank"] + fio["blank"] + EXTRA_BLANK
    judges = p1["judge"] + p2["judge"] + fio["judge"] + EXTRA_JUDGE
    readings = p1["reading"] + p2["reading"] + fio["reading"] + EXTRA_READING
    code_fills = [p1["codeFill"], p2["codeFill"]] + EXTRA_CODE_FILL

    # 合并母题后应用审计核验补丁（修复泄题提示、串题解析、C99 精确表述与缺失等价答案）
    single_exp_patches = {
        "fileio-s13": "fseek(fp, 0L, SEEK_END) 将文件位置指针移动到文件末尾（偏移量等于文件总字节数），紧接着调用 ftell(fp) 即可返回文件从开头到末尾的总字节数（即文件大小）。",
        "fileio-s14": "文件共 20 字节，当前偏移量为 12。A（从头移至 4）、B（12-8=4）、C（20-16=4）均正确；而 D 中 fseek(fp, 4L, SEEK_CUR) 会向后移动到偏移量 16，写法错误。",
        "fileio-s15": "sizeof 返回无符号 size_t 类型，直接写 -sizeof(struct Node) 会发生无符号下溢变成超大整数；应先强转为有符号 long 再取负，即 -(long)sizeof(struct Node)。rewind 只接受 1 个参数 fp。",
    }
    for q in singles:
        if q["id"] in single_exp_patches:
            q["explanation"] = single_exp_patches[q["id"]]

    blank_map = {q["id"]: q for q in blanks}
    if "paper1-b2" in blank_map:
        blank_map["paper1-b2"]["blanks"][0]["accepts"] += ["首元素地址", "起始地址"]
    if "paper1-b3" in blank_map:
        blank_map["paper1-b3"]["blanks"][0]["accepts"] += ["n * sizeof(*p)", "sizeof(*p) * n"]
    if "paper2-b5" in blank_map:
        # ftell 失败返回 -1L（long），不等同于 EOF；同时补全强转 long 的等价写法
        blank_map["paper2-b5"]["blanks"][0]["accepts"] += [
            "3L * (long)sizeof(struct Student)",
            "3 * (long)sizeof(struct Student)",
            "sizeof(struct Student) * 3L",
            "(long)(3 * sizeof(struct Student))",
        ]
        b2_acc = blank_map["paper2-b5"]["blanks"][1]["accepts"]
        blank_map["paper2-b5"]["blanks"][1]["accepts"] = [x for x in b2_acc if x != "EOF"]
    if "fileio-b1" in blank_map:
        blank_map["fileio-b1"]["blanks"][2]["accepts"].append("0")
    if "fileio-b4" in blank_map:
        blank_map["fileio-b4"]["blanks"][0]["accepts"].append("&arr[0]")
        blank_map["fileio-b4"]["blanks"][1]["accepts"].append("sizeof(arr[0])")
    if "fileio-b5" in blank_map:
        blank_map["fileio-b5"]["stem"] = "在使用 \"r+\"、\"w+\"、\"a+\" 等可读写模式操作同一文件时，从写操作切换为读操作可用 ______________、______________ 或 fflush；从读操作切换为写操作则需插入定位函数（如 fseek/rewind/fsetpos），否则属于未定义行为。"
        blank_map["fileio-b5"]["blanks"][0]["accepts"] += ["fseek()", "rewind()", "fsetpos()"]
        blank_map["fileio-b5"]["blanks"][1]["accepts"] += ["fseek()", "rewind()", "fsetpos()"]
        blank_map["fileio-b5"]["explanation"] = "按 C99 标准：写切读可用 fflush/fseek/rewind/fsetpos；读切写（未到 EOF）必须调用 fseek/rewind/fsetpos 等定位函数，对输入流调用 fflush 属于未定义行为。两空顺序可互换且不要填重复函数。"

    for j in judges:
        if j["id"] == "fileio-j1":
            j["stem"] = "在 C 语言中，fscanf 和 fprintf 通常用于文本文件的格式化读写，不宜直接用来按内存原样读写二进制结构体。"
            j["explanation"] = "虽然 C99 允许对二进制流调用 fscanf/fprintf，但它们会做文本格式化转换，不会按内存二进制原样读写结构体；二进制结构体应使用 fread/fwrite。"

    for r in readings:
        if r["id"] == "fileio-r1":
            # 移除占位符中直接泄露的标准答案，改为中性示例
            r["hint"] = "格式：屏幕输出 | 文件最终内容（示例：A B 5 | ABCDEFGH）"
        elif r["id"] == "paper2-r5" and r["title"].endswith("不变"):
            r["title"] += "）"

    # 严格数量与唯一 ID 断言
    assert len(singles) >= 56 and len(blanks) >= 26 and len(judges) >= 32
    assert len(readings) == 26 and len(code_fills) == 6
    all_ids = [x["id"] for x in singles + blanks + judges + readings + code_fills]
    assert len(all_ids) == len(set(all_ids)), "存在重复题号 ID！"
    for q in singles:
        assert set(q["options"].keys()) == {"A", "B", "C", "D"} and q["answer"] in "ABCD"

    # 本机 GCC 全量真编译实跑核验
    run_gcc_verification(readings, code_fills)

    payload = {
        "version": "2.0.0",
        "generatedAt": "2026-12-23",
        "topics": TOPICS,
        "bank": {
            "single": singles,
            "blank": blanks,
            "judge": judges,
            "reading": readings,
            "codeFill": code_fills,
            "fileExtra": fio["fileExtra"],
        },
    }
    js_content = (
        "// 自动生成：C 语言笔试动态出卷母题库 v2.0（所有程序阅读与程序填空均已通过本机 GCC -Wall -Wextra -std=c99 实跑校验）\n"
        "window.C_WRITTEN_DATA = "
        + json.dumps(payload, ensure_ascii=False, indent=2)
        + ";\n"
    )
    OUT_JS.write_text(js_content, encoding="utf-8")

    fav_src = SITE_DIR / "favicon.ico"
    if fav_src.exists():
        shutil.copy2(fav_src, CUR_DIR / "favicon.ico")

    print(
        f"C_BANK_V2_OK: single={len(singles)} blank={len(blanks)} judge={len(judges)} "
        f"reading={len(readings)} codeFill={len(code_fills)} size={OUT_JS.stat().st_size} bytes"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
