# REKSA STIMI — Design & Brand Architecture Document

**Date:** 2026-12-15  
**Scope:** STIMI YAPMI Makassar Brand Unification (Light/Dark Only) & Executive Management Campus Landing Page  
**Design Read:** `"Reading this as: executive management campus RPL landing page for Indonesian working professionals, in an authoritative institutional blue-and-slate academic style, dial ENERGY 1 / RHYTHM 1 / MOTION 1"`

---

## 1. Architectural Decision Log (MADR)

| # | Decision | Status | Rationale |
|---|----------|--------|-----------|
| 1 | Remove 7-color theme selector; retain **Light / Dark mode toggle only** | Accepted | Multi-color themes diluted institutional brand identity. STIMI YAPMI's official web (`stimiyapmim.ac.id`) and social presence use a disciplined blue + crisp Light/Dark system. |
| 2 | Adopt **STIMI YAPMI Brand Blue** (`#0066CC` Light / `#2997FF` Dark + `#062B66` Deep Navy + `#D97706` Academic Gold accent) | Accepted | Verified directly from `stimiyapmim.ac.id` stylesheets (`#0066CC`, `#0071E3`, `#2997FF`) and `public/icon-logo-reksa.png` (`#062B66` + gold). |
| 3 | Redesign Landing Page to **Executive Campus Split-Hero + Worker Profiles** | Accepted | Replaces generic SaaS centered-glow hero and emojis with real management worker photography, STIMI campus heritage (`1968`/`1986`, BAN-PT *Baik Sekali*), and crisp SVG icons. |
| 4 | Stage local photorealistic assets in `public/images/*.jpg` | Accepted | Provides immediate realistic imagery for Indonesian management workers and STIMI campus while keeping `<img>` paths easy to swap with official campus photography later. |

---

## 2. Color Tokens

- **Light Mode:** Canvas `#f5f7fb`, Surface `#ffffff`, Secondary Surface `#eaf1fb`, Primary `#0066cc`, Hover `#0052a3`, Deep Navy `#062b66`, Text `#0b1f3a`, Muted `#3b5578`, Outline `#c4d7f2` / `#dce7f7`.
- **Dark Mode:** Canvas `#070d19`, Surface `#0e172a`, Secondary Surface `#16223b`, Primary `#2997ff`, Hover `#60a5fa`, Text `#f1f5f9`, Muted `#9fb7d6`, Outline `rgba(59,130,246,0.28)`.

---

## 3. Public Landing Page Visual Assets (`public/images/`)

- `hero-management-team.webp` — Indonesian management professionals collaborating in an office meeting.
- `campus-stimi-yapmi.webp` — Indonesian management campus courtyard & royal-blue *jas almamater* students.
- `worker-operations.webp` — Operations manager / supervisor in glass corporate office.
- `worker-hr-finance.webp` — HR & Finance specialist at desk with laptop and reports.
- `worker-entrepreneur.webp` — Indonesian UMKM business owner in modern batik with business analytics.
- `worker-asn-diploma.webp` — Indonesian ASN professional & diploma graduate reviewing academic documents in a modern office.
- `worker-flexible-study.webp` — Working professional taking evening online LMS course via laptop.

---

## 4. LMS Assessment Management — Blueprint & Skill Orchestration (2026-12-23)

### 4.1 Scope & Non-Goals
- **Scope:** Modul penyegaran & uji kemampuan ulang mandiri per klaster di `REKSASTIMI` yang menerbitkan **sertifikat terverifikasi QR** sebagai bahan portofolio tambahan mahasiswa.
- **Out of Scope (Non-Goals):**
  - Tidak memodifikasi modul **F03** maupun panel **Asesor/Penilai** pada fase ini (LMS terpisah dan hanya menghasilkan sertifikat).
  - Tidak membangun fitur LMS perkuliahan penuh (forum diskusi, absensi video live, penugasan manual/koreksi essai).

### 4.2 Decision Log (MADR — LMS)

