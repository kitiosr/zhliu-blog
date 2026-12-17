#!/usr/bin/env python3
"""Generate a weekly AI engineering digest Markdown issue from data/radar.json
into content/weekly/<YYYY-Www>.md.

Zero external dependencies (Python 3 stdlib only).
Uses OpenAI-compatible LLM when LLM_API_KEY is set; otherwise synthesizes
a clean structured issue directly from the already LLM-distilled radar items.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RADAR_PATH = ROOT / "data" / "radar.json"
GLOSSARY_PATH = ROOT / "data" / "glossary.json"
WEEKLY_DIR = ROOT / "content" / "weekly"
USER_AGENT = "zhliu-blog-weekly/1.0 (+https://zhliu.com/weekly/)"

WEEKLY_SYSTEM_PROMPT = """你是「zhliu's AI 工程雷达」的主编，负责撰写面向研发团队、技术管理者与 AI 同行的《AI 工程周报》。

写作要求：
1. 风格克制、平实、有工程判断力，绝不使用“重磅”“炸裂”“颠覆”等营销词。
2. 所有事实、链接、数字必须严格来自输入清单，绝不编造链接或未提供的参数。
3. 直接输出 Markdown 正文（不要输出 YAML front matter，不要输出一级标题 `#`），严格按以下 5 个二级标题组织：
   ## 本周 3 个关键趋势判断
   ## 国内大模型进展
   ## 海外前沿与精选论文
   ## 开源生态与社区热议
   ## 下周工程观察与建议
