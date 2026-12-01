import type { ActivityCategory } from './weeklyPlanStore';
import {
  PlanActivityStep,
  getPlanTotalMinutes,
} from './todayComboPlans';
import {
  BestTimePreference,
  GenkiActivityCategoryKey,
  PreferenceItem,
  PreferencePlace,
  SessionLengthPreference,
  formatTimeWindowSentence,
  inferPreferenceKind,
  mapLegacyActivityToGenkiCategory,
} from './preferencesStore';

import {
  ContextOptionId,
  LocalTimeOfDayPeriod,
  getLocalTimeOfDayPeriod,
} from './onboardingStore';

export interface Day0RecommendationContext {
  timeOfDayPeriod?: LocalTimeOfDayPeriod;
  contextId?: ContextOptionId | null;
  isExploreFirst?: boolean;
}

export interface ActiveGoalRecommendationContext {
  focus: string;
  whatYouDo?: string | null;
  whenCue?: string | null;
  movements?: string[];
  durationMinutes?: number | null;
  seatedOnly?: boolean | null;
}

export interface ConfirmedPreferenceProfile {
  sessionLength: SessionLengthPreference | null;
  bestTime: BestTimePreference | null;
  places: PreferencePlace[];
  preferredActivities: string[];
  lessOfActivities: string[];
}

export interface SuggestionPlanCandidate {
  id: string;
  title: string;
  bubblePrompt: string;
  subtitle: string;
  fullDescription: string;
  detailTitle: string;
  audioTitle: string;
  audioSubtitle: string;
  tip1: string;
  tip2: string;
  thumbnailUrl: string;
  mediaType: 'article';
  activityCategory?: ActivityCategory;
  durationMinutes?: number;
  /** Structured ordered sub-activities; count and total duration are derived from this list */
  activities?: PlanActivityStep[];
  /** Keeps the featured starter combo visible in default Today recommendations unless explicitly avoided */
  featuredDefault?: boolean;
  /** Structured metadata used by preference scoring */
  activityKey?: string;
  place?: PreferencePlace;
  /** True when the entire activity can be completed seated */
  seatedOnly?: boolean;
  /** Body areas substantially loaded or mobilized by this activity (used to avoid discomfort) */
  bodyAreas?: Array<'neck' | 'shoulders' | 'back' | 'knees' | 'wrists' | 'hips' | 'ankles'>;
  /** True for gentle Level-1 light activities suitable as uncalibrated Day 0 starters */
  isL1Light?: boolean;
}

/**
 * Extracts ONLY user-confirmed preferences (`isConfirmed === true && source === 'user_explicit'`)
 * as structured inputs for future movement suggestions. Unconfirmed pending questions never apply.
 */
export function extractConfirmedPreferenceProfile(
  items: PreferenceItem[]
): ConfirmedPreferenceProfile {
  let sessionLength: SessionLengthPreference | null = null;
  let bestTime: BestTimePreference | null = null;
  const placesSet = new Set<PreferencePlace>();
  const preferredSet = new Set<string>();
  const lessOfSet = new Set<string>();

  for (const item of items) {
    if (!item.isConfirmed || item.source !== 'user_explicit') continue;
    const kind = inferPreferenceKind(item);

    if (kind === 'session_length' && item.sessionLength && item.sessionLength.mode !== 'unset') {
      if (!sessionLength) sessionLength = item.sessionLength;
    } else if (kind === 'best_time' && item.bestTime && item.bestTime.mode !== 'unset') {
      if (!bestTime) bestTime = item.bestTime;
    } else if (kind === 'where' && item.where?.places.length) {
      item.where.places.forEach((p) => placesSet.add(p));
    } else if (kind === 'activities' && item.activities?.selected.length) {
      item.activities.selected.forEach((a) => {
        const mapped = mapLegacyActivityToGenkiCategory(a);
        preferredSet.add(mapped ?? a.toLowerCase());
      });
    } else if (kind === 'avoid_activity' && item.avoidActivity?.activity) {
      lessOfSet.add(item.avoidActivity.activity.trim().toLowerCase());
    }
  }

  return {
    sessionLength,
    bestTime,
    places: Array.from(placesSet),
    preferredActivities: Array.from(preferredSet),
    lessOfActivities: Array.from(lessOfSet),
  };
}

