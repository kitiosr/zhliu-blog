---
title: "检索排在前五，为什么模型没看到那条规定？"
summary: "把一次报销问答拆成召回、重排和拼接三份清单。只改一个长度上限，就能重现例外条款在最后一步消失的过程。"
date: 2026-12-14
indexOrder: 3
draft: false
topics: rag
categories: [工程实战]
tags: ["RAG","上下文","检索"]
---

报销助手回答「每天 80 元」，提问的人却拿出原文，A 市明明写着 120 元。打开检索日志，例外条款排在第四位。此时在提示词里再加一句「务必依据资料回答」，能改变什么？

先让模型歇一会儿。我们只追那条规定的编号 `city-a`，看它最后出现在哪张清单里。金额和制度都是练习用的虚构数据。

## 取五段，最后只剩三段

这是一次简化的请求回放。每条记录携带文档编号和预先计算好的长度。为了能用纸笔验算，长度用抽象单位表示，已经包含每段的标题和分隔符。

```python
hits = [("general", 36), ("travel", 28), ("receipt", 22),
        ("city-a", 18), ("changes", 10)]

def pack(rows, budget):
    selected = []
    for key, cost in rows:
        if cost > budget:
            break
        selected.append(key)
        budget -= cost
    return selected, budget

for limit in [100, 104]:
    print(limit, pack(hits, limit))
```

| 可用长度 | 进入请求的片段 | 余量 |
| ---: | --- | ---: |
| 100 | general、travel、receipt | 14 |
| 104 | general、travel、receipt、city-a | 0 |

第四段需要 18 个单位，只差 4 个。把 `break` 换成 `continue`，第五段会填上空位，关键的第四段仍然进不去。即使上下文利用率更高，这个问题也没解决。

## 用同一份检索结果做对照

先把长度固定为 100。把明确匹配城市的条款放在第二位，其他片段相对顺序保持不变。前三段现在占用 36 + 18 + 28 = 82，通用标准与例外同时在场。这个实验只说明调整顺序能改变证据覆盖，尚未证明某个模型会答对。

真实请求还有系统指令、对话历史、工具描述和预留输出空间。复现时要用对应模型的计量方式，核对最终序列化后的输入。单独把五段正文的字数加起来，很容易高估可用空间。

## 日志里最有用的三行

```text
retrieve  general travel receipt city-a changes
rerank    general travel receipt city-a changes
pack      general travel receipt   dropped=city-a reason=budget
```

这份日志留片段编号、版本和舍弃原因就能解释本次故障。若同一编号会被原地更新，还得记下当时用的版本，否则第二天就可能回放出另一条规定。

当 `city-a` 确实进入了请求，才值得继续做[证据放在开头、中间、末尾的对照](/posts/lost-middle-position/)。如果回答同时需要通用规则和例外，评估时还要问[两段证据有没有一起出现](/posts/rag-evidence-coverage/)。
