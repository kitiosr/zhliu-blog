---
title: "01 FastAPI基础与AI接口设计"
summary: "从后端工程视角梳理 FastAPI 的项目结构、请求模型、响应模型，以及面向 AI 能力封装时应该如何设计稳定、可观测、可扩展的 HTTP 接口。"
date: 2026-07-03
draft: false
topics: 工程
tags:
  - FastAPI
  - AI接口
  - 后端开发
categories:
  - AI工程实践
---

FastAPI 很适合作为 AI 应用的接口层：它启动快、类型提示清晰、自动生成 OpenAPI 文档，并且天然适合用 Pydantic 定义请求和响应结构。对后端开发者来说，重点不是“把模型接口包一层 HTTP”，而是把 AI 能力设计成可维护的业务接口。

## AI接口和普通接口的区别

普通 CRUD 接口的输入、输出、异常通常比较稳定；AI 接口则多了几个变量：

- 模型输出不完全可控
- 响应耗时更长
- 上游模型服务可能限流、超时、降级
- prompt、模型版本、参数都会影响结果
- 同一个请求可能需要记录输入、输出、耗时和 token 消耗

因此 AI 接口设计要尽量把“不稳定的模型调用”包在“稳定的业务协议”后面。

## 推荐的项目结构

一个小型 FastAPI AI 服务可以从下面的结构开始：

```text
app/
  main.py
  api/
    routes_chat.py
    routes_embeddings.py
  schemas/
    chat.py
    common.py
  services/
    llm_service.py
    embedding_service.py
  core/
    config.py
    logging.py
```

核心原则是：

- `api/` 只处理 HTTP 入参、状态码和路由
- `schemas/` 定义请求和响应模型
- `services/` 封装模型调用、重试、降级和业务逻辑
- `core/` 放配置、日志、异常处理

不要把 prompt 拼接、模型调用和异常兜底都写进 Controller/Route 函数里，否则后续很难测试和复用。

## 一个基础接口示例

```python
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="AI API")


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    conversation_id: str | None = None


class ChatResponse(BaseModel):
    answer: str
    model: str
    request_id: str


@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    return ChatResponse(
        answer=f"收到你的问题：{request.message}",
        model="demo-model",
        request_id="req_001",
    )
```

这个接口虽然简单，但已经体现了几个好习惯：

- 入参有明确长度限制
- 响应结构固定
- 返回模型名称，方便排查问题
- 返回 `request_id`，方便日志关联

## 设计稳定的响应协议

AI 接口不要只返回一个字符串。更推荐使用固定结构：

```json
{
  "answer": "模型回答",
  "request_id": "req_xxx",
  "model": "model-name",
  "usage": {
    "input_tokens": 120,
    "output_tokens": 300
  }
}
```

如果前端或下游系统要展示来源、置信度、引用片段，也应该提前设计字段：

```json
{
  "answer": "结果",
  "citations": [
    {
      "title": "文档标题",
      "url": "https://example.com/doc",
      "score": 0.82
    }
  ]
}
```

后端接口的责任是屏蔽模型供应商差异，而不是把上游返回原样透传给业务端。

## 常见异常设计

AI 接口至少要区分这些错误：

- 参数错误：用户输入为空、长度超限
- 模型超时：上游响应太慢
- 模型限流：请求频率过高
- 内容不合规：输入或输出被安全策略拦截
- 系统错误：内部服务异常

可以统一返回：

```json
{
  "code": "MODEL_TIMEOUT",
  "message": "模型服务响应超时，请稍后重试",
  "request_id": "req_xxx"
}
```

这样前端能做明确提示，日志系统也能按错误码聚合。

## 工程建议

上线 AI 接口前，至少加上这些能力：

- 请求日志：记录 request_id、用户、接口、耗时
- 上游调用日志：记录模型、参数、状态码、错误类型
- 超时控制：不要无限等待模型响应
- 频率限制：防止单个用户打爆模型额度
- 配置化模型名称：不要把模型写死在业务代码里
- 响应结构测试：确保接口不会返回非预期字段

FastAPI 只是入口，真正的难点是把不确定的 AI 能力封装成稳定的工程接口。接口设计越早规范，后面做 RAG、Agent、工具调用和多模型切换时成本越低。

参考：

- FastAPI Request Body: https://fastapi.tiangolo.com/tutorial/body/
- FastAPI Response Model: https://fastapi.tiangolo.com/tutorial/response-model/
