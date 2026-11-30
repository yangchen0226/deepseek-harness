/** Expected knowledge failures retain machine identity through tools and Remotes. */
import { HarnessError } from '@deepseek-ai/dsh-error'
/** Stable knowledge failure classes preserved in tool results. */
export type KnowledgeErrorCode = 'KNOWLEDGE_UNAVAILABLE' | 'KNOWLEDGE_INVALID_REQUEST' | 'KNOWLEDGE_NOT_FOUND' | 'KNOWLEDGE_ACCESS_DENIED' | 'KNOWLEDGE_CONFLICT' | 'KNOWLEDGE_INDEX_UNAVAILABLE'
/** Knowledge operation failure carrying a machine code and optional cause. */
export class KnowledgeError extends HarnessError {
  declare readonly code: KnowledgeErrorCode
  constructor(message: string, code: KnowledgeErrorCode, options?: ErrorOptions) { super(message, code, options) }
}
