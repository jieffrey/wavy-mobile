import type { ImagePickerAsset } from 'expo-image-picker';
import { Platform } from 'react-native';

import { apiPost, ApiError } from '@/lib/api';
import type { UploadSignature } from '@/types/api';

// Foto profil: sama dengan web (wavy-next halaman Informasi Personal). Backend menandatangani parameter upload
// (POST /me/avatar/sign, folder wavy/customers, format jpg/jpeg/png/webp), file dikirim langsung dari HP ke
// Cloudinary, lalu secure_url disimpan lewat PATCH /me { avatar_url }.

const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};
export const AVATAR_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const extOf = (name: string | null | undefined) => /\.([a-z0-9]+)(?:\?.*)?$/i.exec(name ?? '')?.[1]?.toLowerCase();

/** MIME foto yang dipilih bila PNG/JPG/WebP; null = format lain (HEIC, GIF, ...) */
export function avatarMimeType(asset: ImagePickerAsset): string | null {
  const raw = asset.mimeType?.toLowerCase();
  const mime = raw === 'image/jpg' ? 'image/jpeg' : raw;
  if (mime) return AVATAR_MIME_TYPES.includes(mime) ? mime : null;
  const ext = extOf(asset.fileName) ?? extOf(asset.uri);
  return ext ? (MIME_BY_EXT[ext] ?? null) : null;
}

export class AvatarUploadError extends Error {
  constructor(public reason: 'unavailable' | 'failed') {
    super(reason);
  }
}

export async function uploadAvatar(asset: ImagePickerAsset, mime: string): Promise<string> {
  let sig: UploadSignature;
  try {
    sig = await apiPost<UploadSignature>('/me/avatar/sign');
  } catch (err) {
    // 503 UPLOAD_NOT_CONFIGURED: Cloudinary belum diatur di backend
    if (err instanceof ApiError && err.status === 503) throw new AvatarUploadError('unavailable');
    throw err;
  }

  const form = new FormData();
  const ext = Object.entries(MIME_BY_EXT).find(([, m]) => m === mime)?.[0] ?? 'jpg';
  const name = asset.fileName || `avatar.${ext}`;
  if (Platform.OS === 'web' && asset.file) form.append('file', asset.file);
  // React Native: { uri, name, type } dikirim sebagai file multipart
  else form.append('file', { uri: asset.uri, name, type: mime } as unknown as Blob);
  form.append('api_key', sig.api_key);
  form.append('timestamp', String(sig.timestamp));
  form.append('folder', sig.folder);
  form.append('allowed_formats', sig.allowed_formats);
  form.append('signature', sig.signature);

  let res: Response;
  try {
    res = await fetch(sig.upload_url, { method: 'POST', body: form });
  } catch {
    throw new ApiError(0, 'Network request failed');
  }
  const body = (await res.json().catch(() => null)) as { secure_url?: unknown } | null;
  if (!res.ok || typeof body?.secure_url !== 'string') throw new AvatarUploadError('failed');
  return body.secure_url;
}
