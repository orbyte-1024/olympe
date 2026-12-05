import { STT_MAX_SECONDS } from '@olympe/contracts';
import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { insertTranscript, type DictationError } from '@/lib/dictation';
import { deleteRecording, downloadModel, isModelDownloaded, localWhisperSupported, transcribeWav } from '@/lib/whisper-local';

const ACCENT = '#3c87f7';
const RECORDING = '#b42318';

type Status = 'idle' | 'recording' | 'transcribing' | 'preview';
type Problem = DictationError | 'denied' | 'download_failed';

// The mobile app is French-only for now; the language hint follows its locale.
const MESSAGES: Record<Problem, string> = {
  denied: 'Micro refusé. Autorisez le micro dans les réglages de l’application, puis réessayez. Vous pouvez aussi écrire au clavier.',
  empty: 'Aucune parole détectée. Parlez plus près du micro et réessayez.',
  offline_no_model: 'Hors ligne : téléchargez la dictée hors ligne quand vous avez du Wi-Fi, ou écrivez au clavier.',
  failed: 'La dictée n’a pas abouti. Réessayez ou écrivez au clavier.',
  download_failed: 'Le téléchargement a échoué. Réessayez avec une meilleure connexion.',
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  language: 'fr' | 'mg' | 'en';
  online: boolean;
  maxLength?: number;
};

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Record → stop → edit the transcript → insert, with undo; local Whisper when available. */
export function VoiceDictation({ value, onChange, language, online, maxLength }: Props) {
  const theme = useTheme();
  // 16 kHz mono 16-bit WAV: what Whisper expects, and 60 s stay under 2 MB for the server.
  const { stream } = useAudioStream({ sampleRate: 16_000, channels: 1, encoding: 'int16' });
  const [status, setStatus] = useState<Status>('idle');
  const [problem, setProblem] = useState<Problem | null>(null);
  const [preview, setPreview] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [undo, setUndo] = useState<{ before: string; after: string } | null>(null);
  const [model, setModel] = useState<'missing' | 'downloading' | 'ready'>(() => (isModelDownloaded() ? 'ready' : 'missing'));
  const stopRef = useRef<() => void>(() => {});
  const fileRef = useRef<string | null>(null);

  // Leaving the screen mid-recording: stop the microphone and delete the partial WAV.
  useEffect(
    () => () => {
      if (!fileRef.current) return;
      stream.stop();
      deleteRecording(fileRef.current);
    },
    [stream],
  );

  useEffect(() => {
    if (status !== 'recording') return;
    const started = Date.now();
    const tick = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    const limit = setTimeout(() => stopRef.current(), STT_MAX_SECONDS * 1000);
    return () => {
      clearInterval(tick);
      clearTimeout(limit);
    };
  }, [status]);

  async function record() {
    setProblem(null);
    setPreview('');
    setSeconds(0);
    const { granted } = await requestRecordingPermissionsAsync();
    if (!granted) return setProblem('denied');
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await stream.start();
      fileRef.current = (await stream.startFileRecordingAsync({ format: 'wav', directory: 'cache' })).uri;
      setStatus('recording');
    } catch {
      stream.stop();
      if (fileRef.current) deleteRecording(fileRef.current);
      fileRef.current = null;
      setProblem('failed');
    }
  }

  async function stop() {
    setStatus('transcribing');
    let uri: string | null = null;
    try {
      uri = (await stream.stopFileRecordingAsync()).uri;
    } catch {
      // nothing recorded
    } finally {
      stream.stop();
      fileRef.current = null;
    }
    if (!uri) {
      setProblem('failed');
      return setStatus('idle');
    }
    const result = await transcribeWav(uri, language, online);
    if ('text' in result) {
      setPreview(result.text);
      setStatus('preview');
    } else {
      setProblem(result.error);
      setStatus('idle');
    }
  }
  useEffect(() => {
    stopRef.current = status === 'recording' ? () => void stop() : () => {};
  });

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

  function insert() {
    const after = insertTranscript(value, preview, maxLength);
    setUndo({ before: value, after });
    onChange(after);
    setPreview('');
    setStatus('idle');
  }

  const recording = status === 'recording';
  const canUndo = undo !== null && value === undo.after;
  const announcement = recording
    ? `Enregistrement en cours, ${clock(STT_MAX_SECONDS)} maximum.`
    : status === 'transcribing'
      ? 'Transcription en cours…'
      : status === 'preview'
        ? 'Transcription prête : relisez-la avant de l’insérer.'
        : problem
          ? MESSAGES[problem]
          : '';

  return (
    <View style={styles.root}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={recording ? 'Arrêter la dictée' : 'Dicter'}
          accessibilityState={{ selected: recording, disabled: status === 'transcribing' }}
          disabled={status === 'transcribing'}
          onPress={() => void (recording ? stop() : record())}
          style={[styles.button, { backgroundColor: recording ? RECORDING : ACCENT }]}
        >
          <Text style={styles.buttonText}>{recording ? `■ Arrêter (${clock(seconds)})` : '🎙 Dicter'}</Text>
        </Pressable>
        {canUndo && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onChange(undo.before);
              setUndo(null);
            }}
            style={[styles.secondary, { borderColor: theme.backgroundSelected }]}
          >
            <Text style={[styles.secondaryText, { color: theme.text }]}>Annuler l’insertion</Text>
          </Pressable>
        )}
      </View>

      {status === 'preview' && (
        <View style={styles.root}>
          <Text style={[styles.note, { color: theme.textSecondary }]}>Texte dicté (modifiable)</Text>
          <TextInput
            accessibilityLabel="Texte dicté (modifiable)"
            autoFocus
            multiline
            value={preview}
            maxLength={maxLength}
            onChangeText={setPreview}
            style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
          />
          <View style={styles.row}>
            <Pressable accessibilityRole="button" disabled={!preview.trim()} onPress={insert} style={[styles.button, { backgroundColor: ACCENT }]}>
              <Text style={styles.buttonText}>Insérer</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setPreview('');
                setStatus('idle');
              }}
              style={[styles.secondary, { borderColor: theme.backgroundSelected }]}
            >
              <Text style={[styles.secondaryText, { color: theme.text }]}>Annuler</Text>
            </Pressable>
          </View>
        </View>
      )}

      <Text accessibilityLiveRegion="polite" accessibilityRole={problem ? 'alert' : undefined} style={[styles.note, { color: theme.text }]}>
        {announcement}
      </Text>
      {problem === 'denied' && (
        <Pressable accessibilityRole="button" onPress={() => void Linking.openSettings()} style={[styles.secondary, { borderColor: theme.backgroundSelected }]}>
          <Text style={[styles.secondaryText, { color: theme.text }]}>Ouvrir les réglages</Text>
        </Pressable>
      )}

      {localWhisperSupported && model !== 'ready' && online && (
        <Pressable
          accessibilityRole="button"
          disabled={model === 'downloading'}
          onPress={() => void download()}
          style={[styles.secondary, { borderColor: theme.backgroundSelected }]}
        >
          <Text style={[styles.secondaryText, { color: theme.text }]}>
            {model === 'downloading' ? 'Téléchargement de la dictée hors ligne…' : 'Dictée hors ligne : télécharger (57 Mo, Wi-Fi conseillé)'}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Spacing.two },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  button: { minHeight: 48, borderRadius: 16, paddingHorizontal: Spacing.four, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  secondary: { minHeight: 44, borderRadius: 14, borderWidth: 1, paddingHorizontal: Spacing.three, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  note: { fontSize: 14, lineHeight: 20 },
  input: { minHeight: 80, borderWidth: 1, borderRadius: 12, padding: Spacing.three, fontSize: 16, textAlignVertical: 'top' },
});
