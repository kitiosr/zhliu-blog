#!/usr/bin/env python3
"""Fetch recent AI frontier papers and engineering posts, optionally distill via an OpenAI-compatible LLM,
and write structured data to data/frontier_feed.json for Hugo's /topics/frontier/ page.

Zero external dependencies (Python 3 stdlib only).

Environment variables:
  LLM_API_KEY   Optional. OpenAI-compatible API key. Without it, raw summaries are kept.
  LLM_BASE_URL  Optional. Defaults to https://api.openai.com/v1
  LLM_MODEL     Optional. Defaults to gpt-4o-mini
"""

from __future__ import annotations

import argparse
import datetime as dt
import email.utils
import gzip
import html
import json
import os
import re
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT_PATH = ROOT / "data" / "frontier_feed.json"
USER_AGENT = "zhliu-blog-frontier-radar/1.0 (+https://zhliu.com/topics/frontier/)"

HF_DAILY_PAPERS_URL = "https://huggingface.co/api/daily_papers?limit=25"
RSS_FEEDS = [
    ("OpenAI", "https://openai.com/news/rss.xml"),
    ("Google DeepMind", "https://deepmind.google/blog/rss.xml"),
    ("Hugging Face", "https://huggingface.co/blog/feed.xml"),
    ("Simon Willison", "https://simonwillison.net/atom/entries/"),
]

MAX_PAPERS = 6
MAX_PER_BLOG = 2
MAX_TOTAL_ITEMS = 12
MAX_AGE_DAYS = 45

SYSTEM_PROMPT = """你是技术博客「zhliu's AI Blog」的编辑助手，负责为「AI 前沿」专题提炼外部论文和工程文章。
文风要求：克制、准确、工程视角，避免营销词和夸张句式（不要用“重磅”“颠覆”“革命性”等词）。

请根据输入内容，严格输出一个 JSON 对象，不要包含额外文字或代码块标记：
{
  "title": "简明中文标题（保留 LLM、Agent、RAG、MCP、vLLM、ReAct 等专业英文词，尽量不超过 34 个字）",
  "takeaway": "1-2 句中文工程提炼（60-110 字）：说清它解决什么具体问题、关键机制或实验结论，以及对工程实践的启发。",
  "tags": ["1-2 个简短标签，如 论文、Agent、大模型、RAG、推理、评测、开源、多模态、Infra、AI 编程"]
}"""


