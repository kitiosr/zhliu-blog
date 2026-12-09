// PaperMod bundles this entry point with Fuse and generates the search index.
import * as params from "@params";

const input = document.getElementById("searchInput");
const results = document.getElementById("searchResults");
const status = document.querySelector(".search-status");
const retry = document.getElementById("retry-search");
let fuse;

function search() {
  const query = input.value.trim();
  const hits = query ? fuse.search(query) : [];
  results.replaceChildren();
  for (const { item } of hits) {
    const li = document.createElement("li");
    const link = document.createElement("a");
    link.textContent = item.title;
    link.href = item.permalink;
    li.append(link);
    results.append(li);
  }
  status.textContent = !query ? "输入关键词，例如 Agent、RAG 或工具调用。"
    : hits.length ? `找到 ${hits.length} 篇相关文章` : "未找到相关文章，试试其他关键词。";
}

async function loadIndex() {
  retry.hidden = true;
  status.textContent = "正在加载搜索索引…";
  try {
    const response = await fetch("../index.json");
    if (!response.ok) throw new Error("Search index unavailable");
    fuse = new Fuse(await response.json(), {
      keys: ["title", "permalink", "summary", "content"],
      ignoreLocation: true,
      threshold: 0.2,
      ...params.fuseOpts
    });
    input.disabled = false;
    input.focus();
    search();
  } catch {
    status.textContent = "搜索索引加载失败，请检查网络后重试。";
    retry.hidden = false;
  }
}

input.addEventListener("input", search);
retry.addEventListener("click", loadIndex);
document.querySelector(".searchbox").addEventListener("keydown", event => {
  const active = document.activeElement;
  if (!fuse) return;
  if (event.key === "Escape") {
    input.value = "";
    input.focus();
    search();
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    (active === input ? results.firstElementChild : active.parentElement.nextElementSibling)?.firstElementChild.focus();
  } else if (event.key === "ArrowUp" && active !== input) {
    event.preventDefault();
    (active.parentElement.previousElementSibling?.firstElementChild || input).focus();
  } else if (event.key === "ArrowRight" && active !== input) {
    active.click();
  }
});
loadIndex();
