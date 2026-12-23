# -*- coding: utf-8 -*-
r"""
英语笔试模块化母题池构建脚本（v2.0 动态组卷与动态重挖空版）
数据源：
  - D:\期末复习\.study_hub\data\english_oral.json（提取真实 Book 2 U1–U5 Reading 1 原文）
  - english-written/base_pool.json（基础听力/阅读/匹配/作文/基础选词候选）
  - english-written/extra_bank.py（扩充听力/额外选词候选与干扰词/阅读/匹配/作文）
输出：
  - english-written/data.js（window.ENGLISH_WRITTEN_DATA = { version, generatedAt, bank };）
核心校验：
  - 为每篇 U1–U5 原文的全部 13 个候选词精确计算非重叠 [start, end) 字符区间，
    并执行随机 10 空逆向回填断言，确保前端实时“换一组挖空” 100% 还原教材原文！
"""

import json
import random
import re
import shutil
import sys
from pathlib import Path

CUR_DIR = Path(__file__).resolve().parent
if str(CUR_DIR) not in sys.path:
    sys.path.insert(0, str(CUR_DIR))

from extra_bank import (  # noqa: E402
    EXTRA_LISTENING,
    EXTRA_CLOZE_CANDIDATES,
    EXTRA_READING,
    EXTRA_MATCHING,
    EXTRA_WRITING,
)

ROOT_DIR = Path(r"D:\期末复习")
SITE_DIR = ROOT_DIR / "英语口语冲刺网页"
ORAL_JSON = ROOT_DIR / ".study_hub" / "data" / "english_oral.json"
BASE_JSON = CUR_DIR / "base_pool.json"
OUT_JS = CUR_DIR / "data.js"


def load_oral_passages() -> dict[int, str]:
    """读取并清洗 english_oral.json 中的 50 篇真实教材语篇。"""
    data = json.loads(ORAL_JSON.read_text(encoding="utf-8"))
    return {
        int(p["id"]): re.sub(r"[ \t\xa0]+", " ", p["text"]).strip()
        for p in data["passages"]
    }


def locate_non_overlapping_candidates(unit_id: str, text: str, raw_candidates: list[dict]) -> list[dict]:
    """
    在教材原文中为每个候选考点词定位唯一、互不重叠的 [start, end) 词边界区间。
    返回按原文出现顺序排序后的候选词列表。
    """
    occupied: list[tuple[int, int]] = []
    located: list[dict] = []

    for c in raw_candidates:
        word = c["word"]
        pat = re.compile(rf"(?<![A-Za-z-]){re.escape(word)}(?![A-Za-z-])")
        picked_span = None
        for m in pat.finditer(text):
            s, e = m.start(), m.end()
            # 确认不与任何已占用的候选词区间重叠
            if all(e <= os or s >= oe for os, oe in occupied):
                picked_span = (s, e)
                break
        if picked_span is None:
            raise AssertionError(f"[{unit_id}] 候选词 '{word}' 无法找到不重叠的词边界位置！")
        occupied.append(picked_span)
        located.append({
            "word": word,
            "pos": c["pos"],
            "zh": c["zh"],
            "explanation": c["explanation"],
            "start": picked_span[0],
            "end": picked_span[1],
        })

    # 按原文字符位置升序排列
    located.sort(key=lambda x: x["start"])
    for idx in range(len(located) - 1):
        assert located[idx]["end"] <= located[idx + 1]["start"], f"[{unit_id}] 区间发生重叠！"
    return located


def verify_round_trip(unit_id: str, text: str, candidates: list[dict], seed: int) -> None:
    """随机抽取 10 个候选词模拟前端挖空并逆向回填，断言 100% 还原教材原文。"""
    rng = random.Random(seed)
    chosen = sorted(rng.sample(candidates, 10), key=lambda x: x["start"])
    # 从后往前替换以免偏移失效
    tpl = text
    for idx in range(len(chosen) - 1, -1, -1):
        c = chosen[idx]
        tpl = tpl[: c["start"]] + f"[[BLANK_{idx + 1}]]" + tpl[c["end"] :]
    restored = tpl
    for idx, c in enumerate(chosen, start=1):
        restored = restored.replace(f"[[BLANK_{idx}]]", c["word"], 1)
    assert restored == text, f"[{unit_id}] 随机 10 空逆向回填与教材原文不一致！"


