# -*- coding: utf-8 -*-
r"""
超星学习通《大学生心理健康》课程全题库（1,601 题）解析与构建脚本
功能说明：
  1. 直接从 D 盘归档压缩包内存中读取 01–10 共 10 册 PDF（零临时文件，不写入 C 盘）；
  2. 剥离页脚、节标题及 01/02 册的个人作答记录（“错题”标签、“本次作答：...”行）；
  3. 严格解析单选题、多选题、判断题，并将答案字母与选项文本做 100% 交叉校验；
  4. 生成固定卷 A / B（各 70 题 = 100 分，互不重叠）及 10 章完整原序索引；
  5. 输出紧凑 JS 数据文件 psychology/data_full.js，供前端独立挂载到“题库二 · 课程全题库”。
"""

import json
import re
import zipfile
from collections import Counter
from pathlib import Path

import pymupdf  # PyMuPDF 库，用于高效读取 PDF 文本流

# 输入：归档到 D 盘的 1,601 题完整压缩包路径
ZIP_PATH = Path(r"D:\期末复习\考纲\大学生心理健康考纲\大学生心理健康_题库全集_1601题.zip")
# 输出：与现有 data.js（200 题章节测验库）彻底分离的独立数据文件
OUT_JS = Path(r"D:\期末复习\英语口语冲刺网页\psychology\data_full.js")

# 每章期望的 (总题数, 单选题数, 多选题数, 判断题数)，用于严格防漏题校验
EXPECTED_COUNTS = {
    1: (155, 66, 32, 57),
    2: (154, 68, 33, 53),
    3: (172, 74, 34, 64),
    4: (155, 58, 41, 56),
    5: (154, 68, 29, 57),
    6: (170, 78, 32, 60),
    7: (151, 61, 34, 56),
    8: (178, 80, 35, 63),
    9: (171, 80, 35, 56),
    10: (141, 64, 28, 49),
}

