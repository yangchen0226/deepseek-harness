/** Read-only knowledge consumer; deployment grants collections explicitly for each preset. */
import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { defineTool } from '@deepseek-ai/dsh-tools'
import type {} from './index.ts'
import type {} from '@deepseek-ai/dsh-agent-preset-registry'
import type { KnowledgeCollectionId } from './types.ts'

/** Plugin name for preset declarations. */
export const name = 'knowledge-tools'
/** Required consumer services. */
export const inject = ['tools', 'knowledge', 'agents']
/** Explicit collection grants; absence never expands to every collection. */
export interface Config { presetGrants: boolean; collections: string[]; principal: string; limit: number }
/** Deployment-owned identity, collection allowlist and result bound. */
export const Config: z<Config> = z.object({ presetGrants: z.boolean().default(false), collections: z.array(z.string()).default([]), principal: z.string().default('owner'), limit: z.number().min(1).max(100).step(1).default(10) })
/** Register a bounded, read-only query tool under the caller's preset scope.
 * @param ctx - Consumer scope with tools and knowledge services.
 * @param config - Explicit grants and result limit.
 */
export function apply(ctx: Context, config: Config): void {
  if (config.presetGrants && ctx.get('agentPresets') === undefined) throw new Error('Preset knowledge grants require agentPresets')
  ctx.effect(() => ctx.tools.register(defineTool({
    name: 'knowledge_search', description: 'Find authoritative reference material in explicitly granted knowledge collections. Results identify exact item versions and whether newer content exists. This tool cannot edit, share or promote knowledge.',
    parameters: { query: { type: 'string', required: true, description: 'Words to match in titles and indexed content.' } },
    output: { schema: { type: 'json' }, render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }] },
    async execute(args, exec) {
      const turn = exec.agent === undefined ? 0 : ctx.agents.turnBoundaryOf(exec.agent.session).lastTurn
      const citations: { collectionId: string; itemId: string; versionId: string; title: string; content: string; tier: string; stale: boolean }[] = []
      const presets = ctx.get('agentPresets')
      const preset = exec.agent === undefined ? undefined : presets?.composedPreset(exec.agent.ctx)
      const usePresetGrants = config.presetGrants || (preset !== undefined && presets?.memoryGrants(preset) !== undefined)
      const grant = !usePresetGrants || preset === undefined ? null : await ctx.knowledge.agentGrant(preset)
      const collections = usePresetGrants ? grant?.collections ?? [] : config.collections
      const principal = usePresetGrants ? grant?.approvedBy ?? '' : config.principal
      for (const collectionId of collections) {
        const matches = await ctx.knowledge.search(collectionId as KnowledgeCollectionId, args.query, principal, 'reference')
        for (const citation of matches.slice(0, config.limit - citations.length)) {
          if (exec.agent !== undefined) exec.agent.session.append('knowledge/citation', { turn, title: citation.item.title, collectionId, itemId: citation.item.id, versionId: citation.version.id, effectiveAt: citation.version.effectiveAt, tier: citation.collection.tier, stale: citation.stale })
          citations.push({ collectionId, itemId: citation.item.id, versionId: citation.version.id, title: citation.item.title, content: citation.version.content, tier: citation.collection.tier, stale: citation.stale })
        }
        if (citations.length >= config.limit) break
      }
      if (citations.length === 0 && exec.agent !== undefined) {
        const visible = (await Promise.all((['personal', 'organization', 'enterprise'] as const).map(tier => ctx.knowledge.collections(tier)))).flat()
          .filter(collection => collections.includes(collection.id))
          .map(collection => ({ id: collection.id, name: collection.name, tier: collection.tier }))
        exec.agent.session.append('knowledge/search-empty', { turn, collections: visible })
        return { citations, coverage: { status: 'authorized-collections-do-not-cover-query', collections: visible } }
      }
      return { citations }
    },
  })))
}
