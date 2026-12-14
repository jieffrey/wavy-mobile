import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ChevronRight, List } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { EventInfoContent, SECTIONS, SectionGlyph, SectionIcon, sectionOf, useSeenSections, type SectionId } from '@/components/concerts/event-info';
import { GlassNavBar, TAB_BAR_SPACE } from '@/components/navigation/floating-tab-bar';
import { BackHeader } from '@/components/ui/back-header';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useConcert } from '@/hooks/use-concert';
import { t } from '@/i18n';
import { formatDate } from '@/lib/format';
import { colors } from '@/theme/tokens';

// Halaman info satu bagian event ala LOKET X: header putih (judul + tanggal • lokasi), judul bagian bergaris biru
// di kiri dengan ikon di kanan, lalu tanya-jawab. Ikon daftar di kanan atas membuka lembar untuk pindah bagian.

export default function EventInfoScreen() {
  const params = useLocalSearchParams<{ id: string; section?: string }>();
  const concert = useConcert(params.id);
  const { markSeen } = useSeenSections(params.id);
  const [section, setSection] = useState<SectionId>(sectionOf(params.section).id);
  const [picker, setPicker] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const insets = useSafeAreaInsets();
  const c = concert.data;

  useEffect(() => {
    markSeen(section);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [section, markSeen]);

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

  const subtitle = [formatDate(c.date), c.venue].filter(Boolean).join(' • ');

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} className="z-10 border-b border-border bg-background">
        <View className="h-14 flex-row items-center gap-2 px-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Common.back')}
            hitSlop={8}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            className="h-11 w-11 items-center justify-center rounded-full active:bg-muted">
            <ArrowLeft color={colors.foreground} size={22} />
          </Pressable>
          <View className="flex-1">
            <Text className="font-sans-semibold text-[15px] text-foreground" numberOfLines={1} accessibilityRole="header">
              {c.title}
            </Text>
            <Text className="text-[11px] text-muted-foreground" numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('EventInfo.sections')}
            hitSlop={8}
            onPress={() => setPicker(true)}
            className="h-11 w-11 items-center justify-center rounded-full active:bg-muted">
            <List color={colors.foreground} size={22} />
          </Pressable>
        </View>
      </SafeAreaView>

      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }}>
        <View className="flex-row items-center gap-3 px-4 pb-4 pt-5">
          <View className="h-6 w-1 rounded-full bg-navy" />
          <Text className="flex-1 font-sans-medium text-[15px] text-foreground">{t(`EventInfo.menu.${section}.title`)}</Text>
          <SectionGlyph id={section} size={20} />
        </View>
        <View className="px-4">
          <EventInfoContent concert={c} section={section} />
        </View>
      </ScrollView>

      <GlassNavBar />

      <BottomSheet visible={picker} onClose={() => setPicker(false)} accessibilityLabel={t('EventInfo.sections')}>
        <View className="px-4 pb-2">
          {SECTIONS.map((s, i) => (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              accessibilityState={{ selected: s.id === section }}
              onPress={() => {
                setSection(s.id);
                setPicker(false);
              }}
              className={`flex-row items-center gap-4 py-3.5 active:opacity-70 ${i === SECTIONS.length - 1 ? '' : 'border-b border-border'}`}>
              <SectionIcon id={s.id} />
              <Text className="flex-1 font-sans-semibold text-[15px] text-foreground">{t(`EventInfo.menu.${s.id}.title`)}</Text>
              <ChevronRight color={colors.foreground} size={20} />
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}
