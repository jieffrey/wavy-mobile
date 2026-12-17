import { BlurTargetView } from 'expo-blur';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { CalendarDays, ChevronDown, EllipsisVertical, Upload } from 'lucide-react-native';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseTitleHeader, ProfileAvatar } from '@/components/account/account-parts';
import { BirthDateSheet, CountrySheet, ProfileMoreSheet } from '@/components/account/profile-sheets';
import { useExitConfirmation } from '@/components/ui/exit-confirmation-sheet';
import { Radio } from '@/components/ui/radio';
import { ErrorState, InlineError, LoadingState } from '@/components/ui/states';
import { MAX_FONT_SCALE, Text } from '@/components/ui/text';
import { t, type MessageKey } from '@/i18n';
import { ApiError, apiPatch } from '@/lib/api';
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
import { customerOf, setProfile, useProfile } from '@/store/profile';
import { useSession } from '@/store/session';
import { colors } from '@/theme/tokens';
import type { CustomerProfile } from '@/types/api';

type Gender = 'L' | 'P';
type FieldKey = 'name' | 'dob' | 'phone' | 'avatar';

interface Form {
  name: string;
  dob: string | null;
  country: Country;
  national: string;
  gender: Gender | null;
}

const formOf = (p: CustomerProfile): Form => {
  const { country, national } = splitPhone(p.phone);
  return { name: p.name?.trim() ?? '', dob: p.birth_date ?? null, country, national, gender: p.gender ?? null };
};

function validate(form: Form): Partial<Record<FieldKey, string>> {
  const errors: Partial<Record<FieldKey, string>> = {};
  const name = form.name.trim();
  if (!name) errors.name = t('EditProfile.errors.nameRequired');
  else if (name.length < 2) errors.name = t('EditProfile.errors.nameShort');
  else if (name.length > 80) errors.name = t('EditProfile.errors.nameLong');
  if (!form.dob) errors.dob = t('EditProfile.errors.dobRequired');
  if (!cleanNational(form.national)) errors.phone = t('EditProfile.errors.phoneRequired');
  else if (!isValidNational(form.country, form.national)) errors.phone = t('EditProfile.errors.phoneInvalid');
  return errors;
}

function FieldLabel({ children }: { children: string }) {
  return <Text className="font-sans-medium text-sm leading-5 text-foreground">{children}</Text>;
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <Text className="text-xs text-destructive" accessibilityRole="alert">
      {message}
    </Text>
  ) : null;
}

function Field({ children }: { children: ReactNode }) {
  return <View className="gap-1.5">{children}</View>;
}

const inputBox = (error?: string, disabled?: boolean) =>
  cn(
    'min-h-12 rounded-lg border px-4',
    error ? 'border-destructive' : 'border-input',
    disabled ? 'bg-muted' : 'bg-background'
  );

/**
 * Edit Profil: foto (Pilih Foto -> galeri, PNG/JPG/WebP), nama lengkap, email (terkunci: dipakai untuk masuk
 * dengan OTP), tanggal lahir (pemilih tanggal), nomor telepon (kode negara + nomor), jenis kelamin (radio).
 * Simpan aktif hanya bila ada perubahan; foto diunggah ke Cloudinary lalu semuanya disimpan lewat PATCH /me.
 * Titik tiga = bottom sheet "Hapus Akun".
 */
export default function EditProfileScreen() {
  const { profile, error, loading, reload } = useProfile();
  if (loading && !profile)
    return (
      <View className="flex-1 bg-background">
        <CloseTitleHeader title={t('EditProfile.title')} closeLabel={t('EditProfile.close')} />
        <LoadingState />
      </View>
    );
  if (!profile)
    return (
      <View className="flex-1 bg-background">
        <CloseTitleHeader title={t('EditProfile.title')} closeLabel={t('EditProfile.close')} />
        <ErrorState error={error} onRetry={reload} />
      </View>
    );
  return <EditProfileForm profile={profile} />;
}

