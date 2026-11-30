/** Client-safe execution measurements; private conversation content stays in the session. */
import type { Branded } from '@deepseek-ai/dsh-brand'
import type { SessionId } from '@deepseek-ai/dsh-session/types'

/** A stable session-turn identity in the append-only execution index. */
export type ExecutionRecordId = Branded<'ExecutionRecordId'>
/** Evidence-backed outcomes; a normal model stop alone is unverified. */
export type ExecutionOutcome = 'unverified' | 'failed' | 'interrupted' | 'confirmed' | 'retried' | 'abandoned'
/** One model step in a retained execution timeline; arguments and result content are omitted. */
export interface ExecutionStep {
  readonly step: number
  readonly startedAt: number
  readonly endedAt?: number | undefined
  readonly status: 'running' | 'completed' | 'failed' | 'interrupted'
  readonly inputTokens: number | null
  readonly outputTokens: number | null
  readonly tools: readonly { readonly callId: string; readonly name: string; readonly startedAt: number; readonly endedAt?: number | undefined; readonly failed?: boolean | undefined }[]
}
/** An approval request retained without private tool arguments. */
export interface ExecutionApproval {
  readonly id: string
  readonly toolName: string
  readonly reason?: string | undefined
  readonly askedAt: number
  readonly decidedAt?: number | undefined
  readonly outcome?: string | undefined
}
/** A child execution recorded by a workflow or subagent coordinator. */
export interface ExecutionSubagent {
  readonly runId: string
  readonly seq: number
  readonly label: string
  readonly childId: string
  readonly phase?: string | undefined
  readonly outcome?: string | undefined
}
/** Event references proving where each retained measurement came from. */
export interface ExecutionProvenance {
  readonly field: 'identity' | 'version' | 'outcome' | 'tokens' | 'tools' | 'approvals' | 'memory' | 'knowledge' | 'deliverables' | 'subagents'
  readonly seq: number
  readonly eventType: string
}
/** One closed turn, with references rather than transcript content. */
export interface ExecutionRecord {
  /** Explicit event references for every retained measurement category. */
  readonly provenance?: readonly ExecutionProvenance[] | undefined
  /** Model steps, approvals, child runs and deliverables retained for the details view. */
  readonly timeline?: { readonly steps: readonly ExecutionStep[]; readonly approvals: readonly ExecutionApproval[]; readonly subagents: readonly ExecutionSubagent[] } | undefined
  /** Files explicitly presented during the turn; historical absence is unknown. */
  readonly deliverables?: readonly { readonly path: string; readonly description?: string | undefined }[] | undefined
  /** Memory and knowledge measurements; absent for records predating collection. */
  readonly memory?: { readonly recalls: number; readonly hits: number; readonly degraded: number; readonly exclusions: number; readonly latencyMs: number; readonly citations: number; readonly evidence: readonly string[] } | undefined

  readonly supersedes?: ExecutionRecordId | undefined
  readonly confirmedBy?: string | undefined
  readonly id: ExecutionRecordId
  /** Exact installed version; null for declarations without a durable version. */
  readonly versionId: string | null
  readonly agentId: string
  readonly sessionId: SessionId
  readonly turn: number
  readonly startedAt: number
  readonly endedAt: number
  readonly startSeq: number
  readonly endSeq: number
  readonly outcome: ExecutionOutcome
  readonly reason: string
  readonly trigger: 'human' | 'subagent'
  readonly inputTokens: number | null
  readonly outputTokens: number | null
  readonly toolCalls: Readonly<Record<string, number>>
  readonly toolFailures: number
  /** Union of intervals waiting for at least one human approval. */
  readonly approvalWaitMs: number | null
  readonly approvalRejected: number | null
}
/** Filter and stable cursor for execution browsing. */
export interface RecordQuery {
  readonly agentId?: string
  readonly outcome?: ExecutionOutcome
  readonly trigger?: 'human' | 'subagent'
  readonly since?: number
  readonly cursor?: ExecutionRecordId
  readonly limit?: number
}
/** A bounded execution page. */
export interface RecordPage {
  readonly records: readonly ExecutionRecord[]
  readonly nextCursor?: ExecutionRecordId
}
/** Privacy-safe execution totals for shared preset viewers; no session or evidence identifiers. */
export interface ExecutionAggregate {
  readonly agentId: string
  readonly total: number
  readonly outcomes: Readonly<Record<ExecutionOutcome, number>>
  readonly inputTokens: { readonly minimum: number | null; readonly maximum: number | null }
  readonly outputTokens: { readonly minimum: number | null; readonly maximum: number | null }
  readonly tools: Readonly<Record<string, number>>
  readonly toolFailures: number
  readonly approvalWaitMs: number | null
}
