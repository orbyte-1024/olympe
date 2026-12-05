import { AccessibilityInfo } from 'react-native';
import { useEffect, useState } from 'react';

export { shouldReduceMotion } from './motion-preference';

export function useSystemReducedMotion(): boolean {
  const [systemPreference, setSystemPreference] = useState(false);

  useEffect(() => {
    let preferenceChanged = false;
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        preferenceChanged = true;
        setSystemPreference(enabled);
      },
    );

    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (!preferenceChanged) setSystemPreference(enabled);
      })
      .catch((error: unknown) => {
        console.warn('Atlas system motion preference could not be read.', error);
      });

    return () => subscription.remove();
  }, []);

  return systemPreference;
}
