import { Pressable, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { openSocial, socialLinks, type SocialPlatform } from '@/lib/social-links';
import { colors } from '@/theme/tokens';

// "Follow us on:" di bawah menu akun: logo resmi Instagram, TikTok, dan X (monokrom), berderet rata tengah.
// Hanya platform yang URL-nya diisi di .env yang tampil; tanpa satu pun, seluruh bagian disembunyikan.
const SIZE = 26;
const NAMES: Record<SocialPlatform, string> = { instagram: 'Instagram', tiktok: 'TikTok', x: 'X' };

function Logo({ platform, color }: { platform: SocialPlatform; color: string }) {
  if (platform === 'instagram') {
    return (
      <Svg width={SIZE} height={SIZE} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Rect x={2} y={2} width={20} height={20} rx={5.5} />
        <Circle cx={12} cy={12} r={4.2} />
        <Circle cx={17.6} cy={6.4} r={0.6} fill={color} />
      </Svg>
    );
  }
  if (platform === 'tiktok') {
    return (
      <Svg width={SIZE} height={SIZE} viewBox="0 0 24 24" fill={color}>
        <Path d="M16.6 5.82a4.28 4.28 0 0 1-3.14-1.4v9.53a5.24 5.24 0 1 1-4.53-5.19v2.4a2.84 2.84 0 1 0 1.98 2.7V2h2.55a4.28 4.28 0 0 0 4.28 4.28v2.4a6.6 6.6 0 0 1-1.14-.1z" />
      </Svg>
    );
  }
  return (
    <Svg width={SIZE - 3} height={SIZE - 3} viewBox="0 0 24 24" fill={color}>
      <Path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </Svg>
  );
}

export function FollowUs() {
  const links = socialLinks();
  if (links.length === 0) return null;
  return (
    <View className="items-center gap-4 px-4 pt-8">
      <Text className="text-sm text-foreground">{t('Account.followUs')}</Text>
      <View className="flex-row items-center justify-center gap-7">
        {links.map(({ platform, url }) => (
          <Pressable
            key={platform}
            accessibilityRole="link"
            accessibilityLabel={NAMES[platform]}
            onPress={() => openSocial(url)}
            hitSlop={8}
            className="h-9 w-9 items-center justify-center active:opacity-60">
            <Logo platform={platform} color={colors.foreground} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
