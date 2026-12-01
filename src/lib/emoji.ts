/**
 * Emoji untuk kategori dan akun.
 *
 * Emoji di sini selalu hiasan yang mendampingi teks, tidak pernah menggantikannya.
 * Semua tempat yang memakainya menandai emoji dengan aria-hidden, supaya pembaca
 * layar membacakan "Bahan makan", bukan "beras ... Bahan makan".
 *
 * Nama kategori dibuat sendiri oleh pengguna, jadi pencocokannya memakai kata
 * kunci, bukan daftar tetap. Yang tidak cocok tetap dapat emoji — dipilih dari
 * sidik nama supaya satu kategori selalu mendapat emoji yang sama.
 */

type Aturan = [kunci: string[], emoji: string];

const PENGELUARAN: Aturan[] = [
  [['bahan makan', 'sembako', 'beras', 'dapur', 'masak'], '🍚'],
  [['makan', 'kuliner', 'warung', 'resto', 'gofood'], '🍜'],
  [['jajan', 'snack', 'camilan', 'kopi', 'ngopi'], '🧋'],
  [['bensin', 'bbm', 'pertalite', 'solar', 'isi ulang'], '⛽'],
  [['transport', 'ojek', 'grab', 'gojek', 'parkir', 'tol', 'angkot'], '🛵'],
  [['mobil', 'motor', 'servis', 'kendaraan', 'bengkel'], '🚗'],
  [['listrik', 'pln', 'token'], '💡'],
  [['air', 'pdam'], '🚿'],
  [['gas', 'elpiji', 'lpg'], '🔥'],
  [['pulsa', 'internet', 'wifi', 'kuota', 'paket data'], '📶'],
  [['langganan', 'netflix', 'spotify', 'youtube'], '📺'],
  [['sekolah', 'spp', 'kuliah', 'les', 'buku', 'alat tulis'], '🎒'],
  [['anak', 'bayi', 'popok', 'susu'], '🧸'],
  [['kesehatan', 'obat', 'dokter', 'rumah sakit', 'bpjs', 'vitamin'], '💊'],
  [['belanja', 'shopee', 'tokopedia', 'olshop'], '🛍️'],
  [['baju', 'pakaian', 'sepatu', 'fashion'], '👕'],
  [['sewa', 'kontrakan', 'kos', 'cicilan rumah', 'kpr'], '🏠'],
  [['rumah tangga', 'perabot', 'kebersihan', 'sabun'], '🧽'],
  [['laundry', 'cuci'], '🧺'],
  [['zakat', 'sedekah', 'infak', 'donasi', 'amal'], '🤲'],
  [['hiburan', 'nonton', 'bioskop', 'game', 'jalan-jalan', 'liburan'], '🎬'],
  [['hadiah', 'kado', 'nikahan', 'kondangan'], '🎁'],
  [['pajak', 'administrasi', 'biaya bank', 'admin'], '🧾'],
  [['hutang', 'utang', 'cicilan', 'pinjaman', 'kredit'], '📉'],
  [['rokok'], '🚬'],
  [['hewan', 'kucing', 'anjing', 'pakan'], '🐱'],
  [['salon', 'potong rambut', 'skincare', 'kosmetik'], '💅'],
  [['olahraga', 'gym', 'fitness'], '🏋️'],
];

const PEMASUKAN: Aturan[] = [
  [['gaji', 'salary', 'upah'], '💰'],
  [['thr', 'tunjangan hari raya'], '🧧'],
  [['bonus', 'insentif', 'komisi', 'lembur'], '🎉'],
  [['usaha', 'jualan', 'dagang', 'toko', 'bisnis', 'omzet'], '🏪'],
  [['freelance', 'proyek', 'sampingan', 'honor'], '💻'],
  [['hadiah', 'pemberian', 'kado', 'angpao'], '🎁'],
  [['bunga', 'deposito', 'dividen', 'investasi', 'saham', 'reksadana'], '📈'],
  [['sewa', 'kontrakan'], '🔑'],
  [['refund', 'cashback', 'pengembalian'], '↩️'],
];

const SAVING: Aturan[] = [
  [['darurat', 'emergency'], '🛟'],
  [['emas', 'logam mulia', 'antam'], '🪙'],
  [['haji', 'umroh', 'umrah'], '🕌'],
  [['nikah', 'menikah', 'pernikahan'], '💍'],
  [['rumah', 'properti', 'tanah'], '🏡'],
  [['kendaraan', 'mobil', 'motor'], '🚙'],
  [['pendidikan', 'sekolah', 'kuliah', 'anak'], '🎓'],
  [['liburan', 'jalan-jalan', 'traveling', 'umroh'], '✈️'],
  [['pensiun', 'masa tua'], '🌴'],
  [['investasi', 'saham', 'reksadana', 'crypto'], '📈'],
];

const AKUN: Aturan[] = [
  [['cash', 'tunai', 'dompet'], '💵'],
  [['dana', 'ovo', 'gopay', 'shopeepay', 'linkaja', 'e-wallet', 'ewallet'], '📱'],
  [['jago', 'jenius', 'seabank', 'blu', 'neo', 'allo'], '🪙'],
  [['bca', 'bri', 'bni', 'mandiri', 'bsi', 'cimb', 'permata', 'danamon', 'bank'], '🏦'],
  [['kartu', 'kredit', 'credit'], '💳'],
  [['celengan', 'tabungan', 'nabung'], '🐷'],
  [['emas', 'logam mulia'], '🥇'],
];

/** Dipakai kalau tidak ada kata kunci yang cocok. Tetap, bukan acak. */
const CADANGAN = ['🫙', '🧺', '🎈', '🌸', '🍀', '🐣', '🧁', '🪁', '🎀', '🌼'];

function cocok(nama: string, aturan: Aturan[]): string | null {
  const n = nama.toLowerCase();
  for (const [kunci, emoji] of aturan) {
    if (kunci.some((k) => n.includes(k))) return emoji;
  }
  return null;
}

/** Sidik sederhana supaya nama yang sama selalu dapat emoji cadangan yang sama. */
function sidik(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export type JenisEmoji = 'pemasukan' | 'pengeluaran' | 'saving' | 'transfer';

/** Emoji untuk sebuah kategori, dipilih dari namanya dan jenisnya. */
export function emojiKategori(nama: string | null | undefined, jenis?: JenisEmoji): string {
  if (jenis === 'transfer') return '🔁';
  if (!nama) return '🧾';

  const daftar =
    jenis === 'pemasukan' ? PEMASUKAN : jenis === 'saving' ? SAVING : PENGELUARAN;

  // Kata kunci jenisnya sendiri lebih dulu, baru dua daftar lain sebagai cadangan,
  // supaya "Bonus" yang terlanjur dibuat sebagai pengeluaran tetap dapat emoji.
  return (
    cocok(nama, daftar) ??
    cocok(nama, PENGELUARAN) ??
    cocok(nama, PEMASUKAN) ??
    cocok(nama, SAVING) ??
    CADANGAN[sidik(nama) % CADANGAN.length]
  );
}

/** Emoji untuk sebuah akun, misalnya "BCA ISTRI" jadi bank. */
export function emojiAkun(nama: string | null | undefined): string {
  if (!nama) return '👛';
  return cocok(nama, AKUN) ?? '👛';
}
