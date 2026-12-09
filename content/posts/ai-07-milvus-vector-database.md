---
title: "07 Milvus向量数据库实战"
summary: "介绍 Milvus 在向量检索系统中的定位、集合设计、字段规划、索引搜索、数据更新和生产排查要点，帮助后端开发者把语义检索落到工程实现。"
date: 2026-07-03
draft: false
topics: RAG
tags:
  - Milvus
  - 向量数据库
  - RAG
categories:
  - AI工程实践
---

Milvus 是常用的开源向量数据库，适合存储 embedding 向量并做相似度检索。在 RAG、推荐、语义搜索、图片检索等场景中，它负责“从大量向量里快速找出最相似的结果”。

对后端开发者来说，使用 Milvus 的重点不是 API 怎么调，而是集合怎么设计、元数据怎么存、索引怎么选、更新删除怎么做。

## 基本概念

可以把 Milvus 中的几个概念类比成关系型数据库：

- Collection：类似表
- Field：类似字段
- Vector Field：向量字段
- Scalar Field：普通字段，如标题、来源、权限
- Index：向量索引
- Search：相似度搜索

一个知识库 chunk 可以存成：

```text
id: refund-policy-003
doc_id: refund-policy
title: 退款规则
text: 订单支付后 7 天内可以申请退款...
embedding: [0.12, -0.08, ...]
source_url: https://example.com/docs/refund
```

## Collection 设计

设计 collection 时要先确认：

- embedding 维度是多少
- 使用什么距离度量
- 是否需要按租户隔离
- 是否需要权限过滤
- 是否需要增量更新
- 是否要保存原文片段

示例字段：

```text
chunk_id: VarChar, primary key
doc_id: VarChar
title: VarChar
content: VarChar
source_url: VarChar
tenant_id: VarChar
updated_at: Int64
embedding: FloatVector(dim=1536)
```

向量维度必须和 embedding 模型输出一致。换 embedding 模型时，如果维度变了，通常需要新建 collection 或重建数据。

## 写入流程

```text
文档 -> 切分 -> 生成 embedding -> 写入 Milvus
```

写入时建议幂等：

- 同一个 `chunk_id` 重复写入时应该覆盖或先删后插
- 文档更新时按 `doc_id` 删除旧 chunk，再插入新 chunk
- 保存入库版本和更新时间

不要只追加不清理，否则旧知识会污染检索结果。

## 搜索流程

```python
async def search_docs(query: str) -> list[dict]:
    query_vector = await embedding_service.embed(query)
    results = milvus_client.search(
        collection_name="knowledge_chunks",
        data=[query_vector],
        limit=10,
        filter='tenant_id == "default"',
        output_fields=["chunk_id", "doc_id", "title", "content", "source_url"],
    )
    return normalize_results(results)
```

生产系统里一定要加 filter，尤其是多租户、权限文档和内外部知识混合的场景。

## top_k 和 score

`top_k` 不宜盲目调大。过小可能漏召回，过大会引入噪声并增加后续 LLM 成本。

建议：

- 初始召回：`top_k = 10` 到 `30`
- 进入 LLM 上下文：`3` 到 `8`
- 对低分结果设置阈值
- 记录 score 分布，按业务调参

score 阈值不能完全照搬别人的经验，因为它和 embedding 模型、距离度量、数据分布有关。

## 更新和删除

知识库系统最容易被忽略的是更新：

- 文档删除后，相关 chunk 必须删除
- 文档修改后，旧 chunk 必须失效
- 权限变化后，检索过滤必须同步
- embedding 模型升级后，要重建向量

建议维护一张业务侧文档表，记录：

```text
doc_id
title
source_url
content_hash
indexed_at
embedding_model
status
```

这样可以判断哪些文档需要重新入库。

## 排查召回问题

当用户说“搜不到”时，不要直接怀疑 Milvus。按顺序查：

1. 原始文档是否入库
2. chunk 是否包含目标答案
3. embedding 模型是否一致
4. filter 是否过滤掉了结果
5. top_k 是否太小
6. score 阈值是否太高
7. 查询是否需要改写
8. 是否需要关键词检索兜底

向量数据库只负责相似度搜索，召回质量还依赖切分、清洗、模型和过滤条件。

## 生产建议

- collection 名称带业务含义，不要混用
- embedding 模型版本写入元数据
- 保留原文 chunk，方便调试
- 对写入和搜索分别打点
- 定期抽样检查召回结果
- 大规模重建索引时走离线任务
- 多租户场景严格做权限过滤

Milvus 能解决“相似向量快速搜索”的问题，但不能替代知识治理。好的向量库设计，应该让文档更新、权限控制、召回调试和模型升级都有明确路径。

参考：

- Milvus Documentation: https://milvus.io/docs
- Milvus Search and Query: https://milvus.io/docs/search.md
