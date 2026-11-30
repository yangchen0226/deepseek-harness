---
description: "记录持久化类型更改及其兼容性确认。"
kind: persistence-change
---

# 2026-11-20-memory-scoped-exclusion

[English](2026-11-20-memory-scoped-exclusion.md) | 中文

## 概述

记忆排除记录 provider 集合，使全局与工作区召回中的同名条目 ID 保持独立。

## 目录

- [声明](#declaration)
- [兼容性](#compatibility)
- [验证](#verification)
- [开发备注](#dev-note)

<a id="declaration"></a>
## 声明

```yaml persistence-change
schemaVersion: 1
id: 2026-11-20-memory-scoped-exclusion
baseline: false
changes:
  - root: "event:memory/exclusion"
    previous: "2026-11-20-consumer-memory-evolution"
    after: "11c40a5665b4af8ae827ec6f5de507ed4e22a95c7f4efdbfcd2560d8ef3aba76"
    decision: same-version
```

<a id="compatibility"></a>
## 兼容性

可选 scope 字段兼容旧事件，不改变 Session 头版本。新排除携带范围，旧排除保留排除所有同名 ID 的语义。当前读取方使用集合限定的键，旧读取方可能排除更多同名条目；两者都不会引入额外记忆。

<a id="verification"></a>
## 验证

Host 测试验证排除全局 ID 后保留同名工作区内容。客户端测试验证范围排除后仍可独立操作工作区条目。

<a id="dev-note"></a>
## 开发备注

无。
