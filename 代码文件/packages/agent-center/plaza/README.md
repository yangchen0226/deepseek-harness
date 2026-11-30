---
description: "Publish reviewed agent snapshots and install private copies."
kind: "package-reference"
---

# @deepseek-ai/dsh-agent-plaza

English | [中文](README.zh.md)

## Summary

Browse entries, inspect server-owned capability differences, and install a pinned private preset that survives restart and catalog withdrawal.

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

Publication requires an installed source preset. Declared tools must match its actual capabilities, and embedded credential values cannot be copied. Installation consent binds the entry snapshot and previously installed grants.

Published entries retain a behavior contract (what the agent does and refuses, approval policy, and model requirements) plus one reason and filesystem, network, and shell scope for every declared tool. Publication rejects missing or incomplete metadata. The detail view exposes this metadata before installation.

Discovery and detail pages attach verified exact-version execution evidence: completed runs, no-retry completions, failures and 30-day retention. Ranking uses these aggregates and excludes installation counts; entries without installed execution evidence remain visible with zero evidence.

A publication may identify a previous entry from the same source with a distinct version. Installation compares against the nearest installed ancestor and returns a server-authenticated confirmation. Version history retains withdrawn predecessors. Publication requires a syntactically verifiable email, HTTPS URL or handle, and retains its verification method. It also retains a passing isolated sandbox trial bound to the source preset; approval and installation refuse missing or failed results, and a composition without a trial runner fails closed.

Publication drafts retain versioned static findings for explicit instruction overrides, approval bypasses and hidden text-direction controls in descriptions, memory declarations, pinned plugins and approved guidance. Approval and installation rerun the checks; human approval cannot waive a failure. Passing means these rules did not match, and the fixed-category trial is a recorded fixture check rather than a general sandbox for Host code.

Installed copies pin structured memory grants: global or current-workspace reads, manual current-workspace writes, and separate automatic turn-end writes. Defaults and older copies without grants have no access; publisher account grants are never inherited. Built-in automatic recall and native memory enforce these grants; legacy unscoped `memory_*` tools return `MEMORY_UNSUPPORTED` for installed copies. These controls do not sandbox plugins that can execute Host code.

<a id="model-experience"></a>
Reviews require a completed execution record belonging to the exact installed publication version. The same session turn cannot review twice, including through outcome-confirmation successors. Subscriptions persist across restarts and list approved successor versions without installing them.

## Model Experience

### Runtime behavior

#### What the model sees

The installed `agentPresets` preset supplies the same pinned plugin composition to new sessions. Catalog descriptions do not enter model requests.

#### Token effect

Catalog browsing makes no model requests; installed plugins determine runtime token use.

#### KV Cache effect

The pinned composition determines new-session prompts; browsing does not affect caching.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- Trial execution is supplied by the host's isolated runner and is limited to the declared category and a bounded timeout. The plaza does not itself provide a container for arbitrary Host code. Free-text memory descriptions accompany enforced structured grants.

### Dev Note

None.