4. 在各板块里，为重点事件附上准确的 Markdown 原文链接 `[标题](url)`，简明点出为什么值得关注。总长度控制在 900–1500 中文字符，适合周一早会 3 分钟读完。"""


def call_llm(prompt: str, api_key: str, base_url: str, model: str) -> str | None:
    endpoint = base_url.rstrip("/") + "/chat/completions"
    body = json.dumps(
        {
            "model": model,
            "temperature": 0.25,
            "messages": [
                {"role": "system", "content": WEEKLY_SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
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
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        text = data["choices"][0]["message"]["content"].strip()
        text = re.sub(r"^```(?:markdown|md)?\s*|\s*```$", "", text, flags=re.S).strip()
        return text if "## " in text else None
    except Exception as exc:
        print(f"[warn] Weekly LLM synthesis failed: {exc}", file=sys.stderr)
        return None


def build_deterministic_body(radar: dict, new_terms: list[dict]) -> str:
    sections = radar.get("sections") or {}
    briefing = radar.get("briefing") or []

    lines: list[str] = ["## 本周 3 个关键趋势判断", ""]
    if briefing:
        for i, b in enumerate(briefing[:3], 1):
            lines.append(
                f"{i}. **[{b.get('section_title', '')}] [{b.get('headline', '')}]({b.get('url', '')})**："
                f"{b.get('detail', '')}"
            )
    else:
        lines.append("本周国内外大模型与开源 Agent 生态持续推进，以下按模块整理最值得复查的一手动态。")

    def append_block(heading: str, sec_keys: list[str], per_sec: int) -> None:
        lines.extend(["", f"## {heading}", ""])
        count = 0
        for sk in sec_keys:
            sec = sections.get(sk) or {}
            for it in (sec.get("items") or [])[:per_sec]:
                meta_bits = [x for x in (it.get("date"), it.get("source"), it.get("metric")) if x]
                meta = " · ".join(meta_bits)
                extra = ""
                if it.get("extra_url"):
                    extra = f"（[{it.get('extra_label') or '延伸入口'}]({it['extra_url']})）"
                lines.append(
                    f"- **[{it.get('title', '')}]({it.get('url', '')})**（{meta}）{extra}\n"
                    f"  {it.get('takeaway', '')}"
                )
                count += 1
        if count == 0:
            lines.append("- 本周暂无新增记录。")

    append_block("国内大模型进展", ["china"], 5)
    append_block("海外前沿与精选论文", ["global", "papers"], 4)
    append_block("开源生态与社区热议", ["opensource", "community"], 4)

    lines.extend(["", "## 本周值得复查的工程概念", ""])
    if new_terms:
        for t in new_terms[:5]:
            lines.append(f"- **[{t['name']}（{t['zh']}）](/glossary/#{t['id']})**：{t['one_liner']}")
    else:
        lines.append("- 结合本周雷达动态，建议配合查阅 [AI 术语与选型指南](/glossary/) 中的 **JEPA**、**世界模型**、**DiT** 与 **企业生产 Agent 护栏**。")

    return "\n".join(lines).strip() + "\n"


def yaml_escape(text: str) -> str:
    return text.replace("\\", "\\\\").replace('"', '\\"').replace("\n", " ").strip()


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate weekly AI engineering digest.")
    parser.add_argument("--force", action="store_true", help="Overwrite existing issue for current ISO week.")
    args = parser.parse_args()

    if not RADAR_PATH.exists():
        print(f"[error] Missing {RADAR_PATH}", file=sys.stderr)
        return 1

    radar = json.loads(RADAR_PATH.read_text(encoding="utf-8"))
    sections = radar.get("sections") or {}

    tz_cn = dt.timezone(dt.timedelta(hours=8))
    now = dt.datetime.now(tz_cn)
    iso_year, iso_week, _ = now.isocalendar()
    week_id = f"{iso_year}-W{iso_week:02d}"
    week_start = now.date() - dt.timedelta(days=now.weekday())
    date_range = f"{week_start.strftime('%Y.%m.%d')} – {now.date().strftime('%Y.%m.%d')}"

    out_path = WEEKLY_DIR / f"{week_id}.md"
    if out_path.exists() and not args.force:
        print(f"Weekly issue {out_path.name} already exists (use --force to regenerate).")
        return 0

    total_items = sum(len((s or {}).get("items") or []) for s in sections.values())

    # Collect recently added glossary terms (last 7 days)
    recent_terms: list[dict] = []
    if GLOSSARY_PATH.exists():
        g = json.loads(GLOSSARY_PATH.read_text(encoding="utf-8"))
        cutoff = (now.date() - dt.timedelta(days=7)).isoformat()
        for t in g.get("terms") or []:
            if (t.get("added_at") or "") >= cutoff and t.get("hot"):
                recent_terms.append(t)

    # Prepare LLM prompt payload from radar sections
    digest_lines = [f"周期：{week_id}（{date_range}），共追踪 {total_items} 条动态。\n"]
    for sk in ("china", "global", "papers", "opensource", "community"):
        sec = sections.get(sk) or {}
        digest_lines.append(f"### {sec.get('title', sk)}")
        for it in (sec.get("items") or [])[:6]:
            digest_lines.append(
                f"- [{it.get('date', '')}] [{it.get('source', '')}] {it.get('title', '')} "
                f"| URL: {it.get('url', '')} | 要点: {it.get('takeaway', '')}"
            )
        digest_lines.append("")

    api_key = (os.environ.get("LLM_API_KEY") or "").strip()
    base_url = (os.environ.get("LLM_BASE_URL") or "https://api.openai.com/v1").strip()
    model = (os.environ.get("LLM_MODEL") or "gpt-4o-mini").strip()

    body = None
    llm_authored = False
    if api_key:
        body = call_llm("\n".join(digest_lines), api_key, base_url, model)
        llm_authored = body is not None

    if not body:
        body = build_deterministic_body(radar, recent_terms)

    briefing = radar.get("briefing") or []
    if briefing:
        summary = "；".join(b.get("headline", "") for b in briefing[:3] if b.get("headline")) + "。"
    else:
        summary = f"汇总 {date_range} 期间国内外大模型、论文、开源项目与社区热议的工程精华。"

    title = f"AI 工程周报 · {iso_year} 第 {iso_week:02d} 周"
    front_matter = (
        "---\n"
        f'title: "{yaml_escape(title)}"\n'
        f'date: {now.strftime("%Y-%m-%dT%H:%M:%S+08:00")}\n'
        f'week: "{week_id}"\n'
        f'range: "{date_range}"\n'
        f"itemCount: {total_items}\n"
        f"llmSynthesized: {'true' if llm_authored else 'false'}\n"
        f'summary: "{yaml_escape(summary[:180])}"\n'
        "draft: false\n"
        "---\n\n"
    )

    WEEKLY_DIR.mkdir(parents=True, exist_ok=True)
    out_path.write_text(front_matter + body, encoding="utf-8")
    print(f"Wrote weekly digest {out_path} (llm={llm_authored}, items={total_items}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
