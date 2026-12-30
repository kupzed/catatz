# Feature: Settings

## Status

Status: **Production (Aktif)**.

## Deskripsi

Settings mengelola profil, avatar, preferensi sistem, akun Google terhubung, password, sesi aktif, logout, hapus akun, dan **Export Data Akun (Backup JSON)**. Export laporan keuangan (PDF/XLSX/CSV) berada di halaman `/reports`.

## Route

- `/settings`

## Lokasi File

- Page: `src/app/(dashboard)/settings/page.tsx`
- Client shell: `src/app/(dashboard)/settings/_components/settings-page-client.tsx`
- Umum tab: `src/app/(dashboard)/settings/_components/umum-tab.tsx`
- Keamanan tab: `src/app/(dashboard)/settings/_components/keamanan-tab.tsx`
- Profile section: `src/app/(dashboard)/settings/_components/profile-section.tsx`
- System preference section: `src/app/(dashboard)/settings/_components/system-preference-section.tsx`
- Connected account section: `src/app/(dashboard)/settings/_components/connected-account-section.tsx`
- Password section: `src/app/(dashboard)/settings/_components/password-section.tsx`
- Active sessions section: `src/app/(dashboard)/settings/_components/active-sessions-section.tsx`
- Session actions: `src/actions/session-action.ts`
- Session policy helper: `src/lib/session-policy.ts`
- Session heartbeat: `src/components/common/session-activity-heartbeat.tsx`
- Export section: `src/app/(dashboard)/settings/_components/export-section.tsx`
- Profile actions: `src/actions/profile-action.ts`
- Preference actions: `src/actions/preference-action.ts`
- Auth actions: `src/actions/auth-action.ts`
- Export actions: `src/actions/export-action.ts`
- Preference helper: `src/lib/user-preferences.ts`
- Dashboard preference provider: `src/providers/system-preference-provider.tsx`

## Tabs

| Tab | Fungsi |
|---|---|
| `Umum` | Update profil/avatar, preferensi sistem, akun Google terhubung, dan export data akun (JSON). |
| `Keamanan` | Ganti password, lihat sesi aktif, logout, dan hapus akun. |

## Data Source

Settings page mengambil user dan profile dari Supabase server client:

- `supabase.auth.getUser()`
- `supabase.auth.getUserIdentities()`
- `profiles.select("*").eq("id", user.id).single()`
- `user_preferences.select(...)` untuk preferensi tampilan dan redirect default.

## Tabel/Bucket Terkait

- `profiles`
- `user_preferences`
- `user_sessions`
- Storage bucket `avatars`
- `profiles`, `user_preferences`, `rekening`, `kategori`, `transaksi`, `hutang`, `hutang_cicilan`, `budget`, `rekap_periode_custom` untuk Export Data Akun (JSON)

## Server Action Terkait

- `updateProfile`
- `uploadAvatar`
- `removeAvatar`
- `getUserPreferences`
- `updateUserPreferences`
- `changePassword`
- `linkGoogleIdentity`
- `unlinkGoogleIdentity`
- `getActiveSessions`
- `revokeSession`
- `revokeAllOtherSessions`
- `pingSessionActivity`
- `getAccountExportSummary`
- `getAccountExportData`

## Business Rules