function getTimingLeadClause(bestTime: BestTimePreference | null): string | null {
  if (!bestTime || bestTime.mode === 'unset' || bestTime.mode === 'flexible') {
    return null;
  }
  if (bestTime.mode === 'cue' && bestTime.cueText?.trim()) {
    const clean = bestTime.cueText.trim().replace(/[.!?]+$/, '');
    return `${clean.charAt(0).toUpperCase()}${clean.slice(1)}`;
  }
  if (
    bestTime.mode === 'window' &&
    typeof bestTime.startMinutes === 'number' &&
    typeof bestTime.endMinutes === 'number'
  ) {
    const phrase = formatTimeWindowSentence(bestTime.startMinutes, bestTime.endMinutes);
    return `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}`;
  }
  return null;
}

function inferStepCategoryKeys(
  steps?: PlanActivityStep[]
): GenkiActivityCategoryKey[] {
  if (!steps || steps.length === 0) return [];
  const found = new Set<GenkiActivityCategoryKey>();
  for (const step of steps) {
    const text = step.name.toLowerCase();
    if (step.guidance === 'rhythm_orb' || /\bbreath/.test(text)) {
      found.add('breathing');
    } else if (/\b(tai\s*chi|cloud\s*hands|brocade)\b/.test(text)) {
      found.add('taichi');
    } else if (/\b(march|dance|sway|energy)\b/.test(text)) {
      found.add('energyrelease');
    } else if (/\byoga\b/.test(text)) {
      found.add('yoga');
    } else if (/\b(walk|stroll)\b/.test(text)) {
      found.add('walking');
    } else if (
      /\b(stretch|shoulder|neck|twist|fold|wrist|chest|hip|calf|ankle|hamstring|cat-cow|needle|lunge|split|butterfly|figure-four)\b/.test(
        text
      )
    ) {
      found.add('flexibility');
    }
  }
  return Array.from(found);
}

function inferCandidateMeta(candidate: SuggestionPlanCandidate): {
  activityKey: string;
  categoryKey: GenkiActivityCategoryKey | null;
  stepCategoryKeys: GenkiActivityCategoryKey[];
  place: PreferencePlace;
  duration: number;
} {
  const lower = `${candidate.id} ${candidate.title}`.toLowerCase();
  const activityKey =
    candidate.activityKey ||
    (lower.includes('hiit')
      ? 'hiit'
      : lower.includes('tai chi') || lower.includes('taichi')
      ? 'taichi'
      : lower.includes('breath')
      ? 'breathing'
      : lower.includes('energy') || lower.includes('march') || lower.includes('dance')
      ? 'energyrelease'
      : lower.includes('walk')
      ? 'walking'
      : lower.includes('cycl') || lower.includes('bike')
      ? 'cycling'
      : lower.includes('yoga')
      ? 'yoga'
      : lower.includes('strength')
      ? 'strength'
      : lower.includes('run')
      ? 'running'
      : lower.includes('pilates')
      ? 'pilates'
      : lower.includes('swim')
      ? 'swimming'
      : lower.includes('hik')
      ? 'hiking'
      : lower.includes('stretch') || lower.includes('shoulder') || lower.includes('mobility')
      ? 'flexibility'
      : 'other');

  const categoryKey = mapLegacyActivityToGenkiCategory(activityKey);
  const stepCategoryKeys = inferStepCategoryKeys(candidate.activities);

  const place: PreferencePlace =
    candidate.place ||
    (lower.includes('gym')
      ? 'gym'
      : lower.includes('home') ||
        lower.includes('living room') ||
        lower.includes('seated') ||
        categoryKey === 'flexibility' ||
        categoryKey === 'yoga' ||
        categoryKey === 'breathing' ||
        categoryKey === 'taichi' ||
        categoryKey === 'energyrelease' ||
        activityKey === 'pilates'
      ? 'home'
      : 'outdoors');

  const duration = getPlanTotalMinutes(candidate.activities, candidate.durationMinutes) || 10;
  return { activityKey, categoryKey, stepCategoryKeys, place, duration };
}

