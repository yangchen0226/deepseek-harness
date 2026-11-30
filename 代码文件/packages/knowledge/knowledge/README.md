---
description: "Manage versioned knowledge and purpose-bound sharing."
kind: "package-reference"
---

# @deepseek-ai/dsh-knowledge

English | [中文](README.zh.md)

## Summary

Create tiered collections and immutable item versions, review promotions to explicit destinations, and retrieve historical citations from an active local index.

## Table of Contents

- [Use this package](#use-this-package)
- [Understand the implementation](#understand-the-implementation)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)

<a id="use-this-package"></a>
## Use this package

Mounted by the Web profile. The owner-facing controllers expose management operations.

<a id="understand-the-implementation"></a>
## Understand the implementation

Promotions pin the source version and require a destination maintainer. Each item must declare `public`, `internal`, `confidential`, or `unknown` sensitivity; unknown items cannot be promoted. References enforce audience, purpose, expiry and revocation at read time. Index snapshots retain old item versions and switch through one durable active pointer. Citation reads retain distinct principal/version references. Revocation reports only references that lose access after considering overlapping grants and maintainer rights; repeated revocation reports zero.

Index jobs interrupted during commit are reconciled on startup against retained index snapshots: a persisted candidate is ready; an uncommitted candidate failed. Item revisions and index builds serialize per collection.

The knowledge center manages a separate collection allowlist per installed preset. Expansions require confirmation tied to the reviewed prior grants; reductions take effect on the next retrieval. The Web knowledge tool resolves the calling preset and reads the durable grant each time. Missing grants return no citations; collection maintainers authorize grants. Maintainer display names use an optional host directory; when it is unavailable, the UI keeps the principal and shows the unavailable state rather than inventing a name.

Knowledge retrieval for installed copies uses only that copy’s approved collections, ignoring publisher static collections in copied plugin configuration. Agent details show installed memory permissions and granted knowledge collections.

<a id="model-experience"></a>
Knowledge browsing supports title search and bounded cursor pages. Owners can save fixed queries with expected items and maximum ranks. Index builds evaluate those checks before switching; failures remain visible and preserve the prior index. Sharing rechecks the reviewed grant state within the collection write queue.

## Model Experience

### Runtime behavior

#### What the model sees

The optional tools entry registers `knowledge_search` for explicitly granted collections and a principal. Results include content, exact version identity and stale status; each citation is recorded in the Session. An empty authorized result returns a coverage status and the checked collection names, so the model can explain that the granted knowledge does not cover the question.

#### Token effect

Local lexical indexing makes no embedding or model calls.

#### KV Cache effect

No direct effect; the consuming prompt or tool owns citation presentation.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- External provider adapters remain unfinished. Remote management is owner-only, and team-directory resolution is explicit about unavailable identities.

### Dev Note

None.
