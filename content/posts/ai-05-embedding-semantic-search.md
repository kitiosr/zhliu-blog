---
title: "05 Embedding与语义检索"
summary: "解释 Embedding 如何把文本转成向量，语义检索如何基于向量相似度召回相关内容，以及后端实现时需要处理的切分、索引、召回和重排问题。"
date: 2026-07-03
draft: false
topics: RAG
indexOrder: 5
tags:
  - Embedding
  - 语义检索
  - 向量检索
categories:
  - AI工程实践
---

Embedding 是很多 AI 应用的底座。它把文本、图片或其他对象编码成向量，让系统可以用“相似度”而不是关键词来查找内容。

对博客、知识库、客服、文档问答来说，Embedding 的核心价值是：用户不需要说出完全一样的关键词，也能找到语义相关的内容。

## 什么是向量

可以把向量理解成一组数字：

```text
"数据库连接池耗尽" -> [0.12, -0.08, 0.33, ...]
"MySQL 连接不够用" -> [0.10, -0.06, 0.31, ...]
```

语义接近的文本，向量距离通常更近。检索时，把用户问题也转成向量，再找数据库中最接近的文档向量。

流程如下：

```text
文档 -> 切分 -> 生成 embedding -> 存入向量数据库
查询 -> 生成 embedding -> 相似度搜索 -> 返回相关片段
```

## 文档切分很关键

不要直接把整篇文档生成一个向量。文档太长会导致语义过于粗糙，召回不准。

常见切分方式：

- 按标题切分
- 按段落切分
- 按固定 token 长度切分
- 带 overlap 的滑动窗口切分

示例：

```python
def split_text(text: str, chunk_size: int = 800, overlap: int = 100) -> list[str]:
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])
        start = end - overlap
    return chunks
```

真实项目里更推荐按 Markdown 标题、HTML 节点或文档结构切分，而不是纯字符切。

## 需要存哪些字段

向量数据库里不要只存向量，还要存元数据：

```json
{
  "id": "doc_001_chunk_003",
  "vector": [0.12, -0.08, 0.33],
  "text": "连接池耗尽通常和最大连接数、慢查询、连接泄漏有关...",
  "metadata": {
    "doc_id": "doc_001",
    "title": "数据库连接池排查",
    "source": "internal-wiki",
    "url": "https://example.com/wiki/db-pool",
    "updated_at": "2026-07-03"
  }
}
```

元数据用于：

- 展示引用来源
- 按权限过滤
- 按时间过滤
- 删除或更新指定文档
- 调试召回结果

没有元数据的向量检索很难维护。

## 相似度不等于答案

向量检索返回的是“可能相关的片段”，不是最终答案。常见问题：

- 召回片段相关但不完整
- 片段语义相似但业务不匹配
- 老文档覆盖新文档
- 用户问题太短，召回噪声高

因此检索后通常还需要：

- metadata 过滤
- rerank 重排
- 去重
- 截断上下文
- 再交给 LLM 生成答案

## 一个最小检索流程

```python
async def semantic_search(query: str, top_k: int = 5) -> list[dict]:
    query_vector = await embedding_service.embed(query)
    results = await vector_store.search(
        vector=query_vector,
        top_k=top_k,
        filter={"status": "published"},
    )
    return [
        {
            "text": item.text,
            "score": item.score,
            "title": item.metadata["title"],
            "url": item.metadata["url"],
        }
        for item in results
    ]
```

这段代码背后要关注：

- embedding 模型维度是否和集合一致
- top_k 是否过大
- score 阈值是否合理
- 是否做权限过滤
- 是否记录召回结果用于调试

## 召回质量怎么优化

优先从这些地方排查：

1. 文档切分是否太大或太小
2. 查询是否需要改写
3. 是否需要关键词检索和向量检索混合
4. 是否需要 rerank
5. 文档是否过期
6. 元数据过滤是否过严
7. embedding 模型是否适合中文或当前领域

不要一开始就换模型。很多检索问题其实是切分、清洗和元数据设计的问题。

## 工程建议

Embedding 系统上线后，要记录：

- query 原文
- query 向量模型版本
- top_k
- 召回文档 id
- score
- 最终被 LLM 使用的片段
- 用户反馈

这些数据能帮助你判断检索质量，而不是只看最终回答“感觉对不对”。

语义检索不是 RAG 的全部，但它决定了 RAG 的上限。召回错了，后面的模型再强也只能基于错误上下文生成答案。
