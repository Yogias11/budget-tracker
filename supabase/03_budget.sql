-- =============================================================================
-- 03_budget.sql
--
-- Budget per kategori pengeluaran. Sepenuhnya opsional: kategori tanpa baris di
-- sini berjalan seperti sebelumnya, tanpa batas dan tanpa tampilan apa pun.
--
-- Disimpan per periode, jadi laporan periode lama tetap memakai angka yang
-- berlaku saat itu. Supaya tetap tidak merepotkan, angka yang sudah diisi
-- berlaku terus untuk periode berikutnya sampai diubah — lihat budget_efektif()
-- di bawah. Jadi tetap sekali isi, tapi riwayatnya jujur.
--
-- Jalankan setelah 02_periode_gaji.sql.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Tabel
-- -----------------------------------------------------------------------------
-- month memakai label periode yang sama dengan periods.month, yaitu tanggal 1
-- suatu bulan. Untuk periode berbasis gajian, label itu dihitung bt_periode().
--
-- amount boleh NULL, dan itu punya arti sendiri: "mulai periode ini kategori
-- tersebut tidak dianggarkan lagi". Tanpa itu, menghapus barisnya justru
-- membuat angka periode sebelumnya terwarisi kembali.

create table if not exists budgets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references categories (id) on delete cascade,
  month       date not null,
  amount      numeric check (amount is null or amount >= 0),
  created_at  timestamptz not null default now(),
  unique (user_id, category_id, month)
);

create index if not exists idx_budgets_user_bulan
  on budgets (user_id, month desc);


-- -----------------------------------------------------------------------------
-- 2. Keamanan baris
-- -----------------------------------------------------------------------------

alter table budgets enable row level security;

drop policy if exists "budget milik sendiri" on budgets;
create policy "budget milik sendiri" on budgets
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on budgets to authenticated;


-- -----------------------------------------------------------------------------
-- 3. Budget yang berlaku pada satu periode
-- -----------------------------------------------------------------------------
-- Untuk tiap kategori, baris terakhir yang tanggalnya tidak melewati periode
-- yang diminta. Jadi mengisi sekali di November membuatnya berlaku juga di
-- Desember dan seterusnya, sampai diisi ulang dengan angka lain.
--
-- Penyaringan NULL sengaja dilakukan setelah distinct on, bukan sebelumnya:
-- kalau disaring lebih dulu, baris "tidak dianggarkan lagi" akan terlewat dan
-- angka lama justru hidup kembali.

create or replace function budget_efektif(p_month date)
returns table (category_id uuid, amount numeric, berlaku_sejak date)
language sql
stable
security invoker
set search_path = public
as $fn$
  select t.category_id, t.amount, t.berlaku_sejak
  from (
    select distinct on (b.category_id)
      b.category_id,
      b.amount,
      b.month as berlaku_sejak
    from budgets b
    where b.user_id = auth.uid()
      and b.month  <= p_month
    order by b.category_id, b.month desc
  ) t
  where t.amount is not null
$fn$;

grant execute on function budget_efektif(date) to authenticated;
