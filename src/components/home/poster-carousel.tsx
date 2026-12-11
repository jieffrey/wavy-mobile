import { Image } from 'expo-image';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { PosterFallback } from '@/components/ui/event-poster';
import { homeLayout, type HomeLayout } from '@/lib/home-layout';
import { colors } from '@/theme/tokens';
import { t } from '@/i18n';
import type { Concert } from '@/types/api';

// Carousel poster: kartu tengah tegak; tetangga kiri/kanan mengintip di tepi layar, diputar 3D menghadap
// ke tengah (rotateY) sekaligus dimiringkan (rotateZ) dengan ujung atas condong ke tengah. Latar penuh = poster aktif yang di-blur, berganti halus saat digeser.

export function carouselMetrics(width: number, screenHeight: number) {
  const l = homeLayout(width, screenHeight);
  return { card: l.card, height: l.posterHeight, item: l.item };
}

const posterOf = (c: Concert) => c.poster_url || c.banner_url || null;

function BackdropLayer({ concert, index, item, x }: { concert: Concert; index: number; item: number; x: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [(index - 1) * item, index * item, (index + 1) * item], [0, 1, 0], Extrapolation.CLAMP),
  }));
  const uri = posterOf(concert);
  if (!uri) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Image source={{ uri }} blurRadius={40} contentFit="cover" transition={0} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

/** Latar blur semua poster; opacity tiap lapisan mengikuti posisi geser. */
export function CarouselBackdrop({ data, x, item }: { data: Concert[]; x: SharedValue<number>; item: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {data.map((c, i) => (
        <BackdropLayer key={c.id} concert={c} index={i} item={item} x={x} />
      ))}
    </View>
  );
}

