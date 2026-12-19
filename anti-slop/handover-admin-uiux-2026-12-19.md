# Handover & Brainstorming UI/UX Panel Admin — REKSA STIMI

**Tanggal:** 2026-12-19  
**Mode Terakhir:** `/brainstorming` (Read-only audit — belum ada perubahan kode di `/dashboard/admin/**` maupun `DashboardShell`)  
**Terkait:** [DESIGN.md](../DESIGN.md) | [audit-002-admin-2026-12-15.md](./audit-002-admin-2026-12-15.md)

---

## 1. Status Saat Push

- **Sudah selesai di working tree & ikut di-push:** Pembaruan Landing Page, Auth (`login` / `register`), `verify/dokumen`, `ThemeSelector`, `layout.tsx`, `globals.css`, `DESIGN.md`, `icon-logo-reksa.png`, dan konversi aset gambar `public/images/*.jpg` → `*.webp`.
- **Belum dikerjakan (menunggu keputusan user di rumah):** Penyelarasan UI/UX Panel Admin (`/dashboard/admin/**` & `DashboardShell.tsx`).

---

## 2. Skor Audit UI/UX Panel Admin: **4.3 / 10**

| Dimensi Evaluasi | Skor | Temuan Utama |
| :--- | :---: | :--- |
| Keselarasan Tema vs Landing Page | **4.0 / 10** | Token warna root sudah memakai STIMI Blue (`#0066cc` / `#2997ff`), namun shell masih mewarisi gaya lama (`GAYA LULUSANSTIMI` di `DashboardShell.tsx` L498). |
| Ketenangan Visual (Anti-Mencolok) | **3.5 / 10** | **Terlalu mencolok & ramai.** Bertentangan dengan `DESIGN.md` (`ENERGY 1 / RHYTHM 1 / MOTION 1`). |
| Dark Mode & Kontras (WCAG 2.2 AA) | **3.0 / 10** | **27 dari 38** file `.tsx` admin masih hardcode warna terang/slate (`#fff`, `#f8fafc`, `#f1f5f9`, `#0f172a`), plus gagal kontras di dark mode. |
| Layout, Grid & Responsivitas | **4.5 / 10** | Grid `xl:grid-cols-8` terlalu sempit di layar 1280px, dan **menu mobile terkunci** (tidak ada tombol hamburger). |
| Konsistensi Ikonografi & Bentuk | **4.0 / 10** | Landing page memakai SVG bersih + radius `10px`/`16px`; admin memakai emoji (70 baris) + radius `20px–24px` + pill `999px`. |
| UX Interaksi & Feedback | **4.5 / 10** | **63** pemanggilan native `alert()`/`confirm()`, tombol Logout ganda, dan **1.199** inline `style={{...}}`. |
| Arsitektur Informasi (IA) | **6.5 / 10** | Pengelompokan menu (`Mahasiswa`, `Penilai`, `SK Generator`, `Dokumen RPL`, `Keuangan`, `Periode`, `Pusat Akun`) sudah runtut mengikuti siklus RPL. |

---

## 3. Kesimpulan Tema: Selaras atau Terlalu Mencolok?

**Tidak sesuai dengan landing page, dan terlalu mencolok.**

- **Shell & Radius Tidak Seragam:**
  - Landing/Auth (`globals.css` L55–L60): header flat `border-bottom`, kartu datar (`16px`), tombol/input `10px`.
  - Admin (`DashboardShell.tsx` L430–L518): sidebar floating glass `24px`, header melayang `22px`, footer melayang `20px`, `backdropFilter: blur(20px)`, tombol/badge `999px`.
- **Rainbow Cards & Gradien Berlebihan:**
  - `SirestiCards.tsx` L17–L25: 8 `StatCard` full-solid warna pekat (biru, `#059669`, `#d97706`, `#dc2626`, `#0284c7`, `#1e293b`), angka `42px`, emoji `28px`.
  - `UIComponents.tsx` L26–L35 & L130–L147: `PageHero` gradien terang + 2 orb + emoji `✨` **`5rem` (80px)**.
  - `admin/page.tsx` L56: masih menyisakan warna indigo lama `#e0e7ff`.
  - `globals.css` L335–L370: hover `!important` memantul (`translateY(-6px) scale(1.01) saturate(1.15)`) dan diduplikasi JS `onMouseEnter` di `SirestiCards.tsx`.
  - `sk-generator/page.tsx` L77–L88: kartu ringkasan memakai gradien pastel merah/biru/hijau.
- **Emoji vs SVG:**
  - `DESIGN.md` mengarahkan transisi ke ikon SVG bersih, tetapi area admin/dashboard/layout masih memiliki **70 baris** berisi emoji.

---

## 4. Metrik & Temuan Kritis Terverifikasi

### A. Bug Responsif Mobile (Kritis)
- `src/components/layout/DashboardShell.tsx` L33: state `isMobileDrawerOpen` ada untuk overlay & tombol tutup, tetapi **tidak ada tombol hamburger di header** untuk memanggil `setIsMobileDrawerOpen(true)`. Pada `< 1024px`, navigasi admin tidak bisa dibuka.

