import Svg, { Path } from 'react-native-svg';

/** Ikon menu tiga garis (pendek, panjang, pendek), rata kiri. */
export function MenuIcon({ size = 24, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M5 7h8m-8 5h14M5 17h8" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
