# RLS Policies

## Prinsip RLS Project

- Semua table user-owned di schema `public` mengaktifkan RLS.
- Akses data privat umumnya dibatasi dengan `auth.uid() = user_id`.
- `profiles` memakai `auth.uid() = id`.
- `kategori` memperbolehkan read kategori system dan kategori milik user.
- `hutang_cicilan` mengandalkan parent `hutang` untuk validasi kepemilikan.
- Storage `avatars` memperbolehkan read public, tetapi write dibatasi ke folder user sendiri.

## Tabel `profiles`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `profiles: select own` | `auth.uid() = id` | User hanya bisa membaca profil sendiri. |
| UPDATE | `profiles: update own` | `auth.uid() = id` | User hanya bisa memperbarui profil sendiri. |

Catatan: Tidak ada policy INSERT untuk user biasa karena profile dibuat oleh trigger `handle_new_user`.

## Tabel `user_preferences`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `user_preferences: select own` | `auth.uid() = user_id` | User hanya membaca preferensi sendiri. |
| INSERT | `user_preferences: insert own` | `WITH CHECK auth.uid() = user_id` | User hanya membuat preferensi untuk dirinya sendiri. |
| UPDATE | `user_preferences: update own` | `auth.uid() = user_id` | User hanya mengubah preferensi sendiri. |

Catatan: Migration `013-extend-user-preferences-formatting.sql` hanya menambah kolom formatting pada table ini; policy RLS lama tetap mencakup kolom baru.

## Tabel `user_sessions`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `Users can view own sessions` | `auth.uid() = user_id` | User hanya membaca sesi miliknya. |
| INSERT | `Users can insert own sessions` | `WITH CHECK auth.uid() = user_id` | User hanya membuat sesi untuk dirinya sendiri. |
| UPDATE | `Users can update own sessions` | `auth.uid() = user_id` | User hanya mengubah sesi miliknya (revoke/reactivate). |

Catatan: Tidak ada grant `DELETE` untuk `authenticated`; penghapusan row lama hanya dilakukan function `cleanup_user_sessions` (migration `018-user-sessions-cleanup.sql`) yang berjalan via `pg_cron`. Migration 018 juga menambahkan unique index `user_sessions_user_device_uidx` pada `(user_id, device_id)`. Execute function dicabut dari `PUBLIC`, `anon`, dan `authenticated`.

## Tabel `rekening`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `rekening: select own` | `auth.uid() = user_id` | User hanya membaca rekening sendiri. |
| INSERT | `rekening: insert own` | `WITH CHECK auth.uid() = user_id` | User hanya membuat rekening untuk diri sendiri. |
| UPDATE | `rekening: update own` | `auth.uid() = user_id` | User hanya mengubah rekening sendiri. |
| DELETE | `rekening: delete own` | `auth.uid() = user_id` | User hanya menghapus rekening sendiri. |

Catatan: meskipun policy DELETE membatasi row milik user, trigger `trg_prevent_rekening_delete_when_referenced` tetap menolak delete jika rekening masih dipakai data keuangan lain.

## Tabel `kategori`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `kategori: select own and system` | `is_system = TRUE OR auth.uid() = user_id` | User membaca kategori system dan kategori miliknya. |
| INSERT | `kategori: insert own` | `WITH CHECK auth.uid() = user_id AND is_system = FALSE` | User hanya membuat kategori custom sendiri. |
| UPDATE | `kategori: update own` | `auth.uid() = user_id AND is_system = FALSE` | User hanya mengubah kategori custom sendiri. |
| DELETE | `kategori: delete own` | `auth.uid() = user_id AND is_system = FALSE` | User hanya menghapus kategori custom sendiri. |

## Tabel `transaksi`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `transaksi: select own` | `auth.uid() = user_id` | User hanya membaca transaksi sendiri. |
| INSERT | `transaksi: insert own` | `WITH CHECK auth.uid() = user_id` | User hanya membuat transaksi untuk diri sendiri. |
| UPDATE | `transaksi: update own` | `auth.uid() = user_id` | User hanya mengubah transaksi sendiri. |
| DELETE | `transaksi: delete own` | `auth.uid() = user_id` | User hanya menghapus transaksi sendiri. |

## Tabel `hutang`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `hutang: select own` | `auth.uid() = user_id` | User hanya membaca hutang/piutang sendiri. |
| INSERT | `hutang: insert own` | `WITH CHECK auth.uid() = user_id` | User hanya membuat hutang/piutang untuk diri sendiri. |
| UPDATE | `hutang: update own` | `auth.uid() = user_id` | User hanya mengubah hutang/piutang sendiri. |
| DELETE | `hutang: delete own` | `auth.uid() = user_id` | User hanya menghapus hutang/piutang sendiri. |