# 10 章元数据（标题严格对齐 PDF 封面，速记要点融合总览册平台口径易错点）
MODULES = [
    {
        "id": "ch1",
        "chapter": "第1章",
        "name": "第1章 心理健康与心理咨询",
        "shortName": "心理健康",
        "keyPoints": [
            "心理是人脑的机能，是对客观现实的主观能动反映；客观现实是心理的源泉和内容，个体通过实践与主观能动性参与其中（“环境起决定作用”判错）。",
            "心理健康具有动态性、相对性和连续性：健康与不健康之间没有绝对分界，一时一事的情绪或行为不能判定整体状态。",
            "心理过程包括认知过程、情绪情感过程和意志过程（注意不是独立心理过程）；兴趣、需要、动机、价值观属于心理倾向。",
            "心理咨询遵循自愿、保密（含自伤/伤人风险、致命传染病及法定披露等例外）、感情限定与价值中立原则，面向全体学生。",
            "本校心理服务平台口径：心理咨询室在综合大楼 12 楼，预约热线 28081525，服务不含精神疾病药物治疗。",
        ],
    },
    {
        "id": "ch2",
        "chapter": "第2章",
        "name": "第2章 自我意识",
        "shortName": "自我意识",
        "keyPoints": [
            "结构三分：自我认知（基础，“我是谁”）、自我体验（情绪成分）、自我调控（最高阶段，“如何实现理想”）。",
            "存在形式三分：现实自我、理想自我、投射自我；按内容三分：生理自我→社会自我→心理自我。",
            "发展三阶段：自我中心→客观化→主观化；认识自我的方法按平台第 5 题口径选“自省法”，自我意识走向成熟标志按第 24 题口径选“自我意识分化”。",
            "不合理认知三特点：要求绝对化、过分概括化、糟糕至极化（按第 97 题平台口径选 ABD，不含“强制命令化”）。",
            "自我意识矛盾按第 70 题平台口径选主观我与客观我、理想我与现实我（AB）；弗洛伊德本我/自我/超我、詹姆斯物质/社会/精神自我与主我—客我。",
        ],
    },
    {
        "id": "ch3",
        "chapter": "第3章",
        "name": "第3章 培养积极情绪",
        "shortName": "积极情绪",
        "keyPoints": [
            "情绪三要素：主观体验、生理唤醒、外部表现；生理基础主要涉及神经系统（边缘系统、杏仁核与自主神经）。",
            "刺激杏仁核首端引发逃避和恐惧反应（以平台答案为准）；神经递质如多巴胺、去甲肾上腺素共同影响警觉与愉悦。",
            "艾利斯 ABC 情绪理论强调非理性信念导致情绪困扰，儿童时期学习经验会塑造非理性思维；华生主张环境决定论。",
            "情绪调节方法包括认知再评估、肯定式自我暗示、渐进肌肉放松法（紧张与放松交替训练）与左右鼻孔交替呼吸法。",
            "情绪管理基本步骤：及时觉察当下情绪→觉知并适当表达→有效调节（切忌任意发泄）。",
        ],
    },
    {
        "id": "ch4",
        "chapter": "第4章",
        "name": "第4章 塑造健康人格",
        "shortName": "健康人格",
        "keyPoints": [
            "人格的核心是性格；气质是与生俱来的动力特征，无好坏之分；人格具有稳定性、独特性、整体性与动态性。",
            "人本主义学派强调自我实现与充分发挥机能（成为自己的主人、不依赖外在价值条件生活）。",
            "健康人格体现在需要得到满足、内在感到协调、社会适应良好以及意识能力情感较好发展。",
            "常见人格偏差与障碍表现需与正常性格差异区分；人格由遗传与环境共同作用并可后天塑造完善。",
            "积极人格培养途径包括自我反思、积极暗示、情绪管理、磨炼意志与适度原则。",
        ],
    },
    {
        "id": "ch5",
        "chapter": "第5章",
        "name": "第5章 优化学习心理",
        "shortName": "学习心理",
        "keyPoints": [
            "学习是由经验引发的相对持久的行为或潜能变化（先天无条件反射如膝跳反射不属于学习）。",
            "记忆按内容分陈述性记忆与程序性记忆；认知过程核心包括感知、记忆、思维（不含情绪与动机）。",
            "学习迁移指已有知识经验对新学习的影响；元认知策略包括计划策略、监控策略和调节策略。",
            "合理动机强度遵循耶克斯—多德森定律，动机过强或过弱都会影响学习效率；运动是调节考试焦虑的有效行为策略。",
            "提升记忆与学习效果应明确目标、理解记忆、科学安排复习，并结合积极的时间管理。",
        ],
    },
    {
        "id": "ch6",
        "chapter": "第6章",
        "name": "第6章 营造和谐关系",
        "shortName": "和谐关系",
        "keyPoints": [
            "大学生人际交往特点：渴望与困扰交织、求同与求异兼有、现实与虚拟结合、情感与功利并存。",
            "伯恩沟通分析（TA）三种自我状态：父母自我（权威命令）、成人自我（理性客观）、儿童自我（幼稚冲动/依赖）。",
            "有效表达的核心原则是清晰、真实且尊重他人；人际沟通包括积极倾听、复述确认与非暴力沟通（观察、感受、需要、请求）。",
            "常见人际心理效应：首因效应、近因效应、光环效应、投射效应、刻板印象等。",
            "注：第六章第 24 题平台仅提供 A/B 两个选项且答案记为“场景（B）”，已如实收录并在解析注明。",
        ],
    },
    {
        "id": "ch7",
        "chapter": "第7章",
        "name": "第7章 收获美好爱情",
        "shortName": "美好爱情",
        "keyPoints": [
            "斯滕伯格爱情三元论：亲密、激情、承诺（激情“热烈”，承诺“冷静”，不同组合构成不同爱情类型）。",
            "依恋风格（安全型、回避型、矛盾型）受早年经验影响，安全型更易拥有满意亲密的关系。",
            "爱情具有社会性、历史性与时代性，受道德观、价值观和经济社会发展状况制约；平等性指人格、权利与义务对等。",
            "不同恋爱动机塑造不同的爱情模样；功利/交易型动机往往计较成本收益而理性高于情感。",
            "表达爱意需把握时机并积极面对结果；恋爱冲突宜用“我信息”平等沟通，失恋后应允许悲伤并寻求健康支持。",
        ],
    },
    {
        "id": "ch8",
        "chapter": "第8章",
        "name": "第8章 应对心理危机",
        "shortName": "心理危机",
        "keyPoints": [
            "心理危机按诱因分为发展性危机、境遇性危机与病理性危机；不可控事件更易诱发焦虑与压力。",
            "消极回避危机表现为不积极应对变化、能躲则躲、不主动求助甚至逃离；主动求助是成熟负责的表现。",
            "面对挫折应接受现实、调整预期并重建目标；挫折耐受力与心理复原力可以通过经验与训练提升。",
            "危机辨识与陪伴四要素：及时发现危机信号、觉察异常反应、理解心理痛苦、给予温暖支持与陪伴。",
            "自我期望、抱负水平、需要迫切度与归因方式共同影响个体的挫折反应强度。",
        ],
    },
    {
        "id": "ch9",
        "chapter": "第9章",
        "name": "第9章 防治精神障碍",
        "shortName": "精神障碍",
        "keyPoints": [
            "抑郁障碍核心表现为情绪低落、兴趣减退与精力不足，部分患者存在自伤、自杀风险；是最常见的大学生精神障碍之一。",
            "双相情感障碍既有躁狂/轻躁狂发作（情感高涨、言语增多、精力充沛），也有抑郁发作。",
            "强迫障碍以反复持久的强迫观念或强迫行为为特征，患者常有强烈摆脱欲望，实施强迫行为多为缓解焦虑。",
            "妄想内容与事实不符且本人坚信不疑，涉及自身利害并具个体独特性；精神障碍治疗含药物治疗、心理治疗与物理治疗。",
            "药物治疗需足疗程并在医生指导下逐步减停，严禁自行突然停药；防治实行三级预防体系。",
        ],
    },
    {
        "id": "ch10",
        "chapter": "第10章",
        "name": "第10章 实现生命成长",
        "shortName": "生命成长",
        "keyPoints": [
            "生命内涵兼顾生理存在与精神完整性（自我实现、内在成长），价值感源于个人发展与社会贡献的统一。",
            "探索生命意义可通过阅读思考、设定目标、志愿服务与投入热爱的生活实践来实现。",
            "乐观坚韧的生命态度表现为面对压力积极调整计划、面对迷茫仍坚持探索与行动。",
            "笃定浓厚的生命意识体现为认真对待选择、珍惜日常点滴，并重视体检与锻炼等身心健康维护。",
            "保护生命应兼顾身心安全，践行合理风险管理而非消极回避一切挑战。",
        ],
    },
]


