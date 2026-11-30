---
description: "Execution evidence and agent lifecycle services."
kind: "package-group"
---

# agent-center/ — execution evidence

English | [中文](README.zh.md)

## Summary

This group owns execution measurements used by the Agent center.

## Packages

| Package | Responsibility |
|---|---|
| [records](records/README.md) | Persistent per-turn measurements with session references |
| [evolution](evolution/README.md) | Evidence-backed proposals, shadow gates, and retained agent versions |
| [plaza](plaza/README.md) | Governed discovery, publication, reporting, and deprecation of agent entries |

## Related documentation

- [Session subsystem](../../docs/subsystems/session.md): committed events and projection ownership.
- [Storage subsystem](../../docs/subsystems/storage.md): schema validation and write durability.
