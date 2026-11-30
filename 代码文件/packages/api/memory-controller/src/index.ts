/**
 * Host memory Remote owner: exposes the `ctx.memory` seam to the client memory
 * panel over the generated `memory` namespace — browsing, profile reads, and
 * removal.
 *
 * The shared engine serves explicit global and workspace collections. Session
 * reads resolve persisted workspace membership; legacy unscoped calls retain
 * the configured legacy identity.
 *
 * These are panel operations. They read and mutate the engine on a human's
 * behalf and append no session event, because nothing they return reaches a
 * model request; the model's own access is the `memory_*` tools, which do log.
 *
 * The seam's degradation contract carries through: a `list` or `profile` that
 * cannot reach the engine answers `degraded: true` with the empty value rather
 * than failing the page, while `forget` rejects — a removal the engine did not
 * confirm must never read as success.
 * @module @deepseek-ai/dsh-api-memory-controller
 */

import { randomUUID } from 'node:crypto'
import type { MemoryActivityId } from '@deepseek-ai/dsh-memory'
import { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-agent-preset-registry'
import { MemoryError } from '@deepseek-ai/dsh-memory'
import type {} from '@deepseek-ai/dsh-workspace'
import type { MemoryEngine, MemoryScope } from '@deepseek-ai/dsh-memory'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import type {} from '@deepseek-ai/dsh-tool-memory/types'
import type {
  MemorySaveRequest,
  MemorySaveValue,
  MemoryPanelEntry,
  MemoryActivityRequest,
  MemoryActivityValue,
  MemoryForgetRequest,
  MemoryForgetValue,
  MemoryForgetImpactRequest,
  MemoryForgetImpactValue,
  MemoryExportRequest,
  MemoryExportValue,
  MemoryHealthRequest,
  MemoryHealthValue,
  MemoryRetentionRequest,
  MemoryRetentionValue,
  MemoryRetentionSetRequest,
  MemoryListRequest,
  MemoryListValue,
  MemoryMuteRequest,
  MemoryMuteValue,
  MemoryProfileRequest,
  MemoryProfileValue,
  MemoryExcludeRequest,
  MemoryExcludeValue,
  MemoryCorrectRequest,
  MemoryCorrectValue,
  MemoryTimelineRequest,
  MemoryTimelineValue,
} from './types.ts'

export type * from './types.ts'

declare module '@deepseek-ai/cordis' {
  interface Context {
    /** Host memory Remote namespace owner. */
    memoryController: MemoryController
  }
}

/** Host service backing the generated `ctx.remote.memory` namespace. */
export class MemoryController extends TypertRemoteService {
  static inject = ['agents', 'typert']

  /**
   * @param ctx - Host context carrying the Agent registry.
   */
  constructor(ctx: Context) {
    super(ctx, 'memoryController', { namespace: 'memory' })
  }

  /** Save text explicitly supplied by the human to the selected collection.
   * @param request - Target collection and content.
   * @returns Acceptance or an uncertain submission; never retries a write.
   */
  @Remote('save')
  async save(request: MemorySaveRequest): Promise<MemorySaveValue> {
    const { scope } = this.scopeFor(request)
    if (scope === undefined || request.content.trim().length === 0 || request.content.length > 8192) {
      throw new RemoteError('memory/unsupported', 'Memory content must contain between 1 and 8192 characters', { operation: 'save' })
    }
    const activity = this.ctx.get('memoryActivity')
    if (activity === undefined) throw new RemoteError('memory/unsupported', 'Memory activity is unavailable', { operation: 'save' })
    const engine = this.engineFor(undefined, 'save')
    const id = randomUUID() as MemoryActivityId
    await activity.record({ id, scope, sessionId: '', time: Date.now(), operation: 'write', origin: 'manual',
      status: 'unknown', contents: [request.content.trim()],
    })
    let result: MemorySaveValue
    let detail: string | undefined
    try {
      const value = await engine.remember({ scope, sessionId: `manual-${id}`, turn: 0, messages: [{ role: 'user', content: request.content.trim() }] })
      result = { status: value.queued ? 'accepted' : 'failed', ...(value.batchId === undefined ? {} : { batchId: value.batchId }) }
    } catch (error) {
      result = { status: error instanceof MemoryError && error.code !== 'MEMORY_UNAVAILABLE' ? 'failed' : 'unknown' }
      detail = error instanceof Error ? error.message : String(error)
    }
    await activity.record({ id, scope, sessionId: '', time: Date.now(), operation: 'write', origin: 'manual',
      status: result.status, contents: [request.content.trim()], ...(result.batchId === undefined ? {} : { batchId: result.batchId }),
      ...(detail === undefined ? {} : { error: detail }),
    })
    return result
  }

  /** Read collection activity without opening a session.
   * @param request - Collection and maximum number of entries.
   * @returns Persisted operations, newest first.
   */
  @Remote('activity')
  async activity(request: MemoryActivityRequest): Promise<MemoryActivityValue> {
    this.scopeFor(request)
    const reader = this.ctx.get('memoryActivity')
    if (reader === undefined) throw new RemoteError('memory/unsupported', 'Memory activity is unavailable', { operation: 'activity' })
    const limit = request.limit ?? 100
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new RemoteError('memory/unsupported', 'Activity limit must be between 1 and 100', { operation: 'activity' })
    return { entries: await reader.list(request.scope, limit) }
  }

  /** One page of the Session's stored memories, newest first, optionally
substring-filtered. A backend that cannot list rejects
`memory/unsupported`, so the panel hides the library instead of showing an
empty one.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Requested owner-visible records or reports.
   */
  @Remote('list')
  async list(request: MemoryListRequest): Promise<MemoryListValue> {
    const engine = this.engineFor(request.sessionId, 'list')
    try {
      const page = request.cursor === undefined ? (request.page ?? 1) : decodePageCursor(request.cursor)
      if (request.page !== undefined && request.cursor !== undefined) {
        throw new RemoteError('memory/unsupported', 'Specify either page or cursor, not both', { operation: 'list' })
      }
      const result = await engine.list({
        ...this.scopeFor(request),
        ...page === undefined ? {} : { page },
        ...request.query === undefined ? {} : { query: request.query },
        ...request.limit === undefined ? {} : { limit: request.limit },
      })
      const limit = request.limit ?? 50
      const nextCursor = result.total !== undefined && page !== undefined && page * limit < result.total
        ? encodePageCursor(page + 1)
        : undefined
      const value: MemoryListValue = {
        items: result.items,
        total: result.total ?? result.items.length,
        degraded: false,
        canForget: engine.canForget(),
        ...(nextCursor === undefined ? {} : { nextCursor }),
      }
      return value
    } catch (error) {
      degradeOrThrow(error, 'list')
      return { items: [], total: 0, degraded: true, canForget: false }
    }
  }

  /**
   * The Session user's profile sections.
   * @param request - the Session and the sections to include.
   * @returns the sections, or a degraded empty set.
   */
  @Remote('profile')
  async profile(request: MemoryProfileRequest): Promise<MemoryProfileValue> {
    const engine = this.engineFor(request.sessionId, 'profile')
    try {
      const result = await engine.profile(
        { ...this.scopeFor(request), ...(request.refresh === undefined ? {} : { refresh: request.refresh }), ...(request.sections === undefined ? {} : { sections: request.sections }) },
      )
      return { sections: result.sections, degraded: false }
    } catch (error) {
      degradeOrThrow(error, 'profile')
      return { sections: {}, degraded: true }
    }
  }

  /**
   * Remove one memory by id or text selector. Unlike the reads, every failure
   * rejects: a removal the engine did not confirm must never render as a
   * deletion that happened.
   * @param request - the Session and the entry id or text the engine resolves.
   * @returns how many entries were removed.
   */
  @Remote('forget')
  async forget(request: MemoryForgetRequest): Promise<MemoryForgetValue> {
    const engine = this.engineFor(request.sessionId, 'forget')
    try {
      const result = await engine.forget({ target: request.target, ...this.scopeFor(request) })
      if (result.removed === 0) return { removed: 0 }
      const evolution = this.ctx.get('evolutionReports')
      if (evolution === undefined || request.target.trim() === '') return { removed: result.removed }
      const impacted = await evolution.invalidateMemoryEvidence(request.target.trim())
      return { removed: result.removed, ...(impacted.length === 0 ? {} : { impactedProposals: impacted }) }
    } catch (error) {
      degradeOrThrow(error, 'forget')
      throw new RemoteError('memory/unavailable', error.message, { operation: 'forget' })
    }
  }

  /** Preview which evolution proposals cite an exact memory identity.
   * @param request - Owner-authorized memory identity and optional collection.
   * @returns Proposal and report identities that would lose evidence.
   */
  @Remote('forgetImpact')
  async forgetImpact(request: MemoryForgetImpactRequest): Promise<MemoryForgetImpactValue> {
    const target = request.target.trim()
    if (target === '') throw new RemoteError('memory/unsupported', 'A memory identity is required', { operation: 'forgetImpact' })
    this.scopeFor(request)
    const evolution = this.ctx.get('evolutionReports')
    if (evolution === undefined) return { impactedProposals: [] }
    return { impactedProposals: await evolution.memoryImpact(target) }
  }

  /** Export the visible collection in bounded pages for owner download.
   * @param request - Optional session, collection and text filter.
   * @returns A JSON-safe bounded collection snapshot.
   */
  @Remote('export')
  async export(request: MemoryExportRequest): Promise<MemoryExportValue> {
    const engine = this.engineFor(request.sessionId, 'export')
    const scope = this.scopeFor(request)
    const items: MemoryPanelEntry[] = []
    const seen = new Set<string>()
    for (let page = 1; page <= 20; page++) {
      const result = await engine.list({ ...scope, page, limit: 100, ...(request.query === undefined ? {} : { query: request.query }) })
      const before = items.length
      for (const item of result.items) if (!seen.has(item.id)) { seen.add(item.id); items.push(item) }
      if (items.length === before && result.items.length > 0) break
      if (result.total === undefined || items.length >= result.total || result.items.length === 0) break
    }
    return { generatedAt: Date.now(), items }
  }

  /** Record a turn-local exclusion so replay assembles the same prompt.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Recorded turn exclusion without deleting durable memory.
   */
  @Remote('exclude')
  exclude(request: MemoryExcludeRequest): MemoryExcludeValue {
    if (request.turnId.trim() === '' || request.entryId.trim() === '') {
      throw new RemoteError('memory/unsupported', 'turnId and entryId are required', { operation: 'exclude' })
    }
    const agent = this.ctx.agents.get(request.sessionId)
    if (agent === undefined) {
      throw new RemoteError('memory/unavailable', `session "${request.sessionId}" is not live`, { operation: 'exclude' })
    }
    const boundary = this.ctx.agents.turnBoundaryOf(agent.session)
    if (boundary.openTurnStartSeq === null || request.turnId !== String(boundary.lastTurn)) {
      throw new RemoteError('memory/unsupported', 'Only an open turn can exclude a memory', { operation: 'exclude' })
    }
    agent.session.append('memory/exclusion', { turnId: request.turnId, entryId: request.entryId, ...(request.scope === undefined ? {} : { scope: request.scope }) })
    return { excluded: true }
  }

  /** Append a corrected memory version; the original entry is never overwritten.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Appended correction outcome; acceptance does not claim storage.
   */
  @Remote('correct')
  async correct(request: MemoryCorrectRequest): Promise<MemoryCorrectValue> {
    if (request.entryId.trim() === '' || request.content.trim() === '' || request.content.length > 8192) {
      throw new RemoteError('memory/unsupported', 'entryId and content are required', { operation: 'correct' })
    }
    const { scope } = this.scopeFor(request)
    if (scope === undefined) throw new RemoteError('memory/unsupported', 'A memory scope is required for correction', { operation: 'correct' })
    const activity = this.ctx.get('memoryActivity')
    if (activity === undefined) throw new RemoteError('memory/unsupported', 'Memory activity is unavailable', { operation: 'correct' })
    const version = randomUUID()
    const id = randomUUID() as MemoryActivityId
    await activity.record({ id, scope, sessionId: request.sessionId ?? '', time: Date.now(), operation: 'correct', origin: 'manual', status: 'unknown', contents: [request.content.trim()], version, supersedes: request.entryId })
    try {
      const result = await this.engineFor(request.sessionId, 'correct').remember({ scope, sessionId: `correction-${version}`, turn: 0, messages: [{ role: 'user', content: request.content.trim() }] })
      if (!result.queued) throw new RemoteError('memory/unavailable', 'Correction was not accepted', { operation: 'correct' })
      await activity.record({ id, scope, sessionId: request.sessionId ?? '', time: Date.now(), operation: 'correct', origin: 'manual', status: 'accepted', contents: [request.content.trim()], version, supersedes: request.entryId, ...(result.batchId === undefined ? {} : { batchId: result.batchId }) })
      return { version }
    } catch (error) {
      if (error instanceof RemoteError) throw error
      if (error instanceof MemoryError && error.code === 'MEMORY_UNSUPPORTED') {
        throw new RemoteError('memory/unsupported', error.message, { operation: 'correct' })
      }
      await activity.record({ id, scope, sessionId: request.sessionId ?? '', time: Date.now(), operation: 'correct', origin: 'manual', status: 'unknown', contents: [request.content.trim()], version, supersedes: request.entryId, error: error instanceof Error ? error.message : String(error) })
      throw new RemoteError('memory/unavailable', error instanceof Error ? error.message : String(error), { operation: 'correct' })
    }
  }

  /** Read the durable activity history, with optional time window and cursor.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Available activity entries for the explicit scope.
   */
  @Remote('timeline')
  async timeline(request: MemoryTimelineRequest): Promise<MemoryTimelineValue> {
    const reader = this.ctx.get('memoryActivity')
    if (reader === undefined) throw new RemoteError('memory/unsupported', 'Memory activity is unavailable', { operation: 'timeline' })
    const limit = request.limit ?? 50
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new RemoteError('memory/unsupported', 'Timeline limit must be between 1 and 100', { operation: 'timeline' })
    const offset = request.cursor === undefined ? 0 : decodeOffsetCursor(request.cursor)
    const entries = await reader.list(request.scope, 10_000)
    const from = request.window?.from
    const to = request.window?.to
    const filtered = entries.filter(entry => (from === undefined || entry.time >= from) && (to === undefined || entry.time <= to))
    const page = filtered.slice(offset, offset + limit)
    return { entries: page.map(entry => ({
      id: entry.id,
      time: entry.time,
      operation: entry.operation,
      status: entry.status,
      sessionId: entry.sessionId,
      contents: entry.contents,
      ...(entry.origin === undefined ? {} : { origin: entry.origin }),
      ...(entry.version === undefined ? {} : { version: entry.version }),
      ...(entry.supersedes === undefined ? {} : { supersedes: entry.supersedes }),
      ...(entry.batchId === undefined ? {} : { batchId: entry.batchId }),
    })), ...(offset + page.length < filtered.length ? { nextCursor: encodeOffsetCursor(offset + page.length) } : {}) }
  }

  /** Engine reachability for the panel header.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Provider availability and tier-scoped governance counters.
   */
  @Remote('health')
  async health(request: MemoryHealthRequest): Promise<MemoryHealthValue> {
    const result = await this.engineFor(request.sessionId, 'health').health()
    if (!result.reachable) return { reachable: false, ...(result.configured === undefined ? {} : { configured: result.configured }) }
    let count: number | undefined
    try { count = (await this.engineFor(request.sessionId, 'health').list({ ...this.scopeFor(request), limit: 1, page: 1 })).total }
    catch (error) { if (!(error instanceof MemoryError)) throw error }
    return { reachable: true, ...(result.configured === undefined ? {} : { configured: result.configured }), ...(count === undefined ? {} : { count }) }
  }

  /** Read the account-owned retention policy for one explicit collection.
   * @param request - Collection to inspect.
   * @returns Current policy, or null before the owner chooses one.
   */
  @Remote('retention')
  async retention(request: MemoryRetentionRequest): Promise<MemoryRetentionValue> {
    const reader = this.ctx.get('memoryRetention')
    if (reader === undefined) throw new RemoteError('memory/unsupported', 'Memory retention is unavailable', { operation: 'retention' })
    const scope = this.scopeFor(request).scope
    if (scope === undefined) throw new RemoteError('memory/unsupported', 'A memory scope is required', { operation: 'retention' })
    return { policy: await reader.get(scope) }
  }

  /** Set or clear the account-owned retention policy for one collection.
   * @param request - Collection and number of days, or null for indefinite retention.
   * @returns Persisted policy.
   */
  @Remote('setRetention')
  async setRetention(request: MemoryRetentionSetRequest): Promise<MemoryRetentionValue> {
    const reader = this.ctx.get('memoryRetention')
    if (reader === undefined) throw new RemoteError('memory/unsupported', 'Memory retention is unavailable', { operation: 'setRetention' })
    const scope = this.scopeFor(request).scope
    if (scope === undefined) throw new RemoteError('memory/unsupported', 'A memory scope is required', { operation: 'setRetention' })
    try { return { policy: await reader.set(scope, request.retainDays) } }
    catch (error) { throw new RemoteError('memory/unsupported', error instanceof Error ? error.message : String(error), { operation: 'setRetention' }) }
  }

  /**
   * Persist the Session's memory switch across turns and mode changes.
   * @param request - the Session and the state to record.
   * @returns the state now in effect.
   */
  @Remote('mute')
  mute(request: MemoryMuteRequest): MemoryMuteValue {
    const agent = this.ctx.agents.get(request.sessionId)
    if (agent === undefined) {
      throw new RemoteError(
        'memory/unavailable',
        `session "${request.sessionId}" is not live; open it before switching memory`,
        { operation: 'mute' },
      )
    }
    agent.session.append('memory/settings', { enabled: !request.muted })
    return { muted: request.muted }
  }

  /** Validate an explicit workspace or resolve the session's persisted membership. */
  private scopeFor(request: { sessionId?: SessionId; scope?: MemoryScope }): { scope?: MemoryScope } {
    const registry = this.ctx.get('workspaceRegistry')
    if (request.scope?.kind === 'workspace') {
      const workspaceId = request.scope.workspaceId
      if (!registry?.list().some(workspace => workspace.id === workspaceId)) {
        throw new RemoteError('memory/unsupported', 'Workspace memory is unavailable', { operation: 'scope' })
      }
      return { scope: request.scope }
    }
    if (request.scope !== undefined) return { scope: request.scope }
    const workspace = registry?.list().find(item => request.sessionId !== undefined && item.sessionIds.includes(request.sessionId))
    return workspace === undefined ? {} : { scope: { kind: 'workspace', workspaceId: workspace.id } }
  }

  /**
   * The engine serving one Session: its preset's, else the Host's.
   * @param sessionId - the Session the panel is open in.
   * @param operation - the calling operation, carried on the failure.
   * @returns the engine.
   */
  private engineFor(sessionId: SessionId | undefined, operation: string): MemoryEngine {
    const live = sessionId === undefined ? undefined : this.ctx.agents.get(sessionId)
    const scoped = live === undefined ? undefined : this.ctx.get('agentPresets')?.serviceFor(live, 'memory')
    const engine = scoped ?? this.ctx.get('memory')
    if (engine === undefined) {
      throw new RemoteError(
        'memory/unsupported',
        `session "${sessionId}" has no memory engine; configure the shared memory provider`,
        { operation },
      )
    }
    return engine
  }
}

function encodePageCursor(page: number): string { return `page:${String(page)}` }
function decodePageCursor(cursor: string): number {
  const match = /^page:([1-9][0-9]*)$/.exec(cursor)
  if (match === null) throw new RemoteError('memory/unsupported', 'Invalid memory list cursor', { operation: 'list' })
  return Number(match[1])
}
function encodeOffsetCursor(offset: number): string { return `offset:${String(offset)}` }
function decodeOffsetCursor(cursor: string): number {
  const match = /^offset:([0-9]+)$/.exec(cursor)
  if (match === null) throw new RemoteError('memory/unsupported', 'Invalid memory timeline cursor', { operation: 'timeline' })
  return Number(match[1])
}

/**
 * Classify one engine failure for a panel operation. `MEMORY_UNSUPPORTED`
 * becomes `memory/unsupported`; any non-engine failure is a defect and
 * propagates unchanged. Returning means the engine failed in a way the caller
 * may degrade or report as unavailable.
 * @param error - the caught failure.
 * @param operation - the calling operation, carried on the failure.
 */
function degradeOrThrow(error: unknown, operation: string): asserts error is MemoryError {
  if (!(error instanceof MemoryError)) throw error
  if (error.code === 'MEMORY_UNSUPPORTED') {
    throw new RemoteError('memory/unsupported', error.message, { operation })
  }
}

export default MemoryController
