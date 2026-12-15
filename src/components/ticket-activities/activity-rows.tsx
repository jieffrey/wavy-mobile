import { router } from 'expo-router';
import { ArrowDownToLine, ReceiptText, Send, ShoppingBag, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { OrderStatusBadge } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { formatDateTime, formatIDR } from '@/lib/format';
import { colors } from '@/theme/tokens';
import type { OrderRefund, TicketActivity } from '@/types/api';

// Baris daftar Aktivitas Tiket (pembelian, transfer, pengembalian dana). Data asli dari backend.

const ICON: Record<TicketActivity['type'], LucideIcon> = {
  purchase: ShoppingBag,
  transfer_out: Send,
  transfer_in: ArrowDownToLine,
};

function titleOf(a: TicketActivity) {
  if (a.type === 'purchase') return t('TicketActivities.purchase');
  return t(a.type === 'transfer_out' ? 'TicketActivities.transferOut' : 'TicketActivities.transferIn');
}

function detailOf(a: TicketActivity) {
  if (a.type === 'purchase')
    return a.category_name
      ? t('TicketActivities.purchaseDetail', { count: a.quantity, category: a.category_name })
      : null;
  const who = a.counterparty ?? '-';
  return t(a.type === 'transfer_out' ? 'TicketActivities.transferOutDetail' : 'TicketActivities.transferInDetail', {
    who,
  });
}

/** baris yang bisa dibuka: pembelian -> detail pesanan; tiket diterima -> detail tiket */
function openActivity(a: TicketActivity) {
  if (a.type === 'purchase') router.push({ pathname: '/orders/[id]', params: { id: String(a.order_id) } });
  else if (a.type === 'transfer_in' && a.ticket_id)
    router.push({ pathname: '/tickets/[id]', params: { id: String(a.ticket_id) } });
}

export function ActivityRow({ item }: { item: TicketActivity }) {
  const Icon = ICON[item.type];
  const detail = detailOf(item);
  const pressable = item.type !== 'transfer_out';
  return (
    <Pressable
      accessibilityRole={pressable ? 'button' : undefined}
      disabled={!pressable}
      onPress={() => openActivity(item)}
      className="flex-row gap-3 rounded-xl border border-border bg-background p-4 active:bg-muted">
      <View className="h-10 w-10 items-center justify-center rounded-full bg-info-subtle">
        <Icon color={colors.info} size={20} strokeWidth={1.9} />
      </View>
      <View className="flex-1 gap-1">
        <View className="flex-row items-start justify-between gap-2">
          <Text className="flex-1 font-sans-semibold text-sm leading-5 text-foreground">{titleOf(item)}</Text>
          {item.type === 'purchase' && item.status ? (
            <OrderStatusBadge status={item.status} />
          ) : (
            <View className="rounded-full bg-primary/10 px-3 py-1">
              <Text className="font-mono-semibold text-[10px] uppercase tracking-wider text-primary">
                {t('TicketActivities.transferBadge')}
              </Text>
            </View>
          )}
        </View>
        <Text className="text-sm leading-5 text-foreground" numberOfLines={2}>
          {item.event_title ?? t('TicketActivities.unknownEvent')}
        </Text>
        {detail ? (
          <Text className="text-xs leading-4 text-muted-foreground" numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
        <Text variant="mono" className="pt-0.5 text-xs text-muted-foreground">
          {formatDateTime(item.occurred_at)}
        </Text>
      </View>
    </Pressable>
  );
}

/** Pengembalian dana dari pesanan (payment_refunds); dibuka = detail pesanan. */
export function RefundRow({ refund }: { refund: OrderRefund & { order_id: number; event_title: string | null } }) {
  const done = !!refund.handled_at;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/orders/[id]', params: { id: String(refund.order_id) } })}
      className="flex-row gap-3 rounded-xl border border-border bg-background p-4 active:bg-muted">
      <View className="h-10 w-10 items-center justify-center rounded-full bg-info-subtle">
        <ReceiptText color={colors.info} size={20} strokeWidth={1.9} />
      </View>
      <View className="flex-1 gap-1">
        <View className="flex-row items-start justify-between gap-2">
          <Text className="flex-1 font-sans-semibold text-sm leading-5 text-foreground">
            {t('TicketActivities.refund')}
          </Text>
          <View className={cn('rounded-full px-3 py-1', done ? 'bg-success/10' : 'bg-warning/10')}>
            <Text
              className={cn(
                'font-mono-semibold text-[10px] uppercase tracking-wider',
                done ? 'text-success' : 'text-warning'
              )}>
              {t(done ? 'TicketActivities.refundDone' : 'TicketActivities.refundInProgress')}
            </Text>
          </View>
        </View>
        <Text className="text-sm leading-5 text-foreground" numberOfLines={2}>
          {refund.event_title ?? t('TicketActivities.unknownEvent')}
        </Text>
        <Text className="text-xs leading-4 text-muted-foreground">{formatIDR(refund.amount)}</Text>
        {refund.customer_message ? (
          <Text className="text-xs leading-4 text-muted-foreground" numberOfLines={3}>
            {refund.customer_message}
          </Text>
        ) : null}
        <Text variant="mono" className="pt-0.5 text-xs text-muted-foreground">
          {formatDateTime(refund.handled_at ?? refund.created_at)}
        </Text>
      </View>
    </Pressable>
  );
}
