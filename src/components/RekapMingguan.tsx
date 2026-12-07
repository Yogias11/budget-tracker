import { useMemo, useState } from 'react';
import { formatRupiah, formatRupiahRingkas, formatTanggalPendek, hariIni } from '../lib/format';
import type { TransactionRow } from '../lib/database.types';

/**
 * Pemasukan dan pengeluaran dipecah per minggu.
 *
 * Mingguannya dihitung dari tanggal gajian, bukan dari Senin kalender: minggu 1
 * adalah tujuh hari pertama sejak gaji istri masuk. Itu yang cocok dengan cara
 * uangnya benar-benar dipakai — "sudah habis berapa sejak gajian" — dan
 * konsisten dengan periode yang dipakai seluruh aplikasi ini.
 *
 * Dua grafik terpisah, bukan satu grafik berisi dua batang berdampingan.
 * Alasannya bukan selera: hijau dan merah di token aplikasi ini hanya terpaut
 * jarak warna 5.0 pada penglihatan deutan, jauh di bawah ambang 8, jadi dua
 * batang bersebelahan tidak bisa dibedakan sebagian pembaca. Dipisah begini
 * tiap grafik hanya punya satu warna, dan skalanya disamakan supaya tinggi
 * batang di kiri dan kanan tetap bisa dibandingkan langsung.
 */

const TINGGI_TRACK = 120;
const LEBAR_BATANG = 24;

function tambahHari(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(y, m - 1, d + n);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
}

export interface Minggu {
  ke: number;
  mulai: string;
  selesai: string;
  pemasukan: number;
  pengeluaran: number;
  saving: number;
}

export function hitungMinggu(
  mulai: string,
  selesai: string,
  transaksi: TransactionRow[],
): Minggu[] {
  // Periode berjalan belum punya penutup, jadi berhenti di hari ini — kecuali
  // ada transaksi bertanggal maju, yang tetap harus ikut terhitung supaya
  // totalnya cocok dengan kartu statistik di atasnya.
  const terakhirTx = transaksi.reduce((a, t) => (t.occurred_on > a ? t.occurred_on : a), '');
  const sejauh = terakhirTx > hariIni() ? terakhirTx : hariIni();
  const batas = selesai > sejauh ? (sejauh > mulai ? sejauh : mulai) : selesai;

  const hasil: Minggu[] = [];
  let kursor = mulai;
  let ke = 1;

  while (kursor <= batas && ke <= 53) {
    const akhirMinggu = tambahHari(kursor, 6);
    const tutup = akhirMinggu > batas ? batas : akhirMinggu;

    const dalam = transaksi.filter((t) => t.occurred_on >= kursor && t.occurred_on <= tutup);
    const jumlah = (jenis: string) =>
      dalam.filter((t) => t.kind === jenis).reduce((a, t) => a + t.amount, 0);

    hasil.push({
      ke,
      mulai: kursor,
      selesai: tutup,
      pemasukan: jumlah('pemasukan'),
      pengeluaran: jumlah('pengeluaran'),
      saving: jumlah('saving'),
    });

    kursor = tambahHari(kursor, 7);
    ke += 1;
  }

  return hasil;
}

function Kolom({
  minggu,
  nilai,
  maks,
  warna,
  labelTetap,
  disorot,
  onSorot,
}: {
  minggu: Minggu;
  nilai: number;
  maks: number;
  warna: string;
  labelTetap: boolean;
  disorot: boolean;
  onSorot: (v: boolean) => void;
}) {
  const tinggi = maks > 0 && nilai > 0 ? Math.max(3, (nilai / maks) * TINGGI_TRACK) : 0;
  const tampilkanNilai = labelTetap || disorot;

  return (
    <div
      style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 0 }}
      onPointerEnter={() => onSorot(true)}
      onPointerLeave={() => onSorot(false)}
      onFocus={() => onSorot(true)}
      onBlur={() => onSorot(false)}
      tabIndex={0}
    >
      <span
        className="tnum"
        style={{
          fontSize: 11,
          lineHeight: '15px',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          color: 'var(--color-text-primary)',
          visibility: tampilkanNilai ? 'visible' : 'hidden',
        }}
      >
        {formatRupiahRingkas(nilai)}
      </span>

      <span
        style={{
          height: TINGGI_TRACK,
          width: '100%',
          maxWidth: LEBAR_BATANG,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
      >
        <span
          style={{
            display: 'block',
            width: '100%',
            height: tinggi,
            borderRadius: '4px 4px 0 0',
            background: warna,
            opacity: disorot ? 0.82 : 1,
            transition: 'opacity 120ms',
          }}
        />
      </span>

      <span style={{ fontSize: 11, lineHeight: '15px', color: 'var(--color-text-tertiary)', whiteSpace: 'nowrap' }}>
        M{minggu.ke}
      </span>
    </div>
  );
}

