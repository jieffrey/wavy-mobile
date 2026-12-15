import { ChevronRight, UserX } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { COUNTRIES, countryName, daysInMonth, monthName, parseYmd, toYmd, type Country } from '@/lib/profile';
import { colors } from '@/theme/tokens';

/** Garis abu horizontal di tengah atas sheet (penanda bisa digeser). */
export function SheetHandle() {
  return <View className="mb-2 mt-3 h-1 w-10 self-center rounded-full bg-input" accessible={false} />;
}

export function Radio({ checked }: { checked: boolean }) {
  return (
    <View
      className={cn(
        'h-5 w-5 items-center justify-center rounded-full border-2',
        checked ? 'border-info' : 'border-input'
      )}>
      {checked ? <View className="h-2.5 w-2.5 rounded-full bg-info" /> : null}
    </View>
  );
}

/** Menu titik tiga Edit Profil: satu baris "Hapus Akun". Layar di belakang dibuat blur. */
export function ProfileMoreSheet({
  visible,
  onClose,
  onDeleteAccount,
  blurTarget,
}: {
  visible: boolean;
  onClose: () => void;
  onDeleteAccount: () => void;
  blurTarget?: RefObject<ComponentRef<typeof View> | null>;
}) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      accessibilityLabel={t('EditProfile.more')}
      blur
      blurTarget={blurTarget}
      swipeToClose>
      <SheetHandle />
      <View className="px-2 pb-2 pt-1">
        <Pressable
          accessibilityRole="button"
          onPress={onDeleteAccount}
          className="min-h-14 flex-row items-center gap-4 rounded-2xl px-4 py-3 active:bg-muted">
          <UserX color={colors.foreground} size={22} strokeWidth={1.8} />
          <Text className="flex-1 font-sans-medium text-[15px] leading-5 text-foreground">
            {t('DeleteAccount.menu')}
          </Text>
          <ChevronRight color={colors.foreground} size={20} strokeWidth={1.8} />
        </Pressable>
      </View>
    </BottomSheet>
  );
}

/** Pilih kode negara telepon: bendera, nama negara (ikut bahasa), kode, radio. */
export function CountrySheet({
  visible,
  selected,
  onClose,
  onSelect,
}: {
  visible: boolean;
  selected: Country;
  onClose: () => void;
  onSelect: (country: Country) => void;
}) {
  return (
    <BottomSheet visible={visible} onClose={onClose} accessibilityLabel={t('EditProfile.chooseCountry')}>
      <SheetHandle />
      <Text className="px-6 pb-2 font-sans-semibold text-base text-foreground" accessibilityRole="header">
        {t('EditProfile.chooseCountry')}
      </Text>
      <ScrollView className="px-2" accessibilityRole="radiogroup">
        {COUNTRIES.map((c) => {
          const checked = c.iso === selected.iso;
          return (
            <Pressable
              key={c.iso}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              onPress={() => onSelect(c)}
              className="min-h-14 flex-row items-center gap-3 rounded-2xl px-4 py-2.5 active:bg-muted">
              <Text className="text-[22px] leading-7" accessible={false}>
                {c.flag}
              </Text>
              <Text className="flex-1 font-sans-medium text-[15px] leading-5 text-foreground">{countryName(c)}</Text>
              <Text className="text-sm text-muted-foreground">+{c.dial}</Text>
              <Radio checked={checked} />
            </Pressable>
          );
        })}
      </ScrollView>
    </BottomSheet>
  );
}

const ITEM_H = 44;
const VISIBLE_ROWS = 5;

