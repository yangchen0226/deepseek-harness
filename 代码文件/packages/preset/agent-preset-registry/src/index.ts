/** Declarative Agent capability sets, activation and session binding. */
import type { ProjectionHandle } from '@deepseek-ai/dsh-session-projection'
import { createHash } from 'node:crypto'
import type { Domain } from '@deepseek-ai/dsh-storage-domain'
import { presetRevisionDomain, type PresetPolicy, type PresetRevision, type PresetRevisionState, type PresetFork } from './revisions.ts'
import { Context, Service } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { bindScopeParent, createScope, scopeOf, scopeParentOf, type Scope, type ScopeKey, type ScopeParentBinding } from '@deepseek-ai/dsh-scope'
import { entryListSchema } from '@deepseek-ai/cordis-plugin-include'
import { dump, load } from 'js-yaml'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { Session } from '@deepseek-ai/dsh-session'
// Type-only: the optional `settings` service this registry keeps off the generated pages.
import type {} from '@deepseek-ai/dsh-settings'
import type {} from '@deepseek-ai/dsh-tools'
import type { AgentPresetDocument, AgentPresetRoster } from './types.ts'
import { entryListProblem, type PresetDefinition } from './definition.ts'
import type { AgentPreset, Config } from './preset.ts'
import { agentPresetProjectionDefinition } from './session.ts'
import { auditRows, leakedServices, mountPreset, serviceForMount, type PresetMount } from './mount.ts'
import { activeCompositionModules, definitionComposition, mountedCompositionRows, type AgentPresetComposition, type AgentPresetInspection } from './composition-inventory.ts'

/**
 * Configuration fields whose values are credentials. Preset declarations are
 * allowed to carry these values so the running provider can use them, but a
 * declaration reader is a configuration surface and must never return them.
 * The names are exact so references such as `apiKeyEnv` remain readable.
 */
const SECRET_CONFIG_FIELD = /^(?:api[-_]?key|secret|password|token|private[-_]?key|access[-_]?token|refresh[-_]?token|authorization)$/iu

/** Whether a config key carries a value rather than a credential reference. */
function isSecretConfigurationField(key: string): boolean {
  const normalized = key.replaceAll(/[-_]/gu, '').toLowerCase()
  // `apiKeyEnv`, `tokenRef`, and their spelling variants identify a lookup,
  // not the value returned by that lookup, so keep those declarations useful
  // in the read-only viewer.
  if (normalized.endsWith('env') || normalized.endsWith('ref') || normalized.endsWith('reference')) return false
  return SECRET_CONFIG_FIELD.test(key)
    || normalized === 'key'
    || normalized.endsWith('apikey')
    || normalized.endsWith('credential')
    || normalized.endsWith('credentials')
    || normalized.endsWith('secret')
    || normalized.endsWith('password')
    || normalized.endsWith('token')
    || normalized.endsWith('privatekey')
}

/**
 * Copy a preset value while replacing credential fields with a fixed marker.
 *
 * This runs before YAML serialization rather than after it: values containing
 * YAML punctuation, aliases, or multiline text therefore cannot bypass the
 * redaction by changing their serialized representation.
 * @param value - Value from a declared preset.
 * @returns A detached value safe to serialize for configuration readers.
 */
function redactConfiguration(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactConfiguration)
  if (value === null || typeof value !== 'object') return value
  const result: Record<string, unknown> = {}
  for (const [key, child] of Object.entries(value)) {
    result[key] = isSecretConfigurationField(key) ? '[redacted]' : redactConfiguration(child)
  }
  return result
}

export { agentPresetProjectionDefinition } from './session.ts'
export { entryListProblem, type PresetDefinition } from './definition.ts'
export { auditRows, leakedServices, type PresetMount, type RowAudit } from './mount.ts'
export type { AgentPresetInspection } from './composition-inventory.ts'
export type { AgentPreset, Config } from './preset.ts'
export type { PresetPolicy, PresetRevision } from './revisions.ts'

declare module '@deepseek-ai/cordis' {
  interface Context {
    agentPresets: AgentPresetRegistry
  }
}

