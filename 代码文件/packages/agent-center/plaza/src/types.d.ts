import type { Branded } from '@deepseek-ai/dsh-brand';
/** Opaque identity of an immutable catalog publication. */
export type PlazaEntryId = Branded<'PlazaEntryId'>;
/** Opaque identity of a safety report. */
export type PlazaReportId = Branded<'PlazaReportId'>;
/** Opaque identity of an unpublished snapshot awaiting review. */
export type PlazaDraftId = Branded<'PlazaDraftId'>;
/** Opaque identity of a retained human governance decision. */
export type PlazaReviewId = Branded<'PlazaReviewId'>;
/** Isolated category trial result retained with a publication snapshot. */
export interface PlazaTrial {
    readonly category: string;
    readonly passed: boolean;
    readonly checkedAt: number;
    readonly evidence: string;
}
/** Provider that executes a source preset in an isolated, time-bounded trial. */
export interface PlazaTrialRunner {
    run(request: {
        readonly task: string;
        readonly sourcePresetId: string;
        readonly timeoutMs: number;
    }): Promise<PlazaTrial>;
}
/** Result of validating a declared support channel before publication. */
export interface PlazaSupportVerification {
    readonly status: 'verified' | 'unverified';
    readonly method: 'email' | 'https' | 'handle' | 'invalid';
    readonly checkedAt: number;
}
/** Pinned approved prompt guidance copied with a private installation. */
export interface PlazaPolicy {
    readonly target: 'persona' | 'prompt' | 'skill-template' | 'tool-preference' | 'recall-policy';
    readonly text: string;
}
/** Public behavior and authorization metadata shown before installation. */
export interface PlazaContract {
    readonly does: string;
    readonly refuses: readonly string[];
    readonly approvalPolicy: string;
    readonly modelRequirements: readonly string[];
}
/** Reason and access boundary for one declared tool. */
export interface PlazaToolGrant {
    readonly name: string;
    readonly reason: string;
    readonly filesystem: readonly string[];
    readonly network: readonly string[];
    readonly shell: readonly string[];
}
/** Aggregated evidence from exact installed-version executions. */
export interface PlazaEvidence {
    readonly completedRuns: number;
    readonly noRetryCompletions: number;
    readonly retained30d: number;
    readonly failedRuns: number;
}
/** Published metadata and the reviewed runnable preset snapshot. */
export interface PlazaEntry {
    readonly evidence?: PlazaEvidence | undefined;
    readonly contract?: PlazaContract | undefined;
    readonly toolGrants?: readonly PlazaToolGrant[] | undefined;
    readonly memoryGrants?: import('@deepseek-ai/dsh-agent-preset-registry/types').PresetMemoryGrants | undefined;
    readonly supportContact?: string | undefined;
    readonly supportVerification?: PlazaSupportVerification | undefined;
    readonly trial?: PlazaTrial | undefined;
    readonly previousEntryId?: PlazaEntryId | undefined;
    readonly policies?: readonly PlazaPolicy[] | undefined;
    readonly id: PlazaEntryId;
    readonly name: string;
    readonly task: string;
    readonly trust: 'verified' | 'community' | 'confirmed' | 'unreviewed';
    readonly summary: string;
    readonly memory: string;
    readonly tools: readonly string[];
    readonly version: string;
    readonly sourcePresetId?: string | undefined;
    readonly pluginsYaml?: string | undefined;
    readonly deprecated: boolean;
}
/** Changes from server-owned installed grants, requiring explicit expansion consent. */
export interface CapabilityDiff {
    readonly addedTools: readonly string[];
    readonly removedTools: readonly string[];
    readonly memoryExpanded: boolean;
    readonly requiresConfirmation: boolean;
}
/** Safety report retained independently of catalog withdrawal. */
export interface PlazaReport {
    readonly id: PlazaReportId;
    readonly entryId: PlazaEntryId;
    readonly reason: string;
    readonly createdAt: number;
    readonly state: 'open' | 'reviewed' | 'dismissed';
}
/** Pinned publication content and its review lifecycle. */
export interface PlazaDraft {
    readonly staticReview?: PlazaStaticReview | undefined;
    readonly id: PlazaDraftId;
    readonly entry: Omit<PlazaEntry, 'id' | 'deprecated'>;
    readonly author: string;
    readonly createdAt: number;
    readonly state: 'pending' | 'approved' | 'rejected';
    readonly reviewId: PlazaReviewId | null;
}
/** Attributed publication or safety decision with retained rationale. */
export interface PlazaReview {
    readonly id: PlazaReviewId;
    readonly kind: 'publication' | 'report';
    readonly targetId: PlazaDraftId | PlazaReportId;
    readonly reviewer: string | null;
    readonly decision: 'pending' | 'approved' | 'rejected' | 'dismissed';
    readonly reason: string | null;
    readonly createdAt: number;
    readonly decidedAt: number | null;
}
/** Server-owned installed grants and pinned fork identity. */
export interface PlazaInstallation {
    readonly memoryGrants?: import('@deepseek-ai/dsh-agent-preset-registry/types').PresetMemoryGrants | undefined;
    readonly entryId: PlazaEntryId;
    readonly version: string;
    readonly presetId: string;
    readonly tools: readonly string[];
    readonly memory: string;
    readonly installedAt: number;
}
/** Append-only catalog withdrawal decision; immutable entries remain available to installed forks. */
export interface PlazaStatus {
    readonly id: string;
    readonly entryId: PlazaEntryId;
    readonly reviewer: string;
    readonly reason: string;
    readonly createdAt: number;
    readonly state: 'deprecated';
}
declare module '@deepseek-ai/cordis' {
    interface Context {
        plazaTrialRunner?: PlazaTrialRunner;
    }
}
/** Feedback linked to a completed execution of the exact installed publication. */
export interface PlazaFeedback {
    readonly id: string;
    readonly entryId: PlazaEntryId;
    readonly recordId: string;
    readonly rating: number;
    readonly comment: string;
    readonly author: string;
    readonly createdAt: number;
}
/** Opt-in notification preference; subscribing never installs or authorizes an update. */
export interface PlazaSubscription {
    readonly entryId: PlazaEntryId;
    readonly enabled: boolean;
    readonly updatedAt: number;
}
/** Retained deterministic checks of the exact pinned publication, independent of human approval. */
export interface PlazaStaticReview {
    readonly version: 1;
    readonly passed: boolean;
    readonly issues: readonly {
        readonly field: string;
        readonly code: 'instruction-override' | 'approval-bypass' | 'hidden-direction' | 'missing-snapshot';
    }[];
}
//# sourceMappingURL=types.d.ts.map