// Ilustrasi maskot empty state Aktivitas Tiket (assets/images/account, tepi transparan sudah dipotong).
// Modul tersendiri tanpa impor lain, supaya aman dipakai dari layar mana pun (tidak ikut urutan muat komponen).
export const ACTIVITY_ART = {
  purchases: require('../../../assets/images/account/ticket-activities-purchases.png') as number,
  transfers: require('../../../assets/images/account/ticket-activities-transfer.png') as number,
  reservationsRefunds: require('../../../assets/images/account/ticket-activities-reservation-refunds.png') as number,
};
