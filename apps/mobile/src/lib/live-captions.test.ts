import { describe, expect, it } from 'vitest';

import { appendCaption, cleanCaption } from './live-captions';

describe('cleanCaption', () => {
  it('keeps speech and tidies its spacing', () => {
    expect(cleanCaption('  Bonjour,   on commence ?  ')).toBe('Bonjour, on commence ?');
  });

  it('drops silence and the lines Whisper invents on it', () => {
    for (const text of ['', '   ', '[BLANK_AUDIO]', '(musique)', '*applaudissements*', 'Sous-titres réalisés par la communauté d’Amara.org', 'Merci d’avoir regardé cette vidéo !', 'Thanks for watching!']) {
      expect(cleanCaption(text)).toBeNull();
    }
  });
});

describe('appendCaption', () => {
  it('adds a line, ignores silence and keeps only the latest lines', () => {
    expect(appendCaption(['a'], '[BLANK_AUDIO]')).toEqual(['a']);
    expect(appendCaption(['a', 'b'], 'c', 2)).toEqual(['b', 'c']);
  });
});