| # | Decision | Alternatives Considered | Rationale | Orchestrated Skill |
|---|----------|-------------------------|-----------|-------------------|
| L1 | **Upgrade evolusioner** skema `Klaster`, `AssessmentQuestion`, `AssessmentAttempt` + tambah `Counter` | Koleksi baru terpisah (`LmsModule`/`LmsUnit`); patch minimal UI | Kompatibel dengan data klaster & F02 yang sudah ada, minim migrasi, langsung menutup seluruh temuan audit | `database-orm-expert`, `scalability-clean-code` |
| L2 | **Skala huruf resmi STIMI YAPMI** (`src/lib/grading.ts`) mengikuti `master_skala_nilai` SIRESTI | Mempertahankan skala REKSA lama (`A ≥ 85`) | Selaras dengan aturan resmi kampus: `A` ≥90 (4.0), `A-` ≥85 (3.7), `B+` ≥80 (3.3), `B` ≥75 (3.0), `B-` ≥70 (2.7), `C+` ≥65 (2.3), `C` ≥60 (2.0), `D` ≥50 (1.0), `E` <50 (0.0) | `typescript-expert`, `api-design-expert` |
| L3 | **Ujian akhir PG saja (otomatis berbobot)**, tanpa antrean koreksi essai manual | PG + Essai manual; PG + Essai refleksi F03 | Output sertifikat cepat, objektif, dan bebas bottleneck koreksi manual. Soal essai lama diabaikan dari perhitungan skor | `nextjs-app-router-expert`, `api-design-expert` |
| L4 | **KKM 70, maks. 2 percobaan**; Percobaan 1 murni, Percobaan 2 otomatis memakai lantai tepat pada KKM (`70 / B-`) jika `< KKM` | Toggle manual per klaster/per mahasiswa; random booster SIRESTI; `50 + 0.5 * raw` (inversi di 69→85 vs 70→70) | Percobaan 2: jika `rawScore < kkmScore` → `finalScore = kkmScore` (tidak pernah melampaui peserta yang lulus murni). Audit internal Admin/Akademik tetap mencatat `rawScore` Percobaan 1 & 2, `adjustedScore`, selisih, dan `policySnapshot`. UI Mahasiswa & Sertifikat **tanpa** istilah *"dibantu"*, *"safety net"*, *"booster"*, *"katrol"*, atau *"AI"* | `api-design-expert`, `database-orm-expert` |
| L5 | **Hak akses `admin` + `akademik`** untuk pengelolaan LMS & monitoring progres | `admin` saja; `akademik` saja | `akademik` mengelola Kurikulum/CPMK/Klaster sehingga wajib bisa mengisi konten LMS & bank soal; `admin` tetap punya akses penuh | `authentication-identity-expert`, `nextjs-app-router-expert` |
| L6 | **Upload PDF lokal (validasi `%PDF`, maks. 20 MB, nama UUID) + opsi URL eksternal**, dan embed YouTube | URL eksternal saja; upload lokal saja | Andal untuk preview inline tanpa masalah izin Google Drive, tetap fleksibel untuk file berukuran sangat besar | `file-upload-media-expert`, `anti-slop` |
| L7 | **Nomor sertifikat atomik (`Counter`) + QR terverifikasi publik (`/verify/sertifikat/[token]`)** | `countDocuments + 1`; QR eksternal seperti SIRESTI | Mencegah duplikasi nomor sertifikat saat submit bersamaan & membuat QR sertifikat benar-benar dapat diverifikasi | `database-orm-expert`, `api-design-expert` |

### 4.3 Concrete Schema Contracts (Delta)
- **`Klaster`** (`src/models/Klaster.ts`):
  - Tambah `kkmScore: Number` (default `70`), `maxAttempts: Number` (default `2`), `examDurationMinutes: Number | null` (default `null`).
  - Pada `learningMaterials[]`: pastikan `description: String` dapat diedit, tambah `pdfSourceType: "UPLOAD" | "URL"`, `cpmkIds: ObjectId[]` (ref `MatkulCpmk`).
  - Deprecated dari UI: `gradeBooster` (tidak lagi dipakai di logika penilaian baru).
- **`AssessmentQuestion`** (`src/models/AssessmentQuestion.ts`):
  - Tambah `cpmkIds: ObjectId[]` (ref `MatkulCpmk`).
  - Aktifkan `score: Number` (default `10`), `order: Number`, `isActive: Boolean` di UI CRUD & perhitungan bobot.
- **`AssessmentAttempt`** (`src/models/AssessmentAttempt.ts`):
  - `status`: `"Draft" | "NeedsRetake" | "Completed"`.
  - Tambah `attemptCount: Number` (default `0`), `certificateVerifyToken: String` (unique sparse index), `attemptHistory[]`:
    - `{ attemptNumber, submittedAt, answers[], matkulResults[{ matkulId, matkulName, rawScore, adjustedScore, finalScore, finalGrade, adjustmentApplied, policySnapshot }] }`.
