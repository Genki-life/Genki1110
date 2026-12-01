import { getLocalTimeOfDayPeriod, LocalTimeOfDayPeriod } from './onboardingStore';
import {
  ActiveGoalRecommendationContext,
  ConfirmedPreferenceProfile,
  Day0RecommendationContext,
  SuggestionPlanCandidate,
  selectGoalAndMomentBalancedPlans,
} from './preferenceSuggestions';
import { getPlanTotalMinutes } from './todayComboPlans';

export type DiscomfortArea =
  | 'neck'
  | 'shoulders'
  | 'back'
  | 'knees'
  | 'wrists'
  | 'hips'
  | 'ankles';

export interface TodayFilterConstraints {
  maxMinutes: number | null;
  seatedOnly: boolean;
  avoidAreas: DiscomfortArea[];
}

export const EMPTY_TODAY_FILTER_CONSTRAINTS: TodayFilterConstraints = {
  maxMinutes: null,
  seatedOnly: false,
  avoidAreas: [],
};

export interface DiscomfortAreaOption {
  id: string;
  label: string;
  areas: DiscomfortArea[];
}

export const DISCOMFORT_AREA_CHIPS: DiscomfortAreaOption[] = [
  { id: 'avoid-neck-shoulders', label: 'Neck or shoulders', areas: ['neck', 'shoulders'] },
  { id: 'avoid-back', label: 'Lower or upper back', areas: ['back'] },
  { id: 'avoid-knees', label: 'Knees or ankles', areas: ['knees', 'ankles'] },
  { id: 'avoid-wrists', label: 'Wrists or hands', areas: ['wrists'] },
];

export function getTimeOfDayNovaGreeting(date: Date = new Date()): string {
  const period: LocalTimeOfDayPeriod = getLocalTimeOfDayPeriod(date);
  if (period === 'morning') {
    return 'Good morning. Want something that fits your time or space right now?';
  }
  if (period === 'afternoon') {
    return 'Good afternoon. Want something that fits your time or space right now?';
  }
  return 'Good evening. Want something that fits your time or space right now?';
}

export function hasActiveConstraints(c: TodayFilterConstraints): boolean {
  return c.maxMinutes !== null || c.seatedOnly || c.avoidAreas.length > 0;
}

export function mergeConstraints(
  base: TodayFilterConstraints,
  patch: Partial<TodayFilterConstraints>
): TodayFilterConstraints {
  const nextMaxMinutes =
    typeof patch.maxMinutes === 'number' && patch.maxMinutes > 0
      ? base.maxMinutes !== null
        ? Math.min(base.maxMinutes, patch.maxMinutes)
        : patch.maxMinutes
      : base.maxMinutes;

  const nextSeatedOnly = base.seatedOnly || Boolean(patch.seatedOnly);

  const areaSet = new Set<DiscomfortArea>(base.avoidAreas);
  if (Array.isArray(patch.avoidAreas)) {
    for (const area of patch.avoidAreas) {
      areaSet.add(area);
    }
  }

  return {
    maxMinutes: nextMaxMinutes,
    seatedOnly: nextSeatedOnly,
    avoidAreas: Array.from(areaSet),
  };
}

export interface ParsedConstraintIntent {
  patch: Partial<TodayFilterConstraints>;
  asksAboutDiscomfort: boolean;
  resetAll: boolean;
  matchedAny: boolean;
}

