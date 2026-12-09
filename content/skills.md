---
title: "Skills 仓库"
summary: "沉淀可复用的 Agent SKILL.md 编写规范与可直接复制的本地指令片段。"
url: "/skills/"
showToc: false
hideMeta: true
disableShare: true
hiddenInRss: true
---

## 提交前的本地自检

把下面片段保存为一个 `SKILL.md`，可用于重复交代「改了什么、检查过什么」。这个示例尚未打包发布。

```markdown
---
name: local-change-review
description: 核对已经完成的本地改动，并记录构建与测试结果。
---

# 本地改动自检

1. 用 git status --short 和 git diff 定位本次涉及的文件。
2. 在暂存前检查 git diff --check，暂存后检查 git diff --cached --check。
3. 执行项目提供的构建或测试，并记录命令、结果和失败原因。
4. 汇报改动范围、通过的检查和未测条件。
```

这个 Skill 的输出是本地验收记录。用它复查本文的协作案例时，可以把「键盘触发滚动」和「手机触屏体验」分别记录，因为二者需要不同的证据。
