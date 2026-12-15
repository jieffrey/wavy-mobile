import { router } from 'expo-router';
import { ArrowDownToLine, History, Send, ShoppingBag, type LucideIcon } from 'lucide-react-native';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/ui/back-header';
import { OrderStatusBadge } from '@/components/ui/badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useApiResource } from '@/hooks/use-api-resource';
import { t } from '@/i18n';
import { apiGet } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { colors } from '@/theme/tokens';
import type { TicketActivity } from '@/types/api';

const ICON: Record<TicketActivity['type'], LucideIcon> = {
  purchase: ShoppingBag,
  transfer_out: Send,
  transfer_in: ArrowDownToLine,
};

function titleOf(a: TicketActivity) {
  if (a.type === 'purchase') return t('TicketActivities.purchase');
  return t(a.type === 'transfer_out' ? 'TicketActivities.transferOut' : 'TicketActivities.transferIn');
}

function detailOf(a: TicketActivity) {
  if (a.type === 'purchase')
    return a.category_name
      ? t('TicketActivities.purchaseDetail', { count: a.quantity, category: a.category_name })
      : null;
  const who = a.counterparty ?? '-';
  return t(a.type === 'transfer_out' ? 'TicketActivities.transferOutDetail' : 'TicketActivities.transferInDetail', {
    who,
  });
}

/** baris yang bisa dibuka: pembelian -> detail pesanan; tiket diterima -> detail tiket */
function openActivity(a: TicketActivity) {
  if (a.type === 'purchase') router.push({ pathname: '/orders/[id]', params: { id: String(a.order_id) } });
  else if (a.type === 'transfer_in' && a.ticket_id)
    router.push({ pathname: '/tickets/[id]', params: { id: String(a.ticket_id) } });
}

function ActivityRow({ item }: { item: TicketActivity }) {
  const Icon = ICON[item.type];
  const detail = detailOf(item);
  const pressable = item.type !== 'transfer_out';
  return (
    <Pressable
      accessibilityRole={pressable ? 'button' : undefined}
      disabled={!pressable}
      onPress={() => openActivity(item)}
      className="flex-row gap-3 rounded-xl border border-border bg-background p-4 active:bg-muted">
      <View className="h-10 w-10 items-center justify-center rounded-full bg-info-subtle">
        <Icon color={colors.info} size={20} strokeWidth={1.9} />
      </View>
      <View className="flex-1 gap-1">
        <View className="flex-row items-start justify-between gap-2">
          <Text className="flex-1 font-sans-semibold text-sm leading-5 text-foreground">{titleOf(item)}</Text>
          {item.type === 'purchase' && item.status ? (
            <OrderStatusBadge status={item.status} />
          ) : (
            <View className="rounded-full bg-primary/10 px-3 py-1">
              <Text className="font-mono-semibold text-[10px] uppercase tracking-wider text-primary">
                {t('TicketActivities.transferBadge')}
              </Text>
            </View>
          )}
        </View>
        <Text className="text-sm leading-5 text-foreground" numberOfLines={2}>
          {item.event_title ?? t('TicketActivities.unknownEvent')}
        </Text>
        {detail ? (
          <Text className="text-xs leading-4 text-muted-foreground" numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
        <Text variant="mono" className="pt-0.5 text-xs text-muted-foreground">
          {formatDateTime(item.occurred_at)}
        </Text>
      </View>
    </Pressable>
  );
}

/** Aktivitas Tiket: pembelian (status pesanan terkini) & transfer tiket keluar/masuk dari GET /me/ticket-activities. */
export default function TicketActivitiesScreen() {
  const insets = useSafeAreaInsets();
  const activities = useApiResource('ticket-activities', () => apiGet<TicketActivity[]>('/me/ticket-activities'));
  const data = activities.data ?? [];

  return (
    <View className="flex-1 bg-background">
      <BackHeader title={t('TicketActivities.title')} fallback="/tickets" />
      {activities.loading ? (
        <LoadingState />
      ) : activities.error && data.length === 0 ? (
        <ErrorState error={activities.error} onRetry={activities.reload} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(a) => a.id}
          contentContainerClassName="gap-3 p-4 grow"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          renderItem={({ item }) => <ActivityRow item={item} />}
          ListEmptyComponent={
            <EmptyState
              icon={<History color={colors['muted-foreground']} size={26} />}
              title={t('TicketActivities.emptyTitle')}
              description={t('TicketActivities.emptyBody')}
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
