import { formatRupiah } from '../lib/format';
import { emojiKategori } from '../lib/emoji';
import type { BudgetEfektif, CategorySummary } from '../lib/database.types';

/**
 * Sisa budget tiap kategori pengeluaran.
 *
 * Hanya kategori yang pernah dianggarkan yang muncul di sini. Budget memang
 * opsional: yang tidak diisi tidak menghasilkan baris apa pun, bukan baris
 * kosong atau baris "belum diatur".
 *
 * Keadaannya tidak pernah ditandai warna saja. Tiap baris membawa emoji dan
 * kata — "Aman", "Hampir habis", "Lewat" — karena hijau, kuning dan merah
 * berdekatan adalah justru pasangan yang paling sulit dibedakan pembaca dengan
 * buta warna merah-hijau.
 */

type Keadaan = 'aman' | 'hampir' | 'lewat';

const TAMPILAN: Record<Keadaan, { isi: string; alas: string; teks: string; emoji: string; kata: string }> = {
  aman: {
    isi: 'var(--color-bg-brand)',
    alas: 'var(--purple-100)',
    teks: 'var(--color-text-secondary)',
    emoji: '🙂',
    kata: 'Aman',
  },
  hampir: {
    isi: 'var(--amber-600)',
    alas: 'var(--amber-100)',
    teks: 'var(--amber-700)',
    emoji: '⚠️',
    kata: 'Hampir habis',
  },
  lewat: {
    isi: 'var(--red-600)',
    alas: 'var(--red-100)',
    teks: 'var(--color-text-danger)',
    emoji: '🚨',
    kata: 'Lewat',
  },
};

export interface BarisBudget {
  categoryId: string;
  nama: string;
  budget: number;
  terpakai: number;
}

/** Menggabungkan budget dengan rekap pengeluaran periode yang sama. */
export function gabungBudget(
  budget: BudgetEfektif[],
  rekap: CategorySummary[],
): BarisBudget[] {
  const terpakaiPer = new Map(
    rekap.filter((r) => r.kind === 'pengeluaran').map((r) => [r.category_id, r.total]),
  );
  const namaPer = new Map(rekap.map((r) => [r.category_id, r.category_name]));

  return budget
    .map((b) => ({
      categoryId: b.category_id,
      nama: namaPer.get(b.category_id) ?? '',
      budget: b.amount,
      terpakai: terpakaiPer.get(b.category_id) ?? 0,
    }))
    // Yang paling mepet ditaruh di atas: itu yang perlu dilihat lebih dulu.
    .sort((a, b) => b.terpakai / (b.budget || 1) - a.terpakai / (a.budget || 1));
}

function keadaanDari(rasio: number): Keadaan {
  if (rasio > 1) return 'lewat';
  if (rasio >= 0.8) return 'hampir';
  return 'aman';
}

export function DaftarBudget({
  baris,
  namaKategori,
}: {
  baris: BarisBudget[];
  /** Nama cadangan untuk kategori yang belum punya pengeluaran di periode ini. */
  namaKategori: Map<string, string>;
}) {
  if (baris.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {baris.map((b) => {
        const nama = b.nama || namaKategori.get(b.categoryId) || 'Kategori';
        const rasio = b.budget > 0 ? b.terpakai / b.budget : b.terpakai > 0 ? Infinity : 0;
        const keadaan = keadaanDari(rasio);
        const t = TAMPILAN[keadaan];
        const sisa = b.budget - b.terpakai;
        const persen = Math.round(Math.min(rasio, 9.99) * 100);

        return (
          <div key={b.categoryId} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span aria-hidden="true" style={{ fontSize: 15 }}>
                {emojiKategori(nama, 'pengeluaran')}
              </span>
              <span style={{ flexGrow: 1, minWidth: 0, fontSize: 13, fontWeight: 500 }}>{nama}</span>
              <span className="tnum" style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>
                {formatRupiah(b.terpakai)}
              </span>
              <span style={{ fontSize: 12, color: 'var(--color-text-tertiary)', whiteSpace: 'nowrap' }}>
                / {formatRupiah(b.budget)}
              </span>
            </div>

            <span
              role="img"
              aria-label={`${nama}: terpakai ${formatRupiah(b.terpakai)} dari budget ${formatRupiah(b.budget)}, ${persen} persen. ${t.kata}.`}
              style={{ display: 'block', height: 8, borderRadius: 9999, background: t.alas, overflow: 'hidden' }}
            >
              <span
                style={{
                  display: 'block',
                  height: 8,
                  borderRadius: 9999,
                  background: t.isi,
                  width: `${Math.max(b.terpakai > 0 ? 2 : 0, Math.min(100, persen))}%`,
                  transition: 'width 160ms',
                }}
              />
            </span>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 11 }}>
              <span style={{ color: t.teks, fontWeight: 500 }}>
                <span aria-hidden="true">{t.emoji}</span> {t.kata}
                <span style={{ fontWeight: 400 }}> · {persen}% terpakai</span>
              </span>
              <span className="tnum" style={{ color: sisa < 0 ? 'var(--color-text-danger)' : 'var(--color-text-secondary)', whiteSpace: 'nowrap' }}>
                {sisa < 0
                  ? `Lebih ${formatRupiah(Math.abs(sisa))}`
                  : `Sisa ${formatRupiah(sisa)}`}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
