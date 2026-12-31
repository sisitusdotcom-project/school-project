const FeatureGuides = {
  items: {
    '#/dashboard': {
      func: 'Ringkasan harian sekolah: jumlah siswa, kehadiran guru & karyawan, keuangan, serta pengumuman penting.',
      from: 'Laporan Seluruh Unit Sekolah',
      to: 'Kepala Sekolah & Pimpinan',
      usage: 'Pantau angka ringkasan dan gunakan tombol pintasan untuk membuka menu harian dengan cepat.'
    },
    '#/dashboard@gtk': {
      func: 'Beranda kerja harian: status presensi hari ini, jadwal mengajar, tugas dinas, serta pengumuman sekolah.',
      from: 'Presensi, Jadwal & Info Sekolah',
      to: 'Guru & Tenaga Kependidikan',
      usage: 'Cek status hadir hari ini, buka jadwal mengajar, atau gunakan kartu pintasan ke menu tugas utama Anda.'
    },
    '#/dashboard@ummi': {
      func: 'Beranda Guru Ummi: status presensi hari ini, daftar kelompok mengaji, jadwal setoran, dan info sekolah.',
      from: 'Presensi & Data Halaqah Ummi',
      to: 'Guru Ummi & Koordinator Ummi',
      usage: 'Cek kehadiran hari ini dan gunakan pintasan ke Jurnal Jilid, Rapor BTQ, Setoran Tahfidz, atau Tasmi\'.'
    },
    '#/attendance': {
      func: 'Presensi datang dan pulang harian menggunakan lokasi HP dan foto selfie di lingkungan sekolah.',
      from: 'Guru & Karyawan di Sekolah',
      to: 'Waka Personalia & Kepala Sekolah',
      usage: 'Aktifkan lokasi HP, ambil foto kamera, lalu tekan Presensi Datang saat tiba atau Presensi Pulang saat usai bertugas. Bila terlambat, isi alasan banding.'
    },
    '#/admin/users': {
      func: 'Mengelola akun login warga sekolah: mendaftarkan akun baru, memperbaiki nama/email, dan reset kata sandi.',
      from: 'Waka Personalia / Tim IT',
      to: 'Seluruh GTK & Orang Tua Siswa',
      usage: 'Cari nama lewat kotak pencarian atau filter peran, klik ikon pensil untuk ubah data atau reset kata sandi.'
    },
    '#/admin/assignments': {
      func: 'Mengatur tugas tambahan guru dan staf (Waka, Wali Kelas, Tim Khusus, Koordinator, Pembina Ekskul) tanpa membuat akun ganda.',
      from: 'Kepala Sekolah & Waka Personalia',
      to: 'Menu Kerja Tiap Pegawai',
      usage: 'Pilih kategori unit, klik Atur Penugasan pada nama pegawai, centang amanahnya, lalu simpan agar menu kerjanya langsung aktif.'
    },
    '#/personnel/data': {
      func: 'Buku induk kepegawaian satu pintu (SSOT): NBM, NUPTK, status pegawai, skala pangkat/golongan, amanah struktural, beban mengajar (JP), dan status keluarga.',
      from: 'Personalia & Pembaruan Profil Pegawai',
      to: 'Arsip Sekolah, Direktori GTK & Dasar Komponen Penggajian Keuangan',
      usage: 'Klik Tambah untuk pegawai baru atau Edit untuk memperbarui pangkat/golongan, amanah struktural, beban mengajar (JP), dan tanggungan keluarga. Perubahan otomatis menjadi acuan Keuangan.'
    },
    '#/admin/attendance': {
      func: 'Memantau kehadiran harian GTK, menyetujui atau menolak alasan keterlambatan, dan melihat rekap disiplin penggajian.',
      from: 'Presensi Harian & Izin GTK',
      to: 'Waka Personalia, Keuangan & Kepala Sekolah',
      usage: 'Buka tab Presensi Harian untuk mengecek foto bukti dan memproses banding (Terima/Tolak), atau tab Rekap untuk melihat persentase hadir.'
    },
    '#/personnel/leaves': {
      func: 'Pengajuan dan persetujuan izin tidak masuk, izin sakit, atau cuti resmi guru dan karyawan.',
      from: 'Guru & Karyawan',
      to: 'Waka Personalia & Rekap Kehadiran',
      usage: 'Klik Tambah untuk mengajukan izin/cuti beserta tanggal dan bukti. Personalia menyetujui atau menolak langsung dari daftar.'
    },
    '#/personnel/evaluations': {
      func: 'Penilaian kinerja guru dan karyawan sesuai rubrik Majelis Dikdasmen & PNF PCM Sedati serta komitmen tahunan.',
      from: 'Kepala Sekolah & Waka Personalia',
      to: 'Pegawai yang Dinilai & Arsip SDM',
      usage: 'Pilih nama pegawai dan isi skor penilaian tiap aspek. Guru/staf dapat memantau rapor kinerjanya di menu Kinerja & KPI.'
    },
    '#/personnel/disciplinary': {
      func: 'Pencatatan pembinaan disiplin dan surat teguran atau surat peringatan (SP) bagi pegawai.',
      from: 'Waka Personalia & Kepala Sekolah',
      to: 'Pegawai Terkait & Arsip Kepegawaian',
      usage: 'Pilih pegawai, tentukan jenis teguran atau SP, tulis catatan pembinaan dan lampirkan surat bila ada.'
    },
    '#/personnel/portfolio': {
      func: 'Pengumpulan dan verifikasi sertifikat pelatihan, diklat, workshop, serta prestasi kerja pegawai.',
      from: 'Guru / Staf Mandiri',
      to: 'Waka Personalia & Arsip SDM',
      usage: 'Pegawai mengunggah bukti sertifikat kegiatan; Personalia memeriksa dan menyetujui berkas yang masuk.'
    },
    '#/finance/welfare': {
      func: 'Pengajuan dan penyaluran santunan sosial GTK (duka cita, sakit rawat inap, kelahiran, dan penghargaan).',
      from: 'Waka Personalia & Pengusul',
      to: 'Pegawai Penerima & Bendahara',
      usage: 'Pilih pegawai dan jenis santunan, lalu proses persetujuan hingga pencairan oleh bagian keuangan.'
    },
    '#/personnel/publications': {
      func: 'Papan pengumuman sekolah untuk edaran resmi, info libur, dan jadwal agenda penting warga sekolah.',
      from: 'Humas & Pimpinan Sekolah',
      to: 'Guru, Karyawan & Orang Tua Siswa',
      usage: 'Klik Tambah Informasi, isi judul, sasaran pembaca, dan pesan pengumuman agar tampil di beranda.'
    },
    '#/personnel/complaints': {
      func: 'Kotak penerimaan saran, pertanyaan, dan aduan dari orang tua siswa maupun masyarakat.',
      from: 'Orang Tua Siswa & Masyarakat',
      to: 'Humas Personalia & Kepala Sekolah',
      usage: 'Buka aduan yang masuk, perbarui status penanganan, dan catat tindak lanjut penyelesaiannya.'
    },
    '#/personnel/partnerships': {
      func: 'Pendataan kerja sama dan nota kesepahaman (MoU) sekolah dengan instansi atau mitra luar.',
      from: 'Tim Humas & Kemitraan',
      to: 'Pimpinan Sekolah & Arsip Humas',
      usage: 'Catat nama instansi mitra, bentuk kerja sama, masa berlaku, dan unggah dokumen MoU.'
    },
    '#/personnel/documents': {
      func: 'Arsip surat menyurat resmi sekolah: surat masuk, surat keluar, SK tugas, dan piagam lembaga.',
      from: 'Tata Usaha & Staf Humas',
      to: 'Pimpinan & Arsip Sekolah',
      usage: 'Pilih kategori surat, masukkan nomor dan perihal dokumen, lalu simpan berkasnya.'
    },
    '#/personnel/events': {
      func: 'Pengelolaan kepanitiaan dan jadwal acara besar sekolah seperti Milad, Wisuda, dan Baitul Arqom.',
      from: 'Panitia Acara & Humas',
      to: 'Seluruh Guru & Karyawan',
      usage: 'Daftarkan nama acara, tanggal pelaksanaan, susunan panitia, dan rincian tugasnya.'
    },
    '#/admin/classes': {
      func: 'Pengaturan rombongan belajar (kelas), wali kelas, daftar mapel tiap kelas, serta kenaikan kelas akhir tahun.',
      from: 'Waka Kurikulum & Admin',
      to: 'Wali Kelas, Guru Mapel & Rapor Siswa',
      usage: 'Atur wali kelas atau klik Mapel untuk memilih mata pelajaran dan guru pengajarnya. Akhir tahun gunakan tombol Kenaikan Kelas.'
    },
    '#/admin/students/:id': {
      func: 'Daftar dan biodata siswa di dalam kelas: NIS, NISN, data orang tua, akun wali murid, dan status aktif.',
      from: 'Kesiswaan, Kurikulum & Profil Siswa',
      to: 'Wali Kelas, E-Rapor & Orang Tua',
      usage: 'Cari nama anak, perbarui biodata atau hubungkan akun orang tua jika belum tersambung.'
    },
    '#/admin/subjects': {
      func: 'Daftar mata pelajaran resmi sekolah, pengelompokannya di rapor, dan urutan tampilannya.',
      from: 'Waka Kurikulum',
      to: 'Semua Kelas & Cetakan Rapor',
      usage: 'Tambah mata pelajaran baru atau ubah urutan tampilnya pada lembar rapor, lalu petakan ke kelas melalui menu Pembagian Rombel.'
    },
    '#/curriculum/cocurricular': {
      func: 'Pengaturan tema, proyek, dan capaian kegiatan kokurikuler (P5) siswa di setiap jenjang.',
      from: 'Waka Kurikulum & Fasilitator Kelas',
      to: 'Wali Kelas & Bagian Kokurikuler Rapor',
      usage: 'Tentukan tema dan deskripsi proyek semester berjalan agar wali kelas dapat menilai capaian kokurikuler siswa.'
    },
    '#/curriculum/schedules': {
      func: 'Penyusunan jadwal pelajaran mingguan seluruh kelas dan pembagian jam mengajar guru.',
      from: 'Tim Kurikulum',
      to: 'Guru Pengajar, Wali Kelas & Piket',
      usage: 'Pilih kelas atau hari untuk mengisi mata pelajaran dan guru pada setiap jam pelajaran.'
    },
    '#/guru/schedules': {
      func: 'Jadwal mengajar pribadi Anda lengkap dengan hari, jam pelajaran, kelas, dan mata pelajaran.',
      from: 'Jadwal Sekolah (Kurikulum)',
      to: 'Guru Pengajar',
      usage: 'Lihat jadwal mengajar mingguan Anda; hubungi bagian Kurikulum jika ada jam yang bertabrakan.'
    },
    '#/curriculum/syllabus': {
      func: 'Pengumpulan dan pemeriksaan perangkat ajar guru (ATP, Modul Ajar, Program Semester) oleh Kurikulum.',
      from: 'Guru Pengampu',
      to: 'Waka Kurikulum & Guru Terkait',
      usage: 'Guru mengunggah tautan atau berkas perangkat ajar; Kurikulum memeriksa lalu memberi status Setuju atau Revisi.'
    },
    '#/curriculum/monitoring': {
      func: 'Pemantauan pelaksanaan belajar mengajar harian dan pencatatan guru pengganti bila ada kelas kosong.',
      from: 'Guru Piket & Tim Kurikulum',
      to: 'Waka Kurikulum & Kepala Sekolah',
      usage: 'Catat keterlaksanaan jam belajar per kelas dan isikan nama guru pengganti bila pengajar utama berhalangan.'
    },
    '#/curriculum/questions': {
      func: 'Bank soal sekolah untuk pengumpulan kisi-kisi, naskah soal STS/SAS/SAT, dan pedoman jawaban.',
      from: 'Guru Pembuat Soal',
      to: 'Tim Kurikulum & Panitia Ujian',
      usage: 'Unggah kisi-kisi dan naskah soal sesuai kelas dan mata pelajaran sebelum pekan ujian dimulai.'
    },
    '#/curriculum/journals': {
      func: 'Catatan harian mengajar guru: ringkasan materi yang diajarkan dan kondisi kelas tiap pertemuan.',
      from: 'Guru Pengajar',
      to: 'Waka Kurikulum & Kepala Sekolah',
      usage: 'Isi topik materi yang baru diajarkan serta catatan kehadiran atau keaktifan siswa setelah selesai mengajar.'
    },
    '#/curriculum/supervision': {
      func: 'Penilaian supervisi kelas oleh Kepala Sekolah dan Kurikulum untuk pendampingan mutu mengajar guru.',
      from: 'Kepala Sekolah & Waka Kurikulum',
      to: 'Guru yang Disupervisi',
      usage: 'Isi catatan hasil kunjungan kelas dan berikan saran perbaikan agar guru bisa menindaklanjutinya.'
    },
    '#/curriculum/grades': {
      func: 'Rekap nilai mata pelajaran seluruh kelas untuk memantau ketuntasan belajar siswa sebelum rapor dicetak.',
      from: 'Input Nilai Guru Mapel & Wali Kelas',
      to: 'Waka Kurikulum & Kepala Sekolah',
      usage: 'Pilih kelas dan mata pelajaran untuk melihat nilai harian, STS, SAS/SAT, dan ketuntasan tiap siswa.'
    },
    '#/leger': {
      func: 'Buku Leger Rapor: tabel rekap lengkap seluruh nilai mata pelajaran, BTQ, ekskul, karakter, dan absensi per kelas.',
      from: 'Nilai Mapel, BTQ Ummi, Ekskul & Wali Kelas',
      to: 'Wali Kelas, Kurikulum & Kepala Sekolah',
      usage: 'Pilih kelas dan semester untuk mengecek kelengkapan nilai seluruh anak, ekspor Excel, atau cetak buku leger resmi.'
    },
    '#/curriculum/evaluations': {
      func: 'Pengaturan kebijakan penilaian sekolah, tahun ajaran aktif, semester aktif, dan bobot hitung rapor.',
      from: 'Waka Kurikulum & Kepala Sekolah',
      to: 'Seluruh Guru & Perhitungan Rapor',
      usage: 'Tetapkan tahun ajaran, semester berjalan, serta bobot nilai harian, STS, dan SAS/SAT.'
    },
    '#/student-affairs/ppdb': {
      func: 'Pendaftaran siswa baru (SPMB): memeriksa formulir pendaftar masuk, kelengkapan berkas, dan status penerimaan.',
      from: 'Calon Wali Murid (Formulir Pendaftaran)',
      to: 'Panitia SPMB & Bagian Keuangan',
      usage: 'Cek berkas dan bukti biaya pendaftar baru, ubah status ke Diterima bila lolos, lalu aktifkan siswa saat masuk kelas.'
    },
    '#/student-affairs/mpls': {
      func: 'Pengelolaan kegiatan MPLS siswa baru: pembagian gugus, guru pendamping, dan catatan adaptasi anak.',
      from: 'Panitia MPLS Kesiswaan',
      to: 'Guru Pendamping & Siswa Baru',
      usage: 'Masukkan siswa baru ke gugus kegiatan, tentukan guru pendamping, dan pantau kehadirannya.'
    },
    '#/student-affairs/rules': {
      func: 'Pencatatan pelanggaran tata tertib siswa, poin pembinaan, dan penanganan laporan Tim Pencegahan Kekerasan (TPPK).',
      from: 'Guru Piket, Wali Kelas & Tim TPPK',
      to: 'Kesiswaan, Orang Tua & Pembinaan Siswa',
      usage: 'Catat kejadian beserta kronologi dan tindak lanjut pembinaannya agar terpantau bersama wali kelas.'
    },
    '#/student-affairs/leaves': {
      func: 'Pemeriksaan dan persetujuan izin atau surat sakit siswa yang dikirim oleh orang tua.',
      from: 'Orang Tua / Wali Murid',
      to: 'Wali Kelas, Guru Piket & Absensi Kelas',
      usage: 'Periksa tanggal dan foto surat dokter/izin dari wali murid, lalu klik Setujui agar otomatis masuk ke absensi kelas.'
    },
    '#/student-affairs/leaves@ortu': {
      func: 'Mengirim permohonan izin tidak masuk atau surat sakit anak langsung ke wali kelas tanpa perlu titip surat kertas.',
      from: 'Orang Tua / Wali Murid',
      to: 'Wali Kelas & Guru Piket',
      usage: 'Klik Tambah, pilih nama ananda, tentukan tanggal dan alasan (Sakit/Izin), unggah foto surat jika ada, lalu kirim.'
    },
    '#/student-affairs/attendance': {
      func: 'Pantauan kehadiran siswa seluruh kelas hari ini maupun rekap bulanan tingkat sekolah.',
      from: 'Absensi Harian Wali Kelas',
      to: 'Waka Kesiswaan & Kepala Sekolah',
      usage: 'Pilih tanggal atau kelas untuk melihat daftar siswa yang sakit, izin, atau tanpa keterangan.'
    },
    '#/student-affairs/achievements': {
      func: 'Pendataan prestasi dan kejuaraan siswa dari tingkat sekolah hingga nasional.',
      from: 'Pembina Lomba, Wali Kelas & Kesiswaan',
      to: 'Arsip Sekolah & Lembar Rapor Siswa',
      usage: 'Catat nama siswa, nama kejuaraan, peringkat juara, dan unggah piagam agar otomatis bisa disisipkan ke rapor.'
    },
    '#/student-affairs/scholarships': {
      func: 'Seleksi dan penetapan siswa penerima beasiswa sekolah (Yatim, Dhuafa, PIP, atau Prestasi).',
      from: 'Wali Kelas & Tim Kesiswaan',
      to: 'Bagian Keuangan & Siswa Penerima',
      usage: 'Tinjau usulan siswa dan ubah statusnya menjadi Disetujui agar bagian keuangan dapat menyalurkan bantuannya.'
    },
    '#/student-affairs/alumni': {
      func: 'Pendataan siswa lulusan kelas 6 beserta sekolah lanjutan (SMP/MTs/Pesantren) yang dituju.',
      from: 'Tim Kesiswaan & Wali Kelas 6',
      to: 'Arsip Alumni Sekolah',
      usage: 'Lengkapi data tahun lulus dan nama sekolah lanjutan siswa kelas 6 atau klik Tambah untuk mencatat alumni.'
    },
    '#/admin/characters': {
      func: 'Daftar indikator sikap dan akhlak siswa (ibadah, jujur, disiplin, santun) untuk bahan observasi wali kelas.',
      from: 'Waka Kesiswaan',
      to: 'Wali Kelas & Rapor Karakter',
      usage: 'Tambah atau rapikan butir sikap yang perlu dinilai wali kelas pada siswa.'
    },
    '#/admin/extracurriculars': {
      func: 'Daftar cabang ekstrakurikuler resmi sekolah lengkap dengan jadwal latihan dan nama guru pembinanya.',
      from: 'Waka Kesiswaan & Personalia',
      to: 'Pembina Ekskul, Wali Kelas & Siswa',
      usage: 'Daftarkan cabang ekskul, tentukan pembina, dan kelola daftar siswa peserta di tiap ekstrakurikuler.'
    },
    '#/finance/rkas': {
      func: 'Penyusunan Rencana Kegiatan dan Anggaran Sekolah (RKAS) serta pemantauan realisasi belanja tiap pos.',
      from: 'Waka Keuangan & Pimpinan Unit',
      to: 'Kepala Sekolah, Yayasan & Bendahara',
      usage: 'Masukkan pagu anggaran per program kerja; sisa anggaran otomatis berkurang setiap ada transaksi pengeluaran.'
    },
    '#/finance/transactions': {
      func: 'Pencatatan uang masuk dan uang keluar harian sekolah lengkap dengan pos anggaran dan nota bukti.',
      from: 'Bendahara Sekolah',
      to: 'Buku Kas Umum & Laporan Keuangan',
      usage: 'Klik Tambah Transaksi, pilih Pemasukan atau Pengeluaran, isi nominal serta keterangan, lalu simpan.'
    },
    '#/finance/cashbook': {
      func: 'Buku Kas Umum (BKU) bulanan yang menghitung saldo awal, pemasukan, pengeluaran, dan saldo akhir otomatis.',
      from: 'Catatan Transaksi Harian',
      to: 'Kepala Sekolah, Bendahara & Pengawas',
      usage: 'Pilih bulan yang ingin diperiksa untuk mencocokkan saldo kas tunai dan rekening bank, lalu cetak bila diperlukan.'
    },
    '#/finance/bos': {
      func: 'Pembukuan khusus penerimaan dan belanja dana BOS beserta kelengkapan nota pertanggungjawabannya.',
      from: 'Bendahara BOS',
      to: 'Kepala Sekolah & Tim BOS',
      usage: 'Catat belanja komponen BOS sesuai petunjuk teknis dan unggah foto nota belanjanya.'
    },
    '#/finance/scholarships': {
      func: 'Penyaluran dana beasiswa atau potongan SPP bagi siswa yang sudah disetujui oleh Kesiswaan.',
      from: 'Daftar Penerima Disetujui Kesiswaan',
      to: 'Tagihan SPP Siswa & Buku Kas',
      usage: 'Pilih siswa penerima beasiswa yang disetujui, tentukan nominal bantuan atau potongan SPP, lalu simpan.'
    },
    '#/finance/student-bills': {
      func: 'Pemantauan tagihan dan riwayat pembayaran SPP siswa tiap bulan.',
      from: 'Bendahara / Kasir SPP',
      to: 'Orang Tua Siswa & Bagian Keuangan',
      usage: 'Cek status Lunas atau Belum Lunas per siswa, catat pembayaran masuk, atau lihat bukti kwitansi.'
    },
    '#/finance/salaries': {
      func: 'Menghitung gaji bulanan GTK & Guru Ummi, honor Ko-Ekskul/Pengganti, dan pembukuan ke Arus Kas berdasarkan data kepegawaian Personalia + tarif Keuangan.',
      from: 'Data Kepegawaian Personalia, Presensi Cutoff, & Konfigurasi Tarif',
      to: 'Slip Gaji Pribadi GTK, Rekap Transfer & Buku Kas (BKU)',
      usage: 'Data golongan, struktural, JP & keluarga otomatis berasal dari Personalia. Keuangan cukup mengatur tabel tarif/konversi skala, BPJS, rekening & angsuran, lalu Finalisasi.'
    },
    '#/finance/proposals': {
      func: 'Pengajuan dan persetujuan dana kegiatan dari panitia atau unit kerja sekolah.',
      from: 'Panitia Kegiatan / Unit Kerja',
      to: 'Waka Keuangan & Kepala Sekolah',
      usage: 'Ajukan rincian biaya kegiatan dan lampirannya; bagian keuangan meninjau lalu memberi status Setuju atau Revisi.'
    },
    '#/finance/archives': {
      func: 'Penyimpanan foto nota kontan, kwitansi belanja, bukti transfer, dan arsip dokumen keuangan.',
      from: 'Staf Administrasi Keuangan',
      to: 'Auditor Internal & Pimpinan',
      usage: 'Unggah foto bukti belanja agar setiap catatan pengeluaran memiliki arsip fisik yang mudah dicari.'
    },
    '#/finance/reports': {
      func: 'Laporan Pertanggungjawaban (LPJ) keuangan periodik untuk rapat sekolah dan yayasan.',
      from: 'Waka Keuangan',
      to: 'Kepala Sekolah, Komite & Yayasan',
      usage: 'Pilih periode laporan untuk melihat rangkuman pemasukan vs belanja dan mencetak dokumen LPJ.'
    },
    '#/finance/transparency': {
      func: 'Ringkasan penerimaan dan penggunaan dana sekolah (BOS, Komite, Infaq) secara terbuka bagi wali murid.',
      from: 'Bendahara Sekolah',
      to: 'Orang Tua Siswa, Komite & Publik',
      usage: 'Pilih periode semester untuk menampilkan ringkasan realisasi dana sekolah secara transparan.'
    },
    '#/guru/student-attendance': {
      func: 'Absensi kehadiran siswa di kelas setiap pagi (Hadir, Sakit, Izin, atau Alpa).',
      from: 'Wali Kelas',
      to: 'Orang Tua, Kesiswaan & Rapor Siswa',
      usage: 'Pilih tanggal dan kelas Anda, ubah status siswa yang tidak masuk menjadi S/I/A, lalu klik Simpan Absensi.'
    },
    '#/guru/classes': {
      func: 'Pusat kerja kelas untuk mengisi nilai mata pelajaran, menilai sikap karakter, catatan wali kelas, dan mencetak rapor.',
      from: 'Guru Mapel & Wali Kelas',
      to: 'Orang Tua Siswa & Kepala Sekolah',
      usage: 'Pada kartu kelas Anda, pilih tombol Nilai Mapel, Karakter, Catatan Rapor, atau Cetak Rapor sesuai tugas Anda.'
    },
    '#/guru/academic': {
      func: 'Pengisian nilai harian, STS, SAS/SAT, dan deskripsi capaian mata pelajaran siswa.',
      from: 'Guru Pengampu Mata Pelajaran',
      to: 'Wali Kelas, Leger & E-Rapor',
      usage: 'Pilih kelas dan mata pelajaran yang Anda ajar, isi nilai siswa lalu simpan. Wali kelas dapat meninjau hasilnya.'
    },
    '#/guru/additional': {
      func: 'Pengisian catatan perkembangan siswa oleh wali kelas dan penyisipan data prestasi untuk lembar rapor.',
      from: 'Wali Kelas & Data Prestasi Kesiswaan',
      to: 'Cetakan Rapor Resmi Siswa',
      usage: 'Pilih siswa binaan Anda, tulis catatan motivasi rapor, lalu klik Sisipkan Prestasi bila anak memiliki piagam lomba.'
    },
    '#/guru/assess/:id': {
      func: 'Lembar penilaian sikap dan karakter siswa di kelas binaan.',
      from: 'Wali Kelas',
      to: 'E-Rapor Karakter Siswa',
      usage: 'Pilih predikat tiap butir sikap sesuai pengamatan harian siswa lalu simpan.'
    },
    '#/guru/kpi': {
      func: 'Memantau skor kedisiplinan dan kinerja pribadi secara langsung (kehadiran, ketepatan waktu, pembinaan).',
      from: 'Presensi Harian & Penilaian Personalia',
      to: 'Pegawai Terkait & Personalia',
      usage: 'Pilih periode tahun ajaran atau lihat ringkasan skor real-time untuk menjaga kedisiplinan tetap di Grade A.'
    },
    '#/guru/portfolio': {
      func: 'Menyimpan portofolio pribadi guru: ijazah, sertifikat diklat, workshop, dan karya pembelajaran.',
      from: 'Guru Mandiri',
      to: 'Arsip SDM & Waka Personalia',
      usage: 'Klik Tambah untuk mengunggah sertifikat pelatihan atau piagam kompetensi Anda.'
    },
    '#/gtk/salary-slip': {
      func: 'Melihat dan mencetak slip gaji bulanan pribadi lengkap dengan rincian gaji pokok, kehadiran, ekskul, BPJS, UIG, dan angsuran.',
      from: 'Bagian Keuangan, Profil Gaji & Rekap Presensi',
      to: 'Guru & Karyawan Terkait',
      usage: 'Pilih periode bulan yang ingin dilihat, periksa rincian penghasilan serta potongan Anda, lalu klik Cetak Slip Gaji bila diperlukan.'
    },
    '#/gtk/official-travel': {
      func: 'Pengajuan surat tugas luar sekolah/perjalanan dinas beserta foto kegiatan untuk pencatatan hadir dan vakasi.',
      from: 'Pegawai yang Bertugas',
      to: 'Humas Personalia & Bagian Keuangan',
      usage: 'Klik Tambah, isi nama acara, lokasi, jam berangkat-pulang, serta unggah surat tugas dan foto kegiatan.'
    },
    '#/humas/official-travel': {
      func: 'Pemeriksaan laporan perjalanan dinas pegawai, kelengkapan foto/surat tugas, dan penetapan nominal vakasi.',
      from: 'Pegawai yang Bertugas Dinas',
      to: 'Bagian Keuangan & Rekap Kehadiran',
      usage: 'Periksa surat tugas dan foto lokasi kegiatan, ubah status menjadi Disetujui, lalu isikan nominal vakasi bila ada.'
    },
    '#/guru/ummi/koord/mapping': {
      func: 'Mengelompokkan santri ke rombel mengaji Ummi berdasarkan jilid, menetapkan guru pengampu & ruang belajar, serta mendeteksi santri yang belum masuk rombel.',
      from: 'Koordinator Ummi & Data Siswa Aktif',
      to: 'Guru Ummi & Daftar Santri',
      usage: 'Jika ada santri di panel Belum Masuk Rombel, langsung pilih rombel guru lalu klik Masukkan. Untuk mengatur rombel penuh atau memindahkan antarkelompok, klik Petakan Santri pada baris rombel.'
    },
    '#/guru/ummi/classes': {
      func: 'Daftar kelompok mengaji Ummi yang Anda ajar beserta tombol cepat ubah tempat belajar dan koreksi jilid.',
      from: 'Koordinator Ummi & Guru Ummi',
      to: 'Jurnal Harian & Rapor BTQ',
      usage: 'Buka kelompok halaqah Anda; Anda juga bisa mengganti tempat belajar sendiri atau klik ikon pensil untuk koreksi jilid santri yang kurang tepat.'
    },
    '#/guru/ummi/progress': {
      func: 'Mencatat jurnal mengaji harian santri (jilid, halaman, nilai harian, catatan bacaan) atau mengajukan tes naik jilid.',
      from: 'Guru Ummi Halaqah',
      to: 'Koordinator Ummi, Rapor BTQ & Orang Tua',
      usage: 'Pilih tanggal dan kelompok, isi halaman serta skor harian santri lalu simpan. Klik ikon pensil bila jilid santri perlu dikoreksi, atau Ajukan Tes saat siap naik jilid.'
    },
    '#/guru/ummi/rapor': {
      func: 'Pengisian nilai rapor BTQ Ummi (PH, STS, SAS/SAT) dan capaian kompetensi mengaji setiap semester.',
      from: 'Jurnal Harian Ummi & Guru Pengampu',
      to: 'Wali Kelas, Leger & Rapor Resmi',
      usage: 'Pilih kelompok Ummi Anda, klik Tarik Rata-rata Jurnal ke PH bila ingin otomatis dari jurnal, lengkapi STS dan SAS/SAT, lalu simpan.'
    },
    '#/guru/ummi/tahfidz': {
      func: 'Mencatat setoran hafalan Al-Qur\'an harian santri (surah, ayat, kelancaran) dan persiapan tasmi\'.',
      from: 'Guru Pembimbing Tahfidz / Ummi',
      to: 'Koordinator Ummi & Orang Tua',
      usage: 'Pilih santri, catat jenis setoran (Ziyadah/Muraja\'ah/Persiapan Tasmi\'), nama surah dan ayatnya, lalu simpan.'
    },
    '#/guru/ummi/tasmi': {
      func: 'Penilaian ujian hafalan sekali duduk (Tasmi\') oleh guru penguji yang ditugaskan.',
      from: 'Guru Penguji Tasmi\'',
      to: 'Koordinator Ummi & Catatan Rapor Tahfidz',
      usage: 'Pilih jadwal santri yang diuji, masukkan nilai kelancaran, tajwid, dan fashohah lalu simpan hasil ujian.'
    },
    '#/guru/ummi/koord/exams': {
      func: 'Meninjau usulan santri naik jilid dari guru halaqah, menjadwalkan tanggal munaqosyah, dan menetapkan kelulusannya.',
      from: 'Pengajuan Guru Ummi Halaqah',
      to: 'Guru Penguji, Guru Ummi & Jilid Santri',
      usage: 'Lihat daftar pengajuan naik jilid, jadwalkan penguji dan tanggalnya, lalu input nilai hasil ujian hingga santri otomatis naik jilid.'
    },
    '#/guru/ummi/koord/tasmi': {
      func: 'Menjadwalkan sidang Tasmi\' Al-Qur\'an (1/4 juz, 1/2 juz, 1 juz, 3 juz) serta menunjuk ustadz/ustadzah penyimaknya.',
      from: 'Koordinator Ummi / Tahfidz',
      to: 'Guru Penguji & Santri Peserta',
      usage: 'Buat jadwal ujian tasmi\', pilih santri, target juz, tanggal, dan guru pengujinya.'
    },
    '#/guru/ekstra/dashboard': {
      func: 'Dasbor ringkasan cabang ekstrakurikuler yang Anda bina beserta jumlah peserta resmi dan pertemuan terlaksana.',
      from: 'Data Master Ekstrakurikuler Kesiswaan',
      to: 'Pembina Ekstrakurikuler & Guru Rangkap',
      usage: 'Pantau ringkasan binaan ekskul dan akses cepat presensi pertemuan maupun input nilai rapor ekskul tanpa mengganggu menu peran utama Anda.'
    },
    '#/guru/ekstra/syllabus': {
      func: 'Menyusun rencana materi latihan mingguan ekstrakurikuler selama satu semester.',
      from: 'Pembina Ekstrakurikuler',
      to: 'Waka Kesiswaan & Kegiatan Ekskul',
      usage: 'Isi daftar materi latihan tiap pertemuan dan target keterampilan siswa.'
    },
    '#/guru/ekstra/attendance': {
      func: 'Mencatat kehadiran siswa peserta ekstrakurikuler serta pembina/pendamping/pengganti pada setiap pertemuan latihan.',
      from: 'Pembina / Pengganti Ekstrakurikuler',
      to: 'Waka Kesiswaan, Orang Tua & Honor Ko-Ekskul Keuangan',
      usage: 'Pilih cabang ekskul, pembina/pengganti yang hadir, dan tanggal latihan, lalu tandai kehadiran siswa dan simpan.'
    },
    '#/guru/extracurriculars': {
      func: 'Memberikan predikat nilai dan catatan kemampuan siswa untuk dicetak di rapor ekstrakurikuler.',
      from: 'Pembina Ekstrakurikuler',
      to: 'Wali Kelas & Rapor Siswa',
      usage: 'Pilih ekstrakurikuler yang Anda bina, beri predikat (A/B/C/D) dan deskripsi singkat tiap siswa, lalu simpan.'
    },
    '#/guru/ekstra/talents': {
      func: 'Mencatat siswa yang berbakat menonjol di ekstrakurikuler untuk pembinaan dan persiapan lomba.',
      from: 'Pembina Ekstrakurikuler',
      to: 'Waka Kesiswaan & Pembina Lomba',
      usage: 'Tambahkan nama siswa berpotensi unggul beserta bidang keahliannya agar mudah dipanggil saat ada kejuaraan.'
    },
    '#/guru/english/classes': {
      func: 'Mengelola kelompok belajar English Lab sesuai tingkat kemampuan berbicara siswa.',
      from: 'Tim English Lab',
      to: 'Guru Pengajar & Siswa',
      usage: 'Pilih kelompok kelas English Lab untuk melihat daftar siswa dan jadwal praktiknya.'
    },
    '#/guru/english/progress': {
      func: 'Mencatat kemajuan kemampuan berbicara bahasa Inggris siswa (kosakata, pelafalan, kelancaran).',
      from: 'Guru Pengampu English Lab',
      to: 'Koordinator Bahasa & Orang Tua',
      usage: 'Pilih siswa dan topik dialog hari ini, isi skor tiap aspek speaking, lalu simpan.'
    },
    '#/facilities': {
      func: 'Ringkasan kondisi fasilitas dan barang sekolah: jumlah aset baik, barang perlu perbaikan, dan pinjaman ruang/alat.',
      from: 'Staf Sarpras & Laporan Kerusakan',
      to: 'Waka Sarpras & Kepala Sekolah',
      usage: 'Pantau jumlah aset rusak atau jadwal perbaikan yang perlu segera ditangani.'
    },
    '#/facilities/inventory': {
      func: 'Daftar barang inventaris sekolah lengkap dengan kode barang, lokasi ruangan, jumlah, dan kondisinya.',
      from: 'Tim Sarpras',
      to: 'Arsip Aset Sekolah & Pimpinan',
      usage: 'Catat barang baru atau perbarui kondisi barang yang ada agar inventaris ruangan selalu akurat.'
    },
    '#/facilities/electronics': {
      func: 'Daftar khusus perangkat elektronik sekolah (AC, proyektor, printer, komputer, audio) beserta jadwal servisnya.',
      from: 'Staf Sarpras & Tim IT',
      to: 'Waka Sarpras & Pengguna Ruangan',
      usage: 'Catat nomor seri perangkat dan jadwal perawatan rutin agar alat tetap terawat.'
    },
    '#/facilities/dapodik': {
      func: 'Data ruang dan bangunan sekolah sesuai ukuran fisik untuk kebutuhan pelaporan Dapodik.',
      from: 'Tim Sarpras & Operator',
      to: 'Operator Dapodik Sekolah',
      usage: 'Perbarui ukuran panjang, lebar, daya tampung, dan kondisi tiap ruang kelas atau fasilitas.'
    },
    '#/facilities/maintenance': {
      func: 'Catatan laporan kerusakan dan pemeliharaan gedung, sanitasi, listrik, atau AC.',
      from: 'Pelapor / Teknisi Sarpras',
      to: 'Waka Sarpras & Pengguna Fasilitas',
      usage: 'Catat bagian yang perlu diperbaiki, tugaskan teknisi, dan ubah status menjadi Selesai bila sudah beres.'
    },
    '#/facilities/loans': {
      func: 'Peminjaman ruang dan peralatan sekolah (aula, proyektor, pengeras suara, kamera) agar jadwal pemakaian tertib.',
      from: 'Guru / Panitia Peminjam',
      to: 'Bagian Sarpras',
      usage: 'Ajukan nama barang dan tanggal pemakaian; petugas Sarpras menyetujui jika alat tersedia.'
    },
    '#/facilities/planning': {
      func: 'Usulan pengadaan sarana dan prasarana baru berdasarkan kebutuhan kelas atau unit kerja.',
      from: 'Unit Kerja & Tim Sarpras',
      to: 'Waka Sarpras, Keuangan & Kepala Sekolah',
      usage: 'Ajukan nama barang yang dibutuhkan, perkiraan harga, dan tingkat urgensinya.'
    },
    '#/facilities/rkas': {
      func: 'Daftar rencana belanja sarana prasarana yang diajukan masuk ke anggaran sekolah (RKAS).',
      from: 'Waka Sarpras',
      to: 'Waka Keuangan & Bendahara',
      usage: 'Pastikan rincian jumlah dan harga perkiraan pengadaan sudah sesuai sebelum diteruskan ke RKAS Keuangan.'
    },
    '#/facilities/safety': {
      func: 'Pemeriksaan rutin keamanan gedung dan lingkungan (APAR, instalasi listrik, pagar, CCTV, dan sanitasi).',
      from: 'Petugas Keamanan & Sarpras',
      to: 'Waka Sarpras & Kepala Sekolah',
      usage: 'Isi checklist pemeriksaan berkala tiap zona gedung dan segera laporkan jika ada temuan berbahaya.'
    },
    '#/facilities/disposal': {
      func: 'Berita acara penghapusan barang inventaris yang sudah rusak berat atau tidak layak pakai.',
      from: 'Waka Sarpras',
      to: 'Kepala Sekolah & Yayasan',
      usage: 'Pilih aset yang rusak permanen, tulis alasannya, lalu simpan berita acara penghapusan.'
    },
    '#/kepsek/reports': {
      func: 'Pantauan laporan seluruh kelas: perkembangan nilai rapor, absensi siswa, dan catatan wali kelas.',
      from: 'Wali Kelas & Tim Kurikulum',
      to: 'Kepala Sekolah',
      usage: 'Pilih kelas untuk melihat progres pengisian rapor atau meninjau kehadiran siswa di tiap rombel.'
    },
    '#/curriculum': {
      func: 'Ringkasan kegiatan akademik sekolah: kelengkapan perangkat ajar, jadwal kelas, dan kemajuan nilai rapor.',
      from: 'Guru, Piket & Staf Kurikulum',
      to: 'Waka Kurikulum & Kepala Sekolah',
      usage: 'Pantau perangkat ajar yang menunggu pemeriksaan dan progres nilai rapor seluruh jenjang.'
    },
    '#/student-affairs': {
      func: 'Ringkasan kesiswaan: daftar izin siswa hari ini, pendaftar murid baru, catatan disiplin, dan prestasi lomba.',
      from: 'Wali Kelas, Guru Piket & Panitia SPMB',
      to: 'Waka Kesiswaan & Kepala Sekolah',
      usage: 'Cek jumlah pendaftar baru, permohonan izin yang perlu disetujui, serta rekap pembinaan siswa.'
    },
    '#/finance': {
      func: 'Ringkasan kondisi keuangan sekolah: saldo kas terkini, serapan anggaran RKAS, dan tagihan SPP.',
      from: 'Bendahara & Kasir SPP',
      to: 'Waka Keuangan & Kepala Sekolah',
      usage: 'Pantau kas masuk-keluar terbaru dan buka menu pengajuan dana yang menunggu persetujuan.'
    },
    '#/personnel': {
      func: 'Pusat pengaturan kepegawaian: jumlah pegawai hadir hari ini, jadwal jam kerja GTK & Ummi, hari libur/pengecualian, titik lokasi presensi, dan tanggal cutoff.',
      from: 'Presensi Harian & Pengaturan Personalia',
      to: 'Waka Personalia & Kepala Sekolah',
      usage: 'Atur jam kerja mingguan (hanya berlaku mulai hari ini), tambah Kalender Pengecualian untuk libur/pekan ujian/pembinaan, atau ubah radius lokasi & tanggal cutoff.'
    },
    '#/prasd/dashboard': {
      func: 'Beranda calon siswa baru (Pra SD): pengumuman sekolah, jadwal observasi, dan panduan persiapan masuk kelas 1.',
      from: 'Panitia SPMB & Kesiswaan',
      to: 'Orang Tua Calon Siswa Baru',
      usage: 'Pantau jadwal observasi dan pengumuman terbaru dari panitia penerimaan siswa baru.'
    },
    '#/prasd/report-card': {
      func: 'Contoh tampilan rapor digital resmi sekolah yang kelak digunakan saat ananda sudah aktif belajar.',
      from: 'Wali Kelas & Guru',
      to: 'Orang Tua Calon Siswa Baru',
      usage: 'Lihat format penilaian rapor akademik, BTQ Ummi, karakter, dan ekstrakurikuler yang diterapkan sekolah.'
    },
    '#/prasd/leaves': {
      func: 'Pengenalan layanan izin atau surat sakit anak secara online yang aktif digunakan saat sudah mulai masuk kelas.',
      from: 'Orang Tua / Wali Murid',
      to: 'Wali Kelas & Guru Piket',
      usage: 'Pelajari cara mengisi formulir izin online; fitur ini siap dipakai begitu ananda resmi masuk tahun ajaran baru.'
    },
    '#/prasd/bills': {
      func: 'Melihat rincian biaya pendaftaran SPMB, daftar ulang, dan status pembayarannya.',
      from: 'Bagian Keuangan & Panitia SPMB',
      to: 'Orang Tua Calon Siswa Baru',
      usage: 'Cek status pembayaran administrasi pendaftaran dan riwayat bukti lunasnya.'
    },
    '#/ortu/dashboard': {
      func: 'Beranda orang tua: lihat kehadiran ananda hari ini, kemajuan mengaji Ummi/Tahfidz, catatan guru, dan pengumuman sekolah.',
      from: 'Wali Kelas, Guru Ummi & Sekolah',
      to: 'Orang Tua / Wali Murid',
      usage: 'Pantau ringkasan kehadiran dan mengaji ananda hari ini, atau gunakan menu Izin & Tagihan SPP.'
    },
    '#/parent/report-card': {
      func: 'Melihat dan mencetak rapor digital resmi ananda per semester langsung dari HP atau komputer.',
      from: 'Wali Kelas & Guru Pengampu',
      to: 'Orang Tua / Wali Murid',
      usage: 'Pilih semester yang tersedia lalu tinjau nilai pelajaran, BTQ Ummi, sikap, dan catatan wali kelas.'
    },
    '#/komite/activities': {
      func: 'Agenda kegiatan bersama Komite Sekolah dan Paguyuban Kelas (Parenting, Class Meeting, Bakti Sosial).',
      from: 'Pengurus Komite & Paguyuban Kelas',
      to: 'Orang Tua Siswa & Pimpinan Sekolah',
      usage: 'Catat rencana agenda kegiatan, jadwal pelaksanaan, dan dokumentasi foto setelah acara selesai.'
    },
    '#/komite/finance-komite': {
      func: 'Pembukuan kas mandiri Komite Sekolah terpisah dari dana operasional resmi sekolah.',
      from: 'Bendahara Komite',
      to: 'Pengurus Komite & Orang Tua Siswa',
      usage: 'Catat setiap pemasukan dan penyaluran dana program komite secara terbuka dan rapi.'
    },
    '#/komite/finance-paguyuban': {
      func: 'Buku kas internal paguyuban tiap kelas agar keluar-masuk iuran orang tua transparan bagi sesama wali murid.',
      from: 'Bendahara Paguyuban Kelas',
      to: 'Wali Murid Kelas Terkait',
      usage: 'Pilih kelas, catat iuran dan pengeluaran kegiatan kelas, lalu lampirkan nota buktinya.'
    },
    '#/tendik/performance': {
      func: 'Catatan harian dan bulanan pelaksanaan tugas tenaga kependidikan (TU, kebersihan, keamanan, layanan).',
      from: 'Tenaga Kependidikan',
      to: 'Waka Personalia & Kepala Sekolah',
      usage: 'Catat pekerjaan harian atau layanan yang sudah diselesaikan sebagai rekam kinerja berkala.'
    },
    '#/tendik/portfolio': {
      func: 'Penyimpanan sertifikat pelatihan, diklat, piagam penghargaan, atau SK tugas tenaga kependidikan.',
      from: 'Tenaga Kependidikan',
      to: 'Arsip Kepegawaian & Personalia',
      usage: 'Unggah berkas sertifikat pelatihan atau penghargaan kerja Anda.'
    },
    '#/it-admin/dashboard': {
      func: 'Ringkasan kesehatan sistem sekolah: jumlah akun aktif, sinkronisasi data, dan status layanan presensi.',
      from: 'Sistem Portal Sekolah',
      to: 'Tim IT & Administrator',
      usage: 'Pantau status layanan dan gunakan pintasan menuju pemeliharaan data atau cadangan data.'
    },
    '#/it-admin/sync': {
      func: 'Pemeriksaan kerapian data induk (siswa, GTK, kelas, alumni) serta alat bantu sinkronisasi format Dapodik/EMIS.',
      from: 'Data Induk Siswa, GTK & Kelas',
      to: 'Operator Dapodik & Tim IT',
      usage: 'Jalankan audit kerapian data secara berkala dan ekspor data sesuai kebutuhan Dapodik.'
    },
    '#/it-admin/backup': {
      func: 'Mengunduh salinan cadangan data seluruh sistem sekolah ke komputer secara berkala untuk keamanan data.',
      from: 'Database Portal Sekolah',
      to: 'Arsip Cadangan Tim IT',
      usage: 'Klik Buat Cadangan untuk menyimpan salinan terbaru seluruh data sekolah di tempat aman.'
    },
    '#/it-admin/logs': {
      func: 'Catatan riwayat aktivitas penting di portal (siapa yang mengubah nilai, kas keuangan, akun, atau pengaturan).',
      from: 'Aktivitas Pengguna Portal',
      to: 'Tim IT & Kepala Sekolah',
      usage: 'Saring catatan berdasarkan tanggal atau nama pengguna saat perlu menelusuri perubahan data.'
    },
    '#/profile': {
      func: 'Mengelola foto profil akun portal, foto formal untuk halaman website sekolah, biodata KTP/KK, dan berkas pribadi.',
      from: 'Pengguna Mandiri (GTK / Orang Tua)',
      to: 'Data Kepegawaian / Dapodik & Website Sekolah',
      usage: 'Perbarui foto, isi alamat sesuai KTP/KK, lengkapi NBM/NUPTK atau data keluarga, dan unggah dokumen KTP/KK/Ijazah bila diminta.'
    },
    '#/help/report-issue': {
      func: 'Mengirim laporan kendala teknis, error aplikasi, atau permintaan bantuan langsung ke Tim IT Sekolah.',
      from: 'Seluruh Pengguna Portal',
      to: 'Tim IT Sekolah',
      usage: 'Tulis kendala yang dialami secara jelas beserta halaman tempat masalah muncul agar tim IT cepat menanganinya.'
    }
  },
  aliases: {
    '#/curriculum/attendance': '#/admin/attendance',
    '#/guru/attendance': '#/attendance',
    '#/student-affairs/characters': '#/admin/characters',
    '#/personnel/welfare': '#/finance/welfare',
    '#/personnel/training': '#/personnel/portfolio',
    '#/admin/leger': '#/leger',
    '#/guru/leger': '#/leger',
    '#/curriculum/leger': '#/leger',
    '#/kepsek/leger': '#/leger',
    '#/schedules': '#/curriculum/schedules',
    '#/guru/student-attendance/:id': '#/guru/student-attendance',
    '#/kepsek/class/:id': '#/kepsek/reports'
  },
  _resolveContextKey(routePath) {
    if (!routePath) return '';
    let cleanPath = routePath.split('?')[0];
    if (this.aliases[cleanPath]) cleanPath = this.aliases[cleanPath];
    const authRole = (typeof Auth !== 'undefined' && Auth.currentRole) || (window.Auth && window.Auth.currentRole) || '';
    const authUser = (typeof Auth !== 'undefined' && Auth.userData) || (window.Auth && window.Auth.userData) || null;
    const assigns = (typeof Auth !== 'undefined' && Auth.currentAssignments) || (authUser && AppConfig.getRoleAssignments ? AppConfig.getRoleAssignments(authUser) : []);
    const isPraSd = Boolean(authUser && (authUser.isPraSd || authUser.status === 'Calon Siswa'));
    if (cleanPath === '#/dashboard') {
      if (isPraSd) return '#/prasd/dashboard';
      if (authRole === 'ortu') return '#/ortu/dashboard';
      if (typeof AppConfig !== 'undefined' && AppConfig.isPureGuruUmmi && AppConfig.isPureGuruUmmi(authUser || authRole)) {
        return '#/dashboard@ummi';
      }
      if (['guru', 'tendik', 'guruEkskul'].includes(authRole) && !assigns.some(a => a.startsWith('WAKA_') || a === 'KEPSEK')) {
        return '#/dashboard@gtk';
      }
      return '#/dashboard';
    }
    if (cleanPath === '#/parent/report-card' && isPraSd) return '#/prasd/report-card';
    if (cleanPath === '#/finance/student-bills' && isPraSd) return '#/prasd/bills';
    if (cleanPath === '#/student-affairs/leaves') {
      if (isPraSd) return '#/prasd/leaves';
      if (authRole === 'ortu') return '#/student-affairs/leaves@ortu';
      return '#/student-affairs/leaves';
    }
    if (cleanPath === '#/personnel/evaluations') {
      const isEvaluator = authRole === 'admin' || authRole === 'kepsek' || assigns.includes('WAKA_HUMAS_PERSONALIA') || assigns.includes('STAF_HUMAS_PERSONALIA');
      if (!isEvaluator) return '#/guru/kpi';
    }
    return cleanPath;
  },
  get(routePath) {
    if (!routePath) return null;
    const resolvedKey = this._resolveContextKey(routePath);
    if (this.items[resolvedKey]) return this.items[resolvedKey];
    const cleanPath = routePath.split('?')[0];
    const baseDynamic = cleanPath.split('/').slice(0, -1).join('/') + '/:id';
    if (this.aliases[baseDynamic] && this.items[this.aliases[baseDynamic]]) return this.items[this.aliases[baseDynamic]];
    if (this.items[baseDynamic]) return this.items[baseDynamic];
    if (window.ModuleKit && window.ModuleKit.defs && window.ModuleKit.defs[cleanPath]) {
      const def = window.ModuleKit.defs[cleanPath];
      return {
        func: def.subtitle || ('Pengelolaan ' + (def.noun || 'data') + ' sekolah.'),
        from: def.noun || 'Petugas Terkait',
        to: 'Pimpinan & Unit Terkait',
        usage: 'Klik Tambah untuk mencatat data baru, gunakan kotak pencarian untuk menyaring daftar, atau cetak/ekspor bila diperlukan.'
      };
    }
    return null;
  },
  render(routePath) {
    const guide = this.get(routePath);
    if (!guide) return '';
    return `
      <div class="feature-guide-card" id="feature-guide-banner">
        <div class="feature-guide-header" id="btn-toggle-feature-guide">
          <div class="feature-guide-title">
            <i class="ph ph-info"></i>
            <span>Panduan Cepat Menu Ini</span>
          </div>
          <button type="button" class="btn-toggle-guide" title="Sembunyikan / Tampilkan panduan">
            <span id="text-toggle-feature-guide">Tutup</span>
            <i class="ph ph-caret-up" id="icon-toggle-feature-guide"></i>
          </button>
        </div>
        <div class="feature-guide-body" id="feature-guide-content">
          <div class="feature-guide-grid">
            <div class="guide-item">
              <span class="guide-badge-label"><i class="ph ph-target"></i> Kegunaan</span>
              <p class="guide-text">${guide.func}</p>
            </div>
            <div class="guide-item">
              <span class="guide-badge-label"><i class="ph ph-arrows-left-right"></i> Alur Kerja</span>
              <p class="guide-text">
                <span class="guide-flow-tag">Dari: ${guide.from}</span> &rarr; <span class="guide-flow-tag">Untuk: ${guide.to}</span>
              </p>
            </div>
            <div class="guide-item">
              <span class="guide-badge-label"><i class="ph ph-play-circle"></i> Cara Pakai</span>
              <p class="guide-text">${guide.usage}</p>
            </div>
          </div>
        </div>
      </div>
    `;
  },
  _activeCleanup: null,
  attach(container, routePath) {
    if (!container) return;
    if (this._activeCleanup) {
      this._activeCleanup();
      this._activeCleanup = null;
    }
    const existing = container.querySelector('#feature-guide-banner');
    if (existing) existing.remove();
    const guideHtml = this.render(routePath);
    if (!guideHtml) return;
    const temp = document.createElement('div');
    temp.innerHTML = guideHtml.trim();
    const bannerEl = temp.firstElementChild;
    if (!bannerEl) return;
    container.insertBefore(bannerEl, container.firstChild);
    const toggleBtn = bannerEl.querySelector('#btn-toggle-feature-guide');
    const contentEl = bannerEl.querySelector('#feature-guide-content');
    const textEl = bannerEl.querySelector('#text-toggle-feature-guide');
    const iconEl = bannerEl.querySelector('#icon-toggle-feature-guide');
    let isManuallyToggled = false;
    let autoCloseTimer = null;
    const closeGuide = () => {
      bannerEl.classList.add('collapsed');
      if (contentEl) contentEl.classList.add('collapsed');
      if (textEl) textEl.innerText = 'Buka';
      if (iconEl) iconEl.className = 'ph ph-caret-down';
    };
    const openGuide = () => {
      bannerEl.classList.remove('collapsed');
      if (contentEl) contentEl.classList.remove('collapsed');
      if (textEl) textEl.innerText = 'Tutup';
      if (iconEl) iconEl.className = 'ph ph-caret-up';
    };
    const toggleGuide = () => {
      isManuallyToggled = true;
      if (autoCloseTimer) {
        clearTimeout(autoCloseTimer);
        autoCloseTimer = null;
      }
      if (bannerEl.classList.contains('collapsed')) {
        openGuide();
      } else {
        closeGuide();
      }
    };
    if (toggleBtn) {
      toggleBtn.onclick = (e) => {
        e.preventDefault();
        toggleGuide();
      };
    }
    autoCloseTimer = setTimeout(() => {
      if (!isManuallyToggled) {
        closeGuide();
      }
    }, 4500);
    const onPointerDown = (e) => {
      if (!bannerEl.contains(e.target)) {
        if (!bannerEl.classList.contains('collapsed')) {
          closeGuide();
        }
        if (autoCloseTimer) {
          clearTimeout(autoCloseTimer);
          autoCloseTimer = null;
        }
      }
    };
    const onScroll = () => {
      if (window.scrollY > 40 && !isManuallyToggled) {
        if (!bannerEl.classList.contains('collapsed')) {
          closeGuide();
        }
        if (autoCloseTimer) {
          clearTimeout(autoCloseTimer);
          autoCloseTimer = null;
        }
      }
    };
    const onBannerMouseEnter = () => {
      if (autoCloseTimer) {
        clearTimeout(autoCloseTimer);
        autoCloseTimer = null;
      }
    };
    bannerEl.addEventListener('mouseenter', onBannerMouseEnter);
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    this._activeCleanup = () => {
      if (autoCloseTimer) clearTimeout(autoCloseTimer);
      bannerEl.removeEventListener('mouseenter', onBannerMouseEnter);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScroll);
    };
  },
  customSteps: {
    '#/attendance': [
      'Aktifkan layanan lokasi (GPS) di HP atau laptop, lalu izinkan akses lokasi saat diminta.',
      'Pastikan layar menunjukkan Anda sudah berada di dalam area sekolah.',
      'Ambil foto selfie kamera terlebih dahulu sebelum menekan tombol presensi.',
      'Tekan Presensi Datang saat tiba di sekolah atau Presensi Pulang saat jam kerja berakhir. Jika terlambat, isi alasan keterlambatan untuk ditinjau Personalia.',
      'Catatan jam hadir dan foto bukti Anda langsung tampil di tabel Riwayat Hari Ini.'
    ],
    '#/admin/attendance': [
      'Gunakan tab Rekap Bahan Penggajian untuk melihat persentase hadir dan keterlambatan seluruh guru/karyawan sesuai periode cutoff.',
      'Buka tab Presensi Harian GTK untuk mengecek jam datang, jam pulang, dan foto bukti pada tanggal tertentu.',
      'Jika ada pengajuan alasan terlambat (Banding Menunggu), klik Terima atau Tolak beserta catatannya.',
      'Gunakan tombol Ekspor atau Cetak Rekap bila laporan akan diserahkan ke bagian keuangan.'
    ],
    '#/personnel': [
      'Atur jam masuk dan jam pulang mingguan untuk GTK/Tendik maupun Guru Ummi (perubahan berlaku mulai hari ini tanpa merusak riwayat sebelumnya).',
      'Gunakan Kalender Pengecualian untuk mencatat hari libur, pekan ujian (jam pulang cepat), atau jadwal pembinaan/kajian pada tanggal tertentu.',
      'Di bagian paling bawah, Anda juga dapat menyesuaikan koordinat titik lokasi sekolah, radius jarak presensi, serta tanggal cutoff penggajian.'
    ],
    '#/admin/classes': [
      'Klik ikon pensil pada baris kelas untuk mengganti nama wali kelas pendamping.',
      'Klik tombol Mapel pada kelas tertentu untuk memilih mata pelajaran dari daftar sekolah dan menentukan guru pengajarnya.',
      'Klik Simpan Penugasan Rombel agar daftar mapel tersebut langsung muncul di akun guru pengajar dan cetakan rapor kelas.',
      'Pada akhir tahun ajaran, gunakan tombol Kenaikan Kelas untuk memindahkan seluruh siswa ke tingkat berikutnya secara serempak.'
    ],
    '#/admin/subjects': [
      'Klik Tambah Mapel di kanan atas untuk menambahkan mata pelajaran baru beserta kelompok dan urutan cetaknya di rapor.',
      'Gunakan tautan <a href="#/admin/classes" class="guide-action-link">Pembagian Rombel</a> untuk menentukan kelas mana saja yang mengikuti mapel tersebut dan siapa guru pengajarnya.'
    ],
    '#/guru/academic': [
      'Pilih kelas dan mata pelajaran yang Anda ampu pada daftar pilihan di atas.',
      'Isi nilai harian, STS, dan SAS/SAT siswa lalu tekan Simpan; wali kelas langsung menerima kabar bahwa nilai sudah masuk.',
      'Jika Anda wali kelas dan membuka mapel guru lain, Anda dapat memeriksa nilai dan menekan tombol Minta Revisi bila ada yang perlu diperbaiki.'
    ],
    '#/curriculum/syllabus': [
      'Klik tombol Tambah / Unggah Perangkat Ajar di kanan atas.',
      'Isi judul perangkat, pilih kelas, mata pelajaran, dan semester, lalu tempelkan tautan berkas yang bisa dibaca Kurikulum.',
      'Tekan Simpan. Berkas akan diperiksa Waka Kurikulum dengan status Diajukan hingga Disetujui (ACC) atau Perlu Revisi.'
    ],
    '#/guru/student-attendance': [
      'Pilih tanggal absensi dan kelas binaan Anda.',
      'Secara bawaan semua siswa tercatat Hadir (H). Ubah menjadi Sakit (S), Izin (I), atau Alpa (A) bagi anak yang tidak masuk.',
      'Tekan Simpan Absensi agar rekapnya otomatis masuk ke lembar rapor siswa.'
    ],
    '#/guru/classes': [
      'Guru Mapel dapat langsung menekan Input Nilai Mapel pada kartu kelas yang diajar.',
      'Wali Kelas memiliki tombol lengkap pada kelas binaannya: Input Nilai Mapel, Nilai Karakter, Catatan Rapor, dan Cetak Rapor Murid.',
      'Saat seluruh nilai lengkap, buka Cetak Rapor Murid untuk mencetak lembar rapor resmi kertas F4.'
    ],
    '#/guru/ummi/classes': [
      'Kartu menampilkan kelompok mengaji Ummi yang Anda bimbing lengkap dengan jilid dan tempat belajarnya.',
      'Tekan Buka Jurnal untuk mengisi catatan mengaji harian, ikon pensil untuk mengoreksi jilid santri jika kurang tepat, atau Ajukan Tes bila santri siap ujian naik jilid.',
      'Anda juga dapat langsung memperbarui tempat belajar kelompok jika lokasi halaqah berpindah.'
    ],
    '#/guru/ummi/progress': [
      'Pilih kelompok mengaji dan tanggal pertemuan.',
      'Isi halaman bacaan, skor harian, serta catatan tajwid/kelancaran untuk santri yang hadir, lalu tekan Simpan.',
      'Jika ada data jilid santri yang salah, klik ikon pensil di samping namanya untuk mengoreksi langsung.',
      'Gunakan tombol Ajukan Tes saat santri dinilai siap mengikuti munaqosyah kenaikan jilid.'
    ],
    '#/guru/ummi/rapor': [
      'Pilih kelompok Ummi yang Anda ampu.',
      'Tekan Tarik Rata-rata Jurnal ke PH bila ingin nilai harian terisi otomatis dari jurnal mengaji semester berjalan.',
      'Lengkapi nilai STS dan SAS/SAT lalu cek capaian kompetensinya, kemudian tekan Simpan Semua Nilai Rapor BTQ.'
    ],
    '#/guru/ummi/koord/exams': [
      'Periksa daftar santri yang diusulkan naik jilid oleh guru halaqah.',
      'Tentukan tanggal ujian dan guru penguji yang bertugas.',
      'Setelah ujian selesai, masukkan skor dan hasil kelulusan; santri yang lolos otomatis diperbarui tingkat jilidnya.'
    ],
    '#/admin/users': [
      'Gunakan kotak pencarian atau filter peran untuk mencari akun guru, staf, atau orang tua.',
      'Klik ikon pensil pada baris nama untuk mengganti email, nama akun, atau membuat kata sandi baru jika pengguna lupa password.',
      'Klik Tambah Pengguna jika ada guru, karyawan, atau orang tua baru yang perlu dibuatkan akun masuk.'
    ],
    '#/admin/assignments': [
      'Pilih tab kategori unit (Pimpinan, Kurikulum, Kesiswaan, Sarpras, Keuangan, Personalia, Tim Khusus, Ekskul).',
      'Klik Atur Penugasan pada nama pegawai lalu centang amanah tugas yang diemban.',
      'Tekan Simpan; menu kerja yang sesuai akan langsung muncul di akun pegawai tersebut.'
    ],
    '#/personnel/leaves': [
      'Klik Tambah untuk mengajukan izin tidak masuk, izin sakit, atau cuti resmi.',
      'Pilih jenis izin, tentukan tanggal mulai dan selesai, lalu unggah foto surat dokter atau dokumen pendukung bila diminta.',
      'Bagi guru kelas/mapel, tuliskan nama guru pengganti kelas selama Anda berhalangan.',
      'Permohonan akan ditinjau oleh Waka Personalia dan status persetujuannya otomatis tercatat di rekap kehadiran.'
    ],
    '#/student-affairs/leaves': [
      'Tinjau daftar permohonan izin atau surat sakit siswa yang dikirim oleh orang tua.',
      'Periksa tanggal, alasan, dan lampiran foto surat dokter atau surat keterangan wali murid.',
      'Klik Setujui agar status Sakit/Izin langsung tercatat di daftar absensi harian kelas.'
    ],
    '#/student-affairs/leaves@ortu': [
      'Klik Tambah di kanan atas untuk membuat permohonan izin tidak masuk atau sakit bagi ananda.',
      'Pilih nama ananda, tentukan tanggal mulai hingga selesai, lalu pilih jenis izin (Sakit / Izin Keluarga / Dispensasi).',
      'Lampirkan foto surat dokter atau keterangan bila ada, tulis alasannya, lalu tekan Simpan.'
    ],
    '#/finance/cashbook': [
      'Pilih bulan yang ingin diperiksa untuk melihat daftar kas masuk dan kas keluar secara urut.',
      'Cocokkan kolom Saldo Berjalan dengan saldo kas tunai dan rekening bank sekolah.',
      'Gunakan tombol Cetak BKU atau Ekspor Excel saat membuat laporan pertanggungjawaban kas.'
    ],
    '#/finance/transactions': [
      'Klik Tambah Transaksi untuk mencatat pemasukan atau pengeluaran baru.',
      'Pilih jenis transaksi, masukkan nominal rupiah, pos anggaran terkait, serta keterangan yang jelas.',
      'Sertakan foto atau tautan bukti nota belanja lalu klik Simpan agar saldo Buku Kas Umum langsung terbarui.'
    ],
    '#/student-affairs/alumni': [
      'Pilih kelas 6 atau daftar alumni yang sudah tercatat, lalu klik edit untuk melengkapi sekolah lanjutannya.',
      'Pilih jenjang lanjutan (SMP, MTs, atau Pesantren) dan tulis nama sekolah tujuan beserta tahun lulusnya.',
      'Tekan Simpan untuk menyimpannya sebagai data resmi penelusuran alumni sekolah.'
    ],
    '#/student-affairs/ppdb': [
      'Periksa daftar formulir pendaftaran siswa baru yang masuk secara online.',
      'Klik nama pendaftar untuk mengecek kelengkapan berkas identitas dan bukti biaya formulir.',
      'Ubah status menjadi Diterima setelah calon siswa lolos tahapan seleksi dan observasi.'
    ],
    '#/finance/student-bills': [
      'Lihat daftar tagihan bulanan SPP beserta status pembayarannya (Lunas, Belum Lunas, atau Bebas Beasiswa).',
      'Gunakan kotak pencarian untuk mencari nama siswa atau bulan tertentu.',
      'Buka bukti pembayaran untuk melihat salinan kwitansi resmi atau unduh rekapannya.'
    ],
    '#/profile': [
      'Untuk GTK: unggah Foto Profil Akun di kartu Login & Keamanan, sedangkan Foto Formal Halaman Publik di kartu Biodata GTK dipakai untuk website resmi sekolah.',
      'Periksa dan lengkapi NBM, NUPTK, alamat KTP (pilih provinsi hingga desa lalu isi jalan & RT/RW), serta unggah scan KTP bila belum ada.',
      'Untuk Siswa/Orang Tua: lengkapi data Dapodik keluarga dan unggah Kartu Keluarga atau Ijazah TK/RA jika tersedia.'
    ],
    '#/dashboard': [
      'Lihat ringkasan harian jumlah siswa, kehadiran guru/karyawan, dan kondisi kas sekolah dalam satu layar.',
      'Gunakan kartu pintasan cepat untuk langsung menuju menu operasional yang sering dibuka.',
      'Pantau papan pengumuman resmi sekolah di bagian bawah beranda.'
    ],
    '#/dashboard@gtk': [
      'Periksa status presensi Anda hari ini pada kartu paling atas.',
      'Gunakan kartu pintasan untuk langsung membuka Presensi Mandiri, Izin & Cuti, Input Nilai, atau Jadwal Mengajar.',
      'Pantau papan pengumuman dan agenda kedinasan sekolah di bagian bawah.'
    ],
    '#/dashboard@ummi': [
      'Periksa status presensi harian Anda dan daftar ringkas kelompok Ummi yang Anda bimbing.',
      'Gunakan tombol pintasan cepat untuk mengisi Jurnal Jilid, Nilai Rapor BTQ, Setoran Tahfidz, atau Ujian Tasmi\'.',
      'Pantau informasi terbaru dari Koordinator Ummi dan pengumuman resmi sekolah.'
    ],
    '#/ortu/dashboard': [
      'Pantau kehadiran pagi ananda, kemajuan mengaji Ummi/Tahfidz, dan catatan dari wali kelas.',
      'Gunakan menu <a href="#/student-affairs/leaves" class="guide-action-link">Izin &amp; Sakit</a> bila ananda berhalangan hadir.',
      'Buka <a href="#/parent/report-card" class="guide-action-link">Rapor Digital</a> atau <a href="#/finance/student-bills" class="guide-action-link">Tagihan SPP</a> untuk keperluan administrasi sekolah.'
    ]
  },
  getSteps(path, guide = {}, navText = '') {
    const resolvedKey = this._resolveContextKey(path);
    if (this.customSteps && this.customSteps[resolvedKey]) {
      return this.customSteps[resolvedKey];
    }
    if (guide.usage) {
      const parts = guide.usage.split(/\.\s+/).map(p => p.trim().replace(/\.$/, '')).filter(Boolean);
      if (parts.length > 1) {
        return parts.map(p => p + '.');
      }
      return [guide.usage.replace(/\.$/, '') + '.'];
    }
    return [
      `Buka menu ${AppConfig.escapeHtml(navText)} untuk melihat seluruh daftar data.`,
      'Gunakan kotak pencarian atau filter untuk menemukan data yang dicari.',
      'Tekan tombol Tambah bila ingin mencatat data baru, lalu tekan Simpan.'
    ];
  },
  renderGuidePage(container) {
    container = container || document.getElementById('main-content') || document.querySelector('main:not(#login-view)') || document.querySelector('.main-content');
    if (!container) return;
    Router.setTitle('Panduan Aplikasi', 'Petunjuk praktis penggunaan setiap menu sesuai peran akun Anda.');
    const role = Auth.currentRole || 'guru';
    const assignments = Auth.currentAssignments || [];
    const activeNav = AppConfig.getRoleNav(role, assignments).filter(n => n.hash !== '#/panduan');
    const roleTitle = AppConfig.getRoleAssignmentLabel(Auth.userData || { role, assignments });
    const groups = new Map();
    activeNav.forEach(item => {
      const g = item.group || 'Menu Utama';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(item);
    });
    const categoryPills = ['Semua', ...groups.keys()].map(g => `<button type="button" class="btn-guide-pill ${g === 'Semua' ? 'active' : ''}" data-guide-category="${AppConfig.escapeHtml(g)}">${AppConfig.escapeHtml(g)}</button>`).join('');
    let sectionsHtml = '';
    groups.forEach((items, groupName) => {
      const cardsHtml = items.map(nav => {
        const guide = FeatureGuides.get(nav.hash) || {};
        const steps = FeatureGuides.getSteps(nav.hash, guide, nav.text);
        const stepsHtml = steps.map((s, idx) => `
          <div class="guide-step-row">
            <span class="guide-step-number">${idx + 1}</span>
            <div class="guide-step-body">${s}</div>
          </div>
        `).join('');
        const flowFrom = guide.from ? `<span class="guide-flow-tag">Dari: ${AppConfig.escapeHtml(guide.from)}</span>` : '';
        const flowTo = guide.to ? `<span class="guide-flow-tag">Untuk: ${AppConfig.escapeHtml(guide.to)}</span>` : '';
        return `
          <div class="guide-card-item" data-guide-group="${AppConfig.escapeHtml(groupName)}" data-guide-keywords="${AppConfig.escapeHtml((nav.text + ' ' + (guide.func || '') + ' ' + steps.join(' ')).toLowerCase())}">
            <div>
              <div class="guide-card-header">
                <div class="guide-card-name">
                  <i class="ph ${nav.icon || 'ph-squares-four'}"></i>
                  <span>${AppConfig.escapeHtml(nav.text)}</span>
                </div>
                <a href="${nav.hash}" class="btn btn-primary btn-sm"><i class="ph ph-arrow-square-out"></i> Buka Menu</a>
              </div>
              <div class="guide-purpose-box">
                <p class="guide-purpose-text">${AppConfig.escapeHtml(guide.func || 'Menu layanan kerja sekolah.')}</p>
              </div>
              <div class="guide-steps-list">
                ${stepsHtml}
              </div>
            </div>
            <div class="guide-footer-meta">
              ${flowFrom}
              ${flowTo}
            </div>
          </div>
        `;
      }).join('');
      sectionsHtml += `
        <div class="guide-section" data-section-group="${AppConfig.escapeHtml(groupName)}">
          <div class="guide-section-title"><i class="ph ph-folder"></i> ${AppConfig.escapeHtml(groupName)} (${items.length} Menu)</div>
          <div class="guide-cards-grid">
            ${cardsHtml}
          </div>
        </div>
      `;
    });
    container.innerHTML = `
      <div class="guide-header-card">
        <div class="guide-header-top">
          <div class="guide-header-title">
            <i class="ph ph-book-open-text"></i>
            <div>
              <h2>Panduan Penggunaan Aplikasi</h2>
              <p>Langkah singkat dan mudah dipahami sesuai tugas dan menu akun Anda.</p>
            </div>
          </div>
          <div class="guide-role-tag"><i class="ph ph-user-check"></i> ${AppConfig.escapeHtml(roleTitle)}</div>
        </div>
        <div class="guide-search-wrapper">
          <div class="guide-search-box">
            <i class="ph ph-magnifying-glass"></i>
            <input type="text" id="input-guide-search" placeholder="Cari menu atau bantuan (contoh: presensi, izin, nilai, rapor, gaji)...">
          </div>
        </div>
        <div class="guide-filter-pills" id="guide-pills-bar">
          ${categoryPills}
        </div>
      </div>
      <div id="guide-sections-container">
        ${sectionsHtml}
      </div>
      <div id="guide-empty-state" class="card text-center text-muted hidden guide-empty-state">
        <i class="ph ph-magnifying-glass guide-empty-icon"></i>
        Tidak ditemukan panduan yang sesuai dengan pencarian Anda.
      </div>
    `;
    const searchInput = document.getElementById('input-guide-search');
    const pillButtons = container.querySelectorAll('[data-guide-category]');
    let currentCategory = 'Semua';
    const applyFilter = () => {
      const q = (searchInput?.value || '').trim().toLowerCase();
      let visibleCount = 0;
      container.querySelectorAll('.guide-section').forEach(sec => {
        const secGroup = sec.dataset.sectionGroup;
        const matchCategory = (currentCategory === 'Semua' || secGroup === currentCategory);
        let secVisibleCards = 0;
        sec.querySelectorAll('.guide-card-item').forEach(card => {
          const matchSearch = !q || (card.dataset.guideKeywords || '').includes(q);
          const show = matchCategory && matchSearch;
          card.classList.toggle('hidden', !show);
          if (show) {
            secVisibleCards++;
            visibleCount++;
          }
        });
        sec.classList.toggle('hidden', secVisibleCards === 0);
      });
      const emptyState = document.getElementById('guide-empty-state');
      if (emptyState) emptyState.classList.toggle('hidden', visibleCount > 0);
    };
    if (searchInput) searchInput.addEventListener('input', applyFilter);
    pillButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        pillButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategory = btn.dataset.guideCategory;
        applyFilter();
      });
    });
  }
};
window.FeatureGuides = FeatureGuides;