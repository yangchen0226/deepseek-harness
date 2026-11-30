import type {} from '@deepseek-ai/dsh-api-gateway'
/** Narrow Remote owners for preset browsing and execution evidence. */
import { createHmac, randomBytes } from 'node:crypto'
import { Context } from '@deepseek-ai/cordis'
import { Remote, RemoteError, TypertRemoteService, principalOf } from '@deepseek-ai/dsh-typert-protocol'
import type {} from '@deepseek-ai/dsh-agent-preset-registry'
import type { CenterAgentDetail, CenterAgents } from './types.ts'
import type {} from '@deepseek-ai/dsh-api-remote-access'
import type {} from '@deepseek-ai/dsh-execution-records'
import type { ExecutionAggregate, ExecutionRecord, ExecutionRecordId, RecordPage, RecordQuery } from '@deepseek-ai/dsh-execution-records/types'
import type { EvolutionReport, ReportState } from '@deepseek-ai/dsh-agent-evolution/types'
import { EvolutionError } from '@deepseek-ai/dsh-agent-evolution'
import type {} from '@deepseek-ai/dsh-agent-plaza'
import type { CapabilityDiff, PlazaEntry, PlazaEntryId, PlazaReport, PlazaDraft, PlazaDraftId, PlazaReview } from '@deepseek-ai/dsh-agent-plaza/types'
import type { KnowledgeCollection, KnowledgeCollectionId, KnowledgeItem, KnowledgeItemId, KnowledgeTier, KnowledgePromotionProposal, KnowledgeProposalId, KnowledgeShare, KnowledgeGrantId, KnowledgeIndexJob } from '@deepseek-ai/dsh-knowledge/types'
import type {} from '@deepseek-ai/dsh-knowledge'

