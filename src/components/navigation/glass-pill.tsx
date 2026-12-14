import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { colors, overlay } from '@/theme/tokens';

/**
 * Wadah pil glassmorphism untuk navigasi bawah (seperti LOKET X): konten di belakangnya diblur,
 * dilapisi putih tembus pandang dengan tepi putih tipis dan bayangan lembut.
 */
export function GlassPill({ children }: { children: ReactNode }) {
  return (
    <View
      className="overflow-hidden rounded-full"
      style={{
        borderWidth: 1,
        borderColor: overlay['glass-border'],
        shadowColor: colors.foreground,
        shadowOpacity: 0.12,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 6 },
        elevation: 8,
      }}>
      <BlurView intensity={40} tint="light" experimentalBlurMethod="dimezisBlurView" style={{ backgroundColor: overlay.glass }}>
        <View className="flex-row items-center gap-3 px-3 py-2">{children}</View>
      </BlurView>
    </View>
  );
}
