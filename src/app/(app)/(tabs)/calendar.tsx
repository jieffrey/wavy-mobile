import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ChevronLeft, ChevronRight, LayoutGrid, List, SearchX, SquareArrowOutUpRight } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { TAB_BAR_SPACE } from '@/components/navigation/floating-tab-bar';
import { PosterFallback } from '@/components/ui/event-poster';
import { Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useApiResource } from '@/hooks/use-api-resource';
import { getLocale, t } from '@/i18n';
import { apiGet } from '@/lib/api';
import { cn } from '@/lib/cn';
import { dayKey, groupByDay, monthGrid, todayKey, upcomingEvents } from '@/lib/event-dates';
import { formatDate, formatTime } from '@/lib/format';
import { colors } from '@/theme/tokens';
import type { Concert } from '@/types/api';

// Kalender Event: dua tampilan.
//  - Daftar (default): event mendatang dikelompokkan per tanggal; kolom kiri = chip tanggal, kanan = kartu event.
//  - Bulanan: grid kalender (minggu mulai Senin), titik di tanggal yang punya event; ketuk tanggal = daftar
//    event di tanggal itu di bawah grid.
// Semua tanggal dihitung di WIB, sama dengan format tanggal di seluruh app.

const tag = () => (getLocale() === 'en' ? 'en-US' : 'id-ID');
/** ISO tengah hari WIB untuk kunci 'YYYY-MM-DD' (dipakai hanya untuk memformat label). */
const isoOf = (key: string) => `${key}T12:00:00+07:00`;
const fmt = (key: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(isoOf(key)).toLocaleDateString(tag(), { timeZone: 'Asia/Jakarta', ...opts });

const openConcert = (c: Concert) => router.push({ pathname: '/concerts/[id]', params: { id: String(c.id) } });

function useEvents() {
  return useApiResource('concerts-calendar', () => apiGet<Concert[]>('/concerts'));
}

// ---------- tampilan daftar ----------

function DateChip({ dayKey: key }: { dayKey: string }) {
  return (
    <View className="w-12 items-center rounded-xl bg-muted py-2">
      <Text className="font-sans-medium text-[10px] uppercase text-muted-foreground">{fmt(key, { month: 'short' })}</Text>
      <Text variant="display" className="text-lg leading-6">
        {fmt(key, { day: 'numeric' })}
      </Text>
      <Text className="text-[10px] uppercase text-muted-foreground">{fmt(key, { weekday: 'short' })}</Text>
    </View>
  );
}

function EventCard({ concert }: { concert: Concert }) {
  const uri = concert.banner_url || concert.poster_url;
  return (
    <Pressable
      onPress={() => openConcert(concert)}
      accessibilityRole="button"
      accessibilityLabel={t('EventCalendar.openEvent', { title: concert.title })}
      className="overflow-hidden rounded-xl bg-muted active:opacity-85">
      <View className="aspect-[2/1] w-full bg-border">
        {uri ? (
          <Image source={{ uri }} contentFit="cover" transition={150} style={{ flex: 1 }} accessible={false} />
        ) : (
          <PosterFallback title={concert.title} />
        )}
      </View>
      <View className="gap-1 p-3">
        <Text className="font-sans-semibold text-sm" numberOfLines={2}>
          {concert.title}
        </Text>
        <Text className="text-xs text-muted-foreground">
          {formatDate(concert.date)} • {formatTime(concert.date)} WIB
        </Text>
        <Text className="text-xs text-muted-foreground" numberOfLines={1}>
          {concert.venue}
        </Text>
      </View>
    </Pressable>
  );
}

function ListView({ events }: { events: ReturnType<typeof useEvents> }) {
  const groups = useMemo(() => groupByDay(upcomingEvents(events.data ?? [])), [events.data]);
  return (
    <FlatList
      data={groups}
      keyExtractor={(g) => g.key}
      contentContainerClassName="px-4 grow"
      contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + 16 }}
      ListHeaderComponent={
        <View className="gap-1 pb-4 pt-4">
          <Text variant="display" className="text-lg tracking-normal" accessibilityRole="header">
            {t('EventCalendar.listTitle')}
          </Text>
          <Text className="text-xs text-muted-foreground">{t('EventCalendar.listSubtitle')}</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View className="flex-row gap-3 pb-5">
          <View className="items-center">
            <DateChip dayKey={item.key} />
            <View className="mt-2 w-px flex-1 border-l border-dashed border-border" />
          </View>
          <View className="flex-1 gap-4">
            {item.events.map((c) => (
              <EventCard key={c.id} concert={c} />
            ))}
          </View>
        </View>
      )}
      ListEmptyComponent={<EmptyState title={t('EventCalendar.emptyTitle')} description={t('EventCalendar.emptyBody')} />}
      refreshControl={
        <RefreshControl refreshing={events.refreshing} onRefresh={events.refresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
    />
  );
}

