// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type {} from '../src/client/index.ts'
import { Home } from '../src/client/page.tsx'
import { en, type HomeKey } from '../src/client/locales.ts'
afterEach(cleanup)
const t = ((key: HomeKey) => en[key]) as ComponentProps<typeof Home>['t']
it('shows review and expired-share warnings and routes to the existing centers', () => {
  const openCenter = vi.fn()
  const useResource = (() => ({ status: 'live', failure: undefined, value: { waiting: [], running: [], recent: [], pendingReports: [{ id: 'r', agentId: 'writer', createdAt: 1, proposals: 2 }], knowledge: [{ tier: 'personal', reachable: true, maintainerless: false, expiredShares: 3 }] } })) as ComponentProps<typeof Home>['useResource']
  render(<Home {...{ t, useResource, openCenter, openSession: vi.fn() } as ComponentProps<typeof Home>} />)
  expect(screen.getByText(en.noRunning)).toBeDefined()
  expect(screen.getByText('writer · 2 proposals')).toBeDefined()
  expect(screen.getByText('Expired shares: 3')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: en.openKnowledge }))
  expect(openCenter).toHaveBeenCalledWith('knowledge')
})
it('reports failed summary reads without claiming empty queues', () => {
  const useResource = (() => ({ status: 'failed', failure: undefined, value: undefined })) as ComponentProps<typeof Home>['useResource']
  render(<Home {...{ t, useResource } as ComponentProps<typeof Home>} />)
  expect(screen.getByRole('alert').textContent).toBe(en.unavailable)
  expect(screen.queryByText(en.noReviews)).toBeNull()
})

it('opens the session that owns pending approvals and questions', () => {
  const openSession = vi.fn()
  const useResource = (() => ({ status: 'live', failure: undefined, value: { waiting: [{ sessionId: 'pending-session', approvals: 2, questions: 1 }], running: [], recent: [], pendingReports: [], knowledge: [] } })) as ComponentProps<typeof Home>['useResource']
  render(<Home {...{ t, useResource, openSession, openCenter: vi.fn() } as ComponentProps<typeof Home>} />)
  expect(screen.getByText('2 approvals · 1 questions')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: en.openSession }))
  expect(openSession).toHaveBeenCalledWith('pending-session')
})
