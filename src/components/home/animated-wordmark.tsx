import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { WavyLogo, WavyLogoAnimated } from '@/components/brand/wavy-logo';
import { Text } from '@/components/ui/text';
import { colors } from '@/theme/tokens';

// Logo Beranda seperti video referensi: ikon "digambar" dulu di tengah header, lalu bergeser ke kanan
// sementara tulisan "Wavy" muncul huruf demi huruf di kirinya. Hasil akhir: [Wavy][ikon], rata tengah.

const WORD = 'Wavy';
const ICON = 36;
const GAP = 6;
const TEXT_SIZE = 30;
const SLIDE_MS = 420;
const LETTER_MS = 90;

export function AnimatedWordmark({ textColor, iconColor }: { textColor: string; iconColor: string }) {
  const reduceMotion = useReducedMotion();
  const [drawn, setDrawn] = useState(reduceMotion);
  const [textWidth, setTextWidth] = useState(0);
  const slide = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (drawn && textWidth > 0) {
      slide.value = withTiming(1, { duration: SLIDE_MS, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System });
    }
  }, [drawn, textWidth, slide]);

  // sebelum bergeser, ikon tepat di tengah: seluruh baris digeser ke kiri sejauh (lebar teks + jarak) / 2
  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -((textWidth + GAP) / 2) * (1 - slide.value) }],
  }));

  return (
    <Animated.View
      style={rowStyle}
      className="flex-row items-center"
      accessible
      accessibilityRole="header"
      accessibilityLabel="Wavy">
      <View className="flex-row" style={{ marginRight: GAP }} onLayout={(e) => setTextWidth(e.nativeEvent.layout.width)}>
        {WORD.split('').map((ch, i) => (
          <Letter key={i} char={ch} index={i} show={drawn && textWidth > 0} color={textColor} instant={reduceMotion} />
        ))}
      </View>
      <View style={{ width: ICON, height: ICON }}>
        {drawn ? (
          <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(180)}>
            <WavyLogo size={ICON} color={iconColor} />
          </Animated.View>
        ) : (
          <WavyLogoAnimated size={ICON} color={iconColor} drawDuration={0.8} onDrawn={() => setDrawn(true)} />
        )}
      </View>
    </Animated.View>
  );
}

function Letter({ char, index, show, color, instant }: { char: string; index: number; show: boolean; color: string; instant: boolean }) {
  const p = useSharedValue(instant ? 1 : 0);
  useEffect(() => {
    if (show && !instant) {
      p.value = withDelay(SLIDE_MS * 0.35 + index * LETTER_MS, withTiming(1, { duration: 260, reduceMotion: ReduceMotion.System }));
    }
  }, [show, instant, index, p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateX: (1 - p.value) * -6 }] }));
  return (
    <Animated.View style={style}>
      <Text
        variant="display"
        style={{
          color,
          fontSize: TEXT_SIZE,
          lineHeight: TEXT_SIZE + 6,
          textShadowColor: `${colors.stage}40`,
          textShadowOffset: { width: 0, height: 1 },
          textShadowRadius: 6,
        }}>
        {char}
      </Text>
    </Animated.View>
  );
}
