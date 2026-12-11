import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CalendarPlus, SquareArrowOutUpRight, Ticket } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WavyLogo } from '@/components/brand/wavy-logo';
import { HomeMenu } from '@/components/home/home-menu';
import { CarouselBackdrop, CarouselDots, carouselMetrics, PosterCarousel } from '@/components/home/poster-carousel';
import { MenuIcon } from '@/components/ui/menu-icon';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useApiResource } from '@/hooks/use-api-resource';
import { useCountdown } from '@/hooks/use-countdown';
import { t } from '@/i18n';
import { apiGet } from '@/lib/api';
import { splitDuration, upcomingEvents } from '@/lib/event-dates';
import { homeLayout, type HomeLayout } from '@/lib/home-layout';
import { colors } from '@/theme/tokens';
import type { Concert, HomepageResponse } from '@/types/api';

// Beranda (tamu & customer): carousel poster event pilihan dengan latar blur poster aktif, judul event,
// indikator posisi, "Tap the banner..." dan pil hitung mundur ke jam mulai event yang sedang aktif
// (berganti tiap banner digeser). Event yang sudah mulai / tanpa tanggal: pil "event baru".
// Ketuk poster = buka detail event. Tanpa tab bar (seperti referensi): navigasi lewat menu ☰ & ikon tiket.
const MAX_ITEMS = 10;

const openConcert = (c: Concert) => router.push({ pathname: '/concerts/[id]', params: { id: String(c.id) } });

function Header({ onMenu }: { onMenu: () => void }) {
  const tint = colors.foreground;
  return (
    <View className="h-16 flex-row items-center justify-between px-5">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('HomeStage.menu')}
        onPress={onMenu}
        hitSlop={10}
        className="h-11 w-11 items-start justify-center active:opacity-60">
        <MenuIcon color={tint} size={30} />
      </Pressable>
      <View className="flex-row items-center gap-2" accessible accessibilityRole="header" accessibilityLabel="Wavy">
        <WavyLogo size={42} color={colors['primary-glow']} />
        <Text variant="display" className="text-[38px] leading-[46px] tracking-tight text-foreground">
          Wavy
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('HomeStage.myTickets')}
        onPress={() => router.navigate('/tickets')}
        hitSlop={10}
        className="h-11 w-11 items-end justify-center active:opacity-60">
        <Ticket color={tint} size={32} strokeWidth={1.7} />
      </Pressable>
    </View>
  );
}

/**
 * Pil info di bawah carousel: hitung mundur ke jam mulai event aktif, atau "event baru" kalau sudah mulai.
 * Label boleh mengecil sedikit di layar sempit supaya angka & ikon tidak terdorong keluar pil.
 */
function InfoPill({ concert, layout }: { concert: Concert; layout: HomeLayout }) {
  const left = useCountdown(concert.date);
  const counting = left !== null && left > 0;
  const { d, h, m } = splitDuration(left ?? 0);
  return (
    <Pressable
      accessibilityRole={counting ? 'button' : 'link'}
      onPress={() => openConcert(concert)}
      className="max-w-full flex-row items-center justify-center gap-2.5 rounded-[18px] bg-background/90 px-[18px] active:opacity-80"
      style={{
        width: layout.pillWidth,
        height: layout.pillHeight,
        shadowColor: colors.foreground,
        shadowOpacity: 0.08,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 4 },
        elevation: 3,
      }}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        className="shrink font-sans-medium text-foreground"
        style={{ fontSize: layout.pillLabelSize }}>
        {counting ? t('HomeStage.startsIn') : t('HomeStage.newEvent')}
      </Text>
      <Text numberOfLines={1} className="font-display text-primary" style={{ fontSize: layout.pillValueSize }}>
        {counting ? t('HomeStage.countdown', { d, h, m }) : t('HomeStage.viewInfo')}
      </Text>
      {counting ? (
        <CalendarPlus color={colors.primary} size={24} />
      ) : (
        <SquareArrowOutUpRight color={colors.primary} size={22} />
      )}
    </Pressable>
  );
}

