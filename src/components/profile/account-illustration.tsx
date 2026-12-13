import { Image } from 'expo-image';
import { useWindowDimensions, View } from 'react-native';

// Ilustrasi banner akun tamu (assets/images/account/account-wavy.png, 1536 x 1024). File gambar tidak diubah:
// bingkai menampilkan bagian tengah (adegan kubah) saja, supaya tepi gelap di sekeliling ilustrasi tidak tampil
// sebagai kotak hitam di atas latar putih.
const SOURCE = require('../../../assets/images/account/account-wavy.png') as number;
const IMG_W = 1536;
const IMG_H = 1024;
const CROP = { x: 260, y: 230, w: 1030, h: 620 };

export function AccountIllustration() {
  const { width: screen } = useWindowDimensions();
  const width = Math.round(Math.min(168, Math.max(120, screen * 0.38)));
  const s = width / CROP.w;
  return (
    <View
      accessible={false}
      style={{ width, height: Math.round(CROP.h * s), borderRadius: Math.round(width * 0.17), overflow: 'hidden' }}>
      <Image
        source={SOURCE}
        contentFit="fill"
        style={{ position: 'absolute', width: IMG_W * s, height: IMG_H * s, left: -CROP.x * s, top: -CROP.y * s }}
      />
    </View>
  );
}
