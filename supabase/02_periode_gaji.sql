-- =============================================================================
-- 02_periode_gaji.sql
--
-- Mengubah arti "periode" dari bulan kalender menjadi siklus gajian istri.
--
-- Satu periode dimulai pada tanggal gaji istri dicatat, dan berakhir sehari
-- sebelum gaji istri berikutnya. Transaksi yang terjadi sebelum gaji istri
-- pertama kali pernah dicatat tetap dikelompokkan per bulan kalender, supaya
-- data lama tidak hilang.
--
-- SEBELUM MENJALANKAN: simpan dulu definisi view yang ada sekarang, karena
-- skrip ini menggantinya:
--
--   select viewname, definition
--     from pg_views
--    where schemaname = 'public'
--      and viewname in ('v_monthly_summary',
--                       'v_category_summary',
--                       'v_payment_method_summary');
--
-- Salin hasilnya ke tempat aman. View tidak menyimpan data, jadi menggantinya
-- tidak menghapus transaksi apa pun -- hanya cara menghitungnya yang berubah.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Dua angka yang boleh digeser
-- -----------------------------------------------------------------------------
-- bt_hari_batas_label : gaji yang masuk pada tanggal >= nilai ini dianggap uang
--                       belanja bulan berikutnya. 16 berarti gaji 25 Nov jadi
--                       periode Desember, gaji 2 Des juga periode Desember.
--
-- bt_jeda_minimal     : dua catatan gaji yang jaraknya lebih pendek dari ini
--                       dianggap satu kejadian yang sama (salah input, atau
--                       gaji dicatat dua kali). Siklus gajian normal 28-31
--                       hari, jadi 10 hari aman.

create or replace function bt_hari_batas_label() returns int
  language sql immutable parallel safe as $fn$ select 16 $fn$;

create or replace function bt_jeda_minimal() returns int
  language sql immutable parallel safe as $fn$ select 10 $fn$;


-- -----------------------------------------------------------------------------
-- 2. Tanda awal periode: gaji istri
-- -----------------------------------------------------------------------------
-- Dikenali dari transaksi pemasukan, berkategori yang namanya diawali "Gaji",
-- masuk ke akun yang namanya mengandung "ISTRI".

create or replace view v_gaji_istri
  with (security_invoker = true) as
select distinct
  t.user_id,
  t.occurred_on
from transactions t
join categories c on c.id = t.category_id
join accounts   a on a.id = t.account_id
where t.kind = 'pemasukan'
  and c.name ilike 'gaji%'
  and a.name ilike '%istri%';


-- Buang catatan gaji kembar yang berdekatan.
create or replace view v_awal_periode
  with (security_invoker = true) as
with urut as (
  select
    user_id,
    occurred_on,
    lag(occurred_on) over (partition by user_id order by occurred_on) as sebelumnya
  from v_gaji_istri
)
select user_id, occurred_on as mulai
from urut
where sebelumnya is null
   or occurred_on - sebelumnya >= bt_jeda_minimal();


-- -----------------------------------------------------------------------------
-- 3. Memberi nama periode
-- -----------------------------------------------------------------------------
-- Nilainya tetap tanggal 1 suatu bulan, sama seperti kolom periods.month, jadi
-- tabel periods dan bentuk data di frontend tidak perlu berubah.

create or replace function bt_label_periode(p_mulai date) returns date
  language sql immutable parallel safe as $fn$
  select case
    when extract(day from p_mulai) >= bt_hari_batas_label()
      then (date_trunc('month', p_mulai) + interval '1 month')::date
    else date_trunc('month', p_mulai)::date
  end
$fn$;


-- Periode milik satu transaksi: gaji istri terakhir yang jatuh pada atau
-- sebelum tanggal itu. Kalau belum ada sama sekali, pakai bulan kalender.

create or replace function bt_periode(p_user uuid, p_tanggal date) returns date
  language sql stable parallel safe as $fn$
  select coalesce(
    (select bt_label_periode(p.mulai)
       from v_awal_periode p
      where p.user_id = p_user
        and p.mulai  <= p_tanggal
      order by p.mulai desc
      limit 1),
    date_trunc('month', p_tanggal)::date
  )
$fn$;


-- -----------------------------------------------------------------------------
-- 4. Batas tanggal tiap periode
-- -----------------------------------------------------------------------------
-- Dipakai untuk menyaring daftar transaksi dan untuk menampilkan rentangnya.
-- Satu baris per label. Kalau dua gajian jatuh di label yang sama (misalnya
-- 16 Nov dan 2 Des keduanya jadi Desember), rentangnya digabung.

