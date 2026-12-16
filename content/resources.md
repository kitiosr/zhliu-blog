---
draft: true
title: "AI 导航"
summary: "大模型接口、MCP、Orca 和论文的一手资料入口。"
url: "/resources/"
showToc: false
hideMeta: true
disableShare: true
hiddenInRss: true
---

## 接口与协议

- 查模型接口、结构化输出和函数调用时，从 [OpenAI API 文档](https://platform.openai.com/docs/overview)、[Anthropic 文档](https://docs.anthropic.com/)或 [Gemini API 文档](https://ai.google.dev/gemini-api/docs)开始。
- 需要统一工具与上下文接入时，先看 [MCP 规范和 SDK](https://modelcontextprotocol.io/)，再核对具体 Host 支持哪些能力。
- 需要查开源权重、推理示例和 Transformers 接口时，可用 [Hugging Face 文档](https://huggingface.co/docs)。

## 做实验与写记录

- [Orca 编排文档](https://orca.dev/docs/cli/orchestration)解释 Run、Task、Worker 回报与决策条件。
- [arXiv 计算与语言](https://arxiv.org/list/cs.CL/recent)用于查论文原文和版本。
- [Hugo 文档](https://gohugo.io/documentation/)用于核对本站构建和内容组织。

## 遇到具体问题，从哪一页查

| 问题 | 直接查资料 | 本站示例 |
| --- | --- | --- |
| 字段必填，还能为空吗 | [JSON Schema 对象字段](https://json-schema.org/understanding-json-schema/reference/object#required) | [缺失的订单号](/posts/llm-order-evidence/) |
| 请求超时能重发吗 | [HTTP 幂等性](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2) | [丢失的回执](/posts/agent-timeout-receipt/) |
| 服务端什么时候发完一条消息 | [SSE 事件解析规则](https://html.spec.whatwg.org/multipage/server-sent-events.html#parsing-an-event-stream) | [中文切分测试](/posts/sse-split-utf8/) |
| 工具参数和调用编号放在哪里 | [MCP 工具消息](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) | [工单状态查询](/posts/mcp-ticket-status/) |
| 如何组织可复用的执行步骤 | [Agent Skills 文件格式](https://agentskills.io/specification) | [本地自检和动效验收](/skills/) |
| 两个分支怎么分开验证 | [Git worktree 手册](https://git-scm.com/docs/git-worktree) | [Orca 协作实录](/posts/orca-multi-agent-blog/) |
| 键盘动作怎么重放 | [Playwright Keyboard](https://playwright.dev/docs/api/class-keyboard) | [代码块滚动用例](/posts/keyboard-scroll-contract/) |

模型选择可从[三份模型卡和对比样本](/models/)开始。想读实验方法，先看[两篇论文的复现入口](/papers/)。
