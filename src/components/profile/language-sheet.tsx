import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Text } from '@/components/ui/text';
import { LOCALES, t, type Locale } from '@/i18n';
import { cn } from '@/lib/cn';
import { useLocale } from '@/store/locale';

const FLAGS: Record<Locale, string> = { id: '🇮🇩', en: '🇬🇧' };
// jeda singkat supaya radio yang baru terpilih sempat terlihat sebelum sheet turun
const CLOSE_DELAY = 150;

function Radio({ checked }: { checked: boolean }) {
  return (
    <View
      className={cn('h-6 w-6 items-center justify-center rounded-full border-2', checked ? 'border-info' : 'border-input')}>
      {checked ? <View className="h-3 w-3 rounded-full bg-info" /> : null}
    </View>
  );
}

/**
 * Pilih bahasa lewat bottom sheet (bendera, nama bahasa, radio). Pilihan langsung berpindah, sheet tertutup,
 * lalu bahasa diterapkan & disimpan lewat store locale setelah animasi tutup selesai (store me-mount ulang
 * navigator lalu membuka `returnTo` lagi).
 */
export function LanguageSheet({ visible, onClose, returnTo }: { visible: boolean; onClose: () => void; returnTo: string }) {
  const { locale, changeLocale } = useLocale();
  // pilihan sementara selama sheet terbuka; null = ikuti bahasa aktif
  const [choice, setChoice] = useState<Locale | null>(null);
  const selected = choice ?? locale;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function choose(next: Locale) {
    if (timer.current) return; // sudah memilih, sheet sedang menutup
    setChoice(next);
    timer.current = setTimeout(() => {
      timer.current = null;
      onClose();
    }, CLOSE_DELAY);
  }

  // dipanggil setelah animasi tutup selesai
  const applyChoice = useCallback(() => {
    setChoice(null);
    if (choice && choice !== locale) changeLocale(choice, returnTo);
  }, [choice, locale, changeLocale, returnTo]);

  return (
    <BottomSheet visible={visible} onClose={onClose} onClosed={applyChoice} accessibilityLabel={t('Menu.chooseLanguage')}>
      <View className="px-2 pt-4" accessibilityRole="radiogroup" accessibilityLabel={t('Locale.label')}>
        {LOCALES.map((l) => {
          const checked = l === selected;
          return (
            <Pressable
              key={l}
              accessibilityRole="radio"
              accessibilityState={{ checked }}
              accessibilityLabel={t(`Locale.name.${l}`)}
              onPress={() => choose(l)}
              className="min-h-16 flex-row items-center gap-4 rounded-2xl px-4 py-3 active:bg-muted">
              <Text className="text-[26px] leading-[32px]" accessible={false}>
                {FLAGS[l]}
              </Text>
              <Text className="flex-1 font-sans-medium text-[18px] leading-6 text-foreground">{t(`Locale.name.${l}`)}</Text>
              <Radio checked={checked} />
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}
