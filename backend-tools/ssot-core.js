const fs = require('fs');
const shared = require('../login/public/assets/js/ssot-shared');
function parseTsvFile(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (!lines.length) return [];
  const headerIdx = lines.findIndex((l) => /^(no|no\s+induk|nama)\t/i.test(l.trim()));
  const start = headerIdx >= 0 ? headerIdx : 0;
  const headers = lines[start].split('\t').map((h) => h.trim());
  const rows = [];
  for (let i = start + 1; i < lines.length; i++) {
    const cols = lines[i].split('\t');
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = (cols[idx] || '').trim();
    });
    rows.push(obj);
  }
  return rows;
}
function findCol(row, ...keys) {
  for (const k of keys) {
    const target = String(k).trim().toLowerCase();
    const foundKey = Object.keys(row || {}).find((rk) => rk.trim().toLowerCase() === target);
    if (foundKey && row[foundKey] !== undefined && String(row[foundKey]).trim() !== '') {
      return String(row[foundKey]).trim();
    }
  }
  return '';
}
module.exports = {
  ...shared,
  formatClassLabel: shared.formatClassLabelFromId,
  buildLibraryMember: shared.buildLibraryMemberPayload,
  parseTsvFile,
  findCol
};