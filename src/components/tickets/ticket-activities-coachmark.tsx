import { BlurView } from 'expo-blur';
import { History } from 'lucide-react-native';
import { useCallback, useEffect, useRef, type ComponentRef, type RefObject } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { colors } from '@/theme/tokens';

export type AnchorRect = { x: number; y: number; width: number; height: number };

const OPEN_MS = 320;
const CLOSE_MS = 220;
const EASE = Easing.bezier(0.22, 1, 0.36, 1);
// lingkaran sorot sedikit lebih besar dari tombol ikon asli
const RING_PAD = 6;
const ARROW_W = 96;
const ARROW_H = 92;

/** Panah melengkung pink: dari kiri bawah (dekat teks) ke kanan atas (ikon). */
function CurvedArrow() {
  return (
    <Svg width={ARROW_W} height={ARROW_H} viewBox="0 0 96 92" fill="none" accessible={false}>
      <Path
        d="M8 86 C 12 44, 40 18, 84 12"
        stroke={colors.primary}
        strokeWidth={3.5}
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M70 3 L86 12 L72 24"
        stroke={colors.primary}
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

/**
 * Coachmark sekali tampil untuk ikon Aktivitas Tiket: latar biru Wavy + blur menutupi layar, ikon asli disorot
 * dalam lingkaran putih di posisi yang sama, panah pink menunjuk ke ikon, lalu judul, deskripsi, dan "Mengerti".
 * - "Mengerti" / ikon -> tutup lalu buka Aktivitas Tiket (onOpen)
 * - ketuk di tempat lain -> tutup saja (onDismiss)
 * Pemanggil menyimpan status selesai di kedua kasus.
 */
export function TicketActivitiesCoachmark({
  anchor,
  blurTarget,
  onOpen,
  onDismiss,
}: {
  anchor: AnchorRect;
  blurTarget?: RefObject<ComponentRef<typeof View> | null>;
  onOpen: () => void;
  onDismiss: () => void;
}) {
  const { width: screenW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const shown = useSharedValue(0);
  const closing = useRef(false);

  useEffect(() => {
    shown.set(withTiming(1, { duration: OPEN_MS, easing: EASE, reduceMotion: ReduceMotion.System }));
  }, [shown]);

  const close = useCallback(
    (after: () => void) => {
      if (closing.current) return;
      closing.current = true;
      shown.set(
        withTiming(
          0,
          { duration: CLOSE_MS, easing: Easing.in(Easing.quad), reduceMotion: ReduceMotion.System },
          (done) => {
            if (done) scheduleOnRN(after);
          }
        )
      );
    },
    [shown]
  );

  const fade = useAnimatedStyle(() => ({ opacity: shown.value }));
  const ring = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ scale: 0.85 + shown.value * 0.15 }] }));
  // panah & teks menyusul sedikit setelah latar, dengan gerak naik pendek
  const late = useSharedValue(0);
  useEffect(() => {
    late.set(withDelay(140, withTiming(1, { duration: 360, easing: EASE, reduceMotion: ReduceMotion.System })));
  }, [late]);
  const rise = useAnimatedStyle(() => ({
    opacity: Math.min(late.value, shown.value),
    transform: [{ translateY: (1 - late.value) * 10 }],
  }));

  const size = Math.max(anchor.width, anchor.height) + RING_PAD * 2;
  const cx = anchor.x + anchor.width / 2;
  const cy = anchor.y + anchor.height / 2;
  const ringLeft = cx - size / 2;
  const ringTop = cy - size / 2;
  // panah: ujungnya tepat di kiri bawah lingkaran
  const arrowLeft = Math.max(16, ringLeft - ARROW_W + 4);
  const arrowTop = ringTop + size * 0.55;
  const textTop = arrowTop + ARROW_H + 8;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => close(onDismiss)}>
      <Animated.View style={[StyleSheet.absoluteFill, fade]}>
        <BlurView
          intensity={24}
          tint="dark"
          blurTarget={blurTarget}
          blurMethod={blurTarget ? 'dimezisBlurViewSdk31Plus' : 'none'}
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.info, opacity: 0.86 }]} />
      </Animated.View>

      {/* ketuk di mana saja (selain ikon & tombol) = tutup tanpa pindah halaman */}
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => close(onDismiss)}
        accessibilityRole="button"
        accessibilityLabel={t('TicketActivities.dismiss')}
      />

      <Animated.View
        style={[{ position: 'absolute', left: ringLeft, top: ringTop, width: size, height: size }, ring]}
        className="rounded-full">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('TicketActivities.open')}
          onPress={() => close(onOpen)}
          className="flex-1 items-center justify-center rounded-full border-2 border-info-subtle bg-background active:opacity-80"
          style={{
            shadowColor: colors.info,
            shadowOpacity: 0.45,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 0 },
            elevation: 8,
          }}>
          <History color={colors.info} size={22} strokeWidth={2} />
        </Pressable>
      </Animated.View>

      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: arrowLeft, top: arrowTop }, rise]}>
        <CurvedArrow />
      </Animated.View>

      <Animated.View
        style={[
          {
            position: 'absolute',
            left: 24,
            top: textTop,
            width: Math.min(screenW - 48, 360),
            paddingBottom: insets.bottom,
          },
          rise,
        ]}
        className="gap-3">
        <Text
          variant="display"
          className="text-2xl leading-8 tracking-normal text-info-foreground"
          accessibilityRole="header">
          {t('TicketActivities.title')}
        </Text>
        <Text className="text-[15px] leading-6 text-info-foreground/85">{t('TicketActivities.onboardingBody')}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => close(onOpen)}
          className="mt-2 min-h-11 self-start justify-center rounded-full bg-background px-6 active:opacity-80">
          <Text className="font-sans-semibold text-[15px] text-info">{t('TicketActivities.gotIt')}</Text>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}
