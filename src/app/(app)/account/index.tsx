import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccountBanner, AccountCard, InfoRow, ProfileAvatar, SectionTitle } from '@/components/account/account-parts';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { t, type MessageKey } from '@/i18n';
import { formatBirthDate, formatPhone } from '@/lib/profile';
import { useProfile } from '@/store/profile';
import { colors } from '@/theme/tokens';

/**
 * Detail Akun: header (kembali + judul) berbayang tipis yang tetap di atas saat konten digulir, kartu Informasi
 * Pribadi (banner Wavy, nama + foto, jenis kelamin, tanggal lahir), kartu Kontak (email, telepon), tombol Edit.
 * Semua nilai dari GET /me akun yang login.
 */
export default function AccountDetailsScreen() {
  const insets = useSafeAreaInsets();
  const { profile, error, loading, refreshing, refresh, reload } = useProfile();
  const notSet = t('AccountDetails.notSet');

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView
        edges={['top']}
        className="z-10 bg-background"
        style={{
          shadowColor: colors.foreground,
          shadowOpacity: 0.08,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 2 },
          elevation: 3,
        }}>
        <View className="h-14 flex-row items-center gap-1 px-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Common.back')}
            hitSlop={8}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
            className="h-11 w-11 items-center justify-center rounded-full active:bg-muted">
            <ChevronLeft color={colors.foreground} size={24} />
          </Pressable>
          <Text
            variant="display"
            className="flex-1 text-lg tracking-normal"
            numberOfLines={1}
            accessibilityRole="header">
            {t('AccountDetails.title')}
          </Text>
        </View>
      </SafeAreaView>

      {loading && !profile ? (
        <LoadingState className="flex-1" />
      ) : !profile ? (
        <ErrorState error={error} onRetry={reload} className="flex-1" />
      ) : (
        <ScrollView
          contentContainerClassName="gap-4 px-4 pt-5"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.info}
              colors={[colors.info]}
            />
          }>
          <SectionTitle>{t('AccountDetails.personal')}</SectionTitle>
          <AccountCard>
            <AccountBanner />
            <InfoRow
              label={t('AccountDetails.fullName')}
              value={profile.name?.trim() || notSet}
              right={<ProfileAvatar uri={profile.avatar_url} name={profile.name} size={44} />}
            />
            <InfoRow
              label={t('AccountDetails.gender')}
              value={profile.gender ? t(`Gender.${profile.gender}` as MessageKey) : notSet}
            />
            <InfoRow label={t('AccountDetails.dob')} value={formatBirthDate(profile.birth_date) ?? notSet} last />
          </AccountCard>

          <View className="pt-2">
            <SectionTitle>{t('AccountDetails.contact')}</SectionTitle>
          </View>
          <AccountCard>
            <InfoRow label={t('AccountDetails.email')} value={profile.email} />
            <InfoRow label={t('AccountDetails.phone')} value={formatPhone(profile.phone) ?? notSet} last />
          </AccountCard>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/account/edit')}
            className="mt-2 min-h-12 items-center justify-center rounded-lg border border-info bg-background active:bg-info-subtle">
            <Text className="font-sans-semibold text-sm text-info">{t('AccountDetails.edit')}</Text>
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}
