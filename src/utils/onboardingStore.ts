import {
  GenkiActivityCategoryKey,
  PreferenceItem,
  PreferencePlace,
  loadPreferences,
  savePreferences,
} from './preferencesStore';

export type OnboardingStepId = 'welcome' | 'focus' | 'context' | 'anchor';
export type OnboardingStatus = 'in_progress' | 'completed' | 'skipped_all';

export type FocusOptionId =
  | 'neck_shoulders_tight'
  | 'afternoon_low_energy'
  | 'tense_switch_off'
  | 'bedtime_unwind'
  | 'stiff_want_move';

export type ContextOptionId =
  | 'seated_desk'
  | 'standing_in_place'
  | 'mat_or_bed'
  | 'depends_on_day';

export type RoutineAnchorOptionId =
  | 'after_waking'
  | 'coffee_tea_break'
  | 'work_break'
  | 'after_closing_laptop'
  | 'before_bed'
  | 'decide_later';

export type LocalTimeOfDayPeriod = 'morning' | 'afternoon' | 'evening';

export type RoutineInviteStatus = 'pending' | 'shown' | 'accepted' | 'dismissed';

export interface Day0OnboardingState {
  version: 1;
  anonymousUserId: string;
  status: OnboardingStatus;
  currentStep: OnboardingStepId;
  focusIds: FocusOptionId[];
  contextId: ContextOptionId | null;
  anchorIds: RoutineAnchorOptionId[];
  todayNovaPromptHandled: boolean;
  firstPracticeAccumulatedSeconds: number;
  firstPracticeCompletedAt: string | null;
  routineInviteStatus: RoutineInviteStatus;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export const ANONYMOUS_USER_ID_STORAGE_KEY = 'genki.user.anonymousId.v1';
export const ONBOARDING_STORAGE_KEY = 'genki.onboarding.day0.v1';
const PREVIEW_ONBOARDING_STORAGE_PREFIX = 'genki.preview.onboarding.day0.v1.';

export interface FocusOptionMeta {
  id: FocusOptionId;
  label: string;
  categories: GenkiActivityCategoryKey[];
}

export const FOCUS_OPTIONS: readonly FocusOptionMeta[] = [
  {
    id: 'neck_shoulders_tight',
    label: 'My neck, shoulders, or back feel tight after sitting',
    categories: ['flexibility'],
  },
  {
    id: 'afternoon_low_energy',
    label: 'I feel low on energy in the afternoon',
    categories: ['energyrelease', 'walking'],
  },
  {
    id: 'tense_switch_off',
    label: 'I feel tense and find it hard to switch off',
    categories: ['breathing', 'taichi'],
  },
  {
    id: 'bedtime_unwind',
    label: 'I have trouble winding down before bed',
    categories: ['yoga', 'breathing'],
  },
  {
    id: 'stiff_want_move',
    label: 'I feel stiff and want to move a little',
    categories: ['flexibility', 'yoga'],
  },
];

export interface ContextOptionMeta {
  id: ContextOptionId;
  title: string;
  subtitle: string | null;
  places: PreferencePlace[];
  durationRange: { minMinutes: number; maxMinutes: number } | null;
}

export const CONTEXT_OPTIONS: readonly ContextOptionMeta[] = [
  {
    id: 'seated_desk',
    title: 'Seated at my desk',
    subtitle: '2–3 min · discreet movements',
    places: ['home'],
    durationRange: { minMinutes: 2, maxMinutes: 5 },
  },
  {
    id: 'standing_in_place',
    title: 'Standing in place',
    subtitle: '3–5 min',
    places: ['home'],
    durationRange: { minMinutes: 3, maxMinutes: 5 },
  },
  {
    id: 'mat_or_bed',
    title: 'On a mat or bed at home',
    subtitle: '5–10 min',
    places: ['home'],
    durationRange: { minMinutes: 5, maxMinutes: 10 },
  },
  {
    id: 'depends_on_day',
    title: 'It depends on the day',
    subtitle: null,
    places: [],
    durationRange: null,
  },
];

export interface RoutineAnchorOptionMeta {
  id: RoutineAnchorOptionId;
  label: string;
  isExclusive?: boolean;
}

export const ROUTINE_ANCHOR_OPTIONS: readonly RoutineAnchorOptionMeta[] = [
  { id: 'after_waking', label: 'After waking up' },
  { id: 'coffee_tea_break', label: 'During a coffee or tea break' },
  { id: 'work_break', label: 'During a work break' },
  { id: 'after_closing_laptop', label: 'After closing my laptop' },
  { id: 'before_bed', label: 'Before bed' },
  { id: 'decide_later', label: 'I’ll decide later', isExclusive: true },
];

export const MAX_ROUTINE_ANCHORS = 2;

function getAnonymousIdStorageKey(previewProfileId?: string | null): string {
  if (previewProfileId) {
    return `${ANONYMOUS_USER_ID_STORAGE_KEY}.${previewProfileId.trim().toLowerCase()}`;
  }
  return ANONYMOUS_USER_ID_STORAGE_KEY;
}

function getOnboardingStorageKey(previewProfileId?: string | null): string {
  if (previewProfileId) {
    return `${PREVIEW_ONBOARDING_STORAGE_PREFIX}${previewProfileId.trim().toLowerCase()}`;
  }
  return ONBOARDING_STORAGE_KEY;
}

function createAnonymousUserId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `anon-${crypto.randomUUID()}`;
  }
  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `anon-${timePart}-${randomPart}`;
}

