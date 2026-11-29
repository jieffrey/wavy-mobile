import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { AlertTriangle, CloudDownload, Database, ScanLine } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { StaffBanner } from '@/components/staff/staff-banner';
import { SyncStatus } from '@/components/staff/sync-status';
import { BackHeader } from '@/components/ui/back-header';
import { Button } from '@/components/ui/button';
import { InlineError } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { deviceStorage } from '@/lib/device-storage';
import { errorMessage } from '@/lib/error-message';
import { formatDate, formatDateTime, formatTime } from '@/lib/format';
import type { StaffEvent } from '@/lib/staff/api';
import { getManifest, localStats, type ManifestMeta } from '@/lib/staff/db';
import { downloadManifest, OFFSET_WARN_MS } from '@/lib/staff/manifest';
import { useStaffSession } from '@/store/staff-session';
import { colors } from '@/theme/tokens';

type Local = { manifest: ManifestMeta | null; stats: { total: number; scanned: number; mine: number }; cached: StaffEvent | null };

async function loadLocal(eventId: number): Promise<Local> {
  const [manifest, stats, raw] = await Promise.all([getManifest(eventId), localStats(eventId), deviceStorage.get('wavy.staff.events')]);
  const cached = raw ? ((JSON.parse(raw) as { events: StaffEvent[] }).events.find((e) => e.id === eventId) ?? null) : null;
  return { manifest, stats, cached };
}

/**
 * Event tugas: unduh data tiket (manifest) untuk scan offline, statistik check-in, status sinkron, mulai scan.
 * Semua angka berasal dari data di HP, jadi tetap tampil tanpa jaringan.
 */
export default function StaffEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const eventId = Number(id);
  const session = useStaffSession();
  const [local, setLocal] = useState<Local | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(() => {
    loadLocal(eventId).then(setLocal, (err) => setError(errorMessage(err)));
  }, [eventId]);
  // muat ulang setiap kembali dari layar scan
  useFocusEffect(refresh);

  async function download() {
    setDownloading(true);
    setError('');
    try {
      await downloadManifest(eventId);
      refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDownloading(false);
    }
  }

  const m = local?.manifest;
  const title = m?.title ?? local?.cached?.title ?? '';
  const date = m?.date ?? local?.cached?.date;
  const venue = m?.venue ?? local?.cached?.venue;
  const offsetWarn = m && Math.abs(m.offset_ms) > OFFSET_WARN_MS;

  return (
    <View className="flex-1 bg-background">
      <BackHeader title={title} fallback="/staff" />
      <ScrollView contentContainerClassName="gap-4 px-4 pb-10 pt-2">
        <StaffBanner />
        <View className="gap-1">
          <Text variant="display" className="text-2xl" accessibilityRole="header">
            {title}
          </Text>
          {date ? (
            <Text variant="mono" className="text-xs text-muted-foreground">
              {formatDate(date, { weekday: 'long', month: 'long' })} · {formatTime(date)} WIB
            </Text>
          ) : null}
          {venue ? <Text className="text-xs text-muted-foreground">{venue}</Text> : null}
        </View>

        <View className="gap-3 rounded-xl border border-border p-4">
          <View className="flex-row items-center gap-2">
            <Database color={colors.foreground} size={18} />
            <Text variant="label">{t('Staff.event.dataTitle')}</Text>
          </View>
          {m ? (
            <>
              <Text className="text-sm text-foreground">
                {t('Staff.event.dataReady', { n: m.ticket_count, time: formatDateTime(new Date(m.downloaded_at).toISOString()) })}
              </Text>
              <Text variant="mono" className="text-[11px] text-muted-foreground">
                {t('Staff.event.version', { v: m.version })}
              </Text>
              {offsetWarn ? (
                <View className="flex-row items-start gap-2 rounded-lg bg-warning/10 p-2">
                  <AlertTriangle color={colors.warning} size={14} />
                  <Text className="flex-1 text-xs text-warning">{t('Staff.event.clockWarn', { min: Math.round(Math.abs(m.offset_ms) / 60000) })}</Text>
                </View>
              ) : null}
            </>
          ) : (
            <Text className="text-sm text-muted-foreground">{t('Staff.event.dataMissing')}</Text>
          )}
          {error ? <InlineError message={error} /> : null}
          <Button
            label={downloading ? t('Staff.event.downloading') : m ? t('Staff.event.redownload') : t('Staff.event.download')}
            variant={m ? 'outline' : 'primary'}
            icon={<CloudDownload color={m ? colors.foreground : colors['primary-foreground']} size={18} />}
            loading={downloading}
            disabled={session.inactive}
            onPress={download}
          />
        </View>

        {m ? (
          <View className="flex-row gap-3">
            {(
              [
                ['checkedIn', local?.stats.scanned ?? 0],
                ['notCheckedIn', Math.max(0, (local?.stats.total ?? 0) - (local?.stats.scanned ?? 0))],
                ['mine', local?.stats.mine ?? 0],
              ] as const
            ).map(([key, value]) => (
              <View key={key} className="flex-1 gap-1 rounded-xl border border-border p-3">
                <Text variant="label" className="text-[10px]">
                  {t(`Staff.event.${key}`)}
                </Text>
                <Text variant="display" className="text-2xl">
                  {value}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <SyncStatus eventId={eventId} onSynced={refresh} />

        <Button
          label={t('Staff.event.scan')}
          size="lg"
          icon={<ScanLine color={colors['primary-foreground']} size={20} />}
          disabled={!m || session.inactive}
          onPress={() => router.push(`/staff/events/${eventId}/scan` as Href)}
        />
        {!m ? <Text className="text-center text-xs text-muted-foreground">{t('Staff.event.scanNeedsData')}</Text> : null}
      </ScrollView>
    </View>
  );
}
