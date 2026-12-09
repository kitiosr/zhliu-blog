---
title: "14 RAG评测与检索优化"
summary: "补齐 RAG 从能跑到好用之间的关键能力：评测集、检索命中率、引用准确率、混合检索、重排、无答案拒答和线上反馈闭环。"
date: 2026-07-03
draft: false
topics: RAG
indexOrder: 3
tags:
  - RAG评测
  - 检索优化
  - 向量检索
categories:
  - AI工程实践
---

RAG demo 很容易做，难的是让它长期稳定回答真实业务问题。真正的 RAG 工程能力，不只是会向量检索，还要能评测、调参、优化和回归。

如果面试官问“你怎么判断 RAG 效果好不好”，只回答“看回答准不准”是不够的。

## RAG效果拆解

RAG 结果不好，可能是两个环节的问题：

```text
检索错了：没有找到正确资料
生成错了：资料找到了，但模型没正确回答
```

所以评测也要拆开：

- Retrieval Evaluation：检索评测
- Generation Evaluation：生成评测

不要只看最终答案，否则不知道该优化向量库、chunk、prompt 还是模型。

## 构建评测集

评测集可以用 JSONL：

```json
{
  "question": "虚拟商品可以退款吗？",
  "expected_doc_ids": ["refund-virtual-goods"],
  "expected_answer": "虚拟商品发货后通常不支持退款"
}
```

每条样本至少包含：

- 用户问题
- 期望命中文档
- 期望答案要点
- 是否应该拒答
- 业务场景标签

一开始不需要很多，先维护 30 到 100 条高质量样本，比空泛地调 prompt 更有效。

## 检索指标

常用指标：

- Recall@K：正确文档是否出现在前 K 个结果里
- MRR：正确结果排名是否靠前
- Precision@K：前 K 个结果里有多少相关
- No-answer 命中率：无答案问题是否没有召回错误内容

示例：

```text
问题：虚拟商品可以退款吗？
expected_doc_id: refund-virtual-goods
top_5: [refund-general, refund-virtual-goods, order-cancel, ...]

Recall@5 = 命中
Rank = 2
```

如果正确文档经常排在第 8、第 10，说明需要 rerank 或改进切分。

## 生成指标

生成评测关注：

- 是否基于引用回答
- 是否回答了问题
- 是否编造资料外内容
- 是否在资料不足时拒答
- 语气是否符合业务要求
- 是否输出指定结构

对于结构化输出，还要检查 JSON 是否可解析、字段是否完整、枚举是否合法。

## 混合检索

纯向量检索擅长语义相似，但对精确词、编号、错误码、接口名不一定稳定。

例如：

```text
ERR_PAYMENT_504 是什么？
```

这类问题关键词检索往往更可靠。

混合检索策略：

```text
向量检索 top 20
关键词检索 top 20
合并去重
rerank
取 top 5 给模型
```

工程里常见组合是：向量数据库 + Elasticsearch/OpenSearch，或者支持 sparse vector 的混合检索方案。

## Rerank重排

第一阶段召回更多候选，第二阶段重排：

```text
retriever top_k = 30
reranker top_k = 5
```

重排可以基于：

- cross-encoder reranker
- LLM 判断相关性
- 规则加权，如标题命中、更新时间、权限范围
- 业务热度

rerank 会增加耗时和成本，所以要评估收益。

## 无答案拒答

RAG 最大风险是资料不足时模型硬编。Prompt 必须明确：

```text
如果资料中没有答案，请回答“当前资料不足，无法确认”，不要根据常识补充。
```

同时检索层也要设置阈值。如果召回分数太低，可以直接拒答或提示换问法。

## 线上反馈闭环

上线后要收集：

- 用户问题
- 召回文档
- 最终回答
- 用户是否点赞/点踩
- 人工修正答案
- 未命中问题

这些数据可以反过来优化：

- 文档补充
- chunk 策略
- prompt
- rerank
- 评测集

没有反馈闭环，RAG 很快会变成“看起来能用但没人敢信”的系统。

## 面试要能讲清楚的点

RAG 优化面试常问：

- RAG 回答错了怎么排查
- chunk 大小怎么定
- top_k 怎么选
- 为什么需要 hybrid search
- rerank 解决什么问题
- 如何处理无答案问题
- 如何做 RAG 评测
- 如何利用用户反馈持续优化

一句话：RAG 不只是“向量库 + LLM”，而是一套数据、检索、生成、评测、反馈的闭环系统。

参考：

- Milvus Search Documentation: https://milvus.io/docs/search.md
- LangChain RAG Concepts: https://python.langchain.com/docs/concepts/rag/
