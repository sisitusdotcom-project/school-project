const DEFAULT_GEOFENCE = Object.freeze({
  lat: -7.378448579234777,
  lng: 112.75929775962251,
  radiusMeters: 50,
  maxAccuracyMeters: 200
});
const DEFAULT_SCHEDULES = Object.freeze({
  gtk: Object.freeze({
    senin: { inStart: '06:00', inEnd: '06:45', outStart: '14:30', outEnd: '17:30', isOff: false, isOptional: false },
    selasa: { inStart: '06:00', inEnd: '06:45', outStart: '15:15', outEnd: '17:30', isOff: false, isOptional: false },
    rabu: { inStart: '06:00', inEnd: '06:45', outStart: '15:15', outEnd: '17:30', isOff: false, isOptional: false },
    kamis: { inStart: '06:00', inEnd: '06:45', outStart: '14:45', outEnd: '17:30', isOff: false, isOptional: false },
    jumat: { inStart: '06:00', inEnd: '06:45', outStart: '12:45', outEnd: '17:30', isOff: false, isOptional: false },
    sabtu: { inStart: '07:00', inEnd: '08:00', outStart: '11:00', outEnd: '13:00', isOff: false, isOptional: true, isCustom: true, customActivity: 'Kajian / Pembinaan GTK', noLatePenalty: true },
    minggu: { inStart: '06:00', inEnd: '07:30', outStart: '11:00', outEnd: '13:00', isOff: true, isOptional: true, isCustom: true, customActivity: 'Pelatihan & Pembinaan GTK', noLatePenalty: true }
  }),
  ummi: Object.freeze({
    senin: { inStart: '06:00', inEnd: '07:15', outStart: '12:30', outEnd: '15:00', isOff: false, isOptional: false },
    selasa: { inStart: '06:00', inEnd: '07:15', outStart: '12:30', outEnd: '15:00', isOff: false, isOptional: false },
    rabu: { inStart: '06:00', inEnd: '07:15', outStart: '12:30', outEnd: '15:00', isOff: false, isOptional: false },
    kamis: { inStart: '06:00', inEnd: '07:00', outStart: '12:00', outEnd: '15:00', isOff: false, isOptional: false },
    jumat: { inStart: '06:00', inEnd: '07:00', outStart: '11:00', outEnd: '13:00', isOff: true, isOptional: false },
    sabtu: { inStart: '06:00', inEnd: '08:00', outStart: '10:00', outEnd: '13:00', isOff: false, isOptional: true, noLatePenalty: true },
    minggu: { inStart: '06:00', inEnd: '07:00', outStart: '12:00', outEnd: '14:00', isOff: true, isOptional: true }
  })
});
const DEFAULT_ATTENDANCE_RULES = Object.freeze({
  scheduleVersion: 2,
  checkInStart: '06:00',
  checkInEnd: '06:45',
  checkOutStart: '14:30',
  checkOutEnd: '17:30',
  attendanceStartDate: '',
  attendanceEndDate: '',
  schedules: DEFAULT_SCHEDULES
});
function normalizeWorkerAttendanceRules(rawRules) {
  const rules = rawRules && typeof rawRules === 'object' ? rawRules : {};
  const hasSchedules = rules.schedules && typeof rules.schedules === 'object' && Object.keys(rules.schedules).length > 0;
  const isAncientLegacy = rules.schedules?.gtk?.senin?.inStart === '06:30' && (!rules.scheduleVersion || rules.scheduleVersion < 2);
  const resolvedSchedules = (hasSchedules && !isAncientLegacy) ? rules.schedules : DEFAULT_SCHEDULES;
  return {
    ...DEFAULT_ATTENDANCE_RULES,
    ...rules,
    scheduleVersion: 2,
    schedules: resolvedSchedules
  };
}
function getCorsHeaders(origin) {
  const allowOrigin = origin && /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/.test(origin)
    ? origin
    : '*';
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
function getDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const p1 = lat1 * Math.PI / 180;
  const p2 = lat2 * Math.PI / 180;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
function timeToMinutes(value) {
  if (!value || typeof value !== 'string') return null;
  const match = value.match(/^([0-1]?\d|2[0-3]):([0-5]\d)$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * 60 + minutes;
}
function isTimeInWindow(currentTime, start, end) {
  const currentMinutes = timeToMinutes(currentTime);
  const startMinutes = timeToMinutes(start);
  const endMinutes = timeToMinutes(end);
  if (currentMinutes == null || startMinutes == null || endMinutes == null) return true;
  if (startMinutes <= endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
  }
  return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
}
function isDateRangeAllowed(dateStr, startDate, endDate) {
  if (!dateStr) return true;
  if (!startDate && !endDate) return true;
  const current = new Date(`${dateStr}T00:00:00+07:00`);
  if (startDate) {
    const start = new Date(`${startDate}T00:00:00+07:00`);
    if (current < start) return false;
  }
  if (endDate) {
    const end = new Date(`${endDate}T23:59:59+07:00`);
    if (current > end) return false;
  }
  return true;
}
let cachedAttendanceRules = null;
let cachedAttendanceRulesTime = 0;
const ATTENDANCE_RULES_CACHE_TTL = 15000;
function toWorkerArray(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  return Object.keys(val).map((k) => ({ id: k, ...(val[k] || {}) }));
}
function resolveWorkerDayKey(effectiveDate) {
  const dayEn = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'long' }).format(effectiveDate).toLowerCase();
  const map = { sunday: 'minggu', monday: 'senin', tuesday: 'selasa', wednesday: 'rabu', thursday: 'kamis', friday: 'jumat', saturday: 'sabtu' };
  return map[dayEn] || 'senin';
}
function resolveWorkerSchedule(attendanceRules, isUmmi, effectiveDate, dateStr) {
  const r = attendanceRules || {};
  const groupKey = isUmmi ? 'ummi' : 'gtk';
  const dayKey = resolveWorkerDayKey(effectiveDate);
  const resolveBaseWeekly = () => {
    let targetSchedules = r.schedules || DEFAULT_SCHEDULES;
    let targetFlex = r.allowFlexibleTime === true;
    let baseSrc = 'weekly';
    const histList = toWorkerArray(r.scheduleHistory || {})
      .filter((h) => h && h.effectiveFrom && h.schedules)
      .sort((a, b) => String(b.effectiveFrom).localeCompare(String(a.effectiveFrom)));
    if (histList.length) {
      const matched = histList.find((h) => String(h.effectiveFrom) <= dateStr);
      if (matched) {
        targetSchedules = matched.schedules;
        targetFlex = matched.allowFlexibleTime === true;
        baseSrc = 'history';
      }
    }
    const groupSched = targetSchedules[groupKey] || DEFAULT_SCHEDULES[groupKey] || {};
    const defGroup = DEFAULT_SCHEDULES[groupKey] || {};
    return { daySched: groupSched[dayKey] || defGroup[dayKey] || {}, source: baseSrc, allowFlexible: targetFlex };
  };
  const overrides = toWorkerArray(r.dateOverrides || {}).filter((ov) => {
    if (!ov || !ov.startDate) return false;
    const endD = ov.endDate || ov.startDate;
    if (dateStr < ov.startDate || dateStr > endD) return false;
    const grp = ov.group || 'all';
    return grp === 'all' || grp === groupKey;
  });
  let daySched = null;
  let source = 'weekly';
  let allowFlexible = r.allowFlexibleTime === true;
  let overrideTitle = '';
  if (overrides.length) {
    overrides.sort((a, b) => {
      const spanA = new Date(`${a.endDate || a.startDate}T00:00:00Z`) - new Date(`${a.startDate}T00:00:00Z`);
      const spanB = new Date(`${b.endDate || b.startDate}T00:00:00Z`) - new Date(`${b.startDate}T00:00:00Z`);
      if (spanA !== spanB) return spanA - spanB;
      return (Number(b.updatedAt || b.createdAt || 0)) - (Number(a.updatedAt || a.createdAt || 0));
    });
    const ov = overrides[0];
    if (ov.respectWeeklyOff === true) {
      const base = resolveBaseWeekly();
      const baseOff = base.daySched.isOff === true || base.daySched.status === 'off';
      const baseOpt = base.daySched.isOptional === true || base.daySched.status === 'optional';
      const baseCustom = base.daySched.isCustom === true || base.daySched.status === 'custom';
      if (baseOff || baseOpt || baseCustom) {
        daySched = base.daySched;
        source = base.source;
        allowFlexible = base.allowFlexible;
      }
    }
    if (!daySched) {
      daySched = ov;
      source = 'override';
      if (daySched.allowFlexible === true) allowFlexible = true;
      overrideTitle = daySched.title || '';
    }
  } else {
    const base = resolveBaseWeekly();
    daySched = base.daySched;
    source = base.source;
    allowFlexible = base.allowFlexible;
  }
  const isOff = daySched.isOff === true || daySched.status === 'off';
  const isOptional = !isOff && (daySched.isOptional === true || daySched.status === 'optional');
  const isCustom = !isOff && (daySched.isCustom === true || daySched.status === 'custom' || (source === 'weekly' && (dayKey === 'sabtu' || dayKey === 'minggu') && !daySched.status));
  const customActivity = isCustom ? (daySched.customActivity || (dayKey === 'sabtu' ? 'Kajian Rutin GTK' : (dayKey === 'minggu' ? 'Pelatihan & Pembinaan GTK' : 'Kegiatan Khusus'))) : '';
  const noLatePenalty = daySched.noLatePenalty === true || (isOptional && isUmmi);
  const inStart = daySched.inStart || (dayKey === 'sabtu' && !isUmmi ? '07:00' : '06:00');
  const inEnd = daySched.inEnd || (groupKey === 'ummi' ? '07:15' : '06:45');
  const outStart = daySched.outStart || (groupKey === 'ummi' ? '12:00' : (dayKey === 'jumat' ? '12:45' : '14:30'));
  const outEnd = daySched.outEnd || '17:30';
  return {
    dayKey,
    groupKey,
    inStart,
    inEnd,
    outStart,
    outEnd,
    isOff,
    isOptional,
    isCustom,
    customActivity,
    attendanceType: isCustom ? 'custom' : 'daily',
    noLatePenalty,
    allowFlexible,
    source,
    ...(overrideTitle ? { overrideTitle } : {})
  };
}
async function getExistingAttendanceRecord(dateStr, teacherId, env) {
  const runtimeEnv = typeof globalThis !== 'undefined' && globalThis.ATTENDANCE_ENV ? globalThis.ATTENDANCE_ENV : {};
  const databaseUrl = env?.FIREBASE_DATABASE_URL || runtimeEnv.FIREBASE_DATABASE_URL || '';
  const secret = env?.FIREBASE_DB_SECRET || runtimeEnv.FIREBASE_DB_SECRET || '';
  if (!databaseUrl || !secret || !dateStr || !teacherId) return null;
  try {
    const res = await fetch(`${databaseUrl}/teacher_attendance/${dateStr}/${teacherId}.json?auth=${encodeURIComponent(secret)}`);
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  }
}
async function getAttendanceRules(env) {
  const now = Date.now();
  if (cachedAttendanceRules && (now - cachedAttendanceRulesTime) < ATTENDANCE_RULES_CACHE_TTL) {
    return cachedAttendanceRules;
  }
  const runtimeEnv = typeof globalThis !== 'undefined' && globalThis.ATTENDANCE_ENV ? globalThis.ATTENDANCE_ENV : {};
  const databaseUrl = env?.FIREBASE_DATABASE_URL || runtimeEnv.FIREBASE_DATABASE_URL || '';
  const secret = env?.FIREBASE_DB_SECRET || runtimeEnv.FIREBASE_DB_SECRET || '';
  if (!databaseUrl || !secret) {
    return { ...DEFAULT_ATTENDANCE_RULES };
  }
  try {
    const url = `${databaseUrl}/settings.json?auth=${encodeURIComponent(secret)}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    if (!response.ok) {
      return { ...DEFAULT_ATTENDANCE_RULES };
    }
    const settings = await response.json();
    const rules = settings && typeof settings.attendanceRules === 'object' ? settings.attendanceRules : {};
    cachedAttendanceRules = normalizeWorkerAttendanceRules(rules);
    cachedAttendanceRulesTime = now;
    return cachedAttendanceRules;
  } catch (error) {
    return normalizeWorkerAttendanceRules({});
  }
}
async function hashString(value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function signPayload(payload, secret) {
  const text = `${secret}:${JSON.stringify(payload)}`;
  const hash = await hashString(text);
  return hash;
}
async function forwardToDriveUploadUrl({ gasUploadUrl, fileName, mimeType, photoDataUrl }) {
  const gasUrl = (gasUploadUrl || '').trim();
  if (!gasUrl) {
    throw new Error('GOOGLE_DRIVE_UPLOAD_URL / GAS_UPLOAD_URL belum di-set di env Worker.');
  }
  const base64Data = (photoDataUrl || '').includes('base64,')
    ? photoDataUrl.split('base64,')[1]
    : photoDataUrl;
  if (!base64Data) {
    throw new Error('photoDataUrl kosong.');
  }
  const params = new URLSearchParams();
  params.append('action', 'upload');
  params.append('fileName', fileName);
  params.append('mimeType', mimeType);
  params.append('fileData', base64Data);
  params.append('folderKey', 'attendance');
  const response = await fetch(gasUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
    },
    body: params.toString()
  });
  let result = {};
  try {
    result = await response.json();
  } catch (error) {
    const text = await response.text();
    throw new Error(text || 'Upload ke server gagal.');
  }
  if (!response.ok || result.status !== 'success') {
    return '';
  }
  return result.fileUrl || '';
}
async function saveAttendanceRecord(record, env) {
  const runtimeEnv = typeof globalThis !== 'undefined' && globalThis.ATTENDANCE_ENV ? globalThis.ATTENDANCE_ENV : {};
  const databaseUrl = env?.FIREBASE_DATABASE_URL || runtimeEnv.FIREBASE_DATABASE_URL || (typeof process !== 'undefined' ? process.env.FIREBASE_DATABASE_URL : '');
  const secret = env?.FIREBASE_DB_SECRET || runtimeEnv.FIREBASE_DB_SECRET || (typeof process !== 'undefined' ? process.env.FIREBASE_DB_SECRET : '');
  if (!databaseUrl || !secret) {
    return;
  }
  const url = `${databaseUrl}/teacher_attendance/${record.dateStr}/${record.teacherId}.json?auth=${encodeURIComponent(secret)}`;
  await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record.record)
  });
}
export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...getCorsHeaders(request.headers.get('Origin'))
        }
      });
    }
    if (request.method !== 'POST') {
      return jsonResponse(405, { status: 'error', message: 'Method not allowed.' }, request);
    }
    try {
      const body = await request.json();
      const { dateStr, teacherId, type, photoDataUrl, location, accuracy, clientTimestamp } = body || {};
      const authHeader = request.headers.get('Authorization') || '';
      const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const attendanceRules = await getAttendanceRules(env);
      if (!teacherId || !dateStr || !photoDataUrl || !location || !location.lat || !location.lng) {
        return jsonResponse(400, { status: 'error', message: 'Payload absensi tidak lengkap.' }, request);
      }
      if (!idToken) {
        return jsonResponse(401, { status: 'error', message: 'Token otentikasi belum dikirim.' }, request);
      }
      if (!isDateRangeAllowed(dateStr, attendanceRules.attendanceStartDate, attendanceRules.attendanceEndDate)) {
        return jsonResponse(403, {
          status: 'error',
          message: `Tanggal absensi tidak dalam rentang yang diizinkan oleh admin.`
        }, request);
      }
      const serverTimestamp = new Date().toISOString();
      let effectiveTimestamp = serverTimestamp;
      if (clientTimestamp) {
        const cTime = new Date(clientTimestamp).getTime();
        const sTime = new Date(serverTimestamp).getTime();
        const diffMs = Math.abs(sTime - cTime);
        if (!isNaN(cTime) && diffMs <= 10 * 60 * 1000) {
          effectiveTimestamp = clientTimestamp;
        }
      }
      const effectiveDate = new Date(effectiveTimestamp);
      const serverDateStr = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(effectiveDate);
      const effectiveDateStr = serverDateStr;
      const timeFormatted = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(effectiveDate).replace('.', ':');
      const currentTimeText = timeFormatted;
      const windowName = type === 'in' ? 'hadir' : 'pulang';
      const isUmmi = body.isUmmi || body.roleGroup === 'ummi';
      const sched = resolveWorkerSchedule(attendanceRules, isUmmi, effectiveDate, effectiveDateStr);
      const currentDayKey = sched.dayKey;
      const allowFlexible = sched.allowFlexible === true;
      if (!allowFlexible && sched.isOff) {
        return jsonResponse(403, {
          status: 'error',
          message: `Hari ini (${currentDayKey}) adalah hari libur untuk ${isUmmi ? 'Guru Ummi' : 'GTK'}. Presensi tidak dibuka.`
        }, request);
      }
      const inStart = sched.inStart;
      const outStart = sched.outStart;
      if (!allowFlexible) {
        if (type === 'in' && timeToMinutes(currentTimeText) < timeToMinutes(inStart)) {
          return jsonResponse(403, {
            status: 'error',
            message: `Presensi datang hari ${currentDayKey} baru dibuka mulai pukul ${inStart}. Saat ini pukul ${currentTimeText}.`
          }, request);
        }
        if (type === 'out' && timeToMinutes(currentTimeText) < timeToMinutes(outStart)) {
          return jsonResponse(403, {
            status: 'error',
            message: `Presensi pulang hari ${currentDayKey} belum dapat dilakukan sebelum pukul ${outStart}. Saat ini pukul ${currentTimeText}.`
          }, request);
        }
      }
      const geoRule = (attendanceRules && attendanceRules.geofence && typeof attendanceRules.geofence === 'object') ? attendanceRules.geofence : {};
      const ruleLat = Number(geoRule.lat);
      const ruleLng = Number(geoRule.lng);
      const ruleRadius = Number(geoRule.radiusMeters);
      const ruleMaxAcc = Number(geoRule.maxAccuracyMeters);
      const targetSchoolLat = (Number.isFinite(ruleLat) && Math.abs(ruleLat) > 0.1) ? ruleLat : DEFAULT_GEOFENCE.lat;
      const targetSchoolLng = (Number.isFinite(ruleLng) && Math.abs(ruleLng) > 0.1) ? ruleLng : DEFAULT_GEOFENCE.lng;
      const distance = getDistanceMeters(location.lat, location.lng, targetSchoolLat, targetSchoolLng);
      const radius = (Number.isFinite(ruleRadius) && ruleRadius >= 10) ? ruleRadius : DEFAULT_GEOFENCE.radiusMeters;
      const maxAccuracy = (Number.isFinite(ruleMaxAcc) && ruleMaxAcc >= 20) ? ruleMaxAcc : DEFAULT_GEOFENCE.maxAccuracyMeters;
      const accuracyValue = Number(accuracy || 0);
      if (distance > radius) {
        return jsonResponse(403, { status: 'error', message: `Lokasi di luar area sekolah. Jarak: ${Math.round(distance)}m.` }, request);
      }
      if (accuracyValue > maxAccuracy) {
        return jsonResponse(403, { status: 'error', message: `Akurasi posisi terlalu besar: ${Math.round(accuracyValue)}m. Maksimal ${maxAccuracy}m.` }, request);
      }
      const photoHash = await hashString(photoDataUrl);
      const signedPayload = {
        teacherId,
        dateStr: effectiveDateStr,
        type,
        lat: Number(location.lat),
        lng: Number(location.lng),
        accuracy: accuracyValue,
        distanceMeters: Math.round(distance),
        clientTimestamp: clientTimestamp || serverTimestamp,
        serverTimestamp,
        userTokenPresent: !!idToken,
        photoHash
      };
      const serverSignature = await signPayload(signedPayload, env?.WORKER_SECRET || 'local-dev-secret');
      const existingRec = type === 'out' ? await getExistingAttendanceRecord(effectiveDateStr, teacherId, env) : null;
      const outRefSched = (existingRec && existingRec.scheduleSnapshot && typeof existingRec.scheduleSnapshot === 'object') ? existingRec.scheduleSnapshot : sched;
      const curMin = timeToMinutes(currentTimeText);
      const inEndMin = timeToMinutes(sched.inEnd);
      const isLate = (type === 'in' && !sched.isOff && !sched.noLatePenalty && curMin !== null && inEndMin !== null) ? (curMin > inEndMin) : false;
      const lateMinutes = isLate ? (curMin - inEndMin) : 0;
      const outStartMin = timeToMinutes(outRefSched.outStart || outStart);
      const earlyLeaveMinutes = (type === 'out' && !outRefSched.isOff && !outRefSched.noLatePenalty && curMin !== null && outStartMin !== null && curMin < outStartMin)
        ? (outStartMin - curMin)
        : 0;
      const initialPatch = {
        serverTimestamp,
        client_action_timestamp: clientTimestamp || serverTimestamp,
        serverSignature,
        photoHash,
        distanceMeters: Math.round(distance),
        ...(type === 'in' ? {
          time_in: timeFormatted,
          location_in: { lat: Number(location.lat), lng: Number(location.lng), accuracy: accuracyValue, checkedAt: effectiveTimestamp },
          attendance_type: body.attendance_type || sched.attendanceType || 'daily',
          ...(sched.customActivity || body.activity_name ? { activity_name: body.activity_name || sched.customActivity } : {}),
          scheduleSnapshot: sched,
          isLate,
          lateMinutes,
          ...(body.lateReason ? {
            late_reason: body.lateReason,
            appeal_status: 'pending',
            appeal_created_at: effectiveTimestamp
          } : {})
        } : {
          time_out: timeFormatted,
          location_out: { lat: Number(location.lat), lng: Number(location.lng), accuracy: accuracyValue, checkedAt: effectiveTimestamp },
          earlyLeaveMinutes,
          ...(!existingRec || !existingRec.scheduleSnapshot ? { scheduleSnapshot: sched } : {})
        })
      };
      await saveAttendanceRecord({ dateStr: effectiveDateStr, teacherId, record: initialPatch }, env);
      const backgroundTask = async () => {
        try {
          const fileName = `attendance_${teacherId}_${effectiveDateStr}_${Date.now()}.jpg`;
          const gasUrl = env?.GOOGLE_DRIVE_UPLOAD_URL || env?.GAS_UPLOAD_URL;
          const proofUrl = await forwardToDriveUploadUrl({
            gasUploadUrl: gasUrl,
            fileName,
            mimeType: 'image/jpeg',
            photoDataUrl
          });
          if (proofUrl) {
            const proofPatch = type === 'out'
              ? { proof_url_out: proofUrl }
              : { proof_url_in: proofUrl, proof_url: proofUrl };
            await saveAttendanceRecord({ dateStr: effectiveDateStr, teacherId, record: proofPatch }, env);
          }
        } catch (bgError) {
        }
      };
      if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(backgroundTask());
      } else {
        void backgroundTask();
      }
      return jsonResponse(200, {
        status: 'success',
        message: 'Absensi valid dan berhasil disimpan.',
        proof_url: '',
        location: type === 'in' ? initialPatch.location_in : initialPatch.location_out,
        serverTimestamp,
        serverSignature,
        record: initialPatch,
        distanceMeters: Math.round(distance)
      }, request);
    } catch (error) {
      return jsonResponse(500, {
        status: 'error',
        message: error && error.message ? error.message : 'Terjadi error di Worker.'
      }, request);
    }
  }
};