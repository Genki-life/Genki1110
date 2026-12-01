import type { ActivityExecutionMode, ActivityGuidanceMode } from './todayComboPlans';

export type ActivityExecutionStatus = 'completed' | 'skipped' | 'partial' | 'not_started';

export type PracticeSessionOutcome = 'completed' | 'ended_early' | 'partial_skipped';

export interface ActivityStepPracticeRecord {
  stepId: string;
  stepName: string;
  mode: ActivityExecutionMode;
  guidance: ActivityGuidanceMode;
  /** Planned duration in seconds (for timer steps, or estimated seconds for rep steps) */
  plannedSeconds: number;
  /** Planned rep count when mode === 'reps', otherwise null */
  plannedReps: number | null;
  /** Tool-guided active duration in seconds (paused time strictly excluded) */
  guidedSeconds: number;
  /** User-confirmed reps (incremented only by explicit +1 rep taps) */
  confirmedReps: number;
  /** Extra seconds added via +1 min on this specific activity */
  extendedSeconds: number;
  status: ActivityExecutionStatus;
}

export interface PracticeSessionRecord {
  sessionId: string;
  cardId: string;
  logicalTaskId: string;
  planId: string;
  planTitle: string;
  dateKey: string;
  startedAt: string;
  endedAt: string;
  outcome: PracticeSessionOutcome;
  allTargetsReached: boolean;
  totalGuidedSeconds: number;
  totalConfirmedReps: number;
  steps: ActivityStepPracticeRecord[];
}

export const PRACTICE_SESSIONS_STORAGE_KEY = 'genki.practice.sessions.v1';

function resolvePracticeStorageKey(previewProfileId?: string | null): string {
  if (previewProfileId && previewProfileId.trim()) {
    return `${PRACTICE_SESSIONS_STORAGE_KEY}::preview::${previewProfileId.trim()}`;
  }
  return PRACTICE_SESSIONS_STORAGE_KEY;
}

export function createPracticeSessionId(logicalTaskId: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `practice::${logicalTaskId}::${Date.now()}::${rand}`;
}

export function loadPracticeSessions(
  previewProfileId?: string | null,
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): PracticeSessionRecord[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(resolvePracticeStorageKey(previewProfileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PracticeSessionRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as PracticeSessionRecord).sessionId === 'string' &&
        Array.isArray((item as PracticeSessionRecord).steps)
    );
  } catch {
    return [];
  }
}

/**
 * Idempotently persists a PracticeSessionRecord by `sessionId`.
 * Retrying the same `sessionId` overwrites in place and never creates a duplicate entry.
 * Returns `false` if storage fails so callers can remain in a Retry state.
 */
export function upsertPracticeSession(
  record: PracticeSessionRecord,
  previewProfileId?: string | null,
  storage: Storage | null = typeof window !== 'undefined' ? window.localStorage : null
): boolean {
  if (!storage) return false;
  try {
    const key = resolvePracticeStorageKey(previewProfileId);
    const existing = loadPracticeSessions(previewProfileId, storage);
    const existingIdx = existing.findIndex((item) => item.sessionId === record.sessionId);
    const next =
      existingIdx >= 0
        ? existing.map((item, idx) => (idx === existingIdx ? record : item))
        : [...existing, record];
    storage.setItem(key, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export function hasPracticeActivityRecorded(record: PracticeSessionRecord): boolean {
  if (record.totalGuidedSeconds > 0 || record.totalConfirmedReps > 0) return true;
  return record.steps.some((step) => step.status === 'completed' || step.status === 'skipped');
}
