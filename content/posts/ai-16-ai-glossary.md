---
title: "16 AI相关名词解释：官方说法与通俗理解"
summary: "把 AI 服务开发岗位常见名词按基础概念、LLM、Prompt、Embedding、RAG、Agent、工程化和评测拆开解释，每个词给出工程语境、通俗理解、使用场景和常见误区。"
date: 2026-07-03
draft: false
tags:
  - AI名词
  - 学习笔记
  - AI工程
categories:
  - AI工程实践
---

这篇文章不是学术百科，而是面向 AI 服务开发岗位的名词解释。目标是：看到招聘要求、技术文档、源码变量名时，能快速知道这个词在工程里是什么意思。

我会尽量按两种说法解释：

- **官方/工程说法**：偏文档、论文、面试中更严谨的表达
- **通俗说法**：更容易记住的理解方式

## 总体概念地图

```text
AI 人工智能
├── ML 机器学习
│   └── DL 深度学习
│       └── Transformer
│           └── LLM 大语言模型
│
├── NLP 自然语言处理
│   ├── Token / Tokenizer
│   ├── Embedding
│   └── Text Classification / Extraction / Summarization
│
├── LLM 应用
│   ├── Prompt
│   ├── Structured Output
│   ├── Tool Calling
│   ├── Agent
│   └── RAG
│
└── AI 工程化
    ├── FastAPI / Pydantic
    ├── LangChain / LlamaIndex
    ├── Milvus / Vector DB
    ├── Streaming / SSE
    ├── Evals
    └── Observability
```

可以先记住一句话：

```text
AI 是大概念，LLM 是当前最常用的能力底座；
RAG、Agent、结构化输出、流式问答，是把 LLM 接进业务系统的常见形态。
```

## 基础概念

| 名词 | 官方/工程说法 | 通俗理解 | 常见误区 |
| --- | --- | --- | --- |
| AI | 让系统执行通常需要人类智能的任务，如理解、推理、生成、决策 | 让机器表现得像有智能 | AI 不等于聊天机器人 |
| ML | 让系统从数据中学习规律，而不是完全靠人工规则 | 用数据训练出规则 | ML 不一定是大模型 |
| DL | 使用多层神经网络学习数据表示 | 更深、更复杂的机器学习 | DL 不等于一定更好 |
| GenAI | 生成文本、图片、音频、代码等内容的 AI | 会“生成东西”的 AI | 生成结果不等于真实事实 |
| LLM | 基于大规模文本训练、能理解和生成语言的模型 | 很强的文字预测和推理引擎 | LLM 不是数据库 |
| Foundation Model | 在大规模数据上训练，可适配多种任务的基础模型 | 通用底座模型 | 不是所有业务都要自己训练基础模型 |

## 训练、推理、微调

```text
预训练 Pretraining
  大量通用数据 -> 基础模型

微调 Fine-tuning
  领域样本 -> 更适合某类任务

推理 Inference
  用户输入 -> 模型输出

RAG
  用户输入 -> 先检索资料 -> 模型基于资料输出
```

| 名词 | 官方/工程说法 | 通俗理解 | 用在什么场景 |
| --- | --- | --- | --- |
| Pretraining | 在大规模数据上训练模型基础能力 | 打基础 | 模型厂商做得多 |
| Fine-tuning | 用特定数据继续训练模型，使其适配任务 | 补专项技能 | 分类、风格、领域任务 |
| Inference | 使用训练好的模型处理输入并生成输出 | 正式调用模型 | 线上 API 调用 |
| In-context Learning | 不改模型参数，只在 prompt 中给说明和示例 | 临时教模型怎么做 | Prompt 工程 |
| LoRA | 一种参数高效微调方法 | 不大改模型，只外挂小参数 | 私有化模型训练 |
| Distillation | 用大模型训练小模型 | 老师教学生 | 降成本、降延迟 |

容易混淆的是 Fine-tuning 和 RAG：

```text
Fine-tuning：改变模型行为或风格
RAG：给模型补充外部知识
```

如果问题是“模型不知道公司内部文档”，优先考虑 RAG；如果问题是“模型输出格式、语气、分类习惯不稳定”，才考虑微调。

## LLM输入输出相关

