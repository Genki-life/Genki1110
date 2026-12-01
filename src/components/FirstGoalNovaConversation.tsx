import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Pencil, RotateCcw } from 'lucide-react';
import {
  type GoalMovementItem,
  type PhaseCommitmentRecord,
} from '../utils/planDataFoundation';
import { formatShortMonthDay, parseLocalDateKey, toLocalDateKey } from '../utils/weeklyPlanStore';
import type {
  PlanNovaChatTextEvent,
  PlanNovaCommitResult,
} from './PlanNovaChatWidgets';

export interface GoalDraftValues {
  focus: string;
  whenCue: string;
  whatYouDo: string;
  durationMinutes: number;
  movements: Array<{ name: string; durationSeconds: number }>;
  cycleLengthDays: number;
  startsLabel: string;
  startsDateKey: string;
  suggestedTargetSessions: number;
  adoptTargetSessions: boolean;
  targetSessions: number;
  seatedOnly: boolean;
}

export type PreviewPromptPresetId =
  | 'seated_quick'
  | 'laptop_rocks'
  | 'afternoon_upper_back';

interface PreviewPromptPreset {
  id: PreviewPromptPresetId;
  shortLabel: string;
  userText: string;
  novaMessages: [string, string];
}

export const FIRST_GOAL_PREVIEW_PRESETS: PreviewPromptPreset[] = [
  {
    id: 'seated_quick',
    shortLabel: 'Chair break',
    userText: 'Need something quick to loosen my shoulders without leaving my chair.',
    novaMessages: [
      'You can do this without leaving your chair. Let’s try a gentle upper trap stretch, a chest opener, and a wrist release.',
      'For the next 14 days, how about a 3-minute seated neck and shoulder release during your weekday afternoon breaks, starting today? Around 8 sessions is a suggestion. Does that feel doable?',
    ],
  },
  {
    id: 'laptop_rocks',
    shortLabel: 'Laptop tension',
    userText: 'My neck and shoulders feel like rocks after staring at my laptop all day.',
    novaMessages: [
      'Long hours at a laptop can leave your neck and shoulders feeling locked up. A gentle upper trap stretch, a chest opener, and a wrist release can ease that tightness right at your desk.',
      'For the next 14 days, how about a 3-minute seated neck and shoulder release during your weekday afternoon breaks, starting today? Around 8 sessions is a suggestion. Does that feel doable?',
    ],
  },
  {
    id: 'afternoon_upper_back',
    shortLabel: 'Afternoon hunch',
    userText:
      'I keep hunching over my desk and my upper back is killing me by mid-afternoon.',
    novaMessages: [
      'Mid-afternoon upper-back tension builds up fast when you’re hunched over a desk. Tucking a brief upper trap stretch, chest opener, and wrist release into your weekday afternoon work breaks can help you reset before it peaks.',
      'For the next 14 days, how about a 3-minute seated neck and shoulder release during your weekday afternoon breaks, starting today? Around 8 sessions is a suggestion. Does that feel doable?',
    ],
  },
];

const DEFAULT_MOVEMENT_NAMES = [
  'Upper trap stretch',
  'Chest opener',
  'Wrist release',
];

export function rebalanceMovementDurations(
  names: string[],
  totalMinutes: number
): Array<{ name: string; durationSeconds: number }> {
  const cleanNames = names.map((n) => n.trim()).filter(Boolean);
  const safeNames = cleanNames.length > 0 ? cleanNames : DEFAULT_MOVEMENT_NAMES;
  const totalSeconds = Math.max(60, Math.round(totalMinutes * 60));
  const basePer = Math.max(15, Math.floor(totalSeconds / safeNames.length));
  const remainder = totalSeconds - basePer * safeNames.length;
  return safeNames.map((name, idx) => ({
    name,
    durationSeconds: basePer + (idx < remainder ? 1 : 0),
  }));
}

export function createDefaultFirstGoalDraft(
  todayDateKey: string = toLocalDateKey(new Date())
): GoalDraftValues {
  return {
    focus: 'Daily Neck & Shoulder Relief',
    whenCue: 'Weekday afternoon work breaks',
    whatYouDo: '3-min seated desk release',
    durationMinutes: 3,
    movements: rebalanceMovementDurations(DEFAULT_MOVEMENT_NAMES, 3),
    cycleLengthDays: 14,
    startsLabel: 'Today',
    startsDateKey: todayDateKey,
    suggestedTargetSessions: 8,
    adoptTargetSessions: false,
    targetSessions: 8,
    seatedOnly: true,
  };
}

function parseMinutesFromActionText(text?: string | null): number | null {
  if (!text) return null;
  const match = text.match(/(\d+)\s*[-–]?\s*(?:min|minute|minutes)\b/i);
  if (!match) return null;
  const n = parseInt(match[1], 10);
  return Number.isFinite(n) && n >= 1 && n <= 60 ? n : null;
}

