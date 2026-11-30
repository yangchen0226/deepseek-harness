---
kind: upgrade-guide
description: "Memory tools require the agent registry and consumer governance adds required Session event types."
---

# Consumer governance and memory events

English | [中文](guide.zh.md)

## Change

Custom compositions loading `@deepseek-ai/dsh-tool-memory` require the `agents` service so recall and write events retain the originating turn across asynchronous completion. The shipped profiles already supply it. Consumer governance introduces required evolution audit, knowledge citation and memory exclusion events; older readers refuse Sessions containing unknown required events. The [persistence acknowledgement](../../../persistence-changes/2026-11-20-consumer-memory-evolution.md) describes compatibility.

## Migration

1. In custom `cordis.yml` compositions using `tool-memory`, mount `@deepseek-ai/dsh-agent` and its declared dependencies before exercising the tools. Verify the plugin is active and a recall or write event includes `data.turn`.
2. Upgrade readers before opening Sessions containing consumer governance events. Retain original Session files; no downgrade conversion or history rewrite is required.
3. Custom clients creating knowledge grants first call `knowledge/previewShare` with the exact collection, audience, purpose and expiry, display the returned audience, then pass its confirmation to `knowledge/share` after user confirmation. Changed requests or grants require a new preview.
4. Open an existing conversation and confirm each new memory chip stays with its own turn after reload. Older memory events without a turn remain accessible in the memory panel.

5. Custom clients calling `memory/exclude` pass the numeric turn rendered as a decimal string. Only an open turn accepts exclusions; completed-turn requests fail with `memory/unsupported`. Automatic recall replacements apply before subsequent steps and cannot retract requests already sent.
6. Custom compositions exposing `home/summary` also mount the Typert gateway, which owns pending approval and question requests.

Custom compositions loading the Agent center UI must also load `@deepseek-ai/dsh-client-ui-file-actions` for record export. The Web profile supplies it. Knowledge retrieval in the Web profile uses owner-confirmed per-preset collection grants; installing a preset never copies the publisher's knowledge grants.

The `reports/observe` baseline is measured from the replaced version in the immediately preceding equal-duration window instead of the report-generation window. Clients must handle insufficient, rollback-review, no-regression and inactive `comparison` states and display the returned sample and regression thresholds.

Plaza approval and installation rerun static rules and reject matches with `PLAZA_STATIC_REVIEW_FAILED`. This can also block new installation of older entries; installed private copies remain intact. Clients should retain drafts and findings and direct authors to submit corrected drafts.

Plaza publications require `memoryGrants` (`read`, `write`, `automaticWrite`); only `memory: "none"` may omit them and resolves to no access. Installed copies do not inherit publisher grants; older copies without a declaration have no memory access. Built-in native memory and automatic recall/write enforce these grants, while unscoped `memory_*` tools refuse installed copies. Custom compositions must mount the preset registry to run installed copies and retain the original declaration when republishing grants.
