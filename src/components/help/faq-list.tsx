import { router } from 'expo-router';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { colors } from '@/theme/tokens';

/**
 * Urutan FAQ Pusat Bantuan (jangan diubah): 1–4 utama, 5–13 setelah "Lihat Pertanyaan Lainnya".
 * Teks pertanyaan & jawaban ada di i18n `Help.faq.<id>.q` / `.a` (id.ts & en.ts). Setiap pertanyaan
 * membuka halaman detail /help/<id> (src/app/(app)/help/[id].tsx).
 */
export const FAQ_IDS = [
  'resendTicket',
  'changeName',
  'wrongNik',
  'paidNoTicket',
  'refund',
  'changePayment',
  'noWhatsapp',
  'websiteLogin',
  'noOtp',
  'wrongEmail',
  'expiredOrder',
  'cardFailed',
  'oneTicket',
] as const;
export type FaqId = (typeof FAQ_IDS)[number];

export const isFaqId = (v: unknown): v is FaqId => typeof v === 'string' && (FAQ_IDS as readonly string[]).includes(v);

/** jumlah pertanyaan sebelum "Lihat Pertanyaan Lainnya" */
const INITIAL_COUNT = 4;

// satu kurva untuk semua perubahan tinggi (daftar memanjang/memendek, elemen di bawahnya bergeser)
const TRANSITION = LinearTransition.duration(260).easing(Easing.out(Easing.cubic)).reduceMotion(ReduceMotion.System);

function FaqCard({ id, enterDelay }: { id: FaqId; enterDelay?: number }) {
  return (
    <Animated.View
      layout={TRANSITION}
      entering={enterDelay !== undefined ? FadeInDown.duration(260).delay(enterDelay).reduceMotion(ReduceMotion.System) : undefined}
      exiting={FadeOut.duration(160).reduceMotion(ReduceMotion.System)}
      className="overflow-hidden rounded-[14px] border border-border bg-background">
      <Pressable
        accessibilityRole="link"
        onPress={() => router.push({ pathname: '/help/[id]', params: { id } })}
        className="min-h-14 justify-center px-4 py-4 active:bg-muted">
        <Text className="font-sans-medium text-[15px] leading-[22px] text-foreground">{t(`Help.faq.${id}.q`)}</Text>
      </Pressable>
    </Animated.View>
  );
}

/** Judul "FAQ", kartu pertanyaan (membuka halaman detail), dan tombol lihat lebih banyak / sedikit. */
export function FaqList() {
  const [showAll, setShowAll] = useState(false);
  const items = showAll ? FAQ_IDS : FAQ_IDS.slice(0, INITIAL_COUNT);

  return (
    <View className="gap-4">
      <Text variant="display" className="text-xl" accessibilityRole="header">
        {t('Help.faqTitle')}
      </Text>
      <View className="gap-3">
        {items.map((id, i) => (
          <FaqCard
            key={id}
            id={id}
            // hanya pertanyaan tambahan yang dianimasikan masuk, bergantian tipis
            enterDelay={i >= INITIAL_COUNT ? (i - INITIAL_COUNT) * 35 : undefined}
          />
        ))}
      </View>
      <Animated.View layout={TRANSITION} className="items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showAll }}
          onPress={() => setShowAll((v) => !v)}
          hitSlop={8}
          className="min-h-11 flex-row items-center gap-1.5 rounded-lg px-3 active:opacity-70">
          <Text className="font-sans-semibold text-[15px] text-info">{showAll ? t('Help.seeLess') : t('Help.seeMore')}</Text>
          {showAll ? (
            <ChevronUp color={colors.info} size={18} strokeWidth={2.2} />
          ) : (
            <ChevronDown color={colors.info} size={18} strokeWidth={2.2} />
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}

export { TRANSITION as HELP_TRANSITION };
