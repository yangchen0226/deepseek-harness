import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import type { WorkspaceId } from '@deepseek-ai/dsh-workspace/types'
import { MemoryError } from '@deepseek-ai/dsh-memory'
import * as provider from '../src/index.ts'

/** One recorded request: path, parsed body, and the headers the provider sent. */
interface Recorded {
  readonly path: string
  readonly body: Record<string, unknown>
  readonly authorization: string | undefined
}

/** A MemoryBear stand-in: routes are scripted per test through `routes`. */
async function startStub(): Promise<{
  baseUrl: string
  requests: Recorded[]
  routes: Map<string, (body: Record<string, unknown>) => { status?: number; body: unknown }>
  close: () => Promise<void>
}> {
  const requests: Recorded[] = []
  const routes = new Map<string, (body: Record<string, unknown>) => { status?: number; body: unknown }>()
  const server = createServer((request: IncomingMessage, response: ServerResponse) => {
    const chunks: Buffer[] = []
    request.on('data', (chunk: Buffer) => chunks.push(chunk))
    request.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      const body = raw === '' ? {} : JSON.parse(raw) as Record<string, unknown>
      const path = request.url ?? ''
      requests.push({ path, body, authorization: request.headers.authorization })
      const route = routes.get(path.split('?')[0] ?? path)
      if (route === undefined) {
        response.writeHead(404).end()
        return
      }
      const answer = route(body)
      response.writeHead(answer.status ?? 200, { 'content-type': 'application/json' })
      response.end(JSON.stringify(answer.body))
    })
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return {
    baseUrl: `http://127.0.0.1:${String(port)}`,
    requests,
    routes,
    close: () => new Promise<void>((resolve, reject) => {
      server.close((error) => { if (error === undefined) resolve(); else reject(error) })
    }),
  }
}

/** The envelope MemoryBear answers with. */
function envelope(data: unknown): unknown {
  return { code: 0, msg: 'ok', data, error: '', time: 0 }
}

let closeStub: (() => Promise<void>) | undefined

afterEach(async () => {
  await closeStub?.()
  closeStub = undefined
})

async function mount(baseUrl: string, over: { timeoutMs?: number } = {}) {
  const ctx = new Context()
  await ctx.plugin(provider, {
    baseUrl,
    apiKey: 'test-key',
    endUserOtherId: 'user-1',
    timeoutMs: over.timeoutMs ?? 500,
  })
  return ctx
}