// ---------- tampilan bulanan ----------

function DayEventRow({ concert }: { concert: Concert }) {
  const time = formatTime(concert.date);
  return (
    <Pressable
      onPress={() => openConcert(concert)}
      accessibilityRole="button"
      accessibilityLabel={t('EventCalendar.openEvent', { title: concert.title })}
      className="flex-row items-center gap-3 rounded-xl bg-muted p-3 active:opacity-85">
      <View className="w-12 items-center">
        <Text className="font-sans-medium text-xs">{time}</Text>
        <Text className="font-sans-medium text-xs">WIB</Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-sm" numberOfLines={2}>
          {concert.title}
        </Text>
        <Text className="text-xs text-muted-foreground">{time} WIB</Text>
        <Text className="text-xs text-muted-foreground" numberOfLines={1}>
          {concert.venue}
        </Text>
      </View>
      <View className="h-8 w-8 items-center justify-center rounded-full bg-info">
        <SquareArrowOutUpRight color={colors['info-foreground']} size={15} />
      </View>
    </Pressable>
  );
}

function MonthView({ events }: { events: ReturnType<typeof useEvents> }) {
  const today = todayKey();
  const [cursor, setCursor] = useState(() => ({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1 }));
  const [selected, setSelected] = useState(today);

  const byDay = useMemo(() => {
    const map = new Map<string, Concert[]>();
    for (const g of groupByDay(
      [...(events.data ?? [])].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    ))
      map.set(g.key, g.events);
    return map;
  }, [events.data]);

  const cells = monthGrid(cursor.year, cursor.month);
  // nama hari Senin..Minggu sesuai bahasa (2024-01-01 = Senin)
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(tag(), { weekday: 'short', timeZone: 'UTC' })
  );
  const title = fmt(dayKey(cursor.year, cursor.month, 1), { month: 'long', year: 'numeric' }).toUpperCase();
  const shift = (by: number) =>
    setCursor(({ year, month }) => {
      const d = new Date(Date.UTC(year, month + by, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  const dayEvents = byDay.get(selected) ?? [];

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + 16 }}
      refreshControl={
        <RefreshControl refreshing={events.refreshing} onRefresh={events.refresh} tintColor={colors.primary} colors={[colors.primary]} />
      }>
      <View className="px-3 pt-3">
        <View className="flex-row items-center justify-between pb-3">
          <Pressable accessibilityRole="button" accessibilityLabel={t('EventCalendar.prevMonth')} onPress={() => shift(-1)} hitSlop={8} className="h-10 w-10 items-center justify-center rounded-full active:bg-muted">
            <ChevronLeft color={colors.foreground} size={20} />
          </Pressable>
          <Text variant="display" className="font-display-medium text-base tracking-normal" accessibilityRole="header">
            {title}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t('EventCalendar.nextMonth')} onPress={() => shift(1)} hitSlop={8} className="h-10 w-10 items-center justify-center rounded-full active:bg-muted">
            <ChevronRight color={colors.foreground} size={20} />
          </Pressable>
        </View>

        <View className="flex-row">
          {weekdays.map((w) => (
            <Text key={w} className="flex-1 text-center text-[11px] text-muted-foreground">
              {w}
            </Text>
          ))}
        </View>

        <View className="flex-row flex-wrap pt-1">
          {cells.map((cell) => {
            const key = dayKey(cell.year, cell.month, cell.day);
            const count = byDay.get(key)?.length ?? 0;
            const isSelected = key === selected;
            const isToday = key === today;
            return (
              <View key={key} style={{ width: `${100 / 7}%` }} className="items-center py-1">
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${fmt(key, { day: 'numeric', month: 'long' })}${count ? `, ${t('EventCalendar.hasEvents', { count })}` : ''}`}
                  onPress={() => {
                    setSelected(key);
                    if (!cell.inMonth) setCursor({ year: cell.year, month: cell.month });
                  }}
                  className={cn('h-11 w-10 items-center justify-center gap-1 rounded-lg', isSelected ? 'bg-primary' : 'active:bg-muted')}>
                  <Text
                    className={cn(
                      'text-sm',
                      isSelected
                        ? 'font-sans-semibold text-primary-foreground'
                        : cell.inMonth
                          ? 'font-sans-medium text-foreground'
                          : 'text-muted-foreground/60'
                    )}>
                    {cell.day}
                  </Text>
                  <View
                    className={cn(
                      'h-1 w-3 rounded-full',
                      count > 0 ? (isSelected ? 'bg-primary-foreground' : 'bg-primary') : isToday ? 'bg-info' : 'bg-transparent'
                    )}
                  />
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>

      <View className="mt-3 items-center border-t border-border pt-2">
        <View className="h-1 w-10 rounded-full bg-border" />
      </View>

      <View className="gap-3 px-4 pt-3">
        <Text className="font-sans-medium text-xs text-muted-foreground">{fmt(selected, { day: 'numeric', month: 'short' })}</Text>
        {dayEvents.length === 0 ? (
          <View className="flex-row items-center gap-3 py-2">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-muted">
              <SearchX color={colors.destructive} size={20} />
            </View>
            <View>
              <Text className="font-sans-semibold text-sm">{t('EventCalendar.noEventTitle')}</Text>
              <Text className="text-[11px] text-muted-foreground">{t('EventCalendar.noEventBody')}</Text>
            </View>
          </View>
        ) : (
          dayEvents.map((c) => <DayEventRow key={c.id} concert={c} />)
        )}
      </View>
    </ScrollView>
  );
}

// ---------- kerangka saat memuat ----------

function Skeleton() {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(0.45, { duration: 800, reduceMotion: ReduceMotion.System }), -1, true);
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View style={style} className="gap-3 px-4 pt-4" accessibilityRole="progressbar" accessibilityLabel={t('States.loading')}>
      <View className="h-6 w-full rounded-md bg-muted" />
      <View className="h-4 w-full rounded-md bg-muted" />
      {[0, 1].map((i) => (
        <View key={i} className="mt-3 flex-row gap-3">
          <View className="h-12 w-12 rounded-xl bg-muted" />
          <View className="h-44 flex-1 rounded-xl bg-muted" />
        </View>
      ))}
    </Animated.View>
  );
}

export default function CalendarScreen() {
  const [mode, setMode] = useState<'list' | 'month'>('list');
  const events = useEvents();

  return (
    <Screen>
      <View className="flex-row items-center justify-between border-b border-border px-4 pb-3 pt-2">
        <Text variant="display" className="text-lg tracking-normal" accessibilityRole="header">
          {t('EventCalendar.title')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={mode === 'list' ? t('EventCalendar.showMonth') : t('EventCalendar.showList')}
          onPress={() => setMode((m) => (m === 'list' ? 'month' : 'list'))}
          hitSlop={8}
          className="h-10 w-10 items-center justify-center rounded-full active:bg-muted">
          {mode === 'list' ? <LayoutGrid color={colors.foreground} size={20} /> : <List color={colors.foreground} size={20} />}
        </Pressable>
      </View>

      {events.loading ? (
        <Skeleton />
      ) : events.error && !events.data ? (
        <ErrorState error={events.error} onRetry={events.reload} />
      ) : mode === 'list' ? (
        <ListView events={events} />
      ) : (
        <MonthView events={events} />
      )}
    </Screen>
  );
}
