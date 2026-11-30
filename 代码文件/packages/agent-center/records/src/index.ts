/** Persist one execution measurement per live preset-driven turn. */
import { createHash, randomUUID } from 'node:crypto'
import { Context, Service } from '@deepseek-ai/cordis'
import type { Domain } from '@deepseek-ai/dsh-storage-domain'
import type {} from '@deepseek-ai/dsh-agent-preset-registry'
import type {} from '@deepseek-ai/dsh-session'
import type {} from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-session-projection'
import { RecordError } from './error.ts'
import { executionDomain } from './domain.ts'
import { measurementProjection } from './projection.ts'
import type { ExecutionAggregate, ExecutionOutcome, ExecutionProvenance, ExecutionRecord, ExecutionRecordId, RecordPage, RecordQuery } from './types.ts'
export type * from './types.ts'

declare module '@deepseek-ai/cordis' {
  interface Context { executionRecords: ExecutionRecords }
}
/** Serialized, append-only execution repository owned by the Host. */
export default class ExecutionRecords extends Service {
  static inject = ['storageDomain', 'sessionProjections', 'agentPresets', 'agents']
  private domain!: Domain<typeof executionDomain>
  private pending: Promise<void> = Promise.resolve()
  private failure: unknown
  private closing = false
  constructor(ctx: Context) { super(ctx, 'executionRecords') }
  protected async [Service.init](): Promise<void> {
    this.domain = await this.ctx.storageDomain.open(executionDomain)
    this.ctx.effect(() => async () => { this.closing = true; await this.pending; await this.domain.close() })
    for (const [id, record] of this.domain.table('records').entries()) {
      const rootId = createHash('sha256').update(JSON.stringify([record.sessionId, record.turn])).digest('hex')
      if (this.domain.table('tombstones').get(rootId) !== undefined) {
        await this.domain.table('locks').delete(id)
        await this.domain.table('records').delete(id)
      }
    }
    const projection = await this.ctx.sessionProjections.register(measurementProjection)
    this.ctx.effect(() => projection.observe((session, event, state) => {
      if (event.type !== 'turn/end') return
      if (state.agentId === null || state.turn !== event.data.turn) return
      const reason = event.data.reason.kind
      const provenance: ExecutionProvenance[] = [{ field: 'identity', seq: state.startSeq, eventType: 'turn/start' }, { field: 'outcome', seq: event.seq, eventType: event.type }]
      for (const sourceEvent of session.snapshotEvents().filter(source => source.seq >= state.startSeq && source.seq <= event.seq)) {
        const field = sourceEvent.type === 'assistant/message' ? 'tokens' : sourceEvent.type === 'tool/call' || sourceEvent.type === 'tool/result' ? 'tools' : sourceEvent.type.startsWith('approval/') ? 'approvals' : sourceEvent.type.startsWith('memory/') ? 'memory' : sourceEvent.type === 'knowledge/citation' ? 'knowledge' : sourceEvent.type === 'deliverables/presented' ? 'deliverables' : sourceEvent.type.startsWith('tool-workflow/agent-') ? 'subagents' : undefined
        if (field !== undefined) provenance.push({ field, seq: sourceEvent.seq, eventType: sourceEvent.type })
      }
      const agent = this.ctx.agents.get(session.id)
      const record: ExecutionRecord = {
        provenance,
        timeline: state.timeline,
        memory: state.memory, deliverables: state.deliverables,
        approvalWaitMs: state.approvalWaitMs + (state.approvalStartedAt === null ? 0 : Math.max(0, event.time - state.approvalStartedAt)),
        approvalRejected: state.approvalRejected,
        versionId: agent === undefined ? null : this.ctx.agentPresets.versionFor(agent.ctx),
        id: createHash('sha256').update(JSON.stringify([session.id, event.data.turn])).digest('hex') as ExecutionRecordId, agentId: state.agentId,
        sessionId: session.id, turn: event.data.turn, startedAt: state.startedAt, endedAt: event.time,
        startSeq: state.startSeq, endSeq: event.seq, reason,
        outcome: reason === 'completed' ? 'unverified' : reason === 'error' || reason === 'blocked' || reason === 'max-tokens' ? 'failed' : 'interrupted',
        trigger: session.header.origin === 'subagent' ? 'subagent' : 'human', inputTokens: state.inputTokens,
        outputTokens: state.outputTokens, toolCalls: state.toolCalls, toolFailures: state.toolFailures,
      }
      this.pending = this.pending.then(async () => {
        const table = this.domain.table('records')
        if (this.domain.table('tombstones').get(record.id) === undefined && table.get(record.id) === undefined) await table.put(record.id, record)
      }).catch(error => { this.failure = new RecordError('RECORD_WRITE_FAILED', 'Execution record persistence failed; reads are unavailable until the repository is reopened', { cause: error }); this.ctx.logger.error(this.failure) })
    }))
  }
  /** Read a stable page after all observed turn closures have persisted.
   * @param query - Explicit operation input.
   * @returns Requested owner-visible records or reports.
   */
  async list(query: RecordQuery): Promise<RecordPage> {
    await this.pending
    if (this.failure !== undefined) throw this.failure
    const limit = query.limit ?? 50
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new RecordError('RECORD_INVALID_QUERY', 'Record limit must be between 1 and 100')
    const all = [...this.domain.table('records').entries()].map(([, value]) => value)
    const superseded = new Set(all.flatMap(record => record.supersedes === undefined ? [] : [record.supersedes]))
    const rows = [...this.domain.table('records').entries()].map(([, value]) => value)
      .filter(row => !superseded.has(row.id) && (query.agentId === undefined || row.agentId === query.agentId)
        && (query.outcome === undefined || row.outcome === query.outcome)
        && (query.trigger === undefined || row.trigger === query.trigger)
        && (query.since === undefined || row.endedAt >= query.since))
      .sort((a, b) => b.endedAt - a.endedAt || b.id.localeCompare(a.id))
    const cursor = query.cursor === undefined ? -1 : rows.findIndex(row => row.id === query.cursor)
    if (query.cursor !== undefined && cursor < 0) throw new RecordError('RECORD_CURSOR_EXPIRED', 'Record cursor is not in the selected result')
    const records = rows.slice(cursor + 1, cursor + 1 + limit)
    const last = records.at(-1)
    return { records, ...(last !== undefined && cursor + 1 + limit < rows.length ? { nextCursor: last.id } : {}) }
  }
  /** Aggregate shared-agent measurements without returning private turn identities.
   * @param agentId - Shared execution body identity.
   * @param since - Optional lower timestamp bound.
   * @returns Privacy-safe totals without session or evidence identifiers.
   */
  async aggregate(agentId: string, since?: number): Promise<ExecutionAggregate> {
    const rows: ExecutionRecord[] = []
    let cursor: ExecutionRecordId | undefined
    do {
      const page = await this.list({ agentId, ...(since === undefined ? {} : { since }), limit: 100, ...(cursor === undefined ? {} : { cursor }) })
      rows.push(...page.records)
      cursor = page.nextCursor
    } while (cursor !== undefined && rows.length < 10_000)
    const outcomes = Object.fromEntries((['unverified', 'failed', 'interrupted', 'confirmed', 'retried', 'abandoned'] as const).map(outcome => [outcome, rows.filter(row => row.outcome === outcome).length])) as Record<ExecutionOutcome, number>
    const inputs = rows.flatMap(row => row.inputTokens === null ? [] : [row.inputTokens])
    const outputs = rows.flatMap(row => row.outputTokens === null ? [] : [row.outputTokens])
    const tools: Record<string, number> = {}
    for (const row of rows) for (const [name, count] of Object.entries(row.toolCalls)) tools[name] = (tools[name] ?? 0) + count
    return {
      agentId,
      total: rows.length,
      outcomes,
      inputTokens: { minimum: inputs.length ? Math.min(...inputs) : null, maximum: inputs.length ? Math.max(...inputs) : null },
      outputTokens: { minimum: outputs.length ? Math.min(...outputs) : null, maximum: outputs.length ? Math.max(...outputs) : null },
      tools,
      toolFailures: rows.reduce((sum, row) => sum + row.toolFailures, 0),
      approvalWaitMs: rows.some(row => row.approvalWaitMs !== null) ? rows.reduce((sum, row) => sum + (row.approvalWaitMs ?? 0), 0) : null,
    }
  }
  /** Read immutable measurements without copying transcript text.
   * @param id - Immutable execution record identity.
   * @returns Retained record or report, with an explicit null for absence.
   */
  async get(id: ExecutionRecordId): Promise<ExecutionRecord | undefined> {
    await this.pending
    if (this.failure !== undefined) throw this.failure
    return this.domain.table('records').get(id)
  }
  /** Read the authoritative lock covering this record's entire successor chain.
   * @param id - Any retained record identity in the chain.
   * @returns Latest deadline and its principal, or null without a lock.
   */
  async retention(id: ExecutionRecordId): Promise<{ until: number; principal: string } | null> {
    await this.pending
    if (this.failure !== undefined) throw this.failure
    const record = this.domain.table('records').get(id)
    if (record === undefined) return null
    const locks = [...this.domain.table('records').entries()].map(([, row]) => row)
      .filter(row => row.sessionId === record.sessionId && row.turn === record.turn)
      .flatMap(row => { const lock = this.domain.table('locks').get(row.id); return lock === undefined ? [] : [lock] })
    return locks.sort((a, b) => b.until - a.until)[0] ?? null
  }
  private mutate<T>(operation: () => Promise<T>): Promise<T> {
    if (this.closing) return Promise.reject(new RecordError('RECORD_INVALID_QUERY', 'Execution repository is closing'))
    const pending = this.pending.then(() => { if (this.failure !== undefined) throw this.failure; return operation() })
    this.pending = pending.then(() => undefined, () => undefined)
    return pending
  }
  /** Append a human-confirmed successor without rewriting original measurements.
   * @param id - Immutable execution record identity.
   * @param outcome - Human-confirmed outcome; measurements remain unchanged.
   * @param principal - Trusted principal responsible for the decision.
   * @returns Immutable successor carrying the human outcome.
   */
  confirm(id: ExecutionRecordId, outcome: 'confirmed' | 'retried' | 'abandoned', principal: string): Promise<ExecutionRecord> {
    return this.mutate(async () => {
      const table = this.domain.table('records'); const current = table.get(id)
      if (current === undefined || !principal.trim()) throw new RecordError('RECORD_INVALID_QUERY', 'Record and confirming principal are required')
      if ([...table.entries()].some(([, row]) => row.supersedes === id)) throw new RecordError('RECORD_INVALID_QUERY', 'Record already has a successor; refresh before confirming')
      const record: ExecutionRecord = { ...current, id: randomUUID() as ExecutionRecordId, supersedes: id, outcome, confirmedBy: principal }
      await table.put(record.id, record)
      return record
    })
  }
  /** Retain an execution through a declared deadline; locks can only be extended.
   * @param id - Immutable execution record identity.
   * @param until - Future retention deadline in milliseconds.
   * @param principal - Trusted principal responsible for the decision.
   */
  retain(id: ExecutionRecordId, until: number, principal: string): Promise<void> {
    return this.mutate(async () => {
      if (!Number.isFinite(until) || until <= Date.now() || !principal.trim() || this.domain.table('records').get(id) === undefined) throw new RecordError('RECORD_INVALID_QUERY', 'Retention requires a record, principal and future deadline')
      const table = this.domain.table('locks'); const current = table.get(id)
      await table.put(id, { until: Math.max(until, current?.until ?? 0), principal })
    })
  }
  /** Remove measurements for one complete successor chain, retaining a deletion marker keyed by the session-turn hash.
   * @param id - Immutable execution record identity.
   */
  remove(id: ExecutionRecordId): Promise<void> {
    return this.mutate(async () => {
      const table = this.domain.table('records'); const current = table.get(id)
      if (current === undefined) return
      const rows = [...table.entries()].map(([, row]) => row).filter(row => row.sessionId === current.sessionId && row.turn === current.turn)
      if (rows.some(row => (this.domain.table('locks').get(row.id)?.until ?? 0) > Date.now())) throw new RecordError('RECORD_INVALID_QUERY', 'Record is protected by a retention lock')
      const rootId = createHash('sha256').update(JSON.stringify([current.sessionId, current.turn])).digest('hex')
      await this.domain.table('tombstones').put(rootId, { deletedAt: Date.now(), count: 1 })
      try {
        await this.domain.table('locks').deleteMany(rows.map(row => row.id))
        await table.deleteMany(rows.map(row => row.id))
      } catch (error) {
        this.failure = new RecordError('RECORD_WRITE_FAILED', 'Deletion is pending recovery; reopen the repository before reading records', { cause: error })
        throw this.failure
      }
    })
  }
}
