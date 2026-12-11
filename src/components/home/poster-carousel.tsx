import { Image } from 'expo-image';
import { useState } from 'react';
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
import { t } from '@/i18n';
import type { Concert } from '@/types/api';

// Carousel poster: kartu tengah tegak; tetangga kiri/kanan mengintip di tepi layar, diputar 3D menghadap
// ke tengah (rotateY) sekaligus dimiringkan (rotateZ) dengan ujung atas condong ke tengah. Latar penuh = poster aktif yang di-blur, berganti halus saat digeser.

export function carouselMetrics(width: number) {
  const card = Math.round(Math.min(width * 0.54, 260));
  // jarak antarkartu mengikuti referensi: celah ±9% lebar layar antara kartu tengah dan titik terdekat
  // kartu tetangga (yang sudah diputar & dimiringkan)
  return { card, height: Math.round(card * 1.37), item: Math.round(card + width * 0.1) };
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
  // Rasio asli poster (lebar/tinggi) dari gambar yang termuat; sebelum termuat pakai rasio kotak standar.
  // Kartu dipas ke dalam kotak card x height tanpa memotong: poster tegak memakai tinggi penuh,
  // poster lebar/kotak memakai lebar penuh dan lebih pendek.
  const [ratio, setRatio] = useState(card / height);
  const boxRatio = card / height;
  const w = ratio >= boxRatio ? card : Math.round(height * ratio);
  const h = ratio >= boxRatio ? Math.round(card / ratio) : height;

  return (
    <View style={{ width: item, height, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[
          {
            width: w,
            height: h,
            borderRadius: 18,
            shadowColor: '#000',
            shadowOpacity: 0.22,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 10 },
            elevation: 10,
          },
          style,
        ]}>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={concert.title}
          className="flex-1 overflow-hidden rounded-[18px] border-[4px] border-background bg-background active:opacity-90">
          {uri ? (
            <Image
              source={{ uri }}
              contentFit="contain"
              transition={150}
              style={{ flex: 1, borderRadius: 14 }}
              accessible={false}
              onLoad={(e) => {
                const { width: iw, height: ih } = e.source;
                if (iw > 0 && ih > 0) setRatio(iw / ih);
              }}
            />
          ) : (
            <View className="flex-1 overflow-hidden rounded-[14px]">
              <PosterFallback title={concert.title} size="lg" />
            </View>
          )}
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
  const { width } = useWindowDimensions();
  const metrics = carouselMetrics(width);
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
      contentContainerStyle={{ paddingHorizontal: side, paddingVertical: 24 }}
      style={{ flexGrow: 0 }}>
      {data.map((c, i) => (
        <PosterCard key={c.id} concert={c} index={i} x={x} metrics={metrics} onPress={() => onOpen(c)} />
      ))}
    </Animated.ScrollView>
  );
}

/** Indikator posisi: maksimal 5 titik; titik di tepi jendela mengecil kalau masih ada kartu di luar. */
export function CarouselDots({ count, index }: { count: number; index: number }) {
  const size = Math.min(5, count);
  // jendela 5 titik, titik aktif di tengah selama masih ada kartu di kedua sisi
  const start = Math.min(Math.max(0, index - 2), count - size);

  return (
    <View
      className="h-3 flex-row items-center justify-center gap-1.5"
      accessible
      accessibilityLabel={t('HomeStage.position', { index: index + 1, total: count })}>
      {Array.from({ length: size }, (_, k) => {
        const i = start + k;
        const active = i === index;
        const edge = (k === 0 && start > 0) || (k === size - 1 && start + size < count);
        const dot = active ? 8 : edge ? 4 : 6;
        return (
          <View
            key={i}
            style={{ width: dot, height: dot, borderRadius: dot / 2 }}
            className={active ? 'bg-foreground' : 'bg-foreground/30'}
          />
        );
      })}
    </View>
  );
}