declare module '@deepseek-ai/cordis' {
  interface Context { agentCenterController: AgentCenterController; executionRecordController: ExecutionRecordController; evolutionReportController: EvolutionReportController; plazaController: PlazaController; knowledgeController: KnowledgeController; consumerHomeController: ConsumerHomeController }
}
/** Owner-only preset metadata; no private configuration is returned. */
export class AgentCenterController extends TypertRemoteService {
  static inject = ['agentPresets', 'typert']
  constructor(ctx: Context) { super(ctx, 'agentCenterController', { namespace: 'agent' }) }
  /** List installed declarations.
   * @returns Requested owner-visible records or reports.
   */
  @Remote
  async list(): Promise<CenterAgents> {
    if (principalOf(this.ctx.invocation) !== undefined) throw new RemoteError('remote-access/denied', 'Execution evidence belongs to the owner', { action: 'agent/list', reason: 'no-allow' })
    return { agents: await this.ctx.agentPresets.list() }
  }
  /** Read behavior revision history without exposing plugin credentials.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Active version and immutable history metadata without private configuration.
   */
  @Remote
  async versions(request: { agentId: string }): Promise<{ active: string | null; versions: readonly { id: string; previous: string | null; createdAt: number; approvedBy: string }[] }> {
    if (principalOf(this.ctx.invocation) !== undefined) throw new RemoteError('remote-access/denied', 'Agent versions belong to the owner', { action: 'agent/versions', reason: 'no-allow' })
    const history = this.ctx.agentPresets.revisionHistory(request.agentId)
    return { active: this.ctx.agentPresets.currentVersion(request.agentId), versions: history?.revisions.map(({ policies: _policies, ...metadata }) => metadata) ?? [] }
  }
  /** Read public behavior and capability declarations without configuration values.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Public behavior and effective capability declarations.
   */
  @Remote
  async detail(request: { agentId: string }): Promise<CenterAgentDetail> {
    if (principalOf(this.ctx.invocation) !== undefined) throw new RemoteError('remote-access/denied', 'Agent declarations belong to the owner', { action: 'agent/detail', reason: 'no-allow' })
    const row = (await this.ctx.agentPresets.list()).find(agent => agent.id === request.agentId)
    if (row === undefined) throw new RemoteError('agent-preset/not-found', `Unknown agent preset: ${request.agentId}`, { agentPreset: request.agentId, available: (await this.ctx.agentPresets.list()).map(agent => agent.id) })
    const composition = (await this.ctx.agentPresets.compositionInventory()).find(item => item.id === request.agentId)
    const modules = composition?.rows.filter(item => item.enabled === true).map(item => item.moduleName) ?? []
    const records = this.ctx.get('executionRecords')
    let costRange = '未报告'
    if (records !== undefined) {
      const page = await records.list({ agentId: request.agentId, limit: 100 })
      const totals = page.records.flatMap(record => record.inputTokens === null || record.outputTokens === null ? [] : [record.inputTokens + record.outputTokens])
      if (totals.length > 0) {
        const minimum = Math.min(...totals)
        const maximum = Math.max(...totals)
        costRange = minimum === maximum ? `${minimum} tokens` : `${minimum}–${maximum} tokens`
      }
    }
    return {
      id: row.id,
      memoryGrants: this.ctx.agentPresets.memoryGrants(row.id),
      knowledgeCollections: (await this.ctx.get('knowledge')?.agentGrant(row.id))?.collections ?? [],
      contract: { name: row.name ?? row.id, description: row.description ?? '未声明行为契约', modules },
      grants: { tools: await this.ctx.agentPresets.capabilityTools(request.agentId), knowledge: '未声明', memory: '未声明' },
      memoryDeclaration: '此预设没有公开记忆范围声明', approvalPolicy: '遵循宿主审批策略', costRange,
      ...(row.broken === undefined ? {} : { broken: row.broken }),
    }
  }
}
/** Owner-only execution browsing, with privacy checked in the executor. */
export class ExecutionRecordController extends TypertRemoteService {
  static inject = ['executionRecords', 'typert']
  constructor(ctx: Context) { super(ctx, 'executionRecordController', { namespace: 'records' }) }
  /** Read a filtered record page.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Requested owner-visible records or reports.
   */
  @Remote
  async list(request: RecordQuery): Promise<RecordPage> {
    this.requireOwner('records/list')
    return this.ctx.executionRecords.list(request)
  }
  /** Read privacy-safe totals for a shared execution body; no session, turn or evidence identifiers are returned.
   * @param request - Shared agent identity and optional time bound.
   * @returns Aggregated outcomes, token ranges, tools and approval time.
   */
  @Remote
  async aggregate(request: { agentId: string; since?: number; shared: true }): Promise<ExecutionAggregate> {
    if (!request.shared || !request.agentId.trim()) throw new RemoteError('records/invalid-request', 'A shared agent identity is required', {})
    const principal = principalOf(this.ctx.invocation)
    if (principal !== undefined && !['team', 'team-member', 'organization', 'enterprise'].includes(principal.kind)) throw new RemoteError('remote-access/denied', 'Shared execution aggregates require a team principal', { action: 'records/aggregate', reason: 'shared-team-only' })
    return this.ctx.executionRecords.aggregate(request.agentId, request.since)
  }
  /** Resolve a record to its session and turn evidence.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Retained record or report, with an explicit null for absence.
   */
  @Remote
  async get(request: { recordId: ExecutionRecordId }): Promise<{ record: ExecutionRecord | null; retention: { until: number; principal: string } | null; provenance: readonly import('@deepseek-ai/dsh-execution-records/types').ExecutionProvenance[] }> {
    this.requireOwner('records/get')
    const record = await this.ctx.executionRecords.get(request.recordId)
    return { record: record ?? null, retention: await this.ctx.executionRecords.retention(request.recordId), provenance: record?.provenance ?? [] }
  }
  /** Append an outcome confirmation without rewriting measurements.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Immutable successor carrying the human outcome.
   */
  @Remote
  async confirm(request: { recordId: ExecutionRecordId; outcome: 'confirmed' | 'retried' | 'abandoned' }): Promise<{ record: ExecutionRecord }> {
    this.requireOwner('records/confirm'); return { record: await this.ctx.executionRecords.confirm(request.recordId, request.outcome, 'owner') }
  }
  /** Extend a retention lock protecting the complete successor chain.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   */
  @Remote
  async retain(request: { recordId: ExecutionRecordId; until: number }): Promise<void> {
    this.requireOwner('records/retain'); await this.ctx.executionRecords.retain(request.recordId, request.until, 'owner')
  }
  /** Delete unlocked execution measurements while retaining a session-turn deletion marker.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   */
  @Remote
  async remove(request: { recordId: ExecutionRecordId }): Promise<void> {
    this.requireOwner('records/remove'); await this.ctx.executionRecords.remove(request.recordId)
  }
  private requireOwner(action: 'records/list' | 'records/get' | 'records/confirm' | 'records/retain' | 'records/remove'): void {
    if (principalOf(this.ctx.invocation) !== undefined) throw new RemoteError('remote-access/denied', 'Execution evidence belongs to the owner', { action, reason: 'no-allow' })
  }
}
/** Owner-only report review with caller identity derived from the Host invocation. */
export class EvolutionReportController extends TypertRemoteService {
  static inject = ['evolutionReports', 'typert']
  constructor(ctx: Context) { super(ctx, 'evolutionReportController', { namespace: 'reports' }) }
  /** Read the visible recurring-report preference.
   * @param request - Preset identity.
   * @returns Preference or null before opt-in.
   */
  @Remote async schedule(request: { agentId: string }): Promise<import('@deepseek-ai/dsh-agent-evolution/types').EvolutionSchedule | null> { this.requireOwner('reports/schedule'); return this.ctx.evolutionReports.schedule(request.agentId) }
  /** Enable, pause or revise explicit recurring generation.
   * @param request - Preset, cadence, evidence window and minimum new records.
   * @returns Retained schedule; generated reports always require review.
   */
  @Remote async configureSchedule(request: { agentId: string; enabled: boolean; intervalMs: number; windowMs: number; minimumRecords: number }): Promise<import('@deepseek-ai/dsh-agent-evolution/types').EvolutionSchedule> { this.requireOwner('reports/configureSchedule'); return this.reportOperation(() => this.ctx.evolutionReports.configureSchedule(request)) }
  /** Read owner-scoped metadata.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Requested owner-visible records or reports.
   */
  @Remote
  async list(request: { agentId: string; state?: ReportState }): Promise<{ reports: readonly EvolutionReport[] }> {
    this.requireOwner('reports/list')
    return { reports: await this.reportOperation(() => this.ctx.evolutionReports.list(request.agentId, request.state)) }
  }
  /** Resolve retained evidence by identity.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Retained record or report, with an explicit null for absence.
   */
  @Remote
  async get(request: { reportId: string }): Promise<{ report: EvolutionReport | null }> {
    this.requireOwner('reports/get')
    return { report: await this.reportOperation(() => this.ctx.evolutionReports.get(request.reportId as EvolutionReport['id'])) ?? null }
  }
  /** Generate evidence-linked improvement proposals.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Evidence-linked report awaiting review.
   */
  @Remote
  async generate(request: { agentId: string; since: number; until: number; memoryScope?: import('@deepseek-ai/dsh-agent-evolution/types').EvolutionMemoryScope }): Promise<{ report: EvolutionReport }> {
    this.requireOwner('reports/generate')
    return { report: await this.reportOperation(() => this.ctx.evolutionReports.generate(request.agentId, request.since, request.until, request.memoryScope ?? 'none')) }
  }
  /** Inspect evidence removed since this report was generated.
   * @param request - Report identity.
   * @returns Missing record references; affected proposals cannot be approved or activated.
   */
  @Remote async missingEvidence(request: { reportId: string }): Promise<{ records: readonly string[] }> { this.requireOwner('reports/missingEvidence'); return { records: await this.reportOperation(() => this.ctx.evolutionReports.missingEvidence(request.reportId as EvolutionReport['id'])) } }
  /** Save reviewed proposal text without granting approval or changing evidence.
   * @param request - Proposal identity, reviewed text and complete replacement.
   * @returns Reviewable report with an attributed edit history.
   */
  @Remote async editProposal(request: { reportId: string; proposalId: string; after: string; expected: string }): Promise<{ report: EvolutionReport }> {
    this.requireOwner('reports/editProposal')
    return { report: await this.reportOperation(() => this.ctx.evolutionReports.editProposal(request.reportId as EvolutionReport['id'], request.proposalId as EvolutionReport['proposals'][number]['id'], request.after, request.expected, 'owner')) }
  }
  /** Apply a human decision and evaluate selected behavior before activation.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Committed review; approved proposals pass shadow evaluation before activation.
   */
  @Remote
  async review(request: { reportId: string; decision: 'approve' | 'reject'; reviewer?: string; selected?: readonly string[]; reason?: string }): Promise<{ report: EvolutionReport }> {
    this.requireOwner('reports/review')
    // The wire reviewer label cannot override the authenticated owner identity.
    return { report: await this.reportOperation(async () => {
      const reviewed = await this.ctx.evolutionReports.review(request.reportId as EvolutionReport['id'], request.decision, 'owner', (request.selected ?? []) as EvolutionReport['proposals'][number]['id'][], request.reason ?? '')
      if (request.decision === 'reject') return reviewed
      const compared = await this.ctx.evolutionReports.shadowEvaluate(reviewed.id)
      return compared.shadow?.passed ? (await this.ctx.evolutionReports.activate(reviewed.id)).report : compared
    }) }
  }
  /** Compare the activated version's real outcomes with its evidence window.
   * @param request - Effective report and explicit observation window end.
   * @returns Measured outcomes; no automatic rollback or success inference.
   */
  @Remote
  async observe(request: { reportId: string; until: number }): Promise<import('@deepseek-ai/dsh-agent-evolution/types').EvolutionObservation> {
    this.requireOwner('reports/observe')
    return this.reportOperation(() => this.ctx.evolutionReports.observe(request.reportId as EvolutionReport['id'], request.until))
  }
  /** Evaluate approved proposals against recorded evidence.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Persisted historical comparison; failure returns the report to review.
   */
  @Remote
  async compare(request: { reportId: string }): Promise<{ report: EvolutionReport }> {
    this.requireOwner('reports/compare')
    return { report: await this.reportOperation(() => this.ctx.evolutionReports.shadowEvaluate(request.reportId as EvolutionReport['id'])) }
  }
  /** Install behavior only after its shadow comparison passes.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Effective report linked to its installed preset revision.
   */
  @Remote
  async activate(request: { reportId: string }): Promise<{ report: EvolutionReport }> {
    this.requireOwner('reports/activate')
    return { report: (await this.reportOperation(() => this.ctx.evolutionReports.activate(request.reportId as EvolutionReport['id']))).report }
  }
  /** Restore retained behavior for future sessions.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Restored preset version for future sessions.
   */
  @Remote
  async rollback(request: { agentId: string; versionId: string }): Promise<{ versionId: string }> {
    this.requireOwner('reports/rollback')
    return { versionId: await this.reportOperation(() => this.ctx.evolutionReports.rollback(request.agentId, request.versionId as never)) }
  }
  private async reportOperation<T>(operation: () => Promise<T>): Promise<T> {
    try { return await operation() }
    catch (error) {
      if (error instanceof EvolutionError) throw new RemoteError('reports/operation-failed', error.message, { reason: error.code }, { cause: error })
      throw error
    }
  }
  private requireOwner(action: 'reports/missingEvidence' | 'reports/editProposal' | 'reports/schedule' | 'reports/configureSchedule' | 'reports/observe' | 'reports/list' | 'reports/get' | 'reports/generate' | 'reports/review' | 'reports/compare' | 'reports/activate' | 'reports/rollback'): void {
    if (principalOf(this.ctx.invocation) !== undefined) throw new RemoteError('remote-access/denied', 'Evolution reports belong to the owner', { action, reason: 'no-allow' })
  }
}
/** Owner-only publication, permission confirmation and safety governance endpoints. */
export class PlazaController extends TypertRemoteService {
  static inject = ['agentPlaza', 'typert']
  constructor(ctx: Context) { super(ctx, 'plazaController', { namespace: 'plaza' }) }
  /** Read retained governance decisions and pending work.
   * @returns Owner review queues and retained governance decisions.
   */
  @Remote async governance(): Promise<{ drafts: readonly PlazaDraft[]; reports: readonly PlazaReport[] }> { this.ownerOnly('plaza/governance'); return this.ctx.agentPlaza.governance() }
  /** Search active reviewed publications.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Active entries matching the query and task category.
   */
  @Remote async search(request: { query: string; category?: string }): Promise<{ entries: readonly PlazaEntry[]; rankingBasis: string }> { this.ownerOnly('plaza/search'); return this.ctx.agentPlaza.search(request.query, request.category) }
  /** Read behavior and effective tool capabilities.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Public behavior and effective capability declarations.
   */
  @Remote async detail(request: { entryId: string }): Promise<{ entry: PlazaEntry | null; versions: readonly PlazaEntry[]; reviews: readonly import('@deepseek-ai/dsh-agent-plaza/types').PlazaFeedback[] }> { this.ownerOnly('plaza/detail'); return { entry: await this.ctx.agentPlaza.detail(request.entryId as PlazaEntryId) ?? null, versions: await this.ctx.agentPlaza.versions(request.entryId as PlazaEntryId), reviews: await this.ctx.agentPlaza.feedback(request.entryId as PlazaEntryId) } }
  /** Write feedback backed by the owner's execution record.
   * @param request - Publication, evidence, rating and feedback text.
   * @returns Persisted feedback.
   */
  @Remote async reviewExecution(request: { entryId: string; recordId: string; rating: number; comment: string }): Promise<import('@deepseek-ai/dsh-agent-plaza/types').PlazaFeedback> { this.ownerOnly('plaza/reviewExecution'); return this.ctx.agentPlaza.reviewExecution(request.entryId as PlazaEntryId, request.recordId, request.rating, request.comment, 'owner') }
  /** Change the owner's update notification preference.
   * @param request - Publication and subscription choice.
   * @returns Retained preference without installation.
   */
  @Remote async subscribe(request: { entryId: string; enabled: boolean }): Promise<import('@deepseek-ai/dsh-agent-plaza/types').PlazaSubscription> { this.ownerOnly('plaza/subscribe'); return this.ctx.agentPlaza.subscribe(request.entryId as PlazaEntryId, request.enabled) }
  /** Read subscribed updates without applying them.
   * @returns Subscription preferences and available successor publications.
   */
  @Remote async updates(): Promise<{ subscriptions: readonly import('@deepseek-ai/dsh-agent-plaza/types').PlazaSubscription[]; entries: readonly PlazaEntry[] }> { this.ownerOnly('plaza/updates'); return this.ctx.agentPlaza.updates() }
  /** Inspect capability changes without installing.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Server-computed capability differences and a state-bound confirmation token.
   */
  /** Host-facing compatibility method; the Remote surface uses installPreview because `install` is reserved by the namespace service.
   * @param request - Publication identity, version and current capabilities.
   * @returns Capability diff and confirmation token.
   */
  async install(request: { entryId: string; version: string; existingTools?: readonly string[]; existingMemory?: string }): Promise<{ diff: CapabilityDiff; confirmation: string }> {
    return this.installPreview(request)
  }
  /** Inspect capability changes without installing; `install` is reserved by the namespace service.
   * @param request - Publication identity, version and current capabilities.
   * @returns Capability diff and confirmation token.
   */
  @Remote('installPreview')
  async installPreview(request: { entryId: string; version: string; existingTools?: readonly string[]; existingMemory?: string }): Promise<{ diff: CapabilityDiff; confirmation: string }> { this.ownerOnly('plaza/installPreview'); return this.ctx.agentPlaza.install(request.entryId as PlazaEntryId, request.version, request.existingTools ?? [], request.existingMemory ?? '') }
  /** Install a reviewed private snapshot with current confirmation.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Installed private preset identity.
   */
  @Remote async confirmInstall(request: { entryId: string; version: string; confirmation?: string }): Promise<{ installed: boolean; presetId: string }> { this.ownerOnly('plaza/confirmInstall'); return this.ctx.agentPlaza.confirmInstall(request.entryId as PlazaEntryId, request.version, request.confirmation) }
  /** Submit a safety report for an existing entry.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Retained safety report awaiting review.
   */
  @Remote async report(request: { entryId: string; reason: string }): Promise<{ report: PlazaReport }> { this.ownerOnly('plaza/report'); return { report: await this.ctx.agentPlaza.report(request.entryId as PlazaEntryId, request.reason) } }
  /** Submit a pinned source preset for publication review.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Pinned publication draft and pending review.
   */
  @Remote async publish(request: { draft: PlazaDraft['entry']; author: string }): Promise<{ draft: PlazaDraft; review: PlazaReview }> { this.ownerOnly('plaza/publish'); return this.ctx.agentPlaza.publish(request.draft, 'owner') }
  /** Approve or reject a pending publication.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Committed publication decision and optional catalog entry.
   */
  @Remote async reviewPublication(request: { draftId: string; decision: 'approve' | 'reject'; reviewer: string; reason?: string }): Promise<{ draft: PlazaDraft; entry: PlazaEntry | null; review: PlazaReview }> { this.ownerOnly('plaza/reviewPublication'); return this.ctx.agentPlaza.reviewPublication(request.draftId as PlazaDraftId, request.decision, 'owner', request.reason ?? '') }
  /** Resolve a safety report and optionally withdraw its entry.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Committed safety decision and withdrawal state.
   */
  @Remote async reviewReport(request: { reportId: string; decision: 'dismiss' | 'deprecate'; reviewer: string; reason?: string }): Promise<{ report: PlazaReport; review: PlazaReview; entry: PlazaEntry | null }> { this.ownerOnly('plaza/reviewReport'); return this.ctx.agentPlaza.reviewReport(request.reportId as never, request.decision, 'owner', request.reason ?? '') }
  /** Withdraw discovery and new installation while preserving private forks.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Retained entry marked withdrawn.
   */
  @Remote async unpublish(request: { entryId: string; reviewer: string; reason: string }): Promise<{ entry: PlazaEntry }> { this.ownerOnly('plaza/unpublish'); return { entry: await this.ctx.agentPlaza.unpublish(request.entryId as PlazaEntryId, 'owner', request.reason) } }
  private ownerOnly(action: 'plaza/updates' | 'plaza/subscribe' | 'plaza/reviewExecution' | 'plaza/governance' | 'plaza/search' | 'plaza/detail' | 'plaza/installPreview' | 'plaza/confirmInstall' | 'plaza/report' | 'plaza/publish' | 'plaza/reviewPublication' | 'plaza/reviewReport' | 'plaza/unpublish'): void { if (principalOf(this.ctx.invocation) !== undefined) throw new RemoteError('remote-access/denied', 'Agent plaza belongs to the owner', { action, reason: 'no-allow' }) }
}
/** Owner-only knowledge browsing and governance actions. */
export class KnowledgeController extends TypertRemoteService {
  private readonly shareKey = randomBytes(32)
  static inject = ['knowledge', 'typert']
  constructor(ctx: Context) { super(ctx, 'knowledgeController', { namespace: 'knowledge' }) }
  /** Read the owner-approved knowledge collections for one installed preset.
   * @param request - Preset identity.
   * @returns Current allowlist; null means no access.
   */
  @Remote async agentGrant(request: { agentId: string }): Promise<import('@deepseek-ai/dsh-knowledge/types').KnowledgeAgentGrant | null> { this.ownerOnly('knowledge/agentGrant'); return this.ctx.knowledge.agentGrant(request.agentId) }
  /** Review knowledge authorization expansion before mutation.
   * @param request - Preset and complete proposed collection set.
   * @returns Added collections and confirmation bound to the current allowlist.
   */
  @Remote async previewAgentGrant(request: { agentId: string; collections: readonly string[] }): Promise<{ added: readonly string[]; removed: readonly string[]; confirmation: string }> { this.ownerOnly('knowledge/previewAgentGrant'); return this.agentGrantPreview(request) }
  /** Apply a reviewed expansion or immediate reduction of preset knowledge access.
   * @param request - Proposed allowlist and confirmation for expansions.
   * @returns Committed grant used by subsequent knowledge retrievals.
   */
  @Remote async setAgentGrant(request: { agentId: string; collections: readonly string[]; confirmation?: string }): Promise<import('@deepseek-ai/dsh-knowledge/types').KnowledgeAgentGrant> {
    this.ownerOnly('knowledge/setAgentGrant')
    const preview = await this.agentGrantPreview(request)
    if (preview.added.length && request.confirmation !== preview.confirmation) throw new RemoteError('knowledge/confirmation-required', 'Review expanded knowledge access before saving', {})
    return this.ctx.knowledge.setAgentGrant(request.agentId, request.collections as readonly KnowledgeCollectionId[], 'owner', preview.expected)
  }
  private async agentGrantPreview(request: { agentId: string; collections: readonly string[] }): Promise<{ added: readonly string[]; removed: readonly string[]; confirmation: string; expected: readonly KnowledgeCollectionId[] }> {
    const presets = this.ctx.get('agentPresets')
    if (presets === undefined || !(await presets.list()).some(row => row.id === request.agentId)) throw new RemoteError('knowledge/confirmation-required', 'Select an installed preset', {})
    const expected = (await this.ctx.knowledge.agentGrant(request.agentId))?.collections ?? []
    const proposed = [...new Set(request.collections)].sort()
    const added = proposed.filter(id => !expected.includes(id as KnowledgeCollectionId))
    const removed = expected.filter(id => !proposed.includes(id))
    return { added, removed, expected, confirmation: createHmac('sha256', this.shareKey).update(JSON.stringify([request.agentId, proposed, [...expected].sort()])).digest('hex') }
  }
  /** Resolve only the exact cited version and its current revision under owner authorization.
   * @param request - Stable item and cited version identities.
   * @returns Authorized historical citation plus the current version for comparison.
   */
  @Remote async citation(request: { itemId: string; versionId: string }): Promise<{ citation: import('@deepseek-ai/dsh-knowledge/types').KnowledgeCitation; current: import('@deepseek-ai/dsh-knowledge/types').KnowledgeVersion }> {
    this.ownerOnly('knowledge/citation')
    const citation = await this.ctx.knowledge.citation(request.itemId as KnowledgeItemId, request.versionId as import('@deepseek-ai/dsh-knowledge/types').KnowledgeVersionId, 'owner', 'reference')
    const current = await this.ctx.knowledge.citation(citation.item.id, citation.item.activeVersionId, 'owner', 'reference')
    return { citation, current: current.version }
  }
  /** Create a collection owned by the authenticated maintainer.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Persisted collection with the authenticated owner as maintainer.
   */
  @Remote
  async createCollection(request: { tier: KnowledgeTier; name: string }): Promise<{ collection: KnowledgeCollection }> {
    this.ownerOnly('knowledge/createCollection'); return { collection: await this.ctx.knowledge.createCollection(request.tier, request.name, ['owner']) }
  }
  /** Create an immutable initial knowledge version.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Item pointing to its first immutable version.
   */
  @Remote
  async createItem(request: { collectionId: string; title: string; content: string; sensitivity: KnowledgeItem['sensitivity'] }): Promise<{ item: KnowledgeItem }> {
    this.ownerOnly('knowledge/createItem'); return { item: await this.ctx.knowledge.createItem(request.collectionId as KnowledgeCollectionId, request.title, request.content, request.sensitivity) }
  }
  /** Append a knowledge version after checking the reviewed baseline.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns New immutable version after an expected-version check.
   */
  @Remote
  async revise(request: { itemId: string; content: string; expectedVersionId: string }): Promise<{ version: import('@deepseek-ai/dsh-knowledge/types').KnowledgeVersion }> {
    this.ownerOnly('knowledge/revise'); return { version: await this.ctx.knowledge.revise(request.itemId as KnowledgeItemId, request.content, request.expectedVersionId as import('@deepseek-ai/dsh-knowledge/types').KnowledgeVersionId) }
  }
  /** Read retained governance decisions and pending work.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Owner review queues and retained governance decisions.
   */
  @Remote
  async governance(request: { collectionId: string }): Promise<{ proposals: readonly KnowledgePromotionProposal[]; shares: readonly KnowledgeShare[]; audits: readonly import('@deepseek-ai/dsh-knowledge/types').KnowledgeShareAudit[]; jobs: readonly KnowledgeIndexJob[] }> {
    this.ownerOnly('knowledge/governance'); return this.ctx.knowledge.governance(request.collectionId as KnowledgeCollectionId)
  }
  /** Restore a retained index without rewriting item content.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   */
  @Remote
  async rollbackIndex(request: { collectionId: string; versionId: string }): Promise<void> {
    this.ownerOnly('knowledge/rollbackIndex'); await this.ctx.knowledge.rollbackIndex(request.collectionId as KnowledgeCollectionId, request.versionId)
  }
  /** Read collections and governance health by tier.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Tiered collection metadata and availability counters.
   */
  @Remote
  async collections(request: { tier: KnowledgeTier }): Promise<{ collections: readonly KnowledgeCollection[]; health: { reachable: boolean; maintainerless: boolean; expiredShares: number } }> { this.ownerOnly('knowledge/collections'); return { collections: await this.ctx.knowledge.collections(request.tier), health: await this.ctx.knowledge.health(request.tier) } }
  /** Resolve maintainer display names through the host-owned directory.
   * @param request - Collection identity.
   * @returns One result per maintainer; unavailable entries keep only their principal.
   */
  @Remote
  async maintainers(request: { collectionId: string }): Promise<{ members: readonly import('@deepseek-ai/dsh-knowledge/types').KnowledgeMember[] }> { this.ownerOnly('knowledge/maintainers'); return { members: [...await this.ctx.knowledge.maintainers(request.collectionId as KnowledgeCollectionId)] } }
  /** List installed presets whose owner-approved knowledge grant includes a collection.
   * @param request - Collection identity whose durable grants should be inspected.
   * @returns Installed preset identities that currently reference the collection.
   */
  @Remote
  async referencingAgents(request: { collectionId: string }): Promise<{ agents: readonly { id: string; name?: string }[] }> {
    this.ownerOnly('knowledge/referencingAgents')
    const presets = this.ctx.get('agentPresets')
    if (presets === undefined) return { agents: [] }
    const rows = await presets.list()
    const agents = []
    for (const row of rows) {
      const grant = await this.ctx.knowledge.agentGrant(row.id)
      if (grant?.collections.includes(request.collectionId as KnowledgeCollectionId)) agents.push({ id: row.id, ...(row.name === undefined ? {} : { name: row.name }) })
    }
    return { agents }
  }
  /** Read owner-scoped metadata.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Requested owner-visible records or reports.
   */
  @Remote
  async list(request: { collectionId: string; query?: string; cursor?: string; limit?: number }): Promise<{ items: readonly KnowledgeItem[]; nextCursor?: string }> {
    this.ownerOnly('knowledge/list')
    const limit = request.limit ?? 50
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new RemoteError('knowledge/invalid-page', 'Page size must be between 1 and 100', {})
    const { items } = await this.ctx.knowledge.list(request.collectionId as KnowledgeCollectionId, request.query ?? '')
    const cursor = request.cursor === undefined ? -1 : items.findIndex(item => item.id === request.cursor)
    if (request.cursor !== undefined && cursor < 0) throw new RemoteError('knowledge/invalid-page', 'The page changed; return to the first page', {})
    const page = items.slice(cursor + 1, cursor + 1 + limit)
    const last = page.at(-1)
    return { items: page, ...(last !== undefined && cursor + 1 + limit < items.length ? { nextCursor: last.id } : {}) }
  }
  /** Read item versions and source provenance.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Exact retained item versions, or null when absent.
   */
  @Remote
  async item(request: { itemId: string }): Promise<{ item: KnowledgeItem; versions: readonly import('@deepseek-ai/dsh-knowledge/types').KnowledgeVersion[] } | null> { this.ownerOnly('knowledge/item'); return await this.ctx.knowledge.item(request.itemId as KnowledgeItemId) ?? null }
  /** Propose an upward copy for maintainer review.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Pending upward-copy proposal; the original remains unchanged.
   */
  @Remote
  async promote(request: { itemId: string; destination: KnowledgeTier; destinationCollectionId?: string; redaction?: string }): Promise<{ proposal: KnowledgePromotionProposal }> { this.ownerOnly('knowledge/promote'); return { proposal: await this.ctx.knowledge.promote(request.itemId as KnowledgeItemId, request.destination, request.redaction ?? '', request.destinationCollectionId as KnowledgeCollectionId | undefined) } }
  /** Approve or reject a pinned promotion proposal.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Committed promotion review, requiring the destination maintainer.
   */
  @Remote
  async reviewPromotion(request: { proposalId: string; decision: 'approve' | 'reject'; reviewer: string; redaction?: string }): Promise<{ proposal: KnowledgePromotionProposal }> { this.ownerOnly('knowledge/reviewPromotion'); return { proposal: await this.ctx.knowledge.reviewPromotion(request.proposalId as KnowledgeProposalId, request.decision, 'owner', request.redaction) } }
  /** Authorize an explicit audience and purpose.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Committed audience and purpose grant.
   */
  @Remote
  async share(request: { collectionId: string; access: KnowledgeShare['access']; purpose: KnowledgeShare['purpose']; expiresAt?: number | null; external?: KnowledgeShare['external']; confirmation?: string }): Promise<{ grant: KnowledgeShare }> {
    this.ownerOnly('knowledge/share')
    const preview = await this.sharePreview(request)
    if (request.confirmation !== preview.confirmation) throw new RemoteError('knowledge/confirmation-required', 'Review the audience and purpose before sharing', {})
    return { grant: await this.ctx.knowledge.share(request.collectionId as KnowledgeCollectionId, request.access, request.purpose, request.expiresAt ?? null, preview.expectedGrants, request.external) }
  }
  /** Review the exact audience and purpose against current grants before authorizing sharing.
   * @param request - Proposed audience, purpose and expiry.
   * @returns Audience count and a confirmation bound to the proposal and current grants.
   */
  @Remote
  async previewShare(request: { collectionId: string; access: KnowledgeShare['access']; purpose: KnowledgeShare['purpose']; expiresAt?: number | null; external?: KnowledgeShare['external'] }): Promise<{ audience: number; confirmation: string }> {
    this.ownerOnly('knowledge/previewShare')
    const { audience, confirmation } = await this.sharePreview(request)
    return { audience, confirmation }
  }
  private async sharePreview(request: { collectionId: string; access: KnowledgeShare['access']; purpose: KnowledgeShare['purpose']; expiresAt?: number | null; external?: KnowledgeShare['external'] }): Promise<{ audience: number; confirmation: string; expectedGrants: readonly Pick<KnowledgeShare, 'id' | 'revokedAt'>[] }> {
    const governance = await this.ctx.knowledge.governance(request.collectionId as KnowledgeCollectionId)
    const subjects = [...request.access.subjects].sort()
    const external = request.external === undefined ? null : { tenantId: request.external.tenantId, subjects: [...request.external.subjects].sort() }
    const proposal = [request.collectionId, request.access.kind, subjects, request.purpose, request.expiresAt ?? null, external, governance.shares.map(grant => [grant.id, grant.revokedAt]).sort()]
    return { expectedGrants: governance.shares.map(({ id, revokedAt }) => ({ id, revokedAt })), audience: external?.subjects.length ?? (request.access.kind === 'private' ? 1 : new Set(subjects).size), confirmation: createHmac('sha256', this.shareKey).update(JSON.stringify(proposal)).digest('hex') }
  }
  /** Revoke future knowledge access.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Future-access revocation result; past citations retain their identity.
   */
  @Remote
  async revoke(request: { grantId: string }): Promise<{ revoked: boolean; affectedCitations: number }> { this.ownerOnly('knowledge/revoke'); return this.ctx.knowledge.revoke(request.grantId as KnowledgeGrantId) }
  /** Save the owner's fixed retrieval expectations before rebuilding an index.
   * @param request - Collection and expected query results.
   */
  @Remote async setQueryChecks(request: { collectionId: string; checks: readonly import('@deepseek-ai/dsh-knowledge/types').KnowledgeQueryCheck[] }): Promise<void> { this.ownerOnly('knowledge/setQueryChecks'); await this.ctx.knowledge.setQueryChecks(request.collectionId as KnowledgeCollectionId, request.checks) }
  /** Build and evaluate a local index before switching its active pointer.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Index maintenance result and rollback source.
   */
  @Remote
  async reindex(request: { collectionId: string }): Promise<{ job: KnowledgeIndexJob }> { this.ownerOnly('knowledge/reindex'); return { job: await this.ctx.knowledge.reindex(request.collectionId as KnowledgeCollectionId) } }
  /** Read knowledge availability and governance counters.
   * @param request - Owner-authorized request with explicit resource identities and operation fields.
   * @returns Provider availability and tier-scoped governance counters.
   */
  @Remote
  async health(request: { tier: KnowledgeTier }): Promise<{ reachable: boolean; maintainerless: boolean; expiredShares: number }> { this.ownerOnly('knowledge/health'); return this.ctx.knowledge.health(request.tier) }
  private ownerOnly(action: `knowledge/${'citation' | 'agentGrant' | 'previewAgentGrant' | 'setAgentGrant' | 'setQueryChecks' | 'previewShare' | 'createCollection' | 'createItem' | 'revise' | 'governance' | 'rollbackIndex' | 'collections' | 'maintainers' | 'referencingAgents' | 'list' | 'item' | 'promote' | 'reviewPromotion' | 'share' | 'revoke' | 'reindex' | 'health'}`): void { if (principalOf(this.ctx.invocation) !== undefined) throw new RemoteError('remote-access/denied', 'Knowledge belongs to the owner', { action, reason: 'no-allow' }) }
}
/** Owner dashboard over live work and retained governance facts. */
export class ConsumerHomeController extends TypertRemoteService {
  static inject = ['agents', 'agentPresets', 'executionRecords', 'evolutionReports', 'knowledge', 'typert', 'typertGateway']
  constructor(ctx: Context) { super(ctx, 'consumerHomeController', { namespace: 'home' }) }
  /** Read running work, recent outcomes and review queues without copying conversation text.
   * @returns Current owner dashboard with explicit knowledge health warnings.
   */
  @Remote
  async summary(): Promise<import('./types.ts').ConsumerHomeSummary> {
    if (principalOf(this.ctx.invocation) !== undefined) throw new RemoteError('remote-access/denied', 'Dashboard belongs to the owner', { action: 'home/summary', reason: 'no-allow' })
    const presets = await this.ctx.agentPresets.list()
    const reports = (await Promise.all(presets.map(preset => this.ctx.evolutionReports.list(preset.id, 'review')))).flat()
    const tiers = ['personal', 'organization', 'enterprise'] as const
    const knowledge = await Promise.all(tiers.map(async tier => ({ tier, ...await this.ctx.knowledge.health(tier) })))
    const waiting = new Map<import('@deepseek-ai/dsh-session/types').SessionId, { approvals: number; questions: number }>()
    for (const row of this.ctx.typertGateway.getPendingRemoteEvents()) {
      if (row.agentId === undefined || (row.event !== 'approval/request' && row.event !== 'user-questions/request')) continue
      const sessionId = String(row.agentId) as import('@deepseek-ai/dsh-session/types').SessionId
      const counts = waiting.get(sessionId) ?? { approvals: 0, questions: 0 }
      if (row.event === 'approval/request') counts.approvals++
      else counts.questions++
      waiting.set(sessionId, counts)
    }
    return { waiting: [...waiting].map(([sessionId, counts]) => ({ sessionId, ...counts })), running: this.ctx.agents.list().filter(agent => agent.status !== 'idle').map(agent => ({ sessionId: agent.id, agentId: agent.session.header.agentPreset ?? null, status: agent.status })),
      recent: (await this.ctx.executionRecords.list({ limit: 10 })).records,
      pendingReports: reports.map(report => ({ id: report.id, agentId: report.agentId, createdAt: report.createdAt, proposals: report.proposals.length })), knowledge }
  }
}
/** Controller package name. */
export const name = 'agent-center-controller'
/** Host services required before exposing the namespaces. */
export const inject = ['agentPresets', 'executionRecords', 'evolutionReports', 'agentPlaza', 'knowledge', 'typert']
/** Install both business-specific Remote owners.
 * @param ctx - Host application context.
 */
export function apply(ctx: Context): void {
  ctx.plugin(AgentCenterController)
  ctx.plugin(ExecutionRecordController)
  ctx.plugin(EvolutionReportController)
  ctx.plugin(PlazaController)
  ctx.plugin(KnowledgeController)
  ctx.plugin(ConsumerHomeController)
}