export function buildGoalDraftFromCommitment(
  commitment: PhaseCommitmentRecord | null | undefined,
  todayDateKey: string = toLocalDateKey(new Date())
): GoalDraftValues {
  if (!commitment) {
    return createDefaultFirstGoalDraft(todayDateKey);
  }
  const primaryHabit = commitment.strategies?.[0] ?? null;
  const whatYouDo =
    commitment.whatYouDo?.trim() ||
    primaryHabit?.regularAction?.trim() ||
    '3-min seated desk release';
  const durationMinutes =
    commitment.durationMinutes && commitment.durationMinutes > 0
      ? commitment.durationMinutes
      : parseMinutesFromActionText(whatYouDo) ?? 3;
  const whenCue =
    commitment.whenCue?.trim() ||
    primaryHabit?.cueTiming?.trim() ||
    primaryHabit?.frequencyDescription?.trim() ||
    'Weekday afternoon work breaks';
  const rawMovements: GoalMovementItem[] =
    commitment.movements && commitment.movements.length > 0
      ? commitment.movements
      : DEFAULT_MOVEMENT_NAMES.map((name) => ({ name }));
  const movements = rawMovements.every(
    (m) => typeof m.durationSeconds === 'number' && m.durationSeconds > 0
  )
    ? rawMovements.map((m) => ({
        name: m.name,
        durationSeconds: m.durationSeconds!,
      }))
    : rebalanceMovementDurations(
        rawMovements.map((m) => m.name),
        durationMinutes
      );
  const cycleLengthDays =
    commitment.cycleLengthDays && commitment.cycleLengthDays >= 1
      ? commitment.cycleLengthDays
      : 14;
  const startsDateKey = commitment.cycleStartDateKey || todayDateKey;
  const parsedStart = parseLocalDateKey(startsDateKey);
  const startsLabel =
    startsDateKey === todayDateKey
      ? 'Today'
      : parsedStart
      ? formatShortMonthDay(parsedStart)
      : 'Today';
  const hasAdoptedTarget =
    typeof commitment.targetSessions === 'number' && commitment.targetSessions > 0;
  const targetSessions = hasAdoptedTarget ? Math.round(commitment.targetSessions!) : 8;
  const seatedOnly =
    typeof commitment.seatedOnly === 'boolean'
      ? commitment.seatedOnly
      : /\b(seated|chair|desk)\b/i.test(`${whatYouDo} ${commitment.summary}`);

  return {
    focus: commitment.summary.trim() || 'Daily Neck & Shoulder Relief',
    whenCue,
    whatYouDo,
    durationMinutes,
    movements,
    cycleLengthDays,
    startsLabel,
    startsDateKey,
    suggestedTargetSessions: targetSessions,
    adoptTargetSessions: hasAdoptedTarget,
    targetSessions,
    seatedOnly,
  };
}

function replaceDurationInWhatYouDo(whatYouDo: string, nextMinutes: number): string {
  const trimmed = whatYouDo.trim();
  if (/\d+\s*[-–]?\s*(?:min|minute|minutes)\b/i.test(trimmed)) {
    return trimmed.replace(
      /\d+\s*[-–]?\s*(?:min|minute|minutes)\b/i,
      `${nextMinutes}-min`
    );
  }
  return `${nextMinutes}-min ${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`;
}

const WORD_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
};

function parseMinutesFromUserText(text: string): number | null {
  const lower = text.toLowerCase();
  const digitMatch = lower.match(/\b(\d{1,2})\s*[-–]?\s*(?:minutes?|mins?|min|m\b)/);
  if (digitMatch) {
    const val = parseInt(digitMatch[1], 10);
    if (Number.isFinite(val) && val >= 1 && val <= 45) return val;
  }
  const wordPattern = new RegExp(
    `\\b(${Object.keys(WORD_NUMBERS).join('|')})\\s*[-–]?\\s*(?:minutes?|mins?|min)\\b`,
    'i'
  );
  const wordMatch = lower.match(wordPattern);
  if (wordMatch) {
    return WORD_NUMBERS[wordMatch[1].toLowerCase()] ?? null;
  }
  return null;
}

function parseCycleDaysFromUserText(text: string): number | null {
  const lower = text.toLowerCase();
  const dayMatch = lower.match(/\b(\d{1,2})\s*[-–]?\s*days?\b/);
  if (dayMatch) {
    const val = parseInt(dayMatch[1], 10);
    if (val >= 3 && val <= 90) return val;
  }
  const weekMatch = lower.match(/\b(\d|one|two|three|four)\s*[-–]?\s*weeks?\b/);
  if (weekMatch) {
    const raw = weekMatch[1];
    const weeks = WORD_NUMBERS[raw] ?? parseInt(raw, 10);
    if (Number.isFinite(weeks) && weeks >= 1 && weeks <= 12) return weeks * 7;
  }
  return null;
}

function parseTargetSessionsFromUserText(
  text: string
): { adopt: boolean; count?: number } | null {
  const lower = text.toLowerCase();
  if (
    /\b(no target|skip target|without (?:a )?target|remove target|don'?t (?:set|add|include) (?:a )?target)\b/.test(
      lower
    )
  ) {
    return { adopt: false };
  }
  const sessionMatch = lower.match(
    /\b(\d{1,2}|four|five|six|seven|eight|nine|ten|twelve)\s+sessions?\b/
  );
  if (sessionMatch) {
    const raw = sessionMatch[1];
    const count = WORD_NUMBERS[raw] ?? parseInt(raw, 10);
    if (Number.isFinite(count) && count >= 1 && count <= 60) {
      return { adopt: true, count };
    }
  }
  if (/\b(add|include|use|adopt|keep)\b.*\btarget\b/.test(lower)) {
    return { adopt: true };
  }
  return null;
}

