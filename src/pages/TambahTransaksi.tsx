import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { formatAngka, hariIni, parseAngka } from '../lib/format';
import {
  useAccounts, useCatatTransaksi, useCategories, useTransaksi, useUbahTransaksi,
} from '../lib/queries';
import { useOnline } from '../lib/useOnline';
import { Icon } from '../components/Icon';
import { Button, Card, Field, Memuat, PesanGalat, Select, TextInput } from '../components/ui';
import type { TransactionKind } from '../lib/database.types';

const jenisPilihan: { value: TransactionKind; label: string }[] = [
  { value: 'pemasukan', label: 'Pemasukan' },
  { value: 'pengeluaran', label: 'Pengeluaran' },
  { value: 'saving', label: 'Saving' },
  { value: 'transfer', label: 'Transfer' },
];

/**
 * Satu formulir untuk dua pekerjaan: mencatat transaksi baru, dan mengubah yang
 * sudah ada. Dibedakan oleh ada tidaknya :id di alamat.
 *
 * Keduanya tidak disimpan dengan cara yang sama. Catatan baru masuk antrean
 * offline lebih dulu, karena sering dibuat sambil berdiri di warung. Perubahan
 * langsung ke server, karena antrean itu hanya tahu cara menambah baris, bukan
 * memperbarui — jadi mengubah transaksi memang butuh koneksi.
 */
