import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Pencil } from 'lucide-react';
import {
  GoalDraftValues,
  rebalanceMovementDurations,
} from './FirstGoalNovaConversation';
import type {
  PlanNovaChatTextEvent,
  PlanNovaCommitResult,
} from './PlanNovaChatWidgets';
import { toLocalDateKey } from '../utils/weeklyPlanStore';

export type CycleReviewNovaMode = 'hard_to_fit' | 'keep_rhythm' | 'build_a_little';

export interface CycleReviewNovaContext {
  completedSessions: number | null;
  elapsedDays: number | null;
  cycleLengthDays: number | null;
  isGapReturn?: boolean;
}

interface CycleReviewNovaConversationProps {
  mode: CycleReviewNovaMode;
  currentDraft: GoalDraftValues;
  cycleContext?: CycleReviewNovaContext;
  incomingTextEvent: PlanNovaChatTextEvent | null;
  onConfirmDraft: (draft: GoalDraftValues) => PlanNovaCommitResult;
  onKeepCurrentPlan?: () => void;
  onClose: () => void;
  onScrollToBottom?: () => void;
  onUpdateInputPlaceholder?: (placeholder: string) => void;
}

function isNeckShoulderSeatedGoal(draft: GoalDraftValues): boolean {
  const combined = `${draft.focus} ${draft.whatYouDo}`.toLowerCase();
  return (
    combined.includes('neck') ||
    combined.includes('shoulder') ||
    combined.includes('seated') ||
    combined.includes('desk')
  );
}

function replaceMinutesInText(text: string, nextMinutes: number): string {
  const cleaned = text.trim();
  if (!cleaned) return `${nextMinutes}-min movement break`;
  if (/\d+\s*[-–]?\s*(?:min|minute|minutes)\b/i.test(cleaned)) {
    return cleaned.replace(/\d+(\s*[-–]?\s*(?:min|minute|minutes))\b/i, `${nextMinutes}$1`);
  }
  return `${nextMinutes}-min ${cleaned.charAt(0).toLowerCase()}${cleaned.slice(1)}`;
}

function buildHardToFitProposal(current: GoalDraftValues): {
  proposedDraft: GoalDraftValues;
  novaMessage: string;
} {
  const isDeskNeck = isNeckShoulderSeatedGoal(current);
  const currentMins = Math.max(1, current.durationMinutes || 3);

  if (isDeskNeck) {
    const targetMins = currentMins <= 2 ? 1 : 2;
    const nextWhat = replaceMinutesInText(current.whatYouDo || '3-min seated desk release', targetMins);
    const nextMovements = rebalanceMovementDurations(
      current.movements.length > 0
        ? current.movements.map((m) => m.name)
        : ['Upper trap stretch', 'Chest opener', 'Wrist release'],
      targetMins
    );
    const whenPhrase = (current.whenCue || 'weekday afternoon breaks').toLowerCase();
    const isDefaultAfternoonBreaks =
      whenPhrase.includes('weekday') && whenPhrase.includes('afternoon');

    const novaMessage =
      targetMins === 2 && isDefaultAfternoonBreaks
        ? 'Would two minutes be easier during your weekday afternoon breaks? We can shorten the seated release and keep the same time of day.'
        : `Would ${targetMins === 1 ? 'one minute' : `${targetMins} minutes`} be easier during ${whenPhrase}? We can shorten the seated release and keep the same time of day.`;

    return {
      proposedDraft: {
        ...current,
        durationMinutes: targetMins,
        whatYouDo: nextWhat,
        movements: nextMovements,
      },
      novaMessage,
    };
  }

  const targetMins =
    currentMins >= 20
      ? Math.max(10, currentMins - 5)
      : currentMins >= 10
      ? Math.max(5, Math.round(currentMins * 0.6))
      : Math.max(2, currentMins - 1);
  const nextWhat = replaceMinutesInText(current.whatYouDo || 'short movement break', targetMins);
  const nextMovements = rebalanceMovementDurations(
    current.movements.length > 0 ? current.movements.map((m) => m.name) : [nextWhat],
    targetMins
  );
  const whenCueDisplay = current.whenCue?.trim() || 'the same time of day';

  return {
    proposedDraft: {
      ...current,
      durationMinutes: targetMins,
      whatYouDo: nextWhat,
      movements: nextMovements,
    },
    novaMessage: `Would ${targetMins} minutes feel easier to fit in? We can lighten this to a ${nextWhat.toLowerCase()} and keep ${whenCueDisplay.toLowerCase()}.`,
  };
}

