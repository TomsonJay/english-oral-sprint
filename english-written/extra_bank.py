# -*- coding: utf-8 -*-
r"""
英语笔试模块化母题池扩充包（v2.0 动态组卷与动态重挖空版）
新增内容：
  - Part I 听力：1 段 conv2 + 1 段 conv3 + 1 篇 pass2 + 1 篇 pass3（与现有 8 段合计 12 段 30 题）
  - Part II 选词填空：为 U1–U5 每篇真实教材 Reading 1 补充额外 2–3 个精准候选词与 2–3 个干扰词（每单元达 12–13 候选词 + 7–8 干扰词）
  - Part III 仔细阅读：新增 3 篇四级难度文章（合计 9 篇 45 题）
  - Part IV 信息匹配：新增 2 篇 A–J 十段匹配（合计 4 篇 40 题）
  - Part V 作文：补齐 U2 / U4 / U5 主题作文（合计 5 题，精准覆盖 Unit 1–Unit 5）
"""

EXTRA_LISTENING = [
    {
        "id": "ex-l-c3",
        "kind": "conv2",
        "section": "Section A · 长对话",
        "title": "Conversation · Returning a Damaged Textbook",
        "instruction": "Listen to the conversation and answer the two questions.",
        "script": [
            {"speaker": "M", "text": "Excuse me, I bought this physics textbook online yesterday, but pages 42 to 50 are completely blank."},
            {"speaker": "W", "text": "Oh, I'm really sorry about that printing error. Do you still have your student order number?"},
            {"speaker": "M", "text": "Yes, here it is on my phone. Could I exchange it for a fresh copy before my Thursday lecture?"},
            {"speaker": "W", "text": "Of course. I'll pull one from the warehouse right away and waive the delivery fee."},
        ],
        "translation": "男：不好意思，我昨天网上买了这本物理教材，但第 42 到 50 页全空白。女：抱歉出了印刷问题，还有订单号吗？男：有，在手机上。能在周四课前换一本新的吗？女：没问题，我马上从仓库调一本并免运费。",
        "questions": [
            {
                "id": "ex-l1", "num": 1,
                "stem": "What is wrong with the textbook the man bought?",
                "options": {
                    "A": "It is the wrong edition for his course.",
                    "B": "Several pages inside are completely blank.",
                    "C": "The cover was torn during shipping.",
                    "D": "It arrived two weeks late.",
                },
                "answer": "B",
                "explanation": "男方说 pages 42 to 50 are completely blank（有几页完全空白）。",
            },
            {
                "id": "ex-l2", "num": 2,
                "stem": "What does the woman offer to do for the man?",
                "options": {
                    "A": "Give him a full cash refund only.",
                    "B": "Send a replacement copy with free delivery.",
                    "C": "Ask him to photocopy the missing pages.",
                    "D": "Wait until next month for a new batch.",
                },
                "answer": "B",
                "explanation": "女方说立刻调一本新的并免运费（waive the delivery fee）。",
            },
        ],
    },
    {
        "id": "ex-l-c4",
        "kind": "conv3",
        "section": "Section A · 长对话",
        "title": "Conversation · Preparing a Bilingual Cultural Booth",
        "instruction": "Listen to the conversation and answer the three questions.",
        "script": [
            {"speaker": "W", "text": "David, our club was picked to host a tea-culture booth at Friday's international festival. Have you made the English introduction cards yet?"},
            {"speaker": "M", "text": "I drafted them last night, but some traditional tea terms sounded too stiff in English. Maybe we should keep each card under sixty words and add a clear photo."},
            {"speaker": "W", "text": "Smart idea! Short, vivid stories are far easier to remember than long historical dates. What about tasting cups?"},
            {"speaker": "M", "text": "I ordered two hundred recyclable paper cups from the campus store, and they'll arrive tomorrow noon."},
            {"speaker": "W", "text": "Great. Let's meet at four on Thursday to rehearse our two-minute welcome pitch."},
        ],
        "translation": "女：大卫，我们社团选中在周五国际文化节摆茶文化展位，英文介绍卡做好了吗？男：昨晚写了初稿，但有些传统茶术语英文读着太生硬，我想每张卡控制在 60 词内再配张清晰照片。女：好主意！简短生动的故事比堆年代好记。品茶杯呢？男：订了两百个可回收纸杯，明天中午到。女：太好了，周四四点碰头彩排两分钟迎宾介绍。",
        "questions": [
            {
                "id": "ex-l3", "num": 3,
                "stem": "What issue did David notice in his first draft of the English cards?",
                "options": {
                    "A": "The font was too small to read outdoors.",
                    "B": "Some traditional tea terms sounded too stiff.",
                    "C": "He accidentally translated them into French.",
                    "D": "The photos were blurry and dark.",
                },
                "answer": "B",
                "explanation": "大卫提到 some traditional tea terms sounded too stiff in English（读起来太生硬）。",
            },
            {
                "id": "ex-l4", "num": 4,
                "stem": "How many recyclable paper cups did David order?",
                "options": {
                    "A": "Fifty.", "B": "One hundred.", "C": "Two hundred.", "D": "Five hundred.",
                },
                "answer": "C",
                "explanation": "原文数字明确为 two hundred recyclable paper cups。",
            },
            {
                "id": "ex-l5", "num": 5,
                "stem": "When will the two speakers rehearse their welcome pitch?",
                "options": {
                    "A": "Tomorrow at noon.",
                    "B": "Thursday at four o'clock.",
                    "C": "Friday morning at eight.",
                    "D": "Next Monday evening.",
                },
                "answer": "B",
                "explanation": "女方说 Let's meet at four on Thursday to rehearse。",
            },
        ],
    },
    {
        "id": "ex-l-p3",
        "kind": "pass2",
        "section": "Section B · 短文理解",
        "title": "Passage · Night Owls and Campus Morning Classes",
        "instruction": "Listen to the passage and answer the two questions.",
        "script": [
            {"speaker": "Narrator", "text": "People often joke that lazy students simply hate waking up for eight a.m. lectures. Sleep researchers, however, point out that biological clocks naturally shift slightly later during late teenage and early college years. When students fight that rhythm by pulling late nights with bright phone screens and waking at dawn, reaction speed and memory consolidation both drop. Rather than relying only on extra cups of coffee, experts recommend dimming room lights an hour before bed and getting fifteen minutes of natural morning sunlight to gently reset the internal clock."},
        ],
        "translation": "人们常开玩笑说懒学生只是讨厌八点早课。但睡眠研究者指出，青少年晚期至大学阶段生物钟本身会略微后移。若熬夜盯亮屏又早起，反应速度与记忆巩固都会下降。专家建议与其光靠多喝咖啡，不如睡前一小时调暗灯光，早晨晒十五分钟自然阳光，温和校准生物钟。",
        "questions": [
            {
                "id": "ex-l6", "num": 6,
                "stem": "What happens to many students' biological clocks during early college years?",
                "options": {
                    "A": "They naturally shift slightly later.",
                    "B": "They stop responding to daylight forever.",
                    "C": "They cut the need for sleep in half.",
                    "D": "They make coffee completely ineffective.",
                },
                "answer": "A",
                "explanation": "原文明确说 biological clocks naturally shift slightly later。",
            },
            {
                "id": "ex-l7", "num": 7,
                "stem": "Which morning habit do experts recommend to reset the clock?",
                "options": {
                    "A": "Drinking three iced coffees before breakfast.",
                    "B": "Getting fifteen minutes of natural sunlight.",
                    "C": "Wearing sunglasses indoors all morning.",
                    "D": "Checking bright phone screens right after midnight.",
                },
                "answer": "B",
                "explanation": "末句建议 getting fifteen minutes of natural morning sunlight。",
            },
        ],
    },
    {
        "id": "ex-l-p4",
        "kind": "pass3",
        "section": "Section B · 短文理解",
        "title": "Passage · How Repair Cafés Fight Throwaway Culture",
        "instruction": "Listen to the passage and answer the three questions.",
        "script": [
            {"speaker": "Narrator", "text": "When a toaster stops heating or a lamp switch loosens, most modern buyers toss it into the trash and order a replacement online the same night. To slow down that throwaway habit, volunteer groups across Europe and Asia have launched neighborhood 'repair cafés.' Once a month, retired engineers, young makers, and curious neighbors gather in a community hall with screwdrivers, sewing kits, and free tea. Visitors do not simply drop off broken items and leave; they sit beside a volunteer and learn how to fix the fault themselves. Beyond cutting electronic waste, repair cafés turn frustration into pride and reconnect people who rarely spoke on their own street."},
        ],
        "translation": "当烤面包机不加热或台灯开关松动时，多数人习惯当晚扔掉重买。为扭转这种“即用即扔”文化，多地志愿者办起了社区“修理咖啡馆”。每月一次，退休工程师、年轻创客与邻居带着螺丝刀、针线包和免费茶水齐聚大厅。来访者不是放下东西就走，而是坐在志愿者旁亲手学修。除了减少电子垃圾，它还把沮丧变成自豪，让平日少有交集的邻里重新熟络起来。",
        "questions": [
            {
                "id": "ex-l8", "num": 8,
                "stem": "How often do neighborhood repair cafés typically hold gatherings?",
                "options": {
                    "A": "Every morning.", "B": "Once a week.", "C": "Once a month.", "D": "Once a year.",
                },
                "answer": "C",
                "explanation": "原文明确提到 Once a month（每月一次）。",
            },
            {
                "id": "ex-l9", "num": 9,
                "stem": "What makes a repair café different from a regular repair shop?",
                "options": {
                    "A": "Visitors sit with volunteers and learn to repair items themselves.",
                    "B": "Only brand-new laptops are accepted for upgrades.",
                    "C": "Customers drop off items and pick them up a month later.",
                    "D": "Visitors must pay double the price of a new item.",
                },
                "answer": "A",
                "explanation": "原文说 they sit beside a volunteer and learn how to fix the fault themselves。",
            },
            {
                "id": "ex-l10", "num": 10,
                "stem": "What social benefit is highlighted at the end of the passage?",
                "options": {
                    "A": "It lowers apartment rent across the city.",
                    "B": "It reconnects neighbors who rarely talked before.",
                    "C": "It replaces all online shopping websites.",
                    "D": "It trains professional airplane pilots.",
                },
                "answer": "B",
                "explanation": "最后指出 reconnect people who rarely spoke on their own street（重新连接少有交流的邻里）。",
            },
        ],
    },
]

