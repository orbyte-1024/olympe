import { Colors } from '@/constants/theme';

import type { AtlasAccessibilitySettings } from './atlas-accessibility';

export type AtlasTheme = {
  text: string;
  background: string;
  backgroundElement: string;
  backgroundSelected: string;
  textSecondary: string;
  border: string;
  brand: string;
  brandSoft: string;
  brandText: string;
  success: string;
  danger: string;
};

export function getAtlasTheme(
  contrast: AtlasAccessibilitySettings['contrast'],
  systemScheme: 'light' | 'dark' | null | undefined,
): AtlasTheme {
  if (contrast === 'high') {
    return {
      text: '#000000',
      background: '#ffffff',
      backgroundElement: '#ffffff',
      backgroundSelected: '#000000',
      textSecondary: '#1f1f1f',
      border: '#000000',
      brand: '#004aad',
      brandSoft: '#eaf2ff',
      brandText: '#ffffff',
      success: '#005a2b',
      danger: '#a40000',
    };
  }
  const dark = contrast === 'dark' || systemScheme === 'dark';
  const base = Colors[dark ? 'dark' : 'light'];
  return {
    ...base,
    border: base.backgroundSelected,
    brand: '#3c87f7',
    brandSoft: dark ? '#1c2b43' : '#eaf2ff',
    brandText: dark ? '#111111' : '#ffffff',
    success: dark ? '#75d39b' : '#087443',
    danger: dark ? '#ff8b8b' : '#b42318',
  };
}

export function atlasTextStyle(
  settings: AtlasAccessibilitySettings,
  fontSize: number,
) {
  const scale = settings.textSize === 's' ? 0.9 : settings.textSize === 'l' ? 1.2 : 1;
  return {
    fontSize: fontSize * scale,
    letterSpacing: settings.dyslexiaFont ? 0.35 : 0,
    lineHeight: fontSize * scale * (settings.dyslexiaFont ? 1.7 : 1.45),
    fontFamily: settings.dyslexiaFont ? 'AtkinsonHyperlegible_400Regular' : undefined,
  } as const;
}
