const PersonnelPages = {
  async renderDashboard(container) {
    const role = Auth.currentRole || AppConfig.ROLES.ADMIN;
    const assignments = typeof App !== 'undefined' && App.getAssignments ? App.getAssignments() : (Auth.currentAssignments || []);
    const canViewAttendance = typeof App !== 'undefined' && App.isRouteAllowed('#/admin/attendance', role);
    Router.setTitle('Humas & Personalia', 'Pusat komando administrasi kepegawaian, disiplin kerja, dan kemitraan sekolah.');
    const isAdmin = role === AppConfig.ROLES.ADMIN;
    const isWaka = isAdmin || assignments.includes('WAKA_HUMAS_PERSONALIA');
    const today = new Date();
    const todayStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr(today) : today.toISOString().split('T')[0];
    const [usersData, settingsData, attendanceData] = await Promise.all([
      DB.getAllUsers(),
      DB.getSettings(),
      DB.getTeacherAttendanceByDate(todayStr).catch(() => ({}))
    ]);
    const allUsers = DB.toArray(usersData);
    const gtkList = allUsers.filter((u) => AppConfig.isGTK(u));
    const guruCount = gtkList.filter((u) => AppConfig.isTeacher(u)).length;
    const tendikCount = gtkList.filter((u) => u.role === 'tendik').length;
    const totalGtk = gtkList.length;
    const attList = DB.toArray(attendanceData);
    const hadirToday = attList.filter((a) => a && (a.time_in || a.status === 'Hadir')).length;
    const user = Auth.userData || Auth.currentUser || {};
    const uid = user.uid || Auth.currentUser?.uid;
    const myAtt = attList.find((a) => a && (a.id === uid || a.teacherId === uid)) || null;
    const heroHtml = AppConfig.getDashboardHeroHtml({
      user,
      attendanceRecord: myAtt,
      position: 'Waka / Staf Personalia',
      date: today
    });
    const settings = settingsData || {};
    const scheduleDefs = AppConfig.SCHEDULE_DAY_DEFS;
    const geofenceCfg = AppConfig.getAttendanceGeofence ? AppConfig.getAttendanceGeofence(settings.attendanceRules) : { lat: -7.378448579234777, lng: 112.75929775962251, radiusMeters: 50, maxAccuracyMeters: 200 };
    const cutoffCfg = AppConfig.getPayrollCutoffConfig ? AppConfig.getPayrollCutoffConfig(settings.attendanceRules) : { startDay: 29, endDay: 28 };
    const renderScheduleRows = (group) => {
      const defs = scheduleDefs[group] || [];
      const currentGroup = settings.attendanceRules?.schedules?.[group] || {};
      return defs.map((d) => {
        const cur = currentGroup[d.key] || {};
        let status = d.status;
        if (cur.isOff || cur.status === 'off') status = 'off';
        else if (cur.isOptional || cur.status === 'optional') status = 'optional';
        else if (cur.isCustom || cur.status === 'custom') status = 'custom';
        else if (cur.inStart || cur.inEnd || cur.status === 'active') status = 'active';
        const inStartVal = cur.inStart || d.inStart;
        const inEndVal = cur.inEnd || d.inEnd;
        const outStartVal = cur.outStart || d.outStart;
        const outEndVal = cur.outEnd || d.outEnd;
        const customActivityVal = cur.customActivity || d.customActivity || '';
        let dynamicNote = d.note;
        if (status === 'off') {
          dynamicNote = 'Libur (Tidak Ada Absen)';
        } else if (status === 'custom') {
          dynamicNote = customActivityVal ? `Absensi Custom: ${customActivityVal}` : 'Absensi Custom (Kajian / Pelatihan)';
        } else if (status === 'optional') {
          dynamicNote = `Batas Masuk ${inEndVal} | Opsional (Pembinaan)`;
        } else if (inEndVal && outStartVal) {
          dynamicNote = `Batas Masuk ${inEndVal} | Pulang ${outStartVal}`;
        }
        return `<tr>
  <td>
    <strong>${d.label}</strong>
    <div class="text-muted sched-day-note">${dynamicNote}</div>
    <div class="sched-custom-wrap ${status === 'custom' ? '' : 'hidden'}" id="wrap-custom-${group}-${d.key}">
      <input type="text" class="form-control form-control-sm sched-custom-activity sched-${group}-activity" data-day="${d.key}" value="${AppConfig.escapeHtml(customActivityVal)}" placeholder="Nama Kegiatan (Kajian / Pelatihan)">
    </div>
  </td>
  <td>
    <select class="form-control sched-status-select sched-${group}-status" data-day="${d.key}" data-group="${group}">
      <option value="active" ${status === 'active' ? 'selected' : ''}>Wajib Masuk (Harian)</option>
      <option value="custom" ${status === 'custom' ? 'selected' : ''}>Absensi Custom (Kajian / Pelatihan)</option>
      <option value="optional" ${status === 'optional' ? 'selected' : ''}>Opsional (Pembinaan)</option>
      <option value="off" ${status === 'off' ? 'selected' : ''}>Libur</option>
    </select>
  </td>
  <td><input type="time" class="form-control sched-time-input sched-${group}-in-start" data-day="${d.key}" value="${inStartVal}"></td>
  <td><input type="time" class="form-control sched-time-input sched-${group}-in-end" data-day="${d.key}" value="${inEndVal}"></td>
  <td><input type="time" class="form-control sched-time-input sched-${group}-out-start" data-day="${d.key}" value="${outStartVal}"></td>
  <td><input type="time" class="form-control sched-time-input sched-${group}-out-end" data-day="${d.key}" value="${outEndVal}"></td>
</tr>`;
      }).join('');
    };
    container.innerHTML = `
      ${heroHtml}
      <section class="card-grid section-spacer">
        <div class="card stat-card">
          <div class="stat-icon stat-icon--primary"><i class="ph ph-identification-card"></i></div>
          <div><p class="stat-value">${totalGtk}</p><p class="stat-label text-muted">Total GTK Aktif</p></div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon stat-icon--success"><i class="ph ph-chalkboard-teacher"></i></div>
          <div><p class="stat-value">${guruCount}</p><p class="stat-label text-muted">Guru / Pendidik</p></div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon stat-icon--warning"><i class="ph ph-briefcase"></i></div>
          <div><p class="stat-value">${tendikCount}</p><p class="stat-label text-muted">Tenaga Kependidikan</p></div>
        </div>
        ${canViewAttendance ? `
        <a href="#/admin/attendance" class="card stat-card stat-card--interactive">
          <div class="stat-icon stat-icon--danger"><i class="ph ph-calendar-check"></i></div>
          <div><p class="stat-value">${hadirToday} / ${totalGtk}</p><p class="stat-label text-muted">Presensi Masuk Hari Ini (Lihat Detail)</p></div>
        </a>
        ` : `
        <div class="card stat-card">
          <div class="stat-icon stat-icon--danger"><i class="ph ph-calendar-check"></i></div>
          <div><p class="stat-value">${hadirToday} / ${totalGtk}</p><p class="stat-label text-muted">Presensi Masuk Hari Ini</p></div>
        </div>
        `}
      </section>
      <section class="card section-spacer">
        <div class="card-header">
          <h3 class="card-title"><i class="ph ph-navigation-arrow"></i> Menu Operasional Humas & Personalia</h3>
        </div>
        <div class="card-body">
          <div class="quick-nav-grid">
            ${App.renderQuickNav([
      { href: '#/personnel/data', icon: 'ph-folder-user', title: 'Data Kepegawaian', desc: 'Buku induk & berkas GTK' },
      { href: '#/personnel/leaves', icon: 'ph-calendar-check', title: 'Izin & Cuti GTK', desc: 'Verifikasi izin tidak masuk, udzur & hak cuti resmi' },
      { href: '#/admin/assignments', icon: 'ph-tree-structure', title: 'Distribusi Penugasan', desc: 'Plotting Waka, Tim & Wali Kelas' },
      { href: '#/admin/attendance', icon: 'ph-clock-user', title: 'Pantau Disiplin GTK', desc: 'Monitoring presensi GPS realtime' },
      { href: '#/personnel/evaluations', icon: 'ph-chart-line-up', title: 'Penilaian Kinerja SDM', desc: 'Rubrik 3 pilar Majelis Dikdasmen' },
      { href: '#/personnel/disciplinary', icon: 'ph-warning-octagon', title: 'Peringatan & Disiplin SDM', desc: 'Pencatatan teguran lisan, tertulis & SP' },
      { href: '#/personnel/portfolio', icon: 'ph-folder-star', title: 'Portofolio & Telaah GTK', desc: 'Rekam jejak pelatihan, diklat & verifikasi (ACC) berkas GTK' },
      { href: '#/humas/official-travel', icon: 'ph-airplane-takeoff', title: 'Verifikasi Perjalanan Dinas', desc: 'Validasi surat tugas & penetapan vakasi' },
      { href: '#/gtk/salary-slip', icon: 'ph-receipt', title: 'Slip Gaji Pribadi', desc: 'Rincian honorarium & gaji staf personalia' },
      { href: '#/personnel/complaints', icon: 'ph-chat-teardrop-dots', title: 'Layanan Pengaduan', desc: 'Aspirasi & masukan wali murid' },
      { href: '#/personnel/events', icon: 'ph-calendar-plus', title: 'Manajemen Acara', desc: 'Kepanitiaan agenda besar sekolah' },
      { href: '#/komite/activities', icon: 'ph-users-three', title: 'Kegiatan Paguyuban', desc: 'Agenda & kemitraan paguyuban wali murid' },
      { href: '#/komite/finance-paguyuban', icon: 'ph-wallet', title: 'Keuangan Paguyuban', desc: 'Transparansi kas paguyuban & komite' },
      { href: '#/personnel/partnerships', icon: 'ph-handshake', title: 'Kemitraan & MoU', desc: 'Kerja sama instansi eksternal' }
    ])}
          </div>
        </div>
      </section>
      ${isWaka ? `
      <section class="card section-spacer">
        <div class="card-header mk-header">
          <h3 class="card-title"><i class="ph ph-clock"></i> Pengaturan Jam Operasional Mingguan GTK & Guru Ummi (Senin - Sabtu)</h3>
          <div class="badge-group">
            <span class="badge badge-success"><i class="ph ph-repeat"></i> Otomatis Mingguan</span>
            <span class="badge badge-primary">Jadwal Resmi</span>
          </div>
        </div>
        <div class="card-body">
          <form id="form-attendance-time-settings">
            <div class="sched-toolbar">
              <div class="sched-tab-group">
                <button type="button" class="btn btn-sm btn-primary sched-tab-btn active" id="btn-tab-gtk"><i class="ph ph-briefcase"></i> Jadwal GTK / Tendik</button>
                <button type="button" class="btn btn-sm btn-outline sched-tab-btn" id="btn-tab-ummi"><i class="ph ph-book-open"></i> Jadwal Guru Ummi</button>
              </div>
              <div class="sched-actions-row">
                <button type="button" class="btn btn-sm btn-outline sched-reset-btn" id="btn-reset-default-sched"><i class="ph ph-arrow-counter-clockwise"></i> Terapkan Jadwal Default Resmi</button>
                <label class="form-switch" title="Jika dicentang, guru bisa absen kapan saja tanpa dibatasi jam buka/tutup presensi.">
                  <input type="checkbox" id="set-flexible-time" ${settings.attendanceRules?.allowFlexibleTime ? 'checked' : ''}>
                  <span><strong>Mode Fleksibel:</strong> Bolehkan absensi kapan saja (jam bebas / tanpa batas jam buka)</span>
                </label>
              </div>
            </div>
            <div class="panel-callout attendance-guide-callout">
              <div><i class="ph ph-check-circle attendance-guide-callout-success"></i> <strong>Hari Ini Untuk Hari Ini (Anti-Retroaktif):</strong> Perubahan jadwal mingguan ini berlaku <strong>mulai hari ini (${todayStr})</strong> dan tidak mengubah riwayat absensi guru di masa lalu. Untuk pekan tidak efektif / hari libur sementara, gunakan <strong>Kalender Pengecualian Per Tanggal</strong> di bawah agar jadwal standar mingguan tetap utuh.</div>
              <div><i class="ph ph-info"></i> <strong>Aturan Keterlambatan:</strong> Batas akhir absen = jam yang tertulis. Lewat 1 menit (misal 06.46 bagi GTK atau 07.16 bagi Ummi) otomatis terhitung terlambat. Hari Sabtu bersifat opsional (pembinaan). Guru Ummi hari Jumat libur.</div>
              <div><i class="ph ph-sliders"></i> <strong>Mode Fleksibel:</strong> Biarkan tidak dicentang untuk hari kerja normal agar jam disiplin ditegakkan. Centang hanya jika ada agenda khusus (ujian, rapat luar, dsb) di mana pengajar hadir/pulang di jam bebas.</div>
            </div>
            <div id="pane-sched-gtk">
              <h4 class="sched-pane-title">Jadwal Guru & Tenaga Kependidikan (GTK / Tendik)</h4>
              <div class="table-wrap">
                <table class="table">
                  <thead><tr><th>Hari & Catatan</th><th>Status Hari</th><th>Mulai Masuk</th><th>Batas Masuk</th><th>Mulai Pulang</th><th>Batas Pulang</th></tr></thead>
                  <tbody>${renderScheduleRows('gtk')}</tbody>
                </table>
              </div>
            </div>
            <div id="pane-sched-ummi" class="hidden">
              <h4 class="sched-pane-title">Jadwal Khusus Guru Ummi / Qur'an</h4>
              <div class="table-wrap">
                <table class="table">
                  <thead><tr><th>Hari & Catatan</th><th>Status Hari</th><th>Mulai Masuk</th><th>Batas Masuk</th><th>Mulai Pulang</th><th>Batas Pulang</th></tr></thead>
                  <tbody>${renderScheduleRows('ummi')}</tbody>
                </table>
              </div>
            </div>
            <button type="submit" class="btn btn-primary sched-save-btn"><i class="ph ph-floppy-disk"></i> Simpan Seluruh Jadwal Presensi</button>
          </form>
        </div>
      </section>
      <section class="card section-spacer">
        <div class="card-header mk-header">
          <h3 class="card-title"><i class="ph ph-calendar-x"></i> Kalender Pengecualian &amp; Jadwal Khusus Per Tanggal</h3>
          <span class="badge badge-primary">Disarankan Untuk Pekan Tidak Efektif / Libur</span>
        </div>
        <div class="card-body">
          <p class="text-muted sched-override-note">
            <i class="ph ph-info"></i> Gunakan fitur ini saat ada <strong>pekan tidak efektif pasca ujian, libur khusus, atau jam pulang dipercepat</strong> pada tanggal tertentu. Jadwal hanya berubah untuk rentang tanggal yang dipilih tanpa merusak jadwal mingguan standar maupun riwayat absensi sebelumnya.
          </p>
          <form id="form-attendance-override" class="sched-override-form">
            <div class="sched-override-grid">
              <div class="form-group">
                <label>Nama Agenda / Keterangan</label>
                <input type="text" id="ov-title" class="form-control" placeholder="Contoh: Pekan Tidak Efektif Pasca Ujian" required>
              </div>
              <div class="form-group">
                <label>Dari Tanggal</label>
                <input type="date" id="ov-start" class="form-control" value="${todayStr}" required>
              </div>
              <div class="form-group">
                <label>Sampai Tanggal</label>
                <input type="date" id="ov-end" class="form-control" value="${todayStr}" required>
              </div>
              <div class="form-group">
                <label>Berlaku Untuk</label>
                <select id="ov-group" class="form-control">
                  <option value="all">Semua (GTK &amp; Guru Ummi)</option>
                  <option value="gtk">Hanya GTK / Tendik</option>
                  <option value="ummi">Hanya Guru Ummi</option>
                </select>
              </div>
              <div class="form-group">
                <label>Status Hari</label>
                <select id="ov-status" class="form-control">
                  <option value="active">Wajib Masuk (Jam Khusus)</option>
                  <option value="off">Libur (Tidak Ada Absen)</option>
                  <option value="custom">Absensi Custom (Kajian / Pelatihan)</option>
                  <option value="optional">Opsional (Pembinaan)</option>
                </select>
              </div>
              <div class="form-group">
                <label>Mulai Masuk</label>
                <input type="time" id="ov-in-start" class="form-control" value="06:00">
              </div>
              <div class="form-group">
                <label>Batas Masuk</label>
                <input type="time" id="ov-in-end" class="form-control" value="08:00">
              </div>
              <div class="form-group">
                <label>Mulai Pulang</label>
                <input type="time" id="ov-out-start" class="form-control" value="11:30">
              </div>
              <div class="form-group">
                <label>Batas Pulang</label>
                <input type="time" id="ov-out-end" class="form-control" value="17:30">
              </div>
            </div>
            <div class="sched-override-actions">
              <label class="form-switch" title="Centang agar tanggal libur/akhir pekan mingguan (Sabtu/Minggu/Jumat Ummi) di dalam rentang tetap libur/opsional.">
                <input type="checkbox" id="ov-respect-weekly-off" checked>
                <span>Lewati libur &amp; akhir pekan mingguan (hanya ubah hari kerja reguler)</span>
              </label>
              <button type="submit" class="btn btn-primary btn-sm"><i class="ph ph-plus-circle"></i> Simpan Pengecualian Tanggal</button>
            </div>
          </form>
          <div id="overrides-list-wrap" class="table-wrap sched-override-table-wrap"></div>
        </div>
      </section>
      <section class="card section-spacer">
        <div class="card-header mk-header">
          <h3 class="card-title"><i class="ph ph-map-pin-area"></i> Lokasi Presensi (Geofence) &amp; Cutoff Penggajian</h3>
          <span class="badge badge-primary">Pengaturan Dinamis</span>
        </div>
        <div class="card-body">
          <p class="text-muted sched-override-note">
            <i class="ph ph-info"></i> Atur titik koordinat sekolah, radius jarak presensi yang diizinkan, batas akurasi GPS, serta tanggal tutup buku (cutoff) rekap penggajian &amp; slip gaji.
          </p>
          <form id="form-attendance-geofence-cutoff">
            <div class="sched-override-grid">
              <div class="form-group">
                <label>Latitude Titik Presensi</label>
                <input type="number" step="any" id="set-geo-lat" class="form-control" value="${geofenceCfg.lat}" required>
              </div>
              <div class="form-group">
                <label>Longitude Titik Presensi</label>
                <input type="number" step="any" id="set-geo-lng" class="form-control" value="${geofenceCfg.lng}" required>
              </div>
              <div class="form-group">
                <label>Radius Area Sekolah (Meter)</label>
                <input type="number" min="10" max="5000" id="set-geo-radius" class="form-control" value="${geofenceCfg.radiusMeters}" required>
              </div>
              <div class="form-group">
                <label>Maksimal Akurasi GPS (Meter)</label>
                <input type="number" min="20" max="2000" id="set-geo-acc" class="form-control" value="${geofenceCfg.maxAccuracyMeters}" required>
              </div>
              <div class="form-group">
                <label>Tanggal Mulai Cutoff (1–28)</label>
                <input type="number" min="1" max="28" id="set-cutoff-start" class="form-control" value="${cutoffCfg.startDay}" required>
              </div>
              <div class="form-group">
                <label>Tanggal Selesai Cutoff (1–31)</label>
                <input type="number" min="1" max="31" id="set-cutoff-end" class="form-control" value="${cutoffCfg.endDay}" required>
              </div>
            </div>
            <div class="sched-override-actions">
              <button type="submit" class="btn btn-primary btn-sm"><i class="ph ph-floppy-disk"></i> Simpan Lokasi &amp; Cutoff</button>
            </div>
          </form>
        </div>
      </section>
      <section class="card">
        <div class="card-header mk-header">
          <h3 class="card-title"><i class="ph ph-calendar-blank"></i> Batasan Rentang Tanggal Presensi (Opsional)</h3>
          <span class="badge badge-outline">Bisa Dikosongkan (Aktif Terus)</span>
        </div>
        <div class="card-body">
          <p class="text-muted attendance-date-desc">
            <i class="ph ph-info"></i> <strong>Keterangan untuk Personalia:</strong> Bagian ini bersifat <em>opsional</em>. Biarkan kedua tanggal kosong agar presensi sekolah aktif otomatis sepanjang tahun tanpa perlu diatur ulang (sangat direkomendasikan). Anda hanya perlu mengisi tanggal jika ingin membatasi gerbang presensi hanya buka pada rentang tanggal tertentu (misalnya menjelang libur panjang sekolah).
          </p>
          <form id="form-attendance-date-settings" class="attendance-date-form">
            <div class="attendance-date-inputs">
              <div class="form-group compact-field attendance-field">
                <label>Mulai Berlaku (Opsional)</label>
                <input id="set-date-start" type="date" value="${settings.attendanceRules?.attendanceStartDate || ''}">
              </div>
              <div class="form-group compact-field attendance-field">
                <label>Sampai Tanggal (Opsional)</label>
                <input id="set-date-end" type="date" value="${settings.attendanceRules?.attendanceEndDate || ''}">
              </div>
            </div>
            <div class="attendance-date-actions">
              <button type="button" id="btn-clear-date-settings" class="btn btn-outline"><i class="ph ph-arrows-counter-clockwise"></i> Kosongkan (Aktif Terus)</button>
              <button type="submit" class="btn btn-primary"><i class="ph ph-floppy-disk"></i> Simpan Rentang Tanggal</button>
            </div>
          </form>
        </div>
      </section>
      ` : ''}
    `;
    if (!isWaka) return;
    const bindSettingsForm = (formId, buildPayload) => {
      const form = document.getElementById(formId);
      if (!form) return;
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const isConfirmed = confirm('Anda akan memperbarui konfigurasi presensi GTK untuk seluruh sistem sekolah. Lanjutkan?');
        if (!isConfirmed) return;
        const btn = form.querySelector('button[type="submit"]') || form.querySelector('button');
        const originalHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
        try {
          const payload = buildPayload();
          const current = await DB.getSettings();
          const prevRules = current.attendanceRules || {};
          let extraUpdates = {};
          if (formId === 'form-attendance-time-settings' && payload.schedules) {
            const existingHist = AppConfig.toArray(prevRules.scheduleHistory || {})
              .filter((h) => h && h.effectiveFrom && h.schedules)
              .sort((a, b) => String(a.effectiveFrom).localeCompare(String(b.effectiveFrom)));
            if (!existingHist.length && prevRules.schedules) {
              existingHist.push({
                effectiveFrom: '2020-01-01',
                allowFlexibleTime: prevRules.allowFlexibleTime === true,
                schedules: prevRules.schedules,
                savedAt: Date.now() - 1000
              });
            }
            const nextHist = existingHist.filter((h) => h.effectiveFrom !== todayStr);
            nextHist.push({
              effectiveFrom: todayStr,
              allowFlexibleTime: payload.allowFlexibleTime === true,
              schedules: payload.schedules,
              savedAt: Date.now()
            });
            extraUpdates = {
              scheduleHistory: nextHist
                .sort((a, b) => String(a.effectiveFrom).localeCompare(String(b.effectiveFrom)))
                .slice(-30)
            };
          }
          const updatedRules = {
            ...prevRules,
            ...payload,
            ...extraUpdates
          };
          await DB.updateSettings({ attendanceRules: updatedRules });
          btn.innerHTML = '<i class="ph ph-check"></i> Berhasil Disimpan';
        } catch (error) {
          console.error('Gagal memperbarui pengaturan presensi', error);
          btn.innerHTML = '<i class="ph ph-x"></i> Gagal Menyimpan';
        } finally {
          setTimeout(() => {
            btn.disabled = false;
            btn.innerHTML = originalHtml;
          }, 2000);
        }
      });
    };
    const tabGtk = document.getElementById('btn-tab-gtk');
    const tabUmmi = document.getElementById('btn-tab-ummi');
    const paneGtk = document.getElementById('pane-sched-gtk');
    const paneUmmi = document.getElementById('pane-sched-ummi');
    const btnResetSched = document.getElementById('btn-reset-default-sched');
    if (btnResetSched) {
      btnResetSched.onclick = () => {
        ['gtk', 'ummi'].forEach((group) => {
          (scheduleDefs[group] || []).forEach((d) => {
            const sel = document.querySelector(`.sched-${group}-status[data-day="${d.key}"]`);
            if (sel) {
              sel.value = d.status;
              const wrap = document.getElementById(`wrap-custom-${group}-${d.key}`);
              if (wrap) wrap.classList.toggle('hidden', d.status !== 'custom');
            }
            const act = document.querySelector(`.sched-${group}-activity[data-day="${d.key}"]`);
            if (act) act.value = d.customActivity || '';
            const inS = document.querySelector(`.sched-${group}-in-start[data-day="${d.key}"]`);
            if (inS) inS.value = d.inStart;
            const inE = document.querySelector(`.sched-${group}-in-end[data-day="${d.key}"]`);
            if (inE) inE.value = d.inEnd;
            const outS = document.querySelector(`.sched-${group}-out-start[data-day="${d.key}"]`);
            if (outS) outS.value = d.outStart;
            const outE = document.querySelector(`.sched-${group}-out-end[data-day="${d.key}"]`);
            if (outE) outE.value = d.outEnd;
          });
        });
        alert('Jadwal default resmi telah dimuat ke formulir! Silakan klik "Simpan Seluruh Jadwal Presensi" di bawah.');
      };
    }
    container.addEventListener('change', (e) => {
      const target = e.target;
      if (target && target.classList.contains('sched-status-select')) {
        const group = target.getAttribute('data-group');
        const day = target.getAttribute('data-day');
        const wrap = document.getElementById(`wrap-custom-${group}-${day}`);
        if (wrap) wrap.classList.toggle('hidden', target.value !== 'custom');
      }
    });
    if (tabGtk && tabUmmi && paneGtk && paneUmmi) {
      tabGtk.onclick = () => {
        tabGtk.className = 'btn btn-sm btn-primary sched-tab-btn active';
        tabUmmi.className = 'btn btn-sm btn-outline sched-tab-btn';
        paneGtk.classList.remove('hidden');
        paneUmmi.classList.add('hidden');
      };
      tabUmmi.onclick = () => {
        tabUmmi.className = 'btn btn-sm btn-primary sched-tab-btn active';
        tabGtk.className = 'btn btn-sm btn-outline sched-tab-btn';
        paneUmmi.classList.remove('hidden');
        paneGtk.classList.add('hidden');
      };
    }
    bindSettingsForm('form-attendance-time-settings', () => {
      const collectGroupSchedule = (group) => {
        const result = {};
        (scheduleDefs[group] || []).forEach((d) => {
          const day = d.key;
          const status = document.querySelector(`.sched-${group}-status[data-day="${day}"]`)?.value || d.status;
          const inStart = document.querySelector(`.sched-${group}-in-start[data-day="${day}"]`)?.value || d.inStart;
          const inEnd = document.querySelector(`.sched-${group}-in-end[data-day="${day}"]`)?.value || d.inEnd;
          const outStart = document.querySelector(`.sched-${group}-out-start[data-day="${day}"]`)?.value || d.outStart;
          const outEnd = document.querySelector(`.sched-${group}-out-end[data-day="${day}"]`)?.value || d.outEnd;
          const customActivity = document.querySelector(`.sched-${group}-activity[data-day="${day}"]`)?.value || d.customActivity || '';
          const isOptional = status === 'optional';
          const isCustom = status === 'custom';
          result[day] = {
            inStart,
            inEnd,
            outStart,
            outEnd,
            status,
            attendanceType: isCustom ? 'custom' : 'daily',
            isCustom,
            customActivity: isCustom ? customActivity : '',
            isOff: status === 'off',
            isOptional,
            noLatePenalty: isOptional || isCustom
          };
        });
        return result;
      };
      const gtkSched = collectGroupSchedule('gtk');
      const ummiSched = collectGroupSchedule('ummi');
      const allowFlexible = document.getElementById('set-flexible-time')?.checked || false;
      return {
        scheduleVersion: 2,
        allowFlexibleTime: allowFlexible,
        schedules: {
          gtk: gtkSched,
          ummi: ummiSched
        },
        checkInStart: gtkSched.senin?.inStart || '06:00',
        checkInEnd: gtkSched.senin?.inEnd || '06:45',
        checkOutStart: gtkSched.senin?.outStart || '14:30',
        checkOutEnd: gtkSched.senin?.outEnd || '17:30'
      };
    });
    bindSettingsForm('form-attendance-geofence-cutoff', () => {
      const lat = Number(document.getElementById('set-geo-lat')?.value);
      const lng = Number(document.getElementById('set-geo-lng')?.value);
      const radiusMeters = Math.max(10, Math.round(Number(document.getElementById('set-geo-radius')?.value) || 50));
      const maxAccuracyMeters = Math.max(20, Math.round(Number(document.getElementById('set-geo-acc')?.value) || 200));
      const payrollCutoffStart = Math.min(28, Math.max(1, Math.round(Number(document.getElementById('set-cutoff-start')?.value) || 29)));
      const payrollCutoffEnd = Math.min(31, Math.max(1, Math.round(Number(document.getElementById('set-cutoff-end')?.value) || 28)));
      return {
        payrollCutoffStart,
        payrollCutoffEnd,
        geofence: {
          lat: Number.isFinite(lat) ? lat : geofenceCfg.lat,
          lng: Number.isFinite(lng) ? lng : geofenceCfg.lng,
          radiusMeters,
          maxAccuracyMeters
        }
      };
    });
    bindSettingsForm('form-attendance-date-settings', () => ({
      attendanceStartDate: document.getElementById('set-date-start').value,
      attendanceEndDate: document.getElementById('set-date-end').value
    }));
    const btnClearDates = document.getElementById('btn-clear-date-settings');
    if (btnClearDates) {
      btnClearDates.onclick = async () => {
        const isConfirmed = confirm('Kosongkan batasan tanggal? Presensi akan aktif berkelanjutan sepanjang tahun tanpa perlu diatur ulang.');
        if (!isConfirmed) return;
        document.getElementById('set-date-start').value = '';
        document.getElementById('set-date-end').value = '';
        const current = await DB.getSettings();
        const updatedRules = {
          ...(current.attendanceRules || {}),
          attendanceStartDate: '',
          attendanceEndDate: ''
        };
        await DB.updateSettings({ attendanceRules: updatedRules });
        alert('Batasan tanggal presensi telah dikosongkan. Presensi sekarang aktif berkelanjutan sepanjang tahun.');
      };
    }
    const ovStatusEl = document.getElementById('ov-status');
    const ovRespectEl = document.getElementById('ov-respect-weekly-off');
    const toggleOvTimeInputs = () => {
      const isOff = ovStatusEl?.value === 'off';
      const isActive = ovStatusEl?.value === 'active';
      ['ov-in-start', 'ov-in-end', 'ov-out-start', 'ov-out-end'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.disabled = isOff;
      });
      if (ovRespectEl) {
        ovRespectEl.disabled = !isActive;
        ovRespectEl.checked = isActive;
      }
    };
    if (ovStatusEl) {
      ovStatusEl.addEventListener('change', toggleOvTimeInputs);
      toggleOvTimeInputs();
    }
    const renderOverridesTable = (overridesRaw = {}) => {
      const wrap = document.getElementById('overrides-list-wrap');
      if (!wrap) return;
      const list = AppConfig.toArray(overridesRaw).sort((a, b) => String(b.startDate || '').localeCompare(String(a.startDate || '')));
      if (!list.length) {
        wrap.innerHTML = '<p class="text-muted small">Belum ada pengecualian jadwal tanggal khusus. Sistem mengikuti jadwal mingguan standar.</p>';
        return;
      }
      const grpLabels = { all: 'Semua GTK & Ummi', gtk: 'GTK / Tendik', ummi: 'Guru Ummi' };
      const stLabels = { active: 'Wajib Masuk (Khusus)', off: 'Libur', custom: 'Custom / Kajian', optional: 'Opsional' };
      wrap.innerHTML = `
        <table class="table">
          <thead><tr><th>Rentang Tanggal</th><th>Agenda / Keterangan</th><th>Sasaran</th><th>Status &amp; Jam</th><th>Aksi</th></tr></thead>
          <tbody>
            ${list.map((ov) => `
              <tr>
                <td><strong>${AppConfig.escapeHtml(ov.startDate || '-')}</strong>${ov.endDate && ov.endDate !== ov.startDate ? ` s/d <strong>${AppConfig.escapeHtml(ov.endDate)}</strong>` : ''}</td>
                <td>${AppConfig.escapeHtml(ov.title || '-')}</td>
                <td><span class="badge badge-outline">${AppConfig.escapeHtml(grpLabels[ov.group || 'all'] || 'Semua')}</span></td>
                <td>
                  <span class="badge ${ov.isOff || ov.status === 'off' ? 'badge-secondary' : 'badge-primary'}">${AppConfig.escapeHtml(stLabels[ov.status] || (ov.isOff ? 'Libur' : 'Aktif'))}</span>
                  ${ov.respectWeeklyOff ? '<span class="badge badge-outline">Hari Kerja Saja</span>' : ''}
                  ${!(ov.isOff || ov.status === 'off') ? `<div class="small text-muted">Masuk ${AppConfig.escapeHtml(ov.inStart || '-')}-${AppConfig.escapeHtml(ov.inEnd || '-')} · Pulang ${AppConfig.escapeHtml(ov.outStart || '-')}</div>` : ''}
                </td>
                <td><button type="button" class="btn btn-xs btn-outline-danger btn-del-override" data-id="${AppConfig.escapeHtml(ov.id)}"><i class="ph ph-trash"></i> Hapus</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    };
    renderOverridesTable(settings.attendanceRules?.dateOverrides || {});
    const ovWrap = document.getElementById('overrides-list-wrap');
    if (ovWrap) {
      ovWrap.addEventListener('click', async (ev) => {
        const delBtn = ev.target.closest('.btn-del-override');
        if (!delBtn) return;
        const ovId = delBtn.dataset.id;
        if (!ovId || !confirm('Hapus pengecualian jadwal tanggal ini?')) return;
        delBtn.disabled = true;
        try {
          const current = await DB.getSettings();
          const prevRules = current.attendanceRules || {};
          const nextOverrides = { ...(prevRules.dateOverrides || {}) };
          delete nextOverrides[ovId];
          await DB.updateSettings({
            attendanceRules: {
              ...prevRules,
              dateOverrides: nextOverrides
            }
          });
          renderOverridesTable(nextOverrides);
        } catch (err) {
          alert('Gagal menghapus pengecualian tanggal: ' + (err.message || err));
          delBtn.disabled = false;
        }
      });
    }
    const formOv = document.getElementById('form-attendance-override');
    if (formOv) {
      formOv.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const title = document.getElementById('ov-title')?.value.trim() || '';
        const startDate = document.getElementById('ov-start')?.value || '';
        const endDate = document.getElementById('ov-end')?.value || startDate;
        const group = document.getElementById('ov-group')?.value || 'all';
        const status = document.getElementById('ov-status')?.value || 'active';
        if (!title || !startDate) return;
        if (endDate < startDate) {
          alert('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.');
          return;
        }
        const btn = formOv.querySelector('button[type="submit"]');
        const origHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
        try {
          const current = await DB.getSettings();
          const prevRules = current.attendanceRules || {};
          const ovId = `ov_${Date.now()}`;
          const respectWeeklyOff = Boolean(status === 'active' && ovRespectEl && ovRespectEl.checked);
          const newOv = {
            id: ovId,
            title,
            startDate,
            endDate,
            group,
            status,
            respectWeeklyOff,
            isOff: status === 'off',
            isOptional: status === 'optional',
            isCustom: status === 'custom',
            customActivity: status === 'custom' ? title : '',
            noLatePenalty: status === 'optional' || status === 'custom',
            inStart: document.getElementById('ov-in-start')?.value || '06:00',
            inEnd: document.getElementById('ov-in-end')?.value || '08:00',
            outStart: document.getElementById('ov-out-start')?.value || '11:30',
            outEnd: document.getElementById('ov-out-end')?.value || '17:30',
            createdAt: Date.now()
          };
          const nextOverrides = {
            ...(prevRules.dateOverrides || {}),
            [ovId]: newOv
          };
          await DB.updateSettings({
            attendanceRules: {
              ...prevRules,
              dateOverrides: nextOverrides
            }
          });
          renderOverridesTable(nextOverrides);
          document.getElementById('ov-title').value = '';
          btn.innerHTML = '<i class="ph ph-check"></i> Pengecualian Disimpan';
        } catch (err) {
          alert('Gagal menyimpan pengecualian: ' + (err.message || err));
          btn.innerHTML = '<i class="ph ph-x"></i> Gagal';
        } finally {
          setTimeout(() => {
            btn.disabled = false;
            btn.innerHTML = origHtml;
          }, 2000);
        }
      });
    }
  }
};