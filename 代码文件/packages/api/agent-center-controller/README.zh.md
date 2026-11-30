---
description: "通过类型化 Remote 方法浏览已安装执行体和私有执行证据。"
kind: "package-reference"
---

# @deepseek-ai/dsh-api-agent-center-controller

[English](README.md) | 中文

## 概述

通过类型化 Remote 方法浏览已安装执行体和私有执行证据。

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

执行体、记录、报告、广场和知识接口在执行方法内检查所有者身份。记录包含会话与事件坐标，不含转录。报告审核忽略请求体中的 reviewer 标签，记录已认证的 owner 身份；领域错误通过 `reports/operation-failed` 的 reason 保留稳定错误码。

知识共享通过 `knowledge/previewShare` 签发绑定受众、用途、有效期和当前授权的确认凭证；`knowledge/share` 拒绝缺少或过期的确认。`reports/observe` 返回已启用版本的真实执行结果，不触发回滚。

预设版本启用与回滚委托给预设注册表；广场安装创建固定版本的私有副本。知识引用接口重新检查确切版本的访问权限并返回当前版本，执行体知识授权通过服务端绑定的预览凭证确认扩大范围。

安装副本的知识检索只使用该副本获批的集合，忽略复制插件中的发布者静态集合配置。执行体详情展示实际安装记忆权限和已授权知识集合。

<a id="model-experience"></a>
## 模型体验

### 所有者审核

#### 模型看到的内容

无；不向模型请求注入内容。

#### Token 影响

无；`reports/review` 不调用模型或扩展模型上下文。

#### KV Cache 影响

无；不修改提示词。

## 已知限制

<a id="known-limitations-and-deferred-work"></a>

- 管理接口仍限所有者；团队目录身份解析未接入。发布试运行与影子轨迹执行的限制见[广场](../../agent-center/plaza/README.zh.md#known-limitations-and-deferred-work)和[进化服务](../../agent-center/evolution/README.zh.md#known-limitations-and-deferred-work)。

### 开发备注

无。
