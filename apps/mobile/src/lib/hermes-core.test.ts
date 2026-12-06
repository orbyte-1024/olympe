import { ApiError } from '@olympe/contracts';
import { describe, expect, it, vi } from 'vitest';

import { answerOnDevice, askHermes, stepTextSize } from './hermes-core';

describe('Hestia, on the phone', () => {
  it('understands commands in French, Malagasy and English without a network', async () => {
    expect(await answerOnDevice('Agrandis le texte et lis la page', 'fr')).toEqual({
      reply: 'C’est fait.',
      actions: [{ type: 'change_text_size', step: 1 }, { type: 'read_page' }],
      source: 'device',
    });
    expect((await answerOnDevice('Ataovy malagasy', 'mg')).actions).toEqual([{ type: 'set_language', locale: 'mg' }]);
    expect((await answerOnDevice('Stop reading', 'en')).actions).toEqual([{ type: 'stop_reading' }]);
  });

  it('says what it can do offline instead of guessing', async () => {
    const answer = await answerOnDevice('Raconte une blague', 'fr');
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

  it('loads the local model only when the phone answers', async () => {
    const localModel = vi.fn().mockResolvedValue({ complete: async () => '{"actions":[{"type":"read_page"}]}' });
    const ask = vi.fn().mockResolvedValue({ reply: 'OK.', actions: [], rejected: [], source: 'ai' });
    await askHermes('Lis-moi ça', 'fr', true, ask, localModel);
    expect(localModel).not.toHaveBeenCalled();
    await expect(askHermes('Lis-moi ça', 'fr', false, ask, localModel)).resolves.toMatchObject({ actions: [{ type: 'read_page' }], source: 'device' });
  });

  it('still answers offline when the local model fails to load', async () => {
    const localModel = vi.fn().mockRejectedValue(new Error('out of memory'));
    await expect(askHermes('Stop reading', 'en', false, vi.fn(), localModel)).resolves.toMatchObject({ actions: [{ type: 'stop_reading' }] });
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
