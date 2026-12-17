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
      <Stack.Screen name="about" />
      <Stack.Screen name="privacy" />
      {/* hasil Hapus Akun: dibuka tepat sebelum sesi dihapus, jadi tidak dijaga login */}
      <Stack.Screen name="account/deactivated" options={{ gestureEnabled: false }} />
      <Stack.Protected guard={signedIn} redirectTo="/login">
        <Stack.Screen name="concerts/[id]/checkout" />
        <Stack.Screen name="orders/[id]/index" />
        <Stack.Screen name="orders/[id]/pay" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="orders/[id]/simulate" />
        <Stack.Screen name="tickets/[id]" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="ticket-activities/index" />
        <Stack.Screen name="ticket-activities/history" />
        {/* Akun: Detail Akun, Edit Profil, Hapus Akun (email -> OTP -> konfirmasi) */}
        <Stack.Screen name="account/index" />
        <Stack.Screen name="account/edit" />
        <Stack.Screen name="account/delete" />
        <Stack.Screen name="account/delete-verify" />
        <Stack.Screen name="account/delete-confirm" options={{ gestureEnabled: false }} />
      </Stack.Protected>
    </Stack>
  );
}
