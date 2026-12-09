---
title: "04 Prompt工程实战"
summary: "Prompt 工程不是写漂亮提示词，而是把任务目标、输入边界、输出格式、示例和失败兜底设计清楚，让模型在工程系统里稳定完成可验证任务。"
date: 2026-07-03
draft: false
topics: 大模型
tags:
  - Prompt工程
  - LLM
  - AI应用
categories:
  - AI工程实践
---

Prompt 工程经常被误解成“写一段神奇咒语”。在工程项目里，它更像接口协议设计：你要告诉模型任务是什么、输入是什么、输出是什么、不能做什么，以及失败时应该怎么处理。

## 一个可维护 prompt 的结构

推荐把 prompt 拆成几段：

```text
角色：
你是一个后端接口评审助手。

任务：
根据输入的接口描述，指出设计风险、改进建议和测试点。

约束：
- 不要泛泛而谈
- 必须结合输入内容
- 如果信息不足，明确说明缺少什么

输出格式：
返回 JSON，字段包括 risks、suggestions、tests。

输入：
{{api_description}}
```

这样写的好处是可读、可改、可测试，而不是所有规则混在一段自然语言里。

## 明确任务边界

模型很擅长补全，但工程系统不一定希望它“脑补”。例如：

```text
如果输入中没有数据库信息，不要假设使用 MySQL。
如果无法判断风险等级，返回 unknown。
```

这类约束能减少幻觉。尤其在接口评审、合同分析、知识库问答、故障诊断场景里，宁可让模型说“不确定”，也不要让它编一个看似合理的答案。

## 给输出示例

只写“返回 JSON”不够。最好给一个完整样例：

```json
{
  "risks": [
    {
      "level": "high",
      "description": "接口缺少幂等键，重复提交可能产生重复订单"
    }
  ],
  "suggestions": [
    "增加 Idempotency-Key，并在服务端保存请求结果"
  ],
  "tests": [
    "重复提交相同请求，验证只创建一笔订单"
  ]
}
```

模型对示例非常敏感。好的示例能显著提高输出稳定性。

## 少做一次性大任务

不要让模型一次完成太多事：

```text
请阅读下面日志，分析根因，生成修复方案，写回滚脚本，输出周报。
```

更好的拆法：

1. 日志摘要
2. 根因候选
3. 修复方案
4. 风险评估
5. 周报生成

拆任务的好处是每一步都可以验证，也方便失败重试。

## prompt 模板化

在后端项目里，不建议把 prompt 硬编码在业务函数中。可以做模板：

```python
from string import Template


TICKET_PROMPT = Template("""
你是一个工单分类助手。
请根据用户描述提取结构化信息。

输出 JSON：
{
  "category": "string",
  "severity": "P0|P1|P2|P3",
  "summary": "string"
}

用户描述：
$content
""")


def build_ticket_prompt(content: str) -> str:
    return TICKET_PROMPT.substitute(content=content)
```

后续可以把模板放到文件、数据库或配置中心里，配合版本号管理。

## prompt版本管理

prompt 改动会影响模型输出，应该像代码一样管理：

```text
prompt_name: ticket_extract
version: 2026-07-03-01
model: model-name
temperature: 0.2
```

日志里记录 prompt 版本，方便排查：

```json
{
  "request_id": "req_001",
  "prompt_name": "ticket_extract",
  "prompt_version": "2026-07-03-01",
  "model": "model-name"
}
```

否则线上效果变差时，很难判断是模型变化、prompt 变化还是输入分布变化。

## 评测样本

Prompt 不应该只靠主观感觉调。建议维护一批测试样本：

```text
cases/
  ticket_extract_001.json
  ticket_extract_002.json
  api_review_001.json
```

每次修改 prompt 后跑一遍，检查：

- JSON 是否合法
- 字段是否完整
- 分类是否正确
- 是否出现不允许的内容
- 是否比旧版本更稳定

对于关键业务，可以把评测接入 CI。

## 常见反模式

- prompt 太长，规则互相冲突
- 没有输出示例
- 让模型同时做抽取、判断、生成和执行
- 没有定义“不知道”时怎么回答
- 没有版本记录
- 线上直接修改 prompt，不保留回滚路径

Prompt 工程的目标不是追求一次回答惊艳，而是让模型在大量真实输入下稳定、可控、可回归。
