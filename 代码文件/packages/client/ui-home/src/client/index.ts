/** Owner dashboard registration; conversation subscriptions remain owned by their existing panel. */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-api-remotes/client'
import type {} from '@deepseek-ai/dsh-client-resources/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type { ConsumerHomeSummary } from '@deepseek-ai/dsh-api-agent-center-controller/types'
import type { MainPanelId } from '@deepseek-ai/dsh-client-ui-layout/client'
import { Home, NavigationIcon } from './page.tsx'
import { en, zh, type HomeKey } from './locales.ts'
declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap { consumerHome: HomeKey }
  interface ResourceProtocolMap { 'consumer-home': ConsumerHomeSummary }
}
/** Required browser services. */
export const inject = ['slots', 'locale', 'resources', 'remote', 'remote.home', 'layout', 'uiWorkspace']
/** Register the dashboard, data source and optional home URL.
 * @param ctx - Browser plugin context.
 */
export function apply(ctx: Context): void {
  const home = ctx.remote.home
  const layout = ctx.layout
  const workspace = ctx.uiWorkspace
  const t = ctx.locale.bind('consumerHome')
  ctx.effect(() => ctx.locale.register('consumerHome', { zh, en }))
  ctx.effect(() => ctx.resources.register<'consumer-home'>({ protocol: 'consumer-home', async *open() { yield await home.summary() } }))
  ctx.effect(() => ctx.slots.inject('main', () => {
    const dispose = ctx.slots.register({ name: 'main', key: 'home', locale: 'consumerHome', inject: () => ({
      openSession: workspace.openSession.bind(workspace), openCenter: (id: 'agent-center' | 'knowledge') => layout.selectPanel(id as MainPanelId),
    }) }, Home)
    const changed = () => { if (location.hash === '#/home') layout.selectPanel('home' as MainPanelId) }
    window.addEventListener('hashchange', changed)
    changed()
    return () => { window.removeEventListener('hashchange', changed); dispose() }
  }))
  ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: 'home', locale: 'consumerHome', order: 5, label: () => t('title') }, NavigationIcon)))

}