def fetch_bytes(url: str, timeout: int = 15) -> bytes:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json, application/xml, text/xml, application/atom+xml, */*",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
        encoding = (resp.headers.get("Content-Encoding") or "").lower()
        if encoding == "gzip" or raw[:2] == b"\x1f\x8b":
            raw = gzip.decompress(raw)
        return raw


def clean_text(raw: str, max_len: int = 240) -> str:
    if not raw:
        return ""
    text = html.unescape(raw)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > max_len:
        cut = text[:max_len].rsplit(" ", 1)[0]
        text = (cut if len(cut) > max_len * 0.6 else text[:max_len]).rstrip(".,;: ") + "…"
    return text


def parse_date(raw: str) -> str:
    if not raw:
        return ""
    raw = raw.strip()
    # Try ISO 8601 first
    iso_candidate = raw.replace("Z", "+00:00")
    try:
        return dt.datetime.fromisoformat(iso_candidate).astimezone(dt.timezone.utc).strftime("%Y-%m-%d")
    except ValueError:
        pass
    # Try RFC 2822 (RSS pubDate)
    try:
        parsed = email.utils.parsedate_to_datetime(raw)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=dt.timezone.utc)
        return parsed.astimezone(dt.timezone.utc).strftime("%Y-%m-%d")
    except (TypeError, ValueError):
        pass
    match = re.search(r"(\d{4}-\d{2}-\d{2})", raw)
    return match.group(1) if match else ""


def is_recent(date_str: str, max_days: int = MAX_AGE_DAYS) -> bool:
    if not date_str:
        return False
    try:
        d = dt.date.fromisoformat(date_str)
    except ValueError:
        return False
    today = dt.datetime.now(dt.timezone.utc).date()
    return (today - d).days <= max_days


def normalize_url(url: str) -> str:
    return url.strip().rstrip("/")


def fetch_hf_papers() -> list[dict]:
    items: list[dict] = []
    try:
        payload = json.loads(fetch_bytes(HF_DAILY_PAPERS_URL).decode("utf-8", errors="replace"))
    except Exception as exc:
        print(f"[warn] HF Daily Papers fetch failed: {exc}", file=sys.stderr)
        return items

    for entry in payload:
        paper = entry.get("paper") or {}
        paper_id = (paper.get("id") or "").strip()
        title = clean_text(entry.get("title") or paper.get("title") or "", max_len=200)
        if not paper_id or not title:
            continue
        url = f"https://arxiv.org/abs/{paper_id}"
        code_url = (paper.get("githubRepo") or paper.get("projectPage") or "").strip()
        date_str = parse_date(
            entry.get("publishedAt")
            or paper.get("submittedOnDailyAt")
            or paper.get("publishedAt")
            or ""
        )
        raw_summary = (paper.get("ai_summary") or entry.get("summary") or paper.get("summary") or "").strip()
        keywords = [str(k).strip() for k in (paper.get("ai_keywords") or [])[:3] if str(k).strip()]
        items.append(
            {
                "title": title,
                "original_title": title,
                "url": url,
                "code_url": code_url,
                "source": "HF Daily Papers",
                "source_type": "paper",
                "date": date_str,
                "upvotes": int(paper.get("upvotes") or 0),
                "raw_summary": clean_text(raw_summary, max_len=900),
                "takeaway": clean_text(raw_summary, max_len=200),
                "tags": ["论文"] + keywords[:1],
                "llm_summarized": False,
            }
        )

    items.sort(key=lambda x: (x["upvotes"], x["date"]), reverse=True)
    return items[:MAX_PAPERS]


def local_name(tag: str) -> str:
    return tag.split("}", 1)[-1] if "}" in tag else tag


def child_text(elem: ET.Element, *names: str) -> str:
    wanted = set(names)
    for child in elem:
        if local_name(child.tag) in wanted:
            text = "".join(child.itertext()).strip()
            if text:
                return text
    return ""


def extract_atom_link(elem: ET.Element) -> str:
    fallback = ""
    for child in elem:
        if local_name(child.tag) == "link":
            href = (child.attrib.get("href") or "").strip()
            rel = (child.attrib.get("rel") or "alternate").strip()
            if href and rel == "alternate":
                return href
            if href and not fallback:
                fallback = href
    return fallback


def fetch_rss_feed(source_name: str, feed_url: str) -> list[dict]:
    items: list[dict] = []
    try:
        raw = fetch_bytes(feed_url)
        root = ET.fromstring(raw)
    except Exception as exc:
        print(f"[warn] RSS fetch failed for {source_name} ({feed_url}): {exc}", file=sys.stderr)
        return items

    root_tag = local_name(root.tag).lower()
    nodes: list[ET.Element] = []
    if root_tag == "rss":
        for ch in root:
            if local_name(ch.tag).lower() == "channel":
                nodes = [n for n in ch if local_name(n.tag).lower() == "item"]
                break
    elif root_tag == "feed":
        nodes = [n for n in root if local_name(n.tag).lower() == "entry"]

    for node in nodes:
        title = clean_text(child_text(node, "title"), max_len=200)
        if root_tag == "feed":
            url = extract_atom_link(node)
            date_str = parse_date(child_text(node, "published", "updated"))
            summary = child_text(node, "summary", "content")
        else:
            url = child_text(node, "link")
            date_str = parse_date(child_text(node, "pubDate", "date"))
            summary = child_text(node, "description", "encoded", "summary")

        if not title or not url or not is_recent(date_str):
            continue

        cleaned = clean_text(summary, max_len=900)
        items.append(
            {
                "title": title,
                "original_title": title,
                "url": url,
                "code_url": "",
                "source": source_name,
                "source_type": "blog",
                "date": date_str,
                "upvotes": 0,
                "raw_summary": cleaned,
                "takeaway": clean_text(cleaned, max_len=200),
                "tags": ["前沿动态"],
                "llm_summarized": False,
            }
        )
        if len(items) >= MAX_PER_BLOG:
            break

    return items


def distill_with_llm(item: dict, api_key: str, base_url: str, model: str) -> dict | None:
    endpoint = base_url.rstrip("/") + "/chat/completions"
    user_content = (
        f"来源：{item['source']}（{'论文' if item['source_type'] == 'paper' else '工程博客'}）\n"
        f"原标题：{item['original_title']}\n"
        f"摘要/内容：{item.get('raw_summary') or item.get('takeaway') or '（无正文摘要，仅根据标题简述）'}"
    )
    body = json.dumps(
        {
            "model": model,
            "temperature": 0.2,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_content},
            ],
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        endpoint,
        data=body,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": USER_AGENT,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        content = data["choices"][0]["message"]["content"].strip()
        # Strip optional markdown code fences
        content = re.sub(r"^```(?:json)?\s*|\s*```$", "", content, flags=re.S).strip()
        match = re.search(r"\{.*\}", content, flags=re.S)
        parsed = json.loads(match.group(0) if match else content)
        title = clean_text(str(parsed.get("title") or ""), max_len=80)
        takeaway = clean_text(str(parsed.get("takeaway") or ""), max_len=200)
        tags = [clean_text(str(t), max_len=16) for t in (parsed.get("tags") or []) if str(t).strip()][:2]
        if not title or not takeaway:
            return None
        return {"title": title, "takeaway": takeaway, "tags": tags}
    except Exception as exc:
        print(f"[warn] LLM distill failed for {item['url']}: {exc}", file=sys.stderr)
        return None


def load_existing() -> tuple[dict, dict[str, dict]]:
    if not OUTPUT_PATH.exists():
        return {}, {}
    try:
        data = json.loads(OUTPUT_PATH.read_text(encoding="utf-8"))
        return data, {normalize_url(i["url"]): i for i in data.get("items", []) if i.get("url")}
    except Exception as exc:
        print(f"[warn] Failed to read existing feed: {exc}", file=sys.stderr)
        return {}, {}


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch and distill AI frontier items.")
    parser.add_argument("--dry-run", action="store_true", help="Print result without writing file.")
    parser.add_argument("--max-items", type=int, default=MAX_TOTAL_ITEMS, help="Max items to keep.")
    args = parser.parse_args()

    existing_doc, existing_by_url = load_existing()
    fetched: list[dict] = []
    fetched.extend(fetch_hf_papers())
    for name, url in RSS_FEEDS:
        fetched.extend(fetch_rss_feed(name, url))

    # Deduplicate by normalized URL, keeping newest fetched metadata
    merged: dict[str, dict] = {}
    for item in fetched:
        key = normalize_url(item["url"])
        prev = existing_by_url.get(key)
        if prev and prev.get("llm_summarized"):
            # Reuse cached LLM distillation while refreshing dynamic metadata like upvotes/code_url
            reused = dict(prev)
            reused["upvotes"] = max(int(prev.get("upvotes") or 0), int(item.get("upvotes") or 0))
            if item.get("code_url") and not reused.get("code_url"):
                reused["code_url"] = item["code_url"]
            merged[key] = reused
        else:
            merged[key] = item

    # Retain recent existing items if a transient network glitch dropped a feed
    for key, prev in existing_by_url.items():
        if key not in merged and is_recent(prev.get("date", "")):
            merged[key] = prev

    # Sort: newest date first, then upvotes descending, then papers before blogs
    candidates = sorted(
        merged.values(),
        key=lambda x: (
            x.get("date", ""),
            int(x.get("upvotes") or 0),
            1 if x.get("source_type") == "paper" else 0,
        ),
        reverse=True,
    )[: args.max_items]

    api_key = (os.environ.get("LLM_API_KEY") or "").strip()
    base_url = (os.environ.get("LLM_BASE_URL") or "https://api.openai.com/v1").strip()
    model = (os.environ.get("LLM_MODEL") or "gpt-4o-mini").strip()

    distilled_count = 0
    for item in candidates:
        if api_key and not item.get("llm_summarized"):
            result = distill_with_llm(item, api_key, base_url, model)
            if result:
                item["title"] = result["title"]
                item["takeaway"] = result["takeaway"]
                if result["tags"]:
                    item["tags"] = result["tags"]
                item["llm_summarized"] = True
                distilled_count += 1
        # Strip transient raw_summary before persisting
        item.pop("raw_summary", None)

    if existing_doc.get("items") == candidates and OUTPUT_PATH.exists():
        print(f"No changes in {len(candidates)} items; keeping {OUTPUT_PATH} untouched.")
        return 0

    tz_cn = dt.timezone(dt.timedelta(hours=8))
    output = {
        "updated_at": dt.datetime.now(tz_cn).strftime("%Y-%m-%d %H:%M"),
        "llm_enabled": bool(api_key or any(i.get("llm_summarized") for i in candidates)),
        "items": candidates,
    }

    if args.dry_run:
        print(json.dumps(output, ensure_ascii=False, indent=2))
        return 0

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"Wrote {len(candidates)} items to {OUTPUT_PATH} "
        f"(newly LLM-distilled: {distilled_count}, total LLM-distilled: "
        f"{sum(1 for i in candidates if i.get('llm_summarized'))})."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
