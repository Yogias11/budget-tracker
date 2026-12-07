import { useMemo, useState } from 'react';
import {
  formatRupiah,
  formatRupiahRingkas,
  formatSigned,
  formatTanggalPendek,
  hariIni,
} from '../lib/format';
import { emojiKategori } from '../lib/emoji';
import type { TransactionRow } from '../lib/database.types';

/**
 * Pemasukan dan pengeluaran dipecah per minggu kalender, Senin sampai Minggu.
 *
 * Minggu pertama dan terakhir biasanya terpotong, karena periode gajian jarang
 * mulai tepat hari Senin. Minggu 1 berjalan dari tanggal gajian sampai Minggu
 * terdekat; minggu terakhir berhenti di penutup periode.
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

/** Hari Minggu pada pekan yang memuat tanggal ini. */
function hariMinggu(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const hari = new Date(y, m - 1, d).getDay(); // 0 = Minggu, 1 = Senin ... 6 = Sabtu
  return tambahHari(iso, hari === 0 ? 0 : 7 - hari);
}

export interface Minggu {
  ke: number;
  mulai: string;
  selesai: string;
  pemasukan: number;
  pengeluaran: number;
  saving: number;
  isi: TransactionRow[];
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
    const pekan = hariMinggu(kursor);
    const tutup = pekan > batas ? batas : pekan;

    const isi = transaksi
      .filter((t) => t.occurred_on >= kursor && t.occurred_on <= tutup)
      .sort((a, b) =>
        a.occurred_on === b.occurred_on
          ? (b.created_at ?? '').localeCompare(a.created_at ?? '')
          : b.occurred_on.localeCompare(a.occurred_on),
      );

    const jumlah = (jenis: string) =>
      isi.filter((t) => t.kind === jenis).reduce((a, t) => a + t.amount, 0);

    hasil.push({
      ke,
      mulai: kursor,
      selesai: tutup,
      pemasukan: jumlah('pemasukan'),
      pengeluaran: jumlah('pengeluaran'),
      saving: jumlah('saving'),
      isi,
    });

    kursor = tambahHari(tutup, 1);
    ke += 1;
  }

  return hasil;
}

/** "25 Nov – 29 Nov", dipendekkan jadi "25 – 29 Nov" kalau bulannya sama. */
function rentang(mulai: string, selesai: string): string {
  if (mulai === selesai) return formatTanggalPendek(mulai);
  const a = formatTanggalPendek(mulai);
  const b = formatTanggalPendek(selesai);
  const bulanSama = mulai.slice(0, 7) === selesai.slice(0, 7);
  return bulanSama ? `${a.split(' ')[0]} – ${b}` : `${a} – ${b}`;
}

function Kolom({
  minggu,
  nilai,
  maks,
  warna,
  labelTetap,
  terpilih,
  onPilih,
}: {
  minggu: Minggu;
  nilai: number;
  maks: number;
  warna: string;
  labelTetap: boolean;
  terpilih: boolean;
  onPilih: () => void;
}) {
  const [sorot, setSorot] = useState(false);
  const tinggi = maks > 0 && nilai > 0 ? Math.max(3, (nilai / maks) * TINGGI_TRACK) : 0;
  const tampilkanNilai = labelTetap || sorot || terpilih;

  return (
    <button
      type="button"
      onClick={onPilih}
      onPointerEnter={() => setSorot(true)}
      onPointerLeave={() => setSorot(false)}
      aria-pressed={terpilih}
      aria-label={`Minggu ${minggu.ke}, ${rentang(minggu.mulai, minggu.selesai)}, ${formatRupiah(nilai)}. Klik untuk melihat rinciannya.`}
      style={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        padding: '4px 2px',
        border: 0,
        borderRadius: 8,
        background: terpilih ? 'var(--color-bg-brand-subtle)' : 'transparent',
        cursor: 'pointer',
      }}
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
            opacity: sorot && !terpilih ? 0.82 : 1,
            transition: 'opacity 120ms',
          }}
        />
      </span>

      <span style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
        <span
          style={{
            fontSize: 11,
            lineHeight: '14px',
            fontWeight: terpilih ? 600 : 500,
            color: terpilih ? 'var(--color-text-brand)' : 'var(--color-text-secondary)',
          }}
        >
          M{minggu.ke}
        </span>
        <span style={{ fontSize: 10, lineHeight: '13px', color: 'var(--color-text-tertiary)' }}>
          {formatTanggalPendek(minggu.mulai)}
        </span>
      </span>
    </button>
  );
}