function buildStepUpProposal(
  current: GoalDraftValues,
  todayKey: string
): {
  proposedDraft: GoalDraftValues;
  novaMessage: string;
} {
  const isDeskNeck = isNeckShoulderSeatedGoal(current);
  const currentMins = Math.max(1, current.durationMinutes || 3);
  const nextMins = currentMins < 5 ? currentMins + 1 : currentMins < 15 ? currentMins + 2 : currentMins + 5;
  const nextWhat = replaceMinutesInText(current.whatYouDo || '3-min seated desk release', nextMins);
  const existingNames = current.movements.map((m) => m.name);
  const nextNames =
    isDeskNeck && nextMins >= 4 && !existingNames.some((n) => /upper[- ]back|thoracic/i.test(n))
      ? [...existingNames, 'Seated upper-back rotation']
      : existingNames;
  const nextMovements = rebalanceMovementDurations(
    nextNames.length > 0 ? nextNames : [nextWhat],
    nextMins
  );
  const cycleDays = current.cycleLengthDays || 14;
  const whenLower = (current.whenCue || 'your usual break').toLowerCase();

  const novaMessage = isDeskNeck
    ? `Since that rhythm felt steady, how about building gently to ${nextMins} minutes during ${whenLower} for the next ${cycleDays} days? You can adjust any part below before starting.`
    : `How about building gently to a ${nextWhat.toLowerCase()} for the next ${cycleDays} days, keeping ${whenLower}? You can edit anything below.`;

  return {
    proposedDraft: {
      ...current,
      durationMinutes: nextMins,
      whatYouDo: nextWhat,
      movements: nextMovements,
      startsLabel: 'Today',
      startsDateKey: todayKey,
      cycleLengthDays: cycleDays,
    },
    novaMessage,
  };
}

function buildKeepRhythmProposal(
  current: GoalDraftValues,
  todayKey: string
): {
  proposedDraft: GoalDraftValues;
  novaMessage: string;
} {
  const cycleDays = current.cycleLengthDays || 14;
  return {
    proposedDraft: {
      ...current,
      startsLabel: 'Today',
      startsDateKey: todayKey,
      cycleLengthDays: cycleDays,
    },
    novaMessage: `Let’s carry “${current.focus}” into a fresh ${cycleDays}-day cycle starting today. Review the draft below and confirm whenever you’re ready.`,
  };
}

function applyNaturalLanguageEdit(
  draft: GoalDraftValues,
  userText: string
): { nextDraft: GoalDraftValues; reply: string } {
  const text = userText.trim();
  const lower = text.toLowerCase();
  const next: GoalDraftValues = { ...draft };
  const notes: string[] = [];

  const minMatch = lower.match(/(\d+)\s*[-–]?\s*(?:min|minute|minutes)\b/);
  if (minMatch) {
    const mins = Math.max(1, Math.min(60, parseInt(minMatch[1], 10)));
    next.durationMinutes = mins;
    next.whatYouDo = replaceMinutesInText(next.whatYouDo, mins);
    next.movements = rebalanceMovementDurations(
      next.movements.map((m) => m.name),
      mins
    );
    notes.push(`updated to ${mins} min`);
  }

  const dayMatch = lower.match(/(\d+)\s*[-–]?\s*days?\b/);
  const weekMatch = lower.match(/(\d+)\s*[-–]?\s*weeks?\b/);
  if (dayMatch) {
    const days = Math.max(7, Math.min(56, parseInt(dayMatch[1], 10)));
    next.cycleLengthDays = days;
    notes.push(`set cycle to ${days} days`);
  } else if (weekMatch) {
    const days = Math.max(7, Math.min(56, parseInt(weekMatch[1], 10) * 7));
    next.cycleLengthDays = days;
    notes.push(`set cycle to ${days} days`);
  }

  if (lower.includes('morning')) {
    next.whenCue = 'Weekday morning breaks';
    notes.push('moved to weekday mornings');
  } else if (lower.includes('lunch')) {
    next.whenCue = 'After lunch breaks';
    notes.push('moved to after lunch');
  } else if (lower.includes('evening') || lower.includes('after work')) {
    next.whenCue = 'After closing your laptop';
    notes.push('moved to after work');
  } else if (lower.includes('every day') || lower.includes('daily')) {
    next.whenCue = 'Daily afternoon break';
    notes.push('updated timing to daily');
  }

  const sessionMatch = lower.match(/(\d+)\s*sessions?\b/);
  if (sessionMatch) {
    const target = Math.max(2, Math.min(40, parseInt(sessionMatch[1], 10)));
    next.adoptTargetSessions = true;
    next.targetSessions = target;
    notes.push(`set target to ${target} sessions`);
  }

  if (notes.length === 0) {
    return {
      nextDraft: next,
      reply: 'Updated — you can also tap Edit on any line in the draft card below before confirming.',
    };
  }

  return {
    nextDraft: next,
    reply: `Got it — ${notes.join(', ')}. Review the updated draft below and confirm when it feels right.`,
  };
}

