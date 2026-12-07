import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { formatAngka, formatBulan, formatRupiah, parseAngka } from '../lib/format';
import { emojiKategori } from '../lib/emoji';
import { useBudget, useCategories, useSimpanBudget } from '../lib/queries';
import { Button, Memuat, PesanGalat, TextInput } from './ui';

/**
 * Mengisi budget tiap kategori pengeluaran untuk periode yang sedang dilihat.
 *
 * Mengosongkan kolom bukan berarti "biarkan seperti semula": itu disimpan
 * sebagai "mulai periode ini tidak dianggarkan lagi". Perlu begitu, karena
 * angka yang pernah diisi berlaku terus ke periode berikutnya — tanpa penanda
 * itu, angka lama akan hidup kembali sendiri.
 */
export function AturBudget({ bulan }: { bulan: string }) {
  const { user } = useAuth();
  const kategori = useCategories();
  const budget = useBudget(bulan);
  const simpan = useSimpanBudget();

  const pengeluaran = useMemo(
    () => (kategori.data ?? []).filter((c) => c.kind === 'pengeluaran'),
    [kategori.data],
  );

  /** Angka yang sedang berlaku per kategori, sebagai teks untuk kolom isian. */
  const awal = useMemo(() => {
    const peta = new Map((budget.data ?? []).map((b) => [b.category_id, b.amount]));
    const hasil: Record<string, string> = {};
    pengeluaran.forEach((c) => {
      const n = peta.get(c.id);
      hasil[c.id] = n == null ? '' : formatAngka(n);
    });
    return hasil;
  }, [budget.data, pengeluaran]);

  const [draf, setDraf] = useState<Record<string, string>>({});
  useEffect(() => setDraf(awal), [awal]);

  const warisan = useMemo(
    () => new Map((budget.data ?? []).map((b) => [b.category_id, b.berlaku_sejak])),
    [budget.data],
  );

  const berubah = pengeluaran.filter((c) => (draf[c.id] ?? '') !== (awal[c.id] ?? ''));

  if (kategori.isPending || budget.isPending) return <Memuat />;

  // Kalau 03_budget.sql belum dijalankan di Supabase, fungsinya belum ada dan
  // pesan servernya yang paling jelas menerangkan apa yang kurang.
  if (budget.error) return <PesanGalat error={budget.error} />;

  if (pengeluaran.length === 0) {
    return (
      <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
        Belum ada kategori pengeluaran. Tambahkan dulu di atas, lalu budgetnya bisa diisi di sini.
      </p>
    );
  }

  return (
    <form
      style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!user) return;
        berubah.forEach((c) => {
          const teks = (draf[c.id] ?? '').trim();
          simpan.mutate({
            userId: user.id,
            categoryId: c.id,
            month: bulan,
            amount: teks === '' ? null : parseAngka(teks),
          });
        });
      }}
    >
      <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
        Isi hanya yang perlu dibatasi. Kategori yang dikosongkan berjalan seperti biasa,
        tanpa batas. Angka yang sudah diisi otomatis berlaku untuk periode berikutnya
        sampai Anda ubah.
      </p>

      <ul style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {pengeluaran.map((c) => {
          const sejak = warisan.get(c.id);
          const diwarisi = !!sejak && sejak !== bulan && (draf[c.id] ?? '') === (awal[c.id] ?? '');
          return (
            <li key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span aria-hidden="true" style={{ fontSize: 16, flexShrink: 0 }}>
                {emojiKategori(c.name, 'pengeluaran')}
              </span>
              <label
                htmlFor={`budget-${c.id}`}
                style={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}
              >
                <span style={{ fontSize: 13 }}>{c.name}</span>
                {diwarisi ? (
                  <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>
                    Ikut {formatBulan(sejak)}
                  </span>
                ) : null}
              </label>
              <TextInput
                id={`budget-${c.id}`}
                inputMode="numeric"
                placeholder="Tanpa batas"
                className="tnum"
                value={draf[c.id] ?? ''}
                onChange={(e) =>
                  setDraf((d) => ({
                    ...d,
                    [c.id]: e.target.value.trim() === '' ? '' : formatAngka(parseAngka(e.target.value)),
                  }))
                }
                style={{ minHeight: 40, fontSize: 13, width: 150, flexShrink: 0, textAlign: 'right' }}
              />
            </li>
          );
        })}
      </ul>

      {simpan.error ? <PesanGalat error={simpan.error} /> : null}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Button type="submit" icon="check" loading={simpan.isPending} disabled={berubah.length === 0}>
          Simpan budget
        </Button>
        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
          {berubah.length === 0
            ? 'Belum ada perubahan.'
            : `${berubah.length} kategori diubah. Total budget baru ${formatRupiah(
                pengeluaran.reduce((a, c) => a + parseAngka(draf[c.id] ?? ''), 0),
              )}.`}
        </span>
      </div>
    </form>
  );
}
