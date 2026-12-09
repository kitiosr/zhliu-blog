---
title: "Agent 实验室"
summary: "记录真实多 Agent 协作、工作树隔离与自动化验证的实验现场与复盘。"
url: "/lab/"
showToc: false
hideMeta: true
disableShare: true
hiddenInRss: true
---

## 实验 01 · 两个工作树，一篇博客

[阅读 Orca 协作复盘](/posts/orca-multi-agent-blog/)，跟着三个提交看清一次改动是怎么交付的：

- `7dc23f7` 是共同基线。两位 Worker 的任务可以从这里独立复查。
- `193c93d` 是 Antigravity 的视觉提交，只改了一个 CSS 文件。
- `4ec487a` 是审核后合入本地改版分支的提交。

**复验方式**。把浏览器调到 375px，用 Tab 聚焦一块超过一屏宽的代码，按右键。观察代码是否横向移动，页面是否保持原宽，以及复制按钮有没有跟着滚走。

下一项待做实验是模拟工具超时。给 Agent 同样的任务，分别返回超时、空结果和权限不足，记录它何时重试、停止或请求人工判断。
