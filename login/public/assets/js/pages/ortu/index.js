const OrtuPages = {
charts: {},
renderStudentBillsSection(stuBills = [], opts = {}) {
if (!stuBills.length) {
return '<p class="text-muted">Belum ada tagihan atau Virtual Account aktif untuk ananda saat ini.</p>';
}
const qrisConfig = opts.qrisConfig || {};
const claimsByBillId = opts.claimsByBillId || {};
const qrisEnabled = qrisConfig.enabled !== false && typeof QrisEngine !== 'undefined';
const formatRp = (val) => 'Rp ' + Number(val || 0).toLocaleString('id-ID');
const esc = (t) => AppConfig.escapeHtml(t == null ? '' : t);
const sorted = [...stuBills].sort((a, b) => {
const balA = AppConfig.getBillBalance ? AppConfig.getBillBalance(a) : { isPaid: false, isFree: false };
const balB = AppConfig.getBillBalance ? AppConfig.getBillBalance(b) : { isPaid: false, isFree: false };
const openA = (!balA.isPaid && !balA.isFree) ? 0 : 1;
const openB = (!balB.isPaid && !balB.isFree) ? 0 : 1;
if (openA !== openB) return openA - openB;
return Number(b.createdAt || 0) - Number(a.createdAt || 0);
});
return `<div class="ortu-bill-list">${sorted.map((bill) => {
const bal = AppConfig.getBillBalance ? AppConfig.getBillBalance(bill) : { total: Number(bill.amount || 0), paid: Number(bill.paidAmount || 0), remaining: Number(bill.amount || 0), isPaid: false, isFree: false, statusLabel: bill.status || 'Belum Lunas', badgeClass: 'badge-danger' };
const isOpen = !bal.isPaid && !bal.isFree && bal.remaining > 0;
const periodStr = [bill.month, bill.academicYear].filter(Boolean).join(' ') || '-';
const vaPretty = AppConfig.formatMuamalatVaDisplay ? AppConfig.formatMuamalatVaDisplay(bill.vaNumber) : (bill.vaNumber || '-');
const payModeText = bill.paymentType === 'partial' ? 'Bisa Diangsur (Partial)' : 'Sekali Bayar Pas (Full)';
const claim = claimsByBillId[bill.id];
const showInvoice = bal.paid > 0 || bal.isPaid;
const invoiceUrl = AppConfig.getInvoicePrintUrl ? AppConfig.getInvoicePrintUrl(bill.id) : `print.html?type=invoice&id=${encodeURIComponent(bill.id)}`;
const claimHtml = claim && claim.status === 'Menunggu Verifikasi'
? `<div class="ortu-qris-claim-badge"><i class="ph ph-clock"></i> Konfirmasi QRIS <strong>${formatRp(claim.amount)}</strong> (${esc(claim.paymentDate || '-')}) sedang diverifikasi Bendahara.</div>`
: (claim && claim.status === 'Ditolak' && isOpen
? `<div class="ortu-qris-claim-badge is-rejected"><i class="ph ph-warning-circle"></i> Konfirmasi QRIS sebelumnya ditolak: ${esc(claim.rejectReason || 'Silakan unggah ulang bukti yang valid.')}</div>`
: '');
return `<div class="ortu-bill-card ${isOpen ? 'ortu-bill-card--unpaid' : 'ortu-bill-card--paid'}">
<div class="ortu-bill-top">
<div>
<h4 class="ortu-bill-title">${esc(bill.category || 'SPP')}</h4>
<p class="ortu-bill-sub">${esc(periodStr)}${bill.note ? ' · ' + esc(bill.note) : ''}</p>
</div>
<span class="badge ${bal.badgeClass}">${esc(bal.statusLabel)}</span>
</div>
<div class="ortu-bill-amounts">
<div><span class="text-muted">Total</span><strong>${formatRp(bal.total)}</strong></div>
<div><span class="text-muted">Terbayar</span><strong>${formatRp(bal.paid)}</strong></div>
<div><span class="text-muted">Kurang / Sisa</span><strong>${formatRp(bal.remaining)}</strong></div>
</div>
${claimHtml}
${isOpen ? `
<div class="ortu-bill-actions">
<div class="ortu-bill-btn-group">
${qrisEnabled ? `<button type="button" class="btn btn-xs btn-primary btn-open-ortu-qris" data-bill-id="${esc(bill.id)}"><i class="ph ph-qr-code"></i> ${bill.paymentType === 'partial' ? 'Bayar / Angsur QRIS' : 'Bayar QRIS'}</button>` : ''}
${showInvoice ? `<a href="${esc(invoiceUrl)}" target="_blank" rel="noopener" class="btn btn-xs btn-outline"><i class="ph ph-printer"></i> Invoice</a>` : ''}
</div>
<span class="text-muted text-xs">Tempo: ${esc(bill.dueDate || '-')}</span>
</div>
${bill.vaNumber ? `
<div class="ortu-va-banner">
<div>
<span class="ortu-va-label">Alternatif VA Bank Muamalat · ${esc(payModeText)}</span>
<span class="ortu-va-num">${esc(vaPretty)}</span>
</div>
<button type="button" class="btn btn-xs btn-outline btn-copy-va" data-va="${esc(bill.vaNumber)}"><i class="ph ph-copy"></i> Salin No. VA</button>
</div>` : ''}` : `
<div class="ortu-bill-actions">
<p class="ortu-va-guide"><i class="ph ph-check-circle text-success"></i> ${bal.isFree ? 'Bebas biaya / beasiswa.' : `Lunas pada ${esc(bill.paymentDate || '-')}${bill.lastVaChannel ? ' via ' + esc(bill.lastVaChannel) : ''}.`}</p>
${showInvoice ? `<a href="${esc(invoiceUrl)}" target="_blank" rel="noopener" class="btn btn-xs btn-success"><i class="ph ph-printer"></i> Cetak Invoice</a>` : ''}
</div>`}
</div>`;
}).join('')}</div>`;
},
renderQrisPaymentModalHtml(qrisConfig = {}) {
const esc = (t) => AppConfig.escapeHtml(t == null ? '' : t);
return `<div class="modal-overlay" id="modal-ortu-qris">
<div class="modal modal-lg">
<div class="modal-header">
<h3 class="modal-title"><i class="ph ph-qr-code"></i> Pembayaran QRIS</h3>
<button type="button" class="btn-icon" data-close-modal="modal-ortu-qris"><i class="ph ph-x"></i></button>
</div>
<form id="form-ortu-qris-claim">
<input type="hidden" id="ortu-qris-bill-id" value="">
<div class="modal-body">
<div class="va-preview-box" id="ortu-qris-bill-info"></div>
<div class="ortu-qris-grid">
<div>
<div class="qris-poster-card">
<div class="qris-poster-brand"><img src="assets/img/qris-logo.svg" alt="QRIS"></div>
<p class="qris-poster-merchant">${esc(qrisConfig.merchantName || 'SD MUHAMMADIYAH 1 SEDATI')}</p>
<canvas id="ortu-qris-canvas" width="244" height="244"></canvas>
<p class="qris-poster-nominal" id="ortu-qris-poster-nominal">Rp 0</p>
<button type="button" class="btn btn-xs btn-outline" id="btn-ortu-qris-download"><i class="ph ph-download-simple"></i> Unduh Gambar QRIS</button>
</div>
</div>
<div>
<p class="ortu-va-guide">${esc(qrisConfig.note || 'Scan kode QRIS di samping lewat m-Banking atau E-Wallet. Nominal sudah terisi otomatis.')}</p>
<div class="form-group qris-amt-wrap">
<label for="ortu-qris-amount">Nominal (Rp)</label>
<div class="input-money-wrap">
<span class="input-money-prefix">Rp</span>
<input type="text" inputmode="numeric" id="ortu-qris-amount" class="form-input input-money" required data-type="money">
</div>
<small class="text-muted" id="ortu-qris-amt-hint">Nominal sesuai tagihan.</small>
</div>
<div class="ortu-qris-divider">
<div class="form-group">
<label for="ortu-qris-file">Bukti Transfer (Opsional)</label>
<input type="file" id="ortu-qris-file" class="form-input" accept="image/*">
</div>
<div class="form-group">
<label for="ortu-qris-note">Catatan (Opsional)</label>
<input type="text" id="ortu-qris-note" class="form-input" placeholder="Contoh: Transfer via BCA / ShopeePay">
</div>
</div>
</div>
</div>
</div>
<div class="modal-footer">
<button type="button" class="btn btn-outline" data-close-modal="modal-ortu-qris">Tutup</button>
<button type="submit" class="btn btn-success" id="btn-ortu-qris-submit"><i class="ph ph-paper-plane-tilt"></i> Kirim Konfirmasi</button>
</div>
</form>
</div>
</div>`;
},
bindCopyVaButtons(container) {
if (!container) return;
container.querySelectorAll('.btn-copy-va').forEach(btn => {
btn.addEventListener('click', async () => {
const va = btn.dataset.va || '';
if (!va) return;
try {
if (navigator.clipboard && navigator.clipboard.writeText) {
await navigator.clipboard.writeText(va);
alert(`Nomor VA ${va} berhasil disalin!`);
return;
}
} catch (err) {}
prompt('Salin Nomor Virtual Account Bank Muamalat:', va);
});
});
},
bindBillingActions(container, opts = {}) {
this.bindCopyVaButtons(container);
if (!container) return;
if (AppConfig.initRupiahInputs) AppConfig.initRupiahInputs(container);
const bills = opts.bills || [];
const qrisConfig = opts.qrisConfig || {};
const studentMap = opts.studentMap || {};
const classes = opts.classes || {};
const onSubmitted = opts.onSubmitted;
const billMap = Object.fromEntries(bills.map(b => [b.id, b]));
const amtInput = container.querySelector('#ortu-qris-amount');
const canvasEl = container.querySelector('#ortu-qris-canvas');
const nominalEl = container.querySelector('#ortu-qris-poster-nominal');
const hintEl = container.querySelector('#ortu-qris-amt-hint');
const infoEl = container.querySelector('#ortu-qris-bill-info');
const billIdInput = container.querySelector('#ortu-qris-bill-id');
const fileInput = container.querySelector('#ortu-qris-file');
const noteInput = container.querySelector('#ortu-qris-note');
const submitBtn = container.querySelector('#btn-ortu-qris-submit');
const dlBtn = container.querySelector('#btn-ortu-qris-download');
const formatRp = (val) => 'Rp ' + Number(val || 0).toLocaleString('id-ID');
let activeBill = null;
let activeRes = null;
let activeBounds = { min: 1, max: 0, locked: true };
let activeDefaultHint = 'Nominal sesuai tagihan.';
const drawModalQris = (amt, isValid) => {
if (!activeBill || !canvasEl || typeof QrisEngine === 'undefined') return;
if (!isValid || !amt || amt <= 0) {
activeRes = null;
if (nominalEl) nominalEl.textContent = 'Rp -';
return;
}
try {
const res = QrisEngine.buildDynamicQRIS(qrisConfig.staticQris, amt);
activeRes = res;
QrisEngine.drawQRToCanvas(canvasEl, QrisEngine.encodeQrMatrix(res.payload), 244);
if (nominalEl) nominalEl.textContent = formatRp(amt);
} catch (err) {
console.error(err);
}
};
const amtCtrl = (amtInput && AppConfig.bindBoundedMoneyInput) ? AppConfig.bindBoundedMoneyInput(amtInput, {
getBounds: () => activeBounds,
hintEl,
getDefaultHint: () => activeDefaultHint,
disableEls: [submitBtn, dlBtn],
onChange: (val, isValid) => drawModalQris(val, isValid)
}) : null;
container.querySelectorAll('.btn-open-ortu-qris').forEach((btn) => {
btn.addEventListener('click', () => {
const bill = billMap[btn.dataset.billId];
if (!bill) return;
activeBill = bill;
const bal = AppConfig.getBillBalance ? AppConfig.getBillBalance(bill) : { total: Number(bill.amount || 0), paid: 0, remaining: Number(bill.amount || 0) };
const stu = studentMap[bill.studentId] || {};
const isPartial = bill.paymentType === 'partial';
const effMin = isPartial && bill.minPayment > 0 ? Math.min(Number(bill.minPayment), bal.remaining) : 1;
activeBounds = { min: effMin, max: bal.remaining, locked: !isPartial };
activeDefaultHint = isPartial
? `Bisa diangsur (${bill.minPayment ? 'Min. ' + formatRp(effMin) + ', ' : ''}Maks. ${formatRp(bal.remaining)}).`
: 'Nominal penuh sesuai sisa tagihan.';
if (billIdInput) billIdInput.value = bill.id;
if (infoEl) infoEl.innerHTML = `<strong>${AppConfig.escapeHtml(stu.name || bill.studentIdName || 'Siswa')}</strong> · ${AppConfig.escapeHtml(bill.category || 'Tagihan')} ${AppConfig.escapeHtml(bill.month || '')}<br>Total: <strong>${formatRp(bal.total)}</strong> · Terbayar: <strong>${formatRp(bal.paid)}</strong> · Kurang: <strong>${formatRp(bal.remaining)}</strong>`;
if (amtInput) {
amtInput.value = Number(bal.remaining || 0).toLocaleString('id-ID');
amtInput.readOnly = !isPartial;
}
if (fileInput) fileInput.value = '';
if (noteInput) noteInput.value = '';
if (amtCtrl) amtCtrl.sync(false);
else drawModalQris(bal.remaining, true);
App.openModal('modal-ortu-qris');
});
});
if (dlBtn) {
dlBtn.addEventListener('click', () => {
if (!activeRes || !activeBill || typeof QrisEngine === 'undefined') return;
const stuName = (studentMap[activeBill.studentId]?.name) || activeBill.studentIdName || 'Siswa';
QrisEngine.downloadQrisPng(activeRes, `QRIS-${activeBill.category || 'Tagihan'}-${stuName}`, `${activeBill.category || 'Tagihan'} - ${stuName}`);
});
}
const formClaim = container.querySelector('#form-ortu-qris-claim');
if (formClaim) {
formClaim.addEventListener('submit', async (e) => {
e.preventDefault();
if (!activeBill) return;
const check = amtCtrl ? amtCtrl.validate() : { valid: true, value: AppConfig.parseRupiah ? AppConfig.parseRupiah(amtInput.value) : Number(amtInput.value || 0) };
if (!check.valid) return;
const amt = check.value;
submitBtn.disabled = true;
submitBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Mengirim Konfirmasi...';
try {
let proofUrl = '';
const file = fileInput && fileInput.files && fileInput.files[0];
if (file) {
if (typeof DriveBridge !== 'undefined' && DriveBridge.uploadFile) {
const upRes = await DriveBridge.uploadFile(file, { folderKey: 'finance_qris' });
proofUrl = (upRes && (upRes.fileUrl || upRes.url)) || '';
}
}
const stu = studentMap[activeBill.studentId] || {};
const clsName = stu.classId && classes[stu.classId] ? classes[stu.classId].name : (stu.isPraSd ? 'Calon Siswa / SPMB' : '-');
const payerName = (Auth.userData && Auth.userData.name) || (Auth.currentUser && Auth.currentUser.displayName) || stu.name || 'Orang Tua / Wali';
const payDateStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10);
await DB.submitQrisClaim({
billId: activeBill.id,
studentId: activeBill.studentId,
studentName: stu.name || activeBill.studentIdName || '',
studentNis: stu.nis || activeBill.studentNis || '',
className: clsName,
category: activeBill.category || 'Tagihan',
month: activeBill.month || '',
academicYear: activeBill.academicYear || '',
amount: amt,
paymentDate: payDateStr,
payerName,
proofUrl,
note: noteInput ? noteInput.value.trim() : ''
});
App.closeModal('modal-ortu-qris');
alert('Konfirmasi pembayaran terkirim. Bendahara akan segera memverifikasi dan menerbitkan invoice.');
if (typeof onSubmitted === 'function') await onSubmitted();
} catch (err) {
alert(err?.message || 'Gagal mengirim konfirmasi QRIS.');
submitBtn.disabled = false;
submitBtn.innerHTML = '<i class="ph ph-paper-plane-tilt"></i> Kirim Konfirmasi';
}
});
}
},
_filterUnpaidBills(bills = []) {
return (bills || []).filter((b) => {
const bal = AppConfig.getBillBalance ? AppConfig.getBillBalance(b) : { remaining: Number(b?.amount || 0), isPaid: false, isFree: false };
return !bal.isFree && !bal.isPaid && bal.remaining > 0;
});
},
async renderDashboard(container) {
Router.setTitle('Perkembangan Anak', 'Pantau seluruh hasil belajar, karakter, dan data alumni.');
const myStudents = await DB.getStudentsByParent(Auth.currentUser.uid);
const studentArr = DB.toArray(myStudents);
if (!studentArr.length) {
container.innerHTML = `<div class="card panel-callout ortu-empty-panel"><div class="ortu-empty-icon"><i class="ph ph-users-three"></i></div><h3 class="ortu-empty-title">Akun belum terhubung</h3><p class="text-muted">Silakan hubungi wali kelas atau admin sekolah untuk menautkan akun ini ke data anak Anda.</p></div>`;
return;
}
const [settings, chars, classes, subjectsData, extrasData, allUmmiClasses, allUmmiExams, allSchedules, allUsers, allAchievements, studentBillsList, qrisConfig, qrisClaimsData] = await Promise.all([
DB.getSettings().catch(() => ({})),
DB.getCharacters().catch(() => ({})),
DB.getClasses().catch(() => ({})),
DB.getSubjects().catch(() => ({})),
DB.getExtracurriculars().catch(() => ({})),
DB.getUmmiClasses().catch(() => ({})),
DB.getUmmiExams().catch(() => ({})),
DB.getSchedules().catch(() => ({})),
DB.getAllUsers().catch(() => ({})),
DB.getStudentAchievements().catch(() => ({})),
DB.getStudentBillsByStudentIds ? DB.getStudentBillsByStudentIds(studentArr.map(s => s.id)).catch(() => []) : Promise.resolve([]),
DB.getQrisConfig ? DB.getQrisConfig().catch(() => ({})) : Promise.resolve({}),
DB.getQrisClaimsByStudentIds ? DB.getQrisClaimsByStudentIds(studentArr.map(s => s.id)).catch(() => ({})) : Promise.resolve({})
]);
const claimsByBillId = {};
DB.toArray(qrisClaimsData).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0)).forEach(c => {
if (c && c.billId && !claimsByBillId[c.billId]) claimsByBillId[c.billId] = c;
});
const billsByStudent = {};
(studentBillsList || []).forEach(b => {
if (!b || !b.studentId) return;
if (!billsByStudent[b.studentId]) billsByStudent[b.studentId] = [];
billsByStudent[b.studentId].push(b);
});
const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const todayObj = new Date();
const todayDayName = dayNames[todayObj.getDay()];
const tomorrowDate = new Date(todayObj);
tomorrowDate.setDate(todayObj.getDate() + 1);
const tomorrowDayName = dayNames[tomorrowDate.getDay()];
const currentMonth = todayObj.getMonth();
const charArr = DB.toArray(chars).filter(c => c.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
const subjArr = DB.toArray(subjectsData).filter(s => s.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
const exArr = DB.toArray(extrasData);
const ummiClsArr = DB.toArray(allUmmiClasses || {});
const achList = DB.toArray(allAchievements || {});
const year = (settings && settings.currentAcademicYear) || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
const sem = (settings && settings.currentSemester) || AppConfig.DEFAULT_SETTINGS.currentSemester;
const scoresByStudent = {};
const stuAchievementsMap = {};
const alumniMap = {};
await Promise.all(studentArr.map(async (s) => {
stuAchievementsMap[s.id] = await DB.getStudentAchievements(s.id).catch(() => ({}));
if (s.status === 'Alumni' || s.status === 'Lulus' || s.isAlumni || s.classId === 'ALUMNI') {
alumniMap[s.id] = await DB._read(`student_affairs/alumni/${s.id}`, null).catch(() => null);
}
}));
let switcherHtml = '';
if (studentArr.length > 1) {
switcherHtml = `<div class="ortu-child-switcher"><button type="button" class="btn btn-sm btn-outline ortu-child-btn active" data-child-filter="all"><i class="ph ph-users"></i> Semua Anak (${studentArr.length})</button>${studentArr.map(s => `<button type="button" class="btn btn-sm btn-outline ortu-child-btn" data-child-filter="${s.id}"><i class="ph ph-user"></i> ${AppConfig.escapeHtml(s.name)}</button>`).join('')}</div>`;
}
let html = switcherHtml + '<div id="ortu-bulletin-container" class="section-spacer"></div>';
for (const student of studentArr) {
const stuBills = billsByStudent[student.id] || [];
const stuUnpaidBills = OrtuPages._filterUnpaidBills(stuBills);
const stuAchDirect = DB.toArray(stuAchievementsMap[student.id] || student.achievements || {});
const stuAchievements = stuAchDirect.concat(
achList.filter(a => a && (a.studentId === student.id || (student.nis && String(a.nis) === String(student.nis)) || (student.name && a.studentName && a.studentName.toLowerCase() === student.name.toLowerCase())))
).filter((v, i, arr) => arr.findIndex(t => (t.id && t.id === v.id) || (t.title === v.title && t.date === v.date)) === i);
const isPraSd = Boolean(student.isPraSd || student.status === 'Calon Siswa' || (!student.classId && currentMonth < 6));
const isAlumni = Boolean(student.status === 'Alumni' || student.status === 'Lulus' || student.isAlumni || student.classId === 'ALUMNI');
const praSdStartYear = String(year || '2026/2027').split('/')[0] || '2026';
if (isPraSd) {
html += `
<section class="student-report" data-student-card="${student.id}">
<div class="prasd-hero">
<div class="prasd-hero-info">
<span class="prasd-badge-status"><i class="ph ph-sparkle"></i> Calon Siswa Baru (Pra SD)</span>
<h3 class="prasd-hero-title">${AppConfig.escapeHtml(student.name)}</h3>
<div class="prasd-hero-meta">
<span><strong>NIS:</strong> ${AppConfig.escapeHtml(student.nis || '-')}</span>
<span>·</span>
<span><strong>Jalur:</strong> ${AppConfig.escapeHtml(student.registrationTrack || 'Reguler')}</span>
<span>·</span>
<span><strong>Tahun Masuk:</strong> ${AppConfig.escapeHtml(year)}</span>
<span>·</span>
<span><strong>Status:</strong> ${AppConfig.escapeHtml(student.status || 'Calon Siswa')}</span>
</div>
</div>
<div>
<a href="https://wa.me/6285964399398" target="_blank" class="btn btn-primary"><i class="ph ph-whatsapp-logo"></i> Konsultasi Kesiswaan</a>
</div>
</div>
<div class="prasd-grid">
<div class="prasd-card">
<div class="prasd-card-header">
<h4 class="prasd-card-title"><i class="ph ph-megaphone-simple"></i> Pengumuman &amp; Informasi Sekolah</h4>
<span class="badge badge-primary">Informasi Resmi</span>
</div>
<div class="prasd-card-body">
<p class="text-muted small" style="margin-top:0;">Selamat datang di keluarga besar SD Muhammadiyah 1 Sedati. Berikut informasi persiapan awal tahun ajaran baru:</p>
<ul class="prasd-doc-list">
<li class="prasd-doc-item">
<span class="prasd-doc-name"><i class="ph ph-info"></i> Pengambilan Seragam &amp; Buku</span>
<span class="badge badge-outline">Koperasi Sekolah</span>
</li>
<li class="prasd-doc-item">
<span class="prasd-doc-name"><i class="ph ph-calendar"></i> Masuk Perdana &amp; Orientasi</span>
<span class="badge badge-outline">Juli ${AppConfig.escapeHtml(praSdStartYear)}</span>
</li>
<li class="prasd-doc-item">
<span class="prasd-doc-name"><i class="ph ph-phone"></i> Layanan Informasi SPMB</span>
<span class="badge badge-success">0859-6439-9398</span>
</li>
</ul>
</div>
</div>
<div class="prasd-card">
<div class="prasd-card-header">
<h4 class="prasd-card-title"><i class="ph ph-calendar-check"></i> Jadwal Kegiatan Pra SD</h4>
<span class="badge badge-secondary">Tahapan Seleksi</span>
</div>
<div class="prasd-card-body">
<ul class="prasd-timeline">
<li class="prasd-timeline-item">
<div class="prasd-timeline-icon done"><i class="ph ph-check"></i></div>
<div class="prasd-timeline-content">
<h5 class="prasd-timeline-title">Pendaftaran &amp; Pembayaran Formulir</h5>
<p class="prasd-timeline-desc">Data formulir calon siswa telah terverifikasi di sistem.</p>
</div>
</li>
<li class="prasd-timeline-item">
<div class="prasd-timeline-icon"><i class="ph ph-user-focus"></i></div>
<div class="prasd-timeline-content">
<h5 class="prasd-timeline-title">Observasi Ramah Anak &amp; Pemetaan Gaya Belajar</h5>
<p class="prasd-timeline-desc">Jadwal tatap muka ramah anak untuk pemetaan kesiapan belajar.</p>
</div>
</li>
<li class="prasd-timeline-item">
<div class="prasd-timeline-icon"><i class="ph ph-users-three"></i></div>
<div class="prasd-timeline-content">
<h5 class="prasd-timeline-title">Silaturahmi &amp; Briefing Wali Murid Baru</h5>
<p class="prasd-timeline-desc">Pemaparan kurikulum Merdeka dan pembiasaan islami Musada.</p>
</div>
</li>
<li class="prasd-timeline-item">
<div class="prasd-timeline-icon"><i class="ph ph-t-shirt"></i></div>
<div class="prasd-timeline-content">
<h5 class="prasd-timeline-title">Pengambilan Seragam &amp; MPLS</h5>
<p class="prasd-timeline-desc">Masa Pengenalan Lingkungan Sekolah pada pekan awal Juli 2026.</p>
</div>
</li>
</ul>
</div>
</div>
<div class="prasd-card">
<div class="prasd-card-header">
<h4 class="prasd-card-title"><i class="ph ph-receipt"></i> Tagihan &amp; VA Bank Muamalat</h4>
<span class="badge ${stuUnpaidBills.length ? 'badge-warning' : 'badge-success'}"><i class="ph ph-bank"></i> ${stuUnpaidBills.length ? stuUnpaidBills.length + ' Tagihan Aktif' : 'VA Bank Muamalat'}</span>
</div>
<div class="prasd-card-body">
${stuBills.length ? OrtuPages.renderStudentBillsSection(stuBills, { qrisConfig, claimsByBillId }) : `
<div class="prasd-bill-box">
<div>
<div class="prasd-bill-label">Tagihan SPMB (DPP, Seragam &amp; Atribut)</div>
<div class="text-muted small">Nomor VA Bank Muamalat akan muncul otomatis setelah diterbitkan Bendahara.</div>
</div>
<div class="prasd-bill-val"><span class="badge badge-outline">Menunggu Tagihan</span></div>
</div>`}
</div>
</div>
<div class="prasd-card">
<div class="prasd-card-header">
<h4 class="prasd-card-title"><i class="ph ph-folder-notch-open"></i> Administrasi &amp; Kelengkapan Berkas</h4>
<span class="badge badge-primary">Verifikasi</span>
</div>
<div class="prasd-card-body">
<ul class="prasd-doc-list">
<li class="prasd-doc-item">
<span class="prasd-doc-name"><i class="ph ph-file-text"></i> Akta Kelahiran Calon Siswa</span>
<span class="badge badge-success"><i class="ph ph-check"></i> Siap Verifikasi</span>
</li>
<li class="prasd-doc-item">
<span class="prasd-doc-name"><i class="ph ph-users"></i> Kartu Keluarga (KK)</span>
<span class="badge badge-success"><i class="ph ph-check"></i> Siap Verifikasi</span>
</li>
<li class="prasd-doc-item">
<span class="prasd-doc-name"><i class="ph ph-image"></i> Pas Foto Berwarna 3x4</span>
<span class="badge badge-success"><i class="ph ph-check"></i> Siap Verifikasi</span>
</li>
<li class="prasd-doc-item">
<span class="prasd-doc-name"><i class="ph ph-certificate"></i> Ijazah / Surat Keterangan Lulus TK</span>
<span class="badge badge-outline">Menyusul saat Lulus</span>
</li>
</ul>
<p class="text-muted small" style="margin:8px 0 0 0;">Berkas fisik diserahkan saat kegiatan Observasi Ramah Anak di sekolah.</p>
</div>
</div>
</div>
</section>
`;
continue;
}
if (isAlumni) {
const alumniRec = alumniMap[student.id] || {};
const legacyTracer = (Auth.userData && Auth.userData.alumniTracer) || {};
const tracer = {
phone: (alumniRec.phone && alumniRec.phone !== '-') ? alumniRec.phone : (legacyTracer.phone || student.parentPhone || student.phone || ''),
email: alumniRec.email || legacyTracer.email || student.email || '',
schoolType: alumniRec.schoolType || legacyTracer.schoolType || 'SMP Negeri / Swasta',
destinationSchool: (alumniRec.destinationSchool && alumniRec.destinationSchool !== '-' && alumniRec.destinationSchool.toLowerCase() !== 'belum terdata') ? alumniRec.destinationSchool : (legacyTracer.destinationSchool || ''),
entryTrack: alumniRec.entryTrack || 'Zonasi',
currentActivity: alumniRec.currentActivity || legacyTracer.currentActivity || '',
achievements: (alumniRec.achievements && alumniRec.achievements !== '-') ? alumniRec.achievements : ''
};
const gradYear = alumniRec.graduationYear || student.graduationYear || student.tahunLulus || year;
const batchInfo = AppConfig.resolveAlumniBatchYear ? AppConfig.resolveAlumniBatchYear(gradYear, alumniRec.graduationBatch || student.graduationBatch || 0) : { batch: 0, academicYear: gradYear };
const schoolOptsHtml = (AppConfig.ALUMNI_SCHOOL_TYPES || ['SMP Negeri / Swasta', 'MTs Negeri / Swasta', 'Pesantren / Islamic Boarding', 'SMA / SMK / MA', 'Perguruan Tinggi / Unggulan / Luar Negeri'])
.map(t => `<option value="${AppConfig.escapeHtml(t)}" ${tracer.schoolType === t ? 'selected' : ''}>${AppConfig.escapeHtml(t)}</option>`)
.join('');
const trackOptsHtml = (AppConfig.ALUMNI_ENTRY_TRACKS || ['Zonasi', 'Prestasi Akademik / Non-Akademik', 'Afirmasi / KETM', 'Tes Masuk Mandiri'])
.map(t => `<option value="${AppConfig.escapeHtml(t)}" ${tracer.entryTrack === t ? 'selected' : ''}>${AppConfig.escapeHtml(t)}</option>`)
.join('');
html += `
<section class="student-report" data-student-card="${student.id}">
<div class="prasd-hero" style="border-left:5px solid var(--primary,#3b82f6);">
<div class="prasd-hero-info">
<span class="prasd-badge-status"><i class="ph ph-graduation-cap"></i> Alumni SD Muhammadiyah 1 Sedati</span>
<h3 class="prasd-hero-title">${AppConfig.escapeHtml(student.name)}</h3>
<div class="prasd-hero-meta">
<span><strong>NIS:</strong> ${AppConfig.escapeHtml(student.nis || '-')}</span>
<span>·</span>
<span><strong>NISN:</strong> ${AppConfig.escapeHtml(student.nisn || '-')}</span>
<span>·</span>
<span><strong>Status:</strong> Alumni Lulus${batchInfo.batch ? ` (Angkatan ${batchInfo.batch})` : ''}</span>
<span>·</span>
<span><strong>Tahun Lulus:</strong> ${AppConfig.escapeHtml(batchInfo.academicYear || gradYear)}</span>
</div>
</div>
<div class="button-group">
<a href="print.html?id=${student.id}&sem=2&year=${encodeURIComponent(batchInfo.academicYear || gradYear)}" target="_blank" class="btn btn-outline"><i class="ph ph-printer"></i> E-Rapor Kelulusan</a>
<a href="#/parent/report-card" class="btn btn-primary"><i class="ph ph-clock-counter-clockwise"></i> Arsip Rapor Kelas 1–6</a>
</div>
</div>
<div class="prasd-grid">
<div class="prasd-card" style="grid-column: 1 / -1;">
<div class="prasd-card-header">
<h4 class="prasd-card-title"><i class="ph ph-address-book"></i> Pembaruan Kontak Alumni &amp; Tracer Study Mandiri</h4>
<span class="badge badge-success"><i class="ph ph-shield-check"></i> Sinkron Kesiswaan (SSOT)</span>
</div>
<div class="prasd-card-body">
<p class="text-muted small" style="margin-top:0;">Sebagai bagian dari keluarga besar alumni Musada, silakan perbarui kontak aktif dan data sekolah lanjutan ananda. Sekolah lanjutan dan prestasi umum otomatis tersinkron ke direktori alumni resmi sekolah tanpa menampilkan NISN, nomor HP, email, ataupun alamat pribadi.</p>
<form id="form-tracer-${student.id}" class="form-grid" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px;">
<div>
<label class="form-label small font-bold">No. WhatsApp Aktif (Privat)</label>
<input type="text" class="input input-sm tracer-phone" value="${AppConfig.escapeHtml(tracer.phone)}" placeholder="Contoh: 08123456789" required>
</div>
<div>
<label class="form-label small font-bold">Email Aktif (Privat)</label>
<input type="email" class="input input-sm tracer-email" value="${AppConfig.escapeHtml(tracer.email)}" placeholder="Email aktif alumni / wali">
</div>
<div>
<label class="form-label small font-bold">Jenjang Sekolah Lanjutan</label>
<select class="input input-sm tracer-type">${schoolOptsHtml}</select>
</div>
<div>
<label class="form-label small font-bold">Nama Sekolah / Pesantren Lanjutan</label>
<input type="text" class="input input-sm tracer-school" value="${AppConfig.escapeHtml(tracer.destinationSchool)}" placeholder="Contoh: SMP Muhammadiyah 2 Taman">
</div>
<div>
<label class="form-label small font-bold">Jalur Masuk</label>
<select class="input input-sm tracer-track">${trackOptsHtml}</select>
</div>
<div>
<label class="form-label small font-bold">Aktivitas / Studi / Karier Terkini</label>
<input type="text" class="input input-sm tracer-activity" value="${AppConfig.escapeHtml(tracer.currentActivity)}" placeholder="Contoh: Pengurus IPM / Santri Tahfidz">
</div>
<div style="grid-column: 1 / -1;">
<label class="form-label small font-bold">Prestasi di Sekolah Lanjutan</label>
<input type="text" class="input input-sm tracer-achievements" value="${AppConfig.escapeHtml(tracer.achievements)}" placeholder="Contoh: Juara 1 Olimpiade Matematika Kabupaten">
</div>
<div style="grid-column: 1 / -1; display:flex; justify-content:flex-end;">
<button type="button" class="btn btn-primary btn-save-tracer" data-student="${student.id}"><i class="ph ph-floppy-disk"></i> Simpan Pembaruan Data Alumni</button>
</div>
</form>
</div>
</div>
${stuAchievements.length ? `
<div class="prasd-card" style="grid-column: 1 / -1;">
<div class="prasd-card-header">
<h4 class="prasd-card-title"><i class="ph ph-trophy"></i> Arsip Prestasi &amp; Penghargaan di SD</h4>
<span class="badge badge-primary">${stuAchievements.length} Catatan</span>
</div>
<div class="prasd-card-body">
<div class="history-list">
${stuAchievements.map(a => `<div class="history-card-item"><strong>${AppConfig.escapeHtml(a.title || '-')}</strong><div class="text-muted small">${AppConfig.escapeHtml(a.rank || '')}${a.level ? ` · Tingkat ${AppConfig.escapeHtml(a.level)}` : ''}${a.year ? ` (${AppConfig.escapeHtml(a.year)})` : ''}</div></div>`).join('')}
</div>
</div>
</div>` : ''}
</div>
</section>
`;
continue;
}
const cls = classes[student.classId];
const phase = AppConfig.getClassPhase(cls);
const stuClassId = student.classId;
const stuScheds = Object.values(allSchedules || {}).filter(s => s && s.classId === stuClassId);
const stuTodayScheds = stuScheds.filter(s => s.day === todayDayName).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
const stuTomorrowScheds = stuScheds.filter(s => s.day === tomorrowDayName).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
const renderChildSchedCards = (items, emptyMsg) => {
if (!items.length) return `<p class="text-muted" style="margin:0; font-size:13px;">${emptyMsg}</p>`;
return items.map(s => {
const sub = subjectsData[s.subjectId];
const u = allUsers[s.teacherId];
const subName = sub ? sub.name : s.subjectId;
const teacherName = u ? (u.name || u.displayName) : 'Guru Pengampu';
return `<div style="display:flex; justify-content:space-between; align-items:center; padding:8px 12px; margin-bottom:8px; background:var(--bg-card,#fff); border:1px solid var(--border-color,#e2e8f0); border-radius:8px;"><div><strong style="color:var(--text-main); font-size:13px;">${AppConfig.escapeHtml(subName)}</strong><div class="text-muted" style="font-size:11.5px;"><i class="ph ph-chalkboard-teacher"></i> ${AppConfig.escapeHtml(teacherName)}</div></div><span class="badge badge-primary" style="font-size:11px;">${s.startTime || '-'} - ${s.endTime || '-'}</span></div>`;
}).join('');
};
const stuFullWeekRows = stuScheds.length ? [...stuScheds].sort((a, b) => {
const dA = dayNames.indexOf(a.day);
const dB = dayNames.indexOf(b.day);
if (dA !== dB) return dA - dB;
return (a.startTime || '').localeCompare(b.startTime || '');
}).map(s => {
const sub = subjectsData[s.subjectId];
const u = allUsers[s.teacherId];
const teacherName = u ? (u.name || u.displayName) : '-';
return `<tr><td><strong>${AppConfig.escapeHtml(s.day)}</strong></td><td><span class="badge badge-outline">${s.startTime || '-'} - ${s.endTime || '-'}</span></td><td>${AppConfig.escapeHtml(sub ? sub.name : s.subjectId)}</td><td>${AppConfig.escapeHtml(teacherName)}</td></tr>`;
}).join('') : '<tr><td colspan="4" class="text-center text-muted">Belum ada jadwal pelajaran yang diterbitkan untuk kelas ini.</td></tr>';
const [scores, parentResp, acadGrades, stuExtra, cocurr, attendance, teacherNote, ummiJournals, rankResult, finalization] = await Promise.all([
DB.getAssessments(year, sem, student.id),
DB.getParentResponse(year, sem, student.id),
DB.getAcademicGrades(year, sem, student.id),
DB.getStudentExtracurriculars(year, sem, student.id),
DB.getCocurricular(year, sem, student.id),
DB.getAttendance(year, sem, student.id),
DB.getTeacherNote(year, sem, student.id),
DB.getUmmiJournals(student.id),
DB.getStudentClassRank(year, sem, student.id, student.classId),
DB.getRaporFinalization(year, sem, student.classId)
]);
const isFin = Boolean(finalization && finalization.finalized);
const rankBadge = (isFin && rankResult && rankResult.isTop10 && rankResult.text) ? ` · <span class="badge badge-primary"><i class="ph ph-medal"></i> ${AppConfig.escapeHtml(rankResult.text)}</span>` : '';
scoresByStudent[student.id] = scores || {};
const charCards = charArr.map(c => {
const saved = (scores && scores[c.id]) ? scores[c.id] : null;
const grade = saved ? AppConfig.normalizeCharacterGrade(saved.score) : '';
const numSc = AppConfig.characterGradeToNumeric(grade);
const pred = grade ? AppConfig.getCharacterScorePredicate(grade) : '';
const rawShort = (saved && (saved.shortDescription || saved.description)) || c.shortDescription || '';
const desc = grade ? AppConfig.formatCharacterDescription(grade, rawShort, c.name) : '';
return `<div class="char-progress-item"><div class="char-progress-header"><span class="char-name">${AppConfig.escapeHtml(c.name)}</span><span class="char-score char-score--${numSc}">${grade ? `${AppConfig.escapeHtml(grade)} (${AppConfig.escapeHtml(pred)})` : 'Belum dinilai'}</span></div><div class="progress-bar"><div class="progress-fill progress-fill--${numSc}"></div></div>${desc ? `<p class="char-progress-desc">${AppConfig.escapeHtml(desc)}</p>` : ''}</div>`;
}).join('');
const vals = charArr.map(c => AppConfig.characterGradeToNumeric(scores && scores[c.id] ? scores[c.id].score : '')).filter(Boolean);
const avgNum = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
const avgGrade = avgNum ? AppConfig.numericToCharacterGrade(avgNum) : '-';
const avgPred = avgNum ? AppConfig.getCharacterScorePredicate(avgGrade) : '';
const acadHtml = isFin ? subjArr.map(s => {
const g = acadGrades ? acadGrades[s.id] : null;
const phVal = g && g.ph !== undefined && g.ph !== null && g.ph !== '' ? g.ph : '-';
const stsVal = g ? (g.sts2 ?? g.sts1 ?? '-') : '-';
const sasVal = g ? (g.sat ?? g.sas ?? '-') : '-';
const scoreVal = g && g.score !== undefined && g.score !== null && g.score !== '' ? g.score : '-';
const compVal = g && (g.competency || g.desc) ? AppConfig.escapeHtml(g.competency || g.desc) : '-';
const chaptersList = g && Array.isArray(g.chapters) && g.chapters.length ? g.chapters.map(c => `
<div style="font-size:11.5px; margin-top:4px; padding:3px 6px; background:var(--bg-subtle,#f8fafc); border-radius:4px; border:1px solid var(--border-color,#e2e8f0);">
<strong style="color:var(--text-main);">${AppConfig.escapeHtml(c.title || 'Bab ' + c.chapterNo)}:</strong> Nilai PH: <strong>${c.score}</strong>
${c.cp ? `<div class="text-muted" style="font-size:11px; margin-top:2px;">${AppConfig.escapeHtml(c.cp)}</div>` : ''}
</div>
`).join('') : '';
return `
<tr>
<td>
<strong>${AppConfig.escapeHtml(s.name)}</strong>
${g && g.bestChapter ? `<div style="margin-top:4px;"><span class="badge badge-success" style="font-size:10px;"><i class="ph ph-trend-up"></i> Bab Terbaik: ${AppConfig.escapeHtml(g.bestChapter.title || 'Bab ' + g.bestChapter.chapterNo)} (${g.bestChapter.score})</span></div>` : ''}
</td>
<td class="text-center">${phVal}</td>
<td class="text-center">${stsVal}</td>
<td class="text-center">${sasVal}</td>
<td class="text-center"><span class="badge ${scoreVal !== '-' ? 'badge-primary' : 'badge-neutral'}">${scoreVal}</span></td>
<td class="cocurr-desc">
<div style="font-weight:600; color:var(--text-main); line-height:1.4;">${compVal}</div>
${chaptersList ? `<div style="margin-top:8px;"><div style="font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:4px;"><i class="ph ph-books"></i> Nilai Harian per Bab:</div>${chaptersList}</div>` : ''}
</td>
</tr>
`;
}).join('') : '<tr><td colspan="6" class="text-center text-muted">Nilai akhir rapor sedang dalam proses rekapitulasi dan akan tampil setelah difinalisasi oleh wali kelas.</td></tr>';
const stuEksIds = new Set(Object.keys(student.extracurriculars || {}));
(exArr || []).forEach(x => {
if (x.students && x.students[student.id]) stuEksIds.add(x.id);
});
const assessedExtra = DB.toArray(stuExtra || {});
const assessedMap = new Map();
assessedExtra.forEach(e => {
if (e.extraId) assessedMap.set(e.extraId, e);
else if (e.id) assessedMap.set(e.id, e);
});
const combinedExtra = [];
const formatOrtuEkstraDesc = (score, rawDesc, name) => {
if (!rawDesc && !score) return '<span class="text-muted">Proses pembinaan semester berjalan (nilai rapor diterbitkan di akhir semester)</span>';
const formatted = AppConfig.formatEkstraDescription ? AppConfig.formatEkstraDescription(score, rawDesc, name) : rawDesc;
return formatted ? AppConfig.escapeHtml(formatted) : '<span class="text-muted">Proses pembinaan semester berjalan (nilai rapor diterbitkan di akhir semester)</span>';
};
stuEksIds.forEach(eid => {
const baseEx = exArr.find(x => x.id === eid) || { id: eid, name: eid };
const ass = assessedMap.get(eid);
const scoreCode = String(ass?.score || '').trim().toUpperCase();
const rawDesc = ass?.shortDescription || ass?.desc || ass?.description || '';
combinedExtra.push({
name: baseEx.name,
score: scoreCode ? `<span class="badge badge-primary">${AppConfig.escapeHtml(scoreCode)}</span>` : '<span class="badge badge-success"><i class="ph ph-check-circle"></i> Terdaftar Aktif</span>',
desc: formatOrtuEkstraDesc(scoreCode, rawDesc, baseEx.name)
});
});
assessedExtra.forEach(e => {
const eid = e.extraId || e.id;
if (!stuEksIds.has(eid)) {
const baseEx = exArr.find(x => x.id === eid);
const exName = baseEx ? baseEx.name : (e.name || 'Ekstrakurikuler');
const scoreCode = String(e.score || '').trim().toUpperCase();
const rawDesc = e.shortDescription || e.desc || e.description || '';
combinedExtra.push({
name: exName,
score: scoreCode ? `<span class="badge badge-primary">${AppConfig.escapeHtml(scoreCode)}</span>` : '-',
desc: formatOrtuEkstraDesc(scoreCode, rawDesc, exName)
});
}
});
    const extraHtml = isFin
      ? (combinedExtra.length ? combinedExtra.map(e => `<tr><td><strong>${AppConfig.escapeHtml(e.name)}</strong></td><td>${e.score}</td><td>${e.desc}</td></tr>`).join('') : '<tr><td colspan="3" class="text-muted text-center">Belum ada ekstrakurikuler yang diikuti pada semester ini.</td></tr>')
      : (stuEksIds.size ? Array.from(stuEksIds).map(eid => { const bx = exArr.find(x => x.id === eid) || { name: eid }; return `<tr><td><strong>${AppConfig.escapeHtml(bx.name)}</strong></td><td><span class="badge badge-success">Terdaftar Aktif</span></td><td class="text-muted">Nilai akhir akan tampil setelah rapor difinalisasi.</td></tr>`; }).join('') : '<tr><td colspan="3" class="text-muted text-center">Belum ada ekstrakurikuler yang diikuti pada semester ini.</td></tr>');
    const cocurrHtml = isFin
      ? (cocurr && (cocurr.description || cocurr.desc) ? `<div class="cocurr-item"><p>${AppConfig.escapeHtml(cocurr.description || cocurr.desc)}</p></div>` : '<p class="text-muted">Belum ada catatan kokurikuler.</p>')
      : '<p class="text-muted">Capaian kokurikuler (P5) akan tampil setelah rapor difinalisasi.</p>';
    const att = attendance || {};
    const attHtml = isFin
      ? `<table class="table"><tr><td class="table-col-lg">Sakit</td><td><strong>${att.sakit || 0}</strong> hari</td></tr><tr><td>Izin</td><td><strong>${att.izin || 0}</strong> hari</td></tr><tr><td>Tanpa Keterangan</td><td><strong>${att.alpa || 0}</strong> hari</td></tr></table>`
      : '<p class="text-muted">Rekap ketidakhadiran rapor akan tampil setelah rapor difinalisasi.</p>';
const myUmmiClass = ummiClsArr.find(c => c.students && c.students[student.id]);
const ummiClassName = myUmmiClass ? myUmmiClass.name : (student.ummiClassId || 'Belum Masuk Rombel');
const rawUmmiLvl = student.ummiLevel || (myUmmiClass && myUmmiClass.students && myUmmiClass.students[student.id] && myUmmiClass.students[student.id].level) || 'Pra-Jilid';
const currentUmmiLvl = (AppConfig.normalizeUmmiLevel ? AppConfig.normalizeUmmiLevel(rawUmmiLvl, rawUmmiLvl) : rawUmmiLvl);
const studentExams = DB.toArray(allUmmiExams || {}).filter(ex => ex.studentId === student.id).sort((a, b) => String(b.requestedAt || b.requestDate || b.scheduledDate || '').localeCompare(String(a.requestedAt || a.requestDate || a.scheduledDate || '')));
const latestExam = studentExams[0];
let examBadge = '';
if (latestExam) {
const stExam = String(latestExam.status || '').trim().toLowerCase();
if (stExam === 'pending' || stExam === 'menunggu acc') {
examBadge = `<div class="panel-callout" style="padding:10px 14px;border-radius:8px;margin-bottom:12px;background:var(--bg-panel);border-left:4px solid var(--primary-color);"><i class="ph ph-hourglass"></i> Pengajuan Ujian Kenaikan ke <strong>${AppConfig.escapeHtml(latestExam.targetLevel || '-')}</strong> sedang menunggu penjadwalan oleh Koordinator Ummi.</div>`;
} else if (stExam === 'scheduled' || stExam === 'dijadwalkan') {
examBadge = `<div class="panel-callout" style="padding:10px 14px;border-radius:8px;margin-bottom:12px;background:var(--bg-panel);border-left:4px solid #f59e0b;"><i class="ph ph-calendar-check"></i> <strong>Jadwal Ujian Munaqasyah:</strong> ${AppConfig.escapeHtml(latestExam.scheduledDate || '-')} oleh Koordinator/Penguji ${AppConfig.escapeHtml(latestExam.examinerName || 'Koordinator')}.</div>`;
} else if (stExam === 'passed' || stExam === 'lolos') {
examBadge = `<div class="panel-callout" style="padding:10px 14px;border-radius:8px;margin-bottom:12px;background:var(--bg-panel);border-left:4px solid #10b981;"><i class="ph ph-check-fat"></i> <strong>Alhamdulillah Lolos!</strong> Ananda telah dinyatakan lulus dan naik ke tingkatan <strong>${AppConfig.escapeHtml(latestExam.targetLevel || '-')}</strong>.</div>`;
} else if (stExam === 'rejected' || stExam === 'ditolak') {
examBadge = `<div class="panel-callout" style="padding:10px 14px;border-radius:8px;margin-bottom:12px;background:var(--bg-panel);border-left:4px solid #ef4444;"><i class="ph ph-warning-circle"></i> Catatan Koordinator: ${AppConfig.escapeHtml(latestExam.examNotes || latestExam.decisionNotes || 'Perlu pemantapan di jilid saat ini.')}</div>`;
}
}
const jArr = DB.toArray(ummiJournals || {}).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || ((Number(b.meetingNo || b.meetingNumber) || 0) - (Number(a.meetingNo || a.meetingNumber) || 0)));
const journalRows = jArr.length ? jArr.map(j => {
const sessMeta = AppConfig.getUmmiSessionMeta ? AppConfig.getUmmiSessionMeta(j) : { key: 'belajar', shortLabel: 'Belajar', label: 'Hadir / Belajar', badgeClass: 'badge-primary' };
const tmVal = j.meetingNo || j.meetingNumber || '-';
const pageVal = j.page || j.pageOrAyat || '-';
const noteVal = j.note || j.notes || '-';
if (sessMeta.key !== 'belajar') {
const badgeHtml = `<span class="badge ${sessMeta.badgeClass}">${AppConfig.escapeHtml(sessMeta.shortLabel)}</span>`;
const matText = j.agendaTitle || j.material || sessMeta.label;
const subInfo = sessMeta.key === 'agenda_khusus' ? 'Pembelajaran Ummi dilewatkan' : 'Tidak mengikuti KBM Ummi';
return `<tr><td class="text-center"><strong>${tmVal}</strong></td><td>${AppConfig.escapeHtml(j.date || '-')}</td><td>${badgeHtml}</td><td>${AppConfig.escapeHtml(subInfo)}</td><td><strong>${AppConfig.escapeHtml(matText)}</strong></td><td>${badgeHtml}<div class="text-muted small">${AppConfig.escapeHtml(j.action || sessMeta.label)}</div></td><td><span class="text-muted">${AppConfig.escapeHtml(j.teacherName || 'Guru')}</span></td><td><span class="text-muted small">-</span></td><td class="text-muted small">${AppConfig.escapeHtml(noteVal)}</td></tr>`;
}
const predInfo = (window.UMMIPages && UMMIPages.GRADE_PREDICATES && UMMIPages.GRADE_PREDICATES[j.score]) ? UMMIPages.GRADE_PREDICATES[j.score] : null;
const scoreLabel = j.predicate ? `${j.score || '-'} (${j.predicate})` : ((predInfo && predInfo.label) || j.score || '-');
const scoreAction = j.action || (predInfo && predInfo.desc) || '';
const parentAction = j.parentVerified ? `<span class="badge badge-success"><i class="ph ph-check-circle"></i> Disimak (${AppConfig.escapeHtml(j.parentVerifiedBy || 'Orang Tua')})</span>` : `<button type="button" class="btn btn-sm btn-outline btn-verify-ummi" data-student="${student.id}" data-journal="${j.id}"><i class="ph ph-check"></i> Simak di Rumah</button>`;
return `<tr><td class="text-center"><strong>${tmVal}</strong></td><td>${AppConfig.escapeHtml(j.date || '-')}</td><td><span class="badge badge-secondary">${AppConfig.escapeHtml(j.level || '-')}</span></td><td>Hal/Ayat: <strong>${AppConfig.escapeHtml(pageVal)}</strong></td><td>${AppConfig.escapeHtml(j.material || '-')}</td><td><span class="badge badge-primary">${AppConfig.escapeHtml(scoreLabel)}</span> <div class="text-muted small">${AppConfig.escapeHtml(scoreAction)}</div></td><td><span class="text-success"><i class="ph ph-user-check"></i> ${AppConfig.escapeHtml(j.teacherName || 'Guru')}</span></td><td>${parentAction}</td><td class="text-muted small">${AppConfig.escapeHtml(noteVal)}</td></tr>`;
}).join('') : '<tr><td colspan="9" class="text-center text-muted p-3">Belum ada catatan jurnal prestasi Ummi.</td></tr>';
const achieveListHtml = stuAchievements.length ? stuAchievements.map(ach => {
const isWin = (ach.participationType || 'Juara') === 'Juara' || (ach.rank && !ach.rank.toLowerCase().includes('partisipan') && !ach.rank.toLowerCase().includes('peserta'));
return `
<div class="ortu-achieve-card">
<div class="ortu-achieve-top">
<h5 class="ortu-achieve-title">${AppConfig.escapeHtml(ach.title || 'Lomba')}</h5>
<span class="badge ${isWin ? 'badge-success' : 'badge-secondary'}">${AppConfig.escapeHtml(ach.rank || (isWin ? 'Juara' : 'Partisipan'))}</span>
</div>
<div class="ortu-achieve-meta">
<span><i class="ph ph-calendar"></i> ${AppConfig.escapeHtml(ach.date || '-')}</span>
<span>·</span>
<span><i class="ph ph-globe"></i> Tingkat ${AppConfig.escapeHtml(ach.level || 'Kabupaten')}</span>
<span>·</span>
<span><i class="ph ph-tag"></i> ${AppConfig.escapeHtml(ach.category || 'Prestasi')}</span>
<span>·</span>
<span><i class="ph ph-certificate"></i> No: ${AppConfig.escapeHtml(ach.certificateNo || '-')}</span>
</div>
<div class="ortu-achieve-actions">
<a href="print.html?type=certificate&id=${ach.id}" target="_blank" class="btn btn-sm btn-primary"><i class="ph ph-printer"></i> Cetak Sertifikat Apresiasi</a>
</div>
</div>
`;
}).join('') : '<p class="text-muted p-3">Belum ada catatan keikutsertaan lomba atau prestasi ananda. Mari dukung dan eksplorasi minat bakat ananda bersama sekolah!</p>';
html += `
<section class="student-report" data-student-card="${student.id}">
<div class="card student-report-profile">
<div>
<h3>${AppConfig.escapeHtml(student.name)}</h3>
<p class="student-report-profile__meta text-muted">${cls ? AppConfig.escapeHtml(cls.name) : '-'} · Fase ${AppConfig.escapeHtml(phase)} · NIS: ${AppConfig.escapeHtml(student.nis || '-')} · NISN: ${AppConfig.escapeHtml(student.nisn || '-')} · TP ${AppConfig.escapeHtml(year)} Sem ${AppConfig.escapeHtml(String(sem))} · <span class="badge badge-success"><i class="ph ph-book-open"></i> Ummi: ${AppConfig.escapeHtml(currentUmmiLvl)}</span>${rankBadge}</p>
</div>
<div class="avg-score-header">
<div class="avg-score-label">Predikat Karakter</div>
<div class="avg-score">${AppConfig.escapeHtml(avgGrade)}</div>
${avgPred ? `<div class="text-xs text-muted">${AppConfig.escapeHtml(avgPred)}</div>` : ''}
</div>
</div>
<div class="tabs student-report-tabs">
<button type="button" class="btn btn-tab active" data-target="tab-karakter-${student.id}" data-student="${student.id}" data-tab="karakter"><i class="ph ph-star"></i> Karakter</button>
<button type="button" class="btn btn-tab" data-target="tab-akademik-${student.id}" data-student="${student.id}" data-tab="akademik"><i class="ph ph-books"></i> Akademik</button>
<button type="button" class="btn btn-tab" data-target="tab-jadwal-${student.id}" data-student="${student.id}" data-tab="jadwal"><i class="ph ph-calendar"></i> Jadwal Pelajaran</button>
<button type="button" class="btn btn-tab" data-target="tab-ummi-${student.id}" data-student="${student.id}" data-tab="ummi"><i class="ph ph-book-open"></i> Al-Qur'an (Ummi)</button>
<button type="button" class="btn btn-tab" data-target="tab-prestasi-${student.id}" data-student="${student.id}" data-tab="prestasi"><i class="ph ph-trophy"></i> Prestasi &amp; Lomba (${stuAchievements.length})</button>
<button type="button" class="btn btn-tab" data-target="tab-tagihan-${student.id}" data-student="${student.id}" data-tab="tagihan"><i class="ph ph-receipt"></i> Tagihan &amp; VA${stuUnpaidBills.length ? ` (${stuUnpaidBills.length})` : ''}</button>
<button type="button" class="btn btn-tab" data-target="tab-lain-${student.id}" data-student="${student.id}" data-tab="lain"><i class="ph ph-info"></i> Lainnya</button>
</div>
<div id="tab-karakter-${student.id}" class="tab-content active">
<div class="card-grid ortu-grid">
<div class="card ortu-inner-card">
<h3 class="card-title ortu-inner-title">Perkembangan Aspek Karakter (P3)</h3>
<div class="char-progress-list">${charCards}</div>
</div>
<div class="ortu-sub-grid">
<div class="card ortu-inner-card">
<h3 class="card-title ortu-inner-title">Grafik Profil Karakter</h3>
<div class="kepsek-chart-wrap"><canvas id="chart-${student.id}"></canvas></div>
</div>
</div>
</div>
</div>
<div id="tab-akademik-${student.id}" class="tab-content hidden">
<div class="card ortu-inner-card">
<h3 class="card-title ortu-inner-title">Nilai Capaian Kompetensi (Akademik)</h3>
<div class="table-responsive">
<table class="table">
<thead><tr><th>Mata Pelajaran</th><th class="text-center">PH</th><th class="text-center">STS</th><th class="text-center">SAS/SAT</th><th class="text-center">Rapor</th><th>Capaian Kompetensi (CP/TP)</th></tr></thead>
<tbody>${acadHtml}</tbody>
</table>
</div>
</div>
</div>
<div id="tab-jadwal-${student.id}" class="tab-content hidden">
<div class="card ortu-inner-card">
<h3 class="card-title ortu-inner-title"><i class="ph ph-calendar"></i> Jadwal Pembelajaran Kelas ${cls ? AppConfig.escapeHtml(cls.name) : ''}</h3>
<div class="card-grid" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-bottom:16px;">
<div style="background:var(--bg-subtle,#f8fafc); border:1px solid var(--border-color,#e2e8f0); border-radius:10px; padding:16px;">
<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
<strong style="color:var(--text-main); font-size:14px;"><i class="ph ph-sun"></i> Jadwal Pembelajaran Hari Ini (${todayDayName})</strong>
<span class="badge ${stuTodayScheds.length ? 'badge-primary' : 'badge-neutral'}">${stuTodayScheds.length} Mapel</span>
</div>
${renderChildSchedCards(stuTodayScheds, 'Tidak ada jadwal pelajaran hari ini.')}
</div>
<div style="background:var(--bg-subtle,#f8fafc); border:1px solid var(--border-color,#e2e8f0); border-radius:10px; padding:16px;">
<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
<strong style="color:var(--text-main); font-size:14px;"><i class="ph ph-backpack"></i> Persiapan Buku &amp; Seragam Besok (${tomorrowDayName})</strong>
<span class="badge ${stuTomorrowScheds.length ? 'badge-success' : 'badge-neutral'}">${stuTomorrowScheds.length} Mapel</span>
</div>
${renderChildSchedCards(stuTomorrowScheds, 'Tidak ada jadwal pelajaran besok.')}
</div>
</div>
<h4 style="margin:16px 0 8px 0; font-size:14px; color:var(--text-color);"><i class="ph ph-calendar-blank"></i> Jadwal Lengkap 1 Pekan</h4>
<div class="table-responsive">
<table class="table">
<thead><tr><th>Hari</th><th>Jam</th><th>Mata Pelajaran</th><th>Guru Pengampu</th></tr></thead>
<tbody>${stuFullWeekRows}</tbody>
</table>
</div>
</div>
</div>
<div id="tab-ummi-${student.id}" class="tab-content hidden">
<div class="card ortu-inner-card">
<div class="d-flex justify-between items-center" style="gap:15px;flex-wrap:wrap;border-bottom:1px solid var(--border-color);padding-bottom:12px;margin-bottom:15px;">
<div>
<h3 class="card-title ortu-inner-title" style="margin:0;"><i class="ph ph-book-open"></i> Pembelajaran Al-Qur'an (Metode Ummi)</h3>
<p class="text-muted small" style="margin:4px 0 0 0;">Rombel: <strong>${AppConfig.escapeHtml(ummiClassName)}</strong>${myUmmiClass && myUmmiClass.room ? ` · <i class="ph ph-map-pin"></i> ${AppConfig.escapeHtml(myUmmiClass.room)}` : ''} · Nilai Rapor BTQ: <strong>${isFin && acadGrades && acadGrades['SUB_BTQ'] && acadGrades['SUB_BTQ'].score !== undefined ? acadGrades['SUB_BTQ'].score : (isFin ? '-' : 'Menunggu Finalisasi')}</strong></p>
</div>
<div><span class="badge badge-success" style="font-size:13px;padding:6px 12px;"><i class="ph ph-bookmark-simple"></i> Tingkatan: ${AppConfig.escapeHtml(currentUmmiLvl)}</span></div>
</div>
${examBadge}
<h4 style="margin:16px 0 8px 0;font-size:14px;color:var(--text-color);"><i class="ph ph-notebook"></i> Kartu Prestasi &amp; Jurnal Harian Santri</h4>
<div class="table-responsive">
<table class="table">
<thead><tr><th class="text-center" style="width:45px;">TM</th><th>Tanggal</th><th>Jilid</th><th>Hal / Ayat</th><th>Materi Pokok</th><th>Nilai</th><th>Simak Guru</th><th>Simak Ortu</th><th>Catatan</th></tr></thead>
<tbody>${journalRows}</tbody>
</table>
</div>
</div>
</div>
<div id="tab-prestasi-${student.id}" class="tab-content hidden">
<div class="card ortu-inner-card">
<div class="d-flex justify-between items-center" style="gap:15px;flex-wrap:wrap;border-bottom:1px solid var(--border-color);padding-bottom:12px;margin-bottom:15px;">
<div>
<h3 class="card-title ortu-inner-title" style="margin:0;"><i class="ph ph-trophy"></i> Catatan Prestasi &amp; Lomba Ananda</h3>
<p class="text-muted small" style="margin:4px 0 0 0;">Apresiasi resmi SD Muhammadiyah 1 Sedati untuk ananda juara maupun peserta kontingen lomba.</p>
</div>
<div><span class="badge badge-primary">${stuAchievements.length} Catatan Lomba</span></div>
</div>
<div class="ortu-achieve-grid">
${achieveListHtml}
</div>
</div>
</div>
<div id="tab-tagihan-${student.id}" class="tab-content hidden">
<div class="card ortu-inner-card">
<h3 class="card-title ortu-inner-title"><i class="ph ph-receipt"></i> Tagihan &amp; Pembayaran</h3>
${OrtuPages.renderStudentBillsSection(stuBills, { qrisConfig, claimsByBillId })}
</div>
</div>
<div id="tab-lain-${student.id}" class="tab-content hidden">
<div class="card-grid ortu-grid">
<div class="card ortu-inner-card"><h3 class="card-title ortu-inner-title">Ketidakhadiran</h3>${attHtml}</div>
<div class="card ortu-inner-card"><h3 class="card-title ortu-inner-title">Catatan Wali Kelas</h3><p class="ortu-teacher-note">${isFin ? (teacherNote ? AppConfig.escapeHtml(teacherNote.note || '-') : '-') : 'Catatan wali kelas akan tampil setelah rapor difinalisasi.'}</p></div>
<div class="card ortu-inner-card"><h3 class="card-title ortu-inner-title">Ekstrakurikuler</h3><div class="table-responsive"><table class="table"><thead><tr><th>Kegiatan</th><th>Predikat</th><th>Keterangan</th></tr></thead><tbody>${extraHtml}</tbody></table></div></div>
<div class="card ortu-inner-card"><h3 class="card-title ortu-inner-title">Kokurikuler (Proyek P5)</h3>${cocurrHtml}</div>
</div>
</div>
</section>
`;
}
html += OrtuPages.renderQrisPaymentModalHtml(qrisConfig);
container.innerHTML = html;
AppConfig.renderBulletinBoard(container.querySelector('#ortu-bulletin-container'), { user: Auth.userData || Auth.currentUser });
if (studentArr.length > 1) {
container.querySelectorAll('[data-child-filter]').forEach(btn => {
btn.addEventListener('click', (e) => {
container.querySelectorAll('[data-child-filter]').forEach(b => b.classList.remove('active'));
btn.classList.add('active');
const filter = btn.dataset.childFilter;
container.querySelectorAll('[data-student-card]').forEach(card => {
if (filter === 'all' || card.dataset.studentCard === filter) {
card.classList.remove('hidden');
} else {
card.classList.add('hidden');
}
});
});
});
}
container.querySelectorAll('.btn-tab').forEach(btn => {
btn.addEventListener('click', (e) => {
const studentId = e.currentTarget.dataset.student;
const tabName = e.currentTarget.dataset.tab;
if (studentId && tabName) OrtuPages.switchTab(studentId, tabName);
});
});
OrtuPages.bindBillingActions(container, { bills: studentBillsList, qrisConfig, studentMap: Object.fromEntries(studentArr.map(s => [s.id, s])), classes, onSubmitted: () => OrtuPages.renderDashboard(container) });
container.querySelectorAll('.btn-verify-ummi').forEach(btn => {
btn.addEventListener('click', async (e) => {
const targetBtn = e.currentTarget;
const studentId = targetBtn.dataset.student;
const journalId = targetBtn.dataset.journal;
targetBtn.disabled = true;
targetBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
try {
await DB.verifyParentUmmiJournal(studentId, journalId, (Auth.userData && Auth.userData.name) || (Auth.currentUser && Auth.currentUser.displayName) || 'Orang Tua / Wali');
await OrtuPages.renderDashboard(container);
} catch (err) {
alert('Gagal memverifikasi jurnal.');
targetBtn.disabled = false;
targetBtn.innerHTML = '<i class="ph ph-check"></i> Simak di Rumah';
}
});
});
container.querySelectorAll('.btn-save-tracer').forEach(btn => {
btn.addEventListener('click', async (e) => {
const targetBtn = e.currentTarget;
const studentId = targetBtn.dataset.student;
const form = document.getElementById(`form-tracer-${studentId}`);
if (!form) return;
const phone = form.querySelector('.tracer-phone').value.trim();
const email = form.querySelector('.tracer-email').value.trim();
const schoolType = form.querySelector('.tracer-type').value;
const destinationSchool = form.querySelector('.tracer-school').value.trim();
const entryTrack = form.querySelector('.tracer-track')?.value || 'Zonasi';
const currentActivity = form.querySelector('.tracer-activity').value.trim();
const achievements = form.querySelector('.tracer-achievements')?.value.trim() || '';
targetBtn.disabled = true;
targetBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
try {
await DB.saveAlumni(studentId, {
phone,
email,
schoolType,
destinationSchool,
entryTrack,
currentActivity,
achievements
});
if (Auth.userData && Auth.userData.alumniTracer) {
await db.ref(`users/${Auth.currentUser.uid}/alumniTracer`).remove().catch(() => {});
delete Auth.userData.alumniTracer;
}
targetBtn.innerHTML = '<i class="ph ph-check"></i> Data Alumni Tersimpan';
setTimeout(() => {
targetBtn.disabled = false;
targetBtn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Pembaruan Data Alumni';
}, 2500);
} catch (err) {
console.error(err);
alert('Gagal menyimpan pembaruan kontak alumni.');
targetBtn.disabled = false;
targetBtn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan Pembaruan Data Alumni';
}
});
});
for (const student of studentArr) {
const isPraSd = Boolean(student.isPraSd || student.status === 'Calon Siswa' || (!student.classId && currentMonth < 6));
const isAlumni = Boolean(student.status === 'Alumni' || student.status === 'Lulus' || student.isAlumni || student.classId === 'ALUMNI');
const praSdStartYear = String(year || '2026/2027').split('/')[0] || '2026';
if (isPraSd || isAlumni) continue;
const scores = scoresByStudent[student.id] || {};
const labels = charArr.map(c => c.name);
const values = charArr.map(c => AppConfig.characterGradeToNumeric(scores[c.id] && scores[c.id].score));
const canvas = document.getElementById(`chart-${student.id}`);
if (typeof Chart !== 'undefined' && canvas) {
if (OrtuPages.charts[student.id]) {
OrtuPages.charts[student.id].destroy();
}
OrtuPages.charts[student.id] = new Chart(canvas, {
type: 'bar',
data: {
labels,
datasets: [{
label: 'Predikat Karakter',
data: values,
backgroundColor: values.map(v => v >= 4 ? 'rgba(59,130,246,0.75)' : v >= 3 ? 'rgba(16,185,129,0.75)' : v >= 2 ? 'rgba(245,158,11,0.75)' : 'rgba(239,68,68,0.75)'),
borderRadius: 6,
maxBarThickness: 36
}]
},
options: {
responsive: true,
scales: {
y: {
beginAtZero: true,
max: 4,
ticks: {
stepSize: 1,
callback: (v) => AppConfig.numericToCharacterGrade(v) || ''
}
},
x: {
ticks: {
font: {
size: 10
}
}
}
},
plugins: {
legend: {
display: false
}
}
}
});
}
}
},
switchTab(studentId, tabName) {
const card = document.querySelector(`[data-student-card="${studentId}"]`);
if (!card) return;
card.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
card.querySelectorAll('.btn-tab').forEach(b => {
if (b.dataset.student === studentId) b.classList.remove('active');
});
const targetTab = card.querySelector(`#tab-${tabName}-${studentId}`);
if (targetTab) targetTab.classList.remove('hidden');
const targetBtn = card.querySelector(`[data-target="tab-${tabName}-${studentId}"]`);
if (targetBtn) targetBtn.classList.add('active');
},
async renderReportCard(container) {
Router.setTitle('Rapor Digital Siswa', 'Lembar Rapor Resmi Kurikulum Merdeka');
const myStudents = await DB.getStudentsByParent(Auth.currentUser.uid);
const studentArr = DB.toArray(myStudents);
if (!studentArr.length) {
container.innerHTML = `<div class="card panel-callout ortu-empty-panel"><div class="ortu-empty-icon"><i class="ph ph-users-three"></i></div><h3 class="ortu-empty-title">Akun belum terhubung</h3><p class="text-muted">Silakan hubungi wali kelas atau admin sekolah untuk menautkan akun ini ke data anak Anda.</p></div>`;
return;
}
const settings = await DB.getSettings().catch(() => ({}));
const year = (settings && settings.currentAcademicYear) || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
const sem = (settings && settings.currentSemester) || AppConfig.DEFAULT_SETTINGS.currentSemester;
const classes = await DB.getClasses().catch(() => ({}));
const currentMonth = new Date().getMonth();
let cardsHtml = '';
for (const student of studentArr) {
const isPraSd = Boolean(student.isPraSd || student.status === 'Calon Siswa' || (!student.classId && currentMonth < 6));
const isAlumni = Boolean(student.status === 'Alumni' || student.status === 'Lulus' || student.isAlumni || student.classId === 'ALUMNI');
const praSdStartYear = String(year || '2026/2027').split('/')[0] || '2026';
if (isPraSd) {
cardsHtml += `
<div class="card section-block ortu-rapor-card">
<div class="ortu-rapor-header">
<div>
<h3 class="ortu-rapor-title">${AppConfig.escapeHtml(student.name)}</h3>
<p class="ortu-rapor-meta text-muted">Status: Calon Siswa (Pra SD) · NIS: ${AppConfig.escapeHtml(student.nis || '-')}</p>
</div>
<div class="ortu-rapor-badges">
<span class="badge badge-primary"><i class="ph ph-sparkle"></i> Pengenalan Rapor Digital</span>
<span class="badge badge-secondary"><i class="ph ph-hourglass-medium"></i> Aktif Juli ${AppConfig.escapeHtml(praSdStartYear)}</span>
</div>
</div>
<div class="ortu-preview-grid">
<div class="ortu-preview-card">
<h5 class="ortu-preview-title"><i class="ph ph-heart-straight text-danger"></i> Asesmen Karakter</h5>
<p class="ortu-preview-desc">Pemantauan 6 Dimensi Profil Pelajar Pancasila, pembiasaan sholat berjamaah, dan adab Islami harian.</p>
</div>
<div class="ortu-preview-card">
<h5 class="ortu-preview-title"><i class="ph ph-book-open text-primary"></i> BTQ Ummi &amp; Tahfidz</h5>
<p class="ortu-preview-desc">Evaluasi tartil metode Ummi Foundation, munaqasyah Al-Qur'an, dan hafalan juz 30 terstandar.</p>
</div>
<div class="ortu-preview-card">
<h5 class="ortu-preview-title"><i class="ph ph-certificate text-success"></i> Capaian Akademik</h5>
<p class="ortu-preview-desc">Lembar rapor resmi Kurikulum Merdeka format F4 lengkap dengan deskripsi capaian per kompetensi.</p>
</div>
</div>
<div class="ortu-rapor-footer">
<p class="ortu-rapor-note text-muted">Lembar Rapor Digital resmi format F4 akan otomatis terisi dan dapat dicetak setelah ananda resmi mengikuti pembelajaran pada Tahun Ajaran Baru ${AppConfig.escapeHtml(year)}.</p>
<div class="ortu-rapor-actions">
<a href="#/dashboard" class="btn btn-primary ortu-rapor-btn"><i class="ph ph-arrow-left"></i> Kembali ke Dashboard Pra SD</a>
</div>
</div>
</div>
`;
continue;
}
if (isAlumni) {
const gradYear = student.graduationYear || student.tahunLulus || year;
const history = await DB.getStudentLearningHistory(student.id, { skipCurrentEmpty: true });
cardsHtml += `
<div class="card section-block ortu-rapor-card">
<div class="ortu-rapor-header">
<div>
<h3 class="ortu-rapor-title">${AppConfig.escapeHtml(student.name)}</h3>
<p class="ortu-rapor-meta text-muted">Alumni Lulus · NIS: ${AppConfig.escapeHtml(student.nis || '-')} · NISN: ${AppConfig.escapeHtml(student.nisn || '-')} · Tahun Lulus ${AppConfig.escapeHtml(gradYear)}</p>
</div>
<div class="ortu-rapor-badges">
<span class="badge badge-success ortu-rapor-badge"><i class="ph ph-graduation-cap"></i> Arsip Alumni Lulus</span>
</div>
</div>
<div class="ortu-rapor-footer">
<p class="ortu-rapor-note text-muted">Akun alumni tetap aktif untuk mengakses arsip E-Rapor kelulusan serta seluruh riwayat hasil belajar selama di SD Muhammadiyah 1 Sedati.</p>
<div class="ortu-rapor-actions">
<a href="print.html?id=${student.id}&sem=2&year=${encodeURIComponent(gradYear)}" target="_blank" class="btn btn-primary ortu-rapor-btn"><i class="ph ph-printer"></i> Cetak E-Rapor Kelulusan</a>
</div>
</div>
</div>
${history.length ? `
<div class="card section-block ortu-history-block">
<h4 class="card-title"><i class="ph ph-clock-counter-clockwise"></i> Arsip Laporan Pembelajaran &amp; Rapor (${AppConfig.escapeHtml(student.name)})</h4>
<p class="text-muted small">Seluruh riwayat capaian belajar dan E-Rapor dari jenjang SD terdahulu:</p>
<div class="history-list">
${history.map(h => `
<div class="history-card-item">
<div class="history-card-header">
<div>
<strong>T.A ${AppConfig.escapeHtml(h.year)} — Semester ${h.sem}</strong>
<div class="history-card-meta">
Rata-rata Nilai: <strong>${h.avgScore}</strong> (${h.gradeCount} Mapel) · Sakit: ${h.attendance.sakit || 0}, Izin: ${h.attendance.izin || 0}, Alpa: ${h.attendance.alpa || 0}
</div>
</div>
<a href="print.html?id=${student.id}&sem=${h.sem}&year=${encodeURIComponent(h.year)}" target="_blank" class="btn btn-outline btn-sm">
<i class="ph ph-printer"></i> Cetak Rapor Sem ${h.sem}
</a>
</div>
${h.note && h.note !== '-' ? `<p class="small text-muted mb-0"><strong>Catatan Wali Kelas:</strong> ${AppConfig.escapeHtml(h.note)}</p>` : ''}
</div>
`).join('')}
</div>
</div>` : '<div class="card section-block"><div class="card-body text-muted">Belum ada arsip semester digital terdahulu yang tercatat pada sistem.</div></div>'}
`;
continue;
}
const cls = classes[student.classId] || {};
const [finalization, rankResult, history] = await Promise.all([
DB.getRaporFinalization(year, sem, student.classId),
DB.getStudentClassRank(year, sem, student.id, student.classId),
DB.getStudentLearningHistory(student.id)
]);
const isFin = finalization && finalization.finalized;
const rankBadge = (isFin && rankResult && rankResult.isTop10 && rankResult.text) ? `<span class="badge badge-primary ortu-rapor-badge"><i class="ph ph-medal"></i> ${AppConfig.escapeHtml(rankResult.text)}</span>` : '';
const pastReports = (history || []).filter(h => !(h.year === year && h.sem === sem));
let historyHtml = '';
if (pastReports.length) {
historyHtml = `
<div class="card section-block ortu-history-block">
<h4 class="card-title"><i class="ph ph-clock-counter-clockwise"></i> Riwayat Laporan Pembelajaran &amp; Rapor (${AppConfig.escapeHtml(student.name)})</h4>
<p class="text-muted small">Arsip capaian belajar dan e-rapor ananda dari tingkat kelas sebelumnya:</p>
<div class="history-list">
${pastReports.map(h => `
<div class="history-card-item">
<div class="history-card-header">
<div>
<strong>T.A ${AppConfig.escapeHtml(h.year)} — Semester ${h.sem}</strong>
<div class="history-card-meta">
Rata-rata Nilai: <strong>${h.avgScore}</strong> (${h.gradeCount} Mapel) · Sakit: ${h.attendance.sakit || 0}, Izin: ${h.attendance.izin || 0}, Alpa: ${h.attendance.alpa || 0}
</div>
</div>
<a href="print.html?id=${student.id}&sem=${h.sem}&year=${encodeURIComponent(h.year)}" target="_blank" class="btn btn-outline btn-sm">
<i class="ph ph-printer"></i> Cetak Rapor Sem ${h.sem}
</a>
</div>
${h.note && h.note !== '-' ? `<p class="small text-muted mb-0"><strong>Catatan Wali Kelas:</strong> ${AppConfig.escapeHtml(h.note)}</p>` : ''}
</div>
`).join('')}
</div>
</div>
`;
}
cardsHtml += `
<div class="card section-block ortu-rapor-card">
<div class="ortu-rapor-header">
<div>
<h3 class="ortu-rapor-title">${AppConfig.escapeHtml(student.name)}</h3>
<p class="ortu-rapor-meta text-muted">${cls.name || (isAlumni ? 'Alumni' : '-')} · NIS: ${AppConfig.escapeHtml(student.nis || '-')} · NISN: ${AppConfig.escapeHtml(student.nisn || '-')} · T.A ${AppConfig.escapeHtml(year)} Sem ${AppConfig.escapeHtml(String(sem))}</p>
</div>
<div class="ortu-rapor-badges">
<span class="badge ${isFin ? 'badge-success' : 'badge-warning'} ortu-rapor-badge">
<i class="ph ${isFin ? 'ph-check-circle' : 'ph-clock'}"></i> ${isFin ? 'Rapor Difinalisasi' : 'Proses Rekapitulasi'}
</span>
${rankBadge}
</div>
</div>
<div class="ortu-rapor-footer">
<p class="ortu-rapor-note text-muted">
${isFin ? 'Rapor semester ini telah difinalisasi oleh wali kelas. Anda dapat langsung mencetak lembar rapor format F4 resmi.' : 'Wali kelas sedang melakukan rekapitulasi nilai akhir. Lembar cetak rapor akan dapat diunduh setelah difinalisasi oleh sekolah.'}
</p>
<div class="ortu-rapor-actions">
${isFin ? `<a href="print.html?id=${student.id}&sem=${sem}&year=${encodeURIComponent(year)}" target="_blank" class="btn btn-primary ortu-rapor-btn"><i class="ph ph-printer"></i> Cetak Lembar Rapor F4</a>` : `<button type="button" class="btn btn-outline ortu-rapor-btn" disabled><i class="ph ph-lock"></i> Menunggu Finalisasi Wali Kelas</button>`}
</div>
</div>
</div>
${historyHtml}
`;
}
container.innerHTML = `
<div class="ortu-rapor-head-wrap">
<h2 class="ortu-rapor-main-title">E-Rapor &amp; Riwayat Belajar</h2>
<p class="text-muted">Unduh lembar hasil belajar resmi format F4 atau pantau arsip semester terdahulu.</p>
</div>
${cardsHtml}
`;
},
async renderBillsPage(container) {
Router.setTitle('Tagihan & Pembayaran', 'Pantau tagihan ananda, bayar via QRIS atau VA, dan cetak invoice.');
const myStudents = await DB.getStudentsByParent(Auth.currentUser.uid);
const studentArr = DB.toArray(myStudents);
if (!studentArr.length) {
container.innerHTML = `<div class="card panel-callout ortu-empty-panel"><div class="ortu-empty-icon"><i class="ph ph-users-three"></i></div><h3 class="ortu-empty-title">Akun belum terhubung</h3><p class="text-muted">Silakan hubungi wali kelas atau admin sekolah untuk menautkan akun ini ke data anak Anda.</p></div>`;
return;
}
const [classes, studentBillsList, qrisConfig, qrisClaimsData] = await Promise.all([
DB.getClasses().catch(() => ({})),
DB.getStudentBillsByStudentIds ? DB.getStudentBillsByStudentIds(studentArr.map(s => s.id)).catch(() => []) : Promise.resolve([]),
DB.getQrisConfig ? DB.getQrisConfig().catch(() => ({})) : Promise.resolve({}),
DB.getQrisClaimsByStudentIds ? DB.getQrisClaimsByStudentIds(studentArr.map(s => s.id)).catch(() => ({})) : Promise.resolve({})
]);
const claimsByBillId = {};
DB.toArray(qrisClaimsData).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0)).forEach(c => {
if (c && c.billId && !claimsByBillId[c.billId]) claimsByBillId[c.billId] = c;
});
const billsByStudent = {};
let totalOpenCount = 0;
let totalRemaining = 0;
let totalPaid = 0;
(studentBillsList || []).forEach(b => {
if (!b || !b.studentId) return;
if (!billsByStudent[b.studentId]) billsByStudent[b.studentId] = [];
billsByStudent[b.studentId].push(b);
const bal = AppConfig.getBillBalance ? AppConfig.getBillBalance(b) : { total: Number(b.amount || 0), paid: 0, remaining: Number(b.amount || 0), isPaid: false, isFree: false };
if (!bal.isFree) {
totalPaid += bal.paid;
if (!bal.isPaid && bal.remaining > 0) {
totalRemaining += bal.remaining;
totalOpenCount++;
}
}
});
const formatRp = (val) => 'Rp ' + Number(val || 0).toLocaleString('id-ID');
const sectionsHtml = studentArr.map((student) => {
const cls = classes[student.classId] || {};
const stuBills = billsByStudent[student.id] || [];
const metaText = student.isPraSd || student.status === 'Calon Siswa'
? `Calon Siswa (Pra SD) · NIS: ${AppConfig.escapeHtml(student.nis || '-')}`
: (student.status === 'Lulus' || student.status === 'Alumni' || student.classId === 'ALUMNI'
? `Alumni Lulus · NIS: ${AppConfig.escapeHtml(student.nis || '-')}`
: `${AppConfig.escapeHtml(cls.name || '-')} · NIS: ${AppConfig.escapeHtml(student.nis || '-')}`);
return `<section class="card section-block">
<div class="card-header">
<div>
<h3 class="card-title"><i class="ph ph-receipt"></i> ${AppConfig.escapeHtml(student.name)}</h3>
<p class="text-muted small">${metaText}</p>
</div>
<span class="badge ${stuBills.length ? 'badge-primary' : 'badge-neutral'}">${stuBills.length} Tagihan</span>
</div>
<div class="card-body">
${OrtuPages.renderStudentBillsSection(stuBills, { qrisConfig, claimsByBillId })}
</div>
</section>`;
}).join('');
container.innerHTML = `
<div class="fin-summary-grid section-spacer">
<div class="card stat-card warning">
<div class="stat-icon stat-icon--warning"><i class="ph ph-receipt"></i></div>
<div><p class="stat-value">${totalOpenCount}</p><p class="stat-label text-muted">Tagihan Belum Lunas</p></div>
</div>
<div class="card stat-card danger">
<div class="stat-icon stat-icon--danger"><i class="ph ph-wallet"></i></div>
<div><p class="stat-value">${formatRp(totalRemaining)}</p><p class="stat-label text-muted">Kurang / Sisa Tagihan</p></div>
</div>
<div class="card stat-card success">
<div class="stat-icon stat-icon--success"><i class="ph ph-check-circle"></i></div>
<div><p class="stat-value">${formatRp(totalPaid)}</p><p class="stat-label text-muted">Sudah Dibayarkan</p></div>
</div>
</div>
${sectionsHtml}
${OrtuPages.renderQrisPaymentModalHtml(qrisConfig)}
`;
OrtuPages.bindBillingActions(container, { bills: studentBillsList, qrisConfig, studentMap: Object.fromEntries(studentArr.map(s => [s.id, s])), classes, onSubmitted: () => OrtuPages.renderBillsPage(container) });
}
};