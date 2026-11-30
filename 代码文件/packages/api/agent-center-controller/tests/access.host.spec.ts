import { expect, it, vi } from 'vitest'
import { EvolutionError } from '@deepseek-ai/dsh-agent-evolution'
import { Context } from '@deepseek-ai/cordis'
import TypertRegistry from '@deepseek-ai/dsh-typert-registry'
import { AgentCenterController, ExecutionRecordController, EvolutionReportController, PlazaController, KnowledgeController, ConsumerHomeController } from '../src/index.ts'

it('denies a non-owner before reading private execution records', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  let read = false
  ctx.provide('executionRecords', { list: async () => { read = true; return { records: [] } } } as never)
  await ctx.plugin(ExecutionRecordController)
  try {
    const receiver = ctx.extend({ invocation: { peer: { principal: { kind: 'viewer' } } } as never })
    await expect(receiver.executionRecordController.list({})).rejects.toMatchObject({ code: 'remote-access/denied' })
    expect(read).toBe(false)
    expect(await ctx.executionRecordController.list({})).toEqual({ records: [] })
  } finally { await ctx.fiber.dispose() }
})

it('allows a team principal to read only privacy-safe execution aggregates', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  const aggregate = vi.fn().mockResolvedValue({ agentId: 'shared', total: 2, outcomes: { unverified: 1, failed: 1 }, inputTokens: { minimum: null, maximum: null }, outputTokens: { minimum: null, maximum: null }, tools: {}, toolFailures: 0, approvalWaitMs: null })
  ctx.provide('executionRecords', { aggregate, list: async () => ({ records: [] }) } as never)
  await ctx.plugin(ExecutionRecordController)
  try {
    const team = ctx.extend({ invocation: { peer: { principal: { kind: 'team' } } } as never })
    await expect(team.executionRecordController.aggregate({ agentId: 'shared', shared: true })).resolves.toMatchObject({ agentId: 'shared', total: 2 })
    expect(aggregate).toHaveBeenCalledWith('shared', undefined)
    const viewer = ctx.extend({ invocation: { peer: { principal: { kind: 'viewer' } } } as never })
    await expect(viewer.executionRecordController.aggregate({ agentId: 'shared', shared: true })).rejects.toMatchObject({ code: 'remote-access/denied' })
  } finally { await ctx.fiber.dispose() }
})

it('returns only public agent detail declarations to the owner', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  ctx.provide('agentPresets', {
    capabilityTools: async () => ['write_draft'],
    memoryGrants: () => ({ read: ['workspace'], write: [], automaticWrite: false }),
    list: async () => [{ id: 'writer', name: 'Writer', description: 'Writes drafts' }],
    compositionInventory: async () => [{ id: 'writer', rows: [{ moduleName: 'draft-tool', enabled: true }] }],
  } as never)
  await ctx.plugin(AgentCenterController)
  try {
    await expect(ctx.agentCenterController.detail({ agentId: 'writer' })).resolves.toMatchObject({
      id: 'writer', contract: { name: 'Writer', modules: ['draft-tool'] }, grants: { tools: ['write_draft'] }, memoryGrants: { read: ['workspace'], write: [], automaticWrite: false }, knowledgeCollections: [],
    })
    const receiver = ctx.extend({ invocation: { peer: { principal: { kind: 'viewer' } } } as never })
    await expect(receiver.agentCenterController.detail({ agentId: 'writer' })).rejects.toMatchObject({ code: 'remote-access/denied' })
  } finally { await ctx.fiber.dispose() }
})

it('derives report reviewer identity from the owner invocation and denies every report operation to other peers', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  const review = vi.fn().mockResolvedValue({ id: 'r', state: 'approved' })
  const generate = vi.fn().mockResolvedValue({ id: 'r', state: 'review' })
  ctx.provide('evolutionReports', {
    list: async () => [], get: async () => undefined, generate, review,
    shadowEvaluate: async () => ({ id: 'r' }), activate: async () => ({ report: { id: 'r' } }), rollback: async () => 'v1',
  } as never)
  await ctx.plugin(EvolutionReportController)
  try {
    await expect(ctx.evolutionReportController.generate({ agentId: 'writer', since: 0, until: 1 })).resolves.toMatchObject({ report: { state: 'review' } })
    const owner = ctx.extend({ invocation: { peer: { principal: { kind: 'owner' } } } as never })
    await owner.evolutionReportController.review({ reportId: 'r', decision: 'approve', reviewer: 'forged-user', selected: ['p'] })
    expect(review).toHaveBeenCalledExactlyOnceWith('r', 'approve', 'owner', ['p'], '')
    const receiver = ctx.extend({ invocation: { peer: { principal: { kind: 'viewer' } } } as never }).evolutionReportController
    const attempts = [
      () => receiver.list({ agentId: 'writer' }), () => receiver.get({ reportId: 'r' }),
      () => receiver.generate({ agentId: 'writer', since: 0, until: 1 }),
      () => receiver.review({ reportId: 'r', decision: 'approve', reviewer: 'owner' }),
      () => receiver.compare({ reportId: 'r' }), () => receiver.activate({ reportId: 'r' }),
      () => receiver.rollback({ agentId: 'writer', versionId: 'v1' }),
    ]
    for (const attempt of attempts) await expect(attempt()).rejects.toMatchObject({ code: 'remote-access/denied' })
    expect(review).toHaveBeenCalledTimes(1)
    expect(generate).toHaveBeenCalledTimes(1)
  } finally { await ctx.fiber.dispose() }
})

