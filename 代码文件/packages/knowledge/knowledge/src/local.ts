import { KnowledgeError } from './error.ts'
import { createHash, randomUUID } from 'node:crypto'
import { Service, type Context } from '@deepseek-ai/cordis'
import type { Domain } from '@deepseek-ai/dsh-storage-domain'
import { knowledgeDomain } from './domain.ts'
import type { KnowledgeCollection, KnowledgeCollectionId, KnowledgeItem, KnowledgeItemId, KnowledgeVersion, KnowledgeVersionId, KnowledgePromotionProposal, KnowledgeProposalId, KnowledgeShare, KnowledgeGrantId, KnowledgeIndexJob, KnowledgeJobId, KnowledgeTier, KnowledgePurpose, KnowledgeMember, KnowledgeShareAudit } from './types.ts'

export type * from './types.ts'
export { knowledgeDomain } from './domain.ts'
import { KnowledgeEngine } from './definition.ts'

/** Owner of tiered knowledge, version history and human governance records. */
export default class LocalKnowledge extends KnowledgeEngine {
  static inject = ['storageDomain']
  private domain!: Domain<typeof knowledgeDomain>
  private readonly operations = new Map<string, Promise<unknown>>()
  private closing = false
  constructor(ctx: Context) { super(ctx) }
  protected async [Service.init](): Promise<void> {
    this.domain = await this.ctx.storageDomain.open(knowledgeDomain)
    this.ctx.effect(() => async () => { this.closing = true; await Promise.allSettled(this.operations.values()); await this.domain.close() })
    for (const [id, job] of this.domain.table('index_jobs').entries()) {
      if (job.state !== 'running') continue
      const committed = this.domain.table('indexes').get(job.collectionId)?.snapshots.some(snapshot => snapshot.id === job.toVersion) === true
      await this.domain.table('index_jobs').put(id, { ...job, state: committed ? 'ready' : 'failed' })
    }
  }
  private serial<T>(key: string, operation: () => Promise<T>): Promise<T> {
    if (this.closing) return Promise.reject(new KnowledgeError('Knowledge service is closing', 'KNOWLEDGE_UNAVAILABLE'))
    const pending = (this.operations.get(key) ?? Promise.resolve()).catch(() => undefined).then(operation)
    this.operations.set(key, pending)
    void pending.finally(() => { if (this.operations.get(key) === pending) this.operations.delete(key) }).catch(() => undefined)
    return pending
  }
  async agentGrant(agentId: string): Promise<import('./types.ts').KnowledgeAgentGrant | null> { return this.domain.table('agent_grants').get(agentId) ?? null }
  setAgentGrant(agentId: string, collections: readonly KnowledgeCollectionId[], approvedBy: string, expected: readonly KnowledgeCollectionId[]): Promise<import('./types.ts').KnowledgeAgentGrant> {
    return this.serial(`agent:${agentId}`, async () => {
      if (!agentId.trim() || !approvedBy.trim()) throw new KnowledgeError('Preset and approver are required', 'KNOWLEDGE_INVALID_REQUEST')
      const table = this.domain.table('agent_grants')
      const signature = (ids: readonly KnowledgeCollectionId[]) => JSON.stringify([...new Set(ids)].sort())
      if (signature(table.get(agentId)?.collections ?? []) !== signature(expected)) throw new KnowledgeError('Knowledge grants changed; review again', 'KNOWLEDGE_CONFLICT')
      for (const id of collections) if (!this.domain.table('collections').get(id)?.maintainers.includes(approvedBy)) throw new KnowledgeError('Only collection maintainers may grant preset access', 'KNOWLEDGE_ACCESS_DENIED')
      const value = { agentId, collections: [...new Set(collections)], approvedBy, updatedAt: Date.now() }
      await table.put(agentId, value)
      return value
    })
  }
  /** Create a collection owned by the supplied maintainer set. */
  createCollection(tier: KnowledgeTier, name: string, maintainers: readonly string[]): Promise<KnowledgeCollection> { return this.serial('collections', () => this.createCollectionCore(tier, name, maintainers)) }
  private async createCollectionCore(tier: KnowledgeTier, name: string, maintainers: readonly string[]): Promise<KnowledgeCollection> {
    if (!name.trim() || maintainers.some(maintainer => !maintainer.trim())) throw new KnowledgeError('Knowledge collection requires a name and maintainers', 'KNOWLEDGE_INVALID_REQUEST')
    const collection: KnowledgeCollection = { id: randomUUID() as KnowledgeCollectionId, tier, name: name.trim(), maintainers: [...maintainers], maintainerResolution: this.ctx.get('knowledgeDirectory') === undefined ? 'unavailable' : 'available', createdAt: Date.now() }
    await this.domain.table('collections').put(collection.id, collection)
    return collection
  }
  /** Create the first immutable version of an item in an existing collection. */
  createItem(collectionId: KnowledgeCollectionId, title: string, content: string, sensitivity: KnowledgeItem['sensitivity'] = 'unknown'): Promise<KnowledgeItem> { return this.serial(collectionId, () => this.createItemCore(collectionId, title, content, sensitivity)) }
  private async createItemCore(collectionId: KnowledgeCollectionId, title: string, content: string, sensitivity: KnowledgeItem['sensitivity'] = 'unknown'): Promise<KnowledgeItem> {
    if (this.domain.table('collections').get(collectionId) === undefined) throw new KnowledgeError('Knowledge collection not found', 'KNOWLEDGE_NOT_FOUND')
    if (!title.trim() || !content.trim()) throw new KnowledgeError('Knowledge item requires a title and content', 'KNOWLEDGE_INVALID_REQUEST')
    const now = Date.now(); const id = randomUUID() as KnowledgeItemId; const versionId = randomUUID() as KnowledgeVersionId
    const version: KnowledgeVersion = { id: versionId, itemId: id, content: content.trim(), createdAt: now, effectiveAt: now, provenance: { sourceItemId: null, sourceVersionId: null, sourceTier: this.domain.table('collections').get(collectionId)!.tier, promotedAt: null } }
    const item: KnowledgeItem = { id, collectionId, title: title.trim(), sensitivity, activeVersionId: versionId, createdAt: now, updatedAt: now }
    await this.domain.table('versions').put(versionId, version); await this.domain.table('items').put(id, item)
    return item
  }
  /** List collections in one ownership tier. */
  async collections(tier: KnowledgeTier): Promise<readonly KnowledgeCollection[]> { return [...this.domain.table('collections').entries()].map(([, value]) => value).filter(value => value.tier === tier) }
  /** Resolve names through the optional host directory without fabricating identities. */
  async maintainers(collectionId: KnowledgeCollectionId): Promise<readonly KnowledgeMember[]> {
    const collection = this.domain.table('collections').get(collectionId)
    if (collection === undefined) throw new KnowledgeError('Knowledge collection not found', 'KNOWLEDGE_NOT_FOUND')
    const directory = this.ctx.get('knowledgeDirectory')
    if (directory === undefined) return collection.maintainers.map(principal => ({ principal, displayName: null, status: 'unavailable' as const }))
    const resolved = await directory.resolve(collection.maintainers)
    const byPrincipal = new Map(resolved.map(member => [member.principal, member]))
    return collection.maintainers.map(principal => byPrincipal.get(principal) ?? { principal, displayName: null, status: 'unavailable' as const })
  }
  private visible(item: KnowledgeItem): boolean {
    return !item.id.startsWith('promotion:') || this.domain.table('proposals').get(item.id.slice(10) as KnowledgeProposalId)?.state === 'approved'
  }
  /** List item metadata; content is resolved separately to make citations explicit. */
  async list(collectionId: KnowledgeCollectionId, query: string = ''): Promise<{ items: readonly KnowledgeItem[]; nextCursor?: string }> {
    const normalized = query.trim().toLocaleLowerCase()
    const items = [...this.domain.table('items').entries()].map(([, value]) => value).filter(value => this.visible(value) && value.collectionId === collectionId && (!normalized || value.title.toLocaleLowerCase().includes(normalized))).sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id))
    return { items }
  }
  /** Resolve an item with all versions and provenance needed for a citation card. */
  async item(itemId: KnowledgeItemId): Promise<{ item: KnowledgeItem; versions: readonly KnowledgeVersion[] } | undefined> {
    const item = this.domain.table('items').get(itemId)
    if (item === undefined || !this.visible(item)) return undefined
    return { item, versions: [...this.domain.table('versions').entries()].map(([, value]) => value).filter(value => value.itemId === itemId).sort((a, b) => b.createdAt - a.createdAt) }
  }
  /** Create a promotion proposal; no item is moved or copied at this step. */
  promote(itemId: KnowledgeItemId, destination: KnowledgeTier, redaction: string = '', destinationCollectionId?: KnowledgeCollectionId): Promise<KnowledgePromotionProposal> { return this.serial(itemId, () => this.promoteCore(itemId, destination, redaction, destinationCollectionId)) }
  private async promoteCore(itemId: KnowledgeItemId, destination: KnowledgeTier, redaction: string = '', destinationCollectionId?: KnowledgeCollectionId): Promise<KnowledgePromotionProposal> {
    const source = this.domain.table('items').get(itemId)
    if (source === undefined || !this.visible(source)) throw new KnowledgeError('Knowledge item not found', 'KNOWLEDGE_NOT_FOUND')
    const collection = this.domain.table('collections').get(source.collectionId)
    if (source.sensitivity === 'unknown') throw new KnowledgeError('Knowledge sensitivity must be classified before promotion', 'KNOWLEDGE_INVALID_REQUEST')
    const levels = { personal: 0, organization: 1, enterprise: 2 }
    if (collection === undefined || levels[destination] <= levels[collection.tier]) throw new KnowledgeError('Promotion destination must be a higher tier', 'KNOWLEDGE_INVALID_REQUEST')
    const destinations = await this.collections(destination)
    const target = destinationCollectionId === undefined ? (destinations.length === 1 ? destinations[0] : undefined) : destinations.find(row => row.id === destinationCollectionId)
    if (target === undefined) throw new KnowledgeError('Select an explicit destination collection in the requested tier', 'KNOWLEDGE_INVALID_REQUEST')
    const proposal: KnowledgePromotionProposal = { id: randomUUID() as KnowledgeProposalId, itemId, destination, destinationCollectionId: target.id, sourceVersionId: source.activeVersionId, redaction: redaction.trim(), state: 'pending', reviewer: null, decisionReason: null, createdAt: Date.now(), appliedItemId: null }
    await this.domain.table('proposals').put(proposal.id, proposal)
    return proposal
  }
  /** Approve or reject a proposal. Approval copies the active version and preserves source provenance. */
  async reviewPromotion(proposalId: KnowledgeProposalId, decision: 'approve' | 'reject', reviewer: string, redaction?: string): Promise<KnowledgePromotionProposal> {
    return this.serial(proposalId, async () => {
    const proposals = this.domain.table('proposals')
    const current = proposals.get(proposalId)
    if (current === undefined || current.state !== 'pending') throw new KnowledgeError('Promotion proposal is not pending', 'KNOWLEDGE_CONFLICT')
    if (!reviewer.trim()) throw new KnowledgeError('Reviewer is required', 'KNOWLEDGE_INVALID_REQUEST')
    if (decision === 'reject') { const next = { ...current, state: 'rejected' as const, reviewer: reviewer.trim(), decisionReason: (redaction ?? '').trim() || 'Rejected by reviewer' }; await proposals.put(proposalId, next); return next }
    const source = this.domain.table('items').get(current.itemId)
    const sourceCollection = source === undefined ? undefined : this.domain.table('collections').get(source.collectionId)
    if (source === undefined || sourceCollection === undefined) throw new KnowledgeError('Promotion source is missing', 'KNOWLEDGE_NOT_FOUND')
    const destinationCollection = current.destinationCollectionId === undefined ? undefined : this.domain.table('collections').get(current.destinationCollectionId)
    if (destinationCollection === undefined) throw new KnowledgeError('Promotion destination collection is missing', 'KNOWLEDGE_NOT_FOUND')
    if (!destinationCollection.maintainers.includes(reviewer)) throw new KnowledgeError('Reviewer must maintain the destination collection', 'KNOWLEDGE_ACCESS_DENIED')
    const sourceVersion = current.sourceVersionId === undefined ? undefined : this.domain.table('versions').get(current.sourceVersionId)
    if (sourceVersion === undefined) throw new KnowledgeError('Promotion source version is missing', 'KNOWLEDGE_NOT_FOUND')
    const now = Date.now(); const promotedItemId = `promotion:${proposalId}` as KnowledgeItemId; const promotedVersionId = `promotion:${proposalId}` as KnowledgeVersionId
    const promotedContent = (redaction ?? current.redaction).trim() || sourceVersion.content
    const promotedVersion: KnowledgeVersion = { id: promotedVersionId, itemId: promotedItemId, content: promotedContent, createdAt: now, effectiveAt: now, provenance: { sourceItemId: source.id, sourceVersionId: sourceVersion.id, sourceTier: sourceCollection.tier, promotedAt: now } }
    const promotedItem: KnowledgeItem = { id: promotedItemId, collectionId: destinationCollection.id, title: source.title, sensitivity: source.sensitivity, activeVersionId: promotedVersionId, createdAt: now, updatedAt: now }
    await this.domain.table('versions').put(promotedVersionId, promotedVersion); await this.domain.table('items').put(promotedItemId, promotedItem)
    const next = { ...current, state: 'approved' as const, reviewer: reviewer.trim(), decisionReason: null, appliedItemId: promotedItemId }; await proposals.put(proposalId, next); return next
    })
  }
  /** Append a version without changing the content returned by an existing citation. */
  async revise(itemId: KnowledgeItemId, content: string, expectedVersionId: KnowledgeVersionId): Promise<KnowledgeVersion> {
    const initial = this.domain.table('items').get(itemId)
    if (initial === undefined) throw new KnowledgeError('Knowledge item not found', 'KNOWLEDGE_NOT_FOUND')
    return this.serial(initial.collectionId, async () => {
      const item = this.domain.table('items').get(itemId)
      if (item === undefined || !this.visible(item) || item.activeVersionId !== expectedVersionId) throw new KnowledgeError('Knowledge item changed; refresh before saving', 'KNOWLEDGE_CONFLICT')
      if (!content.trim()) throw new KnowledgeError('Knowledge content must not be empty', 'KNOWLEDGE_INVALID_REQUEST')
      const previous = this.domain.table('versions').get(item.activeVersionId)!
      const version: KnowledgeVersion = { ...previous, id: randomUUID() as KnowledgeVersionId, content: content.trim(), createdAt: Date.now(), effectiveAt: Date.now() }
      await this.domain.table('versions').put(version.id, version)
      await this.domain.table('items').put(itemId, { ...item, activeVersionId: version.id, updatedAt: version.createdAt })
      return version
    })
  }
  /** Read one exact citation after checking both audience and purpose at read time. */
  async citation(itemId: KnowledgeItemId, versionId: KnowledgeVersionId, principal: string, purpose: KnowledgePurpose): Promise<import('./types.ts').KnowledgeCitation> {
    const initial = this.domain.table('items').get(itemId)
    if (initial === undefined) throw new KnowledgeError('Knowledge citation not found', 'KNOWLEDGE_NOT_FOUND')
    return this.serial(initial.collectionId, async () => {
      const item = this.domain.table('items').get(itemId)
      const version = this.domain.table('versions').get(versionId)
      if (item === undefined || !this.visible(item) || version === undefined || version.itemId !== itemId) throw new KnowledgeError('Knowledge citation not found', 'KNOWLEDGE_NOT_FOUND')
      const collection = this.domain.table('collections').get(item.collectionId)!
      if (!this.canAccess(collection, principal, purpose)) throw new KnowledgeError('Knowledge access denied for this audience and purpose', 'KNOWLEDGE_ACCESS_DENIED')
      const key = createHash('sha256').update(JSON.stringify([itemId, versionId, principal, purpose])).digest('hex')
      if (this.domain.table('citation_reads').get(key) === undefined) await this.domain.table('citation_reads').put(key, { collectionId: collection.id, itemId, versionId, principal, purpose })
      return { item, version, collection, stale: item.activeVersionId !== versionId }
    })
  }
  private canAccess(collection: KnowledgeCollection, principal: string, purpose: KnowledgePurpose): boolean {
    if (collection.maintainers.includes(principal)) return true
    return [...this.domain.table('shares').entries()].some(([, grant]) => grant.collectionId === collection.id
      && grant.purpose === purpose && grant.revokedAt === null && (grant.expiresAt === null || grant.expiresAt > Date.now())
      && grant.access.kind !== 'private' && (grant.access.subjects.includes(principal) || (grant.external !== undefined && grant.external.subjects.includes(principal.split(':', 2)[1] ?? '') && principal.startsWith(`${grant.external.tenantId}:`))))
  }
  /** Read review queues and retained grant decisions for one source collection. */
  async governance(collectionId: KnowledgeCollectionId): Promise<{ proposals: readonly KnowledgePromotionProposal[]; shares: readonly KnowledgeShare[]; audits: readonly KnowledgeShareAudit[]; jobs: readonly KnowledgeIndexJob[] }> {
    const items = new Set((await this.list(collectionId)).items.map(item => item.id))
    const shares = [...this.domain.table('shares').entries()].map(([, row]) => row).filter(row => row.collectionId === collectionId)
    const shareIds = new Set(shares.map(row => row.id))
    return { proposals: [...this.domain.table('proposals').entries()].map(([, row]) => row).filter(row => items.has(row.itemId)), shares,
      audits: [...this.domain.table('share_audits').entries()].map(([, row]) => row).filter(row => shareIds.has(row.grantId)),
      jobs: [...this.domain.table('index_jobs').entries()].map(([, row]) => row).filter(row => row.collectionId === collectionId) }
  }
  /** Grant one purpose on one collection; access and purpose remain separate values. */
  share(collectionId: KnowledgeCollectionId, access: KnowledgeShare['access'], purpose: KnowledgePurpose, expiresAt: number | null = null, expectedGrants?: readonly Pick<KnowledgeShare, 'id' | 'revokedAt'>[], external?: KnowledgeShare['external']): Promise<KnowledgeShare> {
    return this.serial(collectionId, () => {
      if (expectedGrants !== undefined) {
        const current = [...this.domain.table('shares').entries()].map(([, row]) => row).filter(row => row.collectionId === collectionId)
        const signature = (rows: readonly Pick<KnowledgeShare, 'id' | 'revokedAt'>[]) => JSON.stringify(rows.map(row => [row.id, row.revokedAt]).sort())
        if (signature(current) !== signature(expectedGrants)) throw new KnowledgeError('Knowledge grants changed; review sharing again', 'KNOWLEDGE_CONFLICT')
      }
      return this.shareCore(collectionId, access, purpose, expiresAt, external)
    })
  }
  private async shareCore(collectionId: KnowledgeCollectionId, access: KnowledgeShare['access'], purpose: KnowledgePurpose, expiresAt: number | null = null, external?: KnowledgeShare['external']): Promise<KnowledgeShare> {
    const collection = this.domain.table('collections').get(collectionId); if (collection === undefined) throw new KnowledgeError('Knowledge collection not found', 'KNOWLEDGE_NOT_FOUND')
    if (expiresAt !== null && (!Number.isFinite(expiresAt) || expiresAt <= Date.now())) throw new KnowledgeError('Sharing expiry must be in the future', 'KNOWLEDGE_INVALID_REQUEST')
    if (access.subjects.some(subject => !subject.trim()) || new Set(access.subjects).size !== access.subjects.length) throw new KnowledgeError('Sharing subjects must be nonempty and distinct', 'KNOWLEDGE_INVALID_REQUEST')
    if (access.kind !== 'private' && access.subjects.length === 0) throw new KnowledgeError('Select at least one sharing subject', 'KNOWLEDGE_INVALID_REQUEST')
    if (access.kind === 'private' && access.subjects.length > 0) throw new KnowledgeError('Private access cannot name subjects', 'KNOWLEDGE_INVALID_REQUEST')
    if (collection.tier === 'personal' && ['organization', 'enterprise'].includes(access.kind)) throw new KnowledgeError('Personal collection cannot grant organization access', 'KNOWLEDGE_INVALID_REQUEST')
    if (external !== undefined) {
      if (!['organization', 'enterprise'].includes(collection.tier) || expiresAt === null || !external.tenantId.trim() || external.subjects.length === 0 || external.subjects.some(subject => !subject.trim())) throw new KnowledgeError('External sharing requires an organization or enterprise collection, a tenant, subjects and an expiry', 'KNOWLEDGE_INVALID_REQUEST')
    }
    const grant: KnowledgeShare = { ...(external === undefined ? {} : { external }), id: randomUUID() as KnowledgeGrantId, collectionId, access, purpose, audience: external === undefined ? (access.kind === 'private' ? 1 : access.subjects.length) : external.subjects.length, expiresAt, revokedAt: null }
    await this.domain.table('shares').put(grant.id, grant)
    if (external !== undefined) { const audit = { id: randomUUID(), grantId: grant.id, action: 'created' as const, actor: 'owner', tenantId: external.tenantId, subjects: [...external.subjects], createdAt: Date.now() }; await this.domain.table('share_audits').put(audit.id, audit) }
    return grant
  }
  /** Revoke future access while retaining historical citation identity. */
  revoke(grantId: KnowledgeGrantId): Promise<{ revoked: boolean; affectedCitations: number }> {
    const grant = this.domain.table('shares').get(grantId)
    if (grant === undefined) return Promise.reject(new KnowledgeError('Knowledge grant not found', 'KNOWLEDGE_NOT_FOUND'))
    return this.serial(grant.collectionId, async () => {
      const current = this.domain.table('shares').get(grantId)!
      if (current.revokedAt !== null) return { revoked: true, affectedCitations: 0 }
      const collection = this.domain.table('collections').get(current.collectionId)!
      const accessible = [...this.domain.table('citation_reads').entries()].map(([, row]) => row)
        .filter(row => row.collectionId === current.collectionId && row.purpose === current.purpose && this.canAccess(collection, row.principal, row.purpose))
      await this.domain.table('shares').put(grantId, { ...current, revokedAt: Date.now() })
      if (current.external !== undefined) { const audit = { id: randomUUID(), grantId, action: 'revoked' as const, actor: 'owner', tenantId: current.external.tenantId, subjects: [...current.external.subjects], createdAt: Date.now() }; await this.domain.table('share_audits').put(audit.id, audit) }
      return { revoked: true, affectedCitations: accessible.filter(row => !this.canAccess(collection, row.principal, row.purpose)).length }
    })
  }

  /** Persist owner-reviewed query expectations without changing the active index. */
  setQueryChecks(collectionId: KnowledgeCollectionId, checks: readonly import('./types.ts').KnowledgeQueryCheck[]): Promise<void> {
    return this.serial(collectionId, async () => {
      if (this.domain.table('collections').get(collectionId) === undefined) throw new KnowledgeError('Knowledge collection not found', 'KNOWLEDGE_NOT_FOUND')
      for (const check of checks) {
        if (!check.query.trim() || !Number.isSafeInteger(check.maxRank) || check.maxRank < 1 || check.maxRank > 100 || check.expectedItemIds.length === 0
          || check.expectedItemIds.some(id => this.domain.table('items').get(id)?.collectionId !== collectionId)) throw new KnowledgeError('Each query check requires existing collection items and a rank from 1 to 100', 'KNOWLEDGE_INVALID_REQUEST')
      }
      await this.domain.table('query_checks').put(collectionId, checks)
    })
  }
  /** Build and evaluate a lexical snapshot, then atomically switch the collection pointer. */
  async reindex(collectionId: KnowledgeCollectionId): Promise<KnowledgeIndexJob> {
    return this.serial(collectionId, async () => {
      if (this.domain.table('collections').get(collectionId) === undefined) throw new KnowledgeError('Knowledge collection not found', 'KNOWLEDGE_NOT_FOUND')
      const items = (await this.list(collectionId)).items
      const versions = items.map(item => this.domain.table('versions').get(item.activeVersionId))
      if (versions.some(version => version === undefined || !version.content.trim())) throw new KnowledgeError('Index evaluation failed: a source version is unavailable', 'KNOWLEDGE_INDEX_UNAVAILABLE')
      const indexes = this.domain.table('indexes'); const prior = indexes.get(collectionId)
      const id = randomUUID(); const now = Date.now()
      const snapshot = { id, versions: items.map(item => item.activeVersionId), createdAt: now }
      const checks = this.domain.table('query_checks').get(collectionId) ?? []
      const failures = checks.filter(check => {
        const terms = check.query.trim().toLocaleLowerCase().split(/\s+/u)
        const ranked = items.filter((item, index) => terms.every(term => `${item.title} ${versions[index]!.content}`.toLocaleLowerCase().includes(term))).slice(0, check.maxRank)
        return check.expectedItemIds.some(expected => !ranked.some(item => item.id === expected))
      }).map(check => check.query)
      const evaluation = { passed: failures.length === 0, checked: checks.length, failures }
      const job: KnowledgeIndexJob = { evaluation, id: randomUUID() as KnowledgeJobId, collectionId, state: 'ready', fromVersion: prior?.active ?? null, toVersion: id,
        cost: `${items.length} local documents; no embedding API calls`, affectedQueries: items.map(item => item.title), createdAt: now }
      if (!evaluation.passed) {
        const failed: KnowledgeIndexJob = { ...job, state: 'failed' }
        await this.domain.table('index_jobs').put(job.id, failed)
        return failed
      }
      await this.domain.table('index_jobs').put(job.id, { ...job, state: 'running' })
      await indexes.put(collectionId, { active: id, snapshots: [...(prior?.snapshots ?? []), snapshot] })
      await this.domain.table('index_jobs').put(job.id, job)
      return job
    })
  }
  /** Restore a retained index version without rewriting its source item versions. */
  async rollbackIndex(collectionId: KnowledgeCollectionId, versionId: string): Promise<void> {
    return this.serial(collectionId, async () => {
      const indexes = this.domain.table('indexes'); const state = indexes.get(collectionId)
      if (state === undefined || !state.snapshots.some(snapshot => snapshot.id === versionId)) throw new KnowledgeError('Knowledge index version not found', 'KNOWLEDGE_NOT_FOUND')
      await indexes.put(collectionId, { ...state, active: versionId })
    })
  }
  /** Retrieve citations from only the collection's active index with purpose-bound authorization. */
  async search(collectionId: KnowledgeCollectionId, query: string, principal: string, purpose: KnowledgePurpose): Promise<readonly import('./types.ts').KnowledgeCitation[]> {
    const collection = this.domain.table('collections').get(collectionId)
    if (collection === undefined || !this.canAccess(collection, principal, purpose)) throw new KnowledgeError('Knowledge access denied for this audience and purpose', 'KNOWLEDGE_ACCESS_DENIED')
    const index = this.domain.table('indexes').get(collectionId)
    if (index === undefined) throw new KnowledgeError('Knowledge index is not built', 'KNOWLEDGE_INDEX_UNAVAILABLE')
    const snapshot = index.snapshots.find(row => row.id === index.active)!
    const terms = query.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean)
    const result: import('./types.ts').KnowledgeCitation[] = []
    for (const id of snapshot.versions) {
      const version = this.domain.table('versions').get(id)!
      const item = this.domain.table('items').get(version.itemId)!
      const content = `${item.title} ${version.content}`.toLocaleLowerCase()
      if (terms.every(term => content.includes(term))) result.push(await this.citation(item.id, id, principal, purpose))
    }
    return result
  }
  /** Return governance health without hiding expired grants. */
  async health(tier: KnowledgeTier): Promise<{ reachable: boolean; maintainerless: boolean; expiredShares: number }> { const collections = await this.collections(tier); const now = Date.now(); const ids = new Set(collections.map(collection => collection.id)); const expiredShares = [...this.domain.table('shares').entries()].map(([, value]) => value).filter(value => ids.has(value.collectionId) && value.expiresAt !== null && value.expiresAt <= now && value.revokedAt === null).length; return { reachable: true, maintainerless: collections.some(collection => collection.maintainers.length === 0), expiredShares } }
}
