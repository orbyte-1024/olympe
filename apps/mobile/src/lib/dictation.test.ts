import { describe, expect, it, vi } from 'vitest';

import { insertTranscript, loadLocalEngine, transcribeRecording, type LocalEngine, type WhisperModule } from './dictation';

const WAV = 'file:///cache/dictation.wav';
const engine = (text: string | Error): LocalEngine => ({
  transcribe: () => (text instanceof Error ? Promise.reject(text) : Promise.resolve(text)),
});

function deps(overrides: Partial<Parameters<typeof transcribeRecording>[2]> = {}) {
  return {
    local: async () => null,
    online: true,
    server: vi.fn(async () => 'depuis le serveur'),
    deleteFile: vi.fn(),
    ...overrides,
  };
}

describe('transcribeRecording', () => {
  it('transcribes locally, offline, without calling the server', async () => {
    const d = deps({ local: async () => engine(' Bonjour '), online: false });
    expect(await transcribeRecording(WAV, 'fr', d)).toEqual({ text: 'Bonjour', source: 'local' });
    expect(d.server).not.toHaveBeenCalled();
    expect(d.deleteFile).toHaveBeenCalledWith(WAV);
  });

  it('falls back to the server when no local model is available', async () => {
    const d = deps();
    expect(await transcribeRecording(WAV, 'mg', d)).toEqual({ text: 'depuis le serveur', source: 'server' });
    expect(d.server).toHaveBeenCalledWith(WAV, 'mg');
  });

  it('falls back to the server when the local engine fails', async () => {
    const d = deps({ local: async () => engine(new Error('native crash')) });
    expect(await transcribeRecording(WAV, 'fr', d)).toMatchObject({ source: 'server' });
  });

  it('explains that offline dictation needs the model', async () => {
    const d = deps({ online: false });
    expect(await transcribeRecording(WAV, 'fr', d)).toEqual({ error: 'offline_no_model' });
    expect(d.deleteFile).toHaveBeenCalledWith(WAV);
  });

  it('reports an empty transcript', async () => {
    expect(await transcribeRecording(WAV, 'fr', deps({ local: async () => engine('  ') }))).toEqual({ error: 'empty' });
  });

  it('deletes the recording even when the server fails', async () => {
    const d = deps({ server: vi.fn(() => Promise.reject(new Error('502'))) });
    expect(await transcribeRecording(WAV, 'fr', d)).toEqual({ error: 'failed' });
    expect(d.deleteFile).toHaveBeenCalledOnce();
  });
});

describe('loadLocalEngine', () => {
  const whisper: WhisperModule = {
    initWhisper: async () => ({ transcribe: (_path, { language }) => ({ promise: Promise.resolve({ result: `ok:${language}` }) }) }),
  };
  const base = { nativeAvailable: true, modelUri: 'file:///model.bin', modelExists: () => true, importWhisper: async () => whisper };

  it('runs whisper.rn with the language hint', async () => {
    const local = await loadLocalEngine(base);
    expect(await local?.transcribe(WAV, 'en')).toBe('ok:en');
  });

  it('returns null in Expo Go without touching the native module', async () => {
    const importWhisper = vi.fn(async () => whisper);
    expect(await loadLocalEngine({ ...base, nativeAvailable: false, importWhisper })).toBeNull();
    expect(importWhisper).not.toHaveBeenCalled();
  });

  it('returns null before the model is downloaded', async () => {
    expect(await loadLocalEngine({ ...base, modelExists: () => false })).toBeNull();
  });

  it('returns null when the native module is not linked', async () => {
    const importWhisper = () => Promise.reject(new Error("TurboModuleRegistry.getEnforcing(...): 'RNWhisper' could not be found"));
    expect(await loadLocalEngine({ ...base, importWhisper })).toBeNull();
  });
});

describe('insertTranscript', () => {
  it('appends with one space within maxLength', () => {
    expect(insertTranscript('hors', 'ligne')).toBe('hors ligne');
    expect(insertTranscript('', 'abc', 2)).toBe('ab');
  });
});