interface Generation {
  versionId: string | null
  scope: Scope
  key: ScopeKey
  mount: PresetMount
  users: number
  retired: boolean
}
interface Definition {
  config: PresetDefinition
  context: Context
  ready: Promise<void>
  generation?: Generation
  /** Mount failure; unset while a tree is mounted, whose rows {@link AgentPresetRegistry.diagnostic} re-audits on read. */
  broken?: string
  policies?: readonly PresetPolicy[] | undefined
}
interface Binding {
  parent: ScopeParentBinding
  generation: Generation
}

/** Registry of YAML-declared presets and the revisions live Agents retain. */
export class AgentPresetRegistry extends TypertRemoteService {
  static inject = ['loader', 'sessionProjections', 'agents']
  static Config = z.object({
    default: z.string().required(),
    selectedDefault: z.string().volatile(),
  })
  private agentPresetProjectionHandle!: ProjectionHandle<string | null>
  private readonly owner: Context
  private readonly definitions = new Map<string, Definition>()
  private readonly generations = new Map<ScopeKey, Generation>()
  private readonly bindings = new WeakMap<ScopeKey, Binding>()
  private readonly switches = new Map<string, Promise<unknown>>()
  private revisionDomain?: Domain<typeof presetRevisionDomain>
  private readonly revisionsPending = new Map<string, Promise<unknown>>()
  private readonly forksPending = new Map<string, Promise<string>>()
  private closing = false

  constructor(ctx: Context, public config: Config) {
    super(ctx, 'agentPresets')
    this.owner = ctx
  }

  protected async [Service.init](): Promise<void> {
    const ctx = this.owner
    const storage = ctx.get('storageDomain')
    if (storage !== undefined) this.revisionDomain = await storage.open(presetRevisionDomain)
    ctx.effect(() => async () => {
      this.closing = true
      await Promise.allSettled([...this.revisionsPending.values(), ...this.forksPending.values()])
      await this.revisionDomain?.close()
    })
    this.agentPresetProjectionHandle = await ctx.sessionProjections.register(agentPresetProjectionDefinition)
    ctx.inject(['settings'], (child) => { child.effect(() => child.settings.configure({ auto: false }, ctx.fiber)) })
    ctx.on('session/event', (session, event) => {
      if (event.type === 'agent-preset/selected') ctx.emit('agent-preset/selected', session.id, event.data.agentPreset)
    })
    for (const [, fork] of this.revisionDomain?.table('forks').entries() ?? []) {
      const dispose = await this.register(this.forkDefinition(fork))
      ctx.effect(() => dispose)
    }
  }

  /** Default preset for a subsequently created session. */
  get defaultId(): string { return this.config.selectedDefault.get() ?? this.config.default }

  /**
   * Read the preset recorded for a Session, including selections no longer in the roster.
   * @param session - Session whose committed preset selection is read.
   * @returns the recorded preset, or null when none was selected.
   */
  presetForSession(session: Session): string | null {
    return this.agentPresetProjectionHandle.stateOf(session)
  }

  /** Register and eagerly load a definition; activation failure remains visible in the roster.
   * @param definition Parsed configuration supplied by the declaring plugin.
   * @returns Definition disposer after activation or its diagnostic settles; the declaring plugin owns it.
   */
  async register(definition: PresetDefinition): Promise<() => Promise<void>> {
    const context = this.ctx
    if (!definition.id.trim()) throw new Error('Preset id must not be empty')
    if (this.definitions.has(definition.id)) throw new Error(`Duplicate agent preset: ${definition.id}`)
    const record: Definition = { config: definition, context, ready: Promise.resolve(), policies: this.revisionDomain?.table('forks').get(definition.id)?.policies }
    const saved = this.revisionDomain?.table('presets').get(definition.id)
    if (saved !== undefined) {
      if (saved.declarationHash !== this.declarationHash(definition)) throw new Error(`Preset ${definition.id} declaration changed; its saved revisions require explicit migration`)
      const active = saved.revisions.find(revision => revision.id === saved.active)
      if (active === undefined) throw new Error(`Preset ${definition.id} active revision is missing`)
      record.config = { ...definition, versionId: active.id }
      record.policies = active.policies
    }
    this.definitions.set(definition.id, record)
    let disposed = false
    const unregister = async (): Promise<void> => {
      if (disposed) return
      disposed = true
      await this.revisionsPending.get(definition.id)?.catch(() => undefined)
      this.definitions.delete(definition.id)
      await record.ready
      if (record.generation !== undefined) {
        record.generation.retired = true
        await this.collect(record.generation)
      }
    }
    record.ready = this.activate(record)
    await record.ready
    return unregister
  }

