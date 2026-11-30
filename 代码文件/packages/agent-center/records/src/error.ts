/** Execution repository failures retain stable codes across Remote boundaries. */
import { HarnessError } from '@deepseek-ai/dsh-error'
/** Expected input or persistence failures owned by this repository. */
export type RecordErrorCode = 'RECORD_INVALID_QUERY' | 'RECORD_CURSOR_EXPIRED' | 'RECORD_WRITE_FAILED'
/** A failed write makes subsequent reads fail until this repository is reopened. */
export class RecordError extends HarnessError {
  constructor(code: RecordErrorCode, message: string, options?: ErrorOptions) { super(message, code, options) }
}
