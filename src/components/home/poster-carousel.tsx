import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  ReduceMotion,
  interpolate,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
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

// ---------- loop tanpa ujung ----------
// Mulai 3 event, carousel berputar terus: daftar event diulang beberapa kali dan dibuka di salinan tengah. `x` =
// posisi geser relatif terhadap kartu pertama salinan tengah (0 = event pertama di tengah), jadi bisa negatif.
// Setiap kali geseran berhenti, posisi dipindah diam-diam ke kartu yang sama di salinan tengah (isinya identik,
// tidak terlihat), sehingga ujung daftar tidak pernah tercapai. Di bawah 3 event, kartu tetangga kiri & kanan akan
// sama-sama menampilkan event yang sama, jadi carousel tetap biasa.
const MIN_LOOP = 3;
/** jumlah kartu virtual minimal; jauh melebihi satu geseran sehingga ujungnya tidak tercapai sebelum dipindah */
const LOOP_CARDS = 100;

export function isLoop(count: number) {
  'worklet';
  return count >= MIN_LOOP;
}

/** modulo yang selalu positif */
function wrap(v: number, n: number) {
  'worklet';
  return ((v % n) + n) % n;
}

/**
 * Jarak posisi geser `p` (satuan kartu) ke event `i`. Mode loop: jarak terpendek memutar, dalam [-n/2, n/2],
 * jadi event terakhir bertetangga dengan event pertama.
 */
export function offsetFrom(p: number, i: number, count: number) {
  'worklet';
  const d = p - i;
  if (!isLoop(count)) return d;
  const r = wrap(d, count);
  return r > count / 2 ? r - count : r;
}

function BackdropLayer({ concert, index, count, item, x }: { concert: Concert; index: number; count: number; item: number; x: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(offsetFrom(item > 0 ? x.value / item : 0, index, count), [-1, 0, 1], [0, 1, 0], Extrapolation.CLAMP),
  }));
  const uri = posterOf(concert);
  if (!uri) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Image source={{ uri }} blurRadius={40} contentFit="cover" transition={0} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

/**
 * Latar blur poster; opacity tiap lapisan mengikuti posisi geser. Hanya lapisan kartu aktif & tetangganya yang
 * dipasang: lapisan lain opacity-nya 0, dan memasang 10 gambar layar penuh ber-blur sekaligus saat Beranda pertama
 * dibuka membuat render awal tersendat beberapa detik (latar blur & susunan belum jadi). Indeks aktif berganti di
 * tengah geseran, jadi lapisan berikutnya sudah terpasang sebelum mulai terlihat.
 */
export function CarouselBackdrop({ data, x, item, index }: { data: Concert[]; x: SharedValue<number>; item: number; index: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {data.map((c, i) =>
        Math.abs(offsetFrom(index, i, data.length)) <= 1 ? (
          <BackdropLayer key={c.id} concert={c} index={i} count={data.length} item={item} x={x} />
        ) : null
      )}
    </View>
  );
}

/**
 * true setelah poster yang terlihat di layar pertama (kartu tengah + tetangga kanan, juga sumber latar blur) ada di
 * cache memori. Selama belum, Beranda menampilkan kerangka, bukan panggung yang latar & posternya muncul belakangan.
 * Poster lain diunduh di belakang supaya langsung siap saat digeser. Gagal unduh tetap dianggap siap (kartu
 * menampilkan fallback-nya sendiri), jadi Beranda tidak pernah tertahan di kerangka.
 */
export function useCarouselReady(data: Concert[]): boolean {
  const critical = data.slice(0, 2).map(posterOf).filter((u): u is string => !!u);
  const rest = data.slice(2).map(posterOf).filter((u): u is string => !!u);
  const key = critical.join('\n');
  const restKey = rest.join('\n');
  const [readyKey, setReadyKey] = useState<string | null>(null);

  useEffect(() => {
    if (!key) return;
    let alive = true;
    Image.prefetch(key.split('\n'), 'memory-disk')
      .catch(() => false)
      .then(() => {
        if (alive) setReadyKey(key);
      });
    return () => {
      alive = false;
    };
  }, [key]);

  useEffect(() => {
    if (restKey) Image.prefetch(restKey.split('\n'), 'memory-disk').catch(() => false);
  }, [restKey]);

  return !key || readyKey === key;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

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
  // Ketuk kartu ala LOKET X: kartu sedikit mengecil saat ditekan, poster memudar jadi kaca putih, lalu detail
  // event dibuka (poster di detail muncul dari putih yang memudar). Kartu kembali normal setelah layar tertutup.
  const press = useSharedValue(0);
  const veil = useSharedValue(0);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 - press.value * 0.04 }] }));
  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.value }));
  const open = () => {
    veil.set(
      withSequence(
        withTiming(0.92, { duration: 170, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System }, (done) => {
          if (done) scheduleOnRN(onPress);
        }),
        // kembali normal diam-diam setelah detail menutupi beranda
        withDelay(900, withTiming(0, { duration: 1 }))
      )
    );
  };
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
        <AnimatedPressable
          onPress={open}
          onPressIn={() => press.set(withTiming(1, { duration: 110, reduceMotion: ReduceMotion.System }))}
          onPressOut={() => press.set(withTiming(0, { duration: 180, reduceMotion: ReduceMotion.System }))}
          accessibilityRole="button"
          accessibilityLabel={concert.title}
          className="flex-1"
          style={[
            pressStyle,
            {
              borderRadius: outerRadius,
              padding: frame - 1,
              borderWidth: 1,
              borderColor: colors.background,
              backgroundColor: `${colors.background}B3`,
            },
          ]}>
          <View className="flex-1 overflow-hidden bg-muted" style={{ borderRadius: innerRadius }}>
            {uri ? (
              <Image source={{ uri }} contentFit="cover" transition={150} style={{ flex: 1 }} accessible={false} />
            ) : (
              <PosterFallback title={concert.title} size="lg" />
            )}
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }, veilStyle]} />
          </View>
        </AnimatedPressable>
      </Animated.View>
    </View>
  );
}

