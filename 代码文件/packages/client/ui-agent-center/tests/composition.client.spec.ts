// @vitest-environment jsdom
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { createClientTest, webApp } from '@deepseek-ai/dsh-client-test-runtime/src/assembly/index.ts'
const it = createClientTest({ roster: webApp })
beforeEach(() => { vi.stubEnv('DSH_CLIENT_VERSION', '0.0.0-test') })
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks() })
it('mounts execution browsing in the real Web profile', async ({ start }) => {
  const client = await start()
  await vi.waitFor(() => {
    expect(client.ctx.slots.entries('main').map(entry => entry.options.key)).toContain('agent-center')
    expect(client.ctx.slots.entries('sidebar.panellist').map(entry => entry.options.id)).toContain('agent-center')
  }, 60_000)
  await client.unload('@deepseek-ai/dsh-client-ui-agent-center')
  expect(client.ctx.slots.entries('main').map(entry => entry.options.key)).not.toContain('agent-center')
  expect(client.ctx.slots.entries('sidebar.panellist').map(entry => entry.options.id)).not.toContain('agent-center')
}, 120_000)
