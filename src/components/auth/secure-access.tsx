import { StatusBar } from 'expo-status-bar';
import { Check } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WavyLogo } from '@/components/brand/wavy-logo';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { colors } from '@/theme/tokens';

// nama brand, tidak diterjemahkan
const BRAND = 'WAVY'; // i18n-ignore

function Dot({ value, className }: { value: SharedValue<number>; className: string }) {
  const style = useAnimatedStyle(() => ({
    opacity: 0.25 + value.value * 0.75,
    transform: [{ scale: 0.8 + value.value * 0.2 }],
  }));
  return <Animated.View className={`h-2.5 w-2.5 rounded-full ${className}`} style={style} />;
}

/** Tiga titik yang menyala bergantian (indikator memuat). tone muted = abu muda (layar Lengkapi Profil). */
export function LoadingDots({ tone = 'info' }: { tone?: 'info' | 'muted' }) {
  const dot = tone === 'muted' ? 'bg-input' : 'bg-info';
  const a = useSharedValue(0);
  const b = useSharedValue(0);
  const c = useSharedValue(0);
  useEffect(() => {
    const pulse = (delay: number) =>
      withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 360, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 360, easing: Easing.in(Easing.quad) })
          ),
          -1,
          false,
          undefined,
          ReduceMotion.System
        )
      );
    a.value = pulse(0);
    b.value = pulse(180);
    c.value = pulse(360);
  }, [a, b, c]);
  return (
    <View className="flex-row items-center gap-2" accessibilityRole="progressbar">
      <Dot value={a} className={dot} />
      <Dot value={b} className={dot} />
      <Dot value={c} className={dot} />
    </View>
  );
}

/** Logo WAVY di tengah atas (layar akses aman & Lengkapi Profil). */
export function BrandMark() {
  return (
    <View
      className="flex-row items-center justify-center gap-2"
      accessible
      accessibilityRole="header"
      accessibilityLabel={BRAND}>
      <WavyLogo size={32} color={colors.info} />
      <Text className="font-display text-[26px] leading-8 tracking-tight text-foreground">{BRAND}</Text>
    </View>
  );
}

/**
 * Layar "akses aman" setelah OTP berhasil: logo WAVY di atas tengah, lingkaran biru bercentang putih,
 * "Just a moment...", deskripsi, tiga titik memuat, dan catatan sesi di bawah. Hanya tampilan; prosesnya
 * (simpan sesi & muat profil) dijalankan pemanggil (AuthScreen) dan selalu selesai.
 */
export function SecureAccessScreen() {
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-background" accessibilityLiveRegion="polite">
      <StatusBar style="dark" />
      <View className="pt-4">
        <BrandMark />
      </View>

      <View className="flex-1 items-center justify-center gap-5 px-8">
        <View className="h-24 w-24 items-center justify-center rounded-full bg-info">
          <Check color={colors['info-foreground']} size={48} strokeWidth={3} />
        </View>
        <Text className="text-center font-display text-[26px] leading-9 tracking-tight text-foreground">
          {t('SecureAccess.title')}
        </Text>
        <Text className="max-w-[300px] text-center text-sm leading-6 text-muted-foreground">
          {t('SecureAccess.body')}
        </Text>
        <View className="pt-2">
          <LoadingDots />
        </View>
      </View>

      <Text className="px-8 pb-6 text-center text-xs leading-5 text-muted-foreground">{t('SecureAccess.footer')}</Text>
    </SafeAreaView>
  );
}
