import { ApiError } from '@olympe/contracts';
import { describe, expect, it, vi } from 'vitest';

import { answerOnDevice, askHermes, stepTextSize } from './hermes-core';

describe('Hestia, on the phone', () => {
  it('understands commands in French, Malagasy and English without a network', () => {
    expect(answerOnDevice('Agrandis le texte et lis la page', 'fr')).toEqual({
      reply: 'C’est fait.',
      actions: [{ type: 'change_text_size', step: 1 }, { type: 'read_page' }],
      source: 'device',
    });
    expect(answerOnDevice('Ataovy malagasy', 'mg').actions).toEqual([{ type: 'set_language', locale: 'mg' }]);
    expect(answerOnDevice('Stop reading', 'en').actions).toEqual([{ type: 'stop_reading' }]);
  });

  it('says what it can do offline instead of guessing', () => {
    const answer = answerOnDevice('Raconte une blague', 'fr');
    expect(answer.actions).toEqual([]);
    expect(answer.reply).toContain('Hors ligne');
  });
});

describe('askHermes', () => {
  it('asks the server when online', async () => {
    const ask = vi.fn().mockResolvedValue({ reply: 'OK.', actions: [{ type: 'read_page' }], rejected: [], source: 'ai' });
    await expect(askHermes('Lis la page', 'fr', true, ask)).resolves.toMatchObject({ reply: 'OK.', source: 'ai' });
    expect(ask).toHaveBeenCalledWith({ message: 'Lis la page', locale: 'fr' });
  });

  it('answers on the phone when offline, without calling the server', async () => {
    const ask = vi.fn();
    await expect(askHermes('Lis la page', 'fr', false, ask)).resolves.toMatchObject({ source: 'device' });
    expect(ask).not.toHaveBeenCalled();
  });

  it('falls back to the phone when the server fails', async () => {
    const ask = vi.fn().mockRejectedValue(new ApiError('timeout'));
    await expect(askHermes('Agrandis le texte', 'fr', true, ask)).resolves.toMatchObject({
      source: 'device',
      actions: [{ type: 'change_text_size', step: 1 }],
    });
  });
});

describe('stepTextSize', () => {
  it('moves one size and stays within small and large', () => {
    expect(stepTextSize('m', 1)).toBe('l');
    expect(stepTextSize('l', 1)).toBe('l');
    expect(stepTextSize('m', -1)).toBe('s');
    expect(stepTextSize('s', -1)).toBe('s');
  });
});
