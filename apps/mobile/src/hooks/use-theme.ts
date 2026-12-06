/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAtlasAccessibility } from '@/lib/atlas-accessibility';
import { getAtlasTheme } from '@/lib/atlas-theme';

/** The system light or dark theme, overridden by the contrast chosen in the reading settings. */
export function useTheme() {
  const scheme = useColorScheme();
  const { settings } = useAtlasAccessibility();
  return getAtlasTheme(settings.contrast, scheme);
}
