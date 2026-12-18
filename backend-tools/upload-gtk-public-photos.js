const { createRequire } = require('module');
const path = require('path');
const fs = require('fs');
const req = createRequire(path.resolve(__dirname, 'deploy-rules.js'));
const { initializeApp, cert } = req('firebase-admin/app');
const { getDatabase } = req('firebase-admin/database');
const ssot = require('../login/public/assets/js/ssot-shared.js');
const sa = require('./keys/musada-sd-firebase-adminsdk-fbsvc-8d4c0805ce.json');
const UPLOAD_URL = 'https://script.google.com/macros/s/AKfycbxk4PM_VNZt__dwfXuk5v3pI366vHDFG31HZNx2t_4jpmomd-2aUXgKkEHimB8DfJQcrg/exec';
const app = initializeApp({
  credential: cert(sa),
  databaseURL: 'https://musada-sd-default-rtdb.firebaseio.com'
});
const db = getDatabase(app);
function cleanSlug(raw = '') {
  return String(raw || '')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/-(s-pd-i|s-pd|m-pd|s-e|s-tr-t|s-sos|s-ag|m-ag|s-si|m-si|s-kom|s-sn|s-t|s-h-i|s-h|s-hum|a-md|gr)+$/gi, '')
    .replace(/[^a-z0-9]/g, '');
}
function getMimeType(fileName = '') {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}
async function uploadToDrive(filePath, empId) {
  const fileName = `public_${empId}_${Date.now()}${path.extname(filePath).toLowerCase() || '.webp'}`;
  const mimeType = getMimeType(filePath);
  const fileData = fs.readFileSync(filePath).toString('base64');
  const params = new URLSearchParams();
  params.append('action', 'upload');
  params.append('fileName', fileName);
  params.append('mimeType', mimeType);
  params.append('fileData', fileData);
  params.append('folderKey', 'gtk_public');
  const res = await fetch(UPLOAD_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: params.toString()
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (err) {
    throw new Error(`Invalid Drive response: ${text.slice(0, 120)}`);
  }
  if (!json || json.status !== 'success' || !json.fileUrl) {
    throw new Error(json?.message || 'Upload gagal di Apps Script');
  }
  return ssot.normalizePublicImageUrl(json.fileUrl, 400, json.fileUrl);
}
async function run() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run');
  const isForce = args.includes('--force');
  const dirArgIdx = args.indexOf('--dir');
  if (dirArgIdx === -1 || !args[dirArgIdx + 1]) {
    throw new Error('Sertakan parameter --dir <folder_foto>, misalnya: node backend-tools/upload-gtk-public-photos.js --dir ./foto-gtk');
  }
  const sourceDir = path.resolve(process.cwd(), args[dirArgIdx + 1]);
  if (!fs.existsSync(sourceDir)) {
    throw new Error(`Folder foto tidak ditemukan: ${sourceDir}`);
  }
  const files = fs.readdirSync(sourceDir).filter((f) => /\.(webp|jpe?g|png)$/i.test(f));
  const fileBySlug = new Map();
  files.forEach((f) => {
    fileBySlug.set(cleanSlug(f), f);
  });
  const aliasOverrides = {
    EMP_AISYAH_HANI_SULAIMAN: 'aisyah-hani-sulaiman.webp',
    EMP_FUAIDA_RAHMAH: 'fuaidah-rochmah.webp',
    EMP_MUHAMMAD_NIAM_AGUSTIAN: 'm-niam-agustian-s-pd.webp'
  };
  const [dirSnap, pubSnap] = await Promise.all([
    db.ref('personnel/directory').once('value'),
    db.ref('public/gtk').once('value')
  ]);
  const dirMap = dirSnap.val() || {};
  const pubMap = pubSnap.val() || {};
  const tasks = [];
  Object.entries(dirMap).forEach(([empId, emp]) => {
    if (!emp || emp.status === 'Nonaktif') return;
    const currentUrl = String(emp.publicPhotoURL || '');
    if (!isForce && currentUrl.startsWith('https://')) return;
    const cleanName = ssot.cleanPersonName(emp.name || '');
    const cleanUid = ssot.cleanPersonName(String(emp.userId || '').replace(/^GTK_/i, '').replace(/_/g, ' '));
    let matchedFile = '';
    if (aliasOverrides[empId] && files.includes(aliasOverrides[empId])) {
      matchedFile = aliasOverrides[empId];
    } else if (fileBySlug.has(cleanName)) {
      matchedFile = fileBySlug.get(cleanName);
    } else if (cleanUid && fileBySlug.has(cleanUid)) {
      matchedFile = fileBySlug.get(cleanUid);
    } else {
      const prefix = cleanName.length >= 8 ? cleanName.slice(0, 10) : '';
      if (prefix) {
        const hit = files.find((f) => cleanSlug(f).startsWith(prefix));
        if (hit) matchedFile = hit;
      }
    }
    if (matchedFile) {
      tasks.push({ empId, emp, fileName: matchedFile, filePath: path.join(sourceDir, matchedFile) });
    }
  });
  console.log(`Ditemukan ${tasks.length} GTK yang siap diunggah ke Google Drive (${isDryRun ? 'DRY-RUN' : 'LIVE UPLOAD'}).`);
  if (isDryRun) {
    tasks.forEach((t) => console.log(`- ${t.empId} (${t.emp.name}) <= ${t.fileName}`));
    process.exit(0);
  }
  let uploaded = 0;
  let failed = 0;
  for (const t of tasks) {
    try {
      const publicUrl = await uploadToDrive(t.filePath, t.empId);
      const updates = {};
      const nowIso = new Date().toISOString();
      updates[`personnel/directory/${t.empId}/publicPhotoURL`] = publicUrl;
      updates[`personnel/directory/${t.empId}/updatedAt`] = nowIso;
      if (t.emp.userId) {
        updates[`users/${t.emp.userId}/publicPhotoURL`] = publicUrl;
      }
      if (pubMap[t.empId]) {
        updates[`public/gtk/${t.empId}/foto`] = publicUrl;
        updates[`public/gtk/${t.empId}/updatedAt`] = nowIso;
      }
      await db.ref().update(updates);
      uploaded++;
      console.log(`[${uploaded}/${tasks.length}] OK: ${t.empId} (${t.emp.name}) => ${publicUrl}`);
    } catch (err) {
      failed++;
      console.error(`[GAGAL] ${t.empId} (${t.emp.name}): ${err.message}`);
    }
  }
  console.log(`Selesai! Berhasil diunggah: ${uploaded}, Gagal: ${failed}`);
  process.exit(failed > 0 ? 1 : 0);
}
run().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});