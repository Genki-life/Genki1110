import { RoutineAnchorOptionId } from './onboardingStore';

export type PostGoalSetupStepId = 'reminder' | 'widget' | 'apple_health';

export type ReminderSetupStatus = 'pending' | 'enabled' | 'denied' | 'skipped';
export type ReminderFrequency = 'weekdays' | 'everyday';

export type WidgetSetupStatus = 'pending' | 'guide_done' | 'maybe_later';

export type AppleHealthSetupStatus = 'pending' | 'connected' | 'denied' | 'not_now';

export interface PostGoalReminderState {
  status: ReminderSetupStatus;
  /** 24-hour HH:MM string, e.g. '15:00' */
  time24: string;
  frequency: ReminderFrequency;
  simulatedInWebPreview: boolean;
  updatedAt: string | null;
}

export interface PostGoalWidgetState {
  status: WidgetSetupStatus;
  /** True only when user completes/views the guide and taps Done */
  guideCompleted: boolean;
  /**
   * Native-confirmed widget installation state ONLY.
   * Remains null unless a native iOS widget bridge confirms installation status.
   */
  nativeAddedConfirmed: boolean | null;
  updatedAt: string | null;
}

export interface PostGoalAppleHealthState {
  status: AppleHealthSetupStatus;
  simulatedInWebPreview: boolean;
  updatedAt: string | null;
}

export interface PostGoalSetupState {
  version: 1;
  reminder: PostGoalReminderState;
  widget: PostGoalWidgetState;
  appleHealth: PostGoalAppleHealthState;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string;
}

export const POST_GOAL_SETUP_STORAGE_KEY = 'genki.postGoalSetup.v1';
const PREVIEW_POST_GOAL_SETUP_PREFIX = 'genki.preview.postGoalSetup.v1.';

function getStorageKey(previewProfileId?: string | null): string {
  if (previewProfileId) {
    return `${PREVIEW_POST_GOAL_SETUP_PREFIX}${previewProfileId.trim().toLowerCase()}`;
  }
  return POST_GOAL_SETUP_STORAGE_KEY;
}