function Grafik({
  judul,
  emoji,
  minggu,
  ambil,
  maks,
  warna,
}: {
  judul: string;
  emoji: string;
  minggu: Minggu[];
  ambil: (m: Minggu) => number;
  maks: number;
  warna: string;
}) {
  const [sorot, setSorot] = useState<number | null>(null);
  const tertinggi = minggu.reduce((a, m) => (ambil(m) > ambil(a) ? m : a), minggu[0]);

  return (
    <div style={{ flex: '1 1 260px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <span style={{ fontWeight: 600, fontSize: 13 }}>
        <span aria-hidden="true">{emoji}</span> {judul}
      </span>
      <div
        role="img"
        aria-label={`${judul} per minggu. Angka lengkapnya ada di tabel di bawah.`}
        style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}
      >
        {minggu.map((m) => (
          <Kolom
            key={m.ke}
            minggu={m}
            nilai={ambil(m)}
            maks={maks}
            warna={warna}
            labelTetap={m.ke === tertinggi.ke && ambil(m) > 0}
            disorot={sorot === m.ke}
            onSorot={(v) => setSorot(v ? m.ke : null)}
          />
        ))}
      </div>
    </div>
  );
}

export function RekapMingguan({
  mulai,
  selesai,
  transaksi,
}: {
  mulai: string;
  selesai: string;
  transaksi: TransactionRow[];
}) {
  const minggu = useMemo(
    () => hitungMinggu(mulai, selesai, transaksi),
    [mulai, selesai, transaksi],
  );

  if (minggu.length === 0) return null;

  // Satu skala untuk kedua grafik, supaya tinggi batangnya bisa dibandingkan.
  const maks = Math.max(0, ...minggu.map((m) => Math.max(m.pemasukan, m.pengeluaran)));

  const sel = (m: Minggu) => m.pemasukan - m.pengeluaran - m.saving;
  const adaSaving = minggu.some((m) => m.saving > 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
        <Grafik
          judul="Pemasukan"
          emoji="💰"
          minggu={minggu}
          ambil={(m) => m.pemasukan}
          maks={maks}
          warna="var(--color-icon-success)"
        />
        <Grafik
          judul="Pengeluaran"
          emoji="🧾"
          minggu={minggu}
          ambil={(m) => m.pengeluaran}
          maks={maks}
          warna="var(--color-icon-danger)"
        />
      </div>

      <div className="table-scroll">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <caption className="sr-only">
            Pemasukan, pengeluaran dan saving tiap minggu sejak tanggal gajian
          </caption>
          <thead>
            <tr>
              <th scope="col" style={th('left')}>Minggu</th>
              <th scope="col" style={th('right')}>Masuk</th>
              <th scope="col" style={th('right')}>Keluar</th>
              {adaSaving ? <th scope="col" style={th('right')}>Saving</th> : null}
              <th scope="col" style={th('right')}>Selisih</th>
            </tr>
          </thead>
          <tbody>
            {minggu.map((m) => (
              <tr key={m.ke} style={{ borderTop: '1px solid var(--color-border-subtle)' }}>
                <th scope="row" style={{ ...td('left'), fontWeight: 500 }}>
                  Minggu {m.ke}
                  <span style={{ display: 'block', fontSize: 11, color: 'var(--color-text-tertiary)' }}>
                    {formatTanggalPendek(m.mulai)} – {formatTanggalPendek(m.selesai)}
                  </span>
                </th>
                <td className="tnum" style={{ ...td('right'), color: m.pemasukan ? 'var(--color-text-success)' : 'var(--color-text-tertiary)' }}>
                  {m.pemasukan ? formatRupiah(m.pemasukan) : '—'}
                </td>
                <td className="tnum" style={{ ...td('right'), color: m.pengeluaran ? undefined : 'var(--color-text-tertiary)' }}>
                  {m.pengeluaran ? formatRupiah(m.pengeluaran) : '—'}
                </td>
                {adaSaving ? (
                  <td className="tnum" style={{ ...td('right'), color: m.saving ? undefined : 'var(--color-text-tertiary)' }}>
                    {m.saving ? formatRupiah(m.saving) : '—'}
                  </td>
                ) : null}
                <td
                  className="tnum"
                  style={{ ...td('right'), fontWeight: 600, color: sel(m) < 0 ? 'var(--color-text-danger)' : undefined }}
                >
                  {formatRupiah(sel(m))}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: '1px solid var(--color-border-default)' }}>
              <th scope="row" style={{ ...td('left'), fontWeight: 600 }}>Total</th>
              <td className="tnum" style={{ ...td('right'), fontWeight: 600, color: 'var(--color-text-success)' }}>
                {formatRupiah(minggu.reduce((a, m) => a + m.pemasukan, 0))}
              </td>
              <td className="tnum" style={{ ...td('right'), fontWeight: 600 }}>
                {formatRupiah(minggu.reduce((a, m) => a + m.pengeluaran, 0))}
              </td>
              {adaSaving ? (
                <td className="tnum" style={{ ...td('right'), fontWeight: 600 }}>
                  {formatRupiah(minggu.reduce((a, m) => a + m.saving, 0))}
                </td>
              ) : null}
              <td className="tnum" style={{ ...td('right'), fontWeight: 700 }}>
                {formatRupiah(minggu.reduce((a, m) => a + sel(m), 0))}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function th(rata: 'left' | 'right'): React.CSSProperties {
  return {
    textAlign: rata,
    padding: '6px 8px 6px 0',
    fontWeight: 500,
    fontSize: 12,
    color: 'var(--color-text-secondary)',
    whiteSpace: 'nowrap',
  };
}

function td(rata: 'left' | 'right'): React.CSSProperties {
  return { textAlign: rata, padding: '8px 8px 8px 0', whiteSpace: 'nowrap' };
}
