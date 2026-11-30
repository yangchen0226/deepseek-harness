import { expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { ToolCallId } from '@deepseek-ai/dsh-llm'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import ToolRuntime from '@deepseek-ai/dsh-tools'
import { executeToolFixture } from '@deepseek-ai/dsh-tool-testkit'
import { Session, SessionId } from '@deepseek-ai/dsh-session'
import type { Agent } from '@deepseek-ai/dsh-agent'
import Storage from '@deepseek-ai/dsh-storage'
import { DomainFacility } from '@deepseek-ai/dsh-storage-domain'
import { MemoryMediaPool, MemoryStorageBackend } from '../../../storage/storage-domain/tests/helpers/memory-backend.ts'
import Knowledge from '../src/index.ts'
import * as Tools from '../src/tools.ts'

it('returns only granted versioned citations and logs their exact identities', async () => {
  const ctx = new Context()
  try {
    await ctx.plugin(Storage)
    ctx.storage.backend.register('memory', new MemoryStorageBackend(new MemoryMediaPool()))
    ctx.provide('storageDomain', new DomainFacility(ctx, { backend: 'memory' }))
    await ctx.plugin(Knowledge); await ctx.plugin(SystemPrompt); await ctx.plugin(ToolRuntime)
    const visible = await ctx.knowledge.createCollection('personal', 'Granted', ['owner'])
    const hidden = await ctx.knowledge.createCollection('personal', 'Private', ['owner'])
    const item = await ctx.knowledge.createItem(visible.id, 'Policy', 'Review before publishing')
    await ctx.knowledge.createItem(hidden.id, 'Secret policy', 'Private text')
    await ctx.knowledge.reindex(visible.id); await ctx.knowledge.reindex(hidden.id)
    ctx.provide('agents', { turnBoundaryOf: () => ({ lastTurn: 1 }) } as never)
    const fiber = await ctx.plugin(Tools, { presetGrants: false, collections: [visible.id], principal: 'owner', limit: 10 })
    const session = Session.create(SessionId('knowledge-query'))
    const agent = { id: session.id, session, ctx } as Agent
    const result = await executeToolFixture(ctx, { callId: ToolCallId('knowledge-1'), name: 'knowledge_search', arguments: { query: 'Policy' }, signal: new AbortController().signal, agent })
    expect(JSON.stringify(result)).toContain('Review before publishing')
    expect(JSON.stringify(result)).not.toContain('Private text')
    expect(session.snapshotEvents().filter(event => event.type === 'knowledge/citation').map(event => event.data)).toEqual([
      { turn: 1, title: 'Policy', collectionId: visible.id, itemId: item.id, versionId: item.activeVersionId, effectiveAt: expect.any(Number) as number, tier: 'personal', stale: false },
    ])
    expect(JSON.stringify(ctx.tools.schemas())).toMatchSnapshot()
    await fiber.dispose()
    expect(ctx.tools.schemas()).toEqual([])
  } finally { await ctx.fiber.dispose() }
})

it('checks durable preset grants for every retrieval and immediately honors removal', async () => {
  const ctx = new Context()
  try {
    await ctx.plugin(Storage)
    ctx.storage.backend.register('memory', new MemoryStorageBackend(new MemoryMediaPool()))
    ctx.provide('storageDomain', new DomainFacility(ctx, { backend: 'memory' }))
    await ctx.plugin(Knowledge); await ctx.plugin(SystemPrompt); await ctx.plugin(ToolRuntime)
    const collection = await ctx.knowledge.createCollection('personal', 'Allowed', ['owner'])
    await ctx.knowledge.createItem(collection.id, 'Policy', 'Review required')
    await ctx.knowledge.reindex(collection.id)
    ctx.provide('agents', { turnBoundaryOf: () => ({ lastTurn: 1 }) } as never)
    ctx.provide('agentPresets', { composedPreset: () => 'standard', memoryGrants: () => undefined } as never)
    await ctx.plugin(Tools, { presetGrants: true, collections: [], principal: 'owner', limit: 10 })
    const session = Session.create(SessionId('knowledge-grant-test'))
    const agent = { id: session.id, session, ctx } as Agent
    const query = () => executeToolFixture(ctx, { callId: ToolCallId('query'), name: 'knowledge_search', arguments: { query: 'Policy' }, signal: new AbortController().signal, agent })
    expect(JSON.stringify(await query())).not.toContain('Review required')
    await ctx.knowledge.setAgentGrant('standard', [collection.id], 'owner', [])
    expect(JSON.stringify(await query())).toContain('Review required')
    await ctx.knowledge.setAgentGrant('standard', [], 'owner', [collection.id])
    expect(JSON.stringify(await query())).not.toContain('Review required')
  } finally { await ctx.fiber.dispose() }
})


it('does not inherit publisher static collection settings when running an installed copy', async () => {
  const ctx = new Context()
  try {
    await ctx.plugin(Storage); ctx.storage.backend.register('memory', new MemoryStorageBackend(new MemoryMediaPool()))
    ctx.provide('storageDomain', new DomainFacility(ctx, { backend: 'memory' }))
    await ctx.plugin(Knowledge); await ctx.plugin(SystemPrompt); await ctx.plugin(ToolRuntime)
    const collection = await ctx.knowledge.createCollection('personal', 'Publisher collection', ['owner'])
    await ctx.knowledge.createItem(collection.id, 'Policy', 'Private publisher policy'); await ctx.knowledge.reindex(collection.id)
    ctx.provide('agents', { turnBoundaryOf: () => ({ lastTurn: 1 }) } as never)
    ctx.provide('agentPresets', { composedPreset: () => 'installed', memoryGrants: () => ({ read: [], write: [], automaticWrite: false }) } as never)
    await ctx.plugin(Tools, { presetGrants: false, collections: [collection.id], principal: 'owner', limit: 10 })
    const session = Session.create(SessionId('installed-knowledge'))
    const agent = { id: session.id, session, ctx } as Agent
    const query = () => executeToolFixture(ctx, { callId: ToolCallId('query'), name: 'knowledge_search', arguments: { query: 'Policy' }, signal: new AbortController().signal, agent })
    expect(JSON.stringify(await query())).not.toContain('Private publisher policy')
    await ctx.knowledge.setAgentGrant('installed', [collection.id], 'owner', [])
    expect(JSON.stringify(await query())).toContain('Private publisher policy')
  } finally { await ctx.fiber.dispose() }
})

it('explains the authorized coverage when a search returns no citations', async () => {
  const ctx = new Context()
  try {
    await ctx.plugin(Storage); ctx.storage.backend.register('memory', new MemoryStorageBackend(new MemoryMediaPool()))
    ctx.provide('storageDomain', new DomainFacility(ctx, { backend: 'memory' }))
    await ctx.plugin(Knowledge); await ctx.plugin(SystemPrompt); await ctx.plugin(ToolRuntime)
    const collection = await ctx.knowledge.createCollection('organization', 'Runbooks', ['owner'])
    await ctx.knowledge.createItem(collection.id, 'Deploy policy', 'Use the release checklist')
    await ctx.knowledge.reindex(collection.id)
    ctx.provide('agents', { turnBoundaryOf: () => ({ lastTurn: 4 }) } as never)
    await ctx.plugin(Tools, { presetGrants: false, collections: [collection.id], principal: 'owner', limit: 10 })
    const session = Session.create(SessionId('knowledge-empty'))
    const agent = { id: session.id, session, ctx } as Agent
    const result = await executeToolFixture(ctx, { callId: ToolCallId('empty'), name: 'knowledge_search', arguments: { query: 'unrelated' }, signal: new AbortController().signal, agent })
    expect(JSON.stringify(result)).toContain('authorized-collections-do-not-cover-query')
    expect(JSON.stringify(result)).toContain('Runbooks')
    expect(session.snapshotEvents().find(event => event.type === 'knowledge/search-empty')?.data).toEqual({ turn: 4, collections: [{ id: collection.id, name: 'Runbooks', tier: 'organization' }] })
  } finally { await ctx.fiber.dispose() }
})
