export interface PlanActivityStep {
  id: string;
  name: string;
  /** Exact duration in seconds (e.g., 60 => "1:00", 180 => "3:00") */
  durationSeconds: number;
  /** Concise single-sentence coaching cue displayed on the detail row */
  instruction: string;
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
  const nameAndCue = `${step.name} ${step.instruction}`.toLowerCase();
  const fullText = `${nameAndCue} ${step.id}`.toLowerCase();

  const matchText = (text: string): ActivityStepIconKind | null => {
    if (/\b(shoulder|shoulders|neck|roll|rolls|upper\s*back|chest|wrist|arm|posture)\b|肩|颈/.test(text)) {
      return 'shoulders';
    }
    if (/\b(cycle|cycling|spin|spinning|bike|biking|pedal|cadence)\b|骑|车/.test(text)) {
      return 'cycle';
    }
    if (/\b(walk|walking|stroll|step|steps|pace|march|jog|run|stride)\b|走|步/.test(text)) {
      return 'walk';
    }
    if (/\b(cat-cow|yoga|lunge|spine|child|pose|hip\s*opener|sun\s*salutation)\b|瑜/.test(text)) {
      return 'yoga';
    }
    if (/\b(stretch|stretching|calf|quad|hamstring|ankle|knee|mobility|side\s*bend)\b|拉伸/.test(text)) {
      return 'stretch';
    }
    if (/\b(squat|plank|core|push-up|strength|glute|bridge|press)\b|力量/.test(text)) {
      return 'strength';
    }
    if (/\b(breath|breathing|inhale|exhale|cool\s*down|calm|rest|relax)\b|呼|吸|放松/.test(text)) {
      return 'breath';
    }
    return null;
  };

  return matchText(nameAndCue) ?? matchText(fullText) ?? 'stretch';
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
