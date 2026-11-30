/**
 * The memory panel's Host Remote owner over a scripted seam: reads pass
 * through, an unreachable engine degrades a read instead of failing the page,
 * an engine without the operation rejects `memory/unsupported`, and a removal
 * the engine did not confirm always rejects.
 */
import { Context } from '@deepseek-ai/cordis'
import { MemoryEngine, MemoryError } from '@deepseek-ai/dsh-memory'
import type {
  MemoryForgetRequest,
  MemoryForgetResult,
  MemoryHealth,
  MemoryListRequest,
  MemoryListResult,
  MemoryProfileRequest,
  MemoryProfileResult,
  MemoryRecallResult,
  MemoryRememberResult,
} from '@deepseek-ai/dsh-memory'
import type { MemoryActivityEntry } from '@deepseek-ai/dsh-memory'
import AgentRegistry from '@deepseek-ai/dsh-agent'
import SessionStore, { SessionId } from '@deepseek-ai/dsh-session'
import type { Agent } from '@deepseek-ai/dsh-agent'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import { remoteErrorOf } from '@deepseek-ai/dsh-typert-protocol'
import TypertRegistry from '@deepseek-ai/dsh-typert-registry'
import { describe, expect, it } from 'vitest'
import { MemoryController } from '../src/index.ts'

type Outcome = 'ok' | 'unavailable' | 'unsupported'

/** A seam whose every panel operation answers the scripted outcome. */
class ScriptedEngine extends MemoryEngine {
  outcome: Outcome = 'ok'
  readonly lists: MemoryListRequest[] = []
  readonly forgets: MemoryForgetRequest[] = []

  override canForget(): boolean {
    return true
  }

  recall(): Promise<MemoryRecallResult> {
    return Promise.reject(new Error('not scripted'))
  }

  async remember(): Promise<MemoryRememberResult> {
    this.fail()
    return { queued: true, batchId: 'manual-batch' }
  }

  async list(request: MemoryListRequest): Promise<MemoryListResult> {
    this.lists.push(request)
    this.fail()
    return {
      items: [{ id: 'm-1', content: '项目统一使用 pnpm', kind: 'preference', createdAt: '2026-11-13T00:00:00.000Z', hits: 2 }],
      total: 7,
    }
  }

  async profile(_request: MemoryProfileRequest): Promise<MemoryProfileResult> {
    this.fail()
    return { sections: { interests: ['CSS Modules'] } }
  }

  async forget(request: MemoryForgetRequest): Promise<MemoryForgetResult> {
    this.forgets.push(request)
    this.fail()
    return { removed: 1 }
  }

  async health(): Promise<MemoryHealth> {
    return { reachable: this.outcome !== 'unavailable' }
  }

  private fail(): void {
    if (this.outcome === 'unavailable') throw new MemoryError('down', 'MEMORY_UNAVAILABLE')
    if (this.outcome === 'unsupported') throw new MemoryError('no such route', 'MEMORY_UNSUPPORTED')
  }
}

/** The Session every call names; no Agent is live for it, so the Host engine serves. */
const S = SessionId('panel-session')

/** A live Agent stand-in; `mute` appends to this Session's log. */
function liveAgent(ctx: Context, id: SessionId): Agent {
  const session = ctx.sessions.create(id)
  const agent = {
    id,
    session,
    options: {},
    model: {
      current: () => ({ provider: 'mock', model: 'mock' }),
      select: () => {},
    } as Agent['model'],
    inbox: {
      nextTurn: [],
      nextStep: [],
      clear: () => {},
      append: () => {},
      prepend: () => {},
      replace: () => false,
      remove: () => false,
      splice: () => [],
    } as Agent['inbox'],
    status: 'idle',
    ctx,
    send: () => {},
    followup: () => {},
    steer: () => {},
    inject: () => {},
    cancel: () => {},
    runMaintenance: (task: (signal: AbortSignal) => Promise<void>) => task(new AbortController().signal),
    whenIdle: () => Promise.resolve(),
  } as Agent
  ctx.agents.enter(agent)
  return agent
}

async function harness(withEngine = true): Promise<{ ctx: Context; engine: ScriptedEngine; controller: MemoryController }> {
  const ctx = new Context()
  await ctx.plugin(SessionStore)
  await ctx.plugin(SessionProjectionRegistry)
  await ctx.plugin(AgentRegistry)
  if (withEngine) await ctx.plugin(ScriptedEngine)
  await ctx.plugin(TypertRegistry)
  await ctx.plugin(MemoryController)
  return { ctx, engine: ctx.get('memory') as ScriptedEngine, controller: ctx.memoryController }
}

async function failureCode(run: () => Promise<unknown>): Promise<string> {
  try {
    await run()
  } catch (error) {
    const failure = remoteErrorOf(error)
    if (failure !== undefined) return failure.code
    throw error
  }
  throw new Error('expected a RemoteError failure')
}

