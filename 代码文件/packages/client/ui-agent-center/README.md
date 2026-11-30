---
description: "Inspect execution records with filters and a measurement detail panel."
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-agent-center

English | [中文](README.zh.md)

## Summary

Inspect execution records with filters and a measurement detail panel.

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

The Agent center navigation entry opens resource-backed reads. Filters cover agent, outcome, trigger and the last seven days. Refresh reloads the resource; a failed read is distinct from an empty result.

Agent details include an opt-in recurring report form with persisted cadence, evidence window and minimum new records. Pausing retains saved settings. Record details show the stable record ID, aggregate recall, exclusion and knowledge citation counts, and a bounded step timeline with tool names, approval outcomes, child runs and presented deliverable paths. Tool arguments, result content and conversation transcripts stay out of the retained record.

Owners can edit proposed guidance while a report awaits review. Edits preserve the original text, evidence, target, editor and time; stale edits reject. Edited reports still require explicit approval and a passing shadow evaluation. Approval grants no tools, memory scopes or knowledge access.

The record drawer exports its freshly authorized measurements and retention metadata as JSON through the shared file-actions service. Exports contain record references and declared deliverables, not source conversation transcripts.

Reports show outcome counts for the current and preceding record windows. Post-activation observation compares only the new and replaced versions, displays minimum samples and the regression threshold, and asks for human rollback review when it is reached. Insufficient samples establish no trend.

Knowledge retrieval for installed copies uses only that copy’s approved collections, ignoring publisher static collections in copied plugin configuration. Agent details show installed memory permissions and granted knowledge collections.

<a id="model-experience"></a>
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

- The drawer opens the source session at the recorded turn start and pages history through that event. Owner confirmation, retention deadlines and two-step deletion operate on the record history. Report approval and version restoration apply to future sessions. Plaza discovery and publication live in the separate plaza page.

### Dev Note

None.
