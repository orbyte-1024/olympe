import { ApiError } from '@olympe/contracts';
import { describe, expect, it, vi } from 'vitest';

import { SENTENCE_BUILDER_MESSAGES } from '../content/sentence-builder';
import { hasVoiceFor, proposeSentence } from './sentence-builder-core';

describe('proposeSentence', () => {
  it('asks the server with trimmed words and the locale', async () => {
    const compose = vi.fn().mockResolvedValue({ sentence: 'Je voudrais acheter un yaourt.' });
    await expect(proposeSentence('  vouloir acheter yaourt ', 'fr', true, compose)).resolves.toEqual({
      status: 'ok',
      sentence: 'Je voudrais acheter un yaourt.',
    });
    expect(compose).toHaveBeenCalledWith({ words: 'vouloir acheter yaourt', locale: 'fr' });
  });

  it('does not call the server when offline', async () => {
    const compose = vi.fn();
    await expect(proposeSentence('manger pain', 'fr', false, compose)).resolves.toEqual({ status: 'offline' });
    expect(compose).not.toHaveBeenCalled();
  });

  it.each([
    [new ApiError('offline'), 'offline'],
    [new ApiError('rate_limited', 429), 'rate_limited'],
    [new ApiError('server', 503), 'failed'],
    [new ApiError('timeout'), 'failed'],
    [new Error('boom'), 'failed'],
  ])('turns %s into %s', async (error, status) => {
    const compose = vi.fn().mockRejectedValue(error);
    await expect(proposeSentence('a b', 'en', true, compose)).resolves.toEqual({ status });
  });
});

describe('hasVoiceFor', () => {
  it('matches the language part of the voice, whatever the separator', () => {
    const voices = [{ language: 'fr-FR' }, { language: 'en_US' }];
    expect(hasVoiceFor(voices, 'fr')).toBe(true);
    expect(hasVoiceFor(voices, 'en')).toBe(true);
    expect(hasVoiceFor(voices, 'mg')).toBe(false);
    expect(hasVoiceFor([], 'fr')).toBe(false);
  });
});

describe('sentence builder messages', () => {
  it('has every message in French, English and Malagasy', () => {
    const keys = Object.keys(SENTENCE_BUILDER_MESSAGES.fr).sort();
    for (const locale of ['en', 'mg'] as const) {
      expect(Object.keys(SENTENCE_BUILDER_MESSAGES[locale]).sort()).toEqual(keys);
      for (const value of Object.values(SENTENCE_BUILDER_MESSAGES[locale])) expect(value.trim()).not.toBe('');
    }
  });
});
