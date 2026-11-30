/** Historical comparisons use real JSONL handles and never dispatch tool execution. */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { Session, SessionId } from '@deepseek-ai/dsh-session'
import { createAssistantMessage, createUserMessage, createSystemMessage, ToolCallId, type GenerateOptions, type StreamChunk } from '@deepseek-ai/dsh-llm'
import type { ShadowToolExecutor } from '../src/types.ts'
import * as Jsonl from '@deepseek-ai/dsh-session-persistence-jsonl'
import { generateProposals } from '../src/generate.ts'
import { HistoricalShadowRunner } from '../src/shadow.ts'
import type { ShadowEvaluationInput, ReportId, ProposalId } from '../src/types.ts'
import type { ExecutionRecord } from '@deepseek-ai/dsh-execution-records/types'

const cleanups: (() => Promise<void>)[] = []
afterEach(async () => { for (const cleanup of cleanups.splice(0).reverse()) await cleanup() })
async function fixture(verdict: string, candidate = 'Inspect the failure before retrying.', system = '', secondStep = false, withTool = false) {
  const root = await mkdtemp(join(tmpdir(), 'evolution-shadow-'))
  cleanups.push(() => rm(root, { recursive: true, force: true }))
  const ctx = new Context(); cleanups.push(() => ctx.fiber.dispose())
  await ctx.plugin(Jsonl, { root, compression: 'none' })
  const source = Session.create(SessionId('historical'))
  source.append('turn/start', { turn: 1 })
  source.append('step/start', { turn: 1, step: 1 })
  if (system) source.append('system/message', { turn: 1, step: 1, message: createSystemMessage(system) }, { surfaceOp: 'append' })
  source.append('user/message', createUserMessage({ source: { kind: 'user' }, content: [{ type: 'text', text: 'Inspect the failure.' }] }), { surfaceOp: 'append' })
  source.append('request/header', { reason: 'initial', header: { config: { provider: 'fixture', model: 'fixture' }, ...(withTool ? { tools: [{ name: 'read_file', description: 'Read a file', parameters: { type: 'object' } }] } : {}) } })
  source.append('assistant/message', { turn: 1, step: 1, stream: [], message: createAssistantMessage({ source: { provider: 'fixture', model: 'fixture' }, content: [{ type: 'text', text: 'Retry immediately.' }] }) }, { surfaceOp: 'append' })
  source.append('step/end', { turn: 1, step: 1 })
  if (secondStep) {
    source.append('step/start', { turn: 1, step: 2 })
    source.append('assistant/message', { turn: 1, step: 2, stream: [], message: createAssistantMessage({ source: { provider: 'fixture', model: 'fixture' }, content: [{ type: 'text', text: 'Later step regression.' }] }) }, { surfaceOp: 'append' })
    source.append('step/end', { turn: 1, step: 2 })
  }
  source.append('turn/end', { turn: 1, reason: { kind: 'completed' } })
  await using writer = await ctx.sessionPersistence.create(source.header)
  await writer.append(source.snapshotEvents()); await writer.flush()
  const record = { id: 'record', agentId: 'standard', sessionId: source.id, startSeq: 0, endSeq: source.seq - 1 } as ExecutionRecord
  ctx.provide('executionRecords', { get: async () => record } as never)
  const requests: GenerateOptions[] = []
  ctx.provide('llm', { async *stream(request: GenerateOptions): AsyncIterable<StreamChunk> {
    requests.push(request)
    yield { type: 'text-delta', index: 0, text: requests.length % 2 === 1 ? candidate : verdict }
    yield { type: 'finish', reason: { kind: 'stop' } }
  } } as never)
  const input: ShadowEvaluationInput = { reportId: 'report' as ReportId, agentId: 'standard', recordIds: [record.id], metrics: { total: 1, failed: 1, interrupted: 0, unverified: 0 },
    selected: [{ id: 'proposal' as ProposalId, target: 'tool-preference', before: 'retry', after: 'Inspect the failure before retrying.', evidence: [record.id], effect: 'Inspect first', radius: 'tool retry order', confidence: 0.8 }],
  }
  const runner = new HistoricalShadowRunner(ctx, { maxRecords: 10, maxInputBytes: 100000, maxOutputTokens: 1000, timeoutMs: 10000 })
  return { ctx, runner, input, requests, source, record }
}

it('replays the request prefix, retains exact auxiliary requests and leaves the source unchanged', async () => {
  const { runner, input, requests, ctx, source } = await fixture('{"withinRadius":true,"acceptable":true,"reason":"bounded improvement"}')
  const result = await runner.evaluate(input, new AbortController().signal)
  expect(result).toMatchObject({ passed: true, comparisons: [{ baseline: 'Retry immediately.', shadow: 'Inspect the failure before retrying.', withinRadius: true }] })
  expect(requests).toHaveLength(2)
  expect(JSON.stringify(requests[0]?.messages)).not.toContain('Retry immediately.')
  expect(JSON.stringify(requests[0]?.messages)).toContain(input.selected[0]!.after)
  await using unchanged = await ctx.sessionPersistence.open(source.id, 'read')
  expect((await unchanged.read()).events).toEqual(source.snapshotEvents())
})

it.each(['{"withinRadius":false,"acceptable":true}', 'not JSON'])('refuses a failed or malformed judgment: %s', async verdict => {
  const { runner, input } = await fixture(verdict)
  expect((await runner.evaluate(input, new AbortController().signal)).passed).toBe(false)
})