  private async activate(record: Definition): Promise<void> {
    const key = {}
    const scope = createScope(this.owner, key)
    try {
      const problem = entryListProblem(record.config.plugins)
      if (problem !== undefined) throw new Error(problem)
      const context = scope.ctx.extend({ baseUrl: record.context.baseUrl })
      const mount = await mountPreset(context, record.config.id, record.config.plugins)
      if (record.policies !== undefined && record.policies.length > 0) {
        const prompt = context.get('systemPrompt')
        if (prompt === undefined) throw new Error('Preset revisions require systemPrompt')
        context.effect(() => prompt.section({ name: 'preset:approved-behavior',
          order: prompt.getSectionOrder('DEPLOYMENT_PERSONA_SUFFIX'), interpolate: false,
          text: record.policies!.map(policy => `[${policy.target}]\n${policy.text}`).join('\n\n'),
        }))
      }
      const generation: Generation = { versionId: record.config.versionId ?? null, scope, key, mount, users: 0, retired: false }
      context.effect(() => {
        this.generations.set(key, generation)
        return () => { this.generations.delete(key) }
      }, 'agent-preset.mount')
      record.generation = generation
    } catch (error) {
      record.broken = (error as Error).message
      this.owner.logger.warn(`agent preset ${record.config.id}: ${record.broken}`)
      await scope.dispose()
    }
  }

  private declarationHash(definition: PresetDefinition): string {
    return createHash('sha256').update(dump(definition.plugins, { schema: entryListSchema, noRefs: true })).digest('hex')
  }

  private forkDefinition(fork: PresetFork): PresetDefinition {
    const plugins = load(fork.pluginsYaml, { schema: entryListSchema })
    const problem = entryListProblem(plugins)
    if (problem !== undefined) throw new Error(problem)
    return { id: fork.id, name: fork.name, description: fork.description, versionId: fork.versionId, plugins: plugins as PresetDefinition['plugins'] }
  }

  /** Read the memory grants of an installed private preset without inheriting publisher account settings.
   * @param id - Composed or persisted preset identity.
   * @returns Pinned grants; older installed copies default to no access, declarations return undefined.
   */
  memoryGrants(id: string): import('./types.ts').PresetMemoryGrants | undefined {
    const fork = this.revisionDomain?.table('forks').get(id)
    return fork === undefined ? undefined : fork.memoryGrants ?? { read: [], write: [], automaticWrite: false }
  }
  /** Inspect effective tools without exposing configuration or publishing a snapshot.
   * @param id - Installed preset identity.
   * @returns Tool names resolved in the preset scope.
   */
  async capabilityTools(id: string): Promise<readonly string[]> {
    const record = this.definitions.get(id)
    if (record === undefined) throw new Error(`Unknown preset: ${id}`)
    const problem = await this.diagnostic(record)
    if (problem !== undefined) throw new Error(problem)
    const tools = this.ctx.get('tools')
    if (tools === undefined || record.generation === undefined) throw new Error('Preset tools are unavailable')
    return tools.schemas(record.generation.key).map(tool => tool.name)
  }

  /** Pin a declared composition for publication; credential values cannot be copied.
   * @param sourceId - Existing preset identity.
   * @returns Serialized composition and effective tool names for the publication audit.
   */
  async publicationSnapshot(sourceId: string): Promise<{ pluginsYaml: string; tools: readonly string[]; policies: readonly PresetPolicy[] }> {
    const record = this.definitions.get(sourceId)
    if (record === undefined) throw new Error(`Unknown preset: ${sourceId}`)
    const problem = await this.diagnostic(record)
    if (problem !== undefined) throw new Error(problem)
    if (JSON.stringify(redactConfiguration(record.config.plugins)) !== JSON.stringify(record.config.plugins)) throw new Error('Preset contains credential values; use credential references before publishing')
    const tools = this.ctx.get('tools')
    if (tools === undefined || record.generation === undefined) throw new Error('Preset tools are unavailable')
    return { policies: structuredClone(record.policies ?? []), pluginsYaml: dump(record.config.plugins, { schema: entryListSchema, noRefs: true }), tools: tools.schemas(record.generation.key).map(tool => tool.name) }
  }

