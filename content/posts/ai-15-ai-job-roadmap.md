---
title: "15 AI岗位能力地图与学习路线"
summary: "对照 AI 服务开发岗位要求，把 FastAPI、Pydantic、LangChain、LlamaIndex、RAG、Embedding、Milvus、流式问答和工程化部署整理成可执行的学习路线和项目作品清单。"
date: 2026-07-03
draft: false
topics: 工程
tags:
  - AI岗位
  - 学习路线
  - 工程化
categories:
  - AI工程实践
---

这类 AI 岗位的核心不是“会用几个库”，而是能把大模型能力落地到业务系统。招聘要求可以拆成四层能力：

```text
Python AI服务开发
LLM应用能力
RAG知识库能力
工程化落地能力
```

学习时也应该按这四层推进。

## 能力矩阵

| 要求 | 需要掌握什么 | 对应文章 |
| --- | --- | --- |
| FastAPI | API 设计、异步接口、流式响应、错误处理 | 01、13 |
| Pydantic | 请求响应模型、结构化输出、校验 | 02 |
| LangChain | Chain、Tool、Agent、Retriever | 08、09 |
| LlamaIndex | Document、Node、Index、QueryEngine | 11 |
| LLM 应用开发 | 模型调用、上下文、参数、成本 | 03 |
| Prompt 设计 | 模板、示例、输出约束、版本管理 | 04 |
| Embedding | 文本向量化、语义相似度、切分 | 05 |
| RAG 知识库 | 入库、检索、引用、拒答 | 06、14 |
| Milvus | Collection、向量检索、元数据过滤 | 07 |
| NLP 文本处理 | 清洗、分段、去重、元数据抽取 | 12 |
| 流式问答 | SSE、StreamingResponse、断连处理 | 13 |
| 工程化部署 | 日志、监控、限流、评测、灰度 | 10 |

从覆盖度看，这套学习路径已经能对齐招聘要求，但要真正满足岗位，还需要做项目。

## 第一阶段：Python AI服务基础

目标：能写出稳定的 AI HTTP 服务。

要掌握：

- FastAPI 路由和依赖注入
- Pydantic 请求响应模型
- 统一错误码
- request_id 链路日志
- 模型调用封装
- 超时和重试

练习项目：

```text
做一个 /api/chat 接口：
- 支持普通问答
- 返回 request_id
- 返回模型名和 token usage
- 对输入长度做限制
- 统一错误响应
```

这一阶段的重点是后端接口质量，不是模型效果。

## 第二阶段：结构化输出和Prompt

目标：让模型输出可以被系统消费。

要掌握：

- prompt 模板
- few-shot 示例
- JSON 输出约束
- Pydantic 校验
- 失败重试
- prompt 版本管理

练习项目：

```text
做一个工单分类接口：
- 输入用户问题
- 输出 category、severity、summary、need_oncall
- Pydantic 校验失败时自动重试一次
- 保存原始输出和解析结果
```

这能证明你理解“模型输出不可信，业务消费前必须校验”。

## 第三阶段：RAG知识库

目标：完成一个可以查私有文档的知识库问答系统。

要掌握：

- 文档清洗
- chunk 切分
- embedding
- Milvus 向量库
- metadata 过滤
- 引用返回
- 无答案拒答

练习项目：

```text
做一个技术文档问答系统：
- 支持上传 Markdown 文档
- 自动切分并入库 Milvus
- 用户提问时召回相关片段
- 模型只根据片段回答
- 返回引用来源
```

这个项目是最适合作品集的，因为它覆盖招聘要求中的大部分关键词。

## 第四阶段：LangChain和LlamaIndex

目标：理解框架怎么帮助组织复杂 AI 应用。

要掌握：

- LangChain 的 Prompt、Retriever、Tool、Agent
- LlamaIndex 的 Document、Node、Index、QueryEngine
- 两个框架的边界
- 如何封装自己的业务服务层

练习项目：

```text
用 LlamaIndex 实现文档索引和查询；
用 LangChain 做一个只读运维助手，可以调用指标查询工具；
服务层统一暴露 /api/knowledge/ask 和 /api/ops/analyze。
```

注意：项目里要讲清楚为什么这么分层，而不是堆框架。

## 第五阶段：流式问答和工程化

目标：让系统具备生产可用特征。

要掌握：

- SSE 流式输出
- 客户端断开处理
- 完整答案落库
- 用户限流
- 日志脱敏
- 成本统计
- 评测集
- 灰度发布

练习项目：

```text
把知识库问答改成流式：
- 先返回检索状态
- 再流式输出模型答案
- 最后返回引用
- 中途失败返回 error event
- 保存完整问答记录
```

这是区分 demo 和生产系统的关键。

## 面试表达方式

可以这样描述你的能力：

```text
我做过一个基于 FastAPI 的 AI 知识库问答服务。
接口层用 Pydantic 定义请求响应和结构化输出；
文档入库时做清洗、分段、embedding，并写入 Milvus；
问答时先做向量检索和元数据过滤，再把片段组装进 prompt；
模型回答会返回引用来源，资料不足时拒答；
接口支持 SSE 流式输出，并记录 request_id、耗时、token 和召回文档；
后续可以用评测集持续优化 RAG 效果。
```

这段话比“我熟悉 LangChain、RAG、Milvus”更有说服力，因为它体现了工程闭环。

## 建议作品集

建议最终沉淀 3 个项目：

1. AI 结构化抽取服务
2. RAG 知识库问答系统
3. 流式 Agent 工具调用助手

每个项目都要有：

- 架构图
- API 文档
- 本地启动命令
- 核心代码
- 示例请求响应
- 故障和优化记录

岗位要求里的关键词很多，但本质是同一个目标：把大模型能力稳定接入业务。按这条路线学和做项目，会比零散看教程更有效。
