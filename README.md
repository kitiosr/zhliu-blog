# zhliu's AI Engineering Radar

> 零服务器成本、全自动运转的个人 **AI 工程雷达与概念指南**：每日早中晚追踪国内外大模型、精选论文、开源项目与社区热议，经 LLM 提炼克制的中文工程要点，每周自动归档工程周报。

- **在线访问**：[https://zhliu.com/](https://zhliu.com/)
- **术语与选型指南**：[https://zhliu.com/glossary/](https://zhliu.com/glossary/)
- **每周 AI 工程周报**：[https://zhliu.com/weekly/](https://zhliu.com/weekly/)（支持 [周报 RSS](https://zhliu.com/weekly/index.xml)）
- **AI 索引文件**：[https://zhliu.com/llms.txt](https://zhliu.com/llms.txt)

---

## 核心模块

| 模块 | 路径 | 说明 |
| --- | --- | --- |
| **今日 30 秒速览 + 双栏看板** | `/` | 3 条今日核心导读、一键复制日报、5 模块双栏对比看板、未读 `NEW` 与本地收藏 |
| **国内大模型** | `/china/` | 追踪 DeepSeek、Qwen、智谱 GLM、Kimi、MiniMax、字节 Seed、腾讯、阶跃星辰等一手发布与国内动态 |
| **海外前沿** | `/global/` | 追踪 OpenAI、Google DeepMind、Hugging Face 与 Simon Willison 工程博客 |
| **论文速递** | `/papers/` | Hugging Face Daily Papers 高赞精选，附 arXiv 与代码仓库直达 |
| **开源雷达** | `/opensource/` | 近 30 天高星 AI/Agent/MCP 新项目 + vLLM / SGLang / Ollama / LangGraph / MCP SDK / Claude Code 等版本发布 |
| **社区热议** | `/community/` | Hacker News 高分 AI 工程讨论（附原文与 HN 评论区直达） |
| **AI 术语与选型指南** | `/glossary/` | 6 类产品技术栈透视（含 Seedance 视频模型、企业生产 Agent 等）、35+ 个核心术语精讲、3 张工程选型决策表；雷达条目自动内链对应术语 |
| **AI 工程周报** | `/weekly/` | 每周日晚 21:00 自动总结归档本周重点动态与趋势判断 |

### 站点体验细节
- **全站 `⌘K` / `/` 快捷搜索**：覆盖全部雷达条目、术语与历期周报
- **原位术语速查浮卡**：点击雷达卡片里的 `📖 术语` 徽章原地弹出核心释义，无需跳页打断阅读
- **极客键盘漫游与一键分享**：`j / k` 切换条目、`o` 打开原文、`c` 复制排版分享文案、`s` 收藏、`t` 切换主题、`?` 打开快捷键速查
- **零后端状态记忆**：基于 `localStorage` 实现未读 `NEW` 徽标、全部已读（含 5 秒撤销）、标签点击即筛、本地稍后读与同步倒计时

---

## 技术架构（零服务器运维）

```text
公开一手 API / RSS（HF / GitHub / HN / 官方博客）
        │
        ▼
GitHub Actions 定时任务（零第三方依赖 Python 3）
  ├─ 每日 08:00 / 13:00 / 20:00 BJT → scripts/fetch_radar.py → data/radar.json（+ 自动捕捉新术语到 data/glossary.json）
  └─ 每周日 21:00 BJT               → scripts/generate_weekly.py → content/weekly/YYYY-Www.md
        │  （按 URL 增量缓存 LLM 提炼结果，无变更不提交）
        ▼
Hugo + PaperMod（纯静态生成 + JSON-LD + llms.txt）
        │
        ▼
Cloudflare Workers Assets（全球边缘分发 + static/_headers 缓存与安全头）
```

---

## 快速复刻（Fork & 自部署）

1. **Fork 本仓库**，在 `hugo.yaml` 修改 `baseURL`、`title` 与文案，在 `wrangler.jsonc` 修改域名路由（或直接部署到 Cloudflare Pages / GitHub Pages）。
2. 在 GitHub 仓库 **Settings → Secrets and variables → Actions** 配置 OpenAI 兼容接口密钥：
   - `LLM_API_KEY`（必填）：支持 OpenAI、DeepSeek、OpenRouter、Gemini 兼容端点等
   - `LLM_BASE_URL`（可选，默认 `https://api.openai.com/v1`）
   - `LLM_MODEL`（可选，默认 `gpt-4o-mini`）
3. 在 **Actions** 页面手动运行一次 `Update AI Engineering Radar` 与 `Generate Weekly AI Digest` 即可完成首次同步，之后全自动运行。

---

## 本地开发与校验

```bash
# 本地实时预览（含草稿加 -D）
hugo server

# 本地试跑一次雷达抓取（不配 LLM_API_KEY 时平滑回退原始摘要）
python3 scripts/fetch_radar.py --dry-run

# 本地生成/更新本周周报
python3 scripts/generate_weekly.py --force

# 生产压缩构建检查
hugo --minify --cleanDestinationDir
```

---

## License

[MIT](./LICENSE) © 2026 zhliu
