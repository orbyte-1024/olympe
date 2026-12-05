import AsyncStorage from '@react-native-async-storage/async-storage';
import { atlasLocaleSchema, type AtlasLocale } from '@olympe/contracts';
import { useSyncExternalStore } from 'react';

import { detectAtlasLocale } from './atlas-i18n';

export type TextSize = 's' | 'm' | 'l';
export type ContrastMode = 'normal' | 'high' | 'dark';
export type ColorPalette = 'neutral' | 'protanopia' | 'deuteranopia' | 'tritanopia';

export type AtlasAccessibilitySettings = {
  locale: AtlasLocale;
  textSize: TextSize;
  contrast: ContrastMode;
  dyslexiaFont: boolean;
  reduceMotion: boolean;
  allowCellularDownloads: boolean;
  palette: ColorPalette;
};

type Snapshot = {
  settings: AtlasAccessibilitySettings;
  ready: boolean;
  error: 'load' | 'save' | null;
};

const KEY = 'couloir:preferences';
const INITIAL: Snapshot = {
  settings: {
    locale: detectAtlasLocale(),
    textSize: 'm',
    contrast: 'normal',
    dyslexiaFont: false,
    reduceMotion: false,
    allowCellularDownloads: false,
    palette: 'neutral',
  },
  ready: false,
  error: null,
};

const listeners = new Set<() => void>();
let snapshot = INITIAL;
let loading = false;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseSettings(value: unknown): AtlasAccessibilitySettings {
  if (!isRecord(value)) {
    throw new Error('Stored accessibility preferences are not an object.');
  }
  const contrast =
    value.contrastMode === 'high' || value.contrast === true
      ? 'high'
      : value.contrastMode === 'dark'
        ? 'dark'
        : 'normal';
  const palette =
    value.palette === 'protanopia' ||
    value.palette === 'deuteranopia' ||
    value.palette === 'tritanopia'
      ? value.palette
      : 'neutral';

  return {
    locale: atlasLocaleSchema.parse(value.locale ?? INITIAL.settings.locale),
    textSize:
      value.textSize === 's' || value.textSize === 'l' ? value.textSize : 'm',
    contrast,
    dyslexiaFont: value.dyslexiaFont === true,
    reduceMotion: value.reduceMotion === true,
    allowCellularDownloads: value.allowCellularDownloads === true,
    palette,
  };
}

function publish(next: Snapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function load() {
  if (loading) return;
  loading = true;
  void AsyncStorage.getItem(KEY)
    .then((stored) => {
      if (snapshot.ready) return;
      if (stored === null) {
        publish({ ...snapshot, ready: true });
        return;
      }
      try {
        publish({
          settings: parseSettings(JSON.parse(stored) as unknown),
          ready: true,
          error: null,
        });
      } catch {
        publish({
          ...snapshot,
          ready: true,
          error: 'load',
        });
      }
    })
    .catch(() => {
      publish({
        ...snapshot,
        ready: true,
        error: 'load',
      });
    });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  load();
  return () => listeners.delete(listener);
}

export function getAtlasAccessibilitySnapshot(): Snapshot {
  return snapshot;
}

export async function setAtlasAccessibility(
  patch: Partial<AtlasAccessibilitySettings>,
): Promise<void> {
  const settings = { ...snapshot.settings, ...patch };
  publish({ settings, ready: true, error: null });
  try {
    const stored = await AsyncStorage.getItem(KEY);
    const previous: Record<string, unknown> = stored
      ? (JSON.parse(stored) as Record<string, unknown>)
      : {};
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify({
        ...previous,
        locale: settings.locale,
        textSize: settings.textSize,
        contrast: settings.contrast === 'high',
        contrastMode: settings.contrast,
        dyslexiaFont: settings.dyslexiaFont,
        reduceMotion: settings.reduceMotion,
        allowCellularDownloads: settings.allowCellularDownloads,
        palette: settings.palette,
      }),
    );
  } catch {
    publish({
      ...snapshot,
      error: 'save',
    });
  }
}

export function useAtlasAccessibility(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => INITIAL);
}
