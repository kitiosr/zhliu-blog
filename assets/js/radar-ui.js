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

  let activeMode = "all";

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
        if (savedSet.has(url)) savedSet.delete(url);
        else savedSet.add(url);
        writeList(SAVED_KEY, savedSet);
        syncItemStates();
        applyBoardFilter();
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
