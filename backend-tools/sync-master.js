const path = require('path');
const { initializeApp, cert } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const { getAuth } = require('firebase-admin/auth');
const core = require('./ssot-core');
const serviceAccount = require('./keys/musada-sd-firebase-adminsdk-fbsvc-8d4c0805ce.json');
const app = initializeApp({
  credential: cert(serviceAccount),
  databaseURL: 'https://musada-sd-default-rtdb.firebaseio.com'
});
const db = getDatabase(app);
const auth = getAuth(app);
const args = process.argv.slice(2);
const isApply = args.includes('--apply');
const repairOnly = args.includes('--repair-only');
const onlyArg = (args.find((a) => a.startsWith('--only=')) || '').split('=')[1] || '';
async function chunkedUpdate(updates, chunkSize = 400) {
  const entries = Object.entries(updates);
  for (let i = 0; i < entries.length; i += chunkSize) {
    const chunk = Object.fromEntries(entries.slice(i, i + chunkSize));
    await db.ref().update(chunk);
  }
}
async function ensureAuthAccount(uid, email, displayName, password = 'Password123!') {
  try {
    await auth.getUser(uid);
    return 'exists';
  } catch (e) {
    if (e.code !== 'auth/user-not-found') throw e;
  }
  try {
    await auth.getUserByEmail(email);
    return 'email_exists';
  } catch (e) {
    if (e.code !== 'auth/user-not-found') throw e;
  }
  await auth.createUser({
    uid,
    email,
    password: password || 'Password123!',
    displayName: displayName || uid
  });
  return 'created';
}
async function run() {
  console.log(`=== SINKRONISASI SSOT TERPADU (${isApply ? 'APPLY MODE' : 'DRY-RUN MODE'}) ===`);
  const rootSnap = await db.ref().once('value');
  const root = rootSnap.val() || {};
  const students = root.students || {};
  const users = root.users || {};
  const classes = root.classes || {};
  const ummiClasses = root.ummi_classes || {};
  const directory = (root.personnel && root.personnel.directory) || {};
  const libMembers = (root.library && root.library.members) || {};
  const publicGtk = (root.public && root.public.gtk) || {};
  const updates = {};
  const authQueue = [];
  const stats = { studentsNew: 0, studentsUpdated: 0, gtkNew: 0, gtkUpdated: 0, repairedLinks: 0 };
  if (!repairOnly && (!onlyArg || onlyArg === 'students')) {
    const siswaRows = core.parseTsvFile(path.join(__dirname, 'data', 'data-siswa.tsv'));
    const classByName = {};
    Object.entries(classes).forEach(([cid, c]) => {
      if (c && c.name) classByName[c.name.trim().toLowerCase()] = cid;
      classByName[cid.toLowerCase()] = cid;
    });
    const studentByNisn = {};
    Object.entries(students).forEach(([sid, s]) => {
      if (s && s.nisn) studentByNisn[String(s.nisn).trim()] = sid;
    });
    const spmbRegs = root.spmb_registrations || {};
    let maxNis = 996;
    Object.values(spmbRegs).forEach((r) => {
      const n = parseInt(r && r.nis, 10);
      if (!isNaN(n) && n > maxNis) maxNis = n;
    });
    Object.values(students).forEach((s) => {
      const n = parseInt(s && s.nis, 10);
      if (!isNaN(n) && n > maxNis) maxNis = n;
    });
    for (const row of siswaRows) {
      const name = core.findCol(row, 'NAMA', 'Nama Lengkap', 'Nama Siswa');
      const rawNis = core.findCol(row, 'NO INDUK', 'NIS');
      const nisn = core.findCol(row, 'NISN');
      const rawClass = core.findCol(row, 'KELAS/ROMBEL', 'KELAS');
      const rawGender = core.findCol(row, 'JENIS KELAMIN', 'L/P', 'JK').toUpperCase();
      const birthDate = core.findCol(row, 'TANGGAL LAHIR', 'Tanggal Lahir', 'birthDate');
      if (!name || name.toLowerCase() === 'nama' || !rawNis) continue;
      const cleanNis = core.normalizeNis(rawNis);
      const sid = (nisn && studentByNisn[nisn]) || core.getStudentUid(cleanNis);
      const existing = students[sid] || null;
      const classId = classByName[rawClass.toLowerCase()] || (rawClass ? ('CLASS_' + rawClass.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').toUpperCase()) : (existing?.classId || ''));
      const gender = rawGender.startsWith('P') ? 'P' : (rawGender.startsWith('L') ? 'L' : (existing?.gender || 'L'));
      const n = parseInt(cleanNis, 10);
      if (!isNaN(n) && n > maxNis) maxNis = n;
      if (!existing) {
        stats.studentsNew++;
        const stuPayload = {
          name,
          nis: cleanNis,
          nisn: nisn || '',
          birthDate: birthDate || '',
          classId,
          parentId: sid,
          gender,
          status: 'Aktif',
          isActive: true,
          updatedAt: new Date().toISOString()
        };
        updates[`students/${sid}`] = stuPayload;
        updates[`users/${sid}`] = {
          name,
          role: 'ortu',
          isActive: true,
          nis: cleanNis,
          studentId: sid,
          email: core.getStudentEmail(cleanNis),
          createdAt: Date.now()
        };
        if (classId) {
          if (!classes[classId] && rawClass) updates[`classes/${classId}/name`] = rawClass;
          updates[`classes/${classId}/students/${sid}`] = true;
        }
        const libPayload = core.buildLibraryMember('Siswa', stuPayload, sid, classes);
        Object.entries(libPayload).forEach(([k, v]) => {
          updates[`library/members/${cleanNis}/${k}`] = v;
        });
        authQueue.push({
          uid: sid,
          email: core.getStudentEmail(cleanNis),
          name,
          password: core.getStudentDefaultPassword(birthDate, cleanNis)
        });
      } else if (existing.name !== name || (nisn && existing.nisn !== nisn) || (classId && existing.classId !== classId) || existing.gender !== gender) {
        stats.studentsUpdated++;
        const updatedStu = {
          ...existing,
          name,
          nis: cleanNis,
          nisn: nisn || existing.nisn || '',
          classId: classId || existing.classId,
          gender
        };
        updates[`students/${sid}`] = updatedStu;
        if (existing.classId && classId && existing.classId !== classId) {
          updates[`classes/${existing.classId}/students/${sid}`] = null;
        }
        if (classId) updates[`classes/${classId}/students/${sid}`] = true;
        const pUid = existing.parentId || sid;
        updates[`users/${pUid}/name`] = name;
        const libPayload = core.buildLibraryMember('Siswa', updatedStu, sid, classes);
        Object.entries(libPayload).forEach(([k, v]) => {
          updates[`library/members/${cleanNis}/${k}`] = v;
        });
      }
    }
    updates['settings/lastNis'] = maxNis;
  }
  if (!repairOnly && (!onlyArg || onlyArg === 'gtk')) {
    const guruRows = core.parseTsvFile(path.join(__dirname, 'data', 'data-guru.tsv'));
    const userByClean = {};
    Object.entries(users).forEach(([uid, u]) => {
      if (u && u.role !== 'ortu' && u.name) userByClean[core.cleanPersonName(u.name)] = { id: uid, ...u };
    });
    const dirByClean = {};
    Object.entries(directory).forEach(([empId, d]) => {
      if (d && d.name) dirByClean[core.cleanPersonName(d.name)] = { id: empId, ...d };
    });
    for (const row of guruRows) {
      const name = core.findCol(row, 'Nama', 'Nama Lengkap');
      if (!name || name.toLowerCase() === 'nama') continue;
      const jabatan = core.findCol(row, 'Jabatan', 'Posisi / Tugas Mengajar') || 'Guru';
      const genderRaw = core.findCol(row, 'Jenis Kelamin', 'JK', 'L/P').toUpperCase();
      const gender = genderRaw.startsWith('P') ? 'P' : (genderRaw.startsWith('L') ? 'L' : '');
      const rawAssign = core.findCol(row, 'Tugas Tambahan');
      const cleanName = core.cleanPersonName(name);
      const existingUser = userByClean[cleanName] || null;
      const existingEmp = dirByClean[cleanName] || null;
      const uid = existingUser?.id || core.getGtkUid(name);
      const empId = existingEmp?.id || core.getGtkEmpId(uid);
      let role = existingUser?.role || 'guru';
      if (!existingUser) {
        if (jabatan === 'Tenaga Kependidikan') role = 'tendik';
        else if (jabatan === 'Kepala Sekolah') role = 'kepsek';
        else if (jabatan === 'Guru Ekstrakurikuler') role = 'guruEkskul';
        else if (jabatan === 'Guru UMMI') role = 'guruUmmi';
      }
      const assignments = rawAssign && rawAssign !== '-' ? rawAssign.split(',').map((s) => s.trim()).filter(Boolean) : (existingUser?.assignments || []);
      const unitFlags = {};
      assignments.forEach((a) => {
        const key = a.replace(/[.$#\[\]\/]/g, '_');
        unitFlags[key] = true;
        if (key.startsWith('GURU_EKSTRA_')) unitFlags.GURU_EKSTRA = true;
        if (key.startsWith('GURU_KELAS_')) unitFlags.GURU_KELAS = true;
      });
      if (!existingUser || !existingEmp || existingUser.name !== name || existingUser.jabatan !== jabatan) {
        if (!existingUser && !existingEmp) stats.gtkNew++;
        else stats.gtkUpdated++;
        const email = existingUser?.email || core.getDefaultEmailFromUid(uid);
        const userPayload = {
          ...(existingUser || {}),
          name,
          email,
          role,
          jabatan,
          position: jabatan,
          gender: gender || existingUser?.gender || '',
          assignments,
          unitFlags: Object.keys(unitFlags).length ? unitFlags : null,
          isActive: true
        };
        delete userPayload.id;
        delete userPayload.teachingRole;
        if (!existingUser) userPayload.createdAt = Date.now();
        updates[`users/${uid}`] = userPayload;
        const empPayload = {
          ...(existingEmp || {}),
          id: empId,
          name,
          position: jabatan,
          gender: gender || existingEmp?.gender || '',
          email: existingEmp?.email || email,
          userId: uid,
          status: existingEmp?.status || 'Aktif',
          updatedAt: new Date().toISOString()
        };
        updates[`personnel/directory/${empId}`] = empPayload;
        updates[`public/gtk/${empId}`] = core.buildGtkPublicRecord(empId, empPayload, { ...userPayload, id: uid });
        const libPayload = core.buildLibraryMember('GTK', { ...userPayload, ...empPayload }, uid);
        if (libPayload.code) {
          Object.entries(libPayload).forEach(([k, v]) => {
            updates[`library/members/${libPayload.code}/${k}`] = v;
          });
        }
        if (!existingUser) authQueue.push({ uid, email, name });
      }
    }
  }
  Object.entries(students).forEach(([sid, s]) => {
    if (!s) return;
    const isActive = s.isActive !== false && s.status !== 'Nonaktif' && s.status !== 'Lulus' && s.classId !== 'ALUMNI';
    if (isActive && s.classId && classes[s.classId] && (!classes[s.classId].students || classes[s.classId].students[sid] !== true)) {
      updates[`classes/${s.classId}/students/${sid}`] = true;
      stats.repairedLinks++;
    }
    if (isActive && s.ummiClassId && ummiClasses[s.ummiClassId] && (!ummiClasses[s.ummiClassId].students || ummiClasses[s.ummiClassId].students[sid] !== true)) {
      updates[`ummi_classes/${s.ummiClassId}/students/${sid}`] = true;
      stats.repairedLinks++;
    }
    const cleanNis = core.normalizeNis(s.nis || sid.replace(/^SISWA_/, ''));
    if (cleanNis && !libMembers[cleanNis]) {
      const libPayload = core.buildLibraryMember('Siswa', s, sid, classes);
      Object.entries(libPayload).forEach(([k, v]) => {
        updates[`library/members/${cleanNis}/${k}`] = v;
      });
      stats.repairedLinks++;
    }
  });
  Object.entries(directory).forEach(([empId, d]) => {
    if (!d) return;
    if (d.status === 'Nonaktif') {
      if (publicGtk[empId]) {
        updates[`public/gtk/${empId}`] = null;
        stats.repairedLinks++;
      }
      return;
    }
    if (!publicGtk[empId]) {
      const linkedUser = d.userId && users[d.userId] ? { id: d.userId, ...users[d.userId] } : null;
      updates[`public/gtk/${empId}`] = core.buildGtkPublicRecord(empId, d, linkedUser);
      stats.repairedLinks++;
    }
  });
  console.log('Ringkasan:', stats);
  console.log(`Total path RTDB yang akan diperbarui: ${Object.keys(updates).length}`);
  console.log(`Akun Firebase Auth baru yang perlu dibuat: ${authQueue.length}`);
  if (!isApply) {
    console.log('Mode DRY-RUN selesai. Jalankan dengan --apply untuk menerapkan ke Firebase.');
    process.exit(0);
  }
  if (Object.keys(updates).length) {
    await chunkedUpdate(updates);
    console.log('Update RTDB selesai.');
  }
  for (const item of authQueue) {
    try {
      const status = await ensureAuthAccount(item.uid, item.email, item.name, item.password);
      console.log(`[AUTH ${status}] ${item.uid} -> ${item.email}`);
    } catch (err) {
      console.error(`[AUTH ERROR] ${item.uid}:`, err.message);
    }
  }
  await db.ref('it_admin/sync_logs').push({
    date: new Date().toISOString().slice(0, 10),
    type: 'CLI Sync Master SSOT',
    records: stats.studentsNew + stats.studentsUpdated + stats.gtkNew + stats.gtkUpdated + stats.repairedLinks,
    status: 'Berhasil',
    notes: `Baru: ${stats.studentsNew} siswa, ${stats.gtkNew} GTK; Update: ${stats.studentsUpdated} siswa, ${stats.gtkUpdated} GTK; Repair: ${stats.repairedLinks}`,
    createdAt: Date.now()
  });
  console.log('Sinkronisasi SSOT terpadu selesai!');
  process.exit(0);
}
run().catch((err) => {
  console.error('Gagal sinkronisasi SSOT:', err);
  process.exit(1);
});