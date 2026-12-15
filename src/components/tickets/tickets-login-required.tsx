import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_SPACE } from '@/components/navigation/floating-tab-bar';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';

// Maskot + awan (1536 x 1024), ditampilkan utuh dengan rasio asli.
const ART = require('../../../assets/images/account/my-tickets-login.png') as number;
const ART_RATIO = 1536 / 1024;
// langit biru muda: biru langit lembut di atas -> hampir putih di bawah
const SKY = ['#CFE6FF', '#E6F2FF', '#F7FBFF'] as const;
// referensi desain selebar 740px; ukuran diskalakan ke lebar layar
const REF_WIDTH = 740;

/**
 * Tiket Saya untuk tamu (belum login): judul, langit biru dengan maskot, "login dibutuhkan", dan tombol ke
 * alur masuk/daftar yang sudah ada (/login). Setelah login, tab menampilkan Tiket Saya biasa.
 */
export function TicketsLoginRequired() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scale = width / REF_WIDTH;
  const artWidth = Math.min(width - 32, 520);
  // tombol 320 x 66 di referensi; minimal 220 x 52 supaya teks muat & mudah disentuh
  const buttonWidth = Math.min(Math.max(320 * scale, 220), width - 48);
  const buttonHeight = Math.max(66 * scale, 52);

  return (
    <Screen>
      <View className="bg-background px-4 pb-3 pt-2">
        {/* ukuran judul sama dengan judul halaman tab lain (PageHeader) */}
        <Text className="font-sans-bold text-2xl leading-8 text-foreground" accessibilityRole="header">
          {t('TicketsLoginRequired.title')}
        </Text>
      </View>
      <LinearGradient colors={SKY} locations={[0, 0.5, 1]} style={{ flex: 1 }}>
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerClassName="grow items-center justify-center px-6 pt-6"
          contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom + 16 }}>
          <Image
            source={ART}
            contentFit="contain"
            style={{ width: artWidth, height: artWidth / ART_RATIO }}
            accessible={false}
          />
          <Text
            className="mt-4 text-center font-sans-bold text-[22px] leading-8 text-foreground"
            accessibilityRole="header">
            {t('TicketsLoginRequired.heading')}
          </Text>
          <Text className="mt-2 max-w-[340px] text-center text-sm leading-[22px] text-muted-foreground">
            {t('TicketsLoginRequired.body')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/login')}
            className="mt-7 items-center justify-center rounded-xl bg-info active:opacity-80"
            style={{ width: buttonWidth, height: buttonHeight }}>
            <Text className="font-sans-bold text-base text-info-foreground">{t('TicketsLoginRequired.action')}</Text>
          </Pressable>
        </ScrollView>
      </LinearGradient>
    </Screen>
  );
}
