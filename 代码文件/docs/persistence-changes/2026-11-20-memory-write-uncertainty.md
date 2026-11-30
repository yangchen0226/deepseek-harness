---
description: "Records a persistence type transition and its compatibility acknowledgement."
kind: persistence-change
---

# 2026-11-20-memory-write-uncertainty

English | [中文](2026-11-20-memory-write-uncertainty.zh.md)

## Summary

Records an explicit unknown outcome for memory writes when submission may have reached the provider but no acknowledgement arrived.

## Table of Contents

- [Declaration](#declaration)
- [Compatibility](#compatibility)
- [Verification](#verification)
- [Dev Note](#dev-note)

<a id="declaration"></a>
## Declaration

```yaml persistence-change
schemaVersion: 1
id: 2026-11-20-memory-write-uncertainty
baseline: false
changes:
  - root: "event:memory/write"
    previous: "2026-11-20-consumer-memory-evolution"
    after: "55711b7838cc1c58bede5914495f4c72f9e70c1c62d5ef1d76208d05fb938c76"
    decision: same-version
```

<a id="compatibility"></a>
## Compatibility

The optional outcome field extends memory/write without changing the Session header version. Existing events retain their queued acceptance/refusal interpretation. New readers render unknown as uncertain and never infer refusal or confirmed storage. Older readers may show refusal from queued=false; they do not claim success.

<a id="verification"></a>
## Verification

Native write failure tests assert one submission and a turn-attributed unknown write event. Recall chip tests distinguish unknown, refused and accepted outcomes.

<a id="dev-note"></a>
## Dev Note

None.
