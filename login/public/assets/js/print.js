const urlParams = new URLSearchParams(window.location.search);
document.addEventListener('DOMContentLoaded', () => {
  const id = urlParams.get('id') || urlParams.get('studentId');
  const classId = urlParams.get('classId');
  const type = urlParams.get('type') || (classId && !id ? 'batch' : 'report');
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
  } else if (type === 'invoice') {
    document.title = 'Invoice Pembayaran | SD Muhammadiyah 1 Sedati';
    if (container) {
      container.innerHTML = '<p class="print-loading-message">Menyiapkan invoice...</p>';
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
          } else if (type === 'invoice') {
            await generateInvoice(id, container, user);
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
  if (window.AppConfig && AppConfig.getSubjectCategoryMeta) {
    return AppConfig.getSubjectCategoryMeta(cat).reportGroup;
  }
  const c = String(cat || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (c === 'agama') return 'Agama';
  if (c === 'lokal' || c === 'muatan_lokal' || c === 'mulok') return 'Muatan Lokal';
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
function _formatGenderLabelPrint(rawGender = '') {
  const g = String(rawGender || '').trim().toUpperCase();
  if (g === 'L' || g.startsWith('LAKI')) return 'Laki-Laki';
  if (g === 'P' || g.startsWith('PEREMPUAN')) return 'Perempuan';
  return rawGender ? _escPrint(rawGender) : '-';
}
function _formatStudentBirthPrint(student = {}) {
  const place = String(student.birthPlace || '').trim();
  const dobRaw = String(student.birthDate || '').trim();
  const formattedDate = dobRaw
    ? ((window.AppConfig && AppConfig.formatDateLongId) ? AppConfig.formatDateLongId(dobRaw) : dobRaw)
    : '';
  const combined = [place, formattedDate || dobRaw].filter(Boolean).join(', ');
  return combined ? _escPrint(combined) : '-';
}
function _resolveStudentAddressParts(student = {}) {
  const domDet = (student.addressDetail && typeof student.addressDetail === 'object') ? student.addressDetail : {};
  const kkDet = (student.kkAddressDetail && typeof student.kkAddressDetail === 'object') ? student.kkAddressDetail : {};
  const src = {
    street: domDet.street || student.address || kkDet.street || student.kkAddress || '',
    rt: domDet.rt || student.rt || kkDet.rt || '',
    rw: domDet.rw || student.rw || kkDet.rw || '',
    hamlet: domDet.hamlet || student.hamlet || kkDet.hamlet || '',
    village: domDet.village || student.village || kkDet.village || '',
    district: domDet.district || student.district || kkDet.district || '',
    regency: domDet.regency || student.regency || kkDet.regency || '',
    province: domDet.province || student.province || kkDet.province || '',
    postalCode: domDet.postalCode || student.postalCode || kkDet.postalCode || ''
  };
  const composed = (window.AppConfig && AppConfig.composeIndonesianAddress)
    ? AppConfig.composeIndonesianAddress(src)
    : [src.street, src.village, src.district, src.regency, src.province].filter(Boolean).join(', ');
  const rtRw = (window.AppConfig && AppConfig.formatRtRw) ? AppConfig.formatRtRw(src.rt, src.rw) : '';
  const streetLine = [src.street, rtRw, src.hamlet ? `Dsn. ${String(src.hamlet).replace(/^(dusun|dsn\.?)\s+/i, '')}` : ''].filter(Boolean).join(', ');
  return {
    full: composed || '-',
    streetLine: streetLine || '-',
    village: src.village || '-',
    district: src.district || '-',
    regency: src.regency || '-',
    province: src.province || '-'
  };
}
function _buildStudentReportCoverPagesHtml(ctx, { student, year, sem, isFirst = true }) {
  const { settings, finalization, kepsekName, headmasterNBM, headmasterIdLabel } = ctx;
  const schoolProfile = (window.AppConfig && AppConfig.getSchoolProfile)
    ? AppConfig.getSchoolProfile(settings)
    : ((window.AppConfig && AppConfig.SCHOOL_PROFILE) || {});
  const nisVal = (window.AppConfig && AppConfig.getStudentNis) ? AppConfig.getStudentNis(student) : (student.nis || '');
  const nisnVal = (window.AppConfig && AppConfig.getStudentNisn) ? AppConfig.getStudentNisn(student) : (student.nisn || '');
  const nisnNisLabel = [nisnVal, nisVal].filter(Boolean).join(' / ') || '-';
  const reportDateLabel = (window.AppConfig && AppConfig.formatReportDateId)
    ? AppConfig.formatReportDateId(settings?.reportDate, year, sem, finalization)
    : `___ ________ ${new Date().getFullYear()}`;
  const coverDateRaw = schoolProfile.coverDate || '';
  const coverDateLabel = coverDateRaw
    ? ((window.AppConfig && AppConfig.formatReportDateId) ? AppConfig.formatReportDateId(coverDateRaw, year, sem) : coverDateRaw)
    : reportDateLabel;
  const addrParts = _resolveStudentAddressParts(student);
  const fmtPerson = (val) => (window.AppConfig && AppConfig.formatPersonTitleCase) ? AppConfig.formatPersonTitleCase(val) : String(val || '').trim();
  const fmtSchool = (val) => (window.AppConfig && AppConfig.formatSchoolName) ? AppConfig.formatSchoolName(val) : String(val || '').trim();
  const fatherDisplay = fmtPerson(student.fatherName);
  const motherDisplay = fmtPerson(student.motherName);
  const guardianName = fmtPerson(student.guardianName);
  const guardianJob = guardianName ? (String(student.guardianOccupation || '').trim() || '-') : '-';
  const guardianAddr = guardianName ? addrParts.full : '-';
  const originSchoolDisplay = fmtSchool(student.originSchool);
  const logoSrc = schoolProfile.schoolLogo || 'assets/img/logo.webp';
  const logoFallback = schoolProfile.schoolLogoFallback || 'assets/img/logo/logo.webp';
  const schoolTitleUpper = String(schoolProfile.name || 'SD MUHAMMADIYAH 1 SEDATI')
    .replace(/^SD\s+/i, 'SEKOLAH DASAR ')
    .toUpperCase();
  const shortTitleUpper = String(schoolProfile.shortName || 'SD MUSADA').toUpperCase();
  const firstCoverClass = isFirst ? 'page cover-page' : 'page page-break cover-page';
  return `
    <div class="${firstCoverClass}">
      <div class="cover-frame">
        <div class="cover-top-brand">
          <img src="${_escPrint(logoSrc)}" alt="Logo ${_escPrint(schoolProfile.name)}" class="cover-logo" data-fallback-src="${_escPrint(logoFallback)}">
          <h1 class="cover-main-title">R A P O R</h1>
          <div class="cover-sub-title">PESERTA DIDIK</div>
          <div class="cover-school-title">${_escPrint(schoolTitleUpper)}</div>
          <div class="cover-school-short">( ${_escPrint(shortTitleUpper)} )</div>
        </div>
        <div class="cover-student-section">
          <div class="cover-field-label">Nama Peserta Didik :</div>
          <div class="cover-field-box cover-student-name">${_escPrint(student.name || '-')}</div>
          <div class="cover-field-label">NISN / NIS</div>
          <div class="cover-field-box cover-student-id">${_escPrint(nisnNisLabel)}</div>
        </div>
        <div class="cover-footer-ministry">
          <div class="cover-ministry-line">${_escPrint(String(schoolProfile.coverMinistry || 'KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH').toUpperCase())}</div>
          <div class="cover-ministry-line">${_escPrint(String(schoolProfile.coverRepublic || 'REPUBLIK INDONESIA').toUpperCase())}</div>
          <div class="cover-year-line">TAHUN AJARAN ${_escPrint(year)}</div>
        </div>
      </div>
    </div>
    <div class="page page-break cover-info-page">
      <div class="cover-frame">
        <div class="cover-info-header">
          <h1 class="cover-main-title">R A P O R</h1>
          <div class="cover-sub-title">PESERTA DIDIK</div>
          <div class="cover-school-title">${_escPrint(schoolTitleUpper)}</div>
          <div class="cover-school-short">( ${_escPrint(shortTitleUpper)} )</div>
        </div>
        <table class="cover-school-table">
          <tr><td class="cover-tbl-label">Nama Sekolah</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(String(schoolProfile.name || '-').toUpperCase())}</td></tr>
          <tr><td class="cover-tbl-label">NPSN</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.npsn || '-')}</td></tr>
          <tr><td class="cover-tbl-label">NSS</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.nss || '-')}</td></tr>
          <tr><td class="cover-tbl-label">Akreditasi</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.accreditation || '-')}</td></tr>
          <tr><td class="cover-tbl-label">Alamat Sekolah</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.streetAddress || schoolProfile.shortAddress || '-')}</td></tr>
          <tr><td class="cover-tbl-label">Kode Pos</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.postalCode || '-')}</td></tr>
          <tr><td class="cover-tbl-label">Desa / Kelurahan</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.village || '-')}</td></tr>
          <tr><td class="cover-tbl-label">Kecamatan</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.district || '-')}</td></tr>
          <tr><td class="cover-tbl-label">Kabupaten / Kota</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.regency || '-')}</td></tr>
          <tr><td class="cover-tbl-label">Provinsi</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.province || '-')}</td></tr>
          <tr><td class="cover-tbl-label">Telepon / WA</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.phone || '-')}</td></tr>
          <tr><td class="cover-tbl-label">Website</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.website || '-')}</td></tr>
          <tr><td class="cover-tbl-label">E-mail</td><td class="cover-tbl-colon">:</td><td class="cover-tbl-val">${_escPrint(schoolProfile.email || '-')}</td></tr>
        </table>
      </div>
    </div>
    <div class="page page-break student-identity-page">
      <div class="cover-identity-inner">
        <h1 class="cover-identity-heading">IDENTITAS PESERTA DIDIK</h1>
        <table class="student-identity-table">
          <tr><td class="sid-label">Nama Peserta Didik</td><td class="sid-colon">:</td><td class="sid-val"><strong>${_escPrint(student.name || '-')}</strong></td></tr>
          <tr><td class="sid-label">NISN / NIS</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(nisnNisLabel)}</td></tr>
          <tr><td class="sid-label">Tempat, Tanggal Lahir</td><td class="sid-colon">:</td><td class="sid-val">${_formatStudentBirthPrint(student)}</td></tr>
          <tr><td class="sid-label">Jenis Kelamin</td><td class="sid-colon">:</td><td class="sid-val">${_formatGenderLabelPrint(student.gender)}</td></tr>
          <tr><td class="sid-label">Agama</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(student.religion || 'Islam')}</td></tr>
          <tr><td class="sid-label">Pendidikan sebelumnya</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(originSchoolDisplay || '-')}</td></tr>
          <tr><td class="sid-label">Alamat Peserta Didik</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(addrParts.full)}</td></tr>
          <tr class="sid-group-row"><td class="sid-label" colspan="3"><strong>Nama Orang Tua</strong></td></tr>
          <tr><td class="sid-label sid-sub">a. Ayah</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(fatherDisplay || '-')}</td></tr>
          <tr><td class="sid-label sid-sub">b. Ibu</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(motherDisplay || '-')}</td></tr>
          <tr class="sid-group-row"><td class="sid-label" colspan="3"><strong>Pekerjaan Orang Tua</strong></td></tr>
          <tr><td class="sid-label sid-sub">a. Ayah</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(student.fatherOccupation || '-')}</td></tr>
          <tr><td class="sid-label sid-sub">b. Ibu</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(student.motherOccupation || '-')}</td></tr>
          <tr class="sid-group-row"><td class="sid-label" colspan="3"><strong>Alamat Orang Tua</strong></td></tr>
          <tr><td class="sid-label sid-sub">a. Jalan</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(addrParts.streetLine)}</td></tr>
          <tr><td class="sid-label sid-sub">b. Kelurahan/Desa</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(addrParts.village)}</td></tr>
          <tr><td class="sid-label sid-sub">c. Kecamatan</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(addrParts.district)}</td></tr>
          <tr><td class="sid-label sid-sub">d. Kabupaten / Kota</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(addrParts.regency)}</td></tr>
          <tr><td class="sid-label sid-sub">e. Provinsi</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(addrParts.province)}</td></tr>
          <tr class="sid-group-row"><td class="sid-label" colspan="3"><strong>Wali Peserta Didik</strong></td></tr>
          <tr><td class="sid-label sid-sub">a. Nama</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(guardianName || '-')}</td></tr>
          <tr><td class="sid-label sid-sub">b. Pekerjaan</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(guardianJob)}</td></tr>
          <tr><td class="sid-label sid-sub">c. Alamat</td><td class="sid-colon">:</td><td class="sid-val">${_escPrint(guardianAddr)}</td></tr>
        </table>
        <div class="cover-signature-block">
          <div class="cover-sig-box">
            <div>${_escPrint(schoolProfile.coverCity || 'Sidoarjo')}, ${_escPrint(coverDateLabel)}</div>
            <div>Kepala Sekolah,</div>
            <div class="cover-sig-space"></div>
            <div><strong><u>${_escPrint(String(kepsekName || '').toUpperCase())}</u></strong></div>
            <div>${_escPrint(headmasterIdLabel)}. ${_escPrint(headmasterNBM)}</div>
          </div>
        </div>
      </div>
    </div>
  `;
}
function _buildStudentReportPagesHtml(ctx, { student, academic = {}, cocu = null, stuEks = {}, att = null, note = null, chars = {}, rankResult = null, year, sem, isFirst = true }) {
  const { cls, subjects, ekskuls, characters, settings, finalization, kepsekName, headmasterNBM, headmasterIdLabel, waliKelasName, waliKelasNBM, waliKelasIdLabel, scoreLegendHtml } = ctx;
  const schoolProfile = (window.AppConfig && AppConfig.getSchoolProfile)
    ? AppConfig.getSchoolProfile(settings)
    : ((window.AppConfig && AppConfig.SCHOOL_PROFILE) || { name: 'SD Muhammadiyah 1 Sedati', address: 'Jl. H. Syukur No. 65, Sedati' });
  const includeCover = settings?.includeReportCover !== false;
  const coverPagesHtml = includeCover ? _buildStudentReportCoverPagesHtml(ctx, { student, year, sem, isFirst }) : '';
  const reportDateLabel = (window.AppConfig && AppConfig.formatReportDateId)
    ? AppConfig.formatReportDateId(settings?.reportDate, year, sem, finalization)
    : `___ ________ ${new Date().getFullYear()}`;
  const isCurrentPeriod = settings && String(year) === String(settings.currentAcademicYear || '') && String(sem) === String(settings.currentSemester || '');
  const rankText = (rankResult && rankResult.isTop10 && rankResult.text) ? rankResult.text : '';
  const buildCapaianHtml = (grade = {}) => {
    const pos = grade.descPositive || grade.competency || grade.desc || '';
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
  const fmtSigPerson = (val) => (window.AppConfig && AppConfig.formatPersonTitleCase) ? AppConfig.formatPersonTitleCase(val) : String(val || '').trim();
  const parentSigName = fmtSigPerson(student.fatherName) || fmtSigPerson(student.motherName) || fmtSigPerson(student.guardianName) || '';
  const parentSigHtml = parentSigName
    ? `<strong><u>${_escPrint(parentSigName)}</u></strong>`
    : '<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>';
  return `
    ${coverPagesHtml}
    <div class="page ${includeCover || !isFirst ? 'page-break' : ''}">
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
                    <th class="print-col-cp">Capaian Kompetensi</th>
                </tr>
            </thead>
            <tbody>
                ${tableHtml || '<tr><td colspan="4" class="text-center text-muted">Belum ada nilai akademik</td></tr>'}
                ${rankText ? `<tr class="rank-row"><td colspan="2" class="text-center"><strong>Peringkat Kelas</strong></td><td colspan="2"><strong>${_escPrint(rankText)}</strong></td></tr>` : ''}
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
                    ( ${parentSigHtml} )
                </td>
                <td class="sig-right">
                    <span>Sedati</span>, <span>${_escPrint(reportDateLabel)}</span><br>
                    Wali Kelas
                    <div class="signature-space"></div>
                    ( <strong><u>${_escPrint(waliKelasName)}</u></strong> )<br>
                    <span class="signature-nbm">${_escPrint(waliKelasIdLabel)}: ${_escPrint(waliKelasNBM)}</span>
                </td>
            </tr>
            <tr>
                <td colspan="2" class="sig-center">
                    Mengetahui,<br>Kepala Sekolah
                    <div class="signature-space"></div>
                    ( <strong><u>${_escPrint(kepsekName)}</u></strong> )<br>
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
  document.querySelectorAll('.cover-logo[data-fallback-src]').forEach((img) => {
    img.addEventListener('error', () => {
      const fb = img.dataset.fallbackSrc;
      if (fb && img.getAttribute('src') !== fb) img.setAttribute('src', fb);
    }, { once: true });
  });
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
async function generateInvoice(billId, container, authUser) {
  try {
    const billSnap = await firebase.database().ref(`finance/student_bills/${billId}`).once('value');
    const bill = billSnap.val();
    if (!bill) {
      container.innerHTML = '<p class="print-error-text">Data tagihan atau invoice tidak ditemukan.</p>';
      return;
    }
    const [student, classesObj, settings, usersObj, dirObj, userSnap] = await Promise.all([
      bill.studentId ? DB.getStudent(bill.studentId).catch(() => null) : Promise.resolve(null),
      DB.getClasses().catch(() => ({})),
      DB.getSettings().catch(() => ({})),
      DB.getAllUsers ? DB.getAllUsers().catch(() => ({})) : Promise.resolve({}),
      DB.getEmployeeDirectory ? DB.getEmployeeDirectory().catch(() => ({})) : Promise.resolve({}),
      authUser?.uid ? firebase.database().ref(`users/${authUser.uid}`).once('value').then(s => s.val()).catch(() => null) : Promise.resolve(null)
    ]);
    if (userSnap && userSnap.role === 'ortu' && student) {
      const parentOk = student.parentId === authUser.uid || (userSnap.linkedStudents && userSnap.linkedStudents[bill.studentId]);
      if (!parentOk) {
        container.innerHTML = '<p class="print-error-text">Anda tidak memiliki akses untuk mencetak invoice siswa ini.</p>';
        return;
      }
    }
    const esc = _escPrint;
    const formatRp = (val) => 'Rp ' + Number(val || 0).toLocaleString('id-ID');
    const bal = AppConfig.getBillBalance ? AppConfig.getBillBalance(bill) : { total: Number(bill.amount || 0), paid: Number(bill.paidAmount || 0), remaining: Math.max(0, Number(bill.amount || 0) - Number(bill.paidAmount || 0)), isPaid: bill.status === 'Lunas', isFree: bill.status === 'Bebas Beasiswa', statusLabel: bill.status || 'Belum Lunas' };
    const cls = student && student.classId && classesObj[student.classId] ? classesObj[student.classId] : null;
    const clsLabel = cls ? cls.name : (student && (student.isPraSd || student.status === 'Calon Siswa') ? 'Calon Siswa / SPMB' : (student && (student.status === 'Lulus' || student.status === 'Alumni' || student.classId === 'ALUMNI') ? 'Alumni Lulus' : '-'));
    const stuName = (student && student.name) || bill.studentIdName || bill.studentId || '-';
    const stuNis = (student && (AppConfig.getStudentNis ? AppConfig.getStudentNis(student) : student.nis)) || bill.studentNis || '-';
    const invNo = `INV/${String(bill.categoryCode || '02').padStart(2, '0')}/${String(billId).replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()}`;
    const periodStr = [bill.month, bill.academicYear].filter(Boolean).join(' ') || '-';
    const vaPretty = bill.vaNumber && AppConfig.formatMuamalatVaDisplay ? AppConfig.formatMuamalatVaDisplay(bill.vaNumber) : (bill.vaNumber || '-');
    const stampClass = bal.isPaid || bal.isFree ? 'inv-stamp-paid' : (bal.paid > 0 ? 'inv-stamp-partial' : 'inv-stamp-unpaid');
    const stampText = bal.isFree ? 'BEBAS BIAYA' : (bal.isPaid ? 'LUNAS' : (bal.paid > 0 ? 'DICICIL / ANGSURAN' : 'BELUM LUNAS'));
    const kopHtml = AppConfig.getOfficialKopHtml ? AppConfig.getOfficialKopHtml({ showDivider: true }) : '';
    let installments = [];
    if (bill.installments && typeof bill.installments === 'object') {
      installments = Object.values(bill.installments).sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0));
    }
    const lastInst = installments.length ? installments[installments.length - 1] : null;
    const treasurer = (AppConfig.getFinanceTreasurerProfile)
      ? AppConfig.getFinanceTreasurerProfile(usersObj, dirObj, settings, {
        userId: lastInst ? (lastInst.recordedById || '') : '',
        name: lastInst ? (lastInst.recordedBy || '') : '',
        nbm: lastInst ? (lastInst.recordedByNbm || '') : ''
      })
      : { name: (lastInst && lastInst.recordedBy) || 'Bendahara', nbm: '-', label: 'NBM', roleTitle: 'Bendahara' };
    if (!installments.length && bal.paid > 0) {
      installments = [{
        amount: bal.paid,
        paymentDate: bill.paymentDate || '-',
        method: bill.lastVaChannel || 'Pembayaran Tagihan',
        refNo: bill.ledgerEntryId ? String(bill.ledgerEntryId).slice(-6).toUpperCase() : '-',
        recordedBy: treasurer.name,
        note: ''
      }];
    }
    const instRows = installments.length ? installments.map((inst, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td>${esc(inst.paymentDate || '-')}</td>
        <td><strong>${esc(inst.method || 'Tunai')}</strong>${inst.note ? `<br><small class="inv-muted">${esc(inst.note)}</small>` : ''}</td>
        <td>${esc(inst.refNo || '-')}</td>
        <td>${esc(inst.recordedBy || treasurer.name)}</td>
        <td class="text-right"><strong>${formatRp(inst.amount)}</strong></td>
      </tr>`).join('') : `
      <tr>
        <td colspan="6" class="text-center inv-muted">Belum ada catatan transaksi pembayaran masuk.</td>
      </tr>`;
    const dateLong = AppConfig.formatDateLongId ? AppConfig.formatDateLongId(bill.paymentDate || new Date()) : (bill.paymentDate || new Date().toLocaleDateString('id-ID'));
    const schoolName = (settings && settings.schoolName) || (AppConfig.SCHOOL_PROFILE && AppConfig.SCHOOL_PROFILE.name) || 'SD Muhammadiyah 1 Sedati';
    document.title = `Invoice ${invNo} - ${stuName}`;
    container.innerHTML = `
      <div class="print-actions no-print">
        <button type="button" id="btn-inv-close" class="btn-action btn-close">Tutup</button>
        <button type="button" id="btn-inv-print" class="btn-action btn-print">Simpan</button>
      </div>
      <div class="page invoice-page">
        ${kopHtml}
        <div class="inv-header-row">
          <div>
            <h2 class="inv-doc-title">INVOICE PEMBAYARAN</h2>
            <p class="inv-doc-sub">No. Invoice: <strong>${esc(invNo)}</strong></p>
          </div>
          <div class="inv-stamp ${stampClass}">${esc(stampText)}</div>
        </div>
        <div class="inv-meta-grid">
          <div class="inv-meta-box">
            <h4 class="inv-meta-heading">Data Siswa</h4>
            <table class="inv-meta-table">
              <tr><td>Nama Siswa</td><td>: <strong>${esc(stuName)}</strong></td></tr>
              <tr><td>NIS</td><td>: ${esc(stuNis)}</td></tr>
              <tr><td>Kelas / Status</td><td>: ${esc(clsLabel)}</td></tr>
            </table>
          </div>
          <div class="inv-meta-box">
            <h4 class="inv-meta-heading">Info Tagihan</h4>
            <table class="inv-meta-table">
              <tr><td>Pos Pembayaran</td><td>: <strong>${esc(bill.category || 'SPP')}</strong></td></tr>
              <tr><td>Periode</td><td>: ${esc(periodStr)}</td></tr>
              <tr><td>No. VA Muamalat</td><td>: ${esc(vaPretty)}</td></tr>
            </table>
          </div>
        </div>
        <h4 class="inv-section-title">Rincian Tagihan</h4>
        <table class="inv-table">
          <thead>
            <tr>
              <th class="text-center inv-col-no">No</th>
              <th>Pos Pembayaran &amp; Keterangan</th>
              <th class="text-center">Tipe</th>
              <th class="text-center">Jatuh Tempo</th>
              <th class="text-right">Nominal</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="text-center">1</td>
              <td><strong>${esc(bill.category || 'SPP')}</strong>${bill.note ? ` — ${esc(bill.note)}` : ''}</td>
              <td class="text-center">${bill.paymentType === 'partial' ? 'Bisa Diangsur' : 'Full'}</td>
              <td class="text-center">${esc(bill.dueDate || '-')}</td>
              <td class="text-right"><strong>${formatRp(bal.total)}</strong></td>
            </tr>
          </tbody>
        </table>
        <h4 class="inv-section-title">Riwayat Pembayaran</h4>
        <table class="inv-table">
          <thead>
            <tr>
              <th class="text-center inv-col-no">No</th>
              <th>Tanggal</th>
              <th>Metode</th>
              <th>Referensi</th>
              <th>Petugas</th>
              <th class="text-right">Nominal Bayar</th>
            </tr>
          </thead>
          <tbody>${instRows}</tbody>
        </table>
        <div class="inv-totals-wrap">
          <div class="inv-note-panel">
            <strong>Keterangan:</strong>
            <p>${bal.isPaid ? 'Pembayaran sudah lunas. Simpan invoice ini sebagai bukti pembayaran yang sah.' : (bal.paid > 0 ? `Sudah masuk angsuran ${formatRp(bal.paid)}. Sisa kekurangan ${formatRp(bal.remaining)}.` : 'Tagihan ini belum dibayarkan.')}</p>
          </div>
          <table class="inv-totals-table">
            <tr><td>Total Tagihan</td><td class="text-right"><strong>${formatRp(bal.total)}</strong></td></tr>
            <tr><td>Sudah Dibayar</td><td class="text-right"><strong>${formatRp(bal.paid)}</strong></td></tr>
            <tr class="inv-total-rem"><td>Sisa</td><td class="text-right"><strong>${formatRp(bal.remaining)}</strong></td></tr>
          </table>
        </div>
        <div class="inv-sig-row">
          <div class="inv-sig-col"></div>
          <div class="inv-sig-col inv-sig-right">
            <p>Sedati, ${esc(dateLong)}</p>
            <p>Bendahara,</p>
            <div class="inv-sig-space"></div>
            <p><strong><u>${esc(treasurer.name)}</u></strong></p>
            ${treasurer.nbm && treasurer.nbm !== '-' ? `<p class="inv-sig-nbm">${esc(treasurer.label || 'NBM')}: ${esc(treasurer.nbm)}</p>` : ''}
          </div>
        </div>
      </div>
    `;
    const btnClose = document.getElementById('btn-inv-close');
    if (btnClose) btnClose.addEventListener('click', () => window.close());
    const btnPrint = document.getElementById('btn-inv-print');
    if (btnPrint) btnPrint.addEventListener('click', () => window.print());
  } catch (err) {
    console.error(err);
    container.innerHTML = `<p class="print-error-text">Terjadi kesalahan memuat invoice: ${AppConfig.escapeHtml(err.message)}</p>`;
  }
}
