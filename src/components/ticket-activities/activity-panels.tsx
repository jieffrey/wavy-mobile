import { router } from 'expo-router';
import { useMemo, useState, type ReactElement } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActivityEmptyState } from '@/components/ticket-activities/activity-empty-state';
import { ActivityRow, RefundRow } from '@/components/ticket-activities/activity-rows';
import {
  TransferControls,
  TransferFilterSheet,
  type TransferDirection,
  type TransferFilter,
} from '@/components/ticket-activities/transfer-controls';
import { ACTIVITY_ART } from '@/components/ticket-activities/illustration-slot';
import { ErrorState, LoadingState } from '@/components/ui/states';
import type { Resource } from '@/hooks/use-api-resource';
import { t } from '@/i18n';
import { colors } from '@/theme/tokens';
import type { Order, OrderRefund, TicketActivity } from '@/types/api';

// Isi tiap tab Aktivitas Tiket. Data asli: GET /me/ticket-activities (pembelian & transfer) dan
// GET /orders/history (pengembalian dana). Tidak ada data contoh.

type RefundItem = OrderRefund & { order_id: number; event_title: string | null };

/**
 * Jenis transfer. Backend hanya punya transfer tiket utuh (belum ada fitur bagi tiket), jadi semua baris
 * transfer = "transfer"; filter "Pembagian Tiket" menampilkan empty state sampai fitur itu ada.
 */
export const transferKind = (_a: TicketActivity): Exclude<TransferFilter, 'all'> => 'transfer';

function ListOrEmpty<T>({
  resource,
  items,
  keyOf,
  render,
  empty,
}: {
  resource: Pick<Resource<unknown>, 'loading' | 'error' | 'refreshing' | 'refresh' | 'reload' | 'data'>;
  items: T[];
  keyOf: (item: T) => string;
  render: (item: T) => ReactElement;
  empty: { title: string; description: string; illustration?: number };
}) {
  const insets = useSafeAreaInsets();
  if (resource.loading) return <LoadingState />;
  if (resource.error && !resource.data) return <ErrorState error={resource.error} onRetry={resource.reload} />;
  return (
    <FlatList
      data={items}
      keyExtractor={keyOf}
      renderItem={({ item }) => render(item)}
      contentContainerClassName="gap-3 px-4 pt-4 grow"
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      ListEmptyComponent={<ActivityEmptyState title={empty.title} description={empty.description} illustration={empty.illustration} />}
      refreshControl={
        <RefreshControl
          refreshing={resource.refreshing}
          onRefresh={resource.refresh}
          tintColor={colors.info}
          colors={[colors.info]}
        />
      }
    />
  );
}

export function PurchasesPanel({ activities }: { activities: Resource<TicketActivity[]> }) {
  const items = useMemo(() => (activities.data ?? []).filter((a) => a.type === 'purchase'), [activities.data]);
  return (
    <ListOrEmpty
      resource={activities}
      items={items}
      keyOf={(a) => a.id}
      render={(a) => <ActivityRow item={a} />}
      empty={{
        title: t('TicketActivities.purchasesEmptyTitle'),
        description: t('TicketActivities.purchasesEmptyBody'),
        illustration: ACTIVITY_ART.purchases,
      }}
    />
  );
}

export function TransfersPanel({ activities }: { activities: Resource<TicketActivity[]> }) {
  const [direction, setDirection] = useState<TransferDirection>('incoming');
  const [filter, setFilter] = useState<TransferFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);

  const items = useMemo(
    () =>
      (activities.data ?? []).filter(
        (a) =>
          a.type === (direction === 'incoming' ? 'transfer_in' : 'transfer_out') &&
          (filter === 'all' || transferKind(a) === filter)
      ),
    [activities.data, direction, filter]
  );

  return (
    <View className="flex-1">
      <TransferControls
        direction={direction}
        onDirection={setDirection}
        onFilter={() => setFilterOpen(true)}
        onHistory={() => router.push('/ticket-activities/history')}
        filterActive={filter !== 'all'}
      />
      <ListOrEmpty
        resource={activities}
        items={items}
        keyOf={(a) => a.id}
        render={(a) => <ActivityRow item={a} />}
        empty={{
          title: t('TicketActivities.transfersEmptyTitle'),
          description: t('TicketActivities.transfersEmptyBody'),
          illustration: ACTIVITY_ART.transfers,
        }}
      />
      <TransferFilterSheet
        visible={filterOpen}
        applied={filter}
        onClose={() => setFilterOpen(false)}
        onApply={(next) => {
          setFilter(next);
          setFilterOpen(false);
        }}
      />
    </View>
  );
}

/** Reservasi: belum ada data reservasi di backend; teks empty state mengikuti desain referensi. */
export function ReservationsPanel() {
  return (
    <ActivityEmptyState
      title={t('TicketActivities.refundsEmptyTitle')}
      description={t('TicketActivities.refundsEmptyBody')}
      illustration={ACTIVITY_ART.reservationsRefunds}
    />
  );
}

export function RefundsPanel({ orders }: { orders: Resource<Order[]> }) {
  const items = useMemo<RefundItem[]>(
    () =>
      (orders.data ?? [])
        .flatMap((o) => (o.refunds ?? []).map((r) => ({ ...r, order_id: o.id, event_title: o.event_title ?? null })))
        .sort((a, b) => (b.handled_at ?? b.created_at).localeCompare(a.handled_at ?? a.created_at)),
    [orders.data]
  );
  return (
    <ListOrEmpty
      resource={orders}
      items={items}
      keyOf={(r) => String(r.id)}
      render={(r) => <RefundRow refund={r} />}
      empty={{
        title: t('TicketActivities.refundsEmptyTitle'),
        description: t('TicketActivities.refundsEmptyBody'),
        illustration: ACTIVITY_ART.reservationsRefunds,
      }}
    />
  );
}
