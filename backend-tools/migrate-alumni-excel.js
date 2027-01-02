const { execFileSync } = require('child_process');
const path = require('path');
const { initializeApp, cert } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const SSOT = require('../login/public/assets/js/ssot-shared.js');
const serviceAccount = require('./keys/musada-sd-firebase-adminsdk-fbsvc-8d4c0805ce.json');
const app = initializeApp({
  credential: cert(serviceAccount),
  databaseURL: 'https://musada-sd-default-rtdb.firebaseio.com'
});
const db = getDatabase(app);
const args = process.argv.slice(2);
const isApply = args.includes('--apply');
const PYTHON_EXTRACTOR = `
import zipfile, xml.etree.ElementTree as ET, re, json, sys
z = zipfile.ZipFile(sys.argv[1])
ns = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', 'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
ss = []
if 'xl/sharedStrings.xml' in z.namelist():
    root = ET.fromstring(z.read('xl/sharedStrings.xml'))
    for si in root.findall('m:si', ns):
        ss.append(''.join(t.text or '' for t in si.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t')))
wb = ET.fromstring(z.read('xl/workbook.xml'))
rels = ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
rid_map = {r.attrib['Id']: r.attrib['Target'] for r in rels}
styles = ET.fromstring(z.read('xl/styles.xml'))
xfs = styles.find('m:cellXfs', ns).findall('m:xf', ns)
fills = styles.find('m:fills', ns).findall('m:fill', ns)
def col_idx(ref):
    m = re.match(r'([A-Z]+)', ref)
    n = 0
    for c in m.group(1):
        n = n * 26 + (ord(c) - 64)
    return n
def cell_fill(sid):
    if not sid:
        return ''
    fi = int(xfs[int(sid)].attrib.get('fillId', 0))
    fg = fills[fi].find('.//m:fgColor', ns)
    return (fg.attrib.get('rgb', '') if fg is not None else '').upper()
records = []
for s in wb.findall('.//m:sheet', ns):
    name = s.attrib['name']
    m_batch = re.match(r'LULUS\\s*ke-(\\d+)', name, re.I)
    if not m_batch:
        continue
    batch = int(m_batch.group(1))
    rid = s.attrib['{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id']
    target = 'xl/' + rid_map[rid].lstrip('/')
    doc = ET.fromstring(z.read(target))
    rows = {}
    row_fills = {}
    for row in doc.findall('.//m:row', ns):
        rnum = int(row.attrib['r'])
        cols = {}
        r_fills = {}
        for c in row.findall('m:c', ns):
            ci = col_idx(c.attrib.get('r', ''))
            t = c.attrib.get('t')
            v = c.find('m:v', ns)
            val = ''
            if t == 'inlineStr':
                is_el = c.find('m:is', ns)
                if is_el is not None:
                    val = ''.join(x.text or '' for x in is_el.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t'))
            elif v is not None and v.text is not None:
                val = ss[int(v.text)] if t == 's' else v.text
            cols[ci] = str(val).strip()
            r_fills[ci] = cell_fill(c.attrib.get('s'))
        if any(cols.values()):
            rows[rnum] = cols
            row_fills[rnum] = r_fills
    year_text = ' '.join(rows.get(4, {}).values())
    myear = re.search(r'(20\\d{2}\\s*/\\s*20\\d{2})', year_text)
    acad_year = myear.group(1).replace(' ', '') if myear else ''
    hdr = rows.get(7, {})
    no_cols = sorted([c for c, v in hdr.items() if v.upper() == 'NO INDUK'])
    r6 = rows.get(6, {})
    for idx, c_nis in enumerate(no_cols):
        c_no = c_nis - 1
        c_nisn = c_nis + 1
        c_name = c_nis + 2
        cls_label = ''
        for rc in sorted(r6.keys()):
            if 'KELAS' in r6[rc].upper():
                if idx == 0 and rc < c_nis + 3:
                    cls_label = r6[rc]
                elif idx > 0 and rc >= c_nis - 1:
                    cls_label = r6[rc]
        cls_label = re.sub(r'^KELAS\\s*:\\s*', '', cls_label, flags=re.I).strip()
        for rn in sorted(rows.keys()):
            if rn <= 7:
                continue
            r = rows[rn]
            rf = row_fills.get(rn, {})
            nm = r.get(c_name, '').strip()
            nis = r.get(c_nis, '').strip()
            nisn = r.get(c_nisn, '').strip()
            no = r.get(c_no, '').strip()
            if not nm and not nis:
                continue
            if nm.lower() in ('nama', 'siswa mutasi', 'siswa online'):
                continue
            if not no and not nis:
                continue
            color = rf.get(c_name) or rf.get(c_nis) or ''
            records.append({
                'batch': batch,
                'colIdx': idx,
                'academicYear': acad_year,
                'row': rn,
                'no': no,
                'nis': nis,
                'nisn': nisn,
                'name': nm,
                'fill': color
            })
print(json.dumps(records, ensure_ascii=False))
`;
async function chunkedUpdate(updates, chunkSize = 350) {
  const entries = Object.entries(updates);
  for (let i = 0; i < entries.length; i += chunkSize) {
    const chunk = Object.fromEntries(entries.slice(i, i + chunkSize));
    await db.ref().update(chunk);
  }
}
function inferGenderFallback(prevGender, name) {
  if (prevGender) {
    const g = String(prevGender).trim().toLowerCase();
    if (g === 'p' || g.startsWith('perempuan')) return 'Perempuan';
    if (g === 'l' || g.startsWith('laki')) return 'Laki-laki';
  }
  const low = ` ${String(name || '').toLowerCase()} `;
  if (/\b(aisyah|aisya|afra|amira|arleen|ashilah|attaya|aulia|ayla|baby|deanne|eka|kanaya|mahila|maliqa|marwah|mozza|nafisah|naila|najwa|nasya|raysa|rumaysha|salsabila|salsabilla|shafeea|siti|tsabitah|vionna|zahira|zayra|ainiya|alya|aysel|umrotul|zalfa|zhafira|raisha|adisti|aliifah|andini|arini|chelsea|dhiba|frisca|gendis|isaura|khoirunnisa|lintang|naia|naira|nazwa|rizqi|rosyada|sabrina|sahirah|sarah|syakirah|putri|zahra|fatimah|maryam|khadijah)\b/.test(low)) {
    return 'Perempuan';
  }
  return '';
}
async function run() {
  const excelPath = path.resolve(__dirname, '..', 'DATA SISWA MUSADA.xlsx');
  const rawJson = execFileSync('python', ['-c', PYTHON_EXTRACTOR, excelPath], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
  const excelRows = JSON.parse(rawJson);
  const [stSnap, alSnap] = await Promise.all([
    db.ref('students').once('value'),
    db.ref('student_affairs/alumni').once('value')
  ]);
  const students = stSnap.val() || {};
  const existingAlumni = alSnap.val() || {};
  const nowIso = new Date().toISOString();
  const updates = {};
  const stats = {
    totalExcel: excelRows.length,
    graduated: 0,
    mutasi: 0,
    maleCount: 0,
    femaleCount: 0,
    nisCollisionsResolved: [],
    candidatesNormalized: 0
  };
  for (const row of excelRows) {
    const cleanNis = SSOT.normalizeNis(row.nis);
    const defaultId = SSOT.getStudentUid(cleanNis);
    const existingStu = students[defaultId];
    const nisnMatch = existingStu && (!row.nisn || !existingStu.nisn || String(existingStu.nisn).trim() === String(row.nisn).trim());
    let targetId = defaultId;
    if (existingStu && SSOT.isActiveStudent(existingStu) && !nisnMatch) {
      targetId = `ALUMNI_L${row.batch}_${row.nisn || cleanNis}`;
      stats.nisCollisionsResolved.push({
        excelName: row.name,
        excelNis: cleanNis,
        excelNisn: row.nisn,
        collidedWithActive: `${defaultId} (${existingStu.name})`,
        assignedId: targetId
      });
    }
    const batchInfo = SSOT.resolveAlumniBatchYear(row.academicYear, row.batch);
    const formattedName = SSOT.formatPersonTitleCase(row.name.replace(/([A-Za-z])\.([A-Za-z]{2,})/g, '$1. $2').replace(/\s+/g, ' ').trim());
    const isRedMutasi = row.fill === 'FFFF0000' && !row.no;
    const isGreenMutasiMasuk = row.fill === 'FF92D050';
    const status = isRedMutasi ? 'Mutasi' : 'Lulus';
    const isGraduated = status === 'Lulus';
    const prevAl = existingAlumni[targetId] || {};
    const genderFull = row.colIdx === 0 ? 'Laki-laki' : (row.colIdx === 1 ? 'Perempuan' : (inferGenderFallback(prevAl.gender, formattedName) || 'Laki-laki'));
    if (genderFull === 'Perempuan') stats.femaleCount += 1;
    else stats.maleCount += 1;
    const cleanedPrevNote = String(prevAl.note || '').startsWith('Lulusan ') ? '' : String(prevAl.note || '');
    const note = isRedMutasi
      ? 'Ditandai merah di Excel (Mutasi sebelum kelulusan)'
      : (isGreenMutasiMasuk ? 'Siswa mutasi masuk' : cleanedPrevNote);
    const alumniRecord = {
      ...prevAl,
      id: targetId,
      studentId: targetId,
      nis: cleanNis,
      nisn: row.nisn || prevAl.nisn || '',
      name: formattedName,
      gender: genderFull,
      graduationBatch: batchInfo.batch,
      graduationYear: batchInfo.academicYear,
      status,
      isGraduated,
      destinationSchool: (prevAl.destinationSchool && prevAl.destinationSchool !== '-') ? prevAl.destinationSchool : '',
      schoolType: prevAl.schoolType || '',
      entryTrack: prevAl.entryTrack || '',
      phone: (prevAl.phone && prevAl.phone !== '-') ? prevAl.phone : '',
      email: prevAl.email || '',
      currentActivity: prevAl.currentActivity || '',
      achievements: (prevAl.achievements && prevAl.achievements !== '-') ? prevAl.achievements : '',
      note,
      updatedAt: nowIso
    };
    delete alumniRecord.lastClassName;
    updates[`student_affairs/alumni/${targetId}`] = alumniRecord;
    updates[`public/alumni/${targetId}`] = isGraduated ? SSOT.buildPublicAlumniPayload(targetId, alumniRecord) : null;
    if (!existingStu || !SSOT.isActiveStudent(existingStu)) {
      const prevStu = existingStu || {};
      const stuPayload = {
        ...prevStu,
        id: targetId,
        nis: cleanNis,
        nisn: row.nisn || prevStu.nisn || '',
        name: formattedName,
        gender: genderFull === 'Perempuan' ? 'P' : 'L',
        classId: 'ALUMNI',
        status,
        isActive: false,
        graduationBatch: batchInfo.batch,
        graduationYear: batchInfo.academicYear,
        updatedAt: nowIso
      };
      delete stuPayload.lastClassName;
      updates[`students/${targetId}`] = stuPayload;
    }
    if (isGraduated) stats.graduated += 1;
    else stats.mutasi += 1;
  }
  for (const [id, prevAl] of Object.entries(existingAlumni)) {
    if (!prevAl || updates[`student_affairs/alumni/${id}`]) continue;
    const stu = students[id];
    if (stu && SSOT.isActiveStudent(stu)) {
      const batchInfo = SSOT.resolveAlumniBatchYear(prevAl.graduationYear || '2026/2027', prevAl.graduationBatch || 0);
      updates[`student_affairs/alumni/${id}/status`] = 'Kandidat Lulus';
      updates[`student_affairs/alumni/${id}/isGraduated`] = false;
      updates[`student_affairs/alumni/${id}/graduationBatch`] = batchInfo.batch || 9;
      updates[`student_affairs/alumni/${id}/graduationYear`] = batchInfo.academicYear || '2026/2027';
      updates[`student_affairs/alumni/${id}/lastClassName`] = null;
      updates[`public/alumni/${id}`] = null;
      stats.candidatesNormalized += 1;
    } else if (prevAl.lastClassName !== undefined) {
      updates[`student_affairs/alumni/${id}/lastClassName`] = null;
    }
  }
  console.log(`=== MIGRASI ALUMNI EXCEL (${isApply ? 'APPLY' : 'DRY-RUN'}) ===`);
  console.log('Summary:', JSON.stringify(stats, null, 2));
  console.log('Total RTDB write paths:', Object.keys(updates).length);
  if (isApply) {
    await chunkedUpdate(updates);
    console.log('Selesai menerapkan migrasi alumni ke RTDB!');
  } else {
    console.log('Dry-run selesai. Jalankan dengan --apply untuk menyimpan ke RTDB.');
  }
  process.exit(0);
}
run().catch((err) => {
  console.error('Migration error:', err);
  process.exit(1);
});