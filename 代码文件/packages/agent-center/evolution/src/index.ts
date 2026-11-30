/** Evidence-based report review and durable, approved preset behavior revisions. */
import { createHash, randomUUID } from 'node:crypto'
import { Service, type Context } from '@deepseek-ai/cordis'
import { EvolutionError } from './error.ts'
import type { Domain } from '@deepseek-ai/dsh-storage-domain'
import type { AgentVersion, ReportId, EvolutionReport, ReportState, ProposalId, VersionId, ShadowEvaluation, ShadowEvaluationInput, ShadowRunner, EvolutionSignals, EvolutionMemoryScope } from './types.ts'
import type { ExecutionRecord } from '@deepseek-ai/dsh-execution-records/types'
import type {} from '@deepseek-ai/dsh-execution-records'
import type {} from '@deepseek-ai/dsh-agent-preset-registry'
import z from '@deepseek-ai/schemastery'
import { HistoricalShadowRunner, type ShadowConfig } from './shadow.ts'
import { generateProposals } from './generate.ts'
import { evolutionDomain } from './domain.ts'
export type * from './types.ts'
export { EvolutionError } from './error.ts'
declare module '@deepseek-ai/cordis' { interface Context { evolutionReports: EvolutionReports; evolutionShadowRunner: ShadowRunner } }
declare module '@deepseek-ai/dsh-session/types' {
  interface SessionEventMap {
    'feedback/record': { readonly text?: string; readonly category?: string }
    'feedback/message-put': { readonly sessionId: string; readonly item: { readonly rating: 'positive' | 'negative'; readonly category?: string } }
  }
}
/** Deployment controls for model generation and historical comparisons. */
export interface Config extends ShadowConfig {
  /** Minimum executions in both observation windows before suggesting rollback review. */
  observationMinimumRecords: number
  /** Failure-rate increase that flags a version for human rollback review. */
  observationRegressionThreshold: number
  /** Compare candidates with recorded requests using the configured model route. */
  historicalShadow: boolean
  /** Poll cadence for explicitly enabled recurring reports. */
  schedulePollMs: number
  /** Generate evidence-linked proposals through the recorded model route. */
  modelProposals: boolean
}
/** Persist review decisions; passing shadow comparisons can publish behavior for future Agents. */
export default class EvolutionReports extends Service {
  static inject = ['storageDomain', 'executionRecords']
  static Config = z.object({
    observationMinimumRecords: z.number().min(1).step(1).default(10),
    observationRegressionThreshold: z.number().min(0).max(1).default(0.1),
    schedulePollMs: z.number().min(1000).max(2147483647).step(1).default(60000),
    modelProposals: z.boolean().default(false), historicalShadow: z.boolean().default(false), maxRecords: z.number().min(1).step(1).default(20),
    maxInputBytes: z.number().min(1).step(1).default(1048576), maxOutputTokens: z.number().min(1).step(1).default(4096),
    timeoutMs: z.number().min(1).max(2147483647).step(1).default(120000),
  })
  private domain!: Domain<typeof evolutionDomain>
  private readonly operations = new Map<ReportId, Promise<unknown>>()
  private readonly lifetime = new AbortController()
  private disposed = false
  private scheduleRun: Promise<void> | undefined
  private scheduleTail: Promise<void> = Promise.resolve()
  constructor(ctx: Context, private readonly config: Config) { super(ctx, 'evolutionReports') }
  protected async [Service.init](): Promise<void> {
    this.domain = await this.ctx.storageDomain.open(evolutionDomain)
    this.ctx.effect(() => async () => {
      this.disposed = true
      this.lifetime.abort()
      await this.scheduleTail
      await Promise.allSettled(this.operations.values())
      await this.domain.close()
    })
    this.ctx.effect(() => {
      const timer = setInterval(() => { void this.runDue(Date.now()).catch(error => this.ctx.logger.error(error)) }, this.config.schedulePollMs)
      timer.unref()
      return () => clearInterval(timer)
    })
  }
  /** Read the visible recurring-report preference for a preset.
   * @param agentId - Preset identity.
   * @returns Retained preference, or null before opt-in.
   */
  async schedule(agentId: string): Promise<import('./types.ts').EvolutionSchedule | null> { return this.domain.table('schedules').get(agentId) ?? null }
  /** Configure an explicit report schedule; enabling never approves proposals.
   * @param request - Preset, cadence, evidence window and minimum new records.
   * @returns Persisted opt-in preference.
   */
  async configureSchedule(request: { agentId: string; enabled: boolean; intervalMs: number; windowMs: number; minimumRecords: number }): Promise<import('./types.ts').EvolutionSchedule> {
    if (this.disposed) throw new EvolutionError('Evolution reports are disposed', 'EVOLUTION_DISPOSED')
    if (!request.agentId.trim() || !Number.isSafeInteger(request.intervalMs) || request.intervalMs < 60000 || !Number.isSafeInteger(request.windowMs) || request.windowMs < 1 || !Number.isSafeInteger(request.minimumRecords) || request.minimumRecords < 1 || request.minimumRecords > Math.min(100, this.config.maxRecords)) throw new EvolutionError('Invalid recurring report bounds', 'EVOLUTION_INVALID_WINDOW')
    return this.queueSchedule(async () => {
    const prior = this.domain.table('schedules').get(request.agentId)
    const schedule = { ...request, nextAt: Date.now() + request.intervalMs, lastAt: prior?.lastAt ?? null, lastReportId: prior?.lastReportId ?? null, failure: null }
    await this.domain.table('schedules').put(request.agentId, schedule)
    return schedule
    })
  }
  /** Generate due opted-in reports once; failures become visible and disable automatic retry.
   * @param now - Current scheduler timestamp.
   * @returns Completion after every due schedule settles.
   */
  runDue(now: number): Promise<void> {
    if (!Number.isSafeInteger(now) || now < 0) return Promise.reject(new EvolutionError('Invalid scheduler timestamp', 'EVOLUTION_INVALID_WINDOW'))
    if (this.scheduleRun !== undefined) return this.scheduleRun
    if (this.disposed) return Promise.resolve()
    const run = this.queueSchedule(() => this.driveSchedules(now))
    this.scheduleRun = run
    void run.finally(() => { if (this.scheduleRun === run) this.scheduleRun = undefined }).catch(() => undefined)
    return run
  }
  private queueSchedule<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.scheduleTail.then(() => {
      if (this.disposed) throw new EvolutionError('Evolution reports are disposed', 'EVOLUTION_DISPOSED')
      return operation()
    })
    this.scheduleTail = result.then(() => undefined, () => undefined)
    return result
  }
  private async driveSchedules(now: number): Promise<void> {
    for (const [, schedule] of this.domain.table('schedules').entries()) {
      if (this.disposed || !schedule.enabled || schedule.nextAt > now) continue
      const claimed = { ...schedule, enabled: false, failure: 'generation-interrupted', nextAt: now + schedule.intervalMs }
      await this.domain.table('schedules').put(schedule.agentId, claimed)
      try {
        const since = Math.max(now - schedule.windowMs, schedule.lastAt === null ? 0 : schedule.lastAt + 1)
        const evidence = await this.ctx.executionRecords.list({ agentId: schedule.agentId, since, limit: schedule.minimumRecords })
        if (evidence.records.filter(record => record.endedAt <= now).length < schedule.minimumRecords) {
          await this.domain.table('schedules').put(schedule.agentId, { ...schedule, nextAt: claimed.nextAt })
          continue
        }
        const report = await this.generate(schedule.agentId, since, now)
        await this.domain.table('schedules').put(schedule.agentId, { ...schedule, nextAt: claimed.nextAt, lastAt: now, lastReportId: report.id, failure: null })
      } catch (error) {
        await this.domain.table('schedules').put(schedule.agentId, { ...claimed, failure: error instanceof EvolutionError ? error.code : 'generation-failed' })
        this.ctx.logger.error(error)
      }
    }
  }
  private mutate<T>(id: ReportId, operation: () => Promise<T>): Promise<T> {
    if (this.disposed) return Promise.reject(new EvolutionError('Evolution reports are disposed', 'EVOLUTION_DISPOSED'))
    if (this.operations.has(id)) return Promise.reject(new EvolutionError('This report already has a pending operation', 'EVOLUTION_BUSY'))
    const pending = Promise.resolve().then(operation).finally(() => { this.operations.delete(id) })
    this.operations.set(id, pending)
    return pending
  }
  /** Read reports for one execution identity.
   * @param agentId - Preset identity.
   * @param state - Optional state filter; omission includes every state.
   * @returns Reports in descending creation order.
   */
  async list(agentId: string, state?: ReportState): Promise<readonly EvolutionReport[]> { return [...this.domain.table('reports').entries()].map(([, report]) => report).filter(report => report.agentId === agentId && (state === undefined || report.state === state)).sort((a, b) => b.createdAt - a.createdAt) }
  /** Resolve a retained report.
   * @param id - Report identity.
   * @returns The report, or undefined when absent.
   */
  async get(id: ReportId): Promise<EvolutionReport | undefined> { return this.domain.table('reports').get(id) }
  /** Generate an evidence-only report from aggregate execution measurements.
   * @param agentId - Preset identity whose records supply evidence.
   * @param since - Inclusive lower timestamp.
   * @param until - Inclusive upper timestamp.
   * @param memoryScope - Authorized memory topology; only aggregate evidence IDs are retained.
   * @returns The persisted report in review, possibly without proposals.
   */
  generate(agentId: string, since: number, until: number, memoryScope: EvolutionMemoryScope = 'none'): Promise<EvolutionReport> {
    const id = randomUUID() as ReportId
    return this.mutate(id, async () => {
      if (!agentId || !Number.isSafeInteger(since) || !Number.isSafeInteger(until) || since < 0 || since > until) throw new EvolutionError('Invalid report window', 'EVOLUTION_INVALID_WINDOW')
      const baseVersionId = this.ctx.get('agentPresets')?.currentVersion(agentId)
      const records = await this.recordsInWindow(agentId, since, until)
      const width = until - since + 1
      const previousUntil = since - 1
      const previousSince = Math.max(0, since - width)
      const previousRecords = previousUntil < previousSince ? [] : await this.recordsInWindow(agentId, previousSince, previousUntil)
      const metrics = this.metrics(records)
      const signals = await this.signals(records)
      const previousMetrics = this.metrics(previousRecords)
      if (this.config.modelProposals && records.length > this.config.maxRecords) throw new EvolutionError('Report evidence exceeds the configured record limit; choose a smaller window', 'EVOLUTION_RECORD_LIMIT')
      const failed = records.filter(record => record.outcome === 'failed')
      const candidates = this.config.modelProposals ? await generateProposals(this.ctx, id, records, this.config, this.lifetime.signal) : failed.length === 0 ? [] : [{
        id: createHash('sha256').update(`${agentId}:${since}:${until}:tool-preference`).digest('hex').slice(0, 24) as ProposalId,
        target: 'tool-preference' as const, before: '按当前工具偏好直接执行', after: '工具失败后先复核失败原因，再决定是否重试',
        evidence: failed.slice(0, 20).map(record => record.id), memoryEvidence: [...new Set(failed.flatMap(record => record.memory?.evidence ?? []))], effect: `覆盖 ${failed.length} 次失败回合`, radius: '当前执行体的工具偏好', confidence: Math.min(0.95, 0.5 + failed.length / 20),
      }]
      const rejected = new Set([...this.domain.table('reports').entries()].flatMap(([, report]) => report.agentId === agentId && report.state === 'rejected' ? report.proposals.map(proposal => this.proposalFingerprint(proposal)) : []))
      const proposals = candidates.filter(proposal => !rejected.has(this.proposalFingerprint(proposal)))
      const memoryEvidence = memoryScope === 'none' ? [] : [...new Set(records.flatMap(record => record.memory?.evidence ?? []))]
      const report: EvolutionReport = { id, agentId, createdAt: Date.now(), since, until, memoryScope, memoryEvidence, idempotenceNote: '仅保留记忆标识与聚合信号，不复制记忆内容；工作区事实不会提升为执行体共享记忆。', signals,
        ...(baseVersionId == null ? {} : { baseVersionId }),
        records: records.map(record => record.id), metrics,
        ...(previousUntil < previousSince ? {} : { previousWindow: { since: previousSince, until: previousUntil, metrics: previousMetrics, failureRateDelta: metrics.total < this.config.observationMinimumRecords || previousMetrics.total < this.config.observationMinimumRecords ? null : metrics.failed / metrics.total - previousMetrics.failed / previousMetrics.total } }),
        proposals, state: 'review', selected: [], reviewer: null, decisionReason: null, shadow: null, versionId: null }
      await this.domain.table('reports').put(report.id, report)
      return report
    })
  }
  private metrics(records: readonly ExecutionRecord[]): import('./types.ts').EvolutionMetrics {
    return { total: records.length, failed: records.filter(row => row.outcome === 'failed').length, unverified: records.filter(row => row.outcome === 'unverified').length, interrupted: records.filter(row => row.outcome === 'interrupted').length, confirmed: records.filter(row => row.outcome === 'confirmed').length, retried: records.filter(row => row.outcome === 'retried').length, abandoned: records.filter(row => row.outcome === 'abandoned').length }
  }
  private async signals(records: readonly ExecutionRecord[]): Promise<EvolutionSignals> {
    const persistence = this.ctx.get('sessionPersistence')
    if (persistence === undefined) return { available: false, correctionCount: 0, negativeMessageFeedback: 0, categories: [], risk: 'low', patterns: [] }
    const categories = new Map<string, number>(); const patternEvidence = new Map<string, Set<ExecutionRecord['id']>>(); let correctionCount = 0; let negativeMessageFeedback = 0
    for (const record of records) {
      try {
        await using source = await persistence.open(record.sessionId, 'read')
        const { events } = await source.read(record.startSeq, record.endSeq + 1, { signal: this.lifetime.signal })
        for (const event of events) {
          if (event.type === 'feedback/record' && event.data.category !== undefined) { correctionCount++; categories.set(event.data.category, (categories.get(event.data.category) ?? 0) + 1); const evidence = patternEvidence.get(`correction:${event.data.category}`) ?? new Set(); evidence.add(record.id); patternEvidence.set(`correction:${event.data.category}`, evidence) }
          if (event.type === 'feedback/message-put' && event.data.item.rating === 'negative') {
            negativeMessageFeedback++
            if (event.data.item.category !== undefined) { categories.set(event.data.item.category, (categories.get(event.data.item.category) ?? 0) + 1); const evidence = patternEvidence.get(`negative:${event.data.item.category}`) ?? new Set(); evidence.add(record.id); patternEvidence.set(`negative:${event.data.item.category}`, evidence) }
          }
        }
      } catch { return { available: false, correctionCount: 0, negativeMessageFeedback: 0, categories: [], risk: 'low', patterns: [] } }
    }
    const high = (categories.get('security-privacy-permission') ?? 0) > 0
    const medium = high || correctionCount + negativeMessageFeedback >= 3 || (categories.get('instruction-following') ?? 0) > 0
    const patterns = [...patternEvidence].map(([key, evidence]) => ({ key, count: evidence.size, evidence: [...evidence] })).filter(pattern => pattern.count >= 2).sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
    return { available: true, correctionCount, negativeMessageFeedback, categories: [...categories].map(([category, count]) => ({ category, count })).sort((a, b) => a.category.localeCompare(b.category)), risk: high ? 'high' : medium ? 'medium' : 'low', patterns }
  }
  private async recordsInWindow(agentId: string, since: number, until: number): Promise<ExecutionRecord[]> {
    const records: ExecutionRecord[] = []
    let cursor: ExecutionRecord['id'] | undefined
    let scanned = 0
    do {
      const page = await this.ctx.executionRecords.list({ agentId, since, limit: 100, ...(cursor === undefined ? {} : { cursor }) })
      scanned += page.records.length
      records.push(...page.records.filter(record => record.endedAt <= until))
      cursor = page.nextCursor
    } while (cursor !== undefined && scanned < 10_000)
    if (cursor !== undefined) throw new EvolutionError('Report window exceeds 10000 records; choose a smaller window', 'EVOLUTION_RECORD_LIMIT')
    return records
  }
  private proposalFingerprint(proposal: import('./types.ts').EvolutionProposal): string {
    return createHash('sha256').update(JSON.stringify([proposal.target, proposal.after.trim(), [...new Set(proposal.evidence)].sort()])).digest('hex')
  }
  /** Edit proposal guidance during review, preserving every prior text and requiring a new shadow gate.
   * @param id - Reviewable report identity.
   * @param proposalId - Proposal to edit without changing its evidence or target.
   * @param after - Complete replacement guidance.
   * @param expected - Text the editor reviewed; stale edits reject.
   * @param editor - Trusted human principal.
   * @returns Updated report and retained edit history.
   */
  editProposal(id: ReportId, proposalId: ProposalId, after: string, expected: string, editor: string): Promise<EvolutionReport> {
    return this.mutate(id, async () => {
      const table = this.domain.table('reports'); const report = table.get(id)
      if (report === undefined) throw new EvolutionError('Report not found', 'EVOLUTION_REPORT_NOT_FOUND')
      if (report.state !== 'review' && report.state !== 'generated') throw new EvolutionError('Only proposals awaiting review can be edited', 'EVOLUTION_INVALID_STATE')
      const proposal = report.proposals.find(row => row.id === proposalId)
      if (proposal === undefined) throw new EvolutionError('Proposal not found', 'EVOLUTION_UNKNOWN_PROPOSAL')
      if (!editor.trim()) throw new EvolutionError('Editor is required', 'EVOLUTION_REVIEWER_REQUIRED')
      if (!after.trim() || Buffer.byteLength(after) > this.config.maxInputBytes || proposal.after !== expected) throw new EvolutionError('Proposal changed or replacement is invalid', 'EVOLUTION_INVALID_STATE')
      const next: EvolutionReport = { ...report, state: 'review', selected: [], reviewer: null, decisionReason: null, shadow: null,
        proposals: report.proposals.map(row => row.id === proposalId ? { ...row, after: after.trim() } : row),
        edits: [...(report.edits ?? []), { proposalId, before: proposal.after, after: after.trim(), editor, time: Date.now() }] }
      await table.put(id, next); return next
    })
  }
  /** Resolve unavailable evidence before review or activation.
   * @param id - Report identity.
   * @returns Record references that no longer resolve to this report's preset.
   */
  async missingEvidence(id: ReportId): Promise<readonly import('@deepseek-ai/dsh-execution-records/types').ExecutionRecordId[]> {
    const report = this.domain.table('reports').get(id)
    if (report === undefined) throw new EvolutionError('Report not found', 'EVOLUTION_REPORT_NOT_FOUND')
    const rows = await Promise.all(report.records.map(async recordId => ({ id: recordId, record: await this.ctx.executionRecords.get(recordId) })))
    return rows.filter(row => row.record === undefined || row.record.agentId !== report.agentId).map(row => row.id)
  }
  /** Find proposals that cite a memory identity without exposing memory content.
   * @param entryId - Exact memory identity.
   * @returns Proposal and report identities that cite the memory.
   */
  async memoryImpact(entryId: string): Promise<readonly { reportId: ReportId; proposalId: ProposalId }[]> {
    const result: { reportId: ReportId; proposalId: ProposalId }[] = []
    for (const [, report] of this.domain.table('reports').entries()) for (const proposal of report.proposals) if (proposal.memoryEvidence?.includes(entryId)) result.push({ reportId: report.id, proposalId: proposal.id })
    return result
  }
  /** Tombstone a deleted memory identity and return affected reports to review.
   * @param entryId - Exact memory identity that was deleted.
   * @returns Proposal and report identities invalidated by the deletion.
   */
  async invalidateMemoryEvidence(entryId: string): Promise<readonly { reportId: ReportId; proposalId: ProposalId }[]> {
    const impact = await this.memoryImpact(entryId)
    if (impact.length === 0) return impact
    await this.domain.table('memory_tombstones').put(entryId, { deletedAt: Date.now() })
    for (const reportId of new Set(impact.map(row => row.reportId))) {
      const report = this.domain.table('reports').get(reportId)
      if (report !== undefined) await this.domain.table('reports').put(reportId, { ...report, state: 'review', selected: [], shadow: null, decisionReason: 'Memory evidence was deleted; review the affected proposals again' })
    }
    return impact
  }
  private async requireEvidence(report: EvolutionReport, proposals: readonly import('./types.ts').EvolutionProposal[]): Promise<void> {
    const required = new Set(proposals.flatMap(proposal => proposal.evidence))
    const missing = await this.missingEvidence(report.id)
    if (missing.some(id => required.has(id))) throw new EvolutionError('Selected proposal evidence was removed or is unavailable', 'EVOLUTION_EVIDENCE_REQUIRED')
    if (proposals.some(proposal => (proposal.memoryEvidence ?? []).some(id => this.domain.table('memory_tombstones').get(id) !== undefined))) throw new EvolutionError('Selected proposal memory evidence was deleted', 'EVOLUTION_EVIDENCE_REQUIRED')
  }
  /** Persist one human review; approval never activates a version by itself.
   * @param id - Reviewable report identity.
   * @param decision - Approve selected proposals or reject the report.
   * @param reviewer - Identity supplied by trusted Host authorization.
   * @param selected - Proposal identities; approval requires at least one.
   * @param reason - Optional approval note; rejection requires a nonempty reason.
   * @returns The committed decision, with any previous shadow result cleared.
   */
  review(id: ReportId, decision: 'approve' | 'reject', reviewer: string, selected: readonly ProposalId[] = [], reason: string = ''): Promise<EvolutionReport> {
    return this.mutate(id, async () => {
      if (!reviewer.trim()) throw new EvolutionError('Reviewer is required', 'EVOLUTION_REVIEWER_REQUIRED')
      const table = this.domain.table('reports')
      const current = table.get(id)
      if (current === undefined) throw new EvolutionError('Report not found', 'EVOLUTION_REPORT_NOT_FOUND')
      if (current.state !== 'review' && current.state !== 'generated') throw new EvolutionError(`Report is not reviewable: ${current.state}`, 'EVOLUTION_INVALID_STATE')
      const selectedSet = new Set(selected)
      if ([...selectedSet].some(proposalId => !current.proposals.some(proposal => proposal.id === proposalId))) throw new EvolutionError('Review selected an unknown proposal', 'EVOLUTION_UNKNOWN_PROPOSAL')
      if (decision === 'reject' && !reason.trim()) throw new EvolutionError('Rejection reason is required', 'EVOLUTION_REJECTION_REASON_REQUIRED')
      if (decision === 'approve' && selectedSet.size === 0) throw new EvolutionError('Approval must select at least one proposal', 'EVOLUTION_SELECTION_REQUIRED')
      if (decision === 'approve') {
        for (const proposal of current.proposals.filter(proposal => selectedSet.has(proposal.id))) {
          if (proposal.evidence.length === 0 || proposal.evidence.some(recordId => !current.records.includes(recordId))) {
            throw new EvolutionError('Selected proposals require evidence from this report', 'EVOLUTION_EVIDENCE_REQUIRED')
          }
        }
      }
      if (decision === 'approve') await this.requireEvidence(current, current.proposals.filter(proposal => selectedSet.has(proposal.id)))
      const next: EvolutionReport = { ...current, state: decision === 'approve' ? 'approved' : 'rejected', selected: decision === 'approve' ? [...selectedSet] : [], reviewer: reviewer.trim(), decisionReason: reason.trim() || null, shadow: null }
      await table.put(id, next)
      return next
    })
  }
  /** Run the explicit shadow gate. The runner receives aggregates and references, never transcript text.
   * @param id - Approved report identity.
   * @returns A committed comparison; failure returns the report to review.
   */
  shadowEvaluate(id: ReportId): Promise<EvolutionReport> {
    return this.mutate(id, async () => {
      const table = this.domain.table('reports')
      const current = table.get(id)
      if (current === undefined) throw new EvolutionError('Report not found', 'EVOLUTION_REPORT_NOT_FOUND')
      if (current.state !== 'approved') throw new EvolutionError(`Report is not approved: ${current.state}`, 'EVOLUTION_INVALID_STATE')
      const selected = current.proposals.filter(proposal => current.selected.includes(proposal.id))
      if (selected.length === 0 || selected.some(proposal => proposal.evidence.length === 0 || proposal.evidence.some(recordId => !current.records.includes(recordId)))) {
        throw new EvolutionError('Selected proposals require evidence from this report', 'EVOLUTION_EVIDENCE_REQUIRED')
      }
      await this.requireEvidence(current, selected)
      const runner = this.ctx.get('evolutionShadowRunner') ?? (this.config.historicalShadow ? new HistoricalShadowRunner(this.ctx, this.config) : undefined)
      const input: ShadowEvaluationInput = { baseVersionId: current.baseVersionId, reportId: current.id, agentId: current.agentId, recordIds: current.records, selected, metrics: current.metrics }
      let shadow: ShadowEvaluation = { passed: false, reason: 'shadow-runtime-unavailable', comparisons: [] }
      if (runner !== undefined) {
        try { shadow = await runner.evaluate(structuredClone(input), this.lifetime.signal) }
        catch (error) {
          this.ctx.logger.error(new EvolutionError('Shadow evaluation failed; the report returns to review', 'EVOLUTION_SHADOW_REQUIRED', { cause: error }))
          shadow = { passed: false, reason: this.disposed ? 'shadow-cancelled' : 'shadow-runner-failed', comparisons: [] }
        }
      }
      // A runner's success flag cannot override missing comparisons or an out-of-radius change.
      const evidence = new Set(selected.flatMap(proposal => proposal.evidence))
      const compared = new Set(shadow.comparisons.map(comparison => comparison.recordId))
      if (shadow.passed && (shadow.comparisons.some(comparison => !comparison.withinRadius || !current.records.includes(comparison.recordId))
        || [...evidence].some(recordId => !compared.has(recordId)))) {
        shadow = { ...shadow, passed: false, reason: 'shadow-evidence-or-radius-failed' }
      }
      if (this.disposed) shadow = { passed: false, reason: 'shadow-cancelled', comparisons: [] }
      const next: EvolutionReport = { ...current, state: shadow.passed ? 'approved' : 'review', shadow }
      await table.put(id, next)
      return next
    })
  }
  /** Publish selected guidance after a passing comparison; retries reuse the report's version id.
   * @param id - Report identity.
   * @returns The effective report and its immutable behavior change record.
   */
  async activate(id: ReportId): Promise<{ report: EvolutionReport; version: AgentVersion }> {
    return this.mutate(id, async () => {
    const reports = this.domain.table('reports')
    const current = reports.get(id)
    if (current === undefined) throw new EvolutionError('Report not found', 'EVOLUTION_REPORT_NOT_FOUND')
    if ((current.state !== 'approved' && current.state !== 'effective') || current.shadow?.passed !== true) throw new EvolutionError('Shadow evaluation must pass before activation', 'EVOLUTION_SHADOW_REQUIRED')
    const presets = this.ctx.get('agentPresets')
    if (presets === undefined) throw new EvolutionError('Durable preset registry is unavailable', 'EVOLUTION_REVISION_UNAVAILABLE')
    const versionId = `report:${id}` as VersionId
    const history = presets.revisionHistory(current.agentId)
    const installed = history?.revisions.find(row => row.id === versionId)
    const previous = installed?.previous ?? current.baseVersionId ?? history?.active ?? presets.currentVersion(current.agentId) ?? 'base'
    const changes = current.proposals.filter(proposal => current.selected.includes(proposal.id))
    if (installed === undefined) {
      await this.requireEvidence(current, changes)
      const previousPolicies = history?.revisions.find(row => row.id === previous)?.policies ?? []
      const replacedTargets = new Set(changes.map(proposal => proposal.target))
      await presets.installRevision(current.agentId, { id: versionId, previous, createdAt: Date.now(), approvedBy: current.reviewer!,
        policies: [...previousPolicies.filter(policy => !replacedTargets.has(policy.target)), ...changes.map(proposal => ({ target: proposal.target, text: proposal.after }))],
      })
    }
    if (presets.currentVersion(current.agentId) !== versionId) throw new EvolutionError('This report version was superseded or rolled back; use the version history to restore it', 'EVOLUTION_INVALID_STATE')
    const version: AgentVersion = { id: versionId, agentId: current.agentId, previous: previous as VersionId,
      reportId: id, createdAt: installed?.createdAt ?? Date.now(), approvedBy: current.reviewer!, changes }
    const agents = this.domain.table('agents')
    const old = agents.get(current.agentId)
    await agents.put(current.agentId, { active: versionId, versions: [...(old?.versions ?? []).filter(row => row.id !== versionId), version] })
    const report: EvolutionReport = { ...current, state: 'effective', versionId }
    await reports.put(id, report)
    return { report, version }
    })
  }
  /** Measure executions of the activated version inside an explicit observation window.
   * @param id - Effective report identity.
   * @param until - Window end in milliseconds, inclusive.
   * @returns Baseline and observed outcomes without inferring task success or changing the active version.
   */
  async observe(id: ReportId, until: number): Promise<import('./types.ts').EvolutionObservation> {
    const report = this.domain.table('reports').get(id)
    if (report === undefined) throw new EvolutionError('Report not found', 'EVOLUTION_REPORT_NOT_FOUND')
    const version = this.domain.table('agents').get(report.agentId)?.versions.find(row => row.id === report.versionId)
    if (report.state !== 'effective' || version === undefined) throw new EvolutionError('Only an activated report has an observation window', 'EVOLUTION_INVALID_STATE')
    if (!Number.isFinite(until) || until < version.createdAt) throw new EvolutionError('Invalid observation window', 'EVOLUTION_INVALID_WINDOW')
    const observedRecords = (await this.recordsInWindow(report.agentId, version.createdAt, until)).filter(row => row.versionId === version.id && row.startedAt >= version.createdAt)
    const baselineUntil = version.createdAt - 1
    const baselineSince = Math.max(0, version.createdAt - (until - version.createdAt + 1))
    const baselineRecords = version.previous === null ? [] : (await this.recordsInWindow(report.agentId, baselineSince, baselineUntil)).filter(row => row.versionId === version.previous && row.startedAt >= baselineSince)
    const observed = { ...this.metrics(observedRecords), confirmed: observedRecords.filter(row => row.outcome === 'confirmed').length }
    const baseline = this.metrics(baselineRecords)
    const active = this.ctx.get('agentPresets')?.currentVersion(report.agentId) === version.id
    const sufficient = observed.total >= this.config.observationMinimumRecords && baseline.total >= this.config.observationMinimumRecords
    const failureRateDelta = sufficient ? observed.failed / observed.total - baseline.failed / baseline.total : null
    const comparison = !active ? 'inactive' : failureRateDelta === null ? 'insufficient' : failureRateDelta > 0 && failureRateDelta >= this.config.observationRegressionThreshold ? 'rollback-review' : 'no-regression'
    return { versionId: version.id, previousVersionId: version.previous, since: version.createdAt, until, baselineSince, baselineUntil, baseline, observed, failureRateDelta, active, comparison,
      minimumRecords: this.config.observationMinimumRecords, regressionThreshold: this.config.observationRegressionThreshold }
  }

  /** Restore retained behavior through the registry's atomic active-version pointer.
   * @param agentId - Preset identity.
   * @param versionId - Retained version identity.
   * @returns The restored version identity.
   */
  async rollback(agentId: string, versionId: VersionId): Promise<VersionId> {
    const presets = this.ctx.get('agentPresets')
    if (presets === undefined) throw new EvolutionError('Durable preset registry is unavailable', 'EVOLUTION_REVISION_UNAVAILABLE')
    if (!presets.revisionHistory(agentId)?.revisions.some(version => version.id === versionId)) throw new EvolutionError('Version not found', 'EVOLUTION_VERSION_NOT_FOUND')
    await presets.activateRevision(agentId, versionId)
    return versionId
  }
  /** Read the retained audit pointer; this does not establish which preset is running.
   * @param agentId - Preset identity.
   * @returns Stored audit version, or null when absent.
   */
  async activeVersion(agentId: string): Promise<VersionId | null> { return (this.ctx.get('agentPresets')?.revisionHistory(agentId)?.active as VersionId | undefined) ?? null }
}
export { evolutionDomain } from './domain.ts'
