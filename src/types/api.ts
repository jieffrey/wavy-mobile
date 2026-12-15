// Bentuk respons wavy-backend yang dipakai app customer (sama dengan wavy-next/src/types/type.ts).

export interface Customer {
  id: number;
  name: string | null;
  email: string;
  /**
   * Lengkapi Profil sudah selesai (dihitung server: GET /me, verify-otp). false = app hanya membuka layar
   * Lengkapi Profil. undefined = sesi lama sebelum fitur ini; disegarkan dari GET /me saat app dibuka.
   */
  profile_complete?: boolean;
}

/** GET/PATCH /me */
export interface CustomerProfile extends Customer {
  phone: string;
  needs_name: boolean;
  first_name?: string | null;
  last_name?: string | null;
  /** YYYY-MM-DD */
  birth_date?: string | null;
  /** L = laki-laki, P = perempuan */
  gender?: 'L' | 'P' | null;
  /** foto profil (Cloudinary) */
  avatar_url?: string | null;
  profile_complete: boolean;
  /** persetujuan opsional info event & promo */
  marketing_opt_in?: boolean;
}

/** POST /me/avatar/sign: parameter signed upload Cloudinary */
export interface UploadSignature {
  cloud_name: string;
  api_key: string;
  timestamp: number;
  folder: string;
  allowed_formats: string;
  signature: string;
  upload_url: string;
}

export type SalesStatus = 'upcoming' | 'open' | 'closed' | 'sold_out';

export interface Concert {
  id: number;
  title: string;
  category: string;
  venue: string;
  date: string;
  poster_url: string | null;
  banner_url?: string | null;
  status: string;
  artist_name: string;
  min_price: string | number | null;
  remaining: number;
  sales_status?: SalesStatus;
  sales_start_at?: string | null;
  sales_end_at?: string | null;
}

export interface TicketCategory {
  id: number;
  event_id: number;
  name: string;
  price: string | number;
  quota: number;
  sold: number;
  remaining?: number;
  benefits?: string | null;
  sales_status?: SalesStatus;
  /** periode penjualan kategori (v3); null = ikut tenggat event. Kategori nonaktif tidak dikirim backend. */
  sales_start_at?: string | null;
  sales_end_at?: string | null;
  /** 'seat' = pilih kursi bernomor (hanya lewat website); tidak ada = per section */
  selection_mode?: 'section' | 'seat';
}

export interface ConcertDetail extends Concert {
  artist_id: number;
  description: string | null;
  genre: string | null;
  photo_url: string | null;
  bio: string | null;
  countdown_seconds: number;
  terms_conditions?: string | null;
  sales_status: SalesStatus;
  sales_start_at: string | null;
  sales_end_at: string | null;
  /** jam selesai opsional (backend migration 022); null = hanya jam mulai */
  end_date?: string | null;
  /** gambar denah kursi & daftar harga dari EO; null = belum ada */
  seatmap?: { name: string; images: string[] } | null;
  ticket_categories: TicketCategory[];
  /** EO penyelenggara (v3) */
  organizer?: { id: number; name: string };
  /** line up selain headliner (v3) */
  lineup?: { id: number; name: string; genre: string; photo_url: string }[];
  avg_rating: number;
  review_count: number;
}

export type OrderStatus = 'pending_payment' | 'paid' | 'rejected' | 'refunded' | 'expired' | 'cancelled';

export interface Order {
  id: number;
  customer_id: number;
  event_id: number;
  ticket_category_id: number;
  quantity: number;
  total_price: string | number;
  status: OrderStatus;
  expires_at: string | null;
  created_at: string;
  paid_at?: string | null;
  event_title?: string | null;
  category_name?: string | null;
  poster_url?: string | null;
  event_date?: string | null;
  venue?: string | null;
  full_name?: string;
  email?: string;
  phone?: string;
  /** pemegang per tiket dari checkout (NIK selalu ter-mask dari backend) */
  holders?: { position: number; full_name: string; id_number: string }[];
  /** pengembalian dana pesanan ini (GET /orders/history & /orders/:id) */
  refunds?: OrderRefund[];
  /** pengiriman WhatsApp terakhir untuk order ini */
  whatsapp_last?: WhatsAppLog | null;
}

export interface WhatsAppLog {
  id: number;
  template: string;
  status: 'sent' | 'failed';
  error: string;
  created_at: string;
}

/** GET /me/checkout-profile: prefill checkout (NIK utuh hanya untuk pemilik akun) */
export interface CheckoutProfile {
  name: string;
  email: string;
  phone: string;
  id_number: string;
  birth_date: string | null;
  gender: string;
}

export interface Ticket {
  id: number;
  order_id: number;
  owner_id: number;
  qr_code: string;
  is_scanned: boolean;
  event_id: number;
  title: string;
  date: string;
  venue: string;
  category: string;
  poster_url: string | null;
}

export interface CustomerLevel {
  attended_concerts: number;
  level: number;
  level_label: string;
}

export interface NotificationItem {
  id: number;
  customer_id: number;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}

export interface HomepageResponse {
  featured_events: Concert[];
}

/** GET /me/ticket-activities: pembelian (status pesanan) + transfer keluar/masuk, terbaru dulu */
export interface TicketActivity {
  id: string;
  type: 'purchase' | 'transfer_out' | 'transfer_in';
  /** status pesanan (purchase); null untuk transfer */
  status: OrderStatus | null;
  order_id: number;
  ticket_id: number | null;
  quantity: number;
  event_title: string | null;
  category_name: string | null;
  poster_url: string | null;
  /** transfer_out: email penerima; transfer_in: nama/email pengirim */
  counterparty: string | null;
  occurred_at: string;
}

/** pengembalian dana pada pesanan (orders history: refunds); internal_note tidak pernah dikirim */
export interface OrderRefund {
  id: number;
  reason: string;
  amount: number | string;
  created_at: string;
  handled_at: string | null;
  customer_message: string;
}
