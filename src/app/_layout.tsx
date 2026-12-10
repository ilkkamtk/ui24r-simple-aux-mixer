import { Stack } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';

import { MixerProvider } from '@/mixer/mixer-context';
import { colors } from '@/ui/theme';

export default function RootLayout() {
  // Näyttö pysyy päällä niin kauan kuin sovellus on auki.
  useKeepAwake();

  return (
    <MixerProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'fade',
        }}
      />
    </MixerProvider>
  );
}
