---
description: "Records a persistence type transition and its compatibility acknowledgement."
kind: persistence-change
---

# 2026-11-20-memory-scoped-exclusion

English | [中文](2026-11-20-memory-scoped-exclusion.zh.md)

## Summary

Qualifies a memory exclusion by its provider collection so identical item ids in global and workspace recall remain independent.

## Table of Contents

- [Declaration](#declaration)
- [Compatibility](#compatibility)
- [Verification](#verification)
- [Dev Note](#dev-note)

<a id="declaration"></a>
## Declaration

```yaml persistence-change
schemaVersion: 1
id: 2026-11-20-memory-scoped-exclusion
baseline: false
changes:
  - root: "event:memory/exclusion"
    previous: "2026-11-20-consumer-memory-evolution"
    after: "11c40a5665b4af8ae827ec6f5de507ed4e22a95c7f4efdbfcd2560d8ef3aba76"
    decision: same-version
```

<a id="compatibility"></a>
## Compatibility

The optional scope field preserves legacy events without changing the Session header version. New exclusions include scope; legacy exclusions retain their all-matching-id meaning. Current readers use collection-qualified keys, while older readers may exclude a broader set of matching ids. Neither reader admits extra memory.

<a id="verification"></a>
## Verification

Host tests retain workspace context while excluding the same global id. Client tests keep the workspace exclusion action available after a scoped global exclusion.

<a id="dev-note"></a>
## Dev Note

None.
