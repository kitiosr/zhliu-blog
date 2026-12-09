---
title: "一次真实的 Orca 协作：三位 AI Agent 怎么改我的博客"
summary: "从一个无法用键盘横向滚动的代码块说起，记录 Codex、Antigravity 和 DeepSeek Harness 如何在同一个 Hugo 项目里拆任务、交付和做验收。"
date: 2026-12-09
draft: false
topics: multi-agent
categories:
  - 工程实战
tags:
  - Orca
  - Codex
  - Antigravity
  - DeepSeek Harness
  - Git Worktree
---

在 375 像素宽的浏览器里，一段长代码可以用鼠标横向拖动。把焦点移到代码块，按右方向键，滚动距离却是 **0 像素**。

这是 Antigravity 在改我博客时找到的问题。它原本领到的是「精修首页和阅读体验」，这句话听起来容易变成调颜色和挪间距。它最后交回来的是一处可复现的问题、一份只改 CSS 的提交，以及一组可以用来复验的截图。

这次我用 Orca 让 Codex、Antigravity 和 DeepSeek Harness 分工。博客本身只是 Hugo 和 PaperMod，范围很小，适合看清一次多 Agent 协作的成本到底花在了哪里。

## 我怎么拆任务

我先把工程索引风格的改版存成一个本地提交 `7dc23f7`。然后两个 Worker 从同一提交拿到自己的 Git 工作树。

| 角色 | 交付物 | 改动边界 |
| --- | --- | --- |
| Codex | 拆任务、核查提交、复测 | 维护本地集成分支 |
| Antigravity | 手机导航和文章阅读体验 | 只改 `assets/css/extended/engineering.css` |
| DeepSeek Harness | 可分享的搜索链接和标题匹配排序 | 只改搜索脚本、搜索模板与索引 |

我想让每个人交回的东西都可以单独接收。即使搜索改动晚一点完成，我也能先验证和合入 CSS。工作树让两套文件有各自的落脚点。文件边界和共同基线则让审查时能明确判断改动有没有越界。

## Orca 起跑前卡了一次

第一次从当前 Codex 聊天创建 Orca Run，CLI 返回了 `no_active_sender_terminal`。仓库路径和工具都能读取，缺的是 Orca 用来把任务回报送到协调者的身份。

解决办法是在 Orca 内开一个 Codex 协调会话。它有自己的回报队列，负责派发两个 Worker，并在 Worker 发回结果时继续。这一点比「让两个终端都跑起来」更影响合作。任务启动、任务结束、提交通过审查，是三个不同的状态。

第二个小插曲出在 PaperMod。新工作树的子模块目录是空的，Worker 一度花时间排查 Git。验收可以直接使用同机已有的主题目录：

```bash
hugo --themesDir /path/to/zhliu-blog/themes \
  --minify --destination /tmp/blog-worker-check
```

这里应该用同一版本的主题。要拿这条命令做团队工作流，也可以先把子模块初始化放进工作区准备步骤，避免每个 Worker 各自排查。

## 视觉改动是怎么验收的

Antigravity 最终只改了一个 CSS 文件。手机顶栏的点击区域至少有 **44 × 44 像素**。代码块把横向滚动放到了真正能获得键盘焦点的 `pre` 元素，复制按钮还是留在原位。

![移动端长代码块获得键盘焦点并横向滚动后，复制按钮仍在右上角](/images/posts/orca-multi-agent-blog/keyboard-scroll.webp)

我在本地复测了触控区域的几何尺寸、方向键滚动和复制反馈，随后把视觉提交 `193c93d` 合入本地改版分支。测试用的是无头 Chromium，覆盖 320、375、768、1280 像素。这个范围足以验证这次改动列出的检查项。Safari、Firefox 和真实触屏设备留作下一轮验证。

## 搜索晚一点才交付

第一轮视觉改动合入时，搜索任务还在进行。它花了较长时间检查子模块和浏览器工具，协调会话后来把任务收窄到先交搜索改动。DeepSeek Harness 随后交回提交 `c5fef0e`，只改了搜索脚本。打开 [带关键词的搜索链接](/search/?q=Agent) 可以恢复查询，输入时只更新当前地址，标题命中排在正文匹配前，加载失败时可以重试。

DeepSeek Harness 已在后续的文章素材任务里帮我从回报中提取了三个有证据的技术点。开始任务、写出代码和通过验收分别记录，可以避免把一个正在执行的任务写成已经交付的成绩。

## 下次我会从验收往回写任务

如果你也想试一次，可以从两个互不抢文件的小任务开始。任务单上我会留下这四项：

1. **从哪里开始**。写清基线提交和主题依赖。
2. **改哪些文件**。各自提交，协调者可以逐个接收。
3. **怎样重现**。给出能亲自看到的结果，比如「用 Tab 聚焦一段长代码，按右键，`scrollLeft` 应大于 0」。
4. **拿什么交付**。提交 SHA、实际跑过的检查和未验证的范围。

这次最值得保留的就是那个 **0 像素**。拿到具体结果之后，设计、实现和验收才有了共同目标。后续我会在 [Agent 实验室](/lab/) 继续整理这类可复验的小实验。

参考资料见 [Orca 编排命令](https://orca.dev/docs/cli/orchestration)与 [Git worktree 文档](https://git-scm.com/docs/git-worktree)。
