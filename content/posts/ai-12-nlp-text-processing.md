---
title: "12 NLP文本处理与文档清洗"
summary: "补齐 NLP 文本处理基础：分词、清洗、规范化、去重、分段、元数据抽取和文档质量控制，这些是 RAG 与知识库效果稳定的前置工程。"
date: 2026-07-03
draft: false
topics: RAG
tags:
  - NLP
  - 文本处理
  - 文档清洗
categories:
  - AI工程实践
---

很多 RAG 效果不好，不是模型不行，而是喂给模型的文档太脏。NLP 文本处理是 AI 工程里的基础能力，尤其是知识库、搜索、工单分析、客服质检这些场景。

招聘要求里提到 NLP 文本处理，通常不是要求你从零训练分词模型，而是要求你能把业务文本整理成模型和检索系统可以稳定消费的数据。

## 文本处理在AI系统中的位置

RAG 入库链路一般是：

```text
原始文件 -> 文本抽取 -> 清洗 -> 分段 -> 元数据抽取 -> embedding -> 向量库
```

其中清洗和分段决定了后面检索的上限。

如果文档里混着页眉页脚、乱码、重复导航、无意义空白、表格残片，embedding 也会把这些噪声编码进去。

## 常见清洗任务

基础清洗包括：

- 去除 HTML 标签
- 合并多余空白
- 统一全角半角
- 去掉重复页眉页脚
- 去掉无意义导航文本
- 修复换行导致的断句
- 过滤太短或太脏的片段
- 标准化日期、金额、单位

示例：

```python
import re


def normalize_text(text: str) -> str:
    text = text.replace("\u3000", " ")
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"第 \d+ 页 / 共 \d+ 页", "", text)
    return text.strip()
```

实际项目里要保留原文，清洗后的文本用于检索和模型输入，避免无法回溯。

## 分词和Tokenization

英文可以按空格粗分，但中文没有天然空格。中文场景常见处理包括：

- 字符级切分
- 词典分词
- 基于模型的 tokenization
- 结合标点和标题结构切分

对于 RAG 来说，不一定要做传统分词，但必须理解 token 的限制。模型上下文、embedding 输入长度和切分大小，本质都和 token 有关。

## 文档分段

最差的分段方式是固定字符硬切：

```text
每 1000 字切一段
```

更好的方式是尊重结构：

- Markdown 按标题切
- HTML 按正文节点切
- PDF 按章节和段落切
- FAQ 按问答对切
- 工单按问题、原因、处理过程切

一个实用策略：

```text
先按标题/段落切
太长的段落再按长度切
相邻片段保留少量 overlap
```

overlap 可以减少答案刚好跨段时召回失败的问题。

## 元数据抽取

每个片段都要带元数据：

```json
{
  "doc_id": "api-guide",
  "chunk_id": "api-guide-012",
  "title": "下单接口幂等",
  "section": "异常处理",
  "source": "internal-wiki",
  "url": "https://example.com/wiki/api-guide",
  "updated_at": "2026-07-03"
}
```

元数据用于：

- 权限过滤
- 引用展示
- 文档更新
- 检索调试
- 数据质量统计

没有元数据的知识库，后期会很难维护。

## 去重

企业文档里重复内容很多，例如同一段政策被复制到多个页面。重复内容会导致检索结果被相似片段刷屏。

可以做两层去重：

- 完全相同文本 hash 去重
- 相似文本 embedding 去重

简单 hash：

```python
import hashlib


def text_hash(text: str) -> str:
    normalized = normalize_text(text)
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()
```

去重时不要只看文本，也要看来源和权限。有些重复内容在不同权限域下仍然需要分别保留。

## 质量检查

入库前建议统计：

- 文档数量
- chunk 数量
- 平均 chunk 长度
- 空 chunk 数量
- 重复 chunk 比例
- 无标题 chunk 比例
- 无来源 URL 比例

这些指标比“感觉效果不好”更可操作。

## 面试要能讲清楚的点

NLP 文本处理这块，面试常问：

- PDF、HTML、Markdown 文档怎么清洗
- 为什么 RAG 要做 chunk
- chunk 太大或太小有什么问题
- overlap 的作用是什么
- 元数据为什么重要
- 如何处理重复文档
- 如何保证知识库更新后旧内容失效

能讲清楚这些，就说明你不是只会调模型，而是理解 AI 系统的数据工程基础。

参考：

- spaCy Linguistic Features: https://spacy.io/usage/linguistic-features
- scikit-learn Text Feature Extraction: https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction
