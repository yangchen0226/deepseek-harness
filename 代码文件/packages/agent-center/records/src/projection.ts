/** Bounded turn measurements rebuilt from durable session events. */
import { z } from 'zod'
import { SessionId } from '@deepseek-ai/dsh-session/types'
import type {} from '@deepseek-ai/dsh-user-approval/types'
import type {} from '@deepseek-ai/dsh-tool-memory/types'
import type {} from '@deepseek-ai/dsh-knowledge/types'
import type {} from '@deepseek-ai/dsh-tool-present/types'
import type { ProjectionDefinition } from '@deepseek-ai/dsh-session-projection'

const emptyMemory = () => ({ recalls: 0, hits: 0, degraded: 0, exclusions: 0, latencyMs: 0, citations: 0, evidence: [] as string[] })
const timelineSchema = z.object({
  steps: z.array(z.object({ step: z.number(), startedAt: z.number(), endedAt: z.number().optional(), status: z.enum(['running', 'completed', 'failed', 'interrupted']), inputTokens: z.number().nullable(), outputTokens: z.number().nullable(), tools: z.array(z.object({ callId: z.string(), name: z.string(), startedAt: z.number(), endedAt: z.number().optional(), failed: z.boolean().optional() })) })),
  approvals: z.array(z.object({ id: z.string(), toolName: z.string(), reason: z.string().optional(), askedAt: z.number(), decidedAt: z.number().optional(), outcome: z.string().optional() })),
  subagents: z.array(z.object({ runId: z.string(), seq: z.number(), label: z.string(), childId: z.string(), phase: z.string().optional(), outcome: z.string().optional() })),
})
const stateSchema = z.object({
  timeline: timelineSchema,
  deliverables: z.array(z.object({ path: z.string(), description: z.string().optional() })),
  memory: z.object({ recalls: z.number(), hits: z.number(), degraded: z.number(), exclusions: z.number(), latencyMs: z.number(), citations: z.number(), evidence: z.array(z.string()).default([]) }),
  agentId: z.string().nullable(), turn: z.number(), startedAt: z.number(), startSeq: z.number(),
  inputTokens: z.number().nullable(), outputTokens: z.number().nullable(),
  toolCalls: z.record(z.string(), z.number()), toolFailures: z.number(),
  approvalStartedAt: z.number().nullable(), pendingApprovals: z.array(z.string()), approvalWaitMs: z.number(), approvalRejected: z.number(),
})
/** Only the active turn is retained; closed turns live in the record domain. */
export type TurnMeasurements = z.infer<typeof stateSchema>

