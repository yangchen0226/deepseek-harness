import { useState } from 'react'
import { Button, IconListPenOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { PlazaEntry, CapabilityDiff } from '@deepseek-ai/dsh-agent-plaza/types'
import css from './page.module.css'
export interface PlazaActions {
  reviewExecution(entryId: string, recordId: string, rating: number, comment: string): Promise<void>
  subscribe(entryId: string, enabled: boolean): Promise<void>
  inspectInstall(entryId: string, version: string): Promise<{ diff: CapabilityDiff; confirmation: string }>
  confirmInstall(entryId: string, version: string, confirmation: string): Promise<void>
  publish(sourcePresetId: string, name: string, task: string, summary: string, memory: string, version: string, supportContact: string, previousEntryId: string, memoryGrants: import('@deepseek-ai/dsh-agent-plaza/types').PlazaEntry['memoryGrants'], contract: import('@deepseek-ai/dsh-agent-plaza/types').PlazaContract, toolGrants: readonly import('@deepseek-ai/dsh-agent-plaza/types').PlazaToolGrant[]): Promise<void>
  reviewPublication(draftId: string, decision: 'approve' | 'reject', reason: string): Promise<void>
  report(entryId: string, reason: string): Promise<void>
  reviewReport(reportId: string, decision: 'dismiss' | 'deprecate', reason: string): Promise<void>
}
type PlazaProps = PropsRuntime<'main'> & PropsLocale<'agentPlaza'> & PlazaActions
export function AgentPlaza(props: PlazaProps) {
  const { t } = props
  const [query, setQuery] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [tab, setTab] = useState<'discover' | 'publish' | 'governance' | 'updates'>('discover')
  return <section className={css.page}><header><h1>{t('plaza')}</h1><p>{t('description')}</p></header>
    <nav className={css.filters}>{(['discover', 'publish', 'governance', 'updates'] as const).map(value => <Button key={value} aria-pressed={tab === value} onClick={() => setTab(value)}>{t(value)}</Button>)}<Button onClick={() => setRefresh(value => value + 1)}>{t('refresh')}</Button></nav>
    {tab === 'discover' ? <PlazaSection {...props} query={query} setQuery={setQuery} refresh={refresh} /> : tab === 'updates' ? <Updates {...props} refresh={refresh} onDone={() => setRefresh(value => value + 1)} /> : tab === 'publish' ? <PublishForm {...props} onDone={() => { setRefresh(value => value + 1); setTab('governance') }} /> : <Governance {...props} refresh={refresh} onDone={() => setRefresh(value => value + 1)} />}
  </section>
}
export function NavigationIcon() { return <IconListPenOutlineRegular /> }
export function PlazaSection({ query, refresh, setQuery, t, useResource, inspectInstall, confirmInstall, report, reviewExecution, subscribe }: { query: string; refresh: number; setQuery: (value: string) => void } & Pick<PlazaProps, 't' | 'useResource' | 'inspectInstall' | 'confirmInstall' | 'report' | 'reviewExecution' | 'subscribe'>) {
  const result = useResource<'plaza-search'>(`dsh-resource://plaza-search/list?query=${encodeURIComponent(query)}&refresh=${refresh}`)
  return <section className={css.plaza} aria-label={t('plaza')}><h2>{t('plaza')}</h2>
    <input aria-label={t('plazaSearch')} value={query} onChange={event => setQuery(event.target.value)} placeholder={t('plazaSearch')} />
    {result.status === 'loading' ? <p role="status">{t('loading')}</p> : null}
    {result.status === 'failed' ? <p role="alert">{t('unavailable')}</p> : null}
    {result.value ? <p>{result.value.rankingBasis}</p> : null}
    {(result.value?.entries ?? []).map(entry => <PlazaCard key={entry.id} entry={entry} t={t} inspectInstall={inspectInstall} confirmInstall={confirmInstall} report={report} reviewExecution={reviewExecution} subscribe={subscribe} useResource={useResource} />)}
    {result.status === 'live' && (result.value?.entries ?? []).length === 0 ? <p>{t('plazaEmpty')}</p> : null}
  </section>
}
function PlazaCard({ entry, t, inspectInstall, confirmInstall, report, useResource, reviewExecution, subscribe }: { entry: PlazaEntry } & Pick<PlazaProps, 't' | 'inspectInstall' | 'confirmInstall' | 'report' | 'useResource' | 'reviewExecution' | 'subscribe'>) {
  const [reason, setReason] = useState('')
  const [reported, setReported] = useState(false)
  const [preview, setPreview] = useState<{ diff: CapabilityDiff; confirmation: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [installed, setInstalled] = useState(false)
  const detail = useResource<'plaza-agent-detail'>(`dsh-resource://plaza-agent-detail/${encodeURIComponent(entry.sourcePresetId ?? entry.id)}`)
  const inspect = async () => { setBusy(true); setError(false); try { setPreview(await inspectInstall(entry.id, entry.version)) } catch { setError(true) } finally { setBusy(false) } }
  const install = async () => { if (!preview) return; setBusy(true); setError(false); try { await confirmInstall(entry.id, entry.version, preview.confirmation); setInstalled(true); setPreview(null) } catch { setError(true); setPreview(null) } finally { setBusy(false) } }
  return <article className={css.plazaCard}><header><strong>{entry.name}</strong><span>{t(entry.trust)}</span></header><p>{entry.task} · {entry.summary}</p><small>{t('tools')}: {entry.tools.join(', ') || t('unknown')} · {t('memoryDeclaration')}: {entry.memory}</small>
    <details><summary>{t('detail')}</summary><p>{t('version')}: {entry.version}</p><p>{t('supportContact')}: {entry.supportContact ?? t('unknown')}</p><p>{t('publicationId')}: {entry.id}</p><EvidenceDetails entry={entry} t={t} /><ContractDetails entry={entry} t={t} /><VersionHistory entryId={entry.id} t={t} useResource={useResource} /><p>{t('memoryDeclaration')}: {entry.memory}</p><MemoryPermissions grants={entry.memoryGrants} t={t} /><ul>{entry.tools.map(tool => <li key={tool}>{tool}</li>)}</ul>{detail.status === 'failed' ? <p role="alert">{t('unavailable')}</p> : detail.value?.broken ? <p role="alert">{detail.value.broken}</p> : null}</details>
    <Feedback entryId={entry.id} t={t} useResource={useResource} reviewExecution={reviewExecution} subscribe={subscribe} />
    <details><summary>{t('reportEntry')}</summary><label>{t('decisionReason')}<textarea value={reason} onChange={event => setReason(event.target.value)} /></label><Button disabled={busy || !reason.trim() || reported} onClick={() => { setBusy(true); setError(false); void report(entry.id, reason).then(() => setReported(true), () => setError(true)).finally(() => setBusy(false)) }}>{t(reported ? 'reportSubmitted' : 'reportEntry')}</Button></details>
    {entry.deprecated ? <p>{t('deprecated')}</p> : <Button disabled={busy || installed} onClick={() => { void inspect() }}>{t(installed ? 'installed' : 'inspectInstall')}</Button>}
    {error ? <p role="alert">{t('operationFailed')}</p> : null}
    {preview ? <section className={css.proposal}><h4>{t('capabilityDiff')}</h4><MemoryPermissions grants={entry.memoryGrants} t={t} /><p>{t('addedTools')}: {preview.diff.addedTools.join(', ') || t('none')}</p><p>{t('removedTools')}: {preview.diff.removedTools.join(', ') || t('none')}</p>
      {preview.diff.memoryExpanded ? <p>{t('memoryExpanded')}</p> : null}<p>{t('privateFork')}</p>
      <div className={css.filters}><Button disabled={busy} onClick={() => { setPreview(null) }}>{t('cancel')}</Button><Button disabled={busy} onClick={() => { void install() }}>{t('confirmInstall')}</Button></div>
    </section> : null}
  </article>
}
function ContractDetails({ entry, t }: { entry: PlazaEntry } & Pick<PlazaProps, 't'>) {
  return <section><h4>{t('behaviorContract')}</h4><p>{t('does')}: {entry.contract?.does ?? t('unknown')}</p><p>{t('refuses')}: {entry.contract?.refuses.join('；') || t('unknown')}</p><p>{t('approvalPolicy')}: {entry.contract?.approvalPolicy ?? t('unknown')}</p><p>{t('modelRequirements')}: {entry.contract?.modelRequirements.join('、') || t('unknown')}</p><h5>{t('toolReasons')}</h5><ul>{(entry.toolGrants ?? []).map(grant => <li key={grant.name}>{grant.name}: {grant.reason} · {t('filesystem')}: {grant.filesystem.join(', ') || t('none')} · {t('network')}: {grant.network.join(', ') || t('none')} · {t('shell')}: {grant.shell.join(', ') || t('none')}</li>)}</ul></section>
}
function EvidenceDetails({ entry, t }: { entry: PlazaEntry } & Pick<PlazaProps, 't'>) {
  const evidence = entry.evidence
  return <section><h4>{t('executionEvidence')}</h4><p>{t('completedRuns')}: {evidence?.completedRuns ?? 0} · {t('noRetryCompletions')}: {evidence?.noRetryCompletions ?? 0} · {t('retained30d')}: {evidence?.retained30d ?? 0}</p></section>
}
function MemoryPermissions({ grants, t }: { grants: PlazaEntry['memoryGrants'] } & Pick<PlazaProps, 't'>) {
  return <p>{t('memoryGrants')}: {grants?.read.map(scope => t(scope === 'global' ? 'readGlobal' : 'readWorkspace')).join(', ') || t('none')} · {grants?.write.length ? t('writeWorkspace') : t('none')} · {t('automaticWrite')}: {t(grants?.automaticWrite ? 'enabled' : 'disabled')}</p>
}
function PublishForm({ t, useResource, publish, onDone }: PlazaProps & { onDone(): void }) {
  const roster = useResource<'plaza-agents'>('dsh-resource://plaza-agents/list')
  const [source, setSource] = useState('')
  const sourceDetail = useResource<'plaza-agent-detail'>(`dsh-resource://plaza-agent-detail/${encodeURIComponent(source || 'none')}`)
  const [readGlobal, setReadGlobal] = useState(false)
  const [readWorkspace, setReadWorkspace] = useState(false)
  const [writeWorkspace, setWriteWorkspace] = useState(false)
  const [automaticWrite, setAutomaticWrite] = useState(false)
  const [previousEntryId, setPreviousEntryId] = useState('')
  const [fields, setFields] = useState({ supportContact: '', name: '', task: '', summary: '', memory: '', version: '', does: '', refuses: '', approvalPolicy: '', modelRequirements: '' })
  const [toolReasons, setToolReasons] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const tools = sourceDetail.value?.grants.tools ?? []
  const complete = source !== '' && sourceDetail.status === 'live' && tools.every(tool => (toolReasons[tool] ?? '').trim() !== '') && Object.values(fields).every(value => value.trim() !== '')
  return <section className={css.plaza}><h2>{t('publish')}</h2><p>{t('publicationNotice')}</p>
    <div className={css.filters} aria-label={t('sourcePreset')}>{(roster.value?.agents ?? []).map(agent => <Button key={agent.id} aria-pressed={source === agent.id} onClick={() => setSource(agent.id)}>{agent.name ?? agent.id}</Button>)}</div>
    {roster.status === 'failed' ? <p role="alert">{t('unavailable')}</p> : null}
    {(Object.keys(fields) as (keyof typeof fields)[]).map(key => <label key={key}>{t(key)}<input value={fields[key]} onChange={event => setFields({ ...fields, [key]: event.target.value })} /></label>)}
    {tools.length ? <fieldset><legend>{t('toolReasons')}</legend>{tools.map(tool => <label key={tool}>{tool} · {t('toolReason')}<input value={toolReasons[tool] ?? ''} onChange={event => setToolReasons({ ...toolReasons, [tool]: event.target.value })} /></label>)}</fieldset> : null}
    <fieldset><legend>{t('memoryGrants')}</legend><label><input type="checkbox" checked={readGlobal} onChange={event => setReadGlobal(event.target.checked)} />{t('readGlobal')}</label><label><input type="checkbox" checked={readWorkspace} onChange={event => setReadWorkspace(event.target.checked)} />{t('readWorkspace')}</label><label><input type="checkbox" checked={writeWorkspace} onChange={event => { setWriteWorkspace(event.target.checked); if (!event.target.checked) setAutomaticWrite(false) }} />{t('writeWorkspace')}</label><label><input type="checkbox" disabled={!writeWorkspace} checked={automaticWrite} onChange={event => setAutomaticWrite(event.target.checked)} />{t('automaticWrite')}</label><p>{t('memoryGrantNotice')}</p></fieldset>
    <label>{t('previousEntry')}<input value={previousEntryId} onChange={event => setPreviousEntryId(event.target.value)} /></label>
    {error ? <p role="alert">{t('operationFailed')}</p> : null}
    <Button disabled={busy || !complete} onClick={() => { setBusy(true); setError(false); void publish(source, fields.name, fields.task, fields.summary, fields.memory, fields.version, fields.supportContact, previousEntryId, { read: [...(readGlobal ? ['global' as const] : []), ...(readWorkspace ? ['workspace' as const] : [])], write: writeWorkspace ? ['workspace'] : [], automaticWrite }, { does: fields.does, refuses: fields.refuses.split('\n').map(value => value.trim()).filter(Boolean), approvalPolicy: fields.approvalPolicy, modelRequirements: fields.modelRequirements.split(',').map(value => value.trim()).filter(Boolean) }, tools.map(name => ({ name, reason: toolReasons[name]!, filesystem: [], network: [], shell: [] }))).then(onDone, () => setError(true)).finally(() => setBusy(false)) }}>{t('submitDraft')}</Button>
  </section>
}
function Governance({ t, useResource, refresh, reviewPublication, reviewReport, onDone }: PlazaProps & { refresh: number; onDone(): void }) {
  const result = useResource<'plaza-governance'>(`dsh-resource://plaza-governance/list?refresh=${refresh}`)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const run = async (action: () => Promise<void>) => { setBusy(true); setError(false); try { await action(); onDone() } catch { setError(true) } finally { setBusy(false) } }
  return <section className={css.plaza}><h2>{t('governance')}</h2><label>{t('decisionReason')}<textarea value={reason} onChange={event => setReason(event.target.value)} /></label>
    {error || result.status === 'failed' ? <p role="alert">{t('operationFailed')}</p> : null}
    {(result.value?.drafts ?? []).map(draft => <article key={draft.id} className={css.plazaCard}><strong>{draft.entry.name}</strong><p>{draft.entry.summary}</p><p>{t('memoryDeclaration')}: {draft.entry.memory}</p>{draft.entry.memoryGrants ? <p>{t('memoryGrants')}: {draft.entry.memoryGrants.read.map(scope => t(scope === 'global' ? 'readGlobal' : 'readWorkspace')).join(', ') || t('none')} · {draft.entry.memoryGrants.write.length ? t('writeWorkspace') : t('none')} · {t('automaticWrite')}: {t(draft.entry.memoryGrants.automaticWrite ? 'enabled' : 'disabled')}</p> : null}<p>{draft.entry.tools.join(', ')}</p><span>{t(draft.state)}</span><p>{t(draft.staticReview === undefined ? 'staticReviewMissing' : draft.staticReview.passed ? 'staticReviewPassed' : 'staticReviewFailed')}</p>{draft.staticReview?.issues.map((issue, index) => <p key={index}>{t(issue.code)} · {issue.field}</p>)}
      {draft.state === 'pending' ? <div className={css.filters}><Button disabled={busy || draft.staticReview?.passed === false} onClick={() => { void run(() => reviewPublication(draft.id, 'approve', reason)) }}>{t('approve')}</Button><Button disabled={busy || !reason.trim()} onClick={() => { void run(() => reviewPublication(draft.id, 'reject', reason)) }}>{t('reject')}</Button></div> : null}</article>)}
    {(result.value?.reports ?? []).map(report => <article key={report.id} className={css.plazaCard}><strong>{report.entryId}</strong><p>{report.reason}</p><span>{t(report.state)}</span>{report.state === 'open' ? <div className={css.filters}><Button disabled={busy || !reason.trim()} onClick={() => { void run(() => reviewReport(report.id, 'dismiss', reason)) }}>{t('dismiss')}</Button><Button disabled={busy || !reason.trim()} onClick={() => { void run(() => reviewReport(report.id, 'deprecate', reason)) }}>{t('withdraw')}</Button></div> : null}</article>)}
    {result.status === 'live' && !result.value?.drafts.length && !result.value?.reports.length ? <p>{t('governanceEmpty')}</p> : null}
  </section>
}

function VersionHistory({ entryId, t, useResource }: { entryId: string } & Pick<PlazaProps, 't' | 'useResource'>) {
  const result = useResource<'plaza-detail'>(`dsh-resource://plaza-detail/${encodeURIComponent(entryId)}`)
  return <section><h4>{t('versionHistory')}</h4>{result.status === 'failed' ? <p role="alert">{t('unavailable')}</p> : null}{(result.value?.versions ?? []).map((version, index, versions) => {
    const previous = versions[index + 1]
    return <div key={version.id}><strong>{version.version}</strong>{version.deprecated ? <span> · {t('deprecated')}</span> : null}<p>{t('addedTools')}: {version.tools.filter(tool => !previous?.tools.includes(tool)).join(', ') || t('none')}</p><p>{t('removedTools')}: {(previous?.tools ?? []).filter(tool => !version.tools.includes(tool)).join(', ') || t('none')}</p><p>{t('memoryDeclaration')}: {version.memory}</p></div>
  })}</section>
}

function Feedback({ entryId, t, useResource, reviewExecution, subscribe }: { entryId: string } & Pick<PlazaProps, 't' | 'useResource' | 'reviewExecution' | 'subscribe'>) {
  const [refresh, setRefresh] = useState(0)
  const detail = useResource<'plaza-detail'>(`dsh-resource://plaza-detail/${encodeURIComponent(entryId)}?refresh=${refresh}`)
  const updates = useResource<'plaza-updates'>(`dsh-resource://plaza-updates/list?refresh=${refresh}`)
  const enabled = updates.value?.subscriptions.some(row => row.entryId === entryId && row.enabled) ?? false
  const [recordId, setRecordId] = useState('')
  const [rating, setRating] = useState('5')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const run = async (operation: () => Promise<void>) => { setBusy(true); setError(false); try { await operation(); setRefresh(value => value + 1) } catch { setError(true) } finally { setBusy(false) } }
  return <details><summary>{t('feedback')}</summary><p>{t('feedbackHint')}</p>
    {detail.status === 'failed' || error ? <p role="alert">{t('operationFailed')}</p> : null}
    {(detail.value?.reviews ?? []).map(row => <article key={row.id}><strong>{row.rating}/5 · {row.author}</strong><p>{row.comment}</p><small>{t('evidenceRecord')}: {row.recordId}</small></article>)}
    <label>{t('evidenceRecord')}<input value={recordId} onChange={event => setRecordId(event.target.value)} /></label>
    <label>{t('rating')}<input type="number" min={1} max={5} step={1} value={rating} onChange={event => setRating(event.target.value)} /></label>
    <label>{t('feedbackText')}<textarea value={comment} onChange={event => setComment(event.target.value)} /></label>
    <Button disabled={busy || !recordId.trim() || !comment.trim() || !Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5} onClick={() => { void run(() => reviewExecution(entryId, recordId, Number(rating), comment)) }}>{t('sendFeedback')}</Button>
    <Button disabled={busy || updates.status !== 'live'} onClick={() => { void run(() => subscribe(entryId, !enabled)) }}>{t(enabled ? 'unsubscribe' : 'subscribe')}</Button>
  </details>
}
function Updates({ t, useResource, refresh, subscribe, onDone }: PlazaProps & { refresh: number; onDone(): void }) {
  const result = useResource<'plaza-updates'>(`dsh-resource://plaza-updates/list?refresh=${refresh}`)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  return <section className={css.plaza}><h2>{t('updates')}</h2><p>{t('updatesHint')}</p>
    {result.status === 'failed' || error ? <p role="alert">{t('operationFailed')}</p> : null}
    {result.value?.entries.length === 0 ? <p>{t('noUpdates')}</p> : null}
    {(result.value?.entries ?? []).map(entry => <article key={entry.id}><strong>{entry.name} · {entry.version}</strong><p>{entry.summary}</p></article>)}
    {(result.value?.subscriptions ?? []).filter(row => row.enabled).map(row => <article key={row.entryId}><small>{row.entryId}</small><Button disabled={busy} onClick={() => { setBusy(true); setError(false); void subscribe(row.entryId, false).then(onDone, () => setError(true)).finally(() => setBusy(false)) }}>{t('unsubscribe')}</Button></article>)}
  </section>
}