function adaptCandidateDurationAndTiming(
  candidate: SuggestionPlanCandidate,
  profile: ConfirmedPreferenceProfile
): SuggestionPlanCandidate {
  let next = { ...candidate };
  const hasStructuredActivities = Array.isArray(next.activities) && next.activities.length > 0;

  // 1. Adapt duration smoothly ONLY for legacy single-duration candidates (structured combos always derive duration from their activity list)
  if (
    !hasStructuredActivities &&
    profile.sessionLength &&
    profile.sessionLength.mode === 'range' &&
    typeof profile.sessionLength.minMinutes === 'number' &&
    typeof profile.sessionLength.maxMinutes === 'number' &&
    typeof next.durationMinutes === 'number' &&
    next.durationMinutes > 0
  ) {
    const min = profile.sessionLength.minMinutes;
    const max = profile.sessionLength.maxMinutes;
    if (next.durationMinutes < min || next.durationMinutes > max) {
      const targetMins = next.durationMinutes > max ? max : min;
      const oldMins = next.durationMinutes;
      const replaceMinText = (str: string) =>
        str
          .replace(new RegExp(`\\b${oldMins}-minute\\b`, 'gi'), `${targetMins}-minute`)
          .replace(new RegExp(`\\b${oldMins}\\s*min\\b`, 'gi'), `${targetMins} min`);

      next = {
        ...next,
        durationMinutes: targetMins,
        title: replaceMinText(next.title),
        bubblePrompt: replaceMinText(next.bubblePrompt),
        detailTitle: replaceMinText(next.detailTitle),
        audioSubtitle: replaceMinText(next.audioSubtitle),
        fullDescription: replaceMinText(next.fullDescription),
      };
    }
  }

  // 2. Adapt timing window / life trigger cue when confirmed
  const timingLead = getTimingLeadClause(profile.bestTime);
  if (timingLead && next.activityCategory !== 'rest') {
    next = {
      ...next,
      subtitle: `${timingLead} could be a good fit for this based on your preferences.`,
      tip1: `Best window: ${timingLead.charAt(0).toLowerCase()}${timingLead.slice(1)} to match your saved rhythm.`,
    };
  }

  return next;
}

function scoreForLocalTimeOfDay(
  candidate: SuggestionPlanCandidate,
  period: LocalTimeOfDayPeriod
): number {
  const id = candidate.id.toLowerCase();
  const { categoryKey, duration } = inferCandidateMeta(candidate);
  if (period === 'morning') {
    if (id === 'stretch' || id === 'tai-chi-flow' || id === 'yoga') return 36;
    if (categoryKey === 'flexibility' || categoryKey === 'taichi' || categoryKey === 'yoga') {
      return 24;
    }
    if (duration <= 10) return 14;
    return 4;
  }
  if (period === 'afternoon') {
    if (id === 'lunch-break-reset' || id === 'energy-release-flow' || id === 'mobility') {
      return 38;
    }
    if (categoryKey === 'energyrelease' || categoryKey === 'walking' || categoryKey === 'flexibility') {
      return 24;
    }
    if (duration <= 10) return 14;
    return 4;
  }
  // evening
  if (id === 'breath' || id === 'yoga' || id === 'tai-chi-flow' || id === 'stretch') {
    return 38;
  }
  if (categoryKey === 'breathing' || categoryKey === 'yoga' || categoryKey === 'taichi') {
    return 24;
  }
  if (duration <= 15) return 10;
  return 0;
}

