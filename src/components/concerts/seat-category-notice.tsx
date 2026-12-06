import Constants from 'expo-constants';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { getLocale, t } from '@/i18n';
import { resolveWebBase, venueWebUrl } from '@/lib/seat-category';

const WEB_BASE = resolveWebBase(Constants.expoConfig?.extra);

/**
 * Kategori kursi bernomor: belum bisa dipilih di app. Pesan + tombol membuka peta kursi event di website.
 * Tanpa EXPO_PUBLIC_WEB_URL tombol tidak ditampilkan (hanya pesan).
 */
export function SeatCategoryNotice({ eventId }: { eventId: number | string }) {
  const url = venueWebUrl(WEB_BASE, getLocale(), eventId);
  const [failed, setFailed] = useState(false);
  return (
    <View className="gap-2 rounded-lg border border-border bg-background p-3">
      <Text className="font-sans-semibold text-sm">{t('SeatCategory.title')}</Text>
      <Text className="text-xs text-muted-foreground">{t('SeatCategory.body')}</Text>
      {url ? (
        <Button
          label={t('SeatCategory.openWeb')}
          variant="outline"
          accessibilityHint={url}
          onPress={() => {
            setFailed(false);
            Linking.openURL(url).catch(() => setFailed(true));
          }}
        />
      ) : null}
      {failed ? (
        <Text accessibilityRole="alert" className="text-xs text-destructive">
          {t('SeatCategory.openFailed')}
        </Text>
      ) : null}
    </View>
  );
}