  /** Persist and mount a private pinned copy; catalog removal cannot revoke this copy.
   * @param fork - Reviewed immutable snapshot, with a private preset identity.
   * @returns The mounted private preset identity.
   */
  installFork(fork: PresetFork): Promise<string> {
    if (this.closing) return Promise.reject(new Error('Preset registry is closing'))
    const pending = (this.forksPending.get(fork.id) ?? Promise.resolve()).catch(() => undefined).then(() => this.mountFork(fork))
    this.forksPending.set(fork.id, pending)
    void pending.finally(() => { if (this.forksPending.get(fork.id) === pending) this.forksPending.delete(fork.id) }).catch(() => undefined)
    return pending
  }

  private async mountFork(fork: PresetFork): Promise<string> {
    const table = this.revisionDomain?.table('forks')
    if (table === undefined) throw new Error('Durable preset storage is unavailable')
    const existing = table.get(fork.id)
    if (existing !== undefined) {
      if (JSON.stringify(existing) !== JSON.stringify(fork)) throw new Error('Installed preset identity belongs to another snapshot')
      return fork.id
    }
    const definition = this.forkDefinition(fork)
    const dispose = await this.register(definition)
    try {
      const record = this.definitions.get(fork.id)!
      if (fork.policies !== undefined && fork.policies.length > 0) {
        const previous = record.generation
        record.policies = fork.policies
        await this.activate(record)
        if (previous !== undefined) { previous.retired = true; await this.collect(previous) }
      }
      const problem = await this.diagnostic(record)
      if (problem !== undefined) throw new Error(problem)
      await table.put(fork.id, fork)
    } catch (error) { await dispose(); throw error }
    this.owner.effect(() => dispose)
    return fork.id
  }

  /** Read durable revision history without exposing plugin configuration or credentials.
   * @param id - Declared preset identity.
   * @returns Active pointer and immutable behavior snapshots, or null before the first revision.
   */
  revisionHistory(id: string): PresetRevisionState | null {
    const state = this.revisionDomain?.table('presets').get(id)
    return state === undefined ? null : structuredClone(state)
  }

  /** Read the version future Agents will bind, including an unmodified declaration.
   * @param id - Declared preset identity.
   * @returns Current version identity, or null when the preset is absent.
   */
  currentVersion(id: string): string | null {
    const record = this.definitions.get(id)
    return record === undefined ? null : record.config.versionId ?? 'base'
  }

  /** Validate and persist a behavior revision before publishing it to new Agents.
   * @param id - Existing preset identity.
   * @param revision - Approved replacement policies and expected parent version.
   * @returns Installed revision; existing Agents retain their original generation.
   */
  installRevision(id: string, revision: PresetRevision): Promise<PresetRevision> {
    return this.changeRevision(id, state => {
      if (revision.previous !== state.active) throw new Error('Preset revision changed; review against the current version')
      if (!revision.id.trim() || !revision.approvedBy.trim() || state.revisions.some(row => row.id === revision.id)) throw new Error('Preset revision identity or approver is invalid')
      return { ...state, active: revision.id, revisions: [...state.revisions, structuredClone(revision)] }
    })
  }

  /** Restore retained behavior for future Agents, preserving every live generation.
   * @param id - Preset identity.
   * @param versionId - Retained revision, including the initial base version.
   * @returns The restored revision.
   */
  activateRevision(id: string, versionId: string): Promise<PresetRevision> {
    return this.changeRevision(id, state => ({ ...state, active: versionId }))
  }

