import type { BottomTabBarProps } from 'expo-router/tabs';
import { CalendarDays, House, Ticket, UserRound, type LucideIcon } from 'lucide-react-native';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPill } from '@/components/navigation/glass-pill';

import { t, type MessageKey } from '@/i18n';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

// Tab bawah berbentuk pil kaca (glassmorphism) melayang di atas konten: Beranda, Kalender, Tiket, Akun.
// Tab aktif = lingkaran gelap (foreground) dengan ikon putih. Rute lain di grup (tabs) (explore, orders)
// tetap ada untuk navigasi, tapi tidak tampil di bar.
const ITEMS: { name: string; href: '/' | '/calendar' | '/tickets' | '/profile'; icon: LucideIcon; label: MessageKey }[] = [
  { name: 'index', href: '/', icon: House, label: 'Tabs.home' },
  { name: 'calendar', href: '/calendar', icon: CalendarDays, label: 'Tabs.calendar' },
  { name: 'tickets', href: '/tickets', icon: Ticket, label: 'Tabs.tickets' },
  { name: 'profile', href: '/profile', icon: UserRound, label: 'Tabs.account' },
];

function NavButton({
  icon: Icon,
  label,
  focused,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  focused: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      hitSlop={4}
      onPress={onPress}
      className={cn('h-11 w-11 items-center justify-center rounded-full', focused ? 'bg-foreground' : 'active:bg-foreground/10')}>
      <Icon color={focused ? colors.background : colors.foreground} size={20} strokeWidth={focused ? 2.2 : 1.8} />
    </Pressable>
  );
}

/** Posisi pil: melayang di tengah bawah, di atas safe area. */
function PillDock({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, 12) + 4 }}
      className="items-center">
      <View accessibilityRole="tablist">
        <GlassPill>{children}</GlassPill>
      </View>
    </View>
  );
}

/**
 * Navigasi bawah yang sama di layar luar tab (halaman info event), seperti LOKET X: tidak ada tab aktif,
 * tiap ikon membuka tab-nya.
 */
export function GlassNavBar() {
  return (
    <PillDock>
      {ITEMS.map(({ name, href, icon, label }) => (
        <NavButton key={name} icon={icon} label={t(label)} focused={false} onPress={() => router.navigate(href)} />
      ))}
    </PillDock>
  );
}

/** Tinggi bar + jarak ke tepi bawah: konten layar diberi padding bawah sebesar ini supaya tidak tertutup. */
export const TAB_BAR_SPACE = 96;

export function FloatingTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const active = state.routes[state.index]?.name;
  // Beranda tampil penuh tanpa tab bar (navigasi lewat menu ☰ dan ikon tiket di header)
  if (active === 'index') return null;

  return (
    <PillDock>
      {ITEMS.map(({ name, icon, label }) => {
        const focused = active === name;
        const route = state.routes.find((r) => r.name === name);
        return (
          <NavButton
            key={name}
            icon={icon}
            label={t(label)}
            focused={focused}
            onPress={() => {
              if (!route) return;
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
          />
        );
      })}
    </PillDock>
  );
}