- **`Counter`** (`src/models/Counter.ts`, koleksi baru):
  - `{ _id: String (e.g. "REKSA-LMS-2026-12"), seq: Number }` menggunakan atomic `findOneAndUpdate(..., { $inc: { seq: 1 } }, { upsert: true, new: true })`.

### 4.4 API Contracts & Bug Fixes Included
1. **Perluasan Auth Guard:** API `/api/admin/asesmen/*` menerima role `admin` dan `akademik`.
2. **Grading Integrity (`POST /api/mahasiswa/asesmen/[klasterId]/submit`):**
   - Hitung `totalWeight` dari **seluruh soal PG aktif DB** untuk matkul F02 mahasiswa pada klaster tersebut (bukan subset `questionIds` dari payload).
   - Acak urutan soal & opsi di sisi klien untuk `Percobaan 2`.
3. **API Baru / Dilengkapi:**
   - `POST /api/admin/asesmen/upload-pdf` — validasi MIME + magic-bytes `%PDF`, maks. `20 MB`, nama UUID unik.
   - `DELETE /api/admin/asesmen/questions/[questionId]` — hapus soal dengan scoping `klasterId`.
   - `POST /api/admin/asesmen/[id]/questions/import` — import massal PG dari CSV (+ template CSV).
   - `GET /api/admin/asesmen/monitoring` & `GET /api/admin/asesmen/monitoring/[attemptId]` — audit riwayat percobaan 1 vs 2, `rawScore` vs `finalScore`, filter *"Lulus di Percobaan 2"*.
   - `GET /api/public/verify/sertifikat/[token]` + halaman `/verify/sertifikat/[token]`.
4. **Bug Existing yang Wajib Ditutup:**
   - Tambah input `description` materi di `LearningMaterialEditor.tsx`.
   - Hentikan overwrite `lmsVideos: []` & `lmsDocuments: []` saat save di `LmsDetailClient.tsx`.
   - Perbaiki UX materi tanpa pretest di `LearningStepper.tsx` (tombol langsung lanjut, tidak submit kosong & dapat nilai `0`).
   - Sambungkan QR di `SertifikatClient.tsx` ke `/verify/sertifikat/[token]`.
   - Aktifkan tombol Cetak Transkrip di `nilai-asesmen/page.tsx`.

### 4.5 Execution Handoff (Skill Pipeline)
1. **Backend & Skema (`database-orm-expert`, `nextjs-app-router-expert`, `file-upload-media-expert`):** `src/lib/grading.ts`, `Counter.ts`, update model, upload PDF, DELETE/import soal, endpoint submit 2-percobaan, endpoint monitoring, verifikasi QR.
2. **Frontend Admin & Akademik (`senior-frontend`, `tailwind-expert`, `form-validation-expert`):** sidebar `akademik`, indikator kelengkapan (`< 3 PG/matkul`), 3-tab editor klaster LMS (`Ringkasan & Materi`, `Bank Soal PG`, `Pengaturan`), monitoring audit skor, cetak transkrip.
3. **Frontend Mahasiswa (`senior-frontend`, `tailwind-expert`):** perbaikan stepper tanpa pretest, draf jawaban `localStorage`, alur Percobaan 1 → Percobaan 2 (tanpa istilah bantuan/AI), QR sertifikat baru + halaman verify publik.
4. **Verifikasi (`autonomous-tdd-debugger`, `anti-slop`):** typecheck, build, test alur Percobaan 1 lulus / Percobaan 1 gagal → Percobaan 2 / validasi upload PDF / QR verify.

### 4.6 Risk & Mitigation
- **Duplikasi nomor sertifikat saat submit paralel:** dimitigasi dengan `Counter` atomik MongoDB.
- **File PDF rusak / bukan PDF / terlalu besar:** dimitigasi dengan cek magic-bytes `%PDF` + batas `20 MB` + UUID filename.
- **Manipulasi payload jawaban kosong agar dapat skor 100:** dimitigasi dengan menghitung denominator dari seluruh soal PG aktif DB.
- **Kebocoran istilah internal ke mahasiswa:** respons API `/api/mahasiswa/asesmen/*` tidak menyertakan `rawScore` / `adjustmentApplied` / `policySnapshot`; field audit hanya dikirim pada endpoint `/api/admin/asesmen/monitoring*`.
