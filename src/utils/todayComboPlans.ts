export type ActivityExecutionMode = 'timer' | 'reps';

export type ActivityGuidanceMode =
  | 'rhythm_orb'
  | 'pose_loop'
  | 'beat_pulse'
  | 'pocket_ambient';

export type PoseLoopVariant =
  | 'side_reach'
  | 'neck_tilt'
  | 'lunge'
  | 'twist'
  | 'fold';

export interface PlanActivityStep {
  id: string;
  /** Canonical movement library ID used to open the individual movement detail sheet */
  movementId?: string;
  name: string;
  /** Exact duration in seconds for timer steps, or estimated seconds for rep steps (used for routine total time) */
  durationSeconds: number;
  /** Concise single-sentence coaching cue displayed on the detail row and execution runner */
  instruction: string;
  /** Execution mode: 'timer' (countdown) or 'reps' (user-confirmed count). Defaults to 'timer'. */
  mode?: ActivityExecutionMode;
  /** Target rep count when mode === 'reps' (e.g., 8 => "0 / 8 reps") */
  targetReps?: number;
  /** Visual guidance mode in the execution tool. Inferred cleanly if omitted. */
  guidance?: ActivityGuidanceMode;
  /** Bilateral pose_loop activities display "Switch sides" at midpoint while continuing the timer */
  switchSides?: boolean;
  /** Pose line-art illustration variant when guidance === 'pose_loop' */
  poseVariant?: PoseLoopVariant;
  /** Breathing cadence in seconds for rhythm_orb */
  breathCycleSeconds?: { inhale: number; exhale: number };
  /** Visual tempo interval in seconds for beat_pulse (never auto-counts reps) */
  beatIntervalSeconds?: number;
}

export function resolveStepMovementId(step: Pick<PlanActivityStep, 'id' | 'movementId'>): string {
  const candidate = step.movementId?.trim();
  if (candidate) return candidate;
  return step.id;
}

export function getPlanActivityCount(activities?: readonly PlanActivityStep[]): number {
  return Array.isArray(activities) ? activities.length : 0;
}

export function getPlanTotalSeconds(
  activities?: readonly PlanActivityStep[],
  fallbackMinutes?: number
): number {
  if (Array.isArray(activities) && activities.length > 0) {
    return activities.reduce(
      (sum, step) => sum + (Number.isFinite(step.durationSeconds) && step.durationSeconds > 0 ? Math.round(step.durationSeconds) : 0),
      0
    );
  }
  if (typeof fallbackMinutes === 'number' && Number.isFinite(fallbackMinutes) && fallbackMinutes > 0) {
    return Math.round(fallbackMinutes * 60);
  }
  return 0;
}

export function getPlanTotalMinutes(
  activities?: readonly PlanActivityStep[],
  fallbackMinutes?: number
): number {
  const totalSeconds = getPlanTotalSeconds(activities, fallbackMinutes);
  if (totalSeconds <= 0) return 0;
  return Math.max(1, Math.round(totalSeconds / 60));
}

