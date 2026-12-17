import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';

import { StaffBanner } from '@/components/staff/staff-banner';
import { PageHeader, Screen } from '@/components/ui/screen';
import { EmptyState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';
import { scanHistory, type ScanRow } from '@/lib/staff/db';

const SCAN_HISTORY_ART = require('../../../../assets/images/account/scan-history.png') as number;

/** Riwayat scan di HP ini + status sinkron per item (menunggu / tersinkron / ditolak server). */
export default function StaffHistoryScreen() {
  const [rows, setRows] = useState<ScanRow[]>([]);
  useFocusEffect(
    useCallback(() => {
      scanHistory().then(setRows, () => {});
    }, [])
  );
  return (
    <Screen>
      <PageHeader title={t('Staff.history.title')} />
      <StaffBanner />
      <FlatList
        data={rows}
        keyExtractor={(r) => r.client_scan_id}
        contentContainerClassName="grow gap-2 px-4 pb-8"
        ListEmptyComponent={
          <EmptyState title={t('Staff.history.empty')} illustration={{ source: SCAN_HISTORY_ART, ratio: 1165 / 967 }} />
        }
        renderItem={({ item: r }) => (
          <View className="flex-row items-center gap-3 rounded-xl border border-border p-3">
            <View
              className={cn(
                'h-3 w-3 rounded-full',
                r.local_result === 'valid' ? 'bg-success' : r.local_result === 'used' ? 'bg-warning' : 'bg-destructive'
              )}
            />
            <View className="flex-1">
              <Text className="font-sans-semibold">{t(`Staff.history.result.${r.local_result}`)}</Text>
              <Text variant="mono" className="text-xs text-muted-foreground">
                {[formatTime(r.scanned_at), r.ticket_code, r.owner_name].filter(Boolean).join(' · ')}
              </Text>
            </View>
            {r.local_result === 'valid' ? (
              <Text variant="mono" className="text-[10px] text-muted-foreground">
                {r.server_status === 'rejected'
                  ? t('Staff.history.rejected')
                  : r.synced_at
                    ? t('Staff.history.synced')
                    : t('Staff.history.pending')}
              </Text>
            ) : null}
          </View>
        )}
      />
    </Screen>
  );
}
