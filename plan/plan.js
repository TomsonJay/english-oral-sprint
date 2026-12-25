/**
 * 学习计划详情页交互逻辑
 * - 支持拖放 / 选择文件 / 粘贴文本导入（.md / .markdown / .txt / .json）
 * - 实时勾选与多端标签页 storage 同步
 * - 按当前时间高亮进行中时段，每 60 秒自动刷新状态
 */
(function () {
  "use strict";

  const SP = window.StudyPlan;
  const SB = window.SiteBackup;
  const THEME_KEY = "portal_theme";

  const $ = function (id) { return document.getElementById(id); };

  // 页面当前状态
  let store = SP.load();
  let parsed = null;
  let currentMatch = null;
  let didInitialScroll = false;
  let toastTimer = null;

  // ========================== 轻提示与下载辅助 ==========================

  /** 显示底部轻提示 */
  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add("hidden"); }, 2600);
  }

  /** 下载文本文件（用于导出 Markdown 或 JSON） */
  function downloadText(content, fileName, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  /** 过滤文件名中的非法字符 */
  function safeFileName(raw) {
    return String(raw || "学习计划")
      .replace(/[\\/:*?"<>|]/g, "_")
      .trim() || "学习计划";
  }

  // ========================== 主题切换 ==========================

  /** 应用浅色或深色主题（null 表示跟随系统） */
  function applyTheme(theme) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const isSysDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = theme ? theme === "dark" : isSysDark;
    if (meta) meta.content = (theme === "dark" || theme === "light") ? theme : "light dark";
    // 始终把实际生效的主题写入 data-theme，确保 CSS 变量在跟随系统深色时也能命中 dark
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    const btn = $("themeBtn");
    if (btn) {
      btn.textContent = dark ? "☀️" : "🌙";
      btn.title = dark ? "切换为浅色模式" : "切换为深色模式";
    }
  }

  function initTheme() {
    let initial = null;
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") initial = saved;
    } catch (e) {}
    applyTheme(initial);

    $("themeBtn").addEventListener("click", function () {
      let cur = null;
      try { cur = localStorage.getItem(THEME_KEY); } catch (e) {}
      const isSysDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      const next = (cur ? cur === "dark" : isSysDark) ? "light" : "dark";
      const sysPref = isSysDark ? "dark" : "light";
      try {
        if (next === sysPref) localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, next);
      } catch (e) {}
      applyTheme(next === sysPref ? null : next);
    });
  }

  // ========================== Dialog 轻关闭兼容 ==========================

  /** 为不支持 closedby 的浏览器补充点击遮罩关闭逻辑 */
  function setupDialogFallback(dialog) {
    if (!dialog) return;
    dialog.addEventListener("close", function () {
      // 清空 returnValue，防止下次按 Esc 时残留上一次按钮返回值
      dialog.returnValue = "";
    });
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const outside = function (e) {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", function (e) {
      pressedOutside = outside(e);
    });
    dialog.addEventListener("pointerup", function (e) {
      if (pressedOutside && outside(e)) dialog.close();
      pressedOutside = false;
    });
  }

  // ========================== 备份小红点与弹窗 ==========================

  /** 刷新顶栏备份红点 */
  function refreshBackupDot() {
    if (!SB) return;
    const info = SB.needsBackup();
    const dot = $("backupDot");
    if (dot) dot.classList.toggle("hidden", !info.dirty);
  }

  /** 渲染备份弹窗中的元信息（上次备份时间 & 持久存储状态） */
  function renderBackupMeta() {
    if (!SB) return;
    const info = SB.needsBackup();
    const ps = SB.persistStatus();
    const psText = ps === true ? "已授权（较不易被浏览器自动清理）"
      : ps === false ? "未授权（建议定期导出备份）"
      : "当前浏览器不支持查询";
    const statusText = info.count === 0 ? "暂无需要备份的数据"
      : info.dirty ? "有新进度尚未备份" : "已是最新备份";
    $("backupMetaBox").innerHTML =
      "<div><strong>数据项：</strong>" + info.count + " 项（" + statusText + "）</div>" +
      "<div><strong>上次备份：</strong>" + SP.escHtml(SB.formatTime(info.lastAt)) + "</div>" +
      "<div><strong>持久存储：</strong>" + psText + "</div>";
    $("backupFileWarn").classList.toggle("hidden", location.protocol !== "file:");
  }

  // ========================== 核心渲染 ==========================

  /** 渲染顶部计划切换下拉与操作按钮显隐 */
  function renderTopControls(active) {
    const sel = $("planSelect");
    const hasPlans = store.plans.length > 0;
    $("exportMenu").classList.toggle("hidden", !hasPlans);
    $("btnDeletePlan").classList.toggle("hidden", !hasPlans);

    if (store.plans.length >= 2) {
      sel.classList.remove("hidden");
      sel.innerHTML = store.plans.map(function (p) {
        const label = p.title || p.fileName || "未命名计划";
        return '<option value="' + SP.escHtml(p.id) + '"' + (active && p.id === active.id ? " selected" : "") + ">" +
          SP.escHtml(label) + "</option>";
      }).join("");
    } else {
      sel.classList.add("hidden");
      sel.innerHTML = "";
    }

    $("topPlanTitle").textContent = active ? (active.title || active.fileName || "学习计划") : "学习计划";
  }

  /** 计算单个时段的状态徽章文字与类名 */
  function buildStatusBadge(sub, prog, now) {
    if (prog.total > 0 && prog.done === prog.total) {
      return { cls: "status-done", text: "已完成 ✅", raw: SP.statusOf(sub, now) };
    }
    const st = SP.statusOf(sub, now);
    if (st === "now") return { cls: "status-now", text: "进行中", raw: st };
    if (st === "past") return { cls: "status-past", text: "已过", raw: st };
    if (st === "future") return { cls: "status-future", text: "未开始", raw: st };
    return null;
  }

  /** 局部刷新所有进度数字与状态徽章（勾选时调用，避免整页重绘丢失焦点） */
  function updateProgressAndBadges() {
    const active = SP.getActive(store);
    if (!active || !parsed) return;
    const now = new Date();

    // 更新总进度条
    const totalProg = SP.countTasks(parsed.tasks, active);
    $("totalProgressFill").style.width = totalProg.pct + "%";
    $("totalProgressText").textContent = totalProg.done + " / " + totalProg.total + "（" + totalProg.pct + "%）";
    $("totalProgressBar").setAttribute("aria-valuenow", String(totalProg.pct));

    // 更新每个 section 的进度与吸顶标签
    parsed.sections.forEach(function (sec, si) {
      const sp = SP.countTasks(SP.getSectionTasks(parsed, si), active);
      const secLabel = document.querySelector('[data-sec-prog="' + si + '"]');
      if (secLabel && sp.total > 0) secLabel.textContent = sp.done + "/" + sp.total;
      const tab = document.querySelector('[data-day-tab="' + si + '"]');
      if (tab) {
        const mini = tab.querySelector(".tab-mini");
        if (mini && sp.total > 0) mini.textContent = sp.done + "/" + sp.total;
        tab.classList.toggle("is-done", sp.total > 0 && sp.done === sp.total);
        tab.classList.toggle("is-today", SP.isToday(sec.date, now));
      }

      // 更新每个时段卡片的进度、状态徽章与高亮状态
      sec.subs.forEach(function (sub, bi) {
        const subProg = SP.countTasks(SP.getSubTasks(parsed, si, bi), active);
        const card = document.getElementById("sub-" + si + "-" + bi);
        if (!card) return;
        const subMini = card.querySelector("[data-sub-prog]");
        if (subMini && subProg.total > 0) subMini.textContent = subProg.done + "/" + subProg.total;

        const badge = buildStatusBadge(sub, subProg, now);
        const badgeEl = card.querySelector("[data-status-badge]");
        if (badgeEl && badge) {
          badgeEl.className = "status-badge " + badge.cls;
          badgeEl.textContent = badge.text;
        }
        const st = SP.statusOf(sub, now);
        card.classList.toggle("is-now", st === "now");
        card.classList.toggle("is-past", st === "past");

        const hint = card.querySelector(".all-done-hint");
        if (hint) {
          hint.classList.toggle("hidden", !(subProg.total > 0 && subProg.done === subProg.total && $("chkOnlyTodo").checked));
        }
      });
    });

    currentMatch = SP.findCurrent(parsed, active, now);
    refreshBackupDot();
  }

  /** 渲染整份计划页面 */
  function renderPlanPage() {
    const active = SP.getActive(store);
    renderTopControls(active);
    refreshBackupDot();

    if (!active) {
      parsed = null;
      currentMatch = null;
      $("emptyView").classList.remove("hidden");
      $("planView").classList.add("hidden");
      return;
    }

    $("emptyView").classList.add("hidden");
    $("planView").classList.remove("hidden");

    const now = new Date();
    parsed = SP.parsePlan(active.source, now);
    currentMatch = SP.findCurrent(parsed, active, now);

    // 标题与导言区
    $("planTitleHeading").textContent = active.title || parsed.title || active.fileName || "未命名学习计划";
    const preambleEl = $("planPreamble");
    if (parsed.preamble && parsed.preamble.length) {
      preambleEl.innerHTML = SP.renderBlocks(parsed.preamble, active);
      preambleEl.classList.remove("hidden");
    } else {
      preambleEl.innerHTML = "";
      preambleEl.classList.add("hidden");
    }

    // 吸顶日程标签条
    const tabsEl = $("dayTabs");
    tabsEl.innerHTML = parsed.sections.map(function (sec, si) {
      const sp = SP.countTasks(SP.getSectionTasks(parsed, si), active);
      const todayFlag = SP.isToday(sec.date, now);
      const shortTitle = sec.title.replace(/^([一二三四五六七八九十]+[、.．]\s*)/, "").split(/[（(：:｜|]/)[0].trim();
      const label = sec.date ? sec.date.label : (shortTitle.slice(0, 8) || "章节" + (si + 1));
      const miniHtml = sp.total > 0 ? '<span class="tab-mini">' + sp.done + "/" + sp.total + "</span>" : "";
      const todayHtml = todayFlag ? '<span class="today-badge">今天</span>' : "";
      return '<button type="button" class="day-tab' +
        (todayFlag ? " is-today" : "") +
        (sp.total > 0 && sp.done === sp.total ? " is-done" : "") +
        '" data-day-tab="' + si + '">' +
        todayHtml + "<span>" + SP.escHtml(label) + "</span>" + miniHtml +
        "</button>";
    }).join("");

    // 渲染所有 section 与时间轴卡片
    const sectionsEl = $("planSections");
    sectionsEl.innerHTML = parsed.sections.map(function (sec, si) {
      const sp = SP.countTasks(SP.getSectionTasks(parsed, si), active);
      const datePill = sec.date
        ? '<span class="date-pill">' + SP.escHtml(sec.date.label) + (SP.isToday(sec.date, now) ? " · 今天" : "") + "</span>"
        : "";
      const secProgHtml = sp.total > 0
        ? '<span class="sec-progress" data-sec-prog="' + si + '">' + sp.done + "/" + sp.total + "</span>"
        : "";
      const introHtml = sec.blocks.length ? '<div class="sec-intro">' + SP.renderBlocks(sec.blocks, active) + "</div>" : "";

      const subsHtml = sec.subs.length
        ? '<div class="timeline-list">' + sec.subs.map(function (sub, bi) {
            const subProg = SP.countTasks(SP.getSubTasks(parsed, si, bi), active);
            const badge = buildStatusBadge(sub, subProg, now);
            const st = SP.statusOf(sub, now);
            const clsList = ["time-card"];
            if (!sub.time) clsList.push("no-time");
            if (st === "now") clsList.push("is-now");
            if (st === "past") clsList.push("is-past");

            const railHtml = sub.time
              ? '<div class="time-rail">' +
                  '<span class="time-label">' + SP.escHtml(sub.time.label) + "</span>" +
                  (badge ? '<span class="status-badge ' + badge.cls + '" data-status-badge="1">' + badge.text + "</span>" : "") +
                "</div>"
              : (badge ? '<div class="time-rail"><span class="status-badge ' + badge.cls + '" data-status-badge="1">' + badge.text + "</span></div>" : "");

            const subMiniHtml = subProg.total > 0
              ? '<span class="sub-mini-prog" data-sub-prog="1">' + subProg.done + "/" + subProg.total + "</span>"
              : "";
            const allDoneVisible = subProg.total > 0 && subProg.done === subProg.total && $("chkOnlyTodo").checked;

            return '<article class="' + clsList.join(" ") + '" id="sub-' + si + "-" + bi + '">' +
              railHtml +
              '<div class="time-body">' +
                '<div class="time-head"><h3>' + SP.renderInline(sub.title) + "</h3>" + subMiniHtml + "</div>" +
                '<div class="plan-body">' + SP.renderBlocks(sub.blocks, active) + "</div>" +
                '<p class="all-done-hint' + (allDoneVisible ? "" : " hidden") + '">本时段任务已全部完成 🎉</p>' +
              "</div>" +
            "</article>";
          }).join("") + "</div>"
        : "";

      return '<section class="plan-section" id="sec-' + si + '">' +
        '<div class="section-head">' +
          '<div class="section-title-group">' + datePill + "<h2>" + SP.renderInline(sec.title) + "</h2></div>" +
          secProgHtml +
        "</div>" +
        introHtml + subsHtml +
      "</section>";
    }).join("");

    // 更新总进度条
    const totalProg = SP.countTasks(parsed.tasks, active);
    $("totalProgressFill").style.width = totalProg.pct + "%";
    $("totalProgressText").textContent = totalProg.done + " / " + totalProg.total + "（" + totalProg.pct + "%）";
    $("totalProgressBar").setAttribute("aria-valuenow", String(totalProg.pct));

    // 首屏打开自动滚动到当前或下一时段（仅执行一次）
    if (!didInitialScroll && currentMatch) {
      didInitialScroll = true;
      setTimeout(function () { scrollToCurrent(false); }, 80);
    }
  }

  /** 平滑滚动到当前进行中或下一段 */
  function scrollToCurrent(notifyIfMissing) {
    if (!currentMatch) {
      if (notifyIfMissing) showToast("当前没有匹配到进行中或未来的时段");
      return;
    }
    const target = document.getElementById("sub-" + currentMatch.sectionIdx + "-" + currentMatch.subIdx);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      if (notifyIfMissing) {
        showToast(currentMatch.kind === "now" ? "已定位到当前进行中时段" : "当前无进行中时段，已跳到下一段");
      }
    }
  }

  // ========================== 导入逻辑 ==========================

  /** 执行导入并反馈结果 */
  function handleImportText(text, fileName) {
    const res = SP.importFile(text, fileName, store);
    if (!res.ok) {
      showToast(res.error || "导入失败");
      return res;
    }
    SP.save(store);
    didInitialScroll = false;
    renderPlanPage();
    if (res.isJson) {
      showToast("已导入 JSON 计划包（新增 " + res.added + "，合并 " + res.updated + "）");
    } else if (res.duplicate) {
      showToast("已存在相同计划，已为你切换到该计划");
    } else {
      showToast("已导入：" + (res.plan.title || res.plan.fileName));
    }
    return res;
  }

  /** 读取用户选择或拖放的文件 */
  function handleImportFileObj(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = function () { showToast("文件读取失败，请重试"); };
    reader.onload = function () {
      handleImportText(String(reader.result || ""), file.name || "学习计划.md");
    };
    reader.readAsText(file, "utf-8");
  }

  // ========================== 事件绑定 ==========================

  function bindEvents() {
    // 选择文件导入
    const triggerPick = function () { $("fileInput").click(); };
    $("btnImportFile").addEventListener("click", triggerPick);
    $("btnEmptyPick").addEventListener("click", triggerPick);
    $("emptyDropZone").addEventListener("click", function (e) {
      if (e.target.closest("button")) return;
      triggerPick();
    });
    $("emptyDropZone").addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerPick();
      }
    });
    $("fileInput").addEventListener("change", function (e) {
      const file = e.target.files && e.target.files[0];
      if (file) handleImportFileObj(file);
      e.target.value = "";
    });

    // 全页拖拽导入（使用计数器避免子元素 dragleave 闪烁）
    let dragDepth = 0;
    const overlay = $("dropOverlay");
    window.addEventListener("dragenter", function (e) {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes("Files")) return;
      e.preventDefault();
      dragDepth++;
      overlay.classList.add("is-active");
    });
    window.addEventListener("dragover", function (e) {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes("Files")) return;
      e.preventDefault();
    });
    window.addEventListener("dragleave", function () {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) overlay.classList.remove("is-active");
    });
    window.addEventListener("drop", function (e) {
      e.preventDefault();
      dragDepth = 0;
      overlay.classList.remove("is-active");
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleImportFileObj(file);
    });

    // 粘贴导入弹窗
    const pasteDlg = $("pasteDialog");
    setupDialogFallback(pasteDlg);
    const openPaste = function () {
      $("pasteError").classList.add("hidden");
      pasteDlg.showModal();
    };
    $("btnOpenPaste").addEventListener("click", openPaste);
    $("btnEmptyPaste").addEventListener("click", openPaste);
    $("btnClosePaste").addEventListener("click", function () { pasteDlg.close(); });
    $("btnCancelPaste").addEventListener("click", function () { pasteDlg.close(); });
    $("btnDoPaste").addEventListener("click", function () {
      const text = $("pasteTextarea").value;
      const name = $("pasteFileName").value.trim() || "粘贴的计划.md";
      const res = handleImportText(text, name);
      if (res && res.ok) {
        $("pasteTextarea").value = "";
        $("pasteFileName").value = "";
        $("pasteError").classList.add("hidden");
        pasteDlg.close();
      } else {
        $("pasteError").textContent = (res && res.error) || "内容无效，请检查后重试。";
        $("pasteError").classList.remove("hidden");
      }
    });

    // 切换当前计划
    $("planSelect").addEventListener("change", function (e) {
      SP.setActive(store, e.target.value);
      SP.save(store);
      didInitialScroll = false;
      renderPlanPage();
    });

    // 导出 Markdown（带当前勾选状态）
    $("btnExportMd").addEventListener("click", function () {
      const active = SP.getActive(store);
      if (!active) return;
      const md = SP.exportMarkdown(active);
      const base = safeFileName((active.fileName || active.title).replace(/\.(md|markdown|txt|json)$/i, ""));
      downloadText(md, base + "_已打卡.md", "text/markdown;charset=utf-8");
      $("exportMenu").open = false;
      showToast("已导出带勾选状态的 Markdown");
    });

    // 导出 JSON（全部计划 + 勾选）
    $("btnExportJson").addEventListener("click", function () {
      const data = SP.exportJson(store);
      downloadText(JSON.stringify(data, null, 2), "学习计划合集.json", "application/json;charset=utf-8");
      $("exportMenu").open = false;
      showToast("已导出全部学习计划 JSON");
    });

    // 点击页面空白处收起导出菜单
    document.addEventListener("click", function (e) {
      const menu = $("exportMenu");
      if (menu && menu.open && !menu.contains(e.target)) {
        menu.open = false;
      }
    });

    // 删除当前计划
    $("btnDeletePlan").addEventListener("click", function () {
      const active = SP.getActive(store);
      if (!active) return;
      if (!window.confirm("确定删除计划「" + (active.title || active.fileName) + "」吗？（已保存的备份文件不受影响）")) return;
      SP.removePlan(store, active.id);
      SP.save(store);
      didInitialScroll = false;
      renderPlanPage();
      showToast("已删除该学习计划");
    });

    // 跳到现在
    $("btnJumpNow").addEventListener("click", function () { scrollToCurrent(true); });

    // 只看未完成开关
    $("chkOnlyTodo").addEventListener("change", function (e) {
      $("planSections").classList.toggle("only-todo", e.target.checked);
      $("planPreamble").classList.toggle("only-todo", e.target.checked);
      updateProgressAndBadges();
    });

    // 日程标签条点击平滑滚动
    $("dayTabs").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-day-tab]");
      if (!btn) return;
      const secEl = document.getElementById("sec-" + btn.getAttribute("data-day-tab"));
      if (secEl) secEl.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // 复选框事件委托：勾选立即保存并更新所有进度条与样式
    $("planView").addEventListener("change", function (e) {
      const cb = e.target;
      if (!cb.matches("input.task-check[data-task-idx]")) return;
      const active = SP.getActive(store);
      if (!active) return;
      const idx = parseInt(cb.getAttribute("data-task-idx"), 10);
      SP.setCheck(store, active.id, idx, cb.checked);
      SP.save(store);

      const label = cb.closest(".task");
      const li = cb.closest(".task-li");
      if (label) label.classList.toggle("is-done", cb.checked);
      if (li) li.classList.toggle("is-done", cb.checked);
      updateProgressAndBadges();
    });

    // 备份弹窗
    const backupDlg = $("backupDialog");
    setupDialogFallback(backupDlg);
    $("btnOpenBackup").addEventListener("click", function () {
      renderBackupMeta();
      backupDlg.showModal();
    });
    $("btnCloseBackup").addEventListener("click", function () { backupDlg.close(); });
    $("btnBackupExport").addEventListener("click", function () {
      if (!SB) return;
      const res = SB.exportAll();
      renderBackupMeta();
      refreshBackupDot();
      showToast("已导出全站备份（" + res.count + " 项数据）");
    });
    $("btnBackupImport").addEventListener("click", function () {
      $("backupFileInput").click();
    });
    $("backupFileInput").addEventListener("change", function (e) {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file || !SB) return;
      SB.importAll(file).then(function (res) {
        if (res && !res.ok && !res.cancelled) {
          showToast(res.error || "恢复失败");
        }
      });
    });

    // 跨标签页同步：主题、学习计划、备份提醒
    window.addEventListener("storage", function (e) {
      if (e.key === THEME_KEY) applyTheme(e.newValue);
      if (e.key === SP.STORAGE_KEY) {
        store = SP.load();
        renderPlanPage();
      }
      if (e.key === (SB && SB.META_KEY)) {
        refreshBackupDot();
      }
    });

    // bfcache 返回时刷新
    window.addEventListener("pageshow", function () {
      store = SP.load();
      renderPlanPage();
    });
  }

  // 启动页面
  initTheme();
  bindEvents();
  if (SB) {
    SB.requestPersist().then(function () { refreshBackupDot(); });
  }
  renderPlanPage();
  // 每 60 秒重新计算一次“进行中 / 已过 / 未开始”状态
  setInterval(updateProgressAndBadges, 60 * 1000);
})();
