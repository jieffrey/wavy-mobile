import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';

import { colors } from '@/theme/tokens';

/**
 * Latar solid di belakang keyboard. Keyboard iOS tembus pandang, jadi di layar yang latarnya gambar/gradasi
 * (mis. layar masuk) gambar itu ikut terlihat di balik tombol-tombol keyboard. Lapisan ini setinggi keyboard
 * dan berwarna latar app, sehingga keyboard tampil seperti di app lain (warna bawaan HP).
 * Taruh di atas gambar latar, di bawah konten.
 */
export function KeyboardBackdrop() {
  const keyboard = useAnimatedKeyboard();
  const style = useAnimatedStyle(() => ({ height: keyboard.height.value }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: colors.background }, style]}
    />
  );
}
