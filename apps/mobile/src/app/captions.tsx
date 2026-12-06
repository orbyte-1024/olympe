import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAtlasAccessibility } from '@/lib/atlas-accessibility';
import { atlasTextStyle } from '@/lib/atlas-theme';
import { appendCaption, CAPTION_SLICE_MS } from '@/lib/live-captions';
import { useConnection } from '@/lib/network';
import { deleteRecording, downloadModel, isModelDownloaded, localWhisperSupported, transcribeWav } from '@/lib/whisper-local';

const ACCENT = '#3c87f7';
const RECORDING = '#b42318';
const LANGUAGES = [
  { code: 'fr', label: 'Français' },
  { code: 'mg', label: 'Malagasy' },
  { code: 'en', label: 'English' },
] as const;
type Language = (typeof LANGUAGES)[number]['code'];
const VOICES: Record<Language, string> = { fr: 'fr-FR', mg: 'mg-MG', en: 'en-US' };
type Problem = 'denied' | 'offline_no_model' | 'failed' | 'download_failed';
const MESSAGES: Record<Problem, string> = {
  denied: 'Micro refusé. Autorisez le micro dans les réglages de l’application pour afficher les sous-titres.',
  offline_no_model: 'Hors ligne, les sous-titres ont besoin de la transcription hors ligne. Téléchargez-la quand vous avez du Wi-Fi.',
  failed: 'Le micro n’a pas pu démarrer. Réessayez.',
  download_failed: 'Le téléchargement a échoué. Réessayez avec une meilleure connexion.',
};

