import React, { useEffect, useRef, useState } from 'react';
import { Bell, Check, ChevronLeft, Clock, Heart, Smartphone } from 'lucide-react';
import {
  PostGoalSetupState,
  PostGoalSetupStepId,
  ReminderFrequency,
  deriveDefaultReminderFromContext,
  formatTime12Hour,
  getNativeWidgetAddedStatus,
  isNativeNotificationBridgeAvailable,
  requestNativeNotificationPermission,
} from '../utils/postGoalSetupStore';
import {
  isHealthKitAvailable,
  requestAppleHealthAuthorization,
  saveAppleHealthConnected,
} from '../utils/appleHealthBridge';
import { RoutineAnchorOptionId } from '../utils/onboardingStore';

export interface WidgetPreviewCycleSnapshot {
  goalTitle: string;
  currentDayIndex: number;
  cycleLengthDays: number;
  completedSessions: number;
  targetSessions: number | null;
  thisWeekSessions: number;
}

interface PostGoalSetupFlowViewProps {
  setupState: PostGoalSetupState;
  initialStep: PostGoalSetupStepId;
  whenCue?: string | null;
  anchorIds?: RoutineAnchorOptionId[];
  widgetSnapshot: WidgetPreviewCycleSnapshot;
  previewProfileId?: string | null;
  shouldReduceMotion: boolean;
  onUpdateSetupState: (
    updater: (prev: PostGoalSetupState) => PostGoalSetupState
  ) => PostGoalSetupState;
  onAppleHealthConnectedChange?: (connected: boolean) => void;
  onFinishToPlan: () => void;
}

const STEP_INDEX: Record<PostGoalSetupStepId, number> = {
  reminder: 1,
  widget: 2,
  apple_health: 3,
};