def main() -> int:
    """合并模块化母题池 -> 校验 U1–U5 动态候选词区间 -> 输出 english-written/data.js。"""
    passages = load_oral_passages()
    base = json.loads(BASE_JSON.read_text(encoding="utf-8"))

    # 1) Part I 听力池（目标：3 conv2 + 3 conv3 + 3 pass2 + 3 pass3 = 12 段 30 题）
    listening = base["listening"] + EXTRA_LISTENING
    kind_counts = {}
    for b in listening:
        kind_counts[b["kind"]] = kind_counts.get(b["kind"], 0) + 1
    assert kind_counts == {"conv2": 3, "conv3": 3, "pass2": 3, "pass3": 3}, f"听力池配比异常: {kind_counts}"

    # 2) Part II 选词填空池（Book 2 U1–U5 真实原文 + 13 个候选词 + 8 个干扰词）
    cloze_units: list[dict] = []
    for idx, (cid, spec) in enumerate(base["clozeSpecs"].items(), start=1):
        original_text = "\n\n".join(passages[pid] for pid in spec["passageIds"])
        extra = EXTRA_CLOZE_CANDIDATES[cid]
        all_cands_raw = list(spec["candidates"])
        seen_words = {x["word"].lower() for x in all_cands_raw}
        for w, pos, zh, exp in extra["candidates"]:
            if w.lower() not in seen_words:
                all_cands_raw.append({"word": w, "pos": pos, "zh": zh, "explanation": exp})
                seen_words.add(w.lower())

        all_dist = list(spec["distractors"])
        for w, pos, zh in extra["distractors"]:
            if w.lower() not in seen_words and w.lower() not in {x["word"].lower() for x in all_dist}:
                all_dist.append({"word": w, "pos": pos, "zh": zh})

        located_cands = locate_non_overlapping_candidates(cid, original_text, all_cands_raw)
        assert len(located_cands) >= 12, f"[{cid}] 候选词不足 12 个: {len(located_cands)}"
        assert len(all_dist) >= 5, f"[{cid}] 干扰词不足 5 个: {len(all_dist)}"
        # 连续 5 次不同种子验证随机抽 10 空都能 100% 还原原文
        for s in range(5):
            verify_round_trip(cid, original_text, located_cands, seed=idx * 100 + s)

        cloze_units.append({
            "id": cid,
            "unit": spec["unit"],
            "title": spec["title"],
            "sourceNote": spec["sourceNote"],
            "passageIds": spec["passageIds"],
            "originalText": original_text,
            "candidates": located_cands,
            "distractors": all_dist,
        })

    # 3) Part III 仔细阅读池（9 篇 × 5 题 = 45 题）
    reading = base["reading"] + EXTRA_READING
    assert len(reading) == 9 and all(len(r["questions"]) == 5 for r in reading)

    # 4) Part IV 信息匹配池（4 篇 × 10 段 10 题 = 40 题）
    matching = base["matching"] + EXTRA_MATCHING
    assert len(matching) == 4 and all(len(m["paragraphs"]) == 10 and len(m["items"]) == 10 for m in matching)

    # 5) Part V 作文池（5 题，精准覆盖 Unit 1–Unit 5）
    writing = base["writing"] + EXTRA_WRITING
    assert len(writing) == 5

    # 唯一 ID 及子题必填 id 字段检查（防止匹配/阅读/听力子题误写为 key 等字段导致无法作答）
    all_ids = (
        [x["id"] for x in listening]
        + [x["id"] for x in cloze_units]
        + [x["id"] for x in reading]
        + [x["id"] for x in matching]
        + [x["id"] for x in writing]
    )
    assert len(all_ids) == len(set(all_ids)), "存在重复模块 ID！"
    sub_ids: list[str] = []
    for blk in listening:
        for q in blk["questions"]:
            assert q.get("id"), f"听力子题缺少 id: {blk['id']}"
            sub_ids.append(q["id"])
    for r in reading:
        for q in r["questions"]:
            assert q.get("id"), f"阅读子题缺少 id: {r['id']}"
            sub_ids.append(q["id"])
    for m in matching:
        for it in m["items"]:
            assert it.get("id") and "key" not in it, f"匹配子题缺少 id 或误用 key: {m['id']} -> {it}"
            sub_ids.append(it["id"])
    assert len(sub_ids) == len(set(sub_ids)), "存在重复子题 ID！"

    payload = {
        "version": "2.0.0",
        "generatedAt": "2026-12-23",
        "bank": {
            "listening": listening,
            "clozeUnits": cloze_units,
            "reading": reading,
            "matching": matching,
            "writing": writing,
        },
    }
    js_content = (
        "// 自动生成：英语笔试模块化母题池 v2.0（含 U1–U5 真实原文非重叠候选词区间，支持实时动态重挖空）\n"
        "window.ENGLISH_WRITTEN_DATA = "
        + json.dumps(payload, ensure_ascii=False, indent=2)
        + ";\n"
    )
    OUT_JS.write_text(js_content, encoding="utf-8")

    fav_src = SITE_DIR / "favicon.ico"
    if fav_src.exists():
        shutil.copy2(fav_src, CUR_DIR / "favicon.ico")

    print(
        f"ENGLISH_BANK_V2_OK: listening={len(listening)} clozeUnits={len(cloze_units)} "
        f"(cands={[len(u['candidates']) for u in cloze_units]}) "
        f"reading={len(reading)} matching={len(matching)} writing={len(writing)} "
        f"size={OUT_JS.stat().st_size} bytes"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
