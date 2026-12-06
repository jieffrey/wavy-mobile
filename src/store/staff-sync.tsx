import NetInfo from '@react-native-community/netinfo';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { pendingCount } from '@/lib/staff/db';
import { syncNow, type SyncSummary } from '@/lib/staff/sync';
import { useStaffSession } from '@/store/staff-session';

// Sinkron otomatis (PLAN-v3 §7.1 langkah 3): saat jaringan tersambung kembali, saat app aktif, dan tiap
// 20 detik selama antrean tidak kosong; plus tombol "Sinkron sekarang". Token kedaluwarsa menghentikan
// sinkron sampai login ulang (antrean tetap aman di HP).
const INTERVAL_MS = 20_000;

type SyncState = {
  online: boolean;
  syncing: boolean;
  pending: number;
  lastSyncAt: number | null;
  lastSummary: SyncSummary | null;
  lastError: string | null;
  /** pemicu muat ulang layar yang menampilkan data lokal setelah sinkron */
  version: number;
  syncNow: () => Promise<void>;
  refreshPending: () => void;
};

const Ctx = createContext<SyncState | null>(null);

export function useStaffSync() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStaffSync must be used inside <StaffSyncProvider>');
  return v;
}

export function StaffSyncProvider({ children }: { children: ReactNode }) {
  const session = useStaffSession();
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [pending, setPending] = useState(0);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [lastSummary, setLastSummary] = useState<SyncSummary | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const blocked = session.needsReauth;
  const blockedRef = useRef(blocked);
  useEffect(() => {
    blockedRef.current = blocked;
  }, [blocked]);

  const refreshPending = useCallback(() => {
    pendingCount().then(setPending, () => {});
  }, []);

  const run = useCallback(async () => {
    if (blockedRef.current) return;
    setSyncing(true);
    try {
      const summary = await syncNow({ refreshManifests: !session.inactive });
      setLastSummary(summary);
      setLastSyncAt(Date.now());
      setLastError(null);
      setVersion((v) => v + 1);
    } catch (err) {
      // jaringan putus: diam, dicoba lagi otomatis; 401 ditangani banner login ulang
      if (!(err instanceof ApiError && (err.status === 0 || err.status === 401))) setLastError(errorMessage(err));
    } finally {
      setSyncing(false);
      refreshPending();
    }
  }, [session.inactive, refreshPending]);

  // jaringan kembali -> sinkron
  useEffect(() => {
    let wasOnline = true;
    const unsub = NetInfo.addEventListener((s) => {
      const now = !!s.isConnected && s.isInternetReachable !== false;
      setOnline(now);
      if (now && !wasOnline) void run();
      wasOnline = now;
    });
    return unsub;
  }, [run]);

  // app aktif lagi / login ulang berhasil -> sinkron
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void run();
    });
    return () => sub.remove();
  }, [run]);
  useEffect(() => {
    if (!blocked) {
      const id = setTimeout(() => void run(), 0);
      return () => clearTimeout(id);
    }
  }, [blocked, run]);

  // tiap 20 detik selama ada antrean
  useEffect(() => {
    const id = setInterval(() => {
      pendingCount().then(
        (n) => {
          setPending(n);
          if (n > 0 && online && !blockedRef.current) void run();
        },
        () => {}
      );
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, [online, run]);

  const value = useMemo(
    () => ({ online, syncing, pending, lastSyncAt, lastSummary, lastError, version, syncNow: run, refreshPending }),
    [online, syncing, pending, lastSyncAt, lastSummary, lastError, version, run, refreshPending]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
