import React, { useState } from 'react';
import { Check, ChevronLeft } from 'lucide-react';
import {
  CONTEXT_OPTIONS,
  ContextOptionId,
  Day0OnboardingState,
  FOCUS_OPTIONS,
  FocusOptionId,
  MAX_ROUTINE_ANCHORS,
  OnboardingStepId,
  ROUTINE_ANCHOR_OPTIONS,
  RoutineAnchorOptionId,
  getNovaConfirmationForContext,
  getNovaConfirmationForFocus,
} from '../utils/onboardingStore';

interface Day0OnboardingViewProps {
  state: Day0OnboardingState;
  shouldReduceMotion: boolean;
  onGetStarted: () => void;
  onExploreFirst: () => void;
  onToggleFocus: (id: FocusOptionId) => void;
  onContinueFromFocus: () => void;
  onSkipStep: (step: Exclude<OnboardingStepId, 'welcome'>) => void;
  onBackStep: (fromStep: Exclude<OnboardingStepId, 'welcome'>) => void;
  onSelectContext: (id: ContextOptionId) => void;
  onToggleAnchor: (id: RoutineAnchorOptionId) => { reachedLimit: boolean };
  onCompleteOnboarding: () => void;
}

function NovaStarMark() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0 mt-[3px] text-[#5E5BAE]"
    >
      <path
        d="M12 2.25C12.35 7.25 16.75 11.65 21.75 12C16.75 12.35 12.35 16.75 12 21.75C11.65 16.75 7.25 12.35 2.25 12C7.25 11.65 11.65 7.25 12 2.25Z"
        fill="currentColor"
      />
    </svg>
  );
}

const STEP_INDEX_MAP: Record<Exclude<OnboardingStepId, 'welcome'>, number> = {
  focus: 1,
  context: 2,
  anchor: 3,
};

