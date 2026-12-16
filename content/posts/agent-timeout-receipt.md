---
title: "工单已经建好，Agent 却等到了超时"
summary: "把超时放到写入前和写入后，客户端会看到同一个错误，工单表里却会差一行。用一个内存数据库重放两次，再决定什么时候查询、等待或重试。"
date: 2026-12-14
indexOrder: 2
draft: false
topics: agent
categories: [工程实战]
tags: ["Agent","工具调用","幂等"]
---

一位同事让 Agent 帮忙建一张「会议室投影断连」的工单。十秒后，界面提示超时。她再点一次，值班人员收到了两张内容一样的单子。

这是一个构造出来的故障。要复现它，甚至用不着真的等十秒。让程序写完数据库，在返回工单号的前一行抛出异常就够了。

## 在哪一行拔掉网线

下面的程序只用 Python 标准库。请求编号 `r-17` 属于这一次建单意图，应该在第一次发送前生成并保存。`ticket_id` 是服务端成功写入后分配的工单号。两者各有用处。

```python
import sqlite3

def replay(break_at):
    db = sqlite3.connect(":memory:")
    db.execute("create table tickets (ticket_id integer primary key, request_id text unique, title text)")
    key, title = "r-17", "会议室投影断连"
    try:
        if break_at == "before":
            raise TimeoutError
        with db:
            db.execute("insert into tickets(request_id,title) values (?,?)", (key, title))
        if break_at == "after":
            raise TimeoutError
    except TimeoutError:
        row = db.execute("select ticket_id from tickets where request_id=?", (key,)).fetchone()
        print(break_at, "timeout", row)
    finally:
        db.close()

replay("before")
replay("after")
```

运行会得到 `before timeout None` 和 `after timeout (1,)`。第二次已经有工单号了。把异常移进 `with db` 的写入事务内再试，异常会触发回滚，你将失去「提交成功但回执丢失」这个最重要的样本。

## 查不到就能重发吗

这个例子在同一条连接上查询，时序完全可控。换成异步服务，查不到记录还有别的解释。请求可能在排队，也可能查询读到的是落后的副本。对外只承诺自己能确认的那部分。

| 查询结果 | 下一步 | 给用户的反馈 |
| --- | --- | --- |
| 已创建并有工单号 | 返回已有编号 | 工单已创建 |
| 已接收，仍在执行 | 在限定时间内再查 | 正在处理 |
| 状态未知 | 保留请求编号，暂停写入 | 暂时无法确认 |
| 明确未执行 | 按接口约定决定能否重试 | 说明原因和下一步 |

唯一键只是示例的一部分。真实接口还要约定键的有效期、作用范围，以及同一个键遇到不同参数时如何拒绝。把这次请求的标题改成「更换投影仪」后继续套用旧键，就可能把两个意图混在一起。

[HTTP 语义规范第 9.2.2 节](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)解释了自动重试的前提。如果只能调整 Agent，我会先给它一把[按请求编号查状态的工具](/posts/mcp-ticket-status/)，再为等待过程设一个[明确的停止条件](/posts/agent-stop-rules/)。