def smart_join(lines):
    """智能拼接 PDF 自动折行文本：英文/数字词间补空格，中文之间直接拼接"""
    out = ""
    for ln in lines:
        s = ln.strip()
        if not s:
            continue
        if not out:
            out = s
        elif re.search(r"[A-Za-z0-9]$", out) and re.match(r"^[A-Za-z0-9]", s):
            # 防止两个英文单词或数字在换行处直接粘连
            out += " " + s
        else:
            out += s
    return out


def strip_page_footer(raw_text):
    """移除每页底部的 4 行固定页脚（课程名 / 章节名 / 平台名 / 第 X 页 / 共 Y 页）"""
    lines = [line.rstrip() for line in raw_text.splitlines()]
    # 先剔除页面末尾的空白行
    while lines and not lines[-1].strip():
        lines.pop()
    # 校验最后一行是否为标准页码格式，命中则裁掉末尾 4 行页脚
    if len(lines) >= 4 and re.match(r"^第 \d+ 页 / 共 \d+ 页$", lines[-1].strip()):
        lines = lines[:-4]
    return lines


def parse_chapter_pdf(pdf_bytes, ch_num):
    """解析单章 PDF，返回该章全部题目字典列表并执行逐题严格校验"""
    doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    try:
        # 定位首次出现“一、单选题（”的页面作为题目正文起始页，跳过封面与目录页
        start_page = None
        for p_idx in range(len(doc)):
            if "一、单选题（" in doc[p_idx].get_text("text"):
                start_page = p_idx
                break
        if start_page is None:
            raise ValueError(f"第 {ch_num} 章 PDF 未找到题目正文起始标记 '一、单选题（'")

        # 合并正文所有页面并剥离页脚，解决跨页题块断行问题
        all_lines = []
        for p_idx in range(start_page, len(doc)):
            all_lines.extend(strip_page_footer(doc[p_idx].get_text("text")))
    finally:
        # 及时释放 PyMuPDF 文档句柄
        doc.close()

    # 过滤题型大标题行及其紧随其后的“题号 …”副标题行
    cleaned = []
    i = 0
    while i < len(all_lines):
        s = all_lines[i].strip()
        if re.match(r"^[一二三]、(单选题|多选题|判断题)（共 \d+ 题）$", s):
            i += 1
            if i < len(all_lines) and all_lines[i].strip().startswith("题号 "):
                i += 1
            continue
        cleaned.append(s)
        i += 1

    # 查找每道题起点：纯数字题号行紧跟“单选题/多选题/判断题”标签行
    q_starts = []
    for idx, line in enumerate(cleaned):
        if re.match(r"^\d+$", line) and idx + 1 < len(cleaned) and cleaned[idx + 1] in ("单选题", "多选题", "判断题"):
            q_starts.append((idx, int(line), cleaned[idx + 1]))

    exp_tot, exp_s, exp_m, exp_j = EXPECTED_COUNTS[ch_num]
    nums = [item[1] for item in q_starts]
    if nums != list(range(1, exp_tot + 1)):
        raise AssertionError(f"第 {ch_num} 章题号序列异常：找到 {len(nums)} 题，期望 1..{exp_tot}")

    type_counter = Counter(item[2] for item in q_starts)
    assert type_counter["单选题"] == exp_s, f"第 {ch_num} 章单选题数不符: {type_counter['单选题']} != {exp_s}"
    assert type_counter["多选题"] == exp_m, f"第 {ch_num} 章多选题数不符: {type_counter['多选题']} != {exp_m}"
    assert type_counter["判断题"] == exp_j, f"第 {ch_num} 章判断题数不符: {type_counter['判断题']} != {exp_j}"

    mod_id = f"ch{ch_num}"
    questions = []

    for k, (st_idx, qno, qtype_zh) in enumerate(q_starts):
        end_idx = q_starts[k + 1][0] if k + 1 < len(q_starts) else len(cleaned)
        block = cleaned[st_idx + 2:end_idx]

        # 跳过 01/02 册中紧跟题型行的个人“错题”标记行
        pos = 0
        if pos < len(block) and block[pos] == "错题":
            pos += 1

        # 定位“正确答案”行与“解析”行边界
        ans_idx = next((idx for idx in range(pos, len(block)) if block[idx].startswith("正确答案")), None)
        if ans_idx is None:
            raise AssertionError(f"第 {ch_num} 章第 {qno} 题缺失 '正确答案' 行")
        exp_idx = next((idx for idx in range(ans_idx + 1, len(block)) if block[idx].startswith("解析")), None)
        if exp_idx is None:
            raise AssertionError(f"第 {ch_num} 章第 {qno} 题缺失 '解析' 行")

        # 以首个 A 选项行切分题干与选项列表
        pre = block[pos:ans_idx]
        first_opt = next(
            (idx for idx, ln in enumerate(pre) if re.match(r"^A\s+", ln) or ln == "A"),
            None,
        )
        if first_opt is None:
            raise AssertionError(f"第 {ch_num} 章第 {qno} 题未找到选项 A")

        stem = smart_join(pre[:first_opt])
        opt_lines = pre[first_opt:]

        # 按 A、B、C... 连续字母顺序解析选项，续行归入上一选项
        raw_opts = []
        next_ord = ord("A")
        for ln in opt_lines:
            m = re.match(r"^([A-H])(?:\s+(.*))?$", ln)
            if m and ord(m.group(1)) == next_ord:
                raw_opts.append([m.group(1), [(m.group(2) or "").strip()]])
                next_ord += 1
            elif raw_opts:
                raw_opts[-1][1].append(ln)
            else:
                raise AssertionError(f"第 {ch_num} 章第 {qno} 题出现孤立选项行: {ln!r}")
        opts = [(key, smart_join(parts)) for key, parts in raw_opts]

        # 收集答案区块，遇到 01/02 册中的“本次作答：”个人记录即截断丢弃
        ans_lines = []
        for idx in range(ans_idx, exp_idx):
            if block[idx].startswith("本次作答："):
                break
            ans_lines.append(block[idx])
        first_ans = ans_lines[0][len("正确答案"):].strip()
        rest_ans = smart_join(ans_lines[1:])
        # 保留首行答案与后续折行文本之间的空格
        ans_body = (first_ans + (" " + rest_ans if rest_ans else "")).strip()

        # 拼接解析正文
        exp_lines = list(block[exp_idx:])
        exp_lines[0] = exp_lines[0][len("解析"):].strip()
        explanation = smart_join(exp_lines)

        # 按题型执行严格字段解析与文本交叉核验
        qid = f"CB{ch_num:02d}_{qno:03d}"
        if not stem or not explanation or any(not txt for _, txt in opts):
            raise AssertionError(f"{qid} 存在空题干、空解析或空选项")

        if qtype_zh == "判断题":
            m = re.match(r"^(对|错)（([AB])）$", ans_body)
            if not m:
                raise AssertionError(f"{qid} 判断题答案格式异常: {ans_body!r}")
            if [k_ for k_, _ in opts] != ["A", "B"] or [t for _, t in opts] != ["对", "错"]:
                raise AssertionError(f"{qid} 判断题选项异常: {opts!r}")
            # 确认汉字“对/错”与括号字母“A/B”完全一致
            expected_ab = "A" if m.group(1) == "对" else "B"
            assert m.group(2) == expected_ab, f"{qid} 判断题文字与字母矛盾: {ans_body!r}"
            questions.append({
                "id": qid,
                "type": "judge",
                "moduleId": mod_id,
                "stem": stem,
                "options": [
                    {"key": "T", "text": "正确"},
                    {"key": "F", "text": "错误"},
                ],
                "answer": "T" if m.group(1) == "对" else "F",
                "kp": "",
                "explanation": explanation,
            })

        elif qtype_zh == "单选题":
            assert 2 <= len(opts) <= 6, f"{qid} 单选选项数量异常: {len(opts)}"
            m = re.match(r"^([A-H])(?:\s+(.*))?$", ans_body)
            if not m:
                raise AssertionError(f"{qid} 单选题答案格式异常: {ans_body!r}")
            ans_key = m.group(1)
            ans_text = (m.group(2) or "").strip()
            opt_map = dict(opts)
            assert ans_key in opt_map, f"{qid} 单选答案 {ans_key} 不在选项 {list(opt_map)} 中"
            # 交叉验证答案文字与对应选项文字完全一致（忽略空格差异）
            assert ans_text.replace(" ", "") == opt_map[ans_key].replace(" ", ""), (
                f"{qid} 单选答案文字不匹配: {ans_text!r} vs {opt_map[ans_key]!r}"
            )
            questions.append({
                "id": qid,
                "type": "single",
                "moduleId": mod_id,
                "stem": stem,
                "options": [{"key": k_, "text": t} for k_, t in opts],
                "answer": ans_key,
                "kp": "",
                "explanation": explanation,
            })

        elif qtype_zh == "多选题":
            assert 2 <= len(opts) <= 6, f"{qid} 多选选项数量异常: {len(opts)}"
            # 注意：部分长多选题 PDF 中字母后直接换行无空格，因此必须使用 \s*
            m = re.match(r"^([A-H](?:、[A-H])*)(?:\s*(.*))?$", ans_body)
            if not m:
                raise AssertionError(f"{qid} 多选题答案格式异常: {ans_body!r}")
            ans_keys = sorted(set(m.group(1).split("、")))
            ans_text = (m.group(2) or "").strip()
            opt_map = dict(opts)
            assert len(ans_keys) >= 2 and all(k_ in opt_map for k_ in ans_keys), (
                f"{qid} 多选答案非法: {ans_keys} vs {list(opt_map)}"
            )
            # 交叉验证拼接后的答案文字与所选选项完全一致（忽略空格差异）
            raw_order_keys = m.group(1).split("、")
            expected_join = " · ".join(opt_map[k_] for k_ in raw_order_keys)
            assert ans_text.replace(" ", "") == expected_join.replace(" ", ""), (
                f"{qid} 多选答案文字不匹配: {ans_text!r} vs {expected_join!r}"
            )
            questions.append({
                "id": qid,
                "type": "multi",
                "moduleId": mod_id,
                "stem": stem,
                "options": [{"key": k_, "text": t} for k_, t in opts],
                "answer": ans_keys,
                "kp": "",
                "explanation": explanation,
            })

    return questions