function parseWhenCueFromUserText(text: string): string | null {
  const lower = text.toLowerCase();
  if (/\b(morning|mornings|before work|after waking)\b/.test(lower)) {
    return 'Weekday mornings';
  }
  if (/\b(after lunch|lunchtime|lunch break|midday)\b/.test(lower)) {
    return 'After lunch on weekdays';
  }
  if (/\b(evening|evenings|before bed|after work|wind down)\b/.test(lower)) {
    return 'Evening wind-down';
  }
  if (/\b(afternoon|mid-afternoon|work breaks?)\b/.test(lower)) {
    return 'Weekday afternoon work breaks';
  }
  return null;
}

function buildInitialDraftFromRealUserMessage(
  rawText: string,
  todayDateKey: string
): { draft: GoalDraftValues; novaReplies: string[] } {
  const base = createDefaultFirstGoalDraft(todayDateKey);
  const lower = rawText.toLowerCase();
  const parsedMinutes = parseMinutesFromUserText(rawText) ?? 3;
  const parsedDays = parseCycleDaysFromUserText(rawText) ?? 14;
  const parsedWhen = parseWhenCueFromUserText(rawText);

  const mentionsSeated = /\b(chair|seated|sit|sitting|desk)\b/.test(lower);
  const mentionsLaptop = /\b(laptop|computer|screen|typing|staring)\b/.test(lower);
  const mentionsUpperBack = /\b(upper back|hunch|hunching|slouch)\b/.test(lower);
  const mentionsWalk = /\b(walk|walking|stroll|steps)\b/.test(lower);

  if (mentionsWalk && !/\b(shoulder|neck|upper back)\b/.test(lower)) {
    const minutes = parsedMinutes === 3 ? 5 : parsedMinutes;
    const whenCue = parsedWhen ?? 'Weekday afternoon breaks';
    const draft: GoalDraftValues = {
      ...base,
      focus: 'Daily Gentle Walk Routine',
      whenCue,
      whatYouDo: `${minutes}-min gentle walk`,
      durationMinutes: minutes,
      movements: rebalanceMovementDurations(
        ['Easy warm-up stroll', 'Steady relaxed walk', 'Posture & breath cool-down'],
        minutes
      ),
      cycleLengthDays: parsedDays,
      seatedOnly: false,
    };
    return {
      draft,
      novaReplies: [
        `A short walk is one of the easiest ways to reset without changing your whole schedule.`,
        `For the next ${parsedDays} days, how about a ${minutes}-minute gentle walk during ${whenCue.toLowerCase()}, starting today? Around 8 sessions is a suggestion. Does that feel doable?`,
      ],
    };
  }

  const whenCue = parsedWhen ?? 'Weekday afternoon work breaks';
  const draft: GoalDraftValues = {
    ...base,
    whenCue,
    durationMinutes: parsedMinutes,
    whatYouDo: `${parsedMinutes}-min seated desk release`,
    movements: rebalanceMovementDurations(DEFAULT_MOVEMENT_NAMES, parsedMinutes),
    cycleLengthDays: parsedDays,
    seatedOnly: true,
  };

  let firstReply =
    'You can do this without leaving your chair. Let’s try a gentle upper trap stretch, a chest opener, and a wrist release.';
  if (!mentionsSeated && mentionsUpperBack) {
    firstReply =
      'Mid-afternoon upper-back tension builds up fast when you’re hunched over a desk. Adding a brief upper trap stretch, chest opener, and wrist release during your afternoon work breaks can help you reset.';
  } else if (!mentionsSeated && mentionsLaptop) {
    firstReply =
      'Long hours at a laptop can leave your neck and shoulders feeling locked up. A gentle upper trap stretch, a chest opener, and a wrist release can ease that tightness right at your desk.';
  }

  const secondReply = `For the next ${parsedDays} days, how about a ${parsedMinutes}-minute seated neck and shoulder release during your ${whenCue.toLowerCase()}, starting today? Around 8 sessions is a suggestion. Does that feel doable?`;

  return { draft, novaReplies: [firstReply, secondReply] };
}

