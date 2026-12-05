import { describe, expect, it } from 'vitest';

import { shouldReduceMotion } from './motion-preference';

describe('shouldReduceMotion', () => {
  it('respects either the app setting or the system preference', () => {
    expect(shouldReduceMotion(false, false)).toBe(false);
    expect(shouldReduceMotion(true, false)).toBe(true);
    expect(shouldReduceMotion(false, true)).toBe(true);
  });
});
