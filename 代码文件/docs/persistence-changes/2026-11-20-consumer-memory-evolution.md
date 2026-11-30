---
description: "Records a persistence type transition and its compatibility acknowledgement."
kind: persistence-change
---

# 2026-11-20-consumer-memory-evolution

English | [中文](2026-11-20-consumer-memory-evolution.zh.md)

## Summary

Adds recorded memory exclusions, knowledge citations and evolution model audit events. Memory recall, write and capability events can identify their originating turn.

## Table of Contents

- [Declaration](#declaration)
- [Compatibility](#compatibility)
- [Verification](#verification)
- [Dev Note](#dev-note)

<a id="declaration"></a>
## Declaration

```yaml persistence-change
schemaVersion: 1
id: 2026-11-20-consumer-memory-evolution
baseline: false
changes:
  - root: "event:evolution/proposal-request"
    previous: null
    after: "750307b934ad8f244d7e4129d1fd3803306fc6656624d782e7ed3569684a8c97"
    decision: same-version
  - root: "event:evolution/proposal-result"
    previous: null
    after: "21f2ec4569832563856cfa9c71941631370e35021665c0dee4dfb84b777338d7"
    decision: same-version
  - root: "event:evolution/shadow-request"
    previous: null
    after: "891c855405b30975da18d6405eedc26990b017492dee290edb3bf1af74175705"
    decision: same-version
  - root: "event:evolution/shadow-result"
    previous: null
    after: "2ab39f64831a5f0560b98faf7817f4598a160af3a24e7ce19768b72b4e60a2b6"
    decision: same-version
  - root: "event:knowledge/citation"
    previous: null
    after: "5f8c91eb5bd757cf4d77807f70307b207080e21bb61df975d1529dcd01a2ee59"
    decision: same-version
  - root: "event:memory/capability"
    previous: "2026-11-18-scoped-memory-policy"
    after: "5f100d174e7c3b02f2cc43ed36770c105e46adec73741fca2258f2e8b2cb0819"
    decision: same-version
  - root: "event:memory/exclusion"
    previous: null
    after: "0528266a28c8f06464eb9c4e1221f23a5486bd04d50d859b1ca37b2e04020b9f"
    decision: same-version
  - root: "event:memory/recall"
    previous: "2026-11-18-scoped-memory-policy"
    after: "5b966086c9ddc58e7456aee843f30f35f0fe610d765e6ace86de11206d692a27"
    decision: same-version
  - root: "event:memory/write"
    previous: "2026-11-18-scoped-memory-policy"
    after: "29110044e6eb2a73b81077cff792d8e8455ae0ed75a6e8fa9ef2b8e42c1544d1"
    decision: same-version
```

<a id="compatibility"></a>
## Compatibility

The six new events use distinct discriminators. Current readers read older logs; earlier readers reject unknown required event types. Optional turn fields preserve compatibility with existing memory events. Capability events optionally capture the sampled mute policy. Legacy events without a turn remain in the memory panel and are not assigned to a historical answer by guesswork. The Session header version is unchanged. Evolution audit requests use separate Sessions.

<a id="verification"></a>
## Verification

Focused feature tests cover proposal audit and historical shadow requests. Memory turn-isolation tests cover two turns, multiple batches and a write that settles after the next turn starts. Existing autosave and memory tool tests pass.

<a id="dev-note"></a>
## Dev Note

None.
