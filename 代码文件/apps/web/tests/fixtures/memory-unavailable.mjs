/** Deterministic offline memory provider for keyless Web replay; no network or user credentials. */
import { MemoryEngine, MemoryError } from '../../../../packages/memory/memory/lib/index.js'

/** Preserve degraded-memory UI while eliminating deployment and wall-clock input from replay. */
export default class ReplayMemory extends MemoryEngine {
  async recall() { return { items: [], trace: [], degraded: true, latencyMs: 0 } }
  async remember() { return { queued: false } }
  async forget() { throw new MemoryError('Memory is unavailable in this replay', 'MEMORY_UNAVAILABLE') }
  async profile() { return { sections: {}, degraded: true } }
  async list() { return { items: [], degraded: true } }
  async health() { return { reachable: false, configured: false } }
}
