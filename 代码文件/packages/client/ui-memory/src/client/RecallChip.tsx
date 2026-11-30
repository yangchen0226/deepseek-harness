/** Turn-local recall and acceptance facts rendered beside their originating answer. */
import { memoryItemKey } from './item-key.ts'
import type { MemoryScope } from '@deepseek-ai/dsh-memory'
import { useState, useSyncExternalStore } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type { TurnMemoryState } from './turn-memory.ts'
import css from './RecallChip.module.css'

/** What the plugin body binds per Session. */
export interface RecallChipInjected {
  /** Exclude an item from future requests in the open turn.
   * @param turn - Owning turn number.
   * @param entryId - Provider memory identity.
   * @returns Whether the host accepted the exclusion.
   */
  readonly exclude: (turn: number, entryId: string, scope?: MemoryScope) => Promise<boolean>
  /**
   * Record the memory switch for this Session.
   * @param muted - true to run the turn without recall and without a write.
   * @returns the state the Host recorded.
   */
  readonly setMuted: (muted: boolean) => Promise<boolean>
  /**
   * Open the memory panel for deep inspection.
   * @returns nothing.
   */
  readonly openPanel: () => void
}

/** Props the turn-tail slot supplies. */
export type RecallChipProps =
  PropsRuntime<'conversation.chat.turnTail'>
  & PropsLocale<'memory'>
  & InjectFace<RecallChipInjected>

/** How many recalled items stay collapsed before the chip pages. */
const INLINE_ITEM_LIMIT = 3

/**
 * Render the recall chip for the turn this message belongs to.
 *
 * Turns without attributable memory events render no chip.
 * When the turn submitted a write, the acceptance line renders under the same
 * chip: both are this turn's memory activity, and `accepted` states only that
 * the service took the batch, never that it is stored.
 * @param props - the turn data reader, the `memory` dictionary, and the bound switch and panel opener.
 * @returns the chip, or null when this Session has no memory.
 */
export function RecallChip({ turn, t, setMuted, openPanel, exclude }: RecallChipProps) {
  const source = turn.data.source('memoryActivity')
  const state = useSyncExternalStore(source.subscribe, source.getSnapshot)
  const [expanded, setExpanded] = useState(false)
  const [pending, setPending] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const omit = async (entryId: string, scope?: MemoryScope) => {
    if (state === undefined) return
    setPending(entryId)
    setFailed(false)
    try { setFailed(!await exclude(state.turn, entryId, scope)) }
    catch (error) { setFailed(true) }
    finally { setPending(null) }
  }
  if (state === undefined) return null
  return <>
    {renderRecall(state, expanded, setExpanded, t, setMuted, openPanel, turn.end === undefined, pending, omit)}
    {failed && <p role="alert">{t('excludeFailed')}</p>}
    {state.writes.map(write => <div key={write.seq} className={css.acceptance} data-write-state={write.outcome === 'unknown' ? 'unknown' : write.queued ? 'accepted' : 'failed'} role={write.queued ? 'status' : 'alert'}>
      <span className={css.icon} aria-hidden="true">{write.queued ? '↑' : '!'}</span>
      <span className={css.summary}>{t(write.outcome === 'unknown' ? 'writeUnknown' : write.queued ? 'writeAccepted' : 'writeFailed')}</span>
      {write.queued && <span className={css.more}>{t('writeAcceptedHint')}</span>}
      <Button size="sm" variant="ghost" onClick={openPanel}>{t('recallInspect')}</Button>
    </div>)}
  </>
}

/** Render the recall facts captured for this turn. */
function renderRecall(
  state: TurnMemoryState,
  expanded: boolean,
  setExpanded: (update: (value: boolean) => boolean) => void,
  t: RecallChipProps['t'],
  setMuted: RecallChipInjected['setMuted'],
  openPanel: RecallChipInjected['openPanel'],
  open: boolean,
  pending: string | null,
  exclude: (id: string, scope?: MemoryScope) => Promise<void>,
) {
  const recall = state.lastRecall

  if (state.muted) {
    return <div className={css.chip} data-recall-state="off">
      <span className={css.icon} aria-hidden="true">○</span>
      <span className={css.summary}>{t('recallOff')}</span>
      <Button size="sm" variant="ghost" onClick={() => { void setMuted(false) }}>{t('recallTurnOn')}</Button>
    </div>
  }

  if (recall === null) {
    return <div className={css.chip} data-recall-state="none">
      <span className={css.icon} aria-hidden="true">○</span>
      <span className={css.summary}>{t('recallNone')}</span>
    </div>
  }

  if (recall.degraded) {
    return <div className={css.chip} data-recall-state="degraded" role="status">
      <span className={css.icon} aria-hidden="true">!</span>
      <span className={css.summary}>{t('recallDegraded')}</span>
      <Button size="sm" variant="ghost" onClick={openPanel}>{t('recallInspect')}</Button>
    </div>
  }

  const items = recall.items
  if (items.length === 0) {
    return <div className={css.chip} data-recall-state="empty">
      <span className={css.icon} aria-hidden="true">○</span>
      <span className={css.summary}>{t('recallEmpty')}</span>
    </div>
  }

  const shown = expanded ? items : items.slice(0, INLINE_ITEM_LIMIT)
  const hidden = items.length - shown.length
  return <div className={css.chip} data-recall-state="recalled">
    <button
      type="button"
      className={css.summary}
      aria-expanded={expanded}
      onClick={() => { setExpanded(value => !value) }}
    >
      <span className={css.icon} aria-hidden="true">●</span>
      {t('recallCount').replace('{count}', String(items.length))}
    </button>
    <Button size="sm" variant="ghost" onClick={openPanel}>{t('recallInspect')}</Button>
    {expanded && <ul className={css.items}>
      {shown.map(item => <li key={`${memoryItemKey(item.id, item.scope)}:${item.time}`} className={css.item}>
        <span>{item.content}</span>
        <span className={css.more}>{t(item.scope?.kind === 'workspace' ? 'workspaceMemory' : item.scope?.kind === 'global' ? 'globalMemory' : 'scopeUnknown')} · {new Date(item.time).toLocaleString()}</span>
        {(state.excluded.includes(item.id) || state.excluded.includes(memoryItemKey(item.id, item.scope))) ? <span>{t('excluded')}</span> : open && item.automatic && <Button size="sm" variant="ghost" disabled={pending !== null} onClick={() => { void exclude(item.id, item.scope) }}>{t('exclude')}</Button>}
      </li>)}
    </ul>}
    {!expanded && hidden > 0 && <span className={css.more}>{t('recallMore').replace('{count}', String(hidden))}</span>}
  </div>
}

/** Render the same turn-local facts while the turn is still running.
 * @param props - Memory node location and session-bound actions.
 * @returns The live recall chip.
 */
export function LiveRecallChip(props: PropsRuntime<'conversation.chat.node', 'memoryActivity'> & PropsLocale<'memory'> & RecallChipInjected) {
  const location = props.node.location
  if (location.kind !== 'turn' && location.kind !== 'step') return null
  return <RecallChip {...props} turn={location.turn} seq={props.node.anchorSeq} />
}
