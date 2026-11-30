/**
 * The memory panel's Session-bound operations and the outcome each view
 * renders. The plugin body builds one {@link MemoryPanelActions} per Session
 * from `ctx.memoryPanel`; views never see the Remote result or the Session id.
 */
import type {
  MemoryCorrectValue,
  MemoryForgetValue,
  MemoryForgetImpactValue,
  MemoryExportValue,
  MemoryHealthValue,
  MemoryListValue,
  MemoryMuteValue,
  MemoryProfileValue,
  MemoryRetentionValue,
} from '@deepseek-ai/dsh-api-memory-controller/types'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import type { MemoryScope } from '@deepseek-ai/dsh-memory'
import type { SessionId } from '@deepseek-ai/dsh-session/types'

/** One panel operation's outcome, already classified for rendering. */
export type PanelOutcome<T> =
  | { readonly kind: 'ok'; readonly value: T }
  /** The Session's engine cannot do this at all; the view hides the control. */
  | { readonly kind: 'unsupported' }
  /** The call failed; the view offers a retry. */
  | { readonly kind: 'failed'; readonly message: string }

/** Profile sections the panel can ask for. */
export type ProfileSection = 'basic' | 'interests' | 'habits' | 'emotions'

/** Session-bound panel operations. */
export interface MemoryPanelActions {
  /** Append a correction and retain the original entry.
   * @param id - Prior entry identity.
   * @param content - Complete corrected text.
   * @returns Accepted version; failed transport leaves submission outcome unknown.
   */
  correct?(id: string, content: string): Promise<PanelOutcome<MemoryCorrectValue>>
  /**
   * Read one page of stored memories.
   * @param request - the optional filter and page size.
   * @returns the classified outcome.
   */
  list(request: { readonly query?: string; readonly limit?: number; readonly page?: number }): Promise<PanelOutcome<MemoryListValue>>
  /**
   * Read profile sections.
   * @returns the classified outcome.
   */
  profile(refresh?: boolean): Promise<PanelOutcome<MemoryProfileValue>>
  /**
   * Remove one stored memory by id.
   * @param id - the entry id.
   * @returns the classified outcome.
   */
  forget(id: string): Promise<PanelOutcome<MemoryForgetValue>>
  forgetImpact?(id: string): Promise<PanelOutcome<MemoryForgetImpactValue>>
  export?(): Promise<PanelOutcome<MemoryExportValue>>
  /**
   * Switch this turn's memory off or on.
   * @param muted - true to run the turn without recall and without a write.
   * @returns the classified outcome.
   */
  mute(muted: boolean): Promise<PanelOutcome<MemoryMuteValue>>
  /**
   * Ask whether the collection's engine is reachable.
   * @returns the classified outcome; `unsupported` means no engine is bound.
   */
  health(): Promise<PanelOutcome<MemoryHealthValue>>
  retention?(): Promise<PanelOutcome<MemoryRetentionValue>>
  setRetention?(retainDays: number | null): Promise<PanelOutcome<MemoryRetentionValue>>
}

/** The Remote face the actions call, Session id included. */
export interface MemoryPanelRemote {
  correct?(request: { sessionId?: SessionId; scope?: MemoryScope; entryId: string; content: string }): Promise<RemoteResult<MemoryCorrectValue>>
  list(request: { sessionId?: SessionId; scope?: MemoryScope; query?: string; limit?: number; page?: number }): Promise<RemoteResult<MemoryListValue>>
  profile(request: { sessionId?: SessionId; scope?: MemoryScope; refresh?: boolean }): Promise<RemoteResult<MemoryProfileValue>>
  forget(request: { sessionId?: SessionId; scope?: MemoryScope; target: string }): Promise<RemoteResult<MemoryForgetValue>>
  forgetImpact?(request: { sessionId?: SessionId; scope?: MemoryScope; target: string }): Promise<RemoteResult<MemoryForgetImpactValue>>
  export(request: { sessionId?: SessionId; scope?: MemoryScope }): Promise<RemoteResult<MemoryExportValue>>
  mute(request: { sessionId: SessionId; muted: boolean }): Promise<RemoteResult<MemoryMuteValue>>
  health(request: { sessionId?: SessionId; scope?: MemoryScope }): Promise<RemoteResult<MemoryHealthValue>>
  retention?(request: { sessionId?: SessionId; scope?: MemoryScope }): Promise<RemoteResult<MemoryRetentionValue>>
  setRetention?(request: { sessionId?: SessionId; scope?: MemoryScope; retainDays: number | null }): Promise<RemoteResult<MemoryRetentionValue>>
}

/**
 * Bind the panel operations to one Session.
 * @param remote - the memory panel Remote face.
 * @param sessionId - the Session the panel is open in.
 * @returns the bound operations.
 */
export function bindPanelActions(remote: MemoryPanelRemote, sessionId: SessionId): MemoryPanelActions {
  return {
    ...(remote.correct === undefined ? {} : { correct: async (entryId: string, content: string) => classify(await remote.correct!({ sessionId, entryId, content })) }),
    list: async request => classify(await remote.list({ sessionId, ...request })),
    profile: async refresh => classify(await remote.profile({ sessionId, ...(refresh === undefined ? {} : { refresh }) })),
    forget: async id => classify(await remote.forget({ sessionId, target: id })),
    ...(remote.forgetImpact === undefined ? {} : { forgetImpact: async (id: string) => classify(await remote.forgetImpact!({ sessionId, target: id })) }),
    export: async () => classify(await remote.export({ sessionId })),
    mute: async muted => classify(await remote.mute({ sessionId, muted })),
    health: async () => classify(await remote.health({ sessionId })),
    ...(remote.retention === undefined ? {} : { retention: async () => classify(await remote.retention!({ sessionId })) }),
    ...(remote.setRetention === undefined ? {} : { setRetention: async (retainDays: number | null) => classify(await remote.setRetention!({ sessionId, retainDays })) }),
  }
}

/**
 * Classify one Remote result for rendering.
 * @param result - the Remote result.
 * @returns the outcome a view switches on.
 */
export function classify<T>(result: RemoteResult<T>): PanelOutcome<T> {
  if (result.ok) return { kind: 'ok', value: result.value }
  if (result.error.code === 'memory/unsupported') return { kind: 'unsupported' }
  return { kind: 'failed', message: result.error.message }
}

/** Bind manual browsing to a collection without activating a session.
 * @param remote - Memory remote operations.
 * @param scope - Explicit collection.
 * @returns Bound browsing actions.
 */
export function bindScopeActions(remote: MemoryPanelRemote, scope: MemoryScope): MemoryPanelActions {
  return {
    ...(remote.correct === undefined ? {} : { correct: async (entryId: string, content: string) => classify(await remote.correct!({ scope, entryId, content })) }),
    list: async request => classify(await remote.list({ scope, ...request })),
    profile: async refresh => classify(await remote.profile({ scope, ...(refresh === undefined ? {} : { refresh }) })),
    forget: async target => classify(await remote.forget({ scope, target })),
    ...(remote.forgetImpact === undefined ? {} : { forgetImpact: async (target: string) => classify(await remote.forgetImpact!({ scope, target })) }),
    export: async () => classify(await remote.export({ scope })),
    mute: async () => ({ kind: 'unsupported' }),
    health: async () => classify(await remote.health({ scope })),
    ...(remote.retention === undefined ? {} : { retention: async () => classify(await remote.retention!({ scope })) }),
    ...(remote.setRetention === undefined ? {} : { setRetention: async (retainDays: number | null) => classify(await remote.setRetention!({ scope, retainDays })) }),
  }
}
