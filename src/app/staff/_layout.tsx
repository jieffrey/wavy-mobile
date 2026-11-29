import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

// Mode petugas gate (hanya role staff). Root layout melindungi grup ini dengan Stack.Protected (sesi staff).
export default function StaffLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
