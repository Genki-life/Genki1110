import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { 
  ArrowUp,
  Check,
  ChevronRight,
  ChevronDown,
  X,
  Clock,
  Sparkles,
  Wifi,
  CornerDownRight,
  Bookmark,
  CloudSun,
  Footprints,
  Heart,
  Maximize2,
  FileText,
  Plus
} from 'lucide-react';
import { SharedBottomNav, type PrimaryTabId } from './components/SharedBottomNav';
import {
  ActivityCategory,
  ActivityUpdatePatch,
  ManualActivityInput,
  inferActivityCategory,
  inferDurationMinutes,
  saveUnifiedActivities,
  saveUnifiedRestRecords,
  toLocalDateKey,
} from './utils/weeklyPlanStore';
import {
  PhaseCommitmentRecord,
  PlanFoundationStore,
  addExerciseSession,
  adjustGoalCommitment,
  clearRecordsForDate,
  completeTaskCard,
  createEmptyPlanFoundationStore,
  hasConfirmedPhaseCommitment,
  loadPlanFoundationStore,
  mapActivityCategoryToExerciseType,
  projectLegacyActivityRecords,
  projectLegacyRestRecords,
  recordAlternativePlanReplacement,
  recordLifecycleEvent,
  removeExerciseSession,
  removeLifecycleEvent,
  savePlanFoundationStore,
  undoTaskCardCompletion,
  updateExerciseSession,
} from './utils/planDataFoundation';
import { PlanLoadingView } from './components/PlanLoadingView';
import { DiscoverLoadingView } from './components/DiscoverLoadingView';
import {
  loadSavedDiscoverIds,
  saveSavedDiscoverIds,
  toggleSavedDiscoverId,
} from './utils/discoverStore';
import {
  getActivePreviewProfileIdFromUrl,
  getInitialTabFromUrl,
  isPreviewResetRequestedFromUrl,
} from './utils/previewRuntime';
import {
  PreferenceItem,
  loadPreferences,
  resetPreviewPreferences,
  savePreferences,
} from './utils/preferencesStore';
import {
  ActiveGoalRecommendationContext,
  Day0RecommendationContext,
  buildPreferenceAwareTodayPlans,
  extractConfirmedPreferenceProfile,
  pickPreferenceAwareAlternative,
} from './utils/preferenceSuggestions';
import {
  createDefaultFirstGoalDraft,
  type GoalDraftValues,
} from './components/FirstGoalNovaConversation';
import { Day0OnboardingView } from './components/Day0OnboardingView';
import {
  PostGoalSetupFlowView,
  type WidgetPreviewCycleSnapshot,
} from './components/PostGoalSetupFlowView';
import {
  PostGoalSetupState,
  getNextPendingSetupStep,
  hasPostGoalSetupStarted,
  isPostGoalSetupComplete,
  loadPostGoalSetupState,
  resetPostGoalSetupState,
  savePostGoalSetupState,
} from './utils/postGoalSetupStore';
import { computeCycleRhythmModel } from './utils/cycleRhythmModel';
import { syncEligibleSessionToAppleHealth } from './utils/appleHealthBridge';
import {
  ContextOptionId,
  Day0OnboardingState,
  FocusOptionId,
  OnboardingStepId,
  RoutineAnchorOptionId,
  getLocalTimeOfDayPeriod,
  loadOnboardingState,
  resetOnboardingState,
  saveOnboardingState,
  syncOnboardingAnswersToPreferences,
  toggleRoutineAnchorSelection,
} from './utils/onboardingStore';
import {
  PlanActivityStep,
  formatComboMetaSummary,
  formatDurationFirstComboMeta,
  formatStepDuration,
  formatStepTargetLabel,
  formatTotalDurationLabel,
  getPlanActivityCount,
  getPlanTotalMinutes,
} from './utils/todayComboPlans';
import { TodayNoAvatarActivityList } from './components/TodayNoAvatarActivityList';
import { MovementDetailSheet } from './components/MovementDetailSheet';
import {
  type MovementDetailEntry,
  getMovementDetailForStep,
} from './utils/movementLibrary';
import { ExerciseSessionRunner } from './components/ExerciseSessionRunner';
import {
  type PracticeSessionRecord,
  upsertPracticeSession,
} from './utils/practiceSessionStore';
import type {
  PlanNovaChatRequest,
  PlanNovaChatTextEvent,
} from './components/PlanNovaChatWidgets';
import {
  DISCOMFORT_AREA_CHIPS,
  type DiscomfortArea,
  EMPTY_TODAY_FILTER_CONSTRAINTS,
  type TodayFilterConstraints,
  buildNovaConstraintConfirmation,
  filterAndRankPlansWithConstraints,
  getInitialTodayNovaOptions,
  getPostFilterNovaOptions,
  getTimeOfDayNovaGreeting,
  hasActiveConstraints,
  mergeConstraints,
  parseNaturalLanguageConstraints,
} from './utils/todayNovaFilter';
import { DebugLauncherDrawer } from './components/DebugLauncherDrawer';
import {
  DEBUG_NOVA_ATTACHMENT_IMAGE_DATA_URL,
  type CycleDebugPreset,
  type DiscoverDebugOverride,
  type LocalStorageSnapshot,
  type PlanDebugDirective,
  type RunnerDebugInitialState,
  buildCycleDebugStore,
  buildDebugPlanBundle,
  captureLocalStorageSnapshot,
  restoreLocalStorageSnapshot,
} from './utils/debugScenarios';

let planNovaWidgetPromise: Promise<{
  default: typeof import('./components/PlanNovaChatWidgets').PlanNovaChatWidget;
}> | null = null;
function loadPlanNovaChatWidget() {
  if (!planNovaWidgetPromise) {
    planNovaWidgetPromise = import('./components/PlanNovaChatWidgets')
      .then((module) => ({ default: module.PlanNovaChatWidget }))
      .catch((error) => {
        planNovaWidgetPromise = null;
        throw error;
      });
  }
  return planNovaWidgetPromise;
}
const LazyPlanNovaChatWidget = React.lazy(loadPlanNovaChatWidget);

let planViewPromise: Promise<{ default: typeof import('./components/MyPlanView').MyPlanView }> | null = null;
function loadPlanView() {
  if (!planViewPromise) {
    planViewPromise = import('./components/MyPlanView')
      .then((module) => ({ default: module.MyPlanView }))
      .catch((error) => {
        planViewPromise = null;
        throw error;
      });
  }
  return planViewPromise;
}
const LazyMyPlanView = React.lazy(loadPlanView);

let discoverViewPromise: Promise<{ default: typeof import('./components/DiscoverView').DiscoverView }> | null = null;
function loadDiscoverView() {
  if (!discoverViewPromise) {
    discoverViewPromise = import('./components/DiscoverView')
      .then((module) => ({ default: module.DiscoverView }))
      .catch((error) => {
        discoverViewPromise = null;
        throw error;
      });
  }
  return discoverViewPromise;
}
const LazyDiscoverView = React.lazy(loadDiscoverView);

import mindfulWalkThumbUrl from './assets/images/mindful_walk_thumb_1793264566501.jpg';
import discoverBreathUrl from './assets/images/discover_breath_1793765860138.jpg';
import discoverTrailUrl from './assets/images/discover_trail_1793765793796.jpg';
import discoverEveningUrl from './assets/images/discover_evening_1793765838258.jpg';
import stretchPoseSvgUrl from './assets/illustrations/stretch-pose.svg';
import shoulderNeckPoseSvgUrl from './assets/illustrations/shoulder-neck-pose.svg';

// Plan Information Model
interface PlanItem {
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
  /** Structured ordered sub-activities; count and total duration are computed directly from this list */
  activities?: PlanActivityStep[];
  /** Prioritizes this starter combo in default Today suggestions unless explicitly avoided */
  featuredDefault?: boolean;
  activityKey?: string;
  place?: 'home' | 'outdoors' | 'gym';
  seatedOnly?: boolean;
  bodyAreas?: DiscomfortArea[];
  isL1Light?: boolean;
}

const LUNCH_BREAK_RESET_PLAN: PlanItem = {
  id: 'lunch-break-reset',
  title: 'Lunch break reset',
  bubblePrompt: 'How about a 3-min lunch break reset?',
  subtitle: 'A calm 3-step sequence mixing guided breathing, shoulder rolls, and an easy walk.',
  fullDescription:
    'A short midday reset combining 1 minute of calm guided breathing, 1 minute of relaxed shoulder rolls, and a 1-minute easy stroll to clear screen fatigue.',
  detailTitle: 'Lunch break reset',
  audioTitle: 'Lunch break reset',
  audioSubtitle: '3 activities · 3 min',
  tip1: 'Best window: right after lunch or between meetings to reset posture and afternoon focus.',
  tip2: 'Move smoothly from breathing into shoulder circles and a relaxed walk with zero pace pressure.',
  thumbnailUrl: mindfulWalkThumbUrl,
  mediaType: 'article',
  activityCategory: 'walk',
  durationMinutes: 3,
  featuredDefault: true,
  activityKey: 'walking',
  place: 'outdoors',
  seatedOnly: false,
  bodyAreas: ['shoulders', 'ankles', 'knees'],
  isL1Light: true,
  activities: [
    {
      id: 'lbr-guided-breathing',
      movementId: 'lbr-guided-breathing',
      name: 'Guided breathing',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'rhythm_orb',
      breathCycleSeconds: { inhale: 4, exhale: 6 },
      instruction: 'Inhale softly through your nose, then let each exhale slow down.',
    },
    {
      id: 'lbr-shoulder-rolls',
      movementId: 'lbr-shoulder-rolls',
      name: 'Shoulder rolls',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      instruction: 'Make small, relaxed circles forward and back at a comfortable pace.',
    },
    {
      id: 'lbr-easy-walk',
      movementId: 'lbr-easy-walk',
      name: 'Easy walk',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pocket_ambient',
      instruction: 'Stroll at an easy, unhurried pace around the room or nearby hallway.',
    },
  ],
};

const DEFAULT_WALK_PLAN: PlanItem = {
  id: 'walk',
  title: 'Neighborhood walk reset',
  bubblePrompt: 'How about a 15-min neighborhood walk reset?',
  subtitle: 'After lunch could be a good time—an easy stroll framed by a light warm-up and ankle release.',
  fullDescription:
    'Stepping outside for an unhurried walk helps aid light digestion, softens afternoon screen fatigue, and resets mental clarity without pushing your heart rate.',
  detailTitle: 'Neighborhood walk reset',
  audioTitle: 'Morning Tree Trail Guide',
  audioSubtitle: 'Guided walking sequence · 15 min',
  tip1: 'Best window: right after lunch (1:15 PM) to aid light digestion and mental reset.',
  tip2: 'Zero pace requirement. Walk as slowly as you like—just let your eyes rest from screens.',
  thumbnailUrl: mindfulWalkThumbUrl,
  mediaType: 'article',
  activityCategory: 'walk',
  durationMinutes: 15,
  activityKey: 'walking',
  place: 'outdoors',
  seatedOnly: false,
  bodyAreas: ['knees', 'ankles', 'hips'],
  isL1Light: false,
  activities: [
    {
      id: 'walk-ankle-circles',
      name: 'Ankle & hip warm-up',
      durationSeconds: 120,
      instruction: 'Roll each ankle gently and take a few easy standing hip circles.',
    },
    {
      id: 'walk-stroll',
      name: 'Unhurried outdoor walk',
      durationSeconds: 660,
      instruction: 'Walk at a relaxed, conversational pace and let your shoulders drop.',
    },
    {
      id: 'walk-hamstring-release',
      name: 'Standing calf & hamstring stretch',
      durationSeconds: 120,
      instruction: 'Ease into a gentle stretch on each leg for one slow minute.',
    },
  ],
};

const STRETCH_PLAN: PlanItem = {
  id: 'stretch',
  title: 'Living room stretch',
  bubblePrompt: 'How about a 5-min living room stretch?',
  subtitle: 'Gentle body reset in your living room whenever you have a quiet moment to unwind.',
  fullDescription:
    'Gentle body reset in your living room whenever you have a moment. This short guided sequence targets lower-back stiffness and tight hips from prolonged sitting—no mat, workout clothes, or floor space required.',
  detailTitle: 'Living room stretch',
  audioTitle: 'Living Room Calming Flow',
  audioSubtitle: 'Guided stretch · 5 min',
  tip1: 'No mat or workout clothes required. Stand or sit comfortably near your desk or couch.',
  tip2: 'Focus on loosening tense shoulders, neck, and lower back with deep, unhurried breaths.',
  thumbnailUrl: stretchPoseSvgUrl,
  mediaType: 'article',
  activityCategory: 'stretch',
  durationMinutes: 5,
  activityKey: 'flexibility',
  place: 'home',
  seatedOnly: false,
  bodyAreas: ['neck', 'shoulders', 'back', 'hips'],
  isL1Light: true,
  activities: [
    {
      id: 'str-neck-tilt',
      name: 'Gentle neck side tilts',
      durationSeconds: 60,
      instruction: 'Drop one ear softly toward your shoulder, 30 seconds each side.',
    },
    {
      id: 'str-chest-opener',
      name: 'Standing chest opener',
      durationSeconds: 120,
      instruction: 'Clasp hands softly behind your back and breathe into your ribs.',
    },
    {
      id: 'str-forward-fold',
      name: 'Soft knee forward fold',
      durationSeconds: 120,
      instruction: 'Bend your knees generously and let your upper back hang loose.',
    },
  ],
};

const MOBILITY_PLAN: PlanItem = {
  id: 'mobility',
  title: 'Desk break reset',
  bubblePrompt: 'How about a 10-min desk break reset?',
  subtitle: 'Light desk-side movements to ease screen stiffness from neck to ankles—no gear needed.',
  fullDescription:
    'A practical 10-minute desk-side movement sequence built for mid-work breaks: release neck and wrist tension, open a rounded upper back, wake up your legs beside your chair, and rest your eyes.',
  detailTitle: 'Desk break reset',
  audioTitle: 'Desk Break Mobility Guide',
  audioSubtitle: '9 activities · 10 min',
  tip1: 'Great for mid-afternoon when your shoulders start creeping up toward your ears.',
  tip2: 'Every move works right next to your desk—stay comfortable and unhurried.',
  thumbnailUrl: shoulderNeckPoseSvgUrl,
  mediaType: 'article',
  activityCategory: 'stretch',
  durationMinutes: 10,
  featuredDefault: true,
  activityKey: 'flexibility',
  place: 'home',
  seatedOnly: false,
  bodyAreas: ['neck', 'shoulders', 'wrists', 'back', 'knees', 'hips', 'ankles'],
  isL1Light: false,
  activities: [
    {
      id: 'desk-neck-tilts',
      movementId: 'desk-neck-tilts',
      name: 'Neck side tilts',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: true,
      poseVariant: 'neck_tilt',
      instruction: 'Drop one ear gently toward your shoulder to soften screen stiffness.',
    },
    {
      id: 'desk-shoulder-drops',
      movementId: 'desk-shoulder-drops',
      name: 'Slow shoulder drops',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'neck_tilt',
      instruction: 'Inhale your shoulders up lightly, then exhale and let them melt down.',
    },
    {
      id: 'desk-wrist-circles',
      movementId: 'desk-wrist-circles',
      name: 'Wrist & finger circles',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'side_reach',
      instruction: 'Roll both wrists slowly and spread your fingers wide to ease keyboard tightness.',
    },
    {
      id: 'desk-chest-opener',
      movementId: 'desk-chest-opener',
      name: 'Seated chest opener',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'side_reach',
      instruction: 'Clasp your hands softly behind your back and breathe into the front of your chest.',
    },
    {
      id: 'desk-seated-twist',
      movementId: 'desk-seated-twist',
      name: 'Upper-back seated twist',
      durationSeconds: 120,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: true,
      poseVariant: 'twist',
      instruction:
        'Sit tall with both feet planted flat, rest one hand across your opposite knee, and rotate your upper back smoothly from side to side with slow, unhurried breaths.',
    },
    {
      id: 'desk-sit-to-stand',
      movementId: 'desk-sit-to-stand',
      name: 'Chair sit-to-stand',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'lunge',
      instruction: 'Stand up smoothly from your chair and lower back down with easy control.',
    },
    {
      id: 'desk-calf-raises',
      movementId: 'desk-calf-raises',
      name: 'Desk calf raises',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'lunge',
      instruction: 'Rest fingertips lightly on your desk and rise onto your toes, then lower slowly.',
    },
    {
      id: 'desk-hip-circles',
      movementId: 'desk-hip-circles',
      name: 'Standing hip circles',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'twist',
      instruction: 'Place hands on your hips and draw slow, relaxed circles to loosen tight hip flexors.',
    },
    {
      id: 'desk-eye-breath',
      movementId: 'desk-eye-breath',
      name: 'Eyes-off-screen breathing',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'rhythm_orb',
      breathCycleSeconds: { inhale: 4, exhale: 6 },
      instruction: 'Look out toward a distant point and take a few slow, steady exhales before returning.',
    },
  ],
};

const YOGA_FLOW_PLAN: PlanItem = {
  id: 'yoga',
  title: 'Gentle home stretch',
  bubblePrompt: 'How about a 15-min gentle home stretch?',
  subtitle: 'Calm at-home stretching from spine to hips to unwind stiffness and settle your pace.',
  fullDescription:
    'An unhurried 15-minute home stretching routine focused on smooth breathing, spine mobility, gentle hip openers, and full-body unwinding in a small open space.',
  detailTitle: 'Gentle home stretch',
  audioTitle: 'Gentle Home Stretch Flow',
  audioSubtitle: '9 activities · 15 min',
  tip1: 'Works well in a small open space at home with no extra gear required.',
  tip2: 'Keep every stretch comfortable—prioritize steady exhales over depth.',
  thumbnailUrl: stretchPoseSvgUrl,
  mediaType: 'article',
  activityCategory: 'stretch',
  durationMinutes: 15,
  featuredDefault: true,
  activityKey: 'yoga',
  place: 'home',
  seatedOnly: false,
  bodyAreas: ['back', 'hips', 'shoulders', 'knees', 'wrists'],
  isL1Light: false,
  activities: [
    {
      id: 'home-ribcage-breath',
      movementId: 'home-ribcage-breath',
      name: 'Standing ribcage breath',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'rhythm_orb',
      breathCycleSeconds: { inhale: 4, exhale: 6 },
      instruction: 'Rest both hands lightly on your lower ribs and take slow, grounding breaths.',
    },
    {
      id: 'home-cat-cow',
      movementId: 'home-cat-cow',
      name: 'Cat-cow spine wave',
      durationSeconds: 120,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'fold',
      instruction: 'Gently arch and round your back in sync with your breath to warm up your spine.',
    },
    {
      id: 'home-thread-needle',
      movementId: 'home-thread-needle',
      name: 'Thread the needle',
      durationSeconds: 120,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: true,
      poseVariant: 'twist',
      instruction: 'Slide one arm softly underneath your chest to release upper-back tightness, 1 minute per side.',
    },
    {
      id: 'home-low-lunge',
      movementId: 'home-low-lunge',
      name: 'Low lunge hip opener',
      durationSeconds: 120,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: true,
      poseVariant: 'lunge',
      instruction:
        'Step one foot forward into a comfortable low lunge and let your hips soften forward, holding steadily on each side to unwind stiffness from sitting.',
    },
    {
      id: 'home-half-split',
      movementId: 'home-half-split',
      name: 'Half-split hamstring stretch',
      durationSeconds: 120,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: true,
      poseVariant: 'fold',
      instruction: 'Straighten your front leg softly with toes lifted to lengthen the back of your thigh.',
    },
    {
      id: 'home-butterfly-fold',
      movementId: 'home-butterfly-fold',
      name: 'Seated butterfly fold',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'fold',
      instruction: 'Bring the soles of your feet together and lean slightly forward with relaxed shoulders.',
    },
    {
      id: 'home-side-stretch',
      movementId: 'home-side-stretch',
      name: 'Seated side stretch',
      durationSeconds: 120,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: true,
      poseVariant: 'side_reach',
      instruction: 'Reach one arm gently overhead and tilt sideways, switching sides halfway through.',
    },
    {
      id: 'home-figure-four',
      movementId: 'home-figure-four',
      name: 'Supine figure-four stretch',
      durationSeconds: 120,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: true,
      poseVariant: 'lunge',
      instruction: 'Lie back, cross one ankle over the opposite thigh, and hug in softly for 1 minute each side.',
    },
    {
      id: 'home-childs-pose',
      movementId: 'home-childs-pose',
      name: 'Child’s pose unwind',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'rhythm_orb',
      breathCycleSeconds: { inhale: 4, exhale: 6 },
      instruction: 'Sink your hips back toward your heels, rest your forehead down, and breathe slowly to close.',
    },
  ],
};

const CYCLING_PLAN: PlanItem = {
  id: 'cycling',
  title: 'Easy outdoor spin',
  bubblePrompt: 'How about a 15-min easy outdoor spin?',
  subtitle: 'A relaxed outdoor ride at conversational pace with a brief warm-up and leg cool-down.',
  fullDescription:
    'A low-pressure 15-minute ride focused on smooth cadence and fresh air rather than speed or elevation, bookended by quick joint prep and a quad stretch.',
  detailTitle: 'Easy outdoor spin',
  audioTitle: 'Unhurried Ride Notes',
  audioSubtitle: 'Cycling notes · 15 min',
  tip1: 'Keep the gears light so your legs feel warm rather than taxed.',
  tip2: 'Stick to a familiar flat loop for an easy start.',
  thumbnailUrl: discoverTrailUrl,
  mediaType: 'article',
  activityCategory: 'other',
  durationMinutes: 15,
  activityKey: 'cycling',
  place: 'outdoors',
  seatedOnly: false,
  bodyAreas: ['knees', 'hips', 'ankles'],
  isL1Light: false,
  activities: [
    {
      id: 'cyc-warmup',
      name: 'Ankle & knee warm-up',
      durationSeconds: 120,
      instruction: 'Take easy joint circles before hopping onto the bike.',
    },
    {
      id: 'cyc-spin',
      name: 'Relaxed flat spin',
      durationSeconds: 660,
      instruction: 'Stay in a light gear with smooth, unhurried pedaling.',
    },
    {
      id: 'cyc-quad-stretch',
      name: 'Standing quad stretch',
      durationSeconds: 120,
      instruction: 'Rest one hand on the saddle and stretch each leg gently.',
    },
  ],
};

const STRENGTH_HOME_PLAN: PlanItem = {
  id: 'strength-home',
  title: 'Bodyweight home circuit',
  bubblePrompt: 'How about a 15-min bodyweight home circuit?',
  subtitle: 'A steady, low-impact strength sequence right in your living room with no gear needed.',
  fullDescription:
    'A calm 15-minute bodyweight strength sequence using slow squats, wall push-ups, and glute bridges at your own pace.',
  detailTitle: 'Bodyweight home circuit',
  audioTitle: 'Steady Strength Guide',
  audioSubtitle: 'Bodyweight strength · 15 min',
  tip1: 'Take full rests between sets—form and comfort come first.',
  tip2: 'No dumbbells required; a chair or wall is plenty for support.',
  thumbnailUrl: shoulderNeckPoseSvgUrl,
  mediaType: 'article',
  activityCategory: 'other',
  durationMinutes: 15,
  activityKey: 'strength',
  place: 'home',
  seatedOnly: false,
  bodyAreas: ['knees', 'hips', 'shoulders', 'wrists'],
  isL1Light: false,
  activities: [
    {
      id: 'strh-march',
      name: 'Light warm-up march',
      durationSeconds: 180,
      instruction: 'March in place softly and swing your arms to warm up.',
    },
    {
      id: 'strh-circuit',
      name: 'Squats & wall push-ups',
      durationSeconds: 540,
      instruction: 'Alternate slow bodyweight squats and wall push-ups with easy rests.',
    },
    {
      id: 'strh-cooldown',
      name: 'Glute bridge & stretch',
      durationSeconds: 180,
      instruction: 'Finish with gentle bridges and a relaxed knee-to-chest hold.',
    },
  ],
};

const GYM_STRENGTH_PLAN: PlanItem = {
  id: 'strength-gym',
  title: 'Easy gym circuit',
  bubblePrompt: 'How about a 25-min easy gym circuit?',
  subtitle: 'A straightforward machine or light-weight gym session without rushing.',
  fullDescription:
    'A relaxed 25-minute gym session covering light rows, presses, and leg work with comfortable rest intervals.',
  detailTitle: 'Easy gym circuit',
  audioTitle: 'Calm Gym Session Notes',
  audioSubtitle: 'Gym strength · 25 min',
  tip1: 'Start with a lighter weight than you think you need for the first set.',
  tip2: 'Stop with a couple of comfortable reps left in reserve.',
  thumbnailUrl: discoverEveningUrl,
  mediaType: 'article',
  activityCategory: 'other',
  durationMinutes: 25,
  activityKey: 'strength',
  place: 'gym',
  seatedOnly: false,
  bodyAreas: ['back', 'knees', 'shoulders', 'wrists'],
  isL1Light: false,
  activities: [
    {
      id: 'gym-warmup',
      name: 'Treadmill or bike warm-up',
      durationSeconds: 300,
      instruction: 'Five easy minutes at a light conversational pace.',
    },
    {
      id: 'gym-machines',
      name: 'Light push-pull-legs circuit',
      durationSeconds: 900,
      instruction: 'Two comfortable sets each of seated row, chest press, and leg press.',
    },
    {
      id: 'gym-cooldown',
      name: 'Full-body cool-down stretch',
      durationSeconds: 300,
      instruction: 'Loosen shoulders, back, and hips before heading out.',
    },
  ],
};

const BREATH_RESET_PLAN: PlanItem = {
  id: 'breath',
  title: 'Seated breath reset',
  bubblePrompt: 'How about a 3-min seated breath reset?',
  subtitle: 'A quiet pause right where you are to slow your heart rate and clear your head.',
  fullDescription:
    'A quiet pause right where you are to slow your heart rate and clear your head. Lengthening each exhale gently signals physical safety to your nervous system whenever the day starts feeling rushed.',
  detailTitle: 'Seated breath reset',
  audioTitle: 'Steady Horizon Breathing',
  audioSubtitle: 'Guided breathing notes · 3 min',
  tip1: 'Keep your feet flat on the floor and let your hands rest heavy on your lap.',
  tip2: 'Make each exhale slightly longer than your inhale to signal calm to your nervous system.',
  thumbnailUrl: discoverBreathUrl,
  mediaType: 'article',
  activityCategory: 'other',
  durationMinutes: 3,
  activityKey: 'breathing',
  place: 'home',
  seatedOnly: true,
  bodyAreas: [],
  isL1Light: true,
  activities: [
    {
      id: 'br-posture',
      movementId: 'br-posture',
      name: 'Shoulder drop & posture check',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      instruction: 'Plant both feet flat and let your jaw and shoulders unclench.',
    },
    {
      id: 'br-exhale',
      movementId: 'br-exhale',
      name: 'Slow 4-6 exhale breathing',
      durationSeconds: 120,
      mode: 'timer',
      guidance: 'rhythm_orb',
      breathCycleSeconds: { inhale: 4, exhale: 6 },
      instruction: 'Inhale gently for 4 counts, then exhale smoothly for 6 counts.',
    },
  ],
};

const TAI_CHI_PLAN: PlanItem = {
  id: 'tai-chi-flow',
  title: 'Tai chi cloud hands flow',
  bubblePrompt: 'How about a 6-min tai chi cloud hands flow?',
  subtitle: 'Slow, rooted weight shifts and flowing arm circles to calm tension without strain.',
  fullDescription:
    'A gentle 6-minute Eastern mindful movement flow combining seated eight-brocade breathing with unhurried Tai Chi cloud hands.',
  detailTitle: 'Tai chi cloud hands flow',
  audioTitle: 'Mindful Tai Chi Flow',
  audioSubtitle: '2 activities · 6 min',
  tip1: 'Keep your knees soft and move from your waist rather than forcing your shoulders.',
  tip2: 'Let your breath stay smooth and natural throughout every shift.',
  thumbnailUrl: shoulderNeckPoseSvgUrl,
  mediaType: 'article',
  activityCategory: 'stretch',
  durationMinutes: 6,
  activityKey: 'taichi',
  place: 'home',
  seatedOnly: false,
  bodyAreas: ['shoulders', 'hips', 'knees'],
  isL1Light: true,
  activities: [
    {
      id: 'tc-cloud-hands',
      movementId: 'tc-cloud-hands',
      name: 'Tai chi cloud hands',
      durationSeconds: 180,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'twist',
      instruction: 'Shift weight smoothly from side to side while sweeping your hands in slow, soft arcs.',
    },
    {
      id: 'tc-seated-brocade',
      movementId: 'tc-seated-brocade',
      name: 'Seated eight-brocade reach',
      durationSeconds: 180,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'side_reach',
      instruction: 'Interlace your fingers, press gently overhead on an inhale, and soften down on the exhale.',
    },
  ],
};

const ENERGY_RELEASE_PLAN: PlanItem = {
  id: 'energy-release-flow',
  title: 'Upbeat energy release',
  bubblePrompt: 'How about a 6-min upbeat energy release?',
  subtitle: 'Light rhythmic stepping and arm swings right where you stand to shake off sluggishness.',
  fullDescription:
    'A quick 6-minute energy lift mixing a gentle march in place with an easy rhythmic sway to refresh mood and circulation.',
  detailTitle: 'Upbeat energy release',
  audioTitle: 'Gentle Rhythm Lift',
  audioSubtitle: '2 activities · 6 min',
  tip1: 'Keep the tempo comfortable—just enough bounce to wake up your legs and posture.',
  tip2: 'Works barefoot or in sneakers with zero extra space required.',
  thumbnailUrl: discoverEveningUrl,
  mediaType: 'article',
  activityCategory: 'walk',
  durationMinutes: 6,
  activityKey: 'energyrelease',
  place: 'home',
  seatedOnly: false,
  bodyAreas: ['knees', 'ankles', 'hips'],
  isL1Light: true,
  activities: [
    {
      id: 'er-gentle-march',
      movementId: 'er-gentle-march',
      name: 'Gentle march in place',
      durationSeconds: 180,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'lunge',
      instruction: 'Lift each knee comfortably in rhythm and let your arms swing loosely.',
    },
    {
      id: 'er-rhythm-sway',
      movementId: 'er-rhythm-sway',
      name: 'Easy rhythm sway',
      durationSeconds: 180,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'side_reach',
      instruction: 'Step side to side lightly and roll your shoulders to release pent-up tension.',
    },
  ],
};

const DESK_SEATED_RELEASE_PLAN: PlanItem = {
  id: 'desk-seated-release',
  title: 'Seated neck & back release',
  bubblePrompt: 'How about a 3-min seated neck & back release?',
  subtitle: 'Discreet seated neck, shoulder, and upper-back moves right at your desk.',
  fullDescription:
    'A discreet 3-minute desk sequence to ease tight neck, shoulder, and upper-back tension from prolonged sitting—no standing up or extra room needed.',
  detailTitle: 'Seated neck & back release',
  audioTitle: 'Seated Desk Release',
  audioSubtitle: '3 activities · 3 min',
  tip1: 'Keep both feet planted flat and let your shoulders drop away from your ears.',
  tip2: 'Move gently within a comfortable range; zero extra space or standing required.',
  thumbnailUrl: shoulderNeckPoseSvgUrl,
  mediaType: 'article',
  activityCategory: 'stretch',
  durationMinutes: 3,
  activityKey: 'flexibility',
  place: 'home',
  seatedOnly: true,
  bodyAreas: ['neck', 'shoulders', 'back'],
  isL1Light: true,
  activities: [
    {
      id: 'dsr-neck-tilts',
      movementId: 'desk-neck-tilts',
      name: 'Neck side tilts',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: true,
      poseVariant: 'neck_tilt',
      instruction: 'Drop one ear softly toward your shoulder to ease side-of-neck stiffness.',
    },
    {
      id: 'dsr-shoulder-drops',
      movementId: 'desk-shoulder-drops',
      name: 'Slow shoulder drops',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'neck_tilt',
      instruction: 'Inhale your shoulders up lightly, then exhale and let them melt down.',
    },
    {
      id: 'dsr-seated-twist',
      movementId: 'desk-seated-twist',
      name: 'Upper-back seated twist',
      durationSeconds: 60,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: true,
      poseVariant: 'twist',
      instruction: 'Rest one hand on your opposite knee and turn your upper back gently side to side.',
    },
  ],
};

const SEATED_CHAIR_YOGA_PLAN: PlanItem = {
  id: 'seated-chair-yoga',
  title: 'Seated chair yoga',
  bubblePrompt: 'How about a 5-min seated chair yoga flow?',
  subtitle: 'Gentle seated stretches to open your spine and hips right from your chair.',
  fullDescription:
    'A calm 5-minute chair yoga sequence combining seated cat-cow, easy side reaches, and a grounded hip release without leaving your seat.',
  detailTitle: 'Seated chair yoga',
  audioTitle: 'Seated Chair Yoga',
  audioSubtitle: '3 activities · 5 min',
  tip1: 'Sit tall near the front half of your chair with both feet resting flat on the floor.',
  tip2: 'Move slowly with your breath—no mat or standing space needed.',
  thumbnailUrl: stretchPoseSvgUrl,
  mediaType: 'article',
  activityCategory: 'stretch',
  durationMinutes: 5,
  activityKey: 'yoga',
  place: 'home',
  seatedOnly: true,
  bodyAreas: ['hips', 'back', 'shoulders'],
  isL1Light: true,
  activities: [
    {
      id: 'scy-cat-cow',
      movementId: 'seated-cat-cow',
      name: 'Seated cat-cow',
      durationSeconds: 90,
      mode: 'timer',
      guidance: 'pose_loop',
      poseVariant: 'fold',
      instruction: 'Rest hands on knees; arch your chest gently on an inhale, then round softly on the exhale.',
    },
    {
      id: 'scy-side-reach',
      movementId: 'seated-side-reach',
      name: 'Seated side reach',
      durationSeconds: 90,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: true,
      poseVariant: 'side_reach',
      instruction: 'Lift one arm overhead and lean comfortably to lengthen your side body.',
    },
    {
      id: 'scy-hip-release',
      movementId: 'seated-hip-release',
      name: 'Seated figure-four release',
      durationSeconds: 120,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: true,
      poseVariant: 'lunge',
      instruction: 'Cross one ankle softly over the opposite knee and breathe slowly into your outer hip.',
    },
  ],
};

