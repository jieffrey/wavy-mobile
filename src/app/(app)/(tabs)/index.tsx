import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CalendarPlus, SquareArrowOutUpRight, Ticket } from 'lucide-react-native';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeMenu } from '@/components/home/home-menu';
import { AnimatedWordmark } from '@/components/home/animated-wordmark';
import { CarouselBackdrop, CarouselBase, CarouselDots, carouselMetrics, PosterCarousel } from '@/components/home/poster-carousel';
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

/** Ikon header dengan bayangan halus (putih di atas latar poster, seperti video). */
function HeaderIcon({ children, light }: { children: ReactNode; light: boolean }) {
  return (
    <View
      style={
        light
          ? { shadowColor: colors.stage, shadowOpacity: 0.35, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } }
          : undefined
      }>
      {children}
    </View>
  );
}

function Header({ onMenu, light }: { onMenu: () => void; light: boolean }) {
  const tint = light ? colors['primary-foreground'] : colors.foreground;
  return (
    <View className="h-14 flex-row items-center justify-between px-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('HomeStage.menu')}
        onPress={onMenu}
        hitSlop={8}
        className="h-11 w-11 items-center justify-center rounded-full active:opacity-60">
        <HeaderIcon light={light}>
          <MenuIcon color={tint} size={26} />
        </HeaderIcon>
      </Pressable>
      <AnimatedWordmark textColor={light ? colors['primary-foreground'] : colors.foreground} iconColor={colors.info} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('HomeStage.myTickets')}
        onPress={() => router.navigate('/tickets')}
        hitSlop={8}
        className="h-11 w-11 items-center justify-center rounded-full active:opacity-60">
        <HeaderIcon light={light}>
          <Ticket color={tint} size={22} strokeWidth={1.8} />
        </HeaderIcon>
      </Pressable>
    </View>
  );
}

/** Pil info di bawah carousel: hitung mundur ke jam mulai event aktif, atau "event baru" kalau sudah mulai. */
function InfoPill({ concert, layout }: { concert: Concert; layout: HomeLayout }) {
  const left = useCountdown(concert.date);
  const counting = left !== null && left > 0;
  const { d, h, m } = splitDuration(left ?? 0);
  const text = { fontSize: layout.pillTextSize, lineHeight: Math.round(layout.pillTextSize * 1.4) };
  return (
    <Pressable
      accessibilityRole={counting ? 'button' : 'link'}
      onPress={() => openConcert(concert)}
      className="max-w-full flex-row items-center justify-center gap-1.5 rounded-[10px] border border-background/60 bg-background/40 px-3 active:opacity-80"
      style={{ height: layout.pillHeight }}>
      <Text numberOfLines={1} className="shrink text-foreground" style={text}>
        {counting ? t('HomeStage.startsIn') : t('HomeStage.newEvent')}
      </Text>
      <Text numberOfLines={1} className="font-sans-semibold text-info" style={text}>
        {counting ? t('HomeStage.countdown', { d, h, m }) : t('HomeStage.viewInfo')}
      </Text>
      {counting ? (
        <CalendarPlus color={colors.info} size={layout.pillIconSize} />
      ) : (
        <SquareArrowOutUpRight color={colors.info} size={layout.pillIconSize - 1} />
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
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-surface">
      <StatusBar style="dark" />
      {showStage ? (
        <>
          <CarouselBackdrop data={data} x={x} item={layout.item} />
          {/* seperti referensi: poster aktif di-blur lalu diputihkan jadi abu-abu terang, makin terang ke bawah */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: `${colors.background}73` }]} pointerEvents="none" />
          {/* LOKET: warna poster tetap terasa sampai bawah layar (tidak memutih) */}
          <LinearGradient
            colors={[`${colors.background}00`, `${colors.background}59`]}
            locations={[0.45, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        </>
      ) : null}

      {/* bawah tidak diberi safe area: panel bawah (seperti LOKET) menyentuh tepi layar, padding-nya sendiri */}
      <SafeAreaView edges={showStage ? ['top'] : ['top', 'bottom']} className="flex-1">
        <Header onMenu={() => setMenuOpen(true)} light={showStage} />

        {loading ? (
          <Skeleton />
        ) : error ? (
          <ErrorState error={error} onRetry={needFallback ? all.reload : featured.reload} />
        ) : data.length === 0 || !active ? (
          <EmptyState title={t('HomeStage.empty')} description={t('HomeStage.emptyBody')} />
        ) : (
          // Susunan & jarak dari video referensi (lib/home-layout.ts): poster → judul (2 baris dicadangkan
          // supaya posisi bawah tidak melompat) → indikator → petunjuk → pil. Di HP sangat pendek bisa di-scroll.
          <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
            <View style={{ marginTop: layout.gapTop }}>
              <PosterCarousel data={data} x={x} onIndexChange={setIndex} onOpen={openConcert} />
            </View>
            <Animated.View
              key={active.id}
              entering={FadeIn.duration(200).reduceMotion(ReduceMotion.System)}
              className="self-center"
              style={{ width: '88%', marginTop: layout.gapTitle, minHeight: layout.titleLineHeight * 2 }}>
              <Text
                variant="display"
                numberOfLines={2}
                className="text-center font-display-semibold tracking-normal text-foreground"
                style={{ fontSize: layout.titleSize, lineHeight: layout.titleLineHeight }}>
                {active.title}
              </Text>
            </Animated.View>
            <View style={{ marginTop: layout.gapDots }}>
              <CarouselDots count={data.length} index={index} x={x} item={layout.item} layout={layout} />
            </View>
            {/* Panel bawah selebar layar seperti LOKET: tepi atasnya tepat di bawah indikator, kantong gelap selebar
                poster menggantung di tepi itu, petunjuk & pil di dalam panel sampai bawah layar. */}
            <View
              className="flex-1"
              style={{
                marginTop: layout.gapBase,
                paddingBottom: insets.bottom + 16,
                // kaca sedikit lebih gelap dari latar, tepi atas garis terang tipis (seperti LOKET)
                backgroundColor: `${colors.foreground}0A`,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: `${colors.background}80`,
              }}>
              <CarouselBase width={layout.card} height={layout.baseHeight} />
              <View className="items-center px-4" style={{ marginTop: layout.gapHint, gap: layout.gapPill }}>
                <Text className="text-center text-muted-foreground" style={{ fontSize: layout.hintSize, lineHeight: Math.round(layout.hintSize * 1.4) }}>
                  {t('HomeStage.tapHint')}
                </Text>
                <InfoPill key={active.id} concert={active} layout={layout} />
              </View>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>

      <HomeMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
    </View>
  );
}
