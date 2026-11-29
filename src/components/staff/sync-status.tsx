import { useFocusEffect } from 'expo-router';
import { CloudOff } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { pendingCount } from '@/lib/staff/db';
import { colors } from '@/theme/tokens';

/** Jumlah scan VALID di HP ini yang belum terkirim ke server. */
export function SyncStatus({ eventId }: { eventId?: number; onSynced?: () => void }) {
  const [pending, setPending] = useState(0);
  useFocusEffect(
    useCallback(() => {
      pendingCount(eventId).then(setPending, () => {});
    }, [eventId])
  );
  return (
    <View className="flex-row items-center gap-2 rounded-xl border border-border p-4">
      <CloudOff color={pending ? colors.warning : colors['muted-foreground']} size={18} />
      <Text className="flex-1 text-sm text-foreground">
        {pending ? t('Staff.sync.pending', { n: pending }) : t('Staff.sync.nothing')}
      </Text>
    </View>
  );
}
