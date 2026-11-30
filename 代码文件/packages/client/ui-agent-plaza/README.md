---
description: "Agent discovery, publication review and private installation."
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-agent-plaza

English | [中文](README.zh.md)

## Summary

Discover agents, inspect capability changes and confirm installation of private copies. The owner can submit and review publication drafts, report entries and withdraw them; installation displays server-computed permissions.

## Table of Contents

- [Use this package](#use-this-package)
- [Understand the implementation](#understand-the-implementation)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)

<a id="use-this-package"></a>
## Use this package

Mounted by the Web profile and opened through the Agent plaza sidebar entry.

<a id="understand-the-implementation"></a>
## Understand the implementation

The page reads owner-only Remotes and keeps failures visible. Publication tools come from effective preset capabilities; the server assigns community trust.

Publication includes support contact and an optional predecessor entry. Details expose immutable versions and their tool additions and removals; installing an update always uses the server-owned consent flow.

Publication drafts retain versioned static findings for explicit instruction overrides, approval bypasses and hidden text-direction controls in descriptions, memory declarations, pinned plugins and approved guidance. Approval and installation rerun the checks; human approval cannot waive a failure. Passing means these rules did not match, not that all prompt injection has been excluded. Publication also records a deterministic fixed-category trial result and validates the declared support contact format; approval and installation rerun both checks.

Installed copies pin structured memory grants: global or current-workspace reads, manual current-workspace writes, and separate automatic turn-end writes. Defaults and older copies without grants have no access; publisher account grants are never inherited. Built-in automatic recall and native memory enforce these grants; legacy unscoped `memory_*` tools return `MEMORY_UNSUPPORTED` for installed copies. These controls do not sandbox plugins that can execute Host code.

<a id="model-experience"></a>
Reviews require a completed execution record belonging to the exact installed publication version. The same session turn cannot review twice, including through outcome-confirmation successors. Subscriptions persist across restarts and list approved successor versions without installing them.

## Model Experience

### UI and audit

#### What the model sees

This package adds no model input; `Remote` results and execution measurements serve the owner interface.

#### Token effect

No additional model tokens.

#### KV Cache effect

None; browsing and review do not modify prompts.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- Trial execution is currently a deterministic fixed-category fixture rather than an isolated plugin runtime; support verification checks format, not reachability or ownership. Free-text memory descriptions accompany enforced structured grants.

### Dev Note

None.