/** Recovery of measurements never emits records or repeats external effects. */
export const measurementProjection = {
  key: 'executionMeasurements', stateVersion: 4, stateSchema,
  init: header => ({ timeline: { steps: [], approvals: [], subagents: [] }, deliverables: [], memory: emptyMemory(), agentId: header.agentPreset ?? null, turn: 0, startedAt: 0, startSeq: 0,
    inputTokens: null, outputTokens: null, toolCalls: {}, toolFailures: 0, approvalStartedAt: null, pendingApprovals: [], approvalWaitMs: 0, approvalRejected: 0 }),
  apply: (state, event) => {
    const hadTimeline = state.timeline !== undefined
    if (!hadTimeline && event.type === 'step/end') return state
    if (!hadTimeline && event.type === 'tool/call') return { ...state, toolCalls: { ...state.toolCalls, [event.data.name]: (Object.hasOwn(state.toolCalls, event.data.name) ? state.toolCalls[event.data.name]! : 0) + 1 } }
    if (!hadTimeline && event.type === 'assistant/message' && event.data.usage !== undefined) return { ...state, inputTokens: (state.inputTokens ?? 0) + event.data.usage.inputTokens, outputTokens: (state.outputTokens ?? 0) + event.data.usage.outputTokens }
    if (!hadTimeline && event.type === 'turn/start') return { ...state, deliverables: [], memory: emptyMemory(), turn: event.data.turn, startedAt: event.time, startSeq: event.seq, inputTokens: null, outputTokens: null, toolCalls: {}, toolFailures: 0, approvalStartedAt: null, pendingApprovals: [], approvalWaitMs: 0, approvalRejected: 0 }
    if (!hadTimeline && event.type === 'approval/asked') return { ...state, approvalStartedAt: state.approvalStartedAt ?? event.time, pendingApprovals: [...state.pendingApprovals, String(event.data.id)] }
    if (!hadTimeline && event.type === 'approval/decided' && state.pendingApprovals.includes(String(event.data.id))) {
      const remaining = state.pendingApprovals.filter(id => id !== String(event.data.id))
      return { ...state, pendingApprovals: remaining, approvalStartedAt: remaining.length === 0 ? null : state.approvalStartedAt, approvalWaitMs: state.approvalWaitMs + (remaining.length === 0 && state.approvalStartedAt !== null ? Math.max(0, event.time - state.approvalStartedAt) : 0), approvalRejected: state.approvalRejected + (event.data.outcome === 'rejected' ? 1 : 0) }
    }
    // Older in-memory fixtures and persisted projection states predate the timeline;
    // hydrate an empty one so recovery remains backward compatible.
    if (state.timeline === undefined) state = { ...state, timeline: { steps: [], approvals: [], subagents: [] } }
    if (event.type === 'agent-preset/selected') return { ...state, agentId: event.data.agentPreset }
    if (event.type === 'turn/start') {
      const next = { ...state, timeline: { steps: [], approvals: [], subagents: [] }, deliverables: [], memory: emptyMemory(), turn: event.data.turn, startedAt: event.time,
        startSeq: event.seq, inputTokens: null, outputTokens: null, toolCalls: {}, toolFailures: 0, approvalStartedAt: null, pendingApprovals: [], approvalWaitMs: 0, approvalRejected: 0 }
      return next
    }
    if (event.type === 'step/start' && event.data.turn === state.turn) return { ...state, timeline: { ...state.timeline, steps: [...state.timeline.steps, { step: event.data.step, startedAt: event.time, status: 'running' as const, inputTokens: null, outputTokens: null, tools: [] }] } }
    if (event.type === 'step/end' && event.data.turn === state.turn) return { ...state, timeline: { ...state.timeline, steps: state.timeline.steps.map(step => step.step === event.data.step ? { ...step, endedAt: event.time, status: step.tools.some(tool => tool.failed) ? 'failed' as const : 'completed' as const } : step) } }
    if (event.type === 'deliverables/presented' && event.data.turn === state.turn) return { ...state, deliverables: [...state.deliverables, ...event.data.files] }
    if (event.type === 'memory/recall' && event.data.turn === state.turn) return { ...state, memory: { ...state.memory,
      recalls: state.memory.recalls + 1, hits: state.memory.hits + event.data.items.length,
      degraded: state.memory.degraded + Number(event.data.degraded), latencyMs: state.memory.latencyMs + event.data.latencyMs,
      evidence: [...new Set([...state.memory.evidence, ...event.data.items.map(item => item.id)])] } }
    if (event.type === 'memory/exclusion' && event.data.turnId === String(state.turn)) return { ...state, memory: { ...state.memory, exclusions: state.memory.exclusions + 1 } }
    if (event.type === 'knowledge/citation' && event.data.turn === state.turn) return { ...state, memory: { ...state.memory, citations: state.memory.citations + 1 } }
    if (event.type === 'approval/asked') return { ...state, timeline: { ...state.timeline, approvals: [...state.timeline.approvals, { id: String(event.data.id), toolName: event.data.toolName, ...(event.data.reason === undefined ? {} : { reason: event.data.reason }), askedAt: event.time }] },
      approvalStartedAt: state.approvalStartedAt ?? event.time, pendingApprovals: [...state.pendingApprovals, event.data.id] }
    if (event.type === 'approval/decided' && state.pendingApprovals.includes(event.data.id)) {
      const remaining = state.pendingApprovals.filter(id => id !== event.data.id)
      return { ...state, timeline: { ...state.timeline, approvals: state.timeline.approvals.map(approval => approval.id === String(event.data.id) ? { ...approval, decidedAt: event.time, outcome: event.data.outcome } : approval) }, pendingApprovals: remaining,
        approvalStartedAt: remaining.length === 0 ? null : state.approvalStartedAt,
        approvalWaitMs: state.approvalWaitMs + (remaining.length === 0 && state.approvalStartedAt !== null ? Math.max(0, event.time - state.approvalStartedAt) : 0),
        approvalRejected: state.approvalRejected + (event.data.outcome === 'rejected' ? 1 : 0) }
    }
    if (event.type === 'assistant/message' && event.data.usage !== undefined) return { ...state, timeline: { ...state.timeline, steps: state.timeline.steps.map(step => step.step === event.data.step ? { ...step, inputTokens: (step.inputTokens ?? 0) + event.data.usage!.inputTokens, outputTokens: (step.outputTokens ?? 0) + event.data.usage!.outputTokens } : step) },
      inputTokens: (state.inputTokens ?? 0) + event.data.usage.inputTokens,
      outputTokens: (state.outputTokens ?? 0) + event.data.usage.outputTokens }
    if (event.type === 'tool/call') return { ...state, timeline: { ...state.timeline, steps: state.timeline.steps.map(step => step.step === event.data.step ? { ...step, tools: [...step.tools, { callId: String(event.data.callId), name: event.data.name, startedAt: event.time }] } : step) },
      toolCalls: { ...state.toolCalls, [event.data.name]: (Object.hasOwn(state.toolCalls, event.data.name) ? state.toolCalls[event.data.name]! : 0) + 1 } }
    if (event.type === 'tool/result') return { ...state, timeline: { ...state.timeline, steps: state.timeline.steps.map(step => ({ ...step, tools: step.tools.map(tool => tool.callId === String(event.data.message.toolCallId) ? { ...tool, endedAt: event.time, ...(event.data.message.isError ? { failed: true } : {}) } : tool), ...(step.tools.some(tool => tool.callId === String(event.data.message.toolCallId)) && event.data.message.isError ? { status: 'failed' as const } : {}) })) }, toolFailures: state.toolFailures + Number(event.data.message.isError) }
    const eventType = event.type as string
    if (eventType === 'tool-workflow/agent-start') { const raw = (event as unknown as { data: { runId: string; seq: number; label: string; phase?: string; childId: string } }).data; const data = { ...raw, childId: SessionId(raw.childId) }; return { ...state, timeline: { ...state.timeline, subagents: [...state.timeline.subagents, data] } } }
    if (eventType === 'tool-workflow/agent-end') { const data = (event as unknown as { data: { runId: string; seq: number; outcome: string } }).data; return { ...state, timeline: { ...state.timeline, subagents: state.timeline.subagents.map(child => child.runId === data.runId && child.seq === data.seq ? { ...child, outcome: data.outcome } : child) } } }
    return state
  },
} satisfies ProjectionDefinition<'executionMeasurements', TurnMeasurements>