function Grafik({
  judul,
  emoji,
  minggu,
  ambil,
  maks,
  warna,
  terpilih,
  onPilih,
}: {
  judul: string;
  emoji: string;
  minggu: Minggu[];
  ambil: (m: Minggu) => number;
  maks: number;
  warna: string;
  terpilih: number | null;
  onPilih: (ke: number) => void;
}) {
  const tertinggi = minggu.reduce((a, m) => (ambil(m) > ambil(a) ? m : a), minggu[0]);

  return (
    <div style={{ flex: '1 1 260px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <span style={{ fontWeight: 600, fontSize: 13 }}>
        <span aria-hidden="true">{emoji}</span> {judul}
      </span>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6 }}>
        {minggu.map((m) => (
          <Kolom
            key={m.ke}
            minggu={m}
            nilai={ambil(m)}
            maks={maks}
            warna={warna}
            labelTetap={m.ke === tertinggi.ke && ambil(m) > 0}
            terpilih={terpilih === m.ke}
            onPilih={() => onPilih(m.ke)}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Catatan transaksi bisa panjang, dan tabel ini lebarnya mengikuti isi.
 * Tanpa pembatas, satu catatan panjang melebarkan seluruh tabel.
 */
const potong: React.CSSProperties = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

/** Daftar transaksi satu minggu, muncul saat minggunya diklik. */
function Rincian({ minggu }: { minggu: Minggu }) {
  if (minggu.isi.length === 0) {
    return (
      <p style={{ padding: '12px 0', fontSize: 13, color: 'var(--color-text-secondary)' }}>
        Tidak ada transaksi pada {rentang(minggu.mulai, minggu.selesai)}.
      </p>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '12px 0 4px' }}>
      <span style={{ fontWeight: 600, fontSize: 12, color: 'var(--color-text-secondary)' }}>
        {minggu.isi.length} transaksi pada {rentang(minggu.mulai, minggu.selesai)}
      </span>

      {minggu.isi.map((t) => {
        const masuk = t.kind === 'pemasukan';
        const transfer = t.kind === 'transfer';
        return (
          <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              aria-hidden="true"
              style={{ fontSize: 16, lineHeight: '20px', flexShrink: 0, width: 20, textAlign: 'center' }}
            >
              {emojiKategori(t.categories?.name, t.kind)}
            </span>
            <span style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 500, ...potong }}>
                {transfer ? 'Transfer antar akun' : (t.categories?.name ?? '—')}
              </span>
              <span style={{ fontSize: 11, color: 'var(--color-text-secondary)', ...potong }}>
                {formatTanggalPendek(t.occurred_on)}
                {t.accounts?.name ? ` · ${t.accounts.name}` : ''}
                {t.note ? ` · ${t.note}` : ''}
              </span>
            </span>
            <span
              className="tnum"
              style={{
                fontSize: 13,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                color: masuk ? 'var(--color-text-success)' : undefined,
              }}
            >
              {transfer ? formatRupiah(t.amount) : formatSigned(t.amount, masuk)}
            </span>
          </div>
        );
      })}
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
  const [terpilih, setTerpilih] = useState<number | null>(null);

  const minggu = useMemo(
    () => hitungMinggu(mulai, selesai, transaksi),
    [mulai, selesai, transaksi],
  );

  if (minggu.length === 0) return null;

  // Satu skala untuk kedua grafik, supaya tinggi batangnya bisa dibandingkan.
  const maks = Math.max(0, ...minggu.map((m) => Math.max(m.pemasukan, m.pengeluaran)));

  const sel = (m: Minggu) => m.pemasukan - m.pengeluaran - m.saving;
  const adaSaving = minggu.some((m) => m.saving > 0);
  const jumlahKolom = adaSaving ? 5 : 4;
  const pilih = (ke: number) => setTerpilih((s) => (s === ke ? null : ke));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
        <Grafik
          judul="Pemasukan" emoji="💰" minggu={minggu} ambil={(m) => m.pemasukan}
          maks={maks} warna="var(--color-icon-success)" terpilih={terpilih} onPilih={pilih}
        />
        <Grafik
          judul="Pengeluaran" emoji="🧾" minggu={minggu} ambil={(m) => m.pengeluaran}
          maks={maks} warna="var(--color-icon-danger)" terpilih={terpilih} onPilih={pilih}
        />
      </div>

      <div className="table-scroll">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <caption className="sr-only">
            Pemasukan, pengeluaran dan saving tiap minggu. Tiap baris bisa dibuka untuk
            melihat transaksinya.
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
            {minggu.map((m) => {
              const buka = terpilih === m.ke;
              return [
                <tr
                  key={m.ke}
                  style={{
                    borderTop: '1px solid var(--color-border-subtle)',
                    background: buka ? 'var(--color-bg-brand-subtle)' : undefined,
                  }}
                >
                  <th scope="row" style={{ ...td('left'), fontWeight: 500, padding: 0 }}>
                    <button
                      type="button"
                      onClick={() => pilih(m.ke)}
                      aria-expanded={buka}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                        minHeight: 44, padding: '8px 8px 8px 0', border: 0,
                        background: 'transparent', textAlign: 'left', cursor: 'pointer',
                        font: 'inherit', color: 'inherit',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          flexShrink: 0, fontSize: 10, lineHeight: 1,
                          color: 'var(--color-text-secondary)',
                          transform: buka ? 'rotate(90deg)' : 'none',
                          transition: 'transform 120ms',
                        }}
                      >
                        ▶
                      </span>
                      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontWeight: 600 }}>Minggu {m.ke}</span>
                        <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--color-text-secondary)' }}>
                          {rentang(m.mulai, m.selesai)}
                          {m.isi.length ? ` · ${m.isi.length} transaksi` : ' · kosong'}
                        </span>
                      </span>
                    </button>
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
                </tr>,

                buka ? (
                  <tr key={`${m.ke}-rincian`} style={{ background: 'var(--color-bg-brand-subtle)' }}>
                    <td colSpan={jumlahKolom} style={{ padding: '0 8px 8px 0', maxWidth: 0 }}>
                      <Rincian minggu={m} />
                    </td>
                  </tr>
                ) : null,
              ];
            })}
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
