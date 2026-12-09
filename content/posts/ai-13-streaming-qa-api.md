---
title: "13 流式问答接口设计"
summary: "系统梳理流式问答的后端实现方式：SSE、StreamingResponse、断连处理、错误协议、日志落库和前端展示，适合聊天机器人和 RAG 问答场景。"
date: 2026-07-03
draft: false
topics: 工程
indexOrder: 4
tags:
  - 流式问答
  - FastAPI
  - SSE
categories:
  - AI工程实践
---

AI 问答接口如果等完整答案生成后再返回，用户会感觉很慢。流式问答的目标是让模型边生成边返回，前端逐字或逐段展示，降低首字延迟。

招聘要求里提到“流式问答”，说明你需要理解后端 streaming 的实现和边界，而不只是前端打字机效果。

## 常见方案

主流方案有：

- SSE：Server-Sent Events，适合服务端向浏览器单向推送文本
- WebSocket：适合双向实时通信
- HTTP chunked response：底层传输方式

聊天问答最常用 SSE，因为它简单、兼容 HTTP、容易接入网关。

## FastAPI流式响应

FastAPI 可以用 `StreamingResponse` 返回流式内容：

```python
from collections.abc import AsyncIterator
from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()


async def token_stream() -> AsyncIterator[str]:
    for token in ["你好", "，", "这是", "流式", "回答"]:
        yield f"data: {token}\n\n"


@app.get("/api/chat/stream")
async def chat_stream():
    return StreamingResponse(
        token_stream(),
        media_type="text/event-stream",
    )
```

SSE 每条消息通常用：

```text
data: 内容

```

也可以加事件类型：

```text
event: message
data: {"delta": "你好"}

```

## 推荐的事件协议

不要只推纯文本，建议定义事件协议：

```text
event: start
data: {"request_id": "req_001"}

event: delta
data: {"content": "你好"}

event: citation
data: {"title": "退款规则", "url": "..."}

event: done
data: {"finish_reason": "stop"}
```

错误也要有协议：

```text
event: error
data: {"code": "MODEL_TIMEOUT", "message": "模型响应超时"}
```

这样前端能明确区分开始、增量文本、引用、结束和错误。

## RAG流式问答流程

RAG 场景通常不是一开始就流式：

```text
1. 接收问题
2. 检索知识库
3. 组装 prompt
4. 调用模型流式生成
5. 边生成边推给前端
6. 完整答案落库
```

检索阶段可以先返回状态：

```text
event: status
data: {"message": "正在检索知识库"}
```

体验会更好，也方便定位耗时。

## 客户端断开处理

用户关闭页面后，后端应该停止上游模型调用，否则会浪费 token。

伪代码：

```python
async def stream_answer(request):
    async for token in llm_stream:
        if await request.is_disconnected():
            await llm_stream.aclose()
            break
        yield encode_sse("delta", {"content": token})
```

断连处理是生产系统必须考虑的点，尤其是模型输出很长时。

## 日志和落库

流式响应有一个难点：答案是一段段生成的，但业务通常需要保存完整答案。

可以这样做：

```python
chunks = []

async for token in llm_stream:
    chunks.append(token)
    yield encode_sse("delta", {"content": token})

full_answer = "".join(chunks)
await conversation_repo.save_answer(full_answer)
```

如果中途失败，也要保存状态：

```text
status: failed
partial_answer: 已生成的部分
error_code: MODEL_TIMEOUT
```

这样用户刷新后，系统知道上一次回答是否完整。

## 代理和网关问题

流式接口容易被代理缓冲。部署时要确认：

- Nginx 是否关闭响应缓冲
- Cloudflare/网关是否支持 streaming
- 服务超时时间是否足够
- 前端是否按流读取
- 后端是否定期 flush 数据

有些环境里本地正常，线上却一次性返回，通常就是代理层缓冲导致的。

## 面试要能讲清楚的点

流式问答相关问题通常包括：

- SSE 和 WebSocket 的区别
- FastAPI 如何返回流式响应
- RAG 流式前为什么还要先检索
- 用户断开连接后如何停止模型调用
- 流式中途失败如何通知前端
- 如何保存完整回答
- 如何处理网关缓冲

流式问答不是 UI 动画，而是一套从模型、后端、网关到前端的协议设计。

参考：

- FastAPI Custom Response and StreamingResponse: https://fastapi.tiangolo.com/advanced/custom-response/
- MDN Server-sent events: https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events
