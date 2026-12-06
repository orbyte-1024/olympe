import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError, type FaqResponse } from '@olympe/contracts';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { LocalModelCard } from '@/components/local-model-card';
import { VoiceDictation } from '@/components/voice-dictation';
import { SENTENCE_BUILDER_MESSAGES } from '@/content/sentence-builder';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { API_BASE_URL, api, authClient, networkStats } from '@/lib/api';
import { setLiteSetting, useLiteMode, type LiteSetting } from '@/lib/lite-mode';
import { useConnection } from '@/lib/network';
import { telemetry } from '@/lib/telemetry';
import { useAtlasAccessibility } from '@/lib/atlas-accessibility';
import { atlasTextStyle } from '@/lib/atlas-theme';
import { applyHermesActions } from '@/lib/hermes';
import { askHermes, type HermesAnswer } from '@/lib/hermes-core';
import { loadLocalModel } from '@/lib/local-llm';
import { atlasMessage } from '@/lib/atlas-i18n';

const HERO_BACKGROUND = require('../../assets/images/hero-bg.png');
const ACCENT = '#3c87f7';
const FAQ_CACHE = 'olympe:faq:fr';
const LEAD = 'Des réponses simples sur l’application, lisibles même avec une connexion lente.';

type Faq = FaqResponse['items'];
type Load =
  | { status: 'loading' }
  | { status: 'ready' }
  | { status: 'error'; message: string };

const LITE_OPTIONS: { value: LiteSetting; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'on', label: 'Activé' },
  { value: 'off', label: 'Désactivé' },
];

