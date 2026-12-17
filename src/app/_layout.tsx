import '@/global.css';
import '@/components/ui/interop';

import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from '@expo-google-fonts/poppins';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider, router, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AnimatedSplash } from '@/components/brand/animated-splash';
import { Onboarding } from '@/components/onboarding/onboarding';
import { LocaleProvider, useLocale } from '@/store/locale';
import { OnboardingProvider, useOnboarding } from '@/store/onboarding';
import { useProfile } from '@/store/profile';
import { SessionProvider, useSession } from '@/store/session';
import { StaffSessionProvider, useStaffSession } from '@/store/staff-session';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

// beranda mode staff (staff/(tabs)/index); generator typed routes hanya mengenal bentuk /staff/index
const STAFF_HOME = '/staff' as Href;

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.background,
    text: colors.foreground,
    border: colors.border,
    notification: colors.primary,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    // Poppins = font web (wavy-next lib/fonts.ts: --font-display/--font-sans/--font-mono semuanya Poppins)
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider value={navTheme}>
          <LocaleProvider>
            <SessionProvider>
              <StaffSessionProvider>
                <OnboardingProvider>
                  <StatusBar style="dark" />
                  {/* Font gagal dimuat = pakai font sistem, jangan blokir app. */}
                  {fontsLoaded || fontError ? <RootNavigator /> : null}
                </OnboardingProvider>
              </StaffSessionProvider>
            </SessionProvider>
          </LocaleProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { status, customer } = useSession();
  // status Lengkapi Profil selalu disegarkan dari GET /me (server) saat app dibuka dengan sesi tersimpan
  useProfile();
  const staffSession = useStaffSession();
  const onboarding = useOnboarding();
  const { ready: localeReady, locale, returnTo, clearReturnTo } = useLocale();
  const [splashDone, setSplashDone] = useState(false);
  const finishSplash = useCallback(() => setSplashDone(true), []);
  const { finish: finishOnboarding } = onboarding;
  const startAuth = useCallback(() => {
    finishOnboarding();
    router.push('/login');
  }, [finishOnboarding]);

  // Navigator di-mount ulang (key = locale) setelah bahasa diganti; buka lagi layar asal (Profil).
  useEffect(() => {
    if (!returnTo) return;
    const timer = setTimeout(() => {
      router.navigate(returnTo as never);
      clearReturnTo();
    }, 0);
    return () => clearTimeout(timer);
  }, [locale, returnTo, clearReturnTo]);

  // Splash native tetap tampil sampai sesi, bahasa & flag onboarding terbaca; AnimatedSplash yang menyembunyikannya.
  if (status === 'loading' || staffSession.status === 'loading' || !onboarding.ready || !localeReady) return null;

  const signedIn = status === 'signed-in';
  // Mode petugas gate (PLAN-v3 §6): sesi staff terpisah; selama aktif, layar pelanggan tidak bisa dibuka.
  const staffSignedIn = staffSession.status === 'signed-in';
  // Akun baru / data wajib belum lengkap (profile_complete false dari server): hanya Lengkapi Profil yang
  // terbuka; semua layar app (termasuk deep link) dialihkan ke sana sampai POST /me/complete-profile berhasil.
  const needsProfile = signedIn && !staffSignedIn && customer?.profile_complete === false;

  // App customer terbuka juga untuk tamu (belum login): Beranda, Kalender, detail konser. Layar yang butuh
  // akun dijaga di (app)/_layout. Onboarding "Skip" cukup menutup overlay (tamu langsung di Beranda);
  // "Sign Up" / "Log In" menutup overlay lalu membuka /login.
  return (
    <>
      <Stack key={locale} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected
          guard={!staffSignedIn && !needsProfile}
          redirectTo={staffSignedIn ? STAFF_HOME : '/complete-profile'}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        {/* selesai (setelah "Mohon tunggu" 2 detik) -> Beranda; keluar dari layar ini = keluar akun */}
        <Stack.Protected guard={needsProfile} redirectTo="/">
          <Stack.Screen name="complete-profile" options={{ gestureEnabled: false, animation: 'fade' }} />
        </Stack.Protected>
        {/* login customer berhasil (setelah layar akses aman) -> tab Akun, atau Lengkapi Profil bila belum lengkap */}
        <Stack.Protected
          guard={!signedIn && !staffSignedIn}
          redirectTo={staffSignedIn ? STAFF_HOME : needsProfile ? '/complete-profile' : '/profile'}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={staffSignedIn} redirectTo="/staff-login">
          <Stack.Screen name="staff" />
        </Stack.Protected>
        {/* tujuan kembali login Google (lihat components/auth/auth-screen) */}
        <Stack.Screen name="auth/google" options={{ animation: 'none' }} />
        {/* terbuka juga saat sesi staff aktif: login ulang ketika token kedaluwarsa */}
        <Stack.Screen name="staff-login" options={{ presentation: staffSignedIn ? 'modal' : 'card' }} />
      </Stack>
      {splashDone && onboarding.visible && !staffSignedIn ? (
        <Onboarding onSkip={onboarding.finish} onStart={startAuth} />
      ) : null}
      {!splashDone ? <AnimatedSplash onDone={finishSplash} /> : null}
    </>
  );
}
