---
title: "11 LlamaIndex与RAG应用编排"
summary: "补齐 LlamaIndex 这条技术线：理解它在数据接入、索引构建、查询引擎和 RAG 编排中的定位，并和 LangChain 的使用边界做工程化对比。"
date: 2026-07-03
draft: false
topics: RAG
tags:
  - LlamaIndex
  - RAG
  - 知识库
categories:
  - AI工程实践
---

招聘要求里同时出现 LangChain 和 LlamaIndex，说明岗位不只是“会调模型接口”，而是希望你能把业务数据接入大模型应用，并做成可维护的 AI 服务。

LangChain 更偏通用 AI 应用编排，LlamaIndex 更偏数据框架和知识库接入。简单说：

- LangChain：组织模型、工具、链路和 Agent
- LlamaIndex：组织数据、索引、检索和查询引擎

两者都能做 RAG，但关注点不完全一样。

## LlamaIndex解决什么问题

一个 RAG 系统要处理这些环节：

```text
数据加载 -> 文档解析 -> 文本切分 -> 索引构建 -> 检索 -> 查询引擎 -> 生成答案
```

LlamaIndex 的价值是把这些环节抽象成比较清晰的组件，让你不用从零写所有数据接入和索引逻辑。

你可以把它理解成“面向 LLM 应用的数据层框架”。

## 基本概念

常见概念：

- `Document`：原始文档对象
- `Node`：文档切分后的片段
- `Index`：索引结构，如向量索引
- `Retriever`：根据查询召回相关内容
- `QueryEngine`：面向问答的封装
- `ResponseSynthesizer`：基于召回内容合成答案

在真实项目里，最重要的是分清两条链路：

```text
离线入库链路：Document -> Node -> Index
在线问答链路：Question -> Retriever -> Context -> Answer
```

不要把文档解析、向量化和用户问答全部放在一个在线请求里。

## 最小示例

一个最小 RAG 示例通常是：

```python
from llama_index.core import SimpleDirectoryReader, VectorStoreIndex

documents = SimpleDirectoryReader("data").load_data()
index = VectorStoreIndex.from_documents(documents)
query_engine = index.as_query_engine()

response = query_engine.query("退款规则是什么？")
print(response)
```

这个 demo 能说明流程，但不能直接作为生产实现。生产环境需要考虑数据更新、权限、日志、索引持久化和向量数据库。

## 和业务系统集成

更接近生产的分层应该是：

```text
API层
  -> KnowledgeQAService
    -> LlamaIndex QueryEngine
      -> Retriever
        -> Vector Store
```

业务接口不要直接暴露 LlamaIndex 对象。建议封装成自己的服务：

```python
class KnowledgeQAService:
    def __init__(self, query_engine):
        self.query_engine = query_engine

    async def answer(self, question: str, user_id: str) -> dict:
        response = await self.query_engine.aquery(question)
        return {
            "answer": str(response),
            "sources": [
                {
                    "text": node.node.text,
                    "score": node.score,
                }
                for node in response.source_nodes
            ],
        }
```

这样后续替换 LlamaIndex、换向量库、加权限过滤时，不会影响 Controller 层。

## 需要特别注意权限过滤

企业知识库常见问题是：向量库里有很多文档，但不是所有用户都有权限看。

正确做法是：

- 入库时写入 `tenant_id`、`department_id`、`visibility` 等元数据
- 检索时按当前用户权限过滤
- 返回引用时只返回允许用户看的来源

不要先全量召回，再让模型“不要说不该说的内容”。权限必须在检索层解决。

## LlamaIndex和LangChain怎么选

可以这样理解：

```text
知识库问答、文档索引、数据连接器多：优先看 LlamaIndex
工具调用、Agent、多步骤工作流多：优先看 LangChain
```

很多项目会混用：

- 用 LlamaIndex 管文档索引和查询
- 用 LangChain 管工具、Agent 和流程编排
- 用自己的业务服务层统一封装

关键不是“选哪个框架”，而是不要让框架边界侵入业务边界。

## 面试要能讲清楚的点

如果岗位要求 LlamaIndex，你至少要能讲清楚：

- LlamaIndex 在 RAG 中负责什么
- Document、Node、Index、Retriever、QueryEngine 的关系
- 离线入库和在线查询为什么要拆开
- 如何接 Milvus 等外部向量数据库
- 如何做权限过滤和引用返回
- 如何排查召回不准的问题

能跑通 demo 只是第一步。岗位更看重你能否把它放进真实业务系统里。

参考：

- LlamaIndex Documentation: https://docs.llamaindex.ai/en/stable/
- LlamaIndex Starter Example: https://docs.llamaindex.ai/en/stable/getting_started/starter_example/
