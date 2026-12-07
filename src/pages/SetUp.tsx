import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { useBulan } from '../lib/bulan';
import { formatAngka, formatBulan, formatRupiah, parseAngka } from '../lib/format';
import {
  useAccounts, useArsipkanAkun, useArsipkanKategori, useCategories,
  usePeriod, useSaldoAkun, useSimpanSaldoAwal, useTambahAkun, useTambahKategori,
} from '../lib/queries';
import { PilihBulan } from '../components/PilihBulan';
import { RentangPeriode } from '../components/RentangPeriode';
import { AturBudget } from '../components/AturBudget';
import {
  Badge, Button, Card, Field, IconButton, Memuat, PesanGalat, Switch, TextInput,
} from '../components/ui';
import type { BadgeIntent } from '../components/ui';
import type { CategoryKind } from '../lib/database.types';
import { emojiAkun, emojiKategori } from '../lib/emoji';

const kolom: { kind: CategoryKind; judul: string; emoji: string; intent: BadgeIntent; kosong: string }[] = [
  { kind: 'pemasukan', judul: 'Pemasukan', emoji: '💰', intent: 'success', kosong: 'Tambahkan misalnya Gaji atau Bonus supaya uang masuk bisa dicatat.' },
  { kind: 'pengeluaran', judul: 'Pengeluaran', emoji: '🧾', intent: 'danger', kosong: 'Tambahkan misalnya Bahan makan atau Bensin supaya belanja harian bisa dicatat.' },
  { kind: 'saving', judul: 'Saving', emoji: '🐷', intent: 'neutral', kosong: 'Tambahkan misalnya Dana Darurat supaya uang yang disisihkan tidak terhitung sebagai pengeluaran.' },
];

/** Preferensi yang belum punya tempat di database, disimpan di perangkat. */
function usePreferensi(kunci: string, awal: boolean) {
  const [nilai, setNilai] = useState(() => {
    try { const v = localStorage.getItem(kunci); return v === null ? awal : v === '1'; }
    catch { return awal; }
  });
  useEffect(() => {
    try { localStorage.setItem(kunci, nilai ? '1' : '0'); } catch { /* abaikan */ }
  }, [kunci, nilai]);
  return [nilai, setNilai] as const;
}