const MOVEMENT_SUGGESTION_POOL: PlanItem[] = [
  LUNCH_BREAK_RESET_PLAN,
  DESK_SEATED_RELEASE_PLAN,
  BREATH_RESET_PLAN,
  SEATED_CHAIR_YOGA_PLAN,
  STRETCH_PLAN,
  TAI_CHI_PLAN,
  ENERGY_RELEASE_PLAN,
  MOBILITY_PLAN,
  YOGA_FLOW_PLAN,
  CYCLING_PLAN,
  DEFAULT_WALK_PLAN,
  STRENGTH_HOME_PLAN,
  GYM_STRENGTH_PLAN,
];

function inferBodyAreasFromGoalMovements(
  text: string
): Array<'neck' | 'shoulders' | 'back' | 'knees' | 'wrists' | 'hips' | 'ankles'> {
  const lower = text.toLowerCase();
  const areas = new Set<
    'neck' | 'shoulders' | 'back' | 'knees' | 'wrists' | 'hips' | 'ankles'
  >();
  if (/\b(neck|trap|cervical)\b/.test(lower)) areas.add('neck');
  if (/\b(shoulder|chest|trap|arm)\b/.test(lower)) areas.add('shoulders');
  if (/\b(back|spine|twist|cat-cow)\b/.test(lower)) areas.add('back');
  if (/\b(wrist|hand|forearm)\b/.test(lower)) areas.add('wrists');
  if (/\b(knee|squat|lunge|walk|march)\b/.test(lower)) areas.add('knees');
  if (/\b(hip|glute)\b/.test(lower)) areas.add('hips');
  if (/\b(ankle|heel|calf|walk)\b/.test(lower)) areas.add('ankles');
  return Array.from(areas);
}

function buildGoalRoutinePlanItem(
  commitment: PhaseCommitmentRecord | null | undefined,
  isUserGoal: boolean
): PlanItem | null {
  if (!isUserGoal || !hasConfirmedPhaseCommitment(commitment)) return null;
  if (!commitment.whatYouDo && (!commitment.movements || commitment.movements.length === 0)) {
    return null;
  }

  const durationMinutes =
    typeof commitment.durationMinutes === 'number' && commitment.durationMinutes > 0
      ? Math.round(commitment.durationMinutes)
      : 3;
  const whatLabel = commitment.whatYouDo?.trim() || `${durationMinutes}-min seated desk release`;
  const title = whatLabel.charAt(0).toUpperCase() + whatLabel.slice(1);
  const whenCue = commitment.whenCue?.trim() || 'weekday afternoon work breaks';
  const seatedOnly = commitment.seatedOnly ?? /\b(seated|chair|desk)\b/i.test(whatLabel);
  const rawMovements =
    commitment.movements && commitment.movements.length > 0
      ? commitment.movements
      : [
          { name: 'Upper trap stretch', durationSeconds: Math.round((durationMinutes * 60) / 3) },
          { name: 'Chest opener', durationSeconds: Math.round((durationMinutes * 60) / 3) },
          { name: 'Wrist release', durationSeconds: Math.round((durationMinutes * 60) / 3) },
        ];

  const activities: PlanActivityStep[] = rawMovements.map((move, idx) => {
    const lower = move.name.toLowerCase();
    const poseVariant: PlanActivityStep['poseVariant'] = lower.includes('chest')
      ? 'side_reach'
      : lower.includes('wrist')
      ? 'fold'
      : lower.includes('twist')
      ? 'twist'
      : 'neck_tilt';
    const secs =
      typeof move.durationSeconds === 'number' && move.durationSeconds > 0
        ? Math.round(move.durationSeconds)
        : Math.max(20, Math.round((durationMinutes * 60) / rawMovements.length));
    return {
      id: `goal-move-${idx}-${lower.replace(/[^a-z0-9]+/g, '-')}`,
      movementId: `goal-move-${idx}`,
      name: move.name,
      durationSeconds: secs,
      mode: 'timer',
      guidance: 'pose_loop',
      switchSides: lower.includes('trap') || lower.includes('neck') || lower.includes('wrist'),
      poseVariant,
      instruction: lower.includes('trap')
        ? 'Tilt one ear gently toward your shoulder while letting the opposite shoulder soften down.'
        : lower.includes('chest')
        ? 'Roll your shoulders back and open across your collarbones with an easy breath.'
        : lower.includes('wrist')
        ? 'Circle your wrists slowly and extend each forearm gently to release desk tension.'
        : 'Move slowly within a comfortable range and keep your breath relaxed.',
    };
  });

  const combinedText = `${commitment.summary} ${whatLabel} ${rawMovements
    .map((m) => m.name)
    .join(' ')}`;

  return {
    id: 'goal-active-routine',
    title,
    bubblePrompt: `Ready for your ${whatLabel.toLowerCase()}?`,
    subtitle: `Part of ${commitment.summary} · ${whenCue}.`,
    fullDescription: `A ${durationMinutes}-minute routine tailored to your ${commitment.summary} plan during ${whenCue.toLowerCase()}.`,
    detailTitle: title,
    audioTitle: commitment.summary,
    audioSubtitle: `${activities.length} activities · ${durationMinutes} min`,
    tip1: seatedOnly
      ? 'Stay comfortably seated with both feet flat and let your shoulders drop.'
      : 'Keep the pace unhurried and comfortable throughout.',
    tip2: `Designed for your ${whenCue.toLowerCase()}.`,
    thumbnailUrl: shoulderNeckPoseSvgUrl,
    mediaType: 'article',
    activityCategory: /\bwalk\b/i.test(combinedText) ? 'walk' : 'stretch',
    durationMinutes,
    activityKey: /\bwalk\b/i.test(combinedText) ? 'walking' : 'flexibility',
    place: seatedOnly ? 'home' : 'outdoors',
    seatedOnly,
    bodyAreas: inferBodyAreasFromGoalMovements(combinedText),
    isL1Light: true,
    activities,
  };
}

function extractActiveGoalContext(
  commitment: PhaseCommitmentRecord | null | undefined,
  isUserGoal: boolean
): ActiveGoalRecommendationContext | null {
  if (!isUserGoal || !hasConfirmedPhaseCommitment(commitment)) return null;
  return {
    focus: commitment.summary,
    whatYouDo: commitment.whatYouDo ?? commitment.strategies?.[0]?.regularAction ?? null,
    whenCue: commitment.whenCue ?? commitment.strategies?.[0]?.cueTiming ?? null,
    movements: commitment.movements?.map((m) => m.name) ?? [],
    durationMinutes: commitment.durationMinutes ?? null,
    seatedOnly: commitment.seatedOnly ?? null,
  };
}

const TOMORROW_WALK_PLAN: PlanItem = {
  id: 'tomorrow',
  title: 'Tomorrow morning walk',
  bubblePrompt: 'Move your walk to tomorrow morning?',
  subtitle: 'Rescheduled for tomorrow morning. Take today to rest without guilt.',
  fullDescription:
    'Rescheduled for tomorrow morning. Giving yourself room to rest today keeps your weekly rhythm sustainable without guilt—your walk window is softly queued for tomorrow morning.',
  detailTitle: 'Tomorrow morning walk',
  audioTitle: 'Quiet Evening Wind-down Notes',
  audioSubtitle: 'Gentle pacing overview · 15 min',
  tip1: 'Planned for tomorrow at 9:30 AM before your calendar fills up.',
  tip2: 'Today is officially a recharge window. Rest is an essential part of the journey.',
  thumbnailUrl: discoverTrailUrl,
  mediaType: 'article',
  activityCategory: 'walk',
  durationMinutes: 15,
  activityKey: 'walking',
  place: 'outdoors',
  activities: [
    {
      id: 'tmw-warmup',
      name: 'Gentle ankle warm-up',
      durationSeconds: 120,
      instruction: 'Wake up your calves and ankles before stepping outside.',
    },
    {
      id: 'tmw-walk',
      name: 'Easy morning stroll',
      durationSeconds: 660,
      instruction: 'Enjoy fresh morning light at an unhurried pace.',
    },
    {
      id: 'tmw-stretch',
      name: 'Post-walk calf stretch',
      durationSeconds: 120,
      instruction: 'Take one relaxed minute per side when you return.',
    },
  ],
};

const REST_DAY_PLAN: PlanItem = {
  id: 'rest',
  title: 'Mindful rest day',
  bubblePrompt: 'How about taking a gentle rest day?',
  subtitle: 'Activity paused for today. Give yourself permission to unwind completely.',
  fullDescription:
    'Activity paused for today. Give yourself permission to unwind completely—recovery days protect long-term energy and keep movement feeling welcoming rather than obligatory.',
  detailTitle: 'Rest & Recovery Day',
  audioTitle: 'Gentle Evening Rest Guide',
  audioSubtitle: 'Restorative notes • 20 min',
  tip1: 'Stay hydrated and give your body space to recuperate.',
  tip2: 'No checklists tonight. Nova will check back in tomorrow morning.',
  thumbnailUrl: discoverEveningUrl,
  mediaType: 'article',
  activityCategory: 'rest',
  durationMinutes: 0,
};

const REST_DAY_BUBBLE_BODY = 'It’s okay to slow down. I’m here with you.';

const REST_DAY_COPY = {
  overlayTitle: 'Take today at your own pace.',
  overlaySubtitle: 'There’s no rush. Rest is part of taking care of yourself.',
  resumeLabel: 'Resume',
  bubbleBody: REST_DAY_BUBBLE_BODY,
  bubbleAriaLabel: `Nova: ${REST_DAY_BUBBLE_BODY} View your paused plans.`,
} as const;

const SKIP_TASK_COPY = {
  overlayTitle: 'Saved for another day.',
  overlaySubtitle: 'It’s okay to skip this one. You can come back whenever you’re ready.',
  resumeLabel: 'Resume',
} as const;

const ALL_SKIPPED_BUBBLE_BODY = 'No pressure today. I’m here whenever you’re ready.';

const ALL_SKIPPED_BUBBLE_COPY = {
  bubbleBody: ALL_SKIPPED_BUBBLE_BODY,
  bubbleAriaLabel: `Nova: ${ALL_SKIPPED_BUBBLE_BODY} View your skipped plans.`,
} as const;

interface CardPausedOverlayProps {
  mode: 'rest' | 'skipped' | null;
  isCenterCard: boolean;
  shouldReduceMotion: boolean;
  onResume: () => void;
}

function CardPausedOverlay({
  mode,
  isCenterCard,
  shouldReduceMotion,
  onResume,
}: CardPausedOverlayProps) {
  const copy = mode === 'rest' ? REST_DAY_COPY : SKIP_TASK_COPY;

  return (
    <AnimatePresence initial={false}>
      {mode !== null && (
        <motion.div
          key="card-paused-overlay"
          data-card-paused-overlay={mode}
          data-card-rest-overlay={mode === 'rest' ? 'true' : undefined}
          data-card-skip-overlay={mode === 'skipped' ? 'true' : undefined}
          data-rest-center={isCenterCard ? 'true' : 'false'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.18,
            ease: 'easeOut',
          }}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            background: 'rgba(255, 255, 255, 0.78)',
            backdropFilter: 'blur(3px)',
            WebkitBackdropFilter: 'blur(3px)',
            zIndex: 35,
          }}
          className={`flex flex-col items-center justify-center px-[24px] text-center ${
            isCenterCard ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {isCenterCard && (
            <div className="flex flex-col items-center justify-center w-full">
              <h3
                style={{
                  fontSize: '18px',
                  fontWeight: 600,
                  lineHeight: '25px',
                  color: '#514D60',
                  margin: 0,
                }}
                className="text-center"
              >
                {copy.overlayTitle}
              </h3>
              <p
                style={{
                  marginTop: '8px',
                  fontSize: '13px',
                  fontWeight: 400,
                  lineHeight: '20px',
                  color: '#817B8E',
                  maxWidth: '230px',
                  marginBottom: 0,
                }}
                className="text-center"
              >
                {copy.overlaySubtitle}
              </p>
              <button
                type="button"
                data-card-action={mode === 'rest' ? 'restart-rest-day' : 'resume-skipped-task'}
                onClick={(e) => {
                  e.stopPropagation();
                  onResume();
                }}
                style={{
                  marginTop: '18px',
                  minWidth: '88px',
                  height: '44px',
                }}
                className="genki-mobile-control genki-mobile-restart flex items-center justify-center bg-transparent border-0 p-0 cursor-pointer transition-opacity duration-150 active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#766D98] rounded-[16px]"
              >
                <span
                  style={{
                    height: '44px',
                    minWidth: '88px',
                    paddingLeft: '20px',
                    paddingRight: '20px',
                    borderRadius: '12px',
                    background: '#EEEDF6',
                    border: '1px solid rgba(118, 109, 152, 0.18)',
                    fontSize: '15px',
                    fontWeight: 600,
                    color: '#514C8C',
                    boxShadow: 'none',
                  }}
                  className="inline-flex items-center justify-center whitespace-nowrap"
                >
                  {copy.resumeLabel}
                </span>
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface SuggestionMediaThumbnailProps {
  src: string;
  title: string;
  mediaType: 'article';
  compact?: boolean;
  squareSize?: number;
  isHiddenForTransition?: boolean;
  isInteractive: boolean;
  buttonRef?: React.Ref<HTMLButtonElement>;
  didSwipeCarouselRef: React.MutableRefObject<boolean>;
  lastCarouselSwipeTimeRef: React.MutableRefObject<number>;
  onOpenDetail: () => void;
}

function SuggestionMediaThumbnail({
  src,
  title,
  compact = false,
  squareSize,
  isHiddenForTransition = false,
  isInteractive,
  buttonRef,
  didSwipeCarouselRef,
  lastCarouselSwipeTimeRef,
  onOpenDetail,
}: SuggestionMediaThumbnailProps) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const imgElRef = useRef<HTMLImageElement>(null);
  const pressOriginRef = useRef<{ x: number; y: number; movedOver8px: boolean } | null>(null);

  useEffect(() => {
    setImgError(false);
    const el = imgElRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [src]);

  const width = squareSize ?? (compact ? 72 : 80);
  const height = squareSize ?? (compact ? 60 : 64);
  const borderRadius = squareSize ? '11px' : '12px';

  return (
    <button
      ref={buttonRef}
      type="button"
      tabIndex={isInteractive ? 0 : -1}
      data-card-action="open-media-detail"
      aria-label={`View details: ${title}`}
      onPointerDown={(e) => {
        pressOriginRef.current = { x: e.clientX, y: e.clientY, movedOver8px: false };
      }}
      onPointerMove={(e) => {
        if (!pressOriginRef.current) return;
        const dist = Math.hypot(
          e.clientX - pressOriginRef.current.x,
          e.clientY - pressOriginRef.current.y
        );
        if (dist > 8) {
          pressOriginRef.current.movedOver8px = true;
        }
      }}
      onTouchStart={(e) => {
        const touch = e.touches[0];
        if (!touch) return;
        pressOriginRef.current = { x: touch.clientX, y: touch.clientY, movedOver8px: false };
      }}
      onTouchMove={(e) => {
        if (!pressOriginRef.current) return;
        const touch = e.touches[0];
        if (!touch) return;
        const dist = Math.hypot(
          touch.clientX - pressOriginRef.current.x,
          touch.clientY - pressOriginRef.current.y
        );
        if (dist > 8) {
          pressOriginRef.current.movedOver8px = true;
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        const origin = pressOriginRef.current;
        pressOriginRef.current = null;
        const movedFromOrigin =
          origin &&
          (origin.movedOver8px ||
            (e.clientX !== 0 &&
              e.clientY !== 0 &&
              Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 8));
        if (
          !isInteractive ||
          movedFromOrigin ||
          didSwipeCarouselRef.current ||
          performance.now() - lastCarouselSwipeTimeRef.current < 240
        ) {
          e.preventDefault();
          return;
        }
        onOpenDetail();
      }}
      style={{
        width: `${width}px`,
        height: `${height}px`,
        borderRadius,
      }}
      className={`genki-mobile-focus relative shrink-0 overflow-hidden bg-[#EBEBF0] border border-black/[0.06] shadow-[0_2px_8px_rgba(38,38,63,0.06)] group active:scale-[0.97] transition-transform select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE] ${
        isInteractive ? 'cursor-pointer pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <div
        className={`w-full h-full relative ${
          isHiddenForTransition ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {!imgError ? (
          <img
            ref={imgElRef}
            src={src}
            alt={title}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
            className={`w-full h-full object-cover object-center transition-opacity duration-200 group-hover:scale-105 ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : (
          <div
            data-testid="media-thumb-fallback"
            className="w-full h-full bg-[#EAEAF0] flex items-center justify-center text-[#8E8E93]"
          >
            <FileText className="w-5 h-5 stroke-[1.8]" aria-hidden="true" />
          </div>
        )}

        {/* Overlay indicator: bottom-right 18px expand icon for all guide/article media */}
        {!imgError && (
          <div
            data-thumb-badge="article"
            style={{ width: '18px', height: '18px', right: '5px', bottom: '5px' }}
            className="absolute rounded-[5px] bg-black/36 backdrop-blur-[2px] flex items-center justify-center pointer-events-none"
          >
            <Maximize2
              style={{ width: '10px', height: '10px' }}
              className="text-white stroke-[2.3]"
              aria-hidden="true"
            />
          </div>
        )}
      </div>
    </button>
  );
}

interface SuggestionCardItemState {
  id: string;
  /** Stable per-task-instance identifier for deduplicating Today completions & Undo without guessing by date+slot */
  taskInstanceId: string;
  /** Exact unified TaskCompletionRecord.id written when this card was completed */
  completedRecordId?: string | null;
  /** Original plan ID before any Plan B / alternative replacement */
  originalPlanId?: string;
  /** Plan IDs replaced on this same logical task instance */
  replacedFromPlanIds?: string[];
  plan: PlanItem;
  planState: 'suggested' | 'accepted' | 'completed';
  showPlanBHint: boolean;
  isSkipped?: boolean;
}

const preloadedPlanImages = new Set<string>();

function preloadPlanThumbnail(src: string): Promise<void> {
  if (!src || preloadedPlanImages.has(src) || typeof Image === 'undefined') {
    if (src) preloadedPlanImages.add(src);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (ok) preloadedPlanImages.add(src);
      resolve();
    };
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(() => finish(true));
      } else {
        finish(true);
      }
    };
    img.onerror = () => finish(false);
    img.src = src;
    if (img.complete) {
      finish(img.naturalWidth > 0);
    } else {
      window.setTimeout(() => finish(false), 700);
    }
  });
}

const CARD_UPDATE_SPARKLES = [
  { left: '3.8%', top: '24%', size: 12, delayMs: 180, color: '#A18ACD', nudgeX: 0, nudgeY: 0 },
  { left: '38%', top: '11%', size: 10, delayMs: 280, color: '#B9A3E2', nudgeX: 0, nudgeY: 0 },
  { left: '16%', top: '46%', size: 15, delayMs: 340, color: '#C5B4EB', nudgeX: 0, nudgeY: 0 },
  { left: '70%', top: '12%', size: 14, delayMs: 390, color: '#C5B4EB', nudgeX: 0, nudgeY: 0 },
  { left: '26%', top: '65%', size: 11, delayMs: 470, color: '#A18ACD', nudgeX: 0, nudgeY: 0 },
  { left: '77%', top: '45%', size: 13, delayMs: 560, color: '#A18ACD', nudgeX: 0, nudgeY: 0 },
  { left: '89%', top: '58%', size: 10, delayMs: 670, color: '#B9A3E2', nudgeX: 0, nudgeY: 0 },
  { left: '10%', top: '84%', size: 14, delayMs: 740, color: '#B9A3E2', nudgeX: 0, nudgeY: 0 },
  { left: '90%', top: '84%', size: 12, delayMs: 820, color: '#C5B4EB', nudgeX: 0, nudgeY: 0 },
] as const;

interface CardStaticThumbPreviewProps {
  src: string;
  title: string;
  squareSize?: number;
}