# 为 U1–U5 真实教材选词填空每篇补充 2–3 个候选考点词 + 2–3 个干扰词（实现每次动态随机重挖 10 空！）
EXTRA_CLOZE_CANDIDATES = {
    "bank-u1": {
        "candidates": [
            ("increasingly", "adv.", "越来越多地", "副词修饰形容词 convinced，feel increasingly convinced 意为“越来越确信”。"),
            ("achievements", "n.", "成就", "与 development 并列，China's great development and achievements。"),
            ("consecutive", "adj.", "连续的", "nine consecutive years 意为“连续九年保持势头”。"),
        ],
        "distractors": [
            ("rarely", "adv.", "很少地"),
            ("failures", "n.", "失败"),
            ("scattered", "adj.", "分散的"),
        ],
    },
    "bank-u2": {
        "candidates": [
            ("defeats", "v.", "挫败，违背", "defeats the whole purpose of queuing 固定表达，意为“违背排队的初衷”。"),
            ("decade", "n.", "十年", "for over a decade 意为“十多年以来”。"),
            ("endangering", "v.-ing", "危及", "without endangering your life 介词后接动名词，意为“不危及生命”。"),
        ],
        "distractors": [
            ("supports", "v.", "支持"),
            ("moment", "n.", "片刻"),
            ("protecting", "v.-ing", "保护"),
        ],
    },
    "bank-u3": {
        "candidates": [
            ("encourage", "v.", "鼓励", "you encourage me to go past... 固定搭配 encourage sb. to do sth.。"),
            ("weaknesses", "n.", "弱点", "与后文 celebrations、highs and lows 并列。"),
            ("admit", "v.", "承认", "scares me to admit 意为“虽害怕承认但时间终将耗尽”。"),
        ],
        "distractors": [
            ("forbid", "v.", "禁止"),
            ("shortcuts", "n.", "捷径"),
            ("ignore", "v.", "忽视"),
        ],
    },
    "bank-u4": {
        "candidates": [
            ("nutritious", "adj.", "营养丰富的", "与 ripe 并列修饰 fruits，指采摘成熟营养的果子。"),
            ("complete", "adj.", "完全的", "isn't a complete myth 意为“并非完全是无稽之谈”。"),
            ("unnecessary", "adj.", "不必要的", "impulse to buy unnecessary material goods，理性消费主题高频词。"),
        ],
        "distractors": [
            ("poisonous", "adj.", "有毒的"),
            ("partial", "adj.", "部分的"),
            ("urgent", "adj.", "紧迫的"),
        ],
    },
    "bank-u5": {
        "candidates": [
            ("insight", "n.", "洞察，深刻理解", "an insight towards the future 意为“对未来的洞察力”。"),
            ("emotional", "adj.", "情感的", "emotional language 指“表达情感的语言”。"),
            ("mental", "adj.", "心理的，精神的", "mental health 为核心主题词“心理健康”。"),
        ],
        "distractors": [
            ("barrier", "n.", "障碍"),
            ("mechanical", "adj.", "机械的"),
            ("physical", "adj.", "身体的"),
        ],
    },
}

