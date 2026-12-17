import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CalendarDays, ChevronRight, Clock3, ExternalLink, MapPin, Share2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Pressable, RefreshControl, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { SECTIONS, SectionIcon, useSeenSections, type SectionId } from '@/components/concerts/event-info';
import { BackHeader } from '@/components/ui/back-header';
import { EventPoster } from '@/components/ui/event-poster';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useConcert } from '@/hooks/use-concert';
import { t } from '@/i18n';
import { formatDate, formatTimeRange } from '@/lib/format';
import { useSession } from '@/store/session';
import { colors } from '@/theme/tokens';
import type { ConcertDetail } from '@/types/api';

// Detail konser meniru LOKET X: latar poster diblur, judul di header, poster vertikal di tengah, lalu lembar putih
// berpita navy yang bisa digeser naik menutupi poster. Isinya kartu jadwal & lokasi dan lima menu info
// (Info Penjualan Tiket, Denah Kursi, Panduan Event, Panduan Check-In, Ada Pertanyaan?) dengan titik merah sampai
// dibuka. Tiap menu membuka halaman info (concerts/[id]/info). Pembelian lewat tautan di pita navy.

const HEADER_H = 56;

/** Pita navy di atas lembar: status penjualan + tautan beli (oranye) seperti "New event is here! View Ticket Info". */
function SalesRibbon({ concert }: { concert: ConcertDetail }) {
  const signedIn = useSession().status === 'signed-in';
  const status = concert.sales_status;
  const open = status === 'open' && concert.ticket_categories.length > 0;
  const lead =
    status === 'open'
      ? t('EventInfo.banner.open')
      : status === 'sold_out'
        ? t('EventInfo.banner.soldOut')
        : status === 'upcoming'
          ? t('EventInfo.banner.soon')
          : t('EventInfo.banner.closed');
  const onPress = () => {
    if (!open) {
      router.push({ pathname: '/concerts/[id]/info', params: { id: String(concert.id), section: 'sales' } });
      return;
    }
    if (signedIn) router.push({ pathname: '/concerts/[id]/checkout', params: { id: String(concert.id) } });
    else router.push('/login');
  };
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="h-[60px] flex-row items-start justify-center gap-1 rounded-t-[18px] bg-navy pt-3.5">
      <Text className="text-[13px] text-background">{lead}</Text>
      <Text className="font-sans-medium text-[13px] text-highlight">
        {open ? t('EventInfo.banner.cta') : t('EventInfo.banner.ctaInfo')}
      </Text>
      <ExternalLink color={colors.highlight} size={15} style={{ marginTop: 2 }} />
    </Pressable>
  );
}

function InfoLine({ icon, children }: { icon: React.ReactNode; children: string }) {
  return (
    <View className="flex-row items-start gap-2.5">
      <View className="pt-[3px]">{icon}</View>
      <Text className="flex-1 text-[13px] leading-5 text-foreground">{children}</Text>
    </View>
  );
}

function MenuRow({ id, seen, last, onPress }: { id: SectionId; seen: boolean; last: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`flex-row items-center gap-4 py-4 active:opacity-70 ${last ? '' : 'border-b border-border'}`}>
      <SectionIcon id={id} />
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-[15px] text-foreground">{t(`EventInfo.menu.${id}.title`)}</Text>
        <Text className="text-[12.5px] text-muted-foreground">{t(`EventInfo.menu.${id}.sub`)}</Text>
      </View>
      {!seen ? (
        <View accessibilityLabel={t('EventInfo.newDot')} className="h-2.5 w-2.5 rounded-full bg-destructive" />
      ) : null}
      <ChevronRight color={colors.foreground} size={20} />
    </Pressable>
  );
}

