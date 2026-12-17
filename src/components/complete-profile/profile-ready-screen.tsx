import { StatusBar } from 'expo-status-bar';
import { Check } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark, LoadingDots } from '@/components/auth/secure-access';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { colors } from '@/theme/tokens';

export const REDIRECT_SECONDS = 2;

/**
 * "Mohon Tunggu..." setelah profil tersimpan di server: logo, lingkaran biru bercentang, tiga titik abu, lalu
 * hitung mundur 2 detik dan `onDone` (sekali saja). Waktu dihitung dari tenggat, bukan jumlah tick, jadi aman
 * saat app sempat di latar belakang: begitu aktif lagi dan tenggat lewat, langsung selesai. Timer dibersihkan
 * saat unmount.
 */
export function ProfileReadyScreen({ onDone, title, body }: { onDone: () => void; title?: string; body?: string }) {
  const [left, setLeft] = useState(REDIRECT_SECONDS);
  const done = useRef(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const deadline = Date.now() + REDIRECT_SECONDS * 1000;
    const check = () => {
      if (done.current) return;
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        done.current = true;
        clearInterval(timer);
        onDoneRef.current();
        return;
      }
      setLeft(Math.ceil(remaining / 1000));
    };
    const timer = setInterval(check, 200);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') check();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-background" accessibilityLiveRegion="polite">
      <StatusBar style="dark" />
      <View className="pt-4">
        <BrandMark />
      </View>

      <View className="flex-1 items-center justify-center px-8">
        <View className="h-[100px] w-[100px] items-center justify-center rounded-full bg-info">
          <Check color={colors['info-foreground']} size={52} strokeWidth={3} />
        </View>
        <Text
          className="mt-8 text-center font-sans-bold text-[26px] leading-9 text-foreground"
          accessibilityRole="header">
          {title ?? t('CompleteProfile.successTitle')}
        </Text>
        <Text className="mt-3 max-w-[320px] text-center text-base leading-6 text-muted-foreground">
          {body ?? t('CompleteProfile.successBody')}
        </Text>
        <View className="mt-6">
          <LoadingDots tone="muted" />
        </View>
        <Text className="mt-10 text-center text-sm leading-5 text-muted-foreground/70">
          {left === 1
            ? t('CompleteProfile.redirectInOne')
            : t('CompleteProfile.redirectIn', { count: Math.max(left, 1) })}
        </Text>
      </View>
    </SafeAreaView>
  );
}
