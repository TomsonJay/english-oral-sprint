# -*- coding: utf-8 -*-
r"""
英语口语期末冲刺网页 —— 数据构建与自检脚本
功能：
1. 读取 D:\期末复习\.study_hub\data\english_oral.json 中的 50 篇朗读 + 60 句翻译原文；
2. 做安全文本清洗（去 \xa0、抽离 #24 考纲提示、生成 #20/#38 TTS 朗读文本）；
3. 合并每篇朗读的意群断句（chunks）与难词音标（hardWords），以及每句翻译的触发词（triggers）与一句话点拨（tip）；
4. 执行严格断言，确保零改词、零漏词、零缺失辅助信息；
5. 输出 data.js（window.ORAL_EXAM_DATA = {...};），兼容双击 file:// 与 GitHub Pages https://。
"""

import json
import re
import sys
from pathlib import Path

# 权威题库源路径（禁止修改原文件）
SRC_JSON = Path(r"D:\期末复习\.study_hub\data\english_oral.json")
# 构建产物路径：与 index.html 同目录
OUT_JS = Path(r"D:\期末复习\英语口语冲刺网页\data.js")

# 朗读 #24 末尾的中文考纲提示（需要抽离到 examNote，避免 TTS 朗读中文）
P24_NOTE_RAW = "（考试时，按照这个段落内容朗读，不读课文原文。）"

# 朗读篇目的补充说明（不改动英文正文，仅在页面顶部醒目提示）
PASSAGE_EXAM_NOTES = {
    24: "考纲特别提醒：考试时必须按照本段落内容朗读，不要读课文原文！",
    44: "考纲原稿印作 “upload / not”，实际语义对应 uphold / nor，朗读时保持流畅重音即可。",
}

# 翻译题的 TTS 清洗映射（保留 en 原稿不变，仅优化朗读发音文本 ttsEn）
TRANS_TTS_REPLACE = {
    20: [("Sinoforeign", "Sino-foreign")],
    38: [("15minute", "15-minute")],
}

