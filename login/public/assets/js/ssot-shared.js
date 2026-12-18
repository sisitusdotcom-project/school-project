(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.MusadaSSOT = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const GTK_ROLES = Object.freeze([
    'guru',
    'guruUmmi',
    'guruEkskul',
    'tendik',
    'kepsek',
    'personnel',
    'finance',
    'curriculum',
    'studentAffairs',
    'facilities',
    'it_admin',
    'staff'
  ]);
  function isGtkRole(role = '') {
    return GTK_ROLES.includes(String(role || '').trim());
  }
  function normalizeNis(rawNis = '') {
    const clean = String(rawNis || '').trim();
    if (!clean) return '';
    return /^\d+$/.test(clean) ? clean.padStart(4, '0') : clean;
  }
  function getStudentUid(nisOrId = '') {
    const raw = String(nisOrId || '').trim();
    if (!raw) return '';
    if (raw.startsWith('SISWA_')) return `SISWA_${normalizeNis(raw.slice(6))}`;
    return `SISWA_${normalizeNis(raw)}`;
  }
  function getStudentEmail(nisOrUid = '') {
    const uid = getStudentUid(nisOrUid);
    if (!uid) return '';
    return `siswa${normalizeNis(uid.slice(6)).toLowerCase()}@musada.sch.id`;
  }
  function cleanPersonName(str = '') {
    return String(str || '')
      .toLowerCase()
      .replace(/,\s*(s\.pd\.i|s\.pd|m\.pd|s\.e|s\.tr\.t|s\.sos|s\.ag|m\.ag|s\.si|m\.si|s\.kom|s\.sn|s\.t|s\.h\.i|s\.h|s\.hum|gr\.)/gi, '')
      .replace(/[^a-z0-9]/g, '');
  }
  function getGtkUid(nameOrId = '') {
    const raw = String(nameOrId || '').trim();
    if (!raw) return '';
    if (raw.startsWith('GTK_') || raw === 'ADMIN') return raw;
    const baseName = raw.split(',')[0].trim();
    return 'GTK_' + baseName.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').toUpperCase();
  }
  function getGtkEmpId(uidOrName = '') {
    const gtkUid = getGtkUid(uidOrName);
    if (!gtkUid) return '';
    return gtkUid.startsWith('GTK_') ? `EMP_${gtkUid.slice(4)}` : `EMP_${gtkUid}`;
  }
  function getDefaultEmailFromUid(uid = '') {
    const clean = String(uid || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return clean ? `${clean}@musada.sch.id` : '';
  }
  function formatClassLabelFromId(classId = '', status = '', classesMap = null) {
    if (status === 'Lulus' || classId === 'ALUMNI') return 'Alumni';
    if (status && status !== 'Aktif' && status !== 'Calon Siswa') return status;
    if (classesMap && classId && classesMap[classId]?.name) return `Kelas ${classesMap[classId].name}`;
    if (!classId) return 'Siswa Aktif';
    return String(classId).replace(/^CLASS_/, 'Kelas ').replace(/_/g, ' ');
  }
  function buildLibraryMemberPayload(type = 'Siswa', entity = {}, id = '', classesMap = null) {
    if (type === 'Siswa') {
      const cleanNis = normalizeNis(entity.nis || entity.noInduk || entity.nomorInduk || String(id).replace(/^SISWA_/, ''));
      const studentId = id || getStudentUid(cleanNis);
      const g = String(entity.gender || '').trim().toUpperCase();
      return {
        code: cleanNis || studentId,
        nis: cleanNis,
        studentId,
        name: entity.name || 'Siswa',
        gender: g === 'L' || g.startsWith('LAKI') ? 'Laki-Laki' : (g === 'P' || g.startsWith('PEREMPUAN') ? 'Perempuan' : ''),
        type: 'Siswa',
        note: formatClassLabelFromId(entity.classId, entity.isActive === false ? 'Nonaktif' : entity.status, classesMap),
        status: entity.isActive === false || entity.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
        updatedAt: new Date().toISOString()
      };
    }
    let nbm = String(entity.nbm || '').trim();
    if (nbm === '-') nbm = '';
    const code = nbm || entity.userId || id;
    const g = String(entity.gender || '').trim().toUpperCase();
    const pos = entity.position || entity.jabatan || entity.role || 'GTK MUSADA';
    const isTeacherRole = ['guru', 'guruUmmi', 'guruEkskul'].includes(entity.role) || String(pos).toLowerCase().includes('guru');
    return {
      code,
      nbm,
      userId: entity.userId || id,
      name: entity.name || 'GTK',
      gender: g === 'L' || g.startsWith('LAKI') ? 'Laki-Laki' : (g === 'P' || g.startsWith('PEREMPUAN') ? 'Perempuan' : ''),
      type: isTeacherRole ? 'Guru' : 'Tenaga Kependidikan',
      note: pos,
      status: entity.status === 'Nonaktif' || entity.isActive === false ? 'Nonaktif' : 'Aktif',
      updatedAt: new Date().toISOString()
    };
  }
  const DAPODIK_OPTIONS = Object.freeze({
    RELIGIONS: Object.freeze(['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Lainnya']),
    EDUCATION_LEVELS: Object.freeze(['Tidak Sekolah', 'SD / Sederajat', 'SMP / Sederajat', 'SMA / SMK / Sederajat', 'D1', 'D2', 'D3', 'D4 / S1', 'S2', 'S3']),
    INCOME_RANGES: Object.freeze(['Tidak Berpenghasilan', 'Kurang dari Rp 500.000', 'Rp 500.000 - Rp 999.999', 'Rp 1.000.000 - Rp 1.999.999', 'Rp 2.000.000 - Rp 4.999.999', 'Rp 5.000.000 - Rp 20.000.000', 'Lebih dari Rp 20.000.000']),
    OCCUPATIONS: Object.freeze(['Tidak Bekerja', 'PNS / TNI / Polri', 'Guru / Dosen', 'Karyawan Swasta', 'Wiraswasta', 'Pedagang', 'Petani / Peternak', 'Buruh', 'Nelayan', 'Ibu Rumah Tangga', 'Pensiunan', 'Tenaga Medis', 'Pekerjaan Lainnya']),
    RESIDENCE_TYPES: Object.freeze(['Bersama Orang Tua', 'Wali', 'Kos / Kontrak', 'Asrama / Pesantren', 'Lainnya']),
    TRANSPORT_MODES: Object.freeze(['Jalan Kaki', 'Sepeda', 'Sepeda Motor / Ojek', 'Mobil Pribadi', 'Angkutan Umum / Jemputan', 'Lainnya'])
  });
  const GTK_SELF_EDITABLE_FIELDS = Object.freeze([
    'name', 'gender', 'nik', 'nbm', 'nuptk', 'birthPlace', 'birthDate', 'phone', 'email', 'education', 'graduationYear', 'address', 'publicPhotoURL', 'ktpUrl'
  ]);
  const STUDENT_DAPODIK_FIELDS = Object.freeze([
    'name', 'gender', 'nisn', 'nik', 'noKk', 'noAkta', 'birthPlace', 'birthDate', 'religion', 'nationality',
    'childOrder', 'siblingsCount', 'heightCm', 'weightKg', 'headCircumferenceCm', 'distanceKm', 'travelMinutes',
    'residenceType', 'transportMode', 'kipNumber', 'address', 'rt', 'rw', 'hamlet', 'village', 'district', 'regency',
    'postalCode', 'phone', 'emailOrangtua', 'fatherName', 'fatherNik', 'fatherBirthYear', 'fatherEducation',
    'fatherOccupation', 'fatherIncome', 'motherName', 'motherNik', 'motherBirthYear', 'motherEducation',
    'motherOccupation', 'motherIncome', 'guardianName', 'guardianNik', 'guardianBirthYear', 'guardianEducation',
    'guardianOccupation', 'guardianIncome', 'kkUrl', 'aktaUrl', 'ijazahTkUrl', 'ijazahTkNumber', 'photoURL'
  ]);
  function normalizePublicImageUrl(rawUrl = '', size = 400, fallback = '/assets/img/logo/logo.webp') {
    const url = String(rawUrl || '').trim();
    if (!url || url === '-') return fallback;
    const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/i) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/i);
    if (fileMatch && fileMatch[1]) {
      return `https://lh3.googleusercontent.com/d/${fileMatch[1]}=s${size}`;
    }
    return url;
  }
  function buildGtkPublicRecord(empId = '', emp = {}, user = null) {
    const name = emp.name || user?.name || '';
    const position = emp.structuralAmanah || emp.position || user?.jabatan || 'GTK';
    const genderRaw = String(emp.gender || user?.gender || '').trim().toUpperCase();
    const gender = genderRaw === 'L' || gMatchLaki(genderRaw) ? 'Laki-laki' : (genderRaw === 'P' || genderRaw.startsWith('PEREMPUAN') ? 'Perempuan' : '-');
    const ttl = [emp.birthPlace, emp.birthDate].filter(Boolean).join(', ') || '-';
    return {
      id: empId,
      userId: emp.userId || user?.id || '',
      nama: name,
      jabatan: position,
      ttl,
      jenis_kelamin: gender,
      pangkat_golongan: emp.golongan || '-',
      status: emp.status || (user?.isActive === false ? 'Nonaktif' : 'Aktif'),
      foto: normalizePublicImageUrl(emp.publicPhotoURL || user?.publicPhotoURL || '/assets/img/logo/logo.webp'),
      updatedAt: new Date().toISOString()
    };
  }
  function gMatchLaki(g) {
    return g.startsWith('LAKI');
  }
  return Object.freeze({
    GTK_ROLES,
    DAPODIK_OPTIONS,
    GTK_SELF_EDITABLE_FIELDS,
    STUDENT_DAPODIK_FIELDS,
    isGtkRole,
    normalizeNis,
    getStudentUid,
    getStudentEmail,
    cleanPersonName,
    getGtkUid,
    getGtkEmpId,
    getDefaultEmailFromUid,
    formatClassLabelFromId,
    normalizePublicImageUrl,
    buildLibraryMemberPayload,
    buildGtkPublicRecord
  });
});