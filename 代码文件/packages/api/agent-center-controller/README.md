---
description: "Browse installed agents and private execution evidence through typed Remote methods."
kind: "package-reference"
---

# @deepseek-ai/dsh-api-agent-center-controller

English | [中文](README.zh.md)

## Summary

Browse installed agents and private execution evidence through typed Remote methods.

## Table of Contents

- [Use this package](#use-this-package)
- [Understand the implementation](#understand-the-implementation)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)

<a id="use-this-package"></a>
## Use this package

Mounted by the Web application composition.

<a id="understand-the-implementation"></a>
## Understand the implementation

Agent, record, report, plaza, and knowledge endpoints require the owner in the executor. Records contain session and event coordinates, not transcripts. Report review ignores the request reviewer label and records the authenticated owner; domain errors preserve their stable code in the reason of `reports/operation-failed`.

Knowledge sharing uses `knowledge/previewShare` to issue a confirmation bound to audience, purpose, expiry and current grants; `knowledge/share` rejects a missing or stale confirmation. `reports/observe` reports real outcomes for the activated version without triggering rollback.

Preset activation and rollback delegate to the preset registry; plaza installations create pinned private copies. Knowledge citation reads recheck exact-version access and return the current version. Agent knowledge grants require a server-bound preview confirmation for expansion.

Knowledge retrieval for installed copies uses only that copy’s approved collections, ignoring publisher static collections in copied plugin configuration. Agent details show installed memory permissions and granted knowledge collections.

<a id="model-experience"></a>
## Model Experience

### Owner review

#### What the model sees

None; this package adds no content to model requests.

#### Token effect

None; `reports/review` does not call a model or add model context.

#### KV Cache effect

None; prompts are unchanged.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- Management endpoints remain owner-only; team-directory identities are not integrated. Publication trial and shadow trajectory limits are documented by [plaza](../../agent-center/plaza/README.md#known-limitations-and-deferred-work) and [evolution](../../agent-center/evolution/README.md#known-limitations-and-deferred-work).

### Dev Note

None.