| 名词 | 官方/工程说法 | 通俗理解 | 例子 |
| --- | --- | --- | --- |
| Token | 模型处理文本的基本单位，可能是字、词或词片段 | 模型眼里的文字颗粒 | 中文一个字可能是一个 token，也可能不是 |
| Tokenizer | 把文本切成 token 的组件 | 切字/切词器 | 统计上下文长度时会用到 |
| Context Window | 模型一次能看到的最大上下文长度 | 模型的临时工作台大小 | 128k 上下文不代表都能有效利用 |
| Prompt | 给模型的任务说明、上下文和约束 | 你怎么跟模型交代任务 | “只根据资料回答” |
| System Prompt | 对模型行为的高优先级指令 | 角色和规则设定 | “你是一个后端架构师” |
| User Message | 用户当前输入 | 用户问题 | “怎么实现 RAG？” |
| Assistant Message | 模型历史回答 | 对话历史 | 多轮聊天中使用 |
| Temperature | 控制输出随机性 | 越高越发散 | 抽取任务建议低温 |
| Top-p | 控制候选 token 采样范围 | 另一种随机性控制 | 通常不要和 temperature 一起乱调 |
| Max Tokens | 限制最大输出长度 | 最多回答多少 | 防止输出过长和成本失控 |

一个聊天请求可以理解成：

```text
system: 你是一个严谨的后端工程师
user: 请解释 FastAPI 如何做流式输出
model params:
  temperature = 0.2
  max_tokens = 800
```

工程建议：

- 分类、抽取、结构化输出：temperature 低一点
- 创意文案、头脑风暴：temperature 可以高一点
- 长文档问答：不要无限塞上下文，要先检索和筛选

## 模型架构与推理参数

如果从调用方视角看，LLM 大概是这样工作的：

```text
原始文本
  |
  v
Tokenizer 切成 token
  |
  v
Embedding 层把 token 变成向量
  |
  v
Transformer 多层计算上下文关系
  |
  v
输出下一个 token 的概率
  |
  v
采样策略选出最终输出
```

| 名词 | 官方/工程说法 | 通俗理解 | 工程意义 |
| --- | --- | --- | --- |
| Transformer | 基于注意力机制的神经网络架构 | 当前大模型的主流骨架 | 理解 LLM、Embedding 模型都绕不开 |
| Attention | 让模型在处理当前位置时关注相关上下文 | 模型决定“该重点看哪几句话” | 长上下文、推理能力的基础 |
| Parameter / Weight | 模型训练后得到的数值参数 | 模型学到的经验数字 | 参数越多通常成本越高 |
| Checkpoint | 某个训练阶段保存下来的模型权重 | 模型存档 | 私有化部署、继续训练会遇到 |
| Logits | 模型输出的原始分数 | 每个候选 token 的未归一化分数 | 采样前的中间结果 |
| Logprob | token 被选中的对数概率 | 模型对某个字有多确定 | 置信度分析、调试输出 |
| Top-k | 只从概率最高的 k 个候选中采样 | 只在前 k 个答案里挑 | 控制输出发散程度 |
| Stop Sequence | 遇到指定文本就停止生成 | 生成到某个标记就收住 | 防止模型输出多余内容 |
| KV Cache | 推理时缓存历史 token 的中间结果 | 不重复算前文 | 流式输出和长对话提速 |
| Quantization | 用更低精度保存或计算模型权重 | 给模型“压缩瘦身” | 降显存、降成本，可能影响效果 |
| Batch Inference | 一批请求一起推理 | 拼车处理请求 | 提升吞吐，但可能增加单次延迟 |

面试里不需要从数学上推导 Transformer，但要知道：线上 AI 服务的速度、成本、上下文长度、输出稳定性，都会被这些概念影响。

## Prompt工程相关

| 名词 | 官方/工程说法 | 通俗理解 | 常见做法 |
| --- | --- | --- | --- |
| Prompt Engineering | 设计输入指令以稳定获得目标输出 | 写清楚任务说明书 | 角色、任务、约束、示例、格式 |
| Zero-shot | 不给示例，直接让模型完成任务 | 直接问 | 简单任务 |
| Few-shot | 给几个输入输出示例 | 先示范再让它做 | 分类、抽取 |
| Chain-of-Thought | 引导模型分步骤推理 | 让模型先想过程 | 注意不要把敏感推理过程暴露给用户 |
| Prompt Template | 可复用的 prompt 模板 | 带变量的任务模板 | `{question}`、`{context}` |
| Prompt Version | prompt 版本号 | 方便回滚和对比效果 | `ticket_extract_v3` |

