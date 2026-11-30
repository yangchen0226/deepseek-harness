---
description: "会话驱动的记忆调度：回合前召回注入为持久快照消息，回合后写入为批次，并提供客户端读取的 memoryAutosave 投影。"
kind: "package-reference"
---

# @deepseek-ai/dsh-memory-autosave

[English](README.md) | 中文

<a id="summary"></a>
## 概述

`scopeMode` 默认为 `legacy`；Web 与桌面配置使用 `workspace`，同时召回全局和当前工作区，仅向当前工作区写入。没有归属的会话不自动写入全局。`memory/settings` 持续生效，旧 `memory/mute` 事件保留单回合语义。`memory_activity` 持久索引记录跨会话活动，提交成功不代表已索引。

由会话驱动的记忆调度：回合前召回并注入一条持久快照消息，回合结束后提交写入批次；同时维护客户端面板读取的 `memoryAutosave` 投影。

## 目录

- [概述](#summary)
- [使用](#use-this-package)
- [实现要点](#understand-the-implementation)
- [模型体验](#model-experience)
- [已知限制](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

-----

<a id="use-this-package"></a>
## 使用

```yaml
- name: '@deepseek-ai/dsh-memory-autosave'
  config:
    recallMode: quick
    recallOnTurnStart: true
    writeOnTurnEnd: true
    minMessageChars: 8
```

| 字段 | 默认 | 含义 |
|---|---|---|
| `scopeMode` | `legacy` | `workspace` 召回全局与当前工作区，仅向当前工作区写入；无归属时跳过写入 |
| `recallMode` | `quick` | 自动召回的检索广度 |
| `recallOnTurnStart` | `true` | 是否在回合开始召回 |
| `writeOnTurnEnd` | `true` | 是否提交已结束的回合 |
| `minMessageChars` | `8` | 短于此长度的消息既不召回也不写入 |

<a id="understand-the-implementation"></a>
## 实现要点

- 召回在回合第 1 步执行：先落 `memory/recall`，再在候选消息后追加一条 `source.kind` 为 `memory-recall` 的用户消息。这与请求时钟使用同一种持久注入形式，重放时事件与文本都能复现。
- 召回文本只由召回条目渲染，绝不回灌会话自身历史。
- 写入路径在 `turn/end` 事件边界复制 `memoryAutosave` 投影的 `turnText`，确保后续 `turn/start` 清空它之前已经取得快照。批次携带已完成的回合编号，并跳过插件自己注入的消息。
- 回合排除由投影累积，不扫描会话历史。后续步骤前，消费方用剩余条目替换仍在模型上下文中的自动召回消息，并记录替换以供重放。已发送请求及原生/工具结果不变；已被压缩移除的召回消息不能编辑。
- 输入区记录 `memory/settings`，直到显式更改前持续生效；历史单回合 `memory/mute` 事件保留原语义。
- 回合中途发出的 `memory/mute` 只作用于该回合剩余的召回与写入；下一次 `turn/start` 会结束这个开关的作用。
- 召回与记忆写入请求携带真实回合编号，使 provider 的追踪可以把每次操作关联到产生它的回合。
- 写入路径的任何失败都落在 `memory/write` 事件上（`queued: false` 与 `error`）；回合已经结束，钩子内不重试。

模型主动记忆要求适配器声明并实现记忆传输。每个准入步骤记录操作说明、当前工作区和开关状态。调用独立于工具流水线执行，在分发前记录准入，在续答前记录结果。全局写入须由用户显式手动保存。召回降级和拒绝写入返回失败；结果未知的写入不会自动重试。

未得到确认的主动或自动提交在原回合记录明确的未知写入结果。活动索引直接消费该事件，不扫描会话历史；界面不会把不确定结果标为拒绝或成功。

排除包含集合身份，因此全局与工作区结果中复用的 provider ID 可以分别控制。没有范围的旧排除保留匹配所有同名 ID 的行为。

安装副本固定保存结构化记忆权限：全局或当前工作区读取、当前工作区手动写入、独立的回合结束自动写入。默认无权限，旧副本缺少声明时也无权限；不继承发布者账号授权。内置自动召回与原生记忆操作执行这些约束，旧版无范围 `memory_*` 工具对安装副本返回 `MEMORY_UNSUPPORTED`。这些约束不把可运行 Host 代码的插件变成安全沙箱。

<a id="model-experience"></a>
## 模型体验

### 召回上下文消息

#### 模型看到什么

回合第一步之前，消费方追加一条 user 角色的消息，在固定标题下列出召回到的记忆。该消息的 source 是 `memory-recall`，后续步骤据此把它和用户输入区分开。

##### 召回块

```markdown
Relevant memories from earlier sessions:
- <recalled memory text>
```

#### Token 影响

与命中条数及其长度成正比；消费方的 `recallMode` 决定引擎返回多少条。

#### KV Cache 影响

这个块是一条消息而不是提示词小节，所以它追加到对话末尾，不重写已缓存的前缀。没有召回的回合不追加任何内容。

### 回合结束写入

#### 模型看到什么

什么也看不到。批次在回合结束后提交，只落一条 `memory/write` 事件，模型从不读取。

#### Token 影响

无；写入结果不进入后续请求。

#### KV Cache 影响

写入发生在回合结束之后，对之后任何请求都没有贡献，因此没有缓存前缀依赖它。

<a id="known-limitations-and-deferred-work"></a>
## 已知限制

- 每个合格回合都会召回，没有相关性启发式；希望更少召回的部署可设 `recallOnTurnStart: false`，改由模型工具触发。
- 写入提交的是完整的用户与助手消息，不包含工具输出；只通过工具调用获得的事实不会被记住，除非助手复述。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护者的工作上下文——点击展开</summary>

`memoryAutosave` 投影为面板的召回视图提供数据；面板的库与档案视图改从 `memory` Remote 读取。行为测试驱动真实的 `agent/pre-step` waterfall 与会话存储。

</details>
