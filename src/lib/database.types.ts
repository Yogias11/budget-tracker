/**
 * Tipe yang mencerminkan 01_schema.sql.
 *
 * Kalau nanti skemanya berubah, cara paling aman adalah generate ulang:
 *   npx supabase gen types typescript --project-id <ref> > src/lib/database.types.ts
 */

export type CategoryKind = 'pemasukan' | 'pengeluaran' | 'saving';
export type TransactionKind = CategoryKind | 'transfer';

export interface Profile {
  id: string;
  display_name: string;
  timezone: string;
  currency: string;
}

export interface Account {
  id: string;
  user_id: string;
  name: string;
  sort_order: number;
  archived_at: string | null;
}

export interface Category {
  id: string;
  user_id: string;
  kind: CategoryKind;
  name: string;
  sort_order: number;
  archived_at: string | null;
}

export interface Period {
  id: string;
  user_id: string;
  /** Selalu tanggal 1, format YYYY-MM-DD */
  month: string;
  opening_balance: number;
  closed_at: string | null;
}

/**
 * Batas tanggal satu periode gajian, dari view v_period_bounds.
 * Periode dimulai saat gaji istri dicatat, bukan tanggal 1.
 */
export interface PeriodBounds {
  /** Nama periode. Selalu tanggal 1, format YYYY-MM-DD, sama seperti Period.month */
  month: string;
  start_on: string;
  end_on: string;
}

/**
 * Budget satu kategori pada satu periode, hasil budget_efektif().
 * Hanya kategori yang pernah dianggarkan yang muncul.
 */
export interface BudgetEfektif {
  category_id: string;
  amount: number;
  /** Periode saat angka ini terakhir diisi; ia berlaku terus sampai diubah. */
  berlaku_sejak: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  /** Tanggal lokal, format YYYY-MM-DD */
  occurred_on: string;
  kind: TransactionKind;
  amount: number;
  category_id: string | null;
  account_id: string | null;
  from_account_id: string | null;
  to_account_id: string | null;
  note: string | null;
  created_at: string;
}

/** Baris transaksi berikut nama kategori dan akunnya, hasil join. */
export interface TransactionRow extends Transaction {
  categories: { name: string; kind: CategoryKind } | null;
  accounts: { name: string } | null;
}

export interface MonthlySummary {
  user_id: string;
  month: string;
  saldo_awal: number;
  pemasukan: number;
  pengeluaran: number;
  saving: number;
  jumlah_transaksi: number;
  aset_lancar: number;
  aset_lancar_rumus_sheet: number;
  terkunci: boolean;
}

export interface CategorySummary {
  user_id: string;
  month: string;
  kind: CategoryKind;
  category_id: string;
  category_name: string;
  total: number;
  jumlah_transaksi: number;
  persen: number | null;
}

export interface PaymentMethodSummary {
  user_id: string;
  month: string;
  account_id: string;
  account_name: string;
  total: number;
  jumlah_transaksi: number;
  persen: number | null;
}

export interface AccountBalance {
  user_id: string;
  account_id: string;
  account_name: string;
  archived_at: string | null;
  balance: number;
  entry_count: number;
}
