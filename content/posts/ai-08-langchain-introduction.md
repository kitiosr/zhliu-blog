---
title: "08 LangChain入门"
summary: "从工程角度理解 LangChain 的定位：它不是魔法框架，而是一组用于组织模型、Prompt、检索器、工具和链路的抽象，适合在复杂 AI 应用中降低胶水代码成本。"
date: 2026-07-03
draft: false
topics: 工程
tags:
  - LangChain
  - AI框架
  - RAG
categories:
  - AI工程实践
---

LangChain 是 AI 应用开发里常见的框架，它提供了一组抽象，用来组织模型调用、prompt、检索、工具调用、记忆和链式流程。

它的价值不是让你“不用理解底层”，而是当流程变复杂时，减少重复胶水代码。

## 什么时候需要 LangChain

简单场景不一定需要：

```text
用户输入 -> 调一次模型 -> 返回结果
```

这种直接封装一个 `LLMService` 更清晰。

LangChain 更适合：

- 多步骤链路
- RAG 问答
- 多模型组合
- 工具调用
- Agent 流程
- 需要替换模型供应商
- 需要复用 prompt、retriever、parser

不要为了用框架而用框架。先把业务流程理解清楚，再决定是否引入。

## 核心抽象

可以先理解这几个概念：

- Model：模型接口封装
- Prompt：提示词模板
- Retriever：检索器
- Tool：工具函数
- Chain：多个步骤串联
- Agent：模型根据目标选择工具和步骤
- Output Parser：输出解析器

这些抽象本质上是在帮你把 AI 流程模块化。

## 一个 RAG 链路

不用框架时，你可能写：

```python
docs = retriever.search(question)
prompt = build_prompt(question, docs)
answer = llm.chat(prompt)
```

用框架后，这些组件可以被组织成链路：

```text
question
  -> retriever
  -> prompt template
  -> model
  -> output parser
```

好处是组件边界清楚，后续替换 retriever 或 model 比较方便。

## Prompt 模板

Prompt 模板的目标是把变量和规则分开：

```python
template = """
请只根据资料回答问题。
如果资料不足，请说明无法确认。

资料：
{context}

问题：
{question}
"""
```

这比在业务代码里用字符串拼接更容易维护，也更适合做版本管理和测试。

## Retriever

Retriever 是检索器抽象。它隐藏具体向量数据库实现：

```text
用户问题 -> retriever -> 相关文档列表
```

底层可以是 Milvus、Elasticsearch、PostgreSQL pgvector，也可以是混合检索。业务链路只依赖“给我相关文档”这个接口。

## Output Parser

当你需要结构化输出时，可以把解析逻辑单独放出来：

```text
模型文本输出 -> parser -> Pydantic 对象
```

这样模型调用和结构校验不会混在一起。

## 使用框架的风险

LangChain 抽象较多，版本演进也比较快。项目里要注意：

- 不要一开始就把所有业务绑死在框架对象上
- 关键链路要有自己的接口层
- 对 prompt、retriever、parser 写测试
- 记录每一步输入输出，方便排查
- 不要把框架示例代码原样搬到生产环境

框架可以减少样板代码，但不能替你设计权限、缓存、日志、降级和成本控制。

## 推荐接入方式

在后端项目中，可以这样分层：

```text
api layer
  -> application service
    -> ai workflow
      -> langchain components
        -> model / retriever / tool
```

业务层不要直接依赖一堆 LangChain 细节。你可以封装一个语义化服务：

```python
class KnowledgeQAService:
    async def answer(self, question: str, user_id: str) -> dict:
        ...
```

内部是否使用 LangChain，对外不暴露。

## 结论

LangChain 适合复杂 AI 流程编排，但不是所有项目的起点。小项目可以先用原生代码把链路跑通；当 prompt、检索、工具、解析、Agent 流程越来越多时，再引入框架抽象会更自然。

参考：

- LangChain Documentation: https://python.langchain.com/docs/
- LangChain RAG Tutorial: https://python.langchain.com/docs/tutorials/rag/
