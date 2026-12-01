/**
 * Lightweight Apple Health / HealthKit bridge helper for iOS WebView & web preview environments.
 * Detects whether native HealthKit authorization/settings APIs are callable in the current runtime.
 */

const APPLE_HEALTH_CONNECTED_STORAGE_KEY = 'genki.plan.appleHealthConnected.v1';
const PREVIEW_APPLE_HEALTH_CONNECTED_PREFIX = 'genki.plan.appleHealthConnected.preview.v1.';

interface NativeHealthKitBridge {
  requestAuthorization?: () => Promise<{ authorized?: boolean; connected?: boolean } | boolean>;
  manageAccess?: () => Promise<{ connected?: boolean } | void>;
  openHealthSettings?: () => Promise<void> | void;
  getAuthorizationStatus?: () => Promise<{ connected?: boolean } | boolean> | boolean;
}

interface WebkitMessageHandler {
  postMessage: (payload: Record<string, unknown>) => unknown;
}

interface GlobalWithHealthKit {
  GenkiHealthKit?: NativeHealthKitBridge;
  HealthKit?: NativeHealthKitBridge;
  webkit?: {
    messageHandlers?: {
      healthKit?: WebkitMessageHandler;
      appleHealth?: WebkitMessageHandler;
    };
  };
  Capacitor?: {
    Plugins?: {
      HealthKit?: NativeHealthKitBridge;
    };
  };
}

function getHealthStorageKey(previewProfileId?: string | null): string {
  if (previewProfileId) {
    return `${PREVIEW_APPLE_HEALTH_CONNECTED_PREFIX}${previewProfileId.trim().toLowerCase()}`;
  }
  return APPLE_HEALTH_CONNECTED_STORAGE_KEY;
}

export function isHealthKitAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const g = window as unknown as GlobalWithHealthKit;
  if (g.GenkiHealthKit?.requestAuthorization) return true;
  if (g.HealthKit?.requestAuthorization) return true;
  if (g.Capacitor?.Plugins?.HealthKit?.requestAuthorization) return true;
  if (g.webkit?.messageHandlers?.healthKit?.postMessage) return true;
  if (g.webkit?.messageHandlers?.appleHealth?.postMessage) return true;
  return false;
}

export function loadAppleHealthConnected(previewProfileId?: string | null): boolean {
  if (!isHealthKitAvailable()) return false;
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(getHealthStorageKey(previewProfileId)) === 'true';
  } catch {
    return false;
  }
}

export function saveAppleHealthConnected(
  connected: boolean,
  previewProfileId?: string | null
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      getHealthStorageKey(previewProfileId),
      connected ? 'true' : 'false'
    );
  } catch {
    // Ignore storage failures
  }
}

export async function requestAppleHealthAuthorization(): Promise<{
  ok: boolean;
  connected: boolean;
  unavailable?: boolean;
}> {
  if (!isHealthKitAvailable()) {
    return { ok: false, connected: false, unavailable: true };
  }

  const g = window as unknown as GlobalWithHealthKit;
  const bridge =
    g.GenkiHealthKit ?? g.HealthKit ?? g.Capacitor?.Plugins?.HealthKit;

  if (bridge?.requestAuthorization) {
    const res = await bridge.requestAuthorization();
    const connected =
      typeof res === 'boolean'
        ? res
        : Boolean(res?.connected ?? res?.authorized ?? false);
    return { ok: true, connected };
  }

  const handler =
    g.webkit?.messageHandlers?.healthKit ?? g.webkit?.messageHandlers?.appleHealth;
  if (handler?.postMessage) {
    const res = await Promise.resolve(
      handler.postMessage({ action: 'requestAuthorization' })
    );
    const connected =
      typeof res === 'boolean'
        ? res
        : typeof res === 'object' && res !== null
        ? Boolean(
            (res as { connected?: boolean; authorized?: boolean }).connected ??
              (res as { authorized?: boolean }).authorized
          )
        : true;
    return { ok: true, connected };
  }

  return { ok: false, connected: false, unavailable: true };
}

