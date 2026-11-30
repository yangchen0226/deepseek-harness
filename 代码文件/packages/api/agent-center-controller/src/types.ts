/** Client-safe execution record payloads. */
export type { ExecutionRecord, ExecutionRecordId, RecordQuery, RecordPage } from '@deepseek-ai/dsh-execution-records/types'

/** Installed agent metadata exposed without configuration secrets. */
export interface CenterAgent {
  readonly id: string
  readonly name?: string
  readonly description?: string
  readonly broken?: string
}
/** Owner-visible agent roster. */
export interface CenterAgents { readonly agents: readonly CenterAgent[] }

/** Public declaration used by the agent-center detail view. */
export interface CenterAgentDetail {
  readonly memoryGrants?: import('@deepseek-ai/dsh-agent-preset-registry/types').PresetMemoryGrants | undefined
  readonly knowledgeCollections?: readonly string[] | undefined
  readonly id: string
  readonly contract: { readonly name: string; readonly description: string; readonly modules: readonly string[] }
  readonly grants: { readonly tools: readonly string[]; readonly knowledge: string; readonly memory: string }
  readonly memoryDeclaration: string
  readonly approvalPolicy: string
  readonly costRange: string
  readonly broken?: string
}

/** Knowledge collection and governance payloads exposed to the owner client. */
export type { KnowledgeCollection, KnowledgeCollectionId, KnowledgeItem, KnowledgeItemId, KnowledgeTier, KnowledgePromotionProposal, KnowledgeProposalId, KnowledgeShare, KnowledgeGrantId, KnowledgeIndexJob } from '@deepseek-ai/dsh-knowledge/types'

/** Stable report failure details preserved across the Remote carrier. */
declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    /** A shared aggregate request must name an agent and opt into shared mode. */
    'records/invalid-request': Record<string, never>
    /** A sharing proposal must be reviewed before it can grant access. */
    'knowledge/invalid-page': Record<string, never>
    'knowledge/confirmation-required': Record<string, never>
    'reports/operation-failed': { readonly reason: import('@deepseek-ai/dsh-agent-evolution/types').EvolutionErrorCode }
  }
}

/** Owner dashboard metadata; source transcripts are never included. */
export interface ConsumerHomeSummary {
  readonly waiting: readonly { readonly sessionId: import('@deepseek-ai/dsh-session/types').SessionId; readonly approvals: number; readonly questions: number }[]
  readonly running: readonly { readonly sessionId: import('@deepseek-ai/dsh-session/types').SessionId; readonly agentId: string | null; readonly status: string }[]
  readonly recent: readonly import('@deepseek-ai/dsh-execution-records/types').ExecutionRecord[]
  readonly pendingReports: readonly { readonly id: string; readonly agentId: string; readonly createdAt: number; readonly proposals: number }[]
  readonly knowledge: readonly { readonly tier: 'personal' | 'organization' | 'enterprise'; readonly reachable: boolean; readonly maintainerless: boolean; readonly expiredShares: number }[]
}
