// PaperMod bundles this entry point with Fuse and generates the search index.
// Keeps the local index.json + Fuse approach while adding: URL ?q= restore and
// sync (no history entries per keystroke), title-first ranking over fuzzy body
// matches, and keyboard navigation (ArrowUp/Down, Escape, Enter).
import * as params from "@params";

const input = document.getElementById("searchInput");
const results = document.getElementById("searchResults");
const status = document.querySelector(".search-status");
const retry = document.getElementById("retry-search");
const searchBox = document.querySelector(".searchbox");

const QUERY_PARAM = "q";

let fuse = null;
let initialQuery = null; // captured once, so a retry does not clobber user input
let debounceTimer = null;

const defaultFuseOptions = {
  ignoreLocation: true,
  threshold: 0.3,
  keys: [
    { name: "title", weight: 3 },
    { name: "summary", weight: 1 },
    { name: "content", weight: 1 },
  ],
};

// Respect any fuseOpts configured in site config while keeping sensible defaults.
function buildFuseOptions() {
  const o = params.fuseOpts;
  if (!o) return defaultFuseOptions;
  return {
    ...defaultFuseOptions,
    isCaseSensitive: o.iscasesensitive ?? false,
    includeScore: o.includescore ?? false,
    includeMatches: o.includematches ?? false,
    minMatchCharLength: o.minmatchcharlength ?? 1,
    shouldSort: o.shouldsort ?? true,
    findAllMatches: o.findallmatches ?? false,
    threshold: o.threshold ?? defaultFuseOptions.threshold,
    distance: o.distance ?? 100,
    ignoreLocation: o.ignorelocation ?? true,
    keys: o.keys ?? defaultFuseOptions.keys,
  };
}

// Set or remove ?q= in the address bar without adding a history entry and
// without dropping any other query parameters.
function setQueryParam(value) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(QUERY_PARAM, value);
  else url.searchParams.delete(QUERY_PARAM);
  history.replaceState(history.state, "", url.toString());
}

function readQueryParam() {
  return new URLSearchParams(window.location.search).get(QUERY_PARAM) || "";
}

// A title hit means the query (or any of its whitespace-separated tokens)
// appears in the title; used to rank title matches above body-only fuzzy hits.
function titleContains(item, query) {
  const title = (item.title || "").toLowerCase();
  const q = query.toLowerCase();
  if (!q) return false;
  if (title.includes(q)) return true;
  return q.split(/\s+/).filter(Boolean).some((token) => title.includes(token));
}

function sortTitleFirst(hits, query) {
  const inTitle = [];
  const inBody = [];
  for (const hit of hits) {
    (titleContains(hit.item, query) ? inTitle : inBody).push(hit);
  }
  return inTitle.concat(inBody);
}

// Render user-controlled text via the text API only — never innerHTML.
function render(hits) {
  results.replaceChildren();
  for (const { item } of hits) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.href = item.permalink || "";
    if (/^https?:\/\//i.test(link.href) && new URL(link.href).origin !== window.location.origin) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }

    if (item.date || item.topic) {
      const meta = document.createElement("span");
      meta.className = "search-meta";
      if (item.date) {
        const time = document.createElement("time");
        time.textContent = item.date;
        meta.append(time);
      }
      if (item.topic) {
        const topic = document.createElement("span");
        topic.textContent = item.topic;
        meta.append(topic);
      }
      link.append(meta);
    }

    const title = document.createElement("span");
    title.className = "search-title";
    title.textContent = item.title || "";
    link.append(title);

    if (item.summary) {
      const summary = document.createElement("small");
      summary.className = "search-summary";
      summary.textContent = item.summary;
      link.append(summary);
    }

    li.append(link);
    results.append(li);
  }
}

function runSearch() {
  clearTimeout(debounceTimer);
  debounceTimer = null;
  const query = input.value.trim();
  if (!query) {
    render([]);
    status.textContent = "输入关键词，例如 Agent、RAG 或工具调用。";
    return;
  }
  if (!fuse) return;
  const hits = sortTitleFirst(fuse.search(query), query);
  render(hits);
  status.textContent = hits.length
    ? `找到 ${hits.length} 篇相关文章`
    : "未找到相关文章，试试其他关键词。";
}

function scheduleSearch() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(runSearch, 120);
}

async function loadIndex() {
  retry.hidden = true;
  status.textContent = "正在加载搜索索引…";
  try {
    const response = await fetch(input.dataset.index || "../index.json");
    if (!response.ok) throw new Error("Search index unavailable");
    fuse = new Fuse(await response.json(), buildFuseOptions());
    input.disabled = false;
    if (initialQuery === null) {
      initialQuery = readQueryParam().trim();
      if (initialQuery) input.value = initialQuery;
    }
    input.focus();
    runSearch();
  } catch {
    status.textContent = "搜索索引加载失败，请检查网络后重试。";
    retry.hidden = false;
  }
}

if (input && results && status && retry && searchBox) {
  function handleInput() {
    setQueryParam(input.value.trim());
    scheduleSearch();
  }
  input.addEventListener("input", (event) => {
    if (!event.isComposing) handleInput();
  });
  input.addEventListener("compositionend", handleInput);

  // Native "clear" button on type=search inputs.
  input.addEventListener("search", () => {
    if (!input.value) {
      setQueryParam("");
      runSearch();
    }
  });

  retry.addEventListener("click", loadIndex);

  searchBox.addEventListener("keydown", (event) => {
    if (!fuse || event.isComposing) return;
    const active = document.activeElement;
    if (active === input && debounceTimer !== null && ["Enter", "ArrowDown"].includes(event.key)) {
      runSearch();
    }
    const links = Array.from(results.querySelectorAll("a"));
    const index = links.indexOf(active);

    switch (event.key) {
      case "Escape":
        if (input.value) input.value = "";
        setQueryParam("");
        input.focus();
        runSearch();
        break;
      case "ArrowDown":
        event.preventDefault();
        if (active === input) links[0]?.focus();
        else if (index !== -1 && index + 1 < links.length) links[index + 1].focus();
        break;
      case "ArrowUp":
        if (index >= 0) {
          event.preventDefault();
          if (index === 0) input.focus();
          else links[index - 1].focus();
        }
        break;
      case "Enter":
        // Enter on the input jumps to the first result; Enter on a link is the
        // browser's native navigation, so it is left untouched.
        if (active === input && links[0]) {
          event.preventDefault();
          links[0].click();
        }
        break;
      case "ArrowRight":
        if (index !== -1) {
          event.preventDefault();
          links[index].click();
        }
        break;
    }
  });

  loadIndex();
}
