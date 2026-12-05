import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef } from 'react';

import { api } from './api';
import type { Connection } from './network';
import { createTelemetryQueue } from './telemetry-queue';

export const telemetry = createTelemetryQueue({ storage: AsyncStorage, send: (events) => api.telemetry(events) });

/** Sends queued events when the app starts online and each time the connection comes back. */
export function useTelemetryFlush({ online }: Connection, { lite, ready }: { lite: boolean; ready: boolean }) {
  const wasOnline = useRef<boolean | null>(null);
  useEffect(() => {
    if (!ready) return; // the stored lite setting decides the start-up send
    const reconnected = wasOnline.current === false && online;
    // Lite mode skips the start-up send: queued events wait for the next reconnection.
    const startup = wasOnline.current === null && online && !lite;
    wasOnline.current = online;
    if (reconnected || startup) void telemetry.flush();
  }, [online, lite, ready]);
}
