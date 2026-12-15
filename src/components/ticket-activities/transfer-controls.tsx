import { History, SlidersHorizontal } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Radio, SheetHandle } from '@/components/ui/radio';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

export type TransferDirection = 'incoming' | 'outgoing';
export const TRANSFER_FILTERS = ['all', 'transfer', 'split'] as const;
export type TransferFilter = (typeof TRANSFER_FILTERS)[number];

const FILTER_LABEL = {
  all: 'TicketActivities.filterAll',
  transfer: 'TicketActivities.filterTransfer',
  split: 'TicketActivities.filterSplit',
} as const;

function DirectionPill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className={cn(
        'h-10 flex-1 items-center justify-center rounded-full border px-3 active:opacity-70',
        active ? 'border-info bg-background' : 'border-muted bg-muted'
      )}>
      <Text
        numberOfLines={1}
        className={cn('text-sm', active ? 'font-sans-semibold text-info' : 'font-sans-medium text-foreground')}>
        {label}
      </Text>
    </Pressable>
  );
}

function CircleButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-10 w-10 items-center justify-center rounded-full bg-muted active:opacity-70">
      {children}
    </Pressable>
  );
}

/** Baris kontrol tab Transfer: filter, Masuk, Keluar, riwayat. Lebar pil membagi sisa ruang (tidak meluap). */
export function TransferControls({
  direction,
  onDirection,
  onFilter,
  onHistory,
  filterActive,
}: {
  direction: TransferDirection;
  onDirection: (d: TransferDirection) => void;
  onFilter: () => void;
  onHistory: () => void;
  /** filter selain "Semua" sedang diterapkan */
  filterActive: boolean;
}) {
  return (
    <View className="flex-row items-center gap-2 px-4 py-3">
      <CircleButton label={t('TicketActivities.openFilter')} onPress={onFilter}>
        <SlidersHorizontal color={filterActive ? colors.info : colors.foreground} size={18} strokeWidth={2} />
      </CircleButton>
      <View className="flex-1 flex-row gap-2" accessibilityRole="tablist">
        <DirectionPill
          label={t('TicketActivities.incoming')}
          active={direction === 'incoming'}
          onPress={() => onDirection('incoming')}
        />
        <DirectionPill
          label={t('TicketActivities.outgoing')}
          active={direction === 'outgoing'}
          onPress={() => onDirection('outgoing')}
        />
      </View>
      <CircleButton label={t('TicketActivities.openHistory')} onPress={onHistory}>
        <History color={colors.foreground} size={18} strokeWidth={2} />
      </CircleButton>
    </View>
  );
}

/**
 * Bottom sheet filter transfer. Pilihan radio di sheet = draf; "Terapkan" menerapkan lalu menutup.
 * Ketuk latar / tombol back = tutup tanpa menerapkan (draf kembali ke filter aktif saat dibuka lagi).
 */
export function TransferFilterSheet({
  visible,
  applied,
  onApply,
  onClose,
}: {
  visible: boolean;
  applied: TransferFilter;
  onApply: (filter: TransferFilter) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<TransferFilter>(applied);
  const [wasVisible, setWasVisible] = useState(visible);
  // setiap dibuka: mulai dari filter yang sedang berlaku
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setDraft(applied);
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      closeDuration={250}
      accessibilityLabel={t('TicketActivities.filterTitle')}>
      <SheetHandle />
      <View className="gap-2 px-4 pb-2">
        <Text variant="display" className="px-2 pb-1 pt-2 text-lg leading-7 tracking-normal" accessibilityRole="header">
          {t('TicketActivities.filterTitle')}
        </Text>
        <View accessibilityRole="radiogroup">
          {TRANSFER_FILTERS.map((f) => {
            const checked = f === draft;
            return (
              <Pressable
                key={f}
                accessibilityRole="radio"
                accessibilityState={{ checked }}
                onPress={() => setDraft(f)}
                className="min-h-14 flex-row items-center gap-3 rounded-xl px-2 active:bg-muted">
                <Text className="flex-1 font-sans-medium text-[15px] leading-5 text-foreground">
                  {t(FILTER_LABEL[f])}
                </Text>
                <Radio checked={checked} />
              </Pressable>
            );
          })}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => onApply(draft)}
          className="mt-3 min-h-12 items-center justify-center rounded-lg bg-info active:opacity-80">
          <Text className="font-sans-semibold text-base text-info-foreground">{t('TicketActivities.apply')}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}
