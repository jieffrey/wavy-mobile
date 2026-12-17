import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';
import { ChevronRight, FileText, KeyRound, Languages, LogOut, ShieldUser, Smartphone, UserPen } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { AccountBanner, ProfileAvatar } from '@/components/account/account-parts';
import { WavyLogo } from '@/components/brand/wavy-logo';
import { AccountRow } from '@/components/profile/account-links';
import { LanguageSheet } from '@/components/profile/language-sheet';
import { StaffBanner } from '@/components/staff/staff-banner';
import { ExitConfirmationSheet } from '@/components/ui/exit-confirmation-sheet';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { pendingScanCount } from '@/lib/staff/logout-guard';
import { useStaffSession } from '@/store/staff-session';
import { colors } from '@/theme/tokens';

const APP_VERSION = Constants.expoConfig?.version ?? '';
// layar di grup staff; typed routes belum mengenal rute baru sebelum Expo dijalankan ulang
const go = (path: string) => router.push(path as Href);

/**
 * Akun petugas, tampilan sama dengan Akun pelanggan: judul, banner karakter Wavy, kartu profil (inisial, nama,
 * penyelenggara) yang membuka Ubah Profil, menu Ubah Kata Sandi & Bahasa, halaman info, versi, lalu Keluar dengan
 * sheet konfirmasi (keluar menghapus data tiket di HP; scan yang belum tersinkron ikut hilang).
 */
export default function StaffAccountScreen() {
  const session = useStaffSession();
  const staff = session.staff;
  const [languageOpen, setLanguageOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [pending, setPending] = useState(0);
  const leaving = useRef(false);
  const name = staff?.name?.trim() || staff?.email || '';

  function askLogout() {
    setPending(0);
    setLogoutOpen(true);
    // muat jumlah scan belum terkirim di latar belakang — jangan menahan sheet (db bisa lambat/hang di web)
    void pendingScanCount()
      .then(setPending)
      .catch(() => {});
  }

  return (
    <Screen>
      <View className="px-4 pb-3 pt-2">
        <Text variant="display" className="text-[22px] tracking-normal" accessibilityRole="header">
          {t('Staff.account.title')}
        </Text>
      </View>
      <StaffBanner />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <AccountBanner />

        {/* kartu profil seperti Akun pelanggan: menumpuk di bawah banner, nama besar huruf kapital */}
        <View className="z-10 -mt-12 px-4 pb-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${name}, ${t('Staff.account.editProfile')}`}
            onPress={() => go('/staff/profile')}
            className="flex-row items-center gap-4 rounded-lg border border-border bg-background px-5 py-5 active:bg-muted"
            style={{
              shadowColor: colors.foreground,
              shadowOpacity: 0.06,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 3 },
              elevation: 2,
            }}>
            <ProfileAvatar name={name} size={60} />
            <View className="flex-1 gap-1">
              <Text className="font-sans-semibold text-[19px] uppercase leading-[25px] tracking-wide text-foreground" numberOfLines={2}>
                {name}
              </Text>
              <Text className="text-[14px] leading-5 tracking-wide text-muted-foreground" numberOfLines={1}>
                {staff?.organizer.name ? `${t('Staff.account.role')} · ${staff.organizer.name}` : t('Staff.account.role')}
              </Text>
            </View>
            <ChevronRight color={colors.foreground} size={24} strokeWidth={1.8} />
          </Pressable>
        </View>

        <AccountRow icon={UserPen} label={t('Staff.account.editProfile')} onPress={() => go('/staff/profile')} />
        <AccountRow icon={KeyRound} label={t('Staff.account.passwordTitle')} onPress={() => go('/staff/password')} />
        <AccountRow icon={Languages} label={t('Staff.account.language')} onPress={() => setLanguageOpen(true)} divider={false} />

        <View className="h-2 bg-muted" />

        <AccountRow iconNode={<WavyLogo size={24} color={colors.info} />} label={t('Account.about')} onPress={() => go('/staff/about')} />
        <AccountRow icon={FileText} label={t('Account.terms')} onPress={() => go('/staff/terms')} />
        <AccountRow icon={ShieldUser} label={t('Account.privacy')} onPress={() => go('/staff/privacy')} />
        <View
          accessible
          accessibilityLabel={`${t('AccountPage.version')} ${APP_VERSION}`}
          className="h-16 flex-row items-center gap-4 px-4">
          <Smartphone color={colors.info} size={24} strokeWidth={1.7} />
          <Text className="flex-1 font-sans-medium text-[15px] leading-5 text-foreground" numberOfLines={1}>
            {t('AccountPage.version')}
          </Text>
          {APP_VERSION ? (
            <View className="rounded-full bg-info-subtle px-3 py-1">
              <Text className="font-sans-semibold text-xs text-info">v{APP_VERSION}</Text>
            </View>
          ) : null}
        </View>

        <View className="h-2 bg-muted" />

        <Pressable accessibilityRole="button" onPress={askLogout} className="h-16 flex-row items-center gap-4 px-4 active:bg-muted">
          <LogOut color={colors.destructive} size={24} strokeWidth={1.7} />
          <Text className="flex-1 font-sans-medium text-[15px] leading-5 text-destructive">{t('Staff.account.logout')}</Text>
        </Pressable>
      </ScrollView>

      <LanguageSheet visible={languageOpen} onClose={() => setLanguageOpen(false)} returnTo="/staff/account" />
      <ExitConfirmationSheet
        visible={logoutOpen}
        texts={{
          title: t('Staff.account.logoutTitle'),
          body: pending > 0 ? t('Staff.account.logoutPending', { n: pending }) : t('Staff.account.logoutText'),
          continue: t('Staff.account.stay'),
          leave: t('Staff.account.logout'),
        }}
        onContinue={() => setLogoutOpen(false)}
        onLeave={() => {
          leaving.current = true;
          setLogoutOpen(false);
        }}
        onClosed={() => {
          if (!leaving.current) return;
          leaving.current = false;
          void session.signOut();
        }}
      />
    </Screen>
  );
}
