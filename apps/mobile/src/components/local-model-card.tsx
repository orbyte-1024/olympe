import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatAtlasBytes } from '@/lib/atlas-cache';
import { deleteLocalModel, downloadLocalModel, pauseLocalModelDownload, useLocalModel } from '@/lib/local-llm';
import { LOCAL_MODEL, STORAGE_MARGIN_BYTES, type DownloadBlocker, type Unsupported } from '@/lib/local-llm-core';

const ACCENT = '#3c87f7';
const size = (bytes: number) => formatAtlasBytes(bytes, 'fr');

const UNSUPPORTED: Record<Unsupported, string> = {
  build: 'Cette version de test (Expo Go) ne peut pas lancer de modèle local.',
  platform: 'Le modèle local n’est disponible que sur Android pour l’instant.',
  cpu: 'Le processeur de ce téléphone (32 bits) ne peut pas lancer le modèle local.',
  memory: 'Ce téléphone a moins de 3 Go de mémoire : le modèle local le ralentirait trop.',
};
const BLOCKED: Record<DownloadBlocker, string> = {
  not_wifi: 'Connectez-vous à un réseau Wi-Fi pour télécharger le modèle : il est trop lourd pour les données mobiles.',
  storage: `Pas assez d’espace libre : il faut ${size(LOCAL_MODEL.bytes + STORAGE_MARGIN_BYTES)}.`,
};

/** Install, pause, resume or delete the local model that lets Hestia understand more sentences offline. */
export function LocalModelCard() {
  const theme = useTheme();
  const model = useLocalModel();
  const [notice, setNotice] = useState<string | null>(null);

  const download = async () => {
    setNotice(null);
    const blocker = await downloadLocalModel();
    if (blocker) setNotice(BLOCKED[blocker]);
  };
  const confirmDelete = () =>
    Alert.alert('Supprimer le modèle local ?', `Cela libère ${size(LOCAL_MODEL.bytes)}. Hestia continuera de répondre aux commandes simples.`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => void deleteLocalModel() },
    ]);

  const percent = 'written' in model ? Math.min(100, Math.round((model.written / LOCAL_MODEL.bytes) * 100)) : 0;
  const status =
    model.status === 'unsupported'
      ? `${UNSUPPORTED[model.reason]} Hestia répond quand même aux commandes simples sans réseau.`
      : model.status === 'installed'
        ? 'Installé. Sans réseau, Hestia comprend aussi les phrases moins directes.'
        : model.status === 'downloading'
          ? `Téléchargement : ${percent} % (${size(model.written)} sur ${size(LOCAL_MODEL.bytes)}).`
          : model.status === 'paused'
            ? `En pause à ${percent} %.`
            : model.status === 'failed'
              ? 'Le téléchargement a échoué. Réessayez en Wi-Fi.'
              : `Taille : ${size(LOCAL_MODEL.bytes)}. Espace libre nécessaire : ${size(LOCAL_MODEL.bytes + STORAGE_MARGIN_BYTES)}. Wi-Fi uniquement.`;

  const button = (label: string, onPress: () => void, primary = false) => (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={primary ? styles.button : [styles.secondaryButton, { borderColor: theme.backgroundSelected }]}
    >
      <Text style={primary ? styles.buttonText : [styles.secondaryText, { color: theme.text }]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        Modèle local (hors ligne)
      </Text>
      <Text accessibilityLiveRegion="polite" style={[styles.text, { color: theme.textSecondary }]}>
        {status}
      </Text>
      {model.status === 'downloading' && (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Téléchargement du modèle"
          accessibilityValue={{ min: 0, max: 100, now: percent }}
          style={[styles.track, { backgroundColor: theme.backgroundSelected }]}
        >
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>
      )}
      {notice && (
        <Text accessibilityRole="alert" style={[styles.text, { color: theme.text }]}>
          {notice}
        </Text>
      )}
      <View style={styles.actions}>
        {(model.status === 'missing' || model.status === 'failed') && button('Télécharger le modèle', () => void download(), true)}
        {model.status === 'downloading' && button('Mettre en pause', pauseLocalModelDownload)}
        {model.status === 'paused' && button('Reprendre', () => void download(), true)}
        {(model.status === 'installed' || model.status === 'paused' || model.status === 'downloading') &&
          button(model.status === 'installed' ? 'Supprimer le modèle' : 'Annuler et supprimer', confirmDelete)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two, marginTop: Spacing.two },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  text: { fontSize: 14, lineHeight: 20 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: ACCENT },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  button: { minHeight: 48, borderRadius: 16, backgroundColor: ACCENT, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.four },
  buttonText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  secondaryButton: { minHeight: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.three },
  secondaryText: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
