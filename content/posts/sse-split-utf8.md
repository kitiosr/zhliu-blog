---
title: "流式输出丢了一个「你」，把每个字节边界都试一遍"
summary: "收到第一块数据就解码，有时能跑通，有时丢中文。用一条 14 字节的事件重现错误，再把可能的切分位置全部送进同一个测试。"
date: 2026-12-14
indexOrder: 5
draft: false
topics: ai-infra
categories: [工程实战]
tags: ["AI Infra","SSE","Python"]
---

有个不太容易靠肉眼排查的故障。把服务端返回的完整内容存到文件里，中文一切正常。换回逐块显示，偶尔就少一个字。更麻烦的是，给程序加一条打印日志，切块时机变了，问题也可能跟着消失。

用一条手写的 SSE 消息就能隔离这个变量。`data: 你好` 后面跟两个换行，编码成 UTF-8 正好 14 字节。前六个字节是 `data: `，第七个字节是「你」的开头。

## 让错误稳定出现

```python
raw = "data: 你好\n\n".encode("utf-8")
parts = [raw[:7], raw[7:]]
bad = "".join(chunk.decode("utf-8", errors="ignore") for chunk in parts)
print(repr(bad))
assert bad == "data: 好\n\n"
```

左边少两个字节，右边开头又缺一个字节。两次解码各自忽略了不完整的部分。后面把字符串接得再严丝合缝，也接不回「你」。

## 让解码器记住上一块

[Python 的增量解码器](https://docs.python.org/3/library/codecs.html#incrementaldecoder-objects)能跨调用保留状态。一个响应使用一个解码器，在流结束时用 `final=True` 收尾。下面这段可以单独运行。

```python
import codecs

def decode(parts):
    decoder = codecs.getincrementaldecoder("utf-8")()
    text = [decoder.decode(chunk) for chunk in parts]
    return "".join(text) + decoder.decode(b"", final=True)

raw = "data: 你好\n\n".encode("utf-8")
for cut in range(1, len(raw)):
    assert decode([raw[:cut], raw[cut:]]) == raw.decode()
assert decode([bytes([b]) for b in raw]) == raw.decode()
print(len(raw) - 1, "cuts OK")
```

这次覆盖了全部 13 个单切点，外加一次逐字节输入。还可以删掉「好」的最后一个字节和后面的换行，确认收尾时报出解码错误，避免把截断的内容当成完整回答。

## 文字齐了，事件可能还没齐

以上只解决字节到字符这一层。下一步还要按行解析。按 [HTML 标准的事件流规则](https://html.spec.whatwg.org/multipage/server-sent-events.html#parsing-an-event-stream)，一个事件可以有多行 `data`，空行触发分发，文件结束时尚未结束的事件会被丢弃。收到一块网络数据就直接做一次 JSON 解析，仍可能遇到半个对象或两个事件粘在一起。

排查时可以沿着四个位置记数。收到的字节、解出的字符、完整事件、交给界面的正文。对原始字节做一次本地回放，找到数字开始偏离的地方。这也解释了[首个网络块和首段正文为什么可能相隔很久](/posts/stream-first-content/)。
