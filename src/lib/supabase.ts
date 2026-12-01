import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Apakah kedua environment variable sudah terisi saat build.
 *
 * Sengaja TIDAK melempar error di sini. Modul ini dimuat paling awal, jadi
 * melempar error akan menghentikan React sebelum sempat menggambar apa pun —
 * hasilnya halaman putih kosong tanpa penjelasan. main.tsx yang menampilkan
 * layar penjelasan kalau nilainya false.
 */
export const konfigurasiLengkap = Boolean(url && anonKey);

export const supabase = createClient(
  url || 'https://belum-dikonfigurasi.supabase.co',
  anonKey || 'belum-dikonfigurasi',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);
