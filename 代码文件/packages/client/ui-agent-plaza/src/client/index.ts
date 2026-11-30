import type { Context } from '@deepseek-ai/cordis'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type {} from '@deepseek-ai/dsh-client-resources/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type { PlazaEntry, PlazaDraft, PlazaReport, PlazaFeedback, PlazaSubscription } from '@deepseek-ai/dsh-agent-plaza/types'
import type { CenterAgents, CenterAgentDetail } from '@deepseek-ai/dsh-api-agent-center-controller/types'
import { AgentPlaza, NavigationIcon, type PlazaActions } from './page.tsx'
import { en, zh, type PlazaKey } from './locales.ts'
declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap { agentPlaza: PlazaKey }
  interface ResourceProtocolMap {
    'plaza-detail': { entry: PlazaEntry | null; versions: readonly PlazaEntry[]; reviews: readonly PlazaFeedback[] }
    'plaza-updates': { subscriptions: readonly PlazaSubscription[]; entries: readonly PlazaEntry[] }
    'plaza-search': { entries: readonly PlazaEntry[]; rankingBasis: string }
    'plaza-agents': CenterAgents
    'plaza-agent-detail': CenterAgentDetail
    'plaza-governance': { drafts: readonly PlazaDraft[]; reports: readonly PlazaReport[] }
  }
}
export const inject = ['slots', 'locale', 'resources', 'remote', 'remote.plaza', 'remote.agent']
/** Assemble owner-only discovery, publication review and installation. */
export function apply(ctx: Context): void {
  const { plaza, agent } = ctx.remote
  ctx.effect(() => ctx.locale.register('agentPlaza', { zh, en }))
  ctx.effect(() => ctx.resources.register<'plaza-detail'>({ protocol: 'plaza-detail', async *open(address) { yield await plaza.detail({ entryId: decodeURIComponent(new URL(address).pathname.slice(1)) }) } }))
  ctx.effect(() => ctx.resources.register<'plaza-search'>({ protocol: 'plaza-search', async *open(address) { yield await plaza.search({ query: new URL(address).searchParams.get('query') ?? '' }) } }))
  ctx.effect(() => ctx.resources.register<'plaza-updates'>({ protocol: 'plaza-updates', async *open() { yield await plaza.updates() } }))
  ctx.effect(() => ctx.resources.register<'plaza-agents'>({ protocol: 'plaza-agents', async *open() { yield await agent.list() } }))
  ctx.effect(() => ctx.resources.register<'plaza-agent-detail'>({ protocol: 'plaza-agent-detail', async *open(address) { yield await agent.detail({ agentId: decodeURIComponent(new URL(address).pathname.slice(1)) }) } }))
  ctx.effect(() => ctx.resources.register<'plaza-governance'>({ protocol: 'plaza-governance', async *open() { yield await plaza.governance() } }))
  const actions: PlazaActions = {
    reviewExecution: async (entryId, recordId, rating, comment) => { await requireResult(plaza.reviewExecution({ entryId, recordId, rating, comment })) },
    subscribe: async (entryId, enabled) => { await requireResult(plaza.subscribe({ entryId, enabled })) },
    inspectInstall: (entryId, version) => requireResult(plaza.installPreview({ entryId, version })),
    confirmInstall: async (entryId, version, confirmation) => { await requireResult(plaza.confirmInstall({ entryId, version, confirmation })) },
    publish: async (sourcePresetId, name, task, summary, memory, version, supportContact, previousEntryId, memoryGrants, contract, suppliedToolGrants) => {
      const detail = await requireResult(agent.detail({ agentId: sourcePresetId }))
      const toolGrants = suppliedToolGrants.length === 0 ? detail.grants.tools.map(name => ({ name, reason: `Required for ${task}`, filesystem: [], network: [], shell: [] })) : suppliedToolGrants
      await requireResult(plaza.publish({ author: 'owner', draft: { sourcePresetId, name, task, summary, memory, memoryGrants, version, supportContact, contract, toolGrants, ...(previousEntryId ? { previousEntryId: previousEntryId as PlazaEntry['id'] } : {}), tools: detail.grants.tools, trust: 'community' } }))
    },
    reviewPublication: async (draftId, decision, reason) => { await requireResult(plaza.reviewPublication({ draftId, decision, reviewer: 'owner', reason })) },
    report: async (entryId, reason) => { await requireResult(plaza.report({ entryId, reason })) },
    reviewReport: async (reportId, decision, reason) => { await requireResult(plaza.reviewReport({ reportId, decision, reviewer: 'owner', reason })) },
  }
  ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'agent-plaza', locale: 'agentPlaza', inject: () => actions }, AgentPlaza)))
  const t = ctx.locale.bind('agentPlaza')
  ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: 'agent-plaza', order: 32, locale: 'agentPlaza', label: () => t('plaza') }, NavigationIcon)))
}
async function requireResult<T>(pending: Promise<RemoteResult<T>>): Promise<T> {
  const result = await pending
  if (!result.ok) throw new Error(result.error.message)
  return result.value
}