export function getOrCreateAnonymousUserId(previewProfileId?: string | null): string {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createAnonymousUserId();
  }
  try {
    const key = getAnonymousIdStorageKey(previewProfileId);
    const existing = window.localStorage.getItem(key);
    if (existing && existing.trim()) {
      return existing.trim();
    }
    const created = createAnonymousUserId();
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    return createAnonymousUserId();
  }
}

export function createInitialOnboardingState(
  previewProfileId?: string | null,
  anonymousUserIdOverride?: string
): Day0OnboardingState {
  const nowIso = new Date().toISOString();
  const anonymousUserId =
    anonymousUserIdOverride?.trim() || getOrCreateAnonymousUserId(previewProfileId);
  return {
    version: 1,
    anonymousUserId,
    status: 'in_progress',
    currentStep: 'welcome',
    focusIds: [],
    contextId: null,
    anchorIds: [],
    startedAt: nowIso,
    updatedAt: nowIso,
    completedAt: null,
    todayNovaPromptHandled: false,
    firstPracticeAccumulatedSeconds: 0,
    firstPracticeCompletedAt: null,
    routineInviteStatus: 'pending',
  };
}

function isValidRoutineInviteStatus(status: unknown): status is RoutineInviteStatus {
  return (
    status === 'pending' ||
    status === 'shown' ||
    status === 'dismissed' ||
    status === 'accepted'
  );
}

function isValidStep(step: unknown): step is OnboardingStepId {
  return step === 'welcome' || step === 'focus' || step === 'context' || step === 'anchor';
}

function isValidStatus(status: unknown): status is OnboardingStatus {
  return status === 'in_progress' || status === 'completed' || status === 'skipped_all';
}

const VALID_FOCUS_SET = new Set<string>(FOCUS_OPTIONS.map((o) => o.id));
const VALID_CONTEXT_SET = new Set<string>(CONTEXT_OPTIONS.map((o) => o.id));
const VALID_ANCHOR_SET = new Set<string>(ROUTINE_ANCHOR_OPTIONS.map((o) => o.id));

export function normalizeRoutineAnchorSelection(
  raw: RoutineAnchorOptionId[]
): RoutineAnchorOptionId[] {
  const deduped: RoutineAnchorOptionId[] = [];
  for (const item of raw) {
    if (!VALID_ANCHOR_SET.has(item)) continue;
    if (!deduped.includes(item)) deduped.push(item);
  }
  if (deduped.includes('decide_later')) {
    return ['decide_later'];
  }
  return deduped.slice(0, MAX_ROUTINE_ANCHORS);
}

export function toggleRoutineAnchorSelection(
  current: RoutineAnchorOptionId[],
  tapped: RoutineAnchorOptionId
): { next: RoutineAnchorOptionId[]; reachedLimit: boolean } {
  if (tapped === 'decide_later') {
    if (current.includes('decide_later')) {
      return { next: [], reachedLimit: false };
    }
    return { next: ['decide_later'], reachedLimit: false };
  }

  const concreteOnly = current.filter(
    (id): id is RoutineAnchorOptionId => id !== 'decide_later'
  );
  if (concreteOnly.includes(tapped)) {
    return {
      next: concreteOnly.filter((id) => id !== tapped),
      reachedLimit: false,
    };
  }
  if (concreteOnly.length >= MAX_ROUTINE_ANCHORS) {
    return { next: concreteOnly, reachedLimit: true };
  }
  return {
    next: [...concreteOnly, tapped],
    reachedLimit: false,
  };
}

