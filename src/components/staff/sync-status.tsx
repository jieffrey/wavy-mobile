import { useFocusEffect } from 'expo-router';
import { CloudCheck, CloudOff, RefreshCw, WifiOff } from 'lucide-react-native';
import { useCallback, useEffect, useRef } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { InlineError } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { formatTime } from '@/lib/format';
import { useStaffSession } from '@/store/staff-session';
import { useStaffSync } from '@/store/staff-sync';
import { colors } from '@/theme/tokens';

/** Status sinkron: online/offline, antrean, sinkron terakhir, tombol "Sinkron sekarang". */
export function SyncStatus({ onSynced }: { eventId?: number; onSynced?: () => void }) {
  const sync = useStaffSync();
  const { needsReauth } = useStaffSession();
  const { refreshPending } = sync;
  useFocusEffect(useCallback(() => refreshPending(), [refreshPending]));

  // muat ulang angka di layar pemanggil setelah sinkron (manifest terbaru)
  const seen = useRef(sync.version);
  useEffect(() => {
    if (sync.version !== seen.current) {
      seen.current = sync.version;
      onSynced?.();
    }
  }, [sync.version, onSynced]);

  const Icon = !sync.online ? WifiOff : sync.pending ? CloudOff : CloudCheck;
  return (
    <View className="gap-3 rounded-xl border border-border p-4">
      <View className="flex-row items-center gap-2">
        <Icon color={!sync.online || sync.pending ? colors.warning : colors.success} size={18} />
        <View className="flex-1">
          <Text className="text-sm text-foreground">
            {sync.pending ? t('Staff.sync.pending', { n: sync.pending }) : t('Staff.sync.nothing')}
          </Text>
          <Text variant="mono" className="text-[11px] text-muted-foreground">
            {!sync.online
              ? t('Staff.sync.offline')
              : sync.lastSyncAt
                ? t('Staff.sync.last', { time: formatTime(new Date(sync.lastSyncAt).toISOString()) })
                : t('Staff.sync.auto')}
          </Text>
        </View>
      </View>
      {sync.lastSummary && sync.lastSummary.rejected > 0 ? (
        <Text className="text-xs text-warning">{t('Staff.sync.rejected', { n: sync.lastSummary.rejected })}</Text>
      ) : null}
      {sync.lastError ? <InlineError message={sync.lastError} /> : null}
      <Button
        label={sync.syncing ? t('Staff.sync.syncing') : t('Staff.sync.now')}
        variant="outline"
        icon={<RefreshCw color={colors.foreground} size={16} />}
        loading={sync.syncing}
        disabled={!sync.online || needsReauth}
        onPress={() => void sync.syncNow()}
      />
    </View>
  );
}
