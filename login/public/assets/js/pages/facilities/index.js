const FacilitiesPages = {
  async renderDashboard(container) {
    Router.setTitle('Dasbor Sarpras', 'Ringkasan inventaris aset, kondisi fasilitas, dan pemantauan pemeliharaan sekolah.');
    const today = new Date();
    const dateStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr(today) : today.toISOString().slice(0, 10);
    const user = Auth.userData || Auth.currentUser || {};
    const uid = user.uid || Auth.currentUser?.uid;
    const [assetsData, roomsData, maintenanceData, loansData, myAtt] = await Promise.all([
      DB.getFacilityAssets(),
      DB.getFacilityRooms(),
      DB.getFacilityMaintenance(),
      DB._readCollection ? DB._readCollection('facilities/loans', {}) : Promise.resolve({}),
      DB.getTeacherAttendance(dateStr, uid).catch(() => null)
    ]);
    const assets = DB.toArray(assetsData);
    const rooms = DB.toArray(roomsData);
    const maintenance = DB.toArray(maintenanceData).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const loans = DB.toArray(loansData).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    const baikCount = assets.filter((a) => !a.condition || a.condition === 'Baik' || a.status === 'Baik').length;
    const activeLoans = loans.filter((l) => l && !String(l.status || '').toLowerCase().includes('kembali'));
    const openMaintenance = maintenance.filter((m) => m && !String(m.status || '').toLowerCase().includes('selesai'));
    const heroHtml = AppConfig.getUnitHeroHtml({
      user,
      attendanceRecord: myAtt,
      position: 'Waka / Staf Sarpras',
      date: today
    });
    const recentMaintRows = maintenance.slice(0, 6).map((m) => `
      <tr>
        <td><strong>${AppConfig.escapeHtml(m.title || m.item || m.facility || '-')}</strong></td>
        <td>${AppConfig.escapeHtml(m.date || '-')}</td>
        <td><span class="badge ${String(m.status || '').toLowerCase().includes('selesai') ? 'badge-success' : 'badge-warning'}">${AppConfig.escapeHtml(m.status || 'Proses')}</span></td>
      </tr>
    `).join('') || '<tr><td colspan="3" class="text-center text-muted">Belum ada catatan tiket pemeliharaan.</td></tr>';
    const activeLoanRows = activeLoans.slice(0, 6).map((l) => `
      <tr>
        <td><strong>${AppConfig.escapeHtml(l.item || l.facility || l.room || '-')}</strong></td>
        <td>${AppConfig.escapeHtml(l.borrower || l.borrowerName || '-')}</td>
        <td><span class="badge badge-info">${AppConfig.escapeHtml(l.status || 'Dipinjam')}</span></td>
      </tr>
    `).join('') || '<tr><td colspan="3" class="text-center text-muted">Tidak ada peminjaman fasilitas aktif saat ini.</td></tr>';
    container.innerHTML = `
      ${heroHtml}
      <section class="card-grid section-spacer">
        <div class="card stat-card">
          <div class="stat-icon stat-icon--primary"><i class="ph ph-building-office"></i></div>
          <div><p class="stat-value">${rooms.length}</p><p class="stat-label text-muted">Ruangan &amp; Gedung</p></div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon stat-icon--success"><i class="ph ph-archive-box"></i></div>
          <div><p class="stat-value">${assets.length}</p><p class="stat-label text-muted">Aset Inventaris (${baikCount} Baik)</p></div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon stat-icon--warning"><i class="ph ph-wrench"></i></div>
          <div><p class="stat-value">${openMaintenance.length}</p><p class="stat-label text-muted">Pemeliharaan Berjalan (${maintenance.length} Total)</p></div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon stat-icon--danger"><i class="ph ph-handshake"></i></div>
          <div><p class="stat-value">${activeLoans.length}</p><p class="stat-label text-muted">Peminjaman Aktif</p></div>
        </div>
      </section>
      <section class="dash-grid-2 section-spacer">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="ph ph-wrench"></i> Pemeliharaan Fasilitas Terbaru</h3>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Objek / Kerusakan</th><th>Tanggal</th><th>Status</th></tr></thead>
              <tbody>${recentMaintRows}</tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="ph ph-handshake"></i> Peminjaman Fasilitas Aktif</h3>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Barang / Ruangan</th><th>Peminjam</th><th>Status</th></tr></thead>
              <tbody>${activeLoanRows}</tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }
};