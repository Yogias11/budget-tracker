import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBulan } from '../lib/bulan';
import { formatBulan, formatRupiah, formatSigned, formatTanggalPanjang } from '../lib/format';
import { useAccounts, useHapusTransaksi, useTransactions } from '../lib/queries';
import { PilihBulan } from '../components/PilihBulan';
import { emojiKategori } from '../lib/emoji';
import { RentangPeriode } from '../components/RentangPeriode';
import {
  Button, Card, IconButton, KeadaanKosong, Memuat, PesanGalat, Select, Tabs, TextInput,
} from '../components/ui';
import type { TransactionKind } from '../lib/database.types';

type Saring = 'semua' | TransactionKind;

export function Transaksi() {
  const navigate = useNavigate();
  const bulan = useBulan();
  const { data: baris, isPending, error } = useTransactions(bulan);
  const { data: akun } = useAccounts();
  const hapus = useHapusTransaksi();

  const [jenis, setJenis] = useState<Saring>('semua');
  const [akunId, setAkunId] = useState('semua');
  const [cari, setCari] = useState('');

  const bersih = jenis === 'semua' && akunId === 'semua' && cari.trim() === '';

  const terpakai = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return (baris ?? []).filter((t) => {
      if (jenis !== 'semua' && t.kind !== jenis) return false;
      if (akunId !== 'semua' && t.account_id !== akunId && t.from_account_id !== akunId && t.to_account_id !== akunId)
        return false;
      if (!q) return true;
      const teks = `${t.categories?.name ?? ''} ${t.accounts?.name ?? ''} ${t.note ?? ''}`.toLowerCase();
      return teks.includes(q);
    });
  }, [baris, jenis, akunId, cari]);

  const hitung = (k: Saring) =>
    k === 'semua' ? (baris ?? []).length : (baris ?? []).filter((t) => t.kind === k).length;

  const net = terpakai.reduce(
    (a, t) => (t.kind === 'pemasukan' ? a + t.amount : t.kind === 'transfer' ? a : a - t.amount),
    0,
  );

  const perTanggal = useMemo(() => {
    const peta = new Map<string, typeof terpakai>();
    terpakai.forEach((t) => {
      const list = peta.get(t.occurred_on) ?? [];
      list.push(t);
      peta.set(t.occurred_on, list);
    });
    return [...peta.entries()];
  }, [terpakai]);

  return (
    <>
      <div className="page-head">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h1 style={{ fontWeight: 700, fontSize: 26, lineHeight: '34px' }}>
            <span aria-hidden="true">🧾</span> Transaksi
          </h1>
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            {(baris ?? []).length} catatan di {formatBulan(bulan)}.{' '}
            <RentangPeriode />
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <PilihBulan />
          <Link to="/transaksi/baru" className="wide-only">
            <Button icon="plus">Tambah</Button>
          </Link>
        </div>
      </div>

      <Card>
        <Tabs
          value={jenis}
          onChange={setJenis}
          options={[
            { value: 'semua', label: `Semua ${hitung('semua')}` },
            { value: 'pemasukan', label: `Pemasukan ${hitung('pemasukan')}` },
            { value: 'pengeluaran', label: `Pengeluaran ${hitung('pengeluaran')}` },
            { value: 'saving', label: `Saving ${hitung('saving')}` },
            { value: 'transfer', label: `Transfer ${hitung('transfer')}` },
          ]}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <label htmlFor="cari" className="sr-only">Cari transaksi</label>
          <TextInput
            id="cari"
            type="search"
            placeholder="Cari kategori atau keterangan"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            style={{ flex: '1 1 200px', minHeight: 40 }}
          />
          <label htmlFor="akun" className="sr-only">Saring menurut akun</label>
          <Select
            id="akun"
            value={akunId}
            onChange={(e) => setAkunId(e.target.value)}
            style={{ width: 'auto', minHeight: 40, fontSize: 13 }}
          >
            <option value="semua">Semua akun</option>
            {(akun ?? []).map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </Select>
          <Button
            variant="ghost"
            disabled={bersih}
            style={{ minHeight: 40 }}
            onClick={() => { setJenis('semua'); setAkunId('semua'); setCari(''); }}
          >
            Reset saringan
          </Button>
        </div>

        {error ? <PesanGalat error={error} /> : null}

        {isPending ? (
          <Memuat />
        ) : terpakai.length === 0 ? (
          <KeadaanKosong
            judul={bersih ? 'Belum ada transaksi' : 'Tidak ada yang cocok'}
            pesan={
              bersih
                ? `Belum ada catatan di ${formatBulan(bulan)}.`
                : 'Coba ubah atau reset saringannya.'
            }
            aksi={
              bersih ? (
                <Link to="/transaksi/baru"><Button icon="plus">Catat transaksi</Button></Link>
              ) : undefined
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {perTanggal.map(([tanggal, list]) => (
              <div key={tanggal} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                  <span
                    style={{
                      fontWeight: 600, fontSize: 12, letterSpacing: '0.04em',
                      textTransform: 'uppercase', color: 'var(--color-text-secondary)',
                    }}
                  >
                    {formatTanggalPanjang(tanggal)}
                  </span>
                  <span className="tnum" style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                    {list.length} transaksi
                  </span>
                </div>

                {list.map((t) => {
                  const masuk = t.kind === 'pemasukan';
                  const transfer = t.kind === 'transfer';
                  return (
                    <div
                      key={t.id}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '12px 14px', borderRadius: 12,
                        background: 'var(--color-bg-subtle)',
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{ fontSize: 18, lineHeight: '22px', flexShrink: 0, width: 22, textAlign: 'center' }}
                      >
                        {emojiKategori(t.categories?.name, t.kind)}
                      </span>
                      <span style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <span style={{ fontWeight: 500, fontSize: 13 }}>
                          {transfer ? 'Transfer antar akun' : (t.categories?.name ?? '—')}
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
                          {t.accounts?.name ?? ''}
                          {t.note ? `${t.accounts?.name ? ' · ' : ''}${t.note}` : ''}
                        </span>
                      </span>
                      <span
                        className="tnum"
                        style={{
                          fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap',
                          color: masuk ? 'var(--color-text-success)' : undefined,
                        }}
                      >
                        {transfer ? formatRupiah(t.amount) : formatSigned(t.amount, masuk)}
                      </span>
                      <IconButton
                        label={`Ubah transaksi ${t.categories?.name ?? 'transfer'} ${formatRupiah(t.amount)}`}
                        name="pencil"
                        onClick={() => navigate(`/transaksi/${t.id}/ubah`)}
                      />
                      <IconButton
                        label={`Hapus transaksi ${t.categories?.name ?? 'transfer'} ${formatRupiah(t.amount)}`}
                        name="trash"
                        onClick={() => {
                          if (confirm('Hapus transaksi ini?')) hapus.mutate(t.id);
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            ))}

            <div
              style={{
                display: 'flex', justifyContent: 'space-between', gap: 12,
                paddingTop: 12, borderTop: '1px solid var(--color-border-subtle)',
              }}
            >
              <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                Menampilkan {terpakai.length} dari {(baris ?? []).length} transaksi
              </span>
              <span className="tnum" style={{ fontWeight: 600, fontSize: 13 }}>
                {bersih ? 'Selisih bulan ini' : 'Total terpilih'}: {formatRupiah(net)}
              </span>
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
