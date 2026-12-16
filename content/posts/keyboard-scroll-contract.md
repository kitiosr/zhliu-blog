---
title: "怎样证明 AI 修好了代码块的键盘滚动？"
summary: "用这篇文章自己当测试页面。先让一行代码超出手机宽度，再按方向键，分别检查代码、页面和复制按钮的位置。"
date: 2026-12-14
indexOrder: 8
draft: false
topics: ai-coding
categories: [工程实战]
tags: ["AI Coding","Playwright","回归测试"]
---

把浏览器缩窄到 375 像素，用 Tab 键一路走到下面的代码块。看到焦点框后按几次右方向键。行尾的 `end-of-line` 应该向你靠近，右上角的复制按钮应该原地不动。

```javascript
const trace = ["request received", "index loaded", "keyboard moved the focused code block", "copy button stayed where it was", "end-of-line"]
```

这行数组故意写得很长。它是一个可以随文章保留下来的测试样本。下次博客换主题，仍然能拿同一页复查。

## 为什么截图会让人误判

在[第一次 Orca 协作](/posts/orca-multi-agent-blog/)里，代码块的外层 `pre` 可以获得焦点，横向溢出却交给了内层 `code`。用触控板在代码区域横滑，看起来一切正常。键盘操作抵达另一层元素，那个元素自己的滚动距离始终是零。

检查时先问[内容有没有超过元素的可见宽度](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollWidth)。如果测试用的代码比屏幕还短，按多少次方向键都不会有位移。这种结果应该算测试条件不成立。

## 用三个坐标验收

在已经安装 Playwright 和 Chromium 的 Node.js 项目里，把下面的代码保存为 `scroll.cjs`。启动本站的 Hugo 预览后执行 `node scroll.cjs http://127.0.0.1:14393`，端口按本机情况替换。

```javascript
const { chromium } = require("playwright")
const assert = require("node:assert/strict")

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 720 } })
    await page.goto(process.argv[2] + "/posts/keyboard-scroll-contract/")
    await page.evaluate(() => document.fonts.ready)
    const pre = page.locator(".post-content .highlight > pre").first()
    const button = pre.locator("..").locator(".copy-code")
    await pre.focus()
    const x = () => button.evaluate(el => el.getBoundingClientRect().x)
    const buttonX = await x()
    assert.ok(await pre.evaluate(el => el.scrollWidth > el.clientWidth))
    const start = await pre.evaluate(el => el.scrollLeft)
    await page.keyboard.press("ArrowRight")
    await page.waitForFunction(
      n => document.activeElement.scrollLeft > n, start, { timeout: 2000 }
    )
    assert.ok(await pre.evaluate((el, n) => el.scrollLeft > n, start))
    assert.equal(await page.evaluate(() => window.scrollX), 0)
    assert.ok(Math.abs(await x() - buttonX) < 1)
  } finally {
    await browser.close()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
```

默认使用 Playwright 配套的 Chromium。如果本机已有单独安装的浏览器，可用环境变量 `CHROMIUM_PATH` 指定可执行文件。

为什么用等待条件？[Playwright 发出按键](https://playwright.dev/docs/api/class-keyboard#keyboard-press)之后，浏览器可能还在滚动。只要代码已经开始向右移动，就有了要找的证据。这里没有写死每次必须移动多少像素。

## 这段脚本还漏了一步

`focus()` 可以直接把焦点送到元素上。即使有人把 `tabindex` 改成 −1，脚本也有可能通过。真正用键盘阅读的人却走不到那里。所以开头那次从地址栏附近一路按 Tab 的检查仍值得保留。

把这条用例交给编程助手时，连同[点阵图的越界检查](/posts/canvas-peak-regression/)一起看，会发现两次都需要指定「何时看、看哪个元素、读哪个数」。这比让它交两张完工截图更容易复查。