export function loadOnboardingState(previewProfileId?: string | null): Day0OnboardingState {
  const fallbackId = getOrCreateAnonymousUserId(previewProfileId);
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialOnboardingState(previewProfileId, fallbackId);
  }
  try {
    const key = getOnboardingStorageKey(previewProfileId);
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      const fresh = createInitialOnboardingState(previewProfileId, fallbackId);
      saveOnboardingState(fresh, previewProfileId);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<Day0OnboardingState> | null;
    if (!parsed || typeof parsed !== 'object') {
      const fresh = createInitialOnboardingState(previewProfileId, fallbackId);
      saveOnboardingState(fresh, previewProfileId);
      return fresh;
    }
    const anonymousUserId =
      typeof parsed.anonymousUserId === 'string' && parsed.anonymousUserId.trim()
        ? parsed.anonymousUserId.trim()
        : fallbackId;
    if (window.localStorage.getItem(getAnonymousIdStorageKey(previewProfileId)) !== anonymousUserId) {
      window.localStorage.setItem(getAnonymousIdStorageKey(previewProfileId), anonymousUserId);
    }

    const focusIds = Array.isArray(parsed.focusIds)
      ? Array.from(
          new Set(parsed.focusIds.filter((id): id is FocusOptionId => VALID_FOCUS_SET.has(id)))
        )
      : [];
    const contextId =
      typeof parsed.contextId === 'string' && VALID_CONTEXT_SET.has(parsed.contextId)
        ? (parsed.contextId as ContextOptionId)
        : null;
    const anchorIds = Array.isArray(parsed.anchorIds)
      ? normalizeRoutineAnchorSelection(
          parsed.anchorIds.filter((id): id is RoutineAnchorOptionId => VALID_ANCHOR_SET.has(id))
        )
      : [];

    const nowIso = new Date().toISOString();
    return {
      version: 1,
      anonymousUserId,
      status: isValidStatus(parsed.status) ? parsed.status : 'in_progress',
      currentStep: isValidStep(parsed.currentStep) ? parsed.currentStep : 'welcome',
      focusIds,
      contextId,
      anchorIds,
      startedAt: typeof parsed.startedAt === 'string' ? parsed.startedAt : nowIso,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : nowIso,
      completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : null,
      todayNovaPromptHandled: parsed.todayNovaPromptHandled === true,
      firstPracticeAccumulatedSeconds:
        typeof parsed.firstPracticeAccumulatedSeconds === 'number' &&
        Number.isFinite(parsed.firstPracticeAccumulatedSeconds) &&
        parsed.firstPracticeAccumulatedSeconds >= 0
          ? Math.round(parsed.firstPracticeAccumulatedSeconds)
          : 0,
      firstPracticeCompletedAt:
        typeof parsed.firstPracticeCompletedAt === 'string'
          ? parsed.firstPracticeCompletedAt
          : null,
      routineInviteStatus: isValidRoutineInviteStatus(parsed.routineInviteStatus)
        ? parsed.routineInviteStatus
        : 'pending',
    };
  } catch {
    return createInitialOnboardingState(previewProfileId, fallbackId);
  }
}

export function saveOnboardingState(
  state: Day0OnboardingState,
  previewProfileId?: string | null
): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    const key = getOnboardingStorageKey(previewProfileId);
    window.localStorage.setItem(key, JSON.stringify(state));
    if (state.anonymousUserId) {
      window.localStorage.setItem(
        getAnonymousIdStorageKey(previewProfileId),
        state.anonymousUserId
      );
    }
    return true;
  } catch {
    return false;
  }
}

export function resetOnboardingState(previewProfileId?: string | null): Day0OnboardingState {
  const existingId = getOrCreateAnonymousUserId(previewProfileId);
  const fresh = createInitialOnboardingState(previewProfileId, existingId);
  saveOnboardingState(fresh, previewProfileId);
  return fresh;
}

export function getNovaConfirmationForFocus(focusIds: FocusOptionId[]): string | null {
  if (!focusIds || focusIds.length === 0) return null;
  if (focusIds.length === 1) {
    switch (focusIds[0]) {
      case 'neck_shoulders_tight':
        return 'Got it. Let’s find something easy to do after a long stretch of sitting.';
      case 'afternoon_low_energy':
        return 'Got it. We’ll keep something light ready for that afternoon dip.';
      case 'tense_switch_off':
        return 'Got it. Let’s keep a calm pause nearby to help you unwind.';
      case 'bedtime_unwind':
        return 'Got it. We’ll lean toward gentle moves that help you settle before bed.';
      case 'stiff_want_move':
        return 'Got it. A few easy minutes will help shake off that stiffness.';
    }
  }
  if (focusIds.includes('neck_shoulders_tight')) {
    return 'Got it. Let’s find something easy to do after a long stretch of sitting.';
  }
  if (focusIds.includes('afternoon_low_energy')) {
    return 'Got it. We’ll keep light movement ready when your energy dips.';
  }
  if (focusIds.includes('tense_switch_off')) {
    return 'Got it. Let’s line up quiet, steady ways to help your body switch off.';
  }
  if (focusIds.includes('bedtime_unwind')) {
    return 'Got it. We’ll keep softer options ready for winding down.';
  }
  return 'Got it. We’ll start with gentle, low-friction ways to move.';
}

