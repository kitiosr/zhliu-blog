---
title: "16 热门AI名词全景解释：官方说法与通俗理解"
summary: "系统梳理当前热门 AI 名词，覆盖基础概念、生成式 AI、大模型、多模态、RAG、Agent、AI 工程化、推理部署、安全治理和产业应用，每个词给出官方/工程说法与通俗理解。"
date: 2026-07-03
draft: false
topics: 大模型
tags:
  - AI名词
  - 学习笔记
  - AI工程
categories:
  - AI工程实践
---

这篇文章不是学术百科，也不只面向某一个岗位。它更像一份“热门 AI 名词地图”：看到新闻、产品发布、招聘 JD、技术文档、论文摘要、源码变量名时，能快速知道这个词大概是什么意思。

我会尽量按两种说法解释：

- **官方/工程说法**：偏文档、论文、技术讨论中更严谨的表达
- **通俗说法**：更容易记住的理解方式

## 总体概念地图

```text
AI 人工智能
├── ML 机器学习
│   └── DL 深度学习
│       └── Transformer
│           ├── LLM 大语言模型
│           ├── VLM / LMM 多模态大模型
│           ├── Diffusion 扩散模型
│           └── Reasoning Model 推理模型
│
├── NLP 自然语言处理
│   ├── Token / Tokenizer
│   ├── Embedding
│   └── Text Classification / Extraction / Summarization
│
├── 生成式 AI 应用
│   ├── Chatbot 聊天机器人
│   ├── Copilot 副驾驶
│   ├── AI Search / Deep Research
│   ├── Text-to-Image / Text-to-Video
│   └── Voice Agent / Digital Human
│
├── LLM 应用工程
│   ├── Prompt
│   ├── Structured Output
│   ├── RAG / GraphRAG
│   ├── Tool Calling
│   ├── Agent
│   └── MCP / A2A
│
└── AI 工程化
    ├── FastAPI / Pydantic
    ├── LangChain / LlamaIndex
    ├── Milvus / Vector DB
    ├── Inference / GPU / Quantization
    ├── Streaming / SSE / Realtime
    ├── Evals / Observability / LLMOps
    └── AI Safety / Governance
```

可以先记住一句话：