function scoreForOnboardingContext(
  candidate: SuggestionPlanCandidate,
  contextId: ContextOptionId | null | undefined
): number {
  if (!contextId || contextId === 'depends_on_day') return 0;
  const id = candidate.id.toLowerCase();
  const { categoryKey, duration, place } = inferCandidateMeta(candidate);
  if (contextId === 'seated_desk') {
    if (id === 'desk-seated-release' || id === 'breath') return 64;
    if (id === 'lunch-break-reset' || id === 'mobility') return 36;
    if (place === 'home' && duration <= 5) return 28;
    if (place === 'outdoors' || place === 'gym') return -24;
    return 0;
  }
  if (contextId === 'standing_in_place') {
    if (id === 'energy-release-flow' || id === 'stretch' || id === 'lunch-break-reset') return 56;
    if (id === 'tai-chi-flow' || id === 'mobility') return 34;
    if (duration <= 6 && place === 'home') return 26;
    if (place === 'gym') return -20;
    return 0;
  }
  if (contextId === 'mat_or_bed') {
    if (id === 'yoga' || id === 'stretch' || id === 'tai-chi-flow') return 56;
    if (id === 'breath') return 34;
    if (categoryKey === 'yoga' || categoryKey === 'flexibility' || categoryKey === 'taichi') {
      return 24;
    }
    if (place === 'outdoors' || place === 'gym') return -20;
    return 0;
  }
  return 0;
}

export function scoreCandidateForPreferences(
  candidate: SuggestionPlanCandidate,
  profile: ConfirmedPreferenceProfile,
  day0Context?: Day0RecommendationContext
): number {
  const { activityKey, categoryKey, stepCategoryKeys, place, duration } =
    inferCandidateMeta(candidate);
  let score = 0;

  // Hard penalty for activities the user explicitly asked to see less of
  const lowerTitle = candidate.title.toLowerCase();
  let isAvoided = false;
  for (const avoided of profile.lessOfActivities) {
    const avoidedCategory = mapLegacyActivityToGenkiCategory(avoided);
    if (
      activityKey === avoided ||
      (categoryKey !== null && (categoryKey === avoided || categoryKey === avoidedCategory)) ||
      lowerTitle.includes(avoided)
    ) {
      score -= 100;
      isAvoided = true;
    }
  }

  // Keep the featured quick-start combo prioritized in default Today recommendations unless explicitly avoided;
  // when specific movement categories are chosen, keep featuredDefault as a mild tiebreaker so chosen categories rank first.
  if (candidate.featuredDefault && !isAvoided) {
    score += profile.preferredActivities.length > 0 ? 15 : 32;
  }

  // Session length match
  if (
    profile.sessionLength &&
    profile.sessionLength.mode === 'range' &&
    typeof profile.sessionLength.minMinutes === 'number' &&
    typeof profile.sessionLength.maxMinutes === 'number'
  ) {
    const { minMinutes, maxMinutes } = profile.sessionLength;
    if (duration >= minMinutes && duration <= maxMinutes) {
      score += 30;
    } else {
      const dist = duration < minMinutes ? minMinutes - duration : duration - maxMinutes;
      score -= Math.min(24, dist);
    }
  }

  // Place preference match
  if (profile.places.length > 0) {
    if (profile.places.includes(place)) {
      score += 20;
    } else {
      score -= 12;
    }
  }

  // Preferred Genki Level-1 movement category match
  if (profile.preferredActivities.length > 0) {
    if (categoryKey && profile.preferredActivities.includes(categoryKey)) {
      score += 80;
    } else if (profile.preferredActivities.includes(activityKey)) {
      score += 80;
    } else if (stepCategoryKeys.some((k) => profile.preferredActivities.includes(k))) {
      score += 45;
    }
  }

  if (day0Context) {
    if (day0Context.contextId && day0Context.contextId !== 'depends_on_day') {
      score += scoreForOnboardingContext(candidate, day0Context.contextId);
    }
    const usesTimeOfDay =
      Boolean(day0Context.isExploreFirst) ||
      !day0Context.contextId ||
      day0Context.contextId === 'depends_on_day';
    if (usesTimeOfDay) {
      score += scoreForLocalTimeOfDay(
        candidate,
        day0Context.timeOfDayPeriod ?? getLocalTimeOfDayPeriod()
      );
      if (day0Context.isExploreFirst) {
        if (candidate.isL1Light) {
          score += 48;
        } else {
          score -= 36;
        }
      }
    }
  }

  return score;
}

