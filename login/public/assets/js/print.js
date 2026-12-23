const urlParams = new URLSearchParams(window.location.search);
document.addEventListener('DOMContentLoaded', () => {
  const type = urlParams.get('type') || 'report';
  const id = urlParams.get('id');
  const classId = urlParams.get('classId');
  const container = document.getElementById('print-container');
  if (type === 'certificate') {
    document.title = 'Cetak Sertifikat | SD Muhammadiyah 1 Sedati';
    document.documentElement.classList.add('certificate-mode');
    document.body.classList.add('certificate-mode');
    if (container) {
      container.innerHTML = '<p class="print-loading-message">Memuat sertifikat resmi...</p>';
    }
  } else if (type === 'batch') {
    document.title = 'Cetak Massal Rapor | SD Muhammadiyah 1 Sedati';
    if (container) {
      container.innerHTML = '<p class="print-loading-message">Menyiapkan seluruh lembar rapor rombel...</p>';
    }
  }
  if (type === 'batch') {
    if (!classId) {
      container.innerHTML = '<p class="print-error-text">Error: Parameter kelas (classId) tidak ditemukan.</p>';
      return;
    }
  } else if (!id) {
    container.innerHTML = '<p class="print-error-text">Error: Parameter ID tidak ditemukan.</p>';
    return;
  }
  const checkDB = setInterval(() => {
    if (typeof DB !== 'undefined' && firebase.auth) {
      clearInterval(checkDB);
      firebase.auth().onAuthStateChanged(async user => {
        if (user) {
          if (type === 'certificate') {
            await generateCertificate(id, container);
          } else if (type === 'batch') {
            await generateBatchReport(classId, container);
          } else {
            await generateReport(id, container);
          }
        } else {
          container.innerHTML = '<p class="print-error-text">Harap login terlebih dahulu untuk mencetak dokumen resmi.</p>';
        }
      });
    }
  }, 100);
});
function _escPrint(val) {
  return (window.AppConfig && AppConfig.escapeHtml) ? AppConfig.escapeHtml(val) : String(val || '');
}
function _normSubjectCategory(cat) {
  const c = (cat || '').toLowerCase();
  if (c === 'agama') return 'Agama';
  if (c === 'standar' || c === 'umum') return 'Umum';
  if (c === 'lokal' || c === 'muatan lokal') return 'Muatan Lokal';
  if (c === 'kekhasan') return 'Kekhasan';
  return 'Umum';
}
async function _resolveReportPrintContext(settings, cls, subjectsObj, ekskulsObj, charactersObj, allUsersObj, directoryObj, classGrades = {}, finalization = null) {
  const subjects = (window.AppConfig && AppConfig.resolveRaporSubjects)
    ? AppConfig.resolveRaporSubjects(subjectsObj, cls, classGrades, { includeBtq: true })
    : DB.toArray(subjectsObj).filter(s => s && s.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
  const ekskuls = DB.toArray(ekskulsObj);
  const characters = DB.toArray(charactersObj).filter(c => c && c.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
  const usersMap = allUsersObj || {};
  const dirList = DB.toArray(directoryObj || {});
  const normPersonName = (nm) => String(nm || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const findDirProfile = (uid, name) => dirList.find(d => d && ((uid && d.userId === uid) || (name && d.name && normPersonName(d.name) === normPersonName(name)))) || null;
  const kepsekInfo = (window.AppConfig && AppConfig.getHeadmasterProfile)
    ? AppConfig.getHeadmasterProfile(settings, usersMap, directoryObj, finalization)
    : { name: AppConfig.SCHOOL_PROFILE?.headmaster || 'Kepala Sekolah', nbm: AppConfig.SCHOOL_PROFILE?.headmasterNbm || '-', label: 'NBM' };
  const kepsekName = kepsekInfo.name;
  const headmasterNBM = kepsekInfo.nbm;
  const headmasterIdLabel = kepsekInfo.label || 'NBM';
  const waliKelasUser = cls.teacherId ? (usersMap[cls.teacherId] || await DB.getUser(cls.teacherId).catch(() => null)) : null;
  const waliKelasName = (finalization && finalization.waliKelasName) || (waliKelasUser && waliKelasUser.name) || cls.teacherName || '_______________';
  const waliKelasDir = findDirProfile(cls.teacherId, waliKelasName);
  const waliKelasNBM = (finalization && finalization.waliKelasNbm && finalization.waliKelasNbm !== '-')
    ? finalization.waliKelasNbm
    : ((window.AppConfig && AppConfig.resolveEmployeeNbm)
      ? AppConfig.resolveEmployeeNbm(waliKelasUser, waliKelasDir)
      : ((waliKelasDir && waliKelasDir.nbm) || (waliKelasUser && (waliKelasUser.nbm || waliKelasUser.nuptk || waliKelasUser.nip)) || '-'));
  const waliKelasIdLabel = (waliKelasDir?.nbm || waliKelasUser?.nbm || (finalization && finalization.waliKelasNbm)) ? 'NBM' : ((waliKelasDir?.nuptk || waliKelasUser?.nuptk) ? 'NUPTK' : 'NBM');
  const scoreLegendHtml = (window.AppConfig && AppConfig.getCharacterScorePredicate)
    ? (AppConfig.CHARACTER_GRADE_SCALE || ['A', 'B', 'C', 'D']).map(g => `${g} = ${_escPrint(AppConfig.getCharacterScorePredicate(g))}`).join('<br>')
    : 'A = Sangat Baik<br>B = Baik<br>C = Mulai Berkembang<br>D = Perlu Bimbingan';
  return { cls, subjects, ekskuls, characters, settings, finalization, kepsekName, headmasterNBM, headmasterIdLabel, waliKelasName, waliKelasNBM, waliKelasIdLabel, scoreLegendHtml };
}
function _formatMultilinePrint(raw) {
  return _escPrint(String(raw || '').trim()).replace(/\r?\n/g, '<br>');
}
function _formatGradeCell(grade = {}) {
  const raw = grade.score;
  if (raw === null || raw === undefined || String(raw).trim() === '') return { scoreText: '', predText: '' };
  const num = Number(raw);
  if (!Number.isFinite(num)) return { scoreText: _escPrint(raw), predText: '' };
  const rounded = Math.round(num);
  const pred = (window.AppConfig && AppConfig.getAcademicScorePredicate) ? AppConfig.getAcademicScorePredicate(rounded) : { letter: '' };
  return { scoreText: String(rounded), predText: pred.letter === '-' ? '' : pred.letter };
}
function _buildStudentReportPagesHtml(ctx, { student, academic = {}, cocu = null, stuEks = {}, att = null, note = null, chars = {}, rankResult = null, year, sem, isFirst = true }) {
  const { cls, subjects, ekskuls, characters, settings, finalization, kepsekName, headmasterNBM, headmasterIdLabel, waliKelasName, waliKelasNBM, waliKelasIdLabel, scoreLegendHtml } = ctx;
  const schoolProfile = (window.AppConfig && AppConfig.SCHOOL_PROFILE) || { name: 'SD Muhammadiyah 1 Sedati', address: 'Jl. H. Syukur No. 65, Sedati' };
  const reportDateLabel = (window.AppConfig && AppConfig.formatReportDateId)
    ? AppConfig.formatReportDateId(settings?.reportDate, year, sem, finalization)
    : `___ ________ ${new Date().getFullYear()}`;
  const isCurrentPeriod = settings && String(year) === String(settings.currentAcademicYear || '') && String(sem) === String(settings.currentSemester || '');
  const rankText = (rankResult && rankResult.isTop10 && rankResult.text) ? rankResult.text : '';
  const buildCapaianHtml = (grade = {}) => {
    const pos = grade.descPositive || grade.competency || '';
    const neg = grade.descNegative || '';
    if (!pos && !neg) return '<p>-</p>';
    return `${pos ? `<p>${_formatMultilinePrint(pos)}</p>` : ''}${neg ? `<p>${_formatMultilinePrint(neg)}</p>` : ''}`;
  };
  const getGroupHtml = (groupName, startNo, groupLabel) => {
    const groupSubjects = subjects.filter(s => _normSubjectCategory(s.category) === groupName);
    if (!groupSubjects.length) return '';
    let html = `
      <tr>
          <td class="text-center print-group-num" rowspan="${groupSubjects.length + 1}">${startNo}.</td>
          <td><strong>${_escPrint(groupLabel)}</strong></td>
          <td class="text-center"></td>
          <td class="text-center"></td>
          <td class="capaian-box"></td>
      </tr>
    `;
    groupSubjects.forEach((sub, idx) => {
      const grade = academic[sub.id] || {};
      const cell = _formatGradeCell(grade);
      html += `
        <tr class="sub-subject">
            <td>${startNo}.${idx + 1} ${_escPrint(sub.name)}</td>
            <td class="text-center">${cell.scoreText}</td>
            <td class="text-center">${_escPrint(cell.predText)}</td>
            <td class="capaian-box">${buildCapaianHtml(grade)}</td>
        </tr>
      `;
    });
    return html;
  };
  const getGeneralHtml = (startNo) => {
    const generalSubjects = subjects.filter(s => _normSubjectCategory(s.category) === 'Umum');
    if (!generalSubjects.length) return { html: '', count: 0 };
    let html = '';
    generalSubjects.forEach((sub, idx) => {
      const grade = academic[sub.id] || {};
      const cell = _formatGradeCell(grade);
      html += `
        <tr>
            <td class="text-center">${startNo + idx}.</td>
            <td>${_escPrint(sub.name)}</td>
            <td class="text-center">${cell.scoreText}</td>
            <td class="text-center">${_escPrint(cell.predText)}</td>
            <td class="capaian-box">${buildCapaianHtml(grade)}</td>
        </tr>
      `;
    });
    return { html, count: generalSubjects.length };
  };
  let tableHtml = '';
  let currentNo = 1;
  tableHtml += getGroupHtml('Agama', currentNo, 'Pendidikan Agama');
  if (subjects.some(s => _normSubjectCategory(s.category) === 'Agama')) currentNo++;
  const general = getGeneralHtml(currentNo);
  tableHtml += general.html;
  currentNo += general.count;
  tableHtml += getGroupHtml('Muatan Lokal', currentNo, 'Muatan Lokal');
  if (subjects.some(s => _normSubjectCategory(s.category) === 'Muatan Lokal')) currentNo++;
  const kekhasanSubjects = subjects.filter(s => _normSubjectCategory(s.category) === 'Kekhasan');
  kekhasanSubjects.forEach((sub, idx) => {
    const grade = academic[sub.id] || {};
    const cell = _formatGradeCell(grade);
    tableHtml += `
      <tr>
          <td class="text-center">${currentNo + idx}.</td>
          <td>${_escPrint(sub.name)}</td>
          <td class="text-center">${cell.scoreText}</td>
          <td class="text-center">${_escPrint(cell.predText)}</td>
          <td class="capaian-box">${buildCapaianHtml(grade)}</td>
      </tr>
    `;
  });
  const stuEksMap = new Map();
  if (isCurrentPeriod) {
    Object.keys(student.extracurriculars || {}).forEach(eid => {
      if (student.extracurriculars[eid]) stuEksMap.set(eid, { id: eid });
    });
    ekskuls.forEach(x => {
      if (x.students && x.students[student.id]) stuEksMap.set(x.id, { id: x.id });
    });
  }
  DB.toArray(stuEks).forEach(e => {
    const eid = e.extraId || e.id;
    if (eid) stuEksMap.set(eid, { ...(stuEksMap.get(eid) || {}), ...e, id: eid });
  });
  const combinedEks = Array.from(stuEksMap.values());
  let eksHtml = '';
  if (combinedEks.length) {
    combinedEks.forEach((e, i) => {
      const masterEks = ekskuls.find(x => x.id === e.id);
      const eksName = masterEks ? masterEks.name : (e.name || e.id || '-');
      const scoreVal = (window.AppConfig && AppConfig.normalizeEkstraGrade)
        ? AppConfig.normalizeEkstraGrade(e.score || e.predicate)
        : String(e.score || '').trim().toUpperCase();
      const rawDesc = e.shortDescription || e.description || e.desc || '';
      const formattedDesc = (window.AppConfig && AppConfig.formatEkstraDescription)
        ? AppConfig.formatEkstraDescription(scoreVal, rawDesc, eksName)
        : (rawDesc || `Aktif mengikuti kegiatan ekstrakurikuler ${eksName}.`);
      eksHtml += `
        <tr>
            <td class="text-center">${i + 1}</td>
            <td>${_escPrint(eksName)}</td>
            <td class="text-center"><strong>${_escPrint(scoreVal || '-')}</strong></td>
            <td>${_escPrint(formattedDesc || `Aktif mengikuti kegiatan ekstrakurikuler ${eksName}.`)}</td>
        </tr>
      `;
    });
  } else {
    eksHtml = '<tr><td colspan="4" class="text-center text-muted">Belum ada data ekstrakurikuler</td></tr>';
  }
  let characterRows = '';
  characters.forEach((c, idx) => {
    const saved = chars[c.id] || {};
    const grade = (window.AppConfig && AppConfig.normalizeCharacterGrade)
      ? AppConfig.normalizeCharacterGrade(saved.score)
      : String(saved.score || '').trim().toUpperCase();
    const rawShort = saved.shortDescription || saved.description || c.shortDescription || '';
    const formattedDesc = grade
      ? ((window.AppConfig && AppConfig.formatCharacterDescription)
        ? AppConfig.formatCharacterDescription(grade, rawShort, c.name)
        : (saved.description || '-'))
      : '-';
    characterRows += `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td>${_escPrint(c.name)}</td>
        <td class="text-center"><strong>${_escPrint(grade || '-')}</strong></td>
        <td>${_escPrint(formattedDesc)}</td>
      </tr>
    `;
  });
  const lampiranHtml = `
    <div class="page page-break">
      <h2 class="text-center lampiran-heading">LAMPIRAN PERKEMBANGAN KARAKTER</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th class="print-col-no">No.</th>
            <th class="print-col-char-aspect">Aspek Karakter / Akhlak</th>
            <th class="print-col-eks-pred">Predikat</th>
            <th class="print-col-char-desc">Keterangan</th>
          </tr>
        </thead>
        <tbody>
          ${characterRows || '<tr><td colspan="4" class="text-center text-muted">Belum ada data karakter</td></tr>'}
        </tbody>
      </table>
      <p class="char-legend-note">Keterangan Predikat:<br>${scoreLegendHtml}</p>
    </div>
  `;
  const decisionHtml = (Number(sem) === 2 && note && note.decision)
    ? `<div class="print-decision-box"><strong>Keputusan Kenaikan Kelas / Kelulusan:</strong> ${_escPrint(note.decision)}</div>`
    : '';
  return `
    <div class="page ${isFirst ? '' : 'page-break'}">
        <div class="report-title-header">
            <h1>LAPORAN HASIL BELAJAR MURID</h1>
            <div class="report-title-sub">(RAPOR)</div>
        </div>
        <table class="identity-table">
            <tr>
                <td class="print-col-id-label">Nama Murid</td>
                <td class="print-col-id-val">: <span>${_escPrint(student.name || '-')}</span></td>
                <td class="print-col-id-label">Kelas</td>
                <td class="print-col-id-val">: <span>${_escPrint(cls.name)}</span></td>
            </tr>
            <tr>
                <td>NIS / NISN</td>
                <td>: <span>${(window.AppConfig && AppConfig.formatStudentIdentity) ? AppConfig.formatStudentIdentity(student, 'slash') : _escPrint([student.nis, student.nisn].filter(Boolean).join(' / ') || '-')}</span></td>
                <td>Fase</td>
                <td>: <span>${_escPrint((window.AppConfig && AppConfig.getClassPhase) ? AppConfig.getClassPhase(cls) : (cls.phase || '-'))}</span></td>
            </tr>
            <tr>
                <td>Sekolah</td>
                <td>: <span>${_escPrint(schoolProfile.name)}</span></td>
                <td>Semester</td>
                <td>: <span>${_escPrint(String(sem))} (${Number(sem) === 2 ? 'Genap' : 'Ganjil'})</span></td>
            </tr>
            <tr>
                <td>Alamat</td>
                <td>: <span>${_escPrint(schoolProfile.shortAddress || schoolProfile.address)}</span></td>
                <td>Tahun Ajaran</td>
                <td>: <span>${_escPrint(year)}</span></td>
            </tr>
        </table>
        <table class="data-table">
            <thead>
                <tr>
                    <th class="print-col-no">No.</th>
                    <th class="print-col-sub">Mata Pelajaran</th>
                    <th class="print-col-score">Nilai Akhir</th>
                    <th class="print-col-pred">Predikat</th>
                    <th class="print-col-cp">Capaian Kompetensi</th>
                </tr>
            </thead>
            <tbody>
                ${tableHtml || '<tr><td colspan="5" class="text-center text-muted">Belum ada nilai akademik</td></tr>'}
                ${rankText ? `<tr class="rank-row"><td colspan="2" class="text-center"><strong>Peringkat Kelas</strong></td><td colspan="3"><strong>${_escPrint(rankText)}</strong></td></tr>` : ''}
            </tbody>
        </table>
        <div class="section-header">Kokurikuler</div>
        <div class="content-box">
          ${cocu && cocu.description ? _formatMultilinePrint(cocu.description) : '-'}
        </div>
        <table class="data-table">
            <thead>
                <tr>
                    <th class="print-col-no">No.</th>
                    <th class="print-col-sub">Ekstrakurikuler</th>
                    <th class="print-col-eks-pred">Predikat</th>
                    <th class="print-col-eks-desc">Keterangan</th>
                </tr>
            </thead>
            <tbody>
                ${eksHtml}
            </tbody>
        </table>
        <div class="flex-row">
            <div class="flex-col-left">
                <table class="attendance-table">
                    <thead>
                        <tr>
                            <th colspan="2">Ketidakhadiran</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td class="print-col-att-label">Sakit</td>
                            <td>: <span>${att ? (att.sakit || 0) : 0}</span> hari</td>
                        </tr>
                        <tr>
                            <td>Izin</td>
                            <td>: <span>${att ? (att.izin || 0) : 0}</span> hari</td>
                        </tr>
                        <tr>
                            <td>Tanpa Keterangan</td>
                            <td>: <span>${att ? (att.alpa || 0) : 0}</span> hari</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div class="flex-col-right">
                <div class="section-header">Catatan Wali Kelas</div>
                <div class="content-box catatan-wali-box">
                  ${note && note.note ? _formatMultilinePrint(note.note) : '-'}
                </div>
            </div>
        </div>
        ${decisionHtml}
        <table class="signature-table-dual">
            <tr>
                <td class="sig-left">
                    Orang Tua / Wali Murid
                    <div class="signature-space"></div>
                    ( <u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u> )
                </td>
                <td class="sig-right">
                    <span>Sedati</span>, <span>${_escPrint(reportDateLabel)}</span><br>
                    Wali Kelas
                    <div class="signature-space"></div>
                    ( <u>${_escPrint(waliKelasName)}</u> )<br>
                    <span class="signature-nbm">${_escPrint(waliKelasIdLabel)}: ${_escPrint(waliKelasNBM)}</span>
                </td>
            </tr>
            <tr>
                <td colspan="2" class="sig-center">
                    Mengetahui,<br>Kepala Sekolah
                    <div class="signature-space"></div>
                    ( <u>${_escPrint(kepsekName)}</u> )<br>
                    <span class="signature-nbm">${_escPrint(headmasterIdLabel)}: ${_escPrint(headmasterNBM)}</span>
                </td>
            </tr>
        </table>
    </div>
    ${lampiranHtml}
  `;
}
function _bindReportPrintBar() {
  const btnClose = document.getElementById('btn-close-print');
  if (btnClose) btnClose.addEventListener('click', () => window.close());
  const btnPrint = document.getElementById('btn-do-print');
  if (btnPrint) btnPrint.addEventListener('click', () => window.print());
}
async function generateReport(studentId, container) {
  try {
    const currentUid = firebase.auth().currentUser ? firebase.auth().currentUser.uid : '';
    const [student, currentUserProfile, settings, classes, subjectsObj, ekskulsObj, charactersObj, allUsersObj, directoryObj] = await Promise.all([
      DB.getStudent(studentId),
      currentUid && DB.getUser ? DB.getUser(currentUid).catch(() => null) : Promise.resolve(null),
      DB.getSettings(),
      DB.getClasses(),
      DB.getSubjects(),
      DB.getExtracurriculars(),
      DB.getCharacters(),
      (DB.getAllUsers ? DB.getAllUsers().catch(() => ({})) : Promise.resolve({})),
      (DB._readCollection ? DB._readCollection('personnel/directory', {}).catch(() => ({})) : Promise.resolve({}))
    ]);
    if (!student) throw new Error('Siswa tidak ditemukan');
    const currentRole = currentUserProfile?.role || '';
    if (currentRole === 'komite') {
      throw new Error('Akses cetak rapor tidak tersedia untuk peran Komite.');
    }
    if (currentRole === 'ortu' && student.parentId && student.parentId !== currentUid && student.id !== currentUid) {
      throw new Error('Anda tidak memiliki izin mencetak rapor siswa ini.');
    }
    const cls = classes[student.classId] || { name: '-', phase: '-', teacherId: null };
    const year = urlParams.get('year') || settings.currentAcademicYear;
    const sem = parseInt(urlParams.get('sem'), 10) || parseInt(settings.currentSemester, 10) || 1;
    const finalization = student.classId ? await DB.getRaporFinalization(year, sem, student.classId).catch(() => null) : null;
    if (currentRole === 'ortu' && (!finalization || !finalization.finalized)) {
      container.innerHTML = `
        <div class="print-locked-notice">
          <h2><i class="ph ph-lock"></i> Rapor Belum Difinalisasi</h2>
          <p>Rapor ananda <strong>${_escPrint(student.name || '-')}</strong> untuk Tahun Ajaran ${_escPrint(year)} Semester ${sem} masih dalam proses rekapitulasi oleh Wali Kelas. Lembar rapor F4 akan dapat diunduh setelah resmi difinalisasi.</p>
          <button type="button" class="btn-action btn-close" id="btn-close-print"><i class="ph ph-x"></i> Tutup</button>
        </div>
      `;
      _bindReportPrintBar();
      return;
    }
    const bundle = await DB.getPeriodReportBundle(year, sem, { studentId, rankClassId: student.classId });
    const classGrades = bundle.academic ? { [studentId]: bundle.academic } : {};
    const ctx = await _resolveReportPrintContext(settings, cls, subjectsObj, ekskulsObj, charactersObj, allUsersObj, directoryObj, classGrades, finalization);
    document.title = `Rapor ${student.name || ''} - ${cls.name || ''} - ${year} Sem ${sem}`;
    const pagesHtml = _buildStudentReportPagesHtml(ctx, { ...bundle, student, year, sem, isFirst: true });
    container.innerHTML = `
      <div class="print-actions">
        <button type="button" class="btn-action btn-close" id="btn-close-print"><i class="ph ph-x"></i> Tutup</button>
        <button type="button" class="btn-action btn-print" id="btn-do-print"><i class="ph ph-printer"></i> Cetak Rapor (F4)</button>
      </div>
      ${pagesHtml}
    `;
    _bindReportPrintBar();
  } catch (err) {
    container.innerHTML = '<p class="print-error-text">Terjadi kesalahan: ' + _escPrint(err.message) + '</p>';
  }
}
async function generateBatchReport(classId, container) {
  try {
    const [settings, classes, subjectsObj, ekskulsObj, charactersObj, allUsersObj, directoryObj, studentsObj] = await Promise.all([
      DB.getSettings(),
      DB.getClasses(),
      DB.getSubjects(),
      DB.getExtracurriculars(),
      DB.getCharacters(),
      (DB.getAllUsers ? DB.getAllUsers().catch(() => ({})) : Promise.resolve({})),
      (DB._readCollection ? DB._readCollection('personnel/directory', {}).catch(() => ({})) : Promise.resolve({})),
      DB.getStudentsByClass(classId)
    ]);
    const currentUid = firebase.auth().currentUser ? firebase.auth().currentUser.uid : '';
    const currentUserProfile = (allUsersObj && currentUid) ? allUsersObj[currentUid] : null;
    if (currentUserProfile && (currentUserProfile.role === 'ortu' || currentUserProfile.role === 'komite')) {
      throw new Error('Fitur cetak massal hanya tersedia untuk GTK / Wali Kelas / Admin.');
    }
    const cls = classes[classId];
    if (!cls) throw new Error('Rombel tidak ditemukan.');
    const allowedBatchRoles = ['admin', 'kepsek', 'curriculum', 'guru', 'guruUmmi', 'guruEkskul'];
    if (currentUserProfile && !allowedBatchRoles.includes(currentUserProfile.role) && cls.teacherId !== currentUid) {
      throw new Error('Anda tidak memiliki wewenang mencetak massal rapor rombel ini.');
    }
    const year = urlParams.get('year') || settings.currentAcademicYear;
    const sem = parseInt(urlParams.get('sem'), 10) || parseInt(settings.currentSemester, 10) || 1;
    const classStudents = DB.toArray(studentsObj)
      .filter(s => (window.AppConfig && AppConfig.isActiveStudent) ? AppConfig.isActiveStudent(s) : (s && s.isActive !== false))
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'id'));
    if (!classStudents.length) {
      container.innerHTML = `
        <div class="print-actions">
          <button type="button" class="btn-action btn-close" id="btn-close-print"><i class="ph ph-x"></i> Tutup</button>
        </div>
        <p class="print-error-text">Belum ada murid aktif terdaftar di kelas ${_escPrint(cls.name)}.</p>
      `;
      _bindReportPrintBar();
      return;
    }
    const [bundle, finalization] = await Promise.all([
      DB.getPeriodReportBundle(year, sem, { classId }),
      DB.getRaporFinalization(year, sem, classId).catch(() => null)
    ]);
    const ctx = await _resolveReportPrintContext(settings, cls, subjectsObj, ekskulsObj, charactersObj, allUsersObj, directoryObj, bundle.allAcademic || {}, finalization);
    const pagesHtml = classStudents.map((st, idx) => _buildStudentReportPagesHtml(ctx, {
      student: st,
      academic: (bundle.allAcademic && bundle.allAcademic[st.id]) || {},
      cocu: (bundle.allCocu && bundle.allCocu[st.id]) || null,
      stuEks: (bundle.allEks && bundle.allEks[st.id]) || {},
      att: (bundle.allAtt && bundle.allAtt[st.id]) || null,
      note: (bundle.allNotes && bundle.allNotes[st.id]) || null,
      chars: (bundle.allAssess && bundle.allAssess[st.id]) || {},
      rankResult: (bundle.rankMap && bundle.rankMap[st.id]) || null,
      year,
      sem,
      isFirst: idx === 0
    })).join('');
    document.title = `Cetak Massal Rapor ${cls.name} (${classStudents.length} Murid) - ${year} Sem ${sem}`;
    container.innerHTML = `
      <div class="print-actions">
        <span class="print-batch-meta">${_escPrint(cls.name)} · ${classStudents.length} Murid · Sem ${sem}</span>
        <button type="button" class="btn-action btn-close" id="btn-close-print"><i class="ph ph-x"></i> Tutup</button>
        <button type="button" class="btn-action btn-print" id="btn-do-print"><i class="ph ph-printer"></i> Cetak Semua Rapor (F4)</button>
      </div>
      ${pagesHtml}
    `;
    _bindReportPrintBar();
  } catch (err) {
    container.innerHTML = '<p class="print-error-text">Terjadi kesalahan: ' + _escPrint(err.message) + '</p>';
  }
}
async function generateCertificate(achieveId, container) {
  try {
    const achieve = await DB._read(`student_affairs/achievements/${achieveId}`);
    if (!achieve) throw new Error('Data prestasi/sertifikat tidak ditemukan.');
    const [settings, classes, users] = await Promise.all([
      DB.getSettings().catch(() => ({})),
      DB.getClasses().catch(() => ({})),
      DB.getAllUsers ? DB.getAllUsers().catch(() => ({})) : Promise.resolve({})
    ]);
    const student = (achieve.studentId ? await DB.getStudent(achieve.studentId) : null) || {
      name: achieve.studentName || 'Siswa Berprestasi',
      nis: '-',
      nisn: '-'
    };
    const cls = classes[student.classId] || { name: student.className || '-' };
    const userList = Array.isArray(users) ? users : Object.values(users || {});
    const waka = userList.find(u => (u.assignments && u.assignments.includes('WAKA_KESISWAAN')) || (u.role && String(u.role).toLowerCase().includes('kesiswaan')) || (u.name && String(u.name).toLowerCase().includes('furqon')));
    const wakaName = (waka && waka.name) || settings.wakaKesiswaanName || 'Furqon, SH';
    const wakaNbm = (waka && (waka.nbm || waka.nip)) ? `NBM: ${waka.nbm || waka.nip}` : (settings.wakaKesiswaanNbm ? `NBM: ${settings.wakaKesiswaanNbm}` : 'NBM: 1333984');
    const kepsekProfile = (window.AppConfig && AppConfig.getHeadmasterProfile)
      ? AppConfig.getHeadmasterProfile(settings, users)
      : { name: AppConfig.SCHOOL_PROFILE?.headmaster || 'Kepala Sekolah', nbm: AppConfig.SCHOOL_PROFILE?.headmasterNbm || '-', label: 'NBM' };
    const kepsekName = kepsekProfile.name;
    const kepsekNbm = `${kepsekProfile.label || 'NBM'}: ${kepsekProfile.nbm || '-'}`;
    const isJuara = (achieve.participationType || 'Juara') === 'Juara' || (achieve.rank && !achieve.rank.toLowerCase().includes('partisipan') && !achieve.rank.toLowerCase().includes('peserta'));
    const certMainTitle = 'SERTIFIKAT';
    const certSubTitle = isJuara ? 'PENGHARGAAN' : 'PARTISIPASI';
    const docTitle = `${certMainTitle} ${certSubTitle}`;
    const yr = achieve.year || (achieve.date ? achieve.date.slice(0, 4) : new Date().getFullYear());
    const certNo = achieve.certificateNo || `0${(achieveId || '').slice(-4).toUpperCase()}/SERT-PRESTASI/SDM1/${yr}`;
    const dateFormatted = achieve.date ? new Date(achieve.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const rankText = achieve.rank || (isJuara ? 'Juara' : 'Partisipan / Kontingen');
    const narrativeText = isJuara
      ? `Atas dedikasi, ketekunan, dan prestasi gemilang yang berhasil diraih sebagai <strong>${AppConfig.escapeHtml(rankText)}</strong> dalam ajang <strong>${AppConfig.escapeHtml(achieve.title || 'Kejuaraan')}</strong> (Tingkat ${AppConfig.escapeHtml(achieve.level || 'Kabupaten')}) bidang ${AppConfig.escapeHtml(achieve.category || 'Prestasi')} yang diselenggarakan pada tanggal ${dateFormatted}.`
      : `Atas dedikasi, semangat juang, dan partisipasi aktif yang membanggakan sebagai <strong>Kontingen / Peserta Lomba</strong> dalam ajang <strong>${AppConfig.escapeHtml(achieve.title || 'Kegiatan')}</strong> (Tingkat ${AppConfig.escapeHtml(achieve.level || 'Kabupaten')}) bidang ${AppConfig.escapeHtml(achieve.category || 'Prestasi')} yang diselenggarakan pada tanggal ${dateFormatted}.`;
    document.title = `${docTitle} - ${student.name} - SD Muhammadiyah 1 Sedati`;
    container.innerHTML = `
      <div class="print-actions">
        <button type="button" class="btn-action btn-close" id="btn-cert-close"><i class="ph ph-x"></i> Tutup</button>
        <button type="button" class="btn-action btn-print" id="btn-cert-print"><i class="ph ph-printer"></i> Cetak Sertifikat</button>
      </div>
      <div class="certificate-page">
        <div class="certificate-outer-frame">
          <div class="certificate-inner-frame">
            <div class="cert-corner cert-corner-tl"></div>
            <div class="cert-corner cert-corner-tr"></div>
            <div class="cert-corner cert-corner-bl"></div>
            <div class="cert-corner cert-corner-br"></div>
            ${AppConfig.getOfficialKopHtml({ customClass: 'certificate-header', showDivider: true })}
            <div class="cert-body">
              <div class="cert-title-block">
                <h1 class="cert-title-main">${certMainTitle}</h1>
                <h2 class="cert-title-sub">${certSubTitle}</h2>
                <p class="cert-no">Nomor: ${AppConfig.escapeHtml(certNo)}</p>
              </div>
              <p class="cert-lead">SERTIFIKAT INI DIBERIKAN KEPADA:</p>
              <div class="cert-recipient-block">
                <h2 class="cert-student-name">${AppConfig.escapeHtml(student.name)}</h2>
                <div class="cert-ornament">
                  <span class="cert-ornament-line"></span>
                  <span class="cert-ornament-flourish">✦ ❖ ✦</span>
                  <span class="cert-ornament-line"></span>
                </div>
                <p class="cert-student-meta">NIS: <strong>${AppConfig.escapeHtml(AppConfig.getStudentNis(student) || student.nis || '-')}</strong> &nbsp;·&nbsp; NISN: <strong>${AppConfig.escapeHtml(AppConfig.getStudentNisn(student) || student.nisn || '-')}</strong> &nbsp;·&nbsp; Kelas: <strong>${AppConfig.escapeHtml(cls.name || '-')}</strong></p>
              </div>
              <p class="cert-narrative">${narrativeText}</p>
            </div>
            <div class="cert-footer">
              <div class="cert-sig cert-sig-left">
                <p class="cert-sig-title">Mengetahui,</p>
                <p class="cert-sig-role">Waka Kesiswaan</p>
                <div class="cert-sig-space"></div>
                <p class="cert-sig-name"><u>${AppConfig.escapeHtml(wakaName)}</u></p>
                <p class="cert-sig-id">${AppConfig.escapeHtml(wakaNbm)}</p>
              </div>
              <div class="cert-seal">
                <div class="cert-seal-badge">
                  <div class="cert-seal-inner">
                    <i class="ph ph-seal-check"></i>
                    <span>RESMI SEKOLAH</span>
                  </div>
                </div>
              </div>
              <div class="cert-sig cert-sig-right">
                <p class="cert-sig-title">Sedati, ${dateFormatted}</p>
                <p class="cert-sig-role">Kepala Sekolah</p>
                <div class="cert-sig-space"></div>
                <p class="cert-sig-name"><u><strong>${AppConfig.escapeHtml(kepsekName)}</strong></u></p>
                <p class="cert-sig-id">${AppConfig.escapeHtml(kepsekNbm)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    const btnCertClose = document.getElementById('btn-cert-close');
    if (btnCertClose) btnCertClose.addEventListener('click', () => window.close());
    const btnCertPrint = document.getElementById('btn-cert-print');
    if (btnCertPrint) btnCertPrint.addEventListener('click', () => window.print());
    const imgLeft = container.querySelector('.cert-logo-left');
    if (imgLeft) {
      imgLeft.addEventListener('error', () => {
        imgLeft.src = 'assets/img/majlis-dikdaspnf.webp';
      }, { once: true });
    }
  } catch (err) {
    console.error(err);
    container.innerHTML = `<p class="print-error-text">Terjadi kesalahan: ${AppConfig.escapeHtml(err.message)}</p>`;
  }
}