### B. Kontras Warna (WCAG 2.2 AA)
- `#fff` di `#0066cc` (light primary): **5.57:1** (PASS)
- `#fff` di `#2997ff` (dark primary): **3.02:1** (FAIL AA normal text — menu aktif & `PageHero`)
- `#fff` di `#38bdf8` (dark secondary): **2.14:1** (FAIL AA — ujung gradien `PageHero` dark mode)
- `#041328` di `#2997ff` (`--md-on-primary` dark): **6.17:1** (PASS — token tersedia tapi tidak dipakai `DashboardShell`/`PageHero`)
- `StatCard` solid teks putih: warning `#d97706` (**3.19:1**), success `#059669` (**3.77:1**), info `#0284c7` (**4.10:1**) — FAIL AA untuk teks normal.

### C. Dark Mode Rusak
- Hover `MenuCard` memaksa latar `#ffffff` (`globals.css` L339 & `SirestiCards.tsx` L149).
- **27 dari 38** file `.tsx` di `src/app/(dashboard)/dashboard/admin/` mengandung hex terang/slate hardcoded. File dengan hit tertinggi:
  1. `periode/PeriodeClient.tsx` — 35 hit
  2. `penilai/data-penilai/page.tsx` — 25 hit
  3. `users/pengelola/page.tsx` — 20 hit
  4. `lms/LmsClient.tsx` — 20 hit
  5. `plotting-f03/page.tsx` — 18 hit
  6. `users/mahasiswa/page.tsx` — 18 hit
  7. `lms/[id]/LmsDetailClient.tsx` — 14 hit
  8. `finalisasi-rpl/[id]/page.tsx` — 14 hit
  9. `dokumen-rpl/[mahasiswaId]/page.tsx` — 13 hit
  10. `sk-generator/page.tsx` — 13 hit
  11. `lms/[id]/LearningMaterialEditor.tsx` — 13 hit
  12. `dokumen-rpl/page.tsx` — 13 hit

### D. Layout, Tipografi & UX Lainnya
- `admin/page.tsx` L62: `xl:grid-cols-8` menyisakan ~110px per kartu di viewport 1280px.
- `SirestiCards.tsx` L214 vs L232: judul `MenuCard` `22px` terlalu jomplang dibanding deskripsi `12px`.
- `DashboardShell.tsx`: tombol Logout duplikat di sidebar footer (L395) dan header kanan (L581).
- Total lintas `admin`, `components/dashboard`, `components/layout`: **255** hardcoded warna terang/slate, **23** `linear-gradient`, **63** `alert()`/`confirm()`, **70** baris emoji, **1.199** inline `style={{...}}`.

---

## 5. Opsi Arah Redesign (Menunggu Keputusan User)

- **Opsi A — Executive Institutional Admin (Rekomendasi):** Selaraskan 100% dengan landing page & `DESIGN.md`. Sidebar & topbar flat/attached dengan border tipis, tombol hamburger mobile, breadcrumb aktif (`currentChildMenu`), KPI card netral (`--md-surface-1`) dengan aksen indikator tipis & `tabular-nums` (`grid-cols-2 lg:grid-cols-4`), ganti emoji ke SVG monoline, radius seragam `10px`/`16px`, hapus hover memantul & duplikasi JS hover, perbaiki kontras dark mode (`--md-on-primary`), migrasi seluruh 27 subhalaman admin ke CSS variable tokens, dan ganti `alert()`/`confirm()`/`prompt()` dengan modal/toast UI.
- **Opsi B — Quick Polish (Shell + Dashboard Home Saja):** Fokus bertahap pada `DashboardShell.tsx`, `UIComponents.tsx`, `SirestiCards.tsx`, dan `admin/page.tsx` terlebih dahulu.
- **Opsi C — Command Center Padat (Compact Operational):** Seperti Opsi A, namun home admin mengganti kartu menu besar dengan tabel antrean operasional prioritas (siap plotting, butuh konfirmasi, SK belum final).

---

## 6. Instruksi Lanjutan untuk AGY (Saat Dilanjutkan di Rumah)

1. Baca dokumen ini (`anti-slop/handover-admin-uiux-2026-12-19.md`), [anti-slop/audit-002-admin-2026-12-15.md](./audit-002-admin-2026-12-15.md), dan [DESIGN.md](../DESIGN.md).
2. Konfirmasi dulu pilihan user: **Opsi A**, **Opsi B**, atau **Opsi C**.
3. Setelah user memilih opsi, kunci desain (*Understanding Lock*) lalu eksekusi bertahap mulai dari:
   - `DashboardShell.tsx` (tombol mobile hamburger, breadcrumb, flat shell, SVG icons, hapus logout duplikat, kontras dark mode)
   - `UIComponents.tsx`, `SirestiCards.tsx`, `CustomSelect.tsx`, `globals.css` (hapus `#ffffff` hover dark mode, hapus orb/`✨`/rainbow cards)
   - `src/app/(dashboard)/dashboard/admin/page.tsx` (grid proporsional & fokus operasional)
   - Subhalaman admin (prioritaskan dari daftar hit hardcoded terbanyak di Bagian 4.C).
4. Verifikasi kontras WCAG AA di Light & Dark mode serta build/lint sebelum selesai.