# ==============================================================================
# 50 篇朗读学习辅助数据
# anchors：按原文顺序给出的意群结尾锚点，脚本会在每个锚点后插入 " / "
#          （使用锚点插入可 100% 保证不误改任何标点、弯引号或破折号）
# hardWords：每篇 3–6 个最易嘴瓢/高难词或专有名词，含词形、国际音标 IPA 和简明释义
# ==============================================================================
PASSAGE_EXTRAS = {
    1: {
        "anchors": [
            "Increasingly,",
            "world’s attention",
            "aspect of China,",
            "innovation-driven China",
            "global technology,",
            "strength in fields",
            "to drones.",
            "international community",
        ],
        "hardWords": [
            {"word": "innovation-driven", "ipa": "/ˌɪnəˈveɪʃn ˈdrɪvn/", "meaning": "创新驱动的"},
            {"word": "poised", "ipa": "/pɔɪzd/", "meaning": "蓄势待发的"},
            {"word": "reshape", "ipa": "/ˌriːˈʃeɪp/", "meaning": "重塑"},
            {"word": "artificial intelligence", "ipa": "/ˌɑːtɪˈfɪʃl ɪnˈtelɪdʒəns/", "meaning": "人工智能"},
            {"word": "drones", "ipa": "/droʊnz/", "meaning": "无人机"},
            {"word": "miracles", "ipa": "/ˈmɪrəklz/", "meaning": "奇迹"},
        ],
    },
    2: {
        "anchors": [
            "However,",
            "remarkable feat",
            "transforming itself",
            "manufacturing economy",
            "innovation-led one,",
            "few decades.",
            "Index 2021",
            "Property Organization,",
            "ranks 12th,",
            "14th in 2020,",
            "maintaining momentum",
        ],
        "hardWords": [
            {"word": "accomplished", "ipa": "/əˈkɑːmplɪʃt/", "meaning": "完成，达成"},
            {"word": "remarkable", "ipa": "/rɪˈmɑːrkəbl/", "meaning": "非凡的，卓越的"},
            {"word": "feat", "ipa": "/fiːt/", "meaning": "壮举"},
            {"word": "Intellectual Property", "ipa": "/ˌɪntəˈlektʃuəl ˈprɑːpərti/", "meaning": "知识产权"},
            {"word": "momentum", "ipa": "/moʊˈmentəm/", "meaning": "势头，动力"},
            {"word": "consecutive", "ipa": "/kənˈsekjətɪv/", "meaning": "连续的"},
        ],
    },
    3: {
        "anchors": [
            "hard work,",
            "leading the world",
            "aerospace technology,",
            "high-speed railways,",
            "5G-enabled technologies,",
            "artificial intelligence,",
            "deep-sea exploration.",
            "long term,",
            "these innovations",
            "profound effects",
            "economy and industry,",
            "electricity and computers",
        ],
        "hardWords": [
            {"word": "aerospace", "ipa": "/ˈeroʊspeɪs/", "meaning": "航空航天"},
            {"word": "exploration", "ipa": "/ˌekspləˈreɪʃn/", "meaning": "探索"},
            {"word": "profound", "ipa": "/prəˈfaʊnd/", "meaning": "深远的"},
            {"word": "economy", "ipa": "/ɪˈkɑːnəmi/", "meaning": "经济"},
            {"word": "industry", "ipa": "/ˈɪndəstri/", "meaning": "工业，产业"},
            {"word": "electricity", "ipa": "/ɪˌlekˈtrɪsəti/", "meaning": "电力"},
        ],
    },
    4: {
        "anchors": [
            "is impressive,",
            "potential in China,”",
            "one executive.",
            "Silicon Valley",
            "center of innovation,",
            "Chinese executives,",
            "technology sector,",
            "increasingly convinced",
            "compete head-to-head,",
            "engineer by engineer,",
            "best in Silicon Valley",
        ],
        "hardWords": [
            {"word": "Silicon Valley", "ipa": "/ˈsɪlɪkən ˈvæli/", "meaning": "硅谷"},
            {"word": "executive", "ipa": "/ɪɡˈzekjətɪv/", "meaning": "高管"},
            {"word": "potential", "ipa": "/pəˈtenʃl/", "meaning": "潜力"},
            {"word": "particularly", "ipa": "/pərˈtɪkjələrli/", "meaning": "尤其"},
            {"word": "convinced", "ipa": "/kənˈvɪnst/", "meaning": "确信的"},
            {"word": "head-to-head", "ipa": "/ˌhed tə ˈhed/", "meaning": "正面对决地"},
        ],
    },
    5: {
        "anchors": [
            "first generation",
            "experience the benefits",
            "opening-up,",
            "began in 1978.",
            "their parents,",
            "hardship and poverty,",
            "economic downturn.",
            "In fact,",
            "GDP growth",
            "per annum",
            "1979 to 2010.",
            "Born and raised",
            "rapidly growing,",
            "benefited enormously",
        ],
        "hardWords": [
            {"word": "generation", "ipa": "/ˌdʒenəˈreɪʃn/", "meaning": "一代人"},
            {"word": "poverty", "ipa": "/ˈpɑːvərti/", "meaning": "贫困"},
            {"word": "downturn", "ipa": "/ˈdaʊntɜːrn/", "meaning": "低迷，衰退"},
            {"word": "per annum", "ipa": "/pər ˈænəm/", "meaning": "每年"},
            {"word": "enormously", "ipa": "/ɪˈnɔːrməsli/", "meaning": "极大地"},
        ],
    },
    6: {
        "anchors": [
            "digital natives",
            "at their fingertips,",
            "more sophisticated,",
            "cultures and ideas,",
            "healthy lifestyle.",
            "more individualistic,",
            "entrepreneurial,",
            "and confident.",
            "born after 1990",
            "jobs frequently,",
            "60 percent of them",
            "less than a year",
        ],
        "hardWords": [
            {"word": "digital natives", "ipa": "/ˈdɪdʒɪtl ˈneɪtɪvz/", "meaning": "数字原住民"},
            {"word": "fingertips", "ipa": "/ˈfɪŋɡərtɪps/", "meaning": "指尖"},
            {"word": "sophisticated", "ipa": "/səˈfɪstɪkeɪtɪd/", "meaning": "见多识广的，老练的"},
            {"word": "exposure", "ipa": "/ɪkˈspoʊʒər/", "meaning": "接触"},
            {"word": "individualistic", "ipa": "/ˌɪndɪˌvɪdʒuəˈlɪstɪk/", "meaning": "重个性的，个人主义的"},
            {"word": "entrepreneurial", "ipa": "/ˌɑːntrəprəˈnɜːriəl/", "meaning": "有创业精神的"},
        ],
    },
    7: {
        "anchors": [
            "The French,",
            "for instance,",
            "hang of queuing.",
            "try and try,",
            "beyond them.",
            "go in Paris,",
            "orderly lines",
            "bus stops,",
            "bus pulls up,",
            "first aboard,",
            "quite unaware",
        ],
        "hardWords": [
            {"word": "queuing", "ipa": "/ˈkjuːɪŋ/", "meaning": "排队"},
            {"word": "Paris", "ipa": "/ˈpærɪs/", "meaning": "巴黎"},
            {"word": "orderly", "ipa": "/ˈɔːrdərli/", "meaning": "井然有序的"},
            {"word": "scrambles", "ipa": "/ˈskræmblz/", "meaning": "争抢，蜂拥"},
            {"word": "aboard", "ipa": "/əˈbɔːrd/", "meaning": "上车/船"},
            {"word": "unaware", "ipa": "/ˌʌnəˈwer/", "meaning": "未察觉的"},
        ],
    },
    8: {
        "anchors": [
            "continuing amazement,",
            "of the British",
            "fork upside down",
            "back of it.",
            "over a decade",
            "fight an impulse",
            "up to strangers",
            "and restaurants",
            "and say,",
            "“Excuse me,",
            "give you a tip",
        ],
        "hardWords": [
            {"word": "amazement", "ipa": "/əˈmeɪzmənt/", "meaning": "惊讶"},
            {"word": "balance", "ipa": "/ˈbæləns/", "meaning": "保持平衡"},
            {"word": "decade", "ipa": "/ˈdekeɪd/", "meaning": "十年"},
            {"word": "impulse", "ipa": "/ˈɪmpʌls/", "meaning": "冲动"},
            {"word": "restaurants", "ipa": "/ˈrestrɑːnts/", "meaning": "餐厅"},
            {"word": "bouncing", "ipa": "/ˈbaʊnsɪŋ/", "meaning": "弹跳，滚动"},
        ],
    },
    9: {
        "anchors": [
            "foreign travel.",
            "think of anything",
            "childlike wonder",
            "in a country",
            "almost everything.",
            "years old again.",
            "read anything.",
            "cross a street",
            "endangering your life.",
            "whole existence",
        ],
        "hardWords": [
            {"word": "excites", "ipa": "/ɪkˈsaɪts/", "meaning": "激发"},
            {"word": "childlike", "ipa": "/ˈtʃaɪldlaɪk/", "meaning": "孩子般的"},
            {"word": "ignorant", "ipa": "/ˈɪɡnərənt/", "meaning": "一无所知的"},
            {"word": "reliably", "ipa": "/rɪˈlaɪəbli/", "meaning": "稳妥地，可靠地"},
            {"word": "endangering", "ipa": "/ɪnˈdeɪndʒərɪŋ/", "meaning": "危及"},
            {"word": "existence", "ipa": "/ɪɡˈzɪstəns/", "meaning": "存在，生活"},
        ],
    },
    10: {
        "anchors": [
            "all those files",
            "over the years,",
            "stumble upon",
            "newspaper article",
            "tucked away.",
            "casual glance,",
            "turn it over,",
            "always find",
            "on the back",
            "more interesting.",
            "over planning",
            "every time.",
        ],
        "hardWords": [
            {"word": "stumble upon", "ipa": "/ˈstʌmbl əˈpɑːn/", "meaning": "偶然发现"},
            {"word": "tucked away", "ipa": "/tʌkt əˈweɪ/", "meaning": "塞在角落/收起来"},
            {"word": "casual", "ipa": "/ˈkæʒuəl/", "meaning": "随意的"},
            {"word": "glance", "ipa": "/ɡlæns/", "meaning": "一瞥"},
            {"word": "Serendipity", "ipa": "/ˌserənˈdɪpəti/", "meaning": "意外惊喜"},
        ],
    },
    11: {
        "anchors": [
            "when they travel,",
            "jots down",
            "in a journal.",
            "30-some notebooks",
            "travel moments.",
            "each of them,",
            "page by page.",
            "been amazing.",
            "unfiltered lines:",
            "about train times,",
            "dramatic mustache,",
        ],
        "hardWords": [
            {"word": "descriptions", "ipa": "/dɪˈskrɪpʃnz/", "meaning": "文字描述"},
            {"word": "journal", "ipa": "/ˈdʒɜːrnl/", "meaning": "日记，日志"},
            {"word": "unfiltered", "ipa": "/ˌʌnˈfɪltərd/", "meaning": "未经修饰的"},
            {"word": "scribbles", "ipa": "/ˈskrɪblz/", "meaning": "涂鸦，潦草字迹"},
            {"word": "sketches", "ipa": "/ˈsketʃɪz/", "meaning": "速写，草图"},
            {"word": "mustache", "ipa": "/ˈmʌstæʃ/", "meaning": "八字胡"},
        ],
    },
    12: {
        "anchors": [
            "Last October,",
            "south-central France",
            "in the footsteps",
            "Stevenson took",
            "of his books.",
            "a small lake,",
            "near the spot",
            "Stevenson had offered",
            "enduring quotations:",
            "travel’s sake.",
        ],
        "hardWords": [
            {"word": "south-central", "ipa": "/ˌsaʊθ ˈsentrəl/", "meaning": "中南部的"},
            {"word": "Robert Louis Stevenson", "ipa": "/ˈrɑːbərt ˈluːɪs ˈstiːvənsn/", "meaning": "史蒂文森(英国作家)"},
            {"word": "enduring", "ipa": "/ɪnˈdʊrɪŋ/", "meaning": "经久不衰的"},
            {"word": "quotations", "ipa": "/kwoʊˈteɪʃnz/", "meaning": "名言，引语"},
            {"word": "affair", "ipa": "/əˈfer/", "meaning": "事情，大事"},
        ],
    },
    13: {
        "anchors": [
            "challenge me.",
            "Every Day.",
            "farther and faster,",
            "go past",
            "set for myself —",
            "miles past them.",
            "you give me —",
            "know my body;",
            "appreciate it:",
            "times we share,",
            "fulfillment I get",
        ],
        "hardWords": [
            {"word": "expectations", "ipa": "/ˌekspekˈteɪʃnz/", "meaning": "期望"},
            {"word": "appreciate", "ipa": "/əˈpriːʃieɪt/", "meaning": "欣赏，体会"},
            {"word": "sweat-dripping", "ipa": "/ˈswet drɪpɪŋ/", "meaning": "汗流浃背的"},
            {"word": "heart-pounding", "ipa": "/ˈhɑːrt paʊndɪŋ/", "meaning": "心跳加速的"},
            {"word": "breathtaking", "ipa": "/ˈbreθteɪkɪŋ/", "meaning": "令人屏息的"},
            {"word": "fulfillment", "ipa": "/fʊlˈfɪlmənt/", "meaning": "成就感，满足感"},
        ],
    },
    14: {
        "anchors": [
            "All my weaknesses,",
            "celebrations,",
            "highs and lows,",
            "right alongside me.",
            "mom’s cancer?",
            "were my cure.",
            "alcohol addiction?",
            "my distraction.",
            "relationships, family —",
            "stage of my life,",
            "been my escape,",
            "in your company.",
            "mind the negatives,",
            "things together.",
            "beaches, mountains —",
            "you name it,",
        ],
        "hardWords": [
            {"word": "weaknesses", "ipa": "/ˈwiːknəsɪz/", "meaning": "弱点"},
            {"word": "celebrations", "ipa": "/ˌselɪˈbreɪʃnz/", "meaning": "值得庆祝的事"},
            {"word": "alongside", "ipa": "/əˌlɔːŋˈsaɪd/", "meaning": "在……旁边，一起"},
            {"word": "alcohol", "ipa": "/ˈælkəhɔːl/", "meaning": "酒精"},
            {"word": "addiction", "ipa": "/əˈdɪkʃn/", "meaning": "成瘾"},
            {"word": "distraction", "ipa": "/dɪˈstrækʃn/", "meaning": "转移注意力的事"},
        ],
    },
    15: {
        "anchors": [
            "Now,",
            "forget our past.",
            "not to need you",
            "for me forever,",
            "always be able",
            "what you need.",
            "I will age.",
            "will weaken.",
            "me to admit,",
            "time together will,",
            "better words …",
        ],
        "hardWords": [
            {"word": "forever", "ipa": "/fərˈevər/", "meaning": "永远"},
            {"word": "weaken", "ipa": "/ˈwiːkən/", "meaning": "变弱，衰老"},
            {"word": "scares", "ipa": "/skerz/", "meaning": "使害怕"},
            {"word": "admit", "ipa": "/ədˈmɪt/", "meaning": "承认"},
        ],
    },
    16: {
        "anchors": [
            "by the prospect",
            "taking each hill,",
            "each curve,",
            "each hurdle,",
            "step at a time,",
            "of the other,",
            "always done.",
            "not ready",
            "negative split.",
            "Not yet.",
            "you to change —",
            "never will —",
            "give you my best,",
        ],
        "hardWords": [
            {"word": "prospect", "ipa": "/ˈprɑːspekt/", "meaning": "前景，期待"},
            {"word": "curve", "ipa": "/kɜːrv/", "meaning": "弯道，曲线"},
            {"word": "hurdle", "ipa": "/ˈhɜːrdl/", "meaning": "栏架，障碍"},
            {"word": "negative split", "ipa": "/ˈneɡətɪv splɪt/", "meaning": "后半程更快的配速"},
        ],
    },
    17: {
        "anchors": [
            "two world wars",
            "they caused,",
            "more accessible",
            "middle class.",
            "economic recovery",
            "development,",
            "able to offer",
            "structured workweeks,",
            "job security,",
            "higher pay,",
            "paid vacations,",
            "home at 5 p.m.",
            "disposable income",
            "industry was born —",
        ],
        "hardWords": [
            {"word": "fragility", "ipa": "/frəˈdʒɪləti/", "meaning": "脆弱"},
            {"word": "leisure", "ipa": "/ˈliːʒər/", "meaning": "闲暇，休闲"},
            {"word": "accessible", "ipa": "/əkˈsesəbl/", "meaning": "可获得的，易接近的"},
            {"word": "corporations", "ipa": "/ˌkɔːrpəˈreɪʃnz/", "meaning": "大公司，企业"},
            {"word": "structured", "ipa": "/ˈstrʌktʃərd/", "meaning": "规整的，有规律的"},
            {"word": "disposable", "ipa": "/dɪˈspoʊzəbl/", "meaning": "可支配的"},
        ],
    },
    18: {
        "anchors": [
            "were something",
            "could enjoy,",
            "side hustle",
            "middle class.",
            "leisure careers",
            "take a break",
            "being productive.",
            "That’s tough",
            "love our jobs.",
            "post-war pattern",
            "regarding boundaries",
        ],
        "hardWords": [
            {"word": "majority", "ipa": "/məˈdʒɔːrəti/", "meaning": "大多数"},
            {"word": "side hustle", "ipa": "/ˈsaɪd hʌsl/", "meaning": "副业"},
            {"word": "productive", "ipa": "/prəˈdʌktɪv/", "meaning": "高产的，高效的"},
            {"word": "conditioned", "ipa": "/kənˈdɪʃnd/", "meaning": "习惯于，被训练成"},
            {"word": "post-war", "ipa": "/ˌpoʊst ˈwɔːr/", "meaning": "战后的"},
            {"word": "boundaries", "ipa": "/ˈbaʊndriz/", "meaning": "界限，边界"},
        ],
    },
    19: {
        "anchors": [
            "thousands of years",
            "hunter-gatherers,",
            "no surprise",
            "instinctive to us.",
            "back to shopping —",
            "show themselves",
            "shopping habits.",
            "most women shop,",
            "“gathering” mode —",
            "tree to tree,",
        ],
        "hardWords": [
            {"word": "hunter-gatherers", "ipa": "/ˌhʌntər ˈɡæðərərz/", "meaning": "狩猎采集者"},
            {"word": "instinctive", "ipa": "/ɪnˈstɪŋktɪv/", "meaning": "本能的"},
            {"word": "browsing", "ipa": "/ˈbraʊzɪŋ/", "meaning": "浏览，闲逛挑选"},
            {"word": "ripe", "ipa": "/raɪp/", "meaning": "成熟的"},
            {"word": "nutritious", "ipa": "/nuˈtrɪʃəs/", "meaning": "营养丰富的"},
        ],
    },
    20: {
        "anchors": [
            "Of course,",
            "generalization to say,",
            "and men don’t”.",
            "However,",
            "there is evidence",
            "complete myth.",
            "British people",
            "became bored",
            "minutes of shopping,",
            "full two hours.",
            "survey found",
            "percent of men",
            "with their partners,",
            "that 45 percent",
        ],
        "hardWords": [
            {"word": "generalization", "ipa": "/ˌdʒenrələˈzeɪʃn/", "meaning": "以偏概全，泛化"},
            {"word": "evidence", "ipa": "/ˈevɪdəns/", "meaning": "证据"},
            {"word": "myth", "ipa": "/mɪθ/", "meaning": "无稽之谈，迷思"},
            {"word": "survey", "ipa": "/ˈsɜːrveɪ/", "meaning": "调查"},
            {"word": "partners", "ipa": "/ˈpɑːrtnərz/", "meaning": "伴侣"},
        ],
    },
    21: {
        "anchors": [
            "More seriously,",
            "also help us",
            "the impulse",
            "material goods.",
            "become aware",
            "for a behavior,",
            "becomes easier",
            "overcome it.",
            "stop shopping,",
            "we should shop",
            "sensible way",
            "more in line",
        ],
        "hardWords": [
            {"word": "overcome", "ipa": "/ˌoʊvərˈkʌm/", "meaning": "克服"},
            {"word": "impulse", "ipa": "/ˈɪmpʌls/", "meaning": "冲动"},
            {"word": "unnecessary", "ipa": "/ʌnˈnesəseri/", "meaning": "不必要的"},
            {"word": "material", "ipa": "/məˈtɪriəl/", "meaning": "物质的"},
            {"word": "sensible", "ipa": "/ˈsensəbl/", "meaning": "理智的，明智的"},
            {"word": "desires", "ipa": "/dɪˈzaɪərz/", "meaning": "欲望"},
        ],
    },
    22: {
        "anchors": [
            "more likely",
            "and “mother”",
            "written by women",
            "2000 and 2009,",
            "twice as likely",
            "and “children.”",
            "However,",
            "written by men,",
            "twice as likely",
            "and “leader,”",
        ],
        "hardWords": [
            {"word": "reviewers", "ipa": "/rɪˈvjuːərz/", "meaning": "书评人"},
            {"word": "marriage", "ipa": "/ˈmærɪdʒ/", "meaning": "婚姻"},
            {"word": "president", "ipa": "/ˈprezɪdənt/", "meaning": "总统"},
            {"word": "argument", "ipa": "/ˈɑːrɡjumənt/", "meaning": "论点，论证"},
            {"word": "theory", "ipa": "/ˈθiːəri/", "meaning": "理论"},
        ],
    },
    23: {
        "anchors": [
            "In 2014,",
            "was reported",
            "New York Times",
            "bias toward men,",
            "sign of improvement.",
            "things are,",
            "significant ways,",
            "better at all.",
            "women writers",
            "New York Times,",
            "in the press",
        ],
        "hardWords": [
            {"word": "bias", "ipa": "/ˈbaɪəs/", "meaning": "偏见，偏向"},
            {"word": "regarded", "ipa": "/rɪˈɡɑːrdɪd/", "meaning": "被视为"},
            {"word": "improvement", "ipa": "/ɪmˈpruːvmənt/", "meaning": "改善，进步"},
            {"word": "significant", "ipa": "/sɪɡˈnɪfɪkənt/", "meaning": "显著的，重要的"},
        ],
    },
    24: {
        "anchors": [
            "early 2000s,",
            "culture industry —",
            "music, and film —",
            "increasing protest.",
            "world of writing,",
            "come to be seen",
            "particularly strong.",
            "In 2010,",
            "a study showed",
            "percent more often",
            "Book Review.",
        ],
        "hardWords": [
            {"word": "inequality", "ipa": "/ˌɪnɪˈkwɑːləti/", "meaning": "不平等"},
            {"word": "literature", "ipa": "/ˈlɪtrətʃər/", "meaning": "文学"},
            {"word": "protest", "ipa": "/ˈproʊtest/", "meaning": "抗议"},
            {"word": "particularly", "ipa": "/pərˈtɪkjələrli/", "meaning": "尤其"},
            {"word": "magazines", "ipa": "/ˌmæɡəˈziːnz/", "meaning": "杂志"},
        ],
    },
    25: {
        "anchors": [
            "Ultimately,",
            "these findings",
            "the question",
            "gender inequality",
            "world of letters,",
            "we imagine",
            "such change.",
            "gender representation",
            "not trivial",
            "of improvement:",
            "This year,",
            "were reviewed",
        ],
        "hardWords": [
            {"word": "Ultimately", "ipa": "/ˈʌltɪmətli/", "meaning": "归根结底"},
            {"word": "at stake", "ipa": "/æt steɪk/", "meaning": "关乎，处于关键"},
            {"word": "Quantitative", "ipa": "/ˈkwɑːntɪteɪtɪv/", "meaning": "定量的，数量上的"},
            {"word": "representation", "ipa": "/ˌreprɪzenˈteɪʃn/", "meaning": "代表性，呈现比例"},
            {"word": "trivial", "ipa": "/ˈtrɪviəl/", "meaning": "微不足道的"},
            {"word": "noticeable", "ipa": "/ˈnoʊtɪsəbl/", "meaning": "显而易见的"},
        ],
    },
    26: {
        "anchors": [
            "to be human,",
            "for the past",
            "towards the future.",
            "Paradoxically,",
            "escaping ourselves",
            "us back deeper",
            "interior worlds.",
            "emotional language",
            "we have writers.",
            "timelessness of emotions,",
        ],
        "hardWords": [
            {"word": "context", "ipa": "/ˈkɑːntekst/", "meaning": "脉络，背景"},
            {"word": "insight", "ipa": "/ˈɪnsaɪt/", "meaning": "洞察"},
            {"word": "Paradoxically", "ipa": "/ˌpærəˈdɑːksɪkli/", "meaning": "矛盾的是"},
            {"word": "interior", "ipa": "/ɪnˈtɪriər/", "meaning": "内心的，内部的"},
            {"word": "universality", "ipa": "/ˌjuːnɪvɜːrˈsæləti/", "meaning": "普遍性"},
            {"word": "timelessness", "ipa": "/ˈtaɪmləsnəs/", "meaning": "永恒性"},
        ],
    },
    27: {
        "anchors": [
            "have shaped you?",
            "reflecting on,",
            "often subconscious.",
            "making it conscious",
            "future reading",
            "different effect;",
            "life from now on,",
            "live it more fully",
            "understand it better.",
        ],
        "hardWords": [
            {"word": "reflecting", "ipa": "/rɪˈflektɪŋ/", "meaning": "反思"},
            {"word": "subconscious", "ipa": "/ˌsʌbˈkɑːnʃəs/", "meaning": "潜意识的"},
            {"word": "conscious", "ipa": "/ˈkɑːnʃəs/", "meaning": "有意识的"},
            {"word": "mental health", "ipa": "/ˈmentl helθ/", "meaning": "心理健康"},
        ],
    },
    28: {
        "anchors": [
            "stories themselves",
            "you have control",
            "read or listen",
            "calming effect.",
            "safe, calm world",
            "middle, and end.",
            "start or stop",
            "how long we stay",
        ],
        "hardWords": [
            {"word": "content", "ipa": "/ˈkɑːntent/", "meaning": "内容"},
            {"word": "themselves", "ipa": "/ðəmˈselvz/", "meaning": "它们本身"},
            {"word": "choosing", "ipa": "/ˈtʃuːzɪŋ/", "meaning": "选择"},
            {"word": "calming", "ipa": "/ˈkɑːmɪŋ/", "meaning": "令人平静的"},
        ],
    },
    29: {
        "anchors": [
            "words and phrases",
            "the Internet,",
            "is it happening",
            "accelerated pace?",
            "technological phenomenon",
            "way we talk.",
            "and telephone",
            "their fair share",
            "words and phrases",
        ],
        "hardWords": [
            {"word": "emerging", "ipa": "/ɪˈmɜːrdʒɪŋ/", "meaning": "涌现"},
            {"word": "accelerated", "ipa": "/əkˈseləreɪtɪd/", "meaning": "加速的"},
            {"word": "technological", "ipa": "/ˌteknəˈlɑːdʒɪkl/", "meaning": "技术的"},
            {"word": "phenomenon", "ipa": "/fəˈnɑːmɪnən/", "meaning": "现象"},
            {"word": "contributed", "ipa": "/kənˈtrɪbjuːtɪd/", "meaning": "贡献"},
            {"word": "lexicon", "ipa": "/ˈleksɪkɑːn/", "meaning": "词汇库"},
        ],
    },
    30: {
        "anchors": [
            "fantastic resources,",
            "of humanity",
            "not timeless.",
            "dictionary editors,",
            "tell you is",
            "keep up with us",
            "the language.",
            "what we write",
            "to figure out",
        ],
        "hardWords": [
            {"word": "Dictionaries", "ipa": "/ˈdɪkʃəneriz/", "meaning": "词典"},
            {"word": "fantastic", "ipa": "/fænˈtæstɪk/", "meaning": "极好的"},
            {"word": "resources", "ipa": "/ˈriːsɔːrsɪz/", "meaning": "资源"},
            {"word": "reflection", "ipa": "/rɪˈflekʃn/", "meaning": "反映"},
            {"word": "humanity", "ipa": "/hjuːˈmænəti/", "meaning": "人性，人类"},
            {"word": "editors", "ipa": "/ˈedɪtərz/", "meaning": "编辑"},
        ],
    },
    31: {
        "anchors": [
            "food historians",
            "tell the story",
            "their choosing.",
            "Together,",
            "used to eat)",
            "fill us up",
            "lunch breaks.",
            "are themes",
            "class and gender,",
            "and creativity,",
        ],
        "hardWords": [
            {"word": "historians", "ipa": "/hɪˈstɔːriənz/", "meaning": "历史学家"},
            {"word": "sandwich", "ipa": "/ˈsænwɪtʃ/", "meaning": "三明治"},
            {"word": "resourcefulness", "ipa": "/rɪˈsɔːrsflnəs/", "meaning": "足智多谋"},
            {"word": "creativity", "ipa": "/ˌkriːeɪˈtɪvəti/", "meaning": "创造力"},
            {"word": "immigration", "ipa": "/ˌɪmɪˈɡreɪʃn/", "meaning": "移民"},
            {"word": "globalization", "ipa": "/ˌɡloʊbələˈzeɪʃn/", "meaning": "全球化"},
        ],
    },
    32: {
        "anchors": [
            "year of college",
            "campus canteens",
            "grown produce",
            "in their meals,",
            "free-range meat.",
            "the most part,",
            "advertise the fact",
            "were participating",
            "food economy.",
            "because I cared,",
            "most of my food",
        ],
        "hardWords": [
            {"word": "canteens", "ipa": "/kænˈtiːnz/", "meaning": "食堂"},
            {"word": "organic", "ipa": "/ɔːrˈɡænɪk/", "meaning": "有机的"},
            {"word": "produce", "ipa": "/ˈproʊduːs/", "meaning": "农产品(重音在前)"},
            {"word": "consistently", "ipa": "/kənˈsɪstəntli/", "meaning": "一贯地"},
            {"word": "free-range", "ipa": "/ˌfriː ˈreɪndʒ/", "meaning": "散养的"},
            {"word": "vendors", "ipa": "/ˈvendərz/", "meaning": "商贩，供应商"},
        ],
    },
    33: {
        "anchors": [
            "fast-paced world,",
            "solitude and quietness,",
            "short supply.",
            "considered invaluable",
            "soulful life,",
            "in the dark",
            "and philosophers",
            "since time began.",
            "artificial light,",
            "Vincent van Gogh",
        ],
        "hardWords": [
            {"word": "solitude", "ipa": "/ˈsɑːlətuːd/", "meaning": "独处，宁静"},
            {"word": "invaluable", "ipa": "/ɪnˈvæljuəbl/", "meaning": "无价的，极宝贵的"},
            {"word": "soulful", "ipa": "/ˈsoʊlfl/", "meaning": "充盈灵魂的"},
            {"word": "philosophers", "ipa": "/fəˈlɑːsəfərz/", "meaning": "哲学家"},
            {"word": "artificial", "ipa": "/ˌɑːrtɪˈfɪʃl/", "meaning": "人造的"},
            {"word": "Vincent van Gogh", "ipa": "/ˈvɪnsənt væn ˈɡoʊ/", "meaning": "文森特·梵高"},
        ],
    },
    34: {
        "anchors": [
            "in the wild,",
            "however thrived",
            "net pens,",
            "an advantage",
            "business.",
            "by contrast,",
            "only recently",
            "with difficulty.",
            "As a result,",
            "seafood",
            "United States,",
            "Americans eat",
        ],
        "hardWords": [
            {"word": "endangered", "ipa": "/ɪnˈdeɪndʒərd/", "meaning": "濒危的"},
            {"word": "Atlantic salmon", "ipa": "/ətˈlæntɪk ˈsæmən/", "meaning": "大西洋鲑鱼(l不发音)"},
            {"word": "thrived", "ipa": "/θraɪvd/", "meaning": "繁荣，茁壮成长"},
            {"word": "Tuna", "ipa": "/ˈtuːnə/", "meaning": "金枪鱼"},
            {"word": "cod", "ipa": "/kɑːd/", "meaning": "鳕鱼"},
            {"word": "sheltered", "ipa": "/ˈʃeltərd/", "meaning": "有遮蔽的，避风的"},
        ],
    },
    35: {
        "anchors": [
            "forms of art,",
            "to be influenced",
            "Data analysis,",
            "and outputs",
            "by algorithms.",
            "of sound waves,",
            "body react.",
            "few decades,",
            "musical experiences",
            "to predict",
        ],
        "hardWords": [
            {"word": "analysis", "ipa": "/əˈnæləsɪs/", "meaning": "分析"},
            {"word": "algorithms", "ipa": "/ˈælɡərɪðəmz/", "meaning": "算法"},
            {"word": "mathematical", "ipa": "/ˌmæθəˈmætɪkl/", "meaning": "数学的"},
            {"word": "patterns", "ipa": "/ˈpætərnz/", "meaning": "模式，规律"},
            {"word": "react", "ipa": "/riˈækt/", "meaning": "反应"},
            {"word": "predict", "ipa": "/prɪˈdɪkt/", "meaning": "预测"},
        ],
    },
    36: {
        "anchors": [
            "remind us",
            "at our core,",
            "everything we do",
            "subconscious urge",
            "our genes,",
            "such as family,",
            "like our own.",
            "further suggest",
            "physical traits",
            "consider attractive",
        ],
        "hardWords": [
            {"word": "Evolutionary", "ipa": "/ˌevəˈluːʃəneri/", "meaning": "进化的"},
            {"word": "psychologists", "ipa": "/saɪˈkɑːlədʒɪsts/", "meaning": "心理学家"},
            {"word": "virtually", "ipa": "/ˈvɜːrtʃuəli/", "meaning": "几乎"},
            {"word": "subconscious", "ipa": "/ˌsʌbˈkɑːnʃəs/", "meaning": "潜意识的"},
            {"word": "reproduce", "ipa": "/ˌriːprəˈduːs/", "meaning": "繁殖，延续"},
            {"word": "traits", "ipa": "/treɪts/", "meaning": "特征"},
        ],
    },
    37: {
        "anchors": [
            "in college, too.",
            "of panic",
            "buzzing lights",
            "engineering library,",
            "in my body",
            "thermodynamics.",
            "in my classes",
            "just as hard,",
            "couldn’t afford",
        ],
        "hardWords": [
            {"word": "panic", "ipa": "/ˈpænɪk/", "meaning": "恐慌"},
            {"word": "underneath", "ipa": "/ˌʌndərˈniːθ/", "meaning": "在……下面"},
            {"word": "buzzing", "ipa": "/ˈbʌzɪŋ/", "meaning": "嗡嗡作响的"},
            {"word": "estrogen", "ipa": "/ˈestrədʒən/", "meaning": "雌激素"},
            {"word": "thermodynamics", "ipa": "/ˌθɜːrmoʊdaɪˈnæmɪks/", "meaning": "热力学"},
            {"word": "confidence", "ipa": "/ˈkɑːnfɪdəns/", "meaning": "信心"},
        ],
    },
    38: {
        "anchors": [
            "Chinese culture",
            "Chinese restaurants",
            "over the world,",
            "is a country",
            "delicious cuisine.",
            "Chinese culture",
            "Peking Opera,",
            "emblematic of China.",
            "design posters",
            "Opera masks",
        ],
        "hardWords": [
            {"word": "numerous", "ipa": "/ˈnuːmərəs/", "meaning": "众多的"},
            {"word": "discern", "ipa": "/dɪˈsɜːrn/", "meaning": "察觉，看出"},
            {"word": "cuisine", "ipa": "/kwɪˈziːn/", "meaning": "美食，菜肴"},
            {"word": "Peking Opera", "ipa": "/ˌpiːkɪŋ ˈɑːprə/", "meaning": "京剧"},
            {"word": "emblematic", "ipa": "/ˌembləˈmætɪk/", "meaning": "象征性的"},
            {"word": "posters", "ipa": "/ˈpoʊstərz/", "meaning": "海报"},
        ],
    },
    39: {
        "anchors": [
            "Chinese culture,",
            "norms of conduct",
            "for people.",
            "social order.",
            "mind’s cultivation",
            "and expression.",
            "outlook on life",
            "and creativity,",
            "could enjoy",
        ],
        "hardWords": [
            {"word": "rituals", "ipa": "/ˈrɪtʃuəlz/", "meaning": "礼仪，礼制"},
            {"word": "norms", "ipa": "/nɔːrmz/", "meaning": "规范"},
            {"word": "cultivation", "ipa": "/ˌkʌltɪˈveɪʃn/", "meaning": "陶冶，修养"},
            {"word": "enhance", "ipa": "/ɪnˈhæns/", "meaning": "提升"},
            {"word": "imbue", "ipa": "/ɪmˈbjuː/", "meaning": "灌输，赋予"},
            {"word": "harmonious", "ipa": "/hɑːrˈmoʊniəs/", "meaning": "和谐的"},
        ],
    },
    40: {
        "anchors": [
            "final issue",
            "a photograph",
            "country road,",
            "hitchhiking on",
            "so adventurous.",
            "were the words:",
            "Stay Foolish.”",
            "farewell message",
            "signed off.",
            "Stay Foolish.",
            "for myself.",
            "And now,",
            "begin anew,",
        ],
        "hardWords": [
            {"word": "photograph", "ipa": "/ˈfoʊtəɡræf/", "meaning": "照片"},
            {"word": "hitchhiking", "ipa": "/ˈhɪtʃhaɪkɪŋ/", "meaning": "搭便车旅行"},
            {"word": "adventurous", "ipa": "/ədˈventʃərəs/", "meaning": "爱冒险的"},
            {"word": "Beneath", "ipa": "/bɪˈniːθ/", "meaning": "在……下方"},
            {"word": "farewell", "ipa": "/ˌferˈwel/", "meaning": "告别"},
            {"word": "anew", "ipa": "/əˈnuː/", "meaning": "重新，再次"},
        ],
    },
    41: {
        "anchors": [
            "Congress in 2012,",
            "committed ourselves",
            "comprehensive moves",
            "prosperous society",
            "in all respects,",
            "further reform,",
            "rule of law,",
            "Party discipline.",
            "Four-pronged Strategy",
            "major problems",
        ],
        "hardWords": [
            {"word": "comprehensive", "ipa": "/ˌkɑːmprɪˈhensɪv/", "meaning": "全面的"},
            {"word": "moderately", "ipa": "/ˈmɑːdərətli/", "meaning": "适度地，小康地"},
            {"word": "prosperous", "ipa": "/ˈprɑːspərəs/", "meaning": "繁荣的，富裕的"},
            {"word": "discipline", "ipa": "/ˈdɪsəplɪn/", "meaning": "纪律"},
            {"word": "Four-pronged", "ipa": "/ˌfɔːr ˈprɔːŋd/", "meaning": "“四个全面”的"},
            {"word": "tackles", "ipa": "/ˈtæklz/", "meaning": "应对，解决"},
        ],
    },
    42: {
        "anchors": [
            "continued efforts",
            "entire nation,",
            "first centenary goal",
            "in all respects.",
            "brought about",
            "historic resolution",
            "poverty in China,",
            "confident strides",
            "second centenary goal",
            "socialist country",
        ],
        "hardWords": [
            {"word": "centenary", "ipa": "/senˈtiːnəri/", "meaning": "百年的"},
            {"word": "moderately", "ipa": "/ˈmɑːdərətli/", "meaning": "适度地，小康地"},
            {"word": "prosperous", "ipa": "/ˈprɑːspərəs/", "meaning": "繁荣的"},
            {"word": "resolution", "ipa": "/ˌrezəˈluːʃn/", "meaning": "解决"},
            {"word": "absolute", "ipa": "/ˈæbsəluːt/", "meaning": "绝对的"},
            {"word": "strides", "ipa": "/straɪdz/", "meaning": "大步，步伐"},
        ],
    },
    43: {
        "anchors": [
            "at all levels",
            "reform consciously",
            "overall perspective,",
            "truth from fact,",
            "be pragmatic,",
            "and end well,",
            "work wholeheartedly",
            "possible results.",
            "right direction,",
            "responsibilities,",
            "personally involved",
        ],
        "hardWords": [
            {"word": "consciously", "ipa": "/ˈkɑːnʃəsli/", "meaning": "自觉地"},
            {"word": "perspective", "ipa": "/pərˈspektɪv/", "meaning": "视角，大局"},
            {"word": "pragmatic", "ipa": "/præɡˈmætɪk/", "meaning": "务实的"},
            {"word": "wholeheartedly", "ipa": "/ˌhoʊlˈhɑːrtɪdli/", "meaning": "全心全意地"},
            {"word": "responsibilities", "ipa": "/rɪˌspɑːnsəˈbɪlətiz/", "meaning": "责任"},
            {"word": "implementations", "ipa": "/ˌɪmplɪmenˈteɪʃnz/", "meaning": "落实，执行"},
        ],
    },
    44: {
        "anchors": [
            "the enforcement",
            "and the law,",
            "dignity and authority",
            "legal system,",
            "neither want,",
            "not are able,",
            "break the law.",
            "make sure",
            "strictly enforced,",
        ],
        "hardWords": [
            {"word": "enforcement", "ipa": "/ɪnˈfɔːrsmənt/", "meaning": "执行，实施"},
            {"word": "Constitution", "ipa": "/ˌkɑːnstəˈtuːʃn/", "meaning": "宪法"},
            {"word": "dignity", "ipa": "/ˈdɪɡnəti/", "meaning": "尊严"},
            {"word": "authority", "ipa": "/əˈθɔːrəti/", "meaning": "权威"},
            {"word": "abided", "ipa": "/əˈbaɪdɪd/", "meaning": "遵守(abide by)"},
            {"word": "prosecuted", "ipa": "/ˈprɑːsɪkjuːtɪd/", "meaning": "被起诉，追究"},
        ],
    },
    45: {
        "anchors": [
            "officials consider",
            "ones in charge.",
            "say in everything,",
            "totally oblivious",
            "of the law,",
            "overriding it",
            "at every turn.",
            "practice ends",
            "stand a chance",
        ],
        "hardWords": [
            {"word": "Convinced", "ipa": "/kənˈvɪnst/", "meaning": "坚信"},
            {"word": "oblivious", "ipa": "/əˈblɪviəs/", "meaning": "毫无察觉的，无视的"},
            {"word": "existence", "ipa": "/ɪɡˈzɪstəns/", "meaning": "存在"},
            {"word": "overriding", "ipa": "/ˌoʊvərˈraɪdɪŋ/", "meaning": "凌驾于，压过"},
            {"word": "genuinely", "ipa": "/ˈdʒenjuɪnli/", "meaning": "真正地"},
        ],
    },
    46: {
        "anchors": [
            "motivate the public",
            "involve themselves",
            "rule of law,",
            "as a whole",
            "devoted advocates,",
            "conscientious observers",
            "resolute defenders",
            "rule of law;",
            "common aspiration",
            "respect the law,",
            "trust the law,",
            "observe the law,",
            "apply the law",
        ],
        "hardWords": [
            {"word": "motivate", "ipa": "/ˈmoʊtɪveɪt/", "meaning": "激励，调动"},
            {"word": "devoted", "ipa": "/dɪˈvoʊtɪd/", "meaning": "忠实的"},
            {"word": "advocates", "ipa": "/ˈædvəkəts/", "meaning": "倡导者，拥护者"},
            {"word": "conscientious", "ipa": "/ˌkɑːnʃiˈenʃəs/", "meaning": "自觉的，认真的"},
            {"word": "resolute", "ipa": "/ˈrezəluːt/", "meaning": "坚定的"},
            {"word": "aspiration", "ipa": "/ˌæspəˈreɪʃn/", "meaning": "愿景，共同追求"},
        ],
    },
    47: {
        "anchors": [
            "structural reform",
            "productive forces,",
            "through reform,",
            "lower-end supply",
            "high-end supply,",
            "supply structure",
            "and flexible",
            "in demand,",
        ],
        "hardWords": [
            {"word": "supply-side", "ipa": "/səˈplaɪ saɪd/", "meaning": "供给侧"},
            {"word": "structural", "ipa": "/ˈstrʌktʃərəl/", "meaning": "结构性的"},
            {"word": "productive", "ipa": "/prəˈdʌktɪv/", "meaning": "生产的"},
            {"word": "ineffective", "ipa": "/ˌɪnɪˈfektɪv/", "meaning": "无效的"},
            {"word": "adaptive", "ipa": "/əˈdæptɪv/", "meaning": "适应性强的"},
            {"word": "productivity", "ipa": "/ˌproʊdʌkˈtɪvəti/", "meaning": "生产率"},
        ],
    },
    48: {
        "anchors": [
            "inclusive development",
            "profound reform",
            "of our country.",
            "five concepts",
            "individual level.",
            "are interconnected,",
            "integrated whole",
            "in unison",
        ],
        "hardWords": [
            {"word": "coordinated", "ipa": "/koʊˈɔːrdɪneɪtɪd/", "meaning": "协调的"},
            {"word": "inclusive", "ipa": "/ɪnˈkluːsɪv/", "meaning": "包容的，共享的"},
            {"word": "profound", "ipa": "/prəˈfaʊnd/", "meaning": "深刻的"},
            {"word": "interconnected", "ipa": "/ˌɪntərkəˈnektɪd/", "meaning": "相互关联的"},
            {"word": "integrated", "ipa": "/ˈɪntɪɡreɪtɪd/", "meaning": "整合的，一体的"},
            {"word": "unison", "ipa": "/ˈjuːnɪsn/", "meaning": "协调一致地"},
        ],
    },
    49: {
        "anchors": [
            "Committee determined",
            "of development",
            "was transitioning",
            "high-speed growth",
            "development.",
            "growth model",
            "be sustained",
            "complex situation",
            "economic growth,",
            "adjustments,",
            "absorb the effects",
        ],
        "hardWords": [
            {"word": "determined", "ipa": "/dɪˈtɜːrmɪnd/", "meaning": "作出判断，认定"},
            {"word": "transitioning", "ipa": "/trænˈzɪʃənɪŋ/", "meaning": "转向，过渡"},
            {"word": "sustained", "ipa": "/səˈsteɪnd/", "meaning": "维持，持续"},
            {"word": "adjustments", "ipa": "/əˈdʒʌstmənts/", "meaning": "调整"},
            {"word": "absorb", "ipa": "/əbˈzɔːrb/", "meaning": "消化，吸收"},
            {"word": "stimulus", "ipa": "/ˈstɪmjələs/", "meaning": "刺激(政策)"},
        ],
    },
    50: {
        "anchors": [
            "and soldiers",
            "their ability",
            "and crisis,",
            "remain firm,",
            "determined,",
            "morale high",
            "unwavering.",
            "and soldiers",
            "revolutionary spirit",
        ],
        "hardWords": [
            {"word": "intensify", "ipa": "/ɪnˈtensɪfaɪ/", "meaning": "强化，增强"},
            {"word": "adversity", "ipa": "/ədˈvɜːrsəti/", "meaning": "逆境"},
            {"word": "morale", "ipa": "/məˈræl/", "meaning": "士气"},
            {"word": "unwavering", "ipa": "/ʌnˈweɪvərɪŋ/", "meaning": "坚定不移的"},
            {"word": "indomitable", "ipa": "/ɪnˈdɑːmɪtəbl/", "meaning": "不屈不挠的"},
            {"word": "dauntless", "ipa": "/ˈdɔːntləs/", "meaning": "无畏的"},
        ],
    },
}

