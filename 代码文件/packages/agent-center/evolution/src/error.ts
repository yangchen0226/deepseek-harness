/** Expected failures owned by evolution report review. */
import { HarnessError } from '@deepseek-ai/dsh-error'

import type { EvolutionErrorCode } from './types.ts'
export type { EvolutionErrorCode } from './types.ts'

/** Review failure with a stable code and optional underlying cause. */
export class EvolutionError extends HarnessError {
  declare readonly code: EvolutionErrorCode
  constructor(message: string, code: EvolutionErrorCode, options?: ErrorOptions) {
    super(message, code, options)
  }
}