  private changeRevision(id: string, update: (state: PresetRevisionState) => PresetRevisionState): Promise<PresetRevision> {
    if (this.closing) return Promise.reject(new Error('Preset registry is closing'))
    const pending = (this.revisionsPending.get(id) ?? Promise.resolve()).catch(() => undefined).then(async () => {
      const table = this.revisionDomain?.table('presets')
      if (table === undefined) throw new Error('Durable preset storage is unavailable')
      const record = this.definitions.get(id)
      if (record === undefined) throw new Error(`Unknown preset: ${id}`)
      await record.ready
      const initial = record.config.versionId ?? 'base'
      const state = table.get(id) ?? { declarationHash: this.declarationHash(record.config), active: initial, revisions: [
        { id: initial, previous: null, createdAt: Date.now(), approvedBy: 'declaration', policies: record.policies ?? [] },
      ] }
      const next = update(state)
      const revision = next.revisions.find(row => row.id === next.active)
      if (revision === undefined) throw new Error(`Unknown preset revision: ${next.active}`)
      const candidate: Definition = { context: record.context, config: { ...record.config, versionId: revision.id }, policies: revision.policies, ready: Promise.resolve() }
      candidate.ready = this.activate(candidate)
      await candidate.ready
      const broken = await this.diagnostic(candidate)
      const generation = candidate.generation
      try {
        if (broken !== undefined || generation === undefined) throw new Error(broken ?? 'Preset revision failed to mount')
        if (revision.policies.length > 0) {
          const assembly = await generation.scope.ctx.get('systemPrompt')!.assemble({ scope: generation.key })
          if (!assembly.sections.some(section => section.name === 'preset:approved-behavior')) throw new Error('This preset owns a complete prompt and does not accept behavior overlays')
        }
        await table.put(id, next)
      } catch (error) {
        if (generation !== undefined) { generation.retired = true; await this.collect(generation) }
        throw error
      }
      const previous = record.generation
      record.config = candidate.config
      record.policies = revision.policies
      record.generation = generation
      delete record.broken
      if (previous !== undefined) {
        previous.retired = true
        // A committed version remains successful even if an old plugin's cleanup fails.
        try { await this.collect(previous) } catch (error) { this.owner.logger.error(error) }
      }
      return structuredClone(revision)
    })
    this.revisionsPending.set(id, pending)
    void pending.finally(() => { if (this.revisionsPending.get(id) === pending) this.revisionsPending.delete(id) }).catch(() => undefined)
    return pending
  }

  /**
   * Current activation diagnostic of a definition.
   *
   * A mount failure is final. A mounted tree is re-audited on every read: a
   * row waiting for a Host service activates by itself once that provider
   * finishes, so the audit waits for the Host Loader tree to settle before
   * reporting the row as unusable. Callers therefore must not run inside a
   * Host row's own activation, which the settlement would wait on.
   * @param record - the definition to audit.
   * @returns one line per unusable row, or undefined when the definition is usable.
   */
  private async diagnostic(record: Definition): Promise<string | undefined> {
    await record.ready
    if (record.generation === undefined) return record.broken
    const tree = record.generation.mount.tree
    let audit = await auditRows(tree)
    if (audit.pending.length > 0) {
      await this.owner.loader.await()
      audit = await auditRows(tree)
    }
    const lines = [...audit.failed, ...audit.pending]
    return lines.length === 0 ? undefined : lines.join('\n')
  }

  private async collect(generation: Generation): Promise<void> {
    if (!generation.retired || generation.users !== 0) return
    this.generations.delete(generation.key)
    await generation.scope.dispose()
  }

  private generationFor(ctx: Context): Generation | undefined {
    const key = scopeOf(ctx)
    const parent = key === undefined ? undefined : scopeParentOf(key)
    return parent === undefined ? undefined : this.generations.get(parent)
  }

  /** Read the durable version actually bound to a live Agent.
   * @param ctx - Agent scope whose retained generation is inspected.
   * @returns Installed version, or null for unversioned declarations.
   */
  versionFor(ctx: Context): string | null {
    return this.generationFor(ctx)?.versionId ?? null
  }

  /** Inspect retained revisions, or the exact revision an Agent joined.
   * @param ctx - optional Agent context; omission includes all retained revisions.
   * @returns detached module references and isolation diagnostics; no match returns an empty list.
   */
  inspectCompositions(ctx?: Context): AgentPresetInspection[] {
    const joined = ctx === undefined ? undefined : this.generationFor(ctx)
    const generations = ctx === undefined ? [...this.generations.values()] : joined === undefined ? [] : [joined]
    return generations.map(({ mount }) => ({
      id: mount.presetId,
      modules: activeCompositionModules(mount.tree),
      leakedServices: leakedServices(this.owner, mount.fiber),
    }))
  }

