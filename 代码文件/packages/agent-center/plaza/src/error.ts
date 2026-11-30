/** Stable publication and installation failures. */
import { HarnessError } from '@deepseek-ai/dsh-error'
/** Failure classes callers can handle without parsing prose. */
export type PlazaErrorCode = 'PLAZA_STATIC_REVIEW_FAILED' | 'PLAZA_TRIAL_FAILED' | 'PLAZA_UNAVAILABLE' | 'PLAZA_NOT_FOUND' | 'PLAZA_INVALID_REQUEST' | 'PLAZA_CONFLICT' | 'PLAZA_CONFIRMATION_REQUIRED'
/** Domain failure with its original cause when applicable. */
export class PlazaError extends HarnessError {
  declare readonly code: PlazaErrorCode
  constructor(message: string, code: PlazaErrorCode, options?: ErrorOptions) { super(message, code, options) }
}
