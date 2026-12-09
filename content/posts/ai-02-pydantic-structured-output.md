---
title: "02 Pydantic与结构化数据输出"
summary: "介绍如何用 Pydantic 约束输入输出、表达业务结构，并把大模型的不稳定文本输出转成后端系统可以验证、存储和消费的结构化数据。"
date: 2026-07-03
draft: false
topics: 工程
tags:
  - Pydantic
  - 结构化输出
  - 数据建模
categories:
  - AI工程实践
---

AI 应用里最容易失控的地方，是把模型返回的一段自然语言直接交给业务系统。自然语言适合展示给人，但不适合直接进入数据库、规则引擎或自动化流程。后端系统需要的是结构化数据。

Pydantic 的价值就在这里：它把“模型说了什么”变成“系统能不能接受”。

## 为什么需要结构化输出

假设你让模型从用户输入中提取工单信息：

```text
用户说：线上支付接口从上午开始大量超时，影响订单创建。
```

模型可能返回：

```text
这是一个 P1 级别的支付故障，影响订单创建。
```

人能看懂，但系统无法稳定消费。更好的结果是：

```json
{
  "category": "payment",
  "severity": "P1",
  "summary": "支付接口大量超时，影响订单创建",
  "need_oncall": true
}
```

结构化输出能让后端继续做路由、告警、统计和自动化处理。

## 用 Pydantic 定义业务结构

```python
from enum import Enum
from pydantic import BaseModel, Field


class Severity(str, Enum):
    p0 = "P0"
    p1 = "P1"
    p2 = "P2"
    p3 = "P3"


class TicketExtract(BaseModel):
    category: str = Field(description="问题所属业务域")
    severity: Severity
    summary: str = Field(max_length=200)
    need_oncall: bool
```

这个模型表达了几个约束：

- `severity` 只能是固定枚举
- `summary` 最长 200 字符
- `need_oncall` 必须是布尔值
- 字段缺失或类型错误时直接校验失败

这比“相信模型会按要求返回 JSON”可靠得多。

## 结构化输出的处理流程

推荐流程如下：

```text
用户输入
  -> prompt约束输出格式
  -> 模型返回JSON文本
  -> json.loads解析
  -> Pydantic校验
  -> 业务系统消费
```

示例代码：

```python
import json
from pydantic import ValidationError


def parse_ticket(raw_text: str) -> TicketExtract:
    try:
        data = json.loads(raw_text)
        return TicketExtract.model_validate(data)
    except json.JSONDecodeError as exc:
        raise ValueError("模型没有返回合法 JSON") from exc
    except ValidationError as exc:
        raise ValueError(f"模型返回结构不符合约束: {exc}") from exc
```

真实项目里，不要把解析失败简单吞掉。解析失败说明 prompt、模型能力或业务约束之间存在冲突，需要记录样本并优化。

## prompt中要明确输出协议

可以这样约束模型：

```text
你是一个工单分类助手。
请只返回 JSON，不要返回 Markdown，不要解释。

字段要求：
- category: string，业务域
- severity: string，只能是 P0/P1/P2/P3
- summary: string，200 字以内
- need_oncall: boolean
```

同时给一个样例：

```json
{
  "category": "payment",
  "severity": "P1",
  "summary": "支付接口大量超时，影响订单创建",
  "need_oncall": true
}
```

示例很重要。很多模型对“文字描述”理解不如对“输入输出样例”稳定。

## 常见问题

### 字段多了怎么办

如果业务只消费固定字段，建议默认拒绝未知字段，避免模型偷偷返回业务端没预期的数据。

```python
from pydantic import BaseModel, ConfigDict


class StrictOutput(BaseModel):
    model_config = ConfigDict(extra="forbid")
```

### 字段缺失怎么办

不要默认补空值，除非业务允许。缺失字段通常意味着模型没有理解任务，应该重试或进入人工处理。

### JSON解析失败怎么办

可以做一次有限重试，让模型修复自己的输出：

```text
上一次输出不是合法 JSON。请根据原始任务重新输出合法 JSON，只返回 JSON。
```

但重试次数要有限，避免无限消耗 token。

## 工程建议

结构化输出最好按“外部不可信输入”处理：

- 模型返回必须校验
- 校验失败必须记录原始输出
- 结构定义要版本化
- 业务系统只消费 Pydantic 校验后的对象
- 重要流程要保留人工兜底

Pydantic 不是为了让代码更漂亮，而是为了给 AI 输出加一层后端系统可以信任的边界。

参考：

- Pydantic Models: https://docs.pydantic.dev/latest/concepts/models/
- Pydantic Validation: https://docs.pydantic.dev/latest/concepts/validators/