export function getNovaConfirmationForContext(contextId: ContextOptionId | null): string | null {
  if (!contextId || contextId === 'depends_on_day') return null;
  switch (contextId) {
    case 'seated_desk':
      return 'Desk-friendly and discreet for 2–3 minutes—noted.';
    case 'standing_in_place':
      return 'Easy 3–5 minute standing breaks—got it.';
    case 'mat_or_bed':
      return '5–10 minutes on a mat or bed at home—got it.';
    default:
      return null;
  }
}

export function getLocalTimeOfDayPeriod(date: Date = new Date()): LocalTimeOfDayPeriod {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'evening';
}

export function deriveOnboardingCategoryPreferences(
  focusIds: FocusOptionId[]
): GenkiActivityCategoryKey[] {
  const selected = new Set<GenkiActivityCategoryKey>();
  for (const fId of focusIds) {
    const meta = FOCUS_OPTIONS.find((item) => item.id === fId);
    if (!meta) continue;
    meta.categories.forEach((cat) => selected.add(cat));
  }
  return Array.from(selected);
}

/**
 * Maps Day 0 onboarding selections to confirmed Genki Preferences items.
 * Preserves non-conflicting custom items while updating Activities, Session length,
 * Where, and Best time to reflect what the user actually picked during onboarding.
 */
export function syncOnboardingAnswersToPreferences(
  state: Day0OnboardingState,
  previewProfileId?: string | null
): PreferenceItem[] {
  const existing = loadPreferences(previewProfileId);
  const retained = existing.filter((item) => {
    const k = item.prefKind;
    return (
      k !== 'activities' &&
      k !== 'session_length' &&
      k !== 'where' &&
      k !== 'best_time' &&
      item.id !== 'demo-pref-short-sessions'
    );
  });

  const nextItems: PreferenceItem[] = [];
  const categories = deriveOnboardingCategoryPreferences(state.focusIds);
  if (categories.length > 0) {
    nextItems.push({
      id: 'pref-activities',
      category: 'feels_right',
      title: 'Activities',
      summary: '',
      howItHelps: 'Leans toward movement styles that feel most supportive for your body.',
      learnedFrom: 'Selected during setup.',
      updatedAt: 'Just now',
      isConfirmed: true,
      source: 'user_explicit',
      prefKind: 'activities',
      activities: { selected: categories },
    });
  }

  const contextMeta = state.contextId
    ? CONTEXT_OPTIONS.find((c) => c.id === state.contextId) ?? null
    : null;

  if (contextMeta && contextMeta.durationRange) {
    const { minMinutes, maxMinutes } = contextMeta.durationRange;
    nextItems.push({
      id: 'pref-session-length',
      category: 'feels_right',
      title: 'Session length',
      summary: `${minMinutes}–${maxMinutes} min`,
      shortTag: `${minMinutes}–${maxMinutes} min`,
      howItHelps: 'Guides default movement duration.',
      learnedFrom: 'Selected during setup.',
      updatedAt: 'Just now',
      isConfirmed: true,
      source: 'user_explicit',
      prefKind: 'session_length',
      sessionLength: { mode: 'range', minMinutes, maxMinutes },
    });
  }

  if (contextMeta && contextMeta.places.length > 0) {
    nextItems.push({
      id: 'pref-where',
      category: 'feels_right',
      title: 'Where',
      summary: 'Home',
      shortTag: 'Home',
      howItHelps: 'Prioritizes movements that work in your chosen space.',
      learnedFrom: 'Selected during setup.',
      updatedAt: 'Just now',
      isConfirmed: true,
      source: 'user_explicit',
      prefKind: 'where',
      where: { places: contextMeta.places },
    });
  }

  const concreteAnchors = state.anchorIds.filter(
    (id): id is RoutineAnchorOptionId => id !== 'decide_later'
  );
  if (concreteAnchors.length > 0) {
    const labels = concreteAnchors
      .map((id) => ROUTINE_ANCHOR_OPTIONS.find((opt) => opt.id === id)?.label)
      .filter((label): label is string => Boolean(label));
    if (labels.length > 0) {
      const cueText = labels.join(' · ');
      nextItems.push({
        id: 'pref-best-time',
        category: 'feels_right',
        title: 'Best time',
        summary: cueText,
        shortTag: cueText,
        howItHelps: 'Helps suggest movement around natural daily moments.',
        learnedFrom: 'Selected during setup.',
        updatedAt: 'Just now',
        isConfirmed: true,
        source: 'user_explicit',
        prefKind: 'best_time',
        bestTime: { mode: 'cue', cueText },
      });
    }
  }

  // Merge via savePreferences + reload/normalize so summaries/shortTags stay canonical
  const combined = [...nextItems, ...retained];
  savePreferences(combined, previewProfileId);
  return loadPreferences(previewProfileId);
}