/** Live captions of the people around, and a typed sentence spoken aloud for them. */
export default function CaptionsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const connection = useConnection();
  const { settings } = useAtlasAccessibility();
  const readable = (fontSize: number) => atlasTextStyle(settings, fontSize);
  // 16 kHz mono 16-bit WAV: what Whisper expects, as for dictation.
  const { stream } = useAudioStream({ sampleRate: 16_000, channels: 1, encoding: 'int16' });
  const [language, setLanguage] = useState<Language>(settings.locale);
  const [listening, setListening] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [model, setModel] = useState<'missing' | 'downloading' | 'ready'>(() => (isModelDownloaded() ? 'ready' : 'missing'));
  const [message, setMessage] = useState('');
  const fileRef = useRef<string | null>(null);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const captionsRef = useRef<ScrollViewInstance>(null);
  // Read inside the slice timer, so the latest values are used without restarting it.
  const live = useRef({ language, online: connection.online });
  live.current = { language, online: connection.online };

  // Slices are transcribed one after the other so lines stay in spoken order; each WAV is
  // deleted once transcribed. shortcut: a slow phone falls behind on long meetings; switch to
  // whisper.rn's realtime transcriber if that shows up on real devices.
  function transcribeSlice(uri: string) {
    queueRef.current = queueRef.current.then(async () => {
      const { language: lang, online } = live.current;
      const result = await transcribeWav(uri, lang, online);
      if ('text' in result) setLines((current) => appendCaption(current, result.text));
      else if (result.error === 'offline_no_model') {
        setProblem('offline_no_model');
        void stop();
      }
    });
  }

  async function rotate(restart: boolean) {
    let uri: string | null = null;
    try {
      uri = (await stream.stopFileRecordingAsync()).uri;
      fileRef.current = restart ? (await stream.startFileRecordingAsync({ format: 'wav', directory: 'cache' })).uri : null;
    } catch {
      fileRef.current = null;
    }
    if (uri) transcribeSlice(uri);
  }

  async function start() {
    setProblem(null);
    if (!connection.online && !isModelDownloaded()) return setProblem('offline_no_model');
    const { granted } = await requestRecordingPermissionsAsync();
    if (!granted) return setProblem('denied');
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await stream.start();
      fileRef.current = (await stream.startFileRecordingAsync({ format: 'wav', directory: 'cache' })).uri;
      setListening(true);
    } catch {
      stream.stop();
      if (fileRef.current) deleteRecording(fileRef.current);
      fileRef.current = null;
      setProblem('failed');
    }
  }

  async function stop() {
    if (!fileRef.current) return;
    setListening(false);
    await rotate(false);
    stream.stop();
  }

  useEffect(() => {
    if (!listening) return;
    void activateKeepAwakeAsync('captions');
    const timer = setInterval(() => void rotate(true), CAPTION_SLICE_MS);
    return () => {
      clearInterval(timer);
      deactivateKeepAwake('captions');
    };
    // rotate reads refs and the stable stream only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening]);

  // Leaving the screen: stop the microphone, drop the unfinished slice and any speech.
  useEffect(
    () => () => {
      void Speech.stop();
      if (!fileRef.current) return;
      stream.stop();
      deleteRecording(fileRef.current);
    },
    [stream],
  );

  async function download() {
    setProblem(null);
    setModel('downloading');
    try {
      await downloadModel();
      setModel('ready');
    } catch {
      setModel('missing');
      setProblem('download_failed');
    }
  }

  function speak() {
    const text = message.trim();
    if (!text) return;
    void Speech.stop();
    Speech.speak(text, { language: VOICES[language] });
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={[styles.back, { borderColor: theme.backgroundSelected }]}>
          <Text style={[styles.backText, { color: theme.text }]}>← Retour</Text>
        </Pressable>

        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Sous-titres en direct
        </Text>
        <Text style={[readable(15), { color: theme.textSecondary }]}>
          Posez le téléphone près des personnes qui parlent : ce qu’elles disent s’affiche ici. Prévenez-les avant de commencer.
        </Text>

        <View style={styles.segments} accessibilityRole="radiogroup" accessibilityLabel="Langue parlée">
          {LANGUAGES.map((item) => {
            const selected = item.code === language;
            return (
              <Pressable
                key={item.code}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setLanguage(item.code)}
                style={[styles.segment, { borderColor: selected ? ACCENT : theme.backgroundSelected, backgroundColor: selected ? ACCENT : 'transparent' }]}
              >
                <Text style={[styles.segmentText, { color: selected ? '#ffffff' : theme.text }]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Fixed height, kept scrolled to the newest line, so the buttons below never move away. */}
        <ScrollView
          ref={captionsRef}
          nestedScrollEnabled
          onContentSizeChange={() => captionsRef.current?.scrollToEnd({ animated: !settings.reduceMotion })}
          style={[styles.captions, { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected }]}
          contentContainerStyle={styles.captionsContent}
        >
          {lines.length === 0 ? (
            <Text style={[readable(17), { color: theme.textSecondary }]}>
              {listening ? 'À l’écoute… Les premiers mots arrivent après quelques secondes.' : 'Les sous-titres apparaîtront ici.'}
            </Text>
          ) : (
            lines.map((line, index) => {
              const newest = index === lines.length - 1;
              return (
                // The newest line alone is announced, so a screen reader or braille display follows along.
                <Text
                  key={index}
                  accessibilityLiveRegion={newest ? 'polite' : 'none'}
                  style={[readable(newest ? 24 : 19), styles.captionLine, { color: newest ? theme.text : theme.textSecondary }]}
                >
                  {line}
                </Text>
              );
            })
          )}
        </ScrollView>

        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            onPress={() => void (listening ? stop() : start())}
            style={[styles.button, { backgroundColor: listening ? RECORDING : ACCENT }]}
          >
            <Text style={styles.buttonText}>{listening ? '■ Arrêter' : 'Démarrer les sous-titres'}</Text>
          </Pressable>
          {lines.length > 0 && !listening && (
            <Pressable accessibilityRole="button" onPress={() => setLines([])} style={[styles.secondaryButton, { borderColor: theme.backgroundSelected }]}>
              <Text style={[styles.segmentText, { color: theme.text }]}>Effacer</Text>
            </Pressable>
          )}
        </View>

        {problem && (
          <View accessibilityRole="alert" style={[styles.banner, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[readable(14), { color: theme.text }]}>{MESSAGES[problem]}</Text>
            {problem === 'denied' && (
              <Pressable accessibilityRole="button" onPress={() => void Linking.openSettings()} style={[styles.secondaryButton, { borderColor: theme.backgroundSelected }]}>
                <Text style={[styles.segmentText, { color: theme.text }]}>Ouvrir les réglages</Text>
              </Pressable>
            )}
          </View>
        )}

        {localWhisperSupported && model !== 'ready' && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: model === 'downloading', disabled: model === 'downloading' || !connection.online }}
            disabled={model === 'downloading' || !connection.online}
            onPress={() => void download()}
            style={[styles.secondaryButton, { borderColor: theme.backgroundSelected, opacity: connection.online ? 1 : 0.6 }]}
          >
            <Text style={[styles.segmentText, { color: theme.text }]}>
              {model === 'downloading' ? 'Téléchargement…' : 'Télécharger la transcription hors ligne (60 Mo, Wi-Fi conseillé)'}
            </Text>
          </Pressable>
        )}
        <Text style={[styles.footnote, { color: theme.textSecondary }]}>
          {model === 'ready'
            ? 'La transcription se fait sur le téléphone. Rien n’est enregistré : chaque extrait audio est effacé aussitôt.'
            : 'En ligne, chaque extrait audio est transcrit par notre fournisseur puis effacé. Rien n’est gardé.'}
        </Text>

        <View style={styles.section}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.text }]}>
            Écrire pour parler
          </Text>
          <Text style={[readable(15), { color: theme.textSecondary }]}>Tapez une phrase : le téléphone la dit à voix haute, même sans réseau.</Text>
          <TextInput
            accessibilityLabel="Phrase à dire à voix haute"
            placeholder="Bonjour, pouvez-vous m’écrire votre réponse ?"
            placeholderTextColor={theme.textSecondary}
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={500}
            style={[styles.input, readable(18), { color: theme.text, borderColor: theme.backgroundSelected }]}
          />
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !message.trim() }}
              disabled={!message.trim()}
              onPress={speak}
              style={[styles.button, { opacity: message.trim() ? 1 : 0.6 }]}
            >
              <Text style={styles.buttonText}>Dire à voix haute</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => void Speech.stop()} style={[styles.secondaryButton, { borderColor: theme.backgroundSelected }]}>
              <Text style={[styles.segmentText, { color: theme.text }]}>Arrêter</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.three, paddingBottom: Spacing.six },
  back: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three },
  backText: { fontSize: 15, fontWeight: '600' },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700' },
  segments: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  segment: { minHeight: 44, paddingHorizontal: Spacing.three, borderRadius: 14, borderWidth: 1, justifyContent: 'center' },
  segmentText: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  captions: { height: 320, borderRadius: 18, borderWidth: 1 },
  captionsContent: { padding: Spacing.three, gap: Spacing.two },
  captionLine: { fontWeight: '600' },
  row: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap', alignItems: 'center' },
  button: { minHeight: 48, borderRadius: 16, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.four },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  secondaryButton: { minHeight: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.three },
  banner: { borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  footnote: { fontSize: 13, lineHeight: 18 },
  section: { gap: Spacing.two, marginTop: Spacing.three },
  sectionTitle: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  input: { minHeight: 96, borderWidth: 1, borderRadius: 14, padding: Spacing.three, textAlignVertical: 'top' },
});
