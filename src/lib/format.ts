const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const angka = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

/** 5648600 -> "Rp 5.648.600" */
export function formatRupiah(n: number): string {
  return rupiah.format(n).replace(/ /g, ' ');
}

/** 5648600 -> "+ Rp 5.648.600" atau "− Rp 5.648.600" */
export function formatSigned(n: number, masuk: boolean): string {
  return (masuk ? '+ ' : '− ') + formatRupiah(Math.abs(n));
}

/** 5648600 -> "5.648.600", dipakai di input nominal */
export function formatAngka(n: number): string {
  return angka.format(n);
}

/** "5.648.600" atau "Rp 5648600" -> 5648600 */
export function parseAngka(s: string): number {
  const digits = s.replace(/[^\d]/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

/** "2026-11-27" -> "27 Nov 2026" */
export function formatTanggal(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(y, m - 1, d));
}

/** "2026-11-27" -> "27 Nov", untuk sumbu grafik yang sempit */
export function formatTanggalPendek(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })
    .format(new Date(y, m - 1, d));
}

/** "2026-11-27" -> "Jumat, 27 November 2026" */
export function formatTanggalPanjang(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

/** "2026-11-01" -> "November 2026" */
export function formatBulan(iso: string): string {
  const [y, m] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })
    .format(new Date(y, m - 1, 1));
}

/**
 * Tanggal hari ini di zona waktu pengguna, sebagai "YYYY-MM-DD".
 *
 * Sengaja tidak memakai toISOString(), karena itu mengubah ke UTC dan membuat
 * transaksi jam 23.00 WIB tercatat di hari berikutnya.
 */
export function hariIni(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "2026-11-27" -> "2026-11-01" */
export function awalBulan(iso: string): string {
  return iso.slice(0, 7) + '-01';
}

const angkaSatuDesimal = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });

/**
 * Rupiah yang dipendekkan untuk label sumbu grafik, misalnya "Rp 6,1 jt".
 * Hanya untuk sumbu; nilai yang dibaca pengguna tetap pakai formatRupiah.
 */
export function formatRupiahRingkas(n: number): string {
  const abs = Math.abs(n);
  const tanda = n < 0 ? '−' : '';
  if (abs >= 1_000_000_000) return `${tanda}Rp ${angkaSatuDesimal.format(abs / 1_000_000_000)} m`;
  if (abs >= 1_000_000) return `${tanda}Rp ${angkaSatuDesimal.format(abs / 1_000_000)} jt`;
  if (abs >= 1_000) return `${tanda}Rp ${angkaSatuDesimal.format(abs / 1_000)} rb`;
  return `${tanda}Rp ${angka.format(abs)}`;
}

/** "2026-11-27" -> "2026-11-30" */
export function akhirBulan(iso: string): string {
  const [y, m] = iso.split('-').map(Number);
  const d = new Date(y, m, 0);
  return `${y}-${String(m).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Rentang satu periode gajian, misalnya "25 Nov 2026 - 24 Des 2026".
 * Periode yang belum ditutup gaji berikutnya ditandai "sampai sekarang".
 */
export function formatRentang(mulai: string, selesai: string): string {
  if (selesai >= '9999-01-01') return `${formatTanggal(mulai)} - sekarang`;
  return `${formatTanggal(mulai)} - ${formatTanggal(selesai)}`;
}

/** Daftar 12 bulan dalam setahun, untuk pemilih bulan. */
export function bulanDalamTahun(tahun: number): string[] {
  return Array.from({ length: 12 }, (_, i) => `${tahun}-${String(i + 1).padStart(2, '0')}-01`);
}
