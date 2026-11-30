import { readFileSync } from 'node:fs'
import { afterEach, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import Loader from '@deepseek-ai/cordis-plugin-loader'
import Storage from '@deepseek-ai/dsh-storage'
import { DomainFacility } from '@deepseek-ai/dsh-storage-domain'
import TypertRegistry from '@deepseek-ai/dsh-typert-registry'
import AgentPlaza from '@deepseek-ai/dsh-agent-plaza'
import Knowledge from '@deepseek-ai/dsh-knowledge'
import * as Controllers from '@deepseek-ai/dsh-api-agent-center-controller'
import { loadCordisYaml } from '../../../../scripts/cordis-yaml.ts'
import { MemoryMediaPool, MemoryStorageBackend } from '../../../storage/storage-domain/tests/helpers/memory-backend.ts'
import EvolutionReports from '@deepseek-ai/dsh-agent-evolution'

const contexts: Context[] = []
afterEach(async () => { for (const ctx of contexts.splice(0)) await ctx.fiber.dispose() })

it('mounts the report and plaza dependencies selected by the Web bundle before exposing their controllers', async () => {
  const ctx = new Context(); contexts.push(ctx)
  await ctx.plugin(Loader)
  await ctx.plugin(Storage)
  ctx.storage.backend.register('memory', new MemoryStorageBackend(new MemoryMediaPool()))
  ctx.provide('storageDomain', new DomainFacility(ctx, { backend: 'memory' }))
  await ctx.plugin(TypertRegistry)
  ctx.provide('executionRecords', { list: async () => ({ records: [] }) } as never)
  ctx.provide('agentPresets', { list: async () => [] } as never)
  Object.assign(ctx.loader.builtins, { evolution: EvolutionReports, plaza: AgentPlaza, knowledge: Knowledge, controllers: Controllers })
  const selected: Record<string, string> = {
    '@deepseek-ai/dsh-agent-evolution': 'evolution', '@deepseek-ai/dsh-agent-plaza': 'plaza',
    '@deepseek-ai/dsh-knowledge': 'knowledge', '@deepseek-ai/dsh-api-agent-center-controller': 'controllers',
  }
  const patch = loadCordisYaml(readFileSync(new URL('../../../bundle/web-app/cordis.patch.yml', import.meta.url), 'utf8')) as { insert?: { id: string; name: string }[] }[]
  const rows = patch.flatMap(operation => operation.insert ?? []).filter(row => row.name in selected)
  for (const row of rows) await ctx.loader.create({ name: `cordis:${selected[row.name]}` })
  await ctx.loader.await()
  expect(ctx.get('evolutionReports')).toBeDefined()
  expect(ctx.get('agentPlaza')).toBeDefined()
  expect(ctx.get('evolutionReportController')).toBeDefined()
  expect(await ctx.evolutionReportController.list({ agentId: 'writer' })).toEqual({ reports: [] })
  expect(await ctx.plazaController.search({ query: '' })).toMatchObject({ entries: [] })
})
