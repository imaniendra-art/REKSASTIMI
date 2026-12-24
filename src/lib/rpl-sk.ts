export const SK_TYPES = [
  "SK_PMB_RPL",
  "SK_PEDOMAN_INSTITUSI",
  "SK_PEDOMAN_PRODI",
  "SK_PENGELOLA_RPL",
  "SK_PENETAPAN_KLASTER_MATKUL",
  "SK_KEAHLIAN_PENILAI",
  "SK_PENUGASAN_PENILAI",
  "BA_PLENO",
  "SK_HASIL_RPL",
  // Legacy type dipertahankan hanya agar dokumen lama tetap terbaca
  "SK_PENILAI_RPL",
] as const;

export type SkType = (typeof SK_TYPES)[number];

export const SK_LABELS: Record<SkType, string> = {
  SK_PMB_RPL: "SK Penerimaan Mahasiswa Baru RPL",
  SK_PEDOMAN_INSTITUSI: "SK Pedoman Penyelenggaraan RPL Institusi",
  SK_PEDOMAN_PRODI: "SK Pedoman Penyelenggaraan RPL Program Studi",
  SK_PENGELOLA_RPL: "SK Tim Pengelola RPL",
  SK_PENETAPAN_KLASTER_MATKUL: "SK Penetapan Klaster Mata Kuliah RPL",
  SK_KEAHLIAN_PENILAI: "SK Keahlian & Pemetaan Klaster Penilai RPL",
  SK_PENUGASAN_PENILAI: "SK Penugasan Tim Penilai RPL Terhadap Asesi",
  BA_PLENO: "Berita Acara Pleno Hasil RPL",
  SK_HASIL_RPL: "SK Penetapan Hasil RPL",
  SK_PENILAI_RPL: "SK Penilai RPL",
};

export const CHECKLIST_AWAL_PERIODE: SkType[] = [
  "SK_PMB_RPL",
  "SK_PEDOMAN_INSTITUSI",
  "SK_PEDOMAN_PRODI",
  "SK_PENGELOLA_RPL",
  "SK_PENETAPAN_KLASTER_MATKUL",
  "SK_KEAHLIAN_PENILAI",
];

export const CHECKLIST_HILIR_PERIODE: SkType[] = [
  "SK_PENUGASAN_PENILAI",
  "BA_PLENO",
  "SK_HASIL_RPL",
];

export const TEAM_KATEGORI_LIST = [
  "PENGARAH",
  "KOORDINATOR_RPL",
  "SEKRETARIS",
  "TIM_RPL",
  "KOMITE_RPL",
] as const;

export type TeamKategori = (typeof TEAM_KATEGORI_LIST)[number];

export const TEAM_KATEGORI_LABELS: Record<TeamKategori, string> = {
  PENGARAH: "Pengarah",
  KOORDINATOR_RPL: "Koordinator RPL",
  SEKRETARIS: "Sekretaris",
  TIM_RPL: "Tim RPL (Fasilitator & Administrasi)",
  KOMITE_RPL: "Komite RPL (Penjaminan Mutu)",
};

export const RINCIAN_TUGAS_112_2025 = {
  TIM_RPL: [
    "Memberikan penjelasan mengenai proses RPL mulai dari pendaftaran sampai dengan pengakuan perolehan sks kepada calon mahasiswa.",
    "Melayani konsultasi calon mahasiswa perihal pilihan program studi yang sesuai dengan capaian pembelajaran dari pendidikan formal sebelumnya, nonformal, informal, dan/atau pengalaman kerja.",
    "Mengelola administrasi pendaftaran dan penerimaan berkas aplikasi permohonan RPL dari calon mahasiswa.",
    "Menyelenggarakan rapat pleno hasil rekognisi setelah menerima hasil penilaian dari Tim Penilai RPL.",
    "Meneruskan permohonan RPL yang dinyatakan lulus pleno kepada Komite RPL untuk mendapatkan persetujuan.",
    "Melaporkan mahasiswa beserta bukti penilaiannya pada sistem informasi RPL (SIERRA) dan Pangkalan Data Pendidikan Tinggi (PDDikti).",
  ],
  TIM_PENILAI: [
    "Melakukan tahapan identifikasi, verifikasi, validasi, dan penilaian Capaian Pembelajaran (CP) yang diperoleh calon mahasiswa terhadap CP mata kuliah program studi yang dituju.",
    "Memeriksa keautentikan seluruh dokumen pendaftaran serta kesesuaian data ijazah dan transkrip nilai dengan PDDikti untuk skema transfer kredit.",
    "Melakukan ekuivalensi CP dari mata kuliah program studi asal terhadap CP mata kuliah tujuan berdasarkan silabus atau RPS.",
    "Melakukan verifikasi dan validasi Formulir Evaluasi Diri (FED) dan bukti portofolio dengan prinsip valid, autentik, terkini, dan memadai (VATM).",
    "Melakukan wawancara daring maupun luring serta uji demonstrasi lanjutan bila diperlukan untuk klarifikasi kompetensi calon mahasiswa.",
    "Menyampaikan rekomendasi hasil penilaian dan perolehan sks kepada Tim RPL untuk dibahas dalam rapat pleno.",
  ],
  KOMITE_RPL: [
    "Menjamin pelaksanaan RPL telah memenuhi peraturan perundang-undangan, Kepdirjen Dikti Nomor 112/B/KPT/2025, serta kebijakan penjaminan mutu STIMI YAPMI Makassar.",
    "Melakukan verifikasi akhir untuk memastikan batas maksimum pengakuan perolehan sks tidak melebihi ketentuan yang berlaku.",
    "Memberikan persetujuan akhir terhadap hasil rekognisi sebelum ditetapkan secara resmi melalui Keputusan Ketua STIMI YAPMI Makassar.",
  ],
};