function EditProfileForm({ profile }: { profile: CustomerProfile }) {
  const insets = useSafeAreaInsets();
  const { updateCustomer } = useSession();
  const initial = useRef(formOf(profile)).current;
  const [form, setForm] = useState<Form>(initial);
  const [photo, setPhoto] = useState<{ asset: ImagePicker.ImagePickerAsset; mime: string } | null>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [sheet, setSheet] = useState<'more' | 'country' | 'dob' | null>(null);
  const blurTarget = useRef<ComponentRef<typeof View>>(null);

  const dirty =
    !!photo ||
    form.name.trim() !== initial.name ||
    form.dob !== initial.dob ||
    form.gender !== initial.gender ||
    joinPhone(form.country, form.national) !== joinPhone(initial.country, initial.national);
  const valid = Object.keys(validate(form)).length === 0;

  // keluar dari halaman ubah akun (X, tombol back, gesture) selalu dikonfirmasi dulu, seperti halaman Hapus Akun
  // LOKET X; setelah berhasil menyimpan, allowLeave() melepas tahanan
  const { sheet: exitSheet, allowLeave, confirmLeave } = useExitConfirmation(!saving);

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
        setErrors((prev) => ({ ...prev, avatar: t('EditProfile.errors.photoFormat') }));
        return;
      }
      setPhoto({ asset, mime });
      setFormError('');
    } catch {
      setErrors((prev) => ({ ...prev, avatar: t('EditProfile.errors.photoPermission') }));
    }
  }

  async function save() {
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0 || !dirty || saving) return;
    setFormError('');
    setSaving(true);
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
                  ? 'EditProfile.errors.uploadUnavailable'
                  : 'EditProfile.errors.uploadFailed'
              ),
            }));
            return;
          }
          throw err;
        }
      }
      const next = await apiPatch<CustomerProfile>('/me', {
        name: form.name.trim(),
        birth_date: form.dob,
        phone: joinPhone(form.country, form.national),
        gender: form.gender,
        ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
      });
      setProfile(next);
      await updateCustomer(customerOf(next));
      allowLeave();
      router.back();
      Alert.alert(t('EditProfile.title'), t('EditProfile.saved'));
    } catch (err) {
      const field = err instanceof ApiError ? err.details?.field : undefined;
      const map: Record<string, FieldKey> = { name: 'name', birth_date: 'dob', phone: 'phone', avatar_url: 'avatar' };
      if (typeof field === 'string' && map[field]) setErrors((prev) => ({ ...prev, [map[field]]: errorMessage(err) }));
      else setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const canSave = dirty && valid && !saving;
  const dobText = formatBirthDateDashed(form.dob);

  return (
    <View className="flex-1 bg-background">
      <BlurTargetView ref={blurTarget} style={{ flex: 1 }}>
        <CloseTitleHeader
          title={t('EditProfile.title')}
          closeLabel={t('EditProfile.close')}
          onClose={
            saving
              ? () => {}
              : () => confirmLeave(() => (router.canGoBack() ? router.back() : router.replace('/profile')))
          }
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('EditProfile.more')}
              hitSlop={10}
              onPress={() => setSheet('more')}
              className="h-10 w-10 items-center justify-center rounded-full active:bg-muted">
              <EllipsisVertical color={colors.foreground} size={22} />
            </Pressable>
          }
        />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-5 px-4 pt-4"
            contentContainerStyle={{ paddingBottom: 24 }}>
            {/* Foto profil */}
            <Field>
              <FieldLabel>{t('EditProfile.avatar')}</FieldLabel>
              <View className="flex-row items-center gap-4">
                <ProfileAvatar
                  uri={photo?.asset.uri ?? profile.avatar_url}
                  name={form.name || profile.name}
                  size={72}
                />
                <View className="flex-1 items-start gap-1.5">
                  <Pressable
                    accessibilityRole="button"
                    onPress={pickPhoto}
                    disabled={saving}
                    className="min-h-10 flex-row items-center gap-2 rounded-lg border border-info bg-background px-4 active:bg-info-subtle">
                    <Upload color={colors.info} size={16} strokeWidth={2} />
                    <Text className="font-sans-semibold text-sm text-info">{t('EditProfile.pickPhoto')}</Text>
                  </Pressable>
                  <Text className="text-xs text-muted-foreground">{t('EditProfile.photoFormats')}</Text>
                </View>
              </View>
              <FieldError message={errors.avatar} />
            </Field>

            {/* Nama lengkap */}
            <Field>
              <FieldLabel>{t('EditProfile.fullName')}</FieldLabel>
              <TextInput
                value={form.name}
                onChangeText={(v) => change('name', v, 'name')}
                accessibilityLabel={t('EditProfile.fullName')}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                maxLength={80}
                editable={!saving}
                maxFontSizeMultiplier={MAX_FONT_SCALE}
                className={cn(inputBox(errors.name), 'font-sans text-base text-foreground')}
              />
              {errors.name ? (
                <FieldError message={errors.name} />
              ) : (
                <Text className="text-xs text-muted-foreground">{t('EditProfile.fullNameHint')}</Text>
              )}
            </Field>

            {/* Email: identitas login OTP, tidak bisa diubah di sini */}
            <Field>
              <FieldLabel>{t('EditProfile.email')}</FieldLabel>
              <TextInput
                value={profile.email}
                editable={false}
                accessibilityLabel={t('EditProfile.email')}
                maxFontSizeMultiplier={MAX_FONT_SCALE}
                className={cn(inputBox(undefined, true), 'font-sans text-base text-muted-foreground')}
              />
            </Field>

            {/* Tanggal lahir */}
            <Field>
              <FieldLabel>{t('EditProfile.dob')}</FieldLabel>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('EditProfile.dob')} ${dobText ?? ''}`}
                onPress={() => setSheet('dob')}
                disabled={saving}
                className={cn(inputBox(errors.dob), 'flex-row items-center gap-3 active:bg-muted')}>
                <CalendarDays color={colors['muted-foreground']} size={20} />
                <Text className={cn('flex-1 text-base', dobText ? 'text-foreground' : 'text-muted-foreground')}>
                  {dobText ?? t('EditProfile.dobPlaceholder')}
                </Text>
              </Pressable>
              <FieldError message={errors.dob} />
            </Field>

            {/* Nomor telepon: kode negara + nomor */}
            <Field>
              <FieldLabel>{t('EditProfile.phone')}</FieldLabel>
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
                  placeholder={t('EditProfile.phonePlaceholder')}
                  placeholderTextColor={colors['muted-foreground']}
                  accessibilityLabel={t('EditProfile.phone')}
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

            {/* Jenis kelamin */}
            <Field>
              <FieldLabel>{t('EditProfile.gender')}</FieldLabel>
              <View className="flex-row gap-8 pt-1" accessibilityRole="radiogroup">
                {(['L', 'P'] as const).map((g) => {
                  const checked = form.gender === g;
                  return (
                    <Pressable
                      key={g}
                      accessibilityRole="radio"
                      accessibilityState={{ checked }}
                      onPress={() => change('gender', g)}
                      disabled={saving}
                      hitSlop={6}
                      className="flex-row items-center gap-2.5 active:opacity-70">
                      <Radio checked={checked} />
                      <Text className="text-base text-foreground">{t(`Gender.${g}` as MessageKey)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </Field>

            {formError ? <InlineError message={formError} /> : null}
          </ScrollView>

          {/* Simpan: tetap di bawah, aman dari navigasi sistem */}
          <View
            className="border-t border-border bg-background px-4 pt-3"
            style={{ paddingBottom: insets.bottom + 12 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSave, busy: saving }}
              disabled={!canSave}
              onPress={save}
              className={cn(
                'min-h-12 items-center justify-center rounded-lg bg-info active:opacity-80',
                !canSave && 'opacity-40'
              )}>
              <Text className="font-sans-semibold text-base text-info-foreground">
                {saving ? t('EditProfile.saving') : t('EditProfile.save')}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </BlurTargetView>

      <ProfileMoreSheet
        visible={sheet === 'more'}
        onClose={() => setSheet(null)}
        blurTarget={blurTarget}
        onDeleteAccount={() => {
          setSheet(null);
          router.push('/account/delete');
        }}
      />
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
      {exitSheet}
    </View>
  );
}
