/**
 * 期末备考总站 —— 共享纯静态印刷级打印引擎（window.EXAM_PRINT）
 * 特点：
 *   1. 零外部依赖，兼容双击 file:// 与 GitHub Pages https://；
 *   2. 独立构建白底黑字 A4 正式考试印刷 HTML 文档，不影响当前页深色模式、计时器与作答进度；
 *   3. 优先通过隐藏同源 <iframe> 调起浏览器原生打印/另存为 PDF 面板，异常时自动降级新标签页预览。
 */
(function (globalScope) {
  "use strict";

  // 安全的 HTML 字符转义，避免题干/代码/答案里的特殊字符破坏排版或产生注入
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // 全站统一的 A4 考试卷/参考答案基础印刷样式（省墨、黑白清晰、防分页腰斩）
  const BASE_PRINT_CSS = `
    @page {
      size: A4;
      margin: 15mm 14mm;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111111;
      font-family: "SimSun", "Songti SC", "Microsoft YaHei", "PingFang SC", Arial, serif;
      font-size: 10.5pt;
      line-height: 1.55;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .p-wrap {
      max-width: 182mm;
      margin: 0 auto;
    }
    /* 页眉与试卷标题 */
    .p-header {
      text-align: center;
      padding-bottom: 8pt;
      margin-bottom: 10pt;
      border-bottom: 1.8pt solid #111;
    }
    .p-header h1 {
      margin: 0 0 4pt;
      font-size: 17pt;
      letter-spacing: 0.04em;
      font-family: "Microsoft YaHei", "PingFang SC", "SimHei", sans-serif;
    }
    .p-subtitle {
      margin: 0 0 3pt;
      font-size: 10pt;
      color: #333;
    }
    .p-meta {
      margin: 0;
      font-size: 9.2pt;
      color: #444;
    }
    /* 考生信息栏（仅试卷模式）与参考答案徽标（仅答案模式） */
    .p-student-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10pt;
      flex-wrap: wrap;
      padding: 6pt 10pt;
      margin-bottom: 12pt;
      border: 0.8pt solid #666;
      border-radius: 3pt;
      font-size: 9.6pt;
      font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
    }
    .p-answer-badge {
      text-align: center;
      padding: 5pt 12pt;
      margin-bottom: 12pt;
      border: 1.2pt solid #111;
      background: #f3f4f6;
      font-size: 11pt;
      font-weight: 700;
      letter-spacing: 0.08em;
      font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
    }
    /* 大题标题（禁止单独留在页尾） */
    .p-sec-title {
      margin: 13pt 0 7pt;
      padding: 3pt 0 3pt 7pt;
      border-left: 3pt solid #111;
      border-bottom: 0.8pt solid #bbb;
      font-size: 11.2pt;
      font-weight: 700;
      font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
      break-after: avoid;
      page-break-after: avoid;
    }
    /* 单题容器：普通题防腰斩，超长阅读/大题使用 p-q-flow 允许自然跨页 */
    .p-q {
      margin: 0 0 9pt;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .p-q-flow {
      margin: 0 0 11pt;
    }
    .p-stem {
      margin: 0 0 4pt;
      font-weight: 400;
    }
    .p-stem b.p-no {
      font-family: "Microsoft YaHei", sans-serif;
      margin-right: 3pt;
    }
    .p-tag {
      display: inline-block;
      margin-left: 5pt;
      padding: 0 4pt;
      border: 0.6pt solid #777;
      border-radius: 2pt;
      font-size: 8pt;
      color: #444;
      vertical-align: middle;
    }
    /* 选项列表：单列或双列 */
    .p-opts {
      display: grid;
      grid-template-columns: 1fr;
      gap: 2pt 12pt;
      padding-left: 14pt;
      margin-top: 2pt;
    }
    .p-opts-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2.5pt 16pt;
      padding-left: 14pt;
      margin-top: 2pt;
    }
    .p-opts-4 {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 2pt 8pt;
      padding-left: 14pt;
      margin-top: 2pt;
    }
    .p-opt {
      font-size: 10pt;
      line-height: 1.45;
    }
    /* 省墨浅灰代码块 */
    .p-code {
      margin: 4pt 0 5pt 12pt;
      padding: 6pt 8pt;
      background: #f6f7f9;
      border: 0.7pt solid #b8bec8;
      border-radius: 3pt;
      font-family: Consolas, "Courier New", monospace;
      font-size: 8.8pt;
      line-height: 1.4;
      white-space: pre-wrap;
      word-break: break-word;
    }
    /* 空白答题框与横格答题线 */
    .p-write-box {
      margin: 4pt 0 6pt 12pt;
      border: 0.75pt dashed #888;
      border-radius: 3pt;
      padding: 4pt 7pt;
      color: #777;
      font-size: 8.4pt;
    }
    .p-write-box.h-sm { min-height: 54px; }
    .p-write-box.h-md { min-height: 120px; }
    .p-write-box.h-lg { min-height: 185px; }
    .p-lines {
      margin: 5pt 0 8pt;
    }
    .p-line {
      height: 22pt;
      border-bottom: 0.7pt solid #888;
    }
    /* 英语选词填空词库与短文 */
    .p-wordbank {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 3pt 10pt;
      padding: 6pt 9pt;
      margin: 4pt 0 8pt;
      border: 0.8pt solid #555;
      font-size: 9.4pt;
    }
    .p-passage {
      margin: 4pt 0 8pt;
      padding: 6pt 9pt;
      border: 0.6pt solid #bbb;
      background: #fafafa;
      font-size: 9.6pt;
      line-height: 1.5;
    }
    .p-passage p {
      margin: 0 0 5pt;
      text-align: justify;
    }
    .p-passage p:last-child { margin-bottom: 0; }
    /* 快速答案核对总表 */
    .p-ans-grid-wrap {
      margin: 6pt 0 12pt;
      padding: 7pt 9pt;
      border: 0.9pt solid #555;
      background: #fafafa;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .p-ans-grid-title {
      font-weight: 700;
      font-size: 9.8pt;
      margin-bottom: 5pt;
      font-family: "Microsoft YaHei", sans-serif;
    }
    .p-ans-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 3pt 6pt;
      font-size: 9.2pt;
    }
    .p-ans-cell {
      padding: 2pt 4pt;
      border: 0.5pt solid #ccc;
      background: #fff;
      text-align: left;
    }
    /* 答案解析卡片与分步采分点 */
    .p-ans-box {
      margin: 3pt 0 8pt 10pt;
      padding: 5pt 8pt;
      border-left: 2pt solid #555;
      background: #f9fafb;
      font-size: 9.4pt;
      line-height: 1.48;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .p-ans-key {
      font-weight: 700;
      margin-bottom: 2pt;
    }
    .p-step {
      margin: 3pt 0;
      padding-left: 6pt;
      border-left: 1.2pt solid #999;
    }
    .p-step-pts {
      font-weight: 700;
      font-size: 8.6pt;
      color: #333;
      margin-left: 4pt;
    }
    .p-note {
      margin-top: 3pt;
      font-size: 8.8pt;
      color: #333;
    }
    /* 原生 MathML 印刷微调 */
    math {
      font-family: "Cambria Math", "STIX Two Math", "Latin Modern Math", "Times New Roman", serif;
      font-size: 10.5pt;
    }
    .math-display-wrap {
      margin: 4pt 0;
      text-align: center;
    }
    /* 降级新窗口预览页顶栏（打印时自动隐藏） */
    .p-toolbar {
      display: flex;
      gap: 8px;
      justify-content: center;
      padding: 10px;
      background: #f3f4f6;
      border-bottom: 1px solid #d1d5db;
      margin-bottom: 12px;
      font-family: "Microsoft YaHei", sans-serif;
    }
    .p-toolbar button {
      padding: 6px 14px;
      border: 1px solid #374151;
      border-radius: 6px;
      background: #fff;
      color: #111;
      font-size: 13px;
      cursor: pointer;
    }
    .p-toolbar button.primary {
      background: #111;
      color: #fff;
    }
    @media print {
      .p-toolbar { display: none !important; }
    }
    .p-footer-note {
      margin-top: 14pt;
      padding-top: 6pt;
      border-top: 0.6pt solid #bbb;
      text-align: center;
      font-size: 8.2pt;
      color: #666;
    }
  `;

  /**
   * 构造完整的白底黑字 A4 打印 HTML 文档
   * @param {Object} opts
   * @param {string} opts.docTitle    浏览器打印/另存 PDF 时的默认文件名标题
   * @param {string} opts.title       居中主标题
   * @param {string} [opts.subtitle]  副标题
   * @param {string} [opts.metaLine]  元信息行（满分/时长/日期/题量）
   * @param {string} opts.mode        "paper"（空白试卷）或 "answer"（参考答案与解析）
   * @param {string} opts.bodyHtml    主体 HTML 片段
   * @param {string} [opts.extraCss]  可选补充 CSS
   * @param {boolean} [opts.withToolbar] 降级新窗口预览时是否显示打印按钮栏
   */
  function buildPrintHtml(opts) {
    const mode = opts.mode === "answer" ? "answer" : "paper";
    const docTitle = opts.docTitle || (opts.title + (mode === "answer" ? " - 参考答案" : " - 试卷"));
    const headerBar =
      mode === "answer"
        ? `<div class="p-answer-badge">【参考答案与详细解析】</div>`
        : `<div class="p-student-bar">
            <span>姓名：______________</span>
            <span>学号：______________</span>
            <span>班级：______________</span>
            <span>得分：__________</span>
          </div>`;

    const toolbarHtml = opts.withToolbar
      ? `<div class="p-toolbar">
          <button type="button" class="primary" onclick="window.print()">🖨️ 立即打印 / 另存为 PDF</button>
          <button type="button" onclick="window.close()">关闭预览</button>
        </div>`
      : "";

    const subtitleHtml = opts.subtitle ? `<p class="p-subtitle">${escHtml(opts.subtitle)}</p>` : "";
    const metaHtml = opts.metaLine ? `<p class="p-meta">${escHtml(opts.metaLine)}</p>` : "";

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${escHtml(docTitle)}</title>
  <style>${BASE_PRINT_CSS}${opts.extraCss || ""}</style>
</head>
<body>
  ${toolbarHtml}
  <div class="p-wrap">
    <header class="p-header">
      <h1>${escHtml(opts.title || "模拟考试试卷")}</h1>
      ${subtitleHtml}
      ${metaHtml}
    </header>
    ${headerBar}
    <main>${opts.bodyHtml || ""}</main>
    <footer class="p-footer-note">期末备考总站 · 打印版（浏览器打印面板中可选择“另存为 PDF”保存电子档）</footer>
  </div>
</body>
</html>`;
  }

  /**
   * 调起浏览器打印面板：优先使用隐藏同源 iframe，失败时自动降级新窗口预览
   */
  function printDocument(opts) {
    const html = buildPrintHtml({ ...opts, withToolbar: false });
    try {
      const iframe = document.createElement("iframe");
      iframe.setAttribute("aria-hidden", "true");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      document.body.appendChild(iframe);

      const doc = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
      if (!doc || !iframe.contentWindow) {
        iframe.remove();
        throw new Error("无法创建打印 iframe");
      }

      doc.open();
      doc.write(html);
      doc.close();

      // 等待一帧 + 120ms，确保 MathML 公式与中文字体完成布局计算
      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        try { iframe.remove(); } catch (e) {}
      };
      iframe.contentWindow.addEventListener("afterprint", cleanup, { once: true });
      // 安全兜底：部分浏览器不触发 iframe afterprint，60 秒后自动回收
      setTimeout(cleanup, 60000);

      const trigger = () => {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        } catch (err) {
          cleanup();
          openFallbackWindow(opts);
        }
      };

      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => setTimeout(trigger, 120));
      } else {
        setTimeout(trigger, 180);
      }
      return true;
    } catch (e) {
      return openFallbackWindow(opts);
    }
  }

  // 降级方案：打开新窗口展示带打印按钮的排版预览页
  function openFallbackWindow(opts) {
    const html = buildPrintHtml({ ...opts, withToolbar: true });
    const win = window.open("", "_blank");
    if (!win) return false;
    win.document.open();
    win.document.write(html);
    win.document.close();
    return true;
  }

  const API = {
    escHtml,
    buildPrintHtml,
    printDocument,
  };

  if (typeof globalScope !== "undefined") {
    globalScope.EXAM_PRINT = API;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = API;
  }
})(typeof window !== "undefined" ? window : globalThis);