export default function ConcertDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const concert = useConcert(id);
  const { seen, markSeen } = useSeenSections(id);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [pinned, setPinned] = useState(false);
  const c = concert.data;
  const veil = useSharedValue(0.9);
  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.value }));
  const loaded = !!c;
  useEffect(() => {
    if (loaded) veil.set(withTiming(0, { duration: 450, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System }));
  }, [loaded, veil]);

  if (concert.loading) {
    return (
      <View className="flex-1 bg-background">
        <BackHeader />
        <LoadingState label={t('ConcertDetail.loading')} />
      </View>
    );
  }
  if (concert.error || !c) {
    return (
      <View className="flex-1 bg-background">
        <BackHeader />
        <ErrorState error={concert.error} onRetry={concert.reload} />
      </View>
    );
  }

  const poster = c.poster_url || c.banner_url || null;
  // poster 4:5 selebar ±62% layar, tapi tidak lebih tinggi dari ±46% layar supaya pita navy terlihat di layar pertama
  const posterW = Math.round(Math.min(width * 0.62, (height * 0.46) / 1.25));
  const posterH = Math.round(posterW * 1.25);
  const top = insets.top + HEADER_H;
  const sheetTop = 8 + posterH + 22;
  const open = (section: SectionId) => {
    markSeen(section);
    router.push({ pathname: '/concerts/[id]/info', params: { id: String(c.id), section } });
  };

  return (
    <View className="flex-1 bg-stage">
      {/* latar: poster diblur penuh layar, digelapkan tipis supaya judul putih terbaca */}
      {poster ? <Image source={{ uri: poster }} contentFit="cover" blurRadius={45} style={StyleSheet.absoluteFill} /> : null}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: `${colors.stage}66` }]} />

      {/* poster tetap di tempat; lembar putih menutupinya saat digulir naik */}
      <View className="absolute left-0 right-0 items-center" style={{ top: top + 8 }}>
        <View style={{ width: posterW, height: posterH, borderRadius: 14, overflow: 'hidden' }}>
          <EventPoster src={poster} title={c.title} size="lg" style={{ width: posterW, height: posterH }} />
          {/* lanjutan ketuk kartu di beranda: poster muncul dari kaca putih yang memudar (LOKET X) */}
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }, veilStyle]}
          />
        </View>
      </View>

      <ScrollView
        style={{ marginTop: top }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => setPinned(e.nativeEvent.contentOffset.y >= sheetTop)}
        refreshControl={
          <RefreshControl
            refreshing={concert.refreshing}
            onRefresh={concert.refresh}
            tintColor={colors.background}
            colors={[colors.primary]}
          />
        }>
        <View style={{ height: sheetTop }} pointerEvents="none" />
        <SalesRibbon concert={c} />
        <View
          className="-mt-3.5 rounded-t-[18px] bg-background px-4 pt-3"
          style={{ minHeight: height - top, paddingBottom: insets.bottom + 24 }}>
          <View className="mb-5 h-1 w-9 self-center rounded-full bg-input" />
          <View className="gap-2 rounded-xl bg-muted/60 px-4 py-3.5">
            <InfoLine icon={<CalendarDays color={colors['muted-foreground']} size={14} />}>{formatDate(c.date)}</InfoLine>
            <InfoLine icon={<Clock3 color={colors['muted-foreground']} size={14} />}>{formatTimeRange(c.date, c.end_date)}</InfoLine>
            {c.venue ? <InfoLine icon={<MapPin color={colors['muted-foreground']} size={14} />}>{c.venue}</InfoLine> : null}
          </View>
          <View className="mt-2">
            {SECTIONS.map((s, i) => (
              <MenuRow
                key={s.id}
                id={s.id}
                seen={seen.includes(s.id)}
                last={i === SECTIONS.length - 1}
                onPress={() => open(s.id)}
              />
            ))}
          </View>
        </View>
      </ScrollView>

      {/* lembar sudah naik sampai header: pita navy menempel di bawah header, isi lembar tetap bisa digulir (LOKET X) */}
      {pinned ? (
        <View className="absolute left-0 right-0" style={{ top }}>
          <SalesRibbon concert={c} />
          <View className="-mt-3.5 h-3.5 rounded-t-[18px] bg-background" />
        </View>
      ) : null}

      {/* header di atas semua lapisan: kembali, judul satu baris, bagikan */}
      <SafeAreaView edges={['top']} className="absolute left-0 right-0 top-0">
        <View className="flex-row items-center gap-2 px-2" style={{ height: HEADER_H }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Common.back')}
            hitSlop={8}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            className="h-11 w-11 items-center justify-center rounded-full active:bg-background/10">
            <ArrowLeft color={colors.background} size={22} />
          </Pressable>
          <Text
            className="flex-1 font-sans-medium text-[17px] text-background"
            numberOfLines={1}
            accessibilityRole="header">
            {c.title}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('EventInfo.share')}
            hitSlop={8}
            onPress={() => Share.share({ message: t('EventInfo.shareMessage', { title: c.title }) }).catch(() => undefined)}
            className="h-11 w-11 items-center justify-center rounded-full active:bg-background/10">
            <Share2 color={colors.background} size={20} />
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}