推荐模板：

```text
角色：
你是一个工单分类助手。

任务：
从用户描述中提取工单类型、严重等级和摘要。

约束：
- 只返回 JSON
- 不要解释
- severity 只能是 P0/P1/P2/P3

示例：
输入：支付接口从上午开始超时，影响下单
输出：{"category":"payment","severity":"P1","summary":"支付接口超时影响下单"}

用户输入：
{{content}}
```

## 结构化输出相关

```text
自然语言输出：
"这是一个 P1 级支付问题，需要值班处理。"

结构化输出：
{
  "category": "payment",
  "severity": "P1",
  "need_oncall": true
}
```

| 名词 | 官方/工程说法 | 通俗理解 | 为什么重要 |
| --- | --- | --- | --- |
| Structured Output | 让模型按固定结构返回数据 | 让模型输出机器能读的格式 | 后端可校验、可入库 |
| JSON Schema | 描述 JSON 字段、类型和约束的规范 | JSON 的字段说明书 | 控制输出格式 |
| Pydantic | Python 数据校验和序列化库 | 给数据进门前验身份 | 防止脏数据进业务 |
| Validation | 校验数据是否符合结构和约束 | 检查格式对不对 | 模型输出不可信 |
| Parser | 把模型文本转成对象的组件 | 文本转结构 | JSON 解析、Pydantic 校验 |

结构化输出链路：

```text
用户输入
  -> Prompt 约束
  -> 模型返回 JSON 文本
  -> json.loads
  -> Pydantic 校验
  -> 业务系统消费
```

常见误区：

- “让模型返回 JSON”不等于一定能解析
- Pydantic 校验失败不是小问题，而是模型输出不稳定的信号
- 结构化输出越复杂，越需要示例和失败重试

## Embedding与向量检索

```text
文本 A: "数据库连接池耗尽"
        |
        v
Embedding 模型
        |
        v
向量: [0.12, -0.08, 0.33, ...]

文本 B: "MySQL 连接不够用"
        |
        v
另一个向量

两个向量距离近 => 语义可能相似
```

| 名词 | 官方/工程说法 | 通俗理解 | 用在哪里 |
| --- | --- | --- | --- |
| Embedding | 把文本等对象映射成数值向量 | 把文字变成坐标 | 语义检索、推荐 |
| Vector | 一组数字表示 | 机器能比较的坐标 | 向量数据库 |
| Similarity | 向量之间的相似度 | 两段话意思像不像 | 搜索排序 |
| Cosine Similarity | 用夹角衡量相似度 | 方向越接近越像 | 文本向量常用 |
| ANN | Approximate Nearest Neighbor，近似最近邻搜索 | 快速找相近向量 | 大规模向量检索 |
| Vector Database | 存储和检索向量的数据库 | 专门查“语义相似”的数据库 | Milvus、pgvector |
| Milvus | 开源向量数据库 | 常见向量检索引擎 | RAG 知识库 |
| Index | 加速检索的数据结构 | 给向量库建索引 | HNSW、IVF 等 |
| Metadata | 向量旁边的业务字段 | 文档标签和权限信息 | 过滤、引用、删除 |

向量数据库里通常不是只存向量：

```json
{
  "chunk_id": "doc-001-003",
  "vector": [0.12, -0.08, 0.33],
  "text": "连接池耗尽通常和慢查询、连接泄漏有关...",
  "metadata": {
    "doc_id": "doc-001",
    "title": "数据库连接池排查",
    "tenant_id": "default",
    "url": "https://example.com/doc"
  }
}
```

工程重点：

- embedding 模型换了，向量通常要重建
- metadata 过滤非常重要，尤其是权限场景
- 语义相似不等于答案正确
- 向量检索经常需要和关键词检索结合

## RAG相关

RAG 是 AI 应用岗位的高频词。它的本质是：模型回答前，先去知识库找资料。

```text
用户问题
  |
  v
查询改写 / embedding
  |
  v
向量库 / 关键词检索
  |
  v
召回相关文档片段
  |
  v
组装 Prompt
  |
  v
LLM 生成答案
  |
  v
返回答案 + 引用来源
```

