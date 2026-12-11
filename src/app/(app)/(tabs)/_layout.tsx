import { Tabs } from 'expo-router/tabs';

import { FloatingTabBar } from '@/components/navigation/floating-tab-bar';
import { t } from '@/i18n';

// Tab bawah (pil melayang): Beranda, Kalender, Tiket, Akun. Terbuka juga untuk tamu (belum login):
// Tiket & Akun menampilkan ajakan masuk. Jelajah & Pesanan tetap bisa dibuka lewat navigasi, tanpa ikon di bar.
export default function TabLayout() {
  return (
    <Tabs tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: t('Tabs.home') }} />
      <Tabs.Screen name="calendar" options={{ title: t('Tabs.calendar') }} />
      <Tabs.Screen name="tickets" options={{ title: t('Tabs.tickets') }} />
      <Tabs.Screen name="profile" options={{ title: t('Tabs.account') }} />
      <Tabs.Screen name="explore" options={{ title: t('Tabs.explore'), href: null }} />
      <Tabs.Screen name="orders" options={{ title: t('Tabs.orders'), href: null }} />
    </Tabs>
  );
}