- Nama profile harus 1 sampai 100 karakter di UI.
- Avatar harus image dan maksimal 2 MB.
- Avatar disimpan di bucket `avatars` dengan path `{user.id}/avatar.{ext}`.
- Password baru minimal 8 karakter dan harus sama dengan konfirmasi.
- Password lama diverifikasi sebelum `updateUser`.
- `changePassword` me-revoke sesi perangkat lain setelah password berhasil diubah; perangkat saat ini tetap aktif.
- Reset password (`updatePassword`) me-revoke seluruh sesi user dan menghapus cookie `device_id`/`last_ping`.
- Active Sessions menyimpan satu row per `(user_id, device_id)`. Sesi hanya aktif jika `revoked_at IS NULL` dan `last_active_at` masih dalam 30 hari terakhir.
- `last_active_at` diperbarui oleh heartbeat dashboard (mount, focus/visibility, dan interval 5 menit) dengan throttle cookie `last_ping`.
- Sesi stale > 30 hari ditolak middleware dan tidak ditampilkan; row revoked > 30 hari dihapus oleh function `cleanup_user_sessions` via `pg_cron` harian.
- Tombol Logout All tampil selama ada minimal satu sesi perangkat lain.
- Tombol Logout (sidebar dan section Logout di Settings) hanya mengakhiri sesi perangkat saat ini memakai `supabase.auth.signOut({ scope: "local" })`; sesi perangkat lain tidak ikut ter-revoke.
- Connected Account memakai Supabase Auth identities aktual, bukan hanya `app_metadata.providers`.
- Tombol Hubungkan Google memakai `linkIdentity` dan callback hanya menerima link jika email Google sama dengan email utama user.
- Tombol Putuskan Google hanya tersedia jika user masih punya metode login lain.
- Preferensi sistem disimpan per user di `user_preferences`.
- `updateUserPreferences` hanya menerima key yang ada di whitelist `src/lib/user-preferences.ts`.
- Format angka mendukung `id-ID` dan `en-US`; nominal penuh mengikuti separator ribuan/desimal dan opsi 2 angka desimal.
- Nominal compact tetap ringkas dan tidak dipaksa 2 angka desimal.
- Format tanggal mendukung `id-ID` dan `en-US`.
- Format waktu mendukung `24h` dan `12h`; value database tetap disimpan sebagai `HH:mm`.
- Preferensi bahasa mendukung `'id'` (Bahasa Indonesia) dan `'en'` (English); disimpan di `user_preferences.language`.
- `default_landing_page` dipakai oleh route root `/` untuk menentukan redirect dashboard user.
- Export Data Akun menghasilkan file backup JSON UTF-8 berisi profil, preferensi, rekening, kategori milik user, transaksi, hutang/piutang beserta cicilan, budget, dan periode rekap custom, tanpa menyertakan sesi aktif, password, atau token keamanan.
- Export laporan transaksi (PDF, XLSX, CSV) telah dipindahkan ke dialog Export di halaman `/reports` agar terpisah dari backup data akun.

## UI Behavior

- Desktop memakai sidebar tab settings.
- Mobile memakai tab strip horizontal.
- Upload avatar menampilkan preview lokal sebelum hasil upload.
- Akun Terhubung menampilkan status Google dan toast hasil callback `google-linked` / error.
- Export Data Akun menampilkan ringkasan jumlah data per entitas (rekening, kategori, transaksi, hutang & piutang, budget, periode custom) dan tautan menuju `/reports` untuk export laporan PDF/XLSX/CSV.
- Theme memakai `next-themes`.
- Toggle tema di header dashboard menyimpan preferensi tema ke `user_preferences` melalui `updateUserPreferences`; toggle tema pada halaman auth tidak memanggil Server Action tersebut karena belum ada user login dan hanya menerapkan tema lokal di browser.
- System Preference menyimpan perubahan secara optimistic, menyinkronkan `SystemPreferenceProvider`, lalu refresh server boundary setelah action sukses.
- Perubahan pilihan bahasa pada selector `Bahasa / Language` seketika memperbarui konteks `DictionaryProvider` dan merender ulang seluruh komponen UI ke bahasa terpilih.
- Section System Preference menampilkan preview nominal, tanggal, dan waktu berdasarkan pilihan aktif.
- Input waktu transaksi, hutang, dan cicilan tetap memakai native `Input type="time"` agar layout form tanggal/waktu konsisten satu baris. Preferensi `time_format` dipakai untuk tampilan dan export; value database tetap `HH:mm`.

## TODO / Improvement

- Pertimbangkan validasi MIME/extension avatar server-side yang lebih ketat jika security requirement naik.
- Pastikan konfigurasi Supabase Manual Linking aktif sebelum QA Connected Account.
- Pastikan ekstensi `pg_cron` aktif di Supabase production agar job `cleanup-user-sessions` dari migration `018` berjalan; verifikasi lewat `SELECT * FROM cron.job WHERE jobname = 'cleanup-user-sessions';`.
