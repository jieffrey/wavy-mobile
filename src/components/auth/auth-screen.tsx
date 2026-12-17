import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { StatusBar } from 'expo-status-bar';
import { X } from 'lucide-react-native';
import { Image } from 'expo-image';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeInLeft, FadeInRight, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BlueButton,
  EmailField,
  GoogleButton,
  LegalNote,
  OrDivider,
} from '@/components/auth/login-parts';
import { SecureAccessScreen } from '@/components/auth/secure-access';
import { Button } from '@/components/ui/button';
import { KeyboardBackdrop } from '@/components/ui/keyboard-backdrop';
import { InlineError } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { apiBase, apiGet, apiPost, ApiError, setApiToken } from '@/lib/api';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/error-message';
import { loginSchema, otpSchema, validateForm, type FieldErrors } from '@/lib/validation';
import { customerOf, setProfile } from '@/store/profile';
import { useSession } from '@/store/session';
import { colors } from '@/theme/tokens';
import type { Customer, CustomerProfile } from '@/types/api';

// Masuk/daftar customer satu alur (sama dengan web):
//   email -> POST /auth/send-otp -> OTP -> POST /auth/verify-otp -> layar akses aman -> masuk.
// Akun baru / profil belum lengkap (profile_complete false dari server): navigator root hanya membuka
// Lengkapi Profil (app/complete-profile) sampai POST /me/complete-profile berhasil.
const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;
// layar akses aman tampil minimal selama ini supaya tidak berkedip; prosesnya sendiri dibatasi timeout API
const SECURE_MIN_MS = 1600;

// Latar layar masuk: ilustrasi konser + logo Wavy (941 x 1671). Selebar layar dengan rasio asli, menempel di
// atas; panel putih menutupi bagian bawahnya. Logo, tiket, dan wajah kedua karakter ada di ±60% atas gambar.
const LOGIN_ART = require('../../../assets/images/auth/login-1.png') as number;
const ART_RATIO = 941 / 1671;
// Celah kosong di gambar antara logo Wavy (bawah ±y 240) dan tiket melayang (atas ±y 550), dalam piksel
// gambar asli. Judul & deskripsi (teks UI asli, bukan bagian gambar) ditaruh di tengah celah ini.
const ART_TEXT_TOP = 262;
const ART_TEXT_BOTTOM = 550;
const ART_SRC_HEIGHT = 1671;
// bayangan lembut supaya teks putih tetap terbaca di atas lampu panggung yang terang
const TEXT_SHADOW = {
  textShadowColor: 'rgba(20, 10, 60, 0.55)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 8,
};

type Field = 'email' | 'code';

interface VerifyResult {
  access_token: string;
  customer: Customer;
  needs_name: boolean;
  profile_complete: boolean;
}

type GooglePoll = { status: 'pending' | 'ok' | 'error'; access_token?: string; code?: string };

/** Hasil login Google untuk id sesi ini; null bila belum ada setelah beberapa kali dicoba. */
async function pollGoogle(session: string): Promise<GooglePoll | null> {
  for (let i = 0; i < 4; i++) {
    try {
      const res = await apiGet<GooglePoll>(`/auth/google/poll?session=${session}`);
      if (res.status !== 'pending') return res;
    } catch {
      // jaringan putus sesaat: coba lagi
    }
    await new Promise((resolve) => setTimeout(resolve, 700));
  }
  return null;
}

function sendError(err: unknown): string {
  if (err instanceof ApiError && (err.status === 0 || err.status === 429 || err.code)) return errorMessage(err);
  return t('Auth.otpSendFailed');
}