## Tabel `hutang_cicilan`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `cicilan: select own` | `EXISTS hutang where h.id = hutang_id AND h.user_id = auth.uid()` | User membaca cicilan dari hutang miliknya. |
| INSERT | `cicilan: insert own` | `WITH CHECK EXISTS hutang where h.id = hutang_id AND h.user_id = auth.uid()` | User hanya membuat cicilan untuk hutang miliknya. |
| UPDATE | `cicilan: update own` | `USING` dan `WITH CHECK` via parent `hutang.user_id = auth.uid()` | User hanya mengubah cicilan dari hutang miliknya. |
| DELETE | `cicilan: delete own` | `EXISTS hutang where h.id = hutang_id AND h.user_id = auth.uid()` | User hanya menghapus cicilan dari hutang miliknya. |

Catatan: Policy UPDATE ditambahkan oleh `011-hutang-cicilan-balance-safety.sql` untuk mendukung edit cicilan dari UI Detail.

## Tabel `budget`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `budget: select own` | `auth.uid() = user_id` | User hanya membaca budget sendiri. |
| INSERT | `budget: insert own` | `WITH CHECK auth.uid() = user_id` | User hanya membuat budget untuk diri sendiri. |
| UPDATE | `budget: update own` | `auth.uid() = user_id` | User hanya mengubah budget sendiri. |
| DELETE | `budget: delete own` | `auth.uid() = user_id` | User hanya menghapus budget sendiri. |

## Tabel `recurring_transaksi`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `recurring: select own` | `auth.uid() = user_id` | User hanya membaca recurring transaction sendiri. |
| INSERT | `recurring: insert own` | `WITH CHECK auth.uid() = user_id` | User hanya membuat recurring transaction untuk diri sendiri. |
| UPDATE | `recurring: update own` | `auth.uid() = user_id` | User hanya mengubah recurring transaction sendiri. |
| DELETE | `recurring: delete own` | `auth.uid() = user_id` | User hanya menghapus recurring transaction sendiri. |

## Tabel `rekap_periode_custom`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `rekap_periode_custom: select own` | `(select auth.uid()) = user_id` | User hanya membaca periode custom miliknya. |
| INSERT | `rekap_periode_custom: insert own` | `WITH CHECK (select auth.uid()) = user_id` | User hanya membuat periode custom untuk dirinya sendiri. |
| UPDATE | `rekap_periode_custom: update own` | `USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id)` | User hanya mengubah periode custom miliknya. |
| DELETE | `rekap_periode_custom: delete own` | `(select auth.uid()) = user_id` | User hanya menghapus periode custom miliknya. |

## Storage Bucket `avatars`

| Action | Policy Name | Rule | Description |
|---|---|---|---|
| SELECT | `avatars: read all` | `bucket_id = 'avatars'` | Object avatar dapat dibaca publik. |
| INSERT | `avatars: upload own` | `bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]` | User hanya upload ke folder user sendiri. |
| UPDATE | `avatars: update own` | `bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]` | User hanya update object di folder sendiri. |
| DELETE | `avatars: delete own` | `bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]` | User hanya delete object di folder sendiri. |

## Grant API

Grant API didefinisikan di masing-masing migration table dalam `src/migrations`:

- Table user-owned memberi akses sesuai kebutuhan ke role `authenticated` (termasuk `user_preferences` untuk SELECT/INSERT/UPDATE dan `rekap_periode_custom` untuk SELECT/INSERT/UPDATE/DELETE).
- `kategori` memberi `SELECT` kepada `anon` agar kategori system bisa dibaca.
- Storage `avatars` memakai policy storage khusus di migration `008-avatars-storage.sql`.

Grant bukan pengganti RLS. Grant membuka akses API pada level table/schema, RLS tetap membatasi row.

## Security Notes

- Function `handle_new_user`, `update_saldo_rekening`, dan `cleanup_user_sessions` (migration 018) dibuat sebagai `SECURITY DEFINER` di schema `public`. Execute `cleanup_user_sessions` dicabut dari `PUBLIC`, `anon`, dan `authenticated`. Function hutang/cicilan terbaru dari migration 011 dan trigger guard rekening dari migration 012 memakai `SECURITY INVOKER` dan fully qualified object names agar tetap mengikuti RLS user yang sedang login.
- Kolom siklus `cutoff_day` dan `akumulasi_saldo` pada `user_preferences` serta tabel `rekap_periode_custom` dari migration `014-rekap-periode.sql` menggunakan predicate RLS `(select auth.uid()) = user_id` dengan scope role `authenticated`, tanpa trigger dan tanpa fungsi `SECURITY DEFINER`.
- `avatars` bersifat public read. Jangan simpan gambar yang bersifat rahasia di bucket ini.
- Pastikan semua perubahan table baru selalu mengaktifkan RLS sebelum diberi grant API.

## RLS Checklist

- [ ] Semua tabel user-owned sudah mengaktifkan RLS.
- [ ] Policy INSERT menggunakan `WITH CHECK`.
- [ ] Tidak ada policy berbahaya seperti `USING (true)` untuk data privat.
- [ ] Table yang diberi `GRANT` tetap memiliki RLS yang sesuai.
- [ ] Service role key tidak digunakan di client.
- [ ] Storage bucket privat tidak diberi policy read public tanpa alasan.
- [ ] Function `SECURITY DEFINER` direview sebelum production.
- [ ] Policy UPDATE memiliki SELECT policy yang sesuai agar update tidak silent fail.
