import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { JsonStorageBackend } from '@deepseek-ai/dsh-storage-json'
import { afterEach, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { SessionId, SessionStore } from '@deepseek-ai/dsh-session'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import Storage from '@deepseek-ai/dsh-storage'
import { DomainFacility } from '@deepseek-ai/dsh-storage-domain'
import { MemoryMediaPool, MemoryStorageBackend } from '../../../storage/storage-domain/tests/helpers/memory-backend.ts'
import ExecutionRecords from '../src/index.ts'

const contexts: Context[] = []
afterEach(async () => { for (const ctx of contexts.splice(0)) await ctx.fiber.dispose() })
async function setup(media: MemoryMediaPool | string) {
  const ctx = new Context(); contexts.push(ctx)
  await ctx.plugin(Storage)
  ctx.storage.backend.register('memory', typeof media === 'string' ? new JsonStorageBackend(media) : new MemoryStorageBackend(media))
  ctx.provide('storageDomain', new DomainFacility(ctx, { backend: 'memory' }))
  await ctx.plugin(SessionProjectionRegistry)
  await ctx.plugin(SessionStore)
  // This repository only observes the preset selected in durable events.
  ctx.provide('agentPresets', {} as never)
  ctx.provide('agents', { get: () => undefined } as never)
  const fiber = await ctx.plugin(ExecutionRecords)
  return { ctx, fiber }
}
it('persists one immutable closure and does not equate model completion with success', async () => {
  const media = new MemoryMediaPool()
  const { ctx } = await setup(media)
  const session = ctx.sessions.create(SessionId('execution-test'), { meta: { agentPreset: 'memory' } })
  const start = session.append('turn/start', { turn: 1 })
  ctx.emit('session/event', session, start)
  const end = session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
  ctx.emit('session/event', session, end)
  ctx.emit('session/event', session, end)
  const page = await ctx.executionRecords.list({})
  expect(page.records).toHaveLength(1)
  expect(page.records[0]?.id).toMatch(/^[a-zA-Z0-9_-]+$/)
  expect(page.records[0]).toMatchObject({ agentId: 'memory', outcome: 'unverified', inputTokens: null, turn: 1 })
  expect(await ctx.executionRecords.list({ outcome: 'failed' })).toEqual({ records: [] })
  await expect(ctx.executionRecords.list({ limit: 0 })).rejects.toThrow('limit')
  await ctx.fiber.dispose(); contexts.splice(contexts.indexOf(ctx), 1)
  const reopened = await setup(media)
  expect(await reopened.ctx.executionRecords.list({})).toEqual(page)
})

it('returns privacy-safe aggregate totals without session or memory evidence fields', async () => {
  const { ctx } = await setup(new MemoryMediaPool())
  const session = ctx.sessions.create(SessionId('aggregate'), { meta: { agentPreset: 'shared' } })
  for (const event of session.append([['turn/start', { turn: 1 }], ['tool/call', { turn: 1, step: 1, callId: 'call-1' as never, name: 'search', arguments: 'private' }], ['turn/end', { turn: 1, reason: { kind: 'completed' } }]])) ctx.emit('session/event', session, event)
  const aggregate = await ctx.executionRecords.aggregate('shared')
  expect(aggregate).toMatchObject({ agentId: 'shared', total: 1, outcomes: { unverified: 1 }, tools: { search: 1 } })
  expect(JSON.stringify(aggregate)).not.toContain('sessionId')
  expect(JSON.stringify(aggregate)).not.toContain('evidence')
})

it('writes and reopens session-turn ids on the filesystem backend', async () => {
  const root = await mkdtemp(join(tmpdir(), 'execution-records-'))
  try {
    const { ctx } = await setup(root)
    const session = ctx.sessions.create(SessionId('session-with-hyphens'), { meta: { agentPreset: 'memory' } })
    ctx.emit('session/event', session, session.append('turn/start', { turn: 1 }))
    ctx.emit('session/event', session, session.append('turn/end', { turn: 1, reason: { kind: 'completed' } }))
    const page = await ctx.executionRecords.list({})
    expect(page.records).toHaveLength(1)
    await ctx.fiber.dispose(); contexts.splice(contexts.indexOf(ctx), 1)
    const reopened = await setup(root)
    expect(await reopened.ctx.executionRecords.get(page.records[0]!.id)).toEqual(page.records[0])
    await reopened.ctx.fiber.dispose(); contexts.splice(contexts.indexOf(reopened.ctx), 1)
  } finally { await rm(root, { recursive: true, force: true }) }
})

it('keeps each closure attributable when consecutive turns commit in one batch', async () => {
  const { ctx } = await setup(new MemoryMediaPool())
  const session = ctx.sessions.create(SessionId('batch-turns'), { meta: { agentPreset: 'memory' } })
  session.append([
    ['turn/start', { turn: 1 }], ['turn/end', { turn: 1, reason: { kind: 'completed' } }],
    ['turn/start', { turn: 2 }], ['turn/end', { turn: 2, reason: { kind: 'completed' } }],
  ])
  expect((await ctx.executionRecords.list({})).records.map(record => record.turn).sort()).toEqual([1, 2])
})

it('appends outcome corrections, preserves originals and applies retention to the whole chain', async () => {
  const { ctx } = await setup(new MemoryMediaPool())
  const session = ctx.sessions.create(SessionId('confirmation'), { meta: { agentPreset: 'memory' } })
  session.append([['turn/start', { turn: 1 }], ['turn/end', { turn: 1, reason: { kind: 'completed' } }]])
  const original = (await ctx.executionRecords.list({})).records[0]!
  const corrected = await ctx.executionRecords.confirm(original.id, 'confirmed', 'owner')
  expect((await ctx.executionRecords.get(original.id))?.outcome).toBe('unverified')
  expect((await ctx.executionRecords.list({})).records).toEqual([corrected])
  await expect(ctx.executionRecords.confirm(original.id, 'abandoned', 'owner')).rejects.toThrow('successor')
  const until = Date.now() + 60000
  await ctx.executionRecords.retain(original.id, until, 'owner')
  expect(await ctx.executionRecords.retention(corrected.id)).toEqual({ until, principal: 'owner' })
  await expect(ctx.executionRecords.remove(corrected.id)).rejects.toThrow('retention lock')
  expect(await ctx.executionRecords.get(corrected.id)).toEqual(corrected)
})

it('deletes every correction in an unlocked chain without exposing the old measurements', async () => {
  const { ctx } = await setup(new MemoryMediaPool())
  const session = ctx.sessions.create(SessionId('deletion'), { meta: { agentPreset: 'memory' } })
  session.append([['turn/start', { turn: 1 }], ['turn/end', { turn: 1, reason: { kind: 'completed' } }]])
  const original = (await ctx.executionRecords.list({})).records[0]!
  const corrected = await ctx.executionRecords.confirm(original.id, 'abandoned', 'owner')
  await ctx.executionRecords.remove(corrected.id)
  expect(await ctx.executionRecords.get(original.id)).toBeUndefined()
  expect(await ctx.executionRecords.list({})).toEqual({ records: [] })
})

it('keeps deleted turns absent after duplicate closure delivery and restart', async () => {
  const media = new MemoryMediaPool()
  const { ctx } = await setup(media)
  const session = ctx.sessions.create(SessionId('deleted-turn'), { meta: { agentPreset: 'memory' } })
  session.append('turn/start', { turn: 1 })
  const end = session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
  const original = (await ctx.executionRecords.list({})).records[0]!
  await ctx.executionRecords.remove(original.id)
  ctx.emit('session/event', session, end)
  expect((await ctx.executionRecords.list({})).records).toEqual([])
  await ctx.fiber.dispose(); contexts.splice(contexts.indexOf(ctx), 1)
  const reopened = await setup(media)
  const restored = reopened.ctx.sessions.create(SessionId('deleted-turn'), { meta: { agentPreset: 'memory' } })
  restored.append('turn/start', { turn: 1 })
  restored.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
  expect((await reopened.ctx.executionRecords.list({})).records).toEqual([])
})

it('finishes a deletion interrupted after its durable marker before exposing records again', async () => {
  const media = new MemoryMediaPool()
  const { ctx } = await setup(media)
  const session = ctx.sessions.create(SessionId('interrupted-deletion'), { meta: { agentPreset: 'memory' } })
  session.append('turn/start', { turn: 1 })
  session.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
  const original = (await ctx.executionRecords.list({})).records[0]!
  const consume = media.consumeInjectedFailure.bind(media)
  let writes = 0
  media.consumeInjectedFailure = () => { if (++writes === 2) throw new Error('Record removal interrupted'); consume() }
  await expect(ctx.executionRecords.remove(original.id)).rejects.toThrow('pending recovery')
  await expect(ctx.executionRecords.list({})).rejects.toThrow('pending recovery')
  media.consumeInjectedFailure = consume
  await ctx.fiber.dispose(); contexts.splice(contexts.indexOf(ctx), 1)
  const reopened = await setup(media)
  expect((await reopened.ctx.executionRecords.list({})).records).toEqual([])
})
