/** Real preset mounting and persistence behind report activation; only the shadow model is substituted. */
import { afterEach, expect, it } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import { assembleContextFor } from '@deepseek-ai/dsh-agent'
import { SessionId } from '@deepseek-ai/dsh-session'
import { renderPrompt } from '@deepseek-ai/dsh-system-prompt'
import { harness, declare, contribution, agentOn } from '../../../preset/agent-preset-registry/tests/harness.ts'
import { MemoryMediaPool } from '../../../storage/storage-domain/tests/helpers/memory-backend.ts'
import EvolutionReports from '../src/index.ts'
import type { ExecutionRecord, ExecutionRecordId } from '@deepseek-ai/dsh-execution-records/types'
import type { VersionId } from '../src/types.ts'

const contexts: Context[] = []
afterEach(async () => { for (const ctx of contexts.splice(0)) await ctx.fiber.dispose() })
const recordId = 'failed-turn' as ExecutionRecordId
const record: ExecutionRecord = { id: recordId, agentId: 'standard', sessionId: SessionId('source'), versionId: null,
  turn: 1, startedAt: 1, endedAt: 2, startSeq: 0, endSeq: 1, outcome: 'failed', reason: 'error', trigger: 'human',
  inputTokens: 10, outputTokens: 2, toolCalls: { read: 1 }, toolFailures: 1, approvalWaitMs: 0, approvalRejected: 0 }
async function setup(media = new MemoryMediaPool()) {
  const ctx = await harness({ media }); contexts.push(ctx)
  await declare(ctx, contribution('standard'))
  ctx.provide('executionRecords', { get: async (id: string) => id === record.id ? record : undefined, list: async () => ({ records: [record] }) } as never)
  ctx.provide('evolutionShadowRunner', { evaluate: async () => ({ passed: true, reason: 'fixture-comparison', comparisons: [
    { recordId, baseline: 'retry', shadow: 'inspect', withinRadius: true },
  ] }) })
  await ctx.plugin(EvolutionReports)
  return ctx
}
async function approved(ctx: Context) {
  const report = await ctx.evolutionReports.generate('standard', 0, 3)
  await ctx.evolutionReports.review(report.id, 'approve', 'owner', report.proposals.map(row => row.id))
  return ctx.evolutionReports.shadowEvaluate(report.id)
}

it('activates selected behavior, keeps evidence linkage across restart and rolls back to base', async () => {
  const media = new MemoryMediaPool(); const ctx = await setup(media)
  const report = await approved(ctx)
  const result = await ctx.evolutionReports.activate(report.id)
  expect(result.report).toMatchObject({ state: 'effective', versionId: result.version.id })
  const agent = await agentOn(ctx, 'revised')
  expect(renderPrompt(await ctx.systemPrompt.assemble(assembleContextFor(agent)))).toContain(report.proposals[0]!.after)
  expect((await ctx.evolutionReports.activate(report.id)).version.id).toBe(result.version.id)
  await ctx.fiber.dispose(); contexts.splice(contexts.indexOf(ctx), 1)
  const restored = await setup(media)
  expect(await restored.evolutionReports.activeVersion('standard')).toBe(result.version.id)
  expect((await restored.evolutionReports.get(report.id))?.state).toBe('effective')
  await restored.evolutionReports.rollback('standard', 'base' as VersionId)
  const base = await agentOn(restored, 'base-restored')
  expect(renderPrompt(await restored.systemPrompt.assemble(assembleContextFor(base)))).not.toContain(report.proposals[0]!.after)
  await expect(restored.evolutionReports.activate(report.id)).rejects.toMatchObject({ code: 'EVOLUTION_INVALID_STATE' })
  await restored.evolutionReports.rollback('standard', result.version.id)
  expect(await restored.evolutionReports.activeVersion('standard')).toBe(result.version.id)
})

it('refuses a report generated against a replaced baseline', async () => {
  const ctx = await setup()
  const first = await approved(ctx); const stale = await approved(ctx)
  await ctx.evolutionReports.activate(first.id)
  await expect(ctx.evolutionReports.activate(stale.id)).rejects.toThrow('changed')
  expect((await ctx.evolutionReports.get(stale.id))?.state).toBe('approved')
})

it('pins the baseline before asynchronous evidence collection', async () => {
  const ctx = await setup()
  const entered = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  const original = ctx.executionRecords.list
  ctx.executionRecords.list = async () => { entered.resolve(); await release.promise; return { records: [record] } }
  try {
    const pending = ctx.evolutionReports.generate('standard', 0, 3)
    await entered.promise
    await ctx.agentPresets.installRevision('standard', { id: 'concurrent', previous: 'base', createdAt: 3, approvedBy: 'owner', policies: [] })
    release.resolve()
    expect((await pending).baseVersionId).toBe('base')
  } finally { release.resolve(); ctx.executionRecords.list = original }
})
