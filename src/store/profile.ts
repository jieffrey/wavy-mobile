import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { apiGet } from '@/lib/api';
import { useSession } from '@/store/session';
import type { Customer, CustomerProfile } from '@/types/api';

// Profil akun yang sedang login (GET /me), dibagi oleh Akun, Detail Akun & Edit Profil supaya perubahan dari
// Edit Profil langsung terlihat di semua layar tanpa memuat ulang. Selalu data server: setelah PATCH /me,
// hasil server yang disimpan di sini (setProfile), bukan nilai form.

interface ProfileState {
  customerId: number | null;
  data: CustomerProfile | null;
  error: unknown;
  pending: 'load' | 'refresh' | null;
}

let state: ProfileState = { customerId: null, data: null, error: null, pending: null };
const listeners = new Set<() => void>();
let requestId = 0;

function emit(next: Partial<ProfileState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => state;

async function fetchProfile(customerId: number, mode: 'load' | 'refresh') {
  const id = ++requestId;
  const sameAccount = state.customerId === customerId;
  emit({ customerId, data: sameAccount ? state.data : null, error: null, pending: mode });
  try {
    const data = await apiGet<CustomerProfile>('/me');
    if (id === requestId) emit({ data, error: null, pending: null });
  } catch (error) {
    if (id === requestId) emit({ error, pending: null });
  }
}

/** data sesi dari profil server (nama, email, status Lengkapi Profil) */
export const customerOf = (p: CustomerProfile): Customer => ({
  id: p.id,
  name: p.name,
  email: p.email,
  profile_complete: p.profile_complete,
});

/** simpan hasil PATCH /me supaya Akun & Detail Akun ikut berubah */
export function setProfile(profile: CustomerProfile) {
  requestId++; // hasil GET /me yang masih berjalan (data lama) tidak boleh menimpa
  emit({ customerId: profile.id, data: profile, error: null, pending: null });
}

/** dipanggil saat keluar / akun nonaktif */
export function clearProfile() {
  requestId++;
  emit({ customerId: null, data: null, error: null, pending: null });
}

export function useProfile() {
  const { customer, updateCustomer } = useSession();
  const customerId = customer?.id ?? null;
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  const mine = customerId !== null && current.customerId === customerId;

  useEffect(() => {
    if (customerId === null) return;
    if (state.customerId !== customerId || (!state.data && !state.pending && !state.error))
      fetchProfile(customerId, 'load');
  }, [customerId]);

  // nama/email di sesi (dipakai layar lain) disamakan dengan server bila berbeda, mis. diubah dari web
  const data = mine ? current.data : null;
  useEffect(() => {
    if (!data || !customer) return;
    if (
      data.name !== customer.name ||
      data.email !== customer.email ||
      data.profile_complete !== customer.profile_complete
    )
      updateCustomer(customerOf(data));
  }, [data, customer, updateCustomer]);

  const reload = useCallback(
    () => (customerId === null ? Promise.resolve() : fetchProfile(customerId, 'load')),
    [customerId]
  );
  const refresh = useCallback(
    () => (customerId === null ? Promise.resolve() : fetchProfile(customerId, 'refresh')),
    [customerId]
  );

  return {
    profile: data,
    error: mine ? current.error : null,
    loading: customerId !== null && (!mine || current.pending === 'load' || (!current.data && !current.error)),
    refreshing: mine && current.pending === 'refresh',
    reload,
    refresh,
  };
}
