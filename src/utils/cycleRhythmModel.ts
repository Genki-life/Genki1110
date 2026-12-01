import {
  addLocalDays,
  parseLocalDateKey,
  toLocalDateKey,
} from './weeklyPlanStore';
import {
  type PhaseCommitmentRecord,
  type PlanFoundationStore,
  hasConfirmedPhaseCommitment,
} from './planDataFoundation';

export interface CycleDailyPoint {
  day: number; // 1-indexed cycle day (1..E)
  dateKey: string;
  dailyCount: number;
  cumulativeCount: number;
}

export interface CycleRhythmModel {
  hasCycle: boolean;
  /** T: confirmed cycle total days (null if not set) */
  cycleLengthDays: number | null;
  /** Local YYYY-MM-DD start date (Day 1) */
  cycleStartDateKey: string | null;
  /** Local YYYY-MM-DD end date (Day T) */
  cycleEndDateKey: string | null;
  /** R: days remaining excluding today (0 on end day and after) */
  daysRemaining: number | null;
  /** E = T - R (Day 1 on start day) */
  elapsedDays: number | null;
  /** Confirmed target sessions for the entire cycle; null displays "—" */
  targetSessions: number | null;
  /** N: deduplicated logical task card completions up to min(today, cycleEnd); null when records incomplete */
  completedSessions: number | null;
  /** True when reliable day-by-day completion records exist; false when only cumulative total exists */
  hasDailyRecords: boolean;
  /** Daily cumulative series from Day 1..E when hasDailyRecords && isCoverageComplete */
  dailyPoints: CycleDailyPoint[];
  /** True when tracking coverage across [start, cutoff] has no unknown or failed ranges */
  isCoverageComplete: boolean;
  isPaused: boolean;
  isCycleEnded: boolean;
  isNotStarted: boolean;
  /** F = (N / E) * 7 (unrounded exact value) */
  sessionsPerWeekExact: number | null;
  /** F formatted to 1 decimal place (e.g. "4.5") */
  sessionsPerWeekDisplay: string | null;
  /** Reference band bounds at current day E: 3*E/7 and 5*E/7 */
  refLowAtCurrent: number | null;
  refHighAtCurrent: number | null;
  /** Projected end total round(N + (N / E) * R), only true when >= Day 7, N > 0, complete coverage, active & not ended */
  showProjection: boolean;
  projectedEnd: number | null;
  /** True when active, >= Day 7, complete coverage, and N < 3*E/7 */
  isBelowReferenceBand: boolean;
  /** Reason projection is hidden (for accurate copy) */
  projectionHiddenReason:
    | 'none'
    | 'no_cycle'
    | 'incomplete_coverage'
    | 'paused'
    | 'cycle_ended'
    | 'before_day_7'
    | 'zero_completed';
}

function diffCalendarDays(start: Date, end: Date): number {
  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((utcEnd - utcStart) / 86400000);
}

function parseCycleLengthFromWindow(windowText?: string | null): number | null {
  if (!windowText || typeof windowText !== 'string') return null;
  const trimmed = windowText.trim();
  if (!trimmed) return null;
  const dayMatch = /(\d+)\s*[-–]?\s*days?\b/i.exec(trimmed);
  if (dayMatch) {
    const n = Number(dayMatch[1]);
    if (Number.isFinite(n) && n >= 1) return Math.round(n);
  }
  const weekMatch = /(\d+)\s*[-–]?\s*weeks?\b/i.exec(trimmed);
  if (weekMatch) {
    const n = Number(weekMatch[1]);
    if (Number.isFinite(n) && n >= 1) return Math.round(n * 7);
  }
  return null;
}

function rangeOverlaps(
  aStart: string,
  aEnd: string,
  bStart: string | null,
  bEnd: string | null
): boolean {
  if (bStart === null && bEnd === null) return true;
  const effStart = bStart ?? '0000-01-01';
  const effEnd = bEnd ?? '9999-12-31';
  return effStart <= aEnd && effEnd >= aStart;
}

