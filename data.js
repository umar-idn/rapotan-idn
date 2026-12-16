/**
 * DATA PANITIA PEMBAGIAN RAPOR
 * ---------------------------
 * Edit file ini untuk mengganti nama / jobdesk / lokasi.
 * 
 * Tips untuk update berkala:
 * - Ganti isi array `PETUGAS` dan `WALI_KELAS`.
 * - `lokasiId` harus cocok dengan `id` di array `LOKASI`.
 * - Nanti bisa dikembangkan: load data dari Google Sheets (CSV publish).
 */

window.APP_DATA = {
  event: {
    nama: "Pembagian Rapor",
    subjudul: "IDN Boarding School Solo",
    tanggal: "Tahun Ajaran 2026/2027", // ganti saat acara
    catatan: "Buka halaman ini, cari nama kamu, lalu cek posisi & tugasmu."
  },

  // Lokasi/pos. Koordinat (x,y) dalam persen untuk penanda di peta (bisa disesuaikan).
  // Koordinat diperbarui berdasarkan peta: titik biru/label "SMK IDN School Solo",
  // tanda ungu (Perlimaan Gandu), tanda pink (Pertigaan Pak RW), tanda merah (Villa Quran).
  LOKASI: [
    {
      id: "rooftop",
      nama: "Rooftop Gedung Sekolah",
      area: "Lantai 4 (pintu utama di atas)",
      warna: "#005DC2",
      ikon: "🏫",
      deskripsi: "Lantai 4 gedung sekolah. Pintu utama ada di atas (area bukit). Area rooftop & lapangan. Menyambut tamu dan pengaturan area atas.",
      map: { x: 11.8, y: 61.6 } // titik biru / gedung sekolah
    },
    {
      id: "resepsionis",
      nama: "Resepsionis",
      area: "Area penerimaan tamu (gedung sekolah)",
      warna: "#2F7FDB",
      ikon: "🪪",
      deskripsi: "Menerima dan mengarahkan tamu/orang tua yang datang.",
      map: { x: 11.8, y: 61.6 } // area gedung sekolah
    },
    {
      id: "konsumsi",
      nama: "Konsumsi",
      area: "Area panitia / dapur konsumsi (gedung sekolah)",
      warna: "#70ACF1",
      ikon: "🍱",
      deskripsi: "Menyiapkan dan mendistribusikan konsumsi untuk panitia/tamu sesuai arahan.",
      map: { x: 11.8, y: 61.6 } // area gedung sekolah
    },
    {
      id: "sekolah",
      nama: "Koordinasi & Administrasi Sekolah",
      area: "Area sekolah",
      warna: "#172B45",
      ikon: "🗂️",
      deskripsi: "Koordinasi umum, administrasi, dan dukungan jalannya acara.",
      map: { x: 11.8, y: 61.6 } // titik biru / gedung sekolah
    },
    {
      id: "perlimaan-gandu",
      nama: "Perlimaan Gandu",
      area: "Pos perlimaan (tanda ungu di peta)",
      warna: "#5B8DEF",
      ikon: "📍",
      deskripsi: "Pos pengaturan arus & arah tamu di area Perlimaan Gandu.",
      map: { x: 40.1, y: 18.3 } // tanda ungu
    },
    {
      id: "villa-quran",
      nama: "Villa Quran",
      area: "Pos Villa Quran (tanda merah di peta)",
      warna: "#1E88A8",
      ikon: "🕌",
      deskripsi: "Pos penjagaan/pengarahan di area Villa Quran.",
      map: { x: 78.2, y: 18.3 } // tanda merah
    },
    {
      id: "pertigaan-pak-rw",
      nama: "Pertigaan Pak RW",
      area: "Pos pertigaan (tanda pink/arsiran di peta)",
      warna: "#3B6FB6",
      ikon: "📍",
      deskripsi: "Pos pengaturan arus & arah tamu di area Pertigaan Pak RW.",
      map: { x: 26.6, y: 91.6 } // tanda pink (1 titik)
    }
  ],

  // Daftar petugas
  // "detail" = penjelasan jobdesk (isi sendiri nanti). Ditampilkan di dashboard.
  // Urutan: Ketua, lalu Rooftop (penyambut tamu), lalu lainnya (Gedung, Perlimaan, Villa Quran, Pertigaan).
  PETUGAS: [
    { nama: "Muhamad Umar Hassan Asrori, S.Kom.", divisi: "Sekolah", jobdesk: "Koordinator umum panitia", jabatan: "Ketua Panitia", lokasiId: "sekolah", detail: "Mengkoordinasikan seluruh panitia, memastikan tiap pos siap, dan menjadi titik eskalasi jika ada kendala di lapangan.", catatan: "Koordinator seluruh panitia." },
    { nama: "Deni Aditya Warman", divisi: "Sekolah", jobdesk: "Mengelola keuangan dan pembukuan panitia", jabatan: "Bendahara", lokasiId: "sekolah", detail: "Menyiapkan dan mencatat kebutuhan/keluar-masuk dana panitia selama acara berlangsung.", catatan: "" },
    { nama: "Irfan Fauzy", divisi: "Sekolah", jobdesk: "Mendokumentasikan seluruh rangkaian acara", jabatan: "Dokumentasi", lokasiId: "sekolah", detail: "Mendokumentasikan momen penting acara (foto/video) di area sekolah selama pembagian rapor.", catatan: "Dokumentasi acara di area sekolah." },
    { nama: "Muhammad Abid Fiqri", divisi: "Sekolah", jobdesk: "Mendistribusikan konsumsi dan mengarahkan jalur Perlimaan Gandu", jabatan: "Anggota / Petugas", lokasiId: "konsumsi", lokasiIds: ["konsumsi", "perlimaan-gandu"], jobdeskKeys: ["konsumsi", "perlimaan"], detail: "Membantu distribusi konsumsi, dan saat di Perlimaan Gandu mengarahkan arus kendaraan agar tidak tersendat.", catatan: "Bertugas di dua titik: Konsumsi dan Perlimaan Gandu." },
    { nama: "Edo Syeh Surya Maulana", divisi: "Sekolah", jobdesk: "Mendistribusikan konsumsi dan mengelola parkir Villa Quran", jabatan: "Anggota / Petugas", lokasiId: "konsumsi", lokasiIds: ["konsumsi", "villa-quran"], jobdeskKeys: ["konsumsi", "villa"], detail: "Menyiapkan dan membagikan konsumsi panitia/tamu sesuai kebutuhan, serta membantu pengaturan parkir saat ditempatkan di Villa Quran.", catatan: "Bertugas di dua titik: Konsumsi dan Villa Quran." },
    { nama: "Syehu Rizal Ari Pradana, S.Kom", divisi: "Sekolah", jobdesk: "Mengarahkan jalur kendaraan di Perlimaan Gandu", jabatan: "Anggota / Petugas", lokasiId: "perlimaan-gandu", detail: "Mengatur arus kendaraan di Perlimaan Gandu dan memberi arah yang jelas menuju lokasi parkir/gedung sekolah.", catatan: "Standby di pos Perlimaan Gandu." },
    { nama: "Suparmo", divisi: "Security", jobdesk: "Mengarahkan jalur kendaraan di Perlimaan Gandu", jabatan: "Anggota / Petugas", lokasiId: "perlimaan-gandu", detail: "Mengatur arus kendaraan di Perlimaan Gandu dan memberi arah yang jelas menuju lokasi parkir/gedung sekolah.", catatan: "Standby di pos Perlimaan Gandu." },
    { nama: "Larno", divisi: "Security", jobdesk: "Mengarahkan jalur kendaraan di Perlimaan Gandu", jabatan: "Anggota / Petugas", lokasiId: "perlimaan-gandu", detail: "Mengatur arus kendaraan di Perlimaan Gandu dan memberi arah yang jelas menuju lokasi parkir/gedung sekolah.", catatan: "Standby di pos Perlimaan Gandu." },
    { nama: "Niki Muhammad Nafis", divisi: "Sekolah", jobdesk: "Memberikan petunjuk arah di Pertigaan Pak RW", jabatan: "Anggota / Petugas", lokasiId: "pertigaan-pak-rw", detail: "Berdiri di Pertigaan Pak RW untuk mengarahkan kendaraan/tamu ke jalur yang benar menuju sekolah.", catatan: "Standby di pos Pertigaan Pak RW." },
    { nama: "Alan Firdaus, S.Kom.", divisi: "Sekolah", jobdesk: "Memberikan petunjuk arah di Pertigaan Pak RW", jabatan: "Anggota / Petugas", lokasiId: "pertigaan-pak-rw", detail: "Berdiri di Pertigaan Pak RW untuk memberi petunjuk arah ke gedung sekolah dan mencegah tamu salah jalur.", catatan: "Standby di pos Pertigaan Pak RW." },
    { nama: "Anta Alaka, M.Pd", divisi: "Sekolah", jobdesk: "Registrasi kedatangan dan pelayanan wali santri", jabatan: "Resepsionis", lokasiId: "resepsionis", detail: "Menerima tamu di meja resepsionis, mencatat/mengecek kehadiran, dan mengarahkan wali santri ke tujuan berikutnya.", catatan: "Menerima dan mengarahkan tamu." },
    { nama: "Amiruddin", divisi: "Security", jobdesk: "Menjaga keamanan dan mengatur parkir kendaraan", jabatan: "Petugas Security", lokasiId: "rooftop", timId: "security-parkiran", detail: "Menjaga keamanan area rooftop/parkiran gedung, mengatur posisi parkir kendaraan, dan membantu kelancaran arus keluar-masuk.", catatan: "Pengamanan area rooftop (lantai 4)." },
    { nama: "Sularso", divisi: "Security", jobdesk: "Menjaga keamanan dan mengatur parkir kendaraan", jabatan: "Petugas Security", lokasiId: "rooftop", timId: "security-parkiran", detail: "Menjaga keamanan area rooftop/parkiran gedung, mengatur posisi parkir kendaraan, dan membantu kelancaran arus keluar-masuk.", catatan: "Pengamanan area rooftop (lantai 4)." },
    { nama: "Mr Rizad", divisi: "Sekolah", jobdesk: "Menyambut dan memberi informasi awal wali santri", lokasiId: "rooftop", timId: "tim-sekolah", jabatan: "BK", detail: "Menyambut wali santri di rooftop, mengamati ketertiban area penyambutan, dan mengarahkan tamu sesuai kebutuhan.", catatan: "Menyambut tamu di rooftop (lantai 4)." },
    { nama: "Mr Salim", divisi: "Sekolah", jobdesk: "Menyambut dan memberi informasi awal wali santri", lokasiId: "rooftop", timId: "tim-sekolah", jabatan: "Kepala Sekolah", detail: "Menyambut wali santri di rooftop, memberikan informasi awal, dan mengarahkan ke area penerimaan rapor atau ruang tunggu.", catatan: "Menyambut tamu di rooftop (lantai 4)." },
    { nama: "U Herdi Rodibillah, M.Pd", divisi: "Sekolah", jobdesk: "Menyambut dan memberi informasi awal wali santri", lokasiId: "rooftop", timId: "tim-sekolah", jabatan: "Kurikulum/Wakakur", detail: "Menyambut wali santri di rooftop, membantu menjawab pertanyaan terkait alur acara, dan mengarahkan ke area yang dituju.", catatan: "Menyambut tamu di rooftop (lantai 4)." },
    { nama: "M. Ali Hussen", divisi: "Sekolah", jobdesk: "Melayani administrasi dan registrasi di resepsionis", jabatan: "Sekretaris", lokasiId: "resepsionis", detail: "Menangani administrasi dan registrasi tamu di resepsionis, mencatat kehadiran, serta membantu alur informasi.", catatan: "Administrasi & penerimaan tamu." },
    { nama: "Saeni Ronggo Aji", divisi: "Security", jobdesk: "Mengatur parkir alternatif dan menjaga kendaraan di Villa Quran", jabatan: "Anggota / Petugas", lokasiId: "villa-quran", detail: "Menjaga area parkir Villa Quran, mengatur kendaraan masuk/keluar, dan memastikan area tetap aman.", catatan: "Standby di pos Villa Quran." },
    { nama: "Lalu Elyas", divisi: "Kesehatan", jobdesk: "Mengatur parkir alternatif dan menjaga kendaraan di Villa Quran", jabatan: "Anggota / Petugas", lokasiId: "villa-quran", detail: "Menjaga area parkir Villa Quran, membantu mengatur posisi kendaraan, dan menjaga ketertiban area.", catatan: "Standby di pos Villa Quran." }
  ],

  // Wali kelas / asrama
  WALI_KELAS: [
    { no: 1, waliAsrama: "Ustadz Zidan", waliKelas: "Mr Alwy", kelas: "7A" },
    { no: 2, waliAsrama: "Ustadz Ilyas", waliKelas: "Ust Hafidh", kelas: "7B" },
    { no: 3, waliAsrama: "Ustadz Aris", waliKelas: "Mr Kaffa", kelas: "8" },
    { no: 4, waliAsrama: "Ustadz Zharfan", waliKelas: "Mr Humam", kelas: "9" },
    { no: 5, waliAsrama: "Ustadz Hanif", waliKelas: "Mr Farhan", kelas: "10 RPL A" },
    { no: 6, waliAsrama: "Ustadz Alif", waliKelas: "Mr Anwar", kelas: "10 RPL B" },
    { no: 7, waliAsrama: "Ustadz Majid", waliKelas: "Ust Damar", kelas: "10 TKJ" },
    { no: 8, waliAsrama: "Ustadz Aqil", waliKelas: "Mr Ade", kelas: "11 RPL" },
    { no: 9, waliAsrama: "Ustadz Iffan", waliKelas: "Ust Ghozy", kelas: "11 TKJ" }
  ],

  /**
   * STANDAR JOBDESK PER TITIK PENUGASAN
   * Dipakai oleh index.html dan presentasi.js lewat helper adapter.
   */
  JOBDESK: {
    rooftop: {
      id: "rooftop",
      name: "Rooftop Gedung Sekolah",
      category: "Penyambutan",
      location: "Lantai 4 Gedung Sekolah (pintu utama)",
      description: "Penerimaan dan penyambutan wali santri.",
      objectives: "Seluruh wali santri mendapatkan sambutan dan arahan yang baik sejak tiba di gedung sekolah.",
      tasks: [
        "Menyambut wali santri dengan ramah dan sopan.",
        "Memberikan salam dan ucapan selamat datang.",
        "Memastikan wali santri mendapatkan arahan menuju area resepsionis.",
        "Mengarahkan wali santri menuju ruang atau kelas sesuai kebutuhan.",
        "Membantu memberikan informasi apabila wali santri belum mengetahui lokasi tujuan.",
        "Menjaga ketertiban dan kenyamanan area penyambutan.",
        "Berkoordinasi dengan tim resepsionis apabila terdapat kendala."
      ],
    },
    parkiran: {
      id: "parkiran",
      name: "Security / Parkiran Gedung Sekolah",
      category: "Keamanan & Parkir",
      location: "Area parkir gedung sekolah",
      description: "Pengamanan dan pengaturan parkir kendaraan.",
      objectives: "Parkiran tertib, kendaraan aman, dan tidak terjadi penumpukan di area gedung.",
      tasks: [
        "Menjaga keamanan kendaraan di area parkir sekolah.",
        "Mengarahkan kendaraan menuju posisi parkir yang tersedia.",
        "Mengatur posisi kendaraan agar parkiran tertata dan kapasitas digunakan secara efisien.",
        "Memastikan jalur keluar-masuk kendaraan tidak terhalang.",
        "Menghindari penumpukan kendaraan di pintu masuk dan area parkir.",
        "Mengarahkan kendaraan ke alternatif parkir Villa Quran apabila parkiran sekolah penuh.",
        "Berkoordinasi dengan petugas parkir Villa Quran terkait kapasitas parkir."
      ],
    },
    resepsionis: {
      id: "resepsionis",
      name: "Resepsionis",
      category: "Pelayanan",
      location: "Meja Resepsionis Gedung IDN",
      description: "Registrasi dan pelayanan wali santri.",
      objectives: "Seluruh kedatangan wali santri tercatat dan mendapatkan pelayanan dengan baik.",
      tasks: [
        "Menyambut wali santri yang datang ke meja resepsionis.",
        "Memastikan wali santri mengisi log atau buku tamu kedatangan.",
        "Memastikan data kedatangan tercatat dengan lengkap.",
        "Membagikan konsumsi kepada wali santri yang datang.",
        "Memberikan informasi terkait lokasi kelas dan wali kelas yang dituju.",
        "Mengarahkan wali santri menuju area kelas atau ruang pertemuan.",
        "Membantu menangani pertanyaan atau kebutuhan informasi dari wali santri.",
        "Memastikan meja resepsionis tetap rapi dan perlengkapan registrasi tersedia."
      ],
    },
    konsumsi: {
      id: "konsumsi",
      name: "Tim Konsumsi",
      category: "Logistik",
      location: "Area panitia / dapur konsumsi (Gedung IDN)",
      description: "Distribusi konsumsi seluruh panitia dan petugas.",
      objectives: "Seluruh panitia dan petugas mendapatkan konsumsi sesuai pembagian yang ditentukan.",
      tasks: [
        "Menyiapkan dan memastikan jumlah konsumsi sesuai kebutuhan.",
        "Mendistribusikan konsumsi kepada seluruh panitia di setiap titik penugasan.",
        "Mengantarkan konsumsi kepada wali kelas yang sedang bertugas di dalam kelas.",
        "Memastikan petugas di Rooftop, Resepsionis, Gedung, Perlimaan Gandu, Villa Quran, dan Pertigaan Pak RW mendapatkan konsumsi.",
        "Memastikan tidak ada panitia yang terlewat.",
        "Melakukan pengecekan sisa stok konsumsi.",
        "Berkoordinasi dengan koordinator panitia apabila terdapat kekurangan konsumsi.",
        "Memastikan distribusi tidak mengganggu pelayanan wali santri."
      ],
      catatan: "Resepsionis membagikan konsumsi kepada wali santri. Tim konsumsi bertanggung jawab mendistribusikan konsumsi kepada panitia dan wali kelas yang sedang bertugas. Jangan sampai kedua tugas tersebut tumpang tindih.",
    },
    perlimaan: {
      id: "perlimaan",
      name: "Perlimaan Gandu",
      category: "Pengarahan Jalur",
      location: "Pos Perlimaan Gandu",
      description: "Pengarahan jalur kendaraan wali santri.",
      objectives: "Seluruh wali santri mengikuti jalur kedatangan yang ditentukan.",
      tasks: [
        "Memberikan informasi arah perjalanan kepada wali santri menuju sekolah.",
        "Mengarahkan kendaraan mengikuti jalur yang telah ditentukan melalui Sukuh Cottage.",
        "Mengantisipasi wali santri yang salah mengambil jalur.",
        "Membantu mengurangi kebingungan kendaraan.",
        "Berkoordinasi dengan petugas Pertigaan Pak RW dan petugas parkir sekolah.",
        "Memastikan informasi jalur yang diberikan konsisten dengan arahan panitia."
      ],
      catatan: "Petugas bekerja dari posisi aman dan tidak melakukan pengaturan lalu lintas yang menjadi kewenangan petugas berwenang.",
    },
    villa: {
      id: "villa",
      name: "Villa Quran",
      category: "Parkir Alternatif",
      location: "Area Villa Quran",
      description: "Pengelolaan parkir alternatif.",
      objectives: "Parkiran alternatif dapat digunakan secara tertib, aman, dan tidak mengganggu akses kendaraan lainnya.",
      tasks: [
        "Menyambut kendaraan wali santri yang diarahkan menuju Villa Quran.",
        "Mengarahkan kendaraan menuju area parkir yang tersedia.",
        "Mengatur posisi kendaraan agar parkiran tertata dan efisien.",
        "Memastikan jalur keluar-masuk kendaraan tetap terbuka.",
        "Memantau kapasitas parkir yang masih tersedia.",
        "Menjaga keamanan kendaraan selama kegiatan berlangsung.",
        "Menginformasikan kondisi parkiran kepada petugas security gedung sekolah.",
        "Membantu memberikan informasi arah menuju gedung sekolah."
      ],
      catatan: "Parkiran sekolah memiliki kapasitas terbatas. Villa Quran digunakan sebagai alternatif parkir ketika parkiran sekolah penuh.",
    },
    pertigaan: {
      id: "pertigaan",
      name: "Pertigaan Pak RW",
      category: "Pengarahan Jalur",
      location: "Pos Pertigaan Pak RW",
      description: "Pengarahan jalur menuju sekolah.",
      objectives: "Wali santri dapat menemukan jalur menuju sekolah dengan mudah dan tidak salah arah.",
      tasks: [
        "Memberikan petunjuk arah kepada wali santri menuju IDN Boarding School Solo.",
        "Mengarahkan kendaraan mengikuti jalur kedatangan yang telah ditentukan.",
        "Memberikan informasi apabila wali santri mengambil jalur yang salah.",
        "Memastikan petunjuk arah sesuai rute yang telah ditetapkan panitia.",
        "Berkoordinasi dengan petugas Perlimaan Gandu apabila terdapat perubahan kondisi jalur.",
        "Membantu mengantisipasi kebingungan kendaraan yang baru pertama kali datang."
      ],
      catatan: "Petugas memberikan informasi dari posisi aman dan tidak mengambil alih kewenangan pengaturan lalu lintas jalan umum.",
    },
    koordinasi: {
      id: "koordinasi",
      name: "Koordinasi & Administrasi Panitia",
      category: "Koordinasi",
      location: "Area sekolah (Gedung IDN)",
      description: "Peran koordinasi dan administrasi sesuai jobdesk yang ditetapkan.",
      objectives: "Pembagian tugas dan administrasi acara berjalan sesuai arahan ketua panitia.",
      tasks: [
        "Melaksanakan peran sesuai jobdesk yang ditetapkan.",
        "Berkoordinasi dengan ketua panitia dan tim di lokasi penugasan masing-masing."
      ],
    }
  },


  /**
   * PEMISAHAN TIM DI AREA GEDUNG IDN (1 marker peta yang sama).
   * Dipakai untuk memisahkan Security/Parkiran dan Tim Sekolah di dashboard,
   * tanpa menambah marker peta dan tanpa menduplikasi personel.
   */
  TIM: {
    "security-parkiran": {
      id: "security-parkiran",
      nama: "Security / Parkiran Gedung IDN",
      lokasiId: "rooftop",
      ikon: "🅿️",
      warna: "#2F7FDB",
      fungsi: "Pengamanan dan pengaturan parkir kendaraan wali santri.",
      deskripsi: "Menjaga keamanan dan keteraturan parkir di area gedung sekolah, serta berkoordinasi dengan parkir alternatif Villa Quran.",
      objectives: "Parkiran tertib, kendaraan aman, dan tidak terjadi penumpukan di area gedung.",
      tasks: [
        "Menjaga keamanan kendaraan di area parkir sekolah.",
        "Mengarahkan kendaraan menuju posisi parkir yang tersedia.",
        "Mengatur posisi kendaraan agar parkiran tertata.",
        "Memastikan jalur keluar-masuk kendaraan tidak terhalang.",
        "Menghindari penumpukan kendaraan.",
        "Berkoordinasi dengan petugas Villa Quran apabila parkiran sekolah penuh.",
        "Menginformasikan kondisi parkiran kepada koordinator terkait."
      ],
      catatan: "Berada di area gedung yang sama dengan Tim Sekolah, tetapi fungsi dan tanggung jawabnya berbeda."
    },
    "tim-sekolah": {
      id: "tim-sekolah",
      nama: "Tim Sekolah (Penyambutan)",
      lokasiId: "rooftop",
      ikon: "🏫",
      warna: "#005DC2",
      fungsi: "Penyambutan dan pelayanan awal wali santri oleh perwakilan pihak sekolah.",
      deskripsi: "Menyambut wali santri di area gedung sekolah dan memberikan pelayanan awal sebelum menuju resepsionis atau kelas.",
      objectives: "Wali santri mendapat sambutan, informasi awal, dan arahan yang jelas dari pihak sekolah.",
      personel: [
        { nama: "Mr Salim", jabatan: "Kepala Sekolah" },
        { nama: "Mr Rizad", jabatan: "BK" },
        { nama: "U Herdi Rodibillah, M.Pd", jabatan: "Kurikulum/Wakakur" }
      ],
      tasks: [
        "Menyambut wali santri yang datang ke area gedung sekolah.",
        "Memberikan salam dan ucapan selamat datang.",
        "Memberikan pelayanan dan informasi awal kepada wali santri.",
        "Membantu menjawab pertanyaan umum terkait kegiatan pembagian rapor.",
        "Mengarahkan wali santri menuju resepsionis atau lokasi tujuan.",
        "Membantu menangani kebutuhan wali santri yang memerlukan koordinasi dengan pihak sekolah.",
        "Berkoordinasi dengan resepsionis dan panitia apabila terdapat kendala."
      ],
      catatan: "Jabatan personel mengikuti data sekolah: Kepala Sekolah, BK, Kurikulum/Wakakur."
    }
  },

  /** Alur kedatangan wali santri dan penanganan kondisi lapangan. */
  SOP: {
    flow: [
      { no: 1, lokasi: "Pertigaan Pak RW", title: "Petunjuk arah", desc: "Memberikan petunjuk arah menuju sekolah." },
      { no: 2, lokasi: "Perlimaan Gandu", title: "Pengarahan jalur", desc: "Mengarahkan jalur melalui Sukuh Cottage." },
      { no: 3, lokasi: "Parkiran", title: "Parkir kendaraan", desc: "Kendaraan menuju parkiran sekolah atau Villa Quran." },
      { no: 4, lokasi: "Rooftop Gedung Sekolah", title: "Penyambutan", desc: "Menyambut wali santri di pintu utama lantai 4." },
      { no: 5, lokasi: "Resepsionis", title: "Registrasi & konsumsi", desc: "Pengisian log kedatangan dan pembagian konsumsi wali santri." },
      { no: 6, lokasi: "Ruang Kelas", title: "Menuju wali kelas", desc: "Wali santri menuju wali kelas masing-masing." }
    ],
    handling: [
      { kondisi: "Parkiran sekolah penuh", tindakan: "Security gedung mengarahkan kendaraan ke parkir alternatif Villa Quran dan menginformasikan kapasitas ke petugas Villa Quran." },
      { kondisi: "Villa Quran penuh", tindakan: "Petugas Villa Quran menginformasikan kondisi ke security gedung sekolah untuk arahan penanganan lebih lanjut." },
      { kondisi: "Wali santri salah jalur", tindakan: "Petugas Pertigaan Pak RW / Perlimaan Gandu memberikan informasi jalur yang benar dari posisi aman." },
      { kondisi: "Wali santri tidak mengetahui kelas tujuan", tindakan: "Tim resepsionis memberikan informasi wali kelas dan mengarahkan ke ruang kelas sesuai data." },
      { kondisi: "Konsumsi kurang", tindakan: "Tim konsumsi mengecek sisa stok dan berkoordinasi dengan koordinator panitia." },
      { kondisi: "Kendala operasional / keadaan darurat", tindakan: "Petugas di titik terkait menginformasikan ke ketua panitia untuk penanganan lebih lanjut." }
    ]
  }
};
