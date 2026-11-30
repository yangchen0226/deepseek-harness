/** Web/Host wiring for the isolated historical shadow executor. */
import type { Context } from '@deepseek-ai/cordis'
import { IsolatedShadowToolExecutor } from './host-shadow-executor.ts'

/** Cordis entry name for the Host-owned shadow executor. */
export const name = 'evolution-shadow-host'
/** Host services required to create isolated Agents and enforce their policy. */
export const inject = ['agentPresets', 'agents', 'sandboxPolicy']

/** Install the executor as a lifetime-owned optional service. */
export function apply(ctx: Context): void {
  ctx.effect(() => ctx.provide('evolutionShadowToolExecutor', new IsolatedShadowToolExecutor(ctx)), 'evolution-shadow-host')
}