EXTRA_READING = [
    {
        "id": "ex-r1",
        "title": "Passage · Sleep Debt: Why Cramming All Night Backfires",
        "sourceTag": "课外四级难度 · 健康与学习",
        "paragraphs": [
            "Every finals week follows a familiar campus script: library lights burn past midnight, energy drinks stack beside laptops, and students promise to 'catch up on sleep after the exam.' Yet neuroscience research shows that pulling all-nighters often hurts the very grades students are trying to protect.",
            "During sleep, the brain does far more than rest passively. In deep slow-wave sleep, newly learned facts—formulas, vocabulary, and historical timelines—are transferred from temporary storage into steadier long-term memory. Later cycles of REM sleep weave isolated concepts together, sharpening creative problem-solving. Skipping those hours leaves knowledge fragile, like saving a document without clicking confirm.",
            "Even one night of severe sleep loss quietly impairs prefrontal-cortex judgment. Sleep-deprived test-takers read questions more carelessly, overlook simple negative words like 'except' or 'NOT,' and overestimate how accurately they answered. Worse still, sleeping twelve hours on Sunday cannot immediately erase five consecutive short nights—the mental fatigue known as sleep debt lingers for days.",
            "High-performing learners therefore treat sleep as part of exam prep rather than wasted time. Reviewing tough notes briefly before bed, stopping caffeine after mid-afternoon, and protecting a consistent seven-to-eight-hour window outperform frantic midnight cramming almost every single time.",
        ],
        "questions": [
            {"id": "ex-r1-q1", "num": 1, "stem": "What important task occurs during deep slow-wave sleep?", "options": {"A": "New facts move from temporary to long-term memory.", "B": "The brain erases all language skills learned that week.", "C": "Energy drinks are produced naturally.", "D": "Reading speed doubles automatically."}, "answer": "A", "explanation": "第二段明确说明深睡眠会把新学知识转移到更稳固的长时记忆中。"},
            {"id": "ex-r1-q2", "num": 2, "stem": "How does severe sleep loss affect students during an exam?", "options": {"A": "It makes them read negative words extra carefully.", "B": "It causes careless reading and overconfidence.", "C": "It completely eliminates test anxiety.", "D": "It improves memory recall by half."}, "answer": "B", "explanation": "第三段：read questions more carelessly... and overestimate how accurately they answered。"},
            {"id": "ex-r1-q3", "num": 3, "stem": "What does the passage say about sleeping 12 hours on Sunday?", "options": {"A": "It immediately cures a whole week of late nights.", "B": "It cannot instantly wipe out built-up sleep debt.", "C": "It permanently resets the prefrontal cortex.", "D": "It guarantees full marks on Monday."}, "answer": "B", "explanation": "第三段末：cannot immediately erase five consecutive short nights。"},
            {"id": "ex-r1-q4", "num": 4, "stem": "Which habit is recommended by the author?", "options": {"A": "Drinking strong coffee right before bedtime.", "B": "Cutting caffeine after mid-afternoon and keeping regular sleep.", "C": "Studying strictly from 2 a.m. to 6 a.m.", "D": "Replacing notes with energy drinks."}, "answer": "B", "explanation": "末段建议午后停咖啡因、睡前简短复习并保持 7–8 小时规律睡眠。"},
            {"id": "ex-r1-q5", "num": 5, "stem": "What is the main idea of the passage?", "options": {"A": "Libraries should close at noon permanently.", "B": "Consistent sleep supports learning far better than all-night cramming.", "C": "REM sleep is useless for science majors.", "D": "Laptops cause all exam stress."}, "answer": "B", "explanation": "主旨：规律睡眠比通宵突击更能巩固记忆和考试发挥。"},
        ],
    },
    {
        "id": "ex-r2",
        "title": "Passage · Open-Source Communities: How Strangers Build Great Software",
        "sourceTag": "课外四级难度 · 科技与协作",
        "paragraphs": [
            "Behind almost every modern website, phone app, and scientific laboratory tool lies a surprising force: open-source software written collectively by strangers who may never meet in person. Instead of locking code behind company walls, open-source projects invite anyone to inspect, test, improve, and share it openly.",
            "Skeptics once wondered why skilled programmers would donate precious evening hours without a direct paycheck. The answers turn out to be richly human. Contributors learn rapidly by reading real-world architecture, build public reputations that open career doors, and solve nagging bugs affecting their own daily work. When one developer improves a tool for herself, thousands of others benefit the very next morning.",
            "Collaboration at global scale does not survive on goodwill alone; clear rules keep chaos at bay. Successful projects rely on patient code reviews, welcoming beginner guides, and written records explaining why a design choice was made. Without respectful communication, even brilliant technical talent can split a community into bitter arguments.",
            "Beyond programming, the open-source spirit offers a hopeful lesson for modern learning: knowledge often grows fastest when shared transparently rather than hoarded nervously. Whether studying calculus, polishing English essays, or debugging C pointers, teaching one idea publicly clarifies our own thinking twice over.",
        ],
        "questions": [
            {"id": "ex-r2-q1", "num": 1, "stem": "What defines open-source software according to Paragraph 1?", "options": {"A": "It can only run inside government buildings.", "B": "Its code is open for anyone to inspect, improve, and share.", "C": "It forbids strangers from reporting bugs.", "D": "It is deleted every Friday night."}, "answer": "B", "explanation": "首段明确说明 invite anyone to inspect, test, improve, and share it openly。"},
            {"id": "ex-r2-q2", "num": 2, "stem": "Which reason is NOT listed for why programmers contribute?", "options": {"A": "Learning from real-world code.", "B": "Building a visible career reputation.", "C": "Fixing bugs that bother their own work.", "D": "Receiving guaranteed lifetime pensions."}, "answer": "D", "explanation": "第二段列举了学习、声誉和修复自身痛点；未提终身养老金。"},
            {"id": "ex-r2-q3", "num": 3, "stem": "What prevents large open-source communities from falling into chaos?", "options": {"A": "Clear rules, patient reviews, and respectful communication.", "B": "Hiding all design decisions permanently.", "C": "Banning beginners from reading documentation.", "D": "Working alone without ever sharing edits."}, "answer": "A", "explanation": "第三段：patient code reviews, welcoming beginner guides, written records, respectful communication。"},
            {"id": "ex-r2-q4", "num": 4, "stem": "What lesson does the final paragraph apply to students?", "options": {"A": "Never help classmates with difficult subjects.", "B": "Sharing and explaining knowledge deepens your own mastery.", "C": "Drop all courses except software engineering.", "D": "Hoarding notes guarantees higher scholarships."}, "answer": "B", "explanation": "末段强调透明分享、教别人的同时让自己想得更清楚。"},
            {"id": "ex-r2-q5", "num": 5, "stem": "The author's attitude toward open-source collaboration is ______.", "options": {"A": "admiring", "B": "dismissive", "C": "suspicious", "D": "hostile"}, "answer": "A", "explanation": "全文充满积极赞赏（surprising force, richly human, hopeful lesson）。"},
        ],
    },
    {
        "id": "ex-r3",
        "title": "Passage · The Quiet Link Between Meal Timing and Afternoon Focus",
        "sourceTag": "课外四级难度 · 饮食与效率",
        "paragraphs": [
            "Every afternoon around two o'clock, lecture halls across campuses grow noticeably drowsy. Many students blame boring slides or thick winter air, yet nutritionists often point to a far simpler trigger sitting right inside the lunchbox: the sharp energy rollercoaster caused by rushed, sugar-heavy meals.",
            "When lunch consists mainly of refined white noodles, sweet milk tea, and little protein or fiber, blood sugar shoots upward rapidly and then crashes ninety minutes later. That sudden dip leaves the brain foggy, irritable, and oddly eager for another sugary snack—keeping focus hostage throughout the entire afternoon lab.",
            "By contrast, steady fuel comes from combining colorful vegetables, lean protein such as eggs or tofu, and slower-digesting whole grains. Eating calmly without scrolling social media also gives the stomach time to signal fullness, preventing the sluggish feeling that follows overeating in ten rushed minutes.",
            "Improving daily concentration rarely requires expensive supplements or strict fad diets. Simply adding one serving of greens, swapping sweet drinks for warm water twice a week, and walking ten minutes after lunch can noticeably lift afternoon alertness—one ordinary plate at a time.",
        ],
        "questions": [
            {"id": "ex-r3-q1", "num": 1, "stem": "What often triggers the 2 p.m. drowsiness described in Paragraph 1?", "options": {"A": "Sudden shifts in lunch-induced blood sugar.", "B": "Open windows letting in cool breeze.", "C": "Too many morning walks outside.", "D": "Drinking warm water before noon."}, "answer": "A", "explanation": "首二段共同说明匆忙且高糖高精制碳水的午餐带来血糖过山车。"},
            {"id": "ex-r3-q2", "num": 2, "stem": "How does a heavy sugar-and-noodle lunch affect the brain 90 minutes later?", "options": {"A": "It sharpens memory for four straight hours.", "B": "It causes a sharp dip, fogginess, and cravings for more sugar.", "C": "It lowers body temperature dangerously.", "D": "It makes students run twice as fast."}, "answer": "B", "explanation": "第二段明确指出 leaves the brain foggy, irritable, and oddly eager for another sugary snack。"},
            {"id": "ex-r3-q3", "num": 3, "stem": "Why does eating calmly without scrolling help?", "options": {"A": "It allows time for fullness signals and prevents overeating.", "B": "It saves money on phone data plans.", "C": "It doubles the calorie count of tofu.", "D": "It eliminates the need for vegetables."}, "answer": "A", "explanation": "第三段：gives the stomach time to signal fullness, preventing... overeating。"},
            {"id": "ex-r3-q4", "num": 4, "stem": "Which practical tip is suggested in Paragraph 4?", "options": {"A": "Buy expensive nutrition supplements daily.", "B": "Skip lunch completely before labs.", "C": "Add greens and take a ten-minute post-lunch walk.", "D": "Follow an extreme liquid-only diet."}, "answer": "C", "explanation": "末段：adding one serving of greens... and walking ten minutes after lunch。"},
            {"id": "ex-r3-q5", "num": 5, "stem": "What is the best title for this passage?", "options": {"A": "Winter Ventilation in Lecture Halls", "B": "How Smart Lunch Choices Power Afternoon Focus", "C": "The History of Sweet Milk Tea", "D": "Why Supplements Beat Regular Food"}, "answer": "B", "explanation": "全文探讨合理午餐搭配如何稳住血糖与下午专注力。"},
        ],
    },
]