export function parseNaturalLanguageConstraints(
  text: string,
  awaitingDiscomfortArea = false
): ParsedConstraintIntent {
  const lower = text.trim().toLowerCase();
  if (!lower) {
    return { patch: {}, asksAboutDiscomfort: false, resetAll: false, matchedAny: false };
  }

  if (
    /\b(reset|clear filters?|show all|never\s*mind|no\s*restrictions?|any\s*activity)\b/.test(
      lower
    )
  ) {
    return { patch: {}, asksAboutDiscomfort: false, resetAll: true, matchedAny: true };
  }

  const patch: Partial<TodayFilterConstraints> = {};
  let matchedAny = false;

  // 1. Duration extraction (e.g. "only 3 minutes", "under 5 min", "2-3 mins", "quick 3m")
  const explicitMinMatch = lower.match(
    /(?:only|under|max|less than|within|about|have|got|for|just|in)?\s*(\d{1,2})\s*(?:-\s*(\d{1,2}))?\s*(?:minutes?|mins?|m\b)/
  );
  if (explicitMinMatch) {
    const firstNum = parseInt(explicitMinMatch[1], 10);
    const secondNum = explicitMinMatch[2] ? parseInt(explicitMinMatch[2], 10) : null;
    const cap = secondNum !== null && Number.isFinite(secondNum) ? secondNum : firstNum;
    if (Number.isFinite(cap) && cap >= 1 && cap <= 30) {
      patch.maxMinutes = cap;
      matchedAny = true;
    }
  } else if (
    /\b(short on time|super quick|really quick|just a couple minutes|a few minutes|barely any time)\b/.test(
      lower
    )
  ) {
    patch.maxMinutes = 3;
    matchedAny = true;
  }

  // 2. Seated / desk-only extraction
  if (
    /\b(stay seated|seated|sit|sitting|at my desk|desk only|chair only|in my chair|without standing|don'?t want to stand|can'?t stand)\b/.test(
      lower
    )
  ) {
    patch.seatedOnly = true;
    matchedAny = true;
  }

  // 3. Body area discomfort extraction
  const detectedAreas = new Set<DiscomfortArea>();
  if (/\b(neck|cervical)\b/.test(lower)) detectedAreas.add('neck');
  if (/\b(shoulders?|rotator|deltoid|upper traps?)\b/.test(lower)) detectedAreas.add('shoulders');
  if (/\b(back|spine|lumbar|lower back|upper back|thoracic)\b/.test(lower)) detectedAreas.add('back');
  if (/\b(knees?|patella|legs?)\b/.test(lower)) detectedAreas.add('knees');
  if (/\b(wrists?|hands?|carpal|forearms?)\b/.test(lower)) detectedAreas.add('wrists');
  if (/\b(hips?|glutes?|pelvis|groin)\b/.test(lower)) detectedAreas.add('hips');
  if (/\b(ankles?|feet|foot|heels?|calves|calf)\b/.test(lower)) detectedAreas.add('ankles');

  if (detectedAreas.size > 0) {
    patch.avoidAreas = Array.from(detectedAreas);
    matchedAny = true;
  }

  const mentionsGeneralDiscomfort =
    /\b(hurt|hurts|hurting|sore|pain|painful|ache|aching|aching|uncomfortable|discomfort|stiff|tender|injured|injury|tweak|tweaked|avoid|skip)\b/.test(
      lower
    );

  const asksAboutDiscomfort =
    !awaitingDiscomfortArea && detectedAreas.size === 0 && mentionsGeneralDiscomfort;

  return {
    patch,
    asksAboutDiscomfort,
    resetAll: false,
    matchedAny: matchedAny || asksAboutDiscomfort,
  };
}

export function planMatchesConstraints(
  plan: SuggestionPlanCandidate,
  constraints: TodayFilterConstraints
): boolean {
  const duration = getPlanTotalMinutes(plan.activities, plan.durationMinutes) || 10;

  if (constraints.maxMinutes !== null && duration > constraints.maxMinutes) {
    return false;
  }

  if (constraints.seatedOnly && !plan.seatedOnly) {
    return false;
  }

  if (constraints.avoidAreas.length > 0) {
    const planAreas = plan.bodyAreas ?? [];
    for (const avoided of constraints.avoidAreas) {
      if (planAreas.includes(avoided)) {
        return false;
      }
    }
  }

  return true;
}

export function filterAndRankPlansWithConstraints<T extends SuggestionPlanCandidate>(
  pool: T[],
  constraints: TodayFilterConstraints,
  profile: ConfirmedPreferenceProfile,
  day0Context?: Day0RecommendationContext,
  limit = 3,
  goalContext?: ActiveGoalRecommendationContext | null
): T[] {
  // Step 1: Strictly honor user's immediate constraints first (time, seated/scene, avoided body areas)
  const filtered = hasActiveConstraints(constraints)
    ? pool.filter((plan) => planMatchesConstraints(plan, constraints))
    : pool;

  // Step 2: Among constraint-compliant candidates, balance ~60% goal-aligned and ~40% current-moment need
  return selectGoalAndMomentBalancedPlans(filtered, profile, limit, day0Context, goalContext);
}

