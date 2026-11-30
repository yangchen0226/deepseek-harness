import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type {} from '@deepseek-ai/dsh-client-resources/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type { KnowledgeCollection, KnowledgeTier } from '@deepseek-ai/dsh-knowledge/types'
import { CitationTail, citationsDefinition, searchCoverageDefinition } from './citations.tsx'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { KnowledgeActions } from './page.tsx'
import type { KnowledgeItem, KnowledgeVersion, KnowledgePromotionProposal, KnowledgeShare, KnowledgeIndexJob } from '@deepseek-ai/dsh-knowledge/types'
import { KnowledgeCenter } from './page.tsx'
import { en, zh, type KnowledgeKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' { interface LocaleNamespaceMap { knowledge: KnowledgeKey } interface ResourceProtocolMap { 'knowledge-citation': { citation: import('@deepseek-ai/dsh-knowledge/types').KnowledgeCitation; current: KnowledgeVersion }; 'knowledge-agents': import('@deepseek-ai/dsh-api-agent-center-controller/types').CenterAgents; 'knowledge-agent-grant': import('@deepseek-ai/dsh-knowledge/types').KnowledgeAgentGrant | null; 'knowledge-grant-options': { collections: readonly KnowledgeCollection[] }; 'knowledge-items': { items: readonly KnowledgeItem[]; nextCursor?: string }; 'knowledge-item': { item: KnowledgeItem; versions: readonly KnowledgeVersion[] } | null; 'knowledge-governance': { proposals: readonly KnowledgePromotionProposal[]; shares: readonly KnowledgeShare[]; audits: readonly { id: string; grantId: string; action: 'created' | 'revoked'; actor: string; tenantId: string | null; subjects: readonly string[]; createdAt: number }[]; jobs: readonly KnowledgeIndexJob[] }; 'knowledge-collections': { collections: readonly KnowledgeCollection[]; health: { reachable: boolean; maintainerless: boolean; expiredShares: number } }; 'knowledge-maintainers': { members: readonly import('@deepseek-ai/dsh-knowledge/types').KnowledgeMember[] }; 'knowledge-referencing-agents': { agents: readonly { id: string; name?: string }[] } } }
export const inject = ['slots', 'locale', 'resources', 'remote', 'remote.knowledge', 'remote.agent', 'uiConversation']
/** Register the knowledge center resource and main-page slot. */
export function apply(ctx: Context): void {
  const knowledge = ctx.remote.knowledge
  const agents = ctx.remote.agent
  ctx.uiConversation.events.register(citationsDefinition)
  ctx.uiConversation.events.register(searchCoverageDefinition)
  ctx.effect(() => ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({ name: 'conversation.chat.turnTail', id: 'knowledge-citations', locale: 'knowledge', order: 40 }, CitationTail)))
  ctx.effect(() => ctx.locale.register('knowledge', { zh, en }))
  ctx.effect(() => ctx.resources.register<'knowledge-collections'>({ protocol: 'knowledge-collections', async *open(address) { const url = new URL(address); const tier = (url.searchParams.get('tier') ?? 'personal') as KnowledgeTier; yield await knowledge.collections({ tier }) } }))
  ctx.effect(() => ctx.resources.register<'knowledge-maintainers'>({ protocol: 'knowledge-maintainers', async *open(address) { yield await knowledge.maintainers({ collectionId: new URL(address).pathname.slice(1) }) } }))
  ctx.effect(() => ctx.resources.register<'knowledge-referencing-agents'>({ protocol: 'knowledge-referencing-agents', async *open(address) { yield await knowledge.referencingAgents({ collectionId: new URL(address).pathname.slice(1) }) } }))
  ctx.effect(() => ctx.resources.register<'knowledge-items'>({ protocol: 'knowledge-items', async *open(address) { const url = new URL(address); const cursor = url.searchParams.get('cursor'); yield await knowledge.list({ collectionId: url.pathname.slice(1), query: url.searchParams.get('query') ?? '', ...(cursor ? { cursor } : {}) }) } }))
  ctx.effect(() => ctx.resources.register<'knowledge-item'>({ protocol: 'knowledge-item', async *open(address) { yield await knowledge.item({ itemId: new URL(address).pathname.slice(1) }) } }))
  ctx.effect(() => ctx.resources.register<'knowledge-governance'>({ protocol: 'knowledge-governance', async *open(address) { yield await knowledge.governance({ collectionId: new URL(address).pathname.slice(1) }) } }))
  ctx.effect(() => ctx.resources.register<'knowledge-citation'>({ protocol: 'knowledge-citation', async *open(address) { const url = new URL(address); yield await knowledge.citation({ itemId: decodeURIComponent(url.pathname.slice(1)), versionId: url.searchParams.get('version') ?? '' }) } }))
  ctx.effect(() => ctx.resources.register<'knowledge-agents'>({ protocol: 'knowledge-agents', async *open() { yield await agents.list() } }))
  ctx.effect(() => ctx.resources.register<'knowledge-agent-grant'>({ protocol: 'knowledge-agent-grant', async *open(address) { yield await knowledge.agentGrant({ agentId: decodeURIComponent(new URL(address).pathname.slice(1)) }) } }))
  ctx.effect(() => ctx.resources.register<'knowledge-grant-options'>({ protocol: 'knowledge-grant-options', async *open() {
    const rows = await Promise.all((['personal', 'organization', 'enterprise'] as const).map(tier => requireResult(knowledge.collections({ tier }))))
    yield { ok: true, value: { collections: rows.flatMap(row => row.collections) } }
  } }))
  const actions: KnowledgeActions = {
    previewAgentGrant: (agentId, collections) => requireResult(knowledge.previewAgentGrant({ agentId, collections })),
    setAgentGrant: async (agentId, collections, confirmation) => { await requireResult(knowledge.setAgentGrant({ agentId, collections, ...(confirmation === undefined ? {} : { confirmation }) })) },
    setQueryCheck: async (collectionId, query, itemId) => { await requireResult(knowledge.setQueryChecks({ collectionId, checks: [{ query, expectedItemIds: [itemId as KnowledgeItem['id']], maxRank: 1 }] })) },
    createCollection: async (tier, name) => { await requireResult(knowledge.createCollection({ tier, name })) },
    createItem: async (collectionId, title, content, sensitivity) => { await requireResult(knowledge.createItem({ collectionId, title, content, sensitivity })) },
    revise: async (itemId, content, expectedVersionId) => { await requireResult(knowledge.revise({ itemId, content, expectedVersionId })) },
    promote: async (itemId, destination, destinationCollectionId, redaction) => { await requireResult(knowledge.promote({ itemId, destination, destinationCollectionId, redaction })) },
    review: async (proposalId, decision) => { await requireResult(knowledge.reviewPromotion({ proposalId, decision, reviewer: 'owner' })) },
    previewShare: async (collectionId, subjects, purpose, expiresAt, external) => requireResult(knowledge.previewShare({ collectionId, access: { kind: 'people', subjects }, purpose, expiresAt, ...(external === undefined ? {} : { external }) })),
    share: async (collectionId, subjects, purpose, expiresAt, confirmation, external) => { await requireResult(knowledge.share({ collectionId, access: { kind: 'people', subjects }, purpose, expiresAt, confirmation, ...(external === undefined ? {} : { external }) })) },
    revoke: async grantId => (await requireResult(knowledge.revoke({ grantId }))).affectedCitations,
    reindex: async collectionId => { await requireResult(knowledge.reindex({ collectionId })) },
    rollbackIndex: async (collectionId, versionId) => { await requireResult(knowledge.rollbackIndex({ collectionId, versionId })) },
  }
  const t = ctx.locale.bind('knowledge')
  ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'knowledge', locale: 'knowledge', inject: () => actions }, KnowledgeCenter)))
  ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: 'knowledge', order: 35, locale: 'knowledge', label: () => t('title') }, () => null)))
}

/** Mutations must surface a Remote rejection instead of displaying uncommitted success. */
async function requireResult<T>(pending: Promise<RemoteResult<T>>): Promise<T> {
  const result = await pending
  if (!result.ok) throw new Error(result.error.message)
  return result.value
}
