import { useMemo } from 'react';

/**
 * Hiasan emoji yang tersebar di latar halaman.
 *
 * Tiga hal yang menjaganya tidak mengganggu pekerjaan utama, yaitu membaca angka:
 *
 * - Kartu di aplikasi ini berlatar putih pekat, jadi pola ini hanya terlihat di
 *   sela-sela kartu dan tidak pernah berada di belakang teks mana pun.
 * - Sangat samar, dan tidak bergerak. Latar yang bergerak di belakang laporan
 *   keuangan cepat terasa mengganggu.
 * - aria-hidden dan pointer-events none: tidak terbaca pembaca layar, tidak bisa
 *   disorot, tidak menghalangi klik.
 *
 * Dipasang sebagai anak pertama .shell. Karena .shell punya z-index 1, lapisan
 * ini perlu z-index -1 supaya jatuh di belakang isi aplikasi, bukan di depannya.
 */

const HIASAN = [
  '💰', '🐷', '🧾', '🛍️', '🧋', '🍚', '🛵', '🏠',
  '🎁', '🪙', '💡', '🧧', '📈', '🫙', '🧺', '🎒',
  '🏦', '💵', '🌸', '🍀', '🧁', '🎈',
];

/** Acak yang selalu menghasilkan susunan sama, supaya tidak berubah tiap render. */
function acakTetap(benih: number) {
  let s = benih;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function LatarEmoji() {
  const butir = useMemo(() => {
    const acak = acakTetap(20261201);
    // Dibagi rata ke dalam kisi 6 x 8 lalu digeser sedikit, supaya sebarannya
    // merata tapi tidak terlihat seperti kisi.
    const kolom = 6;
    const baris = 8;
    const hasil: { kiri: number; atas: number; ukuran: number; putar: number; isi: string }[] = [];

    for (let b = 0; b < baris; b += 1) {
      for (let k = 0; k < kolom; k += 1) {
        if (acak() < 0.25) continue; // beberapa sel sengaja dikosongkan
        hasil.push({
          kiri: ((k + 0.5 + (acak() - 0.5) * 0.7) / kolom) * 100,
          atas: ((b + 0.5 + (acak() - 0.5) * 0.7) / baris) * 100,
          ukuran: 20 + acak() * 22,
          putar: (acak() - 0.5) * 36,
          isi: HIASAN[Math.floor(acak() * HIASAN.length)],
        });
      }
    }
    return hasil;
  }, []);

  return (
    <div
      aria-hidden="true"
      className="latar-emoji"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: -1,
        pointerEvents: 'none',
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {butir.map((e, i) => (
        <span
          key={i}
          style={{
            position: 'absolute',
            left: `${e.kiri}%`,
            top: `${e.atas}%`,
            fontSize: e.ukuran,
            lineHeight: 1,
            opacity: 0.13,
            transform: `translate(-50%, -50%) rotate(${e.putar}deg)`,
          }}
        >
          {e.isi}
        </span>
      ))}
    </div>
  );
}
