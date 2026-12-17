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
  const toastEl = document.getElementById("radar-toast");

  let activeMode = "all";
  let toastTimer = null;
  let kbdIndex = -1;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
      toastTimer = setTimeout(() => {
        toastEl.hidden = true;
      }, 220);
    }, 2200);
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

    document.addEventListener("click", (event) => {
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

    filterInput?.addEventListener("input", applyBoardFilter);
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
    const syncHours = [8, 13, 20];
    function updateCountdown() {
      // Shift UTC timestamp to UTC+8
      const nowUtc = Date.now();
      const bjt = new Date(nowUtc + 8 * 3600 * 1000);
      const h = bjt.getUTCHours();
      const m = bjt.getUTCMinutes();
      const s = bjt.getUTCSeconds();
      const curSec = h * 3600 + m * 60 + s;
      let nextSec = syncHours.map((hr) => hr * 3600).find((t) => t > curSec);
      if (nextSec === undefined) nextSec = syncHours[0] * 3600 + 86400;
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
    const gEmpty = document.getElementById("glossary-empty");
    let gCat = "all";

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

    gInput?.addEventListener("input", applyGlossaryFilter);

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
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      event.preventDefault();

      // Ensure target card isn't hidden by an active category/search filter
      if (target.hidden) {
        gCat = "all";
        for (const b of gCatBtns) {
          const isAll = b.dataset.glossaryCat === "all";
          b.classList.toggle("is-active", isAll);
          b.setAttribute("aria-pressed", String(isAll));
        }
        if (gInput) gInput.value = "";
        applyGlossaryFilter();
      }

      const headerH = siteHeader ? siteHeader.getBoundingClientRect().height : 0;
      const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerH - 20);
      window.scrollTo({
        top,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
      history.replaceState(null, "", `#${id}`);

      target.classList.remove("is-pulse");
      void target.offsetWidth;
      target.classList.add("is-pulse");
      setTimeout(() => target.classList.remove("is-pulse"), 1500);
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

  async function openCmdk() {
    if (!modal.hidden) return;
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("cmdk-open");
    cmdkInput.value = "";
    cmdkInput.focus();
    const data = await ensureIndex();
    renderCmdk(data, "");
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