/** Kerangka saat memuat: kartu & teks abu-abu berdenyut. */
function Skeleton() {
  const { width, height: screenH } = useWindowDimensions();
  const { card, height } = carouselMetrics(width, screenH);
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(0.45, { duration: 800, reduceMotion: ReduceMotion.System }), -1, true);
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <Animated.View style={style} className="flex-1 items-center pt-6" accessibilityRole="progressbar" accessibilityLabel={t('States.loading')}>
      <View className="flex-row items-center">
        <View style={{ width: card, height }} className="rounded-2xl bg-muted" />
        <View
          style={{ width: card * 0.45, height: height * 0.86, marginLeft: width * 0.12, transform: [{ perspective: 600 }, { rotateY: '50deg' }, { rotateZ: '-18deg' }] }}
          className="rounded-2xl bg-muted"
        />
      </View>
      <View className="mt-8 h-5 w-3/5 rounded-md bg-muted" />
      <View className="mt-3 h-5 w-2/5 rounded-md bg-muted" />
      <View className="mt-10 h-4 w-1/2 rounded-md bg-muted" />
      <View className="mt-4 h-10 w-3/5 rounded-xl bg-muted" />
    </Animated.View>
  );
}

export default function HomeScreen() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const x = useSharedValue(0);
  const { width, height: screenH } = useWindowDimensions();
  const layout = homeLayout(width, screenH);
  // jarak vertikal ikut tinggi layar (dengan batas), supaya seimbang di HP pendek maupun tinggi
  const gap = (fraction: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, screenH * fraction)));

  const featured = useApiResource('homepage', () => apiGet<HomepageResponse>('/homepage'));
  const featuredList = useMemo(() => featured.data?.featured_events ?? [], [featured.data]);
  // belum ada event pilihan: pakai event mendatang dari daftar konser (tetap data asli, bukan contoh)
  const needFallback = !!featured.data && featuredList.length === 0;
  const all = useApiResource(needFallback ? 'concerts-home' : null, () => apiGet<Concert[]>('/concerts'));

  const data = useMemo(
    () => (needFallback ? upcomingEvents(all.data ?? []) : featuredList).slice(0, MAX_ITEMS),
    [needFallback, all.data, featuredList]
  );
  const loading = featured.loading || (needFallback && all.loading);
  const error = featured.error || (needFallback ? all.error : null);
  const active = data[Math.min(index, data.length - 1)];
  const showStage = !loading && !error && data.length > 0;

  return (
    <View className="flex-1 bg-surface">
      <StatusBar style="dark" />
      {showStage ? (
        <>
          <CarouselBackdrop data={data} x={x} item={layout.item} />
          {/* warna poster aktif hanya samar; di atasnya gradasi putih → abu-abu muda → pink lembut yang
              halus dari atas ke bawah */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: `${colors.background}C7` }]} pointerEvents="none" />
          <LinearGradient
            colors={[`${colors.background}B3`, `${colors.muted}80`, `${colors.primary}1F`]}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        </>
      ) : null}

      <SafeAreaView edges={['top', 'bottom']} className="flex-1">
        <Header onMenu={() => setMenuOpen(true)} />

        {loading ? (
          <Skeleton />
        ) : error ? (
          <ErrorState error={error} onRetry={needFallback ? all.reload : featured.reload} />
        ) : data.length === 0 || !active ? (
          <EmptyState title={t('HomeStage.empty')} description={t('HomeStage.emptyBody')} />
        ) : (
          // Urutan: header → ruang napas → poster (atas-tengah) → judul → indikator → petunjuk → pil.
          // Satu kolom di tengah dengan jarak mengikuti tinggi layar; di HP sangat pendek kolom bisa di-scroll.
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: gap(0.02, 8, 28), paddingBottom: gap(0.02, 12, 24) }}>
            <PosterCarousel data={data} x={x} onIndexChange={setIndex} onOpen={openConcert} />
            <Animated.View
              key={active.id}
              entering={FadeIn.duration(200).reduceMotion(ReduceMotion.System)}
              className="self-center"
              style={{ width: '90%', marginTop: gap(0.014, 8, 16) }}>
              <Text
                variant="display"
                numberOfLines={3}
                className="text-center font-display tracking-tight text-foreground"
                style={{ fontSize: layout.titleSize, lineHeight: layout.titleLineHeight }}>
                {active.title}
              </Text>
            </Animated.View>
            <View style={{ marginTop: gap(0.022, 14, 24) }}>
              <CarouselDots count={data.length} index={index} />
            </View>
            <View className="items-center px-4" style={{ marginTop: gap(0.045, 24, 48), gap: gap(0.016, 10, 16) }}>
              <Text className="text-center text-foreground/70" style={{ fontSize: layout.hintSize, lineHeight: Math.round(layout.hintSize * 1.4) }}>
                {t('HomeStage.tapHint')}
              </Text>
              <InfoPill key={active.id} concert={active} layout={layout} />
            </View>
          </ScrollView>
        )}
      </SafeAreaView>

      <HomeMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </View>
  );
}
