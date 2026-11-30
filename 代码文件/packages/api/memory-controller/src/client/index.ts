/**
 * Memory panel Remote namespace, client half: one `ctx.memoryPanel` service
 * wrapping the generated `memory` namespace.
 *
 * The service exists so UI code never reaches into `ctx.remote.memory` on a
 * caller stack — a React event, a carrier retry — whose dynamic context has not
 * declared the namespace. Each method is a thin passthrough; presentation and
 * error wording belong to the panel, not here.
 * @module @deepseek-ai/dsh-api-memory-controller/client
 */

import { Service, type Context } from '@deepseek-ai/cordis'
import type { RemoteResult } from '@deepseek-ai/dsh-typert-protocol'
// Type-only: the Gateway's `ctx.remote` Context merge.
import type {} from '@deepseek-ai/dsh-api-gateway/client'
// Type-only: the generated `memory` namespace on `ctx.remote`.
import type {} from '@deepseek-ai/dsh-api-memory-controller/remote'
import type {
  MemoryCorrectRequest,
  MemoryCorrectValue,
  MemoryExcludeRequest,
  MemoryExcludeValue,
  MemorySaveRequest,
  MemorySaveValue,
  MemoryActivityRequest,
  MemoryActivityValue,
  MemoryForgetRequest,
  MemoryForgetValue,
  MemoryForgetImpactRequest,
  MemoryForgetImpactValue,
  MemoryExportRequest,
  MemoryExportValue,
  MemoryHealthRequest,
  MemoryHealthValue,
  MemoryListRequest,
  MemoryListValue,
  MemoryMuteRequest,
  MemoryMuteValue,
  MemoryProfileRequest,
  MemoryProfileValue,
  MemoryRetentionRequest,
  MemoryRetentionValue,
  MemoryRetentionSetRequest,
} from '../types.ts'

export type * from '../types.ts'

declare module '@deepseek-ai/cordis' {
  interface Context {
    /** The memory panel's Remote face. */
    memoryPanel: MemoryPanel
  }
}

/** Client service over the generated `memory` namespace. */
export class MemoryPanel extends Service {
  private readonly remote: {
    correct(request: MemoryCorrectRequest): Promise<RemoteResult<MemoryCorrectValue>>
    exclude(request: MemoryExcludeRequest): Promise<RemoteResult<MemoryExcludeValue>>
    save(request: MemorySaveRequest): Promise<RemoteResult<MemorySaveValue>>
    activity(request: MemoryActivityRequest): Promise<RemoteResult<MemoryActivityValue>>
    list(request: MemoryListRequest): Promise<RemoteResult<MemoryListValue>>
    profile(request: MemoryProfileRequest): Promise<RemoteResult<MemoryProfileValue>>
    forget(request: MemoryForgetRequest): Promise<RemoteResult<MemoryForgetValue>>
    forgetImpact(request: MemoryForgetImpactRequest): Promise<RemoteResult<MemoryForgetImpactValue>>
    export(request: MemoryExportRequest): Promise<RemoteResult<MemoryExportValue>>
    health(request: MemoryHealthRequest): Promise<RemoteResult<MemoryHealthValue>>
    mute(request: MemoryMuteRequest): Promise<RemoteResult<MemoryMuteValue>>
    retention(request: MemoryRetentionRequest): Promise<RemoteResult<MemoryRetentionValue>>
    setRetention(request: MemoryRetentionSetRequest): Promise<RemoteResult<MemoryRetentionValue>>
  }

  /**
   * @param ctx - Client root Context.
   * @param remote - the generated `memory` namespace face.
   */
  constructor(ctx: Context, remote: MemoryPanel['remote']) {
    super(ctx, 'memoryPanel')
    this.remote = remote
  }

  /** Append a correction with its prior entry reference; acceptance is not confirmed storage.
   * @param request - Explicit scope, prior entry and replacement text.
   * @returns Accepted correction version or a classified remote failure.
   */
  correct(request: MemoryCorrectRequest): Promise<RemoteResult<MemoryCorrectValue>> { return this.remote.correct(request) }

