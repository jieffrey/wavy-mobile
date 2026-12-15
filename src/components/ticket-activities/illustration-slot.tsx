import { Image, type ImageSource } from 'expo-image';
import { View } from 'react-native';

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
