// Jumlah scan yang belum tersinkron (untuk peringatan sebelum keluar).
// Penyimpanan offline belum ada di tahap ini, jadi selalu 0; diganti saat antrean scan ditambahkan.
export async function pendingScanCount(): Promise<number> {
  return 0;
}
