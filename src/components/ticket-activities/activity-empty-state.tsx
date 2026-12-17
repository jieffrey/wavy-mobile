import { Image, type ImageSource } from 'expo-image';
import { useWindowDimensions, View } from 'react-native';

import { Text } from '@/components/ui/text';

// Ukuran area ilustrasi maskot empty state (sama di semua tab Aktivitas Tiket). Gambar tampil utuh (contain) di
// dalam area ini, jadi judul selalu di posisi yang sama walau rasio tiap gambar berbeda.
export const ILLUSTRATION_W = 180;
export const ILLUSTRATION_H = 150;
const ART_MAX_W = 300;
const ART_H = 200;

/** Ilustrasi maskot tiap tab (assets/images/account, tepi transparan sudah dipotong). */
export const ACTIVITY_ART = {
  purchases: require('../../../assets/images/account/ticket-activities-purchases.png') as number,
  transfers: require('../../../assets/images/account/ticket-activities-transfer.png') as number,
  reservationsRefunds: require('../../../assets/images/account/ticket-activities-reservation-refunds.png') as number,
};

/**
 * Empty state Aktivitas Tiket: ilustrasi, judul tebal hitam, deskripsi abu; dipusatkan di ruang yang tersedia.
 * `illustration` kosong = placeholder bersih berukuran sama (maskot asli menyusul, tinggal isi source).
 */
export function ActivityEmptyState({
  title,
  description,
  illustration,
}: {
  title: string;
  description: string;
  illustration?: ImageSource | number;
}) {
  const { width: screen } = useWindowDimensions();
  const artW = Math.min(ART_MAX_W, screen - 64);
  return (
    <View className="flex-1 items-center justify-center px-8 py-10">
      {illustration ? (
        <Image
          source={illustration}
          contentFit="contain"
          style={{ width: artW, height: ART_H }}
          accessible={false}
        />
      ) : (
        <View
          accessible={false}
          className="rounded-3xl bg-info-subtle"
          style={{ width: ILLUSTRATION_W, height: ILLUSTRATION_H }}
        />
      )}
      <Text className="mt-6 text-center font-sans-bold text-base leading-6 text-foreground" accessibilityRole="header">
        {title}
      </Text>
      <Text className="mt-2 max-w-[320px] text-center text-sm leading-5 text-muted-foreground">{description}</Text>
    </View>
  );
}
