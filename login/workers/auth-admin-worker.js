const DEFAULT_PROJECT_ID = 'musada-sd';
const DEFAULT_DB_URL = 'https://musada-sd-default-rtdb.firebaseio.com';
const TOKEN_SCOPE = 'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email';
function normalizeNis(rawNis = '') {
  const clean = String(rawNis || '').trim();
  if (!clean) return '';
  return /^\d+$/.test(clean) ? clean.padStart(4, '0') : clean;
}
function getStudentEmail(nis = '') {
  const clean = normalizeNis(nis);
  return clean ? `siswa${clean.toLowerCase()}@musada.sch.id` : '';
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
      const yFirst = Number(raw.slice(0, 4));
      if (yFirst >= 1990 && yFirst <= 2099) {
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
const ALLOWED_ADMIN_UNITS = new Set([
  'TIM_IT',
  'WAKA_HUMAS_PERSONALIA',
  'STAF_HUMAS_PERSONALIA',
  'WAKA_KURIKULUM',
  'STAF_KURIKULUM',
  'WAKA_KESISWAAN',
  'STAF_KESISWAAN'
]);
let cachedToken = '';
let cachedTokenExp = 0;
function getCorsHeaders(origin) {
  const allowOrigin = origin && /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/.test(origin) ? origin : '*';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
    'Access-Control-Max-Age': '86400'
  };
}
function jsonResponse(statusCode, body, request) {
  const origin = request ? request.headers.get('Origin') : '';
  return new Response(JSON.stringify(body), {
    status: statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...getCorsHeaders(origin)
    }
  });
}
function base64UrlEncodeBytes(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function base64UrlEncodeStr(str) {
  return base64UrlEncodeBytes(new TextEncoder().encode(str));
}
function pemToArrayBuffer(pem) {
  let raw = String(pem || '').trim();
  if (raw.startsWith('{') && raw.includes('private_key')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.private_key) raw = String(parsed.private_key);
    } catch (_) {}
  }
  raw = raw.replace(/^["']+|["',]+$/g, '').replace(/\\r/g, '').replace(/\\n/g, '\n');
  const stripped = raw
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .replace(/[^A-Za-z0-9+/=]/g, '');
  if (!stripped || stripped.length < 32) {
    throw new Error('Format FIREBASE_PRIVATE_KEY pada Worker Secrets tidak valid atau kosong.');
  }
  const padded = stripped.length % 4 === 0 ? stripped : stripped + '='.repeat(4 - (stripped.length % 4));
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
async function getGoogleAccessToken(env) {
  const nowSec = Math.floor(Date.now() / 1000);
  if (cachedToken && nowSec < cachedTokenExp - 120) {
    return cachedToken;
  }
  const clientEmail = String((env && env.FIREBASE_CLIENT_EMAIL) || '').trim().replace(/^["']+|["',]+$/g, '');
  const privateKey = String((env && env.FIREBASE_PRIVATE_KEY) || '').trim();
  if (!clientEmail || !privateKey) {
    throw new Error('FIREBASE_CLIENT_EMAIL atau FIREBASE_PRIVATE_KEY belum dikonfigurasi pada Worker Secrets.');
  }
  const header = base64UrlEncodeStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncodeStr(JSON.stringify({
    iss: clientEmail,
    scope: TOKEN_SCOPE,
    aud: 'https://oauth2.googleapis.com/token',
    iat: nowSec,
    exp: nowSec + 3600
  }));
  const unsignedJwt = `${header}.${claim}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(privateKey),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsignedJwt));
  const jwt = `${unsignedJwt}.${base64UrlEncodeBytes(new Uint8Array(signature))}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${encodeURIComponent(jwt)}`
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'Gagal mendapatkan access token Google.');
  }
  cachedToken = data.access_token;
  cachedTokenExp = nowSec + (Number(data.expires_in) || 3600);
  return cachedToken;
}
function getEnvConfig(env) {
  return {
    projectId: (env && env.FIREBASE_PROJECT_ID) || DEFAULT_PROJECT_ID,
    dbUrl: ((env && env.FIREBASE_DATABASE_URL) || DEFAULT_DB_URL).replace(/\/$/, '')
  };
}
async function rtdbRequest(dbUrl, accessToken, path, method = 'GET', body = undefined) {
  const cleanPath = String(path || '').replace(/^\/+/, '');
  const url = `${dbUrl}/${cleanPath}.json?access_token=${encodeURIComponent(accessToken)}`;
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const text = await res.text();
  let parsed = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch (_) {
    parsed = text;
  }
  if (!res.ok) {
    throw new Error((parsed && parsed.error) || `RTDB HTTP ${res.status}`);
  }
  return parsed;
}
async function identityRequest(projectId, accessToken, endpoint, body) {
  const url = `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/${endpoint}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `IdentityToolkit HTTP ${res.status}`;
    const err = new Error(msg);
    err.code = msg;
    throw err;
  }
  return data;
}
async function lookupAuthUser(projectId, accessToken, { uid, email, idToken }) {
  const body = {};
  if (uid) body.localId = [uid];
  if (email) body.email = [email];
  if (idToken) body.idToken = idToken;
  const data = await identityRequest(projectId, accessToken, 'accounts:lookup', body);
  return (data.users && data.users[0]) || null;
}
async function verifyCallerAuthorization(request, env, accessToken, requireStrictAdmin = false) {
  const authHeader = request.headers.get('Authorization') || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!idToken) {
    throw new Error('UNAUTHORIZED: Token otentikasi tidak ditemukan.');
  }
  const { projectId, dbUrl } = getEnvConfig(env);
  const callerAuth = await lookupAuthUser(projectId, accessToken, { idToken });
  if (!callerAuth || !callerAuth.localId) {
    throw new Error('UNAUTHORIZED: Token otentikasi tidak valid.');
  }
  const callerUser = await rtdbRequest(dbUrl, accessToken, `users/${callerAuth.localId}`, 'GET');
  if (!callerUser) {
    throw new Error('FORBIDDEN: Profil pengguna tidak ditemukan.');
  }
  const isAdmin = callerUser.role === 'admin';
  const unitFlags = callerUser.unitFlags || {};
  const assignments = Array.isArray(callerUser.assignments) ? callerUser.assignments : [];
  const isStrictIt = isAdmin || unitFlags.TIM_IT === true || assignments.includes('TIM_IT');
  if (requireStrictAdmin) {
    if (!isStrictIt) throw new Error('FORBIDDEN: Hanya Admin atau Tim IT yang diizinkan.');
    return { uid: callerAuth.localId, user: callerUser };
  }
  const hasAllowedUnit = Object.keys(unitFlags).some((k) => unitFlags[k] === true && ALLOWED_ADMIN_UNITS.has(k)) || assignments.some((a) => ALLOWED_ADMIN_UNITS.has(a));
  if (!isAdmin && !hasAllowedUnit) {
    throw new Error('FORBIDDEN: Anda tidak memiliki izin mengelola akun.');
  }
  return { uid: callerAuth.localId, user: callerUser };
}
function isValidCustomUid(uid) {
  return typeof uid === 'string' && /^[A-Za-z0-9_]{3,64}$/.test(uid);
}
async function createAuthAccountWithUid(projectId, accessToken, { uid, email, password, displayName }) {
  if (uid) {
    const byUid = await lookupAuthUser(projectId, accessToken, { uid }).catch(() => null);
    if (byUid) {
      return { uid: byUid.localId, email: byUid.email || email, alreadyExists: true };
    }
  }
  const byEmail = await lookupAuthUser(projectId, accessToken, { email }).catch(() => null);
  if (byEmail) {
    return { uid: byEmail.localId, email: byEmail.email || email, alreadyExists: true };
  }
  const payload = {
    email,
    password: password || 'Password123!',
    displayName: displayName || '',
    emailVerified: false
  };
  if (uid && isValidCustomUid(uid)) {
    payload.localId = uid;
  }
  const created = await identityRequest(projectId, accessToken, 'accounts', payload);
  return {
    uid: created.localId,
    email: created.email || email,
    alreadyExists: false
  };
}
async function handleCreateUser(request, env, body) {
  const accessToken = await getGoogleAccessToken(env);
  await verifyCallerAuthorization(request, env, accessToken, false);
  const { projectId } = getEnvConfig(env);
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || 'Password123!');
  const displayName = String(body.displayName || '').trim();
  const uid = body.uid ? String(body.uid).trim() : '';
  if (!email || !email.includes('@')) {
    return jsonResponse(400, { status: 'error', message: 'Email tidak valid.' }, request);
  }
  if (password.length < 6) {
    return jsonResponse(400, { status: 'error', message: 'Password minimal 6 karakter.' }, request);
  }
  if (uid && !isValidCustomUid(uid)) {
    return jsonResponse(400, { status: 'error', message: 'Format UID tidak valid.' }, request);
  }
  const res = await createAuthAccountWithUid(projectId, accessToken, { uid, email, password, displayName });
  return jsonResponse(200, { status: 'success', ...res }, request);
}
async function handleDeleteUser(request, env, body) {
  const accessToken = await getGoogleAccessToken(env);
  await verifyCallerAuthorization(request, env, accessToken, false);
  const { projectId } = getEnvConfig(env);
  const uidInput = String(body.uid || '').trim();
  const emailInput = String(body.email || '').trim().toLowerCase();
  if (!uidInput && !emailInput) {
    return jsonResponse(400, { status: 'error', message: 'uid atau email wajib diisi.' }, request);
  }
  const existing = await lookupAuthUser(projectId, accessToken, uidInput ? { uid: uidInput } : { email: emailInput }).catch(() => null);
  if (!existing || !existing.localId) {
    return jsonResponse(200, { status: 'success', deleted: false, reason: 'not_found' }, request);
  }
  await identityRequest(projectId, accessToken, 'accounts:delete', { localId: existing.localId });
  return jsonResponse(200, { status: 'success', deleted: true, uid: existing.localId }, request);
}
async function handleRegisterSpmb(request, env, body) {
  const payload = body && typeof body.payload === 'object' ? { ...body.payload } : {};
  const namaSiswa = String(payload.nama_siswa || payload.nama_lengkap || '').trim();
  const nik = String(payload.nik || '').trim();
  const nisn = String(payload.nisn || '').trim();
  const emailOrangtua = String(payload.email_orangtua || '').trim();
  if (!namaSiswa) {
    return jsonResponse(400, { status: 'error', message: 'Nama siswa wajib diisi.' }, request);
  }
  if (nik.length !== 16) {
    return jsonResponse(400, { status: 'error', message: 'NIK harus berisi 16 digit angka.' }, request);
  }
  if (!nisn && !emailOrangtua) {
    return jsonResponse(400, { status: 'error', message: 'Harap isi minimal salah satu: NISN atau Email Orang Tua.' }, request);
  }
  const accessToken = await getGoogleAccessToken(env);
  const { projectId, dbUrl } = getEnvConfig(env);
  const [spmbVal, stuVal, lastNisVal] = await Promise.all([
    rtdbRequest(dbUrl, accessToken, 'spmb_registrations', 'GET'),
    rtdbRequest(dbUrl, accessToken, 'students', 'GET'),
    rtdbRequest(dbUrl, accessToken, 'settings/lastNis', 'GET')
  ]);
  let maxNis = Math.max(parseInt(lastNisVal, 10) || 0, 996);
  Object.values(spmbVal || {}).forEach((r) => {
    const n = parseInt(r && r.nis, 10);
    if (!isNaN(n) && n > maxNis) maxNis = n;
  });
  Object.values(stuVal || {}).forEach((s) => {
    const n = parseInt(s && s.nis, 10);
    if (!isNaN(n) && n > maxNis) maxNis = n;
  });
  let nextNum = maxNis + 1;
  let nextNisStr = String(nextNum).padStart(4, '0');
  let uid = `SISWA_${nextNisStr}`;
  let emailLogin = getStudentEmail(nextNisStr);
  for (let attempt = 0; attempt < 15; attempt++) {
    const [existingByUid, existingByEmail, existingStudent] = await Promise.all([
      lookupAuthUser(projectId, accessToken, { uid }).catch(() => null),
      lookupAuthUser(projectId, accessToken, { email: emailLogin }).catch(() => null),
      rtdbRequest(dbUrl, accessToken, `students/${uid}`, 'GET').catch(() => null)
    ]);
    if (!existingByUid && !existingByEmail && !existingStudent) break;
    nextNum += 1;
    nextNisStr = String(nextNum).padStart(4, '0');
    uid = `SISWA_${nextNisStr}`;
    emailLogin = getStudentEmail(nextNisStr);
  }
  const birthDate = String(payload.tanggal_lahir || payload.birthDate || '').trim();
  const initialPassword = getStudentDefaultPassword(birthDate, nextNisStr);
  const created = await identityRequest(projectId, accessToken, 'accounts', {
    localId: uid,
    email: emailLogin,
    password: initialPassword,
    displayName: namaSiswa,
    emailVerified: false
  });
  const officialUid = created.localId || uid;
  payload.nama_lengkap = namaSiswa;
  payload.nis = nextNisStr;
  payload.status = 'Calon Siswa';
  payload.isPraSd = true;
  payload.parentId = officialUid;
  payload.registrationTrack = payload.jalur || payload.registrationTrack || 'Reguler';
  payload.timestamp = Date.now();
  await Promise.all([
    rtdbRequest(dbUrl, accessToken, 'spmb_registrations', 'POST', payload),
    rtdbRequest(dbUrl, accessToken, `users/${officialUid}`, 'PUT', {
      name: namaSiswa,
      role: 'ortu',
      isActive: true,
      isPraSd: true,
      status: 'Calon Siswa',
      nis: nextNisStr,
      studentId: officialUid,
      birthDate,
      email: emailLogin,
      emailOrangtua: payload.email_orangtua || '',
      phone: payload.telepon_orangtua || payload.wa_orangtua || '',
      registrationTrack: payload.registrationTrack,
      spmbData: payload,
      createdAt: Date.now()
    }),
    rtdbRequest(dbUrl, accessToken, 'settings/lastNis', 'PUT', nextNum)
  ]);
  return jsonResponse(200, {
    status: 'success',
    uid: officialUid,
    nis: nextNisStr,
    email: emailLogin,
    defaultPassword: initialPassword,
    nama_siswa: namaSiswa
  }, request);
}
async function handleNormalizeUid(request, env, body) {
  const accessToken = await getGoogleAccessToken(env);
  await verifyCallerAuthorization(request, env, accessToken, true);
  const { projectId, dbUrl } = getEnvConfig(env);
  const targetUid = String(body.targetUid || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const oldUidInput = String(body.oldUid || '').trim();
  const password = String(body.password || 'Password123!');
  if (!isValidCustomUid(targetUid)) {
    return jsonResponse(400, { status: 'error', message: 'targetUid tidak valid.' }, request);
  }
  const existingAuth = await lookupAuthUser(projectId, accessToken, email ? { email } : { uid: oldUidInput }).catch(() => null);
  const oldUid = (existingAuth && existingAuth.localId) || oldUidInput;
  if (!oldUid) {
    return jsonResponse(404, { status: 'error', message: 'Akun sumber tidak ditemukan di Firebase Auth.' }, request);
  }
  if (oldUid === targetUid) {
    return jsonResponse(200, { status: 'success', oldUid, newUid: targetUid, alreadyNormalized: true }, request);
  }
  const accountEmail = (existingAuth && existingAuth.email) || email;
  const displayName = String(body.displayName || (existingAuth && existingAuth.displayName) || '').trim();
  if (existingAuth) {
    await identityRequest(projectId, accessToken, 'accounts:delete', { localId: oldUid });
  }
  const targetAuthExists = await lookupAuthUser(projectId, accessToken, { uid: targetUid }).catch(() => null);
  if (!targetAuthExists) {
    await identityRequest(projectId, accessToken, 'accounts', {
      localId: targetUid,
      email: accountEmail,
      password,
      displayName,
      emailVerified: Boolean(existingAuth && existingAuth.emailVerified)
    });
  }
  const oldUserNode = await rtdbRequest(dbUrl, accessToken, `users/${oldUid}`, 'GET').catch(() => null);
  const rtdbUpdates = {};
  if (oldUserNode && typeof oldUserNode === 'object') {
    rtdbUpdates[`users/${targetUid}`] = {
      ...oldUserNode,
      email: oldUserNode.email || accountEmail
    };
    rtdbUpdates[`users/${oldUid}`] = null;
  }
  if (body.studentId) {
    rtdbUpdates[`students/${body.studentId}/parentId`] = targetUid;
  }
  if (body.empId) {
    rtdbUpdates[`personnel/directory/${body.empId}/userId`] = targetUid;
    rtdbUpdates[`public/gtk/${body.empId}/userId`] = targetUid;
  }
  const spmbAll = await rtdbRequest(dbUrl, accessToken, 'spmb_registrations', 'GET').catch(() => ({}));
  Object.entries(spmbAll || {}).forEach(([spmbKey, reg]) => {
    if (reg && reg.parentId === oldUid) {
      rtdbUpdates[`spmb_registrations/${spmbKey}/parentId`] = targetUid;
    }
  });
  if (Object.keys(rtdbUpdates).length) {
    await rtdbRequest(dbUrl, accessToken, '', 'PATCH', rtdbUpdates);
  }
  return jsonResponse(200, { status: 'success', oldUid, newUid: targetUid, email: accountEmail }, request);
}
export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: getCorsHeaders(request.headers.get('Origin')) });
    }
    if (request.method === 'GET') {
      return jsonResponse(200, { status: 'ok', service: 'musada-auth-admin-worker' }, request);
    }
    if (request.method !== 'POST') {
      return jsonResponse(405, { status: 'error', message: 'Method not allowed.' }, request);
    }
    try {
      const body = await request.json();
      const action = body && body.action;
      if (action === 'create_user') {
        return await handleCreateUser(request, env, body);
      }
      if (action === 'register_spmb') {
        return await handleRegisterSpmb(request, env, body);
      }
      if (action === 'normalize_uid') {
        return await handleNormalizeUid(request, env, body);
      }
      if (action === 'delete_user') {
        return await handleDeleteUser(request, env, body);
      }
      return jsonResponse(400, { status: 'error', message: 'Action tidak dikenali.' }, request);
    } catch (error) {
      const msg = error && error.message ? error.message : 'Terjadi kesalahan pada Auth Worker.';
      const status = msg.startsWith('UNAUTHORIZED:') ? 401 : (msg.startsWith('FORBIDDEN:') ? 403 : 500);
      return jsonResponse(status, { status: 'error', message: msg }, request);
    }
  }
};