describe('dsh-memory-bear', () => {
  it('does not advertise removal on the API-key surface', async () => {
    const ctx = await mount('http://memory.invalid')
    expect(ctx.memory.canForget()).toBe(false)
  })

  it('isolates global, workspace and legacy identities and shares concurrent resolution', async () => {
    const stub = await startStub()
    closeStub = stub.close
    stub.routes.set('/v1/end_user/create', body => ({ body: envelope({ id: String(body.other_id) }) }))
    stub.routes.set('/v1/memory-display/written', () => ({ body: envelope({ items: [] }) }))
    const ctx = await mount(stub.baseUrl)
    const workspace = { kind: 'workspace' as const, workspaceId: 'workspace-a' as WorkspaceId }
    await Promise.all([ctx.memory.list({ scope: workspace }), ctx.memory.list({ scope: workspace })])
    await ctx.memory.list({ scope: { kind: 'global' } })
    await ctx.memory.list({})
    const ids = stub.requests.filter(request => request.path === '/v1/end_user/create').map(request => request.body.other_id)
    expect(ids).toHaveLength(3)
    expect(new Set(ids).size).toBe(3)
    expect(ids).toContain('user-1')
    const reads = stub.requests.filter(request => request.path.startsWith('/v1/memory-display/written'))
    expect(reads[0]?.path).toBe(reads[1]?.path)
    expect(reads[2]?.path).not.toBe(reads[0]?.path)
  })

  it('creates the end user once, then recalls with the resolved id', async () => {
    const stub = await startStub()
    closeStub = stub.close
    stub.routes.set('/v1/end_user/create', () => ({ body: envelope({ id: 'eu-1', other_id: 'user-1' }) }))
    stub.routes.set('/v1/memory/read/sync', body => ({
      body: envelope({
        answer: 'ok',
        intermediate_outputs: [
          { id: 'm1', content: 'prefers pnpm', source: 'Preference', score: 0.812, query: body.message },
        ],
      }),
    }))
    const ctx = await mount(stub.baseUrl)

    const first = await ctx.memory.recall({ question: 'package manager', mode: 'quick', turn: 1 })
    const second = await ctx.memory.recall({ question: 'tooling', mode: 'express', turn: 2 })

    expect(first.degraded).toBe(false)
    expect(first.items).toEqual([
      { id: 'm1', content: 'prefers pnpm', kind: 'Preference', score: 0.812, query: 'package manager', source: 'Preference' },
    ])
    expect(second.items[0]?.query).toBe('tooling')
    expect(stub.requests.filter(request => request.path === '/v1/end_user/create')).toHaveLength(1)
    expect(stub.requests.every(request => request.authorization === 'Bearer test-key')).toBe(true)
    const read = stub.requests.find(request => request.path === '/v1/memory/read/sync')!
    expect(read.body.search_switch).toBe('quick')
    expect(read.body.end_user_id).toBe('eu-1')
  })

  it('applies recall limits locally without sending an unknown upstream field', async () => {
    const stub = await startStub()
    closeStub = stub.close
    stub.routes.set('/v1/end_user/create', () => ({ body: envelope({ id: 'eu-1' }) }))
    stub.routes.set('/v1/memory/read/sync', () => ({
      body: envelope({
        intermediate_outputs: [
          { id: 'm-1', content: 'first', source: 'fact', score: 0.9 },
          { id: 'm-2', content: 'second', source: 'fact', score: 0.8 },
        ],
      }),
    }))
    const ctx = await mount(stub.baseUrl)

    const result = await ctx.memory.recall({ question: 'facts', mode: 'quick', turn: 1, limit: 1.9 })

    expect(result.items).toEqual([{ id: 'm-1', content: 'first', kind: 'fact', score: 0.9, query: 'facts', source: 'fact' }])
    expect(result.trace).toContainEqual({ stage: 'results_merged', count: 1 })
    const read = stub.requests.find(request => request.path === '/v1/memory/read/sync')!
    expect(Object.hasOwn(read.body, 'limit')).toBe(false)
  })

  it.each([
    ['NaN', Number.NaN],
    ['positive infinity', Number.POSITIVE_INFINITY],
    ['negative infinity', Number.NEGATIVE_INFINITY],
  ] as const)('rejects a non-finite limit (%s) before making a request', async (_name, limit) => {
    const stub = await startStub()
    closeStub = stub.close
    const ctx = await mount(stub.baseUrl)

    await expect(ctx.memory.recall({ question: 'facts', mode: 'quick', turn: 1, limit }))
      .rejects.toMatchObject({ code: 'MEMORY_INVALID_REQUEST' })
    await expect(ctx.memory.list({ limit }))
      .rejects.toMatchObject({ code: 'MEMORY_INVALID_REQUEST' })
    expect(stub.requests).toEqual([])
  })

  it('degrades instead of throwing when the backend is down', async () => {
    const ctx = await mount('http://127.0.0.1:9', { timeoutMs: 300 })
    const result = await ctx.memory.recall({ question: 'anything', mode: 'quick', turn: 1 })
    expect(result.degraded).toBe(true)
    expect(result.items).toEqual([])
    expect(result.latencyMs).toBeGreaterThanOrEqual(0)
  })

  it('reports a malformed configured endpoint as a caller error', async () => {
    const ctx = new Context()
    await expect(ctx.plugin(provider, {
      baseUrl: 'not a URL',
      apiKey: 'test-key',
      endUserOtherId: 'user-1',
    })).rejects.toMatchObject({ code: 'MEMORY_INVALID_REQUEST' })
  })

  it('rejects a malformed upstream envelope instead of dereferencing it', async () => {
    const stub = await startStub()
    closeStub = stub.close
    stub.routes.set('/v1/end_user/create', () => ({ body: { code: 0, data: null } }))
    const ctx = await mount(stub.baseUrl)
    await expect(ctx.memory.list({})).rejects.toMatchObject({ code: 'MEMORY_UPSTREAM_REJECTED' })
  })

  it('rejects malformed endpoint data with a stable MemoryError', async () => {
    const stub = await startStub()
    closeStub = stub.close
    stub.routes.set('/v1/end_user/create', () => ({ body: envelope({ id: 1 }) }))
    const ctx = await mount(stub.baseUrl)
    await expect(ctx.memory.health()).resolves.toEqual({ reachable: false })
    await expect(ctx.memory.list({})).rejects.toMatchObject({ code: 'MEMORY_UPSTREAM_REJECTED' })
  })

  it('rejects an empty question as a caller error', async () => {
    const stub = await startStub()
    closeStub = stub.close
    const ctx = await mount(stub.baseUrl)
    await expect(ctx.memory.recall({ question: '   ', mode: 'quick', turn: 1 })).rejects.toBeInstanceOf(MemoryError)
  })

  it('submits a write batch and reports its acceptance', async () => {
    const stub = await startStub()
    closeStub = stub.close
    stub.routes.set('/v1/end_user/create', () => ({ body: envelope({ id: 'eu-1' }) }))
    stub.routes.set('/v1/memory/write', () => ({ body: envelope({ task_ids: ['task-9'] }) }))
    const ctx = await mount(stub.baseUrl)

    const result = await ctx.memory.remember({
      sessionId: 'session-1',
      turn: 3,
      messages: [{ role: 'user', content: 'uses pnpm', at: '2026-11-13T00:00:00Z' }],
    })

    expect(result).toEqual({ queued: true, batchId: 'task-9' })
    const write = stub.requests.find(request => request.path === '/v1/memory/write')!
    expect(write.body).toMatchObject({
      end_user_id: 'eu-1',
      conversation_id: 'session-1',
      messages: [{ role: 'user', content: 'uses pnpm', dialog_at: '2026-11-13T00:00:00Z' }],
    })
  })

  it('rejects forget as unsupported on the API-key surface', async () => {
    const stub = await startStub()
    closeStub = stub.close
    const ctx = await mount(stub.baseUrl)
    await expect(ctx.memory.forget({ target: 'm1' })).rejects.toMatchObject({ code: 'MEMORY_UNSUPPORTED' })
  })

  it('health reports reachability without throwing', async () => {
    const stub = await startStub()
    closeStub = stub.close
    stub.routes.set('/v1/end_user/create', () => ({ body: envelope({ id: 'eu-1' }) }))
    const ctx = await mount(stub.baseUrl)
    expect(await ctx.memory.health()).toEqual({ reachable: true, endUserId: 'eu-1' })
  })

  it('lists stored memories from the display timeline', async () => {
    const stub = await startStub()
    closeStub = stub.close
    stub.routes.set('/v1/end_user/create', () => ({ body: envelope({ id: 'eu-1' }) }))
    stub.routes.set('/v1/memory-display/written', () => ({
      body: envelope({
        page: { page: 1, pagesize: 20, total: 37, hasnext: true },
        items: [
          { id: 'r-1', memory_id: 'm-1', memory_type: 'semantic', name: 'pnpm', content: '项目统一使用 pnpm', occurred_at: Date.UTC(2026, 10, 16) },
          { id: 'r-2', memory_type: 'episodic', name: '部署', content: '部署走 systemd' },
        ],
      }),
    }))
    const ctx = await mount(stub.baseUrl)

    const all = await ctx.memory.list({ limit: 20 })
    expect(all.total).toBe(37)
    expect(all.items).toEqual([
      { id: 'm-1', content: '项目统一使用 pnpm', kind: 'semantic', createdAt: '2026-11-16T00:00:00.000Z' },
      { id: 'r-2', content: '部署走 systemd', kind: 'episodic' },
    ])
    const listed = stub.requests.find(request => request.path.startsWith('/v1/memory-display/written'))!
    expect(new URL(listed.path, stub.baseUrl).searchParams.get('end_user_id')).toBe('eu-1')
    expect(new URL(listed.path, stub.baseUrl).searchParams.get('pagesize')).toBe('20')

    // The route has no text filter, so a query narrows the fetched page only.
    const narrowed = await ctx.memory.list({ query: 'systemd' })
    expect(narrowed).toEqual({ items: [{ id: 'r-2', content: '部署走 systemd', kind: 'episodic' }], total: 1 })

    await ctx.memory.list({ limit: 1000.9, page: 2 })
    const clamped = stub.requests.filter(request => request.path.startsWith('/v1/memory-display/written')).at(-1)
    expect(clamped).toBeDefined()
    expect(new URL(clamped!.path, stub.baseUrl).searchParams.get('pagesize')).toBe('100')
    expect(new URL(clamped!.path, stub.baseUrl).searchParams.get('page')).toBe('2')
    await expect(ctx.memory.list({ page: 0 })).rejects.toMatchObject({ code: 'MEMORY_INVALID_REQUEST' })
  })

  it('maps the cached user summary into profile sections', async () => {
    const stub = await startStub()
    closeStub = stub.close
    stub.routes.set('/v1/end_user/create', () => ({ body: envelope({ id: 'eu-1' }) }))
    stub.routes.set('/v1/memory/analytics/user_summary', () => ({
      body: envelope({
        one_sentence: '偏好 pnpm 的前端工程师',
        user_summary: null,
        personality: '做事先写测试',
        core_values: '',
        tags: ['pnpm', { name: 'CSS Modules' }],
        is_cached: true,
      }),
    }))
    const ctx = await mount(stub.baseUrl)
    expect(await ctx.memory.profile({})).toEqual({
      sections: {
        basic: ['偏好 pnpm 的前端工程师'],
        interests: ['pnpm', 'CSS Modules'],
        habits: ['做事先写测试'],
        emotions: [],
      },
    })
    stub.routes.set('/v1/memory/analytics/generate_cache', () => ({ body: envelope({ summary_success: true }) }))
    await ctx.memory.profile({ refresh: true })
    expect(stub.requests.find(request => request.path === '/v1/memory/analytics/generate_cache')?.body).toEqual({ end_user_id: 'eu-1' })
    stub.routes.set('/v1/memory/analytics/generate_cache', () => ({ body: envelope({ summary_success: false }) }))
    await expect(ctx.memory.profile({ refresh: true })).rejects.toMatchObject({ code: 'MEMORY_UPSTREAM_REJECTED' })
    expect(await ctx.memory.profile({ sections: ['interests'] })).toEqual({ sections: { interests: ['pnpm', 'CSS Modules'] } })
  })

  it('treats an unknown API key as an unavailable backend', async () => {
    const stub = await startStub()
    closeStub = stub.close
    // The hosted service answers a missing key with HTTP 400 and code 3007.
    const unknownKey = () => ({ status: 400, body: { code: 3007, msg: 'API Key 不存在', data: {}, error: 'API Key 不存在', time: 0 } })
    stub.routes.set('/v1/end_user/create', unknownKey)
    const ctx = await mount(stub.baseUrl)
    expect((await ctx.memory.recall({ question: 'package manager', mode: 'quick', turn: 1 })).degraded).toBe(true)
    await expect(ctx.memory.list({})).rejects.toMatchObject({ code: 'MEMORY_UNAVAILABLE' })
    expect(await ctx.memory.health()).toEqual({ reachable: false })
  })
})

it('reports an absent credential as unconfigured without sending network requests', async () => {
  const ctx = new Context()
  ctx.provide('credentials', { resolve: async () => undefined } as never)
  try {
    await ctx.plugin(provider, { baseUrl: 'http://memory.invalid', apiKeyEnv: 'TEST_MISSING_MEMORY_CREDENTIAL', endUserOtherId: 'test' })
    expect(await ctx.memory.health()).toEqual({ reachable: false, configured: false })
  } finally { await ctx.fiber.dispose() }
})
