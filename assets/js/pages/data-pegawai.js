document.addEventListener('DOMContentLoaded', async () => {
  const pegawaiList = document.querySelector('.pegawai-list');
  if (!pegawaiList) return;
  pegawaiList.innerHTML = '<p class="loading-text">Memuat data pegawai...</p>';
  const esc = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fetchJson = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const ssot = window.MusadaSSOT || null;
  const resolvePhoto = (raw) => (ssot && ssot.normalizePublicImageUrl)
    ? ssot.normalizePublicImageUrl(raw, 400, '/assets/img/logo/logo.webp')
    : (raw || '/assets/img/logo/logo.webp');
  try {
    let list = [];
    const liveData = await fetchJson('https://musada-sd-default-rtdb.firebaseio.com/public/gtk.json');
    if (liveData && typeof liveData === 'object') {
      list = Object.values(liveData).filter((p) => p && p.nama && p.status !== 'Nonaktif');
      if (ssot && ssot.compareGtkHierarchy) {
        list.sort((a, b) => ssot.compareGtkHierarchy(a, b));
      } else {
        list.sort((a, b) => {
          const aHead = String(a.jabatan || '').toLowerCase().includes('kepala sekolah') ? 0 : 1;
          const bHead = String(b.jabatan || '').toLowerCase().includes('kepala sekolah') ? 0 : 1;
          if (aHead !== bHead) return aHead - bHead;
          return String(a.nama || '').localeCompare(String(b.nama || ''), 'id');
        });
      }
    }
    if (!list.length) throw new Error('Data pegawai kosong');
    pegawaiList.innerHTML = '';
    list.forEach((pegawai) => {
      const card = document.createElement('div');
      card.className = 'pegawai-card';
      const photoUrl = resolvePhoto(pegawai.foto);
      card.innerHTML = `
        <div class="pegawai-photo-col">
          <img src="${esc(photoUrl)}" alt="${esc(pegawai.nama)}" class="pegawai-photo">
          <a href="${esc(pegawai.tupoksi_url || '#')}" class="btn-tupoksi">Belum ada Tupoksi</a>
        </div>
        <div class="pegawai-info-col">
          <table class="pegawai-table">
            <tr>
              <th>Nama</th>
              <td>: <strong>${esc(pegawai.nama)}</strong></td>
            </tr>
            <tr>
              <th>Jabatan</th>
              <td>: ${esc(pegawai.jabatan || '-')}</td>
            </tr>
            <tr>
              <th>Tempat Tanggal Lahir</th>
              <td>: ${esc(pegawai.ttl || '-')}</td>
            </tr>
            <tr>
              <th>Jenis Kelamin</th>
              <td>: ${esc(pegawai.jenis_kelamin || '-')}</td>
            </tr>
            <tr>
              <th>Pangkat Golongan</th>
              <td>: ${esc(pegawai.pangkat_golongan || '-')}</td>
            </tr>
          </table>
          <a href="${esc(pegawai.detail_url || '#')}" class="btn-detail-full">Lihat Detail &raquo;</a>
        </div>
      `;
      pegawaiList.appendChild(card);
    });
  } catch (error) {
    console.error(error);
    pegawaiList.innerHTML = '<p class="error-text">Gagal memuat data pegawai.</p>';
  }
});