interface ChatNoteItem {
  id: string;
  role: 'user' | 'nova';
  text: string;
}

export const CycleReviewNovaConversation: React.FC<CycleReviewNovaConversationProps> = ({
  mode,
  currentDraft,
  incomingTextEvent,
  onConfirmDraft,
  onKeepCurrentPlan,
  onClose,
  onScrollToBottom,
  onUpdateInputPlaceholder,
}) => {
  const todayKey = useMemo(() => toLocalDateKey(new Date()), []);

  const initialProposal = useMemo(() => {
    if (mode === 'hard_to_fit') return buildHardToFitProposal(currentDraft);
    if (mode === 'build_a_little') return buildStepUpProposal(currentDraft, todayKey);
    return buildKeepRhythmProposal(currentDraft, todayKey);
  }, [mode, currentDraft, todayKey]);

  const [draft, setDraft] = useState<GoalDraftValues>(() => initialProposal.proposedDraft);
  const [editingField, setEditingField] = useState<'what' | 'when' | 'cycle' | 'target' | null>(null);
  const [messages, setMessages] = useState<ChatNoteItem[]>(() => [
    {
      id: 'cycle-nova-intro',
      role: 'nova',
      text: initialProposal.novaMessage,
    },
  ]);
  const [resolution, setResolution] = useState<'pending' | 'confirmed' | 'kept'>('pending');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const lastSeqRef = useRef<number>(incomingTextEvent?.seq ?? 0);

  useEffect(() => {
    onUpdateInputPlaceholder?.(
      mode === 'hard_to_fit'
        ? 'Ask Nova to tweak timing or length…'
        : 'Tell Nova what to adjust…'
    );
  }, [mode, onUpdateInputPlaceholder]);

  useEffect(() => {
    if (messages.length > 1 || resolution !== 'pending' || editingField !== null) {
      onScrollToBottom?.();
    }
  }, [messages, resolution, editingField, onScrollToBottom]);

  useEffect(() => {
    if (!incomingTextEvent || incomingTextEvent.seq <= lastSeqRef.current) return;
    lastSeqRef.current = incomingTextEvent.seq;
    const text = incomingTextEvent.text.trim();
    if (!text) return;

    const { nextDraft, reply } = applyNaturalLanguageEdit(draft, text);
    setDraft(nextDraft);
    setErrorMsg(null);
    setMessages((prev) => [
      ...prev,
      { id: `user-${incomingTextEvent.seq}`, role: 'user', text },
      { id: `nova-${incomingTextEvent.seq}`, role: 'nova', text: reply },
    ]);
  }, [incomingTextEvent, draft]);

  const handleConfirm = () => {
    setErrorMsg(null);
    const res = onConfirmDraft(draft);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Couldn’t save right now. Please try again.');
      return;
    }
    setEditingField(null);
    setResolution('confirmed');
    setMessages((prev) => [
      ...prev,
      {
        id: `nova-confirmed-${Date.now()}`,
        role: 'nova',
        text:
          res.confirmedSummary ??
          (mode === 'hard_to_fit'
            ? 'Updated for upcoming sessions. Your earlier cycle records stay saved.'
            : 'Your new cycle is ready and starts counting from today.'),
      },
    ]);
  };

  const handleKeepOrCancel = () => {
    setEditingField(null);
    setResolution('kept');
    if (mode === 'hard_to_fit') {
      onKeepCurrentPlan?.();
      setMessages((prev) => [
        ...prev,
        {
          id: `nova-kept-${Date.now()}`,
          role: 'nova',
          text: 'Got it — keeping your current plan as is. Your cycle records stay untouched.',
        },
      ]);
      return;
    }
    onClose();
  };

  const isHardToFit = mode === 'hard_to_fit';
  const primaryLabel = isHardToFit ? 'Confirm change' : 'Start next cycle';
  const secondaryLabel = isHardToFit ? 'Keep my plan' : 'Not now';

  return (
    <div
      id="cycle-review-nova-thread"
      data-cycle-nova-mode={mode}
      className="flex flex-col gap-3 w-full"
    >
      {messages.map((msg) =>
        msg.role === 'user' ? (
          <div key={msg.id} className="flex justify-end">
            <div className="max-w-[85%] px-4 py-2.5 rounded-[20px] rounded-br-xs bg-[#5E5BAE] text-white text-[15px] leading-[22px] font-medium shadow-[0_3px_12px_rgba(94,91,174,0.2)]">
              {msg.text}
            </div>
          </div>
        ) : (
          <div key={msg.id} className="flex justify-start">
            <div className="max-w-[92%] px-4 py-3 rounded-[20px] rounded-bl-xs bg-[#F4F2FA] border border-black/[0.045] text-[#1C1C1E] text-[15px] leading-[22px]">
              {msg.text}
            </div>
          </div>
        )
      )}

      {/* Editable Confirmation Draft Card */}
      <div
        data-testid={isHardToFit ? 'cycle-fit-draft-card' : 'next-cycle-draft-card'}
        className="w-full rounded-[22px] bg-white border border-black/[0.07] shadow-[0_4px_18px_rgba(52,44,96,0.06)] p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12.5px] leading-[17px] font-semibold text-[#5E5BAE]">
            {isHardToFit
              ? 'Adjusted plan draft'
              : mode === 'build_a_little'
              ? 'Next cycle draft · Small step up'
              : 'Next cycle draft'}
          </p>
          {resolution === 'confirmed' && (
            <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#3D9A8B]">
              <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
              Saved
            </span>
          )}
        </div>

        <div className="divide-y divide-black/[0.06] text-[14.5px] leading-[20px]">
          {/* Focus */}
          <div className="pb-2.5 flex flex-col gap-0.5">
            <span className="text-[12px] leading-[16px] font-medium text-[#767085]">Focus</span>
            <span className="font-semibold text-[#1C1C1E]">{draft.focus}</span>
          </div>

          {/* What you'll do */}
          <div className="py-2.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] leading-[16px] font-medium text-[#767085]">
                What you’ll do
              </span>
              {resolution === 'pending' && (
                <button
                  type="button"
                  onClick={() => setEditingField(editingField === 'what' ? null : 'what')}
                  className="inline-flex items-center gap-1 min-h-[32px] px-2 -mr-2 rounded-[8px] text-[12px] font-semibold text-[#5E5BAE] hover:bg-[#5E5BAE]/[0.07] cursor-pointer"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  {editingField === 'what' ? 'Done' : 'Edit'}
                </button>
              )}
            </div>
            {editingField === 'what' ? (
              <div className="space-y-2">
                <input
                  type="text"
                  data-testid="cycle-draft-what-input"
                  value={draft.whatYouDo}
                  onChange={(e) => {
                    const val = e.target.value;
                    const minMatch = val.match(/(\d+)\s*[-–]?\s*(?:min|minute)/i);
                    const nextMins = minMatch ? Math.max(1, parseInt(minMatch[1], 10)) : draft.durationMinutes;
                    setDraft((prev) => ({
                      ...prev,
                      whatYouDo: val,
                      durationMinutes: nextMins,
                      movements: rebalanceMovementDurations(
                        prev.movements.map((m) => m.name),
                        nextMins
                      ),
                    }));
                  }}
                  className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#F6F5FA] border border-[#5E5BAE]/30 text-[14px] text-[#1C1C1E] outline-none focus:border-[#5E5BAE]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[2, 3, 4, 5, 10].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          durationMinutes: mins,
                          whatYouDo: replaceMinutesInText(prev.whatYouDo, mins),
                          movements: rebalanceMovementDurations(
                            prev.movements.map((m) => m.name),
                            mins
                          ),
                        }))
                      }
                      className={`min-h-[34px] px-2.5 rounded-[10px] text-[12.5px] font-semibold cursor-pointer transition-colors ${
                        draft.durationMinutes === mins
                          ? 'bg-[#5E5BAE] text-white'
                          : 'bg-[#F3F1F9] text-[#534E68] hover:bg-[#EAE6F5]'
                      }`}
                    >
                      {mins} min
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <span data-testid="cycle-draft-what-text" className="font-medium text-[#1C1C1E]">
                {draft.whatYouDo}
              </span>
            )}
          </div>

          {/* When */}
          <div className="py-2.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] leading-[16px] font-medium text-[#767085]">When</span>
              {resolution === 'pending' && (
                <button
                  type="button"
                  onClick={() => setEditingField(editingField === 'when' ? null : 'when')}
                  className="inline-flex items-center gap-1 min-h-[32px] px-2 -mr-2 rounded-[8px] text-[12px] font-semibold text-[#5E5BAE] hover:bg-[#5E5BAE]/[0.07] cursor-pointer"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  {editingField === 'when' ? 'Done' : 'Edit'}
                </button>
              )}
            </div>
            {editingField === 'when' ? (
              <input
                type="text"
                data-testid="cycle-draft-when-input"
                value={draft.whenCue}
                onChange={(e) => setDraft((prev) => ({ ...prev, whenCue: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#F6F5FA] border border-[#5E5BAE]/30 text-[14px] text-[#1C1C1E] outline-none focus:border-[#5E5BAE]"
              />
            ) : (
              <span data-testid="cycle-draft-when-text" className="text-[#302D3D]">
                {draft.whenCue}
              </span>
            )}
          </div>

          {/* Cycle length & starts */}
          <div className="pt-2.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] leading-[16px] font-medium text-[#767085]">
                {isHardToFit ? 'Current cycle' : 'New cycle'}
              </span>
              {!isHardToFit && resolution === 'pending' && (
                <button
                  type="button"
                  onClick={() => setEditingField(editingField === 'cycle' ? null : 'cycle')}
                  className="inline-flex items-center gap-1 min-h-[32px] px-2 -mr-2 rounded-[8px] text-[12px] font-semibold text-[#5E5BAE] hover:bg-[#5E5BAE]/[0.07] cursor-pointer"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  {editingField === 'cycle' ? 'Done' : 'Edit'}
                </button>
              )}
            </div>
            {!isHardToFit && editingField === 'cycle' ? (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {[7, 14, 21, 28].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, cycleLengthDays: days }))}
                      className={`min-h-[34px] px-3 rounded-[10px] text-[12.5px] font-semibold tabular-nums cursor-pointer ${
                        draft.cycleLengthDays === days
                          ? 'bg-[#5E5BAE] text-white'
                          : 'bg-[#F3F1F9] text-[#534E68] hover:bg-[#EAE6F5]'
                      }`}
                    >
                      {days} days
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-[13px] text-[#454155] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={draft.adoptTargetSessions}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        adoptTargetSessions: e.target.checked,
                      }))
                    }
                    className="accent-[#5E5BAE] w-4 h-4"
                  />
                  <span>
                    Optional target: {draft.targetSessions || 8} sessions
                  </span>
                </label>
              </div>
            ) : (
              <span className="text-[#302D3D] tabular-nums">
                {isHardToFit
                  ? `${draft.cycleLengthDays} days · Earlier sessions stay saved`
                  : `${draft.cycleLengthDays} days · Starts today${
                      draft.adoptTargetSessions && draft.targetSessions > 0
                        ? ` · ${draft.targetSessions} sessions target`
                        : ''
                    }`}
              </span>
            )}
          </div>
        </div>

        {isHardToFit && resolution === 'pending' && (
          <p className="text-[12px] leading-[17px] text-[#7A748B]">
            This change only applies to upcoming sessions and recommendations.
          </p>
        )}

        {errorMsg && (
          <div className="flex items-center gap-1.5 text-[13px] text-[#B42318]">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {resolution === 'pending' ? (
          <div className="pt-1 flex flex-col gap-2">
            <button
              type="button"
              data-testid={isHardToFit ? 'cycle-fit-confirm-btn' : 'next-cycle-confirm-btn'}
              onClick={handleConfirm}
              className="w-full min-h-[46px] px-4 rounded-[14px] bg-[#5E5BAE] hover:bg-[#504D9D] active:scale-[0.985] text-white text-[15px] font-semibold transition-all cursor-pointer"
            >
              {primaryLabel}
            </button>
            <button
              type="button"
              data-testid={isHardToFit ? 'cycle-fit-keep-btn' : 'next-cycle-cancel-btn'}
              onClick={handleKeepOrCancel}
              className="w-full min-h-[44px] px-4 rounded-[14px] bg-[#F2F0F8] hover:bg-[#E7E3F3] text-[#514C8C] text-[14.5px] font-semibold transition-colors cursor-pointer"
            >
              {secondaryLabel}
            </button>
          </div>
        ) : (
          <div className="pt-1">
            <button
              type="button"
              data-testid="cycle-nova-done-btn"
              onClick={onClose}
              className="w-full min-h-[44px] px-4 rounded-[14px] bg-[#5E5BAE] hover:bg-[#504D9D] text-white text-[15px] font-semibold transition-colors cursor-pointer"
            >
              Back to Plan
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
