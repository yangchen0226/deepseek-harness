/** Scope-qualified ids used by the memory exclusion wire event and projection. */
import type { MemoryScope } from '@deepseek-ai/dsh-memory'
/** Encode the same collection identity as the Host memory exclusion projection.
 * @param id - Provider-local item identity.
 * @param scope - Collection that returned this item; absent on legacy events.
 * @returns Wire-compatible exclusion key.
 */
export function memoryItemKey(id: string, scope?: MemoryScope): string { return scope === undefined ? id : JSON.stringify([scope.kind, scope.kind === 'workspace' ? scope.workspaceId : null, id]) }
