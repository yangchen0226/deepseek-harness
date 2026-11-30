/** A bounded record page and an accessible, dismissible evidence panel. */
import { useRef, useState } from 'react'
import { Button, Menu, useModalLayer, IconListPenOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { ExecutionRecord, ExecutionRecordId, RecordQuery } from '@deepseek-ai/dsh-execution-records/types'
import type { CenterAgentDetail } from '@deepseek-ai/dsh-api-agent-center-controller/types'
import type { EvolutionReport } from '@deepseek-ai/dsh-agent-evolution/types'
import css from './page.module.css'

/** Navigation supplied by the page registration. */
export interface AgentCenterActions {
  exportRecord(recordId: ExecutionRecordId): Promise<void>
  editProposal(reportId: string, proposalId: string, after: string, expected: string): Promise<void>
  configureSchedule(agentId: string, enabled: boolean, intervalMs: number, windowMs: number, minimumRecords: number): Promise<void>
  retainRecord(recordId: ExecutionRecordId, until: number): Promise<void>
  removeRecord(recordId: ExecutionRecordId): Promise<void>
  confirmOutcome(recordId: ExecutionRecordId, outcome: 'confirmed' | 'retried' | 'abandoned'): Promise<void>
  openSessionAtTurn(sessionId: SessionId, startSeq: number): Promise<void>
  generateReport(agentId: string): Promise<void>
  reviewReport(reportId: string, decision: 'approve' | 'reject', selected: readonly string[], reason: string): Promise<void>
  rollbackVersion(agentId: string, versionId: string): Promise<void>
}
type Props = PropsRuntime<'main'> & PropsLocale<'agentCenter'> & AgentCenterActions
/** Render current records without mirroring server results into local state. */
export function AgentCenter({ exportRecord, editProposal, t, useResource, configureSchedule, openSessionAtTurn, generateReport, reviewReport, rollbackVersion, confirmOutcome, retainRecord, removeRecord }: Props) {
  const [query, setQuery] = useState<RecordQuery>({})
  const [refresh, setRefresh] = useState(0)
  const [selected, setSelected] = useState<ExecutionRecordId | null>(null)
  const [agentDetail, setAgentDetail] = useState<string | null>(null)
  const roster = useResource<'agent-center'>(`dsh-resource://agent-center/roster?refresh=${refresh}`)
  const page = useResource<'execution-records'>(`dsh-resource://execution-records/page?query=${encodeURIComponent(JSON.stringify(query))}&refresh=${refresh}`)
  const rows = page.value?.records ?? []
  const emptyFiltered = query.agentId !== undefined || query.outcome !== undefined || query.trigger !== undefined || query.since !== undefined
  const filter = (patch: { [K in keyof RecordQuery]?: RecordQuery[K] | undefined }) => { const next = { ...query, ...patch }; delete next.cursor; for (const key of Object.keys(next) as (keyof RecordQuery)[]) { if (next[key] === undefined) delete next[key] }; setQuery(next as RecordQuery); setSelected(null) }
  return <section className={css.page}>
    <header><h1>{t('title')}</h1><p>{t('description')}</p></header>
    <div className={css.agentCards} aria-label={t('agents')}>
      {(roster.value?.agents ?? []).map(agent => <Button key={agent.id} onClick={() => setAgentDetail(agent.id)}>{agent.name ?? agent.id}</Button>)}
    </div>
    {agentDetail ? <AgentDetail key={agentDetail} id={agentDetail} generateReport={generateReport} reviewReport={reviewReport} rollbackVersion={rollbackVersion} configureSchedule={configureSchedule} editProposal={editProposal} t={t} useResource={useResource} onClose={() => setAgentDetail(null)} /> : null}
    <div className={css.filters}>
      <Filter label={t('agents')} value={query.agentId ?? ''} items={[{ id: '', label: t('all') }, ...(roster.value?.agents.map(agent => ({ id: agent.id, label: agent.name ?? agent.id })) ?? [])]} onSelect={id => filter({ agentId: id || undefined })} />
      <Filter label={t('outcome')} value={query.outcome ?? ''} items={['', 'unverified', 'failed', 'interrupted', 'confirmed', 'retried', 'abandoned'].map(id => ({ id, label: t(id === '' ? 'all' : id as 'unverified' | 'failed' | 'interrupted') }))} onSelect={id => filter({ outcome: id === '' ? undefined : id as RecordQuery['outcome'] })} />
      <Filter label={t('trigger')} value={query.trigger ?? ''} items={['', 'human', 'subagent'].map(id => ({ id, label: t(id === '' ? 'all' : id as 'human' | 'subagent') }))} onSelect={id => filter({ trigger: id === '' ? undefined : id as RecordQuery['trigger'] })} />
      <Filter label={t('window')} value={query.since === undefined ? 'all' : 'week'} items={['all', 'week'].map(id => ({ id, label: t(id as 'all' | 'week') }))} onSelect={id => filter({ since: id === 'all' ? undefined : Date.now() - 7 * 86400000 })} />
      <Button onClick={() => setRefresh(value => value + 1)}>{t('refresh')}</Button>
    </div>
    {page.status === 'loading' ? <div role="status" aria-label={t('loading')} className={css.skeleton}><div /><div /><div /></div> : null}
    {page.status === 'failed' || roster.status === 'failed' ? <p role="alert">{t('unavailable')}</p> : null}
    {page.status === 'live' && rows.length === 0 ? <p>{t(emptyFiltered ? 'emptyFiltered' : 'empty')}</p> : null}
    <div className={css.body}><div className={css.records} aria-label={t('records')}>
      {rows.length > 0 ? <table className={css.table} aria-label={t('records')}><thead><tr>
        <th>{t('agents')}</th><th>{t('ended')}</th><th>{t('outcome')}</th><th>{t('trigger')}</th><th>{t('turn')}</th><th>{t('detail')}</th>
      </tr></thead><tbody>{rows.map(row => <tr key={row.id}>
        <td data-label={t('agents')}>{roster.value?.agents.find(agent => agent.id === row.agentId)?.name ?? row.agentId}</td>
        <td data-label={t('ended')}><time dateTime={new Date(row.endedAt).toISOString()}>{new Date(row.endedAt).toLocaleString()}</time></td>
        <td data-label={t('outcome')}>{t(row.outcome)}</td><td data-label={t('trigger')}>{t(row.trigger)}</td><td data-label={t('turn')}>{row.turn}</td>
        <td><Button size="sm" onClick={() => setSelected(row.id)}>{t('open')}</Button></td>
      </tr>)}</tbody></table> : null}
      <div className={css.filters}>
        {query.cursor ? <Button onClick={() => filter({})}>{t('first')}</Button> : null}
        {page.value?.nextCursor ? <Button onClick={() => { setSelected(null); setQuery({ ...query, ...(page.value?.nextCursor === undefined ? {} : { cursor: page.value.nextCursor }) }) }}>{t('next')}</Button> : null}
      </div>
    </div></div>
    {selected ? <RecordDrawer exportRecord={exportRecord} retainRecord={retainRecord} removeRecord={removeRecord} confirmOutcome={confirmOutcome} id={selected} t={t} useResource={useResource} openSessionAtTurn={openSessionAtTurn} onClose={() => { setSelected(null); setRefresh(value => value + 1) }} /> : null}
  </section>
}
function AgentDetail({ editProposal, id, t, useResource, onClose, generateReport, reviewReport, rollbackVersion, configureSchedule }: { id: string; onClose: () => void } & Pick<Props, 't' | 'useResource' | 'generateReport' | 'reviewReport' | 'rollbackVersion' | 'configureSchedule' | 'editProposal'>) {
  const [refresh, setRefresh] = useState(0)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const detail = useResource<'agent-detail'>(`dsh-resource://agent-detail/${encodeURIComponent(id)}`)
  const reports = useResource<'agent-reports'>(`dsh-resource://agent-reports/${encodeURIComponent(id)}?refresh=${refresh}`)
  const versions = useResource<'agent-versions'>(`dsh-resource://agent-versions/${encodeURIComponent(id)}?refresh=${refresh}`)
  const run = async (action: () => Promise<void>) => {
    setPending(true); setError(false)
    try { await action() } catch { setError(true) }
    finally { setRefresh(value => value + 1); setPending(false) }
  }
  if (detail.status === 'loading') return <p role="status">{t('loading')}</p>
  if (detail.status === 'failed' || detail.value === undefined) return <p role="alert">{t('unavailable')}</p>
  const value = detail.value as CenterAgentDetail
  return <section className={css.agentDetail} aria-label={t('agentDetail')}>
    <Button onClick={onClose}>{t('close')}</Button><h2>{value.contract.name}</h2><p>{value.contract.description}</p>
    <dl><dt>{t('modules')}</dt><dd>{value.contract.modules.length ? value.contract.modules.join(', ') : t('unknown')}</dd>
      <dt>{t('memoryDeclaration')}</dt><dd>{value.memoryGrants ? <>{value.memoryGrants.read.map(scope => t(scope === 'global' ? 'readGlobal' : 'readWorkspace')).join(', ') || t('noMemoryAccess')} · {value.memoryGrants.write.length ? t('writeWorkspace') : t('noMemoryWrite')} · {t(value.memoryGrants.automaticWrite ? 'automaticWriteOn' : 'automaticWriteOff')}</> : t('deploymentMemory')}</dd><dt>{t('knowledge')}</dt><dd>{value.knowledgeCollections?.join(', ') || t('noKnowledgeGrants')}</dd>
      <dt>{t('approvalPolicy')}</dt><dd>{t('hostApprovalPolicy')}</dd><dt>{t('costRange')}</dt><dd>{value.costRange || t('unknown')}</dd></dl>
    <ReportSchedule agentId={id} t={t} useResource={useResource} configureSchedule={configureSchedule} />
    <h3>{t('reports')}</h3>
    <Button disabled={pending} onClick={() => { void run(() => generateReport(id)) }}>{t('generateReport')}</Button>
    {pending ? <p role="status">{t('operationPending')}</p> : null}
    {error ? <p role="alert">{t('operationFailed')}</p> : null}
    {reports.status === 'failed' ? <p role="alert">{t('unavailable')}</p> : null}
    {reports.status === 'live' && (reports.value?.reports ?? []).length === 0 ? <p>{t('noReports')}</p> : null}
    {(reports.value?.reports ?? []).map(report => <ReportCard key={`${report.id}:${report.state}:${refresh}`} report={report} t={t} useResource={useResource} pending={pending} edit={(proposalId, after, expected) => { void run(() => editProposal(report.id, proposalId, after, expected)) }}
      review={(decision, selected, reason) => { void run(() => reviewReport(report.id, decision, selected, reason)) }} />)}
    <h3>{t('versions')}</h3><p>{t('futureSessions')}</p>
    {versions.status === 'failed' ? <p role="alert">{t('unavailable')}</p> : null}
    {(versions.value?.versions ?? []).map(version => <div className={css.reportCard} key={version.id}>
      <span>{version.id} · {version.approvedBy}</span>{version.id === versions.value?.active ? <span> · {t('effective')}</span>
        : <Button disabled={pending} onClick={() => { void run(() => rollbackVersion(id, version.id)) }}>{t('restoreVersion')}</Button>}
    </div>)}
  </section>
}
function ReportCard({ edit, report, t, useResource, pending, review }: { report: EvolutionReport; pending: boolean; edit: (proposalId: string, after: string, expected: string) => void; review: (decision: 'approve' | 'reject', selected: readonly string[], reason: string) => void } & Pick<Props, 't' | 'useResource'>) {
  const missing = useResource<'report-missing-evidence'>(`dsh-resource://report-missing-evidence/${encodeURIComponent(report.id)}`)
  const [drafts, setDrafts] = useState<Readonly<Record<string, string>>>({})
  const [selected, setSelected] = useState<readonly string[]>([])
  const [reason, setReason] = useState('')
  const reviewable = report.state === 'review' || report.state === 'generated'
  return <article className={css.reportCard} data-state={report.state}>
    <header><strong>{t('report')} {report.id.slice(0, 8)}</strong><span>{t(report.state)}</span></header>
    <p>{new Date(report.createdAt).toLocaleString()} · {report.metrics.total} {t('recordCount')} · {report.proposals.length} {t('proposalCount')}</p>
    <p>{t('confirmed')}: {report.metrics.confirmed ?? t('unknown')} · {t('retried')}: {report.metrics.retried ?? t('unknown')} · {t('abandoned')}: {report.metrics.abandoned ?? t('unknown')} · {t('failed')}: {report.metrics.failed} · {t('unverified')}: {report.metrics.unverified}</p>
    {report.signals ? <><p>{t('corrections')}: {report.signals.available ? report.signals.correctionCount : t('unavailable')} · {t('negativeFeedback')}: {report.signals.available ? report.signals.negativeMessageFeedback : t('unavailable')} · {t('risk')}: {t(report.signals.risk)}</p>{report.signals.patterns?.length ? <ul>{report.signals.patterns.map(pattern => <li key={pattern.key}>{pattern.key} ({pattern.count}) · {t('patternEvidence')}: {pattern.evidence.join(', ')}</li>)}</ul> : null}</> : null}
    {report.previousWindow ? <section aria-label={t('previousWindow')}><h4>{t('previousWindow')}</h4><p>{new Date(report.previousWindow.since).toLocaleString()} – {new Date(report.previousWindow.until).toLocaleString()}</p><p>{t('recordCount')}: {report.previousWindow.metrics.total} · {t('failed')}: {report.previousWindow.metrics.failed}</p><p>{t('failureRateChange')}: {report.previousWindow.failureRateDelta === null ? t('insufficientEvidence') : `${(report.previousWindow.failureRateDelta * 100).toFixed(1)}%`}</p><p>{t('observationCaution')}</p></section> : null}
    {report.proposals.map(proposal => <div className={css.proposal} key={proposal.id}>
      <label>{reviewable ? <input type="checkbox" disabled={pending} checked={selected.includes(proposal.id)} onChange={event => setSelected(event.target.checked ? [...selected, proposal.id] : selected.filter(id => id !== proposal.id))} /> : null}{t(proposal.target)}</label>
      <del>{proposal.before}</del><ins>{proposal.after}</ins>
      {reviewable ? <><label>{t('editProposal')}<textarea aria-label={t('editProposal')} disabled={pending} value={drafts[proposal.id] ?? proposal.after} onChange={event => setDrafts({ ...drafts, [proposal.id]: event.target.value })} /></label><Button disabled={pending || !drafts[proposal.id]?.trim() || drafts[proposal.id] === proposal.after} onClick={() => edit(proposal.id, drafts[proposal.id]!, proposal.after)}>{t('saveProposal')}</Button></> : null}<p>{proposal.effect} · {proposal.radius}</p>
      <p>{t('counterfactual')}: {proposal.counterfactual ?? t('unknown')} · {t('approvalLevel')}: {proposal.approvalLevel === undefined ? t('unknown') : t(proposal.approvalLevel)}</p><small>{proposal.evidence.join(', ')} · {Math.round(proposal.confidence * 100)}%</small></div>)}
    {report.edits?.length ? <details><summary>{t('proposalEdits')}</summary>{report.edits.map((row, index) => <div className={css.proposal} key={index}><small>{row.editor} · {new Date(row.time).toLocaleString()}</small><del>{row.before}</del><ins>{row.after}</ins></div>)}</details> : null}
    <p>{t('approvalScope')}</p>
    {missing.status === 'failed' ? <p role="alert">{t('unavailable')}</p> : missing.value?.records.length ? <p role="alert">{t('missingEvidence')}: {missing.value.records.join(', ')}</p> : null}
    {report.shadow ? <details open={!report.shadow.passed}><summary>{t(report.shadow.passed ? 'shadowPassed' : 'shadowFailed')}</summary>
      <p>{report.shadow.reason}</p>{report.shadow.comparisons.map(row => <div className={css.proposal} key={row.recordId}><small>{row.recordId}</small><del>{row.baseline}</del><ins>{row.shadow}</ins></div>)}
    </details> : null}
    {report.decisionReason ? <p>{t('decisionReason')}: {report.decisionReason}</p> : null}
    {report.state === 'effective' ? <Observation reportId={report.id} t={t} useResource={useResource} /> : null}
    {report.versionId ? <p>{t('version')}: {report.versionId}</p> : null}
    {reviewable ? <fieldset disabled={pending} className={css.reviewActions}><legend>{t('ownerDecision')}</legend>
      <label>{t('decisionReason')}<textarea value={reason} onChange={event => setReason(event.target.value)} /></label>
      <div className={css.filters}><Button disabled={selected.length === 0 || pending || report.proposals.some(proposal => selected.includes(proposal.id) && drafts[proposal.id] !== undefined && drafts[proposal.id] !== proposal.after) || missing.status !== 'live' || report.proposals.some(proposal => selected.includes(proposal.id) && proposal.evidence.some(id => missing.value?.records.includes(id)))} onClick={() => review('approve', selected, reason)}>{t('approveSelected')}</Button>
      <Button disabled={!reason.trim() || pending} onClick={() => review('reject', [], reason)}>{t('rejectReport')}</Button></div>
    </fieldset> : null}
  </article>
}
/** A shared menu keeps keyboard navigation and dismissal consistent. */
function Filter({ label, value, items, onSelect }: { label: string; value: string; items: { id: string; label: string }[]; onSelect: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  return <div className={css.filter}><span>{label}</span><Menu open={open} autoFocus portal selectedId={value} items={items}
    onClose={() => setOpen(false)} onSelect={id => { onSelect(id); setOpen(false) }}
    anchor={<Button aria-label={`${label}: ${items.find(item => item.id === value)?.label ?? value}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}>{items.find(item => item.id === value)?.label ?? value}</Button>} /></div>
}
/** The shared modal layer traps and restores keyboard focus in the drawer. */
function RecordDrawer({ exportRecord, id, t, useResource, openSessionAtTurn, onClose, confirmOutcome, retainRecord, removeRecord }: { id: ExecutionRecordId; onClose: () => void } & Pick<Props, 't' | 'useResource' | 'openSessionAtTurn' | 'confirmOutcome' | 'retainRecord' | 'removeRecord' | 'exportRecord'>) {
  const [retention, setRetention] = useState('')
  const [retained, setRetained] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [retry, setRetry] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const detail = useResource<'execution-record'>(`dsh-resource://execution-record/${encodeURIComponent(id)}?retry=${retry}`)
  const ref = useRef<HTMLDivElement>(null)
  useModalLayer(ref, true, onClose)
  return <div className={css.overlay}><div className={css.mask} onClick={onClose} aria-hidden="true" /><div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('detail')} className={css.detail}>
    <Button data-modal-autofocus onClick={onClose}>{t('close')}</Button>{detail.status === 'loading' ? <p role="status">{t('loading')}</p> : null}
    {detail.status === 'failed' ? <p role="alert">{t('unavailable')} <Button onClick={() => setRetry(value => value + 1)}>{t('refresh')}</Button></p> : null}
    {detail.status === 'live' && detail.value?.record === null ? <p>{t('missing')}</p> : null}
    {detail.value?.record ? <><RecordDetail record={detail.value.record} provenance={detail.value.provenance ?? []} t={t} />
      {error ? <p role="alert">{t('operationFailed')}</p> : null}
      <Button disabled={busy} onClick={() => { setBusy(true); setError(false); void exportRecord(id).catch(() => setError(true)).finally(() => setBusy(false)) }}>{t('exportRecord')}</Button>
      <fieldset disabled={busy} className={css.reviewActions}><legend>{t('recordGovernance')}</legend>
        <label>{t('retainUntil')}<input type="datetime-local" value={retention} onChange={event => { setRetention(event.target.value); setRetained(false) }} /></label>
        <Button disabled={busy || !retention || !Number.isFinite(new Date(retention).getTime()) || new Date(retention).getTime() <= Date.now()} onClick={() => { setBusy(true); setError(false); void retainRecord(id, new Date(retention).getTime()).then(() => { setRetained(true); setRetry(value => value + 1) }, () => setError(true)).finally(() => setBusy(false)) }}>{t('retainRecord')}</Button>
        {retained ? <p role="status">{t('recordRetained')}</p> : null}
        {detail.value.retention ? <p>{t('retainUntil')}: {new Date(detail.value.retention.until).toLocaleString()} · {detail.value.retention.principal}</p> : null}
        <p>{t('deleteRecordNotice')}</p><Button disabled={busy} onClick={() => { if (!confirmDelete) { setConfirmDelete(true); return }; setBusy(true); setError(false); void removeRecord(id).then(onClose, () => setError(true)).finally(() => setBusy(false)) }}>{t(confirmDelete ? 'confirmDeleteRecord' : 'deleteRecord')}</Button>
        {confirmDelete ? <Button onClick={() => setConfirmDelete(false)}>{t('cancel')}</Button> : null}
      </fieldset>
      <div className={css.filters}>{(['confirmed', 'retried', 'abandoned'] as const).map(outcome => <Button key={outcome} disabled={busy} onClick={() => { setBusy(true); setError(false); void confirmOutcome(id, outcome).then(onClose, () => setError(true)).finally(() => setBusy(false)) }}>{t(outcome)}</Button>)}</div><Button disabled={busy} onClick={() => { const record = detail.value?.record; if (record) { setBusy(true); setError(false); void openSessionAtTurn(record.sessionId, record.startSeq).then(onClose, () => setError(true)).finally(() => setBusy(false)) } }}>{t('openSession')}</Button></> : null}
  </div></div>
}
/** Display measurements and exact evidence coordinates, never the transcript. */
function RecordDetail({ record, provenance, t }: { record: ExecutionRecord; provenance: readonly import('@deepseek-ai/dsh-execution-records/types').ExecutionProvenance[] } & PropsLocale<'agentCenter'>) {
  const timeline = record.timeline
  return <><h2>{t('detail')}</h2><dl>
    <dt>{t('recordId')}</dt><dd>{record.id}</dd>
    <dt>{t('memorySignals')}</dt><dd>{record.memory === undefined ? t('unknown') : `${t('recalls')}: ${record.memory.recalls} · ${t('hits')}: ${record.memory.hits} · ${t('degraded')}: ${record.memory.degraded} · ${t('exclusions')}: ${record.memory.exclusions} · ${t('citations')}: ${record.memory.citations}`}</dd>
    <dt>{t('version')}</dt><dd>{record.versionId ?? t('unversioned')}</dd>
    <dt>{t('outcome')}</dt><dd>{t(record.outcome)}</dd>
    <dt>{t('duration')}</dt><dd>{((record.endedAt - record.startedAt) / 1000).toFixed(1)}</dd>
    <dt>{t('approvalWait')}</dt><dd>{record.approvalWaitMs == null ? t('unknown') : (record.approvalWaitMs / 1000).toFixed(1)}</dd>
    <dt>{t('approvalRejected')}</dt><dd>{record.approvalRejected ?? t('unknown')}</dd>
    <dt>{t('tokens')}</dt><dd>{record.inputTokens ?? t('unknown')} / {record.outputTokens ?? t('unknown')}</dd>
    <dt>{t('tools')}</dt><dd>{Object.keys(record.toolCalls).length === 0 ? t('noTools') : Object.entries(record.toolCalls).map(([name, count]) => <div key={name}>{name}: {count}</div>)}</dd>
    <dt>{t('failures')}</dt><dd>{record.toolFailures}</dd>
    <dt>{t('reason')}</dt><dd>{record.reason}</dd>
    <dt>{t('session')}</dt><dd>{record.sessionId}</dd>
    <dt>{t('turn')}</dt><dd>{record.turn}</dd>
    <dt>{t('events')}</dt><dd>{record.startSeq}–{record.endSeq}</dd>
  </dl><section aria-label={t('provenance')}><h3>{t('provenance')}</h3>{provenance.length ? <ul>{provenance.map((source, index) => <li key={`${source.field}:${source.seq}:${index}`}>{t(source.field)} · {source.eventType} · {source.seq}</li>)}</ul> : <p>{t('unknown')}</p>}</section>{timeline ? <section aria-label={t('timeline')}><h3>{t('timeline')}</h3>
    {timeline.steps.length ? <div><h4>{t('steps')}</h4>{timeline.steps.map(step => <article key={step.step}><strong>{t('step')} {step.step} · {t(step.status === 'running' ? 'running' : step.status === 'completed' ? 'completed' : step.status)}</strong><p>{new Date(step.startedAt).toLocaleTimeString()} → {step.endedAt === undefined ? t('running') : new Date(step.endedAt).toLocaleTimeString()} · {t('tokens')}: {step.inputTokens ?? t('unknown')} / {step.outputTokens ?? t('unknown')}</p>{step.tools.map(tool => <div key={tool.callId}>{tool.name} · {tool.failed ? t('failed') : tool.endedAt === undefined ? t('running') : t('completed')}</div>)}</article>)}</div> : null}
    {timeline.approvals.length ? <div><h4>{t('approvals')}</h4>{timeline.approvals.map(approval => <article key={approval.id}><strong>{approval.toolName}</strong><p>{approval.reason ?? t('unknown')} · {approval.outcome ?? t('running')}</p></article>)}</div> : null}
    {timeline.subagents.length ? <div><h4>{t('subagents')}</h4>{timeline.subagents.map(agent => <article key={`${agent.runId}:${agent.seq}`}><strong>{agent.label}</strong><p>{agent.phase ?? ''} · {agent.outcome ?? t('running')} · {agent.childId}</p></article>)}</div> : null}
    {record.deliverables?.length ? <div><h4>{t('deliverables')}</h4>{record.deliverables.map(file => <p key={file.path}>{file.path}{file.description === undefined ? '' : ` · ${file.description}`}</p>)}</div> : null}
    {!timeline.steps.length && !timeline.approvals.length && !timeline.subagents.length && !record.deliverables?.length ? <p>{t('noTimeline')}</p> : null}
  </section> : record.deliverables?.length ? <section aria-label={t('deliverables')}><h3>{t('deliverables')}</h3>{record.deliverables.map(file => <p key={file.path}>{file.path}{file.description === undefined ? '' : ` · ${file.description}`}</p>)}</section> : null}</>
}
/** Existing monochrome navigation glyph. */
export function NavigationIcon() { return <IconListPenOutlineRegular /> }

function Observation({ reportId, t, useResource }: { reportId: string } & Pick<Props, 't' | 'useResource'>) {
  const [refresh, setRefresh] = useState(0)
  const result = useResource<'report-observation'>(`dsh-resource://report-observation/${encodeURIComponent(reportId)}?refresh=${refresh}`)
  return <section><h4>{t('observation')}</h4><Button onClick={() => setRefresh(value => value + 1)}>{t('refresh')}</Button>
    {result.status === 'failed' ? <p role="alert">{t('unavailable')}</p> : null}
    {result.value ? <><p>{t('baselineVersion')}: {result.value.previousVersionId ?? t('unknown')} · {t('recordCount')}: {result.value.baseline.total} · {t('failed')}: {result.value.baseline.failed}</p><p>{t('observationThreshold').replace('{count}', String(result.value.minimumRecords)).replace('{delta}', String(result.value.regressionThreshold * 100))}</p><p role={result.value.comparison === 'rollback-review' ? 'alert' : 'status'}>{t(result.value.comparison === 'rollback-review' ? 'rollbackReview' : result.value.comparison === 'inactive' ? 'inactiveObservation' : result.value.comparison === 'insufficient' ? 'insufficientEvidence' : 'noRegression')}</p><p>{t('recordCount')}: {result.value.observed.total} · {t('confirmed')}: {result.value.observed.confirmed} · {t('failed')}: {result.value.observed.failed} · {t('unverified')}: {result.value.observed.unverified}</p>
      <p>{t('failureRateChange')}: {result.value.failureRateDelta === null ? t('insufficientEvidence') : `${(result.value.failureRateDelta * 100).toFixed(1)}%`}</p><p>{t('observationCaution')}</p></> : null}
  </section>
}

function ReportSchedule({ agentId, t, useResource, configureSchedule }: { agentId: string } & Pick<Props, 't' | 'useResource' | 'configureSchedule'>) {
  const [refresh, setRefresh] = useState(0)
  const result = useResource<'report-schedule'>(`dsh-resource://report-schedule/${encodeURIComponent(agentId)}?refresh=${refresh}`)
  if (result.status === 'loading') return <p role="status">{t('loading')}</p>
  if (result.status === 'failed') return <section><p role="alert">{t('unavailable')}</p><Button onClick={() => setRefresh(value => value + 1)}>{t('refresh')}</Button></section>
  return <ScheduleForm key={refresh} agentId={agentId} t={t} schedule={result.value ?? null} configureSchedule={configureSchedule} refresh={() => setRefresh(value => value + 1)} />
}
function ScheduleForm({ agentId, t, schedule, configureSchedule, refresh }: { agentId: string; schedule: import('@deepseek-ai/dsh-agent-evolution/types').EvolutionSchedule | null; refresh: () => void } & Pick<Props, 't' | 'configureSchedule'>) {
  const [hours, setHours] = useState(String((schedule?.intervalMs ?? 86400000) / 3600000))
  const [days, setDays] = useState(String((schedule?.windowMs ?? 604800000) / 86400000))
  const [minimum, setMinimum] = useState(String(schedule?.minimumRecords ?? 5))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const update = async (enabled: boolean) => {
    setBusy(true); setError(false)
    try {
      await configureSchedule(agentId, enabled, !enabled && schedule ? schedule.intervalMs : Number(hours) * 3600000, !enabled && schedule ? schedule.windowMs : Number(days) * 86400000, !enabled && schedule ? schedule.minimumRecords : Number(minimum))
      refresh()
    } catch { setError(true) } finally { setBusy(false) }
  }
  const valid = [Number(hours) * 3600000, Number(days) * 86400000, Number(minimum)].every(value => Number.isSafeInteger(value) && value > 0) && Number(hours) * 3600000 >= 60000
  return <section className={css.proposal}><h3>{t('reportSchedule')}</h3><p>{t('scheduleHint')}</p>
    {error ? <p role="alert">{t('operationFailed')}</p> : null}
    {schedule ? <p>{t(schedule.enabled ? 'scheduleEnabled' : 'schedulePaused')} · {new Date(schedule.nextAt).toLocaleString()}</p> : <p>{t('schedulePaused')}</p>}
    {schedule?.failure ? <p role="alert">{t('scheduleFailed')} · {schedule.failure}</p> : null}
    <label>{t('scheduleHours')}<input type="number" min={1} value={hours} onChange={event => setHours(event.target.value)} /></label>
    <label>{t('scheduleDays')}<input type="number" min={1} value={days} onChange={event => setDays(event.target.value)} /></label>
    <label>{t('scheduleMinimum')}<input type="number" min={1} value={minimum} onChange={event => setMinimum(event.target.value)} /></label>
    <div className={css.filters}><Button disabled={busy || !valid} onClick={() => { void update(true) }}>{t('enableSchedule')}</Button><Button disabled={busy || !schedule?.enabled} onClick={() => { void update(false) }}>{t('pauseSchedule')}</Button></div>
  </section>
}