export function generateSkNumberAwal(): string {
  return "-";
}

export function getDefaultTitle(skType: SkType, year: string | number): string {
  const base = SK_LABELS[skType] ?? skType;
  return `${base} STIMI YAPMI Makassar Tahun Akademik ${year}`;
}

export function getDefaultKonsideran(skType: SkType): string[] {
  switch (skType) {
    case "SK_PMB_RPL":
      return [
        "Bahwa untuk memperluas akses pendidikan tinggi melalui pengakuan capaian pembelajaran masa lampau, perlu diselenggarakan penerimaan mahasiswa baru jalur Rekognisi Pembelajaran Lampau (RPL).",
        "Bahwa kebijakan penerimaan mahasiswa baru jalur RPL perlu ditetapkan dengan Keputusan Ketua STIMI YAPMI Makassar.",
      ];
    case "SK_PEDOMAN_INSTITUSI":
      return [
        "Bahwa penyelenggaraan RPL memerlukan pedoman di tingkat perguruan tinggi agar terstandarisasi dan menjamin mutu akademik.",
        "Bahwa pedoman penyelenggaraan RPL tingkat institusi perlu ditinjau dan ditetapkan kembali setiap periode penerimaan.",
      ];
    case "SK_PEDOMAN_PRODI":
      return [
        "Bahwa untuk memberikan acuan teknis asesmen dan konversi mata kuliah pada tingkat program studi, diperlukan pedoman RPL Program Studi yang mutakhir.",
      ];
    case "SK_PENGELOLA_RPL":
      return [
        "Bahwa sesuai Petunjuk Teknis RPL pada Perguruan Tinggi, penyelenggaraan RPL dilaksanakan oleh unit pengelola yang terdiri atas Tim RPL, Tim Penilai/Asesor, dan Komite RPL.",
        "Bahwa nama-nama yang tercantum dalam lampiran keputusan ini dinilai cakap dan memenuhi syarat untuk melaksanakan tugas sesuai perannya.",
      ];
    case "SK_PENETAPAN_KLASTER_MATKUL":
      return [
        "Bahwa untuk efektivitas asesmen dan pemetaan penilai sesuai rumpun keilmuan, mata kuliah jalur RPL perlu dikelompokkan dalam klaster bidang ilmu.",
        "Bahwa daftar klaster dan mata kuliah RPL yang dibuka perlu ditetapkan secara resmi sebelum proses asesmen dimulai.",
      ];
    case "SK_KEAHLIAN_PENILAI":
    case "SK_PENILAI_RPL":
      return [
        "Bahwa untuk menjamin objektivitas dan akuntabilitas asesmen portofolio RPL, setiap penilai harus ditetapkan sesuai bidang keahlian dan klaster mata kuliah yang relevan.",
        "Bahwa penilai yang tercantum dalam lampiran keputusan ini memenuhi kualifikasi kepakaran pada masing-masing klaster keilmuan.",
      ];
    case "SK_PENUGASAN_PENILAI":
      return [
        "Bahwa calon mahasiswa jalur RPL telah mengajukan evaluasi diri (Form F-03) pada klaster mata kuliah terkait dan perlu segera dilakukan asesmen oleh Tim Penilai.",
      ];
    case "BA_PLENO":
      return [
        "Bahwa Tim Penilai RPL telah menyelesaikan verifikasi dan validasi portofolio calon mahasiswa serta perlu disahkan melalui rapat pleno rekognisi.",
      ];
    case "SK_HASIL_RPL":
      return [
        "Bahwa berdasarkan hasil rapat pleno dan persetujuan Komite RPL, perlu ditetapkan perolehan sks dan nilai konversi mata kuliah bagi mahasiswa RPL.",
      ];
    default:
      return [
        "Bahwa berdasarkan pertimbangan penyelenggaraan RPL Tipe A, perlu menetapkan Surat Keputusan Ketua STIMI YAPMI Makassar.",
      ];
  }
}

