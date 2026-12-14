import { Stack } from 'expo-router';

import { useSession } from '@/store/session';
import { colors } from '@/theme/tokens';

// Layar customer. Tab, detail konser (+ halaman info event), Pusat Bantuan & Syarat dan Ketentuan terbuka untuk tamu; checkout, pesanan, detail tiket, dan notifikasi
// butuh login (tamu yang membukanya dipindah ke /login).
export default function AppLayout() {
  const signedIn = useSession().status === 'signed-in';
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="concerts/[id]/index" />
      <Stack.Screen name="concerts/[id]/info" />
      <Stack.Screen name="help/index" />
      <Stack.Screen name="help/[id]" />
      <Stack.Screen name="terms" />
      <Stack.Protected guard={signedIn} redirectTo="/login">
        <Stack.Screen name="concerts/[id]/checkout" />
        <Stack.Screen name="orders/[id]/index" />
        <Stack.Screen name="orders/[id]/pay" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="orders/[id]/simulate" />
        <Stack.Screen name="tickets/[id]" />
        <Stack.Screen name="notifications" />
      </Stack.Protected>
    </Stack>
  );
}