it('preserves stable report failure reasons for Remote clients', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  ctx.provide('evolutionReports', { activate: async () => { throw new EvolutionError('Revision writer unavailable', 'EVOLUTION_REVISION_UNAVAILABLE') } } as never)
  await ctx.plugin(EvolutionReportController)
  try {
    await expect(ctx.evolutionReportController.activate({ reportId: 'r' })).rejects.toMatchObject({ code: 'reports/operation-failed', details: { reason: 'EVOLUTION_REVISION_UNAVAILABLE' } })
  } finally { await ctx.fiber.dispose() }
})

it('requires confirmation when a plaza entry expands capabilities', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  ctx.provide('agentPlaza', {
    search: async () => ({ entries: [], rankingBasis: 'task' }), detail: async () => undefined,
    install: async () => ({ diff: { addedTools: ['web'], removedTools: [], memoryExpanded: true, requiresConfirmation: true } }),
    confirmInstall: async () => ({ installed: true }), report: async () => ({ id: 'report' }),
  } as never)
  await ctx.plugin(PlazaController)
  try {
    await expect(ctx.plazaController.install({ entryId: 'entry', version: '1' })).resolves.toMatchObject({ diff: { requiresConfirmation: true, memoryExpanded: true } })
    await expect(ctx.plazaController.confirmInstall({ entryId: 'entry', version: '1' })).resolves.toEqual({ installed: true })
    const receiver = ctx.extend({ invocation: { peer: { principal: { kind: 'viewer' } } } as never })
    await expect(receiver.plazaController.updates()).rejects.toMatchObject({ code: 'remote-access/denied' })
    await expect(receiver.plazaController.subscribe({ entryId: 'entry', enabled: true })).rejects.toMatchObject({ code: 'remote-access/denied' })
    await expect(receiver.plazaController.reviewExecution({ entryId: 'entry', recordId: 'r', rating: 5, comment: 'forged' })).rejects.toMatchObject({ code: 'remote-access/denied' })
    await expect(receiver.plazaController.install({ entryId: 'entry', version: '1' })).rejects.toMatchObject({ code: 'remote-access/denied' })
  } finally { await ctx.fiber.dispose() }
})

it('keeps knowledge collections owner-only before invoking the service', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  let read = false
  ctx.provide('knowledge', { collections: async () => { read = true; return [] }, health: async () => ({ reachable: true, maintainerless: false, expiredShares: 0 }) } as never)
  await ctx.plugin(KnowledgeController)
  try {
    const receiver = ctx.extend({ invocation: { peer: { principal: { kind: 'viewer' } } } as never })
    await expect(receiver.knowledgeController.collections({ tier: 'personal' })).rejects.toMatchObject({ code: 'remote-access/denied' })
    expect(read).toBe(false)
    await expect(ctx.knowledgeController.collections({ tier: 'personal' })).resolves.toMatchObject({ collections: [], health: { reachable: true } })
  } finally { await ctx.fiber.dispose() }
})

it('lists only installed agents with an explicit collection grant', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  ctx.provide('agentPresets', { list: async () => [{ id: 'writer', name: 'Writer' }, { id: 'reviewer', name: 'Reviewer' }] } as never)
  ctx.provide('knowledge', { agentGrant: async (id: string) => id === 'writer' ? { agentId: id, collections: ['runbooks'], approvedBy: 'owner', updatedAt: 1 } : null } as never)
  await ctx.plugin(KnowledgeController)
  try {
    await expect(ctx.knowledgeController.referencingAgents({ collectionId: 'runbooks' })).resolves.toEqual({ agents: [{ id: 'writer', name: 'Writer' }] })
    const viewer = ctx.extend({ invocation: { peer: { principal: { kind: 'viewer' } } } as never })
    await expect(viewer.knowledgeController.referencingAgents({ collectionId: 'runbooks' })).rejects.toMatchObject({ code: 'remote-access/denied' })
  } finally { await ctx.fiber.dispose() }
})

