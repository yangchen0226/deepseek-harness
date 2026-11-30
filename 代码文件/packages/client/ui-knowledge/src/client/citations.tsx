/** Turn-local citation facts fold once and render without scanning Session history. */
import type {} from '@deepseek-ai/dsh-knowledge/types'
import { useState, useSyncExternalStore } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { ConversationNodeDefinition } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-chat/client'
import css from './page.module.css'

/** Public citation metadata; private content remains in the recorded tool result. */
interface Citation { turn: number; title: string; collectionId: string; itemId: string; versionId: string; effectiveAt: number | null; tier: 'personal' | 'organization' | 'enterprise'; stale: boolean }
declare module '@deepseek-ai/dsh-client-ui-conversation/client' {
  interface ConversationTurnDataMap { knowledgeCitations: readonly Citation[] }
}
interface State { turn: number; citations: readonly Citation[] }
interface SearchCoverage { turn: number; collections: readonly { id: string; name: string; tier: 'personal' | 'organization' | 'enterprise' }[] }
interface CoverageState { turn: number; coverage: SearchCoverage }
declare module '@deepseek-ai/dsh-client-ui-conversation/client' {
  interface ConversationTurnDataMap { knowledgeSearchCoverage: SearchCoverage }
}
function citation(value: unknown): value is Citation {
  if (typeof value !== 'object' || value === null) return false
  return 'turn' in value && typeof value.turn === 'number' && 'title' in value && typeof value.title === 'string'
    && 'collectionId' in value && typeof value.collectionId === 'string' && 'itemId' in value && typeof value.itemId === 'string'
    && 'versionId' in value && typeof value.versionId === 'string' && 'effectiveAt' in value && (value.effectiveAt === null || typeof value.effectiveAt === 'number')
    && 'tier' in value && ['personal', 'organization', 'enterprise'].includes(String(value.tier)) && 'stale' in value && typeof value.stale === 'boolean'
}
/** Citation accumulator owned by the knowledge feature. */
export const citationsDefinition: ConversationNodeDefinition<State> = {
  kind: 'knowledgeCitations',
  match: event => event.type === 'knowledge/citation' && citation(event.data) ? { id: String(event.data.turn), role: 'start' } : null,
  start: (_context, match) => { if (!citation(match.event.data)) throw new Error('Invalid citation'); return { turn: match.event.data.turn, citations: [match.event.data] } },
  update: (context, match) => citation(match.event.data) ? { ...context.state, citations: [...context.state.citations, match.event.data] } : context.state,
  buildLocationData: (context, scope, previous) => {
    if (scope !== 'turn' || context.state === undefined) return null
    if (previous?.kind === 'turn' && previous.key === 'knowledgeCitations' && previous.value === context.state.citations) return previous
    return { kind: 'turn', turn: context.state.turn, key: 'knowledgeCitations', value: context.state.citations }
  },
}
/** Preserve an explicit empty-search boundary beside the answer. */
export const searchCoverageDefinition: ConversationNodeDefinition<CoverageState> = {
  kind: 'knowledgeSearchCoverage',
  match: event => event.type === 'knowledge/search-empty' && searchCoverage(event.data) ? { id: String(event.data.turn), role: 'start' } : null,
  start: (_context, match) => { if (!searchCoverage(match.event.data)) throw new Error('Invalid search coverage'); return { turn: match.event.data.turn, coverage: match.event.data } },
  update: (context, match) => searchCoverage(match.event.data) ? { ...context.state, coverage: match.event.data } : context.state,
  buildLocationData: (context, scope, previous) => {
    if (scope !== 'turn' || context.state === undefined) return null
    if (previous?.kind === 'turn' && previous.key === 'knowledgeSearchCoverage' && previous.value === context.state.coverage) return previous
    return { kind: 'turn', turn: context.state.turn, key: 'knowledgeSearchCoverage', value: context.state.coverage }
  },
}
function searchCoverage(value: unknown): value is SearchCoverage {
  if (typeof value !== 'object' || value === null || !('turn' in value) || typeof value.turn !== 'number' || !('collections' in value) || !Array.isArray(value.collections)) return false
  return value.collections.every(collection => typeof collection === 'object' && collection !== null && 'id' in collection && typeof collection.id === 'string' && 'name' in collection && typeof collection.name === 'string' && 'tier' in collection && ['personal', 'organization', 'enterprise'].includes(String(collection.tier)))
}
/** Render stable citation identities and explicit stale-version labels beside the answer. */
export function CitationTail({ turn, t, useResource }: PropsRuntime<'conversation.chat.turnTail'> & PropsLocale<'knowledge'>) {
  const source = turn.data.source('knowledgeCitations')
  const rows = useSyncExternalStore(source.subscribe, source.getSnapshot)
  const coverageSource = turn.data.source('knowledgeSearchCoverage')
  const coverageValue = useSyncExternalStore(coverageSource.subscribe, coverageSource.getSnapshot)
  const coverage = searchCoverage(coverageValue) ? coverageValue : undefined
  if ((rows === undefined || rows.length === 0) && coverage === undefined) return null
  return <>
    {coverage ? <section className={css.section} aria-label={t('searchCoverage')}><h3>{t('searchCoverageEmpty')}</h3><p>{t('coveredCollections')}: {coverage.collections.map(collection => collection.name).join(', ') || '—'}</p></section> : null}
    {rows === undefined || rows.length === 0 ? null : <section className={css.section} aria-label={t('citations')}><h3>{t('citations')}</h3>{rows.map((row, index) => <CitationCard key={`${row.versionId}:${index}`} row={row} t={t} useResource={useResource} />)}</section>}
  </>
}
function CitationCard({ row, t, useResource }: { row: Citation } & Pick<Parameters<typeof CitationTail>[0], 't' | 'useResource'>) {
  const [open, setOpen] = useState(false)
  const [revision, setRevision] = useState(0)
  const result = useResource<'knowledge-citation'>(`dsh-resource://knowledge-citation/${encodeURIComponent(row.itemId)}?version=${encodeURIComponent(row.versionId)}&revision=${revision}`)
  const stale = result.value?.citation.stale ?? row.stale
  return <article className={css.card}><strong>{row.title}</strong><small>{t(row.tier)} · {row.collectionId}</small><small>{row.versionId}</small>
    <span>{t(stale ? 'staleCitation' : 'citedVersion')}{row.effectiveAt === null ? '' : ` · ${new Date(row.effectiveAt).toLocaleDateString()}`}</span>
    {result.status === 'failed' ? <p role="alert">{t('citationUnavailable')}</p> : null}
    <div className={css.tabs}><Button aria-expanded={open} onClick={() => setOpen(value => !value)}>{t(open ? 'close' : 'compareVersions')}</Button><Button onClick={() => setRevision(value => value + 1)}>{t('refresh')}</Button></div>
    {open ? result.status === 'loading' ? <p role="status">{t('loading')}</p> : result.status === 'live' && result.value ? <div>
      <section><h4>{t('citedVersion')}</h4><small>{result.value.citation.version.id}</small><p>{result.value.citation.version.content}</p></section>
      {result.value.current.id !== row.versionId ? <section><h4>{t('currentVersion')}</h4><small>{result.value.current.id}</small><p>{result.value.current.content}</p></section> : null}
    </div> : null : null}
  </article>
}
