import { z } from 'zod'
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import type { KnowledgeCollection, KnowledgeCollectionId, KnowledgeItem, KnowledgeItemId, KnowledgeVersion, KnowledgeVersionId, KnowledgePromotionProposal, KnowledgeProposalId, KnowledgeShare, KnowledgeGrantId, KnowledgeIndexJob, KnowledgeJobId, KnowledgeIndexState } from './types.ts'

const id = <T>() => z.string().transform(value => value as T)
const collectionId = id<KnowledgeCollectionId>()
const itemId = id<KnowledgeItemId>()
const versionId = id<KnowledgeVersionId>()
const proposalId = id<KnowledgeProposalId>()
const grantId = id<KnowledgeGrantId>()
const jobId = id<KnowledgeJobId>()
const provenance = z.object({ sourceItemId: itemId.nullable(), sourceVersionId: versionId.nullable(), sourceTier: z.enum(['personal', 'organization', 'enterprise']), promotedAt: z.number().nullable() })
const collection: z.ZodType<KnowledgeCollection> = z.object({ id: collectionId, tier: z.enum(['personal', 'organization', 'enterprise']), name: z.string(), maintainers: z.array(z.string()), maintainerResolution: z.enum(['available', 'unavailable']).optional(), createdAt: z.number() })
const version: z.ZodType<KnowledgeVersion> = z.object({ id: versionId, itemId, content: z.string(), createdAt: z.number(), effectiveAt: z.number().nullable(), provenance })
const item: z.ZodType<KnowledgeItem> = z.object({ id: itemId, collectionId, title: z.string(), sensitivity: z.enum(['public', 'internal', 'confidential', 'unknown']), activeVersionId: versionId, createdAt: z.number(), updatedAt: z.number() })
const proposal: z.ZodType<KnowledgePromotionProposal> = z.object({ id: proposalId, itemId, destination: z.enum(['personal', 'organization', 'enterprise']), destinationCollectionId: collectionId.optional(), sourceVersionId: versionId.optional(), redaction: z.string(), state: z.enum(['pending', 'approved', 'rejected']), reviewer: z.string().nullable(), decisionReason: z.string().nullable(), createdAt: z.number(), appliedItemId: itemId.nullable() })
const share: z.ZodType<KnowledgeShare> = z.object({ external: z.object({ tenantId: z.string(), subjects: z.array(z.string()) }).optional(), id: grantId, collectionId, access: z.object({ kind: z.enum(['private', 'people', 'team', 'organization', 'enterprise']), subjects: z.array(z.string()) }), purpose: z.enum(['reference', 'edit', 'publish']), audience: z.number().int().nonnegative(), expiresAt: z.number().nullable(), revokedAt: z.number().nullable() })
const indexJob: z.ZodType<KnowledgeIndexJob> = z.object({ evaluation: z.object({ passed: z.boolean(), checked: z.number(), failures: z.array(z.string()) }).optional(), id: jobId, collectionId, state: z.enum(['running', 'ready', 'failed']), fromVersion: z.string().nullable(), toVersion: z.string(), cost: z.string(), affectedQueries: z.array(z.string()), createdAt: z.number() })

/** Schema owner for versioned knowledge, grants and index snapshots. */
export const knowledgeDomain = defineDomain({ name: 'knowledge', version: 1, layout: 'per-record', tables: {
  agent_grants: domainTable<string, import('./types.ts').KnowledgeAgentGrant>(z.object({ agentId: z.string(), collections: z.array(collectionId), approvedBy: z.string(), updatedAt: z.number() })),
  query_checks: domainTable<KnowledgeCollectionId, readonly import('./types.ts').KnowledgeQueryCheck[]>(z.array(z.object({ query: z.string().min(1), expectedItemIds: z.array(itemId).min(1), maxRank: z.number().int().min(1).max(100) }))),
  collections: domainTable<KnowledgeCollectionId, KnowledgeCollection>(collection),
  items: domainTable<KnowledgeItemId, KnowledgeItem>(item),
  versions: domainTable<KnowledgeVersionId, KnowledgeVersion>(version),
  proposals: domainTable<KnowledgeProposalId, KnowledgePromotionProposal>(proposal),
  citation_reads: domainTable<string, { collectionId: KnowledgeCollectionId; itemId: KnowledgeItemId; versionId: KnowledgeVersionId; principal: string; purpose: KnowledgeShare['purpose'] }>(z.object({ collectionId, itemId, versionId, principal: z.string(), purpose: z.enum(['reference', 'edit', 'publish']) })),
  shares: domainTable<KnowledgeGrantId, KnowledgeShare>(share),
  share_audits: domainTable<string, import('./types.ts').KnowledgeShareAudit>(z.object({ id: z.string(), grantId, action: z.enum(['created', 'revoked']), actor: z.string(), tenantId: z.string().nullable(), subjects: z.array(z.string()), createdAt: z.number() })),
  indexes: domainTable<KnowledgeCollectionId, KnowledgeIndexState>(z.object({ active: z.string(), snapshots: z.array(z.object({ id: z.string(), versions: z.array(versionId), createdAt: z.number() })) })),
  index_jobs: domainTable<KnowledgeJobId, KnowledgeIndexJob>(indexJob),
} })