it('binds knowledge sharing confirmation to the reviewed audience and purpose', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  const share = vi.fn().mockResolvedValue({ id: 'grant' })
  ctx.provide('knowledge', { governance: async () => ({ shares: [] }), share } as never)
  await ctx.plugin(KnowledgeController)
  try {
    const request = { collectionId: 'notes', access: { kind: 'people' as const, subjects: ['reader'] }, purpose: 'reference' as const }
    await expect(ctx.knowledgeController.share(request)).rejects.toMatchObject({ code: 'knowledge/confirmation-required' })
    const preview = await ctx.knowledgeController.previewShare(request)
    expect(preview.audience).toBe(1)
    await expect(ctx.knowledgeController.share({ ...request, purpose: 'publish', confirmation: preview.confirmation })).rejects.toMatchObject({ code: 'knowledge/confirmation-required' })
    await expect(ctx.knowledgeController.share({ ...request, confirmation: preview.confirmation })).resolves.toEqual({ grant: { id: 'grant' } })
    expect(share).toHaveBeenCalledTimes(1)
    const viewer = ctx.extend({ invocation: { peer: { principal: { kind: 'viewer' } } } as never })
    await expect(viewer.knowledgeController.previewShare(request)).rejects.toMatchObject({ code: 'remote-access/denied' })
  } finally { await ctx.fiber.dispose() }
})


it('returns owner dashboard metadata and denies viewers before reading private work', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  const list = vi.fn().mockResolvedValue([])
  ctx.provide('agentPresets', { list } as never)
  ctx.provide('agents', { list: () => [] } as never)
  ctx.provide('executionRecords', { list: async () => ({ records: [] }) } as never)
  ctx.provide('evolutionReports', { list: async () => [] } as never)
  ctx.provide('knowledge', { health: async () => ({ reachable: true, maintainerless: true, expiredShares: 2 }) } as never)
  ctx.provide('typertGateway', { getPendingRemoteEvents: () => [{ agentId: 'waiting-session', event: 'approval/request' }, { agentId: 'waiting-session', event: 'user-questions/request' }] } as never)
  await ctx.plugin(ConsumerHomeController)
  try {
    const viewer = ctx.extend({ invocation: { peer: { principal: { kind: 'viewer' } } } as never })
    await expect(viewer.consumerHomeController.summary()).rejects.toMatchObject({ code: 'remote-access/denied' })
    expect(list).not.toHaveBeenCalled()
    expect(await ctx.consumerHomeController.summary()).toMatchObject({ waiting: [{ sessionId: 'waiting-session', approvals: 1, questions: 1 }], running: [], recent: [], pendingReports: [], knowledge: [{ tier: 'personal', maintainerless: true, expiredShares: 2 }, { tier: 'organization' }, { tier: 'enterprise' }] })
  } finally { await ctx.fiber.dispose() }
})

it('pages knowledge metadata and refuses stale cursors and oversized pages', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  const list = vi.fn(async () => ({ items: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }))
  ctx.provide('knowledge', { list } as never)
  await ctx.plugin(KnowledgeController)
  try {
    expect(await ctx.knowledgeController.list({ collectionId: 'collection', limit: 2 })).toEqual({ items: [{ id: 'a' }, { id: 'b' }], nextCursor: 'b' })
    expect(await ctx.knowledgeController.list({ collectionId: 'collection', limit: 2, cursor: 'b', query: 'rules' })).toEqual({ items: [{ id: 'c' }] })
    expect(list).toHaveBeenLastCalledWith('collection', 'rules')
    await expect(ctx.knowledgeController.list({ collectionId: 'collection', cursor: 'missing' })).rejects.toMatchObject({ code: 'knowledge/invalid-page' })
    await expect(ctx.knowledgeController.list({ collectionId: 'collection', limit: 101 })).rejects.toMatchObject({ code: 'knowledge/invalid-page' })
  } finally { await ctx.fiber.dispose() }
})

it('requires renewed confirmation for expanded preset knowledge access and denies viewers', async () => {
  const ctx = new Context()
  await ctx.plugin(TypertRegistry)
  let collections: readonly string[] = []
  const setAgentGrant = vi.fn(async (_id: string, next: readonly string[]) => { collections = next; return { agentId: 'standard', collections } })
  ctx.provide('agentPresets', { list: async () => [{ id: 'standard' }] } as never)
  ctx.provide('knowledge', { agentGrant: async () => ({ collections }), setAgentGrant } as never)
  await ctx.plugin(KnowledgeController)
  try {
    const request = { agentId: 'standard', collections: ['one'] }
    await expect(ctx.knowledgeController.setAgentGrant(request)).rejects.toMatchObject({ code: 'knowledge/confirmation-required' })
    const preview = await ctx.knowledgeController.previewAgentGrant(request)
    expect(preview.added).toEqual(['one'])
    await expect(ctx.knowledgeController.setAgentGrant({ ...request, collections: ['two'], confirmation: preview.confirmation })).rejects.toMatchObject({ code: 'knowledge/confirmation-required' })
    await ctx.knowledgeController.setAgentGrant({ ...request, confirmation: preview.confirmation })
    expect(collections).toEqual(['one'])
    await ctx.knowledgeController.setAgentGrant({ ...request, collections: [] })
    expect(collections).toEqual([])
    const viewer = ctx.extend({ invocation: { peer: { principal: { kind: 'viewer' } } } as never })
    await expect(viewer.knowledgeController.previewAgentGrant(request)).rejects.toMatchObject({ code: 'remote-access/denied' })
  } finally { await ctx.fiber.dispose() }
})
