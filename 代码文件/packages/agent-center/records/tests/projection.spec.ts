import { describe, expect, it } from 'vitest'
import { measurementProjection } from '../src/projection.ts'
import { ApprovalRequestId } from '@deepseek-ai/dsh-user-approval/types'
import { SessionSeq } from '@deepseek-ai/dsh-session/types'

const initial = { timeline: { steps: [], approvals: [], subagents: [] }, deliverables: [], memory: { recalls: 0, hits: 0, degraded: 0, exclusions: 0, latencyMs: 0, citations: 0, evidence: [] }, agentId: 'memory', turn: 1, startedAt: 10, startSeq: 0,
  inputTokens: null, outputTokens: null, toolCalls: {}, toolFailures: 0, approvalStartedAt: null, pendingApprovals: [], approvalWaitMs: 0, approvalRejected: 0 }

describe('execution measurements', () => {
  it('counts tool calls without copying arguments and resets each turn', () => {
    const state = measurementProjection.apply(initial, { type: 'tool/call', seq: SessionSeq(1), time: 11,
      data: { turn: 1, step: 1, callId: 'call-1' as never, name: 'read_file', arguments: 'private content' } })
    expect(state.toolCalls).toEqual({ read_file: 1 })
    expect(JSON.stringify(state)).not.toContain('private content')
    expect(measurementProjection.apply(state, { type: 'turn/start', seq: SessionSeq(3), time: 20, data: { turn: 2 } }))
      .toEqual({ ...initial, turn: 2, startedAt: 20, startSeq: 3 })
  })
  it('counts tools whose names coincide with object prototype properties', () => {
    const state = measurementProjection.apply(initial, { type: 'tool/call', seq: SessionSeq(1), time: 11,
      data: { turn: 1, step: 1, callId: 'call-1' as never, name: 'constructor', arguments: '{}' } })
    expect(state.toolCalls.constructor).toBe(1)
  })
  it('retains unreported token counts as unknown', () => {
    expect(measurementProjection.apply(initial, { type: 'step/end', seq: SessionSeq(2), time: 12, data: { turn: 1, step: 1 } }))
      .toBe(initial)
    expect(initial.inputTokens).toBeNull()
  })
})

it('counts overlapping approval waits once and keeps rejection separate', () => {
  let state = measurementProjection.apply(initial, { type: 'approval/asked', seq: SessionSeq(1), time: 10, data: { id: ApprovalRequestId('a'), toolName: 'write' } })
  state = measurementProjection.apply(state, { type: 'approval/asked', seq: SessionSeq(2), time: 15, data: { id: ApprovalRequestId('b'), toolName: 'write' } })
  state = measurementProjection.apply(state, { type: 'approval/decided', seq: SessionSeq(3), time: 20, data: { id: ApprovalRequestId('a'), outcome: 'allowed-once' } })
  state = measurementProjection.apply(state, { type: 'approval/decided', seq: SessionSeq(4), time: 30, data: { id: ApprovalRequestId('b'), outcome: 'rejected' } })
  expect(state).toMatchObject({ approvalWaitMs: 20, approvalRejected: 1, approvalStartedAt: null, pendingApprovals: [] })
})

it('measures memory activity only for its originating turn without retaining private content', () => {
  let state = measurementProjection.apply(initial, { type: 'memory/recall', seq: SessionSeq(1), time: 1, data: { turn: 1, question: 'private question', origin: 'pre-step', mode: 'quick', degraded: false, latencyMs: 12, items: [{ id: 'private-id', content: 'private memory', kind: 'fact', score: 1 }], trace: [] } })
  state = measurementProjection.apply(state, { type: 'memory/exclusion', seq: SessionSeq(2), time: 2, data: { turnId: '1', entryId: 'private-id' } })
  expect(state.memory).toEqual({ recalls: 1, hits: 1, degraded: 0, exclusions: 1, latencyMs: 12, citations: 0, evidence: ['private-id'] })
  expect(state.memory.evidence).toEqual(['private-id'])
  expect(JSON.stringify(state)).not.toContain('private memory')
  expect(JSON.stringify(state)).not.toContain('private question')
  const next = measurementProjection.apply(state, { type: 'turn/start', seq: SessionSeq(3), time: 3, data: { turn: 2 } })
  expect(measurementProjection.apply(next, { type: 'memory/recall', seq: SessionSeq(4), time: 4, data: { turn: 1, question: 'late', origin: 'tool', mode: 'quick', degraded: true, latencyMs: 10, items: [], trace: [] } })).toBe(next)
})

it('retains explicit delivery paths without loading file content and resets for the next turn', () => {
  const state = measurementProjection.apply(initial, { type: 'deliverables/presented', seq: SessionSeq(1), time: 1, data: { turn: 1, callId: 'delivery' as never, files: [{ path: '/workspace/report.md', description: 'Reviewed report' }] } })
  expect(state.deliverables).toEqual([{ path: '/workspace/report.md', description: 'Reviewed report' }])
  expect(measurementProjection.apply(state, { type: 'turn/start', seq: SessionSeq(2), time: 2, data: { turn: 2 } }).deliverables).toEqual([])
})

it('replays model steps, tool outcomes, approvals and child runs without retaining arguments', () => {
  let state = measurementProjection.apply(initial, { type: 'turn/start', seq: SessionSeq(1), time: 10, data: { turn: 1 } })
  state = measurementProjection.apply(state, { type: 'step/start', seq: SessionSeq(2), time: 11, data: { turn: 1, step: 1 } })
  state = measurementProjection.apply(state, { type: 'tool/call', seq: SessionSeq(3), time: 12, data: { turn: 1, step: 1, callId: 'call-1' as never, name: 'write_file', arguments: 'secret content' } })
  state = measurementProjection.apply(state, { type: 'tool/result', seq: SessionSeq(4), time: 13, data: { turn: 1, step: 1, message: { role: 'tool', toolCallId: 'call-1' as never, source: { kind: 'tool', callId: 'call-1' as never }, content: [], isError: true } as never }, surfaceOp: 'append' })
  state = measurementProjection.apply(state, { type: 'approval/asked', seq: SessionSeq(5), time: 14, data: { id: ApprovalRequestId('approval-1'), toolName: 'write_file', reason: 'Needs approval' } })
  state = measurementProjection.apply(state, { type: 'approval/decided', seq: SessionSeq(6), time: 15, data: { id: ApprovalRequestId('approval-1'), outcome: 'rejected' } })
  state = measurementProjection.apply(state, { type: 'tool-workflow/agent-start', seq: SessionSeq(7), time: 16, data: { runId: 'run-1', seq: 1, label: 'Reviewer', childId: 'child-1' } } as never)
  state = measurementProjection.apply(state, { type: 'tool-workflow/agent-end', seq: SessionSeq(8), time: 17, data: { runId: 'run-1', seq: 1, outcome: 'failed' } } as never)
  expect(state.timeline).toMatchObject({ steps: [{ step: 1, status: 'failed', tools: [{ callId: 'call-1', name: 'write_file', endedAt: 13, failed: true }] }], approvals: [{ id: 'approval-1', toolName: 'write_file', outcome: 'rejected' }], subagents: [{ runId: 'run-1', label: 'Reviewer', childId: 'child-1', outcome: 'failed' }] })
  expect(JSON.stringify(state)).not.toContain('secret content')
})