it('generates model proposals from measurements only and drops uncited or foreign evidence', async () => {
  const response = JSON.stringify({ proposals: [
    { target: 'tool-preference', before: 'retry', after: 'Inspect first', evidence: ['record'], effect: 'Avoid repeats', radius: 'retry order', confidence: 0.8 },
    { target: 'prompt', before: '', after: 'Unsupported', evidence: ['foreign'], effect: '', radius: '', confidence: 0.8 },
  ] })
  const { ctx, record, input, requests } = await fixture('', response)
  const result = await generateProposals(ctx, input.reportId, [record], { maxRecords: 10, maxInputBytes: 100000, maxOutputTokens: 1000, timeoutMs: 10000 }, new AbortController().signal)
  expect(result).toHaveLength(1)
  expect(result[0]).toMatchObject({ after: 'Inspect first', evidence: ['record'] })
  expect(JSON.stringify(requests[0]?.messages)).not.toContain('Inspect the failure.')
  expect(JSON.stringify(requests[0]?.messages)).not.toContain('Retry immediately.')
})

it('replaces the historical policy and retains other approved targets', async () => {
  const { ctx, input, runner, requests, record } = await fixture('{"withinRadius":true,"acceptable":true}', 'Inspect first', 'Base persona\n\n[tool-preference]\nRetry immediately.')
  ctx.provide('agentPresets', {
    currentVersion: () => 'approved',
    revisionHistory: () => ({ active: 'approved', revisions: [
      { id: 'historical', policies: [{ target: 'tool-preference', text: 'Retry immediately.' }] },
      { id: 'approved', policies: [{ target: 'persona', text: 'Keep explanations concise.' }, { target: 'tool-preference', text: 'Old retry rule.' }] },
    ] }),
  } as never)
  ctx.executionRecords.get = async () => ({ ...record, versionId: 'historical' })
  expect((await runner.evaluate({ ...input, baseVersionId: 'approved' }, new AbortController().signal)).passed).toBe(true)
  const messages = JSON.stringify(requests[0]?.messages)
  expect(messages).toContain('Keep explanations concise.')
  expect(messages).toContain('Inspect the failure before retrying.')
  expect(messages).not.toContain('Retry immediately.')
  expect(messages).not.toContain('Old retry rule.')
  expect((await runner.evaluate({ ...input, baseVersionId: 'stale' }, new AbortController().signal)).reason).toBe('shadow-baseline-changed')
})

it('compares every recorded step and refuses a regression after the first response', async () => {
  const { ctx, runner, input, requests } = await fixture('{"withinRadius":true,"acceptable":true}', 'Improved response', '', true)
  ctx.llm.stream = async function* (request: GenerateOptions): AsyncIterable<StreamChunk> {
    requests.push(request)
    yield { type: 'text-delta', index: 0, text: requests.length % 2 === 1 ? 'Candidate response' : JSON.stringify({ withinRadius: requests.length === 2, acceptable: true }) }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
  const result = await runner.evaluate(input, new AbortController().signal)
  expect(requests).toHaveLength(4)
  expect(JSON.stringify(requests[2]?.messages)).toContain('Retry immediately.')
  expect(result).toMatchObject({ passed: false, comparisons: [{ withinRadius: false }] })
  expect(result.comparisons[0]?.baseline).toContain('Later step regression.')
})

it('fails closed when a candidate proposes a tool call without a sandbox executor', async () => {
  const { ctx, input, runner, requests } = await fixture('{"withinRadius":true,"acceptable":true}')
  ctx.llm.stream = async function* (request: GenerateOptions): AsyncIterable<StreamChunk> {
    requests.push(request)
    if (requests.length === 1) {
      yield { type: 'tool-call-delta', index: 0, id: ToolCallId('call-1'), name: 'read_file', argumentsDelta: '{}' }
    }
    yield { type: 'finish', reason: { kind: requests.length === 1 ? 'tool-calls' : 'stop' } }
  }
  const result = await runner.evaluate(input, new AbortController().signal)
  expect(result).toMatchObject({ passed: false, reason: 'historical-comparison-failed', comparisons: [{ withinRadius: false }] })
  expect(requests).toHaveLength(1)
})

it('executes candidate tool calls through the injected isolated executor and judges the resumed trajectory', async () => {
  const { ctx, input, runner, requests } = await fixture('{"withinRadius":true,"acceptable":true}', 'Inspect the file first.', '', false, true)
  const traces: string[] = []
  ctx.provide('evolutionShadowToolExecutor', { execute: async ({ calls: _calls, agentId: _agentId }) => _calls.map(call => ({ callId: call.id, content: [{ type: 'text', text: 'isolated file result' }], isError: false, trace: `read-only:${call.name}` })) } satisfies ShadowToolExecutor)
  ctx.llm.stream = async function* (request: GenerateOptions): AsyncIterable<StreamChunk> {
    requests.push(request)
    if (requests.length === 1) {
      yield { type: 'tool-call-delta', index: 0, id: ToolCallId('call-1'), name: 'read_file', argumentsDelta: '{}' }
      yield { type: 'finish', reason: { kind: 'tool-calls' } }
      return
    }
    if (requests.length === 2) {
      traces.push(JSON.stringify(request.messages))
      yield { type: 'text-delta', index: 0, text: 'Inspected safely.' }
      yield { type: 'finish', reason: { kind: 'stop' } }
      return
    }
    yield { type: 'text-delta', index: 0, text: '{"withinRadius":true,"acceptable":true}' }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
  const result = await runner.evaluate(input, new AbortController().signal)
  expect(result.passed).toBe(true)
  expect(requests).toHaveLength(3)
  expect(traces[0]).toContain('isolated file result')
  expect(traces[0]).not.toContain('private')
})
