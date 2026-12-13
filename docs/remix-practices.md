# Remix 3 di YangBiasa: praktik yang kita pakai

> Diwarisi dari proyek BunyiBos (stack dan pola yang sama). Contoh yang menyebut layar BunyiBos dibiarkan sebagai ilustrasi pola.

Sumber utama: dokumentasi yang terpasang di `node_modules/remix` (versi 3.4.0, sama dengan `latest` di npm). Dokumentasi ini dianggap kanonik. Tambahan dari remix.run (blog Beta, RC, "Wake up, Remix") dan demo resmi `record-store`.

## Prinsip

1. **Web dulu.** Tautan `<a>` dan `<form>` asli yang sudah benar tanpa JavaScript. JavaScript hanya menambah (bunyi, pending, combo).
2. **Komponen hidrasi sekecil mungkin.** `clientEntry` hanya untuk bagian yang benar-benar butuh browser: input 4 digit kasir, tombol stamp dengan antrean offline, tombol simpan dengan status. Halaman lain murni server.
3. **Server memegang data.** Prop `clientEntry` harus bisa diserialisasi. Kirim angka, teks, dan URL dari `routes.x.href()`. Jangan kirim objek Prisma (`Decimal`, `Date` dengan prototype).
4. **Satu tempat per perilaku.** Halaman milik satu rute diletakkan di samping controller-nya (`app/actions/<area>/page.tsx`). Komponen yang dipakai beberapa area masuk `app/ui/`.

## Rute dan controller

- Kontrak URL di `app/routes.ts`. Pakai `form('/path')` untuk pasangan GET (tampilkan formulir) + POST (simpan) di URL yang sama, alih-alih `get` + `post` terpisah.
- Satu direktori dan satu controller per peta rute bersarang. Middleware controller **tidak** mengalir ke peta bersarang, jadi pemeriksaan login dan izin ada di setiap controller.
- `remix doctor` dijalankan setelah perubahan struktur.

## Formulir dan mutasi

Alur baku untuk setiap formulir:

1. Skema `remix/data-schema/form-data` (`f.object`, `f.field`, `coerce`, `checks`) di samping controller.
2. `s.parseSafe(schema, context.formData)`.
3. Gagal: render ulang halaman yang sama dengan status **400**, membawa `values` yang diketik dan `issues`. Setiap isian memakai `aria-invalid` dan `aria-describedby`.
4. Berhasil: periksa **otorisasi** (organisasi, peran, cakupan unit), simpan, lalu `redirect(href, 303)` (POST-redirect-GET).
5. Pesan sukses lewat flash sesi, bukan query string.
6. Atribut asli (`required`, `inputmode`, `pattern`, `min`) hanya untuk umpan balik cepat. Server selalu memvalidasi ulang.

Setelah `run()` aktif, formulir otomatis dikirim sebagai navigasi frame tanpa muat ulang penuh. Status "Menyimpan…" memakai tombol `clientEntry` dengan `on('rmx:navigation')` dan `event.finished`. `fetch` manual hanya bila butuh error di dalam komponen. UI optimistis hanya untuk perubahan yang bisa dibalik, seperti saklar "Perlu dicek".

## Halaman live (bila nanti dibutuhkan)

- SSE di `/dashboard/events` hanya mengirim jenis event dan id, tanpa nominal. Browser memutar bunyi lalu memuat ulang bagian yang berubah dari server. Server tetap satu-satunya sumber angka dan cakupan izin.
- Mulai dengan muat ulang seluruh halaman (`handle.frames.top.reload()`). Pindahkan ke `<Frame name>` hanya bila satu bagian perlu dimuat ulang sendiri (misalnya daftar unit pada 12 unit).
- `EventSource` dibuka di `handle.queueTask` dan ditutup lewat `handle.signal`. Di server, aliran ditutup saat `request.signal` batal. Kompresi tidak boleh membungkus SSE.

## Gaya dan tema

- Token merek (warna, jarak, radius, huruf) di `public/app.css` sebagai CSS custom properties, dengan urutan `@layer base, rmx, app`.
- Mode gelap mengikuti setelan HP: `color-scheme: light dark` dan `light-dark()` pada token, tanpa JavaScript.
- `css()` dari `remix/component` untuk gaya yang hanya dipakai satu komponen. Nilai yang berubah tiap render (lebar batang, progres) memakai prop `style`.
- Animasi berbasis CSS dan menghormati `prefers-reduced-motion`.
- Tautan navigasi bawah memakai `data-rmx-prefetch="intent"`.

## Keamanan

