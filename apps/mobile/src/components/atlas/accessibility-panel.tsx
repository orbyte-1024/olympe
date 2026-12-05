import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { AtlasLocale } from '@olympe/contracts';
import {
  setAtlasAccessibility,
  useAtlasAccessibility,
  type ContrastMode,
  type TextSize,
} from '@/lib/atlas-accessibility';
import { atlasMessage } from '@/lib/atlas-i18n';
import { atlasTextStyle, type AtlasTheme } from '@/lib/atlas-theme';

const LOCALES: readonly AtlasLocale[] = ['en', 'fr', 'mg'];
const TEXT_SIZES: readonly TextSize[] = ['s', 'm', 'l'];
const CONTRASTS: readonly ContrastMode[] = ['normal', 'high', 'dark'];

export function AccessibilityPanel({ theme }: { theme: AtlasTheme }) {
  const { settings, error } = useAtlasAccessibility();
  const [expanded, setExpanded] = useState(false);
  const t = (key: string) => atlasMessage(settings.locale, key);
  const labelStyle = [styles.label, atlasTextStyle(settings, 14), { color: theme.text }];

  function selectedButton(label: string, selected: boolean, action: () => void) {
    return (
      <Pressable
        key={label}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={action}
        style={[
          styles.option,
          {
            backgroundColor: selected ? theme.brand : theme.background,
            borderColor: selected ? theme.brand : theme.border,
          },
        ]}
      >
        <Text
          style={[
            atlasTextStyle(settings, 13),
            { color: selected ? theme.brandText : theme.text, fontWeight: '600' },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={[styles.root, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
        style={styles.heading}
      >
        <Text style={[atlasTextStyle(settings, 16), { color: theme.text, fontWeight: '700' }]}>
          {t('accessibility.title')}
        </Text>
        <Text style={[atlasTextStyle(settings, 14), { color: theme.textSecondary }]}>
          {expanded ? '−' : '+'}
        </Text>
      </Pressable>
      {expanded && (
        <View style={styles.content}>
          <Text style={labelStyle}>{t('accessibility.language')}</Text>
          <View style={styles.options}>
            {LOCALES.map((locale) =>
              selectedButton(locale.toUpperCase(), settings.locale === locale, () => {
                void setAtlasAccessibility({ locale });
              }),
            )}
          </View>

          <Text style={labelStyle}>{t('accessibility.textSize')}</Text>
          <View style={styles.options}>
            {TEXT_SIZES.map((size) =>
              selectedButton(
                t(
                  size === 's'
                    ? 'accessibility.small'
                    : size === 'l'
                      ? 'accessibility.large'
                      : 'accessibility.regular',
                ),
                settings.textSize === size,
                () => void setAtlasAccessibility({ textSize: size }),
              ),
            )}
          </View>

          <Text style={labelStyle}>{t('accessibility.contrast')}</Text>
          <View style={styles.options}>
            {CONTRASTS.map((contrast) =>
              selectedButton(
                t(
                  contrast === 'high'
                    ? 'accessibility.highContrast'
                    : contrast === 'dark'
                      ? 'accessibility.darkContrast'
                      : 'accessibility.normalContrast',
                ),
                settings.contrast === contrast,
                () => void setAtlasAccessibility({ contrast }),
              ),
            )}
          </View>

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: settings.dyslexiaFont }}
            onPress={() => void setAtlasAccessibility({ dyslexiaFont: !settings.dyslexiaFont })}
            style={styles.toggle}
          >
            <Text style={[labelStyle, styles.toggleText]}>{t('accessibility.dyslexiaFont')}</Text>
            <Text style={[atlasTextStyle(settings, 14), { color: theme.brand }]}>
              {settings.dyslexiaFont ? '✓' : '○'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: settings.reduceMotion }}
            onPress={() => void setAtlasAccessibility({ reduceMotion: !settings.reduceMotion })}
            style={styles.toggle}
          >
            <Text style={[labelStyle, styles.toggleText]}>{t('accessibility.reduceMotion')}</Text>
            <Text style={[atlasTextStyle(settings, 14), { color: theme.brand }]}>
              {settings.reduceMotion ? '✓' : '○'}
            </Text>
          </Pressable>

          {error !== null && (
            <Text accessibilityRole="alert" style={[atlasTextStyle(settings, 13), { color: theme.danger }]}>
              {t(error === 'load' ? 'common.accessibilityLoadError' : 'accessibility.settingsError')}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  heading: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    gap: 12,
  },
  content: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  label: { fontWeight: '600' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  option: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggle: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  toggleText: { flex: 1 },
});
