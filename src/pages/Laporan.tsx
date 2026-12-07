import { Link } from 'react-router-dom';
import { useBulan } from '../lib/bulan';
import { formatBulan, formatRupiah } from '../lib/format';
import {
  useBatasPeriode, useBudget, useCategories, useRekapKategori, useRekapMetode,
  useRingkasanBulan, useTransactions,
} from '../lib/queries';
import { PilihBulan } from '../components/PilihBulan';
import { RentangPeriode } from '../components/RentangPeriode';
import { RekapMingguan } from '../components/RekapMingguan';
import { DaftarBudget, gabungBudget } from '../components/DaftarBudget';
import { Button, Card, KeadaanKosong, Memuat, StatTile } from '../components/ui';

/**
 * Warna untuk metode pembayaran. Urutan tetap, tidak pernah diputar, dan
 * sudah lolos uji keterbacaan untuk buta warna (biru → merah → ungu).
 */
const warnaMetode = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

export function Laporan() {
  const bulan = useBulan();
  const ringkasan = useRingkasanBulan(bulan);
  const rekap = useRekapKategori(bulan);
  const metode = useRekapMetode(bulan);
  const batas = useBatasPeriode(bulan);
  const transaksi = useTransactions(bulan);
  const budget = useBudget(bulan);
  const kategori = useCategories();

  const s = ringkasan.data;
  const masuk = (rekap.data ?? []).filter((r) => r.kind === 'pemasukan');
  const keluar = (rekap.data ?? []).filter((r) => r.kind === 'pengeluaran');
  const saving = (rekap.data ?? []).filter((r) => r.kind === 'saving');
  const adaData = (s?.jumlah_transaksi ?? 0) > 0;
  const barisBudget = gabungBudget(budget.data ?? [], rekap.data ?? []);
  const namaKategori = new Map((kategori.data ?? []).map((c) => [c.id, c.name]));

  return (
    <>
      <div className="page-head">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h1 style={{ fontWeight: 700, fontSize: 26, lineHeight: '34px' }}>
            <span aria-hidden="true">📊</span> Laporan {formatBulan(bulan)}
          </h1>
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            {adaData
              ? `Rekap otomatis dari ${s?.jumlah_transaksi} transaksi.`
              : 'Belum ada transaksi yang tercatat di periode ini.'}{' '}
            <RentangPeriode />
          </p>
        </div>
        <PilihBulan />
      </div>

      {ringkasan.isPending ? (
        <Memuat />
      ) : (
        <div className="stat-grid">
          <StatTile label="Total pemasukan" emoji="💰" value={formatRupiah(s?.pemasukan ?? 0)} note={`${masuk.length} kategori`} dot="var(--color-icon-success)" />
          <StatTile label="Total pengeluaran" emoji="🧾" value={formatRupiah(s?.pengeluaran ?? 0)} note={`${keluar.length} kategori`} dot="var(--color-icon-danger)" />
          <StatTile
            label="Total saving" emoji="🐷"
            value={formatRupiah(s?.saving ?? 0)}
            note={saving.length === 0 ? 'Belum ada kategori saving' : `${saving.length} kategori`}
            dot="var(--color-icon-accent)"
          />
          <StatTile label="Total aset lancar" emoji="🏦" value={formatRupiah(s?.aset_lancar ?? 0)} note="Saldo awal + masuk − keluar − saving" dot="var(--color-icon-brand)" />
        </div>
      )}

      {!ringkasan.isPending && !adaData ? (
        <KeadaanKosong
          judul={`Belum ada data untuk ${formatBulan(bulan)}`}
          emoji="📊"
          pesan="Catat transaksi pertama bulan ini supaya rekapnya muncul di sini."
          aksi={<Link to="/transaksi/baru"><Button icon="plus">Catat transaksi</Button></Link>}
        />
      ) : null}

      {adaData ? (
        <>
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
                <span aria-hidden="true">📅</span> Rekap per minggu
              </h2>
              <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                Senin sampai Minggu. Klik satu minggu untuk melihat transaksinya
              </span>
            </div>
            {transaksi.isPending || !batas.data ? (
              <Memuat />
            ) : (
              <div style={{ opacity: transaksi.isFetching ? 0.6 : 1, transition: 'opacity 120ms' }}>
                <RekapMingguan
                  mulai={batas.data.start_on}
                  selesai={batas.data.end_on}
                  transaksi={transaksi.data ?? []}
                />
              </div>
            )}
          </Card>

          {barisBudget.length ? (
            <Card>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
                <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
                  <span aria-hidden="true">🎯</span> Sisa budget
                </h2>
                <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  {barisBudget.length} kategori dianggarkan
                </span>
              </div>
              <DaftarBudget baris={barisBudget} namaKategori={namaKategori} />
            </Card>
          ) : null}

          <div className="split">
            <Card>
              <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
                <span aria-hidden="true">💰</span> Rekap pemasukan
              </h2>
              <RekapTabel baris={masuk} total={s?.pemasukan ?? 0} warnaTotal="var(--color-text-success)" />
            </Card>

            <Card>
              <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
                <span aria-hidden="true">🧾</span> Rekap pengeluaran
              </h2>
              <RekapTabel baris={keluar} total={s?.pengeluaran ?? 0} />
            </Card>
          </div>

          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
                <span aria-hidden="true">💳</span> Overview metode pembayaran
              </h2>
              <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                Dari total pengeluaran {formatRupiah(s?.pengeluaran ?? 0)}
              </span>
            </div>

            {metode.isPending ? (
              <Memuat />
            ) : (metode.data ?? []).length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>Belum ada pengeluaran bulan ini.</p>
            ) : (
              <>
                <div style={{ display: 'flex', width: '100%', height: 24, borderRadius: 9999, overflow: 'hidden', gap: 2 }}>
                  {(metode.data ?? []).map((m, i) => (
                    <span
                      key={m.account_id}
                      style={{ width: `${m.persen ?? 0}%`, background: warnaMetode[i % warnaMetode.length] }}
                    />
                  ))}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
                  {(metode.data ?? []).map((m, i) => (
                    <div key={m.account_id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 8, height: 8, borderRadius: 9999, background: warnaMetode[i % warnaMetode.length] }} />
                        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{m.account_name}</span>
                      </span>
                      <span style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                        <span className="tnum" style={{ fontWeight: 700, fontSize: 18 }}>{formatRupiah(m.total)}</span>
                        <span className="tnum" style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>{m.persen ?? 0}%</span>
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>
        </>
      ) : null}
    </>
  );
}

function RekapTabel({
  baris,
  total,
  warnaTotal,
}: {
  baris: { category_id: string; category_name: string; total: number; persen: number | null }[];
  total: number;
  warnaTotal?: string;
}) {
  if (baris.length === 0) {
    return <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>Belum ada catatan.</p>;
  }
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
      <thead>
        <tr>
          <th style={th}>Kategori</th>
          <th style={{ ...th, textAlign: 'right' }}>Nominal</th>
          <th style={{ ...th, textAlign: 'right' }}>Porsi</th>
        </tr>
      </thead>
      <tbody>
        {baris.map((r) => (
          <tr key={r.category_id}>
            <td style={td}>{r.category_name}</td>
            <td className="tnum" style={{ ...td, textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>
              {formatRupiah(r.total)}
            </td>
            <td className="tnum" style={{ ...td, textAlign: 'right', color: 'var(--color-text-secondary)' }}>
              {r.persen ?? 0}%
            </td>
          </tr>
        ))}
        <tr>
          <td style={{ ...td, borderBottom: 0, fontWeight: 700, fontSize: 14 }}>Grand Total</td>
          <td
            className="tnum"
            style={{ ...td, borderBottom: 0, textAlign: 'right', fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', color: warnaTotal }}
          >
            {formatRupiah(total)}
          </td>
          <td style={{ ...td, borderBottom: 0, textAlign: 'right', fontWeight: 700, color: 'var(--color-text-secondary)' }}>100%</td>
        </tr>
      </tbody>
    </table>
  );
}

const th: React.CSSProperties = {
  padding: '8px 0',
  borderBottom: '1px solid var(--color-border-default)',
  fontWeight: 500,
  fontSize: 11,
  lineHeight: '14px',
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: 'var(--color-text-secondary)',
};

const td: React.CSSProperties = {
  padding: '10px 0',
  borderBottom: '1px solid var(--color-border-subtle)',
  fontSize: 13,
};
