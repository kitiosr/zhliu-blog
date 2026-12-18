#!/usr/bin/env python3
"""Fetch and incrementally LLM-distill 5 AI engineering radar modules:
  1. china      - 国内大模型动态 (Qwen blog, QbitAI filtered RSS, HF Chinese lab drops)
  2. global     - 海外前沿动态 (OpenAI, Google DeepMind, Hugging Face, Simon Willison)
  3. papers     - 论文速递 (Hugging Face Daily Papers)
  4. opensource - 开源雷达 (GitHub trending AI repos + key AI infra releases)
  5. community  - 社区热议 (Hacker News high-signal AI discussions)

Zero external dependencies (Python 3 stdlib only).

Environment variables:
  LLM_API_KEY   Optional. OpenAI-compatible API key for Chinese engineering distillation.
  LLM_BASE_URL  Optional. Defaults to https://api.openai.com/v1
  LLM_MODEL     Optional. Defaults to gpt-4o-mini
  GITHUB_TOKEN  Optional. Raises GitHub API rate limit in Actions.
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
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT_PATH = ROOT / "data" / "radar.json"
GLOSSARY_PATH = ROOT / "data" / "glossary.json"
LEGACY_FEED_PATH = ROOT / "data" / "frontier_feed.json"
USER_AGENT = "zhliu-blog-ai-radar/2.0 (+https://zhliu.com/)"

MAX_ITEMS_PER_SECTION = 15
MAX_AGE_DAYS = 45

CHINA_HF_ORGS = [
    ("deepseek-ai", "DeepSeek"),
    ("Qwen", "通义千问 Qwen"),
    ("zai-org", "智谱 GLM"),
    ("moonshotai", "月之暗面 Kimi"),
    ("MiniMaxAI", "MiniMax"),
    ("ByteDance-Seed", "字节 Seed"),
    ("tencent", "腾讯混元/优图"),
    ("stepfun-ai", "阶跃星辰"),
]

CHINA_MEDIA_FEEDS = [
    ("量子位", "https://www.qbitai.com/feed", 5),
    ("InfoQ 中文", "https://www.infoq.cn/feed", 4),
    ("开源中国", "https://www.oschina.net/news/rss", 4),
    ("雷峰网", "https://www.leiphone.com/feed", 4),
]

CHINA_BRAND_KEYWORDS = (
    "deepseek", "qwen", "千问", "通义", "智谱", "glm", "kimi", "月之暗面",
    "minimax", "豆包", "seedance", "seedream", "bytedance", "字节", "混元",
    "腾讯", "阶跃", "文心", "百度", "阿里", "商汤", "sensenova", "华为",
    "盘古", "昇腾", "国产", "可灵", "kling", "即梦", "魔搭", "面壁",
    "讯飞", "星火", "百川", "生数", "vidu", "海螺", "万相", "wan",
)

CHINA_AI_CONTEXT_KEYWORDS = (
    "ai", "llm", "大模型", "模型", "多模态", "agent", "智能体", "推理",
    "开源", "算力", "芯片", "生图", "视频", "语音", "attention", "moe", "mcp",
)

GLOBAL_RSS_FEEDS = [
    ("OpenAI", "https://openai.com/news/rss.xml", 3),
    ("Google DeepMind", "https://deepmind.google/blog/rss.xml", 3),
    ("Hugging Face", "https://huggingface.co/blog/feed.xml", 3),
    ("Simon Willison", "https://simonwillison.net/atom/entries/", 3),
    ("TechCrunch AI", "https://techcrunch.com/category/artificial-intelligence/feed/", 3),
    ("Latent Space", "https://www.latent.space/feed", 2),
    ("MIT Tech Review", "https://www.technologyreview.com/topic/artificial-intelligence/feed", 2),
]

HF_DAILY_PAPERS_URL = "https://huggingface.co/api/daily_papers?limit=25"

KEY_GITHUB_REPOS = [
    "vllm-project/vllm",
    "sgl-project/sglang",
    "ollama/ollama",
    "open-webui/open-webui",
    "langchain-ai/langgraph",
    "modelcontextprotocol/python-sdk",
    "anthropics/claude-code",
    "huggingface/transformers",
]

HN_QUERIES = [
    "LLM",
    "AI Agent",
    "OpenAI",
    "Anthropic",
    "DeepSeek",
    "Qwen",
    "MCP",
]

SECTION_META = {
    "china": {
        "title": "国内大模型",
        "eyebrow": "China LLM",
        "description": "追踪 DeepSeek、Qwen、智谱 GLM、Kimi、MiniMax、字节 Seed、腾讯等国内头部模型与开源动态。",
    },
    "global": {
        "title": "海外前沿",
        "eyebrow": "Global Frontier",
        "description": "追踪 OpenAI、Google DeepMind、Hugging Face 与一线 AI 工程师博客的最新动向。",
    },
    "papers": {
        "title": "论文速递",
        "eyebrow": "Daily Papers",
        "description": "每日筛选社区高关注 AI 论文，聚焦核心问题、实验结论与开源复现入口。",
    },
    "opensource": {
        "title": "开源雷达",
        "eyebrow": "Open Source",
        "description": "追踪近期涌现的高星 AI/Agent 开源项目，以及推理引擎、协议和工具链的重要版本更新。",
    },
    "community": {
        "title": "社区热议",
        "eyebrow": "Community Pulse",
        "description": "筛选 Hacker News 上高分 AI 工程讨论，看一线开发者真正在争论什么。",
    },
}

SYSTEM_PROMPT = """你是技术博客「zhliu's AI Blog」的编辑助手，负责为「AI 工程雷达」提炼一条外部动态。
文风要求：克制、平实、工程视角，禁止营销词和标题党（不用“重磅”“炸裂”“颠覆”“史诗级”等词）。

