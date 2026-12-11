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
import { colors, overlay } from '@/theme/tokens';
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
    <View className="h-14 flex-row items-center justify-between px-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('HomeStage.menu')}
        onPress={onMenu}
        hitSlop={8}
        className="h-11 w-11 items-center justify-center rounded-full active:opacity-60">
        <MenuIcon color={tint} size={26} />
      </Pressable>
      <View className="flex-row items-center gap-1.5" accessible accessibilityRole="header" accessibilityLabel="Wavy">
        <WavyLogo size={30} color={colors['primary-glow']} />
        <Text variant="display" className="text-[22px] leading-7 tracking-tight text-foreground">
          Wavy
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('HomeStage.myTickets')}
        onPress={() => router.navigate('/tickets')}
        hitSlop={8}
        className="h-11 w-11 items-center justify-center rounded-full active:opacity-60">
        <Ticket color={tint} size={22} strokeWidth={1.8} />
      </Pressable>
    </View>
  );
}

/** Pil info di bawah carousel. */
function InfoPill({ concert }: { concert: Concert }) {
  const left = useCountdown(concert.date);
  if (left !== null && left > 0) {
    const { d, h, m } = splitDuration(left);
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => openConcert(concert)}
        className="max-w-full flex-row items-center gap-1.5 rounded-[10px] bg-background/75 px-3.5 py-2.5 active:opacity-80">
        <Text className="text-[13px] text-foreground">{t('HomeStage.startsIn')}</Text>
        <Text className="font-sans-semibold text-[13px] text-info">{t('HomeStage.countdown', { d, h, m })}</Text>
        <CalendarPlus color={colors.info} size={17} />
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => openConcert(concert)}
      className="max-w-full flex-row items-center gap-1.5 rounded-[10px] bg-background/75 px-3.5 py-2.5 active:opacity-80">
      <Text className="text-[13px] text-foreground">{t('HomeStage.newEvent')}</Text>
      <Text className="font-sans-semibold text-[13px] text-info">{t('HomeStage.viewInfo')}</Text>
      <SquareArrowOutUpRight color={colors.info} size={16} />
    </Pressable>
  );
}

/** Kerangka saat memuat: kartu & teks abu-abu berdenyut. */
function Skeleton() {
  const { width } = useWindowDimensions();
  const { card, height } = carouselMetrics(width);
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
  const { item } = carouselMetrics(width);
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
          <CarouselBackdrop data={data} x={x} item={item} />
          {/* lapisan putih: latar abu-abu terang dengan warna poster yang samar (seperti referensi),
              plus gradasi halus terang di atas & bawah supaya tidak ada perpindahan warna yang tajam */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: `${colors.background}80` }]} pointerEvents="none" />
          <LinearGradient
            colors={[`${colors.background}B3`, `${colors.background}00`]}
            style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '30%' }}
            pointerEvents="none"
          />
          <LinearGradient
            colors={[overlay.clear, `${colors.background}CC`]}
            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%' }}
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
          // Satu kolom di tengah layar (poster → judul → indikator → petunjuk → pil), jarak mengikuti tinggi
          // layar seperti referensi: bagian bawah tidak kosong di HP tinggi, tidak sesak di HP pendek.
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: 12 }}>
            <PosterCarousel data={data} x={x} onIndexChange={setIndex} onOpen={openConcert} />
            <Animated.View
              key={active.id}
              entering={FadeIn.duration(200).reduceMotion(ReduceMotion.System)}
              className="px-6"
              style={{ marginTop: gap(0.012, 6, 14) }}>
              <Text
                variant="display"
                numberOfLines={3}
                className="text-center font-display-semibold text-[20px] leading-[28px] tracking-normal text-foreground">
                {active.title}
              </Text>
            </Animated.View>
            <View style={{ marginTop: gap(0.04, 20, 40) }}>
              <CarouselDots count={data.length} index={index} />
            </View>
            <View className="items-center gap-3 px-4" style={{ marginTop: gap(0.085, 32, 88) }}>
              <Text className="text-center font-sans-medium text-[13px] text-foreground/70">{t('HomeStage.tapHint')}</Text>
              <InfoPill key={active.id} concert={active} />
            </View>
          </ScrollView>
        )}
      </SafeAreaView>

      <HomeMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </View>
  );
}