def build_papers(questions, modules):
    """构造两套互不重叠的 70 题综合模拟卷（卷 A / 卷 B，各 100 分）及 10 套分章索引"""
    by_mod = {m["id"]: {"single": [], "multi": [], "judge": []} for m in modules}
    chapter_papers = {m["id"]: [] for m in modules}

    for q in questions:
        chapter_papers[q["moduleId"]].append(q["id"])
        by_mod[q["moduleId"]][q["type"]].append(q["id"])

    # 每章固定取 4 单 + 1 多 + 2 判组成卷 A，再取不重叠的 4 单 + 1 多 + 2 判组成卷 B
    a_single, b_single = [], []
    a_multi, b_multi = [], []
    a_judge, b_judge = [], []
    for m in modules:
        mid = m["id"]
        a_single.extend(by_mod[mid]["single"][0:4])
        b_single.extend(by_mod[mid]["single"][4:8])
        a_multi.append(by_mod[mid]["multi"][0])
        b_multi.append(by_mod[mid]["multi"][1])
        a_judge.extend(by_mod[mid]["judge"][0:2])
        b_judge.extend(by_mod[mid]["judge"][2:4])

    fixed_papers = {
        "paperA": a_single + a_multi + a_judge,
        "paperB": b_single + b_multi + b_judge,
    }
    return fixed_papers, chapter_papers


