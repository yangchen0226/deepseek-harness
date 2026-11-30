---
description: "Persist preset-driven turn measurements without copying conversation text."
kind: "package-reference"
---

# @deepseek-ai/dsh-execution-records

English | [中文](README.zh.md)

## Summary

Persist preset-driven turn measurements without copying conversation text.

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

Owner confirmation appends a successor; original records remain readable. Retention locks cover all corrections of a turn.

Records are append-only and keyed by session and turn. Normal model completion is unverified. Reads wait for pending writes; failures remain visible. Each record retains a privacy-safe step timeline: model step bounds and token totals, tool names and outcomes without arguments, approval requests and decisions, child-run identities and outcomes, and explicitly presented deliverable paths. The timeline is rebuilt from Session events, so the execution detail view remains available after reload without copying transcript content.

Shared execution bodies can request an aggregate view containing counts, outcome ratios, token ranges, tool totals and approval time. It never returns session IDs, turn positions, memory evidence IDs, transcript text or private deliverable paths. Owner record details also expose explicit event provenance references for each retained measurement category.

<a id="model-experience"></a>
Execution records include aggregate recall hits, degradation, exclusions, recall latency and knowledge citation counts. Historical records without these measurements remain unknown; private questions and recalled content are not copied.

## Model Experience

### UI and audit

#### What the model sees

This package adds no model input; `Remote` results and execution measurements serve the owner interface.

#### Token effect

No additional model tokens.

#### KV Cache effect

None; prompts are unchanged.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- Historical turns closed before activation are not backfilled. Version identity is recorded only for presets whose owner supplies a versionId; unversioned declarations remain null. Overlapping approval waits count once; old records with no measurement retain null. Owner confirmations append successors. Retention locks protect the whole chain; deletion writes a session-turn hash marker before removing measurements. Startup completes interrupted removals, and repeated closure events cannot recreate a deleted record. The marker retains a deletion count without transcript content; it remains linkable to a known session and turn.

### Dev Note

None.