EXTRA_MATCHING = [
    {
        "id": "ex-m1",
        "title": "Micro-Innovation and Craftsmanship Among Young Makers",
        "sourceTag": "按《读译写教程（中级）》U1–U4 题型仿写训练（10 段匹配）",
        "instruction": "Read the passage with paragraphs A–J. Match each statement (1–10) to the paragraph containing the exact idea. Each letter may be used more than once.",
        "paragraphs": [
            {"key": "A", "text": "When people picture innovation, they often imagine rocket launches or billion-dollar startups. Yet most meaningful breakthroughs begin much closer to home—inside modest dorm workshops, community clinics, or quiet labs where a young maker refuses to accept a small daily inconvenience."},
            {"key": "B", "text": "Craftsmanship is frequently misunderstood as stubborn nostalgia for old tools. In reality, modern artisans blend patient attention to detail with smart digital equipment, using 3D printers or micro-sensors while keeping the human user firmly in mind."},
            {"key": "C", "text": "One engineering undergraduate noticed her grandmother struggling to twist tight jar lids and read tiny medicine labels. Rather than launching an ambitious patent race, she spent two weekends designing an inexpensive silicone grip and a magnifying clip that solved the problem immediately."},
            {"key": "D", "text": "Testing prototypes early separates helpful inventions from fragile fantasies. Ideas that look flawless on a computer screen often bend, jam, or confuse real users within five seconds. Gathering honest feedback on ugly cardboard versions saves months of wasted spending."},
            {"key": "E", "text": "Failure plays an underrated educational role inside maker spaces. Every melted wire or miscalculated angle narrows down what truly works. Students who treat mistakes as data points rather than personal embarrassment improve dramatically faster than perfectionists afraid to start."},
            {"key": "F", "text": "Cross-disciplinary teams spark the sharpest practical solutions. Programmers understand efficiency, industrial designers care about comfort, and sociology majors ask whether communities actually trust a new device. Bringing those viewpoints together early prevents clever tools from missing real needs."},
            {"key": "G", "text": "Documentation turns a one-person success into shared progress. When makers upload clear wiring diagrams, simple bills of materials, and honest troubleshooting logs, a student club three provinces away can reproduce and adapt the design over a single weekend."},
            {"key": "H", "text": "Sustainability increasingly guides responsible design. Repairable hinges, modular batteries, and locally recycled plastics extend a product's useful life—quietly challenging the throwaway cycle that fills landfills every semester."},
            {"key": "I", "text": "Recognition matters too, though not only through grand trophies. Small campus showcases where freshmen demonstrate rough prototypes encourage shy peers to believe that building things is not reserved for geniuses in distant headquarters."},
            {"key": "J", "text": "Ultimately, micro-innovation trains a lifelong habit of caring observation. Once students learn to look closely at who gets left out by ordinary objects—a steep step, a confusing sign, an uncomfortable chair—every hallway becomes an invitation to make daily life a little kinder."},
        ],
        "items": [
            {"id": "ex-m1-1", "num": 1, "answer": "C", "statement": "A student built a simple grip and clip to help her grandmother with daily tasks.", "explanation": "对应 C 段：twist tight jar lids and read tiny medicine labels。"},
            {"id": "ex-m1-2", "num": 2, "answer": "D", "statement": "Testing rough cardboard models early prevents costly mistakes later.", "explanation": "对应 D 段：Gathering honest feedback on ugly cardboard versions saves months of wasted spending。"},
            {"id": "ex-m1-3", "num": 3, "answer": "F", "statement": "Mixing programmers, designers, and sociology majors yields better real-world tools.", "explanation": "对应 F 段：Cross-disciplinary teams spark the sharpest practical solutions。"},
            {"id": "ex-m1-4", "num": 4, "answer": "G", "statement": "Publishing clear logs and diagrams lets distant clubs replicate a project quickly.", "explanation": "对应 G 段：student club three provinces away can reproduce and adapt the design。"},
            {"id": "ex-m1-5", "num": 5, "answer": "E", "statement": "Treating technical setbacks as data helps learners improve faster than avoiding risks.", "explanation": "对应 E 段：treat mistakes as data points rather than personal embarrassment。"},
            {"id": "ex-m1-6", "num": 6, "answer": "B", "statement": "Today's craftsmanship pairs patience with digital tools rather than rejecting technology.", "explanation": "对应 B 段：blend patient attention to detail with smart digital equipment。"},
            {"id": "ex-m1-7", "num": 7, "answer": "H", "statement": "Modular parts and recycled materials push back against throwaway consumption.", "explanation": "对应 H 段：Repairable hinges, modular batteries, and locally recycled plastics。"},
            {"id": "ex-m1-8", "num": 8, "answer": "I", "statement": "Informal campus demos help hesitant freshmen feel capable of creating things.", "explanation": "对应 I 段：encourage shy peers to believe that building things is not reserved for geniuses。"},
            {"id": "ex-m1-9", "num": 9, "answer": "A", "statement": "Significant innovations often start from noticing tiny everyday annoyances.", "explanation": "对应 A 段：refuses to accept a small daily inconvenience。"},
            {"id": "ex-m1-10", "num": 10, "answer": "J", "statement": "Noticing who ordinary designs overlook turns every place into a chance to improve life.", "explanation": "对应 J 段：who gets left out by ordinary objects... invitation to make daily life a little kinder。"},
        ],
        "scorePerItem": 1.5,
        "totalScore": 15,
    },
    {
        "id": "ex-m2",
        "title": "Reviving Old Neighborhoods Without Losing City Memory",
        "sourceTag": "按《读译写教程（中级）》U1–U4 题型仿写训练（10 段匹配）",
        "instruction": "Read the passage with paragraphs A–J. Match each statement (1–10) to the paragraph containing the exact idea. Each letter may be used more than once.",
        "paragraphs": [
            {"key": "A", "text": "Across rapidly growing cities, planners face a delicate choice whenever historic lanes show their age. Flattening everything for glass towers brings short-term neatness, yet erasing brick walls and shady courtyards also strips away the memories that give a city its soul."},
            {"key": "B", "text": "Progressive renovation prefers 'gentle surgery' over demolition. Crews reinforce aging timber frames, hide messy overhead wires underground, and install quiet modern plumbing while keeping carved doorways and traditional rooflines intact."},
            {"key": "C", "text": "Keeping longtime residents in place matters just as much as preserving pretty bricks. If upgraded alleys suddenly push rents sky-high, familiar barbers, cobblers, and neighborhood grandmothers vanish—leaving behind an empty movie set designed purely for tourists."},
            {"key": "D", "text": "Adaptive reuse breathes fresh life into forgotten buildings. An abandoned cotton warehouse can transform into a sunlit community theater, while a quiet former post office finds a second career as a neighborhood bookstore and evening reading room."},
            {"key": "E", "text": "Walkability anchors the appeal of classic streets. Narrow shaded lanes naturally slow cars down, inviting elderly shoppers to chat beside vegetable stalls and children to walk safely home from school without crossing six noisy highway lanes."},
            {"key": "F", "text": "Soundscapes shape belonging in subtle ways. Beyond visual landmarks, the clang of a bike bell, sizzling breakfast pans, and soft evening operas tell locals they are truly home—details rarely captured on glossy architectural blueprints."},
            {"key": "G", "text": "Public consultation prevents top-down blunders. When designers actually ask residents where rain puddles collect or where grandparents prefer to sit in winter sun, renovation budgets solve everyday pain points instead of funding unused sculptures."},
            {"key": "H", "text": "Balancing tourism with daily privacy requires gentle boundaries. Posting clear visiting hours, limiting loud megaphones, and tucking visitor cafés slightly apart from quiet residential doors let curiosity and comfort coexist peacefully."},
            {"key": "I", "text": "Local storytelling enriches heritage beyond plaque dates. QR-code audio walks recorded by retired factory workers and old teachers turn silent brick corners into warm, living history lessons for visiting students."},
            {"key": "J", "text": "At its finest, urban renewal treats heritage not as a dusty museum frozen in glass, but as a living stage where grandparents' memories and young people's future ambitions shake hands every morning."},
        ],
        "items": [
            {"id": "ex-m2-1", "num": 1, "answer": "B", "statement": "Careful upgrades modernize wiring and pipes while protecting original roofs and doors.", "explanation": "对应 B 段：install quiet modern plumbing while keeping carved doorways and traditional rooflines intact。"},
            {"id": "ex-m2-2", "num": 2, "answer": "C", "statement": "Rising rents can drive out locals and turn historic lanes into lifeless tourist sets.", "explanation": "对应 C 段：leaving behind an empty movie set designed purely for tourists。"},
            {"id": "ex-m2-3", "num": 3, "answer": "D", "statement": "Old warehouses and post offices can be creatively converted into theaters or bookstores.", "explanation": "对应 D 段：abandoned cotton warehouse... community theater; former post office... bookstore。"},
            {"id": "ex-m2-4", "num": 4, "answer": "G", "statement": "Asking residents about real problems like puddles beats building decorative statues.", "explanation": "对应 G 段：ask residents where rain puddles collect... instead of funding unused sculptures。"},
            {"id": "ex-m2-5", "num": 5, "answer": "F", "statement": "Everyday sounds like bike bells and sizzling pans deepen a resident's sense of home.", "explanation": "对应 F 段：clang of a bike bell, sizzling breakfast pans, and soft evening operas。"},
            {"id": "ex-m2-6", "num": 6, "answer": "H", "statement": "Simple noise rules and separate café areas protect residents' privacy from tour crowds.", "explanation": "对应 H 段：limiting loud megaphones, and tucking visitor cafés slightly apart。"},
            {"id": "ex-m2-7", "num": 7, "answer": "I", "statement": "Audio guides narrated by elders bring local brick corners vividly to life.", "explanation": "对应 I 段：QR-code audio walks recorded by retired factory workers and old teachers。"},
            {"id": "ex-m2-8", "num": 8, "answer": "E", "statement": "Narrow shaded lanes slow vehicles and create safe spaces for walking and chatting.", "explanation": "对应 E 段：naturally slow cars down, inviting elderly shoppers to chat... walk safely home。"},
            {"id": "ex-m2-9", "num": 9, "answer": "A", "statement": "Demolishing old streets for glass towers erases the memories that give a city character.", "explanation": "对应 A 段：strips away the memories that give a city its soul。"},
            {"id": "ex-m2-10", "num": 10, "answer": "J", "statement": "Successful renewal joins past memories with the needs of younger generations.", "explanation": "对应 J 段：grandparents' memories and young people's future ambitions shake hands。"},
        ],
        "scorePerItem": 1.5,
        "totalScore": 15,
    },
]