describe('MemoryController', () => {
  it('records explicit global saves and distinguishes unknown outcomes without retrying', async () => {
    const { ctx, engine, controller } = await harness()
    const entries: MemoryActivityEntry[] = []
    ctx.provide('memoryActivity', { record: async entry => { const index = entries.findIndex(value => value.id === entry.id); if (index < 0) entries.push(entry); else entries[index] = entry }, list: async () => entries })
    try {
      expect(await controller.save({ scope: { kind: 'global' }, content: 'User prefers concise Chinese replies.' })).toEqual({ status: 'accepted', batchId: 'manual-batch' })
      expect(entries[0]).toMatchObject({ scope: { kind: 'global' }, origin: 'manual', status: 'accepted' })
      engine.outcome = 'unavailable'
      expect(await controller.save({ scope: { kind: 'global' }, content: 'Another preference.' })).toEqual({ status: 'unknown' })
      expect(entries[1]?.status).toBe('unknown')
      await expect(controller.save({ scope: { kind: 'global' }, content: ' ' })).rejects.toThrow()
      expect(entries).toHaveLength(2)
    } finally { await ctx.fiber.dispose() }
  })

  it('passes a list request through and reports the engine total', async () => {
    const { engine, controller } = await harness()
    const value = await controller.list({ sessionId: S, query: 'pnpm', limit: 20 })
    expect(engine.lists).toEqual([{ page: 1, query: 'pnpm', limit: 20 }])
    expect(value).toEqual({
      items: [{ id: 'm-1', content: '项目统一使用 pnpm', kind: 'preference', createdAt: '2026-11-13T00:00:00.000Z', hits: 2 }],
      total: 7,
      degraded: false,
      canForget: true,
    })
  })

  it('exports a bounded de-duplicated collection for download', async () => {
    const { controller, engine } = await harness()
    engine.list = async request => ({ items: request.page === 1 ? [{ id: 'm-1', content: 'one', kind: 'fact' }] : [{ id: 'm-2', content: 'two', kind: 'fact' }], total: 2 })
    const value = await controller.export({ sessionId: S })
    expect(value.items.map(item => item.id)).toEqual(['m-1', 'm-2'])
  })

  it('degrades reads when the engine is unreachable', async () => {
    const { engine, controller } = await harness()
    engine.outcome = 'unavailable'
    expect(await controller.list({ sessionId: S })).toEqual({ items: [], total: 0, degraded: true, canForget: false })
    expect(await controller.profile({ sessionId: S })).toEqual({ sections: {}, degraded: true })
    expect(await controller.health({ sessionId: S })).toEqual({ reachable: false })
  })

  it('rejects memory/unsupported when the engine lacks the operation', async () => {
    const { engine, controller } = await harness()
    engine.outcome = 'unsupported'
    expect(await failureCode(() => controller.list({ sessionId: S }))).toBe('memory/unsupported')
    expect(await failureCode(() => controller.profile({ sessionId: S }))).toBe('memory/unsupported')
    expect(await failureCode(() => controller.forget({ sessionId: S, target: 'm-1' }))).toBe('memory/unsupported')
  })

  it('never reports an unconfirmed removal as success', async () => {
    const { engine, controller } = await harness()
    expect(await controller.forget({ sessionId: S, target: 'm-1' })).toEqual({ removed: 1 })
    engine.outcome = 'unavailable'
    expect(await failureCode(() => controller.forget({ sessionId: S, target: 'm-1' }))).toBe('memory/unavailable')
    expect(engine.forgets).toEqual([{ target: 'm-1' }, { target: 'm-1' }])
  })

  it('previews evolution impact without touching the memory engine', async () => {
    const { ctx, controller, engine } = await harness()
    ctx.provide('evolutionReports', { memoryImpact: async (entryId: string) => [{ reportId: 'r-1', proposalId: entryId === 'm-1' ? 'p-1' : 'p-2' }] })
    await expect(controller.forgetImpact({ sessionId: S, target: 'm-1' })).resolves.toEqual({
      impactedProposals: [{ reportId: 'r-1', proposalId: 'p-1' }],
    })
    expect(engine.forgets).toHaveLength(0)
    await expect(controller.forgetImpact({ sessionId: S, target: ' ' })).rejects.toThrow()
  })

  it('reads and updates an explicit collection retention policy', async () => {
    const { ctx, controller } = await harness()
    const values: { scope: { kind: 'global' }; retainDays: number | null }[] = []
    ctx.provide('memoryRetention', {
      get: async () => values[0] === undefined ? null : { ...values[0], updatedAt: 1 },
      set: async (scope: { kind: 'global' }, retainDays: number | null) => { values[0] = { scope, retainDays }; return { ...values[0], updatedAt: 2 } },
    })
    expect(await controller.retention({ scope: { kind: 'global' } })).toEqual({ policy: null })
    expect(await controller.setRetention({ scope: { kind: 'global' }, retainDays: 30 })).toMatchObject({ policy: { retainDays: 30 } })
    expect(await controller.retention({ scope: { kind: 'global' } })).toMatchObject({ policy: { retainDays: 30 } })
    expect(values).toEqual([{ scope: { kind: 'global' }, retainDays: 30 }])
  })

  it('rejects memory/unsupported for a Session with no engine', async () => {
    const { controller } = await harness(false)
    expect(await failureCode(() => controller.list({ sessionId: S }))).toBe('memory/unsupported')
    expect(await failureCode(() => controller.health({ sessionId: S }))).toBe('memory/unsupported')
  })

  it('propagates a non-engine failure instead of degrading it', async () => {
    const { engine, controller } = await harness()
    engine.list = () => Promise.reject(new TypeError('defect'))
    await expect(controller.list({ sessionId: S })).rejects.toThrow('defect')
  })

  it('records the switch as a session event on the live Session', async () => {
    const { ctx, controller } = await harness()
    const live = SessionId('live-session')
    const agent = liveAgent(ctx, live)
    expect(controller.mute({ sessionId: live, muted: true })).toEqual({ muted: true })
    const event = agent.session.snapshotEvents().findLast(e => e.type === 'memory/settings')
    expect(event?.data).toEqual({ enabled: false })
  })

  it('refuses to switch a Session that is not live', async () => {
    const { controller } = await harness()
    expect(await failureCode(() => Promise.resolve().then(() => controller.mute({ sessionId: S, muted: true }))))
      .toBe('memory/unavailable')
  })

  it('reads profile sections', async () => {
    const { controller } = await harness()
    expect(await controller.profile({ sessionId: S, sections: ['interests'] })).toEqual({
      sections: { interests: ['CSS Modules'] },
      degraded: false,
    })
  })

  it('records a turn exclusion on the live session', async () => {
    const { ctx, controller } = await harness()
    const live = SessionId('exclude-session')
    const agent = liveAgent(ctx, live)
    agent.session.append('turn/start', { turn: 4 })
    expect(controller.exclude({ sessionId: live, turnId: '4', entryId: 'm-1' })).toEqual({ excluded: true })
    expect(agent.session.snapshotEvents().findLast(event => event.type === 'memory/exclusion')?.data)
      .toEqual({ turnId: '4', entryId: 'm-1' })
    agent.session.append('turn/end', { turn: 4, reason: { kind: 'completed' } })
    expect(() => controller.exclude({ sessionId: live, turnId: '4', entryId: 'm-1' })).toThrow('Only an open turn')
  })

  it('appends a correction as a new accepted activity version', async () => {
    const { ctx, controller } = await harness()
    const entries: MemoryActivityEntry[] = []
    ctx.provide('memoryActivity', {
      record: async entry => { const index = entries.findIndex(value => value.id === entry.id); if (index < 0) entries.push(entry); else entries[index] = entry },
      list: async () => entries,
    })
    const result = await controller.correct({ scope: { kind: 'global' }, entryId: 'm-1', content: '使用 pnpm，而不是 npm。' })
    expect(result.version).toMatch(/^[0-9a-f-]{36}$/)
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({ operation: 'correct', status: 'accepted', supersedes: 'm-1', version: result.version, batchId: 'manual-batch' })
  })

  it('pages the durable timeline with an opaque cursor', async () => {
    const { ctx, controller } = await harness()
    const entries: MemoryActivityEntry[] = [
      { id: 'a' as MemoryActivityEntry['id'], scope: { kind: 'global' }, sessionId: 's', time: 3, operation: 'write', status: 'accepted', contents: ['a'] },
      { id: 'b' as MemoryActivityEntry['id'], scope: { kind: 'global' }, sessionId: 's', time: 2, operation: 'recall', status: 'completed', contents: ['b'] },
      { id: 'c' as MemoryActivityEntry['id'], scope: { kind: 'global' }, sessionId: 's', time: 1, operation: 'correct', status: 'accepted', contents: ['c'], version: 'v', supersedes: 'a' },
    ]
    ctx.provide('memoryActivity', { record: async () => {}, list: async () => entries })
    const first = await controller.timeline({ scope: { kind: 'global' }, limit: 2 })
    expect(first.entries.map(entry => entry.id)).toEqual(['a', 'b'])
    expect(first.nextCursor).toBe('offset:2')
    const second = await controller.timeline({ scope: { kind: 'global' }, limit: 2, cursor: first.nextCursor! })
    expect(second.entries.map(entry => entry.id)).toEqual(['c'])
  })
})
