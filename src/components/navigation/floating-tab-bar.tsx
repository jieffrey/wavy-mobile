import type { BottomTabBarProps } from 'expo-router/tabs';
import { CalendarDays, House, Ticket, UserRound, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t, type MessageKey } from '@/i18n';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

// Tab bawah berbentuk pil putih melayang di atas konten: Beranda, Kalender, Tiket, Akun.
// Tab aktif = lingkaran gelap (foreground) dengan ikon putih. Rute lain di grup (tabs) (explore, orders)
// tetap ada untuk navigasi, tapi tidak tampil di bar.
const ITEMS: { name: string; icon: LucideIcon; label: MessageKey }[] = [
  { name: 'index', icon: House, label: 'Tabs.home' },
  { name: 'calendar', icon: CalendarDays, label: 'Tabs.calendar' },
  { name: 'tickets', icon: Ticket, label: 'Tabs.tickets' },
  { name: 'profile', icon: UserRound, label: 'Tabs.account' },
];

/** Tinggi bar + jarak ke tepi bawah: konten layar diberi padding bawah sebesar ini supaya tidak tertutup. */
export const TAB_BAR_SPACE = 96;

export function FloatingTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const active = state.routes[state.index]?.name;
  // Beranda tampil penuh tanpa tab bar (navigasi lewat menu ☰ dan ikon tiket di header)
  if (active === 'index') return null;

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, 12) + 4 }}
      className="items-center">
      <View
        accessibilityRole="tablist"
        className="flex-row items-center gap-3 rounded-full bg-background px-3 py-2"
        style={{
          shadowColor: colors.foreground,
          shadowOpacity: 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }}>
        {ITEMS.map(({ name, icon: Icon, label }) => {
          const focused = active === name;
          const route = state.routes.find((r) => r.name === name);
          return (
            <Pressable
              key={name}
              accessibilityRole="tab"
              accessibilityLabel={t(label)}
              accessibilityState={{ selected: focused }}
              hitSlop={4}
              onPress={() => {
                if (!route) return;
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              className={cn(
                'h-11 w-11 items-center justify-center rounded-full',
                focused ? 'bg-foreground' : 'active:bg-muted'
              )}>
              <Icon color={focused ? colors.background : colors.foreground} size={20} strokeWidth={focused ? 2.2 : 1.8} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