def validate_all(modules, questions, fixed_papers, chapter_papers):
    """全量断言校验：题数、分布、ID 唯一性、分值完整性及固定卷零重叠"""
    assert len(modules) == 10, f"章节数应为 10，实际 {len(modules)}"
    assert len(questions) == 1601, f"总题量应为 1601，实际 {len(questions)}"

    q_map = {}
    type_counts = Counter()
    mod_counts = Counter()
    for q in questions:
        assert q["id"] not in q_map, f"存在重复题目 ID: {q['id']}"
        q_map[q["id"]] = q
        type_counts[q["type"]] += 1
        mod_counts[q["moduleId"]] += 1

    assert dict(type_counts) == {"single": 697, "multi": 333, "judge": 571}, f"总题型分布异常: {dict(type_counts)}"
    for ch_num, (exp_tot, _, _, _) in EXPECTED_COUNTS.items():
        mid = f"ch{ch_num}"
        assert mod_counts[mid] == exp_tot, f"{mid} 题量不符: {mod_counts[mid]} != {exp_tot}"
        assert len(chapter_papers[mid]) == exp_tot and len(set(chapter_papers[mid])) == exp_tot

    score_map = {"single": 1.5, "multi": 2.0, "judge": 1.0}
    for pname in ("paperA", "paperB"):
        ids = fixed_papers[pname]
        assert len(ids) == 70 and len(set(ids)) == 70, f"{pname} 题量异常或含重题"
        tc = Counter(q_map[qid]["type"] for qid in ids)
        assert dict(tc) == {"single": 40, "multi": 10, "judge": 20}, f"{pname} 题型分布异常: {dict(tc)}"
        pts = sum(score_map[q_map[qid]["type"]] for qid in ids)
        assert abs(pts - 100.0) < 1e-9, f"{pname} 满分不为 100: {pts}"

    overlap = set(fixed_papers["paperA"]) & set(fixed_papers["paperB"])
    assert not overlap, f"卷 A 与卷 B 存在重复题: {overlap}"

    print("[OK] 全量断言通过：10 章共 1601 题（697 单 + 333 多 + 571 判），答案交叉校验 100% 匹配")
    print("[OK] 综合模拟卷 A / B 各 70 题（40 单 + 10 多 + 20 判），满分均等于 100.0 分且零重叠")


