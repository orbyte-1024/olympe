import { describe, expect, it } from 'vitest';

import { isProfileOn, toggleProfile } from './reading-profiles';

const base = { textSize: 'm', contrast: 'normal', dyslexiaFont: false, reduceMotion: false } as const;

describe('reading profiles', () => {
  it('applies a profile and reads it as on', () => {
    const patch = toggleProfile(base, 'lowVision');
    expect(patch).toEqual({ textSize: 'l', contrast: 'high' });
    expect(isProfileOn({ ...base, ...patch }, 'lowVision')).toBe(true);
  });

  it('turns off by restoring only its own settings, and reads hand-made matches as on', () => {
    expect(toggleProfile({ ...base, textSize: 'l', contrast: 'high', dyslexiaFont: true }, 'lowVision')).toEqual({ textSize: 'm', contrast: 'normal' });
    expect(isProfileOn({ ...base, reduceMotion: true }, 'motion')).toBe(true);
    expect(isProfileOn({ ...base, contrast: 'dark', textSize: 'l' }, 'lowVision')).toBe(false);
  });
});
