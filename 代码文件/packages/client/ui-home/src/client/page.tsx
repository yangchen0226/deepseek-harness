/** Work overview from the owner summary Remote; no invented task-success counters. */
import { useState } from 'react'
import { Button, IconListPenOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type {} from './index.ts'
import css from './page.module.css'
type Props = PropsRuntime<'main'> & PropsLocale<'consumerHome'> & { openSession: (id: SessionId) => void; openCenter: (id: 'agent-center' | 'knowledge') => void }
/** Render owner work and governance queues with explicit loading and failure states.
 * @param props - Resource reader and navigation actions.
 * @returns Dashboard content.
 */
export function Home({ t, useResource, openSession, openCenter }: Props) {
  const [refresh, setRefresh] = useState(0)
  const result = useResource<'consumer-home'>(`dsh-resource://consumer-home/summary?refresh=${refresh}`)
  return <section className={css.page}><header><h1>{t('title')}</h1><p>{t('description')}</p><Button onClick={() => setRefresh(value => value + 1)}>{t('refresh')}</Button></header>
    {result.status === 'loading' ? <p role="status">{t('loading')}</p> : null}
    {result.status === 'failed' ? <p role="alert">{t('unavailable')}</p> : null}
    {result.value ? <>
      <section><h2>{t('running')}</h2>{result.value.running.length === 0 ? <p>{t('noRunning')}</p> : result.value.running.map(row => <article key={row.sessionId}><span>{row.agentId ?? t('unknownAgent')}</span><Button onClick={() => openSession(row.sessionId)}>{t('openSession')}</Button></article>)}</section>
      <section><h2>{t('waiting')}</h2>{result.value.waiting.length === 0 ? <p>{t('noWaiting')}</p> : result.value.waiting.map(row => <article key={row.sessionId}><span>{t('approvalCount').replace('{count}', String(row.approvals))} · {t('questionCount').replace('{count}', String(row.questions))}</span><Button onClick={() => openSession(row.sessionId)}>{t('openSession')}</Button></article>)}</section>
      <section><h2>{t('reviews')}</h2>{result.value.pendingReports.length === 0 ? <p>{t('noReviews')}</p> : result.value.pendingReports.map(row => <article key={row.id}><span>{row.agentId} · {row.proposals} {t('proposals')}</span><time>{new Date(row.createdAt).toLocaleDateString()}</time></article>)}<Button onClick={() => openCenter('agent-center')}>{t('openAgents')}</Button></section>
      <section><h2>{t('recent')}</h2>{result.value.recent.length === 0 ? <p>{t('noRecent')}</p> : result.value.recent.map(row => <article key={row.id}><span>{row.agentId} · {t(row.outcome)}</span><time>{new Date(row.endedAt).toLocaleString()}</time><Button onClick={() => openSession(row.sessionId)}>{t('openSession')}</Button></article>)}</section>
      <section><h2>{t('deliverables')}</h2>{result.value.recent.every(row => (row.deliverables?.length ?? 0) === 0) ? <p>{t('noDeliverables')}</p> : result.value.recent.flatMap(record => (record.deliverables ?? []).map((file, index) => <article key={`${record.id}:${index}`}><span>{file.description ?? file.path}</span><small>{file.path}</small><Button onClick={() => openSession(record.sessionId)}>{t('openSession')}</Button></article>))}</section>
      <section><h2>{t('knowledge')}</h2>{result.value.knowledge.map(row => <article key={row.tier}><strong>{t(row.tier)}</strong><span>{!row.reachable ? t('unavailable') : row.maintainerless ? t('maintainerless') : row.expiredShares > 0 ? `${t('expired')}: ${row.expiredShares}` : t('healthy')}</span></article>)}<Button onClick={() => openCenter('knowledge')}>{t('openKnowledge')}</Button></section>
    </> : null}
  </section>
}
/** Sidebar glyph reused from the shared icon set.
 * @returns Decorative navigation icon.
 */
export function NavigationIcon() { return <IconListPenOutlineRegular size={16} /> }
