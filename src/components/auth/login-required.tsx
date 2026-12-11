import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Cloud, Ticket } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { WavyLogo } from '@/components/brand/wavy-logo';
import { TAB_BAR_SPACE } from '@/components/navigation/floating-tab-bar';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { colors } from '@/theme/tokens';

/** Ilustrasi tiket terkunci di atas langit biru: awan, kartu tiket, dan badge logo Wavy. */
function LockedTicketArt() {
  return (
    <View className="h-56 w-full items-center justify-center" accessible={false}>
      <View className="absolute left-6 top-6 opacity-90">
        <Cloud color={colors.background} fill={colors.background} size={44} />
      </View>
      <View className="absolute right-8 top-2 opacity-90">
        <Cloud color={colors.background} fill={colors.background} size={36} />
      </View>
      <View className="absolute right-2 top-24 opacity-80">
        <Cloud color={colors.background} fill={colors.background} size={52} />
      </View>
      <View className="absolute left-0 top-28 opacity-80">
        <Cloud color={colors.background} fill={colors.background} size={40} />
      </View>

      {/* bayangan lantai */}
      <View className="absolute bottom-4 h-6 w-44 rounded-full bg-info/15" />
      <View
        className="h-32 w-48 items-center justify-center rounded-2xl border-4 border-info bg-info-subtle"
        style={{ transform: [{ rotate: '-6deg' }] }}>
        <View className="absolute left-0 right-0 top-1/2 border-t-2 border-dashed border-info/40" />
        <Ticket color={colors.info} size={56} strokeWidth={1.6} />
      </View>
      <View className="absolute top-10 h-16 w-16 items-center justify-center rounded-2xl bg-primary" style={{ transform: [{ rotate: '8deg' }] }}>
        <WavyLogo size={40} color={colors['primary-foreground']} />
      </View>
    </View>
  );
}

/**
 * Layar tab untuk tamu (belum login): judul halaman, ilustrasi, pesan "login dibutuhkan",
 * dan tombol ke /login. Setelah masuk, root layout mengembalikan user ke Beranda.
 */
export function LoginRequired({ title, body }: { title: string; body?: string }) {
  return (
    <Screen>
      <View className="border-b border-border bg-background px-4 pb-3 pt-2">
        <Text variant="display" className="text-lg" accessibilityRole="header">
          {title}
        </Text>
      </View>
      <LinearGradient
        colors={[colors['info-subtle'], `${colors.info}33`, colors.background]}
        locations={[0, 0.45, 0.85]}
        style={{ flex: 1 }}>
        <View className="flex-1 items-center px-6 pt-10" style={{ paddingBottom: TAB_BAR_SPACE }}>
          <LockedTicketArt />
          <View className="mt-4 items-center gap-2">
            <Text variant="display" className="text-center text-lg">
              {t('LoginRequired.title')}
            </Text>
            <Text className="max-w-[320px] text-center text-xs leading-5 text-muted-foreground">
              {body ?? t('LoginRequired.body')}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/login')}
            className="mt-6 min-h-12 items-center justify-center rounded-lg bg-info px-6 active:opacity-80">
            <Text className="font-sans-semibold text-sm text-info-foreground">{t('LoginRequired.action')}</Text>
          </Pressable>
        </View>
      </LinearGradient>
    </Screen>
  );
}
