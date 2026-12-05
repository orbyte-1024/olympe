import type { AssistantAction } from '@olympe/contracts';
import * as Speech from 'expo-speech';

import { getAtlasAccessibilitySnapshot, setAtlasAccessibility } from './atlas-accessibility';
import { stepTextSize } from './hermes-core';

const VOICES = { fr: 'fr-FR', mg: 'mg-MG', en: 'en-US' } as const;

/** Applies Hermès's actions to the phone's reading settings (shared with Atlas) and to the voice. */
export function applyHermesActions(actions: AssistantAction[], pageText: () => string) {
  for (const action of actions) {
    // Read again on each action: "lis en anglais" changes the language before reading.
    const { settings } = getAtlasAccessibilitySnapshot();
    switch (action.type) {
      case 'set_language':
        void setAtlasAccessibility({ locale: action.locale });
        break;
      case 'change_text_size':
        void setAtlasAccessibility({ textSize: stepTextSize(settings.textSize, action.step) });
        break;
      case 'read_page':
        void Speech.stop();
        Speech.speak(pageText(), { language: VOICES[settings.locale] });
        break;
      case 'stop_reading':
        void Speech.stop();
        break;
    }
  }
}
