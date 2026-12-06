import type { Locale } from '@/lib/hermes-core';

export type SentenceBuilderMessages = {
  entryTitle: string;
  entryDescription: string;
  back: string;
  title: string;
  lead: string;
  wordsLabel: string;
  wordsPlaceholder: string;
  propose: string;
  proposing: string;
  sentenceLabel: string;
  sentenceHint: string;
  validate: string;
  stop: string;
  restart: string;
  offline: string;
  failed: string;
  rateLimited: string;
  noVoice: string;
  proposed: string;
};

// The sentence builder follows the language chosen in the reading settings (shared with Atlas).
export const SENTENCE_BUILDER_MESSAGES: Record<Locale, SentenceBuilderMessages> = {
  fr: {
    entryTitle: 'Former une phrase',
    entryDescription: 'Tapez quelques mots, l’IA propose une phrase et la lit à voix haute.',
    back: '← Accueil',
    title: 'Former une phrase',
    lead: 'Tapez vos mots puis appuyez sur Entrée. Corrigez la phrase si besoin, puis validez pour l’entendre.',
    wordsLabel: 'Vos mots',
    wordsPlaceholder: 'Par exemple : vouloir acheter yaourt',
    propose: 'Proposer une phrase',
    proposing: 'L’IA réfléchit…',
    sentenceLabel: 'Votre phrase',
    sentenceHint: 'Vous pouvez la modifier avant de valider.',
    validate: 'Valider et lire',
    stop: 'Arrêter la lecture',
    restart: 'Recommencer',
    offline: 'Hors ligne, l’IA ne peut pas proposer de phrase. Écrivez-la vous-même ci-dessous : la lecture marche sans réseau.',
    failed: 'L’IA n’a pas pu proposer de phrase. Réessayez, ou écrivez-la vous-même ci-dessous.',
    rateLimited: 'Trop de demandes en peu de temps. Attendez une minute puis réessayez.',
    noVoice: 'Ce téléphone n’a pas de voix pour cette langue : la phrase sera lue avec la voix par défaut.',
    proposed: 'Phrase proposée : {sentence}',
  },
  en: {
    entryTitle: 'Build a sentence',
    entryDescription: 'Type a few words, the AI suggests a sentence and reads it aloud.',
    back: '← Home',
    title: 'Build a sentence',
    lead: 'Type your words, then press Enter. Fix the sentence if needed, then confirm to hear it.',
    wordsLabel: 'Your words',
    wordsPlaceholder: 'For example: want buy yogurt',
    propose: 'Suggest a sentence',
    proposing: 'The AI is thinking…',
    sentenceLabel: 'Your sentence',
    sentenceHint: 'You can change it before confirming.',
    validate: 'Confirm and read',
    stop: 'Stop reading',
    restart: 'Start over',
    offline: 'Offline, the AI cannot suggest a sentence. Write it yourself below: reading aloud works without a network.',
    failed: 'The AI could not suggest a sentence. Try again, or write it yourself below.',
    rateLimited: 'Too many requests in a short time. Wait a minute, then try again.',
    noVoice: 'This phone has no voice for this language: the sentence will be read with the default voice.',
    proposed: 'Suggested sentence: {sentence}',
  },
  mg: {
    entryTitle: 'Hamorona fehezanteny',
    entryDescription: 'Soraty teny vitsivitsy, manolotra fehezanteny ny IA ary mamaky azy mafy.',
    back: '← Fandraisana',
    title: 'Hamorona fehezanteny',
    lead: 'Soraty ny teninao dia tsindrio ny Entrée. Ahitsio ny fehezanteny raha ilaina, dia ekeo mba hihainoana azy.',
    wordsLabel: 'Ny teninao',
    wordsPlaceholder: 'Ohatra: te hividy yaourt',
    propose: 'Manolora fehezanteny',
    proposing: 'Misaintsaina ny IA…',
    sentenceLabel: 'Ny fehezantenynao',
    sentenceHint: 'Azonao ovaina alohan’ny hanekena azy.',
    validate: 'Ekeo ary vakio',
    stop: 'Ajanony ny famakiana',
    restart: 'Atombohy indray',
    offline: 'Tsy misy tambajotra, tsy afaka manolotra fehezanteny ny IA. Soraty ianao ao ambany: mandeha na tsy misy tambajotra aza ny famakiana.',
    failed: 'Tsy nahavita nanolotra fehezanteny ny IA. Andramo indray, na soraty ianao ao ambany.',
    rateLimited: 'Be loatra ny fangatahana tao anatin’ny fotoana fohy. Andraso iray minitra dia andramo indray.',
    noVoice: 'Tsy misy feo amin’ity fiteny ity ity finday ity: ny feo tsotra no hamaky ny fehezanteny.',
    proposed: 'Fehezanteny natolotra: {sentence}',
  },
};
