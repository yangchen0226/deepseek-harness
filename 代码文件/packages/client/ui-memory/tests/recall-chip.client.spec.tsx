// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { RecallChip } from '../src/client/RecallChip.tsx'
import type { RecallChipProps } from '../src/client/RecallChip.tsx'
import type {} from '../src/client/index.ts'
import type { TurnMemoryState } from '../src/client/turn-memory.ts'
import { memoryItemKey } from '../src/client/item-key.ts'
import { memoryItemKey as hostMemoryItemKey } from '@deepseek-ai/dsh-memory'
import type { WorkspaceId } from '@deepseek-ai/dsh-workspace/types'
import { en, type MemoryKey } from '../src/client/locales.ts'

afterEach(cleanup)

const t = ((key: MemoryKey) => en[key]) as RecallChipProps['t']

/** One recalled item of the shape the projection publishes. */
function item(content: string) {
  return { role: 'user' as const, content, id: content, time: 1, automatic: true }
}

/** A projection state with the recall field the chip reads. */
function state(overrides: Partial<TurnMemoryState>): TurnMemoryState {
  return { turn: 1, lastRecall: null, writes: [], excluded: [], muted: false, ...overrides }
}

/** Render the chip with scripted bindings. */
function renderChip(value: TurnMemoryState | undefined, closed = false) {
  const exclude = vi.fn(() => Promise.resolve(true))
  const setMuted = vi.fn(() => Promise.resolve(true))
  const openPanel = vi.fn()
  const view = render(<RecallChip {...{ t, setMuted, openPanel, exclude, turn: { ...(closed ? { end: {} } : {}), data: { source: () => ({ getSnapshot: () => value, subscribe: () => () => {} }) } } } as RecallChipProps} />)
  return { setMuted, openPanel, exclude, container: view.container }
}

