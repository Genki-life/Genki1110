import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  Bike,
  FastForward,
  Footprints,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Rewind,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  type ActivityGuidanceMode,
  type PlanActivityStep,
  formatStepDuration,
  inferActivityStepIconKind,
  resolveStepExecutionMode,
  resolveStepGuidanceMode,
  resolveStepTargetReps,
} from '../utils/todayComboPlans';
import {
  type MovementDetailEntry,
  getMovementDetailForStep,
} from '../utils/movementLibrary';
import {
  type ActivityStepPracticeRecord,
  type PracticeSessionRecord,
  createPracticeSessionId,
  hasPracticeActivityRecorded,
} from '../utils/practiceSessionStore';
import { toLocalDateKey } from '../utils/weeklyPlanStore';
import { MovementDetailSheet } from './MovementDetailSheet';
import { MovementStudioDiagram } from './MovementStudioDiagram';

export interface ExerciseSessionRunnerProps {
  cardId: string;
  logicalTaskId: string;
  planId: string;
  planTitle: string;
  activities: readonly PlanActivityStep[];
  viewportWidth?: number;
  viewportHeight: number;
  shouldReduceMotion: boolean;
  /**
   * Persists the finished or ended-early session record.
   * Returns `true` when persistence succeeds (runner closes automatically),
   * or `false` when persistence fails (runner remains in Retry result state).
   */
  onPersistSession: (record: PracticeSessionRecord) => boolean;
  /** Called only when exiting without saving (e.g. dismissing after permanent save error or zero progress) */
  onClose: (result: { saved: boolean; allTargetsReached: boolean; hadPractice: boolean }) => void;
}

interface StepRuntimeState {
  step: PlanActivityStep;
  mode: 'timer' | 'reps';
  guidance: ActivityGuidanceMode;
  plannedSeconds: number;
  plannedReps: number | null;
  extendedSeconds: number;
  activeElapsedMs: number;
  /** Preserves highest recorded elapsed ms across Previous re-practice passes */
  maxRecordedElapsedMs: number;
  confirmedReps: number;
  /** Preserves highest recorded reps across Previous re-practice passes */
  maxRecordedReps: number;
  everCompleted: boolean;
  status: 'not_started' | 'partial' | 'completed' | 'skipped';
}

function buildInitialRuntimeSteps(activities: readonly PlanActivityStep[]): StepRuntimeState[] {
  return activities.map((step) => {
    const mode = resolveStepExecutionMode(step);
    const guidance = resolveStepGuidanceMode(step);
    const plannedSeconds =
      Number.isFinite(step.durationSeconds) && step.durationSeconds > 0
        ? Math.round(step.durationSeconds)
        : 30;
    const plannedReps = mode === 'reps' ? resolveStepTargetReps(step) : null;
    return {
      step,
      mode,
      guidance,
      plannedSeconds,
      plannedReps,
      extendedSeconds: 0,
      activeElapsedMs: 0,
      maxRecordedElapsedMs: 0,
      confirmedReps: 0,
      maxRecordedReps: 0,
      everCompleted: false,
      status: 'not_started',
    };
  });
}

function triggerDeviceFeedback(
  enabled: boolean,
  options: { vibrateMs?: number | number[]; speak?: string }
): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    if (options.vibrateMs && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(options.vibrateMs);
    }
  } catch {
    // ignore unsupported vibration errors
  }
  try {
    if (
      options.speak &&
      typeof window.speechSynthesis !== 'undefined' &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    ) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(options.speak);
      utterance.rate = 0.96;
      utterance.pitch = 1.0;
      utterance.volume = 0.72;
      window.speechSynthesis.speak(utterance);
    }
  } catch {
    // ignore unsupported Web Speech errors
  }
}

/* ============================================================================
   Circular Stage Content Renderers (4 Modes Inside One Unified Circular Frame)
   ============================================================================ */

interface CircularBreathStageProps {
  activeElapsedMs: number;
  inhaleSec: number;
  exhaleSec: number;
  isPaused: boolean;
  shouldReduceMotion: boolean;
}

const CircularBreathStage: React.FC<CircularBreathStageProps> = ({
  activeElapsedMs,
  inhaleSec,
  exhaleSec,
  isPaused,
  shouldReduceMotion,
}) => {
  const cycleSec = Math.max(2, inhaleSec + exhaleSec);
  const posInCycleSec = (activeElapsedMs / 1000) % cycleSec;
  const isInhaling = posInCycleSec < inhaleSec;
  const phaseProgress = isInhaling
    ? posInCycleSec / Math.max(0.5, inhaleSec)
    : (posInCycleSec - inhaleSec) / Math.max(0.5, exhaleSec);

  // Smooth sine ease for organic breathing motion
  const eased = 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, phaseProgress)));
  const orbScale = shouldReduceMotion
    ? 0.92
    : isInhaling
    ? 0.72 + eased * 0.34
    : 1.06 - eased * 0.34;
  const haloScale = shouldReduceMotion
    ? 0.96
    : 0.84 + (orbScale - 0.72) * 0.55;

  return (
    <div
      data-runner-circle-visual="rhythm_orb"
      className="relative w-full h-full flex items-center justify-center bg-[radial-gradient(circle_at_50%_46%,#FAF8FF_0%,#EFEBF9_100%)]"
    >
      {/* Outer soft atmospheric halo */}
      <div
        aria-hidden="true"
        style={{
          width: '78%',
          height: '78%',
          transform: `scale(${haloScale.toFixed(4)})`,
          transition: isPaused || shouldReduceMotion ? 'none' : 'transform 220ms linear',
        }}
        className="absolute rounded-full bg-[radial-gradient(circle,rgba(94,91,174,0.18)_0%,rgba(148,138,224,0.09)_58%,rgba(148,138,224,0)_100%)]"
      />

      {/* Core luminous breathing orb */}
      <div
        aria-hidden="true"
        style={{
          width: '58%',
          height: '58%',
          transform: `scale(${orbScale.toFixed(4)})`,
          transition: isPaused || shouldReduceMotion ? 'none' : 'transform 220ms linear',
        }}
        className="relative rounded-full bg-[radial-gradient(120%_120%_at_32%_26%,#B9B2F2_0%,#7F79D1_50%,#5E5BAE_100%)] shadow-[0_16px_36px_-10px_rgba(94,91,174,0.42),inset_0_2px_8px_rgba(255,255,255,0.5)]"
      >
        <div className="absolute inset-[14%] rounded-full bg-[radial-gradient(60%_50%_at_34%_28%,rgba(255,255,255,0.44)_0%,rgba(255,255,255,0)_76%)]" />
      </div>

      {/* Centered text cue (always readable, including under prefers-reduced-motion) */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 pointer-events-none">
        <span
          data-runner-breath-phase="true"
          className="text-[20px] leading-[26px] font-semibold tracking-[-0.015em] text-white drop-shadow-[0_1px_6px_rgba(52,47,108,0.35)]"
        >
          {isPaused ? 'Paused' : isInhaling ? 'Breathe in' : 'Breathe out'}
        </span>
        <span className="mt-1 text-[13px] leading-[18px] font-medium text-white/90 tabular-nums drop-shadow-[0_1px_4px_rgba(52,47,108,0.28)]">
          {isPaused
            ? 'Resume when ready'
            : isInhaling
            ? `${inhaleSec}s inhale`
            : `${exhaleSec}s exhale`}
        </span>
      </div>
    </div>
  );
};

