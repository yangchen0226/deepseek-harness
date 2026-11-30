import { afterEach, expect, it } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import { assembleContextFor } from '@deepseek-ai/dsh-agent'
import { renderPrompt } from '@deepseek-ai/dsh-system-prompt'
import { harness, declare, contribution, agentOn } from './harness.ts'
import { MemoryMediaPool } from '../../../storage/storage-domain/tests/helpers/memory-backend.ts'

const contexts: Context[] = []
afterEach(async () => { for (const ctx of contexts.splice(0)) await ctx.fiber.dispose() })
async function setup(media = new MemoryMediaPool()) {
  const ctx = await harness({ media }); contexts.push(ctx)
  await declare(ctx, contribution('standard'))
  return ctx
}
const revision = { id: 'reviewed-1', previous: 'base', createdAt: 1, approvedBy: 'owner', policies: [
  { target: 'tool-preference' as const, text: 'Inspect the failure before retrying {{literal}}.' },
] }
async function text(ctx: Context, id: string) {
  const agent = await agentOn(ctx, id)
  return renderPrompt(await ctx.systemPrompt.assemble(assembleContextFor(agent)))
}

it('changes new Agent prompts, retains live behavior and restores the base after restart', async () => {
  const media = new MemoryMediaPool()
  const ctx = await setup(media)
  const live = await agentOn(ctx, 'live')
  await ctx.agentPresets.installRevision('standard', revision)
  expect(await text(ctx, 'updated')).toContain(revision.policies[0]!.text)
  expect(renderPrompt(await ctx.systemPrompt.assemble(assembleContextFor(live)))).not.toContain(revision.policies[0]!.text)
  expect(ctx.agentPresets.versionFor(live.ctx)).toBeNull()
  await ctx.fiber.dispose(); contexts.splice(contexts.indexOf(ctx), 1)
  const reopened = await setup(media)
  expect(await text(reopened, 'restored')).toContain(revision.policies[0]!.text)
  await reopened.agentPresets.activateRevision('standard', 'base')
  expect(await text(reopened, 'rolled-back')).not.toContain(revision.policies[0]!.text)
  expect(reopened.agentPresets.revisionHistory('standard')?.revisions.map(row => row.id)).toEqual(['base', 'reviewed-1'])
})

it('keeps the active behavior and history unchanged on a persistence failure', async () => {
  const media = new MemoryMediaPool(); const ctx = await setup(media)
  media.failNextWrites = 1
  await expect(ctx.agentPresets.installRevision('standard', revision)).rejects.toThrow()
  expect(ctx.agentPresets.revisionHistory('standard')).toBeNull()
  expect(await text(ctx, 'unchanged')).not.toContain(revision.policies[0]!.text)
  expect(ctx.agentPresets.inspectCompositions()).toHaveLength(1)
  await ctx.agentPresets.installRevision('standard', revision)
  await expect(ctx.agentPresets.installRevision('standard', { ...revision, id: 'stale' })).rejects.toThrow('changed')
  await expect(ctx.agentPresets.activateRevision('standard', 'missing')).rejects.toThrow('Unknown preset revision')
  expect(ctx.agentPresets.revisionHistory('standard')?.active).toBe(revision.id)
})

it('serializes competing approvals against the same parent revision', async () => {
  const ctx = await setup()
  const result = await Promise.allSettled([
    ctx.agentPresets.installRevision('standard', revision),
    ctx.agentPresets.installRevision('standard', { ...revision, id: 'competing' }),
  ])
  expect(result.map(row => row.status)).toEqual(['fulfilled', 'rejected'])
  expect(ctx.agentPresets.revisionHistory('standard')?.active).toBe(revision.id)
})