  /** Read every declared preset, including activation failures.
   * @returns Display metadata and loading diagnostics.
   */
  async list(): Promise<AgentPreset[]> {
    const rows = await Promise.all([...this.definitions.values()].map(async (record) => {
      const broken = await this.diagnostic(record)
      return {
        id: record.config.id,
        ...(record.config.name === undefined ? {} : { name: record.config.name }),
        ...(record.config.description === undefined ? {} : { description: record.config.description }),
        ...(record.config.order === undefined ? {} : { order: record.config.order }),
        ...(broken === undefined ? {} : { broken }),
      }
    }))
    return rows.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.id.localeCompare(b.id))
  }

  /** Read the selection roster.
   * @returns Current presets, each marked when it is the default.
   */
  @Remote('list')
  async remoteExportList(): Promise<AgentPresetRoster> {
    const defaultId = this.defaultId
    return { presets: (await this.list()).map(row => ({ ...row, isDefault: row.id === defaultId })) }
  }

  /** Resolve an identity without starting an Agent.
   * @param id Explicit preset or the current default.
   * @returns Current metadata, including failure when activation failed.
   */
  async resolve(id?: string): Promise<AgentPreset> {
    const wanted = id ?? this.defaultId
    const record = this.definitions.get(wanted)
    if (record === undefined) throw new RemoteError('agent-preset/not-found', `Unknown agent preset: ${wanted}`,
      { agentPreset: wanted, available: [...this.definitions.keys()] })
    const broken = await this.diagnostic(record)
    return { id: wanted, ...(broken === undefined ? {} : { broken }) }
  }

  /** Read one declaration's child plugin list as YAML, for viewing only.
   * @param agentPreset Preset identity.
   * @returns The declared composition beside its published metadata.
   */
  @Remote('read')
  readDocument(agentPreset: string): Promise<AgentPresetDocument> {
    const record = this.definitions.get(agentPreset)
    if (record === undefined) {
      return Promise.reject(new RemoteError('agent-preset/not-found', `Unknown agent preset: ${agentPreset}`,
        { agentPreset, available: [...this.definitions.keys()] }))
    }
    const { id, name, description, plugins } = record.config
    // The Loader's own dialect, so `!!js` conditions read as declared rather than as expression objects.
    const content = dump(redactConfiguration(plugins), { schema: entryListSchema, noRefs: true, lineWidth: -1 })
    return Promise.resolve({
      agentPreset: id, content, ...(name === undefined ? {} : { name }), ...(description === undefined ? {} : { description }),
    })
  }

  private async retain(id?: string): Promise<Generation> {
    const wanted = id ?? this.defaultId
    while (true) {
      const record = this.definitions.get(wanted)
      if (record === undefined) throw new RemoteError('agent-preset/not-found', `Unknown agent preset: ${wanted}`,
        { agentPreset: wanted, available: [...this.definitions.keys()] })
      const broken = await this.diagnostic(record)
      if (this.definitions.get(wanted) !== record) continue
      const generation = record.generation
      if (broken !== undefined || generation === undefined) {
        const reason = broken as string
        throw new RemoteError('agent-preset/invalid', reason, { agentPreset: wanted, reason })
      }
      generation.users++
      return generation
    }
  }

  private async bind(ctx: Context, generation: Generation): Promise<void> {
    const key = scopeOf(ctx)
    if (key === undefined) throw new Error('Agent preset binding requires a scoped context')
    const binding = this.bindings.get(key)
    if (binding?.generation === generation) return
    if (binding !== undefined) {
      binding.parent.rebind(generation.key)
      const old = binding.generation
      generation.users++
      binding.generation = generation
      old.users--
      await this.collect(old)
    } else this.join(ctx, key, generation)
  }

  private join(ctx: Context, key: ScopeKey, generation: Generation): void {
    const binding = { parent: bindScopeParent(key, generation.key), generation }
    generation.users++
    this.bindings.set(key, binding)
    ctx.effect(() => async () => {
      this.bindings.delete(key)
      binding.generation.users--
      await this.collect(binding.generation)
    }, 'agent-preset.binding')
  }

  /** Bind an unpublished Agent to the current preset revision.
   * @param ctx Agent context from its setup callback.
   * @param id Requested preset, or the default.
   * @returns Bound preset identity.
   */
  async mount(ctx: Context, id?: string): Promise<AgentPreset> {
    const generation = await this.retain(id)
    try {
      await this.bind(ctx, generation)
      return { id: generation.mount.presetId }
    } finally {
      generation.users--
      await this.collect(generation)
    }
  }

  /** Join a child to the exact revision retained by its parent.
   * @param ctx Child Agent context.
   * @param parent Parent Agent context.
   * @returns Inherited preset id, or undefined in a preset-free composition.
   */
  composeFrom(ctx: Context, parent: Context): string | undefined {
    const generation = this.generationFor(parent)
    if (generation === undefined) {
      if (parent.get('agentPresets')?.composedPreset(parent) !== undefined) {
        throw new Error('Parent preset revision is unavailable')
      }
      return undefined
    }
    // A child has no existing binding, so this path has no asynchronous cleanup.
    const key = scopeOf(ctx)
    if (key === undefined) throw new Error('Child preset binding requires a scope')
    if (this.bindings.has(key)) throw new Error('Child already joined a preset')
    this.join(ctx, key, generation)
    return generation.mount.presetId
  }

  /** Read the preset a live Agent uses.
   * @param ctx Agent context.
   * @returns Its preset id, if bound.
   */
  composedPreset(ctx: Context): string | undefined { return this.generationFor(ctx)?.mount.presetId }

  /** Read a service supplied inside an Agent's isolated preset group.
   * @param agent Agent whose composition is queried.
   * @param name Cordis service name.
   * @returns The service, or undefined.
   */
  serviceFor<K extends string & keyof Context>(agent: { ctx: Context }, name: K): Context[K] | undefined {
    const mount = this.generationFor(agent.ctx)?.mount
    return mount === undefined ? undefined : serviceForMount(this.owner, mount, name)
  }

  /** Rebind a blank Agent; the caller owns the blank-session check.
   * @param ctx Agent context.
   * @param id Requested preset.
   * @returns The bound identity.
   */
  async recompose(ctx: Context, id: string): Promise<AgentPreset> {
    const preset = await this.mount(ctx, id)
    try { this.owner.emit('tools/change') }
    catch (error) { this.owner.logger.warn(`Preset tools observer: ${String(error)}`) }
    return preset
  }

  /** Select a preset before a session starts its first turn. A Session whose
   * log records the preset and whose Agent runs its current revision keeps its
   * composition; nothing is logged or announced.
   * @param agent Target Agent.
   * @param agentPreset Requested identity.
   * @returns Committed preset identity.
   */
  @Remote('select')
  async select(agent: Agent, agentPreset: string): Promise<string> {
    const turn = (this.switches.get(agent.id) ?? Promise.resolve()).then(async () => {
      const boundary = this.owner.agents.turnBoundaryOf(agent.session)
      if (boundary.openTurnStartSeq !== null || boundary.lastTurn > 0) {
        throw new RemoteError('agent-preset/locked', 'This session has already started', { sessionId: agent.id, agentPreset })
      }
      const current = this.definitions.get(agentPreset)?.generation
      if (current !== undefined && this.generationFor(agent.ctx) === current
        && this.agentPresetProjectionHandle.stateOf(agent.session) === agentPreset) return agentPreset
      const preset = await this.recompose(agent.ctx, agentPreset)
      agent.session.append('agent-preset/selected', { agentPreset: preset.id })
      return preset.id
    })
    const guard = turn.catch(() => undefined)
    this.switches.set(agent.id, guard)
    try { return await turn } finally {
      if (this.switches.get(agent.id) === guard) this.switches.delete(agent.id)
    }
  }

  /** Read current registrations for cold transcript presentation.
   * @param id Preset identity or the default.
   * @returns A revision lease; dispose it after the scoped read completes.
   */
  async acquireScope(id?: string): Promise<{ key: ScopeKey } & AsyncDisposable> {
    const generation = await this.retain(id)
    let disposed = false
    return { key: generation.key, [Symbol.asyncDispose]: async () => {
      if (disposed) return
      disposed = true
      generation.users--
      await this.collect(generation)
    } }
  }

  /** Read plugin rows without creating an Agent.
   * @returns Current declaration metadata and activation states.
   */
  compositionInventory(): Promise<AgentPresetComposition[]> {
    return Promise.all([...this.definitions.values()].map(async (record) => {
      const { id, name, description } = record.config
      const broken = await this.diagnostic(record)
      const read = definitionComposition(record.config.plugins, () => { throw new Error('Inactive definition') })
      return { id, ...(name === undefined ? {} : { name }), ...(description === undefined ? {} : { description }),
        isDefault: id === this.defaultId,
        ...(broken === undefined ? {} : { broken }),
        rows: record.generation === undefined ? ('rows' in read ? read.rows : []) : mountedCompositionRows(record.generation.mount.tree) }
    }))
  }
}
export default AgentPresetRegistry