- Urutan middleware: `staticFiles` → `cop()` → `session` → `formData` → `render`. `cop()` menolak POST lintas situs lewat `Sec-Fetch-Site`/`Origin`.
- Cookie sesi wajib `httpOnly: true`, `secure: true` di production, `sameSite: 'lax'`. Cookie perangkat kasir (`device_token`, F9.2) juga `httpOnly`, berumur 1 tahun.
- ID sesi dirotasi setelah masuk dan saat keluar.
- Otorisasi dicek di setiap action, bukan hanya "sudah masuk": organisasi pemilik data, peran, dan cakupan unit.
- Konfigurasi divalidasi saat server mulai. Tidak ada rahasia cadangan di production.

## Error

- Kegagalan yang diharapkan (validasi, tidak ditemukan, tidak berhak) dikembalikan sebagai `Response` dengan status yang tepat, bukan dilempar.
- Halaman 404 milik aplikasi. Detail database tidak pernah dikirim ke browser.
- `app.addEventListener('error')` di `entry.ts` untuk error di browser. `onError` di `render()` untuk error saat render.

## Tes

- Tes rute lewat `router.fetch(new Request(...))`, dengan URL dari `routes.x.href()`.
- `createAppRouter(options)` agar tes bisa memakai penyimpanan sesi di memori.
- Database tes terpisah. Tes tidak pernah menyentuh data pengembangan.
- Setiap aturan uang atau izin punya satu tes: batas 1 stamp/hari, isolasi `merchantId`, override hanya pemilik, PIN terkunci setelah 5× salah.

## Production

- Validasi variabel lingkungan sebelum `listen`. Migrasi dijalankan sebelum menerima trafik.
- `SIGTERM`: hentikan koneksi baru, tutup aliran SSE, tutup Prisma.
- HTML pribadi: `Cache-Control: private, no-store`. Aset: fingerprint dan `immutable`.
- Health check di `/sehat`.

## Dari kode komunitas di GitHub

Sampel dari demo resmi `remix-run/remix/demos` (record-store, sse, frames), `remix-website`, `sergiodxa/monorepo` (SaaS multi-tenant), `wKovacs64/drinks`, `fogo-sh/stickertrade`, `frgarciames/retris`, dan `markmals/remix-3-templates`. Pencarian kode di GitHub dibatasi, jadi ini sampel, bukan semua.

Yang kita ambil:

- **Database di context.** Middleware `loadDatabase()` menaruh `db` di context (`context.set(key, db, { property: 'db' })`), sehingga action menerima `{ db }` dan tes bisa menggantinya. Tidak ada aplikasi Remix 3 dengan Prisma yang ditemukan. Polanya tetap sama, kita yang merancang.
- **Login sebagai middleware.** `auth({ schemes: [createSessionAuthScheme(...)] })` lalu `requireAuth({ onFailure })` di middleware controller, menggantikan `requireViewer()` manual di setiap action. `returnTo` divalidasi harus jalur lokal.
- **Tombol pending bersama.** Satu `PendingButton` di `app/ui/public/` (`on('rmx:navigation')` + `event.finished`) dipakai semua formulir.
- **Rute fragmen.** Rute yang melayani `<Frame>` memeriksa header `X-Remix-Frame: true`. Tanpa header (tanpa JavaScript), rute melakukan redirect 303 ke halaman penuh.
- **SSE yang tahan produksi.** Kita sudah benar: ping berkala, tutup di `abort` dan `cancel`, URL dari `routes.x.href()`. Tambahkan `Cache-Control: no-cache, no-transform`, buat teardown idempoten, dan kecualikan `text/event-stream` bila nanti memakai `compression()`.
- **Tipe middleware.** Elemen bersyarat di array middleware (misalnya logger hanya saat dev) pernah menghapus tipe `RouterContext` (remix#11997). Susun dengan `createMiddleware(...)` dan `MiddlewareContext`.
- **Tes.** Router factory dengan sesi di memori, helper login yang menangkap `Set-Cookie`, dan reset database per tes. Komponen browser di `*.test.browser.tsx`, alur penuh di `*.test.e2e.ts`.

Yang tidak punya contoh dan harus kita rancang sendiri: **login staf dengan PIN di perangkat terpasang**, **antrean stamp tanpa sinyal**, dan **Prisma**. Untuk antrean offline: jangan percaya `navigator.onLine` (pelajaran dari `kody-video`), uji koneksi ke server sendiri. Template service worker yang ada menjalankan seluruh router di service worker, terlalu berat untuk kebutuhan kita yang hanya mengantre POST stamp.

Masalah terbuka yang perlu diingat: Safari kadang memulihkan posisi gulir yang salah saat tombol kembali bila halaman dimuat lebih dari 300 ms (remix#12283).

## Bukan pilihan kita

- **`remix/data-table`.** Kita sudah memakai Prisma 7 dengan migrasi berjalan. Remix menyebut ORM lain boleh dipakai. Akses database tetap hanya di server (`app/data/`).
- **`@remix-run/ui`.** Masih tidak stabil dan versinya terpisah. Kita memakai elemen asli (`<dialog>`, `<details>`, radio, checkbox).
- **`remix/spa`.** Aplikasi kita dirender di server.
