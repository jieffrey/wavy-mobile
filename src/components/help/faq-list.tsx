import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import { t, tMaybe } from '@/i18n';
import { colors } from '@/theme/tokens';

/**
 * Urutan FAQ Pusat Bantuan (jangan diubah). Teks pertanyaan & jawaban ada di i18n `Help.faq.<id>.q` / `.a`.
 * Untuk mengisi jawaban: tambahkan `a: '...'` di id.ts dan en.ts; selama belum ada, kartu menampilkan
 * `Help.answerPending` (tidak ada jawaban/kebijakan yang dikarang).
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
type FaqId = (typeof FAQ_IDS)[number];

/** jumlah pertanyaan sebelum "Lihat Pertanyaan Lainnya" */
const INITIAL_COUNT = 5;

// satu kurva untuk semua perubahan tinggi (kartu membuka, daftar memanjang, kartu di bawahnya bergeser)
const TRANSITION = LinearTransition.duration(260).easing(Easing.out(Easing.cubic)).reduceMotion(ReduceMotion.System);

function FaqItem({ id, open, onToggle, enterDelay }: { id: FaqId; open: boolean; onToggle: () => void; enterDelay?: number }) {
  const rotation = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    rotation.set(withTiming(open ? 1 : 0, { duration: 240, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }));
  }, [open, rotation]);
  const chevronStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value * 180}deg` }] }));

  const answer = tMaybe(`Help.faq.${id}.a`);

  return (
    <Animated.View
      layout={TRANSITION}
      entering={enterDelay !== undefined ? FadeInDown.duration(260).delay(enterDelay).reduceMotion(ReduceMotion.System) : undefined}
      exiting={FadeOut.duration(160).reduceMotion(ReduceMotion.System)}
      className="overflow-hidden rounded-[14px] border border-border bg-background">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        className="min-h-14 flex-row items-center gap-3 px-4 py-4 active:bg-muted">
        <Text className="flex-1 font-sans-medium text-[15px] leading-[22px] text-foreground">{t(`Help.faq.${id}.q`)}</Text>
        <Animated.View style={chevronStyle}>
          <ChevronDown color={colors['muted-foreground']} size={20} strokeWidth={2} />
        </Animated.View>
      </Pressable>
      {open ? (
        <Animated.View
          entering={FadeIn.duration(220).delay(60).reduceMotion(ReduceMotion.System)}
          exiting={FadeOut.duration(120).reduceMotion(ReduceMotion.System)}
          className="px-4 pb-4">
          <View className="mb-3 h-px bg-border" />
          <Text className={answer ? 'text-sm leading-[21px] text-foreground' : 'text-sm italic leading-[21px] text-muted-foreground'}>
            {answer ?? t('Help.answerPending')}
          </Text>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

/** Judul "FAQ", kartu accordion (satu terbuka sekaligus), dan tombol lihat lebih banyak / sedikit. */
export function FaqList() {
  const [showAll, setShowAll] = useState(false);
  const [openId, setOpenId] = useState<FaqId | null>(null);
  const items = showAll ? FAQ_IDS : FAQ_IDS.slice(0, INITIAL_COUNT);

  function toggleAll() {
    if (showAll && openId && FAQ_IDS.indexOf(openId) >= INITIAL_COUNT) setOpenId(null);
    setShowAll((v) => !v);
  }

  return (
    <View className="gap-4">
      <Text variant="display" className="text-xl" accessibilityRole="header">
        {t('Help.faqTitle')}
      </Text>
      <View className="gap-3">
        {items.map((id, i) => (
          <FaqItem
            key={id}
            id={id}
            open={openId === id}
            onToggle={() => setOpenId((cur) => (cur === id ? null : id))}
            // hanya pertanyaan tambahan yang dianimasikan masuk, bergantian tipis
            enterDelay={i >= INITIAL_COUNT ? (i - INITIAL_COUNT) * 35 : undefined}
          />
        ))}
      </View>
      <Animated.View layout={TRANSITION} className="items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showAll }}
          onPress={toggleAll}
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
