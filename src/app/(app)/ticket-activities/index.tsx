import { useState } from 'react';
import { View } from 'react-native';

import {
  PurchasesPanel,
  RefundsPanel,
  ReservationsPanel,
  TransfersPanel,
} from '@/components/ticket-activities/activity-panels';
import { ActivityTabs, type ActivityTab } from '@/components/ticket-activities/activity-tabs';
import { BackHeader } from '@/components/ui/back-header';
import { useApiResource } from '@/hooks/use-api-resource';
import { t } from '@/i18n';
import { apiGet } from '@/lib/api';
import type { Order, TicketActivity } from '@/types/api';

/**
 * Aktivitas Tiket: header kembali + judul, tab Pembelian / Transfer / Reservasi / Pengembalian Dana.
 * Semua tab tetap ter-mount (hanya disembunyikan) supaya pilihan Masuk/Keluar & filter tidak hilang saat
 * berpindah tab, dan data tidak dimuat ulang.
 */
export default function TicketActivitiesScreen() {
  const [tab, setTab] = useState<ActivityTab>('purchases');
  const activities = useApiResource('ticket-activities', () => apiGet<TicketActivity[]>('/me/ticket-activities'));
  // pengembalian dana dimuat saat tab-nya pertama kali dibuka
  const [refundsOpened, setRefundsOpened] = useState(false);
  const orders = useApiResource(refundsOpened ? 'orders-history-refunds' : null, () =>
    apiGet<Order[]>('/orders/history')
  );

  const panel = (name: ActivityTab) => ({ flex: 1, display: tab === name ? ('flex' as const) : ('none' as const) });

  return (
    <View className="flex-1 bg-background">
      <BackHeader title={t('TicketActivities.title')} fallback="/tickets" />
      <ActivityTabs
        value={tab}
        onChange={(next) => {
          setTab(next);
          if (next === 'refunds') setRefundsOpened(true);
        }}
      />
      <View style={panel('purchases')}>
        <PurchasesPanel activities={activities} />
      </View>
      <View style={panel('transfers')}>
        <TransfersPanel activities={activities} />
      </View>
      <View style={panel('reservations')}>
        <ReservationsPanel />
      </View>
      <View style={panel('refunds')}>{refundsOpened ? <RefundsPanel orders={orders} /> : null}</View>
    </View>
  );
}
