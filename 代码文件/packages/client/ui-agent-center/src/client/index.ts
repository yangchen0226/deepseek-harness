import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
/** Agent-center page and owner-scoped Remote resource registrations. */
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-file-actions/client'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type {} from '@deepseek-ai/dsh-client-resources/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type { ExecutionRecord, ExecutionRecordId, RecordPage } from '@deepseek-ai/dsh-execution-records/types'
import { SessionSeq } from '@deepseek-ai/dsh-session/types'
import type { CenterAgentDetail, CenterAgents } from '@deepseek-ai/dsh-api-agent-center-controller/types'
import type { EvolutionReport, ReportState } from '@deepseek-ai/dsh-agent-evolution/types'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type { AgentCenterActions } from './page.tsx'
import { AgentCenter, NavigationIcon } from './page.tsx'
import { parseRecordQuery } from './query.ts'
import { zh, en, type AgentCenterKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap { agentCenter: AgentCenterKey }
  interface ResourceProtocolMap {
    'report-missing-evidence': { records: readonly string[] }
    'report-schedule': import('@deepseek-ai/dsh-agent-evolution/types').EvolutionSchedule | null
    'agent-center': CenterAgents
    'agent-versions': { active: string | null; versions: readonly { id: string; previous: string | null; createdAt: number; approvedBy: string }[] }
    'agent-detail': CenterAgentDetail
    'report-observation': import('@deepseek-ai/dsh-agent-evolution/types').EvolutionObservation
    'agent-reports': { reports: readonly EvolutionReport[] }
    'execution-records': RecordPage
    'execution-record': { record: ExecutionRecord | null; retention: { until: number; principal: string } | null; provenance: readonly import('@deepseek-ai/dsh-execution-records/types').ExecutionProvenance[] }
  }
}
/** Dependencies are captured before React callbacks execute. */
export const inject = ['slots', 'locale', 'resources', 'remote', 'remote.agent', 'remote.records', 'remote.reports', 'uiWorkspace', 'fileActions']
/** Register navigation and resource-backed execution browsing.
 * @param ctx - Client plugin context.
 */
export function apply(ctx: Context): void {
  const { agent, records, reports } = ctx.remote
  const workspace = ctx.uiWorkspace
  const files = ctx.fileActions
  ctx.effect(() => ctx.locale.register('agentCenter', { zh, en }))
  ctx.effect(() => ctx.resources.register<'report-missing-evidence'>({ protocol: 'report-missing-evidence', async *open(address) { yield await reports.missingEvidence({ reportId: decodeURIComponent(new URL(address).pathname.slice(1)) }) } }))
  ctx.effect(() => ctx.resources.register<'report-schedule'>({ protocol: 'report-schedule', async *open(address) { yield await reports.schedule({ agentId: decodeURIComponent(new URL(address).pathname.slice(1)) }) } }))
  ctx.effect(() => ctx.resources.register<'agent-center'>({ protocol: 'agent-center', async *open() { yield await agent.list() } }))
  ctx.effect(() => ctx.resources.register<'agent-versions'>({ protocol: 'agent-versions', async *open(address) { yield await agent.versions({ agentId: decodeURIComponent(new URL(address).pathname.slice(1)) }) } }))
  ctx.effect(() => ctx.resources.register<'agent-detail'>({ protocol: 'agent-detail', async *open(address) { yield await agent.detail({ agentId: decodeURIComponent(new URL(address).pathname.slice(1)) }) } }))
  ctx.effect(() => ctx.resources.register<'report-observation'>({ protocol: 'report-observation', async *open(address) { yield await reports.observe({ reportId: decodeURIComponent(new URL(address).pathname.slice(1)), until: Date.now() }) } }))
  ctx.effect(() => ctx.resources.register<'agent-reports'>({ protocol: 'agent-reports', async *open(address) {
    const url = new URL(address)
    const state = url.searchParams.get('state') as ReportState | null
    yield await reports.list({ agentId: decodeURIComponent(url.pathname.slice(1)), ...(state === null ? {} : { state }) })
  } }))
  ctx.effect(() => ctx.resources.register<'execution-records'>({ protocol: 'execution-records', async *open(address) {
    const query = parseRecordQuery(address)
    yield await records.list(query)
  } }))
  ctx.effect(() => ctx.resources.register<'execution-record'>({ protocol: 'execution-record', async *open(address) {
    yield await records.get({ recordId: decodeURIComponent(new URL(address).pathname.slice(1)) as ExecutionRecordId })
  } }))
  ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'agent-center', locale: 'agentCenter', inject: (): AgentCenterActions => ({ openSessionAtTurn: (id, seq) => workspace.openSessionAtTurn(id, SessionSeq(seq)),
    exportRecord: async recordId => {
      const value = await requireResult(records.get({ recordId }))
      if (value.record === null) throw new Error('Execution record is no longer available')
      const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
      await files.save({ url: `dsh-resource://execution-record/${encodeURIComponent(recordId)}`, name: `execution-${recordId}.json`, mediaType: 'application/json', read: async () => blob }, 'download')
    },
    editProposal: async (reportId, proposalId, after, expected) => { await requireResult(reports.editProposal({ reportId, proposalId, after, expected })) },
    configureSchedule: async (agentId, enabled, intervalMs, windowMs, minimumRecords) => { await requireResult(reports.configureSchedule({ agentId, enabled, intervalMs, windowMs, minimumRecords })) },
    retainRecord: async (recordId, until) => { await requireResult(records.retain({ recordId, until })) },
    removeRecord: async recordId => { await requireResult(records.remove({ recordId })) },
    confirmOutcome: async (recordId, outcome) => { await requireResult(records.confirm({ recordId, outcome })) },
    generateReport: async agentId => { await requireResult(reports.generate({ agentId, since: Date.now() - 7 * 86400000, until: Date.now() })) },
    reviewReport: async (reportId, decision, selected, reason) => { await requireResult(reports.review({ reportId, decision, selected, reason })) },
    rollbackVersion: async (agentId, versionId) => { await requireResult(reports.rollback({ agentId, versionId })) },
  }) }, AgentCenter)))
  const t = ctx.locale.bind('agentCenter')
  ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: 'agent-center', order: 30,
    locale: 'agentCenter', label: () => t('title') }, NavigationIcon)))
}

/** Mutations must surface a Remote rejection instead of displaying uncommitted success. */
async function requireResult<T>(pending: Promise<RemoteResult<T>>): Promise<T> {
  const result = await pending
  if (!result.ok) throw new Error(result.error.message)
  return result.value
}
