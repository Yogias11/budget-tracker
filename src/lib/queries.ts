import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';
import { akhirBulan } from './format';
import { antre, kirimAntrean } from './outbox';
import type { NewTransaction } from './outbox';
import type {
  Account,
  AccountBalance,
  Category,
  CategoryKind,
  CategorySummary,
  MonthlySummary,
  PaymentMethodSummary,
  PeriodBounds,
  Profile,
  TransactionRow,
} from './database.types';

function lempar<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/* --------------------------------------------------------------- profil -- */

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ['profile', userId],
    enabled: !!userId,
    queryFn: async () =>
      lempar<Profile>(
        await supabase
          .from('profiles')
          .select('id, display_name, timezone, currency')
          .eq('id', userId!)
          .single(),
      ),
  });
}

/* ----------------------------------------------------- akun & kategori --- */

export function useAccounts() {
  return useQuery({
    queryKey: ['accounts'],
    queryFn: async () =>
      lempar<Account[]>(
        await supabase
          .from('accounts')
          .select('*')
          .is('archived_at', null)
          .order('sort_order'),
      ),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () =>
      lempar<Category[]>(
        await supabase
          .from('categories')
          .select('*')
          .is('archived_at', null)
          .order('kind')
          .order('sort_order'),
      ),
  });
}

export function useTambahKategori() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { userId: string; kind: CategoryKind; name: string }) =>
      lempar(
        await supabase
          .from('categories')
          .insert({ user_id: v.userId, kind: v.kind, name: v.name.trim() })
          .select()
          .single(),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  });
}

/** Mengarsipkan, bukan menghapus, supaya laporan bulan lama tidak rusak. */
export function useArsipkanKategori() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      lempar(
        await supabase
          .from('categories')
          .update({ archived_at: new Date().toISOString() })
          .eq('id', id)
          .select()
          .single(),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  });
}

export function useTambahAkun() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { userId: string; name: string }) =>
      lempar(
        await supabase
          .from('accounts')
          .insert({ user_id: v.userId, name: v.name.trim().toUpperCase() })
          .select()
          .single(),
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['saldo'] });
    },
  });
}

export function useArsipkanAkun() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      lempar(
        await supabase
          .from('accounts')
          .update({ archived_at: new Date().toISOString() })
          .eq('id', id)
          .select()
          .single(),
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['saldo'] });
    },
  });
}

/* ------------------------------------------------------------- periode --- */

export function usePeriod(month: string) {
  return useQuery({
    queryKey: ['period', month],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('periods')
        .select('*')
        .eq('month', month)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

export function useSimpanSaldoAwal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { userId: string; month: string; opening_balance: number }) =>
      lempar(
        await supabase
          .from('periods')
          .upsert(
            { user_id: v.userId, month: v.month, opening_balance: v.opening_balance },
            { onConflict: 'user_id,month' },
          )
          .select()
          .single(),
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['period'] });
      qc.invalidateQueries({ queryKey: ['ringkasan'] });
    },
  });
}

/* ----------------------------------------------------------- transaksi --- */

/**
 * Batas tanggal periode. Sebuah periode dimulai saat gaji istri dicatat, bukan
 * tanggal 1, jadi rentangnya harus ditanyakan ke server.
 *
 * Untuk periode yang belum pernah ada catatan gaji istri di dalamnya, server
 * tidak punya barisnya. Di situ kita jatuh kembali ke bulan kalender, supaya
 * bulan-bulan lama tetap bisa dibuka.
 */
export function useBatasPeriode(month: string) {
  return useQuery({
    queryKey: ['batas', month],
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<PeriodBounds> => {
      const { data, error } = await supabase
        .from('v_period_bounds')
        .select('month, start_on, end_on')
        .eq('month', month)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return (data as PeriodBounds | null) ?? {
        month,
        start_on: month,
        end_on: akhirBulan(month),
      };
    },
  });
}

export function useTransactions(month: string) {
  const batas = useBatasPeriode(month);
  const awal = batas.data?.start_on;
  const akhir = batas.data?.end_on;

  const q = useQuery({
    queryKey: ['transactions', month, awal, akhir],
    placeholderData: keepPreviousData,
    // Saat bulan berganti, batas periode lama sempat tertahan oleh
    // keepPreviousData. Jangan menjemput rentang itu dengan label bulan baru.
    enabled: !!awal && !!akhir && batas.data?.month === month,
    queryFn: async () =>
      lempar<TransactionRow[]>(
        await supabase
          .from('transactions')
          .select('*, categories(name, kind), accounts!transactions_account_id_fkey(name)')
          .gte('occurred_on', awal!)
          .lte('occurred_on', akhir!)
          .order('occurred_on', { ascending: false })
          .order('created_at', { ascending: false }),
      ),
  });

  // Selama batas periode masih dijemput, daftarnya memang belum siap.
  return { ...q, isPending: batas.isPending || q.isPending, error: batas.error ?? q.error };
}

/**
 * Menyimpan transaksi lewat antrean offline, bukan langsung ke server.
 * Simpanan selalu berhasil dari sisi pengguna; pengirimannya menyusul.
 */
export function useCatatTransaksi(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: NewTransaction) => {
      await antre(payload);
      if (userId && navigator.onLine) await kirimAntrean(userId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['ringkasan'] });
      qc.invalidateQueries({ queryKey: ['rekap'] });
      qc.invalidateQueries({ queryKey: ['metode'] });
      qc.invalidateQueries({ queryKey: ['saldo'] });
      qc.invalidateQueries({ queryKey: ['outbox'] });
      qc.invalidateQueries({ queryKey: ['batas'] });
    },
  });
}

export function useHapusTransaksi() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['ringkasan'] });
      qc.invalidateQueries({ queryKey: ['rekap'] });
      qc.invalidateQueries({ queryKey: ['metode'] });
      qc.invalidateQueries({ queryKey: ['saldo'] });
      qc.invalidateQueries({ queryKey: ['batas'] });
    },
  });
}

/* -------------------------------------------------------------- laporan -- */

export function useRingkasanBulan(month: string) {
  return useQuery({
    queryKey: ['ringkasan', month],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_monthly_summary')
        .select('*')
        .eq('month', month)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data as MonthlySummary | null;
    },
  });
}

export function useRekapKategori(month: string) {
  return useQuery({
    queryKey: ['rekap', month],
    queryFn: async () =>
      lempar<CategorySummary[]>(
        await supabase
          .from('v_category_summary')
          .select('*')
          .eq('month', month)
          .order('total', { ascending: false }),
      ),
  });
}

export function useRekapMetode(month: string) {
  return useQuery({
    queryKey: ['metode', month],
    queryFn: async () =>
      lempar<PaymentMethodSummary[]>(
        await supabase
          .from('v_payment_method_summary')
          .select('*')
          .eq('month', month)
          .order('total', { ascending: false }),
      ),
  });
}

export function useSaldoAkun() {
  return useQuery({
    queryKey: ['saldo'],
    queryFn: async () =>
      lempar<AccountBalance[]>(
        await supabase.from('v_account_balances').select('*').order('account_name'),
      ),
  });
}