function refineDraftFromUserText(
  current: GoalDraftValues,
  rawText: string
): { nextDraft: GoalDraftValues; novaReply: string } {
  const next = {
    ...current,
    movements: current.movements.map((m) => ({ ...m })),
  };
  const replyParts: string[] = [];

  const parsedMinutes = parseMinutesFromUserText(rawText);
  const parsedDays = parseCycleDaysFromUserText(rawText);
  const parsedTarget = parseTargetSessionsFromUserText(rawText);
  const parsedWhen = parseWhenCueFromUserText(rawText);
  const lower = rawText.toLowerCase();

  let changedWhen = false;
  if (parsedWhen && parsedWhen.toLowerCase() !== current.whenCue.toLowerCase()) {
    next.whenCue = parsedWhen;
    changedWhen = true;
  }

  if (parsedMinutes !== null) {
    next.durationMinutes = parsedMinutes;
    next.whatYouDo = replaceDurationInWhatYouDo(next.whatYouDo, parsedMinutes);
    next.movements = rebalanceMovementDurations(
      next.movements.map((m) => m.name),
      parsedMinutes
    );
    const seatedWord = next.seatedOnly ? 'seated ' : '';
    const whenLower = next.whenCue.toLowerCase();
    // Matches exact copy for 2-minute refinement:
    // "Let’s make it a 2-minute seated release for your weekday afternoon work breaks."
    replyParts.push(
      `Let’s make it a ${parsedMinutes}-minute ${seatedWord}release for your ${whenLower}.`
    );
  } else if (changedWhen) {
    replyParts.push(
      `Updated the timing to ${next.whenCue.toLowerCase()}. Check the draft below whenever you’re ready.`
    );
  }

  if (parsedDays !== null) {
    next.cycleLengthDays = parsedDays;
    replyParts.push(`I’ve set the cycle length to ${parsedDays} days.`);
  }

  if (parsedTarget !== null) {
    if (parsedTarget.adopt) {
      const count = parsedTarget.count ?? next.targetSessions ?? 8;
      next.adoptTargetSessions = true;
      next.targetSessions = count;
      next.suggestedTargetSessions = count;
      replyParts.push(`I’ve included the optional ${count}-session target in your draft.`);
    } else {
      next.adoptTargetSessions = false;
      replyParts.push('Left the practice target optional — no session target included.');
    }
  }

  if (replyParts.length === 0) {
    // Handle gentle focus or standing/seated adjustment without committing
    if (/\b(stand|standing)\b/.test(lower)) {
      next.seatedOnly = false;
      next.whatYouDo = next.whatYouDo.replace(/\bseated\s+/i, 'standing ');
      replyParts.push(
        `Switched the routine to standing in your draft. Review it below and confirm whenever it feels right.`
      );
    } else if (/\b(seat|seated|chair)\b/.test(lower)) {
      next.seatedOnly = true;
      if (!/seated/i.test(next.whatYouDo)) {
        next.whatYouDo = `${next.durationMinutes}-min seated desk release`;
      }
      replyParts.push(
        `Kept everything fully seated in your draft. Tap Start this plan whenever it looks good.`
      );
    } else {
      const cleaned = rawText.trim().replace(/[.!?]+$/, '');
      if (cleaned.length >= 4 && cleaned.length <= 64) {
        const titleCase = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
        next.focus = titleCase;
        replyParts.push(
          `I’ve updated the focus in your draft to “${titleCase}”. Nothing is saved until you confirm below.`
        );
      } else {
        replyParts.push(
          'I’ve noted that — you can also tap Edit plan on the draft card below to tweak any field before confirming.'
        );
      }
    }
  }

  return {
    nextDraft: next,
    novaReply: replyParts.join(' '),
  };
}

function formatSecondsCompact(seconds: number): string {
  if (seconds >= 60 && seconds % 60 === 0) {
    return `${seconds / 60} min`;
  }
  return `${seconds}s`;
}

type ThreadBubble = {
  id: string;
  sender: 'user' | 'nova';
  text: string;
};

interface FirstGoalNovaConversationProps {
  mode: 'create' | 'adjust';
  isPreviewMode: boolean;
  initialDraft: GoalDraftValues;
  onConfirmPlan: (draft: GoalDraftValues) => PlanNovaCommitResult;
  onClose: () => void;
  incomingTextEvent: PlanNovaChatTextEvent | null;
  onScrollToBottom?: () => void;
  onUpdateInputPlaceholder?: (placeholder: string) => void;
}

