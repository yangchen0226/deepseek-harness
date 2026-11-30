import type {} from '@deepseek-ai/dsh-tool-memory/types'
import { ConversationNodeAssembler } from '@deepseek-ai/dsh-client-ui-conversation/client'
import { expect, it } from 'vitest'
import { SessionSeq, type SessionEvent } from '@deepseek-ai/dsh-session/types'
import type { ConversationMatch, ConversationNodeContext } from '@deepseek-ai/dsh-client-ui-conversation/client'
import { turnMemoryDefinition, type TurnMemoryState } from '../src/client/turn-memory.ts'

it('keeps delayed writes and recalls on their owning turn through replay', () => {
  const events: SessionEvent[] = [
    { type: 'memory/capability', seq: SessionSeq(1), time: 1, data: { turn: 1, nativeAvailable: false, muted: false } },
    { type: 'memory/recall', seq: SessionSeq(2), time: 2, data: { turn: 1, question: 'first', mode: 'quick', origin: 'pre-step', degraded: false, latencyMs: 1, items: [{ id: 'one', content: 'first memory', kind: 'fact', score: 1 }], trace: [] } },
    { type: 'memory/capability', seq: SessionSeq(3), time: 3, data: { turn: 2, nativeAvailable: false, muted: true } },
    { type: 'memory/write', seq: SessionSeq(4), time: 4, data: { turn: 1, queued: true, batchId: 'one', origin: 'pre-step', items: [] } },
    { type: 'memory/write', seq: SessionSeq(5), time: 5, data: { turn: 1, queued: false, batchId: null, origin: 'tool', items: [] } },
  ]
  const assembler = new ConversationNodeAssembler({ entries: () => [turnMemoryDefinition], fallbackEntry: () => undefined }, { entries: () => [] })
  assembler.replaceWindow(events.map(event => ({ event, type: 'event' as const })), false)
  expect(() => assembler.flush()).not.toThrow()
  const states = new Map<string, TurnMemoryState>()
  const reader = { previous: () => undefined }
  for (const event of events) {
    const matched = turnMemoryDefinition.match(event)!
    const match: ConversationMatch = { event, role: 'start', location: { kind: 'unresolved' } }
    const context: ConversationNodeContext<TurnMemoryState> = { id: matched.id, key: matched.id, kind: turnMemoryDefinition.kind, matches: [match], start: match, state: states.get(matched.id), current: new Map() }
    const state = context.state === undefined ? turnMemoryDefinition.start(context, match, reader) : turnMemoryDefinition.update({ ...context, state: context.state }, match)
    states.set(matched.id, state)
  }
  expect(states.get('1')).toMatchObject({ muted: false, lastRecall: { items: [{ content: 'first memory' }] }, writes: [{ seq: 4, queued: true }, { seq: 5, queued: false }] })
  expect(states.get('2')).toEqual({ turn: 2, muted: true, lastRecall: null, writes: [], excluded: [] })
  const legacy: SessionEvent<'memory/write'> = { type: 'memory/write', seq: SessionSeq(6), time: 6, data: { queued: true, batchId: 'old', origin: 'pre-step', items: [] } }
  expect(turnMemoryDefinition.match(legacy)).toBeNull()
})