  /** Exclude a recalled item from subsequent requests in an open turn.
   * @param request - Session, turn and memory identities.
   * @returns Whether the exclusion was accepted.
   */
  exclude(request: MemoryExcludeRequest): Promise<RemoteResult<MemoryExcludeValue>> { return this.remote.exclude(request) }

  /** Save a human-authored collection entry.
   * @param request - Collection and text.
   * @returns Submission outcome without retrying.
   */
  save(request: MemorySaveRequest): Promise<RemoteResult<MemorySaveValue>> {
    return this.remote.save(request)
  }

  /** Read durable collection activity.
   * @param request - Collection and page size.
   * @returns The remote operation history.
   */
  activity(request: MemoryActivityRequest): Promise<RemoteResult<MemoryActivityValue>> {
    return this.remote.activity(request)
  }

  /**
   * Read one page of stored memories.
   * @param request - the optional filter and page size.
   * @returns the page, or the Remote failure the panel renders.
   */
  list(request: MemoryListRequest): Promise<RemoteResult<MemoryListValue>> {
    return this.remote.list(request)
  }

  /**
   * Read the user's profile sections.
   * @param request - the sections to include.
   * @returns the sections, or the Remote failure the panel renders.
   */
  profile(request: MemoryProfileRequest): Promise<RemoteResult<MemoryProfileValue>> {
    return this.remote.profile(request)
  }

  /**
   * Remove one memory.
   * @param request - the entry id or text selector.
   * @returns how many entries were removed, or the Remote failure.
   */
  forget(request: MemoryForgetRequest): Promise<RemoteResult<MemoryForgetValue>> {
    return this.remote.forget(request)
  }

  /** Preview proposals that cite a memory before deleting it.
   * @param request - Exact memory identity and optional collection.
   * @returns Impacted proposal identities, or a classified Remote failure.
   */
  forgetImpact(request: MemoryForgetImpactRequest): Promise<RemoteResult<MemoryForgetImpactValue>> {
    return this.remote.forgetImpact(request)
  }

  /** Export the provider-visible collection as JSON-safe data.
   * @param request - Optional session, collection and text filter.
   * @returns The Remote result containing the export snapshot.
   */
  export(request: MemoryExportRequest): Promise<RemoteResult<MemoryExportValue>> { return this.remote.export(request) }

  /**
   * Switch this Session's memory off or on for the turn it applies to.
   * @param request - the Session and the state to record.
   * @returns the state now in effect, or the Remote failure.
   */
  mute(request: MemoryMuteRequest): Promise<RemoteResult<MemoryMuteValue>> {
    return this.remote.mute(request)
  }

  /**
   * Read engine reachability.
   * @param request - the Session whose engine to probe.
   * @returns whether the engine answered.
   */
  health(request: MemoryHealthRequest): Promise<RemoteResult<MemoryHealthValue>> {
    return this.remote.health(request)
  }

  /** Read collection retention settings.
   * @param request - Explicit collection.
   * @returns Current retention policy.
   */
  retention(request: MemoryRetentionRequest): Promise<RemoteResult<MemoryRetentionValue>> { return this.remote.retention(request) }

  /** Save collection retention settings.
   * @param request - Explicit collection and retention days.
   * @returns Persisted retention policy.
   */
  setRetention(request: MemoryRetentionSetRequest): Promise<RemoteResult<MemoryRetentionValue>> { return this.remote.setRetention(request) }
}

/** Required Client Remote services. */
export const inject = ['remote', 'remote.memory']

/**
 * Install the memory panel service.
 * @param ctx - Client root Context.
 */
export function apply(ctx: Context): void {
  // Read the namespace now, not inside a component: see the module JSDoc.
  const { memory } = ctx.remote
  new MemoryPanel(ctx, memory)
}
