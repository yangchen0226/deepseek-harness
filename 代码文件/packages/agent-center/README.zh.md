---
description: "执行证据与执行体生命周期服务。"
kind: "package-group"
---

# agent-center/ — 执行证据

[English](README.md) | 中文

## 概要

本组拥有执行体中心使用的执行度量。

## 包

| 包 | 职责 |
|---|---|
| [records](records/README.zh.md) | 按回合持久保存度量及会话引用 |
| [evolution](evolution/README.md) | 基于证据的提案、影子闸门与执行体版本 |
| [plaza](plaza/README.zh.md) | 执行体条目的发现、发布、举报与弃用治理 |

## 相关文档

- [会话子系统](../../docs/subsystems/session.zh.md)：提交事件与投影的归属。
- [存储子系统](../../docs/subsystems/storage.zh.md)：模式校验与写入持久性。
