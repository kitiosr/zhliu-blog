---
title: "提交前的 Skill 漏掉了新文件，我给它留了一道考题"
summary: "一个全新的 JavaScript 文件能在本机运行，却可能从交付里消失。用临时 Git 目录造出反例，再把工作区、暂存区和未跟踪文件拆进一份检查报告。"
date: 2026-12-14
indexOrder: 13
draft: false
topics: mcp-skills
categories: [工程实战]
tags: ["Skills","Git","AI Coding"]
---

这个博客的专题点阵图放在独立文件 `assets/js/topic-plot.js` 里。Hugo 能直接读取工作目录里的新脚本，Git 却可能还没开始跟踪它。于是「本地构建成功」和「下一个人拿到这些文件也能构建」之间，隔着一份容易漏看的清单。

如果给 Agent 的任务只有「跑一下 `git diff --check`」，即使命令成功，也回答不了新文件有没有进入下一次提交。

## 一分钟造个反例

下面在临时目录里创建一个独立的小仓库，离开括号就回到原来的工作路径。不会改当前项目，也不会创建提交。使用 macOS 或 Linux 的 shell 即可。

```bash
(
  set -eu
  demo=$(mktemp -d)
  cd "$demo"
  git init -q
  printf '%s\n' '<script src="plot.js"></script>' > index.html
  git add index.html
  printf '%s\n' 'console.log("loaded")' > plot.js
  git diff --check
  git diff --cached --check
  git status --short --untracked-files=all
)
```

前两项检查都能通过。最后一条命令会列出 `A  index.html` 和 `?? plot.js`。如果此时只交付暂存区，页面会引用一个没有一起交出去的脚本。

[Git diff 手册](https://git-scm.com/docs/git-diff#Documentation/git-diff.txt---check)说明了 `--check` 检查的差异问题。[Git status 手册](https://git-scm.com/docs/git-status#_short_format)解释了短格式中的两列和 `??`。把它们放在一起，才看得到这次遗漏。

## 给 Skill 一条能失败的验收条件

可以把下面这段保存为 `review-delivery/SKILL.md`。目录和文件头遵循 [Agent Skills 格式](https://agentskills.io/specification)。是否自动发现这份文件取决于使用的宿主。

```markdown
---
name: review-delivery
description: 在准备提交前只读核对 Git 文件清单，找出遗漏的新依赖和未执行的检查。
---

1. 读取 git status --short --untracked-files=all，区分暂存、未暂存和新文件。
2. 分别读取 git diff 和 git diff --cached，核对改动中新引用的本地路径。
3. 如果引用指向未跟踪文件，列出引用处和目标路径，标为待确认。
4. 分别执行两种范围的 git diff --check，记录命令与退出状态。
5. 报告文件遗漏、通过项、未测项。不要自动暂存、修改或提交。
```

拿刚才的样本验收时，报告里必须同时出现 `index.html`、`plot.js` 和「未跟踪」。再把脚本放进样本的暂存区，这条告警就应该消失。这样才能分清 Skill 发现了真实遗漏，还是每次都在复述同一句提醒。

这个检查仍然看不到所有运行时拼出来的路径。最终交付前还要看[合并后的真实入口](/posts/worker-contract-test/)能否工作。