interface CircularMovementMediaProps {
  movement: MovementDetailEntry;
  isPaused: boolean;
  shouldReduceMotion: boolean;
}

const CircularMovementMedia: React.FC<CircularMovementMediaProps> = ({
  movement,
  isPaused,
  shouldReduceMotion,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setVideoFailed(false);
    setImageFailed(false);
  }, [movement.movementId]);

  useEffect(() => {
    const el = videoRef.current;
    if (!movement.videoUrl || !el || videoFailed) return;
    el.muted = true;
    el.loop = true;
    if (isPaused || shouldReduceMotion) {
      el.pause();
    } else {
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    }
  }, [movement.movementId, movement.videoUrl, isPaused, shouldReduceMotion, videoFailed]);

  useEffect(() => {
    const el = videoRef.current;
    return () => {
      if (!el) return;
      try {
        el.pause();
      } catch {
        // ignore
      }
    };
  }, [movement.movementId]);

  if (movement.videoUrl && !videoFailed) {
    return (
      <video
        ref={videoRef}
        src={movement.videoUrl}
        muted
        loop
        playsInline
        preload="auto"
        data-runner-demo-video="true"
        onError={() => setVideoFailed(true)}
        aria-label={`${movement.name} demonstration`}
        className="w-full h-full object-contain bg-[#F4F3F8] pointer-events-none block"
      />
    );
  }

  if (movement.imageUrl && !imageFailed) {
    return (
      <img
        src={movement.imageUrl}
        alt={`${movement.name} demonstration`}
        referrerPolicy="no-referrer"
        data-runner-demo-image="true"
        onError={() => setImageFailed(true)}
        className="w-full h-full object-contain bg-[#F4F3F8] pointer-events-none block"
      />
    );
  }

  return (
    <MovementStudioDiagram
      kind={movement.diagramKind ?? 'chest_opener'}
      title={movement.name}
    />
  );
};

interface CircularPoseStageProps {
  movement: MovementDetailEntry;
  isSecondSide: boolean;
  switchSidesEnabled: boolean;
  isPaused: boolean;
  shouldReduceMotion: boolean;
}

const CircularPoseStage: React.FC<CircularPoseStageProps> = ({
  movement,
  isSecondSide,
  switchSidesEnabled,
  isPaused,
  shouldReduceMotion,
}) => {
  return (
    <div
      data-runner-circle-visual="pose_loop"
      className="relative w-full h-full bg-[#F4F3F8] flex items-center justify-center"
    >
      <CircularMovementMedia
        movement={movement}
        isPaused={isPaused}
        shouldReduceMotion={shouldReduceMotion}
      />

      {switchSidesEnabled && (
        <div
          data-runner-switch-sides={isSecondSide ? 'active' : 'pending'}
          className={`absolute bottom-[14px] left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full backdrop-blur-md text-[12.5px] leading-[16px] font-semibold tracking-[-0.01em] whitespace-nowrap shadow-[0_2px_10px_rgba(24,22,42,0.10)] transition-colors ${
            isSecondSide
              ? 'bg-[#5E5BAE] text-white'
              : 'bg-white/90 text-[#5E5A69] border border-black/[0.06]'
          }`}
        >
          {isSecondSide ? 'Switch sides' : 'Switch halfway'}
        </div>
      )}
    </div>
  );
};

interface CircularBeatPulseStageProps {
  movement: MovementDetailEntry;
  beatIntervalSec: number;
  lastRepTapMs: number;
  isPaused: boolean;
  shouldReduceMotion: boolean;
}