严格输出一个 JSON 对象，不要包含 Markdown 代码块或任何额外文字：
{
  "title": "简明中文标题（保留 DeepSeek、Qwen、GLM、Kimi、LLM、Agent、RAG、MCP、vLLM 等专有词，不超过 38 字）",
  "takeaway": "2-3 句高信息密度的中文工程提炼（90-165 字）：优先保留原文中的具体数字、参数规模、价格、延迟、开源协议或核心架构改动，讲清解决了什么问题及工程落地参考；原文未披露的指标如实说明，绝不编造。",
  "tags": ["1-2 个简短标签，如 DeepSeek、Qwen、开源、Agent、推理、多模态、评测、论文、工具链、安全"]
}"""


def fetch_bytes(url: str, timeout: int = 15, extra_headers: dict[str, str] | None = None) -> bytes:
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "application/json, application/xml, text/xml, application/atom+xml, */*",
    }
    if extra_headers:
        headers.update(extra_headers)
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
        encoding = (resp.headers.get("Content-Encoding") or "").lower()
        if encoding == "gzip" or raw[:2] == b"\x1f\x8b":
            raw = gzip.decompress(raw)
        return raw


def github_headers() -> dict[str, str]:
    headers = {"Accept": "application/vnd.github+json"}
    token = (os.environ.get("GITHUB_TOKEN") or "").strip()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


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


TZ_CN = dt.timezone(dt.timedelta(hours=8))


def trim_sentence(raw: str, max_len: int) -> str:
    """Clean text and, if over max_len, trim cleanly at a sentence/clause boundary without awkward mid-word ellipsis."""
    if not raw:
        return ""
    text = html.unescape(raw)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= max_len:
        return text
    window = text[:max_len]
    for sep in ("。", "！", "？", "；", "、", "; ", ". "):
        idx = window.rfind(sep)
        if idx >= int(max_len * 0.45):
            keep_sep = sep in ("。", "！", "？")
            return window[: idx + (len(sep) if keep_sep else 0)].rstrip("；、,; ")
    return clean_text(text, max_len=max_len)


def parse_timestamp(raw: str) -> tuple[str, str]:
    """Parse an RSS/Atom/ISO timestamp into Beijing Time (date YYYY-MM-DD, published_at YYYY-MM-DD HH:MM).
    Clamps mislabeled future timestamps to current Beijing Time.
    """
    if not raw:
        return "", ""
    raw = raw.strip()
    now_cn = dt.datetime.now(TZ_CN)
    parsed_dt: dt.datetime | None = None

    iso_candidate = raw.replace("Z", "+00:00")
    try:
        parsed_dt = dt.datetime.fromisoformat(iso_candidate)
    except ValueError:
        pass

    if parsed_dt is None:
        try:
            parsed_dt = email.utils.parsedate_to_datetime(raw)
        except (TypeError, ValueError):
            pass

    if parsed_dt is not None:
        if parsed_dt.tzinfo is None:
            parsed_dt = parsed_dt.replace(tzinfo=TZ_CN)
        else:
            parsed_dt = parsed_dt.astimezone(TZ_CN)
        # Some Chinese RSS feeds mislabel Beijing Time (+08:00) as GMT (+00:00)
        if parsed_dt > now_cn + dt.timedelta(minutes=5):
            shifted = parsed_dt - dt.timedelta(hours=8)
            parsed_dt = shifted if shifted <= now_cn else now_cn
        return parsed_dt.strftime("%Y-%m-%d"), parsed_dt.strftime("%Y-%m-%d %H:%M")

    match = re.search(r"(\d{4}-\d{2}-\d{2})", raw)
    if match:
        d = match.group(1)
        return d, f"{d} 00:00"
    return "", ""


def parse_date(raw: str) -> str:
    return parse_timestamp(raw)[0]


def is_recent(date_str: str, max_days: int = MAX_AGE_DAYS) -> bool:
    if not date_str:
        return False
    try:
        d = dt.date.fromisoformat(date_str)
    except ValueError:
        return False
    today = dt.datetime.now(TZ_CN).date()
    return (today - d).days <= max_days


def normalize_url(url: str) -> str:
    return url.strip().rstrip("/")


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


def parse_rss_or_atom(source_name: str, feed_url: str, max_items: int = 5, max_days: int = MAX_AGE_DAYS) -> list[dict]:
    items: list[dict] = []
    try:
        raw = fetch_bytes(feed_url)
        root = ET.fromstring(raw)
    except Exception as exc:
        print(f"[warn] Feed failed for {source_name} ({feed_url}): {exc}", file=sys.stderr)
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
            date_str, pub_at = parse_timestamp(child_text(node, "published", "updated"))
            summary = child_text(node, "summary", "content")
        else:
            url = child_text(node, "link")
            date_str, pub_at = parse_timestamp(child_text(node, "pubDate", "date"))
            summary = child_text(node, "description", "encoded", "summary")

        if not title or not url or not is_recent(date_str, max_days=max_days):
            continue

        cleaned = clean_text(summary, max_len=900)
        items.append(
            {
                "title": title,
                "original_title": title,
                "url": url,
                "extra_url": "",
                "extra_label": "",
                "source": source_name,
                "date": date_str,
                "published_at": pub_at,
                "metric": "",
                "raw_summary": cleaned,
                "takeaway": clean_text(cleaned, max_len=200),
                "tags": [],
                "llm_summarized": False,
            }
        )
        if len(items) >= max_items:
            break
    return items


# ---------------------------------------------------------------------------
# 1. 国内大模型 (china)
# ---------------------------------------------------------------------------
def fetch_china() -> list[dict]:
    items: list[dict] = []

    # 1a. Qwen 官方博客
    for it in parse_rss_or_atom("通义千问 Qwen 博客", "https://qwenlm.github.io/blog/index.xml", max_items=3, max_days=90):
        it["tags"] = ["Qwen", "官方博客"]
        items.append(it)

    # 1b. 国内高活跃科技/工程媒体 RSS（严格限定「国内品牌/国产」+「AI/大模型语境」，不混海外或非 AI 杂闻）
    for src_name, feed_url, cap in CHINA_MEDIA_FEEDS:
        raw_items = parse_rss_or_atom(src_name, feed_url, max_items=24, max_days=14)
        kept = 0
        for it in raw_items:
            title_l = it["title"].lower()
            haystack = title_l + " " + it.get("raw_summary", "").lower()
            has_brand = any(kw in title_l for kw in CHINA_BRAND_KEYWORDS) or (
                src_name == "量子位" and any(kw in haystack for kw in CHINA_BRAND_KEYWORDS)
            )
            has_ai = any(kw in haystack for kw in CHINA_AI_CONTEXT_KEYWORDS)
            if has_brand and has_ai:
                it["tags"] = ["国内动态"]
                items.append(it)
                kept += 1
                if kept >= cap:
                    break

    # 1c. Hugging Face 国内 8 家头部模型实验室最新开源权重
    for org, label in CHINA_HF_ORGS:
        url = (
            f"https://huggingface.co/api/models?"
            f"author={urllib.parse.quote(org)}&sort=lastModified&direction=-1&limit=2"
        )
        try:
            models = json.loads(fetch_bytes(url).decode("utf-8", errors="replace"))
        except Exception as exc:
            print(f"[warn] HF org {org} failed: {exc}", file=sys.stderr)
            continue

        for m in models:
            model_id = (m.get("id") or "").strip()
            date_str, pub_at = parse_timestamp(m.get("lastModified") or m.get("createdAt") or "")
            if not model_id or not is_recent(date_str, max_days=75):
                continue
            pipeline = (m.get("pipeline_tag") or "").strip()
            likes = int(m.get("likes") or 0)
            downloads = int(m.get("downloads") or 0)
            hf_tags = [t for t in (m.get("tags") or []) if not t.startswith(("region:", "license:", "arxiv:", "base_model:"))][:6]
            summary_parts = [f"{label} 在 Hugging Face 更新/发布模型 {model_id}"]
            if pipeline:
                summary_parts.append(f"任务类型：{pipeline}")
            if hf_tags:
                summary_parts.append("标签：" + ", ".join(hf_tags))
            if likes or downloads:
                summary_parts.append(f"社区热度：{likes} likes，近 30 天 {downloads} 次下载")
            raw_summary = "；".join(summary_parts) + "。"
            short_name = model_id.split("/", 1)[-1]
            metric = f"♥ {likes}" if likes > 0 else ""
            items.append(
                {
                    "title": f"{label} 发布/更新 {short_name}",
                    "original_title": model_id,
                    "url": f"https://huggingface.co/{model_id}",
                    "extra_url": "",
                    "extra_label": "",
                    "source": label,
                    "date": date_str,
                    "published_at": pub_at,
                    "metric": metric,
                    "raw_summary": raw_summary,
                    "takeaway": raw_summary,
                    "tags": [label.split()[0], "开源权重"],
                    "llm_summarized": False,
                }
            )
            break  # 1 newest model per lab to keep diversity high

    return items


# ---------------------------------------------------------------------------
# 2. 海外前沿 (global)
# ---------------------------------------------------------------------------
def fetch_global() -> list[dict]:
    items: list[dict] = []
    for name, url, cap in GLOBAL_RSS_FEEDS:
        for it in parse_rss_or_atom(name, url, max_items=cap, max_days=MAX_AGE_DAYS):
            it["tags"] = ["海外前沿"]
            items.append(it)
    return items


# ---------------------------------------------------------------------------
# 3. 论文速递 (papers)
# ---------------------------------------------------------------------------
def fetch_papers() -> list[dict]:
    items: list[dict] = []
    try:
        payload = json.loads(fetch_bytes(HF_DAILY_PAPERS_URL).decode("utf-8", errors="replace"))
    except Exception as exc:
        print(f"[warn] HF Daily Papers failed: {exc}", file=sys.stderr)
        return items

    for entry in payload:
        paper = entry.get("paper") or {}
        paper_id = (paper.get("id") or "").strip()
        title = clean_text(entry.get("title") or paper.get("title") or "", max_len=200)
        if not paper_id or not title:
            continue
        date_str, pub_at = parse_timestamp(
            entry.get("publishedAt")
            or paper.get("submittedOnDailyAt")
            or paper.get("publishedAt")
            or ""
        )
        upvotes = int(paper.get("upvotes") or 0)
        code_url = (paper.get("githubRepo") or paper.get("projectPage") or "").strip()
        raw_summary = (paper.get("ai_summary") or entry.get("summary") or paper.get("summary") or "").strip()
        keywords = [str(k).strip() for k in (paper.get("ai_keywords") or [])[:2] if str(k).strip()]
        items.append(
            {
                "title": title,
                "original_title": title,
                "url": f"https://arxiv.org/abs/{paper_id}",
                "extra_url": code_url,
                "extra_label": "代码 / 项目页" if code_url else "",
                "source": "HF Daily Papers",
                "date": date_str,
                "published_at": pub_at,
                "metric": f"▲ {upvotes}" if upvotes > 0 else "",
                "sort_score": upvotes,
                "raw_summary": clean_text(raw_summary, max_len=900),
                "takeaway": clean_text(raw_summary, max_len=200),
                "tags": ["论文"] + keywords[:1],
                "llm_summarized": False,
            }
        )

    items.sort(key=lambda x: (x.get("sort_score", 0), x.get("date", "")), reverse=True)
    return items[:12]


# ---------------------------------------------------------------------------
# 4. 开源雷达 (opensource)
# ---------------------------------------------------------------------------
def format_count(n: int) -> str:
    if n >= 1000:
        return f"{n / 1000:.1f}k"
    return str(n)


def fetch_opensource() -> list[dict]:
    items: list[dict] = []
    hdrs = github_headers()

    # 4a. Key AI infra / agent repo latest releases
    for repo in KEY_GITHUB_REPOS:
        url = f"https://api.github.com/repos/{repo}/releases/latest"
        try:
            rel = json.loads(fetch_bytes(url, extra_headers=hdrs).decode("utf-8", errors="replace"))
        except Exception as exc:
            print(f"[warn] GitHub release {repo} failed: {exc}", file=sys.stderr)
            continue

        tag = (rel.get("tag_name") or "").strip()
        html_url = (rel.get("html_url") or "").strip()
        date_str, pub_at = parse_timestamp(rel.get("published_at") or rel.get("created_at") or "")
        if not tag or not html_url or not is_recent(date_str, max_days=30):
            continue
        body = clean_text(rel.get("body") or "", max_len=900)
        short_repo = repo.split("/", 1)[-1]
        items.append(
            {
                "title": f"{repo} 发布 {tag}",
                "original_title": f"{repo} {tag}",
                "url": html_url,
                "extra_url": f"https://github.com/{repo}",
                "extra_label": "仓库主页",
                "source": "GitHub Release",
                "date": date_str,
                "published_at": pub_at,
                "metric": tag,
                "raw_summary": f"开源项目 {repo} 发布版本 {tag}。更新说明：{body}",
                "takeaway": clean_text(body, max_len=200) or f"{short_repo} 发布新版本 {tag}。",
                "tags": ["版本发布", short_repo],
                "llm_summarized": False,
            }
        )

    # 4b. Emerging high-star AI / Agent / MCP repositories created in last 30 days
    since = (dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=30)).isoformat()
    q = urllib.parse.quote(f"(llm OR agent OR mcp OR rag) created:>{since} stars:>150")
    search_url = f"https://api.github.com/search/repositories?q={q}&sort=stars&order=desc&per_page=8"
    try:
        res = json.loads(fetch_bytes(search_url, extra_headers=hdrs).decode("utf-8", errors="replace"))
        for r in res.get("items", []):
            full_name = (r.get("full_name") or "").strip()
            html_url = (r.get("html_url") or "").strip()
            desc = clean_text(r.get("description") or "", max_len=500)
            stars = int(r.get("stargazers_count") or 0)
            lang = (r.get("language") or "").strip()
            date_str, pub_at = parse_timestamp(r.get("pushed_at") or r.get("created_at") or "")
            if not full_name or not html_url:
                continue
            items.append(
                {
                    "title": f"{full_name}：{desc[:50]}" if desc else full_name,
                    "original_title": full_name,
                    "url": html_url,
                    "extra_url": "",
                    "extra_label": "",
                    "source": "GitHub 新秀",
                    "date": date_str,
                    "published_at": pub_at,
                    "metric": f"★ {format_count(stars)}",
                    "sort_score": stars,
                    "raw_summary": f"近 30 天新建的 GitHub 开源项目 {full_name}（{stars} stars，语言：{lang or '未标注'}）：{desc}",
                    "takeaway": desc or f"近期高增长 AI 开源项目（{stars} stars）。",
                    "tags": ["开源新秀"] + ([lang] if lang else []),
                    "llm_summarized": False,
                }
            )
    except Exception as exc:
        print(f"[warn] GitHub search failed: {exc}", file=sys.stderr)

    return items


# ---------------------------------------------------------------------------
# 5. 社区热议 (community)
# ---------------------------------------------------------------------------
def fetch_community() -> list[dict]:
    cutoff_ts = int((dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=7)).timestamp())
    by_id: dict[str, dict] = {}
    for kw in HN_QUERIES:
        params = urllib.parse.urlencode(
            {
                "query": kw,
                "tags": "story",
                "numericFilters": f"created_at_i>{cutoff_ts},points>60",
                "hitsPerPage": 6,
            }
        )
        url = f"https://hn.algolia.com/api/v1/search_by_date?{params}"
        try:
            data = json.loads(fetch_bytes(url).decode("utf-8", errors="replace"))
        except Exception as exc:
            print(f"[warn] HN query '{kw}' failed: {exc}", file=sys.stderr)
            continue

        for h in data.get("hits", []):
            oid = str(h.get("objectID") or "").strip()
            title = clean_text(h.get("title") or "", max_len=200)
            if not oid or not title or oid in by_id:
                continue
            story_url = (h.get("url") or f"https://news.ycombinator.com/item?id={oid}").strip()
            hn_url = f"https://news.ycombinator.com/item?id={oid}"
            points = int(h.get("points") or 0)
            comments = int(h.get("num_comments") or 0)
            date_str, pub_at = parse_timestamp(h.get("created_at") or "")
            by_id[oid] = {
                "title": title,
                "original_title": title,
                "url": story_url,
                "extra_url": hn_url if story_url != hn_url else "",
                "extra_label": f"HN 讨论（{comments} 评）" if story_url != hn_url else "",
                "source": "Hacker News",
                "date": date_str,
                "published_at": pub_at,
                "metric": f"▲ {points}",
                "sort_score": points,
                "raw_summary": f"Hacker News 热门讨论（{points} 赞，{comments} 条评论），标题：{title}，链接：{story_url}",
                "takeaway": f"Hacker News 热门讨论（{points} 赞 / {comments} 条评论）。",
                "tags": ["HN 热议"],
                "llm_summarized": False,
            }

    ranked = sorted(by_id.values(), key=lambda x: (x.get("sort_score", 0), x.get("date", "")), reverse=True)
    return ranked[:12]


# ---------------------------------------------------------------------------
# LLM Distillation & Incremental Merge
# ---------------------------------------------------------------------------
def distill_with_llm(section_key: str, item: dict, api_key: str, base_url: str, model: str) -> dict | None:
    endpoint = base_url.rstrip("/") + "/chat/completions"
    section_title = SECTION_META[section_key]["title"]
    user_content = (
        f"所属模块：{section_title}\n"
        f"来源：{item['source']}\n"
        f"原标题：{item['original_title']}\n"
        f"补充信息：{item.get('raw_summary') or item.get('takeaway') or '仅提供标题'}"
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
        with urllib.request.urlopen(req, timeout=35) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        content = data["choices"][0]["message"]["content"].strip()
        content = re.sub(r"^```(?:json)?\s*|\s*```$", "", content, flags=re.S).strip()
        match = re.search(r"\{.*\}", content, flags=re.S)
        parsed = json.loads(match.group(0) if match else content)
        title = clean_text(str(parsed.get("title") or ""), max_len=90)
        takeaway = trim_sentence(str(parsed.get("takeaway") or ""), max_len=340)
        tags = [clean_text(str(t), max_len=16) for t in (parsed.get("tags") or []) if str(t).strip()][:2]
        if not title or not takeaway:
            return None
        return {"title": title, "takeaway": takeaway, "tags": tags}
    except Exception as exc:
        print(f"[warn] LLM distill failed ({section_key}) {item['url']}: {exc}", file=sys.stderr)
        return None


def load_existing() -> tuple[dict, dict[str, dict]]:
    cached_by_url: dict[str, dict] = {}
    doc: dict = {}

    if OUTPUT_PATH.exists():
        try:
            doc = json.loads(OUTPUT_PATH.read_text(encoding="utf-8"))
            for sec in (doc.get("sections") or {}).values():
                for it in sec.get("items", []):
                    if it.get("url"):
                        cached_by_url[normalize_url(it["url"])] = it
        except Exception as exc:
            print(f"[warn] Failed to read {OUTPUT_PATH}: {exc}", file=sys.stderr)

    # Seed from legacy frontier_feed.json so previously distilled items are reused
    if LEGACY_FEED_PATH.exists():
        try:
            legacy = json.loads(LEGACY_FEED_PATH.read_text(encoding="utf-8"))
            for it in legacy.get("items", []):
                u = it.get("url")
                if u and normalize_url(u) not in cached_by_url and it.get("llm_summarized"):
                    migrated = {
                        "title": it.get("title", ""),
                        "original_title": it.get("original_title", ""),
                        "url": u,
                        "extra_url": it.get("code_url", ""),
                        "extra_label": "代码 / 项目页" if it.get("code_url") else "",
                        "source": it.get("source", ""),
                        "date": it.get("date", ""),
                        "metric": f"▲ {it['upvotes']}" if int(it.get("upvotes") or 0) > 0 else "",
                        "takeaway": it.get("takeaway", ""),
                        "tags": it.get("tags", []),
                        "llm_summarized": True,
                    }
                    cached_by_url[normalize_url(u)] = migrated
        except Exception:
            pass

    return doc, cached_by_url


def merge_section(
    section_key: str,
    fetched: list[dict],
    prev_section_items: list[dict],
    cached_by_url: dict[str, dict],
    api_key: str,
    base_url: str,
    model: str,
    max_items: int,
) -> tuple[list[dict], int]:
    merged: dict[str, dict] = {}
    for item in fetched:
        key = normalize_url(item["url"])
        prev = cached_by_url.get(key)
        if prev and prev.get("llm_summarized"):
            reused = dict(prev)
            # Refresh dynamic fields like metric/extra_url/BJT date & published_at if newly available
            if item.get("date"):
                reused["date"] = item["date"]
            if item.get("published_at"):
                reused["published_at"] = item["published_at"]
            if item.get("metric"):
                reused["metric"] = item["metric"]
            if item.get("extra_url") and not reused.get("extra_url"):
                reused["extra_url"] = item["extra_url"]
                reused["extra_label"] = item.get("extra_label", "")
            reused["sort_score"] = item.get("sort_score", 0)
            merged[key] = reused
        else:
            merged[key] = item

    # Keep recent previously persisted items in this section if a source temporarily blipped
    for prev in prev_section_items:
        key = normalize_url(prev.get("url", ""))
        if key and key not in merged and is_recent(prev.get("date", "")):
            merged[key] = dict(prev)

    ordered = sorted(
        merged.values(),
        key=lambda x: (
            x.get("published_at") or f"{x.get('date', '')} 00:00",
            int(x.get("sort_score") or 0),
        ),
        reverse=True,
    )[:max_items]

    distilled = 0
    for item in ordered:
        if api_key and not item.get("llm_summarized"):
            res = distill_with_llm(section_key, item, api_key, base_url, model)
            if res:
                item["title"] = res["title"]
                item["takeaway"] = res["takeaway"]
                if res["tags"]:
                    item["tags"] = res["tags"]
                item["llm_summarized"] = True
                distilled += 1
        item.pop("raw_summary", None)
        item.pop("sort_score", None)

    return ordered, distilled


BRIEFING_PROMPT = """你是技术情报站「zhliu's AI 工程雷达」的主编。请从输入的最新 AI 动态中挑选最具行业代表性的 3 条（尽量兼顾国内大模型、海外前沿、论文或开源工程，不要重复同一主题），写成给管理者与工程师 30 秒速读的「今日速览」。