```text
AI 是大概念，生成式 AI 是当前最热的应用浪潮；
LLM、多模态、RAG、Agent、推理部署、安全治理，是现在最常被讨论的几条主线。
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
| Frontier Model | 处于能力前沿、风险和影响也更高的先进模型 | 最强一档的大模型 | 不一定适合所有业务，成本和治理要求更高 |
| AGI | Artificial General Intelligence，具备广泛通用智能的系统目标 | 能像人一样泛化解决很多问题的设想 | 目前仍是有争议的长期目标 |
| Narrow AI | 面向特定任务的 AI 系统 | 专项工具型 AI | 现实中大多数 AI 都属于这一类 |
| AI Native | 从产品架构开始就围绕 AI 能力设计 | 不是加个聊天框，而是流程本身由 AI 驱动 | 容易被包装成营销词 |

## 热门模型与产品形态

这些词经常出现在产品发布会、融资新闻、招聘要求和行业报告里。

| 名词 | 官方/工程说法 | 通俗理解 | 典型场景 |
| --- | --- | --- | --- |
| Chatbot | 通过对话完成问答和任务的 AI 应用 | 聊天机器人 | 客服、知识问答、个人助手 |
| Copilot | 在用户工作流旁边提供辅助建议的 AI | 副驾驶，不完全代替人 | 编程、写作、办公、设计 |
| AI Agent | 能根据目标选择工具、执行步骤并反馈结果的系统 | 能自己规划下一步的 AI 助手 | 运维、办公自动化、数据分析 |
| Agentic Workflow | 带有规划、工具调用、反馈循环的工作流 | 更像流程自动化的 Agent | 多步骤业务处理 |
| AI Search | 用大模型改造搜索、摘要和答案生成 | 搜索后直接整理答案 | 搜索引擎、站内知识库 |
| Deep Research | 自动检索、阅读、归纳并生成长报告的研究型 AI | AI 帮你查资料写调研 | 市场研究、竞品分析、论文阅读 |
| AI Coding | 用 AI 辅助写代码、改代码、解释代码 | 编程助手 | IDE、代码审查、测试生成 |
| AI PC / AI Phone | 本地设备内置 AI 芯片和系统级 AI 能力 | 电脑/手机自带 AI 能力 | 离线处理、隐私计算、端侧助手 |
| Digital Human | 结合语音、形象、表情和对话的虚拟人 | 会说话的数字形象 | 直播、客服、培训 |
| Autonomous System | 能在环境中感知、决策和行动的系统 | 不只是回答，还能行动 | 自动驾驶、机器人、无人设备 |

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
| Post-training | 预训练后继续做指令、偏好、安全等优化 | 模型出厂前的精装修 | 聊天、对齐、推理能力提升 |
| SFT | Supervised Fine-tuning，用人工标注样本做监督微调 | 给模型看标准答案 | 指令跟随、垂直任务 |
| Fine-tuning | 用特定数据继续训练模型，使其适配任务 | 补专项技能 | 分类、风格、领域任务 |
| Inference | 使用训练好的模型处理输入并生成输出 | 正式调用模型 | 线上 API 调用 |
| In-context Learning | 不改模型参数，只在 prompt 中给说明和示例 | 临时教模型怎么做 | Prompt 工程 |
| RLHF | Reinforcement Learning from Human Feedback，用人类偏好训练模型 | 人来告诉模型哪个回答更好 | 对齐、减少不良回答 |
| RLAIF | Reinforcement Learning from AI Feedback，用 AI 反馈训练模型 | 让 AI 当评委辅助训练 | 大规模偏好优化 |
| DPO | Direct Preference Optimization，直接用偏好数据优化模型 | 不走复杂强化学习，也能学偏好 | 对齐、风格优化 |
| RLVR | Reinforcement Learning with Verifiable Rewards，用可验证答案奖励训练 | 做对题才给分 | 数学、代码、逻辑推理 |
| LoRA | 一种参数高效微调方法 | 不大改模型，只外挂小参数 | 私有化模型训练 |
| QLoRA | 量化模型后再做 LoRA 微调 | 更省显存的微调 | 消费级显卡微调 |
| PEFT | Parameter-Efficient Fine-Tuning，参数高效微调方法集合 | 少改参数也能调模型 | LoRA、Adapter 等 |
| Distillation | 用大模型训练小模型 | 老师教学生 | 降成本、降延迟 |
| Synthetic Data | 由模型或程序生成的训练/评测数据 | AI 自己造练习题 | 数据不足、隐私限制场景 |
| Data Curation | 清洗、筛选、去重、标注训练数据 | 给模型挑好教材 | 数据质量直接影响模型质量 |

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

日常理解不需要从数学上推导 Transformer，但要知道：线上 AI 服务的速度、成本、上下文长度、输出稳定性，都会被这些概念影响。

## 生成式AI与多模态

生成式 AI 不只生成文字。现在热门方向已经覆盖文本、图片、视频、语音、代码、3D、机器人和实时交互。

```text
文本 Text
  -> LLM / Chat / Code

图片 Image
  -> OCR / Vision / Text-to-Image

视频 Video
  -> Text-to-Video / Video Understanding

语音 Audio
  -> ASR / TTS / Voice Agent

动作 Action
  -> Agent / Computer Use / Robotics
