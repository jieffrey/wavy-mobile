import { useMemo } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActivityEmptyState } from '@/components/ticket-activities/activity-empty-state';
import { ActivityRow } from '@/components/ticket-activities/activity-rows';
import { BackHeader } from '@/components/ui/back-header';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { useApiResource } from '@/hooks/use-api-resource';
import { t } from '@/i18n';
import { apiGet } from '@/lib/api';
import { colors } from '@/theme/tokens';
import type { TicketActivity } from '@/types/api';

/** Riwayat Transfer: semua transfer tiket yang sudah terjadi (keluar & masuk), terbaru dulu. */
export default function TransferHistoryScreen() {
  const insets = useSafeAreaInsets();
  const activities = useApiResource('ticket-activities', () => apiGet<TicketActivity[]>('/me/ticket-activities'));
  const items = useMemo(() => (activities.data ?? []).filter((a) => a.type !== 'purchase'), [activities.data]);

  return (
    <View className="flex-1 bg-background">
      <BackHeader title={t('TicketActivities.historyTitle')} fallback="/ticket-activities" />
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
          ListEmptyComponent={
            <ActivityEmptyState
              title={t('TicketActivities.historyEmptyTitle')}
              description={t('TicketActivities.historyEmptyBody')}
            />
          }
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
