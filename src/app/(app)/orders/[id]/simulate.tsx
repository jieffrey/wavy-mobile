import { router, useLocalSearchParams } from 'expo-router';
import { Clock } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/ui/back-header';
import { Button } from '@/components/ui/button';
import { ErrorState, InlineError, LoadingState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { useApiResource } from '@/hooks/use-api-resource';
import { useCountdown } from '@/hooks/use-countdown';
import { t, type MessageKey } from '@/i18n';
import { apiGet, ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/error-message';
import { formatCountdown, formatIDR } from '@/lib/format';
import { simulatePayment, type SimulatedMethod } from '@/lib/payment';
import { colors } from '@/theme/tokens';
import type { Order } from '@/types/api';

// Halaman bayar mode simulasi (PAYMENT_MODE=simulation di backend): pilih metode (tampilan saja),
// Bayar sekarang -> POST /payments/:id/simulate -> tiket terbit -> langsung ke tab Tiket.
const GROUPS: { key: MessageKey; methods: SimulatedMethod[] }[] = [
  { key: 'OrderDetail.simulate.groupVa', methods: ['va_bca', 'va_bni', 'va_bri', 'va_mandiri'] },
  { key: 'OrderDetail.simulate.groupQris', methods: ['qris'] },
  { key: 'OrderDetail.simulate.groupEwallet', methods: ['gopay', 'ovo', 'dana', 'shopeepay'] },
];

export default function SimulatePaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = useApiResource(id ? `order-${id}` : null, () => apiGet<Order>(`/orders/${id}`));
  const o = order.data;
  const pending = o?.status === 'pending_payment';
  const secondsLeft = useCountdown(pending ? o?.expires_at : null);
  const [method, setMethod] = useState<SimulatedMethod>('va_bca');
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);
  const [error, setError] = useState<unknown>(null);

  // sudah tidak pending (lunas, kedaluwarsa, dibatalkan) -> detail order yang menjelaskan statusnya
  useEffect(() => {
    if (o && !pending && !paid) router.replace({ pathname: '/orders/[id]', params: { id: String(o.id) } });
  }, [o, pending, paid]);

  async function pay() {
    if (!id) return;
    setPaying(true);
    setError(null);
    try {
      await simulatePayment(id, method);
      setPaid(true);
      // redirect ke tiket: e-ticket sudah terbit di markOrderPaid
      setTimeout(() => router.replace('/tickets'), 900);
    } catch (err) {
      setError(err);
      // ORDER_EXPIRED / ORDER_ALREADY_PAID / ORDER_NOT_PENDING: status di layar basi
      if (err instanceof ApiError && err.status === 409) order.refresh();
    } finally {
      setPaying(false);
    }
  }

  if (order.loading) {
    return (
      <View className="flex-1 bg-background">
        <BackHeader title={t('OrderDetail.simulate.title')} fallback="/orders" />
        <LoadingState label={t('OrderDetail.loading')} />
      </View>
    );
  }
  if (order.error || !o) {
    return (
      <View className="flex-1 bg-background">
        <BackHeader title={t('OrderDetail.simulate.title')} fallback="/orders" />
        <ErrorState error={order.error} onRetry={order.reload} />
      </View>
    );
  }

  const expired = pending && secondsLeft === 0;

  return (
    <View className="flex-1 bg-background">
      <BackHeader title={t('OrderDetail.simulate.title')} fallback="/orders" />
      <ScrollView contentContainerClassName="gap-4 p-4 pb-8">
        <View className="flex-row items-center justify-between">
          <Text variant="mono" className="font-mono-semibold text-lg">
            {t('Orders.code', { id: o.id })}
          </Text>
          <View className="rounded-full bg-warning/10 px-3 py-1">
            <Text className="text-xs font-sans-semibold text-warning">{t('OrderDetail.simulate.demoBadge')}</Text>
          </View>
        </View>

        {pending && secondsLeft !== null ? (
          <View className="flex-row items-center gap-3 rounded-xl bg-warning/10 p-4" accessibilityLiveRegion="polite">
            <Clock color={colors.warning} size={22} />
            <View className="flex-1">
              <Text className="font-sans-semibold text-warning">{t('OrderDetail.timeLeft')}</Text>
              <Text className="text-xs text-warning">{t('OrderDetail.payBefore')}</Text>
            </View>
            <Text variant="mono" className="font-mono-semibold text-2xl text-warning">
              {formatCountdown(secondsLeft)}
            </Text>
          </View>
        ) : null}

        <View className="gap-3">
          <Text variant="display" className="text-lg" accessibilityRole="header">
            {t('OrderDetail.simulate.chooseMethod')}
          </Text>
          {GROUPS.map((g) => (
            <View key={g.key} className="gap-2">
              <Text variant="label">{t(g.key)}</Text>
              <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
                {g.methods.map((m) => {
                  const active = m === method;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => setMethod(m)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      className={cn(
                        'min-h-11 justify-center rounded-lg border px-3 active:opacity-80',
                        active ? 'border-primary bg-primary/5' : 'border-border bg-surface'
                      )}>
                      <Text className={cn('text-sm', active ? 'font-sans-semibold text-primary' : 'text-foreground')}>
                        {t(`OrderDetail.simulate.${m}` as MessageKey)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>

        <View className="rounded-lg bg-info-subtle p-3">
          <Text className="text-xs text-info">{t('OrderDetail.simulate.notice')}</Text>
        </View>

        <View className="gap-1 rounded-xl border border-border bg-surface p-4">
          <Text className="font-sans-semibold" numberOfLines={2}>
            {o.event_title ?? t('OrderDetail.eventUnavailable')}
          </Text>
          <Text className="text-xs text-muted-foreground">
            {o.category_name ?? '-'} · {t('OrderDetail.tickets', { count: o.quantity })}
          </Text>
          <View className="mt-2 flex-row items-center justify-between border-t border-border pt-2">
            <Text className="text-muted-foreground">{t('OrderDetail.simulate.total')}</Text>
            <Text variant="mono" className="font-mono-semibold text-lg text-primary">
              {formatIDR(o.total_price)}
            </Text>
          </View>
        </View>

        {paid ? (
          <View className="rounded-xl bg-success/10 p-4" accessibilityRole="alert">
            <Text className="font-sans-semibold text-success">{t('OrderDetail.simulate.paidRedirect')}</Text>
          </View>
        ) : null}
        {error ? <InlineError message={errorMessage(error)} /> : null}
      </ScrollView>

      {!paid ? (
        <SafeAreaView edges={['bottom']} className="border-t border-border bg-background px-4 pb-3 pt-3">
          <Button
            label={paying ? t('OrderDetail.simulate.paying') : t('OrderDetail.simulate.payNow')}
            loading={paying}
            disabled={expired || !pending}
            onPress={pay}
            size="lg"
          />
        </SafeAreaView>
      ) : null}
    </View>
  );
}
