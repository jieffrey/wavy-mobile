import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { purgeEndedManifests, wipeAll, wipeManifests } from '@/lib/staff/db';
import { releaseFeedback } from '@/lib/staff/feedback';
import { useStaffSession } from '@/store/staff-session';
import { StaffSyncProvider } from '@/store/staff-sync';
import { colors } from '@/theme/tokens';

/**
 * Mode petugas gate (hanya role staff). Root layout melindungi grup ini dengan Stack.Protected (sesi staff).
 * Data pribadi di HP dihapus otomatis (PLAN-v3 §7.3 #2): event selesai (date + 24 jam), staff dinonaktifkan,
 * atau keluar. Antrean scan tanpa nama pemilik disimpan sampai terkirim (kecuali saat keluar).
 */
export default function StaffLayout() {
  const { onSignOut, onInactive } = useStaffSession();

  useEffect(() => {
    const offSignOut = onSignOut(wipeAll);
    const offInactive = onInactive(wipeManifests);
    purgeEndedManifests().catch(() => {});
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') purgeEndedManifests().catch(() => {});
    });
    return () => {
      offSignOut();
      offInactive();
      sub.remove();
      releaseFeedback();
    };
  }, [onSignOut, onInactive]);

  return (
    <StaffSyncProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="events/[id]/index" />
        <Stack.Screen name="events/[id]/scan" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        {/* Akun petugas: Ubah Profil, Ubah Kata Sandi, halaman info (sama dengan pelanggan) */}
        <Stack.Screen name="profile" />
        <Stack.Screen name="password" />
        <Stack.Screen name="about" />
        <Stack.Screen name="terms" />
        <Stack.Screen name="privacy" />
      </Stack>
    </StaffSyncProvider>
  );
}