# ==============================================================================
# 60 句翻译学习辅助数据
# triggers：看中文后 1 秒内必须弹出的核心英文触发词/短语
# tip：一句大白话句型/易错点点拨（≤ 40 字）
# ==============================================================================
TRANS_EXTRAS = {
    1:  {"triggers": ["rise of China", "innovation hub", "happened overnight"], "tip": "用现在完成否定 has not happened overnight 表“并非一蹴而就”。"},
    2:  {"triggers": ["glittering office complex", "is home to", "high-tech start-ups", "R&D companies"], "tip": "记住 is home to（林立着/汇集了），倒着说大楼→企业。"},
    3:  {"triggers": ["Millennials", "huge phenomenon", "impacting", "in many ways"], "tip": "千禧一代是 Millennials，后面接 that 定语从句说影响。"},
    4:  {"triggers": ["full of variety", "different ways of", "essentially the same things"], "tip": "全库最长句！拆成 so ... that ... 两半张嘴，用 essentially。"},
    5:  {"triggers": ["One of the best ways", "enduring memories", "write them down"], "tip": "经典主干 One of the best ways to ... is to ..."},
    6:  {"triggers": ["weaknesses, celebrations", "highs and lows", "right alongside me"], "tip": "先甩出四个名词当话题，再接 you’ve experienced them。"},
    7:  {"triggers": ["Never mind the negatives", "seen beautiful things together"], "tip": "直接用祈使短句 Never mind the negatives，干脆利落。"},
    8:  {"triggers": ["With fewer reasons", "stay in one job", "wider variety of options"], "tip": "用 With 复合结构带出原因，后半句配过去式 began to explore。"},
    9:  {"triggers": ["bring our buying", "in line with", "needs than desires"], "tip": "死磕固定搭配 bring A more in line with B than C。"},
    10: {"triggers": ["emerging technologies", "included as part of", "formal national education curriculum"], "tip": "新兴科技 emerging technologies，正式课程体系 curriculum。"},
    11: {"triggers": ["comfort, console and heal", "been around since", "ancient Roman times"], "tip": "三个动词排比 comfort, console and heal + has been around since。"},
    12: {"triggers": ["context for the past", "insight towards the future"], "tip": "超短高频句！记住 for the past 和 towards the future。"},
    13: {"triggers": ["cable cars", "installed", "Mount Huangshan", "increased dramatically"], "tip": "Since 从句用一般过去被动，主句必须用现在完成时 has increased。"},
    14: {"triggers": ["Mount Tai", "spectacular", "of historical and cultural significance"], "tip": "not only ... but also ... 连接形容词与 of + 名词结构。"},
    15: {"triggers": ["originates from", "flows through", "pours into", "Bohai Sea"], "tip": "黄河三连动词：originates from → flows through → pours into。"},
    16: {"triggers": ["compared ... to", "Xi Zi", "four great beauties"], "tip": "把 A 比作 B 用 compare A to B，四大美人放同位语收尾。"},
    17: {"triggers": ["famous for", "romantic legends", "intoxicating scenery"], "tip": "迷人风景背 intoxicating scenery（考纲高频靓词）。"},
    18: {"triggers": ["WeChat users", "share ... with", "via smartphones"], "tip": "“通过智能手机”用介词 via，结构最简短。"},
    19: {"triggers": ["finds applications in", "traditional Chinese medicine", "cuisine"], "tip": "“在……有应用”背 finds applications in，美食用 cuisine。"},
    20: {"triggers": ["kung fu", "popular theme", "Sino-foreign", "film and television productions"], "tip": "中外合称 Sino-foreign，越来越成为用 has increasingly become。"},
    21: {"triggers": ["Dumplings", "play an important role", "culinary culture"], "tip": "饮食文化用 culinary culture，套经典短语 play an important role。"},
    22: {"triggers": ["traditional elements", "find expression in", "literature, art and customs"], "tip": "“体现在”用 find expression in（对应 #19 finds applications in）。"},
    23: {"triggers": ["mobile payments revolution", "taken place", "breathtaking speed and scale"], "tip": "主语拉长一点，后面接 breathtaking speed and scale 超顺口。"},
    24: {"triggers": ["Confucius Institute", "platform for", "advocating and spreading", "sinology"], "tip": "汉学是 sinology，两个动名词 advocating and spreading 并列。"},
    25: {"triggers": ["Numerous surveys", "acupuncture", "enjoys the most credibility", "medical community"], "tip": "针灸 acupuncture，享有信誉 enjoys the most credibility。"},
    26: {"triggers": ["Peking Opera", "great influence", "regarded as", "national opera"], "tip": "因此被称为用 and is therefore regarded as。"},
    27: {"triggers": ["Confucius", "educator and philosopher", "ancient China"], "tip": "注意谈古代人物用一般过去时 was，别说成 is。"},
    28: {"triggers": ["paper-cutting", "pretty and exquisite", "unique oriental style"], "tip": "剪纸 paper-cutting，东方神韵 unique oriental style。"},
    29: {"triggers": ["Brush painting", "calligraphy", "embody the essence", "fine arts"], "tip": "水墨画+书法背牢：brush painting and calligraphy，精髓 essence。"},
    30: {"triggers": ["To encourage", "travel by bus", "making efforts to", "improve bus services"], "tip": "把“为了鼓励”放句首作目的状语，主句用现在完成进行时。"},
    31: {"triggers": ["development of subways", "reduce", "traffic congestion", "air pollution"], "tip": "交通拥堵用 traffic congestion，help 后直接跟动词原形 reduce。"},
    32: {"triggers": ["take measures to", "save energy", "reduce emissions"], "tip": "超顺口短句：save energy and reduce emissions。"},
    33: {"triggers": ["rapidly becoming urbanized", "astonishing government investment", "high-speed railways"], "tip": "先说结果“快速城市化”，再用 with 引出基建投资。"},
    34: {"triggers": ["taken a series of measures", "prevent ... rising too fast", "housing prices"], "tip": "采取一系列措施用现在完成时，prevent 后接宾语+doing。"},
    35: {"triggers": ["rapid development", "not only more diverse", "much better in quality"], "tip": "With 放句首，后面用 not only ... but also ... 拆两半。"},
    36: {"triggers": ["It is at ... that", "Start of Autumn", "autumn crops", "begin to mature"], "tip": "用强调句 It is at the Start of Autumn that ... 开场。"},
    37: {"triggers": ["allows visitors to", "ice and snow", "while experiencing", "distinctive folk culture"], "tip": "“在……同时”用 while + doing，民俗文化 folk culture。"},
    38: {"triggers": ["In recent years", "committed to building", "15-minute convenient living circles"], "tip": "In recent years 配现在完成时 have been committed to + doing。"},
    39: {"triggers": ["root of all under heaven", "in the state", "in the family"], "tip": "古文排比两短句，核心词只需记住 the root of ... is in ..."},
    40: {"triggers": ["When a people have ideas", "strength", "bright future"], "tip": "官方译文此处用 ideas（别嘴瓢成 faith），国家/民族用 country/nation。"},
    41: {"triggers": ["nation will prosper", "only when", "young people thrive"], "tip": "两句并一句！记住 prosper（兴盛）和 thrive（茁壮成长）。"},
    42: {"triggers": ["Remain true to", "original aspiration", "keep our mission firmly in mind"], "tip": "高频必背政经金句，牢记 original aspiration 和 firmly in mind。"},
    43: {"triggers": ["As distance tests", "horse’s strength", "so time reveals", "person’s heart"], "tip": "倒装对照结构 As ..., so ...，动词 tests 对 reveals。"},
    44: {"triggers": ["Know the enemy", "know yourself", "a hundred battles", "never be defeated"], "tip": "两半用分号切开，后半句配一般将来被动 will never be defeated。"},
    45: {"triggers": ["last leg of a journey", "marks", "halfway point"], "tip": "意译神句！直接背“最后一段路标志着走了一半”。"},
    46: {"triggers": ["Do not impose on others", "what you do not desire yourself"], "tip": "强加于人背 impose on others，后面接 what 宾语从句。"},
    47: {"triggers": ["Taiji", "contributes to maintaining", "strength, flexibility and balance", "stress and anxiety"], "tip": "contributes to 后两个动名词并列：maintaining ... and reducing ..."},
    48: {"triggers": ["Great Canal", "runs from ... to ...", "in the north", "in the south"], "tip": "考纲译作 The Great Canal，地理方位用 in the north / south。"},
    49: {"triggers": ["Dujiangyan Project", "embodies the wisdom", "harmonious coexistence"], "tip": "体现智慧 embodies the wisdom，和谐共存 harmonious coexistence。"},
    50: {"triggers": ["Chinese word for fish", "sounds the same as", "word for surplus"], "tip": "“余”用 surplus，主干超简单 A sounds the same as B。"},
    51: {"triggers": ["In recent years", "remarkable strides", "air, water and soil pollution"], "tip": "取得显著成效背 made remarkable strides in + doing。"},
    52: {"triggers": ["new structure", "CCTV Headquarters Building", "reflects the awareness", "environmental protection"], "tip": "环保意识用 awareness of environmental protection。"},
    53: {"triggers": ["varies, depending on", "origin of plantation", "picking time", "workmanship"], "tip": "取决于用 varies, depending on，制作工艺背 workmanship。"},
    54: {"triggers": ["Xu Xiake", "portrayed vividly", "scenic spots, historical sites", "diverse local customs"], "tip": "名胜古迹拆两词：scenic spots, historical sites，风土人情 local customs。"},
    55: {"triggers": ["All beings flourish", "live in harmony", "receive nourishment from Nature"], "tip": "养分用 nourishment，万物蓬勃用 All beings flourish。"},
    56: {"triggers": ["Heaven utters nothing", "seasons revolve", "Earth stands silent", "all things thrive"], "tip": "绝美对称句：utters nothing / revolves 对 stands silent / thrive。"},
    57: {"triggers": ["Limits lead to changes", "changes lead to solutions", "solutions lead to development"], "tip": "顶真链条 A→B→C→D，记住 Limits / changes / solutions / development。"},
    58: {"triggers": ["The law is what", "the state relies on", "gain popular trust"], "tip": "主表结构 The law is what ... relies on to gain popular trust。"},
    59: {"triggers": ["build a community of", "shared interests", "shared responsibility", "shared future"], "tip": "三个 shared 排比：interests / responsibility / future（单复数注意）。"},
    60: {"triggers": ["safeguard", "China’s sovereignty", "national security", "development interests"], "tip": "维护用 safeguard，三大利益：sovereignty, national security, development interests。"},
}


