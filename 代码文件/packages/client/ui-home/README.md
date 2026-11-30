---
description: "Owner work overview with live sessions, review queues and knowledge alerts."
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-home

English | [中文](README.zh.md)

## Summary

Open Home in the sidebar or use `#/home` to inspect running sessions, recent execution outcomes, pending approvals and questions, evolution reports and knowledge governance alerts. Navigation opens existing centers and sessions; the conversation remains mounted. Refresh reads a new owner-only summary.

## Model Experience

None, as the dashboard adds no prompt or tools.

#### KV Cache effect

None; the dashboard does not change the request prefix.

## Known Limitations and Deferred Work

- Recent deliverables come from the latest ten execution records, with file paths and session navigation. File contents remain in their source location; delivery metadata does not guarantee the file still exists. Pending approvals and questions are sampled from live forwarded requests; opening their session uses the existing interaction surface. Conversation remains the default landing panel. Governance failures fail the summary visibly rather than displaying zero alerts.