export function computeCycleRhythmModel(
  store: PlanFoundationStore,
  commitment: PhaseCommitmentRecord | null | undefined,
  referenceDate: Date = new Date()
): CycleRhythmModel {
  const localToday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const todayKey = toLocalDateKey(localToday);

  const hasCommitment = hasConfirmedPhaseCommitment(commitment);
  const targetSessions =
    hasCommitment &&
    typeof commitment.targetSessions === 'number' &&
    Number.isFinite(commitment.targetSessions) &&
    commitment.targetSessions > 0
      ? Math.round(commitment.targetSessions)
      : null;

  const cycleLengthDays = hasCommitment
    ? typeof commitment.cycleLengthDays === 'number' &&
      Number.isFinite(commitment.cycleLengthDays) &&
      commitment.cycleLengthDays >= 1
      ? Math.round(commitment.cycleLengthDays)
      : parseCycleLengthFromWindow(commitment.observationWindow)
    : null;

  let cycleStartDateKey: string | null = null;
  if (hasCommitment && cycleLengthDays !== null) {
    if (commitment.cycleStartDateKey && parseLocalDateKey(commitment.cycleStartDateKey) !== null) {
      cycleStartDateKey = commitment.cycleStartDateKey;
    } else if (
      store.coverage.trackingStartDateKey &&
      parseLocalDateKey(store.coverage.trackingStartDateKey) !== null
    ) {
      cycleStartDateKey = store.coverage.trackingStartDateKey;
    } else if (commitment.createdAt) {
      const created = new Date(commitment.createdAt);
      if (!Number.isNaN(created.getTime())) {
        cycleStartDateKey = toLocalDateKey(created);
      }
    }
  }

  // Latest pause/resume event on or before today
  let latestPauseType: 'pause' | 'resume' | null = null;
  let latestPauseAt = '';
  for (const ev of store.lifecycleEvents) {
    if ((ev.type === 'pause' || ev.type === 'resume') && ev.dateKey <= todayKey) {
      const ts = ev.occurredAt || `${ev.dateKey}T00:00:00Z`;
      if (!latestPauseAt || ts >= latestPauseAt) {
        latestPauseAt = ts;
        latestPauseType = ev.type;
      }
    }
  }
  const isPaused = Boolean(
    hasCommitment && (commitment.status === 'paused' || latestPauseType === 'pause')
  );

  if (!hasCommitment || cycleLengthDays === null || !cycleStartDateKey) {
    return {
      hasCycle: false,
      cycleLengthDays,
      cycleStartDateKey,
      cycleEndDateKey: null,
      daysRemaining: null,
      elapsedDays: null,
      targetSessions,
      completedSessions: null,
      hasDailyRecords: true,
      dailyPoints: [],
      isCoverageComplete: false,
      isPaused,
      isCycleEnded: commitment?.status === 'completed',
      isNotStarted: false,
      sessionsPerWeekExact: null,
      sessionsPerWeekDisplay: null,
      refLowAtCurrent: null,
      refHighAtCurrent: null,
      showProjection: false,
      projectedEnd: null,
      isBelowReferenceBand: false,
      projectionHiddenReason: 'no_cycle',
    };
  }

  const startDate = parseLocalDateKey(cycleStartDateKey)!;
  const endDate = addLocalDays(startDate, cycleLengthDays - 1);
  const cycleEndDateKey = toLocalDateKey(endDate);
  const rawElapsed = diffCalendarDays(startDate, localToday) + 1;

  const isNotStarted = rawElapsed < 1;
  const elapsedDays = isNotStarted ? 0 : Math.min(cycleLengthDays, rawElapsed);
  const daysRemaining = isNotStarted ? cycleLengthDays : Math.max(0, cycleLengthDays - elapsedDays);
  const isCycleEnded =
    commitment.status === 'completed' || rawElapsed > cycleLengthDays || (!isNotStarted && daysRemaining === 0);

  const cutoffDateKey = cycleEndDateKey < todayKey ? cycleEndDateKey : todayKey;

  // Evaluate coverage completeness across [cycleStartDateKey, cutoffDateKey]
  let isCoverageComplete = true;
  if (!isNotStarted) {
    if (
      store.coverage.trackingStartSource === 'unknown' ||
      !store.coverage.trackingStartDateKey ||
      store.coverage.trackingStartDateKey > cycleStartDateKey
    ) {
      isCoverageComplete = false;
    } else if (
      store.coverage.failedLoadRanges.some((r) =>
        rangeOverlaps(cycleStartDateKey, cutoffDateKey, r.startDateKey, r.endDateKey)
      ) ||
      store.coverage.unknownRanges.some((r) =>
        rangeOverlaps(cycleStartDateKey, cutoffDateKey, r.startDateKey, r.endDateKey)
      )
    ) {
      isCoverageComplete = false;
    }
  }

  const hasCumulativeOnlyOverride =
    commitment.dailyBreakdownKnown === false &&
    typeof commitment.cumulativeCompletedOverride === 'number' &&
    Number.isFinite(commitment.cumulativeCompletedOverride);

  const hasDailyRecords = !hasCumulativeOnlyOverride;

  let completedSessions: number | null = null;
  const dailyPoints: CycleDailyPoint[] = [];

  if (isCoverageComplete) {
    if (hasCumulativeOnlyOverride) {
      completedSessions = Math.max(0, Math.round(commitment.cumulativeCompletedOverride!));
    } else if (isNotStarted) {
      completedSessions = 0;
    } else {
      // Deduplicate valid completed task cards by logicalTaskId within [cycleStartDateKey, cutoffDateKey]
      const seenLogicalIds = new Set<string>();
      const dailyCounts = new Map<string, number>();

      // Sort chronologically so a logicalTaskId keeps its earliest completion date if duplicated.
      // Formal user cycles strictly isolate completions by their own cycle identifier (commitmentId),
      // keeping Day 0 standalone first practice, other cycles, and Restart sessions separate.
      const isPreviewFixtureCommitment = commitment.id.startsWith('preview-commitment::');
      const sortedCompletions = [...store.taskCompletions]
        .filter((t) => {
          if (t.status !== 'done') return false;
          if (t.isFirstPracticeStandalone) return false;
          if (t.dateKey < cycleStartDateKey || t.dateKey > cutoffDateKey) return false;
          if (t.commitmentId) {
            return t.commitmentId === commitment.id;
          }
          return isPreviewFixtureCommitment;
        })
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey));

      for (const task of sortedCompletions) {
        if (seenLogicalIds.has(task.logicalTaskId)) continue;
        seenLogicalIds.add(task.logicalTaskId);
        dailyCounts.set(task.dateKey, (dailyCounts.get(task.dateKey) ?? 0) + 1);
      }

      completedSessions = seenLogicalIds.size;

      let running = 0;
      for (let d = 1; d <= elapsedDays; d += 1) {
        const dKey = toLocalDateKey(addLocalDays(startDate, d - 1));
        const dayDone = dailyCounts.get(dKey) ?? 0;
        running += dayDone;
        dailyPoints.push({
          day: d,
          dateKey: dKey,
          dailyCount: dayDone,
          cumulativeCount: running,
        });
      }
    }
  }

  const sessionsPerWeekExact =
    completedSessions !== null && elapsedDays > 0 ? (completedSessions / elapsedDays) * 7 : null;
  const sessionsPerWeekDisplay =
    sessionsPerWeekExact !== null ? sessionsPerWeekExact.toFixed(1) : null;

  const refLowAtCurrent = elapsedDays > 0 ? (3 * elapsedDays) / 7 : null;
  const refHighAtCurrent = elapsedDays > 0 ? (5 * elapsedDays) / 7 : null;

  let projectionHiddenReason: CycleRhythmModel['projectionHiddenReason'] = 'none';
  if (!isCoverageComplete) {
    projectionHiddenReason = 'incomplete_coverage';
  } else if (isPaused) {
    projectionHiddenReason = 'paused';
  } else if (isCycleEnded) {
    projectionHiddenReason = 'cycle_ended';
  } else if (elapsedDays < 7) {
    projectionHiddenReason = 'before_day_7';
  } else if (!completedSessions || completedSessions <= 0) {
    projectionHiddenReason = 'zero_completed';
  }

  const showProjection = projectionHiddenReason === 'none';
  const projectedEnd =
    showProjection && completedSessions !== null && elapsedDays > 0
      ? Math.round(completedSessions + (completedSessions / elapsedDays) * daysRemaining)
      : null;

  const isBelowReferenceBand = Boolean(
    isCoverageComplete &&
      !isPaused &&
      !isCycleEnded &&
      elapsedDays >= 7 &&
      completedSessions !== null &&
      refLowAtCurrent !== null &&
      completedSessions < refLowAtCurrent
  );

  return {
    hasCycle: true,
    cycleLengthDays,
    cycleStartDateKey,
    cycleEndDateKey,
    daysRemaining,
    elapsedDays,
    targetSessions,
    completedSessions,
    hasDailyRecords,
    dailyPoints,
    isCoverageComplete,
    isPaused,
    isCycleEnded,
    isNotStarted,
    sessionsPerWeekExact,
    sessionsPerWeekDisplay,
    refLowAtCurrent,
    refHighAtCurrent,
    showProjection,
    projectedEnd,
    isBelowReferenceBand,
    projectionHiddenReason,
  };
}
