import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { useBulan } from '../lib/bulan';
import { formatBulan, formatRupiah, formatSigned, formatTanggal } from '../lib/format';
import {
  useBatasPeriode,
  useBudget,
  useCategories,
  useProfile,
  useRekapKategori,
  useRingkasanBulan,
  useSaldoAkun,
  useTransactions,
} from '../lib/queries';
import { PilihBulan } from '../components/PilihBulan';
import { RentangPeriode } from '../components/RentangPeriode';
import { GrafikSaldo } from '../components/GrafikSaldo';
import { emojiKategori } from '../lib/emoji';
import { DaftarBudget, gabungBudget } from '../components/DaftarBudget';
import { BarList, Button, Card, KeadaanKosong, Memuat, StatTile } from '../components/ui';

export function Dashboard() {
  const { user } = useAuth();
  const bulan = useBulan();
  const profil = useProfile(user?.id);
  const ringkasan = useRingkasanBulan(bulan);
  const rekap = useRekapKategori(bulan);
  const transaksi = useTransactions(bulan);
  const saldo = useSaldoAkun();
  const batas = useBatasPeriode(bulan);
  const budget = useBudget(bulan);
  const kategori = useCategories();

  const s = ringkasan.data;
  const keluar = (rekap.data ?? []).filter((r) => r.kind === 'pengeluaran');
  const masuk = (rekap.data ?? []).filter((r) => r.kind === 'pemasukan');
  const maksKeluar = keluar[0]?.total ?? 0;
  const maksMasuk = masuk[0]?.total ?? 0;
  const terakhir = (transaksi.data ?? []).slice(0, 5);
  const barisBudget = gabungBudget(budget.data ?? [], rekap.data ?? []);
  const namaKategori = new Map((kategori.data ?? []).map((c) => [c.id, c.name]));

  return (
    <>
      <div className="page-head">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h1 style={{ fontWeight: 700, fontSize: 26, lineHeight: '34px' }}>
            Halo, {profil.data?.display_name ?? 'Saya'}! <span aria-hidden="true">👋</span>
          </h1>
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            Jangan lupa menabung dan mencatat pengeluaran. {formatBulan(bulan)}.{' '}
            <RentangPeriode />
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <PilihBulan />
          <Link to="/transaksi/baru" className="wide-only">
            <Button icon="plus">Catat transaksi</Button>
          </Link>
        </div>
      </div>

      {ringkasan.isPending ? (
        <Memuat />
      ) : (
        <>
          <div className="stat-grid">
            <StatTile
              label="Saldo Awal" emoji="🪙"
              value={formatRupiah(s?.saldo_awal ?? 0)}
              note={s?.saldo_awal ? undefined : 'Belum diisi di Set Up'}
              dot="var(--color-icon-default)"
            />
            <StatTile
              label="Pemasukan" emoji="💰"
              value={formatRupiah(s?.pemasukan ?? 0)}
              note={`${masuk.length} kategori`}
              dot="var(--color-icon-success)"
            />
            <StatTile
              label="Pengeluaran" emoji="🧾"
              value={formatRupiah(s?.pengeluaran ?? 0)}
              note={
                s && s.pemasukan > 0
                  ? `${Math.round((s.pengeluaran / s.pemasukan) * 100)}% dari pemasukan`
                  : undefined
              }
              dot="var(--color-icon-danger)"
            />
            <StatTile
              label="Total Aset" emoji="🏦"
              value={formatRupiah(s?.aset_lancar ?? 0)}
              note="Saldo awal + masuk − keluar − saving"
              dot="var(--color-icon-brand)"
            />
          </div>

          {s && s.saving === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
              Saving bulan ini Rp 0. Tambahkan kategori saving di <Link to="/setup">Set Up</Link>.
            </p>
          ) : null}
        </>
      )}

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
            <span aria-hidden="true">📈</span> Saldo berjalan
          </h2>
          <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            Sisa uang tiap hari sampai gajian berikutnya
          </span>
        </div>
        {transaksi.isPending || !batas.data ? (
          <Memuat />
        ) : (
          <div style={{ opacity: transaksi.isFetching ? 0.6 : 1, transition: 'opacity 120ms' }}>
            <GrafikSaldo
              mulai={batas.data.start_on}
              selesai={batas.data.end_on}
              saldoAwal={s?.saldo_awal ?? 0}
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
            {barisBudget.length > 4 ? (
              <Link to="/laporan" style={{ fontSize: 13, fontWeight: 500 }}>
                Lihat {barisBudget.length} kategori →
              </Link>
            ) : null}
          </div>
          {/* Yang paling mepet sudah di urutan atas, jadi empat teratas yang
              paling perlu dilihat sehari-hari. Selengkapnya ada di Laporan. */}
          <DaftarBudget baris={barisBudget.slice(0, 4)} namaKategori={namaKategori} />
        </Card>
      ) : null}

      <div className="split">
        <Card style={{ flexGrow: 2 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
              <span aria-hidden="true">🧾</span> Pengeluaran per kategori
            </h2>
            <span className="tnum" style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
              {formatRupiah(s?.pengeluaran ?? 0)}
            </span>
          </div>
          {keluar.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
              Belum ada pengeluaran bulan ini.
            </p>
          ) : (
            <>
              <BarList
                items={keluar.slice(0, 6).map((r) => ({
                  label: r.category_name,
                  value: formatRupiah(r.total),
                  ratio: maksKeluar ? r.total / maksKeluar : 0,
                }))}
              />
              <Link to="/laporan" style={{ fontSize: 13, fontWeight: 500 }}>
                Lihat laporan lengkap →
              </Link>
            </>
          )}
        </Card>

        <Card>
          <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
            <span aria-hidden="true">💰</span> Pemasukan
          </h2>
          {masuk.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
              Belum ada pemasukan bulan ini.
            </p>
          ) : (
            <BarList
              color="var(--color-icon-success)"
              items={masuk.map((r) => ({
                label: r.category_name,
                value: formatRupiah(r.total),
                ratio: maksMasuk ? r.total / maksMasuk : 0,
              }))}
            />
          )}

          <div style={{ paddingTop: 12, borderTop: '1px solid var(--color-border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontWeight: 500, fontSize: 12, color: 'var(--color-text-secondary)' }}>
              <span aria-hidden="true">👛</span> Saldo akun
            </span>
            {(saldo.data ?? [])
              .filter((a) => !a.archived_at && a.entry_count > 0)
              .map((a) => (
                <div key={a.account_id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span style={{ fontSize: 13 }}>{a.account_name}</span>
                  <span
                    className="tnum"
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: a.balance < 0 ? 'var(--color-text-danger)' : undefined,
                    }}
                  >
                    {formatRupiah(a.balance)}
                  </span>
                </div>
              ))}
          </div>
        </Card>
      </div>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
            <span aria-hidden="true">📒</span> Catatan keuangan harian
          </h2>
          <Link to="/transaksi" style={{ fontSize: 13, fontWeight: 500 }}>
            Semua transaksi →
          </Link>
        </div>

        {transaksi.isPending ? (
          <Memuat />
        ) : terakhir.length === 0 ? (
          <KeadaanKosong
            judul="Belum ada transaksi"
            emoji="📝"
            pesan={`Belum ada catatan di ${formatBulan(bulan)}. Mulai dari transaksi pertama Anda.`}
            aksi={
              <Link to="/transaksi/baru">
                <Button icon="plus">Catat transaksi</Button>
              </Link>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {terakhir.map((t) => {
              const masukKas = t.kind === 'pemasukan';
              return (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span
                    aria-hidden="true"
                    style={{ fontSize: 18, lineHeight: '22px', flexShrink: 0, width: 22, textAlign: 'center' }}
                  >
                    {emojiKategori(t.categories?.name, t.kind)}
                  </span>
                  <span style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontWeight: 500, fontSize: 13 }}>
                      {t.categories?.name ?? 'Transfer'}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
                      {formatTanggal(t.occurred_on)}
                      {t.accounts?.name ? ` · ${t.accounts.name}` : ''}
                      {t.note ? ` · ${t.note}` : ''}
                    </span>
                  </span>
                  <span
                    className="tnum"
                    style={{
                      fontWeight: 600,
                      fontSize: 13,
                      whiteSpace: 'nowrap',
                      color: masukKas ? 'var(--color-text-success)' : undefined,
                    }}
                  >
                    {formatSigned(t.amount, masukKas)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </>
  );
}
