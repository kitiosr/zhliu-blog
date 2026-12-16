---
draft: true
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
2. 核对新增的本地引用，若目标文件未跟踪则同时列出引用方和目标文件。
3. 在暂存前检查 git diff --check，暂存后检查 git diff --cached --check。
4. 执行项目提供的构建或测试，并记录命令、结果和失败原因。
5. 汇报改动范围、通过的检查和未测条件。
```

这个 Skill 的输出是本地验收记录。用它复查本文的协作案例时，可以把「键盘触发滚动」和「手机触屏体验」分别记录，因为二者需要不同的证据。

测试它时，可以准备[一个漏掉 plot.js 的临时仓库](/posts/skill-review-missing-files/)。两条差异检查都会成功，报告仍然应当指出脚本未跟踪。

## 复查一段交互动效

把下面的文件放在 `check-motion/SKILL.md`。它适合已经有本地预览和浏览器工具的项目。若只能拿到静态截图，保留能确认的部分，把时序检查列为未测。

```markdown
---
name: check-motion
description: 验收本地网页的循环动画，检查完整周期、画布边缘和减少动态效果设置。
---

1. 记录预览地址、动效位置、预期周期和可用的浏览器。
2. 在窄屏、平板和桌面宽度各观察一个完整周期，保留最接近边缘的一帧。
3. 滚出可视区再返回，核对停止与恢复。启用减少动态效果后检查静态画面。
4. 对照截图和帧时间记录，注明哪些数值来自脚本采样，哪些来自浏览器。
5. 按复现条件、实际结果、证据路径和未测设备汇报，不改项目文件。
```

可从[波峰越界案例](/posts/canvas-peak-regression/)取得已知的失败样本。若任务换成「查一张工单」，工具要负责读取状态，工作步骤负责决定查到不同结果后怎么办。对照[一份 MCP 工具定义](/posts/mcp-ticket-status/)就能看出这两部分各自要写什么。
