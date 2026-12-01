import { get, set } from 'idb-keyval';
import { supabase } from './supabase';
import type { TransactionKind } from './database.types';

/**
 * Antrean transaksi offline.
 *
 * Mencatat pengeluaran sering dilakukan sambil berdiri di warung, di tempat
 * yang sinyalnya buruk. Transaksi baru selalu masuk ke antrean di IndexedDB
 * lebih dulu, lalu dikirim ke Supabase begitu ada koneksi. Pengguna tidak
 * perlu menunggu dan tidak kehilangan catatan.
 */

const KEY = 'budget-tracker/outbox/v1';

export interface NewTransaction {
  occurred_on: string;
  kind: TransactionKind;
  amount: number;
  category_id: string | null;
  account_id: string | null;
  from_account_id: string | null;
  to_account_id: string | null;
  note: string | null;
}

export interface PendingItem {
  localId: string;
  payload: NewTransaction;
  createdAt: number;
  /** Diisi kalau server menolak, supaya tidak dicoba terus-menerus. */
  error?: string;
}

async function baca(): Promise<PendingItem[]> {
  return (await get<PendingItem[]>(KEY)) ?? [];
}

async function tulis(items: PendingItem[]): Promise<void> {
  await set(KEY, items);
}

export async function antrean(): Promise<PendingItem[]> {
  return baca();
}

export async function jumlahTertunda(): Promise<number> {
  return (await baca()).filter((i) => !i.error).length;
}

export async function antre(payload: NewTransaction): Promise<PendingItem> {
  const item: PendingItem = {
    localId: crypto.randomUUID(),
    payload,
    createdAt: Date.now(),
  };
  await tulis([...(await baca()), item]);
  return item;
}

export async function buangDariAntrean(localId: string): Promise<void> {
  await tulis((await baca()).filter((i) => i.localId !== localId));
}

export interface HasilKirim {
  terkirim: number;
  gagal: number;
}

/**
 * Mengirim seluruh antrean. Aman dipanggil berkali-kali: item yang berhasil
 * langsung dibuang, item yang ditolak server ditandai dan dilewati.
 */
export async function kirimAntrean(userId: string): Promise<HasilKirim> {
  const items = await baca();
  if (items.length === 0) return { terkirim: 0, gagal: 0 };

  let terkirim = 0;
  let gagal = 0;
  const sisa: PendingItem[] = [];

  for (const item of items) {
    if (item.error) {
      sisa.push(item);
      continue;
    }
    const { error } = await supabase
      .from('transactions')
      .insert({ ...item.payload, user_id: userId });

    if (!error) {
      terkirim += 1;
      continue;
    }

    // Kode 23xxx = pelanggaran constraint, artinya data memang salah dan
    // mencoba ulang tidak akan menolong. Selain itu dianggap masalah jaringan.
    const permanen = typeof error.code === 'string' && error.code.startsWith('23');
    if (permanen) {
      gagal += 1;
      sisa.push({ ...item, error: error.message });
    } else {
      sisa.push(item);
    }
  }

  await tulis(sisa);
  return { terkirim, gagal };
}
