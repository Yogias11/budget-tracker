import { setBulan, useBulan } from '../lib/bulan';
import { bulanDalamTahun, formatBulan } from '../lib/format';
import { Select } from './ui';

export function PilihBulan() {
  const bulan = useBulan();
  const tahun = Number(bulan.slice(0, 4));
  const pilihan = [tahun - 1, tahun, tahun + 1].flatMap(bulanDalamTahun);

  return (
    <>
      <label htmlFor="pilih-bulan" className="sr-only">
        Pilih bulan
      </label>
      <Select
        id="pilih-bulan"
        value={bulan}
        onChange={(e) => setBulan(e.target.value)}
        style={{ width: 'auto', minHeight: 40, fontWeight: 500, fontSize: 13 }}
      >
        {pilihan.map((b) => (
          <option key={b} value={b}>
            {formatBulan(b)}
          </option>
        ))}
      </Select>
    </>
  );
}
