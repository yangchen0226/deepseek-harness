/** Durable, owner-approved behavior overlays; declarations remain owned by their plugins. */
import { z } from 'zod'
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'

/** Behavior guidance appended to the preset's logged system prompt. */
export interface PresetPolicy {
  readonly target: 'persona' | 'prompt' | 'skill-template' | 'tool-preference' | 'recall-policy'
  readonly text: string
}
/** One immutable behavior snapshot, including the empty initial revision. */
export interface PresetRevision {
  readonly id: string
  readonly previous: string | null
  readonly createdAt: number
  readonly approvedBy: string
  readonly policies: readonly PresetPolicy[]
}
/** The active pointer and its complete rollback history share one atomic storage row. */
export interface PresetRevisionState {
  readonly declarationHash: string
  readonly active: string
  readonly revisions: readonly PresetRevision[]
}
/** A private installed copy pins its exact composition independently of its publisher. */
export interface PresetFork {
  readonly memoryGrants?: import('./types.ts').PresetMemoryGrants | undefined
  readonly id: string
  readonly name: string
  readonly description: string
  readonly versionId: string
  readonly sourceId: string
  readonly policies?: readonly PresetPolicy[] | undefined
  readonly pluginsYaml: string
}
const policy = z.object({ target: z.enum(['persona', 'prompt', 'skill-template', 'tool-preference', 'recall-policy']), text: z.string().min(1) })
const revision = z.object({ id: z.string(), previous: z.string().nullable(), createdAt: z.number(), approvedBy: z.string(), policies: z.array(policy) })
const state: z.ZodType<PresetRevisionState> = z.object({ declarationHash: z.string(), active: z.string(), revisions: z.array(revision) })
/** Storage owner for preset behavior and active version pointers. */
export const presetRevisionDomain = defineDomain({ name: 'agent_preset_revisions', version: 1, layout: 'per-record', tables: {
  presets: domainTable<string, PresetRevisionState>(state),
  forks: domainTable<string, PresetFork>(z.object({ memoryGrants: z.object({ read: z.array(z.enum(['global', 'workspace'])), write: z.array(z.literal('workspace')), automaticWrite: z.boolean() }).optional(), id: z.string(), name: z.string(), description: z.string(), versionId: z.string(), sourceId: z.string(), pluginsYaml: z.string(), policies: z.array(policy).optional() })),
} })