文风：克制、干练、有信息密度，杜绝营销词。
严格输出一个 JSON 数组（恰好 3 项），不要包含 Markdown 代码块或额外文字：
[
  {
    "section": "china | global | papers | opensource | community（必须与输入条目所属模块一致）",
    "headline": "一句干练结论（16-28 字，保留模型/项目英文名）",
    "detail": "一句补充价值或影响判断（30-60 字）",
    "url": "必须严格原样复制输入里该条目的 url"
  }
]"""


def generate_briefing(
    sections_out: dict[str, dict],
    api_key: str,
    base_url: str,
    model: str,
) -> list[dict]:
    valid_urls: dict[str, tuple[str, dict]] = {}
    digest_lines: list[str] = []
    for sec_key in ("china", "global", "papers", "opensource", "community"):
        items = (sections_out.get(sec_key) or {}).get("items", [])
        for it in items[:3]:
            u = it.get("url", "")
            if u:
                valid_urls[u] = (sec_key, it)
                digest_lines.append(
                    f"[{sec_key}] {it.get('date', '')} | {it.get('source', '')} | "
                    f"标题：{it.get('title', '')} | 要点：{it.get('takeaway', '')} | URL：{u}"
                )

    if api_key and digest_lines:
        endpoint = base_url.rstrip("/") + "/chat/completions"
        body = json.dumps(
            {
                "model": model,
                "temperature": 0.2,
                "messages": [
                    {"role": "system", "content": BRIEFING_PROMPT},
                    {"role": "user", "content": "\n".join(digest_lines)},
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
            with urllib.request.urlopen(req, timeout=35) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            content = data["choices"][0]["message"]["content"].strip()
            content = re.sub(r"^```(?:json)?\s*|\s*```$", "", content, flags=re.S).strip()
            match = re.search(r"\[.*\]", content, flags=re.S)
            parsed = json.loads(match.group(0) if match else content)
            briefing: list[dict] = []
            seen: set[str] = set()
            for entry in parsed:
                u = str(entry.get("url") or "").strip()
                if u not in valid_urls or u in seen:
                    continue
                sec_key, src_item = valid_urls[u]
                headline = clean_text(str(entry.get("headline") or ""), max_len=60)
                detail = clean_text(str(entry.get("detail") or ""), max_len=140)
                if headline and detail:
                    briefing.append(
                        {
                            "section": sec_key,
                            "section_title": SECTION_META[sec_key]["title"],
                            "source": src_item.get("source", ""),
                            "date": src_item.get("date", ""),
                            "headline": headline,
                            "detail": detail,
                            "url": u,
                        }
                    )
                    seen.add(u)
                if len(briefing) == 3:
                    return briefing
        except Exception as exc:
            print(f"[warn] Daily briefing LLM failed: {exc}", file=sys.stderr)

    # Deterministic fallback from top items of china / global / opensource or papers
    fallback: list[dict] = []
    for sec_key in ("china", "global", "opensource", "papers", "community"):
        items = (sections_out.get(sec_key) or {}).get("items", [])
        if not items:
            continue
        top = items[0]
        fallback.append(
            {
                "section": sec_key,
                "section_title": SECTION_META[sec_key]["title"],
                "source": top.get("source", ""),
                "date": top.get("date", ""),
                "headline": clean_text(top.get("title", ""), max_len=56),
                "detail": clean_text(top.get("takeaway", ""), max_len=110),
                "url": top.get("url", ""),
            }
        )
        if len(fallback) == 3:
            break
    return fallback


GLOSSARY_DISCOVER_PROMPT = """你是「zhliu's AI 工程雷达」的术语词典编辑。请根据今日雷达动态，判断是否出现了一个**高频、通用、值得长期科普的 AI / Agent 技术术语或架构概念**（例如 Speculative Decoding、LoRA、RLAIF、Full-Duplex、Latent Reasoning、Prompt Caching、VLA 等）。