```

| 名词 | 官方/工程说法 | 通俗理解 | 常见场景 |
| --- | --- | --- | --- |
| Multimodal AI | 能处理多种模态输入输出的 AI | 同时懂文字、图片、语音、视频 | 图文问答、视频理解、语音助手 |
| VLM | Vision-Language Model，视觉语言模型 | 既看图又懂文字的模型 | 图片问答、截图理解、文档解析 |
| LMM | Large Multimodal Model，大型多模态模型 | 多种输入输出的大模型 | 图像、语音、视频综合应用 |
| Diffusion Model | 通过逐步去噪生成内容的模型 | 从噪声里“画”出图片/视频 | 图像生成、视频生成 |
| Text-to-Image | 根据文本生成图片 | 输入一句话出图 | 海报、设计稿、插画 |
| Text-to-Video | 根据文本生成视频 | 输入剧本出短片 | 广告、分镜、素材生成 |
| Image-to-Video | 根据图片生成动态视频 | 让静态图动起来 | 短视频、动画、产品展示 |
| Image Editing | 根据指令修改图片 | 让 AI 帮你修图 | 电商图、海报、设计 |
| OCR | Optical Character Recognition，识别图片中的文字 | 图片转文字 | 票据、合同、截图、PDF |
| ASR / STT | Automatic Speech Recognition / Speech-to-Text | 语音转文字 | 会议纪要、客服录音 |
| TTS | Text-to-Speech | 文字转语音 | 播报、智能外呼、有声内容 |
| Realtime AI | 低延迟地处理语音、视频或对话 | 能实时听、看、说、反应 | 实时语音助手、实时翻译 |
| Voice Agent | 通过语音交互并能执行任务的 Agent | 能打电话/接电话/办事的 AI | 客服、销售、预约 |
| World Model | 学习环境规律并预测状态变化的模型 | AI 对世界运转方式的内部模拟 | 机器人、自动驾驶、游戏 AI |
| Robotics AI | 用 AI 做机器人感知、规划和控制 | 让机器人看懂、听懂、会行动 | 机械臂、仓储、服务机器人 |

通俗判断一个模型是否“多模态”：它是不是只会读文字。如果能看图、听语音、看视频、生成图片或控制设备，通常就进入多模态范畴。

## 开源、闭源与端侧AI

这些词决定模型能不能私有化、能不能本地跑、成本高不高、数据能不能出公司。

| 名词 | 官方/工程说法 | 通俗理解 | 需要注意什么 |
| --- | --- | --- | --- |
| Open-source Model | 代码、权重、训练细节等开放程度较高的模型 | 更开放的模型 | 每个项目许可证不同 |
| Open-weight Model | 开放模型权重，但不一定完全开源 | 权重能下载，不代表全开源 | 商用条款要看许可证 |
| Closed Model | 权重不开放，只通过 API 或产品使用 | 只能调用，不能拿走 | 依赖供应商、数据合规要评估 |
| Local LLM | 在本机或内网部署的大语言模型 | 模型跑在自己机器上 | 硬件、运维、效果都要自己负责 |
| SLM | Small Language Model，小语言模型 | 小而快的模型 | 适合固定任务、端侧和低成本场景 |
| Edge AI | 在终端设备或边缘节点运行 AI | 不上云也能跑 AI | 隐私好、延迟低，但算力有限 |
| On-device AI | 在手机、电脑、车机等设备本地运行 AI | 设备自己完成 AI 任务 | 受芯片和内存限制 |
| GPU | 图形处理器，常用于 AI 训练和推理加速 | 大模型的主要算力来源 | 显存和吞吐很关键 |
| NPU | 面向神经网络计算优化的处理器 | 专门跑 AI 的芯片 | 端侧设备常见 |
| Quantization | 降低模型权重或计算精度 | 把模型压小、跑快 | 可能损失效果 |
| Pruning | 删除不重要的模型连接或参数 | 给模型剪枝 | 需要重新评估效果 |
| MoE | Mixture of Experts，混合专家架构 | 有很多专家，每次只叫一部分干活 | 提升规模和效率，但部署复杂 |
| Inference Serving | 部署模型并对外提供推理服务 | 把模型做成可调用 API | 并发、队列、显存、限流都重要 |
| Model Router | 根据场景选择不同模型 | 简单问题用便宜模型，难题用强模型 | 成本和效果平衡 |

## Prompt工程相关

| 名词 | 官方/工程说法 | 通俗理解 | 常见做法 |
| --- | --- | --- | --- |
| Prompt Engineering | 设计输入指令以稳定获得目标输出 | 写清楚任务说明书 | 角色、任务、约束、示例、格式 |
| Zero-shot | 不给示例，直接让模型完成任务 | 直接问 | 简单任务 |
| Few-shot | 给几个输入输出示例 | 先示范再让它做 | 分类、抽取 |
| Chain-of-Thought | 引导模型分步骤推理 | 让模型先想过程 | 注意不要把敏感推理过程暴露给用户 |
| Reasoning | 模型通过多步分析解决复杂问题的能力 | 不只续写，还会拆题 | 数学、代码、规划、复杂问答 |
| Test-time Compute | 推理时投入更多计算换更好结果 | 回答前多想一会 | 复杂任务可能更准，但更慢更贵 |
| Prompt Caching | 缓存重复 prompt 的中间结果或计费上下文 | 常用长上下文不重复付全价 | 长系统提示、长文档场景 |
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

RAG 是 AI 应用里的高频词。它的本质是：模型回答前，先去知识库找资料。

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
| GraphRAG | 结合知识图谱或实体关系的 RAG | 不只找相似文本，还看关系网 | 构建成本更高 |
| Hybrid Search | 结合关键词检索和向量检索 | 字面匹配 + 语义匹配一起用 | 单靠向量不一定稳 |
| Dense Retrieval | 基于向量表示的语义检索 | 按意思找 | 可能忽略精确关键词 |
| Sparse Retrieval | 基于稀疏词项权重的检索，如 BM25 | 按关键词找 | 对同义表达不够灵活 |
| Document | 原始文档 | 一篇文章、PDF、网页 | 原文最好保留 |
| Chunk | 文档切分后的片段 | 把长文切小块 | 切太碎或太大都不好 |
| Overlap | 相邻 chunk 之间重叠的内容 | 防止答案跨段丢失 | overlap 太大也会重复 |
| Retriever | 检索器 | 负责找资料 | 不等于最终答案 |
| Rerank | 对召回结果重新排序 | 二次筛选资料 | 会增加耗时 |
| Query Rewrite | 改写用户问题以便检索 | 把“怎么退”改成“退款条件和流程” | 改写不能改变原意 |
| Knowledge Graph | 用实体和关系组织知识 | 把知识整理成关系网 | 适合复杂关系推理 |
| Semantic Cache | 按语义相似缓存问题和答案 | 类似问题直接复用 | 要注意权限和答案过期 |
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
| Planner | 负责拆解任务和规划步骤的组件 | 先列计划再执行 | 计划错了后面都会偏 |
| Executor | 负责执行具体工具或动作的组件 | 真正干活的执行器 | 必须受权限控制 |
| Multi-Agent | 多个 Agent 分工协作 | 一组 AI 分角色合作 | 通信和收敛会变复杂 |
| Tool | 模型可调用的外部能力 | 给模型一把工具 | 必须限制权限 |
| Function Calling | 模型按 schema 选择并填写函数参数 | 模型决定调哪个函数 | 函数执行仍由后端控制 |
| Tool Schema | 工具参数结构定义 | 工具说明书 | 参数要严格校验 |
| Computer Use | AI 操作电脑界面完成任务 | 让模型点按钮、填表、复制粘贴 | 高风险，必须隔离和审计 |
| Browser Use | AI 控制浏览器检索和操作网页 | 让模型上网查和操作页面 | 容易遇到权限、注入和误操作 |
| Human-in-the-loop | 人工确认关键操作 | 高风险动作先问人 | 生产必须考虑 |
| Guardrails | 安全边界和规则 | 防护栏 | 不只是内容审核 |
| MCP | Model Context Protocol，连接模型和工具/上下文的协议思路 | 给 AI 接工具和数据的标准接口 | 不等于直接开放内网权限 |
| A2A | Agent-to-Agent，Agent 之间通信协作的协议方向 | 让不同 AI 助手互相交接任务 | 生态还在演进，不要过度绑定 |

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
| LangGraph | 面向有状态、多步骤 Agent 工作流的图编排框架 | 把 Agent 流程画成图来跑 | 复杂 Agent、可控工作流 |
| Chain | 多个步骤串起来 | 流水线 | 检索 -> prompt -> 模型 |
| Retriever | 检索组件抽象 | 找资料的接口 | RAG |
| Tool | Agent 可调用能力 | 给模型接函数 | 运维助手、查询助手 |
| LlamaIndex | 面向 LLM 应用的数据框架，强调数据接入、索引和查询 | 知识库数据层工具箱 | 文档索引、RAG |
| Query Engine | 查询引擎 | 问知识库的统一入口 | 文档问答 |
| Node | 文档切分后的结构化片段 | LlamaIndex 里的 chunk | 索引和检索 |
| Semantic Kernel | 微软开源的 AI 编排 SDK | 把 prompt、函数和工作流组织起来 | 企业应用集成 |
| DSPy | 用程序化方式优化 prompt 和模型调用链路 | 让 prompt 也能调参优化 | 复杂提示词优化 |
| AutoGen / CrewAI | 多 Agent 协作框架方向 | 让多个 AI 角色一起完成任务 | 实验和自动化流程 |
| LiteLLM | 统一不同大模型 API 的代理/SDK | 给不同模型套统一入口 | 多模型切换、成本统计 |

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

## 安全、治理与生产化

AI 服务上线后，不只是“调通模型接口”。还要考虑安全边界、权限、隐私、成本、降级、审计和持续评估。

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
| AI Safety | 让 AI 系统避免造成伤害的技术和流程 | 让 AI 别乱来、别伤人 | 安全不是只过滤敏感词 |
| Responsible AI | 负责任地设计、部署和管理 AI | AI 要可控、合规、可解释 | 涉及组织流程和责任边界 |
| AI Governance | AI 的制度、审批、审计、风险管理 | 公司怎么管 AI | 上线前后都要管 |
| Alignment | 让模型行为符合人类意图和价值 | 让模型按人的目标做事 | 很难一次性解决 |
| Red Teaming | 主动攻击或挑战系统以发现风险 | 上线前找漏洞 | 需要持续做 |
| Prompt Injection | 用户输入恶意指令，试图覆盖系统规则 | 在问题里夹带“忽略上面规则” | RAG 和 Agent 场景高风险 |
| Jailbreak | 诱导模型绕过安全限制 | 套路模型越界回答 | 不能只靠 prompt 防御 |
| Content Safety | 对生成内容做安全分类、过滤和处置 | 判断内容能不能输出 | 要结合业务场景 |
| PII | Personally Identifiable Information，个人可识别信息 | 身份证、手机号、地址等隐私 | 入库、日志、训练前要脱敏 |
| Data Leakage | 敏感数据被模型或日志泄露 | 不该露的数据露出去了 | 权限过滤、日志脱敏、引用控制 |
| Data Residency | 数据必须存储或处理在指定地区 | 数据不能随便出境 | 合规和云厂商选择有关 |
| Explainability | 模型结果可解释性 | 为什么这么判断 | 深度模型解释通常有限 |
| Audit Log | 记录关键输入、输出、工具调用和决策 | 出问题能回放 | 注意日志脱敏 |
| Kill Switch | 系统异常时快速停用能力 | 一键关停高风险功能 | 生产系统要预留 |
| Model Gateway | 统一封装多个模型供应商的访问层 | 模型调用入口 | 方便限流、切模型、统计成本 |
| Fallback | 主模型失败时切换备用方案 | A 不行就用 B | 提高可用性，效果要重新评估 |
| Cache | 缓存模型或检索结果 | 相同问题少花钱少等待 | 注意权限隔离和过期策略 |
| MLOps | 机器学习模型的训练、部署、监控和迭代流程 | 传统机器学习的工程运维体系 | 和 LLMOps 有重叠，但关注点更广 |
| LLMOps | LLM 应用的运维、评测、监控、发布流程 | 大模型应用的工程运维 | 生产系统必须有，不是可选项 |

可以把生产化理解成一句话：

```text
Demo 关注“能不能答”，生产关注“答得准、查得出、控得住、追得回、花得起”。
```

## 模型效果与评测

| 名词 | 官方/工程说法 | 通俗理解 | 为什么重要 |
| --- | --- | --- | --- |
| Eval | 对模型或应用效果的系统评估 | 给 AI 做考试 | 改 prompt 前后要对比 |
| Benchmark | 标准化测试集或排行榜 | 公开考试榜单 | 榜单高不等于业务好 |
| Dataset | 评测样本集 | 题库 | 不能只凭感觉 |
| Golden Answer | 期望答案 | 标准答案 | 用于对比 |
| LLM-as-a-Judge | 用模型给模型输出打分 | AI 当阅卷老师 | 需要抽样人工复核 |
| A/B Test | 对比两个版本在线效果 | 新旧方案分流比较 | 注意样本量和业务指标 |
| Hallucination | 模型生成不可靠或无依据内容 | 一本正经地编 | RAG 要重点防 |
| Precision | 返回结果中有多少是相关的 | 找到的里面准不准 | 检索评估 |
| Recall | 应该找到的有没有找到 | 漏没漏 | RAG 召回评估 |
| Latency | 响应耗时 | 多久返回 | 用户体验 |
| Token Cost | token 消耗成本 | 每次调用花多少钱 | 成本控制 |
| Throughput | 单位时间能处理多少请求或 token | 吞吐量 | 高并发服务关键指标 |
| SLA / SLO | 服务可用性和性能承诺/目标 | 系统要稳定到什么程度 | AI 服务也要工程指标 |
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

## 行业应用与产业热词

这类词不一定都是具体技术，但在产品、商业和招聘中非常高频。

| 名词 | 官方/工程说法 | 通俗理解 | 常见场景 |
| --- | --- | --- | --- |
| Enterprise AI | 面向企业流程、数据和系统的 AI 应用 | 给公司内部提效的 AI | 客服、销售、财务、人事、研发 |
| AI Workflow | 用 AI 串联多个业务步骤 | AI 参与业务流程 | 审批、工单、报表、内容生产 |
| Knowledge Base AI | 基于企业知识库做问答和检索 | 问公司资料的 AI | 内部文档、制度、产品手册 |
| Customer Service AI | AI 客服系统 | 自动回复和辅助人工客服 | 售前咨询、售后工单 |
| AI Office | 办公场景 AI 助手 | 写文档、做表格、总结会议 | 办公套件 |
| AI BI | 用自然语言做数据分析和报表 | 问一句话出图表 | 经营分析、数据看板 |
| AI Education | AI 在教育中的应用 | AI 老师或学习助手 | 个性化学习、批改作业 |
| AI Healthcare | AI 在医疗健康中的应用 | 辅助诊断、问诊、影像分析 | 合规要求很高 |
| AI for Science | 用 AI 辅助科学研究 | AI 帮科学家发现规律 | 药物、材料、气候、蛋白质 |
| BioAI | AI 与生命科学结合 | AI 做生物医药相关研究 | 蛋白质、药物发现 |
| AI Infrastructure | 支撑训练、推理、存储、网络和部署的基础设施 | AI 背后的算力和平台 | GPU、推理服务、向量库、网关 |
| AI Chip | 面向 AI 训练或推理优化的芯片 | 专门跑 AI 的硬件 | GPU、NPU、TPU 等 |
| AI Sovereignty | 国家或组织对 AI 算力、模型、数据和治理的自主能力 | AI 能力不能完全依赖别人 | 政策、云、芯片、数据都相关 |
| AIGC | AI Generated Content，AI 生成内容 | AI 做内容 | 图文、视频、营销素材 |
| Synthetic Media | AI 生成或修改的媒体内容 | AI 造出来的图片、音频、视频 | 版权、标识和真假识别要注意 |
| Deepfake | 高仿真的 AI 换脸、拟声或伪造内容 | 以假乱真的 AI 伪造 | 安全和法律风险高 |

## 一张总表：热门AI名词速查

| 名词 | 一句话通俗理解 |
| --- | --- |
| AI | 让机器做智能任务 |
| GenAI | 会生成文本、图片、音频、代码等内容的 AI |
| Foundation Model | 可适配多种任务的通用底座模型 |
| Frontier Model | 当前能力最前沿的一类模型 |
| AGI | 追求广泛通用智能的长期目标 |
| LLM | 很强的语言模型 |
| VLM / LMM | 能看图、听音频、理解多模态的大模型 |
| Diffusion Model | 常用于图像和视频生成的扩散模型 |
| Reasoning Model | 更强调多步推理和复杂任务求解的模型 |
| Transformer | 当前大模型的主流架构 |
| Attention | 模型决定重点看哪些上下文 |
| MoE | 多个专家模型按需参与计算 |
| SLM | 更小、更快、更便宜的小语言模型 |
| Token | 模型处理文字的最小颗粒 |
| Prompt | 给模型的任务说明 |
| Temperature | 控制回答随机性 |
| RLHF / DPO | 让模型更符合偏好的对齐方法 |
| LoRA / QLoRA | 低成本微调模型的方法 |
| Quantization | 压缩模型以降低显存和成本 |
| Structured Output | 让模型按固定格式输出 |
| Pydantic | Python 数据校验工具 |
| Embedding | 把文本变成向量 |
| Vector DB | 存和查向量的数据库 |
| Milvus | 常用开源向量数据库 |
| RAG | 先查资料再让模型回答 |
| GraphRAG | 结合知识图谱或关系网络的 RAG |
| Hybrid Search | 关键词检索和向量检索结合 |
| Chunk | 文档切成的小片段 |
| Retriever | 检索器 |
| Rerank | 对召回结果二次排序 |
| Citation | 答案引用来源 |
| Agent | 会选择工具完成任务的 AI 流程 |
| Tool Calling | 模型决定调用哪个工具 |
| Computer Use | AI 操作电脑界面完成任务 |
| MCP | 模型连接工具和上下文的协议方向 |
| A2A | Agent 之间通信协作的协议方向 |
| LangChain | LLM 应用编排框架 |
| LlamaIndex | LLM 数据和索引框架 |
| SSE | 服务端流式推送 |
| Multimodal | 文本、图片、音频等一起处理 |
| OCR | 图片转文字 |
| Text-to-Image | 文本生成图片 |
| Text-to-Video | 文本生成视频 |
| Voice Agent | 能语音交互并执行任务的 AI |
| Edge AI | 在终端或边缘设备运行 AI |
| Prompt Injection | 恶意输入试图覆盖系统规则 |
| Jailbreak | 诱导模型绕过安全限制 |
| Responsible AI | 负责任地设计、部署和管理 AI |
| Model Gateway | 统一封装模型调用入口 |
| Fallback | 主模型失败时切备用方案 |
| MLOps | 机器学习模型工程运维 |
| LLMOps | 大模型应用的工程运维 |
| AI Infrastructure | AI 背后的算力、存储、推理和部署平台 |
| AI Sovereignty | AI 能力、数据、算力和治理的自主性 |
| Eval | AI 效果评测 |
| Observability | 日志、指标、追踪能力 |

## 学习顺序建议

```text
第一层：AI / ML / DL / GenAI
  先知道 AI 大概念和生成式 AI 的位置

