/** Memory facts grouped by the operation's originating turn, including late writes. */
import type {} from '@deepseek-ai/dsh-tool-memory/types'
import type { ConversationNodeDefinition, ConversationMatch } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { MemoryAutosaveState } from '@deepseek-ai/dsh-memory-autosave/types'
import { memoryItemKey } from './item-key.ts'
import type { MemoryScope } from '@deepseek-ai/dsh-memory'

/** Recall and write facts attached to one turn; no current-session policy is consulted. */
export interface TurnMemoryState {
  readonly turn: number
  readonly muted: boolean
  readonly excluded: readonly string[]
  readonly lastRecall: (Omit<NonNullable<MemoryAutosaveState['lastRecall']>, 'items'> & {
    readonly items: readonly { readonly id: string; readonly content: string; readonly role: 'user'; readonly scope?: MemoryScope; readonly time: number; readonly automatic: boolean }[]
  }) | null
  readonly writes: readonly { readonly outcome?: 'unknown' | undefined; readonly seq: number; readonly queued: boolean }[]
}

declare module '@deepseek-ai/dsh-client-ui-chat/client' {
  interface ChatNodeDataMap { memoryActivity: TurnMemoryState }
}

declare module '@deepseek-ai/dsh-client-ui-conversation/client' {
  interface ConversationTurnDataMap { memoryActivity: TurnMemoryState }
}

function fold(state: TurnMemoryState, { event }: ConversationMatch): TurnMemoryState {
  if (event.type === 'memory/exclusion') return { ...state, excluded: [...new Set([...state.excluded, memoryItemKey(event.data.entryId, event.data.scope)])] }
  if (event.type === 'memory/capability') return { ...state, muted: event.data.muted ?? state.muted }
  if (event.type === 'memory/write') return { ...state, writes: [...state.writes, { seq: event.seq, queued: event.data.queued, ...(event.data.outcome === undefined ? {} : { outcome: event.data.outcome }) }] }
  if (event.type !== 'memory/recall') return state
  const recall = event.data
  const previous = state.lastRecall
  return { ...state, lastRecall: {
    question: recall.question, mode: recall.mode,
    degraded: recall.degraded || (previous?.degraded ?? false),
    latencyMs: Math.max(recall.latencyMs, previous?.latencyMs ?? 0),
    items: [...(previous?.items ?? []), ...recall.items.map(item => ({ role: 'user' as const, id: item.id, content: item.content, time: event.time, automatic: recall.origin === 'pre-step', ...(recall.scope === undefined ? {} : { scope: recall.scope }) }))],
    trace: [...(previous?.trace ?? []), ...recall.trace],
  } }
}

/** Accumulate only events with an explicit owning turn; legacy ambiguous writes stay in the library. */
export const turnMemoryDefinition: ConversationNodeDefinition<TurnMemoryState> = {
  kind: 'memoryActivity',
  target: 'chat',
  match: event => {
    if (event.type === 'turn/end') return { id: String(event.data.turn), role: 'update' }
    if (event.type === 'memory/exclusion') return { id: event.data.turnId, role: 'start' }
    if (event.type !== 'memory/recall' && event.type !== 'memory/write' && event.type !== 'memory/capability') return null
    return event.data.turn === undefined ? null : { id: String(event.data.turn), role: 'start' }
  },
  start: (context, match) => fold({ turn: Number(context.id), muted: false, lastRecall: null, writes: [], excluded: [] }, match),
  update: (context, match) => fold(context.state, match),
  buildViewNode: context => {
    const location = context.start?.location
    if (context.state === undefined || location === undefined || (location.kind !== 'turn' && location.kind !== 'step') || location.turn.status === 'closed') return null
    return { key: context.key, kind: 'memoryActivity', id: context.id, target: 'chat', anchorSeq: context.start!.event.seq,
      location, visibility: 'visible', groupTree: 'turn', data: context.state }
  },
  buildLocationData: (context, scope, previous) => {
    if (scope !== 'turn' || context.state === undefined) return null
    if (previous?.kind === 'turn' && previous.key === 'memoryActivity' && previous.value === context.state) return previous
    return { kind: 'turn', turn: context.state.turn, key: 'memoryActivity', value: context.state }
  },
}
