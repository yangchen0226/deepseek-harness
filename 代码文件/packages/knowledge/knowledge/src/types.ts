import type { Branded } from '@deepseek-ai/dsh-brand'

/** Opaque identity of an ownership-scoped knowledge collection. */
export type KnowledgeCollectionId = Branded<'KnowledgeCollectionId'>
/** Opaque identity shared by all versions of a knowledge item. */
export type KnowledgeItemId = Branded<'KnowledgeItemId'>
/** Opaque immutable content version used by citations. */
export type KnowledgeVersionId = Branded<'KnowledgeVersionId'>
/** Opaque identity of a reviewed upward-copy proposal. */
export type KnowledgeProposalId = Branded<'KnowledgeProposalId'>
/** Opaque identity of a purpose-bound sharing authorization. */
export type KnowledgeGrantId = Branded<'KnowledgeGrantId'>
/** Opaque identity of an index maintenance operation. */
export type KnowledgeJobId = Branded<'KnowledgeJobId'>
/** Ownership hierarchy; promotions may only move upward through approved copies. */
export type KnowledgeTier = 'personal' | 'organization' | 'enterprise'
/** Use authorization checked independently from audience membership. */
export type KnowledgePurpose = 'reference' | 'edit' | 'publish'

/** Resolved directory identity for one collection maintainer. */
export interface KnowledgeMember {
  readonly principal: string
  readonly displayName: string | null
  readonly status: 'resolved' | 'unavailable'
}

/** Host-owned directory seam; knowledge never invents names when it is absent. */
export interface KnowledgeDirectory {
  resolve(principals: readonly string[]): Promise<readonly KnowledgeMember[]>
}

/** Named knowledge boundary with an explicit maintainer set. */
export interface KnowledgeCollection {
  readonly id: KnowledgeCollectionId
  readonly tier: KnowledgeTier
  readonly name: string
  readonly maintainers: readonly string[]
  readonly maintainerResolution?: 'available' | 'unavailable' | undefined
  readonly createdAt: number
}
/** Exact source identity and tier retained by an approved promotion. */
export interface KnowledgeProvenance {
  readonly sourceItemId: KnowledgeItemId | null
  readonly sourceVersionId: KnowledgeVersionId | null
  readonly sourceTier: KnowledgeTier
  readonly promotedAt: number | null
}
/** Immutable content and its effective date and provenance. */
export interface KnowledgeVersion {
  readonly id: KnowledgeVersionId
  readonly itemId: KnowledgeItemId
  readonly content: string
  readonly createdAt: number
  readonly effectiveAt: number | null
  readonly provenance: KnowledgeProvenance
}
/** Metadata with an active version pointer; historic versions remain addressable. */
export interface KnowledgeItem {
  readonly id: KnowledgeItemId
  readonly collectionId: KnowledgeCollectionId
  readonly title: string
  /** Classification is explicit at the API boundary; unknown content cannot be promoted. */
  readonly sensitivity: 'public' | 'internal' | 'confidential' | 'unknown'
  readonly activeVersionId: KnowledgeVersionId
  readonly createdAt: number
  readonly updatedAt: number
}
/** Pinned source and destination requiring a maintainer decision before visibility. */
export interface KnowledgePromotionProposal {
  readonly id: KnowledgeProposalId
  readonly itemId: KnowledgeItemId
  readonly destination: KnowledgeTier
  readonly destinationCollectionId?: KnowledgeCollectionId | undefined
  readonly sourceVersionId?: KnowledgeVersionId | undefined
  readonly redaction: string
  readonly state: 'pending' | 'approved' | 'rejected'
  readonly reviewer: string | null
  readonly decisionReason: string | null
  readonly createdAt: number
  readonly appliedItemId: KnowledgeItemId | null
}
/** A stable reference resolves its original version even when the item advances. */
export interface KnowledgeCitation {
  readonly item: KnowledgeItem
  readonly version: KnowledgeVersion
  readonly collection: KnowledgeCollection
  readonly stale: boolean
}
/** Explicit audience, purpose, expiry and revocation facts. */
export interface KnowledgeShare {
  readonly id: KnowledgeGrantId
  readonly collectionId: KnowledgeCollectionId
  readonly access: { readonly kind: 'private' | 'people' | 'team' | 'organization' | 'enterprise'; readonly subjects: readonly string[] }
  readonly purpose: KnowledgePurpose
  readonly audience: number
  readonly expiresAt: number | null
  readonly revokedAt: number | null
  /** Explicit external tenant audience; external grants always require expiry and audit. */
  readonly external?: { readonly tenantId: string; readonly subjects: readonly string[] } | undefined
}
/** Immutable audit row for an external share or its revocation. */
export interface KnowledgeShareAudit {
  readonly id: string
  readonly grantId: KnowledgeGrantId
  readonly action: 'created' | 'revoked'
  readonly actor: string
  readonly tenantId: string | null
  readonly subjects: readonly string[]
  readonly createdAt: number
}
/** Maintenance outcome with source and destination index identities. */
export interface KnowledgeIndexJob {
  readonly evaluation?: { readonly passed: boolean; readonly checked: number; readonly failures: readonly string[] } | undefined
  readonly id: KnowledgeJobId
  readonly collectionId: KnowledgeCollectionId
  readonly state: 'running' | 'ready' | 'failed'
  readonly fromVersion: string | null
  readonly toVersion: string
  readonly cost: string
  readonly affectedQueries: readonly string[]
  readonly createdAt: number
}

/** Immutable lexical index snapshot and atomically selected active version. */
export interface KnowledgeIndexState {
  readonly active: string
  readonly snapshots: readonly { readonly id: string; readonly versions: readonly KnowledgeVersionId[]; readonly createdAt: number }[]
}

declare module '@deepseek-ai/dsh-session/types' {
  interface SessionEventMap {
    /** Exact version references returned by a knowledge query; content lives in the tool result.
     * @param data - Turn location and immutable source version metadata.
     */
    'knowledge/citation': { turn: number; title: string; collectionId: string; itemId: string; versionId: string; effectiveAt: number | null; tier: 'personal' | 'organization' | 'enterprise'; stale: boolean }
    /** Empty authorized search result; collection names explain the visible coverage boundary. */
    'knowledge/search-empty': { turn: number; collections: readonly { id: string; name: string; tier: 'personal' | 'organization' | 'enterprise' }[] }
  }
}

/** Fixed lexical retrieval assertion used before selecting a new index. */
export interface KnowledgeQueryCheck { readonly query: string; readonly expectedItemIds: readonly KnowledgeItemId[]; readonly maxRank: number }

/** Owner-approved collection allowlist checked on every preset knowledge request. */
export interface KnowledgeAgentGrant { readonly agentId: string; readonly collections: readonly KnowledgeCollectionId[]; readonly approvedBy: string; readonly updatedAt: number }
