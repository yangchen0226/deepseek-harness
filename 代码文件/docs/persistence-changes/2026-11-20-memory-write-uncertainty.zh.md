---
description: "记录持久化类型更改及其兼容性确认。"
kind: persistence-change
---

# 2026-11-20-memory-write-uncertainty

[English](2026-11-20-memory-write-uncertainty.md) | 中文

## 概述

记忆写入可能已到达 provider、但未收到确认时，记录明确的未知结果。

## 目录

- [声明](#declaration)
- [兼容性](#compatibility)
- [验证](#verification)
- [开发备注](#dev-note)

<a id="declaration"></a>
## 声明

```yaml persistence-change
schemaVersion: 1
id: 2026-11-20-memory-write-uncertainty
baseline: false
changes:
  - root: "event:memory/write"
    previous: "2026-11-20-consumer-memory-evolution"
    after: "55711b7838cc1c58bede5914495f4c72f9e70c1c62d5ef1d76208d05fb938c76"
    decision: same-version
```

<a id="compatibility"></a>
## 兼容性

可选 outcome 字段扩展 memory/write，不改变 Session 头版本。已有事件保留 queued 表示受理或拒绝的解释。新读取方把 unknown 显示为不确定，绝不推断拒绝或确认入库。旧读取方可能根据 queued=false 显示拒绝，但不会声称成功。

<a id="verification"></a>
## 验证

主动记忆写入失败测试断言仅提交一次，并生成归属原回合的未知写入事件。召回条测试区分未知、拒绝和受理结果。

<a id="dev-note"></a>
## 开发备注

无。