EXTRA_WRITING = [
    {
        "id": "ex-w-u2",
        "title": "Part V · Writing（15 分，建议 120–180 词）",
        "unitTag": "关联 Unit 2 · 跨文化旅行与包容",
        "prompt": "Directions: Write a short essay (120–180 words) on “What Traveling to an Unfamiliar Place Teaches Us”. Cover:\n1. Give an example of a surprising cultural difference you know or experienced;\n2. Explain why encountering unfamiliar habits excites curiosity and growth;\n3. Suggest how travelers should show respect toward local cultures.",
        "minWords": 120, "maxWords": 180,
        "rubric": [
            {"name": "内容切题与要点完整", "max": 4, "desc": "覆盖文化差异实例、旅行成长意义、尊重建议"},
            {"name": "结构清晰与衔接自然", "max": 4, "desc": "三段式结构完整，过渡自然"},
            {"name": "词汇丰富与句式多样", "max": 4, "desc": "活用 unfamiliar、childlike wonder、be aware of、respect 等表达"},
            {"name": "语法拼写与词数规范", "max": 3, "desc": "无明显语法拼写错误，120–180 词"},
        ],
        "sampleEssay": "Stepping into an unfamiliar country often reminds us that our daily habits are not the only way to live. As travel writers playfully observe, queuing styles or even how people hold a fork can suddenly feel delightfully strange when we cross a border.\n\nEncountering such differences does far more than create funny stories. It wakes up a childlike sense of wonder and pushes us to question assumptions we rarely notice at home. Trying to read new signs, navigate local buses, and chat patiently with shopkeepers builds both confidence and humility.\n\nTo make every journey meaningful, travelers should approach local customs with open eyes rather than quick judgment. Observing quietly, learning a few polite greetings, and asking respectful questions turn potential misunderstandings into genuine warmth. After all, the richest souvenir we carry home from traveling is not a crowded photo album, but a broader and kinder view of the world.",
        "keyPhrases": [
            "cross a border（跨越边界/国界）",
            "a childlike sense of wonder（孩童般的好奇心）",
            "approach local customs with open eyes（以开放的眼光看待当地风俗）",
            "a broader and kinder view of the world（更宽广、更包容的世界观）",
        ],
    },
    {
        "id": "ex-w-u4",
        "title": "Part V · Writing（15 分，建议 120–180 词）",
        "unitTag": "关联 Unit 4 · 习惯与理性消费",
        "prompt": "Directions: Write a short essay (120–180 words) on “How College Students Can Shop More Sensibly”. Cover:\n1. Describe common impulse-buying situations on campus;\n2. Analyze why digital payments or marketing tempt people to overspend;\n3. Offer two practical strategies for aligning purchases with real needs.",
        "minWords": 120, "maxWords": 180,
        "rubric": [
            {"name": "内容切题与要点完整", "max": 4, "desc": "覆盖冲动消费现象、成因分析及 2 条理性建议"},
            {"name": "结构清晰与衔接自然", "max": 4, "desc": "逻辑递进清晰，衔接词运用恰当"},
            {"name": "词汇丰富与句式多样", "max": 4, "desc": "活用 impulse、overcome、sensible、in line with our needs 等"},
            {"name": "语法拼写与词数规范", "max": 3, "desc": "表达准确，词数 120–180 词"},
        ],
        "sampleEssay": "During shopping festivals, many college students find their dorm rooms piled with clothes they rarely wear and snacks they quickly forget. Although shopping itself is enjoyable, unchecked impulse buying can quietly strain monthly budgets.\n\nBehind this habit lie both psychology and technology. Flash discounts create artificial urgency, while one-tap mobile payments remove the hesitation of handing over physical cash. Once we become aware of these hidden triggers, however, it becomes much easier to regain control and overcome unnecessary spending.\n\nTo shop in a more sensible way, students can practice two simple habits. First, wait forty-eight hours before purchasing any non-essential item above fifty yuan; most fleeting desires fade naturally after a short pause. Second, keep a brief monthly budget review to cancel unused subscriptions. By bringing our buying more in line with our real needs than passing desires, we save both money and peace of mind.",
        "keyPhrases": [
            "strain monthly budgets（让月度预算吃紧）",
            "become aware of hidden triggers（意识到隐藏诱因）",
            "overcome unnecessary spending（克服不必要消费）",
            "bring buying in line with real needs（让消费贴合真实需求）",
        ],
    },
    {
        "id": "ex-w-u5",
        "title": "Part V · Writing（15 分，建议 120–180 词）",
        "unitTag": "关联 Unit 5 · 故事与阅读疗愈",
        "prompt": "Directions: Write a short essay (120–180 words) on “How Good Stories Help Us Understand Ourselves”. Cover:\n1. Explain why stories remain powerful even in the age of short videos;\n2. Describe how reading helps improve emotional awareness or mental health;\n3. Share how you plan to keep reading in your busy college schedule.",
        "minWords": 120, "maxWords": 180,
        "rubric": [
            {"name": "内容切题与要点完整", "max": 4, "desc": "覆盖故事价值、心理与情感益处及个人阅读计划"},
            {"name": "结构清晰与衔接自然", "max": 4, "desc": "层次清晰，段间呼应自然"},
            {"name": "词汇丰富与句式多样", "max": 4, "desc": "活用 interior world、mental health、calming effect 等表达"},
            {"name": "语法拼写与词数规范", "max": 3, "desc": "语言流畅无硬伤，120–180 词"},
        ],
        "sampleEssay": "In an era flooded with thirty-second clips, thoughtful stories might seem old-fashioned at first glance. Yet stories endure because they remind us what it is to be human, offering both a context for the past and insight into our own feelings.\n\nParadoxically, when we open a meaningful book hoping to escape stress, the best stories gently guide us deeper into our interior worlds. Putting complex emotions into clear words gives readers a calming effect and steadily improves mental health. Choosing when to begin, pause, or stay inside a book also restores a healthy sense of control during busy exam seasons.\n\nTo keep this gift alive, I plan to place a paper novel on my desk instead of my phone before sleep, reading quietly for twenty minutes each night. Even small pockets of deep reading help us reflect consciously and live our own stories more fully.",
        "keyPhrases": [
            "remind us what it is to be human（提醒我们人之为人）",
            "interior worlds（内心世界）",
            "provide a calming effect（带来平静效果）",
            "reflect consciously（有意识地反思）",
        ],
    },
]
