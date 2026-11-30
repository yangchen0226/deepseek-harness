import type { Branded } from '@deepseek-ai/dsh-brand'
import type { ExecutionRecordId } from '@deepseek-ai/dsh-execution-records/types'
import type { ContentBlock, ToolCallBlock, ToolSchema } from '@deepseek-ai/dsh-llm'
/** Opaque identity of a retained evolution report. */
export type ReportId = Branded<'EvolutionReportId'>
/** Opaque identity of one evidence-linked behavioral proposal. */
export type ProposalId = Branded<'EvolutionProposalId'>
/** Opaque identity of an approved behavior revision. */
export type VersionId = Branded<'AgentVersionId'>
/** Persisted review lifecycle; approval alone does not establish activation. */
export type ReportState = 'generated' | 'review' | 'approved' | 'rejected' | 'effective'
/** Authorized memory topology used as aggregate evidence; memory text is never copied. */
export type EvolutionMemoryScope = 'none' | 'global' | 'workspace' | 'global+workspace'
/** Historical comparisons and the fail-closed activation verdict. */
export interface ShadowEvaluation { readonly passed: boolean; readonly reason: string; readonly comparisons: readonly { readonly recordId: ExecutionRecordId; readonly baseline: string; readonly shadow: string; readonly withinRadius: boolean }[] }
/** Detached aggregate evidence; includes no Session or transcript content. */
export interface ShadowEvaluationInput { readonly baseVersionId?: string | undefined; readonly reportId: ReportId; readonly agentId: string; readonly recordIds: readonly ExecutionRecordId[]; readonly selected: readonly EvolutionProposal[]; readonly metrics: EvolutionReport['metrics'] }
/** Optional Host-owned historical comparison runner; cancellation must settle its pending work. */
export interface ShadowRunner {
  /** Compare selected proposals against recorded evidence without modifying a live preset.
   * @param input - Aggregates, references, and selected changes to evaluate.
   * @param signal - Aborted when the report service unloads; stop and settle the comparison.
   * @returns Comparisons covering selected evidence with explicit impact-radius decisions.
   */
  evaluate(input: ShadowEvaluationInput, signal: AbortSignal): Promise<ShadowEvaluation>
}
/** Result of one tool call executed inside a shadow-only workspace. */
export interface ShadowToolResult {
  readonly callId: ToolCallBlock['id']
  readonly content: readonly ContentBlock[]
  readonly isError: boolean
  /** Redacted, model-independent execution facts such as timeout or approval outcome. */
  readonly trace: string
}
/** Host-provided isolated tool executor used by historical shadow evaluation. */
export interface ShadowToolExecutor {
  /** Execute candidate calls without touching the source session or user workspace.
   * @param input - Candidate calls, pinned schemas and cancellation signal.
   * @returns Model-facing tool results and a redacted execution trace.
   */
  execute(input: { readonly agentId: string; readonly calls: readonly ToolCallBlock[]; readonly tools: readonly ToolSchema[]; readonly signal: AbortSignal }): Promise<readonly ShadowToolResult[]>
}
declare module '@deepseek-ai/cordis' {
  interface Context { evolutionShadowToolExecutor?: ShadowToolExecutor }
}
/** Immutable approved changes linked to their report and parent revision. */
export interface AgentVersion { readonly id: VersionId; readonly agentId: string; readonly previous: VersionId | null; readonly reportId: ReportId; readonly createdAt: number; readonly approvedBy: string; readonly changes: readonly EvolutionProposal[] }
/** Retained audit versions; the preset registry owns the active behavior pointer. */
export interface AgentVersionState { readonly active: VersionId | null; readonly versions: readonly AgentVersion[] }
/** Evidence-linked guidance limited to a declared behavioral target. */
/** Explicit counterfactual and approval classification retained with a proposal. */
export interface EvolutionProposal { readonly id: ProposalId; readonly target: 'persona' | 'prompt' | 'skill-template' | 'tool-preference' | 'recall-policy'; readonly before: string; readonly after: string; readonly evidence: readonly ExecutionRecordId[]; readonly memoryEvidence?: readonly string[] | undefined; readonly effect: string; readonly radius: string; readonly confidence: number; readonly counterfactual?: string | undefined; readonly approvalLevel?: 'low' | 'medium' | 'high' | undefined }
/** Outcome counts retain unverified, retried and abandoned executions as distinct evidence. */
export interface EvolutionMetrics { readonly total: number; readonly failed: number; readonly unverified: number; readonly interrupted: number; readonly confirmed?: number | undefined; readonly retried?: number | undefined; readonly abandoned?: number | undefined }
/** Aggregate human-correction signals retained without feedback text. */
export interface EvolutionSignals {
  readonly available: boolean
  readonly correctionCount: number
  readonly negativeMessageFeedback: number
  readonly categories: readonly { readonly category: string; readonly count: number }[]
  readonly risk: 'low' | 'medium' | 'high'
  readonly patterns?: readonly { readonly key: string; readonly count: number; readonly evidence: readonly ExecutionRecordId[] }[] | undefined
}
/** Private report with pinned evidence, human review and comparison outcome. */
export interface EvolutionReport { readonly signals?: EvolutionSignals | undefined; readonly previousWindow?: { readonly since: number; readonly until: number; readonly metrics: EvolutionMetrics; readonly failureRateDelta: number | null } | undefined; readonly edits?: readonly { readonly proposalId: ProposalId; readonly before: string; readonly after: string; readonly editor: string; readonly time: number }[] | undefined; readonly id: ReportId; readonly agentId: string; readonly createdAt: number; readonly since: number; readonly until: number; readonly baseVersionId?: string | undefined; readonly memoryScope: EvolutionMemoryScope; readonly memoryEvidence?: readonly string[] | undefined; readonly idempotenceNote?: string | undefined; readonly records: readonly ExecutionRecordId[]; readonly metrics: EvolutionMetrics; readonly proposals: readonly EvolutionProposal[]; readonly state: ReportState; readonly selected: readonly ProposalId[]; readonly reviewer: string | null; readonly decisionReason: string | null; readonly shadow: ShadowEvaluation | null; readonly versionId: string | null }

