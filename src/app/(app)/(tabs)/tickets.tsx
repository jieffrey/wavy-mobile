import { BlurTargetView } from 'expo-blur';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { History, Ticket as TicketIcon } from 'lucide-react-native';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';

import { LoginRequired } from '@/components/auth/login-required';
import { TAB_BAR_SPACE } from '@/components/navigation/floating-tab-bar';
import { TicketActivitiesCoachmark, type AnchorRect } from '@/components/tickets/ticket-activities-coachmark';
import { TicketCard } from '@/components/tickets/ticket-card';
import { PageHeader, Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useApiResource } from '@/hooks/use-api-resource';
import { t } from '@/i18n';
import { apiGet } from '@/lib/api';
import { useSession } from '@/store/session';
import { useTicketActivitiesOnboarding } from '@/store/ticket-activities-onboarding';
import { colors } from '@/theme/tokens';
import type { Ticket } from '@/types/api';

export default function TicketsScreen() {
  const signedIn = useSession().status === 'signed-in';
  if (!signedIn) return <LoginRequired title={t('Tickets.title')} />;
  return <MyTickets />;
}

const openActivities = () => router.push('/ticket-activities');

function MyTickets() {
  const { customer } = useSession();
  const focused = useIsFocused();
  const onboarding = useTicketActivitiesOnboarding(customer?.id ?? null);
  const activitiesButton = useRef<ComponentRef<typeof Pressable>>(null);
  const blurTarget = useRef<ComponentRef<typeof View>>(null);
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);
  // posisi ikon di layar (untuk lingkaran sorot coachmark), diukur setelah header tersusun
  const measureAnchor = useCallback(() => {
    requestAnimationFrame(() =>
      activitiesButton.current?.measureInWindow((x, y, width, height) => {
        if (width > 0) setAnchor({ x, y, width, height });
      })
    );
  }, []);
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
      <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
        <PageHeader
          eyebrow={t('Tickets.eyebrow')}
          title={t('Tickets.title')}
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
            ListEmptyComponent={
              <EmptyState
                icon={<TicketIcon color={colors['muted-foreground']} size={26} />}
                title={t('Tickets.emptyTitle')}
                description={t('Tickets.emptyDescription')}
                action={{ label: t('Tickets.browse'), onPress: () => router.navigate('/explore') }}
              />
            }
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