function GenkiWidgetPreviewCard({
  snapshot,
}: {
  snapshot: WidgetPreviewCycleSnapshot;
}) {
  const cycleLength = Math.max(1, snapshot.cycleLengthDays || 14);
  const currentDay = Math.min(cycleLength, Math.max(1, snapshot.currentDayIndex || 1));
  const remainingDays = Math.max(0, cycleLength - currentDay);

  // Outer ring: cycle elapsed time (visible starting arc even on Day 1)
  const outerProgress = Math.min(1, Math.max(0.08, currentDay / cycleLength));
  // Inner ring: actual practice accumulation against target (if set) or 4-session/wk rhythm
  const innerDenominator =
    snapshot.targetSessions && snapshot.targetSessions > 0
      ? snapshot.targetSessions
      : 4;
  const innerNumerator =
    snapshot.targetSessions && snapshot.targetSessions > 0
      ? snapshot.completedSessions
      : snapshot.thisWeekSessions;
  const innerProgress =
    innerNumerator > 0
      ? Math.min(1, Math.max(0.1, innerNumerator / innerDenominator))
      : 0.05;

  const outerRadius = 46;
  const outerCircumference = 2 * Math.PI * outerRadius;
  const outerDashOffset = outerCircumference * (1 - outerProgress);

  const innerRadius = 33;
  const innerCircumference = 2 * Math.PI * innerRadius;
  const innerDashOffset = innerCircumference * (1 - innerProgress);

  const innerMetricLabel =
    snapshot.targetSessions && snapshot.targetSessions > 0
      ? `${snapshot.completedSessions} of ${snapshot.targetSessions} sessions`
      : snapshot.thisWeekSessions > 0
      ? `${snapshot.thisWeekSessions} this week`
      : `${snapshot.completedSessions} completed`;

  return (
    <div
      id="post-goal-widget-preview"
      data-testid="widget-preview-card"
      className="w-full rounded-[26px] bg-white border border-black/[0.06] shadow-[0_12px_30px_rgba(62,55,112,0.09)] p-4"
    >
      <div className="flex items-center gap-4">
        {/* Concentric Rings (Outer = Cycle time, Inner = Practice / Weekly rhythm) */}
        <div className="relative w-[112px] h-[112px] shrink-0 flex items-center justify-center">
          <svg
            width="112"
            height="112"
            viewBox="0 0 112 112"
            role="img"
            aria-label={`Genki widget preview: Day ${currentDay} of ${cycleLength}, ${remainingDays} days left, ${innerMetricLabel}`}
            className="w-[112px] h-[112px] -rotate-90"
          >
            {/* Outer ring track (Cycle time) */}
            <circle
              cx="56"
              cy="56"
              r={outerRadius}
              fill="none"
              stroke="#ECE8F8"
              strokeWidth="8"
            />
            {/* Outer ring progress */}
            <circle
              cx="56"
              cy="56"
              r={outerRadius}
              fill="none"
              stroke="#5E5BAE"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={outerCircumference}
              strokeDashoffset={outerDashOffset}
            />
            {/* Inner ring track (Practice accumulation / weekly rhythm) */}
            <circle
              cx="56"
              cy="56"
              r={innerRadius}
              fill="none"
              stroke="#E6F2EE"
              strokeWidth="7"
            />
            {/* Inner ring progress */}
            <circle
              cx="56"
              cy="56"
              r={innerRadius}
              fill="none"
              stroke="#3D9A8B"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={innerCircumference}
              strokeDashoffset={innerDashOffset}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span
              data-testid="widget-remaining-days"
              className="text-[20px] leading-[22px] font-bold tracking-[-0.02em] text-[#1C1C1E] tabular-nums"
            >
              {remainingDays}
            </span>
            <span className="text-[10px] leading-[12px] font-medium text-[#6C697A] mt-0.5">
              {remainingDays === 1 ? 'day left' : 'days left'}
            </span>
          </div>
        </div>

        {/* Right Side Widget Info */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
          <div>
            <p className="text-[11px] leading-[14px] font-semibold text-[#5E5BAE]">
              Genki
            </p>
            <p className="mt-0.5 text-[14.5px] leading-[19px] font-semibold text-[#1C1C1E] line-clamp-2">
              {snapshot.goalTitle}
            </p>
          </div>

          <div className="space-y-1.5 text-[12px] leading-[16px]">
            <div className="flex items-center gap-2 text-[#454155]">
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="shrink-0">
                <circle cx="5" cy="5" r="3.6" fill="none" stroke="#5E5BAE" strokeWidth="2.2" />
              </svg>
              <span className="truncate tabular-nums">
                Cycle · Day {currentDay} of {cycleLength}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[#454155]">
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="shrink-0">
                <circle cx="5" cy="5" r="3.6" fill="none" stroke="#3D9A8B" strokeWidth="2.2" />
              </svg>
              <span className="truncate tabular-nums">
                {snapshot.targetSessions ? 'Practice' : 'Rhythm'} · {innerMetricLabel}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WidgetGuideStepGraphic({ step }: { step: 1 | 2 | 3 }) {
  if (step === 1) {
    // Mini iOS Home Screen with long-press touch ripple on empty space
    return (
      <svg
        width="42"
        height="42"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="4" y="4" width="40" height="40" rx="12" fill="#F3F0FA" />
        <rect x="10" y="10" width="7" height="7" rx="2" fill="#D5CEE9" />
        <rect x="20.5" y="10" width="7" height="7" rx="2" fill="#D5CEE9" />
        <rect x="31" y="10" width="7" height="7" rx="2" fill="#D5CEE9" />
        <rect x="10" y="20.5" width="7" height="7" rx="2" fill="#D5CEE9" />
        <circle cx="29" cy="30" r="7.5" fill="#5E5BAE" fillOpacity="0.14" />
        <circle cx="29" cy="30" r="4.2" fill="#5E5BAE" />
      </svg>
    );
  }
  if (step === 2) {
    // Mini Edit / Add Widget button graphic
    return (
      <svg
        width="42"
        height="42"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="4" y="4" width="40" height="40" rx="12" fill="#F3F0FA" />
        <rect x="10" y="10" width="16" height="8" rx="4" fill="#5E5BAE" />
        <rect x="14" y="13.2" width="8" height="1.6" rx="0.8" fill="#FFFFFF" />
        <rect x="10" y="22" width="28" height="15" rx="5" fill="#FFFFFF" stroke="#DCD6EE" strokeWidth="1" />
        <circle cx="17.5" cy="29.5" r="3.5" fill="#5E5BAE" fillOpacity="0.16" />
        <path d="M17.5 27.6V31.4M15.6 29.5H19.4" stroke="#5E5BAE" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="23.5" y="28.7" width="10.5" height="1.8" rx="0.9" fill="#5E5BAE" />
      </svg>
    );
  }
  // Step 3: Search Genki + Concentric Ring Widget preview
  return (
    <svg
      width="42"
      height="42"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="4" y="4" width="40" height="40" rx="12" fill="#F3F0FA" />
      <rect x="10" y="9" width="28" height="7" rx="3.5" fill="#FFFFFF" stroke="#DCD6EE" strokeWidth="1" />
      <circle cx="14" cy="12.5" r="1.6" stroke="#87809B" strokeWidth="1.2" />
      <rect x="17.5" y="11.7" width="11" height="1.6" rx="0.8" fill="#5E5BAE" />
      <rect x="10" y="20" width="28" height="18" rx="6" fill="#FFFFFF" stroke="#DCD6EE" strokeWidth="1" />
      <circle cx="19" cy="29" r="5" stroke="#5E5BAE" strokeWidth="2" />
      <circle cx="19" cy="29" r="2.7" stroke="#3D9A8B" strokeWidth="1.8" />
      <rect x="27" y="26.5" width="7" height="1.8" rx="0.9" fill="#5E5BAE" />
      <rect x="27" y="30" width="5" height="1.6" rx="0.8" fill="#A8A1BE" />
    </svg>
  );
}

export const PostGoalSetupFlowView: React.FC<PostGoalSetupFlowViewProps> = ({
  setupState,
  initialStep,
  whenCue,
  anchorIds,
  widgetSnapshot,
  previewProfileId,
  shouldReduceMotion,
  onUpdateSetupState,
  onAppleHealthConnectedChange,
  onFinishToPlan,
}) => {
  const [step, setStep] = useState<PostGoalSetupStepId>(initialStep);
  const reminderDefaults = deriveDefaultReminderFromContext(whenCue, anchorIds);

  const [reminderTime24, setReminderTime24] = useState<string>(
    setupState.reminder.status !== 'pending'
      ? setupState.reminder.time24
      : reminderDefaults.time24
  );
  const [reminderFrequency, setReminderFrequency] = useState<ReminderFrequency>(
    setupState.reminder.status !== 'pending'
      ? setupState.reminder.frequency
      : reminderDefaults.frequency
  );
  const [isRequestingReminder, setIsRequestingReminder] = useState(false);
  const [showSimulatedNotifDialog, setShowSimulatedNotifDialog] = useState(false);

  const [isWidgetGuideExpanded, setIsWidgetGuideExpanded] = useState(false);

  const [isConnectingHealth, setIsConnectingHealth] = useState(false);
  const [showSimulatedHealthDialog, setShowSimulatedHealthDialog] = useState(false);

  const scrollMainRef = useRef<HTMLElement | null>(null);
  const guideSectionRef = useRef<HTMLDivElement | null>(null);
  const timeInputRef = useRef<HTMLInputElement | null>(null);

  const hasNativeNotifications = isNativeNotificationBridgeAvailable();
  const hasNativeHealthKit = isHealthKitAvailable();

  useEffect(() => {
    scrollMainRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [step]);

  // -------------------------------------------------------------------------
  // Step 1: Daily Reminder handlers
  // -------------------------------------------------------------------------
  const commitReminderAndAdvance = (
    status: 'enabled' | 'denied' | 'skipped',
    simulatedInWebPreview: boolean
  ) => {
    const nowIso = new Date().toISOString();
    onUpdateSetupState((prev) => ({
      ...prev,
      startedAt: prev.startedAt ?? nowIso,
      reminder: {
        status,
        time24: reminderTime24,
        frequency: reminderFrequency,
        simulatedInWebPreview,
        updatedAt: nowIso,
      },
      updatedAt: nowIso,
    }));
    setShowSimulatedNotifDialog(false);
    setStep('widget');
  };

  const handleEnableReminderClick = async () => {
    if (isRequestingReminder) return;
    if (!hasNativeNotifications) {
      // Web preview: open clearly labeled simulated iOS permission prompt so Allow & Deny are both testable
      setShowSimulatedNotifDialog(true);
      return;
    }

    setIsRequestingReminder(true);
    try {
      const res = await requestNativeNotificationPermission({
        time24: reminderTime24,
        frequency: reminderFrequency,
      });
      commitReminderAndAdvance(res.granted ? 'enabled' : 'denied', false);
    } finally {
      setIsRequestingReminder(false);
    }
  };

  const handleSkipReminder = () => {
    commitReminderAndAdvance('skipped', !hasNativeNotifications);
  };

  // -------------------------------------------------------------------------
  // Step 2: Widget Guide handlers
  // -------------------------------------------------------------------------
  const handleExpandWidgetGuide = () => {
    setIsWidgetGuideExpanded(true);
    window.requestAnimationFrame(() => {
      guideSectionRef.current?.scrollIntoView({
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    });
  };

  const commitWidgetAndAdvance = (status: 'guide_done' | 'maybe_later') => {
    const nowIso = new Date().toISOString();
    // Installation state ONLY comes from native iOS widget confirmation, never inferred from clicking Done
    const nativeConfirmed = getNativeWidgetAddedStatus();
    onUpdateSetupState((prev) => ({
      ...prev,
      startedAt: prev.startedAt ?? nowIso,
      widget: {
        status,
        guideCompleted: status === 'guide_done',
        nativeAddedConfirmed: nativeConfirmed,
        updatedAt: nowIso,
      },
      updatedAt: nowIso,
    }));
    setStep('apple_health');
  };

  // -------------------------------------------------------------------------
  // Step 3: Apple Health handlers
  // -------------------------------------------------------------------------
  const commitAppleHealthAndFinish = (
    status: 'connected' | 'denied' | 'not_now',
    simulatedInWebPreview: boolean
  ) => {
    const nowIso = new Date().toISOString();
    onUpdateSetupState((prev) => ({
      ...prev,
      startedAt: prev.startedAt ?? nowIso,
      appleHealth: {
        status,
        simulatedInWebPreview,
        updatedAt: nowIso,
      },
      completedAt: nowIso,
      updatedAt: nowIso,
    }));
    setShowSimulatedHealthDialog(false);
    onFinishToPlan();
  };

  const handleConnectAppleHealthClick = async () => {
    if (isConnectingHealth) return;
    if (!hasNativeHealthKit) {
      // Web preview: open clearly labeled simulated Apple Health permission prompt
      setShowSimulatedHealthDialog(true);
      return;
    }

    setIsConnectingHealth(true);
    try {
      const res = await requestAppleHealthAuthorization();
      const connected = Boolean(res.ok && res.connected);
      saveAppleHealthConnected(connected, previewProfileId);
      onAppleHealthConnectedChange?.(connected);
      commitAppleHealthAndFinish(connected ? 'connected' : 'denied', false);
    } catch {
      commitAppleHealthAndFinish('denied', false);
    } finally {
      setIsConnectingHealth(false);
    }
  };

  const handleAppleHealthNotNow = () => {
    commitAppleHealthAndFinish('not_now', !hasNativeHealthKit);
  };

  const handleBack = () => {
    if (step === 'widget') {
      setStep('reminder');
    } else if (step === 'apple_health') {
      setStep('widget');
    }
  };

  return (
    <div
      id="post-goal-setup-screen"
      data-setup-step={step}
      className="absolute inset-0 z-[85] flex flex-col bg-[#F5F3FA] text-[#1C1C1E] overflow-hidden"
    >
      {/* Genki Lavender-White Ambient Wash */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
        <div className="absolute top-0 inset-x-0 h-[340px] bg-gradient-to-b from-[#DDD2FC]/75 via-[#F2D5EE]/40 to-transparent" />
        <div className="absolute -top-20 -left-16 w-72 h-72 rounded-full bg-radial from-[#C9BEFC]/65 via-[#DDD5FC]/25 to-transparent blur-2xl" />
        <div className="absolute -top-16 -right-14 w-72 h-72 rounded-full bg-radial from-[#FAD0E5]/70 via-[#F6DCEB]/30 to-transparent blur-2xl" />
      </div>

      {/* Top Navigation & Progress Header */}
      <header
        style={{ paddingTop: 'max(40px, env(safe-area-inset-top, 0px))' }}
        className="relative z-10 shrink-0 px-4 pb-2"
      >
        <div className="flex items-center justify-between gap-3 h-[44px]">
          {step !== 'reminder' ? (
            <button
              type="button"
              id="post-goal-setup-back-btn"
              onClick={handleBack}
              className="genki-mobile-focus min-h-[44px] min-w-[44px] -ml-1 px-2 inline-flex items-center gap-0.5 rounded-[12px] text-[15px] font-medium text-[#5E5BAE] hover:bg-[#5E5BAE]/[0.07] active:opacity-75 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4.5 h-4.5 stroke-[2.2]" aria-hidden="true" />
              <span>Back</span>
            </button>
          ) : (
            <div className="w-[64px]" aria-hidden="true" />
          )}

          <div
            className="flex items-center gap-1.5 flex-1 max-w-[116px] justify-center"
            aria-label={`Step ${STEP_INDEX[step]} of 3`}
          >
            {[1, 2, 3].map((idx) => (
              <span
                key={idx}
                className={`h-[3px] flex-1 rounded-full transition-colors ${
                  idx <= STEP_INDEX[step] ? 'bg-[#5E5BAE]' : 'bg-[#D9D5E8]'
                }`}
              />
            ))}
          </div>

          <div className="w-[64px] text-right text-[12px] font-medium text-[#7A748B] tabular-nums pr-1">
            {STEP_INDEX[step]} / 3
          </div>
        </div>
      </header>

      {/* Scrollable Body */}
      <main
        ref={scrollMainRef}
        key={step}
        className={`relative z-10 flex-1 min-h-0 overflow-y-auto px-6 pt-3 pb-6 ${
          shouldReduceMotion ? '' : 'animate-in fade-in duration-200'
        }`}
      >
        {/* ============================================================ */}
        {/* STEP 1: DAILY REMINDER                                       */}
        {/* ============================================================ */}
        {step === 'reminder' && (
          <div className="space-y-6">
            <div>
              <h1
                id="setup-reminder-title"
                className="text-[26px] leading-[32px] font-bold tracking-[-0.025em] text-[#1C1C1E] text-left [text-wrap:balance]"
              >
                Would a gentle reminder help?
              </h1>
              <p className="mt-2 text-[14.5px] leading-[21px] text-[#5C576B]">
                Pre-filled for {reminderDefaults.contextHint.toLowerCase()}. You can adjust the time or days anytime.
              </p>
            </div>

            <div className="rounded-[22px] bg-white/95 border border-black/[0.06] shadow-[0_6px_22px_rgba(62,55,112,0.06)] p-5 space-y-5">
              {/* Time Picker */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <label
                    htmlFor="setup-reminder-time-input"
                    className="block text-[13px] leading-[18px] font-medium text-[#6C697A]"
                  >
                    Time
                  </label>
                  <p
                    data-testid="reminder-formatted-time"
                    className="mt-0.5 text-[24px] leading-[28px] font-bold tracking-[-0.02em] text-[#1C1C1E] tabular-nums"
                  >
                    {formatTime12Hour(reminderTime24)}
                  </p>
                </div>

                <label
                  onClick={() => {
                    try {
                      timeInputRef.current?.showPicker?.();
                    } catch {
                      // Native showPicker not supported in all browsers; standard focus still works
                    }
                  }}
                  className="relative inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-[14px] bg-[#F3F0FA] border border-[#5E5BAE]/20 text-[#5E5BAE] text-[14px] font-semibold cursor-pointer hover:bg-[#EAE5F7] transition-colors"
                >
                  <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <input
                    ref={timeInputRef}
                    id="setup-reminder-time-input"
                    data-testid="reminder-time-input"
                    type="time"
                    value={reminderTime24}
                    onChange={(e) => {
                      if (e.target.value) setReminderTime24(e.target.value);
                    }}
                    aria-label="Reminder time"
                    className="bg-transparent text-[#5E5BAE] font-semibold text-[14px] tabular-nums outline-none cursor-pointer [&::-webkit-calendar-picker-indicator]:hidden"
                  />
                </label>
              </div>

              <div className="h-[1px] bg-black/[0.06]" />

              {/* Frequency Selector: Weekdays / Every day */}
              <div className="space-y-2.5">
                <p className="text-[13px] leading-[18px] font-medium text-[#6C697A]">
                  Days
                </p>
                <div
                  role="radiogroup"
                  aria-label="Reminder frequency"
                  className="grid grid-cols-2 gap-2 p-1 rounded-[15px] bg-[#F3F1F9]"
                >
                  {(
                    [
                      { id: 'weekdays' as const, label: 'Weekdays' },
                      { id: 'everyday' as const, label: 'Every day' },
                    ] as const
                  ).map((opt) => {
                    const selected = reminderFrequency === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-testid={`reminder-freq-${opt.id}`}
                        onClick={() => setReminderFrequency(opt.id)}
                        className={`min-h-[44px] px-3 rounded-[12px] text-[14.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                          selected
                            ? 'bg-white text-[#5E5BAE] shadow-[0_2px_8px_rgba(45,40,85,0.08)]'
                            : 'text-[#625D72] hover:text-[#1C1C1E]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {!hasNativeNotifications && (
              <p
                data-testid="reminder-web-preview-note"
                className="text-[12.5px] leading-[18px] text-[#7A748B]"
              >
                Web preview · Native notification permission is simulated.
              </p>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 2: WIDGET GUIDE                                         */}
        {/* ============================================================ */}
        {step === 'widget' && (
          <div className="space-y-4">
            <div>
              <h1
                id="setup-widget-title"
                className="text-[26px] leading-[32px] font-bold tracking-[-0.025em] text-[#1C1C1E] text-left [text-wrap:balance]"
              >
                Keep your plan on your Home Screen.
              </h1>
              <p className="mt-1.5 text-[14.5px] leading-[20px] text-[#5C576B]">
                Glance at your cycle days and recent practice without opening the app.
              </p>
            </div>

            {/* Genki Concentric-Ring Widget Preview */}
            <GenkiWidgetPreviewCard snapshot={widgetSnapshot} />

            {/* Expandable 3-Step Visual Guide */}
            {isWidgetGuideExpanded && (
              <div
                ref={guideSectionRef}
                id="widget-guide-steps"
                data-testid="widget-guide-steps"
                className={`rounded-[22px] bg-white/95 border border-black/[0.06] shadow-[0_6px_22px_rgba(62,55,112,0.05)] px-4 py-3 divide-y divide-black/[0.06] ${
                  shouldReduceMotion ? '' : 'animate-in fade-in slide-in-from-bottom-2 duration-200'
                }`}
              >
                <div className="pb-2.5 flex items-center gap-3">
                  <WidgetGuideStepGraphic step={1} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11.5px] leading-[15px] font-semibold text-[#5E5BAE]">
                      Step 1
                    </p>
                    <p className="mt-0.5 text-[14px] leading-[19px] font-medium text-[#1C1C1E]">
                      Long-press an empty area on your Home Screen.
                    </p>
                  </div>
                </div>

                <div className="py-2.5 flex items-center gap-3">
                  <WidgetGuideStepGraphic step={2} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11.5px] leading-[15px] font-semibold text-[#5E5BAE]">
                      Step 2
                    </p>
                    <p className="mt-0.5 text-[14px] leading-[19px] font-medium text-[#1C1C1E]">
                      Tap Edit / Add Widget.
                    </p>
                  </div>
                </div>

                <div className="pt-2.5 flex items-center gap-3">
                  <WidgetGuideStepGraphic step={3} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11.5px] leading-[15px] font-semibold text-[#5E5BAE]">
                      Step 3
                    </p>
                    <p className="mt-0.5 text-[14px] leading-[19px] font-medium text-[#1C1C1E]">
                      Search for “Genki” and add it.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <p
              data-testid="widget-web-preview-note"
              className="text-[12.5px] leading-[18px] text-[#7A748B]"
            >
              {getNativeWidgetAddedStatus() === true
                ? 'Genki widget detected on your Home Screen.'
                : 'Web preview · Home Screen widget placement is confirmed on iPhone.'}
            </p>
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 3: APPLE HEALTH                                         */}
        {/* ============================================================ */}
        {step === 'apple_health' && (
          <div className="space-y-5">
            <div>
              <h1
                id="setup-apple-health-title"
                className="text-[26px] leading-[32px] font-bold tracking-[-0.025em] text-[#1C1C1E] text-left [text-wrap:balance]"
              >
                Connect Apple Health?
              </h1>
              <p
                id="setup-apple-health-body"
                className="mt-2 text-[15.5px] leading-[23px] text-[#4E4A5C]"
              >
                Save eligible breathing and movement sessions to Apple Health.
              </p>
            </div>

            <div className="rounded-[22px] bg-white/95 border border-black/[0.06] shadow-[0_6px_22px_rgba(62,55,112,0.06)] px-5 py-4 divide-y divide-black/[0.06]">
              <div className="pb-3.5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-[12px] bg-[#F3F0FA] text-[#5E5BAE] flex items-center justify-center shrink-0 mt-0.5">
                  <Heart className="w-4.5 h-4.5 stroke-[2]" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] leading-[20px] font-semibold text-[#1C1C1E]">
                    Mindful Sessions
                  </p>
                  <p className="mt-0.5 text-[13.5px] leading-[19px] text-[#666175]">
                    Breathing and mindfulness exercises
                  </p>
                </div>
              </div>

              <div className="pt-3.5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-[12px] bg-[#EAF6F3] text-[#3D9A8B] flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-4.5 h-4.5 stroke-[2.3]" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] leading-[20px] font-semibold text-[#1C1C1E]">
                    Workouts
                  </p>
                  <p className="mt-0.5 text-[13.5px] leading-[19px] text-[#666175]">
                    Gentle stretching, mobility, yoga, tai chi, and walks
                  </p>
                </div>
              </div>
            </div>

            <p className="text-[13.5px] leading-[20px] text-[#5F5B6E]">
              Your practice history in Genki always saves independently, even without Apple Health.
            </p>

            {!hasNativeHealthKit && (
              <p
                data-testid="health-web-preview-note"
                className="text-[12.5px] leading-[18px] text-[#7A748B]"
              >
                Web preview · Apple Health authorization and sync are simulated.
              </p>
            )}
          </div>
        )}
      </main>

      {/* Bottom Action Footer (Pinned above bottom safe area) */}
      <footer
        style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom, 0px))' }}
        className="relative z-10 shrink-0 px-6 pt-3 border-t border-black/[0.05] bg-[#F5F3FA]/92 backdrop-blur-md"
      >
        {step === 'reminder' && (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              id="setup-enable-reminder-btn"
              data-testid="setup-enable-reminder-btn"
              disabled={isRequestingReminder}
              onClick={handleEnableReminderClick}
              className="genki-mobile-control genki-mobile-primary w-full min-h-[50px] px-5 py-3 rounded-[16px] bg-[#5E5BAE] hover:bg-[#524FA0] active:bg-[#484591] text-white text-[15.5px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {isRequestingReminder ? 'Requesting permission…' : 'Enable reminder'}
            </button>
            <button
              type="button"
              id="setup-skip-reminder-btn"
              data-testid="setup-skip-reminder-btn"
              onClick={handleSkipReminder}
              className="genki-mobile-focus w-full min-h-[44px] rounded-[12px] text-[15px] font-medium text-[#5E5BAE] hover:bg-[#5E5BAE]/[0.07] active:opacity-75 transition-colors cursor-pointer"
            >
              Skip reminder
            </button>
          </div>
        )}

        {step === 'widget' && (
          <div className="flex flex-col gap-2">
            {!isWidgetGuideExpanded ? (
              <button
                type="button"
                id="setup-widget-show-how-btn"
                data-testid="setup-widget-show-how-btn"
                onClick={handleExpandWidgetGuide}
                className="genki-mobile-control genki-mobile-primary w-full min-h-[50px] px-5 py-3 rounded-[16px] bg-[#5E5BAE] hover:bg-[#524FA0] active:bg-[#484591] text-white text-[15.5px] font-semibold cursor-pointer"
              >
                Show me how
              </button>
            ) : (
              <button
                type="button"
                id="setup-widget-done-btn"
                data-testid="setup-widget-done-btn"
                onClick={() => commitWidgetAndAdvance('guide_done')}
                className="genki-mobile-control genki-mobile-primary w-full min-h-[50px] px-5 py-3 rounded-[16px] bg-[#5E5BAE] hover:bg-[#524FA0] active:bg-[#484591] text-white text-[15.5px] font-semibold cursor-pointer"
              >
                Done
              </button>
            )}
            <button
              type="button"
              id="setup-widget-maybe-later-btn"
              data-testid="setup-widget-maybe-later-btn"
              onClick={() => commitWidgetAndAdvance('maybe_later')}
              className="genki-mobile-focus w-full min-h-[44px] rounded-[12px] text-[15px] font-medium text-[#5E5BAE] hover:bg-[#5E5BAE]/[0.07] active:opacity-75 transition-colors cursor-pointer"
            >
              Maybe later
            </button>
          </div>
        )}

        {step === 'apple_health' && (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              id="setup-connect-health-btn"
              data-testid="setup-connect-health-btn"
              disabled={isConnectingHealth}
              onClick={handleConnectAppleHealthClick}
              className="genki-mobile-control genki-mobile-primary w-full min-h-[50px] px-5 py-3 rounded-[16px] bg-[#5E5BAE] hover:bg-[#524FA0] active:bg-[#484591] text-white text-[15.5px] font-semibold cursor-pointer disabled:opacity-50"
            >
              {isConnectingHealth ? 'Connecting…' : 'Connect Apple Health'}
            </button>
            <button
              type="button"
              id="setup-health-not-now-btn"
              data-testid="setup-health-not-now-btn"
              onClick={handleAppleHealthNotNow}
              className="genki-mobile-focus w-full min-h-[44px] rounded-[12px] text-[15px] font-medium text-[#5E5BAE] hover:bg-[#5E5BAE]/[0.07] active:opacity-75 transition-colors cursor-pointer"
            >
              Not now
            </button>
          </div>
        )}
      </footer>

      {/* ============================================================ */}
      {/* SIMULATED iOS SYSTEM NOTIFICATION PROMPT (WEB PREVIEW ONLY)  */}
      {/* ============================================================ */}
      {showSimulatedNotifDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sim-notif-dialog-title"
          data-testid="simulated-notification-dialog"
          className="absolute inset-0 z-30 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-6"
        >
          <div className="w-full max-w-[300px] rounded-[20px] bg-white shadow-[0_18px_40px_rgba(24,20,48,0.22)] overflow-hidden text-center">
            <div className="px-5 pt-5 pb-4">
              <div className="w-10 h-10 mx-auto mb-3 rounded-[12px] bg-[#F3F0FA] text-[#5E5BAE] flex items-center justify-center">
                <Bell className="w-5 h-5 stroke-[2]" aria-hidden="true" />
              </div>
              <p className="text-[11.5px] leading-[15px] font-medium text-[#7A748B]">
                Web preview · Simulated iOS prompt
              </p>
              <h2
                id="sim-notif-dialog-title"
                className="mt-1 text-[16.5px] leading-[22px] font-semibold text-[#1C1C1E]"
              >
                “Genki” Would Like to Send You Notifications
              </h2>
              <p className="mt-1.5 text-[13px] leading-[18px] text-[#5F5B6E]">
                A gentle reminder at {formatTime12Hour(reminderTime24)}{' '}
                {reminderFrequency === 'weekdays' ? 'on weekdays' : 'every day'}.
              </p>
            </div>
            <div className="grid grid-cols-2 border-t border-black/[0.08]">
              <button
                type="button"
                data-testid="sim-notif-deny-btn"
                onClick={() => commitReminderAndAdvance('denied', true)}
                className="min-h-[46px] text-[15px] font-medium text-[#5F5B6E] hover:bg-black/[0.03] border-r border-black/[0.08] transition-colors cursor-pointer"
              >
                Don’t Allow
              </button>
              <button
                type="button"
                data-testid="sim-notif-allow-btn"
                onClick={() => commitReminderAndAdvance('enabled', true)}
                className="min-h-[46px] text-[15px] font-semibold text-[#5E5BAE] hover:bg-[#5E5BAE]/[0.06] transition-colors cursor-pointer"
              >
                Allow
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* SIMULATED APPLE HEALTH PROMPT (WEB PREVIEW ONLY)             */}
      {/* ============================================================ */}
      {showSimulatedHealthDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sim-health-dialog-title"
          data-testid="simulated-health-dialog"
          className="absolute inset-0 z-30 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-6"
        >
          <div className="w-full max-w-[300px] rounded-[20px] bg-white shadow-[0_18px_40px_rgba(24,20,48,0.22)] overflow-hidden text-center">
            <div className="px-5 pt-5 pb-4">
              <div className="w-10 h-10 mx-auto mb-3 rounded-[12px] bg-[#F3F0FA] text-[#5E5BAE] flex items-center justify-center">
                <Smartphone className="w-5 h-5 stroke-[2]" aria-hidden="true" />
              </div>
              <p className="text-[11.5px] leading-[15px] font-medium text-[#7A748B]">
                Web preview · Simulated Apple Health prompt
              </p>
              <h2
                id="sim-health-dialog-title"
                className="mt-1 text-[16.5px] leading-[22px] font-semibold text-[#1C1C1E]"
              >
                Allow “Genki” to write to Apple Health?
              </h2>
              <p className="mt-1.5 text-[13px] leading-[18px] text-[#5F5B6E]">
                Eligible Mindful Sessions and Workouts will sync to Apple Health.
              </p>
            </div>
            <div className="grid grid-cols-2 border-t border-black/[0.08]">
              <button
                type="button"
                data-testid="sim-health-deny-btn"
                onClick={() => commitAppleHealthAndFinish('denied', true)}
                className="min-h-[46px] text-[15px] font-medium text-[#5F5B6E] hover:bg-black/[0.03] border-r border-black/[0.08] transition-colors cursor-pointer"
              >
                Don’t Allow
              </button>
              <button
                type="button"
                data-testid="sim-health-allow-btn"
                onClick={() => commitAppleHealthAndFinish('connected', true)}
                className="min-h-[46px] text-[15px] font-semibold text-[#5E5BAE] hover:bg-[#5E5BAE]/[0.06] transition-colors cursor-pointer"
              >
                Allow
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
