# Budget Tracker — frontend

Aplikasi pencatat keuangan pribadi. React + TypeScript + Vite, dibungkus sebagai
PWA, dengan Supabase sebagai backend.

Dibangun dari prototipe desain di canvas dan skema `01_schema.sql`. Token warna,
tipografi, dan spasinya diambil langsung dari Bhakta Design System.

---

## Menjalankan di komputer

```bash
npm install
cp .env.example .env     # lalu isi dua nilainya
npm run dev
```

Isi `.env` dari dashboard Supabase:

| Variabel | Lokasi di Supabase |
|---|---|
| `VITE_SUPABASE_URL` | Project Settings → Data API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | Project Settings → API Keys → `anon` `public` |

Keduanya memang ikut terkirim ke browser dan itu aman: anon key dirancang untuk
publik, RLS di database yang menjaga datanya. **Jangan pernah** memasukkan
`service_role` key ke sini.

Sebelum dipakai, pastikan `01_schema.sql` sudah dijalankan di Supabase dan
provider **Email** sudah aktif di Authentication → Providers.

## Perintah

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi ke `dist/` |
| `npm run preview` | Mencoba hasil build secara lokal |
| `npm run typecheck` | Cek TypeScript saja |

---

## Deploy ke Cloudflare Pages

1. Push repo ini ke GitHub.
2. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** →
   **Connect to Git**, pilih repo-nya.
3. Setelan build:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Build output directory: `dist`
4. **Settings → Variables and Secrets**, tambahkan untuk Production dan Preview:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Save and Deploy.

Dua file di `public/` sudah menangani sisanya dan ikut tersalin ke `dist/`:

- `_redirects` — mengarahkan semua rute ke `index.html`, supaya membuka
  `/laporan` langsung dari URL tidak kena 404.
- `_headers` — melarang `sw.js` di-cache lama (kalau tidak, pembaruan aplikasi
  tidak akan pernah sampai ke pengguna) dan meng-cache aset ber-hash selamanya.

Setelah live, tambahkan URL-nya ke Supabase → Authentication → URL Configuration
pada **Site URL** dan **Redirect URLs**, supaya tautan magic link dan atur ulang
password mengarah ke domain Anda, bukan ke localhost.

---

## Struktur

```
src/
├─ auth/AuthProvider.tsx   Sesi Supabase, dibagi ke seluruh aplikasi
├─ components/
│  ├─ AppShell.tsx         Kerangka: sidebar di layar lebar, tab bar di HP
│  ├─ Icon.tsx             Ikon garis inline, ringan
│  ├─ PilihBulan.tsx       Pemilih bulan yang dipakai bersama
│  └─ ui.tsx               Button, Card, Badge, StatTile, BarList, Tabs, Switch…
├─ lib/
│  ├─ supabase.ts          Klien Supabase
│  ├─ database.types.ts    Tipe yang mencerminkan 01_schema.sql
│  ├─ queries.ts           Semua hook TanStack Query
│  ├─ outbox.ts            Antrean transaksi offline (IndexedDB)
│  ├─ format.ts            Rupiah, tanggal, bulan — semua lewat Intl
│  ├─ bulan.ts             Bulan aktif, dipakai lintas halaman
│  └─ useOnline.ts         Status koneksi
├─ pages/                  Masuk, Dashboard, Transaksi, TambahTransaksi,
│                          Laporan, SetUp
└─ styles/
   ├─ tokens.css           Token Bhakta Design System, disalin apa adanya
   └─ app.css              Tata letak responsif
```

---

## Catatan desain

**Satu basis kode untuk web dan mobile.** Di bawah 900px tampil header atas +
tab bar bawah + tombol Catat mengambang; di atasnya berubah jadi sidebar +
konten. Tidak ada dua set komponen.

**Mencatat transaksi selalu lewat antrean.** Setiap transaksi baru masuk ke
IndexedDB dulu, lalu dikirim ke Supabase. Pengguna tidak menunggu jaringan dan
tidak kehilangan catatan saat sinyal buruk. Antrean dicoba ulang otomatis saat
koneksi kembali dan tiap 30 detik; jumlah yang menunggu tampil di header.

**Laporan dibaca dari view, bukan dihitung di browser.** `v_monthly_summary`,
`v_category_summary`, `v_payment_method_summary`, dan `v_account_balances`
mengerjakan agregasinya di database.

**Kategori dan akun diarsipkan, tidak dihapus.** Tombol × mengisi `archived_at`.
Laporan bulan lama tetap utuh.

**Uang disimpan sebagai bilangan bulat rupiah.** Tidak ada pecahan, tidak ada
pembulatan yang meleset. Format tampilan memakai `Intl.NumberFormat('id-ID')`.

**Tanggal tidak pernah lewat `toISOString()`.** Fungsi `hariIni()` membaca
tanggal lokal, supaya transaksi jam 23.00 WIB tidak tercatat di hari berikutnya.

**Jenis transaksi `transfer`.** Tarik tunai dan pindah dana menyentuh dua akun
dan tidak dihitung sebagai pengeluaran — ini perbaikan dari template spreadsheet
aslinya, di mana saldo CASH jadi minus.

**Tanpa library chart.** Batang di Dashboard dan Laporan hanya dua `div`
bersarang. Warna metode pembayaran memakai urutan tetap biru → merah → ungu yang
sudah lolos uji keterbacaan untuk buta warna.

**Komponen design system ditulis ulang.** Komponen Bhakta hasil ekstraksi Figma
isinya terkunci — `Tabs` selalu aktif di posisi kedua, `Toggle` tidak bisa
berubah, `DropdownSelect` tidak bisa dibuka. Yang dipakai di sini adalah
tokennya; komponennya dibangun ulang di `src/components/ui.tsx` dengan props
yang sesungguhnya.

---

## Belum termasuk

- Pengingat harian lewat push notification (butuh Edge Function + Supabase Cron).
- Ekspor PDF/Excel.
- Impor dari file spreadsheet lama.
- Fungsi tutup bulan dan membawa saldo awal otomatis ke bulan berikutnya
  (sebaiknya dibuat sebagai database function lalu dipanggil dengan `rpc()`).
- Dua sakelar di Set Up masih tersimpan di perangkat, belum punya kolom di
  database.
