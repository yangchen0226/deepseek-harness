import { afterEach, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import Storage from '@deepseek-ai/dsh-storage'
import { DomainFacility } from '@deepseek-ai/dsh-storage-domain'
import { MemoryMediaPool, MemoryStorageBackend } from '../../../storage/storage-domain/tests/helpers/memory-backend.ts'
import Knowledge from '../src/index.ts'

const contexts: Context[] = []
afterEach(async () => { vi.useRealTimers(); for (const ctx of contexts.splice(0)) await ctx.fiber.dispose() })
async function setup(media = new MemoryMediaPool()) {
  const ctx = new Context(); contexts.push(ctx)
  await ctx.plugin(Storage)
  ctx.storage.backend.register('memory', new MemoryStorageBackend(media))
  ctx.provide('storageDomain', new DomainFacility(ctx, { backend: 'memory' }))
  await ctx.plugin(Knowledge)
  return ctx
}

it('keeps promotion as a proposal until a reviewer approves it and preserves provenance', async () => {
  const ctx = await setup(); const domain = ctx.knowledge
  const sourceCollection = await domain.createCollection('personal', 'Personal', ['owner'])
  const destinationCollection = await domain.createCollection('organization', 'Org', ['owner'])
  const item = await domain.createItem(sourceCollection.id, 'Process', 'approved process', 'internal')
  const proposal = await domain.promote(item.id, 'organization')
  expect(proposal.state).toBe('pending')
  await expect(domain.item(item.id)).resolves.toMatchObject({ item: { collectionId: sourceCollection.id } })
  const approved = await domain.reviewPromotion(proposal.id, 'approve', 'owner')
  expect(approved.appliedItemId).toBeTruthy()
  const promoted = await domain.item(approved.appliedItemId!)
  expect(promoted?.item.collectionId).toBe(destinationCollection.id)
  expect(promoted?.versions[0]?.provenance).toMatchObject({ sourceItemId: item.id, sourceVersionId: item.activeVersionId, sourceTier: 'personal' })
})

it('requires explicit sensitivity classification before promotion', async () => {
  const { knowledge } = await setup()
  const source = await knowledge.createCollection('personal', 'Unclassified', ['owner'])
  const destination = await knowledge.createCollection('organization', 'Shared', ['owner'])
  const item = await knowledge.createItem(source.id, 'Unclear', 'Needs review', 'unknown')
  await expect(knowledge.promote(item.id, 'organization', '', destination.id)).rejects.toMatchObject({ code: 'KNOWLEDGE_INVALID_REQUEST' })
  const classified = await knowledge.createItem(source.id, 'Classified', 'Safe to share', 'internal')
  await expect(knowledge.promote(classified.id, 'organization', '', destination.id)).resolves.toMatchObject({ state: 'pending' })
})

it('keeps access and purpose independent and reports expired grants', async () => {
  const ctx = await setup()
  const domain = ctx.knowledge
  const collection = await domain.createCollection('personal', 'Personal', ['owner'])
  vi.useFakeTimers({ toFake: ['Date'] })
  const now = Date.now()
  await expect(domain.share(collection.id, { kind: 'private', subjects: [] }, 'reference', now - 1)).rejects.toMatchObject({ code: 'KNOWLEDGE_INVALID_REQUEST' })
  await expect(domain.share(collection.id, { kind: 'private', subjects: [] }, 'reference', now + 1000)).resolves.toMatchObject({ purpose: 'reference', audience: 1 })
  vi.setSystemTime(now + 1001)
  await expect(domain.share(collection.id, { kind: 'organization', subjects: ['reader'] }, 'reference')).rejects.toThrow('Personal')
  await expect(domain.health('personal')).resolves.toMatchObject({ reachable: true, expiredShares: 1 })
})

it('pins promotion to an explicit collection and source version and requires its maintainer', async () => {
  const { knowledge } = await setup()
  const source = await knowledge.createCollection('personal', 'Notes', ['owner'])
  const target = await knowledge.createCollection('organization', 'Policy', ['reviewer'])
  await knowledge.createCollection('organization', 'Other', ['owner'])
  const item = await knowledge.createItem(source.id, 'Policy', 'Original', 'internal')
  await expect(knowledge.promote(item.id, 'organization')).rejects.toThrow('explicit destination')
  const proposal = await knowledge.promote(item.id, 'organization', '', target.id)
  await knowledge.revise(item.id, 'Unreviewed update', item.activeVersionId)
  await expect(knowledge.reviewPromotion(proposal.id, 'approve', 'owner')).rejects.toThrow('maintain')
  const reviewed = await knowledge.reviewPromotion(proposal.id, 'approve', 'reviewer')
  expect((await knowledge.item(reviewed.appliedItemId!))?.versions[0]?.content).toBe('Original')
  expect((await knowledge.item(item.id))?.versions).toHaveLength(2)
})

it('enforces purpose, expiry and revocation while resolving the cited historical version', async () => {
  const { knowledge } = await setup()
  const collection = await knowledge.createCollection('personal', 'Notes', ['owner'])
  const item = await knowledge.createItem(collection.id, 'Rules', 'Old rules')
  const grant = await knowledge.share(collection.id, { kind: 'people', subjects: ['reader'] }, 'reference')
  await knowledge.revise(item.id, 'New rules', item.activeVersionId)
  expect(await knowledge.citation(item.id, item.activeVersionId, 'reader', 'reference')).toMatchObject({ stale: true, version: { content: 'Old rules' } })
  await expect(knowledge.citation(item.id, item.activeVersionId, 'reader', 'publish')).rejects.toThrow('denied')
  await expect(knowledge.revoke(grant.id)).resolves.toEqual({ revoked: true, affectedCitations: 1 })
  await expect(knowledge.revoke(grant.id)).resolves.toEqual({ revoked: true, affectedCitations: 0 })
  await expect(knowledge.citation(item.id, item.activeVersionId, 'reader', 'reference')).rejects.toThrow('denied')
  vi.useFakeTimers({ toFake: ['Date'] })
  const now = Date.now()
  await knowledge.share(collection.id, { kind: 'people', subjects: ['reader'] }, 'reference', now + 1000)
  vi.setSystemTime(now + 1001)
  await expect(knowledge.citation(item.id, item.activeVersionId, 'reader', 'reference')).rejects.toThrow('denied')
})

it('queries exactly one index snapshot and restores previous citations on rollback', async () => {
  const { knowledge } = await setup()
  const collection = await knowledge.createCollection('personal', 'Notes', ['owner'])
  const item = await knowledge.createItem(collection.id, 'Versioned rules', 'Old value')
  const first = await knowledge.reindex(collection.id)
  const next = await knowledge.revise(item.id, 'New value', item.activeVersionId)
  expect((await knowledge.search(collection.id, 'old', 'owner', 'reference'))[0]?.version.id).toBe(item.activeVersionId)
  await knowledge.reindex(collection.id)
  expect(await knowledge.search(collection.id, 'old', 'owner', 'reference')).toEqual([])
  expect((await knowledge.search(collection.id, 'new', 'owner', 'reference'))[0]?.version.id).toBe(next.id)
  await knowledge.rollbackIndex(collection.id, first.toVersion)
  expect((await knowledge.search(collection.id, 'old', 'owner', 'reference'))[0]?.stale).toBe(true)
})

it('keeps a partially persisted promotion hidden until its review commits', async () => {
  const media = new MemoryMediaPool(); const { knowledge } = await setup(media)
  const source = await knowledge.createCollection('personal', 'Notes', ['owner'])
  const destination = await knowledge.createCollection('organization', 'Shared', ['owner'])
  const item = await knowledge.createItem(source.id, 'Rules', 'Reviewed text', 'internal')
  const proposal = await knowledge.promote(item.id, 'organization', '', destination.id)
  const original = media.consumeInjectedFailure.bind(media)
  let writes = 0
  media.consumeInjectedFailure = () => { if (++writes === 3) throw new Error('Review commit failed'); original() }
  await expect(knowledge.reviewPromotion(proposal.id, 'approve', 'owner')).rejects.toThrow('Review commit failed')
  expect((await knowledge.list(destination.id)).items).toEqual([])
  media.consumeInjectedFailure = original
  const committed = await knowledge.reviewPromotion(proposal.id, 'approve', 'owner')
  expect((await knowledge.list(destination.id)).items.map(row => row.id)).toEqual([committed.appliedItemId])
})

it('counts distinct persisted references only when the last applicable grant is revoked', async () => {
  const media = new MemoryMediaPool()
  const { knowledge } = await setup(media)
  const collection = await knowledge.createCollection('personal', 'Shared rules', ['owner'])
  const item = await knowledge.createItem(collection.id, 'Rules', 'Keep reviewed references')
  const first = await knowledge.share(collection.id, { kind: 'people', subjects: ['reader'] }, 'reference')
  const second = await knowledge.share(collection.id, { kind: 'people', subjects: ['reader'] }, 'reference')
  await knowledge.citation(item.id, item.activeVersionId, 'reader', 'reference')
  await knowledge.citation(item.id, item.activeVersionId, 'reader', 'reference')
  await knowledge.citation(item.id, item.activeVersionId, 'owner', 'reference')
  await expect(knowledge.revoke(first.id)).resolves.toEqual({ revoked: true, affectedCitations: 0 })
  await contexts[contexts.length - 1]!.fiber.dispose()
  const reopened = await setup(media)
  await expect(reopened.knowledge.revoke(second.id)).resolves.toEqual({ revoked: true, affectedCitations: 1 })
  await expect(reopened.knowledge.citation(item.id, item.activeVersionId, 'owner', 'reference')).resolves.toMatchObject({ item: { id: item.id } })
})

it('requires expiry for external tenant sharing and retains an audit trail through revocation', async () => {
  const { knowledge } = await setup()
  const collection = await knowledge.createCollection('organization', 'External policy', ['owner'])
  await expect(knowledge.share(collection.id, { kind: 'people', subjects: ['reader'] }, 'reference', null, undefined, { tenantId: 'tenant-b', subjects: ['external-user'] })).rejects.toMatchObject({ code: 'KNOWLEDGE_INVALID_REQUEST' })
  const grant = await knowledge.share(collection.id, { kind: 'people', subjects: ['reader'] }, 'reference', Date.now() + 10000, undefined, { tenantId: 'tenant-b', subjects: ['external-user'] })
  expect((await knowledge.governance(collection.id)).audits).toHaveLength(1)
  await knowledge.revoke(grant.id)
  expect((await knowledge.governance(collection.id)).audits.map(row => row.action)).toEqual(['created', 'revoked'])
})

it('matches an external citation only when the tenant-qualified principal is authorized', async () => {
  const { knowledge } = await setup()
  const collection = await knowledge.createCollection('organization', 'Tenant policy', ['owner'])
  const item = await knowledge.createItem(collection.id, 'Policy', 'tenant rule', 'internal')
  const grant = await knowledge.share(collection.id, { kind: 'people', subjects: ['reader'] }, 'reference', Date.now() + 10000, undefined, { tenantId: 'tenant-b', subjects: ['external-user'] })
  await expect(knowledge.citation(item.id, item.activeVersionId, 'tenant-a:external-user', 'reference')).rejects.toMatchObject({ code: 'KNOWLEDGE_ACCESS_DENIED' })
  await expect(knowledge.citation(item.id, item.activeVersionId, 'tenant-b:external-user', 'reference')).resolves.toMatchObject({ item: { id: item.id } })
  await knowledge.revoke(grant.id)
})

it('checks reviewed sharing state inside the collection write queue', async () => {
  const ctx = await setup()
  const collection = await ctx.knowledge.createCollection('personal', 'Sharing review', ['owner'])
  const reviewed = (await ctx.knowledge.governance(collection.id)).shares
  const requests = await Promise.allSettled([
    ctx.knowledge.share(collection.id, { kind: 'people', subjects: ['alice'] }, 'reference', null, reviewed),
    ctx.knowledge.share(collection.id, { kind: 'people', subjects: ['bob'] }, 'reference', null, reviewed),
  ])
  expect(requests.map(result => result.status)).toEqual(['fulfilled', 'rejected'])
  expect((await ctx.knowledge.governance(collection.id)).shares.map(row => row.access.subjects)).toEqual([['alice']])
})

it('keeps the previous index active when a fixed retrieval check loses its expected item', async () => {
  const { knowledge } = await setup()
  const collection = await knowledge.createCollection('personal', 'Quality checks', ['owner'])
  const item = await knowledge.createItem(collection.id, 'Procedure', 'approved procedure')
  const first = await knowledge.reindex(collection.id)
  await knowledge.setQueryChecks(collection.id, [{ query: 'approved', expectedItemIds: [item.id], maxRank: 1 }])
  await knowledge.revise(item.id, 'changed procedure', item.activeVersionId)
  const failed = await knowledge.reindex(collection.id)
  expect(failed).toMatchObject({ state: 'failed', fromVersion: first.toVersion, evaluation: { passed: false, checked: 1, failures: ['approved'] } })
  expect((await knowledge.search(collection.id, 'approved', 'owner', 'reference'))[0]?.version.id).toBe(item.activeVersionId)
})

it.each([2, 3])('reconciles an interrupted index build at durable write %i on reopen', async (failureWrite) => {
  const media = new MemoryMediaPool()
  const ctx = await setup(media)
  const collection = await ctx.knowledge.createCollection('personal', 'Recovery', ['owner'])
  const item = await ctx.knowledge.createItem(collection.id, 'Rules', 'original')
  const baseline = await ctx.knowledge.reindex(collection.id)
  await ctx.knowledge.revise(item.id, 'replacement', item.activeVersionId)
  const original = media.consumeInjectedFailure.bind(media)
  let writes = 0
  media.consumeInjectedFailure = () => { if (++writes === failureWrite) throw new Error('Interrupted index commit'); original() }
  await expect(ctx.knowledge.reindex(collection.id)).rejects.toThrow('Interrupted index commit')
  media.consumeInjectedFailure = original
  const interrupted = (await ctx.knowledge.governance(collection.id)).jobs.find(job => job.state === 'running')!
  expect(interrupted).toBeDefined()
  await ctx.fiber.dispose()
  contexts.splice(contexts.indexOf(ctx), 1)
  const reopened = await setup(media)
  const recovered = (await reopened.knowledge.governance(collection.id)).jobs.find(job => job.id === interrupted.id)
  expect(recovered?.state).toBe(failureWrite === 2 ? 'failed' : 'ready')
  expect((await reopened.knowledge.search(collection.id, '', 'owner', 'reference'))[0]?.version.content).toBe(failureWrite === 2 ? 'original' : 'replacement')
  await reopened.knowledge.rollbackIndex(collection.id, baseline.toVersion)
  expect((await reopened.knowledge.search(collection.id, '', 'owner', 'reference'))[0]?.version.content).toBe('original')
})

it('persists preset collection grants, rejects stale changes and requires a maintainer', async () => {
  const media = new MemoryMediaPool()
  const ctx = await setup(media)
  const collection = await ctx.knowledge.createCollection('personal', 'Agent references', ['owner'])
  expect(await ctx.knowledge.agentGrant('standard')).toBeNull()
  await expect(ctx.knowledge.setAgentGrant('standard', [collection.id], 'stranger', [])).rejects.toMatchObject({ code: 'KNOWLEDGE_ACCESS_DENIED' })
  await ctx.knowledge.setAgentGrant('standard', [collection.id], 'owner', [])
  await expect(ctx.knowledge.setAgentGrant('standard', [], 'owner', [])).rejects.toMatchObject({ code: 'KNOWLEDGE_CONFLICT' })
  await ctx.fiber.dispose(); contexts.splice(contexts.indexOf(ctx), 1)
  const reopened = await setup(media)
  expect(await reopened.knowledge.agentGrant('standard')).toMatchObject({ collections: [collection.id], approvedBy: 'owner' })
  expect(await reopened.knowledge.setAgentGrant('standard', [], 'owner', [collection.id])).toMatchObject({ collections: [] })
})

it('returns explicit unavailable maintainer identities when no team directory is installed', async () => {
  const { knowledge } = await setup()
  const collection = await knowledge.createCollection('organization', 'Team policy', ['alice', 'bob'])
  expect(collection.maintainerResolution).toBe('unavailable')
  await expect(knowledge.maintainers(collection.id)).resolves.toEqual([
    { principal: 'alice', displayName: null, status: 'unavailable' },
    { principal: 'bob', displayName: null, status: 'unavailable' },
  ])
})

it('uses the host directory only for display names and preserves unresolved principals', async () => {
  const ctx = await setup()
  ctx.provide('knowledgeDirectory', { resolve: async principals => principals.map(principal => principal === 'alice' ? { principal, displayName: 'Alice', status: 'resolved' as const } : { principal, displayName: null, status: 'unavailable' as const }) })
  const collection = await ctx.knowledge.createCollection('organization', 'Team policy', ['alice', 'bob'])
  expect(collection.maintainerResolution).toBe('available')
  await expect(ctx.knowledge.maintainers(collection.id)).resolves.toEqual([
    { principal: 'alice', displayName: 'Alice', status: 'resolved' },
    { principal: 'bob', displayName: null, status: 'unavailable' },
  ])
})
