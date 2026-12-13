import { useEffect, useState, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { t } from '@/i18n';
import { overlay } from '@/theme/tokens';

// Durasi & kurva buka/tutup sama supaya terasa konsisten. Buka: ease-out halus (cepat lalu melambat,
// tanpa pantulan). Tutup: ease-in yang setara (pelan lalu cepat keluar layar).
const DURATION = 340;
const EASE_OPEN = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_CLOSE = Easing.bezier(0.4, 0, 0.7, 0.2);

/**
 * Bottom sheet reusable: panel putih bersudut atas besar yang naik dari luar layar, dengan latar gelap
 * yang memudar bersamaan. Dirender di dalam Modal (transparan) supaya selalu di atas tab bar & header.
 * Mengetuk area gelap / tombol back Android memanggil onClose; sheet baru di-unmount setelah animasi
 * tutup selesai, lalu onClosed dipanggil (aman untuk aksi yang me-mount ulang navigator).
 */
export function BottomSheet({
  visible,
  onClose,
  onClosed,
  accessibilityLabel,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  onClosed?: () => void;
  accessibilityLabel?: string;
  children: ReactNode;
}) {
  const { height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  // 0 = tertutup (sheet di bawah layar, latar bening), 1 = terbuka
  const progress = useSharedValue(0);
  // tinggi sheet terukur; sebelum terukur pakai tinggi layar supaya pasti di luar layar
  const sheetH = useSharedValue(screenH);
  const [measured, setMeasured] = useState(false);

  if (visible && !mounted) setMounted(true);

  // buka: tunggu tinggi sheet terukur supaya slide-up mulai tepat dari tepi bawah layar
  useEffect(() => {
    if (visible && mounted && measured) {
      progress.set(withTiming(1, { duration: DURATION, easing: EASE_OPEN, reduceMotion: ReduceMotion.System }));
    }
  }, [visible, mounted, measured, progress]);

  // tutup: turun keluar layar, lalu unmount
  useEffect(() => {
    if (visible || !mounted) return;
    const finish = () => {
      setMounted(false);
      setMeasured(false);
      onClosed?.();
    };
    if (!measured) {
      finish();
      return;
    }
    progress.set(withTiming(0, { duration: DURATION, easing: EASE_CLOSE, reduceMotion: ReduceMotion.System }, (done) => {
      if (done) scheduleOnRN(finish);
    }));
    // onClosed sebaiknya stabil (useCallback) supaya animasi tutup tidak dimulai ulang
  }, [visible, mounted, measured, progress, onClosed]);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - progress.value) * sheetH.value }] }));

  if (!mounted) return null;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: overlay.scrim }, scrimStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('Common.close')}
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          accessibilityLabel={accessibilityLabel}
          onLayout={(e) => {
            sheetH.set(e.nativeEvent.layout.height);
            if (!measured) setMeasured(true);
          }}
          className="absolute bottom-0 left-0 right-0 rounded-t-[28px] bg-background"
          style={[{ paddingBottom: insets.bottom + 12, maxHeight: screenH - insets.top - 24 }, sheetStyle]}>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}
