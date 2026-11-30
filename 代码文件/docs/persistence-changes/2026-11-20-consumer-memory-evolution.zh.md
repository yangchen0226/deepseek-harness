---
description: "记录持久化类型更改及其兼容性确认。"
kind: persistence-change
---

# 2026-11-20-consumer-memory-evolution

[English](2026-11-20-consumer-memory-evolution.md) | 中文

## 概述

新增记忆排除、知识引用与进化模型审计事件。记忆召回、写入和能力事件可标记发起操作的回合。

## 目录

- [声明](#declaration)
- [兼容性](#compatibility)
- [验证](#verification)
- [开发备注](#dev-note)

<a id="declaration"></a>
## 声明

```yaml persistence-change
schemaVersion: 1
id: 2026-11-20-consumer-memory-evolution
baseline: false
changes:
  - root: "event:evolution/proposal-request"
    previous: null
    after: "750307b934ad8f244d7e4129d1fd3803306fc6656624d782e7ed3569684a8c97"
    decision: same-version
  - root: "event:evolution/proposal-result"
    previous: null
    after: "21f2ec4569832563856cfa9c71941631370e35021665c0dee4dfb84b777338d7"
    decision: same-version
  - root: "event:evolution/shadow-request"
    previous: null
    after: "891c855405b30975da18d6405eedc26990b017492dee290edb3bf1af74175705"
    decision: same-version
  - root: "event:evolution/shadow-result"
    previous: null
    after: "2ab39f64831a5f0560b98faf7817f4598a160af3a24e7ce19768b72b4e60a2b6"
    decision: same-version
  - root: "event:knowledge/citation"
    previous: null
    after: "5f8c91eb5bd757cf4d77807f70307b207080e21bb61df975d1529dcd01a2ee59"
    decision: same-version
  - root: "event:memory/capability"
    previous: "2026-11-18-scoped-memory-policy"
    after: "5f100d174e7c3b02f2cc43ed36770c105e46adec73741fca2258f2e8b2cb0819"
    decision: same-version
  - root: "event:memory/exclusion"
    previous: null
    after: "0528266a28c8f06464eb9c4e1221f23a5486bd04d50d859b1ca37b2e04020b9f"
    decision: same-version
  - root: "event:memory/recall"
    previous: "2026-11-18-scoped-memory-policy"
    after: "5b966086c9ddc58e7456aee843f30f35f0fe610d765e6ace86de11206d692a27"
    decision: same-version
  - root: "event:memory/write"
    previous: "2026-11-18-scoped-memory-policy"
    after: "29110044e6eb2a73b81077cff792d8e8455ae0ed75a6e8fa9ef2b8e42c1544d1"
    decision: same-version
```

<a id="compatibility"></a>
## 兼容性

六个新事件使用独立判别字段。当前读取器可读旧日志；旧读取器会拒绝未知的必需事件类型。可选回合字段兼容已有记忆事件，能力事件还可记录采样时的静音策略。缺少回合的旧事件保留在记忆面板，不会被猜测归属到历史回答。Session 头部版本不变，进化审计请求写入独立会话。

<a id="verification"></a>
## 验证

功能测试覆盖提案审计和历史影子请求。记忆回合隔离测试覆盖两个回合、多个批次，以及下一回合开始后才返回的写入。已有自动记忆和记忆工具测试通过。

<a id="dev-note"></a>
## 开发备注

无。
