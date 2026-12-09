---
title: "03 LLM API调用原理"
summary: "从 HTTP 协议、消息结构、采样参数、流式响应、超时重试和成本控制几个角度，理解后端服务调用大模型 API 时真正要管理的工程问题。"
date: 2026-07-03
draft: false
topics: 大模型
indexOrder: 2
tags:
  - LLM
  - API设计
  - 模型调用
categories:
  - AI工程实践
---

调用 LLM API 表面上只是发一个 HTTP 请求，实际工程里要处理的是“远程、昂贵、慢速、概率性服务”的调用问题。把它当普通接口调用，很容易在超时、限流、成本和输出质量上踩坑。

## 一次模型调用包含什么

典型 LLM 请求至少包含：

- 模型名称
- 系统指令
- 用户输入
- 历史上下文
- 采样参数
- 输出格式约束
- 超时和重试策略

伪代码如下：

```python
request = {
    "model": "model-name",
    "messages": [
        {"role": "system", "content": "你是一个后端开发助手"},
        {"role": "user", "content": "解释数据库索引失效的原因"},
    ],
    "temperature": 0.2,
    "max_tokens": 800,
}
```

不要只关注 `messages`，参数和调用策略同样影响结果。

## system、user、assistant 的作用

常见消息角色可以理解为：

- `system`：定义模型行为边界和角色
- `user`：用户当前输入
- `assistant`：历史回答，用于多轮上下文

一个常见错误是把所有要求都塞进用户输入里。更好的做法是把稳定规则放到 system，把任务输入放到 user。

例如：

```text
system:
你是一个接口评审助手。回答必须指出风险、改进建议和测试点。

user:
请评审下面这个下单接口设计...
```

这样业务规则更稳定，也更容易复用。

## temperature 不是“聪明程度”

`temperature` 控制输出随机性，不是控制模型能力。

经验值：

- 分类、抽取、结构化输出：`0` 到 `0.2`
- 文案、头脑风暴：`0.7` 左右
- 创意写作：可以更高

后端系统里，大多数可自动化任务应该偏低温度，因为稳定性比新奇性更重要。

## 流式响应

流式响应适合聊天、长文本生成和需要降低首字延迟的场景。

非流式：

```text
请求 -> 等完整结果 -> 一次性返回
```

流式：

```text
请求 -> 模型边生成边返回 token -> 前端逐步展示
```

流式接口要额外考虑：

- 客户端断开连接时如何取消上游请求
- 生成中途失败时如何展示错误
- 是否需要把完整输出落库
- 日志如何记录最终响应

如果业务要做审核、结构化解析或事务处理，非流式往往更容易保证一致性。

## 超时、重试和幂等

LLM API 可能因为网络、限流、供应商波动而失败。建议：

- 设置连接超时和读取超时
- 只对可重试错误重试
- 重试使用指数退避
- 给每次业务请求生成 `request_id`
- 不要对已经产生副作用的流程盲目重试

示例：

```python
import httpx


async def call_llm(payload: dict) -> dict:
    timeout = httpx.Timeout(connect=3.0, read=60.0, write=10.0, pool=5.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
        response = await client.post("https://llm.example.com/v1/chat", json=payload)
        response.raise_for_status()
        return response.json()
```

生产环境里还应该把状态码、耗时、错误类型记录到日志或指标系统。

## 成本控制

LLM 调用的成本通常和 token 数相关。后端要控制：

- 输入长度
- 历史上下文长度
- 检索召回数量
- 输出最大长度
- 重试次数
- 是否缓存相同请求

不要把整篇文档、完整聊天历史、所有候选资料都塞给模型。上下文越长，成本越高，响应越慢，噪声也越多。

## 推荐封装

不要在业务代码里散落模型调用。建议封装一个 `LLMService`：

```python
class LLMService:
    async def chat(self, messages: list[dict], *, temperature: float = 0.2) -> str:
        ...

    async def extract_json(self, prompt: str, schema_name: str) -> dict:
        ...

    async def summarize(self, text: str) -> str:
        ...
```

业务层调用语义化方法，而不是直接拼供应商 API 参数。这样后续切模型、加缓存、加熔断、做审计都会更容易。

## 排查清单

当模型接口效果不稳定时，优先检查：

- 输入是否过长
- prompt 是否混合了多种任务
- temperature 是否过高
- 是否缺少输出示例
- 是否把历史上下文无限累加
- 上游是否限流或超时
- 是否记录了完整 request_id 链路

LLM API 调用的核心不是“调通接口”，而是把模型调用纳入后端系统的可靠性、可观测性和成本控制体系里。
