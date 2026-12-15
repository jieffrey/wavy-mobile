import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_SPACE } from '@/components/navigation/floating-tab-bar';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';

// Ilustrasi maskot + awan (1536 x 1024, latar transparan), ditampilkan utuh dengan rasio asli.
export const MY_TICKETS_GUEST_ART = require('../../../assets/images/account/my-tickets.png') as number;
export const MY_TICKETS_EMPTY_ART = require('../../../assets/images/account/my-tickets-login.png') as number;
const ART_RATIO = 1536 / 1024;
// langit biru muda: biru langit lembut di atas -> hampir putih di bawah (sama untuk kedua state)
const SKY = ['#CFE6FF', '#E6F2FF', '#F7FBFF'] as const;

/** Header Tiket Saya: latar putih, judul tebal rata kiri, aksi opsional di kanan (ikon Aktivitas Tiket). */
export function MyTicketsHeader({ right }: { right?: ReactNode }) {
  return (
    <View className="min-h-14 flex-row items-center justify-between gap-3 bg-background px-4 pb-3 pt-2">
      <Text className="flex-1 font-sans-bold text-2xl leading-8 text-foreground" accessibilityRole="header">
        {t('MyTickets.title')}
      </Text>
      {right}
    </View>
  );
}

/**
 * Isi Tiket Saya saat tidak ada daftar tiket: langit biru, maskot di tengah, judul, deskripsi, tombol biru.
 * Dipakai tamu (Masuk atau Daftar) dan akun tanpa tiket aktif (Pusat Bantuan). Bisa di-scroll di layar pendek;
 * tombol tidak tertutup tab bar.
 */
export function MyTicketsHero({
  art,
  title,
  description,
  action,
}: {
  art: number;
  title: string;
  description: string;
  action: { label: string; icon?: ReactNode; onPress: () => void };
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const artWidth = Math.min(width - 32, 520);
  // tombol 320 lebar di layar 390, mengikuti lebar layar dengan sisa margin samping
  const buttonWidth = Math.min((width * 320) / 390, width - 48);

  return (
    <LinearGradient colors={SKY} locations={[0, 0.5, 1]} style={{ flex: 1 }}>
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerClassName="grow items-center justify-center px-6 pt-6"
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom + 16 }}>
        <Image
          source={art}
          contentFit="contain"
          style={{ width: artWidth, height: artWidth / ART_RATIO }}
          accessible={false}
        />
        <Text
          className="mt-4 text-center font-sans-bold text-[22px] leading-8 text-foreground"
          accessibilityRole="header">
          {title}
        </Text>
        <Text className="mt-2 max-w-[340px] text-center text-sm leading-[22px] text-muted-foreground">
          {description}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={action.onPress}
          className="mt-7 h-14 flex-row items-center justify-center gap-2 rounded-xl bg-info active:opacity-80"
          style={{ width: buttonWidth }}>
          {action.icon}
          <Text className="font-sans-semibold text-base text-info-foreground">{action.label}</Text>
        </Pressable>
      </ScrollView>
    </LinearGradient>
  );
}
