# 期末备考双科冲刺台（英语口语 & C 语言模拟考试）

纯静态、移动优先、零外部 CDN 依赖的双科期末备考云端站，直接部署在 **GitHub Pages**，打开即用，进度自动保存在当前浏览器 `localStorage`。

## 线上访问地址

- **总站导航门户**：`https://tomsonjay.github.io/english-oral-sprint/`
- **英语口语期末 30s 冲刺台**：`https://tomsonjay.github.io/english-oral-sprint/english/`
- **C 语言程序设计模拟考试 / 自由练习**：`https://tomsonjay.github.io/english-oral-sprint/c-exam/`

## 站点模块

### 1. 英语口语期末 30s 冲刺台（`english/`）
- 覆盖全部 **50 篇朗读语篇** 与 **60 句中译英**（总览路线图、硬骨头/超长预警筛选、意群断句与音标辅助、美音/英音 TTS 跟读、30s 倒计时与本地录音回放）。
- 支持浅色暖纸 / 深夜护眼模式、一键导出/导入进度 JSON（本地键 `oral_sprint_v1`）。

### 2. C 语言程序设计模拟考试（`c-exam/`）
- **双模式切换**：
  - **模拟考试模式**：随机抽 **10** 题、答对 **8** 题满分（100 分，A/B/C/D 评级）、**120 分钟（2 小时）**倒计时、随时可提前交卷。
  - **自由练习模式**：按已勾选范围全出、不限时、不评等级。
- **全库 367 题 · 3255 个测试点（按需懒加载）**：
  - 支持 `低 / 中 / 高` 难度徽章与原生 `<dialog>` 自定义题库筛选弹窗（按题号/标题搜索、难度/期次/状态过滤与批量预设，保存在 `cexam_cloud_excluded_ids`）。
  - 支持多样例展示与无障碍一键复制、离线题面图片、代码草稿持久化、提交记录表以及 **UTF-8-SIG + CRLF 对齐格式 `.txt` 成绩单下载**。
- **浏览器内真 C 编译判题（零后端、无需 COOP/COEP / SharedArrayBuffer）**：
  - 自托管 `@yowasp/clang`（LLVM/Clang 22 + LLD + musl `wasi-libc`）WebAssembly 编译内核，压缩分片总计约 **22.4 MB**（单文件均 ≤ 11 MB）。
  - 首次加载后自动写入浏览器 Cache API，之后刷新或 `TLE` 死循环强杀重建 Worker 均秒级恢复。
  - 针对 `#40`、`#72` 的 `.125` 浮点银行家舍入中点差异已启用 `float_eps` 容差比对。

## 目录结构

```text
.
├── .nojekyll            # 禁用 GitHub Pages Jekyll 处理
├── favicon.ico          # 统一站点图标
├── index.html           # 双科总站导航门户
├── english/             # 英语口语冲刺台（原站点独立子目录）
│   ├── index.html
│   ├── app.js
│   ├── data.js
│   ├── styles.css
│   └── favicon.ico
└── c-exam/              # C 语言模拟考试 / 练习（纯静态 + WASM 判题）
    ├── index.html
    ├── app.js
    ├── style.css
    ├── judge-client.js
    ├── wasm-judge-client.js
    ├── judge-worker.js
    ├── wasi-shim.js
    ├── compare.js
    ├── vendor/codemirror/
    ├── assets/istep/
    ├── data/            # bank_index.json + problems/1..367.json + tests/1..367.json
    └── wasm/            # 自托管 @yowasp/clang 压缩分片（<= 11 MB/文件）
```

## 说明

- 原根目录下的 `app.js`、`data.js`、`styles.css` 已完整迁至 `english/`，本地原 `oral_sprint_v1` 进度仍按同源 `localStorage` 保留。
- 顶部均提供 `← 总站` / `🎙️ 英语口语` / `💻 C语言` 快捷切换按钮。
