import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { CalendarDays, ChevronDown, Upload, User, X } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BirthDateSheet, CountrySheet } from '@/components/account/profile-sheets';
import { BrandMark } from '@/components/auth/secure-access';
import { AgreementCheckbox } from '@/components/complete-profile/agreement-checkbox';
import { ProfileReadyScreen } from '@/components/complete-profile/profile-ready-screen';
import { ExitConfirmationSheet } from '@/components/ui/exit-confirmation-sheet';
import { Radio } from '@/components/ui/radio';
import { ErrorState, InlineError, LoadingState } from '@/components/ui/states';
import { MAX_FONT_SCALE, Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { ApiError, apiPost } from '@/lib/api';
import { AvatarUploadError, avatarMimeType, uploadAvatar } from '@/lib/avatar-upload';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/error-message';
import {
  cleanNational,
  formatBirthDateDashed,
  isValidNational,
  joinPhone,
  splitPhone,
  type Country,
} from '@/lib/profile';
import { clearProfile, customerOf, setProfile, useProfile } from '@/store/profile';
import { useSession } from '@/store/session';
import { colors } from '@/theme/tokens';
import type { CustomerProfile } from '@/types/api';

type Gender = 'L' | 'P';
type FieldKey = 'firstName' | 'dob' | 'phone' | 'avatar' | 'terms' | 'data';

interface Form {
  firstName: string;
  lastName: string;
  dob: string | null;
  country: Country;
  national: string;
  gender: Gender | null;
  agreeTerms: boolean;
  agreeData: boolean;
  marketing: boolean;
}

// data yang sudah ada (akun lama yang belum lengkap) langsung terisi; persetujuan selalu dicentang ulang
const formOf = (p: CustomerProfile): Form => {
  const { country, national } = splitPhone(p.phone);
  return {
    firstName: p.first_name?.trim() ?? '',
    lastName: p.last_name?.trim() ?? '',
    dob: p.birth_date ?? null,
    country,
    national,
    gender: p.gender ?? null,
    agreeTerms: false,
    agreeData: false,
    marketing: p.marketing_opt_in ?? false,
  };
};

function validate(form: Form): Partial<Record<FieldKey, string>> {
  const errors: Partial<Record<FieldKey, string>> = {};
  if (!form.firstName.trim()) errors.firstName = t('CompleteProfile.errors.firstNameRequired');
  if (!form.dob) errors.dob = t('CompleteProfile.errors.dobRequired');
  if (!cleanNational(form.national)) errors.phone = t('CompleteProfile.errors.phoneRequired');
  else if (!isValidNational(form.country, form.national)) errors.phone = t('CompleteProfile.errors.phoneInvalid');
  if (!form.agreeTerms) errors.terms = t('CompleteProfile.errors.termsRequired');
  if (!form.agreeData) errors.data = t('CompleteProfile.errors.dataRequired');
  return errors;
}

// error backend (field) -> field form
const SERVER_FIELD: Record<string, FieldKey> = {
  first_name: 'firstName',
  last_name: 'firstName',
  birth_date: 'dob',
  phone: 'phone',
  avatar_url: 'avatar',
  agree_terms: 'terms',
  agree_data: 'data',
};

function Label({ children }: { children: string }) {
  return <Text className="font-sans-semibold text-sm leading-5 text-foreground">{children}</Text>;
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <Text className="text-xs leading-4 text-destructive" accessibilityRole="alert">
      {message}
    </Text>
  ) : null;
}

function Field({ children }: { children: ReactNode }) {
  return <View className="gap-2">{children}</View>;
}

const inputBox = (error?: string, disabled?: boolean) =>
  cn(
    'h-14 rounded-xl border px-4',
    error ? 'border-destructive' : 'border-input',
    disabled ? 'bg-muted' : 'bg-background'
  );

const AVATAR = 100;

/**
 * Lengkapi Profil (wajib untuk akun baru / profil belum lengkap). Hanya layar ini yang terbuka sampai server
 * menyimpan profil (guard di app/_layout). X atau tombol back Android = konfirmasi keluar -> keluar akun
 * (profil tidak ditandai lengkap). Berhasil -> "Mohon Tunggu..." 2 detik -> Beranda.
 */
