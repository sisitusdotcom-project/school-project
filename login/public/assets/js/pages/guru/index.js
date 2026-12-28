const GuruPages = {
async renderDashboard(container) {
const role = Auth.currentRole || Auth.userData?.role;
const userAssignments = Auth.currentAssignments || AppConfig.getRoleAssignments(Auth.userData || {});
if (AppConfig.isPureGuruEkstra(role, userAssignments)) {
await GuruPages.renderEkstraDashboard(container);
return;
}
if (AppConfig.isPureGuruUmmi(role, userAssignments)) {
await GuruPages.renderUmmiDashboard(container);
return;
}
Router.setTitle('Beranda', 'Selamat datang di Dasbor Digital Sekolah.');
const today = new Date();
const dateStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr(today) : today.toISOString().slice(0, 10);
const timeStr = today.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const [classArr, students, myAtt, mySchedules, allSubjects, allClasses, directoryData, travelData, myAttHist, settingsData] = await Promise.all([
DB.getClassesForTeacher(Auth.currentUser.uid),
DB.getAllStudents(),
DB.getTeacherAttendance(dateStr, Auth.currentUser.uid),
DB.getSchedulesByTeacher(Auth.currentUser.uid),
DB.getSubjects(),
DB.getClasses(),
DB._readCollection ? DB._readCollection('personnel/directory', {}) : Promise.resolve({}),
DB._readCollection ? DB._readCollection('personnel/official_travel', {}) : Promise.resolve({}),
DB.getTeacherAttendanceHistory(Auth.currentUser.uid, 60).catch(() => []),
DB.getSettings().catch(() => ({}))
]);
const user = Auth.userData || Auth.currentUser || {};
const uid = user.uid || Auth.currentUser?.uid;
const dirList = DB.toArray(directoryData);
const cleanUserName = (user.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const empProfile = dirList.find(d => d.userId === uid || (d.name && d.name.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanUserName)) || {};
let teacherPosition = empProfile.position || empProfile.jabatan || user.position || user.jabatan || '';
if (!teacherPosition) {
teacherPosition = classArr.length === 1 ? `Guru Kelas ${classArr[0].name}` : (classArr.length > 1 ? 'Guru Kelas' : 'Guru Mata Pelajaran');
}
const myTravels = DB.toArray(travelData).filter(t => (t.gtkId && t.gtkId === uid) || (t.teacherId && t.teacherId === uid) || (t.createdBy && t.createdBy === uid)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
const gradeResult = AppConfig.calculateAttendanceGrade(DB.toArray(myAttHist), { attendanceRules: settingsData?.attendanceRules });
const heroHtml = AppConfig.getDashboardHeroHtml({
user,
empProfile,
attendanceRecord: myAtt,
position: teacherPosition,
date: today
});
const studentCount = DB.toArray(students).filter(s => AppConfig.isActiveStudent(s) && classArr.some(c => c.id === s.classId)).length;
const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const todayDayName = dayNames[today.getDay()];
const tomorrowDate = new Date(today);
tomorrowDate.setDate(today.getDate() + 1);
const tomorrowDayName = dayNames[tomorrowDate.getDay()];
const teacherScheds = mySchedules || [];
const todayScheds = teacherScheds.filter(s => s.day === todayDayName).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
const tomorrowScheds = teacherScheds.filter(s => s.day === tomorrowDayName).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
const renderSchedItems = (items) => {
if (!items.length) return '<p class="guru-sched-empty">Tidak ada jadwal mengajar tatap muka.</p>';
return items.map(s => {
const cls = s.classId ? allClasses[s.classId] : null;
const sub = s.subjectId ? allSubjects[s.subjectId] : null;
const clsName = cls ? cls.name : (s.className || s.classId || '-');
const subName = sub ? sub.name : (s.subjectName || s.subject || s.activityName || s.activity || s.subjectId || 'Kegiatan Pembelajaran');
return `<div class="guru-sched-item"><div><strong class="guru-sched-sub">${AppConfig.escapeHtml(subName)}</strong><div class="guru-sched-cls">Kelas: ${AppConfig.escapeHtml(clsName)}</div></div><span class="badge badge-primary guru-sched-badge">${s.startTime || '-'} - ${s.endTime || '-'}</span></div>`;
}).join('');
};
const activeDays = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].filter(d => teacherScheds.some(s => s.day === d));
const fullWeekSchedRows = activeDays.length ? activeDays.map(d => {
const dayItems = teacherScheds.filter(s => s.day === d).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
const headerRow = `<tr><td colspan="3" class="guru-sched-day-divider"><div class="guru-sched-day-head"><span class="guru-sched-day-name"><i class="ph ph-calendar-check"></i> ${d}</span><span class="badge badge-neutral">${dayItems.length} Sesi / JP</span></div></td></tr>`;
const itemRows = dayItems.map(s => {
const cls = s.classId ? allClasses[s.classId] : null;
const sub = s.subjectId ? allSubjects[s.subjectId] : null;
const clsName = cls ? cls.name : (s.className || s.classId || '-');
const subName = sub ? sub.name : (s.subjectName || s.subject || s.activityName || s.activity || s.subjectId || 'Kegiatan Pembelajaran');
const roomLabel = s.room ? ` &middot; <span class="text-muted"><i class="ph ph-door"></i> ${AppConfig.escapeHtml(s.room)}</span>` : '';
return `<tr><td><span class="badge badge-outline">${s.startTime || '-'} - ${s.endTime || '-'}</span></td><td><strong class="guru-sched-sub-name">${AppConfig.escapeHtml(subName)}</strong></td><td><span class="guru-sched-cls-name">${AppConfig.escapeHtml(clsName)}</span>${roomLabel}</td></tr>`;
}).join('');
return headerRow + itemRows;
}).join('') : '<tr><td colspan="3" class="text-center text-muted">Belum ada jadwal mengajar yang diterbitkan.</td></tr>';
container.innerHTML = `
${heroHtml}
${gradeResult.isPoorGrade ? `
<div class="panel-callout att-warning-banner section-spacer">
<div class="att-warning-title"><i class="ph ph-warning-circle"></i><span>${AppConfig.escapeHtml(gradeResult.warningTitle || 'Peringatan Evaluasi Kehadiran')} (${AppConfig.escapeHtml(gradeResult.academicYear || '')})</span></div>
<p class="att-warning-desc">${AppConfig.escapeHtml(gradeResult.warningText || 'Grade kehadiran atau ketepatan Anda berada di bawah standar. Mohon tingkatkan disiplin kehadiran.')}</p>
</div>` : ''}
<section class="card-grid section-spacer">
<div class="card stat-card">
<div class="stat-icon stat-icon--success"><i class="ph ph-map-pin"></i></div>
<div><p class="stat-value">${myAtt ? (myAtt.time_in ? '✓' : '—') : '—'}</p><p class="stat-label text-muted">Presensi Datang</p></div>
</div>
<a href="#/attendance" class="card stat-card stat-card--interactive">
<div class="stat-icon stat-icon--warning"><i class="ph ph-medal"></i></div>
<div><p class="stat-value">${gradeResult.overallScore.toFixed(0)}% (${gradeResult.overallGrade})</p><p class="stat-label text-muted">${AppConfig.escapeHtml(gradeResult.overallKeterangan)}</p></div>
</a>
<div class="card stat-card">
<div class="stat-icon stat-icon--primary"><i class="ph ph-users-three"></i></div>
<div><p class="stat-value">${studentCount}</p><p class="stat-label text-muted">Siswa di kelas saya</p></div>
</div>
<div class="card stat-card">
<div class="stat-icon stat-icon--danger"><i class="ph ph-chalkboard-teacher"></i></div>
<div><p class="stat-value">${classArr.length}</p><p class="stat-label text-muted">Kelas terlibat</p></div>
</div>
</section>
<section class="card section-spacer">
<div class="card-header guru-card-header">
<h3 class="card-title"><i class="ph ph-calendar-check"></i> Jadwal Mengajar</h3>
<div class="card-actions">
<button type="button" class="btn btn-outline btn-xs" id="btn-toggle-guru-sched"><i class="ph ph-calendar"></i> Jadwal 1 Pekan</button>
</div>
</div>
<div class="card-body">
<div class="guru-sched-grid">
<div class="guru-sched-box">
<div class="guru-sched-head">
<strong class="guru-sched-title"><i class="ph ph-clock"></i> Mengajar Hari Ini (${todayDayName})</strong>
<span class="badge ${todayScheds.length ? 'badge-primary' : 'badge-neutral'}">${todayScheds.length} Sesi</span>
</div>
${renderSchedItems(todayScheds)}
</div>
<div class="guru-sched-box">
<div class="guru-sched-head">
<strong class="guru-sched-title"><i class="ph ph-arrow-right"></i> Mengajar Besok (${tomorrowDayName})</strong>
<span class="badge ${tomorrowScheds.length ? 'badge-success' : 'badge-neutral'}">${tomorrowScheds.length} Sesi</span>
</div>
${renderSchedItems(tomorrowScheds)}
</div>
</div>
<div id="guru-sched-week-wrap" class="guru-sched-week hidden">
<div class="guru-sched-week-toolbar">
<div class="guru-sched-week-title"><i class="ph ph-calendar-blank"></i> <strong>Rincian Jadwal Mengajar 1 Pekan</strong> (${teacherScheds.length} Sesi / JP)</div>
<a href="#/guru/schedules" class="btn btn-outline btn-xs"><i class="ph ph-table"></i> Matriks Lengkap &rarr;</a>
</div>
<div class="table-wrap">
<table class="table guru-sched-week-table">
<thead><tr><th class="guru-sched-time-th">Waktu</th><th>Mata Pelajaran</th><th>Kelas & Ruang</th></tr></thead>
<tbody>${fullWeekSchedRows}</tbody>
</table>
</div>
</div>
</div>
</section>
<section class="card section-spacer">
<div class="card-header guru-card-header">
<h3 class="card-title"><i class="ph ph-airplane-takeoff"></i> Perjalanan Dinas</h3>
<div class="card-actions">
<a href="#/gtk/official-travel" class="btn btn-outline btn-xs"><i class="ph ph-plus-circle"></i> Ajukan Dinas</a>
</div>
</div>
<div class="card-body">
${myTravels.length ? `
<div class="table-responsive">
<table class="table">
<thead><tr><th>Tanggal</th><th>Acara / Kegiatan</th><th>Lokasi</th><th>Status</th><th>Vakasi</th></tr></thead>
<tbody>
${myTravels.slice(0, 5).map(tr => {
const badgeClass = tr.status === 'Disetujui' ? 'badge-success' : (tr.status === 'Ditolak' ? 'badge-danger' : 'badge-warning');
const vakasiFormatted = tr.vakasi ? AppConfig.formatRupiah(tr.vakasi) : '—';
return `<tr>
<td><strong>${AppConfig.formatDateId ? AppConfig.formatDateId(tr.date) : (tr.date || '-')}</strong></td>
<td><strong>${AppConfig.escapeHtml(tr.eventTheme || '-')}</strong><div class="text-muted travel-sub-note">${AppConfig.escapeHtml(tr.invitingInstitution || '')}</div></td>
<td>${AppConfig.escapeHtml(tr.location || '-')}</td>
<td><span class="badge ${badgeClass}">${AppConfig.escapeHtml(tr.status || 'Diajukan')}</span></td>
<td><strong class="travel-vakasi-val">${vakasiFormatted}</strong></td>
</tr>`;
}).join('')}
</tbody>
</table>
</div>
${myTravels.length > 5 ? `<div class="travel-all-wrap"><a href="#/gtk/official-travel" class="btn btn-sm btn-ghost">Lihat Seluruh Riwayat (${myTravels.length} tugas) &rarr;</a></div>` : ''}
` : `
<div class="travel-empty-box">
<i class="ph ph-airplane-landing travel-empty-icon"></i>
<p class="travel-empty-text">Belum ada riwayat tugas dinas yang tercatat.</p>
<div class="travel-empty-btn-wrap">
<a href="#/gtk/official-travel" class="btn btn-xs btn-primary"><i class="ph ph-plus-circle"></i> Buat Pengajuan</a>
</div>
</div>
`}
</div>
</section>
<section class="card section-spacer">
<div class="card-header guru-card-header">
<h3 class="card-title"><i class="ph ph-lightning"></i> Aksi Cepat Guru</h3>
</div>
<div class="card-body">
<div class="quick-nav-grid">
<a href="#/attendance" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-map-pin"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Presensi Saya</div>
<div class="quick-nav-desc">Catat presensi GPS masuk / pulang</div>
</div>
</a>
<a href="#/guru/academic" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-check-square"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Nilai Akademik</div>
<div class="quick-nav-desc">Input nilai mapel yang diampu</div>
</div>
</a>
<a href="#/curriculum/syllabus" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-upload-simple"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Perangkat Ajar</div>
<div class="quick-nav-desc">Unggah modul ajar & RPP</div>
</div>
</a>
<a href="#/guru/portfolio" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-folder"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Portofolio Guru</div>
<div class="quick-nav-desc">Dokumentasi karya & sertifikat</div>
</div>
</a>
<a href="#/guru/kpi" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-chart-line-up"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Rapor Kinerja & KPI</div>
<div class="quick-nav-desc">Evaluasi kinerja, pembinaan & rekam jejak SDM</div>
</div>
</a>
<a href="#/guru/student-attendance" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-users-three"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Absensi Siswa</div>
<div class="quick-nav-desc">Presensi harian murid kelas</div>
</div>
</a>
<a href="#/guru/classes" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-chalkboard-teacher"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">E-Rapor Kelas</div>
<div class="quick-nav-desc">Pengisian lembar capaian rapor</div>
</div>
</a>
<a href="#/gtk/official-travel" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-airplane-takeoff"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Perjalanan Dinas</div>
<div class="quick-nav-desc">Pengajuan & riwayat tugas dinas guru</div>
</div>
</a>
<a href="#/gtk/salary-slip" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-receipt"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Slip Gaji Pribadi</div>
<div class="quick-nav-desc">Rincian honorarium & kehadiran cutoff 29-28</div>
</div>
</a>
</div>
</div>
</section>
<div id="guru-bulletin-container" class="section-spacer"></div>
`;
AppConfig.renderBulletinBoard(container.querySelector('#guru-bulletin-container'), { user });
const btnToggle = container.querySelector('#btn-toggle-guru-sched');
const schedWrap = container.querySelector('#guru-sched-week-wrap');
if (btnToggle && schedWrap) {
btnToggle.onclick = () => {
const isHidden = schedWrap.classList.contains('hidden');
if (isHidden) {
schedWrap.classList.remove('hidden');
btnToggle.classList.add('active');
btnToggle.innerHTML = '<i class="ph ph-eye-slash"></i> Tutup 1 Pekan';
} else {
schedWrap.classList.add('hidden');
btnToggle.classList.remove('active');
btnToggle.innerHTML = '<i class="ph ph-calendar"></i> Jadwal 1 Pekan';
}
};
}
},
async renderClasses(container) {
Router.setTitle('Kelas & E-Rapor', 'Pusat pengelolaan penilaian akademik, karakter, dan pencetakan rapor rombel.');
const uid = Auth.currentUser.uid;
const [classArr, students, subjects, settings] = await Promise.all([
DB.getClassesForTeacher(uid),
DB.getAllStudents(),
DB.getSubjects(),
DB.getSettings()
]);
const studentArr = DB.toArray(students);
if (!classArr.length) {
container.innerHTML = `<div class="card"><p class="text-muted">Anda belum ditugaskan mengajar di kelas manapun. Hubungi waka kurikulum untuk pemetaan rombel.</p></div>`;
return;
}
const cards = classArr.map(c => {
const isWali = c.teacherId === uid;
const count = studentArr.filter(s => AppConfig.isActiveStudent(s) && s.classId === c.id).length;
const mySubjectIds = Object.keys(c.subjectTeachers || {}).filter(subId => c.subjectTeachers[subId] === uid);
const mySubjectNames = mySubjectIds.map(sid => (subjects[sid] && subjects[sid].name) || sid);
const firstSubId = mySubjectIds[0] || '';
let roleBadge = '';
let teachingNote = '';
let actionButtons = '';
if (isWali) {
roleBadge = '<span class="badge badge-primary"><i class="ph ph-star"></i> Wali Kelas</span>';
teachingNote = mySubjectNames.length ? `Wali Kelas · Mengampu: ${AppConfig.escapeHtml(mySubjectNames.join(', '))}` : 'Wali Kelas & Penanggung Jawab Rapor Rombel';
actionButtons = `
<div class="card-actions-wrapper">
<div class="card-actions-row">
<a href="#/guru/academic?classId=${c.id}" class="btn btn-primary btn-sm"><i class="ph ph-check-square"></i> Input Nilai Mapel</a>
<a href="#/guru/assess/${c.id}" class="btn btn-outline btn-sm"><i class="ph ph-star"></i> Nilai Karakter (P3)</a>
</div>
<div class="card-actions-row">
<a href="#/guru/additional?classId=${c.id}" class="btn btn-outline btn-sm"><i class="ph ph-note-pencil"></i> Catatan Rapor</a>
<a href="#/guru/leger?classId=${c.id}" class="btn btn-outline btn-sm"><i class="ph ph-table"></i> Buku Leger</a>
<button type="button" class="btn btn-outline btn-sm btn-print-modal-cls" data-print-cls="${c.id}"><i class="ph ph-printer"></i> Cetak Rapor Murid</button>
</div>
</div>
`;
} else {
roleBadge = '<span class="badge badge-success"><i class="ph ph-chalkboard-teacher"></i> Guru Mapel</span>';
teachingNote = mySubjectNames.length ? `Mengampu: <strong>${AppConfig.escapeHtml(mySubjectNames.join(', '))}</strong>` : 'Guru Pengampu Mata Pelajaran';
actionButtons = `
<div class="card-actions-wrapper">
<div class="card-actions-row">
<a href="#/guru/academic?classId=${c.id}${firstSubId ? `&subjectId=${firstSubId}` : ''}" class="btn btn-primary btn-sm"><i class="ph ph-check-square"></i> Input Nilai ${AppConfig.escapeHtml(mySubjectNames[0] || 'Mapel')}</a>
<a href="#/guru/observe/${c.id}" class="btn btn-outline btn-sm"><i class="ph ph-chat-text"></i> Catatan</a>
<a href="#/guru/leger?classId=${c.id}" class="btn btn-outline btn-sm"><i class="ph ph-table"></i> Leger</a>
</div>
</div>
`;
}
return `
<div class="card class-card">
<div class="card-header">
<h3 class="card-title">${AppConfig.escapeHtml(c.name)}</h3>
${roleBadge}
</div>
<div class="class-teaching-note">${teachingNote}</div>
<p class="text-muted">${count} murid terdaftar</p>
${actionButtons}
</div>`;
}).join('');
container.innerHTML = `
<div class="card-grid">${cards}</div>
<div class="modal-overlay" id="modal-rapor-print">
<div class="modal modal-lg">
<div class="modal-header">
<h3 class="modal-title" id="rapor-modal-title">Cetak Lembar Rapor F4</h3>
<button class="btn-icon" data-close-modal="modal-rapor-print"><i class="ph ph-x"></i></button>
</div>
<div class="modal-body">
<div class="rapor-modal-filters">
<div class="form-group">
<label class="small text-muted">Pilih Semester</label>
<select id="rapor-modal-sem" class="form-control">
<option value="1" ${String(settings?.currentSemester || '1') === '1' ? 'selected' : ''}>Semester 1 (Ganjil)</option>
<option value="2" ${String(settings?.currentSemester || '1') === '2' ? 'selected' : ''}>Semester 2 (Genap)</option>
</select>
</div>
<div class="form-group">
<label class="small text-muted">Tahun Ajaran</label>
<input type="text" id="rapor-modal-year" class="form-control" value="${settings?.currentAcademicYear || '2026/2027'}" readonly>
</div>
</div>
<div class="rapor-batch-bar" id="rapor-batch-bar">
<div class="rapor-batch-info">
<div class="rapor-batch-title"><i class="ph ph-stack"></i> Cetak Massal Satu Rombel</div>
<p class="rapor-batch-sub">Cetak seluruh rapor F4 &amp; lampiran karakter murid sekaligus dalam satu dokumen.</p>
</div>
<a id="btn-print-rapor-massal" href="print.html" target="_blank" class="btn btn-primary btn-sm"><i class="ph ph-printer"></i> Cetak Massal Rapor</a>
</div>
<p class="text-muted soft-note">Atau pilih murid di bawah ini untuk mencetak satuan dan melihat riwayat pembelajaran.</p>
<div id="rapor-students-list" class="rapor-students-list"></div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-rapor-print">Tutup</button>
</div>
</div>
</div>
<div class="modal-overlay" id="modal-student-history">
<div class="modal modal-lg">
<div class="modal-header">
<h3 class="modal-title" id="history-modal-title"><i class="ph ph-clock-counter-clockwise"></i> Riwayat Laporan Pembelajaran Siswa</h3>
<button class="btn-icon" data-close-modal="modal-student-history"><i class="ph ph-x"></i></button>
</div>
<div class="modal-body">
<div id="history-modal-content"></div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-student-history">Tutup</button>
</div>
</div>
</div>
`;
container.querySelectorAll('.btn-print-modal-cls').forEach(btn => {
btn.onclick = async () => {
const classId = btn.dataset.printCls;
const targetClass = classArr.find(c => c.id === classId);
if (!targetClass) return;
const classStudents = studentArr.filter(s => AppConfig.isActiveStudent(s) && s.classId === classId).sort((a, b) => a.name.localeCompare(b.name));
document.getElementById('rapor-modal-title').textContent = `Cetak Rapor Kelas ${targetClass.name}`;
const listContainer = document.getElementById('rapor-students-list');
const batchBar = document.getElementById('rapor-batch-bar');
const batchBtn = document.getElementById('btn-print-rapor-massal');
if (!classStudents.length) {
if (batchBar) batchBar.classList.add('hidden');
listContainer.innerHTML = '<div class="card text-center text-muted p-3">Belum ada data murid terdaftar di kelas ini.</div>';
} else {
if (batchBar) batchBar.classList.remove('hidden');
listContainer.innerHTML = '<div class="card text-center text-muted p-3"><i class="ph ph-spinner"></i> Memuat data murid & peringkat...</div>';
document.getElementById('modal-rapor-print').classList.add('active');
const year = settings?.currentAcademicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
const semSelect = document.getElementById('rapor-modal-sem');
const defaultModalSem = AppConfig.normalizeSemesterCode ? AppConfig.normalizeSemesterCode(settings?.currentSemester || '1') : (String(settings?.currentSemester || '1') === '2' ? '2' : '1');
if (semSelect) semSelect.value = defaultModalSem;
let currentModalSem = parseInt(semSelect ? semSelect.value : defaultModalSem, 10) || 1;
const renderStudentPrintRows = async (chosenSem) => {
if (batchBtn) {
batchBtn.href = AppConfig.getReportPrintUrl({ classId, sem: chosenSem, year });
batchBtn.innerHTML = `<i class="ph ph-printer"></i> Cetak Massal (${classStudents.length} Murid)`;
}
const rankMap = await DB.getClassRankings(year, chosenSem, classId);
listContainer.innerHTML = classStudents.map((s, idx) => {
const rankInfo = rankMap[s.id];
const rankBadge = (rankInfo && rankInfo.isTop10 && rankInfo.text) ? `<span class="badge badge-primary"><i class="ph ph-medal"></i> ${AppConfig.escapeHtml(rankInfo.text)}</span>` : '';
const studentPrintUrl = AppConfig.getReportPrintUrl({ studentId: s.id, sem: chosenSem, year });
return `
<div class="rapor-student-row">
<div class="rapor-student-info">
<span class="badge badge-primary rapor-student-num">${idx + 1}</span>
<div class="rapor-student-detail">
<div class="rapor-student-name">${AppConfig.escapeHtml(s.name)}</div>
<div class="rapor-student-meta">
<span>${AppConfig.formatStudentIdentity(s)}</span>
<span class="badge badge-success"><i class="ph ph-book-open"></i> Ummi: ${AppConfig.escapeHtml(s.ummiLevel || 'Pra-Jilid')}</span>
${rankBadge}
</div>
</div>
</div>
<div class="rapor-student-actions">
<a href="${studentPrintUrl}" target="_blank" class="btn btn-primary btn-sm"><i class="ph ph-printer"></i> Cetak Rapor</a>
<button type="button" class="btn btn-outline btn-sm btn-student-history" data-student-id="${s.id}" data-student-name="${AppConfig.escapeHtml(s.name)}" data-student-nis="${AppConfig.escapeHtml(s.nis || '-')}"><i class="ph ph-clock-counter-clockwise"></i> Riwayat</button>
</div>
</div>
`;
}).join('');
listContainer.querySelectorAll('.btn-student-history').forEach(hBtn => {
hBtn.onclick = async () => {
const stId = hBtn.dataset.studentId;
const stName = hBtn.dataset.studentName;
const stNis = hBtn.dataset.studentNis;
document.getElementById('history-modal-title').innerHTML = `<i class="ph ph-clock-counter-clockwise"></i> Riwayat Pembelajaran: ${AppConfig.escapeHtml(stName)} (${AppConfig.escapeHtml(stNis)})`;
const cEl = document.getElementById('history-modal-content');
cEl.innerHTML = '<div class="p-3 text-center text-muted"><i class="ph ph-spinner ph-spin"></i> Memuat seluruh rekaman riwayat pembelajaran...</div>';
document.getElementById('modal-student-history').classList.add('active');
const history = await DB.getStudentLearningHistory(stId);
if (!history.length) {
cEl.innerHTML = '<div class="card text-center text-muted p-3">Belum ada riwayat nilai atau rapor tercatat untuk murid ini.</div>';
} else {
cEl.innerHTML = `
<p class="text-muted small mb-3">Arsip laporan hasil pembelajaran dan e-rapor murid dari kelas 1 sampai kelas aktif saat ini:</p>
<div class="history-list">
${history.map(h => `
<div class="history-card-item">
<div class="history-card-header">
<div>
<strong>Tahun Ajaran ${AppConfig.escapeHtml(h.year)} — Semester ${h.sem}</strong> ${h.isCurrent ? '<span class="badge badge-primary">Semester Berjalan</span>' : '<span class="badge badge-neutral">Arsip</span>'}
<div class="history-card-meta">
Rata-rata Nilai: <strong>${h.avgScore}</strong> (${h.gradeCount} Mapel) · Sakit: ${h.attendance.sakit || 0}, Izin: ${h.attendance.izin || 0}, Alpa: ${h.attendance.alpa || 0}
</div>
</div>
<a href="${AppConfig.getReportPrintUrl({ studentId: stId, sem: h.sem, year: h.year })}" target="_blank" class="btn btn-outline btn-sm">
<i class="ph ph-printer"></i> Cetak Rapor Sem ${h.sem}
</a>
</div>
${h.note && h.note !== '-' ? `<p class="small text-muted mb-0"><strong>Catatan Wali Kelas:</strong> ${AppConfig.escapeHtml(h.note)}</p>` : ''}
</div>
`).join('')}
</div>
`;
}
};
});
};
await renderStudentPrintRows(currentModalSem);
if (semSelect) {
semSelect.onchange = (e) => {
currentModalSem = parseInt(e.target.value, 10) || 1;
renderStudentPrintRows(currentModalSem);
};
}
return;
}
document.getElementById('modal-rapor-print').classList.add('active');
};
});
},
async renderAssessment(container, classId) {
const [classes, charData, settings] = await Promise.all([
DB.getClasses(),
DB.getCharacters(),
DB.getSettings()
]);
const cls = classes[classId];
if (!cls) {
container.innerHTML = '<div class="card"><p class="error-text">Kelas tidak ditemukan.</p></div>';
return;
}
Router.setTitle(`Penilaian ${cls.name}`, `${settings.currentAcademicYear} — Semester ${settings.currentSemester}`);
const studentData = await DB.getStudentsByClass(classId);
const studentArr = DB.toArray(studentData).filter(s => AppConfig.isActiveStudent(s)).sort((a, b) => a.name.localeCompare(b.name));
const charArr = DB.toArray(charData).filter(c => c.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
if (!studentArr.length) {
container.innerHTML = `<div class="card"><p class="text-muted">Belum ada siswa di kelas ini. Minta admin menambahkan data siswa.</p></div>`;
return;
}
if (!charArr.length) {
container.innerHTML = `<div class="card"><p class="text-muted">Belum ada indikator karakter aktif. Minta admin untuk menambahkan indikator.</p></div>`;
return;
}
const hashQuery = window.location.hash.includes('?') ? window.location.hash.split('?')[1] : '';
const assessParams = new URLSearchParams(hashQuery);
const year = settings.currentAcademicYear;
const sem = AppConfig.normalizeSemesterCode ? AppConfig.normalizeSemesterCode(assessParams.get('sem') || settings.currentSemester || '1') : (assessParams.get('sem') || settings.currentSemester || '1');
const finalization = await DB.getRaporFinalization(year, sem, classId);
const isAdminOrCurrAssess = DB._currentUserIsAdmin() || Auth.hasRole(AppConfig.ROLES.CURRICULUM) || Auth.hasUnit('WAKA_KURIKULUM') || Auth.hasUnit('STAF_KURIKULUM');
const isAssessLocked = Boolean(finalization?.finalized) && !isAdminOrCurrAssess;
Router.setTitle(`Penilaian ${cls.name}`, `${year} — Semester ${sem}`);
const allScores = {};
await Promise.all(studentArr.map(async s => {
allScores[s.id] = await DB.getAssessments(year, sem, s.id);
}));
const charById = {};
charArr.forEach(c => { charById[c.id] = c; });
const gradeScale = AppConfig.CHARACTER_GRADE_SCALE || ['A', 'B', 'C', 'D'];
const getRowPreview = (gradeCode, customShort, ch) => {
const effectiveShort = String(customShort || '').trim() || (ch && ch.shortDescription) || '';
return gradeCode ? AppConfig.formatCharacterDescription(gradeCode, effectiveShort, ch ? ch.name : '') : '';
};
const studentCards = studentArr.map(s => {
const ratingRows = charArr.map(ch => {
const saved = allScores[s.id]?.[ch.id] || {};
const existing = AppConfig.normalizeCharacterGrade(saved.score);
const defaultFallbackClause = `dalam aspek ${ch.name}`.toLowerCase();
const savedDescFallbackOnly = !saved.shortDescription && saved.description && saved.description.toLowerCase().includes(defaultFallbackClause);
const teacherShort = AppConfig.extractCharacterShortDesc(saved.shortDescription || (savedDescFallbackOnly ? '' : (saved.description || '')));
const placeholderText = ch.shortDescription
? `Singkat: ${ch.shortDescription} (opsional ubah)`
: `Keterangan singkat opsional (kosongkan untuk otomatis aspek ${ch.name})`;
const previewText = getRowPreview(existing, teacherShort, ch);
const btns = gradeScale.map(g => `
<button type="button" class="rating-btn ${existing === g ? 'active' : ''}"
data-score="${g}" data-stu="${s.id}" data-char="${ch.id}"
title="${AppConfig.escapeHtml(`${g} — ${AppConfig.getCharacterScorePredicate(g)}`)}" ${isAssessLocked ? 'disabled' : ''}>${g}</button>
`).join('');
return `
<div class="rating-row" data-stu="${s.id}" data-char="${ch.id}" data-score="${existing}">
<div class="rating-row-main">
<div class="rating-label">${AppConfig.escapeHtml(ch.name)}</div>
<div class="rating-options">${btns}</div>
</div>
<div class="rating-detail-box">
<input type="text" class="rating-short-input" data-stu="${s.id}" data-char="${ch.id}" value="${AppConfig.escapeHtml(teacherShort)}" placeholder="${AppConfig.escapeHtml(placeholderText)}" ${isAssessLocked ? 'disabled' : ''}>
<div class="rating-auto-desc ${previewText ? '' : 'is-empty'}">${previewText ? AppConfig.escapeHtml(previewText) : 'Pilih predikat A–D untuk membuat deskripsi otomatis.'}</div>
</div>
</div>`;
}).join('');
return `
<div class="card assess-card">
<div class="card-header">
<h3 class="card-title assess-card-title">${AppConfig.escapeHtml(s.name)}</h3>
<div class="assess-card-actions">
<a href="${AppConfig.getReportPrintUrl({ studentId: s.id, sem, year })}" target="_blank" class="btn btn-outline btn-sm">
<i class="ph ph-printer"></i> Cetak
</a>
<button type="button" class="btn btn-outline btn-sm btn-open-obs" data-obs-id="${s.id}" data-obs-name="${AppConfig.escapeHtml(s.name)}">
<i class="ph ph-chat-text"></i> Catatan
</button>
</div>
</div>
${ratingRows}
</div>`;
}).join('');
container.innerHTML = `
<div class="card assess-guide-card">
<div class="inline-form">
<div class="form-group filter-group-compact">
<label>Semester Penilaian</label>
<select id="assess-sem-select">
<option value="1" ${String(sem) === '1' ? 'selected' : ''}>Semester 1 (Ganjil)</option>
<option value="2" ${String(sem) === '2' ? 'selected' : ''}>Semester 2 (Genap)</option>
</select>
</div>
${isAssessLocked ? '<span class="badge badge-warning"><i class="ph ph-lock"></i> Rapor Sudah Difinalisasi (Terkunci)</span>' : '<span class="badge badge-success"><i class="ph ph-lock-open"></i> Siap Dinilai</span>'}
</div>
<p class="text-muted assess-guide-text">Ketuk huruf untuk memberi predikat: <strong>A</strong> (Sangat Baik) · <strong>B</strong> (Baik) · <strong>C</strong> (Mulai Berkembang) · <strong>D</strong> (Perlu Bimbingan). Deskripsi rapor otomatis terbentuk dari predikat dan aspek karakter atau keterangan singkat opsional, dan tersimpan otomatis.</p>
</div>
<div class="card-grid">${studentCards}</div>
${GuruPages._obsModal(charArr)}
`;
const assessSemEl = document.getElementById('assess-sem-select');
if (assessSemEl) {
assessSemEl.onchange = (ev) => {
window.location.hash = `#/guru/assess/${classId}?sem=${ev.target.value}`;
};
}
const persistRow = async (row, gradeCode) => {
const stuId = row.dataset.stu;
const charId = row.dataset.char;
const ch = charById[charId];
const normGrade = AppConfig.normalizeCharacterGrade(gradeCode);
const inp = row.querySelector('.rating-short-input');
const customShort = inp ? AppConfig.extractCharacterShortDesc(inp.value) : '';
if (inp && customShort !== inp.value.trim()) inp.value = customShort;
const descEl = row.querySelector('.rating-auto-desc');
const preview = getRowPreview(normGrade, customShort, ch);
if (descEl) {
descEl.textContent = preview || 'Pilih predikat A–D untuk membuat deskripsi otomatis.';
descEl.classList.toggle('is-empty', !preview);
}
if (!normGrade) return;
await DB.saveAssessment(year, sem, stuId, charId, normGrade, Auth.currentUser.uid, {
shortDescription: customShort,
description: preview
});
};
container.onclick = async (e) => {
const obsBtn = e.target.closest('.btn-open-obs');
if (obsBtn) {
GuruPages._openObsModal(obsBtn.dataset.obsId, obsBtn.dataset.obsName);
return;
}
const btn = e.target.closest('.rating-btn');
if (!btn) return;
const row = btn.closest('.rating-row');
const gradeCode = AppConfig.normalizeCharacterGrade(btn.dataset.score);
row.dataset.score = gradeCode;
btn.parentElement.querySelectorAll('.rating-btn').forEach(b => b.classList.remove('active'));
btn.classList.add('active');
try {
await persistRow(row, gradeCode);
} catch (err) {
if (typeof App !== 'undefined' && App.showToast) App.showToast(err.message || 'Gagal menyimpan nilai karakter.', 'error');
else alert(err.message || 'Gagal menyimpan nilai karakter.');
}
};
container.oninput = (e) => {
const inp = e.target.closest('.rating-short-input');
if (!inp) return;
const row = inp.closest('.rating-row');
const gradeCode = AppConfig.normalizeCharacterGrade(row.dataset.score);
const ch = charById[row.dataset.char];
const descEl = row.querySelector('.rating-auto-desc');
const preview = getRowPreview(gradeCode, AppConfig.extractCharacterShortDesc(inp.value), ch);
if (descEl) {
descEl.textContent = preview || 'Pilih predikat A–D untuk membuat deskripsi otomatis.';
descEl.classList.toggle('is-empty', !preview);
}
};
container.onchange = async (e) => {
const inp = e.target.closest('.rating-short-input');
if (!inp) return;
const row = inp.closest('.rating-row');
const gradeCode = AppConfig.normalizeCharacterGrade(row.dataset.score);
try {
await persistRow(row, gradeCode);
} catch (err) {
if (typeof App !== 'undefined' && App.showToast) App.showToast(err.message || 'Gagal menyimpan deskripsi karakter.', 'error');
else alert(err.message || 'Gagal menyimpan deskripsi karakter.');
}
};
},
async renderObserveClass(container, classId) {
const [classes, charData, studentData] = await Promise.all([
DB.getClasses(),
DB.getCharacters(),
DB.getStudentsByClass(classId)
]);
const cls = classes[classId];
if (!cls) {
container.innerHTML = '<div class="card"><p class="error-text">Kelas tidak ditemukan.</p></div>';
return;
}
Router.setTitle(`Catatan observasi — ${cls.name}`, 'Catat perilaku positif atau yang perlu bimbingan.');
const studentArr = DB.toArray(studentData).filter(s => AppConfig.isActiveStudent(s)).sort((a, b) => a.name.localeCompare(b.name));
const charArr = DB.toArray(charData).filter(c => c.active !== false);
const stuOpts = studentArr.map(s => `<option value="${s.id}">${AppConfig.escapeHtml(s.name)}</option>`).join('');
const charOpts = charArr.map(c => `<option value="${c.id}">${AppConfig.escapeHtml(c.name)}</option>`).join('');
const obsData = await DB.getObservationsByTeacher(Auth.currentUser.uid);
const obsArr = DB.toArray(obsData).filter(o => studentArr.some(s => s.id === o.studentId)).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 30);
const obsRows = obsArr.length ? obsArr.map(o => {
const stu = studentArr.find(s => s.id === o.studentId);
const ch = charArr.find(c => c.id === o.characterId);
const d = o.date || '-';
return `
<div class="obs-item ${o.type === 'positive' ? 'obs-positive' : 'obs-warning'}">
<div class="obs-meta">
<strong>${stu ? stu.name : '?'}</strong>
<span class="badge ${o.type === 'positive' ? 'badge-success' : 'badge-warning'}">${o.type === 'positive' ? 'Positif' : 'Perlu Bimbingan'}</span>
</div>
<p class="obs-note">${o.note || '-'}</p>
<p class="obs-date text-muted">${ch ? ch.name : ''} · ${d}</p>
</div>`;
}).join('') : '<p class="text-muted" style="padding:12px 0">Belum ada catatan observasi.</p>';
container.innerHTML = `
<div style="margin-bottom:16px"><a href="#/guru/classes" class="btn btn-outline"><i class="ph ph-arrow-left"></i> Kembali</a></div>
<div class="card" style="margin-bottom:20px">
<h3 class="card-title" style="margin-bottom:16px">Tambah catatan cepat</h3>
<form id="form-obs-quick">
<div class="form-group"><label>Siswa</label><select id="oq-stu" required>${stuOpts}</select></div>
<div class="form-row">
<div class="form-group"><label>Jenis</label>
<select id="oq-type"><option value="positive">👍 Positif</option><option value="needs_improvement">⚠ Perlu bimbingan</option></select>
</div>
<div class="form-group"><label>Karakter</label><select id="oq-char" required>${charOpts}</select></div>
</div>
<div class="form-group"><label>Catatan</label>
<textarea id="oq-note" rows="2" placeholder="Contoh: Membantu teman merapikan kelas setelah selesai belajar."></textarea>
</div>
<button type="submit" class="btn btn-primary"><i class="ph ph-paper-plane-tilt"></i> Simpan</button>
</form>
</div>
<div class="card">
<h3 class="card-title" style="margin-bottom:12px">Riwayat catatan terbaru</h3>
<div class="obs-list">${obsRows}</div>
</div>
`;
document.getElementById('form-obs-quick').onsubmit = async (e) => {
e.preventDefault();
const btn = e.target.querySelector('button[type="submit"]');
btn.disabled = true;
btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
const today = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10);
await DB.saveObservation({
studentId: document.getElementById('oq-stu').value,
teacherId: Auth.currentUser.uid,
type: document.getElementById('oq-type').value,
characterId: document.getElementById('oq-char').value,
note: document.getElementById('oq-note').value.trim(),
date: today
});
GuruPages.renderObserveClass(container, classId);
};
},
async renderObservationHistory(container) {
Router.setTitle('Riwayat observasi', 'Seluruh catatan perilaku yang pernah Anda tulis.');
const [obsData, students, charData] = await Promise.all([
DB.getObservationsByTeacher(Auth.currentUser.uid),
DB.getAllStudents(),
DB.getCharacters()
]);
const obsArr = DB.toArray(obsData).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
const studentMap = students || {};
const charMap = charData || {};
if (!obsArr.length) {
container.innerHTML = '<div class="card"><p class="text-muted">Belum ada catatan observasi. Mulai dari halaman kelas Anda.</p></div>';
return;
}
const items = obsArr.map(o => {
const stu = studentMap[o.studentId];
const ch = charMap[o.characterId];
return `
<div class="obs-item ${o.type === 'positive' ? 'obs-positive' : 'obs-warning'}">
<div class="obs-meta">
<strong>${stu ? stu.name : 'Siswa'}</strong>
<span class="badge ${o.type === 'positive' ? 'badge-success' : 'badge-warning'}">${o.type === 'positive' ? 'Positif' : 'Perlu Bimbingan'}</span>
</div>
<p class="obs-note">${o.note || '-'}</p>
<p class="obs-date text-muted">${ch ? ch.name : ''} · ${o.date || ''}</p>
</div>`;
}).join('');
container.innerHTML = `<div class="card"><div class="obs-list">${items}</div></div>`;
},
async renderAcademicGrades(container) {
Router.setTitle('Input Nilai Mapel', 'Input nilai akhir dan capaian kompetensi siswa per rombel.');
const uid = Auth.currentUser.uid;
const [rawClassArr, subjects, settings, allUsers] = await Promise.all([DB.getClassesForTeacher(uid), DB.getSubjects(), DB.getSettings(), DB.getAllUsers()]);
const classArr = rawClassArr
.filter(c => c && c.active !== false)
.sort((a, b) => ((b.teacherId === uid ? 1 : 0) - (a.teacherId === uid ? 1 : 0)) || String(a.name || '').localeCompare(String(b.name || ''), 'id'));
const subArr = DB.toArray(subjects).filter(s => s && s.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
if (!classArr.length || !subArr.length) {
container.innerHTML = `<div class="card"><p class="text-muted">Data kelas atau mata pelajaran belum tersedia untuk Anda.</p></div>`;
return;
}
const hash = window.location.hash || '';
const queryString = hash.includes('?') ? hash.split('?')[1] : '';
const urlParams = new URLSearchParams(queryString);
const preClassId = urlParams.get('classId');
const preSubjectId = urlParams.get('subjectId');
const classOpts = classArr.map(c => `<option value="${c.id}">${AppConfig.escapeHtml(c.name)}</option>`).join('');
container.innerHTML = `
<div class="card academic-filter-card">
<form id="filter-academic" class="inline-form">
<div class="form-group filter-group-wide">
<label>Pilih Kelas</label>
<select id="ac-class" required>
${classOpts}
</select>
</div>
<div class="form-group filter-group-wide">
<label>Mata Pelajaran</label>
<select id="ac-subject" required disabled>
<option value="">Pilih Mata Pelajaran</option>
</select>
</div>
<div class="form-group filter-group-compact">
<label>Semester</label>
<select id="ac-semester" required>
<option value="1" ${String(settings?.currentSemester || '1') === '1' ? 'selected' : ''}>Semester 1 (Ganjil)</option>
<option value="2" ${String(settings?.currentSemester || '1') === '2' ? 'selected' : ''}>Semester 2 (Genap)</option>
</select>
</div>
<button type="submit" class="btn btn-primary"><i class="ph ph-arrows-clockwise"></i> Muat Ulang</button>
</form>
</div>
<div id="academic-container"></div>
`;
const populateSubjectsForClass = (classId, preferredSubjectId = '') => {
const subSelect = document.getElementById('ac-subject');
if (!subSelect) return [];
subSelect.innerHTML = '<option value="">Pilih Mata Pelajaran</option>';
if (!classId) {
subSelect.disabled = true;
return [];
}
const cls = classArr.find(c => c.id === classId);
const isWali = cls && cls.teacherId === uid;
const classSubKeys = cls && cls.subjectTeachers ? Object.keys(cls.subjectTeachers) : [];
const classSubjects = classSubKeys.length > 0 ? subArr.filter(s => classSubKeys.includes(s.id)) : subArr;
let availableSubjects = [];
let defaultSubjectId = '';
if (isWali) {
availableSubjects = classSubjects;
const mine = [];
const others = [];
classSubjects.forEach(s => {
const tUid = cls.subjectTeachers?.[s.id];
if (s.id === 'SUB_BTQ') {
others.push(s);
} else if (tUid === uid || (!tUid && isWali)) {
mine.push(s);
} else {
others.push(s);
}
});
let optHtml = '';
if (mine.length) {
optHtml += '<optgroup label="Mata Pelajaran Anda (Input & Edit Nilai)">';
mine.forEach(s => {
optHtml += `<option value="${s.id}">${AppConfig.escapeHtml(s.name)} (Dapat Diedit)</option>`;
});
optHtml += '</optgroup>';
}
if (others.length) {
optHtml += '<optgroup label="Mata Pelajaran Guru Lain (Peninjauan / Read-Only)">';
others.forEach(s => {
const tUid = cls.subjectTeachers?.[s.id];
const tName = s.id === 'SUB_BTQ' ? 'Tim UMMI (Nilai Rapor BTQ)' : (allUsers[tUid]?.name || 'Guru Pengampu');
optHtml += `<option value="${s.id}">${AppConfig.escapeHtml(s.name)} — Pengampu: ${AppConfig.escapeHtml(tName)} (Read-Only)</option>`;
});
optHtml += '</optgroup>';
}
subSelect.innerHTML = optHtml || '<option value="">Tidak ada mata pelajaran aktif</option>';
defaultSubjectId = (preferredSubjectId && availableSubjects.some(s => s.id === preferredSubjectId))
? preferredSubjectId
: ((mine[0] && mine[0].id) || (availableSubjects[0] && availableSubjects[0].id) || '');
} else {
const mySubjectIds = Object.keys(cls.subjectTeachers || {}).filter(subId => cls.subjectTeachers[subId] === uid);
availableSubjects = classSubjects.filter(s => mySubjectIds.includes(s.id));
let optHtml = '';
availableSubjects.forEach(s => {
optHtml += `<option value="${s.id}">${AppConfig.escapeHtml(s.name)}</option>`;
});
subSelect.innerHTML = optHtml || '<option value="">Tidak ada mata pelajaran aktif</option>';
defaultSubjectId = (preferredSubjectId && availableSubjects.some(s => s.id === preferredSubjectId))
? preferredSubjectId
: ((availableSubjects[0] && availableSubjects[0].id) || '');
}
subSelect.disabled = availableSubjects.length === 0;
if (defaultSubjectId) subSelect.value = defaultSubjectId;
return availableSubjects;
};
const acContainer = document.getElementById('academic-container');
let loadedContext = null;
let isDirty = false;
let activeLoadToken = 0;
const getFilterValues = () => ({
classId: document.getElementById('ac-class')?.value || '',
subjectId: document.getElementById('ac-subject')?.value || '',
sem: parseInt(document.getElementById('ac-semester')?.value || settings?.currentSemester, 10) || settings?.currentSemester || 1
});
const renderEmptyState = (message = 'Pilih Kelas dan Mata Pelajaran di atas untuk menampilkan Capaian Pembelajaran (CP/TP) dan nilai siswa.') => {
if (!acContainer) return;
acContainer.innerHTML = `<div class="card academic-empty-state"><i class="ph ph-book-open-text"></i><p class="mb-0">${AppConfig.escapeHtml(message)}</p></div>`;
};
const markDirty = (dirty = true) => {
isDirty = Boolean(dirty);
const badge = document.getElementById('ac-dirty-badge');
if (!badge || !loadedContext || loadedContext.isReadOnly) return;
badge.className = `badge ${isDirty ? 'badge-warning' : 'badge-success'}`;
badge.innerHTML = isDirty ? '<i class="ph ph-warning-circle"></i> Perubahan Belum Disimpan' : '<i class="ph ph-check-circle"></i> Tersimpan';
};
const syncFiltersToLoadedContext = () => {
const clsSel = document.getElementById('ac-class');
const subSel = document.getElementById('ac-subject');
const semSel = document.getElementById('ac-semester');
if (!loadedContext) return;
if (clsSel && clsSel.value !== loadedContext.classId) {
clsSel.value = loadedContext.classId;
populateSubjectsForClass(loadedContext.classId);
}
if (subSel) subSel.value = loadedContext.subjectId;
if (semSel) semSel.value = String(loadedContext.sem);
};
const confirmDiscardIfDirty = () => {
if (!isDirty || !loadedContext) return true;
return confirm(`Anda memiliki perubahan CP atau nilai pada ${loadedContext.subjectName} (${loadedContext.className}) yang belum disimpan. Pindah tanpa menyimpan?`);
};
const handleBeforeUnload = (ev) => {
if (!isDirty || !loadedContext) return;
ev.preventDefault();
ev.returnValue = '';
};
window.addEventListener('beforeunload', handleBeforeUnload);
const handleHashGuard = () => {
if (!window.location.hash.startsWith('#/guru/academic')) {
window.removeEventListener('beforeunload', handleBeforeUnload);
window.removeEventListener('hashchange', handleHashGuard);
}
};
window.addEventListener('hashchange', handleHashGuard);
const loadAcademicContext = async ({ force = false } = {}) => {
const { classId, subjectId, sem } = getFilterValues();
if (!classId || !subjectId) {
loadedContext = null;
isDirty = false;
renderEmptyState(!classId ? 'Pilih Kelas dan Mata Pelajaran di atas untuk menampilkan Capaian Pembelajaran (CP/TP) dan nilai siswa.' : 'Silakan pilih Mata Pelajaran untuk memuat Capaian Pembelajaran (CP/TP) dan nilai siswa.');
return;
}
if (!force && loadedContext && loadedContext.classId === classId && loadedContext.subjectId === subjectId && loadedContext.sem === sem) {
return;
}
const myToken = ++activeLoadToken;
acContainer.innerHTML = '<div class="loader academic-loader-center"></div>';
try {
const cls = classArr.find(c => c.id === classId);
const isWali = cls && cls.teacherId === uid;
const subjectTeacherUid = cls?.subjectTeachers?.[subjectId];
const isSubjectTeacher = subjectTeacherUid === uid || (!subjectTeacherUid && isWali);
const isAdminOrCurr = DB._currentUserIsAdmin() || Auth.hasRole(AppConfig.ROLES.CURRICULUM) || Auth.hasUnit('WAKA_KURIKULUM') || Auth.hasUnit('STAF_KURIKULUM');
const isBtqManagedByUmmi = subjectId === 'SUB_BTQ';
const isReadOnly = !isAdminOrCurr && (isBtqManagedByUmmi || (isWali && !isSubjectTeacher && Boolean(subjectTeacherUid)));
const subjectTeacherName = isBtqManagedByUmmi ? 'Tim Guru UMMI (Menu Nilai Rapor BTQ)' : (subjectTeacherUid && allUsers[subjectTeacherUid] ? allUsers[subjectTeacherUid].name : 'Guru Pengampu');
const subObj = subArr.find(s => s.id === subjectId);
const year = settings.currentAcademicYear;
const [students, rawChapters, finalization] = await Promise.all([
DB.getStudentsByClass(classId),
DB.getSubjectChapters(year, sem, classId, subjectId),
DB.getRaporFinalization(year, sem, classId)
]);
if (myToken !== activeLoadToken) return;
const isFinalizedLocked = Boolean(finalization && finalization.finalized) && !isAdminOrCurr;
const isInputLocked = isReadOnly || isFinalizedLocked;
const studentArr = DB.toArray(students).filter(s => AppConfig.isActiveStudent(s)).sort((a, b) => a.name.localeCompare(b.name));
if (!studentArr.length) {
loadedContext = null;
isDirty = false;
acContainer.innerHTML = '<div class="card"><p class="text-muted">Belum ada siswa di kelas ini.</p></div>';
return;
}
let currentChapters = Array.isArray(rawChapters) && rawChapters.length ? rawChapters : [
{ chapterNo: 1, title: 'Bab 1', cp: 'Memahami materi pokok dan konsep dasar bab 1 dengan baik' },
{ chapterNo: 2, title: 'Bab 2', cp: 'Mampu menyelesaikan latihan dan penerapan materi bab 2 secara mandiri' }
];
const grades = {};
await Promise.all(studentArr.map(async (s) => {
const studentGrades = await DB.getAcademicGrades(year, sem, s.id);
if (myToken !== activeLoadToken) return;
grades[s.id] = studentGrades[subjectId] || {};
}));
if (myToken !== activeLoadToken) return;
loadedContext = {
classId,
subjectId,
sem,
year,
isReadOnly: isInputLocked,
className: cls?.name || classId,
subjectName: subObj?.name || subjectId
};
isDirty = false;
const syncChaptersFromDom = () => {
acContainer.querySelectorAll('.chapter-config-row').forEach(row => {
const idx = Number(row.getAttribute('data-idx'));
if (!currentChapters[idx]) return;
const titleInp = row.querySelector('.ch-title-inp');
const cpInp = row.querySelector('.ch-cp-inp');
if (titleInp) currentChapters[idx].title = titleInp.value.trim();
if (cpInp) currentChapters[idx].cp = cpInp.value.trim();
});
};
const syncGradesFromDom = () => {
studentArr.forEach(s => {
const card = acContainer.querySelector(`.stu-grade-card[data-stu="${s.id}"]`);
if (!card) return;
const prev = grades[s.id] || {};
const studentChapters = [];
card.querySelectorAll('.ac-ch-score').forEach(inp => {
const chNo = Number(inp.getAttribute('data-chno'));
const val = Number(inp.value);
const chObj = currentChapters.find(c => c.chapterNo === chNo);
if (inp.value && Number.isFinite(val)) {
studentChapters.push({
chapterNo: chNo,
title: chObj?.title || `Bab ${chNo}`,
cp: chObj?.cp || '',
score: val
});
}
});
const phVal = card.querySelector('.ac-ph-avg')?.value;
const sts1Val = card.querySelector('.ac-sts1')?.value;
const sasVal = card.querySelector('.ac-sas')?.value;
const sts2Val = card.querySelector('.ac-sts2')?.value;
const satVal = card.querySelector('.ac-sat')?.value;
const scoreVal = card.querySelector('.ac-score')?.value;
const compVal = card.querySelector('.ac-comp-text')?.value;
grades[s.id] = {
...prev,
chapters: studentChapters,
ph: phVal ? parseInt(phVal, 10) : '',
sts1: sts1Val !== undefined ? (sts1Val ? parseInt(sts1Val, 10) : '') : prev.sts1,
sas: sasVal !== undefined ? (sasVal ? parseInt(sasVal, 10) : '') : prev.sas,
sts2: sts2Val !== undefined ? (sts2Val ? parseInt(sts2Val, 10) : '') : prev.sts2,
sat: satVal !== undefined ? (satVal ? parseInt(satVal, 10) : '') : prev.sat,
score: scoreVal ? parseInt(scoreVal, 10) : '',
competency: compVal !== undefined ? compVal : prev.competency
};
});
};
const recalculateStudentCard = (card, { preserveFinalScore = false, preserveCompText = false } = {}) => {
const chScoreInputs = card.querySelectorAll('.ac-ch-score');
const sts1Inp = card.querySelector('.ac-sts1');
const sasInp = card.querySelector('.ac-sas');
const sts2Inp = card.querySelector('.ac-sts2');
const satInp = card.querySelector('.ac-sat');
const phAvgInp = card.querySelector('.ac-ph-avg');
const scoreInp = card.querySelector('.ac-score');
const compText = card.querySelector('.ac-comp-text');
const bestBadge = card.querySelector('.ac-best-badge');
const chScores = [];
chScoreInputs.forEach(inp => {
const chNo = Number(inp.getAttribute('data-chno'));
const rawVal = String(inp.value ?? '').trim();
if (rawVal === '') return;
const v = Number(rawVal);
if (Number.isFinite(v) && v >= 0 && v <= 100) {
const foundCh = currentChapters.find(c => c.chapterNo === chNo);
chScores.push({
chapterNo: chNo,
score: v,
title: foundCh?.title || `Bab ${chNo}`,
cp: foundCh?.cp || ''
});
}
});
const stsValRaw = sem === 1 ? sts1Inp?.value : sts2Inp?.value;
const sasValRaw = sem === 1 ? sasInp?.value : satInp?.value;
const summary = AppConfig.calculateGradeSummary(chScores, stsValRaw, sasValRaw, null, null, { sem, minScore: 0 });
if (phAvgInp) phAvgInp.value = summary.ph !== null ? summary.ph : '';
if (bestBadge) {
bestBadge.innerHTML = summary.bestChapter
? `<i class="ph ph-trend-up"></i> Terbaik: ${AppConfig.escapeHtml(summary.bestChapter.title)} (${summary.bestChapter.score})`
: '<i class="ph ph-trend-up"></i> Belum diisi';
}
if (scoreInp && !scoreInp.disabled && !preserveFinalScore) {
scoreInp.value = summary.finalScore !== null ? summary.finalScore : '';
}
if (summary.bestChapter && compText && !compText.disabled && !preserveCompText && (!compText.value.trim() || compText.value.startsWith('Menunjukkan penguasaan') || compText.value.startsWith('Perlu pendampingan'))) {
compText.value = summary.defaultCp;
}
};
const contextBannerHtml = `
<div class="academic-context-banner">
<div class="academic-context-info">
<div class="academic-context-icon"><i class="ph ph-book-bookmark"></i></div>
<div>
<h4 class="academic-context-title">${AppConfig.escapeHtml(subObj?.name || subjectId)} — ${AppConfig.escapeHtml(cls?.name || classId)}</h4>
<div class="academic-context-meta">Tahun Ajaran ${AppConfig.escapeHtml(year)} · Semester ${sem} (${sem === 1 ? 'Ganjil' : 'Genap'})</div>
</div>
</div>
<div class="academic-context-badges">
<span id="ac-dirty-badge" class="badge ${isInputLocked ? 'badge-warning' : (isDirty ? 'badge-warning' : 'badge-success')}">
<i class="ph ${isInputLocked ? 'ph-lock' : (isDirty ? 'ph-warning-circle' : 'ph-check-circle')}"></i> ${isFinalizedLocked ? 'Terkunci (Finalisasi Rapor)' : (isReadOnly ? 'Read-Only Wali Kelas' : (isDirty ? 'Perubahan Belum Disimpan' : 'Tersimpan'))}
</span>
</div>
</div>
`;
const renderFullUi = () => {
let chManageHtml = '';
if (isReadOnly) {
chManageHtml = `
<div class="card section-block" style="margin-bottom:14px; border-left:4px solid var(--warning,#f59e0b);">
<div class="card-header mk-header" style="padding:10px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
<h4 style="margin:0;font-size:13.5px;"><i class="ph ph-lock"></i> Mode Peninjauan ${isBtqManagedByUmmi ? 'BTQ UMMI' : 'Wali Kelas'} (Read-Only)</h4>
<div style="display:inline-flex; align-items:center; gap:8px;">
<span class="badge badge-warning">Pengampu: ${AppConfig.escapeHtml(subjectTeacherName)}</span>
${isBtqManagedByUmmi
  ? '<a href="#/guru/ummi/rapor" class="btn btn-xs btn-primary"><i class="ph ph-exam"></i> Buka Menu Nilai Rapor BTQ</a>'
  : '<button type="button" class="btn btn-xs btn-outline-warning" id="btn-request-revision"><i class="ph ph-chat-circle-dots"></i> Minta Revisi Nilai</button>'}
</div>
</div>
<div class="card-body" style="padding:10px 14px; font-size:12.5px;">
<p class="text-muted" style="margin:0 0 8px 0;">${isBtqManagedByUmmi
  ? 'Untuk menjaga konsistensi SSOT (karena rombel mengaji UMMI bersifat lintas kelas), input nilai PH, STS, SAS/SAT, dan Capaian Kompetensi <strong>BTQ</strong> dikelola satu pintu di menu <strong>Nilai Rapor BTQ</strong> oleh Tim Guru UMMI. Di halaman ini Anda dapat meninjau hasilnya.'
  : `Mata pelajaran ini diampu oleh <strong>${AppConfig.escapeHtml(subjectTeacherName)}</strong>. Sesuai prinsip Single Source of Truth (SSOT), nilai formatif (PH), sumatif (STS/SAS), nilai akhir, dan capaian kompetensi dikelola langsung oleh guru pengampu. Wali kelas meninjau nilai ini sebelum difinalisasi ke rapor resmi.`}</p>
<div style="display:flex; flex-wrap:wrap; gap:8px;">
${currentChapters.map(c => `<span class="badge badge-outline" style="font-size:11px;"><strong>${AppConfig.escapeHtml(c.title || 'Bab ' + c.chapterNo)}:</strong> ${AppConfig.escapeHtml(c.cp || '-')}</span>`).join('')}
</div>
</div>
</div>
`;
} else {
chManageHtml = `
<div class="card section-block" style="margin-bottom:14px; border-left:4px solid var(--primary,#2563eb);">
<div class="card-header mk-header" style="padding:10px 14px;">
<h4 style="margin:0;font-size:13.5px;"><i class="ph ph-list-numbers"></i> Bab & Capaian Pembelajaran (CP/TP) yang Diujikan</h4>
<button type="button" class="btn btn-xs btn-outline" id="btn-add-chapter" ${isInputLocked ? 'disabled' : ''}><i class="ph ph-plus"></i> Tambah Bab</button>
</div>
<div class="card-body" style="padding:12px 14px;">
<p class="text-muted" style="font-size:12px; margin:0 0 10px 0;">Input judul bab dan kalimat Capaian Pembelajaran (CP/TP). Nilai per bab akan ditampilkan pada laporan wali kelas dan orang tua murid. CP pada bab bernilai terbaik otomatis disarankan sebagai deskripsi rapor.</p>
<div id="chapters-list-container" style="display:flex; flex-direction:column; gap:8px;">
${currentChapters.map((ch, idx) => `
<div class="chapter-config-row" data-idx="${idx}" style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; background:var(--bg-subtle,#f8fafc); padding:8px 10px; border-radius:8px; border:1px solid var(--border-color,#e2e8f0);">
<strong style="font-size:12px; min-width:55px;">Bab ${ch.chapterNo}:</strong>
<input type="text" class="ch-title-inp" data-idx="${idx}" value="${AppConfig.escapeHtml(ch.title || '')}" placeholder="Judul / Materi Bab" ${isInputLocked ? 'disabled' : ''} style="flex:1; min-width:140px; font-size:12px; padding:4px 8px; border-radius:6px; border:1px solid var(--border-color);">
<input type="text" class="ch-cp-inp" data-idx="${idx}" value="${AppConfig.escapeHtml(ch.cp || '')}" placeholder="Deskripsi Capaian Pembelajaran (CP/TP)" ${isInputLocked ? 'disabled' : ''} style="flex:2; min-width:200px; font-size:12px; padding:4px 8px; border-radius:6px; border:1px solid var(--border-color);">
${currentChapters.length > 1 && !isInputLocked ? `<button type="button" class="btn-icon btn-remove-ch" data-idx="${idx}" style="color:var(--danger,#ef4444);"><i class="ph ph-trash"></i></button>` : ''}
</div>
`).join('')}
</div>
</div>
</div>
`;
}
let finalizationCard = '';
if (isWali) {
const isFin = finalization && finalization.finalized;
finalizationCard = `
<div class="card section-block" style="margin-bottom:14px; background:${isFin ? '#ecfdf5' : '#fffbeb'}; border:1px solid ${isFin ? '#a7f3d0' : '#fde68a'}; padding:12px 16px;">
<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
<div>
<h4 style="margin:0 0 4px 0; font-size:13.5px; color:${isFin ? '#065f46' : '#92400e'};">
<i class="ph ph-${isFin ? 'check-circle' : 'clock'}"></i> Status Finalisasi Rapor Kelas ${AppConfig.escapeHtml(cls.name)}
</h4>
<p style="margin:0; font-size:12px; color:${isFin ? '#047857' : '#b45309'};">
${isFin ? 'Rapor kelas telah difinalisasi. Lembar rapor resmi siap diunduh & dicetak oleh wali murid.' : 'Rapor belum difinalisasi. Wali murid belum dapat mengunduh rapor cetak.'}
</p>
</div>
<button type="button" id="btn-toggle-finalize-rapor" class="btn btn-sm ${isFin ? 'btn-outline-danger' : 'btn-success'}">
<i class="ph ph-${isFin ? 'lock-key-open' : 'seal-check'}"></i> ${isFin ? 'Batalkan Finalisasi' : 'Finalisasi Rapor Kelas'}
</button>
</div>
</div>
`;
}
const studentCardsHtml = studentArr.map((s, idx) => {
const g = grades[s.id] || {};
const existingStudentChapters = g.chapters || [];
const chInputs = currentChapters.map((ch) => {
const chScoreObj = existingStudentChapters.find(sc => sc.chapterNo === ch.chapterNo);
const val = chScoreObj && chScoreObj.score !== undefined && chScoreObj.score !== null && chScoreObj.score !== '' ? chScoreObj.score : (ch.chapterNo === 1 && g.ph !== undefined && g.ph !== null && g.ph !== '' ? g.ph : '');
return `
<div class="form-group" style="margin-bottom:0; min-width:85px; flex:1;">
<label style="font-size:11px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${AppConfig.escapeHtml(ch.title || 'Bab ' + ch.chapterNo)}">${AppConfig.escapeHtml(ch.title || 'Bab ' + ch.chapterNo)}</label>
<input type="number" class="ac-ch-score" data-stu="${s.id}" data-chno="${ch.chapterNo}" value="${val !== '' ? val : ''}" placeholder="0-100" min="0" max="100" ${isInputLocked ? 'disabled' : ''}>
</div>
`;
}).join('');
const initSummary = AppConfig.calculateGradeSummary(
existingStudentChapters.map(sc => {
const chMeta = currentChapters.find(c => c.chapterNo === sc.chapterNo);
return { ...sc, title: sc.title || chMeta?.title || `Bab ${sc.chapterNo}`, cp: sc.cp || chMeta?.cp || '' };
}),
sem === 1 ? g.sts1 : g.sts2,
sem === 1 ? g.sas : g.sat,
null,
null,
{ sem, minScore: 0 }
);
const computedPh = initSummary.ph !== null ? initSummary.ph : (g.ph !== undefined && g.ph !== null && g.ph !== '' ? g.ph : '');
const bestChText = initSummary.bestChapter ? `${initSummary.bestChapter.title || 'Bab ' + initSummary.bestChapter.chapterNo} (${initSummary.bestChapter.score})` : 'Belum diisi';
const defaultCpText = g.competency || initSummary.defaultCp || '';
return `
<div class="card section-block stu-grade-card" data-stu="${s.id}" style="margin-bottom:12px; padding:12px;">
<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:6px;">
<h4 style="margin:0; font-size:14px;">${idx + 1}. ${AppConfig.escapeHtml(s.name)}</h4>
<div style="display:inline-flex; align-items:center; gap:8px;">
<span class="text-muted" style="font-size:12px;">NISN: ${s.nisn || '-'}</span>
<span class="badge badge-success ac-best-badge" data-stu="${s.id}" style="font-size:11px;"><i class="ph ph-trend-up"></i> Terbaik: ${AppConfig.escapeHtml(bestChText)}</span>
</div>
</div>
<div style="background:var(--bg-card,#fff); border:1px solid var(--border-color,#e2e8f0); border-radius:8px; padding:10px; margin-bottom:10px;">
<div style="font-size:11.5px; font-weight:700; color:var(--text-muted); margin-bottom:6px;"><i class="ph ph-exam"></i> Penilaian Harian (PH) per Bab:</div>
<div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
${chInputs}
<div class="form-group" style="margin-bottom:0; min-width:85px;">
<label style="font-size:11px; font-weight:700; color:var(--primary);">Rata-rata PH</label>
<input type="number" class="ac-ph-avg" data-stu="${s.id}" value="${computedPh !== '' ? computedPh : ''}" placeholder="PH" readonly style="background:var(--bg-subtle,#f1f5f9); font-weight:700;">
</div>
</div>
</div>
<div class="grade-input-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(100px, 1fr)); gap:8px; margin-bottom:10px;">
${sem === 1 ? `
<div class="form-group" style="margin-bottom:0;">
<label style="font-size:11px;">STS 1 (Ganjil)</label>
<input type="number" class="ac-sts1" data-stu="${s.id}" value="${g.sts1 !== undefined && g.sts1 !== null && g.sts1 !== '' ? g.sts1 : ''}" placeholder="0-100" min="0" max="100" ${isInputLocked ? 'disabled' : ''}>
</div>
<div class="form-group" style="margin-bottom:0;">
<label style="font-size:11px;">SAS (Semester 1)</label>
<input type="number" class="ac-sas" data-stu="${s.id}" value="${g.sas !== undefined && g.sas !== null && g.sas !== '' ? g.sas : ''}" placeholder="0-100" min="0" max="100" ${isInputLocked ? 'disabled' : ''}>
</div>
<div class="form-group mb-0">
<label class="grade-final-label">Nilai Akhir Rapor Sem 1</label>
<input type="number" class="ac-score" data-stu="${s.id}" value="${g.score !== undefined && g.score !== null && g.score !== '' ? g.score : ''}" placeholder="0-100" min="0" max="100" ${isInputLocked ? 'disabled' : ''}>
</div>
` : `
<div class="form-group" style="margin-bottom:0;">
<label style="font-size:11px;">STS 2 (Genap)</label>
<input type="number" class="ac-sts2" data-stu="${s.id}" value="${g.sts2 !== undefined && g.sts2 !== null && g.sts2 !== '' ? g.sts2 : ''}" placeholder="0-100" min="0" max="100" ${isInputLocked ? 'disabled' : ''}>
</div>
<div class="form-group" style="margin-bottom:0;">
<label style="font-size:11px;">SAT (Akhir Tahun)</label>
<input type="number" class="ac-sat" data-stu="${s.id}" value="${g.sat !== undefined && g.sat !== null && g.sat !== '' ? g.sat : ''}" placeholder="0-100" min="0" max="100" ${isInputLocked ? 'disabled' : ''}>
</div>
<div class="form-group mb-0">
<label class="grade-final-label">Nilai Akhir Rapor Sem 2</label>
<input type="number" class="ac-score" data-stu="${s.id}" value="${g.score !== undefined && g.score !== null && g.score !== '' ? g.score : ''}" placeholder="0-100" min="0" max="100" ${isInputLocked ? 'disabled' : ''}>
</div>
`}
</div>
<div class="form-group" style="margin-bottom:0;">
<label style="font-size:11.5px; display:flex; justify-content:space-between; align-items:center;">
<span><strong>Capaian Kompetensi (CP Rapor Siswa)</strong></span>
<span class="text-muted" style="font-size:11px;">${isFinalizedLocked ? 'Terkunci (Finalisasi Rapor)' : (isReadOnly ? 'Dikelola oleh Guru Pengampu (Read-Only)' : 'Otomatis dari Bab Tertinggi (Bisa Diedit)')}</span>
</label>
<textarea class="ac-comp-text" data-stu="${s.id}" rows="2" style="width:100%; font-size:12.5px; border-radius:6px; border:1px solid var(--border-color); padding:6px 8px;" ${isInputLocked ? 'disabled' : ''}>${AppConfig.escapeHtml(defaultCpText)}</textarea>
</div>
</div>
`;
}).join('');
let bottomActionHtml = '';
if (isFinalizedLocked) {
bottomActionHtml = `
<div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:14px; text-align:center; margin-bottom:20px;">
<p style="margin:0; font-size:13px; color:#92400e;"><i class="ph ph-lock"></i> Rapor kelas ini telah difinalisasi. Edit nilai dikunci (gunakan tombol Batalkan Finalisasi oleh Wali Kelas / Kurikulum jika perlu revisi).</p>
</div>
`;
} else if (isReadOnly) {
bottomActionHtml = `
<div style="background:var(--bg-subtle,#f8fafc); border:1px solid var(--border-color,#e2e8f0); border-radius:8px; padding:14px; text-align:center; margin-bottom:20px;">
<p style="margin:0 0 8px 0; font-size:13px; color:var(--text-muted);"><i class="ph ph-lock"></i> Nilai mata pelajaran ini bersifat Read-Only untuk Wali Kelas guna menjaga integritas data (SSOT).</p>
<button type="button" class="btn btn-outline-warning btn-sm" id="btn-request-revision-bottom"><i class="ph ph-chat-circle-dots"></i> Minta Revisi Nilai ke ${AppConfig.escapeHtml(subjectTeacherName)}</button>
</div>
`;
} else {
bottomActionHtml = `
<button id="btn-save-academic" class="btn btn-primary" style="width:100%; padding:12px; font-size:14px;"><i class="ph ph-floppy-disk"></i> Simpan Semua Nilai & Capaian Rapor</button>
`;
}
const academicExcelBarHtml = `
<div class="card section-block academic-excel-bar">
<div class="academic-excel-info">
<strong class="academic-excel-title"><i class="ph ph-file-xls text-success"></i> Kelola Nilai via Excel:</strong>
<span class="text-muted text-sm">Unduh format template kelas ini, isi nilai di Excel, lalu impor kembali secara instan.</span>
</div>
<div class="academic-excel-actions">
<button type="button" class="btn btn-outline btn-sm" id="btn-export-academic-xls"><i class="ph ph-file-arrow-down"></i> Unduh Format Excel</button>
${!isInputLocked ? `<button type="button" class="btn btn-primary btn-sm" id="btn-import-academic-xls"><i class="ph ph-file-arrow-up"></i> Impor Nilai Excel</button><input type="file" id="inp-import-academic-file" accept=".xlsx,.xls,.csv" class="hidden">` : ''}
</div>
</div>
`;
acContainer.innerHTML = `
${contextBannerHtml}
${finalizationCard}
${chManageHtml}
${academicExcelBarHtml}
<div style="margin-bottom:16px;">
${studentCardsHtml}
</div>
${bottomActionHtml}
`;
bindEvents();
markDirty(isDirty);
};
const bindEvents = () => {
const handleRequestRevision = async () => {
const note = prompt(`Tuliskan catatan revisi nilai yang ingin diajukan kepada ${subjectTeacherName}:`);
if (!note || !note.trim()) return;
try {
if (typeof NotificationService !== 'undefined' && subjectTeacherUid) {
await NotificationService.send({
recipientUid: subjectTeacherUid,
title: `Permintaan Revisi Nilai: ${subObj?.name || 'Mata Pelajaran'}`,
message: `Wali kelas ${cls.name} (${Auth.currentUser.displayName || 'Wali Kelas'}) mengajukan peninjauan/revisi nilai: "${note.trim()}"`,
link: `#/guru/academic?classId=${classId}&subjectId=${subjectId}`,
type: 'warning'
});
alert(`Permintaan revisi telah dikirim ke ${subjectTeacherName}.`);
} else {
alert('Layanan notifikasi tidak tersedia.');
}
} catch (err) {
alert('Gagal mengirimkan notifikasi revisi.');
}
};
const btnRevTop = document.getElementById('btn-request-revision');
if (btnRevTop) btnRevTop.onclick = handleRequestRevision;
const btnRevBottom = document.getElementById('btn-request-revision-bottom');
if (btnRevBottom) btnRevBottom.onclick = handleRequestRevision;
const btnAddCh = document.getElementById('btn-add-chapter');
if (btnAddCh) {
btnAddCh.onclick = () => {
syncChaptersFromDom();
syncGradesFromDom();
const nextNo = currentChapters.length + 1;
currentChapters.push({
chapterNo: nextNo,
title: `Bab ${nextNo}`,
cp: `Mampu memahami dan menerapkan kompetensi pada materi bab ${nextNo}`
});
markDirty(true);
renderFullUi();
};
}
acContainer.querySelectorAll('.btn-remove-ch').forEach(btn => {
btn.onclick = () => {
syncChaptersFromDom();
syncGradesFromDom();
const idx = Number(btn.getAttribute('data-idx'));
if (currentChapters.length > 1) {
currentChapters.splice(idx, 1);
currentChapters.forEach((c, i) => c.chapterNo = i + 1);
markDirty(true);
renderFullUi();
}
};
});
acContainer.querySelectorAll('.ch-title-inp, .ch-cp-inp').forEach(inp => {
inp.oninput = () => {
syncChaptersFromDom();
markDirty(true);
};
});
const btnToggleFinalize = document.getElementById('btn-toggle-finalize-rapor');
if (btnToggleFinalize) {
btnToggleFinalize.onclick = async () => {
if (!confirmDiscardIfDirty()) return;
const currentFin = finalization && finalization.finalized;
const confirmMsg = currentFin ? 'Batalkan status finalisasi rapor kelas ini?' : 'Finalisasi rapor kelas ini? Wali murid akan dapat melihat dan mencetak lembar rapor.';
if (!confirm(confirmMsg)) return;
btnToggleFinalize.disabled = true;
try {
await DB.saveRaporFinalization(year, sem, classId, {
finalized: !currentFin,
finalizedBy: uid,
className: cls.name
});
if (!currentFin && typeof NotificationService !== 'undefined') {
const parents = await DB.getStudentsByClass(classId);
const parentArr = DB.toArray(parents);
parentArr.forEach(st => {
const parentId = st.parentId || '';
if (parentId) {
NotificationService.send({
recipientUid: parentId,
title: 'Rapor Digital Siswa Siap',
message: `Rapor semester ${sem} T.A ${year} untuk ananda ${st.name} telah difinalisasi dan siap dicetak.`,
link: '#/parent/report-card',
type: 'success'
});
}
});
}
isDirty = false;
await loadAcademicContext({ force: true });
} catch (err) {
alert('Gagal memperbarui status finalisasi rapor.');
btnToggleFinalize.disabled = false;
}
};
}
acContainer.querySelectorAll('.stu-grade-card').forEach(card => {
const chScoreInputs = card.querySelectorAll('.ac-ch-score');
const examInputs = ['.ac-sts1', '.ac-sas', '.ac-sts2', '.ac-sat'].map(sel => card.querySelector(sel)).filter(Boolean);
const scoreInp = card.querySelector('.ac-score');
const compText = card.querySelector('.ac-comp-text');
const handleScoreInput = () => {
recalculateStudentCard(card);
markDirty(true);
};
chScoreInputs.forEach(inp => inp.oninput = handleScoreInput);
examInputs.forEach(inp => inp.oninput = handleScoreInput);
if (scoreInp) scoreInp.oninput = () => markDirty(true);
if (compText) compText.oninput = () => markDirty(true);
});
const btnSave = document.getElementById('btn-save-academic');
if (btnSave) {
btnSave.onclick = async () => {
const curFilter = getFilterValues();
if (curFilter.classId !== classId || curFilter.subjectId !== subjectId || curFilter.sem !== sem || !loadedContext || loadedContext.subjectId !== subjectId) {
alert('Konteks kelas atau mata pelajaran telah berubah. Muat ulang tampilan sebelum menyimpan.');
await loadAcademicContext({ force: true });
return;
}
const btn = btnSave;
for (const card of acContainer.querySelectorAll('.stu-grade-card')) {
const inputs = card.querySelectorAll('input[type="number"]');
for (const inp of inputs) {
if (inp.readOnly || inp.disabled) continue;
const rawStr = String(inp.value ?? '').trim();
if (!rawStr) continue;
const v = Number(rawStr);
if (!Number.isFinite(v) || v < 0 || v > 100) {
alert('Skala nilai harus berupa angka di rentang 0 sampai 100.');
inp.focus();
return;
}
}
}
btn.disabled = true;
btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
try {
syncChaptersFromDom();
syncGradesFromDom();
if (!isInputLocked) {
await DB.saveSubjectChapters(year, sem, classId, subjectId, currentChapters);
}
const promises = [];
const roundScore = (rawVal) => {
const s = String(rawVal ?? '').trim();
if (s === '') return null;
const n = Number(s);
return Number.isFinite(n) ? Math.round(n) : null;
};
for (const s of studentArr) {
const card = acContainer.querySelector(`.stu-grade-card[data-stu="${s.id}"]`);
if (!card) continue;
const studentChapters = [];
card.querySelectorAll('.ac-ch-score').forEach(inp => {
const chNo = Number(inp.getAttribute('data-chno'));
const rawStr = String(inp.value ?? '').trim();
if (rawStr === '') return;
const val = Number(rawStr);
const chObj = currentChapters.find(c => c.chapterNo === chNo);
if (Number.isFinite(val)) {
studentChapters.push({
chapterNo: chNo,
title: chObj?.title || `Bab ${chNo}`,
cp: chObj?.cp || '',
score: Math.round(val)
});
}
});
const phVal = roundScore(card.querySelector('.ac-ph-avg')?.value);
const sts1Val = roundScore(card.querySelector('.ac-sts1')?.value);
const sasVal = roundScore(card.querySelector('.ac-sas')?.value);
const sts2Val = roundScore(card.querySelector('.ac-sts2')?.value);
const satVal = roundScore(card.querySelector('.ac-sat')?.value);
const scoreVal = roundScore(card.querySelector('.ac-score')?.value);
const compVal = card.querySelector('.ac-comp-text')?.value.trim() || '';
let bestCh = null;
if (studentChapters.length) {
const sorted = [...studentChapters].sort((a, b) => b.score - a.score);
bestCh = sorted[0];
}
const hasAnyValue = [scoreVal, phVal, sts1Val, sasVal, sts2Val, satVal].some(v => v !== null) || Boolean(compVal) || studentChapters.length > 0;
if (hasAnyValue) {
promises.push(DB.saveAcademicGrade(year, sem, s.id, subjectId, {
chapters: studentChapters,
ph: phVal,
bestChapter: bestCh,
sts1: sts1Val,
sas: sasVal,
sts2: sts2Val,
sat: satVal,
score: scoreVal,
competency: compVal,
descPositive: compVal,
updatedBy: uid,
updatedByRole: isReadOnly ? 'WALI_KELAS' : 'GURU_MAPEL'
}, { classId }));
} else if (grades[s.id] && Object.keys(grades[s.id]).length) {
promises.push(DB.saveAcademicGrade(year, sem, s.id, subjectId, {}, { clear: true, classId }));
}
}
await Promise.all(promises);
markDirty(false);
btn.innerHTML = '<i class="ph ph-check"></i> Tersimpan';
if (typeof NotificationService !== 'undefined' && !isReadOnly && cls?.teacherId && cls.teacherId !== uid) {
const subObj = subArr.find(s => s.id === subjectId);
NotificationService.send({
recipientUid: cls.teacherId,
title: 'Nilai Siswa Diperbarui',
message: `Nilai mapel ${subObj?.name || 'Mata Pelajaran'} (${cls.name}) telah disimpan oleh guru pengampu.`,
link: `#/guru/academic?classId=${classId}&subjectId=${subjectId}`,
type: 'info'
});
}
setTimeout(() => {
btn.disabled = false;
btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Semua Nilai & Capaian Rapor';
}, 2000);
} catch (err) {
alert('Gagal menyimpan nilai.');
btn.disabled = false;
btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Semua Nilai & Capaian Rapor';
}
};
}
const btnExportXls = document.getElementById('btn-export-academic-xls');
if (btnExportXls) {
btnExportXls.onclick = () => {
if (!window.XLSX) {
alert('Library Excel belum dimuat.');
return;
}
const exportRows = studentArr.map((s, idx) => {
const g = grades[s.id] || {};
const existingStudentChapters = g.chapters || [];
const card = acContainer.querySelector(`.stu-grade-card[data-stu="${s.id}"]`);
const rowObj = {
ID_SISWA: s.id,
NO: idx + 1,
NISN: s.nisn || '-',
NAMA_SISWA: s.name
};
currentChapters.forEach(ch => {
const colKey = `BAB_${ch.chapterNo} (${ch.title || 'Materi'})`;
const cardVal = card?.querySelector(`.ac-ch-score[data-chno="${ch.chapterNo}"]`)?.value;
const found = existingStudentChapters.find(sc => sc.chapterNo === ch.chapterNo);
const scVal = cardVal !== undefined && cardVal !== '' ? Number(cardVal) : (found && found.score ? Number(found.score) : '');
rowObj[colKey] = scVal;
});
const phVal = card?.querySelector('.ac-ph-avg')?.value || g.ph || '';
rowObj['RATA_PH'] = phVal !== '' ? Number(phVal) : '';
if (sem === 1) {
const sts1Val = card?.querySelector('.ac-sts1')?.value || g.sts1 || '';
const sasVal = card?.querySelector('.ac-sas')?.value || g.sas || '';
rowObj['STS_1'] = sts1Val !== '' ? Number(sts1Val) : '';
rowObj['SAS_1'] = sasVal !== '' ? Number(sasVal) : '';
} else {
const sts2Val = card?.querySelector('.ac-sts2')?.value || g.sts2 || '';
const satVal = card?.querySelector('.ac-sat')?.value || g.sat || '';
rowObj['STS_2'] = sts2Val !== '' ? Number(sts2Val) : '';
rowObj['SAT_2'] = satVal !== '' ? Number(satVal) : '';
}
const naVal = card?.querySelector('.ac-score')?.value || g.score || '';
rowObj['NILAI_AKHIR'] = naVal !== '' ? Number(naVal) : '';
const cpVal = card?.querySelector('.ac-comp-text')?.value || g.competency || g.descPositive || '';
rowObj['CAPAIAN_KOMPETENSI'] = cpVal;
return rowObj;
});
const ws = XLSX.utils.json_to_sheet(exportRows);
const colWidths = [
{ wch: 14 },
{ wch: 6 },
{ wch: 14 },
{ wch: 28 },
...currentChapters.map(() => ({ wch: 14 })),
{ wch: 10 },
{ wch: 10 },
{ wch: 10 },
{ wch: 14 },
{ wch: 45 }
];
ws['!cols'] = colWidths;
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Nilai_Siswa');
const safeCls = (cls?.name || 'Kelas').replace(/[^A-Za-z0-9]+/g, '_');
const safeSub = (subObj?.name || 'Mapel').replace(/[^A-Za-z0-9]+/g, '_');
const fileName = `Format_Nilai_${safeCls}_${safeSub}_Sem${sem}_TA${String(year).replace(/[^A-Za-z0-9]+/g, '_')}.xlsx`;
XLSX.writeFile(wb, fileName);
};
}
const btnImportXls = document.getElementById('btn-import-academic-xls');
const inpImportFile = document.getElementById('inp-import-academic-file');
if (btnImportXls && inpImportFile) {
btnImportXls.onclick = () => {
inpImportFile.click();
};
inpImportFile.onchange = (e) => {
const file = e.target.files?.[0];
if (!file) return;
inpImportFile.value = '';
if (!window.XLSX) {
alert('Library Excel belum dimuat.');
return;
}
const reader = new FileReader();
reader.onload = (evt) => {
try {
const data = new Uint8Array(evt.target.result);
const workbook = XLSX.read(data, { type: 'array' });
const firstSheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[firstSheetName];
const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
if (!rows.length) {
alert('File Excel kosong atau format tidak sesuai.');
return;
}
const sampleKeys = Object.keys(rows[0] || {}).map((k) => k.toUpperCase().replace(/\s+/g, '_'));
const hasSem1Cols = sampleKeys.some((k) => k === 'STS_1' || k === 'SAS_1');
const hasSem2Cols = sampleKeys.some((k) => k === 'STS_2' || k === 'SAT_2');
if ((sem === 1 && hasSem2Cols && !hasSem1Cols) || (sem === 2 && hasSem1Cols && !hasSem2Cols)) {
if (!confirm(`Perhatian: Berkas Excel tampak berasal dari Semester ${hasSem1Cols ? '1' : '2'}, sedangkan Anda sedang membuka Semester ${sem}. Tetap lanjutkan impor?`)) return;
}
let successCount = 0;
let skippedCount = 0;
const invalidScores = [];
rows.forEach((row) => {
const rawId = String(row.ID_SISWA || row.id_siswa || row.ID || row.id || '').trim();
const rawNisn = String(row.NISN || row.nisn || '').trim();
const rawName = String(row.NAMA_SISWA || row.nama_siswa || row.NAMA || row.Nama || '').trim().toLowerCase();
const student = studentArr.find((s) => (rawId && s.id === rawId) || (rawNisn && s.nisn && String(s.nisn).trim() === rawNisn) || (rawName && s.name.toLowerCase() === rawName));
if (!student) {
skippedCount++;
return;
}
const card = acContainer.querySelector(`.stu-grade-card[data-stu="${student.id}"]`);
if (!card) return;
currentChapters.forEach((ch) => {
const chScoreInp = card.querySelector(`.ac-ch-score[data-chno="${ch.chapterNo}"]`);
if (!chScoreInp) return;
const matchingKey = Object.keys(row).find((k) => {
const upper = k.toUpperCase().replace(/\s+/g, '_');
return upper.startsWith(`BAB_${ch.chapterNo}`) || upper.startsWith(`BAB${ch.chapterNo}`);
});
if (matchingKey && row[matchingKey] !== '') {
const val = Math.round(Number(row[matchingKey]));
if (Number.isFinite(val)) {
if (val < 0 || val > 100) {
invalidScores.push(`${student.name} (Bab ${ch.chapterNo}: ${val})`);
} else {
chScoreInp.value = val;
}
}
}
});
const stsKey = Object.keys(row).find((k) => {
const upper = k.toUpperCase().replace(/\s+/g, '_');
return upper.startsWith('STS') || upper === 'PTS';
});
const stsVal = stsKey && row[stsKey] !== '' ? Math.round(Number(row[stsKey])) : NaN;
if (Number.isFinite(stsVal)) {
if (stsVal < 0 || stsVal > 100) {
invalidScores.push(`${student.name} (STS: ${stsVal})`);
} else {
const inp = sem === 1 ? card.querySelector('.ac-sts1') : card.querySelector('.ac-sts2');
if (inp) inp.value = stsVal;
}
}
const sasKey = Object.keys(row).find((k) => {
const upper = k.toUpperCase().replace(/\s+/g, '_');
return upper.startsWith('SAS') || upper.startsWith('SAT') || upper === 'PAS' || upper === 'PAT';
});
const sasVal = sasKey && row[sasKey] !== '' ? Math.round(Number(row[sasKey])) : NaN;
if (Number.isFinite(sasVal)) {
if (sasVal < 0 || sasVal > 100) {
invalidScores.push(`${student.name} (SAS/SAT: ${sasVal})`);
} else {
const inp = sem === 1 ? card.querySelector('.ac-sas') : card.querySelector('.ac-sat');
if (inp) inp.value = sasVal;
}
}
const naKey = Object.keys(row).find((k) => {
const upper = k.toUpperCase().replace(/\s+/g, '_');
return upper === 'NILAI_AKHIR' || upper === 'NA' || upper === 'SCORE';
});
const naVal = naKey && row[naKey] !== '' ? Math.round(Number(row[naKey])) : NaN;
if (Number.isFinite(naVal)) {
if (naVal < 0 || naVal > 100) {
invalidScores.push(`${student.name} (Nilai Akhir: ${naVal})`);
} else {
const inp = card.querySelector('.ac-score');
if (inp) inp.value = naVal;
}
}
const cpKey = Object.keys(row).find((k) => {
const upper = k.toUpperCase().replace(/\s+/g, '_');
return upper.includes('CAPAIAN') || upper.includes('KOMPETENSI') || upper.includes('DESKRIPSI');
});
if (cpKey && String(row[cpKey]).trim()) {
const compInp = card.querySelector('.ac-comp-text');
if (compInp) compInp.value = String(row[cpKey]).trim();
}
recalculateStudentCard(card, {
preserveFinalScore: Number.isFinite(naVal),
preserveCompText: Boolean(cpKey && String(row[cpKey]).trim())
});
successCount++;
});
if (successCount > 0) markDirty(true);
let msg = `Berhasil mengimpor nilai untuk ${successCount} siswa dari file Excel.`;
if (skippedCount > 0) msg += `\n(${skippedCount} baris diabaikan karena identitas siswa tidak cocok).`;
if (invalidScores.length > 0) msg += `\n\nPerhatian: Ada ${invalidScores.length} nilai di luar rentang 0-100 yang diabaikan:\n- ${invalidScores.slice(0, 5).join('\n- ')}${invalidScores.length > 5 ? '\n...dan lainnya' : ''}`;
msg += '\n\nNilai telah terisi pada form. Simpan sekarang ke database?';
if (confirm(msg)) {
const btnSave = document.getElementById('btn-save-academic');
if (btnSave) btnSave.click();
}
} catch (err) {
alert('Gagal memproses berkas Excel: ' + (err.message || 'Format tidak valid.'));
}
};
reader.readAsArrayBuffer(file);
};
}
};
renderFullUi();
} catch (err) {
if (myToken !== activeLoadToken) return;
loadedContext = null;
isDirty = false;
acContainer.innerHTML = `
<div class="card academic-error-card">
<h4 class="academic-error-title"><i class="ph ph-warning-circle"></i> Terjadi Kesalahan Memuat Nilai</h4>
<p class="text-muted academic-error-desc">${AppConfig.escapeHtml(err.message || 'Gagal memuat data dari database.')}</p>
<button type="button" class="btn btn-sm btn-outline" id="btn-retry-academic"><i class="ph ph-arrows-clockwise"></i> Coba Lagi</button>
</div>
`;
const btnRetry = document.getElementById('btn-retry-academic');
if (btnRetry) btnRetry.addEventListener('click', () => loadAcademicContext({ force: true }));
}
};
document.getElementById('ac-class').addEventListener('change', (e) => {
if (!confirmDiscardIfDirty()) {
syncFiltersToLoadedContext();
return;
}
const prevSubjectId = loadedContext ? loadedContext.subjectId : '';
loadedContext = null;
isDirty = false;
activeLoadToken++;
const avail = populateSubjectsForClass(e.target.value, prevSubjectId);
if (avail.length && getFilterValues().subjectId) {
loadAcademicContext();
} else {
renderEmptyState('Belum ada mata pelajaran aktif pada kelas ini.');
}
});
document.getElementById('ac-subject').addEventListener('change', () => {
if (!confirmDiscardIfDirty()) {
syncFiltersToLoadedContext();
return;
}
loadAcademicContext();
});
document.getElementById('ac-semester').addEventListener('change', () => {
if (!confirmDiscardIfDirty()) {
syncFiltersToLoadedContext();
return;
}
if (getFilterValues().subjectId) loadAcademicContext();
});
document.getElementById('filter-academic').onsubmit = async (e) => {
e.preventDefault();
if (!confirmDiscardIfDirty()) return;
await loadAcademicContext({ force: true });
};
const initialClassId = (preClassId && classArr.some(c => c.id === preClassId)) ? preClassId : classArr[0].id;
document.getElementById('ac-class').value = initialClassId;
const initialAvail = populateSubjectsForClass(initialClassId, preSubjectId || '');
if (initialAvail.length && getFilterValues().subjectId) {
loadAcademicContext();
} else {
renderEmptyState('Belum ada mata pelajaran aktif yang tersedia untuk kelas ini.');
}
},
async renderAdditionalData(container) {
Router.setTitle('Data Tambahan', 'Input Kokurikuler, Ekstrakurikuler, Kehadiran, dan Catatan Wali Kelas.');
const uid = Auth.currentUser.uid;
const isAdmin = DB._currentUserIsAdmin();
const [classes, ekskuls, settings] = await Promise.all([
DB.getClasses(),
DB.getExtracurriculars(),
DB.getSettings()
]);
const allClassArr = DB.toArray(classes);
const classArr = isAdmin ? allClassArr : allClassArr.filter(c => c.teacherId === uid);
const eksArr = DB.toArray(ekskuls).sort((a, b) => (a.order || 0) - (b.order || 0));
if (!classArr.length) {
container.innerHTML = `<div class="card"><p class="text-muted">Fitur ini khusus untuk Wali Kelas. Anda belum ditugaskan sebagai wali kelas di rombel manapun.</p></div>`;
return;
}
const classOpts = classArr.map(c => `<option value="${c.id}">${AppConfig.escapeHtml(c.name)}</option>`).join('');
const addHashQuery = window.location.hash.includes('?') ? window.location.hash.split('?')[1] : '';
const addParams = new URLSearchParams(addHashQuery);
const preAddCls = addParams.get('classId') || '';
let activeAddSem = AppConfig.normalizeSemesterCode ? AppConfig.normalizeSemesterCode(settings?.currentSemester || '1') : (String(settings?.currentSemester || '1') === '2' ? '2' : '1');
container.innerHTML = `
<div class="card" style="margin-bottom:20px">
<div class="inline-form">
<div class="form-group filter-group-wide" style="margin-bottom:0">
<label>Pilih Kelas</label>
<select id="add-class">
<option value="">— Pilih Kelas —</option>
${classOpts}
</select>
</div>
<div class="form-group filter-group-compact" style="margin-bottom:0">
<label>Semester</label>
<select id="add-semester">
<option value="1" ${activeAddSem === '1' ? 'selected' : ''}>Semester 1 (Ganjil)</option>
<option value="2" ${activeAddSem === '2' ? 'selected' : ''}>Semester 2 (Genap)</option>
</select>
</div>
</div>
</div>
<div id="add-student-container"></div>
<div id="add-form-container"></div>
`;
const addClsEl = document.getElementById('add-class');
const addSemEl = document.getElementById('add-semester');
if (addSemEl) {
addSemEl.onchange = () => {
activeAddSem = addSemEl.value;
const stuEl = document.getElementById('add-student');
if (stuEl && stuEl.value) stuEl.dispatchEvent(new Event('change'));
};
}
addClsEl.onchange = async (e) => {
const classId = e.target.value;
const stuContainer = document.getElementById('add-student-container');
const formContainer = document.getElementById('add-form-container');
formContainer.innerHTML = '';
if (!classId) {
stuContainer.innerHTML = '';
return;
}
stuContainer.innerHTML = '<div class="loader" style="margin: 20px auto"></div>';
const students = await DB.getStudentsByClass(classId);
const studentArr = DB.toArray(students).filter(s => AppConfig.isActiveStudent(s)).sort((a, b) => a.name.localeCompare(b.name));
if (!studentArr.length) {
stuContainer.innerHTML = `<div class="card"><p class="text-muted">Belum ada siswa di kelas ini.</p></div>`;
return;
}
const stuOpts = studentArr.map(s => `<option value="${s.id}">${AppConfig.escapeHtml(s.name)}</option>`).join('');
stuContainer.innerHTML = `
<div class="card" style="margin-bottom:20px">
<div class="form-group" style="margin-bottom:0">
<label>Pilih Siswa</label>
<select id="add-student">
<option value="">— Pilih Siswa —</option>
${stuOpts}
</select>
</div>
</div>
`;
document.getElementById('add-student').onchange = async (e) => {
const studentId = e.target.value;
if (!studentId) {
formContainer.innerHTML = '';
return;
}
formContainer.innerHTML = '<div class="loader" style="margin: 20px auto"></div>';
const year = settings.currentAcademicYear;
const sem = activeAddSem;
const isAdminOrCurrAdd = DB._currentUserIsAdmin() || Auth.hasRole(AppConfig.ROLES.CURRICULUM) || Auth.hasUnit('WAKA_KURIKULUM') || Auth.hasUnit('STAF_KURIKULUM');
const [cocu, stuEks, att, note, snapAch, p5Projects, finStatus] = await Promise.all([
DB.getCocurricular(year, sem, studentId),
DB.getStudentExtracurriculars(year, sem, studentId),
DB.getAttendance(year, sem, studentId),
DB.getTeacherNote(year, sem, studentId),
db.ref('student_affairs/achievements').orderByChild('studentId').equalTo(studentId).once('value'),
DB.getCocurricularProjects(),
DB.getRaporFinalization(year, sem, classId)
]);
const isAddLocked = Boolean(finStatus?.finalized) && !isAdminOrCurrAdd;
const initialEksSnapshot = {};
eksArr.forEach(e => {
const saved = (stuEks && stuEks[e.id]) || null;
initialEksSnapshot[e.id] = {
checked: Boolean((e.students && e.students[studentId]) || saved),
score: saved?.score || '',
short: saved?.shortDescription || AppConfig.extractEkstraShortDesc(saved?.description || saved?.desc || '')
};
});
const achList = [];
snapAch.forEach(c => { achList.push({ id: c.key, ...c.val() }); });
const currentCls = classes[classId];
const phase = currentCls ? AppConfig.getClassPhase(currentCls) : '';
const phaseTarget = `FASE_${phase}`;
const p5Arr = Object.values(p5Projects || {});
const activeP5 = p5Arr.find(p => (p.target === phaseTarget || p.target === classId || p.target === 'ALL') && (p.semester == sem || !p.semester) && (p.academicYear == year || !p.academicYear)) || p5Arr.find(p => p.target === phaseTarget || p.target === classId || p.target === 'ALL');
const eksList = eksArr.map(e => {
const saved = (stuEks && stuEks[e.id]) || null;
const isEnrolled = (e.students && e.students[studentId]) || saved;
const selected = Boolean(isEnrolled);
const curScore = saved?.score || '';
const curShort = saved?.shortDescription || AppConfig.extractEkstraShortDesc(saved?.description || saved?.desc || '');
const previewTxt = AppConfig.formatEkstraDescription(curScore, curShort, e.name);
return `
<div class="eks-wali-row" data-eks-id="${e.id}" data-eks-name="${AppConfig.escapeHtml(e.name)}">
<label class="checkbox-label">
<input type="checkbox" class="chk-eks" data-id="${e.id}" ${selected ? 'checked' : ''}>
<span>${AppConfig.escapeHtml(e.name)}</span>${e.students && e.students[studentId] ? ' <span class="badge badge-success badge-xs">Terdaftar Resmi</span>' : ''}
</label>
<div id="eks-fields-${e.id}" class="eks-wali-fields ${selected ? '' : 'hidden'}">
<div class="form-group eks-grade-score-group">
<label>Predikat (A/B/C/D)</label>
<select id="score-eks-${e.id}" class="wali-eks-score">${GuruPages._renderEkstraGradeOptions(curScore)}</select>
</div>
<div class="form-group eks-grade-desc-group">
<label>Keterangan Singkat</label>
<input type="text" id="short-eks-${e.id}" class="wali-eks-short" value="${AppConfig.escapeHtml(curShort)}" placeholder="Contoh: memperagakan jurus tunggal IPSI">
</div>
<div class="eks-desc-preview">
<span class="eks-desc-preview-label"><i class="ph ph-sparkle"></i> Kalimat Deskripsi Rapor (Otomatis):</span>
<span class="eks-desc-preview-text ${previewTxt ? '' : 'eks-desc-preview-text--empty'}">${AppConfig.escapeHtml(previewTxt || 'Pilih predikat A/B/C/D dan isi keterangan singkat untuk menghasilkan kalimat rapor otomatis.')}</span>
</div>
</div>
</div>
`;
}).join('');
formContainer.innerHTML = `
<div class="card" style="margin-bottom:20px">
<h3 class="card-title" style="margin-bottom:16px">Kokurikuler (P5)</h3>
${activeP5 ? `
<div class="alert alert-info">
<div><strong>Proyek P5: ${AppConfig.escapeHtml(activeP5.title || '-')}</strong> <span class="badge badge-primary">${AppConfig.escapeHtml(activeP5.theme || 'P5')}</span></div>
${activeP5.description ? `<div class="text-xs text-muted mt-1">${AppConfig.escapeHtml(activeP5.description)}</div>` : ''}
${activeP5.narrativeTemplate ? `
<div class="mt-2">
<button type="button" class="btn btn-sm btn-outline" id="btn-copy-p5"><i class="ph ph-copy"></i> Salin Template Capaian Kurikulum</button>
</div>
` : ''}
</div>
` : ''}
<div class="form-group">
<textarea id="add-cocu" rows="3" placeholder="Contoh: Ananda mandiri dan aktif dalam kegiatan sekolah...">${cocu ? (cocu.description || '') : ''}</textarea>
</div>
</div>
<div class="card" style="margin-bottom:20px">
<h3 class="card-title" style="margin-bottom:16px">Ekstrakurikuler</h3>
${eksArr.length ? eksList : '<p class="text-muted">Belum ada master ekstrakurikuler.</p>'}
</div>
<div class="card" style="margin-bottom:20px">
<div class="card-header" style="padding:0 0 12px 0; margin-bottom:14px;">
<h3 class="card-title" style="margin:0">Ketidakhadiran (Hari)</h3>
<button type="button" class="btn btn-outline btn-xs" id="btn-auto-rekap-att" ${isAddLocked ? 'disabled' : ''}><i class="ph ph-arrows-clockwise"></i> Auto-Rekap Presensi Harian</button>
</div>
<div style="display:flex; gap:12px; flex-wrap:wrap">
<div class="form-group" style="flex:1; min-width:80px">
<label>Sakit</label>
<input type="number" id="add-sakit" value="${att ? (att.sakit || 0) : 0}" min="0" ${isAddLocked ? 'disabled' : ''}>
</div>
<div class="form-group" style="flex:1; min-width:80px">
<label>Izin</label>
<input type="number" id="add-izin" value="${att ? (att.izin || 0) : 0}" min="0" ${isAddLocked ? 'disabled' : ''}>
</div>
<div class="form-group" style="flex:1; min-width:80px">
<label>Tanpa Keterangan</label>
<input type="number" id="add-alpa" value="${att ? (att.alpa || 0) : 0}" min="0" ${isAddLocked ? 'disabled' : ''}>
</div>
</div>
</div>
<div class="card" style="margin-bottom:20px">
<h3 class="card-title" style="margin-bottom:16px"><i class="ph ph-trophy"></i> Prestasi Siswa (Terintegrasi Kesiswaan)</h3>
${achList.length ? `
<div class="alert alert-info" style="margin-bottom:0">
<p style="margin:0 0 6px 0"><strong>Tercatat ${achList.length} Prestasi di Kesiswaan:</strong></p>
<ul style="margin:0 0 8px 16px; padding:0">
${achList.map(a => `<li><strong>${AppConfig.escapeHtml(a.title || a.competition || 'Prestasi')}</strong> — Juara ${AppConfig.escapeHtml(a.rank || '-')} (${AppConfig.escapeHtml(a.level || '-')})</li>`).join('')}
</ul>
<button type="button" class="btn btn-sm btn-outline" id="btn-copy-ach" ${isAddLocked ? 'disabled' : ''}><i class="ph ph-copy"></i> Sisipkan ke Catatan Rapor</button>
</div>
` : '<p class="text-muted" style="margin:0">Belum ada catatan prestasi dari Kesiswaan untuk siswa ini.</p>'}
</div>
<div class="card" style="margin-bottom:20px">
<h3 class="card-title" style="margin-bottom:16px">Catatan Wali Kelas &amp; Keputusan</h3>
<div class="form-group">
<label>Catatan Wali Kelas</label>
<textarea id="add-note" rows="3" placeholder="Contoh: Ananda anak yang santun, aktif dalam ibadah berjamaah..." ${isAddLocked ? 'disabled' : ''}>${note ? (note.note || '') : ''}</textarea>
</div>
${String(sem) === '2' ? `
<div class="form-group" style="margin-bottom:0">
<label>Keputusan Kenaikan Kelas / Kelulusan</label>
<input type="text" id="add-decision" value="${AppConfig.escapeHtml(note?.decision || '')}" placeholder="Contoh: Naik ke Kelas ... / Lulus" ${isAddLocked ? 'disabled' : ''}>
</div>
` : ''}
</div>
<button id="btn-save-additional" class="btn btn-primary" style="width:100%; margin-bottom:40px" ${isAddLocked ? 'disabled' : ''}><i class="ph ph-floppy-disk"></i> ${isAddLocked ? 'Terkunci (Rapor Sudah Difinalisasi)' : 'Simpan Data Tambahan'}</button>
`;
const btnAutoRekap = document.getElementById('btn-auto-rekap-att');
if (btnAutoRekap) {
btnAutoRekap.onclick = async () => {
btnAutoRekap.disabled = true;
try {
const rekap = await DB.recalculateStudentAttendanceFromDaily(classId, year, sem);
const mine = rekap[studentId] || { sakit: 0, izin: 0, alpa: 0 };
document.getElementById('add-sakit').value = mine.sakit;
document.getElementById('add-izin').value = mine.izin;
document.getElementById('add-alpa').value = mine.alpa;
if (typeof App !== 'undefined' && App.showToast) App.showToast('Rekap presensi harian berhasil dimuat.', 'success');
} catch (err) {
alert('Gagal merekap presensi harian: ' + (err.message || err));
} finally {
btnAutoRekap.disabled = false;
}
};
}
document.querySelectorAll('.chk-eks').forEach(chk => {
chk.onchange = (e) => {
const box = document.getElementById(`eks-fields-${e.target.dataset.id}`);
if (box) box.classList.toggle('hidden', !e.target.checked);
};
});
GuruPages._bindEkstraCardAutoDesc(formContainer, {
cardSel: '.eks-wali-row',
scoreSel: '.wali-eks-score',
shortSel: '.wali-eks-short',
previewSel: '.eks-desc-preview-text',
getEksName: (card) => card.dataset.eksName || ''
});
const btnCopy = document.getElementById('btn-copy-ach');
if (btnCopy) {
btnCopy.onclick = () => {
const noteField = document.getElementById('add-note');
if (!noteField) return;
const achSummary = achList.map(a => `${a.title || a.competition || 'Prestasi'} (Juara ${a.rank || '-'})`).join(', ');
const addition = `Meraih prestasi membanggakan: ${achSummary}. `;
if (!noteField.value.includes(achSummary)) {
noteField.value = (noteField.value ? noteField.value.trim() + ' ' : '') + addition;
}
};
}
const btnCopyP5 = document.getElementById('btn-copy-p5');
if (btnCopyP5 && activeP5 && activeP5.narrativeTemplate) {
btnCopyP5.onclick = () => {
const cocuEl = document.getElementById('add-cocu');
if (!cocuEl) return;
const curVal = cocuEl.value.trim();
if (!curVal) {
cocuEl.value = activeP5.narrativeTemplate;
} else if (!curVal.includes(activeP5.title || '')) {
cocuEl.value = curVal + '\n' + activeP5.narrativeTemplate;
}
};
}
document.getElementById('btn-save-additional').onclick = async (e) => {
const btn = e.target;
const cocuDesc = document.getElementById('add-cocu').value.trim();
const noteDesc = document.getElementById('add-note').value.trim();
const decisionVal = document.getElementById('add-decision')?.value.trim() || '';
const sakit = Math.max(0, parseInt(document.getElementById('add-sakit').value, 10) || 0);
const izin = Math.max(0, parseInt(document.getElementById('add-izin').value, 10) || 0);
const alpa = Math.max(0, parseInt(document.getElementById('add-alpa').value, 10) || 0);
const eksOps = [];
for (const chk of document.querySelectorAll('.chk-eks')) {
const id = chk.dataset.id;
const eksObj = eksArr.find(x => x.id === id);
const snap = initialEksSnapshot[id] || { checked: false, score: '', short: '' };
const score = (document.getElementById(`score-eks-${id}`)?.value || '').trim();
const shortDesc = (document.getElementById(`short-eks-${id}`)?.value || '').trim();
if (chk.checked) {
if (!score && shortDesc) {
alert(`Pilih predikat (A/B/C/D) untuk ekstrakurikuler ${eksObj?.name || id} sebelum menyimpan.`);
return;
}
const changed = !snap.checked || score !== snap.score || shortDesc !== snap.short;
if (changed && (score || shortDesc)) {
const desc = AppConfig.formatEkstraDescription(score, shortDesc, eksObj?.name || '');
eksOps.push({ type: 'save', id, score, shortDesc, desc });
}
} else if (snap.checked && !(eksObj?.students && eksObj.students[studentId])) {
eksOps.push({ type: 'delete', id });
}
}
btn.disabled = true;
btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
const pCocu = DB.saveCocurricular(year, sem, studentId, {
description: cocuDesc,
updatedBy: Auth.currentUser.uid
});
const pNote = DB.saveTeacherNote(year, sem, studentId, {
note: noteDesc,
decision: decisionVal,
updatedBy: Auth.currentUser.uid
});
const pAtt = DB.saveAttendance(year, sem, studentId, {
sakit,
izin,
alpa,
updatedBy: Auth.currentUser.uid
});
const pEks = eksOps.map(op => op.type === 'save'
? DB.saveStudentExtracurricular(year, sem, studentId, op.id, { score: op.score, shortDescription: op.shortDesc, description: op.desc, updatedBy: Auth.currentUser.uid })
: DB.deleteStudentExtracurricular(year, sem, studentId, op.id)
);
try {
await Promise.all([pCocu, pNote, pAtt, ...pEks]);
eksOps.forEach(op => {
initialEksSnapshot[op.id] = op.type === 'save'
? { checked: true, score: op.score, short: op.shortDesc }
: { checked: false, score: '', short: '' };
});
btn.innerHTML = '<i class="ph ph-check"></i> Tersimpan';
setTimeout(() => {
btn.disabled = false;
btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Data Tambahan';
}, 2000);
} catch (err) {
alert('Gagal menyimpan data: ' + (err.message || err));
btn.disabled = false;
btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Data Tambahan';
}
};
};
};
if (preAddCls && classArr.some(c => c.id === preAddCls)) {
addClsEl.value = preAddCls;
addClsEl.dispatchEvent(new Event('change'));
} else if (classArr.length === 1) {
addClsEl.value = classArr[0].id;
addClsEl.dispatchEvent(new Event('change'));
}
},
_obsModal(charArr) {
const charOpts = charArr.map(c => `<option value="${c.id}">${AppConfig.escapeHtml(c.name)}</option>`).join('');
return `
<div class="modal-overlay" id="modal-obs">
<div class="modal">
<div class="modal-header">
<h3 class="modal-title" id="obs-title">Catatan perilaku</h3>
<button class="btn-icon" data-close-modal="modal-obs""><i class="ph ph-x"></i></button>
</div>
<form id="form-obs-modal">
<input type="hidden" id="obs-stu-id">
<div class="modal-body">
<div class="form-group"><label>Jenis</label>
<select id="obs-type"><option value="positive">👍 Positif</option><option value="needs_improvement">⚠ Perlu bimbingan</option></select>
</div>
<div class="form-group"><label>Karakter</label><select id="obs-char" required>${charOpts}</select></div>
<div class="form-group"><label>Catatan</label><textarea id="obs-note" rows="3" placeholder="Contoh: Mengerjakan tugas tepat waktu tanpa diingatkan."></textarea></div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-obs"">Batal</button>
<button type="submit" class="btn btn-primary">Simpan</button>
</div>
</form>
</div>
</div>`;
},
_openObsModal(studentId, studentName) {
document.getElementById('obs-title').innerText = `Catatan — ${studentName}`;
document.getElementById('obs-stu-id').value = studentId;
document.getElementById('obs-note').value = '';
document.getElementById('modal-obs').classList.add('active');
const form = document.getElementById('form-obs-modal');
form.onsubmit = async (e) => {
e.preventDefault();
const btn = form.querySelector('button[type="submit"]');
btn.disabled = true;
const today = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10);
await DB.saveObservation({
studentId: document.getElementById('obs-stu-id').value,
teacherId: Auth.currentUser.uid,
type: document.getElementById('obs-type').value,
characterId: document.getElementById('obs-char').value,
note: document.getElementById('obs-note').value.trim(),
date: today
});
btn.disabled = false;
App.closeModal('modal-obs');
};
},
_renderEkstraGradeOptions(selectedScore = '') {
const labels = AppConfig.EKSTRA_SCORE_PREDICATES || { A: 'Sangat Baik', B: 'Baik', C: 'Cukup', D: 'Perlu Bimbingan' };
const opts = ['<option value="">— Belum Dinilai —</option>'];
['A', 'B', 'C', 'D'].forEach((k) => {
opts.push(`<option value="${k}" ${selectedScore === k ? 'selected' : ''}>${k} (${labels[k]})</option>`);
});
return opts.join('');
},
_bindEkstraCardAutoDesc(rootEl, { cardSel, scoreSel, shortSel, previewSel, getEksName }) {
if (!rootEl) return;
const updatePreview = (card) => {
const scoreVal = card.querySelector(scoreSel)?.value || '';
const shortVal = card.querySelector(shortSel)?.value || '';
const previewEl = card.querySelector(previewSel);
if (!previewEl) return;
const eksName = typeof getEksName === 'function' ? getEksName(card) : (getEksName || '');
const formatted = AppConfig.formatEkstraDescription(scoreVal, shortVal, eksName);
if (formatted) {
previewEl.textContent = formatted;
previewEl.classList.remove('eks-desc-preview-text--empty');
} else {
previewEl.textContent = 'Pilih predikat A/B/C/D dan isi keterangan singkat untuk menghasilkan kalimat rapor otomatis.';
previewEl.classList.add('eks-desc-preview-text--empty');
}
};
rootEl.querySelectorAll(cardSel).forEach((card) => {
const scEl = card.querySelector(scoreSel);
const shEl = card.querySelector(shortSel);
if (scEl) scEl.addEventListener('change', () => updatePreview(card));
if (shEl) shEl.addEventListener('input', () => updatePreview(card));
});
},
async renderEkskulInput(container, eksId) {
const [ekskuls, classes, settings] = await Promise.all([
DB.getExtracurriculars(),
DB.getClasses(),
DB.getSettings()
]);
const eks = ekskuls[eksId];
if (!eks || eks.teacherId !== Auth.currentUser.uid) {
container.innerHTML = '<div class="card"><p class="error-text">Ekstrakurikuler tidak ditemukan atau Anda tidak memiliki akses.</p></div>';
return;
}
Router.setTitle(`Nilai Ekskul: ${eks.name}`, 'Pilih kelas untuk menginput nilai siswa.');
const classArr = DB.toArray(classes);
const classOpts = classArr.map(c => `<option value="${c.id}">${AppConfig.escapeHtml(c.name)}</option>`).join('');
container.innerHTML = `
<div style="margin-bottom:16px"><a href="#/dashboard" class="btn btn-outline"><i class="ph ph-arrow-left"></i> Kembali</a></div>
<div class="card" style="margin-bottom:20px">
<form id="filter-eks" class="inline-form" style="display:flex;gap:12px;align-items:flex-end">
<div class="form-group" style="margin-bottom:0;flex:1">
<label>Pilih Kelas</label>
<select id="eks-class" required>
<option value="">— Pilih Kelas —</option>
${classOpts}
</select>
</div>
<button type="submit" class="btn btn-primary"><i class="ph ph-magnifying-glass"></i> Tampilkan</button>
</form>
</div>
<div id="eks-container"></div>
`;
document.getElementById('filter-eks').onsubmit = async (e) => {
e.preventDefault();
const classId = document.getElementById('eks-class').value;
if (!classId) return;
const eksCont = document.getElementById('eks-container');
eksCont.innerHTML = '<div class="loader" style="margin: 20px auto"></div>';
const students = await DB.getStudentsByClass(classId);
const studentArr = DB.toArray(students).filter(s => AppConfig.isActiveStudent(s)).sort((a, b) => a.name.localeCompare(b.name));
if (!studentArr.length) {
eksCont.innerHTML = `<div class="card"><p class="text-muted">Belum ada siswa di kelas ini.</p></div>`;
return;
}
const year = settings.currentAcademicYear;
const sem = settings.currentSemester;
const sEksData = {};
await Promise.all(studentArr.map(async (s) => {
const dt = await DB.getStudentExtracurriculars(year, sem, s.id);
sEksData[s.id] = dt[eks.id] || { score: '', description: '' };
}));
const rows = studentArr.map((s, idx) => {
const g = sEksData[s.id] || {};
const curScore = g.score || '';
const curShort = g.shortDescription || AppConfig.extractEkstraShortDesc(g.description || '');
const previewTxt = AppConfig.formatEkstraDescription(curScore, curShort, eks.name);
return `
<div class="card eks-grade-card">
<h4 class="eks-grade-student-title">${idx + 1}. ${AppConfig.escapeHtml(s.name)}</h4>
<div class="eks-grade-inputs-row">
<div class="form-group eks-grade-score-group">
<label>Predikat (A/B/C/D)</label>
<select class="input-score" data-stu="${s.id}">${GuruPages._renderEkstraGradeOptions(curScore)}</select>
</div>
<div class="form-group eks-grade-desc-group">
<label>Keterangan Singkat Materi / Kompetensi</label>
<input type="text" class="input-desc" data-stu="${s.id}" value="${AppConfig.escapeHtml(curShort)}" placeholder="Contoh: memperagakan jurus tunggal IPSI">
</div>
</div>
<div class="eks-desc-preview">
<span class="eks-desc-preview-label"><i class="ph ph-sparkle"></i> Kalimat Deskripsi Rapor (Otomatis):</span>
<span class="eks-desc-preview-text ${previewTxt ? '' : 'eks-desc-preview-text--empty'}">${AppConfig.escapeHtml(previewTxt || 'Pilih predikat A/B/C/D dan isi keterangan singkat untuk menghasilkan kalimat rapor otomatis.')}</span>
</div>
</div>
`;
}).join('');
eksCont.innerHTML = `
<form id="form-save-eks">
${rows}
<div class="eks-save-sticky">
<button type="submit" class="btn btn-primary eks-save-btn"><i class="ph ph-floppy-disk"></i> Simpan Semua Nilai</button>
</div>
</form>
`;
GuruPages._bindEkstraCardAutoDesc(eksCont, {
cardSel: '.eks-grade-card',
scoreSel: '.input-score',
shortSel: '.input-desc',
previewSel: '.eks-desc-preview-text',
getEksName: eks.name
});
document.getElementById('form-save-eks').onsubmit = async (ev) => {
ev.preventDefault();
const btn = ev.target.querySelector('button[type="submit"]');
btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
btn.disabled = true;
try {
const scores = document.querySelectorAll('.input-score');
const descs = document.querySelectorAll('.input-desc');
const tasks = [];
for (let i = 0; i < scores.length; i++) {
const stu = scores[i].dataset.stu;
const score = scores[i].value;
const shortDesc = descs[i].value.trim();
if (shortDesc && !score) {
alert('Pilih predikat (A/B/C/D) untuk siswa yang sudah diisi keterangannya.');
scores[i].focus();
btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Semua Nilai';
btn.disabled = false;
return;
}
const desc = AppConfig.formatEkstraDescription(score, shortDesc, eks.name);
if (score) {
tasks.push(DB.saveStudentExtracurricular(year, sem, stu, eks.id, { score, shortDescription: shortDesc, description: desc, updatedBy: Auth.currentUser.uid }));
} else {
tasks.push(DB.deleteStudentExtracurricular(year, sem, stu, eks.id));
}
}
await Promise.all(tasks);
alert('Berhasil menyimpan nilai ekstrakurikuler!');
} catch (err) {
alert('Gagal menyimpan: ' + err.message);
} finally {
btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Semua Nilai';
btn.disabled = false;
}
};
};
},
async renderTeacherAttendance(container) {
Router.setTitle('Presensi Kehadiran', 'Rekam kehadiran harian Anda di area sekolah.');
let geofence = AppConfig.getAttendanceGeofence ? AppConfig.getAttendanceGeofence() : AppConfig.attendanceGeofence;
let schoolLat = geofence.lat;
let schoolLng = geofence.lng;
let maxRadius = geofence.radiusMeters;
let maxAccuracy = geofence.maxAccuracyMeters || 200;
const hasLocalGeofence = Number.isFinite(schoolLat) && Number.isFinite(schoolLng) && Number.isFinite(maxRadius) && maxRadius > 0;
const hostName = window.location.host;
const isUmmi = AppConfig.isPureGuruUmmi(Auth.userData || Auth.currentUser);
const initSched = AppConfig.getAttendanceSchedule ? AppConfig.getAttendanceSchedule(null, isUmmi, new Date()) : null;
let currentSchedule = initSched;
let currentMyAtt = null;
const getAttendanceActionValidation = (type) => {
if (typeof AppConfig !== 'undefined' && AppConfig.validateAttendanceWindow) {
return AppConfig.validateAttendanceWindow(type, currentSchedule, new Date());
}
return { allowed: true, reason: '', code: 'OK', startStr: '', nowWib: '' };
};
const isInitOff = !!(initSched && initSched.isOff);
const initIconHtml = isInitOff ? '<i class="ph ph-calendar-x" style="font-size: 32px;"></i>' : '<i class="ph ph-spinner ph-spin"></i>';
const initIconBg = isInitOff ? '#F3F4F6' : '#F3F4F6';
const initIconColor = isInitOff ? '#6B7280' : '#9CA3AF';
const initTitle = isInitOff ? 'Hari Libur' : 'Mencari Lokasi...';
const initText = isInitOff ? `Hari ini (${initSched.dayKey}) adalah hari libur untuk ${isUmmi ? 'Guru Ummi' : 'GTK'}. Tidak ada kewajiban presensi.` : 'Mohon tunggu, sedang memverifikasi posisi koordinat Anda.';
const actionsDisplay = isInitOff ? 'none' : 'flex';
container.innerHTML = `
<div class="card attendance-status-card">
<div id="geo-status-icon" class="attendance-status-icon" style="background:${initIconBg}; color:${initIconColor};">
${initIconHtml}
</div>
<h3 id="geo-status-title" class="attendance-status-title">${initTitle}</h3>
<p id="geo-status-text" class="attendance-status-text">${initText}</p>
<div id="geo-permission-box" class="attendance-permission-box">
<div class="attendance-guide-title">
<i class="ph ph-shield-warning"></i>
<span id="geo-permission-headline">Panduan Mengaktifkan Izin Lokasi di Browser</span>
</div>
<p id="geo-permission-desc" class="attendance-status-text attendance-permission-desc">Browser otomatis mengunci akses jika izin lokasi pernah ditolak sebelumnya. Ikuti petunjuk di bawah untuk mengizinkan kembali:</p>
<div class="attendance-unblock-guide">
<div class="attendance-step-item">
<span class="attendance-step-num">1</span>
<span>Di bilah alamat (URL) paling atas browser, klik/ketuk ikon <strong>Setelan Situs / Ikon Gembok 🔒</strong> di sebelah kiri alamat <code>${hostName}</code>.</span>
</div>
<div class="attendance-step-item">
<span class="attendance-step-num">2</span>
<span>Buka menu <strong>Izin (Permissions)</strong> lalu ubah opsi <strong>Lokasi (Location)</strong> menjadi <strong>Izinkan (Allow)</strong> atau klik <strong>Reset Izin</strong>.</span>
</div>
<div class="attendance-step-item">
<span class="attendance-step-num">3</span>
<span>Pastikan pengaturan <strong>Layanan Lokasi (GPS)</strong> pada perangkat HP atau Laptop Anda sudah dalam status <strong>Aktif (ON)</strong>.</span>
</div>
<div class="attendance-step-item">
<span class="attendance-step-num">4</span>
<span>Setelah izin diberikan, <strong>muat ulang (refresh)</strong> halaman ini untuk memulai verifikasi kehadiran.</span>
</div>
</div>
<div class="attendance-alt-notice">
<div class="attendance-alt-title">
<i class="ph ph-info"></i>
<span>Kendala Perangkat / Lokasi Tetap Tidak Terdeteksi?</span>
</div>
<p class="attendance-alt-text">Jika browser atau perangkat tetap tidak dapat mendeteksi koordinat GPS, segera laporkan kehadiran Anda ke Admin IT atau Humas & Personalia agar kehadiran Anda langsung diverifikasi.</p>
<a id="btn-report-attendance-wa" class="btn btn-primary btn-sm attendance-wa-report-btn" target="_blank" rel="noopener">
<i class="ph ph-whatsapp-logo"></i> Konfirmasi ke Admin IT / Personalia
</a>
</div>
</div>
<div id="proof-panel" class="attendance-proof-panel">
<div class="attendance-proof-header">
<strong>Foto Selfie Kehadiran</strong>
<span id="proof-status" class="text-muted">Belum ada foto</span>
</div>
<video id="attendance-camera-video" class="attendance-camera-video" autoplay playsinline muted></video>
<div id="attendance-proof-wrapper" class="attendance-proof-wrapper">
<img id="attendance-proof-preview" class="attendance-proof-preview" src="" alt="Preview bukti presensi">
</div>
<div id="attendance-proof-note" class="attendance-proof-note hidden"></div>
<button id="attendance-camera-capture" type="button" class="btn btn-primary attendance-camera-capture"><i class="ph ph-camera"></i> Ambil Foto Kamera</button>
</div>
<div id="attendance-late-notice-box" class="attendance-late-box" style="display:none;">
<div class="attendance-late-box-header">
<i class="ph-bold ph-clock-countdown"></i>
<span>Terlambat (Batas Masuk: <strong id="attendance-late-limit">06:45</strong> WIB)</span>
</div>
<p class="attendance-late-box-desc">Sertakan alasan singkat / permohonan banding kehadiran:</p>
<textarea id="attendance-late-reason-input" class="form-control attendance-late-textarea" rows="2" placeholder="Tulis alasan keterlambatan (opsional)..."></textarea>
</div>
<div class="attendance-actions-row" style="display:${actionsDisplay};">
<button id="btn-checkin" class="btn btn-primary" disabled><i class="ph ph-sign-in"></i> Presensi Datang</button>
<button id="btn-checkout" class="btn btn-outline" disabled><i class="ph ph-sign-out"></i> Presensi Pulang</button>
<a href="#/personnel/leaves" class="btn btn-outline"><i class="ph ph-calendar-plus font-bold"></i> Izin &amp; Cuti</a>
</div>
</div>
<div class="card attendance-history-card">
<div class="attendance-history-header">
<h4 class="attendance-history-title">Riwayat Hari Ini</h4>
<span id="att-schedule-badge" class="badge badge-primary attendance-schedule-badge">Jadwal Aktif</span>
</div>
<div id="att-history-container">
<div class="loading-state loading-state-compact"><div class="loader loader-sm loading-state__loader"></div><span>Memuat data presensi...</span></div>
</div>
</div>
<section class="card section-block">
<div class="card-header mk-header">
<h3 class="card-title"><i class="ph ph-calendar-check"></i> Rekap & Riwayat Presensi Saya</h3>
</div>
<div class="card-body">
<div id="att-grade-container" class="att-grade-container"></div>
<div class="table-wrap">
<table class="table">
<thead><tr><th>Tanggal</th><th>Jam Datang</th><th>Jam Pulang</th><th>Status</th><th>Bukti</th></tr></thead>
<tbody id="att-full-history-tbody"><tr><td colspan="5"><div class="loading-state loading-state-compact"><div class="loader loader-sm loading-state__loader"></div><span>Memuat data rekap...</span></div></td></tr></tbody>
</table>
</div>
</div>
</section>
`;
const statusIcon = document.getElementById('geo-status-icon');
const statusTitle = document.getElementById('geo-status-title');
const statusText = document.getElementById('geo-status-text');
const permissionBox = document.getElementById('geo-permission-box');
const btnCheckin = document.getElementById('btn-checkin');
const btnCheckout = document.getElementById('btn-checkout');
const histContainer = document.getElementById('att-history-container');
const proofPanel = document.getElementById('proof-panel');
const cameraVideo = document.getElementById('attendance-camera-video');
const cameraCaptureBtn = document.getElementById('attendance-camera-capture');
const proofPreview = document.getElementById('attendance-proof-preview');
const proofStatus = document.getElementById('proof-status');
const proofWrapper = document.getElementById('attendance-proof-wrapper');
const proofNoteEl = document.getElementById('attendance-proof-note');
let cameraStream = null;
let capturedProofDataUrl = null;
let proofPanelInitialized = false;
let currentLocation = null;
let currentAccuracy = null;
let watchId = null;
const stopCamera = () => {
if (cameraStream) {
cameraStream.getTracks().forEach((track) => track.stop());
cameraStream = null;
}
if (cameraVideo) {
cameraVideo.srcObject = null;
}
};
const setCameraViewState = (mode, noteHtml = '', statusText = '') => {
if (!cameraVideo || !proofWrapper || !proofStatus || !cameraCaptureBtn) return;
if (mode === 'live') {
cameraVideo.style.display = 'block';
proofWrapper.style.display = 'none';
if (proofNoteEl) {
proofNoteEl.classList.add('hidden');
proofNoteEl.innerHTML = '';
}
proofStatus.innerText = statusText || 'Kamera aktif';
proofStatus.className = 'badge badge-info badge-sm';
cameraCaptureBtn.innerHTML = '<i class="ph ph-camera"></i> Ambil Foto Kamera';
} else if (mode === 'captured') {
cameraVideo.style.display = 'none';
proofWrapper.style.display = 'block';
if (proofNoteEl) {
proofNoteEl.innerHTML = noteHtml || '<i class="ph ph-check-circle"></i><span>Foto siap. Klik Presensi Datang / Pulang di bawah.</span>';
proofNoteEl.classList.remove('hidden');
}
proofStatus.innerText = statusText || 'Foto siap dikirim';
proofStatus.className = 'badge badge-success badge-sm';
cameraCaptureBtn.innerHTML = '<i class="ph ph-arrows-clockwise"></i> Ambil Ulang Foto';
} else {
cameraVideo.style.display = 'none';
proofWrapper.style.display = 'none';
if (proofNoteEl) {
if (noteHtml) {
proofNoteEl.innerHTML = noteHtml;
proofNoteEl.classList.remove('hidden');
} else {
proofNoteEl.classList.add('hidden');
proofNoteEl.innerHTML = '';
}
}
proofStatus.innerText = statusText || 'Siap';
proofStatus.className = statusText ? 'badge badge-success badge-sm' : 'text-muted';
cameraCaptureBtn.innerHTML = '<i class="ph ph-camera"></i> Buka Kamera';
}
};
const openCameraViewfinder = async () => {
capturedProofDataUrl = null;
if (proofPreview) proofPreview.src = '';
setCameraViewState('live', '', 'Membuka kamera...');
const started = await startCamera();
if (started) {
setCameraViewState('live', '', 'Kamera aktif');
} else {
setCameraViewState('closed', '<i class="ph ph-warning-circle"></i><span>Izin kamera belum aktif.</span>', '');
}
return started;
};
const stopGeolocationWatch = () => {
if (watchId !== null && navigator.geolocation) {
navigator.geolocation.clearWatch(watchId);
watchId = null;
}
};
const startCamera = async () => {
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
alert('Browser Anda tidak mendukung akses kamera.');
return false;
}
try {
if (cameraStream) return true;
cameraStream = await navigator.mediaDevices.getUserMedia({
video: {
facingMode: 'user',
width: { ideal: 1280 },
height: { ideal: 720 }
},
audio: false
});
cameraVideo.srcObject = cameraStream;
cameraVideo.play();
return true;
} catch (error) {
console.error('Kamera error:', error);
alert('Izin kamera diperlukan untuk mengambil bukti presensi.');
return false;
}
};
const compressImageDataUrl = async (dataUrl, maxWidth = 1600, quality = 0.82) => {
return new Promise((resolve, reject) => {
const img = new Image();
img.onload = () => {
const canvas = document.createElement('canvas');
const scale = Math.min(1, maxWidth / img.width);
canvas.width = Math.max(1, Math.round(img.width * scale));
canvas.height = Math.max(1, Math.round(img.height * scale));
const ctx = canvas.getContext('2d');
ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
resolve(canvas.toDataURL('image/jpeg', quality));
};
img.onerror = reject;
img.src = dataUrl;
});
};
const captureCameraProof = async () => {
if (!cameraVideo || !cameraVideo.videoWidth || !cameraVideo.videoHeight) {
alert('Kamera belum siap. Silakan tunggu sebentar lalu coba lagi.');
return;
}
try {
const maxDim = 480;
const w = cameraVideo.videoWidth;
const h = cameraVideo.videoHeight;
const scale = Math.min(1, maxDim / Math.max(w, h));
const targetW = Math.max(1, Math.round(w * scale));
const targetH = Math.max(1, Math.round(h * scale));
const canvas = document.createElement('canvas');
canvas.width = targetW;
canvas.height = targetH;
const ctx = canvas.getContext('2d');
ctx.translate(canvas.width, 0);
ctx.scale(-1, 1);
ctx.drawImage(cameraVideo, 0, 0, targetW, targetH);
ctx.setTransform(1, 0, 0, 1, 0, 0);
const barH = 54;
ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
ctx.fillRect(0, targetH - barH, targetW, barH);
ctx.fillStyle = '#ffcc00';
ctx.font = 'bold 12px sans-serif';
ctx.fillText('PRESENSI SD MUHAMMADIYAH 1 SEDATI', 10, targetH - barH + 16);
const now = new Date();
const timeStr = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace('.', ':') + ' WIB';
ctx.fillStyle = '#ffffff';
ctx.font = '11px sans-serif';
ctx.fillText(timeStr, 10, targetH - barH + 32);
const locText = currentLocation ? `GPS: ${currentLocation.lat.toFixed(5)}, ${currentLocation.lng.toFixed(5)} (±${Math.round(currentAccuracy || 0)}m)` : 'GPS: SD Musada Terverifikasi';
ctx.fillStyle = '#93c5fd';
ctx.font = '10px sans-serif';
ctx.fillText(locText, 10, targetH - barH + 46);
const snapshot = canvas.toDataURL('image/jpeg', 0.65);
capturedProofDataUrl = snapshot;
proofPreview.src = snapshot;
stopCamera();
setCameraViewState('captured');
} catch (error) {
console.error('Capture camera error:', error);
alert('Gagal mengambil foto dari kamera. Silakan coba lagi.');
}
};
cameraCaptureBtn.addEventListener('click', async () => {
if (!cameraStream) {
await openCameraViewfinder();
return;
}
try {
await new Promise((resolve) => {
const onReady = () => {
cameraVideo.removeEventListener('loadeddata', onReady);
resolve();
};
if (cameraVideo.readyState >= 2) {
resolve();
return;
}
cameraVideo.addEventListener('loadeddata', onReady, { once: true });
});
await captureCameraProof();
} catch (error) {
console.error('Camera capture button error:', error);
alert('Gagal mengakses kamera. Silakan coba lagi.');
}
});
const today = new Date();
const dateStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr(today) : today.toISOString().slice(0, 10);
const teacherId = Auth.currentUser.uid;
const loadHistory = async () => {
const nowRange = new Date();
const [myAtt, settings] = await Promise.all([
DB.getTeacherAttendance(dateStr, teacherId),
DB.getSettings()
]);
const curRangeCutoff = AppConfig.getPayrollCutoffRange ? AppConfig.getPayrollCutoffRange(nowRange, settings?.attendanceRules) : null;
const prevRefD = curRangeCutoff ? new Date(curRangeCutoff.sD.getFullYear(), curRangeCutoff.sD.getMonth(), curRangeCutoff.sD.getDate() - 1) : nowRange;
const prevRangeCutoff = AppConfig.getPayrollCutoffRange ? AppConfig.getPayrollCutoffRange(prevRefD, settings?.attendanceRules) : null;
const histStartStr = prevRangeCutoff ? prevRangeCutoff.startStr : '';
const histEndStr = curRangeCutoff ? curRangeCutoff.endStr : dateStr;
const fullHist = (histStartStr && histEndStr && DB.getTeacherAttendanceHistoryByRange)
? await DB.getTeacherAttendanceHistoryByRange(teacherId, histStartStr, histEndStr)
: await DB.getTeacherAttendanceHistory(teacherId, 60);
currentMyAtt = myAtt;
if (AppConfig.getAttendanceGeofence) {
geofence = AppConfig.getAttendanceGeofence(settings?.attendanceRules);
schoolLat = geofence.lat;
schoolLng = geofence.lng;
maxRadius = geofence.radiusMeters;
maxAccuracy = geofence.maxAccuracyMeters || 200;
}
const sched = AppConfig.getAttendanceSchedule ? AppConfig.getAttendanceSchedule(settings?.attendanceRules, isUmmi, new Date()) : initSched;
currentSchedule = sched;
const schedBadge = document.getElementById('att-schedule-badge');
if (schedBadge) {
schedBadge.textContent = sched.label;
}
const lateNoticeBox = document.getElementById('attendance-late-notice-box');
const lateLimitTime = document.getElementById('attendance-late-limit');
if (lateLimitTime) lateLimitTime.textContent = sched.inEnd || '06:45';
const actionsRow = container.querySelector('.attendance-actions-row');
if (sched.isOff) {
statusTitle.innerText = "Hari Libur";
statusText.innerText = `Hari ini (${sched.dayKey}) adalah hari libur untuk ${isUmmi ? 'Guru Ummi' : 'GTK'}. Tidak ada kewajiban presensi.`;
statusIcon.style.background = '#F3F4F6';
statusIcon.style.color = '#6B7280';
statusIcon.innerHTML = '<i class="ph ph-calendar-x" style="font-size: 32px;"></i>';
if (actionsRow) actionsRow.style.display = 'none';
btnCheckin.style.display = 'none';
btnCheckout.style.display = 'none';
if (proofPanel) proofPanel.style.display = 'none';
if (permissionBox) permissionBox.classList.remove('active');
if (lateNoticeBox) lateNoticeBox.style.display = 'none';
stopCamera();
stopGeolocationWatch();
} else {
if (actionsRow && (!myAtt || !myAtt.time_in || !myAtt.time_out)) actionsRow.style.display = 'flex';
if (btnCheckin && (!myAtt || !myAtt.time_in)) btnCheckin.style.display = '';
if (btnCheckout && (!myAtt || !myAtt.time_out)) btnCheckout.style.display = '';
if (proofPanel && (!myAtt || !myAtt.time_in || !myAtt.time_out)) proofPanel.style.display = '';
if (lateNoticeBox) {
const curTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
const isCurLate = AppConfig.isAttendanceLate ? AppConfig.isAttendanceLate(curTime, sched) : false;
if (!myAtt?.time_in && isCurLate && !sched.noLatePenalty && (!sched.isOptional || !isUmmi)) {
lateNoticeBox.style.display = 'block';
} else {
lateNoticeBox.style.display = 'none';
}
}
if (sched.isCustom) {
statusTitle.innerText = sched.customActivity ? `Presensi Custom: ${sched.customActivity}` : "Presensi Custom (Kajian / Pelatihan)";
statusText.innerText = `Hari ini (${sched.dayKey}) berlaku absensi khusus kegiatan custom (${sched.customActivity || 'Kajian / Pelatihan'}). Presensi masuk dibuka ${sched.inStart || '07:00'} - ${sched.inEnd || '08:00'} WIB.`;
} else if (sched.isOptional) {
statusTitle.innerText = "Sabtu Opsional";
statusText.innerText = `Hari ini (${sched.dayKey}) jadwal presensi opsional untuk pembinaan.${isUmmi ? ' Tidak ada hitungan keterlambatan.' : ' Presensi masuk dibuka 07.00-08.00 WIB, pulang bebas.'}`;
}
}
if (!myAtt) {
histContainer.innerHTML = '<p class="text-muted" style="font-size: 13px; margin: 0;">Belum ada rekam presensi hari ini.</p>';
} else {
const proofs = AppConfig.getAttendanceProofUrls(myAtt);
const proofDatangUrl = proofs.inUrl;
const proofPulangUrl = proofs.outUrl;
const btnProofDatang = proofDatangUrl ? `<button type="button" class="btn-history-proof btn-view-proof" data-proof-url="${AppConfig.escapeHtml(proofDatangUrl)}" data-title="Bukti Presensi Datang (${AppConfig.escapeHtml(myAtt.time_in || '')})" title="Lihat Foto Bukti Datang"><i class="ph ph-eye"></i> <span>Bukti Datang</span></button>` : '';
const btnProofPulang = proofPulangUrl ? `<button type="button" class="btn-history-proof btn-view-proof" data-proof-url="${AppConfig.escapeHtml(proofPulangUrl)}" data-title="Bukti Presensi Pulang (${AppConfig.escapeHtml(myAtt.time_out || '')})" title="Lihat Foto Bukti Pulang"><i class="ph ph-eye"></i> <span>Bukti Pulang</span></button>` : '';
const isMyAttLate = myAtt.time_in && AppConfig.isAttendanceLate ? AppConfig.isAttendanceLate(myAtt.time_in, sched, myAtt) : false;
let lateSectionHtml = '';
if (!sched.noLatePenalty && (!sched.isOptional || !isUmmi)) {
if (myAtt.appeal_status === 'approved') {
lateSectionHtml = `<div class="attendance-late-history-item"><div class="attendance-late-tag" style="background:#ECFDF5; color:#065F46; border:1px solid #A7F3D0;"><i class="ph ph-check-circle"></i> Status: Banding Diterima (Ditoleransi Waka Personalia)</div><div class="attendance-late-saved-reason"><strong>Alasan Disetujui:</strong><p class="attendance-late-reason-text">"${AppConfig.escapeHtml(myAtt.appeal_note || myAtt.late_reason)}"</p></div></div>`;
} else if (myAtt.appeal_status === 'rejected') {
lateSectionHtml = `<div class="attendance-late-history-item"><div class="attendance-late-tag" style="background:#FEF2F2; color:#991B1B; border:1px solid #FECACA;"><i class="ph ph-x-circle"></i> Status: Terlambat (${myAtt.time_in}) — Banding Ditolak</div><div class="attendance-late-saved-reason"><strong>Alasan Penolakan:</strong><p class="attendance-late-reason-text">"${AppConfig.escapeHtml(myAtt.appeal_note || 'Tidak memenuhi syarat toleransi')}"</p></div></div>`;
} else if (isMyAttLate) {
lateSectionHtml = `<div class="attendance-late-history-item"><div class="attendance-late-tag" style="background:#FFFBEB; color:#92400E; border:1px solid #FDE68A;"><i class="ph ph-clock-countdown"></i> Status: Terlambat (${myAtt.time_in})${myAtt.late_reason ? ' — Banding Menunggu Persetujuan' : ''}</div>${myAtt.late_reason ? `<div class="attendance-late-saved-reason"><strong>Alasan Banding Terkirim:</strong><p class="attendance-late-reason-text">"${AppConfig.escapeHtml(myAtt.late_reason)}"</p><small class="text-muted" style="font-size:11px;">Sedang ditinjau oleh Waka Personalia.</small></div>` : `<div class="attendance-appeal-form" id="attendance-appeal-form"><p class="attendance-appeal-hint">Belum ada catatan alasan. Anda dapat menambahkan alasan/banding keterlambatan:</p><div style="display:flex; gap:8px;"><input type="text" id="attendance-post-appeal-input" class="form-control form-control-sm" placeholder="Tulis alasan keterlambatan..."><button type="button" id="btn-submit-post-appeal" class="btn btn-sm btn-primary">Ajukan Banding</button></div></div>`}</div>`;
}
}
histContainer.innerHTML = `
<div class="attendance-history-row">
<span class="attendance-history-label">Datang</span>
<div class="attendance-history-val-group">
<strong class="attendance-history-val">${myAtt.time_in || '-'}</strong>
${btnProofDatang}
</div>
</div>
<div class="attendance-history-row">
<span class="attendance-history-label">Pulang</span>
<div class="attendance-history-val-group">
<strong class="attendance-history-val">${myAtt.time_out || '-'}</strong>
${btnProofPulang}
</div>
</div>
${lateSectionHtml}
`;
histContainer.querySelectorAll('.btn-view-proof').forEach((btn) => {
btn.addEventListener('click', () => {
const rawUrl = btn.dataset.proofUrl;
const modalTitle = btn.dataset.title || 'Bukti Presensi';
if (rawUrl && window.ModuleKit && typeof ModuleKit.previewFile === 'function') {
ModuleKit.previewFile(rawUrl, modalTitle);
}
});
});
const postAppealBtn = document.getElementById('btn-submit-post-appeal');
if (postAppealBtn) {
postAppealBtn.onclick = async () => {
const postInput = document.getElementById('attendance-post-appeal-input');
const postReason = postInput ? postInput.value.trim() : '';
if (!postReason) {
alert('Harap tuliskan alasan keterlambatan.');
return;
}
postAppealBtn.disabled = true;
postAppealBtn.innerText = 'Menyimpan...';
try {
await DB.saveTeacherAttendance(dateStr, teacherId, { late_reason: postReason, appeal_status: "pending", appeal_created_at: new Date().toISOString() });
if (typeof NotificationService !== 'undefined') {
void NotificationService.notifyAttendanceAppeal({
teacherId,
teacherName: Auth.userData?.name || Auth.currentUser?.displayName || 'GTK',
dateStr,
lateReason: postReason,
timeIn: myAtt.time_in || ''
});
}
alert('Catatan alasan keterlambatan berhasil disimpan untuk ditinjau pihak sekolah.');
await loadHistory();
} catch (e) {
alert('Gagal menyimpan catatan alasan.');
postAppealBtn.disabled = false;
postAppealBtn.innerText = 'Simpan';
}
};
}
if (myAtt.time_in && !myAtt.time_out) {
btnCheckin.style.display = 'none';
const chk = getAttendanceActionValidation('out');
if (!chk.allowed) {
btnCheckout.disabled = true;
btnCheckout.title = chk.reason;
}
} else if (myAtt.time_in && myAtt.time_out) {
btnCheckin.style.display = 'none';
btnCheckout.style.display = 'none';
statusTitle.innerText = "Presensi Selesai";
statusText.innerText = "Anda sudah menyelesaikan presensi hari ini.";
}
}
let currentPeriodMode = (new Date()).getDate() > 28 ? 'cutoff_prev' : 'cutoff';
const gradeContainer = document.getElementById('att-grade-container');
const fullTbody = document.getElementById('att-full-history-tbody');
const renderHistoryAndGrade = () => {
const nowD = new Date();
const curCutoff = AppConfig.getPayrollCutoffRange(nowD, settings?.attendanceRules);
const prevCutoffDate = new Date(curCutoff.sD.getFullYear(), curCutoff.sD.getMonth(), curCutoff.sD.getDate() - 1);
const prevCutoff = AppConfig.getPayrollCutoffRange(prevCutoffDate, settings?.attendanceRules);
const curMonthEnd = new Date(nowD.getFullYear(), nowD.getMonth() + 1, 0);
const curCutoffShort = `${curCutoff.sD.getDate()} ${curCutoff.sD.toLocaleString('id-ID', { month: 'short' })} - ${curCutoff.eD.getDate()} ${curCutoff.eD.toLocaleString('id-ID', { month: 'short' })}`;
const prevCutoffShort = `${prevCutoff.sD.getDate()} ${prevCutoff.sD.toLocaleString('id-ID', { month: 'short' })} - ${prevCutoff.eD.getDate()} ${prevCutoff.eD.toLocaleString('id-ID', { month: 'short' })}`;
const curMonthShort = `1 - ${curMonthEnd.getDate()} ${nowD.toLocaleString('id-ID', { month: 'short' })}`;
let gradeOptions = {
attendanceRules: settings?.attendanceRules,
isUmmi,
maxSurplusPerDay: 15
};
if (currentPeriodMode === 'calendar_month') {
gradeOptions.periodType = 'calendar_month';
gradeOptions.refDate = nowD;
} else if (currentPeriodMode === 'cutoff_prev') {
gradeOptions.periodType = 'cutoff';
gradeOptions.refDate = prevCutoffDate;
} else {
gradeOptions.periodType = 'cutoff';
gradeOptions.refDate = nowD;
}
const gradeResult = AppConfig.calculateAttendanceGrade(fullHist, gradeOptions);
if (gradeContainer) {
gradeContainer.innerHTML = `
${gradeResult.isPoorGrade ? `
<div class="panel-callout att-warning-banner">
<div class="att-warning-title"><i class="ph ph-warning-circle"></i><span>${AppConfig.escapeHtml(gradeResult.warningTitle || 'Peringatan Evaluasi Kehadiran')} (${AppConfig.escapeHtml(gradeResult.academicYear || '')})</span></div>
<p class="att-warning-desc">${AppConfig.escapeHtml(gradeResult.warningText || 'Grade kehadiran atau ketepatan Anda berada di bawah standar. Mohon tingkatkan disiplin kehadiran.')}</p>
</div>` : ''}
<div class="att-grade-card">
<div class="att-grade-header">
<div class="att-grade-head-title"><i class="ph ph-medal"></i><span>Evaluasi Disiplin & Kehadiran GTK</span></div>
<div class="att-grade-select-wrap">
<select id="att-grade-period-select" class="att-grade-select" aria-label="Pilih Periode Evaluasi">
<option value="cutoff"${currentPeriodMode === 'cutoff' ? ' selected' : ''}>Cutoff: ${curCutoffShort}</option>
<option value="cutoff_prev"${currentPeriodMode === 'cutoff_prev' ? ' selected' : ''}>Cutoff: ${prevCutoffShort}</option>
<option value="calendar_month"${currentPeriodMode === 'calendar_month' ? ' selected' : ''}>Bulan: ${curMonthShort}</option>
</select>
</div>
</div>
<div class="att-grade-row">
<div class="att-grade-badge ${gradeResult.overallBadgeClass}"><span>${gradeResult.overallGrade}</span></div>
<div class="att-grade-body">
<div class="att-grade-title">Nilai Akhir Evaluasi: <strong>${gradeResult.overallScore.toFixed(1)} / 100</strong></div>
<div class="att-keterangan-tag ${gradeResult.overallTagClass}">${AppConfig.escapeHtml(gradeResult.overallKeterangan)}</div>
<div class="att-grade-meta">${gradeResult.totalEffectiveDays} hari efektif mengajar | Alpha: ${gradeResult.alphaCount} | Izin Pribadi: ${gradeResult.personalPermitCount}</div>
</div>
</div>
<div class="att-grade-progress">
<div class="att-grade-progress-bar ${gradeResult.overallProgressBarClass}" id="att-grade-progress-fill"></div>
</div>
<div class="att-grade-divider"></div>
<div class="att-submetrics-grid">
<div class="att-submetric-card">
<span class="att-submetric-num">1. Kehadiran</span>
<span class="att-submetric-label">Masuk Mengajar</span>
<div class="att-submetric-val">
<span>${gradeResult.teachingAttendancePercent.toFixed(1)}%</span>
<span class="badge ${gradeResult.teachingAttendanceBadgeClass}">${gradeResult.teachingAttendanceGrade}</span>
</div>
<p class="att-submetric-note">${AppConfig.escapeHtml(gradeResult.teachingAttendanceNote)}</p>
</div>
<div class="att-submetric-card">
<span class="att-submetric-num">2. Ketepatan Waktu</span>
<span class="att-submetric-label">Datang & Pulang</span>
<div class="att-submetric-val">
<span>${gradeResult.punctualityPercent.toFixed(1)}%</span>
<span class="badge ${gradeResult.punctualityBadgeClass}">${gradeResult.punctualityGrade}</span>
</div>
<p class="att-submetric-note">${AppConfig.escapeHtml(gradeResult.punctualityNote)}</p>
</div>
<div class="att-submetric-card">
<span class="att-submetric-num">3. Pembinaan</span>
<span class="att-submetric-label">Musada / PCM / PDM</span>
<div class="att-submetric-val">
<span>${gradeResult.pembinaanPercent.toFixed(1)}%</span>
<span class="badge ${gradeResult.pembinaanBadgeClass}">${gradeResult.pembinaanGrade}</span>
</div>
<p class="att-submetric-note">${AppConfig.escapeHtml(gradeResult.pembinaanNote)}</p>
</div>
</div>
</div>`;
const progressFill = document.getElementById('att-grade-progress-fill');
if (progressFill) {
progressFill.style.width = `${gradeResult.overallScore}%`;
}
const periodSelect = document.getElementById('att-grade-period-select');
if (periodSelect) {
periodSelect.onchange = (e) => {
currentPeriodMode = e.target.value;
renderHistoryAndGrade();
};
}
}
if (fullTbody && fullHist) {
let filteredHist = fullHist;
if (gradeResult.startDateStr && gradeResult.endDateStr) {
filteredHist = fullHist.filter((h) => h.date >= gradeResult.startDateStr && h.date <= gradeResult.endDateStr);
}
const displayList = filteredHist.length > 0 ? filteredHist : fullHist;
const rowsHtml = displayList.map((h) => {
const rowSched = AppConfig.getAttendanceSchedule ? AppConfig.getAttendanceSchedule(settings?.attendanceRules, isUmmi, h.date, h) : sched;
const isCustomAtt = AppConfig.isCustomAttendanceRecord ? AppConfig.isCustomAttendanceRecord(h) : (h.attendance_type === 'custom' || rowSched.isCustom);
const typeBadge = isCustomAtt ? `<div class="att-type-tag badge-info">Custom: ${AppConfig.escapeHtml(h.activity_name || rowSched.customActivity || 'Kajian/Pelatihan')}</div>` : '';
const isLate = AppConfig.isAttendanceLate ? AppConfig.isAttendanceLate(h.time_in, rowSched, h) : (h.time_in > (rowSched.inEnd || '06:45'));
let statusBadge = '<span class="badge badge-warning">Terlambat</span>';
if (isCustomAtt) {
statusBadge = '<span class="badge badge-success">Hadir (Kegiatan Custom)</span>';
} else if (rowSched.noLatePenalty || (rowSched.isOptional && isUmmi)) {
statusBadge = '<span class="badge badge-success">Hadir (Pembinaan)</span>';
} else if (!isLate && h.time_in) {
if (h.appeal_status === 'approved') {
statusBadge = '<span class="badge badge-success" title="Ditoleransi Waka Personalia"><i class="ph ph-check"></i> Tepat Waktu (Disetujui)</span>';
} else {
statusBadge = '<span class="badge badge-success">Tepat Waktu</span>';
}
} else {
if (h.appeal_status === 'rejected') {
statusBadge = '<span class="badge badge-danger" title="Banding ditolak"><i class="ph ph-x"></i> Terlambat (Ditolak)</span>';
} else if (h.appeal_status === 'pending' || h.late_reason) {
statusBadge = '<span class="badge badge-warning" title="Menunggu verifikasi Waka Personalia"><i class="ph ph-clock"></i> Terlambat (Banding Diajukan)</span>';
}
}
const proofBtn = AppConfig.renderAttendanceProofButtonsHtml(h, { dateLabel: h.date });
return `<tr>
<td><strong>${h.date}</strong>${typeBadge}</td>
<td>${h.time_in || '-'}</td>
<td>${h.time_out || '-'}</td>
<td>${statusBadge}</td>
<td>${proofBtn}</td>
</tr>`;
}).join('') || '<tr><td colspan="5" class="text-muted">Belum ada riwayat kehadiran pada periode ini.</td></tr>';
fullTbody.innerHTML = rowsHtml;
}
};
renderHistoryAndGrade();
};
await loadHistory();
const getDistance = (lat1, lon1, lat2, lon2) => {
const R = 6371e3;
const p1 = lat1 * Math.PI / 180;
const p2 = lat2 * Math.PI / 180;
const dp = (lat2 - lat1) * Math.PI / 180;
const dl = (lon2 - lon1) * Math.PI / 180;
const a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
return R * c;
};
const syncReadyProofAndButtons = () => {
const chkIn = getAttendanceActionValidation('in');
const chkOut = getAttendanceActionValidation('out');
btnCheckin.disabled = !chkIn.allowed;
btnCheckin.title = !chkIn.allowed ? chkIn.reason : '';
btnCheckout.disabled = !chkOut.allowed;
btnCheckout.title = !chkOut.allowed ? chkOut.reason : '';
proofPanel.style.display = 'block';
if (proofPanelInitialized || capturedProofDataUrl) return;
proofPanelInitialized = true;
const needsCheckIn = !currentMyAtt?.time_in && chkIn.allowed;
const needsCheckOut = Boolean(currentMyAtt?.time_in) && !currentMyAtt?.time_out && chkOut.allowed;
if (needsCheckIn || needsCheckOut) {
void openCameraViewfinder();
} else if (currentMyAtt?.time_in && currentMyAtt?.time_out) {
stopCamera();
setCameraViewState('closed', `<i class="ph ph-check-circle"></i><span>Presensi datang (${AppConfig.escapeHtml(currentMyAtt.time_in)}) &amp; pulang (${AppConfig.escapeHtml(currentMyAtt.time_out)}) tercatat.</span>`, 'Lengkap');
} else if (currentMyAtt?.time_in) {
stopCamera();
setCameraViewState('closed', `<i class="ph ph-check-circle"></i><span>Presensi datang tercatat (${AppConfig.escapeHtml(currentMyAtt.time_in)} WIB).</span>`, 'Sudah Datang');
} else {
stopCamera();
setCameraViewState('closed', '<i class="ph ph-clock"></i><span>Jadwal presensi belum dibuka.</span>', 'Menunggu');
}
};
const acceptPosition = (latitude, longitude, accuracy, distance) => {
if (currentSchedule && currentSchedule.isOff) return false;
currentAccuracy = Number(accuracy || 0);
currentLocation = { lat: latitude, lng: longitude };
permissionBox.classList.remove('active');
if (!hasLocalGeofence) {
const posisiReady = currentAccuracy <= maxAccuracy;
if (posisiReady) {
statusIcon.style.background = '#D1FAE5'; statusIcon.style.color = '#10B981';
statusIcon.innerHTML = '<i class="ph ph-shield-check" style="font-size: 32px;"></i>';
statusTitle.innerText = 'Posisi Sudah Siap';
statusText.innerText = `Akurasi posisi saat ini ${Math.round(currentAccuracy)} m. Validasi final tetap dilakukan di server untuk memastikan lokasi sekolah benar.`;
syncReadyProofAndButtons();
stopGeolocationWatch();
return true;
}
statusIcon.style.background = '#FEF3C7'; statusIcon.style.color = '#F59E0B';
statusIcon.innerHTML = '<i class="ph ph-warning" style="font-size: 32px;"></i>';
statusTitle.innerText = 'Posisi Belum Cukup Akurat';
statusText.innerText = `Akurasi posisi saat ini ${Math.round(currentAccuracy)} m. Sistem butuh ${maxAccuracy} m atau lebih baik agar presensi bisa diproses.`;
btnCheckin.disabled = true;
btnCheckout.disabled = true;
return false;
}
const effectiveDist = distance !== undefined ? distance : getDistance(schoolLat, schoolLng, latitude, longitude);
const adjustedDistance = Math.max(0, effectiveDist - accuracy);
const isInside = adjustedDistance <= maxRadius && accuracy <= maxAccuracy;
if (isInside) {
statusIcon.style.background = '#D1FAE5'; statusIcon.style.color = '#10B981';
statusIcon.innerHTML = '<i class="ph ph-check-circle" style="font-size: 32px;"></i>';
statusTitle.innerText = "Berada di Area Sekolah";
const chkInsideIn = getAttendanceActionValidation('in');
const chkInside = getAttendanceActionValidation('out');
let chkMsg = '';
if (!currentMyAtt || !currentMyAtt.time_in) {
if (!chkInsideIn.allowed) {
chkMsg = ` Presensi datang baru dibuka pukul ${chkInsideIn.startStr} WIB.`;
}
} else if (!currentMyAtt.time_out && !chkInside.allowed) {
chkMsg = ` Presensi datang tercatat (${currentMyAtt.time_in}). Pulang dibuka ${chkInside.startStr} WIB.`;
}
statusText.innerText = `Jarak efektif: ${Math.round(adjustedDistance)} meter. Akurasi posisi: ${Math.round(accuracy)} m.${chkMsg}`;
syncReadyProofAndButtons();
stopGeolocationWatch();
return true;
}
statusIcon.style.background = '#FEF3C7'; statusIcon.style.color = '#F59E0B';
statusIcon.innerHTML = '<i class="ph ph-warning" style="font-size: 32px;"></i>';
statusTitle.innerText = "Posisi Belum Valid";
statusText.innerText = `Jarak Anda sekitar ${Math.round(effectiveDist)} m dari titik presensi dan akurasi posisi ${Math.round(accuracy)} m. Harap berada di area presensi (maksimal ${maxRadius} m).`;
btnCheckin.disabled = true;
btnCheckout.disabled = true;
return false;
};
const onGeoSuccess = (position) => {
if (currentSchedule && currentSchedule.isOff) return;
const { latitude, longitude, accuracy } = position.coords;
const distance = hasLocalGeofence ? getDistance(schoolLat, schoolLng, latitude, longitude) : 0;
const ok = acceptPosition(latitude, longitude, accuracy, distance);
if (!ok && watchId === null && hasLocalGeofence) {
statusTitle.innerText = "Posisi Belum Valid";
statusText.innerText = `Jarak Anda sekitar ${Math.round(distance)} m dari titik presensi dan akurasi posisi ${Math.round(accuracy)} m. Harap bergerak ke area yang lebih dekat atau tunggu posisi lebih stabil.`;
}
};
const onGeoError = (error) => {
if (currentSchedule && currentSchedule.isOff) return;
statusIcon.style.background = '#FEE2E2'; statusIcon.style.color = '#EF4444';
statusIcon.innerHTML = '<i class="ph ph-warning-circle" style="font-size: 32px;"></i>';
if (error && error.code === 1) {
statusTitle.innerText = "Akses Posisi Ditolak";
statusText.innerText = "Izin lokasi pada browser belum diaktifkan. Silakan ikuti petunjuk setelan di bawah ini.";
} else if (error && error.code === 2) {
statusTitle.innerText = "Sinyal Lokasi Tidak Ditemukan";
statusText.innerText = "Perangkat tidak dapat menentukan posisi. Pastikan Layanan Lokasi (GPS) pada perangkat aktif.";
} else if (error && error.code === 3) {
statusTitle.innerText = "Waktu Pencarian Lokasi Habis";
statusText.innerText = "Pencarian koordinat memakan waktu terlalu lama. Silakan coba lagi.";
} else {
statusTitle.innerText = "Akses Posisi Bermasalah";
statusText.innerText = "Tidak dapat mengakses posisi lokasi saat ini. Silakan ikuti panduan di bawah.";
}
permissionBox.classList.add('active');
btnCheckin.disabled = true;
btnCheckout.disabled = true;
console.error('Geolocation error:', error);
};
const requestLocationWithFallback = () => {
statusIcon.style.background = '#F3F4F6'; statusIcon.style.color = '#9CA3AF';
statusIcon.innerHTML = '<i class="ph ph-spinner ph-spin"></i>';
statusTitle.innerText = "Mencari Lokasi...";
statusText.innerText = "Memverifikasi koordinat GPS perangkat Anda...";
const tryStandard = () => {
navigator.geolocation.getCurrentPosition(
(pos) => {
permissionBox.classList.remove('active');
onGeoSuccess(pos);
startGeolocationWatch();
},
(err) => {
onGeoError(err);
},
{ enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
);
};
navigator.geolocation.getCurrentPosition(
(pos) => {
permissionBox.classList.remove('active');
onGeoSuccess(pos);
startGeolocationWatch();
},
(err) => {
if (err.code === 1) {
onGeoError(err);
} else {
tryStandard();
}
},
{ enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
);
};
const startGeolocationWatch = () => {
if (currentSchedule && currentSchedule.isOff) return;
if (!navigator.geolocation) {
statusIcon.style.background = '#FEE2E2'; statusIcon.style.color = '#EF4444';
statusIcon.innerHTML = '<i class="ph ph-warning-circle" style="font-size: 32px;"></i>';
statusTitle.innerText = "Perangkat Tidak Mendukung Posisi";
statusText.innerText = "Perangkat Anda tidak mendukung fitur lokasi GPS.";
permissionBox.classList.remove('active');
return;
}
stopGeolocationWatch();
watchId = navigator.geolocation.watchPosition(onGeoSuccess, onGeoError, {
enableHighAccuracy: true,
timeout: 15000,
maximumAge: 15000
});
};
const reportWaBtn = document.getElementById('btn-report-attendance-wa');
if (reportWaBtn) {
const teacherName = Auth.currentUser?.displayName || Auth.currentUser?.email || 'Guru';
const nowStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const dateStrFormat = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const waText = `Assalamu'alaikum Bu Siti (Staf Personalia MUSADA),\n\nSaya *${teacherName}* ingin mengonfirmasi kehadiran hari ini (*${dateStrFormat}* pukul *${nowStr}* WIB) karena mengalami kendala izin atau deteksi lokasi GPS pada perangkat saya.\n\nMohon bantuan verifikasi presensi. Terima kasih.`;
reportWaBtn.href = `https://wa.me/6285704845822?text=${encodeURIComponent(waText)}`;
}
if (navigator.permissions && navigator.permissions.query) {
navigator.permissions.query({ name: 'geolocation' }).then(perm => {
perm.onchange = () => {
if (perm.state === 'granted') {
permissionBox.classList.remove('active');
if (!currentSchedule || !currentSchedule.isOff) {
startGeolocationWatch();
}
} else if (perm.state === 'denied') {
onGeoError({ code: 1, message: 'User denied Geolocation' });
}
};
}).catch(() => {});
}
if (!currentSchedule || !currentSchedule.isOff) {
startGeolocationWatch();
}
const cleanupAttendance = () => {
stopCamera();
stopGeolocationWatch();
window.removeEventListener('hashchange', cleanupAttendance);
};
window.addEventListener('hashchange', cleanupAttendance);
const handlePresensi = async (type) => {
if (!currentLocation) return;
const chkAction = getAttendanceActionValidation(type);
if (!chkAction.allowed) {
alert(chkAction.reason);
return;
}
const btn = type === 'in' ? btnCheckin : btnCheckout;
if (!capturedProofDataUrl || !capturedProofDataUrl.startsWith('data:image/')) {
alert('Harap ambil foto bukti kehadiran dari kamera sebelum presensi disimpan.');
if (!cameraStream) {
void openCameraViewfinder();
}
return;
}
btn.disabled = true;
btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Mengirim presensi...';
const actionDate = new Date();
const actionIso = actionDate.toISOString();
const actionTimeStr = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).format(actionDate).replace('.', ':');
try {
const isUmmi = AppConfig.isPureGuruUmmi(Auth.userData || Auth.currentUser);
const lateInput = document.getElementById('attendance-late-reason-input');
const lateReasonVal = (type === 'in' && lateInput) ? lateInput.value.trim() : '';
const result = await DB.submitTeacherAttendanceToWorker({
dateStr,
teacherId,
type,
photoDataUrl: capturedProofDataUrl,
location: currentLocation,
accuracy: currentAccuracy,
isUmmi,
roleGroup: isUmmi ? 'ummi' : 'gtk',
lateReason: lateReasonVal,
attendanceType: currentSchedule?.isCustom ? 'custom' : 'daily',
activityName: currentSchedule?.isCustom ? (currentSchedule?.customActivity || '') : '',
clientTimestamp: actionIso,
actionTimeStr: actionTimeStr
});
const recordedTime = result?.record?.time_in || result?.record?.time_out || actionTimeStr;
if (type === 'in' && lateReasonVal && typeof NotificationService !== 'undefined') {
void NotificationService.notifyAttendanceAppeal({
teacherId,
teacherName: Auth.userData?.name || Auth.currentUser?.displayName || 'GTK',
dateStr,
lateReason: lateReasonVal,
timeIn: recordedTime
});
}
AppConfig.showAttendanceSuccessModal({ type, timeStr: recordedTime, user: Auth.userData || Auth.currentUser, isUmmi, date: dateStr });
capturedProofDataUrl = null;
proofPreview.src = '';
stopCamera();
setCameraViewState(
'closed',
`<i class="ph ph-check-circle"></i><span>Presensi ${type === 'in' ? 'Datang' : 'Pulang'} tercatat (${AppConfig.escapeHtml(recordedTime)} WIB).</span>`,
'Terkirim'
);
const chkAfter = getAttendanceActionValidation(type);
btn.disabled = !chkAfter.allowed;
btn.title = !chkAfter.allowed ? chkAfter.reason : '';
btn.innerHTML = type === 'in' ? '<i class="ph ph-sign-in"></i> Presensi Datang' : '<i class="ph ph-sign-out"></i> Presensi Pulang';
void loadHistory();
} catch (err) {
console.error(err);
alert(err && err.message ? err.message : 'Gagal mencatat presensi. Pastikan posisi Anda berada di area sekolah dan koneksi internet aktif.');
const chkFail = getAttendanceActionValidation(type);
btn.disabled = !chkFail.allowed;
btn.title = !chkFail.allowed ? chkFail.reason : '';
btn.innerHTML = type === 'in' ? '<i class="ph ph-sign-in"></i> Presensi Datang' : '<i class="ph ph-sign-out"></i> Presensi Pulang';
}
};
btnCheckin.onclick = () => handlePresensi('in');
btnCheckout.onclick = () => handlePresensi('out');
},
  async renderStudentAttendance(container) {
    Router.setTitle('Absensi Siswa', 'Pilih kelas untuk mengabsen siswa hari ini.');
    const classes = await DB.getClasses();
    const userRole = Auth.currentRole || (Auth.userData && Auth.userData.role);
    const userAssignments = Auth.currentAssignments || (Auth.userData && Auth.userData.assignments) || [];
    const canSeeAll = userRole === 'ADMIN' || userRole === 'KEPSEK' || userRole === 'STUDENT_AFFAIRS' || userAssignments.includes('WAKA_KESISWAAN') || userAssignments.includes('STAF_KESISWAAN');
    const myUid = Auth.currentUser ? Auth.currentUser.uid : '';
    const classArr = DB.toArray(classes).filter(c => {
      if (canSeeAll) return true;
      if (c.teacherId && c.teacherId === myUid) return true;
      const cleanId = (c.id || '').replace(/^CLASS_/i, '').toUpperCase();
      const cName = (c.name || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      return userAssignments.some(a => {
        if (!a.startsWith('GURU_KELAS_')) return false;
        const unit = a.replace('GURU_KELAS_', '').toUpperCase();
        const cleanUnit = unit.replace(/[^A-Z0-9]/g, '');
        if (unit === cleanId || cleanId.includes(unit) || unit.includes(cleanId)) return true;
        if (cleanUnit && cName && (cName.includes(cleanUnit) || cleanUnit.includes(cName))) return true;
        return false;
      });
    });
    if (!classArr.length) {
      container.innerHTML = '<div class="card"><p class="text-muted">Anda belum ditugaskan sebagai wali kelas.</p></div>';
      return;
    }
    const cards = classArr.map(c => `
<a href="#/guru/student-attendance/${c.id}" class="card class-card attendance-class-card">
<div>
<h3 class="card-title attendance-class-title">${AppConfig.escapeHtml(c.name)}</h3>
<p class="text-muted attendance-class-subtitle">Input & Rekap Absensi Kelas</p>
</div>
<i class="ph ph-caret-right attendance-class-caret"></i>
</a>
`).join('');
    container.innerHTML = `<div class="card-grid">${cards}</div>`;
  },
  async renderStudentAttendanceInput(container, classId) {
    const classes = await DB.getClasses();
    const cls = classes[classId];
    if (!cls) {
      container.innerHTML = '<div class="card"><p class="error-text">Kelas tidak ditemukan.</p></div>';
      return;
    }
    const studentData = await DB.getStudentsByClass(classId);
    const studentArr = DB.toArray(studentData).filter(s => AppConfig.isActiveStudent(s)).sort((a, b) => a.name.localeCompare(b.name));
    if (!studentArr.length) {
      container.innerHTML = '<div class="card"><p class="text-muted">Belum ada siswa di kelas ini.</p></div>';
      return;
    }
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const todayStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr(now) : `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const urlParams = new URLSearchParams(window.location.hash.includes('?') ? window.location.hash.split('?')[1] : '');
    let selectedDate = urlParams.get('date') || todayStr;
    let activeTab = urlParams.get('tab') || 'daily';
    let selectedMonth = urlParams.get('month') || selectedDate.slice(0, 7);
    const dateDisplay = (dStr) => {
      if (!dStr) return '-';
      const [y, m, d] = dStr.split('-');
      const dt = new Date(Number(y), Number(m) - 1, Number(d));
      return dt.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    };
    const monthDisplay = (mStr) => {
      if (!mStr) return '-';
      const [y, m] = mStr.split('-');
      const dt = new Date(Number(y), Number(m) - 1, 1);
      return dt.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    };
    const render = async () => {
      Router.setTitle(`Absensi ${cls.name}`, activeTab === 'daily' ? dateDisplay(selectedDate) : `Rekap Bulan ${monthDisplay(selectedMonth)}`);
      if (activeTab === 'daily') {
        const currentMonth = selectedDate.slice(0, 7);
        const [attData, monthlyLeaves] = await Promise.all([
          DB.getDailyStudentAttendance(selectedDate, classId),
          DB.getClassMonthlyLeaves(classId, currentMonth)
        ]);
        const activeLeaves = {};
        (monthlyLeaves || []).forEach((l) => {
          if (l.startDate <= selectedDate && (!l.endDate || l.endDate >= selectedDate)) {
            activeLeaves[l.studentId] = l;
          }
        });
        const isSaved = Object.keys(attData).length > 0;
        const isPast = selectedDate < todayStr;
        const statusBadge = isSaved
          ? '<span class="badge badge-success"><i class="ph ph-check-circle"></i> Sudah Diabsen</span>'
          : '<span class="badge badge-warning"><i class="ph ph-clock"></i> Belum Diabsen</span>';
        const pastBadge = isPast ? '<span class="badge badge-info"><i class="ph ph-clock-counter-clockwise"></i> Berlalu</span>' : '';
        const rows = studentArr.map((s, idx) => {
          const leave = activeLeaves[s.id];
          let defaultVal = 'H';
          let leaveBadgeHtml = '';
          if (leave) {
            if (leave.status === 'Disetujui') {
              defaultVal = leave.type === 'Sakit' ? 'S' : 'I';
              leaveBadgeHtml = `<span class="badge badge-success student-att-leave-badge"><i class="ph ph-check"></i> Izin Disetujui (${AppConfig.escapeHtml(leave.type)})</span>`;
            } else if (leave.status === 'Ditolak') {
              defaultVal = 'A';
              leaveBadgeHtml = `<span class="badge badge-danger student-att-leave-badge"><i class="ph ph-x"></i> Izin Ditolak (Alpa)</span>`;
            } else {
              defaultVal = leave.type === 'Sakit' ? 'S' : 'I';
              leaveBadgeHtml = `<span class="badge badge-warning student-att-leave-badge"><i class="ph ph-clock"></i> Izin Diajukan (${AppConfig.escapeHtml(leave.type)})</span><span class="student-att-leave-action-group"><button type="button" class="btn btn-xs btn-success btn-quick-approve-leave" data-leave-id="${leave.id}"><i class="ph ph-check"></i> Setujui</button><button type="button" class="btn btn-xs btn-danger btn-quick-reject-leave" data-leave-id="${leave.id}"><i class="ph ph-x"></i> Tolak</button></span>`;
            }
          }
          const currentAtt = attData[s.id] || defaultVal;
          return `
<div class="card student-att-row">
<div class="student-att-col">
<p class="student-att-name">${idx + 1}. ${AppConfig.escapeHtml(s.name)}${leaveBadgeHtml}</p>
</div>
<div class="att-toggle-group" data-stu="${s.id}">
<button type="button" class="att-btn ${currentAtt === 'H' ? 'active-h' : ''}" data-val="H">H</button>
<button type="button" class="att-btn ${currentAtt === 'S' ? 'active-s' : ''}" data-val="S">S</button>
<button type="button" class="att-btn ${currentAtt === 'I' ? 'active-i' : ''}" data-val="I">I</button>
<button type="button" class="att-btn ${currentAtt === 'A' ? 'active-a' : ''}" data-val="A">A</button>
</div>
</div>`;
        }).join('');
        const leaveRows = (monthlyLeaves || []).map((l) => {
          const st = studentArr.find((x) => x.id === l.studentId);
          const proofBtn = l.document
            ? `<button type="button" class="btn btn-xs btn-outline mk-preview-btn" data-preview-url="${AppConfig.escapeHtml(l.document)}" data-preview-title="Surat Izin ${st ? AppConfig.escapeHtml(st.name) : ''}"><i class="ph ph-file-text"></i> Bukti</button>`
            : '-';
          const actionBtns = l.status === 'Diajukan'
            ? `<div class="student-att-leave-action-group"><button type="button" class="btn btn-xs btn-success btn-quick-approve-leave" data-leave-id="${l.id}"><i class="ph ph-check"></i></button><button type="button" class="btn btn-xs btn-danger btn-quick-reject-leave" data-leave-id="${l.id}"><i class="ph ph-x"></i></button></div>`
            : '-';
          return `<tr>
<td><strong>${st ? AppConfig.escapeHtml(st.name) : l.studentId}</strong></td>
<td>${l.startDate} s/d ${l.endDate || l.startDate}</td>
<td><span class="badge ${l.type === 'Sakit' ? 'badge-danger' : 'badge-warning'}">${AppConfig.escapeHtml(l.type || 'Izin')}</span></td>
<td>${AppConfig.escapeHtml(l.reason || '-')}</td>
<td>${proofBtn}</td>
<td><span class="badge ${l.status === 'Disetujui' ? 'badge-success' : (l.status === 'Ditolak' ? 'badge-danger' : 'badge-warning')}">${AppConfig.escapeHtml(l.status || 'Diajukan')}</span></td>
<td class="text-right">${actionBtns}</td>
</tr>`;
        }).join('') || '<tr><td colspan="7" class="text-muted">Belum ada pengajuan izin siswa pada bulan ini.</td></tr>';
        container.innerHTML = `
<div class="att-nav-bar">
<a href="#/guru/student-attendance" class="att-back-btn"><i class="ph ph-arrow-left"></i> Kembali</a>
<div class="att-segmented-tabs">
<button type="button" class="att-segment-btn active" data-tab-btn="daily"><i class="ph ph-calendar-check"></i> Presensi Harian</button>
<button type="button" class="att-segment-btn" data-tab-btn="monthly"><i class="ph ph-chart-bar"></i> Rekap Bulanan</button>
</div>
</div>
<div class="card att-control-card">
<div class="att-control-row">
<div class="att-date-box">
<input type="date" id="att-selected-date" class="att-date-picker" value="${selectedDate}" title="Pilih Tanggal Presensi">
<button type="button" id="btn-att-today" class="btn btn-outline btn-xs att-btn-today"><i class="ph ph-calendar"></i> Hari Ini</button>
</div>
<div class="att-badge-box">
<div class="att-status-pills">
${statusBadge}
${pastBadge}
</div>
<button type="button" id="btn-toggle-leave-recap" class="btn btn-outline btn-xs att-btn-leave"><i class="ph ph-first-aid"></i> <span class="att-leave-txt">Akumulasi </span>Izin (${(monthlyLeaves || []).length})</button>
</div>
</div>
</div>
<section id="section-leave-recap" class="card section-block recap-leave-section hidden">
<div class="card-header mk-header">
<h3 class="card-title"><i class="ph ph-first-aid"></i> Akumulasi Perizinan Siswa (Bulan ${currentMonth})</h3>
</div>
<div class="card-body">
<div class="table-wrap recap-leave-table-wrap">
<table class="table">
<thead><tr><th>Nama Siswa</th><th>Rentang Tanggal</th><th>Jenis</th><th>Keterangan</th><th>Bukti</th><th>Status</th><th class="text-right">Aksi</th></tr></thead>
<tbody>${leaveRows}</tbody>
</table>
</div>
</div>
</section>
<div class="att-hint-banner">
<i class="ph ph-info"></i>
<span>Status: <strong>H</strong>adir, <strong>S</strong>akit, <strong>I</strong>zin, <strong>A</strong>lpa. Disimpan otomatis saat menekan Simpan Absensi.</span>
</div>
<div id="student-list-container">${rows}</div>
<div class="attendance-save-wrapper">
<button id="btn-save-att" class="btn btn-primary btn-save-attendance">
<i class="ph ph-floppy-disk"></i> Simpan Absensi (${selectedDate})
</button>
</div>`;
        const dateInput = document.getElementById('att-selected-date');
        if (dateInput) {
          dateInput.onchange = (e) => {
            selectedDate = e.target.value;
            render();
          };
        }
        const todayBtn = document.getElementById('btn-att-today');
        if (todayBtn) {
          todayBtn.onclick = () => {
            selectedDate = todayStr;
            render();
          };
        }
        const toggleRecapBtn = document.getElementById('btn-toggle-leave-recap');
        const recapSection = document.getElementById('section-leave-recap');
        if (toggleRecapBtn && recapSection) {
          toggleRecapBtn.onclick = () => {
            const isHidden = recapSection.classList.toggle('hidden');
            if (isHidden) {
              toggleRecapBtn.classList.remove('active');
            } else {
              toggleRecapBtn.classList.add('active');
            }
          };
        }
        const stuList = document.getElementById('student-list-container');
        if (stuList) {
          stuList.onclick = (e) => {
            if (e.target.classList.contains('att-btn')) {
              const group = e.target.closest('.att-toggle-group');
              group.querySelectorAll('.att-btn').forEach(b => {
                b.classList.remove('active-h', 'active-s', 'active-i', 'active-a');
              });
              const val = e.target.dataset.val;
              e.target.classList.add(`active-${val.toLowerCase()}`);
            }
          };
        }
        container.querySelectorAll('.btn-quick-approve-leave').forEach((btn) => {
          btn.onclick = async () => {
            const lId = btn.dataset.leaveId;
            btn.disabled = true;
            try {
              await DB.reviewStudentLeave(lId, 'Disetujui', 'Disetujui oleh Wali Kelas / Kesiswaan');
              await render();
            } catch (err) {
              alert('Gagal menyetujui izin: ' + err.message);
              btn.disabled = false;
            }
          };
        });
        container.querySelectorAll('.btn-quick-reject-leave').forEach((btn) => {
          btn.onclick = async () => {
            const lId = btn.dataset.leaveId;
            if (!confirm('Tolak perizinan ini? Penolakan akan otomatis mengubah absensi siswa menjadi Alpa (A).')) return;
            btn.disabled = true;
            try {
              await DB.reviewStudentLeave(lId, 'Ditolak', 'Ditolak oleh Wali Kelas / Kesiswaan');
              await render();
            } catch (err) {
              alert('Gagal menolak izin: ' + err.message);
              btn.disabled = false;
            }
          };
        });
        const saveBtn = document.getElementById('btn-save-att');
        if (saveBtn) {
          saveBtn.onclick = async () => {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
            const payload = {};
            document.querySelectorAll('.att-toggle-group').forEach(group => {
              const stuId = group.dataset.stu;
              const activeBtn = group.querySelector('.att-btn[class*="active-"]');
              if (activeBtn) payload[stuId] = activeBtn.dataset.val;
            });
            try {
              await DB.saveDailyStudentAttendance(selectedDate, classId, payload);
              saveBtn.innerHTML = '<i class="ph ph-check"></i> Berhasil Disimpan';
              saveBtn.classList.add('saved');
              setTimeout(() => {
                saveBtn.disabled = false;
                saveBtn.innerHTML = `<i class="ph ph-floppy-disk"></i> Simpan Absensi (${selectedDate})`;
                saveBtn.classList.remove('saved');
                render();
              }, 1500);
            } catch (err) {
              alert('Gagal menyimpan absensi: ' + err.message);
              saveBtn.disabled = false;
              saveBtn.innerHTML = `<i class="ph ph-floppy-disk"></i> Simpan Absensi (${selectedDate})`;
            }
          };
        }
      } else {
        const [monthlyAttMap, monthlyLeaves, settings] = await Promise.all([
          DB.getMonthlyStudentAttendance(selectedMonth, classId),
          DB.getClassMonthlyLeaves(classId, selectedMonth),
          DB.getSettings().catch(() => ({}))
        ]);
        const recordedDates = Object.keys(monthlyAttMap).sort();
        const totalEffectiveDays = recordedDates.length;
        let totalH = 0, totalS = 0, totalI = 0, totalA = 0;
        const studentStats = studentArr.map((s) => {
          let h = 0, sCount = 0, iCount = 0, a = 0;
          recordedDates.forEach((d) => {
            const dayAtt = monthlyAttMap[d] || {};
            const st = dayAtt[s.id];
            if (st === 'H') h++;
            else if (st === 'S') sCount++;
            else if (st === 'I') iCount++;
            else if (st === 'A') a++;
          });
          totalH += h;
          totalS += sCount;
          totalI += iCount;
          totalA += a;
          const pct = totalEffectiveDays > 0 ? Math.round((h / totalEffectiveDays) * 100) : 0;
          return { ...s, h, sCount, iCount, a, pct };
        });
        const totalAllAtt = totalH + totalS + totalI + totalA;
        const classAvgPct = totalAllAtt > 0 ? Math.round((totalH / totalAllAtt) * 100) : 0;
        const statRows = studentStats.map((st, idx) => `
<tr>
<td class="text-center">${idx + 1}</td>
<td class="font-bold">${st.nis || '-'}</td>
<td class="font-bold">${AppConfig.escapeHtml(st.name)}</td>
<td class="text-center font-bold text-success">${st.h}</td>
<td class="text-center text-warning">${st.sCount}</td>
<td class="text-center text-primary">${st.iCount}</td>
<td class="text-center font-bold text-danger">${st.a}</td>
<td class="text-center font-bold">${st.pct}%</td>
</tr>`).join('');
        container.innerHTML = `
<div class="att-nav-bar">
<a href="#/guru/student-attendance" class="att-back-btn"><i class="ph ph-arrow-left"></i> Kembali</a>
<div class="att-segmented-tabs">
<button type="button" class="att-segment-btn" data-tab-btn="daily"><i class="ph ph-calendar-check"></i> Presensi Harian</button>
<button type="button" class="att-segment-btn active" data-tab-btn="monthly"><i class="ph ph-chart-bar"></i> Rekap Bulanan</button>
</div>
</div>
<div class="card att-control-card">
<div class="att-control-row">
<div class="att-date-box">
<input type="month" id="att-selected-month" class="att-date-picker" value="${selectedMonth}" title="Pilih Bulan">
<button type="button" id="btn-att-current-month" class="btn btn-outline btn-xs att-btn-today"><i class="ph ph-calendar"></i> Bulan Ini</button>
</div>
<div class="att-badge-box">
<span class="badge badge-outline font-bold small"><i class="ph ph-calendar-check"></i> ${totalEffectiveDays} Hari Efektif</span>
<button type="button" id="btn-print-recap-pdf" class="btn btn-primary btn-xs att-btn-print"><i class="ph ph-printer"></i> Cetak PDF</button>
</div>
</div>
</div>
<div class="attendance-recap-summary">
<div class="card stat-card"><div class="stat-icon stat-icon--primary"><i class="ph ph-users-three"></i></div><div><p class="stat-value">${studentArr.length}</p><p class="stat-label text-muted">Total Siswa</p></div></div>
<div class="card stat-card"><div class="stat-icon stat-icon--success"><i class="ph ph-check-circle"></i></div><div><p class="stat-value">${totalH}</p><p class="stat-label text-muted">Total Hadir (H)</p></div></div>
<div class="card stat-card"><div class="stat-icon stat-icon--warning"><i class="ph ph-first-aid"></i></div><div><p class="stat-value">${totalS}</p><p class="stat-label text-muted">Sakit (S)</p></div></div>
<div class="card stat-card"><div class="stat-icon stat-icon--primary"><i class="ph ph-clock"></i></div><div><p class="stat-value">${totalI}</p><p class="stat-label text-muted">Izin (I)</p></div></div>
<div class="card stat-card"><div class="stat-icon stat-icon--danger"><i class="ph ph-user-minus"></i></div><div><p class="stat-value">${totalA}</p><p class="stat-label text-muted">Alpa (A)</p></div></div>
<div class="card stat-card"><div class="stat-icon stat-icon--primary"><i class="ph ph-percent"></i></div><div><p class="stat-value">${classAvgPct}%</p><p class="stat-label text-muted">Rata-rata Kelas</p></div></div>
</div>
<section class="card section-block">
<div class="card-header mk-header">
<h3 class="card-title"><i class="ph ph-table"></i> Rekapitulasi Presensi Kelas: ${AppConfig.escapeHtml(cls.name)} (${monthDisplay(selectedMonth)})</h3>
</div>
<div class="table-wrap">
<table class="table">
<thead>
<tr>
<th class="text-center table-col-sm">No</th>
<th>NIS</th>
<th>Nama Siswa</th>
<th class="text-center table-col-sm">H</th>
<th class="text-center table-col-sm">S</th>
<th class="text-center table-col-sm">I</th>
<th class="text-center table-col-sm">A</th>
<th class="text-center table-col-sm">% Hadir</th>
</tr>
</thead>
<tbody>${statRows}</tbody>
</table>
</div>
</section>`;
        const monthInput = document.getElementById('att-selected-month');
        if (monthInput) {
          monthInput.onchange = (e) => {
            selectedMonth = e.target.value;
            render();
          };
        }
        const currMonthBtn = document.getElementById('btn-att-current-month');
        if (currMonthBtn) {
          currMonthBtn.onclick = () => {
            selectedMonth = todayStr.slice(0, 7);
            render();
          };
        }
        const printBtn = document.getElementById('btn-print-recap-pdf');
        if (printBtn) {
          printBtn.onclick = () => {
            if (typeof jspdf === 'undefined' && typeof window.jspdf === 'undefined') {
              alert('Modul cetak PDF sedang dimuat, silakan coba sesaat lagi.');
              return;
            }
            const { jsPDF } = window.jspdf || jspdf;
            const doc = new jsPDF('p', 'pt', 'a4');
            doc.setFontSize(13);
            doc.setFont('helvetica', 'bold');
            doc.text('SD MUHAMMADIYAH 1 SEDATI', 40, 45);
            doc.setFontSize(11);
            doc.text(`REKAPITULASI PRESENSI BULANAN KELAS ${cls.name.toUpperCase()}`, 40, 62);
            doc.setFontSize(9);
            doc.setFont('helvetica', 'normal');
            doc.text(`Periode: ${monthDisplay(selectedMonth)} | Hari Efektif Terabsen: ${totalEffectiveDays} Hari`, 40, 78);
            doc.text(`Total Murid: ${studentArr.length} | Hadir: ${totalH} | Sakit: ${totalS} | Izin: ${totalI} | Alpa: ${totalA} | Rata-rata: ${classAvgPct}%`, 40, 92);
            const headers = [['No', 'NIS', 'Nama Siswa', 'H', 'S', 'I', 'A', '% Hadir']];
            const pdfRows = studentStats.map((st, idx) => [idx + 1, st.nis || '-', st.name, st.h, st.sCount, st.iCount, st.a, `${st.pct}%`]);
            pdfRows.push(['', '', 'TOTAL REKAPITULASI', totalH, totalS, totalI, totalA, `${classAvgPct}%`]);
            doc.autoTable({
              head: headers,
              body: pdfRows,
              startY: 105,
              theme: 'grid',
              styles: { fontSize: 8, cellPadding: 3 },
              headStyles: { fillColor: [30, 64, 175], textColor: [255, 255, 255] }
            });
            const finalY = doc.lastAutoTable.finalY + 30;
            doc.setFontSize(9);
            doc.text('Mengetahui,', 40, finalY);
            doc.text('Wali Kelas', 40, finalY + 14);
            doc.text('Waka Kesiswaan', 400, finalY + 14);
            doc.setFont('helvetica', 'bold');
            doc.text(Auth.userData?.name || 'Wali Kelas', 40, finalY + 70);
            doc.text('Ustadz Furqon, SH.', 400, finalY + 70);
            doc.save(`Rekap_Presensi_${String(cls?.name || 'Kelas').replace(/\s+/g, '_')}_${selectedMonth}.pdf`);
          };
        }
      }
      container.querySelectorAll('[data-tab-btn]').forEach((btn) => {
        btn.onclick = () => {
          activeTab = btn.dataset.tabBtn;
          render();
        };
      });
    };
    await render();
  },
async renderTendikDashboard(container) {
Router.setTitle('Beranda Tenaga Kependidikan', 'Selamat datang di Dasbor Digital Tenaga Kependidikan SD Muhammadiyah 1 Sedati.');
const today = new Date();
const dateStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr(today) : today.toISOString().slice(0, 10);
const timeStr = today.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const user = Auth.currentUser || {};
const uid = user.uid;
const [myAtt, directoryData, perfData] = await Promise.all([
DB.getTeacherAttendance(dateStr, uid),
DB._readCollection ? DB._readCollection('personnel/directory', {}) : Promise.resolve({}),
DB._readCollection ? DB._readCollection('tendik/performance', {}) : Promise.resolve({})
]);
const dirList = DB.toArray(directoryData);
const cleanUserName = (user.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const empProfile = dirList.find(d => d.userId === uid || (d.name && d.name.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanUserName)) || {};
const nbm = empProfile.nbm || empProfile.nuptk || user.nbm || user.nuptk || user.nip || '-';
const position = empProfile.position || user.position || 'Tenaga Administrasi Sekolah';
const myPerfList = DB.toArray(perfData).filter(p => p.employeeId === uid || p.userId === uid);
const heroHtml = AppConfig.getDashboardHeroHtml({
user,
empProfile,
attendanceRecord: myAtt,
position,
date: today
});
container.innerHTML = `
${heroHtml}
<section class="card-grid section-spacer">
<div class="card stat-card">
<div class="stat-icon stat-icon--success"><i class="ph ph-map-pin"></i></div>
<div><p class="stat-value">${myAtt ? (myAtt.time_in ? '✓' : '—') : '—'}</p><p class="stat-label text-muted">Presensi Datang</p></div>
</div>
<div class="card stat-card">
<div class="stat-icon stat-icon--primary"><i class="ph ph-clipboard-text"></i></div>
<div><p class="stat-value">${myPerfList.length}</p><p class="stat-label text-muted">Laporan Kinerja</p></div>
</div>
<div class="card stat-card">
<div class="stat-icon stat-icon--warning"><i class="ph ph-folder-star"></i></div>
<div><p class="stat-value">Aktif</p><p class="stat-label text-muted">Status Kepegawaian</p></div>
</div>
</section>
<section class="card section-spacer">
<div class="card-header">
<h3 class="card-title"><i class="ph ph-lightning"></i> Menu Utama Tenaga Kependidikan</h3>
</div>
<div class="card-body">
<div class="quick-nav-grid">
<a href="#/attendance" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-map-pin"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Presensi Kehadiran</div>
<div class="quick-nav-desc">Presensi GPS masuk dan pulang harian</div>
</div>
</a>
<a href="#/tendik/performance" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-clipboard-text"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Laporan Kinerja Tendik</div>
<div class="quick-nav-desc">Catatan tupoksi & capaian tugas bulanan</div>
</div>
</a>
<a href="#/tendik/portfolio" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-folder"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Portofolio & Sertifikasi</div>
<div class="quick-nav-desc">Dokumen SK, sertifikat diklat & ijazah</div>
</div>
</a>
<a href="#/gtk/official-travel" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-airplane-takeoff"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Perjalanan Dinas</div>
<div class="quick-nav-desc">Pengajuan & riwayat tugas dinas luar</div>
</div>
</a>
<a href="#/gtk/salary-slip" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-receipt"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Slip Gaji Pribadi</div>
<div class="quick-nav-desc">Rincian penerimaan gaji bulanan & cutoff 29-28</div>
</div>
</a>
</div>
</div>
</section>
<div id="tendik-bulletin-container" class="section-spacer"></div>
`;
AppConfig.renderBulletinBoard(container.querySelector('#tendik-bulletin-container'), { user });
},
async renderUmmiDashboard(container) {
Router.setTitle('Beranda Guru UMMI', "Selamat datang di Dasbor Pembelajaran Al-Qur'an & Metode Ummi.");
const today = new Date();
const dateStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr(today) : today.toISOString().slice(0, 10);
const timeStr = today.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const uid = Auth.currentUser.uid;
const [ummiClasses, myAtt, directoryData] = await Promise.all([
DB.getUmmiClasses(),
DB.getTeacherAttendance(dateStr, uid),
DB._readCollection ? DB._readCollection('personnel/directory', {}) : Promise.resolve({})
]);
const dirList = DB.toArray(directoryData);
const teacherName = AppConfig.formatUserName(Auth.userData || Auth.currentUser) || 'Ustadz / Ustadzah';
const cleanUserName = (teacherName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const empProfile = dirList.find(d => d.userId === uid || (d.name && d.name.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanUserName)) || {};
const user = Auth.userData || Auth.currentUser || {};
const assigns = Auth.currentAssignments || AppConfig.getRoleAssignments(user);
const classArr = DB.toArray(ummiClasses);
const myClasses = classArr.filter(c => c.teacherId === uid);
const totalEnrolled = myClasses.reduce((sum, c) => sum + Object.keys(c.students || {}).length, 0);
const isKoord = assigns.includes('KOORD_UMMI');
const position = empProfile.position || empProfile.jabatan || user.position || user.jabatan || (isKoord ? 'Koordinator BTQ Ummi' : 'Guru BTQ Ummi');
const heroHtml = AppConfig.getDashboardHeroHtml({
user,
empProfile,
attendanceRecord: myAtt,
name: teacherName,
position,
date: today
});
container.innerHTML = `
${heroHtml}
<section class="card-grid section-spacer">
<div class="card stat-card">
<div class="stat-icon stat-icon--primary"><i class="ph ph-chalkboard-teacher"></i></div>
<div><p class="stat-value">${myClasses.length}</p><p class="stat-label text-muted">Rombel Diampu</p></div>
</div>
<div class="card stat-card">
<div class="stat-icon stat-icon--success"><i class="ph ph-users-three"></i></div>
<div><p class="stat-value">${totalEnrolled}</p><p class="stat-label text-muted">Santri Binaan</p></div>
</div>
<div class="card stat-card">
<div class="stat-icon stat-icon--danger"><i class="ph ph-calendar-check"></i></div>
<div><p class="stat-value">${myAtt ? (myAtt.time_in || 'Hadir') : 'Belum'}</p><p class="stat-label text-muted">Presensi Datang</p></div>
</div>
</section>
<section class="card section-spacer">
<div class="card-header">
<h3 class="card-title"><i class="ph ph-lightning"></i> Menu Utama Pembelajaran UMMI</h3>
</div>
<div class="card-body">
<div class="quick-nav-grid">
<a href="#/attendance" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-map-pin"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Presensi Kehadiran</div>
<div class="quick-nav-desc">Catat presensi harian guru via GPS sekolah</div>
</div>
</a>
<a href="#/guru/schedules" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-calendar"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Jadwal Mengajar Ummi</div>
<div class="quick-nav-desc">Jadwal tatap muka halaqah & beban mengajar</div>
</div>
</a>
<a href="#/guru/ummi/classes" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-chalkboard-teacher"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Rombel Ummi Saya</div>
<div class="quick-nav-desc">Daftar santri & kelompok jilid yang diampu</div>
</div>
</a>
<a href="#/guru/ummi/progress" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-book-open"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Jurnal Harian Jilid</div>
<div class="quick-nav-desc">Pencatatan halaman & capaian jilid harian</div>
</div>
</a>
<a href="#/guru/ummi/rapor" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-exam"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Nilai Rapor BTQ</div>
<div class="quick-nav-desc">Input PH, STS, SAS/SAT &amp; deskripsi rapor per rombel</div>
</div>
</a>
<a href="#/guru/ummi/tahfidz" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-book-bookmark"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Setoran Tahfidz</div>
<div class="quick-nav-desc">Simak hafalan surat juz 30 - 1 santri</div>
</div>
</a>
<a href="#/guru/ummi/tasmi" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-headphones"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Ujian Tasmi'</div>
<div class="quick-nav-desc">Pengujian kelulusan tasmi' & munaqosyah</div>
</div>
</a>
<a href="#/curriculum/syllabus" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-upload-simple"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Perangkat & Modul Ummi</div>
<div class="quick-nav-desc">Unggah perangkat & panduan metode Ummi</div>
</div>
</a>
<a href="#/guru/portfolio" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-folder"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Portofolio Guru Ummi</div>
<div class="quick-nav-desc">Dokumentasi syahadah, sertifikat & lisensi</div>
</div>
</a>
<a href="#/gtk/official-travel" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-airplane-takeoff"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Perjalanan Dinas</div>
<div class="quick-nav-desc">Pengajuan & riwayat tugas dinas guru ummi</div>
</div>
</a>
<a href="#/gtk/salary-slip" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-receipt"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Slip Gaji Pribadi</div>
<div class="quick-nav-desc">Rincian honor & tunjangan bulanan santri binaan</div>
</div>
</a>
<a href="#/personnel/leaves" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-calendar-plus"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Izin &amp; Cuti Guru Ummi</div>
<div class="quick-nav-desc">Pengajuan izin tidak masuk, sakit &amp; hak cuti resmi</div>
</div>
</a>
</div>
</div>
</section>
${isKoord ? `
<section class="card section-spacer">
<div class="card-header">
<h3 class="card-title"><i class="ph ph-crown"></i> Menu Koordinator UMMI</h3>
</div>
<div class="card-body">
<div class="quick-nav-grid">
<a href="#/personnel/leaves" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-calendar-check"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Verifikasi Izin Ummi</div>
<div class="quick-nav-desc">Persetujuan &amp; pengawasan izin guru Ummi</div>
</div>
</a>
<a href="#/guru/ummi/koord/mapping" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-users-three"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Pemetaan Rombel & Guru</div>
<div class="quick-nav-desc">Atur pembagian jilid dan ustadz pengampu</div>
</div>
</a>
<a href="#/guru/ummi/koord/exams" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-check-circle"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Antrean Ujian Jilid</div>
<div class="quick-nav-desc">Verifikasi kelayakan munaqosyah santri</div>
</div>
</a>
<a href="#/guru/ummi/koord/tasmi" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-microphone-stage"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Plotting Guru Tasmi'</div>
<div class="quick-nav-desc">Jadwal dan penugasan penguji tasmi'</div>
</div>
</a>
</div>
</div>
</section>
` : ''}
<div id="ummi-bulletin-container" class="section-spacer"></div>
`;
AppConfig.renderBulletinBoard(container.querySelector('#ummi-bulletin-container'), { user });
},
async renderEkstraDashboard(container) {
Router.setTitle('Beranda Pembina Ekstrakurikuler', 'Selamat datang di Dasbor Digital Ekstrakurikuler.');
const today = new Date();
const dateStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr(today) : today.toISOString().slice(0, 10);
const timeStr = today.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const uid = Auth.currentUser.uid;
const [ekskuls, snapAtt] = await Promise.all([
DB.getExtracurriculars(),
db.ref('ekstra/attendance').once('value')
]);
const eksArr = DB.toArray(ekskuls);
let myEks = eksArr.filter(e => e.teacherId === uid);
if (!myEks.length) {
const assigns = Auth.currentAssignments || AppConfig.getRoleAssignments(Auth.userData || {});
myEks = eksArr.filter(e => {
const cleanId = (e.id || '').replace('EKS_', '');
const simpleName = (e.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
return assigns.some(a => a.includes(cleanId) || a.toLowerCase().includes(simpleName) || (cleanId === 'TS' && a.includes('TS')));
});
}
const user = Auth.userData || Auth.currentUser || {};
const totalEnrolled = myEks.reduce((sum, e) => sum + Object.keys(e.students || {}).length, 0);
const attList = DB.toArray(snapAtt.val() || {}).filter(a => myEks.some(e => e.id === a.ekstraId));
const coachName = user.name || user.displayName || 'Pembina';
const coachPosition = user.position || user.jabatan || (myEks.length === 1 ? `Pembina ${myEks[0].name}` : 'Pembina Ekstrakurikuler');
const heroHtml = AppConfig.getDashboardHeroHtml({
user,
attendanceRecord: null,
name: coachName,
position: coachPosition,
statusTitle: 'Model Presensi',
statusText: 'Berbasis Pertemuan',
statusClass: 'badge-primary',
date: today
});
container.innerHTML = `
${heroHtml}
<section class="card-grid section-spacer">
<div class="card stat-card">
<div class="stat-icon stat-icon--primary"><i class="ph ph-trophy"></i></div>
<div><p class="stat-value">${myEks.length}</p><p class="stat-label text-muted">Ekskul Diampu</p></div>
</div>
<div class="card stat-card">
<div class="stat-icon stat-icon--success"><i class="ph ph-users-three"></i></div>
<div><p class="stat-value">${totalEnrolled}</p><p class="stat-label text-muted">Peserta Resmi Terdaftar</p></div>
</div>
<div class="card stat-card">
<div class="stat-icon stat-icon--danger"><i class="ph ph-calendar-check"></i></div>
<div><p class="stat-value">${attList.length}</p><p class="stat-label text-muted">Pertemuan Terlaksana</p></div>
</div>
</section>
<section class="card section-spacer">
<div class="card-header">
<h3 class="card-title"><i class="ph ph-lightning"></i> Menu Utama Pembina Ekstrakurikuler</h3>
</div>
<div class="card-body">
<div class="quick-nav-grid">
<a href="#/guru/ekstra/attendance" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-users-three"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Presensi Peserta</div>
<div class="quick-nav-desc">Catat absensi & materi latihan per pertemuan</div>
</div>
</a>
<a href="#/guru/ekstra/syllabus" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-clipboard-text"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Program Latihan</div>
<div class="quick-nav-desc">Susun target capaian materi mingguan</div>
</div>
</a>
<a href="#/curriculum/syllabus" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-upload-simple"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Perangkat & Modul Ajar</div>
<div class="quick-nav-desc">Unggah modul ajar, ATP, prota & promes</div>
</div>
</a>
<a href="#/guru/portfolio" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-folder"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Portofolio Pembina</div>
<div class="quick-nav-desc">Dokumentasi karya, sertifikat & lisensi</div>
</div>
</a>
<a href="#/guru/extracurriculars" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-trophy"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Nilai E-Rapor Ekskul</div>
<div class="quick-nav-desc">Penilaian capaian akhir semester untuk rapor</div>
</div>
</a>
<a href="#/guru/ekstra/talents" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-star"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Pemetaan Bakat Siswa</div>
<div class="quick-nav-desc">Pencatatan potensi & prestasi khusus anak binaan</div>
</div>
</a>
<a href="#/gtk/official-travel" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-airplane-takeoff"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Perjalanan Dinas</div>
<div class="quick-nav-desc">Pengajuan surat tugas & pendampingan lomba</div>
</div>
</a>
<a href="#/gtk/salary-slip" class="quick-nav-card">
<div class="quick-nav-icon"><i class="ph ph-receipt"></i></div>
<div class="quick-nav-info">
<div class="quick-nav-title">Slip Gaji Pribadi</div>
<div class="quick-nav-desc">Rincian honor pembina ekskul bulanan</div>
</div>
</a>
</div>
</div>
</section>
<div class="card panel-callout">
<h3 class="card-title info-banner"><i class="ph ph-info"></i> Ketentuan Presensi & Data Peserta</h3>
<p class="text-muted soft-note">Daftar peserta ekstrakurikuler dikelola secara terpusat oleh Waka Kesiswaan. Pembina cukup melakukan absensi per pertemuan saat kegiatan ekskul berlangsung.</p>
</div>
<div id="ekstra-bulletin-container" class="section-spacer"></div>
`;
AppConfig.renderBulletinBoard(container.querySelector('#ekstra-bulletin-container'), { user });
},
async renderEkstraAttendance(container) {
Router.setTitle('Presensi Pertemuan Ekskul', 'Pencatatan kehadiran peserta dan jurnal materi per pertemuan ekstrakurikuler.');
const [ekskuls, users, classes, allStudents, snapAtt, externalPayees] = await Promise.all([
DB.getExtracurriculars(),
DB.getAllUsers(),
DB.getClasses(),
DB.getAllStudents(),
db.ref('ekstra/attendance').once('value'),
DB.getExternalPayees ? DB.getExternalPayees().catch(() => ({})) : Promise.resolve({})
]);
const pembinaCandidates = AppConfig.getEkstraPembinaCandidates(users, externalPayees);
const eksArr = DB.toArray(ekskuls).sort((a, b) => (a.order || 0) - (b.order || 0));
const uid = Auth.currentUser.uid;
const isSpecialRole = Auth.currentUser.role === AppConfig.ROLES.ADMIN || Auth.currentUser.role === AppConfig.ROLES.STUDENT_AFFAIRS || Auth.currentUser.role === AppConfig.ROLES.KEPSEK;
let coachEkskuls = eksArr.filter(e => e.teacherId === uid);
if (!coachEkskuls.length && isSpecialRole) coachEkskuls = eksArr;
if (!coachEkskuls.length) {
const userAssignments = AppConfig.getRoleAssignments(Auth.currentUser);
const matched = eksArr.filter(e => {
const cleanId = (e.id || '').replace('EKS_', '');
const simpleName = (e.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
return userAssignments.some(a => a.includes(cleanId) || a.toLowerCase().includes(simpleName) || (cleanId === 'TS' && a.includes('TS')));
});
if (matched.length) coachEkskuls = matched;
}
if (!coachEkskuls.length) {
container.innerHTML = `<div class="card"><p class="text-muted">Anda belum terdaftar sebagai pembina ekstrakurikuler. Hubungi Waka Kesiswaan untuk penugasan pembina.</p></div>`;
return;
}
let activeEksId = coachEkskuls[0].id;
const attObj = snapAtt.val() || {};
const attList = Object.entries(attObj).map(([id, val]) => ({ id, ...val }));
const studentMap = DB.toArray(allStudents).reduce((acc, s) => { acc[s.id] = s; return acc; }, {});
const classMap = DB.toArray(classes).reduce((acc, c) => { acc[c.id] = c.name; return acc; }, {});
const renderContent = (selectedEksId) => {
activeEksId = selectedEksId;
const currentEks = eksArr.find(x => x.id === activeEksId) || coachEkskuls[0];
const enrolledIds = Object.keys(currentEks.students || {});
const enrolledStudents = enrolledIds.map(id => studentMap[id]).filter(s => AppConfig.isActiveStudent(s)).sort((a, b) => a.name.localeCompare(b.name));
const history = attList.filter(a => a.ekstraId === activeEksId).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
const eksOptions = coachEkskuls.map(e => `<option value="${e.id}" ${e.id === activeEksId ? 'selected' : ''}>${AppConfig.escapeHtml(e.name)}</option>`).join('');
const rows = history.length ? history.map((item, idx) => {
const pres = item.presentCount ?? (item.records ? Object.values(item.records).filter(r => r === 'Hadir' || r.status === 'Hadir').length : 0);
const tot = item.totalCount ?? (item.records ? Object.keys(item.records).length : enrolledStudents.length);
const pct = tot > 0 ? Math.round((pres / tot) * 100) : 0;
return `
<tr>
<td>${idx + 1}</td>
<td><strong>${item.date || '-'}</strong></td>
<td>${AppConfig.escapeHtml(item.note || 'Latihan Rutin')}</td>
<td><span class="badge badge-success">${pres} / ${tot} Hadir (${pct}%)</span></td>
<td>${AppConfig.escapeHtml(item.teacherName || '-')}${item.companionName ? `<br><small class="text-muted">Pendamping: ${AppConfig.escapeHtml(item.companionName)}</small>` : ''}${item.isSubstitute ? `<br><span class="badge badge-warning">Pengganti${item.replacesName ? `: ${AppConfig.escapeHtml(item.replacesName)}` : ''}</span>` : ''}</td>
<td class="action-cell">
<button class="btn btn-outline btn-sm" data-view-att="${item.id}" title="Lihat Rekap"><i class="ph ph-eye"></i></button>
<button class="btn btn-danger btn-sm" data-del-att="${item.id}" title="Hapus"><i class="ph ph-trash"></i></button>
</td>
</tr>
`}).join('') : '<tr><td colspan="6" class="text-center text-muted">Belum ada riwayat presensi pertemuan.</td></tr>';
container.innerHTML = `
<div class="card" style="margin-bottom:16px;">
<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
<div style="display:flex;align-items:center;gap:10px;flex:1;min-width:200px;">
<label style="font-weight:600;margin:0;">Ekstrakurikuler:</label>
<select id="sel-active-ekskul" style="min-width:200px;">${eksOptions}</select>
</div>
<button class="btn btn-primary" id="btn-add-session"><i class="ph ph-plus"></i> Tambah Presensi Pertemuan</button>
</div>
</div>
<section class="card-grid" style="margin-bottom:16px;">
<div class="card stat-card">
<div class="stat-icon stat-icon--primary"><i class="ph ph-users-three"></i></div>
<div><p class="stat-value">${enrolledStudents.length}</p><p class="stat-label text-muted">Peserta Resmi Terdaftar</p></div>
</div>
<div class="card stat-card">
<div class="stat-icon stat-icon--success"><i class="ph ph-calendar-check"></i></div>
<div><p class="stat-value">${history.length}</p><p class="stat-label text-muted">Pertemuan Terlaksana</p></div>
</div>
<div class="card stat-card">
<div class="stat-icon stat-icon--warning"><i class="ph ph-clock"></i></div>
<div><p class="stat-value">${currentEks.schedule || '1-2x / Pekan'}</p><p class="stat-label text-muted">Jadwal Pertemuan</p></div>
</div>
</section>
<div class="card">
<div class="card-header"><h3 class="card-title">Riwayat Pertemuan & Presensi</h3></div>
<div class="table-responsive">
<table class="table">
<thead><tr><th style="width:50px">No</th><th style="width:120px">Tanggal</th><th>Catatan Materi Pertemuan</th><th style="width:180px">Kehadiran</th><th>Pembina</th><th style="width:90px">Aksi</th></tr></thead>
<tbody>${rows}</tbody>
</table>
</div>
</div>
${GuruPages._ekstraAttendanceModal(currentEks, enrolledStudents, classMap, pembinaCandidates)}
${GuruPages._ekstraAttendanceDetailModal()}
`;
document.getElementById('sel-active-ekskul').onchange = (e) => renderContent(e.target.value);
document.getElementById('btn-add-session').onclick = () => GuruPages._openEkstraAttendanceModal(currentEks, enrolledStudents, classMap, container, () => renderContent(activeEksId), pembinaCandidates);
container.querySelectorAll('[data-view-att]').forEach(btn => {
btn.onclick = () => {
const item = history.find(h => h.id === btn.dataset.viewAtt);
if (item) GuruPages._openEkstraAttendanceDetailModal(item, studentMap, classMap);
};
});
container.querySelectorAll('[data-del-att]').forEach(btn => {
btn.onclick = async () => {
if (!confirm('Hapus data presensi pertemuan ini?')) return;
await db.ref(`ekstra/attendance/${btn.dataset.delAtt}`).remove();
delete attObj[btn.dataset.delAtt];
renderContent(activeEksId);
};
});
};
renderContent(activeEksId);
},
_ekstraAttendanceModal(currentEks, enrolledStudents, classMap, pembinaCandidates = []) {
const today = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10);
const currentUid = Auth.currentUser?.uid || '';
const coachOptions = pembinaCandidates.map((p) => `<option value="${AppConfig.escapeHtml(p.id)}" ${(p.id === currentUid || (!currentUid && p.id === currentEks.teacherId)) ? 'selected' : ''}>${AppConfig.escapeHtml(p.name)}</option>`).join('');
const compOptions = pembinaCandidates.map((p) => `<option value="${AppConfig.escapeHtml(p.id)}">${AppConfig.escapeHtml(p.name)}</option>`).join('');
const stuCards = enrolledStudents.length ? enrolledStudents.map(s => {
const className = classMap[s.classId] || s.classId || '-';
const idLabel = AppConfig.formatStudentIdentity(s);
return `
<div class="eks-att-card" data-stu-card="${s.id}">
<div class="eks-att-info">
<p class="eks-att-name">${AppConfig.escapeHtml(s.name)}</p>
<p class="eks-att-meta">${AppConfig.escapeHtml(className)} · ${idLabel}</p>
<div class="eks-att-leave-slot" data-leave-slot="${s.id}"></div>
</div>
<div class="att-toggle-group" data-stu="${s.id}">
<button type="button" class="att-btn active-h" data-val="H">H</button>
<button type="button" class="att-btn" data-val="I">I</button>
<button type="button" class="att-btn" data-val="S">S</button>
<button type="button" class="att-btn" data-val="A">A</button>
</div>
</div>
`;
}).join('') : '<div class="alert alert-warning"><p style="margin:0;">Belum ada murid yang didaftarkan pada ekstrakurikuler ini oleh Kesiswaan/Admin.</p></div>';
return `
<div class="modal-overlay" id="modal-add-ekstra-att">
<div class="modal modal-lg">
<div class="modal-header">
<div>
<h3 class="modal-title">Tambah Presensi Pertemuan</h3>
<p class="text-muted class-teaching-note">${AppConfig.escapeHtml(currentEks.name)} · Daftar Peserta Resmi</p>
</div>
<button class="btn-icon" data-close-modal="modal-add-ekstra-att"><i class="ph ph-x"></i></button>
</div>
<form id="form-save-ekstra-att">
<div class="modal-body">
<div style="display:flex;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
<div class="form-group" style="flex:1;min-width:180px;margin-bottom:0;">
<label>Tanggal Pertemuan</label>
<input type="date" id="input-att-date" required value="${today}">
</div>
<div class="form-group" style="flex:2;min-width:240px;margin-bottom:0;">
<label>Materi / Catatan Latihan</label>
<input type="text" id="input-att-note" required placeholder="Contoh: Pengenalan teknik dasar, fisik, atau materi pertemuan...">
</div>
</div>
<div class="pay-modal-grid">
<div class="form-group">
<label>Pembina / Pengganti yang Hadir</label>
<select id="input-att-coach">${coachOptions}</select>
</div>
<div class="form-group">
<label>Pendamping Hadir (Opsional)</label>
<select id="input-att-companion"><option value="">-- Tidak Ada Pendamping --</option>${compOptions}</select>
</div>
</div>
<div class="pay-check-row">
<label class="pay-check-label"><input type="checkbox" id="input-att-is-sub"> Sebagai Pengganti Pembina yang Berhalangan</label>
<input type="text" id="input-att-replaces" class="pay-inline-text" placeholder="Mengganti siapa (mis. Bu Isna)" hidden>
</div>
<div class="eks-att-summary-bar">
<span id="summary-att-counts">Hadir: ${enrolledStudents.length} | Izin: 0 | Sakit: 0 | Alpa: 0</span>
<button type="button" class="btn btn-outline btn-sm" id="btn-att-all-hadir" style="margin-left:auto;"><i class="ph ph-check-circle"></i> Semua Hadir</button>
</div>
<div style="max-height:380px;overflow-y:auto;padding-right:4px;">
${stuCards}
</div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-add-ekstra-att">Batal</button>
<button type="submit" class="btn btn-primary" id="btn-submit-ekstra-att" ${enrolledStudents.length ? '' : 'disabled'}><i class="ph ph-floppy-disk"></i> Simpan Presensi</button>
</div>
</form>
</div>
</div>`;
},
async _openEkstraAttendanceModal(currentEks, enrolledStudents, classMap, container, onSaved, pembinaCandidates = []) {
const modal = document.getElementById('modal-add-ekstra-att');
if (!modal) return;
const subCheck = document.getElementById('input-att-is-sub');
const replacesInput = document.getElementById('input-att-replaces');
if (subCheck && replacesInput) {
subCheck.onchange = () => { replacesInput.hidden = !subCheck.checked; };
}
const setGroupActive = (group, val) => {
group.querySelectorAll('.att-btn').forEach(b => b.classList.remove('active-h', 'active-s', 'active-i', 'active-a'));
const targetBtn = group.querySelector(`.att-btn[data-val="${val}"]`) || group.querySelector('.att-btn[data-val="H"]');
if (targetBtn) targetBtn.classList.add(`active-${(targetBtn.dataset.val || 'H').toLowerCase()}`);
};
const updateSummary = () => {
let h = 0, i = 0, s = 0, a = 0;
modal.querySelectorAll('.att-toggle-group').forEach(group => {
const activeBtn = group.querySelector('.att-btn[class*="active-"]');
const val = activeBtn ? activeBtn.dataset.val : 'H';
if (val === 'H') h++;
else if (val === 'I') i++;
else if (val === 'S') s++;
else if (val === 'A') a++;
});
const el = document.getElementById('summary-att-counts');
if (el) el.innerText = `Hadir: ${h} | Izin: ${i} | Sakit: ${s} | Alpa: ${a}`;
};
const stuIds = enrolledStudents.map(s => s.id);
const syncLeaveNotices = async (dateStr, resetManual = false) => {
if (!dateStr || !DB.getStudentAbsenceContextByDate) return;
const absenceMap = await DB.getStudentAbsenceContextByDate(dateStr, stuIds).catch(() => ({}));
modal.querySelectorAll('.eks-att-card').forEach(card => {
const sid = card.dataset.stuCard;
const slot = card.querySelector('[data-leave-slot]');
const group = card.querySelector('.att-toggle-group');
const ctx = absenceMap[sid];
if (slot) {
slot.innerHTML = ctx ? `${AppConfig.formatStudentAbsenceBadgeHtml(ctx)}${ctx.reason ? `<span class="text-muted text-xs">${AppConfig.escapeHtml(ctx.reason)}</span>` : ''}` : '';
}
if (group && (resetManual || !group.dataset.manual)) {
if (resetManual) delete group.dataset.manual;
const defaultVal = (ctx && ctx.isAbsent && ['S', 'I', 'A'].includes(ctx.code)) ? ctx.code : 'H';
setGroupActive(group, defaultVal);
}
});
updateSummary();
};
modal.querySelectorAll('.att-toggle-group').forEach(group => {
delete group.dataset.manual;
group.onclick = (ev) => {
if (ev.target.classList.contains('att-btn')) {
group.dataset.manual = 'true';
setGroupActive(group, ev.target.dataset.val);
updateSummary();
}
};
});
const dateInput = document.getElementById('input-att-date');
if (dateInput) {
dateInput.onchange = () => syncLeaveNotices(dateInput.value, true);
}
const btnAll = document.getElementById('btn-att-all-hadir');
if (btnAll) {
btnAll.onclick = () => {
modal.querySelectorAll('.att-toggle-group').forEach(group => {
group.dataset.manual = 'true';
setGroupActive(group, 'H');
});
updateSummary();
};
}
const form = document.getElementById('form-save-ekstra-att');
form.onsubmit = async (e) => {
e.preventDefault();
const btn = document.getElementById('btn-submit-ekstra-att');
btn.disabled = true;
btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
const dateVal = document.getElementById('input-att-date').value;
const noteVal = document.getElementById('input-att-note').value.trim();
const records = {};
let presentCount = 0;
modal.querySelectorAll('.att-toggle-group').forEach(group => {
const sid = group.dataset.stu;
const student = enrolledStudents.find(x => x.id === sid);
const activeBtn = group.querySelector('.att-btn[class*="active-"]');
const statusVal = activeBtn ? activeBtn.dataset.val : 'H';
const statusLabel = statusVal === 'H' ? 'Hadir' : (statusVal === 'I' ? 'Izin' : (statusVal === 'S' ? 'Sakit' : 'Alpa'));
if (statusLabel === 'Hadir') presentCount++;
records[sid] = {
status: statusLabel,
name: student ? student.name : sid,
class: student ? (classMap[student.classId] || student.classId || '-') : '-'
};
});
const coachSel = document.getElementById('input-att-coach');
const compSel = document.getElementById('input-att-companion');
const isSub = Boolean(document.getElementById('input-att-is-sub')?.checked);
const replacesName = isSub ? (document.getElementById('input-att-replaces')?.value.trim() || '') : '';
const selectedCoachId = coachSel?.value || Auth.currentUser.uid;
const selectedCoachObj = pembinaCandidates.find((p) => p.id === selectedCoachId);
const selectedCompId = compSel?.value || '';
const selectedCompObj = selectedCompId ? pembinaCandidates.find((p) => p.id === selectedCompId) : null;
const newRef = db.ref('ekstra/attendance').push();
await newRef.set({
date: dateVal,
ekstraId: currentEks.id,
ekstraName: currentEks.name,
teacherId: selectedCoachId,
teacherName: selectedCoachObj?.name || Auth.currentUser.name || Auth.currentUser.displayName || 'Pembina',
companionId: selectedCompId,
companionName: selectedCompObj?.name || '',
isSubstitute: isSub,
replacesName: replacesName,
recordedByUid: Auth.currentUser.uid,
note: noteVal,
records: records,
presentCount: presentCount,
totalCount: enrolledStudents.length,
createdAt: firebase.database.ServerValue.TIMESTAMP
});
btn.disabled = false;
btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Presensi';
App.closeModal('modal-add-ekstra-att');
if (onSaved) onSaved();
};
updateSummary();
modal.classList.add('active');
await syncLeaveNotices(dateInput ? dateInput.value : '', true);
},
_ekstraAttendanceDetailModal() {
return `
<div class="modal-overlay" id="modal-eks-att-detail">
<div class="modal modal-lg">
<div class="modal-header">
<div>
<h3 class="modal-title" id="det-att-title">Detail Presensi Pertemuan</h3>
<p class="text-muted class-teaching-note" id="det-att-sub"></p>
</div>
<button class="btn-icon" data-close-modal="modal-eks-att-detail"><i class="ph ph-x"></i></button>
</div>
<div class="modal-body">
<div style="background:#f8fafc;padding:12px;border-radius:8px;border:1px solid var(--border-color);margin-bottom:14px;">
<p style="margin:0 0 4px 0;"><strong>Catatan / Materi:</strong> <span id="det-att-note"></span></p>
<p style="margin:0;"><strong>Kehadiran:</strong> <span id="det-att-summary"></span></p>
</div>
<div style="max-height:360px;overflow-y:auto;">
<table class="eks-detail-table">
<thead><tr><th style="width:50px">No</th><th>Nama Murid</th><th>Kelas</th><th style="width:110px">Status</th></tr></thead>
<tbody id="det-att-tbody"></tbody>
</table>
</div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-primary" data-close-modal="modal-eks-att-detail">Tutup</button>
</div>
</div>
</div>`;
},
_openEkstraAttendanceDetailModal(item, studentMap, classMap) {
document.getElementById('det-att-title').innerText = `Presensi: ${item.ekstraName || 'Ekstrakurikuler'}`;
document.getElementById('det-att-sub').innerText = `Tanggal: ${item.date || '-'} · Pembina: ${item.teacherName || '-'}`;
document.getElementById('det-att-note').innerText = item.note || 'Latihan Rutin';
const recs = item.records || {};
const recEntries = Object.entries(recs);
let h = 0, i = 0, s = 0, a = 0;
const rows = recEntries.map(([sid, rec], idx) => {
const status = typeof rec === 'string' ? rec : (rec.status || 'Hadir');
if (status === 'Hadir') h++;
else if (status === 'Izin') i++;
else if (status === 'Sakit') s++;
else a++;
const stu = studentMap[sid] || {};
const name = rec.name || stu.name || sid;
const cName = rec.class || classMap[stu.classId] || stu.classId || '-';
const badgeCls = status === 'Hadir' ? 'badge-success' : (status === 'Izin' ? 'badge-warning' : (status === 'Sakit' ? 'badge-primary' : 'badge-danger'));
return `
<tr>
<td>${idx + 1}</td>
<td><strong>${AppConfig.escapeHtml(name)}</strong></td>
<td>${AppConfig.escapeHtml(cName)}</td>
<td><span class="badge ${badgeCls}">${status}</span></td>
</tr>
`;
}).join('');
document.getElementById('det-att-summary').innerText = `Hadir: ${h} | Izin: ${i} | Sakit: ${s} | Alpa: ${a} (Total ${recEntries.length} Murid)`;
document.getElementById('det-att-tbody').innerHTML = rows || '<tr><td colspan="4" class="text-center text-muted">Tidak ada rincian data.</td></tr>';
document.getElementById('modal-eks-att-detail').classList.add('active');
},
async renderEkstraGrades(container) {
Router.setTitle('Nilai E-Rapor Ekstrakurikuler', 'Input nilai akhir dan deskripsi capaian ekstrakurikuler peserta binaan.');
const uid = Auth.currentUser.uid;
const [ekskuls, allStudents, settings] = await Promise.all([
DB.getExtracurriculars(),
DB.getAllStudents(),
DB.getSettings()
]);
const eksArr = DB.toArray(ekskuls);
let myEks = eksArr.filter(e => e.teacherId === uid);
if (!myEks.length) {
const assigns = AppConfig.getRoleAssignments(Auth.currentUser);
myEks = eksArr.filter(e => {
const cleanId = (e.id || '').replace('EKS_', '');
const simpleName = (e.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
return assigns.some(a => a.includes(cleanId) || a.toLowerCase().includes(simpleName) || (cleanId === 'TS' && a.includes('TS')));
});
}
if (!myEks.length) {
container.innerHTML = `<div class="card"><p class="text-muted">Anda belum memiliki ekstrakurikuler binaan untuk dinilai.</p></div>`;
return;
}
const year = settings.currentAcademicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
let currentSem = AppConfig.normalizeSemesterCode ? AppConfig.normalizeSemesterCode(settings.currentSemester || '1') : String(settings.currentSemester || '1');
const isAdminOrCurrEks = DB._currentUserIsAdmin() || Auth.hasRole(AppConfig.ROLES.CURRICULUM) || Auth.hasUnit('WAKA_KURIKULUM') || Auth.hasUnit('STAF_KURIKULUM');
let activeEks = myEks[0];
const studentMap = DB.toArray(allStudents).reduce((acc, s) => { acc[s.id] = s; return acc; }, {});
let viewContainer = container.querySelector('#ekskul-grades-view');
if (!viewContainer) {
const guideBanner = container.querySelector('#feature-guide-banner');
container.innerHTML = '';
if (guideBanner) {
container.appendChild(guideBanner);
}
viewContainer = document.createElement('div');
viewContainer.id = 'ekskul-grades-view';
container.appendChild(viewContainer);
}
const renderGradeForm = async (selectedId, selectedSem = currentSem) => {
currentSem = AppConfig.normalizeSemesterCode ? AppConfig.normalizeSemesterCode(selectedSem) : String(selectedSem || '1');
activeEks = myEks.find(e => e.id === selectedId) || myEks[0];
const enrolledIds = Object.keys(activeEks.students || {});
const enrolledStudents = enrolledIds.map(id => studentMap[id]).filter(s => AppConfig.isActiveStudent(s)).sort((a, b) => a.name.localeCompare(b.name));
const eksOpts = myEks.map(e => `<option value="${e.id}" ${e.id === activeEks.id ? 'selected' : ''}>${AppConfig.escapeHtml(e.name)}</option>`).join('');
const semOpts = `<option value="1" ${currentSem === '1' ? 'selected' : ''}>Semester 1 (Ganjil)</option><option value="2" ${currentSem === '2' ? 'selected' : ''}>Semester 2 (Genap)</option>`;
if (!enrolledStudents.length) {
viewContainer.innerHTML = `
<div class="card eks-filter-card">
<div class="eks-filter-row">
<div class="eks-filter-select-wrap">
<label class="eks-filter-label">Ekstrakurikuler:</label>
<select id="sel-grade-eks">${eksOpts}</select>
<select id="sel-grade-eks-sem">${semOpts}</select>
</div>
</div>
</div>
<div class="card"><p class="text-muted">Belum ada murid yang didaftarkan pada ekstrakurikuler ini oleh Kesiswaan/Admin.</p></div>
`;
document.getElementById('sel-grade-eks').onchange = (e) => renderGradeForm(e.target.value, currentSem);
document.getElementById('sel-grade-eks-sem').onchange = (e) => renderGradeForm(activeEks.id, e.target.value);
if (typeof FeatureGuides !== 'undefined') {
FeatureGuides.attach(container, '#/guru/extracurriculars');
}
return;
}
viewContainer.innerHTML = `<div class="loader" style="margin:40px auto;"></div>`;
const gradesData = {};
const classFinalizationMap = {};
const classIds = [...new Set(enrolledStudents.map(s => s.classId).filter(Boolean))];
await Promise.all([
...enrolledStudents.map(async (s) => {
const dt = await DB.getStudentExtracurriculars(year, currentSem, s.id);
gradesData[s.id] = dt[activeEks.id] || { score: '', description: '' };
}),
...classIds.map(async (cid) => {
classFinalizationMap[cid] = await DB.getRaporFinalization(year, currentSem, cid).catch(() => null);
})
]);
const rows = enrolledStudents.map((s, idx) => {
const g = gradesData[s.id] || { score: '', description: '' };
const isStuLocked = Boolean(s.classId && classFinalizationMap[s.classId]?.finalized) && !isAdminOrCurrEks;
const curScore = g.score || '';
const curShort = g.shortDescription || AppConfig.extractEkstraShortDesc(g.description || g.desc || '');
const previewTxt = AppConfig.formatEkstraDescription(curScore, curShort, activeEks.name);
return `
<div class="card eks-grade-card ${isStuLocked ? 'btq-rapor-card-locked' : ''}" data-sid="${s.id}" data-locked="${isStuLocked ? '1' : '0'}">
<h4 class="eks-grade-student-title">${idx + 1}. ${AppConfig.escapeHtml(s.name)} ${isStuLocked ? '<span class="badge badge-warning"><i class="ph ph-lock"></i> Rapor Kelas Difinalisasi</span>' : ''}</h4>
<div class="eks-grade-inputs-row">
<div class="form-group eks-grade-score-group">
<label>Predikat (A/B/C/D)</label>
<select class="eks-input-score" data-sid="${s.id}" data-locked="${isStuLocked ? '1' : '0'}" ${isStuLocked ? 'disabled' : ''}>${GuruPages._renderEkstraGradeOptions(curScore)}</select>
</div>
<div class="form-group eks-grade-desc-group">
<label>Keterangan Singkat (Materi / Kompetensi)</label>
<input type="text" class="eks-input-desc" data-sid="${s.id}" data-locked="${isStuLocked ? '1' : '0'}" value="${AppConfig.escapeHtml(curShort)}" placeholder="Contoh: memperagakan jurus tunggal IPSI" ${isStuLocked ? 'disabled' : ''}>
</div>
</div>
<div class="eks-desc-preview">
<span class="eks-desc-preview-label"><i class="ph ph-sparkle"></i> Kalimat Deskripsi Rapor (Otomatis):</span>
<span class="eks-desc-preview-text ${previewTxt ? '' : 'eks-desc-preview-text--empty'}">${AppConfig.escapeHtml(previewTxt || 'Pilih predikat A/B/C/D dan isi keterangan singkat untuk menghasilkan kalimat rapor otomatis.')}</span>
</div>
</div>
`;
}).join('');
viewContainer.innerHTML = `
<div class="card eks-filter-card">
<div class="eks-filter-row">
<div class="eks-filter-select-wrap">
<label class="eks-filter-label">Ekstrakurikuler:</label>
<select id="sel-grade-eks">${eksOpts}</select>
<select id="sel-grade-eks-sem">${semOpts}</select>
</div>
<span class="badge badge-primary">Tahun Ajaran ${AppConfig.escapeHtml(year)} (Sem. ${currentSem})</span>
</div>
</div>
<div class="card eks-batch-card">
<h4 class="eks-batch-title"><i class="ph ph-magic-wand"></i> Isi Cepat Keterangan Singkat (Otomatis Kalimat Rapor)</h4>
<p class="eks-batch-hint">Cukup tuliskan inti materi/kompetensi (misal: <em>memperagakan jurus tunggal IPSI</em>). Sistem otomatis melengkapi sesuai nilai A/B/C/D (contoh nilai A: <em>"Ananda Sangat Baik dalam memperagakan jurus tunggal IPSI."</em>).</p>
<div class="eks-batch-row">
<input type="text" id="batch-eks-short-desc" class="form-input" placeholder="Misal: memperagakan jurus tunggal IPSI">
<button type="button" id="btn-apply-batch-eks-desc" class="btn btn-outline"><i class="ph ph-check-square-offset"></i> Terapkan ke Semua Peserta</button>
</div>
</div>
<form id="form-save-all-grades">
${rows}
<div class="eks-save-sticky">
<button type="submit" class="btn btn-primary eks-save-btn"><i class="ph ph-floppy-disk"></i> Simpan Semua Nilai E-Rapor Ekskul</button>
</div>
</form>
`;
document.getElementById('sel-grade-eks').onchange = (e) => renderGradeForm(e.target.value, currentSem);
document.getElementById('sel-grade-eks-sem').onchange = (e) => renderGradeForm(activeEks.id, e.target.value);
GuruPages._bindEkstraCardAutoDesc(viewContainer, {
cardSel: '.eks-grade-card',
scoreSel: '.eks-input-score',
shortSel: '.eks-input-desc',
previewSel: '.eks-desc-preview-text',
getEksName: activeEks.name
});
const btnApplyBatch = document.getElementById('btn-apply-batch-eks-desc');
if (btnApplyBatch) {
btnApplyBatch.onclick = () => {
const batchVal = (document.getElementById('batch-eks-short-desc')?.value || '').trim();
if (!batchVal) {
alert('Tuliskan keterangan singkat materi terlebih dahulu.');
document.getElementById('batch-eks-short-desc')?.focus();
return;
}
const inputs = Array.from(viewContainer.querySelectorAll('.eks-input-desc')).filter(inp => inp.dataset.locked !== '1');
const hasFilled = inputs.some((inp) => inp.value.trim() !== '' && inp.value.trim() !== batchVal);
const overwriteAll = hasFilled ? confirm('Beberapa siswa sudah memiliki keterangan. Klik OK untuk mengganti semua, atau Cancel untuk hanya mengisi yang masih kosong.') : true;
inputs.forEach((inp) => {
if (overwriteAll || !inp.value.trim()) {
inp.value = batchVal;
inp.dispatchEvent(new Event('input', { bubbles: true }));
}
});
};
}
document.getElementById('form-save-all-grades').onsubmit = async (ev) => {
ev.preventDefault();
const btn = ev.target.querySelector('button[type="submit"]');
btn.disabled = true;
btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan Nilai...';
try {
const scores = viewContainer.querySelectorAll('.eks-input-score');
const descs = viewContainer.querySelectorAll('.eks-input-desc');
const tasks = [];
for (let i = 0; i < scores.length; i++) {
if (scores[i].dataset.locked === '1') continue;
const sid = scores[i].dataset.sid;
const score = scores[i].value;
const shortDescription = descs[i].value.trim();
if (shortDescription && !score) {
alert('Pilih predikat (A/B/C/D) untuk siswa yang sudah diisi keterangannya.');
scores[i].focus();
btn.disabled = false;
btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Semua Nilai E-Rapor Ekskul';
return;
}
const description = AppConfig.formatEkstraDescription(score, shortDescription, activeEks.name);
if (score) {
tasks.push(DB.saveStudentExtracurricular(year, currentSem, sid, activeEks.id, { score, shortDescription, description, updatedBy: uid }));
} else {
tasks.push(DB.deleteStudentExtracurricular(year, currentSem, sid, activeEks.id));
}
}
await Promise.all(tasks);
btn.innerHTML = '<i class="ph ph-check"></i> Tersimpan Berhasil!';
setTimeout(() => {
btn.disabled = false;
btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Semua Nilai E-Rapor Ekskul';
}, 2000);
} catch (err) {
btn.disabled = false;
btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Semua Nilai E-Rapor Ekskul';
alert('Gagal menyimpan nilai ekstrakurikuler: ' + (err.message || 'Terjadi kesalahan.'));
}
};
if (typeof FeatureGuides !== 'undefined') {
FeatureGuides.attach(container, '#/guru/extracurriculars');
}
};
await renderGradeForm(activeEks.id, currentSem);
if (typeof FeatureGuides !== 'undefined') {
FeatureGuides.attach(container, '#/guru/extracurriculars');
}
}
,
async renderSalarySlip(container, reqPeriodKey = '') {
Router.setTitle('Slip Gaji Pribadi', 'Rincian gaji dan rekap tunjangan bulanan resmi GTK.');
const user = Auth.userData || Auth.currentUser || {};
const uid = (Auth.currentUser && Auth.currentUser.uid) || user.uid;
const today = new Date();
const [directoryData, salariesData, settings, payrollConfig, payrollProfiles, ekstraAssignments] = await Promise.all([
DB._readCollection ? DB._readCollection('personnel/directory', {}) : Promise.resolve({}),
DB._readCollection ? DB._readCollection('finance/salaries', {}) : Promise.resolve({}),
DB.getSettings(),
DB.getPayrollConfig ? DB.getPayrollConfig().catch(() => ({})) : Promise.resolve({}),
DB.getPayrollProfiles ? DB.getPayrollProfiles().catch(() => ({})) : Promise.resolve({}),
DB.getEkstraAssignments ? DB.getEkstraAssignments().catch(() => ({})) : Promise.resolve({})
]);
const cutoff = reqPeriodKey && AppConfig.getPayrollCutoffRangeFromPeriodKey
? AppConfig.getPayrollCutoffRangeFromPeriodKey(reqPeriodKey, settings?.attendanceRules)
: AppConfig.getPayrollCutoffRange(today, settings?.attendanceRules);
const [rangeAttData, ekstraAttRange] = await Promise.all([
DB.getTeacherAttendanceRange(cutoff.startStr, cutoff.endStr),
DB.getEkstraAttendanceRange ? DB.getEkstraAttendanceRange(cutoff.startStr, cutoff.endStr).catch(() => ({})) : Promise.resolve({})
]);
const dirList = DB.toArray(directoryData);
const cleanUserName = (user.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const empProfile = dirList.find(d => d.userId === uid || (d.name && d.name.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanUserName)) || {};
const empId = empProfile.id || AppConfig.getGtkEmpId(uid);
const payrollProfile = payrollProfiles[empId] || payrollProfiles[uid] || {};
const salaryList = DB.toArray(salariesData);
const matchedSalary = salaryList.find(s => (s.empId === empId || s.employeeId === uid || (empProfile.id && s.employeeId === empProfile.id)) && (!s.month || s.periodKey === cutoff.periodKey || s.month === cutoff.periodKey || s.month === cutoff.startStr.slice(0, 7))) || null;
const slipAtt = AppConfig.summarizePayrollAttendanceRange({
startStr: cutoff.startStr,
endStr: cutoff.endStr,
attendanceRules: settings.attendanceRules,
rangeAttData,
user,
userId: uid
});
const ekstraSummary = { ekstraTotal: 0, tahfidzTotal: 0 };
const attList = DB.toArray(ekstraAttRange);
const cfgNorm = AppConfig.normalizePayrollConfig ? AppConfig.normalizePayrollConfig(payrollConfig || {}) : { rates: {} };
const usedSubIds = new Set();
DB.toArray(ekstraAssignments).forEach((asg) => {
if (!asg || asg.active === false) return;
const isMine = asg.personId === uid || asg.personId === empId;
if (!isMine) return;
let sess = 0;
let subHonor = 0;
attList.forEach((a) => {
if (a.isSubstitute) {
if (a.teacherId === uid || a.teacherId === empId) {
usedSubIds.add(a.id);
subHonor += Number(a.substituteFeeRate) > 0 ? Number(a.substituteFeeRate) : Number(cfgNorm.rates?.ekskulCoachRate || 75000);
}
return;
}
const matchEks = !asg.ekstraId || asg.ekstraId === 'TAHFIDZ_CAMP' || a.ekstraId === asg.ekstraId;
if (!matchEks) return;
if (asg.roleType === 'pendamping' ? (a.companionId === uid || a.companionId === empId || a.teacherId === uid) : (a.teacherId === uid || a.teacherId === empId)) sess += 1;
});
const line = AppConfig.calculateEkstraAssignmentLine ? AppConfig.calculateEkstraAssignmentLine({ assignment: asg, config: cfgNorm, sessions: sess > 0 ? sess : Number(asg.defaultSessions || 0), substituteHonor: subHonor }) : { totalAmount: 0 };
if (asg.payrollTargetColumn === 'tahfidz') ekstraSummary.tahfidzTotal += Number(line.totalAmount || 0);
else ekstraSummary.ekstraTotal += Number(line.totalAmount || 0);
});
attList.forEach((a) => {
if (!a.isSubstitute || usedSubIds.has(a.id)) return;
if (a.teacherId === uid || a.teacherId === empId) {
const subRate = Number(a.substituteFeeRate) > 0 ? Number(a.substituteFeeRate) : Number(cfgNorm.rates?.ekskulCoachRate || 75000);
ekstraSummary.ekstraTotal += subRate;
}
});
const slip = AppConfig.resolveSalarySlipData(user, empProfile, matchedSalary, {
totalPresent: slipAtt.totalHadir,
onTimeCount: slipAtt.onTime,
lateCount: slipAtt.late,
totalWorkDays: slipAtt.workDays
}, {
payrollConfig,
payrollProfile,
ekstraSummary
});
const incomeRowsHtml = (slip.incomeItems && slip.incomeItems.length)
? slip.incomeItems.map(it => `<tr><td>${AppConfig.escapeHtml(it.label)}</td><td class="text-right">Rp ${Number(it.amount || 0).toLocaleString('id-ID')}</td></tr>`).join('')
: `<tr><td>${AppConfig.escapeHtml(slip.basicLabel)}</td><td class="text-right">Rp ${slip.basicSalary.toLocaleString('id-ID')}</td></tr><tr><td>${AppConfig.escapeHtml(slip.functionalLabel)}</td><td class="text-right">Rp ${slip.functionalAllowance.toLocaleString('id-ID')}</td></tr><tr><td>${AppConfig.escapeHtml(slip.teachingLabel)}</td><td class="text-right">Rp ${slip.teachingAllowance.toLocaleString('id-ID')}</td></tr>`;
const deductionRowsHtml = (slip.deductionItems && slip.deductionItems.length)
? slip.deductionItems.map(it => `<tr><td>${AppConfig.escapeHtml(it.label)}</td><td class="text-right">Rp ${Number(it.amount || 0).toLocaleString('id-ID')}</td></tr>`).join('')
: `<tr><td>${AppConfig.escapeHtml(slip.deductionLabel)}</td><td class="text-right">Rp ${slip.deductions.toLocaleString('id-ID')}</td></tr>`;
container.innerHTML = `
<div class="salary-slip-actions pay-slip-toolbar">
<div class="pay-period-controls">
<label for="slip-period-month">Periode Slip:</label>
<input type="month" id="slip-period-month" class="pay-period-input" value="${AppConfig.escapeHtml(cutoff.periodKey)}">
</div>
<button class="btn btn-outline" id="btn-print-slip"><i class="ph ph-printer"></i> Cetak Slip Gaji</button>
</div>
<div class="salary-slip-sheet">
<div class="salary-slip-notice">
<i class="ph ph-info"></i> <strong>Informasi Penggajian:</strong> ${AppConfig.escapeHtml(slip.noticeText)}
</div>
${AppConfig.getOfficialKopHtml({ customClass: 'salary-slip-brand', showDivider: false })}
<div class="salary-slip-doc-header">
<h3 class="salary-slip-doc-title">SURAT BUKTI RINCIAN HONORARIUM & GAJI PEGAWAI</h3>
<p class="salary-slip-doc-sub">Periode: <strong>${cutoff.monthLabel}</strong> (${cutoff.cutoffLabel})</p>
</div>
<div class="salary-slip-info">
<div class="salary-slip-info-row"><span class="salary-slip-label">Nama Pegawai</span><span class="salary-slip-sep">:</span><span class="salary-slip-val">${AppConfig.escapeHtml(slip.name)}</span></div>
<div class="salary-slip-info-row"><span class="salary-slip-label">NBM / NUPTK</span><span class="salary-slip-sep">:</span><span class="salary-slip-val">${AppConfig.escapeHtml(slip.nbm)}</span></div>
<div class="salary-slip-info-row"><span class="salary-slip-label">Jabatan / Tugas</span><span class="salary-slip-sep">:</span><span class="salary-slip-val">${AppConfig.escapeHtml(slip.position)}</span></div>
<div class="salary-slip-info-row"><span class="salary-slip-label">Status Kepegawaian</span><span class="salary-slip-sep">:</span><span class="salary-slip-val">${AppConfig.escapeHtml(slip.empStatus)}</span></div>
<div class="salary-slip-info-row"><span class="salary-slip-label">Kehadiran (Cutoff)</span><span class="salary-slip-sep">:</span><span class="salary-slip-val">${slip.presentDays ?? slip.totalPresent} / ${slip.totalWorkDays} Hari (${slip.onTimeDays ?? slip.onTimeCount} Tepat, ${slip.lateCount} Terlambat)</span></div>
<div class="salary-slip-info-row"><span class="salary-slip-label">Status Pencairan</span><span class="salary-slip-sep">:</span><span class="salary-slip-val"><span class="badge ${slip.badgeClass}">${AppConfig.escapeHtml(slip.statusText)}</span></span></div>
</div>
<table class="salary-slip-table">
<thead>
<tr>
<th>Rincian Penghasilan & Tunjangan</th>
<th class="text-right">Nominal (Rp)</th>
</tr>
</thead>
<tbody>
${incomeRowsHtml}
<tr>
<td><strong>Total Penghasilan Kotor</strong></td>
<td class="text-right"><strong>Rp ${slip.grossSalary.toLocaleString('id-ID')}</strong></td>
</tr>
</tbody>
</table>
<table class="salary-slip-table">
<thead>
<tr>
<th>Rincian Potongan</th>
<th class="text-right">Nominal (Rp)</th>
</tr>
</thead>
<tbody>
${deductionRowsHtml}
<tr class="salary-slip-total-row">
<td><strong>TOTAL GAJI BERSIH (TAKE HOME PAY)</strong></td>
<td class="text-right"><strong>Rp ${slip.netSalary.toLocaleString('id-ID')}</strong></td>
</tr>
</tbody>
</table>
<div class="salary-slip-signatures">
<div class="salary-slip-sig-box">
<span>Penerima,</span>
<div class="salary-slip-sig-space"></div>
<strong>${AppConfig.escapeHtml(slip.name)}</strong>
<br><small class="text-muted">NBM: ${AppConfig.escapeHtml(slip.nbm)}</small>
</div>
<div class="salary-slip-sig-box">
<span>Sedati, ${cutoff.endDay || 28} ${cutoff.monthLabel}<br>Waka Keuangan / Bendahara</span>
<div class="salary-slip-sig-space"></div>
<strong>${AppConfig.escapeHtml(settings?.wakaKeuanganName || 'Bendahara Keuangan')}</strong>
<br><small class="text-muted">SD Muhammadiyah 1 Sedati</small>
</div>
</div>
</div>
`;
const monthSel = document.getElementById('slip-period-month');
if (monthSel) {
monthSel.onchange = (e) => {
if (e.target.value) GuruPages.renderSalarySlip(container, e.target.value);
};
}
const btnPrint = document.getElementById('btn-print-slip');
if (btnPrint) {
btnPrint.onclick = () => window.print();
}
},
async renderTeacherKpi(container) {
Router.setTitle('Rapor Kinerja & KPI Saya', 'Evaluasi capaian kinerja dan monitoring KPI pendidik.');
container.innerHTML = '<div class="loader loader-kpi"></div>';
const user = Auth.userData || Auth.currentUser || {};
const uid = (Auth.currentUser && Auth.currentUser.uid) || user.uid;
const [evalData, settings] = await Promise.all([
DB.getMyEvaluation(uid, user.name),
DB.getSettings()
]);
const currYear = settings?.currentAcademicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
const yearRange = AppConfig.getAcademicYearDateRange ? AppConfig.getAcademicYearDateRange(currYear) : null;
const attHistory = (yearRange && DB.getTeacherAttendanceHistoryByRange)
? await DB.getTeacherAttendanceHistoryByRange(uid, yearRange.startDateStr, yearRange.endDateStr)
: await DB.getTeacherAttendanceHistory(uid, 120);
const { profile, evaluations } = evalData;
const empName = profile?.name || user.name || '-';
const empNbm = profile?.nbm || user.nbm || '-';
const empStatus = profile?.employmentStatus || user.employmentStatus || 'GTY';
const empAmanah = profile?.structuralAmanah || (user.assignments || []).join(', ') || profile?.position || 'Guru';
const liveKpi = AppConfig.calculateAttendanceGrade(attHistory, {
academicYear: currYear,
attendanceRules: settings.attendanceRules,
isUmmi: AppConfig.isPureGuruUmmi(user)
});
const activeOfficialEval = evaluations.find(e => (e.period || '').includes(currYear.replace('/', '-')) || (e.period || '').includes(currYear));
const archiveEvals = evaluations.filter(e => e !== activeOfficialEval);
container.innerHTML = `
<div class="card kpi-filter-card">
<div class="kpi-filter-row">
<label for="kpi-period-select" class="kpi-filter-label"><i class="ph ph-calendar"></i> Periode Tampilan Kinerja &amp; KPI</label>
<select id="kpi-period-select" class="form-control kpi-filter-select">
<option value="ACTIVE" selected>T.A ${AppConfig.escapeHtml(currYear)} — Berjalan (KPI Real-Time)</option>
${archiveEvals.map(e => `<option value="${e.id}">${AppConfig.escapeHtml(e.period || 'Tahun Ajaran')} — Arsip Resmi PCM Sedati</option>`).join('')}
</select>
</div>
</div>
<div id="kpi-content-wrap"></div>
`;
const contentWrap = document.getElementById('kpi-content-wrap');
const renderActiveKpi = () => {
let score = liveKpi.overallScore;
let lAum = liveKpi.teachingAttendancePercent;
let lCom = liveKpi.punctualityPercent;
let lMuham = liveKpi.pembinaanPercent;
let sourceLabel = '<span class="badge badge-success"><i class="ph ph-activity"></i> Data Berjalan Real-Time</span>';
if (activeOfficialEval) {
score = Number(activeOfficialEval.score) || score;
lAum = activeOfficialEval.loyaltyAum || lAum;
lCom = activeOfficialEval.loyaltyCommitment || lCom;
lMuham = activeOfficialEval.loyaltyMuhammadiyah || lMuham;
sourceLabel = '<span class="badge badge-primary"><i class="ph ph-seal-check"></i> Evaluasi Resmi Semester Berjalan</span>';
}
const meta = AppConfig.getAttendanceGradeMeta(score);
let grade = meta.grade;
let message = meta.keterangan;
let gradeTone = meta.tone;
let alertClass = `panel-callout--${gradeTone}`;
let predText = activeOfficialEval?.predicate || (grade === 'A' ? 'Prioritas' : (grade === 'B' ? 'Prospek' : (grade === 'C' ? 'Lanjutan' : (grade === 'D' ? 'Pemula' : 'Perlu Pembinaan'))));
let recText = activeOfficialEval?.statusRecommendation || (score >= 85 ? 'Naik' : 'Tetap');
contentWrap.innerHTML = `
<div class="kpi-hero-card">
<div class="kpi-card-meta">
<div class="kpi-card-header">
<span class="badge badge-primary">Tahun Ajaran ${AppConfig.escapeHtml(currYear)}</span>
${sourceLabel}
</div>
<h2 class="kpi-emp-name">${AppConfig.escapeHtml(empName)}</h2>
<div class="text-muted small kpi-emp-sub">
NBM: <strong>${AppConfig.escapeHtml(empNbm)}</strong> · Status: <strong>${AppConfig.escapeHtml(empStatus)}</strong> · Amanah: <strong>${AppConfig.escapeHtml(empAmanah)}</strong>
</div>
</div>
<div class="kpi-badge-wrap">
<div class="kpi-score-badge">
<span class="kpi-score-val text-${gradeTone}">${score}</span>
<span class="kpi-score-lbl">Skor KPI</span>
</div>
<div>
<div class="kpi-grade-badge-wrap"><span class="badge badge-${gradeTone} kpi-grade-badge-lg">Grade ${grade} · ${AppConfig.escapeHtml(predText)}</span></div>
<div><span class="badge badge-${recText === 'Naik' ? 'success' : 'neutral'}"><i class="ph ph-arrow-up-right"></i> Proyeksi ${AppConfig.escapeHtml(recText)}</span></div>
</div>
</div>
</div>
<div class="${alertClass}">
<i class="ph ph-${grade === 'A' || grade === 'B' ? 'sparkle' : 'warning-circle'}"></i> <div><strong>Amanah & Motivasi Disiplin:</strong> "${AppConfig.escapeHtml(message)}"</div>
</div>
<div class="card section-block mb-16">
<h3 class="card-title kpi-section-title"><i class="ph ph-chart-donut"></i> 3 Indikator Utama KPI Real-Time (Arahan Personalia)</h3>
<div class="kpi-metric-item">
<div class="kpi-metric-label">
<span><strong>1. Kehadiran / Masuk Mengajar</strong> <span class="kpi-target-note text-muted">(Target: &ge;90%)</span></span>
<strong>${lAum}%</strong>
</div>
<div class="progress-bar"><div class="progress-fill kpi-fill-success" data-progress="${Math.min(100, lAum)}"></div></div>
</div>
<div class="kpi-metric-item">
<div class="kpi-metric-label">
<span><strong>2. Ketepatan Waktu Datang & Pulang</strong> <span class="kpi-target-note text-muted">(Target: Jam Kerja Sekolah)</span></span>
<strong>${lCom}%</strong>
</div>
<div class="progress-bar"><div class="progress-fill ${lCom >= 75 ? 'kpi-fill-success' : 'kpi-fill-warning'}" data-progress="${Math.min(100, lCom)}"></div></div>
</div>
<div class="kpi-metric-item">
<div class="kpi-metric-label">
<span><strong>3. Keaktifan Pembinaan Musada & Kajian PCM/PDM</strong> <span class="kpi-target-note text-muted">(Warga Muhammadiyah)</span></span>
<strong>${lMuham}%</strong>
</div>
<div class="progress-bar"><div class="progress-fill kpi-fill-primary" data-progress="${Math.min(100, lMuham)}"></div></div>
</div>
</div>
<div class="card panel-callout panel-callout--primary">
<div class="kpi-card-notice">
<i class="ph ph-shield-check kpi-shield-icon"></i>
<div>
<h4 class="kpi-notice-title">Ketentuan Penilaian Kinerja & Reset Tahunan</h4>
<p class="text-muted small kpi-notice-desc">Sesuai ketentuan Waka Personalia, akumulasi kedisiplinan dan peringatan otomatis dievaluasi per tahun ajaran dan direset otomatis pada awal tahun ajaran baru. Pantau dan tingkatkan terus keaktifan Anda sebelum sidang komitmen pakta integritas PCM Sedati di akhir tahun.</p>
</div>
</div>
</div>
`;
contentWrap.querySelectorAll('[data-progress]').forEach((el) => {
el.style.width = `${el.getAttribute('data-progress')}%`;
});
};
const renderArchiveKpi = (evalId) => {
const archive = archiveEvals.find(e => e.id === evalId);
if (!archive) return;
const score = Number(archive.score) || 0;
let grade = 'E';
let message = 'Surat Peringatan';
let gradeTone = 'danger';
let alertClass = 'panel-callout--danger';
if (score >= 91) {
grade = 'A';
message = 'Ayo Istiqomah dalam Kebaikan';
gradeTone = 'success';
alertClass = 'panel-callout--success';
} else if (score >= 81) {
grade = 'B';
message = 'Ayo tingkatkan Nilaimu';
gradeTone = 'primary';
alertClass = 'panel-callout--primary';
} else if (score >= 71) {
grade = 'C';
message = 'Peringatan Lisan';
gradeTone = 'warning';
alertClass = 'panel-callout--warning';
} else if (score >= 51) {
grade = 'D';
message = 'Peringatan Tertulis';
gradeTone = 'danger';
alertClass = 'panel-callout--danger';
}
const lAum = archive.loyaltyAum || 95;
const lCom = archive.loyaltyCommitment || 80;
const lMuham = archive.loyaltyMuhammadiyah || archive.kpiKajianPcmPdm || 85;
const cExem = archive.capacityExemplary || 90;
const cTeam = archive.capacityTeamwork || 90;
const cLead = archive.capacityLeadership || 90;
const cDisc = archive.capacityDiscipline || 90;
const cInno = archive.capacityInnovation || 90;
const cResp = archive.capacityResponsibility || 90;
const cInteg = archive.capacityIntegrity || 90;
const cDev = archive.capacitySelfDev || 90;
const capStruct = archive.capabilityStructural || 90;
const capMain = archive.capabilityMainDuty || 90;
contentWrap.innerHTML = `
<div class="kpi-hero-card">
<div>
<div class="kpi-card-header">
<span class="badge badge-primary">Periode ${AppConfig.escapeHtml(archive.period || '2024/2025')}</span>
<span class="badge badge-neutral"><i class="ph ph-archive"></i> Arsip Penilaian PCM Sedati</span>
</div>
<h2 class="kpi-emp-name">${AppConfig.escapeHtml(empName)}</h2>
<div class="text-muted small">
NBM: <strong>${AppConfig.escapeHtml(empNbm)}</strong> · Status: <strong>${AppConfig.escapeHtml(empStatus)}</strong> · Amanah: <strong>${AppConfig.escapeHtml(empAmanah)}</strong>
</div>
</div>
<div class="kpi-badge-wrap">
<div class="kpi-score-badge">
<span class="kpi-score-val text-${gradeTone}">${score}</span>
<span class="kpi-score-lbl">Skor KPI</span>
</div>
<div>
<div class="kpi-grade-badge-wrap"><span class="badge badge-${gradeTone} kpi-grade-badge-lg">Grade ${grade} · ${AppConfig.escapeHtml(archive.predicate || 'Prospek')}</span></div>
<div><span class="badge badge-${archive.statusRecommendation === 'Naik' ? 'success' : 'neutral'}"><i class="ph ph-arrow-up-right"></i> Rekomendasi ${AppConfig.escapeHtml(archive.statusRecommendation || 'Tetap')}</span></div>
</div>
</div>
</div>
<div class="${alertClass}">
<i class="ph ph-${grade === 'A' || grade === 'B' ? 'sparkle' : 'warning-circle'}"></i> <div><strong>Amanah & Catatan Personalia:</strong> "${AppConfig.escapeHtml(message)}"</div>
</div>
<div class="card section-block mb-16">
<h3 class="card-title kpi-section-title"><i class="ph ph-check-square-offset"></i> 3 Indikator Utama Evaluasi (Arahan Personalia)</h3>
<div class="kpi-metric-item">
<div class="kpi-metric-label">
<span><strong>1. Kehadiran / Masuk Mengajar</strong> <span class="kpi-target-note text-muted">(Loyalitas thd AUM)</span></span>
<strong>${lAum}%</strong>
</div>
<div class="progress-bar"><div class="progress-fill kpi-fill-success" data-progress="${Math.min(100, lAum)}"></div></div>
</div>
<div class="kpi-metric-item">
<div class="kpi-metric-label">
<span><strong>2. Ketepatan Waktu Datang & Pulang</strong> <span class="kpi-target-note text-muted">(Kepatuhan & Kedisiplinan Jam Kerja)</span></span>
<strong>${lCom}%</strong>
</div>
<div class="progress-bar"><div class="progress-fill ${lCom >= 75 ? 'kpi-fill-success' : 'kpi-fill-warning'}" data-progress="${Math.min(100, lCom)}"></div></div>
</div>
<div class="kpi-metric-item">
<div class="kpi-metric-label">
<span><strong>3. Keaktifan Pembinaan Musada & Kajian PCM/PDM</strong> <span class="kpi-target-note text-muted">(Warga Muhammadiyah)</span></span>
<strong>${lMuham}%</strong>
</div>
<div class="progress-bar"><div class="progress-fill kpi-fill-primary" data-progress="${Math.min(100, lMuham)}"></div></div>
</div>
</div>
<div class="kpi-grid-2col">
<div class="card section-block">
<h4 class="card-title kpi-subcard-title"><i class="ph ph-users-three"></i> Rata-rata Kapasitas (${archive.avgCapacity || 90})</h4>
<div class="table-responsive">
<table class="table">
<tbody>
<tr><td>Keteladanan / Uswah Hasanah</td><td class="text-right"><strong>${cExem}</strong></td></tr>
<tr><td>Teamwork / Kolektif Kolegial</td><td class="text-right"><strong>${cTeam}</strong></td></tr>
<tr><td>Leadership</td><td class="text-right"><strong>${cLead}</strong></td></tr>
<tr><td>Kedisiplinan</td><td class="text-right"><strong>${cDisc}</strong></td></tr>
<tr><td>Inovasi & Kreasi</td><td class="text-right"><strong>${cInno}</strong></td></tr>
<tr><td>Tanggung Jawab</td><td class="text-right"><strong>${cResp}</strong></td></tr>
<tr><td>Kejujuran & Integritas</td><td class="text-right"><strong>${cInteg}</strong></td></tr>
<tr><td>Pengembangan Diri</td><td class="text-right"><strong>${cDev}</strong></td></tr>
</tbody>
</table>
</div>
</div>
<div class="card section-block">
<h4 class="card-title kpi-subcard-title"><i class="ph ph-briefcase"></i> Kapabilitas & Komitmen PCM (${archive.avgCapability || 90})</h4>
<div class="table-responsive">
<table class="table">
<tbody>
<tr><td>Tugas Struktural (Amanah Waka / Staf)</td><td class="text-right"><strong>${capStruct}</strong></td></tr>
<tr><td>Tugas Pokok GTK (Supervisi KBM / Adm)</td><td class="text-right"><strong>${capMain}</strong></td></tr>
<tr><td>Wawancara Komitmen Akhir Tahun</td><td class="text-right"><span class="badge badge-success">${AppConfig.escapeHtml(archive.pcmCommitmentInterview || 'Memenuhi Pakta Integritas')}</span></td></tr>
<tr><td>Tanggal Sidang / Penerbitan</td><td class="text-right">${AppConfig.escapeHtml(archive.date || '-')}</td></tr>
</tbody>
</table>
</div>
<p class="text-muted small kpi-archive-note"><em>${AppConfig.escapeHtml(archive.note || 'Arsip Resmi Penilaian Kinerja SDM Majelis Dikdasmen & PNF PCM Sedati')}</em></p>
</div>
</div>
`;
contentWrap.querySelectorAll('[data-progress]').forEach((el) => {
el.style.width = `${el.getAttribute('data-progress')}%`;
});
};
renderActiveKpi();
const periodSelect = document.getElementById('kpi-period-select');
if (periodSelect) {
periodSelect.onchange = (e) => {
const val = e.target.value;
if (val === 'ACTIVE') {
renderActiveKpi();
} else {
renderArchiveKpi(val);
}
};
}
}
}