def main():
    assert ZIP_PATH.exists(), f"未找到归档压缩包: {ZIP_PATH}"

    all_questions = []
    # 从归档压缩包中按章节号顺序读取 01_–10_ 共 10 册 PDF
    with zipfile.ZipFile(ZIP_PATH, "r") as zf:
        pdf_names = sorted(
            name for name in zf.namelist()
            if re.search(r"/(0[1-9]|10)_.*\.pdf$", name)
        )
        assert len(pdf_names) == 10, f"应找到 10 册章节 PDF，实际找到 {len(pdf_names)} 册"

        for ch_num, name in enumerate(pdf_names, start=1):
            pdf_bytes = zf.read(name)
            ch_qs = parse_chapter_pdf(pdf_bytes, ch_num)
            all_questions.extend(ch_qs)
            print(f"  已解析第 {ch_num:02d} 章 ({len(ch_qs)} 题): {Path(name).name}")

    fixed_papers, chapter_papers = build_papers(all_questions, MODULES)
    validate_all(MODULES, all_questions, fixed_papers, chapter_papers)

    payload = {
        "meta": {
            "title": "大学生心理健康 · 超星课程全题库",
            "subtitle": "收录第 1–10 章完整课程题库（1601 题）· 与 200 题章节测验库独立分开",
            "version": "1.0",
            "totalQuestions": len(all_questions),
        },
        "modules": MODULES,
        "questions": all_questions,
        "fixedPapers": fixed_papers,
        "chapterPapers": chapter_papers,
    }

    OUT_JS.parent.mkdir(parents=True, exist_ok=True)
    header = (
        "/* 自动生成文件：由 build_course_bank.py 解析超星学习通《大学生心理健康》1601 题全集生成 */\n"
        "window.PSYCHOLOGY_COURSE_BANK_DATA = "
    )
    # 使用紧凑 JSON 格式（无多余缩进）以降低网页静态资源体积与首屏解析耗时
    body = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    OUT_JS.write_text(header + body + ";\n", encoding="utf-8")
    print(f"[DONE] 已生成 {OUT_JS} ({OUT_JS.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
