import { describe, expect, it, vi } from 'vitest';

import { downloadBlocker, LOCAL_MODEL, localCommands, MIN_MEMORY_BYTES, STORAGE_MARGIN_BYTES, unsupportedReason } from './local-llm-core';

const phone = { nativeAvailable: true, os: 'android', totalMemory: 4 * 1024 ** 3, cpuArchitectures: ['arm64-v8a', 'armeabi-v7a'] };

describe('unsupportedReason', () => {
  it('accepts a 64-bit Android phone with enough memory', () => {
    expect(unsupportedReason(phone)).toBeNull();
    expect(unsupportedReason({ ...phone, cpuArchitectures: ['x86_64'] })).toBeNull();
  });

  it('explains why a phone cannot run the model', () => {
    expect(unsupportedReason({ ...phone, nativeAvailable: false })).toBe('build');
    expect(unsupportedReason({ ...phone, os: 'ios' })).toBe('platform');
    expect(unsupportedReason({ ...phone, cpuArchitectures: ['armeabi-v7a'] })).toBe('cpu');
    expect(unsupportedReason({ ...phone, cpuArchitectures: null })).toBe('cpu');
    expect(unsupportedReason({ ...phone, totalMemory: MIN_MEMORY_BYTES - 1 })).toBe('memory');
    expect(unsupportedReason({ ...phone, totalMemory: null })).toBe('memory');
  });
});

describe('downloadBlocker', () => {
  const enough = LOCAL_MODEL.bytes + STORAGE_MARGIN_BYTES;

  it('downloads on Wi-Fi only, when the model fits', () => {
    expect(downloadBlocker(true, enough)).toBeNull();
    expect(downloadBlocker(false, enough)).toBe('not_wifi');
    expect(downloadBlocker(true, enough - 1)).toBe('storage');
  });

  it('counts what a paused download already wrote', () => {
    expect(downloadBlocker(true, enough - 100, 100)).toBeNull();
  });
});

describe('localCommands', () => {
  const model = (text: string) => ({ complete: vi.fn().mockResolvedValue(text) });

  it('uses the commands the model returns', async () => {
    const answer = model('{"actions":[{"type":"set_language","locale":"en"},{"type":"read_page"}]}');
    await expect(localCommands('Mets en anglais puis lis', answer)).resolves.toEqual([{ type: 'set_language', locale: 'en' }, { type: 'read_page' }]);
    expect(answer.complete).toHaveBeenCalledWith('Mets en anglais puis lis');
  });

  it.each([
    ['invalid JSON', 'sure!'],
    ['a command outside the contract', '{"actions":[{"type":"delete_account"}]}'],
    ['no command', '{"actions":[]}'],
  ])('falls back to the parser on %s', async (_, text) => {
    await expect(localCommands('Agrandis le texte', model(text))).resolves.toEqual([{ type: 'change_text_size', step: 1 }]);
  });

  it('falls back to the parser when inference fails or no model is installed', async () => {
    await expect(localCommands('Stop reading', { complete: vi.fn().mockRejectedValue(new Error('oom')) })).resolves.toEqual([{ type: 'stop_reading' }]);
    await expect(localCommands('Stop reading', null)).resolves.toEqual([{ type: 'stop_reading' }]);
  });
});
