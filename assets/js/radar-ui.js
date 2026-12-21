// Radar dashboard interactions: read/unread state, local bookmarks, inline board filters, and Cmd+K palette.
(() => {
  const READ_KEY = "zhliu_radar_read_v1";
  const SAVED_KEY = "zhliu_radar_saved_v1";
  const SEEN_UPDATED_KEY = "zhliu_radar_seen_updated_v1";
  const TOPIC_TO_SECTION = {
    "国内大模型": "china",
    "海外前沿": "global",
    "论文速递": "papers",
    "开源雷达": "opensource",
    "社区热议": "community",
    "术语科普": "papers",
    "工程周报": "china",
  };

  function readList(key) {
    try {
      const raw = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  function writeList(key, set, limit = 300) {
    try {
      const arr = Array.from(set).slice(-limit);
      localStorage.setItem(key, JSON.stringify(arr));
    } catch {}
  }

  const readSet = new Set(readList(READ_KEY));
  const savedSet = new Set(readList(SAVED_KEY));

  const board = document.querySelector("[data-radar-board]");
  const items = Array.from(document.querySelectorAll(".radar-item[data-radar-url]"));
  const filterBtns = Array.from(document.querySelectorAll("[data-filter-mode]"));
  const filterInput = document.getElementById("radar-filter-input");
  const emptyFilter = document.getElementById("radar-empty-filter");
  const unreadCountEl = document.querySelector('[data-count="unread"]');
  const savedCountEl = document.querySelector('[data-count="saved"]');
  const markAllReadBtn = document.getElementById("mark-all-read-btn");
  const toastEl = document.getElementById("radar-toast");
  const SECTION_LABELS = {
    china: "国内大模型",
    global: "海外前沿",
    papers: "论文速递",
    opensource: "开源雷达",
    community: "社区热议",
  };

  let activeMode = "all";
  let toastTimer = null;
  let kbdIndex = -1;

  function showToast(message, undoFn = null) {
    if (!toastEl) return;
    toastEl.replaceChildren();
    const msgSpan = document.createElement("span");
    msgSpan.textContent = message;
    toastEl.append(msgSpan);
    if (typeof undoFn === "function") {
      const undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "toast-undo";
      undoBtn.textContent = "撤销";
      undoBtn.addEventListener("click", () => {
        undoFn();
        toastEl.classList.remove("is-visible");
        toastEl.hidden = true;
      });
      toastEl.append(undoBtn);
    }
    toastEl.hidden = false;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
      toastTimer = setTimeout(() => {
        toastEl.hidden = true;
      }, 220);
    }, undoFn ? 4200 : 2200);
  }

  // Show NEW badge for returning visitors when items are newer than their previous visit date
  let prevSeenDate = "";
  try {
    prevSeenDate = (localStorage.getItem(SEEN_UPDATED_KEY) || "").slice(0, 10);
  } catch {}
  const currentUpdated = (board?.dataset.updatedAt || "").slice(0, 10);

  function syncItemStates() {
    let unread = 0;
    let saved = 0;
    for (const el of items) {
      const url = el.dataset.radarUrl || "";
      const date = el.dataset.radarDate || "";
      const isRead = readSet.has(url);
      const isSaved = savedSet.has(url);

      el.classList.toggle("is-read", isRead);
      el.classList.toggle("is-saved", isSaved);

      const btn = el.querySelector(".radar-bookmark");
      if (btn) {
        btn.setAttribute("aria-pressed", String(isSaved));
        btn.title = isSaved ? "取消收藏" : "收藏 / 稍后读";
      }

      const badge = el.querySelector(".radar-new");
      if (badge) {
        const showNew = Boolean(prevSeenDate && date && date >= prevSeenDate && !isRead);
        badge.hidden = !showNew;
      }

      if (!isRead) unread++;
      if (isSaved) saved++;
    }

    if (unreadCountEl) unreadCountEl.textContent = String(unread);
    if (savedCountEl) savedCountEl.textContent = String(saved);
    if (markAllReadBtn) markAllReadBtn.hidden = unread === 0;
  }

  function applyBoardFilter() {
    if (!board || !items.length) return;
    const query = (filterInput?.value || "").trim().toLowerCase();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    let visibleTotal = 0;

    for (const el of items) {
      const url = el.dataset.radarUrl || "";
      const haystack = el.dataset.radarSearch || "";
      let show = true;
      if (activeMode === "unread" && readSet.has(url)) show = false;
      if (activeMode === "saved" && !savedSet.has(url)) show = false;
      if (show && tokens.length && !tokens.every((t) => haystack.includes(t))) show = false;
      el.hidden = !show;
      if (show) visibleTotal++;
    }

    for (const panel of board.querySelectorAll(".radar-panel")) {
      const hasVisible = Boolean(panel.querySelector(".radar-item:not([hidden])"));
      panel.hidden = !hasVisible;
    }

    if (emptyFilter) emptyFilter.hidden = visibleTotal > 0;
    if (kbdIndex >= 0) {
      items.forEach((el) => el.classList.remove("is-kbd-active"));
      kbdIndex = -1;
    }
  }

  if (items.length) {
    syncItemStates();
    applyBoardFilter();

    // Persist visit marker after a short delay so NEW stays visible during this session
    if (currentUpdated) {
      setTimeout(() => {
        try {
          localStorage.setItem(SEEN_UPDATED_KEY, currentUpdated);
        } catch {}
      }, 2500);
    }

    document.addEventListener("click", async (event) => {
      const copyItemBtn = event.target.closest(".radar-copy[data-copy-item]");
      if (copyItemBtn) {
        const card = copyItemBtn.closest(".radar-item");
        if (!card) return;
        const secLabel = SECTION_LABELS[card.dataset.section] || "AI 工程雷达";
        const title = (card.querySelector(".radar-title")?.textContent || "").trim();
        const takeaway = (card.querySelector(".radar-takeaway")?.textContent || "").trim();
        const url = card.dataset.radarUrl || "";
        const lines = [`【${secLabel}】${title}`];
        if (takeaway) lines.push(`要点：${takeaway}`);
        if (url) lines.push(`原文：${url}`);
        lines.push("（via https://zhliu.com/ AI 工程雷达）");
        try {
          await navigator.clipboard.writeText(lines.join("\n"));
          copyItemBtn.classList.add("is-copied");
          showToast("已复制条目摘要与链接，可直接发群聊");
          setTimeout(() => copyItemBtn.classList.remove("is-copied"), 1600);
        } catch {
          showToast("浏览器限制了剪贴板权限");
        }
        return;
      }

      const quickTag = event.target.closest("[data-quick-filter]");
      if (quickTag) {
        const tag = (quickTag.dataset.quickFilter || "").trim();
        if (!tag) return;
        if (filterInput) {
          const nextVal = filterInput.value.trim().toLowerCase() === tag.toLowerCase() ? "" : tag;
          filterInput.value = nextVal;
          applyBoardFilter();
          showToast(nextVal ? `已按「${tag}」筛选看板` : "已清除标签筛选");
        } else {
          openCmdk(tag);
        }
        return;
      }

      const bookmarkBtn = event.target.closest(".radar-bookmark[data-bookmark-url]");
      if (bookmarkBtn) {
        const url = bookmarkBtn.dataset.bookmarkUrl;
        const added = !savedSet.has(url);
        if (added) savedSet.add(url);
        else savedSet.delete(url);
        writeList(SAVED_KEY, savedSet);
        syncItemStates();
        applyBoardFilter();
        showToast(added ? "已加入稍后读" : "已取消收藏");
        return;
      }

      const trackedLink = event.target.closest("[data-track-read]");
      if (trackedLink) {
        const url = trackedLink.dataset.trackRead;
        if (url && !readSet.has(url)) {
          readSet.add(url);
          writeList(READ_KEY, readSet);
          syncItemStates();
          applyBoardFilter();
        }
      }
    });

    for (const btn of filterBtns) {
      btn.addEventListener("click", () => {
        activeMode = btn.dataset.filterMode || "all";
        for (const b of filterBtns) {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        }
        applyBoardFilter();
      });
    }

    markAllReadBtn?.addEventListener("click", () => {
      const prevSnapshot = Array.from(readSet);
      let newlyMarked = 0;
      for (const el of items) {
        const u = el.dataset.radarUrl;
        if (u && !readSet.has(u)) {
          readSet.add(u);
          newlyMarked++;
        }
      }
      if (!newlyMarked) return;
      writeList(READ_KEY, readSet);
      syncItemStates();
      applyBoardFilter();
      showToast(`已将当前 ${newlyMarked} 条标为已读`, () => {
        readSet.clear();
        prevSnapshot.forEach((u) => readSet.add(u));
        writeList(READ_KEY, readSet);
        syncItemStates();
        applyBoardFilter();
      });
    });

    filterInput?.addEventListener("input", applyBoardFilter);
  }

  // -------------------------------------------------------------------------
  // 0b. Inline Glossary Quick-Lookup Popover (on radar pages)
  // -------------------------------------------------------------------------
  const popEl = document.getElementById("term-popover");
  const quickDataEl = document.getElementById("glossary-quick-data");
  let quickTermsMap = null;
  let activePopTrigger = null;

  function getQuickTerms() {
    if (quickTermsMap) return quickTermsMap;
    if (!quickDataEl) return {};
    try {
      quickTermsMap = JSON.parse(quickDataEl.textContent || "{}");
    } catch {
      quickTermsMap = {};
    }
    return quickTermsMap;
  }

  function closePopover() {
    if (!popEl || popEl.hidden) return;
    popEl.hidden = true;
    popEl.classList.remove("is-open");
    activePopTrigger = null;
  }

  function openPopover(termId, trigger) {
    if (!popEl) return false;
    const term = getQuickTerms()[termId];
    if (!term) return false;

    if (!popEl.hidden && activePopTrigger === trigger) {
      closePopover();
      return true;
    }

    popEl.replaceChildren();
    popEl.dataset.section = term.sec || "global";

    const head = document.createElement("div");
    head.className = "term-pop-head";
    const cat = document.createElement("span");
    cat.className = "term-pop-cat";
    const dot = document.createElement("i");
    dot.className = "sec-dot";
    dot.setAttribute("aria-hidden", "true");
    cat.append(dot, term.cat || "术语科普");
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "term-pop-close";
    closeBtn.setAttribute("aria-label", "关闭科普浮卡");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", closePopover);
    head.append(cat, closeBtn);

    const title = document.createElement("div");
    title.className = "term-pop-title";
    title.textContent = term.zh && term.zh !== term.name ? `${term.name} · ${term.zh}` : term.name;

    const one = document.createElement("p");
    one.className = "term-pop-one";
    one.textContent = term.one_liner || "";

    popEl.append(head, title);
    if (term.en) {
      const en = document.createElement("div");
      en.className = "term-pop-en";
      en.textContent = term.en;
      popEl.append(en);
    }
    popEl.append(one);

    if (term.versus) {
      const vs = document.createElement("p");
      vs.className = "term-pop-vs";
      const strong = document.createElement("strong");
      strong.textContent = "别混淆：";
      vs.append(strong, term.versus);
      popEl.append(vs);
    }

    const actions = document.createElement("div");
    actions.className = "term-pop-actions";
    const fullLink = document.createElement("a");
    fullLink.href = term.url || `/glossary/#${term.id}`;
    fullLink.textContent = "查看完整原理与技术栈 ↗";
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.textContent = "复制词条链接";
    copyBtn.addEventListener("click", async () => {
      const fullUrl = new URL(fullLink.getAttribute("href"), window.location.origin).toString();
      try {
        await navigator.clipboard.writeText(fullUrl);
        showToast(`已复制「${term.name}」科普链接`);
      } catch {}
    });
    actions.append(fullLink, copyBtn);
    popEl.append(actions);

    popEl.hidden = false;
    activePopTrigger = trigger;

    // Position smartly inside viewport bounds
    const tRect = trigger.getBoundingClientRect();
    const pRect = popEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = tRect.left;
    if (left + pRect.width > vw - 12) left = vw - pRect.width - 12;
    if (left < 12) left = 12;

    let top = tRect.bottom + 8;
    if (top + pRect.height > vh - 12 && tRect.top - pRect.height - 8 > 12) {
      top = tRect.top - pRect.height - 8;
    } else if (top + pRect.height > vh - 12) {
      top = Math.max(12, vh - pRect.height - 12);
    }

    popEl.style.left = `${Math.round(left)}px`;
    popEl.style.top = `${Math.round(top)}px`;
    popEl.classList.add("is-open");
    return true;
  }

  if (popEl) {
    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-glossary-pop]");
      if (trigger) {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        if (openPopover(trigger.dataset.glossaryPop, trigger)) {
          event.preventDefault();
        }
        return;
      }
      if (!popEl.hidden && !popEl.contains(event.target)) {
        closePopover();
      }
    });
    window.addEventListener("resize", closePopover, { passive: true });
    window.addEventListener("scroll", closePopover, { passive: true });
  }

  // -------------------------------------------------------------------------
  // 0c. Keyboard Shortcuts Cheat-Sheet Modal ('?')
  // -------------------------------------------------------------------------
  const shortcutsModal = document.getElementById("shortcuts-modal");
  function toggleShortcuts(forceState) {
    if (!shortcutsModal) return;
    const shouldOpen = typeof forceState === "boolean" ? forceState : shortcutsModal.hidden;
    shortcutsModal.hidden = !shouldOpen;
    document.body.classList.toggle("cmdk-open", shouldOpen);
  }
  if (shortcutsModal) {
    for (const btn of document.querySelectorAll("[data-open-shortcuts]")) {
      btn.addEventListener("click", () => toggleShortcuts(true));
    }
    shortcutsModal.addEventListener("click", (event) => {
      if (event.target === shortcutsModal || event.target.closest("[data-close-shortcuts]")) {
        toggleShortcuts(false);
      }
    });
  }

  // Copy current page URL button (e.g., on weekly digest issue pages)
  document.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-copy-page-url]");
    if (!btn) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      btn.classList.add("is-copied");
      const label = btn.querySelector("span:last-child");
      const orig = label?.textContent || "";
      if (label) label.textContent = "已复制链接";
      showToast("已复制本周周报链接，可直接转发到飞书或微信群");
      setTimeout(() => {
        btn.classList.remove("is-copied");
        if (label && orig) label.textContent = orig;
      }, 2000);
    } catch {
      showToast("浏览器限制了剪贴板权限，请直接复制地址栏链接");
    }
  });

  // -------------------------------------------------------------------------
  // 1. Sticky Header Frosted Glass + Reading Progress Hairline
  // -------------------------------------------------------------------------
  const siteHeader = document.getElementById("site-header");
  const progressBar = document.getElementById("scroll-progress");
  if (siteHeader || progressBar) {
    let scrollTicking = false;
    function updateScrollChrome() {
      scrollTicking = false;
      const y = window.scrollY || 0;
      siteHeader?.classList.toggle("is-scrolled", y > 12);
      if (progressBar) {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.min(1, Math.max(0, y / max));
        progressBar.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
    }
    updateScrollChrome();
    window.addEventListener("scroll", () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateScrollChrome);
      }
    }, { passive: true });
  }

  // -------------------------------------------------------------------------
  // 2. Cursor Spotlight Glow on .spotlight-card (Desktop fine pointers only)
  // -------------------------------------------------------------------------
  if (matchMedia("(pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (const card of document.querySelectorAll(".spotlight-card")) {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(event.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty("--my", `${(event.clientY - rect.top).toFixed(1)}px`);
      }, { passive: true });
    }
  }

  // -------------------------------------------------------------------------
  // 3. Live Countdown to Next Beijing Time Sync (08:00 / 13:00 / 20:00)
  // -------------------------------------------------------------------------
  const countdownEl = document.getElementById("radar-countdown");
  if (countdownEl) {
    // Matches off-peak cron: 08:17 / 13:17 / 20:17 BJT
    const syncSeconds = [8 * 3600 + 17 * 60, 13 * 3600 + 17 * 60, 20 * 3600 + 17 * 60];
    function updateCountdown() {
      const nowUtc = Date.now();
      const bjt = new Date(nowUtc + 8 * 3600 * 1000);
      const curSec = bjt.getUTCHours() * 3600 + bjt.getUTCMinutes() * 60 + bjt.getUTCSeconds();
      let nextSec = syncSeconds.find((t) => t > curSec);
      if (nextSec === undefined) nextSec = syncSeconds[0] + 86400;
      const diff = nextSec - curSec;
      const dh = String(Math.floor(diff / 3600)).padStart(2, "0");
      const dm = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
      const ds = String(diff % 60).padStart(2, "0");
      countdownEl.textContent = ` · 距下次同步 ${dh}:${dm}:${ds}`;
      countdownEl.hidden = false;
    }
    updateCountdown();
    setInterval(updateCountdown, 1000);
  }

  // -------------------------------------------------------------------------
  // 4. One-Click Copy Daily Briefing (for Feishu / WeChat / DingTalk)
  // -------------------------------------------------------------------------
  const copyBriefBtn = document.getElementById("copy-brief-btn");
  const briefingGrid = document.getElementById("briefing-grid");
  if (copyBriefBtn && briefingGrid) {
    copyBriefBtn.addEventListener("click", async () => {
      const cards = Array.from(briefingGrid.querySelectorAll(".briefing-card"));
      if (!cards.length) return;
      const dateLabel = (briefingGrid.dataset.updatedAt || "").slice(0, 10) || new Date().toISOString().slice(0, 10);
      const total = briefingGrid.dataset.total || "";
      const lines = [`📡 AI 工程雷达 · 今日速览（${dateLabel}）`, ""];
      cards.forEach((c, i) => {
        const sec = c.dataset.briefSec || "";
        const title = c.dataset.briefHeadline || "";
        const detail = c.dataset.briefDetail || "";
        lines.push(`${i + 1}. [${sec}] ${title}`);
        if (detail) lines.push(`   ${detail}`);
      });
      lines.push("", `查看全部${total ? ` ${total} 条` : ""}动态：https://zhliu.com/`);
      const text = lines.join("\n");

      try {
        await navigator.clipboard.writeText(text);
        copyBriefBtn.classList.add("is-copied");
        const label = copyBriefBtn.querySelector("span:last-child");
        if (label) label.textContent = "已复制";
        showToast("已复制今日速览，可直接转发到飞书或微信群");
        setTimeout(() => {
          copyBriefBtn.classList.remove("is-copied");
          if (label) label.textContent = "复制日报";
        }, 2000);
      } catch {
        showToast("浏览器限制了剪贴板权限，请手动复制");
      }
    });
  }

  // -------------------------------------------------------------------------
  // 5. Keyboard Roaming (j / k to step items, o to open, s to bookmark)
  // -------------------------------------------------------------------------
  function visibleRadarItems() {
    return items.filter((el) => !el.hidden && !el.closest(".radar-panel")?.hidden);
  }

  function focusRadarItem(nextIdx, instant = false) {
    const list = visibleRadarItems();
    if (!list.length) return;
    items.forEach((el) => el.classList.remove("is-kbd-active"));
    kbdIndex = ((nextIdx % list.length) + list.length) % list.length;
    const target = list[kbdIndex];
    target.classList.add("is-kbd-active");

    const headerH = siteHeader ? siteHeader.getBoundingClientRect().height : 0;
    const rect = target.getBoundingClientRect();
    const topSafe = headerH + (kbdIndex === 0 ? 110 : 32);
    const bottomSafe = window.innerHeight - 32;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = instant || reduced ? "auto" : "smooth";

    if (rect.top < topSafe) {
      const nextTop = Math.max(0, window.scrollY + rect.top - topSafe);
      window.scrollTo({ top: nextTop, behavior });
    } else if (rect.bottom > bottomSafe) {
      const nextTop = window.scrollY + rect.bottom - bottomSafe;
      window.scrollTo({ top: nextTop, behavior });
    }
  }

  document.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")) return;
    const modalEl = document.getElementById("cmdk-modal");
    if (modalEl && !modalEl.hidden) return;
    if (event.key === "Escape") {
      if (popEl && !popEl.hidden) {
        event.preventDefault();
        closePopover();
        return;
      }
      if (shortcutsModal && !shortcutsModal.hidden) {
        event.preventDefault();
        toggleShortcuts(false);
        return;
      }
    }

    if (event.key === "?") {
      event.preventDefault();
      toggleShortcuts();
      return;
    }

    if (event.key === "t") {
      const toggle = document.getElementById("theme-toggle");
      if (toggle) {
        event.preventDefault();
        toggle.click();
        const isDark = document.documentElement.dataset.theme === "dark";
        showToast(isDark ? "已切换至深色模式" : "已切换至浅色模式");
      }
      return;
    }

    if (shortcutsModal && !shortcutsModal.hidden) return;
    if (!items.length) return;

    if (event.key === "j") {
      event.preventDefault();
      focusRadarItem(kbdIndex + 1, event.repeat);
    } else if (event.key === "k") {
      event.preventDefault();
      focusRadarItem(kbdIndex <= 0 ? visibleRadarItems().length - 1 : kbdIndex - 1, event.repeat);
    } else if (event.key === "Escape" && kbdIndex >= 0) {
      items.forEach((el) => el.classList.remove("is-kbd-active"));
      kbdIndex = -1;
    } else if (event.key === "o" && kbdIndex >= 0) {
      const target = visibleRadarItems()[kbdIndex];
      const link = target?.querySelector(".radar-link");
      if (link) {
        event.preventDefault();
        link.click();
      }
    } else if (event.key === "s" && kbdIndex >= 0) {
      const target = visibleRadarItems()[kbdIndex];
      const btn = target?.querySelector(".radar-bookmark");
      if (btn) {
        event.preventDefault();
        btn.click();
      }
    } else if (event.key === "c" && kbdIndex >= 0) {
      const target = visibleRadarItems()[kbdIndex];
      const btn = target?.querySelector(".radar-copy");
      if (btn) {
        event.preventDefault();
        btn.click();
      }
    }
  });

  // -------------------------------------------------------------------------
  // 6. Glossary Page: Category Filter, Instant Search & Copy Term Link
  // -------------------------------------------------------------------------
  const glossaryGrid = document.getElementById("glossary-grid");
  if (glossaryGrid) {
    const gCards = Array.from(glossaryGrid.querySelectorAll(".glossary-card"));
    const gCatBtns = Array.from(document.querySelectorAll("[data-glossary-cat]"));
    const gInput = document.getElementById("glossary-search-input");
    const gHeroWrap = document.getElementById("glossary-hero-search-wrap");
    const gHeroInput = document.getElementById("glossary-hero-search");
    const gHeroClear = document.getElementById("glossary-hero-clear");
    const gHeroCount = document.getElementById("glossary-hero-count");
    const gHeroResults = document.getElementById("glossary-hero-results");
    const gToolbar = document.getElementById("glossary-toolbar");
    const gEmpty = document.getElementById("glossary-empty");
    let gCat = "all";
    let heroActiveIdx = -1;

    const gIndex = gCards.map((card) => {
      const titleSpans = card.querySelectorAll(".glossary-title > span");
      const name = titleSpans[0]?.textContent?.trim() || card.id;
      const zh = titleSpans[1]?.textContent?.trim() || "";
      const oneLinerEl = card.querySelector(".glossary-oneliner");
      const oneLiner = oneLinerEl
        ? oneLinerEl.textContent.replace(/^一句话/, "").trim()
        : "";
      return {
        id: card.id,
        name,
        zh,
        oneLiner,
        section: card.dataset.section || "global",
        search: card.dataset.glossarySearch || "",
        card,
      };
    });

    function smoothScrollToEl(el, offset = 20) {
      if (!el) return;
      const headerH = siteHeader ? siteHeader.getBoundingClientRect().height : 0;
      const top = Math.max(0, window.scrollY + el.getBoundingClientRect().top - headerH - offset);
      window.scrollTo({
        top,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    }

    function jumpToGlossaryTerm(id) {
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      if (target.hidden) {
        gCat = "all";
        for (const b of gCatBtns) {
          const isAll = b.dataset.glossaryCat === "all";
          b.classList.toggle("is-active", isAll);
          b.setAttribute("aria-pressed", String(isAll));
        }
        if (gInput) gInput.value = "";
        if (gHeroInput) gHeroInput.value = "";
        applyGlossaryFilter();
      }
      smoothScrollToEl(target, 20);
      history.replaceState(null, "", `#${id}`);
      target.classList.remove("is-pulse");
      void target.offsetWidth;
      target.classList.add("is-pulse");
      setTimeout(() => target.classList.remove("is-pulse"), 1500);
    }

    function closeHeroResults() {
      if (!gHeroResults) return;
      gHeroResults.hidden = true;
      heroActiveIdx = -1;
      gHeroInput?.setAttribute("aria-expanded", "false");
    }

    function updateHeroHighlight() {
      if (!gHeroResults) return;
      const opts = Array.from(gHeroResults.querySelectorAll(".glossary-hero-result-item"));
      opts.forEach((opt, idx) => {
        const active = idx === heroActiveIdx;
        opt.classList.toggle("is-selected", active);
        opt.setAttribute("aria-selected", String(active));
      });
    }

    function renderHeroResults(rawQuery) {
      if (!gHeroResults || !gHeroInput) return;
      const q = rawQuery.trim().toLowerCase();
      if (gHeroClear) gHeroClear.hidden = !q;

      if (!q) {
        if (gHeroCount) gHeroCount.textContent = `${gIndex.length} 词条`;
        closeHeroResults();
        return;
      }

      const tokens = q.split(/\s+/).filter(Boolean);
      const matches = gIndex.filter((item) => tokens.every((t) => item.search.includes(t)));
      if (gHeroCount) gHeroCount.textContent = `命中 ${matches.length} 条`;

      gHeroResults.innerHTML = "";
      heroActiveIdx = -1;

      if (!matches.length) {
        const empty = document.createElement("div");
        empty.className = "glossary-hero-result-empty";
        empty.textContent = `未找到「${rawQuery.trim()}」相关术语，试试 JEPA、DiT、MCP、MoE 或 Sandbox`;
        gHeroResults.appendChild(empty);
      } else {
        for (const item of matches.slice(0, 6)) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "glossary-hero-result-item";
          btn.setAttribute("role", "option");
          btn.setAttribute("aria-selected", "false");
          btn.dataset.section = item.section;
          btn.dataset.resultId = item.id;

          const head = document.createElement("span");
          head.className = "glossary-hero-result-head";
          const dot = document.createElement("i");
          dot.className = "sec-dot";
          dot.setAttribute("aria-hidden", "true");
          const title = document.createElement("strong");
          title.textContent = item.name;
          head.append(dot, title);
          if (item.zh && item.zh !== item.name) {
            const zh = document.createElement("span");
            zh.className = "glossary-hero-result-zh";
            zh.textContent = item.zh;
            head.appendChild(zh);
          }

          const desc = document.createElement("span");
          desc.className = "glossary-hero-result-desc";
          desc.textContent = item.oneLiner;

          btn.append(head, desc);
          btn.addEventListener("click", () => {
            closeHeroResults();
            jumpToGlossaryTerm(item.id);
          });
          gHeroResults.appendChild(btn);
        }

        const foot = document.createElement("button");
        foot.type = "button";
        foot.className = "glossary-hero-result-foot";
        foot.textContent = `在下方词典中查看全部 ${matches.length} 条筛选结果 ↵`;
        foot.addEventListener("click", () => {
          closeHeroResults();
          smoothScrollToEl(gToolbar, 14);
        });
        gHeroResults.appendChild(foot);
      }

      gHeroResults.hidden = false;
      gHeroInput.setAttribute("aria-expanded", "true");
    }

    function applyGlossaryFilter() {
      const q = (gInput?.value || "").trim().toLowerCase();
      const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
      let visible = 0;
      for (const card of gCards) {
        let show = true;
        if (gCat === "hot" && card.dataset.hot !== "true") show = false;
        else if (gCat !== "all" && gCat !== "hot" && card.dataset.cat !== gCat) show = false;
        if (show && tokens.length) {
          const hay = card.dataset.glossarySearch || "";
          if (!tokens.every((t) => hay.includes(t))) show = false;
        }
        card.hidden = !show;
        if (show) visible++;
      }
      if (gEmpty) gEmpty.hidden = visible > 0;
      if (gHeroCount) {
        gHeroCount.textContent = q ? `命中 ${visible} 条` : `${gIndex.length} 词条`;
      }
    }

    for (const btn of gCatBtns) {
      btn.addEventListener("click", () => {
        gCat = btn.dataset.glossaryCat || "all";
        for (const b of gCatBtns) {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        }
        applyGlossaryFilter();
      });
    }

    gInput?.addEventListener("input", () => {
      if (gHeroInput && gHeroInput.value !== gInput.value) {
        gHeroInput.value = gInput.value;
      }
      if (gHeroClear) gHeroClear.hidden = !gInput.value.trim();
      applyGlossaryFilter();
    });

    gHeroInput?.addEventListener("input", () => {
      if (gInput) gInput.value = gHeroInput.value;
      if (gHeroInput.value.trim() && gCat !== "all") {
        gCat = "all";
        for (const b of gCatBtns) {
          const isAll = b.dataset.glossaryCat === "all";
          b.classList.toggle("is-active", isAll);
          b.setAttribute("aria-pressed", String(isAll));
        }
      }
      applyGlossaryFilter();
      renderHeroResults(gHeroInput.value);
    });

    gHeroInput?.addEventListener("focus", () => {
      if (gHeroInput.value.trim()) renderHeroResults(gHeroInput.value);
    });

    gHeroInput?.addEventListener("keydown", (event) => {
      const opts = gHeroResults && !gHeroResults.hidden
        ? Array.from(gHeroResults.querySelectorAll(".glossary-hero-result-item"))
        : [];
      if (event.key === "ArrowDown" && opts.length) {
        event.preventDefault();
        heroActiveIdx = (heroActiveIdx + 1) % opts.length;
        updateHeroHighlight();
      } else if (event.key === "ArrowUp" && opts.length) {
        event.preventDefault();
        heroActiveIdx = (heroActiveIdx - 1 + opts.length) % opts.length;
        updateHeroHighlight();
      } else if (event.key === "Enter") {
        if (heroActiveIdx >= 0 && opts[heroActiveIdx]) {
          event.preventDefault();
          const id = opts[heroActiveIdx].dataset.resultId;
          closeHeroResults();
          jumpToGlossaryTerm(id);
        } else if (gHeroInput.value.trim()) {
          event.preventDefault();
          closeHeroResults();
          smoothScrollToEl(gToolbar, 14);
        }
      } else if (event.key === "Escape") {
        if (gHeroResults && !gHeroResults.hidden) {
          event.preventDefault();
          closeHeroResults();
        } else if (gHeroInput.value) {
          event.preventDefault();
          gHeroInput.value = "";
          if (gInput) gInput.value = "";
          applyGlossaryFilter();
          renderHeroResults("");
        }
      }
    });

    gHeroClear?.addEventListener("click", () => {
      if (gHeroInput) gHeroInput.value = "";
      if (gInput) gInput.value = "";
      applyGlossaryFilter();
      renderHeroResults("");
      gHeroInput?.focus();
    });

    document.addEventListener("click", (event) => {
      if (gHeroWrap && !gHeroWrap.contains(event.target)) {
        closeHeroResults();
      }
    });

    glossaryGrid.addEventListener("click", async (event) => {
      const shareBtn = event.target.closest(".glossary-share[data-copy-anchor]");
      if (!shareBtn) return;
      const id = shareBtn.dataset.copyAnchor;
      const shareUrl = `${window.location.origin}${window.location.pathname}#${id}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast(`已复制词条链接 #${id}，可直接发给同事`);
      } catch {
        window.location.hash = id;
        showToast(`已定位到词条 #${id}`);
      }
    });

    // Blueprint tabs & jump-to-term highlight linkage
    const bpTabs = Array.from(document.querySelectorAll("[data-blueprint-tab]"));
    const bpPanels = Array.from(document.querySelectorAll("[data-blueprint-panel]"));
    for (const tab of bpTabs) {
      tab.addEventListener("click", () => {
        const key = tab.dataset.blueprintTab;
        for (const t of bpTabs) {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        }
        for (const p of bpPanels) {
          p.hidden = p.dataset.blueprintPanel !== key;
        }
      });
    }

    // Decision matrix tabs
    const mxTabs = Array.from(document.querySelectorAll("[data-matrix-tab]"));
    const mxPanels = Array.from(document.querySelectorAll("[data-matrix-panel]"));
    for (const tab of mxTabs) {
      tab.addEventListener("click", () => {
        const key = tab.dataset.matrixTab;
        for (const t of mxTabs) {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        }
        for (const p of mxPanels) {
          p.hidden = p.dataset.matrixPanel !== key;
        }
      });
    }

    document.addEventListener("click", (event) => {
      const jump = event.target.closest("[data-jump-term]");
      if (!jump) return;
      const id = jump.dataset.jumpTerm;
      if (!id || !document.getElementById(id)) return;
      event.preventDefault();
      closeHeroResults();
      jumpToGlossaryTerm(id);
    });
  }

  // -------------------------------------------------------------------------
  // Global Cmd+K / Ctrl+K / '/' Command Palette
  // -------------------------------------------------------------------------
  const modal = document.getElementById("cmdk-modal");
  const cmdkInput = document.getElementById("cmdk-input");
  const cmdkResults = document.getElementById("cmdk-results");
  const cmdkStatus = document.getElementById("cmdk-status");

  if (!modal || !cmdkInput || !cmdkResults || !cmdkStatus) return;

  let indexEntries = null;
  let indexLoading = null;
  let selectedIdx = -1;
  let lastFocused = null;

  async function ensureIndex() {
    if (indexEntries) return indexEntries;
    if (!indexLoading) {
      cmdkStatus.textContent = "正在加载全站情报索引…";
      indexLoading = fetch(modal.dataset.index || "/index.json")
        .then((r) => {
          if (!r.ok) throw new Error("fetch failed");
          return r.json();
        })
        .then((data) => {
          indexEntries = Array.isArray(data) ? data : [];
          return indexEntries;
        })
        .catch(() => {
          indexLoading = null;
          cmdkStatus.textContent = "索引加载失败，请稍后重试。";
          return null;
        });
    }
    return indexLoading;
  }

  function scoreEntry(entry, tokens) {
    const title = (entry.title || "").toLowerCase();
    const content = (entry.content || entry.summary || "").toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      const inTitle = title.includes(tok);
      const inContent = content.includes(tok);
      if (!inTitle && !inContent) return 0;
      score += inTitle ? 5 : 1;
    }
    return score;
  }

  function renderCmdk(entries, query) {
    cmdkResults.replaceChildren();
    selectedIdx = -1;

    if (!entries) return;
    const q = query.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    let matches;
    if (!tokens.length) {
      matches = entries.slice(0, 8);
      cmdkStatus.textContent = `最近更新（共 ${entries.length} 条可搜，输入关键词即时过滤）`;
    } else {
      matches = entries
        .map((e) => ({ entry: e, score: scoreEntry(e, tokens) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score || (b.entry.date || "").localeCompare(a.entry.date || ""))
        .slice(0, 15)
        .map((x) => x.entry);
      cmdkStatus.textContent = matches.length
        ? `找到 ${matches.length} 条相关情报`
        : "没有找到匹配内容，试试更短的关键词（如 DeepSeek、Qwen、Agent）。";
    }

    for (const item of matches) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = item.permalink || "#";
      if (/^https?:\/\//i.test(a.href) && new URL(a.href).origin !== window.location.origin) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      a.dataset.trackRead = a.href;

      const sec = TOPIC_TO_SECTION[item.topic] || "global";
      a.dataset.section = sec;

      const meta = document.createElement("span");
      meta.className = "cmdk-meta";
      const dot = document.createElement("i");
      dot.className = "sec-dot";
      dot.setAttribute("aria-hidden", "true");
      meta.append(dot);
      if (item.topic) {
        const topicSpan = document.createElement("span");
        topicSpan.textContent = item.topic;
        meta.append(topicSpan);
      }
      if (item.date) {
        const time = document.createElement("time");
        time.textContent = item.date;
        meta.append(time);
      }

      const title = document.createElement("span");
      title.className = "cmdk-item-title";
      title.textContent = item.title || "";

      a.append(meta, title);
      if (item.summary) {
        const desc = document.createElement("small");
        desc.className = "cmdk-item-desc";
        desc.textContent = item.summary;
        a.append(desc);
      }

      li.append(a);
      cmdkResults.append(li);
    }
  }

  function highlightSelected(links) {
    links.forEach((l, i) => {
      const active = i === selectedIdx;
      l.classList.toggle("is-selected", active);
      if (active) l.scrollIntoView({ block: "nearest" });
    });
  }

  async function openCmdk(prefill = "") {
    if (!modal.hidden) return;
    closePopover();
    toggleShortcuts(false);
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("cmdk-open");
    cmdkInput.value = prefill;
    cmdkInput.focus();
    const data = await ensureIndex();
    renderCmdk(data, prefill);
  }

  function closeCmdk() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("cmdk-open");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  for (const trigger of document.querySelectorAll("[data-open-cmdk]")) {
    trigger.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      openCmdk();
    });
  }

  modal.addEventListener("click", (event) => {
    if (event.target === modal || event.target.closest("[data-close-cmdk]")) {
      closeCmdk();
    }
  });

  cmdkInput.addEventListener("input", () => {
    renderCmdk(indexEntries, cmdkInput.value);
  });

  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (modal.hidden) openCmdk();
      else closeCmdk();
      return;
    }

    if (
      modal.hidden &&
      event.key === "/" &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")
    ) {
      event.preventDefault();
      openCmdk();
      return;
    }

    if (modal.hidden) return;

    const links = Array.from(cmdkResults.querySelectorAll("a"));
    if (event.key === "Escape") {
      event.preventDefault();
      closeCmdk();
    } else if (event.key === "ArrowDown" && links.length) {
      event.preventDefault();
      selectedIdx = (selectedIdx + 1) % links.length;
      highlightSelected(links);
    } else if (event.key === "ArrowUp" && links.length) {
      event.preventDefault();
      selectedIdx = selectedIdx <= 0 ? links.length - 1 : selectedIdx - 1;
      highlightSelected(links);
    } else if (event.key === "Enter") {
      const target = selectedIdx >= 0 ? links[selectedIdx] : links[0];
      if (target) {
        event.preventDefault();
        target.click();
        closeCmdk();
      }
    }
  });
})();
