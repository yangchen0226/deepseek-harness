import { afterEach, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import Storage from '@deepseek-ai/dsh-storage'
import { DomainFacility } from '@deepseek-ai/dsh-storage-domain'
import { SessionId } from '@deepseek-ai/dsh-session'
import type { ExecutionRecord, ExecutionRecordId } from '@deepseek-ai/dsh-execution-records/types'
import { MemoryMediaPool, MemoryStorageBackend } from '../../../storage/storage-domain/tests/helpers/memory-backend.ts'
import EvolutionReports from '../src/index.ts'
import type { ProposalId, ReportId, ShadowEvaluation, ShadowRunner } from '../src/types.ts'

const contexts: Context[] = []
afterEach(async () => { for (const ctx of contexts.splice(0)) await ctx.fiber.dispose() })
const recordId = 'record-1' as ExecutionRecordId
const record: ExecutionRecord = {
  id: recordId, agentId: 'writer', sessionId: SessionId('evolution-test'), versionId: null,
  turn: 1, startedAt: 1, endedAt: 2, startSeq: 1, endSeq: 2, outcome: 'failed', reason: 'error',
  trigger: 'human', inputTokens: 10, outputTokens: 5, toolCalls: { read: 1 }, toolFailures: 1,
  approvalWaitMs: 0, approvalRejected: 0,
}

it('invalidates proposals that cite a deleted memory identity', async () => {
  const source = { ...record, memory: { recalls: 1, hits: 1, degraded: 0, exclusions: 0, latencyMs: 4, citations: 0, evidence: ['memory-1'] } }
  const { reports } = await setup({ records: [source] })
  const report = await reports.generate('writer', 0, 3)
  expect(report.proposals[0]?.memoryEvidence).toEqual(['memory-1'])
  await expect(reports.memoryImpact('memory-1')).resolves.toEqual([{ reportId: report.id, proposalId: report.proposals[0]!.id }])
  await expect(reports.invalidateMemoryEvidence('memory-1')).resolves.toHaveLength(1)
  expect((await reports.get(report.id))?.state).toBe('review')
  await expect(reports.review(report.id, 'approve', 'owner', [report.proposals[0]!.id])).rejects.toMatchObject({ code: 'EVOLUTION_EVIDENCE_REQUIRED' })
})
const passing: ShadowEvaluation = { passed: true, reason: 'within-radius', comparisons: [{ recordId, baseline: 'failed', shadow: 'unverified', withinRadius: true }] }

async function setup(options: { records?: readonly ExecutionRecord[]; runner?: ShadowRunner; media?: MemoryMediaPool; observationMinimumRecords?: number } = {}) {
  const ctx = new Context(); contexts.push(ctx)
  await ctx.plugin(Storage)
  ctx.storage.backend.register('memory', new MemoryStorageBackend(options.media ?? new MemoryMediaPool()))
  ctx.provide('storageDomain', new DomainFacility(ctx, { backend: 'memory' }))
  ctx.provide('executionRecords', { get: async (id: string) => (options.records ?? [record]).find(row => row.id === id), list: async (query: { agentId?: string; since?: number; limit?: number }) => ({ records: (options.records ?? [record]).filter(row => (query.agentId === undefined || row.agentId === query.agentId) && row.endedAt >= (query.since ?? 0)).slice(0, query.limit ?? 100) }) } as never)
  if (options.runner !== undefined) ctx.provide('evolutionShadowRunner', options.runner)
  const fiber = await ctx.plugin(EvolutionReports, { observationMinimumRecords: options.observationMinimumRecords ?? 10 })
  return { ctx, fiber, reports: ctx.evolutionReports }
}
async function approved(reports: EvolutionReports) {
  const report = await reports.generate('writer', 0, 3)
  return reports.review(report.id, 'approve', 'owner', report.proposals.map(proposal => proposal.id))
}

it('generates evidence from the selected window and does not call a model', async () => {
  const { reports } = await setup({ records: [record, { ...record, id: 'later' as ExecutionRecordId, endedAt: 10 }] })
  const report = await reports.generate('writer', 0, 3)
  expect(report).toMatchObject({ state: 'review', records: [recordId], metrics: { total: 1, failed: 1 } })
  expect(report.proposals[0]?.evidence).toEqual([recordId])
  expect((await reports.list('writer', 'review')).map(row => row.id)).toEqual([report.id])
  expect(await reports.list('another-agent')).toEqual([])
})

it('keeps an empty report readable but refuses approval without a proposal', async () => {
  const { reports } = await setup({ records: [] })
  const report = await reports.generate('writer', 0, 3)
  expect(report.proposals).toEqual([])
  await expect(reports.review(report.id, 'approve', 'owner')).rejects.toMatchObject({ code: 'EVOLUTION_SELECTION_REQUIRED' })
  expect((await reports.get(report.id))?.state).toBe('review')
})

it('rejects missing reports, reviewers, unknown selections and invalid windows with stable codes', async () => {
  const { reports } = await setup()
  await expect(reports.generate('writer', 3, 0)).rejects.toMatchObject({ code: 'EVOLUTION_INVALID_WINDOW' })
  await expect(reports.review('missing' as ReportId, 'reject', 'owner', [], 'reason')).rejects.toMatchObject({ code: 'EVOLUTION_REPORT_NOT_FOUND' })
  const report = await reports.generate('writer', 0, 3)
  await expect(reports.review(report.id, 'approve', ' ')).rejects.toMatchObject({ code: 'EVOLUTION_REVIEWER_REQUIRED' })
  await expect(reports.review(report.id, 'approve', 'owner', ['unknown' as ProposalId])).rejects.toMatchObject({ code: 'EVOLUTION_UNKNOWN_PROPOSAL' })
  await expect(reports.review(report.id, 'reject', 'owner')).rejects.toMatchObject({ code: 'EVOLUTION_REJECTION_REASON_REQUIRED' })
})

it('retains a rejection and its reason across repository reopen', async () => {
  const media = new MemoryMediaPool()
  const first = await setup({ media })
  const report = await first.reports.generate('writer', 0, 3)
  const rejected = await first.reports.review(report.id, 'reject', 'owner', [], '  insufficient evidence  ')
  expect(rejected).toMatchObject({ state: 'rejected', decisionReason: 'insufficient evidence', reviewer: 'owner' })
  await expect(first.reports.review(report.id, 'approve', 'owner', [report.proposals[0]!.id])).rejects.toMatchObject({ code: 'EVOLUTION_INVALID_STATE' })
  await first.ctx.fiber.dispose()
  contexts.splice(contexts.indexOf(first.ctx), 1)
  const reopened = await setup({ media })
  expect(await reopened.reports.get(report.id)).toEqual(rejected)
})

it('returns to review when no shadow runner is installed and refuses activation', async () => {
  const { reports } = await setup()
  const report = await approved(reports)
  await expect(reports.activate(report.id)).rejects.toMatchObject({ code: 'EVOLUTION_SHADOW_REQUIRED' })
  expect(await reports.shadowEvaluate(report.id)).toMatchObject({ state: 'review', shadow: { passed: false, reason: 'shadow-runtime-unavailable' } })
  await expect(reports.activate(report.id)).rejects.toMatchObject({ code: 'EVOLUTION_SHADOW_REQUIRED' })
  expect(await reports.activeVersion('writer')).toBeNull()
})

it.each([
  { ...passing, comparisons: [] },
  { ...passing, comparisons: [{ ...passing.comparisons[0]!, withinRadius: false }] },
  { ...passing, comparisons: [{ ...passing.comparisons[0]!, recordId: 'foreign' as ExecutionRecordId }] },
])('rejects passing flags without covered, in-radius report evidence: %j', async (evaluation) => {
  const { reports } = await setup({ runner: { evaluate: async () => evaluation } })
  const report = await approved(reports)
  expect(await reports.shadowEvaluate(report.id)).toMatchObject({ state: 'review', shadow: { passed: false, reason: 'shadow-evidence-or-radius-failed' } })
})

it('sends only aggregate input and selected proposals and keeps a passing report approved until real revision support exists', async () => {
  const evaluate = vi.fn<ShadowRunner['evaluate']>().mockResolvedValue(passing)
  const { reports } = await setup({ runner: { evaluate } })
  const report = await approved(reports)
  expect(await reports.shadowEvaluate(report.id)).toMatchObject({ state: 'approved', shadow: passing, versionId: null })
  expect(evaluate.mock.calls[0]?.[0]).toEqual({ reportId: report.id, agentId: 'writer', recordIds: [recordId], selected: report.proposals, metrics: report.metrics })
  await expect(reports.activate(report.id)).rejects.toMatchObject({ code: 'EVOLUTION_REVISION_UNAVAILABLE' })
  expect((await reports.get(report.id))?.versionId).toBeNull()
  expect(await reports.activeVersion('writer')).toBeNull()
})

it('clears old shadow results on renewed approval after a failed comparison', async () => {
  const { reports } = await setup()
  const report = await approved(reports)
  await reports.shadowEvaluate(report.id)
  expect(await reports.review(report.id, 'approve', 'owner', report.selected)).toMatchObject({ state: 'approved', shadow: null })
})

it('contains runner failures without storing private exception text in the report', async () => {
  const { reports, ctx } = await setup({ runner: { evaluate: async () => { throw new Error('private runner failure') } } })
  vi.spyOn(ctx.logger, 'error').mockImplementation(() => {})
  const report = await approved(reports)
  const result = await reports.shadowEvaluate(report.id)
  expect(result).toMatchObject({ state: 'review', shadow: { passed: false, reason: 'shadow-runner-failed' } })
  expect(JSON.stringify(result)).not.toContain('private runner failure')
})

it('rejects overlapping mutations while a shadow comparison is pending', async () => {
  const entered = Promise.withResolvers<void>()
  const finish = Promise.withResolvers<ShadowEvaluation>()
  const { reports } = await setup({ runner: { evaluate: async () => { entered.resolve(); return finish.promise } } })
  const report = await approved(reports)
  const comparison = reports.shadowEvaluate(report.id)
  try {
    await entered.promise
    await expect(reports.shadowEvaluate(report.id)).rejects.toMatchObject({ code: 'EVOLUTION_BUSY' })
    await expect(reports.review(report.id, 'reject', 'owner', [], 'reject')).rejects.toMatchObject({ code: 'EVOLUTION_BUSY' })
  } finally { finish.resolve(passing); await comparison }
  expect((await reports.get(report.id))?.state).toBe('approved')
})

it('aborts and drains a comparison before closing its domain on unload', async () => {
  const entered = Promise.withResolvers<void>()
  let stopped = false
  const { reports, fiber } = await setup({ runner: { evaluate: async (_input, signal) => {
    entered.resolve()
    await new Promise<void>(resolve => { signal.addEventListener('abort', () => { stopped = true; resolve() }, { once: true }) })
    return passing
  } } })
  const report = await approved(reports)
  const comparison = reports.shadowEvaluate(report.id)
  await entered.promise
  await fiber.dispose()
  expect(stopped).toBe(true)
  expect(await comparison).toMatchObject({ state: 'review', shadow: { passed: false, reason: 'shadow-cancelled' } })
  await expect(reports.shadowEvaluate(report.id)).rejects.toMatchObject({ code: 'EVOLUTION_DISPOSED' })
})

it('observes only the activated version and distinguishes confirmed from unverified outcomes', async () => {
  const rows = [record]
  const { reports, ctx } = await setup({ records: rows, runner: { evaluate: async () => passing }, observationMinimumRecords: 1 })
  const revisions: { id: string; previous: string | null; createdAt: number; approvedBy: string; policies: readonly { target: string; text: string }[] }[] = []
  let active = 'base'
  ctx.provide('agentPresets', {
    currentVersion: () => active,
    revisionHistory: () => ({ active, revisions }),
    installRevision: async (_agent: string, revision: typeof revisions[number]) => { revisions.push(revision); active = revision.id },
  } as never)
  const report = await approved(reports)
  await reports.shadowEvaluate(report.id)
  const activated = await reports.activate(report.id)
  const start = activated.version.createdAt
  rows.push(
    { ...record, id: 'previous-base' as ExecutionRecordId, versionId: 'base', startedAt: start - 3, endedAt: start - 1 },
    { ...record, id: 'after-confirmed' as ExecutionRecordId, versionId: activated.version.id, startedAt: start, endedAt: start + 1, outcome: 'confirmed' },
    { ...record, id: 'after-unverified' as ExecutionRecordId, versionId: activated.version.id, startedAt: start, endedAt: start + 2, outcome: 'unverified' },
    { ...record, id: 'other-version' as ExecutionRecordId, versionId: 'other', startedAt: start, endedAt: start + 2 },
  )
  expect(await reports.observe(report.id, start + 10)).toMatchObject({ active: true, baseline: { total: 1, failed: 1 }, observed: { total: 2, confirmed: 1, unverified: 1, failed: 0 }, failureRateDelta: -1, comparison: 'no-regression', previousVersionId: 'base' })
  expect(await reports.observe(report.id, start)).toMatchObject({ observed: { total: 0 }, failureRateDelta: null })
  await expect(reports.observe(report.id, start - 1)).rejects.toMatchObject({ code: 'EVOLUTION_INVALID_WINDOW' })
})

const recurring = { agentId: 'writer', enabled: true, intervalMs: 60000, windowMs: 86400000, minimumRecords: 1 }
it('generates due reports once from new evidence, remains review-only and retains its schedule after reopen', async () => {
  const media = new MemoryMediaPool()
  const rows: ExecutionRecord[] = []
  const first = await setup({ media, records: rows })
  expect(await first.reports.schedule('writer')).toBeNull()
  const preference = await first.reports.configureSchedule(recurring)
  rows.push({ ...record, endedAt: preference.nextAt - 1 })
  await first.reports.runDue(preference.nextAt - 1)
  expect(await first.reports.list('writer')).toHaveLength(0)
  await Promise.all([first.reports.runDue(preference.nextAt), first.reports.runDue(preference.nextAt)])
  const reports = await first.reports.list('writer')
  expect(reports).toHaveLength(1)
  expect(reports[0]).toMatchObject({ state: 'review', versionId: null })
  const retained = await first.reports.schedule('writer')
  expect(retained).toMatchObject({ enabled: true, lastAt: preference.nextAt, lastReportId: reports[0]!.id, failure: null })
  await first.ctx.fiber.dispose()
  contexts.splice(contexts.indexOf(first.ctx), 1)
  const reopened = await setup({ media, records: rows })
  expect(await reopened.reports.schedule('writer')).toEqual(retained)
  await reopened.reports.runDue(retained!.nextAt)
  expect(await reopened.reports.list('writer')).toHaveLength(1)
  expect(await reopened.reports.schedule('writer')).toMatchObject({ enabled: true, lastAt: preference.nextAt })
})

it('pauses after generation failure and requires explicit re-enabling', async () => {
  const rows: ExecutionRecord[] = []
  const { reports, ctx } = await setup({ records: rows })
  vi.spyOn(ctx.logger, 'error').mockImplementation(() => {})
  const preference = await reports.configureSchedule(recurring)
  rows.push({ ...record, endedAt: preference.nextAt - 1 })
  const generate = vi.spyOn(reports, 'generate').mockRejectedValue(new Error('private model details'))
  await reports.runDue(preference.nextAt)
  expect(await reports.schedule('writer')).toMatchObject({ enabled: false, failure: 'generation-failed', lastReportId: null })
  await reports.runDue(preference.nextAt + recurring.intervalMs)
  expect(generate).toHaveBeenCalledTimes(1)
  expect(await reports.configureSchedule(recurring)).toMatchObject({ enabled: true, failure: null })
})

it('serializes configuration behind a running generation so pausing cannot be overwritten', async () => {
  const rows: ExecutionRecord[] = []
  const { reports } = await setup({ records: rows })
  const preference = await reports.configureSchedule(recurring)
  rows.push({ ...record, endedAt: preference.nextAt - 1 })
  const entered = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  const original = reports.generate.bind(reports)
  vi.spyOn(reports, 'generate').mockImplementation(async (...args) => { entered.resolve(); await release.promise; return original(...args) })
  const running = reports.runDue(preference.nextAt)
  let pause: Promise<unknown> | undefined
  try {
    await entered.promise
    pause = reports.configureSchedule({ ...recurring, enabled: false })
  } finally { release.resolve(); await running; await pause }
  expect(await reports.schedule('writer')).toMatchObject({ enabled: false, failure: null })
  expect(await reports.list('writer')).toHaveLength(1)
})

it('drains active schedules and rejects queued configuration before closing storage', async () => {
  const rows: ExecutionRecord[] = []
  const { reports, fiber, ctx } = await setup({ records: rows })
  vi.spyOn(ctx.logger, 'error').mockImplementation(() => {})
  const preference = await reports.configureSchedule(recurring)
  rows.push({ ...record, endedAt: preference.nextAt - 1 })
  const entered = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  const original = reports.generate.bind(reports)
  vi.spyOn(reports, 'generate').mockImplementation(async (...args) => { entered.resolve(); await release.promise; return original(...args) })
  const running = reports.runDue(preference.nextAt)
  await entered.promise
  const queued = reports.configureSchedule({ ...recurring, enabled: false })
  const rejection = expect(queued).rejects.toMatchObject({ code: 'EVOLUTION_DISPOSED' })
  const stopping = fiber.dispose()
  release.resolve()
  await Promise.all([running, stopping, rejection])
  await expect(reports.configureSchedule(recurring)).rejects.toMatchObject({ code: 'EVOLUTION_DISPOSED' })
})

it('rejects unsafe scheduler timestamps and invalid evidence thresholds', async () => {
  const { reports } = await setup()
  await expect(reports.runDue(NaN)).rejects.toMatchObject({ code: 'EVOLUTION_INVALID_WINDOW' })
  await expect(reports.configureSchedule({ ...recurring, minimumRecords: 101 })).rejects.toMatchObject({ code: 'EVOLUTION_INVALID_WINDOW' })
  await expect(reports.configureSchedule({ ...recurring, intervalMs: 1 })).rejects.toMatchObject({ code: 'EVOLUTION_INVALID_WINDOW' })
})

it('retains proposal edits across restart and requires approval of the edited text', async () => {
  const media = new MemoryMediaPool()
  const first = await setup({ media })
  const report = await first.reports.generate('writer', 0, 3)
  const proposal = report.proposals[0]!
  const edited = await first.reports.editProposal(report.id, proposal.id, 'Review the failure before retrying.', proposal.after, 'owner')
  expect(edited).toMatchObject({ state: 'review', selected: [], shadow: null, proposals: [{ after: 'Review the failure before retrying.', evidence: proposal.evidence }] })
  expect(edited.edits).toEqual([{ proposalId: proposal.id, before: proposal.after, after: 'Review the failure before retrying.', editor: 'owner', time: expect.any(Number) }])
  await expect(first.reports.editProposal(report.id, proposal.id, 'Stale change', proposal.after, 'owner')).rejects.toMatchObject({ code: 'EVOLUTION_INVALID_STATE' })
  await expect(first.reports.activate(report.id)).rejects.toMatchObject({ code: 'EVOLUTION_SHADOW_REQUIRED' })
  await first.ctx.fiber.dispose(); contexts.splice(contexts.indexOf(first.ctx), 1)
  const reopened = await setup({ media })
  expect(await reopened.reports.get(report.id)).toEqual(edited)
  await reopened.reports.review(report.id, 'approve', 'owner', [proposal.id])
  await expect(reopened.reports.editProposal(report.id, proposal.id, 'Unreviewed', 'Review the failure before retrying.', 'owner')).rejects.toMatchObject({ code: 'EVOLUTION_INVALID_STATE' })
})

it('blocks approval and activation after referenced measurements are removed', async () => {
  const rows = [record]
  const { reports } = await setup({ records: rows, runner: { evaluate: async () => passing } })
  const report = await reports.generate('writer', 0, 3)
  rows.splice(0)
  expect(await reports.missingEvidence(report.id)).toEqual([record.id])
  await expect(reports.review(report.id, 'approve', 'owner', report.proposals.map(row => row.id))).rejects.toMatchObject({ code: 'EVOLUTION_EVIDENCE_REQUIRED' })
  expect((await reports.get(report.id))?.state).toBe('review')
  rows.push(record)
  await reports.review(report.id, 'approve', 'owner', report.proposals.map(row => row.id))
  rows.splice(0)
  await expect(reports.shadowEvaluate(report.id)).rejects.toMatchObject({ code: 'EVOLUTION_EVIDENCE_REQUIRED' })
})


it('does not repeat rejected guidance for identical evidence after restart, but permits newly evidenced guidance', async () => {
  const media = new MemoryMediaPool()
  const first = await setup({ media })
  const report = await first.reports.generate('writer', 0, 3)
  await first.reports.review(report.id, 'reject', 'owner', [], 'Do not suggest this again without new evidence')
  await first.ctx.fiber.dispose(); contexts.splice(contexts.indexOf(first.ctx), 1)
  const reopened = await setup({ media })
  expect((await reopened.reports.generate('writer', 0, 4)).proposals).toEqual([])
  await reopened.ctx.fiber.dispose(); contexts.splice(contexts.indexOf(reopened.ctx), 1)
  const withNewEvidence = await setup({ media, records: [record, { ...record, id: 'new-evidence' as ExecutionRecordId, endedAt: 5 }] })
  expect((await withNewEvidence.reports.generate('writer', 0, 6)).proposals[0]?.evidence).toEqual([recordId, 'new-evidence'])
})

it('keeps a rejected edit distinct from a differently worded candidate', async () => {
  const { reports } = await setup()
  const report = await reports.generate('writer', 0, 3)
  const proposal = report.proposals[0]!
  await reports.editProposal(report.id, proposal.id, 'Ask before every retry', proposal.after, 'owner')
  await reports.review(report.id, 'reject', 'owner', [], 'This edited rule is too broad')
  expect((await reports.generate('writer', 0, 3)).proposals[0]?.after).toBe(proposal.after)
})


it('compares disjoint equal-length record windows and retains uncertain outcomes separately', async () => {
  const rows = [
    { ...record, id: 'previous-failure' as ExecutionRecordId, endedAt: 10 },
    { ...record, id: 'previous-unverified' as ExecutionRecordId, endedAt: 19, outcome: 'unverified' as const },
    { ...record, id: 'current-confirmed' as ExecutionRecordId, endedAt: 20, outcome: 'confirmed' as const },
    { ...record, id: 'current-retried' as ExecutionRecordId, endedAt: 21, outcome: 'retried' as const },
    { ...record, id: 'current-abandoned' as ExecutionRecordId, endedAt: 29, outcome: 'abandoned' as const },
    { ...record, id: 'after-window' as ExecutionRecordId, endedAt: 30 },
  ]
  const { reports } = await setup({ records: rows, observationMinimumRecords: 2 })
  expect(await reports.generate('writer', 20, 29)).toMatchObject({
    metrics: { total: 3, failed: 0, confirmed: 1, retried: 1, abandoned: 1, unverified: 0 },
    previousWindow: { since: 10, until: 19, metrics: { total: 2, failed: 1, unverified: 1, confirmed: 0 }, failureRateDelta: -0.5 },
  })
  expect((await reports.generate('writer', 40, 49)).previousWindow?.failureRateDelta).toBeNull()
})


it('flags measured predecessor regression for review only after both windows have enough records', async () => {
  const rows = [record]
  const { reports, ctx } = await setup({ records: rows, runner: { evaluate: async () => passing }, observationMinimumRecords: 2 })
  const revisions: { id: string; previous: string | null; createdAt: number; approvedBy: string; policies: readonly { target: string; text: string }[] }[] = []
  let active = 'base'
  ctx.provide('agentPresets', {
    currentVersion: () => active, revisionHistory: () => ({ active, revisions }),
    installRevision: async (_agent: string, revision: typeof revisions[number]) => { revisions.push(revision); active = revision.id },
  } as never)
  const report = await approved(reports); await reports.shadowEvaluate(report.id)
  const activated = await reports.activate(report.id); const start = activated.version.createdAt
  rows.push(
    { ...record, id: 'baseline-1' as ExecutionRecordId, versionId: 'base', startedAt: start - 3, endedAt: start - 2, outcome: 'confirmed' },
    { ...record, id: 'baseline-2' as ExecutionRecordId, versionId: 'base', startedAt: start - 2, endedAt: start - 1, outcome: 'unverified' },
    { ...record, id: 'candidate-1' as ExecutionRecordId, versionId: activated.version.id, startedAt: start, endedAt: start + 1 },
    { ...record, id: 'unrelated-failure' as ExecutionRecordId, versionId: 'another', startedAt: start - 2, endedAt: start - 1 },
  )
  expect(await reports.observe(report.id, start + 10)).toMatchObject({ comparison: 'insufficient', failureRateDelta: null, baseline: { total: 2, failed: 0 }, observed: { total: 1, failed: 1 } })
  rows.push({ ...record, id: 'candidate-2' as ExecutionRecordId, versionId: activated.version.id, startedAt: start, endedAt: start + 2 })
  expect(await reports.observe(report.id, start + 10)).toMatchObject({ comparison: 'rollback-review', failureRateDelta: 1, minimumRecords: 2, regressionThreshold: 0.1 })
  expect(active).toBe(activated.version.id)
  active = 'base'
  expect(await reports.observe(report.id, start + 10)).toMatchObject({ comparison: 'inactive', active: false })
})
