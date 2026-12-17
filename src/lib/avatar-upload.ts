import * as FileSystem from 'expo-file-system/legacy';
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

  const fields: Record<string, string> = {
    api_key: sig.api_key,
    timestamp: String(sig.timestamp),
    folder: sig.folder,
    allowed_formats: sig.allowed_formats,
    signature: sig.signature,
  };

  // HP: upload lewat modul native (lebih andal daripada fetch + FormData untuk file foto di iOS/Android).
  // Gagal jaringan ditampilkan di kolom foto, bukan sebagai "server tidak terjangkau".
  if (Platform.OS !== 'web') {
    let result: FileSystem.FileSystemUploadResult;
    try {
      result = await FileSystem.uploadAsync(sig.upload_url, asset.uri, {
        httpMethod: 'POST',
        uploadType: FileSystem.FileSystemUploadType.MULTIPART,
        fieldName: 'file',
        mimeType: mime,
        parameters: fields,
      });
    } catch {
      throw new AvatarUploadError('failed');
    }
    let url: unknown;
    try {
      url = (JSON.parse(result.body) as { secure_url?: unknown }).secure_url;
    } catch {
      url = undefined;
    }
    if (result.status < 200 || result.status >= 300 || typeof url !== 'string') throw new AvatarUploadError('failed');
    return url;
  }

  const form = new FormData();
  if (asset.file) form.append('file', asset.file);
  else form.append('file', await (await fetch(asset.uri)).blob(), asset.fileName || 'avatar');
  for (const [k, v] of Object.entries(fields)) form.append(k, v);

  let res: Response;
  try {
    res = await fetch(sig.upload_url, { method: 'POST', body: form });
  } catch {
    throw new AvatarUploadError('failed');
  }
  const body = (await res.json().catch(() => null)) as { secure_url?: unknown } | null;
  if (!res.ok || typeof body?.secure_url !== 'string') throw new AvatarUploadError('failed');
  return body.secure_url;
}
