import { describe, expect, test } from 'bun:test';

import { checkoutErrors, formFieldFromApi, maskNik, normalizeWaNumber } from '../validation';

// Aturan sama dengan web (wavy-next src/lib/checkout-schema.ts) dan backend (createOrderSchema).
const valid = {
  fullName: 'Pembeli Demo',
  email: 'pembeli@example.com',
  phone: '0812 3456 7890',
  idNumber: '3201234567890001',
  dob: { day: '12', month: '4', year: '1999' },
  gender: 'L' as const,
  waConsent: 'Ya' as const,
  holders: [
    { fullName: 'Pembeli Demo', idNumber: '3201234567890001' },
    { fullName: 'Teman Demo', idNumber: '3201 2345 6789 0002' },
  ],
  agreeTerms: true as const,
  agreeData: true as const,
};

describe('checkout mobile', () => {
  test('nomor WA dinormalisasi ke 628', () => {
    expect(normalizeWaNumber('0812-3456-7890')).toBe('6281234567890');
    expect(normalizeWaNumber('+62 812 3456 7890')).toBe('6281234567890');
    expect(normalizeWaNumber('6281234567890')).toBe('6281234567890');
  });

  test('data valid -> payload siap kirim (WA 628, tanggal ISO, NIK tanpa spasi)', () => {
    const r = checkoutErrors(valid);
    expect(r.errors).toBeNull();
    expect(r.data?.phone).toBe('6281234567890');
    expect(r.data?.dob).toBe('1999-04-12');
    expect(r.data?.holders[1].idNumber).toBe('3201234567890002');
  });

  test('error per field, termasuk pemegang tiket ke-n', () => {
    const r = checkoutErrors({
      ...valid,
      phone: '0212345678',
      idNumber: '123',
      holders: [valid.holders[0], { fullName: '', idNumber: '12' }],
      agreeData: false as unknown as true,
    });
    expect(Object.keys(r.errors ?? {}).sort()).toEqual(
      ['agreeData', 'holders.1.fullName', 'holders.1.idNumber', 'idNumber', 'phone'].sort()
    );
  });

  test('tanggal lahir masa depan / tidak ada ditolak', () => {
    expect(checkoutErrors({ ...valid, dob: { day: '31', month: '2', year: '2000' } }).errors?.dob).toBeTruthy();
    expect(checkoutErrors({ ...valid, dob: { day: '1', month: '1', year: '2999' } }).errors?.dob).toBeTruthy();
  });

  test('field error server dipetakan ke field form', () => {
    expect(formFieldFromApi('holders.1.id_number')).toBe('holders.1.idNumber');
    expect(formFieldFromApi('birth_date')).toBe('dob');
    expect(maskNik('3201234567890001')).toBe('3201********0001');
  });
});