第二层：LLM / Token / Prompt / Structured Output
  理解大模型如何输入、输出和被业务调用

第三层：Embedding / Vector DB / RAG / GraphRAG
  理解知识库问答、语义检索和外部知识注入

第四层：Multimodal / Realtime / Voice / Image / Video
  理解 AI 从文字扩展到图像、语音、视频和实时交互

第五层：Agent / Tool Calling / MCP / A2A / Computer Use
  理解 AI 从“回答问题”走向“调用工具和执行任务”

第六层：Inference / GPU / Quantization / Edge AI
  理解模型怎么部署、加速、降成本和本地运行

第七层：Evals / Observability / Safety / Governance
  理解 AI 系统上线后的评测、监控、安全和治理
```

如果只背名词，很容易变成“看起来懂”。更好的方式是用几条主线把它们串起来：

```text
内容生成线：
Prompt -> LLM -> Structured Output -> Eval

知识问答线：
Document -> Chunk -> Embedding -> Vector DB -> RAG -> Citation

Agent 自动化线：
User Goal -> Planner -> Tool Calling -> Executor -> Audit Log

多模态交互线：
Image / Audio / Video -> Multimodal Model -> Realtime Response

生产治理线：
Model Gateway -> Rate Limit -> Observability -> Safety -> Governance
```

这几条线能把现在大多数热门 AI 名词串起来：模型能力、应用形态、工程落地、安全治理和产业应用。

## 参考资料

- NIST Artificial Intelligence: https://www.nist.gov/artificial-intelligence
- NIST AI Risk Management Framework: https://www.nist.gov/itl/ai-risk-management-framework
- Stanford AI Index Report 2026: https://arxiv.org/abs/2606.15708
- FastAPI Documentation: https://fastapi.tiangolo.com/
- Pydantic Documentation: https://docs.pydantic.dev/latest/
- OpenAI Embeddings Guide: https://platform.openai.com/docs/guides/embeddings
- OpenAI Structured Outputs Guide: https://platform.openai.com/docs/guides/structured-outputs
- OpenAI Function Calling Guide: https://platform.openai.com/docs/guides/function-calling
- OpenAI Tools Guide: https://platform.openai.com/docs/guides/tools
- OpenAI Streaming Responses Guide: https://platform.openai.com/docs/guides/streaming-responses
- Model Context Protocol Documentation: https://modelcontextprotocol.io/docs/getting-started/intro
- A2A Protocol Documentation: https://a2a-protocol.org/latest/
- Milvus Documentation: https://milvus.io/docs/overview.md
- LangChain Documentation: https://docs.langchain.com/oss/python/langchain/overview
- LlamaIndex Documentation: https://docs.llamaindex.ai/en/stable/
- OWASP Top 10 for LLM Applications: https://owasp.org/www-project-top-10-for-large-language-model-applications/