export function getDefaultDasarHukum(_skType: SkType): string[] {
  return [
    "Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional.",
    "Undang-Undang Nomor 12 Tahun 2012 tentang Pendidikan Tinggi.",
    "Peraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi Nomor 41 Tahun 2021 tentang Rekognisi Pembelajaran Lampau.",
    "Keputusan Direktur Jenderal Pendidikan Tinggi Nomor 112/B/KPT/2025 tentang Petunjuk Teknis Rekognisi Pembelajaran Lampau pada Perguruan Tinggi.",
    "Statuta dan Peraturan Akademik Sekolah Tinggi Ilmu Manajemen Indonesia (STIMI) YAPMI Makassar.",
  ];
}

export function getDefaultDiktum(skType: SkType): string[] {
  switch (skType) {
    case "SK_PMB_RPL":
      return [
        "KESATU: Menetapkan pembukaan penerimaan mahasiswa baru jalur Rekognisi Pembelajaran Lampau (RPL) Tipe A STIMI YAPMI Makassar.",
        "KEDUA: Keputusan ini berlaku sejak tanggal ditetapkan dengan ketentuan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.",
      ];
    case "SK_PEDOMAN_INSTITUSI":
      return [
        "KESATU: Menetapkan Pedoman Penyelenggaraan RPL Tingkat Institusi STIMI YAPMI Makassar sebagaimana tercantum dalam lampiran.",
        "KEDUA: Seluruh unit kerja dan program studi wajib berpedoman pada ketentuan ini dalam menyelenggarakan RPL.",
      ];
    case "SK_PEDOMAN_PRODI":
      return [
        "KESATU: Menetapkan Pedoman Penyelenggaraan RPL Program Studi sebagaimana tercantum dalam lampiran.",
        "KEDUA: Pedoman ini menjadi acuan pelaksanaan asesmen capaian pembelajaran dan konversi sks pada program studi.",
      ];
    case "SK_PENGELOLA_RPL":
      return [
        "KESATU: Mengangkat Tim Pengelola RPL STIMI YAPMI Makassar yang terdiri atas Tim RPL, Tim Penilai RPL, dan Komite RPL sebagaimana tercantum dalam lampiran.",
        "KEDUA: Rincian tugas dan tanggung jawab masing-masing unsur tercantum pada lampiran keputusan ini.",
        "KETIGA: Keputusan ini berlaku selama periode akademik berjalan dan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.",
      ];
    case "SK_PENETAPAN_KLASTER_MATKUL":
      return [
        "KESATU: Menetapkan pengelompokan klaster bidang ilmu beserta daftar mata kuliah jalur RPL sebagaimana tercantum dalam lampiran.",
        "KEDUA: Daftar klaster dan mata kuliah ini menjadi dasar pemetaan keahlian penilai, pengisian evaluasi diri (Form F-03), serta asesmen kompetensi.",
      ];
    case "SK_KEAHLIAN_PENILAI":
    case "SK_PENILAI_RPL":
      return [
        "KESATU: Menetapkan bidang keahlian dan pemetaan klaster mata kuliah bagi Tim Penilai RPL periode berjalan sebagaimana tercantum dalam lampiran.",
        "KEDUA: Penilai hanya berwenang menilai portofolio pada klaster keilmuan sesuai pemetaan yang ditetapkan.",
      ];
    case "SK_PENUGASAN_PENILAI":
      return [
        "KESATU: Menugaskan Tim Penilai RPL untuk melakukan verifikasi, validasi, dan penilaian portofolio mahasiswa RPL sebagaimana tercantum dalam lampiran.",
        "KEDUA: Penilai wajib menyampaikan hasil penilaian kepada Tim RPL untuk dibahas dalam rapat pleno.",
      ];
    case "BA_PLENO":
      return [
        "KESATU: Mengesahkan Berita Acara Pleno hasil asesmen dan rekomendasi pengakuan sks peserta RPL sebagaimana tercantum dalam lampiran.",
      ];
    case "SK_HASIL_RPL":
      return [
        "KESATU: Menetapkan hasil asesmen Rekognisi Pembelajaran Lampau (RPL) berupa daftar mata kuliah, nilai konversi, dan jumlah sks yang diakui sebagaimana tercantum dalam lampiran.",
        "KEDUA: Hasil penetapan ini dilaporkan ke dalam PDDikti dan SIERRA sesuai ketentuan yang berlaku.",
      ];
    default:
      return [
        "KESATU: Menetapkan ketentuan sebagaimana tercantum dalam lampiran keputusan ini.",
        "KEDUA: Keputusan ini mulai berlaku pada tanggal ditetapkan dengan ketentuan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.",
      ];
  }
}
