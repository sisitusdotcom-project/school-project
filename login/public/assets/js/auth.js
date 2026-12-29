const Auth = {
  currentUser: null,
  currentRole: null,
  currentAssignments: [],
  userData: null,
  hasRole(role) {
    if (!role) return false;
    return this.currentRole === role || (this.userData && this.userData.role === role);
  },
  hasUnit(unit) {
    if (!unit) return false;
    const assignments = this.currentAssignments || (this.userData && this.userData.assignments) || [];
    if (unit === 'WALI_KELAS') {
      return assignments.some((a) => a.startsWith('GURU_KELAS_') || a === 'WALI_KELAS');
    }
    return assignments.includes(unit);
  },
  init() {
    if (!auth) return;
    auth.onAuthStateChanged(async (user) => {
      if (user) {
        this.currentUser = user;
        try {
          const userData = await DB.getUser(user.uid);
          if (!userData) {
            await this.logout();
            return;
          }
          this.userData = userData;
          this.currentRole = userData.role;
          if (AppConfig.isGTK(userData)) {
            const [classesMap, ekskulsMap] = await Promise.all([
              DB.getClasses().catch(() => ({})),
              DB.getExtracurriculars().catch(() => ({}))
            ]);
            this.currentAssignments = AppConfig.getUserEffectiveAssignments({ id: user.uid, ...userData }, { classesMap, ekskulsMap });
          } else {
            this.currentAssignments = AppConfig.getRoleAssignments(userData);
          }
          this.updateProfileUI();
          if (typeof NotificationService !== 'undefined') NotificationService.init(user.uid);
          if (userData.role === AppConfig.ROLES.ADMIN) DB.backfillUnitFlags().catch((err) => console.error(err));
          const appShell = document.getElementById('app-shell');
          const loginView = document.getElementById('login-view');
          if (appShell) appShell.classList.remove('hidden');
          if (loginView) loginView.classList.add('hidden');
          this.resetLoginForm();
          if (!location.hash || location.hash === '#/login') {
            window.location.hash = '#/dashboard';
            return;
          }
          Router.handleRoute();
        } catch (error) {
          console.error('Auth initialization failed:', error);
          await this.logout();
        }
        return;
      }
      this.currentUser = null;
      this.currentRole = null;
      this.currentAssignments = [];
      this.userData = null;
      if (typeof NotificationService !== 'undefined') NotificationService.init(null);
      this.resetLoginForm();
      const viewsContainer = document.getElementById('views-container');
      if (viewsContainer) viewsContainer.innerHTML = '';
      const appShell = document.getElementById('app-shell');
      const loginView = document.getElementById('login-view');
      const loading = document.getElementById('app-loading');
      if (appShell) appShell.classList.add('hidden');
      if (loginView) loginView.classList.remove('hidden');
      if (loading) {
        loading.style.opacity = '0';
        setTimeout(() => {
          loading.classList.add('hidden');
        }, 300);
      }
    });
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        await this.login();
      });
    }
    const toggleButton = document.getElementById('toggle-password');
    if (toggleButton) {
      toggleButton.addEventListener('click', () => this.togglePasswordVisibility());
    }
  },
  async login() {
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const btn = document.getElementById('btn-login');
    const err = document.getElementById('login-error');
    if (!emailInput || !passwordInput || !btn || !err) return;
    let email = AppConfig.resolveStudentLoginEmail(emailInput.value.trim());
    const password = passwordInput.value;
    btn.disabled = true;
    btn.classList.add('btn-loading');
    btn.innerHTML = '<span class="btn-spinner"></span><span class="btn-text">Memproses Masuk...</span>';
    err.classList.add('hidden');
    try {
      await auth.signInWithEmailAndPassword(email, password);
    } catch (error) {
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        err.innerText = 'Email atau password salah.';
      } else if (error.code === 'auth/too-many-requests') {
        err.innerText = 'Terlalu banyak percobaan. Silakan coba beberapa saat lagi.';
      } else if (error.code === 'auth/network-request-failed' || error.code === 'auth/timeout') {
        err.innerText = 'Gagal terhubung ke server. Periksa koneksi internet Anda atau nonaktifkan pemblokir iklan (ad-blocker), lalu coba lagi.';
      } else if (error.code === 'auth/invalid-email') {
        err.innerText = 'Format email atau NIS tidak valid.';
      } else if (error.code === 'auth/user-disabled') {
        err.innerText = 'Akun ini telah dinonaktifkan. Silakan hubungi admin sekolah.';
      } else {
        err.innerText = 'Terjadi kesalahan saat login. Periksa koneksi Anda dan coba lagi.';
      }
      err.classList.remove('hidden');
      this.resetLoginButton();
    }
  },
  resetLoginButton() {
    const btn = document.getElementById('btn-login');
    if (!btn) return;
    btn.disabled = false;
    btn.classList.remove('btn-loading');
    btn.innerHTML = '<span class="btn-text">Masuk</span><i class="ph ph-arrow-right"></i>';
  },
  resetLoginForm() {
    const loginForm = document.getElementById('login-form');
    const err = document.getElementById('login-error');
    const passInput = document.getElementById('password');
    const toggleIcon = document.getElementById('toggle-password-icon');
    if (loginForm) loginForm.reset();
    this.resetLoginButton();
    if (err) {
      err.innerText = '';
      err.classList.add('hidden');
    }
    if (passInput) passInput.type = 'password';
    if (toggleIcon) {
      toggleIcon.classList.add('ph-eye');
      toggleIcon.classList.remove('ph-eye-slash');
    }
  },
  togglePasswordVisibility() {
    const passInput = document.getElementById('password');
    const icon = document.getElementById('toggle-password-icon');
    if (!passInput || !icon) return;
    const isPasswordHidden = passInput.type === 'password';
    passInput.type = isPasswordHidden ? 'text' : 'password';
    icon.classList.toggle('ph-eye', !isPasswordHidden);
    icon.classList.toggle('ph-eye-slash', isPasswordHidden);
  },
  async logout() {
    if (auth) await auth.signOut();
    window.location.hash = '';
  },
  async updateProfileCredentials(newEmail, newPassword) {
    if (!this.currentUser) throw new Error('Tidak ada pengguna yang login.');
    if (newEmail && newEmail !== this.currentUser.email) {
      await this.currentUser.updateEmail(newEmail);
    }
    if (newPassword && newPassword.length >= 6) {
      await this.currentUser.updatePassword(newPassword);
    }
  },
  updateProfileUI() {
    if (!this.userData) return;
    const pageUserName = document.getElementById('page-user-name');
    const pageUserRole = document.getElementById('page-user-role');
    const pageUserGreeting = document.getElementById('page-user-greeting');
    const avatarWrap = document.querySelector('.page-user__avatar');
    if (pageUserName) pageUserName.innerText = AppConfig.formatUserName(this.userData);
    if (pageUserRole) pageUserRole.innerText = AppConfig.getRoleAssignmentLabel(this.userData || { role: this.currentRole });
    if (pageUserGreeting) pageUserGreeting.innerText = `${this.getTimeGreeting()},`;
    if (avatarWrap) {
      const photoUrl = this.userData.photoURL || '';
      avatarWrap.innerHTML = '<i class="ph ph-user"></i>';
      const normalizedUrl = photoUrl
        ? DriveBridge.normalizeDriveImageUrl(photoUrl, 'w200', '')
        : '';
      if (normalizedUrl) {
        const image = document.createElement('img');
        image.src = normalizedUrl;
        image.alt = this.userData.name || 'Foto pengguna';
        image.onerror = () => {
          avatarWrap.innerHTML = '<i class="ph ph-user"></i>';
        };
        avatarWrap.replaceChildren(image);
      }
    }
    this.buildSidebar();
  },
  getTimeGreeting(hour = new Date().getHours()) {
    if (hour < 11) return 'Selamat pagi';
    if (hour < 15) return 'Selamat siang';
    if (hour < 18) return 'Selamat sore';
    return 'Selamat malam';
  },
  buildSidebar() {
    const nav = document.getElementById('sidebar-nav');
    if (!nav) return;
    nav.innerHTML = '';
    const assignments = (this.currentAssignments && this.currentAssignments.length)
      ? this.currentAssignments
      : AppConfig.getRoleAssignments(this.userData || {});
    const links = AppConfig.getRoleNav(this.currentRole, assignments, this.userData);
    let currentGroup = null;
    links.forEach((link) => {
      if (link.group) {
        if (link.group !== currentGroup) {
          const groupTitle = document.createElement('div');
          groupTitle.className = 'nav-section-title';
          groupTitle.innerText = link.group;
          nav.appendChild(groupTitle);
          currentGroup = link.group;
        }
      } else {
        currentGroup = null;
      }
      const item = document.createElement('a');
      item.href = link.hash;
      item.className = 'btn-nav';
      item.innerHTML = `<i class="ph ${link.icon}"></i><span>${link.text}</span><span class="nav-counter-badge" data-route="${link.hash}"></span>`;
      nav.appendChild(item);
    });
    if (typeof NotificationService !== 'undefined') {
      NotificationService.updateActionBadges();
    }
    const loading = document.getElementById('app-loading');
    if (loading) {
      loading.style.opacity = '0';
      setTimeout(() => loading.classList.add('hidden'), 300);
    }
  }
};
