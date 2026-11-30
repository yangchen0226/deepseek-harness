/**
 * Wire types of the generated `memory` Remote namespace: browsing, profile
 * reads, and removal for the client memory panel. Client-safe: no Host imports.
 *
 * These are panel operations, not model-facing ones. The model reaches memory
 * through the `memory_*` tools, which append session events; a human browsing
 * the panel reads the engine directly and leaves no session event, because
 * nothing it does reaches a model request.
 * @module @deepseek-ai/dsh-api-memory-controller/types
 */

import type { MemoryScope, MemoryActivityEntry, MemoryRetentionPolicy } from '@deepseek-ai/dsh-memory'
import type { SessionId } from '@deepseek-ai/dsh-session/types'

/** One stored memory as the panel shows it. */
export interface MemoryPanelEntry {
  /** Engine-assigned identity, used as the removal selector. */
  readonly id: string
  /** The stored text. */
  readonly content: string
  /** The storage category the engine classified it under. */
  readonly kind: string
  /** ISO-8601 creation time, when the engine reports one. */
  readonly createdAt?: string
  /** How many recalls have returned this item, when the engine counts it. */
  readonly hits?: number
}

/** Ask for one page of stored memories. */
export interface MemoryListRequest {
  /** One-based page number; omission selects the first page. */
  readonly page?: number
  /** The Session whose preset supplies the engine. */
  readonly sessionId?: SessionId
  /** Explicit collection for browsing without an open session. */
  readonly scope?: MemoryScope
  /** Substring filter; omitted or empty lists everything. */
  readonly query?: string
  /** Maximum entries to return. */
  readonly limit?: number
  /** Opaque page cursor returned by the preceding page. */
  readonly cursor?: string
}

/** One page of stored memories plus the user's total. */
export interface MemoryListValue {
  /** Entries, newest first. */
  readonly items: readonly MemoryPanelEntry[]
  /** How many the engine holds in total, which can exceed `items.length`. */
  readonly total: number
  /** True when the engine could not answer and the panel must say so. */
  readonly degraded: boolean
  /** True only when the provider explicitly supports removal through `forget`. */
  readonly canForget: boolean
  /** Opaque cursor for the next page, omitted at the end. */
  readonly nextCursor?: string
}

/** Ask for the profile sections to show. */
export interface MemoryProfileRequest {
  /** Explicitly regenerate the remote summary before reading it; omission reads cached data. */
  readonly refresh?: boolean
  /** The Session whose preset supplies the engine. */
  readonly sessionId?: SessionId
  /** Explicit collection for browsing without an open session. */
  readonly scope?: MemoryScope
  /** Sections to include; omitted means every supported section. */
  readonly sections?: readonly ('basic' | 'interests' | 'habits' | 'emotions')[]
}

/** The profile sections the engine holds. */
export interface MemoryProfileValue {
  /** Readable lines keyed by section name. */
  readonly sections: Readonly<Record<string, readonly string[]>>
  /** True when the engine could not answer. */
  readonly degraded: boolean
}

/** Remove one memory by its identity or a text selector. */
export interface MemoryForgetRequest {
  /** The Session whose preset supplies the engine. */
  readonly sessionId?: SessionId
  /** Explicit collection for browsing without an open session. */
  readonly scope?: MemoryScope
  /** An entry id, or text the engine resolves. */
  readonly target: string
}

/** What one removal did. */
export interface MemoryForgetValue {
  /** How many entries the engine removed. */
  readonly removed: number
  /** Evolution proposals whose memory evidence was invalidated by this deletion. */
  readonly impactedProposals?: readonly { readonly reportId: string; readonly proposalId: string }[]
}

/** Preview evolution proposals that cite a memory before removal. */
export interface MemoryForgetImpactRequest {
  /** The exact provider entry identity to inspect. */
  readonly target: string
  /** The Session whose preset supplies the engine. */
  readonly sessionId?: SessionId
  /** Explicit collection for browsing without an open session. */
  readonly scope?: MemoryScope
}

/** Proposals that would lose evidence if the memory is removed. */
export interface MemoryForgetImpactValue {
  readonly impactedProposals: readonly { readonly reportId: string; readonly proposalId: string }[]
}

