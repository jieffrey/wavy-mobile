// Klien API mode staff (petugas gate): token terpisah dari sesi pelanggan.
// Berbeda dengan lib/api.ts, 401 TIDAK langsung mengeluarkan staff: sesi & data offline tetap dipakai
// untuk scan (PLAN-v3 §7.3 #1); app cukup meminta login ulang sebelum sinkron.
import { ApiError, parseApiError } from '@/lib/api';

const API_BASE = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
const TIMEOUT_MS = 15000;

let staffToken: string | null = null;
let onStaffAuthProblem: ((err: ApiError) => void) | null = null;

export function setStaffToken(token: string | null) {
  staffToken = token;
}

/** Dipanggil untuk 401 (token kedaluwarsa) dan 403 STAFF_INACTIVE (akun dinonaktifkan). */
export function setStaffAuthHandler(handler: ((err: ApiError) => void) | null) {
  onStaffAuthProblem = handler;
}

export async function staffApi<T>(path: string, init?: RequestInit & { token?: string }): Promise<T> {
  if (!API_BASE) throw new ApiError(0, 'EXPO_PUBLIC_API_URL is not set', 'MISSING_API_URL');
  const token = init?.token ?? staffToken;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, 'Network request failed');
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!res.ok) {
    const err = parseApiError(res.status, body);
    if (token && token === staffToken && (res.status === 401 || err.code === 'STAFF_INACTIVE')) onStaffAuthProblem?.(err);
    throw err;
  }
  return body as T;
}

export const staffGet = <T>(path: string) => staffApi<T>(path);
export const staffPost = <T>(path: string, data?: unknown) =>
  staffApi<T>(path, { method: 'POST', body: data === undefined ? undefined : JSON.stringify(data) });
export const staffPatch = <T>(path: string, data?: unknown) =>
  staffApi<T>(path, { method: 'PATCH', body: data === undefined ? undefined : JSON.stringify(data) });

// ---------- bentuk respons /staff/* (wavy-backend src/modules/staff) ----------

export type StaffProfile = { id: number; name: string; email: string; is_active: boolean; organizer: { id: number; name: string } };

export type StaffLogin = {
  access_token: string;
  scope: 'full' | 'sync';
  inactive: boolean;
  deactivated_at: string | null;
  staff: StaffProfile;
};

export type StaffEvent = {
  id: number;
  title: string;
  date: string;
  venue: string;
  poster_url: string;
  banner_url: string;
  organizer_name: string;
  ends_at: string;
  tickets: number;
  checked_in: number;
};
