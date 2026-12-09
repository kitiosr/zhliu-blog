---
title: "AI 手记"
summary: "记录构建博客与日常使用 AI 工程工具过程中的真实取舍、踩坑和阶段观察。"
url: "/notes/"
showToc: false
hideMeta: true
disableShare: true
hiddenInRss: true
---

## 同一个 Hugo 项目，有两个工作目录

第一次给 Worker 跑构建时，主工作区刚验证过，独立工作树却读不到 PaperMod。回看文件树才发现，项目代码有了，主题子模块还没初始化。

本机验证时，临时用 `--themesDir` 指向同一版本的主题就能继续。长期做法是让每个工作树都初始化并检查主题版本。这是[本次 Orca 实战](/posts/orca-multi-agent-blog/)里第一个可以避免的等待。

## 留一个问题

如果一个 Agent 在八分钟内只探索文件、没有可验证的改动，什么时候该收窄任务？下一轮可以试着要求它先交一个可运行的最小结果，再决定哪些边界值得加测。