export function SetUp() {
  const { user } = useAuth();
  const bulan = useBulan();
  const kategori = useCategories();
  const akun = useAccounts();
  const saldo = useSaldoAkun();
  const periode = usePeriod(bulan);

  const tambahKategori = useTambahKategori();
  const arsipkanKategori = useArsipkanKategori();
  const tambahAkun = useTambahAkun();
  const arsipkanAkun = useArsipkanAkun();
  const simpanSaldo = useSimpanSaldoAwal();

  const [draf, setDraf] = useState<Record<string, string>>({});
  const [drafAkun, setDrafAkun] = useState('');
  const [saldoAwal, setSaldoAwal] = useState('');
  const [ingat, setIngat] = usePreferensi('pref/ingatkan', false);
  const [bawa, setBawa] = usePreferensi('pref/bawa-sisa', true);

  useEffect(() => {
    setSaldoAwal(periode.data?.opening_balance ? formatAngka(periode.data.opening_balance) : '');
  }, [periode.data?.opening_balance]);

  const petaSaldo = new Map((saldo.data ?? []).map((s) => [s.account_id, s.balance]));

  return (
    <>
      <div className="page-head">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <h1 style={{ fontWeight: 700, fontSize: 26, lineHeight: '34px' }}>
            <span aria-hidden="true">🛠️</span> Set Up
          </h1>
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            Kategori dan akun di sini yang mengisi pilihan saat mencatat transaksi.
          </p>
        </div>
        <PilihBulan />
      </div>

      {tambahKategori.error ? <PesanGalat error={tambahKategori.error} /> : null}
      {tambahAkun.error ? <PesanGalat error={tambahAkun.error} /> : null}

      <Card>
        <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
          <span aria-hidden="true">🏷️</span> Kategori
        </h2>
        {kategori.isPending ? (
          <Memuat />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 24 }}>
            {kolom.map((k) => {
              const isi = (kategori.data ?? []).filter((c) => c.kind === k.kind);
              return (
                <div key={k.kind} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h3 style={{ fontWeight: 600, fontSize: 15, lineHeight: '22px' }}>
                      <span aria-hidden="true">{k.emoji}</span> {k.judul}
                    </h3>
                    <Badge intent={isi.length ? k.intent : 'neutral'}>
                      {isi.length ? `${isi.length} kategori` : 'Belum ada'}
                    </Badge>
                  </div>

                  <ul style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {isi.map((c) => (
                      <li
                        key={c.id}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          minHeight: 44, padding: '0 4px 0 12px', borderRadius: 8,
                          background: 'var(--color-bg-subtle)', fontSize: 13,
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <span aria-hidden="true" style={{ fontSize: 16 }}>
                            {emojiKategori(c.name, c.kind)}
                          </span>
                          {c.name}
                        </span>
                        <IconButton
                          label={`Arsipkan kategori ${c.name}`}
                          name="x"
                          onClick={() => arsipkanKategori.mutate(c.id)}
                        />
                      </li>
                    ))}
                  </ul>

                  {isi.length === 0 ? (
                    <p style={{ padding: '16px', borderRadius: 12, background: 'var(--color-bg-subtle)', fontSize: 12, lineHeight: '16px', color: 'var(--color-text-secondary)' }}>
                      {k.kosong}
                    </p>
                  ) : null}

                  <form
                    style={{ display: 'flex', gap: 8 }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const nama = (draf[k.kind] ?? '').trim();
                      if (!nama || !user) return;
                      tambahKategori.mutate(
                        { userId: user.id, kind: k.kind, name: nama },
                        { onSuccess: () => setDraf((d) => ({ ...d, [k.kind]: '' })) },
                      );
                    }}
                  >
                    <label htmlFor={`kat-${k.kind}`} className="sr-only">
                      Kategori {k.judul.toLowerCase()} baru
                    </label>
                    <TextInput
                      id={`kat-${k.kind}`}
                      placeholder="Kategori baru"
                      value={draf[k.kind] ?? ''}
                      onChange={(e) => setDraf((d) => ({ ...d, [k.kind]: e.target.value }))}
                      style={{ minHeight: 40, fontSize: 13 }}
                    />
                    <Button type="submit" variant="ghost" style={{ minHeight: 40, flexShrink: 0 }}>
                      Tambah
                    </Button>
                  </form>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <div className="split">
        <Card>
          <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
            <span aria-hidden="true">👛</span> Akun
          </h2>
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            Semua “kantong” tempat uang masuk, keluar dan disimpan.
          </p>

          <ul style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(akun.data ?? []).map((a) => {
              const b = petaSaldo.get(a.id) ?? 0;
              return (
                <li
                  key={a.id}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8, minHeight: 44,
                    padding: '0 4px 0 12px', borderRadius: 8, background: 'var(--color-bg-subtle)',
                  }}
                >
                  <span aria-hidden="true" style={{ fontSize: 16 }}>{emojiAkun(a.name)}</span>
                  <span style={{ flexGrow: 1, fontWeight: 500, fontSize: 13 }}>{a.name}</span>
                  <span
                    className="tnum"
                    style={{ fontSize: 13, fontWeight: 600, color: b < 0 ? 'var(--color-text-danger)' : b === 0 ? 'var(--color-text-tertiary)' : undefined }}
                  >
                    {formatRupiah(b)}
                  </span>
                  <IconButton label={`Arsipkan akun ${a.name}`} name="x" onClick={() => arsipkanAkun.mutate(a.id)} />
                </li>
              );
            })}
          </ul>

          <form
            style={{ display: 'flex', gap: 8 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!drafAkun.trim() || !user) return;
              tambahAkun.mutate({ userId: user.id, name: drafAkun }, { onSuccess: () => setDrafAkun('') });
            }}
          >
            <label htmlFor="akun-baru" className="sr-only">Nama akun baru</label>
            <TextInput
              id="akun-baru"
              placeholder="Akun baru, misalnya DANA"
              value={drafAkun}
              onChange={(e) => setDrafAkun(e.target.value)}
              style={{ minHeight: 40, fontSize: 13 }}
            />
            <Button type="submit" variant="ghost" style={{ minHeight: 40, flexShrink: 0 }}>Tambah</Button>
          </form>
        </Card>

        <Card>
          <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
            <span aria-hidden="true">🪙</span> Saldo awal {formatBulan(bulan)}
          </h2>
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            Periode <RentangPeriode />
          </p>

          <form
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!user) return;
              simpanSaldo.mutate({ userId: user.id, month: bulan, opening_balance: parseAngka(saldoAwal) });
            }}
          >
            <Field
              label="Saldo awal"
              htmlFor="saldo-awal"
              hint="Sisa uang dari bulan lalu. Bukan gaji, bukan pemasukan."
            >
              <TextInput
                id="saldo-awal"
                inputMode="numeric"
                placeholder="Rp 0"
                value={saldoAwal}
                onChange={(e) => setSaldoAwal(e.target.value ? formatAngka(parseAngka(e.target.value)) : '')}
                className="tnum"
              />
            </Field>
            <Button type="submit" loading={simpanSaldo.isPending} icon="check">
              Simpan saldo awal
            </Button>
            {simpanSaldo.error ? <PesanGalat error={simpanSaldo.error} /> : null}
          </form>

          <div style={{ paddingTop: 12, borderTop: '1px solid var(--color-border-subtle)' }}>
            <Switch checked={bawa} onChange={setBawa} label="Bawa sisa aset lancar ke bulan berikutnya" />
            <Switch checked={ingat} onChange={setIngat} label="Ingatkan mencatat tiap malam" />
            <p style={{ fontSize: 11, lineHeight: '15px', color: 'var(--color-text-secondary)', marginTop: 4 }}>
              Dua pilihan ini tersimpan di perangkat ini saja.
            </p>
          </div>
        </Card>
      </div>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
            <span aria-hidden="true">🎯</span> Budget {formatBulan(bulan)}
          </h2>
          <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
            Opsional — isi hanya yang perlu dibatasi
          </span>
        </div>
        <AturBudget bulan={bulan} />
      </Card>

      <Card style={{ background: 'var(--color-bg-brand-subtle)', boxShadow: 'none' }}>
        <h2 style={{ fontWeight: 600, fontSize: 17, lineHeight: '24px' }}>
          <span aria-hidden="true">📖</span> Panduan singkat
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 20 }}>
          {[
            ['Pemasukan', 'Uang yang Anda terima. Semua sumber dana yang masuk ke kantong Anda.'],
            ['Pengeluaran', 'Uang yang Anda habiskan untuk membayar kebutuhan atau keinginan.'],
            ['Saving', 'Bagian dari pemasukan yang tidak dihabiskan dan disimpan untuk masa depan.'],
            ['Transfer', 'Pindah dana antar akun, misalnya tarik tunai. Tidak dihitung sebagai pengeluaran.'],
            ['Saldo Awal', 'Uang yang sudah dimiliki di awal bulan sebelum ada pemasukan baru.'],
            ['Total Aset Lancar', 'Uang yang bisa dipakai kapan saja. Sisanya jadi saldo awal bulan berikutnya.'],
          ].map(([judul, isi]) => (
            <div key={judul} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{judul}</span>
              <span style={{ fontSize: 13, lineHeight: '18px', color: 'var(--color-text-secondary)' }}>{isi}</span>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
