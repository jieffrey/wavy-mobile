import { z } from 'zod';

import { t, type MessageKey } from '@/i18n';

// Validasi form (login, isi nama, checkout, transfer tiket) dengan zod.
// Pesan di skema = kunci i18n; `fieldErrors` menerjemahkannya dan mengembalikan satu pesan per field.
// Aturan disamakan dengan backend (auth.schema / POST /orders) supaya error tidak baru muncul setelah request.

const msg = (key: MessageKey) => ({ message: key });

const email = z.string().trim().min(1, msg('Validation.emailRequired')).email(msg('Validation.emailInvalid'));

export const loginSchema = z.object({ email });

// nama customer (langkah isi nama setelah OTP & ubah nama di profil); sama dengan profileSchema backend
export const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, msg('Validation.nameRequired'))
    .min(2, msg('Validation.nameShort'))
    .max(80, msg('Validation.nameLong')),
});

export const otpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, msg('Auth.invalidOtp')),
});

export const transferSchema = z.object({ to_email: email });

// ---------- Checkout: data pemesan + pemegang per tiket ----------
// Aturan SAMA dengan backend (wavy-backend src/utils/buyer-data.ts + customer.schema.ts createOrderSchema)
// dan web (wavy-next src/lib/checkout-schema.ts). Ubah ketiganya bersamaan.

/** 08xx / 628xx / +628xx (spasi, titik, strip, kurung diabaikan) -> 628xxxxxxxxx */
export function normalizeWaNumber(raw: string): string {
  const s = raw.replace(/[\s().-]/g, '');
  if (s.startsWith('+62')) return `62${s.slice(3)}`;
  if (s.startsWith('0')) return `62${s.slice(1)}`;
  return s;
}

export const WA_NUMBER = /^628\d{8,11}$/;
export const NIK = /^\d{16}$/;

/** 3201234567890001 -> 3201********0001 */
export function maskNik(nik: string): string {
  if (!nik) return '';
  if (nik.length <= 8) return '*'.repeat(nik.length);
  return `${nik.slice(0, 4)}${'*'.repeat(nik.length - 8)}${nik.slice(-4)}`;
}

const fullName = z
  .string()
  .trim()
  .min(1, msg('Checkout.errors.fullName'))
  .max(100, msg('Checkout.errors.fullNameLong'));
const nik = z
  .string()
  .transform((s) => s.replace(/\s/g, ''))
  .pipe(z.string().min(1, msg('Checkout.errors.idNumber')).regex(NIK, msg('Checkout.errors.idNumberFormat')));

/** tanggal lahir valid, tidak di masa depan, tahun 4 digit sejak 1900 */
function dobIssue(day: string, month: string, year: string): MessageKey | null {
  if (!day || !month || !year) return 'Checkout.errors.dobRequired';
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  if (year.length !== 4 || y < 1900 || y > new Date().getFullYear()) return 'Checkout.errors.dobYear';
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d || date > new Date())
    return 'Checkout.errors.dobInvalid';
  return null;
}

// Tanggal lahir divalidasi sebagai satu field `dob` (bukan refine di level objek) supaya pesannya
// tampil bersamaan dengan error field lain — refine objek di zod hanya jalan kalau semua field lolos.
const dob = z
  .object({ day: z.string(), month: z.string(), year: z.string() })
  .superRefine((v, ctx) => {
    const issue = dobIssue(v.day, v.month, v.year);
    if (issue) ctx.addIssue({ code: z.ZodIssueCode.custom, message: issue });
  })
  .transform((v) => `${v.year}-${v.month.padStart(2, '0')}-${v.day.padStart(2, '0')}`);

export const holderSchema = z.object({ fullName, idNumber: nik });

export const checkoutSchema = z.object({
  fullName,
  email: z
    .string()
    .trim()
    .min(1, msg('Checkout.errors.emailRequired'))
    .email(msg('Checkout.errors.emailInvalid'))
    .max(200, msg('Checkout.errors.emailInvalid')),
  phone: z
    .string()
    .transform(normalizeWaNumber)
    .pipe(z.string().min(1, msg('Checkout.errors.phoneRequired')).regex(WA_NUMBER, msg('Checkout.errors.phoneFormat'))),
  idNumber: nik,
  dob,
  gender: z.enum(['L', 'P'], { errorMap: () => msg('Checkout.errors.gender') }),
  waConsent: z.enum(['Ya', 'Tidak'], { errorMap: () => msg('Checkout.errors.completeForm') }),
  holders: z.array(holderSchema).min(1, msg('Checkout.errors.completeForm')).max(4, msg('Checkout.errors.completeForm')),
  agreeTerms: z.literal(true, { errorMap: () => msg('Checkout.errors.agreeTerms') }),
  agreeData: z.literal(true, { errorMap: () => msg('Checkout.errors.agreeData') }),
});

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;

/** Satu pesan (sudah diterjemahkan) per field; path digabung titik, mis. "holders.1.idNumber". */
export function checkoutErrors(
  values: CheckoutInput
): { data: CheckoutData; errors: null } | { data: null; errors: Record<string, string> } {
  const result = checkoutSchema.safeParse(values);
  if (result.success) return { data: result.data, errors: null };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join('.') || 'form';
    errors[field] ??= t(issue.message as MessageKey);
  }
  return { data: null, errors };
}

/** Field backend (createOrderSchema) -> field form, untuk VALIDATION_ERROR { field } dari server. */
export function formFieldFromApi(field: string): string {
  const map: Record<string, string> = {
    full_name: 'fullName',
    id_number: 'idNumber',
    birth_date: 'dob',
    wa_consent: 'waConsent',
    agree_terms: 'agreeTerms',
    agree_data: 'agreeData',
  };
  const m = /^holders\.(\d+)\.(full_name|id_number)$/.exec(field);
  if (m) return `holders.${m[1]}.${m[2] === 'full_name' ? 'fullName' : 'idNumber'}`;
  return map[field] ?? field;
}

/** pesan untuk error server per field */
export function messageKeyForApiField(field: string): MessageKey {
  const f = formFieldFromApi(field);
  if (f.endsWith('idNumber')) return 'Checkout.errors.idNumberFormat';
  if (f.endsWith('fullName')) return 'Checkout.errors.fullName';
  if (f === 'phone') return 'Checkout.errors.phoneFormat';
  if (f === 'email') return 'Checkout.errors.emailInvalid';
  if (f === 'dob') return 'Checkout.errors.dobInvalid';
  if (f === 'gender') return 'Checkout.errors.gender';
  if (f === 'agreeTerms') return 'Checkout.errors.agreeTerms';
  if (f === 'agreeData') return 'Checkout.errors.agreeData';
  return 'Checkout.errors.completeForm';
}

export type FieldErrors<K extends string = string> = Partial<Record<K, string>>;

/**
 * Validasi `values` dengan `schema`. Hasil: { data } bila valid, atau { errors } berisi
 * satu pesan (sudah diterjemahkan) per field — field pertama yang gagal pada path teratas.
 */
export function validateForm<S extends z.ZodTypeAny, K extends string = string>(
  schema: S,
  values: unknown
): { data: z.output<S>; errors: null } | { data: null; errors: FieldErrors<K> } {
  const result = schema.safeParse(values);
  if (result.success) return { data: result.data, errors: null };
  const errors: FieldErrors<K> = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? 'form') as K;
    if (!errors[field]) errors[field] = t(issue.message as MessageKey);
  }
  return { data: null, errors };
}