function formatAvoidAreasPhrase(areas: DiscomfortArea[]): string {
  const labels: Record<DiscomfortArea, string> = {
    neck: 'your neck',
    shoulders: 'your shoulders',
    back: 'your back',
    knees: 'your knees',
    wrists: 'your wrists',
    hips: 'your hips',
    ankles: 'your ankles',
  };
  const unique = Array.from(new Set(areas));
  if (unique.length === 0) return '';
  if (unique.length === 1) return labels[unique[0]];
  if (unique.length === 2) {
    // Combine "your neck and shoulders" smoothly
    const secondBare = labels[unique[1]].replace(/^your\s+/, '');
    return `${labels[unique[0]]} and ${secondBare}`;
  }
  const rest = unique.slice(1, -1).map((a) => labels[a].replace(/^your\s+/, ''));
  const last = labels[unique[unique.length - 1]].replace(/^your\s+/, '');
  return `${labels[unique[0]]}, ${rest.join(', ')}, and ${last}`;
}

export function buildNovaConstraintConfirmation(
  constraints: TodayFilterConstraints,
  matchedCount: number
): string {
  const parts: string[] = [];
  if (constraints.seatedOnly && constraints.maxMinutes !== null) {
    parts.push(`you can do seated in ${constraints.maxMinutes} minutes or less`);
  } else if (constraints.seatedOnly) {
    parts.push('you can do fully seated');
  } else if (constraints.maxMinutes !== null) {
    parts.push(`that take ${constraints.maxMinutes} minutes or less`);
  }

  const avoidPhrase = formatAvoidAreasPhrase(constraints.avoidAreas);
  if (avoidPhrase) {
    if (parts.length > 0) {
      parts.push(`while going easy on ${avoidPhrase}`);
    } else {
      parts.push(`that avoid putting strain on ${avoidPhrase}`);
    }
  }

  const summaryClause =
    parts.length > 0 ? parts.join(' ') : 'that fit your pace right now';

  if (matchedCount === 0) {
    return `None of today’s activities match all of those limits at once (${summaryClause}). Try loosening one limit and I’ll refresh your list right away.`;
  }

  if (matchedCount === 1) {
    return `I found 1 option ${summaryClause}, so Today will show just that match for now.`;
  }

  if (matchedCount === 2) {
    return `I’ve picked options ${summaryClause}. Only 2 activities match all of your current filters, so I’m showing those two instead of adding anything that doesn’t fit.`;
  }

  return `I’ve picked options ${summaryClause}.`;
}

export interface TodayNovaQuickAction {
  label: string;
  action:
    | 'nova_filter_3min'
    | 'nova_filter_seated'
    | 'nova_filter_uncomfortable'
    | 'see_updated_activities';
}

export function getInitialTodayNovaOptions(): TodayNovaQuickAction[] {
  return [
    { label: 'Only 3 minutes', action: 'nova_filter_3min' },
    { label: 'I’d rather stay seated', action: 'nova_filter_seated' },
    { label: 'Something feels uncomfortable', action: 'nova_filter_uncomfortable' },
  ];
}

export function getPostFilterNovaOptions(
  constraints: TodayFilterConstraints,
  matchedCount: number
): TodayNovaQuickAction[] {
  const options: TodayNovaQuickAction[] = [];
  if (matchedCount > 0) {
    options.push({ label: 'See updated activities', action: 'see_updated_activities' });
  }
  if (constraints.maxMinutes === null || constraints.maxMinutes > 3) {
    options.push({ label: 'Only 3 minutes', action: 'nova_filter_3min' });
  }
  if (!constraints.seatedOnly) {
    options.push({ label: 'I’d rather stay seated', action: 'nova_filter_seated' });
  }
  if (constraints.avoidAreas.length === 0) {
    options.push({
      label: 'Something feels uncomfortable',
      action: 'nova_filter_uncomfortable',
    });
  }
  return options;
}
