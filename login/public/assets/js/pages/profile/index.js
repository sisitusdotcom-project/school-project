window.ProfilePages = {
  _mountPairedAddressPickers({
    primaryMountId,
    domMountId,
    sameToggleId,
    prefix,
    showHamlet = false,
    initialPrimary = {},
    primaryFallback = '',
    initialDom = {},
    domFallback = '',
    sameChecked = false
  }) {
    const primaryMount = document.getElementById(primaryMountId);
    const domMount = document.getElementById(domMountId);
    const sameToggle = document.getElementById(sameToggleId);
    if (!primaryMount || !domMount || typeof AddressPicker === 'undefined') return null;
    const primaryPicker = AddressPicker.mount(primaryMount, {
      prefix: `${prefix}-pri`,
      showHamlet,
      initialDetail: initialPrimary,
      fallbackText: primaryFallback
    });
    const domPicker = AddressPicker.mount(domMount, {
      prefix: `${prefix}-dom`,
      showHamlet,
      initialDetail: initialDom,
      fallbackText: domFallback
    });
    const syncDomVisibility = () => {
      const checked = Boolean(sameToggle?.checked);
      domMount.classList.toggle('hidden', checked);
      domPicker.setDisabled(checked);
    };
    if (sameToggle) {
      sameToggle.checked = Boolean(sameChecked);
      syncDomVisibility();
      sameToggle.addEventListener('change', () => {
        syncDomVisibility();
        if (!sameToggle.checked) {
          const curDom = domPicker.getValue();
          if (!curDom.detail.street && !curDom.detail.province) {
            const curPri = primaryPicker.getValue();
            domPicker.setValue(curPri.detail, curPri.formatted);
          }
        }
      });
    }
    return {
      getValues() {
        const pri = primaryPicker.getValue();
        const same = Boolean(sameToggle?.checked);
        const dom = same ? pri : domPicker.getValue();
        return { pri, dom, same };
      }
    };
  },
  _renderSelectOptions(list = [], selected = '', placeholder = '— Pilih —') {
    const esc = AppConfig.escapeHtml;
    const selStr = String(selected || '').trim();
    let matched = false;
    const opts = [`<option value="">${esc(placeholder)}</option>`];
    (list || []).forEach((item) => {
      const val = typeof item === 'object' ? item.value : item;
      const lbl = typeof item === 'object' ? item.label : item;
      const hit = selStr !== '' && selStr === String(val).trim();
      if (hit) matched = true;
      opts.push(`<option value="${esc(val)}"${hit ? ' selected' : ''}>${esc(lbl)}</option>`);
    });
    if (selStr && !matched) {
      opts.push(`<option value="${esc(selStr)}" selected>${esc(selStr)}</option>`);
    }
    return opts.join('');
  },
  _renderDocCard({ id, title, desc, url, accept = '.pdf,image/*', uploadBtnText = 'Unggah Berkas' }) {
    const esc = AppConfig.escapeHtml;
    const safeUrl = String(url || '').trim();
    const badgeHtml = safeUrl
      ? '<span class="badge badge-success">Sudah Diunggah</span>'
      : '<span class="badge badge-outline">Belum Ada</span>';
    const viewBtnHtml = safeUrl
      ? `<button type="button" class="btn btn-outline btn-xs btn-view-doc" data-doc-url="${esc(safeUrl)}" data-doc-title="${esc(title)}"><i class="ph ph-eye"></i> Lihat Berkas</button>`
      : '';
    return `
      <div class="profile-doc-card">
        <div class="profile-doc-title">
          <span>${esc(title)}</span>
          ${badgeHtml}
        </div>
        <div class="profile-field-hint">${esc(desc)}</div>
        <input type="file" id="${esc(id)}-input" accept="${esc(accept)}" class="hidden">
        <div class="profile-doc-actions">
          <button type="button" class="btn btn-outline btn-xs btn-upload-doc" data-doc-id="${esc(id)}"><i class="ph ph-upload-simple"></i> ${esc(uploadBtnText)}</button>
          ${viewBtnHtml}
        </div>
      </div>
    `;
  },
  _renderSecurityCard(user = {}, authEmail = '', extraTopHtml = '') {
    const esc = AppConfig.escapeHtml;
    return `
      <section class="profile-section-card">
        <div class="profile-section-header">
          <h3 class="profile-section-title"><i class="ph ph-shield-check"></i> Akun Login & Keamanan</h3>
        </div>
        <div class="profile-page-stack">
          ${extraTopHtml || ''}
          <form id="form-profile-credentials" class="profile-page-stack">
            <div class="profile-form-grid">
              <div class="profile-form-group profile-span-2">
                <label for="profile-account-email">Email Login Sistem</label>
                <input type="email" id="profile-account-email" value="${esc(authEmail || user?.email || '')}" placeholder="nama@musada.sch.id">
              </div>
              <div class="profile-form-group profile-span-2">
                <label for="profile-account-password">Ganti Password Baru</label>
                <input type="password" id="profile-account-password" minlength="6" placeholder="Kosongkan jika tidak ingin mengubah password (min. 6 karakter)">
              </div>
            </div>
            <div class="profile-system-box">
              <div class="profile-system-meta">
                <div class="profile-system-icon"><i class="ph ph-arrows-clockwise"></i></div>
                <div class="profile-system-text">
                  <span class="profile-system-title">Pembaruan Sistem</span>
                  <span class="profile-system-desc">Periksa pembaruan rilis aplikasi terbaru</span>
                </div>
              </div>
              <button type="button" class="btn btn-outline btn-xs" id="btn-page-check-update">Cek Update</button>
            </div>
            <div class="profile-actions-bar">
              <button type="submit" class="btn btn-primary" id="btn-save-credentials"><i class="ph ph-lock-key"></i> Simpan Akun & Password</button>
            </div>
          </form>
        </div>
      </section>
    `;
  },
  _bindCredentialHandlers(container) {
    const form = container.querySelector('#form-profile-credentials');
    const btnUpdate = container.querySelector('#btn-page-check-update');
    if (btnUpdate && !btnUpdate.dataset.bound) {
      btnUpdate.dataset.bound = '1';
      btnUpdate.addEventListener('click', () => App.checkForUpdates());
    }
    if (form && !form.dataset.bound) {
      form.dataset.bound = '1';
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('profile-account-email')?.value.trim() || '';
        const password = document.getElementById('profile-account-password')?.value || '';
        const btn = document.getElementById('btn-save-credentials');
        try {
          if (btn) btn.disabled = true;
          await Auth.updateProfileCredentials(email, password);
          App.showToast('Email / password akun berhasil diperbarui!', 'success');
          if (document.getElementById('profile-account-password')) {
            document.getElementById('profile-account-password').value = '';
          }
        } catch (err) {
          App.showToast(err.message || 'Gagal memperbarui kredensial.', 'error');
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }
  },
  _bindDocViewerHandlers(container) {
    container.querySelectorAll('.btn-view-doc').forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => {
        const url = btn.dataset.docUrl;
        const title = btn.dataset.docTitle || 'Pratinjau Dokumen';
        const viewerUrl = DriveBridge.getViewerUrl(url, title);
        window.open(viewerUrl || url, '_blank', 'noopener');
      });
    });
  },
  async render(container) {
    if (!Auth.currentUser) return;
    const isOrtu = Auth.currentRole === AppConfig.ROLES.ORTU;
    if (isOrtu) {
      Router.setTitle('Profil & Biodata Siswa', 'Lengkapi data Dapodik siswa, orang tua/wali, serta unggah berkas kependudukan.');
      await this.renderStudentProfile(container);
    } else {
      Router.setTitle('Profil & Data GTK', 'Kelola akun, lengkapi biodata pribadi Anda.');
      await this.renderGtkProfile(container);
    }
  },
  async renderGtkProfile(container) {
    const uid = Auth.currentUser.uid;
    const [user, emp] = await Promise.all([
      DB.getUser(uid),
      DB.getMyEmployeeProfile(uid, Auth.userData?.name || Auth.currentUser.displayName || '')
    ]);
    const esc = AppConfig.escapeHtml;
    const profileAvatar = AppConfig.normalizePublicImageUrl(user?.photoURL || '', 320, '');
    const publicPhoto = AppConfig.normalizePublicImageUrl(emp?.publicPhotoURL || user?.publicPhotoURL || '/assets/img/logo/logo.webp', 400, '/assets/img/logo/logo.webp');
    const assignmentLabels = (Auth.currentAssignments && Auth.currentAssignments.length ? Auth.currentAssignments : AppConfig.getRoleAssignments(user || {})).map((a) => AppConfig.formatAssignmentLabel(a)).join(', ') || '-';
    const renderView = async (freshEmp = emp, freshUser = user) => {
      const eData = freshEmp || {};
      const uData = freshUser || {};
      const curAvatar = AppConfig.normalizePublicImageUrl(uData.photoURL || '', 320, '');
      const curPublic = AppConfig.normalizePublicImageUrl(eData.publicPhotoURL || uData.publicPhotoURL || '/assets/img/logo/logo.webp', 400, '/assets/img/logo/logo.webp');
      const avatarInner = curAvatar ? `<img src="${esc(curAvatar)}" alt="Foto Profil">` : '<i class="ph ph-user"></i>';
      const roleDesc = `${AppConfig.getRoleLabel(uData.role)}${assignmentLabels !== '-' ? ' • ' + assignmentLabels : ''}`;
      const readonlyItems = [
        { label: 'Jabatan / Tugas Pokok', value: eData.position || uData.jabatan || '-' },
        { label: 'Amanah Struktural', value: eData.structuralAmanah || '-' },
        { label: 'Distribusi Tugas Sistem', value: assignmentLabels },
        { label: 'Status Kepegawaian / Gol.', value: [eData.employmentStatus || uData.employmentStatus, eData.golongan].filter(Boolean).join(' • ') || '-' },
        { label: 'TMT Bergabung', value: eData.joinDate || '-' },
        { label: 'Status Aktif', value: eData.status || (uData.isActive === false ? 'Nonaktif' : 'Aktif') }
      ];
      const gtkAvatarBoxHtml = `
        <div class="profile-photo-card">
          <div class="profile-photo-head">
            <div class="profile-photo-avatar" id="gtk-avatar-preview">${avatarInner}</div>
            <div class="profile-meta">
              <div class="profile-name-text">${esc(uData.name || 'GTK MUSADA')}</div>
              <div class="profile-role-badge">${esc(roleDesc)}</div>
              <input type="file" id="gtk-avatar-input" accept="image/*" class="hidden">
              <div class="profile-avatar-actions">
                <button type="button" class="btn btn-outline btn-xs" id="btn-gtk-change-avatar"><i class="ph ph-camera"></i> Ganti Foto</button>
                <button type="button" class="btn btn-outline btn-xs text-danger${curAvatar ? '' : ' hidden'}" id="btn-gtk-remove-avatar"><i class="ph ph-trash"></i> Hapus</button>
              </div>
            </div>
          </div>
        </div>
      `;
      container.innerHTML = `
        <div class="profile-page-stack">
          <div class="profile-page-grid">
            <div class="profile-page-stack">
              ${this._renderSecurityCard(uData, Auth.currentUser.email, gtkAvatarBoxHtml)}
              <section class="profile-section-card">
                <div class="profile-section-header">
                  <h3 class="profile-section-title"><i class="ph ph-briefcase"></i> Data Kepegawaian</h3>
                </div>
                <p class="profile-section-subtitle">Data kepegawaian di bawah ini dikelola resmi oleh Humas / Personalia & Kepala Sekolah. Hubungi bagian Personalia apabila terdapat ketidaksesuaian jabatan atau SK.</p>
                <div class="profile-readonly-grid">
                  ${readonlyItems.map((it) => `
                    <div class="profile-readonly-item">
                      <div class="profile-readonly-label">${esc(it.label)}</div>
                      <div class="profile-readonly-value">${esc(it.value)}</div>
                    </div>
                  `).join('')}
                </div>
              </section>
            </div>
            <section class="profile-section-card">
              <div class="profile-section-header">
                <h3 class="profile-section-title"><i class="ph ph-identification-card"></i> Biodata Pribadi & Dokumen GTK</h3>
                <span class="badge badge-info">${esc(uData.name || 'GTK MUSADA')}</span>
              </div>
              <p class="profile-section-subtitle">Lengkapi atau perbarui biodata pribadi Anda secara berkala untuk keperluan administrasi sekolah.</p>
              <div class="profile-photo-card">
                <div class="profile-photo-head">
                  <div class="profile-photo-portrait" id="gtk-public-preview"><img src="${esc(curPublic)}" alt="Foto Formal Halaman Publik"></div>
                  <div class="profile-meta">
                    <div class="profile-name-text">Foto Formal</div>
                    <div class="profile-role-badge">Background Biru & Berseragam</div>
                    <input type="file" id="gtk-public-input" accept="image/*" class="hidden">
                    <div class="profile-avatar-actions">
                      <button type="button" class="btn btn-primary btn-xs" id="btn-gtk-change-public"><i class="ph ph-upload-simple"></i> Unggah</button>
                      <button type="button" class="btn btn-outline btn-xs text-danger${eData.publicPhotoURL ? '' : ' hidden'}" id="btn-gtk-reset-public"><i class="ph ph-arrow-counter-clockwise"></i> Hapus</button>
                    </div>
                  </div>
                </div>
                <div class="profile-public-notice">
                  <i class="ph ph-globe-hemisphere-east"></i>
                  <span><strong>Perhatian:</strong> Mengunggah atau mengganti foto ini akan otomatis memperbarui foto Anda pada halaman publik website <strong>Data Pegawai</strong> dan <strong>Struktur Organisasi</strong>. Pastikan menggunakan pas-foto formal latar biru berseragam standar.</span>
                </div>
              </div>
              <form id="form-gtk-biodata" class="profile-page-stack">
                <div class="profile-form-grid">
                  <div class="profile-form-group profile-span-2">
                    <label for="gtk-name">Nama Lengkap & Gelar</label>
                    <input type="text" id="gtk-name" required value="${esc(eData.name || uData.name || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="gtk-gender">Jenis Kelamin</label>
                    <select id="gtk-gender">
                      ${this._renderSelectOptions([{ value: 'L', label: 'Laki-laki' }, { value: 'P', label: 'Perempuan' }], eData.gender || uData.gender || '')}
                    </select>
                  </div>
                  <div class="profile-form-group">
                    <label for="gtk-nik">NIK (16 Digit KTP)</label>
                    <input type="text" id="gtk-nik" value="${esc(eData.nik || uData.nik || '')}" placeholder="3515...">
                  </div>
                  <div class="profile-form-group">
                    <label for="gtk-nbm">NBM (Nomor Baku Muhammadiyah)</label>
                    <input type="text" id="gtk-nbm" value="${esc(eData.nbm || uData.nbm || '')}" placeholder="Contoh: 1630117">
                  </div>
                  <div class="profile-form-group">
                    <label for="gtk-nuptk">NUPTK</label>
                    <input type="text" id="gtk-nuptk" value="${esc(eData.nuptk || uData.nuptk || '')}" placeholder="16 digit NUPTK jika ada">
                  </div>
                  <div class="profile-form-group">
                    <label for="gtk-birthplace">Tempat Lahir</label>
                    <input type="text" id="gtk-birthplace" value="${esc(eData.birthPlace || '')}" placeholder="Sidoarjo">
                  </div>
                  <div class="profile-form-group">
                    <label for="gtk-birthdate">Tanggal Lahir</label>
                    <input type="date" id="gtk-birthdate" value="${esc(eData.birthDate || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="gtk-phone">No. HP / WhatsApp Aktif</label>
                    <input type="text" id="gtk-phone" value="${esc(eData.phone || uData.phone || '')}" placeholder="08...">
                  </div>
                  <div class="profile-form-group">
                    <label for="gtk-contact-email">Email Pribadi / Kontak Direktori</label>
                    <input type="email" id="gtk-contact-email" value="${esc(eData.email || '')}" placeholder="email@contoh.com">
                  </div>
                  <div class="profile-form-group">
                    <label for="gtk-education">Pendidikan Terakhir</label>
                    <input type="text" id="gtk-education" list="gtk-edu-options" value="${esc(eData.education || '')}" placeholder="Contoh: S1 PGSD / SLTA / Sederajat">
                    <datalist id="gtk-edu-options">
                      <option value="SD / Sederajat">
                      <option value="SLTP / Sederajat">
                      <option value="SLTA / Sederajat">
                      <option value="D3">
                      <option value="D4 / S1">
                      <option value="S1 PGSD">
                      <option value="S1 PGMI">
                      <option value="S1 Pendidikan Agama Islam">
                      <option value="S2">
                    </datalist>
                  </div>
                  <div class="profile-form-group">
                    <label for="gtk-gradyear">Tahun Lulus</label>
                    <input type="text" id="gtk-gradyear" value="${esc(eData.graduationYear || '')}" placeholder="Contoh: 2018">
                  </div>
                </div>
                <div class="profile-group-heading">Alamat Sesuai KTP</div>
                <div id="gtk-ktp-addr-mount"></div>
                <div class="profile-group-heading">Alamat Domisili Saat Ini</div>
                <label class="addr-same-toggle">
                  <input type="checkbox" id="gtk-same-ktp"${eData.addressSameAsKtp ? ' checked' : ''}>
                  <span>Alamat domisili sama dengan Alamat KTP</span>
                </label>
                <div id="gtk-dom-addr-mount"></div>
                <div class="profile-group-heading">Unggah Dokumen Kependudukan (KTP)</div>
                <div class="profile-doc-grid">
                  ${this._renderDocCard({
        id: 'gtk-ktp',
        title: 'Scan / Foto KTP',
        desc: 'Format gambar (JPG/PNG) atau PDF yang jelas terbaca untuk arsip kepegawaian.',
        url: eData.ktpUrl || '',
        uploadBtnText: eData.ktpUrl ? 'Perbarui KTP' : 'Unggah KTP'
      })}
                </div>
                <div class="profile-actions-bar">
                  <button type="submit" class="btn btn-primary" id="btn-save-gtk-biodata"><i class="ph ph-floppy-disk"></i> Simpan Biodata GTK</button>
                </div>
              </form>
            </section>
          </div>
        </div>
      `;
      this._bindCredentialHandlers(container);
      this._bindDocViewerHandlers(container);
      const gtkAddrPair = this._mountPairedAddressPickers({
        primaryMountId: 'gtk-ktp-addr-mount',
        domMountId: 'gtk-dom-addr-mount',
        sameToggleId: 'gtk-same-ktp',
        prefix: 'gtk',
        showHamlet: false,
        initialPrimary: eData.ktpAddressDetail || {},
        primaryFallback: eData.ktpAddress || '',
        initialDom: eData.addressDetail || {},
        domFallback: eData.address || '',
        sameChecked: Boolean(eData.addressSameAsKtp)
      });
      const avatarInput = document.getElementById('gtk-avatar-input');
      document.getElementById('btn-gtk-change-avatar')?.addEventListener('click', () => avatarInput?.click());
      avatarInput?.addEventListener('change', async (ev) => {
        const file = ev.target.files?.[0];
        if (!file) return;
        const btn = document.getElementById('btn-gtk-change-avatar');
        try {
          if (btn) btn.disabled = true;
          App.showToast('Mengunggah foto profil akun...', 'info');
          const dataUrl = await SmartFileCompressor.cropAndResizeAvatar(file, 320);
          const url = await DB.saveProfilePhoto(uid, dataUrl, 'image/jpeg');
          if (Auth.userData) Auth.userData.photoURL = url;
          Auth.updateProfileUI();
          App.showToast('Foto profil akun berhasil diperbarui!', 'success');
          const nextUser = await DB.getUser(uid);
          await renderView(eData, nextUser);
        } catch (err) {
          App.showToast(err.message || 'Gagal mengunggah foto profil.', 'error');
        } finally {
          if (btn) btn.disabled = false;
          avatarInput.value = '';
        }
      });
      document.getElementById('btn-gtk-remove-avatar')?.addEventListener('click', async () => {
        await DB.removeProfilePhoto(uid);
        if (Auth.userData) Auth.userData.photoURL = '';
        Auth.updateProfileUI();
        App.showToast('Foto profil akun dihapus.', 'info');
        const nextUser = await DB.getUser(uid);
        await renderView(eData, nextUser);
      });
      const publicInput = document.getElementById('gtk-public-input');
      document.getElementById('btn-gtk-change-public')?.addEventListener('click', () => publicInput?.click());
      publicInput?.addEventListener('change', async (ev) => {
        const file = ev.target.files?.[0];
        if (!file) return;
        const btn = document.getElementById('btn-gtk-change-public');
        try {
          if (btn) btn.disabled = true;
          App.showToast('Mengunggah foto formal halaman publik...', 'info');
          const compressed = await SmartFileCompressor.compressImage(file);
          const dataUrl = await new Promise((res, rej) => {
            const reader = new FileReader();
            reader.onload = () => res(reader.result);
            reader.onerror = rej;
            reader.readAsDataURL(compressed);
          });
          const publicUrl = await DB.savePublicPhoto(uid, eData.id || '', dataUrl, compressed.type || 'image/jpeg');
          App.showToast('Foto formal halaman publik berhasil diperbarui!', 'success');
          const [nextEmp, nextUser] = await Promise.all([DB.getMyEmployeeProfile(uid, uData.name), DB.getUser(uid)]);
          await renderView(nextEmp || { ...eData, publicPhotoURL: publicUrl }, nextUser);
        } catch (err) {
          App.showToast(err.message || 'Gagal mengunggah foto publik.', 'error');
        } finally {
          if (btn) btn.disabled = false;
          publicInput.value = '';
        }
      });
      document.getElementById('btn-gtk-reset-public')?.addEventListener('click', async () => {
        await DB.removePublicPhoto(uid, eData.id || '');
        App.showToast('Foto publik dikembalikan ke foto bawaan / default.', 'info');
        const [nextEmp, nextUser] = await Promise.all([DB.getMyEmployeeProfile(uid, uData.name), DB.getUser(uid)]);
        await renderView(nextEmp, nextUser);
      });
      const ktpInput = document.getElementById('gtk-ktp-input');
      container.querySelector('.btn-upload-doc[data-doc-id="gtk-ktp"]')?.addEventListener('click', () => ktpInput?.click());
      ktpInput?.addEventListener('change', async (ev) => {
        const file = ev.target.files?.[0];
        if (!file) return;
        const btn = container.querySelector('.btn-upload-doc[data-doc-id="gtk-ktp"]');
        try {
          if (btn) {
            btn.disabled = true;
            btn.textContent = 'Mengunggah...';
          }
          const uploadRes = await DriveBridge.uploadFile(file, { folderKey: 'gtk_ktp' });
          if (!uploadRes?.fileUrl) throw new Error('URL KTP gagal diterima dari server.');
          await DB.saveMyGtkProfile(uid, { ktpUrl: uploadRes.fileUrl, _fallbackName: uData.name || '' });
          App.showToast('Scan KTP berhasil diunggah & disimpan!', 'success');
          const [nextEmp, nextUser] = await Promise.all([DB.getMyEmployeeProfile(uid, uData.name), DB.getUser(uid)]);
          await renderView(nextEmp, nextUser);
        } catch (err) {
          App.showToast(err.message || 'Gagal mengunggah KTP.', 'error');
        } finally {
          if (btn) btn.disabled = false;
          ktpInput.value = '';
        }
      });
      document.getElementById('form-gtk-biodata')?.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const btn = document.getElementById('btn-save-gtk-biodata');
        try {
          if (btn) btn.disabled = true;
          const addrVals = gtkAddrPair ? gtkAddrPair.getValues() : null;
          await DB.saveMyGtkProfile(uid, {
            name: document.getElementById('gtk-name').value.trim(),
            gender: document.getElementById('gtk-gender').value,
            nik: document.getElementById('gtk-nik').value.trim(),
            nbm: document.getElementById('gtk-nbm').value.trim(),
            nuptk: document.getElementById('gtk-nuptk').value.trim(),
            birthPlace: document.getElementById('gtk-birthplace').value.trim(),
            birthDate: document.getElementById('gtk-birthdate').value,
            phone: document.getElementById('gtk-phone').value.trim(),
            email: document.getElementById('gtk-contact-email').value.trim(),
            education: document.getElementById('gtk-education').value.trim(),
            graduationYear: document.getElementById('gtk-gradyear').value.trim(),
            ktpAddress: addrVals ? addrVals.pri.formatted : (eData.ktpAddress || ''),
            ktpAddressDetail: addrVals ? addrVals.pri.detail : (eData.ktpAddressDetail || {}),
            addressSameAsKtp: addrVals ? addrVals.same : Boolean(eData.addressSameAsKtp),
            address: addrVals ? addrVals.dom.formatted : (eData.address || ''),
            addressDetail: addrVals ? addrVals.dom.detail : (eData.addressDetail || {}),
            _fallbackName: uData.name || ''
          });
          const [nextEmp, nextUser] = await Promise.all([DB.getMyEmployeeProfile(uid, uData.name), DB.getUser(uid)]);
          if (nextUser) Auth.userData = nextUser;
          Auth.updateProfileUI();
          App.showToast('Biodata GTK berhasil disimpan & disinkronkan!', 'success');
          await renderView(nextEmp, nextUser);
        } catch (err) {
          App.showToast(err.message || 'Gagal menyimpan biodata GTK.', 'error');
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    };
    await renderView(emp, user);
  },
  async renderStudentProfile(container) {
    const uid = Auth.currentUser.uid;
    const [user, linkedStudents, classesMap] = await Promise.all([
      DB.getUser(uid),
      DB.getStudentsByParent(uid),
      DB.getClasses()
    ]);
    const students = Array.isArray(linkedStudents) ? linkedStudents : DB.toArray(linkedStudents || {});
    const esc = AppConfig.escapeHtml;
    const opts = AppConfig.DAPODIK_OPTIONS || {};
    let activeStudentId = students[0]?.id || '';
    const renderView = async (freshUser = user, freshStudents = students) => {
      const uData = freshUser || {};
      const studentsList = Array.isArray(freshStudents) ? freshStudents : DB.toArray(freshStudents || {});
      const st = studentsList.find((s) => s.id === activeStudentId) || studentsList[0] || null;
      if (!st) {
        container.innerHTML = `
          <div class="profile-page-stack">
            <section class="profile-section-card">
              <h3 class="profile-section-title"><i class="ph ph-warning-circle"></i> Data Siswa Belum Tertaut</h3>
              <p class="profile-section-subtitle">Akun Anda belum tertaut ke data master siswa. Silakan hubungi Operator Sekolah / Kesiswaan untuk menautkan NIS siswa.</p>
            </section>
            ${this._renderSecurityCard(uData, Auth.currentUser.email)}
          </div>
        `;
        this._bindCredentialHandlers(container);
        return;
      }
      activeStudentId = st.id;
      const curPhoto = AppConfig.normalizePublicImageUrl(st.photoURL || uData.photoURL || '', 320, '');
      const photoInner = curPhoto ? `<img src="${esc(curPhoto)}" alt="Foto Siswa">` : '<i class="ph ph-student"></i>';
      const classLabel = AppConfig.formatClassLabelFromId(st.classId, st.status, classesMap);
      const readonlyStudentItems = [
        { label: 'NIS (Nomor Induk Siswa)', value: AppConfig.getStudentNis(st) || '-' },
        { label: 'NISN', value: AppConfig.getStudentNisn(st) || '-' },
        { label: 'Rombel / Kelas Saat Ini', value: classLabel },
        { label: 'Jalur Pendaftaran', value: st.registrationTrack || (st.isPraSd ? 'Inden / Pra-SD' : 'Reguler') },
        { label: 'Status Siswa', value: st.isActive === false ? 'Nonaktif' : (st.status || 'Aktif') }
      ];
      const childTabsHtml = studentsList.length > 1
        ? `<div class="profile-child-tabs">${studentsList.map((item) => `<button type="button" class="profile-child-tab${item.id === st.id ? ' active' : ''}" data-student-tab="${esc(item.id)}">${esc(item.name || item.nis || item.id)}</button>`).join('')}</div>`
        : '';
      container.innerHTML = `
        <div class="profile-page-stack">
          ${childTabsHtml}
          <section class="profile-section-card">
            <div class="profile-photo-head">
              <div class="profile-photo-avatar" id="student-avatar-preview">${photoInner}</div>
              <div class="profile-meta">
                <div class="profile-name-text">${esc(st.name || uData.name || 'Siswa MUSADA')}</div>
                <div class="profile-role-badge">NIS ${esc(AppConfig.getStudentNis(st) || '-')} • ${esc(classLabel)}</div>
                <input type="file" id="student-avatar-input" accept="image/*" class="hidden">
                <div class="profile-avatar-actions">
                  <button type="button" class="btn btn-outline btn-xs" id="btn-student-change-avatar"><i class="ph ph-camera"></i> Ganti Foto Siswa</button>
                  <button type="button" class="btn btn-outline btn-xs text-danger${curPhoto ? '' : ' hidden'}" id="btn-student-remove-avatar"><i class="ph ph-trash"></i> Hapus</button>
                </div>
              </div>
            </div>
          </section>
          <div class="profile-page-grid">
            <div class="profile-page-stack">
              <section class="profile-section-card">
                <div class="profile-section-header">
                  <h3 class="profile-section-title"><i class="ph ph-graduation-cap"></i> Identitas Akademik</h3>
                </div>
                <p class="profile-section-subtitle">NIS, NISN, rombel kelas, dan status keaktifan siswa dikelola resmi oleh Kesiswaan & Kurikulum sekolah.</p>
                <div class="profile-readonly-grid">
                  ${readonlyStudentItems.map((it) => `
                    <div class="profile-readonly-item">
                      <div class="profile-readonly-label">${esc(it.label)}</div>
                      <div class="profile-readonly-value">${esc(it.value)}</div>
                    </div>
                  `).join('')}
                </div>
              </section>
              ${this._renderSecurityCard(uData, Auth.currentUser.email)}
            </div>
            <section class="profile-section-card">
              <div class="profile-section-header">
                <h3 class="profile-section-title"><i class="ph ph-database"></i> Biodata Lengkap Siswa & Orang Tua (Standar Dapodik)</h3>
              </div>
              <p class="profile-section-subtitle">Mohon lengkapi data berikut dengan benar sesuai Kartu Keluarga (KK) dan Akta Kelahiran sebagai sumber data resmi Dapodik sekolah.</p>
              <form id="form-student-dapodik" class="profile-page-stack">
                <div class="profile-group-heading">A. Identitas Pribadi & Fisik Siswa</div>
                <div class="profile-form-grid">
                  <div class="profile-form-group profile-span-2">
                    <label for="st-name">Nama Lengkap Sesuai Akta / Ijazah</label>
                    <input type="text" id="st-name" required value="${esc(st.name || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-gender">Jenis Kelamin</label>
                    <select id="st-gender">
                      ${this._renderSelectOptions([{ value: 'L', label: 'Laki-laki' }, { value: 'P', label: 'Perempuan' }], st.gender || '')}
                    </select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-nationality">Kewarganegaraan</label>
                    <input type="text" id="st-nationality" value="${esc(st.nationality || 'Indonesia')}" placeholder="Indonesia">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-nik">NIK Siswa (16 Digit)</label>
                    <input type="text" id="st-nik" value="${esc(st.nik || '')}" placeholder="3515...">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-nokk">Nomor Kartu Keluarga (KK)</label>
                    <input type="text" id="st-nokk" value="${esc(st.noKk || '')}" placeholder="16 digit No. KK">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-noakta">No. Registrasi Akta Lahir</label>
                    <input type="text" id="st-noakta" value="${esc(st.noAkta || '')}" placeholder="Contoh: 3515-LU-...">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-religion">Agama</label>
                    <select id="st-religion">${this._renderSelectOptions(opts.RELIGIONS || [], st.religion || 'Islam')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-birthplace">Tempat Lahir</label>
                    <input type="text" id="st-birthplace" value="${esc(st.birthPlace || '')}" placeholder="Sidoarjo">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-birthdate">Tanggal Lahir</label>
                    <input type="date" id="st-birthdate" value="${esc(st.birthDate || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-origin-school">Sekolah Asal (TK / RA / SD Sebelumnya)</label>
                    <input type="text" id="st-origin-school" value="${esc(st.originSchool || '')}" placeholder="Nama TK / RA / Sekolah asal">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-special-needs">Kebutuhan Khusus</label>
                    <select id="st-special-needs">${this._renderSelectOptions(opts.SPECIAL_NEEDS || ['Tidak Ada'], st.specialNeeds || 'Tidak Ada')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-childorder">Anak Ke-</label>
                    <input type="number" id="st-childorder" min="1" value="${esc(st.childOrder || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-siblings">Jumlah Saudara Kandung</label>
                    <input type="number" id="st-siblings" min="0" value="${esc(st.siblingsCount || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-height">Tinggi Badan (cm)</label>
                    <input type="number" id="st-height" min="0" value="${esc(st.heightCm || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-weight">Berat Badan (kg)</label>
                    <input type="number" id="st-weight" min="0" value="${esc(st.weightKg || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-head">Lingkar Kepala (cm)</label>
                    <input type="number" id="st-head" min="0" value="${esc(st.headCircumferenceCm || '')}">
                  </div>
                </div>
                <div class="profile-group-heading">B. Alamat Sesuai Kartu Keluarga (KK)</div>
                <div id="st-kk-addr-mount"></div>
                <div class="profile-group-heading">C. Alamat Tempat Tinggal (Domisili) & Transportasi</div>
                <label class="addr-same-toggle">
                  <input type="checkbox" id="st-same-kk"${st.addressSameAsKk ? ' checked' : ''}>
                  <span>Alamat tempat tinggal sama dengan Alamat sesuai KK</span>
                </label>
                <div id="st-dom-addr-mount"></div>
                <div class="profile-form-grid">
                  <div class="profile-form-group">
                    <label for="st-residence">Jenis Tinggal</label>
                    <select id="st-residence">${this._renderSelectOptions(opts.RESIDENCE_TYPES || [], st.residenceType || '')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-transport">Alat Transportasi</label>
                    <select id="st-transport">${this._renderSelectOptions(opts.TRANSPORT_MODES || [], st.transportMode || '')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-distance">Jarak ke Sekolah (km)</label>
                    <input type="number" step="0.1" min="0" id="st-distance" value="${esc(st.distanceKm || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-travel">Waktu Tempuh (menit)</label>
                    <input type="number" min="0" id="st-travel" value="${esc(st.travelMinutes || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-lat">Lintang (Latitude)</label>
                    <input type="text" id="st-lat" value="${esc(st.latitude || '')}" placeholder="Contoh: -7.3672">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-lng">Bujur (Longitude)</label>
                    <input type="text" id="st-lng" value="${esc(st.longitude || '')}" placeholder="Contoh: 112.7540">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-landline">Telepon Rumah (Jika Ada)</label>
                    <input type="text" id="st-landline" value="${esc(st.landlinePhone || '')}" placeholder="031...">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-phone">No. WhatsApp Orang Tua</label>
                    <input type="text" id="st-phone" value="${esc(st.phone || uData.phone || '')}" placeholder="08...">
                  </div>
                  <div class="profile-form-group profile-span-2">
                    <label for="st-parent-email">Email Kontak Orang Tua</label>
                    <input type="email" id="st-parent-email" value="${esc(st.emailOrangtua || '')}" placeholder="email@contoh.com">
                  </div>
                </div>
                <div class="profile-group-heading">D. Data Ayah Kandung</div>
                <div class="profile-form-grid">
                  <div class="profile-form-group">
                    <label for="st-father-name">Nama Lengkap Ayah</label>
                    <input type="text" id="st-father-name" value="${esc(st.fatherName || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-father-nik">NIK Ayah</label>
                    <input type="text" id="st-father-nik" value="${esc(st.fatherNik || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-father-year">Tahun Lahir Ayah</label>
                    <input type="text" id="st-father-year" value="${esc(st.fatherBirthYear || '')}" placeholder="1985">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-father-edu">Pendidikan Terakhir Ayah</label>
                    <select id="st-father-edu">${this._renderSelectOptions(opts.EDUCATION_LEVELS || [], st.fatherEducation || '')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-father-occ">Pekerjaan Ayah</label>
                    <select id="st-father-occ">${this._renderSelectOptions(opts.OCCUPATIONS || [], st.fatherOccupation || '')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-father-income">Penghasilan Bulanan Ayah</label>
                    <select id="st-father-income">${this._renderSelectOptions(opts.INCOME_RANGES || [], st.fatherIncome || '')}</select>
                  </div>
                </div>
                <div class="profile-group-heading">E. Data Ibu Kandung</div>
                <div class="profile-form-grid">
                  <div class="profile-form-group">
                    <label for="st-mother-name">Nama Lengkap Ibu</label>
                    <input type="text" id="st-mother-name" value="${esc(st.motherName || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-mother-nik">NIK Ibu</label>
                    <input type="text" id="st-mother-nik" value="${esc(st.motherNik || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-mother-year">Tahun Lahir Ibu</label>
                    <input type="text" id="st-mother-year" value="${esc(st.motherBirthYear || '')}" placeholder="1988">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-mother-edu">Pendidikan Terakhir Ibu</label>
                    <select id="st-mother-edu">${this._renderSelectOptions(opts.EDUCATION_LEVELS || [], st.motherEducation || '')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-mother-occ">Pekerjaan Ibu</label>
                    <select id="st-mother-occ">${this._renderSelectOptions(opts.OCCUPATIONS || [], st.motherOccupation || '')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-mother-income">Penghasilan Bulanan Ibu</label>
                    <select id="st-mother-income">${this._renderSelectOptions(opts.INCOME_RANGES || [], st.motherIncome || '')}</select>
                  </div>
                </div>
                <div class="profile-group-heading">F. Data Wali (Opsional Jika Tinggal Bersama Wali)</div>
                <div class="profile-form-grid">
                  <div class="profile-form-group">
                    <label for="st-guardian-name">Nama Lengkap Wali</label>
                    <input type="text" id="st-guardian-name" value="${esc(st.guardianName || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-guardian-nik">NIK Wali</label>
                    <input type="text" id="st-guardian-nik" value="${esc(st.guardianNik || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-guardian-year">Tahun Lahir Wali</label>
                    <input type="text" id="st-guardian-year" value="${esc(st.guardianBirthYear || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-guardian-edu">Pendidikan Wali</label>
                    <select id="st-guardian-edu">${this._renderSelectOptions(opts.EDUCATION_LEVELS || [], st.guardianEducation || '')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-guardian-occ">Pekerjaan Wali</label>
                    <select id="st-guardian-occ">${this._renderSelectOptions(opts.OCCUPATIONS || [], st.guardianOccupation || '')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-guardian-income">Penghasilan Bulanan Wali</label>
                    <select id="st-guardian-income">${this._renderSelectOptions(opts.INCOME_RANGES || [], st.guardianIncome || '')}</select>
                  </div>
                </div>
                <div class="profile-group-heading">G. Program Bantuan Sosial & Rekening Bank</div>
                <div class="profile-form-grid">
                  <div class="profile-form-group">
                    <label for="st-kps-recipient">Penerima KPS</label>
                    <select id="st-kps-recipient">${this._renderSelectOptions(opts.YES_NO || ['Tidak', 'Ya'], st.kpsRecipient || 'Tidak')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-kps-no">Nomor KPS (Jika Ya)</label>
                    <input type="text" id="st-kps-no" value="${esc(st.kpsNumber || '')}" placeholder="Kosongkan jika tidak ada">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-kip-recipient">Penerima KIP</label>
                    <select id="st-kip-recipient">${this._renderSelectOptions(opts.YES_NO || ['Tidak', 'Ya'], st.kipRecipient || 'Tidak')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-kip">Nomor KIP (Jika Ya)</label>
                    <input type="text" id="st-kip" value="${esc(st.kipNumber || '')}" placeholder="Kosongkan jika tidak ada">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-kip-name">Nama Tertera di KIP</label>
                    <input type="text" id="st-kip-name" value="${esc(st.kipName || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-kks-no">Nomor KKS (Jika Ada)</label>
                    <input type="text" id="st-kks-no" value="${esc(st.kksNumber || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-pip-eligible">Layak PIP (Usulan Sekolah)</label>
                    <select id="st-pip-eligible">${this._renderSelectOptions(opts.YES_NO || ['Tidak', 'Ya'], st.pipEligible || 'Tidak')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-pip-reason">Alasan Layak PIP (Jika Ya)</label>
                    <select id="st-pip-reason">${this._renderSelectOptions(opts.PIP_REASONS || [], st.pipReason || '')}</select>
                  </div>
                  <div class="profile-form-group">
                    <label for="st-bank-name">Nama Bank (Jika Ada)</label>
                    <input type="text" id="st-bank-name" value="${esc(st.bankName || '')}" placeholder="Contoh: BRI / Bank Jatim">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-bank-account">Nomor Rekening Bank</label>
                    <input type="text" id="st-bank-account" value="${esc(st.bankAccount || '')}">
                  </div>
                  <div class="profile-form-group profile-span-2">
                    <label for="st-bank-holder">Rekening Atas Nama</label>
                    <input type="text" id="st-bank-holder" value="${esc(st.bankAccountHolder || '')}">
                  </div>
                </div>
                <div class="profile-group-heading">H. Nomor Dokumen & Unggah Berkas Dapodik Siswa</div>
                <div class="profile-form-grid">
                  <div class="profile-form-group profile-span-2">
                    <label for="st-ijazah-no">No. Seri Ijazah / Surat Keterangan TK / RA (Jika Ada)</label>
                    <input type="text" id="st-ijazah-no" value="${esc(st.ijazahTkNumber || '')}" placeholder="Kosongkan jika belum memiliki ijazah TK/RA">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-skhun">Nomor SKHUN (Jika Ada)</label>
                    <input type="text" id="st-skhun" value="${esc(st.skhun || '')}">
                  </div>
                  <div class="profile-form-group">
                    <label for="st-un-no">No. Peserta Ujian Nasional (Jika Ada)</label>
                    <input type="text" id="st-un-no" value="${esc(st.unExamNo || '')}">
                  </div>
                </div>
                <div class="profile-doc-grid">
                  ${this._renderDocCard({
        id: 'st-kk',
        title: 'Kartu Keluarga (KK)',
        desc: 'Unggah scan/foto Kartu Keluarga terbaru (JPG/PNG/PDF).',
        url: st.kkUrl || '',
        uploadBtnText: st.kkUrl ? 'Perbarui KK' : 'Unggah KK'
      })}
                  ${this._renderDocCard({
        id: 'st-akta',
        title: 'Akta Kelahiran',
        desc: 'Unggah scan/foto Akta Kelahiran siswa (JPG/PNG/PDF).',
        url: st.aktaUrl || '',
        uploadBtnText: st.aktaUrl ? 'Perbarui Akta' : 'Unggah Akta'
      })}
                  ${this._renderDocCard({
        id: 'st-ijazah-tk',
        title: 'Ijazah TK / RA (Jika Ada)',
        desc: 'Unggah scan/foto Ijazah atau SKL TK/RA apabila siswa memilikinya.',
        url: st.ijazahTkUrl || '',
        uploadBtnText: st.ijazahTkUrl ? 'Perbarui Ijazah' : 'Unggah Ijazah TK'
      })}
                </div>
                <div class="profile-actions-bar">
                  <button type="submit" class="btn btn-primary" id="btn-save-student-dapodik"><i class="ph ph-floppy-disk"></i> Simpan Biodata Dapodik Siswa</button>
                </div>
              </form>
            </section>
          </div>
        </div>
      `;
      this._bindCredentialHandlers(container);
      this._bindDocViewerHandlers(container);
      const stDomInitial = {
        street: st.addressDetail?.street || st.address || '',
        rt: st.addressDetail?.rt || st.rt || '',
        rw: st.addressDetail?.rw || st.rw || '',
        hamlet: st.addressDetail?.hamlet || st.hamlet || '',
        village: st.addressDetail?.village || st.village || '',
        district: st.addressDetail?.district || st.district || '',
        regency: st.addressDetail?.regency || st.regency || '',
        province: st.addressDetail?.province || st.province || '',
        postalCode: st.addressDetail?.postalCode || st.postalCode || '',
        provinceId: st.addressDetail?.provinceId || '',
        regencyId: st.addressDetail?.regencyId || '',
        districtId: st.addressDetail?.districtId || '',
        villageId: st.addressDetail?.villageId || ''
      };
      const stAddrPair = this._mountPairedAddressPickers({
        primaryMountId: 'st-kk-addr-mount',
        domMountId: 'st-dom-addr-mount',
        sameToggleId: 'st-same-kk',
        prefix: 'st',
        showHamlet: true,
        initialPrimary: st.kkAddressDetail || {},
        primaryFallback: st.kkAddress || '',
        initialDom: stDomInitial,
        domFallback: st.address || '',
        sameChecked: Boolean(st.addressSameAsKk)
      });
      container.querySelectorAll('[data-student-tab]').forEach((tabBtn) => {
        tabBtn.addEventListener('click', async () => {
          activeStudentId = tabBtn.dataset.studentTab;
          await renderView(uData, studentsList);
        });
      });
      const avatarInput = document.getElementById('student-avatar-input');
      document.getElementById('btn-student-change-avatar')?.addEventListener('click', () => avatarInput?.click());
      avatarInput?.addEventListener('change', async (ev) => {
        const file = ev.target.files?.[0];
        if (!file) return;
        const btn = document.getElementById('btn-student-change-avatar');
        try {
          if (btn) btn.disabled = true;
          App.showToast('Mengunggah foto siswa...', 'info');
          const dataUrl = await SmartFileCompressor.cropAndResizeAvatar(file, 320);
          const url = await DB.saveProfilePhoto(uid, dataUrl, 'image/jpeg', { studentId: st.isPraSd ? '' : st.id });
          if (Auth.userData) Auth.userData.photoURL = url;
          Auth.updateProfileUI();
          App.showToast('Foto siswa berhasil diperbarui!', 'success');
          const [nextUser, nextStudents] = await Promise.all([DB.getUser(uid), DB.getStudentsByParent(uid)]);
          await renderView(nextUser, nextStudents);
        } catch (err) {
          App.showToast(err.message || 'Gagal mengunggah foto siswa.', 'error');
        } finally {
          if (btn) btn.disabled = false;
          avatarInput.value = '';
        }
      });
      document.getElementById('btn-student-remove-avatar')?.addEventListener('click', async () => {
        await DB.removeProfilePhoto(uid, { studentId: st.isPraSd ? '' : st.id });
        if (Auth.userData) Auth.userData.photoURL = '';
        Auth.updateProfileUI();
        App.showToast('Foto siswa dihapus.', 'info');
        const [nextUser, nextStudents] = await Promise.all([DB.getUser(uid), DB.getStudentsByParent(uid)]);
        await renderView(nextUser, nextStudents);
      });
      const docConfigs = [
        { domId: 'st-kk', field: 'kkUrl', folderKey: 'student_kk', label: 'Kartu Keluarga' },
        { domId: 'st-akta', field: 'aktaUrl', folderKey: 'student_akta', label: 'Akta Kelahiran' },
        { domId: 'st-ijazah-tk', field: 'ijazahTkUrl', folderKey: 'student_ijazah_tk', label: 'Ijazah TK/RA' }
      ];
      docConfigs.forEach((cfg) => {
        const fileInput = document.getElementById(`${cfg.domId}-input`);
        const uploadBtn = container.querySelector(`.btn-upload-doc[data-doc-id="${cfg.domId}"]`);
        uploadBtn?.addEventListener('click', () => fileInput?.click());
        fileInput?.addEventListener('change', async (ev) => {
          const file = ev.target.files?.[0];
          if (!file) return;
          try {
            if (uploadBtn) {
              uploadBtn.disabled = true;
              uploadBtn.textContent = 'Mengunggah...';
            }
            const uploadRes = await DriveBridge.uploadFile(file, { folderKey: cfg.folderKey });
            if (!uploadRes?.fileUrl) throw new Error(`Gagal mengunggah ${cfg.label}.`);
            await DB.saveMyStudentDapodikProfile(st.id, uid, { [cfg.field]: uploadRes.fileUrl }, { syncUserName: false });
            App.showToast(`${cfg.label} berhasil diunggah & disimpan!`, 'success');
            const [nextUser, nextStudents] = await Promise.all([DB.getUser(uid), DB.getStudentsByParent(uid)]);
            await renderView(nextUser, nextStudents);
          } catch (err) {
            App.showToast(err.message || `Gagal mengunggah ${cfg.label}.`, 'error');
          } finally {
            if (uploadBtn) uploadBtn.disabled = false;
            fileInput.value = '';
          }
        });
      });
      document.getElementById('form-student-dapodik')?.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const btn = document.getElementById('btn-save-student-dapodik');
        try {
          if (btn) btn.disabled = true;
          const addrVals = stAddrPair ? stAddrPair.getValues() : null;
          const domDetail = addrVals ? addrVals.dom.detail : (st.addressDetail || {});
          const payload = {
            name: document.getElementById('st-name').value.trim(),
            gender: document.getElementById('st-gender').value,
            nationality: document.getElementById('st-nationality').value.trim() || 'Indonesia',
            nik: document.getElementById('st-nik').value.trim(),
            noKk: document.getElementById('st-nokk').value.trim(),
            noAkta: document.getElementById('st-noakta').value.trim(),
            religion: document.getElementById('st-religion').value,
            birthPlace: document.getElementById('st-birthplace').value.trim(),
            birthDate: document.getElementById('st-birthdate').value,
            originSchool: document.getElementById('st-origin-school').value.trim(),
            specialNeeds: document.getElementById('st-special-needs').value,
            childOrder: document.getElementById('st-childorder').value.trim(),
            siblingsCount: document.getElementById('st-siblings').value.trim(),
            heightCm: document.getElementById('st-height').value.trim(),
            weightKg: document.getElementById('st-weight').value.trim(),
            headCircumferenceCm: document.getElementById('st-head').value.trim(),
            kkAddress: addrVals ? addrVals.pri.formatted : (st.kkAddress || ''),
            kkAddressDetail: addrVals ? addrVals.pri.detail : (st.kkAddressDetail || {}),
            addressSameAsKk: addrVals ? addrVals.same : Boolean(st.addressSameAsKk),
            addressDetail: domDetail,
            address: domDetail.street || (addrVals ? addrVals.dom.formatted : (st.address || '')),
            rt: domDetail.rt || '',
            rw: domDetail.rw || '',
            hamlet: domDetail.hamlet || '',
            village: domDetail.village || '',
            district: domDetail.district || '',
            regency: domDetail.regency || '',
            province: domDetail.province || '',
            postalCode: domDetail.postalCode || '',
            residenceType: document.getElementById('st-residence').value,
            transportMode: document.getElementById('st-transport').value,
            distanceKm: document.getElementById('st-distance').value.trim(),
            travelMinutes: document.getElementById('st-travel').value.trim(),
            latitude: document.getElementById('st-lat').value.trim(),
            longitude: document.getElementById('st-lng').value.trim(),
            landlinePhone: document.getElementById('st-landline').value.trim(),
            phone: document.getElementById('st-phone').value.trim(),
            emailOrangtua: document.getElementById('st-parent-email').value.trim(),
            fatherName: document.getElementById('st-father-name').value.trim(),
            fatherNik: document.getElementById('st-father-nik').value.trim(),
            fatherBirthYear: document.getElementById('st-father-year').value.trim(),
            fatherEducation: document.getElementById('st-father-edu').value,
            fatherOccupation: document.getElementById('st-father-occ').value,
            fatherIncome: document.getElementById('st-father-income').value,
            motherName: document.getElementById('st-mother-name').value.trim(),
            motherNik: document.getElementById('st-mother-nik').value.trim(),
            motherBirthYear: document.getElementById('st-mother-year').value.trim(),
            motherEducation: document.getElementById('st-mother-edu').value,
            motherOccupation: document.getElementById('st-mother-occ').value,
            motherIncome: document.getElementById('st-mother-income').value,
            guardianName: document.getElementById('st-guardian-name').value.trim(),
            guardianNik: document.getElementById('st-guardian-nik').value.trim(),
            guardianBirthYear: document.getElementById('st-guardian-year').value.trim(),
            guardianEducation: document.getElementById('st-guardian-edu').value,
            guardianOccupation: document.getElementById('st-guardian-occ').value,
            guardianIncome: document.getElementById('st-guardian-income').value,
            kpsRecipient: document.getElementById('st-kps-recipient').value,
            kpsNumber: document.getElementById('st-kps-no').value.trim(),
            kipRecipient: document.getElementById('st-kip-recipient').value,
            kipNumber: document.getElementById('st-kip').value.trim(),
            kipName: document.getElementById('st-kip-name').value.trim(),
            kksNumber: document.getElementById('st-kks-no').value.trim(),
            pipEligible: document.getElementById('st-pip-eligible').value,
            pipReason: document.getElementById('st-pip-reason').value,
            bankName: document.getElementById('st-bank-name').value.trim(),
            bankAccount: document.getElementById('st-bank-account').value.trim(),
            bankAccountHolder: document.getElementById('st-bank-holder').value.trim(),
            skhun: document.getElementById('st-skhun').value.trim(),
            unExamNo: document.getElementById('st-un-no').value.trim(),
            ijazahTkNumber: document.getElementById('st-ijazah-no').value.trim()
          };
          await DB.saveMyStudentDapodikProfile(st.id, uid, payload, { syncUserName: studentsList.length === 1 });
          const [nextUser, nextStudents] = await Promise.all([DB.getUser(uid), DB.getStudentsByParent(uid)]);
          if (nextUser) Auth.userData = nextUser;
          Auth.updateProfileUI();
          App.showToast('Data Dapodik siswa & orang tua berhasil disimpan!', 'success');
          await renderView(nextUser, nextStudents);
        } catch (err) {
          App.showToast(err.message || 'Gagal menyimpan biodata siswa.', 'error');
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    };
    await renderView(user, students);
  }
};