const AdminPages = {
_canManage(allowedRoles = [], allowedUnits = []) {
if (AppConfig.isKepsekReadOnly && AppConfig.isKepsekReadOnly()) return false;
const role = Auth.currentRole;
if (role === AppConfig.ROLES.ADMIN || Auth.hasRole(AppConfig.ROLES.ADMIN)) return true;
if (allowedRoles.some((r) => role === r || Auth.hasRole(r))) return true;
const assigns = typeof App !== 'undefined' && App.getAssignments ? App.getAssignments() : (Auth.currentAssignments || []);
return allowedUnits.some((u) => assigns.includes(u) || Auth.hasUnit(u));
},
async renderDashboard(container) {
Router.setTitle('Dasbor Admin', 'Ringkasan data dan pengaturan sistem.');
const today = new Date();
const dateStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr(today) : today.toISOString().slice(0, 10);
const user = Auth.userData || Auth.currentUser || {};
const uid = user.uid || Auth.currentUser?.uid;
const [settings, users, classes, chars, students, myAtt] = await Promise.all([
DB.getSettings(),
DB.getAllUsers(),
DB.getClasses(),
DB.getCharacters(),
DB.getAllStudents(),
DB.getTeacherAttendance(dateStr, uid).catch(() => null)
]);
const heroHtml = AppConfig.getDashboardHeroHtml({
user,
attendanceRecord: myAtt,
position: 'Administrator Sistem',
date: today
});
const attendanceRules = settings.attendanceRules || {};
const userArr = DB.toArray(users);
const classArr = DB.toArray(classes);
const charArr = DB.toArray(chars);
const studentArr = DB.toArray(students).filter(s => AppConfig.isActiveStudent(s));
const guruCount = userArr.filter(u => AppConfig.isTeacher(u)).length;
const ortuCount = userArr.filter(u => u.role === AppConfig.ROLES.ORTU).length;
const summaryCards = [
{ label: 'Pengguna aktif', value: userArr.length, tone: 'primary', icon: 'ph-users' },
{ label: 'Guru', value: guruCount, tone: 'success', icon: 'ph-chalkboard-teacher' },
{ label: 'Kelas', value: classArr.length, tone: 'warning', icon: 'ph-books' },
{ label: 'Siswa Aktif', value: studentArr.length, tone: 'danger', icon: 'ph-student' }
];
container.innerHTML = `
${heroHtml}
<section class="card-grid section-spacer">
${summaryCards.map((item) => `
<div class="card stat-card">
<div class="stat-icon stat-icon--${item.tone}"><i class="ph ${item.icon}"></i></div>
<div><p class="stat-value">${item.value}</p><p class="stat-label text-muted">${item.label}</p></div>
</div>
`).join('')}
</section>
<div id="admin-bulletin-container" class="section-spacer"></div>
<section class="card section-spacer">
<div class="card-header">
<h3 class="card-title"><i class="ph ph-info"></i> Status Konfigurasi Sekolah (SSOT)</h3>
</div>
<div class="card-body">
<ul class="list-plain">
<li class="list-row"><span>Tahun Ajaran Aktif</span><strong>${settings.currentAcademicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear}</strong></li>
<li class="list-row"><span>Semester Berjalan</span><strong>Semester ${settings.currentSemester || AppConfig.DEFAULT_SETTINGS.currentSemester}</strong></li>
<li class="list-row"><span>Indikator Karakter Aktif</span><strong>${charArr.filter(c => c.active !== false).length} aspek</strong></li>
<li class="list-row"><span>Orang Tua Terdaftar</span><strong>${ortuCount} akun</strong></li>
</ul>
</div>
</section>
`;
AppConfig.renderBulletinBoard(container.querySelector('#admin-bulletin-container'), { user });
},
async renderCharacters(container) {
Router.setTitle('Indikator karakter', 'Aspek karakter yang dinilai guru.');
const canManage = AdminPages._canManage([AppConfig.ROLES.STUDENT_AFFAIRS], ['WAKA_KESISWAAN', 'STAF_KESISWAAN']);
const chars = await DB.getCharacters();
const charArr = DB.toArray(chars).sort((a, b) => (a.order || 0) - (b.order || 0));
const rows = charArr.length ? charArr.map(c => `
<tr>
<td>${c.order || '-'}</td>
<td>
<strong>${AppConfig.escapeHtml(c.name)}</strong>
<div class="text-muted text-xs">${AppConfig.escapeHtml(c.shortDescription ? `Otomatis: Ananda [Predikat] dalam ${AppConfig.extractCharacterShortDesc(c.shortDescription)}.` : `Otomatis: Ananda [Predikat] dalam aspek ${c.name}.`)}</div>
</td>
<td><span class="badge ${c.active !== false ? 'badge-success' : 'badge-danger'}">${c.active !== false ? 'Aktif' : 'Nonaktif'}</span></td>
${canManage ? `<td class="action-cell">
<button class="btn btn-outline btn-sm" data-edit-char="${c.id}"><i class="ph ph-pencil-simple"></i></button>
<button class="btn btn-danger btn-sm" data-del-char="${c.id}"><i class="ph ph-trash"></i></button>
</td>` : ''}
</tr>
`).join('') : `<tr><td colspan="${canManage ? 4 : 3}" class="text-center text-muted">Belum ada indikator. Klik "Tambah" untuk memulai.</td></tr>`;
container.innerHTML = `
<div class="card">
<div class="card-header">
<h3 class="card-title">Daftar aspek karakter</h3>
${canManage ? '<button class="btn btn-primary" id="btn-add-char"><i class="ph ph-plus"></i> Tambah</button>' : ''}
</div>
<div class="table-responsive">
<table class="table"><thead><tr><th class="table-col-sm">No</th><th>Nama</th><th>Status</th>${canManage ? '<th class="table-col-md">Aksi</th>' : ''}</tr></thead>
<tbody>${rows}</tbody></table>
</div>
</div>
${AdminPages._charModal()}
`;
if (canManage) {
document.getElementById('btn-add-char').onclick = () => AdminPages._openCharModal(null, charArr.length + 1);
container.querySelectorAll('[data-edit-char]').forEach(btn => {
btn.onclick = () => {
const c = charArr.find(x => x.id === btn.dataset.editChar);
if (c) AdminPages._openCharModal(c);
};
});
container.querySelectorAll('[data-del-char]').forEach(btn => {
btn.onclick = async () => {
if (!confirm('Yakin hapus indikator ini?')) return;
await DB.deleteCharacter(btn.dataset.delChar);
AdminPages.renderCharacters(container);
};
});
}
document.getElementById('form-char').onsubmit = async (e) => {
e.preventDefault();
const id = document.getElementById('char-id').value || null;
await DB.saveCharacter(id, {
name: document.getElementById('char-name').value.trim(),
shortDescription: AppConfig.extractCharacterShortDesc(document.getElementById('char-short-desc').value),
order: parseInt(document.getElementById('char-order').value) || 1,
active: document.getElementById('char-active').value === 'true'
});
App.closeModal('modal-char');
AdminPages.renderCharacters(container);
};
},
_charModal() {
return `
<div class="modal-overlay" id="modal-char">
<div class="modal">
<div class="modal-header">
<h3 class="modal-title" id="char-modal-title">Tambah indikator</h3>
<button class="btn-icon" data-close-modal="modal-char"><i class="ph ph-x"></i></button>
</div>
<form id="form-char">
<div class="modal-body">
<input type="hidden" id="char-id">
<div class="form-group">
<label>Nama karakter</label>
<input id="char-name" required placeholder="Contoh: Disiplin / Budaya Tertib Di Sekolah">
</div>
<div class="form-group">
<label>Keterangan Singkat Bawaan (Opsional)</label>
<input id="char-short-desc" placeholder="Contoh: menunjukkan sikap disiplin dan tertib aturan sekolah">
<small class="text-muted">Otomatis membentuk kalimat rapor: &quot;Ananda [Predikat] dalam ...&quot;. Jika kosong, otomatis memakai nama karakter.</small>
</div>
<div class="form-group">
<label>Urutan tampil</label>
<input id="char-order" type="number" min="1" value="1">
</div>
<div class="form-group">
<label>Status</label>
<select id="char-active"><option value="true">Aktif</option><option value="false">Nonaktif</option></select>
</div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-char">Batal</button>
<button type="submit" class="btn btn-primary">Simpan</button>
</div>
</form>
</div>
</div>`;
},
_openCharModal(existing, nextOrder) {
document.getElementById('char-modal-title').innerText = existing ? 'Edit indikator' : 'Tambah indikator';
document.getElementById('char-id').value = existing ? existing.id : '';
document.getElementById('char-name').value = existing ? existing.name : '';
document.getElementById('char-short-desc').value = existing ? (existing.shortDescription || '') : '';
document.getElementById('char-order').value = existing ? existing.order : (nextOrder || 1);
document.getElementById('char-active').value = existing ? String(existing.active !== false) : 'true';
App.openModal('modal-char');
},
async renderUsers(container, opts = {}) {
if (!opts?.embedded) {
Router.setTitle('Kelola Pengguna & Penugasan', 'Kelola akun pengguna sistem serta distribusi penugasan struktural dan tim kerja GTK.');
const canSeeAssignments = AdminPages._canManage([AppConfig.ROLES.PERSONNEL, AppConfig.ROLES.IT_ADMIN], ['WAKA_HUMAS_PERSONALIA', 'TIM_IT']) || Auth.currentRole === AppConfig.ROLES.KEPSEK;
const qs = window.location.hash.includes('?') ? window.location.hash.split('?')[1] : '';
const params = new URLSearchParams(qs);
let activeTab = (canSeeAssignments && params.get('tab') === 'assignments') ? 'assignments' : 'users';
if (canSeeAssignments && window.AdminAssignmentsModule?.render) {
container.innerHTML = `
<div class="fin-tabs">
<button type="button" class="fin-tab-btn ${activeTab === 'users' ? 'active' : ''}" data-usr-tab="users"><i class="ph ph-users"></i> Daftar Akun Pengguna</button>
<button type="button" class="fin-tab-btn ${activeTab === 'assignments' ? 'active' : ''}" data-usr-tab="assignments"><i class="ph ph-sliders"></i> Distribusi Penugasan GTK</button>
</div>
<div id="usr-tab-body"></div>
`;
const tabBody = container.querySelector('#usr-tab-body');
const switchUsrTab = async (nextTab) => {
activeTab = nextTab === 'assignments' ? 'assignments' : 'users';
container.querySelectorAll('[data-usr-tab]').forEach(b => b.classList.toggle('active', b.dataset.usrTab === activeTab));
if (window.history && window.history.replaceState) {
window.history.replaceState(null, '', activeTab === 'assignments' ? '#/admin/users?tab=assignments' : '#/admin/users');
}
if (activeTab === 'assignments') {
await window.AdminAssignmentsModule.render(tabBody, { embedded: true });
} else {
await AdminPages.renderUsers(tabBody, { embedded: true });
}
};
container.querySelectorAll('[data-usr-tab]').forEach(btn => {
btn.onclick = () => switchUsrTab(btn.dataset.usrTab);
});
await switchUsrTab(activeTab);
return;
}
}
const canManageUsers = AdminPages._canManage([AppConfig.ROLES.PERSONNEL, AppConfig.ROLES.IT_ADMIN], ['WAKA_HUMAS_PERSONALIA', 'TIM_IT']);
const [users, classes, subjects, ekskuls] = await Promise.all([
DB.getAllUsers(),
DB.getClasses(),
DB.getSubjects(),
DB.getExtracurriculars()
]);
let userArr = DB.toArray(users).sort((a, b) => {
const tier = (u) => {
if (u.role === AppConfig.ROLES.ADMIN || u.role === AppConfig.ROLES.IT_ADMIN) return 0;
if (AppConfig.isGTK(u)) return 1;
if (u.role === AppConfig.ROLES.KOMITE) return 2;
return 3;
};
const ta = tier(a);
const tb = tier(b);
if (ta !== tb) return ta - tb;
if (ta === 1) return AppConfig.compareGtkHierarchy(a, b, { [a.id]: a, [b.id]: b });
if (ta === 3) return AppConfig.getStudentNis(a).localeCompare(AppConfig.getStudentNis(b), 'id');
return String(a.name || '').localeCompare(String(b.name || ''), 'id');
});
const renderTable = () => {
const q = (document.getElementById('search-user')?.value || '').trim().toLowerCase();
const roleFilter = document.getElementById('filter-role')?.value || '';
const filtered = userArr.filter(u => {
const resolvedEmail = (u.email || AppConfig.getDefaultEmailFromUid(u.id)).toLowerCase();
const matchSearch = !q || (u.name || '').toLowerCase().includes(q) || resolvedEmail.includes(q) || (u.id || '').toLowerCase().includes(q) || String(u.nis || '').toLowerCase().includes(q);
const matchRole = AppConfig.isUserInRole(u, roleFilter);
return matchSearch && matchRole;
});
const rows = filtered.length ? filtered.map(u => {
const teachingLabels = DB.buildTeachingLabels(u.id, classes, subjects);
const teachingText = teachingLabels.map(label => AppConfig.escapeHtml(label)).join(', ');
const isLongTeaching = teachingText.length > 36;
const teachingHtml = teachingLabels.length ? (isLongTeaching ? `
<div class="user-teaching-marquee-box" title="${teachingText}">
<div class="user-teaching-marquee-track">
<span class="user-teaching-marquee-item"><i class="ph ph-book-open"></i> ${teachingText} &nbsp;&bull;&nbsp;&nbsp;</span>
<span class="user-teaching-marquee-item"><i class="ph ph-book-open"></i> ${teachingText} &nbsp;&bull;&nbsp;&nbsp;</span>
</div>
</div>` : `
<div class="user-teaching-static-box" title="${teachingText}">
<i class="ph ph-book-open"></i> ${teachingText}
</div>`) : '';
return `
<tr>
<td class="user-cell">
<strong>${AppConfig.escapeHtml(u.name)}</strong><br>
<small class="text-muted">
<span class="user-id-subtext">Email Login: ${AppConfig.escapeHtml(u.email || AppConfig.getDefaultEmailFromUid(u.id))}</span>
</small>
${teachingHtml}
</td>
<td>
<div class="user-badges-container">
<span class="badge ${AppConfig.getRoleBadgeClass(u.role)}">${AppConfig.PRIMARY_ROLES[u.role] || u.role}</span>
${AppConfig.getUserEffectiveAssignments(u, { classesMap: classes, ekskulsMap: ekskuls }).map((item) => {
const label = AppConfig.formatAssignmentLabel(item, { classesMap: classes, ekskulsMap: ekskuls });
const badgeClass = AppConfig.getAssignmentBadgeClass ? AppConfig.getAssignmentBadgeClass(item) : 'badge-outline';
return `<span class="badge ${badgeClass}">${AppConfig.escapeHtml(label)}</span>`;
}).join('')}
</div>
</td>
${canManageUsers ? `<td class="action-cell">
<button class="btn btn-outline btn-sm" data-edit-usr="${u.id}"><i class="ph ph-pencil-simple"></i></button>
<button class="btn btn-danger btn-sm" data-del-usr="${u.id}"><i class="ph ph-trash"></i></button>
</td>` : ''}
</tr>
`;
}).join('') : `<tr><td colspan="${canManageUsers ? 3 : 2}" class="text-center text-muted">Tidak ada pengguna ditemukan.</td></tr>`;
const tbody = container.querySelector('#tbody-users');
if (tbody) tbody.innerHTML = rows;
container.querySelectorAll('[data-edit-usr]').forEach(btn => {
btn.onclick = () => {
const u = userArr.find(x => x.id === btn.dataset.editUsr);
if (!u) return;
const defaultEmail = AppConfig.getDefaultEmailFromUid(u.id);
document.getElementById('usr-modal-title').innerText = 'Edit pengguna';
document.getElementById('usr-id').value = u.id;
document.getElementById('usr-name').value = u.name;
const emailEl = document.getElementById('usr-email');
emailEl.value = u.email || defaultEmail;
emailEl.setAttribute('readonly', 'true');
const hintEl = document.getElementById('usr-email-hint');
if (hintEl) hintEl.classList.remove('hidden');
document.getElementById('usr-password').value = '';
document.getElementById('usr-password').placeholder = '(Kosongkan jika tidak diubah)';
document.getElementById('usr-role').value = u.role;
const ortuOpt = document.querySelector('#usr-role option[value="ortu"]');
if (ortuOpt) {
  ortuOpt.hidden = false;
  ortuOpt.disabled = false;
}
document.getElementById('usr-ortu-notice')?.classList.add('hidden');
const selectedAssignments = AppConfig.getUserEffectiveAssignments(u, { classesMap: classes, ekskulsMap: ekskuls });
Array.from(document.querySelectorAll('#usr-assignments-group input[type="checkbox"]')).forEach((cb) => {
cb.checked = selectedAssignments.includes(cb.value);
});
const masterSummaryEl = document.getElementById('usr-master-assigned-summary');
if (masterSummaryEl) {
const masterCodes = selectedAssignments.filter((a) => a.startsWith('GURU_KELAS_') || a.startsWith('GURU_EKSTRA_'));
masterSummaryEl.innerHTML = masterCodes.length
  ? masterCodes.map((code) => `<span class="badge ${AppConfig.getAssignmentBadgeClass ? AppConfig.getAssignmentBadgeClass(code) : 'badge-outline'}">${AppConfig.escapeHtml(AppConfig.formatAssignmentLabel(code, { classesMap: classes, ekskulsMap: ekskuls }))}</span>`).join('')
  : '<span class="text-muted">Belum ditugaskan sebagai Wali Kelas atau Pembina Ekskul.</span>';
}
document.getElementById('usr-password').removeAttribute('required');
App.openModal('modal-usr');
};
});
container.querySelectorAll('[data-del-usr]').forEach(btn => {
btn.onclick = async () => {
if (!confirm('Yakin menghapus pengguna ini?')) return;
await DB.deleteUser(btn.dataset.delUsr);
AdminPages.renderUsers(container, { embedded: Boolean(opts?.embedded) });
};
});
};
container.innerHTML = `
<div class="card toolbar-panel">
<div class="toolbar-row">
<div class="toolbar-controls">
<div class="search-box">
<i class="ph ph-magnifying-glass"></i>
<input type="text" id="search-user" placeholder="Cari nama, email...">
</div>
<select id="filter-role" class="toolbar-select">
<option value="">Semua Peran</option>
${Object.entries(AppConfig.PRIMARY_ROLES).map(([val, label]) => `<option value="${val}">${label}</option>`).join('')}
</select>
</div>
${canManageUsers ? '<button class="btn btn-primary" id="btn-add-usr"><i class="ph ph-plus"></i> Tambah Pengguna</button>' : ''}
</div>
</div>
<div class="card">
<div class="table-responsive">
<table class="table"><thead><tr><th class="table-col-user">Nama / Email</th><th>Peran</th>${canManageUsers ? '<th class="table-col-md">Aksi</th>' : ''}</tr></thead>
<tbody id="tbody-users"></tbody></table>
</div>
</div>
<div class="modal-overlay" id="modal-usr">
<div class="modal">
<div class="modal-header">
<h3 class="modal-title" id="usr-modal-title">Tambah pengguna</h3>
<button class="btn-icon" data-close-modal="modal-usr"><i class="ph ph-x"></i></button>
</div>
<form id="form-usr">
<div class="modal-body">
<input type="hidden" id="usr-id">
<div class="form-group"><label>Nama Lengkap</label><input id="usr-name" required></div>
<div class="form-group"><label>Email Login</label><input type="email" id="usr-email" placeholder="Otomatis jika dikosongkan"><small id="usr-email-hint" class="text-muted hidden">Email login terikat dengan akun autentikasi Firebase dan bersifat permanen.</small></div>
<div class="form-group"><label>Password</label><input type="password" id="usr-password" required minlength="6"></div>
<div class="form-group"><label>Peran utama</label><select id="usr-role" required>
${Object.entries(AppConfig.PRIMARY_ROLES).map(([val, label]) => `<option value="${val}">${label}</option>`).join('')}
</select><small id="usr-ortu-notice" class="text-muted">Akun Siswa / Orang Tua dibuat otomatis melalui Pembagian Rombel → Tambah Siswa atau Aktivasi PPDB.</small></div>
<div class="form-group">
<label>Tugas / unit kerja tambahan</label>
<div id="usr-assignments-group">
<div class="assignment-section-label">Pimpinan / Waka</div>
<div class="checkbox-grid">
<label class="checkbox-card"><input type="checkbox" value="WAKA_KURIKULUM"> <span>Waka Kurikulum</span></label>
<label class="checkbox-card"><input type="checkbox" value="WAKA_KESISWAAN"> <span>Waka Kesiswaan</span></label>
<label class="checkbox-card"><input type="checkbox" value="WAKA_SARPRAS"> <span>Waka Sarpras</span></label>
<label class="checkbox-card"><input type="checkbox" value="WAKA_HUMAS_PERSONALIA"> <span>Waka Humas & Personalia</span></label>
<label class="checkbox-card"><input type="checkbox" value="WAKA_KEUANGAN"> <span>Waka Keuangan</span></label>
</div>
<div class="assignment-section-label">Staf Pelaksana Unit</div>
<div class="checkbox-grid">
<label class="checkbox-card"><input type="checkbox" value="STAF_KURIKULUM"> <span>Staf Kurikulum</span></label>
<label class="checkbox-card"><input type="checkbox" value="STAF_KESISWAAN"> <span>Staf Kesiswaan</span></label>
<label class="checkbox-card"><input type="checkbox" value="STAF_SARPRAS"> <span>Staf Sarpras</span></label>
<label class="checkbox-card"><input type="checkbox" value="STAF_HUMAS_PERSONALIA"> <span>Staf Humas & Personalia</span></label>
<label class="checkbox-card"><input type="checkbox" value="STAF_KEUANGAN"> <span>Staf Keuangan</span></label>
</div>
<div class="assignment-section-label">Tim Khusus & Koordinator Program</div>
<div class="checkbox-grid">
<label class="checkbox-card"><input type="checkbox" value="KOORD_UMMI"> <span>Koordinator Ummi</span></label>
<label class="checkbox-card"><input type="checkbox" value="TIM_UMMI"> <span>Tim Ummi (Guru Al-Qur'an)</span></label>
<label class="checkbox-card"><input type="checkbox" value="TIM_IT"> <span>Tim IT & Sistem</span></label>
<label class="checkbox-card"><input type="checkbox" value="TIM_B_INGGRIS"> <span>Tim English Lab</span></label>
</div>
<div class="assignment-section-label">Amanah Wali Kelas &amp; Pembina Ekskul (Otomatis dari Data Master)</div>
<div id="usr-master-assigned-summary" class="user-badges-container"></div>
<small class="text-muted">Wali Kelas diatur di menu Rombel &amp; Walas; Pembina Ekstrakurikuler diatur satu pintu di menu Ekstrakurikuler.</small>
<div class="assignment-section-label">Guru Mapel Spesifik</div>
<div class="checkbox-grid">
<label class="checkbox-card"><input type="checkbox" value="GURU_MAPEL_PAI"> <span>Guru Mapel PAI</span></label>
<label class="checkbox-card"><input type="checkbox" value="GURU_MAPEL_PJOK"> <span>Guru Mapel PJOK</span></label>
<label class="checkbox-card"><input type="checkbox" value="GURU_MAPEL_B_INGGRIS"> <span>Guru Mapel B. Inggris</span></label>
<label class="checkbox-card"><input type="checkbox" value="GURU_MAPEL_SENI"> <span>Guru Mapel Seni</span></label>
<label class="checkbox-card"><input type="checkbox" value="GURU_MAPEL_TIK"> <span>Guru Mapel TIK</span></label>
</div>
</div>
<small class="text-muted">Pilih satu atau lebih penugasan struktural / tim.</small>
</div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-usr">Batal</button>
<button type="submit" class="btn btn-primary">Simpan</button>
</div>
</form>
</div>
</div>
`;
renderTable();
document.getElementById('search-user').addEventListener('input', renderTable);
document.getElementById('filter-role').addEventListener('change', renderTable);
const btnAddUsr = document.getElementById('btn-add-usr');
if (btnAddUsr) btnAddUsr.onclick = () => {
document.getElementById('usr-modal-title').innerText = 'Tambah pengguna';
document.getElementById('usr-id').value = '';
document.getElementById('usr-name').value = '';
const emailEl = document.getElementById('usr-email');
emailEl.value = '';
emailEl.removeAttribute('readonly');
const hintEl = document.getElementById('usr-email-hint');
if (hintEl) hintEl.classList.add('hidden');
document.getElementById('usr-password').value = '';
document.getElementById('usr-password').placeholder = '';
document.getElementById('usr-role').value = 'guru';
const ortuOpt = document.querySelector('#usr-role option[value="ortu"]');
if (ortuOpt) {
  ortuOpt.hidden = true;
  ortuOpt.disabled = true;
}
document.getElementById('usr-ortu-notice')?.classList.remove('hidden');
Array.from(document.querySelectorAll('#usr-assignments-group input[type="checkbox"]')).forEach((cb) => {
cb.checked = false;
});
const masterSummaryEl = document.getElementById('usr-master-assigned-summary');
if (masterSummaryEl) {
masterSummaryEl.innerHTML = '<span class="text-muted">Belum ditugaskan sebagai Wali Kelas atau Pembina Ekskul.</span>';
}
document.getElementById('usr-password').setAttribute('required', 'true');
App.openModal('modal-usr');
};
document.getElementById('form-usr').onsubmit = async (e) => {
e.preventDefault();
const btn = e.target.querySelector('button[type="submit"]');
btn.disabled = true;
btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
const id = document.getElementById('usr-id').value || null;
const pwd = document.getElementById('usr-password').value;
const allCheckboxes = Array.from(document.querySelectorAll('#usr-assignments-group input[type="checkbox"]'));
const checkboxValues = new Set(allCheckboxes.map((cb) => cb.value));
const checkedAssignments = allCheckboxes.filter((cb) => cb.checked).map((cb) => cb.value);
const existingForPreserve = id ? userArr.find(x => x.id === id) : null;
const preservedAssignments = existingForPreserve
  ? AppConfig.getUserEffectiveAssignments(existingForPreserve, { classesMap: classes, ekskulsMap: ekskuls }).filter((a) => !checkboxValues.has(a))
  : [];
const assignments = [...new Set([...preservedAssignments, ...checkedAssignments])];
const name = document.getElementById('usr-name').value.trim();
let email = document.getElementById('usr-email').value.trim();
try {
const roleVal = document.getElementById('usr-role').value;
if (!id && roleVal === AppConfig.ROLES.ORTU) {
  throw new Error('Akun Siswa / Orang Tua wajib dibuat melalui Pembagian Rombel atau PPDB agar NIS tertaut otomatis.');
}
const isGtkRole = roleVal !== 'ortu' && roleVal !== 'komite' && roleVal !== 'admin';
if (!id) {
const desiredUid = isGtkRole ? AppConfig.getGtkUid(name) : null;
if (!email) {
email = desiredUid ? AppConfig.getDefaultEmailFromUid(desiredUid) : `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}@musada.sch.id`;
}
if (!pwd || pwd.length < 6) throw new Error('Password minimal 6 karakter.');
const data = {
name,
email,
role: roleVal,
assignments: assignments
};
const authRes = await DB._createSecondaryAuthAccount(email, pwd, name, desiredUid);
const newUid = authRes.uid;
if (newUid) {
await DB.createUserInDB(newUid, data);
await DB.syncAssignmentsToMasters(newUid, assignments, { classesMap: classes, ekskulsMap: ekskuls }).catch(() => {});
if (isGtkRole && DB.saveGtkProfile) {
await DB.saveGtkProfile(newUid, { ...data, userId: newUid, status: 'Aktif' });
}
}
} else {
const existingUser = userArr.find(x => x.id === id);
const defaultEmail = existingUser ? AppConfig.getDefaultEmailFromUid(existingUser.id) : '';
const safeEmail = (existingUser && existingUser.email) ? existingUser.email : (email || defaultEmail);
const data = {
name,
email: safeEmail,
role: roleVal,
assignments: assignments
};
if (pwd) data.password = pwd;
await DB.saveUser(id, data);
await DB.syncAssignmentsToMasters(id, assignments, { classesMap: classes, ekskulsMap: ekskuls }).catch(() => {});
if (isGtkRole && DB.saveGtkProfile) {
await DB.saveGtkProfile(id, { ...data, userId: id });
}
}
App.closeModal('modal-usr');
AdminPages.renderUsers(container, { embedded: Boolean(opts?.embedded) });
} catch (err) {
alert(err.message || 'Gagal menyimpan');
btn.disabled = false;
btn.innerHTML = 'Simpan';
}
};
},
async renderClasses(container) {
Router.setTitle('Data kelas', 'Kelola kelas dan penugasan wali kelas serta guru mapel.');
const [classes, users, students, subjects] = await Promise.all([
DB.getClasses(),
DB.getAllUsers(),
DB.getAllStudents(),
DB.getSubjects()
]);
const classArr = DB.toArray(classes);
const isKurikulum = AdminPages._canManage([AppConfig.ROLES.CURRICULUM], ['WAKA_KURIKULUM', 'STAF_KURIKULUM']);
const guruArr = DB.toArray(users).filter(u => AppConfig.isTeacher(u));
const subArr = DB.toArray(subjects).sort((a, b) => (a.order || 0) - (b.order || 0));
const studentArr = DB.toArray(students).filter(s => AppConfig.isActiveStudent(s));
const rows = classArr.length ? classArr.map(c => {
const teacher = guruArr.find(g => g.id === c.teacherId);
const count = studentArr.filter(s => s.classId === c.id).length;
return `
<tr>
<td><strong>${AppConfig.escapeHtml(c.name)}</strong> <span class="badge badge-outline">Fase ${AppConfig.escapeHtml(AppConfig.getClassPhase(c))}</span></td>
<td>${teacher ? teacher.name : '<span class="text-muted">Belum ditugaskan</span>'}</td>
<td>${count} siswa</td>
<td class="action-cell table-col-lg">
${isKurikulum ? `<button class="btn btn-outline btn-sm" data-mapel-cls="${c.id}" title="Atur Guru Mapel"><i class="ph ph-books"></i> Mapel</button>` : ''}
${isKurikulum ? `<button class="btn btn-outline btn-sm" data-edit-cls="${c.id}" title="Edit Kelas"><i class="ph ph-pencil-simple"></i></button>` : ''}
<button class="btn btn-outline btn-sm" data-view-cls="${c.id}" title="Lihat Siswa"><i class="ph ph-eye"></i></button>
${isKurikulum ? `<button class="btn btn-danger btn-sm" data-del-cls="${c.id}" title="Hapus"><i class="ph ph-trash"></i></button>` : ''}
</td>
</tr>`;
}).join('') : '<tr><td colspan="4" class="text-center text-muted">Belum ada kelas.</td></tr>';
const guruOptions = guruArr.map(g => `<option value="${g.id}">${AppConfig.escapeHtml(g.name)}</option>`).join('');
container.innerHTML = `
<div class="card">
<div class="card-header">
<h3 class="card-title">Daftar kelas</h3>
${isKurikulum ? `
<div class="card-actions">
<button class="btn btn-outline" id="btn-promo-cls"><i class="ph ph-arrow-fat-lines-up"></i> Kenaikan Kelas</button>
<button class="btn btn-primary" id="btn-add-cls"><i class="ph ph-plus"></i> Tambah</button>
</div>
` : ''}
</div>
<div class="table-responsive">
<table class="table"><thead><tr><th>Nama Kelas</th><th>Wali Kelas</th><th>Jumlah Siswa</th><th class="table-col-lg">Aksi</th></tr></thead>
<tbody>${rows}</tbody></table>
</div>
</div>
<div class="modal-overlay" id="modal-cls">
<div class="modal">
<div class="modal-header">
<h3 class="modal-title" id="cls-modal-title">Tambah kelas</h3>
<button class="btn-icon" data-close-modal="modal-cls"><i class="ph ph-x"></i></button>
</div>
<form id="form-cls">
<div class="modal-body">
<input type="hidden" id="cls-id">
<div class="form-group">
<label>Nama kelas</label>
<input id="cls-name" required placeholder="Contoh: 4A">
</div>
<div class="form-group">
<label>Wali kelas</label>
<select id="cls-teacher">
<option value="">— Pilih guru —</option>
${guruOptions}
</select>
</div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-cls">Batal</button>
<button type="submit" class="btn btn-primary">Simpan</button>
</div>
</form>
</div>
</div>
<div class="modal-overlay" id="modal-mapel">
<div class="modal modal-lg">
<div class="modal-header">
<h3 class="modal-title" id="mapel-modal-title">Mata Pelajaran & Guru Pengampu</h3>
<button class="btn-icon" data-close-modal="modal-mapel"><i class="ph ph-x"></i></button>
</div>
<form id="form-mapel">
<div class="modal-body">
<input type="hidden" id="mapel-cls-id">
<p class="text-muted soft-note">Struktur mata pelajaran bersifat mandiri per rombel. Anda dapat menambah mapel dari bank mapel, menugaskan guru pengampu, atau menghapus mapel dari rombel ini.</p>
${isKurikulum ? `
<div class="rombel-mapel-toolbar">
<div class="form-group mb-0 flex-1">
<label>Pilih Mata Pelajaran dari Bank Mapel:</label>
<select id="mapel-select-add">
<option value="">Pilih Mata Pelajaran</option>
</select>
</div>
<button type="button" class="btn btn-primary" id="btn-add-subject-to-class"><i class="ph ph-plus"></i> Tambah ke Rombel</button>
</div>
` : ''}
<div class="rombel-mapel-header-bar">
<span id="mapel-count-badge" class="badge badge-primary">0 Mata Pelajaran</span>
<a href="#/admin/subjects" class="guide-action-link"><i class="ph ph-sliders"></i> Kelola Bank Mapel</a>
</div>
<div id="mapel-list-container" class="rombel-mapel-list"></div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-mapel">Batal</button>
${isKurikulum ? `<button type="submit" class="btn btn-primary"><i class="ph ph-floppy-disk"></i> Simpan Penugasan Rombel</button>` : ''}
</div>
</form>
</div>
</div>
<div class="modal-overlay" id="modal-promo">
<div class="modal modal-lg">
<div class="modal-header">
<h3 class="modal-title"><i class="ph ph-arrow-fat-lines-up"></i> Kenaikan Kelas & Promosi Rombel</h3>
<button class="btn-icon" data-close-modal="modal-promo"><i class="ph ph-x"></i></button>
</div>
<form id="form-promo">
<div class="modal-body">
<p class="text-muted soft-note">Pilih kelas asal dan kelas tujuan untuk memproses kenaikan kelas atau kelulusan siswa secara massal pada akhir tahun ajaran.</p>
<div class="form-row">
<div class="form-group">
<label>Kelas Asal (Saat Ini)</label>
<select id="promo-from-cls" required>
<option value="">— Pilih Kelas Asal —</option>
${classArr.map(c => `<option value="${c.id}">${AppConfig.escapeHtml(c.name)}</option>`).join('')}
</select>
</div>
<div class="form-group">
<label>Kelas Tujuan (Kenaikan / Kelulusan)</label>
<select id="promo-to-cls" required>
<option value="">— Pilih Kelas Tujuan —</option>
${classArr.map(c => `<option value="${c.id}">${AppConfig.escapeHtml(c.name)}</option>`).join('')}
<option value="LULUS_ALUMNI">Lulus / Alumni (Khusus Kelas 6)</option>
</select>
</div>
</div>
<div class="card-header">
<label><strong>Daftar Siswa yang Akan Dipromosikan:</strong></label>
<div>
<label class="checkbox-label" for="promo-select-all"><input type="checkbox" id="promo-select-all" checked> <span>Pilih Semua</span></label>
</div>
</div>
<div class="table-responsive">
<table class="table table-sm">
<thead><tr><th class="table-th-select">Pilih</th><th>NIS</th><th>Nama Siswa</th><th>Status</th></tr></thead>
<tbody id="promo-students-tbody">
<tr><td colspan="4" class="text-center text-muted">Pilih kelas asal terlebih dahulu.</td></tr>
</tbody>
</table>
</div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-promo">Batal</button>
<button type="submit" class="btn btn-primary" id="btn-submit-promo"><i class="ph ph-check"></i> Eksekusi Kenaikan Kelas</button>
</div>
</form>
</div>
</div>
`;
const btnAddCls = document.getElementById('btn-add-cls');
if (btnAddCls) {
btnAddCls.onclick = () => {
document.getElementById('cls-modal-title').innerText = 'Tambah kelas';
document.getElementById('cls-id').value = '';
document.getElementById('cls-name').value = '';
document.getElementById('cls-teacher').value = '';
document.getElementById('modal-cls').classList.add('active');
};
}
container.querySelectorAll('[data-edit-cls]').forEach(btn => {
btn.onclick = () => {
const c = classArr.find(x => x.id === btn.dataset.editCls);
if (!c) return;
document.getElementById('cls-modal-title').innerText = 'Edit kelas';
document.getElementById('cls-id').value = c.id;
document.getElementById('cls-name').value = c.name;
document.getElementById('cls-teacher').value = c.teacherId || '';
document.getElementById('modal-cls').classList.add('active');
};
});
let activeClass = null;
let editingSubjectTeachers = {};
const updateMapelAddDropdown = () => {
const addSelect = document.getElementById('mapel-select-add');
if (!addSelect) return;
const currentSubIds = Object.keys(editingSubjectTeachers);
const availableToAdd = subArr.filter(s => !currentSubIds.includes(s.id));
if (!availableToAdd.length) {
addSelect.innerHTML = '<option value="">Semua mata pelajaran kurikulum telah terpasang</option>';
addSelect.disabled = true;
} else {
addSelect.disabled = false;
addSelect.innerHTML = '<option value="">Pilih Mata Pelajaran</option>' +
availableToAdd.map(s => `<option value="${s.id}">[${AppConfig.getSubjectCategoryMeta(s.category).label}] ${AppConfig.escapeHtml(s.name)} (${AppConfig.escapeHtml(AppConfig.resolveSubjectCode(s))})</option>`).join('');
}
};
const renderMapelList = () => {
const containerEl = document.getElementById('mapel-list-container');
const countBadge = document.getElementById('mapel-count-badge');
if (!containerEl) return;
const subIds = Object.keys(editingSubjectTeachers);
if (countBadge) countBadge.textContent = `${subIds.length} Mata Pelajaran Aktif`;
updateMapelAddDropdown();
if (!subIds.length) {
containerEl.innerHTML = '<div class="card text-center text-muted p-3">Belum ada mata pelajaran untuk rombel ini. Pilih dari dropdown di atas untuk menambahkan.</div>';
return;
}
const activeSubjects = subIds.map(sid => {
const meta = subArr.find(s => s.id === sid) || { id: sid, name: sid, category: 'standar', order: 99 };
return {
id: sid,
name: meta.name || sid,
code: AppConfig.resolveSubjectCode(meta),
category: meta.category || 'standar',
order: meta.order !== undefined ? meta.order : 99,
teacherId: editingSubjectTeachers[sid] || ''
};
}).sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name));
containerEl.innerHTML = activeSubjects.map(sub => {
const catMeta = AppConfig.getSubjectCategoryMeta(sub.category);
return `
<div class="rombel-subject-item" data-item-sub="${sub.id}">
<div class="rombel-subject-info">
<span class="badge ${catMeta.badgeClass}">${AppConfig.escapeHtml(catMeta.label)}</span>
<span class="badge badge-neutral sub-code-badge">${AppConfig.escapeHtml(sub.code)}</span>
<strong>${AppConfig.escapeHtml(sub.name)}</strong>
</div>
<div class="rombel-subject-controls">
<select class="mapel-select-input" data-sub-id="${sub.id}" ${!isKurikulum ? 'disabled' : ''}>
<option value="">Default (Wali Kelas)</option>
${guruArr.map(g => `<option value="${g.id}" ${sub.teacherId === g.id ? 'selected' : ''}>${AppConfig.escapeHtml(g.name)}</option>`).join('')}
</select>
${isKurikulum ? `
<button type="button" class="btn btn-outline btn-danger btn-sm btn-del-rombel-sub" data-del-sub="${sub.id}" title="Hapus dari rombel ini">
<i class="ph ph-trash"></i>
</button>
` : ''}
</div>
</div>
`;
}).join('');
containerEl.querySelectorAll('.mapel-select-input').forEach(sel => {
sel.onchange = (e) => {
const sid = e.target.dataset.subId;
editingSubjectTeachers[sid] = e.target.value;
};
});
containerEl.querySelectorAll('.btn-del-rombel-sub').forEach(btn => {
btn.onclick = () => {
const sid = btn.dataset.delSub;
delete editingSubjectTeachers[sid];
renderMapelList();
};
});
};
const btnAddSubToClass = document.getElementById('btn-add-subject-to-class');
if (btnAddSubToClass) {
btnAddSubToClass.onclick = () => {
const addSelect = document.getElementById('mapel-select-add');
const selectedSubId = addSelect ? addSelect.value : '';
if (!selectedSubId) {
alert('Pilih mata pelajaran yang ingin ditambahkan terlebih dahulu.');
return;
}
editingSubjectTeachers[selectedSubId] = (activeClass && activeClass.teacherId) || '';
renderMapelList();
};
}
container.querySelectorAll('[data-mapel-cls]').forEach(btn => {
btn.onclick = () => {
const c = classArr.find(x => x.id === btn.dataset.mapelCls);
if (!c) return;
activeClass = c;
editingSubjectTeachers = { ...(c.subjectTeachers || {}) };
document.getElementById('mapel-modal-title').textContent = `Mata Pelajaran & Guru Pengampu - Kelas ${c.name}`;
document.getElementById('mapel-cls-id').value = c.id;
renderMapelList();
document.getElementById('modal-mapel').classList.add('active');
};
});
container.querySelectorAll('[data-del-cls]').forEach(btn => {
btn.onclick = async () => {
const classId = btn.dataset.delCls;
const studentsInClass = await DB.getStudentsByClass(classId);
if (Object.keys(studentsInClass || {}).length > 0) {
alert('Tidak dapat menghapus kelas karena masih ada siswa yang terdaftar di dalamnya. Silakan pindahkan atau hapus siswa terlebih dahulu.');
return;
}
if (!confirm('Yakin ingin menghapus kelas ini secara permanen?')) return;
await DB.deleteClass(classId);
AdminPages.renderClasses(container);
};
});
container.querySelectorAll('[data-view-cls]').forEach(btn => {
btn.onclick = () => {
window.location.hash = `#/admin/students/${btn.dataset.viewCls}`;
};
});
document.getElementById('form-cls').onsubmit = async (e) => {
e.preventDefault();
const submitBtn = e.target.querySelector('button[type="submit"]') || e.target.querySelector('.btn-primary');
const originalHtml = submitBtn ? submitBtn.innerHTML : 'Simpan';
if (submitBtn) {
submitBtn.disabled = true;
submitBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
}
try {
const id = document.getElementById('cls-id').value || null;
const clsName = document.getElementById('cls-name').value.trim();
if (!clsName) {
alert('Nama kelas wajib diisi.');
return;
}
const newTeacherId = document.getElementById('cls-teacher').value || null;
const oldClass = id ? classArr.find(x => x.id === id) : null;
const oldTeacherId = oldClass ? oldClass.teacherId : null;
await DB.saveClass(id, {
name: clsName,
phase: AppConfig.getClassPhase({ name: clsName, id }),
teacherId: newTeacherId
});
App.closeModal('modal-cls');
AdminPages.renderClasses(container);
} catch (err) {
console.error('Gagal menyimpan kelas:', err);
alert('Gagal menyimpan kelas: ' + (err.message || 'Terjadi kesalahan sistem.'));
} finally {
if (submitBtn) {
submitBtn.disabled = false;
submitBtn.innerHTML = originalHtml;
}
}
};
document.getElementById('form-mapel').onsubmit = async (e) => {
e.preventDefault();
if (!isKurikulum) {
alert('Akses ditolak: Hanya tim kurikulum atau administrator yang berhak mengedit penugasan.');
return;
}
const id = document.getElementById('mapel-cls-id').value;
if (!id) return;
const submitBtn = e.target.querySelector('button[type="submit"]') || e.target.querySelector('.btn-primary');
const originalHtml = submitBtn ? submitBtn.innerHTML : 'Simpan Penugasan Rombel';
if (submitBtn) {
submitBtn.disabled = true;
submitBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
}
try {
await DB.saveClassSubjectTeachers(id, editingSubjectTeachers);
App.closeModal('modal-mapel');
AdminPages.renderClasses(container);
} catch (err) {
console.error('Gagal menyimpan penugasan rombel:', err);
alert('Gagal menyimpan penugasan rombel: ' + (err.message || 'Terjadi kesalahan sistem.'));
} finally {
if (submitBtn) {
submitBtn.disabled = false;
submitBtn.innerHTML = originalHtml;
}
}
};
const btnPromoCls = document.getElementById('btn-promo-cls');
if (btnPromoCls) {
btnPromoCls.onclick = () => {
document.getElementById('promo-from-cls').value = '';
document.getElementById('promo-to-cls').value = '';
document.getElementById('promo-students-tbody').innerHTML = '<tr><td colspan="4" class="text-center text-muted">Pilih kelas asal terlebih dahulu.</td></tr>';
document.getElementById('modal-promo').classList.add('active');
};
if (window.location.hash.includes('action=promo')) {
setTimeout(() => { btnPromoCls.click(); }, 150);
}
}
const promoFromSelect = document.getElementById('promo-from-cls');
if (promoFromSelect) {
promoFromSelect.onchange = () => {
const fromId = promoFromSelect.value;
const tbody = document.getElementById('promo-students-tbody');
if (!fromId) {
tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Pilih kelas asal terlebih dahulu.</td></tr>';
return;
}
const filteredStudents = studentArr.filter(s => s.classId === fromId && s.status !== 'Lulus' && s.status !== 'Keluar').sort((a,b) => (a.name || '').localeCompare(b.name || ''));
if (!filteredStudents.length) {
tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Tidak ada siswa aktif terdaftar di kelas ini.</td></tr>';
return;
}
tbody.innerHTML = filteredStudents.map(s => `
<tr>
<td><input type="checkbox" class="chk-promo-stu" data-stu-id="${s.id}" checked></td>
<td>${s.nis || s.nisn || '-'}</td>
<td><strong>${AppConfig.escapeHtml(s.name)}</strong></td>
<td><span class="badge badge-success">Siap Promosi</span></td>
</tr>
`).join('');
const selectAll = document.getElementById('promo-select-all');
if (selectAll) selectAll.checked = true;
};
}
const promoSelectAll = document.getElementById('promo-select-all');
if (promoSelectAll) {
promoSelectAll.onchange = (e) => {
document.querySelectorAll('.chk-promo-stu').forEach(chk => { chk.checked = e.target.checked; });
};
}
const formPromo = document.getElementById('form-promo');
if (formPromo) {
formPromo.onsubmit = async (e) => {
e.preventDefault();
const fromId = document.getElementById('promo-from-cls').value;
const toId = document.getElementById('promo-to-cls').value;
if (!fromId || !toId) return alert('Pilih kelas asal dan kelas tujuan.');
if (fromId === toId) return alert('Kelas tujuan tidak boleh sama dengan kelas asal.');
const selectedIds = [];
document.querySelectorAll('.chk-promo-stu:checked').forEach(chk => {
selectedIds.push(chk.dataset.stuId);
});
if (!selectedIds.length) return alert('Pilih setidaknya satu siswa untuk dipromosikan.');
const fromClsName = classArr.find(c => c.id === fromId)?.name || fromId;
const toClsName = toId === 'LULUS_ALUMNI' ? 'Lulus / Alumni' : (classArr.find(c => c.id === toId)?.name || toId);
if (!confirm(`Yakin ingin mempromosikan ${selectedIds.length} siswa dari ${fromClsName} ke ${toClsName}?`)) return;
const submitBtn = document.getElementById('btn-submit-promo');
submitBtn.disabled = true;
submitBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Memproses...';
try {
await DB.promoteStudentsBatch({
fromClassId: fromId,
toClassId: toId,
studentIds: selectedIds,
actorUid: Auth.currentUser.uid,
actorName: Auth.currentUser.displayName || Auth.currentUser.email || 'Admin/Kurikulum'
});
alert(`Sukses mempromosikan ${selectedIds.length} siswa ke ${toClsName}!`);
App.closeModal('modal-promo');
AdminPages.renderClasses(container);
} catch (err) {
alert('Gagal memproses promosi: ' + err.message);
submitBtn.disabled = false;
submitBtn.innerHTML = '<i class="ph ph-check"></i> Eksekusi Kenaikan Kelas';
}
};
}
},
async renderStudents(container, classId = 'all') {
const isAllMode = !classId || classId === 'all';
const [classes, allStudentData, users, nisInfo] = await Promise.all([
DB.getClasses(),
isAllMode ? DB.getAllStudents() : DB.getStudentsByClass(classId),
DB.getAllUsers(),
DB.getLastNisInfo ? DB.getLastNisInfo().catch(() => ({ lastNis: '-', nextNis: '-' })) : Promise.resolve({ lastNis: '-', nextNis: '-' })
]);
const classArr = DB.toArray(classes).filter(c => c && c.active !== false).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'id', { numeric: true }));
const classMap = classes || {};
const cls = !isAllMode ? classMap[classId] : null;
if (!isAllMode && !cls) {
container.innerHTML = '<div class="card"><p class="error-text">Kelas tidak ditemukan.</p></div>';
return;
}
if (isAllMode) {
Router.setTitle('Data Induk Siswa', 'Kelola seluruh biodata siswa aktif, penempatan rombel, status mutasi, serta ekspor Buku Induk.');
} else {
Router.setTitle(`Siswa kelas ${cls.name}`, 'Kelola data siswa dan hubungkan dengan akun orang tua.');
}
const canManageStu = AdminPages._canManage([AppConfig.ROLES.CURRICULUM, AppConfig.ROLES.STUDENT_AFFAIRS], ['WAKA_KURIKULUM', 'STAF_KURIKULUM', 'WAKA_KESISWAAN', 'STAF_KESISWAAN']);
const canViewClasses = typeof App !== 'undefined' && App.isRouteAllowed('#/admin/classes', Auth.currentRole);
const studentArr = DB.toArray(allStudentData).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'id'));
const ortuArr = DB.toArray(users).filter(u => u.role === AppConfig.ROLES.ORTU);
const getClassName = (cid) => (cid === 'ALUMNI' ? 'Alumni' : ((classMap[cid] && classMap[cid].name) || 'Belum Masuk Rombel'));
const getFilteredList = () => {
const q = (document.getElementById('search-student')?.value || '').trim().toLowerCase();
const clsFilter = document.getElementById('filter-stu-class')?.value || (isAllMode ? '' : classId);
const statusFilter = document.getElementById('filter-stu-status')?.value || (isAllMode ? 'ACTIVE' : 'ALL');
const genderFilter = document.getElementById('filter-gender')?.value || '';
return studentArr.filter(s => {
const matchSearch = !q || (s.name || '').toLowerCase().includes(q) || (s.nis || '').toLowerCase().includes(q) || (s.nisn || '').toLowerCase().includes(q) || (s.nik || '').toLowerCase().includes(q) || (s.id || '').toLowerCase().includes(q);
const matchClass = !clsFilter ? true : (clsFilter === 'UNMAPPED' ? !s.classId || !classMap[s.classId] : s.classId === clsFilter);
const isStuActive = AppConfig.isActiveStudent(s);
const matchStatus = statusFilter === 'ACTIVE' ? isStuActive : (statusFilter === 'INACTIVE' ? !isStuActive : true);
const matchGender = genderFilter ? s.gender === genderFilter : true;
return matchSearch && matchClass && matchStatus && matchGender;
});
};
const renderTable = () => {
const filtered = getFilteredList();
const rows = filtered.length ? filtered.map(s => {
const parent = ortuArr.find(p => p.id === s.parentId);
const isStuActive = AppConfig.isActiveStudent(s);
const statusText = s.status || (isStuActive ? 'Aktif' : 'Nonaktif');
const statusBadgeCls = isStuActive ? 'badge-success' : 'badge-warning';
return `
<tr>
<td><strong>${AppConfig.escapeHtml(s.nis || '-')}</strong><br><small class="text-muted">${AppConfig.escapeHtml(s.nisn || '-')}</small></td>
<td><strong>${AppConfig.escapeHtml(s.name)}</strong></td>
<td><span class="badge badge-outline">${AppConfig.escapeHtml(getClassName(s.classId))}</span></td>
<td>${s.gender === 'L' ? 'L' : s.gender === 'P' ? 'P' : '-'}</td>
<td><span class="badge ${statusBadgeCls}">${AppConfig.escapeHtml(statusText)}</span></td>
<td>${parent ? AppConfig.escapeHtml(parent.name) : '<span class="text-muted">Belum tertaut</span>'}</td>
${canManageStu ? `<td class="action-cell">
<button class="btn btn-outline btn-sm" data-edit-stu="${s.id}" title="Edit Biodata Siswa"><i class="ph ph-pencil-simple"></i></button>
<button class="btn btn-danger btn-sm" data-del-stu="${s.id}" title="Hapus Siswa"><i class="ph ph-trash"></i></button>
</td>` : ''}
</tr>
`;
}).join('') : `<tr><td colspan="${canManageStu ? 7 : 6}" class="text-center text-muted">Tidak ada data siswa ditemukan.</td></tr>`;
const mobileCards = filtered.length ? filtered.map((s, idx) => {
const isStuActive = AppConfig.isActiveStudent(s);
const statusText = s.status || (isStuActive ? 'Aktif' : 'Nonaktif');
const statusBadgeCls = isStuActive ? 'badge-success' : 'badge-warning';
return `
<div class="ummi-student-item">
<div class="ummi-student-item-top">
<div class="ummi-student-item-title">
<span class="ummi-student-num">${idx + 1}.</span>
<strong>${AppConfig.escapeHtml(s.name)}</strong>
</div>
<span class="badge ${statusBadgeCls}">${AppConfig.escapeHtml(statusText)}</span>
</div>
<div class="ummi-student-item-sub">
<span>NIS ${AppConfig.escapeHtml(s.nis || '-')} · ${AppConfig.escapeHtml(getClassName(s.classId))} · ${s.gender === 'L' ? 'L' : s.gender === 'P' ? 'P' : '-'}</span>
</div>
${canManageStu ? `
<div class="ummi-student-item-actions">
<button type="button" class="btn btn-outline btn-xs" data-edit-stu="${s.id}"><i class="ph ph-pencil-simple"></i> Edit</button>
<button type="button" class="btn btn-danger btn-xs" data-del-stu="${s.id}"><i class="ph ph-trash"></i> Hapus</button>
</div>
` : ''}
</div>
`;
}).join('') : '<p class="text-muted text-center empty-state-text">Tidak ada data siswa ditemukan.</p>';
const tbody = container.querySelector('#tbody-students');
if (tbody) tbody.innerHTML = rows;
const mobileList = container.querySelector('#mobile-students-list');
if (mobileList) mobileList.innerHTML = mobileCards;
const countEl = document.getElementById('stu-total-count');
if (countEl) countEl.textContent = `${filtered.length} siswa ditampilkan`;
container.querySelectorAll('[data-edit-stu]').forEach(btn => {
btn.onclick = () => {
const s = studentArr.find(x => x.id === btn.dataset.editStu);
if (!s) return;
document.getElementById('stu-modal-title').innerText = `Edit Siswa — ${s.name}`;
document.getElementById('stu-id').value = s.id;
document.getElementById('stu-class').value = s.classId || '';
document.getElementById('stu-nis').value = s.nis || '';
document.getElementById('stu-nisn').value = s.nisn || '';
document.getElementById('stu-nik').value = s.nik || '';
document.getElementById('stu-name').value = s.name || '';
document.getElementById('stu-gender').value = s.gender || 'L';
document.getElementById('stu-religion').value = s.religion || 'Islam';
document.getElementById('stu-birthplace').value = s.birthPlace || '';
document.getElementById('stu-birthdate').value = s.birthDate || '';
document.getElementById('stu-status').value = s.status || (AppConfig.isActiveStudent(s) ? 'Aktif' : 'Nonaktif');
document.getElementById('stu-origin').value = s.originSchool || s.previousEducation || '';
document.getElementById('stu-father').value = s.fatherName || '';
document.getElementById('stu-mother').value = s.motherName || '';
document.getElementById('stu-phone').value = s.parentPhone || s.phone || '';
document.getElementById('stu-address').value = s.address || '';
document.getElementById('stu-parent').value = s.parentId || '';
App.openModal('modal-stu');
};
});
container.querySelectorAll('[data-del-stu]').forEach(btn => {
btn.onclick = async () => {
if (!confirm('Yakin menghapus siswa ini?')) return;
await DB.deleteStudent(btn.dataset.delStu);
AdminPages.renderStudents(container, classId);
};
});
};
const classOpts = classArr.map(c => `<option value="${c.id}">${AppConfig.escapeHtml(c.name)}</option>`).join('');
const ortuOptions = ortuArr.map(p => `<option value="${p.id}">${AppConfig.escapeHtml(p.name)} (${AppConfig.escapeHtml(p.email || p.username || p.id)})</option>`).join('');
container.innerHTML = `
${(!isAllMode && canViewClasses) ? '<div class="toolbar-panel"><a href="#/admin/classes" class="btn btn-outline"><i class="ph ph-arrow-left"></i> Kembali ke kelas</a></div>' : ''}
<div class="card toolbar-panel">
<div class="toolbar-row stu-toolbar-row">
<div class="toolbar-controls stu-toolbar-controls">
<div class="search-box">
<i class="ph ph-magnifying-glass"></i>
<input type="text" id="search-student" placeholder="Cari nama, NIS, NISN, atau NIK...">
</div>
${isAllMode ? `<select id="filter-stu-class" class="toolbar-select"><option value="">Semua Kelas</option>${classOpts}<option value="UNMAPPED">Belum Masuk Rombel</option></select>` : ''}
<select id="filter-stu-status" class="toolbar-select">
<option value="ACTIVE" ${isAllMode ? 'selected' : ''}>Siswa Aktif</option>
<option value="INACTIVE">Mutasi / Lulus / Nonaktif</option>
<option value="ALL" ${!isAllMode ? 'selected' : ''}>Semua Status</option>
</select>
<select id="filter-gender" class="toolbar-select">
<option value="">Semua L/P</option>
<option value="L">Laki-laki</option>
<option value="P">Perempuan</option>
</select>
</div>
<div class="button-group stu-toolbar-actions">
<button type="button" class="btn btn-outline btn-sm" id="btn-export-stu-xls"><i class="ph ph-file-xls"></i> Unduh Excel</button>
${canManageStu ? '<button class="btn btn-primary btn-sm" id="btn-add-stu"><i class="ph ph-plus"></i> Tambah Siswa</button>' : ''}
</div>
</div>
</div>
<div class="card">
<div class="card-header">
<h3 class="card-title"><i class="ph ph-student"></i> Daftar Siswa</h3>
<div class="badge-group">
<span class="badge badge-primary"><i class="ph ph-hash"></i> NIS Terakhir: ${AppConfig.escapeHtml(nisInfo.lastNis || '-')}</span>
<span class="badge badge-outline">NIS Berikutnya: ${AppConfig.escapeHtml(nisInfo.nextNis || '-')}</span>
</div>
</div>
<div class="ummi-students-desktop table-responsive">
<table class="table"><thead><tr><th>NIS / NISN</th><th>Nama Siswa</th><th>Kelas</th><th>L/P</th><th>Status</th><th>Orang Tua</th>${canManageStu ? '<th class="table-col-md">Aksi</th>' : ''}</tr></thead>
<tbody id="tbody-students"></tbody></table>
</div>
<div class="ummi-students-mobile" id="mobile-students-list"></div>
<div class="card-body text-muted small" id="stu-total-count"></div>
</div>
<div class="modal-overlay" id="modal-stu">
<div class="modal modal-lg">
<div class="modal-header">
<h3 class="modal-title" id="stu-modal-title">Tambah siswa</h3>
<button class="btn-icon" data-close-modal="modal-stu"><i class="ph ph-x"></i></button>
</div>
<form id="form-stu">
<div class="modal-body">
<input type="hidden" id="stu-id">
<div class="form-split">
<div class="form-group"><label>Kelas / Rombel</label><select id="stu-class" required><option value="">— Pilih Kelas —</option>${classOpts}</select></div>
<div class="form-group"><label>Status Siswa</label><select id="stu-status"><option value="Aktif">Aktif</option><option value="Mutasi Keluar">Mutasi Keluar</option><option value="Lulus">Lulus</option><option value="Nonaktif">Nonaktif</option></select></div>
</div>
<div class="form-split">
<div class="form-group"><label>NIS</label><input id="stu-nis" required><small class="text-muted">NIS terakhir tercatat: <strong>${AppConfig.escapeHtml(nisInfo.lastNis || '-')}</strong> (berikutnya: ${AppConfig.escapeHtml(nisInfo.nextNis || '-')})</small></div>
<div class="form-group"><label>NISN (10 Digit)</label><input id="stu-nisn" inputmode="numeric" maxlength="10"></div>
</div>
<div class="form-split">
<div class="form-group"><label>NIK Siswa (16 Digit)</label><input id="stu-nik" inputmode="numeric" maxlength="16"></div>
<div class="form-group"><label>Nama Lengkap</label><input id="stu-name" required></div>
</div>
<div class="form-split">
<div class="form-group"><label>Jenis Kelamin</label><select id="stu-gender"><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></div>
<div class="form-group"><label>Agama</label><select id="stu-religion"><option value="Islam">Islam</option><option value="Kristen">Kristen</option><option value="Katolik">Katolik</option><option value="Hindu">Hindu</option><option value="Buddha">Buddha</option><option value="Konghucu">Konghucu</option></select></div>
</div>
<div class="form-split">
<div class="form-group"><label>Tempat Lahir</label><input id="stu-birthplace" placeholder="Contoh: Sidoarjo"></div>
<div class="form-group"><label>Tanggal Lahir (Password Awal: DDMMYYYY)</label><input type="date" id="stu-birthdate" required></div>
</div>
<div class="form-split">
<div class="form-group"><label>Sekolah Asal (TK/RA)</label><input id="stu-origin" placeholder="Contoh: TK ABA 1 Sedati"></div>
<div class="form-group"><label>No. HP / WA Orang Tua</label><input id="stu-phone" inputmode="numeric"></div>
</div>
<div class="form-split">
<div class="form-group"><label>Nama Ayah</label><input id="stu-father"></div>
<div class="form-group"><label>Nama Ibu</label><input id="stu-mother"></div>
</div>
<div class="form-group"><label>Alamat Lengkap</label><input id="stu-address" placeholder="Jalan, RT/RW, Desa/Kelurahan, Kecamatan"></div>
<div class="form-group"><label>Tautkan Akun Orang Tua (Opsional)</label><select id="stu-parent"><option value="">— Otomatis Akun Siswa (siswa[NIS]@musada.sch.id) —</option>${ortuOptions}</select></div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-stu">Batal</button>
<button type="submit" class="btn btn-primary">Simpan</button>
</div>
</form>
</div>
</div>
`;
renderTable();
document.getElementById('search-student').addEventListener('input', renderTable);
document.getElementById('filter-stu-class')?.addEventListener('change', renderTable);
document.getElementById('filter-stu-status')?.addEventListener('change', renderTable);
document.getElementById('filter-gender').addEventListener('change', renderTable);
const btnExportStu = document.getElementById('btn-export-stu-xls');
if (btnExportStu) {
btnExportStu.onclick = () => {
if (typeof XLSX === 'undefined') {
alert('Library Excel belum dimuat.');
return;
}
const list = getFilteredList();
if (!list.length) {
alert('Tidak ada data siswa untuk diekspor.');
return;
}
const rowsData = AppConfig.buildStudentDapodikExportRows ? AppConfig.buildStudentDapodikExportRows(list, classMap, { preserveOrder: true }) : list;
const ws = XLSX.utils.json_to_sheet(rowsData);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Data_Induk_Siswa');
XLSX.writeFile(wb, `Data_Induk_Siswa_${isAllMode ? 'Semua_Kelas' : (cls?.name || classId)}.xlsx`);
};
}
const btnAddStu = document.getElementById('btn-add-stu');
if (btnAddStu) btnAddStu.onclick = async () => {
document.getElementById('stu-modal-title').innerText = 'Tambah siswa';
document.getElementById('stu-id').value = '';
const selectedClassFilter = document.getElementById('filter-stu-class')?.value || (!isAllMode ? classId : '');
document.getElementById('stu-class').value = (selectedClassFilter && selectedClassFilter !== 'UNMAPPED') ? selectedClassFilter : '';
const nextNis = await DB.getNextNis();
document.getElementById('stu-nis').value = nextNis;
document.getElementById('stu-nisn').value = '';
document.getElementById('stu-nik').value = '';
document.getElementById('stu-name').value = '';
document.getElementById('stu-gender').value = 'L';
document.getElementById('stu-religion').value = 'Islam';
document.getElementById('stu-birthplace').value = '';
document.getElementById('stu-birthdate').value = '';
document.getElementById('stu-status').value = 'Aktif';
document.getElementById('stu-origin').value = '';
document.getElementById('stu-father').value = '';
document.getElementById('stu-mother').value = '';
document.getElementById('stu-phone').value = '';
document.getElementById('stu-address').value = '';
document.getElementById('stu-parent').value = '';
App.openModal('modal-stu');
};
document.getElementById('form-stu').onsubmit = async (e) => {
e.preventDefault();
const existingId = document.getElementById('stu-id').value;
const targetClassId = document.getElementById('stu-class').value || (!isAllMode ? classId : '');
if (!targetClassId) {
alert('Silakan pilih Kelas / Rombel siswa terlebih dahulu.');
return;
}
const nis = AppConfig.normalizeNis(document.getElementById('stu-nis').value);
const id = existingId || AppConfig.getStudentUid(nis);
const parentVal = document.getElementById('stu-parent').value;
const statusVal = document.getElementById('stu-status').value || 'Aktif';
const payload = {
classId: targetClassId,
nis: nis,
nisn: document.getElementById('stu-nisn').value.trim(),
nik: document.getElementById('stu-nik').value.trim(),
name: document.getElementById('stu-name').value.trim(),
gender: document.getElementById('stu-gender').value,
religion: document.getElementById('stu-religion').value,
birthPlace: document.getElementById('stu-birthplace').value.trim(),
birthDate: document.getElementById('stu-birthdate').value,
status: statusVal,
isActive: statusVal === 'Aktif',
originSchool: document.getElementById('stu-origin').value.trim(),
fatherName: document.getElementById('stu-father').value.trim(),
motherName: document.getElementById('stu-mother').value.trim(),
parentPhone: document.getElementById('stu-phone').value.trim(),
address: document.getElementById('stu-address').value.trim(),
...(parentVal ? { parentId: parentVal } : {})
};
try {
await DB.saveStudent(id, payload, { ensureAuth: true, isCreate: !existingId });
App.closeModal('modal-stu');
AdminPages.renderStudents(container, classId);
} catch (err) {
if (err && err.code === 'NIS_CONFLICT' && !existingId) {
const nextAvailable = await DB.allocateNextNisAtomic();
document.getElementById('stu-nis').value = nextAvailable;
if (confirm(`${err.message}\n\nGunakan NIS tersedia berikutnya (${nextAvailable}) dan simpan sekarang?`)) {
const retryId = AppConfig.getStudentUid(nextAvailable);
await DB.saveStudent(retryId, { ...payload, nis: nextAvailable }, { ensureAuth: true, isCreate: true });
App.closeModal('modal-stu');
AdminPages.renderStudents(container, classId);
}
return;
}
alert(err.message || 'Gagal menyimpan data siswa.');
}
};
},
async renderSubjects(container) {
Router.setTitle('Pemetaan Mapel & Guru', 'Kelola struktur mata pelajaran kurikulum dan pemetaan guru pengampu.');
const canManageSub = AdminPages._canManage([AppConfig.ROLES.CURRICULUM], ['WAKA_KURIKULUM', 'STAF_KURIKULUM']);
const [subjects, classes, users] = await Promise.all([DB.getSubjects(), DB.getClasses(), DB.getAllUsers()]);
const subArr = DB.toArray(subjects).sort((a, b) => (a.order || 0) - (b.order || 0));
const classArr = DB.toArray(classes);
const renderTable = () => {
const q = (document.getElementById('search-sub')?.value || '').toLowerCase();
const filtered = subArr.filter(s => {
const subCode = AppConfig.resolveSubjectCode(s).toLowerCase();
return (s.name || '').toLowerCase().includes(q) || subCode.includes(q);
});
const rows = filtered.length ? filtered.map(s => {
const assignedTeachers = [...new Set(classArr.map(c => c.subjectTeachers && c.subjectTeachers[s.id]).filter(Boolean))];
const assignedClassesCount = classArr.filter(c => c.subjectTeachers && c.subjectTeachers[s.id]).length;
const catMeta = AppConfig.getSubjectCategoryMeta(s.category);
const subCode = AppConfig.resolveSubjectCode(s);
let mappingInfo = '<span class="text-muted">Mengikuti Wali Kelas</span>';
if (s.id === 'SUB_BTQ' || assignedTeachers.includes('TIM_UMMI')) {
mappingInfo = '<strong>16 Rombel</strong> <small class="text-muted">(14 Guru Ummi Terpetakan per Rombel &amp; Level)</small>';
} else if (assignedTeachers.length > 0) {
const names = assignedTeachers.map(tid => (users[tid]?.name || tid).split(',')[0]).join(', ');
mappingInfo = `<strong>${assignedClassesCount} Rombel</strong> <small class="text-muted">(${AppConfig.escapeHtml(names)})</small>`;
}
return `
<tr>
<td>${s.order || '-'}</td>
<td><span class="badge badge-neutral sub-code-badge">${AppConfig.escapeHtml(subCode)}</span></td>
<td><strong>${AppConfig.escapeHtml(s.name)}</strong></td>
<td><span class="badge ${catMeta.badgeClass}">${AppConfig.escapeHtml(catMeta.label)}</span></td>
<td>${mappingInfo}</td>
${canManageSub ? `<td class="action-cell">
<button class="btn btn-outline btn-sm" data-edit-sub="${s.id}"><i class="ph ph-pencil-simple"></i></button>
<button class="btn btn-danger btn-sm" data-del-sub="${s.id}"><i class="ph ph-trash"></i></button>
</td>` : ''}
</tr>
`;
}).join('') : `<tr><td colspan="${canManageSub ? 6 : 5}" class="text-center text-muted">Belum ada mata pelajaran.</td></tr>`;
const tbody = container.querySelector('#tbody-subjects');
if (tbody) tbody.innerHTML = rows;
container.querySelectorAll('[data-edit-sub]').forEach(btn => {
btn.onclick = () => {
const s = subArr.find(x => x.id === btn.dataset.editSub);
if (s) AdminPages._openSubjectModal(s);
};
});
container.querySelectorAll('[data-del-sub]').forEach(btn => {
btn.onclick = async () => {
if (!confirm('Yakin menghapus mata pelajaran ini?')) return;
try {
await DB.deleteSubject(btn.dataset.delSub);
AdminPages.renderSubjects(container);
} catch (err) {
console.error('Gagal menghapus mata pelajaran:', err);
alert('Gagal menghapus: ' + (err.message || 'Terjadi kesalahan sistem.'));
}
};
});
};
container.innerHTML = `
<div class="card toolbar-panel">
<div class="toolbar-row">
<div class="toolbar-controls">
<div class="search-box">
<i class="ph ph-magnifying-glass"></i>
<input type="text" id="search-sub" placeholder="Cari mata pelajaran...">
</div>
</div>
${canManageSub ? `<div class="toolbar-actions">
<a href="#/admin/classes" class="btn btn-outline"><i class="ph ph-chalkboard-teacher"></i> Atur Pemetaan per Rombel</a>
<button class="btn btn-primary" id="btn-add-sub"><i class="ph ph-plus"></i> Tambah Mapel</button>
</div>` : ''}
</div>
</div>
<div class="card">
<div class="table-responsive">
<table class="table"><thead><tr><th class="table-col-sm">No</th><th>Kode</th><th>Nama Mata Pelajaran</th><th>Kategori</th><th>Guru Pengampu Terpetakan</th>${canManageSub ? '<th class="table-col-md">Aksi</th>' : ''}</tr></thead>
<tbody id="tbody-subjects"></tbody></table>
</div>
</div>
${AdminPages._subjectModal()}
`;
renderTable();
document.getElementById('search-sub').addEventListener('input', renderTable);
const btnAddSub = document.getElementById('btn-add-sub');
if (btnAddSub) btnAddSub.onclick = () => AdminPages._openSubjectModal(null, subArr.length + 1);
const subNameInput = document.getElementById('sub-name');
const subCodeInput = document.getElementById('sub-code');
if (subCodeInput && subNameInput) {
subCodeInput.addEventListener('input', () => {
subCodeInput.dataset.manual = subCodeInput.value.trim() ? '1' : '';
});
subNameInput.addEventListener('input', () => {
if (!subCodeInput.dataset.manual && !document.getElementById('sub-id').value) {
subCodeInput.value = AppConfig.resolveSubjectCode({ name: subNameInput.value });
}
});
}
document.getElementById('form-sub').onsubmit = async (e) => {
e.preventDefault();
const submitBtn = e.target.querySelector('button[type="submit"]') || e.target.querySelector('.btn-primary');
const originalHtml = submitBtn ? submitBtn.innerHTML : 'Simpan';
if (submitBtn) {
submitBtn.disabled = true;
submitBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
}
try {
const id = document.getElementById('sub-id').value || null;
const nameVal = document.getElementById('sub-name').value.trim();
if (!nameVal) {
alert('Nama mata pelajaran wajib diisi.');
return;
}
const rawCode = document.getElementById('sub-code')?.value || '';
const codeVal = AppConfig.normalizeSubjectCode(rawCode) || AppConfig.resolveSubjectCode({ name: nameVal });
const categoryVal = AppConfig.normalizeSubjectCategory(document.getElementById('sub-category').value);
await DB.saveSubject(id, {
name: nameVal,
code: codeVal,
category: categoryVal,
order: parseInt(document.getElementById('sub-order').value) || 1
});
App.closeModal('modal-sub');
AdminPages.renderSubjects(container);
} catch (err) {
console.error('Gagal menyimpan mata pelajaran:', err);
alert('Gagal menyimpan mata pelajaran: ' + (err.message || 'Terjadi kesalahan sistem.'));
} finally {
if (submitBtn) {
submitBtn.disabled = false;
submitBtn.innerHTML = originalHtml;
}
}
};
},
_subjectModal() {
const catOptions = Object.values(AppConfig.SUBJECT_CATEGORIES || {})
.sort((a, b) => (a.order || 0) - (b.order || 0))
.map(c => `<option value="${c.key}">${AppConfig.escapeHtml(c.label)}</option>`)
.join('');
return `
<div class="modal-overlay" id="modal-sub">
<div class="modal">
<div class="modal-header">
<h3 class="modal-title" id="sub-modal-title">Tambah mata pelajaran</h3>
<button class="btn-icon" data-close-modal="modal-sub"><i class="ph ph-x"></i></button>
</div>
<form id="form-sub">
<div class="modal-body">
<input type="hidden" id="sub-id">
<div class="form-group">
<label>Kategori</label>
<select id="sub-category" required>
${catOptions || '<option value="standar">Umum</option><option value="agama">Agama</option><option value="lokal">Muatan Lokal</option><option value="kekhasan">Kekhasan</option>'}
</select>
</div>
<div class="form-group">
<label>Nama Mata Pelajaran</label>
<input type="text" id="sub-name" required placeholder="Contoh: Matematika">
</div>
<div class="form-group">
<label>Kode / Singkatan Leger (Maks 6 Huruf)</label>
<input type="text" id="sub-code" maxlength="6" placeholder="Contoh: MTK (otomatis jika dikosongkan)">
</div>
<div class="form-group">
<label>Urutan (Opsional)</label>
<input type="number" id="sub-order" placeholder="Contoh: 1">
</div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-sub">Batal</button>
<button type="submit" class="btn btn-primary">Simpan</button>
</div>
</form>
</div>
</div>`;
},
_openSubjectModal(existing = null, nextOrder = 1) {
document.getElementById('sub-modal-title').innerText = existing ? 'Edit mata pelajaran' : 'Tambah mata pelajaran';
document.getElementById('sub-id').value = existing ? existing.id : '';
document.getElementById('sub-category').value = existing ? AppConfig.normalizeSubjectCategory(existing.category) : 'standar';
document.getElementById('sub-name').value = existing ? existing.name : '';
const codeInput = document.getElementById('sub-code');
if (codeInput) {
const existingCode = existing ? AppConfig.resolveSubjectCode(existing) : '';
codeInput.value = existingCode;
codeInput.dataset.manual = (existing && existing.code) ? '1' : '';
}
document.getElementById('sub-order').value = existing ? existing.order : nextOrder;
document.getElementById('modal-sub').classList.add('active');
},
async renderExtracurriculars(container) {
Router.setTitle('Ekstrakurikuler', 'Kelola daftar ekstrakurikuler sekolah dan pemetaan peserta resmi.');
const canManageEks = AdminPages._canManage([AppConfig.ROLES.STUDENT_AFFAIRS], ['WAKA_KESISWAAN', 'STAF_KESISWAAN']);
const [ekskuls, users, classes, allStudents, externalPayees] = await Promise.all([
DB.getExtracurriculars(),
DB.getAllUsers(),
DB.getClasses(),
DB.getAllStudents(),
DB.getExternalPayees ? DB.getExternalPayees().catch(() => ({})) : Promise.resolve({})
]);
const pembinaArr = AppConfig.getEkstraPembinaCandidates(users, externalPayees);
const classArr = DB.toArray(classes);
const studentArr = DB.toArray(allStudents);
const eksArr = DB.toArray(ekskuls).sort((a, b) => (a.order || 0) - (b.order || 0));
const rows = eksArr.length ? eksArr.map(e => {
const guru = pembinaArr.find(g => g.id === e.teacherId);
const studentCount = Object.keys(e.students || {}).length;
return `
<tr>
<td>${e.order || '-'}</td>
<td><strong>${AppConfig.escapeHtml(e.name)}</strong></td>
<td>${guru ? AppConfig.escapeHtml(guru.name) : '<span class="text-muted">Belum ada pembina</span>'}</td>
<td>${canManageEks ? `<button class="btn btn-outline btn-sm" data-manage-students="${e.id}"><i class="ph ph-users-three"></i> ${studentCount} Murid</button>` : `${studentCount} Murid`}</td>
${canManageEks ? `<td class="action-cell">
<button class="btn btn-outline btn-sm" data-edit-eks="${e.id}"><i class="ph ph-pencil-simple"></i></button>
<button class="btn btn-danger btn-sm" data-del-eks="${e.id}"><i class="ph ph-trash"></i></button>
</td>` : ''}
</tr>
`}).join('') : `<tr><td colspan="${canManageEks ? 5 : 4}" class="text-center text-muted">Belum ada ekstrakurikuler.</td></tr>`;
container.innerHTML = `
<div class="panel-callout panel-callout--primary section-spacer">
<div>
<h4 class="card-title info-banner"><i class="ph ph-info"></i> Alur Pengelolaan Ekstrakurikuler &amp; Pembina</h4>
<p class="soft-note">Halaman ini adalah <strong>satu-satunya pintu resmi (SSOT)</strong> untuk mengatur cabang ekstrakurikuler, jadwal latihan, peserta murid, serta menunjuk <strong>Guru Pembina</strong> (baik dari seluruh GTK/Guru/Ummi/Tendik maupun Pembina Eksternal). Guru atau pegawai yang ditunjuk di sini tetap mempertahankan menu dan presensi mandirinya sambil mendapatkan menu serta presensi pertemuan Ekstrakurikuler secara terpisah.</p>
</div>
</div>
<div class="card">
<div class="card-header">
<h3 class="card-title">Daftar Ekstrakurikuler</h3>
${canManageEks ? '<button class="btn btn-primary" id="btn-add-eks"><i class="ph ph-plus"></i> Tambah</button>' : ''}
</div>
<div class="table-responsive">
<table class="table"><thead><tr><th class="table-col-sm">No</th><th>Nama Ekstrakurikuler</th><th>Guru Pembina</th><th class="table-col-md">Jumlah Peserta</th>${canManageEks ? '<th class="table-col-md">Aksi</th>' : ''}</tr></thead>
<tbody>${rows}</tbody></table>
</div>
</div>
${AdminPages._extracurricularModal(pembinaArr)}
${AdminPages._extracurricularStudentsModal(classArr)}
`;
const btnAddEks = document.getElementById('btn-add-eks');
if (btnAddEks) btnAddEks.onclick = () => AdminPages._openExtracurricularModal(null, eksArr.length + 1);
container.querySelectorAll('[data-edit-eks]').forEach(btn => {
btn.onclick = () => {
const e = eksArr.find(x => x.id === btn.dataset.editEks);
if (e) AdminPages._openExtracurricularModal(e);
};
});
container.querySelectorAll('[data-manage-students]').forEach(btn => {
btn.onclick = () => {
const e = eksArr.find(x => x.id === btn.dataset.manageStudents);
if (e) AdminPages._openExtracurricularStudentsModal(e, studentArr, classArr, container);
};
});
container.querySelectorAll('[data-del-eks]').forEach(btn => {
btn.onclick = async () => {
if (!confirm('Yakin hapus ekstrakurikuler ini?')) return;
btn.disabled = true;
try {
await DB.deleteExtracurricular(btn.dataset.delEks);
AdminPages.renderExtracurriculars(container);
} catch (err) {
btn.disabled = false;
alert('Gagal menghapus ekstrakurikuler: ' + (err.message || 'Periksa izin akses database.'));
}
};
});
document.getElementById('form-eks').onsubmit = async (e) => {
e.preventDefault();
const submitBtn = e.target.querySelector('button[type="submit"]');
const id = document.getElementById('eks-id').value || null;
const existing = id ? ekskuls[id] : null;
if (submitBtn) {
submitBtn.disabled = true;
submitBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
}
try {
await DB.saveExtracurricular(id, {
name: document.getElementById('eks-name').value.trim(),
order: parseInt(document.getElementById('eks-order').value) || 1,
teacherId: document.getElementById('eks-teacher').value || null,
schedule: document.getElementById('eks-schedule').value.trim() || null,
students: existing ? (existing.students || null) : null
});
App.closeModal('modal-eks');
AdminPages.renderExtracurriculars(container);
} catch (err) {
alert('Gagal menyimpan ekstrakurikuler: ' + (err.message || 'Pastikan aturan database (Firebase Rules) mengizinkan akses unit Kesiswaan.'));
} finally {
if (submitBtn) {
submitBtn.disabled = false;
submitBtn.innerHTML = 'Simpan';
}
}
};
},
_extracurricularModal(guruArr) {
return `
<div class="modal-overlay" id="modal-eks">
<div class="modal">
<div class="modal-header">
<h3 class="modal-title" id="eks-modal-title">Tambah ekstrakurikuler</h3>
<button class="btn-icon" data-close-modal="modal-eks"><i class="ph ph-x"></i></button>
</div>
<form id="form-eks">
<div class="modal-body">
<input type="hidden" id="eks-id">
<div class="form-group">
<label>Nama ekstrakurikuler</label>
<input id="eks-name" required placeholder="Contoh: Hizbul Wathan (HW)">
</div>
<div class="form-group">
<label>Guru Pembina</label>
<select id="eks-teacher">
<option value="">-- Pilih Pembina (Opsional) --</option>
${guruArr.map(g => {
const roleDesc = g.isExternalPayee ? (g.jabatan || 'Pembina Eksternal') : AppConfig.getRoleLabel(g.role);
return `<option value="${g.id}">${AppConfig.escapeHtml(g.name)} (${AppConfig.escapeHtml(roleDesc)})</option>`;
}).join('')}
</select>
<small class="text-muted">Memuat seluruh GTK aktif &amp; Pembina Eksternal terdaftar sebagai sumber kebenaran tunggal (SSOT) pembina ekstrakurikuler.</small>
</div>
<div class="form-group">
<label>Jadwal Latihan</label>
<input id="eks-schedule" placeholder="Contoh: Jumat, 13.00 - 14.30">
</div>
<div class="form-group">
<label>Urutan tampil</label>
<input id="eks-order" type="number" min="1" value="1">
</div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-eks">Batal</button>
<button type="submit" class="btn btn-primary">Simpan</button>
</div>
</form>
</div>
</div>`;
},
_openExtracurricularModal(existing, nextOrder) {
document.getElementById('eks-modal-title').innerText = existing ? 'Edit ekstrakurikuler' : 'Tambah ekstrakurikuler';
document.getElementById('eks-id').value = existing ? existing.id : '';
document.getElementById('eks-name').value = existing ? existing.name : '';
document.getElementById('eks-teacher').value = existing ? (existing.teacherId || '') : '';
document.getElementById('eks-schedule').value = existing ? (existing.schedule || '') : '';
document.getElementById('eks-order').value = existing ? existing.order : (nextOrder || 1);
document.getElementById('modal-eks').classList.add('active');
},
_extracurricularStudentsModal(classArr) {
const classOpts = classArr.map(c => `<option value="${c.id}">${AppConfig.escapeHtml(c.name)}</option>`).join('');
return `
<div class="modal-overlay" id="modal-eks-students">
<div class="modal modal-lg">
<div class="modal-header">
<div>
<h3 class="modal-title" id="modal-eks-stu-title">Kelola Peserta Ekstrakurikuler</h3>
<p class="text-muted class-teaching-note" id="modal-eks-stu-sub">Pemetaan resmi murid peserta ekstrakurikuler (Data Kesiswaan)</p>
</div>
<button class="btn-icon" data-close-modal="modal-eks-students"><i class="ph ph-x"></i></button>
</div>
<div class="modal-body">
<input type="hidden" id="modal-eks-stu-id">
<div class="eks-students-filter-row">
<select id="modal-eks-class-filter" class="mapel-select-input">
<option value="">— Semua Kelas —</option>
${classOpts}
</select>
<input type="text" id="modal-eks-search" placeholder="Cari nama murid atau NIS..." class="mapel-select-input">
<span class="eks-badge-counter" id="modal-eks-count">0 Murid Terpilih</span>
</div>
<div class="card-actions-row">
<button type="button" class="btn btn-outline btn-sm" id="btn-eks-select-all"><i class="ph ph-check-square"></i> Pilih Semua Tampil</button>
<button type="button" class="btn btn-outline btn-sm" id="btn-eks-deselect-all"><i class="ph ph-square"></i> Batalkan Semua Tampil</button>
</div>
<div class="eks-students-list" id="modal-eks-students-list"></div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-eks-students">Batal</button>
<button type="button" class="btn btn-primary" id="btn-save-eks-students"><i class="ph ph-floppy-disk"></i> Simpan Daftar Peserta</button>
</div>
</div>
</div>`;
},
_openExtracurricularStudentsModal(ekskul, studentArr, classArr, container) {
document.getElementById('modal-eks-stu-id').value = ekskul.id;
document.getElementById('modal-eks-stu-title').innerText = `Kelola Peserta: ${ekskul.name}`;
const selectedMap = { ...(ekskul.students || {}) };
const classMap = classArr.reduce((acc, c) => { acc[c.id] = c.name; return acc; }, {});
const updateCount = () => {
const cnt = Object.keys(selectedMap).length;
document.getElementById('modal-eks-count').innerText = `${cnt} Murid Terpilih`;
};
const renderList = () => {
const filterClass = document.getElementById('modal-eks-class-filter').value;
const searchVal = document.getElementById('modal-eks-search').value.toLowerCase().trim();
const filtered = studentArr.filter(s => {
if (filterClass && s.classId !== filterClass) return false;
if (searchVal) {
const matchName = (s.name || '').toLowerCase().includes(searchVal);
const matchNis = (s.nis || '').includes(searchVal) || (s.nisn || '').includes(searchVal);
if (!matchName && !matchNis) return false;
}
return true;
});
const listCont = document.getElementById('modal-eks-students-list');
if (!filtered.length) {
listCont.innerHTML = '<p class="text-muted class-teaching-note">Tidak ada murid yang cocok dengan filter.</p>';
return;
}
listCont.innerHTML = filtered.map(s => {
const isChecked = !!selectedMap[s.id];
const className = classMap[s.classId] || s.classId || '-';
const idLabel = AppConfig.formatStudentIdentity(s.nis, s.nisn);
return `
<label class="eks-student-item">
<input type="checkbox" data-student-id="${s.id}" ${isChecked ? 'checked' : ''}>
<div class="eks-student-meta">
<span class="eks-student-name">${AppConfig.escapeHtml(s.name)}</span>
<span class="eks-student-sub">${AppConfig.escapeHtml(className)} · ${idLabel}</span>
</div>
</label>
`;
}).join('');
listCont.querySelectorAll('input[type="checkbox"]').forEach(chk => {
chk.onchange = (ev) => {
const sid = ev.target.dataset.studentId;
if (ev.target.checked) {
selectedMap[sid] = true;
} else {
delete selectedMap[sid];
}
updateCount();
};
});
};
document.getElementById('modal-eks-class-filter').value = '';
document.getElementById('modal-eks-search').value = '';
document.getElementById('modal-eks-class-filter').onchange = renderList;
document.getElementById('modal-eks-search').oninput = renderList;
document.getElementById('btn-eks-select-all').onclick = () => {
document.querySelectorAll('#modal-eks-students-list input[type="checkbox"]').forEach(chk => {
chk.checked = true;
selectedMap[chk.dataset.studentId] = true;
});
updateCount();
};
document.getElementById('btn-eks-deselect-all').onclick = () => {
document.querySelectorAll('#modal-eks-students-list input[type="checkbox"]').forEach(chk => {
chk.checked = false;
delete selectedMap[chk.dataset.studentId];
});
updateCount();
};
document.getElementById('btn-save-eks-students').onclick = async () => {
const btn = document.getElementById('btn-save-eks-students');
btn.disabled = true;
btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
try {
const cleanStudents = Object.keys(selectedMap).length ? selectedMap : null;
const prevStudents = ekskul.students || {};
const allAffected = new Set([...Object.keys(prevStudents), ...Object.keys(selectedMap)]);
const updates = {};
updates[`extracurriculars/${ekskul.id}/students`] = cleanStudents;
allAffected.forEach(sid => {
if (selectedMap[sid]) {
updates[`students/${sid}/extracurriculars/${ekskul.id}`] = true;
} else {
updates[`students/${sid}/extracurriculars/${ekskul.id}`] = null;
}
});
await db.ref().update(updates);
App.closeModal('modal-eks-students');
AdminPages.renderExtracurriculars(container);
} catch (err) {
alert('Gagal menyimpan daftar peserta: ' + (err.message || 'Periksa izin akses database.'));
} finally {
btn.disabled = false;
btn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Daftar Peserta';
}
};
updateCount();
renderList();
document.getElementById('modal-eks-students').classList.add('active');
},
async renderAttendance(container) {
Router.setTitle('Rekap Presensi GTK', 'Monitoring presensi harian dan rekapitulasi kehadiran bahan penggajian.');
const canReviewAppeal = AdminPages._canManage([AppConfig.ROLES.PERSONNEL], ['WAKA_HUMAS_PERSONALIA', 'STAF_HUMAS_PERSONALIA']);
const today = new Date();
const pad = (n) => String(n).padStart(2, '0');
const defaultDate = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
const settings = await DB.getSettings();
const [allUsers, directoryData] = await Promise.all([
DB.getAllUsers(),
DB._readCollection ? DB._readCollection('personnel/directory', {}) : Promise.resolve({})
]);
const teacherArr = DB.toArray(allUsers).filter(u => AppConfig.isTeacher(u) || AppConfig.isGTK(u));
const dirList = DB.toArray(directoryData);
const dirMap = {};
dirList.forEach(d => {
if (d.userId) dirMap[d.userId] = d;
const cleanName = (d.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
if (cleanName) dirMap[cleanName] = d;
});
const getEmployeeNbm = (u) => {
const cleanName = (u.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const match = dirMap[u.id] || dirMap[cleanName];
return (match && (match.nbm || match.nuptk)) || u.nbm || u.nuptk || u.nip || '-';
};
const getEmployeePos = (u) => {
const cleanName = (u.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const match = dirMap[u.id] || dirMap[cleanName];
return (match && match.position) || u.position || (AppConfig.isPureGuruUmmi(u) ? 'Guru Ummi' : (u.role === 'tendik' ? 'Tenaga Kependidikan' : 'Guru'));
};
const calcCutoff = (refD) => AppConfig.getPayrollCutoffRange(refD, settings.attendanceRules);
const defaultPeriodKey = AppConfig.getDefaultSalaryPeriodKey ? AppConfig.getDefaultSalaryPeriodKey(today) : '';
const cutoffCfg = AppConfig.getPayrollCutoffConfig ? AppConfig.getPayrollCutoffConfig(settings.attendanceRules) : { startDay: 29, endDay: 28 };
const hashQueryStr = window.location.hash.split('?')[1] || '';
const hashParams = new URLSearchParams(hashQueryStr);
const reqTab = hashParams.get('tab');
const reqDate = hashParams.get('date');
let activeTab = reqTab === 'daily' ? 'daily' : 'payroll';
let currentCutoff = (defaultPeriodKey && AppConfig.getPayrollCutoffRangeFromPeriodKey)
? AppConfig.getPayrollCutoffRangeFromPeriodKey(defaultPeriodKey, settings.attendanceRules)
: calcCutoff(today);
let selectedDailyDate = (reqDate && /^\d{4}-\d{2}-\d{2}$/.test(reqDate)) ? reqDate : defaultDate;
const renderContent = async () => {
const [dailyAttData, rangeAttData] = await Promise.all([
DB.getTeacherAttendanceByDate(selectedDailyDate),
DB.getTeacherAttendanceRange(currentCutoff.startStr, currentCutoff.endStr)
]);
const gtkCalSummary = AppConfig.summarizePayrollAttendanceRange({
startStr: currentCutoff.startStr,
endStr: currentCutoff.endStr,
attendanceRules: settings.attendanceRules,
rangeAttData: {},
isUmmi: false
});
const ummiCalSummary = AppConfig.summarizePayrollAttendanceRange({
startStr: currentCutoff.startStr,
endStr: currentCutoff.endStr,
attendanceRules: settings.attendanceRules,
rangeAttData: {},
isUmmi: true
});
const totalWorkDays = gtkCalSummary.workDays;
const workDaysDisplay = ummiCalSummary.workDays !== totalWorkDays
? `${totalWorkDays} hari (Ummi: ${ummiCalSummary.workDays})`
: `${totalWorkDays} hari`;
const recapRows = teacherArr.map((g, idx) => {
const empAttSummary = AppConfig.summarizePayrollAttendanceRange({
startStr: currentCutoff.startStr,
endStr: currentCutoff.endStr,
attendanceRules: settings.attendanceRules,
rangeAttData,
user: g,
userId: g.id
});
return {
idx: idx + 1,
id: g.id,
name: g.name,
nbm: getEmployeeNbm(g),
position: getEmployeePos(g),
workDays: empAttSummary.workDays,
onTime: empAttSummary.onTime,
late: empAttSummary.late,
totalHadir: empAttSummary.totalHadir,
pct: empAttSummary.pct
};
});
const avgPct = recapRows.length ? Math.round(recapRows.reduce((acc, r) => acc + r.pct, 0) / recapRows.length) : 100;
const totalLateAll = recapRows.reduce((acc, r) => acc + r.late, 0);
const teacherDailyRows = teacherArr.map(g => {
const att = dailyAttData[g.id] || {};
const isUmmi = AppConfig.isPureGuruUmmi(g);
const sched = AppConfig.getAttendanceSchedule ? AppConfig.getAttendanceSchedule(settings.attendanceRules, isUmmi, selectedDailyDate, att) : null;
const isOfficialDuty = att.status === 'official_duty' || att.leave_type === 'dinas';
const status = att.time_in ? (att.time_out ? 'Selesai' : 'Datang') : (isOfficialDuty ? 'Tugas Dinas' : (att.status || (sched && sched.isOff ? 'Libur' : 'Belum hadir')));
const statusBadgeCls = (att.time_in || isOfficialDuty) ? 'badge-success' : ((sched && sched.isOff) ? 'badge-outline' : 'badge-warning');
const timeIn = att.time_in || '-';
const timeOut = att.time_out || '-';
let lateBadge = '';
if (att.time_in && sched) {
const isLate = AppConfig.isAttendanceLate ? AppConfig.isAttendanceLate(att.time_in, sched, att) : false;
if (att.late_reason) {
if (att.appeal_status === 'approved') {
lateBadge = ` <span class="badge badge-success"><i class="ph ph-check"></i> Tepat Waktu (Ditoleransi)</span><br><small class="text-success att-appeal-note">Alasan: "${AppConfig.escapeHtml(att.late_reason)}" · ACC: ${AppConfig.escapeHtml(att.appeal_reviewed_by || 'Personalia')}</small>${canReviewAppeal ? ` <button type="button" class="btn btn-link btn-xs btn-appeal-action att-appeal-reopen" data-action="reopen" data-date="${selectedDailyDate}" data-uid="${g.id}" data-name="${AppConfig.escapeHtml(g.name)}">(Ubah)</button>` : ''}`;
} else if (att.appeal_status === 'rejected') {
lateBadge = ` <span class="badge badge-danger"><i class="ph ph-x"></i> Terlambat (Banding Ditolak)</span><br><small class="text-danger att-appeal-note">Alasan: "${AppConfig.escapeHtml(att.late_reason)}" · Tolak: ${AppConfig.escapeHtml(att.appeal_note || '-')}</small>${canReviewAppeal ? ` <button type="button" class="btn btn-link btn-xs btn-appeal-action att-appeal-reopen" data-action="reopen" data-date="${selectedDailyDate}" data-uid="${g.id}" data-name="${AppConfig.escapeHtml(g.name)}">(Ubah)</button>` : ''}`;
} else {
lateBadge = ` <span class="badge badge-warning"><i class="ph ph-clock"></i> Terlambat (Banding Menunggu)</span><br><small class="text-warning att-appeal-note">Alasan: "${AppConfig.escapeHtml(att.late_reason)}"</small>${canReviewAppeal ? `<div class="att-appeal-actions"><button type="button" class="btn btn-xs btn-success btn-appeal-action" data-action="approve" data-date="${selectedDailyDate}" data-uid="${g.id}" data-name="${AppConfig.escapeHtml(g.name)}"><i class="ph ph-check"></i> Terima</button><button type="button" class="btn btn-xs btn-danger btn-appeal-action" data-action="reject" data-date="${selectedDailyDate}" data-uid="${g.id}" data-name="${AppConfig.escapeHtml(g.name)}"><i class="ph ph-x"></i> Tolak</button></div>` : ''}`;
}
} else {
lateBadge = isLate ? ' <span class="badge badge-warning">Terlambat</span>' : ' <span class="badge badge-success">Tepat Waktu</span>';
}
}
const proofBtn = AppConfig.renderAttendanceProofButtonsHtml(att, {
ownerLabel: g.name,
dateLabel: `(${selectedDailyDate})`,
buttonClass: 'btn btn-outline btn-sm mk-preview-btn',
emptyHtml: '<span class="text-muted">Tidak ada bukti</span>',
singleLabel: 'Lihat bukti'
});
return `
<tr>
<td><strong>${AppConfig.escapeHtml(g.name)}</strong><br><small class="text-muted">NBM: ${getEmployeeNbm(g)} · ${getEmployeePos(g)}</small></td>
<td><span class="badge ${statusBadgeCls}">${status}</span>${lateBadge}</td>
<td>${timeIn}</td>
<td>${timeOut}</td>
<td>${proofBtn}</td>
</tr>
`;
}).join('') || '<tr><td colspan="5" class="text-center text-muted">Belum ada data presensi guru.</td></tr>';
const recapTableRows = recapRows.map(r => `
<tr>
<td>${r.idx}</td>
<td><strong>${AppConfig.escapeHtml(r.name)}</strong></td>
<td>${r.nbm}</td>
<td>${AppConfig.escapeHtml(r.position)}</td>
<td class="text-center">${r.workDays}</td>
<td class="text-center text-success"><strong>${r.onTime}</strong></td>
<td class="text-center ${r.late > 0 ? 'text-warning' : ''}">${r.late}</td>
<td class="text-center"><strong>${r.totalHadir}</strong></td>
<td class="text-center"><span class="badge ${r.pct >= 90 ? 'badge-success' : (r.pct >= 75 ? 'badge-warning' : 'badge-danger')}">${r.pct}%</span></td>
</tr>
`).join('') || '<tr><td colspan="9" class="text-center text-muted">Belum ada data rekapitulasi.</td></tr>';
container.innerHTML = `
<div class="card" style="margin-bottom:16px;">
<div class="payroll-recap-header">
<div>
<h3 class="card-title" style="margin:0;">Pantau Disiplin GTK & Rekap Penggajian</h3>
<p class="text-muted" style="margin:4px 0 0 0;">Monitoring kehadiran guru & karyawan serta rekapitulasi presensi bahan penggajian cutoff tanggal ${cutoffCfg.startDay} s/d ${cutoffCfg.endDay}.</p>
</div>
<div class="payroll-filter-bar">
<button class="btn btn-outline btn-sm" id="btn-export-payroll"><i class="ph ph-file-csv"></i> Ekspor Data Penggajian (TSV)</button>
<button class="btn btn-outline btn-sm" id="btn-print-recap"><i class="ph ph-printer"></i> Cetak Rekap</button>
</div>
</div>
<div class="payroll-tab-nav">
<button class="payroll-tab-btn ${activeTab === 'payroll' ? 'active' : ''}" id="tab-btn-payroll"><i class="ph ph-calculator"></i> Rekap Bahan Penggajian (Cutoff ${cutoffCfg.startDay} - ${cutoffCfg.endDay})</button>
<button class="payroll-tab-btn ${activeTab === 'daily' ? 'active' : ''}" id="tab-btn-daily"><i class="ph ph-calendar-check"></i> Presensi Harian GTK</button>
</div>
</div>
${activeTab === 'payroll' ? `
<div class="payroll-stat-grid">
<div class="payroll-stat-card">
<span class="payroll-stat-label">Total GTK Terdaftar</span>
<span class="payroll-stat-val">${teacherArr.length}</span>
</div>
<div class="payroll-stat-card">
<span class="payroll-stat-label">Hari Kerja Efektif</span>
<span class="payroll-stat-val">${workDaysDisplay}</span>
</div>
<div class="payroll-stat-card">
<span class="payroll-stat-label">Rata-rata Disiplin</span>
<span class="payroll-stat-val text-success">${avgPct}%</span>
</div>
<div class="payroll-stat-card">
<span class="payroll-stat-label">Total Keterlambatan</span>
<span class="payroll-stat-val ${totalLateAll > 0 ? 'text-warning' : ''}">${totalLateAll} kali</span>
</div>
</div>
<div class="card" style="margin-bottom:20px;">
<div class="card-header">
<div>
<h3 class="card-title">Rekapitulasi Presensi Bahan Penggajian</h3>
<p class="text-muted" style="margin:4px 0 0 0; font-size:12px;">Periode Cutoff: <strong>${currentCutoff.startStr}</strong> s/d <strong>${currentCutoff.endStr}</strong></p>
</div>
<div class="payroll-filter-bar">
<div class="form-group" style="margin:0;">
<label style="font-size:11px; margin-bottom:2px; display:block;">Mulai Cutoff (${cutoffCfg.startDay})</label>
<input type="date" id="input-cutoff-start" value="${currentCutoff.startStr}" class="form-control" style="font-size:12px; padding:4px 8px;">
</div>
<div class="form-group" style="margin:0;">
<label style="font-size:11px; margin-bottom:2px; display:block;">Selesai Cutoff (${cutoffCfg.endDay})</label>
<input type="date" id="input-cutoff-end" value="${currentCutoff.endStr}" class="form-control" style="font-size:12px; padding:4px 8px;">
</div>
<button class="btn btn-primary btn-sm" id="btn-apply-cutoff" style="align-self:flex-end;"><i class="ph ph-magnifying-glass"></i> Terapkan</button>
</div>
</div>
<div class="table-responsive">
<table class="table" id="table-payroll-recap">
<thead>
<tr>
<th style="width:40px;">No</th>
<th>Nama Pegawai</th>
<th>NBM / NUPTK</th>
<th>Jabatan</th>
<th class="text-center">Hari Kerja</th>
<th class="text-center">Tepat Waktu</th>
<th class="text-center">Terlambat</th>
<th class="text-center">Total Hadir</th>
<th class="text-center">% Disiplin</th>
</tr>
</thead>
<tbody>${recapTableRows}</tbody>
</table>
</div>
</div>
` : `
<div class="card">
<div class="card-header">
<div>
<h3 class="card-title">Presensi Harian GTK</h3>
<p class="text-muted" style="margin:4px 0 0 0; font-size:12px;">Pilih tanggal untuk melihat detail kedatangan dan jam pulang.</p>
</div>
<div class="form-group" style="margin:0; min-width:200px;">
<input id="attendance-date-picker" type="date" value="${selectedDailyDate}" class="form-control">
</div>
</div>
<div class="table-responsive">
<table class="table">
<thead><tr><th>Nama Pegawai</th><th>Status</th><th>Datang</th><th>Pulang</th><th>Bukti</th></tr></thead>
<tbody>${teacherDailyRows}</tbody>
</table>
</div>
</div>
`}
`;
const tabPayroll = document.getElementById('tab-btn-payroll');
const tabDaily = document.getElementById('tab-btn-daily');
if (tabPayroll) tabPayroll.onclick = () => { activeTab = 'payroll'; renderContent(); };
if (tabDaily) tabDaily.onclick = () => { activeTab = 'daily'; renderContent(); };
const btnApplyCutoff = document.getElementById('btn-apply-cutoff');
if (btnApplyCutoff) {
btnApplyCutoff.onclick = () => {
const s = document.getElementById('input-cutoff-start').value;
const e = document.getElementById('input-cutoff-end').value;
if (s && e) {
const parsedS = AppConfig.parseLocalDateStr ? AppConfig.parseLocalDateStr(s) : new Date(`${s}T00:00:00`);
const parsedE = AppConfig.parseLocalDateStr ? AppConfig.parseLocalDateStr(e) : new Date(`${e}T00:00:00`);
currentCutoff = { startStr: s, endStr: e, sD: parsedS, eD: parsedE };
renderContent();
}
};
}
const datePicker = document.getElementById('attendance-date-picker');
if (datePicker) {
datePicker.onchange = () => {
selectedDailyDate = datePicker.value || defaultDate;
renderContent();
};
}
const btnExport = document.getElementById('btn-export-payroll');
if (btnExport) {
btnExport.onclick = () => {
const headers = ['No', 'Nama Pegawai', 'NBM', 'Jabatan', 'Hari Kerja', 'Tepat Waktu', 'Terlambat', 'Total Hadir', 'Persen Disiplin'];
const lines = [headers.join('	')];
recapRows.forEach(r => {
lines.push([r.idx, r.name, r.nbm, r.position, r.workDays, r.onTime, r.late, r.totalHadir, `${r.pct}%`].join('	'));
});
const blob = new Blob([lines.join('\n')], { type: 'text/tab-separated-values;charset=utf-8;' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = `Rekap_Presensi_Penggajian_${currentCutoff.startStr}_sd_${currentCutoff.endStr}.tsv`;
a.click();
URL.revokeObjectURL(url);
};
}
const btnPrint = document.getElementById('btn-print-recap');
if (btnPrint) {
btnPrint.onclick = () => {
const kepsek = AppConfig.getHeadmasterProfile(settings, allUsers, directoryData);
const wakaPers = AppConfig.getUnitLeaderProfile('WAKA_HUMAS_PERSONALIA', allUsers, directoryData, settings);
const sigHtml = AppConfig.getOfficialSignaturesHtml({
left: { role: 'Kepala Sekolah', name: kepsek.name, nbm: kepsek.nbm, label: kepsek.label },
right: { role: 'Waka Humas & Personalia', name: wakaPers.name, nbm: wakaPers.nbm, label: wakaPers.label },
dateText: AppConfig.formatDateLongId(new Date())
});
if (activeTab === 'daily') {
const dailyTrs = teacherArr.map((g, i) => {
const att = dailyAttData[g.id] || {};
const isUmmi = AppConfig.isPureGuruUmmi(g);
const sched = AppConfig.getAttendanceSchedule ? AppConfig.getAttendanceSchedule(settings.attendanceRules, isUmmi, selectedDailyDate, att) : null;
const isOfficialDuty = att.status === 'official_duty' || att.leave_type === 'dinas';
const status = att.time_in ? (att.time_out ? 'Selesai' : 'Datang') : (isOfficialDuty ? 'Tugas Dinas' : (att.status || (sched && sched.isOff ? 'Libur' : 'Belum hadir')));
let ket = '-';
if (att.time_in && sched) {
const isLate = AppConfig.isAttendanceLate ? AppConfig.isAttendanceLate(att.time_in, sched, att) : false;
if (att.appeal_status === 'approved') ket = 'Tepat Waktu (Dispensasi)';
else if (att.appeal_status === 'rejected') ket = 'Terlambat (Banding Ditolak)';
else ket = isLate ? 'Terlambat' : 'Tepat Waktu';
}
return `<tr><td class="c">${i + 1}</td><td>${AppConfig.escapeHtml(g.name)}</td><td>${AppConfig.escapeHtml(getEmployeeNbm(g))}</td><td>${AppConfig.escapeHtml(getEmployeePos(g))}</td><td class="c">${AppConfig.escapeHtml(status)}</td><td class="c">${AppConfig.escapeHtml(att.time_in || '-')}</td><td class="c">${AppConfig.escapeHtml(att.time_out || '-')}</td><td>${AppConfig.escapeHtml(ket)}</td></tr>`;
}).join('');
const bodyHtml = `<table class="official-print-table"><thead><tr><th class="c">No</th><th>Nama Pegawai</th><th>NBM / NUPTK</th><th>Jabatan</th><th class="c">Status</th><th class="c">Datang</th><th class="c">Pulang</th><th>Keterangan</th></tr></thead><tbody>${dailyTrs}</tbody></table>`;
AppConfig.openOfficialPrintWindow({
title: 'LAPORAN PRESENSI HARIAN GTK — SD MUHAMMADIYAH 1 SEDATI',
subtitle: `Tanggal: ${AppConfig.formatDateLongId(selectedDailyDate)} · Total Pegawai: ${teacherArr.length} GTK`,
bodyHtml,
signaturesHtml: sigHtml
});
return;
}
const recapTrs = recapRows.map((r) => `<tr><td class="c">${r.idx}</td><td>${AppConfig.escapeHtml(r.name)}</td><td>${AppConfig.escapeHtml(r.nbm)}</td><td>${AppConfig.escapeHtml(r.position)}</td><td class="c">${r.workDays}</td><td class="c">${r.onTime}</td><td class="c">${r.late}</td><td class="c"><strong>${r.totalHadir}</strong></td><td class="c"><strong>${r.pct}%</strong></td></tr>`).join('');
const bodyHtml = `<table class="official-print-table"><thead><tr><th class="c">No</th><th>Nama Pegawai</th><th>NBM / NUPTK</th><th>Jabatan</th><th class="c">Hari Kerja</th><th class="c">Tepat Waktu</th><th class="c">Terlambat</th><th class="c">Total Hadir</th><th class="c">% Disiplin</th></tr></thead><tbody>${recapTrs}</tbody></table>`;
const periodStartTxt = AppConfig.formatDateLongId(currentCutoff.startStr) || currentCutoff.startStr;
const periodEndTxt = AppConfig.formatDateLongId(currentCutoff.endStr) || currentCutoff.endStr;
AppConfig.openOfficialPrintWindow({
title: 'REKAPITULASI PRESENSI BAHAN PENGGAJIAN GTK — SD MUHAMMADIYAH 1 SEDATI',
subtitle: `Periode Cutoff: ${periodStartTxt} s/d ${periodEndTxt} · Hari Kerja Efektif: ${workDaysDisplay} · Rata-rata Disiplin: ${avgPct}%`,
bodyHtml,
signaturesHtml: sigHtml
});
};
}
container.querySelectorAll('.btn-appeal-action').forEach(btn => {
btn.onclick = async () => {
const action = btn.dataset.action;
const date = btn.dataset.date;
const uid = btn.dataset.uid;
const name = btn.dataset.name;
const reviewer = Auth.userData?.name || Auth.currentUser?.displayName || 'Waka Personalia';
if (action === 'approve' || action === 'reject') {
const isApprove = action === 'approve';
const defaultNote = isApprove ? 'Toleransi disetujui Waka Personalia' : 'Alasan keterlambatan tidak memenuhi syarat dispensasi';
const promptTitle = isApprove
? `Terima Banding Kehadiran: ${name} (${date})\nMasukkan catatan dispensasi / alasan persetujuan:`
: `Tolak Banding Kehadiran: ${name} (${date})\nMasukkan alasan penolakan:`;
const note = prompt(promptTitle, defaultNote);
if (note === null) return;
btn.disabled = true;
const savedNote = note.trim() || defaultNote;
const decisionStatus = isApprove ? 'approved' : 'rejected';
await DB.saveTeacherAttendance(date, uid, {
appeal_status: decisionStatus,
appeal_note: savedNote,
appeal_reviewed_by: reviewer,
appeal_reviewed_at: new Date().toISOString()
});
if (typeof NotificationService !== 'undefined') {
void NotificationService.notifyAttendanceAppealResult({
teacherId: uid,
dateStr: date,
decision: decisionStatus,
note: savedNote,
reviewerName: reviewer
});
}
await renderContent();
} else if (action === 'reopen') {
if (confirm(`Kembalikan status banding ${name} (${date}) menjadi 'Menunggu Verifikasi'?`)) {
btn.disabled = true;
await DB.saveTeacherAttendance(date, uid, {
appeal_status: 'pending',
appeal_note: '',
appeal_reviewed_by: reviewer,
appeal_reviewed_at: new Date().toISOString()
});
if (typeof NotificationService !== 'undefined') {
NotificationService.updateActionBadges();
}
await renderContent();
}
}
};
});
};
await renderContent();
}
};