import { Tabs } from 'expo-router/tabs';
import { CalendarCheck, History, UserRound, type LucideIcon } from 'lucide-react-native';
import type { ColorValue } from 'react-native';

import { t } from '@/i18n';
import { colors, fonts } from '@/theme/tokens';

function icon(Icon: LucideIcon) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Icon color={String(color)} size={size - 2} />;
  }
  return TabIcon;
}

// Tab mode staff: Event tugas, Riwayat scan, Akun.
export default function StaffTabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors['muted-foreground'],
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: fonts['sans-medium'], fontSize: 11 },
      }}>
      <Tabs.Screen name="index" options={{ title: t('Staff.tabs.events'), tabBarIcon: icon(CalendarCheck) }} />
      <Tabs.Screen name="history" options={{ title: t('Staff.tabs.history'), tabBarIcon: icon(History) }} />
      <Tabs.Screen name="account" options={{ title: t('Staff.tabs.account'), tabBarIcon: icon(UserRound) }} />
    </Tabs>
  );
}