// Case- and accent-insensitive, so a dictated "deja" finds "déjà".
const fold = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function errorMessage(error: unknown) {
  if (!API_BASE_URL) return 'L’adresse du service Olympe n’est pas configurée dans cette version.';
  if (!(error instanceof ApiError)) return 'Une erreur inattendue est survenue. Réessayez.';
  switch (error.kind) {
    case 'offline':
      return 'Pas de connexion au service. Réessayez quand le réseau revient.';
    case 'timeout':
      return 'Le service met trop de temps à répondre. Réessayez.';
    case 'rate_limited':
      return 'Trop de demandes d’un coup. Réessayez dans une minute.';
    default:
      return 'Le service ne répond pas correctement. Réessayez plus tard.';
  }
}

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { settings: atlasSettings } = useAtlasAccessibility();
  const atlasText = (key: string) => atlasMessage(atlasSettings.locale, key);
  const account = authClient.useSession().data?.user;

  const signOut = async () => {
    // Offline sign-out still forgets the session on this phone.
    await authClient.signOut().catch(() => undefined);
    router.replace('/login');
  };
  const connection = useConnection();
  const { setting, lite, ready } = useLiteMode(connection);
  const { requests } = useSyncExternalStore(networkStats.subscribe, networkStats.get, networkStats.initial);
  const [faq, setFaq] = useState<Faq | null>(null);
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [request, setRequest] = useState('');
  const [answer, setAnswer] = useState<HermesAnswer | null>(null);
  const [asking, setAsking] = useState(false);
  // Reading text follows the size and font chosen in the reading settings (shared with Atlas).
  const readable = (fontSize: number) => atlasTextStyle(atlasSettings, fontSize);
  const needle = fold(query.trim());
  const shown = faq?.filter((item) => !needle || fold(`${item.question} ${item.answer}`).includes(needle));

  const refresh = useCallback(async () => {
    setLoad({ status: 'loading' });
    try {
      const response = await api.faq('fr');
      setFaq(response.items);
      setLoad({ status: 'ready' });
      void AsyncStorage.setItem(FAQ_CACHE, JSON.stringify(response.items));
    } catch (error) {
      setLoad({ status: 'error', message: errorMessage(error) });
    }
  }, []);

  useEffect(() => {
    void telemetry.track('home.open');
  }, []);

  const ask = async () => {
    const message = request.trim();
    if (!message || asking) return;
    setAsking(true);
    const result = await askHermes(message, atlasSettings.locale, connection.online, (body) => api.assistant(body), loadLocalModel);
    setAsking(false);
    setAnswer(result);
    const openAnswer = faq?.find((item) => item.key === open)?.answer;
    applyHermesActions(result.actions, () =>
      [LEAD, openAnswer ?? faq?.map((item) => item.question).join('. ')].filter(Boolean).join('. '),
    );
  };

  // Cached answers first; then the network, unless offline or lite mode already has them.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void (async () => {
      const cached = await AsyncStorage.getItem(FAQ_CACHE).catch(() => null);
      const items: Faq | null = cached ? JSON.parse(cached) : null;
      if (cancelled) return;
      if (items) setFaq(items);
      if (!connection.online) setLoad(items ? { status: 'ready' } : { status: 'error', message: errorMessage(new ApiError('offline')) });
      else if (lite && items) setLoad({ status: 'ready' });
      else void refresh();
    })();
    return () => {
      cancelled = true;
    };
    // Re-run when the connection comes back, not on every lite change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection.online, ready, refresh]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {!lite && <Image source={HERO_BACKGROUND} resizeMode="cover" style={styles.hero} accessibilityIgnoresInvertColors />}

        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Olympe
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/settings')}
          style={[styles.secondaryButton, styles.settingsButton, { borderColor: theme.backgroundSelected }]}
        >
          <Text style={[styles.segmentText, { color: theme.text }]}>Confort de lecture</Text>
        </Pressable>
        <Text style={[styles.lead, readable(16), { color: theme.textSecondary }]}>{LEAD}</Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/captions')}
          style={[styles.atlasEntry, { backgroundColor: theme.backgroundElement }]}
        >
          <Text style={[styles.atlasEntryTitle, { color: theme.text }]}>Sous-titres en direct</Text>
          <Text style={[styles.atlasEntryDescription, { color: theme.textSecondary }]}>
            Lisez ce que disent les personnes autour de vous, et faites dire vos phrases au téléphone.
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={atlasText('path.title')}
          onPress={() => router.push('/atlas')}
          style={[styles.atlasEntry, { backgroundColor: theme.backgroundElement }]}
        >
          <Text style={[styles.atlasEntryTitle, { color: theme.text }]}>
            {atlasText('path.title')}
          </Text>
          <Text style={[styles.atlasEntryDescription, { color: theme.textSecondary }]}>
            {atlasText('path.description')}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={SENTENCE_BUILDER_MESSAGES[atlasSettings.locale].entryTitle}
          onPress={() => router.push('/sentence')}
          style={[styles.atlasEntry, { backgroundColor: theme.backgroundElement }]}
        >
          <Text style={[styles.atlasEntryTitle, { color: theme.text }]}>
            {SENTENCE_BUILDER_MESSAGES[atlasSettings.locale].entryTitle}
          </Text>
          <Text style={[styles.atlasEntryDescription, { color: theme.textSecondary }]}>
            {SENTENCE_BUILDER_MESSAGES[atlasSettings.locale].entryDescription}
          </Text>
        </Pressable>

        <View style={styles.section}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.text }]}>
            Demander à l’assistant
          </Text>
          <Text style={[styles.bannerText, { color: theme.textSecondary }]}>
            Par exemple : « agrandis le texte et lis la page ». Sans réseau, le téléphone répond lui-même.
          </Text>
          <TextInput
            accessibilityLabel="Votre demande à l’assistant"
            placeholder="Votre demande"
            placeholderTextColor={theme.textSecondary}
            value={request}
            maxLength={1000}
            onChangeText={setRequest}
            onSubmitEditing={() => void ask()}
            returnKeyType="send"
            style={[styles.search, { color: theme.text, borderColor: theme.backgroundSelected }]}
          />
          <VoiceDictation value={request} onChange={setRequest} language={atlasSettings.locale} online={connection.online} maxLength={1000} />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: asking, disabled: asking || !request.trim() }}
            disabled={asking || !request.trim()}
            onPress={() => void ask()}
            style={[styles.button, { opacity: asking || !request.trim() ? 0.6 : 1 }]}
          >
            <Text style={styles.buttonText}>{asking ? 'Réflexion…' : 'Demander'}</Text>
          </Pressable>
          {answer && (
            <Text accessibilityLiveRegion="polite" style={[readable(15), { color: theme.text }]}>
              {answer.reply}
              {answer.source === 'device' ? ' (réponse hors ligne)' : ''}
            </Text>
          )}
        </View>

        <LocalModelCard />

        {!connection.online && (
          <View accessibilityRole="alert" style={[styles.banner, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.bannerTitle, { color: theme.text }]}>Vous êtes hors ligne</Text>
            <Text style={[styles.bannerText, { color: theme.textSecondary }]}>
              Les réponses déjà chargées restent lisibles. La page se met à jour dès que le réseau revient.
            </Text>
          </View>
        )}
        {connection.online && connection.weak && (
          <View style={[styles.banner, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.bannerText, { color: theme.text }]}>
              Connexion faible : {lite ? 'le mode léger allège l’application.' : 'activez le mode léger pour charger moins.'}
            </Text>
          </View>
        )}

        <View style={styles.section}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.text }]}>
            Mode léger
          </Text>
          <Text style={[styles.bannerText, { color: theme.textSecondary }]}>
            Masque les images et évite les requêtes en arrière-plan.{setting === 'auto' ? (lite ? ' Activé : connexion faible.' : ' S’active seul sur une connexion faible.') : ''}
          </Text>
          <View accessibilityRole="radiogroup" style={styles.segments}>
            {LITE_OPTIONS.map((option) => {
              const selected = option.value === setting;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  aria-checked={selected}
                  onPress={() => {
                    setLiteSetting(option.value);
                    void telemetry.track('lite_mode.set', { value: option.value });
                  }}
                  style={[
                    styles.segment,
                    { borderColor: selected ? ACCENT : theme.backgroundSelected, backgroundColor: selected ? ACCENT : 'transparent' },
                  ]}
                >
                  <Text style={[styles.segmentText, { color: selected ? '#ffffff' : theme.text }]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.text }]}>
            Questions fréquentes
          </Text>

          {load.status === 'loading' && !faq && <Text style={[styles.bannerText, { color: theme.textSecondary }]}>Chargement…</Text>}

          {load.status === 'error' && (
            <View style={styles.errorBox}>
              <Text accessibilityRole="alert" style={[styles.bannerText, { color: theme.text }]}>
                {load.message}
              </Text>
              {connection.online && (
                <Pressable accessibilityRole="button" onPress={() => void refresh()} style={styles.button}>
                  <Text style={styles.buttonText}>Réessayer</Text>
                </Pressable>
              )}
            </View>
          )}

          {faq && (
            <>
              <TextInput
                accessibilityLabel="Chercher dans les questions"
                placeholder="Chercher dans les questions"
                placeholderTextColor={theme.textSecondary}
                value={query}
                maxLength={200}
                onChangeText={setQuery}
                style={[styles.search, { color: theme.text, borderColor: theme.backgroundSelected }]}
              />
              <VoiceDictation value={query} onChange={setQuery} language="fr" online={connection.online} maxLength={200} />
              {shown?.length === 0 && (
                <Text accessibilityLiveRegion="polite" style={[styles.bannerText, { color: theme.textSecondary }]}>
                  Aucune question ne correspond. Essayez un autre mot.
                </Text>
              )}
            </>
          )}

          {shown?.map((item) => {
            const expanded = open === item.key;
            return (
              <View key={item.key} style={[styles.faqItem, { borderColor: theme.backgroundSelected }]}>
                <Pressable
                  accessibilityRole="button"
                  aria-expanded={expanded}
                  onPress={() => {
                    setOpen(expanded ? null : item.key);
                    if (!expanded) void telemetry.track('faq.open', { key: item.key });
                  }}
                  style={styles.faqQuestion}
                >
                  <Text style={[styles.faqQuestionText, readable(16), { color: theme.text }]}>{item.question}</Text>
                </Pressable>
                {expanded && <Text style={[styles.faqAnswer, readable(15), { color: theme.textSecondary }]}>{item.answer}</Text>}
              </View>
            );
          })}

          {lite && connection.online && faq && (
            <Pressable accessibilityRole="button" onPress={() => void refresh()} style={[styles.secondaryButton, { borderColor: theme.backgroundSelected }]}>
              <Text style={[styles.segmentText, { color: theme.text }]}>
                {load.status === 'loading' ? 'Actualisation…' : 'Actualiser les réponses'}
              </Text>
            </Pressable>
          )}
        </View>

        <View style={styles.section}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.text }]}>
            Compte
          </Text>
          <Text style={[styles.bannerText, { color: theme.textSecondary }]}>
            {account && !account.isAnonymous ? `Connecté avec ${account.email}.` : 'Vous utilisez Olympe sans compte. Vos réglages restent sur ce téléphone.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void (account && !account.isAnonymous ? signOut() : router.replace('/login'))}
            style={[styles.secondaryButton, { borderColor: theme.backgroundSelected }]}
          >
            <Text style={[styles.segmentText, { color: theme.text }]}>
              {account && !account.isAnonymous ? 'Se déconnecter' : 'Se connecter ou créer un compte'}
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.footnote, { color: theme.textSecondary }]}>
          Requêtes réseau pendant cette session : {requests}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: Spacing.four, gap: Spacing.three, paddingBottom: Spacing.six },
  hero: { height: 160, width: '100%', borderRadius: 20 },
  atlasEntry: { borderRadius: 18, padding: Spacing.three, gap: Spacing.one },
  atlasEntryTitle: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  atlasEntryDescription: { fontSize: 14, lineHeight: 20 },
  title: { fontSize: 34, lineHeight: 40, fontWeight: '700' },
  lead: { fontSize: 16, lineHeight: 23 },
  banner: { borderRadius: 14, padding: Spacing.three, gap: Spacing.one },
  bannerTitle: { fontSize: 15, lineHeight: 21, fontWeight: '700' },
  bannerText: { fontSize: 14, lineHeight: 20 },
  section: { gap: Spacing.two, marginTop: Spacing.two },
  sectionTitle: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  segments: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  segment: { minHeight: 44, paddingHorizontal: Spacing.three, borderRadius: 14, borderWidth: 1, justifyContent: 'center' },
  segmentText: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  errorBox: { gap: Spacing.two },
  button: { minHeight: 48, borderRadius: 16, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: Spacing.four },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  settingsButton: { alignSelf: 'flex-start', paddingHorizontal: Spacing.three },
  secondaryButton: { minHeight: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  search: { minHeight: 48, borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, fontSize: 16 },
  faqItem: { borderBottomWidth: 1 },
  faqQuestion: { minHeight: 48, justifyContent: 'center', paddingVertical: Spacing.two },
  faqQuestionText: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  faqAnswer: { fontSize: 15, lineHeight: 22, paddingBottom: Spacing.three },
  footnote: { fontSize: 13, lineHeight: 18, marginTop: Spacing.three },
});
