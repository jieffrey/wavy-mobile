import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  PurchasesPanel,
  RefundsPanel,
  ReservationsPanel,
  TransfersPanel,
} from '@/components/ticket-activities/activity-panels';
import { ACTIVITY_TABS, ActivityTabs, type ActivityTab } from '@/components/ticket-activities/activity-tabs';
import { Text } from '@/components/ui/text';
import { useApiResource } from '@/hooks/use-api-resource';
import { t } from '@/i18n';
import { apiGet } from '@/lib/api';
import { colors } from '@/theme/tokens';
import type { Order, TicketActivity } from '@/types/api';

/**
 * Aktivitas Tiket: header kembali + judul, tab Pembelian / Transfer / Reservasi / Pengembalian Dana.
 * Semua tab tetap ter-mount (panel berjajar, digeser) supaya pilihan Masuk/Keluar & filter tidak hilang saat
 * berpindah tab, dan data tidak dimuat ulang.
 */
/** Header ala LOKET X: panah kembali, judul besar, bayangan tipis di bawah. */
function ActivityHeader() {
  return (
    <SafeAreaView
      edges={['top']}
      className="z-10 bg-background"
      style={{ shadowColor: colors.foreground, shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 }}>
      <View className="h-16 flex-row items-center gap-5 px-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Common.back')}
          hitSlop={8}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/tickets'))}
          className="h-11 w-11 items-center justify-center rounded-full active:bg-muted">
          <ArrowLeft color={colors.foreground} size={26} />
        </Pressable>
        <Text className="flex-1 font-sans-semibold text-[19px] text-foreground" numberOfLines={1} accessibilityRole="header">
          {t('TicketActivities.title')}
        </Text>
      </View>
    </SafeAreaView>
  );
}

export default function TicketActivitiesScreen() {
  const [tab, setTab] = useState<ActivityTab>('purchases');
  const activities = useApiResource('ticket-activities', () => apiGet<TicketActivity[]>('/me/ticket-activities'));
  // pengembalian dana dimuat saat tab-nya pertama kali dibuka
  const [refundsOpened, setRefundsOpened] = useState(false);
  const orders = useApiResource(refundsOpened ? 'orders-history-refunds' : null, () =>
    apiGet<Order[]>('/orders/history')
  );

  // keempat panel berjajar selebar layar; pindah tab = geser halus ke panel itu (semua tetap ter-mount)
  const { width } = useWindowDimensions();
  const offset = useSharedValue(0);
  useEffect(() => {
    offset.set(withTiming(-ACTIVITY_TABS.indexOf(tab) * width, { duration: 280, reduceMotion: ReduceMotion.System }));
  }, [tab, width, offset]);
  const pager = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  const panel = { width } as const;

  return (
    <View className="flex-1 bg-background">
      <ActivityHeader />
      <ActivityTabs
        value={tab}
        onChange={(next) => {
          setTab(next);
          if (next === 'refunds') setRefundsOpened(true);
        }}
      />
      <View className="flex-1 overflow-hidden">
        <Animated.View style={[{ flex: 1, flexDirection: 'row', width: width * ACTIVITY_TABS.length }, pager]}>
          <View style={panel} accessibilityElementsHidden={tab !== 'purchases'} importantForAccessibility={tab === 'purchases' ? 'auto' : 'no-hide-descendants'}>
            <PurchasesPanel activities={activities} />
          </View>
          <View style={panel} accessibilityElementsHidden={tab !== 'transfers'} importantForAccessibility={tab === 'transfers' ? 'auto' : 'no-hide-descendants'}>
            <TransfersPanel activities={activities} />
          </View>
          <View style={panel} accessibilityElementsHidden={tab !== 'reservations'} importantForAccessibility={tab === 'reservations' ? 'auto' : 'no-hide-descendants'}>
            <ReservationsPanel />
          </View>
          <View style={panel} accessibilityElementsHidden={tab !== 'refunds'} importantForAccessibility={tab === 'refunds' ? 'auto' : 'no-hide-descendants'}>
            {refundsOpened ? <RefundsPanel orders={orders} /> : null}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
