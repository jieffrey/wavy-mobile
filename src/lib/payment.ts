import { apiGet, apiPost } from '@/lib/api';
import type { WhatsAppLog } from '@/types/api';

// PAYMENT_MODE backend: simulation = halaman bayar Wavy (POST /payments/:id/simulate), midtrans = Snap di WebView.
export type PaymentMode = 'simulation' | 'midtrans';
export const SIMULATED_METHODS = [
  'va_bca',
  'va_bni',
  'va_bri',
  'va_mandiri',
  'qris',
  'gopay',
  'ovo',
  'dana',
  'shopeepay',
] as const;
export type SimulatedMethod = (typeof SIMULATED_METHODS)[number];

export const getPaymentConfig = () => apiGet<{ mode: PaymentMode; order_expiry_minutes: number }>('/payments/config');

export const simulatePayment = (orderId: number | string, method: SimulatedMethod) =>
  apiPost<{ id: number; status: string }>(`/payments/${orderId}/simulate`, { method });

/** POST /orders/:id/whatsapp/resend (order lunas; rate limit di backend) */
export const resendWhatsApp = (orderId: number | string) =>
  apiPost<WhatsAppLog>(`/orders/${orderId}/whatsapp/resend`);

// Midtrans Snap lewat backend (wavy-next/docs/MIDTRANS.md):
// POST /orders/:id/pay → { token, redirect_url }; GET /orders/:id/payment-status → tanya Midtrans lalu terapkan.

export function createPayment(orderId: number | string) {
  return apiPost<{ token: string; redirect_url: string }>(`/orders/${orderId}/pay`);
}

export function syncPaymentStatus(orderId: number | string) {
  return apiGet<{ status: string; outcome: string }>(`/orders/${orderId}/payment-status`);
}

/**
 * Snap selesai kalau diarahkan ke "finish URL" dengan query Midtrans
 * (order_id=WAVY-...&transaction_status=...). Domain finish URL tergantung dashboard Midtrans,
 * jadi yang dicek isi query-nya, bukan host-nya.
 */
export function isSnapFinishUrl(url: string): boolean {
  return /[?&]transaction_status=/.test(url) && /[?&]order_id=WAVY-/i.test(url);
}

/** Deeplink e-wallet/bank (gojek://, intent://, shopeeid://) harus dibuka di luar WebView. */
export function isExternalScheme(url: string): boolean {
  return !/^(https?|about|data|blob):/i.test(url);
}
