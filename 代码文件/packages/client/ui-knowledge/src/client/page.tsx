import { useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type { KnowledgeCollection, KnowledgeItem, KnowledgeTier } from '@deepseek-ai/dsh-knowledge/types'
import css from './page.module.css'

export interface KnowledgeActions {
  previewAgentGrant(agentId: string, collections: readonly string[]): Promise<{ added: readonly string[]; removed: readonly string[]; confirmation: string }>
  setAgentGrant(agentId: string, collections: readonly string[], confirmation?: string): Promise<void>
  createCollection(tier: KnowledgeTier, name: string): Promise<void>
  createItem(collectionId: string, title: string, content: string, sensitivity: KnowledgeItem['sensitivity']): Promise<void>
  revise(itemId: string, content: string, versionId: string): Promise<void>
  promote(itemId: string, destination: KnowledgeTier, collectionId: string, redaction: string): Promise<void>
  review(proposalId: string, decision: 'approve' | 'reject'): Promise<void>
  previewShare(collectionId: string, subjects: readonly string[], purpose: 'reference' | 'edit' | 'publish', expiresAt: number | null, external?: { tenantId: string; subjects: readonly string[] }): Promise<{ audience: number; confirmation: string }>
  share(collectionId: string, subjects: readonly string[], purpose: 'reference' | 'edit' | 'publish', expiresAt: number | null, confirmation: string, external?: { tenantId: string; subjects: readonly string[] }): Promise<void>
  revoke(grantId: string): Promise<number>
  setQueryCheck(collectionId: string, query: string, itemId: string): Promise<void>
  reindex(collectionId: string): Promise<void>
  rollbackIndex(collectionId: string, versionId: string): Promise<void>
}
type Props = PropsRuntime<'main'> & PropsLocale<'knowledge'> & KnowledgeActions
const tiers: KnowledgeTier[] = ['personal', 'organization', 'enterprise']
/** Render tiered collections and health without copying Remote values into local state. */
export function KnowledgeCenter(props: Props) {
  const { t, useResource, createCollection } = props
  const [selected, setSelected] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [tier, setTier] = useState<KnowledgeTier>('personal')
  const [refresh, setRefresh] = useState(0)
  const result = useResource<'knowledge-collections'>(`dsh-resource://knowledge-collections/list?tier=${tier}&refresh=${refresh}`)
  const collections = result.value?.collections ?? []
  return <section className={css.page}>
    <header className={css.header}><h1>{t('title')}</h1><p>{t('description')}</p></header>
    <form className={css.form} onSubmit={event => { event.preventDefault(); setBusy(true); setError(false); void createCollection(tier, name).then(() => { setName(''); setRefresh(value => value + 1) }, () => setError(true)).finally(() => setBusy(false)) }}>
      <label>{t('collectionName')}<input value={name} onChange={event => setName(event.target.value)} /></label><Button variant="primary" type="submit" disabled={busy || !name.trim()}>{t('createCollection')}</Button>
    </form>{error ? <p role="alert">{t('operationFailed')}</p> : null}
    <nav className={css.tabs} aria-label={t('tier')}>{tiers.map(value => <Button key={value} data-selected={value === tier} onClick={() => { setTier(value); setSelected(null) }}>{t(value)}</Button>)}</nav>
    {result.status === 'loading' ? <p role="status">{t('loading')}</p> : null}
    {result.status === 'failed' ? <p role="alert">{t('unavailable')}</p> : null}
    {result.value ? <><section className={css.section} aria-label={t('health')}><h2>{t('health')}</h2><div className={css.health}><span>{result.value.health.reachable ? t('reachable') : t('unavailable')}</span>{result.value.health.maintainerless ? <span>{t('maintainerless')}</span> : null}<span>{t('expiredShares')}: {result.value.health.expiredShares}</span><Button onClick={() => setRefresh(value => value + 1)}>{t('refresh')}</Button></div></section><section className={css.section} aria-label={t('collections')}><h2>{t('collections')}</h2><div className={css.grid}>{collections.map(collection => <CollectionCard key={collection.id} collection={collection} t={t} useResource={props.useResource} onOpen={() => setSelected(collection.id)} />)}</div>{collections.length === 0 ? <p>{t('empty')}</p> : null}</section></> : null}
    <AgentGrants {...props} />
    {selected ? <CollectionDetail key={selected} {...props} collectionId={selected} onClose={() => setSelected(null)} /> : null}
  </section>
}
function CollectionCard({ collection, t, useResource, onOpen }: { collection: KnowledgeCollection; onOpen: () => void } & Pick<Props, 't' | 'useResource'>) {
  const result = useResource<'knowledge-maintainers'>(`dsh-resource://knowledge-maintainers/${encodeURIComponent(collection.id)}`)
  const members = result.value?.members ?? collection.maintainers.map(principal => ({ principal, displayName: null, status: 'unavailable' as const }))
  return <article className={css.card}><header><strong>{collection.name}</strong><span>{t(collection.tier)}</span></header><small>{members.map(member => member.displayName ?? member.principal).join(', ') || t('maintainerless')}{members.some(member => member.status === 'unavailable') ? ` · ${t('directoryUnavailable')}` : ''}</small><Button onClick={onOpen}>{t('open')}</Button></article>
}

function CollectionDetail({ collectionId, onClose, ...props }: Props & { collectionId: string; onClose: () => void }) {
  const { t, useResource } = props
  const [refresh, setRefresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [sensitivity, setSensitivity] = useState<KnowledgeItem['sensitivity']>('unknown')
  const [itemId, setItemId] = useState<string | null>(null)
  const [subjects, setSubjects] = useState('')
  const [externalTenant, setExternalTenant] = useState('')
  const [externalSubjects, setExternalSubjects] = useState('')
  const [purpose, setPurpose] = useState<'reference' | 'edit' | 'publish'>('reference')
  const [expiry, setExpiry] = useState('')
  const [confirmShare, setConfirmShare] = useState<{ audience: number; confirmation: string } | null>(null)
  const [checkQuery, setCheckQuery] = useState('')
  const [checkItem, setCheckItem] = useState('')
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState('')
  const [revocationImpact, setRevocationImpact] = useState<number | null>(null)
  const result = useResource<'knowledge-items'>(`dsh-resource://knowledge-items/${collectionId}?refresh=${refresh}&query=${encodeURIComponent(query)}&cursor=${encodeURIComponent(cursor)}`)
  const governance = useResource<'knowledge-governance'>(`dsh-resource://knowledge-governance/${collectionId}?refresh=${refresh}`)
  const referencing = useResource<'knowledge-referencing-agents'>(`dsh-resource://knowledge-referencing-agents/${collectionId}?refresh=${refresh}`)
  const run = async (action: () => Promise<void>) => { setBusy(true); setError(false); try { await action(); setRefresh(value => value + 1) } catch { setError(true) } finally { setBusy(false) } }
  const audience = [...new Set(subjects.split(',').map(value => value.trim()).filter(Boolean))]
  const external = externalTenant.trim() && externalSubjects.trim() ? { tenantId: externalTenant.trim(), subjects: [...new Set(externalSubjects.split(',').map(value => value.trim()).filter(Boolean))] } : undefined
  const selectedAudience = external?.subjects ?? audience
  return <section className={css.section} aria-label={t('items')}><Button onClick={onClose}>{t('close')}</Button><h2>{t('items')}</h2>
    {busy ? <p role="status">{t('pending')}</p> : null}{error || result.status === 'failed' || governance.status === 'failed' ? <p role="alert">{t('operationFailed')}</p> : null}
    <form className={css.form} onSubmit={event => { event.preventDefault(); void run(() => props.createItem(collectionId, title, content, sensitivity)) }}>
      <label>{t('itemTitle')}<input value={title} onChange={event => setTitle(event.target.value)} /></label>
      <label>{t('content')}<textarea value={content} onChange={event => setContent(event.target.value)} /></label>
      <label>{t('sensitivity')}<select value={sensitivity} onChange={event => setSensitivity(event.target.value as KnowledgeItem['sensitivity'])}><option value="unknown">{t('unknownSensitivity')}</option><option value="public">{t('publicSensitivity')}</option><option value="internal">{t('internalSensitivity')}</option><option value="confidential">{t('confidentialSensitivity')}</option></select></label>
      <Button variant="primary" type="submit" disabled={busy || !title.trim() || !content.trim() || sensitivity === 'unknown'}>{t('createItem')}</Button>
    </form>
    <label>{t('searchItems')}<input value={query} onChange={event => { setQuery(event.target.value); setCursor(''); setItemId(null) }} /></label>
    {(result.value?.items ?? []).map(item => <article key={item.id}><Button onClick={() => setItemId(item.id)}>{item.title}</Button><small>{item.id}</small></article>)}
    <div className={css.tabs}>{cursor ? <Button onClick={() => { setCursor(''); setItemId(null) }}>{t('firstPage')}</Button> : null}{result.value?.nextCursor ? <Button onClick={() => { setCursor(result.value!.nextCursor!); setItemId(null) }}>{t('nextPage')}</Button> : null}</div>
    {itemId ? <ItemEditor key={`${itemId}:${refresh}`} {...props} itemId={itemId} busy={busy} run={run} /> : null}
    <h3>{t('referencingAgents')}</h3><p>{referencing.status === 'failed' ? t('unavailable') : (referencing.value?.agents.map(agent => agent.name ?? agent.id).join(', ') || t('noReferencingAgents'))}</p>
    <h3>{t('promotions')}</h3>{(governance.value?.proposals ?? []).map(proposal => <article className={css.card} key={proposal.id}>
      <span>{proposal.itemId} → {t(proposal.destination)} · {t(proposal.state)}</span><p>{proposal.redaction}</p>
      {proposal.state === 'pending' ? <div className={css.tabs}><Button disabled={busy} onClick={() => { void run(() => props.review(proposal.id, 'approve')) }}>{t('approveOwner')}</Button>
        <Button disabled={busy} onClick={() => { void run(() => props.review(proposal.id, 'reject')) }}>{t('reject')}</Button></div> : null}</article>)}
    <h3>{t('sharing')}</h3><div className={css.form}>
      <label>{t('audience')}<input value={subjects} onChange={event => { setSubjects(event.target.value); setConfirmShare(null) }} /></label>
      <label>{t('externalTenant')}<input value={externalTenant} onChange={event => { setExternalTenant(event.target.value); setConfirmShare(null) }} /></label>
      <label>{t('externalAudience')}<input value={externalSubjects} onChange={event => { setExternalSubjects(event.target.value); setConfirmShare(null) }} /></label>
      <div className={css.tabs} aria-label={t('purpose')}>{(['reference', 'edit', 'publish'] as const).map(value => <Button key={value} aria-pressed={purpose === value} onClick={() => { setPurpose(value); setConfirmShare(null) }}>{t(value)}</Button>)}</div>
      <label>{t('expiresAt')}<input type="datetime-local" value={expiry} onChange={event => { setExpiry(event.target.value); setConfirmShare(null) }} /></label>
      <p>{t('audienceCount')}: {confirmShare?.audience ?? audience.length}</p>
      <Button disabled={busy || selectedAudience.length === 0 || (external !== undefined && !expiry)} onClick={() => { if (!confirmShare) { void run(async () => { setConfirmShare(await props.previewShare(collectionId, audience, purpose, expiry ? new Date(expiry).getTime() : null, external)) }); return }; void run(() => props.share(collectionId, audience, purpose, expiry ? new Date(expiry).getTime() : null, confirmShare.confirmation, external)); setConfirmShare(null) }}>{t(confirmShare ? 'confirmShare' : 'reviewShare')}</Button>
    </div>
    {(governance.value?.shares ?? []).map(grant => <article className={css.card} key={grant.id}><span>{grant.access.subjects.join(', ')} · {t(grant.purpose)} · {grant.revokedAt !== null ? t('revoked') : grant.expiresAt !== null && grant.expiresAt <= Date.now() ? t('expired') : t('active')}</span>
      {grant.revokedAt === null ? <Button disabled={busy} onClick={() => { void run(async () => { setRevocationImpact(await props.revoke(grant.id)) }) }}>{t('revoke')}</Button> : null}</article>)}
    {(governance.value?.audits ?? []).map(audit => <article className={css.card} key={audit.id}><span>{audit.action} · {audit.tenantId ?? t('internalShare')} · {audit.subjects.join(', ')}</span></article>)}
    {revocationImpact !== null ? <p role="status">{t('revocationImpact').replace('{count}', String(revocationImpact))}</p> : null}
    <h3>{t('indexes')}</h3><label>{t('checkQuery')}<input value={checkQuery} onChange={event => setCheckQuery(event.target.value)} /></label><label>{t('checkItem')}<input value={checkItem} onChange={event => setCheckItem(event.target.value)} /></label><p>{t('checkHint')}</p><Button disabled={busy || !checkQuery.trim() || !checkItem.trim()} onClick={() => { void run(() => props.setQueryCheck(collectionId, checkQuery, checkItem)) }}>{t('saveCheck')}</Button>
<Button disabled={busy} onClick={() => { void run(() => props.reindex(collectionId)) }}>{t('reindex')}</Button>
    {(governance.value?.jobs ?? []).map(job => <article className={css.card} key={job.id}><span>{job.toVersion} · {job.cost} · {t(job.state === 'failed' ? 'indexFailed' : job.state === 'ready' ? 'indexReady' : 'pending')}</span>{job.evaluation ? <p>{t('checksRun')}: {job.evaluation.checked} · {job.evaluation.failures.join(', ')}</p> : null}<p>{job.affectedQueries.join(', ')}</p>
      {job.fromVersion ? <Button disabled={busy} onClick={() => { void run(() => props.rollbackIndex(collectionId, job.fromVersion!)) }}>{t('rollback')}</Button> : null}</article>)}
  </section>
}
function ItemEditor({ itemId, busy, run, ...props }: Props & { itemId: string; busy: boolean; run: (action: () => Promise<void>) => Promise<void> }) {
  const { t, useResource } = props
  const result = useResource<'knowledge-item'>(`dsh-resource://knowledge-item/${itemId}`)
  const [draft, setDraft] = useState<string | null>(null)
  const [destination, setDestination] = useState<KnowledgeTier>('organization')
  const [target, setTarget] = useState('')
  const [redaction, setRedaction] = useState('')
  const targets = useResource<'knowledge-collections'>(`dsh-resource://knowledge-collections/list?tier=${destination}`)
  const value = result.value
  const active = value?.versions.find(version => version.id === value.item.activeVersionId)
  if (!value || !active) return <p>{t(result.status === 'failed' ? 'unavailable' : 'loading')}</p>
  return <article className={css.card}><h3>{value.item.title}</h3><label>{t('versionContent')}<textarea aria-label={t('versionContent')} value={draft ?? active.content} onChange={event => setDraft(event.target.value)} /></label>
    <Button disabled={busy || draft === null || !draft.trim()} onClick={() => { void run(() => props.revise(itemId, draft!, active.id)) }}>{t('saveVersion')}</Button>
    <details><summary>{t('versions')}</summary>{value.versions.map(version => <article className={css.card} key={version.id}><small>{version.id} · {new Date(version.createdAt).toLocaleString()}</small><p>{version.content}</p></article>)}</details>
    <h4>{t('promote')}</h4><p>{t('sourceRemains')}</p><div className={css.tabs}>{(['organization', 'enterprise'] as const).map(tier => <Button key={tier} aria-pressed={tier === destination} onClick={() => { setDestination(tier); setTarget('') }}>{t(tier)}</Button>)}</div>
    <div className={css.tabs}>{(targets.value?.collections ?? []).map(collection => <Button key={collection.id} aria-pressed={target === collection.id} onClick={() => setTarget(collection.id)}>{collection.name}</Button>)}</div>
    <label>{t('redaction')}<textarea value={redaction} onChange={event => setRedaction(event.target.value)} /></label>
    <Button disabled={busy || !target} onClick={() => { void run(() => props.promote(itemId, destination, target, redaction)) }}>{t('submitProposal')}</Button>
  </article>
}

function AgentGrants(props: Props) {
  const roster = props.useResource<'knowledge-agents'>('dsh-resource://knowledge-agents/list')
  const [agentId, setAgentId] = useState('')
  return <section className={css.section}><h2>{props.t('agentGrants')}</h2><p>{props.t('agentGrantsHint')}</p>
    {roster.status === 'failed' ? <p role="alert">{props.t('unavailable')}</p> : null}
    <div className={css.tabs}>{roster.value?.agents.map(agent => <Button key={agent.id} aria-pressed={agentId === agent.id} onClick={() => setAgentId(agent.id)}>{agent.name ?? agent.id}</Button>)}</div>
    {agentId ? <AgentGrantEditor key={agentId} {...props} agentId={agentId} /> : null}
  </section>
}
function AgentGrantEditor({ agentId, ...props }: Props & { agentId: string }) {
  const [revision, setRevision] = useState(0)
  const current = props.useResource<'knowledge-agent-grant'>(`dsh-resource://knowledge-agent-grant/${encodeURIComponent(agentId)}?revision=${revision}`)
  const options = props.useResource<'knowledge-grant-options'>('dsh-resource://knowledge-grant-options/list')
  if (current.status === 'failed' || options.status === 'failed') return <p role="alert">{props.t('unavailable')}</p>
  if (current.status !== 'live' || options.status !== 'live') return <p role="status">{props.t('loading')}</p>
  return <AgentGrantForm key={revision} {...props} agentId={agentId} granted={current.value?.collections ?? []} collections={options.value?.collections ?? []} refresh={() => setRevision(value => value + 1)} />
}
function AgentGrantForm({ agentId, granted, collections, refresh, t, previewAgentGrant, setAgentGrant }: Pick<Props, 't' | 'previewAgentGrant' | 'setAgentGrant'> & { agentId: string; granted: readonly string[]; collections: readonly KnowledgeCollection[]; refresh: () => void }) {
  const [selected, setSelected] = useState(granted)
  const [preview, setPreview] = useState<{ added: readonly string[]; removed: readonly string[]; confirmation: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const run = async () => {
    setBusy(true); setFailed(false)
    try {
      if (preview) { await setAgentGrant(agentId, selected, preview.confirmation); refresh() }
      else {
        const value = await previewAgentGrant(agentId, selected)
        if (value.added.length === 0) { await setAgentGrant(agentId, selected); refresh() }
        else setPreview(value)
      }
    } catch { setFailed(true); setPreview(null) } finally { setBusy(false) }
  }
  return <div className={css.form}>
    {collections.map(collection => <label key={collection.id}><span><input type="checkbox" disabled={busy} checked={selected.includes(collection.id)} onChange={event => { setPreview(null); setSelected(event.target.checked ? [...selected, collection.id] : selected.filter(id => id !== collection.id)) }} /> {collection.name} · {t(collection.tier)}</span></label>)}
    {preview ? <p role="status">{t('grantExpansion')}: {preview.added.map(id => collections.find(row => row.id === id)?.name ?? id).join(', ')}</p> : null}
    {failed ? <p role="alert">{t('operationFailed')}</p> : null}
    <Button disabled={busy} onClick={() => { void run() }}>{t(preview ? 'confirmAgentGrant' : 'reviewAgentGrant')}</Button>
  </div>
}
