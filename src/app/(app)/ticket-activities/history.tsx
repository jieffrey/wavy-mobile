import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useMemo } from 'react';
import { FlatList, Pressable, RefreshControl, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ACTIVITY_ART } from '@/components/ticket-activities/activity-empty-state';
import { ActivityRow } from '@/components/ticket-activities/activity-rows';
import { IllustrationSlot } from '@/components/ticket-activities/illustration-slot';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useApiResource } from '@/hooks/use-api-resource';
import { t } from '@/i18n';
import { apiGet } from '@/lib/api';
import { colors } from '@/theme/tokens';
import type { TicketActivity } from '@/types/api';

// Ilustrasi maskot empty state Riwayat Transfer (sama dengan tab Transfer di Aktivitas Tiket)
const EMPTY_ART = ACTIVITY_ART.transfers;
// area ilustrasi 390 x 230 pada layar selebar 390
const ART_RATIO = 230 / 390;
// latar abu sangat muda sesuai referensi
const PAGE_BG = '#FAFAFA';

/** Header putih: panah kembali + judul, bayangan tipis di bawah. Kembali = layar sebelumnya (Aktivitas Tiket). */
function HistoryHeader() {
  return (
    <SafeAreaView
      edges={['top']}
      className="bg-background"
      style={{
        shadowColor: colors.foreground,
        shadowOpacity: 0.06,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
        zIndex: 1,
      }}>
      <View className="h-16 flex-row items-center gap-3 px-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Common.back')}
          hitSlop={8}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/ticket-activities'))}
          className="h-10 w-10 items-center justify-center rounded-full active:bg-muted">
          <ArrowLeft color={colors.foreground} size={24} strokeWidth={2.2} />
        </Pressable>
        <Text
          className="flex-1 font-sans-bold text-lg leading-7 text-foreground"
          numberOfLines={1}
          accessibilityRole="header">
          {t('TicketActivities.historyTitle')}
        </Text>
      </View>
    </SafeAreaView>
  );
}

/** Empty state: ilustrasi maskot, judul tebal, deskripsi abu; langsung di atas latar abu. */
function HistoryEmpty() {
  const { width } = useWindowDimensions();
  const artWidth = Math.min(width - 32, 480);
  return (
    <View className="flex-1 items-center justify-center pb-16">
      <IllustrationSlot source={EMPTY_ART} width={artWidth} height={artWidth * ART_RATIO} />
      <View className="mt-6 px-4">
        <Text className="text-center font-sans-bold text-xl leading-7 text-foreground" accessibilityRole="header">
          {t('TicketActivities.historyEmptyTitle')}
        </Text>
        <Text className="mt-2 text-center text-sm leading-[21px] text-muted-foreground">
          {t('TicketActivities.historyEmptyBody')}
        </Text>
      </View>
    </View>
  );
}

/** Riwayat Transfer: semua transfer tiket yang sudah terjadi (keluar & masuk), terbaru dulu. */
export default function TransferHistoryScreen() {
  const insets = useSafeAreaInsets();
  const activities = useApiResource('ticket-activities', () => apiGet<TicketActivity[]>('/me/ticket-activities'));
  const items = useMemo(() => (activities.data ?? []).filter((a) => a.type !== 'purchase'), [activities.data]);

  return (
    <View className="flex-1" style={{ backgroundColor: PAGE_BG }}>
      <HistoryHeader />
      {activities.loading ? (
        <LoadingState />
      ) : activities.error && !activities.data ? (
        <ErrorState error={activities.error} onRetry={activities.reload} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(a) => a.id}
          renderItem={({ item }) => <ActivityRow item={item} />}
          contentContainerClassName="gap-3 px-4 pt-4 grow"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          ListEmptyComponent={<HistoryEmpty />}
          refreshControl={
            <RefreshControl
              refreshing={activities.refreshing}
              onRefresh={activities.refresh}
              tintColor={colors.info}
              colors={[colors.info]}
            />
          }
        />
      )}
    </View>
  );
}