export const Day0OnboardingView: React.FC<Day0OnboardingViewProps> = ({
  state,
  shouldReduceMotion,
  onGetStarted,
  onExploreFirst,
  onToggleFocus,
  onContinueFromFocus,
  onSkipStep,
  onBackStep,
  onSelectContext,
  onToggleAnchor,
  onCompleteOnboarding,
}) => {
  const [anchorLimitHint, setAnchorLimitHint] = useState(false);

  const step = state.currentStep;
  const focusConfirmation = getNovaConfirmationForFocus(state.focusIds);
  const contextConfirmation = getNovaConfirmationForContext(state.contextId);

  const concreteAnchorCount = state.anchorIds.filter((id) => id !== 'decide_later').length;

  const handleAnchorPress = (id: RoutineAnchorOptionId) => {
    const res = onToggleAnchor(id);
    if (res.reachedLimit) {
      setAnchorLimitHint(true);
    } else {
      setAnchorLimitHint(false);
    }
  };

  return (
    <div
      id="day0-onboarding-screen"
      data-onboarding-step={step}
      data-onboarding-status={state.status}
      className="absolute inset-0 z-[75] flex flex-col bg-[#F5F3FA] text-[#1C1C1E] overflow-hidden"
    >
      {/* Genki Lavender-White Ambient Wash */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
        <div className="absolute top-0 inset-x-0 h-[360px] bg-gradient-to-b from-[#DDD2FC]/80 via-[#F2D5EE]/45 to-transparent" />
        <div className="absolute -top-20 -left-16 w-72 h-72 rounded-full bg-radial from-[#C9BEFC]/70 via-[#DDD5FC]/30 to-transparent blur-2xl" />
        <div className="absolute -top-16 -right-14 w-72 h-72 rounded-full bg-radial from-[#FAD0E5]/75 via-[#F6DCEB]/35 to-transparent blur-2xl" />
        <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-80 h-44 rounded-full bg-radial from-[#E2D8FC]/55 via-[#F5DFEE]/25 to-transparent blur-2xl" />
      </div>

      {/* Top Navigation Bar (Clears status bar / iOS safe area) */}
      <header
        style={{ paddingTop: 'max(40px, env(safe-area-inset-top, 0px))' }}
        className="relative z-10 shrink-0 px-4 pb-2"
      >
        {step !== 'welcome' ? (
          <div className="flex items-center justify-between gap-3 h-[44px]">
            <button
              type="button"
              id="onboarding-back-btn"
              onClick={() => onBackStep(step)}
              className="genki-mobile-focus min-h-[44px] min-w-[44px] -ml-1 px-2 inline-flex items-center gap-0.5 rounded-[12px] text-[15px] font-medium text-[#5E5BAE] hover:bg-[#5E5BAE]/[0.07] active:opacity-75 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4.5 h-4.5 stroke-[2.2]" aria-hidden="true" />
              <span>Back</span>
            </button>

            <div
              className="flex items-center gap-1.5 flex-1 max-w-[116px] justify-center"
              aria-label={`Step ${STEP_INDEX_MAP[step]} of 3`}
            >
              {[1, 2, 3].map((idx) => {
                const isDoneOrCurrent = idx <= STEP_INDEX_MAP[step];
                return (
                  <span
                    key={idx}
                    className={`h-[3px] flex-1 rounded-full ${
                      isDoneOrCurrent ? 'bg-[#5E5BAE]' : 'bg-[#D9D5E8]'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              id="onboarding-skip-btn"
              onClick={() => {
                setAnchorLimitHint(false);
                onSkipStep(step);
              }}
              className="genki-mobile-focus min-h-[44px] min-w-[44px] -mr-1 px-2.5 inline-flex items-center justify-end rounded-[12px] text-[15px] font-medium text-[#6C697A] hover:text-[#1C1C1E] hover:bg-black/[0.04] active:opacity-75 transition-colors cursor-pointer"
            >
              Skip
            </button>
          </div>
        ) : (
          <div className="h-[16px]" aria-hidden="true" />
        )}
      </header>

      {/* Scrollable Content Region */}
      <main
        key={step}
        className={`relative z-10 flex-1 min-h-0 overflow-y-auto px-6 ${
          shouldReduceMotion ? '' : 'animate-in fade-in duration-200'
        }`}
      >
        {step === 'welcome' && (
          <div className="min-h-full flex flex-col justify-between pt-6 pb-8">
            <div className="flex-1 flex flex-col justify-center py-4">
              {/* Calm lavender breathing/rhythm visual focal accent */}
              <div
                aria-hidden="true"
                className="relative w-[76px] h-[76px] mb-7 flex items-center justify-center"
              >
                <div className="absolute inset-0 rounded-[26px] bg-gradient-to-br from-[#DED6FD] via-[#EAE3FD] to-[#F7DBEC] shadow-[0_10px_28px_rgba(94,91,174,0.16)]" />
                <div className="relative w-10 h-10 rounded-full bg-white/85 flex items-center justify-center shadow-xs">
                  <div className="w-4 h-4 rounded-full bg-[#5E5BAE]" />
                </div>
              </div>

              <h1
                id="onboarding-welcome-title"
                className="text-[31px] leading-[37px] font-bold tracking-[-0.03em] text-[#1C1C1E] text-left max-w-[310px]"
              >
                A few minutes to feel more at ease.
              </h1>

              <p
                id="onboarding-welcome-body"
                className="mt-4 text-[16px] leading-[24px] text-[#524F5E] text-left max-w-[325px]"
              >
                No change of clothes or hour-long workout. Just a little movement whenever you have a few minutes.
              </p>
            </div>
          </div>
        )}

        {step === 'focus' && (
          <div className="pt-2 pb-6">
            <h1
              id="onboarding-focus-title"
              className="text-[25px] leading-[31px] font-bold tracking-[-0.025em] text-[#1C1C1E] text-left"
            >
              When does your body tend to feel tight or tired?
            </h1>

            <div
              role="group"
              aria-labelledby="onboarding-focus-title"
              className="mt-6 flex flex-col gap-2.5"
            >
              {FOCUS_OPTIONS.map((opt) => {
                const isSelected = state.focusIds.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    data-onboarding-option={opt.id}
                    onClick={() => onToggleFocus(opt.id)}
                    className={`genki-mobile-focus w-full min-h-[54px] px-4 py-3.5 rounded-[16px] border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EFEBF9] border-[#5E5BAE]/50 text-[#1C1C1E]'
                        : 'bg-white/90 border-black/[0.06] text-[#1C1C1E] hover:bg-white'
                    }`}
                  >
                    <span className="flex-1 min-w-0 text-[15px] leading-[21px] font-medium whitespace-normal break-words">
                      {opt.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`w-[22px] h-[22px] rounded-full flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#5E5BAE] text-white'
                          : 'border-[1.5px] border-[#C9C5D8] bg-white/70'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 'context' && (
          <div className="pt-2 pb-6">
            {focusConfirmation && (
              <div
                id="onboarding-nova-confirmation-context"
                className="mb-4 flex items-start gap-2 text-[14px] leading-[20px] font-medium text-[#4E4A66]"
              >
                <NovaStarMark />
                <p className="m-0 flex-1 min-w-0">{focusConfirmation}</p>
              </div>
            )}

            <h1
              id="onboarding-context-title"
              className="text-[25px] leading-[31px] font-bold tracking-[-0.025em] text-[#1C1C1E] text-left"
            >
              Where is a little movement easiest for you?
            </h1>

            <div
              role="radiogroup"
              aria-labelledby="onboarding-context-title"
              className="mt-6 flex flex-col gap-2.5"
            >
              {CONTEXT_OPTIONS.map((opt) => {
                const isSelected = state.contextId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    data-onboarding-option={opt.id}
                    onClick={() => onSelectContext(opt.id)}
                    className={`genki-mobile-focus w-full min-h-[60px] px-4 py-3.5 rounded-[16px] border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EFEBF9] border-[#5E5BAE]/50 text-[#1C1C1E]'
                        : 'bg-white/90 border-black/[0.06] text-[#1C1C1E] hover:bg-white'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-[15.5px] leading-[21px] font-semibold text-[#1C1C1E] whitespace-normal break-words">
                        {opt.title}
                      </div>
                      {opt.subtitle && (
                        <div className="mt-0.5 text-[13.5px] leading-[18px] text-[#6B677B] whitespace-normal break-words">
                          {opt.subtitle}
                        </div>
                      )}
                    </div>
                    <span
                      aria-hidden="true"
                      className={`w-[22px] h-[22px] rounded-full flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#5E5BAE] text-white'
                          : 'border-[1.5px] border-[#C9C5D8] bg-white/70'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 'anchor' && (
          <div className="pt-2 pb-6">
            {contextConfirmation && (
              <div
                id="onboarding-nova-confirmation-anchor"
                className="mb-4 flex items-start gap-2 text-[14px] leading-[20px] font-medium text-[#4E4A66]"
              >
                <NovaStarMark />
                <p className="m-0 flex-1 min-w-0">{contextConfirmation}</p>
              </div>
            )}

            <h1
              id="onboarding-anchor-title"
              className="text-[25px] leading-[31px] font-bold tracking-[-0.025em] text-[#1C1C1E] text-left"
            >
              When could you make three minutes for yourself?
            </h1>

            <p
              id="onboarding-anchor-helper"
              className={`mt-2 text-[13.5px] leading-[18px] transition-colors ${
                anchorLimitHint ? 'text-[#5E5BAE] font-medium' : 'text-[#6C697A]'
              }`}
            >
              {anchorLimitHint
                ? `You can pick up to ${MAX_ROUTINE_ANCHORS}. Tap a selected option to swap.`
                : concreteAnchorCount > 0
                ? `${concreteAnchorCount} of ${MAX_ROUTINE_ANCHORS} selected`
                : 'Choose up to 2'}
            </p>

            <div
              role="group"
              aria-labelledby="onboarding-anchor-title"
              className="mt-5 flex flex-col gap-2.5"
            >
              {ROUTINE_ANCHOR_OPTIONS.map((opt) => {
                const isSelected = state.anchorIds.includes(opt.id);
                const isExclusive = Boolean(opt.isExclusive);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    data-onboarding-option={opt.id}
                    onClick={() => handleAnchorPress(opt.id)}
                    className={`genki-mobile-focus w-full min-h-[52px] px-4 py-3 rounded-[16px] border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isExclusive ? 'mt-1' : ''
                    } ${
                      isSelected
                        ? 'bg-[#EFEBF9] border-[#5E5BAE]/50 text-[#1C1C1E]'
                        : 'bg-white/90 border-black/[0.06] text-[#1C1C1E] hover:bg-white'
                    }`}
                  >
                    <span
                      className={`flex-1 min-w-0 text-[15px] leading-[21px] whitespace-normal break-words ${
                        isExclusive && !isSelected ? 'font-medium text-[#524F5E]' : 'font-medium'
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`w-[22px] h-[22px] rounded-full flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#5E5BAE] text-white'
                          : 'border-[1.5px] border-[#C9C5D8] bg-white/70'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Action Area (Pinned above Bottom Safe Area) */}
      {step !== 'context' && (
        <footer
          style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom, 0px))' }}
          className="relative z-10 shrink-0 px-6 pt-3 border-t border-black/[0.05] bg-[#F5F3FA]/92 backdrop-blur-md"
        >
          {step === 'welcome' && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  id="onboarding-get-started-btn"
                  onClick={onGetStarted}
                  className="genki-mobile-control genki-mobile-primary flex-1 min-h-[50px] px-5 py-3 rounded-[16px] bg-[#5E5BAE] hover:bg-[#524FA0] active:bg-[#484591] text-white text-[15.5px] font-semibold cursor-pointer"
                >
                  Get started
                </button>
                <span
                  id="onboarding-duration-hint"
                  className="text-[13px] leading-[18px] font-medium text-[#6C697A] shrink-0"
                >
                  About 20 seconds
                </span>
              </div>
              <button
                type="button"
                id="onboarding-explore-first-btn"
                onClick={onExploreFirst}
                className="genki-mobile-focus w-full min-h-[44px] rounded-[12px] text-[15px] font-medium text-[#5E5BAE] hover:bg-[#5E5BAE]/[0.07] active:opacity-75 transition-colors cursor-pointer"
              >
                Explore first
              </button>
            </div>
          )}

          {step === 'focus' && (
            <button
              type="button"
              id="onboarding-focus-continue-btn"
              disabled={state.focusIds.length === 0}
              onClick={onContinueFromFocus}
              className="genki-mobile-control genki-mobile-primary w-full min-h-[50px] px-5 py-3 rounded-[16px] bg-[#5E5BAE] hover:bg-[#524FA0] active:bg-[#484591] text-white text-[15.5px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Continue
            </button>
          )}

          {step === 'anchor' && (
            <button
              type="button"
              id="onboarding-see-activities-btn"
              onClick={() => {
                setAnchorLimitHint(false);
                onCompleteOnboarding();
              }}
              className="genki-mobile-control genki-mobile-primary w-full min-h-[50px] px-5 py-3 rounded-[16px] bg-[#5E5BAE] hover:bg-[#524FA0] active:bg-[#484591] text-white text-[15.5px] font-semibold cursor-pointer"
            >
              See my activities
            </button>
          )}
        </footer>
      )}
    </div>
  );
};