create or replace view v_period_bounds
  with (security_invoker = true) as
with p as (
  select
    user_id,
    mulai,
    bt_label_periode(mulai) as month,
    lead(mulai) over (partition by user_id order by mulai) as berikutnya
  from v_awal_periode
)
select
  user_id,
  month,
  min(mulai)                                       as start_on,
  coalesce(max(berikutnya) - 1, date '9999-12-31') as end_on
from p
group by user_id, month;


-- -----------------------------------------------------------------------------
-- 5. Ringkasan, sekarang dikelompokkan per periode gajian
-- -----------------------------------------------------------------------------

drop view if exists v_monthly_summary;

create view v_monthly_summary
  with (security_invoker = true) as
with tx as (
  select
    t.user_id,
    bt_periode(t.user_id, t.occurred_on)                as month,
    sum(t.amount) filter (where t.kind = 'pemasukan')   as pemasukan,
    sum(t.amount) filter (where t.kind = 'pengeluaran') as pengeluaran,
    sum(t.amount) filter (where t.kind = 'saving')      as saving,
    count(*)                                            as jumlah_transaksi
  from transactions t
  group by 1, 2
)
select
  coalesce(tx.user_id, p.user_id)                          as user_id,
  coalesce(tx.month,   p.month)                            as month,
  coalesce(p.opening_balance, 0)::numeric                  as saldo_awal,
  coalesce(tx.pemasukan,   0)::numeric                     as pemasukan,
  coalesce(tx.pengeluaran, 0)::numeric                     as pengeluaran,
  coalesce(tx.saving,      0)::numeric                     as saving,
  coalesce(tx.jumlah_transaksi, 0)::bigint                 as jumlah_transaksi,
  (coalesce(p.opening_balance, 0)
   + coalesce(tx.pemasukan, 0)
   - coalesce(tx.pengeluaran, 0)
   - coalesce(tx.saving, 0))::numeric                      as aset_lancar,
  (coalesce(p.opening_balance, 0)
   + coalesce(tx.pemasukan, 0)
   - coalesce(tx.pengeluaran, 0))::numeric                 as aset_lancar_rumus_sheet,
  (p.closed_at is not null)                                as terkunci
from tx
full outer join periods p
  on p.user_id = tx.user_id
 and p.month   = tx.month;


drop view if exists v_category_summary;

create view v_category_summary
  with (security_invoker = true) as
with tx as (
  select
    t.user_id,
    bt_periode(t.user_id, t.occurred_on) as month,
    c.kind                               as kind,
    c.id                                 as category_id,
    c.name                               as category_name,
    sum(t.amount)                        as total,
    count(*)                             as jumlah_transaksi
  from transactions t
  join categories c on c.id = t.category_id
  where t.kind <> 'transfer'
  group by 1, 2, 3, 4, 5
)
select
  user_id,
  month,
  kind,
  category_id,
  category_name,
  total::numeric,
  jumlah_transaksi::bigint,
  case
    when sum(total) over (partition by user_id, month, kind) > 0
      then round(total * 100.0 / sum(total) over (partition by user_id, month, kind), 2)
  end as persen
from tx;


drop view if exists v_payment_method_summary;

create view v_payment_method_summary
  with (security_invoker = true) as
with tx as (
  select
    t.user_id,
    bt_periode(t.user_id, t.occurred_on) as month,
    a.id                                 as account_id,
    a.name                               as account_name,
    sum(t.amount)                        as total,
    count(*)                             as jumlah_transaksi
  from transactions t
  join accounts a on a.id = t.account_id
  where t.kind = 'pengeluaran'
  group by 1, 2, 3, 4
)
select
  user_id,
  month,
  account_id,
  account_name,
  total::numeric,
  jumlah_transaksi::bigint,
  case
    when sum(total) over (partition by user_id, month) > 0
      then round(total * 100.0 / sum(total) over (partition by user_id, month), 2)
  end as persen
from tx;


-- -----------------------------------------------------------------------------
-- 6. Indeks pendukung
-- -----------------------------------------------------------------------------
-- bt_periode() mencari gaji istri terakhir untuk tiap transaksi, jadi
-- penelusuran transaksi per pengguna per tanggal dibuat murah.

create index if not exists idx_transactions_user_tanggal
  on transactions (user_id, occurred_on);

create index if not exists idx_transactions_kategori_akun
  on transactions (category_id, account_id);