export function scoreCandidateForGoal(
  candidate: SuggestionPlanCandidate,
  goalContext?: ActiveGoalRecommendationContext | null
): number {
  if (!goalContext || !goalContext.focus.trim()) return 0;
  if (candidate.id === 'goal-active-routine') return 320;

  const goalText = [
    goalContext.focus,
    goalContext.whatYouDo ?? '',
    ...(goalContext.movements ?? []),
  ]
    .join(' ')
    .toLowerCase();

  const candText = [
    candidate.id,
    candidate.title,
    candidate.subtitle,
    ...(candidate.activities?.map((a) => a.name) ?? []),
  ]
    .join(' ')
    .toLowerCase();

  const { categoryKey, duration } = inferCandidateMeta(candidate);
  let score = 0;

  // Neck / shoulder / upper back / desk release focus
  if (/\b(neck|shoulder|upper[\s-]?back|trap|chest|wrist|desk)\b/.test(goalText)) {
    if (
      /\b(neck|shoulder|upper[\s-]?back|trap|chest|wrist|desk)\b/.test(candText) ||
      candidate.bodyAreas?.includes('neck') ||
      candidate.bodyAreas?.includes('shoulders')
    ) {
      score += 55;
    }
    if (categoryKey === 'flexibility') score += 20;
  }

  // Walking / running focus
  if (/\b(walk|walking|run|running|stroll|steps)\b/.test(goalText)) {
    if (categoryKey === 'walking' || /\b(walk|stroll|march)\b/.test(candText)) {
      score += 60;
    }
  }

  // Breath / calm / unwind focus
  if (/\b(breath|breathing|calm|mindful|unwind|stress|relax)\b/.test(goalText)) {
    if (categoryKey === 'breathing' || categoryKey === 'taichi') {
      score += 60;
    }
  }

  // Yoga / strength / mobility focus
  if (/\b(yoga|strength|mobility|stretch)\b/.test(goalText)) {
    if (categoryKey === 'yoga' || categoryKey === 'flexibility') {
      score += 45;
    }
  }

  // Seated preference alignment
  if (goalContext.seatedOnly && candidate.seatedOnly) {
    score += 20;
  }

  // Duration closeness bonus
  if (typeof goalContext.durationMinutes === 'number' && goalContext.durationMinutes > 0) {
    const diff = Math.abs(duration - goalContext.durationMinutes);
    if (diff <= 2) score += 16;
    else if (diff <= 5) score += 8;
  }

  return score;
}

/**
 * Organizes an already-eligible pool roughly 60% goal-aligned and 40% current-moment need
 * (e.g. for 3 cards: 2 goal-aligned + 1 current-moment need), preserving user preferences and time-of-day relevance.
 */
