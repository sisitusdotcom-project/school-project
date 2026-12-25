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
    'name', 'gender', 'nik', 'nbm', 'nuptk', 'birthPlace', 'birthDate', 'phone', 'email', 'education', 'graduationYear',
    'ktpAddress', 'ktpAddressDetail', 'address', 'addressDetail', 'addressSameAsKtp', 'publicPhotoURL', 'ktpUrl'
  ]);
  const STUDENT_DAPODIK_FIELDS = Object.freeze([
    'name', 'gender', 'nisn', 'nik', 'noKk', 'noAkta', 'birthPlace', 'birthDate', 'religion', 'nationality',
    'childOrder', 'siblingsCount', 'heightCm', 'weightKg', 'headCircumferenceCm', 'distanceKm', 'travelMinutes',
    'residenceType', 'transportMode', 'kipNumber', 'kkAddress', 'kkAddressDetail', 'addressSameAsKk',
    'address', 'addressDetail', 'rt', 'rw', 'hamlet', 'village', 'district', 'regency', 'province',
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
  function getGtkHierarchyRank(emp = {}, user = null) {
    const status = String(emp?.status || (user?.isActive === false ? 'Nonaktif' : 'Aktif')).trim();
    if (status === 'Nonaktif' || user?.isActive === false) return 99000;
    const role = String(user?.role || emp?.role || '').trim();
    const assigns = Array.isArray(user?.assignments) ? user.assignments : (Array.isArray(emp?.assignments) ? emp.assignments : []);
    const text = [emp?.structuralAmanah, emp?.jabatan, emp?.position, user?.jabatan].filter(Boolean).join(' ').toLowerCase();
    let base = 5500;
    if (role === 'kepsek' || text.includes('kepala sekolah')) {
      base = 1000;
    } else if (assigns.includes('WAKA_KURIKULUM')) {
      base = 2010;
    } else if (assigns.includes('WAKA_KESISWAAN')) {
      base = 2020;
    } else if (assigns.includes('WAKA_HUMAS_PERSONALIA')) {
      base = 2030;
    } else if (assigns.includes('WAKA_SARPRAS')) {
      base = 2040;
    } else if (assigns.includes('WAKA_KEUANGAN')) {
      base = 2050;
    } else if (!assigns.length && (text.includes('waka kurikulum') || text.includes('waka kesiswaan') || text.includes('waka personalia') || text.includes('waka humas') || text.includes('waka sarpras') || text.includes('waka keuangan'))) {
      base = 2055;
    } else if (text.includes('kepala tata usaha') || text.includes('kepala tu')) {
      base = 2060;
    } else if (assigns.includes('KOORD_UMMI') || assigns.some((a) => a.startsWith('KOORD_'))) {
      base = 3010;
    } else if (assigns.includes('STAF_KURIKULUM')) {
      base = 3020;
    } else if (assigns.includes('STAF_KESISWAAN')) {
      base = 3030;
    } else if (assigns.includes('STAF_HUMAS_PERSONALIA')) {
      base = 3040;
    } else if (assigns.includes('STAF_SARPRAS')) {
      base = 3050;
    } else if (assigns.includes('STAF_KEUANGAN')) {
      base = 3060;
    } else if (assigns.includes('TIM_IT')) {
      base = 3070;
    } else if (assigns.includes('TIM_B_INGGRIS')) {
      base = 3080;
    } else if (text.includes('kepala perpustakaan') || text.includes('staf kurikulum') || text.includes('staf personalia') || text.includes('staf keuangan') || text.includes('staf sarpras') || text.includes('staf kesiswaan')) {
      base = 3090;
    } else if (assigns.some((a) => a.startsWith('GURU_KELAS_')) || text.includes('guru kelas') || text.includes('wali kelas')) {
      const clsAssign = assigns.find((a) => a.startsWith('GURU_KELAS_')) || '';
      const gm = clsAssign.match(/GURU_KELAS_(\d)_/);
      const grade = gm ? parseInt(gm[1], 10) : 9;
      base = 4000 + grade * 10;
    } else if (role === 'guru' || assigns.some((a) => a.startsWith('GURU_MAPEL_')) || text.includes('gpk')) {
      base = 5000;
    } else if (role === 'guruUmmi' || assigns.includes('TIM_UMMI') || text.includes('ummi') || text.includes('btq')) {
      base = 6000;
    } else if (role === 'guruEkskul' || text.includes('ekstrakurikuler') || text.includes('ekstra')) {
      base = 8000;
    } else if (role === 'tendik' || text.includes('kantor') || text.includes('koperasi') || text.includes('driver') || text.includes('satpam') || text.includes('kebersihan') || text.includes('taman') || text.includes('tenaga kependidikan') || text.includes('freelance')) {
      if (text.includes('kantor') || text.includes('bendahara')) base = 7010;
      else if (text.includes('koperasi') || text.includes('perpustakaan') || text.includes('pustakawan')) base = 7020;
      else base = 7050;
    }
    return status === 'Cuti' ? 90000 + base : base;
  }
  function compareGtkHierarchy(a = {}, b = {}, usersMap = null) {
    const ua = usersMap && a.userId ? (usersMap[a.userId] || null) : null;
    const ub = usersMap && b.userId ? (usersMap[b.userId] || null) : null;
    const ra = Number.isFinite(Number(a.hierarchyRank)) ? Number(a.hierarchyRank) : getGtkHierarchyRank(a, ua);
    const rb = Number.isFinite(Number(b.hierarchyRank)) ? Number(b.hierarchyRank) : getGtkHierarchyRank(b, ub);
    if (ra !== rb) return ra - rb;
    const ja = String(a.joinDate || '9999-99-99');
    const jb = String(b.joinDate || '9999-99-99');
    if (ja !== jb) return ja.localeCompare(jb);
    return String(a.name || a.nama || '').localeCompare(String(b.name || b.nama || ''), 'id');
  }
  function resolvePublicJabatan(emp = {}, user = null) {
    const assigns = Array.isArray(user?.assignments) ? user.assignments : [];
    const role = String(user?.role || '').trim();
    const rawAmanah = String(emp.structuralAmanah || '').trim();
    const rawLower = rawAmanah.toLowerCase();
    const isGeneric = !rawAmanah || rawLower === 'guru mapel' || rawLower === 'guru kelas' || rawLower === 'guru';
    if (role === 'kepsek' || rawLower === 'kepala sekolah') return 'Kepala Sekolah';
    if (assigns.includes('WAKA_KURIKULUM')) return 'Waka Kurikulum';
    if (assigns.includes('WAKA_KESISWAAN')) return 'Waka Kesiswaan';
    if (assigns.includes('WAKA_HUMAS_PERSONALIA')) return 'Waka Humas & Personalia';
    if (assigns.includes('WAKA_SARPRAS')) return 'Waka Sarana & Prasarana';
    if (assigns.includes('WAKA_KEUANGAN')) return 'Waka Keuangan';
    if (assigns.includes('KOORD_UMMI') && isGeneric) return 'Koordinator UMMI';
    if (!isGeneric && !rawLower.startsWith('waka ')) return rawAmanah;
    if (assigns.includes('STAF_KURIKULUM')) return 'Staf Kurikulum';
    if (assigns.includes('STAF_KESISWAAN')) return 'Staf Kesiswaan';
    if (assigns.includes('STAF_HUMAS_PERSONALIA')) return 'Staf Personalia';
    if (assigns.includes('STAF_SARPRAS')) return 'Staf Sarpras';
    if (assigns.includes('STAF_KEUANGAN')) return 'Staf Keuangan';
    if (assigns.includes('TIM_IT')) return 'Tim IT & Sistem';
    if (rawAmanah && !rawLower.startsWith('waka ')) return rawAmanah;
    return emp.position || user?.jabatan || 'GTK';
  }
  function buildGtkPublicRecord(empId = '', emp = {}, user = null) {
    const name = emp.name || user?.name || '';
    const position = resolvePublicJabatan(emp, user);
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
      joinDate: emp.joinDate || '',
      hierarchyRank: getGtkHierarchyRank(emp, user),
      foto: normalizePublicImageUrl(emp.publicPhotoURL || user?.publicPhotoURL || '/assets/img/logo/logo.webp'),
      updatedAt: new Date().toISOString()
    };
  }
  function normalizeGraduationYear(raw = '') {
    const s = String(raw || '').trim();
    if (!s || s === '-') return '';
    const m = s.match(/\b((?:19|20)\d{2})\b/);
    return m ? m[1] : s;
  }
  function normalizeGtkEducation(raw = '') {
    const clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!clean || clean === '-') return '';
    if (/^(sd|mi)(\b|\s|\/|-|$)/i.test(clean)) return 'SD / Sederajat';
    if (/^(smp|mts|sltp)(\b|\s|\/|-|$)/i.test(clean)) return 'SLTP / Sederajat';
    if (/^(sma|smk|stm|ma|man|slta)(\b|\s|\/|-|$)/i.test(clean)) return 'SLTA / Sederajat';
    const acronyms = new Set(['PGSD', 'PGMI', 'PAUD', 'PAI', 'PJOK', 'PPG', 'UT', 'TIK', 'D1', 'D2', 'D3', 'D4', 'S1', 'S2', 'S3', 'PKN', 'IPA', 'IPS', 'BIPA', 'BK', 'IT', 'MI', 'SD']);
    const smallWords = new Set(['dan', 'di', 'ke', 'dari', 'yang', 'untuk']);
    return clean
      .replace(/^d(\d)\s*\/\s*s(\d)/i, 'D$1 / S$2')
      .replace(/^(s[1-3]|d[1-4])\s*[-:]\s*/i, (_, p) => `${p.toUpperCase()} `)
      .split(' ')
      .map((w, idx) => {
        if (w === '/' || w === '&') return w;
        const up = w.toUpperCase();
        if (acronyms.has(up)) return up;
        const low = w.toLowerCase();
        if (idx > 0 && smallWords.has(low)) return low;
        return low.charAt(0).toUpperCase() + low.slice(1);
      })
      .join(' ');
  }
  function padRtRwNumber(raw = '') {
    const clean = String(raw || '').trim();
    if (!clean || clean === '-') return '';
    const digits = clean.replace(/\D/g, '');
    if (digits) return digits.padStart(3, '0');
    return clean;
  }
  function formatRtRw(rt = '', rw = '') {
    const r1 = padRtRwNumber(rt);
    const r2 = padRtRwNumber(rw);
    if (r1 && r2) return `RT. ${r1} / RW. ${r2}`;
    if (r1) return `RT. ${r1}`;
    if (r2) return `RW. ${r2}`;
    return '';
  }
  function normalizeGtkAddress(raw = '') {
    let s = String(raw || '').trim();
    if (!s || s === '-') return '';
    s = s.replace(/\s+/g, ' ').replace(/\s*,\s*/g, ', ').replace(/,{2,}/g, ',').replace(/,\s*$/, '');
    s = s.replace(/\b(jln|jl)\.?\s*/gi, 'Jl. ');
    s = s.replace(/\bJl\.\s+(h|kh)\.?\s+/gi, (_, t) => `Jl. ${t.toUpperCase() === 'KH' ? 'KH' : 'H'}. `);
    s = s.replace(/\b(no)\.?\s*:?\s*(\d+[a-zA-Z]*)\b/gi, (_, _p, num) => `No. ${num}`);
    s = s.replace(/\b(rt)\.?\s*\/?\s*(rw)\.?\s*(\d+)\s*\/\s*(\d+)\b/gi, (_, _a, _b, r1, r2) => formatRtRw(r1, r2));
    s = s.replace(/\brt\.?\s*(\d+)\s*[,]?\s*\/\s*(?:rw\.?\s*)*(\d+)\b/gi, (_, r1, r2) => formatRtRw(r1, r2));
    s = s.replace(/\brt\.?\s*(\d+)\s*[,]?\s*(?:rw\.?\s*)+(\d+)\b/gi, (_, r1, r2) => formatRtRw(r1, r2));
    s = s.replace(/\bRW\.?\s+(\d+)\.\s+/gi, (_, r2) => `RW. ${padRtRwNumber(r2)}, `);
    s = s.replace(/\b(ds|dsn|kec|kab|prov|perum)\.?\s+/gi, (_, prefix) => `${prefix.charAt(0).toUpperCase()}${prefix.slice(1).toLowerCase()}. `.replace('Perum. ', 'Perum '));
    s = s.replace(/\bsedati\s+gede\b/gi, 'Sedatigede');
    s = s.replace(/\bsedati\s+agung\b/gi, 'Sedati Agung');
    s = s.replace(/\bsedati\b/gi, 'Sedati');
    s = s.replace(/\bsidoarjo\b/gi, 'Sidoarjo');
    s = s.replace(/\bsurabaya\b/gi, 'Surabaya');
    s = s.replace(/\b(\w+)\b/g, (word) => {
      if (['RT', 'RW', 'Jl', 'No', 'Ds', 'Dsn', 'Kec', 'Kab', 'Prov', 'DKI', 'DIY', 'DI'].includes(word)) return word;
      if (/^(rt|rw)$/i.test(word)) return word.toUpperCase();
      if (/^[IVXLCDM]+$/i.test(word) && word.length <= 4 && word === word.toUpperCase()) return word;
      if (/^\d+[a-zA-Z]*$/.test(word)) return word;
      if (word === word.toLowerCase()) return word.charAt(0).toUpperCase() + word.slice(1);
      return word;
    });
    return s.replace(/\s+/g, ' ').trim();
  }
  function normalizePlaceName(raw = '') {
    const s = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!s || s === '-') return '';
    return s.split(' ').map((w) => {
      if (['DKI', 'DI', 'DIY'].includes(w.toUpperCase())) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }).join(' ');
  }
  function formatIndonesianRegionLabel(type = '', raw = '') {
    const clean = normalizePlaceName(raw);
    if (!clean) return '';
    if (type === 'regency') {
      if (/^kota\b/i.test(clean)) return clean.replace(/^kota\s+/i, 'Kota ');
      if (/^(kabupaten|kab\.?)\s+/i.test(clean)) return clean.replace(/^(kabupaten|kab\.?)\s+/i, 'Kab. ');
      return `Kab. ${clean}`;
    }
    if (type === 'district') {
      return `Kec. ${clean.replace(/^(kecamatan|kec\.?)\s+/i, '')}`;
    }
    if (type === 'province') {
      return `Prov. ${clean.replace(/^(provinsi|prov\.?)\s+/i, '')}`;
    }
    if (type === 'hamlet') {
      return `Dsn. ${clean.replace(/^(dusun|dsn\.?)\s+/i, '')}`;
    }
    return clean;
  }
  function normalizeAddressDetail(rawDetail = {}) {
    const src = rawDetail && typeof rawDetail === 'object' ? rawDetail : {};
    return {
      street: normalizeGtkAddress(src.street || ''),
      rt: padRtRwNumber(src.rt || ''),
      rw: padRtRwNumber(src.rw || ''),
      hamlet: normalizePlaceName(src.hamlet || ''),
      village: normalizePlaceName(src.village || ''),
      district: normalizePlaceName(src.district || ''),
      regency: normalizePlaceName(src.regency || ''),
      province: normalizePlaceName(src.province || ''),
      postalCode: String(src.postalCode || '').trim().replace(/\D/g, '').slice(0, 5),
      provinceId: String(src.provinceId || '').trim(),
      regencyId: String(src.regencyId || '').trim(),
      districtId: String(src.districtId || '').trim(),
      villageId: String(src.villageId || '').trim()
    };
  }
  function composeIndonesianAddress(rawDetail = {}) {
    const d = normalizeAddressDetail(rawDetail);
    const rtRw = formatRtRw(d.rt, d.rw);
    const hamletLabel = d.hamlet ? formatIndonesianRegionLabel('hamlet', d.hamlet) : '';
    const districtLabel = d.district ? formatIndonesianRegionLabel('district', d.district) : '';
    const regencyLabel = d.regency ? formatIndonesianRegionLabel('regency', d.regency) : '';
    const provinceLabel = d.province ? formatIndonesianRegionLabel('province', d.province) : '';
    const tail = [provinceLabel, d.postalCode].filter(Boolean).join(' ');
    return [d.street, rtRw, hamletLabel, d.village, districtLabel, regencyLabel, tail].filter(Boolean).join(', ');
  }
  function isActiveStudent(student = {}) {
    if (!student || typeof student !== 'object') return false;
    if (student.isActive === false) return false;
    const status = String(student.status || '').trim();
    return status !== 'Nonaktif' && status !== 'Lulus' && student.classId !== 'ALUMNI';
  }
  function normalizePeriodYear(year = '2026/2027') {
    return String(year || '2026/2027').trim().replace(/\//g, '-');
  }
  function normalizeSemesterCode(sem = '1') {
    const s = String(sem || '1').trim().toLowerCase();
    return (s === '2' || s === 'genap') ? '2' : '1';
  }
  function getPeriodPathKey(year = '2026/2027', sem = '1') {
    return `${normalizePeriodYear(year)}_${normalizeSemesterCode(sem)}`;
  }
  function getSemesterDateRange(academicYearStr = '2026/2027', sem = '1') {
    const parts = String(academicYearStr || '2026/2027').trim().split(/[/\-]/);
    const startYear = parseInt(parts[0], 10) || new Date().getFullYear();
    const endYear = parseInt(parts[1], 10) || (startYear + 1);
    if (normalizeSemesterCode(sem) === '2') {
      return { startDateStr: `${endYear}-01-01`, endDateStr: `${endYear}-06-30` };
    }
    return { startDateStr: `${startYear}-07-01`, endDateStr: `${startYear}-12-31` };
  }
  function _toValidScore(raw, minScore = 0) {
    if (raw === null || raw === undefined || String(raw).trim() === '') return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < minScore || n > 100) return null;
    return n;
  }
  function getAcademicScorePredicate(rawScore) {
    const score = _toValidScore(rawScore, 0);
    if (score === null) return { letter: '-', label: '-' };
    if (score >= 90) return { letter: 'A', label: 'Sangat Baik' };
    if (score >= 80) return { letter: 'B', label: 'Baik' };
    if (score >= 70) return { letter: 'C', label: 'Cukup' };
    return { letter: 'D', label: 'Perlu Bimbingan' };
  }
  function calculateGradeSummary(chapters = [], sts1OrSts = null, sasOrSat = null, sts2 = null, sat = null, options = {}) {
    let opts = options && typeof options === 'object' ? options : {};
    let s1 = sts1OrSts;
    let e1 = sasOrSat;
    let s2 = sts2;
    let e2 = sat;
    if (sts2 && typeof sts2 === 'object' && !Array.isArray(sts2)) {
      opts = sts2;
      s2 = null;
      e2 = null;
    }
    const minScore = Number.isFinite(Number(opts.minScore)) ? Number(opts.minScore) : 0;
    const sem = opts.sem !== undefined ? normalizeSemesterCode(opts.sem) : null;
    const validCh = (chapters || []).filter((c) => _toValidScore(c?.score, minScore) !== null);
    const phAvg = validCh.length
      ? Math.round(validCh.reduce((acc, c) => acc + _toValidScore(c.score, minScore), 0) / validCh.length)
      : null;
    const bestChapter = validCh.length
      ? [...validCh].sort((a, b) => Number(b.score) - Number(a.score))[0]
      : null;
    let rawExams;
    if (sem === '1') {
      rawExams = [phAvg, s1, e1];
    } else if (sem === '2') {
      rawExams = [phAvg, s2 !== null && s2 !== undefined ? s2 : s1, e2 !== null && e2 !== undefined ? e2 : e1];
    } else {
      rawExams = [phAvg, s1, e1, s2, e2];
    }
    const examNums = rawExams.map((v) => _toValidScore(v, minScore)).filter((v) => v !== null);
    const finalScore = examNums.length
      ? Math.round(examNums.reduce((a, b) => a + b, 0) / examNums.length)
      : null;
    const pred = getAcademicScorePredicate(finalScore);
    const cpCore = bestChapter ? String(bestChapter.cp || bestChapter.title || 'materi pembelajaran').trim().replace(/\.+$/, '') : '';
    const defaultCp = bestChapter
      ? (finalScore !== null && finalScore >= 85
        ? `Menunjukkan penguasaan yang sangat baik dalam ${cpCore}.`
        : (finalScore !== null && finalScore < 75
          ? `Perlu pendampingan lebih lanjut dalam ${cpCore}.`
          : `Menunjukkan penguasaan yang baik dalam ${cpCore}.`))
      : '';
    return {
      ph: phAvg,
      bestChapter,
      finalScore,
      predicate: pred.letter,
      predicateLabel: pred.label,
      defaultCp
    };
  }
  function resolveRaporSubjects(allSubjects = {}, classObj = {}, classGrades = {}, options = {}) {
    const list = Array.isArray(allSubjects)
      ? allSubjects
      : Object.entries(allSubjects || {}).map(([id, s]) => ({ id, ...(s || {}) }));
    const classSubKeys = Object.keys(classObj?.subjectTeachers || {});
    const includeBtq = options.includeBtq !== false;
    const hasGradeSubIds = new Set();
    Object.values(classGrades || {}).forEach((stMap) => {
      Object.keys(stMap || {}).forEach((subId) => hasGradeSubIds.add(subId));
    });
    const filtered = list.filter((s) => {
      if (!s || !s.id || s.active === false) return false;
      if (classSubKeys.length > 0) {
        return classSubKeys.includes(s.id) || (includeBtq && s.id === 'SUB_BTQ') || hasGradeSubIds.has(s.id);
      }
      return true;
    });
    return filtered.sort((a, b) => (Number(a.order) || 999) - (Number(b.order) || 999) || String(a.name || '').localeCompare(String(b.name || ''), 'id'));
  }
  const UMMI_LEVELS = Object.freeze([
    'Pra-Jilid',
    'Jilid 1',
    'Jilid 2',
    'Jilid 3',
    'Jilid 4',
    'Jilid 5',
    'Jilid 6',
    'Al-Quran',
    'Gharibul Qur\'an',
    'Tajwid Dasar',
    'Pasca'
  ]);
  const UMMI_LEVEL_DESCS = Object.freeze({
    'Pra-Jilid': 'Pengenalan huruf hijaiyah dasar dan persiapan masuk jilid',
    'Jilid 1': 'Pengenalan huruf hijaiyah tunggal berbaris fathah, kasrah, dhammah, dan latihan dasar',
    'Jilid 2': 'Pengenalan bacaan panjang (mad thabi\'i) dan variasinya',
    'Jilid 3': 'Pengenalan bacaan tanwin, sukun, qalqalah, dan harakat panjang lainnya',
    'Jilid 4': 'Pengenalan tasydid, nun mati/tanwin bertemu huruf hijaiyah (idgham, ikhfa, izhhar, iqlab), dan hukum tajwid dasar',
    'Jilid 5': 'Pengenalan bacaan khusus, wakaf, dan pendalaman tajwid praktis',
    'Jilid 6': 'Pelancaran bacaan Al-Qur\'an dengan tartil dan persiapan langsung membaca Al-Qur\'an mushaf standar',
    'Al-Quran': 'Pelancaran tilawah mushaf Al-Qur\'an dengan tajwid dan fashahah',
    'Gharibul Qur\'an': 'Khusus membahas bacaan khusus (isymam, imalah, tashil, saktah)',
    'Tajwid Dasar': 'Panduan teori dan hukum ilmu tajwid praktis',
    'Pasca': 'Tingkat pasca-munaqasyah bagi santri yang telah lulus seluruh tingkatan Ummi untuk muraja\'ah dan tahfidz lanjutan'
  });
  function getUmmiLevelRank(rawLevel = '') {
    const clean = String(rawLevel || '').trim().toLowerCase().replace(/['`’\-\s]+/g, '');
    if (!clean) return -1;
    if (clean.includes('prajilid')) return 0;
    for (let i = 1; i <= 6; i++) {
      if (clean.includes(`jilid${i}`)) return i;
    }
    if (clean.includes('alquran') || clean === 'quran') return 7;
    if (clean.includes('gharib') || clean.includes('ghorib')) return 8;
    if (clean.includes('tajwid')) return 9;
    if (clean.includes('pasca')) return 10;
    return -1;
  }
  function normalizeUmmiLevel(rawLevel = '', fallback = '') {
    const rank = getUmmiLevelRank(rawLevel);
    if (rank >= 0 && UMMI_LEVELS[rank]) return UMMI_LEVELS[rank];
    return fallback;
  }
  function doesUmmiRombelMatchLevel(rombelLevel = '', targetLevel = '') {
    const targetRank = getUmmiLevelRank(targetLevel);
    if (targetRank < 0) return false;
    const parts = String(rombelLevel || '').split(/\bs\.?d\.?\b/i).map((s) => getUmmiLevelRank(s)).filter((r) => r >= 0);
    if (!parts.length) return false;
    return targetRank >= Math.min(...parts) && targetRank <= Math.max(...parts);
  }
  function gMatchLaki(g) {
    return g.startsWith('LAKI');
  }
  return Object.freeze({
    GTK_ROLES,
    DAPODIK_OPTIONS,
    GTK_SELF_EDITABLE_FIELDS,
    STUDENT_DAPODIK_FIELDS,
    UMMI_LEVELS,
    UMMI_LEVEL_DESCS,
    getUmmiLevelRank,
    normalizeUmmiLevel,
    doesUmmiRombelMatchLevel,
    isGtkRole,
    isActiveStudent,
    normalizePeriodYear,
    normalizeSemesterCode,
    getPeriodPathKey,
    getSemesterDateRange,
    getAcademicScorePredicate,
    calculateGradeSummary,
    resolveRaporSubjects,
    normalizeNis,
    getStudentUid,
    getStudentEmail,
    cleanPersonName,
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
    buildLibraryMemberPayload,
    buildGtkPublicRecord
  });
});