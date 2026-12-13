import { Image } from 'expo-image';
import { router } from 'expo-router';
import { CalendarDays, Languages, MessageCircleQuestion, UserRound, X, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { useLanguageChooser } from '@/hooks/use-language-chooser';
import { t } from '@/i18n';
import { openWebPage, webPageUrl } from '@/lib/web-links';
import { colors } from '@/theme/tokens';

// Menu Beranda (ikon ☰): tombol tutup bulat, kartu menu (Akun, Kalender Event, Bahasa, Pusat Bantuan),
// lalu dua stiker foto Wavy yang "melayang" di bawahnya. Kedua gambar sudah berbingkai putih & sedikit miring
// dari aslinya; di sini hanya ditambah putaran tipis dan bayangan. Saat menu dibuka keduanya "dilempar" ke
// tempatnya: naik dari bawah, sedikit lebih kecil & lebih miring, lalu mendarat memantul pelan bergantian.

const STICKER_WIDE = require('../../../assets/images/onboarding/wavy-3-horizontal.png') as number;
const STICKER_SQUARE = require('../../../assets/images/onboarding/wavy-1-kotak.png') as number;
// rasio asli (lebar / tinggi) file PNG
const WIDE_RATIO = 843 / 597;
const SQUARE_RATIO = 799 / 784;

const softShadow = {
  shadowColor: colors.foreground,
  shadowOpacity: 0.12,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
};

function Row({ icon: Icon, label, onPress, last }: { icon: LucideIcon; label: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`min-h-14 flex-row items-center gap-4 px-5 py-3.5 active:bg-muted ${last ? '' : 'border-b border-border'}`}>
      <Icon color={colors.foreground} size={21} strokeWidth={1.8} />
      <Text className="font-sans-medium text-[15px] text-foreground">{label}</Text>
    </Pressable>
  );
}

/**
 * Stiker foto: gambar transparan berbingkai putih. Bayangan hanya di iOS (mengikuti bentuk gambar);
 * elevation Android akan menggambar kotak bayangan di sekeliling area transparan, jadi tidak dipakai.
 */
function Sticker({
  source,
  width,
  ratio,
  rotate,
  delay,
  style,
}: {
  source: number;
  width: number;
  ratio: number;
  /** kemiringan akhir (derajat) */
  rotate: number;
  /** jeda sebelum stiker mulai masuk (ms) */
  delay: number;
  style: object;
}) {
  // 0 = belum masuk (di bawah, kecil, lebih miring), 1 = posisi akhir
  const p = useSharedValue(0);
  const fade = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withSpring(1, { damping: 13, stiffness: 140, mass: 0.9, reduceMotion: ReduceMotion.System }));
    fade.value = withDelay(delay, withTiming(1, { duration: 220, reduceMotion: ReduceMotion.System }));
  }, [p, fade, delay]);
  const animated = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [
      { translateY: (1 - p.value) * 70 },
      { rotate: `${rotate * (1 + (1 - p.value) * 2.5)}deg` },
      { scale: 0.86 + 0.14 * p.value },
    ],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', width, height: width / ratio }, Platform.OS === 'ios' ? softShadow : null, style, animated]}>
      <Image source={source} contentFit="contain" style={{ flex: 1 }} accessible={false} />
    </Animated.View>
  );
}

/** Area hiasan: ukuran stiker mengikuti lebar layar, lalu diperkecil kalau tinggi area tidak cukup. */
function Stickers() {
  const { width } = useWindowDimensions();
  const [area, setArea] = useState(0);
  // stiker kotak mulai di 62% tinggi stiker lebar (saling tumpuk sedikit, seperti foto yang ditaruh)
  const OVERLAP = 0.62;
  const wide = width * 0.66;
  const square = width * 0.56;
  const needed = (wide / WIDE_RATIO) * OVERLAP + square / SQUARE_RATIO + 24;
  const scale = area > 0 ? Math.min(1, area / needed) : 1;
  const wideW = wide * scale;
  const squareW = square * scale;

  return (
    <View className="flex-1" onLayout={(e) => setArea(e.nativeEvent.layout.height)}>
      {area > 0 ? (
        <>
          <Sticker source={STICKER_WIDE} width={wideW} ratio={WIDE_RATIO} rotate={-4} delay={120} style={{ top: 12, left: width * 0.05 }} />
          <Sticker
            source={STICKER_SQUARE}
            width={squareW}
            ratio={SQUARE_RATIO}
            rotate={4}
            delay={260}
            style={{ top: 12 + (wideW / WIDE_RATIO) * OVERLAP, right: width * 0.06 }}
          />
        </>
      ) : null}
    </View>
  );
}

export function HomeMenu({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const chooseLanguage = useLanguageChooser('/');
  const go = (fn: () => void) => () => {
    onClose();
    fn();
  };
  const hasHelp = webPageUrl('/how-to-buy') !== null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 bg-surface/95">
        <SafeAreaView edges={['top', 'bottom', 'left', 'right']} className="flex-1">
          <View className="px-4 pt-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('Menu.close')}
              onPress={onClose}
              hitSlop={8}
              className="h-11 w-11 items-center justify-center rounded-full bg-background active:opacity-70"
              style={{ ...softShadow, shadowRadius: 8, elevation: 4 }}>
              <X color={colors.foreground} size={20} />
            </Pressable>
          </View>

          {visible ? (
            <Animated.View
              entering={FadeInDown.duration(220).reduceMotion(ReduceMotion.System)}
              className="mx-4 mt-4 overflow-hidden rounded-2xl bg-background"
              style={{ ...softShadow, elevation: 5 }}>
              <Row icon={UserRound} label={t('Menu.account')} onPress={go(() => router.navigate('/profile'))} />
              <Row icon={CalendarDays} label={t('Menu.calendar')} onPress={go(() => router.navigate('/calendar'))} />
              <Row icon={Languages} label={t('Menu.language')} onPress={go(() => setTimeout(chooseLanguage, 350))} last={!hasHelp} />
              {hasHelp ? (
                <Row icon={MessageCircleQuestion} label={t('Menu.help')} onPress={go(() => openWebPage('/how-to-buy'))} last />
              ) : null}
            </Animated.View>
          ) : null}

          <Stickers />
        </SafeAreaView>
      </View>
    </Modal>
  );
}