/** Owner-requested portable export of the provider-visible collection. */
export interface MemoryExportRequest {
  readonly sessionId?: SessionId
  readonly scope?: MemoryScope
  readonly query?: string
}

/** Export is JSON text so the client can download without exposing provider internals. */
export interface MemoryExportValue {
  readonly generatedAt: number
  readonly items: readonly MemoryPanelEntry[]
}

/** Exclude one recalled item from one live turn. */
export interface MemoryExcludeRequest {
  readonly scope?: MemoryScope
  readonly sessionId: SessionId
  readonly turnId: string
  readonly entryId: string
}

/** Whether the exclusion was recorded. */
export interface MemoryExcludeValue {
  readonly excluded: boolean
}

/** Append a corrected version of one memory. */
export interface MemoryCorrectRequest {
  readonly sessionId?: SessionId
  readonly scope?: MemoryScope
  readonly entryId: string
  readonly content: string
}

/** The new immutable version identity. */
export interface MemoryCorrectValue {
  readonly version: string
}

/** A time window for the durable memory timeline, in epoch milliseconds. */
export interface MemoryTimelineWindow {
  readonly from?: number
  readonly to?: number
}

/** One durable memory operation shown in the timeline. */
export interface MemoryTimelineEntry {
  readonly id: string
  readonly time: number
  readonly operation: 'recall' | 'write' | 'correct'
  readonly status: 'completed' | 'accepted' | 'failed' | 'unknown'
  readonly sessionId: string
  readonly origin?: 'automatic' | 'native' | 'manual'
  readonly contents: readonly string[]
  readonly version?: string
  readonly supersedes?: string
  readonly batchId?: string
}

/** Read durable memory activity in chronological UI pages. */
export interface MemoryTimelineRequest {
  readonly scope: MemoryScope
  readonly window?: MemoryTimelineWindow
  readonly cursor?: string
  readonly limit?: number
}

/** Scope-bound memory activity available to the owner interface. */
export interface MemoryTimelineValue {
  readonly entries: readonly MemoryTimelineEntry[]
  readonly nextCursor?: string
}

/** Ask whether one Session's engine is reachable. */
export interface MemoryHealthRequest {
  /** The Session whose preset supplies the engine. */
  readonly sessionId?: SessionId
  /** Explicit collection for browsing without an open session. */
  readonly scope?: MemoryScope
}

/** Turn the Session's memory off or back on for the turn it applies to. */
export interface MemoryMuteRequest {
  /** The Session whose memory to switch. */
  readonly sessionId: SessionId
  /** True to run the turn without recall and without a write. */
  readonly muted: boolean
}

/** The switch as the Session recorded it. */
export interface MemoryMuteValue {
  /** The state now in effect. */
  readonly muted: boolean
}

/** Engine reachability as the panel header shows it. */
export interface MemoryHealthValue {
  readonly configured?: boolean
  readonly count?: number
  /** True when the engine answered. */
  readonly reachable: boolean
}

/** Read the account-owned retention policy for one collection. */
export interface MemoryRetentionRequest { readonly scope: MemoryScope }
/** Persisted retention policy; null means indefinite retention. */
export interface MemoryRetentionValue { readonly policy: MemoryRetentionPolicy | null }
/** Update one collection's retention policy. */
export interface MemoryRetentionSetRequest { readonly scope: MemoryScope; readonly retainDays: number | null }

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    /** The configured engine cannot serve this operation at all. */
    'memory/unsupported': { readonly operation: string }
    /** The engine refused the call or could not be reached. */
    'memory/unavailable': { readonly operation: string }
  }
}

/** Read the collection's durable operation history. */
export interface MemoryActivityRequest {
  readonly scope: MemoryScope
  readonly limit?: number
}

/** Newest operations from persisted activity, including write acceptance. */
export interface MemoryActivityValue {
  readonly entries: readonly MemoryActivityEntry[]
}

/** Explicit human-authored addition to one memory collection. */
export interface MemorySaveRequest {
  readonly scope: MemoryScope
  readonly content: string
}

/** Submission outcome; accepted does not assert indexing. */
export interface MemorySaveValue {
  readonly status: 'accepted' | 'failed' | 'unknown'
  readonly batchId?: string
}
