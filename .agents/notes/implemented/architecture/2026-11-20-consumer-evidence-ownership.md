# Agent Note: Consumer evidence and approved behavior ownership

Status: implemented

English | [中文](2026-11-20-consumer-evidence-ownership.zh.md)

## Problem

A completed model turn does not establish task success. A mutable preset or knowledge item cannot explain which behavior or source version produced an earlier result. Delayed memory operations can settle after the conversation advances, making a session-wide latest value misleading beside historical answers.

## Decision

Execution records retain measured outcomes and Session coordinates; human confirmation appends a successor. The preset registry owns immutable behavior revisions and the active pointer. Reports pin their baseline before asynchronous generation, retain model audit requests separately, and require evidence-covered shadow comparisons before activation. Running Agents retain their mounted revision. Post-activation observation reports measured outcomes without automatic rollback or causal claims.

Knowledge versions and reviewed plaza publications are immutable. Promotion copies a pinned source only after the destination maintainer approves. Installation copies reviewed behavior into a private fork, and authorization confirmation is bound to server-owned state. Knowledge sharing independently checks audience and purpose; revocation preserves version identities and reports distinct reader/version references that lose access after overlapping grants are considered.

Memory events capture their originating turn before awaiting a provider. Conversation definitions publish facts under their own registered kind and subscribe to that turn's data. Legacy unlocated events remain in the panel rather than being assigned to an answer by their completion time.

## Alternatives considered

**Treat normal model completion as success.** This would inflate improvement metrics when users abandon or retry an apparently completed task. Unverified remains a separate outcome.

**Mutate the live preset or overwrite knowledge.** Existing sessions and citations would become impossible to explain. Immutable versions cost storage but preserve exact behavior and content.

**Use only a client confirmation flag.** Direct requests could bypass the reviewed capability or audience state. Server-issued confirmations bind the request fields and retained authorization state.

**Render the session's latest memory projection under every answer.** It is convenient for a current-state panel but attributes later operations to earlier turns. Turn-local event ownership prevents this error without rescanning history during rendering.

## Consequences

Reviews, citations and installed forks retain more history. Services must drain writes before closing their storage domains. Shadow comparison currently evaluates the first recorded response without executing tools, so it does not establish full task equivalence. Team directory resolution and external provider governance remain separate work. The existing [memory integration proposal](../../proposed/feature/2026-11-13-memorybear-integration-plan.md) retains its scope and protocol decisions; this note does not supersede them.