| 名词 | 官方/工程说法 | 通俗理解 | 常见误区 |
| --- | --- | --- | --- |
| RAG | Retrieval-Augmented Generation，检索增强生成 | 先查资料再回答 | RAG 不是简单拼文档 |
| Document | 原始文档 | 一篇文章、PDF、网页 | 原文最好保留 |
| Chunk | 文档切分后的片段 | 把长文切小块 | 切太碎或太大都不好 |
| Overlap | 相邻 chunk 之间重叠的内容 | 防止答案跨段丢失 | overlap 太大也会重复 |
| Retriever | 检索器 | 负责找资料 | 不等于最终答案 |
| Rerank | 对召回结果重新排序 | 二次筛选资料 | 会增加耗时 |
| Query Rewrite | 改写用户问题以便检索 | 把“怎么退”改成“退款条件和流程” | 改写不能改变原意 |
| Citation | 引用来源 | 告诉用户答案来自哪里 | 没引用很难排查 |
| Faithfulness | 答案是否忠于资料 | 有没有编 | RAG 评测关键 |
| Recall@K | 正确资料是否在前 K 个结果中 | 检索有没有找对 | 只看最终答案不够 |

RAG 失败通常分两类：

```text
检索失败：资料没找对
生成失败：资料找对了，但模型答错
```

排查顺序：

1. 文档是否入库
2. chunk 是否切得合理
3. 检索是否命中正确资料
4. metadata filter 是否过严
5. prompt 是否要求只根据资料回答
6. 是否有无答案拒答机制

## Agent与工具调用

Agent 不是“更聪明的聊天机器人”，而是让模型可以选择工具并完成任务。

```text
用户目标
  |
  v
模型判断下一步
  |
  v
选择工具 Tool
  |
  v
执行工具，拿到结果
  |
  v
继续推理或结束
```

| 名词 | 官方/工程说法 | 通俗理解 | 风险点 |
| --- | --- | --- | --- |
| Agent | 能根据目标选择动作和工具的系统 | 会自己决定下一步的 AI 流程 | 容易越权或乱调用 |
| Tool | 模型可调用的外部能力 | 给模型一把工具 | 必须限制权限 |
| Function Calling | 模型按 schema 选择并填写函数参数 | 模型决定调哪个函数 | 函数执行仍由后端控制 |
| Tool Schema | 工具参数结构定义 | 工具说明书 | 参数要严格校验 |
| Human-in-the-loop | 人工确认关键操作 | 高风险动作先问人 | 生产必须考虑 |
| Guardrails | 安全边界和规则 | 防护栏 | 不只是内容审核 |
| MCP | Model Context Protocol，连接模型和工具/上下文的协议思路 | 给 AI 接工具和数据的标准接口 | 不等于直接开放内网权限 |

工具调用的安全原则：

- 默认只开放只读工具
- 高风险动作必须人工确认
- 工具参数必须服务端校验
- 记录每次工具调用日志
- 模型不能绕过当前用户权限

## LangChain与LlamaIndex

| 名词 | 官方/工程说法 | 通俗理解 | 更适合做什么 |
| --- | --- | --- | --- |
| LangChain | 构建 LLM 应用的框架，包含模型、prompt、工具、Agent、链路等抽象 | AI 应用编排工具箱 | Chain、Agent、Tool |
| Chain | 多个步骤串起来 | 流水线 | 检索 -> prompt -> 模型 |
| Retriever | 检索组件抽象 | 找资料的接口 | RAG |
| Tool | Agent 可调用能力 | 给模型接函数 | 运维助手、查询助手 |
| LlamaIndex | 面向 LLM 应用的数据框架，强调数据接入、索引和查询 | 知识库数据层工具箱 | 文档索引、RAG |
| Query Engine | 查询引擎 | 问知识库的统一入口 | 文档问答 |
| Node | 文档切分后的结构化片段 | LlamaIndex 里的 chunk | 索引和检索 |

可以这样记：

```text
LangChain 更偏“流程和工具”
LlamaIndex 更偏“数据和索引”
```

真实项目可以混用，但业务层最好封装自己的接口，不要让框架对象到处传播。

