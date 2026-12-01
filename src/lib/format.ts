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

/** Daftar 12 bulan dalam setahun, untuk pemilih bulan. */
export function bulanDalamTahun(tahun: number): string[] {
  return Array.from({ length: 12 }, (_, i) => `${tahun}-${String(i + 1).padStart(2, '0')}-01`);
}