export default function CompleteProfileScreen() {
  const { profile, error, loading, reload } = useProfile();
  if (profile) return <CompleteProfileForm profile={profile} />;
  return (
    <View className="flex-1 bg-background">
      <Header onClose={null} />
      {loading ? <LoadingState /> : <ErrorState error={error} onRetry={reload} />}
    </View>
  );
}

function Header({ onClose }: { onClose: (() => void) | null }) {
  const insets = useSafeAreaInsets();
  return (
    <View className="h-14 justify-center bg-background px-4" style={{ marginTop: insets.top + 4 }}>
      <BrandMark />
      {onClose ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('CompleteProfile.close')}
          hitSlop={8}
          onPress={onClose}
          className="absolute left-4 h-10 w-10 items-center justify-center rounded-full bg-background active:opacity-70"
          style={{
            shadowColor: colors.foreground,
            shadowOpacity: 0.12,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 },
            elevation: 3,
          }}>
          <X color={colors.foreground} size={20} strokeWidth={2.2} />
        </Pressable>
      ) : null}
    </View>
  );
}

function CompleteProfileForm({ profile }: { profile: CustomerProfile }) {
  const insets = useSafeAreaInsets();
  const { signOut, updateCustomer } = useSession();
  const [form, setForm] = useState<Form>(() => formOf(profile));
  const [photo, setPhoto] = useState<{ asset: ImagePicker.ImagePickerAsset; mime: string } | null>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [sheet, setSheet] = useState<'country' | 'dob' | 'exit' | null>(null);
  // profil tersimpan di server; status sesi baru diperbarui setelah hitung mundur (supaya guard tidak
  // langsung memindahkan ke Beranda sebelum "Mohon Tunggu..." tampil)
  const [saved, setSaved] = useState<CustomerProfile | null>(null);
  const submitting = useRef(false);

  // tombol back Android: tidak bisa melewati layar ini, sama dengan X (konfirmasi keluar)
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!saved && !submitting.current) setSheet((s) => (s ? null : 'exit'));
      return true;
    });
    return () => sub.remove();
  }, [saved]);

  function change<K extends keyof Form>(key: K, value: Form[K], field?: FieldKey) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (field) setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFormError('');
  }

  async function pickPhoto() {
    setErrors((prev) => ({ ...prev, avatar: undefined }));
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const mime = avatarMimeType(asset);
      if (!mime) {
        setErrors((prev) => ({ ...prev, avatar: t('CompleteProfile.errors.photoFormat') }));
        return;
      }
      setPhoto({ asset, mime });
    } catch {
      setErrors((prev) => ({ ...prev, avatar: t('CompleteProfile.errors.photoPermission') }));
    }
  }

  async function submit() {
    if (submitting.current) return;
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    submitting.current = true;
    setSaving(true);
    setFormError('');
    try {
      let avatarUrl: string | undefined;
      if (photo) {
        try {
          avatarUrl = await uploadAvatar(photo.asset, photo.mime);
        } catch (err) {
          if (err instanceof AvatarUploadError) {
            setErrors((prev) => ({
              ...prev,
              avatar: t(
                err.reason === 'unavailable'
                  ? 'CompleteProfile.errors.uploadUnavailable'
                  : 'CompleteProfile.errors.uploadFailed'
              ),
            }));
            return;
          }
          throw err;
        }
      }
      const next = await apiPost<CustomerProfile>('/me/complete-profile', {
        first_name: form.firstName.trim(),
        ...(form.lastName.trim() ? { last_name: form.lastName.trim() } : {}),
        birth_date: form.dob,
        phone: joinPhone(form.country, form.national),
        gender: form.gender,
        ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
        agree_terms: form.agreeTerms,
        agree_data: form.agreeData,
        marketing_opt_in: form.marketing,
      });
      if (!next.profile_complete) {
        setFormError(t('Errors.generic'));
        return;
      }
      setSaved(next);
    } catch (err) {
      // gagal: tetap di form, isian utuh
      const field = err instanceof ApiError ? err.details?.field : undefined;
      if (typeof field === 'string' && SERVER_FIELD[field])
        setErrors((prev) => ({ ...prev, [SERVER_FIELD[field]]: errorMessage(err) }));
      else setFormError(errorMessage(err));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  // hitung mundur selesai: simpan profil server ke store & sesi -> guard root memindahkan ke Beranda
  function finish() {
    if (!saved) return;
    setProfile(saved);
    updateCustomer(customerOf(saved)).catch(() => {});
  }

  function leave() {
    setSheet(null);
    clearProfile();
    signOut();
  }

  if (saved) return <ProfileReadyScreen onDone={finish} />;

  const dobText = formatBirthDateDashed(form.dob);
  const avatarUri = photo?.asset.uri ?? profile.avatar_url ?? null;

  return (
    <View className="flex-1 bg-background">
      <Header onClose={saving ? null : () => setSheet('exit')} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-6 px-5 pt-6"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
          <Text className="font-sans-bold text-[26px] leading-9 text-foreground" accessibilityRole="header">
            {t('CompleteProfile.title')}
          </Text>

          {/* Foto profil (opsional) */}
          <Field>
            <Label>{t('CompleteProfile.avatar')}</Label>
            <View className="flex-row items-center gap-5">
              <View
                className="items-center justify-center overflow-hidden rounded-full bg-muted"
                style={{ width: AVATAR, height: AVATAR }}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} contentFit="cover" style={{ width: AVATAR, height: AVATAR }} />
                ) : (
                  <User color={colors['muted-foreground']} size={AVATAR * 0.5} strokeWidth={1.6} />
                )}
              </View>
              <View className="flex-1 items-start gap-2">
                <Pressable
                  accessibilityRole="button"
                  onPress={pickPhoto}
                  disabled={saving}
                  className="min-h-11 flex-row items-center gap-2 rounded-lg border border-info bg-background px-4 active:bg-info-subtle">
                  <Upload color={colors.info} size={16} strokeWidth={2} />
                  <Text className="font-sans-semibold text-sm text-info">{t('CompleteProfile.pickPhoto')}</Text>
                </Pressable>
                <Text className="text-xs text-muted-foreground">{t('CompleteProfile.photoFormats')}</Text>
              </View>
            </View>
            <FieldError message={errors.avatar} />
          </Field>

          {/* Nama depan */}
          <Field>
            <Label>{t('CompleteProfile.firstName')}</Label>
            <TextInput
              value={form.firstName}
              onChangeText={(v) => change('firstName', v, 'firstName')}
              accessibilityLabel={t('CompleteProfile.firstName')}
              autoCapitalize="words"
              autoComplete="name-given"
              textContentType="givenName"
              maxLength={40}
              editable={!saving}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              className={cn(inputBox(errors.firstName), 'font-sans text-base text-foreground')}
            />
            {errors.firstName ? (
              <FieldError message={errors.firstName} />
            ) : (
              <Text className="text-xs leading-4 text-muted-foreground">{t('CompleteProfile.firstNameHint')}</Text>
            )}
          </Field>

          {/* Nama belakang (opsional) */}
          <Field>
            <Label>{t('CompleteProfile.lastName')}</Label>
            <TextInput
              value={form.lastName}
              onChangeText={(v) => change('lastName', v)}
              accessibilityLabel={t('CompleteProfile.lastName')}
              autoCapitalize="words"
              autoComplete="name-family"
              textContentType="familyName"
              maxLength={39}
              editable={!saving}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              className={cn(inputBox(), 'font-sans text-base text-foreground')}
            />
          </Field>

          {/* Email login (OTP): tidak bisa diubah */}
          <Field>
            <Label>{t('CompleteProfile.email')}</Label>
            <TextInput
              value={profile.email}
              editable={false}
              accessibilityLabel={t('CompleteProfile.email')}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              className={cn(inputBox(undefined, true), 'font-sans text-base text-muted-foreground')}
            />
          </Field>

          {/* Tanggal lahir */}
          <Field>
            <Label>{t('CompleteProfile.dob')}</Label>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('CompleteProfile.dob')} ${dobText ?? ''}`}
              onPress={() => setSheet('dob')}
              disabled={saving}
              className={cn(inputBox(errors.dob), 'flex-row items-center gap-3 active:bg-muted')}>
              <CalendarDays color={colors['muted-foreground']} size={20} />
              <Text className={cn('flex-1 text-base', dobText ? 'text-foreground' : 'text-muted-foreground')}>
                {dobText ?? t('CompleteProfile.dobPlaceholder')}
              </Text>
            </Pressable>
            <FieldError message={errors.dob} />
          </Field>

          {/* Nomor telepon: kode negara + nomor */}
          <Field>
            <Label>{t('CompleteProfile.phone')}</Label>
            <View className="flex-row gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('EditProfile.countryCode', { code: `+${form.country.dial}` })}
                onPress={() => setSheet('country')}
                disabled={saving}
                className={cn(inputBox(errors.phone), 'flex-row items-center gap-1.5 px-3 active:bg-muted')}>
                <Text className="text-lg leading-6" accessible={false}>
                  {form.country.flag}
                </Text>
                <Text className="text-base text-foreground">+{form.country.dial}</Text>
                <ChevronDown color={colors['muted-foreground']} size={18} />
              </Pressable>
              <TextInput
                value={form.national}
                onChangeText={(v) => change('national', v.replace(/[^\d]/g, ''), 'phone')}
                placeholder={t('CompleteProfile.phonePlaceholder')}
                placeholderTextColor={colors['muted-foreground']}
                accessibilityLabel={t('CompleteProfile.phone')}
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                maxLength={15}
                editable={!saving}
                maxFontSizeMultiplier={MAX_FONT_SCALE}
                className={cn(inputBox(errors.phone), 'flex-1 font-sans text-base text-foreground')}
              />
            </View>
            <FieldError message={errors.phone} />
          </Field>

          {/* Jenis kelamin (opsional) */}
          <Field>
            <Label>{t('CompleteProfile.gender')}</Label>
            <View className="gap-3 pt-1" accessibilityRole="radiogroup">
              {(['L', 'P'] as const).map((g) => {
                const checked = form.gender === g;
                return (
                  <Pressable
                    key={g}
                    accessibilityRole="radio"
                    accessibilityState={{ checked }}
                    onPress={() => change('gender', g)}
                    disabled={saving}
                    hitSlop={4}
                    className="flex-row items-center gap-3 self-start active:opacity-70">
                    <Radio checked={checked} />
                    <Text className="text-base text-foreground">
                      {t(g === 'L' ? 'CompleteProfile.male' : 'CompleteProfile.female')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Field>

          {/* Persetujuan pengguna: dua wajib, satu opsional */}
          <View className="gap-3">
            <Text className="font-sans-bold text-lg leading-7 text-foreground" accessibilityRole="header">
              {t('CompleteProfile.agreementTitle')}
            </Text>
            <AgreementCheckbox
              checked={form.agreeTerms}
              onToggle={() => change('agreeTerms', !form.agreeTerms, 'terms')}
              template={t('CompleteProfile.agreeTerms')}
              links={{
                terms: { label: t('CompleteProfile.termsLink'), page: '/terms' },
                privacy: { label: t('CompleteProfile.privacyLink'), page: '/privacy' },
              }}
              error={!!errors.terms}
              disabled={saving}
            />
            <FieldError message={errors.terms} />
            <AgreementCheckbox
              checked={form.agreeData}
              onToggle={() => change('agreeData', !form.agreeData, 'data')}
              template={t('CompleteProfile.agreeData')}
              links={{ policy: { label: t('CompleteProfile.dataPolicyLink'), page: '/privacy' } }}
              error={!!errors.data}
              disabled={saving}
            />
            <FieldError message={errors.data} />
            <AgreementCheckbox
              checked={form.marketing}
              onToggle={() => change('marketing', !form.marketing)}
              template={t('CompleteProfile.agreeMarketing')}
              disabled={saving}
            />
          </View>

          {formError ? <InlineError message={formError} /> : null}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: saving, busy: saving }}
            disabled={saving}
            onPress={submit}
            className={cn(
              'h-14 items-center justify-center rounded-xl bg-info active:opacity-80',
              saving && 'opacity-60'
            )}>
            <Text className="font-sans-bold text-base text-info-foreground">
              {saving ? t('CompleteProfile.submitting') : t('CompleteProfile.submit')}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <CountrySheet
        visible={sheet === 'country'}
        selected={form.country}
        onClose={() => setSheet(null)}
        onSelect={(c) => {
          change('country', c, 'phone');
          setSheet(null);
        }}
      />
      <BirthDateSheet
        visible={sheet === 'dob'}
        value={form.dob}
        onClose={() => setSheet(null)}
        onSelect={(ymd) => {
          change('dob', ymd, 'dob');
          setSheet(null);
        }}
      />
      <ExitConfirmationSheet visible={sheet === 'exit'} onContinue={() => setSheet(null)} onLeave={leave} />
    </View>
  );
}
