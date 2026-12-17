import Constants from 'expo-constants';
import { router } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import * as Linking from 'expo-linking';
import {
  ChevronRight,
  FileText,
  Languages,
  LogOut,
  MessageCircleQuestion,
  ShieldUser,
  Star,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { AccountBanner, ProfileAvatar } from '@/components/account/account-parts';
import { WavyLogo } from '@/components/brand/wavy-logo';
import { TAB_BAR_SPACE } from '@/components/navigation/floating-tab-bar';
import { AccountIllustration } from '@/components/profile/account-illustration';
import { AccountInfoLinks, AccountPreferences, AccountRow } from '@/components/profile/account-links';
import { FollowUs } from '@/components/profile/follow-us';
import { LanguageSheet } from '@/components/profile/language-sheet';
import { ExitConfirmationSheet } from '@/components/ui/exit-confirmation-sheet';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { openWebPage, webPageUrl } from '@/lib/web-links';
import { clearProfile, useProfile } from '@/store/profile';
import { useSession } from '@/store/session';
import { colors } from '@/theme/tokens';

// versi app dari konfigurasi Expo (app.config.js expo.version)
const APP_VERSION = Constants.expoConfig?.version ?? '';

/**
 * Akun tamu: banner ajakan masuk (teks & tombol kiri, ilustrasi kanan), daftar menu (bahasa, bantuan, halaman
 * info) dengan garis tipis, lalu "Follow us on:" berisi media sosial resmi.
 */
function GuestAccount() {
  return (
    <Screen>
      <View className="border-b border-border px-4 pb-3 pt-2">
        <Text variant="display" className="text-lg tracking-normal" accessibilityRole="header">
          {t('Account.title')}
        </Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + 16 }}>
        <View className="flex-row items-center gap-3 border-b-8 border-muted px-4 py-6">
          <View className="flex-1 gap-4">
            <Text className="font-sans-semibold text-lg leading-6 text-foreground">{t('Account.promo')}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/login')}
              className="min-h-11 max-w-full self-start justify-center rounded-lg bg-info px-4 active:opacity-80">
              {/* HP sempit (360): label mengecil sedikit daripada tombol keluar dari kolom teks */}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                className="font-sans-semibold text-sm text-info-foreground">
                {t('Account.loginCta')}
              </Text>
            </Pressable>
          </View>
          <AccountIllustration />
        </View>
        <AccountPreferences />
        <AccountInfoLinks />
        <FollowUs />
        <View className="items-center px-4 pt-6">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/staff-login')}
            hitSlop={6}
            className="active:opacity-70">
            <Text className="text-xs text-muted-foreground underline">{t('Account.staffLogin')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}

export default function ProfileScreen() {
  const signedIn = useSession().status === 'signed-in';
  return signedIn ? <SignedInAccount /> : <GuestAccount />;
}

/** Beri Rating: dialog ulasan bawaan toko aplikasi; tanpa toko (mis. build development) = halaman toko / info. */
async function giveRating() {
  try {
    if (await StoreReview.isAvailableAsync()) {
      await StoreReview.requestReview();
      return;
    }
    const url = StoreReview.storeUrl();
    if (url) {
      await Linking.openURL(url);
      return;
    }
  } catch {
    // jatuh ke info di bawah
  }
  Alert.alert(t('AccountPage.ratingSoonTitle'), t('AccountPage.ratingSoonBody'), [{ text: t('AccountPage.ratingOk') }]);
}

/**
 * Akun (sudah login): judul, banner karakter Wavy, kartu profil (foto, nama lengkap, "Lihat Profil") yang membuka
 * Detail Akun, lalu menu Bahasa & Pusat Bantuan, pemisah abu muda, Tentang WAVY, Syarat dan Ketentuan,
 * Kebijakan Privasi, dan Beri Rating (dengan versi app). Data profil dari GET /me (store profil bersama).
 */
function SignedInAccount() {
  const { customer, signOut } = useSession();
  const { profile, refreshing, refresh } = useProfile();
  const [languageOpen, setLanguageOpen] = useState(false);
  // konfirmasi keluar akun memakai sheet yang sama dengan "tinggalkan halaman" di Edit Akun
  const [logoutOpen, setLogoutOpen] = useState(false);
  const loggingOut = useRef(false);
  const name = profile?.name?.trim() || customer?.name?.trim() || customer?.email || '';

  return (
    <Screen>
      <View className="px-4 pb-3 pt-2">
        <Text variant="display" className="text-[22px] tracking-normal" accessibilityRole="header">
          {t('Account.title')}
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.info} colors={[colors.info]} />
        }>
        <AccountBanner />

        {/* kartu profil ala LOKET X: menumpuk di bawah banner, nama besar huruf kapital (maks 2 baris) */}
        <View className="z-10 -mt-12 px-4 pb-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${name}, ${t('AccountPage.openProfile')}`}
            onPress={() => router.push('/account')}
            className="flex-row items-center gap-4 rounded-lg border border-border bg-background px-5 py-5 active:bg-muted"
            style={{
              shadowColor: colors.foreground,
              shadowOpacity: 0.06,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 3 },
              elevation: 2,
            }}>
            <ProfileAvatar uri={profile?.avatar_url} name={name} size={60} />
            <View className="flex-1 gap-1.5">
              <Text className="font-sans-semibold text-[19px] uppercase leading-[25px] tracking-wide text-foreground" numberOfLines={2}>
                {name}
              </Text>
              <Text className="text-[14px] leading-5 tracking-wide text-muted-foreground">{t('AccountPage.seeProfile')}</Text>
            </View>
            <ChevronRight color={colors.foreground} size={24} strokeWidth={1.8} />
          </Pressable>
        </View>

        <AccountRow icon={Languages} label={t('AccountPage.language')} onPress={() => setLanguageOpen(true)} />
        <AccountRow
          icon={MessageCircleQuestion}
          label={t('Account.help')}
          onPress={() => router.push('/help')}
          divider={false}
        />

        <View className="h-2 bg-muted" />

        {webPageUrl('/about') ? (
          <AccountRow
            iconNode={<WavyLogo size={24} color={colors.info} />}
            label={t('Account.about')}
            onPress={() => openWebPage('/about')}
          />
        ) : null}
        <AccountRow icon={FileText} label={t('Account.terms')} onPress={() => router.push('/terms')} />
        {webPageUrl('/privacy') ? (
          <AccountRow icon={ShieldUser} label={t('Account.privacy')} onPress={() => openWebPage('/privacy')} />
        ) : null}
        <AccountRow
          icon={Star}
          label={t('AccountPage.rating')}
          detail={APP_VERSION ? `v${APP_VERSION}` : undefined}
          onPress={giveRating}
          divider={false}
        />

        <View className="h-2 bg-muted" />

        <Pressable
          accessibilityRole="button"
          onPress={() => setLogoutOpen(true)}
          className="h-16 flex-row items-center gap-4 px-4 active:bg-muted">
          <LogOut color={colors.destructive} size={24} strokeWidth={1.7} />
          <Text className="flex-1 font-sans-medium text-[15px] leading-5 text-destructive">
            {t('AccountPage.logout')}
          </Text>
        </Pressable>
      </ScrollView>
      <LanguageSheet visible={languageOpen} onClose={() => setLanguageOpen(false)} returnTo="/profile" />
      <ExitConfirmationSheet
        visible={logoutOpen}
        texts={{
          title: t('Profile.logoutConfirm.title'),
          body: t('Profile.logoutConfirm.body'),
          continue: t('Profile.logoutConfirm.cancel'),
          leave: t('Profile.logoutConfirm.confirm'),
        }}
        onContinue={() => setLogoutOpen(false)}
        onLeave={() => {
          loggingOut.current = true;
          setLogoutOpen(false);
        }}
        onClosed={() => {
          // keluar setelah sheet selesai turun supaya layar tidak berganti di tengah animasi
          if (!loggingOut.current) return;
          loggingOut.current = false;
          clearProfile();
          signOut();
        }}
      />
    </Screen>
  );
}