/**
 * Daftar poster horizontal (snap per kartu), berputar tanpa ujung mulai 3 event (lihat "loop tanpa ujung").
 * `x` = posisi geser relatif (dipakai juga oleh latar & indikator), `onIndexChange` terpanggil dengan indeks event
 * (0..n-1) saat kartu tengah berganti.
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
  const { item } = metrics;
  const side = (width - item) / 2;
  const count = data.length;
  const loop = isLoop(count);
  // jumlah salinan ganjil supaya ada salinan tengah; `start` = kartu virtual event pertama di salinan tengah
  const copies = loop ? 2 * Math.ceil(LOOP_CARDS / count / 2) + 1 : 1;
  const start = loop ? count * ((copies - 1) / 2) : 0;
  const base = start * item;
  const ref = useAnimatedRef<Animated.ScrollView>();

  // kartu tengah (relatif, bisa negatif) untuk membatasi kartu yang dirender
  const [center, setCenter] = useState(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      x.set(e.contentOffset.x - base);
    },
    onMomentumEnd: (e) => {
      if (!loop || item <= 0) return;
      const rel = e.contentOffset.x - base;
      const v = Math.round(rel / item);
      if (v >= 0 && v < count) return;
      // pindah ke kartu yang sama di salinan tengah; sisa geser (biasanya 0 setelah snap) dipertahankan
      const target = wrap(v, count) * item + (rel - v * item);
      x.set(target);
      scrollTo(ref, base + target, 0, false);
    },
  });

  useAnimatedReaction(
    () => {
      const v = Math.round(item > 0 ? x.value / item : 0);
      return loop ? v : Math.min(count - 1, Math.max(0, v));
    },
    (current, previous) => {
      if (current === previous) return;
      scheduleOnRN(setCenter, current);
      scheduleOnRN(onIndexChange, loop ? wrap(current, count) : current);
    }
  );

  // Hanya kartu di sekitar posisi sekarang dan di sekitar posisi tujuan pemindahan (salinan tengah) yang dirender;
  // sisanya tempat kosong selebar kartu. Posisi tujuan sudah terpasang sebelum geseran berhenti, jadi saat
  // dipindah tidak ada kartu yang kosong sekejap.
  const home = loop ? wrap(center, count) : center;
  const near = (rel: number) => Math.abs(rel - center) <= 2 || Math.abs(rel - home) <= 2;

  return (
    <Animated.ScrollView
      key={count}
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={item}
      decelerationRate="fast"
      disableIntervalMomentum
      scrollEventThrottle={16}
      onScroll={onScroll}
      contentOffset={{ x: base, y: 0 }}
      contentContainerStyle={{ paddingHorizontal: side, paddingVertical: 16 }}
      style={{ flexGrow: 0 }}>
      {Array.from({ length: count * copies }, (_, v) => {
        const c = data[v % count];
        const rel = v - start;
        return near(rel) ? (
          <PosterCard key={v} concert={c} index={rel} x={x} metrics={metrics} onPress={() => onOpen(c)} />
        ) : (
          <View key={v} style={{ width: item }} />
        );
      })}
    </Animated.ScrollView>
  );
}

// ---------- indikator ----------
// Seperti video: titik putih, maksimal 5 terlihat. Ukuran & terang tiap titik dihitung terus dari posisi
// geser (bukan hanya indeks), jadi berpindah halus saat kartu digeser. Kalau event > 5, deretan titik
// ikut bergeser dan titik di ujung jendela mengecil menandakan masih ada event di luar.
const VISIBLE_DOTS = 5;

/** posisi geser dalam satuan event, 0..n (mode loop: dibungkus, n-1..n = dari event terakhir ke pertama) */
function dotPosition(xv: number, item: number, count: number) {
  'worklet';
  const p = item > 0 ? xv / item : 0;
  return isLoop(count) ? wrap(p, count) : p;
}