export async function manageAppleHealthAccess(): Promise<{
  ok: boolean;
  connected?: boolean;
  unavailable?: boolean;
}> {
  if (!isHealthKitAvailable()) {
    return { ok: false, unavailable: true };
  }

  const g = window as unknown as GlobalWithHealthKit;
  const bridge =
    g.GenkiHealthKit ?? g.HealthKit ?? g.Capacitor?.Plugins?.HealthKit;

  if (bridge?.manageAccess) {
    const res = await bridge.manageAccess();
    return {
      ok: true,
      connected: typeof res === 'object' && res !== null && 'connected' in res
        ? Boolean(res.connected)
        : undefined,
    };
  }

  if (bridge?.openHealthSettings) {
    await bridge.openHealthSettings();
    return { ok: true };
  }

  if (bridge?.requestAuthorization) {
    const res = await bridge.requestAuthorization();
    const connected =
      typeof res === 'boolean'
        ? res
        : Boolean(res?.connected ?? res?.authorized ?? true);
    return { ok: true, connected };
  }

  const handler =
    g.webkit?.messageHandlers?.healthKit ?? g.webkit?.messageHandlers?.appleHealth;
  if (handler?.postMessage) {
    await Promise.resolve(handler.postMessage({ action: 'manageAccess' }));
    return { ok: true };
  }

  return { ok: false, unavailable: true };
}

export type AppleHealthRecordType = 'mindful_session' | 'workout';

export interface AppleHealthSessionSyncInput {
  sessionId: string;
  title: string;
  activityCategory: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
}

/**
 * Classifies a completed Genki session for Apple Health writing:
 * - Breathing / mindfulness sessions -> 'mindful_session' (HKCategoryTypeIdentifierMindfulSession)
 * - Eligible physical movement sessions -> 'workout' (HKWorkout)
 * - Rest / empty / sub-30s micro fragments -> null (still saved locally in Genki)
 */
export function classifySessionForAppleHealth(
  input: AppleHealthSessionSyncInput
): AppleHealthRecordType | null {
  if (!Number.isFinite(input.durationSeconds) || input.durationSeconds < 30) {
    return null;
  }
  const cat = input.activityCategory.trim().toLowerCase();
  const title = input.title.trim().toLowerCase();
  if (cat === 'rest') return null;

  if (
    cat === 'breathing' ||
    cat === 'mindfulness' ||
    /\b(breath|breathing|body scan|mindful|meditat)\b/.test(title)
  ) {
    return 'mindful_session';
  }

  return 'workout';
}

/**
 * Best-effort native Apple Health sync for eligible sessions.
 * Genki's own local session store is always saved independently regardless of HealthKit state.
 */
export async function syncEligibleSessionToAppleHealth(
  input: AppleHealthSessionSyncInput,
  previewProfileId?: string | null
): Promise<{ synced: boolean; recordType: AppleHealthRecordType | null }> {
  const recordType = classifySessionForAppleHealth(input);
  if (!recordType) {
    return { synced: false, recordType: null };
  }
  if (!isHealthKitAvailable() || !loadAppleHealthConnected(previewProfileId)) {
    return { synced: false, recordType };
  }

  const g = window as unknown as GlobalWithHealthKit & {
    GenkiHealthKit?: NativeHealthKitBridge & {
      saveSession?: (payload: Record<string, unknown>) => Promise<boolean | { saved?: boolean }>;
    };
  };

  try {
    if (g.GenkiHealthKit?.saveSession) {
      const res = await g.GenkiHealthKit.saveSession({
        recordType,
        ...input,
      });
      const synced = typeof res === 'boolean' ? res : Boolean(res?.saved ?? true);
      return { synced, recordType };
    }

    const handler =
      g.webkit?.messageHandlers?.healthKit ?? g.webkit?.messageHandlers?.appleHealth;
    if (handler?.postMessage) {
      await Promise.resolve(
        handler.postMessage({
          action: 'saveSession',
          recordType,
          ...input,
        })
      );
      return { synced: true, recordType };
    }
  } catch {
    return { synced: false, recordType };
  }

  return { synced: false, recordType };
}

