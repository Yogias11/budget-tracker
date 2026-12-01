import { useSyncExternalStore } from 'react';
import { awalBulan, hariIni } from './format';

/**
 * Bulan yang sedang dilihat, dipakai bersama oleh Dashboard, Transaksi,
 * Laporan, dan Set Up. Store kecil ini cukup; tidak perlu library state.
 */

const KUNCI = 'budget-tracker/bulan';

let sekarang =
  (typeof localStorage !== 'undefined' && localStorage.getItem(KUNCI)) || awalBulan(hariIni());

const pendengar = new Set<() => void>();

function langganan(cb: () => void) {
  pendengar.add(cb);
  return () => pendengar.delete(cb);
}

export function setBulan(v: string) {
  sekarang = v;
  try {
    localStorage.setItem(KUNCI, v);
  } catch {
    /* mode privat, abaikan */
  }
  pendengar.forEach((cb) => cb());
}

export function useBulan(): string {
  return useSyncExternalStore(
    langganan,
    () => sekarang,
    () => sekarang,
  );
}
