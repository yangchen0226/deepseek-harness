// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type {} from '../src/client/index.ts'
import { AgentPlaza } from '../src/client/page.tsx'
import { en, type PlazaKey } from '../src/client/locales.ts'
afterEach(cleanup)
const t = ((key: PlazaKey) => en[key]) as ComponentProps<typeof AgentPlaza>['t']
function fixture() {
  const inspectInstall = vi.fn(async () => ({ diff: { addedTools: ['read_file'], removedTools: [], memoryExpanded: true, requiresConfirmation: true }, confirmation: 'reviewed-state' }))
  const confirmInstall = vi.fn(async () => {})
  const reviewExecution = vi.fn(async () => {})
  const subscribe = vi.fn(async () => {})
  const report = vi.fn(async () => {})
  const useResource = ((address: string) => ({ status: 'live', value: new URL(address).hostname === 'plaza-search' ? { entries: [{ id: 'writer', name: 'Writer', task: 'Drafting', summary: 'Writes drafts', tools: ['read_file'], memory: 'Workspace references', trust: 'community', version: 'v1', deprecated: false }], rankingBasis: 'Task match' } : new URL(address).hostname === 'plaza-detail' ? { entry: null, versions: [], reviews: [] } : new URL(address).hostname === 'plaza-updates' ? { subscriptions: [], entries: [] } : { drafts: [], reports: [] } })) as ComponentProps<typeof AgentPlaza>['useResource']
  render(<AgentPlaza {...{ t, useResource, inspectInstall, confirmInstall, report, reviewExecution, subscribe } as ComponentProps<typeof AgentPlaza>} />)
  return { inspectInstall, confirmInstall, report, reviewExecution, subscribe }
}
it('requires an explicit inspected permission confirmation and reports installed state', async () => {
  const actions = fixture()
  fireEvent.click(screen.getByRole('button', { name: en.inspectInstall }))
  await screen.findByText(en.memoryExpanded)
  expect(actions.confirmInstall).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: en.confirmInstall }))
  await waitFor(() => expect(actions.confirmInstall).toHaveBeenCalledWith('writer', 'v1', 'reviewed-state'))
  expect(await screen.findByRole('button', { name: en.installed })).toHaveProperty('disabled', true)
})
it('keeps failed installation visibly failed and discards stale consent', async () => {
  const actions = fixture()
  actions.confirmInstall.mockRejectedValueOnce(new Error('Capabilities changed'))
  fireEvent.click(screen.getByRole('button', { name: en.inspectInstall }))
  fireEvent.click(await screen.findByRole('button', { name: en.confirmInstall }))
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', en.operationFailed)
  expect(screen.queryByRole('button', { name: en.installed })).toBeNull()
  expect(screen.queryByRole('button', { name: en.confirmInstall })).toBeNull()
})
it('submits an entry report and exposes the governance queue', async () => {
  const actions = fixture()
  fireEvent.change(screen.getByLabelText(en.decisionReason), { target: { value: 'Unexpected permission request' } })
  fireEvent.click(screen.getByRole('button', { name: en.reportEntry }))
  await waitFor(() => expect(actions.report).toHaveBeenCalledWith('writer', 'Unexpected permission request'))
  fireEvent.click(screen.getByRole('button', { name: en.governance }))
  expect(screen.getByText(en.governanceEmpty)).toBeDefined()
})

it('submits session evidence with feedback and requests update notifications separately', async () => {
  const actions = fixture()
  fireEvent.change(screen.getByLabelText(en.evidenceRecord), { target: { value: 'record-1' } })
  fireEvent.change(screen.getByLabelText(en.feedbackText), { target: { value: 'Useful result' } })
  fireEvent.click(screen.getByRole('button', { name: en.sendFeedback }))
  await waitFor(() => expect(actions.reviewExecution).toHaveBeenCalledWith('writer', 'record-1', 5, 'Useful result'))
  await waitFor(() => expect(screen.getByRole('button', { name: en.subscribe })).toHaveProperty('disabled', false))
  fireEvent.click(screen.getByRole('button', { name: en.subscribe }))
  await waitFor(() => expect(actions.subscribe).toHaveBeenCalledWith('writer', true))
  expect(actions.confirmInstall).not.toHaveBeenCalled()
})
