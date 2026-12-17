import { Image } from 'expo-image';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Pattern, Polygon, Stop } from 'react-native-svg';

import { WavyLogo } from '@/components/brand/wavy-logo';
import { Text } from '@/components/ui/text';
import { t, type MessageKey } from '@/i18n';
import { colors } from '@/theme/tokens';

// Pembuka layar masuk ala LOKET X: tiga slide (judul, deskripsi, ilustrasi karakter Wavy) yang berganti sendiri
// dan bisa digeser. Tiap slide punya warna latar sendiri (navy, biru, pink Wavy) dengan sorot lampu tipis dan pola
// titik di pojok; latar berganti halus mengikuti geseran. Ilustrasi menempel di bawah, di belakang panel putih.

const SLIDES: { key: 'account' | 'experience' | 'skip'; bg: string; image: number; ratio: number }[] = [
  { key: 'account', bg: colors.navy, image: require('../../../assets/images/auth/auth-slide-account.png'), ratio: 720 / 735 },
  { key: 'experience', bg: colors.info, image: require('../../../assets/images/auth/auth-slide-experience.png'), ratio: 720 / 706 },
  { key: 'skip', bg: colors.primary, image: require('../../../assets/images/auth/auth-slide-skip.png'), ratio: 720 / 856 },
];
const AUTO_MS = 3800;
// seberapa jauh ilustrasi masuk ke balik panel putih (px), supaya tepi bawahnya tidak terlihat
const ART_OVERLAP = 56;
// ilustrasi sedikit lebih besar dari ruang kosong di bawah teks: kelebihannya naik ke belakang blok teks
// (teks tetap di depan) dan turun ke balik panel putih
const ART_SCALE = 1.12;

/** Sorot lampu dari atas + pola titik di pojok kanan atas, seperti latar LOKET X. */
function Lights({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.background} stopOpacity={0.16} />
          <Stop offset="1" stopColor={colors.background} stopOpacity={0} />
        </LinearGradient>
        <Pattern id="dots" width={9} height={9} patternUnits="userSpaceOnUse">
          <Circle cx={2} cy={2} r={1.3} fill={colors.background} fillOpacity={0.14} />
        </Pattern>
      </Defs>
      <Polygon points={`${width * 0.02},0 ${width * 0.2},0 ${width * 0.62},${height} ${width * 0.3},${height}`} fill="url(#beam)" />
      <Polygon points={`${width * 0.72},0 ${width * 0.9},0 ${width * 0.66},${height} ${width * 0.4},${height}`} fill="url(#beam)" />
      <Polygon points={`${width * 0.62},0 ${width},0 ${width},${height * 0.26}`} fill="url(#dots)" />
    </Svg>
  );
}

function Backdrop({ index, x, width, color }: { index: number; x: SharedValue<number>; width: number; color: string }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(x.value / Math.max(1, width), [index - 1, index, index + 1], [0, 1, 0], Extrapolation.CLAMP),
  }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color }, style]} />;
}

function Dot({ index, x, width }: { index: number; x: SharedValue<number>; width: number }) {
  const style = useAnimatedStyle(() => {
    const p = interpolate(x.value / Math.max(1, width), [index - 1, index, index + 1], [0, 1, 0], Extrapolation.CLAMP);
    return { width: 6 + p * 22, opacity: 0.45 + p * 0.55 };
  });
  return <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: colors.background }, style]} />;
}

/**
 * Latar & isi bagian atas layar masuk. `top` = tinggi area tombol tutup/logo, `bottom` = tinggi panel putih
 * (ilustrasi ditaruh tepat di atasnya, sedikit tertutup panel).
 */
export function AuthCarousel({ width, height, top, bottom }: { width: number; height: number; top: number; bottom: number }) {
  const reduceMotion = useReducedMotion();
  const list = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const x = useSharedValue(0);
  const [index, setIndex] = useState(0);
  const [dragging, setDragging] = useState(false);

  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x;
  });

  // ganti slide otomatis; berhenti selama digeser, mulai lagi dari slide yang sedang tampil
  useEffect(() => {
    if (reduceMotion || dragging || width <= 0) return;
    const timer = setTimeout(() => {
      const next = (index + 1) % SLIDES.length;
      list.current?.scrollTo({ x: next * width, animated: true });
      setIndex(next);
    }, AUTO_MS);
    return () => clearTimeout(timer);
  }, [index, dragging, width, reduceMotion]);

  // ruang untuk ilustrasi: dari bawah blok teks sampai di balik tepi atas panel putih. Ilustrasi selalu
  // menempel ke panel (bagian bawahnya tertutup panel), berapa pun tinggi layar dan panelnya.
  const textBlock = 118;
  const artTop = top + textBlock + 8;
  const artBottom = height - bottom + ART_OVERLAP;
  const artSpace = Math.max(120, artBottom - artTop);

  return (
    <View style={[StyleSheet.absoluteFill, { height }]} pointerEvents="box-none">
      {SLIDES.map((s, i) => (
        <Backdrop key={s.key} index={i} x={x} width={width} color={s.bg} />
      ))}
      <Lights width={width} height={height} />

      {/* logo putih di tengah, sejajar tombol tutup */}
      <View pointerEvents="none" className="absolute left-0 right-0 flex-row items-center justify-center gap-1.5" style={{ top: top - 46, height: 40 }}>
        <WavyLogo size={30} color={colors.background} />
        <Text className="font-display text-[22px] text-primary-foreground">{t('Auth.brand')}</Text>
      </View>

      <Animated.ScrollView
        ref={list}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => setDragging(true)}
        onMomentumScrollEnd={(e) => {
          setDragging(false);
          setIndex(Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width)));
        }}
        style={{ position: 'absolute', top: 0, left: 0, width, height: artBottom }}
        accessibilityRole="adjustable"
        accessibilityLabel={t(`Auth.slides.${SLIDES[index].key}.title` as MessageKey)}>
        {SLIDES.map((s) => {
          const artW = Math.min(width, artSpace * ART_SCALE * s.ratio);
          return (
            <View key={s.key} style={{ width, height: artBottom }}>
              <Image
                source={s.image}
                contentFit="contain"
                accessible={false}
                style={{ position: 'absolute', bottom: 0, left: (width - artW) / 2, width: artW, height: artW / s.ratio }}
              />
              <View className="gap-1 px-5" style={{ marginTop: top + 8 }}>
                <Text className="font-sans-semibold text-[20px] leading-7 text-primary-foreground" accessibilityRole="header">
                  {t(`Auth.slides.${s.key}.title` as MessageKey)}
                </Text>
                <Text className="text-[13.5px] leading-5 text-primary-foreground/85">{t(`Auth.slides.${s.key}.sub` as MessageKey)}</Text>
              </View>
            </View>
          );
        })}
      </Animated.ScrollView>

      {/* titik halaman di bawah teks, kiri seperti LOKET X */}
      <View pointerEvents="none" className="absolute left-5 flex-row items-center gap-1.5" style={{ top: top + textBlock - 26 }}>
        {SLIDES.map((s, i) => (
          <Dot key={s.key} index={i} x={x} width={width} />
        ))}
      </View>
    </View>
  );
}
