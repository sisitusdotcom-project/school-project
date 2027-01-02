(function () {
    const ROLES = Object.freeze({
        ADMIN: 'admin',
        GURU: 'guru',
        KEPSEK: 'kepsek',
        ORTU: 'ortu',
        FINANCE: 'finance',
        CURRICULUM: 'curriculum',
        STUDENT_AFFAIRS: 'studentAffairs',
        PERSONNEL: 'personnel',
        FACILITIES: 'facilities',
        IT_ADMIN: 'it_admin',
        GURU_EKSKUL: 'guruEkskul',
        GURU_UMMI: 'guruUmmi',
        KOMITE: 'komite',
        TENDIK: 'tendik'
    });
    const PRIMARY_ROLES = Object.freeze({
        [ROLES.GURU]: 'Guru / Pendidik',
        [ROLES.GURU_UMMI]: 'Guru UMMI',
        [ROLES.GURU_EKSKUL]: 'Guru Ekstrakurikuler',
        [ROLES.TENDIK]: 'Tenaga Kependidikan',
        [ROLES.KOMITE]: 'Komite Sekolah',
        [ROLES.KEPSEK]: 'Kepala Sekolah',
        [ROLES.ADMIN]: 'Administrator Sistem',
        [ROLES.ORTU]: 'Orang Tua / Wali'
    });
    const UNIT_LABELS = Object.freeze({
        'WAKA_HUMAS_PERSONALIA': 'Waka Humas & Personalia',
        'STAF_HUMAS_PERSONALIA': 'Staf Humas & Personalia',
        'WAKA_KEUANGAN': 'Waka Keuangan',
        'STAF_KEUANGAN': 'Staf Keuangan',
        'WAKA_KURIKULUM': 'Waka Kurikulum',
        'STAF_KURIKULUM': 'Staf Kurikulum',
        'WAKA_KESISWAAN': 'Waka Kesiswaan',
        'STAF_KESISWAAN': 'Staf Kesiswaan',
        'WAKA_SARPRAS': 'Waka Sarpras',
        'STAF_SARPRAS': 'Staf Sarpras',
        'TIM_IT': 'Tim IT & Sistem',
        'KOORD_UMMI': 'Koordinator Ummi',
        'TIM_UMMI': 'Tim Ummi',
        'TIM_B_INGGRIS': 'Tim English Lab',
        'GURU_EKSTRA_BADMINTON': 'Ekskul Badminton',
        'GURU_EKSTRA_FUTSAL': 'Ekskul Futsal',
        'GURU_EKSTRA_COOKING': 'Ekskul Cooking',
        'GURU_EKSTRA_RENANG': 'Ekskul Renang',
        'GURU_EKSTRA_TS': 'Pembina Tapak Suci',
        'GURU_EKSTRA_PANAHAN_PUTRA': 'Ekskul Panahan Putra',
        'GURU_EKSTRA_PANAHAN_PUTRI': 'Ekskul Panahan Putri',
        'GURU_EKSTRA_TARI': 'Ekskul Seni Tari',
        'GURU_EKSTRA_KONTEN_KREATOR': 'Ekskul Konten Kreator',
        'GURU_EKSTRA_ROBOTIK': 'Ekskul Robotika',
        'GURU_EKSTRA_CODING': 'Ekskul Coding & Pemrograman',
        'GURU_EKSTRA_HW': 'Pembina HW',
        'GURU_EKSTRA_LUKIS': 'Ekskul Lukis',
        'GURU_EKSTRA_SEMPOA': 'Ekskul Sempoa',
        'GURU_EKSTRA_STORY_TELLING': 'Ekskul Story Telling',
        'GURU_EKSTRA_TAHFIDZ_CAMP': 'Pembina Tahfidz Camp',
        'GURU_MAPEL_PAI': 'Guru Mapel PAI',
        'GURU_MAPEL_PJOK': 'Guru Mapel PJOK',
        'GURU_MAPEL_B_INGGRIS': 'Guru Mapel B. Inggris',
        'GURU_MAPEL_SENI': 'Guru Mapel Seni',
        'GURU_MAPEL_TIK': 'Guru Mapel TIK'
    });
    const TAHFIDZ_ENTRY_TYPES = Object.freeze({
        ZIYADAH: 'ziyadah',
        MURAJAAH: 'murajaah',
        PERSIAPAN_TASMI: 'persiapan_tasmi',
        TASMI: 'tasmi'
    });
    const TAHFIDZ_ENTRY_LABELS = Object.freeze({
        [TAHFIDZ_ENTRY_TYPES.ZIYADAH]: 'Ziyadah (Hafalan Baru)',
        [TAHFIDZ_ENTRY_TYPES.MURAJAAH]: 'Muraja\'ah Rutin',
        [TAHFIDZ_ENTRY_TYPES.PERSIAPAN_TASMI]: 'Persiapan Tasmi\'',
        [TAHFIDZ_ENTRY_TYPES.TASMI]: 'Ujian Tasmi\' Resmi'
    });
    const TASMI_TARGET_OPTIONS = Object.freeze([
        { id: '1/4_juz_1', label: 'Persiapan Tasmi\' ¼ Juz ke-1', shortLabel: '¼ Juz ke-1' },
        { id: '1/4_juz_2', label: 'Persiapan Tasmi\' ¼ Juz ke-2', shortLabel: '¼ Juz ke-2' },
        { id: '1/4_juz_3', label: 'Persiapan Tasmi\' ¼ Juz ke-3', shortLabel: '¼ Juz ke-3' },
        { id: '1/4_juz_4', label: 'Persiapan Tasmi\' ¼ Juz ke-4', shortLabel: '¼ Juz ke-4' },
        { id: '1/2_juz_1', label: 'Persiapan Tasmi\' ½ Juz ke-1', shortLabel: '½ Juz ke-1' },
        { id: '1/2_juz_2', label: 'Persiapan Tasmi\' ½ Juz ke-2', shortLabel: '½ Juz ke-2' },
        { id: '1_juz', label: 'Persiapan Tasmi\' 1 Juz', shortLabel: '1 Juz' },
        { id: '3_juz', label: 'Persiapan Tasmi\' 3 Juz Sekali Duduk', shortLabel: '3 Juz Sekali Duduk' }
    ]);
    function formatTasmiTargetLabel(targetIdOrLabel) {
        if (!targetIdOrLabel) return '-';
        const found = TASMI_TARGET_OPTIONS.find(t => t.id === targetIdOrLabel || t.label === targetIdOrLabel || t.shortLabel === targetIdOrLabel);
        return found ? found.label : targetIdOrLabel;
    }
    function formatTasmiTargetShort(targetIdOrLabel) {
        if (!targetIdOrLabel) return '-';
        const found = TASMI_TARGET_OPTIONS.find(t => t.id === targetIdOrLabel || t.label === targetIdOrLabel || t.shortLabel === targetIdOrLabel);
        return found ? found.shortLabel : targetIdOrLabel;
    }
    const TASMI_EXAM_CATEGORIES = Object.freeze([
        "Tasmi' Sekali Duduk Juz 30",
        "Tasmi' Sekali Duduk Juz 29",
        "Tasmi' Sekali Duduk Juz 28",
        "Tasmi' Sekali Duduk Juz 1",
        "Tasmi' Sekali Duduk Juz 2",
        "Tasmi' Sekali Duduk 1 Juz (Pilihan)",
        "Tasmi' Sekali Duduk 3 Juz",
        "Tasmi' Porsi ½ Juz (Ujian)",
        "Tasmi' Porsi ¼ Juz (Ujian)",
        "Munaqasyah Ummi Tartil (Kelulusan Jilid 1 - 6)",
        "Munaqasyah Tahfidz",
        "Ujian Pra-Munaqasyah",
        "Ujian Lanjutan Pasca Ummi"
    ]);
    function buildTeachingLabels(userId, classes = {}, subjects = {}) {
        const subjMap = new Map();
        const classList = Object.entries(classes || {});
        const totalClasses = classList.length;
        classList.forEach(([classId, classroom]) => {
            const subjectTeachers = classroom?.subjectTeachers || {};
            Object.entries(subjects || {}).forEach(([subjectId, subject]) => {
                if (subjectTeachers[subjectId] !== userId || subject?.active === false) return;
                if (!subjMap.has(subjectId)) {
                    subjMap.set(subjectId, {
                        name: subject.name,
                        order: subject.order || 0,
                        classes: []
                    });
                }
                const rawName = classroom.name || classId;
                const shortName = rawName.split(' BINTI ')[0].split(' BIN ')[0].split(' ASH ')[0].trim();
                subjMap.get(subjectId).classes.push({ id: classId, name: shortName });
            });
        });
        if (!subjMap.size) return [];
        return [...subjMap.values()]
            .sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name, 'id'))
            .map((item) => {
                const cCount = item.classes.length;
                if (cCount === totalClasses && totalClasses > 1) {
                    return `${item.name} (Semua Kelas)`;
                }
                if (cCount > 3) {
                    const grades = [...new Set(item.classes.map((c) => {
                        const m = c.id.match(/CLASS_(\d)_/);
                        return m ? parseInt(m[1], 10) : null;
                    }).filter(Boolean))].sort((x, y) => x - y);
                    if (grades.length > 1 && grades[grades.length - 1] - grades[0] === grades.length - 1) {
                        return `${item.name} (Kelas ${grades[0]}-${grades[grades.length - 1]})`;
                    }
                    return `${item.name} (${cCount} Rombel)`;
                }
                const names = item.classes.map((c) => c.name).join(', ');
                return `${item.name} (${names})`;
            });
    }
    const ROLE_LABELS = Object.freeze({
        [ROLES.ADMIN]: 'Administrator',
        [ROLES.GURU]: 'Guru / Wali Kelas',
        [ROLES.KEPSEK]: 'Kepala Sekolah',
        [ROLES.ORTU]: 'Orang Tua / Wali',
        [ROLES.FINANCE]: 'Keuangan',
        [ROLES.CURRICULUM]: 'Kurikulum',
        [ROLES.STUDENT_AFFAIRS]: 'Kesiswaan',
        [ROLES.PERSONNEL]: 'Humas & Personalia',
        [ROLES.FACILITIES]: 'Sarpras',
        [ROLES.IT_ADMIN]: 'IT Admin',
        [ROLES.GURU_EKSKUL]: 'Guru Ekstrakurikuler',
        [ROLES.GURU_UMMI]: 'Guru UMMI',
        [ROLES.KOMITE]: 'Komite Sekolah',
        [ROLES.TENDIK]: 'Tenaga Kependidikan'
    });
    const NAV_ITEMS = Object.freeze({
        [ROLES.ADMIN]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Dasbor Admin' },
            { hash: '#/attendance', icon: 'ph-map-pin', text: 'Presensi Mandiri' },
            { hash: '#/admin/users', icon: 'ph-users-three', text: 'Kelola Pengguna & Penugasan', group: 'Sistem & Pengguna' },
            { hash: '#/it-admin/sync', icon: 'ph-arrows-clockwise', text: 'Sinkronisasi & Dapodik', group: 'Sistem & Pengguna' },
            { hash: '#/it-admin/backup', icon: 'ph-database', text: 'Cadangkan Data', group: 'Sistem & Pengguna' },
            { hash: '#/it-admin/logs', icon: 'ph-list-dashes', text: 'Log Aktivitas Sistem', group: 'Sistem & Pengguna' },
            { hash: '#/curriculum', icon: 'ph-books', text: 'Dasbor Kurikulum', group: 'Kurikulum & Akademik' },
            { hash: '#/curriculum/settings', icon: 'ph-gear', text: 'Pengaturan Kurikulum', group: 'Kurikulum & Akademik' },
            { hash: '#/curriculum/schedules', icon: 'ph-calendar', text: 'Jadwal & Kalender KBM', group: 'Kurikulum & Akademik' },
            { hash: '#/admin/classes', icon: 'ph-chalkboard', text: 'Pembagian Rombel', group: 'Kurikulum & Akademik' },
            { hash: '#/admin/subjects', icon: 'ph-book-open', text: 'Mata Pelajaran', group: 'Kurikulum & Akademik' },
            { hash: '#/curriculum/cocurricular', icon: 'ph-plant', text: 'Kokurikuler (P5)', group: 'Kurikulum & Akademik' },
            { hash: '#/leger', icon: 'ph-table', text: 'Buku Leger Rapor', group: 'Kurikulum & Akademik' },
            { hash: '#/kepsek/reports', icon: 'ph-clipboard-text', text: 'Pantau Nilai & Rapor', group: 'Kurikulum & Akademik' },
            { hash: '#/guru/ummi/koord/mapping', icon: 'ph-users-three', text: 'Plotting Rombel Ummi', group: 'Kurikulum & Akademik' },
            { hash: '#/personnel', icon: 'ph-briefcase', text: 'Dasbor Personalia', group: 'Humas & Personalia' },
            { hash: '#/personnel/settings', icon: 'ph-gear', text: 'Pengaturan Presensi', group: 'Humas & Personalia' },
            { hash: '#/personnel/data', icon: 'ph-identification-card', text: 'Data GTK & Guru (SSOT)', group: 'Humas & Personalia' },
            { hash: '#/admin/attendance', icon: 'ph-clock-user', text: 'Rekap Presensi GTK', group: 'Humas & Personalia' },
            { hash: '#/personnel/leaves', icon: 'ph-calendar-check', text: 'Verifikasi Izin & Cuti', group: 'Humas & Personalia' },
            { hash: '#/humas/official-travel', icon: 'ph-airplane-takeoff', text: 'Verifikasi Tugas Dinas', group: 'Humas & Personalia' },
            { hash: '#/personnel/evaluations', icon: 'ph-chart-line-up', text: 'Penilaian Kinerja SDM', group: 'Humas & Personalia' },
            { hash: '#/personnel/publications', icon: 'ph-newspaper', text: 'Publikasi & Pengumuman', group: 'Humas & Personalia' },
            { hash: '#/student-affairs', icon: 'ph-users-three', text: 'Dasbor Kesiswaan', group: 'Kesiswaan & Ekskul' },
            { hash: '#/admin/students', icon: 'ph-student', text: 'Data Induk Siswa', group: 'Kesiswaan & Ekskul' },
            { hash: '#/student-affairs/ppdb', icon: 'ph-user-plus', text: 'Pendaftaran SPMB', group: 'Kesiswaan & Ekskul' },
            { hash: '#/student-affairs/attendance', icon: 'ph-calendar-check', text: 'Kehadiran Siswa', group: 'Kesiswaan & Ekskul' },
            { hash: '#/student-affairs/leaves', icon: 'ph-calendar-x', text: 'Perizinan Siswa', group: 'Kesiswaan & Ekskul' },
            { hash: '#/admin/characters', icon: 'ph-star', text: 'Indikator Karakter', group: 'Kesiswaan & Ekskul' },
            { hash: '#/admin/extracurriculars', icon: 'ph-trophy', text: 'Ekstrakurikuler & Pembina', group: 'Kesiswaan & Ekskul' },
            { hash: '#/student-affairs/achievements', icon: 'ph-medal', text: 'Prestasi & Lomba', group: 'Kesiswaan & Ekskul' },
            { hash: '#/student-affairs/alumni', icon: 'ph-graduation-cap', text: 'Tracer Alumni', group: 'Kesiswaan & Ekskul' },
            { hash: '#/finance', icon: 'ph-wallet', text: 'Dasbor & Arus Kas', group: 'Keuangan & Sarpras' },
            { hash: '#/finance/student-bills', icon: 'ph-receipt', text: 'Tagihan & SPP Siswa', group: 'Keuangan & Sarpras' },
            { hash: '#/finance/salaries', icon: 'ph-money', text: 'Penggajian GTK & Ummi', group: 'Keuangan & Sarpras' },
            { hash: '#/facilities', icon: 'ph-buildings', text: 'Dasbor Sarpras', group: 'Keuangan & Sarpras' },
            { hash: '#/facilities/inventory', icon: 'ph-package', text: 'Inventaris Aset', group: 'Keuangan & Sarpras' }
        ],
        [ROLES.GURU]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Beranda' }
        ],
        'GURU_UMUM': [
            { hash: '#/guru/academic', icon: 'ph-check-square', text: 'Nilai Mapel', group: 'Akademik' },
            { hash: '#/guru/schedules', icon: 'ph-calendar', text: 'Jadwal Mengajar', group: 'Akademik' },
            { hash: '#/curriculum/syllabus', icon: 'ph-upload-simple', text: 'Perangkat Ajar', group: 'Akademik' },
            { hash: '#/guru/portfolio', icon: 'ph-folder', text: 'Portofolio Guru', group: 'Akademik' }
        ],
        'WALI_KELAS': [
            { hash: '#/guru/student-attendance', icon: 'ph-users-three', text: 'Presensi Siswa', group: 'Wali Kelas' },
            { hash: '#/student-affairs/leaves', icon: 'ph-calendar-x', text: 'Perizinan Siswa', group: 'Wali Kelas' },
            { hash: '#/guru/classes', icon: 'ph-chalkboard-teacher', text: 'E-Rapor Rombel', group: 'Wali Kelas' },
            { hash: '#/leger', icon: 'ph-table', text: 'Buku Leger Rapor', group: 'Wali Kelas' }
        ],
        [ROLES.KEPSEK]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Dasbor Kepsek' },
            { hash: '#/kepsek/reports', icon: 'ph-clipboard-text', text: 'Laporan Nilai Rombel', group: 'Monitoring Akademik & Rapor' },
            { hash: '#/leger', icon: 'ph-table', text: 'Buku Leger Rapor', group: 'Monitoring Akademik & Rapor' },
            { hash: '#/curriculum', icon: 'ph-books', text: 'Pantau Kurikulum', group: 'Monitoring Akademik & Rapor' },
            { hash: '#/curriculum/schedules', icon: 'ph-calendar', text: 'Pantau Jadwal KBM', group: 'Monitoring Akademik & Rapor' },
            { hash: '#/student-affairs', icon: 'ph-users-three', text: 'Pantau Kesiswaan', group: 'Monitoring Unit & SDM' },
            { hash: '#/finance', icon: 'ph-wallet', text: 'Pantau Keuangan', group: 'Monitoring Unit & SDM' },
            { hash: '#/finance/salaries', icon: 'ph-money', text: 'Pantau Penggajian', group: 'Monitoring Unit & SDM' },
            { hash: '#/personnel', icon: 'ph-briefcase', text: 'Pantau Personalia', group: 'Monitoring Unit & SDM' },
            { hash: '#/personnel/data', icon: 'ph-identification-card', text: 'Pantau Data GTK', group: 'Monitoring Unit & SDM' },
            { hash: '#/admin/attendance', icon: 'ph-clock-user', text: 'Pantau Presensi GTK', group: 'Monitoring Unit & SDM' },
            { hash: '#/personnel/leaves', icon: 'ph-calendar-check', text: 'Pantau Izin & Cuti GTK', group: 'Monitoring Unit & SDM' },
            { hash: '#/humas/official-travel', icon: 'ph-airplane-takeoff', text: 'Pantau Tugas Dinas', group: 'Monitoring Unit & SDM' },
            { hash: '#/facilities', icon: 'ph-buildings', text: 'Pantau Sarpras', group: 'Monitoring Unit & SDM' },
            { hash: '#/komite/activities', icon: 'ph-users-three', text: 'Agenda Paguyuban', group: 'Paguyuban' },
            { hash: '#/komite/finance-paguyuban', icon: 'ph-wallet', text: 'Kas Paguyuban', group: 'Paguyuban' }
        ],
        [ROLES.TENDIK]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Beranda' },
            { hash: '#/tendik/performance', icon: 'ph-clipboard-text', text: 'Laporan Kinerja', group: 'Tugas Utama' },
            { hash: '#/guru/portfolio', icon: 'ph-folder', text: 'Portofolio', group: 'Tugas Utama' }
        ],
        [ROLES.GURU_EKSKUL]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Beranda' }
        ],
        [ROLES.GURU_UMMI]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Beranda' }
        ],
        [ROLES.KOMITE]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Beranda' },
            { hash: '#/komite/activities', icon: 'ph-users-three', text: 'Agenda Paguyuban', group: 'Paguyuban' },
            { hash: '#/komite/finance-paguyuban', icon: 'ph-wallet', text: 'Kas Paguyuban', group: 'Paguyuban' }
        ],
        [ROLES.ORTU]: [
            { hash: '#/dashboard', icon: 'ph-sparkle', text: 'Perkembangan Anak' },
            { hash: '#/parent/report-card', icon: 'ph-file-pdf', text: 'Rapor Digital' },
            { hash: '#/student-affairs/leaves', icon: 'ph-calendar-x', text: 'Izin & Sakit' },
            { hash: '#/finance/student-bills', icon: 'ph-receipt', text: 'Tagihan SPP' }
        ],
        [ROLES.IT_ADMIN]: [
            { hash: '#/it-admin/dashboard', icon: 'ph-desktop', text: 'Dasbor IT' }
        ],
        [ROLES.PERSONNEL]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Beranda' }
        ],
        [ROLES.FINANCE]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Beranda' }
        ],
        [ROLES.STUDENT_AFFAIRS]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Beranda' }
        ],
        [ROLES.CURRICULUM]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Beranda' }
        ],
        [ROLES.FACILITIES]: [
            { hash: '#/dashboard', icon: 'ph-squares-four', text: 'Beranda' }
        ],
        'WAKA_HUMAS_PERSONALIA': [
            { hash: '#/personnel', icon: 'ph-briefcase', text: 'Dasbor Personalia', group: 'Personalia' },
            { hash: '#/personnel/settings', icon: 'ph-gear', text: 'Pengaturan Presensi', group: 'Personalia' },
            { hash: '#/admin/users', icon: 'ph-users', text: 'Akun & Penugasan GTK', group: 'Personalia' },
            { hash: '#/personnel/data', icon: 'ph-identification-card', text: 'Data GTK & Guru', group: 'Personalia' },
            { hash: '#/personnel/leaves', icon: 'ph-calendar-check', text: 'Verifikasi Izin & Cuti', group: 'Personalia' },
            { hash: '#/admin/attendance', icon: 'ph-clock-user', text: 'Rekap Presensi GTK', group: 'Kinerja GTK' },
            { hash: '#/personnel/evaluations', icon: 'ph-chart-line-up', text: 'Penilaian Kinerja', group: 'Kinerja GTK' },
            { hash: '#/personnel/disciplinary', icon: 'ph-warning-octagon', text: 'Disiplin & SP', group: 'Kinerja GTK' },
            { hash: '#/personnel/portfolio', icon: 'ph-folder-user', text: 'Portofolio & Telaah GTK', group: 'Kinerja GTK' },
            { hash: '#/humas/official-travel', icon: 'ph-airplane-takeoff', text: 'Verifikasi Dinas', group: 'Kinerja GTK' },
            { hash: '#/personnel/publications', icon: 'ph-newspaper', text: 'Publikasi & Info', group: 'Humas' },
            { hash: '#/personnel/complaints', icon: 'ph-chat-circle-dots', text: 'Layanan Aduan', group: 'Humas' },
            { hash: '#/personnel/documents', icon: 'ph-file-archive', text: 'Dokumen Kerjasama', group: 'Kemitraan' },
            { hash: '#/personnel/partnerships', icon: 'ph-handshake', text: 'Kemitraan & MoU', group: 'Kemitraan' },
            { hash: '#/personnel/events', icon: 'ph-calendar-check', text: 'Agenda & Acara', group: 'Kemitraan' }
        ],
        'STAF_HUMAS_PERSONALIA': [
            { hash: '#/personnel', icon: 'ph-briefcase', text: 'Dasbor Personalia', group: 'Personalia' },
            { hash: '#/personnel/data', icon: 'ph-identification-card', text: 'Data GTK & Guru', group: 'Personalia' },
            { hash: '#/personnel/leaves', icon: 'ph-calendar-check', text: 'Verifikasi Izin & Cuti', group: 'Personalia' },
            { hash: '#/personnel/portfolio', icon: 'ph-folder-user', text: 'Portofolio & Telaah GTK', group: 'Kinerja GTK' },
            { hash: '#/personnel/publications', icon: 'ph-newspaper', text: 'Publikasi & Info', group: 'Humas' },
            { hash: '#/personnel/complaints', icon: 'ph-chat-circle-dots', text: 'Layanan Aduan', group: 'Humas' },
            { hash: '#/personnel/documents', icon: 'ph-file-archive', text: 'Dokumen Kerjasama', group: 'Kemitraan' },
            { hash: '#/personnel/partnerships', icon: 'ph-handshake', text: 'Kemitraan & MoU', group: 'Kemitraan' },
            { hash: '#/personnel/events', icon: 'ph-calendar-check', text: 'Agenda & Acara', group: 'Kemitraan' }
        ],
        'WAKA_KESISWAAN': [
            { hash: '#/student-affairs', icon: 'ph-users-three', text: 'Dasbor Kesiswaan', group: 'Kesiswaan' },
            { hash: '#/admin/students', icon: 'ph-student', text: 'Data Induk Siswa', group: 'Kesiswaan' },
            { hash: '#/student-affairs/ppdb', icon: 'ph-user-plus', text: 'Pendaftaran SPMB', group: 'PPDB' },
            { hash: '#/student-affairs/mpls', icon: 'ph-flag-banner', text: 'Agenda MPLS', group: 'PPDB' },
            { hash: '#/admin/characters', icon: 'ph-star', text: 'Indikator Karakter', group: 'Kedisiplinan' },
            { hash: '#/student-affairs/rules', icon: 'ph-gavel', text: 'Tata Tertib & TPPK', group: 'Kedisiplinan' },
            { hash: '#/student-affairs/leaves', icon: 'ph-calendar-x', text: 'Perizinan Siswa', group: 'Kedisiplinan' },
            { hash: '#/admin/extracurriculars', icon: 'ph-trophy', text: 'Ekstrakurikuler', group: 'Prestasi' },
            { hash: '#/student-affairs/achievements', icon: 'ph-medal', text: 'Prestasi & Lomba', group: 'Prestasi' },
            { hash: '#/student-affairs/attendance', icon: 'ph-calendar-check', text: 'Kehadiran Siswa', group: 'Layanan Siswa' },
            { hash: '#/student-affairs/scholarships', icon: 'ph-hand-heart', text: 'Beasiswa & PIP', group: 'Layanan Siswa' },
            { hash: '#/student-affairs/alumni', icon: 'ph-graduation-cap', text: 'Tracer Alumni', group: 'Layanan Siswa' }
        ],
        'STAF_KESISWAAN': [
            { hash: '#/student-affairs', icon: 'ph-users-three', text: 'Dasbor Kesiswaan', group: 'Kesiswaan' },
            { hash: '#/admin/students', icon: 'ph-student', text: 'Data Induk Siswa', group: 'Kesiswaan' },
            { hash: '#/student-affairs/ppdb', icon: 'ph-user-plus', text: 'Pendaftaran SPMB', group: 'PPDB' },
            { hash: '#/student-affairs/mpls', icon: 'ph-flag-banner', text: 'Agenda MPLS', group: 'PPDB' },
            { hash: '#/admin/characters', icon: 'ph-star', text: 'Indikator Karakter', group: 'Kedisiplinan' },
            { hash: '#/student-affairs/rules', icon: 'ph-gavel', text: 'Tata Tertib & TPPK', group: 'Kedisiplinan' },
            { hash: '#/student-affairs/leaves', icon: 'ph-calendar-x', text: 'Perizinan Siswa', group: 'Kedisiplinan' },
            { hash: '#/admin/extracurriculars', icon: 'ph-trophy', text: 'Ekstrakurikuler', group: 'Prestasi' },
            { hash: '#/student-affairs/achievements', icon: 'ph-medal', text: 'Prestasi & Lomba', group: 'Prestasi' },
            { hash: '#/student-affairs/attendance', icon: 'ph-calendar-check', text: 'Kehadiran Siswa', group: 'Layanan Siswa' },
            { hash: '#/student-affairs/scholarships', icon: 'ph-hand-heart', text: 'Beasiswa & PIP', group: 'Layanan Siswa' },
            { hash: '#/student-affairs/alumni', icon: 'ph-graduation-cap', text: 'Tracer Alumni', group: 'Layanan Siswa' }
        ],
        'WAKA_KURIKULUM': [
            { hash: '#/curriculum', icon: 'ph-books', text: 'Dasbor Kurikulum', group: 'Kurikulum' },
            { hash: '#/curriculum/settings', icon: 'ph-gear', text: 'Pengaturan Kurikulum', group: 'Kurikulum' },
            { hash: '#/curriculum/schedules', icon: 'ph-calendar', text: 'Jadwal & Kalender', group: 'Perencanaan' },
            { hash: '#/admin/classes', icon: 'ph-chalkboard-teacher', text: 'Rombel & Walas', group: 'Perencanaan' },
            { hash: '#/admin/subjects', icon: 'ph-book-open', text: 'Mata Pelajaran', group: 'Perencanaan' },
            { hash: '#/curriculum/cocurricular', icon: 'ph-plant', text: 'Kokurikuler (P5)', group: 'Perencanaan' },
            { hash: '#/curriculum/syllabus', icon: 'ph-upload-simple', text: 'Perangkat Ajar', group: 'Pembelajaran' },
            { hash: '#/curriculum/monitoring', icon: 'ph-desktop', text: 'Pantau KBM', group: 'Pembelajaran' },
            { hash: '#/curriculum/questions', icon: 'ph-file-text', text: 'Bank Soal', group: 'Pembelajaran' },
            { hash: '#/curriculum/journals', icon: 'ph-notebook', text: 'Jurnal Mengajar', group: 'Pembelajaran' },
            { hash: '#/leger', icon: 'ph-table', text: 'Buku Leger Rapor', group: 'Evaluasi' },
            { hash: '#/curriculum/supervision', icon: 'ph-check-circle', text: 'Supervisi Guru', group: 'Evaluasi' }
        ],
        'STAF_KURIKULUM': [
            { hash: '#/curriculum', icon: 'ph-books', text: 'Dasbor Kurikulum', group: 'Kurikulum' },
            { hash: '#/curriculum/schedules', icon: 'ph-calendar', text: 'Jadwal & Kalender', group: 'Perencanaan' },
            { hash: '#/admin/classes', icon: 'ph-chalkboard-teacher', text: 'Rombel & Walas', group: 'Perencanaan' },
            { hash: '#/admin/subjects', icon: 'ph-book-open', text: 'Mata Pelajaran', group: 'Perencanaan' },
            { hash: '#/curriculum/cocurricular', icon: 'ph-plant', text: 'Kokurikuler (P5)', group: 'Perencanaan' },
            { hash: '#/curriculum/syllabus', icon: 'ph-upload-simple', text: 'Perangkat Ajar', group: 'Pembelajaran' },
            { hash: '#/curriculum/monitoring', icon: 'ph-desktop', text: 'Pantau KBM', group: 'Pembelajaran' },
            { hash: '#/curriculum/questions', icon: 'ph-file-text', text: 'Bank Soal', group: 'Pembelajaran' },
            { hash: '#/curriculum/journals', icon: 'ph-notebook', text: 'Jurnal Mengajar', group: 'Pembelajaran' },
            { hash: '#/leger', icon: 'ph-table', text: 'Buku Leger Rapor', group: 'Evaluasi' }
        ],
        'WAKA_KEUANGAN': [
            { hash: '#/finance', icon: 'ph-wallet', text: 'Dasbor Keuangan', group: 'Keuangan' },
            { hash: '#/finance/rkas', icon: 'ph-chart-pie-slice', text: 'Rencana RKAS', group: 'Anggaran' },
            { hash: '#/finance/transactions', icon: 'ph-arrows-left-right', text: 'Buku Kas & Arus Kas', group: 'Pembukuan' },
            { hash: '#/finance/bos', icon: 'ph-bank', text: 'Laporan Dana BOS', group: 'SPP & Bantuan' },
            { hash: '#/finance/scholarships', icon: 'ph-hand-heart', text: 'Beasiswa & Subsidi', group: 'SPP & Bantuan' },
            { hash: '#/finance/student-bills', icon: 'ph-receipt', text: 'Tagihan SPP Siswa', group: 'SPP & Bantuan' },
            { hash: '#/finance/salaries', icon: 'ph-money', text: 'Penggajian GTK', group: 'Penggajian' },
            { hash: '#/admin/attendance', icon: 'ph-clock-user', text: 'Rekap Presensi GTK', group: 'Penggajian' },
            { hash: '#/finance/welfare', icon: 'ph-heart', text: 'Kesejahteraan GTK', group: 'Penggajian' },
            { hash: '#/finance/proposals', icon: 'ph-check-square-offset', text: 'Persetujuan Dana', group: 'Penggajian' },
            { hash: '#/finance/archives', icon: 'ph-archive', text: 'Bukti Transaksi', group: 'Laporan' },
            { hash: '#/finance/reports', icon: 'ph-file-text', text: 'Laporan LPJ Kas', group: 'Laporan' },
            { hash: '#/komite/finance-paguyuban', icon: 'ph-wallet', text: 'Kas Paguyuban', group: 'Laporan' },
            { hash: '#/finance/transparency', icon: 'ph-chart-line-up', text: 'Transparansi Dana', group: 'Laporan' }
        ],
        'STAF_KEUANGAN': [
            { hash: '#/finance', icon: 'ph-wallet', text: 'Dasbor Keuangan', group: 'Keuangan' },
            { hash: '#/finance/transactions', icon: 'ph-arrows-left-right', text: 'Buku Kas & Arus Kas', group: 'Pembukuan' },
            { hash: '#/finance/bos', icon: 'ph-bank', text: 'Laporan Dana BOS', group: 'SPP & Bantuan' },
            { hash: '#/finance/scholarships', icon: 'ph-hand-heart', text: 'Beasiswa & Subsidi', group: 'SPP & Bantuan' },
            { hash: '#/finance/student-bills', icon: 'ph-receipt', text: 'Tagihan SPP Siswa', group: 'SPP & Bantuan' },
            { hash: '#/finance/salaries', icon: 'ph-money', text: 'Penggajian GTK', group: 'Penggajian' },
            { hash: '#/admin/attendance', icon: 'ph-clock-user', text: 'Rekap Presensi GTK', group: 'Penggajian' },
            { hash: '#/finance/welfare', icon: 'ph-heart', text: 'Kesejahteraan GTK', group: 'Penggajian' },
            { hash: '#/finance/archives', icon: 'ph-archive', text: 'Bukti Transaksi', group: 'Laporan' },
            { hash: '#/finance/reports', icon: 'ph-file-text', text: 'Laporan LPJ Kas', group: 'Laporan' },
            { hash: '#/komite/finance-paguyuban', icon: 'ph-wallet', text: 'Kas Paguyuban', group: 'Laporan' }
        ],
        'WAKA_SARPRAS': [
            { hash: '#/facilities', icon: 'ph-buildings', text: 'Dasbor Sarpras', group: 'Sarpras' },
            { hash: '#/facilities/inventory', icon: 'ph-package', text: 'Inventaris Aset', group: 'Sarpras' },
            { hash: '#/facilities/dapodik', icon: 'ph-database', text: 'Sarpras Dapodik', group: 'Sarpras' },
            { hash: '#/facilities/planning', icon: 'ph-chart-pie', text: 'Analisis Kebutuhan', group: 'Pengadaan' },
            { hash: '#/facilities/rkas', icon: 'ph-shopping-cart', text: 'Pengadaan Sarpras', group: 'Pengadaan' },
            { hash: '#/facilities/maintenance', icon: 'ph-wrench', text: 'Perawatan Gedung', group: 'Pemeliharaan' },
            { hash: '#/facilities/safety', icon: 'ph-shield-check', text: 'Keamanan Area', group: 'Pemeliharaan' },
            { hash: '#/facilities/electronics', icon: 'ph-desktop', text: 'Pemeliharaan IT', group: 'Pemeliharaan' },
            { hash: '#/facilities/loans', icon: 'ph-handshake', text: 'Pinjam Fasilitas', group: 'Aset' },
            { hash: '#/facilities/disposal', icon: 'ph-trash', text: 'Penghapusan Aset', group: 'Aset' }
        ],
        'STAF_SARPRAS': [
            { hash: '#/facilities', icon: 'ph-buildings', text: 'Dasbor Sarpras', group: 'Sarpras' },
            { hash: '#/facilities/inventory', icon: 'ph-package', text: 'Inventaris Aset', group: 'Sarpras' },
            { hash: '#/facilities/maintenance', icon: 'ph-wrench', text: 'Perawatan Gedung', group: 'Pemeliharaan' },
            { hash: '#/facilities/safety', icon: 'ph-shield-check', text: 'Keamanan Area', group: 'Pemeliharaan' },
            { hash: '#/facilities/electronics', icon: 'ph-desktop', text: 'Pemeliharaan IT', group: 'Pemeliharaan' },
            { hash: '#/facilities/loans', icon: 'ph-handshake', text: 'Pinjam Fasilitas', group: 'Aset' },
            { hash: '#/facilities/disposal', icon: 'ph-trash', text: 'Penghapusan Aset', group: 'Aset' }
        ],
        'TIM_IT': [
            { hash: '#/it-admin/dashboard', icon: 'ph-desktop', text: 'Dasbor IT', group: 'Operasional' },
            { hash: '#/admin/users', icon: 'ph-users', text: 'Akun Pengguna', group: 'Operasional' },
            { hash: '#/it-admin/sync', icon: 'ph-arrows-clockwise', text: 'Sinkron Dapodik', group: 'Operasional' },
            { hash: '#/it-admin/backup', icon: 'ph-database', text: 'Cadangkan Data', group: 'Database' },
            { hash: '#/it-admin/logs', icon: 'ph-list-dashes', text: 'Log Aktivitas', group: 'Database' }
        ],
        'GURU_EKSTRA': [
            { hash: '#/guru/ekstra/dashboard', icon: 'ph-trophy', text: 'Dasbor Ekskul', group: 'Pembina Ekstrakurikuler' },
            { hash: '#/guru/ekstra/attendance', icon: 'ph-users-three', text: 'Presensi Pertemuan Ekskul', group: 'Pembina Ekstrakurikuler' },
            { hash: '#/guru/extracurriculars', icon: 'ph-exam', text: 'Nilai Rapor Ekskul', group: 'Pembina Ekstrakurikuler' },
            { hash: '#/guru/ekstra/syllabus', icon: 'ph-clipboard-text', text: 'Program Latihan', group: 'Pembina Ekstrakurikuler' },
            { hash: '#/guru/ekstra/talents', icon: 'ph-star', text: 'Pemetaan Bakat', group: 'Pembina Ekstrakurikuler' }
        ],
        'KOORD_UMMI': [
            { hash: '#/personnel/leaves', icon: 'ph-calendar-check', text: 'Verifikasi Izin Ummi', group: 'Koordinator Ummi' },
            { hash: '#/guru/ummi/koord/mapping', icon: 'ph-users-three', text: 'Plotting Rombel', group: 'Koordinator Ummi' },
            { hash: '#/guru/ummi/koord/exams', icon: 'ph-check-circle', text: 'Antrean Munaqasyah', group: 'Koordinator Ummi' },
            { hash: '#/guru/ummi/koord/tasmi', icon: 'ph-microphone-stage', text: 'Penguji Tasmi\'', group: 'Koordinator Ummi' }
        ],
        'TIM_UMMI': [
            { hash: '#/guru/ummi/classes', icon: 'ph-chalkboard-teacher', text: 'Rombel Ummi', group: 'Pembelajaran Ummi' },
            { hash: '#/guru/schedules', icon: 'ph-calendar', text: 'Jadwal Mengajar', group: 'Pembelajaran Ummi' },
            { hash: '#/guru/ummi/progress', icon: 'ph-book-open', text: 'Jurnal Jilid', group: 'Pembelajaran Ummi' },
            { hash: '#/guru/ummi/rapor', icon: 'ph-exam', text: 'Nilai Rapor BTQ', group: 'Pembelajaran Ummi' },
            { hash: '#/guru/ummi/tahfidz', icon: 'ph-book-bookmark', text: 'Setoran Tahfidz', group: 'Pembelajaran Ummi' },
            { hash: '#/guru/ummi/tasmi', icon: 'ph-headphones', text: 'Pengujian Tasmi\'', group: 'Pembelajaran Ummi' },
            { hash: '#/curriculum/syllabus', icon: 'ph-upload-simple', text: 'Perangkat Ummi', group: 'Pembelajaran Ummi' },
            { hash: '#/guru/portfolio', icon: 'ph-folder', text: 'Portofolio Ummi', group: 'Pembelajaran Ummi' }
        ],
        'TIM_B_INGGRIS': [
            { hash: '#/guru/english/classes', icon: 'ph-chalkboard-teacher', text: 'Rombel Lab', group: 'English Lab' },
            { hash: '#/guru/english/progress', icon: 'ph-translate', text: 'Jurnal Speaking', group: 'English Lab' }
        ]
    });
    const PERSONAL_GTK_NAV = Object.freeze([
        { hash: '#/attendance', icon: 'ph-map-pin', text: 'Presensi Mandiri' },
        { hash: '#/personnel/leaves', icon: 'ph-calendar-plus', text: 'Izin & Cuti GTK', group: 'Layanan Pribadi GTK' },
        { hash: '#/guru/kpi', icon: 'ph-chart-line-up', text: 'Kinerja & KPI', group: 'Layanan Pribadi GTK' },
        { hash: '#/gtk/official-travel', icon: 'ph-airplane-takeoff', text: 'Tugas Dinas', group: 'Layanan Pribadi GTK' },
        { hash: '#/gtk/salary-slip', icon: 'ph-receipt', text: 'Slip Gaji', group: 'Layanan Pribadi GTK' }
    ]);
    const PURE_EKSTRA_PERSONAL_NAV = Object.freeze([
        { hash: '#/guru/portfolio', icon: 'ph-folder', text: 'Portofolio Ekskul', group: 'Pembina Ekstrakurikuler' },
        { hash: '#/gtk/official-travel', icon: 'ph-airplane-takeoff', text: 'Tugas Dinas', group: 'Layanan Pribadi GTK' },
        { hash: '#/gtk/salary-slip', icon: 'ph-receipt', text: 'Slip Honorarium', group: 'Layanan Pribadi GTK' }
    ]);
    function getAcademicYearDateRange(academicYearStr) {
        const yearStr = String(academicYearStr || '2026/2027').trim();
        const parts = yearStr.split('/');
        const startYear = parseInt(parts[0], 10) || new Date().getFullYear();
        const endYear = parseInt(parts[1], 10) || (startYear + 1);
        return {
            startDateStr: `${startYear}-07-01`,
            endDateStr: `${endYear}-06-30`
        };
    }
    const SCHEDULE_DAY_DEFS = Object.freeze({
        gtk: Object.freeze([
            { key: 'senin', label: 'Senin', note: 'Batas Masuk 06.45 | Pulang 14.30', status: 'active', inStart: '06:00', inEnd: '06:45', outStart: '14:30', outEnd: '17:30' },
            { key: 'selasa', label: 'Selasa', note: 'Batas Masuk 06.45 | Pulang 15.15', status: 'active', inStart: '06:00', inEnd: '06:45', outStart: '15:15', outEnd: '17:30' },
            { key: 'rabu', label: 'Rabu', note: 'Batas Masuk 06.45 | Pulang 15.15', status: 'active', inStart: '06:00', inEnd: '06:45', outStart: '15:15', outEnd: '17:30' },
            { key: 'kamis', label: 'Kamis', note: 'Batas Masuk 06.45 | Pulang 14.45', status: 'active', inStart: '06:00', inEnd: '06:45', outStart: '14:45', outEnd: '17:30' },
            { key: 'jumat', label: 'Jumat', note: 'Batas Masuk 06.45 | Pulang 12.45', status: 'active', inStart: '06:00', inEnd: '06:45', outStart: '12:45', outEnd: '17:30' },
            { key: 'sabtu', label: 'Sabtu', note: 'Opsional (Kajian / Pembinaan)', status: 'optional', inStart: '07:00', inEnd: '08:00', outStart: '11:00', outEnd: '13:00', customActivity: 'Kajian / Pembinaan GTK' },
            { key: 'minggu', label: 'Minggu', note: 'Libur (Tidak Ada Absen)', status: 'off', inStart: '06:00', inEnd: '07:30', outStart: '11:00', outEnd: '13:00', customActivity: 'Pelatihan & Pembinaan GTK' }
        ]),
        ummi: Object.freeze([
            { key: 'senin', label: 'Senin', note: 'Batas Masuk 07.15 | Pulang 12.30', status: 'active', inStart: '06:00', inEnd: '07:15', outStart: '12:30', outEnd: '15:00' },
            { key: 'selasa', label: 'Selasa', note: 'Batas Masuk 07.15 | Pulang 12.30', status: 'active', inStart: '06:00', inEnd: '07:15', outStart: '12:30', outEnd: '15:00' },
            { key: 'rabu', label: 'Rabu', note: 'Batas Masuk 07.15 | Pulang 12.30', status: 'active', inStart: '06:00', inEnd: '07:15', outStart: '12:30', outEnd: '15:00' },
            { key: 'kamis', label: 'Kamis', note: 'Batas Masuk 07.00 | Pulang 12.00', status: 'active', inStart: '06:00', inEnd: '07:00', outStart: '12:00', outEnd: '15:00' },
            { key: 'jumat', label: 'Jumat', note: 'Libur (Tidak Ada Absen)', status: 'off', inStart: '06:00', inEnd: '07:00', outStart: '11:00', outEnd: '13:00' },
            { key: 'sabtu', label: 'Sabtu', note: 'Opsional (Kajian & Munaqosyah)', status: 'optional', inStart: '06:00', inEnd: '08:00', outStart: '10:00', outEnd: '13:00', customActivity: 'Kajian & Munaqosyah Ummi' },
            { key: 'minggu', label: 'Minggu', note: 'Libur (Tidak Ada Absen)', status: 'off', inStart: '06:00', inEnd: '07:30', outStart: '11:00', outEnd: '13:00', customActivity: 'Pelatihan Guru Ummi' }
        ])
    });
    const SCHOOL_GEOFENCE = Object.freeze({
        lat: -7.378448579234777,
        lng: 112.75929775962251,
        radiusMeters: 50,
        maxAccuracyMeters: 200
    });
    const DEFAULT_SETTINGS = Object.freeze({
        currentAcademicYear: '2026/2027',
        currentSemester: '1',
        reportDate: '',
        defaultUniforms: Object.freeze({
            'Senin': 'Putih - Merah (Upacara)',
            'Selasa': 'Batik Muhammadiyah - Putih',
            'Rabu': 'Tapak Suci (Kelas Bawah) / Merah - Putih (Kelas Atas)',
            'Kamis': 'Olahraga (Kelas Bawah) / HW (Kelas Atas)',
            'Jumat': 'Hizbul Wathan / Batik Berkarakter',
            "Jum'at": 'Hizbul Wathan / Batik Berkarakter'
        }),
        attendanceRules: Object.freeze({
            scheduleVersion: 2,
            checkInStart: '06:00',
            checkInEnd: '06:45',
            checkOutStart: '14:30',
            checkOutEnd: '17:30',
            attendanceStartDate: '',
            attendanceEndDate: '',
            payrollCutoffStart: 29,
            payrollCutoffEnd: 28,
            geofence: SCHOOL_GEOFENCE,
            dateOverrides: Object.freeze({}),
            scheduleHistory: Object.freeze([]),
            schedules: Object.freeze({
                gtk: Object.freeze({
                    senin: { inStart: '06:00', inEnd: '06:45', outStart: '14:30', outEnd: '17:30', isOff: false, isOptional: false, isCustom: false, attendanceType: 'daily' },
                    selasa: { inStart: '06:00', inEnd: '06:45', outStart: '15:15', outEnd: '17:30', isOff: false, isOptional: false, isCustom: false, attendanceType: 'daily' },
                    rabu: { inStart: '06:00', inEnd: '06:45', outStart: '15:15', outEnd: '17:30', isOff: false, isOptional: false, isCustom: false, attendanceType: 'daily' },
                    kamis: { inStart: '06:00', inEnd: '06:45', outStart: '14:45', outEnd: '17:30', isOff: false, isOptional: false, isCustom: false, attendanceType: 'daily' },
                    jumat: { inStart: '06:00', inEnd: '06:45', outStart: '12:45', outEnd: '17:30', isOff: false, isOptional: false, isCustom: false, attendanceType: 'daily' },
                    sabtu: { inStart: '07:00', inEnd: '08:00', outStart: '11:00', outEnd: '13:00', isOff: false, isOptional: true, isCustom: true, customActivity: 'Kajian / Pembinaan GTK', attendanceType: 'custom', noLatePenalty: true },
                    minggu: { inStart: '06:00', inEnd: '07:30', outStart: '11:00', outEnd: '13:00', isOff: true, isOptional: true, isCustom: true, customActivity: 'Pelatihan & Pembinaan GTK', attendanceType: 'custom', noLatePenalty: true }
                }),
                ummi: Object.freeze({
                    senin: { inStart: '06:00', inEnd: '07:15', outStart: '12:30', outEnd: '15:00', isOff: false, isOptional: false, isCustom: false, attendanceType: 'daily' },
                    selasa: { inStart: '06:00', inEnd: '07:15', outStart: '12:30', outEnd: '15:00', isOff: false, isOptional: false, isCustom: false, attendanceType: 'daily' },
                    rabu: { inStart: '06:00', inEnd: '07:15', outStart: '12:30', outEnd: '15:00', isOff: false, isOptional: false, isCustom: false, attendanceType: 'daily' },
                    kamis: { inStart: '06:00', inEnd: '07:00', outStart: '12:00', outEnd: '15:00', isOff: false, isOptional: false, isCustom: false, attendanceType: 'daily' },
                    jumat: { inStart: '06:00', inEnd: '07:00', outStart: '11:00', outEnd: '13:00', isOff: true, isOptional: false, isCustom: false, attendanceType: 'daily' },
                    sabtu: { inStart: '06:00', inEnd: '08:00', outStart: '10:00', outEnd: '13:00', isOff: false, isOptional: true, isCustom: true, customActivity: 'Kajian & Munaqosyah Ummi', attendanceType: 'custom', noLatePenalty: true },
                    minggu: { inStart: '06:00', inEnd: '07:30', outStart: '11:00', outEnd: '13:00', isOff: true, isOptional: true, isCustom: true, customActivity: 'Pelatihan Guru Ummi', attendanceType: 'custom', noLatePenalty: true }
                })
            })
        })
    });
    function escapeHtml(unsafe) {
        if (unsafe == null) return '';
        return String(unsafe)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
    function normalizeSettings(rawSettings = {}) {
        const source = rawSettings || {};
        const attendanceRules = source.attendanceRules || {};
        const currentAcademicYear = source.currentAcademicYear || source.academicYear || DEFAULT_SETTINGS.currentAcademicYear;
        const currentSemester = S.normalizeSemesterCode ? S.normalizeSemesterCode(source.currentSemester || source.semester || '1') : (String(source.currentSemester || '') === '2' || source.semester === 'Genap' ? '2' : '1');
        const semesterName = currentSemester === '2' ? 'Genap' : 'Ganjil';
        const hasSchedules = attendanceRules.schedules && typeof attendanceRules.schedules === 'object' && Object.keys(attendanceRules.schedules).length > 0;
        const isAncientLegacy = attendanceRules.schedules?.gtk?.senin?.inStart === '06:30' && attendanceRules.schedules?.gtk?.senin?.outStart === '15:30' && (!attendanceRules.scheduleVersion || attendanceRules.scheduleVersion < 2);
        let resolvedSchedules = (hasSchedules && !isAncientLegacy) ? attendanceRules.schedules : DEFAULT_SETTINGS.attendanceRules.schedules;
        if (resolvedSchedules?.ummi?.senin?.outStart === '12:32') {
            resolvedSchedules = JSON.parse(JSON.stringify(resolvedSchedules));
            resolvedSchedules.ummi.senin.outStart = '12:30';
        }
        return {
            ...DEFAULT_SETTINGS,
            ...source,
            academicYear: currentAcademicYear,
            currentAcademicYear,
            currentSemester,
            semester: semesterName,
            attendanceRules: {
                ...DEFAULT_SETTINGS.attendanceRules,
                ...attendanceRules,
                scheduleVersion: 2,
                checkInStart: attendanceRules.checkInStart || resolvedSchedules.gtk?.senin?.inStart || DEFAULT_SETTINGS.attendanceRules.checkInStart,
                checkInEnd: attendanceRules.checkInEnd || resolvedSchedules.gtk?.senin?.inEnd || DEFAULT_SETTINGS.attendanceRules.checkInEnd,
                checkOutStart: attendanceRules.checkOutStart || resolvedSchedules.gtk?.senin?.outStart || DEFAULT_SETTINGS.attendanceRules.checkOutStart,
                checkOutEnd: attendanceRules.checkOutEnd || resolvedSchedules.gtk?.senin?.outEnd || DEFAULT_SETTINGS.attendanceRules.checkOutEnd,
                dateOverrides: (attendanceRules.dateOverrides && typeof attendanceRules.dateOverrides === 'object') ? attendanceRules.dateOverrides : {},
                scheduleHistory: toArray(attendanceRules.scheduleHistory || []),
                schedules: resolvedSchedules
            }
        };
    }
    function toArray(value) {
        if (!value) return [];
        if (Array.isArray(value)) return value;
        return Object.keys(value).map((key) => {
            const item = value[key];
            return {
                ...(item && typeof item === 'object' ? item : { value: item }),
                id: (item && item.id) || key
            };
        });
    }
    function normalizeAssignments(assignments = []) {
        if (!Array.isArray(assignments)) {
            if (assignments) return [String(assignments)];
            return [];
        }
        return [...new Set(assignments
            .filter(Boolean)
            .map((item) => String(item).trim())
            .filter(Boolean))];
    }
    function getRoleLabel(role) {
        return ROLE_LABELS[role] || 'Pengguna';
    }
    function formatUserName(user) {
        if (!user) return 'Pengguna';
        let name = user.name || user.displayName || 'Pengguna';
        const roleLower = String(user.role || '').toLowerCase();
        const nameLower = String(name).toLowerCase();
        const isAdmin = roleLower === ROLES.ADMIN || roleLower === ROLES.IT_ADMIN || roleLower === 'admin' || roleLower === 'it_admin' || nameLower.includes('administrator') || nameLower.includes('it support');
        if (isAdmin) {
            const cleanAdmin = name.replace(/^ustadz(ah)?\s+/i, '').trim();
            if (!cleanAdmin || cleanAdmin.toLowerCase() === 'admin') return 'Administrator Sistem';
            return cleanAdmin;
        }
        if (user.role === ROLES.ORTU) return name;
        if (user.gender) {
            if (user.gender === 'L' && !name.toLowerCase().startsWith('ustadz')) {
                name = `Ustadz ${name}`;
            } else if (user.gender === 'P' && !name.toLowerCase().startsWith('ustadz')) {
                name = `Ustadzah ${name}`;
            }
        }
        return name;
    }
    function getRoleAssignments(user = {}) {
        if (!user || typeof user !== 'object') return [];
        return normalizeAssignments(user.assignments || user.unitRoles || user.roles || []);
    }
    function hasAnyUnit(user = {}, units = []) {
        const assignments = getRoleAssignments(user);
        const unitList = Array.isArray(units) ? units : [units];
        return unitList.some(u => assignments.includes(u));
    }
    function getLocalDateStr(date = new Date()) {
        const d = date instanceof Date ? date : new Date(date);
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Jakarta',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(d);
    }
    function getLocalMonthStr(date = new Date()) {
        const d = date instanceof Date ? date : new Date(date);
        return getLocalDateStr(d).slice(0, 7);
    }
    function _resolveDateAndKeyWib(date = new Date()) {
        const rawStr = typeof date === 'string' ? date.trim() : '';
        const ymdMatch = rawStr.match(/^(\d{4}-\d{2}-\d{2})/);
        const d = ymdMatch ? new Date(`${ymdMatch[1]}T00:00:00+07:00`) : (date instanceof Date ? date : new Date(date));
        const safeDate = isNaN(d.getTime()) ? new Date() : d;
        const dateStr = ymdMatch ? ymdMatch[1] : getLocalDateStr(safeDate);
        const dayEn = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'long' }).format(safeDate).toLowerCase();
        const dayMap = { sunday: 'minggu', monday: 'senin', tuesday: 'selasa', wednesday: 'rabu', thursday: 'kamis', friday: 'jumat', saturday: 'sabtu' };
        return { dateStr, dayKey: dayMap[dayEn] || 'senin', dateObj: safeDate };
    }
    function _formatResolvedAttendanceSchedule(daySched = {}, dayKey = 'senin', groupKey = 'gtk', allowFlexible = false, source = 'weekly', extra = {}) {
        const isOff = daySched.isOff === true || daySched.status === 'off';
        const isOptional = !isOff && (daySched.isOptional === true || daySched.status === 'optional');
        const isCustom = !isOff && (daySched.isCustom === true || daySched.status === 'custom' || (source === 'weekly' && (dayKey === 'sabtu' || dayKey === 'minggu') && !daySched.status));
        const customActivity = isCustom
            ? (daySched.customActivity || (dayKey === 'sabtu' ? 'Kajian Rutin GTK' : (dayKey === 'minggu' ? 'Pelatihan & Pembinaan GTK' : 'Kegiatan Khusus')))
            : '';
        const noLatePenalty = daySched.noLatePenalty === true || (isOptional && groupKey === 'ummi');
        const inStart = daySched.inStart || '06:00';
        const inEnd = daySched.inEnd || (groupKey === 'ummi' ? '07:15' : '06:45');
        const outStart = daySched.outStart || (groupKey === 'ummi' ? '12:30' : '14:30');
        const outEnd = daySched.outEnd || '17:30';
        const whoLabel = groupKey === 'ummi' ? 'Guru Ummi' : 'GTK';
        let label = '';
        if (isOff) {
            label = `${whoLabel}: Hari Libur${extra.overrideTitle ? ` (${extra.overrideTitle})` : ' (Tidak Ada Presensi)'}`;
        } else if (isCustom) {
            label = `📌 Absensi Custom: ${customActivity || extra.overrideTitle || 'Kegiatan Khusus'} (${inStart}-${inEnd} | Pulang ${outStart})`;
        } else if (isOptional) {
            label = `${whoLabel}: Opsional Pembinaan (${inStart}-${inEnd})`;
        } else {
            label = `${whoLabel}: Masuk ${inStart}-${inEnd} | Pulang ${outStart}${extra.overrideTitle ? ` (${extra.overrideTitle})` : ''}`;
        }
        return {
            dayKey,
            groupKey,
            inStart,
            inEnd,
            outStart,
            outEnd,
            isOff,
            isOptional,
            isCustom,
            customActivity,
            attendanceType: isCustom ? 'custom' : 'daily',
            noLatePenalty,
            allowFlexible: Boolean(allowFlexible),
            source,
            label,
            ...extra
        };
    }
    function buildAttendanceScheduleSnapshot(sched = {}) {
        if (!sched || typeof sched !== 'object') return null;
        return {
            dayKey: sched.dayKey || 'senin',
            groupKey: sched.groupKey || 'gtk',
            inStart: sched.inStart || '06:00',
            inEnd: sched.inEnd || (sched.groupKey === 'ummi' ? '07:15' : '06:45'),
            outStart: sched.outStart || (sched.groupKey === 'ummi' ? '12:30' : '14:30'),
            outEnd: sched.outEnd || '17:30',
            isOff: sched.isOff === true,
            isOptional: sched.isOptional === true,
            isCustom: sched.isCustom === true,
            customActivity: sched.customActivity || '',
            attendanceType: sched.attendanceType || (sched.isCustom ? 'custom' : 'daily'),
            noLatePenalty: sched.noLatePenalty === true,
            allowFlexible: sched.allowFlexible === true,
            source: sched.source || 'weekly',
            ...(sched.overrideTitle ? { overrideTitle: sched.overrideTitle } : {})
        };
    }
    function getAttendanceSchedule(rules = {}, isUmmi = false, date = new Date(), attRecord = null) {
        const r = rules || {};
        const { dateStr, dayKey } = _resolveDateAndKeyWib(date);
        const groupKey = isUmmi ? 'ummi' : 'gtk';
        const hasSnapshot = Boolean(attRecord && attRecord.scheduleSnapshot && typeof attRecord.scheduleSnapshot === 'object');
        if (!hasSnapshot) {
            const startBound = String(r.attendanceStartDate || '').trim();
            const endBound = String(r.attendanceEndDate || '').trim();
            if ((startBound && dateStr < startBound) || (endBound && dateStr > endBound)) {
                return _formatResolvedAttendanceSchedule({ isOff: true, status: 'off', noLatePenalty: true }, dayKey, groupKey, false, 'date_range', {
                    overrideTitle: 'Di luar rentang tanggal presensi aktif'
                });
            }
        }
        const resolveBaseWeeklySchedule = () => {
            let targetSchedules = r.schedules || DEFAULT_SETTINGS.attendanceRules.schedules;
            let targetAllowFlex = r.allowFlexibleTime === true;
            let resolvedSource = 'weekly';
            const historyList = toArray(r.scheduleHistory || {})
                .filter((h) => h && h.effectiveFrom && h.schedules)
                .sort((a, b) => String(b.effectiveFrom).localeCompare(String(a.effectiveFrom)));
            if (historyList.length) {
                const matchedHist = historyList.find((h) => String(h.effectiveFrom) <= dateStr);
                if (matchedHist) {
                    targetSchedules = matchedHist.schedules;
                    targetAllowFlex = matchedHist.allowFlexibleTime === true;
                    resolvedSource = 'history';
                }
            }
            const groupSched = targetSchedules[groupKey] || DEFAULT_SETTINGS.attendanceRules.schedules[groupKey] || {};
            const defGroup = DEFAULT_SETTINGS.attendanceRules.schedules[groupKey] || {};
            const daySched = groupSched[dayKey] || defGroup[dayKey] || {};
            return _formatResolvedAttendanceSchedule(daySched, dayKey, groupKey, targetAllowFlex, resolvedSource);
        };
        const overrides = toArray(r.dateOverrides || {}).filter((ov) => {
            if (!ov || !ov.startDate) return false;
            const endD = ov.endDate || ov.startDate;
            if (dateStr < ov.startDate || dateStr > endD) return false;
            const grp = ov.group || 'all';
            return grp === 'all' || grp === groupKey;
        });
        if (overrides.length) {
            overrides.sort((a, b) => {
                const spanA = (new Date(`${a.endDate || a.startDate}T00:00:00Z`) - new Date(`${a.startDate}T00:00:00Z`));
                const spanB = (new Date(`${b.endDate || b.startDate}T00:00:00Z`) - new Date(`${b.startDate}T00:00:00Z`));
                if (spanA !== spanB) return spanA - spanB;
                return (Number(b.updatedAt || b.createdAt || 0)) - (Number(a.updatedAt || a.createdAt || 0));
            });
            const ov = overrides[0];
            if (ov.respectWeeklyOff === true) {
                const baseSched = resolveBaseWeeklySchedule();
                if (baseSched.isOff || baseSched.isOptional || baseSched.isCustom) {
                    return baseSched;
                }
            }
            return _formatResolvedAttendanceSchedule(ov, dayKey, groupKey, ov.allowFlexible === true || r.allowFlexibleTime === true, 'override', {
                overrideId: ov.id || '',
                overrideTitle: ov.title || ''
            });
        }
        if (hasSnapshot) {
            const snap = attRecord.scheduleSnapshot;
            return _formatResolvedAttendanceSchedule(snap, snap.dayKey || dayKey, snap.groupKey || groupKey, snap.allowFlexible === true, snap.source || 'snapshot', {
                fromSnapshot: true,
                ...(snap.overrideTitle ? { overrideTitle: snap.overrideTitle } : {})
            });
        }
        return resolveBaseWeeklySchedule();
    }
    function timeToMinutes(val) {
        if (!val || typeof val !== 'string') return null;
        const match = val.match(/^([0-1]?\d|2[0-3]):([0-5]\d)$/);
        if (!match) return null;
        return Number(match[1]) * 60 + Number(match[2]);
    }
    function validateAttendanceWindow(type, sched, dateOrTime = new Date()) {
        if (!sched || sched.isOff) {
            return {
                allowed: false,
                reason: sched && sched.isOff ? `Hari ini (${sched.dayKey || 'ini'}) adalah hari libur untuk ${sched.groupKey === 'ummi' ? 'Guru Ummi' : 'GTK'}. Presensi tidak dibuka.` : 'Jadwal presensi tidak valid atau belum diatur.',
                code: 'OFF_DAY',
                startStr: '',
                nowWib: ''
            };
        }
        if (sched.allowFlexible) {
            return { allowed: true, reason: '', code: 'OK', startStr: '', nowWib: '' };
        }
        let nowWib = '';
        if (typeof dateOrTime === 'string' && /^\d{1,2}:\d{2}$/.test(dateOrTime.trim())) {
            nowWib = dateOrTime.trim();
        } else {
            const d = dateOrTime instanceof Date ? dateOrTime : new Date(dateOrTime);
            nowWib = new Intl.DateTimeFormat('id-ID', {
                timeZone: 'Asia/Jakarta',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            }).format(isNaN(d.getTime()) ? new Date() : d).replace('.', ':');
        }
        const nowMin = timeToMinutes(nowWib);
        if (type === 'in') {
            const inStartStr = (sched.inStart || (sched.dayKey === 'sabtu' && sched.groupKey !== 'ummi' ? '07:00' : '06:00')).replace('.', ':');
            const inMin = timeToMinutes(inStartStr);
            if (nowMin !== null && inMin !== null && nowMin < inMin) {
                return {
                    allowed: false,
                    reason: `Presensi datang hari ${sched.dayKey} baru dibuka mulai pukul ${inStartStr} WIB. Saat ini pukul ${nowWib} WIB.`,
                    code: 'EARLY_IN',
                    startStr: inStartStr,
                    nowWib
                };
            }
            return { allowed: true, reason: '', code: 'OK', startStr: inStartStr, nowWib };
        }
        if (type === 'out') {
            const outStartStr = (sched.outStart || (sched.groupKey === 'ummi' ? '12:00' : (sched.dayKey === 'jumat' ? '12:45' : '14:30'))).replace('.', ':');
            const outMin = timeToMinutes(outStartStr);
            if (nowMin !== null && outMin !== null && nowMin < outMin) {
                return {
                    allowed: false,
                    reason: `Presensi pulang hari ${sched.dayKey} belum dapat dilakukan sebelum pukul ${outStartStr} WIB. Saat ini pukul ${nowWib} WIB.`,
                    code: 'EARLY_OUT',
                    startStr: outStartStr,
                    nowWib
                };
            }
            return { allowed: true, reason: '', code: 'OK', startStr: outStartStr, nowWib };
        }
        return { allowed: true, reason: '', code: 'OK', startStr: '', nowWib };
    }
    function isCustomAttendanceRecord(rec = null) {
        if (!rec || typeof rec !== 'object') return false;
        if (rec.attendance_type === 'custom') return true;
        if (rec.attendance_type === 'daily') return false;
        return Boolean(rec.activity_name && rec.activity_name !== 'Kegiatan Khusus');
    }
    function getAttendanceProofUrls(rec = null) {
        if (!rec || typeof rec !== 'object') return { inUrl: '', outUrl: '', primaryUrl: '' };
        const rawIn = rec.proof_url_in || '';
        const rawOut = rec.proof_url_out || '';
        const rawLegacy = rec.proof_url || '';
        const outUrl = rawOut || (rec.time_out && !rec.time_in ? rawLegacy : '');
        const inUrl = rawIn || (rawLegacy && rawLegacy !== outUrl ? rawLegacy : (rec.time_in && !rec.time_out ? rawLegacy : ''));
        const primaryUrl = inUrl || outUrl || rawLegacy;
        return { inUrl, outUrl, primaryUrl };
    }
    function renderAttendanceProofButtonsHtml(rec, opts = {}) {
        const {
            ownerLabel = '',
            dateLabel = '',
            buttonClass = 'btn btn-xs btn-outline mk-preview-btn',
            emptyHtml = '-',
            singleLabel = 'Bukti'
        } = opts || {};
        const proofs = getAttendanceProofUrls(rec);
        const ctxParts = [ownerLabel, dateLabel].filter(Boolean).join(' ');
        const suffix = ctxParts ? ` ${ctxParts}` : '';
        const buttons = [];
        if (proofs.inUrl) {
            buttons.push(`<button type="button" class="${buttonClass}" data-preview-url="${escapeHtml(proofs.inUrl)}" data-preview-title="${escapeHtml(`Bukti Presensi Datang${suffix}`)}"><i class="ph ph-eye"></i> ${proofs.outUrl ? 'Datang' : singleLabel}</button>`);
        }
        if (proofs.outUrl) {
            buttons.push(`<button type="button" class="${buttonClass}" data-preview-url="${escapeHtml(proofs.outUrl)}" data-preview-title="${escapeHtml(`Bukti Presensi Pulang${suffix}`)}"><i class="ph ph-eye"></i> ${proofs.inUrl ? 'Pulang' : singleLabel}</button>`);
        }
        return buttons.length ? `<div class="action-cell">${buttons.join('')}</div>` : emptyHtml;
    }
    function evaluateAttendanceLateness(timeIn, sched, attRecord = null) {
        const effectiveSched = (attRecord && attRecord.scheduleSnapshot && typeof attRecord.scheduleSnapshot === 'object')
            ? attRecord.scheduleSnapshot
            : sched;
        if (!timeIn || !effectiveSched) return { isLate: false, lateMinutes: 0 };
        if (effectiveSched.isOff || effectiveSched.noLatePenalty) return { isLate: false, lateMinutes: 0 };
        if (attRecord && (attRecord.appeal_status === 'approved' || attRecord.appeal_status === 'accepted' || attRecord.appeal_status === 'tolerated')) {
            return { isLate: false, lateMinutes: 0 };
        }
        const limit = String(effectiveSched.inEnd || '06:45').replace('.', ':');
        const normalizedTime = String(timeIn).replace('.', ':');
        const inMin = timeToMinutes(normalizedTime);
        const limMin = timeToMinutes(limit);
        if (inMin !== null && limMin !== null) {
            const diff = inMin - limMin;
            return { isLate: diff > 0, lateMinutes: diff > 0 ? diff : 0 };
        }
        return { isLate: normalizedTime > limit, lateMinutes: 0 };
    }
    function isAttendanceLate(timeIn, sched, attRecord = null) {
        return evaluateAttendanceLateness(timeIn, sched, attRecord).isLate;
    }
    function calculateGradeSummary(chapters = [], sts1 = null, sas = null, sts2 = null, sat = null, options = {}) {
        if (S.calculateGradeSummary) {
            return S.calculateGradeSummary(chapters, sts1, sas, sts2, sat, options);
        }
        return { ph: null, bestChapter: null, finalScore: null, predicate: '-', predicateLabel: '-', defaultCp: '' };
    }
    const EKSTRA_SCORE_PREDICATES = Object.freeze({
        A: 'Sangat Baik',
        B: 'Baik',
        C: 'Cukup',
        D: 'Perlu Bimbingan'
    });
    const EKSTRA_PREDICATE_ALIASES = Object.freeze({
        'SANGAT BAIK': 'A',
        'BAIK': 'B',
        'CUKUP': 'C',
        'CUKUP BAIK': 'C',
        'PERLU BIMBINGAN': 'D',
        'KURANG': 'D'
    });
    const CHARACTER_SCORE_PREDICATES = Object.freeze({
        A: 'Sangat Baik',
        B: 'Baik',
        C: 'Mulai Berkembang',
        D: 'Perlu Bimbingan'
    });
    const CHARACTER_GRADE_SCALE = Object.freeze(['A', 'B', 'C', 'D']);
    const CHARACTER_GRADE_NUMERIC = Object.freeze({
        A: 4,
        B: 3,
        C: 2,
        D: 1
    });
    const NUMERIC_TO_CHARACTER_GRADE = Object.freeze({
        4: 'A',
        3: 'B',
        2: 'C',
        1: 'D'
    });
    function normalizeCharacterGrade(score) {
        const raw = String(score ?? '').trim().toUpperCase();
        if (!raw) return '';
        if (CHARACTER_SCORE_PREDICATES[raw]) return raw;
        const num = parseInt(raw, 10);
        return NUMERIC_TO_CHARACTER_GRADE[num] || '';
    }
    function characterGradeToNumeric(score) {
        const grade = normalizeCharacterGrade(score);
        return grade ? (CHARACTER_GRADE_NUMERIC[grade] || 0) : 0;
    }
    function numericToCharacterGrade(avgNumeric) {
        const num = Number(avgNumeric);
        if (!num || isNaN(num) || num <= 0) return '';
        const rounded = Math.min(4, Math.max(1, Math.round(num)));
        return NUMERIC_TO_CHARACTER_GRADE[rounded] || '';
    }
    function _extractNarrativeShortDesc(rawText = '') {
        let text = String(rawText || '').trim();
        if (!text) return '';
        text = text.replace(/^Ananda\s+(?:Sangat\s+Baik|Baik|Mulai\s+Berkembang|Cukup\s+Baik|Cukup|Perlu\s+Bimbingan|Kurang)\s+dalam\s+/i, '').trim();
        return text.replace(/\.+$/, '').trim();
    }
    function _formatPredicateNarrative(predicate = '', rawText = '', fallbackClause = '') {
        const cleanRaw = String(rawText || '').trim();
        const core = _extractNarrativeShortDesc(cleanRaw);
        if (!predicate) return cleanRaw;
        const fallback = String(fallbackClause || '').trim().replace(/\.+$/, '').trim();
        if (!core || (fallback && core.toLowerCase() === fallback.toLowerCase())) {
            return fallback ? `Ananda ${predicate} dalam ${fallback}.` : '';
        }
        const firstWord = core.split(/\s+/)[0] || '';
        const isAcronym = firstWord.length > 1 && firstWord === firstWord.toUpperCase() && /[A-Z]/.test(firstWord);
        const normalizedCore = isAcronym ? core : (core.charAt(0).toLowerCase() + core.slice(1));
        return `Ananda ${predicate} dalam ${normalizedCore}.`;
    }
    function normalizeEkstraGrade(score = '') {
        const raw = String(score ?? '').trim().toUpperCase();
        if (!raw) return '';
        if (EKSTRA_SCORE_PREDICATES[raw]) return raw;
        if (EKSTRA_PREDICATE_ALIASES[raw]) return EKSTRA_PREDICATE_ALIASES[raw];
        const num = parseInt(raw, 10);
        return NUMERIC_TO_CHARACTER_GRADE[num] || '';
    }
    function getEkstraScorePredicate(score = '') {
        const key = normalizeEkstraGrade(score);
        return EKSTRA_SCORE_PREDICATES[key] || '';
    }
    function extractEkstraShortDesc(rawText = '') {
        return _extractNarrativeShortDesc(rawText);
    }
    function formatEkstraDescription(score = '', rawText = '', eksName = '') {
        const predicate = getEkstraScorePredicate(score);
        const nameText = String(eksName || '').trim();
        return _formatPredicateNarrative(predicate, rawText, nameText ? `mengikuti kegiatan ekstrakurikuler ${nameText}` : '');
    }
    function getCharacterScorePredicate(score) {
        const grade = normalizeCharacterGrade(score);
        return CHARACTER_SCORE_PREDICATES[grade] || '';
    }
    function extractCharacterShortDesc(rawText = '') {
        return _extractNarrativeShortDesc(rawText);
    }
    function formatCharacterDescription(score, rawText = '', indicatorName = '') {
        const predicate = getCharacterScorePredicate(score);
        const aspectText = String(indicatorName || '').trim();
        return _formatPredicateNarrative(predicate, rawText, aspectText ? `aspek ${aspectText}` : '');
    }
    function isAcademicTeachingAssignment(a) {
        if (!a) return false;
        return a.startsWith('GURU_KELAS_') || a.startsWith('GURU_MAPEL_');
    }
    function isTeachingAssignment(a) {
        if (!a) return false;
        const prefixes = ['GURU_KELAS_', 'GURU_MAPEL_', 'TIM_B_INGGRIS'];
        return prefixes.some(prefix => a.startsWith(prefix));
    }
    function isUserUmmi(userOrRole, maybeAssignments) {
        if (!userOrRole) return false;
        const role = typeof userOrRole === 'object' ? userOrRole.role : userOrRole;
        const assigns = typeof userOrRole === 'object' ? getRoleAssignments(userOrRole) : (maybeAssignments || []);
        if (role === ROLES.GURU_UMMI) return true;
        return assigns.some(a => a === 'TIM_UMMI' || a === 'KOORD_UMMI' || (typeof a === 'string' && a.startsWith('GURU_UMMI')));
    }
    function isUserEkstra(userOrRole, maybeAssignments) {
        if (!userOrRole) return false;
        const role = typeof userOrRole === 'object' ? userOrRole.role : userOrRole;
        const assigns = typeof userOrRole === 'object' ? getRoleAssignments(userOrRole) : (maybeAssignments || []);
        if (role === ROLES.GURU_EKSKUL) return true;
        return assigns.some(a => typeof a === 'string' && a.startsWith('GURU_EKSTRA_'));
    }
    function isTeacher(userOrRole) {
        if (!userOrRole) return false;
        const role = typeof userOrRole === 'object' ? userOrRole.role : userOrRole;
        if (role === ROLES.GURU || role === ROLES.GURU_UMMI || role === ROLES.GURU_EKSKUL) return true;
        if (typeof userOrRole === 'object') {
            return getRoleAssignments(userOrRole).some(isTeachingAssignment);
        }
        return false;
    }
    function isGTK(userOrRole) {
        if (!userOrRole) return false;
        const role = typeof userOrRole === 'object' ? userOrRole.role : userOrRole;
        if (!role || role === ROLES.ORTU || role === ROLES.ADMIN || role === ROLES.KOMITE) return false;
        return [ROLES.GURU, ROLES.GURU_UMMI, ROLES.GURU_EKSKUL, ROLES.TENDIK, ROLES.KEPSEK, ROLES.PERSONNEL, ROLES.FINANCE, ROLES.CURRICULUM, ROLES.STUDENT_AFFAIRS, ROLES.FACILITIES, ROLES.IT_ADMIN].includes(role);
    }
    function canAccessPersonalSalarySlip(userOrRole) {
        return isGTK(userOrRole);
    }
    function isUserInRole(user = {}, targetRole = '') {
        if (!targetRole) return true;
        if (!user) return false;
        if (targetRole === ROLES.GURU_UMMI) {
            return isUserUmmi(user);
        }
        if (targetRole === ROLES.GURU_EKSKUL) {
            return isUserEkstra(user);
        }
        if (targetRole === ROLES.GURU) {
            return isTeacher(user);
        }
        return user.role === targetRole;
    }
    function isPureGuruEkstra(userOrRole, maybeAssignments) {
        if (!userOrRole) return false;
        const role = typeof userOrRole === 'object' ? userOrRole.role : userOrRole;
        const assigns = typeof userOrRole === 'object' ? getRoleAssignments(userOrRole) : normalizeAssignments(maybeAssignments || []);
        if (role !== ROLES.GURU_EKSKUL) return false;
        return !assigns.some(isGeneralGtkAssignment) && !assigns.some(a => a === 'TIM_UMMI' || a === 'KOORD_UMMI');
    }
    function isGeneralGtkAssignment(a) {
        if (!a) return false;
        return isAcademicTeachingAssignment(a) || a.startsWith('WAKA_') || a.startsWith('STAF_') || a === 'TIM_IT' || a === 'TIM_B_INGGRIS' || a === 'KEPSEK' || a === 'PENDAMPING';
    }
    function isPureGuruUmmi(userOrRole, maybeAssignments) {
        if (!userOrRole) return false;
        const role = typeof userOrRole === 'object' ? userOrRole.role : userOrRole;
        const assigns = typeof userOrRole === 'object' ? getRoleAssignments(userOrRole) : normalizeAssignments(maybeAssignments || []);
        if (!isUserUmmi(role, assigns)) return false;
        if (role !== ROLES.GURU_UMMI) return false;
        return !assigns.some(isGeneralGtkAssignment);
    }
    function getRoleAssignmentLabel(user = {}) {
        const assignments = getRoleAssignments(user);
        if (!assignments.length) return getRoleLabel(user.role);
        const isPure = isPureGuruEkstra(user.role, assignments);
        const isPureUmmi = isPureGuruUmmi(user.role, assignments);
        const unitLabels = assignments.map((item) => formatAssignmentLabel(item)).join(', ');
        let baseRole = getRoleLabel(user.role);
        if (isPure) baseRole = 'Guru Ekstrakurikuler';
        else if (isPureUmmi) baseRole = 'Guru UMMI';
        return `${baseRole} · ${unitLabels}`;
    }
    function getRoleNav(role, assignments = [], user = null) {
        const isPraSd = Boolean(user && (user.isPraSd || user.status === 'Calon Siswa')) || (typeof Auth !== 'undefined' && Auth.userData && (Auth.userData.isPraSd || Auth.userData.status === 'Calon Siswa'));
        const isAlumni = !isPraSd && (Boolean(user && (user.status === 'Lulus' || user.status === 'Alumni')) || (typeof Auth !== 'undefined' && Auth.userData && (Auth.userData.status === 'Lulus' || Auth.userData.status === 'Alumni')));
        let baseNav = [];
        if (role === ROLES.ORTU && isPraSd) {
            baseNav = [
                { hash: '#/dashboard', icon: 'ph-sparkle', text: 'Dasbor Pra SD' },
                { hash: '#/parent/report-card', icon: 'ph-file-pdf', text: 'Rapor Digital' },
                { hash: '#/student-affairs/leaves', icon: 'ph-calendar-x', text: 'Izin & Sakit' },
                { hash: '#/finance/student-bills', icon: 'ph-receipt', text: 'Biaya & SPP' }
            ];
        } else if (role === ROLES.ORTU && isAlumni) {
            baseNav = [
                { hash: '#/dashboard', icon: 'ph-graduation-cap', text: 'Dasbor Alumni' },
                { hash: '#/parent/report-card', icon: 'ph-file-pdf', text: 'Arsip E-Rapor' },
                { hash: '#/finance/student-bills', icon: 'ph-receipt', text: 'Riwayat Tagihan' }
            ];
        } else {
            baseNav = [...(NAV_ITEMS[role] || [])];
        }
        const isEkstra = isUserEkstra(role, assignments);
        const isPure = isPureGuruEkstra(role, assignments);
        const isPureUmmi = isPureGuruUmmi(role, assignments);
        const isGuru = !isPure && !isPureUmmi && (role === ROLES.GURU || assignments.some(isAcademicTeachingAssignment));
        const isWaliKelas = assignments.some(a => a.startsWith('GURU_KELAS_'));
        const isGuruEkstra = isEkstra;
        const isTimUmmi = isUserUmmi(role, assignments);
        const isTimInggris = assignments.some(a => a === 'TIM_B_INGGRIS');
        const roleBase = [...baseNav];
        const topUngrouped = roleBase.filter((item) => !item.group);
        const roleGrouped = roleBase.filter((item) => item.group);
        if (isGTK(role) && !isPure) {
            topUngrouped.push(...PERSONAL_GTK_NAV.filter((i) => i.hash === '#/attendance'));
        }
        baseNav = [...topUngrouped, ...roleGrouped];
        if (isGuru) {
            baseNav = [...baseNav, ...(NAV_ITEMS['GURU_UMUM'] || [])];
        }
        if (isWaliKelas) {
            baseNav = [...baseNav, ...(NAV_ITEMS['WALI_KELAS'] || [])];
        }
        if (isTimUmmi) {
            baseNav = [...baseNav, ...(NAV_ITEMS['TIM_UMMI'] || [])];
        }
        if (isTimInggris) {
            baseNav = [...baseNav, ...(NAV_ITEMS['TIM_B_INGGRIS'] || [])];
        }
        if (isGuruEkstra) {
            const ekstraNav = (NAV_ITEMS['GURU_EKSTRA'] || []).filter((item) => !(isPure && item.hash === '#/guru/ekstra/dashboard'));
            baseNav = [...baseNav, ...ekstraNav];
        }
        if (role === ROLES.PERSONNEL) baseNav = [...baseNav, ...(NAV_ITEMS['WAKA_HUMAS_PERSONALIA'] || [])];
        if (role === ROLES.FINANCE) baseNav = [...baseNav, ...(NAV_ITEMS['WAKA_KEUANGAN'] || [])];
        if (role === ROLES.CURRICULUM) baseNav = [...baseNav, ...(NAV_ITEMS['WAKA_KURIKULUM'] || [])];
        if (role === ROLES.STUDENT_AFFAIRS) baseNav = [...baseNav, ...(NAV_ITEMS['WAKA_KESISWAAN'] || [])];
        if (role === ROLES.FACILITIES) baseNav = [...baseNav, ...(NAV_ITEMS['WAKA_SARPRAS'] || [])];
        if (role === ROLES.IT_ADMIN) baseNav = [...baseNav, ...(NAV_ITEMS['TIM_IT'] || [])];
        const unitAssignments = normalizeAssignments(assignments);
        const unitNav = unitAssignments.flatMap((unit) => {
            return NAV_ITEMS[unit] || [];
        });
        const personalGtkNav = isGTK(role)
            ? (isPure
                ? [...PURE_EKSTRA_PERSONAL_NAV]
                : PERSONAL_GTK_NAV.filter((i) => i.hash !== '#/attendance' && !(role === ROLES.KEPSEK && i.hash === '#/guru/kpi')))
            : [];
        const merged = [...baseNav, ...unitNav, ...personalGtkNav];
        const primaryDupHashMap = {
            [ROLES.FINANCE]: '#/finance',
            [ROLES.CURRICULUM]: '#/curriculum',
            [ROLES.PERSONNEL]: '#/personnel',
            [ROLES.STUDENT_AFFAIRS]: '#/student-affairs',
            [ROLES.FACILITIES]: '#/facilities'
        };
        const dupDashHash = primaryDupHashMap[role] || '';
        const unique = merged
            .filter((item) => !dupDashHash || item.hash !== dupDashHash)
            .filter((item, index, arr) => arr.findIndex((entry) => entry.hash === item.hash) === index);
        const ungrouped = unique.filter((item) => !item.group);
        const groupedBuckets = new Map();
        unique.filter((item) => item.group).forEach((item) => {
            if (!groupedBuckets.has(item.group)) groupedBuckets.set(item.group, []);
            groupedBuckets.get(item.group).push(item);
        });
        const groupedOrdered = Array.from(groupedBuckets.values()).flat();
        const result = [...ungrouped, ...groupedOrdered];
        result.push({ hash: '#/profile', icon: 'ph-user-circle', text: 'Profil & Biodata', group: 'Akun & Bantuan' });
        result.push({ hash: '#/panduan', icon: 'ph-book-open', text: 'Panduan Aplikasi', group: 'Akun & Bantuan' });
        result.push({ hash: '#/help/report-issue', icon: 'ph-lifebuoy', text: 'Lapor Kendala', group: 'Akun & Bantuan' });
        return result;
    }
    function getRoleBadgeClass(role) {
        switch (role) {
            case ROLES.ADMIN:
                return 'badge-danger';
            case ROLES.KEPSEK:
                return 'badge-warning';
            case ROLES.GURU:
                return 'badge-success';
            case ROLES.GURU_UMMI:
                return 'badge-info';
            case ROLES.GURU_EKSKUL:
                return 'badge-primary';
            case ROLES.TENDIK:
                return 'badge-primary';
            case ROLES.KOMITE:
                return 'badge-info';
            case ROLES.ORTU:
                return 'badge-outline';
            default:
                return 'badge-outline';
        }
    }
    function getAssignmentBadgeClass(assignment) {
        if (!assignment) return 'badge-outline';
        if (assignment.startsWith('WAKA_')) return 'badge-primary';
        if (assignment.startsWith('KOORD_')) return 'badge-warning';
        if (assignment.startsWith('TIM_')) return 'badge-success';
        if (assignment.startsWith('STAF_')) return 'badge-outline';
        if (assignment.startsWith('GURU_KELAS_')) return 'badge-outline';
        if (assignment.startsWith('GURU_EKSTRA_')) return 'badge-outline';
        return 'badge-outline';
    }
    function buildMasterId(prefix = '', label = '', existingMap = {}, maxLen = 48) {
        return S.buildMasterId(prefix, label, existingMap, maxLen);
    }
    function isRandomPushId(id = '') {
        return S.isRandomPushId(id);
    }
    function extractClassIdFromAssignment(code = '') {
        return S.extractClassIdFromAssignment(code);
    }
    function getWaliKelasAssignmentCode(classOrId = '') {
        return S.getWaliKelasAssignmentCode(classOrId);
    }
    function normalizeAssignmentCode(code = '') {
        return S.normalizeAssignmentCode(code);
    }
    function getEkstraAssignmentCode(ekskul = {}) {
        return S.getEkstraAssignmentCode(ekskul);
    }
    function getUserEffectiveAssignments(user = {}, refs = {}) {
        return S.getUserEffectiveAssignments(user, refs);
    }
    function formatAssignmentLabel(code = '', refs = {}) {
        return S.formatAssignmentLabel(code, { unitLabels: UNIT_LABELS, ...refs });
    }
    function getEkstraAssignmentOptions(ekskuls = {}) {
        const byCode = new Map();
        const seenNames = new Set();
        const normalizeName = (txt) => String(txt || '').toLowerCase().replace(/^(pembina|ekskul)\s+/i, '').replace(/[^a-z0-9]/g, '');
        const eksList = toArray(ekskuls);
        eksList.forEach((eks) => {
            const code = getEkstraAssignmentCode(eks);
            const name = String(eks?.name || '').trim();
            const normName = normalizeName(name);
            if (!code || !name) return;
            if (!byCode.has(code) && !seenNames.has(normName)) {
                const label = UNIT_LABELS[code] || (/^(ekskul|pembina)\b/i.test(name) ? name : `Ekskul ${name}`);
                byCode.set(code, label);
                seenNames.add(normName);
            }
        });
        if (!byCode.size) {
            Object.entries(UNIT_LABELS).forEach(([code, label]) => {
                if (!code.startsWith('GURU_EKSTRA_')) return;
                byCode.set(code, label);
            });
        }
        return Array.from(byCode.entries())
            .map(([code, label]) => ({ code, label }))
            .sort((a, b) => a.label.localeCompare(b.label, 'id'));
    }
    function renderAssignmentCheckboxGrid(options = []) {
        return (options || []).map((opt) => `<label class="checkbox-card"><input type="checkbox" value="${escapeHtml(opt.code)}"> <span>${escapeHtml(opt.label)}</span></label>`).join('');
    }
    function getEkstraPembinaCandidates(users = {}, externalPayees = {}) {
        const list = toArray(users)
            .filter((u) => u && u.isActive !== false && (isGTK(u) || isTeacher(u) || isUserEkstra(u)));
        const seenNames = new Set(list.map((u) => cleanPersonName(u.name || u.displayName || '')).filter(Boolean));
        const seenIds = new Set(list.map((u) => u.id).filter(Boolean));
        toArray(externalPayees).forEach((ext) => {
            if (!ext || ext.status === 'Nonaktif') return;
            const extId = ext.id || ext.payeeId;
            if (!extId || seenIds.has(extId)) return;
            if (ext.linkedUserId && seenIds.has(ext.linkedUserId)) return;
            const clean = cleanPersonName(ext.name || '');
            if (clean && seenNames.has(clean)) return;
            seenIds.add(extId);
            if (clean) seenNames.add(clean);
            list.push({
                id: extId,
                name: ext.name || extId,
                displayName: ext.name || extId,
                role: ROLES.GURU_EKSKUL,
                jabatan: ext.specialty ? `Pembina Eksternal (${ext.specialty})` : 'Pembina Eksternal',
                isExternalPayee: true,
                externalPayee: ext
            });
        });
        return list.sort((a, b) => (a.name || a.displayName || '').localeCompare(b.name || b.displayName || '', 'id'));
    }
    const S = typeof window !== 'undefined' && window.MusadaSSOT ? window.MusadaSSOT : {};
    const isActiveStudent = (st) => S.isActiveStudent(st);
    const normalizePeriodYear = (y) => S.normalizePeriodYear(y);
    const normalizeSemesterCode = (s) => S.normalizeSemesterCode(s);
    const getPeriodPathKey = (y, s) => S.getPeriodPathKey(y, s);
    const getSemesterDateRange = (y, s) => S.getSemesterDateRange(y, s);
    const getAcademicScorePredicate = (sc) => S.getAcademicScorePredicate(sc);
    const SUBJECT_CATEGORIES = S.SUBJECT_CATEGORIES || {};
    const normalizeSubjectCategory = (c) => S.normalizeSubjectCategory(c);
    const getSubjectCategoryMeta = (c) => S.getSubjectCategoryMeta(c);
    const normalizeSubjectCode = (c) => S.normalizeSubjectCode(c);
    const resolveSubjectCode = (s) => S.resolveSubjectCode(s);
    const resolveRaporSubjects = (subs, cls, grades, opts) => S.resolveRaporSubjects(subs, cls, grades, opts);
    const normalizeNis = (v) => S.normalizeNis(v);
    const getStudentUid = (v) => S.getStudentUid(v);
    const getStudentEmail = (v) => S.getStudentEmail(v);
    const resolveStudentLoginEmail = (v) => S.resolveStudentLoginEmail(v);
    const extractStudentNisFromEmail = (v) => S.extractStudentNisFromEmail(v);
    const formatStudentBirthDatePassword = (v) => S.formatStudentBirthDatePassword(v);
    const getStudentDefaultPassword = (b) => S.getStudentDefaultPassword(b);
    const cleanPersonName = (v) => S.cleanPersonName(v);
    const formatPersonTitleCase = (v) => S.formatPersonTitleCase(v);
    const formatSchoolName = (v) => S.formatSchoolName(v);
    const formatTitleCase = (v) => S.formatTitleCase(v);
    const formatSentenceCase = (v) => S.formatSentenceCase(v);
    const INPUT_CASING_RULES = S.INPUT_CASING_RULES || {};
    const resolveFieldCasingMode = (el, ctx) => S.resolveFieldCasingMode(el, ctx);
    const normalizeFieldValueByMode = (m, v) => S.normalizeFieldValueByMode(m, v);
    const INPUT_NUMERIC_RULES = S.INPUT_NUMERIC_RULES || [];
    const resolveNumericFieldRule = (el) => S.resolveNumericFieldRule(el);
    const sanitizeNumericValue = (v, r) => S.sanitizeNumericValue(v, r);
    const validateNumericFieldValue = (v, r, lbl) => S.validateNumericFieldValue(v, r, lbl);
    const validateNumericRecord = (rec, lbls) => S.validateNumericRecord(rec, lbls);
    const installGlobalInputCasing = (r) => S.installInputCasing(r);
    const getGtkUid = (v) => S.getGtkUid(v);
    const getGtkEmpId = (v) => S.getGtkEmpId(v);
    const getDefaultEmailFromUid = (v) => S.getDefaultEmailFromUid(v);
    const formatClassLabelFromId = (c, st, cm) => S.formatClassLabelFromId(c, st, cm);
    const normalizePublicImageUrl = (u, sz, fb) => S.normalizePublicImageUrl(u, sz, fb);
    const normalizeGraduationYear = (v) => S.normalizeGraduationYear(v);
    const normalizeGtkEducation = (v) => S.normalizeGtkEducation(v);
    const padRtRwNumber = (v) => S.padRtRwNumber(v);
    const formatRtRw = (rt, rw) => S.formatRtRw(rt, rw);
    const normalizeGtkAddress = (v) => S.normalizeGtkAddress(v);
    const normalizePlaceName = (v) => S.normalizePlaceName(v);
    const formatIndonesianRegionLabel = (t, v) => S.formatIndonesianRegionLabel(t, v);
    const normalizeAddressDetail = (d) => S.normalizeAddressDetail(d);
    const composeIndonesianAddress = (d) => S.composeIndonesianAddress(d);
    const getGtkHierarchyRank = (e, u) => S.getGtkHierarchyRank(e, u);
    const compareGtkHierarchy = (a, b, um) => S.compareGtkHierarchy(a, b, um);
    const buildLibraryMemberPayload = (t, e, id, cm) => S.buildLibraryMemberPayload(t, e, id, cm);
    const buildGtkPublicRecord = (empId, emp, u) => S.buildGtkPublicRecord(empId, emp, u);
    const DAPODIK_OPTIONS = S.DAPODIK_OPTIONS || {};
    const GTK_SELF_EDITABLE_FIELDS = S.GTK_SELF_EDITABLE_FIELDS || [];
    const STUDENT_DAPODIK_FIELDS = S.STUDENT_DAPODIK_FIELDS || [];
    function getStudentNis(student = {}) {
        if (!student) return '';
        return normalizeNis(student.nis || student.noInduk || student.nomorInduk || '');
    }
    function getStudentNisn(student = {}) {
        if (!student) return '';
        return String(student.nisn || '').trim();
    }
    function formatStudentIdentity(student = {}, format = 'inline') {
        const nis = getStudentNis(student);
        const nisn = getStudentNisn(student);
        if (format === 'slash') {
            if (nis && nisn) return `${nis} / ${nisn}`;
            return nis || nisn || '-';
        }
        if (format === 'nis-only') {
            return nis || '-';
        }
        if (format === 'nisn-only') {
            return nisn || '-';
        }
        return `NIS: ${escapeHtml(nis || '-')} · NISN: ${escapeHtml(nisn || '-')}`;
    }
    function getClassPhase(classroom = {}, format = 'letter') {
        let phase = '';
        if (classroom && classroom.phase && typeof classroom.phase === 'string' && classroom.phase.trim() !== '' && classroom.phase.trim() !== '-') {
            phase = classroom.phase.trim();
        } else {
            const raw = String((classroom && (classroom.name || classroom.id)) || '').trim();
            const match = raw.match(/CLASS_(\d)_/) || raw.match(/(?:^|\bKELAS\s*)([1-6])(?:\b|[A-Z])/i);
            if (match) {
                const grade = parseInt(match[1], 10);
                if (grade === 1 || grade === 2) phase = 'A';
                else if (grade === 3 || grade === 4) phase = 'B';
                else if (grade === 5 || grade === 6) phase = 'C';
            }
        }
        if (!phase || phase === '-') return '-';
        if (format === 'full') {
            return phase.startsWith('Fase ') ? phase : `Fase ${phase}`;
        }
        return phase.replace(/^Fase\s+/i, '');
    }
    const PAYROLL_CUTOFF_START = 29;
    const PAYROLL_CUTOFF_END = 28;
    function parseLocalDateStr(dateStr = '') {
        const m = String(dateStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return null;
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }
    function getAttendanceGeofence(rulesOrSettings = null) {
        const rules = rulesOrSettings?.attendanceRules || rulesOrSettings || {};
        const geo = rules.geofence || {};
        const lat = Number(geo.lat);
        const lng = Number(geo.lng);
        const radiusMeters = Number(geo.radiusMeters);
        const maxAccuracyMeters = Number(geo.maxAccuracyMeters);
        return {
            lat: Number.isFinite(lat) && Math.abs(lat) > 0.1 ? lat : SCHOOL_GEOFENCE.lat,
            lng: Number.isFinite(lng) && Math.abs(lng) > 0.1 ? lng : SCHOOL_GEOFENCE.lng,
            radiusMeters: Number.isFinite(radiusMeters) && radiusMeters >= 10 ? radiusMeters : SCHOOL_GEOFENCE.radiusMeters,
            maxAccuracyMeters: Number.isFinite(maxAccuracyMeters) && maxAccuracyMeters >= 20 ? maxAccuracyMeters : SCHOOL_GEOFENCE.maxAccuracyMeters
        };
    }
    function getPayrollCutoffConfig(rulesOrSettings = null) {
        const rules = rulesOrSettings?.attendanceRules || rulesOrSettings || {};
        const rawStart = Number(rules.payrollCutoffStart);
        const rawEnd = Number(rules.payrollCutoffEnd);
        const startDay = Number.isInteger(rawStart) && rawStart >= 1 && rawStart <= 28 ? rawStart : PAYROLL_CUTOFF_START;
        const endDay = Number.isInteger(rawEnd) && rawEnd >= 1 && rawEnd <= 31 ? rawEnd : PAYROLL_CUTOFF_END;
        return { startDay, endDay };
    }
    function getPayrollCutoffRange(refDate, rulesOrSettings = null) {
        const d = refDate ? new Date(refDate) : new Date();
        const y = d.getFullYear();
        const m = d.getMonth();
        const day = d.getDate();
        const { startDay, endDay } = getPayrollCutoffConfig(rulesOrSettings);
        let sD, eD;
        if (startDay === 1 && endDay >= 28) {
            sD = new Date(y, m, 1);
            eD = new Date(y, m + 1, 0);
        } else if (day <= endDay) {
            sD = new Date(y, m - 1, startDay);
            eD = new Date(y, m, Math.min(endDay, new Date(y, m + 1, 0).getDate()));
        } else {
            sD = new Date(y, m, startDay);
            eD = new Date(y, m + 1, Math.min(endDay, new Date(y, m + 2, 0).getDate()));
        }
        const pad = (n) => String(n).padStart(2, '0');
        return {
            periodKey: `${eD.getFullYear()}-${pad(eD.getMonth() + 1)}`,
            startStr: `${sD.getFullYear()}-${pad(sD.getMonth() + 1)}-${pad(sD.getDate())}`,
            endStr: `${eD.getFullYear()}-${pad(eD.getMonth() + 1)}-${pad(eD.getDate())}`,
            monthLabel: `${eD.toLocaleString('id-ID', { month: 'long' })} ${eD.getFullYear()}`,
            cutoffLabel: `${sD.getDate()} ${sD.toLocaleString('id-ID', { month: 'short' })} ${sD.getFullYear()} s/d ${eD.getDate()} ${eD.toLocaleString('id-ID', { month: 'short' })} ${eD.getFullYear()}`,
            startDay,
            endDay,
            sD,
            eD
        };
    }
    function getPayrollCutoffRangeFromPeriodKey(periodKey = '', rulesOrSettings = null) {
        const m = String(periodKey || '').trim().match(/^(\d{4})-(\d{2})$/);
        if (!m) return getPayrollCutoffRange(new Date(), rulesOrSettings);
        const year = parseInt(m[1], 10);
        const monthIdx = parseInt(m[2], 10) - 1;
        const { endDay } = getPayrollCutoffConfig(rulesOrSettings);
        const maxDay = new Date(year, monthIdx + 1, 0).getDate();
        const refDate = new Date(year, monthIdx, Math.min(endDay, maxDay));
        return getPayrollCutoffRange(refDate, rulesOrSettings);
    }
    function getDefaultSalaryPeriodKey(refDate = null) {
        const d = refDate ? new Date(refDate) : new Date();
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    }
    function summarizePayrollAttendanceRange(options = {}) {
        const opts = options || {};
        const attendanceRules = opts.attendanceRules || null;
        const fallbackCutoff = getPayrollCutoffRange(new Date(), attendanceRules);
        const startStr = /^\d{4}-\d{2}-\d{2}$/.test(String(opts.startStr || '').trim()) ? String(opts.startStr).trim() : fallbackCutoff.startStr;
        const endStr = /^\d{4}-\d{2}-\d{2}$/.test(String(opts.endStr || '').trim()) ? String(opts.endStr).trim() : fallbackCutoff.endStr;
        const sD = parseLocalDateStr(startStr) || fallbackCutoff.sD;
        const eD = parseLocalDateStr(endStr) || fallbackCutoff.eD;
        const todayStr = getLocalDateStr(new Date());
        const isUmmi = typeof opts.isUmmi === 'boolean' ? opts.isUmmi : isPureGuruUmmi(opts.user);
        const rangeAttData = opts.rangeAttData || {};
        const uid = opts.userId || (opts.user && (opts.user.id || opts.user.uid)) || '';
        const pad = (n) => String(n).padStart(2, '0');
        let fullPeriodWorkDays = 0;
        let elapsedWorkDays = 0;
        let onTime = 0;
        let late = 0;
        let pembinaanCount = 0;
        const cur = new Date(sD.getFullYear(), sD.getMonth(), sD.getDate());
        while (cur <= eD) {
            const curDateStr = `${cur.getFullYear()}-${pad(cur.getMonth() + 1)}-${pad(cur.getDate())}`;
            const rec = uid && rangeAttData[curDateStr] ? (rangeAttData[curDateStr][uid] || null) : null;
            const calSched = getAttendanceSchedule(attendanceRules, isUmmi, curDateStr, null);
            const isWorkDay = Boolean(calSched && !calSched.isOff && !calSched.isCustom && !calSched.isOptional);
            if (isWorkDay) {
                fullPeriodWorkDays++;
                if (curDateStr <= todayStr) {
                    elapsedWorkDays++;
                }
                if (rec) {
                    if (rec.status === 'official_duty' || rec.leave_type === 'dinas') {
                        onTime++;
                    } else if (rec.time_in) {
                        const evalSched = getAttendanceSchedule(attendanceRules, isUmmi, curDateStr, rec);
                        const isLate = isAttendanceLate(rec.time_in, evalSched, rec);
                        if (isLate) late++;
                        else onTime++;
                    }
                }
            } else if (calSched && !calSched.isOff && (calSched.isCustom || calSched.isOptional)) {
                if (rec && (rec.time_in || rec.status === 'official_duty' || rec.leave_type === 'dinas')) {
                    pembinaanCount++;
                }
            }
            cur.setDate(cur.getDate() + 1);
        }
        const isOngoing = startStr <= todayStr && endStr > todayStr;
        const workDays = endStr < todayStr ? fullPeriodWorkDays : (startStr > todayStr ? 0 : (isOngoing ? elapsedWorkDays : fullPeriodWorkDays));
        const totalHadir = onTime + late;
        const pct = workDays > 0 ? Math.min(100, Math.round((totalHadir / workDays) * 100)) : 100;
        return {
            startStr,
            endStr,
            isUmmi,
            isOngoing,
            fullPeriodWorkDays,
            elapsedWorkDays,
            workDays,
            onTime,
            late,
            totalHadir,
            pembinaanCount,
            pct
        };
    }
    function getAttendanceGradeMeta(score) {
        const s = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
        if (s >= 91) {
            return {
                score: s,
                grade: 'A',
                keterangan: 'Ayo Istiqomah dalam Kebaikan',
                badgeClass: 'att-grade-badge--a',
                progressBarClass: 'att-grade-progress-bar--a',
                tagClass: 'att-keterangan-tag--a',
                tone: 'success',
                isWarning: false
            };
        }
        if (s >= 81) {
            return {
                score: s,
                grade: 'B',
                keterangan: 'Ayo tingkatkan Nilaimu',
                badgeClass: 'att-grade-badge--b',
                progressBarClass: 'att-grade-progress-bar--b',
                tagClass: 'att-keterangan-tag--b',
                tone: 'primary',
                isWarning: false
            };
        }
        if (s >= 71) {
            return {
                score: s,
                grade: 'C',
                keterangan: 'Peringatan Lisan',
                badgeClass: 'att-grade-badge--c',
                progressBarClass: 'att-grade-progress-bar--c',
                tagClass: 'att-keterangan-tag--c',
                tone: 'warning',
                isWarning: true,
                warningLevel: 'Peringatan Lisan'
            };
        }
        if (s >= 51) {
            return {
                score: s,
                grade: 'D',
                keterangan: 'Peringatan Tertulis',
                badgeClass: 'att-grade-badge--d',
                progressBarClass: 'att-grade-progress-bar--d',
                tagClass: 'att-keterangan-tag--d',
                tone: 'danger',
                isWarning: true,
                warningLevel: 'Peringatan Tertulis'
            };
        }
        return {
            score: s,
            grade: 'E',
            keterangan: 'Surat Peringatan',
            badgeClass: 'att-grade-badge--e',
            progressBarClass: 'att-grade-progress-bar--e',
            tagClass: 'att-keterangan-tag--e',
            tone: 'danger',
            isWarning: true,
            warningLevel: 'Surat Peringatan'
        };
    }
    function calculateAttendanceGrade(records = [], options = {}) {
        const opts = options || {};
        const periodType = opts.periodType === 'calendar_month' ? 'calendar_month' : 'cutoff';
        const refDate = opts.refDate ? (opts.refDate instanceof Date ? opts.refDate : new Date(opts.refDate)) : new Date();
        const isUmmi = Boolean(opts.isUmmi);
        const attendanceRules = opts.attendanceRules || null;
        const maxSurplusPerDay = Number.isFinite(opts.maxSurplusPerDay) ? opts.maxSurplusPerDay : 15;
        const pad = (n) => String(n).padStart(2, '0');
        let sD, eD, periodLabel, monthLabel;
        if (periodType === 'calendar_month') {
            const y = refDate.getFullYear();
            const m = refDate.getMonth();
            sD = new Date(y, m, 1);
            eD = new Date(y, m + 1, 0);
            monthLabel = `${refDate.toLocaleString('id-ID', { month: 'long' })} ${refDate.getFullYear()}`;
            periodLabel = `1 ${sD.toLocaleString('id-ID', { month: 'short' })} ${sD.getFullYear()} s/d ${eD.getDate()} ${eD.toLocaleString('id-ID', { month: 'short' })} ${eD.getFullYear()}`;
        } else {
            const cutoff = getPayrollCutoffRange(refDate, attendanceRules);
            sD = cutoff.sD;
            eD = cutoff.eD;
            periodLabel = cutoff.cutoffLabel;
            monthLabel = cutoff.monthLabel;
        }
        const startDateStr = `${sD.getFullYear()}-${pad(sD.getMonth() + 1)}-${pad(sD.getDate())}`;
        const endDateStr = `${eD.getFullYear()}-${pad(eD.getMonth() + 1)}-${pad(eD.getDate())}`;
        const today = new Date();
        const todayStr = getLocalDateStr ? getLocalDateStr(today) : `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
        const academicYear = opts.academicYear || DEFAULT_SETTINGS.currentAcademicYear;
        const yearRange = getAcademicYearDateRange(academicYear);
        const recordMap = {};
        if (Array.isArray(records)) {
            records.forEach((r) => {
                if (r && r.date && (!opts.academicYear || (r.date >= yearRange.startDateStr && r.date <= yearRange.endDateStr))) {
                    recordMap[r.date] = r;
                }
            });
        }
        let totalEffectiveDays = 0;
        let elapsedEffectiveDays = 0;
        let presentCount = 0;
        let onTimeInCount = 0;
        let onTimeOutCount = 0;
        let lateCount = 0;
        let earlyLeaveCount = 0;
        let alphaCount = 0;
        let personalPermitCount = 0;
        let officialDutyCount = 0;
        let totalPunctualityMin = 0;
        let totalPembinaanDays = 0;
        let elapsedPembinaanDays = 0;
        let attendedPembinaanCount = 0;
        const dailyBreakdown = [];
        const nowWibTimeStr = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).format(today);
        const cur = new Date(sD.getFullYear(), sD.getMonth(), sD.getDate());
        while (cur <= eD) {
            const curDateStr = `${cur.getFullYear()}-${pad(cur.getMonth() + 1)}-${pad(cur.getDate())}`;
            const isFuture = curDateStr > todayStr;
            const isToday = curDateStr === todayStr;
            const rec = recordMap[curDateStr] || null;
            const calSched = getAttendanceSchedule(attendanceRules, isUmmi, curDateStr, null);
            const sched = calSched.isOff ? calSched : getAttendanceSchedule(attendanceRules, isUmmi, curDateStr, rec);
            if (sched.isOff) {
                cur.setDate(cur.getDate() + 1);
                continue;
            }
            if (sched.isCustom || sched.isOptional) {
                const isAttendedPem = Boolean(rec && (rec.time_in || rec.status === 'official_duty' || rec.leave_type === 'dinas' || rec.attendance_type === 'custom'));
                const isMandatoryPem = sched.isCustom && !sched.isOptional;
                if (isMandatoryPem || isAttendedPem) {
                    totalPembinaanDays++;
                    if (!isFuture) elapsedPembinaanDays++;
                }
                if (isAttendedPem) {
                    attendedPembinaanCount++;
                }
                if (isMandatoryPem || isAttendedPem) {
                    dailyBreakdown.push({ date: curDateStr, status: isAttendedPem ? 'present_custom' : 'absent_custom', activity: sched.customActivity || sched.overrideTitle || (sched.isOptional ? 'Pembinaan Rutin' : 'Kajian/Pelatihan') });
                }
                cur.setDate(cur.getDate() + 1);
                continue;
            }
            totalEffectiveDays++;
            if (!isFuture) {
                elapsedEffectiveDays++;
            }
            if (rec && (rec.status === 'official_duty' || rec.leave_type === 'dinas')) {
                officialDutyCount++;
                presentCount++;
                onTimeInCount++;
                onTimeOutCount++;
                dailyBreakdown.push({ date: curDateStr, status: 'official_duty', minutesDelta: 0 });
            } else if (rec && rec.time_in) {
                presentCount++;
                const evalSched = calSched.source === 'override' ? calSched : sched;
                const lateEval = evaluateAttendanceLateness(rec.time_in, evalSched, rec);
                const limitIn = String(evalSched.inEnd || (isUmmi ? '07:15' : '06:45')).replace('.', ':');
                const inMin = timeToMinutes(String(rec.time_in).replace('.', ':'));
                const limInMin = timeToMinutes(limitIn);
                let delta = 0;
                if (!lateEval.isLate) {
                    delta = (inMin !== null && limInMin !== null && inMin <= limInMin)
                        ? Math.min(limInMin - inMin, maxSurplusPerDay)
                        : 0;
                    totalPunctualityMin += delta;
                    onTimeInCount++;
                } else {
                    delta = -lateEval.lateMinutes;
                    totalPunctualityMin += delta;
                    lateCount++;
                }
                const limitOut = String(evalSched.outStart || (isUmmi ? '12:30' : '14:30')).replace('.', ':');
                if (rec.time_out) {
                    const outMin = timeToMinutes(String(rec.time_out).replace('.', ':'));
                    const limOutMin = timeToMinutes(limitOut);
                    const isExcusedAppeal = rec.appeal_status === 'approved' || rec.appeal_status === 'accepted' || rec.appeal_status === 'tolerated';
                    if (isExcusedAppeal || evalSched.noLatePenalty || (outMin !== null && limOutMin !== null && outMin >= limOutMin)) {
                        onTimeOutCount++;
                    } else {
                        earlyLeaveCount++;
                        onTimeOutCount += 0.5;
                    }
                } else if (isToday && nowWibTimeStr < limitOut) {
                    onTimeOutCount++;
                }
                dailyBreakdown.push({ date: curDateStr, status: 'present', minutesDelta: delta, time_in: rec.time_in, time_out: rec.time_out });
            } else if (rec && (rec.leave_type === 'pribadi' || rec.status === 'permit')) {
                if (!isFuture) {
                    personalPermitCount++;
                }
                dailyBreakdown.push({ date: curDateStr, status: 'permit_personal', minutesDelta: 0 });
            } else if (rec && (rec.status === 'sick' || rec.leave_type === 'sakit' || rec.status === 'leave')) {
                dailyBreakdown.push({ date: curDateStr, status: 'excused', minutesDelta: 0 });
            } else {
                if (!isFuture && !isToday) {
                    alphaCount++;
                    dailyBreakdown.push({ date: curDateStr, status: 'alpha', minutesDelta: 0 });
                } else if (isToday) {
                    const limitIn = String(sched.inEnd || (isUmmi ? '07:15' : '06:45')).replace('.', ':');
                    if (nowWibTimeStr > limitIn) {
                        alphaCount++;
                        dailyBreakdown.push({ date: curDateStr, status: 'alpha_today', minutesDelta: 0 });
                    } else {
                        dailyBreakdown.push({ date: curDateStr, status: 'waiting_today', minutesDelta: 0 });
                    }
                } else {
                    dailyBreakdown.push({ date: curDateStr, status: 'upcoming', minutesDelta: 0 });
                }
            }
            cur.setDate(cur.getDate() + 1);
        }
        const evaluatedDays = endDateStr <= todayStr ? totalEffectiveDays : Math.max(1, elapsedEffectiveDays);
        let teachingAttendancePercent = 100;
        if (evaluatedDays > 0) {
            teachingAttendancePercent = Math.max(0, Math.min(100, Math.round(((presentCount) / evaluatedDays) * 1000) / 10));
        }
        const teachingAttendanceMeta = getAttendanceGradeMeta(teachingAttendancePercent);
        let punctualityPercent = presentCount > 0 ? 100 : (evaluatedDays === 0 ? 100 : 0);
        if (presentCount > 0) {
            const inRate = (onTimeInCount / presentCount) * 100;
            const outRate = (onTimeOutCount / presentCount) * 100;
            const calcPunct = (inRate * 0.5) + (outRate * 0.5);
            punctualityPercent = Math.max(0, Math.min(100, Math.round(calcPunct * 10) / 10));
        }
        const punctualityMeta = getAttendanceGradeMeta(punctualityPercent);
        let pembinaanPercent = 100;
        const evaluatedPembinaan = Math.max(0, elapsedPembinaanDays);
        if (evaluatedPembinaan > 0) {
            pembinaanPercent = Math.max(0, Math.min(100, Math.round((attendedPembinaanCount / evaluatedPembinaan) * 1000) / 10));
        }
        const pembinaanMeta = getAttendanceGradeMeta(pembinaanPercent);
        const overallScore = Math.max(0, Math.min(100, Math.round(((teachingAttendancePercent * 0.40) + (punctualityPercent * 0.40) + (pembinaanPercent * 0.20)) * 10) / 10));
        const overallMeta = getAttendanceGradeMeta(overallScore);
        const punctualitySign = totalPunctualityMin > 0 ? '+' : '';
        const punctualityLabel = `${punctualitySign}${totalPunctualityMin} mnt`;
        const avgPunctuality = presentCount > 0 ? Math.round((totalPunctualityMin / presentCount) * 10) / 10 : 0;
        const isPoorGrade = overallMeta.isWarning || alphaCount >= 2;
        let warningTitle = '';
        let warningText = '';
        if (isPoorGrade) {
            if (overallMeta.grade === 'E') {
                warningTitle = 'Peringatan Disiplin Kritis (Surat Peringatan)';
                warningText = `Nilai evaluasi kedisiplinan Anda ${overallScore.toFixed(1)} (Grade E — Surat Peringatan). Rincian: Hadir Mengajar ${teachingAttendancePercent.toFixed(1)}%, Ketepatan Waktu ${punctualityPercent.toFixed(1)}%, Pembinaan Musada/PCM/PDM ${pembinaanPercent.toFixed(1)}%. Segera temui Waka Personalia.`;
            } else if (overallMeta.grade === 'D') {
                warningTitle = 'Peringatan Evaluasi Kehadiran (Peringatan Tertulis)';
                warningText = `Nilai evaluasi kedisiplinan Anda ${overallScore.toFixed(1)} (Grade D — Peringatan Tertulis). Rincian: Hadir Mengajar ${teachingAttendancePercent.toFixed(1)}%, Ketepatan Waktu ${punctualityPercent.toFixed(1)}%, Pembinaan Musada/PCM/PDM ${pembinaanPercent.toFixed(1)}%. Mohon tingkatkan disiplin kehadiran.`;
            } else if (overallMeta.grade === 'C') {
                warningTitle = 'Peringatan Evaluasi Kehadiran (Peringatan Lisan)';
                warningText = `Nilai evaluasi kedisiplinan Anda ${overallScore.toFixed(1)} (Grade C — Peringatan Lisan). Rincian: Hadir Mengajar ${teachingAttendancePercent.toFixed(1)}%, Ketepatan Waktu ${punctualityPercent.toFixed(1)}%, Pembinaan Musada/PCM/PDM ${pembinaanPercent.toFixed(1)}%. Mohon perbaiki ketepatan waktu dan kehadiran.`;
            } else {
                warningTitle = 'Peringatan Evaluasi Kehadiran';
                warningText = `Terdapat ${alphaCount} catatan ketidakhadiran (alpha). Rincian: Hadir Mengajar ${teachingAttendancePercent.toFixed(1)}%, Ketepatan Waktu ${punctualityPercent.toFixed(1)}%, Pembinaan Musada/PCM/PDM ${pembinaanPercent.toFixed(1)}%.`;
            }
        }
        return {
            periodType,
            periodLabel,
            monthLabel,
            startDateStr,
            endDateStr,
            totalEffectiveDays,
            elapsedEffectiveDays,
            evaluatedDays,
            presentCount,
            onTimeCount: onTimeInCount,
            onTimeInCount,
            onTimeOutCount,
            lateCount,
            earlyLeaveCount,
            alphaCount,
            personalPermitCount,
            officialDutyCount,
            totalPembinaanDays,
            elapsedPembinaanDays,
            attendedPembinaanCount,
            overallScore,
            overallMeta,
            overallGrade: overallMeta.grade,
            overallKeterangan: overallMeta.keterangan,
            overallBadgeClass: overallMeta.badgeClass,
            overallProgressBarClass: overallMeta.progressBarClass,
            overallTagClass: overallMeta.tagClass,
            teachingAttendancePercent,
            teachingAttendanceGrade: teachingAttendanceMeta.grade,
            teachingAttendanceNote: teachingAttendanceMeta.keterangan,
            teachingAttendanceBadgeClass: teachingAttendanceMeta.badgeClass,
            teachingAttendanceTagClass: teachingAttendanceMeta.tagClass,
            punctualityPercent,
            punctualityGrade: punctualityMeta.grade,
            punctualityNote: punctualityMeta.keterangan,
            punctualityBadgeClass: punctualityMeta.badgeClass,
            punctualityTagClass: punctualityMeta.tagClass,
            pembinaanPercent,
            pembinaanGrade: pembinaanMeta.grade,
            pembinaanNote: pembinaanMeta.keterangan,
            pembinaanBadgeClass: pembinaanMeta.badgeClass,
            pembinaanTagClass: pembinaanMeta.tagClass,
            attendancePercent: overallScore,
            attendanceGrade: overallMeta.grade,
            attendanceGradeClass: overallMeta.badgeClass,
            progressBarClass: overallMeta.progressBarClass,
            totalPunctualityMin,
            punctualityLabel: `${punctualityPercent.toFixed(1)}%`,
            avgPunctuality,
            dailyBreakdown,
            academicYear,
            academicYearRange: yearRange,
            isPoorGrade,
            warningTitle,
            warningText
        };
    }
    function resolveSalarySlipData(user, empProfile = {}, matchedSalary = null, attStats = {}, context = {}) {
        const payrollProfile = context.payrollProfile || {};
        const isUmmi = payrollProfile.salaryGroup ? payrollProfile.salaryGroup === 'ummi' : isPureGuruUmmi(user);
        const isEkstra = payrollProfile.salaryGroup ? payrollProfile.salaryGroup === 'ekskul' : isPureGuruEkstra(user);
        const isTendik = Boolean(user && user.role === ROLES.TENDIK);
        const name = (user && user.name) || empProfile.name || (user && user.displayName) || 'Pegawai';
        const nbm = empProfile.nbm || empProfile.nuptk || (user && (user.nbm || user.nuptk || user.nip)) || '-';
        let position = 'Guru Kelas/Mapel';
        let empStatus = 'GTY';
        if (isUmmi) {
            position = empProfile.structuralAmanah || empProfile.position || (user && user.jabatan) || 'Guru BTQ Ummi';
            empStatus = empProfile.employmentStatus || (user && user.employmentStatus) || 'Guru Honorer Ummi';
        } else if (isEkstra) {
            position = empProfile.structuralAmanah || empProfile.position || (user && user.jabatan) || 'Pembina Ekstrakurikuler';
            empStatus = empProfile.employmentStatus || (user && user.employmentStatus) || 'Pembina Ekstrakurikuler';
        } else if (isTendik) {
            position = empProfile.structuralAmanah || empProfile.position || (user && (user.position || user.jabatan)) || 'Tenaga Kependidikan';
            empStatus = empProfile.employmentStatus || (user && user.employmentStatus) || 'Tenaga Kependidikan';
        } else {
            position = empProfile.structuralAmanah || empProfile.position || (user && (user.position || user.jabatan)) || 'Guru Kelas/Mapel';
            empStatus = empProfile.employmentStatus || (user && user.employmentStatus) || 'GTY';
        }
        const totalPresent = Number(attStats.totalPresent || 0);
        const onTimeCount = Number(attStats.onTimeCount || 0);
        const lateCount = Number(attStats.lateCount || 0);
        const totalWorkDays = Number(attStats.totalWorkDays || 0);
        const cfg = S.normalizePayrollConfig ? S.normalizePayrollConfig(context.payrollConfig || {}) : { rates: {} };
        const buildRowsFromCalc = (c, mRec = null) => {
            const pDays = mRec && mRec.presentDays !== undefined ? Number(mRec.presentDays) : Number(c.presentDays || totalPresent || 0);
            const oDays = mRec && mRec.onTimeDays !== undefined ? Number(mRec.onTimeDays) : Number(c.onTimeDays || onTimeCount || 0);
            const golongan = (mRec && mRec.golongan) || c.golongan || empProfile.golongan || '-';
            const functionalSalary = Number(mRec && mRec.functionalSalary !== undefined ? mRec.functionalSalary : (c.functionalSalary ?? (mRec ? mRec.basicSalary : 0)));
            const structuralSalary = Number(mRec && mRec.structuralSalary !== undefined ? mRec.structuralSalary : (c.structuralSalary || 0));
            const overloadSalary = Number(mRec && mRec.overloadSalary !== undefined ? mRec.overloadSalary : (c.overloadSalary || 0));
            const excessHours = Number(mRec && mRec.excessHours !== undefined ? mRec.excessHours : (c.excessHours || 0));
            const healthAllowance = Number(mRec && mRec.healthAllowance !== undefined ? mRec.healthAllowance : (c.healthAllowance || 0));
            const familyAllowance = Number(mRec && mRec.familyAllowance !== undefined ? mRec.familyAllowance : (c.familyAllowance || 0));
            const transportTotal = Number(mRec && mRec.transportTotal !== undefined ? mRec.transportTotal : (c.transportTotal || 0));
            const onTimeTotal = Number(mRec && mRec.onTimeTotal !== undefined ? mRec.onTimeTotal : (c.onTimeTotal || 0));
            const ekstraHonor = Number(mRec && mRec.ekstraHonor !== undefined ? mRec.ekstraHonor : (c.ekstraHonor || 0));
            const tahfidzHonor = Number(mRec && mRec.tahfidzHonor !== undefined ? mRec.tahfidzHonor : (c.tahfidzHonor || 0));
            const otherAllowance = Number(mRec && mRec.otherAllowance !== undefined ? mRec.otherAllowance : (c.otherAllowance || 0));
            const otherAllowanceNote = String((mRec && mRec.otherAllowanceNote) || c.otherAllowanceNote || '').trim();
            const uigDeduction = Number(mRec && mRec.uigDeduction !== undefined ? mRec.uigDeduction : (c.uigDeduction || 0));
            const uigPercent = Number(mRec && mRec.uigPercent !== undefined ? mRec.uigPercent : (c.uigPercent ?? cfg.rates?.uigPercent ?? 1));
            const bpjsDeduction = Number(mRec && mRec.bpjsDeduction !== undefined ? mRec.bpjsDeduction : (c.bpjsDeduction || 0));
            const installmentDeduction = Number(mRec && mRec.installmentDeduction !== undefined ? mRec.installmentDeduction : (c.installmentDeduction || 0));
            const otherDeduction = Number(mRec && mRec.otherDeduction !== undefined ? mRec.otherDeduction : (c.otherDeduction || 0));
            const otherDeductionNote = String((mRec && mRec.otherDeductionNote) || c.otherDeductionNote || '').trim();
            const incomeItems = [];
            if (!isEkstra || functionalSalary > 0) {
                incomeItems.push({ label: `Gaji Fungsional${golongan && golongan !== '-' ? ` (Gol. ${golongan})` : ''}`, amount: functionalSalary });
            }
            if (structuralSalary > 0) incomeItems.push({ label: 'Gaji Struktural / Tugas Tambahan', amount: structuralSalary });
            if (overloadSalary > 0) incomeItems.push({ label: `Kelebihan Beban Mengajar (${excessHours} JP)`, amount: overloadSalary });
            if (healthAllowance > 0) incomeItems.push({ label: 'Tunjangan Kesehatan', amount: healthAllowance });
            if (familyAllowance > 0) incomeItems.push({ label: 'Tunjangan Keluarga (Suami/Istri & Anak)', amount: familyAllowance });
            if (!isEkstra || transportTotal > 0) {
                incomeItems.push({ label: `Tunjangan Transport (${pDays} hari hadir)`, amount: transportTotal });
            }
            if (!isEkstra || onTimeTotal > 0) {
                incomeItems.push({ label: `Tunjangan Tepat Waktu (${oDays} hari tepat waktu)`, amount: onTimeTotal });
            }
            if (otherAllowance > 0) incomeItems.push({ label: otherAllowanceNote || 'Tunjangan / Insentif Tambahan', amount: otherAllowance });
            if (ekstraHonor > 0) incomeItems.push({ label: 'Honor Pembinaan & Transport Ekstrakurikuler', amount: ekstraHonor });
            if (tahfidzHonor > 0) incomeItems.push({ label: 'Honor Tahfidz / HW', amount: tahfidzHonor });
            if (!incomeItems.length) {
                incomeItems.push({ label: 'Honorarium Pembinaan Ekstrakurikuler', amount: 0 });
            }
            const deductionItems = [];
            if (bpjsDeduction > 0) deductionItems.push({ label: 'Potongan BPJS', amount: bpjsDeduction });
            if (uigDeduction > 0) deductionItems.push({ label: `Potongan UIG (${uigPercent}%)`, amount: uigDeduction });
            if (installmentDeduction > 0) deductionItems.push({ label: 'Angsuran Koperasi / Kasbon', amount: installmentDeduction });
            if (otherDeduction > 0) deductionItems.push({ label: otherDeductionNote || 'Potongan Lainnya', amount: otherDeduction });
            const legacyBasic = Number(mRec && mRec.basicSalary !== undefined ? mRec.basicSalary : functionalSalary);
            const legacyFunc = Number(mRec && mRec.functionalAllowance !== undefined ? mRec.functionalAllowance : (structuralSalary + healthAllowance + familyAllowance));
            const legacyTeach = Number(mRec && mRec.teachingAllowance !== undefined ? mRec.teachingAllowance : (overloadSalary + transportTotal + onTimeTotal + otherAllowance + ekstraHonor + tahfidzHonor));
            const totalDeductions = deductionItems.length
              ? deductionItems.reduce((a, b) => a + b.amount, 0)
              : Number(mRec && mRec.deductions !== undefined ? mRec.deductions : (c.totalDeductions || 0));
            if (!deductionItems.length && totalDeductions > 0) {
              deductionItems.push({ label: 'Potongan (BPJS / UIG / Angsuran)', amount: totalDeductions });
            }
            const totalIncome = incomeItems.reduce((a, b) => a + b.amount, 0);
            const grossSalary = totalIncome > 0 ? totalIncome : (legacyBasic + legacyFunc + legacyTeach);
            const netSalary = mRec && mRec.netSalary !== undefined ? Number(mRec.netSalary) : (grossSalary - totalDeductions);
            return {
                golongan,
                presentDays: pDays,
                onTimeDays: oDays,
                incomeItems,
                deductionItems,
                basicSalary: legacyBasic,
                basicLabel: `Gaji Fungsional${golongan && golongan !== '-' ? ` (Gol. ${golongan})` : ''}`,
                functionalAllowance: legacyFunc,
                functionalLabel: 'Tunjangan Struktural, Kesehatan & Keluarga',
                teachingAllowance: legacyTeach,
                teachingLabel: `Tunjangan Kehadiran (${pDays} hadir, ${oDays} tepat waktu) & Honor Ekskul/Tahfidz`,
                deductions: totalDeductions,
                deductionLabel: 'Total Potongan (BPJS / UIG / Angsuran)',
                grossSalary,
                netSalary
            };
        };
        if (matchedSalary) {
            const hasGranular = matchedSalary.functionalSalary !== undefined || matchedSalary.transportTotal !== undefined || matchedSalary.uigDeduction !== undefined;
            const resolved = hasGranular
              ? buildRowsFromCalc({}, matchedSalary)
              : {
                  golongan: empProfile.golongan || '-',
                  presentDays: totalPresent,
                  onTimeDays: onTimeCount,
                  incomeItems: [
                      { label: 'Gaji Pokok Kepegawaian', amount: Number(matchedSalary.basicSalary || 0) },
                      { label: 'Tunjangan Struktural / Fungsional', amount: Number(matchedSalary.functionalAllowance || 0) },
                      { label: 'Tunjangan Kehadiran & Mengajar', amount: Number(matchedSalary.teachingAllowance || 0) }
                  ].filter((x) => x.amount > 0),
                  deductionItems: Number(matchedSalary.deductions || 0) > 0
                    ? [{ label: 'Potongan (BPJS / UIG / Angsuran)', amount: Number(matchedSalary.deductions || 0) }]
                    : [],
                  basicSalary: Number(matchedSalary.basicSalary || 0),
                  basicLabel: 'Gaji Pokok Kepegawaian',
                  functionalAllowance: Number(matchedSalary.functionalAllowance || 0),
                  functionalLabel: 'Tunjangan Struktural / Fungsional',
                  teachingAllowance: Number(matchedSalary.teachingAllowance || 0),
                  teachingLabel: `Tunjangan Kehadiran (${totalPresent} hari)`,
                  deductions: Number(matchedSalary.deductions || 0),
                  deductionLabel: 'Potongan (BPJS / UIG / Angsuran)',
                  grossSalary: Number(matchedSalary.basicSalary || 0) + Number(matchedSalary.functionalAllowance || 0) + Number(matchedSalary.teachingAllowance || 0),
                  netSalary: Number(matchedSalary.netSalary || 0)
                };
            const statusText = matchedSalary.status || 'Disetujui Bagian Keuangan';
            const badgeClass = statusText === 'Draft' ? 'badge-warning' : 'badge-success';
            return {
                isOfficial: true,
                name,
                nbm,
                position,
                empStatus,
                statusText,
                badgeClass,
                totalPresent,
                onTimeCount,
                lateCount,
                totalWorkDays,
                ...resolved,
                noticeText: 'Slip gaji resmi ini diterbitkan dan diverifikasi oleh Bagian Keuangan SD Muhammadiyah 1 Sedati.'
            };
        }
        const calc = S.calculatePayrollRow
          ? S.calculatePayrollRow({
              profile: payrollProfile,
              employee: empProfile,
              user,
              config: cfg,
              attendanceSummary: attStats,
              ekstraSummary: context.ekstraSummary || {}
            })
          : { functionalSalary: Number(empProfile.functionalSalary || 0), structuralSalary: Number(empProfile.structuralSalary || 0) };
        const proj = buildRowsFromCalc(calc, null);
        return {
            isOfficial: false,
            name,
            nbm,
            position,
            empStatus,
            statusText: 'Proyeksi Berjalan (Belum Diterbitkan)',
            badgeClass: 'badge-warning',
            totalPresent,
            onTimeCount,
            lateCount,
            totalWorkDays,
            ...proj,
            noticeText: 'Status Periode Ini: Belum Diterbitkan resmi oleh Bagian Keuangan. Rincian di bawah dihitung langsung dari Master Komponen Gaji Anda, Konfigurasi Tarif Keuangan, dan rekap presensi cutoff berjalan.'
        };
    }
    const ATTENDANCE_MOTIVATIONS = Object.freeze([
        { emoji: '🌱', text: 'Setiap senyuman dan ketulusan yang Anda hadirkan hari ini adalah investasi masa depan generasi bangsa.', author: 'Motivasi', category: 'Semangat', target: 'in' },
        { emoji: '☀️', text: 'Hidup-hidupilah Muhammadiyah, jangan cari penghidupan di Muhammadiyah.', author: 'KH. Ahmad Dahlan', category: 'Kutipan Tokoh', target: 'all' },
        { emoji: '📚', text: 'Ilmu perlu disertai adab. Keduanya tumbuh melalui ketekunan belajar, keteladanan, kesabaran, dan ketulusan seorang pendidik.', author: 'Tanbih', category: 'Adab', target: 'all' },
        { emoji: '🕌', text: 'Barang siapa menempuh jalan untuk mencari ilmu, Allah akan memudahkan baginya jalan menuju surga.', author: 'HR. Muslim No. 2699', category: 'Hadits Shahih', target: 'all' },
        { emoji: '🤝', text: 'Pendidikan yang hebat lahir dari sinergi guru yang tangguh dan tenaga kependidikan yang tulus berdedikasi.', author: 'Apresiasi', category: 'Sinergi', target: 'all' },
        { emoji: '📖', text: 'Allah akan mengangkat orang-orang yang beriman di antaramu dan orang-orang yang diberi ilmu beberapa derajat.', author: 'QS. Al-Mujadilah: 11', category: 'Al-Qur\'an Karim', target: 'all' },
        { emoji: '🌻', text: 'Awali pekerjaan dengan niat yang baik. Jadikan ruang kelas dan ruang kerja sebagai tempat menebar ilmu, kebaikan, dan manfaat.', author: 'Tanbih', category: 'Niat', target: 'in' },
        { emoji: '🧭', text: 'Ing ngarsa sung tuladha, ing madya mangun karsa, tut wuri handayani. (Di depan memberi teladan, di tengah membangun semangat, di belakang memberi dorongan.)', author: 'Ki Hadjar Dewantara', category: 'Kutipan Tokoh', target: 'all' },
        { emoji: '🌳', text: 'Anda mungkin belum melihat hasilnya hari ini, tetapi kebaikan dan keteladanan yang Anda berikan dapat membekas dalam perjalanan hidup para murid.', author: 'Inspirasi', category: 'Dedikasi', target: 'all' },
        { emoji: '🌍', text: 'Education is the most powerful weapon which you can use to change the world. (Pendidikan adalah senjata paling ampuh yang dapat Anda gunakan untuk mengubah dunia.)', author: 'Nelson Mandela', category: 'Kutipan Tokoh', target: 'all' },
        { emoji: '🎓', text: 'Mendidik bukan hanya menyampaikan pengetahuan, tetapi juga menumbuhkan karakter, membangun harapan, dan membimbing masa depan.', author: 'Refleksi', category: 'Esensi', target: 'all' },
        { emoji: '🌹', text: 'Kecantikan yang abadi terletak pada keelokan adab dan ketinggian ilmu seseorang, bukan terletak pada wajah dan pakaiannya.', author: 'Buya Hamka', category: 'Adab & Ilmu', target: 'all' },
        { emoji: '💡', text: 'Satu kalimat penyemangat dan satu teladan baik dari seorang pendidik dapat memberikan pengaruh besar bagi kehidupan murid.', author: 'Inspirasi', category: 'Teladan', target: 'all' },
        { emoji: '📖', text: 'Sebaik-baik kalian adalah orang yang belajar Al-Qur\'an dan mengajarkannya', author: 'HR. Bukhari No. 5027', category: 'Hadits Shahih', target: 'all' },
        { emoji: '🕯️', text: 'Tetaplah menjadi cahaya yang menuntun anak-anak bangsa menggapai mimpi dan cita-cita mulia mereka.', author: 'Refleksi', category: 'Harapan', target: 'all' },
        { emoji: '🤍', text: 'Seandainya hati kalian bersih, niscaya kalian tidak akan pernah merasa kenyang dari firman Allah (Al-Qur\'an).', author: 'Utsman bin Affan r.a.', category: 'Kutipan Sahabat', target: 'all' },
        { emoji: '🧩', text: 'Dari meja administrasi hingga ke ruang kelas, setiap peran sangat penting dalam wujudnya pendidikan yang berkualitas.', author: 'Apresiasi', category: 'Dedikasi', target: 'all' },
        { emoji: '🤲', text: 'Alhamdulillah, satu amanah telah ditunaikan hari ini. Semoga setiap tetes lelah dan kebaikan kita mendapat rida Allah SWT.', author: 'Syukur', category: 'Refleksi', target: 'out' },
        { emoji: '💐', text: 'Terima kasih atas ilmu, keteladanan, dan ketulusan yang Anda curahkan hari ini. Selamat beristirahat dan berkumpul kembali bersama keluarga tercinta.', author: 'Apresiasi', category: 'Refleksi', target: 'out' },
        { emoji: '✨', text: 'Semoga setiap lelah dalam mendidik dan melayani menjadi bagian dari amal kebaikan yang diterima Allah SWT. Semoga Allah memberkahi langkah pulang Anda.', author: 'Harapan', category: 'Refleksi', target: 'out' },
        { emoji: '🌿', text: 'خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ — "Sebaik-baik manusia adalah yang paling bermanfaat bagi manusia lainnya." Terima kasih telah menebar manfaat hari ini.', author: 'Hadits', category: 'Refleksi', target: 'out' },
        { emoji: '🌻', text: 'Anda yang tulus bekerja tidak pernah pulang dengan tangan hampa; ada doa murid dan keberkahan yang senantiasa menyertai.', author: 'Berkah', category: 'Refleksi', target: 'out' },
        { emoji: '🏅', text: 'Jadikan rasa lelah setelah bekerja sebagai pengingat bahwa hari ini Anda telah turut berikhtiar menyiapkan generasi yang berilmu dan berakhlak mulia.', author: 'Tanbih', category: 'Refleksi', target: 'out' },
        { emoji: '🕊️', text: 'Semoga Allah SWT melindungi perjalanan pulang Anda, memberikan ketenteraman, dan mempertemukan kembali dengan keluarga.', author: 'Doa', category: 'Refleksi', target: 'out' },
        { emoji: '🌇', text: 'Setiap tugas yang dituntaskan dengan penuh amanah merupakan wujud tanggung jawab dan pengabdian. Selamat beristirahat.', author: 'Amanah', category: 'Refleksi', target: 'out' },
        { emoji: '🌙', text: 'Selamat beristirahat setelah menunaikan tugas hari ini, semoga esok kembali hadir dengan semangat baru dan keteladanan terbaik.', author: 'Quote', category: 'Refleksi', target: 'out' },
        { emoji: '🐾', text: 'Semoga setiap langkah pulang membawa ketenangan, dan setiap kebaikan yang telah dilakukan hari ini menjadi bekal untuk terus memperbaiki diri.', author: 'Hikmah', category: 'Refleksi', target: 'out' }
    ]);
    function parseMotivationDate(dateVal) {
        let dateObj = new Date();
        if (dateVal) {
            const parts = String(dateVal).split('-');
            if (parts.length === 3) {
                dateObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
            } else {
                const parsed = new Date(dateVal);
                if (!isNaN(parsed.getTime())) dateObj = parsed;
            }
        }
        return dateObj;
    }
    function getDailyAttendanceMotivation(options) {
        const opts = options || {};
        const type = opts.type || 'in';
        const dateObj = parseMotivationDate(opts.date);
        const dayNumber = Math.floor(Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()) / 86400000);
        const pool = ATTENDANCE_MOTIVATIONS.filter(item => {
            if (type === 'out') return item.target === 'out';
            return item.target === 'in' || item.target === 'all';
        });
        const safePool = pool.length ? pool : ATTENDANCE_MOTIVATIONS;
        const index = Math.abs(dayNumber) % safePool.length;
        return safePool[index];
    }
    function getRandomAttendanceMotivation(options) {
        return getDailyAttendanceMotivation(options);
    }
    function renderAttendanceQuoteCardHtml(quote = {}) {
        const ornamentHtml = quote.emoji ? `<span class="attendance-quote-ornament" aria-hidden="true">${escapeHtml(quote.emoji)}</span>` : '';
        return `<div class="attendance-quote-card">${ornamentHtml}<div class="attendance-quote-header"><span class="attendance-quote-badge"><i class="ph-fill ph-quotes"></i> Mutiara Hari Ini</span><span class="attendance-quote-tag">${escapeHtml(quote.category || 'Inspirasi')}</span></div><blockquote class="attendance-quote-text">“${escapeHtml(quote.text || '')}”</blockquote><div class="attendance-quote-author"><i class="ph ph-user-circle"></i><span class="attendance-quote-name">${escapeHtml(quote.author || '')}</span></div></div>`;
    }
    function showAttendanceSuccessModal(options) {
        const opts = options || {};
        const type = opts.type || 'in';
        const timeStr = opts.timeStr || new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        const user = opts.user || null;
        const quote = opts.quote || getDailyAttendanceMotivation({ type, date: opts.date || opts.dateStr });
        const typeLabel = type === 'out' ? 'Presensi Pulang' : 'Presensi Datang';
        const closeLabel = type === 'out' ? 'Selamat Beristirahat' : 'Lanjutkan Beraktivitas';
        const now = parseMotivationDate(opts.date || opts.dateStr);
        const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        const dateFormatted = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
        const oldModal = document.getElementById('modal-attendance-success');
        if (oldModal) oldModal.remove();
        const modal = document.createElement('div');
        modal.id = 'modal-attendance-success';
        modal.className = 'modal-overlay modal-attendance-overlay active';
        modal.innerHTML = `<div class="modal modal-attendance-success"><div class="attendance-success-banner"><div class="attendance-success-icon-wrap"><i class="ph-bold ph-check-circle"></i></div><h3 class="attendance-success-title">${typeLabel} Berhasil!</h3><p class="attendance-success-time"><i class="ph ph-clock"></i> ${escapeHtml(timeStr)} WIB &bull; ${escapeHtml(dateFormatted)}</p></div>${renderAttendanceQuoteCardHtml(quote)}<div class="modal-footer attendance-success-footer"><button type="button" class="btn btn-primary btn-block" id="btn-close-attendance-modal"><i class="ph ph-arrow-right"></i> ${closeLabel}</button></div></div>`;
        document.body.appendChild(modal);
        const closeModal = () => {
            modal.classList.remove('active');
            setTimeout(() => {
                if (modal.parentNode) modal.parentNode.removeChild(modal);
            }, 200);
        };
        const closeBtn = modal.querySelector('#btn-close-attendance-modal');
        if (closeBtn) closeBtn.onclick = closeModal;
        modal.onclick = (e) => {
            if (e.target === modal) closeModal();
        };
        const keyHandler = (e) => {
            if (e.key === 'Escape') {
                closeModal();
                document.removeEventListener('keydown', keyHandler);
            }
        };
        document.addEventListener('keydown', keyHandler);
        return modal;
    }
    function getDashboardHeroHtml(options = {}) {
        const opts = options || {};
        const user = opts.user || (typeof Auth !== 'undefined' ? (Auth.userData || Auth.currentUser) : null) || {};
        const empProfile = opts.empProfile || {};
        const myAtt = opts.attendanceRecord || null;
        const today = opts.date ? (opts.date instanceof Date ? opts.date : new Date(opts.date)) : new Date();
        const dateStr = today.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        const timeStr = today.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
        const name = opts.name || user.name || user.displayName || empProfile.name || 'Pegawai Sekolah';
        const nbm = opts.nbm || empProfile.nbm || empProfile.nuptk || user.nbm || user.nuptk || user.nip || '-';
        let position = opts.position || '';
        if (!position) {
            if (empProfile.position || empProfile.jabatan) position = empProfile.position || empProfile.jabatan;
            else if (user.position || user.jabatan) position = user.position || user.jabatan;
            else if (user.role === ROLES.KEPSEK) position = 'Kepala Sekolah';
            else if (user.role === ROLES.TENDIK) position = 'Tenaga Administrasi Sekolah';
            else if (user.role === ROLES.GURU_UMMI) {
                const assigns = (typeof Auth !== 'undefined' && Auth.currentAssignments) || getRoleAssignments(user) || [];
                position = assigns.includes('KOORD_UMMI') ? 'Koordinator BTQ Ummi' : 'Guru BTQ Ummi';
            }
            else if (user.role === ROLES.GURU_EKSKUL) position = 'Pembina Ekstrakurikuler';
            else if (user.role === ROLES.ADMIN) position = 'Administrator Sistem';
            else position = 'Guru Kelas/Mapel';
        }
        const statusTitle = opts.statusTitle || 'Status Kehadiran';
        let attStatus = opts.statusText || '';
        let attClass = opts.statusClass || '';
        if (!attStatus) {
            if (myAtt) {
                if (myAtt.time_out) {
                    attStatus = `Sudah Pulang (${myAtt.time_out})`;
                    attClass = 'badge-success';
                } else if (myAtt.time_in) {
                    attStatus = `Sudah Datang (${myAtt.time_in})`;
                    attClass = 'badge-success';
                } else if (myAtt.status === 'official_duty' || myAtt.leave_type === 'dinas') {
                    attStatus = 'Tugas Dinas';
                    attClass = 'badge-info';
                } else if (myAtt.status === 'sick' || myAtt.leave_type === 'sakit') {
                    attStatus = 'Sakit';
                    attClass = 'badge-danger';
                } else if (myAtt.status === 'permit' || myAtt.leave_type === 'pribadi') {
                    attStatus = 'Izin Pribadi';
                    attClass = 'badge-warning';
                } else {
                    attStatus = 'Belum Presensi';
                    attClass = 'badge-warning';
                }
            } else {
                attStatus = 'Belum Presensi';
                attClass = 'badge-warning';
            }
        }
        return `<div class="card hero-panel"><div class="hero-panel__inner"><div><p class="hero-panel__meta">${dateStr}</p><h2 class="hero-panel__time">${timeStr}</h2><p class="hero-panel__meta hero-panel__profile"><strong class="hero-panel__name">${escapeHtml(name)}</strong> · NBM: ${escapeHtml(nbm)} · ${escapeHtml(position)}</p></div><div class="hero-panel__status"><p class="hero-panel__meta">${escapeHtml(statusTitle)}</p><span class="badge ${attClass}">${attStatus}</span></div></div></div>`;
    }
    function getUnitHeroHtml(options = {}) {
        const activeRoute = (typeof Router !== 'undefined' && Router.getActiveRoute) ? Router.getActiveRoute() : '#/dashboard';
        const activeRole = typeof Auth !== 'undefined' ? Auth.currentRole : '';
        const isPrimaryHome = activeRoute === '#/dashboard' || (activeRole === ROLES.IT_ADMIN && activeRoute === '#/it-admin/dashboard');
        return isPrimaryHome ? getDashboardHeroHtml(options) : '';
    }
    const APP_DEFAULTS = Object.freeze({
        googleDriveUploadUrl: 'https://script.google.com/macros/s/AKfycbxk4PM_VNZt__dwfXuk5v3pI366vHDFG31HZNx2t_4jpmomd-2aUXgKkEHimB8DfJQcrg/exec',
        attendanceWorkerUrl: 'https://musada-absensi.sisitusdotcom.workers.dev/',
        authWorkerUrl: 'https://musada-auth.sisitusdotcom.workers.dev/',
        attendanceGeofence: SCHOOL_GEOFENCE
    });
    function getAuthWorkerUrl() {
        const fbUrl = typeof firebaseConfig !== 'undefined' && firebaseConfig.authWorkerUrl ? firebaseConfig.authWorkerUrl : '';
        return String(window.CLOUDFLARE_AUTH_WORKER_URL || fbUrl || APP_DEFAULTS.authWorkerUrl || '').trim();
    }
    const runtimeConfig = {
        googleDriveUploadUrl: window.GOOGLE_DRIVE_UPLOAD_URL || APP_DEFAULTS.googleDriveUploadUrl,
        attendanceWorkerUrl: window.CLOUDFLARE_ATTENDANCE_WORKER_URL || APP_DEFAULTS.attendanceWorkerUrl,
        authWorkerUrl: getAuthWorkerUrl(),
        attendanceGeofence: SCHOOL_GEOFENCE
    };
    window.GOOGLE_DRIVE_UPLOAD_URL = runtimeConfig.googleDriveUploadUrl;
    window.CLOUDFLARE_ATTENDANCE_WORKER_URL = runtimeConfig.attendanceWorkerUrl;
    window.GOOGLE_DRIVE_CONFIG = Object.freeze({
        uploadUrl: runtimeConfig.googleDriveUploadUrl,
        attendanceWorkerUrl: runtimeConfig.attendanceWorkerUrl
    });
    const FINANCE_CATEGORIES = Object.freeze({
        income: Object.freeze([
            'SPMB',
            'SPP',
            'Uang Kegiatan',
            'Daftar Ulang',
            'DPP',
            'Buku',
            'Seragam',
            'Extrakurikuler',
            'Catering',
            'Antar Jemput',
            'Lainnya'
        ]),
        expense: Object.freeze([
            'Kepala Sekolah',
            'Bidang Kurikulum',
            'Bidang Kesiswaan',
            'Bidang Sarana Prasarana',
            'Bidang Humas Personalia Perkaderan',
            'Bidang Keuangan',
            'Honorarium',
            'Donasi'
        ])
    });
    function getFinanceCategories(type = 'income') {
        const normalized = String(type || '').toLowerCase().trim();
        if (normalized === 'expense' || normalized === 'pengeluaran') {
            return [...FINANCE_CATEGORIES.expense];
        }
        return [...FINANCE_CATEGORIES.income];
    }
    function getAllFinanceCategories() {
        return [...new Set([...FINANCE_CATEGORIES.income, ...FINANCE_CATEGORIES.expense])];
    }
    function resolveFinanceAccounts(entry = {}) {
        const isExp = String(entry?.type || '').toLowerCase() === 'expense';
        const method = String(entry?.method || 'Tunai');
        let cashAcc = { code: '1-1001', name: 'Kas Tunai (Brankas)' };
        if (method.includes('BOS')) cashAcc = { code: '1-1003', name: 'Bank Jatim (Kas BOS)' };
        else if (method.includes('Muamalat') || method.includes('VA') || method.includes('QRIS')) cashAcc = { code: '1-1004', name: 'Bank Muamalat (VA)' };
        else if (method.includes('Bank') || method.includes('Transfer')) cashAcc = { code: '1-1002', name: 'Bank Jatim (Operasional)' };
        let contraAcc = { code: isExp ? '5-9999' : '4-9999', name: isExp ? 'Beban Operasional Lainnya' : 'Pendapatan Lainnya' };
        const cat = String(entry?.category || '').toLowerCase().trim();
        if (!isExp) {
            if (cat === 'spp') contraAcc = { code: '4-1010', name: 'Pendapatan SPP Siswa' };
            else if (cat === 'spmb' || cat.includes('formulir') || cat.includes('ppdb')) contraAcc = { code: '4-1040', name: 'Pendapatan SPMB' };
            else if (cat === 'uang kegiatan' || cat === 'kegiatan') contraAcc = { code: '4-1011', name: 'Pendapatan Uang Kegiatan' };
            else if (cat === 'daftar ulang') contraAcc = { code: '4-1012', name: 'Pendapatan Daftar Ulang' };
            else if (cat === 'dpp') contraAcc = { code: '4-1013', name: 'Pendapatan DPP Siswa' };
            else if (cat === 'buku') contraAcc = { code: '4-1014', name: 'Pendapatan Buku Pembelajaran' };
            else if (cat === 'seragam') contraAcc = { code: '4-1015', name: 'Pendapatan Seragam Sekolah' };
            else if (cat === 'extrakurikuler' || cat === 'ekstrakurikuler') contraAcc = { code: '4-1016', name: 'Pendapatan Ekstrakurikuler' };
            else if (cat === 'catering') contraAcc = { code: '4-1017', name: 'Pendapatan Layanan Catering' };
            else if (cat === 'antar jemput') contraAcc = { code: '4-1018', name: 'Pendapatan Layanan Antar Jemput' };
            else if (cat.includes('bos')) contraAcc = { code: '4-1020', name: 'Pendapatan Dana BOS' };
            else if (cat.includes('donasi') || cat.includes('infaq')) contraAcc = { code: '4-1030', name: 'Pendapatan Infaq & Donasi' };
            else contraAcc = { code: '4-1090', name: `Pendapatan ${entry?.category || 'Lainnya'}` };
        } else {
            if (cat === 'kepala sekolah') contraAcc = { code: '5-2001', name: 'Beban Program Kepala Sekolah' };
            else if (cat === 'bidang kurikulum' || cat.includes('kurikulum')) contraAcc = { code: '5-2002', name: 'Beban Bidang Kurikulum' };
            else if (cat === 'bidang kesiswaan' || cat.includes('kesiswaan')) contraAcc = { code: '5-2003', name: 'Beban Bidang Kesiswaan' };
            else if (cat === 'bidang sarana prasarana' || cat.includes('sarpras') || cat.includes('sarana')) contraAcc = { code: '5-2004', name: 'Beban Sarana Prasarana' };
            else if (cat === 'bidang humas personalia perkaderan' || cat.includes('humas') || cat.includes('personalia')) contraAcc = { code: '5-2005', name: 'Beban Humas Personalia & Perkaderan' };
            else if (cat === 'bidang keuangan' || cat.includes('keuangan')) contraAcc = { code: '5-2006', name: 'Beban Operasional Bidang Keuangan' };
            else if (cat === 'honorarium' || cat.includes('honor') || cat.includes('gaji')) contraAcc = { code: '5-1010', name: 'Beban Gaji & Honorarium GTK' };
            else if (cat === 'donasi') contraAcc = { code: '5-3010', name: 'Beban Donasi & Sosial' };
            else if (cat.includes('atk')) contraAcc = { code: '5-2010', name: 'Beban ATK & Pembelajaran' };
            else if (cat.includes('listrik') || cat.includes('air') || cat.includes('internet')) contraAcc = { code: '5-2020', name: 'Beban Daya & Jasa' };
            else if (cat.includes('santunan') || cat.includes('kesejahteraan')) contraAcc = { code: '5-2050', name: 'Beban Kesejahteraan GTK' };
            else contraAcc = { code: '5-2090', name: `Beban ${entry?.category || 'Operasional'}` };
        }
        return {
            debit: isExp ? contraAcc : cashAcc,
            credit: isExp ? cashAcc : contraAcc
        };
    }
    const VA_BIN_MUAMALAT = '7832';
    const BILLING_CATEGORIES = Object.freeze([
        { code: '00', key: 'spmb', label: '0. SPMB (DPP, Seragam & Atribut)', shortLabel: 'SPMB', ledgerCategory: 'SPMB', defaultPaymentType: 'partial', allowInstallment: true, defaultNote: 'DPP (Uang Gedung), Seragam & Atribut' },
        { code: '01', key: 'daftar_ulang', label: '1. Daftar Ulang (Infaq & Atribut)', shortLabel: 'Daftar Ulang', ledgerCategory: 'Daftar Ulang', defaultPaymentType: 'full', allowInstallment: false, defaultNote: 'Uang Infaq Siswa & Atribut' },
        { code: '02', key: 'spp', label: '2. SPP (+ Uang Kegiatan)', shortLabel: 'SPP', ledgerCategory: 'SPP', defaultPaymentType: 'full', allowInstallment: false, defaultNote: 'SPP + Uang Kegiatan' },
        { code: '03', key: 'buku', label: '3. Buku Pembelajaran', shortLabel: 'Buku', ledgerCategory: 'Buku', defaultPaymentType: 'partial', allowInstallment: true, defaultNote: 'Paket Buku Pembelajaran' },
        { code: '04', key: 'ekstrakurikuler', label: '4. Ekstrakurikuler', shortLabel: 'Ekstrakurikuler', ledgerCategory: 'Extrakurikuler', defaultPaymentType: 'full', allowInstallment: false, defaultNote: 'Iuran Ekstrakurikuler' },
        { code: '05', key: 'catering', label: '5. Catering', shortLabel: 'Catering', ledgerCategory: 'Catering', defaultPaymentType: 'full', allowInstallment: false, defaultNote: 'Layanan Catering Siswa' },
        { code: '06', key: 'antar_jemput', label: '6. Antar Jemput', shortLabel: 'Antar Jemput', ledgerCategory: 'Antar Jemput', defaultPaymentType: 'full', allowInstallment: false, defaultNote: 'Layanan Antar Jemput' },
        { code: '07', key: 'dpp', label: '7. DPP / Uang Gedung (Terpisah)', shortLabel: 'DPP', ledgerCategory: 'DPP', defaultPaymentType: 'partial', allowInstallment: true, defaultNote: 'Angsuran DPP / Uang Gedung' }
    ]);
    const BILLING_MONTH_CODES = Object.freeze({
        Januari: '01', Februari: '02', Maret: '03', April: '04', Mei: '05', Juni: '06',
        Juli: '07', Agustus: '08', September: '09', Oktober: '10', November: '11', Desember: '12'
    });
    function getBillingCategoryMeta(catCodeOrName) {
        const raw = String(catCodeOrName || '').trim();
        const lower = raw.toLowerCase();
        return BILLING_CATEGORIES.find((c) => c.code === raw || c.key === lower || c.shortLabel.toLowerCase() === lower || c.ledgerCategory.toLowerCase() === lower || c.label.toLowerCase() === lower) || BILLING_CATEGORIES[2];
    }
    function getBillBalance(bill = {}) {
        const rawStatus = String(bill?.status || '').toLowerCase();
        const total = Math.max(0, Math.round(Number(bill?.amount || 0)));
        const isFree = rawStatus.includes('beasiswa');
        if (rawStatus === 'lunas' || rawStatus === 'paid') {
            return { total, paid: total, remaining: 0, isPaid: true, isFree: false, isPartial: false, statusLabel: 'Lunas', badgeClass: 'badge-success' };
        }
        if (isFree) {
            return { total, paid: 0, remaining: 0, isPaid: false, isFree: true, isPartial: false, statusLabel: 'Bebas Beasiswa', badgeClass: 'badge-primary' };
        }
        const paid = Math.max(0, Math.round(Number(bill?.paidAmount || 0)));
        const remaining = Math.max(0, total - paid);
        if (remaining <= 0 && total > 0) {
            return { total, paid: total, remaining: 0, isPaid: true, isFree: false, isPartial: false, statusLabel: 'Lunas', badgeClass: 'badge-success' };
        }
        if (paid > 0) {
            return { total, paid, remaining, isPaid: false, isFree: false, isPartial: true, statusLabel: 'Dicicil', badgeClass: 'badge-warning' };
        }
        return { total, paid: 0, remaining: total, isPaid: false, isFree: false, isPartial: false, statusLabel: 'Belum Lunas', badgeClass: 'badge-danger' };
    }
    function generateMuamalatVaNumber({ paymentType = 'full', categoryCode = '02', month = '', academicYear = '', dueDate = '', studentNis = '', seq = 0 } = {}) {
        const payCode = paymentType === 'partial' ? '01' : '00';
        const catDigits = String(categoryCode || '02').replace(/\D/g, '').padStart(2, '0').slice(-2);
        let yy = '';
        let mm = '';
        if (BILLING_MONTH_CODES[month]) {
            mm = BILLING_MONTH_CODES[month];
            const yrParts = String(academicYear || DEFAULT_SETTINGS.currentAcademicYear).split('/');
            const startYr = parseInt(yrParts[0], 10) || new Date().getFullYear();
            const mNum = parseInt(mm, 10);
            yy = String(mNum >= 7 ? startYr : (startYr + 1)).slice(-2);
        } else if (String(dueDate || '').match(/^\d{4}-\d{2}/)) {
            yy = String(dueDate).slice(2, 4);
            mm = String(dueDate).slice(5, 7);
        } else {
            const nowStr = getLocalDateStr();
            yy = nowStr.slice(2, 4);
            mm = nowStr.slice(5, 7);
        }
        let period4 = `${yy}${mm}`;
        if (Number(seq) > 0) {
            const seqDigits = String(Math.round(Number(seq))).padStart(2, '0').slice(-2);
            period4 = `${mm}${seqDigits}`;
        }
        const nis4 = String(studentNis || '').replace(/\D/g, '').slice(-4).padStart(4, '0');
        return `${VA_BIN_MUAMALAT}${payCode}${catDigits}${period4}${nis4}`.slice(0, 16);
    }
    function formatMuamalatVaDisplay(vaNumber) {
        const digits = String(vaNumber || '').replace(/\D/g, '');
        if (digits.length !== 16) return String(vaNumber || '-');
        return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)} ${digits.slice(12, 16)}`;
    }
    function getInvoicePrintUrl(billId = '') {
        const params = new URLSearchParams();
        params.set('type', 'invoice');
        if (billId) params.set('id', String(billId));
        return `print.html?${params.toString()}`;
    }
    function formatRupiah(val, withPrefix = false) {
        if (val === undefined || val === null || val === '') return '';
        const cleanDigits = String(val).replace(/[^0-9]/g, '');
        if (!cleanDigits) return '';
        const num = parseInt(cleanDigits, 10);
        const formatted = isNaN(num) ? '' : num.toLocaleString('id-ID');
        return withPrefix ? (formatted ? `Rp ${formatted}` : '') : formatted;
    }
    function parseRupiah(val) {
        if (typeof val === 'number') return isNaN(val) ? 0 : Math.round(val);
        if (!val) return 0;
        const cleanDigits = String(val).replace(/[^0-9]/g, '');
        return cleanDigits ? parseInt(cleanDigits, 10) : 0;
    }
    function attachRupiahMask(input) {
        if (!input || input.__rupiahMaskAttached) return;
        input.__rupiahMaskAttached = true;
        input.type = 'text';
        input.inputMode = 'numeric';
        input.autocomplete = 'off';
        const formatInput = () => {
            const rawVal = input.value;
            const cleanDigits = rawVal.replace(/[^0-9]/g, '');
            if (!cleanDigits) {
                input.value = '';
                return;
            }
            const num = parseInt(cleanDigits, 10);
            const formatted = isNaN(num) ? '' : num.toLocaleString('id-ID');
            const oldCursor = input.selectionStart;
            const oldLen = rawVal.length;
            input.value = formatted;
            if (oldCursor !== null && document.activeElement === input) {
                const newLen = formatted.length;
                const diff = newLen - oldLen;
                const newCursor = Math.max(0, oldCursor + diff);
                input.setSelectionRange(newCursor, newCursor);
            }
        };
        input.addEventListener('input', formatInput);
        input.addEventListener('blur', () => {
            if (input.value) formatInput();
        });
        if (input.value) formatInput();
    }
    function initRupiahInputs(container = document) {
        if (!container) return;
        const selector = 'input[data-type="money"], input.input-money, input.input-rupiah, input[data-currency="rupiah"]';
        container.querySelectorAll(selector).forEach(attachRupiahMask);
    }
    function bindBoundedMoneyInput(input, opts = {}) {
        if (!input) return null;
        attachRupiahMask(input);
        if (input.__boundedCtrl) {
            input.__boundedCtrl.setConfig(opts);
            return input.__boundedCtrl;
        }
        let cfg = { ...opts };
        const state = { valid: true, value: parseRupiah(input.value) };
        const getWrap = () => input.closest('.input-money-wrap') || input;
        const applyState = (fromInput = false) => {
            const bounds = typeof cfg.getBounds === 'function' ? (cfg.getBounds() || {}) : (cfg.bounds || {});
            const max = Math.max(0, Math.round(Number(bounds.max || 0)));
            const min = Math.max(1, Math.round(Number(bounds.min || 1)));
            const locked = Boolean(bounds.locked);
            let val = parseRupiah(input.value);
            let notice = '';
            let noticeType = '';
            if (locked && max > 0 && val !== max) {
                val = max;
                input.value = max.toLocaleString('id-ID');
            } else if (max > 0 && val > max) {
                val = max;
                input.value = max.toLocaleString('id-ID');
                notice = `Maksimal ${formatRupiah(max, true)} (disesuaikan ke sisa tagihan).`;
                noticeType = 'warn';
            }
            const isValid = val >= min && (max <= 0 || val <= max);
            if (!isValid && fromInput) {
                notice = val <= 0 ? 'Masukkan nominal pembayaran terlebih dahulu.' : `Minimal pembayaran adalah ${formatRupiah(min, true)}.`;
                noticeType = 'error';
            } else if (!isValid && val < min) {
                notice = val <= 0 ? 'Masukkan nominal pembayaran terlebih dahulu.' : `Minimal pembayaran adalah ${formatRupiah(min, true)}.`;
                noticeType = 'error';
            }
            state.valid = isValid;
            state.value = val;
            const wrap = getWrap();
            if (wrap) wrap.classList.toggle('is-invalid', !isValid);
            const hintEl = typeof cfg.getHintEl === 'function' ? cfg.getHintEl() : cfg.hintEl;
            if (hintEl) {
                hintEl.classList.toggle('field-hint-error', noticeType === 'error');
                hintEl.classList.toggle('field-hint-warn', noticeType === 'warn');
                if (notice) {
                    hintEl.textContent = notice;
                } else {
                    const defaultHint = typeof cfg.getDefaultHint === 'function' ? cfg.getDefaultHint(val, bounds) : (cfg.defaultHint || '');
                    hintEl.textContent = defaultHint;
                }
            }
            const disables = typeof cfg.getDisableEls === 'function' ? cfg.getDisableEls() : (cfg.disableEls || []);
            (Array.isArray(disables) ? disables : [disables]).forEach((el) => {
                if (el) el.disabled = !isValid;
            });
            if (typeof cfg.onChange === 'function') cfg.onChange(val, isValid, bounds);
            return state;
        };
        input.addEventListener('input', () => applyState(true));
        input.addEventListener('blur', () => applyState(true));
        const ctrl = {
            setConfig(nextOpts = {}) { cfg = { ...cfg, ...nextOpts }; },
            sync(fromInput = false) { return applyState(fromInput); },
            validate() {
                const res = applyState(true);
                if (!res.valid && typeof input.focus === 'function') input.focus();
                return res;
            },
            getState() { return state; }
        };
        input.__boundedCtrl = ctrl;
        return ctrl;
    }
    function calculateClassRankings(students = {}, allGrades = {}, options = {}) {
        const rawList = Array.isArray(students) ? students : Object.entries(students || {}).map(([k, v]) => ({ id: v?.id || k, ...v }));
        const studentList = rawList.filter((s) => isActiveStudent(s));
        if (!studentList.length) return {};
        const allowedSubSet = Array.isArray(options.activeSubjectIds) && options.activeSubjectIds.length
            ? new Set(options.activeSubjectIds)
            : (options.activeSubjectIds instanceof Set && options.activeSubjectIds.size ? options.activeSubjectIds : null);
        const scored = studentList.map((st) => {
            const sId = getStudentUid(st.id || st.nis || st.studentId) || st.id || st.nis;
            const grades = allGrades[sId] || (st.id ? allGrades[st.id] : null) || (st.nis ? allGrades[st.nis] : null) || (st.nis ? allGrades['SISWA_' + st.nis] : null) || {};
            let totalScore = 0;
            let count = 0;
            Object.entries(grades).forEach(([subId, g]) => {
                if (allowedSubSet && !allowedSubSet.has(subId)) return;
                const raw = g?.score;
                if (raw === null || raw === undefined || String(raw).trim() === '') return;
                const score = Number(raw);
                if (Number.isFinite(score) && score >= 0) {
                    totalScore += score;
                    count++;
                }
            });
            const avgScore = count > 0 ? (totalScore / count) : 0;
            return {
                id: sId,
                nis: st.nis,
                name: st.name || sId,
                student: st,
                totalScore,
                avgScore,
                count
            };
        });
        scored.sort((a, b) => (b.avgScore - a.avgScore) || (b.totalScore - a.totalScore) || String(a.name).localeCompare(String(b.name), 'id'));
        const totalStudents = studentList.length;
        const rankings = {};
        scored.forEach((item, idx) => {
            let rankInfo;
            if (item.count === 0) {
                rankInfo = {
                    rank: null,
                    totalStudents,
                    totalScore: 0,
                    avgScore: '0',
                    isTop10: false,
                    text: null
                };
            } else {
                let rank = idx + 1;
                if (idx > 0) {
                    const prev = scored[idx - 1];
                    if (Math.abs(item.avgScore - prev.avgScore) < 0.001 && item.totalScore === prev.totalScore) {
                        rank = rankings[prev.id]?.rank || rank;
                    }
                }
                const isTop10 = rank >= 1 && rank <= 10;
                rankInfo = {
                    rank,
                    totalStudents,
                    totalScore: item.totalScore,
                    avgScore: item.avgScore.toFixed(1),
                    isTop10,
                    text: isTop10 ? `Peringkat ${rank} dari ${totalStudents} siswa` : null
                };
            }
            rankings[item.id] = rankInfo;
        });
        return rankings;
    }
    function getStudentClassRank(studentId, classStudents = {}, allGrades = {}, options = {}) {
        const rankings = calculateClassRankings(classStudents, allGrades, options);
        return rankings[studentId] || rankings[getStudentUid(studentId)] || null;
    }
    function canManageAnnouncements(user = null) {
        const u = user || (typeof Auth !== 'undefined' ? (Auth.userData || Auth.currentUser) : null) || {};
        const role = u.role || (typeof Auth !== 'undefined' ? Auth.currentRole : '');
        if ([ROLES.KEPSEK, ROLES.ADMIN, ROLES.IT_ADMIN, ROLES.PERSONNEL].includes(role)) return true;
        const assigns = (typeof Auth !== 'undefined' && Auth.currentAssignments) || getRoleAssignments(u) || [];
        return assigns.some(a => ['WAKA_HUMAS_PERSONALIA', 'STAF_HUMAS_PERSONALIA', 'WAKA_KURIKULUM', 'WAKA_KESISWAAN', 'WAKA_SARPRAS', 'KEPALA_SEKOLAH', 'ADMIN'].includes(a));
    }
    function isAnnouncementVisible(item, user = null) {
        if (!item) return false;
        const u = user || (typeof Auth !== 'undefined' ? (Auth.userData || Auth.currentUser) : null) || {};
        const role = u.role || (typeof Auth !== 'undefined' ? Auth.currentRole : '');
        if ([ROLES.ADMIN, ROLES.KEPSEK, ROLES.IT_ADMIN, ROLES.PERSONNEL].includes(role)) return true;
        const aud = (item.audience || 'Semua').trim();
        if (aud === 'Semua') return true;
        if (role === ROLES.ORTU) return aud === 'Orang Tua';
        if ([ROLES.GURU, ROLES.GURU_UMMI, ROLES.GURU_EKSKUL].includes(role)) {
            return aud === 'GTK' || aud === 'Guru';
        }
        if (role === ROLES.TENDIK) {
            return aud === 'GTK' || aud === 'Tendik';
        }
        return aud === 'GTK';
    }
    function cleanAnnouncementUrl(rawUrl) {
        if (!rawUrl || typeof rawUrl !== 'string') return '';
        const url = rawUrl.trim();
        try {
            if (!/^https?:\/\//i.test(url)) return url;
            const u = new URL(url);
            if (u.hostname.includes('google.') && u.pathname.includes('/search')) {
                const q = u.searchParams.get('q');
                const cleanU = new URL(u.origin + u.pathname);
                if (q) cleanU.searchParams.set('q', q);
                return cleanU.toString();
            }
            const stripParams = ['oq', 'gs_lcrp', 'sourceid', 'ved', 'ei', 'client', 'biw', 'bih', 'dpr', 'fbclid', 'gclid'];
            stripParams.forEach(p => u.searchParams.delete(p));
            Array.from(u.searchParams.keys()).forEach(k => {
                if (k.toLowerCase().startsWith('utm_')) u.searchParams.delete(k);
            });
            return u.toString();
        } catch (e) {
            return url;
        }
    }
    function renderRichText(rawText) {
        if (!rawText) return '';
        let text = escapeHtml(rawText);
        text = text.replace(/\t+/g, ' ');
        text = text.replace(/&lt;u&gt;([\s\S]*?)&lt;\/u&gt;/gi, '<u>$1</u>');
        text = text.replace(/__([^_]+)__/g, '<u>$1</u>');
        text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        text = text.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');
        text = text.replace(/\[\s*([-*•]|\d+\.)\s+([^\]]+)\]\(((?:[^()\s]+|\([^()\s]*\))*)\)/g, '$1 [$2]($3)');
        text = text.replace(/\[([^\]]+)\]\(((?:[^()\s]+|\([^()\s]*\))*)\)/g, (match, label, rawUrl) => {
            const cleanUrl = cleanAnnouncementUrl(rawUrl.trim());
            const isSafe = /^https?:\/\//i.test(cleanUrl) || /^mailto:/i.test(cleanUrl) || cleanUrl.startsWith('#');
            const safeUrl = isSafe ? cleanUrl : '#';
            const target = cleanUrl.startsWith('#') ? '_self' : '_blank';
            return `<a href="${safeUrl}" class="bulletin-link" target="${target}" rel="noopener noreferrer">${label} <i class="ph ph-arrow-square-out"></i></a>`;
        });
        text = text.replace(/(?<!href=")(?<!">)(https?:\/\/[^\s<]+)/g, (match, bareUrl) => {
            const clean = cleanAnnouncementUrl(bareUrl);
            return `<a href="${clean}" class="bulletin-link" target="_blank" rel="noopener noreferrer">${clean} <i class="ph ph-arrow-square-out"></i></a>`;
        });
        return text;
    }
    function showAddAnnouncementModal(options = {}, editItem = null) {
        const oldModal = document.getElementById('modal-bulletin-composer');
        if (oldModal && oldModal.parentNode) oldModal.parentNode.removeChild(oldModal);
        const todayStr = getLocalDateStr(new Date());
        const modal = document.createElement('div');
        modal.id = 'modal-bulletin-composer';
        modal.className = 'modal-overlay active';
        const isEdit = Boolean(editItem && editItem.id);
        const initTitle = editItem ? (editItem.title || '') : '';
        const initAudience = editItem ? (editItem.audience || 'Semua') : 'Semua';
        const initDate = editItem ? (editItem.date || todayStr) : todayStr;
        const initDesc = editItem ? (editItem.description || '') : '';
        const u = (typeof Auth !== 'undefined' ? (Auth.userData || Auth.currentUser) : null) || {};
        const currentUserName = formatUserName(u) || u.name || u.displayName || 'Administrator Sistem';
        let initAuthor = editItem ? (editItem.author || currentUserName) : currentUserName;
        if (initAuthor) initAuthor = initAuthor.replace(/^ustadz(ah)?\s+(administrator|it\s*support)/i, '$2');
        modal.innerHTML = `<div class="modal bulletin-modal"><div class="modal-header"><h3 class="modal-title">${isEdit ? '<i class="ph ph-pencil-simple"></i> Edit Informasi / Pengumuman' : '<i class="ph ph-megaphone"></i> Buat Informasi / Pengumuman'}</h3><button type="button" class="modal-close" id="btn-close-bulletin-modal"><i class="ph ph-x"></i></button></div><form id="form-bulletin-composer"><div class="modal-body"><div class="form-group"><label>Judul Informasi / Edaran <span class="text-danger">*</span></label><input type="text" id="bulletin-inp-title" class="form-control" required placeholder="Contoh: Edaran Libur Awal Ramadhan 1448 H" value="${escapeHtml(initTitle)}"></div><div class="form-group"><label>Sasaran Pembaca <span class="text-danger">*</span></label><select id="bulletin-sel-audience" class="form-control" required><option value="Semua" ${initAudience === 'Semua' ? 'selected' : ''}>Semua Warga Sekolah (GTK &amp; Orang Tua)</option><option value="GTK" ${initAudience === 'GTK' ? 'selected' : ''}>Khusus GTK (Semua Guru &amp; Tendik)</option><option value="Guru" ${initAudience === 'Guru' ? 'selected' : ''}>Khusus Guru (Kelas, Mapel, Ummi, Ekskul)</option><option value="Tendik" ${initAudience === 'Tendik' ? 'selected' : ''}>Khusus Tendik (Administrasi &amp; Tata Usaha)</option><option value="Orang Tua" ${initAudience === 'Orang Tua' ? 'selected' : ''}>Khusus Orang Tua / Wali Murid</option></select></div><div class="form-row feedback-grid-2"><div class="form-group"><label>Tanggal Edaran <span class="text-danger">*</span></label><input type="date" id="bulletin-inp-date" class="form-control" required value="${escapeHtml(initDate)}"></div><div class="form-group"><label>Penerbit / Penulis Informasi <span class="text-danger">*</span></label><input type="text" id="bulletin-inp-author" class="form-control" required placeholder="Nama penerbit/pengirim" value="${escapeHtml(initAuthor)}"></div></div><div class="form-group"><label>Isi Informasi / Pengumuman <span class="text-danger">*</span></label><div class="feedback-reply-toolbar"><div class="feedback-reply-btn-group"><button type="button" class="fb-fmt-btn" id="btn-ann-bold" title="Tebal (**teks**)"><strong>B</strong></button><button type="button" class="fb-fmt-btn" id="btn-ann-italic" title="Miring (*teks*)"><em>I</em></button><button type="button" class="fb-fmt-btn" id="btn-ann-underline" title="Garis Bawah (<u>teks</u>)"><u>U</u></button><button type="button" class="fb-fmt-btn" id="btn-ann-link" title="Sisipkan Link Web / Panduan"><i class="ph ph-link"></i> Link</button></div></div><textarea id="bulletin-inp-desc" class="form-control feedback-reply-textarea" rows="6" required placeholder="Tuliskan isi pengumuman atau instruksi sekolah secara jelas...">${escapeHtml(initDesc)}</textarea><div class="feedback-reply-hint"><i class="ph ph-info"></i> Format: **Tebal**, *Miring*, <u>Garis Bawah</u>, [Label Link](https://...), enter untuk baris baru.</div></div></div><div class="modal-footer"><button type="button" class="btn btn-outline" id="btn-cancel-bulletin-modal">Batal</button><button type="submit" class="btn btn-primary" id="btn-submit-bulletin">${isEdit ? '<i class="ph ph-floppy-disk"></i> Simpan Perubahan' : '<i class="ph ph-paper-plane-tilt"></i> Publikasikan'}</button></div></form></div>`;
        document.body.appendChild(modal);
        const closeModal = () => {
            if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
        };
        modal.querySelector('#btn-close-bulletin-modal').onclick = closeModal;
        modal.querySelector('#btn-cancel-bulletin-modal').onclick = closeModal;
        modal.onclick = (e) => {
            if (e.target === modal) closeModal();
        };
        const descEl = modal.querySelector('#bulletin-inp-desc');
        function wrapSelection(before, after, defaultText = 'teks') {
            const start = descEl.selectionStart;
            const end = descEl.selectionEnd;
            const val = descEl.value;
            const selected = val.substring(start, end) || defaultText;
            const replacement = before + selected + after;
            descEl.value = val.substring(0, start) + replacement + val.substring(end);
            descEl.focus();
            descEl.setSelectionRange(start + before.length, start + before.length + selected.length);
        }
        modal.querySelector('#btn-ann-bold').onclick = () => wrapSelection('**', '**', 'teks tebal');
        modal.querySelector('#btn-ann-italic').onclick = () => wrapSelection('*', '*', 'teks miring');
        modal.querySelector('#btn-ann-underline').onclick = () => wrapSelection('<u>', '</u>', 'teks bergaris bawah');
        modal.querySelector('#btn-ann-link').onclick = () => {
            const start = descEl.selectionStart;
            const end = descEl.selectionEnd;
            const val = descEl.value;
            const selected = val.substring(start, end);
            const inputUrl = prompt('Masukkan URL / Link tujuan (contoh: https://musada.sch.id atau #/panduan):', 'https://');
            if (!inputUrl) return;
            const cleanU = cleanAnnouncementUrl(inputUrl.trim());
            if (!cleanU) return;
            let targetSelected = selected;
            let bulletPrefix = '';
            const bMatch = targetSelected.match(/^(\s*[-*•]\s+|\s*\d+\.\s+)/);
            if (bMatch) {
                bulletPrefix = bMatch[0];
                targetSelected = targetSelected.substring(bulletPrefix.length);
            }
            const inputLabel = prompt('Teks label tautan yang ditampilkan:', targetSelected || 'Buka Tautan') || cleanU;
            const linkMd = `${bulletPrefix}[${inputLabel}](${cleanU})`;
            descEl.value = val.substring(0, start) + linkMd + val.substring(end);
            descEl.focus();
            descEl.setSelectionRange(start + linkMd.length, start + linkMd.length);
        };
        const form = modal.querySelector('#form-bulletin-composer');
        form.onsubmit = async (e) => {
            e.preventDefault();
            const submitBtn = modal.querySelector('#btn-submit-bulletin');
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
            const title = modal.querySelector('#bulletin-inp-title').value.trim();
            const audience = modal.querySelector('#bulletin-sel-audience').value;
            const dateVal = modal.querySelector('#bulletin-inp-date').value || todayStr;
            let desc = modal.querySelector('#bulletin-inp-desc').value.trim();
            if (desc) {
                desc = desc.replace(/\t+/g, ' ');
                desc = desc.replace(/\[\s*([-*•]|\d+\.)\s+([^\]]+)\]\(((?:[^()\s]+|\([^()\s]*\))*)\)/g, '$1 [$2]($3)');
                desc = desc.replace(/\[([^\]]+)\]\(((?:[^()\s]+|\([^()\s]*\))*)\)/g, (m, label, u) => `[${label}](${cleanAnnouncementUrl(u)})`);
            }
            const authorInp = modal.querySelector('#bulletin-inp-author');
            const authorName = authorInp ? authorInp.value.trim() : (isEdit && editItem.author ? editItem.author : currentUserName);
            const authorRole = (isEdit && editItem.authorRole) ? editItem.authorRole : (u.role || 'admin');
            const payload = {
                title,
                audience,
                date: dateVal,
                description: desc,
                author: authorName,
                authorRole,
                createdAt: editItem && editItem.createdAt ? editItem.createdAt : Date.now()
            };
            try {
                if (typeof DB !== 'undefined' && DB.savePersonnelAnnouncement) {
                    await DB.savePersonnelAnnouncement(payload, isEdit ? editItem.id : null);
                } else if (typeof db !== 'undefined') {
                    if (isEdit) {
                        await db.ref(`personnel/announcements/${editItem.id}`).set(payload);
                    } else {
                        await db.ref('personnel/announcements').push().set(payload);
                    }
                }
                closeModal();
                if (typeof options.onSaved === 'function') options.onSaved();
            } catch (err) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = isEdit ? '<i class="ph ph-floppy-disk"></i> Simpan Perubahan' : '<i class="ph ph-paper-plane-tilt"></i> Publikasikan';
                alert('Gagal menyimpan pengumuman: ' + (err.message || err));
            }
        };
    }
    async function renderBulletinBoard(container, options = {}) {
        if (!container) return;
        const user = options.user || (typeof Auth !== 'undefined' ? (Auth.userData || Auth.currentUser) : null) || {};
        let rawData = {};
        try {
            rawData = (typeof DB !== 'undefined' && DB.getPersonnelAnnouncements) ? await DB.getPersonnelAnnouncements() : {};
        } catch (_) { }
        if (!rawData || !Object.keys(rawData).length) {
            try {
                if (typeof db !== 'undefined') {
                    const snap = await db.ref('personnel/announcements').once('value');
                    rawData = snap.val() || {};
                }
            } catch (_) { }
        }
        const list = Object.entries(rawData || {}).map(([id, val]) => ({ id, ...(typeof val === 'object' ? val : {}) }));
        const filtered = list.filter(item => isAnnouncementVisible(item, user)).sort((a, b) => {
            const dDiff = String(b.date || '').localeCompare(String(a.date || ''));
            if (dDiff !== 0) return dDiff;
            return (b.createdAt || 0) - (a.createdAt || 0);
        });
        const canManage = canManageAnnouncements(user);
        const badgeMap = {
            'Semua': 'badge-primary',
            'GTK': 'badge-info',
            'Guru': 'badge-success',
            'Tendik': 'badge-warning',
            'Orang Tua': 'badge-secondary'
        };
        container.innerHTML = `<div class="card panel-callout bulletin-board"><div class="bulletin-header"><div class="bulletin-header-left"><h3 class="card-title info-banner"><i class="ph ph-megaphone"></i> Papan Informasi</h3><span class="bulletin-count-badge">${filtered.length} Informasi</span></div>${canManage ? `<button type="button" class="btn btn-primary btn-sm btn-bulletin-add" id="btn-add-bulletin-action"><i class="ph ph-plus-circle"></i> Tambah Info</button>` : ''}</div><div class="bulletin-list">${filtered.length ? filtered.map(item => `<article class="bulletin-card" data-id="${item.id}"><div class="bulletin-card-head"><div class="bulletin-card-meta"><span class="badge ${badgeMap[item.audience] || 'badge-primary'}">${escapeHtml(item.audience || 'Semua')}</span><span class="bulletin-date"><i class="ph ph-calendar-blank"></i> ${escapeHtml(item.date || '-')}</span>${item.author ? `<span class="bulletin-author"><i class="ph ph-user"></i> ${escapeHtml(String(item.author).replace(/^ustadz(ah)?\s+(administrator|it\s*support)/i, '$2'))}</span>` : ''}</div>${canManage ? `<div class="bulletin-card-actions"><button type="button" class="btn-bulletin-edit" data-id="${item.id}" title="Edit Informasi"><i class="ph ph-pencil-simple"></i></button><button type="button" class="btn-bulletin-del" data-id="${item.id}" title="Hapus Informasi"><i class="ph ph-trash"></i></button></div>` : ''}</div><h4 class="bulletin-title">${escapeHtml(item.title || 'Informasi Sekolah')}</h4><div class="bulletin-desc">${renderRichText(item.description || '-')}</div></article>`).join('') : `<div class="bulletin-empty"><i class="ph ph-broadcast"></i><p class="bulletin-empty-text">${canManage ? 'Belum ada pengumuman aktif. Ketuk "Tambah Info" untuk menyiarkan informasi baru ke warga sekolah.' : 'Belum ada pengumuman baru untuk Anda saat ini.'}</p></div>`}</div></div>`;
        if (canManage) {
            const addBtn = container.querySelector('#btn-add-bulletin-action');
            if (addBtn) {
                addBtn.onclick = () => {
                    showAddAnnouncementModal({
                        onSaved: () => renderBulletinBoard(container, options)
                    });
                };
            }
            container.querySelectorAll('.btn-bulletin-edit').forEach(btn => {
                btn.onclick = () => {
                    const id = btn.dataset.id;
                    const itm = filtered.find(i => i.id === id);
                    if (itm) {
                        showAddAnnouncementModal({ onSaved: () => renderBulletinBoard(container, options) }, itm);
                    }
                };
            });
            container.querySelectorAll('.btn-bulletin-del').forEach(btn => {
                btn.onclick = async () => {
                    const id = btn.dataset.id;
                    if (!id) return;
                    if (!confirm('Hapus informasi ini dari Papan Informasi sekolah?')) return;
                    try {
                        if (typeof DB !== 'undefined' && DB.deletePersonnelAnnouncement) {
                            await DB.deletePersonnelAnnouncement(id);
                        } else if (typeof db !== 'undefined') {
                            await db.ref(`personnel/announcements/${id}`).remove();
                        }
                        renderBulletinBoard(container, options);
                    } catch (err) {
                        alert('Gagal menghapus informasi: ' + (err.message || err));
                    }
                };
            });
        }
    }
    const SCHOOL_PROFILE = Object.freeze({
        foundation: 'MAJELIS PENDIDIKAN DASAR MENENGAH DAN PENDIDIKAN NONFORMAL',
        branch: 'PIMPINAN CABANG MUHAMMADIYAH SEDATI',
        name: 'SD MUHAMMADIYAH 1 SEDATI',
        shortName: 'SD MUSADA',
        nss: '102050218013',
        npsn: '69899722',
        accreditation: 'Terakreditasi "B"',
        streetAddress: 'Jl. H. Syukur No. 65',
        village: 'Sedatigede',
        district: 'Sedati',
        regency: 'Kab. Sidoarjo',
        province: 'Jawa Timur',
        postalCode: '61253',
        address: 'Jl. H. Syukur No. 65, Sedatigede, Kec. Sedati, Kab. Sidoarjo 61253',
        shortAddress: 'Jl. H. Syukur No. 65, Sedati',
        city: 'Sedati',
        coverCity: 'Sidoarjo',
        phone: '0859-6439-9398',
        website: 'musada.sch.id',
        email: 'sdmusada16@gmail.com',
        coverMinistry: 'KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH',
        coverRepublic: 'REPUBLIK INDONESIA',
        dikdasmenLogo: 'assets/img/dikdasmen.webp',
        dikdasmenLogoFallback: 'assets/img/majlis-dikdaspnf.webp',
        schoolLogo: 'assets/img/logo.webp',
        schoolLogoFallback: 'assets/img/logo/logo.webp',
        headmaster: 'Dhani Harsyahyadi, S.H.I.',
        headmasterNbm: '1314863'
    });
    function getSchoolProfile(settings = {}) {
        const id = (settings && typeof settings.schoolIdentity === 'object' && settings.schoolIdentity) ? settings.schoolIdentity : {};
        const pick = (k, fallback) => {
            const v = id[k];
            return (v !== undefined && v !== null && String(v).trim() !== '') ? String(v).trim() : fallback;
        };
        const streetAddress = pick('streetAddress', SCHOOL_PROFILE.streetAddress);
        const village = pick('village', SCHOOL_PROFILE.village);
        const district = pick('district', SCHOOL_PROFILE.district);
        const regency = pick('regency', SCHOOL_PROFILE.regency);
        const province = pick('province', SCHOOL_PROFILE.province);
        const postalCode = pick('postalCode', SCHOOL_PROFILE.postalCode);
        const composedAddress = [streetAddress, village, district ? `Kec. ${district.replace(/^Kec\.?\s+/i, '')}` : '', regency, postalCode].filter(Boolean).join(', ');
        return {
            ...SCHOOL_PROFILE,
            name: pick('name', SCHOOL_PROFILE.name),
            shortName: pick('shortName', SCHOOL_PROFILE.shortName),
            foundation: pick('foundation', SCHOOL_PROFILE.foundation),
            branch: pick('branch', SCHOOL_PROFILE.branch),
            nss: pick('nss', SCHOOL_PROFILE.nss),
            npsn: pick('npsn', SCHOOL_PROFILE.npsn),
            accreditation: pick('accreditation', SCHOOL_PROFILE.accreditation),
            streetAddress,
            village,
            district,
            regency,
            province,
            postalCode,
            address: pick('address', composedAddress || SCHOOL_PROFILE.address),
            shortAddress: pick('shortAddress', [streetAddress, district || SCHOOL_PROFILE.city].filter(Boolean).join(', ') || SCHOOL_PROFILE.shortAddress),
            phone: pick('phone', SCHOOL_PROFILE.phone),
            website: pick('website', SCHOOL_PROFILE.website),
            email: pick('email', SCHOOL_PROFILE.email),
            coverCity: String(settings?.reportCoverCity || SCHOOL_PROFILE.coverCity).trim() || SCHOOL_PROFILE.coverCity,
            coverMinistry: String(settings?.reportCoverMinistry || SCHOOL_PROFILE.coverMinistry).trim() || SCHOOL_PROFILE.coverMinistry,
            coverRepublic: String(settings?.reportCoverRepublic || SCHOOL_PROFILE.coverRepublic).trim() || SCHOOL_PROFILE.coverRepublic,
            coverDate: String(settings?.reportCoverDate || '').trim(),
            includeReportCover: settings?.includeReportCover !== false
        };
    }
    function getOfficialKopHtml(options = {}) {
        const p = getSchoolProfile(options?.settings || {});
        const customClass = options.customClass ? ' ' + options.customClass : '';
        const showDivider = !!options.showDivider;
        const showEmail = options.showEmail !== false;
        const showWebsite = options.showWebsite !== false;
        const contactParts = [p.address, 'Telp/WA: ' + p.phone];
        if (showWebsite) contactParts.push(p.website);
        if (showEmail) contactParts.push('Email: ' + p.email);
        const contactStr = contactParts.join(' · ');
        const dividerHtml = showDivider ? '<div class="official-kop-divider cert-divider"></div>' : '';
        return `<div class="official-kop${customClass}"><img src="${p.dikdasmenLogo}" alt="Logo Majelis Dikdasmen PNF" class="official-kop-logo official-kop-logo-dikdas cert-logo-left salary-slip-logo salary-slip-logo-dikdas leger-kop-logo leger-kop-logo-dikdas" onerror="this.onerror=null;this.src='${p.dikdasmenLogoFallback}'"><div class="official-kop-text cert-header-text salary-slip-brand-text leger-kop-text"><div class="official-kop-org cert-org salary-slip-org leger-kop-m1">${p.foundation}</div><div class="official-kop-pcm cert-pcm salary-slip-pcm leger-kop-m2">${p.branch}</div><h2 class="official-kop-name cert-school-name salary-slip-title leger-kop-m3">${p.name}</h2><div class="official-kop-identity cert-school-meta salary-slip-identity leger-kop-m4">NSS: ${p.nss} · NPSN: ${p.npsn} · ${p.accreditation}</div><div class="official-kop-contact cert-school-address salary-slip-meta leger-kop-m4">${contactStr}</div></div><img src="${p.schoolLogo}" alt="Logo SD Muhammadiyah 1 Sedati" class="official-kop-logo official-kop-logo-school cert-logo-right salary-slip-logo salary-slip-logo-school leger-kop-logo leger-kop-logo-school" onerror="this.onerror=null;this.src='${p.schoolLogoFallback}'"></div>${dividerHtml}`.trim();
    }
    function getOfficialKopAoa(title = '', settings = {}) {
        const p = getSchoolProfile(settings);
        const rows = [
            [p.foundation],
            [p.branch],
            [p.name],
            ['NSS: ' + p.nss + ' · NPSN: ' + p.npsn + ' · ' + p.accreditation],
            [p.address + ' · Telp/WA: ' + p.phone + ' · ' + p.website + ' · Email: ' + p.email],
            ['========================================================================================================']
        ];
        if (title) rows.push([title]);
        return rows;
    }
    function resolveEmployeeNbm(user = null, empProfile = null, fallbackNbm = '') {
        const clean = (v) => {
            const s = String(v || '').trim();
            return (!s || s === '-') ? '' : s;
        };
        const dNbm = clean(empProfile && empProfile.nbm);
        const dNuptk = clean(empProfile && empProfile.nuptk);
        const uNbm = clean(user && user.nbm);
        const uNuptk = clean(user && (user.nuptk || user.nip));
        if (dNbm && dNbm !== dNuptk) return dNbm;
        if (uNbm && uNbm !== uNuptk) return uNbm;
        if (clean(fallbackNbm)) return clean(fallbackNbm);
        return dNbm || uNbm || dNuptk || uNuptk || '-';
    }
    function isKepsekReadOnly() {
        const activeRole = (typeof Auth !== 'undefined' && Auth.currentRole) || '';
        return activeRole === ROLES.KEPSEK;
    }
    function getAcademicSettingsFormHtml(settings = {}, options = {}) {
        const idPrefix = String(options.idPrefix || 'set-');
        const formId = String(options.formId || 'form-academic-settings');
        const schoolProf = getSchoolProfile(settings);
        return `
          <form id="${escapeHtml(formId)}">
            <div class="curriculum-cover-grid">
              <div class="form-group compact-field">
                <label for="${escapeHtml(idPrefix)}year">Tahun Ajaran</label>
                <input id="${escapeHtml(idPrefix)}year" value="${escapeHtml(settings.currentAcademicYear || DEFAULT_SETTINGS.currentAcademicYear)}" placeholder="Contoh: 2026/2027">
              </div>
              <div class="form-group compact-field">
                <label for="${escapeHtml(idPrefix)}sem">Semester</label>
                <select id="${escapeHtml(idPrefix)}sem">
                  <option value="1" ${String(settings.currentSemester || '1') === '1' ? 'selected' : ''}>Semester 1 (Ganjil)</option>
                  <option value="2" ${String(settings.currentSemester || '1') === '2' ? 'selected' : ''}>Semester 2 (Genap)</option>
                </select>
              </div>
              <div class="form-group compact-field">
                <label for="${escapeHtml(idPrefix)}report-date">Tanggal Pembagian Rapor (Lembar 4)</label>
                <input type="date" id="${escapeHtml(idPrefix)}report-date" value="${escapeHtml(settings.reportDate || '')}">
              </div>
              <div class="form-group compact-field">
                <label for="${escapeHtml(idPrefix)}cover-city">Kota Penetapan Sampul (Lembar 3)</label>
                <input type="text" id="${escapeHtml(idPrefix)}cover-city" value="${escapeHtml(schoolProf.coverCity || 'Sidoarjo')}" placeholder="Sidoarjo">
              </div>
              <div class="form-group compact-field">
                <label for="${escapeHtml(idPrefix)}cover-date">Tanggal Penetapan Sampul (Lembar 3)</label>
                <input type="date" id="${escapeHtml(idPrefix)}cover-date" value="${escapeHtml(settings.reportCoverDate || '')}">
                <small class="text-muted">Kosongkan untuk otomatis mengikuti Tanggal Pembagian Rapor.</small>
              </div>
              <div class="form-group compact-field">
                <label for="${escapeHtml(idPrefix)}cover-ministry">Instansi Bawah Sampul (Lembar 1)</label>
                <input type="text" id="${escapeHtml(idPrefix)}cover-ministry" value="${escapeHtml(schoolProf.coverMinistry)}" placeholder="KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH">
              </div>
            </div>
            <label class="curriculum-switch-row">
              <input type="checkbox" id="${escapeHtml(idPrefix)}include-cover" ${settings.includeReportCover !== false ? 'checked' : ''}>
              <span>Sertakan 3 Lembar Sampul &amp; Identitas saat Cetak Rapor (Total 5 Lembar F4)</span>
            </label>
            <details class="curriculum-cover-details">
              <summary class="curriculum-cover-summary"><i class="ph ph-buildings"></i> Identitas Sekolah Sampul Lembar 2 &amp; Kop Dokumen (Kepala Sekolah &amp; NBM otomatis dari akun Kepsek)</summary>
              <div class="curriculum-cover-grid">
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-name">Nama Sekolah</label><input type="text" id="${escapeHtml(idPrefix)}school-name" value="${escapeHtml(schoolProf.name)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-short">Singkatan / Nama Panggilan</label><input type="text" id="${escapeHtml(idPrefix)}school-short" value="${escapeHtml(schoolProf.shortName)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-npsn">NPSN</label><input type="text" id="${escapeHtml(idPrefix)}school-npsn" value="${escapeHtml(schoolProf.npsn)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-nss">NSS</label><input type="text" id="${escapeHtml(idPrefix)}school-nss" value="${escapeHtml(schoolProf.nss)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-accr">Akreditasi</label><input type="text" id="${escapeHtml(idPrefix)}school-accr" value="${escapeHtml(schoolProf.accreditation)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-street">Alamat Sekolah (Jalan / Nomor)</label><input type="text" id="${escapeHtml(idPrefix)}school-street" value="${escapeHtml(schoolProf.streetAddress)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-postal">Kode Pos</label><input type="text" id="${escapeHtml(idPrefix)}school-postal" value="${escapeHtml(schoolProf.postalCode)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-village">Desa / Kelurahan</label><input type="text" id="${escapeHtml(idPrefix)}school-village" value="${escapeHtml(schoolProf.village)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-district">Kecamatan</label><input type="text" id="${escapeHtml(idPrefix)}school-district" value="${escapeHtml(schoolProf.district)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-regency">Kabupaten / Kota</label><input type="text" id="${escapeHtml(idPrefix)}school-regency" value="${escapeHtml(schoolProf.regency)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-province">Provinsi</label><input type="text" id="${escapeHtml(idPrefix)}school-province" value="${escapeHtml(schoolProf.province)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-phone">Telp / WhatsApp</label><input type="text" id="${escapeHtml(idPrefix)}school-phone" value="${escapeHtml(schoolProf.phone)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-website">Website</label><input type="text" id="${escapeHtml(idPrefix)}school-website" value="${escapeHtml(schoolProf.website)}"></div>
                <div class="form-group compact-field"><label for="${escapeHtml(idPrefix)}school-email">E-mail</label><input type="email" id="${escapeHtml(idPrefix)}school-email" value="${escapeHtml(schoolProf.email)}"></div>
              </div>
            </details>
            <div class="curriculum-form-actions">
              <button type="submit" class="btn btn-primary"><i class="ph ph-floppy-disk"></i> Simpan Pengaturan Sekolah (SSOT)</button>
            </div>
          </form>
        `;
    }
    function bindAcademicSettingsForm(formEl, options = {}) {
        if (!formEl) return;
        const idPrefix = String(options.idPrefix || 'set-');
        formEl.addEventListener('submit', async (e) => {
            e.preventDefault();
            const isConfirmed = confirm('PERINGATAN: Mengubah Tahun Ajaran, Semester, atau Pengaturan Sampul Rapor akan berdampak ke seluruh sistem. Yakin ingin menyimpan perubahan ini?');
            if (!isConfirmed) return;
            const btn = formEl.querySelector('button[type="submit"]');
            const originalHtml = btn ? btn.innerHTML : 'Simpan';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
            }
            try {
                const g = (suffix) => formEl.querySelector(`#${idPrefix}${suffix}`);
                const yearVal = g('year')?.value.trim() || '';
                const semVal = g('sem')?.value || '1';
                const schoolIdentity = {
                    name: g('school-name')?.value.trim() || '',
                    shortName: g('school-short')?.value.trim() || '',
                    npsn: g('school-npsn')?.value.trim() || '',
                    nss: g('school-nss')?.value.trim() || '',
                    accreditation: g('school-accr')?.value.trim() || '',
                    streetAddress: g('school-street')?.value.trim() || '',
                    postalCode: g('school-postal')?.value.trim() || '',
                    village: g('school-village')?.value.trim() || '',
                    district: g('school-district')?.value.trim() || '',
                    regency: g('school-regency')?.value.trim() || '',
                    province: g('school-province')?.value.trim() || '',
                    phone: g('school-phone')?.value.trim() || '',
                    website: g('school-website')?.value.trim() || '',
                    email: g('school-email')?.value.trim() || ''
                };
                await DB.updateSettings({
                    academicYear: yearVal,
                    currentAcademicYear: yearVal,
                    semester: semVal === '2' ? 'Genap' : 'Ganjil',
                    currentSemester: semVal,
                    reportDate: g('report-date')?.value || '',
                    reportCoverCity: g('cover-city')?.value.trim() || '',
                    reportCoverDate: g('cover-date')?.value || '',
                    reportCoverMinistry: g('cover-ministry')?.value.trim() || '',
                    includeReportCover: g('include-cover')?.checked !== false,
                    schoolIdentity
                });
                if (typeof options.onSaved === 'function') await options.onSaved();
            } catch (error) {
                console.error('Error updating academic settings', error);
                if (btn) btn.innerHTML = '<i class="ph ph-x"></i> Gagal Menyimpan';
            } finally {
                setTimeout(() => {
                    if (btn) {
                        btn.disabled = false;
                        btn.innerHTML = originalHtml;
                    }
                }, 1500);
            }
        });
    }
    function getHeadmasterProfile(settings = {}, usersMap = null, dirMap = null, finalization = null) {
        const finName = String(finalization?.kepsekName || '').trim();
        const finNbm = String(finalization?.kepsekNbm || '').trim();
        const usersList = usersMap ? (Array.isArray(usersMap) ? usersMap : Object.values(usersMap)) : [];
        const kepsekUser = usersList.find((u) => u && u.role === ROLES.KEPSEK && u.isActive !== false) || null;
        const dirList = dirMap ? (Array.isArray(dirMap) ? dirMap : Object.values(dirMap)) : [];
        const kepsekDir = (kepsekUser ? dirList.find((e) => e && e.userId === kepsekUser.id && e.status !== 'Nonaktif') : null)
            || dirList.find((e) => e && String(e.structuralAmanah || '').toLowerCase().includes('kepala sekolah') && e.status !== 'Nonaktif')
            || null;
        const name = finName || kepsekDir?.name || kepsekUser?.name || SCHOOL_PROFILE.headmaster;
        const nbm = finNbm || resolveEmployeeNbm(kepsekUser, kepsekDir, SCHOOL_PROFILE.headmasterNbm);
        const idNum = String(nbm || '').trim();
        const label = (kepsekUser?.nbm || kepsekDir?.nbm || finNbm || idNum === SCHOOL_PROFILE.headmasterNbm) ? 'NBM' : (kepsekUser?.nuptk || kepsekDir?.nuptk ? 'NUPTK' : 'NBM');
        return { name, nbm: idNum || '-', label };
    }
    function getUnitLeaderProfile(unitCode = '', usersMap = null, dirMap = null, settings = {}) {
        const code = String(unitCode || '').trim();
        const usersList = usersMap ? (Array.isArray(usersMap) ? usersMap : Object.values(usersMap)) : [];
        const dirList = dirMap ? (Array.isArray(dirMap) ? dirMap : Object.values(dirMap)) : [];
        const roleTitle = UNIT_LABELS[code] || code || 'Pejabat Terkait';
        const leaderUser = code
            ? usersList.find((u) => u && u.isActive !== false && normalizeAssignments(u.assignments).includes(code)) || null
            : null;
        const leaderDir = (leaderUser ? dirList.find((e) => e && e.userId === leaderUser.id && e.status !== 'Nonaktif') : null)
            || dirList.find((e) => e && e.status !== 'Nonaktif' && String(e.structuralAmanah || '').trim().toLowerCase() === roleTitle.toLowerCase())
            || null;
        const settingsName = code === 'WAKA_KEUANGAN'
            ? String(settings?.wakaKeuanganName || '').trim()
            : (code === 'WAKA_KESISWAAN' ? String(settings?.wakaKesiswaanName || '').trim() : '');
        const name = leaderDir?.name || leaderUser?.name || settingsName || roleTitle;
        const nbm = resolveEmployeeNbm(leaderUser, leaderDir, code === 'WAKA_KESISWAAN' ? (settings?.wakaKesiswaanNbm || '') : '');
        const idNum = String(nbm || '').trim();
        const label = (leaderUser?.nbm || leaderDir?.nbm) ? 'NBM' : ((leaderUser?.nuptk || leaderDir?.nuptk) ? 'NUPTK' : 'NBM');
        return { name, nbm: idNum || '-', label, roleTitle };
    }
    function getFinanceTreasurerProfile(usersMap = null, dirMap = null, settings = {}, preferred = {}) {
        const usersList = usersMap ? (Array.isArray(usersMap) ? usersMap : Object.values(usersMap)) : [];
        const dirList = dirMap ? (Array.isArray(dirMap) ? dirMap : Object.values(dirMap)) : [];
        const prefId = String(preferred?.userId || '').trim();
        const prefName = String(preferred?.name || '').trim();
        const prefNbm = String(preferred?.nbm || '').trim();
        if (prefId || prefName) {
            const matchedUser = usersList.find((u) => u && ((prefId && (u.id === prefId || u.uid === prefId)) || (prefName && String(u.name || '').trim().toLowerCase() === prefName.toLowerCase()))) || null;
            const matchedDir = dirList.find((e) => e && e.status !== 'Nonaktif' && ((matchedUser && e.userId === matchedUser.id) || (prefId && e.userId === prefId) || (prefName && String(e.name || '').trim().toLowerCase() === prefName.toLowerCase()))) || null;
            if (matchedUser || matchedDir) {
                const resolvedName = (matchedDir && matchedDir.name) || (matchedUser && matchedUser.name) || prefName;
                const resolvedNbm = resolveEmployeeNbm(matchedUser, matchedDir, prefNbm);
                const label = (matchedUser?.nbm || matchedDir?.nbm || (prefNbm && prefNbm !== '-')) ? 'NBM' : ((matchedUser?.nuptk || matchedDir?.nuptk) ? 'NUPTK' : 'NBM');
                return { name: resolvedName, nbm: resolvedNbm || '-', label, roleTitle: 'Bendahara' };
            }
            if (prefName && prefNbm && prefNbm !== '-') {
                return { name: prefName, nbm: prefNbm, label: 'NBM', roleTitle: 'Bendahara' };
            }
        }
        const waka = getUnitLeaderProfile('WAKA_KEUANGAN', usersMap, dirMap, settings);
        if (waka && waka.name && waka.name !== waka.roleTitle && waka.nbm && waka.nbm !== '-') {
            return { name: waka.name, nbm: waka.nbm, label: waka.label || 'NBM', roleTitle: 'Bendahara' };
        }
        const finUser = usersList.find((u) => u && u.isActive !== false && (u.role === ROLES.FINANCE || normalizeAssignments(u.assignments).includes('WAKA_KEUANGAN') || normalizeAssignments(u.assignments).includes('STAF_KEUANGAN'))) || null;
        const finDir = (finUser ? dirList.find((e) => e && e.userId === finUser.id && e.status !== 'Nonaktif') : null)
            || dirList.find((e) => e && e.status !== 'Nonaktif' && /bendahara|keuangan/i.test(String(e.structuralAmanah || '') + ' ' + String(e.position || '')))
            || null;
        if (finUser || finDir) {
            const name = finDir?.name || finUser?.name || waka.name || 'Bendahara';
            const nbm = resolveEmployeeNbm(finUser, finDir, '');
            const label = (finUser?.nbm || finDir?.nbm) ? 'NBM' : ((finUser?.nuptk || finDir?.nuptk) ? 'NUPTK' : 'NBM');
            return { name, nbm: nbm || '-', label, roleTitle: 'Bendahara' };
        }
        return { name: (waka && waka.name) || 'Bendahara', nbm: (waka && waka.nbm) || '-', label: (waka && waka.label) || 'NBM', roleTitle: 'Bendahara' };
    }
    function formatDateLongId(dateInput = new Date()) {
        const d = dateInput instanceof Date ? dateInput : (parseLocalDateStr(dateInput) || new Date(dateInput));
        if (!(d instanceof Date) || isNaN(d.getTime())) return '';
        const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    }
    function getOfficialSignaturesHtml({ left = {}, right = {}, dateText = '', city = '', customClass = '' } = {}) {
        const cityLabel = String(city || SCHOOL_PROFILE.city || 'Sedati').trim();
        const resolvedDate = String(dateText || formatDateLongId(new Date())).trim();
        const renderBox = (signer = {}, isRight = false) => {
            const topLine = isRight
                ? `${escapeHtml(cityLabel)}, ${escapeHtml(resolvedDate)}`
                : escapeHtml(signer.topLine || 'Mengetahui,');
            const roleLine = escapeHtml(signer.role || (isRight ? 'Pejabat Terkait' : 'Kepala Sekolah'));
            const nameLine = escapeHtml(signer.name || '-');
            const nbmVal = String(signer.nbm || '').trim();
            const idLabel = escapeHtml(signer.label || 'NBM');
            const subLine = nbmVal && nbmVal !== '-'
                ? `${idLabel}: ${escapeHtml(nbmVal)}`
                : (signer.subLine ? escapeHtml(signer.subLine) : 'SD Muhammadiyah 1 Sedati');
            return `<div class="salary-slip-sig-box"><span>${topLine}</span><br><strong>${roleLine}</strong><div class="salary-slip-sig-space"></div><strong>${nameLine}</strong><br><small class="text-muted">${subLine}</small></div>`;
        };
        const cls = customClass ? ` ${escapeHtml(customClass)}` : '';
        return `<div class="salary-slip-signatures${cls}">${renderBox(left, false)}${renderBox(right, true)}</div>`;
    }
    function getOfficialPrintDocumentHtml({ title = '', subtitle = '', bodyHtml = '', signaturesHtml = '', kopOptions = {} } = {}) {
        const baseHref = typeof window !== 'undefined' && window.location ? window.location.href : '';
        const kopHtml = getOfficialKopHtml({ customClass: 'salary-slip-brand', showDivider: false, ...(kopOptions || {}) });
        const subHtml = subtitle ? `<p class="official-print-sub">${escapeHtml(subtitle)}</p>` : '';
        return `<!doctype html><html lang="id"><head><meta charset="utf-8">${baseHref ? `<base href="${escapeHtml(baseHref)}">` : ''}<title>${escapeHtml(title)}</title><link rel="stylesheet" href="assets/css/base.css"><link rel="stylesheet" href="assets/css/components.css"></head><body class="official-print-body"><main class="official-print-sheet">${kopHtml}<div class="official-print-header"><h2 class="official-print-title">${escapeHtml(title)}</h2>${subHtml}</div>${bodyHtml}${signaturesHtml}</main></body></html>`;
    }
    function openOfficialPrintWindow({ title = '', subtitle = '', bodyHtml = '', signaturesHtml = '', kopOptions = {} } = {}) {
        if (typeof window === 'undefined' || !window.open) return false;
        const win = window.open('', '_blank');
        if (!win) {
            alert('Izinkan pop-up browser untuk mencetak dokumen resmi.');
            return false;
        }
        const docHtml = getOfficialPrintDocumentHtml({ title, subtitle, bodyHtml, signaturesHtml, kopOptions });
        let printed = false;
        const triggerPrint = () => {
            if (printed) return;
            printed = true;
            win.focus();
            win.print();
        };
        win.document.open();
        win.document.write(docHtml);
        win.document.close();
        win.onload = triggerPrint;
        setTimeout(triggerPrint, 450);
        return true;
    }
    function formatReportDateId(rawDate = '', year = '', sem = '', finalization = null) {
        const rawInput = finalization?.reportDate || rawDate;
        let candidate = '';
        if (rawInput instanceof Date && !isNaN(rawInput.getTime())) {
            candidate = getLocalDateStr(rawInput);
        } else {
            const rawStr = String(rawInput || '').trim();
            if (/^\d{4}-\d{2}-\d{2}/.test(rawStr)) {
                candidate = rawStr.slice(0, 10);
            } else if (rawStr) {
                const parsed = new Date(rawStr);
                candidate = !isNaN(parsed.getTime()) && /(gmt|utc|\d{4}-\d{2}-\d{2}t)/i.test(rawStr) ? getLocalDateStr(parsed) : rawStr;
            }
        }
        if (candidate && /^\d{4}-\d{2}-\d{2}$/.test(candidate)) {
            const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
            const [yStr, mStr, dStr] = candidate.split('-');
            const mIdx = parseInt(mStr, 10) - 1;
            const dNum = parseInt(dStr, 10);
            if (months[mIdx] && dNum) return `${dNum} ${months[mIdx]} ${yStr}`;
        }
        if (candidate) return candidate;
        const parts = String(year || DEFAULT_SETTINGS.currentAcademicYear).split(/[/\-]/);
        const targetYear = normalizeSemesterCode(sem) === '2' ? (parts[1] || parts[0] || new Date().getFullYear()) : (parts[0] || new Date().getFullYear());
        return `___ ________ ${targetYear}`;
    }
    function getReportPrintUrl({ studentId = '', classId = '', type = '', sem = '', year = '' } = {}) {
        const params = new URLSearchParams();
        const mode = type || (classId && !studentId ? 'batch' : 'report');
        if (mode && mode !== 'report') params.set('type', mode);
        if (studentId) params.set('id', studentId);
        if (classId && (mode === 'batch' || !studentId)) params.set('classId', classId);
        if (sem) params.set('sem', String(sem));
        if (year) params.set('year', String(year));
        return `print.html?${params.toString()}`;
    }
    function _captureSelectPool(selectEl) {
        const pool = [];
        Array.from(selectEl.children).forEach((child) => {
            if (child.tagName === 'OPTGROUP') {
                const grp = child.getAttribute('label') || '';
                Array.from(child.children).forEach((opt) => {
                    if (opt.tagName === 'OPTION') {
                        pool.push({ value: opt.value, text: opt.textContent || '', disabled: opt.disabled, group: grp });
                    }
                });
            } else if (child.tagName === 'OPTION') {
                pool.push({ value: child.value, text: child.textContent || '', disabled: child.disabled, group: '' });
            }
        });
        return pool;
    }
    function _renderFilteredSelectOptions(selectEl, pool, query, keepValue) {
        const q = String(query || '').trim().toLowerCase();
        const placeholderItems = pool.filter((item) => item.value === '');
        const realItems = pool.filter((item) => item.value !== '');
        const matched = q ? realItems.filter((item) => (item.text + ' ' + item.group).toLowerCase().includes(q)) : realItems;
        selectEl.innerHTML = '';
        placeholderItems.forEach((item) => {
            const opt = document.createElement('option');
            opt.value = item.value;
            opt.textContent = q && !matched.length ? '-- Tidak ada yang cocok --' : item.text;
            opt.disabled = item.disabled;
            selectEl.appendChild(opt);
        });
        if (!q) {
            let curGroupName = null;
            let curGroupEl = null;
            matched.forEach((item) => {
                const opt = document.createElement('option');
                opt.value = item.value;
                opt.textContent = item.text;
                opt.disabled = item.disabled;
                if (item.group) {
                    if (item.group !== curGroupName) {
                        curGroupName = item.group;
                        curGroupEl = document.createElement('optgroup');
                        curGroupEl.label = item.group;
                        selectEl.appendChild(curGroupEl);
                    }
                    curGroupEl.appendChild(opt);
                } else {
                    curGroupName = null;
                    curGroupEl = null;
                    selectEl.appendChild(opt);
                }
            });
        } else {
            matched.forEach((item) => {
                const opt = document.createElement('option');
                opt.value = item.value;
                opt.textContent = item.text;
                opt.disabled = item.disabled;
                selectEl.appendChild(opt);
            });
        }
        if (q && matched.length >= 1) {
            const firstEnabled = matched.find((m) => !m.disabled);
            if (firstEnabled) {
                selectEl.value = firstEnabled.value;
                return matched.length;
            }
        }
        if (keepValue !== undefined && keepValue !== null && Array.from(selectEl.options).some((o) => o.value === keepValue)) {
            selectEl.value = keepValue;
        } else if (placeholderItems.length) {
            selectEl.value = placeholderItems[0].value;
        }
        return matched.length;
    }
    function attachSearchableSelect(selectEl, options = {}) {
        if (!selectEl || selectEl.tagName !== 'SELECT' || selectEl.multiple || selectEl.dataset.noSearch === '1') return null;
        if (selectEl.__searchCtrl) {
            if (options.reset !== false) selectEl.__searchCtrl.reset();
            else selectEl.__searchCtrl.refresh();
            return selectEl.__searchCtrl;
        }
        const wrap = document.createElement('div');
        wrap.className = 'select-search-wrap';
        const icon = document.createElement('i');
        icon.className = 'ph ph-magnifying-glass select-search-icon';
        const input = document.createElement('input');
        input.type = 'search';
        input.className = 'form-input select-search-input';
        input.placeholder = options.placeholder || selectEl.dataset.searchPlaceholder || 'Ketik nama / kata kunci...';
        input.autocomplete = 'off';
        wrap.appendChild(icon);
        wrap.appendChild(input);
        selectEl.parentNode.insertBefore(wrap, selectEl);
        let pool = _captureSelectPool(selectEl);
        let internalMutating = false;
        const applyFilter = (emitChange = false) => {
            const prevVal = selectEl.value;
            internalMutating = true;
            const matchCount = _renderFilteredSelectOptions(selectEl, pool, input.value, prevVal);
            setTimeout(() => { internalMutating = false; }, 0);
            if (emitChange && selectEl.value !== prevVal) {
                selectEl.dispatchEvent(new Event('change', { bubbles: true }));
            }
            return matchCount;
        };
        const observer = new MutationObserver(() => {
            if (internalMutating) return;
            pool = _captureSelectPool(selectEl);
            if (input.value.trim()) applyFilter(false);
        });
        observer.observe(selectEl, { childList: true });
        input.addEventListener('input', () => applyFilter(true));
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && input.value) {
                e.stopPropagation();
                input.value = '';
                applyFilter(true);
            }
        });
        const ctrl = {
            input,
            wrap,
            refresh() {
                pool = _captureSelectPool(selectEl);
                applyFilter(false);
            },
            reset() {
                if (input.value) {
                    input.value = '';
                    applyFilter(false);
                } else {
                    pool = _captureSelectPool(selectEl);
                }
            }
        };
        selectEl.__searchCtrl = ctrl;
        return ctrl;
    }
    function enhanceSearchableSelects(rootEl, options = {}) {
        if (!rootEl || !rootEl.querySelectorAll) return;
        const skipSel = '.mk-filter, .toolbar-select, .va-filter-select, .tahfidz-filter-select, .ummi-toolbar-select, .mapel-select-input, .eks-input-score, .fb-template-select';
        const minOpts = Number(options.minOptions || 12);
        const idHintRx = /(student|siswa|parent|teacher|guru|pembina|examiner|person|employee|gtk)/i;
        rootEl.querySelectorAll('select').forEach((sel) => {
            if (sel.multiple || sel.dataset.noSearch === '1' || sel.closest('table')) return;
            if (sel.matches(skipSel) && sel.dataset.searchable !== '1') return;
            const realCount = Array.from(sel.options).filter((o) => o.value !== '').length;
            const isExplicit = sel.dataset.searchable === '1';
            const isEntityHint = idHintRx.test(sel.id || '') && (realCount >= 6 || sel.dataset.dynamicPool === '1');
            const isLargeList = realCount >= minOpts && !/(month|bulan|year|tahun|date|tanggal)/i.test(sel.id || '');
            if (isExplicit || isEntityHint || isLargeList || sel.__searchCtrl) {
                attachSearchableSelect(sel, { reset: options.reset !== false });
            }
        });
    }
    function normalizeExcelDate(rawVal, fallbackStr = '') {
        if (rawVal === undefined || rawVal === null || rawVal === '') return fallbackStr;
        if (rawVal instanceof Date && !isNaN(rawVal.getTime())) return getLocalDateStr(rawVal);
        if (typeof rawVal === 'number' && !isNaN(rawVal) && rawVal > 20000) {
            if (typeof XLSX !== 'undefined' && XLSX.SSF && typeof XLSX.SSF.parse_date_code === 'function') {
                const d = XLSX.SSF.parse_date_code(rawVal);
                if (d && d.y && d.m && d.d) {
                    return `${String(d.y).padStart(4, '0')}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
                }
            }
            const dt = new Date(Math.round((rawVal - 25569) * 86400 * 1000));
            return isNaN(dt.getTime()) ? fallbackStr : dt.toISOString().slice(0, 10);
        }
        const s = String(rawVal).trim();
        if (!s) return fallbackStr;
        if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
        const slashMatch = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
        if (slashMatch) {
            return `${slashMatch[3]}-${slashMatch[2].padStart(2, '0')}-${slashMatch[1].padStart(2, '0')}`;
        }
        const isoSlash = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
        if (isoSlash) {
            return `${isoSlash[1]}-${isoSlash[2].padStart(2, '0')}-${isoSlash[3].padStart(2, '0')}`;
        }
        return fallbackStr;
    }
    function exportExcelWorkbook(sheets = [], fileName = 'Export.xlsx') {
        if (typeof XLSX === 'undefined') throw new Error('Library Excel belum dimuat.');
        const wb = XLSX.utils.book_new();
        sheets.forEach((sh) => {
            const ws = XLSX.utils.json_to_sheet(sh.rows || []);
            if (Array.isArray(sh.colWidths) && sh.colWidths.length) ws['!cols'] = sh.colWidths;
            XLSX.utils.book_append_sheet(wb, ws, String(sh.name || 'Data').slice(0, 31));
        });
        XLSX.writeFile(wb, fileName);
    }
    function readExcelSheetRows(file) {
        return new Promise((resolve, reject) => {
            if (typeof XLSX === 'undefined') {
                reject(new Error('Library Excel belum dimuat.'));
                return;
            }
            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const data = new Uint8Array(evt.target.result);
                    const wb = XLSX.read(data, { type: 'array' });
                    const sheetName = wb.SheetNames[0];
                    const ws = wb.Sheets[sheetName];
                    const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
                    resolve({ sheetName, rows });
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = () => reject(new Error('Gagal membaca berkas Excel.'));
            reader.readAsArrayBuffer(file);
        });
    }
    const UMMI_SESSION_TYPES = Object.freeze({
        belajar: Object.freeze({ key: 'belajar', label: 'Hadir / Belajar Normal', shortLabel: 'Belajar', badgeClass: 'badge-primary', countsScore: true }),
        izin: Object.freeze({ key: 'izin', label: 'Santri Izin (Tidak Ikut KBM Ummi)', shortLabel: 'Izin', badgeClass: 'badge-warning', countsScore: false }),
        sakit: Object.freeze({ key: 'sakit', label: 'Santri Sakit (Tidak Ikut KBM Ummi)', shortLabel: 'Sakit', badgeClass: 'badge-danger', countsScore: false }),
        alpa: Object.freeze({ key: 'alpa', label: 'Tanpa Keterangan (Alpa)', shortLabel: 'Alpa', badgeClass: 'badge-danger', countsScore: false }),
        agenda_khusus: Object.freeze({ key: 'agenda_khusus', label: 'Agenda Khusus / Tidak Ada KBM Ummi', shortLabel: 'Agenda Khusus', badgeClass: 'badge-info', countsScore: false })
    });
    function getUmmiSessionMeta(journal = {}) {
        const rawType = String((journal && (journal.sessionType || journal.status)) || 'belajar').trim().toLowerCase();
        return UMMI_SESSION_TYPES[rawType] || UMMI_SESSION_TYPES.belajar;
    }
    function formatStudentAbsenceBadgeHtml(ctx) {
        if (!ctx || !ctx.hasNotice || !ctx.summaryText) return '';
        const isDanger = ctx.code === 'S' || ctx.code === 'A';
        const icon = ctx.leave && ctx.leave.status === 'Diajukan' ? 'ph-clock' : 'ph-info';
        const cls = (ctx.leave && ctx.leave.status === 'Diajukan') ? 'badge-warning' : (isDanger ? 'badge-danger' : 'badge-warning');
        return `<span class="badge ${cls} student-att-leave-badge" title="${escapeHtml(ctx.reason || ctx.summaryText)}"><i class="ph ${icon}"></i> ${escapeHtml(ctx.summaryText)}</span>`;
    }
    const GTK_LEAVE_TYPES = Object.freeze([
        { key: 'izin_pribadi', label: 'Izin Kepentingan Pribadi (Maks 2 Hari/Bulan)', maxDays: 2, isPersonal: true },
        { key: 'izin_keluar', label: 'Izin Meninggalkan Sekolah Sebelum Waktu', maxDays: 1, isLeavingEarly: true },
        { key: 'sakit', label: 'Sakit / Udzur Medis (Wajib Surat Dokter)', requiresProof: true },
        { key: 'cuti_melahirkan', label: 'Cuti Melahirkan Anak ke-1 & ke-2 (3 Bulan)', maxDays: 90, isOfficialLeave: true },
        { key: 'cuti_haji', label: 'Cuti Ibadah Haji (50 Hari)', maxDays: 50, isOfficialLeave: true },
        { key: 'cuti_umroh', label: 'Cuti Ibadah Umroh (12 Hari)', maxDays: 12, isOfficialLeave: true },
        { key: 'cuti_nikah_sendiri', label: 'Cuti Menikah (6 Hari)', maxDays: 6, isOfficialLeave: true },
        { key: 'cuti_nikah_anak', label: 'Cuti Menikahkan Anak (3 Hari)', maxDays: 3, isOfficialLeave: true },
        { key: 'cuti_tugas_haji', label: 'Petugas Pembimbing Haji Resmi', isOfficialLeave: true, requiresProof: true },
        { key: 'cuti_duka', label: 'Cuti Sanak Saudara Meninggal (5 Hari)', maxDays: 5, isOfficialLeave: true },
        { key: 'cuti_khitan_anak', label: 'Cuti Anak Khitan (2 Hari)', maxDays: 2, isOfficialLeave: true }
    ]);
    const GTK_LEAVE_POLICY = Object.freeze({
        MAX_PERSONAL_LEAVE_PER_MONTH: 2,
        LEAVE_BEFORE_TEN_AM_CUTOFF: '10:00',
        TYPES: GTK_LEAVE_TYPES,
        SANCTIONS: Object.freeze({
            lateness: { verbal: [5, 10], written: 11 },
            personalAbsence: { verbal: [3, 5], written: 6 },
            leaveOutsideTeaching: { verbal: [4, 8], written: 9 }
        })
    });
    const formatGtkLeaveTypeLabel = (typeKey) => {
        const found = GTK_LEAVE_TYPES.find(t => t.key === typeKey || t.label === typeKey);
        return found ? found.label : (typeKey || '-');
    };
    const evaluateGtkSanction = ({ lateCount = 0, personalLeaveCount = 0, leaveOutsideCount = 0 } = {}) => {
        const sanctions = [];
        if (lateCount > 10) sanctions.push({ category: 'Keterlambatan', level: 'Peringatan Tertulis', count: lateCount, desc: `Terlambat ${lateCount} kali dalam 1 bulan` });
        else if (lateCount >= 5) sanctions.push({ category: 'Keterlambatan', level: 'Teguran Lisan', count: lateCount, desc: `Terlambat ${lateCount} kali dalam 1 bulan` });
        if (personalLeaveCount > 5) sanctions.push({ category: 'Izin Pribadi', level: 'Peringatan Tertulis', count: personalLeaveCount, desc: `Izin tidak masuk kepentingan pribadi ${personalLeaveCount} kali sebulan` });
        else if (personalLeaveCount >= 3) sanctions.push({ category: 'Izin Pribadi', level: 'Teguran Lisan', count: personalLeaveCount, desc: `Izin tidak masuk kepentingan pribadi ${personalLeaveCount} kali sebulan` });
        if (leaveOutsideCount > 8) sanctions.push({ category: 'Izin Jam Sekolah', level: 'Peringatan Tertulis', count: leaveOutsideCount, desc: `Izin sekolah di luar jam mengajar ${leaveOutsideCount} kali sebulan` });
        else if (leaveOutsideCount >= 4) sanctions.push({ category: 'Izin Jam Sekolah', level: 'Teguran Lisan', count: leaveOutsideCount, desc: `Izin sekolah di luar jam mengajar ${leaveOutsideCount} kali sebulan` });
        return sanctions;
    };
    window.AppConfig = Object.freeze({
        getAcademicSettingsFormHtml,
        bindAcademicSettingsForm,
        isKepsekReadOnly,
        SCHOOL_PROFILE,
        getSchoolProfile,
        getOfficialKopHtml,
        getOfficialKopAoa,
        resolveEmployeeNbm,
        getReportPrintUrl,
        normalizeExcelDate,
        exportExcelWorkbook,
        readExcelSheetRows,
        UMMI_SESSION_TYPES,
        getUmmiSessionMeta,
        formatStudentAbsenceBadgeHtml,
        calculateClassRankings,
        getStudentClassRank,
        formatRupiah,
        parseRupiah,
        attachRupiahMask,
        initRupiahInputs,
        bindBoundedMoneyInput,
        FINANCE_CATEGORIES,
        getFinanceCategories,
        getAllFinanceCategories,
        resolveFinanceAccounts,
        VA_BIN_MUAMALAT,
        BILLING_CATEGORIES,
        getBillingCategoryMeta,
        getBillBalance,
        generateMuamalatVaNumber,
        formatMuamalatVaDisplay,
        getInvoicePrintUrl,
        ROLES,
        PRIMARY_ROLES,
        ROLE_LABELS,
        UNIT_LABELS,
        buildTeachingLabels,
        NAV_ITEMS,
        PERSONAL_GTK_NAV,
        PURE_EKSTRA_PERSONAL_NAV,
        DEFAULT_SETTINGS,
        SCHEDULE_DAY_DEFS,
        APP_DEFAULTS,
        escapeHtml,
        normalizeSettings,
        normalizeAssignments,
        toArray,
        getRoleLabel,
        getRoleAssignments,
        getUserEffectiveAssignments,
        getRoleAssignmentLabel,
        formatAssignmentLabel,
        buildMasterId,
        isRandomPushId,
        extractClassIdFromAssignment,
        getWaliKelasAssignmentCode,
        normalizeAssignmentCode,
        getEkstraAssignmentCode,
        getEkstraAssignmentOptions,
        renderAssignmentCheckboxGrid,
        getEkstraPembinaCandidates,
        getRoleNav,
        getRoleBadgeClass,
        getAssignmentBadgeClass,
        isTeachingAssignment,
        isAcademicTeachingAssignment,
        isUserUmmi,
        isUserEkstra,
        isTeacher,
        isGTK,
        canAccessPersonalSalarySlip,
        isUserInRole,
        isPureGuruEkstra,
        isPureGuruUmmi,
        formatUserName,
        isActiveStudent,
        normalizePeriodYear,
        normalizeSemesterCode,
        getPeriodPathKey,
        getSemesterDateRange,
        getAcademicScorePredicate,
        SUBJECT_CATEGORIES,
        normalizeSubjectCategory,
        getSubjectCategoryMeta,
        normalizeSubjectCode,
        resolveSubjectCode,
        resolveRaporSubjects,
        normalizeNis,
        getStudentUid,
        getStudentEmail,
        resolveStudentLoginEmail,
        extractStudentNisFromEmail,
        formatStudentBirthDatePassword,
        getStudentDefaultPassword,
        cleanPersonName,
        formatPersonTitleCase,
        formatSchoolName,
        formatTitleCase,
        formatSentenceCase,
        INPUT_CASING_RULES,
        resolveFieldCasingMode,
        normalizeFieldValueByMode,
        INPUT_NUMERIC_RULES,
        resolveNumericFieldRule,
        sanitizeNumericValue,
        validateNumericFieldValue,
        validateNumericRecord,
        installGlobalInputCasing,
        getGtkUid,
        getGtkEmpId,
        getDefaultEmailFromUid,
        formatClassLabelFromId,
        normalizePublicImageUrl,
        normalizeGraduationYear,
        normalizeGtkEducation,
        padRtRwNumber,
        formatRtRw,
        normalizeGtkAddress,
        normalizePlaceName,
        formatIndonesianRegionLabel,
        normalizeAddressDetail,
        composeIndonesianAddress,
        getGtkHierarchyRank,
        compareGtkHierarchy,
        DAPODIK_OPTIONS,
        GTK_SELF_EDITABLE_FIELDS,
        STUDENT_DAPODIK_FIELDS,
        normalizeDapodikEducation: S.normalizeDapodikEducation || ((v = '') => String(v || '').trim()),
        normalizeDapodikOccupation: S.normalizeDapodikOccupation || ((v = '') => String(v || '').trim()),
        normalizeDapodikIncome: S.normalizeDapodikIncome || ((v = '') => String(v || '').trim()),
        normalizeDapodikResidence: S.normalizeDapodikResidence || ((v = '') => String(v || '').trim()),
        normalizeDapodikTransport: S.normalizeDapodikTransport || ((v = '') => String(v || '').trim()),
        normalizeDapodikSpecialNeeds: S.normalizeDapodikSpecialNeeds || ((v = '') => String(v || '').trim()),
        buildStudentDapodikExportRows: S.buildStudentDapodikExportRows || (() => []),
        buildLibraryMemberPayload,
        buildGtkPublicRecord,
        ALUMNI_SCHOOL_TYPES: S.ALUMNI_SCHOOL_TYPES || [],
        ALUMNI_ENTRY_TRACKS: S.ALUMNI_ENTRY_TRACKS || [],
        resolveAlumniBatchYear: S.resolveAlumniBatchYear || ((v, b = 0) => ({ batch: parseInt(b, 10) || 0, academicYear: String(v || '') })),
        buildPublicAlumniPayload: S.buildPublicAlumniPayload || ((id, a) => ({ id, ...(a || {}) })),
        getStudentNis,
        getAuthWorkerUrl,
        getStudentNisn,
        formatStudentIdentity,
        getClassPhase,
        hasAnyUnit,
        getLocalDateStr,
        getTodayDateStr: getLocalDateStr,
        getLocalMonthStr,
        getAttendanceSchedule,
        isCustomAttendanceRecord,
        getAttendanceProofUrls,
        renderAttendanceProofButtonsHtml,
        buildAttendanceScheduleSnapshot,
        evaluateAttendanceLateness,
        isAttendanceLate,
        validateAttendanceWindow,
        TAHFIDZ_ENTRY_TYPES,
        TAHFIDZ_ENTRY_LABELS,
        TASMI_TARGET_OPTIONS,
        formatTasmiTargetLabel,
        formatTasmiTargetShort,
        TASMI_EXAM_CATEGORIES,
        UMMI_LEVELS: S.UMMI_LEVELS || [],
        UMMI_LEVEL_DESCS: S.UMMI_LEVEL_DESCS || {},
        getUmmiLevelRank: S.getUmmiLevelRank || (() => -1),
        normalizeUmmiLevel: S.normalizeUmmiLevel || ((v, f = '') => v || f),
        doesUmmiRombelMatchLevel: S.doesUmmiRombelMatchLevel || (() => false),
        getUmmiMappingIndex: S.getUmmiMappingIndex || (() => ({ activeStudents: [], mappedStudents: [], unmappedStudents: [], studentRombelMap: {} })),
        timeToMinutes,
        calculateGradeSummary,
        EKSTRA_SCORE_PREDICATES,
        normalizeEkstraGrade,
        getEkstraScorePredicate,
        extractEkstraShortDesc,
        formatEkstraDescription,
        CHARACTER_SCORE_PREDICATES,
        CHARACTER_GRADE_SCALE,
        CHARACTER_GRADE_NUMERIC,
        normalizeCharacterGrade,
        characterGradeToNumeric,
        numericToCharacterGrade,
        getCharacterScorePredicate,
        extractCharacterShortDesc,
        formatCharacterDescription,
        PAYROLL_CUTOFF_START,
        PAYROLL_CUTOFF_END,
        parseLocalDateStr,
        getAttendanceGeofence,
        getPayrollCutoffConfig,
        getPayrollCutoffRange,
        getPayrollCutoffRangeFromPeriodKey,
        getDefaultSalaryPeriodKey,
        DEFAULT_PAYROLL_CONFIG: S.DEFAULT_PAYROLL_CONFIG || {},
        normalizePayrollConfig: S.normalizePayrollConfig || ((x) => x || {}),
        resolveEmployeeSalaryGroup: S.resolveEmployeeSalaryGroup || (() => 'gtk'),
        resolvePayrollProfileDefaults: S.resolvePayrollProfileDefaults || ((p) => p || {}),
        calculatePayrollRow: S.calculatePayrollRow || (() => ({})),
        calculateEkstraAssignmentLine: S.calculateEkstraAssignmentLine || (() => ({})),
        summarizePayrollAttendanceRange,
        calculateAttendanceGrade,
        getAttendanceGradeMeta,
        getAcademicYearDateRange,
        calculateClassRankings,
        getStudentClassRank,
        resolveEmployeeNbm,
        getHeadmasterProfile,
        getUnitLeaderProfile,
        getFinanceTreasurerProfile,
        formatDateLongId,
        getOfficialSignaturesHtml,
        getOfficialPrintDocumentHtml,
        openOfficialPrintWindow,
        attachSearchableSelect,
        enhanceSearchableSelects,
        formatReportDateId,
        resolveSalarySlipData,
        ATTENDANCE_MOTIVATIONS,
        getDailyAttendanceMotivation,
        getRandomAttendanceMotivation,
        renderAttendanceQuoteCardHtml,
        showAttendanceSuccessModal,
        getDashboardHeroHtml,
        getUnitHeroHtml,
        canManageAnnouncements,
        isAnnouncementVisible,
        showAddAnnouncementModal,
        renderRichText,
        renderBulletinBoard,
        attendanceGeofence: SCHOOL_GEOFENCE,
        SCHOOL_GEOFENCE,
        GTK_LEAVE_TYPES,
        GTK_LEAVE_POLICY,
        formatGtkLeaveTypeLabel,
        evaluateGtkSanction
    });
})();