export function formatStepDuration(durationSeconds: number): string {
  const safeSeconds = Math.max(0, Math.round(Number.isFinite(durationSeconds) ? durationSeconds : 0));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function resolveStepExecutionMode(step: PlanActivityStep): ActivityExecutionMode {
  if (step.mode === 'reps' && typeof step.targetReps === 'number' && step.targetReps > 0) {
    return 'reps';
  }
  return 'timer';
}

export function resolveStepTargetReps(step: PlanActivityStep): number {
  if (typeof step.targetReps === 'number' && Number.isFinite(step.targetReps) && step.targetReps > 0) {
    return Math.round(step.targetReps);
  }
  return 8;
}

export function formatStepTargetLabel(step: PlanActivityStep): string {
  if (resolveStepExecutionMode(step) === 'reps') {
    const reps = resolveStepTargetReps(step);
    return reps === 1 ? '1 rep' : `${reps} reps`;
  }
  return formatStepDuration(step.durationSeconds);
}

export function formatTotalDurationLabel(
  activities?: readonly PlanActivityStep[],
  fallbackMinutes?: number
): string {
  const totalSeconds = getPlanTotalSeconds(activities, fallbackMinutes);
  if (totalSeconds <= 0) return '';
  if (totalSeconds < 60) {
    return `${totalSeconds} sec`;
  }
  const minutes = Math.round(totalSeconds / 60);
  return `${minutes} min`;
}

export function formatActivityCountLabel(count: number): string {
  if (count <= 0) return '';
  return count === 1 ? '1 activity' : `${count} activities`;
}

export type ActivityStepIconKind =
  | 'shoulders'
  | 'walk'
  | 'stretch'
  | 'yoga'
  | 'cycle'
  | 'strength'
  | 'breath';

export function inferActivityStepIconKind(step: Pick<PlanActivityStep, 'id' | 'name' | 'instruction'>): ActivityStepIconKind {
  const nameOnly = step.name.toLowerCase();
  const nameAndCue = `${step.name} ${step.instruction}`.toLowerCase();
  const fullText = `${nameAndCue} ${step.id}`.toLowerCase();

  const matchText = (text: string): ActivityStepIconKind | null => {
    if (/\b(breath|breathing|ribcage\s*breath|inhale|exhale|eyes-off-screen)\b|呼吸|深呼气/.test(text)) {
      return 'breath';
    }
    if (/\b(cycle|cycling|spin|spinning|bike|biking|pedal|cadence)\b|骑|车/.test(text)) {
      return 'cycle';
    }
    if (/\b(walk|walking|stroll|pace|march|jog|run|stride)\b|散步|步行/.test(text)) {
      return 'walk';
    }
    if (/\b(sit-to-stand|calf\s*raises|squat|plank|core|push-up|strength|glute|bridge|press)\b|起身|踮脚|力量/.test(text)) {
      return 'strength';
    }
    if (/\b(shoulder|shoulders|neck|roll|rolls|upper-back|upper\s*back|chest|wrist|finger|posture)\b|肩|颈|手腕/.test(text)) {
      return 'shoulders';
    }
    if (/\b(cat-cow|yoga|lunge|spine|child|pose|hip\s*opener|thread\s+the\s+needle|sun\s*salutation)\b|瑜|婴儿式|穿针/.test(text)) {
      return 'yoga';
    }
    if (/\b(stretch|stretching|calf|quad|hamstring|ankle|knee|hip\s*circles|butterfly|figure-four|side\s*reach|mobility|fold)\b|拉伸|脚踝/.test(text)) {
      return 'stretch';
    }
    return null;
  };

  return matchText(nameOnly) ?? matchText(nameAndCue) ?? matchText(fullText) ?? 'stretch';
}

export function resolveStepGuidanceMode(step: PlanActivityStep): ActivityGuidanceMode {
  if (step.guidance) return step.guidance;
  const execMode = resolveStepExecutionMode(step);
  if (execMode === 'reps') return 'beat_pulse';
  const kind = inferActivityStepIconKind(step);
  if (kind === 'breath') return 'rhythm_orb';
  if (kind === 'walk' || kind === 'cycle') return 'pocket_ambient';
  if (kind === 'strength') return 'beat_pulse';
  return 'pose_loop';
}

export function inferPoseLoopVariant(step: PlanActivityStep): PoseLoopVariant {
  if (step.poseVariant) return step.poseVariant;
  const text = `${step.name} ${step.instruction}`.toLowerCase();
  if (/\b(neck|shoulder\s*drop|chin)\b/.test(text)) return 'neck_tilt';
  if (/\b(twist|thread\s+the\s+needle|rotate|spine)\b/.test(text)) return 'twist';
  if (/\b(lunge|calf|figure-four|hip)\b/.test(text)) return 'lunge';
  if (/\b(fold|butterfly|hamstring|split|child)\b/.test(text)) return 'fold';
  return 'side_reach';
}

export function formatComboMetaSummary(
  activities?: readonly PlanActivityStep[],
  fallbackMinutes?: number
): string {
  const count = getPlanActivityCount(activities);
  const durationLabel = formatTotalDurationLabel(activities, fallbackMinutes);
  if (count > 0 && durationLabel) {
    return `${formatActivityCountLabel(count)} · ${durationLabel}`;
  }
  if (count > 0) {
    return formatActivityCountLabel(count);
  }
  return durationLabel;
}

export function formatDurationFirstComboMeta(
  activities?: readonly PlanActivityStep[],
  fallbackMinutes?: number
): string {
  const count = getPlanActivityCount(activities);
  const durationLabel = formatTotalDurationLabel(activities, fallbackMinutes);
  if (durationLabel && count > 0) {
    return `${durationLabel} · ${formatActivityCountLabel(count)}`;
  }
  if (durationLabel) {
    return durationLabel;
  }
  return formatActivityCountLabel(count);
}
