// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { AgentCenter } from '../src/client/page.tsx'
import { en, type AgentCenterKey } from '../src/client/locales.ts'
import type {} from '../src/client/index.ts'
import type { ExecutionRecord } from '@deepseek-ai/dsh-execution-records/types'

afterEach(cleanup)
const record = { approvalWaitMs: 0, approvalRejected: 0, versionId: null, id: 'record', agentId: 'standard', sessionId: 'session', turn: 1, startedAt: 10,
  endedAt: 30, startSeq: 1, endSeq: 8, outcome: 'unverified', reason: 'completed', trigger: 'human',
  inputTokens: null, outputTokens: null, toolCalls: {}, toolFailures: 0 } as ExecutionRecord
const provenance = [{ field: 'identity', seq: 1, eventType: 'turn/start' }, { field: 'outcome', seq: 8, eventType: 'turn/end' }] as const
const timelineRecord = { ...record, timeline: { steps: [{ step: 1, startedAt: 11, endedAt: 20, status: 'failed', inputTokens: 4, outputTokens: 2, tools: [{ callId: 'call-1', name: 'write_file', startedAt: 12, endedAt: 13, failed: true }] }], approvals: [{ id: 'approval-1', toolName: 'write_file', reason: 'Needs approval', askedAt: 14, decidedAt: 15, outcome: 'rejected' }], subagents: [{ runId: 'run-1', seq: 1, label: 'Reviewer', childId: 'child-1', outcome: 'failed' }], }, deliverables: [{ path: '/workspace/report.md', description: 'Report' }] } as ExecutionRecord
const t = ((key: AgentCenterKey) => en[key]) as ComponentProps<typeof AgentCenter>['t']
function fixture(failed = false, actions: Partial<ComponentProps<typeof AgentCenter>> = {}) {
  const addresses: string[] = []
  const useResource = ((address: string) => {
    addresses.push(address)
    const url = new URL(address)
    const query = JSON.parse(url.searchParams.get('query') || '{}') as { outcome?: string }
    const value = url.host === 'agent-center' ? { agents: [{ id: 'standard', name: 'Standard' }] }
      : url.host === 'agent-detail' ? { id: 'standard', contract: { name: 'Standard', description: 'Drafts', modules: ['draft-tool'] }, grants: { tools: ['draft-tool'], knowledge: 'none', memory: 'none' }, memoryDeclaration: 'none', approvalPolicy: 'always', costRange: 'low' }
      : url.host === 'agent-reports' ? { reports: [] }
      : url.host === 'report-schedule' ? { agentId: 'standard', enabled: true, intervalMs: 7200000, windowMs: 259200000, minimumRecords: 2, nextAt: 1000, failure: null }
      : url.host === 'execution-record' ? { record, retention: null, provenance }
        : { records: query.outcome === 'failed' ? [] : [record] }
    return { status: failed ? 'failed' : 'live', value: failed ? undefined : value, failure: undefined }
  }) as ComponentProps<typeof AgentCenter>['useResource']
  // The component consumes only these two seats; the real profile test supplies the full runtime.
  const props = { t, useResource, openSessionAtTurn: async () => {}, ...actions } as ComponentProps<typeof AgentCenter>
  render(<AgentCenter {...props} />)
  return addresses
}
it('renders the persisted execution timeline and deliverables after reload', () => {
  const addresses: string[] = []
  const useResource = ((address: string) => { addresses.push(address); const url = new URL(address); const value = url.host === 'agent-center' ? { agents: [{ id: 'standard', name: 'Standard' }] } : url.host === 'execution-record' ? { record: timelineRecord, retention: null, provenance } : { records: [timelineRecord] }; return { status: 'live', value, failure: undefined } }) as ComponentProps<typeof AgentCenter>['useResource']
  render(<AgentCenter {...({ t, useResource, openSessionAtTurn: async () => {} } as ComponentProps<typeof AgentCenter>)} />)
  fireEvent.click(screen.getByRole('button', { name: en.open }))
  const dialog = screen.getByRole('dialog')
  expect(dialog.textContent).toContain(en.timeline)
  expect(dialog.textContent).toContain('write_file')
  expect(dialog.textContent).toContain('Reviewer')
  expect(dialog.textContent).toContain('/workspace/report.md')
})
it('opens details through their own resource and restores focus on Escape', () => {
  const addresses = fixture()
  const button = screen.getByRole('button', { name: en.open })
  button.focus(); fireEvent.click(button)
  expect(screen.getByRole('dialog').textContent).toContain(en.unverified)
  expect(screen.getByRole('dialog').textContent).toContain(en.unknown)
  expect(addresses.some(address => address.includes('execution-record/record'))).toBe(true)
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(button)
})
it('shows event provenance for each retained measurement', () => {
  fixture()
  fireEvent.click(screen.getByRole('button', { name: en.open }))
  const dialog = screen.getByRole('dialog')
  expect(dialog.textContent).toContain(en.provenance)
  expect(dialog.textContent).toContain('turn/start')
  expect(dialog.textContent).toContain('turn/end')
})
it('opens an agent detail declaration from the roster', () => {
  fixture()
  fireEvent.click(screen.getByRole('button', { name: 'Standard' }))
  expect(screen.getByRole('region', { name: en.agentDetail }).textContent).toContain('draft-tool')
})
it('filters outcomes with the shared menu and keeps failure distinct from empty', () => {
  fixture()
  fireEvent.click(screen.getByRole('button', { name: 'Outcome: All' }))
  fireEvent.click(screen.getByRole('menuitem', { name: en.failed }))
  expect(screen.queryByRole('button', { name: en.open })).toBeNull()
  expect(screen.getByText(en.emptyFiltered)).toBeDefined()
})
it('refreshes a failed read without presenting an empty record set', () => {
  const addresses = fixture(true)
  expect(screen.getAllByRole('alert').some(alert => alert.textContent === en.unavailable)).toBe(true)
  expect(screen.queryByText(en.empty)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: en.refresh }))
  expect(addresses.at(-1)).toContain('refresh=1')
})

