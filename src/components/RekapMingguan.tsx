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
 * Pemasukan dan pengeluaran per minggu kalender, Senin sampai Minggu, sebagai
 * satu grafik batang berpasangan.
 *
 * Minggu pertama dan terakhir biasanya terpotong, karena periode gajian jarang
 * mulai tepat hari Senin. Minggu 1 berjalan dari tanggal gajian sampai Minggu
 * terdekat; minggu terakhir berhenti di penutup periode.
 *
 * Soal warna. Pasangan hijau-merah yang dipakai di tempat lain di aplikasi ini
 * (#16A34A dan #DC2626) hanya terpaut jarak warna 5.0 pada penglihatan deutan,
 * di bawah ambang 8 — dua batang bersebelahan jadi tidak terbedakan. Hijaunya
 * dinaikkan satu langkah ke --green-500 (#22C55E), dan jaraknya naik ke 13.3.
 * Merahnya tetap sama dengan seluruh aplikasi.
 *
 * Hijau yang lebih terang itu sendiri turun di bawah rasio kontras 3:1 terhadap
 * latar putih. Itu boleh asal nilainya tetap terbaca tanpa mengandalkan warna,
 * dan di sini ada tiga jalan: legenda bertanda, pembacaan angka di atas grafik,
 * dan tabel lengkap di bawahnya.
 */

const HIJAU = 'var(--green-500)';
const MERAH = 'var(--red-600)';

const TINGGI_TRACK = 132;
const LEBAR_BATANG = 22;
/** Padding atas tiap tombol grup; sumbu dan garis bantu ikut digeser sejauh ini. */
const PAD_ATAS = 4;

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

/** Langkah sumbu yang bulat: 1, 2, atau 5 kali pangkat sepuluh. */
function langkahBulat(kasar: number): number {
  if (kasar <= 0) return 1;
  const pangkat = Math.pow(10, Math.floor(Math.log10(kasar)));
  const sisa = kasar / pangkat;
  return (sisa > 5 ? 10 : sisa > 2 ? 5 : sisa > 1 ? 2 : 1) * pangkat;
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

/* ------------------------------------------------------------- grafik -- */

function Kunci({ warna, teks }: { warna: string; teks: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span
        aria-hidden="true"
        style={{ width: 10, height: 10, borderRadius: 3, background: warna, flexShrink: 0 }}
      />
      <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{teks}</span>
    </span>
  );
}

function Grup({
  minggu,
  yMaks,
  terpilih,
  disorot,
  onPilih,
  onSorot,
}: {
  minggu: Minggu;
  yMaks: number;
  terpilih: boolean;
  disorot: boolean;
  onPilih: () => void;
  onSorot: (v: boolean) => void;
}) {
  const tinggi = (v: number) => (v > 0 ? Math.max(3, (v / yMaks) * TINGGI_TRACK) : 0);
  const aktif = terpilih || disorot;

  return (
    <button
      type="button"
      onClick={onPilih}
      onPointerEnter={() => onSorot(true)}
      onPointerLeave={() => onSorot(false)}
      onFocus={() => onSorot(true)}
      onBlur={() => onSorot(false)}
      aria-pressed={terpilih}
      aria-label={
        `Minggu ${minggu.ke}, ${rentang(minggu.mulai, minggu.selesai)}. ` +
        `Pemasukan ${formatRupiah(minggu.pemasukan)}, pengeluaran ${formatRupiah(minggu.pengeluaran)}. ` +
        `Klik untuk melihat transaksinya.`
      }
      style={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        padding: `${PAD_ATAS}px 2px 2px`,
        border: 0,
        borderRadius: 8,
        background: terpilih ? 'var(--color-bg-brand-subtle)' : 'transparent',
        cursor: 'pointer',
      }}
    >
      {/* Dua batang bersebelahan, dipisah 2px warna latar. */}
      <span
        style={{
          height: TINGGI_TRACK,
          width: '100%',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: 2,
        }}
      >
        {([
          [minggu.pemasukan, HIJAU],
          [minggu.pengeluaran, MERAH],
        ] as const).map(([nilai, warna], i) => (
          <span
            key={i}
            style={{
              display: 'block',
              flex: 1,
              maxWidth: LEBAR_BATANG,
              height: tinggi(nilai),
              borderRadius: '4px 4px 0 0',
              background: warna,
              opacity: disorot && !terpilih ? 0.82 : 1,
              transition: 'opacity 120ms',
            }}
          />
        ))}
      </span>

      <span style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
        <span
          style={{
            fontSize: 11,
            lineHeight: '14px',
            fontWeight: aktif ? 600 : 500,
            color: aktif ? 'var(--color-text-brand)' : 'var(--color-text-secondary)',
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

/* -------------------------------------------------------------- utama -- */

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
  const [sorot, setSorot] = useState<number | null>(null);

  const minggu = useMemo(
    () => hitungMinggu(mulai, selesai, transaksi),
    [mulai, selesai, transaksi],
  );

  if (minggu.length === 0) return null;

  const puncak = Math.max(0, ...minggu.map((m) => Math.max(m.pemasukan, m.pengeluaran)));
  const langkah = langkahBulat(puncak / 3);
  const yMaks = Math.max(langkah, Math.ceil(puncak / langkah) * langkah);
  const tanda: number[] = [];
  for (let v = 0; v <= yMaks + langkah / 2; v += langkah) tanda.push(v);

  const sel = (m: Minggu) => m.pemasukan - m.pengeluaran - m.saving;
  const adaSaving = minggu.some((m) => m.saving > 0);
  const jumlahKolom = adaSaving ? 5 : 4;
  const pilih = (ke: number) => setTerpilih((s) => (s === ke ? null : ke));

  // Satu baris pembacaan angka untuk seluruh grafik. Lebih aman daripada label
  // di atas tiap batang, yang pada lebar 22px pasti terpotong atau bertabrakan.
  const dibaca = minggu.find((m) => m.ke === (sorot ?? terpilih));
  const totalMasuk = minggu.reduce((a, m) => a + m.pemasukan, 0);
  const totalKeluar = minggu.reduce((a, m) => a + m.pengeluaran, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <Kunci warna={HIJAU} teks="Pemasukan" />
          <Kunci warna={MERAH} teks="Pengeluaran" />
        </span>

        <span role="status" style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
          {dibaca ? (
            <>
              <strong style={{ color: 'var(--color-text-primary)' }}>Minggu {dibaca.ke}</strong>
              {' · '}
              {rentang(dibaca.mulai, dibaca.selesai)}
              {' · masuk '}
              <span className="tnum" style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                {formatRupiah(dibaca.pemasukan)}
              </span>
              {' · keluar '}
              <span className="tnum" style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                {formatRupiah(dibaca.pengeluaran)}
              </span>
            </>
          ) : (
            <>
              Seluruh periode · masuk{' '}
              <span className="tnum" style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                {formatRupiah(totalMasuk)}
              </span>
              {' · keluar '}
              <span className="tnum" style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                {formatRupiah(totalKeluar)}
              </span>
            </>
          )}
        </span>
      </div>

      <div style={{ display: 'flex', gap: 10 }}>
        {/* Sumbu nilai. marginTop menyamakan titik nolnya dengan area batang,
            yang tergeser oleh padding atas tombol tiap grup. */}
        <div style={{ position: 'relative', height: TINGGI_TRACK, width: 54, flexShrink: 0, marginTop: PAD_ATAS }}>
          {tanda.map((v) => (
            <span
              key={v}
              style={{
                position: 'absolute',
                right: 0,
                top: TINGGI_TRACK - (v / yMaks) * TINGGI_TRACK - 7,
                fontSize: 10,
                lineHeight: '14px',
                color: 'var(--color-text-tertiary)',
                whiteSpace: 'nowrap',
              }}
              className="tnum"
            >
              {formatRupiahRingkas(v)}
            </span>
          ))}
        </div>

        <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
          {/* Garis bantu, hairline dan padam, hanya setinggi area batang. */}
          <div
            aria-hidden="true"
            style={{ position: 'absolute', top: PAD_ATAS, left: 0, right: 0, height: TINGGI_TRACK }}
          >
            {tanda.map((v) => (
              <span
                key={v}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: TINGGI_TRACK - (v / yMaks) * TINGGI_TRACK,
                  height: 1,
                  background: v === 0 ? 'var(--color-border-default)' : 'var(--color-border-subtle)',
                }}
              />
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, position: 'relative' }}>
            {minggu.map((m) => (
              <Grup
                key={m.ke}
                minggu={m}
                yMaks={yMaks}
                terpilih={terpilih === m.ke}
                disorot={sorot === m.ke}
                onPilih={() => pilih(m.ke)}
                onSorot={(v) => setSorot(v ? m.ke : null)}
              />
            ))}
          </div>
        </div>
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
                {formatRupiah(totalMasuk)}
              </td>
              <td className="tnum" style={{ ...td('right'), fontWeight: 600 }}>
                {formatRupiah(totalKeluar)}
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

/* ------------------------------------------------------------ rincian -- */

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
