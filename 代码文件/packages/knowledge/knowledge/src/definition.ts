/** Replaceable knowledge service contract; providers own storage and retrieval. */
import { Service, type Context } from '@deepseek-ai/cordis'
import type { KnowledgeCollection, KnowledgeCollectionId, KnowledgeItem, KnowledgeItemId, KnowledgeVersion, KnowledgeVersionId, KnowledgePromotionProposal, KnowledgeProposalId, KnowledgeShare, KnowledgeGrantId, KnowledgeIndexJob, KnowledgeTier, KnowledgePurpose, KnowledgeMember, KnowledgeShareAudit } from './types.ts'

declare module '@deepseek-ai/cordis' { interface Context { knowledge: KnowledgeEngine; knowledgeDirectory?: import('./types.ts').KnowledgeDirectory } }
/** Providers register one knowledge implementation; consumers depend on this contract. */
export abstract class KnowledgeEngine extends Service {
  constructor(ctx: Context) { super(ctx, 'knowledge') }
  /** Read the current preset allowlist; no row means no knowledge access.
   * @param agentId - Installed preset identity.
   * @returns Owner-reviewed allowlist, or null.
   */
  abstract agentGrant(agentId: string): Promise<import('./types.ts').KnowledgeAgentGrant | null>
  /** Replace a reviewed allowlist with optimistic concurrency and maintainer authorization.
   * @param agentId - Installed preset identity.
   * @param collections - Complete allowed collection set.
   * @param approvedBy - Trusted maintainer identity, also used for retrieval authorization.
   * @param expected - Previously reviewed collection set.
   * @returns Committed grant, applied to subsequent retrievals.
   */
  abstract setAgentGrant(agentId: string, collections: readonly KnowledgeCollectionId[], approvedBy: string, expected: readonly KnowledgeCollectionId[]): Promise<import('./types.ts').KnowledgeAgentGrant>
  /** Create a named collection with explicit maintainers.
   * @param tier - Ownership tier to inspect or create.
   * @param name - Human-readable collection name.
   * @param maintainers - Principals allowed to maintain the collection.
   * @returns Persisted collection metadata.
   */
  abstract createCollection(tier: KnowledgeTier, name: string, maintainers: readonly string[]): Promise<KnowledgeCollection>
  /** Create immutable source content in an existing collection.
   * @param collectionId - Explicit collection identity.
   * @param title - Human-readable item title.
   * @param content - Complete content for the new immutable version.
   * @param sensitivity - Declared information sensitivity; omission keeps the item unknown and blocks promotion.
   * @returns Metadata pointing to the first immutable version.
   */
  abstract createItem(collectionId: KnowledgeCollectionId, title: string, content: string, sensitivity?: KnowledgeItem['sensitivity']): Promise<KnowledgeItem>
  /** List collections in one ownership tier.
   * @param tier - Ownership tier to inspect or create.
   * @returns Collections in the selected tier.
   */
  abstract collections(tier: KnowledgeTier): Promise<readonly KnowledgeCollection[]>
  /** List item metadata without copying content.
   * @param collectionId - Explicit collection identity.
   * @param query - Words to match; omission lists all metadata.
   * @returns Matching metadata and an optional continuation cursor.
   */
  abstract list(collectionId: KnowledgeCollectionId, query?: string): Promise<{ items: readonly KnowledgeItem[]; nextCursor?: string }>
  /** Resolve immutable versions and their provenance.
   * @param itemId - Stable item identity.
   * @returns Item history, or undefined when absent.
   */
  abstract item(itemId: KnowledgeItemId): Promise<{ item: KnowledgeItem; versions: readonly KnowledgeVersion[] } | undefined>
  /** Propose an upward copy; never move the original item.
   * @param itemId - Stable item identity.
   * @param destination - Higher ownership tier for the proposed copy.
   * @param redaction - Complete reviewed replacement content; blank preserves the source.
   * @param destinationCollectionId - Explicit destination; omission is allowed only for a unique destination.
   * @returns Pending review; the original item stays in place.
   */
  abstract promote(itemId: KnowledgeItemId, destination: KnowledgeTier, redaction?: string, destinationCollectionId?: KnowledgeCollectionId): Promise<KnowledgePromotionProposal>
  /** Require the destination maintainer before copying the pinned version.
   * @param proposalId - Pending promotion identity.
   * @param decision - Human approval or rejection.
   * @param reviewer - Trusted maintainer principal.
   * @param redaction - Complete reviewed replacement content; blank preserves the source.
   * @returns Committed review and the copied item identity when approved.
   */
  abstract reviewPromotion(proposalId: KnowledgeProposalId, decision: 'approve' | 'reject', reviewer: string, redaction?: string): Promise<KnowledgePromotionProposal>
  /** Append a new version only if the expected current version matches.
   * @param itemId - Stable item identity.
   * @param content - Complete content for the new immutable version.
   * @param expectedVersionId - Version the caller reviewed before editing.
   * @returns New immutable content version.
   */
  abstract revise(itemId: KnowledgeItemId, content: string, expectedVersionId: KnowledgeVersionId): Promise<KnowledgeVersion>
  /** Resolve the exact cited version with audience and purpose checks.
   * @param itemId - Stable item identity.
   * @param versionId - Exact retained version identity.
   * @param principal - Authorized consumer identity.
   * @param purpose - Requested use, checked independently from audience.
   * @returns Exact content and current stale status after authorization; records a distinct principal/version reference for revocation impact.
   */
  abstract citation(itemId: KnowledgeItemId, versionId: KnowledgeVersionId, principal: string, purpose: KnowledgePurpose): Promise<import('./types.ts').KnowledgeCitation>
  /** Read proposals, shares and index jobs for a collection.
   * @param collectionId - Explicit collection identity.
   * @returns Retained proposals, sharing decisions and maintenance jobs.
   */
  abstract governance(collectionId: KnowledgeCollectionId): Promise<{ proposals: readonly KnowledgePromotionProposal[]; shares: readonly KnowledgeShare[]; audits: readonly KnowledgeShareAudit[]; jobs: readonly KnowledgeIndexJob[] }>
  /** Grant one explicit purpose and audience with an optional expiry.
   * @param collectionId - Explicit collection identity.
   * @param access - Explicit audience kind and subjects.
   * @param purpose - Requested use, checked independently from audience.
   * @param expiresAt - Future expiry timestamp, or null for no expiry.
   * @param expectedGrants - Reviewed grant identities and revocation state; mismatch rejects before mutation.
   * @param external - Optional external tenant and subject list; requires expiry and organization or enterprise ownership.
   * @returns Committed grant and its audience size.
   */
  abstract share(collectionId: KnowledgeCollectionId, access: KnowledgeShare['access'], purpose: KnowledgePurpose, expiresAt?: number | null, expectedGrants?: readonly Pick<KnowledgeShare, 'id' | 'revokedAt'>[], external?: KnowledgeShare['external']): Promise<KnowledgeShare>
  /** Revoke future access while retaining citation identity.
   * @param grantId - Sharing grant identity.
   * @returns Revocation result and number of distinct principal/version references that lose access; repeat revocation reports zero.
   */
  abstract revoke(grantId: KnowledgeGrantId): Promise<{ revoked: boolean; affectedCitations: number }>
  /** Set fixed retrieval checks for subsequent index builds.
   * @param collectionId - Explicit collection identity.
   * @param checks - Expected items and maximum accepted rank for each query.
   */
  abstract setQueryChecks(collectionId: KnowledgeCollectionId, checks: readonly import('./types.ts').KnowledgeQueryCheck[]): Promise<void>
  /** Evaluate a new index before atomically switching its active pointer.
   * @param collectionId - Explicit collection identity.
   * @returns Maintenance result identifying old and new indexes.
   */
  abstract reindex(collectionId: KnowledgeCollectionId): Promise<KnowledgeIndexJob>
  /** Restore a retained index without altering item versions.
   * @param collectionId - Explicit collection identity.
   * @param versionId - Exact retained version identity.
   */
  abstract rollbackIndex(collectionId: KnowledgeCollectionId, versionId: string): Promise<void>
  /** Query only the active index under audience and purpose authorization.
   * @param collectionId - Explicit collection identity.
   * @param query - Words to match; omission lists all metadata.
   * @param principal - Authorized consumer identity.
   * @param purpose - Requested use, checked independently from audience.
   * @returns Authorized citations from the active index.
   */
  abstract search(collectionId: KnowledgeCollectionId, query: string, principal: string, purpose: KnowledgePurpose): Promise<readonly import('./types.ts').KnowledgeCitation[]>
  /** Report provider availability and governance health.
   * @param tier - Ownership tier to inspect or create.
   * @returns Availability and tier-scoped governance counters.
   */
  abstract health(tier: KnowledgeTier): Promise<{ reachable: boolean; maintainerless: boolean; expiredShares: number }>
  /** Resolve collection maintainers through the host directory when available.
   * @param collectionId - Collection whose maintainer principals should be resolved.
   * @returns Explicit directory results; unavailable entries retain their principal only.
   */
  abstract maintainers(collectionId: KnowledgeCollectionId): Promise<readonly KnowledgeMember[]>
}
