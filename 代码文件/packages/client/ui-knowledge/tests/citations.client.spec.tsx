// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import type {} from '../src/client/index.ts'
import { CitationTail } from '../src/client/citations.tsx'
import { en, type KnowledgeKey } from '../src/client/locales.ts'

afterEach(cleanup)
const t = ((key: KnowledgeKey) => en[key]) as ComponentProps<typeof CitationTail>['t']
it('shows the exact referenced version and an explicit stale marker', () => {
  const rows = [{ turn: 1, title: 'Travel policy', collectionId: 'company', itemId: 'travel', versionId: 'v1', effectiveAt: null, tier: 'enterprise', stale: false }]
  const useResource = (() => ({ status: 'live', failure: undefined, value: { citation: { stale: true, version: { id: 'v1', content: 'Old travel rule' } }, current: { id: 'v2', content: 'Current travel rule' } } })) as ComponentProps<typeof CitationTail>['useResource']
  render(<CitationTail {...{ t, useResource, turn: { data: { source: () => ({ getSnapshot: () => rows, subscribe: () => () => {} }) } } } as ComponentProps<typeof CitationTail>} />)
  expect(screen.getByRole('region', { name: en.citations })).toBeDefined()
  expect(screen.getByText('Travel policy')).toBeDefined()
  expect(screen.getByText('v1')).toBeDefined()
  expect(screen.getByText(en.staleCitation)).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: en.compareVersions }))
  expect(screen.getByText('Old travel rule')).toBeDefined()
  expect(screen.getByText('Current travel rule')).toBeDefined()
})
it('does not show a citation section on turns without knowledge evidence', () => {
  const { container } = render(<CitationTail {...{ t, turn: { data: { source: () => ({ getSnapshot: () => undefined, subscribe: () => () => {} }) } } } as ComponentProps<typeof CitationTail>} />)
  expect(container.childElementCount).toBe(0)
})

it('publishes citation facts through the real conversation assembler', async () => {
  const { ConversationNodeAssembler } = await import('@deepseek-ai/dsh-client-ui-conversation/client')
  const { SessionSeq } = await import('@deepseek-ai/dsh-session/types')
  const { citationsDefinition } = await import('../src/client/citations.tsx')
  const assembler = new ConversationNodeAssembler({ entries: () => [citationsDefinition], fallbackEntry: () => undefined }, { entries: () => [] })
  assembler.replaceWindow([{ type: 'event', event: { type: 'knowledge/citation', seq: SessionSeq(1), time: 1, data: { turn: 1, title: 'Policy', collectionId: 'company', itemId: 'travel', versionId: 'v1', effectiveAt: null, tier: 'enterprise', stale: false } } }], false)
  expect(() => assembler.flush()).not.toThrow()
})

it('keeps historical citation identity while withholding content after authorization failure', () => {
  const rows = [{ turn: 1, title: 'Travel policy', collectionId: 'company', itemId: 'travel', versionId: 'v1', effectiveAt: null, tier: 'enterprise', stale: false }]
  const useResource = (() => ({ status: 'failed', failure: new RemoteError('gateway/bad-request', 'Citation access denied', {}), value: undefined })) as ComponentProps<typeof CitationTail>['useResource']
  render(<CitationTail {...{ t, useResource, turn: { data: { source: () => ({ getSnapshot: () => rows, subscribe: () => () => {} }) } } } as ComponentProps<typeof CitationTail>} />)
  fireEvent.click(screen.getByRole('button', { name: en.compareVersions }))
  expect(screen.getByText('v1')).toBeDefined()
  expect(screen.getByRole('alert')).toHaveProperty('textContent', en.citationUnavailable)
  expect(screen.queryByText('Old travel rule')).toBeNull()
})

it('explains which authorized collections were checked when retrieval is empty', () => {
  const coverage = { turn: 2, collections: [{ id: 'runbooks', name: 'Runbooks', tier: 'organization' as const }] }
  const useResource = (() => ({ status: 'live', failure: undefined, value: undefined })) as ComponentProps<typeof CitationTail>['useResource']
  render(<CitationTail {...{ t, useResource, turn: { data: { source: (key: string) => ({ getSnapshot: () => key === 'knowledgeSearchCoverage' ? coverage : undefined, subscribe: () => () => {} }) } } } as ComponentProps<typeof CitationTail>} />)
  expect(screen.getByRole('region', { name: en.searchCoverage })).toBeDefined()
  expect(screen.getByText(en.searchCoverageEmpty)).toBeDefined()
  expect(screen.getByText(/Runbooks/)).toBeDefined()
})
