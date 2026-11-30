import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it, onTestFailed } from 'vitest'
import { SessionId } from '@deepseek-ai/dsh-session'
import { ApprovalRequestId } from '@deepseek-ai/dsh-user-approval/types'
import { launchWebScaffold, type WebScaffold } from './scaffold.ts'
import { newEnglishPage, saveFailureShot } from './support.ts'

describe('agent center execution timeline', () => {
  let scaffold: WebScaffold
  let browser: Awaited<ReturnType<typeof chromium.launch>>
  let page: Awaited<ReturnType<typeof browser.newPage>>

  beforeAll(async () => {
    scaffold = await launchWebScaffold({ developerTools: false })
    const session = scaffold.ctx.sessions.create(SessionId('timeline-browser'), { meta: { agentPreset: 'standard' } })
    const append = (input: string, data: unknown) => {
      const event = session.append(input as never, data as never)
      scaffold.ctx.emit('session/event', session, event)
    }
    append('turn/start', { turn: 1 })
    append('step/start', { turn: 1, step: 1 })
    append('approval/asked', { id: ApprovalRequestId('browser-approval'), toolName: 'write_file', reason: 'Needs approval' })
    append('approval/decided', { id: ApprovalRequestId('browser-approval'), outcome: 'rejected' })
    append('deliverables/presented', { turn: 1, callId: 'delivery' as never, files: [{ path: '/workspace/report.md', description: 'Reviewed report' }] })
    append('step/end', { turn: 1, step: 1 })
    append('turn/end', { turn: 1, reason: { kind: 'completed' } })
    await scaffold.ctx.sessions.flush(session)
    for (let attempt = 0; attempt < 20 && (await scaffold.ctx.executionRecords.list({})).records.length !== 1; attempt++) await new Promise(resolve => setTimeout(resolve, 25))
    expect((await scaffold.ctx.executionRecords.list({})).records).toHaveLength(1)
    browser = await chromium.launch()
    page = await newEnglishPage(browser)
    await page.goto(scaffold.authenticatedUrl, { waitUntil: 'load' })
  })

  afterAll(async () => {
    try { await browser?.close() } finally { await scaffold?.close() }
  })

  it('shows persisted steps, approvals and deliverables at desktop and mobile widths', async () => {
    onTestFailed(() => saveFailureShot(page, 'agent-center-timeline'))
    const navigation = page.getByRole('navigation', { name: 'Global panels' })
    await navigation.getByRole('button', { name: 'Agent center', exact: true }).click()
    await page.getByRole('heading', { name: 'Agent center', exact: true }).waitFor()
    await page.getByRole('button', { name: 'View details', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Execution details' })
    await page.waitForFunction(() => document.querySelector('[role="dialog"]')?.textContent?.includes('Step timeline') === true, undefined, { timeout: 15_000 })
    const dialogText = await dialog.innerText()
    expect(dialogText).toContain('Step timeline')
    expect(dialogText).toContain('write_file')
    expect(dialogText).toContain('Needs approval')
    expect(dialogText).toContain('/workspace/report.md')
    await page.setViewportSize({ width: 390, height: 844 })
    expect(await dialog.isVisible()).toBe(true)
    const box = await dialog.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.x + box!.width).toBeLessThanOrEqual(390)
  })
})
