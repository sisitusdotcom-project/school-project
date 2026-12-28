const { initializeApp, cert } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const fs = require('fs');
const path = require('path');
const ssot = require('../login/public/assets/js/ssot-shared.js');
const sa = require('./keys/musada-sd-firebase-adminsdk-fbsvc-8d4c0805ce.json');
initializeApp({
  credential: cert(sa),
  databaseURL: 'https://musada-sd-default-rtdb.firebaseio.com'
});
const db = getDatabase();
const NAME_ALIASES = {
  anggadwikurniawan: 'EMP_ANGGA_DWI_KURNIAWAN_KUSUMA',
  asmaulhusnaspd: 'EMP_ASMAUL_HUSNA',
  deayuicharistyagr: 'EMP_DEAYU_ICHA_RISTYA',
  niamagustian: 'EMP_MUHAMMAD_NIAM_AGUSTIAN',
  vindyaprillia: 'EMP_VINDY_APRILLIA',
  mkhohar: 'EMP_MUHAMMAD_KHOHAR',
  maslukatulfaujiah: 'EMP_MASLUKHATUL_FAUJIYAH',
  brilianinda: 'EMP_BRILIANINDA',
  nurabidhatullailiyah: 'EMP_NUR_ABIDHATUL_LAILIYAH',
  layyinantussaniyyah: 'EMP_LAYYINANTUS_SANIYYAH',
  affu: 'EMP_MUCHAMAD_MACHFUD',
  mamandaru: 'EMP_WIJI_LESTARI_NINGSIH',
  ridho: 'EMP_RIDHO_AL_RISALDO',
  hendro: 'EMP_HENDRO_AMIRUL_HAMZAH',
  guntur: 'EMP_GUNTUR_AJIE_PANGESTU',
  farid: 'EMP_FARID_NURSYAIFUDIN_ZUHRI',
  damar: 'EMP_SATRIA_DAMAR_WIJAYA',
  shilviainunjariyah: 'EMP_SHILVI_AINUN_DJARIYAH',
  putriayu: 'EMP_PUTRI_AYU_KARTIKA_SARI',
  furqon: 'EMP_FURQON',
  aprilia: 'EMP_APRILIA_AN_UMILLAH',
  firzatullah: 'EXT_FIRZATULLAH',
  farhanputra: 'EXT_FARHAN_PUTRA'
};
function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function matchEkstraId(activityName = '', ekskuls = {}) {
  const low = String(activityName || '').toLowerCase();
  if (low.includes('tahfidz')) return 'TAHFIDZ_CAMP';
  const entries = Object.entries(ekskuls || {});
  const byKw = [
    ['qori', "qori"],
    ['tartil', "qori"],
    ['design grafis', "desain"],
    ['desain grafis', "desain"],
    ['badminton', "badminton"],
    ['cooking', "cooking"],
    ['futsal', "futsal"],
    ['panahan putra', "panahan putra"],
    ['panahan putri', "panahan putri"],
    ['renang', "renang"],
    ['menari', "tari"],
    ['tari', "tari"],
    ['tapak', "tapak"]
  ];
  for (const [k1, k2] of byKw) {
    if (low.includes(k1)) {
      const hit = entries.find(([, e]) => String(e.name || '').toLowerCase().includes(k2));
      if (hit) return hit[0];
    }
  }
  return '';
}
async function migrate() {
  const jsonPath = path.join('C:/Users/LUKMAN/.gemini/antigravity/brain/d8c83b15-bc32-4336-b142-92d24b3e77ad/scratch', 'parsed_excel_gaji.json');
  const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const [dirMap, usersMap, ekskulsMap] = await Promise.all([
    db.ref('personnel/directory').once('value').then((s) => s.val() || {}),
    db.ref('users').once('value').then((s) => s.val() || {}),
    db.ref('extracurriculars').once('value').then((s) => s.val() || {})
  ]);
  const cleanToEmp = {};
  Object.entries(dirMap).forEach(([empId, emp]) => {
    if (emp && emp.status !== 'Nonaktif') {
      cleanToEmp[ssot.cleanPersonName(emp.name || '')] = empId;
    }
  });
  const resolveId = (rawName) => {
    const c = ssot.cleanPersonName(rawName || '');
    if (NAME_ALIASES[c]) return NAME_ALIASES[c];
    if (cleanToEmp[c]) return cleanToEmp[c];
    return null;
  };
  const nowIso = new Date().toISOString();
  const cfg = ssot.normalizePayrollConfig(ssot.DEFAULT_PAYROLL_CONFIG);
  cfg.updatedAt = nowIso;
  const externalPayees = {
    EXT_FARHAN_PUTRA: {
      id: 'EXT_FARHAN_PUTRA',
      name: 'Farhan Putra',
      specialty: 'Pembina Futsal',
      phone: '',
      bankName: '',
      bankAccount: '',
      linkedUserId: '',
      status: 'Aktif',
      updatedAt: nowIso
    },
    EXT_FIRZATULLAH: {
      id: 'EXT_FIRZATULLAH',
      name: 'Firzatullah',
      specialty: 'Pembina Futsal',
      phone: '',
      bankName: '',
      bankAccount: '',
      linkedUserId: '',
      status: 'Aktif',
      updatedAt: nowIso
    }
  };
  const updates = {};
  updates['finance/payroll_config'] = cfg;
  Object.entries(externalPayees).forEach(([k, v]) => {
    updates[`finance/external_payees/${k}`] = v;
  });
  const profiles = {};
  const augSalaries = {};
  const augInputsByEmp = {};
  let orderCounter = 1;
  for (let r = 3; r <= 55; r++) {
    const row = parsed.gaji[r];
    if (!row || !row.A || row.A === 'BTQ UMMI') continue;
    const empId = resolveId(row.A);
    if (!empId) {
      throw new Error(`Unmatched employee at GAJI AGUSTUS row ${r}: ${row.A}`);
    }
    const emp = dirMap[empId] || {};
    const uid = emp.userId || '';
    const user = uid ? (usersMap[uid] || null) : null;
    const salaryGroup = r >= 42 ? 'ummi' : 'gtk';
    const functionalSalary = Math.round(num(row.D));
    const structuralSalary = String(row.E || '').toLowerCase().includes('magang') ? 0 : Math.round(num(row.E));
    const spouseCount = Math.round(num(row.L)) > 0 ? 1 : 0;
    const childCount = Math.round(num(row.M)) > 0 ? 1 : 0;
    const bpjsDeduction = Math.round(num(row.AD));
    const uigEligible = num(row.U) > 0;
    const golongan = String(row.C || '').trim();
    const prof = {
      empId,
      userId: uid,
      salaryGroup,
      payrollActive: true,
      golongan,
      structuralRoleLabel: String(row.B || emp.structuralAmanah || emp.position || '').trim(),
      functionalSalary,
      structuralSalary,
      maxTeachingLoad: Math.round(num(row.F)),
      actualTeachingLoad: Math.round(num(row.G)),
      overloadRateOverride: 0,
      healthEligible: Math.round(num(row.K)) > 0,
      spouseCount,
      childCount,
      transportEligible: true,
      onTimeEligible: true,
      transportRateOverride: 0,
      onTimeRateOverride: 0,
      uigEligible,
      bpjsDeduction,
      defaultInstallment: 0,
      bankName: '',
      bankAccount: '',
      orderIndex: orderCounter++,
      updatedAt: nowIso
    };
    profiles[empId] = prof;
    updates[`finance/payroll_profiles/${empId}`] = prof;
    updates[`personnel/directory/${empId}/golongan`] = golongan;
    updates[`personnel/directory/${empId}/functionalSalary`] = functionalSalary;
    updates[`personnel/directory/${empId}/structuralSalary`] = structuralSalary;
    updates[`personnel/directory/${empId}/updatedAt`] = nowIso;
    augInputsByEmp[empId] = {
      presentDays: Math.round(num(row.P)),
      onTimeDays: Math.round(num(row.S)),
      installmentDeduction: Math.round(num(row.AF)),
      ekstraHonor: Math.round(num(row.AH)),
      tahfidzHonor: Math.round(num(row.AI))
    };
  }
  const ekstraAssignments = {};
  const augEkstraLines = [];
  let asgIdx = 1;
  for (let r = 4; r <= 38; r++) {
    const row = parsed.eks[r];
    if (!row || !row.A) continue;
    const rawName = String(row.A).trim();
    const act = String(row.B || '').trim();
    const note = String(row.M || '').trim();
    const targetId = resolveId(rawName);
    if (!targetId) {
      throw new Error(`Unmatched Ko-Ekskul person at row ${r}: ${rawName}`);
    }
    const isExt = targetId.startsWith('EXT_');
    const emp = !isExt ? (dirMap[targetId] || {}) : null;
    const personId = isExt ? targetId : (emp.userId || targetId);
    const personName = isExt ? externalPayees[targetId].name : (emp.name || rawName);
    const rate = Math.round(num(row.C));
    const sessions = Math.round(num(row.D));
    const transDays = Math.round(num(row.G));
    const subHonor = Math.round(num(row.K));
    const isOneOffSub = !act && note.toLowerCase().includes('mengganti');
    let roleType = 'pembina';
    let targetCol = 'ekstra';
    if (act.toLowerCase().includes('tahfidz camp')) {
      roleType = rate >= 70000 ? 'tahfidz_camp_leader' : 'tahfidz_camp_staff';
      targetCol = 'tahfidz';
    } else if (act.toLowerCase().includes('pendamping')) {
      roleType = 'pendamping';
    } else if (isOneOffSub) {
      roleType = 'pengganti';
    }
    const prof = profiles[targetId] || null;
    const isInternalMain = Boolean(!isExt && prof && (prof.salaryGroup === 'gtk' || prof.salaryGroup === 'ummi'));
    if (isOneOffSub) {
      const calc = ssot.calculateEkstraAssignmentLine({
        assignment: { roleType: 'pembina', ratePerSession: rate, transportEligible: transDays > 0 },
        config: cfg,
        sessions,
        transportDays: transDays,
        substituteHonor: subHonor
      });
      augEkstraLines.push({
        lineId: `MAN_AUG_${r}`,
        assignmentId: '',
        personId,
        empId: targetId,
        userId: emp?.userId || '',
        personName,
        ekstraId: '',
        activityName: note,
        roleType: 'pengganti',
        payrollTargetColumn: 'ekstra',
        isInternalMain,
        autoSessions: sessions,
        note,
        ...calc
      });
      continue;
    }
    const asgId = `EKA_${String(asgIdx).padStart(3, '0')}`;
    const ekstraId = matchEkstraId(act, ekskulsMap);
    const asgPayload = {
      id: asgId,
      personId,
      personName,
      ekstraId,
      activityName: act,
      roleType,
      ratePerSession: rate,
      transportEligible: transDays > 0 || isExt || (!isInternalMain && roleType === 'pembina'),
      transportRateOverride: 0,
      payrollTargetColumn: targetCol,
      defaultSessions: act.toLowerCase().includes('tahfidz camp') ? 0 : sessions,
      active: true,
      orderIndex: asgIdx,
      updatedAt: nowIso
    };
    ekstraAssignments[asgId] = asgPayload;
    updates[`finance/ekstra_assignments/${asgId}`] = asgPayload;
    const calc = ssot.calculateEkstraAssignmentLine({
      assignment: { ...asgPayload, transportEligible: transDays > 0 },
      config: cfg,
      sessions,
      transportDays: transDays,
      substituteHonor: subHonor
    });
    augEkstraLines.push({
      lineId: `ASG_${asgId}`,
      assignmentId: asgId,
      personId,
      empId: targetId,
      userId: emp?.userId || '',
      personName,
      ekstraId,
      activityName: act,
      roleType,
      payrollTargetColumn: targetCol,
      isInternalMain,
      autoSessions: sessions,
      note,
      ...calc
    });
    asgIdx += 1;
  }
  const periodKey = '2026-08';
  let sumGtk = 0;
  let sumUmmi = 0;
  let sumDed = 0;
  let sumEkstra = 0;
  let totalNet = 0;
  Object.entries(profiles).forEach(([empId, prof]) => {
    const emp = dirMap[empId] || {};
    const uid = emp.userId || '';
    const user = uid ? (usersMap[uid] || null) : null;
    const mi = augInputsByEmp[empId] || {};
    const calc = ssot.calculatePayrollRow({
      profile: prof,
      employee: emp,
      user,
      config: cfg,
      attendanceSummary: { totalHadir: mi.presentDays || 0, onTime: mi.onTimeDays || 0 },
      monthlyInput: mi,
      ekstraSummary: { ekstraTotal: mi.ekstraHonor || 0, tahfidzTotal: mi.tahfidzHonor || 0 }
    });
    const recId = `${periodKey}__${empId}`;
    const salRec = {
      id: recId,
      periodKey,
      month: periodKey,
      empId,
      employeeId: uid || empId,
      userId: uid,
      name: emp.name || empId,
      nbm: emp.nbm || emp.nuptk || '-',
      position: prof.structuralRoleLabel,
      employmentStatus: emp.employmentStatus || '-',
      cutoffStart: '2026-07-29',
      cutoffEnd: '2026-08-28',
      status: 'Ditransfer Bank',
      updatedAt: nowIso,
      ...calc
    };
    updates[`finance/salaries/${recId}`] = salRec;
    augSalaries[recId] = salRec;
    if (calc.salaryGroup === 'ummi') sumUmmi += calc.netSalary;
    else sumGtk += calc.netSalary;
    sumDed += calc.totalDeductions;
    sumEkstra += calc.ekstraHonor + calc.tahfidzHonor;
    totalNet += calc.netSalary;
  });
  const extGrouped = {};
  augEkstraLines.filter((l) => !l.isInternalMain && l.totalAmount > 0).forEach((l) => {
    const key = l.empId || l.personId;
    if (!key) return;
    if (!extGrouped[key]) {
      extGrouped[key] = {
        id: `${periodKey}__${key}`,
        periodKey,
        month: periodKey,
        empId: key,
        employeeId: l.userId || key,
        userId: l.userId || '',
        name: l.personName,
        nbm: '-',
        position: `Pembina ${l.activityName}`,
        employmentStatus: 'Pembina Eksternal',
        salaryGroup: 'ekskul',
        golongan: '-',
        functionalSalary: 0,
        structuralSalary: 0,
        overloadSalary: 0,
        healthAllowance: 0,
        familyAllowance: 0,
        presentDays: 0,
        onTimeDays: 0,
        transportTotal: 0,
        onTimeTotal: 0,
        uigDeduction: 0,
        bpjsDeduction: 0,
        installmentDeduction: 0,
        otherDeduction: 0,
        totalDeductions: 0,
        ekstraHonor: 0,
        tahfidzHonor: 0,
        grossSalary: 0,
        netSalary: 0,
        basicSalary: 0,
        functionalAllowance: 0,
        teachingAllowance: 0,
        deductions: 0,
        cutoffStart: '2026-07-29',
        cutoffEnd: '2026-08-28',
        status: 'Ditransfer Bank',
        updatedAt: nowIso
      };
    }
    if (l.payrollTargetColumn === 'tahfidz') extGrouped[key].tahfidzHonor += Number(l.totalAmount || 0);
    else extGrouped[key].ekstraHonor += Number(l.totalAmount || 0);
    extGrouped[key].teachingAllowance += Number(l.totalAmount || 0);
    extGrouped[key].grossSalary += Number(l.totalAmount || 0);
    extGrouped[key].netSalary += Number(l.totalAmount || 0);
  });
  let sumExtEkstra = 0;
  Object.values(extGrouped).forEach((rec) => {
    updates[`finance/salaries/${rec.id}`] = rec;
    sumExtEkstra += rec.netSalary;
  });
  updates[`finance/payroll_periods/${periodKey}`] = {
    periodKey,
    monthLabel: 'Agustus 2026',
    cutoffStart: '2026-07-29',
    cutoffEnd: '2026-08-28',
    status: 'Ditransfer Bank',
    totalGtk: sumGtk,
    totalUmmi: sumUmmi,
    totalEkskulExternal: sumExtEkstra,
    totalDeductions: sumDed,
    totalEkstra: sumEkstra + sumExtEkstra,
    totalNet: totalNet + sumExtEkstra,
    employeeCount: Object.keys(profiles).length + Object.keys(extGrouped).length,
    ekstraLines: augEkstraLines,
    updatedAt: nowIso
  };
  await db.ref().update(updates);
  console.log('✅ Migrasi Payroll SSOT selesai!');
  console.log('   - Profil Gaji Pegawai:', Object.keys(profiles).length);
  console.log('   - Penerima Eksternal:', Object.keys(externalPayees).length);
  console.log('   - Penugasan Ko-Ekskul:', Object.keys(ekstraAssignments).length);
  console.log('   - Arsip Periode 2026-08: GTK =', sumGtk, '| Ummi =', sumUmmi, '| Grand Net =', totalNet);
  process.exit(0);
}
migrate().catch((err) => {
  console.error('❌ Migrasi gagal:', err);
  process.exit(1);
});