export const FirstGoalNovaConversation: React.FC<FirstGoalNovaConversationProps> = ({
  mode,
  isPreviewMode,
  initialDraft,
  onConfirmPlan,
  onClose,
  incomingTextEvent,
  onScrollToBottom,
  onUpdateInputPlaceholder,
}) => {
  const showPreviewSimulation = mode === 'create' && isPreviewMode;
  const [selectedPresetId, setSelectedPresetId] =
    useState<PreviewPromptPresetId>('seated_quick');

  const idCounterRef = useRef(1);
  const nextId = (prefix: string) => {
    idCounterRef.current += 1;
    return `${prefix}-${idCounterRef.current}`;
  };

  const buildPreviewMessages = (presetId: PreviewPromptPresetId): ThreadBubble[] => {
    const preset =
      FIRST_GOAL_PREVIEW_PRESETS.find((p) => p.id === presetId) ??
      FIRST_GOAL_PREVIEW_PRESETS[0];
    return [
      { id: `preview-usr-${preset.id}`, sender: 'user', text: preset.userText },
      { id: `preview-ai-1-${preset.id}`, sender: 'nova', text: preset.novaMessages[0] },
      { id: `preview-ai-2-${preset.id}`, sender: 'nova', text: preset.novaMessages[1] },
    ];
  };

  const [messages, setMessages] = useState<ThreadBubble[]>(() => {
    if (mode === 'adjust') {
      return [
        {
          id: 'adjust-goal-intro',
          sender: 'nova',
          text: `Here’s your current plan for ${initialDraft.focus}. Tell me what you’d like to adjust, or tap Edit plan below — nothing changes until you confirm.`,
        },
      ];
    }
    if (showPreviewSimulation) {
      return buildPreviewMessages('seated_quick');
    }
    return [
      {
        id: 'real-goal-intro',
        sender: 'nova',
        text: 'What would you like to focus on over the next couple of weeks? Tell me what feels tight or when a short break would help.',
      },
    ];
  });

  const [hasDraftCard, setHasDraftCard] = useState<boolean>(
    () => mode === 'adjust' || showPreviewSimulation
  );
  const [draft, setDraft] = useState<GoalDraftValues>(() => initialDraft);
  const draftRef = useRef<GoalDraftValues>(draft);
  draftRef.current = draft;

  const [isEditingInline, setIsEditingInline] = useState(false);
  const [movementsTextDraft, setMovementsTextDraft] = useState(() =>
    initialDraft.movements.map((m) => m.name).join(', ')
  );
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const lastHandledSeqRef = useRef<number>(incomingTextEvent?.seq ?? 0);

  const shouldScrollNextRef = useRef<boolean>(false);

  useEffect(() => {
    onUpdateInputPlaceholder?.(
      mode === 'adjust'
        ? 'Tell Nova what to adjust…'
        : hasDraftCard
        ? 'Tell Nova what to adjust…'
        : 'Tell Nova what feels tight…'
    );
  }, [hasDraftCard, mode, onUpdateInputPlaceholder]);

  useEffect(() => {
    if (!shouldScrollNextRef.current) return;
    shouldScrollNextRef.current = false;
    onScrollToBottom?.();
  }, [messages, hasDraftCard, isEditingInline, isConfirmed, onScrollToBottom]);

  // Switch between the 3 preview prompts (each preview displays ONLY the selected single user input & its reply)
  const handleSelectPreviewPreset = (presetId: PreviewPromptPresetId) => {
    if (isConfirmed) return;
    shouldScrollNextRef.current = false;
    setSelectedPresetId(presetId);
    setMessages(buildPreviewMessages(presetId));
    const resetDraft = createDefaultFirstGoalDraft(initialDraft.startsDateKey);
    setDraft(resetDraft);
    setMovementsTextDraft(resetDraft.movements.map((m) => m.name).join(', '));
    setHasDraftCard(true);
    setIsEditingInline(false);
    setErrorMsg(null);
  };

  // Handle user natural language input from Nova's bottom chat bar
  useEffect(() => {
    if (!incomingTextEvent || incomingTextEvent.seq <= lastHandledSeqRef.current) return;
    lastHandledSeqRef.current = incomingTextEvent.seq;
    const text = incomingTextEvent.text.trim();
    if (!text) return;

    setErrorMsg(null);
    shouldScrollNextRef.current = true;

    if (!hasDraftCard) {
      const built = buildInitialDraftFromRealUserMessage(
        text,
        draftRef.current.startsDateKey
      );
      setDraft(built.draft);
      setMovementsTextDraft(built.draft.movements.map((m) => m.name).join(', '));
      setHasDraftCard(true);
      setMessages((prev) => [
        ...prev,
        { id: nextId('usr'), sender: 'user', text },
        ...built.novaReplies.map((reply) => ({
          id: nextId('ai'),
          sender: 'nova' as const,
          text: reply,
        })),
      ]);
      return;
    }

    // Refine the SAME draft card in place while keeping prior chat messages intact
    const { nextDraft, novaReply } = refineDraftFromUserText(draftRef.current, text);
    setDraft(nextDraft);
    setMovementsTextDraft(nextDraft.movements.map((m) => m.name).join(', '));
    setIsConfirmed(false);
    setMessages((prev) => [
      ...prev,
      { id: nextId('usr'), sender: 'user', text },
      { id: nextId('ai'), sender: 'nova', text: novaReply },
    ]);
  }, [incomingTextEvent, hasDraftCard]);

  const handleDurationChangeInline = (nextMinutes: number) => {
    const safeMinutes = Math.max(1, Math.min(45, Math.round(nextMinutes)));
    setDraft((prev) => ({
      ...prev,
      durationMinutes: safeMinutes,
      whatYouDo: replaceDurationInWhatYouDo(prev.whatYouDo, safeMinutes),
      movements: rebalanceMovementDurations(
        prev.movements.map((m) => m.name),
        safeMinutes
      ),
    }));
  };

  const handleMovementsBlur = () => {
    const parsedNames = movementsTextDraft
      .split(/[,，\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    setDraft((prev) => ({
      ...prev,
      movements: rebalanceMovementDurations(parsedNames, prev.durationMinutes),
    }));
  };

  const handleConfirm = () => {
    setErrorMsg(null);
    const finalDraft: GoalDraftValues = {
      ...draft,
      focus: draft.focus.trim() || 'Daily Neck & Shoulder Relief',
      whenCue: draft.whenCue.trim() || 'Weekday afternoon work breaks',
      whatYouDo: draft.whatYouDo.trim() || `${draft.durationMinutes}-min seated desk release`,
      movements:
        draft.movements.length > 0
          ? draft.movements
          : rebalanceMovementDurations(DEFAULT_MOVEMENT_NAMES, draft.durationMinutes),
      cycleLengthDays: Math.max(3, Math.min(90, Math.round(draft.cycleLengthDays || 14))),
      startsDateKey:
        mode === 'create'
          ? toLocalDateKey(new Date())
          : draft.startsDateKey || toLocalDateKey(new Date()),
    };

    const result = onConfirmPlan(finalDraft);
    if (!result.ok) {
      setErrorMsg(result.error || 'Couldn’t save your plan right now. Please try again.');
      return;
    }

    setDraft(finalDraft);
    setIsEditingInline(false);
    shouldScrollNextRef.current = true;
    setIsConfirmed(true);
    setMessages((prev) => [
      ...prev,
      {
        id: nextId('ai-confirmed'),
        sender: 'nova',
        text:
          mode === 'adjust'
            ? `Saved your updates for ${finalDraft.focus}. Your Plan and Today picks are synced.`
            : `Your ${finalDraft.cycleLengthDays}-day plan is set, starting today. You’ll see ${finalDraft.focus} in Plan and woven into your Today picks.`,
      },
    ]);
  };

  const canConfirm = useMemo(
    () => draft.focus.trim().length > 0 && draft.whatYouDo.trim().length > 0,
    [draft.focus, draft.whatYouDo]
  );

  return (
    <div id="first-goal-nova-conversation" className="w-full space-y-3.5">
      {/* Preview-only switchable user prompt bar (hidden in real user flow and adjust mode) */}
      {showPreviewSimulation && !isConfirmed && (
        <div
          id="first-goal-preview-switcher"
          data-testid="first-goal-preview-switcher"
          className="rounded-[16px] bg-[#F6F5FA] border border-black/[0.05] px-3 py-2.5 space-y-1.5"
        >
          <p className="text-[11px] leading-[15px] font-medium text-[#7A748B]">
            Preview sample input
          </p>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Preview user inputs">
            {FIRST_GOAL_PREVIEW_PRESETS.map((preset) => {
              const isSelected = preset.id === selectedPresetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-testid={`preview-prompt-${preset.id}`}
                  onClick={() => handleSelectPreviewPreset(preset.id)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-[10px] text-[12px] leading-[16px] font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#51489A] text-white'
                      : 'bg-white text-[#524C63] border border-black/[0.07] hover:bg-[#EFEBF8]'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Conversation thread (preserves history verbatim) */}
      {messages.map((msg) =>
        msg.sender === 'user' ? (
          <div key={msg.id} className="flex flex-col items-end">
            <div
              data-testid="goal-chat-user-bubble"
              className="max-w-[85%] px-4 py-2.5 rounded-[20px] rounded-br-xs bg-[#5E5BAE] text-white shadow-[0_3px_12px_rgba(94,91,174,0.2)] font-medium text-[15px] leading-[22px]"
            >
              {msg.text}
            </div>
          </div>
        ) : (
          <div key={msg.id} className="flex flex-col items-start">
            <div
              data-testid="goal-chat-nova-bubble"
              className="max-w-[88%] px-4 py-2.5 rounded-[20px] rounded-bl-xs bg-[#F2F2F7]/90 text-[#1C1C1E] border border-black/[0.04] shadow-2xs text-[15px] leading-[22px]"
            >
              {msg.text}
            </div>
          </div>
        )
      )}

      {/* Editable Goal Draft Card (updated in place on natural language or inline edits) */}
      {hasDraftCard && (
        <div
          id="first-goal-draft-card"
          data-testid="goal-draft-card"
          className="w-full rounded-[20px] bg-white border border-black/[0.08] p-4 shadow-[0_2px_10px_rgba(28,28,45,0.04)] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14px] leading-[20px] font-semibold text-[#1C1C1E]">
              {isConfirmed ? 'Active plan' : 'Plan draft'}
            </p>
            {isConfirmed ? (
              <span className="inline-flex items-center gap-1 text-[12px] leading-[16px] font-semibold text-[#51489A]">
                <Check className="w-3.5 h-3.5 stroke-[2.4]" aria-hidden="true" />
                Saved
              </span>
            ) : (
              <span className="text-[12px] leading-[16px] text-[#7A748B]">
                Editable before starting
              </span>
            )}
          </div>

          {!isEditingInline ? (
            <dl className="divide-y divide-black/[0.06] text-[14px] leading-[20px]">
              <div className="py-2 first:pt-0 flex flex-col gap-0.5">
                <dt className="text-[12px] leading-[16px] font-medium text-[#7A748B]">Focus</dt>
                <dd
                  data-testid="draft-field-focus"
                  className="font-semibold text-[#1C1C1E] break-words"
                >
                  {draft.focus}
                </dd>
              </div>

              <div className="py-2 flex flex-col gap-0.5">
                <dt className="text-[12px] leading-[16px] font-medium text-[#7A748B]">When</dt>
                <dd
                  data-testid="draft-field-when"
                  className="text-[#302D3D] break-words"
                >
                  {draft.whenCue}
                </dd>
              </div>

              <div className="py-2 flex flex-col gap-0.5">
                <dt className="text-[12px] leading-[16px] font-medium text-[#7A748B]">
                  What you’ll do
                </dt>
                <dd
                  data-testid="draft-field-what"
                  className="text-[#302D3D] font-medium break-words"
                >
                  {draft.whatYouDo}
                </dd>
              </div>

              <div className="py-2 flex flex-col gap-1">
                <dt className="text-[12px] leading-[16px] font-medium text-[#7A748B]">
                  Movements
                </dt>
                <dd
                  data-testid="draft-field-movements"
                  className="text-[#302D3D] space-y-1"
                >
                  {draft.movements.map((move) => (
                    <div
                      key={move.name}
                      className="flex items-baseline justify-between gap-2 text-[13.5px] leading-[19px]"
                    >
                      <span>{move.name}</span>
                      <span className="text-[12px] text-[#7A748B] tabular-nums shrink-0">
                        {formatSecondsCompact(move.durationSeconds)}
                      </span>
                    </div>
                  ))}
                </dd>
              </div>

              <div className="py-2 grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-0.5">
                  <dt className="text-[12px] leading-[16px] font-medium text-[#7A748B]">Cycle</dt>
                  <dd
                    data-testid="draft-field-cycle"
                    className="text-[#302D3D] tabular-nums"
                  >
                    {draft.cycleLengthDays} days
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-[12px] leading-[16px] font-medium text-[#7A748B]">Starts</dt>
                  <dd data-testid="draft-field-starts" className="text-[#302D3D]">
                    {draft.startsLabel}
                  </dd>
                </div>
              </div>

              <div className="pt-2.5 pb-0.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <dt className="text-[12px] leading-[16px] font-medium text-[#7A748B]">
                      Practice target (optional)
                    </dt>
                    <dd
                      data-testid="draft-field-target"
                      className="text-[14px] leading-[20px] text-[#302D3D] mt-0.5"
                    >
                      {draft.adoptTargetSessions
                        ? `${draft.targetSessions} sessions`
                        : `Suggested: ${draft.suggestedTargetSessions} sessions`}
                    </dd>
                  </div>

                  {!isConfirmed && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={draft.adoptTargetSessions}
                      aria-label="Include optional practice target"
                      data-testid="draft-target-toggle"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          adoptTargetSessions: !prev.adoptTargetSessions,
                        }))
                      }
                      className={`min-h-[44px] px-3 rounded-[12px] text-[12px] leading-[16px] font-semibold transition-colors shrink-0 cursor-pointer ${
                        draft.adoptTargetSessions
                          ? 'bg-[#51489A] text-white'
                          : 'bg-[#F3F0FA] text-[#51489A] hover:bg-[#EAE5F7]'
                      }`}
                    >
                      {draft.adoptTargetSessions ? 'Included' : 'Include'}
                    </button>
                  )}
                </div>
              </div>
            </dl>
          ) : (
            <div data-testid="draft-inline-editor" className="space-y-3 pt-0.5">
              <div className="space-y-1">
                <label
                  htmlFor="draft-edit-focus"
                  className="block text-[12px] font-medium text-[#6F687B]"
                >
                  Focus
                </label>
                <input
                  id="draft-edit-focus"
                  type="text"
                  value={draft.focus}
                  onChange={(e) => setDraft((prev) => ({ ...prev, focus: e.target.value }))}
                  className="w-full min-h-[42px] px-3 rounded-[12px] bg-[#F7F6FA] border border-black/[0.08] text-[14px] text-[#1C1C1E] outline-none focus:border-[#51489A] focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="draft-edit-when"
                  className="block text-[12px] font-medium text-[#6F687B]"
                >
                  When
                </label>
                <input
                  id="draft-edit-when"
                  type="text"
                  value={draft.whenCue}
                  onChange={(e) => setDraft((prev) => ({ ...prev, whenCue: e.target.value }))}
                  className="w-full min-h-[42px] px-3 rounded-[12px] bg-[#F7F6FA] border border-black/[0.08] text-[14px] text-[#1C1C1E] outline-none focus:border-[#51489A] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-[1fr_92px] gap-2">
                <div className="space-y-1">
                  <label
                    htmlFor="draft-edit-what"
                    className="block text-[12px] font-medium text-[#6F687B]"
                  >
                    What you’ll do
                  </label>
                  <input
                    id="draft-edit-what"
                    type="text"
                    value={draft.whatYouDo}
                    onChange={(e) => setDraft((prev) => ({ ...prev, whatYouDo: e.target.value }))}
                    className="w-full min-h-[42px] px-3 rounded-[12px] bg-[#F7F6FA] border border-black/[0.08] text-[14px] text-[#1C1C1E] outline-none focus:border-[#51489A] focus:bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="draft-edit-minutes"
                    className="block text-[12px] font-medium text-[#6F687B]"
                  >
                    Minutes
                  </label>
                  <input
                    id="draft-edit-minutes"
                    type="number"
                    min={1}
                    max={45}
                    value={draft.durationMinutes}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (Number.isFinite(val) && val >= 1) {
                        handleDurationChangeInline(val);
                      }
                    }}
                    className="w-full min-h-[42px] px-3 rounded-[12px] bg-[#F7F6FA] border border-black/[0.08] text-[14px] text-[#1C1C1E] tabular-nums outline-none focus:border-[#51489A] focus:bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="draft-edit-movements"
                  className="block text-[12px] font-medium text-[#6F687B]"
                >
                  Movements (comma-separated)
                </label>
                <input
                  id="draft-edit-movements"
                  type="text"
                  value={movementsTextDraft}
                  onChange={(e) => setMovementsTextDraft(e.target.value)}
                  onBlur={handleMovementsBlur}
                  className="w-full min-h-[42px] px-3 rounded-[12px] bg-[#F7F6FA] border border-black/[0.08] text-[14px] text-[#1C1C1E] outline-none focus:border-[#51489A] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label
                    htmlFor="draft-edit-cycle"
                    className="block text-[12px] font-medium text-[#6F687B]"
                  >
                    Cycle (days)
                  </label>
                  <input
                    id="draft-edit-cycle"
                    type="number"
                    min={3}
                    max={90}
                    value={draft.cycleLengthDays}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (Number.isFinite(val) && val >= 1) {
                        setDraft((prev) => ({ ...prev, cycleLengthDays: val }));
                      }
                    }}
                    className="w-full min-h-[42px] px-3 rounded-[12px] bg-[#F7F6FA] border border-black/[0.08] text-[14px] text-[#1C1C1E] tabular-nums outline-none focus:border-[#51489A] focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="draft-edit-target"
                    className="block text-[12px] font-medium text-[#6F687B]"
                  >
                    Target sessions
                  </label>
                  <input
                    id="draft-edit-target"
                    type="number"
                    min={1}
                    max={60}
                    value={draft.targetSessions}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (Number.isFinite(val) && val >= 1) {
                        setDraft((prev) => ({
                          ...prev,
                          targetSessions: val,
                          suggestedTargetSessions: val,
                          adoptTargetSessions: true,
                        }));
                      }
                    }}
                    className="w-full min-h-[42px] px-3 rounded-[12px] bg-[#F7F6FA] border border-black/[0.08] text-[14px] text-[#1C1C1E] tabular-nums outline-none focus:border-[#51489A] focus:bg-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 min-h-[44px] cursor-pointer text-[13.5px] text-[#302D3D]">
                <input
                  type="checkbox"
                  checked={draft.adoptTargetSessions}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      adoptTargetSessions: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-[#51489A] rounded"
                />
                <span>Include {draft.targetSessions}-session practice target</span>
              </label>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-[12px] bg-[#FFF4F2] border border-[#F3CBC5] px-3 py-2 text-[13px] leading-[18px] text-[#9A3832]"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={handleConfirm}
                className="inline-flex items-center gap-1 shrink-0 font-semibold underline underline-offset-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retry
              </button>
            </div>
          )}

          {!isConfirmed ? (
            <div className="pt-1 space-y-2">
              <button
                type="button"
                data-testid="draft-start-plan-btn"
                disabled={!canConfirm}
                onClick={() => {
                  if (isEditingInline) handleMovementsBlur();
                  handleConfirm();
                }}
                className={`w-full min-h-[46px] px-4 rounded-[14px] text-[15px] font-semibold transition-colors ${
                  canConfirm
                    ? 'bg-[#51489A] hover:bg-[#453D88] text-white cursor-pointer'
                    : 'bg-[#E5E5EA] text-[#8E8E93] cursor-not-allowed'
                }`}
              >
                {mode === 'adjust' ? 'Save changes' : 'Start this plan'}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="draft-edit-plan-btn"
                  onClick={() => {
                    if (isEditingInline) {
                      handleMovementsBlur();
                    } else {
                      shouldScrollNextRef.current = true;
                    }
                    setIsEditingInline((prev) => !prev);
                  }}
                  className="min-h-[44px] px-3 rounded-[14px] bg-[#EFEBF8] hover:bg-[#E6DFF6] text-[#51489A] text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5 stroke-[2]" aria-hidden="true" />
                  <span>{isEditingInline ? 'Done editing' : 'Edit plan'}</span>
                </button>
                <button
                  type="button"
                  data-testid="draft-not-now-btn"
                  onClick={onClose}
                  className="min-h-[44px] px-3 rounded-[14px] border border-black/[0.09] bg-white hover:bg-[#F5F5F7] text-[#4C475B] text-[14px] font-semibold transition-colors cursor-pointer"
                >
                  Not now
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-1">
              <button
                type="button"
                data-testid="draft-done-btn"
                onClick={onClose}
                className="w-full min-h-[44px] px-4 rounded-[14px] bg-[#51489A] hover:bg-[#453D88] text-white text-[15px] font-semibold transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
