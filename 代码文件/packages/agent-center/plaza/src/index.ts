import { staticReview } from './static-review.ts'
import { PlazaError } from './error.ts'
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto'
import { Service } from '@deepseek-ai/cordis'
import type { Domain } from '@deepseek-ai/dsh-storage-domain'
import type { CapabilityDiff, PlazaEntry, PlazaEntryId, PlazaReport, PlazaReportId, PlazaDraft, PlazaDraftId, PlazaReview, PlazaReviewId, PlazaSupportVerification, PlazaTrial } from './types.ts'
import type {} from '@deepseek-ai/dsh-agent-preset-registry'
import type {} from '@deepseek-ai/dsh-execution-records'
import { plazaDomain } from './domain.ts'
export type * from './types.ts'
declare module '@deepseek-ai/cordis' { interface Context { agentPlaza: AgentPlaza } }
/** Owner-scoped publication reviews, immutable catalog entries and private installations. */
export default class AgentPlaza extends Service {
  static inject = ['storageDomain']
  private domain!: Domain<typeof plazaDomain>
  private readonly consentKey = randomBytes(32)
  private pending: Promise<unknown> = Promise.resolve()
  private closing = false
  constructor(ctx: import('@deepseek-ai/cordis').Context) { super(ctx, 'agentPlaza') }
  protected async [Service.init](): Promise<void> { this.domain = await this.ctx.storageDomain.open(plazaDomain); this.ctx.effect(() => async () => { this.closing = true; await this.pending; await this.domain.close() }) }
  private mutate<T>(operation: () => Promise<T>): Promise<T> {
    if (this.closing) return Promise.reject(new PlazaError('Agent plaza is closing', 'PLAZA_UNAVAILABLE'))
    const pending = this.pending.then(operation)
    this.pending = pending.catch(() => undefined)
    return pending
  }
  /** Read owner-only publication drafts and safety reports.
   * @returns Review queues including settled decisions.
   */
  async governance(): Promise<{ drafts: readonly PlazaDraft[]; reports: readonly PlazaReport[] }> { return { drafts: [...this.domain.table('drafts').entries()].map(([, row]) => row), reports: [...this.domain.table('reports').entries()].map(([, row]) => row) } }
  /** Find active catalog entries; withdrawn and incomplete publications are omitted.
   * @param query - Words matched against name, task and summary.
   * @param category - Optional exact task category.
   * @returns Matching entries and their ranking basis.
   */
  async search(query: string, category?: string): Promise<{ entries: readonly PlazaEntry[]; rankingBasis: string }> {
    const normalized = query.trim().toLocaleLowerCase()
    const candidates = [...this.domain.table('entries').entries()].map(([, entry]) => entry).filter(entry => !this.deprecated(entry) && (!normalized || `${entry.name} ${entry.task} ${entry.summary}`.toLocaleLowerCase().includes(normalized)) && (!category || entry.task === category))
    const ranked = await Promise.all(candidates.map(async entry => { const enriched = await this.withEvidence(entry); return { entry: enriched, score: this.evidenceScore(enriched) } }))
    ranked.sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name))
    return { entries: ranked.map(row => row.entry), rankingBasis: 'Verified exact-version execution evidence: completed runs, no-retry completions and 30-day retention; installation count is excluded' }
  }
  private async withEvidence(entry: PlazaEntry): Promise<PlazaEntry> { return { ...entry, evidence: await this.executionEvidence(entry) } }
  private evidenceScore(entry: PlazaEntry): number { const evidence = entry.evidence ?? { completedRuns: 0, noRetryCompletions: 0, retained30d: 0, failedRuns: 0 }; return evidence.noRetryCompletions * 1000 + evidence.retained30d * 10 + evidence.completedRuns }
  private async executionEvidence(entry: PlazaEntry): Promise<import('./types.ts').PlazaEvidence> {
    const installation = this.domain.table('installations').get(entry.id)
    const records = this.ctx.get('executionRecords')
    if (installation === undefined || records === undefined) return { completedRuns: 0, noRetryCompletions: 0, retained30d: 0, failedRuns: 0 }
    const rows: import('@deepseek-ai/dsh-execution-records/types').ExecutionRecord[] = []
    let cursor: import('@deepseek-ai/dsh-execution-records/types').ExecutionRecordId | undefined
    do {
      const page = await records.list({ agentId: installation.presetId, limit: 100, ...(cursor === undefined ? {} : { cursor }) })
      rows.push(...page.records.filter(record => record.versionId === installation.version))
      cursor = page.nextCursor
    } while (cursor !== undefined && rows.length < 10_000)
    const roots = rows.filter(record => record.supersedes === undefined)
    const noRetryCompletions = roots.filter(record => record.outcome === 'confirmed' || record.outcome === 'unverified').length
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
    return { completedRuns: rows.filter(record => record.outcome === 'confirmed' || record.outcome === 'unverified').length, noRetryCompletions, retained30d: rows.filter(record => record.endedAt >= cutoff && (record.outcome === 'confirmed' || record.outcome === 'unverified')).length, failedRuns: rows.filter(record => record.outcome === 'failed').length }
  }
  private deprecated(entry: PlazaEntry): boolean { return entry.deprecated || ((entry.id.startsWith('draft:') || entry.id.startsWith('draft-')) && this.domain.table('drafts').get(entry.id.slice(6) as PlazaDraftId)?.state !== 'approved') || [...this.domain.table('statuses').entries()].some(([, row]) => row.entryId === entry.id) }
  private verifySupportContact(contact: string): PlazaSupportVerification {
    const value = contact.trim(); const checkedAt = Date.now()
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value)) return { status: 'verified', method: 'email', checkedAt }
    try { const url = new URL(value); if (url.protocol === 'https:') return { status: 'verified', method: 'https', checkedAt } } catch { /* local handles are accepted as declared support identities */ }
    if (/^[\w.-]{2,64}$/u.test(value)) return { status: 'verified', method: 'handle', checkedAt }
    return { status: 'unverified', method: 'invalid', checkedAt }
  }
  private async runTrial(task: string, sourcePresetId: string, supplied: PlazaTrial | undefined): Promise<PlazaTrial> {
    if (supplied !== undefined && (supplied.category.trim() !== task.trim() || !supplied.passed)) throw new PlazaError('Isolated sandbox trial must pass for the declared task', 'PLAZA_TRIAL_FAILED')
    const runner = this.ctx.get('plazaTrialRunner')
    if (runner === undefined) throw new PlazaError('No isolated sandbox trial runner is available; publication is closed', 'PLAZA_TRIAL_FAILED')
    try {
      const result = await runner.run({ task: task.trim(), sourcePresetId, timeoutMs: 30_000 })
      if (result.category.trim() !== task.trim() || !result.passed || !result.evidence.trim()) throw new PlazaError('Isolated sandbox trial failed', 'PLAZA_TRIAL_FAILED')
      return result
    } catch (error) {
      if (error instanceof PlazaError) throw error
      throw new PlazaError(`Isolated sandbox trial failed: ${error instanceof Error ? error.message : String(error)}`, 'PLAZA_TRIAL_FAILED')
    }
  }
  /** Read one retained catalog entry, including withdrawal state.
   * @param entryId - Immutable catalog identity.
   * @returns Entry metadata, or undefined when absent.
   */
  async detail(entryId: PlazaEntryId): Promise<PlazaEntry | undefined> { const entry = this.domain.table('entries').get(entryId); return entry === undefined ? undefined : { ...(await this.withEvidence(entry)), deprecated: this.deprecated(entry) } }
  private installedAncestor(entry: PlazaEntry): import('./types.ts').PlazaInstallation | undefined {
    let current: PlazaEntry | undefined = entry
    const seen = new Set<PlazaEntryId>()
    while (current !== undefined && !seen.has(current.id)) {
      seen.add(current.id)
      const installed = this.domain.table('installations').get(current.id)
      if (installed !== undefined) return installed
      current = current.previousEntryId === undefined ? undefined : this.domain.table('entries').get(current.previousEntryId)
    }
    return undefined
  }
  /** Read an immutable publication lineage, newest first.
   * @param entryId - Current publication identity.
   * @returns Retained versions, including withdrawn predecessors.
   */
  async versions(entryId: PlazaEntryId): Promise<readonly PlazaEntry[]> {
    const rows: PlazaEntry[] = []
    let current = await this.detail(entryId)
    while (current !== undefined && !rows.some(row => row.id === current!.id)) {
      rows.push(current)
      current = current.previousEntryId === undefined ? undefined : await this.detail(current.previousEntryId)
    }
    return rows
  }
  private confirmation(entry: PlazaEntry): string {
    return createHmac('sha256', this.consentKey).update(JSON.stringify([entry, this.installedAncestor(entry) ?? null])).digest('hex')
  }
  /** Inspect the difference against server-owned installed grants without changing them.
   * @param entryId - Catalog identity.
   * @param version - Exact reviewed version.
   * @param _existingTools - Legacy client claims, ignored.
   * @param _existingMemory - Legacy client claims, ignored.
   * @returns Capability differences and a confirmation bound to current state.
   */
  async install(entryId: PlazaEntryId, version: string, _existingTools: readonly string[] = [], _existingMemory: string = ''): Promise<{ diff: CapabilityDiff; confirmation: string }> {
    const entry = this.domain.table('entries').get(entryId)
    if (entry === undefined || entry.version !== version || this.deprecated(entry)) throw new PlazaError('Entry version is unavailable', 'PLAZA_UNAVAILABLE')
    const installed = this.installedAncestor(entry)
    const addedTools = entry.tools.filter(tool => !installed?.tools.includes(tool))
    const removedTools = (installed?.tools ?? []).filter(tool => !entry.tools.includes(tool))
    const memoryExpanded = entry.memoryGrants === undefined
      ? entry.memory !== installed?.memory && entry.memory !== 'none'
      : entry.memoryGrants.read.some(scope => !installed?.memoryGrants?.read.includes(scope)) || entry.memoryGrants.write.some(scope => !installed?.memoryGrants?.write.includes(scope)) || (entry.memoryGrants.automaticWrite && installed?.memoryGrants?.automaticWrite !== true)
    return { diff: { addedTools, removedTools, memoryExpanded, requiresConfirmation: addedTools.length > 0 || memoryExpanded }, confirmation: this.confirmation(entry) }
  }
  /** Install a private pinned copy after validating the inspected capability state.
   * @param entryId - Catalog identity.
   * @param version - Exact inspected version.
   * @param confirmation - State token returned by install.
   * @returns The private preset identity after durable installation.
   */
  confirmInstall(entryId: PlazaEntryId, version: string, confirmation?: string): Promise<{ installed: boolean; presetId: string }> { return this.mutate(() => this.confirmInstallCore(entryId, version, confirmation)) }
  private async confirmInstallCore(entryId: PlazaEntryId, version: string, confirmation?: string): Promise<{ installed: boolean; presetId: string }> {
    const entry = this.domain.table('entries').get(entryId)
    if (entry === undefined || entry.version !== version || this.deprecated(entry)) throw new PlazaError('Entry cannot be installed', 'PLAZA_INVALID_REQUEST')
    if (confirmation !== this.confirmation(entry)) throw new PlazaError('Capabilities changed or were not reviewed; inspect the installation diff again', 'PLAZA_CONFIRMATION_REQUIRED')
    if (entry.pluginsYaml === undefined || entry.sourcePresetId === undefined) throw new PlazaError('Entry has no reviewed runnable preset snapshot', 'PLAZA_INVALID_REQUEST')
    if (!staticReview(entry).passed) throw new PlazaError('Publication static review failed', 'PLAZA_STATIC_REVIEW_FAILED')
    await this.runTrial(entry.task, entry.sourcePresetId, entry.trial)
    const presets = this.ctx.get('agentPresets')
    if (presets === undefined) throw new PlazaError('Preset registry is unavailable', 'PLAZA_UNAVAILABLE')
    const presetId = `plaza-${createHash('sha256').update(`${entry.id}:${version}`).digest('hex').slice(0, 24)}`
    await presets.installFork({ id: presetId, name: entry.name, description: entry.summary, versionId: version, sourceId: entry.sourcePresetId, pluginsYaml: entry.pluginsYaml, policies: entry.policies, memoryGrants: entry.memoryGrants ?? { read: [], write: [], automaticWrite: false } })
    await this.domain.table('installations').put(entryId, { entryId, version, presetId, tools: entry.tools, memory: entry.memory, memoryGrants: entry.memoryGrants, installedAt: Date.now() })
    return { installed: true, presetId }
  }
  /** Read feedback backed by exact-version execution records.
   * @param entryId - Publication identity.
   * @returns Retained session-backed feedback, newest first.
   */
  async feedback(entryId: PlazaEntryId): Promise<readonly import('./types.ts').PlazaFeedback[]> {
    return [...this.domain.table('feedback').entries()].map(([, row]) => row).filter(row => row.entryId === entryId).sort((a, b) => b.createdAt - a.createdAt)
  }
  /** Submit one review per execution of this installed publication.
   * @param entryId - Exact publication reviewed.
   * @param recordId - Completed execution evidence.
   * @param rating - Integer rating from one through five.
   * @param comment - User-authored feedback.
   * @param author - Authenticated author identity.
   * @returns Persisted feedback; duplicate evidence is rejected.
   */
  reviewExecution(entryId: PlazaEntryId, recordId: string, rating: number, comment: string, author: string): Promise<import('./types.ts').PlazaFeedback> {
    return this.mutate(async () => {
      if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment.trim() || !author.trim()) throw new PlazaError('Rating, comment and author are required', 'PLAZA_INVALID_REQUEST')
      const installed = this.domain.table('installations').get(entryId)
      const records = this.ctx.get('executionRecords')
      const record = await records?.get(recordId as import('@deepseek-ai/dsh-execution-records').ExecutionRecordId)
      if (installed === undefined || record === undefined || record.agentId !== installed.presetId || record.versionId !== installed.version) throw new PlazaError('Review requires an execution of this installed version', 'PLAZA_INVALID_REQUEST')
      const confirmed = record.outcome === 'confirmed' || (records !== undefined && (await records.list({ agentId: installed.presetId, limit: 100 })).records.some(row => row.sessionId === record.sessionId && row.turn === record.turn && row.outcome === 'confirmed'))
      const id = createHash('sha256').update(JSON.stringify([entryId, record.sessionId, record.turn])).digest('hex')
      if (this.domain.table('feedback').get(id) !== undefined) throw new PlazaError('This execution already has feedback', 'PLAZA_CONFLICT')
      const feedback = { id, entryId, recordId, rating, comment: comment.trim(), author, createdAt: Date.now() }
      await this.domain.table('feedback').put(id, feedback)
      if (confirmed) {
        const current = this.domain.table('entries').get(entryId)
        if (current !== undefined && current.trust !== 'confirmed') await this.domain.table('entries').put(entryId, { ...current, trust: 'confirmed' })
      }
      return feedback
    })
  }
  /** Subscribe to lineage updates without changing installed permissions.
   * @param entryId - Publication to follow.
   * @param enabled - Whether update notifications are wanted.
   * @returns Persisted subscription preference.
   */
  subscribe(entryId: PlazaEntryId, enabled: boolean): Promise<import('./types.ts').PlazaSubscription> {
    return this.mutate(async () => {
      if (this.domain.table('entries').get(entryId) === undefined) throw new PlazaError('Entry not found', 'PLAZA_NOT_FOUND')
      const subscription = { entryId, enabled, updatedAt: Date.now() }
      await this.domain.table('subscriptions').put(entryId, subscription)
      return subscription
    })
  }
  /** List approved successor versions for opted-in publications.
   * @returns Preferences and available updates; none is installed automatically.
   */
  async updates(): Promise<{ subscriptions: readonly import('./types.ts').PlazaSubscription[]; entries: readonly PlazaEntry[] }> {
    const subscriptions = [...this.domain.table('subscriptions').entries()].map(([, row]) => row)
    const followed = new Set(subscriptions.filter(row => row.enabled).map(row => row.entryId))
    const entries: PlazaEntry[] = []
    for (const [, entry] of this.domain.table('entries').entries()) {
      if (this.deprecated(entry) || this.domain.table('installations').get(entry.id) !== undefined) continue
      const ancestors = (await this.versions(entry.id)).slice(1)
      if (ancestors.some(row => followed.has(row.id))) entries.push(entry)
    }
    return { subscriptions, entries }
  }
  /** Retain an owner safety report for a known entry.
   * @param entryId - Catalog identity.
   * @param reason - Nonempty explanation.
   * @returns Open report identity and timestamp.
   */
  report(entryId: PlazaEntryId, reason: string): Promise<PlazaReport> { return this.mutate(() => this.reportCore(entryId, reason)) }
  private async reportCore(entryId: PlazaEntryId, reason: string): Promise<PlazaReport> { if (!reason.trim()) throw new PlazaError('Report reason is required', 'PLAZA_INVALID_REQUEST'); if (this.domain.table('entries').get(entryId) === undefined) throw new PlazaError('Entry not found', 'PLAZA_NOT_FOUND'); const result: PlazaReport = { id: randomUUID() as PlazaReportId, entryId, reason: reason.trim(), createdAt: Date.now(), state: 'open' }; await this.domain.table('reports').put(result.id, result); return result }
  /** Pin a source preset and submit an unpublished review draft.
   * @param draft - Declared metadata and capabilities, verified against the source.
   * @param author - Trusted publishing principal.
   * @returns Pending draft and review; no discovery entry is created.
   */
  publish(draft: Omit<PlazaDraft['entry'], never>, author: string): Promise<{ draft: PlazaDraft; review: PlazaReview }> { return this.mutate(() => this.publishCore(draft, author)) }
  private async publishCore(draft: Omit<PlazaDraft['entry'], never>, author: string): Promise<{ draft: PlazaDraft; review: PlazaReview }> {
    if (!draft.supportContact?.trim() || !author.trim() || !draft.name.trim() || !draft.task.trim() || !draft.summary.trim() || !draft.memory.trim()) throw new PlazaError('Publication draft is incomplete', 'PLAZA_INVALID_REQUEST')
    this.validatePublicationMetadata(draft)
    const supportVerification = this.verifySupportContact(draft.supportContact)
    if (supportVerification.status !== 'verified') throw new PlazaError('Support contact could not be verified', 'PLAZA_INVALID_REQUEST')
    const presets = this.ctx.get('agentPresets')
    if (presets === undefined || draft.sourcePresetId === undefined) throw new PlazaError('Publication requires a source preset', 'PLAZA_INVALID_REQUEST')
    const trial = await this.runTrial(draft.task, draft.sourcePresetId, draft.trial)
    if (draft.previousEntryId !== undefined) {
      const previous = this.domain.table('entries').get(draft.previousEntryId)
      if (previous === undefined || previous.sourcePresetId !== draft.sourcePresetId || previous.version === draft.version) throw new PlazaError('Publication update must reference the same source and a new version', 'PLAZA_INVALID_REQUEST')
    }
    const snapshot = await presets.publicationSnapshot(draft.sourcePresetId)
    if (JSON.stringify([...snapshot.tools].sort()) !== JSON.stringify([...draft.tools].sort())) throw new PlazaError('Declared tools must match the source preset capabilities', 'PLAZA_INVALID_REQUEST')
    const memoryGrants = draft.memoryGrants ?? (draft.memory === 'none' ? { read: [], write: [], automaticWrite: false } : undefined)
    if (memoryGrants === undefined || (memoryGrants.automaticWrite && !memoryGrants.write.includes('workspace'))) throw new PlazaError('Publication requires explicit memory read, write and automatic-write grants', 'PLAZA_INVALID_REQUEST')
    const pinned = { ...draft, contract: draft.contract!, toolGrants: draft.toolGrants!, memoryGrants, supportVerification, trial, trust: 'community' as const, policies: snapshot.policies, pluginsYaml: snapshot.pluginsYaml }
    const draftId = randomUUID() as PlazaDraftId; const reviewId = randomUUID() as PlazaReviewId; const now = Date.now()
    const value: PlazaDraft = { staticReview: staticReview(pinned), id: draftId, entry: pinned, author: author.trim(), createdAt: now, state: 'pending', reviewId }
    const review: PlazaReview = { id: reviewId, kind: 'publication', targetId: draftId, reviewer: null, decision: 'pending', reason: null, createdAt: now, decidedAt: null }
    await this.domain.table('drafts').put(draftId, value); await this.domain.table('reviews').put(reviewId, review)
    return { draft: value, review }
  }
  private validatePublicationMetadata(draft: Omit<PlazaDraft['entry'], never>): void {
    const contract = draft.contract
    if (contract === undefined || !contract.does.trim() || contract.refuses.length === 0 || contract.refuses.some(value => !value.trim()) || !contract.approvalPolicy.trim() || contract.modelRequirements.length === 0 || contract.modelRequirements.some(value => !value.trim())) {
      throw new PlazaError('Publication requires a complete behavior contract', 'PLAZA_INVALID_REQUEST')
    }
    const grants = draft.toolGrants
    if (grants === undefined || grants.length !== draft.tools.length || new Set(grants.map(grant => grant.name)).size !== grants.length || grants.some(grant => !grant.name.trim() || !grant.reason.trim() || grant.filesystem.some(value => !value.trim()) || grant.network.some(value => !value.trim()) || grant.shell.some(value => !value.trim()))) {
      throw new PlazaError('Publication requires complete metadata for every declared tool', 'PLAZA_INVALID_REQUEST')
    }
    const declared = [...draft.tools].sort()
    const supplied = grants.map(grant => grant.name).sort()
    if (JSON.stringify(declared) !== JSON.stringify(supplied)) throw new PlazaError('Tool metadata must match the declared tools', 'PLAZA_INVALID_REQUEST')
  }
  /** Commit publication after its entry and review have persisted; incomplete entries stay hidden.
   * @param draftId - Pending publication identity.
   * @param decision - Approval or rejection.
   * @param reviewer - Trusted reviewing principal.
   * @param reason - Review note; required for rejection.
   * @returns Committed draft, review and optional published entry.
   */
  reviewPublication(draftId: PlazaDraftId, decision: 'approve' | 'reject', reviewer: string, reason: string = ''): Promise<{ draft: PlazaDraft; entry: PlazaEntry | null; review: PlazaReview }> { return this.mutate(() => this.reviewPublicationCore(draftId, decision, reviewer, reason)) }
  private async reviewPublicationCore(draftId: PlazaDraftId, decision: 'approve' | 'reject', reviewer: string, reason: string = ''): Promise<{ draft: PlazaDraft; entry: PlazaEntry | null; review: PlazaReview }> {
    if (!reviewer.trim()) throw new PlazaError('Reviewer is required', 'PLAZA_INVALID_REQUEST')
    if (decision === 'reject' && !reason.trim()) throw new PlazaError('Rejection reason is required', 'PLAZA_INVALID_REQUEST')
    const drafts = this.domain.table('drafts'); const current = drafts.get(draftId); if (current === undefined || current.state !== 'pending') throw new PlazaError('Publication draft is not pending', 'PLAZA_CONFLICT')
    const checked = staticReview(current.entry)
    if (decision === 'approve' && !checked.passed) throw new PlazaError('Publication static review failed; submit a corrected draft', 'PLAZA_STATIC_REVIEW_FAILED')
    if (decision === 'approve' && (current.entry.supportVerification?.status !== 'verified' || current.entry.trial?.passed !== true || current.entry.sourcePresetId === undefined)) throw new PlazaError('Publication support verification or isolated trial failed', 'PLAZA_TRIAL_FAILED')
    if (decision === 'approve') await this.runTrial(current.entry.task, current.entry.sourcePresetId!, current.entry.trial)
    const review = current.reviewId === null ? undefined : this.domain.table('reviews').get(current.reviewId); if (review === undefined) throw new PlazaError('Publication review is missing', 'PLAZA_NOT_FOUND')
    const now = Date.now(); const approved = decision === 'approve'; const nextReview: PlazaReview = { ...review, reviewer: reviewer.trim(), decision: approved ? 'approved' : 'rejected', reason: reason.trim() || null, decidedAt: now }
    const nextDraft: PlazaDraft = { ...current, staticReview: checked, state: approved ? 'approved' : 'rejected' }
    const entry: PlazaEntry | null = approved ? { id: `draft-${draftId}` as PlazaEntryId, ...current.entry, deprecated: false } : null
    // The draft state is the publication commit point; incomplete entries stay undiscoverable.
    if (entry !== null) await this.domain.table('entries').put(entry.id, entry)
    await this.domain.table('reviews').put(review.id, nextReview)
    await drafts.put(draftId, nextDraft)
    return { draft: nextDraft, entry, review: nextReview }
  }
  /** Resolve a safety report; withdrawal blocks new installs while existing forks remain.
   * @param reportId - Open safety report.
   * @param decision - Dismiss the report or withdraw its entry.
   * @param reviewer - Trusted reviewing principal.
   * @param reason - Explanation retained in the decision.
   * @returns Committed report decision and current catalog entry.
   */
  reviewReport(reportId: PlazaReportId, decision: 'dismiss' | 'deprecate', reviewer: string, reason: string = ''): Promise<{ report: PlazaReport; review: PlazaReview; entry: PlazaEntry | null }> { return this.mutate(() => this.reviewReportCore(reportId, decision, reviewer, reason)) }
  private async reviewReportCore(reportId: PlazaReportId, decision: 'dismiss' | 'deprecate', reviewer: string, reason: string = ''): Promise<{ report: PlazaReport; review: PlazaReview; entry: PlazaEntry | null }> {
    if (!reviewer.trim()) throw new PlazaError('Reviewer is required', 'PLAZA_INVALID_REQUEST')
    const reports = this.domain.table('reports'); const report = reports.get(reportId); if (report === undefined || report.state !== 'open') throw new PlazaError('Report is not open', 'PLAZA_CONFLICT')
    const entry = this.domain.table('entries').get(report.entryId); if (entry === undefined) throw new PlazaError('Reported entry is missing', 'PLAZA_NOT_FOUND')
    const now = Date.now(); const review: PlazaReview = { id: randomUUID() as PlazaReviewId, kind: 'report', targetId: reportId, reviewer: reviewer.trim(), decision: decision === 'dismiss' ? 'dismissed' : 'approved', reason: reason.trim() || null, createdAt: now, decidedAt: now }
    const nextReport: PlazaReport = { ...report, state: decision === 'dismiss' ? 'dismissed' : 'reviewed' }
    const nextEntry = decision === 'deprecate' ? await this.unpublishCore(entry.id, reviewer, reason || 'Safety report upheld') : entry
    await this.domain.table('reviews').put(review.id, review)
    await reports.put(reportId, nextReport)
    return { report: nextReport, review, entry: nextEntry }
  }
  /** Append a withdrawal decision without removing installed private copies.
   * @param entryId - Catalog identity.
   * @param reviewer - Trusted reviewing principal.
   * @param reason - Nonempty withdrawal explanation.
   * @returns Retained entry with withdrawal state.
   */
  unpublish(entryId: PlazaEntryId, reviewer: string, reason: string): Promise<PlazaEntry> { return this.mutate(() => this.unpublishCore(entryId, reviewer, reason)) }
  private async unpublishCore(entryId: PlazaEntryId, reviewer: string, reason: string): Promise<PlazaEntry> {
    if (!reviewer.trim() || !reason.trim()) throw new PlazaError('Unpublish reviewer and reason are required', 'PLAZA_INVALID_REQUEST')
    const entry = this.domain.table('entries').get(entryId); if (entry === undefined) throw new PlazaError('Entry not found', 'PLAZA_NOT_FOUND')
    const id = randomUUID(); await this.domain.table('statuses').put(id, { id, entryId, reviewer, reason, createdAt: Date.now(), state: 'deprecated' })
    const downgraded = entry.trust === 'confirmed' || entry.trust === 'verified' ? { ...entry, trust: 'community' as const } : entry
    if (downgraded !== entry) await this.domain.table('entries').put(entryId, downgraded)
    return { ...downgraded, deprecated: true }
  }
}
export { plazaDomain } from './domain.ts'

export { PlazaError } from './error.ts'