function CardStaticThumbPreview({ src, title, squareSize = 40 }: CardStaticThumbPreviewProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      style={{
        width: `${squareSize}px`,
        height: `${squareSize}px`,
        borderRadius: '11px',
      }}
      className="relative shrink-0 overflow-hidden bg-[#EBEBF0] border border-black/[0.06] shadow-[0_2px_8px_rgba(38,38,63,0.06)] select-none"
    >
      {!imgError ? (
        <>
          <img
            src={src}
            alt={title}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center"
          />
          <div
            style={{ width: '18px', height: '18px', right: '5px', bottom: '5px' }}
            className="absolute rounded-[5px] bg-black/36 backdrop-blur-[2px] flex items-center justify-center pointer-events-none"
          >
            <Maximize2
              style={{ width: '10px', height: '10px' }}
              className="text-white stroke-[2.3]"
              aria-hidden="true"
            />
          </div>
        </>
      ) : (
        <div className="w-full h-full bg-[#EAEAF0] flex items-center justify-center text-[#8E8E93]">
          <FileText className="w-5 h-5 stroke-[1.8]" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

interface CardWipeAnimState {
  cardId: string;
  runId: number;
  oldPlan: PlanItem;
  newPlan: PlanItem;
}

interface CardContentWipeRowProps {
  displayPlan: PlanItem;
  wipeAnim: CardWipeAnimState | null;
  shouldReduceMotion: boolean;
  isCenterCard: boolean;
  cardState: 'suggested' | 'accepted' | 'completed';
  variant?: 'default' | 'no-avatar-hero';
  isThumbnailHiddenForDetail: boolean;
  cardContainerRef: React.RefObject<HTMLDivElement | null>;
  cardSweepGlowRef: React.RefObject<HTMLDivElement | null>;
  cardThumbnailRef: React.Ref<HTMLButtonElement>;
  didSwipeCarouselRef: React.MutableRefObject<boolean>;
  lastCarouselSwipeTimeRef: React.MutableRefObject<number>;
  onOpenDetail: () => void;
  onWipeComplete: (runId: number) => void;
}

const SPARKLE_STAR_PATH =
  'M12 1 C13.1 7.6 16.4 10.9 23 12 C16.4 13.1 13.1 16.4 12 23 C10.9 16.4 7.6 13.1 1 12 C7.6 10.9 10.9 7.6 12 1 Z';

function CardContentWipeRow({
  displayPlan,
  wipeAnim,
  shouldReduceMotion,
  isCenterCard,
  cardState,
  variant = 'default',
  isThumbnailHiddenForDetail,
  cardContainerRef,
  cardSweepGlowRef,
  cardThumbnailRef,
  didSwipeCarouselRef,
  lastCarouselSwipeTimeRef,
  onOpenDetail,
  onWipeComplete,
}: CardContentWipeRowProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const newLayerRef = useRef<HTMLDivElement>(null);
  const oldLayerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!wipeAnim) {
      return;
    }

    const stage = stageRef.current;
    const newLayer = newLayerRef.current;
    const oldLayer = oldLayerRef.current;
    const cardEl = cardContainerRef.current;
    if (!stage || !newLayer || !oldLayer) return;

    let rafId = 0;
    let settleTimer = 0;
    let completeTimer = 0;
    let cancelled = false;
    const runId = wipeAnim.runId;

    if (shouldReduceMotion) {
      stage.style.height = '';
      stage.style.transition = '';
      newLayer.style.maskImage = '';
      newLayer.style.webkitMaskImage = '';
      oldLayer.style.maskImage = '';
      oldLayer.style.webkitMaskImage = '';
      newLayer.style.transition = 'opacity 150ms ease-out';
      oldLayer.style.transition = 'opacity 150ms ease-out';
      newLayer.style.opacity = '0';
      oldLayer.style.opacity = '1';
      void stage.offsetHeight;
      newLayer.style.opacity = '1';
      oldLayer.style.opacity = '0';

      completeTimer = window.setTimeout(() => {
        if (cancelled) return;
        newLayer.style.transition = '';
        newLayer.style.opacity = '';
        onWipeComplete(runId);
      }, 165);

      return () => {
        cancelled = true;
        window.clearTimeout(completeTimer);
      };
    }

    const oldHeight = oldLayer.scrollHeight;
    const newHeight = newLayer.scrollHeight;
    const maxHeight = Math.max(oldHeight, newHeight);

    stage.style.transition = 'none';
    stage.style.height = `${maxHeight}px`;

    // Measure stage layout offset relative to outer card container so the 48px card sweep
    // and the 6px feathered content mask move along the exact same physical X boundary.
    let contentOffsetX = 20;
    if (cardEl) {
      let offsetAcc = 0;
      let cursor: HTMLElement | null = stage;
      while (cursor && cursor !== cardEl) {
        offsetAcc += cursor.offsetLeft;
        cursor = cursor.offsetParent as HTMLElement | null;
      }
      if (cursor === cardEl) {
        contentOffsetX = offsetAcc;
      }
    }

    const cardWidth = cardEl?.clientWidth || stage.clientWidth + contentOffsetX * 2 || 310;
    const GLOW_HALF_W = 24; // 48px wide glow strip
    const START_CENTER_X = -28; // Completely outside card left edge (right edge at -4px)
    const END_CENTER_X = cardWidth + 28; // Completely outside card right edge (left edge at cardWidth + 4px)
    const TOTAL_TRAVEL = END_CENTER_X - START_CENTER_X;

    const applyUnifiedProgress = (p: number) => {
      const clampedP = Math.max(0, Math.min(1, p));
      const cardBoundaryX = START_CENTER_X + clampedP * TOTAL_TRAVEL;
      const contentBoundaryX = cardBoundaryX - contentOffsetX;
      // 6px feather width centered on contentBoundaryX
      const featherStart = (contentBoundaryX - 3).toFixed(2);
      const featherEnd = (contentBoundaryX + 3).toFixed(2);

      const newMask = `linear-gradient(90deg, rgba(0,0,0,1) ${featherStart}px, rgba(0,0,0,0) ${featherEnd}px)`;
      const oldMask = `linear-gradient(90deg, rgba(0,0,0,0) ${featherStart}px, rgba(0,0,0,1) ${featherEnd}px)`;
      newLayer.style.maskImage = newMask;
      newLayer.style.webkitMaskImage = newMask;
      oldLayer.style.maskImage = oldMask;
      oldLayer.style.webkitMaskImage = oldMask;

      const glowEl = cardSweepGlowRef.current;
      if (glowEl) {
        glowEl.style.transform = `translate3d(${(cardBoundaryX - GLOW_HALF_W).toFixed(2)}px, 0, 0)`;
        glowEl.style.opacity = '1';
      }
    };

    newLayer.style.transition = '';
    oldLayer.style.transition = '';
    newLayer.style.opacity = '1';
    oldLayer.style.opacity = '1';
    applyUnifiedProgress(0);

    let startTime: number | null = null;
    const WIPE_DURATION_MS = 850;
    const HEIGHT_SETTLE_MS = 180;
    const TOTAL_EFFECT_MS = 1400; // 9th sparkle (820ms delay + 550ms duration = 1370ms)

    const tick = (now: number) => {
      if (cancelled) return;
      if (startTime === null) startTime = now;
      const elapsed = Math.max(0, now - startTime);
      const p = Math.min(1, elapsed / WIPE_DURATION_MS);

      applyUnifiedProgress(p);

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        newLayer.style.maskImage = '';
        newLayer.style.webkitMaskImage = '';
        oldLayer.style.opacity = '0';
        const glowEl = cardSweepGlowRef.current;
        if (glowEl) {
          glowEl.style.opacity = '0';
        }

        const targetHeight = newLayer.scrollHeight;
        if (Math.abs(targetHeight - maxHeight) > 0.5) {
          stage.style.transition = `height ${HEIGHT_SETTLE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
          void stage.offsetHeight;
          stage.style.height = `${targetHeight}px`;
          settleTimer = window.setTimeout(() => {
            if (cancelled) return;
            stage.style.transition = '';
            stage.style.height = '';
          }, HEIGHT_SETTLE_MS + 16);
        } else {
          stage.style.transition = '';
          stage.style.height = '';
        }

        const remainingMs = Math.max(HEIGHT_SETTLE_MS + 20, TOTAL_EFFECT_MS - elapsed);
        completeTimer = window.setTimeout(() => {
          if (cancelled) return;
          onWipeComplete(runId);
        }, remainingMs);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      window.clearTimeout(completeTimer);
      if (stage) {
        stage.style.transition = '';
        stage.style.height = '';
      }
      if (newLayer) {
        newLayer.style.maskImage = '';
        newLayer.style.webkitMaskImage = '';
        newLayer.style.opacity = '';
        newLayer.style.transition = '';
      }
      if (oldLayer) {
        oldLayer.style.maskImage = '';
        oldLayer.style.webkitMaskImage = '';
        oldLayer.style.opacity = '';
        oldLayer.style.transition = '';
      }
      const glowEl = cardSweepGlowRef.current;
      if (glowEl) {
        glowEl.style.opacity = '0';
      }
    };
  }, [wipeAnim?.runId, shouldReduceMotion, cardContainerRef, cardSweepGlowRef, onWipeComplete]);

  const titlePressOriginRef = useRef<{ x: number; y: number; movedOver8px: boolean } | null>(null);

  const isHeroVariant = variant === 'no-avatar-hero';

  const renderInteractiveTitleBlock = (plan: PlanItem, interactive: boolean) => {
    const comboMeta = isHeroVariant
      ? formatDurationFirstComboMeta(plan.activities, plan.durationMinutes)
      : formatComboMetaSummary(plan.activities, plan.durationMinutes);

    const content = isHeroVariant ? (
      <>
        <h2
          style={{
            fontSize: '22px',
            lineHeight: '28px',
            fontWeight: 650,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
          className="tracking-[-0.022em] text-[#1C1C1E]"
        >
          {plan.title}
        </h2>
        {comboMeta && (
          <p
            data-card-combo-meta="true"
            className="mt-1 text-[13px] leading-[18px] font-medium text-[#6C687A] tabular-nums truncate"
          >
            {comboMeta}
          </p>
        )}
        {plan.subtitle && (
          <p
            data-card-combo-purpose="true"
            className="mt-1.5 text-[13px] leading-[18px] font-normal text-[#5E5A69] break-words m-0"
          >
            {plan.subtitle}
          </p>
        )}
      </>
    ) : (
      <>
        <h2
          style={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
          className={`genki-mobile-row-title text-[16.5px] sm:text-[17px] font-bold tracking-[-0.02em] text-[#1C1C1E] leading-snug ${
            interactive ? 'group-hover:text-[#5E5BAE] transition-colors' : ''
          }`}
        >
          {plan.title}
        </h2>
        {comboMeta && (
          <p
            data-card-combo-meta="true"
            className="mt-0.5 text-[13px] leading-[18px] font-medium text-[#6C687A] tabular-nums truncate"
          >
            {comboMeta}
          </p>
        )}
      </>
    );

    if (!interactive || isHeroVariant) {
      return <div className="flex-1 min-w-0">{content}</div>;
    }

    return (
      <button
        type="button"
        tabIndex={0}
        data-card-action="open-title-detail"
        aria-label={`View details: ${plan.title}`}
        onPointerDown={(e) => {
          titlePressOriginRef.current = { x: e.clientX, y: e.clientY, movedOver8px: false };
        }}
        onPointerMove={(e) => {
          if (!titlePressOriginRef.current) return;
          const dist = Math.hypot(
            e.clientX - titlePressOriginRef.current.x,
            e.clientY - titlePressOriginRef.current.y
          );
          if (dist > 8) {
            titlePressOriginRef.current.movedOver8px = true;
          }
        }}
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (!touch) return;
          titlePressOriginRef.current = { x: touch.clientX, y: touch.clientY, movedOver8px: false };
        }}
        onTouchMove={(e) => {
          if (!titlePressOriginRef.current) return;
          const touch = e.touches[0];
          if (!touch) return;
          const dist = Math.hypot(
            touch.clientX - titlePressOriginRef.current.x,
            touch.clientY - titlePressOriginRef.current.y
          );
          if (dist > 8) {
            titlePressOriginRef.current.movedOver8px = true;
          }
        }}
        onClick={(e) => {
          e.stopPropagation();
          const origin = titlePressOriginRef.current;
          titlePressOriginRef.current = null;
          const movedFromOrigin =
            origin &&
            (origin.movedOver8px ||
              (e.clientX !== 0 &&
                e.clientY !== 0 &&
                Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 8));
          if (
            movedFromOrigin ||
            didSwipeCarouselRef.current ||
            performance.now() - lastCarouselSwipeTimeRef.current < 240
          ) {
            e.preventDefault();
            return;
          }
          onOpenDetail();
        }}
        className="genki-mobile-focus flex-1 min-w-0 text-left bg-transparent border-0 p-0 m-0 cursor-pointer group active:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE] rounded-[8px]"
      >
        {content}
      </button>
    );
  };

  if (!wipeAnim) {
    return (
      <div className="flex items-start justify-between gap-2.5">
        {renderInteractiveTitleBlock(displayPlan, isCenterCard)}

        {!isHeroVariant && cardState !== 'suggested' && (
          <SuggestionMediaThumbnail
            src={displayPlan.thumbnailUrl}
            title={displayPlan.title}
            mediaType={displayPlan.mediaType}
            squareSize={40}
            isHiddenForTransition={isThumbnailHiddenForDetail}
            isInteractive={isCenterCard}
            buttonRef={isCenterCard ? cardThumbnailRef : undefined}
            didSwipeCarouselRef={didSwipeCarouselRef}
            lastCarouselSwipeTimeRef={lastCarouselSwipeTimeRef}
            onOpenDetail={onOpenDetail}
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="relative"
      data-card-wipe-state={shouldReduceMotion ? 'reduced-fade' : 'wiping'}
    >
      <div ref={stageRef} className="relative overflow-hidden">
        {/* Bottom layer: Final new plan content */}
        <div ref={newLayerRef} className="flex items-start justify-between gap-2.5">
          {renderInteractiveTitleBlock(wipeAnim.newPlan, isCenterCard)}

          {!isHeroVariant && cardState !== 'suggested' && (
            <SuggestionMediaThumbnail
              src={wipeAnim.newPlan.thumbnailUrl}
              title={wipeAnim.newPlan.title}
              mediaType={wipeAnim.newPlan.mediaType}
              squareSize={40}
              isHiddenForTransition={isThumbnailHiddenForDetail}
              isInteractive={isCenterCard}
              buttonRef={isCenterCard ? cardThumbnailRef : undefined}
              didSwipeCarouselRef={didSwipeCarouselRef}
              lastCarouselSwipeTimeRef={lastCarouselSwipeTimeRef}
              onOpenDetail={onOpenDetail}
            />
          )}
        </div>

        {/* Top layer: Initial old plan content (masked left-to-right synchronously with card sweep) */}
        <div
          ref={oldLayerRef}
          aria-hidden="true"
          className="absolute top-0 inset-x-0 pointer-events-none select-none flex items-start justify-between gap-2.5"
        >
          {renderInteractiveTitleBlock(wipeAnim.oldPlan, false)}

          {!isHeroVariant && cardState !== 'suggested' && (
            <CardStaticThumbPreview
              src={wipeAnim.oldPlan.thumbnailUrl}
              title={wipeAnim.oldPlan.title}
              squareSize={40}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Chat Action Chip
interface ChatActionOption {
  label: string;
  action:
    | 'accept'
    | 'show_another'
    | 'focus_input'
    | 'keep_plan'
    | 'skip_task'
    | 'nova_filter_3min'
    | 'nova_filter_seated'
    | 'nova_filter_uncomfortable'
    | 'nova_avoid_area'
    | 'see_updated_activities'
    | 'nova_reset_filters';
  targetPlan?: PlanItem;
  avoidAreas?: DiscomfortArea[];
  primary?: boolean;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  options?: ChatActionOption[];
  disabled?: boolean;
  selectedOptionLabel?: string;
}


// Shared mobile typography and controls, used by Today and Discover (including portals).
// Unlayered, explicitly named classes avoid Tailwind preflight layer-order regressions.
const GENKI_MOBILE_UI_STYLES = `
#today-brand-title {font-size:32px;font-weight:700;line-height:38px;letter-spacing:-.024em;}
.genki-mobile-sheet-title {font-size:22px;font-weight:600;line-height:28px;letter-spacing:-.02em;}
.genki-mobile-section-title {font-size:18px;font-weight:600;line-height:24px;letter-spacing:-.015em;}
.genki-mobile-row-title {font-size:17px;font-weight:600;line-height:23px;letter-spacing:-.015em;}
.genki-mobile-body {font-size:15px;font-weight:400;line-height:22px;}
.genki-mobile-meta {font-size:13px;font-weight:400;line-height:18px;}
.genki-mobile-control {min-height:44px;min-width:44px;font-size:15px;font-weight:500;line-height:20px;touch-action:manipulation;transition:background-color 150ms ease,color 150ms ease,opacity 150ms ease;}
.genki-mobile-control:focus-visible,.genki-mobile-focus:focus-visible {outline:2px solid #5E5BAE;outline-offset:2px;}
.genki-mobile-control:disabled {opacity:.45;cursor:not-allowed;}
.genki-mobile-control:not(:disabled):active {opacity:.75;}
.genki-mobile-primary {min-height:48px;border-radius:14px;padding:12px 16px;background:#5E5BAE;color:white;font-weight:600;box-shadow:none;display:inline-flex;align-items:center;justify-content:center;}
.genki-mobile-primary:not(:disabled):hover {background:#504D9D;}
.genki-mobile-secondary {min-height:44px;border-radius:12px;padding:10px 16px;background:#EEEDF6;color:#514C8C;font-weight:600;box-shadow:none;border-color:transparent;display:inline-flex;align-items:center;justify-content:center;}
.genki-mobile-secondary:not(:disabled):hover {background:#E4E2F1;}
.genki-mobile-tertiary {min-height:44px;border-radius:12px;font-size:15px;font-weight:500;line-height:20px;}
.genki-mobile-icon-well {width:44px;height:44px;min-width:44px;min-height:44px;border-radius:999px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.genki-mobile-icon-well > span {width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:999px;}
.genki-mobile-icon-well svg {width:20px;height:20px;}
.genki-mobile-send {width:44px;height:44px;flex-shrink:0;border-radius:999px;}
.genki-mobile-send svg {width:20px;height:20px;}
.genki-mobile-chat-entry {font-size:15px;font-weight:500;line-height:22px;}
.genki-mobile-input {font-size:16px;line-height:22px;min-height:44px;min-width:0;}
.genki-chat-attach-btn {width:44px;height:44px;min-width:44px;min-height:44px;flex-shrink:0;border-radius:50%;background:transparent;border:none;color:#70677F;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;transition:background-color 150ms ease;}
.genki-chat-attach-btn:active {background:rgba(112,103,127,0.08);}
.genki-chat-attach-btn:focus-visible {outline:2px solid #5E5BAE;outline-offset:2px;}
@media(prefers-reduced-motion:reduce) {.genki-mobile-control,.genki-chat-attach-btn {transition:none;}}
`;

export default function App() {
  const activePreviewProfileId = useMemo(() => getActivePreviewProfileIdFromUrl(), []);
  const initialTab = useMemo(() => getInitialTabFromUrl(), []);
  const [selectedNavTab, setSelectedNavTab] = useState<PrimaryTabId>(initialTab);
  const [activeTab, setActiveTab] = useState<PrimaryTabId>(initialTab);
  const [planEntryCount, setPlanEntryCount] = useState<number>(initialTab === 'Plan' ? 1 : 0);
  const [hasVisitedPlan, setHasVisitedPlan] = useState<boolean>(initialTab === 'Plan');
  const [hasVisitedDiscover, setHasVisitedDiscover] = useState<boolean>(initialTab === 'Discover');

  const handleSelectPrimaryTab = useCallback((nextTab: PrimaryTabId) => {
    // SharedBottomNav updates its own visualTab immediately (<1ms) so the pill begins moving
    // on the very next frame; defer App's full tree + page switch into a concurrent transition
    // so both start in the same interaction without blocking frame 1.
    React.startTransition(() => {
      setSelectedNavTab(nextTab);
      if (nextTab === 'Plan') {
        setHasVisitedPlan(true);
        setPlanEntryCount((count) => count + 1);
      }
      if (nextTab === 'Discover') {
        setHasVisitedDiscover(true);
      }
      setActiveTab(nextTab);
    });
  }, []);

  const handlePrefetchPrimaryTab = useCallback((tabId: PrimaryTabId) => {
    if (tabId === 'Plan') void loadPlanView().catch(() => {});
    if (tabId === 'Discover') void loadDiscoverView().catch(() => {});
  }, []);

  const handleNavigateToToday = useCallback(() => {
    handleSelectPrimaryTab('Today');
  }, [handleSelectPrimaryTab]);

  useEffect(() => {
    if (!activePreviewProfileId || !isPreviewResetRequestedFromUrl()) return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('reset');
      window.history.replaceState(window.history.state, '', url.toString());
    } catch {
      // ignore URL rewrite errors
    }
  }, [activePreviewProfileId]);

  // Single shared persistent PlanFoundationStore backing Today, Plan, History, This week, and Weekly review.
  // In production shared URLs (activePreviewProfileId === null), prototypeDemoSeed.ts is NEVER imported or downloaded.
  // In AI Studio dev preview or explicit ?preview=plan-review, prototypeDemoSeed.ts loads dynamically on mount
  // into its isolated preview storage namespace so official user records remain untouched.
  const previewSeedModuleRef = useRef<typeof import('./utils/prototypeDemoSeed') | null>(null);
  const initialPlanStoreRef = useRef<PlanFoundationStore | null>(null);
  if (initialPlanStoreRef.current === null) {
    const bootNow = new Date();
    initialPlanStoreRef.current = activePreviewProfileId
      ? createEmptyPlanFoundationStore()
      : loadPlanFoundationStore({ now: bootNow });
  }
  const initialTodayDateKeyRef = useRef<string>(toLocalDateKey(new Date()));

  const [planStore, setPlanStore] = useState<PlanFoundationStore>(
    () => initialPlanStoreRef.current!
  );
  const planStoreRef = useRef<PlanFoundationStore>(planStore);
  planStoreRef.current = planStore;

  // Debug mode state & isolated persistence guard (never mutates normal user localStorage while active)
  const [isDebugMode, setIsDebugMode] = useState<boolean>(false);
  const isDebugModeRef = useRef<boolean>(false);
  isDebugModeRef.current = isDebugMode;
  const [isDebugPanelOpen, setIsDebugPanelOpen] = useState<boolean>(false);
  const [activeDebugScenarioId, setActiveDebugScenarioId] = useState<string | null>(null);
  const [debugRunnerInitialState, setDebugRunnerInitialState] = useState<RunnerDebugInitialState | null>(null);
  const [debugDiscoverOverride, setDebugDiscoverOverride] = useState<DiscoverDebugOverride | null>(null);
  const [debugPlanDirective, setDebugPlanDirective] = useState<PlanDebugDirective | null>(null);
  const debugNonceRef = useRef<number>(1);

  const updatePlanStore = useCallback(
    (updater: (prev: PlanFoundationStore) => PlanFoundationStore): boolean => {
      const prev = planStoreRef.current;
      const next = updater(prev);
      if (next === prev) return true;
      if (isDebugModeRef.current) {
        planStoreRef.current = next;
        setPlanStore(next);
        return true;
      }
      let saved = false;
      if (activePreviewProfileId) {
        if (previewSeedModuleRef.current) {
          saved = previewSeedModuleRef.current.savePreviewProfileStore(
            activePreviewProfileId,
            next
          );
        } else {
          saved = true;
          void import('./utils/prototypeDemoSeed')
            .then((mod) => {
              previewSeedModuleRef.current = mod;
              mod.savePreviewProfileStore(activePreviewProfileId, next);
            })
            .catch(() => {});
        }
      } else {
        saved = savePlanFoundationStore(next);
        if (saved) {
          // Mirror clean non-demo legacy keys for compatibility across reload/external readers
          saveUnifiedActivities(projectLegacyActivityRecords(next));
          saveUnifiedRestRecords(projectLegacyRestRecords(next));
        }
      }
      if (!saved) return false;
      planStoreRef.current = next;
      setPlanStore(next);
      return true;
    },
    [activePreviewProfileId]
  );

  const activityRecords = useMemo(
    () => projectLegacyActivityRecords(planStore),
    [planStore]
  );
  const restRecords = useMemo(
    () => projectLegacyRestRecords(planStore),
    [planStore]
  );
  const activityRecordsRef = useRef(activityRecords);
  activityRecordsRef.current = activityRecords;
  const restRecordsRef = useRef(restRecords);
  restRecordsRef.current = restRecords;

  // Day 0 Onboarding state (no login; persists local anonymous user ID & step resume)
  const hasExplicitDeepLinkTab = useMemo(() => {
    if (typeof window === 'undefined') return false;
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab')?.trim().toLowerCase() ?? '';
      return (tab === 'plan' || tab === 'discover') && !isPreviewResetRequestedFromUrl();
    } catch {
      return false;
    }
  }, []);

  const initialOnboardingRef = useRef<Day0OnboardingState | null>(null);
  if (initialOnboardingRef.current === null) {
    initialOnboardingRef.current =
      activePreviewProfileId && isPreviewResetRequestedFromUrl()
        ? resetOnboardingState(activePreviewProfileId)
        : loadOnboardingState(activePreviewProfileId);
  }
  const [onboardingState, setOnboardingState] = useState<Day0OnboardingState>(
    () => initialOnboardingRef.current!
  );
  const onboardingStateRef = useRef<Day0OnboardingState>(onboardingState);
  onboardingStateRef.current = onboardingState;

  // Post-first-practice + first-goal 3-step setup state (Daily Reminder -> Widget Guide -> Apple Health)
  const initialPostGoalSetupRef = useRef<PostGoalSetupState | null>(null);
  if (initialPostGoalSetupRef.current === null) {
    initialPostGoalSetupRef.current =
      activePreviewProfileId && isPreviewResetRequestedFromUrl()
        ? resetPostGoalSetupState(activePreviewProfileId)
        : loadPostGoalSetupState(activePreviewProfileId);
  }
  const [postGoalSetupState, setPostGoalSetupState] = useState<PostGoalSetupState>(
    () => initialPostGoalSetupRef.current!
  );
  const postGoalSetupStateRef = useRef<PostGoalSetupState>(postGoalSetupState);
  postGoalSetupStateRef.current = postGoalSetupState;

  const [isPostGoalSetupOpen, setIsPostGoalSetupOpen] = useState<boolean>(() => {
    const initialSetup = initialPostGoalSetupRef.current!;
    const initCommitment = initialPlanStoreRef.current!.commitment;
    const initHasUserGoal = Boolean(
      hasConfirmedPhaseCommitment(initCommitment) &&
        !(activePreviewProfileId && initCommitment?.id?.startsWith('preview-commitment::'))
    );
    const initHasFirstPractice = Boolean(initialOnboardingRef.current?.firstPracticeCompletedAt);
    return (
      initHasUserGoal &&
      initHasFirstPractice &&
      hasPostGoalSetupStarted(initialSetup) &&
      !isPostGoalSetupComplete(initialSetup)
    );
  });

  const updatePostGoalSetupState = useCallback(
    (updater: (prev: PostGoalSetupState) => PostGoalSetupState): PostGoalSetupState => {
      const next = updater(postGoalSetupStateRef.current);
      postGoalSetupStateRef.current = next;
      setPostGoalSetupState(next);
      if (!isDebugModeRef.current) {
        savePostGoalSetupState(next, activePreviewProfileId);
      }
      return next;
    },
    [activePreviewProfileId]
  );

  const maybeOpenPostGoalSetupFlow = useCallback(() => {
    if (isDebugModeRef.current) return;
    if (!onboardingStateRef.current.firstPracticeCompletedAt) return;
    if (!hasUserSetGoalRef.current) return;
    const nextStep = getNextPendingSetupStep(postGoalSetupStateRef.current);
    if (!nextStep) return;
    setIsPostGoalSetupOpen(true);
  }, []);

  const handleFinishPostGoalSetupToPlan = useCallback(() => {
    setIsPostGoalSetupOpen(false);
    setActiveTab('Plan');
    setSelectedNavTab('Plan');
  }, []);

  const hasAutoResumedPostGoalSetupRef = useRef<boolean>(false);
  useEffect(() => {
    if (hasAutoResumedPostGoalSetupRef.current) return;
    if (isDebugMode) return;
    const isGoalReady = Boolean(
      hasConfirmedPhaseCommitment(planStore.commitment) &&
        !(activePreviewProfileId && planStore.commitment?.id?.startsWith('preview-commitment::'))
    );
    if (!isGoalReady) return;
    if (!onboardingState.firstPracticeCompletedAt) return;
    if (
      hasPostGoalSetupStarted(postGoalSetupState) &&
      !isPostGoalSetupComplete(postGoalSetupState)
    ) {
      hasAutoResumedPostGoalSetupRef.current = true;
      setIsPostGoalSetupOpen(true);
    }
  }, [
    activePreviewProfileId,
    isDebugMode,
    onboardingState.firstPracticeCompletedAt,
    planStore.commitment,
    postGoalSetupState,
  ]);

  const getDay0RecommendationContext = useCallback(
    (state: Day0OnboardingState): Day0RecommendationContext | undefined => {
      if (state.status === 'skipped_all') {
        return {
          isExploreFirst: true,
          timeOfDayPeriod: getLocalTimeOfDayPeriod(),
        };
      }
      if (state.status === 'completed') {
        const hasCalibration =
          state.focusIds.length > 0 ||
          (state.contextId !== null && state.contextId !== 'depends_on_day');
        return {
          contextId: state.contextId,
          isExploreFirst: !hasCalibration,
          timeOfDayPeriod: getLocalTimeOfDayPeriod(),
        };
      }
      return undefined;
    },
    []
  );

  // Confirmed user preferences driving future Today & Plan B suggestions (never overwrites accepted Today tasks)
  const initialPreferencesRef = useRef<PreferenceItem[] | null>(null);
  if (initialPreferencesRef.current === null) {
    if (activePreviewProfileId && isPreviewResetRequestedFromUrl()) {
      resetPreviewPreferences(activePreviewProfileId);
      savePreferences([], activePreviewProfileId);
      initialPreferencesRef.current = [];
    } else if (
      initialOnboardingRef.current.status === 'skipped_all' &&
      activePreviewProfileId
    ) {
      initialPreferencesRef.current = loadPreferences(activePreviewProfileId);
    } else {
      initialPreferencesRef.current = loadPreferences(activePreviewProfileId);
    }
  }
  const [confirmedPreferenceProfile, setConfirmedPreferenceProfile] = useState(() =>
    extractConfirmedPreferenceProfile(initialPreferencesRef.current!)
  );
  const confirmedPreferenceProfileRef = useRef(confirmedPreferenceProfile);
  confirmedPreferenceProfileRef.current = confirmedPreferenceProfile;

  // 3 independent suggestion cards state — shaped by confirmed user preferences + Day 0 context/time of day
  const [cardsState, setCardsState] = useState<SuggestionCardItemState[]>(() => {
    const todayKey = initialTodayDateKeyRef.current;
    const existingTasks = initialPlanStoreRef.current!.taskCompletions.filter(
      (t) => t.status === 'done'
    );
    const initialOnboarding = initialOnboardingRef.current!;
    const hasInitialCalibration =
      initialOnboarding.focusIds.length > 0 ||
      (initialOnboarding.contextId !== null && initialOnboarding.contextId !== 'depends_on_day');
    const initialDay0Context: Day0RecommendationContext | undefined =
      initialOnboarding.status === 'skipped_all'
        ? { isExploreFirst: true, timeOfDayPeriod: getLocalTimeOfDayPeriod() }
        : initialOnboarding.status === 'completed'
        ? {
            contextId: initialOnboarding.contextId,
            isExploreFirst: !hasInitialCalibration,
            timeOfDayPeriod: getLocalTimeOfDayPeriod(),
          }
        : undefined;
    const initialCommitment = initialPlanStoreRef.current!.commitment;
    const initialHasUserGoal = Boolean(
      hasConfirmedPhaseCommitment(initialCommitment) &&
        !(activePreviewProfileId && initialCommitment?.id?.startsWith('preview-commitment::'))
    );
    const initialGoalPlan = buildGoalRoutinePlanItem(initialCommitment, initialHasUserGoal);
    const initialPool = initialGoalPlan
      ? [initialGoalPlan, ...MOVEMENT_SUGGESTION_POOL]
      : MOVEMENT_SUGGESTION_POOL;
    const initialGoalContext = extractActiveGoalContext(initialCommitment, initialHasUserGoal);
    const initialProfile = extractConfirmedPreferenceProfile(
      initialPreferencesRef.current!
    );
    const preferredPlans = buildPreferenceAwareTodayPlans(
      initialProfile,
      initialPool,
      3,
      initialDay0Context,
      initialGoalContext
    );
    const otherPreferredPlans = preferredPlans.filter(
      (p) => p.id !== LUNCH_BREAK_RESET_PLAN.id
    );
    const baseCards: { id: string; plan: PlanItem }[] =
      initialProfile.preferredActivities.length > 0 ||
      Boolean(initialDay0Context) ||
      Boolean(initialGoalContext)
        ? [
            { id: 'card-0', plan: preferredPlans[0] ?? LUNCH_BREAK_RESET_PLAN },
            { id: 'card-1', plan: preferredPlans[1] ?? YOGA_FLOW_PLAN },
            { id: 'card-2', plan: preferredPlans[2] ?? MOBILITY_PLAN },
          ]
        : [
            { id: 'card-0', plan: LUNCH_BREAK_RESET_PLAN },
            { id: 'card-1', plan: otherPreferredPlans[0] ?? YOGA_FLOW_PLAN },
            { id: 'card-2', plan: otherPreferredPlans[1] ?? MOBILITY_PLAN },
          ];
    return baseCards.map(({ id, plan }) => {
      const taskInstanceId = `today-task::${todayKey}::${id}`;
      // Match existing Today completion by stable logicalTaskId (or legacy `${todayKey}::${id}`)
      const matched = existingTasks.find(
        (rec) =>
          rec.logicalTaskId === taskInstanceId || rec.logicalTaskId === `${todayKey}::${id}`
      );
      return {
        id,
        taskInstanceId: matched?.logicalTaskId ?? taskInstanceId,
        completedRecordId: matched ? matched.id : null,
        originalPlanId: matched?.originalPlanId ?? plan.id,
        replacedFromPlanIds: matched?.replacedFromPlanIds ?? [],
        plan,
        planState: matched ? 'completed' : 'suggested',
        showPlanBHint: true,
        isSkipped: false,
      };
    });
  });

  // Sync confirmed preferences & active long-term goal into future suggestions ONLY (Today's accepted/completed tasks stay intact)
  const applyPreferencesAndDay0ToToday = useCallback(
    (
      nextItems: PreferenceItem[],
      onboardingOverride?: Day0OnboardingState,
      commitmentOverride?: PhaseCommitmentRecord | null
    ) => {
      const nextProfile = extractConfirmedPreferenceProfile(nextItems);
      confirmedPreferenceProfileRef.current = nextProfile;
      setConfirmedPreferenceProfile(nextProfile);

      const effectiveCommitment =
        commitmentOverride !== undefined ? commitmentOverride : planStoreRef.current.commitment;
      const isUserGoal = Boolean(
        hasConfirmedPhaseCommitment(effectiveCommitment) &&
          !(activePreviewProfileId && effectiveCommitment?.id?.startsWith('preview-commitment::'))
      );
      const goalPlan = buildGoalRoutinePlanItem(effectiveCommitment, isUserGoal);
      const effectivePool = goalPlan
        ? [goalPlan, ...MOVEMENT_SUGGESTION_POOL]
        : MOVEMENT_SUGGESTION_POOL;
      const goalContext = extractActiveGoalContext(effectiveCommitment, isUserGoal);

      const day0Ctx = getDay0RecommendationContext(
        onboardingOverride ?? onboardingStateRef.current
      );
      const activeConstraints = todayFilterConstraintsRef.current;
      const nextPreferredPlans = hasActiveConstraints(activeConstraints)
        ? filterAndRankPlansWithConstraints(
            effectivePool,
            activeConstraints,
            nextProfile,
            day0Ctx,
            3,
            goalContext
          )
        : buildPreferenceAwareTodayPlans(
            nextProfile,
            effectivePool,
            3,
            day0Ctx,
            goalContext
          );
      setCardsState((prev) => {
        const lockedIds = new Set(
          prev
            .filter((card) => card.planState !== 'suggested')
            .map((card) => card.plan.id)
        );
        const available = nextPreferredPlans.filter((p) => !lockedIds.has(p.id));
        let cursor = 0;
        return prev.map((card, idx) => {
          // Strictly preserve accepted and completed Today tasks
          if (card.planState !== 'suggested') return card;
          const replacement = available[cursor] ?? nextPreferredPlans[idx] ?? card.plan;
          cursor += 1;
          return {
            ...card,
            plan: replacement,
          };
        });
      });
    },
    [activePreviewProfileId, getDay0RecommendationContext]
  );

  const handlePreferencesChange = useCallback(
    (nextItems: PreferenceItem[]) => {
      applyPreferencesAndDay0ToToday(nextItems);
    },
    [applyPreferencesAndDay0ToToday]
  );

  const updateOnboardingState = useCallback(
    (updater: (prev: Day0OnboardingState) => Day0OnboardingState): Day0OnboardingState => {
      const next = updater(onboardingStateRef.current);
      onboardingStateRef.current = next;
      setOnboardingState(next);
      if (!isDebugModeRef.current) {
        saveOnboardingState(next, activePreviewProfileId);
      }
      return next;
    },
    [activePreviewProfileId]
  );

  const handleOnboardingGetStarted = useCallback(() => {
    updateOnboardingState((prev) => ({
      ...prev,
      status: 'in_progress',
      currentStep: 'focus',
      updatedAt: new Date().toISOString(),
    }));
  }, [updateOnboardingState]);

  const handleOnboardingExploreFirst = useCallback(() => {
    const nowIso = new Date().toISOString();
    const nextState = updateOnboardingState((prev) => ({
      ...prev,
      status: 'skipped_all',
      completedAt: nowIso,
      updatedAt: nowIso,
    }));
    if (!isDebugModeRef.current) {
      savePreferences([], activePreviewProfileId);
    }
    applyPreferencesAndDay0ToToday([], nextState);
    setActiveTab('Today');
    setSelectedNavTab('Today');
  }, [activePreviewProfileId, applyPreferencesAndDay0ToToday, updateOnboardingState]);

  const handleOnboardingToggleFocus = useCallback(
    (focusId: FocusOptionId) => {
      updateOnboardingState((prev) => {
        const exists = prev.focusIds.includes(focusId);
        const focusIds = exists
          ? prev.focusIds.filter((id) => id !== focusId)
          : [...prev.focusIds, focusId];
        return {
          ...prev,
          focusIds,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [updateOnboardingState]
  );

  const handleOnboardingContinueFromFocus = useCallback(() => {
    if (onboardingStateRef.current.focusIds.length === 0) return;
    updateOnboardingState((prev) => ({
      ...prev,
      currentStep: 'context',
      updatedAt: new Date().toISOString(),
    }));
  }, [updateOnboardingState]);

  const handleOnboardingSelectContext = useCallback(
    (contextId: ContextOptionId) => {
      updateOnboardingState((prev) => ({
        ...prev,
        contextId,
        currentStep: 'anchor',
        updatedAt: new Date().toISOString(),
      }));
    },
    [updateOnboardingState]
  );

  const handleOnboardingToggleAnchor = useCallback(
    (anchorId: RoutineAnchorOptionId): { reachedLimit: boolean } => {
      let reachedLimit = false;
      updateOnboardingState((prev) => {
        const res = toggleRoutineAnchorSelection(prev.anchorIds, anchorId);
        reachedLimit = res.reachedLimit;
        if (res.reachedLimit) return prev;
        return {
          ...prev,
          anchorIds: res.next,
          updatedAt: new Date().toISOString(),
        };
      });
      return { reachedLimit };
    },
    [updateOnboardingState]
  );

  const finalizeOnboardingToToday = useCallback(
    (nextState: Day0OnboardingState) => {
      const syncedPrefs = isDebugModeRef.current
        ? loadPreferences(activePreviewProfileId)
        : syncOnboardingAnswersToPreferences(nextState, activePreviewProfileId);
      applyPreferencesAndDay0ToToday(syncedPrefs, nextState);
      setActiveTab('Today');
      setSelectedNavTab('Today');
    },
    [activePreviewProfileId, applyPreferencesAndDay0ToToday]
  );

  const handleOnboardingSkipStep = useCallback(
    (step: Exclude<OnboardingStepId, 'welcome'>) => {
      const nowIso = new Date().toISOString();
      if (step === 'focus') {
        updateOnboardingState((prev) => ({
          ...prev,
          focusIds: [],
          currentStep: 'context',
          updatedAt: nowIso,
        }));
        return;
      }
      if (step === 'context') {
        updateOnboardingState((prev) => ({
          ...prev,
          contextId: null,
          currentStep: 'anchor',
          updatedAt: nowIso,
        }));
        return;
      }
      // Step 4 ('anchor') Skip completes onboarding while keeping Screen 2 & 3 answers intact
      const nextState = updateOnboardingState((prev) => ({
        ...prev,
        anchorIds: [],
        status: 'completed',
        completedAt: nowIso,
        updatedAt: nowIso,
      }));
      finalizeOnboardingToToday(nextState);
    },
    [finalizeOnboardingToToday, updateOnboardingState]
  );

  const handleOnboardingBackStep = useCallback(
    (fromStep: Exclude<OnboardingStepId, 'welcome'>) => {
      const targetStep: OnboardingStepId =
        fromStep === 'focus'
          ? 'welcome'
          : fromStep === 'context'
          ? 'focus'
          : 'context';
      updateOnboardingState((prev) => ({
        ...prev,
        currentStep: targetStep,
        updatedAt: new Date().toISOString(),
      }));
    },
    [updateOnboardingState]
  );

  const handleOnboardingComplete = useCallback(() => {
    const nowIso = new Date().toISOString();
    const nextState = updateOnboardingState((prev) => ({
      ...prev,
      status: 'completed',
      completedAt: nowIso,
      updatedAt: nowIso,
    }));
    finalizeOnboardingToToday(nextState);
  }, [finalizeOnboardingToToday, updateOnboardingState]);

  const isOnboardingOverlayVisible =
    !isDebugMode &&
    !hasExplicitDeepLinkTab &&
    onboardingState.status === 'in_progress';

  const [activeVirtualIndex, setActiveVirtualIndex] = useState<number>(0);
  const cardsCount = Math.max(1, cardsState.length);
  const activeCardIndex =
    cardsCount === 3
      ? ((activeVirtualIndex % 3) + 3) % 3
      : Math.max(0, Math.min(cardsCount - 1, activeVirtualIndex));
  const activeCardIndexRef = useRef<number>(activeCardIndex);
  activeCardIndexRef.current = activeCardIndex;
  const cardsStateRef = useRef<SuggestionCardItemState[]>(cardsState);
  cardsStateRef.current = cardsState;
  const chatTargetCardIdxRef = useRef<number>(activeCardIndex);

  // Live Today recommendation constraints shared by quick options & natural language in Nova chat
  const [todayFilterConstraints, setTodayFilterConstraints] = useState<TodayFilterConstraints>(
    EMPTY_TODAY_FILTER_CONSTRAINTS
  );
  const todayFilterConstraintsRef = useRef<TodayFilterConstraints>(todayFilterConstraints);
  todayFilterConstraintsRef.current = todayFilterConstraints;
  const awaitingDiscomfortAreaRef = useRef<boolean>(false);

  // Distinguish genuine user-confirmed focus from the static Plan-review preview fixture
  const hasUserSetGoal = useMemo(() => {
    if (!hasConfirmedPhaseCommitment(planStore.commitment)) return false;
    if (
      activePreviewProfileId &&
      planStore.commitment?.id?.startsWith('preview-commitment::')
    ) {
      return false;
    }
    return true;
  }, [planStore.commitment, activePreviewProfileId]);
  const hasUserSetGoalRef = useRef<boolean>(hasUserSetGoal);
  hasUserSetGoalRef.current = hasUserSetGoal;

  // Refresh Today's suggested cards (respecting active constraints first, then 60% goal / 40% current need)
  // whenever the user creates or updates their confirmed long-term goal.
  const syncedGoalSignatureRef = useRef<string | null>(null);
  useEffect(() => {
    const c = planStore.commitment;
    const sig = hasUserSetGoal && c ? `${c.id}:${c.version}:${c.updatedAt}` : 'none';
    if (syncedGoalSignatureRef.current === null) {
      syncedGoalSignatureRef.current = sig;
      return;
    }
    if (syncedGoalSignatureRef.current === sig) return;
    syncedGoalSignatureRef.current = sig;
    if (!hasUserSetGoal || !c) return;
    applyPreferencesAndDay0ToToday(
      loadPreferences(activePreviewProfileId),
      onboardingStateRef.current,
      c
    );
  }, [
    activePreviewProfileId,
    applyPreferencesAndDay0ToToday,
    hasUserSetGoal,
    planStore.commitment,
  ]);

  const handleDismissTodayNovaPrompt = useCallback(() => {
    if (onboardingStateRef.current.todayNovaPromptHandled) return;
    updateOnboardingState((prev) => ({
      ...prev,
      todayNovaPromptHandled: true,
      updatedAt: new Date().toISOString(),
    }));
  }, [updateOnboardingState]);

  const handleDismissRoutineInvite = useCallback(() => {
    updateOnboardingState((prev) => ({
      ...prev,
      routineInviteStatus: 'dismissed',
      updatedAt: new Date().toISOString(),
    }));
  }, [updateOnboardingState]);

  const initialTodayRestEvent = initialPlanStoreRef.current!.lifecycleEvents.find(
    (e) => e.type === 'rest' && e.source === 'today' && e.dateKey === initialTodayDateKeyRef.current
  );
  const todayRestRecordIdRef = useRef<string | null>(
    initialTodayRestEvent?.legacyRestRecordId ?? initialTodayRestEvent?.id ?? null
  );

  const currentCard = cardsState[activeCardIndex] ?? cardsState[0];
  const currentPlan = currentCard.plan;
  const planState = currentCard.planState;
  const showPlanBHint = currentCard.showPlanBHint;

  const setCurrentPlan = useCallback((nextPlan: PlanItem, targetIdx?: number) => {
    const idx = targetIdx ?? activeCardIndexRef.current;
    setCardsState(prev =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const prevReplaced = item.replacedFromPlanIds ?? [];
        const nextReplaced =
          item.plan.id !== nextPlan.id && !prevReplaced.includes(item.plan.id)
            ? [...prevReplaced, item.plan.id]
            : prevReplaced;
        return {
          ...item,
          originalPlanId: item.originalPlanId ?? item.plan.id,
          replacedFromPlanIds: nextReplaced,
          plan: nextPlan,
        };
      })
    );
  }, []);

  const setPlanState = useCallback((nextState: 'suggested' | 'accepted' | 'completed', targetIdx?: number) => {
    const idx = targetIdx ?? activeCardIndexRef.current;
    setCardsState(prev =>
      prev.map((item, i) => (i === idx ? { ...item, planState: nextState } : item))
    );
  }, []);

  const recordCardCompleted = useCallback((targetIdx?: number) => {
    const idx = targetIdx ?? activeCardIndexRef.current;
    const card = cardsStateRef.current[idx];
    if (!card || card.planState === 'completed') return;

    const category =
      card.plan.activityCategory ?? inferActivityCategory(card.plan.id, card.plan.title);
    if (category === 'rest') {
      setPlanState('completed', idx);
      return;
    }

    const now = new Date();
    const dateKey = toLocalDateKey(now);
    const stableLogicalTaskId = card.taskInstanceId;
    const computedMinutes = getPlanTotalMinutes(card.plan.activities, card.plan.durationMinutes);
    const plannedDurationMinutes =
      computedMinutes > 0 ? computedMinutes : inferDurationMinutes(card.plan.title);
    const exerciseType = mapActivityCategoryToExerciseType(category, card.plan.id);

    setCardsState((prev) =>
      prev.map((item, i) =>
        i === idx
          ? { ...item, planState: 'completed', completedRecordId: stableLogicalTaskId }
          : item
      )
    );

    const activeFormalCommitmentId = hasUserSetGoalRef.current
      ? planStoreRef.current.commitment?.id ?? null
      : null;

    updatePlanStore((prev) => {
      const { store } = completeTaskCard(prev, {
        logicalTaskId: stableLogicalTaskId,
        dateKey,
        completedAt: now.toISOString(),
        hasExactTimestamp: true,
        cardId: card.id,
        planId: card.plan.id,
        originalPlanId: card.originalPlanId ?? card.plan.id,
        replacedFromPlanIds: card.replacedFromPlanIds ?? [],
        title: card.plan.title,
        exerciseSegments: [
          {
            exerciseType,
            title: card.plan.title,
            plannedDurationMinutes,
            // Planned duration NEVER masquerades as trustworthy actual duration
            actualDurationMinutes: null,
            durationTrust: 'unknown',
            linkedHabitId: null,
          },
        ],
        // Explicit habit linkage only; never guess habitId from title keywords
        linkedHabitIds: [],
        note: 'Completed on Today',
        commitmentId: activeFormalCommitmentId,
      });
      return store;
    });

    const nowIso = now.toISOString();
    if (!onboardingStateRef.current.firstPracticeCompletedAt) {
      updateOnboardingState((prev) => ({
        ...prev,
        firstPracticeCompletedAt: prev.firstPracticeCompletedAt ?? nowIso,
        routineInviteStatus:
          !hasUserSetGoalRef.current && prev.routineInviteStatus === 'pending'
            ? 'shown'
            : prev.routineInviteStatus,
        updatedAt: nowIso,
      }));
      maybeOpenPostGoalSetupFlow();
    }
  }, [maybeOpenPostGoalSetupFlow, setPlanState, updateOnboardingState, updatePlanStore]);

  // Full-screen Guided Practice Runner state & non-blocking Today notice ("Practice saved")
  const [activeRunnerCardIdx, setActiveRunnerCardIdx] = useState<number | null>(null);
  const [todayNoticeMessage, setTodayNoticeMessage] = useState<string | null>(null);
  const todayNoticeTimerRef = useRef<number | null>(null);

  const showTodayNotice = useCallback((message: string) => {
    setTodayNoticeMessage(message);
    if (todayNoticeTimerRef.current !== null) {
      window.clearTimeout(todayNoticeTimerRef.current);
    }
    todayNoticeTimerRef.current = window.setTimeout(() => {
      setTodayNoticeMessage(null);
      todayNoticeTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (todayNoticeTimerRef.current !== null) {
        window.clearTimeout(todayNoticeTimerRef.current);
      }
    };
  }, []);

  const handleStartCardSession = useCallback(
    (targetCardIdx?: number) => {
      const idx = typeof targetCardIdx === 'number' ? targetCardIdx : activeCardIndexRef.current;
      const card = cardsStateRef.current[idx];
      if (!card || card.isSkipped) return;
      setIsDetailOpen(false);
      setDetailTransitionPhase('idle');
      setDetailThumbRect(null);
      setDetailFloatingStartRect(null);
      setDetailTargetRect(null);
      setActiveRunnerCardIdx(idx);
    },
    []
  );

  const handlePersistPracticeSession = useCallback(
    (record: PracticeSessionRecord): boolean => {
      const cardIdx = cardsStateRef.current.findIndex((c) => c.id === record.cardId);
      const card = cardIdx >= 0 ? cardsStateRef.current[cardIdx] : undefined;
      if (!card) return false;

      // 1. Idempotently persist detailed per-activity practice session record (isolated in-memory during Debug mode)
      if (!isDebugModeRef.current) {
        const practiceSaved = upsertPracticeSession(record, activePreviewProfileId);
        if (!practiceSaved) return false;
      }

      const category =
        card.plan.activityCategory ?? inferActivityCategory(card.plan.id, card.plan.title);
      const exerciseType = mapActivityCategoryToExerciseType(category, card.plan.id);
      const computedMinutes = getPlanTotalMinutes(card.plan.activities, card.plan.durationMinutes);
      const plannedDurationMinutes =
        computedMinutes > 0 ? computedMinutes : inferDurationMinutes(card.plan.title);
      // Record exact completed minutes without rounding up sub-minute early exits to 1 min
      const guidedMinutes =
        record.totalGuidedSeconds >= 60
          ? Math.floor(record.totalGuidedSeconds / 60)
          : null;

      const detailParts: string[] = [];
      if (record.totalGuidedSeconds > 0) {
        detailParts.push(`Guided ${formatStepDuration(record.totalGuidedSeconds)}`);
      }
      if (record.totalConfirmedReps > 0) {
        detailParts.push(`${record.totalConfirmedReps} reps`);
      }
      const executionSummary = detailParts.join(' · ') || 'Guided session';
      const practiceSessionRecordId = `es::practice::${record.sessionId}`;

      const isStandaloneFirstPractice =
        !hasUserSetGoalRef.current && !onboardingStateRef.current.firstPracticeCompletedAt;
      const activeFormalCommitmentId =
        hasUserSetGoalRef.current && !isStandaloneFirstPractice
          ? planStoreRef.current.commitment?.id ?? null
          : null;

      // 2. Persist into unified PlanFoundationStore
      // - All targets reached on first run: mark card Completed (Tasks completed +1, deduplicated by logicalTaskId)
      // - Standalone pre-goal first practice is tagged isFirstPracticeStandalone so formal cycle stats remain independent
      // - Formal post-goal completions are stamped with activeFormalCommitmentId to keep cycles isolated
      // - All targets reached on Restart: keep Tasks completed unchanged, record separate actual practice session
      // - Ended early or skipped step: keep card uncompleted, record separate actual practice session if any work logged
      const storeSaved = updatePlanStore((prev) => {
        if (record.allTargetsReached) {
          if (category === 'rest') return prev;
          const alreadyDone = prev.taskCompletions.some(
            (t) => t.logicalTaskId === record.logicalTaskId && t.status === 'done'
          );
          if (!alreadyDone) {
            const { store } = completeTaskCard(prev, {
              logicalTaskId: record.logicalTaskId,
              dateKey: record.dateKey,
              completedAt: record.endedAt,
              hasExactTimestamp: true,
              cardId: record.cardId,
              planId: record.planId,
              originalPlanId: card.originalPlanId ?? record.planId,
              replacedFromPlanIds: card.replacedFromPlanIds ?? [],
              title: record.planTitle,
              exerciseSegments: [
                {
                  exerciseType,
                  title: record.planTitle,
                  plannedDurationMinutes,
                  actualDurationMinutes: guidedMinutes,
                  durationTrust: guidedMinutes !== null ? 'measured' : 'unknown',
                  linkedHabitId: null,
                },
              ],
              linkedHabitIds: [],
              note: `Completed via Today · ${executionSummary}`,
              isFirstPracticeStandalone: isStandaloneFirstPractice,
              commitmentId: activeFormalCommitmentId,
            });
            return store;
          }

          // Restart completion: preserve existing TaskCompletionRecord (Tasks completed stays 1),
          // and idempotently record this restarted practice session separately.
          if (prev.exerciseSessions.some((s) => s.id === practiceSessionRecordId)) {
            return prev;
          }
          const { store } = addExerciseSession(prev, {
            id: practiceSessionRecordId,
            exerciseType,
            dateKey: record.dateKey,
            occurredAt: record.endedAt,
            hasExactTimestamp: true,
            actualDurationMinutes: guidedMinutes,
            durationTrust: guidedMinutes !== null ? 'measured' : 'unknown',
            plannedDurationMinutes,
            source: 'manual',
            linkedHabitId: null,
            title: record.planTitle,
            note: `Restarted practice · ${executionSummary}`,
          });
          return store;
        }

        // Partial / ended-early / skipped session: never increment Tasks completed or mark card Completed
        const hasAnyRealWork =
          record.totalGuidedSeconds > 0 ||
          record.totalConfirmedReps > 0 ||
          record.steps.some((s) => s.status === 'completed');
        if (!hasAnyRealWork) return prev;
        if (prev.exerciseSessions.some((s) => s.id === practiceSessionRecordId)) {
          return prev;
        }
        const { store } = addExerciseSession(prev, {
          id: practiceSessionRecordId,
          exerciseType,
          dateKey: record.dateKey,
          occurredAt: record.endedAt,
          hasExactTimestamp: true,
          actualDurationMinutes: guidedMinutes,
          durationTrust: guidedMinutes !== null ? 'measured' : 'unknown',
          plannedDurationMinutes,
          source: 'manual',
          linkedHabitId: null,
          title: record.planTitle,
          note: `Partial practice · ${executionSummary}`,
        });
        return store;
      });

      if (!storeSaved) return false;

      if (record.allTargetsReached) {
        setCardsState((prev) =>
          prev.map((item, i) =>
            i === cardIdx
              ? { ...item, planState: 'completed', completedRecordId: record.logicalTaskId }
              : item
          )
        );
      }

      // 3. Track Day 0 valid first practice (full completion OR >= 60s cumulative guided practice)
      //    and trigger one-time "Make this a routine?" invitation when no goal is confirmed yet.
      const addedGuidedSeconds = Math.max(0, Math.round(record.totalGuidedSeconds));
      const prevOnboarding = onboardingStateRef.current;
      const nextAccumulatedSeconds =
        prevOnboarding.firstPracticeAccumulatedSeconds + addedGuidedSeconds;
      const qualifiesAsFirstPractice =
        record.allTargetsReached || nextAccumulatedSeconds >= 60;

      if (addedGuidedSeconds > 0 || qualifiesAsFirstPractice) {
        const nowIso = record.endedAt || new Date().toISOString();
        updateOnboardingState((prev) => {
          const updatedAccumulated = prev.firstPracticeAccumulatedSeconds + addedGuidedSeconds;
          const reachedFirstPractice =
            Boolean(prev.firstPracticeCompletedAt) ||
            record.allTargetsReached ||
            updatedAccumulated >= 60;
          const nextRoutineInviteStatus =
            reachedFirstPractice && !hasUserSetGoalRef.current && prev.routineInviteStatus === 'pending'
              ? 'shown'
              : prev.routineInviteStatus;
          return {
            ...prev,
            firstPracticeAccumulatedSeconds: updatedAccumulated,
            firstPracticeCompletedAt:
              prev.firstPracticeCompletedAt ?? (reachedFirstPractice ? nowIso : null),
            routineInviteStatus: nextRoutineInviteStatus,
            updatedAt: nowIso,
          };
        });
      }

      // 4. Best-effort Apple Health write for eligible breathing/movement sessions when connected
      //    (Genki's local session record above is always saved independently).
      void syncEligibleSessionToAppleHealth(
        {
          sessionId: record.sessionId,
          title: card.plan.title,
          activityCategory: category,
          startedAt: record.startedAt,
          endedAt: record.endedAt,
          durationSeconds: record.totalGuidedSeconds,
        },
        activePreviewProfileId
      );

      return true;
    },
    [activePreviewProfileId, updateOnboardingState, updatePlanStore]
  );

  const handleCloseRunner = useCallback(
    (result: { saved: boolean; allTargetsReached: boolean; hadPractice: boolean }) => {
      setActiveRunnerCardIdx(null);
      if (result.saved && !result.allTargetsReached && result.hadPractice) {
        showTodayNotice('Practice saved');
      }
      // If the user already set their first goal and just completed their first valid practice,
      // enter the 3-step setup flow (Daily Reminder -> Widget Guide -> Apple Health).
      maybeOpenPostGoalSetupFlow();
    },
    [maybeOpenPostGoalSetupFlow, showTodayNotice]
  );

  const undoCardCompleted = useCallback((targetIdx: number) => {
    const card = cardsStateRef.current[targetIdx];
    if (!card) return;

    hasCompletedRef.current = false;
    isHoldingRef.current = false;
    holdProgressRef.current = 0;
    setIsCompletedPop(false);
    setHoldProgress(0);

    // Strictly remove ONLY the exact record created by this card instance — never guess by current date + slot index
    const recordIdToRemove = card.completedRecordId;
    const logicalTaskId = card.taskInstanceId;

    setCardsState((prev) =>
      prev.map((item, i) =>
        i === targetIdx
          ? { ...item, planState: 'accepted', completedRecordId: null }
          : item
      )
    );

    if (recordIdToRemove || logicalTaskId) {
      updatePlanStore((prev) =>
        undoTaskCardCompletion(prev, {
          ...(recordIdToRemove ? { taskCompletionId: recordIdToRemove } : {}),
          logicalTaskId,
        })
      );
    }
  }, [updatePlanStore]);

  // Unified History / Plan mutations (single source of truth synchronized with Today)
  // Manual exercise logs NEVER create or increment Done task counts.
  const handleAddManualActivity = useCallback((input: ManualActivityInput): boolean => {
    const exerciseType = mapActivityCategoryToExerciseType(input.category);
    const cleanDuration =
      typeof input.durationMinutes === 'number' && input.durationMinutes > 0
        ? Math.round(input.durationMinutes)
        : null;
    return updatePlanStore((prev) => {
      const { store } = addExerciseSession(prev, {
        exerciseType,
        dateKey: input.dateKey,
        actualDurationMinutes: cleanDuration,
        durationTrust: cleanDuration !== null ? 'user_reported_actual' : 'unknown',
        plannedDurationMinutes: null,
        source: 'manual',
        linkedHabitId: null,
        title: input.title,
        note: input.note,
      });
      return store;
    });
  }, [updatePlanStore]);

  const handleUpdateActivity = useCallback((recordId: string, patch: ActivityUpdatePatch): boolean => {
    const exerciseType = mapActivityCategoryToExerciseType(patch.category);
    const cleanDuration =
      typeof patch.durationMinutes === 'number' && patch.durationMinutes > 0
        ? Math.round(patch.durationMinutes)
        : null;
    return updatePlanStore((prev) =>
      updateExerciseSession(prev, recordId, {
        ...(patch.dateKey ? { dateKey: patch.dateKey } : {}),
        exerciseType,
        title: patch.title,
        actualDurationMinutes: cleanDuration,
        durationTrust: cleanDuration !== null ? 'user_reported_actual' : 'unknown',
        note: patch.note,
      })
    );
  }, [updatePlanStore]);

  const handleDeleteActivity = useCallback((recordId: string): boolean => {
    const ok = updatePlanStore((prev) =>
      removeExerciseSession(prev, recordId, { cascadeTaskUndo: true })
    );
    if (!ok) return false;
    // If a Today card was linked to this deleted record, clear its completed binding so Today stays consistent
    setCardsState((prev) =>
      prev.map((item) =>
        item.completedRecordId === recordId || item.taskInstanceId === recordId
          ? { ...item, planState: item.planState === 'completed' ? 'accepted' : item.planState, completedRecordId: null }
          : item
      )
    );
    return true;
  }, [updatePlanStore]);

  const handleUpsertRestDay = useCallback((dateKey: string, note?: string): boolean => {
    return updatePlanStore((prev) => {
      const { store } = recordLifecycleEvent(prev, {
        type: 'rest',
        dateKey,
        source: 'plan',
        title: 'Mindful rest day',
        note: note?.trim() || 'Restorative recovery day',
        legacyRestRecordId: `rest::manual::${dateKey}`,
      });
      return store;
    });
  }, [updatePlanStore]);

  const handleDeleteRestRecord = useCallback((restId: string): boolean => {
    const ok = updatePlanStore((prev) => removeLifecycleEvent(prev, restId));
    if (!ok) return false;
    if (todayRestRecordIdRef.current === restId) {
      todayRestRecordIdRef.current = null;
      setIsRestDay(false);
    }
    return true;
  }, [updatePlanStore]);

  const handleClearDayRecords = useCallback((dateKey: string): boolean => {
    const removedActivityIds = new Set(
      activityRecordsRef.current.filter((r) => r.dateKey === dateKey).map((r) => r.id)
    );
    const hadTodayRest = restRecordsRef.current.some(
      (r) => r.dateKey === dateKey && r.id === todayRestRecordIdRef.current
    );

    const ok = updatePlanStore((prev) => clearRecordsForDate(prev, dateKey));
    if (!ok) return false;

    if (hadTodayRest) {
      todayRestRecordIdRef.current = null;
      setIsRestDay(false);
    }

    if (removedActivityIds.size > 0) {
      setCardsState((prev) =>
        prev.map((item) =>
          item.completedRecordId && removedActivityIds.has(item.completedRecordId)
            ? {
                ...item,
                planState: item.planState === 'completed' ? 'accepted' : item.planState,
                completedRecordId: null,
              }
            : item
        )
      );
    }
    return true;
  }, [updatePlanStore]);

  const setShowPlanBHint = useCallback((show: boolean, targetIdx?: number) => {
    const idx = targetIdx ?? activeCardIndexRef.current;
    setCardsState(prev =>
      prev.map((item, i) => (i === idx ? { ...item, showPlanBHint: show } : item))
    );
  }, []);

  const setCardSkipped = useCallback((cardId: string, skipped: boolean) => {
    setCardsState(prev =>
      prev.map((item) => (item.id === cardId ? { ...item, isSkipped: skipped } : item))
    );
  }, []);

  const unskippedCardIndices = useMemo(
    () =>
      cardsState.reduce<number[]>((acc, item, idx) => {
        if (!item.isSkipped) acc.push(idx);
        return acc;
      }, []),
    [cardsState]
  );

  type TodayWeatherCondition =
    | 'thunderstorm'
    | 'rain'
    | 'drizzle'
    | 'partly-cloudy'
    | 'snow'
    | 'sleet'
    | 'clear'
    | 'cloudy'
    | 'fog';

  interface TodayWeatherState {
    available: boolean;
    temperatureC: number | null;
    condition: TodayWeatherCondition | null;
  }

  const WEATHER_ASSET_MAP: Partial<Record<TodayWeatherCondition, string>> = {
    thunderstorm: '/assets/weather/thunderstorm.png',
    rain: '/assets/weather/rain.png',
    drizzle: '/assets/weather/rain.png',
    'partly-cloudy': '/assets/weather/partly-cloudy.png',
    snow: '/assets/weather/snow.png',
    sleet: '/assets/weather/snow.png',
  };

  // Measured visible bounds inside each 512x512 weather PNG (alpha > 12) for vertical center & right-edge alignment
  const WEATHER_ASSET_INSETS: Record<string, { centerYRatio: number; rightRatio: number }> = {
    '/assets/weather/thunderstorm.png': { centerYRatio: 255.5 / 512, rightRatio: 88 / 512 },
    '/assets/weather/rain.png': { centerYRatio: 255.5 / 512, rightRatio: 88 / 512 },
    '/assets/weather/partly-cloudy.png': { centerYRatio: 252 / 512, rightRatio: 88 / 512 },
    '/assets/weather/snow.png': { centerYRatio: 255.5 / 512, rightRatio: 88 / 512 },
  };

  // Single unified weather state shared by both weather visual and temperature text
  const [todayWeather] = useState<TodayWeatherState>(() => {
    const validConditions: TodayWeatherCondition[] = [
      'thunderstorm',
      'rain',
      'drizzle',
      'partly-cloudy',
      'snow',
      'sleet',
      'clear',
      'cloudy',
      'fog',
    ];
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('weather')?.trim().toLowerCase();
      if (param === 'unavailable' || param === 'none') {
        return { available: false, temperatureC: null, condition: null };
      }
      if (param && (validConditions as string[]).includes(param)) {
        return {
          available: true,
          temperatureC: 18,
          condition: param as TodayWeatherCondition,
        };
      }
    }
    return {
      available: true,
      temperatureC: 18,
      condition: 'partly-cloudy',
    };
  });

  const weatherAssetSrc =
    todayWeather.available && todayWeather.condition
      ? WEATHER_ASSET_MAP[todayWeather.condition] ?? null
      : null;

  // Carousel drag & swipe states
  const [dragDeltaX, setDragDeltaX] = useState<number>(0);
  const [isDraggingCarousel, setIsDraggingCarousel] = useState<boolean>(false);
  const carouselDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    currentX: number;
    startTime: number;
    axis: 'x' | 'y' | null;
  } | null>(null);
  const didSwipeCarouselRef = useRef<boolean>(false);
  const lastCarouselSwipeTimeRef = useRef<number>(-1000);

  const [isRestDay, setIsRestDay] = useState<boolean>(() => Boolean(initialTodayRestEvent));

  // Hydrate isolated dev preview profile asynchronously ONLY when activePreviewProfileId is active
  // (never loaded in production shared deployments without ?preview=plan-review).
  useEffect(() => {
    if (!activePreviewProfileId) return;
    let cancelled = false;
    const resetRequested = isPreviewResetRequestedFromUrl();
    void import('./utils/prototypeDemoSeed')
      .then((mod) => {
        if (cancelled) return;
        previewSeedModuleRef.current = mod;
        const loaded = mod.loadPreviewProfileStore(activePreviewProfileId, {
          now: new Date(),
          reset: resetRequested,
        });
        planStoreRef.current = loaded;
        setPlanStore(loaded);

        const todayKey = initialTodayDateKeyRef.current;
        const doneTasks = loaded.taskCompletions.filter((t) => t.status === 'done');
        setCardsState((prev) =>
          prev.map((item) => {
            const matched = doneTasks.find(
              (rec) =>
                rec.logicalTaskId === item.taskInstanceId ||
                rec.logicalTaskId === `${todayKey}::${item.id}`
            );
            if (!matched) return item;
            return {
              ...item,
              taskInstanceId: matched.logicalTaskId ?? item.taskInstanceId,
              completedRecordId: matched.id,
              originalPlanId: matched.originalPlanId ?? item.originalPlanId,
              replacedFromPlanIds: matched.replacedFromPlanIds ?? item.replacedFromPlanIds,
              planState: 'completed',
            };
          })
        );
        const todayRest = loaded.lifecycleEvents.find(
          (e) => e.type === 'rest' && e.source === 'today' && e.dateKey === todayKey
        );
        if (todayRest) {
          todayRestRecordIdRef.current = todayRest.legacyRestRecordId ?? todayRest.id;
          setIsRestDay(true);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activePreviewProfileId]);

  // Discover tab saved bookmarks state (versioned localStorage, starts empty when unset)
  const [savedItemIds, setSavedItemIds] = useState<string[]>(() => loadSavedDiscoverIds());
  const [isSavedSheetOpen, setIsSavedSheetOpen] = useState<boolean>(false);
  const [isDiscoverWebViewOpen, setIsDiscoverWebViewOpen] = useState<boolean>(false);
  const [isPlanOverlayOpen, setIsPlanOverlayOpen] = useState<boolean>(false);

  const handleToggleSave = useCallback((id: string) => {
    setSavedItemIds((prev) => {
      const next = toggleSavedDiscoverId(prev, id);
      if (!isDebugModeRef.current) {
        saveSavedDiscoverIds(next);
      }
      return next;
    });
  }, []);

  // Idle-prefetch Plan & Discover JS chunks right after Today first paint settles.
  useEffect(() => {
    let cancelled = false;
    let idleId: number | null = null;
    let timerId: number | null = null;

    const prefetchSecondaryTabs = () => {
      if (cancelled) return;
      void loadPlanView().catch(() => {});
      void loadDiscoverView().catch(() => {});
    };

    timerId = window.setTimeout(() => {
      if (cancelled) return;
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(prefetchSecondaryTabs, { timeout: 1000 });
      } else {
        prefetchSecondaryTabs();
      }
    }, 300);

    return () => {
      cancelled = true;
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  // Hold-to-complete animation state (3 seconds = 3000ms)
  const HOLD_DURATION_MS = 3000;
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [waveTimeSec, setWaveTimeSec] = useState(0);
  const [isCompletedPop, setIsCompletedPop] = useState(false);
  const [isAccessibleConfirmOpen, setIsAccessibleConfirmOpen] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  const fallTimerRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);
  const waveOriginRef = useRef<number>(0);
  const holdProgressRef = useRef<number>(0);
  const lastTouchTimeRef = useRef<number>(0);
  const isHoldingRef = useRef<boolean>(false);
  const hasCompletedRef = useRef<boolean>(false);

  // Detail Sheet state
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  // Individual movement detail sheet state (preserves Today carousel & list scroll underneath)
  const [activeMovementDetail, setActiveMovementDetail] = useState<MovementDetailEntry | null>(null);
  const handleOpenMovementDetail = useCallback((step: PlanActivityStep) => {
    setActiveMovementDetail(getMovementDetailForStep(step));
  }, []);
  const handleCloseMovementDetail = useCallback(() => {
    setActiveMovementDetail(null);
  }, []);

  // Chat modal overlay state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isChatSheetExited, setIsChatSheetExited] = useState(true);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const savedGeneralChatRef = useRef<ChatMessage[]>([]);
  const [sheetInput, setSheetInput] = useState('');
  const [inputPlaceholder, setInputPlaceholder] = useState('Type your response…');
  const [activePlanChat, setActivePlanChat] = useState<PlanNovaChatRequest | null>(null);
  const activePlanChatRef = useRef<PlanNovaChatRequest | null>(activePlanChat);
  activePlanChatRef.current = activePlanChat;
  const [planChatTextEvent, setPlanChatTextEvent] = useState<PlanNovaChatTextEvent | null>(null);
  const lastPlanUserMessageRef = useRef<string>('');
  interface PendingChatAttachment {
    id: string;
    file: File;
    name: string;
    kind: 'image' | 'pdf' | 'text';
    previewUrl?: string;
  }
  const [chatAttachments, setChatAttachments] = useState<PendingChatAttachment[]>([]);
  const chatFileInputRef = useRef<HTMLInputElement>(null);
  const attachmentSourceRef = useRef<'home' | 'drawer'>('drawer');
  const chatAttachmentsRef = useRef<PendingChatAttachment[]>([]);
  chatAttachmentsRef.current = chatAttachments;

  // Adjust-in-Chat -> Today Card replacement animation state & refs
  const adjustSessionRef = useRef<{ cardId: string; initialOldPlan: PlanItem } | null>(null);
  const [pendingPlanUpdate, setPendingPlanUpdate] = useState<{
    cardId: string;
    oldPlan: PlanItem;
    newPlan: PlanItem;
  } | null>(null);
  const pendingPlanUpdateRef = useRef<{
    cardId: string;
    oldPlan: PlanItem;
    newPlan: PlanItem;
  } | null>(null);
  pendingPlanUpdateRef.current = pendingPlanUpdate;
  const [activeCardWipeAnim, setActiveCardWipeAnim] = useState<CardWipeAnimState | null>(null);
  const cardWipeRunIdRef = useRef<number>(0);
  const cardWipeDelayTimerRef = useRef<number | null>(null);
  const cardWipeCancelledRef = useRef<boolean>(false);
  const expectedCardIdDuringWipeRef = useRef<string | null>(null);
  const expectedVirtualIdxDuringWipeRef = useRef<number | null>(null);
  const isProgrammaticCenteringRef = useRef<boolean>(false);
  const cardSweepGlowRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef<boolean>(true);

  // Media Thumbnail continuous transition refs and states
  interface MediaFrameRect {
    top: number;
    left: number;
    width: number;
    height: number;
    borderRadius: number;
  }
  const cardThumbnailRef = useRef<HTMLButtonElement>(null);
  const detailSheetRef = useRef<HTMLDivElement>(null);
  const detailHeaderRef = useRef<HTMLDivElement>(null);
  const detailScrollBodyRef = useRef<HTMLDivElement>(null);
  const detailMediaHeroRef = useRef<HTMLDivElement>(null);
  const floatingMediaRef = useRef<HTMLDivElement>(null);
  const transitionRunIdRef = useRef<number>(0);
  const [detailTransitionRunId, setDetailTransitionRunId] = useState<number>(0);
  const [detailTransitionPhase, setDetailTransitionPhase] = useState<'idle' | 'opening' | 'open' | 'closing'>('idle');
  const [detailThumbRect, setDetailThumbRect] = useState<MediaFrameRect | null>(null);
  const [detailFloatingStartRect, setDetailFloatingStartRect] = useState<MediaFrameRect | null>(null);
  const [detailTargetRect, setDetailTargetRect] = useState<MediaFrameRect | null>(null);

  // Layout and transition geometry refs
  const phoneFrameRef = useRef<HTMLDivElement>(null);
  const chatSheetRef = useRef<HTMLDivElement>(null);
  const planCardRef = useRef<HTMLDivElement>(null);
  const cardContentRef = useRef<HTMLDivElement>(null);
  const [cardContentHeight, setCardContentHeight] = useState<number | null>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);
  const [bottomBarHeight, setBottomBarHeight] = useState<number>(76);
  const shouldReduceMotion = Boolean(useReducedMotion());

  const [frameSize, setFrameSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' && window.innerWidth > 0 ? Math.min(window.innerWidth, 393) : 393,
    height: typeof window !== 'undefined' && window.innerHeight > 0 ? Math.min(window.innerHeight, 852) : 844,
  }));

  // Typing state for Nova
  const [isTyping, setIsTyping] = useState(false);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Isolated Debug Snapshot & Scenario Jump Orchestrator
  const preDebugSnapshotRef = useRef<{
    storage: LocalStorageSnapshot;
    activeTab: 'Today' | 'Plan' | 'Discover';
    activeVirtualIndex: number;
    cardsState: SuggestionCardItemState[];
    planStore: PlanFoundationStore;
    onboardingState: Day0OnboardingState;
    savedItemIds: string[];
    isRestDay: boolean;
    todayRestRecordId: string | null;
    chatMessages: ChatMessage[];
    sheetInput: string;
    isChatOpen: boolean;
    isChatSheetExited: boolean;
    activePlanChat: PlanNovaChatRequest | null;
    isSavedSheetOpen: boolean;
    isTyping: boolean;
  } | null>(null);

  const ensureDebugModeEntered = useCallback(() => {
    if (isDebugModeRef.current) return;
    preDebugSnapshotRef.current = {
      storage: captureLocalStorageSnapshot(),
      activeTab,
      activeVirtualIndex,
      cardsState: cardsStateRef.current.map((c) => ({ ...c })),
      planStore: planStoreRef.current,
      onboardingState: onboardingStateRef.current,
      savedItemIds: [...savedItemIds],
      isRestDay,
      todayRestRecordId: todayRestRecordIdRef.current,
      chatMessages: [...chatMessages],
      sheetInput,
      isChatOpen,
      isChatSheetExited,
      activePlanChat,
      isSavedSheetOpen,
      isTyping,
    };
    isDebugModeRef.current = true;
    setIsDebugMode(true);
  }, [
    activeTab,
    activeVirtualIndex,
    savedItemIds,
    isRestDay,
    chatMessages,
    sheetInput,
    isChatOpen,
    isChatSheetExited,
    activePlanChat,
    isSavedSheetOpen,
    isTyping,
  ]);

  const handleExitDebugMode = useCallback(() => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    const snap = preDebugSnapshotRef.current;
    preDebugSnapshotRef.current = null;

    setIsDebugPanelOpen(false);
    setActiveDebugScenarioId(null);
    setDebugRunnerInitialState(null);
    setDebugDiscoverOverride(null);
    setDebugPlanDirective(null);
    setActiveRunnerCardIdx(null);
    setActiveMovementDetail(null);
    setIsDetailOpen(false);
    setDetailTransitionPhase('idle');
    setChatAttachments([]);

    if (snap) {
      restoreLocalStorageSnapshot(snap.storage);
      planStoreRef.current = snap.planStore;
      setPlanStore(snap.planStore);
      onboardingStateRef.current = snap.onboardingState;
      setOnboardingState(snap.onboardingState);
      setCardsState(snap.cardsState);
      setActiveVirtualIndex(snap.activeVirtualIndex);
      setSavedItemIds(snap.savedItemIds);
      todayRestRecordIdRef.current = snap.todayRestRecordId;
      setIsRestDay(snap.isRestDay);
      setChatMessages(snap.chatMessages);
      setSheetInput(snap.sheetInput);
      setIsChatOpen(false);
      setIsChatSheetExited(true);
      setActivePlanChat(null);
      setIsSavedSheetOpen(false);
      setIsTyping(false);
      setActiveTab('Today');
      setSelectedNavTab('Today');
    } else {
      setActiveTab('Today');
      setSelectedNavTab('Today');
    }

    isDebugModeRef.current = false;
    setIsDebugMode(false);
  }, []);

  const buildDebugTodayCards = useCallback(
    (card0State: 'suggested' | 'accepted' | 'completed' = 'suggested'): SuggestionCardItemState[] => {
      const todayKey = toLocalDateKey(new Date());
      const base: { id: string; plan: PlanItem }[] = [
        { id: 'card-0', plan: LUNCH_BREAK_RESET_PLAN },
        { id: 'card-1', plan: MOBILITY_PLAN },
        { id: 'card-2', plan: YOGA_FLOW_PLAN },
      ];
      return base.map(({ id, plan }, idx) => ({
        id,
        taskInstanceId: `debug-task::${todayKey}::${id}`,
        completedRecordId: idx === 0 && card0State === 'completed' ? `debug-done-${todayKey}` : null,
        originalPlanId: plan.id,
        replacedFromPlanIds: [],
        plan,
        planState: idx === 0 ? card0State : 'suggested',
        showPlanBHint: true,
        isSkipped: false,
      }));
    },
    []
  );

  const handleSelectDebugScenario = useCallback(
    (scenarioId: string) => {
      ensureDebugModeEntered();
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }

      const nonce = ++debugNonceRef.current;
      setActiveDebugScenarioId(scenarioId);
      setIsDebugPanelOpen(false);

      // Clear transient layers before activating target state
      setActiveRunnerCardIdx(null);
      setDebugRunnerInitialState(null);
      setActiveMovementDetail(null);
      setIsDetailOpen(false);
      setDetailTransitionPhase('idle');
      setIsChatOpen(false);
      setIsChatSheetExited(true);
      setActivePlanChat(null);
      setIsTyping(false);
      setChatAttachments([]);
      setSheetInput('');
      setIsSavedSheetOpen(false);
      setDebugDiscoverOverride(null);
      if (!scenarioId.startsWith('plan-')) {
        setDebugPlanDirective({ nonce, module: null });
      }

      // Helper for Today + Runner cards
      const setDebugCardsAndFocus = (
        cardIdx: number,
        card0State: 'suggested' | 'accepted' | 'completed' = 'suggested',
        restDay = false
      ) => {
        const nextCards = buildDebugTodayCards(card0State);
        cardsStateRef.current = nextCards;
        setCardsState(nextCards);
        setActiveVirtualIndex(cardIdx);
        setIsRestDay(restDay);
        setActiveTab('Today');
        setSelectedNavTab('Today');
      };

      // ─── Today States ───────────────────────────────────────────────────────
      if (scenarioId === 'today-card-1') {
        setDebugCardsAndFocus(0, 'suggested', false);
        return;
      }
      if (scenarioId === 'today-card-2') {
        setDebugCardsAndFocus(1, 'suggested', false);
        return;
      }
      if (scenarioId === 'today-card-3') {
        setDebugCardsAndFocus(2, 'suggested', false);
        return;
      }
      if (scenarioId === 'today-in-progress') {
        setDebugCardsAndFocus(0, 'accepted', false);
        return;
      }
      if (scenarioId === 'today-completed' || scenarioId === 'today-restart') {
        setDebugCardsAndFocus(0, 'completed', false);
        return;
      }
      if (scenarioId === 'today-rest') {
        setDebugCardsAndFocus(0, 'suggested', true);
        return;
      }
      if (scenarioId === 'today-movement-video') {
        setDebugCardsAndFocus(0, 'suggested', false);
        const videoStep = LUNCH_BREAK_RESET_PLAN.activities?.[1] ?? LUNCH_BREAK_RESET_PLAN.activities?.[0];
        if (videoStep) {
          setActiveMovementDetail(getMovementDetailForStep(videoStep));
        }
        return;
      }
      if (scenarioId === 'today-movement-no-video') {
        setDebugCardsAndFocus(0, 'suggested', false);
        const noVideoStep = LUNCH_BREAK_RESET_PLAN.activities?.[2];
        if (noVideoStep) {
          setActiveMovementDetail(getMovementDetailForStep(noVideoStep));
        }
        return;
      }

      // ─── 练习工具 (Exercise Session Runner) States ──────────────────────────
      if (scenarioId.startsWith('runner-')) {
        const openRunnerWith = (cardIdx: number, initial: Omit<RunnerDebugInitialState, 'nonce'>) => {
          setDebugCardsAndFocus(cardIdx, 'suggested', false);
          setDebugRunnerInitialState({ ...initial, nonce });
          setActiveRunnerCardIdx(cardIdx);
        };

        switch (scenarioId) {
          case 'runner-step-first':
            openRunnerWith(0, { stepIndex: 0 });
            return;
          case 'runner-step-middle':
            openRunnerWith(0, { stepIndex: 1 });
            return;
          case 'runner-step-last':
            openRunnerWith(0, { stepIndex: 2 });
            return;
          case 'runner-guidance-breath':
            openRunnerWith(0, { stepIndex: 0 });
            return;
          case 'runner-guidance-stretch':
            // Card 1 (MOBILITY_PLAN) step 0 is bilateral pose_loop with switchSides: true
            openRunnerWith(1, { stepIndex: 0, remainingSeconds: 32 });
            return;
          case 'runner-guidance-walk':
            // Card 0 step 2 is Easy walk (pocket_ambient)
            openRunnerWith(0, { stepIndex: 2 });
            return;
          case 'runner-running':
            openRunnerWith(0, { stepIndex: 1, remainingSeconds: 45, isPaused: false });
            return;
          case 'runner-paused':
            openRunnerWith(0, { stepIndex: 1, remainingSeconds: 42, isPaused: true });
            return;
          case 'runner-2s-left':
            openRunnerWith(0, { stepIndex: 0, remainingSeconds: 2, isPaused: false });
            return;
          case 'runner-auto-advance':
            openRunnerWith(0, { stepIndex: 0, remainingSeconds: 2, isPaused: false });
            return;
          case 'runner-ended-early':
            openRunnerWith(0, { stepIndex: 1, isPaused: true, openExitConfirm: true });
            return;
          case 'runner-save-error':
            openRunnerWith(0, { stepIndex: 2, initialPhase: 'save_error' });
            return;
          default:
            openRunnerWith(0, { stepIndex: 0 });
            return;
        }
      }

      // ─── Plan States ────────────────────────────────────────────────────────
      if (scenarioId.startsWith('plan-')) {
        const cyclePresetMap: Record<string, CycleDebugPreset> = {
          'plan-home': 'standard',
          'plan-goal-view': 'standard',
          'plan-rhythm-detail': 'standard',
          'plan-cycle-avg-pace': 'avg_pace',
          'plan-cycle-early': 'early',
          'plan-cycle-zero': 'zero',
          'plan-cycle-missing': 'missing',
          'plan-cycle-paused': 'paused',
          'plan-cycle-ended': 'ended',
          'plan-cycle-below-band': 'below_band',
          'plan-cycle-day7-neck': 'day7_neck',
          'plan-cycle-expired-review': 'expired_review',
          'plan-cycle-target-reached': 'target_reached',
        };
        const cyclePreset = cyclePresetMap[scenarioId];
        const lastWeekAnswered = scenarioId === 'plan-last-week-answered';
        const bundle = buildDebugPlanBundle({ lastWeekAnswered });
        const targetStore = cyclePreset ? buildCycleDebugStore(cyclePreset) : bundle.store;
        planStoreRef.current = targetStore;
        setPlanStore(targetStore);
        setHasVisitedPlan(true);
        setActiveTab('Plan');
        setSelectedNavTab('Plan');

        if (scenarioId === 'plan-rhythm-detail' || scenarioId.startsWith('plan-cycle-')) {
          setDebugPlanDirective({ nonce, module: null });
          return;
        }

        switch (scenarioId) {
          case 'plan-home':
            setDebugPlanDirective({ nonce, module: null });
            return;
          case 'plan-goal-view':
            setDebugPlanDirective({ nonce, module: 'goal' });
            return;
          case 'plan-goal-edit':
            setDebugPlanDirective({ nonce, module: 'goal', goalNovaAction: 'adjust' });
            return;
          case 'plan-goal-review':
            setDebugPlanDirective({ nonce, module: 'goal', goalNovaAction: 'review' });
            return;
          case 'plan-this-week-current':
            setDebugPlanDirective({ nonce, module: null, openWeekSheet: true, weekSheetOffset: 0 });
            return;
          case 'plan-this-week-past':
            setDebugPlanDirective({ nonce, module: null, openWeekSheet: true, weekSheetOffset: -1 });
            return;
          case 'plan-this-week-selected-day':
            setDebugPlanDirective({
              nonce,
              module: null,
              openWeekSheet: true,
              weekSheetOffset: 0,
              selectedDateKey: bundle.activeDateKey,
            });
            return;
          case 'plan-last-week-unanswered':
          case 'plan-last-week-answered':
            setDebugPlanDirective({ nonce, module: 'weekly_review' });
            return;
          case 'plan-history-active':
            setDebugPlanDirective({ nonce, module: 'history', selectedDateKey: bundle.activeDateKey });
            return;
          case 'plan-history-rest':
            setDebugPlanDirective({ nonce, module: 'history', selectedDateKey: bundle.restDateKey });
            return;
          case 'plan-history-empty':
            setDebugPlanDirective({ nonce, module: 'history', selectedDateKey: bundle.emptyDateKey });
            return;
          case 'plan-preferences-unsaved':
            setDebugPlanDirective({ nonce, module: 'preferences', preferencesMode: 'unsaved' });
            return;
          case 'plan-preferences-saved':
            setDebugPlanDirective({ nonce, module: 'preferences', preferencesMode: 'saved' });
            return;
          case 'plan-health-connected':
            setDebugPlanDirective({ nonce, module: 'health', healthConnected: true });
            return;
          case 'plan-health-unconnected':
            setDebugPlanDirective({ nonce, module: 'health', healthConnected: false });
            return;
          default:
            setDebugPlanDirective({ nonce, module: null });
            return;
        }
      }

      // ─── Discover States ────────────────────────────────────────────────────
      if (scenarioId.startsWith('discover-')) {
        setHasVisitedDiscover(true);
        setActiveTab('Discover');
        setSelectedNavTab('Discover');

        switch (scenarioId) {
          case 'discover-feed':
            setSavedItemIds(['box-breathing']);
            setIsSavedSheetOpen(false);
            setDebugDiscoverOverride({ nonce, feedStatus: 'ready', openDetailItemId: null });
            return;
          case 'discover-saved-empty':
            setSavedItemIds([]);
            setDebugDiscoverOverride({ nonce, feedStatus: 'ready', openDetailItemId: null });
            setIsSavedSheetOpen(true);
            return;
          case 'discover-saved-items':
            setSavedItemIds([
              'box-breathing',
              'chair-yoga',
              'after-lunch-walk',
            ]);
            setDebugDiscoverOverride({ nonce, feedStatus: 'ready', openDetailItemId: null });
            setIsSavedSheetOpen(true);
            return;
          case 'discover-detail':
            setSavedItemIds(['box-breathing']);
            setIsSavedSheetOpen(false);
            setDebugDiscoverOverride({
              nonce,
              feedStatus: 'ready',
              openDetailItemId: 'box-breathing',
            });
            return;
          case 'discover-loading':
            setIsSavedSheetOpen(false);
            setDebugDiscoverOverride({ nonce, feedStatus: 'loading', openDetailItemId: null });
            return;
          case 'discover-empty':
            setIsSavedSheetOpen(false);
            setDebugDiscoverOverride({ nonce, feedStatus: 'empty', openDetailItemId: null });
            return;
          case 'discover-error':
            setIsSavedSheetOpen(false);
            setDebugDiscoverOverride({ nonce, feedStatus: 'error', openDetailItemId: null });
            return;
          default:
            setDebugDiscoverOverride({ nonce, feedStatus: 'ready', openDetailItemId: null });
            return;
        }
      }

      // ─── Nova Chat States ───────────────────────────────────────────────────
      if (scenarioId.startsWith('nova-')) {
        setDebugCardsAndFocus(0, 'suggested', false);
        setIsChatSheetExited(false);
        setIsChatOpen(true);
        setInputPlaceholder('Message Nova…');

        if (scenarioId === 'nova-empty') {
          setChatMessages([]);
          return;
        }

        const sampleHistory: ChatMessage[] = [
          {
            id: `debug-nova-1-${nonce}`,
            sender: 'user',
            text: 'I only have about 10 minutes between meetings today.',
          },
          {
            id: `debug-nova-2-${nonce}`,
            sender: 'ai',
            text: 'A short lunch reset works well here—3 minutes of breathing, shoulder rolls, and an easy walk to clear your head.',
          },
          {
            id: `debug-nova-3-${nonce}`,
            sender: 'user',
            text: 'Sounds manageable. Can we keep it gentle on my neck?',
          },
          {
            id: `debug-nova-4-${nonce}`,
            sender: 'ai',
            text: 'Of course. Keep your circles small and slow, and pause anytime if your upper back feels tight.',
          },
        ];

        if (scenarioId === 'nova-history') {
          setChatMessages(sampleHistory);
          return;
        }

        if (scenarioId === 'nova-typing-input') {
          setChatMessages(sampleHistory.slice(0, 2));
          setSheetInput('Can we swap the walk for a seated stretch today?');
          return;
        }

        if (scenarioId === 'nova-attachment-added') {
          setChatMessages(sampleHistory.slice(0, 2));
          const imgFile = new File(['debug-image'], 'posture-check.png', { type: 'image/png' });
          const pdfFile = new File(['debug-pdf'], 'physio-notes.pdf', { type: 'application/pdf' });
          setChatAttachments([
            {
              id: `debug-att-img-${nonce}`,
              file: imgFile,
              name: 'posture-check.png',
              kind: 'image',
              previewUrl: DEBUG_NOVA_ATTACHMENT_IMAGE_DATA_URL,
            },
            {
              id: `debug-att-pdf-${nonce}`,
              file: pdfFile,
              name: 'physio-notes.pdf',
              kind: 'pdf',
            },
          ]);
          return;
        }

        if (scenarioId === 'nova-replying') {
          setChatMessages([
            ...sampleHistory.slice(0, 2),
            {
              id: `debug-nova-user-wait-${nonce}`,
              sender: 'user',
              text: 'Could you suggest a gentler afternoon routine?',
            },
          ]);
          setIsTyping(true);
          return;
        }

        if (scenarioId === 'nova-confirm-card') {
          setChatMessages([
            {
              id: `debug-nova-confirm-u-${nonce}`,
              sender: 'user',
              text: 'My energy is a bit low today—can we lighten the plan?',
            },
            {
              id: `debug-nova-confirm-ai-${nonce}`,
              sender: 'ai',
              text: 'Here are two lighter options for Today. Pick one to update your card right away:',
              options: [
                {
                  label: 'Swap to 5-min Desk stiffness relief',
                  action: 'accept',
                  targetPlan: MOBILITY_PLAN,
                  primary: true,
                },
                {
                  label: 'Take a gentle rest day instead',
                  action: 'skip_task',
                },
              ],
            },
          ]);
          setActivePlanChat({
            id: `debug-plan-confirm-${nonce}`,
            kind: 'review_goal',
            actionTitle: 'Review goal',
            sourceModule: 'goal',
            sourceLabel: 'About this goal',
            introMessage: 'Quick check-in: how does “Get back into running” feel this week?',
            inputPlaceholder: 'Add a note (optional)…',
            goalTitle: 'Get back into running',
            initialFeeling: 'steady',
            initialNote: '',
            onCommit: () => ({ ok: true, confirmedSummary: 'Check-in saved (Debug).' }),
          });
          return;
        }
      }
    },
    [buildDebugTodayCards, ensureDebugModeEntered]
  );

  // Convert any element's viewport rect into phoneFrameRef padding-box local coordinates
  const toFrameLocalRect = useCallback((el: HTMLElement | null, fallbackRadius: number): MediaFrameRect | null => {
    const frameEl = phoneFrameRef.current;
    if (!el || !frameEl) return null;
    const fRect = frameEl.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    if (fRect.width <= 0 || fRect.height <= 0 || elRect.width <= 0 || elRect.height <= 0) {
      return null;
    }
    const radius = parseFloat(window.getComputedStyle(el).borderTopLeftRadius);
    return {
      top: elRect.top - (fRect.top + frameEl.clientTop),
      left: elRect.left - (fRect.left + frameEl.clientLeft),
      width: elRect.width,
      height: elRect.height,
      borderRadius: Number.isFinite(radius) ? radius : fallbackRadius,
    };
  }, []);

  // Measure live rect of cardThumbnail inside phoneFrame at this exact instant
  const getLiveThumbnailRect = useCallback((): MediaFrameRect | null => {
    return toFrameLocalRect(cardThumbnailRef.current, 12);
  }, [toFrameLocalRect]);

  // Measure settled (y = 0) rect of detailMediaHeroRef inside phoneFrame, canceling drawer slide transform
  const measureSettledDetailHeroRect = useCallback((): MediaFrameRect | null => {
    const frameEl = phoneFrameRef.current;
    const sheetEl = detailSheetRef.current;
    const heroEl = detailMediaHeroRef.current;
    if (!frameEl || !sheetEl || !heroEl) return null;

    const heroRect = heroEl.getBoundingClientRect();
    const sheetRect = sheetEl.getBoundingClientRect();
    if (heroRect.width <= 0 || heroRect.height <= 0 || sheetRect.height <= 0) {
      return null;
    }

    const settledSheetTop = frameEl.clientHeight - sheetRect.height;
    const settledSheetLeft = sheetEl.offsetLeft;
    const radius = parseFloat(window.getComputedStyle(heroEl).borderTopLeftRadius);

    return {
      top: settledSheetTop + (heroRect.top - sheetRect.top),
      left: settledSheetLeft + (heroRect.left - sheetRect.left),
      width: heroRect.width,
      height: heroRect.height,
      borderRadius: Number.isFinite(radius) ? radius : 22,
    };
  }, []);

  // Update frame dimensions and bottom bar whenever phoneFrameRef or bottomBarRef resizes
  useEffect(() => {
    const frameEl = phoneFrameRef.current;
    if (!frameEl) return;
    const updateSize = () => {
      const rect = frameEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFrameSize({ width: rect.width, height: rect.height });
      }
      if (bottomBarRef.current) {
        const bHeight = bottomBarRef.current.offsetHeight;
        if (bHeight > 0) {
          setBottomBarHeight(bHeight);
        }
      }
    };
    updateSize();

    const ro = new ResizeObserver(() => updateSize());
    ro.observe(frameEl);
    if (bottomBarRef.current) {
      ro.observe(bottomBarRef.current);
    }
    window.addEventListener('resize', updateSize);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [activeTab]);

  // Pre-paint DOM measurement for settled detail hero target rect while opening
  useLayoutEffect(() => {
    if (!isDetailOpen || detailTransitionPhase !== 'opening') return;

    const scrollEl = detailScrollBodyRef.current;
    if (scrollEl && scrollEl.scrollTop !== 0) {
      scrollEl.scrollTop = 0;
    }

    const isSameRect = (a: MediaFrameRect | null, b: MediaFrameRect | null) => {
      if (a === b) return true;
      if (!a || !b) return false;
      return (
        Math.abs(a.top - b.top) <= 0.25 &&
        Math.abs(a.left - b.left) <= 0.25 &&
        Math.abs(a.width - b.width) <= 0.25 &&
        Math.abs(a.height - b.height) <= 0.25 &&
        Math.abs(a.borderRadius - b.borderRadius) <= 0.25
      );
    };

    const syncTarget = () => {
      const measured = measureSettledDetailHeroRect();
      if (!measured) return;
      setDetailTargetRect((prev) => (isSameRect(prev, measured) ? prev : measured));
    };

    syncTarget();

    const ro = new ResizeObserver(() => {
      syncTarget();
    });
    if (detailSheetRef.current) ro.observe(detailSheetRef.current);
    if (detailHeaderRef.current) ro.observe(detailHeaderRef.current);
    if (detailMediaHeroRef.current) ro.observe(detailMediaHeroRef.current);

    return () => ro.disconnect();
  }, [isDetailOpen, detailTransitionPhase, currentPlan.id, frameSize, measureSettledDetailHeroRect]);

  // Dynamically observe planCard content height
  useEffect(() => {
    const el = cardContentRef.current;
    if (!el) return;
    const updateHeight = () => {
      if (el.offsetHeight > 0) {
        setCardContentHeight(el.offsetHeight);
      }
    };
    updateHeight();
    const ro = new ResizeObserver(() => updateHeight());
    ro.observe(el);
    return () => ro.disconnect();
  }, [planState, currentPlan]);

  const cancelPendingAndActiveCardUpdate = useCallback(() => {
    cardWipeCancelledRef.current = true;
    if (cardWipeDelayTimerRef.current !== null) {
      window.clearTimeout(cardWipeDelayTimerRef.current);
      cardWipeDelayTimerRef.current = null;
    }
    expectedCardIdDuringWipeRef.current = null;
    expectedVirtualIdxDuringWipeRef.current = null;
    pendingPlanUpdateRef.current = null;
    setPendingPlanUpdate(null);
    setActiveCardWipeAnim(null);
  }, []);

  const cancelHoldImmediate = useCallback(() => {
    if (holdTimerRef.current) {
      cancelAnimationFrame(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (fallTimerRef.current) {
      cancelAnimationFrame(fallTimerRef.current);
      fallTimerRef.current = null;
    }
    isHoldingRef.current = false;
    hasCompletedRef.current = false;
    holdStartRef.current = 0;
    holdProgressRef.current = 0;
    setIsHolding(false);
    setHoldProgress(0);
  }, []);

  const handleExitRestDay = useCallback(() => {
    setIsRestDay(false);
    const restIdToRemove = todayRestRecordIdRef.current;
    todayRestRecordIdRef.current = null;
    if (restIdToRemove) {
      updatePlanStore((prev) => removeLifecycleEvent(prev, restIdToRemove));
    }
  }, [updatePlanStore]);

  const handleResumeSkippedCard = useCallback((cardId: string) => {
    setCardSkipped(cardId, false);
  }, [setCardSkipped]);

  const centerCarouselOnCardIdx = useCallback((targetIdx: number) => {
    isProgrammaticCenteringRef.current = true;
    setActiveVirtualIndex((prev) => {
      const currentMod = ((prev % 3) + 3) % 3;
      let diff = targetIdx - currentMod;
      if (diff > 1) diff -= 3;
      if (diff < -1) diff += 3;
      const nextVal = prev + diff;
      expectedVirtualIdxDuringWipeRef.current = nextVal;
      return nextVal;
    });
    window.setTimeout(() => {
      isProgrammaticCenteringRef.current = false;
    }, 0);
  }, []);

  // Open & Close triggers for Continuous Detail Transition
  const openDetailWithTransition = useCallback(() => {
    cancelPendingAndActiveCardUpdate();
    const thumbRect = getLiveThumbnailRect();
    let startRect = thumbRect;

    // If re-opening mid-flight during closing, continue from current floating visual rect
    if (detailTransitionPhase === 'closing' && floatingMediaRef.current) {
      const midFlightRect = toFrameLocalRect(floatingMediaRef.current, 16);
      if (midFlightRect) {
        startRect = midFlightRect;
      }
    }

    if (!thumbRect || !startRect) {
      setIsDetailOpen(true);
      setDetailTransitionPhase('open');
      return;
    }

    const nextRunId = transitionRunIdRef.current + 1;
    transitionRunIdRef.current = nextRunId;
    setDetailTransitionRunId(nextRunId);
    setDetailThumbRect(thumbRect);
    setDetailFloatingStartRect(startRect);
    setDetailTargetRect(null);
    setIsDetailOpen(true);
    setDetailTransitionPhase('opening');
  }, [cancelPendingAndActiveCardUpdate, getLiveThumbnailRect, toFrameLocalRect, detailTransitionPhase]);

  const closeDetailWithTransition = useCallback(() => {
    const thumbRect = getLiveThumbnailRect();
    let startRect: MediaFrameRect | null = null;

    if (detailTransitionPhase === 'opening' && floatingMediaRef.current) {
      // Mid-flight during opening: capture current live floating position
      startRect = toFrameLocalRect(floatingMediaRef.current, 16);
    }
    if (!startRect) {
      // Open (possibly scrolled): capture actual current visual rect of detailMediaHeroRef
      startRect = toFrameLocalRect(detailMediaHeroRef.current, 22) ?? detailTargetRect;
    }

    const nextRunId = transitionRunIdRef.current + 1;
    transitionRunIdRef.current = nextRunId;
    setDetailTransitionRunId(nextRunId);

    if (!thumbRect || !startRect) {
      setIsDetailOpen(false);
      setDetailTransitionPhase('idle');
      setDetailThumbRect(null);
      setDetailFloatingStartRect(null);
      setDetailTargetRect(null);
      return;
    }

    setDetailThumbRect(thumbRect);
    setDetailFloatingStartRect(startRect);
    setIsDetailOpen(false);
    setDetailTransitionPhase('closing');
  }, [getLiveThumbnailRect, toFrameLocalRect, detailTransitionPhase, detailTargetRect]);

  // Handle escape key to close detail modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeRunnerCardIdx !== null || activeMovementDetail !== null) return;
        if (isDetailOpen) {
          closeDetailWithTransition();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeRunnerCardIdx, activeMovementDetail, isDetailOpen, closeDetailWithTransition]);

  // Open / Close Nova Chat drawer
  const openChatWithTransition = useCallback((chatSetup?: () => void) => {
    cancelPendingAndActiveCardUpdate();
    setActivePlanChat(null);
    setPlanChatTextEvent(null);
    lastPlanUserMessageRef.current = '';
    if (chatSetup) chatSetup();
    setIsChatSheetExited(false);
    setIsChatOpen(true);
  }, [cancelPendingAndActiveCardUpdate]);

  const openPlanNovaChat = useCallback((request: PlanNovaChatRequest) => {
    adjustSessionRef.current = null;
    setChatMessages((prev) => {
      if (prev.length > 0 && !prev[0]?.id?.startsWith('plan-intro-')) {
        savedGeneralChatRef.current = prev;
      }
      const handlesLocally = 'handlesThreadLocally' in request && request.handlesThreadLocally;
      return handlesLocally || !request.introMessage
        ? []
        : [
            {
              id: `plan-intro-${request.id}`,
              sender: 'ai',
              text: request.introMessage,
            },
          ];
    });
    setActivePlanChat(request);
    setPlanChatTextEvent(null);
    lastPlanUserMessageRef.current = '';
    setSheetInput('');
    setInputPlaceholder(request.inputPlaceholder || 'Type to update draft…');
    isNearBottomRef.current = true;
    setIsChatSheetExited(false);
    setIsChatOpen(true);
  }, []);

  const scrollPlanChatToBottom = useCallback(() => {
    isNearBottomRef.current = true;
    window.requestAnimationFrame(() => {
      chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  }, []);

  const focusPlanChatInput = useCallback(() => {
    chatInputRef.current?.focus();
  }, []);

  const handleAppendPlanNovaNotice = useCallback((text: string) => {
    isNearBottomRef.current = true;
    setChatMessages((prev) => [
      ...prev,
      {
        id: `plan-ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'ai',
        text,
      },
    ]);
  }, []);

  const closeChatWithTransition = useCallback(() => {
    const closingChat = activePlanChatRef.current;
    setIsChatOpen(false);
    setActivePlanChat(null);
    setPlanChatTextEvent(null);
    lastPlanUserMessageRef.current = '';
    setIsTyping(false);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);

    // If the user just confirmed their first goal and already completed their first valid practice,
    // proceed directly into the 3-step setup flow (Daily Reminder -> Widget Guide -> Apple Health).
    if (closingChat?.kind === 'first_goal_setup') {
      maybeOpenPostGoalSetupFlow();
    }
  }, [maybeOpenPostGoalSetupFlow]);

  // Monitor user scrolling: if user scrolls up, do not force scroll down on new messages
  const handleChatScroll = useCallback(() => {
    const el = chatContainerRef.current;
    if (!el) return;
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceToBottom < 80;
  }, []);

  // Auto-scroll chat to latest message only if user is already near bottom
  useEffect(() => {
    if (!isChatOpen) return;
    if (isNearBottomRef.current) {
      const timer = setTimeout(() => {
        chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [chatMessages, isChatOpen]);

  // Adjust scroll when virtual keyboard / visualViewport shifts
  useEffect(() => {
    if (!isChatOpen || typeof window === 'undefined' || !window.visualViewport) return;
    const handleViewportChange = () => {
      if (isNearBottomRef.current) {
        chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    };
    window.visualViewport.addEventListener('resize', handleViewportChange);
    return () => {
      window.visualViewport?.removeEventListener('resize', handleViewportChange);
    };
  }, [isChatOpen]);

  // 1. Initial State Handlers
  // "Sounds good" directly accepts current recommendation into "YOUR PLAN"
  const handleSoundsGood = (targetCardIdx?: number) => {
    const idx = typeof targetCardIdx === 'number' ? targetCardIdx : activeCardIndexRef.current;
    hasCompletedRef.current = false;
    isHoldingRef.current = false;
    holdProgressRef.current = 0;
    setPlanState('accepted', idx);
    setHoldProgress(0);
  };

  // Click "Plan B" on initial suggestion: Opens chat with preference-aware proactive alternative
  const handleInitialPlanB = (targetCardIdx?: number) => {
    const idx = typeof targetCardIdx === 'number' ? targetCardIdx : activeCardIndexRef.current;
    chatTargetCardIdxRef.current = idx;
    const targetCard = cardsState[idx];
    const targetPlan = targetCard?.plan || currentPlan;
    const alternative =
      pickPreferenceAwareAlternative(
        confirmedPreferenceProfileRef.current,
        MOVEMENT_SUGGESTION_POOL,
        [targetPlan.id],
        getDay0RecommendationContext(onboardingStateRef.current)
      ) ?? (targetPlan.id === 'walk' ? STRETCH_PLAN : BREATH_RESET_PLAN);
    const alternativeText = `${alternative.bubblePrompt.replace(/\?$/, '')} instead?`;

    openChatWithTransition(() => {
      if (targetCard) {
        adjustSessionRef.current = {
          cardId: targetCard.id,
          initialOldPlan: targetPlan,
        };
      }
      setShowPlanBHint(false, idx);
      setInputPlaceholder('Tell Nova what changed…');
      isNearBottomRef.current = true;
      setChatMessages([
        {
          id: 'msg-init-alt',
          sender: 'ai',
          text: alternativeText,
          options: [
            {
              label: 'Sounds good',
              action: 'accept',
              targetPlan: alternative
            },
            {
              label: 'Show me another option',
              action: 'show_another'
            },
            {
              label: 'Tell Nova what changed',
              action: 'focus_input'
            }
          ]
        }
      ]);
    });
  };

  // 2. Accepted State Handlers
  // Click "Plan B" on already accepted plan: Proactively offers preference-aware alternative while keeping current plan until accepted
  const handleAcceptedPlanB = (targetCardIdx?: number) => {
    const idx = typeof targetCardIdx === 'number' ? targetCardIdx : activeCardIndexRef.current;
    chatTargetCardIdxRef.current = idx;
    const targetCard = cardsState[idx];
    const targetPlan = targetCard?.plan || currentPlan;

    openChatWithTransition(() => {
      if (targetCard) {
        adjustSessionRef.current = {
          cardId: targetCard.id,
          initialOldPlan: targetPlan,
        };
      }
      setInputPlaceholder('Tell Nova what changed…');
      isNearBottomRef.current = true;
      const alternative =
        pickPreferenceAwareAlternative(
          confirmedPreferenceProfileRef.current,
          MOVEMENT_SUGGESTION_POOL,
          [targetPlan.id],
          getDay0RecommendationContext(onboardingStateRef.current)
        ) ?? (targetPlan.id === 'walk' ? STRETCH_PLAN : TOMORROW_WALK_PLAN);
      const alternativeText = `${alternative.bubblePrompt.replace(/\?$/, '')} instead?`;

      setChatMessages([
        {
          id: 'msg-accepted-alt',
          sender: 'ai',
          text: alternativeText,
          options: [
            {
              label: 'Sounds good',
              action: 'accept',
              targetPlan: alternative
            },
            {
              label: 'Show me another option',
              action: 'show_another'
            },
            {
              label: 'Tell Nova what changed',
              action: 'focus_input'
            }
          ]
        }
      ]);
    });
  };

  // "Not today" on accepted plan: opens dialogue without auto-modifying or triggering global rest
  const handleNotToday = (targetCardIdx?: number) => {
    const idx = typeof targetCardIdx === 'number' ? targetCardIdx : activeCardIndexRef.current;
    chatTargetCardIdxRef.current = idx;

    openChatWithTransition(() => {
      adjustSessionRef.current = null;
      setInputPlaceholder('Tell Nova what changed…');
      isNearBottomRef.current = true;
      setChatMessages([
        {
          id: 'msg-not-today',
          sender: 'ai',
          text: 'Totally fine! Rest days are just as healthy. Shall we skip just this task, or take today off and reset tomorrow?',
          options: [
            {
              label: 'Skip just this task',
              action: 'skip_task'
            },
            {
              label: 'Sounds good (Take today off)',
              action: 'accept',
              targetPlan: REST_DAY_PLAN
            },
            {
              label: 'Keep plan for now',
              action: 'keep_plan'
            },
            {
              label: 'Tell Nova what changed',
              action: 'focus_input'
            }
          ]
        }
      ]);
    });
  };

  // 3. Option Action Handler inside chat
  const handleOptionClick = (option: ChatActionOption, messageId?: string) => {
    isNearBottomRef.current = true;
    if (option.action === 'accept' && option.targetPlan) {
      // Explicit "Take today off" enters global Today rest mode without modifying underlying tasks
      if (option.targetPlan.id === 'rest') {
        cancelHoldImmediate();
        adjustSessionRef.current = null;
        cancelPendingAndActiveCardUpdate();
        setIsRestDay(true);
        const todayKey = toLocalDateKey(new Date());
        const todayRestLegacyId = `rest::today::${todayKey}`;
        todayRestRecordIdRef.current = todayRestLegacyId;
        updatePlanStore((prev) => {
          const { store } = recordLifecycleEvent(prev, {
            type: 'rest',
            dateKey: todayKey,
            source: 'today',
            title: 'Rest day',
            note: 'Chosen on Today',
            legacyRestRecordId: todayRestLegacyId,
          });
          return store;
        });

        const now = Date.now();
        setChatMessages((prev) => [
          ...prev.map((m) =>
            m.id === messageId
              ? { ...m, disabled: true, selectedOptionLabel: option.label }
              : { ...m, disabled: true }
          ),
          {
            id: `usr-${now}`,
            sender: 'user',
            text: 'Sounds good.'
          },
          {
            id: `ai-${now + 1}`,
            sender: 'ai',
            text: 'Sounds good. I’ve updated today to a rest day.'
          }
        ]);
        return;
      }

      // User accepts alternative: update target card's plan in background, switch to accepted state, keep drawer open
      const targetIdx = chatTargetCardIdxRef.current ?? activeCardIndexRef.current;
      const targetCard = cardsState[targetIdx];
      cancelHoldImmediate();
      setCurrentPlan(option.targetPlan, targetIdx);
      setPlanState('accepted', targetIdx);

      // Keep logical task identity synchronized if this card already had a completion record
      if (targetCard && targetCard.plan.id !== option.targetPlan.id) {
        const nextCat =
          option.targetPlan.activityCategory ??
          inferActivityCategory(option.targetPlan.id, option.targetPlan.title);
        const nextExerciseType = mapActivityCategoryToExerciseType(nextCat, option.targetPlan.id);
        const computedNextMinutes = getPlanTotalMinutes(
          option.targetPlan.activities,
          option.targetPlan.durationMinutes
        );
        const nextPlannedDur =
          computedNextMinutes > 0
            ? computedNextMinutes
            : inferDurationMinutes(option.targetPlan.title);
        updatePlanStore((prev) =>
          recordAlternativePlanReplacement(prev, {
            logicalTaskId: targetCard.taskInstanceId,
            previousPlanId: targetCard.plan.id,
            nextPlanId: option.targetPlan!.id,
            nextTitle: option.targetPlan!.title,
            nextExerciseSegments: [
              {
                exerciseType: nextExerciseType,
                title: option.targetPlan!.title,
                plannedDurationMinutes: nextPlannedDur,
                actualDurationMinutes: null,
                durationTrust: 'unknown',
                linkedHabitId: null,
              },
            ],
          })
        );
      }

      const activeAdjust = adjustSessionRef.current;
      if (targetCard && activeAdjust && activeAdjust.cardId === targetCard.id) {
        if (option.targetPlan.id !== activeAdjust.initialOldPlan.id) {
          const nextPending = {
            cardId: targetCard.id,
            oldPlan: activeAdjust.initialOldPlan,
            newPlan: option.targetPlan,
          };
          pendingPlanUpdateRef.current = nextPending;
          setPendingPlanUpdate(nextPending);
          preloadPlanThumbnail(option.targetPlan.thumbnailUrl);
        } else {
          pendingPlanUpdateRef.current = null;
          setPendingPlanUpdate(null);
        }
      }

      // Determine Nova confirmation copy matching the accepted alternative
      let replyText = 'Sounds good. I’ve added the 5-minute stretch to your plan.';
      if (option.targetPlan.id === 'tomorrow' || option.targetPlan.id === 'tomorrow_walk') {
        replyText = 'Sounds good. I’ve moved your walk to tomorrow.';
      } else if (option.targetPlan.id === 'stretch') {
        replyText = 'Sounds good. I’ve added the 5-minute stretch to your plan.';
      } else if (option.targetPlan.id === 'breath') {
        replyText = 'Sounds good. I’ve updated your plan to the 3-minute seated breath reset.';
      } else {
        replyText = `Sounds good. I’ve updated your plan to ${option.targetPlan.title.toLowerCase()}.`;
      }

      const now = Date.now();
      setChatMessages((prev) => [
        ...prev.map((m) =>
          m.id === messageId
            ? { ...m, disabled: true, selectedOptionLabel: option.label }
            : { ...m, disabled: true }
        ),
        {
          id: `usr-${now}`,
          sender: 'user',
          text: 'Sounds good.'
        },
        {
          id: `ai-${now + 1}`,
          sender: 'ai',
          text: replyText
        }
      ]);
      // Chat drawer remains OPEN so user can continue chatting; no setIsChatOpen(false)
    } else if (option.action === 'skip_task') {
      // Single-task Not today: skip only the targeted card while preserving its content, order & pre-skip state
      const targetIdx = chatTargetCardIdxRef.current ?? activeCardIndexRef.current;
      const targetCard = cardsState[targetIdx];
      cancelHoldImmediate();
      if (targetCard) {
        setCardSkipped(targetCard.id, true);
        if (pendingPlanUpdateRef.current?.cardId === targetCard.id) {
          cancelPendingAndActiveCardUpdate();
        }
      }
      const now = Date.now();
      setChatMessages((prev) => [
        ...prev.map((m) =>
          m.id === messageId
            ? { ...m, disabled: true, selectedOptionLabel: option.label }
            : { ...m, disabled: true }
        ),
        {
          id: `usr-${now}`,
          sender: 'user',
          text: 'Skip just this task.'
        },
        {
          id: `ai-${now + 1}`,
          sender: 'ai',
          text: 'Got it. I’ve paused just that task for today—your other plans stay as they are.'
        }
      ]);
    } else if (option.action === 'show_another') {
      // Show next preference-aware alternative option: disable prior cards, record user's choice
      setChatMessages((prev) => {
        const disabledPrev = prev.map((m) =>
          m.id === messageId
            ? { ...m, disabled: true, selectedOptionLabel: option.label }
            : { ...m, disabled: true }
        );
        const alreadySuggestedIds = new Set<string>([
          cardsStateRef.current[chatTargetCardIdxRef.current ?? activeCardIndexRef.current]?.plan.id ?? '',
        ]);
        prev.forEach((m) =>
          m.options?.forEach((o) => {
            if (o.targetPlan?.id) alreadySuggestedIds.add(o.targetPlan.id);
          })
        );
        const hasTomorrowWalk = alreadySuggestedIds.has('tomorrow') || alreadySuggestedIds.has('tomorrow_walk');
        const nextPreferredAlt = pickPreferenceAwareAlternative(
          confirmedPreferenceProfileRef.current,
          MOVEMENT_SUGGESTION_POOL,
          Array.from(alreadySuggestedIds),
          getDay0RecommendationContext(onboardingStateRef.current)
        );

        const nextAiMsg: ChatMessage = nextPreferredAlt && alreadySuggestedIds.size < 4
          ? {
              id: `ai-${Date.now() + 1}`,
              sender: 'ai',
              text: `${nextPreferredAlt.bubblePrompt.replace(/\?$/, '')} instead?`,
              options: [
                {
                  label: 'Sounds good',
                  action: 'accept',
                  targetPlan: nextPreferredAlt
                },
                {
                  label: 'Show me another option',
                  action: 'show_another'
                },
                {
                  label: 'Tell Nova what changed',
                  action: 'focus_input'
                }
              ]
            }
          : !hasTomorrowWalk
          ? {
              id: `ai-${Date.now() + 1}`,
              sender: 'ai',
              text: 'Would moving your walk to tomorrow work better?',
              options: [
                {
                  label: 'Sounds good',
                  action: 'accept',
                  targetPlan: TOMORROW_WALK_PLAN
                },
                {
                  label: 'Show me another option',
                  action: 'show_another'
                },
                {
                  label: 'Tell Nova what changed',
                  action: 'focus_input'
                }
              ]
            }
          : {
              id: `ai-${Date.now() + 1}`,
              sender: 'ai',
              text: 'How about taking today as a gentle rest day? No pressure at all—we can reset tomorrow.',
              options: [
                {
                  label: 'Sounds good (Take today off)',
                  action: 'accept',
                  targetPlan: REST_DAY_PLAN
                },
                {
                  label: 'Tell Nova what changed',
                  action: 'focus_input'
                }
              ]
            };

        return [
          ...disabledPrev,
          {
            id: `usr-${Date.now()}`,
            sender: 'user',
            text: 'Show me another option'
          },
          nextAiMsg
        ];
      });
    } else if (option.action === 'focus_input') {
      // Keep conversation open, disable option card, Nova replies with pure prompt, focus input
      setInputPlaceholder('Tell Nova what changed…');
      isNearBottomRef.current = true;
      const now = Date.now();
      setChatMessages((prev) => [
        ...prev.map((m) =>
          m.id === messageId
            ? { ...m, disabled: true, selectedOptionLabel: option.label }
            : { ...m, disabled: true }
        ),
        {
          id: `usr-${now}`,
          sender: 'user',
          text: 'Tell Nova what changed'
        },
        {
          id: `ai-${now + 1}`,
          sender: 'ai',
          text: 'Of course. What changed for you today?'
        }
      ]);
      setTimeout(() => {
        chatInputRef.current?.focus();
        chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 120);
    } else if (option.action === 'keep_plan') {
      setChatMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, disabled: true, selectedOptionLabel: option.label }
            : m
        )
      );
      closeChatWithTransition();
    } else if (option.action === 'see_updated_activities') {
      closeChatWithTransition();
    } else if (option.action === 'nova_filter_3min') {
      awaitingDiscomfortAreaRef.current = false;
      const next = mergeConstraints(todayFilterConstraintsRef.current, { maxMinutes: 3 });
      applyTodayNovaConstraints(next, option.label, messageId);
    } else if (option.action === 'nova_filter_seated') {
      awaitingDiscomfortAreaRef.current = false;
      const next = mergeConstraints(todayFilterConstraintsRef.current, { seatedOnly: true });
      applyTodayNovaConstraints(next, option.label, messageId);
    } else if (option.action === 'nova_filter_uncomfortable') {
      awaitingDiscomfortAreaRef.current = true;
      setInputPlaceholder('Tell Nova which area feels uncomfortable…');
      const now = Date.now();
      setChatMessages((prev) => [
        ...prev.map((m) =>
          m.id === messageId
            ? { ...m, disabled: true, selectedOptionLabel: option.label }
            : { ...m, disabled: true }
        ),
        {
          id: `usr-${now}`,
          sender: 'user',
          text: option.label,
        },
        {
          id: `ai-${now + 1}`,
          sender: 'ai',
          text: 'Which area feels uncomfortable right now? Pick one below or type it in, and I’ll leave out anything that stresses it.',
          options: DISCOMFORT_AREA_CHIPS.map((chip) => ({
            label: chip.label,
            action: 'nova_avoid_area' as const,
            avoidAreas: chip.areas,
          })),
        },
      ]);
    } else if (option.action === 'nova_avoid_area' && option.avoidAreas?.length) {
      awaitingDiscomfortAreaRef.current = false;
      setInputPlaceholder('Type your response…');
      const next = mergeConstraints(todayFilterConstraintsRef.current, {
        avoidAreas: option.avoidAreas,
      });
      applyTodayNovaConstraints(next, option.label, messageId);
    } else if (option.action === 'nova_reset_filters') {
      awaitingDiscomfortAreaRef.current = false;
      setInputPlaceholder('Type your response…');
      applyTodayNovaConstraints(EMPTY_TODAY_FILTER_CONSTRAINTS, option.label, messageId, true);
    }
  };

  // Apply live Today constraints (from quick options OR natural language), re-rank Today cards, and confirm in chat
  const applyTodayNovaConstraints = useCallback(
    (
      nextConstraints: TodayFilterConstraints,
      userMessageText: string,
      sourceMessageId?: string,
      isReset = false
    ) => {
      todayFilterConstraintsRef.current = nextConstraints;
      setTodayFilterConstraints(nextConstraints);

      const day0Ctx = getDay0RecommendationContext(onboardingStateRef.current);
      const currentCommitment = planStoreRef.current.commitment;
      const goalPlan = buildGoalRoutinePlanItem(currentCommitment, hasUserSetGoalRef.current);
      const effectivePool = goalPlan
        ? [goalPlan, ...MOVEMENT_SUGGESTION_POOL]
        : MOVEMENT_SUGGESTION_POOL;
      const goalContext = extractActiveGoalContext(currentCommitment, hasUserSetGoalRef.current);
      const matchedPlans = filterAndRankPlansWithConstraints(
        effectivePool,
        nextConstraints,
        confirmedPreferenceProfileRef.current,
        day0Ctx,
        3,
        goalContext
      );

      if (matchedPlans.length > 0) {
        const todayKey = toLocalDateKey(new Date());
        setCardsState((prev) => {
          const prevByPlanId = new Map(prev.map((c) => [c.plan.id, c]));
          return matchedPlans.map((plan, idx) => {
            const existing = prevByPlanId.get(plan.id);
            if (existing) return existing;
            return {
              id: `card-${idx}-${plan.id}`,
              taskInstanceId: `today-task::${todayKey}::${plan.id}`,
              completedRecordId: null,
              originalPlanId: plan.id,
              replacedFromPlanIds: [],
              plan,
              planState: 'suggested' as const,
              showPlanBHint: true,
              isSkipped: false,
            };
          });
        });
        setActiveVirtualIndex(0);
      }

      const replyText = isReset
        ? 'I’ve cleared those limits and refreshed your Today list.'
        : buildNovaConstraintConfirmation(nextConstraints, matchedPlans.length);

      const nextOptions: ChatActionOption[] = isReset
        ? [
            { label: 'See updated activities', action: 'see_updated_activities', primary: true },
            ...getInitialTodayNovaOptions(),
          ]
        : matchedPlans.length === 0
        ? [{ label: 'Reset filters', action: 'nova_reset_filters', primary: true }]
        : getPostFilterNovaOptions(nextConstraints, matchedPlans.length).map((opt) => ({
            ...opt,
            primary: opt.action === 'see_updated_activities',
          }));

      const now = Date.now();
      setChatMessages((prev) => [
        ...prev.map((m) =>
          sourceMessageId && m.id === sourceMessageId
            ? { ...m, disabled: true, selectedOptionLabel: userMessageText }
            : { ...m, disabled: true }
        ),
        {
          id: `usr-${now}`,
          sender: 'user',
          text: userMessageText,
        },
        {
          id: `ai-${now + 1}`,
          sender: 'ai',
          text: replyText,
          options: nextOptions,
        },
      ]);
    },
    [getDay0RecommendationContext]
  );

  // Open Nova's "Set a focus" first long-term goal conversation from the post-first-practice routine invitation
  const handleAcceptRoutineInviteSetFocus = useCallback(() => {
    const nowIso = new Date().toISOString();
    const todayDateKey = toLocalDateKey(new Date());
    updateOnboardingState((prev) => ({
      ...prev,
      todayNovaPromptHandled: true,
      routineInviteStatus: 'accepted',
      updatedAt: nowIso,
    }));
    openPlanNovaChat({
      id: `today-set-focus-${Date.now()}`,
      kind: 'first_goal_setup',
      actionTitle: 'Set a focus',
      sourceModule: 'goal',
      sourceLabel: 'Plan',
      introMessage: '',
      inputPlaceholder: 'Tell Nova what to adjust…',
      handlesThreadLocally: true,
      mode: 'create',
      isPreviewMode: Boolean(activePreviewProfileId),
      initialDraft: createDefaultFirstGoalDraft(todayDateKey),
      onConfirmPlan: (draft: GoalDraftValues) => {
        const confirmDateKey = toLocalDateKey(new Date());
        const ok = updatePlanStore((prev) => {
          const res = adjustGoalCommitment(prev, {
            mode: 'new_direction',
            summary: draft.focus,
            originalIntent: draft.focus,
            strategySummary: `${draft.whatYouDo} · ${draft.whenCue}`,
            habitLabel: draft.whatYouDo,
            regularAction: draft.whatYouDo,
            frequencyDescription: draft.whenCue,
            whenCue: draft.whenCue,
            whatYouDo: draft.whatYouDo,
            movements: draft.movements,
            durationMinutes: draft.durationMinutes,
            seatedOnly: draft.seatedOnly,
            cycleLengthDays: draft.cycleLengthDays,
            cycleStartDateKey: confirmDateKey,
            targetSessions: draft.adoptTargetSessions ? draft.targetSessions : null,
            observationWindow: `${draft.cycleLengthDays} days`,
            activeHabit: null,
            dateKey: confirmDateKey,
          });
          return res.store;
        });
        if (!ok) {
          return { ok: false, error: 'Couldn’t save your plan right now. Please try again.' };
        }
        return {
          ok: true,
          confirmedSummary: `Started plan: ${draft.focus}`,
        };
      },
    });
  }, [activePreviewProfileId, openPlanNovaChat, updateOnboardingState, updatePlanStore]);

  // Handle typing input and reset typing state timer
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSheetInput(val);
    if (val.trim().length > 0) {
      setIsTyping(true);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        setIsTyping(false);
      }, 2400);
    } else {
      setIsTyping(false);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    }
  };

  // Revoke any staged attachment preview object URLs on unmount
  useEffect(() => {
    return () => {
      chatAttachmentsRef.current.forEach((att) => {
        if (att.previewUrl) URL.revokeObjectURL(att.previewUrl);
      });
    };
  }, []);

  // Keep latest message visible when attachment preview changes scroll area height
  useEffect(() => {
    if (!isChatOpen || !isNearBottomRef.current) return;
    const id = window.requestAnimationFrame(() => {
      chatMessagesEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
    });
    return () => window.cancelAnimationFrame(id);
  }, [chatAttachments.length, isChatOpen]);

  const openGeneralNovaChat = useCallback(() => {
    // Opening Nova chat from either the prompt bubble or the bottom-right button marks the first-visit prompt handled
    if (!onboardingStateRef.current.todayNovaPromptHandled) {
      updateOnboardingState((prev) => ({
        ...prev,
        todayNovaPromptHandled: true,
        updatedAt: new Date().toISOString(),
      }));
    }
    openChatWithTransition(() => {
      adjustSessionRef.current = null;
      setInputPlaceholder('Type your response…');
      setChatMessages((prev) => {
        if (prev.length > 0 && !prev[0]?.id?.startsWith('plan-intro-')) {
          return prev;
        }
        if (savedGeneralChatRef.current.length > 0) {
          return savedGeneralChatRef.current;
        }
        return [
          {
            id: 'msg-today-first-greeting',
            sender: 'ai',
            text: getTimeOfDayNovaGreeting(),
            options: getInitialTodayNovaOptions(),
          },
        ];
      });
    });
  }, [openChatWithTransition, updateOnboardingState]);

  const isSharedBottomNavHidden =
    isOnboardingOverlayVisible ||
    isChatOpen ||
    isDetailOpen ||
    activeMovementDetail !== null ||
    isSavedSheetOpen ||
    isDiscoverWebViewOpen ||
    (activeTab === 'Plan' && isPlanOverlayOpen);

  const handleAttachmentButtonClick = (source: 'home' | 'drawer') => {
    attachmentSourceRef.current = source;
    chatFileInputRef.current?.click();
  };

  const handleAttachmentSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    const source = attachmentSourceRef.current;
    attachmentSourceRef.current = 'drawer';

    if (!fileList || fileList.length === 0) {
      e.target.value = '';
      return;
    }

    const added: PendingChatAttachment[] = [];
    for (let i = 0; i < fileList.length; i += 1) {
      const file = fileList[i];
      const lowerName = file.name.toLowerCase();
      const isImage =
        file.type.startsWith('image/') ||
        /\.(png|jpe?g|gif|webp|bmp|svg|heic|heif|avif)$/.test(lowerName);
      const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
      const isText = file.type === 'text/plain' || lowerName.endsWith('.txt');

      if (!isImage && !isPdf && !isText) continue;

      added.push({
        id: `att-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: file.name,
        kind: isImage ? 'image' : isPdf ? 'pdf' : 'text',
        previewUrl: isImage ? URL.createObjectURL(file) : undefined,
      });
    }

    e.target.value = '';

    if (added.length > 0) {
      setChatAttachments((prev) => [...prev, ...added]);
      if (source === 'home' && !isChatOpen) {
        openGeneralNovaChat();
      }
    }
  };

  const handleRemoveAttachment = (attachmentId: string) => {
    setChatAttachments((prev) => {
      const target = prev.find((item) => item.id === attachmentId);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== attachmentId);
    });
  };

  // 4. Send freeform chat message
  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetInput.trim()) return;
    const text = sheetInput.trim();
    setSheetInput('');
    setIsTyping(false);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    isNearBottomRef.current = true;

    if (activePlanChat) {
      const handlesLocally =
        'handlesThreadLocally' in activePlanChat && activePlanChat.handlesThreadLocally;
      if (handlesLocally) {
        setPlanChatTextEvent((prev) => ({ seq: (prev?.seq ?? 0) + 1, text }));
        return;
      }
      // Prevent duplicate submission of identical unconfirmed user text
      if (lastPlanUserMessageRef.current === text) return;
      lastPlanUserMessageRef.current = text;
      setChatMessages((prev) => [
        ...prev,
        {
          id: `plan-usr-${Date.now()}`,
          sender: 'user',
          text,
        },
      ]);
      setPlanChatTextEvent((prev) => ({ seq: (prev?.seq ?? 0) + 1, text }));
      return;
    }

    // Parse natural language constraints into the exact same live Today filter state as quick options
    const parsed = parseNaturalLanguageConstraints(text, awaitingDiscomfortAreaRef.current);
    if (parsed.resetAll) {
      awaitingDiscomfortAreaRef.current = false;
      setInputPlaceholder('Type your response…');
      applyTodayNovaConstraints(EMPTY_TODAY_FILTER_CONSTRAINTS, text, undefined, true);
      return;
    }

    if (parsed.asksAboutDiscomfort) {
      awaitingDiscomfortAreaRef.current = true;
      setInputPlaceholder('Tell Nova which area feels uncomfortable…');
      const now = Date.now();
      setChatMessages((prev) => [
        ...prev.map((m) => ({ ...m, disabled: true })),
        {
          id: `usr-${now}`,
          sender: 'user',
          text,
        },
        {
          id: `ai-${now + 1}`,
          sender: 'ai',
          text: 'Which area feels uncomfortable right now? Pick one below or type it in, and I’ll leave out anything that stresses it.',
          options: DISCOMFORT_AREA_CHIPS.map((chip) => ({
            label: chip.label,
            action: 'nova_avoid_area' as const,
            avoidAreas: chip.areas,
          })),
        },
      ]);
      return;
    }

    if (parsed.matchedAny) {
      awaitingDiscomfortAreaRef.current = false;
      setInputPlaceholder('Type your response…');
      const next = mergeConstraints(todayFilterConstraintsRef.current, parsed.patch);
      applyTodayNovaConstraints(next, text);
      return;
    }

    if (awaitingDiscomfortAreaRef.current) {
      const now = Date.now();
      setChatMessages((prev) => [
        ...prev.map((m) => ({ ...m, disabled: true })),
        {
          id: `usr-${now}`,
          sender: 'user',
          text,
        },
        {
          id: `ai-${now + 1}`,
          sender: 'ai',
          text: 'Got it. Which specific area should we avoid—like your neck, shoulders, back, knees, or wrists?',
          options: DISCOMFORT_AREA_CHIPS.map((chip) => ({
            label: chip.label,
            action: 'nova_avoid_area' as const,
            avoidAreas: chip.areas,
          })),
        },
      ]);
      return;
    }

    const preferredQuickAlt =
      pickPreferenceAwareAlternative(
        confirmedPreferenceProfileRef.current,
        MOVEMENT_SUGGESTION_POOL,
        [],
        getDay0RecommendationContext(onboardingStateRef.current)
      ) ?? STRETCH_PLAN;
    const now = Date.now();
    setChatMessages((prev) => [
      ...prev.map((m) => ({ ...m, disabled: true })),
      {
        id: `usr-${now}`,
        sender: 'user',
        text,
      },
      {
        id: `ai-${now + 1}`,
        sender: 'ai',
        text: `Got it. Listening to your body is what matters most. You can narrow Today by time, staying seated, or avoiding a sore area—or try ${preferredQuickAlt.title.toLowerCase()}.`,
        options: hasActiveConstraints(todayFilterConstraintsRef.current)
          ? getPostFilterNovaOptions(
              todayFilterConstraintsRef.current,
              cardsStateRef.current.length
            ).map((opt) => ({
              ...opt,
              primary: opt.action === 'see_updated_activities',
            }))
          : getInitialTodayNovaOptions(),
      },
    ]);
  };

  // Hold-to-complete logic (3 seconds = 3000ms)
  const cancelHold = useCallback(() => {
    if (holdTimerRef.current) {
      cancelAnimationFrame(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (fallTimerRef.current) {
      cancelAnimationFrame(fallTimerRef.current);
      fallTimerRef.current = null;
    }
    isHoldingRef.current = false;
    setIsHolding(false);

    const startProg = holdProgressRef.current;
    if (startProg > 0 && startProg < 100 && !hasCompletedRef.current) {
      const fallStart = performance.now();
      const fallDuration = 220;
      const fallUpdate = () => {
        if (isHoldingRef.current) return;
        const now = performance.now();
        const elapsed = now - fallStart;
        const factor = Math.max(0, 1 - elapsed / fallDuration);
        const nextProg = startProg * factor;
        holdProgressRef.current = nextProg;
        setHoldProgress(nextProg);
        if (waveOriginRef.current > 0) {
          setWaveTimeSec((now - waveOriginRef.current) / 1000);
        }
        if (elapsed < fallDuration && !isHoldingRef.current) {
          fallTimerRef.current = requestAnimationFrame(fallUpdate);
        } else if (!isHoldingRef.current) {
          fallTimerRef.current = null;
          holdProgressRef.current = 0;
          setHoldProgress(0);
        }
      };
      fallTimerRef.current = requestAnimationFrame(fallUpdate);
    } else if (!hasCompletedRef.current) {
      holdProgressRef.current = 0;
      setHoldProgress(0);
    }
    holdStartRef.current = 0;
  }, []);

  const startHold = useCallback((e?: React.SyntheticEvent | Event) => {
    const activeIdx = activeCardIndexRef.current;
    const activeCard = cardsState[activeIdx];
    if (isRestDay || activeCard?.isSkipped || activeCard?.planState === 'completed') return;
    if (e && e.type === 'mousedown' && performance.now() - lastTouchTimeRef.current < 600) return;
    if (e && e.type === 'touchstart') {
      lastTouchTimeRef.current = performance.now();
    }
    if (e && 'button' in e && (e as React.MouseEvent).button !== 0) return;
    if (isHoldingRef.current) return;

    if (holdTimerRef.current) {
      cancelAnimationFrame(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (fallTimerRef.current) {
      cancelAnimationFrame(fallTimerRef.current);
      fallTimerRef.current = null;
    }

    const now = performance.now();
    isHoldingRef.current = true;
    hasCompletedRef.current = false;
    setIsHolding(true);
    holdProgressRef.current = 0;
    setHoldProgress(0);
    holdStartRef.current = now;
    if (waveOriginRef.current === 0) {
      waveOriginRef.current = now;
    }

    const update = () => {
      if (!isHoldingRef.current) return;
      const frameNow = performance.now();
      const elapsed = frameNow - holdStartRef.current;
      const progress = Math.min((elapsed / HOLD_DURATION_MS) * 100, 100);
      holdProgressRef.current = progress;
      setHoldProgress(progress);
      setWaveTimeSec((frameNow - waveOriginRef.current) / 1000);

      if (progress >= 100) {
        if (!hasCompletedRef.current) {
          hasCompletedRef.current = true;
          isHoldingRef.current = false;
          holdTimerRef.current = null;
          setIsHolding(false);
          holdProgressRef.current = 100;
          setHoldProgress(100);
          setIsCompletedPop(true);
          setTimeout(() => setIsCompletedPop(false), 180);
          recordCardCompleted(activeCardIndexRef.current);
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            try { navigator.vibrate(50); } catch (_) {}
          }
        }
      } else {
        holdTimerRef.current = requestAnimationFrame(update);
      }
    };

    holdTimerRef.current = requestAnimationFrame(update);
  }, [cardsState, isRestDay, recordCardCompleted]);

  // Cancel any active hold when switching cards
  useEffect(() => {
    hasCompletedRef.current = false;
    cancelHold();
  }, [activeVirtualIndex, cancelHold]);

  // Trigger card content wipe animation once Chat is closed
  useEffect(() => {
    if (
      isChatOpen ||
      activeTab !== 'Today' ||
      isDetailOpen ||
      !pendingPlanUpdate
    ) {
      return;
    }

    const update = pendingPlanUpdate;
    const targetIdx = cardsState.findIndex((c) => c.id === update.cardId);
    if (targetIdx === -1) {
      cancelPendingAndActiveCardUpdate();
      return;
    }

    let cancelled = false;
    cardWipeCancelledRef.current = false;
    adjustSessionRef.current = null;
    expectedCardIdDuringWipeRef.current = update.cardId;
    cancelHoldImmediate();

    const needsCarouselCenter = activeCardIndexRef.current !== targetIdx;
    if (needsCarouselCenter) {
      centerCarouselOnCardIdx(targetIdx);
    } else {
      expectedVirtualIdxDuringWipeRef.current = activeVirtualIndex;
    }

    const launchWipe = () => {
      if (cancelled || cardWipeCancelledRef.current) return;
      const nextRunId = cardWipeRunIdRef.current + 1;
      cardWipeRunIdRef.current = nextRunId;
      pendingPlanUpdateRef.current = null;
      setPendingPlanUpdate(null);
      setActiveCardWipeAnim({
        cardId: update.cardId,
        runId: nextRunId,
        oldPlan: update.oldPlan,
        newPlan: update.newPlan,
      });
    };

    const startAfterPreload = () => {
      if (preloadedPlanImages.has(update.newPlan.thumbnailUrl)) {
        launchWipe();
      } else {
        preloadPlanThumbnail(update.newPlan.thumbnailUrl).then(() => {
          launchWipe();
        });
      }
    };

    if (needsCarouselCenter) {
      const rafId = window.requestAnimationFrame(() => {
        startAfterPreload();
      });
      return () => {
        cancelled = true;
        window.cancelAnimationFrame(rafId);
      };
    }

    startAfterPreload();

    return () => {
      cancelled = true;
      if (cardWipeDelayTimerRef.current !== null) {
        window.clearTimeout(cardWipeDelayTimerRef.current);
        cardWipeDelayTimerRef.current = null;
      }
    };
  }, [
    isChatOpen,
    activeTab,
    isDetailOpen,
    pendingPlanUpdate,
    cardsState,
    activeVirtualIndex,
    cancelHoldImmediate,
    centerCarouselOnCardIdx,
    cancelPendingAndActiveCardUpdate,
  ]);

  // Interrupt and cleanly settle any pending/active card replacement on user navigation
  useEffect(() => {
    if (!activeCardWipeAnim && cardWipeDelayTimerRef.current === null) return;
    const activeSlotMatches =
      expectedVirtualIdxDuringWipeRef.current === null ||
      activeVirtualIndex === expectedVirtualIdxDuringWipeRef.current;

    if (
      activeTab !== 'Today' ||
      isDetailOpen ||
      isChatOpen ||
      (!isProgrammaticCenteringRef.current && !activeSlotMatches)
    ) {
      cancelPendingAndActiveCardUpdate();
    }
  }, [
    activeTab,
    isDetailOpen,
    isChatOpen,
    activeVirtualIndex,
    activeCardWipeAnim,
    cancelPendingAndActiveCardUpdate,
  ]);

  const handleCardWipeComplete = useCallback((completedRunId: number) => {
    setActiveCardWipeAnim((prev) => {
      if (!prev || prev.runId !== completedRunId) return prev;
      expectedCardIdDuringWipeRef.current = null;
      expectedVirtualIdxDuringWipeRef.current = null;
      return null;
    });
  }, []);

  // Today combo card width & horizontal step (353px on 393px screen, 335px on 375px)
  // with side-card step tuned so scaled neighbors (0.925x) visibly peek on both edges.
  const carouselCardWidth = useMemo(
    () => Math.min(400, Math.max(295, frameSize.width - 40)),
    [frameSize.width]
  );
  const carouselStepX = Math.round(carouselCardWidth * 0.9625 + 9);
  const isRoutineInviteVisible =
    activeTab === 'Today' &&
    !isOnboardingOverlayVisible &&
    !hasUserSetGoal &&
    onboardingState.routineInviteStatus === 'shown' &&
    !isRestDay;

  // Today card height: sits cleanly beneath the Today header without reserving old top Nova space.
  // Leaves room for pagination dots plus either the bottom-right first-visit prompt bubble (tall screens)
  // or the post-first-practice routine invitation card.
  const noAvatarCardHeight = useMemo(() => {
    const headerHeight = 84; // status bar + Today header
    const topGap = 6;
    const availableBetweenHeaderAndNav = frameSize.height - headerHeight - bottomBarHeight - topGap;
    const reservedBottom = isRoutineInviteVisible
      ? 144
      : frameSize.height >= 720
      ? 104
      : 34;
    const dvhCap = Math.round(frameSize.height * (isRoutineInviteVisible ? 0.56 : 0.62));
    return Math.max(
      260,
      Math.min(504, dvhCap, availableBetweenHeaderAndNav - reservedBottom)
    );
  }, [frameSize.height, bottomBarHeight, isRoutineInviteVisible]);

  // Only display the bottom-right first-visit prompt bubble when there is clear vertical space
  // between the card bottom and the bottom nav so it never overlaps Start or activity detail rows.
  const hasSpaceForPromptBubble = useMemo(() => {
    if (frameSize.height < 720) return false;
    const headerHeight = 84;
    const topGap = 6;
    const spaceBelowCard = frameSize.height - headerHeight - bottomBarHeight - topGap - noAvatarCardHeight;
    return spaceBelowCard >= 92;
  }, [frameSize.height, bottomBarHeight, noAvatarCardHeight]);

  const showFirstVisitPromptBubble =
    activeTab === 'Today' &&
    !isOnboardingOverlayVisible &&
    !isSharedBottomNavHidden &&
    activeRunnerCardIdx === null &&
    !isRestDay &&
    !onboardingState.todayNovaPromptHandled &&
    !isRoutineInviteVisible &&
    hasSpaceForPromptBubble;

  const virtualSlots = useMemo(
    () =>
      cardsState.length === 3
        ? [-3, -2, -1, 0, 1, 2, 3].map((offset) => activeVirtualIndex + offset)
        : cardsState.map((_, idx) => idx),
    [activeVirtualIndex, cardsState]
  );

  const handleCarouselPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    didSwipeCarouselRef.current = false;
    carouselDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      startTime: performance.now(),
      axis: null,
    };
  }, []);

  const handleCarouselTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (carouselDragRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    didSwipeCarouselRef.current = false;
    carouselDragRef.current = {
      pointerId: -999,
      startX: touch.clientX,
      startY: touch.clientY,
      currentX: touch.clientX,
      startTime: performance.now(),
      axis: null,
    };
  }, []);

  // Global drag tracking for the 3-card suggestion carousel
  useEffect(() => {
    const updateDragPosition = (clientX: number, clientY: number, rawEvent: Event) => {
      const drag = carouselDragRef.current;
      if (!drag) return;
      const dx = clientX - drag.startX;
      const dy = clientY - drag.startY;
      drag.currentX = clientX;

      if (drag.axis === null) {
        if (Math.abs(dy) >= 6 && Math.abs(dy) >= Math.abs(dx)) {
          drag.axis = 'y';
        } else if (Math.abs(dx) >= 8 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          drag.axis = 'x';
          didSwipeCarouselRef.current = true;
          cancelHold();
          setIsDraggingCarousel(true);
        }
      }

      if (drag.axis === 'x') {
        if (rawEvent.cancelable) {
          rawEvent.preventDefault();
        }
        setDragDeltaX(dx);
      }
    };

    const completeDrag = () => {
      const drag = carouselDragRef.current;
      if (!drag) return;
      if (drag.axis === 'x') {
        lastCarouselSwipeTimeRef.current = performance.now();
        const dx = drag.currentX - drag.startX;
        const dt = Math.max(16, performance.now() - drag.startTime);
        const vx = dx / dt;
        let step = 0;
        if (dx < -40 || (dx < -16 && vx < -0.25)) {
          step = 1;
        } else if (dx > 40 || (dx > 16 && vx > 0.25)) {
          step = -1;
        }
        if (step !== 0) {
          const total = cardsStateRef.current.length;
          if (total === 3) {
            setActiveVirtualIndex((prev) => prev + step);
          } else if (total > 1) {
            setActiveVirtualIndex((prev) => Math.max(0, Math.min(total - 1, prev + step)));
          }
        }
        setIsDraggingCarousel(false);
        setDragDeltaX(0);
      }
      carouselDragRef.current = null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const drag = carouselDragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      updateDragPosition(e.clientX, e.clientY, e);
    };

    const onPointerUp = (e: PointerEvent) => {
      const drag = carouselDragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      completeDrag();
    };

    const onTouchMove = (e: TouchEvent) => {
      const drag = carouselDragRef.current;
      if (!drag || drag.pointerId !== -999) return;
      const touch = e.touches[0];
      if (!touch) return;
      updateDragPosition(touch.clientX, touch.clientY, e);
    };

    const onTouchEnd = () => {
      const drag = carouselDragRef.current;
      if (!drag || drag.pointerId !== -999) return;
      completeDrag();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchEnd);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [cancelHold]);

  // Handle touch moving outside button boundary (finger slide out)
  const handleTouchMove = (e: React.TouchEvent<HTMLButtonElement>) => {
    if (!isHoldingRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isInside =
      touch.clientX >= rect.left &&
      touch.clientX <= rect.right &&
      touch.clientY >= rect.top &&
      touch.clientY <= rect.bottom;
    if (!isInside) {
      cancelHold();
    }
  };

  // Keyboard accessibility: hold Space or Enter for 3 seconds to complete
  const handleDoneKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const activeCard = cardsState[activeCardIndexRef.current];
    if (isRestDay || activeCard?.isSkipped || activeCard?.planState === 'completed') return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!e.repeat && !isHoldingRef.current) {
        startHold();
      }
    }
  };

  const handleDoneKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!hasCompletedRef.current) {
        cancelHold();
      }
    }
  };

  // Screen reader / assistive technology click: detail === 0
  const handleDoneClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const activeCard = cardsState[activeCardIndexRef.current];
    // Assistive technology (screen reader) synthesized click
    if (
      e.detail === 0 &&
      !isRestDay &&
      !activeCard?.isSkipped &&
      activeCard?.planState !== 'completed' &&
      !hasCompletedRef.current
    ) {
      cancelHold();
      setIsAccessibleConfirmOpen(true);
      return;
    }
    // Standard mouse click or touch tap: do nothing;
    // cancelHold() already animates fallback to 0 on release.
  };

  // Global listeners when user is actively holding: mouseup, touchend, blur, window visibility
  useEffect(() => {
    if (!isHolding) return;

    const handleWindowBlur = () => cancelHold();
    const handleVisibility = () => {
      if (document.hidden) cancelHold();
    };
    const handleGlobalMouseUp = () => cancelHold();
    const handleGlobalTouchEnd = () => cancelHold();

    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('touchend', handleGlobalTouchEnd);
    window.addEventListener('touchcancel', handleGlobalTouchEnd);

    return () => {
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('touchend', handleGlobalTouchEnd);
      window.removeEventListener('touchcancel', handleGlobalTouchEnd);
    };
  }, [isHolding, cancelHold]);

  // Clean up RAF on unmount
  useEffect(() => {
    return () => {
      if (holdTimerRef.current) cancelAnimationFrame(holdTimerRef.current);
      if (fallTimerRef.current) cancelAnimationFrame(fallTimerRef.current);
    };
  }, []);

  // Handle push message action
  const handleTellPlanB = () => {
    openChatWithTransition(() => {
      setChatMessages([
        {
          id: 'msg-push',
          sender: 'user',
          text: "About yesterday's walk..."
        },
        {
          id: 'ai-push',
          sender: 'ai',
          text: "I'm listening! Did you get a chance to step outside, or did life get in the way?",
          options: [
            {
              label: 'Did 5-minute stretch instead',
              action: 'accept',
              targetPlan: STRETCH_PLAN
            },
            {
              label: 'Life got busy, took rest',
              action: 'accept',
              targetPlan: REST_DAY_PLAN
            },
            {
              label: 'Tell Nova what changed',
              action: 'focus_input'
            }
          ]
        }
      ]);
    });
  };

  return (
    <div className="min-h-screen bg-[#E5E5EA] flex items-center justify-center p-0 sm:py-6 font-sans antialiased select-none text-[#1C1C1E]">
      <style>{GENKI_MOBILE_UI_STYLES}</style>
      {/* 393 × 852 px Native Smartphone Frame */}
      <div 
        ref={phoneFrameRef}
        className="w-full max-w-[393px] h-[100dvh] sm:h-[844px] sm:max-h-[852px] bg-[#F2F2F7] relative flex flex-col justify-between overflow-hidden sm:rounded-[44px] sm:shadow-[0_28px_72px_-16px_rgba(28,28,30,0.18)] sm:border sm:border-white/90"
      >
        
        {/* Apple Health Style Top Pink-Lavender Gradient transitioning smoothly to #F2F2F7 */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          {/* Primary vertical top wash: soft pink-lavender at top fading into #F2F2F7 by ~45% */}
          <div className="absolute top-0 inset-x-0 h-[380px] bg-gradient-to-b from-[#DDD2FC]/85 via-[#F3D1EE]/55 to-transparent" />
          {/* Left soft periwinkle-lavender bloom */}
          <div className="absolute -top-20 -left-16 w-72 h-72 rounded-full bg-radial from-[#C9BEFC]/75 via-[#DDD5FC]/35 to-transparent blur-2xl" />
          {/* Right soft rose-pink bloom */}
          <div className="absolute -top-16 -right-14 w-72 h-72 rounded-full bg-radial from-[#FAD0E5]/80 via-[#F6DCEB]/40 to-transparent blur-2xl" />
          {/* Subtle central aura behind companion */}
          <div className="absolute top-[36%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-radial from-[#E6DEFC]/65 via-[#F7DFEE]/40 to-transparent blur-2xl" />
          {/* Gentle lower ambient blooms so floating bottom glass controls subtly refract soft lavender-pink color */}
          <div className="absolute -bottom-8 -left-8 w-64 h-44 rounded-full bg-radial from-[#DDD2FC]/55 via-[#E8DDFC]/25 to-transparent blur-2xl" />
          <div className="absolute -bottom-8 -right-8 w-64 h-44 rounded-full bg-radial from-[#FAD0E5]/55 via-[#F6DFED]/25 to-transparent blur-2xl" />
        </div>

        {/* Continuous Shared-Element Media Transition Element */}
        {((detailTransitionPhase === 'opening' && detailFloatingStartRect && detailTargetRect) ||
          (detailTransitionPhase === 'closing' && detailFloatingStartRect && detailThumbRect)) && (() => {
          const runIdForElement = detailTransitionRunId;
          const isOpening = detailTransitionPhase === 'opening';
          const fromRect = detailFloatingStartRect!;
          const toRect = isOpening ? detailTargetRect! : detailThumbRect!;

          return (
            <motion.div
              key={runIdForElement}
              ref={floatingMediaRef}
              data-floating-media="true"
              data-target-top={toRect.top}
              data-target-left={toRect.left}
              data-target-width={toRect.width}
              data-target-height={toRect.height}
              data-target-radius={toRect.borderRadius}
              initial={
                shouldReduceMotion
                  ? {
                      top: isOpening ? toRect.top : fromRect.top,
                      left: isOpening ? toRect.left : fromRect.left,
                      width: isOpening ? toRect.width : fromRect.width,
                      height: isOpening ? toRect.height : fromRect.height,
                      borderRadius: isOpening ? toRect.borderRadius : fromRect.borderRadius,
                      borderColor: isOpening ? 'rgba(0, 0, 0, 0.04)' : 'rgba(0, 0, 0, 0.04)',
                      boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                      opacity: isOpening ? 0 : 1,
                    }
                  : {
                      top: fromRect.top,
                      left: fromRect.left,
                      width: fromRect.width,
                      height: fromRect.height,
                      borderRadius: fromRect.borderRadius,
                      borderColor: isOpening ? 'rgba(0, 0, 0, 0.06)' : 'rgba(0, 0, 0, 0.04)',
                      boxShadow: isOpening
                        ? '0 2px 8px rgba(38, 38, 63, 0.06)'
                        : '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                      opacity: 1,
                    }
              }
              animate={
                shouldReduceMotion
                  ? {
                      top: isOpening ? toRect.top : fromRect.top,
                      left: isOpening ? toRect.left : fromRect.left,
                      width: isOpening ? toRect.width : fromRect.width,
                      height: isOpening ? toRect.height : fromRect.height,
                      borderRadius: isOpening ? toRect.borderRadius : fromRect.borderRadius,
                      borderColor: 'rgba(0, 0, 0, 0.04)',
                      boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                      opacity: isOpening ? 1 : 0,
                    }
                  : {
                      top: toRect.top,
                      left: toRect.left,
                      width: toRect.width,
                      height: toRect.height,
                      borderRadius: toRect.borderRadius,
                      borderColor: isOpening ? 'rgba(0, 0, 0, 0.04)' : 'rgba(0, 0, 0, 0.06)',
                      boxShadow: isOpening
                        ? '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
                        : '0 2px 8px rgba(38, 38, 63, 0.06)',
                      opacity: 1,
                    }
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0.05 }
                  : {
                      duration: isOpening ? 0.40 : 0.36,
                      ease: isOpening ? [0.32, 0.72, 0, 1] : [0.25, 1, 0.5, 1],
                    }
              }
              onAnimationComplete={() => {
                if (runIdForElement !== transitionRunIdRef.current) return;
                if (isOpening) {
                  setDetailTransitionPhase('open');
                } else {
                  setDetailTransitionPhase('idle');
                  setDetailThumbRect(null);
                  setDetailFloatingStartRect(null);
                  setDetailTargetRect(null);
                }
              }}
              className="absolute z-[55] overflow-hidden border pointer-events-none"
            >
              {/* The image: exact same crop and centering as thumbnail and detail hero */}
              <img
                src={currentPlan.thumbnailUrl}
                alt={currentPlan.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center absolute inset-0"
              />

              {/* Detail Media Info (Bottom): matches detail hero typography & gradient */}
              <motion.div
                initial={{ opacity: isOpening ? 0 : 1 }}
                animate={{ opacity: isOpening ? 1 : 0 }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.05 }
                    : isOpening
                    ? { duration: 0.24, delay: 0.16 }
                    : { duration: 0.16, delay: 0 }
                }
                className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent flex items-end p-4 sm:p-4.5 pointer-events-none"
              >
                <div className="flex items-center justify-between w-full text-white">
                  <div className="flex-1 min-w-0 pr-3">
                    <div className="text-[15px] font-semibold leading-[22px] tracking-[-0.01em]">
                      {currentPlan.audioTitle}
                    </div>
                    <div className="text-[13px] sm:text-[13px] text-white/85 mt-0.5 font-normal">
                      {currentPlan.audioSubtitle}
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}

        {/* 1. iOS Status Bar (44px Height Standard Safe Area) */}
        <div className="pt-3.5 pb-1 px-7 flex items-center justify-between text-[13px] leading-[18px] font-semibold text-[#1C1C1E] select-none pointer-events-none shrink-0 z-[85]">
          <span className="tracking-tight">9:41</span>
          <div className="flex items-center gap-1.5">
            {/* Cellular signal bars */}
            <svg className="w-4 h-3 fill-current" viewBox="0 0 17 12">
              <rect x="0" y="9" width="2.5" height="3" rx="0.5" />
              <rect x="4" y="6" width="2.5" height="6" rx="0.5" />
              <rect x="8" y="3" width="2.5" height="9" rx="0.5" />
              <rect x="12" y="0" width="2.5" height="12" rx="0.5" />
            </svg>
            <Wifi className="w-3.5 h-3.5 stroke-[2.4]" />
            {/* Battery icon */}
            <div className="w-5 h-2.5 border border-[#1C1C1E] rounded-[3px] p-0.5 flex items-center">
              <div className="w-full h-full bg-[#1C1C1E] rounded-[1px]" />
            </div>
          </div>
        </div>

        {/* 2. Top Header Bar */}
        <header className="relative px-5 pt-1 pb-1.5 h-[48px] overflow-visible shrink-0 z-40">
          {/* Today Unified Header (Kept mounted across tabs so weather PNG never re-fetches) */}
          {(() => {
            const isShortViewport = frameSize.height < 700;
            const iconSize = isShortViewport ? 68 : 74;
            const iconSlotWidth = isShortViewport ? 46 : 52;
            const iconSlotHeight = 44;
            const insets = weatherAssetSrc ? WEATHER_ASSET_INSETS[weatherAssetSrc] : null;
            const imgTop = insets ? Number((iconSlotHeight / 2 - iconSize * insets.centerYRatio).toFixed(2)) : 0;
            const imgRight = insets ? Number((-iconSize * insets.rightRatio).toFixed(2)) : 0;

            return (
              <div
                id="today-header-top-row"
                aria-hidden={activeTab !== 'Today'}
                className={`w-full items-center justify-between select-none ${
                  activeTab === 'Today' ? 'flex' : 'hidden'
                }`}
              >
                <div
                  id="today-brand-title"
                  className="h-[38px] flex items-center shrink-0"
                >
                  <picture className="block h-[26px] max-w-[132px]">
                    <source srcSet="/assets/brand/genki-life-logo.webp" type="image/webp" />
                    <img
                      id="today-brand-logo-img"
                      src="/assets/brand/genki-life-logo.png"
                      alt="Genki Life"
                      width={121}
                      height={26}
                      decoding="async"
                      fetchPriority="high"
                      draggable={false}
                      className="block h-[26px] w-[121px] max-w-[132px] object-contain object-left select-none pointer-events-none"
                    />
                  </picture>
                </div>

                <div className="relative flex items-center gap-1.5 shrink-0">
                  {weatherAssetSrc && (
                    <div
                      id="today-weather-icon-wrap"
                      aria-hidden="true"
                      style={{
                        width: `${iconSlotWidth}px`,
                        height: `${iconSlotHeight}px`,
                      }}
                      className="relative overflow-visible shrink-0 pointer-events-none select-none"
                    >
                      <img
                        id="today-weather-icon-img"
                        src={weatherAssetSrc}
                        alt=""
                        aria-hidden="true"
                        width={iconSize}
                        height={iconSize}
                        decoding="async"
                        draggable={false}
                        style={{
                          position: 'absolute',
                          top: `${imgTop}px`,
                          right: `${imgRight}px`,
                          width: `${iconSize}px`,
                          height: `${iconSize}px`,
                          maxWidth: 'none',
                          objectFit: 'contain',
                          opacity: 0.88,
                        }}
                        className="block pointer-events-none select-none"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    id="today-debug-trigger-btn"
                    data-debug-trigger="true"
                    data-debug-return-btn={isDebugMode ? 'true' : undefined}
                    onClick={() => setIsDebugPanelOpen(true)}
                    className={`h-[28px] px-2.5 rounded-full text-[11.5px] leading-[15px] font-semibold tracking-[-0.01em] transition-all active:scale-95 cursor-pointer shrink-0 ${
                      isDebugMode
                        ? 'bg-[#5E5BAE] text-white shadow-[0_3px_10px_rgba(94,91,174,0.28)]'
                        : 'bg-white/85 hover:bg-white text-[#5E5BAE] border border-[#5E5BAE]/20 shadow-[0_2px_8px_rgba(38,38,63,0.08)]'
                    }`}
                  >
                    Debug
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Plan / Discover Header */}
          {activeTab !== 'Today' && (
            <div className="w-full flex items-center justify-between">
              <span
                id="tab-brand-title"
                className="text-[32px] font-bold leading-[38px] tracking-[-0.024em] text-[#1C1C1E]"
              >
                {activeTab}
              </span>
              {activeTab === 'Discover' && (
                <button
                  type="button"
                  id="top-saved-btn"
                  onClick={() => setIsSavedSheetOpen(true)}
                  className="genki-mobile-control genki-mobile-secondary liquid-glass-bubble flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] leading-[18px] font-semibold text-[#5E5BAE] transition-colors cursor-pointer active:scale-95 min-h-[34px]"
                  aria-label={`View saved guides (${savedItemIds.length})`}
                >
                  <Bookmark className="w-3.5 h-3.5 fill-current" />
                  <span>Saved ({savedItemIds.length})</span>
                </button>
              )}
            </div>
          )}
        </header>

        {/* 3. Main Body Content: Today View */}
        <div
          id="today-scroll-container"
          style={{
            paddingTop: '0px',
            paddingBottom: `${bottomBarHeight}px`,
          }}
          className={`flex-1 relative overflow-hidden flex-col items-center justify-start ${
            activeTab === 'Today' ? 'flex' : 'hidden'
          }`}
        >
          {/* Today Combo Suggestion Carousel — sits directly under Today header */}
          <div
            id="expanded-plan-card"
            data-no-avatar-layout="true"
            className="flex-1 min-h-0 w-full z-30 flex flex-col items-center justify-start pt-[6px] pointer-events-none"
          >
            <div className="relative w-full shrink-0">
              {/* Carousel Track: 1:1 Horizontal Drag + Vertical Scroll Passthrough */}
              <div
                id="today-suggestion-carousel-track"
                onPointerDown={handleCarouselPointerDown}
                onTouchStart={handleCarouselTouchStart}
                onClickCapture={(e) => {
                  if (
                    didSwipeCarouselRef.current ||
                    performance.now() - lastCarouselSwipeTimeRef.current < 220
                  ) {
                    didSwipeCarouselRef.current = false;
                    e.stopPropagation();
                    e.preventDefault();
                  }
                }}
                style={{
                  touchAction: 'pan-y',
                  height: `${noAvatarCardHeight}px`,
                }}
                className="relative w-full grid grid-cols-1 grid-rows-1 place-items-center pointer-events-none select-none shrink-0"
              >
                {virtualSlots.map((vIdx) => {
                  const slotCardIdx =
                    cardsState.length === 3 ? ((vIdx % 3) + 3) % 3 : vIdx;
                  const cardItem = cardsState[slotCardIdx];
                  if (!cardItem) return null;
                  const cardPlan = cardItem.plan;
                  const cardState = cardItem.planState;

                  const isCenterCard = vIdx === activeVirtualIndex;
                  const isSideNeighbor = Math.abs(vIdx - activeVirtualIndex) === 1;

                  const dragProgress = Math.max(
                    -1.15,
                    Math.min(1.15, dragDeltaX / carouselStepX)
                  );
                  const effectiveOffset = vIdx - activeVirtualIndex + dragProgress;
                  const absOffset = Math.abs(effectiveOffset);

                  const translateX = effectiveOffset * carouselStepX;
                  const translateY = Math.pow(Math.min(absOffset, 2.2), 1.05) * 15;
                  const rotate = -effectiveOffset * 6.5;
                  const scale = Math.max(0.82, 1 - absOffset * 0.075);
                  const opacity =
                    absOffset <= 1.15
                      ? 1 - absOffset * 0.05
                      : absOffset >= 1.85
                      ? 0
                      : 0.94 * (1 - (absOffset - 1.15) / 0.7);
                  const zIndex = 30 - Math.round(absOffset * 10);

                  // De-emphasize inner text/buttons on side cards so they act purely as switching cues
                  const innerContentOpacity = Math.max(0.12, 1 - absOffset * 0.88);

                  const isCardSkipped = Boolean(cardItem.isSkipped);
                  const pauseOverlayMode: 'rest' | 'skipped' | null = isRestDay
                    ? 'rest'
                    : isCardSkipped
                    ? 'skipped'
                    : null;
                  const isCardPaused = pauseOverlayMode !== null;

                  const isPendingOldPreview =
                    isCenterCard &&
                    !isChatOpen &&
                    pendingPlanUpdate?.cardId === cardItem.id;
                  const rowDisplayPlan = isPendingOldPreview
                    ? pendingPlanUpdate.oldPlan
                    : cardPlan;
                  const rowWipeAnim =
                    isCenterCard && activeCardWipeAnim?.cardId === cardItem.id
                      ? activeCardWipeAnim
                      : null;

                  return (
                    <div
                      key={vIdx}
                      ref={isCenterCard ? planCardRef : undefined}
                      data-card-index={slotCardIdx}
                      data-card-active={isCenterCard ? 'true' : 'false'}
                      data-card-offset={vIdx - activeVirtualIndex}
                      aria-hidden={!isCenterCard && !isSideNeighbor}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isCenterCard && isSideNeighbor) {
                          setActiveVirtualIndex(vIdx);
                        }
                      }}
                      style={{
                        width: `${carouselCardWidth}px`,
                        height: `${noAvatarCardHeight}px`,
                        maxHeight: `${noAvatarCardHeight}px`,
                        transform: `translate3d(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${rotate.toFixed(2)}deg)`,
                        opacity,
                        zIndex,
                        transition: isDraggingCarousel
                          ? 'none'
                          : shouldReduceMotion
                          ? 'transform 80ms linear, opacity 80ms linear'
                          : 'transform 430ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease-out',
                        willChange: 'transform, opacity',
                        isolation: 'isolate',
                      }}
                      className={`relative col-start-1 row-start-1 rounded-[26px] overflow-hidden today-suggestion-card border border-white/95 flex flex-col justify-between min-h-0 ${
                        isCenterCard
                          ? 'shadow-[0_14px_36px_rgba(38,38,63,0.16)] pointer-events-auto'
                          : isSideNeighbor
                          ? 'shadow-[0_8px_22px_rgba(38,38,63,0.08)] pointer-events-auto cursor-pointer'
                          : 'pointer-events-none'
                      }`}
                    >
                            {/* 1. Card Header */}
                            <div
                              inert={isCardPaused ? true : undefined}
                              style={{ opacity: innerContentOpacity }}
                              className={`px-[20px] ${
                                frameSize.height < 700 ? 'pt-[14px] pb-[10px]' : 'pt-[18px] pb-[12px]'
                              } w-full shrink-0 ${
                                isCenterCard && !isCardPaused ? 'pointer-events-auto' : 'pointer-events-none'
                              }`}
                            >
                              <div className="mb-1 flex items-center justify-between select-none">
                                <span className="text-[12.5px] leading-[16px] font-medium text-[#5E5BAE]">
                                  Today’s suggestion
                                </span>
                                {cardState === 'completed' ? (
                                  <span
                                    data-card-completed-badge="true"
                                    className="inline-flex items-center gap-1 text-[12.5px] leading-[16px] font-semibold text-[#5E5BAE]"
                                  >
                                    <Check className="w-3.5 h-3.5 stroke-[2.6]" aria-hidden="true" />
                                    <span>Completed</span>
                                  </span>
                                ) : cardState === 'accepted' ? (
                                  <span
                                    data-card-in-progress-badge="true"
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFEBF9] text-[11.5px] leading-[15px] font-semibold text-[#5E5BAE]"
                                  >
                                    <span>In progress</span>
                                  </span>
                                ) : null}
                              </div>

                              <CardContentWipeRow
                                displayPlan={rowDisplayPlan}
                                wipeAnim={rowWipeAnim}
                                shouldReduceMotion={Boolean(shouldReduceMotion)}
                                isCenterCard={isCenterCard}
                                cardState={cardState}
                                variant="no-avatar-hero"
                                isThumbnailHiddenForDetail={
                                  isCenterCard &&
                                  ((detailTransitionPhase === 'opening' && detailTargetRect !== null) ||
                                    detailTransitionPhase === 'open' ||
                                    detailTransitionPhase === 'closing')
                                }
                                cardContainerRef={planCardRef}
                                cardSweepGlowRef={cardSweepGlowRef}
                                cardThumbnailRef={cardThumbnailRef}
                                didSwipeCarouselRef={didSwipeCarouselRef}
                                lastCarouselSwipeTimeRef={lastCarouselSwipeTimeRef}
                                onOpenDetail={openDetailWithTransition}
                                onWipeComplete={handleCardWipeComplete}
                              />
                            </div>

                            {/* 2. Scrollable Sub-Activity List */}
                            <div
                              ref={isCenterCard ? cardContentRef : undefined}
                              inert={isCardPaused ? true : undefined}
                              style={{ opacity: innerContentOpacity }}
                              className={`flex-1 min-h-0 w-full flex flex-col ${
                                isCenterCard && !isCardPaused ? 'pointer-events-auto' : 'pointer-events-none'
                              }`}
                            >
                              <TodayNoAvatarActivityList
                                activities={rowDisplayPlan.activities ?? []}
                                isInteractive={isCenterCard && !isCardPaused}
                                isShortViewport={frameSize.height < 700}
                                didSwipeCarouselRef={didSwipeCarouselRef}
                                lastCarouselSwipeTimeRef={lastCarouselSwipeTimeRef}
                                onListScroll={() => {
                                  if (carouselDragRef.current && carouselDragRef.current.axis === null) {
                                    carouselDragRef.current.axis = 'y';
                                  }
                                }}
                                onSelectMovement={handleOpenMovementDetail}
                              />
                            </div>

                            {/* 3. Pinned Bottom Action Bar: Single Primary Start / Restart CTA */}
                            <div
                              inert={isCardPaused ? true : undefined}
                              style={{ opacity: innerContentOpacity }}
                              className={`shrink-0 w-full px-[20px] border-t border-black/[0.06] bg-white/95 ${
                                frameSize.height < 700 ? 'py-2.5' : 'py-3.5'
                              } ${
                                isCenterCard && !isCardPaused ? 'pointer-events-auto' : 'pointer-events-none'
                              }`}
                            >
                              {cardState === 'completed' ? (
                                <button
                                  type="button"
                                  data-card-action="restart-session"
                                  tabIndex={isCenterCard ? 0 : -1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (isCenterCard) {
                                      handleStartCardSession(slotCardIdx);
                                    }
                                  }}
                                  className="genki-mobile-control genki-mobile-primary w-full min-h-[48px] px-4 rounded-[15px] bg-[#5E5BAE] hover:bg-[#524FA0] active:bg-[#484591] active:scale-[0.985] text-white text-[15px] font-semibold shadow-[0_4px_14px_rgba(94,91,174,0.22)] transition-colors flex items-center justify-center text-center cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
                                >
                                  Restart
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  data-card-action="start-session"
                                  tabIndex={isCenterCard ? 0 : -1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (isCenterCard) {
                                      handleStartCardSession(slotCardIdx);
                                    }
                                  }}
                                  className="genki-mobile-control genki-mobile-primary w-full min-h-[48px] px-4 rounded-[15px] bg-[#5E5BAE] hover:bg-[#524FA0] active:bg-[#484591] active:scale-[0.985] text-white text-[15px] font-semibold shadow-[0_4px_14px_rgba(94,91,174,0.22)] transition-colors flex items-center justify-center text-center cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
                                >
                                  Start
                                </button>
                              )}
                            </div>

                        {/* Full-Card Decorative Replacement Overlay: 48px light sweep + 9 scattered 4-pointed SVG sparkles */}
                        {isCenterCard && activeCardWipeAnim?.cardId === cardItem.id && !shouldReduceMotion && (
                          <div
                            aria-hidden="true"
                            data-card-effect-overlay="true"
                            style={{
                              position: 'absolute',
                              inset: 0,
                              borderRadius: 'inherit',
                              overflow: 'hidden',
                              pointerEvents: 'none',
                              zIndex: 30,
                            }}
                          >
                            <div
                              ref={cardSweepGlowRef}
                              data-card-wipe-glow="true"
                              style={{
                                position: 'absolute',
                                top: 0,
                                bottom: 0,
                                left: 0,
                                width: '48px',
                                transform: 'translate3d(-52px, 0, 0)',
                                pointerEvents: 'none',
                                background:
                                  'linear-gradient(90deg, transparent 0%, rgba(177,153,232,0.18) 25%, rgba(210,193,250,0.48) 46%, rgba(255,255,255,0.85) 52%, rgba(210,193,250,0.24) 70%, transparent 100%)',
                              }}
                            />

                            <div data-card-sparkles="true" className="absolute inset-0 pointer-events-none">
                              {CARD_UPDATE_SPARKLES.map((sp, sIdx) => (
                                <span
                                  key={sIdx}
                                  data-card-sparkle-idx={sIdx}
                                  style={{
                                    position: 'absolute',
                                    left: sp.left,
                                    top: sp.top,
                                    transform: `translate(-50%, -50%) translate(${sp.nudgeX}px, ${sp.nudgeY}px)`,
                                    pointerEvents: 'none',
                                  }}
                                >
                                  <svg
                                    width={sp.size}
                                    height={sp.size}
                                    viewBox="0 0 24 24"
                                    style={{ animationDelay: `${sp.delayMs}ms` }}
                                    className="block genki-sparkle-item"
                                  >
                                    <path d={SPARKLE_STAR_PATH} fill={sp.color} />
                                  </svg>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Reusable Paused Overlay: Global Rest Day (priority) or Single-Task Skip */}
                        <CardPausedOverlay
                          mode={pauseOverlayMode}
                          isCenterCard={isCenterCard}
                          shouldReduceMotion={Boolean(shouldReduceMotion)}
                          onResume={
                            pauseOverlayMode === 'rest'
                              ? handleExitRestDay
                              : () => handleResumeSkippedCard(cardItem.id)
                          }
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Pagination Indicator Dots anchored below the centered card (hidden when only 1 card matches) */}
                {cardsState.length > 1 && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-2.5 flex items-center justify-center gap-1.5 pointer-events-auto z-30 py-0.5 px-2"
                    role="tablist"
                    aria-label="Suggestion cards pagination"
                  >
                    {cardsState.map((c, dotIdx) => {
                      const isDotActive = activeCardIndex === dotIdx;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          role="tab"
                          aria-selected={isDotActive}
                          aria-label={`Suggestion card ${dotIdx + 1}`}
                          onClick={() => {
                            if (dotIdx === activeCardIndex) return;
                            if (cardsState.length === 3) {
                              const diff = ((dotIdx - activeCardIndex + 3) % 3);
                              const step = diff === 1 ? 1 : -1;
                              setActiveVirtualIndex((prev) => prev + step);
                            } else {
                              setActiveVirtualIndex(dotIdx);
                            }
                          }}
                          className={`genki-mobile-focus h-1.5 rounded-full transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE] ${
                            isDotActive
                              ? 'w-4 bg-[#1C1C1E]/75'
                              : 'w-1.5 bg-[#1C1C1E]/20 hover:bg-[#1C1C1E]/35'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Post-First-Practice Routine Invitation (shown once below original card when no goal is set yet) */}
              {isRoutineInviteVisible && (
                <div
                  id="today-routine-invite-card"
                  style={{ width: `${carouselCardWidth}px` }}
                  className="pointer-events-auto mt-8 rounded-[22px] bg-white/95 border border-white shadow-[0_8px_24px_rgba(38,38,63,0.08)] px-4 py-3 flex flex-col gap-2.5"
                >
                  <p className="text-[15px] font-semibold leading-[20px] text-[#1C1C1E] tracking-[-0.01em]">
                    Make this a routine?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      id="today-routine-invite-set-focus-btn"
                      type="button"
                      onClick={handleAcceptRoutineInviteSetFocus}
                      className="genki-mobile-control flex-1 min-h-[44px] rounded-[13px] bg-[#5E5BAE] hover:bg-[#504D9D] text-white text-[14px] font-semibold px-3.5 py-2 cursor-pointer"
                    >
                      Set a focus
                    </button>
                    <button
                      id="today-routine-invite-not-now-btn"
                      type="button"
                      onClick={handleDismissRoutineInvite}
                      className="genki-mobile-control min-h-[44px] rounded-[13px] bg-[#F2F1F8] hover:bg-[#E8E6F3] text-[#4E4C5E] text-[14px] font-medium px-3.5 py-2 cursor-pointer"
                    >
                      Not now
                    </button>
                  </div>
                </div>
              )}
            </div>
        </div>

        {/* 3. Main Body Content: Plan View (Merged My Plan + Memory) */}
        <div className={`flex-1 flex flex-col min-h-0 ${activeTab === 'Plan' ? 'flex' : 'hidden'}`}>
          {(hasVisitedPlan || activeTab === 'Plan') && (
            <React.Suspense fallback={<PlanLoadingView />}>
              <LazyMyPlanView
                phoneFrameRef={phoneFrameRef}
                isActive={activeTab === 'Plan'}
                planEntryToken={planEntryCount}
                previewProfileId={activePreviewProfileId}
                planStore={planStore}
                onUpdatePlanStore={updatePlanStore}
                activityRecords={activityRecords}
                restRecords={restRecords}
                onAddManualActivity={handleAddManualActivity}
                onUpdateActivity={handleUpdateActivity}
                onDeleteActivity={handleDeleteActivity}
                onUpsertRestDay={handleUpsertRestDay}
                onDeleteRestRecord={handleDeleteRestRecord}
                onClearDayRecords={handleClearDayRecords}
                onNavigateToToday={handleNavigateToToday}
                isNovaChatOpen={isChatOpen}
                onOpenPlanNovaChat={openPlanNovaChat}
                onClosePlanNovaChat={closeChatWithTransition}
                onOverlayChange={setIsPlanOverlayOpen}
                onPreferencesChange={handlePreferencesChange}
                isDebugMode={isDebugMode}
                debugDirective={debugPlanDirective}
              />
            </React.Suspense>
          )}
        </div>

        {/* 3. Main Body Content: Discover View */}
        <div className={`flex-1 flex flex-col min-h-0 ${activeTab === 'Discover' ? 'flex' : 'hidden'}`}>
          {(hasVisitedDiscover || activeTab === 'Discover') && (
            <React.Suspense fallback={<DiscoverLoadingView />}>
              <LazyDiscoverView
                phoneFrameRef={phoneFrameRef}
                isActive={activeTab === 'Discover'}
                savedItemIds={savedItemIds}
                onToggleSave={handleToggleSave}
                isSavedSheetOpen={isSavedSheetOpen}
                setIsSavedSheetOpen={setIsSavedSheetOpen}
                onOverlayChange={setIsDiscoverWebViewOpen}
                debugOverride={isDebugMode ? debugDiscoverOverride : null}
              />
            </React.Suspense>
          )}
        </div>

        {/* 3.5. Day 0 Light Calibration Onboarding (First open / incomplete resume, no login) */}
        {isOnboardingOverlayVisible && (
          <Day0OnboardingView
            state={onboardingState}
            shouldReduceMotion={Boolean(shouldReduceMotion)}
            onGetStarted={handleOnboardingGetStarted}
            onExploreFirst={handleOnboardingExploreFirst}
            onToggleFocus={handleOnboardingToggleFocus}
            onContinueFromFocus={handleOnboardingContinueFromFocus}
            onSkipStep={handleOnboardingSkipStep}
            onBackStep={handleOnboardingBackStep}
            onSelectContext={handleOnboardingSelectContext}
            onToggleAnchor={handleOnboardingToggleAnchor}
            onCompleteOnboarding={handleOnboardingComplete}
          />
        )}

        {/* 3.6. Post-First-Practice & First-Goal 3-Step Setup Flow (Reminder -> Widget -> Apple Health) */}
        {isPostGoalSetupOpen && !isOnboardingOverlayVisible && (() => {
          const cycleModel = computeCycleRhythmModel(planStore, planStore.commitment);
          const todayKey = toLocalDateKey(new Date());
          const weekStartDate = new Date();
          const dayOfWeek = (weekStartDate.getDay() + 6) % 7; // Monday = 0
          weekStartDate.setDate(weekStartDate.getDate() - dayOfWeek);
          const weekStartKey = toLocalDateKey(weekStartDate);
          const thisWeekCount = planStore.taskCompletions.filter(
            (t) => t.dateKey >= weekStartKey && t.dateKey <= todayKey && !t.isFirstPracticeStandalone
          ).length;

          const widgetSnapshot: WidgetPreviewCycleSnapshot = {
            goalTitle:
              planStore.commitment?.summary?.trim() || 'Daily Neck & Shoulder Relief',
            currentDayIndex: cycleModel.elapsedDays ?? 1,
            cycleLengthDays:
              planStore.commitment?.cycleLengthDays || cycleModel.cycleLengthDays || 14,
            completedSessions: cycleModel.completedSessions ?? 0,
            targetSessions:
              typeof planStore.commitment?.targetSessions === 'number' &&
              planStore.commitment.targetSessions > 0
                ? planStore.commitment.targetSessions
                : null,
            thisWeekSessions: thisWeekCount,
          };

          const initialStep = getNextPendingSetupStep(postGoalSetupState) ?? 'reminder';

          return (
            <PostGoalSetupFlowView
              setupState={postGoalSetupState}
              initialStep={initialStep}
              whenCue={
                planStore.commitment?.whenCue ??
                planStore.commitment?.strategies?.[0]?.cueTiming ??
                null
              }
              anchorIds={onboardingState.anchorIds}
              widgetSnapshot={widgetSnapshot}
              previewProfileId={activePreviewProfileId}
              shouldReduceMotion={Boolean(shouldReduceMotion)}
              onUpdateSetupState={updatePostGoalSetupState}
              onFinishToPlan={handleFinishPostGoalSetupToPlan}
            />
          );
        })()}

        {/* 4. Shared Single-Row Floating Bottom Navigation: Left Tab Capsule + Right Morphing Nova Bubble */}
        <SharedBottomNav
          activeTab={selectedNavTab}
          onSelectTab={handleSelectPrimaryTab}
          onPrefetchTab={handlePrefetchPrimaryTab}
          onOpenNovaChat={openGeneralNovaChat}
          isHidden={isSharedBottomNavHidden}
          barRef={bottomBarRef}
          shouldReduceMotion={shouldReduceMotion}
          showFirstVisitPromptBubble={showFirstVisitPromptBubble}
          onOpenFromPromptBubble={openGeneralNovaChat}
          onDismissPromptBubble={handleDismissTodayNovaPrompt}
        />

        {/* 6. Rich Media Plan Detail Sheet with Smooth Entrance & Exit */}
        <AnimatePresence>
          {isDetailOpen && (
            <div className="absolute inset-0 z-50 overflow-hidden flex flex-col justify-end pointer-events-auto">
              {/* Dimmed Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={shouldReduceMotion ? { duration: 0.05 } : { duration: 0.36, ease: "easeInOut" }}
                onClick={closeDetailWithTransition}
                className="absolute inset-0 bg-black/20 backdrop-blur-xs"
              />

              {/* Sheet Container */}
              <motion.div
                ref={detailSheetRef}
                initial={shouldReduceMotion ? { y: 0, opacity: 0 } : { y: '100%' }}
                animate={shouldReduceMotion ? { y: 0, opacity: 1 } : { y: 0 }}
                exit={shouldReduceMotion ? { y: 0, opacity: 0 } : { y: '100%' }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.05 }
                    : {
                        duration: 0.40,
                        ease: [0.32, 0.72, 0, 1],
                      }
                }
                className="relative bg-white/95 backdrop-blur-2xl rounded-t-[32px] border-t border-white/90 shadow-[0_-16px_48px_rgba(28,28,45,0.12)] flex flex-col h-[82%] max-h-[660px] z-10 text-[#1C1C1E]"
              >
                {(() => {
                  const detailActivities = currentPlan.activities ?? [];
                  const detailActivityCount = getPlanActivityCount(detailActivities);
                  const detailTotalDurationLabel = formatTotalDurationLabel(
                    detailActivities,
                    currentPlan.durationMinutes
                  );
                  const detailComboMeta = formatComboMetaSummary(
                    detailActivities,
                    currentPlan.durationMinutes
                  );

                  return (
                    <>
                      {/* Sheet Header: Combo Name + Computed Total Duration */}
                      <div
                        ref={detailHeaderRef}
                        className="px-5 pt-4 pb-3 border-b border-black/[0.06] flex items-center justify-between shrink-0"
                      >
                        <div className="flex-1 min-w-0 pr-3">
                          <h3
                            id="detail-combo-title"
                            className="genki-mobile-sheet-title text-[19px] sm:text-[20px] font-bold text-[#1C1C1E] tracking-[-0.02em] leading-tight"
                          >
                            {currentPlan.detailTitle || currentPlan.title}
                          </h3>
                          {detailComboMeta && (
                            <p
                              id="detail-combo-meta"
                              data-detail-total-duration={detailTotalDurationLabel}
                              className="mt-0.5 text-[13px] leading-[18px] font-medium text-[#6C687A] tabular-nums"
                            >
                              {detailComboMeta}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={closeDetailWithTransition}
                          className="genki-mobile-control genki-mobile-icon-well w-9 h-9 rounded-full flex items-center justify-center text-[#6C6C70] hover:text-[#1C1C1E] bg-[#F2F2F7] hover:bg-[#E5E5EA] active:scale-95 transition-colors cursor-pointer shrink-0"
                          aria-label="Close"
                        >
                          <X className="w-4 h-4 stroke-[2.2]" />
                        </button>
                      </div>

                      {/* Sheet Content: Compact Cover + Ordered Sub-Activity List (Primary) + Editorial Notes (Supplementary) */}
                      <div
                        ref={detailScrollBodyRef}
                        className="flex-1 overflow-y-auto px-5 py-4 space-y-5"
                      >
                        {/* Media Hero Banner: Compact cover preserving smooth thumbnail transition */}
                        <div
                          ref={detailMediaHeroRef}
                          data-detail-media-hero="true"
                          className="relative w-full h-32 sm:h-36 rounded-[20px] overflow-hidden border border-black/[0.04] shadow-xs shrink-0"
                        >
                          <div
                            className={`w-full h-full relative ${
                              detailTransitionPhase === 'open'
                                ? 'opacity-100 pointer-events-auto'
                                : 'opacity-0 pointer-events-none'
                            }`}
                          >
                            <img
                              src={currentPlan.thumbnailUrl}
                              alt={currentPlan.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-center"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent flex items-end p-3.5 sm:p-4">
                              <div className="flex items-center justify-between w-full text-white">
                                <div className="flex-1 min-w-0 pr-3">
                                  <div className="text-[14.5px] font-semibold leading-[20px] tracking-[-0.01em] truncate">
                                    {currentPlan.title}
                                  </div>
                                  {detailTotalDurationLabel && (
                                    <div className="text-[12.5px] text-white/85 mt-0.5 font-normal tabular-nums">
                                      {detailComboMeta || detailTotalDurationLabel}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Primary Body: Structured Ordered Sub-Activity List */}
                        <motion.div
                          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={
                            shouldReduceMotion
                              ? { duration: 0.05 }
                              : {
                                  delay: 0.14,
                                  duration: 0.24,
                                  ease: 'easeOut',
                                }
                          }
                          className="space-y-5"
                        >
                          {detailActivityCount > 0 && (
                            <section aria-labelledby="detail-sequence-heading">
                              <div className="flex items-baseline justify-between gap-2 mb-2">
                                <h4
                                  id="detail-sequence-heading"
                                  className="text-[14px] font-semibold text-[#1C1C1E] tracking-[-0.01em]"
                                >
                                  Activities
                                </h4>
                                <span className="text-[12.5px] font-medium text-[#6C687A] tabular-nums">
                                  {detailTotalDurationLabel} total
                                </span>
                              </div>

                              <ol
                                id="detail-activity-list"
                                className="divide-y divide-black/[0.06] border-t border-b border-black/[0.06]"
                              >
                                {detailActivities.map((step, stepIndex) => {
                                  const stepDurationText = formatStepTargetLabel(step);
                                  return (
                                    <li
                                      key={step.id}
                                      data-detail-activity-row={stepIndex}
                                      data-activity-duration-seconds={step.durationSeconds}
                                      className="list-none"
                                    >
                                      <button
                                        type="button"
                                        data-detail-action="open-movement-detail"
                                        data-movement-id={step.movementId || step.id}
                                        onClick={() => handleOpenMovementDetail(step)}
                                        className="w-full py-3 flex items-start gap-3 text-left bg-transparent border-0 cursor-pointer active:opacity-75 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#5E5BAE] rounded-[10px]"
                                      >
                                        <span
                                          aria-hidden="true"
                                          className="w-6 h-6 rounded-full bg-[#F3F1FA] text-[#5E5BAE] text-[12px] font-semibold tabular-nums flex items-center justify-center shrink-0 mt-0.5"
                                        >
                                          {stepIndex + 1}
                                        </span>
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-baseline justify-between gap-3">
                                            <span
                                              data-activity-name="true"
                                              className="text-[15px] font-semibold text-[#1C1C1E] leading-[21px] tracking-[-0.01em]"
                                            >
                                              {step.name}
                                            </span>
                                            <span
                                              data-activity-duration="true"
                                              className="text-[13.5px] font-semibold text-[#5E5BAE] tabular-nums shrink-0"
                                            >
                                              {stepDurationText}
                                            </span>
                                          </div>
                                          <p
                                            data-activity-instruction="true"
                                            className="mt-0.5 text-[13.5px] text-[#5E5A69] leading-[19.5px] m-0"
                                          >
                                            {step.instruction}
                                          </p>
                                        </div>
                                      </button>
                                    </li>
                                  );
                                })}
                              </ol>
                            </section>
                          )}

                          {/* Supplementary Editorial Notes & Guidelines */}
                          <div className="space-y-3.5 pt-0.5">
                            <h4 className="genki-mobile-row-title text-[13.5px] font-semibold text-[#6C687A] tracking-tight">
                              Notes
                            </h4>
                            <p
                              id="detail-full-description"
                              className="genki-mobile-body text-[13.5px] text-[#4A4754] leading-[20px]"
                            >
                              {currentPlan.fullDescription}
                            </p>

                            <div className="space-y-2.5 pt-1">
                              {/* Tip 1 */}
                              <div className="flex items-start gap-3">
                                <div className="w-6 h-6 rounded-full bg-[#5E5BAE]/10 flex items-center justify-center shrink-0 mt-0.5">
                                  <Clock className="w-3.5 h-3.5 text-[#5E5BAE] stroke-[2.2]" />
                                </div>
                                <p className="genki-mobile-body text-[13px] text-[#5E5A69] leading-[19px] flex-1">
                                  {currentPlan.tip1}
                                </p>
                              </div>

                              {/* Tip 2 */}
                              <div className="flex items-start gap-3">
                                <div className="w-6 h-6 rounded-full bg-[#FF7A32]/10 flex items-center justify-center shrink-0 mt-0.5">
                                  <Sparkles className="w-3.5 h-3.5 text-[#FF7A32] stroke-[2.2]" />
                                </div>
                                <p className="genki-mobile-body text-[13px] text-[#5E5A69] leading-[19px] flex-1">
                                  {currentPlan.tip2}
                                </p>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      </div>
                    </>
                  );
                })()}

                {/* Sheet Bottom Safe Area & Action */}
                <div className="p-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] border-t border-black/[0.06] bg-white/95 backdrop-blur-md flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    data-detail-action="start-session"
                    onClick={() => handleStartCardSession(activeCardIndex)}
                    className="genki-mobile-control genki-mobile-primary w-full min-h-[50px] py-3 rounded-[16px] bg-[#5E5BAE] hover:bg-[#524FA0] active:bg-[#484591] text-white text-[15px] font-semibold text-center shadow-[0_4px_14px_rgba(94,91,174,0.22)] active:scale-[0.99] transition-colors cursor-pointer"
                  >
                    {currentCard.planState === 'completed' ? 'Restart' : 'Start'}
                  </button>
                  <button
                    type="button"
                    onClick={closeDetailWithTransition}
                    className="genki-mobile-control genki-mobile-secondary w-full py-2.5 rounded-[16px] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#5E5BAE] text-[13.5px] font-semibold text-center active:scale-[0.99] transition-colors min-h-[44px] cursor-pointer"
                  >
                    Back to Today
                  </button>
                  <div className="w-32 h-1 bg-[#1C1C1E]/20 rounded-full mx-auto" />
                </div>

              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Single Persistent Hidden File Input shared by Home '+' and Chat Drawer '+' */}
        <input
          ref={chatFileInputRef}
          id="chat-attachment-file-input"
          type="file"
          multiple
          accept="image/*,.pdf,application/pdf,.txt,text/plain"
          onChange={handleAttachmentSelect}
          className="hidden"
          tabIndex={-1}
          aria-hidden="true"
        />

        {/* 7. AI Conversation Drawer / Sheet with smooth entrance and exit */}
        <AnimatePresence onExitComplete={() => setIsChatSheetExited(true)}>
          {isChatOpen && (
            <div
              id="nova-chat-drawer-overlay"
              className={`absolute inset-0 ${activePlanChat ? 'z-[70]' : 'z-40'} overflow-hidden flex flex-col justify-end pointer-events-auto`}
            >
              {/* Dimmed Backdrop (Softened to bg-black/16 backdrop-blur-[1.5px] so Home contours remain discernible) */}
              <motion.div 
                onClick={closeChatWithTransition} 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={shouldReduceMotion ? { duration: 0.05 } : { duration: 0.36, ease: "easeInOut" }}
                className="absolute inset-0 bg-black/16 backdrop-blur-[1.5px]" 
              />

              {/* Drawer Sheet */}
              <motion.div 
                ref={chatSheetRef}
                initial={shouldReduceMotion ? { y: 0, opacity: 0 } : { y: '100%' }}
                animate={shouldReduceMotion ? { y: 0, opacity: 1 } : { y: 0 }}
                exit={shouldReduceMotion ? { y: 0, opacity: 0 } : { y: '100%' }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0.05 }
                    : {
                        duration: 0.40,
                        ease: [0.32, 0.72, 0, 1],
                      }
                }
                className={`relative bg-white/95 backdrop-blur-2xl rounded-t-[32px] border-t border-white/90 shadow-[0_-16px_48px_rgba(28,28,45,0.14)] flex flex-col ${
                  activePlanChat ? 'h-[86%] max-h-[720px]' : 'h-[74%] max-h-[580px]'
                } z-10 text-[#1C1C1E]`}
              >
                {/* Close Button Top-Right (Independent of Nova) */}
                <button
                  type="button"
                  onClick={closeChatWithTransition}
                  className="genki-mobile-control genki-mobile-icon-well absolute top-3.5 right-4 z-40 w-8 h-8 rounded-full flex items-center justify-center text-[#6C6C70] hover:text-[#1C1C1E] bg-[#F2F2F7] hover:bg-[#E5E5EA] active:scale-95 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4 stroke-[2.2]" />
                </button>

                {/* Header: Plan edit action title, or centered "Nova" for Today chat */}
                {activePlanChat ? (
                  <div className="pt-4 pb-3 px-5 pr-14 border-b border-black/[0.06] flex items-center gap-2.5 shrink-0">
                    <div className="min-w-0">
                      <h3
                        id="nova-chat-header-title"
                        className="text-[17px] leading-[22px] font-bold text-[#1C1C1E] tracking-tight truncate"
                      >
                        {activePlanChat.actionTitle}
                      </h3>
                      <p className="text-[12px] leading-[16px] text-[#787287] truncate">
                        Nova · {activePlanChat.sourceLabel}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div
                    id="today-chat-header"
                    className="relative px-5 pt-4 pb-3 border-b border-black/[0.06] flex items-center justify-center shrink-0"
                  >
                    <h3 className="genki-mobile-sheet-title text-[17px] font-bold text-[#1C1C1E] tracking-tight text-center">
                      Nova
                    </h3>
                  </div>
                )}

                {/* Animated Inner Content (Header, Messages, Input) */}
                <motion.div
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.05 }
                      : {
                          delay: 0.16,
                          duration: 0.26,
                          ease: "easeOut",
                        }
                  }
                  className="flex-1 flex flex-col overflow-hidden"
                >
                  {/* Chat Messages Body */}
                  <div 
                    ref={chatContainerRef}
                    onScroll={handleChatScroll}
                    className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-3.5 text-[15px] leading-[22px]"
                  >
                    {chatMessages.map((msg) => {
                      // If AI message has options, render as a genuine frosted chat bubble
                      if (msg.sender === 'ai' && msg.options && msg.options.length > 0) {
                        return (
                          <div
                            key={msg.id}
                            className="flex flex-col items-start transition-opacity duration-200"
                          >
                            <div className="max-w-[85%] bg-[#F2F2F7]/90 rounded-[22px] rounded-bl-xs border border-black/[0.04] p-4 shadow-2xs space-y-2.5">
                              {/* Suggestion Text */}
                              <p className="genki-mobile-body text-[13.5px] leading-relaxed text-[#1C1C1E]">
                                {msg.text}
                              </p>

                              {/* Action Options: If active (not disabled), show all selectable options */}
                              {!msg.disabled && (
                                <div className="flex flex-col items-start gap-2 pt-1">
                                  {msg.options.map((opt, optIdx) => (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      onClick={() => handleOptionClick(opt, msg.id)}
                                      className={`genki-mobile-control inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[16px] text-[13px] leading-[18px] font-semibold text-left transition-colors select-none min-h-[40px] shadow-2xs cursor-pointer active:scale-[0.98] ${
                                        opt.primary
                                          ? 'bg-[#5E5BAE] hover:bg-[#504D9D] text-white border border-[#5E5BAE]'
                                          : 'genki-mobile-secondary border border-[#5E5BAE]/20 bg-[#F4EEFE] hover:bg-[#EDE7FB] text-[#5E5BAE]'
                                      }`}
                                    >
                                      <span>{opt.label}</span>
                                    </button>
                                  ))}
                                </div>
                              )}

                              {/* If handled/disabled message: unselected operations are collapsed.
                                  Only the chosen option (if any) is shown as a subtle, non-clickable status chip. */}
                              {msg.disabled && msg.selectedOptionLabel && (
                                <div className="pt-0.5">
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[14px] border border-[#5E5BAE]/20 bg-[#EBE7FA]/80 text-[13px] font-medium text-[#5E5BAE] select-none cursor-default">
                                    <Check className="w-3 h-3 stroke-[2.5] text-[#5E5BAE]" />
                                    <span>{msg.selectedOptionLabel}</span>
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      }

                      // Standard chat bubble (e.g. user messages or regular AI text)
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] px-4 py-2.5 rounded-[20px] ${
                              msg.sender === 'user'
                                ? 'bg-[#5E5BAE] text-white rounded-br-xs shadow-[0_3px_12px_rgba(94,91,174,0.2)] font-medium'
                                : 'bg-[#F2F2F7]/90 text-[#1C1C1E] border border-black/[0.04] rounded-bl-xs shadow-2xs'
                            }`}
                          >
                            {msg.text}
                          </div>
                        </div>
                      );
                    })}
                    {activePlanChat && (
                      <div className="pt-1">
                        <React.Suspense
                          fallback={
                            <div className="w-full h-24 rounded-[20px] bg-white/80 border border-black/[0.06] animate-pulse" />
                          }
                        >
                          <LazyPlanNovaChatWidget
                            key={activePlanChat.id}
                            request={activePlanChat}
                            incomingTextEvent={planChatTextEvent}
                            onAppendNovaNotice={handleAppendPlanNovaNotice}
                            onClose={closeChatWithTransition}
                            onScrollToBottom={scrollPlanChatToBottom}
                            onUpdateInputPlaceholder={setInputPlaceholder}
                            onFocusChatInput={focusPlanChatInput}
                          />
                        </React.Suspense>
                      </div>
                    )}
                    {isTyping && (
                      <div
                        data-nova-typing-indicator="true"
                        className="flex items-start"
                        aria-live="polite"
                        aria-label="Nova is replying"
                      >
                        <div className="px-4 py-3 rounded-[20px] rounded-bl-xs bg-[#F2F2F7]/90 border border-black/[0.04] shadow-2xs inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#5E5BAE]/70 animate-bounce [animation-delay:0ms]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#5E5BAE]/70 animate-bounce [animation-delay:140ms]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#5E5BAE]/70 animate-bounce [animation-delay:280ms]" />
                        </div>
                      </div>
                    )}
                    <div ref={chatMessagesEndRef} />
                  </div>

                  {/* Chat Input Bar inside sheet with Home Indicator safe area */}
                  <form
                    onSubmit={handleSendChatMessage}
                    className="p-4 pb-6 border-t border-black/[0.06] bg-white/95 backdrop-blur-md shrink-0 flex flex-col gap-2"
                  >
                    {/* Compact Attachment Preview Area (expands above input bar, naturally shrinking message scroll region) */}
                    {chatAttachments.length > 0 && (
                      <div
                        id="chat-attachment-preview"
                        className="flex flex-col gap-1.5 max-h-[112px] overflow-y-auto rounded-[14px] bg-[#F7F6FA] border border-black/[0.06] px-2.5 py-2"
                      >
                        {chatAttachments.map((att) => (
                          <div
                            key={att.id}
                            className="flex items-center gap-2 min-w-0"
                          >
                            {att.kind === 'image' && att.previewUrl ? (
                              <img
                                src={att.previewUrl}
                                alt=""
                                className="w-9 h-9 rounded-[8px] object-cover shrink-0 border border-black/[0.06]"
                              />
                            ) : (
                              <div
                                aria-hidden="true"
                                className="w-9 h-9 rounded-[8px] bg-[#ECEAF4] text-[#5E5BAE] flex items-center justify-center shrink-0"
                              >
                                <FileText className="w-4 h-4 stroke-[1.75]" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0 flex flex-col">
                              <span className="text-[13px] leading-[18px] font-medium text-[#1C1C1E] truncate">
                                {att.name}
                              </span>
                              <span className="text-[11px] leading-[15px] text-[#70677F]">
                                Not sent to Nova
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveAttachment(att.id)}
                              aria-label={`Remove ${att.name}`}
                              className="genki-mobile-focus w-8 h-8 min-w-[32px] min-h-[32px] rounded-full flex items-center justify-center text-[#70677F] hover:bg-black/[0.06] active:bg-black/[0.1] transition-colors shrink-0 cursor-pointer"
                            >
                              <X className="w-4 h-4 stroke-[2]" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div
                      id="chat-input-pill"
                      className="bg-[#F2F2F7] rounded-full pl-1.5 pr-1.5 py-1 flex items-center border border-black/[0.04] shadow-2xs focus-within:border-[#5E5BAE]/60 focus-within:ring-2 focus-within:ring-[#5E5BAE]/15 transition-all min-w-0"
                    >
                      <button
                        type="button"
                        id="chat-add-attachment-btn"
                        onClick={() => handleAttachmentButtonClick('drawer')}
                        aria-label="Add attachment"
                        className="genki-chat-attach-btn mr-[4px]"
                      >
                        <Plus className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                      <input
                        ref={chatInputRef}
                        type="text"
                        value={sheetInput}
                        onChange={handleInputChange}
                        onFocus={() => {
                          isNearBottomRef.current = true;
                          setTimeout(() => {
                            chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
                          }, 150);
                        }}
                        placeholder={inputPlaceholder}
                        className="genki-mobile-input flex-1 min-w-0 bg-transparent text-[16px] leading-[22px] text-[#1C1C1E] placeholder-[#8E8E93] outline-none focus:outline-none focus-visible:outline-none"
                        aria-label="Message Nova"
                        name="nova-message"
                        autoComplete="off"
                      />
                      <button
                        type="submit"
                        disabled={!sheetInput.trim()}
                        aria-label="Send message"
                        className={`genki-mobile-control genki-mobile-send ml-2 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                          sheetInput.trim()
                            ? 'bg-[#5E5BAE] hover:bg-[#524FA0] text-white active:scale-95 shadow-2xs'
                            : 'bg-[#E5E5EA] text-[#8E8E93]'
                        }`}
                      >
                        <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                    <div className="w-32 h-1 bg-[#1C1C1E]/20 rounded-full mx-auto" />
                  </form>
                </motion.div>

              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* 7. Accessible Confirmation Dialog (Keyboard & Screen Reader Users) */}
        {isAccessibleConfirmOpen && (
          <div 
            className="absolute inset-0 z-50 bg-black/25 backdrop-blur-xs flex items-center justify-center p-6 animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
            aria-labelledby="accessible-dialog-title"
          >
            <div className="bg-white/95 backdrop-blur-2xl border border-white/90 rounded-[24px] p-6 w-full max-w-[310px] shadow-[0_16px_48px_rgba(28,28,45,0.18)] animate-in zoom-in-95 duration-150 flex flex-col gap-3.5 text-[#1C1C1E]">
              <div>
                <h3 id="accessible-dialog-title" className="genki-mobile-sheet-title text-base font-bold text-[#1C1C1E]">
                  Mark plan as complete?
                </h3>
                <p className="genki-mobile-body text-[13px] leading-[18px] text-[#6C6C70] mt-1.5 leading-relaxed">
                  Confirm that you’ve completed <span className="font-semibold text-[#1C1C1E]">“{currentPlan.title}”</span> for today.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAccessibleConfirmOpen(false)}
                  className="genki-mobile-control genki-mobile-secondary px-3.5 py-2 rounded-[16px] bg-[#F2F2F7] hover:bg-[#E5E5EA] border border-black/[0.04] text-[13px] leading-[18px] font-semibold text-[#6C6C70] hover:text-[#1C1C1E] active:scale-95 transition-colors min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hasCompletedRef.current = true;
                    isHoldingRef.current = false;
                    holdProgressRef.current = 100;
                    setIsAccessibleConfirmOpen(false);
                    recordCardCompleted(activeCardIndexRef.current);
                    setHoldProgress(100);
                  }}
                  className="genki-mobile-control genki-mobile-primary px-4 py-2 rounded-[16px] bg-[#5E5BAE] hover:bg-[#524FA0] active:bg-[#484591] text-white text-[13px] leading-[18px] font-bold shadow-[0_4px_14px_rgba(94,91,174,0.22)] active:scale-95 transition-colors min-h-[44px]"
                >
                  Confirm Done
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 7.5. Individual Movement Detail Sheet (opened by clicking any activity row) */}
        <AnimatePresence>
          {activeMovementDetail && (
            <MovementDetailSheet
              key={activeMovementDetail.movementId}
              movement={activeMovementDetail}
              shouldReduceMotion={Boolean(shouldReduceMotion)}
              onClose={handleCloseMovementDetail}
            />
          )}
        </AnimatePresence>

        {/* 8. Full-Screen Guided Exercise Execution Runner */}
        <AnimatePresence>
          {activeRunnerCardIdx !== null && cardsState[activeRunnerCardIdx] && (
            <ExerciseSessionRunner
              key={`${cardsState[activeRunnerCardIdx].id}-${cardsState[activeRunnerCardIdx].plan.id}-${debugRunnerInitialState?.nonce ?? 'live'}`}
              cardId={cardsState[activeRunnerCardIdx].id}
              logicalTaskId={cardsState[activeRunnerCardIdx].taskInstanceId}
              planId={cardsState[activeRunnerCardIdx].plan.id}
              planTitle={cardsState[activeRunnerCardIdx].plan.title}
              activities={
                cardsState[activeRunnerCardIdx].plan.activities &&
                cardsState[activeRunnerCardIdx].plan.activities!.length > 0
                  ? cardsState[activeRunnerCardIdx].plan.activities!
                  : [
                      {
                        id: `${cardsState[activeRunnerCardIdx].plan.id}-default`,
                        name: cardsState[activeRunnerCardIdx].plan.title,
                        durationSeconds: Math.max(
                          60,
                          (cardsState[activeRunnerCardIdx].plan.durationMinutes ?? 5) * 60
                        ),
                        mode: 'timer',
                        instruction: cardsState[activeRunnerCardIdx].plan.subtitle,
                      },
                    ]
              }
              viewportWidth={frameSize.width}
              viewportHeight={frameSize.height}
              shouldReduceMotion={Boolean(shouldReduceMotion)}
              debugInitialState={isDebugMode ? debugRunnerInitialState : null}
              onPersistSession={handlePersistPracticeSession}
              onClose={handleCloseRunner}
            />
          )}
        </AnimatePresence>

        {/* 9. Subtle Non-Blocking Today Notice ("Practice saved") */}
        <AnimatePresence>
          {todayNoticeMessage && activeTab === 'Today' && activeRunnerCardIdx === null && (
            <motion.div
              id="today-practice-saved-notice"
              role="status"
              aria-live="polite"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: shouldReduceMotion ? 0.06 : 0.2, ease: 'easeOut' }}
              style={{
                bottom: `${Math.max(bottomBarHeight + 12, 88)}px`,
              }}
              className="absolute left-1/2 -translate-x-1/2 z-[75] px-4 py-2 rounded-full bg-[#1C1C1E]/90 text-white text-[13px] leading-[18px] font-medium shadow-[0_8px_24px_rgba(28,28,45,0.22)] whitespace-nowrap pointer-events-none"
            >
              {todayNoticeMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {/* 10. Floating Compact Debug Return Pill (visible on every jumped screen/overlay during Debug mode) */}
        {isDebugMode &&
          !isDebugPanelOpen &&
          (activeTab !== 'Today' ||
            activeRunnerCardIdx !== null ||
            activeMovementDetail !== null ||
            isChatOpen ||
            isDetailOpen ||
            isSavedSheetOpen ||
            isDiscoverWebViewOpen) && (
            <button
              type="button"
              id="debug-floating-return-btn"
              data-debug-return-btn="true"
              onClick={() => setIsDebugPanelOpen(true)}
              className="absolute top-[7px] left-1/2 -translate-x-1/2 z-[120] h-[26px] px-3 rounded-full bg-[#1C1C1E]/90 hover:bg-[#1C1C1E] active:scale-95 text-white text-[11.5px] leading-[15px] font-semibold shadow-[0_4px_14px_rgba(24,20,40,0.28)] border border-white/15 backdrop-blur-md inline-flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#A9A2F8]" aria-hidden="true" />
              <span>Debug</span>
            </button>
          )}

        {/* 11. Debug State Launcher Drawer */}
        <DebugLauncherDrawer
          isOpen={isDebugPanelOpen}
          isDebugMode={isDebugMode}
          activeScenarioId={activeDebugScenarioId}
          shouldReduceMotion={Boolean(shouldReduceMotion)}
          onSelectScenario={handleSelectDebugScenario}
          onExitDebugMode={handleExitDebugMode}
          onClosePanel={() => setIsDebugPanelOpen(false)}
        />

      </div>
    </div>
  );
}
