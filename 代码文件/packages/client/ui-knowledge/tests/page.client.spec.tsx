// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type {} from '../src/client/index.ts'
import { KnowledgeCenter } from '../src/client/page.tsx'
import { en, type KnowledgeKey } from '../src/client/locales.ts'

afterEach(cleanup)
const t = ((key: KnowledgeKey) => en[key]) as ComponentProps<typeof KnowledgeCenter>['t']
it('renders health and tiered collections from the resource', () => {
  const useResource = (() => ({ status: 'live', failure: undefined, value: { agents: [], collections: [{ id: 'c', tier: 'personal', name: 'Personal', maintainers: ['owner'], createdAt: 1 }], health: { reachable: true, maintainerless: false, expiredShares: 2 } } })) as ComponentProps<typeof KnowledgeCenter>['useResource']
  // The component consumes these seats; the composition supplies the remaining runtime props.
  const props = { t, useResource } as ComponentProps<typeof KnowledgeCenter>
  render(<KnowledgeCenter {...props} />)
  expect(screen.getByRole('heading', { name: en.title })).toBeDefined()
  expect(screen.getAllByText('Personal').length).toBeGreaterThan(0)
  expect(screen.getByText(`${en.expiredShares}: 2`)).toBeDefined()
})

it('requires a second action for expanded knowledge access and keeps the selection on failure', async () => {
  const { fireEvent, waitFor } = await import('@testing-library/react')
  const { vi } = await import('vitest')
  const previewAgentGrant = vi.fn(async () => ({ added: ['c'], removed: [], confirmation: 'reviewed' }))
  const setAgentGrant = vi.fn(async () => { throw new Error('Grant changed') })
  const useResource = ((address: string) => {
    const protocol = new URL(address).host
    const value = protocol === 'knowledge-agents' ? { agents: [{ id: 'standard', name: 'Standard' }] }
      : protocol === 'knowledge-agent-grant' ? null
        : { collections: [{ id: 'c', tier: 'personal', name: 'Policies', maintainers: ['owner'], createdAt: 1 }], health: { reachable: true, maintainerless: false, expiredShares: 0 } }
    return { status: 'live', value, failure: undefined }
  }) as ComponentProps<typeof KnowledgeCenter>['useResource']
  render(<KnowledgeCenter {...{ t, useResource, previewAgentGrant, setAgentGrant } as ComponentProps<typeof KnowledgeCenter>} />)
  fireEvent.click(screen.getByRole('button', { name: 'Standard' }))
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByRole('button', { name: en.reviewAgentGrant }))
  await screen.findByRole('button', { name: en.confirmAgentGrant })
  expect(setAgentGrant).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: en.confirmAgentGrant }))
  await waitFor(() => expect(setAgentGrant).toHaveBeenCalledWith('standard', ['c'], 'reviewed'))
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', en.operationFailed)
  expect(screen.getByRole('checkbox')).toHaveProperty('checked', true)
})

it('keeps external sharing disabled until an expiry is supplied', async () => {
  const { fireEvent } = await import('@testing-library/react')
  const { vi } = await import('vitest')
  const previewShare = vi.fn(async () => ({ audience: 1, confirmation: 'share-token' }))
  const useResource = ((address: string) => {
    const host = new URL(address).host
    const value = host === 'knowledge-collections' ? { collections: [{ id: 'org', tier: 'organization', name: 'Org', maintainers: ['owner'], createdAt: 1 }], health: { reachable: true, maintainerless: false, expiredShares: 0 } }
      : host === 'knowledge-items' ? { items: [] }
        : host === 'knowledge-governance' ? { proposals: [], shares: [], audits: [], jobs: [] }
          : host === 'knowledge-agents' ? { agents: [] } : host === 'knowledge-referencing-agents' ? { agents: [] } : host === 'knowledge-maintainers' ? { members: [] } : { collections: [] }
    return { status: 'live', value, failure: undefined }
  }) as ComponentProps<typeof KnowledgeCenter>['useResource']
  render(<KnowledgeCenter {...({ t, useResource, previewShare } as ComponentProps<typeof KnowledgeCenter>)} />)
  fireEvent.click(screen.getByRole('button', { name: en.organization }))
  fireEvent.click(screen.getByRole('button', { name: en.open }))
  fireEvent.change(screen.getByLabelText(en.externalTenant), { target: { value: 'tenant-b' } })
  fireEvent.change(screen.getByLabelText(en.externalAudience), { target: { value: 'user-1' } })
  expect(screen.getByRole('button', { name: en.reviewShare })).toHaveProperty('disabled', true)
  fireEvent.change(screen.getByLabelText(en.expiresAt), { target: { value: '2030-01-01T00:00' } })
  expect(screen.getByRole('button', { name: en.reviewShare })).toHaveProperty('disabled', false)
  fireEvent.click(screen.getByRole('button', { name: en.reviewShare }))
  expect(previewShare).toHaveBeenCalled()
})
