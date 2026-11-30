---
description: "Knowledge center for tiered collections and governance health."
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-knowledge

English | [中文](README.zh.md)

## Summary

Create tiered collections and item versions, review promotion proposals, manage purpose-bound sharing, and rebuild or restore local indexes. Citation cards recheck access and version freshness and show the cited version beside the current version. Unavailable citations retain their identity without fetching content. Sharing binds audience, purpose, expiry and grants to a server confirmation; revocation reports affected references. Owners can search titles, save fixed queries, and switch indexes only after evaluation checks pass.

## Model Experience

### UI and audit

#### What the model sees

This package adds no model input; `Remote` results and execution measurements serve the owner interface.

#### Token effect

No additional model tokens.

#### KV Cache effect

None; prompts are unchanged.

## Known Limitations and Deferred Work

Owners can select readable collections for each agent; expansion requires confirmation, and removals apply to subsequent retrievals. External tenant sharing requires an expiry, and the page disables review until one is supplied. The shipped Web profile reads these grants for `knowledge_search`.

Collection maintainers are resolved through an optional Host-owned team directory. When the directory is unavailable, the page retains each principal and shows the unavailable state instead of inventing a display name. Collection details also list installed agents whose durable grants reference the collection. An empty authorized search returns the explicit coverage boundary and names the collections that were checked.