export function isValidTime24(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function formatTime12Hour(time24: string): string {
  if (!isValidTime24(time24)) return '3:00 PM';
  const [hhRaw, mm] = time24.split(':');
  const hh = Number(hhRaw);
  const period = hh >= 12 ? 'PM' : 'AM';
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${mm} ${period}`;
}

export function deriveDefaultReminderFromContext(
  whenCue?: string | null,
  anchorIds?: RoutineAnchorOptionId[] | null
): { time24: string; frequency: ReminderFrequency; contextHint: string } {
  const cue = (whenCue ?? '').trim().toLowerCase();

  if (cue) {
    if (/\b(afternoon|work\s*break|desk|lunch|mid-?day)\b/.test(cue)) {
      return {
        time24: '15:00',
        frequency: /\b(every\s*day|daily|weekend)\b/.test(cue) ? 'everyday' : 'weekdays',
        contextHint: whenCue?.trim() || 'Weekday afternoon work breaks',
      };
    }
    if (/\b(wak|morning|breakfast|start of day)\b/.test(cue)) {
      return {
        time24: '08:00',
        frequency: /\bweekday\b/.test(cue) ? 'weekdays' : 'everyday',
        contextHint: whenCue?.trim() || 'After waking up',
      };
    }
    if (/\b(coffee|tea|mid-?morning)\b/.test(cue)) {
      return {
        time24: '10:30',
        frequency: /\b(every\s*day|daily)\b/.test(cue) ? 'everyday' : 'weekdays',
        contextHint: whenCue?.trim() || 'During a coffee or tea break',
      };
    }
    if (/\b(laptop|after work|commute|evening|dinner)\b/.test(cue)) {
      return {
        time24: '18:00',
        frequency: /\b(every\s*day|daily)\b/.test(cue) ? 'everyday' : 'weekdays',
        contextHint: whenCue?.trim() || 'After closing your laptop',
      };
    }
    if (/\b(bed|night|sleep|wind\s*down)\b/.test(cue)) {
      return {
        time24: '21:30',
        frequency: 'everyday',
        contextHint: whenCue?.trim() || 'Before bed',
      };
    }
  }

  const concreteAnchors = (anchorIds ?? []).filter((id) => id !== 'decide_later');
  const primaryAnchor = concreteAnchors[0];
  switch (primaryAnchor) {
    case 'after_waking':
      return { time24: '08:00', frequency: 'everyday', contextHint: 'After waking up' };
    case 'coffee_tea_break':
      return { time24: '10:30', frequency: 'weekdays', contextHint: 'During a coffee or tea break' };
    case 'work_break':
      return { time24: '15:00', frequency: 'weekdays', contextHint: 'Weekday afternoon work breaks' };
    case 'after_closing_laptop':
      return { time24: '18:00', frequency: 'weekdays', contextHint: 'After closing your laptop' };
    case 'before_bed':
      return { time24: '21:30', frequency: 'everyday', contextHint: 'Before bed' };
    default:
      return { time24: '15:00', frequency: 'weekdays', contextHint: 'Weekday afternoon work breaks' };
  }
}

export function createInitialPostGoalSetupState(
  whenCue?: string | null,
  anchorIds?: RoutineAnchorOptionId[] | null
): PostGoalSetupState {
  const defaults = deriveDefaultReminderFromContext(whenCue, anchorIds);
  const nowIso = new Date().toISOString();
  return {
    version: 1,
    reminder: {
      status: 'pending',
      time24: defaults.time24,
      frequency: defaults.frequency,
      simulatedInWebPreview: false,
      updatedAt: null,
    },
    widget: {
      status: 'pending',
      guideCompleted: false,
      nativeAddedConfirmed: getNativeWidgetAddedStatus(),
      updatedAt: null,
    },
    appleHealth: {
      status: 'pending',
      simulatedInWebPreview: false,
      updatedAt: null,
    },
    startedAt: null,
    completedAt: null,
    updatedAt: nowIso,
  };
}

function isValidReminderStatus(val: unknown): val is ReminderSetupStatus {
  return val === 'pending' || val === 'enabled' || val === 'denied' || val === 'skipped';
}

function isValidWidgetStatus(val: unknown): val is WidgetSetupStatus {
  return val === 'pending' || val === 'guide_done' || val === 'maybe_later';
}

function isValidAppleHealthStatus(val: unknown): val is AppleHealthSetupStatus {
  return val === 'pending' || val === 'connected' || val === 'denied' || val === 'not_now';
}

export function getNextPendingSetupStep(state: PostGoalSetupState): PostGoalSetupStepId | null {
  if (state.reminder.status === 'pending') return 'reminder';
  if (state.widget.status === 'pending') return 'widget';
  if (state.appleHealth.status === 'pending') return 'apple_health';
  return null;
}

export function isPostGoalSetupComplete(state: PostGoalSetupState): boolean {
  return getNextPendingSetupStep(state) === null;
}

export function hasPostGoalSetupStarted(state: PostGoalSetupState): boolean {
  return (
    state.startedAt !== null ||
    state.reminder.status !== 'pending' ||
    state.widget.status !== 'pending' ||
    state.appleHealth.status !== 'pending'
  );
}

export function loadPostGoalSetupState(previewProfileId?: string | null): PostGoalSetupState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialPostGoalSetupState();
  }
  try {
    const raw = window.localStorage.getItem(getStorageKey(previewProfileId));
    if (!raw) {
      return createInitialPostGoalSetupState();
    }
    const parsed = JSON.parse(raw) as Partial<PostGoalSetupState> | null;
    if (!parsed || typeof parsed !== 'object') {
      return createInitialPostGoalSetupState();
    }
    const fallback = createInitialPostGoalSetupState();
    const nativeWidgetStatus = getNativeWidgetAddedStatus();

    return {
      version: 1,
      reminder: {
        status: isValidReminderStatus(parsed.reminder?.status)
          ? parsed.reminder.status
          : 'pending',
        time24: isValidTime24(parsed.reminder?.time24)
          ? parsed.reminder.time24
          : fallback.reminder.time24,
        frequency:
          parsed.reminder?.frequency === 'everyday' || parsed.reminder?.frequency === 'weekdays'
            ? parsed.reminder.frequency
            : fallback.reminder.frequency,
        simulatedInWebPreview: parsed.reminder?.simulatedInWebPreview === true,
        updatedAt:
          typeof parsed.reminder?.updatedAt === 'string' ? parsed.reminder.updatedAt : null,
      },
      widget: {
        status: isValidWidgetStatus(parsed.widget?.status) ? parsed.widget.status : 'pending',
        guideCompleted: parsed.widget?.guideCompleted === true,
        nativeAddedConfirmed:
          nativeWidgetStatus !== null
            ? nativeWidgetStatus
            : typeof parsed.widget?.nativeAddedConfirmed === 'boolean'
            ? parsed.widget.nativeAddedConfirmed
            : null,
        updatedAt: typeof parsed.widget?.updatedAt === 'string' ? parsed.widget.updatedAt : null,
      },
      appleHealth: {
        status: isValidAppleHealthStatus(parsed.appleHealth?.status)
          ? parsed.appleHealth.status
          : 'pending',
        simulatedInWebPreview: parsed.appleHealth?.simulatedInWebPreview === true,
        updatedAt:
          typeof parsed.appleHealth?.updatedAt === 'string'
            ? parsed.appleHealth.updatedAt
            : null,
      },
      startedAt: typeof parsed.startedAt === 'string' ? parsed.startedAt : null,
      completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : null,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : fallback.updatedAt,
    };
  } catch {
    return createInitialPostGoalSetupState();
  }
}

export function savePostGoalSetupState(
  state: PostGoalSetupState,
  previewProfileId?: string | null
): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.setItem(getStorageKey(previewProfileId), JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function resetPostGoalSetupState(previewProfileId?: string | null): PostGoalSetupState {
  const fresh = createInitialPostGoalSetupState();
  savePostGoalSetupState(fresh, previewProfileId);
  return fresh;
}

// ---------------------------------------------------------------------------
// Native Capability Bridges (Notifications & Home Screen Widget Confirmation)
// ---------------------------------------------------------------------------

interface NativeNotificationsBridge {
  requestPermission?: () => Promise<{ granted?: boolean; authorized?: boolean } | boolean>;
  scheduleDailyReminder?: (payload: {
    time24: string;
    frequency: ReminderFrequency;
  }) => Promise<{ scheduled?: boolean } | boolean> | void;
}

interface NativeWidgetBridge {
  isWidgetInstalled?: () => boolean | Promise<boolean>;
  getWidgetStatus?: () => { installed?: boolean } | boolean;
}

interface GlobalWithNativeSetupBridges {
  GenkiNotifications?: NativeNotificationsBridge;
  GenkiWidget?: NativeWidgetBridge;
  webkit?: {
    messageHandlers?: {
      notifications?: { postMessage: (payload: Record<string, unknown>) => unknown };
      genkiWidget?: { postMessage: (payload: Record<string, unknown>) => unknown };
    };
  };
  Capacitor?: {
    Plugins?: {
      LocalNotifications?: NativeNotificationsBridge;
    };
  };
}

export function isNativeNotificationBridgeAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const g = window as unknown as GlobalWithNativeSetupBridges;
  if (g.GenkiNotifications?.requestPermission) return true;
  if (g.Capacitor?.Plugins?.LocalNotifications?.requestPermission) return true;
  if (g.webkit?.messageHandlers?.notifications?.postMessage) return true;
  return false;
}

export async function requestNativeNotificationPermission(payload: {
  time24: string;
  frequency: ReminderFrequency;
}): Promise<{ ok: boolean; granted: boolean; native: boolean }> {
  if (typeof window === 'undefined') {
    return { ok: false, granted: false, native: false };
  }
  const g = window as unknown as GlobalWithNativeSetupBridges;
  const bridge = g.GenkiNotifications ?? g.Capacitor?.Plugins?.LocalNotifications;

  if (bridge?.requestPermission) {
    try {
      const res = await bridge.requestPermission();
      const granted =
        typeof res === 'boolean'
          ? res
          : Boolean(res?.granted ?? res?.authorized ?? false);
      if (granted && bridge.scheduleDailyReminder) {
        await Promise.resolve(bridge.scheduleDailyReminder(payload));
      }
      return { ok: true, granted, native: true };
    } catch {
      return { ok: false, granted: false, native: true };
    }
  }

  const handler = g.webkit?.messageHandlers?.notifications;
  if (handler?.postMessage) {
    try {
      const res = await Promise.resolve(
        handler.postMessage({
          action: 'requestAndScheduleReminder',
          time24: payload.time24,
          frequency: payload.frequency,
        })
      );
      const granted =
        typeof res === 'boolean'
          ? res
          : typeof res === 'object' && res !== null
          ? Boolean(
              (res as { granted?: boolean; authorized?: boolean }).granted ??
                (res as { authorized?: boolean }).authorized
            )
          : true;
      return { ok: true, granted, native: true };
    } catch {
      return { ok: false, granted: false, native: true };
    }
  }

  return { ok: false, granted: false, native: false };
}

export function getNativeWidgetAddedStatus(): boolean | null {
  if (typeof window === 'undefined') return null;
  const g = window as unknown as GlobalWithNativeSetupBridges;
  try {
    if (g.GenkiWidget?.getWidgetStatus) {
      const status = g.GenkiWidget.getWidgetStatus();
      if (typeof status === 'boolean') return status;
      if (status && typeof status === 'object' && typeof status.installed === 'boolean') {
        return status.installed;
      }
    }
    if (g.GenkiWidget?.isWidgetInstalled) {
      const res = g.GenkiWidget.isWidgetInstalled();
      if (typeof res === 'boolean') return res;
    }
  } catch {
    return null;
  }
  return null;
}
