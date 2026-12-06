import * as Speech from 'expo-speech';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COMPOSE_MAX_CHARS } from '@olympe/contracts';

import { VoiceDictation } from '@/components/voice-dictation';
import { Spacing } from '@/constants/theme';
import { SENTENCE_BUILDER_MESSAGES } from '@/content/sentence-builder';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { api } from '@/lib/api';
import { useAtlasAccessibility } from '@/lib/atlas-accessibility';
import { atlasTextStyle, getAtlasTheme } from '@/lib/atlas-theme';
import { useConnection } from '@/lib/network';
import { hasVoiceFor, proposeSentence, type Proposal } from '@/lib/sentence-builder-core';

const VOICES = { fr: 'fr-FR', mg: 'mg-MG', en: 'en-US' } as const;

/** Sentence builder: key words → a sentence the user can fix → read aloud on the phone. */
export default function SentenceScreen() {
  const router = useRouter();
  const connection = useConnection();
  const { settings } = useAtlasAccessibility();
  const theme = getAtlasTheme(settings.contrast, useColorScheme());
  const t = SENTENCE_BUILDER_MESSAGES[settings.locale];
  const text = (fontSize: number, color = theme.text) => [atlasTextStyle(settings, fontSize), { color }];

  const wordsRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [words, setWords] = useState('');
  const [sentence, setSentence] = useState('');
  const [proposing, setProposing] = useState(false);
  const [problem, setProblem] = useState<Exclude<Proposal['status'], 'ok'> | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [voiceMissing, setVoiceMissing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Speech.getAvailableVoicesAsync()
      .then((voices) => !cancelled && setVoiceMissing(!hasVoiceFor(voices, settings.locale)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [settings.locale]);

  // Leaving the screen stops the voice.
  useEffect(() => () => void Speech.stop(), []);

  // New words make the last error stale: hide it instead of showing it under dictation or downloads.
  const changeWords = (value: string) => {
    setWords(value);
    setProblem(null);
  };

  const propose = async () => {
    if (!words.trim() || proposing) return;
    setProposing(true);
    setProblem(null);
    const result = await proposeSentence(words, settings.locale, connection.online, (body) => api.compose(body));
    setProposing(false);
    if (result.status !== 'ok') {
      setProblem(result.status);
      return;
    }
    setSentence(result.sentence);
    AccessibilityInfo.announceForAccessibility(t.proposed.replace('{sentence}', result.sentence));
  };

  const speak = () => {
    const phrase = sentence.trim();
    if (!phrase) return;
    void Speech.stop();
    Speech.speak(phrase, {
      language: VOICES[settings.locale],
      onStart: () => setSpeaking(true),
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const stop = () => {
    void Speech.stop();
    setSpeaking(false);
  };

  const restart = () => {
    stop();
    setWords('');
    setSentence('');
    setProblem(null);
    wordsRef.current?.focus();
  };

  const canPropose = words.trim().length > 0 && !proposing;
  const canSpeak = sentence.trim().length > 0;
  const problemText = problem === 'offline' || !connection.online ? t.offline : problem === 'rate_limited' ? t.rateLimited : problem ? t.failed : null;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={() => router.replace('/home')} style={styles.backButton}>
          <Text style={text(14, theme.brand)}>{t.back}</Text>
        </Pressable>

        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          {t.title}
        </Text>
        <Text style={text(16, theme.textSecondary)}>{t.lead}</Text>

        <View style={styles.section}>
          <Text nativeID="sentence-words-label" style={[text(15), styles.label]}>
            {t.wordsLabel}
          </Text>
          <TextInput
            ref={wordsRef}
            autoFocus
            accessibilityLabel={t.wordsLabel}
            accessibilityLabelledBy="sentence-words-label"
            placeholder={t.wordsPlaceholder}
            placeholderTextColor={theme.textSecondary}
            value={words}
            maxLength={COMPOSE_MAX_CHARS}
            onChangeText={changeWords}
            onSubmitEditing={() => void propose()}
            returnKeyType="send"
            submitBehavior="submit"
            style={[styles.input, text(16), { borderColor: theme.border }]}
          />
          <VoiceDictation value={words} onChange={changeWords} language={settings.locale} online={connection.online} maxLength={COMPOSE_MAX_CHARS} />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canPropose, busy: proposing }}
            disabled={!canPropose}
            onPress={() => void propose()}
            style={[styles.button, { backgroundColor: theme.brand, opacity: canPropose ? 1 : 0.5 }]}
          >
            <Text style={[styles.buttonText, { color: theme.brandText }]}>{proposing ? t.proposing : t.propose}</Text>
          </Pressable>
        </View>

        {problemText && (
          <View accessibilityRole="alert" style={[styles.banner, { backgroundColor: theme.backgroundElement }]}>
            <Text style={text(14)}>{problemText}</Text>
          </View>
        )}

        <View style={styles.section}>
          <Text nativeID="sentence-result-label" style={[text(15), styles.label]}>
            {t.sentenceLabel}
          </Text>
          <Text style={text(14, theme.textSecondary)}>{t.sentenceHint}</Text>
          <TextInput
            accessibilityLabel={t.sentenceLabel}
            accessibilityLabelledBy="sentence-result-label"
            value={sentence}
            onChangeText={setSentence}
            multiline
            maxLength={COMPOSE_MAX_CHARS * 2}
            style={[styles.sentence, text(22), { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}
          />
          {voiceMissing && <Text style={text(14, theme.textSecondary)}>{t.noVoice}</Text>}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSpeak && !speaking }}
            disabled={!canSpeak && !speaking}
            onPress={speaking ? stop : speak}
            style={[styles.button, { backgroundColor: theme.brand, opacity: canSpeak || speaking ? 1 : 0.5 }]}
          >
            <Text style={[styles.buttonText, { color: theme.brandText }]}>{speaking ? t.stop : t.validate}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={restart} style={[styles.secondaryButton, { borderColor: theme.border }]}>
            <Text style={[styles.secondaryButtonText, { color: theme.text }]}>{t.restart}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Same sizes as the home screen (home.tsx), so both screens read as one app.
const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.three, paddingBottom: Spacing.six },
  backButton: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  title: { fontSize: 34, lineHeight: 40, fontWeight: '700' },
  section: { gap: Spacing.two, marginTop: Spacing.two },
  label: { fontWeight: '700' },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three },
  sentence: { minHeight: 96, borderWidth: 1, borderRadius: 14, padding: Spacing.three, textAlignVertical: 'top', fontWeight: '600' },
  banner: { borderRadius: 14, padding: Spacing.three, gap: Spacing.one },
  button: { minHeight: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.four },
  buttonText: { fontSize: 15, fontWeight: '700' },
  secondaryButton: { minHeight: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  secondaryButtonText: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
