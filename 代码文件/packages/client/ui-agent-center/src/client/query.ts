/** Parse resource addresses before dispatching typed Remote requests. */
import { z } from 'zod'
import type { ExecutionRecordId, RecordQuery } from '@deepseek-ai/dsh-execution-records/types'
const querySchema = z.object({
  agentId: z.string().optional(), outcome: z.enum(['unverified', 'failed', 'interrupted', 'confirmed', 'retried', 'abandoned']).optional(),
  trigger: z.enum(['human', 'subagent']).optional(), since: z.number().finite().optional(),
  cursor: z.string().transform(value => value as ExecutionRecordId).optional(), limit: z.number().int().min(1).max(100).optional(),
}).strict()
/** Read the filter encoded by the page.
 * @param address - Resource URL with a JSON query parameter.
 * @returns Validated execution filters.
 */
export function parseRecordQuery(address: string): RecordQuery {
  const parsed = querySchema.parse(JSON.parse(new URL(address).searchParams.get('query') ?? '{}'))
  return {
    ...(parsed.agentId === undefined ? {} : { agentId: parsed.agentId }),
    ...(parsed.outcome === undefined ? {} : { outcome: parsed.outcome }),
    ...(parsed.trigger === undefined ? {} : { trigger: parsed.trigger }),
    ...(parsed.since === undefined ? {} : { since: parsed.since }),
    ...(parsed.cursor === undefined ? {} : { cursor: parsed.cursor }),
    ...(parsed.limit === undefined ? {} : { limit: parsed.limit }),
  }
}
