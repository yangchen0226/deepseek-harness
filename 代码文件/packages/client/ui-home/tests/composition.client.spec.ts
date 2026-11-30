// @vitest-environment jsdom
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { createClientTest, webApp } from '@deepseek-ai/dsh-client-test-runtime/src/assembly/index.ts'
const it = createClientTest({ roster: webApp })
beforeEach(() => { vi.stubEnv('DSH_CLIENT_VERSION', '0.0.0-test') })
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks() })
it('registers Home in the real Web roster and releases its navigation on unload', async ({ start }) => {
  const c = await start()
  await vi.waitFor(() => expect(c.ctx.slots.entries('sidebar.panellist').map(row => row.options.id)).toContain('home'), 60000)
  await c.unload('@deepseek-ai/dsh-client-ui-home')
  expect(c.ctx.slots.entries('sidebar.panellist').map(row => row.options.id)).not.toContain('home')
}, 120000)