/** Failure classes callers can handle without parsing display text. */
export type EvolutionErrorCode =
  | 'EVOLUTION_INVALID_WINDOW'
  | 'EVOLUTION_REPORT_NOT_FOUND'
  | 'EVOLUTION_INVALID_STATE'
  | 'EVOLUTION_REVIEWER_REQUIRED'
  | 'EVOLUTION_UNKNOWN_PROPOSAL'
  | 'EVOLUTION_REJECTION_REASON_REQUIRED'
  | 'EVOLUTION_SELECTION_REQUIRED'
  | 'EVOLUTION_EVIDENCE_REQUIRED'
  | 'EVOLUTION_SHADOW_REQUIRED'
  | 'EVOLUTION_REVISION_UNAVAILABLE'
  | 'EVOLUTION_VERSION_NOT_FOUND'
  | 'EVOLUTION_BUSY'
  | 'EVOLUTION_DISPOSED'
  | 'EVOLUTION_RECORD_LIMIT'
  | 'EVOLUTION_GENERATION_UNAVAILABLE'
  | 'EVOLUTION_GENERATION_FAILED'

/** Measured post-activation window; unconfirmed completions remain separate from success. */
export interface EvolutionObservation {
  readonly previousVersionId: string | null
  readonly comparison: 'insufficient' | 'rollback-review' | 'no-regression' | 'inactive'
  readonly minimumRecords: number
  readonly regressionThreshold: number
  readonly baselineSince: number
  readonly baselineUntil: number
  readonly versionId: string
  readonly since: number
  readonly until: number
  readonly baseline: EvolutionReport['metrics']
  readonly observed: EvolutionReport['metrics'] & { readonly confirmed: number }
  readonly failureRateDelta: number | null
  readonly active: boolean
}

/** Visible opt-in recurring report request; failures pause retries until a human resumes it. */
export interface EvolutionSchedule { readonly agentId: string; readonly enabled: boolean; readonly intervalMs: number; readonly windowMs: number; readonly minimumRecords: number; readonly nextAt: number; readonly lastAt: number | null; readonly lastReportId: ReportId | null; readonly failure: string | null }