function PickerColumn<T extends number>({
  label,
  items,
  value,
  format,
  onChange,
  visible,
}: {
  label: string;
  items: T[];
  value: T;
  format: (v: T) => string;
  onChange: (v: T) => void;
  visible: boolean;
}) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const index = Math.max(0, items.indexOf(value));
  // buka: gulir supaya pilihan aktif di tengah kolom
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(
      () => ref.current?.scrollTo({ y: Math.max(0, (index - Math.floor(VISIBLE_ROWS / 2)) * ITEM_H), animated: false }),
      60
    );
    return () => clearTimeout(timer);
    // hanya saat dibuka; memilih tidak menggulir ulang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <View className="flex-1 gap-1.5">
      <Text className="text-center text-xs text-muted-foreground">{label}</Text>
      <ScrollView
        ref={ref}
        style={{ height: ITEM_H * VISIBLE_ROWS }}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        accessibilityLabel={label}>
        {items.map((item) => {
          const active = item === value;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(item)}
              style={{ height: ITEM_H }}
              className={cn(
                'mx-1 items-center justify-center rounded-lg',
                active ? 'bg-info-subtle' : 'active:bg-muted'
              )}>
              <Text
                className={cn('text-[15px]', active ? 'font-sans-semibold text-info' : 'text-foreground')}
                numberOfLines={1}>
                {format(item)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/**
 * Pilih tanggal lahir: kolom tanggal, bulan (nama bulan ikut bahasa), tahun. Tanggal di luar hari ini tidak bisa
 * dipilih (sama dengan aturan backend: 1900-01-01 .. hari ini). Hasil YYYY-MM-DD.
 */
export function BirthDateSheet({
  visible,
  value,
  onClose,
  onSelect,
}: {
  visible: boolean;
  value: string | null;
  onClose: () => void;
  onSelect: (ymd: string) => void;
}) {
  const now = new Date();
  const today = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  const initial = parseYmd(value) ?? { y: today.y - 20, m: 1, d: 1 };
  const [draft, setDraft] = useState(initial);
  const [openedFor, setOpenedFor] = useState<string | null>(null);

  // setiap kali dibuka: mulai dari nilai form saat ini
  const key = visible ? (value ?? 'empty') : null;
  if (key !== openedFor) {
    setOpenedFor(key);
    if (visible) setDraft(initial);
  }

  const years = range(1900, today.y).reverse();
  const maxMonth = draft.y === today.y ? today.m : 12;
  const months = range(1, maxMonth);
  const maxDay = Math.min(daysInMonth(draft.y, draft.m), draft.y === today.y && draft.m === today.m ? today.d : 31);
  const days = range(1, maxDay);

  // ganti tahun/bulan: tanggal & bulan dipotong ke batas yang masih valid
  const update = (next: { y: number; m: number; d: number }) => {
    const m = Math.min(next.m, next.y === today.y ? today.m : 12);
    const dMax = Math.min(daysInMonth(next.y, m), next.y === today.y && m === today.m ? today.d : 31);
    setDraft({ y: next.y, m, d: Math.min(next.d, dMax) });
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} accessibilityLabel={t('AccountDetails.dob')}>
      <SheetHandle />
      <View className="gap-4 px-4 pb-2">
        <Text className="px-2 font-sans-semibold text-base text-foreground" accessibilityRole="header">
          {t('AccountDetails.dob')}
        </Text>
        <View className="flex-row gap-1">
          <PickerColumn
            label={t('EditProfile.day')}
            items={days}
            value={draft.d}
            format={String}
            visible={visible}
            onChange={(d) => update({ ...draft, d })}
          />
          <View className="flex-[1.6]">
            <PickerColumn
              label={t('EditProfile.month')}
              items={months}
              value={draft.m}
              format={monthName}
              visible={visible}
              onChange={(m) => update({ ...draft, m })}
            />
          </View>
          <PickerColumn
            label={t('EditProfile.year')}
            items={years}
            value={draft.y}
            format={String}
            visible={visible}
            onChange={(y) => update({ ...draft, y })}
          />
        </View>
        <View className="flex-row gap-3">
          <Button label={t('EditProfile.cancel')} variant="outline" className="flex-1" onPress={onClose} />
          <Button
            label={t('EditProfile.choose')}
            variant="info"
            className="flex-1"
            onPress={() => onSelect(toYmd(draft.y, draft.m, draft.d))}
          />
        </View>
      </View>
    </BottomSheet>
  );
}
