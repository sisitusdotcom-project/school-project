const CHANNEL_LABELS = Object.freeze({
  '1': 'ATM',
  '2': 'Teller',
  '3': 'Internet Banking',
  '4': 'EDC',
  '5': 'Mobile Banking'
});
const CATEGORY_ACCOUNTS = Object.freeze({
  'spmb': { code: '4-1040', name: 'Pendapatan SPMB' },
  'daftar ulang': { code: '4-1012', name: 'Pendapatan Daftar Ulang' },
  'spp': { code: '4-1010', name: 'Pendapatan SPP Siswa' },
  'dpp': { code: '4-1013', name: 'Pendapatan DPP Siswa' },
  'buku': { code: '4-1014', name: 'Pendapatan Buku Pembelajaran' },
  'seragam': { code: '4-1015', name: 'Pendapatan Seragam Sekolah' },
  'extrakurikuler': { code: '4-1016', name: 'Pendapatan Ekstrakurikuler' },
  'ekstrakurikuler': { code: '4-1016', name: 'Pendapatan Ekstrakurikuler' },
  'catering': { code: '4-1017', name: 'Pendapatan Layanan Catering' },
  'antar jemput': { code: '4-1018', name: 'Pendapatan Layanan Antar Jemput' }
});
function base64UrlEncode(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function base64UrlDecode(str) {
  const normalized = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
async function importHmacKey(secret, usage) {
  const raw = new TextEncoder().encode(String(secret || ''));
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, usage);
}
async function signJwtHs256(payload, secret) {
  const encoder = new TextEncoder();
  const headerB64 = base64UrlEncode(encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payloadB64 = base64UrlEncode(encoder.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;
  const key = await importHmacKey(secret, ['sign']);
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(signingInput));
  const sigB64 = base64UrlEncode(new Uint8Array(sigBuf));
  return `${signingInput}.${sigB64}`;
}
async function verifyJwtHs256(token, secret) {
  const parts = String(token || '').trim().split('.');
  if (parts.length !== 3) {
    return { valid: false, reason: 'FORMAT' };
  }
  const [headerB64, payloadB64, sigB64] = parts;
  let headerObj = null;
  let payloadObj = null;
  try {
    headerObj = JSON.parse(new TextDecoder().decode(base64UrlDecode(headerB64)));
    payloadObj = JSON.parse(new TextDecoder().decode(base64UrlDecode(payloadB64)));
  } catch (e) {
    return { valid: false, reason: 'FORMAT' };
  }
  if (!headerObj || (headerObj.alg && headerObj.alg !== 'HS256')) {
    return { valid: false, reason: 'SIG' };
  }
  try {
    const key = await importHmacKey(secret, ['verify']);
    const sigBytes = base64UrlDecode(sigB64);
    const dataBytes = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const ok = await crypto.subtle.verify('HMAC', key, sigBytes, dataBytes);
    if (!ok) {
      return { valid: false, reason: 'SIG', payload: payloadObj };
    }
    return { valid: true, payload: payloadObj };
  } catch (e) {
    return { valid: false, reason: 'SIG', payload: payloadObj };
  }
}
function getWibTimestamp14(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const map = {};
  fmt.formatToParts(date).forEach((p) => {
    map[p.type] = p.value;
  });
  return `${map.year}${map.month}${map.day}${map.hour}${map.minute}${map.second}`;
}
function parseTrxDateToYmd(trxDate) {
  const clean = String(trxDate || '').replace(/\D/g, '');
  if (clean.length >= 8) {
    return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)}`;
  }
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}
function sanitizeCustName(rawName) {
  const clean = String(rawName || '')
    .toUpperCase()
    .replace(/[^A-Z ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 30);
  return clean || 'SISWA MUSADA';
}
function sanitizeDesc(text, maxLen = 40) {
  return String(text || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}
function getDbConfig(env) {
  const runtimeEnv = typeof globalThis !== 'undefined' && globalThis.MUAMALAT_VA_ENV ? globalThis.MUAMALAT_VA_ENV : {};
  const databaseUrl = String(env?.FIREBASE_DATABASE_URL || runtimeEnv.FIREBASE_DATABASE_URL || '').replace(/\/+$/g, '');
  const secret = String(env?.FIREBASE_DB_SECRET || runtimeEnv.FIREBASE_DB_SECRET || '');
  return { databaseUrl, secret };
}
async function rtdbGet(path, env) {
  const { databaseUrl, secret } = getDbConfig(env);
  if (!databaseUrl || !secret) {
    throw new Error('FIREBASE_DATABASE_URL atau FIREBASE_DB_SECRET belum dikonfigurasi.');
  }
  const cleanPath = String(path || '').replace(/^\/+|\/+$/g, '');
  const url = `${databaseUrl}/${cleanPath}.json?auth=${encodeURIComponent(secret)}`;
  const res = await fetch(url, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
  if (!res.ok) {
    throw new Error(`RTDB GET gagal (${res.status})`);
  }
  return res.json();
}
async function rtdbPatch(path, data, env) {
  const { databaseUrl, secret } = getDbConfig(env);
  if (!databaseUrl || !secret) {
    throw new Error('FIREBASE_DATABASE_URL atau FIREBASE_DB_SECRET belum dikonfigurasi.');
  }
  const cleanPath = String(path || '').replace(/^\/+|\/+$/g, '');
  const pathPart = cleanPath ? `/${cleanPath}` : '';
  const url = `${databaseUrl}${pathPart}.json?auth=${encodeURIComponent(secret)}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    throw new Error(`RTDB PATCH gagal (${res.status})`);
  }
  return res.json();
}
async function rtdbPut(path, data, env) {
  const { databaseUrl, secret } = getDbConfig(env);
  if (!databaseUrl || !secret) {
    throw new Error('FIREBASE_DATABASE_URL atau FIREBASE_DB_SECRET belum dikonfigurasi.');
  }
  const cleanPath = String(path || '').replace(/^\/+|\/+$/g, '');
  const url = `${databaseUrl}/${cleanPath}.json?auth=${encodeURIComponent(secret)}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    throw new Error(`RTDB PUT gagal (${res.status})`);
  }
  return res.json();
}
async function jwtTextResponse(payload, encryptKey, status = 200) {
  const token = await signJwtHs256(payload, encryptKey);
  return new Response(token, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=ISO-8859-1',
      'Cache-Control': 'no-store'
    }
  });
}
async function findBillByVano(vano, env) {
  const idx = await rtdbGet(`finance/va_index/${encodeURIComponent(vano)}`, env);
  if (idx && idx.billId) {
    const bill = await rtdbGet(`finance/student_bills/${encodeURIComponent(idx.billId)}`, env);
    if (bill) return { billId: idx.billId, bill };
  }
  const allBills = await rtdbGet('finance/student_bills', env);
  if (allBills && typeof allBills === 'object') {
    for (const [id, b] of Object.entries(allBills)) {
      if (b && String(b.vaNumber || '').trim() === vano) {
        return { billId: id, bill: b };
      }
    }
  }
  return null;
}
function getBillBalance(bill) {
  const statusLower = String(bill?.status || '').toLowerCase();
  if (statusLower === 'lunas' || statusLower === 'paid' || statusLower.includes('beasiswa')) {
    return { total: Number(bill?.amount || 0), paid: Number(bill?.paidAmount || bill?.amount || 0), remaining: 0, isSettled: true };
  }
  const total = Math.max(0, Math.round(Number(bill?.amount || 0)));
  const paid = Math.max(0, Math.round(Number(bill?.paidAmount || 0)));
  const remaining = Math.max(0, total - paid);
  return { total, paid, remaining, isSettled: remaining <= 0 };
}
function resolveBillPaymentType(vano, bill) {
  if (bill && (bill.paymentType === 'partial' || bill.paymentType === 'full' || bill.paymentType === 'open')) {
    return bill.paymentType;
  }
  return String(vano || '').slice(4, 6) === '01' ? 'partial' : 'full';
}
function resolveLedgerCategoryAccount(categoryName) {
  const key = String(categoryName || '').toLowerCase().trim();
  if (CATEGORY_ACCOUNTS[key]) return CATEGORY_ACCOUNTS[key];
  return { code: '4-1090', name: `Pendapatan ${categoryName || 'Siswa'}` };
}
async function handleSignOn(body, env, partnerName) {
  const infoParts = String(body.SIGNONINFO || '').split(';');
  const signonDate = (infoParts[0] || '').replace(/\D/g, '').slice(0, 14) || getWibTimestamp14();
  await rtdbPut('finance/va_session', {
    active: true,
    signonDate,
    signonInfo: String(body.SIGNONINFO || ''),
    updatedAt: Date.now()
  }, env);
  return {
    ERR: `${signonDate};00;${partnerName}`,
    METHOD: 'SIGNON'
  };
}
async function handleSignOff(body, env, partnerName) {
  const infoParts = String(body.SIGNOFFINFO || '').split(';');
  const signoffDate = (infoParts[0] || '').replace(/\D/g, '').slice(0, 14) || getWibTimestamp14();
  await rtdbPut('finance/va_session', {
    active: false,
    signoffDate,
    signoffInfo: String(body.SIGNOFFINFO || ''),
    updatedAt: Date.now()
  }, env);
  return {
    ERR: `${signoffDate};00;${partnerName}`,
    METHOD: 'SIGNOFF'
  };
}
async function handleEcho() {
  return {
    ERR: '00',
    METHOD: 'ECHO'
  };
}
async function ensureSessionActive(env) {
  const session = await rtdbGet('finance/va_session', env);
  if (session && session.active === false) return false;
  if (String(env?.REQUIRE_VA_SIGNON || '').toLowerCase() === 'true') {
    return Boolean(session && session.active === true);
  }
  return true;
}
async function handleInquiry(body, env) {
  const ccy = String(body.CCY || '360');
  const vano = String(body.VANO || '').trim();
  if (!/^\d{16}$/.test(vano)) {
    return { CCY: ccy, BILL: '0', DESCRIPTION: '', ERR: '15', METHOD: 'INQUIRY', DESCRIPTION2: '', CUSTNAME: '' };
  }
  const active = await ensureSessionActive(env);
  if (!active) {
    return { CCY: ccy, BILL: '0', DESCRIPTION: '', ERR: '12', METHOD: 'INQUIRY', DESCRIPTION2: '', CUSTNAME: '' };
  }
  const found = await findBillByVano(vano, env);
  if (!found || !found.bill) {
    return { CCY: ccy, BILL: '0', DESCRIPTION: '', ERR: '15', METHOD: 'INQUIRY', DESCRIPTION2: '', CUSTNAME: '' };
  }
  const { bill } = found;
  let rawCustName = bill.studentIdName || bill.customerName || bill.studentName || '';
  if (!rawCustName && bill.studentId) {
    rawCustName = await rtdbGet(`students/${encodeURIComponent(bill.studentId)}/name`, env).catch(() => '');
  }
  const custName = sanitizeCustName(rawCustName);
  const bal = getBillBalance(bill);
  if (bal.isSettled || bal.remaining <= 0) {
    return { CCY: ccy, BILL: '0', DESCRIPTION: sanitizeDesc(bill.category || 'TAGIHAN', 40), ERR: '88', METHOD: 'INQUIRY', DESCRIPTION2: 'TAGIHAN SUDAH LUNAS', CUSTNAME: custName };
  }
  const descMain = sanitizeDesc(`${bill.category || 'TAGIHAN'}${bill.month ? ' ' + bill.month : ''}`, 40);
  const descDetail = sanitizeDesc(
    `${bill.category || 'Tagihan'} ${bill.month ? bill.month + ' ' : ''}${bill.academicYear || ''} (${resolveBillPaymentType(vano, bill) === 'partial' ? 'Angsuran' : 'Full'})${bill.note ? ' - ' + bill.note : ''}`,
    256
  );
  return {
    CCY: ccy,
    BILL: String(bal.remaining * 100),
    DESCRIPTION: descMain,
    ERR: '00',
    METHOD: 'INQUIRY',
    DESCRIPTION2: descDetail,
    CUSTNAME: custName
  };
}
async function handlePayment(body, env) {
  const ccy = String(body.CCY || '360');
  const vano = String(body.VANO || '').trim();
  const refNo = String(body.REFNO || '').trim();
  const trxDate = String(body.TRXDATE || '').trim();
  const channelId = String(body.CHANNELID || '').trim();
  const rawBill = Number(body.BILL);
  const rawPay = Number(body.PAYMENT);
  const baseResp = (errCode, custName = '', desc = '', desc2 = '') => ({
    CCY: ccy,
    BILL: Number.isFinite(rawBill) ? rawBill : 0,
    CUSTNAME: custName,
    DESCRIPTION2: desc2,
    DESCRIPTION: desc,
    ERR: errCode,
    METHOD: 'PAYMENT'
  });
  if (!/^\d{16}$/.test(vano) || !refNo || !trxDate || !Number.isFinite(rawPay) || rawPay <= 0) {
    return baseResp('30');
  }
  const active = await ensureSessionActive(env);
  if (!active) {
    return baseResp('12');
  }
  const txKey = `${vano}_${refNo}_${trxDate}`.replace(/[^A-Za-z0-9_-]/g, '');
  const existingTx = await rtdbGet(`finance/va_transactions/${encodeURIComponent(txKey)}`, env);
  if (existingTx) {
    return baseResp('30', sanitizeCustName(existingTx.studentName), sanitizeDesc(existingTx.category || 'DUPLICATE', 40));
  }
  const found = await findBillByVano(vano, env);
  if (!found || !found.bill) {
    return baseResp('15');
  }
  const { billId, bill } = found;
  let rawCustName = bill.studentIdName || bill.customerName || bill.studentName || '';
  if (!rawCustName && bill.studentId) {
    rawCustName = await rtdbGet(`students/${encodeURIComponent(bill.studentId)}/name`, env).catch(() => '');
  }
  const custName = sanitizeCustName(rawCustName);
  const descMain = sanitizeDesc(`${bill.category || 'TAGIHAN'}${bill.month ? ' ' + bill.month : ''}`, 40);
  const descDetail = sanitizeDesc(bill.note || `${bill.category || 'Tagihan'} ${bill.academicYear || ''}`, 256);
  const bal = getBillBalance(bill);
  if (bal.isSettled || bal.remaining <= 0) {
    return baseResp('88', custName, descMain, 'TAGIHAN SUDAH LUNAS');
  }
  const payAmount = Math.round(rawPay / 100);
  if (!Number.isFinite(payAmount) || payAmount <= 0) {
    return baseResp('30', custName, descMain, descDetail);
  }
  const payType = resolveBillPaymentType(vano, bill);
  if (payType === 'full') {
    if (payAmount !== bal.remaining) {
      return baseResp('16', custName, descMain, descDetail);
    }
  } else if (payType === 'partial') {
    const minPay = Math.max(1, Math.round(Number(bill.minPayment || 1)));
    if (payAmount > bal.remaining || (payAmount < minPay && payAmount !== bal.remaining)) {
      return baseResp('13', custName, descMain, descDetail);
    }
  }
  const newPaid = bal.paid + payAmount;
  const newRemaining = Math.max(0, bal.total - newPaid);
  const newStatus = newRemaining <= 0 ? 'Lunas' : 'Dicicil';
  const payDateYmd = parseTrxDateToYmd(trxDate);
  const channelName = CHANNEL_LABELS[channelId] || `Channel ${channelId || '-'}`;
  const catLabel = bill.ledgerCategory || bill.category || 'SPP';
  const acc = resolveLedgerCategoryAccount(catLabel);
  const ledgerKey = `VA_${txKey}`;
  const ledgerDesc = `Pembayaran VA Muamalat (${catLabel}${bill.month ? ' ' + bill.month : ''}${newStatus === 'Dicicil' ? ' - Angsuran' : ''}) - ${bill.studentIdName || custName}`.trim();
  const updates = {};
  updates[`finance/student_bills/${billId}/paidAmount`] = newPaid;
  updates[`finance/student_bills/${billId}/remainingAmount`] = newRemaining;
  updates[`finance/student_bills/${billId}/status`] = newStatus;
  updates[`finance/student_bills/${billId}/paymentDate`] = payDateYmd;
  updates[`finance/student_bills/${billId}/lastVaRefNo`] = refNo;
  updates[`finance/student_bills/${billId}/lastVaChannel`] = channelName;
  updates[`finance/student_bills/${billId}/ledgerEntryId`] = bill.ledgerEntryId || ledgerKey;
  updates[`finance/student_bills/${billId}/installments/${txKey}`] = {
    txKey,
    refNo,
    trxDate,
    paymentDate: payDateYmd,
    amount: payAmount,
    channelId,
    channelName,
    vano,
    ledgerEntryId: ledgerKey,
    createdAt: Date.now()
  };
  updates[`finance/ledger/${ledgerKey}`] = {
    id: ledgerKey,
    type: 'income',
    category: catLabel,
    accountCode: acc.code,
    accountName: acc.name,
    description: ledgerDesc,
    amount: payAmount,
    date: payDateYmd,
    method: 'Bank Muamalat (VA)',
    refNo,
    sourceBillId: billId,
    vaNumber: vano,
    vaChannel: channelName,
    createdAt: Date.now()
  };
  updates[`finance/va_transactions/${txKey}`] = {
    id: txKey,
    vano,
    refNo,
    trxDate,
    paymentDate: payDateYmd,
    channelId,
    channelName,
    billId,
    studentId: bill.studentId || '',
    studentName: bill.studentIdName || custName,
    category: bill.category || catLabel,
    paymentType: payType,
    billBefore: bal.remaining,
    amount: payAmount,
    remainingAfter: newRemaining,
    statusAfter: newStatus,
    ledgerEntryId: ledgerKey,
    errCode: '00',
    createdAt: Date.now()
  };
  try {
    await rtdbPatch('', updates, env);
    return baseResp('00', custName, descMain, descDetail);
  } catch (e) {
    return baseResp('12', custName, descMain, descDetail);
  }
}
export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type'
        }
      });
    }
    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }
    const encryptKey = String(env?.MUAMALAT_ENCRYPT_KEY || '');
    const expectedUser = String(env?.MUAMALAT_USERNAME || '');
    const expectedPass = String(env?.MUAMALAT_PASSWORD || '');
    const partnerName = String(env?.MUAMALAT_PARTNER_NAME || 'SD MUHAMMADIYAH 1 SEDATI');
    if (!encryptKey) {
      return new Response('Worker Encryptkey belum dikonfigurasi.', { status: 500 });
    }
    let rawBody = '';
    try {
      rawBody = await request.text();
    } catch (e) {
      return jwtTextResponse({ ERR: '30', METHOD: '' }, encryptKey);
    }
    const verified = await verifyJwtHs256(rawBody, encryptKey);
    if (!verified.valid) {
      const errCode = verified.reason === 'FORMAT' ? '30' : '55';
      return jwtTextResponse({ ERR: errCode, METHOD: String(verified.payload?.METHOD || '') }, encryptKey);
    }
    const body = verified.payload || {};
    const method = String(body.METHOD || '').toUpperCase().trim();
    if (expectedUser && String(body.USERNAME || '') !== expectedUser) {
      return jwtTextResponse({ ERR: '55', METHOD: method }, encryptKey);
    }
    if (expectedPass && String(body.PASSWORD || '') !== expectedPass) {
      return jwtTextResponse({ ERR: '55', METHOD: method }, encryptKey);
    }
    try {
      if (method === 'SIGNON') {
        return jwtTextResponse(await handleSignOn(body, env, partnerName), encryptKey);
      }
      if (method === 'SIGNOFF') {
        return jwtTextResponse(await handleSignOff(body, env, partnerName), encryptKey);
      }
      if (method === 'ECHO') {
        return jwtTextResponse(await handleEcho(), encryptKey);
      }
      if (method === 'INQUIRY') {
        return jwtTextResponse(await handleInquiry(body, env), encryptKey);
      }
      if (method === 'PAYMENT') {
        return jwtTextResponse(await handlePayment(body, env), encryptKey);
      }
      return jwtTextResponse({ ERR: '30', METHOD: method }, encryptKey);
    } catch (err) {
      if (method === 'PAYMENT') {
        return jwtTextResponse({ ERR: '99', METHOD: method }, encryptKey);
      }
      return jwtTextResponse({ ERR: '12', METHOD: method }, encryptKey);
    }
  }
};
