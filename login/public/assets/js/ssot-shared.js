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
  function getStudentDefaultPassword(birthDate = '') {
    return formatStudentBirthDatePassword(birthDate);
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
    const acronyms = new Set(['TK', 'KB', 'RA', 'BA', 'TPA', 'SPS', 'PG', 'PAUD', 'PAUDIT', 'KBIT', 'TKIT', 'SDIT', 'SD', 'SDN', 'SDS', 'SDM', 'MI', 'MTS', 'SMP', 'IT', 'ABA', 'GFC', 'DWP', 'PGRI', 'NU', 'YPM', 'PP', 'BRI', 'BNI', 'BCA', 'BSI', 'BTN', 'BPD', 'BPR', 'PT', 'CV', 'UD', 'TBK', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']);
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
  function formatTitleCase(raw = '') {
    const clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!clean || clean === '-') return '';
    const acronyms = new Set(['TK', 'KB', 'RA', 'BA', 'PAUD', 'SD', 'SDN', 'MI', 'PAI', 'BTQ', 'UMMI', 'TIK', 'STEM', 'PJOK', 'PKN', 'PPKN', 'IPA', 'IPS', 'IT', 'STS', 'SAS', 'SAT', 'KBM', 'P5', 'HW', 'LCD', 'LED', 'AC', 'PC', 'TV', 'HDMI', 'UPS', 'USB', 'LAN', 'WIFI', 'AP', 'PR', 'SK', 'BKU', 'BOS', 'RKAS', 'MUSADA', 'PIC', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']);
    const smallWords = new Set(['dan', 'di', 'ke', 'dari', 'yang', 'untuk', 'atau', 'pada', 'dalam', 'dengan']);
    return clean.split(' ').map((token, idx) => {
      if (token.includes('-') && !/^-+$/.test(token)) {
        return token.split('-').map((seg) => {
          const upSeg = seg.replace(/\./g, '').toUpperCase();
          if (acronyms.has(upSeg)) return seg.toUpperCase();
          if (/^\d+[a-zA-Z]+$|^[a-zA-Z]+\d+[a-zA-Z0-9]*$/.test(seg)) return seg.toUpperCase();
          const low = seg.toLowerCase();
          return low.charAt(0).toUpperCase() + low.slice(1);
        }).join('-');
      }
      if (/^\d+[a-zA-Z]+$|^[a-zA-Z]+\d+[a-zA-Z0-9]*$/.test(token)) return token.toUpperCase();
      const up = token.replace(/\.+$/, '').toUpperCase();
      if (acronyms.has(up)) return token.endsWith('.') ? `${up}.` : up;
      const low = token.toLowerCase();
      if (idx > 0 && smallWords.has(low)) return low;
      return low.charAt(0).toUpperCase() + low.slice(1);
    }).join(' ');
  }
  function formatSentenceCase(raw = '') {
    const src = String(raw || '').trim();
    if (!src) return '';
    const sentenceAcronyms = new Set(['SD', 'TK', 'KB', 'PAUD', 'MI', 'PAI', 'BTQ', 'UMMI', 'STS', 'SAS', 'SAT', 'KBM', 'TP', 'P5', 'KKM', 'RPP', 'GTK', 'KTP', 'KK', 'NIK', 'NIS', 'NISN', 'NBM', 'NUPTK', 'SK', 'SPMB', 'PPDB', 'BPJS', 'UIG', 'SOP', 'WA', 'HP', 'BKU', 'RKAS', 'MUSADA', 'I', 'II', 'III', 'IV', 'V']);
    return src.split(/\r?\n/).map((line) => {
      let cleanLine = line.replace(/[ \t]+/g, ' ').trim();
      if (!cleanLine) return '';
      const lettersOnly = cleanLine.replace(/[^A-Za-z]/g, '');
      const hasLower = /[a-z]/.test(lettersOnly);
      if (!hasLower && lettersOnly.length >= 6) {
        cleanLine = cleanLine.toLowerCase().replace(/\b([a-z0-9]+)\b/g, (w) => {
          const up = w.toUpperCase();
          return sentenceAcronyms.has(up) ? up : w;
        });
      }
      cleanLine = cleanLine.replace(/(^|[.!?]\s+)([a-z])/g, (_, prefix, ch) => prefix + ch.toUpperCase());
      return cleanLine;
    }).join('\n');
  }
  const INPUT_CASING_RULES = Object.freeze({
    ignore: Object.freeze([
      'email', 'login-email', 'profile-account-email', 'password', 'profile-account-password', 'usr-password',
      'search', 'statusCheckInput', 'nik', 'nbm', 'nuptk', 'nis', 'nisn', 'noKk', 'st-nik', 'st-nokk', 'gtk-nik', 'gtk-nbm', 'gtk-nuptk',
      'fatherNik', 'st-father-nik', 'motherNik', 'st-mother-nik', 'guardianNik', 'st-guardian-nik',
      'phone', 'st-phone', 'gtk-phone', 'wa_orangtua', 'telepon_orangtua', 'landlinePhone', 'st-landline', 'ext-phone',
      'postalCode', 'rt', 'rw', 'latitude', 'st-lat', 'longitude', 'st-lng', 'bankAccount', 'st-bank-account', 'ext-acc', 'prof-bankAccount',
      'golongan', 'prof-golongan', 'char-short-desc', 'batch-eks-short-desc', 'set-year', 'academicYear', 'fiscalYear', 'period',
      'set-school-accr', 'verse', 'lbl-tahfidz-verse', 'graduationYear', 'gtk-gradyear', 'p5-year', 'set-geo-acc'
    ]),
    upper: Object.freeze([
      'code', 'sub-code', 'shortName', 'set-school-short', 'set-school-name', 'reportCoverMinistry', 'set-cover-ministry',
      'docNo', 'refNo', 'fin-ledger-ref', 'pay-bill-ref', 'reportNo', 'certificateNo',
      'noAkta', 'st-noakta', 'skhun', 'st-skhun', 'unExamNo', 'st-un-no', 'ijazahTkNumber', 'st-ijazah-no',
      'kpsNumber', 'st-kps-no', 'kipNumber', 'st-kip', 'kksNumber', 'st-kks-no', 'dapodikId',
      'set-school-npsn', 'set-school-nss', 'npsn', 'nss'
    ]),
    lower: Object.freeze([
      'email_orangtua', 'emailOrangtua', 'st-parent-email', 'gtk-contact-email', 'usr-email', 'set-school-email', 'website', 'set-school-website'
    ]),
    person: Object.freeze([
      'st-name', 'gtk-name', 'usr-name', 'stu-name', 'nama_lengkap', 'nama_siswa', 'nama_ibu', 'nama_ayah',
      'fatherName', 'st-father-name', 'motherName', 'st-mother-name', 'guardianName', 'st-guardian-name',
      'kipName', 'st-kip-name', 'bankAccountHolder', 'st-bank-holder',
      'pic', 'picName', 'borrower', 'technician', 'inspector', 'ext-name', 'asg-person', 'eks-add-person', 'acc-examiner'
    ]),
    address: Object.freeze([
      'ktpAddress', 'address', 'street', 'set-school-street', 'alamat_lengkap', 'alamat'
    ]),
    place: Object.freeze([
      'birthPlace', 'st-birthplace', 'gtk-birthplace', 'tempat_lahir', 'nationality', 'st-nationality',
      'hamlet', 'village', 'district', 'regency', 'province',
      'set-cover-city', 'set-school-village', 'set-school-district', 'set-school-regency', 'set-school-province'
    ]),
    school_org: Object.freeze([
      'originSchool', 'st-origin-school', 'sekolah_asal', 'asal_tk', 'destinationSchool',
      'invitingInstitution', 'organizer', 'partner', 'bankName', 'st-bank-name', 'ext-bank', 'prof-bankName'
    ]),
    education: Object.freeze([
      'education', 'gtk-education'
    ]),
    title: Object.freeze([
      'cls-name', 'sub-name', 'char-name', 'eks-name', 'p5-title', 'self-ummi-cls-name', 'self-ummi-room',
      'ov-title', 'fb-inp-title', 'asg-activityName', 'eks-add-activity', 'ext-specialty', 'eks-schedule',
      'fin-ledger-desc', 'bku-desc', 'title', 'subject', 'topic', 'location', 'room', 'area', 'item',
      'component', 'talentType', 'eventTheme', 'surah', 'category', 'position', 'structuralAmanah', 'currentActivity'
    ]),
    sentence: Object.freeze([
      'reason', 'description', 'notes', 'note', 'material', 'tasks', 'observation', 'findings', 'followUp',
      'target', 'humasFeedback', 'reviewerFeedback', 'catatan', 'teachingDuty', 'response', 'action', 'purpose', 'achievements',
      'fb-inp-desc', 'attendance-late-reason-input', 'attendance-proof-note', 'corr-reason',
      'req-notes', 'res-notes', 'res-tasmi-notes', 'eval-tasmi-notes', 'prog-notes', 'self-ummi-desc', 'p5-desc', 'p5-narrative', 'input-att-note', 'add-decision'
    ])
  });
  function resolveFieldCasingMode(elOrKey, context = {}) {
    const isObj = elOrKey && typeof elOrKey === 'object';
    const el = isObj ? elOrKey : null;
    if (el) {
      if (el.readOnly || el.disabled) return 'none';
      if (el.dataset && el.dataset.autocase) return el.dataset.autocase;
      if (el.dataset && el.dataset.noAutocase !== undefined) return 'none';
      const tag = String(el.tagName || '').toLowerCase();
      if (tag !== 'input' && tag !== 'textarea') return 'none';
      const type = String(el.type || 'text').toLowerCase();
      if (['hidden', 'password', 'search', 'url', 'date', 'month', 'time', 'week', 'number', 'file', 'checkbox', 'radio', 'range', 'color'].includes(type)) return 'none';
      const placeholder = String(el.placeholder || '').toLowerCase();
      if (placeholder.startsWith('cari ') || el.classList?.contains('addr-combo-input')) return 'none';
    }
    const rawKey = isObj ? String(el.id || el.name || '') : String(elOrKey || '');
    const id = isObj ? String(el.id || '') : '';
    const nameAttr = isObj ? String(el.name || '') : '';
    const strippedKey = rawKey.replace(/^mk-field-/, '');
    const candidates = [id, nameAttr, strippedKey, rawKey].filter(Boolean);
    if (candidates.some((c) => INPUT_CASING_RULES.ignore.includes(c) || c.startsWith('search-') || c.endsWith('-search'))) {
      return 'none';
    }
    if (id.endsWith('-street')) return 'address';
    if (id.endsWith('-hamlet')) return 'place';
    const modes = ['upper', 'lower', 'person', 'address', 'place', 'school_org', 'education', 'title', 'sentence'];
    for (const mode of modes) {
      const list = INPUT_CASING_RULES[mode] || [];
      if (candidates.some((c) => list.includes(c))) return mode;
    }
    if (candidates.includes('name')) {
      const hash = String(context.hash || (typeof location !== 'undefined' ? location.hash : '')).toLowerCase();
      if (hash.includes('/facilities') || hash.includes('/subjects') || hash.includes('/characters') || hash.includes('/extracurriculars') || hash.includes('/classes')) {
        return 'title';
      }
      return 'person';
    }
    if (el) {
      if (String(el.type || '').toLowerCase() === 'email') return 'lower';
      if (String(el.tagName || '').toLowerCase() === 'textarea') return 'sentence';
    }
    return 'none';
  }
  function normalizeFieldValueByMode(mode = 'none', rawVal = '') {
    const val = String(rawVal === undefined || rawVal === null ? '' : rawVal);
    if (!val || mode === 'none') return val;
    if (mode !== 'lower' && /^(https?:\/\/|www\.)/i.test(val.trim())) return val.trim();
    if (mode === 'upper') return val.replace(/\s+/g, ' ').trim().toUpperCase();
    if (mode === 'lower') return val.trim().toLowerCase();
    if (mode === 'person') return formatPersonTitleCase(val);
    if (mode === 'address') return normalizeGtkAddress(val);
    if (mode === 'place') return normalizePlaceName(val);
    if (mode === 'school_org') return formatSchoolName(val);
    if (mode === 'education') return normalizeGtkEducation(val);
    if (mode === 'title') return formatTitleCase(val);
    if (mode === 'sentence') return formatSentenceCase(val);
    return val;
  }
  const INPUT_NUMERIC_RULES = Object.freeze([
    Object.freeze({ keys: ['nik', 'st-nik', 'gtk-nik', 'noKk', 'st-nokk', 'fatherNik', 'st-father-nik', 'motherNik', 'st-mother-nik', 'guardianNik', 'st-guardian-nik'], label: 'NIK / No. KK', kind: 'digits', exact: 16, max: 16 }),
    Object.freeze({ keys: ['nuptk', 'gtk-nuptk'], label: 'NUPTK', kind: 'digits', exact: 16, max: 16 }),
    Object.freeze({ keys: ['nisn', 'stu-nisn'], label: 'NISN', kind: 'digits', exact: 10, max: 10 }),
    Object.freeze({ keys: ['postalCode', 'set-school-postal'], label: 'Kode Pos', kind: 'digits', exact: 5, max: 5 }),
    Object.freeze({ keys: ['npsn', 'set-school-npsn'], label: 'NPSN', kind: 'digits', exact: 8, max: 8 }),
    Object.freeze({ keys: ['nss', 'set-school-nss'], label: 'NSS', kind: 'digits', exact: 12, max: 12 }),
    Object.freeze({ keys: ['fatherBirthYear', 'st-father-year', 'motherBirthYear', 'st-mother-year', 'guardianBirthYear', 'st-guardian-year', 'graduationYear', 'gtk-gradyear'], label: 'Tahun (4 Digit)', kind: 'digits', exact: 4, max: 4 }),
    Object.freeze({ keys: ['nbm', 'gtk-nbm'], label: 'NBM', kind: 'digits', min: 5, max: 16 }),
    Object.freeze({ keys: ['nis', 'stu-nis', 'mk-spmb-nis'], label: 'NIS', kind: 'digits', min: 3, max: 10 }),
    Object.freeze({ keys: ['rt', 'rw'], label: 'RT / RW', kind: 'digits', max: 3 }),
    Object.freeze({ keys: ['phone', 'st-phone', 'gtk-phone', 'wa_orangtua', 'telepon_orangtua', 'landlinePhone', 'st-landline', 'ext-phone'], label: 'Nomor Telepon / WA', kind: 'phone', min: 7, max: 15 }),
    Object.freeze({ keys: ['bankAccount', 'st-bank-account', 'ext-acc', 'prof-bankAccount'], label: 'Nomor Rekening Bank', kind: 'digits', min: 6, max: 25 }),
    Object.freeze({ keys: ['latitude', 'st-lat', 'longitude', 'st-lng'], label: 'Koordinat', kind: 'decimal', signed: true, max: 20 }),
    Object.freeze({ keys: ['distanceKm', 'st-distance'], label: 'Jarak', kind: 'decimal', signed: false, max: 8 })
  ]);
  function resolveNumericFieldRule(elOrKey) {
    const isObj = elOrKey && typeof elOrKey === 'object';
    const el = isObj ? elOrKey : null;
    if (el && (el.readOnly || el.disabled)) return null;
    if (el && el.dataset && el.dataset.numeric) {
      const nKind = el.dataset.numeric;
      return {
        label: el.dataset.numericLabel || 'Kolom ini',
        kind: nKind === 'decimal' ? 'decimal' : (nKind === 'phone' ? 'phone' : 'digits'),
        signed: el.dataset.numericSigned === 'true',
        exact: el.dataset.exactLength ? Number(el.dataset.exactLength) : 0,
        min: el.dataset.minLength ? Number(el.dataset.minLength) : 0,
        max: el.dataset.maxLength ? Number(el.dataset.maxLength) : (el.maxLength > 0 ? el.maxLength : 0)
      };
    }
    const rawKey = isObj ? String(el.id || el.name || '') : String(elOrKey || '');
    const id = isObj ? String(el.id || '') : '';
    const nameAttr = isObj ? String(el.name || '') : '';
    const strippedKey = rawKey.replace(/^mk-field-/, '');
    const candidates = [id, nameAttr, strippedKey, rawKey].filter(Boolean);
    if (id.endsWith('-postal')) return INPUT_NUMERIC_RULES.find((r) => r.keys.includes('postalCode'));
    if (id.endsWith('-rt') || id.endsWith('-rw')) return INPUT_NUMERIC_RULES.find((r) => r.keys.includes('rt'));
    for (const rule of INPUT_NUMERIC_RULES) {
      if (candidates.some((c) => rule.keys.includes(c))) return rule;
    }
    return null;
  }
  function sanitizeNumericValue(rawVal = '', rule = null) {
    let val = String(rawVal === undefined || rawVal === null ? '' : rawVal);
    if (!rule) return val;
    if (rule.kind === 'digits') {
      val = val.replace(/\D/g, '');
      if (rule.max && val.length > rule.max) val = val.slice(0, rule.max);
      return val;
    }
    if (rule.kind === 'phone') {
      const trimmed = val.trim();
      const leadPlus = trimmed.startsWith('+') ? '+' : '';
      let digits = trimmed.replace(/\D/g, '');
      if (rule.max && digits.length > rule.max) digits = digits.slice(0, rule.max);
      return digits ? (leadPlus + digits) : '';
    }
    if (rule.kind === 'decimal') {
      val = val.replace(/,/g, '.').replace(/[^0-9.\-]/g, '');
      const neg = rule.signed && val.startsWith('-') ? '-' : '';
      val = val.replace(/-/g, '');
      const dotIdx = val.indexOf('.');
      if (dotIdx >= 0) {
        val = val.slice(0, dotIdx + 1) + val.slice(dotIdx + 1).replace(/\./g, '');
      }
      const res = neg + val;
      return rule.max && res.length > rule.max ? res.slice(0, rule.max) : res;
    }
    return val;
  }
  function validateNumericFieldValue(rawVal = '', rule = null, customLabel = '') {
    if (!rule) return '';
    const val = String(rawVal === undefined || rawVal === null ? '' : rawVal).trim();
    if (!val) return '';
    const label = customLabel || rule.label || 'Kolom ini';
    if (rule.kind === 'digits') {
      if (!/^\d+$/.test(val)) return `${label} hanya boleh berisi angka.`;
      if (rule.exact && val.length !== rule.exact) {
        return `${label} harus terdiri dari tepat ${rule.exact} angka (saat ini ${val.length} angka).`;
      }
      if (rule.min && val.length < rule.min) {
        return `${label} minimal terdiri dari ${rule.min} angka (saat ini ${val.length} angka).`;
      }
    } else if (rule.kind === 'phone') {
      const digits = val.replace(/\D/g, '');
      if (!/^\+?\d+$/.test(val) || !digits) return `${label} hanya boleh berisi angka.`;
      if (rule.min && digits.length < rule.min) {
        return `${label} minimal terdiri dari ${rule.min} angka (saat ini ${digits.length} angka).`;
      }
    } else if (rule.kind === 'decimal') {
      const rx = rule.signed ? /^-?\d+(?:\.\d+)?$/ : /^\d+(?:\.\d+)?$/;
      if (!rx.test(val)) return `${label} harus berupa angka desimal yang valid.`;
    }
    return '';
  }
  function validateNumericRecord(record = {}, labelsMap = {}) {
    if (!record || typeof record !== 'object') return;
    for (const [k, v] of Object.entries(record)) {
      if (v === undefined || v === null || String(v).trim() === '') continue;
      const rule = resolveNumericFieldRule(k);
      if (!rule) continue;
      const msg = validateNumericFieldValue(String(v), rule, labelsMap[k] || '');
      if (msg) {
        const err = new Error(msg);
        err.code = 'INVALID_NUMERIC_FIELD';
        err.field = k;
        throw err;
      }
    }
  }
  function installInputCasing(rootEl = null) {
    if (typeof document === 'undefined') return false;
    const root = rootEl || document;
    if (root.__musadaInputCasingInstalled) return false;
    root.__musadaInputCasingInstalled = true;
    const getFieldLabel = (el) => {
      if (el.id) {
        const lbl = root.querySelector(`label[for="${el.id}"]`);
        if (lbl && lbl.textContent) return lbl.textContent.replace(/\*/g, '').trim();
      }
      const grp = el.closest('.form-group, .profile-form-group');
      const grpLbl = grp ? grp.querySelector('label') : null;
      return grpLbl && grpLbl.textContent ? grpLbl.textContent.replace(/\*/g, '').trim() : '';
    };
    const applyNumeric = (el, checkLength = false) => {
      const rule = resolveNumericFieldRule(el);
      if (!rule) return true;
      if (rule.kind === 'digits' || rule.kind === 'phone' || rule.kind === 'decimal') {
        el.setAttribute('inputmode', rule.kind === 'decimal' ? 'decimal' : (rule.kind === 'phone' ? 'tel' : 'numeric'));
        if (rule.max && el.type !== 'number') el.maxLength = rule.max;
      }
      if (el.type !== 'number') {
        const selStart = typeof el.selectionStart === 'number' ? el.selectionStart : null;
        const cleanVal = sanitizeNumericValue(el.value, rule);
        if (cleanVal !== el.value) {
          const prevLen = el.value.length;
          el.value = cleanVal;
          if (selStart !== null && document.activeElement === el) {
            const delta = prevLen - cleanVal.length;
            const nextPos = Math.max(0, selStart - Math.max(0, delta));
            try { el.setSelectionRange(nextPos, nextPos); } catch (_) {}
          }
        }
      }
      if (checkLength) {
        const errMsg = validateNumericFieldValue(el.value, rule, getFieldLabel(el));
        el.setCustomValidity(errMsg);
        return !errMsg;
      }
      el.setCustomValidity('');
      return true;
    };
    const applyToElement = (el, validateLen = true) => {
      if (!el || typeof el.value !== 'string') return true;
      const numericOk = applyNumeric(el, validateLen);
      const mode = resolveFieldCasingMode(el);
      if (mode !== 'none') {
        const normalized = normalizeFieldValueByMode(mode, el.value);
        if (normalized !== el.value) {
          el.value = normalized;
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      return numericOk;
    };
    root.addEventListener('focusin', (ev) => {
      const target = ev.target;
      if (target && typeof target.matches === 'function' && target.matches('input')) {
        applyNumeric(target, false);
      }
    });
    root.addEventListener('input', (ev) => {
      const target = ev.target;
      if (target && typeof target.matches === 'function' && target.matches('input')) {
        applyNumeric(target, false);
      }
    });
    root.addEventListener('focusout', (ev) => {
      const target = ev.target;
      if (!target || typeof target.matches !== 'function') return;
      if (target.matches('input, textarea')) applyToElement(target, true);
    });
    root.addEventListener('submit', (ev) => {
      const form = ev.target;
      if (!form || typeof form.querySelectorAll !== 'function') return;
      let firstInvalid = null;
      form.querySelectorAll('input, textarea').forEach((el) => {
        const ok = applyToElement(el, true);
        if (!ok && !firstInvalid) firstInvalid = el;
      });
      if (firstInvalid || !form.checkValidity()) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        form.reportValidity();
      }
    }, true);
    return true;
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
  function _slugifyMasterToken(raw = '') {
    return String(raw || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/['’`]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toUpperCase();
  }
  function isRandomPushId(id = '') {
    return /^-[A-Za-z0-9_-]{10,}$/.test(String(id || '').trim());
  }
  function buildMasterId(prefix = '', label = '', existingMap = {}, maxLen = 48) {
    const cleanPrefix = _slugifyMasterToken(prefix);
    let slug = _slugifyMasterToken(label);
    if (!slug) slug = `ITEM_${Date.now()}`;
    if (slug.length > maxLen) {
      slug = slug.slice(0, maxLen).replace(/_+$/g, '') || slug.slice(0, maxLen);
    }
    const base = cleanPrefix ? `${cleanPrefix}_${slug}` : slug;
    if (!existingMap || typeof existingMap !== 'object' || !Object.prototype.hasOwnProperty.call(existingMap, base)) {
      return base;
    }
    let idx = 2;
    while (Object.prototype.hasOwnProperty.call(existingMap, `${base}_${idx}`)) {
      idx++;
    }
    return `${base}_${idx}`;
  }
  function extractClassIdFromAssignment(code = '') {
    const raw = String(code || '').trim().toUpperCase();
    if (!raw.startsWith('GURU_KELAS_')) return '';
    const stripped = raw.replace(/^GURU_KELAS_(?:CLASS_)?/, '');
    return stripped ? `CLASS_${stripped}` : '';
  }
  function getWaliKelasAssignmentCode(classOrId = '') {
    const raw = (classOrId && typeof classOrId === 'object')
      ? (classOrId.id || classOrId.name || '')
      : String(classOrId || '');
    const stripped = String(raw || '').trim().replace(/^GURU_KELAS_/i, '').replace(/^CLASS_/i, '');
    const slug = _slugifyMasterToken(stripped);
    return slug ? `GURU_KELAS_${slug}` : '';
  }
  function getEkstraAssignmentCode(ekskul = {}) {
    const rawId = String(ekskul?.id || '').trim();
    const rawName = String(ekskul?.name || '').trim();
    const source = (!rawId || isRandomPushId(rawId)) ? rawName : rawId.replace(/^EKS_/i, '');
    const slug = _slugifyMasterToken(source);
    return slug ? `GURU_EKSTRA_${slug}` : '';
  }
  function normalizeAssignmentCode(code = '') {
    const str = String(code || '').trim();
    if (!str) return '';
    if (str.startsWith('GURU_KELAS_CLASS_')) {
      return `GURU_KELAS_${str.slice('GURU_KELAS_CLASS_'.length)}`;
    }
    return str;
  }
  function getUserEffectiveAssignments(user = {}, { classesMap = null, ekskulsMap = null } = {}) {
    const rawList = Array.isArray(user?.assignments)
      ? user.assignments
      : (user?.assignments && typeof user.assignments === 'object' ? Object.values(user.assignments) : []);
    const normalized = [];
    const seen = new Set();
    const pushUnique = (code) => {
      const clean = normalizeAssignmentCode(code);
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        normalized.push(clean);
      }
    };
    rawList.forEach(pushUnique);
    const uid = String(user?.id || user?.uid || '').trim();
    const hasClasses = Boolean(classesMap && typeof classesMap === 'object' && Object.keys(classesMap).length);
    const hasEkskuls = Boolean(ekskulsMap && typeof ekskulsMap === 'object' && Object.keys(ekskulsMap).length);
    let result = normalized;
    if (uid && hasClasses) {
      result = result.filter((code) => {
        if (!code.startsWith('GURU_KELAS_')) return true;
        const clsId = extractClassIdFromAssignment(code);
        const cls = clsId ? classesMap[clsId] : null;
        if (!cls) return true;
        return cls.teacherId === uid;
      });
      Object.entries(classesMap).forEach(([cid, cls]) => {
        if (cls && cls.teacherId === uid) {
          const code = getWaliKelasAssignmentCode({ id: cid, name: cls.name });
          if (code && !result.includes(code)) result.push(code);
        }
      });
    }
    if (uid && hasEkskuls) {
      const knownEkskulCodes = new Set();
      Object.entries(ekskulsMap).forEach(([eid, eks]) => {
        if (!eks) return;
        const c = getEkstraAssignmentCode({ id: eid, name: eks.name });
        if (c) knownEkskulCodes.add(c);
        if (isRandomPushId(eid)) {
          knownEkskulCodes.add(`GURU_EKSTRA_${_slugifyMasterToken(eid)}`);
        }
      });
      result = result.filter((code) => {
        if (!code.startsWith('GURU_EKSTRA_')) return true;
        const suffix = code.slice('GURU_EKSTRA_'.length);
        if (/^P[A-Z0-9]*\d[A-Z0-9_]{14,}$/.test(suffix)) return false;
        if (!knownEkskulCodes.has(code)) return true;
        return Object.entries(ekskulsMap).some(([eid, eks]) => {
          if (!eks || eks.teacherId !== uid) return false;
          if (getEkstraAssignmentCode({ id: eid, name: eks.name }) === code) return true;
          return isRandomPushId(eid) && `GURU_EKSTRA_${_slugifyMasterToken(eid)}` === code;
        });
      });
      Object.entries(ekskulsMap).forEach(([eid, eks]) => {
        if (eks && eks.teacherId === uid) {
          const code = getEkstraAssignmentCode({ id: eid, name: eks.name });
          if (code && !result.includes(code)) result.push(code);
        }
      });
    }
    return [...new Set(result)];
  }
  function formatAssignmentLabel(code = '', { unitLabels = {}, classesMap = {}, ekskulsMap = {} } = {}) {
    const clean = normalizeAssignmentCode(code);
    if (!clean) return '';
    if (clean.startsWith('GURU_KELAS_')) {
      const clsId = extractClassIdFromAssignment(clean);
      const clsName = clsId && classesMap?.[clsId]?.name;
      if (clsName) return `Wali Kelas ${clsName}`;
      const fallbackName = formatTitleCase(clsId.replace(/^CLASS_/i, '').replace(/_/g, ' '));
      return fallbackName ? `Wali Kelas ${fallbackName}` : 'Wali Kelas';
    }
    if (clean.startsWith('GURU_EKSTRA_')) {
      const matchedEks = Object.entries(ekskulsMap || {}).find(([eid, eks]) => {
        if (!eks) return false;
        if (getEkstraAssignmentCode({ id: eid, name: eks.name }) === clean) return true;
        return isRandomPushId(eid) && `GURU_EKSTRA_${_slugifyMasterToken(eid)}` === clean;
      });
      if (matchedEks && matchedEks[1]?.name) {
        const eksName = String(matchedEks[1].name).trim();
        return /^(ekskul|pembina)\b/i.test(eksName) ? eksName : `Ekskul ${eksName}`;
      }
      if (unitLabels?.[clean]) return unitLabels[clean];
      const suffix = clean.replace(/^GURU_EKSTRA_/, '');
      if (suffix.length >= 16 && /^[A-Z0-9_]+$/.test(suffix) && !suffix.includes('_')) {
        return 'Pembina Ekstrakurikuler';
      }
      const readable = formatTitleCase(suffix.replace(/_/g, ' '));
      return readable ? `Ekskul ${readable}` : 'Pembina Ekstrakurikuler';
    }
    if (unitLabels?.[clean]) return unitLabels[clean];
    return formatTitleCase(clean.replace(/_/g, ' '));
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
  const ALUMNI_SCHOOL_TYPES = Object.freeze([
    'SMP Negeri / Swasta',
    'MTs Negeri / Swasta',
    'Pesantren / Islamic Boarding',
    'SMA / SMK / MA',
    'Perguruan Tinggi / Unggulan / Luar Negeri'
  ]);
  const ALUMNI_ENTRY_TRACKS = Object.freeze([
    'Zonasi',
    'Prestasi Akademik / Non-Akademik',
    'Afirmasi / KETM',
    'Tes Masuk Mandiri'
  ]);
  function resolveAlumniBatchYear(batchOrYear = '', explicitBatch = 0) {
    const raw = String(batchOrYear || '').trim();
    let batchNum = parseInt(explicitBatch, 10) || 0;
    let academicYear = '';
    const ym = raw.match(/(20\d{2})\s*[\/\-]\s*(20\d{2})/);
    if (ym) {
      const sy = parseInt(ym[1], 10);
      const ey = parseInt(ym[2], 10);
      academicYear = `${sy}/${ey}`;
      if (!batchNum && sy >= 2018) batchNum = (sy - 2018) + 1;
    } else if (/^20\d{2}$/.test(raw)) {
      const ey = parseInt(raw, 10);
      const sy = ey - 1;
      academicYear = `${sy}/${ey}`;
      if (!batchNum && sy >= 2018) batchNum = (sy - 2018) + 1;
    } else if (!batchNum && /^\d{1,3}$/.test(raw)) {
      batchNum = parseInt(raw, 10) || 0;
    }
    if (batchNum > 0 && !academicYear) {
      const sy = 2017 + batchNum;
      academicYear = `${sy}/${sy + 1}`;
    }
    return {
      batch: batchNum,
      academicYear
    };
  }
  function buildPublicAlumniPayload(alumniId = '', alumni = {}) {
    const batchInfo = resolveAlumniBatchYear(alumni.graduationYear || '', alumni.graduationBatch || 0);
    const genderRaw = String(alumni.gender || '').trim().toUpperCase();
    const gender = (genderRaw === 'L' || genderRaw.startsWith('LAKI')) ? 'Laki-laki' : ((genderRaw === 'P' || genderRaw.startsWith('PEREMPUAN')) ? 'Perempuan' : '');
    const dest = String(alumni.destinationSchool || '').trim();
    const cleanDest = (dest && dest !== '-' && dest.toLowerCase() !== 'belum terdata') ? dest : '';
    const activity = String(alumni.currentActivity || '').trim();
    const cleanActivity = (activity && activity !== '-') ? activity : '';
    const ach = String(alumni.achievements || '').trim();
    const cleanAch = (ach && ach !== '-') ? ach : '';
    return {
      id: alumniId,
      nis: normalizeNis(alumni.nis || ''),
      name: formatPersonTitleCase(alumni.name || ''),
      gender,
      graduationBatch: batchInfo.batch || 0,
      graduationYear: batchInfo.academicYear || String(alumni.graduationYear || '').trim(),
      schoolType: cleanDest ? String(alumni.schoolType || '').trim() : '',
      destinationSchool: cleanDest,
      currentActivity: cleanActivity,
      achievements: cleanAch,
      updatedAt: alumni.updatedAt || new Date().toISOString()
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
    return !['Nonaktif', 'Lulus', 'Alumni', 'Mutasi', 'Keluar'].includes(status) && student.classId !== 'ALUMNI';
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
    { id: 'ummi_iiia', group: 'ummi', grade: 'III A', label: 'Ummi III A', defaultFunctionalSalary: 800000, defaultMaxLoad: 0 },
    { id: 'ummi_iiia_magang', group: 'ummi', grade: 'III A', label: 'Ummi III A (Magang)', defaultFunctionalSalary: 500000, defaultMaxLoad: 0 }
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
    const empName = String(employee?.name || user?.name || '').toLowerCase();
    const hasNonUmmiRole = assigns.some((a) => a.startsWith('WAKA_') || a.startsWith('STAF_') || a.startsWith('GURU_KELAS_') || a.startsWith('GURU_MAPEL_') || a === 'TIM_B_INGGRIS');
    if (role === 'guruUmmi' || (!hasNonUmmiRole && (pos.includes('ummi') || amanah.includes('btq')))) return 'ummi';
    if (role === 'guruEkskul' || (!hasNonUmmiRole && (pos.includes('ekstra') || amanah.includes('ekstra') || empName.includes('pembina ekstra')))) return 'ekskul';
    return 'gtk';
  }
  function resolvePayrollProfileDefaults(profile = {}, employee = {}, user = null, config = {}) {
    const prof = profile && typeof profile === 'object' ? profile : {};
    const emp = employee && typeof employee === 'object' ? employee : {};
    const usr = user && typeof user === 'object' ? user : null;
    const cfg = normalizePayrollConfig(config || {});
    const hasEmpRoleInfo = Boolean(usr?.role || emp.role || emp.position || emp.structuralAmanah || emp.name || (Array.isArray(usr?.assignments) && usr.assignments.length));
    const salaryGroup = hasEmpRoleInfo
      ? resolveEmployeeSalaryGroup({}, emp, usr)
      : resolveEmployeeSalaryGroup(prof, emp, usr);
    const golongan = String(emp.golongan || usr?.golongan || prof.golongan || '').trim();
    const structuralRoleLabel = String(emp.structuralAmanah || emp.position || usr?.jabatan || prof.structuralRoleLabel || '').trim();
    const normStr = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const golKey = normStr(golongan);
    const labelKey = structuralRoleLabel.toLowerCase();
    const isMagang = labelKey.includes('magang') || String(golongan).toLowerCase().includes('magang') || String(emp.employmentStatus || '').toLowerCase().includes('magang');
    const groupGrades = cfg.gradePresets.filter((g) => g.group === (salaryGroup === 'ummi' ? 'ummi' : 'gtk'));
    let matchedGrade = null;
    if (emp.gradePresetId) {
      matchedGrade = cfg.gradePresets.find((g) => g.id === emp.gradePresetId) || null;
    }
    if (!matchedGrade && golKey) {
      const candidates = groupGrades.filter((g) => normStr(g.grade) === golKey || normStr(g.label) === golKey);
      if (candidates.length) {
        matchedGrade = candidates.find((g) => isMagang ? g.label.toLowerCase().includes('magang') : !g.label.toLowerCase().includes('magang')) || candidates[0];
      }
    }
    const assigns = Array.isArray(usr?.assignments) ? usr.assignments : [];
    const findStructByKeyword = (kw) => cfg.structuralPresets.find((s) => String(s.label || '').toLowerCase().trim() === kw) || cfg.structuralPresets.find((s) => String(s.label || '').toLowerCase().includes(kw)) || null;
    let matchedStruct = null;
    if (emp.structuralPresetId) {
      matchedStruct = cfg.structuralPresets.find((s) => s.id === emp.structuralPresetId) || null;
    }
    if (!matchedStruct && salaryGroup === 'gtk') {
      const hasWalas = assigns.some((a) => a.startsWith('WALAS_')) || labelKey.includes('wali kelas');
      const hasStaf = assigns.some((a) => a.startsWith('STAF_')) || labelKey.includes('staf');
      if (usr?.role === 'kepsek' || assigns.includes('KEPALA_SEKOLAH') || labelKey.includes('kepala sekolah')) {
        matchedStruct = findStructByKeyword('kepala sekolah');
      } else if (assigns.includes('WAKA_KESISWAAN') || labelKey.includes('waka kesiswaan')) {
        matchedStruct = findStructByKeyword('waka kesiswaan') || findStructByKeyword('waka');
      } else if (assigns.some((a) => a.startsWith('WAKA_')) || labelKey.includes('waka')) {
        matchedStruct = findStructByKeyword('waka bidang') || findStructByKeyword('waka');
      } else if (hasStaf && hasWalas) {
        matchedStruct = findStructByKeyword('staf + wali');
      } else if (hasStaf || labelKey.includes('kaur medsos')) {
        matchedStruct = findStructByKeyword('staf');
      } else if (labelKey.includes('kaur')) {
        matchedStruct = findStructByKeyword('kaur');
      } else if (hasWalas) {
        matchedStruct = findStructByKeyword('wali kelas');
      } else if (usr?.role === 'guru' || assigns.some((a) => a.startsWith('GURU_')) || labelKey.includes('guru') || labelKey.includes('koperasi')) {
        matchedStruct = findStructByKeyword('guru mapel');
      }
    }
    const effectiveGolongan = matchedGrade ? matchedGrade.grade : golongan;
    const functionalSalary = matchedGrade
      ? matchedGrade.defaultFunctionalSalary
      : (prof.functionalSalary !== undefined && prof.functionalSalary !== null && prof.functionalSalary !== '' ? Math.max(0, Number(prof.functionalSalary)) : 0);
    const structuralSalary = matchedStruct
      ? matchedStruct.defaultStructuralSalary
      : (prof.structuralSalary !== undefined && prof.structuralSalary !== null && prof.structuralSalary !== '' ? Math.max(0, Number(prof.structuralSalary)) : 0);
    const hasEmpMaxLoad = emp.maxTeachingLoad !== undefined && emp.maxTeachingLoad !== null && emp.maxTeachingLoad !== '';
    const hasProfMaxLoad = prof.maxTeachingLoad !== undefined && prof.maxTeachingLoad !== null && prof.maxTeachingLoad !== '';
    const maxTeachingLoad = hasEmpMaxLoad
      ? Math.max(0, Number(emp.maxTeachingLoad))
      : (matchedStruct && matchedStruct.defaultMaxLoad > 0 ? matchedStruct.defaultMaxLoad : (matchedGrade && matchedGrade.defaultMaxLoad > 0 ? matchedGrade.defaultMaxLoad : (hasProfMaxLoad ? Math.max(0, Number(prof.maxTeachingLoad)) : 0)));
    const hasEmpActLoad = emp.actualTeachingLoad !== undefined && emp.actualTeachingLoad !== null && emp.actualTeachingLoad !== '';
    const hasProfActLoad = prof.actualTeachingLoad !== undefined && prof.actualTeachingLoad !== null && prof.actualTeachingLoad !== '';
    const actualTeachingLoad = hasEmpActLoad
      ? Math.max(0, Number(emp.actualTeachingLoad))
      : (emp.teachingHours !== undefined && emp.teachingHours !== null && emp.teachingHours !== '' ? Math.max(0, Number(emp.teachingHours)) : (hasProfActLoad ? Math.max(0, Number(prof.actualTeachingLoad)) : 0));
    const maritalNorm = String(emp.maritalStatus || '').trim().toLowerCase();
    let spouseCount = 0;
    if (maritalNorm === 'menikah' || maritalNorm === 'kawin') spouseCount = 1;
    else if (maritalNorm === 'belum menikah' || maritalNorm === 'cerai') spouseCount = 0;
    else if (emp.spouseCount !== undefined && emp.spouseCount !== null && emp.spouseCount !== '') spouseCount = Math.max(0, Number(emp.spouseCount));
    else if (prof.spouseCount !== undefined && prof.spouseCount !== null && prof.spouseCount !== '') spouseCount = Math.max(0, Number(prof.spouseCount));
    const hasEmpChild = emp.childrenCount !== undefined && emp.childrenCount !== null && emp.childrenCount !== '';
    const childCount = hasEmpChild
      ? Math.max(0, Number(emp.childrenCount))
      : (prof.childCount !== undefined && prof.childCount !== null && prof.childCount !== '' ? Math.max(0, Number(prof.childCount)) : 0);
    const hasSavedProfile = Boolean(prof.empId || prof.updatedAt || prof.bankAccount || prof.bpjsDeduction !== undefined);
    const isHrComplete = Boolean(matchedGrade || effectiveGolongan);
    return {
      salaryGroup,
      hasSavedProfile,
      isHrComplete,
      isAutoInferred: !hasSavedProfile,
      matchedGradePresetId: matchedGrade?.id || '',
      matchedGradePresetLabel: matchedGrade?.label || '',
      matchedStructPresetId: matchedStruct?.id || '',
      matchedStructPresetLabel: matchedStruct?.label || '',
      golongan: effectiveGolongan,
      structuralRoleLabel,
      functionalSalary,
      structuralSalary,
      maxTeachingLoad,
      actualTeachingLoad,
      spouseCount,
      childCount,
      bpjsDeduction: Math.max(0, Number(prof.bpjsDeduction || 0)),
      defaultInstallment: Math.max(0, Number(prof.defaultInstallment || 0)),
      healthEligible: salaryGroup === 'ekskul' ? Boolean(prof.healthEligible === true) : (prof.healthEligible !== false),
      transportEligible: salaryGroup === 'ekskul' ? Boolean(prof.transportEligible === true) : (prof.transportEligible !== false),
      onTimeEligible: salaryGroup === 'ekskul' ? Boolean(prof.onTimeEligible === true) : (prof.onTimeEligible !== false),
      uigEligible: salaryGroup === 'ekskul' ? Boolean(prof.uigEligible === true) : (prof.uigEligible !== false)
    };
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
    const eff = resolvePayrollProfileDefaults(profile, employee, user, cfg);
    const salaryGroup = eff.salaryGroup;
    const golongan = eff.golongan;
    const structuralRoleLabel = eff.structuralRoleLabel;
    const functionalSalary = Math.max(0, Number(mi.functionalSalary !== undefined && mi.functionalSalary !== '' && mi.functionalSalary !== null ? mi.functionalSalary : eff.functionalSalary));
    const structuralSalary = Math.max(0, Number(mi.structuralSalary !== undefined && mi.structuralSalary !== '' && mi.structuralSalary !== null ? mi.structuralSalary : eff.structuralSalary));
    const maxTeachingLoad = Math.max(0, Number(mi.maxTeachingLoad !== undefined && mi.maxTeachingLoad !== '' && mi.maxTeachingLoad !== null ? mi.maxTeachingLoad : eff.maxTeachingLoad));
    const actualTeachingLoad = Math.max(0, Number(mi.actualTeachingLoad !== undefined && mi.actualTeachingLoad !== '' && mi.actualTeachingLoad !== null ? mi.actualTeachingLoad : eff.actualTeachingLoad));
    const excessHours = (maxTeachingLoad > 0 && actualTeachingLoad > maxTeachingLoad) ? (actualTeachingLoad - maxTeachingLoad) : 0;
    const overloadRate = Number(profile.overloadRateOverride) > 0 ? Number(profile.overloadRateOverride) : rates.overloadPerHour;
    const overloadSalary = excessHours * overloadRate;
    const healthEligible = eff.healthEligible;
    const healthAllowance = healthEligible ? Math.max(0, Number(mi.healthAllowance !== undefined && mi.healthAllowance !== '' && mi.healthAllowance !== null ? mi.healthAllowance : rates.healthAllowance)) : 0;
    const spouseCount = eff.spouseCount;
    const childCount = eff.childCount;
    const spouseAllowance = spouseCount * rates.spouseAllowance;
    const childAllowance = childCount * rates.childAllowance;
    const familyAllowance = mi.familyAllowance !== undefined && mi.familyAllowance !== '' && mi.familyAllowance !== null ? Math.max(0, Number(mi.familyAllowance)) : (spouseAllowance + childAllowance);
    const autoPresentDays = Math.max(0, Number(att.totalHadir ?? att.totalPresent ?? 0));
    const autoOnTimeDays = Math.max(0, Number(att.onTime ?? att.onTimeCount ?? 0));
    const hasPresentOverride = mi.presentDays !== undefined && mi.presentDays !== '' && mi.presentDays !== null;
    const hasOnTimeOverride = mi.onTimeDays !== undefined && mi.onTimeDays !== '' && mi.onTimeDays !== null;
    const presentDays = Math.max(0, hasPresentOverride ? Number(mi.presentDays) : autoPresentDays);
    const onTimeDays = Math.max(0, hasOnTimeOverride ? Number(mi.onTimeDays) : autoOnTimeDays);
    const transportEligible = eff.transportEligible;
    const onTimeEligible = eff.onTimeEligible;
    const transportRate = Number(profile.transportRateOverride) > 0 ? Number(profile.transportRateOverride) : rates.transportPerDay;
    const onTimeRate = Number(profile.onTimeRateOverride) > 0 ? Number(profile.onTimeRateOverride) : rates.onTimePerDay;
    const transportTotal = transportEligible ? presentDays * transportRate : 0;
    const onTimeTotal = onTimeEligible ? onTimeDays * onTimeRate : 0;
    const grossBase = functionalSalary + structuralSalary + overloadSalary + healthAllowance + familyAllowance + transportTotal + onTimeTotal;
    const uigEligible = eff.uigEligible;
    const hasUigRateOverride = profile.uigRateOverride !== undefined && profile.uigRateOverride !== '' && profile.uigRateOverride !== null;
    const uigPercent = uigEligible ? Math.max(0, hasUigRateOverride ? Number(profile.uigRateOverride) : rates.uigPercent) : 0;
    const uigDeduction = uigEligible ? Math.round(functionalSalary * (uigPercent / 100)) : 0;
    const bpjsDeduction = Math.max(0, Number(mi.bpjsDeduction !== undefined && mi.bpjsDeduction !== '' && mi.bpjsDeduction !== null ? mi.bpjsDeduction : eff.bpjsDeduction));
    const installmentDeduction = Math.max(0, Number(mi.installmentDeduction !== undefined && mi.installmentDeduction !== '' && mi.installmentDeduction !== null ? mi.installmentDeduction : eff.defaultInstallment));
    const otherDeduction = Math.max(0, Number(mi.otherDeduction || 0));
    const otherDeductionNote = String(mi.otherDeductionNote || '').trim();
    const otherAllowance = Math.max(0, Number(mi.otherAllowance || 0));
    const otherAllowanceNote = String(mi.otherAllowanceNote || '').trim();
    const totalDeductions = uigDeduction + bpjsDeduction + installmentDeduction + otherDeduction;
    const baseNetSalary = grossBase - totalDeductions;
    const hasEkstraOverride = mi.ekstraHonor !== undefined && mi.ekstraHonor !== '' && mi.ekstraHonor !== null;
    const hasTahfidzOverride = mi.tahfidzHonor !== undefined && mi.tahfidzHonor !== '' && mi.tahfidzHonor !== null;
    const ekstraHonor = Math.max(0, Number(hasEkstraOverride ? mi.ekstraHonor : (eks.ekstraTotal || 0)));
    const tahfidzHonor = Math.max(0, Number(hasTahfidzOverride ? mi.tahfidzHonor : (eks.tahfidzTotal || 0)));
    const netSalary = baseNetSalary + otherAllowance + ekstraHonor + tahfidzHonor;
    return {
      isAutoInferred: eff.isAutoInferred,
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
      otherDeductionNote,
      otherAllowance,
      otherAllowanceNote,
      totalDeductions,
      baseNetSalary,
      ekstraHonor,
      tahfidzHonor,
      grossSalary: grossBase + otherAllowance + ekstraHonor + tahfidzHonor,
      netSalary,
      basicSalary: functionalSalary,
      functionalAllowance: structuralSalary + healthAllowance + familyAllowance,
      teachingAllowance: overloadSalary + transportTotal + onTimeTotal + otherAllowance + ekstraHonor + tahfidzHonor,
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
    const hasCustomRate = params.ratePerSession !== undefined && params.ratePerSession !== null && params.ratePerSession !== '';
    const ratePerSession = hasCustomRate ? Math.max(0, Number(params.ratePerSession)) : (Number(assign.ratePerSession) > 0 ? Number(assign.ratePerSession) : defaultRate);
    const sessions = Math.max(0, Number(params.sessions !== undefined ? params.sessions : (assign.defaultSessions || 0)));
    const honorTotal = sessions * ratePerSession;
    const transportEligible = params.transportEligible !== undefined ? Boolean(params.transportEligible) : Boolean(assign.transportEligible);
    const transportDays = transportEligible ? Math.max(0, Number(params.transportDays !== undefined ? params.transportDays : sessions)) : 0;
    const hasCustomTrRate = params.transportRate !== undefined && params.transportRate !== null && params.transportRate !== '';
    const transportRate = hasCustomTrRate ? Math.max(0, Number(params.transportRate)) : (Number(assign.transportRateOverride) > 0 ? Number(assign.transportRateOverride) : rates.ekskulTransportRate);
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
    installInputCasing,
    getGtkUid,
    getGtkEmpId,
    getDefaultEmailFromUid,
    buildMasterId,
    isRandomPushId,
    extractClassIdFromAssignment,
    getWaliKelasAssignmentCode,
    normalizeAssignmentCode,
    getEkstraAssignmentCode,
    getUserEffectiveAssignments,
    formatAssignmentLabel,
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
    ALUMNI_SCHOOL_TYPES,
    ALUMNI_ENTRY_TRACKS,
    resolveAlumniBatchYear,
    buildPublicAlumniPayload,
    DEFAULT_PAYROLL_RATES,
    DEFAULT_PAYROLL_GRADE_PRESETS,
    DEFAULT_PAYROLL_STRUCTURAL_PRESETS,
    DEFAULT_PAYROLL_BKU_ACCOUNT,
    DEFAULT_PAYROLL_CONFIG,
    normalizePayrollConfig,
    resolveEmployeeSalaryGroup,
    resolvePayrollProfileDefaults,
    calculatePayrollRow,
    calculateEkstraAssignmentLine,
    getUmmiMappingIndex
  });
});