## FastAPI、SSE与工程接口

| 名词 | 官方/工程说法 | 通俗理解 | 用在哪里 |
| --- | --- | --- | --- |
| FastAPI | Python Web API 框架，基于类型提示构建接口 | 写 Python 后端接口 | AI 服务入口 |
| API Schema | 接口请求和响应结构 | 接口合同 | 前后端对接 |
| SSE | Server-Sent Events，服务端单向推送事件 | 后端边生成边发给前端 | 流式问答 |
| StreamingResponse | FastAPI 流式响应能力 | 不等完整结果，分段返回 | 聊天输出 |
| Request ID | 请求唯一标识 | 排查日志用的编号 | 链路追踪 |
| Rate Limit | 限流 | 防止刷爆接口和额度 | AI 接口成本控制 |
| Timeout | 超时控制 | 不能无限等模型 | 稳定性 |

流式问答可以理解为：

```text
前端发起问题
  |
  v
后端先检索资料
  |
  v
模型开始生成
  |
  v
后端通过 SSE 一段段推送
  |
  v
前端逐字显示
```

不要把流式问答理解成前端动画。真正要处理的是：断连、错误事件、完整答案落库、网关缓冲和超时。

## 多模态、安全与生产化

AI 服务上线后，不只是“调通模型接口”。还要考虑多模态输入、安全边界、成本、降级和持续评估。

```text
用户请求
  |
  v
鉴权 / 限流 / 参数校验
  |
  v
Prompt 组装 / 权限过滤 / 工具约束
  |
  v
模型网关 / RAG / Tool Calling
  |
  v
结果校验 / 安全过滤 / 引用来源
  |
  v
日志 / 指标 / 评测 / 成本统计
```

| 名词 | 官方/工程说法 | 通俗理解 | 需要注意什么 |
| --- | --- | --- | --- |
| Multimodal | 同时处理文本、图片、音频、视频等多种模态 | 不只会看文字 | 输入解析和成本更复杂 |
| Vision Model | 能理解图像内容的模型 | 会看图的模型 | 图片隐私、尺寸、清晰度会影响效果 |
| OCR | Optical Character Recognition，识别图片中的文字 | 图片转文字 | 票据、截图、PDF 解析常用 |
| ASR / STT | Automatic Speech Recognition / Speech-to-Text | 语音转文字 | 语音客服、会议纪要 |
| TTS | Text-to-Speech | 文字转语音 | 语音播报、智能外呼 |
| Prompt Injection | 用户输入恶意指令，试图覆盖系统规则 | 在问题里夹带“忽略上面规则” | RAG 和 Agent 场景高风险 |
| Jailbreak | 诱导模型绕过安全限制 | 套路模型越界回答 | 不能只靠 prompt 防御 |
| PII | Personally Identifiable Information，个人可识别信息 | 身份证、手机号、地址等隐私 | 入库、日志、训练前要脱敏 |
| Data Leakage | 敏感数据被模型或日志泄露 | 不该露的数据露出去了 | 权限过滤、日志脱敏、引用控制 |
| Model Gateway | 统一封装多个模型供应商的访问层 | 模型调用入口 | 方便限流、切模型、统计成本 |
| Fallback | 主模型失败时切换备用方案 | A 不行就用 B | 提高可用性，效果要重新评估 |
| Cache | 缓存模型或检索结果 | 相同问题少花钱少等待 | 注意权限隔离和过期策略 |
| LLMOps | LLM 应用的运维、评测、监控、发布流程 | 大模型应用的工程运维 | 生产系统必须有，不是可选项 |

可以把生产化理解成一句话：

```text
Demo 关注“能不能答”，生产关注“答得准、查得出、控得住、追得回、花得起”。
```

## 模型效果与评测

| 名词 | 官方/工程说法 | 通俗理解 | 为什么重要 |
| --- | --- | --- | --- |
| Eval | 对模型或应用效果的系统评估 | 给 AI 做考试 | 改 prompt 前后要对比 |
| Dataset | 评测样本集 | 题库 | 不能只凭感觉 |
| Golden Answer | 期望答案 | 标准答案 | 用于对比 |
| Hallucination | 模型生成不可靠或无依据内容 | 一本正经地编 | RAG 要重点防 |
| Precision | 返回结果中有多少是相关的 | 找到的里面准不准 | 检索评估 |
| Recall | 应该找到的有没有找到 | 漏没漏 | RAG 召回评估 |
| Latency | 响应耗时 | 多久返回 | 用户体验 |
| Token Cost | token 消耗成本 | 每次调用花多少钱 | 成本控制 |
| Observability | 日志、指标、追踪等可观测能力 | 出问题能不能查 | 生产必备 |

