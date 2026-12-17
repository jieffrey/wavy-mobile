import { BlurTargetView } from 'expo-blur';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { History, MessageCircleQuestion } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { FlatList, Pressable, RefreshControl, useWindowDimensions, View } from 'react-native';

import { TAB_BAR_SPACE } from '@/components/navigation/floating-tab-bar';
import { TicketActivitiesCoachmark, type AnchorRect } from '@/components/tickets/ticket-activities-coachmark';
import { TicketCard } from '@/components/tickets/ticket-card';
import {
  MY_TICKETS_EMPTY_ART,
  MY_TICKETS_GUEST_ART,
  MyTicketsHeader,
  MyTicketsHero,
} from '@/components/tickets/my-tickets-hero';
import { Screen } from '@/components/ui/screen';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useApiResource } from '@/hooks/use-api-resource';
import { t } from '@/i18n';
import { apiGet } from '@/lib/api';
import { useSession } from '@/store/session';
import { useTicketActivitiesOnboarding } from '@/store/ticket-activities-onboarding';
import { colors } from '@/theme/tokens';
import type { Ticket } from '@/types/api';

// Tiket Saya, satu layar dengan tiga keadaan dari sesi asli (bukan dari jumlah tiket):
//   tamu -> my-tickets.png + Masuk atau Daftar (/login)
//   login, belum ada tiket -> my-tickets-login.png + Pusat Bantuan (/help), ikon Aktivitas Tiket di header
//   login, ada tiket -> daftar tiket seperti sebelumnya
// Sesi yang masih dimuat tidak sampai ke sini (root layout menahan navigator sampai sesi terbaca).
export default function TicketsScreen() {
  const signedIn = useSession().status === 'signed-in';
  if (!signedIn)
    return (
      <Screen>
        <MyTicketsHeader />
        <MyTicketsHero
          art={MY_TICKETS_GUEST_ART}
          title={t('MyTickets.guestTitle')}
          description={t('MyTickets.guestBody')}
          action={{ label: t('MyTickets.login'), onPress: () => router.push('/login') }}
        />
      </Screen>
    );
  return <MyTickets />;
}

const openActivities = () => router.push('/ticket-activities');
// jeda sampai transisi layar (mis. selesai login) & safe area selesai, sebelum posisi ikon diukur
const SETTLE_MS = 450;

function MyTickets() {
  const { customer } = useSession();
  const focused = useIsFocused();
  const screen = useWindowDimensions();
  const onboarding = useTicketActivitiesOnboarding(customer?.id ?? null);
  const activitiesButton = useRef<ComponentRef<typeof Pressable>>(null);
  const blurTarget = useRef<ComponentRef<typeof View>>(null);
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);
  // Posisi ikon di layar (untuk lingkaran sorot coachmark). Diukur sesudah layar diam: tepat setelah login, tab
  // ini tersusun saat transisi masih berjalan dan padding status bar belum terpasang, sehingga ukuran pertama
  // terlalu ke atas. Tiap perubahan tata letak (header bergeser, layar diputar) menjadwalkan ukur ulang.
  const measureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const measureAnchor = useCallback(() => {
    if (measureTimer.current) clearTimeout(measureTimer.current);
    measureTimer.current = setTimeout(() => {
      activitiesButton.current?.measureInWindow((x, y, width, height) => {
        if (width > 0) setAnchor({ x, y, width, height });
      });
    }, SETTLE_MS);
  }, []);
  useEffect(() => {
    if (focused && onboarding.pending) measureAnchor();
  }, [focused, onboarding.pending, screen.width, screen.height, measureAnchor]);
  useEffect(
    () => () => {
      if (measureTimer.current) clearTimeout(measureTimer.current);
    },
    []
  );
  const tickets = useApiResource('tickets', () => apiGet<Ticket[]>('/tickets'));
  const data = tickets.data ?? [];
  const { refresh } = tickets;

  // Tiket baru terbit setelah bayar / hilang setelah transfer: segarkan saat tab dibuka lagi.
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      refresh();
    }, [refresh])
  );

  const showCoachmark = focused && onboarding.pending && anchor !== null;

  return (
    <Screen>
      <BlurTargetView ref={blurTarget} style={{ flex: 1 }} onLayout={measureAnchor}>
        <MyTicketsHeader
          right={
            <Pressable
              ref={activitiesButton}
              onLayout={measureAnchor}
              accessibilityRole="button"
              accessibilityLabel={t('TicketActivities.open')}
              hitSlop={6}
              onPress={openActivities}
              className="h-11 w-11 items-center justify-center rounded-full border border-border bg-background active:bg-muted">
              <History color={colors.info} size={22} strokeWidth={2} />
            </Pressable>
          }
        />
        {tickets.loading ? (
          <LoadingState />
        ) : tickets.error && data.length === 0 ? (
          <ErrorState error={tickets.error} onRetry={tickets.reload} />
        ) : data.length === 0 ? (
          <MyTicketsHero
            art={MY_TICKETS_EMPTY_ART}
            title={t('MyTickets.emptyTitle')}
            description={t('MyTickets.emptyBody')}
            action={{
              label: t('MyTickets.help'),
              icon: <MessageCircleQuestion color={colors['info-foreground']} size={20} strokeWidth={2} />,
              onPress: () => router.push('/help'),
            }}
          />
        ) : (
          <FlatList
            data={data}
            keyExtractor={(tk) => String(tk.id)}
            contentContainerClassName="gap-4 px-4 grow"
            contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}
            ListHeaderComponent={
              <View className="gap-3">
                <Text className="text-muted-foreground">{t('Tickets.subtitle')}</Text>
                {tickets.error ? (
                  <ErrorState error={tickets.error} onRetry={tickets.reload} className="flex-none p-2" />
                ) : null}
              </View>
            }
            renderItem={({ item }) => <TicketCard ticket={item} />}
            refreshControl={
              <RefreshControl
                refreshing={tickets.refreshing}
                onRefresh={refresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          />
        )}
      </BlurTargetView>
      {showCoachmark ? (
        <TicketActivitiesCoachmark
          anchor={anchor}
          blurTarget={blurTarget}
          onDismiss={onboarding.complete}
          onOpen={() => {
            onboarding.complete();
            openActivities();
          }}
        />
      ) : null}
    </Screen>
  );
}
