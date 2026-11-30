// @vitest-environment jsdom
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { createClientTest, webApp } from '@deepseek-ai/dsh-client-test-runtime/src/assembly/index.ts'
const it = createClientTest({ roster: webApp })
beforeEach(() => { vi.stubEnv('DSH_CLIENT_VERSION', '0.0.0-test') })
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks() })
it('registers citations in the real turn tail and removes all contributions on unload', async ({ start }) => {
  const client = await start()
  await vi.waitFor(() => {
    expect(client.ctx.slots.entries('conversation.chat.turnTail').map(entry => entry.options.id)).toContain('knowledge-citations')
    expect(client.ctx.uiConversation.events.entries().map(definition => definition.kind)).toContain('knowledgeCitations')
  }, 60_000)
  await client.unload('@deepseek-ai/dsh-client-ui-knowledge')
  expect(client.ctx.slots.entries('conversation.chat.turnTail').map(entry => entry.options.id)).not.toContain('knowledge-citations')
  expect(client.ctx.uiConversation.events.entries().map(definition => definition.kind)).not.toContain('knowledgeCitations')
}, 120_000)