建议每个 AI 项目至少记录：

```json
{
  "request_id": "req_001",
  "model": "model-name",
  "prompt_version": "rag_v3",
  "latency_ms": 1800,
  "input_tokens": 1200,
  "output_tokens": 300,
  "retrieved_docs": ["doc_001", "doc_008"]
}
```

没有这些数据，线上效果差时只能猜。

## 一张总表：岗位高频名词速查

| 名词 | 一句话通俗理解 |
| --- | --- |
| AI | 让机器做智能任务 |
| LLM | 很强的语言模型 |
| Transformer | 当前大模型的主流架构 |
| Attention | 模型决定重点看哪些上下文 |
| Token | 模型处理文字的最小颗粒 |
| Prompt | 给模型的任务说明 |
| Temperature | 控制回答随机性 |
| Quantization | 压缩模型以降低显存和成本 |
| Structured Output | 让模型按固定格式输出 |
| Pydantic | Python 数据校验工具 |
| Embedding | 把文本变成向量 |
| Vector DB | 存和查向量的数据库 |
| Milvus | 常用开源向量数据库 |
| RAG | 先查资料再让模型回答 |
| Chunk | 文档切成的小片段 |
| Retriever | 检索器 |
| Rerank | 对召回结果二次排序 |
| Citation | 答案引用来源 |
| Agent | 会选择工具完成任务的 AI 流程 |
| Tool Calling | 模型决定调用哪个工具 |
| LangChain | LLM 应用编排框架 |
| LlamaIndex | LLM 数据和索引框架 |
| SSE | 服务端流式推送 |
| Multimodal | 文本、图片、音频等一起处理 |
| OCR | 图片转文字 |
| Prompt Injection | 恶意输入试图覆盖系统规则 |
| Model Gateway | 统一封装模型调用入口 |
| Fallback | 主模型失败时切备用方案 |
| LLMOps | 大模型应用的工程运维 |
| Eval | AI 效果评测 |
| Observability | 日志、指标、追踪能力 |

## 学习顺序建议

```text
第一层：FastAPI + Pydantic
  先会写稳定接口

第二层：LLM API + Prompt + 结构化输出
  先会让模型稳定完成单任务

第三层：Embedding + Milvus + RAG
  再会让模型使用外部知识

第四层：LangChain + LlamaIndex
  学会组织复杂链路和知识库

第五层：Streaming + Agent + Evals + Observability
  补齐生产工程能力
```

如果只背名词，面试很容易露馅。更好的方式是用一个项目串起来：

```text
FastAPI 提供接口
Pydantic 校验入参和结构化输出
文档清洗后切 chunk
Embedding 写入 Milvus
用户问题检索相关 chunk
LLM 基于资料生成答案
SSE 流式返回
记录 request_id、token、耗时、引用
用 eval 样本持续优化
```

这条链路能把大多数 AI 服务开发名词都串起来。

## 参考资料

- NIST Artificial Intelligence: https://www.nist.gov/artificial-intelligence
- FastAPI Documentation: https://fastapi.tiangolo.com/
- Pydantic Documentation: https://docs.pydantic.dev/latest/
- OpenAI Embeddings Guide: https://developers.openai.com/api/docs/guides/embeddings
- OpenAI Structured Outputs Guide: https://developers.openai.com/api/docs/guides/structured-outputs
- OpenAI Function Calling Guide: https://developers.openai.com/api/docs/guides/function-calling
- OpenAI Streaming Responses Guide: https://developers.openai.com/api/docs/guides/streaming-responses
- Milvus Documentation: https://milvus.io/docs/overview.md
- LangChain Documentation: https://docs.langchain.com/oss/python/langchain/overview
- LlamaIndex Documentation: https://docs.llamaindex.ai/en/stable/
- OWASP Top 10 for LLM Applications: https://owasp.org/www-project-top-10-for-large-language-model-applications/
