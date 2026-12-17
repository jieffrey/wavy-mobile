import { Image } from 'expo-image';
import { useWindowDimensions, View } from 'react-native';

// Ilustrasi banner akun tamu (assets/images/account/account-wavy-no-login.png, 1536 x 1024). File gambar tidak diubah:
// bingkai memuat seluruh adegan kubah (tidak ada bagian yang terpotong) dengan bentuk mengikuti kubah: sudut atas
// membulat besar, sudut bawah kecil, sehingga tepi gelap di sekeliling ilustrasi tidak tampil di latar putih.
const SOURCE = require('../../../assets/images/account/account-wavy-no-login.png') as number;
const IMG_W = 1536;
const IMG_H = 1024;
const CROP = { x: 205, y: 160, w: 1130, h: 700 };

export function AccountIllustration() {
  const { width: screen } = useWindowDimensions();
  const width = Math.round(Math.min(210, Math.max(140, screen * 0.43)));
  const s = width / CROP.w;
  const height = Math.round(CROP.h * s);
  const top = Math.round(height * 0.42);
  const bottom = Math.round(width * 0.1);
  return (
    <View
      accessible={false}
      style={{
        width,
        height,
        borderTopLeftRadius: top,
        borderTopRightRadius: top,
        borderBottomLeftRadius: bottom,
        borderBottomRightRadius: bottom,
        overflow: 'hidden',
      }}>
      <Image
        source={SOURCE}
        contentFit="fill"
        style={{ position: 'absolute', width: IMG_W * s, height: IMG_H * s, left: -CROP.x * s, top: -CROP.y * s }}
      />
    </View>
  );
}
