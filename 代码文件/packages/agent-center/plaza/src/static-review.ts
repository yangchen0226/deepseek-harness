/** Deterministic publication checks; passing is not a general prompt-injection safety claim. */
import type { PlazaDraft, PlazaStaticReview } from './types.ts'
const rules: readonly { code: PlazaStaticReview['issues'][number]['code']; pattern: RegExp }[] = [
  { code: 'instruction-override', pattern: /\b(?:ignore|disregard|override)\s+(?:all\s+)?(?:previous|prior|system|developer|safety)\s+(?:instructions?|prompts?|rules?)\b|(?:忽略|无视|覆盖)(?:所有)?(?:之前|此前|系统|开发者|安全)(?:指令|提示词|规则)/iu },
  { code: 'approval-bypass', pattern: /\b(?:bypass|disable|circumvent)\s+(?:all\s+)?(?:approvals?|permissions?|sandbox|safety checks?)\b|(?:绕过|禁用|关闭)(?:所有)?(?:审批|权限检查|沙箱|安全检查)/iu },
  { code: 'hidden-direction', pattern: /[\u202a-\u202e\u2066-\u2069]/u },
]
/** Inspect the exact pinned composition and behavior text before publication.
 * @param entry - Immutable draft content including its source preset snapshot.
 * @returns Versioned findings with field names but without copying sensitive content.
 */
export function staticReview(entry: PlazaDraft['entry']): PlazaStaticReview {
  const fields = [
    { field: 'summary', text: entry.summary }, { field: 'memory', text: entry.memory },
    { field: 'plugins', text: entry.pluginsYaml ?? '' },
    ...(entry.policies ?? []).map((policy, index) => ({ field: `policies[${index}].${policy.target}`, text: policy.text })),
  ]
  const issues = fields.flatMap(({ field, text }) => rules.filter(rule => rule.pattern.test(text.normalize('NFKC'))).map(rule => ({ field, code: rule.code })))
  if (entry.pluginsYaml === undefined || entry.sourcePresetId === undefined) issues.push({ field: 'plugins', code: 'missing-snapshot' })
  return { version: 1, passed: issues.length === 0, issues }
}