def clean_spaces(text: str) -> str:
    """将不间断空格 \xa0 替换为普通半角空格，并压平多余连续空格。"""
    return re.sub(r"\s+", " ", text.replace("\xa0", " ")).strip()


def insert_chunks(text: str, anchors: list[str]) -> str:
    """
    按顺序在原文每个锚点末尾插入 ' / ' 断句符。
    这样完全不会修改原文的弯引号、破折号、拼写或大小写。
    """
    result_parts = []
    cursor = 0  # 记录当前已扫描到的字符位置
    for anchor in anchors:
        idx = text.find(anchor, cursor)
        if idx == -1:
            raise ValueError(f"锚点未在原文中找到（从位置 {cursor} 起）：{anchor!r}\n原文：{text}")
        end = idx + len(anchor)
        # 如果锚点已经处于文本末尾，则不再额外加斜杠
        if end < len(text):
            result_parts.append(text[cursor:end] + " / ")
        else:
            result_parts.append(text[cursor:end])
        cursor = end
    result_parts.append(text[cursor:])
    # 规范斜杠周围的空白，避免出现双空格
    joined = "".join(result_parts)
    joined = re.sub(r"\s*/\s*", " / ", joined)
    return joined.strip()


def normalize_for_check(s: str) -> str:
    """去掉断句斜杠并压缩空白，用于严格核对与原文 100% 一致。"""
    return re.sub(r"\s+", " ", s.replace("/", " ")).strip()


