import { usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';

// buka mengikuti BottomSheet (340ms, ease-out), tutup lebih cepat supaya terasa responsif
const CLOSE_MS = 230;

/**
 * Konfirmasi keluar dari halaman yang prosesnya belum selesai. Lanjutkan = tetap di halaman (data form utuh);
 * Keluar Halaman = tinggalkan halaman tanpa menyimpan apa pun. Ketuk latar gelap = sama dengan Lanjutkan.
 * Teks mengikuti bahasa aktif (i18n).
 */
export type ExitTexts = { title: string; body: string; continue: string; leave: string };

export function ExitConfirmationSheet({
  visible,
  onContinue,
  onLeave,
  onClosed,
  texts,
}: {
  visible: boolean;
  onContinue: () => void;
  onLeave: () => void;
  /** dipanggil setelah animasi tutup selesai */
  onClosed?: () => void;
  /** teks lain untuk dialog yang sama (mis. keluar dari layar masuk, keluar akun); bawaan = ExitConfirm.* */
  texts?: ExitTexts;
}) {
  const copy = texts ?? {
    title: t('ExitConfirm.title'),
    body: t('ExitConfirm.body'),
    continue: t('ExitConfirm.continue'),
    leave: t('ExitConfirm.leave'),
  };
  return (
    <BottomSheet
      visible={visible}
      onClose={onContinue}
      onClosed={onClosed}
      closeDuration={CLOSE_MS}
      accessibilityLabel={copy.title}>
      <View className="mb-1 mt-3 h-1 w-10 self-center rounded-full bg-input" accessible={false} />
      <View className="gap-6 px-6 pb-2 pt-4">
        <View className="gap-2">
          <Text variant="display" className="text-xl leading-7 tracking-normal" accessibilityRole="header">
            {copy.title}
          </Text>
          <Text className="text-sm leading-6 text-muted-foreground">{copy.body}</Text>
        </View>
        <View className="gap-3">
          <Pressable
            accessibilityRole="button"
            onPress={onContinue}
            className="min-h-12 items-center justify-center rounded-lg bg-info px-4 active:opacity-80">
            <Text className="font-sans-semibold text-base text-info-foreground">{copy.continue}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onLeave}
            className="min-h-12 items-center justify-center rounded-lg border border-info bg-background px-4 active:bg-info-subtle">
            <Text className="font-sans-semibold text-base text-info">{copy.leave}</Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}

/**
 * Pasang konfirmasi keluar pada layar: selama `active`, tombol back / gesture kembali ditahan dan sheet muncul.
 * "Keluar Halaman" menutup sheet dulu, lalu melanjutkan navigasi yang tadi ditahan.
 * Kembalikan `sheet` (render di layar), `allowLeave` (panggil sebelum navigasi yang memang diinginkan, mis.
 * setelah berhasil menyimpan), dan `confirmLeave(go)` untuk tombol X: selalu menampilkan sheet (apa pun `active`),
 * lalu menjalankan `go` hanya bila pengguna memilih keluar.
 */
export function useExitConfirmation(active: boolean) {
  const [visible, setVisible] = useState(false);
  const blocked = useRef<(() => void) | null>(null);
  const leaving = useRef(false);
  // navigasi dari confirmLeave sudah dikonfirmasi: jangan ditahan lagi oleh usePreventRemove
  const confirmed = useRef(false);
  const release = useRef<() => void>(() => {});

  const allowLeave = usePreventRemove(active, ({ repeat }) => {
    if (confirmed.current) {
      release.current();
      repeat();
      return;
    }
    blocked.current = repeat;
    leaving.current = false;
    setVisible(true);
  });
  useEffect(() => {
    release.current = allowLeave;
  }, [allowLeave]);

  const confirmLeave = useCallback((go: () => void) => {
    blocked.current = () => {
      confirmed.current = true;
      go();
      confirmed.current = false;
    };
    leaving.current = false;
    setVisible(true);
  }, []);

  const onContinue = useCallback(() => {
    leaving.current = false;
    setVisible(false);
  }, []);
  const onLeave = useCallback(() => {
    leaving.current = true;
    setVisible(false);
  }, []);
  // navigasi baru dijalankan setelah sheet selesai turun (tanpa kedip / sheet ikut terbawa)
  const onClosed = useCallback(() => {
    const repeat = blocked.current;
    blocked.current = null;
    if (leaving.current && repeat) {
      leaving.current = false;
      allowLeave();
      repeat();
    }
  }, [allowLeave]);

  const sheet = (
    <ExitConfirmationSheet visible={visible} onContinue={onContinue} onLeave={onLeave} onClosed={onClosed} />
  );
  return { sheet, allowLeave, confirmLeave };
}
