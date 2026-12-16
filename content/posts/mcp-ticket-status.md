---
title: "只查工单进度，一把 MCP 工具应该暴露多少参数？"
summary: "用户只想知道上次提交是否成功。把开放式查询缩成按请求编号查状态，沿着工具清单、调用参数和返回结果走一遍，找出哪些信息应该由服务端决定。"
date: 2026-12-14
indexOrder: 6
draft: false
topics: mcp-skills
categories: [工程实战]
tags: ["MCP","工具调用","Agent"]
---

「刚才那张工单到底建好了吗？」这个问题不需要 Agent 获得一整套工单管理能力。只要服务端能按原请求编号确认执行结果，就可以先做一把只读工具。

下文按 [MCP 2025-11-25 版工具规范](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)写一份消息样例，省略初始化过程。编号和返回值都是演示数据，可以拿来做契约测试。这里没有连接工单系统。

## 先写调用者真正知道的字段

客户端通过 `tools/list` 取得工具清单。下面是 `result.tools` 中的一个元素。只有一个必填字段，因为调用者手上恰好只有建单时保存的请求编号。

```json
{
  "name": "get_ticket_status",
  "description": "按创建请求编号查询处理状态。只查询，不创建或修改工单。",
  "inputSchema": {
    "type": "object",
    "properties": {
      "request_id": {"type": "string", "pattern": "^r-[0-9]+$"}
    },
    "required": ["request_id"],
    "additionalProperties": false
  }
}
```

为什么没有 `user_id` 和 `workspace`？这里假定登录信息和当前工作区已经由宿主确定。服务端应当依照可信的会话上下文限制查询范围，再验证请求编号。参数格式过关只说明它长得像一个编号。

## 消息里有两个不同的 id

```json
{
  "jsonrpc": "2.0",
  "id": 42,
  "method": "tools/call",
  "params": {
    "name": "get_ticket_status",
    "arguments": {"request_id": "r-17"}
  }
}
```

`42` 用于匹配这次调用和响应。`r-17` 指向更早的业务操作。稍后再查，外层调用编号可以换成 43，内层仍然要拿着 r-17。

```json
{
  "jsonrpc": "2.0",
  "id": 42,
  "result": {
    "content": [{"type": "text", "text": "{\"request_id\":\"r-17\",\"state\":\"pending\"}"}],
    "structuredContent": {"request_id": "r-17", "state": "pending"}
  }
}
```

查询执行成功，工单仍在处理。把这两个状态合并成一个 `success`，很容易让 Agent 提前向用户报喜。

## 留三条反例给接口评审

1. 传入空编号。预期在读取工单前拒绝，不能退化成「查最近一张」。
2. 编号格式正确但当前会话无权读取。预期不返回工单内容，也不暗示其他工作区有哪些记录。
3. 记录仍是 `pending`。预期只更新进度，下一次查询受[等待预算](/posts/agent-stop-rules/)约束。

如果产品后来要加「催办」，我会给它单独的操作入口和授权流程。这样一来，从[丢失回执](/posts/agent-timeout-receipt/)恢复时，查询路径始终只读。
