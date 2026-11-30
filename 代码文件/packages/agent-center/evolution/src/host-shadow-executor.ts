/** Host-owned, fail-closed executor for historical shadow tool calls. */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import { SessionId } from '@deepseek-ai/dsh-session'
import type { ToolCallBlock, ToolSchema, ContentBlock } from '@deepseek-ai/dsh-llm'
import type { AgentHandle, Agent } from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-sandbox-policy'
import type {} from '@deepseek-ai/dsh-agent-preset-registry'
import type {} from '@deepseek-ai/dsh-user-approval'
import type { ShadowToolExecutor, ShadowToolResult } from './types.ts'

const DEFAULT_TIMEOUT_MS = 30_000
const MAX_RESULT_BYTES = 32_000
const SAFE_TOOLS = new Set(['read'])

function textResult(text: string): readonly ContentBlock[] {
  return [{ type: 'text', text: text.slice(0, MAX_RESULT_BYTES) }]
}

function redactedTrace(name: string, result: { isError: boolean; error?: { info?: { code?: string } } }): string {
  const code = result.error?.info?.code
  return `isolated:${name}:${result.isError ? `error${code === undefined ? '' : `:${code}`}` : 'ok'}`
}

function parseArguments(call: ToolCallBlock): unknown {
  try { return JSON.parse(call.arguments) as unknown } catch { throw new Error(`invalid JSON arguments for ${call.name}`) }
}

/**
 * Execute only the exact tools advertised by a historical request in a temporary
 * workspace. The executor never uses the source Agent or source Session; it
 * creates a separate Agent, restricts it to the pinned tool names, and disables
 * approval. Tools whose composition cannot be resolved fail closed.
 */
export class IsolatedShadowToolExecutor implements ShadowToolExecutor {
  constructor(private readonly ctx: Context, private readonly timeoutMs = DEFAULT_TIMEOUT_MS) {}

  async execute(input: { readonly agentId: string; readonly calls: readonly ToolCallBlock[]; readonly tools: readonly ToolSchema[]; readonly signal: AbortSignal }): Promise<readonly ShadowToolResult[]> {
    if (input.calls.length === 0) return []
    input.signal.throwIfAborted()
    const preset = this.ctx.get('agentPresets')
    const agents = this.ctx.get('agents')
    const policy = this.ctx.get('sandboxPolicy')
    if (preset === undefined || agents === undefined || policy === undefined) return input.calls.map(call => ({ callId: call.id, content: textResult('shadow execution unavailable'), isError: true, trace: `isolated:${call.name}:unavailable` }))
    const advertised = new Set(input.tools.map(tool => tool.name))
    if (input.calls.some(call => !advertised.has(call.name) || !SAFE_TOOLS.has(call.name))) return input.calls.map(call => ({ callId: call.id, content: textResult('shadow tool is not permitted in the isolated executor'), isError: true, trace: `isolated:${call.name}:not-permitted` }))
    const root = await mkdtemp(join(tmpdir(), 'dsh-shadow-'))
    let handle: AgentHandle | undefined
    try {
      const sessionId = SessionId(`shadow-tool-${randomUUID()}`)
      handle = await agents.create({
        sessionId,
        meta: { cwd: root },
        agentOptions: { provider: 'shadow', model: 'shadow', maxTokens: 1 },
        setup: async (agentCtx: Context, agent: Agent) => {
          const mounted = await preset.mount(agentCtx, input.agentId)
          if (mounted.id !== input.agentId) throw new Error('shadow preset identity changed')
          if (agentCtx.get('fs')?.sandboxMode === undefined) throw new Error('shadow filesystem confinement is unavailable')
          agent.session.append('sandbox/mode', { mode: 'read-only' })
          agentCtx.tools.restrict({ allow: [...advertised] })
          agentCtx.get('approval')?.setPolicy(agent, 'never')
        },
      })
      const combined = AbortSignal.any([input.signal, AbortSignal.timeout(this.timeoutMs)])
      const results: ShadowToolResult[] = []
      for (const call of input.calls) {
        combined.throwIfAborted()
        const definition = handle.agent.ctx.tools.executable(call.name)
        if (definition === undefined) {
          results.push({ callId: call.id, content: textResult('shadow tool is unavailable in the pinned preset'), isError: true, trace: `isolated:${call.name}:unavailable` })
          continue
        }
        const batch = await handle.agent.ctx.tools.execute({
          agent: handle.agent,
          calls: [{ ...call, arguments: JSON.stringify(parseArguments(call)) }],
          signal: combined,
        })
        const settled = batch.results[0]?.result
        if (settled === undefined) {
          results.push({ callId: call.id, content: textResult('shadow tool did not settle'), isError: true, trace: `isolated:${call.name}:unsettled` })
          continue
        }
        results.push({ callId: call.id, content: settled.content, isError: settled.isError, trace: redactedTrace(call.name, settled) })
      }
      return results
    } catch (error) {
      const message = error instanceof Error ? error.message : 'shadow tool execution failed'
      return input.calls.map(call => ({ callId: call.id, content: textResult(message), isError: true, trace: `isolated:${call.name}:failed` }))
    } finally {
      await handle?.dispose().catch(() => undefined)
      await rm(root, { recursive: true, force: true }).catch(() => undefined)
    }
  }
}