export function selectGoalAndMomentBalancedPlans<T extends SuggestionPlanCandidate>(
  eligiblePool: T[],
  profile: ConfirmedPreferenceProfile,
  count = 3,
  day0Context?: Day0RecommendationContext,
  goalContext?: ActiveGoalRecommendationContext | null
): T[] {
  if (eligiblePool.length <= 1 || count <= 0) {
    return eligiblePool.slice(0, count);
  }

  const effectivePeriod = day0Context?.timeOfDayPeriod ?? getLocalTimeOfDayPeriod();

  const scored = eligiblePool.map((candidate, index) => {
    const prefScore = scoreCandidateForPreferences(candidate, profile, day0Context);
    const momentScore = prefScore + scoreForLocalTimeOfDay(candidate, effectivePeriod);
    const goalScore = scoreCandidateForGoal(candidate, goalContext);
    return { candidate, index, prefScore, momentScore, goalScore };
  });

  if (!goalContext || !goalContext.focus.trim()) {
    return scored
      .sort((a, b) => (b.prefScore !== a.prefScore ? b.prefScore - a.prefScore : a.index - b.index))
      .slice(0, count)
      .map((item) => item.candidate);
  }

  const goalSlots = Math.min(count, Math.max(1, Math.round(count * 0.6)));
  const goalCandidates = scored
    .filter((item) => item.goalScore >= 35)
    .sort((a, b) => {
      const aTotal = a.goalScore * 2 + a.prefScore;
      const bTotal = b.goalScore * 2 + b.prefScore;
      return bTotal !== aTotal ? bTotal - aTotal : a.index - b.index;
    });

  const picked: typeof scored = [];
  const pickedIds = new Set<string>();

  for (const item of goalCandidates) {
    if (picked.length >= goalSlots) break;
    picked.push(item);
    pickedIds.add(item.candidate.id);
  }

  // Remaining (~40%) slots serve current-moment need (time of day + preferences), preferring complementary variety
  const remainingSlots = count - picked.length;
  if (remainingSlots > 0) {
    const remaining = scored
      .filter((item) => !pickedIds.has(item.candidate.id))
      .sort((a, b) => {
        // Slightly prefer complementary current-moment cards (lower goalScore) for the 40% slot
        const aScore = a.momentScore + (a.goalScore < 35 ? 18 : 0);
        const bScore = b.momentScore + (b.goalScore < 35 ? 18 : 0);
        return bScore !== aScore ? bScore - aScore : a.index - b.index;
      });
    for (const item of remaining) {
      if (picked.length >= count) break;
      picked.push(item);
      pickedIds.add(item.candidate.id);
    }
  }

  return picked.map((item) => item.candidate);
}

/**
 * Selects and adapts the top `count` Today suggestion cards based on confirmed user preferences,
 * optional Day 0 onboarding context / local time of day, and optional active long-term goal (60/40 mix).
 */
export function buildPreferenceAwareTodayPlans(
  profile: ConfirmedPreferenceProfile,
  pool: SuggestionPlanCandidate[],
  count = 3,
  day0Context?: Day0RecommendationContext,
  goalContext?: ActiveGoalRecommendationContext | null
): SuggestionPlanCandidate[] {
  const hasAnySignal =
    Boolean(profile.sessionLength && profile.sessionLength.mode !== 'unset') ||
    Boolean(profile.bestTime && profile.bestTime.mode !== 'unset') ||
    profile.places.length > 0 ||
    profile.preferredActivities.length > 0 ||
    profile.lessOfActivities.length > 0 ||
    Boolean(day0Context) ||
    Boolean(goalContext && goalContext.focus.trim());

  if (!hasAnySignal) {
    return pool.slice(0, count);
  }

  const selected = selectGoalAndMomentBalancedPlans(
    pool,
    profile,
    count,
    day0Context,
    goalContext
  );

  return selected.map((candidate) => adaptCandidateDurationAndTiming(candidate, profile));
}

/**
 * Picks the best next alternative suggestion (e.g., for Today's "Plan B" or "Show me another option")
 * using the user's confirmed preferences while excluding the current and already-shown plans.
 */
export function pickPreferenceAwareAlternative(
  profile: ConfirmedPreferenceProfile,
  pool: SuggestionPlanCandidate[],
  excludedPlanIds: string[],
  day0Context?: Day0RecommendationContext
): SuggestionPlanCandidate | null {
  const excluded = new Set(excludedPlanIds);
  const eligible = pool.filter((p) => !excluded.has(p.id));
  if (eligible.length === 0) return null;

  const ranked = eligible
    .map((candidate, index) => ({
      candidate,
      index,
      score: scoreCandidateForPreferences(candidate, profile, day0Context),
    }))
    .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.index - b.index));

  return adaptCandidateDurationAndTiming(ranked[0].candidate, profile);
}
