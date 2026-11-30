/** Latest recorded recall metadata and open-turn exclusion controls. */
import { memoryItemKey } from './item-key.ts'
import type { MemoryScope } from '@deepseek-ai/dsh-memory'
import { useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
import type { MemoryAutosaveState } from '@deepseek-ai/dsh-memory-autosave/types'
import css from './MemoryLens.module.css'

/** Props the panel supplies: the Session projection reader and the `memory` dictionary. */
export interface MemoryLensProps {
  /** Session-bound exclusion; omitted when the consumer is read-only. */
  readonly exclude?: ((turn: number, id: string, scope?: MemoryScope) => Promise<boolean>) | undefined
  /** Host-computed projection values addressed by key. */
  readonly useProjection: (key: 'memoryAutosave') => MemoryAutosaveState | undefined
  /** The `memory` dictionary. */
  readonly t: PropsLocale<'memory'>['t']
}

/**
 * Render the lens for the Session's latest recall.
 *
 * A degraded recall renders its own notice and an empty list, never the
 * "nothing was recalled" state, because those two facts differ for the reader.
 * @param props - the projection reader and the `memory` dictionary.
 * @returns the lens.
 */
export function MemoryLens({ useProjection, t, exclude }: MemoryLensProps) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const state = useProjection('memoryAutosave') as MemoryAutosaveState | undefined
  if (state === undefined) {
    return <section className={css.lens}><p className={css.hint}>{t('lensUnavailable')}</p></section>
  }
  if (state.muted) {
    return <section className={css.lens}><p className={css.hint}>{t('recallOff')}</p></section>
  }
  const recall = state.lastRecall
  if (recall === null) {
    return <section className={css.lens}><p className={css.hint}>{t('recallNone')}</p></section>
  }
  return <section className={css.lens}>
    {failed ? <p role="alert">{t('excludeFailed')}</p> : null}
    <header className={css.header}>
      <h3 className={css.title}>{t('lensTitle')}</h3>
      <p className={css.meta}>{`${recall.mode} · ${String(recall.latencyMs)} ${t('latencyUnit')}`}</p>
    </header>
    {recall.degraded && <p className={css.degraded} role="status">{t('recallDegraded')}</p>}
    {!recall.degraded && (recall.items.length === 0
      ? <p className={css.hint}>{t('recallEmpty')}</p>
      : <ul className={css.items}>
        {recall.items.map(item => <li key={`${memoryItemKey(item.id ?? item.content, item.scope)}:${item.time ?? 0}`} className={css.item}>
          <p className={css.content}>{item.content}</p>
          <small>{t(item.scope?.kind === 'workspace' ? 'workspaceMemory' : item.scope?.kind === 'global' ? 'globalMemory' : 'scopeUnknown')}{item.time === undefined ? '' : ` · ${new Date(item.time).toLocaleString()}`}</small>
          {item.id !== undefined && (state.excluded?.includes(item.id) || state.excluded?.includes(memoryItemKey(item.id, item.scope))) && state.activeTurn === recall.turn ? <p>{t('excluded')}</p> : item.id !== undefined && item.automatic && recall.turn !== undefined && state.activeTurn === recall.turn && exclude ? <Button disabled={busy} onClick={() => { setBusy(true); setFailed(false); void exclude(recall.turn!, item.id!, item.scope).then(ok => setFailed(!ok), () => setFailed(true)).finally(() => setBusy(false)) }}>{t('exclude')}</Button> : null}
        </li>)}
      </ul>)}
  </section>
}
