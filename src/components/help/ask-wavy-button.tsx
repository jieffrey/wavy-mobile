import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { openSupport, supportUrl } from '@/lib/support';
import { colors } from '@/theme/tokens';

const AVATAR = require('../../../assets/images/help/ask-wavy-avatar.png') as number;

/** tinggi area yang perlu dikosongkan di bawah konten supaya tombol tidak menutupi apa pun */
export const ASK_WAVY_CLEARANCE = 88;

const shadow = Platform.select({
  ios: { shadowColor: colors.info, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  default: { elevation: 6 },
});

/**
 * Tombol mengambang "Ask Wavy" (kanan bawah). Membuka chat/CS dari EXPO_PUBLIC_SUPPORT_URL bila ada; selama
 * belum ada, menjelaskan lewat bottom sheet bahwa fiturnya segera hadir (tanpa chat palsu).
 */
export function AskWavyButton() {
  const insets = useSafeAreaInsets();
  const [soonOpen, setSoonOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('Help.askWavy')}
        accessibilityHint={t('Help.askWavyHint')}
        onPress={() => (supportUrl() ? openSupport() : setSoonOpen(true))}
        className="absolute right-4 flex-row items-center gap-2.5 rounded-full bg-info py-1.5 pl-1.5 pr-5 active:opacity-90"
        style={[{ bottom: insets.bottom + 16 }, shadow]}>
        <Image
          source={AVATAR}
          contentFit="cover"
          style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: colors.background }}
          accessible={false}
        />
        <Text className="font-sans-bold text-[15px] text-white">{t('Help.askWavy')}</Text>
      </Pressable>

      <BottomSheet visible={soonOpen} onClose={() => setSoonOpen(false)} accessibilityLabel={t('Help.askWavySoon.title')}>
        <View className="items-center gap-3 px-6 pt-6">
          <Image source={AVATAR} contentFit="cover" style={{ width: 64, height: 64, borderRadius: 32 }} accessible={false} />
          <Text variant="display" className="text-center text-xl" accessibilityRole="header">
            {t('Help.askWavySoon.title')}
          </Text>
          <Text className="text-center text-sm leading-5 text-muted-foreground">{t('Help.askWavySoon.body')}</Text>
          <Button variant="info" size="lg" label={t('Help.askWavySoon.ok')} onPress={() => setSoonOpen(false)} className="mt-2 self-stretch" />
        </View>
      </BottomSheet>
    </>
  );
}
