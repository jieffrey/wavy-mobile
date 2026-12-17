import { Image } from 'expo-image';
import { useWindowDimensions, View } from 'react-native';

// Ilustrasi banner akun tamu (assets/images/account/account-wavy-no-login.png, 1536 x 1024, latar transparan).
// Bingkai dipotong pas ke batas isi gambar (tepi transparan dibuang) supaya ilustrasi tampil sebesar mungkin
// di kolom kanan tanpa ada bagian yang terpotong.
const SOURCE = require('../../../assets/images/account/account-wavy-no-login.png') as number;
const IMG_W = 1536;
const IMG_H = 1024;
const CROP = { x: 34, y: 26, w: 1492, h: 938 };

export function AccountIllustration() {
  const { width: screen } = useWindowDimensions();
  const width = Math.round(Math.min(210, Math.max(140, screen * 0.43)));
  const s = width / CROP.w;
  const height = Math.round(CROP.h * s);
  return (
    <View accessible={false} style={{ width, height, overflow: 'hidden' }}>
      <Image
        source={SOURCE}
        contentFit="fill"
        style={{ position: 'absolute', width: IMG_W * s, height: IMG_H * s, left: -CROP.x * s, top: -CROP.y * s }}
      />
    </View>
  );
}
