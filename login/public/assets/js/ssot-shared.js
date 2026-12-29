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
  function resolveStudentLoginEmail(input = '') {
    const raw = String(input || '').trim();
    if (!raw) return '';
    if (raw.includes('@')) return raw.toLowerCase();
    const clean = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!clean) return '';
    if (clean.startsWith('siswa')) {
      const nisPart = clean.slice(5);
      return nisPart ? getStudentEmail(nisPart) : `${clean}@musada.sch.id`;
    }
    return getStudentEmail(clean);
  }
  function extractStudentNisFromEmail(email = '') {
    const match = String(email || '').trim().toLowerCase().match(/^siswa([a-z0-9]+)@musada\.sch\.id$/);
    return match ? normalizeNis(match[1]) : '';
  }
  function formatStudentBirthDatePassword(birthDate = '') {
    const raw = String(birthDate || '').trim();
    if (!raw) return '';
    let yyyy = '';
    let mm = '';
    let dd = '';
    const iso = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (iso) {
      [, yyyy, mm, dd] = iso;
    } else {
      const dmy = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
      if (dmy) {
        [, dd, mm, yyyy] = dmy;
      } else if (/^\d{8}$/.test(raw)) {
        const maybeYearFirst = Number(raw.slice(0, 4));
        if (maybeYearFirst >= 1990 && maybeYearFirst <= 2099) {
          yyyy = raw.slice(0, 4);
          mm = raw.slice(4, 6);
          dd = raw.slice(6, 8);
        } else {
          dd = raw.slice(0, 2);
          mm = raw.slice(2, 4);
          yyyy = raw.slice(4, 8);
        }
      }
    }
    if (!yyyy || !mm || !dd) return '';
    const yNum = Number(yyyy);
    const mNum = Number(mm);
    const dNum = Number(dd);
    if (yNum < 1990 || yNum > 2099 || mNum < 1 || mNum > 12 || dNum < 1 || dNum > 31) return '';
    return `${String(dNum).padStart(2, '0')}${String(mNum).padStart(2, '0')}${String(yNum).padStart(4, '0')}`;
  }
  function getStudentDefaultPassword(birthDate = '', nisOrUid = '') {
    const ddmmyyyy = formatStudentBirthDatePassword(birthDate);
    if (ddmmyyyy) return ddmmyyyy;
    const raw = String(nisOrUid || '').trim().replace(/^SISWA_/i, '');
    const clean = normalizeNis(raw).toLowerCase().replace(/[^a-z0-9]/g, '');
    return clean ? `musada${clean}` : 'musada1234';
  }
  function cleanPersonName(str = '') {
    return String(str || '')
      .toLowerCase()
      .replace(/,\s*(s\.pd\.i|s\.pd|m\.pd|s\.e|s\.tr\.t|s\.sos|s\.ag|m\.ag|s\.si|m\.si|s\.kom|s\.sn|s\.t|s\.h\.i|s\.h|s\.hum|gr\.)/gi, '')
      .replace(/[^a-z0-9]/g, '');
  }
  function formatPersonTitleCase(raw = '') {
    const clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!clean || clean === '-') return '';
    const degreeMap = {
      's.pd': 'S.Pd.', 's.pd.i': 'S.Pd.I.', 's.pd.sd': 'S.Pd.SD.', 'm.pd': 'M.Pd.', 'm.pd.i': 'M.Pd.I.',
      's.e': 'S.E.', 'm.e': 'M.E.', 's.h': 'S.H.', 's.h.i': 'S.H.I.', 'm.h': 'M.H.', 's.ag': 'S.Ag.', 'm.ag': 'M.Ag.',
      's.sos': 'S.Sos.', 's.kom': 'S.Kom.', 'm.kom': 'M.Kom.', 's.si': 'S.Si.', 'm.si': 'M.Si.',
      's.t': 'S.T.', 'm.t': 'M.T.', 's.tr.t': 'S.Tr.T.', 's.sn': 'S.Sn.', 's.hum': 'S.Hum.', 's.psi': 'S.Psi.',
      'a.md': 'A.Md.', 'gr': 'Gr.', 'm.m': 'M.M.', 's.ked': 'S.Ked.', 'drs': 'Drs.', 'dr': 'Dr.', 'ir': 'Ir.',
      'kh': 'KH.', 'k.h': 'K.H.', 'hj': 'Hj.', 'h': 'H.', 'moh': 'Moh.', 'm': 'M.'
    };
    const titleWord = (w) => {
      if (!w) return '';
      if (/^[IVX]{1,4}$/i.test(w) && ['I', 'II', 'III', 'IV', 'V'].includes(w.toUpperCase())) return w.toUpperCase();
      return w.split('-').map((part) => {
        if (!part) return '';
        const low = part.toLowerCase();
        return low.charAt(0).toUpperCase() + low.slice(1);
      }).join('-');
    };
    return clean.split(' ').map((token) => {
      const hasComma = token.endsWith(',');
      const core = hasComma ? token.slice(0, -1) : token;
      const dotTrim = core.replace(/\.+$/, '').toLowerCase();
      if (degreeMap[dotTrim]) return degreeMap[dotTrim] + (hasComma ? ',' : '');
      if (core.includes('.') && core.length <= 10) {
        const mapped = core.split('.').filter(Boolean).map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join('.') + '.';
        return mapped + (hasComma ? ',' : '');
      }
      return titleWord(core) + (hasComma ? ',' : '');
    }).join(' ');
  }
  function formatSchoolName(raw = '') {
    let clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!clean || clean === '-') return '';
    clean = clean.replace(/\s+-\s+/g, '-');
    const acronyms = new Set(['TK', 'KB', 'RA', 'BA', 'TPA', 'SPS', 'PG', 'PAUD', 'PAUDIT', 'KBIT', 'TKIT', 'SDIT', 'SD', 'SDN', 'SDS', 'SDM', 'MI', 'MTS', 'SMP', 'IT', 'ABA', 'GFC', 'DWP', 'PGRI', 'NU', 'YPM', 'PP', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']);
    const smallWords = new Set(['dan', 'di', 'ke', 'dari', 'yang']);
    return clean.split(' ').map((token, idx) => {
      if (token.includes('-') && !/^-+$/.test(token)) {
        return token.split('-').map((seg) => {
          const upSeg = seg.replace(/\./g, '').toUpperCase();
          if (acronyms.has(upSeg)) return seg.toUpperCase();
          const low = seg.toLowerCase();
          return low.charAt(0).toUpperCase() + low.slice(1);
        }).join('-');
      }
      if (token.includes('/') && token.length <= 10) {
        return token.split('/').map((seg) => acronyms.has(seg.toUpperCase()) ? seg.toUpperCase() : (seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase())).join('/');
      }
      const noDot = token.replace(/\.+$/, '');
      const up = noDot.toUpperCase();
      if (acronyms.has(up)) return token.endsWith('.') ? `${up}.` : up;
      const low = token.toLowerCase();
      if (idx > 0 && smallWords.has(low)) return low;
      return low.charAt(0).toUpperCase() + low.slice(1);
    }).join(' ');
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
    EDUCATION_LEVELS: Object.freeze(['Tidak Sekolah', 'SD / Sederajat', 'Paket A', 'SMP / Sederajat', 'SMA / SMK / Sederajat', 'D1', 'D2', 'D3', 'D4 / S1', 'Sp-1', 'S2', 'S3']),
    INCOME_RANGES: Object.freeze(['Tidak Berpenghasilan', 'Kurang dari Rp 500.000', 'Rp 500.000 - Rp 999.999', 'Kurang dari Rp 1.000.000', 'Rp 1.000.000 - Rp 1.999.999', 'Rp 1.000.001 - Rp 3.000.000', 'Rp 2.000.000 - Rp 4.999.999', 'Rp 5.000.000 - Rp 20.000.000', 'Lebih dari Rp 20.000.000']),
    OCCUPATIONS: Object.freeze(['Tidak Bekerja', 'PNS / TNI / Polri', 'Guru / Dosen', 'Karyawan Swasta', 'Karyawan BUMN', 'Wiraswasta', 'Pedagang', 'Petani / Peternak', 'Buruh', 'Nelayan', 'Ibu Rumah Tangga', 'Pensiunan', 'Tenaga Medis', 'Sudah Meninggal', 'Pekerjaan Lainnya']),
    RESIDENCE_TYPES: Object.freeze(['Bersama Orang Tua', 'Wali', 'Kos / Kontrak', 'Asrama / Pesantren', 'Lainnya']),
    TRANSPORT_MODES: Object.freeze(['Jalan Kaki', 'Sepeda', 'Sepeda Motor / Ojek', 'Mobil Pribadi', 'Angkutan Umum / Jemputan', 'Lainnya']),
    SPECIAL_NEEDS: Object.freeze(['Tidak Ada', 'Tunanetra', 'Tunarungu', 'Tunagrahita', 'Tunadaksa', 'Tunalaras', 'Kesulitan Belajar', 'Lamban Belajar', 'Autis', 'Lainnya']),
    YES_NO: Object.freeze(['Tidak', 'Ya']),
    PIP_REASONS: Object.freeze(['Pemegang PKH/KPS/KKS', 'Siswa Miskin/Rentan Miskin', 'Yatim Piatu/Panti Asuhan/Panti Sosial', 'Dampak Bencana Alam', 'Menolak', 'Lainnya'])
  });
  const GTK_SELF_EDITABLE_FIELDS = Object.freeze([
    'name', 'gender', 'nik', 'nbm', 'nuptk', 'birthPlace', 'birthDate', 'phone', 'email', 'education', 'graduationYear',
    'ktpAddress', 'ktpAddressDetail', 'address', 'addressDetail', 'addressSameAsKtp', 'publicPhotoURL', 'ktpUrl'
  ]);
  const STUDENT_DAPODIK_FIELDS = Object.freeze([
    'name', 'gender', 'nik', 'noKk', 'noAkta', 'birthPlace', 'birthDate', 'religion', 'nationality',
    'originSchool', 'specialNeeds', 'childOrder', 'siblingsCount', 'heightCm', 'weightKg', 'headCircumferenceCm',
    'distanceKm', 'travelMinutes', 'residenceType', 'transportMode', 'latitude', 'longitude',
    'landlinePhone', 'phone', 'emailOrangtua',
    'kpsRecipient', 'kpsNumber', 'kipRecipient', 'kipNumber', 'kipName', 'kksNumber',
    'pipEligible', 'pipReason', 'bankName', 'bankAccount', 'bankAccountHolder',
    'skhun', 'unExamNo', 'ijazahTkNumber',
    'kkAddress', 'kkAddressDetail', 'addressSameAsKk',
    'address', 'addressDetail', 'rt', 'rw', 'hamlet', 'village', 'district', 'regency', 'province', 'postalCode',
    'fatherName', 'fatherNik', 'fatherBirthYear', 'fatherEducation', 'fatherOccupation', 'fatherIncome',
    'motherName', 'motherNik', 'motherBirthYear', 'motherEducation', 'motherOccupation', 'motherIncome',
    'guardianName', 'guardianNik', 'guardianBirthYear', 'guardianEducation', 'guardianOccupation', 'guardianIncome',
    'kkUrl', 'aktaUrl', 'ijazahTkUrl', 'photoURL'
  ]);
  function normalizeDapodikEducation(raw = '') {
    const clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!clean || clean === '-' || clean === '(tidak diisi)') return '';
    const low = clean.toLowerCase();
    if (low === 'tidak sekolah') return 'Tidak Sekolah';
    if (low === 'paket a') return 'Paket A';
    if (/^(sd|mi)(\b|\s|\/|-|$)/i.test(clean)) return 'SD / Sederajat';
    if (/^(smp|mts|sltp)(\b|\s|\/|-|$)/i.test(clean)) return 'SMP / Sederajat';
    if (/^(sma|smk|stm|ma|man|slta)(\b|\s|\/|-|$)/i.test(clean)) return 'SMA / SMK / Sederajat';
    if (low === 'd1') return 'D1';
    if (low === 'd2') return 'D2';
    if (low === 'd3') return 'D3';
    if (low === 'd4' || low === 's1' || low === 'd4 / s1') return 'D4 / S1';
    if (low === 'sp-1' || low === 'sp1') return 'Sp-1';
    if (low === 's2' || low === 's2 terapan') return 'S2';
    if (low === 's3') return 'S3';
    return clean;
  }
  function normalizeDapodikOccupation(raw = '') {
    const clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!clean || clean === '-' || clean === '(tidak diisi)') return '';
    const low = clean.toLowerCase();
    if (low === 'tidak bekerja') return 'Tidak Bekerja';
    if (low.includes('pns') || low.includes('tni') || low.includes('polri')) return 'PNS / TNI / Polri';
    if (low === 'guru / dosen' || low === 'guru' || low === 'dosen') return 'Guru / Dosen';
    if (low === 'karyawan bumn') return 'Karyawan BUMN';
    if (low === 'karyawan swasta') return 'Karyawan Swasta';
    if (low === 'wiraswasta' || low === 'wirausaha') return 'Wiraswasta';
    if (low.includes('pedagang')) return 'Pedagang';
    if (low.includes('petani') || low.includes('peternak')) return 'Petani / Peternak';
    if (low === 'buruh') return 'Buruh';
    if (low === 'nelayan') return 'Nelayan';
    if (low.includes('rumah tangga')) return 'Ibu Rumah Tangga';
    if (low === 'pensiunan') return 'Pensiunan';
    if (low.includes('medis')) return 'Tenaga Medis';
    if (low.includes('meninggal')) return 'Sudah Meninggal';
    if (low === 'lainnya' || low === 'pekerjaan lainnya') return 'Pekerjaan Lainnya';
    return clean;
  }
  function normalizeDapodikIncome(raw = '') {
    const clean = String(raw || '')
      .replace(/â€“|â€”|–|—/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean || clean === '-' || clean === '(tidak diisi)') return '';
    const low = clean.toLowerCase();
    if (low.includes('tidak berpenghasilan')) return 'Tidak Berpenghasilan';
    if (low.includes('kurang dari rp 500') || low.includes('< rp 500')) return 'Kurang dari Rp 500.000';
    if (low.includes('500.000') && low.includes('999.999')) return 'Rp 500.000 - Rp 999.999';
    if (low.includes('< rp1.000.000') || low.includes('< rp 1.000.000') || low.includes('kurang dari rp 1.000.000')) return 'Kurang dari Rp 1.000.000';
    if ((low.includes('1,000,000') || low.includes('1.000.000')) && (low.includes('1,999,999') || low.includes('1.999.999'))) return 'Rp 1.000.000 - Rp 1.999.999';
    if (low.includes('1.000.001') && low.includes('3.000.000')) return 'Rp 1.000.001 - Rp 3.000.000';
    if ((low.includes('2,000,000') || low.includes('2.000.000')) && (low.includes('4,999,999') || low.includes('4.999.999'))) return 'Rp 2.000.000 - Rp 4.999.999';
    if (low.includes('5.000.000') && low.includes('20.000.000') && !low.includes('lebih')) return 'Rp 5.000.000 - Rp 20.000.000';
    if (low.includes('lebih dari rp 20.000.000') || low.includes('> rp 20.000.000')) return 'Lebih dari Rp 20.000.000';
    return clean;
  }
  function normalizeDapodikResidence(raw = '') {
    const clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!clean || clean === '-' || clean === '(tidak diisi)') return '';
    const low = clean.toLowerCase();
    if (low.includes('bersama orang tua')) return 'Bersama Orang Tua';
    if (low === 'wali') return 'Wali';
    if (low.includes('kos') || low.includes('kontrak')) return 'Kos / Kontrak';
    if (low.includes('asrama') || low.includes('pesantren')) return 'Asrama / Pesantren';
    if (low === 'lainnya') return 'Lainnya';
    return clean;
  }
  function normalizeDapodikTransport(raw = '') {
    const clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!clean || clean === '-' || clean === '(tidak diisi)') return '';
    const low = clean.toLowerCase();
    if (low.includes('jalan kaki')) return 'Jalan Kaki';
    if (low === 'sepeda') return 'Sepeda';
    if (low.includes('sepeda motor') || low.includes('ojek')) return 'Sepeda Motor / Ojek';
    if (low.includes('mobil pribadi')) return 'Mobil Pribadi';
    if (low.includes('antar jemput') || low.includes('angkutan umum') || low.includes('pete-pete')) return 'Angkutan Umum / Jemputan';
    if (low === 'lainnya') return 'Lainnya';
    return clean;
  }
  function normalizeDapodikSpecialNeeds(raw = '') {
    const clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!clean || clean === '-' || clean === '(tidak diisi)') return '';
    if (clean.toLowerCase() === 'tidak ada') return 'Tidak Ada';
    return clean;
  }
  function buildStudentDapodikExportRows(students = [], classesMap = {}, options = {}) {
    const list = Array.isArray(students) ? students : Object.entries(students || {}).map(([id, s]) => ({ id, ...(s || {}) }));
    const sorted = options?.preserveOrder
      ? [...list]
      : [...list].sort((a, b) => normalizeNis(a?.nis || a?.id || '').localeCompare(normalizeNis(b?.nis || b?.id || ''), 'id'));
    return sorted.map((s, idx) => {
      const nis = normalizeNis(s?.nis || s?.noInduk || s?.nomorInduk || String(s?.id || '').replace(/^SISWA_/, ''));
      const className = formatClassLabelFromId(s?.classId, s?.status, classesMap);
      const statusText = s?.isActive === false ? 'Nonaktif' : (s?.status || 'Aktif');
      return {
        No: idx + 1,
        'NIPD / NIS': nis,
        NISN: s?.nisn || '',
        Nama: s?.name || '',
        JK: s?.gender || '',
        'Rombel Saat Ini': className,
        Status: statusText,
        NIK: s?.nik || '',
        'No KK': s?.noKk || '',
        'Tempat Lahir': s?.birthPlace || '',
        'Tanggal Lahir': s?.birthDate || '',
        'No Registrasi Akta Lahir': s?.noAkta || '',
        Agama: s?.religion || '',
        Kewarganegaraan: s?.nationality || 'Indonesia',
        'Kebutuhan Khusus': s?.specialNeeds || '',
        'Sekolah Asal': s?.originSchool || '',
        'Anak ke-berapa': s?.childOrder ?? '',
        'Jml. Saudara Kandung': s?.siblingsCount ?? '',
        'Tinggi Badan (cm)': s?.heightCm ?? '',
        'Berat Badan (kg)': s?.weightKg ?? '',
        'Lingkar Kepala (cm)': s?.headCircumferenceCm ?? '',
        'Alamat Sesuai KK': s?.kkAddress || '',
        Alamat: s?.address || '',
        RT: s?.rt || '',
        RW: s?.rw || '',
        Dusun: s?.hamlet || '',
        Kelurahan: s?.village || '',
        Kecamatan: s?.district || '',
        'Kabupaten / Kota': s?.regency || '',
        Provinsi: s?.province || '',
        'Kode Pos': s?.postalCode || '',
        Lintang: s?.latitude || '',
        Bujur: s?.longitude || '',
        'Jenis Tinggal': s?.residenceType || '',
        'Alat Transportasi': s?.transportMode || '',
        'Jarak Rumah ke Sekolah (KM)': s?.distanceKm ?? '',
        'Waktu Tempuh (Menit)': s?.travelMinutes ?? '',
        Telepon: s?.landlinePhone || '',
        HP: s?.phone || '',
        'E-Mail': s?.emailOrangtua || '',
        SKHUN: s?.skhun || '',
        'Penerima KPS': s?.kpsRecipient || '',
        'No. KPS': s?.kpsNumber || '',
        'Data Ayah - Nama': s?.fatherName || '',
        'Data Ayah - Tahun Lahir': s?.fatherBirthYear || '',
        'Data Ayah - Jenjang Pendidikan': s?.fatherEducation || '',
        'Data Ayah - Pekerjaan': s?.fatherOccupation || '',
        'Data Ayah - Penghasilan': s?.fatherIncome || '',
        'Data Ayah - NIK': s?.fatherNik || '',
        'Data Ibu - Nama': s?.motherName || '',
        'Data Ibu - Tahun Lahir': s?.motherBirthYear || '',
        'Data Ibu - Jenjang Pendidikan': s?.motherEducation || '',
        'Data Ibu - Pekerjaan': s?.motherOccupation || '',
        'Data Ibu - Penghasilan': s?.motherIncome || '',
        'Data Ibu - NIK': s?.motherNik || '',
        'Data Wali - Nama': s?.guardianName || '',
        'Data Wali - Tahun Lahir': s?.guardianBirthYear || '',
        'Data Wali - Jenjang Pendidikan': s?.guardianEducation || '',
        'Data Wali - Pekerjaan': s?.guardianOccupation || '',
        'Data Wali - Penghasilan': s?.guardianIncome || '',
        'Data Wali - NIK': s?.guardianNik || '',
        'Penerima KIP': s?.kipRecipient || '',
        'Nomor KIP': s?.kipNumber || '',
        'Nama di KIP': s?.kipName || '',
        'Nomor KKS': s?.kksNumber || '',
        'Layak PIP (usulan sekolah)': s?.pipEligible || '',
        'Alasan Layak PIP': s?.pipReason || '',
        Bank: s?.bankName || '',
        'Nomor Rekening Bank': s?.bankAccount || '',
        'Rekening Atas Nama': s?.bankAccountHolder || '',
        'No Peserta Ujian Nasional': s?.unExamNo || '',
        'No Seri Ijazah': s?.ijazahTkNumber || '',
        'Link KK': s?.kkUrl || '',
        'Link Akta': s?.aktaUrl || '',
        'Link Ijazah TK': s?.ijazahTkUrl || '',
        'Foto Siswa': s?.photoURL || ''
      };
    });
  }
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
    s = s.replace(/\b(PERMAI)(BLOK)\b/gi, '$1 $2');
    s = s.replace(/\b(H|Hj|KH|Abd)\.([A-Za-z])/gi, '$1. $2');
    s = s.replace(/\b(jln|jl)\.?\s*/gi, 'Jl. ');
    s = s.replace(/\bJl\.\s+(h|kh)\.?\s+/gi, (_, t) => `Jl. ${t.toUpperCase() === 'KH' ? 'KH' : 'H'}. `);
    s = s.replace(/\b(?:no\.?|n0)\.?\s*:?\s*(\d+[a-zA-Z]*)\b/gi, (_, num) => `No. ${num}`);
    s = s.replace(/\b(gg)\.?\s+/gi, 'Gg. ');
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
    const keepUpper = new Set(['RT', 'RW', 'KH', 'DKI', 'DIY', 'DI', 'GKSP', 'RUMDIS', 'BTN', 'KPR', 'SDN', 'SPBU', 'AWS', 'ITS', 'GMS', 'MT', 'RS', 'RSU', 'RSUD', 'AP', 'MK']);
    const twoLetterWords = new Set(['AL', 'AN', 'AS', 'AT', 'BY', 'DI', 'DO', 'EL', 'IN', 'KE', 'LA', 'OF', 'ON', 'OR', 'TO']);
    const keepExact = new Set(['RT', 'RW', 'Jl', 'No', 'Ds', 'Dsn', 'Kec', 'Kab', 'Prov', 'Gg', 'H', 'Hj', 'KH', 'Abd']);
    const romans = new Set(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']);
    s = s.replace(/\b([A-Za-z0-9]+)\b/g, (word) => {
      if (keepExact.has(word)) return word;
      const up = word.toUpperCase();
      if (keepUpper.has(up)) return up;
      if (romans.has(up) && word === up) return up;
      if (/^[A-Z]$/.test(word)) return word;
      if (/^[A-Z]{2}$/.test(word) && !twoLetterWords.has(word)) return word;
      if (/^\d+[a-zA-Z]+$|^[a-zA-Z]+\d+[a-zA-Z0-9]*$/.test(word)) return word.toUpperCase();
      if (/^\d+$/.test(word)) return word;
      const low = word.toLowerCase();
      return low.charAt(0).toUpperCase() + low.slice(1);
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
  const SUBJECT_CATEGORIES = Object.freeze({
    agama: Object.freeze({ key: 'agama', label: 'Agama', reportGroup: 'Agama', badgeClass: 'badge-success', order: 1 }),
    standar: Object.freeze({ key: 'standar', label: 'Umum', reportGroup: 'Umum', badgeClass: 'badge-primary', order: 2 }),
    lokal: Object.freeze({ key: 'lokal', label: 'Muatan Lokal', reportGroup: 'Muatan Lokal', badgeClass: 'badge-warning', order: 3 }),
    kekhasan: Object.freeze({ key: 'kekhasan', label: 'Kekhasan', reportGroup: 'Kekhasan', badgeClass: 'badge-danger', order: 4 })
  });
  function normalizeSubjectCategory(rawCategory = '') {
    const clean = String(rawCategory || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (clean === 'agama') return 'agama';
    if (clean === 'lokal' || clean === 'muatan_lokal' || clean === 'mulok') return 'lokal';
    if (clean === 'kekhasan') return 'kekhasan';
    return 'standar';
  }
  function getSubjectCategoryMeta(rawCategory = '') {
    return SUBJECT_CATEGORIES[normalizeSubjectCategory(rawCategory)] || SUBJECT_CATEGORIES.standar;
  }
  function normalizeSubjectCode(rawCode = '') {
    return String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  }
  function resolveSubjectCode(subjectOrName = '') {
    if (subjectOrName && typeof subjectOrName === 'object') {
      const explicitCode = normalizeSubjectCode(subjectOrName.code);
      if (explicitCode) return explicitCode;
    }
    const rawName = (subjectOrName && typeof subjectOrName === 'object') ? (subjectOrName.name || subjectOrName.id || '') : String(subjectOrName || '');
    const clean = String(rawName || '').trim();
    if (!clean) return 'MPL';
    const parenMatch = clean.match(/\(([A-Za-z0-9]{2,6})\)/);
    if (parenMatch && parenMatch[1] === parenMatch[1].toUpperCase()) {
      return normalizeSubjectCode(parenMatch[1]);
    }
    const stopWords = new Set(['dan', 'atau', 'di', 'ke', 'dari', 'pada', 'the', 'of', 'for', 'and', 'with']);
    const words = clean.replace(/[()\/&'’.,-]+/g, ' ').trim().split(/\s+/).filter(Boolean).filter((w) => !stopWords.has(w.toLowerCase()));
    if (!words.length) return normalizeSubjectCode(clean).slice(0, 5) || 'MPL';
    if (words.length === 1) return normalizeSubjectCode(words[0]).slice(0, 5) || 'MPL';
    if (words.length === 2) {
      const c1 = normalizeSubjectCode(words[0]).slice(0, 2);
      const c2 = normalizeSubjectCode(words[1]).slice(0, 3);
      return (c1 + c2).slice(0, 5);
    }
    return words.map((w) => normalizeSubjectCode(w)[0] || '').join('').slice(0, 5) || 'MPL';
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
  const DEFAULT_PAYROLL_RATES = Object.freeze({
    transportPerDay: 13000,
    onTimePerDay: 4000,
    healthAllowance: 50000,
    spouseAllowance: 50000,
    childAllowance: 50000,
    uigPercent: 1,
    overloadPerHour: 25000,
    ekskulCoachRate: 75000,
    ekskulCompanionRate: 50000,
    ekskulTahfidzRate: 35000,
    ekskulTahfidzCampLeaderRate: 75000,
    ekskulTahfidzCampStaffRate: 50000,
    ekskulTransportRate: 10000
  });
  const DEFAULT_PAYROLL_GRADE_PRESETS = Object.freeze([
    { id: 'gtk_iiid_1', group: 'gtk', grade: 'III/d', label: 'III/d Utama', defaultFunctionalSalary: 1600000, defaultMaxLoad: 15 },
    { id: 'gtk_iiid_2', group: 'gtk', grade: 'III/d', label: 'III/d Madya', defaultFunctionalSalary: 1500000, defaultMaxLoad: 15 },
    { id: 'gtk_iiic_1', group: 'gtk', grade: 'III/c', label: 'III/c Utama', defaultFunctionalSalary: 1500000, defaultMaxLoad: 18 },
    { id: 'gtk_iiic_2', group: 'gtk', grade: 'III/c', label: 'III/c Madya', defaultFunctionalSalary: 1400000, defaultMaxLoad: 18 },
    { id: 'gtk_iiib', group: 'gtk', grade: 'III/b', label: 'III/b', defaultFunctionalSalary: 1400000, defaultMaxLoad: 18 },
    { id: 'gtk_iiia', group: 'gtk', grade: 'III/a', label: 'III/a', defaultFunctionalSalary: 1300000, defaultMaxLoad: 20 },
    { id: 'gtk_kontrak_12', group: 'gtk', grade: 'Kontrak +', label: 'Kontrak + A', defaultFunctionalSalary: 1200000, defaultMaxLoad: 20 },
    { id: 'gtk_kontrak_11', group: 'gtk', grade: 'Kontrak +', label: 'Kontrak + B', defaultFunctionalSalary: 1100000, defaultMaxLoad: 0 },
    { id: 'gtk_kontrak_10', group: 'gtk', grade: 'Kontrak +', label: 'Kontrak + C', defaultFunctionalSalary: 1000000, defaultMaxLoad: 20 },
    { id: 'ummi_iiic', group: 'ummi', grade: 'III C', label: 'Ummi III C', defaultFunctionalSalary: 1000000, defaultMaxLoad: 0 },
    { id: 'ummi_iiib', group: 'ummi', grade: 'III B', label: 'Ummi III B', defaultFunctionalSalary: 900000, defaultMaxLoad: 0 },
    { id: 'ummi_iiia', group: 'ummi', grade: 'III A', label: 'Ummi III A (Magang)', defaultFunctionalSalary: 500000, defaultMaxLoad: 0 }
  ]);
  const DEFAULT_PAYROLL_STRUCTURAL_PRESETS = Object.freeze([
    { id: 'str_ks', label: 'Kepala Sekolah', defaultStructuralSalary: 2200000, defaultMaxLoad: 15 },
    { id: 'str_waka_17', label: 'Waka Bidang', defaultStructuralSalary: 1700000, defaultMaxLoad: 15 },
    { id: 'str_waka_15', label: 'Waka Kesiswaan', defaultStructuralSalary: 1500000, defaultMaxLoad: 15 },
    { id: 'str_staf_walas', label: 'Staf + Wali Kelas', defaultStructuralSalary: 700000, defaultMaxLoad: 18 },
    { id: 'str_staf', label: 'Staf Bidang / Kaur Medsos', defaultStructuralSalary: 550000, defaultMaxLoad: 18 },
    { id: 'str_kaur', label: 'Kepala Urusan (Kaur)', defaultStructuralSalary: 450000, defaultMaxLoad: 18 },
    { id: 'str_walas', label: 'Wali Kelas', defaultStructuralSalary: 400000, defaultMaxLoad: 20 },
    { id: 'str_guru_tendik', label: 'Guru Mapel / Pendukung', defaultStructuralSalary: 250000, defaultMaxLoad: 20 },
    { id: 'str_none', label: 'Non-Struktural', defaultStructuralSalary: 0, defaultMaxLoad: 0 }
  ]);
  const DEFAULT_PAYROLL_BKU_ACCOUNT = Object.freeze({
    category: 'Gaji & Honorarium GTK',
    accountCode: '5-1010',
    accountName: 'Beban Gaji, Tunjangan & Honorarium',
    method: 'Transfer Bank'
  });
  const DEFAULT_PAYROLL_CONFIG = Object.freeze({
    rates: DEFAULT_PAYROLL_RATES,
    gradePresets: DEFAULT_PAYROLL_GRADE_PRESETS,
    structuralPresets: DEFAULT_PAYROLL_STRUCTURAL_PRESETS,
    bkuAccount: DEFAULT_PAYROLL_BKU_ACCOUNT
  });
  function normalizePayrollConfig(raw = {}) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const rawRates = src.rates && typeof src.rates === 'object' ? src.rates : {};
    const rates = {};
    Object.keys(DEFAULT_PAYROLL_RATES).forEach((k) => {
      const n = Number(rawRates[k]);
      rates[k] = Number.isFinite(n) && n >= 0 ? n : DEFAULT_PAYROLL_RATES[k];
    });
    const gradePresets = Array.isArray(src.gradePresets) && src.gradePresets.length
      ? src.gradePresets.map((item, idx) => ({
          id: String(item.id || `grade_${idx}`),
          group: item.group === 'ummi' ? 'ummi' : 'gtk',
          grade: String(item.grade || '').trim(),
          label: String(item.label || item.grade || '').trim(),
          defaultFunctionalSalary: Math.max(0, Number(item.defaultFunctionalSalary || 0)),
          defaultMaxLoad: Math.max(0, Number(item.defaultMaxLoad || 0))
        }))
      : DEFAULT_PAYROLL_GRADE_PRESETS.map((x) => ({ ...x }));
    const structuralPresets = Array.isArray(src.structuralPresets) && src.structuralPresets.length
      ? src.structuralPresets.map((item, idx) => ({
          id: String(item.id || `str_${idx}`),
          label: String(item.label || '').trim(),
          defaultStructuralSalary: Math.max(0, Number(item.defaultStructuralSalary || 0)),
          defaultMaxLoad: Math.max(0, Number(item.defaultMaxLoad || 0))
        }))
      : DEFAULT_PAYROLL_STRUCTURAL_PRESETS.map((x) => ({ ...x }));
    const bkuSrc = src.bkuAccount && typeof src.bkuAccount === 'object' ? src.bkuAccount : {};
    const bkuAccount = {
      category: String(bkuSrc.category || DEFAULT_PAYROLL_BKU_ACCOUNT.category).trim(),
      accountCode: String(bkuSrc.accountCode || DEFAULT_PAYROLL_BKU_ACCOUNT.accountCode).trim(),
      accountName: String(bkuSrc.accountName || DEFAULT_PAYROLL_BKU_ACCOUNT.accountName).trim(),
      method: String(bkuSrc.method || DEFAULT_PAYROLL_BKU_ACCOUNT.method).trim()
    };
    return { rates, gradePresets, structuralPresets, bkuAccount };
  }
  function resolveEmployeeSalaryGroup(profile = {}, employee = {}, user = null) {
    if (profile && (profile.salaryGroup === 'gtk' || profile.salaryGroup === 'ummi' || profile.salaryGroup === 'ekskul')) {
      return profile.salaryGroup;
    }
    const role = String(user?.role || employee?.role || '').trim();
    const assigns = Array.isArray(user?.assignments) ? user.assignments : [];
    const pos = String(employee?.position || user?.jabatan || '').toLowerCase();
    const amanah = String(employee?.structuralAmanah || '').toLowerCase();
    const hasNonUmmiRole = assigns.some((a) => a.startsWith('WAKA_') || a.startsWith('STAF_') || a.startsWith('GURU_KELAS_') || a.startsWith('GURU_MAPEL_') || a === 'TIM_B_INGGRIS');
    if (role === 'guruUmmi' || (!hasNonUmmiRole && (pos.includes('ummi') || amanah.includes('btq')))) return 'ummi';
    if (role === 'guruEkskul' || pos.includes('ekstrakurikuler') || amanah.includes('ekstrakurikuler')) return 'ekskul';
    return 'gtk';
  }
  function calculatePayrollRow(params = {}) {
    const profile = params.profile && typeof params.profile === 'object' ? params.profile : {};
    const employee = params.employee && typeof params.employee === 'object' ? params.employee : {};
    const user = params.user && typeof params.user === 'object' ? params.user : null;
    const cfg = normalizePayrollConfig(params.config || {});
    const rates = cfg.rates;
    const att = params.attendanceSummary && typeof params.attendanceSummary === 'object' ? params.attendanceSummary : {};
    const mi = params.monthlyInput && typeof params.monthlyInput === 'object' ? params.monthlyInput : {};
    const eks = params.ekstraSummary && typeof params.ekstraSummary === 'object' ? params.ekstraSummary : {};
    const salaryGroup = resolveEmployeeSalaryGroup(profile, employee, user);
    const isEkskulOnly = salaryGroup === 'ekskul';
    const golongan = String(profile.golongan || employee.golongan || '').trim();
    const structuralRoleLabel = String(profile.structuralRoleLabel || employee.structuralAmanah || employee.position || user?.jabatan || '').trim();
    const functionalSalary = Math.max(0, Number(mi.functionalSalary !== undefined && mi.functionalSalary !== '' ? mi.functionalSalary : (profile.functionalSalary ?? 0)));
    const structuralSalary = Math.max(0, Number(mi.structuralSalary !== undefined && mi.structuralSalary !== '' ? mi.structuralSalary : (profile.structuralSalary ?? 0)));
    const maxTeachingLoad = Math.max(0, Number(mi.maxTeachingLoad !== undefined && mi.maxTeachingLoad !== '' ? mi.maxTeachingLoad : (profile.maxTeachingLoad || 0)));
    const actualTeachingLoad = Math.max(0, Number(mi.actualTeachingLoad !== undefined && mi.actualTeachingLoad !== '' ? mi.actualTeachingLoad : (profile.actualTeachingLoad || 0)));
    const excessHours = (maxTeachingLoad > 0 && actualTeachingLoad > maxTeachingLoad) ? (actualTeachingLoad - maxTeachingLoad) : 0;
    const overloadRate = Number(profile.overloadRateOverride) > 0 ? Number(profile.overloadRateOverride) : rates.overloadPerHour;
    const overloadSalary = excessHours * overloadRate;
    const healthEligible = isEkskulOnly ? Boolean(profile.healthEligible === true) : (profile.healthEligible !== false);
    const healthAllowance = healthEligible ? Math.max(0, Number(mi.healthAllowance !== undefined && mi.healthAllowance !== '' ? mi.healthAllowance : rates.healthAllowance)) : 0;
    const spouseCount = Math.max(0, Number(profile.spouseCount || 0));
    const childCount = Math.max(0, Number(profile.childCount || 0));
    const spouseAllowance = spouseCount * rates.spouseAllowance;
    const childAllowance = childCount * rates.childAllowance;
    const familyAllowance = mi.familyAllowance !== undefined && mi.familyAllowance !== '' ? Math.max(0, Number(mi.familyAllowance)) : (spouseAllowance + childAllowance);
    const autoPresentDays = Math.max(0, Number(att.totalHadir ?? att.totalPresent ?? 0));
    const autoOnTimeDays = Math.max(0, Number(att.onTime ?? att.onTimeCount ?? 0));
    const hasPresentOverride = mi.presentDays !== undefined && mi.presentDays !== '' && mi.presentDays !== null;
    const hasOnTimeOverride = mi.onTimeDays !== undefined && mi.onTimeDays !== '' && mi.onTimeDays !== null;
    const presentDays = Math.max(0, hasPresentOverride ? Number(mi.presentDays) : autoPresentDays);
    const onTimeDays = Math.max(0, hasOnTimeOverride ? Number(mi.onTimeDays) : autoOnTimeDays);
    const transportEligible = isEkskulOnly ? Boolean(profile.transportEligible === true) : (profile.transportEligible !== false);
    const onTimeEligible = isEkskulOnly ? Boolean(profile.onTimeEligible === true) : (profile.onTimeEligible !== false);
    const transportRate = Number(profile.transportRateOverride) > 0 ? Number(profile.transportRateOverride) : rates.transportPerDay;
    const onTimeRate = Number(profile.onTimeRateOverride) > 0 ? Number(profile.onTimeRateOverride) : rates.onTimePerDay;
    const transportTotal = transportEligible ? presentDays * transportRate : 0;
    const onTimeTotal = onTimeEligible ? onTimeDays * onTimeRate : 0;
    const grossBase = functionalSalary + structuralSalary + overloadSalary + healthAllowance + familyAllowance + transportTotal + onTimeTotal;
    const uigEligible = isEkskulOnly ? Boolean(profile.uigEligible === true) : (profile.uigEligible !== false);
    const hasUigRateOverride = profile.uigRateOverride !== undefined && profile.uigRateOverride !== '' && profile.uigRateOverride !== null;
    const uigPercent = uigEligible ? Math.max(0, hasUigRateOverride ? Number(profile.uigRateOverride) : rates.uigPercent) : 0;
    const uigDeduction = uigEligible ? Math.round(functionalSalary * (uigPercent / 100)) : 0;
    const bpjsDeduction = Math.max(0, Number(mi.bpjsDeduction !== undefined && mi.bpjsDeduction !== '' && mi.bpjsDeduction !== null ? mi.bpjsDeduction : (profile.bpjsDeduction || 0)));
    const installmentDeduction = Math.max(0, Number(mi.installmentDeduction !== undefined && mi.installmentDeduction !== '' && mi.installmentDeduction !== null ? mi.installmentDeduction : (profile.defaultInstallment || 0)));
    const otherDeduction = Math.max(0, Number(mi.otherDeduction || 0));
    const totalDeductions = uigDeduction + bpjsDeduction + installmentDeduction + otherDeduction;
    const baseNetSalary = grossBase - totalDeductions;
    const hasEkstraOverride = mi.ekstraHonor !== undefined && mi.ekstraHonor !== '' && mi.ekstraHonor !== null;
    const hasTahfidzOverride = mi.tahfidzHonor !== undefined && mi.tahfidzHonor !== '' && mi.tahfidzHonor !== null;
    const ekstraHonor = Math.max(0, Number(hasEkstraOverride ? mi.ekstraHonor : (eks.ekstraTotal || 0)));
    const tahfidzHonor = Math.max(0, Number(hasTahfidzOverride ? mi.tahfidzHonor : (eks.tahfidzTotal || 0)));
    const netSalary = baseNetSalary + ekstraHonor + tahfidzHonor;
    return {
      salaryGroup,
      golongan,
      structuralRoleLabel,
      functionalSalary,
      structuralSalary,
      maxTeachingLoad,
      actualTeachingLoad,
      excessHours,
      overloadRate,
      overloadSalary,
      healthAllowance,
      spouseCount,
      childCount,
      spouseAllowance,
      childAllowance,
      familyAllowance,
      autoPresentDays,
      autoOnTimeDays,
      presentDays,
      onTimeDays,
      transportRate,
      onTimeRate,
      transportTotal,
      onTimeTotal,
      grossBase,
      uigEligible,
      uigPercent,
      uigDeduction,
      bpjsDeduction,
      installmentDeduction,
      otherDeduction,
      totalDeductions,
      baseNetSalary,
      ekstraHonor,
      tahfidzHonor,
      grossSalary: grossBase + ekstraHonor + tahfidzHonor,
      netSalary,
      basicSalary: functionalSalary,
      functionalAllowance: structuralSalary + healthAllowance + familyAllowance,
      teachingAllowance: overloadSalary + transportTotal + onTimeTotal + ekstraHonor + tahfidzHonor,
      deductions: totalDeductions
    };
  }
  function calculateEkstraAssignmentLine(params = {}) {
    const assign = params.assignment && typeof params.assignment === 'object' ? params.assignment : {};
    const cfg = normalizePayrollConfig(params.config || {});
    const rates = cfg.rates;
    const roleType = String(assign.roleType || 'pembina');
    let defaultRate = rates.ekskulCoachRate;
    if (roleType === 'pendamping') defaultRate = rates.ekskulCompanionRate;
    else if (roleType === 'tahfidz') defaultRate = rates.ekskulTahfidzRate;
    else if (roleType === 'tahfidz_camp_leader') defaultRate = rates.ekskulTahfidzCampLeaderRate;
    else if (roleType === 'tahfidz_camp_staff') defaultRate = rates.ekskulTahfidzCampStaffRate;
    const ratePerSession = Number(assign.ratePerSession) > 0 ? Number(assign.ratePerSession) : defaultRate;
    const sessions = Math.max(0, Number(params.sessions !== undefined ? params.sessions : (assign.defaultSessions || 0)));
    const honorTotal = sessions * ratePerSession;
    const transportEligible = Boolean(assign.transportEligible);
    const transportDays = transportEligible ? Math.max(0, Number(params.transportDays !== undefined ? params.transportDays : sessions)) : 0;
    const transportRate = Number(assign.transportRateOverride) > 0 ? Number(assign.transportRateOverride) : rates.ekskulTransportRate;
    const transportTotal = transportEligible ? transportDays * transportRate : 0;
    const substituteHonor = Math.max(0, Number(params.substituteHonor || 0));
    const totalAmount = honorTotal + transportTotal + substituteHonor;
    return {
      roleType,
      sessions,
      ratePerSession,
      honorTotal,
      transportEligible,
      transportDays,
      transportRate,
      transportTotal,
      substituteHonor,
      totalAmount
    };
  }
  function getUmmiMappingIndex(ummiClasses = {}, allStudents = {}, formalClasses = {}) {
    const classMap = {};
    Object.entries(formalClasses || {}).forEach(([cid, c]) => {
      if (c && typeof c === 'object') classMap[cid] = { id: cid, ...c };
    });
    const studentRombelMap = {};
    Object.entries(ummiClasses || {}).forEach(([rid, r]) => {
      if (!r || typeof r !== 'object') return;
      const rombelObj = { id: rid, ...r };
      Object.keys(r.students || {}).forEach((sid) => {
        if (r.students[sid] && !studentRombelMap[sid]) {
          studentRombelMap[sid] = rombelObj;
        }
      });
    });
    const activeStudents = Object.entries(allStudents || {})
      .map(([sid, st]) => (st && typeof st === 'object' ? { id: sid, ...st } : null))
      .filter((s) => s && isActiveStudent(s))
      .sort((a, b) => {
        const ca = classMap[a.classId];
        const cb = classMap[b.classId];
        const ga = Number(ca?.grade || parseInt(ca?.name || '', 10) || 99);
        const gb = Number(cb?.grade || parseInt(cb?.name || '', 10) || 99);
        if (ga !== gb) return ga - gb;
        const cna = String(ca?.name || a.classId || '');
        const cnb = String(cb?.name || b.classId || '');
        if (cna !== cnb) return cna.localeCompare(cnb, 'id');
        return String(a.name || '').localeCompare(String(b.name || ''), 'id');
      });
    const mappedStudents = [];
    const unmappedStudents = [];
    activeStudents.forEach((s) => {
      if (studentRombelMap[s.id]) mappedStudents.push(s);
      else unmappedStudents.push(s);
    });
    return {
      activeStudents,
      mappedStudents,
      unmappedStudents,
      studentRombelMap,
      classMap
    };
  }
  return Object.freeze({
    GTK_ROLES,
    DAPODIK_OPTIONS,
    GTK_SELF_EDITABLE_FIELDS,
    STUDENT_DAPODIK_FIELDS,
    normalizeDapodikEducation,
    normalizeDapodikOccupation,
    normalizeDapodikIncome,
    normalizeDapodikResidence,
    normalizeDapodikTransport,
    normalizeDapodikSpecialNeeds,
    buildStudentDapodikExportRows,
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
    buildGtkPublicRecord,
    DEFAULT_PAYROLL_RATES,
    DEFAULT_PAYROLL_GRADE_PRESETS,
    DEFAULT_PAYROLL_STRUCTURAL_PRESETS,
    DEFAULT_PAYROLL_BKU_ACCOUNT,
    DEFAULT_PAYROLL_CONFIG,
    normalizePayrollConfig,
    resolveEmployeeSalaryGroup,
    calculatePayrollRow,
    calculateEkstraAssignmentLine,
    getUmmiMappingIndex
  });
});