严格规则：
1. 绝不收录单一公司名、单一模型版本号或一次性新闻事件（例如“OpenAI”“GPT-6”“某产品发布”都不算术语）。
2. 绝不与“已有词库列表”重复（包括中英文别名）。
3. 如果今日动态里没有明显值得新增的通用技术术语，直接返回 {"skip": true}。

若确实值得收录，严格输出单个 JSON 对象（不要 Markdown 代码块）：
{
  "id": "小写英文短横线 slug，如 speculative-decoding",
  "name": "最常用简称或中文名（简短，不超过 18 字）",
  "zh": "中文全称",
  "en": "English Full Name",
  "category": "frontier | agent | guardrails | context | infra 五选一",
  "aliases": ["2-4 个简短相关词或别名，每项 2-16 字，不要拼长短语"],
  "used_in": ["1-2 个常见应用类别，如 文本大模型、视频模型、AI 编程、企业生产 Agent"],
  "one_liner": "一句话说人话（35-65 字，以句号结尾）",
  "mechanism": "核心原理（100-180 字，讲清机制与工程权衡，以句号结尾）",
  "versus": "对比与常见误区（80-150 字，点出最容易混淆的概念，以句号结尾）",
  "examples": "2-4 个具体代表案例（80-180 字），用分号隔开，每项写清「模型/项目 + 怎么用或解决了什么问题」，以句号结尾"
}"""


def maybe_expand_glossary(
    sections_out: dict[str, dict],
    api_key: str,
    base_url: str,
    model: str,
) -> bool:
    if not api_key or not GLOSSARY_PATH.exists():
        return False
    try:
        doc = json.loads(GLOSSARY_PATH.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"[warn] Failed to read {GLOSSARY_PATH}: {exc}", file=sys.stderr)
        return False

    terms = doc.get("terms") or []
    tz_cn = dt.timezone(dt.timedelta(hours=8))
    today = dt.datetime.now(tz_cn).strftime("%Y-%m-%d")

    # Guardrail: at most 1 auto-added term per day, cap total auto-added growth cleanly
    if any(t.get("auto_added") and t.get("added_at") == today for t in terms):
        return False
    if len(terms) >= 80:
        return False

    existing_keys: set[str] = set()
    existing_labels: list[str] = []
    for t in terms:
        existing_labels.append(f"{t.get('name', '')} ({t.get('zh', '')} / {t.get('en', '')})")
        for field in (t.get("id"), t.get("name"), t.get("zh"), t.get("en")):
            if field:
                existing_keys.add(str(field).strip().lower())
        for al in t.get("aliases") or []:
            if al:
                existing_keys.add(str(al).strip().lower())

    headlines: list[str] = []
    for sec_key in ("papers", "china", "global", "opensource", "community"):
        for it in (sections_out.get(sec_key) or {}).get("items", [])[:4]:
            headlines.append(f"- [{sec_key}] {it.get('title', '')} | {it.get('takeaway', '')}")

    if not headlines:
        return False

    endpoint = base_url.rstrip("/") + "/chat/completions"
    user_msg = (
        "已有词库列表（禁止重复）：\n"
        + "、".join(existing_labels)
        + "\n\n今日最新雷达动态：\n"
        + "\n".join(headlines)
    )
    body = json.dumps(
        {
            "model": model,
            "temperature": 0.2,
            "messages": [
                {"role": "system", "content": GLOSSARY_DISCOVER_PROMPT},
                {"role": "user", "content": user_msg},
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
        with urllib.request.urlopen(req, timeout=35) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        content = data["choices"][0]["message"]["content"].strip()
        content = re.sub(r"^```(?:json)?\s*|\s*```$", "", content, flags=re.S).strip()
        match = re.search(r"\{.*\}", content, flags=re.S)
        parsed = json.loads(match.group(0) if match else content)
        if parsed.get("skip"):
            print("[glossary  ] No new general AI term needed today.")
            return False

        slug = re.sub(r"[^a-z0-9-]+", "-", str(parsed.get("id") or "").strip().lower()).strip("-")
        name = trim_sentence(str(parsed.get("name") or ""), max_len=40)
        zh = trim_sentence(str(parsed.get("zh") or name), max_len=40)
        en = trim_sentence(str(parsed.get("en") or ""), max_len=80)
        cat = str(parsed.get("category") or "").strip()
        one_liner = trim_sentence(str(parsed.get("one_liner") or ""), max_len=180)
        mechanism = trim_sentence(str(parsed.get("mechanism") or ""), max_len=480)
        versus = trim_sentence(str(parsed.get("versus") or ""), max_len=360)
        examples = trim_sentence(str(parsed.get("examples") or ""), max_len=360)
        raw_aliases = [re.sub(r"\s+", " ", str(a)).strip() for a in (parsed.get("aliases") or []) if str(a).strip()]
        aliases = [a for a in raw_aliases if len(a) <= 28][:4]
        used_in = [re.sub(r"\s+", " ", str(u)).strip() for u in (parsed.get("used_in") or []) if str(u).strip() and len(str(u).strip()) <= 18][:3]

        # Build safe auto-link match rules for the newly discovered term
        ascii_pats: list[str] = []
        zh_pats: list[str] = []
        for cand in (name, zh, en):
            c = cand.strip()
            if not c:
                continue
            if re.search(r"[\u4e00-\u9fff]", c) and len(c) >= 2:
                if c not in zh_pats:
                    zh_pats.append(c)
            elif re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9 .+\-]{2,30}", c):
                cl = c.lower()
                if cl not in ascii_pats:
                    ascii_pats.append(cl)

        if (
            not slug
            or not name
            or cat not in ("frontier", "agent", "guardrails", "context", "infra")
            or not one_liner
            or not mechanism
            or slug in existing_keys
            or name.lower() in existing_keys
            or zh.lower() in existing_keys
        ):
            print("[glossary  ] Skipped invalid or duplicate candidate.")
            return False

        new_term = {
            "id": slug,
            "name": name,
            "zh": zh,
            "en": en,
            "category": cat,
            "hot": True,
            "auto_added": True,
            "aliases": aliases,
            "used_in": used_in,
            "one_liner": one_liner,
            "mechanism": mechanism,
            "versus": versus,
            "examples": examples,
            "match": {"ascii": ascii_pats[:3], "zh": zh_pats[:2]},
            "added_at": today,
        }
        terms.insert(0, new_term)
        doc["terms"] = terms
        doc["updated_at"] = today
        GLOSSARY_PATH.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"[glossary  ] Added new term: {name} (#{slug})")
        return True
    except Exception as exc:
        print(f"[warn] Glossary discovery failed: {exc}", file=sys.stderr)
        return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch and distill AI engineering radar modules.")
    parser.add_argument("--dry-run", action="store_true", help="Print summary without writing file.")
    parser.add_argument("--max-per-section", type=int, default=MAX_ITEMS_PER_SECTION)
    args = parser.parse_args()

    existing_doc, cached_by_url = load_existing()
    prev_sections = existing_doc.get("sections") or {}

    api_key = (os.environ.get("LLM_API_KEY") or "").strip()
    base_url = (os.environ.get("LLM_BASE_URL") or "https://api.openai.com/v1").strip()
    model = (os.environ.get("LLM_MODEL") or "gpt-4o-mini").strip()

    fetchers = {
        "china": fetch_china,
        "global": fetch_global,
        "papers": fetch_papers,
        "opensource": fetch_opensource,
        "community": fetch_community,
    }

    sections_out: dict[str, dict] = {}
    total_items = 0
    total_distilled = 0
    total_newly_distilled = 0

    for sec_key, fn in fetchers.items():
        fetched = fn()
        prev_items = (prev_sections.get(sec_key) or {}).get("items", [])
        final_items, newly = merge_section(
            sec_key,
            fetched,
            prev_items,
            cached_by_url,
            api_key,
            base_url,
            model,
            args.max_per_section,
        )
        sections_out[sec_key] = {
            **SECTION_META[sec_key],
            "items": final_items,
        }
        total_items += len(final_items)
        total_newly_distilled += newly
        total_distilled += sum(1 for i in final_items if i.get("llm_summarized"))
        print(f"[{sec_key:10s}] {len(final_items):2d} items (newly LLM-distilled: {newly})")

    # Skip rewriting when neither items nor briefing need updating
    existing_briefing = existing_doc.get("briefing") or []
    if existing_doc.get("sections") == sections_out and len(existing_briefing) == 3 and OUTPUT_PATH.exists():
        print(f"No changes across {total_items} items; keeping {OUTPUT_PATH} untouched.")
        return 0

    briefing = generate_briefing(sections_out, api_key, base_url, model)

    tz_cn = dt.timezone(dt.timedelta(hours=8))
    output = {
        "updated_at": dt.datetime.now(tz_cn).strftime("%Y-%m-%d %H:%M"),
        "llm_enabled": bool(api_key or total_distilled > 0),
        "briefing": briefing,
        "sections": sections_out,
    }

    if args.dry_run:
        print(json.dumps({"updated_at": output["updated_at"], "counts": {k: len(v["items"]) for k, v in sections_out.items()}}, ensure_ascii=False, indent=2))
        return 0

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"Wrote {total_items} items across 5 modules to {OUTPUT_PATH} "
        f"(newly LLM-distilled: {total_newly_distilled}, total LLM-distilled: {total_distilled})."
    )
    maybe_expand_glossary(sections_out, api_key, base_url, model)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
