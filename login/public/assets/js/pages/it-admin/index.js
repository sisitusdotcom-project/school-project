const ITAdminPages = {
  _downloadTsv(filename, tsvContent) {
    const blob = new Blob([tsvContent], { type: 'text/tab-separated-values;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  },
  async downloadGuruTsv() {
    const [users, classes, subjects] = await Promise.all([
      DB.getAllUsers(),
      DB.getClasses(),
      DB.getSubjects()
    ]);
    const arr = DB.toArray(users).filter((u) => u.role !== 'ortu' && u.role !== 'kepsek');
    arr.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    let tsvContent = 'No\tNama\tJabatan\tJenis Kelamin\tTugas Mengajar\tTugas Tambahan\n';
    arr.forEach((u, i) => {
      const assignments = (u.assignments || []).join(', ');
      const teachingLabels = DB.buildTeachingLabels(u.id, classes, subjects).join(', ');
      tsvContent += `${i + 1}\t${u.name || '-'}\t${u.jabatan || 'Guru'}\t${u.gender || '-'}\t${teachingLabels || '-'}\t${assignments || '-'}\n`;
    });
    ITAdminPages._downloadTsv('data-guru.tsv', tsvContent);
  },
  async downloadSiswaTsv() {
    const [studentsMap, classesMap] = await Promise.all([DB.getAllStudents(), DB.getClasses()]);
    const students = DB.toArray(studentsMap);
    students.sort((a, b) => {
      const classA = classesMap[a.classId] ? classesMap[a.classId].name : '';
      const classB = classesMap[b.classId] ? classesMap[b.classId].name : '';
      if (classA !== classB) return classA.localeCompare(classB);
      return (a.name || '').localeCompare(b.name || '');
    });
    let tsvContent = 'NO\tNO INDUK\tNISN\tNAMA\tKELAS/ROMBEL\tJENIS KELAMIN\n';
    students.forEach((s, i) => {
      const className = classesMap[s.classId] ? classesMap[s.classId].name : '-';
      tsvContent += `${i + 1}\t${AppConfig.getStudentNis(s)}\t${AppConfig.getStudentNisn(s)}\t${s.name || '-'}\t${className}\t${s.gender || '-'}\n`;
    });
    ITAdminPages._downloadTsv('data-siswa.tsv', tsvContent);
  },
  async _parseImportFile(file) {
    const ext = (file.name || '').split('.').pop().toLowerCase();
    if (ext === 'tsv' || ext === 'txt') {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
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
    if (typeof XLSX === 'undefined') {
      throw new Error('Library Excel belum siap. Silakan muat ulang halaman.');
    }
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array', raw: false });
    const firstSheet = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(firstSheet, { defval: '', raw: false });
  },
  async renderDashboard(container) {
    Router.setTitle('IT & Sistem', 'Pusat telemetri infrastruktur teknologi, sinkronisasi data master, dan pemeliharaan server.');
    const today = new Date();
    const dateStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr(today) : today.toISOString().slice(0, 10);
    const user = Auth.userData || Auth.currentUser || {};
    const uid = user.uid || Auth.currentUser?.uid;
    const myAtt = await DB.getTeacherAttendance(dateStr, uid).catch(() => null);
    const heroHtml = AppConfig.getDashboardHeroHtml({
      user,
      attendanceRecord: myAtt,
      position: 'Tim IT & Sistem',
      date: today
    });
    container.innerHTML = `
      ${heroHtml}
      <section class="card section-spacer">
        <div class="card-header">
          <h3 class="card-title"><i class="ph ph-database"></i> Panel Ekspor & Sinkronisasi Master Data</h3>
        </div>
        <div class="card-body">
          <p class="text-muted">Tarik salinan data terbaru dari database produksi ke format berkas TSV untuk arsip luring atau sinkronisasi SSOT.</p>
          <div class="button-group section-spacer">
            <button id="btn-export-guru-tsv" class="btn btn-primary">
              <i class="ph ph-download-simple"></i> Unduh data-guru.tsv
            </button>
            <button id="btn-export-siswa-tsv" class="btn btn-primary">
              <i class="ph ph-download-simple"></i> Unduh data-siswa.tsv
            </button>
            <a href="#/it-admin/sync" class="btn btn-outline">
              <i class="ph ph-arrows-clockwise"></i> Pusat Sinkronisasi SSOT
            </a>
          </div>
        </div>
      </section>
      <section class="card section-spacer">
        <div class="card-header">
          <h3 class="card-title"><i class="ph ph-navigation-arrow"></i> Menu Operasional IT & Infrastruktur</h3>
        </div>
        <div class="card-body">
          <div class="quick-nav-grid">
            <a href="#/admin/users" class="quick-nav-card">
              <div class="quick-nav-icon"><i class="ph ph-users-three"></i></div>
              <div class="quick-nav-info">
                <div class="quick-nav-title">Kelola Pengguna</div>
                <div class="quick-nav-desc">Akun login & hak akses</div>
              </div>
            </a>
            <a href="#/it-admin/sync" class="quick-nav-card">
              <div class="quick-nav-icon"><i class="ph ph-arrows-clockwise"></i></div>
              <div class="quick-nav-info">
                <div class="quick-nav-title">Sinkronisasi SSOT & Impor</div>
                <div class="quick-nav-desc">Audit lintas node & impor batch</div>
              </div>
            </a>
            <a href="#/it-admin/backup" class="quick-nav-card">
              <div class="quick-nav-icon"><i class="ph ph-cloud-arrow-down"></i></div>
              <div class="quick-nav-info">
                <div class="quick-nav-title">Backup & Restore</div>
                <div class="quick-nav-desc">Snapshot basis data berkala</div>
              </div>
            </a>
            <a href="#/it-admin/logs" class="quick-nav-card">
              <div class="quick-nav-icon"><i class="ph ph-shield-check"></i></div>
              <div class="quick-nav-info">
                <div class="quick-nav-title">Log Audit Sistem</div>
                <div class="quick-nav-desc">Jejak aktivitas & forensik</div>
              </div>
            </a>
          </div>
        </div>
      </section>
    `;
    document.getElementById('btn-export-guru-tsv').addEventListener('click', () => ITAdminPages.downloadGuruTsv());
    document.getElementById('btn-export-siswa-tsv').addEventListener('click', () => ITAdminPages.downloadSiswaTsv());
  },
  async renderSyncCenter(container) {
    Router.setTitle('Pusat Sinkronisasi SSOT & Impor Batch', 'Audit integritas lintas-modul dan impor data siswa/GTK secara aman tanpa menimpa jadwal maupun nilai.');
    const actorName = Auth.userData?.name || Auth.currentUser?.displayName || 'Tim IT';
    let parsedRows = [];
    let currentPreview = null;
    const renderView = async () => {
      const [audit, logsSnap, randomUidTargets] = await Promise.all([
        DB.auditAndSyncMasterSSOT({ dryRun: true, actorName }),
        DB._readCollection('it_admin/sync_logs', {}),
        DB.findRandomAuthUidTargets().catch(() => [])
      ]);
      const logs = DB.toArray(logsSnap).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 15);
      const iss = audit?.issues || {};
      const totals = audit?.totals || {};
      const issueCount = audit?.updateCount || 0;
      const authWorkerConfigured = Boolean(DB._getAuthWorkerUrl && DB._getAuthWorkerUrl());
      const randomUidCount = (randomUidTargets || []).length;
      container.innerHTML = `
        <section class="card-grid section-spacer">
          <div class="card stat-card">
            <div class="stat-icon stat-icon--primary"><i class="ph ph-student"></i></div>
            <div><p class="stat-value">${totals.students || 0}</p><p class="stat-label text-muted">Master Siswa (Last NIS: ${totals.lastNis || '-'})</p></div>
          </div>
          <div class="card stat-card">
            <div class="stat-icon stat-icon--success"><i class="ph ph-identification-card"></i></div>
            <div><p class="stat-value">${totals.directory || 0}</p><p class="stat-label text-muted">Direktori GTK / Publik: ${totals.publicGtk || 0}</p></div>
          </div>
          <div class="card stat-card">
            <div class="stat-icon stat-icon--info"><i class="ph ph-books"></i></div>
            <div><p class="stat-value">${totals.libraryMembers || 0}</p><p class="stat-label text-muted">Anggota Perpustakaan</p></div>
          </div>
          <div class="card stat-card">
            <div class="stat-icon ${issueCount ? 'stat-icon--warning' : 'stat-icon--success'}"><i class="ph ${issueCount ? 'ph-warning' : 'ph-check-circle'}"></i></div>
            <div><p class="stat-value">${issueCount}</p><p class="stat-label text-muted">${issueCount ? 'Relasi Perlu Disinkronkan' : 'Seluruh Node SSOT Sehat'}</p></div>
          </div>
        </section>
        <section class="card section-spacer">
          <div class="card-header mk-header">
            <div>
              <h3 class="card-title"><i class="ph ph-git-branch"></i> Audit & Perbaikan Relasi SSOT Lintas-Node</h3>
              <p class="text-muted small">Menyelaraskan relasi antara students, classes, ummi_classes, users, personnel/directory, public/gtk, library/members, dan settings/lastNis.</p>
            </div>
            <div class="button-group">
              <button type="button" class="btn btn-outline btn-sm" id="btn-audit-refresh"><i class="ph ph-arrows-clockwise"></i> Pindai Ulang</button>
              <button type="button" class="btn btn-primary btn-sm" id="btn-run-ssot-repair" ${issueCount ? '' : 'disabled'}><i class="ph ph-wrench"></i> Sinkronkan ${issueCount} Relasi</button>
              ${randomUidCount ? `<button type="button" class="btn btn-outline btn-sm" id="btn-normalize-auth-uids" ${authWorkerConfigured ? '' : 'disabled'}><i class="ph ph-identification-badge"></i> Rapikan ${randomUidCount} UID Auth Acak</button>` : ''}
            </div>
          </div>
          <div class="card-body">
            <div class="badge-group">
              <span class="badge ${authWorkerConfigured ? 'badge-success' : 'badge-warning'}">Worker Auth UID: ${authWorkerConfigured ? 'Aktif' : 'Belum Dikonfigurasi'}</span>
              ${randomUidCount ? `<span class="badge badge-warning">UID Auth Acak: ${randomUidCount}</span>` : ''}
              <span class="badge ${iss.missingClassLinks ? 'badge-warning' : 'badge-success'}">Kelas Kurang Link: ${iss.missingClassLinks || 0}</span>
              <span class="badge ${iss.orphanClassLinks ? 'badge-warning' : 'badge-success'}">Orphan Kelas: ${iss.orphanClassLinks || 0}</span>
              <span class="badge ${iss.missingUmmiLinks ? 'badge-warning' : 'badge-success'}">Ummi Kurang Link: ${iss.missingUmmiLinks || 0}</span>
              <span class="badge ${iss.missingOrtuUsers ? 'badge-warning' : 'badge-success'}">Akun Ortu Kurang: ${iss.missingOrtuUsers || 0}</span>
              <span class="badge ${iss.missingStudentLib ? 'badge-warning' : 'badge-success'}">Perpus Siswa: ${iss.missingStudentLib || 0}</span>
              <span class="badge ${iss.unlinkedDirectoryGtk ? 'badge-warning' : 'badge-success'}">GTK Belum Tertaut: ${iss.unlinkedDirectoryGtk || 0}</span>
              <span class="badge ${iss.missingPublicGtk ? 'badge-warning' : 'badge-success'}">GTK Publik: ${iss.missingPublicGtk || 0}</span>
              <span class="badge ${iss.missingGtkLib ? 'badge-warning' : 'badge-success'}">Perpus GTK: ${iss.missingGtkLib || 0}</span>
            </div>
          </div>
        </section>
        <section class="card section-spacer">
          <div class="card-header mk-header">
            <div>
              <h3 class="card-title"><i class="ph ph-file-arrow-up"></i> Impor Batch Upsert (Data Siswa Baru / GTK Baru)</h3>
              <p class="text-muted small">Mendukung berkas Excel (.xlsx/.xls) dan TSV (.tsv). Mode Upsert hanya menambah/memperbarui biodata tanpa menimpa jadwal, mapel, atau nilai.</p>
            </div>
            <div class="button-group">
              <button type="button" class="btn btn-outline btn-sm" id="btn-sync-dl-siswa"><i class="ph ph-download-simple"></i> Template Siswa (TSV)</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-sync-dl-guru"><i class="ph ph-download-simple"></i> Template GTK (TSV)</button>
              <button type="button" class="btn btn-primary btn-sm" id="btn-sync-dl-dapodik"><i class="ph ph-file-xls"></i> Ekspor Dapodik Siswa (.xlsx)</button>
            </div>
          </div>
          <div class="card-body">
            <div class="form-split">
              <div class="form-group">
                <label for="sync-import-kind">Jenis Data Master</label>
                <select id="sync-import-kind">
                  <option value="students">Data Siswa &amp; Rombel</option>
                  <option value="gtk">Data GTK / Guru / Tendik</option>
                </select>
              </div>
              <div class="form-group">
                <label for="sync-import-file">Pilih Berkas (.tsv / .xlsx)</label>
                <input type="file" id="sync-import-file" accept=".tsv,.txt,.xlsx,.xls,.csv">
              </div>
            </div>
            <label class="form-switch section-spacer">
              <input type="checkbox" id="sync-create-auth" checked>
              <span>Buat akun login Firebase Auth otomatis untuk siswa/GTK yang benar-benar baru (password standar: <code>Password123!</code>)</span>
            </label>
            <div class="button-group section-spacer">
              <button type="button" class="btn btn-outline" id="btn-preview-import"><i class="ph ph-magnifying-glass"></i> Pratinjau Perubahan (Dry-Run)</button>
              <button type="button" class="btn btn-primary" id="btn-apply-import" disabled><i class="ph ph-check"></i> Terapkan Sinkronisasi</button>
            </div>
            <div id="sync-preview-area" class="section-spacer"></div>
          </div>
        </section>
        <section class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="ph ph-clock-counter-clockwise"></i> Riwayat Sinkronisasi Sistem</h3>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Tanggal</th><th>Objek Data</th><th>Jumlah</th><th>Status</th><th>Catatan</th></tr></thead>
              <tbody>
                ${logs.length ? logs.map((l) => `
                  <tr>
                    <td>${AppConfig.escapeHtml(l.date || '-')}</td>
                    <td><strong>${AppConfig.escapeHtml(l.type || '-')}</strong></td>
                    <td>${l.records || 0}</td>
                    <td><span class="badge ${l.status === 'Berhasil' ? 'badge-success' : 'badge-warning'}">${AppConfig.escapeHtml(l.status || '-')}</span></td>
                    <td>${AppConfig.escapeHtml(l.notes || '-')}</td>
                  </tr>`).join('') : '<tr><td colspan="5" class="text-muted text-center">Belum ada riwayat sinkronisasi.</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>
      `;
      container.querySelector('#btn-audit-refresh').onclick = () => renderView();
      container.querySelector('#btn-sync-dl-siswa').onclick = async () => {
        try {
          await ITAdminPages.downloadSiswaTsv();
        } catch (err) {
          alert('Gagal mengunduh template siswa: ' + (err.message || err));
        }
      };
      container.querySelector('#btn-sync-dl-guru').onclick = async () => {
        try {
          await ITAdminPages.downloadGuruTsv();
        } catch (err) {
          alert('Gagal mengunduh template GTK: ' + (err.message || err));
        }
      };
      const dapodikBtn = container.querySelector('#btn-sync-dl-dapodik');
      if (dapodikBtn) {
        dapodikBtn.onclick = async () => {
          dapodikBtn.disabled = true;
          dapodikBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyiapkan...';
          try {
            await ITAdminPages.downloadSiswaDapodikXlsx();
          } catch (err) {
            alert('Gagal mengekspor Excel Dapodik: ' + (err.message || err));
          } finally {
            dapodikBtn.disabled = false;
            dapodikBtn.innerHTML = '<i class="ph ph-file-xls"></i> Ekspor Dapodik Siswa (.xlsx)';
          }
        };
      }
      const repairBtn = container.querySelector('#btn-run-ssot-repair');
      if (repairBtn) {
        repairBtn.onclick = async () => {
          repairBtn.disabled = true;
          repairBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyinkronkan...';
          try {
            const res = await DB.auditAndSyncMasterSSOT({ dryRun: false, actorName });
            alert(`Sinkronisasi SSOT selesai! ${res.updateCount} path relasi diperbarui.`);
            renderView();
          } catch (err) {
            alert('Gagal menyinkronkan SSOT: ' + (err.message || err));
            repairBtn.disabled = false;
            repairBtn.innerHTML = `<i class="ph ph-wrench"></i> Sinkronkan ${issueCount} Relasi`;
          }
        };
      }
      const normUidBtn = container.querySelector('#btn-normalize-auth-uids');
      if (normUidBtn) {
        normUidBtn.onclick = async () => {
          if (!confirm(`Rapikan ${randomUidCount} akun yang ber-UID acak ke format kanonik (SISWA_xxxx / GTK_xxxx)? Password akun tersebut akan disetel ulang ke Password123!.`)) return;
          normUidBtn.disabled = true;
          normUidBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Merapikan UID...';
          try {
            const results = await DB.normalizeRandomAuthUidsViaWorker();
            alert(`Berhasil merapikan ${results.length} UID akun ke format SSOT!`);
            renderView();
          } catch (err) {
            alert('Gagal merapikan UID: ' + (err.message || err));
            normUidBtn.disabled = false;
            normUidBtn.innerHTML = `<i class="ph ph-identification-badge"></i> Rapikan ${randomUidCount} UID Auth Acak`;
          }
        };
      }
      const fileInput = container.querySelector('#sync-import-file');
      const kindSelect = container.querySelector('#sync-import-kind');
      const previewBtn = container.querySelector('#btn-preview-import');
      const applyBtn = container.querySelector('#btn-apply-import');
      const previewArea = container.querySelector('#sync-preview-area');
      fileInput.onchange = () => {
        parsedRows = [];
        currentPreview = null;
        applyBtn.disabled = true;
        previewArea.innerHTML = '';
      };
      previewBtn.onclick = async () => {
        const file = fileInput.files?.[0];
        if (!file) {
          alert('Pilih berkas TSV atau Excel terlebih dahulu.');
          return;
        }
        previewBtn.disabled = true;
        previewBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menganalisis...';
        try {
          parsedRows = await ITAdminPages._parseImportFile(file);
          if (!parsedRows.length) {
            alert('Berkas kosong atau format header tidak dikenali.');
            return;
          }
          currentPreview = await DB.importMasterBatch(kindSelect.value, parsedRows, { dryRun: true, actorName });
          const s = currentPreview.summary;
          const rowsHtml = currentPreview.previewRows.slice(0, 60).map((r) => `
            <tr>
              <td><code>${AppConfig.escapeHtml(r.key)}</code></td>
              <td>${AppConfig.escapeHtml(r.name)}</td>
              <td><span class="badge ${r.action === 'BARU' ? 'badge-success' : (r.action === 'UPDATE' ? 'badge-primary' : 'badge-warning')}">${r.action}</span></td>
              <td>${AppConfig.escapeHtml(r.detail)}</td>
            </tr>`).join('');
          previewArea.innerHTML = `
            <div class="badge-group section-spacer">
              <span class="badge badge-success">Baru: ${s.inserted}</span>
              <span class="badge badge-primary">Update: ${s.updated}</span>
              <span class="badge badge-neutral">Sama (Skip): ${s.unchanged}</span>
              <span class="badge badge-warning">Diabaikan: ${s.skipped}</span>
            </div>
            <div class="table-wrap">
              <table class="table">
                <thead><tr><th>ID Target</th><th>Nama</th><th>Aksi</th><th>Keterangan</th></tr></thead>
                <tbody>${rowsHtml || '<tr><td colspan="4" class="text-muted text-center">Semua data sudah identik dengan database produksi.</td></tr>'}</tbody>
              </table>
            </div>`;
          applyBtn.disabled = (s.inserted + s.updated) === 0;
        } catch (err) {
          alert('Gagal membaca berkas: ' + (err.message || err));
        } finally {
          previewBtn.disabled = false;
          previewBtn.innerHTML = '<i class="ph ph-magnifying-glass"></i> Pratinjau Perubahan (Dry-Run)';
        }
      };
      applyBtn.onclick = async () => {
        if (!parsedRows.length || !currentPreview) return;
        const total = currentPreview.summary.inserted + currentPreview.summary.updated;
        if (!confirm(`Terapkan ${total} perubahan data (${currentPreview.summary.inserted} baru, ${currentPreview.summary.updated} update) ke database produksi?`)) return;
        applyBtn.disabled = true;
        applyBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
        try {
          const createAuth = Boolean(container.querySelector('#sync-create-auth')?.checked);
          const res = await DB.importMasterBatch(kindSelect.value, parsedRows, { dryRun: false, createAuth, actorName });
          alert(`Sinkronisasi berhasil! Baru: ${res.summary.inserted}, Update: ${res.summary.updated}, Akun Auth baru: ${res.summary.authCreated}.`);
          parsedRows = [];
          currentPreview = null;
          renderView();
        } catch (err) {
          alert('Gagal menerapkan sinkronisasi: ' + (err.message || err));
          applyBtn.disabled = false;
          applyBtn.innerHTML = '<i class="ph ph-check"></i> Terapkan Sinkronisasi';
        }
      };
    };
    await renderView();
  },
  async downloadSiswaDapodikXlsx() {
    const [students, classes] = await Promise.all([DB.getStudents(), DB.getClasses()]);
    const rows = DB.toArray(students)
      .sort((a, b) => AppConfig.getStudentNis(a).localeCompare(AppConfig.getStudentNis(b), 'id'))
      .map((s) => ({
        NIS: AppConfig.getStudentNis(s),
        NISN: s.nisn || '',
        Nama: s.name || '',
        JK: s.gender || '',
        Kelas: classes[s.classId]?.name || s.classId || '',
        Status: s.isActive === false ? 'Nonaktif' : (s.status || 'Aktif'),
        NIK_Siswa: s.nik || '',
        No_KK: s.noKk || '',
        No_Akta: s.noAkta || '',
        Tempat_Lahir: s.birthPlace || '',
        Tanggal_Lahir: s.birthDate || '',
        Agama: s.religion || '',
        Anak_Ke: s.childOrder || '',
        Jml_Saudara: s.siblingsCount || '',
        Tinggi_cm: s.heightCm || '',
        Berat_kg: s.weightKg || '',
        Lingkar_Kepala_cm: s.headCircumferenceCm || '',
        Alamat_KK: s.kkAddress || '',
        Alamat: s.address || '',
        RT: s.rt || '',
        RW: s.rw || '',
        Dusun: s.hamlet || '',
        Desa_Kelurahan: s.village || '',
        Kecamatan: s.district || '',
        Kabupaten_Kota: s.regency || '',
        Provinsi: s.province || '',
        Kode_Pos: s.postalCode || '',
        Jenis_Tinggal: s.residenceType || '',
        Transportasi: s.transportMode || '',
        Jarak_km: s.distanceKm || '',
        Waktu_Tempuh_Menit: s.travelMinutes || '',
        WA_OrangTua: s.phone || '',
        Email_OrangTua: s.emailOrangtua || '',
        Nama_Ayah: s.fatherName || '',
        NIK_Ayah: s.fatherNik || '',
        Thn_Lahir_Ayah: s.fatherBirthYear || '',
        Pendidikan_Ayah: s.fatherEducation || '',
        Pekerjaan_Ayah: s.fatherOccupation || '',
        Penghasilan_Ayah: s.fatherIncome || '',
        Nama_Ibu: s.motherName || '',
        NIK_Ibu: s.motherNik || '',
        Thn_Lahir_Ibu: s.motherBirthYear || '',
        Pendidikan_Ibu: s.motherEducation || '',
        Pekerjaan_Ibu: s.motherOccupation || '',
        Penghasilan_Ibu: s.motherIncome || '',
        Nama_Wali: s.guardianName || '',
        NIK_Wali: s.guardianNik || '',
        Pekerjaan_Wali: s.guardianOccupation || '',
        Penghasilan_Wali: s.guardianIncome || '',
        No_KIP: s.kipNumber || '',
        No_Ijazah_TK: s.ijazahTkNumber || '',
        Link_KK: s.kkUrl || '',
        Link_Akta: s.aktaUrl || '',
        Link_Ijazah_TK: s.ijazahTkUrl || ''
      }));
    AppConfig.exportExcelWorkbook([{ name: 'Dapodik_Siswa', rows }], `Dapodik_Siswa_MUSADA_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }
};