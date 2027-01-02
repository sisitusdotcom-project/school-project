document.addEventListener('DOMContentLoaded', async () => {
  const rootEl = document.getElementById('alumni-directory-root');
  if (!rootEl) return;
  const esc = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fetchJson = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  rootEl.innerHTML = '<p class="loading-text">Memuat direktori alumni SD Muhammadiyah 1 Sedati...</p>';
  try {
    const raw = await fetchJson('https://musada-sd-default-rtdb.firebaseio.com/public/alumni.json');
    const items = raw && typeof raw === 'object'
      ? Object.values(raw).filter((a) => a && a.name).map((a) => ({
        id: a.id || '',
        nis: String(a.nis || '').trim(),
        name: a.name || '',
        gender: String(a.gender || '').trim(),
        graduationBatch: Number(a.graduationBatch || 0) || 0,
        graduationYear: String(a.graduationYear || '').trim(),
        schoolType: String(a.schoolType || '').trim(),
        destinationSchool: String(a.destinationSchool || '').trim(),
        currentActivity: String(a.currentActivity || '').trim(),
        achievements: String(a.achievements || '').trim()
      }))
      : [];
    items.sort((a, b) => {
      if (b.graduationBatch !== a.graduationBatch) return b.graduationBatch - a.graduationBatch;
      return a.name.localeCompare(b.name, 'id');
    });
    if (!items.length) {
      rootEl.innerHTML = '<div class="alumni-empty">Belum ada data alumni yang dipublikasikan.</div>';
      return;
    }
    const batchMap = new Map();
    const typeSet = new Set();
    let trackedTotal = 0;
    items.forEach((a) => {
      if (a.graduationBatch > 0 && !batchMap.has(a.graduationBatch)) {
        batchMap.set(a.graduationBatch, a.graduationYear);
      }
      if (a.schoolType) typeSet.add(a.schoolType);
      if (a.destinationSchool) trackedTotal += 1;
    });
    const batchOpts = Array.from(batchMap.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([b, yr]) => `<option value="${b}">Angkatan ${b}${yr ? ` (${esc(yr)})` : ''}</option>`)
      .join('');
    const typeOpts = Array.from(typeSet)
      .sort((a, b) => a.localeCompare(b, 'id'))
      .map((t) => `<option value="${esc(t)}">${esc(t)}</option>`)
      .join('');
    rootEl.innerHTML = `
      <div class="alumni-stats-grid">
        <div class="alumni-stat-box">
          <div class="alumni-stat-icon"><i class="ph-bold ph-graduation-cap"></i></div>
          <div><div class="alumni-stat-val">${items.length}</div><div class="alumni-stat-label">Total Alumni Terdaftar</div></div>
        </div>
        <div class="alumni-stat-box">
          <div class="alumni-stat-icon"><i class="ph-bold ph-calendar-check"></i></div>
          <div><div class="alumni-stat-val">${batchMap.size}</div><div class="alumni-stat-label">Angkatan Kelulusan</div></div>
        </div>
        <div class="alumni-stat-box">
          <div class="alumni-stat-icon"><i class="ph-bold ph-buildings"></i></div>
          <div><div class="alumni-stat-val">${trackedTotal}</div><div class="alumni-stat-label">Terlacak Sekolah Lanjutan</div></div>
        </div>
      </div>
      <div class="alumni-info-note">
        <i class="ph-bold ph-info"></i>
        <span>Bagi alumni yang ingin memperbarui data sekolah lanjutan, aktivitas, atau prestasi, silakan hubungi <a href="https://wa.me/6285964399398" target="_blank" rel="noopener">Bagian Kesiswaan / Layanan Resmi Sekolah</a>.</span>
      </div>
      <div class="alumni-toolbar">
        <div class="alumni-input-wrap">
          <i class="ph-bold ph-magnifying-glass"></i>
          <input type="text" id="public-alumni-search" class="alumni-search-input" placeholder="Cari nama, NIS, atau sekolah...">
        </div>
        <select id="public-alumni-batch" class="alumni-filter-select">
          <option value="">Semua Angkatan</option>
          ${batchOpts}
        </select>
        <select id="public-alumni-gender" class="alumni-filter-select">
          <option value="">Semua L/P</option>
          <option value="Laki-laki">Laki-laki</option>
          <option value="Perempuan">Perempuan</option>
        </select>
        <select id="public-alumni-type" class="alumni-filter-select">
          <option value="">Semua Jenjang</option>
          ${typeOpts}
        </select>
      </div>
      <div class="alumni-meta-bar">
        <span id="public-alumni-count"></span>
        <span id="public-alumni-page-info"></span>
      </div>
      <div id="public-alumni-grid" class="alumni-grid"></div>
      <div id="public-alumni-pagination" class="alumni-pagination"></div>
    `;
    const pageSize = 24;
    let currentPage = 1;
    const searchEl = document.getElementById('public-alumni-search');
    const batchEl = document.getElementById('public-alumni-batch');
    const genderEl = document.getElementById('public-alumni-gender');
    const typeEl = document.getElementById('public-alumni-type');
    const gridEl = document.getElementById('public-alumni-grid');
    const countEl = document.getElementById('public-alumni-count');
    const pageInfoEl = document.getElementById('public-alumni-page-info');
    const pagEl = document.getElementById('public-alumni-pagination');
    const render = () => {
      const q = (searchEl.value || '').trim().toLowerCase();
      const bVal = batchEl.value;
      const gVal = genderEl.value;
      const tVal = typeEl.value;
      const filtered = items.filter((a) => {
        if (bVal && String(a.graduationBatch) !== bVal) return false;
        if (gVal && a.gender !== gVal) return false;
        if (tVal && a.schoolType !== tVal) return false;
        if (!q) return true;
        return a.name.toLowerCase().includes(q)
          || a.nis.toLowerCase().includes(q)
          || a.destinationSchool.toLowerCase().includes(q)
          || a.currentActivity.toLowerCase().includes(q);
      });
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      if (currentPage > totalPages) currentPage = totalPages;
      const startIdx = (currentPage - 1) * pageSize;
      const pageItems = filtered.slice(startIdx, startIdx + pageSize);
      countEl.textContent = `Menampilkan ${filtered.length} alumni`;
      pageInfoEl.textContent = `Halaman ${currentPage} dari ${totalPages}`;
      gridEl.innerHTML = pageItems.length ? pageItems.map((a) => `
        <article class="alumni-card">
          <div class="alumni-card-top">
            <h3 class="alumni-card-name">${esc(a.name)}</h3>
            <span class="alumni-badge">${a.graduationBatch ? `Angkatan ${a.graduationBatch}` : 'Alumni'}</span>
          </div>
          <div class="alumni-card-meta">
            ${a.nis ? `<span><i class="ph-bold ph-hash"></i> NIS ${esc(a.nis)}</span>` : ''}
            ${a.gender ? `<span><i class="ph-bold ph-user"></i> ${esc(a.gender)}</span>` : ''}
            <span><i class="ph-bold ph-calendar"></i> Lulus ${esc(a.graduationYear || '-')}</span>
          </div>
          ${(a.destinationSchool || a.currentActivity || a.achievements) ? `
            <div class="alumni-card-dest">
              ${a.destinationSchool ? `<div><strong>Lanjutan:</strong> ${esc(a.destinationSchool)}${a.schoolType ? ` (${esc(a.schoolType)})` : ''}</div>` : ''}
              ${a.currentActivity ? `<div><strong>Aktivitas:</strong> ${esc(a.currentActivity)}</div>` : ''}
              ${a.achievements ? `<div><strong>Prestasi:</strong> ${esc(a.achievements)}</div>` : ''}
            </div>
          ` : ''}
        </article>
      `).join('') : '<div class="alumni-empty">Tidak ada data alumni yang cocok dengan pencarian Anda.</div>';
      pagEl.innerHTML = '';
      if (totalPages > 1) {
        const addBtn = (label, page, disabled, active) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `alumni-page-btn${active ? ' active' : ''}`;
          btn.textContent = label;
          btn.disabled = disabled;
          btn.addEventListener('click', () => {
            currentPage = page;
            render();
          });
          pagEl.appendChild(btn);
        };
        addBtn('Sebelumnya', Math.max(1, currentPage - 1), currentPage === 1, false);
        const startP = Math.max(1, currentPage - 2);
        const endP = Math.min(totalPages, currentPage + 2);
        for (let p = startP; p <= endP; p += 1) {
          addBtn(String(p), p, false, p === currentPage);
        }
        addBtn('Berikutnya', Math.min(totalPages, currentPage + 1), currentPage === totalPages, false);
      }
    };
    const onFilterChange = () => {
      currentPage = 1;
      render();
    };
    searchEl.addEventListener('input', onFilterChange);
    batchEl.addEventListener('change', onFilterChange);
    genderEl.addEventListener('change', onFilterChange);
    typeEl.addEventListener('change', onFilterChange);
    render();
  } catch (err) {
    console.error(err);
    rootEl.innerHTML = '<div class="alumni-empty">Gagal memuat data alumni saat ini. Silakan coba lagi nanti.</div>';
  }
});