const CircularBeatPulseStage: React.FC<CircularBeatPulseStageProps> = ({
  movement,
  beatIntervalSec,
  lastRepTapMs,
  isPaused,
  shouldReduceMotion,
}) => {
  const [pulsePhase, setPulsePhase] = useState(0);
  const [tapFlash, setTapFlash] = useState(false);

  // Rhythmic visual tempo pulse (strictly guidance — freezes on pause, never auto-increments reps)
  useEffect(() => {
    if (isPaused || shouldReduceMotion) return;
    let frameId = 0;
    const startTs = performance.now();
    const intervalMs = Math.max(1200, beatIntervalSec * 1000);
    const animate = (now: number) => {
      setPulsePhase(((now - startTs) % intervalMs) / intervalMs);
      frameId = window.requestAnimationFrame(animate);
    };
    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [beatIntervalSec, isPaused, shouldReduceMotion]);

  useEffect(() => {
    if (lastRepTapMs <= 0) return;
    setTapFlash(true);
    const timer = window.setTimeout(() => setTapFlash(false), 200);
    return () => window.clearTimeout(timer);
  }, [lastRepTapMs]);

  const rippleScale = shouldReduceMotion ? 0.94 : 0.72 + pulsePhase * 0.28;
  const rippleOpacity = shouldReduceMotion || isPaused ? 0 : Math.max(0, (1 - pulsePhase) * 0.42);

  return (
    <div
      data-runner-circle-visual="beat_pulse"
      className="relative w-full h-full bg-[#F4F3F8] flex items-center justify-center overflow-hidden"
    >
      <div
        style={{
          transform: tapFlash && !shouldReduceMotion ? 'scale(1.03)' : 'scale(1)',
          transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="w-full h-full flex items-center justify-center"
      >
        <CircularMovementMedia
          movement={movement}
          isPaused={isPaused}
          shouldReduceMotion={shouldReduceMotion}
        />
      </div>

      {/* Concentric rhythmic tempo ring overlaid gently over the stage */}
      <div
        aria-hidden="true"
        style={{
          width: '86%',
          height: '86%',
          transform: `scale(${rippleScale.toFixed(4)})`,
          opacity: rippleOpacity,
        }}
        className="absolute rounded-full border-[2.5px] border-[#5E5BAE] pointer-events-none"
      />
    </div>
  );
};

interface CircularPocketAmbientStageProps {
  step: PlanActivityStep;
  isPaused: boolean;
}

const CircularPocketAmbientStage: React.FC<CircularPocketAmbientStageProps> = ({
  step,
  isPaused,
}) => {
  const iconKind = inferActivityStepIconKind(step);

  const renderIcon = () => {
    if (iconKind === 'walk') {
      return <Footprints className="w-[36px] h-[36px] stroke-[1.9]" aria-hidden="true" />;
    }
    if (iconKind === 'cycle') {
      return <Bike className="w-[36px] h-[36px] stroke-[1.9]" aria-hidden="true" />;
    }
    return <Activity className="w-[36px] h-[36px] stroke-[1.9]" aria-hidden="true" />;
  };

  return (
    <div
      data-runner-circle-visual="pocket_ambient"
      className="w-full h-full bg-[radial-gradient(circle_at_50%_42%,#FAF9FE_0%,#EFEDF7_100%)] flex flex-col items-center justify-center text-center px-8"
    >
      <div className="w-[74px] h-[74px] rounded-full bg-white shadow-[0_8px_22px_rgba(94,91,174,0.14)] border border-[#5E5BAE]/[0.10] flex items-center justify-center text-[#5E5BAE] shrink-0">
        {renderIcon()}
      </div>

      <p
        data-runner-pocket-cue="true"
        className="mt-4 text-[14.5px] leading-[21px] font-medium text-[#3B374B] max-w-[210px] break-words m-0"
      >
        {isPaused ? 'Paused — resume whenever you’re ready.' : step.instruction}
      </p>
    </div>
  );
};

/* ============================================================================
   Main Full-Screen Exercise Session Runner (IMG_7556 Unified Layout)
   ============================================================================ */

export const ExerciseSessionRunner: React.FC<ExerciseSessionRunnerProps> = ({
  cardId,
  logicalTaskId,
  planId,
  planTitle,
  activities,
  viewportWidth = 393,
  viewportHeight,
  shouldReduceMotion,
  onPersistSession,
  onClose,
}) => {
  const sessionIdRef = useRef<string>(createPracticeSessionId(logicalTaskId));
  const startedAtRef = useRef<string>(new Date().toISOString());

  const [steps, setSteps] = useState<StepRuntimeState[]>(() => buildInitialRuntimeSteps(activities));
  const stepsRef = useRef<StepRuntimeState[]>(steps);
  stepsRef.current = steps;

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const currentIndexRef = useRef<number>(0);
  currentIndexRef.current = currentIndex;

  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState<boolean>(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState<boolean>(false);
  const [infoMovement, setInfoMovement] = useState<MovementDetailEntry | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [phase, setPhase] = useState<'active' | 'save_error'>('active');
  const [pendingFailedRecord, setPendingFailedRecord] = useState<PracticeSessionRecord | null>(null);
  const [lastRepTapMs, setLastRepTapMs] = useState<number>(0);

  const switchedFeedbackFiredRef = useRef<Set<number>>(new Set());
  const isFinalizingRef = useRef<boolean>(false);
  const lastTickRef = useRef<number | null>(null);

  const isCompactViewport = viewportHeight < 700;
  const activeRuntime = steps[currentIndex];
  const isEffectivelyPaused =
    isPaused || isExitConfirmOpen || infoMovement !== null;

  const activeMovementDetail = useMemo(
    () => (activeRuntime ? getMovementDetailForStep(activeRuntime.step) : null),
    [activeRuntime]
  );

  // Circle diameter: ~86% of screen width, max 340px; dynamically shrinks on short screens so
  // movement name, 48px metric, +1 rep slot, and bottom 3 controls stay 100% visible without clipping.
  const circleDiameter = useMemo(() => {
    const widthTarget = Math.min(340, Math.round(viewportWidth * 0.86));
    const reservedVerticalChrome = isCompactViewport ? 384 : 408;
    const heightTarget = Math.max(196, Math.round(viewportHeight - reservedVerticalChrome));
    return Math.max(196, Math.min(widthTarget, heightTarget));
  }, [viewportWidth, viewportHeight, isCompactViewport]);

  const buildRecordSnapshot = useCallback(
    (
      finalSteps: StepRuntimeState[],
      endedEarly: boolean
    ): PracticeSessionRecord => {
      const stepRecords: ActivityStepPracticeRecord[] = finalSteps.map((rt) => {
        const bestElapsedMs = Math.max(rt.activeElapsedMs, rt.maxRecordedElapsedMs);
        const bestReps = Math.max(rt.confirmedReps, rt.maxRecordedReps);
        const effectiveStatus = rt.everCompleted ? 'completed' : rt.status;
        const guidedSeconds =
          rt.mode === 'timer'
            ? effectiveStatus === 'completed'
              ? Math.max(rt.plannedSeconds + rt.extendedSeconds, Math.floor(bestElapsedMs / 1000))
              : Math.floor(bestElapsedMs / 1000)
            : Math.floor(bestElapsedMs / 1000);

        return {
          stepId: rt.step.id,
          stepName: rt.step.name,
          mode: rt.mode,
          guidance: rt.guidance,
          plannedSeconds: rt.plannedSeconds,
          plannedReps: rt.plannedReps,
          guidedSeconds,
          confirmedReps: bestReps,
          extendedSeconds: rt.extendedSeconds,
          status: effectiveStatus,
        };
      });

      const allTargetsReached =
        !endedEarly &&
        stepRecords.length > 0 &&
        stepRecords.every((s) => s.status === 'completed');

      const totalGuidedSeconds = stepRecords.reduce((acc, s) => acc + s.guidedSeconds, 0);
      const totalConfirmedReps = stepRecords.reduce((acc, s) => acc + s.confirmedReps, 0);

      const outcome: PracticeSessionRecord['outcome'] = allTargetsReached
        ? 'completed'
        : endedEarly
        ? 'ended_early'
        : 'partial_skipped';

      const now = new Date();
      return {
        sessionId: sessionIdRef.current,
        cardId,
        logicalTaskId,
        planId,
        planTitle,
        dateKey: toLocalDateKey(now),
        startedAt: startedAtRef.current,
        endedAt: now.toISOString(),
        outcome,
        allTargetsReached,
        totalGuidedSeconds,
        totalConfirmedReps,
        steps: stepRecords,
      };
    },
    [cardId, logicalTaskId, planId, planTitle]
  );

  const finalizeAndPersist = useCallback(
    (finalSteps: StepRuntimeState[], endedEarly: boolean) => {
      if (isFinalizingRef.current) return;
      isFinalizingRef.current = true;

      const record = buildRecordSnapshot(finalSteps, endedEarly);
      const hadPractice = hasPracticeActivityRecorded(record);

      // If user exited immediately with zero progress/skips, close cleanly without saving noise
      if (endedEarly && !hadPractice) {
        onClose({ saved: false, allTargetsReached: false, hadPractice: false });
        return;
      }

      const saved = onPersistSession(record);
      if (saved) {
        if (record.allTargetsReached) {
          triggerDeviceFeedback(soundEnabled, { vibrateMs: [40, 60, 40] });
        }
        onClose({
          saved: true,
          allTargetsReached: record.allTargetsReached,
          hadPractice,
        });
      } else {
        setPendingFailedRecord(record);
        setPhase('save_error');
      }
    },
    [buildRecordSnapshot, onClose, onPersistSession, soundEnabled]
  );

  const advanceToNextOrFinish = useCallback(
    (updatedSteps: StepRuntimeState[], completedIdx: number) => {
      setIsMoreMenuOpen(false);
      const nextIdx = completedIdx + 1;
      if (nextIdx < updatedSteps.length) {
        stepsRef.current = updatedSteps;
        setSteps(updatedSteps);
        setCurrentIndex(nextIdx);
        setIsPaused(false);
        lastTickRef.current = Date.now();

        const nextRuntime = updatedSteps[nextIdx];
        triggerDeviceFeedback(soundEnabled, {
          vibrateMs: 35,
          speak:
            nextRuntime.guidance === 'pocket_ambient' || updatedSteps[completedIdx].guidance === 'pocket_ambient'
              ? `Next: ${nextRuntime.step.name}`
              : undefined,
        });
      } else {
        stepsRef.current = updatedSteps;
        setSteps(updatedSteps);
        finalizeAndPersist(updatedSteps, false);
      }
    },
    [finalizeAndPersist, soundEnabled]
  );

  // Active clock loop: strictly pauses during Pause, Info detail, Exit Confirm, and Save Error
  useEffect(() => {
    if (phase !== 'active' || isEffectivelyPaused) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = Date.now();
    const intervalId = window.setInterval(() => {
      if (isFinalizingRef.current) return;
      const now = Date.now();
      const prevTick = lastTickRef.current ?? now;
      lastTickRef.current = now;
      const deltaMs = Math.max(0, Math.min(1000, now - prevTick));

      const idx = currentIndexRef.current;
      const currentList = stepsRef.current;
      const currentRt = currentList[idx];
      if (!currentRt) return;

      const nextElapsedMs = currentRt.activeElapsedMs + deltaMs;
      const targetSeconds = currentRt.plannedSeconds + currentRt.extendedSeconds;

      // Bilateral pose_loop midpoint cue ("Switch sides") while timer keeps running
      if (
        currentRt.mode === 'timer' &&
        currentRt.step.switchSides &&
        !switchedFeedbackFiredRef.current.has(idx) &&
        nextElapsedMs >= (targetSeconds * 1000) / 2
      ) {
        switchedFeedbackFiredRef.current.add(idx);
        triggerDeviceFeedback(soundEnabled, { vibrateMs: 30, speak: 'Switch sides' });
      }

      if (currentRt.mode === 'timer' && nextElapsedMs >= targetSeconds * 1000) {
        const finalMs = targetSeconds * 1000;
        const nextSteps = currentList.map((item, i) =>
          i === idx
            ? {
                ...item,
                activeElapsedMs: finalMs,
                maxRecordedElapsedMs: Math.max(item.maxRecordedElapsedMs, finalMs),
                everCompleted: true,
                status: 'completed' as const,
              }
            : item
        );
        advanceToNextOrFinish(nextSteps, idx);
        return;
      }

      const nextSteps = currentList.map((item, i) =>
        i === idx
          ? {
              ...item,
              activeElapsedMs: nextElapsedMs,
              maxRecordedElapsedMs: Math.max(item.maxRecordedElapsedMs, nextElapsedMs),
              status: item.status === 'not_started' || item.status === 'skipped' ? ('partial' as const) : item.status,
            }
          : item
      );
      stepsRef.current = nextSteps;
      setSteps(nextSteps);
    }, 200);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [phase, isEffectivelyPaused, advanceToNextOrFinish, soundEnabled]);

  // Actions
  const handleTogglePause = useCallback(() => {
    setIsMoreMenuOpen(false);
    const idx = currentIndexRef.current;
    const currentRt = stepsRef.current[idx];
    if (!currentRt) {
      setIsPaused((prev) => !prev);
      return;
    }

    // If resuming a step that already hit its target (e.g., user went back via Previous to re-practice),
    // start a fresh visual pass while keeping maxRecordedElapsedMs / maxRecordedReps / everCompleted preserved.
    if (isPaused) {
      const targetMs = (currentRt.plannedSeconds + currentRt.extendedSeconds) * 1000;
      const timerAtEnd = currentRt.mode === 'timer' && currentRt.activeElapsedMs >= targetMs;
      const repsAtEnd =
        currentRt.mode === 'reps' &&
        currentRt.plannedReps !== null &&
        currentRt.confirmedReps >= currentRt.plannedReps;

      if (timerAtEnd || repsAtEnd) {
        const nextSteps = stepsRef.current.map((item, i) =>
          i === idx
            ? {
                ...item,
                activeElapsedMs: timerAtEnd ? 0 : item.activeElapsedMs,
                confirmedReps: repsAtEnd ? 0 : item.confirmedReps,
              }
            : item
        );
        stepsRef.current = nextSteps;
        setSteps(nextSteps);
      }
      setIsPaused(false);
    } else {
      setIsPaused(true);
    }
  }, [isPaused]);

  const handleAddRep = useCallback(() => {
    if (phase !== 'active' || isExitConfirmOpen || infoMovement !== null) return;
    setIsMoreMenuOpen(false);
    const idx = currentIndexRef.current;
    const currentList = stepsRef.current;
    const currentRt = currentList[idx];
    if (!currentRt || currentRt.mode !== 'reps') return;

    const target = currentRt.plannedReps ?? 1;
    // If paused on a completed rep step (e.g. via Previous), restart pass from 1 while preserving maxRecordedReps
    const baseReps = currentRt.confirmedReps >= target ? 0 : currentRt.confirmedReps;
    const nextReps = Math.min(target, baseReps + 1);
    setLastRepTapMs(performance.now());
    setIsPaused(false);
    triggerDeviceFeedback(soundEnabled, { vibrateMs: 18 });

    if (nextReps >= target) {
      const nextSteps = currentList.map((item, i) =>
        i === idx
          ? {
              ...item,
              confirmedReps: nextReps,
              maxRecordedReps: Math.max(item.maxRecordedReps, nextReps),
              everCompleted: true,
              status: 'completed' as const,
            }
          : item
      );
      advanceToNextOrFinish(nextSteps, idx);
    } else {
      const nextSteps = currentList.map((item, i) =>
        i === idx
          ? {
              ...item,
              confirmedReps: nextReps,
              maxRecordedReps: Math.max(item.maxRecordedReps, nextReps),
              status: item.everCompleted ? ('completed' as const) : ('partial' as const),
            }
          : item
      );
      stepsRef.current = nextSteps;
      setSteps(nextSteps);
    }
  }, [advanceToNextOrFinish, infoMovement, isExitConfirmOpen, phase, soundEnabled]);

  const handleExtendOneMinute = useCallback(() => {
    if (phase !== 'active' || isExitConfirmOpen || infoMovement !== null) return;
    const idx = currentIndexRef.current;
    const currentList = stepsRef.current;
    const currentRt = currentList[idx];
    if (!currentRt || currentRt.mode !== 'timer') return;

    const nextSteps = currentList.map((item, i) =>
      i === idx
        ? {
            ...item,
            extendedSeconds: item.extendedSeconds + 60,
          }
        : item
    );
    stepsRef.current = nextSteps;
    setSteps(nextSteps);
    setIsMoreMenuOpen(false);
  }, [infoMovement, isExitConfirmOpen, phase]);

  const handlePreviousStep = useCallback(() => {
    if (phase !== 'active' || isExitConfirmOpen || infoMovement !== null) return;
    setIsMoreMenuOpen(false);
    const idx = currentIndexRef.current;
    if (idx <= 0) return;

    const prevIdx = idx - 1;
    const prevStep = stepsRef.current[prevIdx];
    setCurrentIndex(prevIdx);
    // If previous step already reached its target, pause on arrival so user can review or tap Play to re-practice
    const prevTargetMs = (prevStep.plannedSeconds + prevStep.extendedSeconds) * 1000;
    const prevAtTarget =
      (prevStep.mode === 'timer' && prevStep.activeElapsedMs >= prevTargetMs) ||
      (prevStep.mode === 'reps' &&
        prevStep.plannedReps !== null &&
        prevStep.confirmedReps >= prevStep.plannedReps);
    setIsPaused(prevAtTarget);
    lastTickRef.current = Date.now();
  }, [infoMovement, isExitConfirmOpen, phase]);

  const handleNextStep = useCallback(() => {
    if (phase !== 'active' || isExitConfirmOpen || infoMovement !== null) return;
    setIsMoreMenuOpen(false);
    const idx = currentIndexRef.current;
    const currentList = stepsRef.current;
    const currentRt = currentList[idx];
    if (!currentRt) return;

    // If current item has not reached its target, mark it as skipped; preserve completed status if already completed.
    const nextSteps = currentList.map((item, i) => {
      if (i !== idx) return item;
      if (item.everCompleted || item.status === 'completed') {
        return { ...item, status: 'completed' as const };
      }
      return { ...item, status: 'skipped' as const };
    });
    advanceToNextOrFinish(nextSteps, idx);
  }, [advanceToNextOrFinish, infoMovement, isExitConfirmOpen, phase]);

  const handleOpenInfo = useCallback(() => {
    if (!activeMovementDetail) return;
    setIsMoreMenuOpen(false);
    // Pause immediately; stays paused on close so user chooses when to resume from exact progress
    setIsPaused(true);
    setInfoMovement(activeMovementDetail);
  }, [activeMovementDetail]);

  const handleCloseInfo = useCallback(() => {
    setInfoMovement(null);
  }, []);

  const handleConfirmEndSession = useCallback(() => {
    setIsExitConfirmOpen(false);
    const currentList = stepsRef.current.map((item, idx) => {
      if (idx === currentIndexRef.current && item.status === 'not_started') {
        const hasAnyActiveProgress =
          Math.max(item.confirmedReps, item.maxRecordedReps) > 0 ||
          Math.floor(Math.max(item.activeElapsedMs, item.maxRecordedElapsedMs) / 1000) > 0;
        return hasAnyActiveProgress ? { ...item, status: 'partial' as const } : item;
      }
      return item;
    });
    finalizeAndPersist(currentList, true);
  }, [finalizeAndPersist]);

  const handleRetrySave = useCallback(() => {
    if (!pendingFailedRecord) return;
    const ok = onPersistSession(pendingFailedRecord);
    if (ok) {
      onClose({
        saved: true,
        allTargetsReached: pendingFailedRecord.allTargetsReached,
        hadPractice: hasPracticeActivityRecorded(pendingFailedRecord),
      });
    }
  }, [onClose, onPersistSession, pendingFailedRecord]);

  // Escape closes Info -> More menu -> toggles Exit Confirm
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (infoMovement !== null) return; // MovementDetailSheet handles its own Escape
      e.preventDefault();
      if (isMoreMenuOpen) {
        setIsMoreMenuOpen(false);
        return;
      }
      if (phase === 'save_error') return;
      setIsExitConfirmOpen((prev) => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, infoMovement, isMoreMenuOpen]);

  // Derived metrics for current active step
  const activeTotalSeconds = activeRuntime
    ? activeRuntime.plannedSeconds + activeRuntime.extendedSeconds
    : 0;
  const activeElapsedSeconds = activeRuntime
    ? Math.floor(activeRuntime.activeElapsedMs / 1000)
    : 0;
  const remainingSeconds = Math.max(0, activeTotalSeconds - activeElapsedSeconds);
  const currentStepProgress = useMemo(() => {
    if (!activeRuntime) return 0;
    if (activeRuntime.mode === 'reps') {
      const target = activeRuntime.plannedReps ?? 1;
      return Math.max(0, Math.min(1, activeRuntime.confirmedReps / target));
    }
    if (activeTotalSeconds <= 0) return 0;
    return Math.max(0, Math.min(1, activeRuntime.activeElapsedMs / (activeTotalSeconds * 1000)));
  }, [activeRuntime, activeTotalSeconds]);

  const isSecondSide = Boolean(
    activeRuntime?.step.switchSides &&
      activeRuntime.mode === 'timer' &&
      activeTotalSeconds > 0 &&
      activeRuntime.activeElapsedMs >= (activeTotalSeconds * 1000) / 2
  );

  // Outer progress ring SVG math
  const ringViewBox = 340;
  const ringStroke = 11;
  const ringRadius = 158;
  const ringCircumference = 2 * Math.PI * ringRadius;
  // Keep a small rounded cap visible at 12 o'clock when progress is 0 (matching IMG_7556)
  const visibleProgress = currentStepProgress > 0 ? Math.max(0.015, currentStepProgress) : 0.015;
  const ringDashOffset = ringCircumference * (1 - visibleProgress);

  const failedSummaryText = useMemo(() => {
    if (!pendingFailedRecord) return '';
    const completedCount = pendingFailedRecord.steps.filter((s) => s.status === 'completed').length;
    const parts: string[] = [
      `${completedCount} of ${pendingFailedRecord.steps.length} activities`,
    ];
    if (pendingFailedRecord.totalGuidedSeconds > 0) {
      parts.push(`${formatStepDuration(pendingFailedRecord.totalGuidedSeconds)} guided`);
    }
    if (pendingFailedRecord.totalConfirmedReps > 0) {
      parts.push(`${pendingFailedRecord.totalConfirmedReps} reps`);
    }
    return parts.join(' · ');
  }, [pendingFailedRecord]);

  return (
    <motion.div
      id="today-exercise-runner-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${planTitle} practice session`}
      data-runner-phase={phase}
      data-runner-session-id={sessionIdRef.current}
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
      transition={
        shouldReduceMotion
          ? { duration: 0.08 }
          : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
      }
      className="absolute inset-0 z-[80] flex flex-col overflow-hidden bg-white text-[#1C1C1E] select-none"
    >
      {/* 1. Top Bar: Close (left) · Step Counter "1 of N" (center) · Overflow Menu "…" (right) */}
      <header
        className={`relative z-20 shrink-0 px-3 border-b border-black/[0.06] bg-white ${
          isCompactViewport ? 'pt-[36px] pb-[6px]' : 'pt-[38px] pb-[8px]'
        }`}
      >
        <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] items-center">
          <button
            type="button"
            data-runner-action="close"
            onClick={() => {
              setIsMoreMenuOpen(false);
              if (phase === 'save_error') {
                onClose({ saved: false, allTargetsReached: false, hadPractice: true });
                return;
              }
              setIsExitConfirmOpen(true);
            }}
            aria-label="Close session"
            className="w-[44px] h-[44px] rounded-full flex items-center justify-center text-[#9E9AA8] hover:text-[#1C1C1E] active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
          >
            <X className="w-[22px] h-[22px] stroke-[2.2]" aria-hidden="true" />
          </button>

          <div className="min-w-0 text-center">
            <span
              data-runner-step-counter="true"
              className="text-[17px] leading-[22px] font-semibold tracking-[-0.015em] text-[#1C1C1E] tabular-nums"
            >
              {Math.min(currentIndex + 1, steps.length)} of {steps.length}
            </span>
          </div>

          <div className="relative flex justify-end">
            <button
              type="button"
              data-runner-action="more-menu"
              aria-label="More options"
              aria-expanded={isMoreMenuOpen}
              aria-haspopup="menu"
              onClick={() => setIsMoreMenuOpen((prev) => !prev)}
              className="w-[44px] h-[44px] rounded-full flex items-center justify-center text-[#9E9AA8] hover:text-[#1C1C1E] active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
            >
              <MoreHorizontal className="w-[22px] h-[22px] stroke-[2.2]" aria-hidden="true" />
            </button>

            {/* Overflow Menu Popover ("Add 1 min", "Voice & haptic cues") */}
            <AnimatePresence>
              {isMoreMenuOpen && phase === 'active' && activeRuntime && (
                <>
                  <div
                    onClick={() => setIsMoreMenuOpen(false)}
                    className="fixed inset-0 z-10"
                    aria-hidden="true"
                  />
                  <motion.div
                    role="menu"
                    data-runner-more-menu="true"
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
                    animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.96 }}
                    transition={{ duration: shouldReduceMotion ? 0.05 : 0.16, ease: 'easeOut' }}
                    className="absolute right-1 top-[46px] z-20 min-w-[204px] rounded-[16px] bg-white border border-black/[0.07] shadow-[0_12px_32px_rgba(24,22,42,0.14)] py-1.5 overflow-hidden"
                  >
                    {activeRuntime.mode === 'timer' && (
                      <button
                        type="button"
                        role="menuitem"
                        data-runner-action="extend-minute"
                        onClick={handleExtendOneMinute}
                        className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-3 text-left text-[14.5px] leading-[20px] font-medium text-[#1C1C1E] hover:bg-[#F5F4FA] active:bg-[#ECEAF6] transition-colors cursor-pointer"
                      >
                        <span>Add 1 min</span>
                        <Plus className="w-[16px] h-[16px] text-[#5E5BAE] stroke-[2.2]" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      data-runner-action="toggle-sound"
                      onClick={() => {
                        setSoundEnabled((prev) => !prev);
                        setIsMoreMenuOpen(false);
                      }}
                      className="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-3 text-left text-[14.5px] leading-[20px] font-medium text-[#1C1C1E] hover:bg-[#F5F4FA] active:bg-[#ECEAF6] transition-colors cursor-pointer"
                    >
                      <span>{soundEnabled ? 'Mute voice cues' : 'Enable voice cues'}</span>
                      {soundEnabled ? (
                        <Volume2 className="w-[16px] h-[16px] text-[#5E5BAE] stroke-[2.1]" aria-hidden="true" />
                      ) : (
                        <VolumeX className="w-[16px] h-[16px] text-[#8A859C] stroke-[2.1]" aria-hidden="true" />
                      )}
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Main Content Body: Active Focus OR Save Failure Retry State */}
      {phase === 'save_error' ? (
        <div
          data-runner-save-error="true"
          className="flex-1 min-h-0 flex flex-col justify-between px-6 pt-8 pb-[calc(24px+env(safe-area-inset-bottom,0px))]"
        >
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-[310px] mx-auto">
            <div className="w-16 h-16 rounded-full bg-[#EFEBF9] flex items-center justify-center text-[#5E5BAE] mb-5">
              <AlertCircle className="w-8 h-8 stroke-[2]" />
            </div>
            <h3 className="text-[22px] leading-[28px] font-semibold tracking-[-0.02em] text-[#1C1C1E]">
              Couldn’t save your practice
            </h3>
            <p className="mt-2.5 text-[14.5px] leading-[21px] text-[#5E5A69]">
              Your session progress is still ready. Tap Retry to save the same session without double-counting.
            </p>
            {failedSummaryText && (
              <p className="mt-4 text-[13px] leading-[18px] font-medium text-[#5E5BAE] tabular-nums">
                {failedSummaryText}
              </p>
            )}
          </div>

          <div className="shrink-0 w-full flex flex-col gap-2.5">
            <button
              type="button"
              data-runner-action="retry-save"
              onClick={handleRetrySave}
              className="w-full h-[52px] min-h-[52px] rounded-[16px] bg-[#5E5BAE] hover:bg-[#504D9D] active:scale-[0.985] text-white text-[16px] font-semibold shadow-[0_6px_18px_rgba(94,91,174,0.22)] transition-all flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
            >
              <RefreshCw className="w-[18px] h-[18px] stroke-[2.2]" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              data-runner-action="dismiss-failed"
              onClick={() =>
                onClose({ saved: false, allTargetsReached: false, hadPractice: true })
              }
              className="w-full h-[44px] min-h-[44px] rounded-[14px] bg-[#F2F1F7] hover:bg-[#E7E5F2] active:scale-[0.985] text-[#5E5A69] text-[14px] font-semibold transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
            >
              Close
            </button>
          </div>
        </div>
      ) : activeRuntime && activeMovementDetail ? (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-between px-4 pt-3 pb-[calc(24px+env(safe-area-inset-bottom,0px))]">
          {/* 2. Large Circular Guidance Area (86% width, max 340px, outer progress ring + inner visual) */}
          <div className="flex-1 min-h-0 w-full flex items-center justify-center">
            <div
              data-runner-guidance={activeRuntime.guidance}
              data-runner-circle-stage="true"
              style={{
                width: `${circleDiameter}px`,
                height: `${circleDiameter}px`,
              }}
              className="relative flex items-center justify-center shrink-0"
            >
              {/* Outer Progress Ring SVG */}
              <svg
                viewBox={`0 0 ${ringViewBox} ${ringViewBox}`}
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(currentStepProgress * 100)}
                aria-label={`${activeRuntime.step.name} progress`}
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
              >
                <circle
                  cx={ringViewBox / 2}
                  cy={ringViewBox / 2}
                  r={ringRadius}
                  fill="none"
                  stroke="#E9E7F0"
                  strokeWidth={ringStroke}
                />
                <circle
                  cx={ringViewBox / 2}
                  cy={ringViewBox / 2}
                  r={ringRadius}
                  fill="none"
                  stroke="#5E5BAE"
                  strokeWidth={ringStroke}
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  style={{
                    transition:
                      isEffectivelyPaused || shouldReduceMotion
                        ? 'none'
                        : 'stroke-dashoffset 210ms linear',
                  }}
                />
              </svg>

              {/* Inner Circular Visual Stage (with clean white ring separation gap matching IMG_7556) */}
              <div className="absolute inset-[6.5%] rounded-full overflow-hidden bg-[#F4F3F8]">
                {activeRuntime.guidance === 'rhythm_orb' && (
                  <CircularBreathStage
                    activeElapsedMs={activeRuntime.activeElapsedMs}
                    inhaleSec={activeRuntime.step.breathCycleSeconds?.inhale ?? 4}
                    exhaleSec={activeRuntime.step.breathCycleSeconds?.exhale ?? 6}
                    isPaused={isEffectivelyPaused}
                    shouldReduceMotion={shouldReduceMotion}
                  />
                )}

                {activeRuntime.guidance === 'pose_loop' && (
                  <CircularPoseStage
                    movement={activeMovementDetail}
                    isSecondSide={isSecondSide}
                    switchSidesEnabled={Boolean(activeRuntime.step.switchSides)}
                    isPaused={isEffectivelyPaused}
                    shouldReduceMotion={shouldReduceMotion}
                  />
                )}

                {activeRuntime.guidance === 'beat_pulse' && (
                  <CircularBeatPulseStage
                    movement={activeMovementDetail}
                    beatIntervalSec={activeRuntime.step.beatIntervalSeconds ?? 2.6}
                    lastRepTapMs={lastRepTapMs}
                    isPaused={isEffectivelyPaused}
                    shouldReduceMotion={shouldReduceMotion}
                  />
                )}

                {activeRuntime.guidance === 'pocket_ambient' && (
                  <CircularPocketAmbientStage
                    step={activeRuntime.step}
                    isPaused={isEffectivelyPaused}
                  />
                )}
              </div>
            </div>
          </div>

          {/* 3. Movement Name (22/28, 600) + Info Icon Button */}
          <div className={`shrink-0 w-full flex items-center justify-center gap-1.5 px-4 ${isCompactViewport ? 'mt-2' : 'mt-3'}`}>
            <h2
              data-runner-step-name="true"
              className="text-[22px] leading-[28px] font-semibold tracking-[-0.02em] text-[#1C1C1E] text-center truncate max-w-[calc(100%-48px)] m-0"
            >
              {activeRuntime.step.name}
            </h2>
            <button
              type="button"
              data-runner-action="open-info"
              onClick={handleOpenInfo}
              aria-label={`View details for ${activeRuntime.step.name}`}
              className="w-[44px] h-[44px] -my-[8px] -mr-[8px] shrink-0 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
            >
              <span className="w-[26px] h-[26px] rounded-full bg-white border border-black/[0.06] shadow-[0_2px_8px_rgba(28,26,45,0.12)] flex items-center justify-center text-[13.5px] font-semibold text-[#8E8A9B]">
                i
              </span>
            </button>
          </div>

          {/* 4. Primary Metric (48px monospace tabular) + Stable "+1 rep" Slot */}
          <div
            data-runner-metric-slot="true"
            data-runner-mode={activeRuntime.mode}
            className={`shrink-0 w-full flex flex-col items-center justify-center ${
              isCompactViewport ? 'mt-2' : 'mt-4'
            }`}
          >
            {activeRuntime.mode === 'timer' ? (
              <div
                data-runner-metric-value="true"
                className="text-[48px] leading-[54px] font-semibold tracking-[-0.02em] tabular-nums text-[#555162]"
              >
                {formatStepDuration(remainingSeconds)}
              </div>
            ) : (
              <div
                data-runner-metric-value="true"
                className="flex items-baseline justify-center"
              >
                <span className="text-[48px] leading-[54px] font-semibold tracking-[-0.02em] tabular-nums text-[#555162]">
                  {activeRuntime.confirmedReps} / {activeRuntime.plannedReps ?? 8}
                </span>
                <span className="ml-2 text-[20px] leading-[26px] font-medium text-[#7D788C]">
                  reps
                </span>
              </div>
            )}

            {/* Fixed-height action sub-slot so switching timer <-> reps never shifts controls vertically */}
            <div className="h-[46px] mt-2 flex items-center justify-center">
              {activeRuntime.mode === 'reps' ? (
                <button
                  type="button"
                  data-runner-action="add-rep"
                  onClick={handleAddRep}
                  className="min-h-[42px] h-[42px] px-6 rounded-full bg-[#5E5BAE] hover:bg-[#504D9D] active:scale-[0.97] text-white text-[15px] leading-[20px] font-semibold shadow-[0_6px_16px_rgba(94,91,174,0.26)] transition-all flex items-center justify-center cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
                >
                  +1 rep
                </button>
              ) : isPaused ? (
                <span className="text-[13px] leading-[18px] font-medium text-[#8C879B]">
                  Paused
                </span>
              ) : null}
            </div>
          </div>

          {/* 5. Bottom Three Circular Transport Controls: Prev (56px) · Play/Pause (72px) · Next (56px) */}
          <div
            data-runner-controls="true"
            className={`shrink-0 w-full flex items-center justify-center gap-[26px] ${
              isCompactViewport ? 'mt-2' : 'mt-4'
            }`}
          >
            <button
              type="button"
              data-runner-action="prev"
              disabled={currentIndex === 0}
              onClick={handlePreviousStep}
              aria-label="Previous activity"
              className={`w-[56px] h-[56px] rounded-full bg-white border border-black/[0.04] shadow-[0_8px_24px_rgba(32,28,54,0.11)] flex items-center justify-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE] ${
                currentIndex === 0
                  ? 'text-[#C6C3D0] opacity-60 cursor-not-allowed'
                  : 'text-[#1C1C1E] hover:bg-[#FAFAFD] active:scale-95 cursor-pointer'
              }`}
            >
              <Rewind className="w-[22px] h-[22px] fill-current stroke-[1.8]" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-runner-action="toggle-pause"
              onClick={handleTogglePause}
              aria-label={isPaused ? 'Resume practice' : 'Pause practice'}
              className="w-[72px] h-[72px] rounded-full bg-white border border-black/[0.04] shadow-[0_10px_28px_rgba(32,28,54,0.14)] text-[#1C1C1E] hover:bg-[#FAFAFD] active:scale-95 transition-all flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
            >
              {isPaused ? (
                <Play className="w-[28px] h-[28px] fill-current ml-1" aria-hidden="true" />
              ) : (
                <Pause className="w-[26px] h-[26px] fill-current" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              data-runner-action="next"
              onClick={handleNextStep}
              aria-label={currentIndex + 1 < steps.length ? 'Next activity' : 'Finish routine'}
              className="w-[56px] h-[56px] rounded-full bg-white border border-black/[0.04] shadow-[0_8px_24px_rgba(32,28,54,0.11)] text-[#1C1C1E] hover:bg-[#FAFAFD] active:scale-95 transition-all flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
            >
              <FastForward className="w-[22px] h-[22px] fill-current stroke-[1.8]" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Info Movement Detail Sheet (pauses runner immediately, returns to exact paused progress on close) */}
      <AnimatePresence>
        {infoMovement && (
          <MovementDetailSheet
            key={infoMovement.movementId}
            movement={infoMovement}
            shouldReduceMotion={shouldReduceMotion}
            onClose={handleCloseInfo}
            zIndexClass="z-[95]"
          />
        )}
      </AnimatePresence>

      {/* Exit Confirmation Overlay Sheet */}
      <AnimatePresence>
        {isExitConfirmOpen && phase === 'active' && (
          <div
            data-runner-exit-dialog="true"
            className="absolute inset-0 z-30 flex flex-col justify-end"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0.05 : 0.18 }}
              onClick={() => setIsExitConfirmOpen(false)}
              className="absolute inset-0 bg-[#1C1A29]/28 backdrop-blur-[2px]"
            />
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { y: '100%' }}
              animate={shouldReduceMotion ? { opacity: 1 } : { y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { y: '100%' }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.06 }
                  : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
              }
              className="relative z-10 bg-white rounded-t-[28px] px-5 pt-5 pb-[calc(22px+env(safe-area-inset-bottom,0px))] shadow-[0_-14px_40px_rgba(28,28,45,0.16)]"
            >
              <div className="w-10 h-1 rounded-full bg-black/12 mx-auto mb-4" aria-hidden="true" />
              <h3 className="text-[19px] leading-[24px] font-semibold tracking-[-0.015em] text-[#1C1C1E]">
                End this session?
              </h3>
              <p className="mt-1.5 text-[14px] leading-[20px] text-[#5E5A69]">
                Any practice you’ve done so far will be saved, without marking this routine completed.
              </p>

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  data-runner-action="keep-going"
                  onClick={() => setIsExitConfirmOpen(false)}
                  className="w-full h-[52px] min-h-[52px] rounded-[16px] bg-[#5E5BAE] hover:bg-[#504D9D] active:scale-[0.985] text-white text-[15.5px] font-semibold transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
                >
                  Keep going
                </button>
                <button
                  type="button"
                  data-runner-action="end-session"
                  onClick={handleConfirmEndSession}
                  className="w-full h-[46px] min-h-[46px] rounded-[14px] bg-[#F2F2F7] hover:bg-[#E5E5EA] active:scale-[0.985] text-[#1C1C1E] text-[15px] font-semibold transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5E5BAE]"
                >
                  End session
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
