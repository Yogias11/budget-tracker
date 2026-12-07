import { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatRupiah,
  formatRupiahRingkas,
  formatTanggalPanjang,
  formatTanggalPendek,
  hariIni,
} from '../lib/format';
import type { TransactionRow } from '../lib/database.types';

/**
 * Saldo berjalan sepanjang satu periode gajian.
 *
 * Satu seri saja, dan itu disengaja. Varian "pemasukan vs pengeluaran" perlu
 * hijau dan merah berdampingan, dan pasangan itu gagal uji buta warna deutan
 * (jarak warna 5.0, ambangnya 8) — dua garis yang tidak bisa dibedakan sebagian
 * pembaca. Garis saldo menjawab pertanyaan yang sebenarnya dicari di halaman
 * ini, "cukup tidak sampai gajian berikutnya", tanpa masalah itu.
 *
 * Titik terakhir garis ini selalu sama dengan kartu Total Aset di atasnya:
 * keduanya saldo awal + masuk − keluar − saving.
 */

const TINGGI = 220;
const PAD = { atas: 16, kanan: 76, bawah: 28, kiri: 68 };
const MAKS_HARI = 400;

/** Lebar sebenarnya dari wadahnya, supaya garis 2px benar-benar 2px. */
function useLebar() {
  const ref = useRef<HTMLDivElement>(null);
  const [lebar, setLebar] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setLebar(e.contentRect.width));
    ro.observe(el);
    setLebar(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  return [ref, lebar] as const;
}