describe('RecallChip', () => {
  it('renders nothing for a session without the memory projection', () => {
    const { container } = renderChip(undefined)
    expect(container.querySelector('[data-recall-state]')).toBeNull()
  })

  it('states that memory is off and offers to turn it on', async () => {
    const { setMuted, container } = renderChip(state({ muted: true }))
    expect(container.querySelector('[data-recall-state="off"]')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: en.recallTurnOn }))
    expect(setMuted).toHaveBeenCalledWith(false)
  })

  it('never renders a degraded recall as an empty result', () => {
    const { container, openPanel } = renderChip(state({
      lastRecall: { question: 'q', mode: 'quick', degraded: true, latencyMs: 12, items: [], trace: [] },
    }))
    expect(container.querySelector('[data-recall-state="degraded"]')).not.toBeNull()
    expect(screen.getByText(en.recallDegraded)).toBeDefined()
    expect(screen.queryByText(en.recallEmpty)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: en.recallInspect }))
    expect(openPanel).toHaveBeenCalled()
  })

  it('distinguishes an empty recall from a degraded one', () => {
    const { container } = renderChip(state({
      lastRecall: { question: 'q', mode: 'quick', degraded: false, latencyMs: 8, items: [], trace: [] },
    }))
    expect(container.querySelector('[data-recall-state="empty"]')).not.toBeNull()
  })

  it('counts recalled items and expands them on demand', () => {
    const { container } = renderChip(state({
      lastRecall: {
        question: 'q', mode: 'quick', degraded: false, latencyMs: 9,
        items: [item('uses pnpm'), item('prefers Chinese'), item('works on dsh'), item('likes terse replies')],
        trace: [],
      },
    }))
    expect(container.querySelector('[data-recall-state="recalled"]')).not.toBeNull()
    expect(screen.getByText(en.recallCount.replace('{count}', '4'))).toBeDefined()
    expect(screen.getByText(en.recallMore.replace('{count}', '1'))).toBeDefined()
    expect(screen.queryByText('uses pnpm')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: en.recallCount.replace('{count}', '4') }))
    expect(screen.getByText('uses pnpm')).toBeDefined()
    expect(screen.getByText('likes terse replies')).toBeDefined()
    expect(screen.queryByText(en.recallMore.replace('{count}', '1'))).toBeNull()
  })

  it('reports the switch state as an accessible expansion control', () => {
    const { container } = renderChip(state({
      lastRecall: { question: 'q', mode: 'quick', degraded: false, latencyMs: 9, items: [item('a')], trace: [] },
    }))
    const summary = container.querySelector('[aria-expanded]')
    expect(summary?.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(summary as Element)
    expect(summary?.getAttribute('aria-expanded')).toBe('true')
  })

  it('offers exclusion only on open turns and binds the original item identity', async () => {
    const value = state({ lastRecall: { question: 'q', mode: 'quick', degraded: false, latencyMs: 1, items: [item('remember this')], trace: [] } })
    const { exclude } = renderChip(value)
    fireEvent.click(screen.getByRole('button', { name: en.recallCount.replace('{count}', '1') }))
    fireEvent.click(screen.getByRole('button', { name: en.exclude }))
    expect(exclude).toHaveBeenCalledWith(1, 'remember this', undefined)
    cleanup()
    renderChip(value, true)
    fireEvent.click(screen.getByRole('button', { name: en.recallCount.replace('{count}', '1') }))
    expect(screen.queryByRole('button', { name: en.exclude })).toBeNull()
  })

  it('states that an accepted write is not stored yet', () => {
    const { container } = renderChip(state({
      writes: [{ seq: 10, queued: true }],
    }))
    expect(container.querySelector('[data-write-state="accepted"]')).not.toBeNull()
    expect(screen.getByText(en.writeAccepted)).toBeDefined()
    expect(screen.getByText(en.writeAcceptedHint)).toBeDefined()
    expect(screen.queryByText(en.writeFailed)).toBeNull()
  })

  it('renders a refused write as an alert, not as accepted', () => {
    const { container } = renderChip(state({
      writes: [{ seq: 11, queued: false }],
    }))
    expect(container.querySelector('[data-write-state="failed"]')).not.toBeNull()
    expect(screen.getByRole('alert').textContent).toContain(en.writeFailed)
    expect(screen.queryByText(en.writeAccepted)).toBeNull()
  })

  it('renders no acceptance line before this turn submitted a write', () => {
    const { container } = renderChip(state({}))
    expect(container.querySelector('[data-write-state]')).toBeNull()
  })
})

it('keeps unknown submission separate from refusal and acceptance', () => {
  const { container } = renderChip(state({ writes: [{ seq: 2, queued: false, outcome: 'unknown' }] }))
  expect(container.querySelector('[data-write-state="unknown"]')).not.toBeNull()
  expect(screen.getByText(en.writeUnknown)).toBeDefined()
  expect(screen.queryByText(en.writeFailed)).toBeNull()
  expect(screen.queryByText(en.writeAccepted)).toBeNull()
})

it('keeps a workspace item selectable after excluding the same provider id globally', () => {
  renderChip(state({ excluded: [memoryItemKey('same', { kind: 'global' })], lastRecall: { question: 'q', mode: 'quick', degraded: false, latencyMs: 0, trace: [], items: [
    { ...item('global'), id: 'same', scope: { kind: 'global' } },
    { ...item('workspace'), id: 'same', scope: { kind: 'workspace', workspaceId: 'workspace' as WorkspaceId } },
  ] } }))
  fireEvent.click(screen.getByRole('button', { name: en.recallCount.replace('{count}', '2') }))
  expect(screen.getAllByText(en.excluded)).toHaveLength(1)
  expect(screen.getAllByRole('button', { name: en.exclude })).toHaveLength(1)
})

it('uses the same scope-qualified wire keys as the Host', () => {
  for (const scope of [undefined, { kind: 'global' as const }, { kind: 'workspace' as const, workspaceId: '项目:global' as WorkspaceId }]) {
    for (const id of ['shared-id', '["global",null,"id"]']) expect(memoryItemKey(id, scope)).toBe(hostMemoryItemKey(id, scope))
  }
})
