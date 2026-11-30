import novaStaticAvatarImg from '../assets/images/nova-static-avatar.png';

export type AvatarDisplayMode = '3d' | 'static' | 'none';

export const AVATAR_DISPLAY_MODE_STORAGE_KEY = 'genki.avatarDisplayMode.v1';

export const STATIC_NOVA_IMAGE_SRC = novaStaticAvatarImg;

export const AVATAR_DISPLAY_MODE_OPTIONS: ReadonlyArray<{
  value: AvatarDisplayMode;
  label: string;
}> = [
  { value: 'static', label: 'Static avatar' },
  { value: 'none', label: 'No avatar' },
  { value: '3d', label: '3D avatar' },
];

export function isValidAvatarDisplayMode(value: unknown): value is AvatarDisplayMode {
  return value === '3d' || value === 'static' || value === 'none';
}

export function loadAvatarDisplayMode(): AvatarDisplayMode {
  if (typeof window === 'undefined') return '3d';
  try {
    const raw = window.localStorage.getItem(AVATAR_DISPLAY_MODE_STORAGE_KEY);
    if (isValidAvatarDisplayMode(raw)) {
      return raw;
    }
  } catch {
    // Storage unavailable — fall back to default 3D mode
  }
  return '3d';
}

export function saveAvatarDisplayMode(mode: AvatarDisplayMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AVATAR_DISPLAY_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota / security errors
  }
}