it('requires a second delete action and keeps protected records visible on rejection', async () => {
  const removeRecord = vi.fn(async () => { throw new Error('Retention lock') })
  fixture(false, { removeRecord })
  fireEvent.click(screen.getByRole('button', { name: en.open }))
  fireEvent.click(screen.getByRole('button', { name: en.deleteRecord }))
  expect(removeRecord).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: en.confirmDeleteRecord }))
  await waitFor(() => expect(removeRecord).toHaveBeenCalledWith(record.id))
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', en.operationFailed)
  expect(screen.getByRole('dialog')).toBeDefined()
})

it('loads saved report settings and pauses without applying unfinished edits', async () => {
  const configureSchedule = vi.fn(async () => {})
  fixture(false, { configureSchedule })
  fireEvent.click(screen.getByRole('button', { name: 'Standard' }))
  expect(screen.getByLabelText(en.scheduleHours)).toHaveProperty('value', '2')
  expect(screen.getByLabelText(en.scheduleDays)).toHaveProperty('value', '3')
  fireEvent.change(screen.getByLabelText(en.scheduleHours), { target: { value: '' } })
  expect(screen.getByRole('button', { name: en.enableSchedule })).toHaveProperty('disabled', true)
  fireEvent.click(screen.getByRole('button', { name: en.pauseSchedule }))
  await waitFor(() => expect(configureSchedule).toHaveBeenCalledWith('standard', false, 7200000, 259200000, 2))
})

it('exports a selected record through the injected file action and surfaces rejection', async () => {
  const exportRecord = vi.fn(async () => { throw new Error('Download unavailable') })
  fixture(false, { exportRecord })
  fireEvent.click(screen.getByRole('button', { name: en.open }))
  fireEvent.click(screen.getByRole('button', { name: en.exportRecord }))
  await waitFor(() => expect(exportRecord).toHaveBeenCalledWith(record.id))
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', en.operationFailed)
  expect(screen.getByRole('dialog')).toBeDefined()
})
