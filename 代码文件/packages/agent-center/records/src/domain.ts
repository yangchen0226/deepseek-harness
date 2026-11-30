/** Schema-validated, private execution index. */
import { z } from 'zod'
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { ExecutionRecord, ExecutionRecordId } from './types.ts'

const step = z.object({ step: z.number(), startedAt: z.number(), endedAt: z.number().optional(), status: z.enum(['running', 'completed', 'failed', 'interrupted']), inputTokens: z.number().nullable(), outputTokens: z.number().nullable(), tools: z.array(z.object({ callId: z.string(), name: z.string(), startedAt: z.number(), endedAt: z.number().optional(), failed: z.boolean().optional() })) })
const timeline = z.object({ steps: z.array(step), approvals: z.array(z.object({ id: z.string(), toolName: z.string(), reason: z.string().optional(), askedAt: z.number(), decidedAt: z.number().optional(), outcome: z.string().optional() })), subagents: z.array(z.object({ runId: z.string(), seq: z.number(), label: z.string(), childId: z.string().transform(value => value as SessionId), phase: z.string().optional(), outcome: z.string().optional() })) })
const recordSchema: z.ZodType<ExecutionRecord> = z.object({
  timeline: timeline.optional(),
  provenance: z.array(z.object({ field: z.enum(['identity', 'version', 'outcome', 'tokens', 'tools', 'approvals', 'memory', 'knowledge', 'deliverables', 'subagents']), seq: z.number(), eventType: z.string() })).optional(),
  deliverables: z.array(z.object({ path: z.string(), description: z.string().optional() })).optional(),
  memory: z.object({ recalls: z.number(), hits: z.number(), degraded: z.number(), exclusions: z.number(), latencyMs: z.number(), citations: z.number(), evidence: z.array(z.string()).default([]) }).optional(),
  versionId: z.string().nullable().default(null),
  id: z.string().transform(value => value as ExecutionRecordId), agentId: z.string(),
  sessionId: z.string().transform(value => value as SessionId), turn: z.number(),
  startedAt: z.number(), endedAt: z.number(), startSeq: z.number(), endSeq: z.number(),
  supersedes: z.string().transform(value => value as ExecutionRecordId).optional(), confirmedBy: z.string().optional(),
  outcome: z.enum(['unverified', 'failed', 'interrupted', 'confirmed', 'retried', 'abandoned']), reason: z.string(),
  trigger: z.enum(['human', 'subagent']), inputTokens: z.number().nullable(), outputTokens: z.number().nullable(),
  approvalWaitMs: z.number().nullable().default(null), approvalRejected: z.number().nullable().default(null),
  toolCalls: z.record(z.string(), z.number()), toolFailures: z.number(),
})
/** Records are only inserted by the repository; no update endpoint is exposed. */
export const executionDomain = defineDomain({ name: 'agent_execution_records', version: 1, layout: 'per-record',
  tables: { locks: domainTable<ExecutionRecordId, { until: number; principal: string }>(z.object({ until: z.number(), principal: z.string() })), tombstones: domainTable<string, { deletedAt: number; count: number }>(z.object({ deletedAt: z.number(), count: z.number() })), records: domainTable<ExecutionRecordId, ExecutionRecord>(recordSchema) } })
