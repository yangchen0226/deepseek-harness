---
description: "保存执行体回合的度量，不复制对话文本。"
kind: "package-reference"
---

# @deepseek-ai/dsh-execution-records

[English](README.md) | 中文

## 概要

保存执行体回合的度量，不复制对话文本。

## 目录

- [使用](#use-this-package)
- [实现](#understand-the-implementation)
- [模型体验](#model-experience)
- [已知限制](#known-limitations-and-deferred-work)

<a id="use-this-package"></a>
## 使用

由 Web 应用组合加载。

<a id="understand-the-implementation"></a>
## 实现

记录只增不改，以会话和回合为键。模型正常结束标为结果待确认。读取等待写入完成，失败不会隐藏。每条记录保留隐私安全的步骤时间线：模型步骤边界和 token 合计、不含参数的工具名称与结果、审批请求及决定、子代理身份与结果，以及明确展示的产物路径。时间线从会话事件重放，因此重载后详情仍可见且不会复制转录内容。

<a id="model-experience"></a>
执行记录包含召回命中、降级、排除、召回延迟和知识引用的聚合计数。没有这些度量的历史记录保持未知；不会复制私有问题和召回正文。

## 模型体验

### 界面与审计

#### 模型看到的内容

本包不向模型请求注入内容；`Remote` 与执行度量用于所有者界面。

#### Token 影响

不添加模型 token。

#### KV Cache 影响

无；不修改提示词。

## 已知限制

<a id="known-limitations-and-deferred-work"></a>

- 启用前已关闭的历史回合不会补录。仅当预设所有者提供 versionId 时记录版本，没有版本的声明保持 null。重叠的审批等待只计算一次，没有该度量的旧记录保留 null。所有者确认追加后继记录。保留锁保护整条后继链；删除先写入会话与回合的哈希标记，再移除度量。启动时完成中断的删除，重复的回合结束事件不能重新创建记录。标记保留删除计数而不含对话正文；已知会话和回合仍可关联该标记。

### 开发备注

无。
