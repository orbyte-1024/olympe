import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccessibilityPanel } from '@/components/atlas/accessibility-panel';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { setAtlasAccessibility, useAtlasAccessibility } from '@/lib/atlas-accessibility';
import { atlasTextStyle } from '@/lib/atlas-theme';
import { isProfileOn, PROFILE_LABELS, toggleProfile, type ProfileId } from '@/lib/reading-profiles';

const PROFILE_IDS: ProfileId[] = ['lowVision', 'dyslexia', 'motion'];

/** The one reading-comfort screen: quick profiles first, then every setting, shared with Atlas. */
export default function SettingsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { settings } = useAtlasAccessibility();
  const readable = (fontSize: number) => atlasTextStyle(settings, fontSize);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.pill, { borderColor: theme.border }]}>
          <Text style={[styles.pillText, { color: theme.text }]}>← Retour</Text>
        </Pressable>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Confort de lecture
        </Text>

        <View style={styles.group}>
          <Text style={[readable(14), { color: theme.textSecondary }]}>Profils rapides</Text>
          <View style={styles.row}>
            {PROFILE_IDS.map((id) => {
              const on = isProfileOn(settings, id);
              return (
                <Pressable
                  key={id}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: on }}
                  onPress={() => void setAtlasAccessibility(toggleProfile(settings, id))}
                  style={[styles.pill, { borderColor: on ? theme.text : theme.border, backgroundColor: on ? theme.text : 'transparent' }]}
                >
                  <Text style={[styles.pillText, { color: on ? theme.background : theme.text }]}>{PROFILE_LABELS[id]}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={[readable(14), { color: theme.textSecondary }]}>Échanger autrement</Text>
          <View style={styles.row}>
            <Pressable accessibilityRole="button" onPress={() => router.push('/captions')} style={[styles.pill, { borderColor: theme.border }]}>
              <Text style={[styles.pillText, { color: theme.text }]}>Sous-titres en direct</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push('/atlas')} style={[styles.pill, { borderColor: theme.border }]}>
              <Text style={[styles.pillText, { color: theme.text }]}>Apprendre la langue des signes</Text>
            </Pressable>
          </View>
        </View>

        <AccessibilityPanel theme={theme} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.three, paddingBottom: Spacing.six },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700' },
  group: { gap: Spacing.two },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  pill: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three },
  pillText: { fontSize: 15, fontWeight: '600' },
});