export function TambahTransaksi() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();
  const online = useOnline();
  const { data: kategori } = useCategories();
  const { data: akun } = useAccounts();
  const catat = useCatatTransaksi(user?.id);
  const ubah = useUbahTransaksi();
  const asal = useTransaksi(id);

  const mengubah = !!id;
  const sibuk = mengubah ? ubah.isPending : catat.isPending;

  const [jenis, setJenis] = useState<TransactionKind>('pengeluaran');
  const [nominal, setNominal] = useState('');
  const [tanggal, setTanggal] = useState(hariIni());
  const [kategoriId, setKategoriId] = useState('');
  const [akunId, setAkunId] = useState('');
  const [dariAkun, setDariAkun] = useState('');
  const [keAkun, setKeAkun] = useState('');
  const [catatan, setCatatan] = useState('');
  const [galat, setGalat] = useState<string | null>(null);

  // Mengisi formulir sekali, begitu transaksi yang mau diubah selesai dijemput.
  useEffect(() => {
    const t = asal.data;
    if (!t) return;
    setJenis(t.kind);
    setNominal(formatAngka(t.amount));
    setTanggal(t.occurred_on);
    setKategoriId(t.category_id ?? '');
    setAkunId(t.account_id ?? '');
    setDariAkun(t.from_account_id ?? '');
    setKeAkun(t.to_account_id ?? '');
    setCatatan(t.note ?? '');
  }, [asal.data]);

  const pilihanKategori = useMemo(
    () => (kategori ?? []).filter((c) => c.kind === jenis),
    [kategori, jenis],
  );

  const transfer = jenis === 'transfer';
  const jumlah = parseAngka(nominal);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);

    if (jumlah <= 0) return setGalat('Nominal harus lebih dari nol.');
    if (transfer) {
      if (!dariAkun || !keAkun) return setGalat('Pilih akun asal dan akun tujuan.');
      if (dariAkun === keAkun) return setGalat('Akun asal dan tujuan tidak boleh sama.');
    } else {
      if (!kategoriId) return setGalat('Pilih kategorinya dulu.');
      if (!akunId) return setGalat('Pilih metode pembayarannya dulu.');
    }

    const isi = {
      occurred_on: tanggal,
      kind: jenis,
      amount: jumlah,
      category_id: transfer ? null : kategoriId,
      account_id: transfer ? null : akunId,
      from_account_id: transfer ? dariAkun : null,
      to_account_id: transfer ? keAkun : null,
      note: catatan.trim() || null,
    };

    try {
      if (mengubah) await ubah.mutateAsync({ id: id!, ...isi });
      else await catat.mutateAsync(isi);
      navigate('/transaksi', { replace: true });
    } catch (err) {
      setGalat(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Kembali"
          style={{
            width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: 0, borderRadius: 9999, background: 'transparent',
            color: 'var(--color-icon-default)', cursor: 'pointer',
          }}
        >
          <Icon name="left" />
        </button>
        <h1 style={{ fontWeight: 700, fontSize: 22, lineHeight: '30px' }}>
          {mengubah ? 'Ubah transaksi' : 'Tambah transaksi'}
        </h1>
      </div>

      {mengubah && asal.isPending ? <Memuat teks="Membuka transaksi..." /> : null}
      {mengubah && asal.error ? <PesanGalat error={asal.error} /> : null}

      <form onSubmit={simpan} style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 520 }}>
        <div
          role="group"
          aria-label="Jenis transaksi"
          style={{ display: 'flex', gap: 6, padding: 4, borderRadius: 12, background: 'var(--color-bg-muted)' }}
        >
          {jenisPilihan.map((j) => {
            const aktif = j.value === jenis;
            return (
              <button
                key={j.value}
                type="button"
                aria-pressed={aktif}
                onClick={() => { setJenis(j.value); setKategoriId(''); }}
                style={{
                  flex: 1, minHeight: 40, padding: '0 6px', border: 0, borderRadius: 9,
                  fontSize: 12, fontWeight: aktif ? 600 : 500, cursor: 'pointer',
                  background: aktif ? 'var(--color-bg-default)' : 'transparent',
                  color: aktif ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                  boxShadow: aktif ? '0 1px 2px rgba(17,24,39,0.12)' : 'none',
                }}
              >
                {j.label}
              </button>
            );
          })}
        </div>

        <Card padding={20} style={{ gap: 8 }}>
          <label htmlFor="nominal" style={{ fontWeight: 500, fontSize: 11, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--color-text-secondary)' }}>
            Nominal
          </label>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontWeight: 600, fontSize: 20, color: 'var(--color-text-secondary)' }}>Rp</span>
            <input
              id="nominal"
              inputMode="numeric"
              autoFocus={!mengubah}
              placeholder="0"
              value={nominal}
              onChange={(e) => setNominal(e.target.value ? formatAngka(parseAngka(e.target.value)) : '')}
              className="tnum"
              style={{
                flexGrow: 1, minWidth: 0, padding: 0, border: 0, background: 'transparent',
                fontWeight: 800, fontSize: 30, lineHeight: '38px',
              }}
            />
          </div>
        </Card>

        <Field label="Tanggal" htmlFor="tanggal">
          <TextInput id="tanggal" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
        </Field>

        {transfer ? (
          <>
            <Field label="Dari akun" htmlFor="dari">
              <Select id="dari" value={dariAkun} onChange={(e) => setDariAkun(e.target.value)} required>
                <option value="">Pilih akun</option>
                {(akun ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
            <Field label="Ke akun" htmlFor="ke" hint="Dipakai untuk tarik tunai atau pindah dana. Tidak dihitung sebagai pengeluaran.">
              <Select id="ke" value={keAkun} onChange={(e) => setKeAkun(e.target.value)} required>
                <option value="">Pilih akun</option>
                {(akun ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
          </>
        ) : (
          <>
            <Field
              label="Kategori"
              htmlFor="kategori"
              hint={
                pilihanKategori.length === 0
                  ? `Belum ada kategori ${jenis}. Tambahkan dulu di Set Up.`
                  : 'Pilihan mengikuti daftar kategori di Set Up.'
              }
              hintIntent={pilihanKategori.length === 0 ? 'warning' : 'normal'}
            >
              <Select
                id="kategori"
                value={kategoriId}
                onChange={(e) => setKategoriId(e.target.value)}
                disabled={pilihanKategori.length === 0}
              >
                <option value="">Pilih kategori</option>
                {pilihanKategori.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>

            <Field label="Metode pembayaran" htmlFor="metode">
              <Select id="metode" value={akunId} onChange={(e) => setAkunId(e.target.value)}>
                <option value="">Pilih akun</option>
                {(akun ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
          </>
        )}

        <Field label="Keterangan" htmlFor="catatan">
          <textarea
            id="catatan"
            rows={3}
            maxLength={280}
            placeholder="Opsional, misalnya Sayur Sop, telur puyuh, ubi"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            style={{
              width: '100%', padding: '10px 12px', border: 0, borderRadius: 12,
              background: 'var(--color-bg-default)',
              boxShadow: 'inset 0 0 0 1px var(--color-border-default)',
              fontSize: 14, lineHeight: '20px', resize: 'vertical',
            }}
          />
        </Field>

        {galat ? <PesanGalat error={galat} /> : null}
        {ubah.error ? <PesanGalat error={ubah.error} /> : null}

        {!online ? (
          <p style={{ fontSize: 12, color: 'var(--color-text-warning)' }}>
            {mengubah
              ? 'Sedang offline. Perubahan transaksi hanya bisa disimpan saat ada koneksi.'
              : 'Sedang offline. Transaksi disimpan di perangkat dan dikirim otomatis saat koneksi kembali.'}
          </p>
        ) : null}

        <div style={{ display: 'flex', gap: 10 }}>
          <Button variant="ghost" onClick={() => navigate(-1)}>Batal</Button>
          <Button
            type="submit"
            block
            loading={sibuk}
            disabled={mengubah && (!online || asal.isPending)}
            icon="check"
          >
            {mengubah ? 'Simpan perubahan' : 'Simpan transaksi'}
          </Button>
        </div>
      </form>
    </>
  );
}
