import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { welcome } from '@/content/welcome';
import { useTheme } from '@/hooks/use-theme';

export default function WelcomeScreen() {
  const theme = useTheme();
  const [speaking, setSpeaking] = useState(false);

  useEffect(
    () => () => {
      void Speech.stop();
    },
    [],
  );

  const toggleVoice = useCallback(() => {
    void Haptics.selectionAsync().catch(() => {});
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    Speech.speak(welcome.script, {
      language: 'fr-FR',
      rate: 0.95,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
    setSpeaking(true);
  }, [speaking]);

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          <ThemedText type="smallBold">{welcome.appName}</ThemedText>

          <View style={styles.body}>
            <ThemedText style={styles.title}>{welcome.title}</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.lead}>
              {welcome.body}
            </ThemedText>
          </View>

          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={speaking ? welcome.stop : welcome.listen}
              accessibilityState={{ selected: speaking }}
              onPress={toggleVoice}
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: theme.text, opacity: pressed ? 0.8 : 1 },
              ]}>
              <ThemedText type="smallBold" style={{ color: theme.background }}>
                {speaking ? welcome.stop : welcome.listen}
              </ThemedText>
            </Pressable>
            <ThemedText type="small" themeColor="textSecondary" style={styles.hint}>
              {welcome.hint}
            </ThemedText>
          </View>
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safe: {
    flex: 1,
    paddingHorizontal: Spacing.four,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.four,
  },
  body: {
    gap: Spacing.three,
    paddingVertical: Spacing.four,
  },
  title: {
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '600',
    letterSpacing: -1,
  },
  lead: {
    fontSize: 18,
    lineHeight: 28,
  },
  footer: {
    gap: Spacing.three,
    paddingBottom: Spacing.four,
  },
  button: {
    minHeight: 56,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  hint: {
    textAlign: 'center',
  },
});
