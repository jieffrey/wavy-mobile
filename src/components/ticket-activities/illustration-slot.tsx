import { Image, type ImageSource } from 'expo-image';
import { View } from 'react-native';

// Ilustrasi maskot empty state Aktivitas Tiket (assets/images/account, tepi transparan sudah dipotong).
export const ACTIVITY_ART = {
  purchases: require('../../../assets/images/account/ticket-activities-purchases.png') as number,
  transfers: require('../../../assets/images/account/ticket-activities-transfer.png') as number,
  reservationsRefunds: require('../../../assets/images/account/ticket-activities-reservation-refunds.png') as number,
};

/**
 * Tempat ilustrasi empty state dengan ukuran tetap. `source` kosong = ruang kosong berukuran sama (aset maskot
 * belum ada), jadi tata letak tidak bergeser saat gambar ditambahkan. Gambar ditampilkan utuh (contain).
 */
export function IllustrationSlot({
  source,
  width,
  height,
}: {
  source?: ImageSource | number | null;
  width: number;
  height: number;
}) {
  if (!source) return <View style={{ width, height }} accessible={false} />;
  return <Image source={source} contentFit="contain" style={{ width, height }} accessible={false} />;
}