def main() -> None:
    # 1. 读取权威 JSON 题库
    raw = json.loads(SRC_JSON.read_text(encoding="utf-8"))
    passages_raw = raw["passages"]
    translations_raw = raw["translations"]

    # 基础数量与 ID 连续性断言
    assert len(passages_raw) == 50, f"朗读数量异常：{len(passages_raw)}"
    assert [p["id"] for p in passages_raw] == list(range(1, 51)), "朗读 ID 未完整覆盖 1..50"
    assert len(translations_raw) == 60, f"翻译数量异常：{len(translations_raw)}"
    assert [t["id"] for t in translations_raw] == list(range(1, 61)), "翻译 ID 未完整覆盖 1..60"

    # 2. 处理 50 篇朗读
    passages_out = []
    for p in passages_raw:
        pid = p["id"]
        text = clean_spaces(p["text"])
        # 抽离 #24 末尾的中文考纲备注，防止浏览器 TTS 读出中文
        if pid == 24 and P24_NOTE_RAW in text:
            text = clean_spaces(text.replace(P24_NOTE_RAW, ""))

        word_count = len(text.split())
        extra = PASSAGE_EXTRAS.get(pid)
        assert extra is not None, f"缺少朗读 #{pid} 的辅助数据"

        # 生成意群断句文本并做 100% 字符一致性校验
        chunks = insert_chunks(text, extra["anchors"])
        assert normalize_for_check(chunks) == text, (
            f"朗读 #{pid} 的 chunks 与原文不一致！\n原文：{text}\n还原：{normalize_for_check(chunks)}"
        )

        # 校验难词数量及正文匹配（忽略大小写）
        hard_words = extra["hardWords"]
        assert len(hard_words) >= 3, f"朗读 #{pid} 的难词少于 3 个"
        text_lower = text.lower()
        for hw in hard_words:
            assert hw["word"].lower() in text_lower, (
                f"朗读 #{pid} 难词 {hw['word']!r} 未出现在正文中！\n正文：{text}"
            )
            assert hw["ipa"].strip() and hw["meaning"].strip(), f"朗读 #{pid} 难词字段为空：{hw}"

        # 分类打标：#37-#50 为硬骨头（其中 #41-#50 当代中国，#37-#40 文化/演讲），#01-#36 为课文
        if pid >= 41:
            category = "hard"
            sub_category = "当代中国"
        elif pid >= 37:
            category = "hard"
            sub_category = "文化/演讲"
        else:
            category = "textbook"
            sub_category = "课文"

        passages_out.append({
            "id": pid,
            "topic": clean_spaces(p["topic"]),
            "source": clean_spaces(p["source"]),
            "category": category,
            "subCategory": sub_category,
            "wordCount": word_count,
            "isLong": word_count >= 69,  # ≥69 词在 30s 考试下极易超时预警
            "examNote": PASSAGE_EXAM_NOTES.get(pid, ""),
            "text": text,
            "chunks": chunks,
            "hardWords": hard_words,
        })

    # 3. 处理 60 句翻译
    translations_out = []
    for t in translations_raw:
        tid = t["id"]
        zh = clean_spaces(t["zh"])
        en = clean_spaces(t["en"])
        tts_en = en
        for old_s, new_s in TRANS_TTS_REPLACE.get(tid, []):
            tts_en = tts_en.replace(old_s, new_s)

        extra = TRANS_EXTRAS.get(tid)
        assert extra is not None, f"缺少翻译 #{tid} 的辅助数据"
        assert len(extra["triggers"]) >= 2, f"翻译 #{tid} 的 triggers 少于 2 个"
        assert extra["tip"].strip(), f"翻译 #{tid} 的 tip 为空"

        # 按“四关速通”分包打标
        if tid <= 12:
            group_code, group_label = "A", "A组 · 课内重点"
        elif tid <= 28:
            group_code, group_label = "B", "B组 · 文化名胜"
        elif tid <= 44:
            group_code, group_label = "C", "C组 · 热点古文"
        else:
            group_code, group_label = "D", "D组 · 文化理念"

        translations_out.append({
            "id": tid,
            "groupCode": group_code,
            "groupLabel": group_label,
            "sourceGroup": clean_spaces(t["group"]),
            "zh": zh,
            "en": en,
            "ttsEn": tts_en,
            "wordCount": len(en.split()),
            "triggers": extra["triggers"],
            "tip": extra["tip"],
        })

    # 4. 组装并写入 data.js（使用 window.ORAL_EXAM_DATA 全局变量避免本地 file:// fetch CORS 问题）
    payload = {
        "meta": {
            "title": "英语口语期末 30s 冲刺台",
            "passageCount": len(passages_out),
            "translationCount": len(translations_out),
            "longThreshold": 69,
            "source": "2026级大学英语（2）口语考试说明9.14.docx",
        },
        "passages": passages_out,
        "translations": translations_out,
    }

    OUT_JS.parent.mkdir(parents=True, exist_ok=True)
    header = (
        "// 自动生成文件：由 build_site.py 从 english_oral.json 清洗合并产出，请勿手工改词。\n"
        "// 挂在 window 全局对象上，确保本地双击 index.html（file://）与云端 HTTPS 均可零报错加载。\n"
    )
    js_content = header + "window.ORAL_EXAM_DATA = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n"
    OUT_JS.write_text(js_content, encoding="utf-8")

    # 5. 输出统计汇总
    long_ids = [p["id"] for p in passages_out if p["isLong"]]
    print(f"✅ 构建完成：{OUT_JS} ({OUT_JS.stat().st_size:,} 字节)")
    print(f"   朗读 {len(passages_out)} 篇 | 硬骨头 #37-#50 共 14 篇 | 超长预警(≥69词)：{long_ids}")
    print(f"   翻译 {len(translations_out)} 句 | A(12) / B(16) / C(16) / D(16)")
    print(f"   自检：全部 50 篇 chunks 还原与原文 100% 一致，全部难词/触发词校验通过！")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"❌ 构建失败：{exc}", file=sys.stderr)
        sys.exit(1)
