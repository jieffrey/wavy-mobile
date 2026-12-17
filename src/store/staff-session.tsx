import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { ApiError } from '@/lib/api';
import { deviceStorage } from '@/lib/device-storage';
import { setStaffAuthHandler, setStaffToken, type StaffLogin, type StaffProfile } from '@/lib/staff/api';

// Sesi petugas gate (PLAN-v3 §7.3 #1): token + profil disimpan di expo-secure-store supaya app bisa dibuka
// dan dipakai scan tanpa jaringan. Token kedaluwarsa (401) tidak menutup sesi — hanya menandai `needsReauth`,
// karena scan tetap jalan offline; login ulang diminta sebelum sinkron. Akun dinonaktifkan (403 STAFF_INACTIVE)
// menandai `inactive`: data manifest dihapus, antrean scan tetap disimpan untuk disinkron dengan token sync.
const KEY = 'wavy.staff.session';

export type StaffStatus = 'loading' | 'signed-out' | 'signed-in';

type Stored = { token: string; scope: 'full' | 'sync'; staff: StaffProfile };

interface StaffSessionValue {
  status: StaffStatus;
  staff: StaffProfile | null;
  scope: 'full' | 'sync';
  /** token ditolak server (kedaluwarsa); scan offline tetap jalan, sinkron butuh login ulang */
  needsReauth: boolean;
  /** akun dinonaktifkan EO/admin */
  inactive: boolean;
  signIn: (res: StaffLogin) => Promise<void>;
  updateStaff: (staff: StaffProfile) => Promise<void>;
  signOut: () => Promise<void>;
  /** dipanggil penyimpanan offline untuk menghapus data lokal saat sesi berakhir */
  onSignOut: (fn: () => Promise<void>) => () => void;
  onInactive: (fn: () => Promise<void>) => () => void;
}

const StaffSessionContext = createContext<StaffSessionValue | null>(null);

export function useStaffSession() {
  const value = useContext(StaffSessionContext);
  if (!value) throw new Error('useStaffSession must be used inside <StaffSessionProvider>');
  return value;
}

const signOutListeners = new Set<() => Promise<void>>();
const inactiveListeners = new Set<() => Promise<void>>();

export function StaffSessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<StaffStatus>('loading');
  const [stored, setStored] = useState<Stored | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [inactive, setInactive] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await deviceStorage.get(KEY);
        if (raw) {
          const s = JSON.parse(raw) as Stored;
          setStaffToken(s.token);
          setStored(s);
          setInactive(s.scope === 'sync');
          setStatus('signed-in');
          return;
        }
      } catch {
        // storage tidak terbaca: anggap belum login
      }
      setStatus('signed-out');
    })();
  }, []);

  useEffect(() => {
    setStaffAuthHandler((err: ApiError) => {
      if (err.code === 'STAFF_INACTIVE') {
        setInactive(true);
        inactiveListeners.forEach((fn) => void fn());
      } else setNeedsReauth(true);
    });
    return () => setStaffAuthHandler(null);
  }, []);

  const signIn = useCallback(async (res: StaffLogin) => {
    const next: Stored = { token: res.access_token, scope: res.scope, staff: res.staff };
    // akun lain di HP yang sama: data offline akun sebelumnya dibuang dulu
    if (stored && stored.staff.id !== res.staff.id) await Promise.all([...signOutListeners].map((fn) => fn()));
    await deviceStorage.set(KEY, JSON.stringify(next));
    setStaffToken(next.token);
    setStored(next);
    setNeedsReauth(false);
    setInactive(res.inactive);
    if (res.inactive) await Promise.all([...inactiveListeners].map((fn) => fn()));
    setStatus('signed-in');
  }, [stored]);

  const updateStaff = useCallback(async (staff: StaffProfile) => {
    setStored((s) => {
      if (!s) return s;
      const next = { ...s, staff };
      void deviceStorage.set(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const signOut = useCallback(async () => {
    // listener (wipeAll → expo-sqlite) bisa lambat/hang di web — batasi waktu tunggu supaya sesi
    // tetap terhapus dan pengguna tetap dialihkan
    const listeners = Promise.all([...signOutListeners].map((fn) => fn().catch(() => {})));
    await Promise.race([listeners, new Promise((resolve) => setTimeout(resolve, 3000))]);
    await deviceStorage.remove(KEY).catch(() => {});
    setStaffToken(null);
    setStored(null);
    setNeedsReauth(false);
    setInactive(false);
    setStatus('signed-out');
  }, []);

  const onSignOut = useCallback((fn: () => Promise<void>) => {
    signOutListeners.add(fn);
    return () => void signOutListeners.delete(fn);
  }, []);
  const onInactive = useCallback((fn: () => Promise<void>) => {
    inactiveListeners.add(fn);
    return () => void inactiveListeners.delete(fn);
  }, []);

  const value = useMemo(
    () => ({
      status,
      staff: stored?.staff ?? null,
      scope: stored?.scope ?? 'full',
      needsReauth,
      inactive,
      signIn,
      updateStaff,
      signOut,
      onSignOut,
      onInactive,
    }),
    [status, stored, needsReauth, inactive, signIn, updateStaff, signOut, onSignOut, onInactive]
  );
  return <StaffSessionContext.Provider value={value}>{children}</StaffSessionContext.Provider>;
}
