---
description: "Review and activate evidence-backed agent behavior revisions."
kind: "package-reference"
---

# @deepseek-ai/dsh-agent-evolution

English | [中文](README.zh.md)

## Summary

Generate aggregate-only proposals, review individual changes, compare historical responses, and activate or restore durable behavior versions for new sessions.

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

The Web profile enables model proposals and historical shadow comparison. Owner approval runs the comparison before activation. Invalid model output, missing evidence, or out-of-radius changes fail closed. Existing sessions retain their original generation.

Recurring reports are opt-in per preset. The configured interval checks a bounded evidence window and minimum new-record count; generated reports always enter review. Failures or interrupted generation pause the schedule until the owner enables it again. Preferences and the last generated report survive restart. `schedulePollMs` controls Host polling (default 60000 ms).

Owners can edit proposed guidance while a report awaits review. Edits preserve the original text, evidence, target, editor and time; stale edits reject. Edited reports still require explicit approval and a passing shadow evaluation. Approval grants no tools, memory scopes or knowledge access.

Missing execution evidence is visible on the report. Review, comparison and first activation re-resolve selected proposal references; deleted records cannot authorize a new behavior revision. Already active guidance remains until explicitly rolled back.

Rejected proposal text and its exact evidence set are not proposed again for the same agent, including after restart. New evidence or different guidance remains reviewable; rejection never silently approves an alternative.

Reports compare the selected inclusive time window with the immediately preceding window of the same duration, clamped at the start of recorded time. Confirmed, retried, abandoned, failed and unverified outcomes remain separate. Comparison windows below `observationMinimumRecords` have no rate delta; measured differences do not establish causality.

Reports also aggregate recorded feedback categories and negative message ratings when the Session persistence provider is available. The report keeps only counts and a low, medium or high risk classification; unavailable persistence is shown as unavailable rather than inferred from a normal model stop.

The report's memory scope is explicit (`none`, `global`, `workspace`, or `global+workspace`). It retains only referenced memory identifiers and aggregate measurements, never memory text. Workspace facts remain workspace evidence and cannot become shared agent memory through evolution.

<a id="model-experience"></a>
Activated reports compare only executions of their installed version with the immediately preceding equal-duration window of the version they replaced. Both windows require `observationMinimumRecords` records (default 10). A failure-rate increase of at least `observationRegressionThreshold` (default 0.1, ten percentage points) flags the active version for human rollback review. Insufficient samples have no rate delta; observation never changes active behavior.

## Model Experience

### Runtime behavior

#### What the model sees

Model inputs contain execution aggregates for proposal generation and recorded request prefixes for shadow evaluation. Exact auxiliary requests and responses are retained in separate audit sessions. Approved guidance joins the logged system prompt of future sessions.

#### Token effect

`llm.stream` proposal generation makes one bounded model call. Historical comparison makes a candidate call and a judgment call per selected evidence record.

#### KV Cache effect

`preset:approved-behavior` changes the system prompt for new sessions; running sessions keep their existing prompt generation.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- Shadow evaluation compares every recorded response against its own historical request prefix. When the Host mounts `evolutionShadowToolExecutor`, candidate tool calls run in its isolated workspace with bounded cancellation and redacted trace facts before the resumed candidate response is judged; without that executor, tool calls fail closed. Proposals read aggregate recall hits, degradation, exclusions and knowledge citation counts without memory content. Feedback aggregation reports counts, risk and recurring category patterns with their record evidence, without inferring causality.

### Dev Note

None.