/** titik tengah jendela 5 titik; saat menggeser dari event terakhir ke pertama, jendela meluncur balik ke awal */
function stripCenter(p: number, count: number) {
  'worklet';
  const half = (VISIBLE_DOTS - 1) / 2;
  const lastCenter = count - 1 - half;
  if (p > count - 1) return lastCenter + (half - lastCenter) * (p - (count - 1));
  return Math.min(Math.max(p, half), lastCenter);
}

function Dot({ i, count, x, item, layout }: { i: number; count: number; x: SharedValue<number>; item: number; layout: HomeLayout }) {
  const pitch = layout.dotActive + layout.dotGap;
  const style = useAnimatedStyle(() => {
    const p = dotPosition(x.value, item, count);
    const near = Math.max(0, 1 - Math.abs(offsetFrom(p, i, count))); // 1 = titik aktif
    let size = layout.dotInactive + (layout.dotActive - layout.dotInactive) * near;
    let opacity = 0.45 + 0.55 * near;
    if (count > VISIBLE_DOTS) {
      const half = (VISIBLE_DOTS - 1) / 2;
      const center = stripCenter(p, count);
      const d = Math.abs(i - center);
      // titik di tepi jendela mengecil, di luar jendela hilang
      // hanya mengecil bila masih ada titik lain di baliknya (titik pertama/terakhir tetap utuh), dan titik
      // aktif tidak pernah ikut mengecil
      const more = i < center ? i > 0 : i < count - 1;
      const edge = more ? interpolate(d, [half - 0.5, half, half + 0.6], [1, 0.55, 0], Extrapolation.CLAMP) : 1;
      const keep = Math.max(edge, near);
      size *= keep;
      opacity *= keep;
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
    const center = stripCenter(dotPosition(x.value, item, count), count);
    return { transform: [{ translateX: -(center - half) * pitch }] };
  });
  return (
    <View
      className="self-center overflow-hidden"
      style={{ width: shown * pitch, height: layout.dotActive + 4 }}
      accessible
      accessibilityLabel={t('HomeStage.position', { index: index + 1, total: count })}>
      <Animated.View style={[{ height: '100%', flexDirection: 'row', alignItems: 'center' }, strip]}>
        {Array.from({ length: count }, (_, i) => (
          <Dot key={i} i={i} count={count} x={x} item={item} layout={layout} />
        ))}
      </Animated.View>
    </View>
  );
}

/**
 * Bayangan lonjong di tepi atas panel bawah (seperti LOKET): paling gelap tepat di tengah tepi panel, memudar
 * ke atas dan ke samping, jadi area titik indikator tampak seperti panggung yang melengkung. Dipasang absolut
 * dengan pusat di tepi atas panel; separuh bawahnya tetap terasa samar di balik panel.
 */
export function CarouselStageShadow({ width, height }: { width: number; height: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -height, height: height * 2 }}>
      <Svg width={width} height={height * 2}>
        <Defs>
          {/* bbox: lingkaran gradien ikut melebar mengikuti persegi panjang, jadi bentuknya lonjong */}
          <RadialGradient id="stage-shadow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.foreground} stopOpacity={0.16} />
            <Stop offset="0.55" stopColor={colors.foreground} stopOpacity={0.07} />
            <Stop offset="1" stopColor={colors.foreground} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={-width * 0.28} y={0} width={width * 1.56} height={height * 2} fill="url(#stage-shadow)" />
      </Svg>
    </View>
  );
}

/** Warna kaca panel bawah: lebih terang dari panggung di atasnya, tanpa garis tepi (seperti LOKET). */
export const PANEL_FILL = colors.background;
export const PANEL_OPACITY = 0.2;

/**
 * Baris teratas panel bawah: kaca terang selebar layar dengan lekukan (kantong) selebar poster di tengah.
 * Kantong tidak diisi kaca, jadi warnanya sama dengan panggung di atasnya, seolah panggung menjulur ke bawah;
 * sudut bawah kantong membulat. Di bawah baris ini panel diteruskan oleh View berwarna sama.
 */
export function CarouselPanelTop({ width, notch, height }: { width: number; notch: number; height: number }) {
  const r = Math.min(Math.round(height * 0.7), height);
  const l = Math.round((width - notch) / 2);
  const rr = l + notch;
  // kaca = seluruh baris dikurangi kantong (aturan evenodd)
  const d = [
    `M0 0 H${width} V${height} H0 Z`,
    `M${l} 0 H${rr} V${height - r} Q${rr} ${height} ${rr - r} ${height} H${l + r} Q${l} ${height} ${l} ${height - r} Z`,
  ].join(' ');
  return (
    <Svg width={width} height={height} pointerEvents="none">
      <Path d={d} fill={PANEL_FILL} fillOpacity={PANEL_OPACITY} fillRule="evenodd" />
    </Svg>
  );
}