function PosterCard({
  concert,
  index,
  x,
  metrics,
  onPress,
}: {
  concert: Concert;
  index: number;
  x: SharedValue<number>;
  metrics: ReturnType<typeof carouselMetrics>;
  onPress: () => void;
}) {
  const { item, card, height } = metrics;
  const style = useAnimatedStyle(() => {
    const input = [(index - 1) * item, index * item, (index + 1) * item];
    return {
      transform: [
        { perspective: 900 },
        // menghadap ke tengah: sisi yang dekat kartu tengah tetap tinggi, sisi luar menjauh
        { rotateY: `${interpolate(x.value, input, [50, 0, -50], Extrapolation.CLAMP)}deg` },
        // miring di bidang layar, ujung atas condong ke tengah (kanan berlawanan jarum jam, kiri searah);
        // kartu tengah ikut berputar pelan saat digeser
        { rotateZ: `${interpolate(x.value, input, [-18, 0, 18], Extrapolation.CLAMP)}deg` },
        { scale: interpolate(x.value, input, [0.9, 1, 0.9], Extrapolation.CLAMP) },
      ],
    };
  });
  const uri = posterOf(concert);
  // Frame seperti video referensi (diukur di frame 384 px): pita putih tembus pandang ±6, garis putih tipis
  // di tepi luar, sudut luar ±16 dan sudut gambar ±11. Gambar memenuhi kotak (cover).
  const k = card / 205;
  const frame = Math.max(4, Math.round(6 * k));
  const outerRadius = Math.round(16 * k);
  const innerRadius = Math.round(11 * k);

  return (
    <View style={{ width: item, height, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[
          {
            width: card,
            height,
            borderRadius: outerRadius,
            shadowColor: '#000',
            shadowOpacity: 0.14,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          },
          style,
        ]}>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={concert.title}
          className="flex-1 active:opacity-90"
          style={{
            borderRadius: outerRadius,
            padding: frame - 1,
            borderWidth: 1,
            borderColor: colors.background,
            backgroundColor: `${colors.background}B3`,
          }}>
          <View className="flex-1 overflow-hidden bg-muted" style={{ borderRadius: innerRadius }}>
            {uri ? (
              <Image source={{ uri }} contentFit="cover" transition={150} style={{ flex: 1 }} accessible={false} />
            ) : (
              <PosterFallback title={concert.title} size="lg" />
            )}
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/**
 * Daftar poster horizontal (snap per kartu). `x` = posisi geser (dipakai juga oleh latar & indikator),
 * `onIndexChange` terpanggil saat kartu tengah berganti.
 */
export function PosterCarousel({
  data,
  x,
  onIndexChange,
  onOpen,
}: {
  data: Concert[];
  x: SharedValue<number>;
  onIndexChange: (index: number) => void;
  onOpen: (concert: Concert) => void;
}) {
  const { width, height: screenHeight } = useWindowDimensions();
  const metrics = carouselMetrics(width, screenHeight);
  const side = (width - metrics.item) / 2;

  const onScroll = useAnimatedScrollHandler((e) => {
    x.set(e.contentOffset.x);
  });

  const last = data.length - 1;
  useAnimatedReaction(
    () => Math.min(last, Math.max(0, Math.round(x.value / metrics.item))),
    (current, previous) => {
      if (current !== previous) scheduleOnRN(onIndexChange, current);
    }
  );

  return (
    <Animated.ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={metrics.item}
      decelerationRate="fast"
      disableIntervalMomentum
      scrollEventThrottle={16}
      onScroll={onScroll}
      contentContainerStyle={{ paddingHorizontal: side, paddingVertical: 16 }}
      style={{ flexGrow: 0 }}>
      {data.map((c, i) => (
        <PosterCard key={c.id} concert={c} index={i} x={x} metrics={metrics} onPress={() => onOpen(c)} />
      ))}
    </Animated.ScrollView>
  );
}

// ---------- indikator ----------
// Seperti video: titik putih, maksimal 5 terlihat. Ukuran & terang tiap titik dihitung terus dari posisi
// geser (bukan hanya indeks), jadi berpindah halus saat kartu digeser. Kalau event > 5, deretan titik
// ikut bergeser dan titik di ujung jendela mengecil menandakan masih ada event di luar.
const VISIBLE_DOTS = 5;

function Dot({ i, count, x, item, layout }: { i: number; count: number; x: SharedValue<number>; item: number; layout: HomeLayout }) {
  const pitch = layout.dotActive + layout.dotGap;
  const style = useAnimatedStyle(() => {
    const p = item > 0 ? x.value / item : 0;
    const near = Math.max(0, 1 - Math.abs(p - i)); // 1 = titik aktif
    let size = layout.dotInactive + (layout.dotActive - layout.dotInactive) * near;
    let opacity = 0.5 + 0.5 * near;
    if (count > VISIBLE_DOTS) {
      const half = (VISIBLE_DOTS - 1) / 2;
      const center = Math.min(Math.max(p, half), count - 1 - half);
      const d = Math.abs(i - center);
      // titik di tepi jendela mengecil, di luar jendela hilang
      const edge = interpolate(d, [half - 0.5, half, half + 0.6], [1, 0.55, 0], Extrapolation.CLAMP);
      size *= edge;
      opacity *= edge;
    }
    return { width: size, height: size, borderRadius: size / 2, opacity };
  });
  return (
    <View style={{ width: pitch, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ backgroundColor: colors.background }, style]} />
    </View>
  );
}

export function CarouselDots({
  count,
  index,
  x,
  item,
  layout,
}: {
  count: number;
  index: number;
  x: SharedValue<number>;
  item: number;
  layout: HomeLayout;
}) {
  const pitch = layout.dotActive + layout.dotGap;
  const shown = Math.min(VISIBLE_DOTS, count);
  const strip = useAnimatedStyle(() => {
    if (count <= VISIBLE_DOTS) return { transform: [{ translateX: 0 }] };
    const half = (VISIBLE_DOTS - 1) / 2;
    const p = item > 0 ? x.value / item : 0;
    const center = Math.min(Math.max(p, half), count - 1 - half);
    return { transform: [{ translateX: -(center - half) * pitch }] };
  });
  return (
    <View
      className="self-center overflow-hidden"
      style={{ width: shown * pitch, height: layout.dotActive + 4 }}
      accessible
      accessibilityLabel={t('HomeStage.position', { index: index + 1, total: count })}>
      <Animated.View className="h-full flex-row items-center" style={strip}>
        {Array.from({ length: count }, (_, i) => (
          <Dot key={i} i={i} count={count} x={x} item={item} layout={layout} />
        ))}
      </Animated.View>
    </View>
  );
}

/**
 * Bentuk di bawah indikator seperti video: kotak tipis selebar poster, sedikit lebih gelap dari latar,
 * sudut bawah membulat dan tepi putih halus.
 */
export function CarouselBase({ width, height }: { width: number; height: number }) {
  return (
    <View
      pointerEvents="none"
      className="self-center"
      style={{
        width,
        height,
        borderBottomLeftRadius: Math.round(height * 0.55),
        borderBottomRightRadius: Math.round(height * 0.55),
        backgroundColor: `${colors.foreground}0F`,
        borderWidth: 1,
        borderTopWidth: 0,
        borderColor: `${colors.background}99`,
      }}
    />
  );
}