/** Semua tanggal dari `mulai` sampai `sampai`, inklusif. */
function deretTanggal(mulai: string, sampai: string): string[] {
  const [ya, ma, da] = mulai.split('-').map(Number);
  const [yb, mb, db] = sampai.split('-').map(Number);
  const d = new Date(ya, ma - 1, da);
  const akhir = new Date(yb, mb - 1, db);
  const keluar: string[] = [];
  const p = (n: number) => String(n).padStart(2, '0');
  while (d <= akhir && keluar.length < MAKS_HARI) {
    keluar.push(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`);
    d.setDate(d.getDate() + 1);
  }
  return keluar;
}

/** Langkah sumbu yang bulat: 1, 2, atau 5 kali pangkat sepuluh. */
function langkahBulat(kasar: number): number {
  const pangkat = Math.pow(10, Math.floor(Math.log10(kasar)));
  const sisa = kasar / pangkat;
  return (sisa > 5 ? 10 : sisa > 2 ? 5 : sisa > 1 ? 2 : 1) * pangkat;
}

export function GrafikSaldo({
  mulai,
  selesai,
  saldoAwal,
  transaksi,
}: {
  mulai: string;
  selesai: string;
  saldoAwal: number;
  transaksi: TransactionRow[];
}) {
  const [ref, lebar] = useLebar();
  const [sorot, setSorot] = useState<number | null>(null);

  const titik = useMemo(() => {
    // Periode berjalan belum punya penutup, jadi garisnya berhenti hari ini.
    // Transaksi bertanggal maju tetap ditarik masuk, supaya titik terakhir
    // garis ini benar-benar sama dengan kartu Total Aset.
    const terakhirTx = transaksi.reduce((a, t) => (t.occurred_on > a ? t.occurred_on : a), '');
    const ini = terakhirTx > hariIni() ? terakhirTx : hariIni();
    const sampai = selesai > ini ? (ini > mulai ? ini : mulai) : selesai;

    const perHari = new Map<string, number>();
    transaksi.forEach((t) => {
      if (t.kind === 'transfer') return;
      const arah = t.kind === 'pemasukan' ? 1 : -1;
      perHari.set(t.occurred_on, (perHari.get(t.occurred_on) ?? 0) + arah * t.amount);
    });

    let jalan = saldoAwal;
    return deretTanggal(mulai, sampai).map((tanggal) => {
      const ubah = perHari.get(tanggal) ?? 0;
      jalan += ubah;
      return { tanggal, saldo: jalan, ubah };
    });
  }, [mulai, selesai, saldoAwal, transaksi]);

  const skala = useMemo(() => {
    const nilai = titik.map((t) => t.saldo);
    const atas = Math.max(0, ...nilai);
    const bawah = Math.min(0, ...nilai);
    const rentang = atas - bawah || 1;
    const langkah = langkahBulat(rentang / 3);
    const yMaks = Math.ceil(atas / langkah) * langkah;
    const yMin = Math.floor(bawah / langkah) * langkah;

    const tanda: number[] = [];
    for (let v = yMin; v <= yMaks + langkah / 2; v += langkah) tanda.push(v);
    return { yMin, yMaks: yMaks === yMin ? yMin + langkah : yMaks, tanda };
  }, [titik]);

  if (titik.length === 0) return null;

  const tinggiPlot = TINGGI - PAD.atas - PAD.bawah;
  const lebarPlot = Math.max(0, lebar - PAD.kiri - PAD.kanan);
  const siap = lebarPlot > 0;

  const x = (i: number) =>
    PAD.kiri + (titik.length === 1 ? lebarPlot / 2 : (i / (titik.length - 1)) * lebarPlot);
  const y = (v: number) =>
    PAD.atas + tinggiPlot - ((v - skala.yMin) / (skala.yMaks - skala.yMin)) * tinggiPlot;

  const garis = titik.map((t, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(t.saldo)}`).join(' ');
  const dasar = y(Math.max(skala.yMin, 0));
  const area = `${garis} L${x(titik.length - 1)},${dasar} L${x(0)},${dasar} Z`;

  const akhir = titik[titik.length - 1];
  const aktif = sorot === null ? null : titik[sorot];
  const adaMinus = skala.yMin < 0;

  // Label tanggal secukupnya: tidak pernah lebih dari enam, supaya tidak bertumpuk.
  const lompat = Math.max(1, Math.ceil(titik.length / 6));
  const tandaX = titik
    .map((t, i) => ({ ...t, i }))
    .filter((_, i) => i % lompat === 0 || i === titik.length - 1);

  function dariPointer(klienX: number) {
    const kotak = ref.current?.getBoundingClientRect();
    if (!kotak || titik.length === 0) return;
    const rel = klienX - kotak.left - PAD.kiri;
    const i = Math.round((rel / (lebarPlot || 1)) * (titik.length - 1));
    setSorot(Math.max(0, Math.min(titik.length - 1, i)));
  }

  return (
    <div ref={ref} style={{ position: 'relative', width: '100%' }}>
      {siap ? (
        <svg
          width={lebar}
          height={TINGGI}
          role="img"
          tabIndex={0}
          aria-label={`Saldo berjalan dari ${formatTanggalPendek(titik[0].tanggal)} sampai ${formatTanggalPendek(akhir.tanggal)}, berakhir di ${formatRupiah(akhir.saldo)}. Rinciannya ada di tabel di bawah grafik.`}
          style={{ display: 'block', touchAction: 'pan-y', outlineOffset: 2 }}
          onPointerMove={(e) => dariPointer(e.clientX)}
          onPointerLeave={() => setSorot(null)}
          onFocus={() => setSorot(titik.length - 1)}
          onBlur={() => setSorot(null)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            setSorot((s) => {
              const dasarIdx = s ?? titik.length - 1;
              const next = dasarIdx + (e.key === 'ArrowRight' ? 1 : -1);
              return Math.max(0, Math.min(titik.length - 1, next));
            });
          }}
        >
          {/* Garis bantu, hairline dan padam. */}
          {skala.tanda.map((v) => (
            <g key={v}>
              <line
                x1={PAD.kiri}
                x2={lebar - PAD.kanan}
                y1={y(v)}
                y2={y(v)}
                stroke={v === 0 && adaMinus ? 'var(--color-border-default)' : 'var(--color-border-subtle)'}
                strokeWidth={1}
              />
              <text
                x={PAD.kiri - 10}
                y={y(v) + 4}
                textAnchor="end"
                style={{ fontSize: 11, fill: 'var(--color-text-tertiary)' }}
              >
                {formatRupiahRingkas(v)}
              </text>
            </g>
          ))}

          {tandaX.map((t) => (
            <text
              key={t.tanggal}
              x={x(t.i)}
              y={TINGGI - 8}
              textAnchor={t.i === 0 ? 'start' : t.i === titik.length - 1 ? 'end' : 'middle'}
              style={{ fontSize: 11, fill: 'var(--color-text-tertiary)' }}
            >
              {formatTanggalPendek(t.tanggal)}
            </text>
          ))}

          <path d={area} fill="var(--chart-1)" fillOpacity={0.1} />
          <path
            d={garis}
            fill="none"
            stroke="var(--chart-1)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Nilai akhir diberi label langsung; sisanya lewat sumbu dan tabel. */}
          <circle
            cx={x(titik.length - 1)}
            cy={y(akhir.saldo)}
            r={4}
            fill="var(--chart-1)"
            stroke="var(--color-bg-default)"
            strokeWidth={2}
          />
          <text
            x={lebar - PAD.kanan + 10}
            y={y(akhir.saldo) + 4}
            textAnchor="start"
            style={{ fontSize: 12, fontWeight: 600, fill: 'var(--color-text-primary)' }}
          >
            {formatRupiahRingkas(akhir.saldo)}
          </text>

          {aktif ? (
            <g>
              <line
                x1={x(sorot!)}
                x2={x(sorot!)}
                y1={PAD.atas}
                y2={PAD.atas + tinggiPlot}
                stroke="var(--color-border-default)"
                strokeWidth={1}
              />
              <circle
                cx={x(sorot!)}
                cy={y(aktif.saldo)}
                r={4}
                fill="var(--chart-1)"
                stroke="var(--color-bg-default)"
                strokeWidth={2}
              />
            </g>
          ) : null}
        </svg>
      ) : (
        <div style={{ height: TINGGI }} />
      )}

      {aktif ? (
        <div
          role="status"
          style={{
            position: 'absolute',
            top: 0,
            left: Math.max(0, Math.min(x(sorot!) - 80, Math.max(0, lebar - 168))),
            width: 168,
            pointerEvents: 'none',
            padding: '8px 10px',
            borderRadius: 10,
            background: 'var(--color-bg-default)',
            boxShadow: '0 1px 2px rgba(31,26,46,.08), 0 8px 24px rgba(31,26,46,.12)',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <span style={{ fontWeight: 700, fontSize: 14, lineHeight: '20px' }}>
            {formatRupiah(aktif.saldo)}
          </span>
          <span style={{ fontSize: 11, lineHeight: '15px', color: 'var(--color-text-secondary)' }}>
            {formatTanggalPanjang(aktif.tanggal)}
          </span>
          {aktif.ubah !== 0 ? (
            <span className="tnum" style={{ fontSize: 11, lineHeight: '15px', color: 'var(--color-text-secondary)' }}>
              Hari itu {aktif.ubah > 0 ? 'bertambah' : 'berkurang'} {formatRupiah(Math.abs(aktif.ubah))}
            </span>
          ) : (
            <span style={{ fontSize: 11, lineHeight: '15px', color: 'var(--color-text-tertiary)' }}>
              Tidak ada catatan hari itu
            </span>
          )}
        </div>
      ) : null}

      {/* Tabel supaya setiap angka tetap terbaca tanpa menunjuk grafiknya. */}
      <details style={{ marginTop: 8 }}>
        <summary style={{ cursor: 'pointer', fontSize: 12, color: 'var(--color-text-secondary)' }}>
          Lihat angkanya sebagai tabel
        </summary>
        <div style={{ maxHeight: 220, overflowY: 'auto', marginTop: 8 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <caption className="sr-only">Saldo berjalan per hari sepanjang periode</caption>
            <thead>
              <tr>
                <th scope="col" style={{ textAlign: 'left', padding: '4px 0', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                  Tanggal
                </th>
                <th scope="col" style={{ textAlign: 'right', padding: '4px 0', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                  Perubahan
                </th>
                <th scope="col" style={{ textAlign: 'right', padding: '4px 0', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                  Saldo
                </th>
              </tr>
            </thead>
            <tbody>
              {titik
                .filter((t, i) => t.ubah !== 0 || i === 0 || i === titik.length - 1)
                .map((t) => (
                  <tr key={t.tanggal} style={{ borderTop: '1px solid var(--color-border-subtle)' }}>
                    <th scope="row" style={{ textAlign: 'left', padding: '4px 0', fontWeight: 400 }}>
                      {formatTanggalPendek(t.tanggal)}
                    </th>
                    <td className="tnum" style={{ textAlign: 'right', padding: '4px 0', color: 'var(--color-text-secondary)' }}>
                      {t.ubah === 0 ? '—' : `${t.ubah > 0 ? '+ ' : '− '}${formatRupiah(Math.abs(t.ubah))}`}
                    </td>
                    <td
                      className="tnum"
                      style={{
                        textAlign: 'right',
                        padding: '4px 0',
                        fontWeight: 600,
                        color: t.saldo < 0 ? 'var(--color-text-danger)' : undefined,
                      }}
                    >
                      {formatRupiah(t.saldo)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
