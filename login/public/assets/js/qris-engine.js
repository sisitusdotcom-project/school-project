(function () {
const DEFAULT_STATIC_QRIS = '00020101021126740022ID.CO.BANKMUAMALAT.WWW011893600147240007003002158211701012293310303UMI51440014ID.CO.QRIS.WWW0215ID10243295449430303UMI5204821153033605802ID5924SD MUHAMMADIYAH 1 SEDATI6013KAB. SIDOARJO61056125362070703A016304CAF3';
const QRIS_LOGO_SVG_PATH = 'M 709,948.5 V 757 h 96.875 96.875 V 948.5 1140 H 805.875 709 Z m 1908.25,162.0016 V 1087.25 h 146.3125 c 98.5063,0 147.0477,-0.086 148.5625,-0.2589 9.0134,-1.0289 17.6399,-4.5567 24.75,-10.1215 2.3146,-1.8115 6.7534,-6.2936 8.4568,-8.5394 3.9304,-5.1815 6.7729,-11.386 8.2253,-17.9531 l 0.5529,-2.5 0.072,-145.4375 L 2954.2534,757 H 2977.1267 3000 v 166.84851 c 0,115.39699 -0.081,167.64689 -0.2642,169.43749 -1.1018,10.7985 -6.1508,20.9274 -14.2122,28.5117 -6.15,5.7859 -13.6425,9.6121 -22.2736,11.3745 -2.0028,0.4089 -12.0089,0.4381 -174.0625,0.5074 l -171.9375,0.074 z M 168.625,949.08959 c -7.73868,-0.88214 -12.96542,-2.4852 -18.6166,-5.7098 -13.48131,-7.69251 -22.25661,-21.30817 -23.76904,-36.87979 -0.2018,-2.07777 -0.23648,-19.40889 -0.12505,-62.5 0.37505,-145.03571 0.90937,-339.90719 1.13651,-414.5 0.13587,-44.61875 0.25724,-104.3 0.26971,-132.625 0.0125,-28.325 0.11396,-56.1125 0.22553,-61.75 0.17972,-9.08144 0.26439,-10.53501 0.74276,-12.75 2.99622,-13.87352 12.01888,-25.25622 24.88618,-31.39562 4.54684,-2.16944 8.77132,-3.46194 14.375,-4.39808 2.45481,-0.4101 7.57254,-0.44363 78.9375,-0.51725 L 323,185.98532 V 475.36766 764.75 H 467.125 611.25 V 857 949.25 L 390.3125,949.2125 C 268.79687,949.1919 169.0375,949.1366 168.625,949.08955 Z M 983.25,712.75 V 476.25 H 1266.875 1550.5 V 419.625 363 H 1266.875 983.25 V 274.5 186 H 1370 1756.75 v 232.74981 232.74981 l -162.1329,0.0627 -162.1329,0.0627 161.1567,147.875 c 88.6361,81.33125 161.6241,148.29208 162.1954,148.80184 l 1.0387,0.92684 -137.875,0.003 -137.875,0.003 L 1322,800.34934 1162.875,651.46382 1162.812,800.35691 1162.749,949.25 H 1072.9998 983.25 Z m 854,-145.875 V 184.5 h 94.5 94.5 V 566.875 949.25 h -94.5 -94.5 z m 271,283.75 V 755.25 h 254.5 254.5 V 708 660.75 h -254.5 -254.5 V 423.375 186 h 382 382 v 94.625 94.625 H 2617.875 2363.5 v 48.125 48.125 h 254.375 254.375 V 708.75 946 h -382 -382 z M 417.5,566.875 V 470 h 96.125 96.125 v 96.875 96.875 H 513.625 417.5 Z M 553,566.125 V 527.25 H 513.625 474.25 v 38.70833 c 0,21.28959 0.075,38.78334 0.16667,38.875 0.0917,0.0917 17.81041,0.16667 39.375,0.16667 H 553 Z M 709,519.5 V 376.75 H 563.24968 417.49935 l 0.0628,-95.3125 0.0628,-95.3125 h 220.75 220.75 l 3.25,0.5864 c 20.14918,3.63553 35.13726,17.64148 39.57315,36.98003 l 0.6729,2.93357 0.0657,217.8125 0.0658,217.8125 H 805.87628 709 Z M 0.41374689,376.29281 C 0.0296267,375.86837 0,363.96579 0,210.0693 0,95.957496 0.0819119,43.496221 0.26286634,41.713989 1.6991579,27.567854 9.1332273,15.239703 20.806816,7.6453115 26.871522,3.6998449 34.778277,1.000698 42.463989,0.25215292 44.175853,0.08542701 102.11707,0 213.48774,0 376.34711,0 381.9362,0.0151334 382.33625,0.45718517 382.71476,0.87543362 382.75,2.8203103 382.75,23.293438 c 0,21.36298 -0.0208,22.397854 -0.45719,22.792815 C 381.86849,46.470258 371.30094,46.5 235.28296,46.5 133.80536,46.5 87.983624,46.581453 86.302647,46.764828 78.001528,47.670382 70.110715,50.728995 63.875,55.458164 61.649978,57.145621 58.155532,60.605357 56.383752,62.875 51.349072,69.324405 48.458824,76.632915 47.514441,85.302647 47.331633,86.980876 47.25,132.21934 47.25,231.84729 c 0,130.68212 -0.03662,144.15362 -0.392857,144.50985 -0.351404,0.35141 -2.80059,0.39286 -23.211253,0.39286 -21.7885933,0 -22.83706877,-0.0206 -23.23214311,-0.45719 z';
function crc16ccitt(str) {
let crc = 0xffff;
for (let i = 0; i < str.length; i++) {
crc ^= str.charCodeAt(i) << 8;
for (let j = 0; j < 8; j++) {
crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
}
}
return crc.toString(16).toUpperCase().padStart(4, '0');
}
function parseTLV(str) {
const clean = String(str || '').trim();
const items = [];
let i = 0;
while (i < clean.length) {
if (i + 4 > clean.length) throw new Error('Format TLV QRIS tidak valid.');
const tag = clean.slice(i, i + 2);
const lenStr = clean.slice(i + 2, i + 4);
if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(lenStr)) {
throw new Error(`Tag/panjang QRIS tidak valid di posisi ${i}.`);
}
const len = parseInt(lenStr, 10);
if (i + 4 + len > clean.length) throw new Error(`Panjang nilai Tag ${tag} melebihi string.`);
items.push({ tag, val: clean.slice(i + 4, i + 4 + len) });
i += 4 + len;
}
return items;
}
function parseSubTLV(val) {
try {
return parseTLV(val);
} catch (e) {
return [];
}
}
function extractMerchantInfo(tags) {
const map = Object.fromEntries((tags || []).map((t) => [t.tag, t.val]));
let nmid = '';
if (map['51']) {
const nmidTag = parseSubTLV(map['51']).find((s) => s.tag === '02');
if (nmidTag) nmid = nmidTag.val;
}
return {
name: map['59'] || 'SD MUHAMMADIYAH 1 SEDATI',
city: map['60'] || 'KAB. SIDOARJO',
postal: map['61'] || '',
nmid
};
}
function buildDynamicQRIS(staticQris, amountInt) {
const clean = String(staticQris || DEFAULT_STATIC_QRIS).trim();
if (clean.length < 20) throw new Error('String QRIS statis tidak valid.');
const tags = parseTLV(clean);
const hasCrc = tags.some((t) => t.tag === '63');
if (hasCrc) {
const expected = clean.slice(-4).toUpperCase();
const actual = crc16ccitt(clean.slice(0, -4));
if (expected !== actual) {
throw new Error(`CRC16 QRIS statis tidak cocok (${expected} != ${actual}).`);
}
}
const amt = Math.max(0, Math.floor(Number(amountInt) || 0));
const isDynamic = amt > 0;
const outTags = [];
let inserted54 = false;
for (const item of tags) {
if (item.tag === '63') continue;
if (item.tag === '01') {
outTags.push({ tag: '01', val: isDynamic ? '12' : '11' });
} else if (item.tag === '54' || item.tag === '55') {
continue;
} else {
if (!inserted54 && isDynamic && Number(item.tag) > 54) {
outTags.push({ tag: '54', val: String(amt) });
inserted54 = true;
}
outTags.push(item);
}
}
if (!inserted54 && isDynamic) {
outTags.push({ tag: '54', val: String(amt) });
}
const body = outTags.map((t) => t.tag + String(t.val.length).padStart(2, '0') + t.val).join('') + '6304';
const crc = crc16ccitt(body);
return {
payload: body + crc,
tags: [...outTags, { tag: '63', val: crc }],
isDynamic,
amount: amt,
merchant: extractMerchantInfo(outTags)
};
}
const QRGen = (() => {
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
let x = 1;
for (let i = 0; i < 255; i++) {
GF_EXP[i] = x;
GF_LOG[x] = i;
x <<= 1;
if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);
function rsGenPoly(deg) {
let poly = [1];
for (let i = 0; i < deg; i++) {
const next = new Array(poly.length + 1).fill(0);
const f = GF_EXP[i];
for (let j = 0; j < poly.length; j++) {
next[j] ^= poly[j];
next[j + 1] ^= gfMul(poly[j], f);
}
poly = next;
}
return poly;
}
function rsEncode(data, ecLen) {
const gen = rsGenPoly(ecLen);
const res = new Uint8Array(data.length + ecLen);
res.set(data);
for (let i = 0; i < data.length; i++) {
const coef = res[i];
if (coef !== 0) {
for (let j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], coef);
}
}
return res.slice(data.length);
}
const TABLE_M = {
1: [16, 10, 1, 16, 0, 0], 2: [28, 16, 1, 28, 0, 0], 3: [44, 26, 1, 44, 0, 0], 4: [64, 18, 2, 32, 0, 0],
5: [86, 24, 2, 43, 0, 0], 6: [108, 16, 4, 27, 0, 0], 7: [124, 18, 4, 31, 0, 0], 8: [154, 22, 2, 38, 2, 39],
9: [182, 22, 3, 36, 2, 37], 10: [216, 26, 4, 43, 1, 44], 11: [254, 30, 1, 50, 4, 51], 12: [290, 22, 6, 36, 2, 37],
13: [334, 22, 8, 37, 1, 38], 14: [365, 24, 4, 40, 5, 41], 15: [415, 24, 5, 41, 5, 42], 16: [453, 28, 7, 45, 3, 46],
17: [507, 28, 10, 46, 1, 47], 18: [563, 26, 9, 43, 4, 44], 19: [627, 26, 3, 44, 11, 45], 20: [669, 26, 3, 41, 13, 42]
};
const REMAINDER = {
1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7, 7: 0, 8: 0, 9: 0, 10: 0,
11: 0, 12: 0, 13: 0, 14: 3, 15: 3, 16: 3, 17: 3, 18: 3, 19: 3, 20: 3
};
const ALIGN = {
1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62], 14: [6, 26, 46, 66],
15: [6, 26, 48, 70], 16: [6, 26, 50, 74], 17: [6, 30, 54, 78],
18: [6, 30, 56, 82], 19: [6, 30, 58, 86], 20: [6, 34, 62, 90]
};
const MASKS = [
(r, c) => (r + c) % 2 === 0,
(r, c) => r % 2 === 0,
(r, c) => c % 3 === 0,
(r, c) => (r + c) % 3 === 0,
(r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
(r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
(r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
(r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
];
function formatBits(maskId) {
const data = (0b00 << 3) | maskId;
let rem = data << 10;
const poly = 0b10100110111;
for (let i = 14; i >= 10; i--) {
if ((rem >> i) & 1) rem ^= poly << (i - 10);
}
return ((data << 10) | rem) ^ 0b101010000010010;
}
function versionBits(v) {
let rem = v << 12;
const poly = 0b1111100100101;
for (let i = 17; i >= 12; i--) {
if ((rem >> i) & 1) rem ^= poly << (i - 12);
}
return (v << 12) | rem;
}
function penalty(grid) {
const n = grid.length;
let score = 0;
for (let r = 0; r < n; r++) {
let runR = 1;
let runC = 1;
for (let c = 1; c < n; c++) {
if (grid[r][c] === grid[r][c - 1]) runR++;
else { if (runR >= 5) score += 3 + (runR - 5); runR = 1; }
if (grid[c][r] === grid[c - 1][r]) runC++;
else { if (runC >= 5) score += 3 + (runC - 5); runC = 1; }
}
if (runR >= 5) score += 3 + (runR - 5);
if (runC >= 5) score += 3 + (runC - 5);
}
for (let r = 0; r < n - 1; r++) {
for (let c = 0; c < n - 1; c++) {
const v = grid[r][c];
if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
}
}
const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
for (let r = 0; r < n; r++) {
for (let c = 0; c <= n - 11; c++) {
let m1r = true, m2r = true, m1c = true, m2c = true;
for (let k = 0; k < 11; k++) {
if (grid[r][c + k] !== p1[k]) m1r = false;
if (grid[r][c + k] !== p2[k]) m2r = false;
if (grid[c + k][r] !== p1[k]) m1c = false;
if (grid[c + k][r] !== p2[k]) m2c = false;
}
if (m1r || m2r) score += 40;
if (m1c || m2c) score += 40;
}
}
let dark = 0;
for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (grid[r][c]) dark++;
const pct = (dark * 100) / (n * n);
const prev5 = Math.floor(pct / 5) * 5;
score += Math.min(Math.abs(prev5 - 50) / 5, Math.abs(prev5 + 5 - 50) / 5) * 10;
return score;
}
function encode(text) {
const bytes = new TextEncoder().encode(text);
let version = 0;
for (let v = 1; v <= 20; v++) {
const capBits = TABLE_M[v][0] * 8;
const needBits = 4 + (v <= 9 ? 8 : 16) + bytes.length * 8;
if (needBits <= capBits) { version = v; break; }
}
if (!version) throw new Error('Payload melebihi kapasitas QR v1..20.');
const [capBytes, ecLen, g1Count, g1Len, g2Count, g2Len] = TABLE_M[version];
const bits = [];
const pushBits = (val, len) => {
for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
};
pushBits(0b0100, 4);
pushBits(bytes.length, version <= 9 ? 8 : 16);
for (const b of bytes) pushBits(b, 8);
pushBits(0, Math.min(4, capBytes * 8 - bits.length));
while (bits.length % 8 !== 0) bits.push(0);
const dataCW = [];
for (let i = 0; i < bits.length; i += 8) {
let v = 0;
for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
dataCW.push(v);
}
let padIdx = 0;
while (dataCW.length < capBytes) dataCW.push(padIdx++ % 2 === 0 ? 0xec : 0x11);
const raw = new Uint8Array(dataCW);
const dataBlks = [];
const ecBlks = [];
let off = 0;
for (let i = 0; i < g1Count; i++) {
const blk = raw.slice(off, off + g1Len);
off += g1Len;
dataBlks.push(blk);
ecBlks.push(rsEncode(blk, ecLen));
}
for (let i = 0; i < g2Count; i++) {
const blk = raw.slice(off, off + g2Len);
off += g2Len;
dataBlks.push(blk);
ecBlks.push(rsEncode(blk, ecLen));
}
const interleaved = [];
const maxD = Math.max(g1Len, g2Len);
for (let i = 0; i < maxD; i++) {
for (const b of dataBlks) if (i < b.length) interleaved.push(b[i]);
}
for (let i = 0; i < ecLen; i++) {
for (const b of ecBlks) interleaved.push(b[i]);
}
const stream = [];
for (const cw of interleaved) {
for (let i = 7; i >= 0; i--) stream.push((cw >> i) & 1);
}
for (let i = 0; i < REMAINDER[version]; i++) stream.push(0);
const size = version * 4 + 17;
const base = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
const res = Array.from({ length: size }, () => new Uint8Array(size));
const setMod = (r, c, val) => { base[r][c] = val; res[r][c] = 1; };
const placeFinder = (tr, tc) => {
for (let dr = -1; dr <= 7; dr++) {
for (let dc = -1; dc <= 7; dc++) {
const r = tr + dr;
const c = tc + dc;
if (r < 0 || r >= size || c < 0 || c >= size) continue;
const dark = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
setMod(r, c, dark ? 1 : 0);
}
}
};
placeFinder(0, 0);
placeFinder(0, size - 7);
placeFinder(size - 7, 0);
for (const ar of ALIGN[version]) {
for (const ac of ALIGN[version]) {
if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
for (let dr = -2; dr <= 2; dr++) {
for (let dc = -2; dc <= 2; dc++) {
setMod(ar + dr, ac + dc, (Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0)) ? 1 : 0);
}
}
}
}
for (let i = 8; i < size - 8; i++) {
const v = i % 2 === 0 ? 1 : 0;
if (!res[6][i]) setMod(6, i, v);
if (!res[i][6]) setMod(i, 6, v);
}
setMod(4 * version + 9, 8, 1);
for (let i = 0; i < 9; i++) {
if (i !== 6) { res[8][i] = 1; res[i][8] = 1; }
}
for (let i = 0; i < 8; i++) {
res[8][size - 1 - i] = 1;
if (i < 7) res[size - 1 - i][8] = 1;
}
if (version >= 7) {
const vb = versionBits(version);
for (let i = 0; i < 18; i++) {
const bit = (vb >> i) & 1;
const a = Math.floor(i / 3);
const b = size - 11 + (i % 3);
setMod(a, b, bit);
setMod(b, a, bit);
}
}
let bi = 0;
let up = true;
for (let col = size - 1; col > 0; col -= 2) {
if (col === 6) col--;
for (let step = 0; step < size; step++) {
const r = up ? size - 1 - step : step;
for (let dc = 0; dc < 2; dc++) {
const c = col - dc;
if (!res[r][c]) base[r][c] = bi < stream.length ? stream[bi++] : 0;
}
}
up = !up;
}
let bestScore = Infinity;
let bestGrid = null;
for (let m = 0; m < 8; m++) {
const grid = base.map((row, r) => row.map((v, c) => (res[r][c] ? (v === 1 ? 1 : 0) : (MASKS[m](r, c) ? v ^ 1 : v))));
const fmt = formatBits(m);
for (let i = 0; i < 15; i++) {
const bit = (fmt >> i) & 1;
if (i < 6) grid[i][8] = bit;
else if (i < 8) grid[i + 1][8] = bit;
else grid[size - 15 + i][8] = bit;
if (i < 8) grid[8][size - 1 - i] = bit;
else if (i < 9) grid[8][15 - i] = bit;
else grid[8][14 - i] = bit;
}
const s = penalty(grid);
if (s < bestScore) { bestScore = s; bestGrid = grid; }
}
return bestGrid;
}
return { encode };
})();
function drawQRToCanvas(canvas, matrix, targetSize = 244) {
if (!canvas || !matrix) return;
const modules = matrix.length;
const quiet = 2;
const totalModules = modules + quiet * 2;
const scale = Math.max(2, Math.floor((targetSize * 2) / totalModules));
const pxSize = totalModules * scale;
canvas.width = pxSize;
canvas.height = pxSize;
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, pxSize, pxSize);
ctx.fillStyle = '#000000';
for (let r = 0; r < modules; r++) {
for (let c = 0; c < modules; c++) {
if (matrix[r][c]) {
ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
}
}
}
}
function renderQrisPosterPngDataUrl(qrisResult, labelText = '') {
if (!qrisResult || !qrisResult.payload) return '';
const matrix = QRGen.encode(qrisResult.payload);
const card = document.createElement('canvas');
const W = 820;
const H = 980;
card.width = W;
card.height = H;
const ctx = card.getContext('2d');
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, W, H);
const logoScale = 150 / 3000;
ctx.save();
ctx.translate((W - 150) / 2, 40);
ctx.scale(logoScale, logoScale);
ctx.fillStyle = '#000000';
ctx.fill(new Path2D(QRIS_LOGO_SVG_PATH));
ctx.restore();
ctx.textAlign = 'center';
ctx.fillStyle = '#0f172a';
ctx.font = '800 30px Arial, sans-serif';
ctx.fillText(String(qrisResult.merchant?.name || 'SD MUHAMMADIYAH 1 SEDATI'), W / 2, 138);
if (labelText) {
ctx.fillStyle = '#475569';
ctx.font = '600 20px Arial, sans-serif';
ctx.fillText(String(labelText).slice(0, 56), W / 2, 168);
}
ctx.fillStyle = '#f8fafc';
ctx.strokeStyle = '#e2e8f0';
ctx.lineWidth = 2;
ctx.beginPath();
if (ctx.roundRect) {
ctx.roundRect(120, 190, W - 240, 108, 18);
} else {
ctx.rect(120, 190, W - 240, 108);
}
ctx.fill();
ctx.stroke();
ctx.fillStyle = '#64748b';
ctx.font = '700 18px Arial, sans-serif';
ctx.fillText('TOTAL PEMBAYARAN', W / 2, 226);
ctx.fillStyle = '#ea2b3f';
ctx.font = '900 46px Arial, sans-serif';
const amtText = qrisResult.isDynamic ? ('Rp ' + Number(qrisResult.amount).toLocaleString('id-ID')) : 'Nominal Bebas';
ctx.fillText(amtText, W / 2, 278);
const stageX = 80;
const stageY = 326;
const stageW = W - 160;
const stageH = 590;
ctx.save();
ctx.translate(stageX, stageY);
ctx.scale(1.8, 1.8);
ctx.fillStyle = '#ea2b3f';
ctx.fill(new Path2D('M0,0 L32,32 L16,32 L16,110 L0,126 Z'));
ctx.restore();
ctx.save();
ctx.translate(stageX + stageW - 148, stageY + stageH - 148);
ctx.scale(1.8, 1.8);
ctx.fillStyle = '#ea2b3f';
ctx.fill(new Path2D('M82,0 L82,82 L0,82 L22,62 L60,62 L60,22 Z'));
ctx.restore();
const qrBoxSize = 500;
const qrX = (W - qrBoxSize) / 2;
const qrY = stageY + 42;
const modules = matrix.length;
const quiet = 2;
const cell = Math.floor(qrBoxSize / (modules + quiet * 2));
const actualSize = cell * (modules + quiet * 2);
const offsetX = qrX + Math.floor((qrBoxSize - actualSize) / 2);
const offsetY = qrY + Math.floor((qrBoxSize - actualSize) / 2);
ctx.fillStyle = '#ffffff';
ctx.fillRect(offsetX, offsetY, actualSize, actualSize);
ctx.fillStyle = '#000000';
for (let r = 0; r < modules; r++) {
for (let c = 0; c < modules; c++) {
if (matrix[r][c]) {
ctx.fillRect(offsetX + (c + quiet) * cell, offsetY + (r + quiet) * cell, cell, cell);
}
}
}
return card.toDataURL('image/png');
}
function downloadQrisPng(qrisResult, fileNameBase = 'QRIS-MUSADA', labelText = '') {
const dataUrl = renderQrisPosterPngDataUrl(qrisResult, labelText);
if (!dataUrl) return;
const a = document.createElement('a');
const safeName = String(fileNameBase || 'QRIS-MUSADA').replace(/[^a-z0-9-]+/gi, '-');
a.download = `${safeName}-${qrisResult.amount || 'statis'}.png`;
a.href = dataUrl;
a.click();
}
window.QrisEngine = Object.freeze({
DEFAULT_STATIC_QRIS,
crc16ccitt,
parseTLV,
buildDynamicQRIS,
encodeQrMatrix: QRGen.encode,
drawQRToCanvas,
renderQrisPosterPngDataUrl,
downloadQrisPng
});
})();