document.addEventListener('DOMContentLoaded', async () => {
  const nodes = Array.from(document.querySelectorAll('.node.has-avatar'));
  if (!nodes.length) return;
  const ssot = window.MusadaSSOT || null;
  const cleanName = (s) => ssot && ssot.cleanPersonName
    ? ssot.cleanPersonName(s)
    : String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const toTokens = (s) => String(s || '')
    .split(',')[0]
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
  try {
    const res = await fetch('https://musada-sd-default-rtdb.firebaseio.com/public/gtk.json');
    if (!res.ok) return;
    const raw = await res.json();
    if (!raw || typeof raw !== 'object') return;
    const list = Object.values(raw).filter((p) => p && p.nama && p.status !== 'Nonaktif');
    nodes.forEach((node) => {
      const img = node.querySelector('img.avatar-img');
      if (!img) return;
      const nameText = node.querySelector('.name-title')?.textContent || '';
      const roleText = node.querySelector('.role-title')?.textContent || img.alt || '';
      const targetClean = cleanName(nameText);
      const targetTokens = toTokens(nameText);
      const roleLower = roleText.toLowerCase().trim();
      let matched = list.find((p) => cleanName(p.nama) === targetClean);
      if (!matched && targetTokens.length) {
        matched = list.find((p) => {
          const pTokens = toTokens(p.nama);
          return targetTokens.every((t, idx) => pTokens[idx] && (pTokens[idx].startsWith(t) || t.startsWith(pTokens[idx])));
        });
      }
      if (!matched && roleLower) {
        matched = list.find((p) => String(p.jabatan || '').toLowerCase().includes(roleLower));
      }
      if (matched && matched.foto && !String(matched.foto).endsWith('logo.webp')) {
        img.src = ssot && ssot.normalizePublicImageUrl
          ? ssot.normalizePublicImageUrl(matched.foto, 400, img.src)
          : matched.foto;
      }
    });
  } catch (err) {
    console.warn('Gagal menyinkronkan foto struktur organisasi:', err);
  }
});