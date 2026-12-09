---
title: "06 RAG系统完整实现"
summary: "从知识入库、文本切分、向量化、检索、重排、上下文拼接、答案生成和引用返回几个环节，梳理一个可落地 RAG 系统的完整实现路径。"
date: 2026-07-03
draft: false
topics: RAG
tags:
  - RAG
  - 知识库
  - 语义检索
categories:
  - AI工程实践
---

RAG 是 Retrieval-Augmented Generation 的缩写，可以理解为“先检索，再生成”。它解决的问题是：模型自身不知道你的私有知识，也可能记错公开知识，所以需要先从知识库里找到相关资料，再让模型基于资料回答。

一个完整 RAG 系统不是一个 prompt，而是一条工程链路。

## 整体架构

```text
文档入库链路：
文档采集 -> 清洗 -> 切分 -> embedding -> 向量库

问答链路：
用户问题 -> 查询改写 -> embedding -> 检索 -> 重排 -> 组装上下文 -> LLM生成 -> 返回答案和引用
```

两条链路都重要。只关注问答，不做好文档入库，效果不会稳定。

## 文档入库

入库时要保存原始文档和切分片段的关系：

```json
{
  "doc_id": "refund-policy",
  "chunk_id": "refund-policy-003",
  "title": "退款规则",
  "text": "订单支付后 7 天内可以申请退款...",
  "url": "https://example.com/docs/refund",
  "version": "2026-07-03"
}
```

建议每个 chunk 都带：

- 文档 id
- 片段 id
- 标题
- 来源 URL
- 更新时间
- 权限范围
- 原文片段

这样后续才能更新、删除、权限过滤和展示引用。

## 查询改写

用户问题经常很短：

```text
怎么退？
```

直接检索可能效果不好。可以先改写成更完整的问题：

```text
用户想了解订单退款流程、退款条件和退款时效。
```

查询改写不是必须，但在客服、企业知识库、多轮对话中很有用。要注意保留原始意图，不要让模型擅自扩展不存在的需求。

## 检索和重排

第一阶段用向量数据库召回较多候选：

```text
top_k = 20
```

第二阶段用 rerank 或规则重排，选出最适合放进上下文的片段：

```text
final_k = 5
```

为什么不直接 top 5？因为向量检索是近似召回，第一阶段多拿一点，第二阶段再精排，通常效果更稳。

## 上下文组装

把检索结果直接拼给模型时，要有清晰格式：

```text
请只根据下面资料回答。如果资料不足，请回答“当前资料不足，无法确认”。

[资料1]
标题：退款规则
内容：订单支付后 7 天内可以申请退款...
来源：https://example.com/docs/refund

[资料2]
标题：特殊商品退款限制
内容：虚拟商品发货后不支持退款...
来源：https://example.com/docs/virtual-refund

用户问题：
虚拟商品可以退款吗？
```

关键约束是：只根据资料回答，资料不足时不要编。

## 返回引用

RAG 答案最好返回引用：

```json
{
  "answer": "虚拟商品发货后通常不支持退款，具体以商品页面说明为准。",
  "citations": [
    {
      "title": "特殊商品退款限制",
      "url": "https://example.com/docs/virtual-refund"
    }
  ]
}
```

引用可以让用户验证答案，也方便排查模型是否使用了正确上下文。

## 最小代码骨架

```python
async def answer_question(question: str) -> dict:
    rewritten_query = await query_rewriter.rewrite(question)
    query_vector = await embedding_service.embed(rewritten_query)

    candidates = await vector_store.search(query_vector, top_k=20)
    chunks = await reranker.pick(question, candidates, top_k=5)

    prompt = build_rag_prompt(question=question, chunks=chunks)
    answer = await llm_service.chat(prompt)

    return {
        "answer": answer,
        "citations": [
            {"title": c.metadata["title"], "url": c.metadata["url"]}
            for c in chunks
        ],
    }
```

这只是骨架，生产环境还要加权限过滤、缓存、日志、限流和失败兜底。

## 常见失败原因

- 文档没有及时更新
- 文档切分破坏了语义
- 检索没有权限过滤
- top_k 太小，召回不到答案
- top_k 太大，上下文噪声太多
- prompt 没要求“资料不足时不要编”
- 没有返回引用，无法排查
- 没有记录召回结果，无法优化

## 评估指标

RAG 不能只看“回答像不像”。建议评估：

- 检索命中率
- 引用准确率
- 答案是否基于引用
- 无答案问题是否能拒答
- 响应耗时
- token 成本
- 用户反馈

RAG 的难点不在 demo，而在持续维护知识、检索质量和回答边界。把每个环节拆开记录和评估，系统才会越用越稳。
