import { useBulan } from '../lib/bulan';
import { formatRentang } from '../lib/format';
import { useBatasPeriode } from '../lib/queries';

/**
 * Rentang tanggal periode yang sedang dilihat, misalnya "25 Nov 2026 - 24 Des 2026".
 *
 * Satu periode tidak lagi sama dengan bulan kalender: ia dimulai saat gaji istri
 * dicatat. Tanpa keterangan ini, "Desember" di judul halaman jadi menyesatkan,
 * karena isinya sebagian jatuh di November.
 */
export function RentangPeriode() {
  const bulan = useBulan();
  const batas = useBatasPeriode(bulan);

  if (!batas.data) return null;

  return (
    <span style={{ color: 'var(--color-text-tertiary)' }}>
      {formatRentang(batas.data.start_on, batas.data.end_on)}
    </span>
  );
}