export function AuthScreen() {
  const { signIn, expired } = useSession();
  const [step, setStep] = useState<'email' | 'otp' | 'secure'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<Field>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [googleLoading, setGoogleLoading] = useState(false);
  const codeInput = useRef<ComponentRef<typeof TextInput>>(null);
  const { width, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const trimmedEmail = email.trim();

  function clearField(field: Field) {
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setError('');
  }

  // OTP beres: layar akses aman -> sesi disimpan + profil dimuat -> tab Akun, atau Lengkapi Profil bila
  // profile_complete false (redirect guard di app/_layout)
  // Profil belum lengkap (akun baru): langsung ke Lengkapi Profil tanpa layar akses aman; "Mohon Tunggu..."
  // baru tampil setelah Buat Akun berhasil (app/complete-profile).
  async function finishLogin(token: string, account: Customer) {
    const needsProfile = account.profile_complete === false;
    if (!needsProfile) setStep('secure');
    const started = Date.now();
    let next = account;
    setApiToken(token);
    try {
      const profile = await apiGet<CustomerProfile>('/me');
      setProfile(profile);
      next = customerOf(profile);
    } catch {
      // profil dimuat ulang di layar Akun / Lengkapi Profil; login tetap lanjut
    }
    const wait = SECURE_MIN_MS - (Date.now() - started);
    if (!needsProfile && wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    try {
      await signIn(token, next);
    } catch {
      setApiToken(null);
      setStep('email');
      setError(t('Errors.generic'));
    }
  }

  async function handleSend() {
    const checked = validateForm<typeof loginSchema, Field>(loginSchema, { email });
    setFieldErrors(checked.errors ?? {});
    if (!checked.data) return;
    setError('');
    setNotice('');
    setLoading(true);
    try {
      await apiPost('/auth/send-otp', { email: checked.data.email });
      setStep('otp');
      setCode('');
      setResendIn(RESEND_SECONDS);
      setTimeout(() => codeInput.current?.focus(), 250);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && typeof err.details?.field === 'string') {
        // validasi backend sebagai cadangan: tampilkan di field yang sama
        setFieldErrors({ [err.details.field as Field]: errorMessage(err) });
      } else setError(sendError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(value = code) {
    const checked = validateForm<typeof otpSchema, Field>(otpSchema, { code: value });
    setFieldErrors(checked.errors ?? {});
    if (!checked.data) return;
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiPost<VerifyResult>('/auth/verify-otp', { email: trimmedEmail, code: checked.data.code });
      await finishLogin(res.access_token, { ...res.customer, profile_complete: res.profile_complete });
      // Stack.Protected memindahkan ke tab Akun setelah status = signed-in.
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setFieldErrors({ code: t('Auth.otpWrong') });
      else setError(errorMessage(err));
      setCode('');
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (resendIn > 0 || loading) return;
    setError('');
    setFieldErrors({});
    setNotice('');
    setLoading(true);
    try {
      await apiPost('/auth/send-otp', { email: trimmedEmail });
      setResendIn(RESEND_SECONDS);
      setCode('');
      setNotice(t('Auth.resent'));
    } catch (err) {
      setError(sendError(err));
    } finally {
      setLoading(false);
    }
  }

  // Masuk dengan Google: halaman pilih akun Google dibuka di browser dalam app (lewat backend, jadi jalan juga
  // di Expo Go), lalu kembali ke app membawa token -> alur sama dengan OTP (akses aman / Lengkapi Profil).
  async function handleGoogle() {
    setNotice('');
    setError('');
    const base = apiBase();
    if (!base) {
      setError(errorMessage(new ApiError(0, 'EXPO_PUBLIC_API_URL is not set', 'MISSING_API_URL')));
      return;
    }
    const returnUrl = Linking.createURL('auth/google');
    // id sesi acak: bila browser tidak bisa membuka app lagi, hasil login diambil lewat /auth/google/poll
    const session = `${Crypto.randomUUID()}${Crypto.randomUUID()}`.replace(/-/g, '');
    setGoogleLoading(true);
    // Android: tautan kembali kadang dibuka sistem sebagai deep link biasa, bukan diserahkan ke sesi browser.
    // Tangkap juga lewat Linking, lalu tutup tab browser-nya.
    let linked: string | null = null;
    const sub = Linking.addEventListener('url', ({ url }) => {
      if (url.startsWith(returnUrl)) {
        linked = url;
        WebBrowser.dismissBrowser().catch(() => undefined);
      }
    });
    // Selama tab login terbuka, pantau hasilnya di server; begitu ada, tutup tab (iOS). Di Android tab ditutup
    // pengguna dengan ✕ (Chrome tidak bisa kembali ke app lewat tautan), lalu hasil yang sudah diambil dipakai.
    // Berhenti setelah tab tertutup atau 5 menit.
    let watching = true;
    let watched: GooglePoll | null = null;
    const watch = (async () => {
      const until = Date.now() + 5 * 60 * 1000;
      while (watching && Date.now() < until) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        if (!watching) return;
        try {
          const res = await apiGet<GooglePoll>(`/auth/google/poll?session=${session}`);
          if (res.status !== 'pending') {
            watched = res;
            WebBrowser.dismissBrowser().catch(() => undefined);
            return;
          }
        } catch {
          // jaringan putus sesaat: coba lagi
        }
      }
    })();
    try {
      const result = await WebBrowser.openAuthSessionAsync(
        `${base}/auth/google/start?redirect=${encodeURIComponent(returnUrl)}&session=${session}`,
        returnUrl
      );
      watching = false;
      await watch;
      const url = result.type === 'success' ? result.url : linked;
      let token = '';
      let code = '';
      const found = watched as GooglePoll | null;
      if (found) {
        token = found.access_token ?? '';
        code = found.code ?? '';
      } else if (url) {
        const params = Linking.parse(url).queryParams ?? {};
        token = typeof params.token === 'string' ? params.token : '';
        code = typeof params.error === 'string' ? params.error : '';
      } else {
        // tab ditutup tanpa kembali lewat tautan: ambil hasilnya dari server (beberapa kali, jeda singkat)
        const polled = await pollGoogle(session);
        if (!polled) return; // memang dibatalkan pengguna: kembali ke layar masuk tanpa pesan
        token = polled.access_token ?? '';
        code = polled.code ?? '';
      }
      if (!token) {
        if (code === 'GOOGLE_CANCELLED') return;
        if (code === 'GOOGLE_NOT_CONFIGURED') setError(t('Auth.googleNotConfigured'));
        else if (code === 'ACCOUNT_DEACTIVATED') setError(errorMessage(new ApiError(403, code, code)));
        else setError(t('Auth.googleFailed'));
        return;
      }
      // data akun dari GET /me memakai token baru; profile_complete dari server menentukan Lengkapi Profil
      setApiToken(token);
      const profile = await apiGet<CustomerProfile>('/me');
      await finishLogin(token, customerOf(profile));
    } catch (err) {
      setApiToken(null);
      setError(err instanceof ApiError && err.status === 0 ? errorMessage(err) : t('Auth.googleFailed'));
    } finally {
      watching = false;
      sub.remove();
      setGoogleLoading(false);
    }
  }

  function onCodeChange(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setCode(digits);
    setFieldErrors({});
    setError('');
    if (digits.length === OTP_LENGTH && !loading) handleVerify(digits);
  }

  // tinggi gambar mengikuti lebar (rasio asli, tidak diregangkan); layar yang lebih tinggi dari gambar
  // tertutup panel putih di bawah, jadi tidak ada celah
  const artHeight = Math.max(width / ART_RATIO, screenH * 0.6);
  // gambar "cover" dari atas: skala vertikal selalu artHeight / tinggi asli
  const artScale = artHeight / ART_SRC_HEIGHT;

  if (step === 'secure') return <SecureAccessScreen />;

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <Image
        source={LOGIN_ART}
        contentFit="cover"
        contentPosition="top"
        style={{ position: 'absolute', top: 0, left: 0, width, height: artHeight }}
        accessible={false}
      />

      {/* urutan visual: tombol tutup -> logo (di gambar) -> judul -> deskripsi -> karakter & tiket -> panel putih */}
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 items-center justify-center gap-1.5 px-8"
        style={{ top: ART_TEXT_TOP * artScale, height: (ART_TEXT_BOTTOM - ART_TEXT_TOP) * artScale }}>
        <Text
          accessibilityRole="header"
          className="max-w-[320px] text-center font-display text-[24px] leading-[30px] tracking-tight text-white"
          style={TEXT_SHADOW}>
          {t('Auth.headline')}
        </Text>
        <Text className="max-w-[300px] text-center font-sans text-[14px] leading-[20px] text-white" style={TEXT_SHADOW}>
          {t('Auth.headlineDescription')}
        </Text>
      </View>

      {/* dibuka dari app (tamu): kembali ke layar sebelumnya tanpa login */}
      {router.canGoBack() ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Common.close')}
          onPress={() => router.back()}
          hitSlop={10}
          className="absolute left-4 z-10 h-10 w-10 items-center justify-center rounded-full bg-background active:opacity-80"
          style={{ top: insets.top + 8 }}>
          <X color={colors.foreground} size={20} strokeWidth={2.2} />
        </Pressable>
      ) : null}

      {/* hanya iOS: keyboard iOS tembus pandang. Di Android hook keyboard Reanimated mematikan resize jendela
          bawaan sehingga panel tertutup keyboard, jadi tidak dipasang. */}
      {Platform.OS === 'ios' ? <KeyboardBackdrop /> : null}

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 justify-end">
        <View
          className="overflow-hidden rounded-t-[28px] bg-background"
          style={{ maxHeight: screenH - insets.top - 56 }}>
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerClassName="gap-5 px-6 pt-3"
            contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
            <View className="h-1 w-10 self-center rounded-full bg-border" accessible={false} />
            {expired && step === 'email' ? (
              <View className="rounded-lg bg-info-subtle p-3">
                <Text className="text-info">{t('Auth.sessionExpired')}</Text>
              </View>
            ) : null}

            {step === 'email' ? (
              <Animated.View key="email" entering={FadeInLeft.duration(250).reduceMotion(ReduceMotion.System)}>
                <View className="gap-4 pt-2">
                  <EmailField
                    placeholder={t('Auth.emailAddress')}
                    accessibilityLabel={t('Auth.emailAddress')}
                    value={email}
                    onChangeText={(v) => {
                      setEmail(v);
                      clearField('email');
                    }}
                    error={fieldErrors.email}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    keyboardType="email-address"
                    textContentType="emailAddress"
                    returnKeyType="send"
                    onSubmitEditing={handleSend}
                    editable={!loading}
                  />
                  <BlueButton
                    label={loading ? t('Auth.sending') : t('Auth.continueWithEmail')}
                    loading={loading}
                    onPress={handleSend}
                  />
                  {error ? <InlineError message={error} /> : null}
                  <View className="pt-1">
                    <OrDivider />
                  </View>
                  <GoogleButton onPress={handleGoogle} disabled={loading} loading={googleLoading} />
                  <View className="pt-2">
                    <LegalNote />
                  </View>
                  {/* petugas gate masuk dengan akun dari EO (PLAN-v3 §6) */}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push('/staff-login')}
                    disabled={loading}
                    hitSlop={6}
                    className="self-center active:opacity-70">
                    <Text className="text-xs text-muted-foreground underline">{t('Auth.staffLogin')}</Text>
                  </Pressable>
                </View>
              </Animated.View>
            ) : (
              <Animated.View key="otp" entering={FadeInRight.duration(250).reduceMotion(ReduceMotion.System)}>
                <View className="gap-5">
                  <View className="gap-1">
                    <Text variant="display" className="text-2xl" accessibilityRole="header">
                      {t('Auth.enterOtpTitle')}
                    </Text>
                    <Text className="text-muted-foreground">
                      {t('Auth.otpPrompt')} <Text className="font-sans-semibold">{trimmedEmail}</Text>
                    </Text>
                  </View>

                  {/* Satu TextInput tersembunyi + 6 kotak: mendukung tempel & isi otomatis kode */}
                  <View className="gap-1.5">
                    <Pressable onPress={() => codeInput.current?.focus()} accessibilityLabel={t('Auth.otpLabel')}>
                      <View className="flex-row justify-between gap-2">
                        {Array.from({ length: OTP_LENGTH }).map((_, i) => {
                          const focused = i === Math.min(code.length, OTP_LENGTH - 1);
                          return (
                            <View
                              key={i}
                              className={cn(
                                'h-14 flex-1 items-center justify-center rounded-xl border-2',
                                fieldErrors.code ? 'border-destructive' : focused ? 'border-primary' : 'border-border'
                              )}>
                              <Text variant="mono" className="text-xl">
                                {code[i] ?? ''}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                      <TextInput
                        ref={codeInput}
                        value={code}
                        onChangeText={onCodeChange}
                        keyboardType="number-pad"
                        textContentType="oneTimeCode"
                        autoComplete="one-time-code"
                        maxLength={OTP_LENGTH}
                        editable={!loading}
                        caretHidden
                        className="absolute h-full w-full opacity-0"
                      />
                    </Pressable>
                    {fieldErrors.code ? (
                      <Text className="text-xs text-destructive" accessibilityRole="alert">
                        {fieldErrors.code}
                      </Text>
                    ) : null}
                  </View>

                  {error ? <InlineError message={error} /> : null}
                  {notice ? <Text className="text-success">{notice}</Text> : null}

                  <Button
                    label={loading ? t('Auth.verifying') : t('Auth.signIn')}
                    loading={loading}
                    onPress={() => handleVerify()}
                    size="lg"
                  />

                  <View className="items-center gap-1">
                    <Text className="text-muted-foreground">{t('Auth.noOtpReceived')}</Text>
                    {resendIn > 0 ? (
                      <Text variant="mono" className="text-muted-foreground">
                        {t('Auth.resendIn', { count: resendIn })}
                      </Text>
                    ) : (
                      <Button
                        label={t('Auth.resendButton')}
                        variant="ghost"
                        onPress={handleResend}
                        disabled={loading}
                      />
                    )}
                  </View>

                  <Button
                    label={t('Auth.changeEmail')}
                    variant="outline"
                    onPress={() => {
                      setStep('email');
                      setCode('');
                      setError('');
                      setFieldErrors({});
                      setNotice('');
                    }}
                    disabled={loading}
                  />
                </View>
              </Animated.View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
