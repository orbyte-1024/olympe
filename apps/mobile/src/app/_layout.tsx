import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { useLiteMode } from '@/lib/lite-mode';
import { useConnection } from '@/lib/network';
import { useTelemetryFlush } from '@/lib/telemetry';

export default function RootLayout() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const connection = useConnection();
  useTelemetryFlush(connection, useLiteMode(connection));

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
        }}
      />
    </>
  );
}
