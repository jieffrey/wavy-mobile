import { router } from 'expo-router';
import { CalendarDays, ChevronRight, MapPin, WifiOff } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { StaffBanner } from '@/components/staff/staff-banner';
import { PageHeader, Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { ApiError } from '@/lib/api';
import { deviceStorage } from '@/lib/device-storage';
import { formatDate, formatTime } from '@/lib/format';
import { staffGet, type StaffEvent } from '@/lib/staff/api';
import { useStaffSession } from '@/store/staff-session';
import { colors } from '@/theme/tokens';

// ilustrasi empty state (sama dengan tab Pembelian di Aktivitas Tiket)
const NO_EVENTS_ART = require('../../../../assets/images/account/ticket-activities-purchases.png') as number;

const CACHE_KEY = 'wavy.staff.events';
type Cached = { at: number; events: StaffEvent[] };
type Loaded = { data: Cached | null; offline: boolean; error: unknown };

// Ambil dari server; gagal karena jaringan / token kedaluwarsa -> daftar tersimpan di HP.
async function fetchEvents(): Promise<Loaded> {
  try {
    const events = await staffGet<StaffEvent[]>('/staff/events');
    const next = { at: Date.now(), events };
    await deviceStorage.set(CACHE_KEY, JSON.stringify(next));
    return { data: next, offline: false, error: null };
  } catch (err) {
    const raw = await deviceStorage.get(CACHE_KEY).catch(() => null);
    const cached = raw ? (JSON.parse(raw) as Cached) : null;
    const expected = err instanceof ApiError && (err.status === 0 || err.status === 401);
    return { data: cached, offline: expected || !!cached, error: expected ? null : err };
  }
}

/**
 * Event yang ditugaskan ke petugas. Daftar terakhir disimpan di perangkat supaya tetap tampil saat offline
 * (PLAN-v3 §7.3 #1); data tiket per event diunduh di layar event.
 */
export default function StaffEventsScreen() {
  const session = useStaffSession();
  const [state, setState] = useState<Loaded | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const loading = state === null;
  const { data = null, offline = false, error = null } = state ?? {};

  useEffect(() => {
    let alive = true;
    fetchEvents().then((r) => alive && setState(r));
    return () => {
      alive = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setState(await fetchEvents());
    setRefreshing(false);
  }, []);

  return (
    <Screen>
      <PageHeader eyebrow={session.staff?.organizer.name} title={t('Staff.events.title')} />
      <StaffBanner />
      {loading ? (
        <LoadingState label={t('Staff.events.loading')} />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refresh} />
      ) : (
        <ScrollView
          contentContainerClassName="gap-3 px-4 pb-8"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />}>
          {offline && data ? (
            <View className="flex-row items-center gap-2 rounded-lg bg-warning/10 px-3 py-2">
              <WifiOff color={colors.warning} size={16} />
              <Text className="flex-1 text-xs text-warning">
                {t('Staff.events.offline', { time: `${formatDate(new Date(data.at).toISOString())} ${formatTime(new Date(data.at).toISOString())}` })}
              </Text>
            </View>
          ) : null}
          {!data || data.events.length === 0 ? (
            <EmptyState
              title={t('Staff.events.empty')}
              description={t('Staff.events.emptyText')}
              illustration={{ source: NO_EVENTS_ART, ratio: 1404 / 684 }}
            />
          ) : (
            data.events.map((ev) => (
              <Pressable
                key={ev.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/staff/events/[id]', params: { id: String(ev.id) } })}
                className="gap-2 rounded-xl border border-border bg-surface p-4 active:opacity-80">
                <View className="flex-row items-start justify-between gap-3">
                  <Text variant="display" className="flex-1 text-lg">
                    {ev.title}
                  </Text>
                  <ChevronRight color={colors['muted-foreground']} size={20} />
                </View>
                <View className="flex-row items-center gap-2">
                  <CalendarDays color={colors['muted-foreground']} size={14} />
                  <Text variant="mono" className="text-xs text-muted-foreground">
                    {formatDate(ev.date, { weekday: 'short', month: 'short' })} · {formatTime(ev.date)} WIB
                  </Text>
                </View>
                {ev.venue ? (
                  <View className="flex-row items-center gap-2">
                    <MapPin color={colors['muted-foreground']} size={14} />
                    <Text className="flex-1 text-xs text-muted-foreground" numberOfLines={1}>
                      {ev.venue}
                    </Text>
                  </View>
                ) : null}
                <Text variant="mono" className="text-xs text-foreground">
                  {t('Staff.events.checkedIn', { n: ev.checked_in, total: ev.tickets })}
                </Text>
              </Pressable>
            ))
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
