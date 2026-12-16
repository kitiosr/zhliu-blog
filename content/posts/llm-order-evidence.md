---
title: "JSON 校验通过，订单号却是模型补出来的"
summary: "拿一张缺订单号的虚构工单，拆开检查字段、原文依据与缺失值。用五条断言挡住格式正确但无法从输入中找到的编号。"
date: 2026-12-14
indexOrder: 4
draft: false
topics: llm
categories: [工程实战]
tags: ["LLM","结构化输出","评测"]
---

> 昨天付了两次 88 元。订单号没找到，可以退掉其中一笔吗？

把这句话转成工单时，假设模型给出了下面的结果。

```json
{"amount": 88, "order_id": "OD-0088", "missing_fields": []}
```

编号很像真的，金额还恰好对得上。如果表单只接受一个非空字符串，`OD-0088` 甚至比留空更容易通过。这是手写的反例，用来测试消费输出的代码，没有调用线上模型。

## 先给「不知道」留一个合法位置

[JSON Schema 对对象字段的说明](https://json-schema.org/understanding-json-schema/reference/object#required)区分字段是否出现和字段值能取什么。这里要求 `order_id` 这个键每次都出现，值允许为字符串或 `null`。下游收到 `null` 就进入补充信息流程。这样才能把「模型漏掉了键」和「原文没有提供编号」分开统计。

假设这个演示系统的订单号固定为 `OD-` 加四位数字，输入只有一行客户原话。先实现一条很窄的规则。只有原文恰好出现一个不同的订单号时，才允许自动带入它。

```python
import re

def consistent(text, result):
    ids = set(re.findall(r"(?<![A-Za-z0-9])OD-[0-9]{4}(?![A-Za-z0-9])", text))
    expected = next(iter(ids)) if len(ids) == 1 else None
    missing = ["order_id"] if expected is None else []
    return result["order_id"] == expected and result["missing_fields"] == missing

blank = {"order_id": None, "missing_fields": ["order_id"]}
guessed = {"order_id": "OD-0088", "missing_fields": []}
assert consistent("付了两次 88 元", blank)
assert not consistent("付了两次 88 元", guessed)
assert consistent("订单 OD-0088 扣了两次", guessed)
assert not consistent("订单 OD-00881 扣了两次", guessed)
assert consistent("OD-0088 和 OD-0089，记不清了", blank)
```

这段函数假定输入已经通过字段和类型检查。只检查订单号这一项，所以 `missing_fields` 也只考虑它。多笔订单时保留空值，另行询问客户要处理哪一笔。

## 还有一个能骗过它的样本

把输入换成「别查 OD-0088，那是上周已经处理完的」。编号确实在原文中，函数也会接受 `guessed`。**出现过的编号和用户要处理的编号，仍有一层语义距离。**

实际抽取时可以一并保留来源句，把否定、引用旧消息和多笔订单单独分组。涉及真实订单的后续动作还要由业务系统核对归属，不能直接拿抽取结果执行。

下一步可以用[六张只改一处的工单](/posts/llm-minimal-pairs/)专门测这条规则的盲点。碰到错误时，先保存输入、实际输出和预期，后面才有办法比较改提示词前后的得失。
