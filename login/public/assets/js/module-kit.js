const ModuleKit = {
  defs: {},
  UNIT_BY_ROLE: {
    studentAffairs: 'WAKA_KESISWAAN',
    personnel: 'WAKA_HUMAS_PERSONALIA',
    facilities: 'WAKA_SARPRAS',
    finance: 'WAKA_KEUANGAN',
    curriculum: 'WAKA_KURIKULUM',
    it_admin: 'TIM_IT'
  },
  STAFF_UNIT_BY_ROLE: {
    studentAffairs: 'STAF_KESISWAAN',
    personnel: 'STAF_HUMAS_PERSONALIA',
    facilities: 'STAF_SARPRAS',
    finance: 'STAF_KEUANGAN',
    curriculum: 'STAF_KURIKULUM'
  },
  REF_LOADERS: {
    student: async () => {
      if (typeof Auth !== 'undefined' && Auth.currentUser && (Auth.currentRole === 'ortu' || Auth.userData?.role === 'ortu')) {
        return DB.getStudentsByParent(Auth.currentUser.uid);
      }
      return DB.getAllStudents();
    },
    class: () => DB.getClasses(),
    subject: async (ctx) => {
      const [subjects, classes] = await Promise.all([DB.getSubjects(), DB.getClasses()]);
      const subMap = subjects || {};
      if (ctx && ctx.meta) {
        ctx.meta.allSubjects = subMap;
        ctx.meta.classes = classes || {};
      }
      return subMap;
    },
    user: async () => {
      const users = await DB.getAllUsers();
      const out = {};
      Object.entries(users || {}).forEach(([id, u]) => {
        if (u && u.role !== 'ortu') out[id] = u;
      });
      return out;
    },
    gtk: async () => {
      const users = await DB.getAllUsers();
      const out = {};
      Object.entries(users || {}).forEach(([id, u]) => {
        if (u && u.role !== 'ortu' && u.role !== 'komite') out[id] = u;
      });
      return out;
    },
    teacher: async () => {
      const users = await DB.getAllUsers();
      const out = {};
      Object.entries(users || {}).forEach(([id, u]) => {
        if (u && (u.role === 'guru' || u.role === 'guruEkskul' || u.role === 'guruUmmi' || u.role === 'admin' || u.role === 'kepsek' || AppConfig.getRoleAssignments(u).some(a => a.startsWith('GURU_EKSTRA_')))) out[id] = u;
      });
      return out;
    },
    employee: async () => {
      const [users, dir] = await Promise.all([DB.getAllUsers(), DB.getPersonnelDirectory()]);
      const out = {};
      Object.entries(dir || {}).forEach(([id, d]) => {
        if (d) out[id] = { name: d.name || id, position: d.position || '', ...d };
      });
      Object.entries(users || {}).forEach(([id, u]) => {
        if (u && u.role !== 'ortu' && !out[id]) out[id] = u;
      });
      return out;
    },
    approvedScholarshipStudent: async () => {
      const [scholarships, allStudents] = await Promise.all([
        ModuleKit.fetchObject('student_affairs/scholarships'),
        DB.getAllStudents()
      ]);
      const out = {};
      Object.values(scholarships || {}).forEach((s) => {
        if (s && s.studentId && (s.status === 'Disetujui' || s.status === 'Dicairkan')) {
          const stu = (allStudents || {})[s.studentId];
          const name = stu ? (stu.name || s.studentId) : s.studentId;
          out[s.studentId] = { name: `${name} (${s.program || 'Beasiswa'} - Terverifikasi Kesiswaan)` };
        }
      });
      if (!Object.keys(out).length) {
        Object.entries(allStudents || {}).forEach(([id, s]) => {
          if (s) out[id] = s;
        });
      }
      return out;
    },
    asset: () => DB.getFacilityAssets(),
    rkasComponent: async () => {
      const rkas = await DB.getRKAS();
      const out = {};
      Object.entries(rkas || {}).forEach(([id, item]) => {
        if (item) out[id] = { name: `${item.code ? '[' + item.code + '] ' : ''}${item.component || 'Komponen'} (Pagu: Rp ${Number(item.pagu || 0).toLocaleString('id-ID')})` };
      });
      return out;
    },
    ekskul: () => DB.getExtracurriculars(),
    ummiClass: (ctx) => ModuleKit.scopedClasses('ummi_classes', 'teacherId', ctx, 'KOORD_UMMI'),
    ummiStudent: (ctx) => ModuleKit.scopedStudents('ummi_classes', 'teacherId', ctx, 'KOORD_UMMI'),
    engClass: (ctx) => ModuleKit.scopedClasses('english_classes', 'createdBy', ctx, 'TIM_B_INGGRIS_KOORD'),
    engStudent: (ctx) => ModuleKit.scopedStudents('english_classes', 'createdBy', ctx, 'TIM_B_INGGRIS_KOORD'),
    payrollGradePreset: async (ctx) => {
      const cfg = DB.getPayrollConfig ? await DB.getPayrollConfig() : (AppConfig.DEFAULT_PAYROLL_CONFIG || {});
      if (ctx && ctx.meta) ctx.meta.payrollConfig = cfg;
      const out = {};
      (cfg.gradePresets || []).forEach((g) => {
        if (g && g.id) out[g.id] = { name: `${g.label} (${g.group === 'ummi' ? 'Guru Ummi' : 'GTK'})`, ...g };
      });
      return out;
    },
    payrollStructuralPreset: async (ctx) => {
      const cfg = DB.getPayrollConfig ? await DB.getPayrollConfig() : (AppConfig.DEFAULT_PAYROLL_CONFIG || {});
      if (ctx && ctx.meta) ctx.meta.payrollConfig = cfg;
      const out = {};
      (cfg.structuralPresets || []).forEach((s) => {
        if (s && s.id) out[s.id] = { name: s.label, ...s };
      });
      return out;
    }
  },
  register(defs) {
    Object.assign(this.defs, defs);
  },
  has(path) {
    return Object.prototype.hasOwnProperty.call(this.defs, path);
  },
  hasUnit(unit) {
    if (unit === 'WALI_KELAS') {
      return (Auth.currentAssignments || []).some((a) => a.startsWith('GURU_KELAS_') || a === 'WALI_KELAS') || !!(Auth.userData && Auth.userData.isWaliKelas);
    }
    return (Auth.currentAssignments || []).includes(unit);
  },
  sees(def) {
    if (Auth.currentRole === AppConfig.ROLES.ADMIN || Auth.currentRole === AppConfig.ROLES.KEPSEK) return true;
    return this.isApprover(def) || (def.seeAllUnits || []).some((u) => this.hasUnit(u));
  },
  isPrivileged() {
    return Auth.currentRole === AppConfig.ROLES.ADMIN || (Auth.currentAssignments || []).some((a) => a.startsWith('WAKA_') || a === 'TIM_IT');
  },
  isApprover(def) {
    if (!def) return false;
    const role = Auth.currentRole;
    if (role === AppConfig.ROLES.KEPSEK) return false;
    if (role === AppConfig.ROLES.ADMIN) return true;
    if ((def.approverRoles || []).includes(role)) return true;
    const approverUnits = [
      ...(def.approverUnits || []),
      ...(def.approverRoles || []).map((r) => this.UNIT_BY_ROLE[r]).filter(Boolean),
      ...(def.approverRoles || []).map((r) => this.STAFF_UNIT_BY_ROLE[r]).filter(Boolean)
    ];
    return approverUnits.some((u) => this.hasUnit(u));
  },
  canApproveLeave(row, def) {
    if (!def) return false;
    if (def.node !== 'personnel/leaves') return this.isApprover(def);
    const role = Auth.currentRole;
    if (role === AppConfig.ROLES.KEPSEK) return false;
    if (role === AppConfig.ROLES.ADMIN) return true;
    const isPersonalia = role === AppConfig.ROLES.PERSONNEL || this.hasUnit('WAKA_HUMAS_PERSONALIA') || this.hasUnit('STAF_HUMAS_PERSONALIA');
    return isPersonalia;
  },
  canDeleteLeave(row, def) {
    if (!def) return false;
    if (def.node !== 'personnel/leaves') return def.canDelete !== false && Auth.currentRole !== AppConfig.ROLES.KEPSEK;
    return this.canApproveLeave(row, def);
  },
  canWrite(def) {
    const role = Auth.currentRole;
    if (role === AppConfig.ROLES.ADMIN) return true;
    if (role === AppConfig.ROLES.KEPSEK) return false;
    if ((def.writeRoles || []).includes(role)) return true;
    const wakaUnits = (def.writeRoles || []).map((r) => this.UNIT_BY_ROLE[r]).filter(Boolean);
    const staffUnits = !def.wakaOnly ? (def.writeRoles || []).map((r) => this.STAFF_UNIT_BY_ROLE[r]).filter(Boolean) : [];
    const units = [...wakaUnits, ...staffUnits, ...(def.units || [])];
    return units.some((u) => this.hasUnit(u));
  },
  async scopedClasses(node, ownerKey, ctx, allUnit) {
    const data = (await ModuleKit.fetchObject(node)) || {};
    const all = ctx.admin || ModuleKit.hasUnit(allUnit);
    const out = {};
    Object.entries(data).forEach(([id, cls]) => {
      if (all || cls[ownerKey] === ctx.uid) out[id] = { name: cls.level ? `${cls.name} (${cls.level})` : cls.name, students: cls.students || {} };
    });
    return out;
  },
  async scopedStudents(node, ownerKey, ctx, allUnit) {
    const [classes, students] = await Promise.all([ModuleKit.scopedClasses(node, ownerKey, ctx, allUnit), DB.getAllStudents()]);
    const out = {};
    Object.entries(classes).forEach(([classId, cls]) => {
      Object.keys(cls.students || {}).forEach((sid) => {
        const student = (students || {})[sid];
        if (!student) return;
        out[sid] = { name: `${student.name} (${cls.name})` };
        ctx.meta.studentClass[sid] = classId;
      });
    });
    return out;
  },
  async fetchObject(node) {
    if (!isDBReady()) return {};
    const snap = await db.ref(node).once('value');
    return snap.val() || {};
  },
  esc(value) {
    return AppConfig.escapeHtml(String(value ?? ''));
  },
  money(value) {
    return `Rp ${Number(value || 0).toLocaleString('id-ID')}`;
  },
  today() {
    return typeof AppConfig !== 'undefined' && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  },
  optionList(field) {
    return (field.options || []).map((opt) => (typeof opt === 'string' ? { value: opt, label: opt } : opt));
  },
  async loadRefs(def) {
    const kinds = [...new Set((def.fields || []).filter((f) => f.ref).map((f) => f.ref))];
    const ctx = { uid: Auth.currentUser ? Auth.currentUser.uid : '', admin: this.isPrivileged(def), meta: { studentClass: {} } };
    const hasStudentKind = kinds.some((k) => k.toLowerCase().includes('student'));
    const [settings, classes] = await Promise.all([
      DB.getSettings(),
      hasStudentKind ? DB.getClasses() : Promise.resolve({})
    ]);
    if (hasStudentKind) {
      const classMap = classes || {};
      const classArr = DB.toArray(classMap).sort((a, b) => (Number(a.grade || 0) - Number(b.grade || 0)) || (a.name || '').localeCompare(b.name || ''));
      ctx.meta.classes = classMap;
      ctx.meta.classArr = classArr;
    }
    const refs = { __settings: settings, __rawRefs: {} };
    await Promise.all(kinds.map(async (kind) => {
      const data = (await this.REF_LOADERS[kind](ctx)) || {};
      refs[kind] = {};
      refs.__rawRefs[kind] = data;
      Object.entries(data).forEach(([id, item]) => {
        if (!item || typeof item !== 'object') return;
        refs[kind][id] = item.name || item.displayName || item.email || id;
      });
    }));
    Object.defineProperty(refs, '__ctx', { value: ctx, enumerable: false });
    return refs;
  },
  async fetchRows(node, limit = 1000) {
    if (!isDBReady()) return [];
    const snap = await db.ref(node).orderByKey().limitToLast(limit).once('value');
    const rows = [];
    snap.forEach((child) => {
      rows.push({ id: child.key, ...child.val() });
    });
    return rows;
  },
  fmtStamp(value) {
    return value ? new Date(value).toLocaleString('id-ID') : '-';
  },
  cell(def, field, row, refs) {
    const value = row[field.key];
    if (field.type === 'money') return this.money(value);
    if (field.type === 'timestamp') return this.esc(this.fmtStamp(value));
    if (field.type === 'multi') return `${Object.keys(value || {}).length} siswa`;
    if (field.ref) {
      if (row[`${field.key}Name`]) return this.esc(row[`${field.key}Name`]);
      const metaSubs = refs.__ctx?.meta?.allSubjects;
      const refName = (refs[field.ref] || {})[value] || (metaSubs && metaSubs[value] ? metaSubs[value].name : '') || '-';
      return this.esc(refName);
    }
    if (def.node === 'personnel/leaves' && field.key === 'type') {
      let out = this.esc(value || '-');
      if (row.isUmmi) out += ` <span class="badge badge-info"><i class="ph ph-book-open"></i> Ummi</span>`;
      if (row.isExceedingLimit) out += ` <span class="badge badge-warning" title="${this.esc(row.sanctionWarning || 'Melebihi Batas')}"><i class="ph ph-warning"></i> Ke-${row.personalLeaveMonthCount || '>2'} (${row.personalLeaveMonthCount <= 5 ? 'Teguran Lisan' : 'Peringatan Tertulis'})</span>`;
      return out;
    }
    if (field.key === def.statusField && value) {
      if (def.node === 'personnel/leaves') {
        if (value === 'Disetujui') {
          return `<span class="badge badge-success"><i class="ph ph-check"></i> Disetujui (Personalia)</span>`;
        }
        if (value === 'Ditolak') {
          return `<span class="badge badge-danger"><i class="ph ph-x"></i> Ditolak</span>`;
        }
        return `<span class="badge badge-warning"><i class="ph ph-clock"></i> Diajukan (Personalia)</span>`;
      }
      const tone = (def.badges || {})[value] || 'warning';
      const opt = this.optionList(field).find((o) => o.value === value);
      return `<span class="badge badge-${tone}">${this.esc(opt ? opt.label : value)}</span>`;
    }
    if (field.type === 'textarea') {
      const text = String(value || '-');
      return this.esc(text.length > 80 ? `${text.slice(0, 80)}...` : text);
    }
    if (field.type === 'file' || field.type === 'link') {
      if (!value) return '<span class="text-muted">-</span>';
      return `<button type="button" class="btn btn-sm btn-outline mk-preview-btn" data-preview-url="${this.esc(value)}" data-preview-title="${this.esc(row.title || row.docType || field.label || 'Berkas')}"><i class="ph ph-file-text"></i> Lihat Berkas</button>`;
    }
    return this.esc(value === undefined || value === '' ? '-' : value);
  },
  plain(def, field, row, refs) {
    const value = row[field.key];
    if (field.type === 'timestamp') return this.fmtStamp(value);
    if (field.type === 'multi') return Object.keys(value || {}).map((id) => (refs[field.ref] || {})[id] || id).join(', ');
    if (field.ref) return row[`${field.key}Name`] || (refs[field.ref] || {})[value] || '-';
    if (field.type === 'file' || field.type === 'link') return value || '-';
    return value === undefined || value === '' ? '-' : value;
  },
  matchWhere(row, where) {
    return Object.entries(where || {}).every(([key, val]) => (Array.isArray(val) ? val.includes(row[key]) : row[key] === val));
  },
  sampleVal(field, refs) {
    if (field.ref && refs[field.ref]) {
      const first = Object.values(refs[field.ref])[0];
      if (first) return first;
    }
    if (field.options && field.options.length) {
      return typeof field.options[0] === 'string' ? field.options[0] : field.options[0].value;
    }
    if (field.type === 'money' || field.type === 'number') return 50000;
    if (field.type === 'time') return '07:30';
    if (field.type === 'date') return this.today();
    if (field.type === 'email') return 'contoh@musada.sch.id';
    if (field.type === 'phone') return '081234567890';
    if (field.key === 'day') return 'Senin';
    return `Contoh ${field.label}`;
  },
  summaryValue(item, rows) {
    const scoped = rows.filter((row) => this.matchWhere(row, item.where));
    if (item.sum) {
      const total = scoped.reduce((acc, row) => acc + Number(row[item.sum] || 0), 0);
      return item.money ? this.money(total) : total.toLocaleString('id-ID');
    }
    return scoped.length.toLocaleString('id-ID');
  },
  renderLoading(text = 'Memuat data...') {
    return `<div class="card section-block"><div class="card-body"><div class="loading-state"><div class="loader loading-state__loader"></div><span>${this.esc(text)}</span></div></div></div>`;
  },
  async render(container, path, title, icon) {
    const def = this.defs[path];
    if (path === '#/finance/transactions') {
      Router.setTitle('Buku Kas & Arus Kas', 'Kelola jurnal penerimaan/pengeluaran dan pantau Buku Kas Umum (BKU) bulanan.');
      const qs = window.location.hash.includes('?') ? window.location.hash.split('?')[1] : '';
      const params = new URLSearchParams(qs);
      let activeTab = params.get('tab') === 'cashbook' ? 'cashbook' : 'ledger';
      container.innerHTML = `
        <div class="fin-tabs">
          <button type="button" class="fin-tab-btn ${activeTab === 'ledger' ? 'active' : ''}" data-fin-mk-tab="ledger"><i class="ph ph-arrows-left-right"></i> Jurnal Transaksi (In/Out)</button>
          <button type="button" class="fin-tab-btn ${activeTab === 'cashbook' ? 'active' : ''}" data-fin-mk-tab="cashbook"><i class="ph ph-book-bookmark"></i> Buku Kas Umum (BKU)</button>
        </div>
        <div id="fin-mk-tab-body"></div>
      `;
      const tabBody = container.querySelector('#fin-mk-tab-body');
      const renderFinTab = async (tab) => {
        activeTab = tab === 'cashbook' ? 'cashbook' : 'ledger';
        container.querySelectorAll('[data-fin-mk-tab]').forEach((b) => b.classList.toggle('active', b.dataset.finMkTab === activeTab));
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', activeTab === 'cashbook' ? '#/finance/transactions?tab=cashbook' : '#/finance/transactions');
        }
        if (activeTab === 'cashbook') {
          await this.renderCashbook(tabBody, this.defs['#/finance/cashbook'], 'Buku Kas Umum (BKU)', true);
        } else {
          await this.renderModuleView(tabBody, path, title, icon, true);
        }
      };
      container.querySelectorAll('[data-fin-mk-tab]').forEach((btn) => {
        btn.addEventListener('click', () => renderFinTab(btn.dataset.finMkTab));
      });
      await renderFinTab(activeTab);
      return;
    }
    if (def.view === 'cashbook') {
      await this.renderCashbook(container, def, title);
      return;
    }
    if (def.view === 'myclasses') {
      await this.renderMyClasses(container, def, title);
      return;
    }
    if (def.view === 'backup') {
      await this.renderBackup(container, def, title);
      return;
    }
    await this.renderModuleView(container, path, title, icon, false);
  },
  async renderModuleView(container, path, title, icon, embedded = false) {
    const def = this.defs[path];
    if (!embedded) {
      Router.setTitle(title, def.subtitle || '');
    }
    container.innerHTML = this.renderLoading('Memuat data...');
    const writable = !def.readOnly && this.canWrite(def);
    const canAdd = writable && !def.noAdd;
    const canDel = writable && !def.noDelete;
    const uid = Auth.currentUser ? Auth.currentUser.uid : '';
    const isOrtu = Auth.currentRole === 'ortu' || Auth.userData?.role === 'ortu';
    const loadRows = async () => {
      const all = await this.fetchRows(def.node);
      if (isOrtu) {
        const myStudents = await DB.getStudentsByParent(Auth.currentUser.uid);
        const childIds = Object.keys(myStudents || {});
        return all.filter((r) => childIds.includes(r.studentId) || r.createdBy === uid);
      }
      if (def.node === 'student_affairs/leaves') {
        const isKesiswaanOrAdmin = Auth.currentRole === AppConfig.ROLES.ADMIN ||
          Auth.currentRole === AppConfig.ROLES.KEPSEK ||
          Auth.currentRole === AppConfig.ROLES.STUDENT_AFFAIRS ||
          (Auth.currentAssignments || []).some((a) => a === 'WAKA_KESISWAAN' || a === 'STAF_KESISWAAN');
        if (!isKesiswaanOrAdmin) {
          const classes = await DB.getClasses();
          const classList = DB.toArray(classes);
          const myAssignments = Auth.currentAssignments || (Auth.userData && Auth.userData.assignments) || [];
          const myClasses = classList.filter((c) => {
            if (!c) return false;
            if (c.teacherId && c.teacherId === uid) return true;
            const cleanId = String(c.id || '').replace(/^CLASS_/i, '').toUpperCase();
            const cName = String(c.name || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
            return myAssignments.some((a) => {
              if (!a.startsWith('GURU_KELAS_')) return false;
              const unit = a.replace('GURU_KELAS_', '').toUpperCase();
              const cleanUnit = unit.replace(/[^A-Z0-9]/g, '');
              if (unit === cleanId || cleanId.includes(unit) || unit.includes(cleanId)) return true;
              if (cleanUnit && cName && (cName.includes(cleanUnit) || cleanUnit.includes(cName))) return true;
              return false;
            });
          });
          if (!myClasses.length) return [];
          const myClassIds = new Set(myClasses.map((c) => c.id));
          const allStudents = await DB.getAllStudents();
          const studentList = DB.toArray(allStudents);
          const myStudentIds = new Set(
            studentList
              .filter((s) => s && myClassIds.has(s.classId))
              .map((s) => s.id)
          );
          return all.filter((r) => r && myStudentIds.has(r.studentId));
        }
      }
      if (def.node === 'personnel/leaves') {
        const isKoordUmmi = this.hasUnit('KOORD_UMMI') || (Auth.currentAssignments || []).includes('KOORD_UMMI');
        const isPersonalia = Auth.currentRole === AppConfig.ROLES.PERSONNEL || this.hasUnit('WAKA_HUMAS_PERSONALIA') || this.hasUnit('STAF_HUMAS_PERSONALIA');
        const isAdminOrKepsek = Auth.currentRole === AppConfig.ROLES.ADMIN || Auth.currentRole === AppConfig.ROLES.KEPSEK;
        if (isKoordUmmi && !isAdminOrKepsek && !isPersonalia) {
          return all.filter((r) => r.isUmmi || r.unit === 'ummi' || r.gtkId === uid || r.createdBy === uid);
        }
      }
      if (!def.own || this.sees(def)) return all;
      const cleanUser = (Auth.userData?.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const dir = await DB.getPersonnelDirectory();
      const dirList = DB.toArray(dir);
      const myEmp = dirList.find(d => (d.userId && d.userId === uid) || (d.id && d.id === uid) || (d.name && d.name.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanUser));
      const myEmpId = myEmp ? myEmp.id : '';
      return all.filter((r) => (r.teacherId && r.teacherId === uid) || (r.gtkId && r.gtkId === uid) || (r.employeeId && (r.employeeId === uid || (myEmpId && r.employeeId === myEmpId))) || r.createdBy === uid || (r.teacherIdName && cleanUser && r.teacherIdName.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanUser) || (r.employeeIdName && cleanUser && r.employeeIdName.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanUser));
    };
    const [rows, refs, mkUsers, mkDir] = await Promise.all([
      loadRows(),
      this.loadRefs(def),
      DB.getAllUsers ? DB.getAllUsers().catch(() => ({})) : Promise.resolve({}),
      (!isOrtu && DB.getPersonnelDirectory) ? DB.getPersonnelDirectory().catch(() => ({})) : Promise.resolve({})
    ]);
    const state = { rows, q: '', status: '', editing: null };
    const listFields = def.fields.filter((f) => f.list !== false);
    const statusField = def.fields.find((f) => f.key === def.statusField);
    const colCount = listFields.length + (writable ? 1 : 0);
    const summaryHtml = (def.summary || []).map((item) => `
      <div class="card stat-card">
        <div class="stat-icon stat-icon--${item.tone || 'primary'}"><i class="ph ${item.icon || 'ph-list-checks'}"></i></div>
        <div><p class="stat-value" data-mk-summary="${(def.summary || []).indexOf(item)}">0</p><p class="stat-label text-muted">${this.esc(item.label)}</p></div>
      </div>`).join('');
    const statusFilter = statusField ? `
      <select id="mk-status" class="mk-filter">
        <option value="">Semua ${this.esc(statusField.label)}</option>
        ${this.optionList(statusField).map((o) => `<option value="${this.esc(o.value)}">${this.esc(o.label)}</option>`).join('')}
      </select>` : '';
    const isPraSdUser = Boolean(isOrtu && Auth.userData && (Auth.userData.isPraSd || Auth.userData.status === 'Calon Siswa'));
    let praSdNotice = '';
    if (isPraSdUser) {
      if (def.node === 'student_affairs/leaves') {
        praSdNotice = `<div class="panel-callout panel-callout--primary section-spacer"><div class="kpi-card-notice"><i class="ph ph-info font-bold"></i><div><h5 class="kpi-notice-title font-bold">Pengenalan Fitur Perizinan Online (Aktif Juli 2026)</h5><p class="kpi-notice-desc">Fitur pengajuan izin sakit dan keperluan keluarga online ini disiapkan untuk pelaporan absensi harian KBM siswa. Fitur ini akan otomatis aktif saat ananda resmi memulai pembelajaran di kelas.</p></div></div></div>`;
      } else if (def.node === 'finance/student_bills') {
        praSdNotice = `<div class="panel-callout panel-callout--primary section-spacer"><div class="kpi-card-notice"><i class="ph ph-info font-bold"></i><div><h5 class="kpi-notice-title font-bold">Informasi Keuangan &amp; SPP Calon Siswa (Pra SD)</h5><p class="kpi-notice-desc">Biaya pendaftaran formulir SPMB Ananda telah terverifikasi lunas di sistem. Penetapan rincian seragam dan daftar ulang dapat dipantau di Dashboard Pra SD, dan iuran SPP bulanan baru akan aktif per Juli 2026.</p></div></div></div>`;
      }
    }
    container.innerHTML = `
      <div class="mk-screen-view">
        ${praSdNotice}
        ${summaryHtml ? `<section class="card-grid section-spacer">${summaryHtml}</section>` : ''}
        <section class="card section-block">
          <div class="card-header mk-header">
            <h3 class="card-title"><i class="ph ${icon}"></i> ${this.esc(def.noun || title)}</h3>
            <div class="mk-toolbar">
              <input type="search" id="mk-search" class="mk-filter" placeholder="Cari data...">
              ${statusFilter}
              <button type="button" class="btn btn-outline btn-sm" id="mk-pdf"><i class="ph ph-printer"></i> Cetak PDF</button>
              <button type="button" class="btn btn-outline btn-sm" id="mk-export"><i class="ph ph-file-xls"></i> Unduh Excel</button>
              ${(def.allowImport && writable) ? '<button type="button" class="btn btn-outline btn-sm" id="mk-import"><i class="ph ph-file-arrow-up"></i> Impor Excel</button><input type="file" id="mk-import-file" accept=".xlsx,.xls,.csv" class="hidden">' : ''}
              ${(canAdd && def.canAdd !== false && (!isPraSdUser || def.node !== 'student_affairs/leaves')) ? '<button type="button" class="btn btn-primary btn-sm" id="mk-add"><i class="ph ph-plus"></i> Tambah</button>' : ''}
            </div>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr>${listFields.map((f) => `<th${f.type === 'money' ? ' class="text-right"' : ''}>${this.esc(f.label)}</th>`).join('')}${writable ? '<th class="text-right">Aksi</th>' : ''}</tr></thead>
              <tbody id="mk-body"></tbody>
            </table>
          </div>
          <div class="card-body mk-count text-muted" id="mk-count"></div>
        </section>
        ${writable ? `
        <div class="modal-overlay" id="mk-modal">
          <div class="modal modal-wide">
            <div class="modal-header">
              <h3 class="modal-title" id="mk-modal-title"></h3>
              <button type="button" class="btn-icon" id="mk-close"><i class="ph ph-x"></i></button>
            </div>
            <form id="mk-form">
              <div class="modal-body mk-form-grid">${def.fields.map((f) => this.fieldHtml(f, refs)).join('')}</div>
              <div class="modal-footer">
                <button type="button" class="btn btn-outline" id="mk-cancel">Batal</button>
                <button type="submit" class="btn btn-primary" id="mk-save">Simpan</button>
              </div>
            </form>
          </div>
        </div>` : ''}
      </div>
      <div id="mk-print-sheet" class="salary-slip-sheet mk-print-sheet"></div>`;
    const body = container.querySelector('#mk-body');
    const countEl = container.querySelector('#mk-count');
    const filtered = () => {
      const q = state.q.toLowerCase();
      const list = state.rows.filter((row) => {
        if (state.status && row[def.statusField] !== state.status) return false;
        if (!q) return true;
        return def.fields.some((f) => String(this.plain(def, f, row, refs)).toLowerCase().includes(q));
      });
      const dateKey = def.dateField;
      list.sort((a, b) => {
        if (typeof def.sort === 'function') {
          return def.sort(a, b, refs);
        }
        if (dateKey) {
          const diff = String(b[dateKey] || '').localeCompare(String(a[dateKey] || ''));
          if (diff) return diff;
        }
        return String(b.id).localeCompare(String(a.id));
      });
      return list;
    };
    const paint = () => {
      const list = filtered();
      body.innerHTML = list.map((row) => `
        <tr>
          ${listFields.map((f) => `<td${f.type === 'money' ? ' class="text-right"' : ''}>${this.cell(def, f, row, refs)}</td>`).join('')}
          ${writable ? `<td class="action-cell text-right">
            ${(def.node === 'spmb_registrations' && !row.activatedStudentId && row.status !== 'Ditolak') ? `<button type="button" class="btn btn-sm btn-success" data-spmb-activate="${row.id}" title="Aktifkan Siswa &amp; Masukkan ke Rombel"><i class="ph ph-user-check"></i></button>` : ''}
            ${(def.node === 'student_affairs/achievements' || def.canPrintCertificate) ? `<a href="print.html?type=certificate&id=${row.id}" target="_blank" class="btn btn-sm btn-primary" title="Cetak Sertifikat Apresiasi Resmi"><i class="ph ph-printer"></i></a>` : ''}
            ${(def.node === 'student_affairs/leaves' && this.isApprover(def) && row.status === 'Diajukan') ? `
              <button type="button" class="btn btn-sm btn-success" data-leave-approve="${row.id}" title="Setujui Perizinan"><i class="ph ph-check"></i></button>
              <button type="button" class="btn btn-sm btn-danger" data-leave-reject="${row.id}" title="Tolak Perizinan (Otomatis Alpa)"><i class="ph ph-x"></i></button>
            ` : ''}
            ${(def.node === 'personnel/leaves' && this.canApproveLeave(row, def) && row.status === 'Diajukan') ? `
              <button type="button" class="btn btn-sm btn-success" data-gtk-leave-approve="${row.id}" title="Setujui Izin / Cuti"><i class="ph ph-check"></i></button>
              <button type="button" class="btn btn-sm btn-danger" data-gtk-leave-reject="${row.id}" title="Tolak Izin / Cuti"><i class="ph ph-x"></i></button>
            ` : ''}
            ${(!isOrtu || row.status === 'Diajukan') ? `<button type="button" class="btn btn-sm btn-outline" data-mk-edit="${row.id}" title="Ubah"><i class="ph ph-pencil-simple"></i></button>` : ''}
            ${(def.node === 'personnel/leaves' ? this.canDeleteLeave(row, def) : (canDel && (!isOrtu || row.status === 'Diajukan'))) ? `<button type="button" class="btn btn-sm btn-danger" data-mk-del="${row.id}" title="Hapus"><i class="ph ph-trash"></i></button>` : ''}
          </td>` : ''}
        </tr>`).join('') || `<tr><td colspan="${colCount}" class="text-muted">Belum ada data.</td></tr>`;
      countEl.textContent = `${list.length} dari ${state.rows.length} data`;
      container.querySelectorAll('[data-mk-summary]').forEach((el) => {
        el.textContent = this.summaryValue(def.summary[Number(el.dataset.mkSummary)], state.rows);
      });
    };
    paint();
    container.querySelector('#mk-search').addEventListener('input', (e) => {
      state.q = e.target.value.trim();
      paint();
    });
    const statusEl = container.querySelector('#mk-status');
    if (statusEl) {
      statusEl.addEventListener('change', (e) => {
        state.status = e.target.value;
        paint();
      });
    }
    const pdfBtn = container.querySelector('#mk-pdf');
    if (pdfBtn) {
      pdfBtn.addEventListener('click', () => {
        const printSheet = container.querySelector('#mk-print-sheet');
        if (!printSheet) return;
        const list = filtered();
        const isLandscape = listFields.length > 5;
        let pageStyle = document.getElementById('mk-print-page-style');
        if (!pageStyle) {
          pageStyle = document.createElement('style');
          pageStyle.id = 'mk-print-page-style';
          document.head.appendChild(pageStyle);
        }
        pageStyle.textContent = isLandscape
          ? '@media print { @page { size: A4 landscape !important; margin: 8mm 10mm !important; } }'
          : '@media print { @page { size: A4 portrait !important; margin: 10mm 12mm !important; } }';
        const stampDate = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        const docTitle = `LAPORAN DATA ${(def.noun || title).toUpperCase()}`;
        const filterDesc = state.status ? `Status: ${state.status}` : 'Semua Status';
        const kepsekProfile = AppConfig.getHeadmasterProfile
          ? AppConfig.getHeadmasterProfile({}, mkUsers, mkDir)
          : { name: AppConfig.SCHOOL_PROFILE?.headmaster || 'Kepala Sekolah' };
        const kepsekName = kepsekProfile.name;
        const unitLabel = (def.units && def.units[0]) ? (AppConfig.UNIT_LABELS[def.units[0]] || 'Penanggung Jawab') : 'Koordinator Unit';
        const unitLeaderName = (def.role === 'finance' || def.units?.includes('WAKA_KEUANGAN')) ? 'Ainaini Ratna Noeri, M.Pd.' : ((def.role === 'curriculum' || def.units?.includes('WAKA_KURIKULUM')) ? 'Nur Fadhilah, S.Pd.' : 'Koordinator Unit Terkait');
        printSheet.innerHTML = `
          ${AppConfig.getOfficialKopHtml({ customClass: 'salary-slip-brand', showDivider: false })}
          <div class="salary-slip-doc-header">
            <h3 class="salary-slip-doc-title">${this.esc(docTitle)}</h3>
            <p class="salary-slip-doc-sub">Dicetak: <strong>${stampDate}</strong> | Filter: <strong>${this.esc(filterDesc)}</strong> | Total: <strong>${list.length} Rekod Data</strong></p>
          </div>
          <table class="salary-slip-table mk-print-table">
            <thead>
              <tr>
                <th class="mk-col-no">No</th>
                ${listFields.map((f) => `<th${f.type === 'money' ? ' class="text-right"' : ''}>${this.esc(f.label)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${list.length ? list.map((row, idx) => `
                <tr>
                  <td class="mk-col-no">${idx + 1}</td>
                  ${listFields.map((f) => `<td${f.type === 'money' ? ' class="text-right"' : ''}>${this.esc(this.plain(def, f, row, refs))}</td>`).join('')}
                </tr>
              `).join('') : `<tr><td colspan="${listFields.length + 1}" class="mk-print-empty text-muted">Tidak ada rekod data.</td></tr>`}
            </tbody>
          </table>
          <div class="salary-slip-signatures">
            <div class="salary-slip-sig-box">
              <span>Mengetahui,</span><br>
              <strong>Kepala Sekolah</strong>
              <div class="salary-slip-sig-space"></div>
              <strong>${this.esc(kepsekName)}</strong><br>
              <small class="text-muted">SD Muhammadiyah 1 Sedati</small>
            </div>
            <div class="salary-slip-sig-box">
              <span>Sedati, ${stampDate}</span><br>
              <strong>${this.esc(unitLabel)}</strong>
              <div class="salary-slip-sig-space"></div>
              <strong>${this.esc(unitLeaderName)}</strong><br>
              <small class="text-muted">SD Muhammadiyah 1 Sedati</small>
            </div>
          </div>
        `;
        window.print();
      });
    }
    container.querySelector('#mk-export').addEventListener('click', () => {
      if (!window.XLSX) {
        alert('Library Excel belum dimuat.');
        return;
      }
      const rowsData = filtered();
      let data = [];
      if (rowsData.length > 0) {
        data = rowsData.map((row, index) => {
          const out = { 'ID': row.id, 'No': index + 1 };
          def.fields.forEach((f) => {
            out[f.label] = this.plain(def, f, row, refs);
          });
          return out;
        });
      } else {
        const templateRow = { 'ID': '', 'No': 1 };
        def.fields.forEach((f) => {
          templateRow[f.label] = this.sampleVal(f, refs);
        });
        data = [templateRow];
      }
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'Data');
      XLSX.writeFile(wb, `${(def.noun || title).replace(/[^A-Za-z0-9]+/g, '_')}.xlsx`);
    });
    const importBtn = container.querySelector('#mk-import');
    const importFile = container.querySelector('#mk-import-file');
    if (importBtn && importFile) {
      importBtn.addEventListener('click', () => importFile.click());
      importFile.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!window.XLSX) {
          alert('Library Excel belum siap.');
          return;
        }
        try {
          const buffer = await file.arrayBuffer();
          const wb = XLSX.read(buffer, { type: 'array' });
          const firstSheet = wb.Sheets[wb.SheetNames[0]];
          const rawRows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
          if (!rawRows.length) {
            alert('File Excel kosong atau format tidak sesuai.');
            importFile.value = '';
            return;
          }
          const reverseRefs = {};
          (def.fields || []).forEach((f) => {
            if (f.ref && refs[f.ref]) {
              reverseRefs[f.key] = {};
              Object.entries(refs[f.ref]).forEach(([id, label]) => {
                const clean = String(label).trim().toLowerCase();
                reverseRefs[f.key][clean] = id;
                reverseRefs[f.key][id.toLowerCase()] = id;
              });
            }
          });
          const findCol = (r, ...names) => {
            for (const name of names) {
              const target = String(name || '').trim().toLowerCase();
              const foundKey = Object.keys(r).find((k) => k.trim().toLowerCase() === target);
              if (foundKey && r[foundKey] !== undefined && r[foundKey] !== '') return r[foundKey];
            }
            return '';
          };
          const formatTimeVal = (val) => {
            if (typeof val === 'number') {
              const totalMinutes = Math.round(val * 24 * 60);
              const h = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
              const m = String(totalMinutes % 60).padStart(2, '0');
              return `${h}:${m}`;
            }
            const s = String(val).trim().replace('.', ':');
            const m = s.match(/^([0-1]?\d|2[0-3]):([0-5]\d)$/);
            if (m) return `${m[1].padStart(2, '0')}:${m[2]}`;
            return s;
          };
          const updates = {};
          let insertCount = 0;
          let updateCount = 0;
          let skippedCount = 0;
          const isSchedule = def.node === 'curriculum/schedules';
          const dayMap = { senin: 'Senin', selasa: 'Selasa', rabu: 'Rabu', kamis: 'Kamis', jumat: 'Jumat', sabtu: 'Sabtu', minggu: 'Minggu' };
          rawRows.forEach((r) => {
            const rowId = String(findCol(r, 'ID', 'id')).trim();
            if (rowId.toLowerCase().includes('kosongkan') || rowId.toLowerCase().includes('contoh')) {
              skippedCount++;
              return;
            }
            if (isSchedule) {
              const rawDay = String(findCol(r, 'Hari', 'Day')).trim().toLowerCase();
              const day = dayMap[rawDay];
              const startTime = formatTimeVal(findCol(r, 'Mulai', 'Jam Mulai', 'Start', 'StartTime'));
              const endTime = formatTimeVal(findCol(r, 'Selesai', 'Jam Selesai', 'End', 'EndTime'));
              const rawCls = String(findCol(r, 'Kelas', 'Nama Kelas', 'Class')).trim().toLowerCase();
              const classId = reverseRefs.classId ? reverseRefs.classId[rawCls] : '';
              const rawSub = String(findCol(r, 'Mata Pelajaran', 'Mapel', 'Subject')).trim().toLowerCase();
              const subjectId = reverseRefs.subjectId ? reverseRefs.subjectId[rawSub] : '';
              const rawTeacher = String(findCol(r, 'Guru', 'Nama Guru', 'Teacher')).trim().toLowerCase();
              const teacherId = reverseRefs.teacherId ? (reverseRefs.teacherId[rawTeacher] || '') : '';
              if (!day || !startTime || !endTime || !classId || !subjectId) {
                skippedCount++;
                return;
              }
              const isUpdate = rowId && state.rows.some((x) => x.id === rowId);
              const targetKey = isUpdate ? rowId : db.ref(def.node).push().key;
              updates[`${def.node}/${targetKey}`] = {
                day,
                startTime,
                endTime,
                classId,
                subjectId,
                teacherId: teacherId || '',
                createdAt: isUpdate ? (state.rows.find((x) => x.id === rowId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
                updatedAt: new Date().toISOString()
              };
              if (isUpdate) updateCount++; else insertCount++;
            } else {
              const payload = {};
              let hasAnyVal = false;
              (def.fields || []).forEach((f) => {
                let val = findCol(r, f.label, f.key);
                if (val !== '') {
                  hasAnyVal = true;
                  if (f.ref && reverseRefs[f.key]) {
                    const clean = String(val).trim().toLowerCase();
                    val = reverseRefs[f.key][clean] || val;
                  } else if (f.type === 'money' || f.type === 'number') {
                    val = Number(String(val).replace(/[^0-9.-]/g, '')) || 0;
                  } else if (f.type === 'time') {
                    val = formatTimeVal(val);
                  }
                  payload[f.key] = val;
                } else if (f.default !== undefined) {
                  payload[f.key] = f.default;
                }
              });
              if (!hasAnyVal) {
                skippedCount++;
                return;
              }
              const isUpdate = rowId && state.rows.some((x) => x.id === rowId);
              const targetKey = isUpdate ? rowId : db.ref(def.node).push().key;
              updates[`${def.node}/${targetKey}`] = {
                ...payload,
                updatedAt: new Date().toISOString()
              };
              if (!isUpdate) updates[`${def.node}/${targetKey}`].createdAt = new Date().toISOString();
              if (isUpdate) updateCount++; else insertCount++;
            }
          });
          const totalValid = insertCount + updateCount;
          if (!totalValid) {
            alert(`Tidak ada data valid untuk diimpor (${skippedCount} baris diabaikan/kosong). Periksa format kolom Excel.`);
            importFile.value = '';
            return;
          }
          if (!confirm(`Ditemukan ${totalValid} data valid (${insertCount} data baru, ${updateCount} perbaruan/edit, ${skippedCount} baris diabaikan). Lanjutkan menyimpan ke database?`)) {
            importFile.value = '';
            return;
          }
          await db.ref().update(updates);
          if (def.node === 'personnel/directory' && typeof DB !== 'undefined' && DB.auditAndSyncMasterSSOT) {
            await DB.auditAndSyncMasterSSOT({ dryRun: false, actorName: Auth.userData?.name || 'Personalia' }).catch(() => {});
          }
          alert(`Sukses mengimpor ${totalValid} data!`);
          importFile.value = '';
          state.rows = await ModuleKit.fetchRows(def.node);
          paint();
        } catch (err) {
          console.error(err);
          alert('Gagal memproses berkas Excel: ' + (err?.message || err));
          importFile.value = '';
        }
      });
    }
    if (!writable) return;
    const modalId = 'mk-modal';
    const form = container.querySelector('#mk-form');
    const openForm = (row) => {
      state.editing = row ? row.id : null;
      container.querySelector('#mk-modal-title').textContent = `${row ? 'Ubah' : 'Tambah'} ${def.noun || title}`;
      def.fields.forEach((f) => {
        const el = form.querySelector(`#mk-f-${f.key}`);
        let value = row ? row[f.key] : (f.default !== undefined ? f.default : (f.type === 'date' ? this.today() : ''));
        if (f.key === 'semester' && refs.__settings) {
          const s = refs.__settings;
          const y = s.currentAcademicYear || s.academicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
          const sem = (s.currentSemester === '2' || s.semester === 'Genap') ? 'Semester 2 (Genap)' : 'Semester 1 (Ganjil)';
          const otherSem = sem === 'Semester 1 (Ganjil)' ? 'Semester 2 (Genap)' : 'Semester 1 (Ganjil)';
          const opts = [`${sem} - T.A. ${y}`, `${otherSem} - T.A. ${y}`, `1 Tahun Penuh - T.A. ${y}`];
          el.innerHTML = opts.map((o) => `<option value="${this.esc(o)}">${this.esc(o)}</option>`).join('');
          if (!row) value = `${sem} - T.A. ${y}`;
        }
        if (f.key === 'academicYear' && refs.__settings && !row && !value) {
          const s = refs.__settings;
          value = s.currentAcademicYear || s.academicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
        }
        if (f.type === 'multi') {
          const chosen = value && typeof value === 'object' ? value : {};
          el.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
            cb.checked = !!chosen[cb.value];
          });
          return;
        }
        if (f.type === 'file') {
          const fileInput = form.querySelector(`#mk-f-${f.key}_file`);
          const infoEl = form.querySelector(`#mk-f-${f.key}_hint_info`);
          if (infoEl) infoEl.innerHTML = '';
          if (fileInput) {
            fileInput.value = '';
            fileInput.onchange = (e) => {
              const chosen = e.target.files && e.target.files[0];
              const curInfo = form.querySelector(`#mk-f-${f.key}_hint_info`);
              if (!curInfo) return;
              if (chosen) {
                curInfo.innerHTML = `<span class="text-success"><i class="ph ph-check-circle"></i> Berkas dipilih: ${this.esc(chosen.name)}</span>`;
              } else {
                curInfo.innerHTML = '';
              }
            };
          }
          const curEl = form.querySelector(`#mk-f-${f.key}_current`);
          if (curEl) {
            if (row && row[f.key]) {
              curEl.innerHTML = `<div class="mk-file-badge"><span class="text-success"><i class="ph ph-check-circle"></i> Berkas tersimpan di server</span><button type="button" class="btn btn-xs btn-outline" data-preview-url="${this.esc(row[f.key])}" data-preview-title="${this.esc(row.title || row.docType || f.label || 'Berkas')}"><i class="ph ph-eye"></i> Lihat Berkas</button></div>`;
            } else {
              curEl.innerHTML = '';
            }
          }
        }
        if (f.type === 'money') {
          value = value === undefined || value === null || value === '' ? '' : (window.AppConfig?.formatRupiah ? window.AppConfig.formatRupiah(value) : value);
        }
        el.value = value === undefined || value === null ? '' : value;
      });
      def.fields.filter(f => f.ref && f.ref.toLowerCase().includes('student')).forEach(f => {
        const filterEl = form.querySelector(`#mk-f-${f.key}_filter_class`);
        const selectEl = form.querySelector(`#mk-f-${f.key}`);
        const rawMap = refs.__rawRefs?.[f.ref];
        const classArr = refs.__ctx?.meta?.classArr;
        if (filterEl && selectEl && rawMap && classArr) {
          const populateFiltered = (filterClassId, targetVal = '') => {
            let html = '<option value="">-- Pilih --</option>';
            if (filterClassId && filterClassId !== 'all') {
              const filtered = Object.entries(rawMap).filter(([, item]) => item && item.classId === filterClassId);
              filtered.sort((a, b) => (a[1].name || '').localeCompare(b[1].name || ''));
              html += filtered.map(([id, item]) => `<option value="${this.esc(id)}">${this.esc(item.name || id)}${item.nis ? ' (' + this.esc(item.nis) + ')' : ''}</option>`).join('');
            } else {
              const byClass = {};
              Object.entries(rawMap).forEach(([id, item]) => {
                if (!item) return;
                const cId = item.classId || 'other';
                if (!byClass[cId]) byClass[cId] = [];
                byClass[cId].push({ id, name: item.name || id, nis: item.nis });
              });
              classArr.forEach(c => {
                const list = byClass[c.id];
                if (list && list.length) {
                  list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                  html += `<optgroup label="Kelas ${this.esc(c.name)}">`;
                  html += list.map(s => `<option value="${this.esc(s.id)}">${this.esc(s.name)}${s.nis ? ' (' + this.esc(s.nis) + ')' : ''}</option>`).join('');
                  html += '</optgroup>';
                }
              });
              if (byClass['other'] && byClass['other'].length) {
                byClass['other'].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                html += '<optgroup label="Lainnya / Tanpa Kelas">';
                html += byClass['other'].map(s => `<option value="${this.esc(s.id)}">${this.esc(s.name)}${s.nis ? ' (' + this.esc(s.nis) + ')' : ''}</option>`).join('');
                html += '</optgroup>';
              }
            }
            selectEl.innerHTML = html;
            if (targetVal) selectEl.value = targetVal;
          };
          filterEl.onchange = () => {
            populateFiltered(filterEl.value);
          };
          const currentVal = row ? row[f.key] : '';
          const currentStudent = currentVal ? rawMap[currentVal] : null;
          const initialClass = (currentStudent && currentStudent.classId) ? currentStudent.classId : 'all';
          filterEl.value = initialClass;
          populateFiltered(initialClass, currentVal);
        }
      });
      if (window.AppConfig?.initRupiahInputs) window.AppConfig.initRupiahInputs(form);
      const isApprover = this.isApprover(def);
      if (isOrtu || (!isApprover && def.approverRoles)) {
        const sf = form.querySelector(`#mk-f-${def.statusField || 'status'}`);
        if (sf) {
          sf.value = row ? (row[def.statusField || 'status'] || 'Diajukan') : 'Diajukan';
          sf.disabled = true;
        }
      } else {
        const sf = form.querySelector(`#mk-f-${def.statusField || 'status'}`);
        if (sf) sf.disabled = false;
      }
      const isSchedule = def.node === 'curriculum/schedules';
      const tf = form.querySelector('#mk-f-teacherId');
      if (tf) {
        if (!isApprover && !isSchedule && def.approverRoles) {
          tf.value = row ? (row.teacherId || uid) : uid;
          tf.disabled = true;
        } else {
          tf.disabled = false;
        }
      }
      const ef = form.querySelector('#mk-f-employeeId');
      if (ef) {
        if (!isApprover && def.approverRoles) {
          ef.value = row ? (row.employeeId || uid) : uid;
          ef.disabled = true;
        } else {
          ef.disabled = false;
        }
      }
      const pf = form.querySelector('#mk-f-points');
      if (pf) {
        pf.disabled = Boolean(!isApprover && def.approverRoles);
      }
      const cf = form.querySelector('#mk-f-classId');
      const sfSub = form.querySelector('#mk-f-subjectId');
      if (isSchedule && cf && sfSub) {
        const updateScheduleDependencies = () => {
          const selectedClassId = cf.value;
          const classes = refs.__ctx?.meta?.classes || {};
          const allSubjects = refs.__ctx?.meta?.allSubjects || refs.subject || {};
          const targetClass = classes[selectedClassId];
          const classSubjectMap = targetClass?.subjectTeachers || {};
          const curSubVal = sfSub.value;
          let entries = Object.entries(allSubjects);
          if (selectedClassId && Object.keys(classSubjectMap).length > 0) {
            entries.sort((a, b) => {
              const aHas = classSubjectMap[a[0]] ? 1 : 0;
              const bHas = classSubjectMap[b[0]] ? 1 : 0;
              if (aHas !== bHas) return bHas - aHas;
              return String(a[1].name || a[1]).localeCompare(String(b[1].name || b[1]));
            });
          } else {
            entries.sort((a, b) => String(a[1].name || a[1]).localeCompare(String(b[1].name || b[1])));
          }
          sfSub.innerHTML = '<option value="">-- Pilih --</option>' + entries.map(([id, s]) => {
            const isClassSub = classSubjectMap[id] ? ' ✓ (Mapel Kelas)' : '';
            return `<option value="${this.esc(id)}">${this.esc(s.name || s)}${isClassSub}</option>`;
          }).join('');
          if (curSubVal && entries.some(([id]) => id === curSubVal)) {
            sfSub.value = curSubVal;
          }
          if (tf && selectedClassId && sfSub.value && classSubjectMap[sfSub.value]) {
            tf.value = classSubjectMap[sfSub.value];
          }
        };
        cf.onchange = () => {
          updateScheduleDependencies();
        };
        sfSub.onchange = () => {
          const selectedClassId = cf.value;
          const classes = refs.__ctx?.meta?.classes || {};
          const targetClass = classes[selectedClassId];
          const assignedTeacher = targetClass?.subjectTeachers?.[sfSub.value];
          if (tf && assignedTeacher) {
            tf.value = assignedTeacher;
          }
        };
        updateScheduleDependencies();
      } else if (sfSub) {
        const activeTeacherId = tf ? tf.value : (row ? (row.teacherId || uid) : uid);
        const updateSubjectOptions = (tId) => {
          const allSubjects = refs.__ctx?.meta?.allSubjects || refs.subject || {};
          const classes = refs.__ctx?.meta?.classes || {};
          let allowedIds = null;
          if (tId && !isApprover && def.approverRoles) {
            const taught = new Set();
            Object.values(classes).forEach((cls) => {
              if (cls && cls.subjectTeachers) {
                Object.entries(cls.subjectTeachers).forEach(([subId, tUid]) => {
                  if (tUid === tId) taught.add(subId);
                });
              }
            });
            if (taught.size > 0) allowedIds = taught;
          }
          const entries = Object.entries(allSubjects).filter(([id]) => !allowedIds || allowedIds.has(id));
          entries.sort((a, b) => String(a[1].name || a[1]).localeCompare(String(b[1].name || b[1])));
          const curVal = row ? (row.subjectId || '') : sfSub.value;
          sfSub.innerHTML = '<option value="">-- Pilih --</option>' + entries.map(([id, s]) => `<option value="${this.esc(id)}">${this.esc(s.name || s)}</option>`).join('');
          if (curVal && entries.some(([id]) => id === curVal)) sfSub.value = curVal;
        };
        updateSubjectOptions(activeTeacherId);
        if (tf && isApprover) {
          tf.onchange = () => updateSubjectOptions(tf.value);
        }
      }
      const rf = form.querySelector('#mk-f-reviewerFeedback');
      if (rf) {
        rf.disabled = !isApprover;
        rf.readOnly = !isApprover;
        rf.placeholder = isApprover ? 'Catatan telaah atau instruksi revisi dari kurikulum...' : '(Hanya dapat diisi oleh peninjau Kurikulum)';
      }
      const gtkField = form.querySelector('#mk-f-gtkId');
      if (gtkField) {
        if (!isApprover) {
          gtkField.value = row ? (row.gtkId || uid) : uid;
          gtkField.disabled = true;
        } else {
          if (!row && def.node === 'personnel/official_travel' && Array.from(gtkField.options).some(o => o.value === uid)) {
            gtkField.value = uid;
          }
          gtkField.disabled = false;
        }
      }
      const vakasiField = form.querySelector('#mk-f-vakasi');
      if (vakasiField) {
        vakasiField.disabled = !isApprover;
        vakasiField.readOnly = !isApprover;
      }
      const humasFeedback = form.querySelector('#mk-f-humasFeedback');
      if (humasFeedback) {
        humasFeedback.disabled = !isApprover;
        humasFeedback.readOnly = !isApprover;
        humasFeedback.placeholder = isApprover ? 'Catatan telaah atau instruksi verifikasi Humas...' : '(Hanya dapat diisi oleh peninjau Humas)';
      }
      const finTypeField = form.querySelector('#mk-f-type');
      const finCatField = form.querySelector('#mk-f-category');
      const finRkasGroup = form.querySelector('#mk-f-rkasId')?.closest('.mk-fgroup');
      if (finTypeField && finCatField && window.AppConfig?.getFinanceCategories) {
        const updateFinCategories = (selectedType) => {
          const list = window.AppConfig.getFinanceCategories(selectedType);
          const curVal = row ? (row.category || '') : finCatField.value;
          finCatField.innerHTML = '<option value="">-- Pilih Kategori --</option>' + list.map((c) => `<option value="${this.esc(c)}">${this.esc(c)}</option>`).join('');
          if (curVal && list.includes(curVal)) finCatField.value = curVal;
          if (finRkasGroup) {
            finRkasGroup.style.display = String(selectedType).toLowerCase() === 'expense' ? '' : 'none';
          }
        };
        const initType = row ? (row.type || 'income') : (finTypeField.value || 'income');
        finTypeField.value = initType;
        updateFinCategories(initType);
        finTypeField.onchange = () => updateFinCategories(finTypeField.value);
      }
      const existingTerms = form.querySelector('#mk-leave-terms');
      if (existingTerms && def.node !== 'personnel/leaves') existingTerms.remove();
      if (def.node === 'personnel/leaves') {
        const formGrid = form.querySelector('.mk-form-grid');
        if (formGrid) formGrid.scrollTop = 0;
        let termsEl = form.querySelector('#mk-leave-terms');
        if (!termsEl) {
          termsEl = document.createElement('div');
          termsEl.id = 'mk-leave-terms';
          termsEl.className = 'feature-guide-card mk-leave-terms-card';
          termsEl.innerHTML = `
            <div class="feature-guide-header" id="btn-toggle-leave-terms">
              <div class="feature-guide-title">
                <i class="ph ph-info"></i>
                <span>Ketentuan Izin &amp; Hak Cuti GTK</span>
              </div>
              <button type="button" class="btn-toggle-guide" title="Sembunyikan / Tampilkan ketentuan">
                <span id="text-toggle-leave-terms">Tutup</span>
                <i class="ph ph-caret-up" id="icon-toggle-leave-terms"></i>
              </button>
            </div>
            <div class="feature-guide-body" id="body-leave-terms">
              <div class="mk-leave-terms-grid">
                <div class="mk-leave-term-item">• <strong>Izin Pribadi:</strong> Maks 2 hari/bulan. Ke-3 s.d. 5 sanksi Teguran Lisan, &gt;5 hari Peringatan Tertulis.</div>
                <div class="mk-leave-term-item">• <strong>Udzur Medis / Sakit:</strong> Wajib melampirkan Surat Keterangan Dokter resmi.</div>
                <div class="mk-leave-term-item">• <strong>Meninggalkan Sekolah:</strong> Izin di bawah 10.00 &amp; tidak kembali dihitung Alpa. Wajib pelimpahan tugas KBM.</div>
                <div class="mk-leave-term-item">• <strong>Persetujuan:</strong> Seluruh perizinan diverifikasi dan disetujui terpusat oleh Personalia.</div>
              </div>
            </div>`;
          if (formGrid) {
            form.insertBefore(termsEl, formGrid);
          } else {
            form.insertBefore(termsEl, form.firstChild);
          }
        } else if (formGrid && termsEl.parentNode !== form) {
          form.insertBefore(termsEl, formGrid);
        }
        const toggleBtn = termsEl.querySelector('#btn-toggle-leave-terms');
        const bodyEl = termsEl.querySelector('#body-leave-terms');
        const textEl = termsEl.querySelector('#text-toggle-leave-terms');
        const iconEl = termsEl.querySelector('#icon-toggle-leave-terms');
        let isManuallyToggled = false;
        if (activeTermsTimer) {
          clearTimeout(activeTermsTimer);
          activeTermsTimer = null;
        }
        if (termsCleanup) {
          termsCleanup();
          termsCleanup = null;
        }
        const closeTerms = () => {
          termsEl.classList.add('collapsed');
          if (bodyEl) bodyEl.classList.add('collapsed');
          if (textEl) textEl.textContent = 'Buka';
          if (iconEl) iconEl.className = 'ph ph-caret-down';
        };
        const openTerms = () => {
          termsEl.classList.remove('collapsed');
          if (bodyEl) bodyEl.classList.remove('collapsed');
          if (textEl) textEl.textContent = 'Tutup';
          if (iconEl) iconEl.className = 'ph ph-caret-up';
        };
        openTerms();
        if (toggleBtn) {
          toggleBtn.onclick = (e) => {
            e.preventDefault();
            isManuallyToggled = true;
            if (activeTermsTimer) {
              clearTimeout(activeTermsTimer);
              activeTermsTimer = null;
            }
            if (termsEl.classList.contains('collapsed')) {
              openTerms();
            } else {
              closeTerms();
            }
          };
        }
        activeTermsTimer = setTimeout(() => {
          if (!isManuallyToggled) closeTerms();
        }, 4500);
        termsEl.onmouseenter = () => {
          if (activeTermsTimer) {
            clearTimeout(activeTermsTimer);
            activeTermsTimer = null;
          }
        };
        const onPointerDown = (e) => {
          if (!termsEl.contains(e.target)) {
            if (!termsEl.classList.contains('collapsed')) closeTerms();
            if (activeTermsTimer) {
              clearTimeout(activeTermsTimer);
              activeTermsTimer = null;
            }
          }
        };
        const onModalScroll = () => {
          if (formGrid && formGrid.scrollTop > 30 && !isManuallyToggled) {
            if (!termsEl.classList.contains('collapsed')) closeTerms();
            if (activeTermsTimer) {
              clearTimeout(activeTermsTimer);
              activeTermsTimer = null;
            }
          }
        };
        document.addEventListener('pointerdown', onPointerDown, { passive: true });
        if (formGrid) formGrid.addEventListener('scroll', onModalScroll, { passive: true });
        termsCleanup = () => {
          document.removeEventListener('pointerdown', onPointerDown);
          if (formGrid) formGrid.removeEventListener('scroll', onModalScroll);
        };
        const isApproverUser = this.isApprover(def);
        const gtkEl = form.querySelector('#mk-f-gtkId');
        const statusEl = form.querySelector('#mk-f-status');
        const feedbackEl = form.querySelector('#mk-f-reviewerFeedback');
        if (!isApproverUser) {
          if (gtkEl) {
            const cleanUser = (Auth.userData?.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            const myEmp = Object.entries(refs.__rawRefs?.employee || {}).find(([k, v]) => k === uid || v.userId === uid || (v.name && cleanUser && v.name.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanUser));
            if (myEmp) gtkEl.value = myEmp[0];
            gtkEl.disabled = true;
          }
          if (statusEl) {
            statusEl.value = row ? (row.status || 'Diajukan') : 'Diajukan';
            statusEl.disabled = true;
          }
          if (feedbackEl) {
            feedbackEl.disabled = true;
            feedbackEl.readOnly = true;
            feedbackEl.placeholder = '(Hanya dapat diisi oleh peninjau/koordinator)';
          }
        }
        const startEl = form.querySelector('#mk-f-startDate');
        const endEl = form.querySelector('#mk-f-endDate');
        const totalEl = form.querySelector('#mk-f-totalDays');
        const typeEl = form.querySelector('#mk-f-type');
        if (startEl && endEl && totalEl) {
          const calcDays = () => {
            if (startEl.value && endEl.value) {
              const d1 = new Date(startEl.value);
              const d2 = new Date(endEl.value);
              const diff = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1);
              totalEl.value = isNaN(diff) ? 1 : diff;
            }
          };
          startEl.onchange = calcDays;
          endEl.onchange = calcDays;
          if (typeEl) {
            typeEl.onchange = () => {
              const v = typeEl.value;
              let days = 1;
              if (v.includes('3 Bulan')) days = 90;
              else if (v.includes('50 Hari')) days = 50;
              else if (v.includes('12 Hari')) days = 12;
              else if (v.includes('6 Hari')) days = 6;
              else if (v.includes('5 Hari')) days = 5;
              else if (v.includes('3 Hari')) days = 3;
              else if (v.includes('2 Hari')) days = 2;
              totalEl.value = days;
              if (startEl.value) {
                const d = new Date(startEl.value);
                d.setDate(d.getDate() + days - 1);
                endEl.value = d.toISOString().slice(0, 10);
              }
            };
          }
        }
      }
      if (def.node === 'personnel/directory') {
        const cfg = refs.__ctx?.meta?.payrollConfig || {};
        const gradeSel = form.querySelector('#mk-f-gradePresetId');
        const golInp = form.querySelector('#mk-f-golongan');
        const structSel = form.querySelector('#mk-f-structuralPresetId');
        const amanahInp = form.querySelector('#mk-f-structuralAmanah');
        const maxLoadInp = form.querySelector('#mk-f-maxTeachingLoad');
        if (gradeSel && golInp) {
          gradeSel.onchange = () => {
            const chosen = (cfg.gradePresets || []).find((g) => g.id === gradeSel.value);
            if (!chosen) return;
            golInp.value = chosen.grade || '';
            if (maxLoadInp && (!maxLoadInp.value || Number(maxLoadInp.value) === 0) && Number(chosen.defaultMaxLoad || 0) > 0) {
              maxLoadInp.value = chosen.defaultMaxLoad;
            }
          };
        }
        if (structSel) {
          structSel.onchange = () => {
            const chosen = (cfg.structuralPresets || []).find((s) => s.id === structSel.value);
            if (!chosen) return;
            if (amanahInp && !amanahInp.value.trim()) amanahInp.value = chosen.label || '';
            if (maxLoadInp && Number(chosen.defaultMaxLoad || 0) > 0) {
              maxLoadInp.value = chosen.defaultMaxLoad;
            }
          };
        }
      }
      App.openModal(modalId);
    };
    let activeTermsTimer = null;
    let termsCleanup = null;
    const closeForm = () => {
      if (activeTermsTimer) {
        clearTimeout(activeTermsTimer);
        activeTermsTimer = null;
      }
      if (termsCleanup) {
        termsCleanup();
        termsCleanup = null;
      }
      App.closeModal(modalId);
    };
    const addBtn = container.querySelector('#mk-add');
    if (addBtn) addBtn.addEventListener('click', () => openForm(null));
    container.querySelector('#mk-close').addEventListener('click', closeForm);
    container.querySelector('#mk-cancel').addEventListener('click', closeForm);
    body.addEventListener('click', async (e) => {
      const spmbActivateBtn = e.target.closest('[data-spmb-activate]');
      if (spmbActivateBtn) {
        const spmbId = spmbActivateBtn.dataset.spmbActivate;
        const targetRow = state.rows.find((r) => r.id === spmbId);
        if (!targetRow) return;
        const classes = await DB.getClasses();
        const classList = DB.toArray(classes).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'id', { numeric: true }));
        if (!classList.length) {
          alert('Belum ada data rombel/kelas di master data.');
          return;
        }
        let spmbModal = document.getElementById('mk-spmb-activate-modal');
        if (!spmbModal) {
          spmbModal = document.createElement('div');
          spmbModal.id = 'mk-spmb-activate-modal';
          spmbModal.className = 'modal-overlay';
          spmbModal.innerHTML = `
            <div class="modal">
              <div class="modal-header">
                <h3 class="modal-title"><i class="ph ph-user-check"></i> Aktivasi Siswa Baru ke Rombel</h3>
                <button type="button" class="btn-icon" id="mk-spmb-close"><i class="ph ph-x"></i></button>
              </div>
              <form id="mk-spmb-form">
                <div class="modal-body">
                  <p class="text-muted" id="mk-spmb-info"></p>
                  <div class="form-group">
                    <label for="mk-spmb-nis">NIS Siswa (4 Digit)</label>
                    <input type="text" id="mk-spmb-nis" required>
                  </div>
                  <div class="form-group">
                    <label for="mk-spmb-class">Pilih Kelas / Rombel Tujuan</label>
                    <select id="mk-spmb-class" required></select>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-outline" id="mk-spmb-cancel">Batal</button>
                  <button type="submit" class="btn btn-primary" id="mk-spmb-submit"><i class="ph ph-check"></i> Aktifkan &amp; Sinkronkan SSOT</button>
                </div>
              </form>
            </div>`;
          document.body.appendChild(spmbModal);
          const closeSpmbModal = () => spmbModal.classList.remove('active');
          spmbModal.querySelector('#mk-spmb-close').onclick = closeSpmbModal;
          spmbModal.querySelector('#mk-spmb-cancel').onclick = closeSpmbModal;
        }
        const stuName = targetRow.nama_lengkap || targetRow.nama_siswa || 'Calon Siswa';
        spmbModal.querySelector('#mk-spmb-info').textContent = `Calon Siswa: ${stuName} (${targetRow.registrationTrack || 'Reguler'})`;
        spmbModal.querySelector('#mk-spmb-nis').value = targetRow.nis || await DB.getNextNis();
        const clsSel = spmbModal.querySelector('#mk-spmb-class');
        clsSel.innerHTML = '<option value="">— Pilih Kelas / Rombel —</option>' + classList.map((c) => `<option value="${this.esc(c.id)}">${this.esc(c.name)}</option>`).join('');
        const formSpmb = spmbModal.querySelector('#mk-spmb-form');
        formSpmb.onsubmit = async (ev) => {
          ev.preventDefault();
          const submitBtn = spmbModal.querySelector('#mk-spmb-submit');
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Mengaktifkan...';
          try {
            const res = await DB.promoteSpmbToStudent(spmbId, {
              classId: clsSel.value,
              nis: spmbModal.querySelector('#mk-spmb-nis').value.trim()
            });
            spmbModal.classList.remove('active');
            alert(`Berhasil! ${stuName} aktif di sistem (ID: ${res.studentId}) dan tersinkron ke kelas & perpustakaan.`);
            state.rows = await loadRows();
            paint();
          } catch (err) {
            alert('Gagal mengaktifkan siswa: ' + (err.message || err));
          } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="ph ph-check"></i> Aktifkan &amp; Sinkronkan SSOT';
          }
        };
        spmbModal.classList.add('active');
        return;
      }
      const approveGtkBtn = e.target.closest('[data-gtk-leave-approve]');
      if (approveGtkBtn) {
        const id = approveGtkBtn.dataset.gtkLeaveApprove;
        const target = state.rows.find((r) => r.id === id);
        if (target && !this.canApproveLeave(target, def)) {
          alert('Anda tidak memiliki wewenang untuk menyetujui permohonan izin ini.');
          return;
        }
        if (target && target.isExceedingLimit) {
          const ok = confirm(`Perhatian Kuota Izin:\nPemohon telah mengajukan izin pribadi ke-${target.personalLeaveMonthCount || 3} pada bulan ini (melebihi batas kuota 2x).\n\nKategori Sanksi: ${target.sanctionWarning || 'Teguran Lisan'}.\n\nTetap setujui permohonan ini dengan catatan pembinaan?`);
          if (!ok) return;
        }
        approveGtkBtn.disabled = true;
        try {
          const approverTitle = 'Personalia';
          await DB.reviewGtkLeave(id, 'Disetujui', {
            reviewedBy: uid,
            reviewedByName: Auth.userData?.name || approverTitle,
            approverTitle: approverTitle
          });
          if (target) {
            target.status = 'Disetujui';
            target.reviewedByTitle = approverTitle;
          }
          paint();
        } catch (err) {
          alert('Gagal menyetujui permohonan: ' + err.message);
          approveGtkBtn.disabled = false;
        }
        return;
      }
      const rejectGtkBtn = e.target.closest('[data-gtk-leave-reject]');
      if (rejectGtkBtn) {
        const id = rejectGtkBtn.dataset.gtkLeaveReject;
        const target = state.rows.find((r) => r.id === id);
        if (target && !this.canApproveLeave(target, def)) {
          alert('Anda tidak memiliki wewenang untuk menolak permohonan izin ini.');
          return;
        }
        const reason = prompt('Masukkan catatan/alasan penolakan:');
        if (!reason) return;
        rejectGtkBtn.disabled = true;
        try {
          const approverTitle = 'Personalia';
          await DB.reviewGtkLeave(id, 'Ditolak', {
            reviewedBy: uid,
            reviewedByName: Auth.userData?.name || approverTitle,
            approverTitle: approverTitle,
            reviewNote: reason
          });
          if (target) {
            target.status = 'Ditolak';
            target.reviewerFeedback = reason;
            target.reviewedByTitle = approverTitle;
          }
          paint();
        } catch (err) {
          alert('Gagal menolak permohonan: ' + err.message);
          rejectGtkBtn.disabled = false;
        }
        return;
      }
      const approveBtn = e.target.closest('[data-leave-approve]');
      if (approveBtn) {
        const id = approveBtn.dataset.leaveApprove;
        approveBtn.disabled = true;
        try {
          await DB.reviewStudentLeave(id, 'Disetujui');
          const target = state.rows.find((r) => r.id === id);
          if (target) target.status = 'Disetujui';
          paint();
        } catch (err) {
          alert('Gagal menyetujui perizinan: ' + err.message);
          approveBtn.disabled = false;
        }
        return;
      }
      const rejectBtn = e.target.closest('[data-leave-reject]');
      if (rejectBtn) {
        const id = rejectBtn.dataset.leaveReject;
        if (!confirm('Yakin menolak perizinan siswa ini? Penolakan otomatis menandai kehadiran siswa sebagai Tidak Hadir / Alpa (A).')) return;
        rejectBtn.disabled = true;
        try {
          await DB.reviewStudentLeave(id, 'Ditolak');
          const target = state.rows.find((r) => r.id === id);
          if (target) target.status = 'Ditolak';
          paint();
        } catch (err) {
          alert('Gagal menolak perizinan: ' + err.message);
          rejectBtn.disabled = false;
        }
        return;
      }
      const editBtn = e.target.closest('[data-mk-edit]');
      const delBtn = e.target.closest('[data-mk-del]');
      if (editBtn) {
        const row = state.rows.find((r) => r.id === editBtn.dataset.mkEdit);
        if (row && row[def.statusField || 'status'] === 'Disetujui (ACC)' && !this.isApprover(def) && def.approverRoles) {
          alert('Data/berkas ini sudah disetujui (ACC). Jika ingin melakukan revisi, silakan hubungi bagian peninjau/verifikator.');
          return;
        }
        openForm(row);
        return;
      }
      if (!delBtn) return;
      const targetRow = state.rows.find((r) => r.id === delBtn.dataset.mkDel);
      if (def.node === 'personnel/leaves' && !this.canDeleteLeave(targetRow, def)) {
        alert('Pemohon tidak diizinkan menghapus data perizinan agar rekapitulasi ketetapan hak izin dan sanksi tetap terekam secara akurat. Hanya peninjau/koordinator yang dapat menghapus.');
        return;
      }
      if (targetRow && targetRow[def.statusField || 'status'] === 'Disetujui (ACC)' && !this.isApprover(def) && def.approverRoles) {
        alert('Data/berkas yang telah disetujui (ACC) tidak dapat dihapus. Silakan hubungi bagian peninjau/verifikator.');
        return;
      }
      if (!confirm('Yakin ingin menghapus data ini?')) return;
      try {
        if (def.node === 'personnel/directory' && typeof DB !== 'undefined' && DB.deleteGtkSafely) {
          await DB.deleteGtkSafely(delBtn.dataset.mkDel);
        } else {
          await db.ref(`${def.node}/${delBtn.dataset.mkDel}`).remove();
        }
        if (def.node === 'student_affairs/achievements' && targetRow && targetRow.studentId) {
          await DB.syncStudentAchievement(targetRow.studentId, delBtn.dataset.mkDel, null);
        }
        this.audit('delete', def.node, delBtn.dataset.mkDel);
        state.rows = state.rows.filter((r) => r.id !== delBtn.dataset.mkDel);
        paint();
      } catch (error) {
        console.error(error);
        alert('Gagal menghapus. Pastikan Anda memiliki akses untuk unit ini.');
      }
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('#mk-save');
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
      const payload = {};
      try {
        for (const f of def.fields) {
          if (f.readonly) continue;
          if (f.type === 'file') {
            const fileEl = form.querySelector(`#mk-f-${f.key}_file`);
            const hiddenEl = form.querySelector(`#mk-f-${f.key}`);
            let value = hiddenEl.value.trim();
            if (fileEl && fileEl.files && fileEl.files[0]) {
              btn.textContent = 'Memeriksa berkas...';
              const up = await DriveBridge.uploadFile(fileEl.files[0], {
                folderKey: f.folderKey || 'uploads',
                onProgress: (msg) => { btn.textContent = msg; }
              });
              value = up.fileUrl;
              hiddenEl.value = value;
            }
            if (f.required && !value) {
              alert(`${f.label} wajib diunggah.`);
              throw new Error('Validation failed');
            }
            payload[f.key] = value;
            continue;
          }
          const el = form.querySelector(`#mk-f-${f.key}`);
          if (f.type === 'multi') {
            const chosen = {};
            el.querySelectorAll('input[type="checkbox"]:checked').forEach((cb) => {
              chosen[cb.value] = true;
            });
            if (f.required && !Object.keys(chosen).length) {
              alert(`${f.label} wajib diisi.`);
              throw new Error('Validation failed');
            }
            payload[f.key] = chosen;
            continue;
          }
          let value = el.value.trim();
          if (f.required && !value) {
            alert(`${f.label} wajib diisi.`);
            el.focus();
            throw new Error('Validation failed');
          }
          if (f.type === 'money') {
            value = window.AppConfig?.parseRupiah ? window.AppConfig.parseRupiah(value) : (value === '' ? 0 : Number(String(value).replace(/[^0-9]/g, '')));
          } else if (f.type === 'number') {
            value = value === '' ? 0 : Number(value);
          }
          payload[f.key] = value;
          if (f.ref) payload[`${f.key}Name`] = value ? ((refs[f.ref] || {})[value] || '') : '';
        }
        const isApprover = this.isApprover(def);
        const currentRow = state.editing ? state.rows.find((r) => r.id === state.editing) : null;
        if (isOrtu || (!isApprover && def.approverRoles)) {
          if (def.statusField) payload[def.statusField] = 'Diajukan';
        }
        if (!isApprover && def.fields.some((f) => f.key === 'teacherId')) {
          payload.teacherId = currentRow ? (currentRow.teacherId || uid) : uid;
          const tField = def.fields.find((f) => f.key === 'teacherId');
          const tRefMap = refs[tField?.ref || 'teacher'] || refs.teacher;
          if (tRefMap && tRefMap[payload.teacherId]) {
            payload.teacherIdName = tRefMap[payload.teacherId];
          }
        }
        if (!isApprover && def.fields.some((f) => f.key === 'points') && def.approverRoles) {
          payload.points = currentRow ? (currentRow.points || 0) : 0;
        }
        if (!isApprover && def.fields.some((f) => f.key === 'reviewerFeedback')) {
          payload.reviewerFeedback = currentRow ? (currentRow.reviewerFeedback || '') : '';
        }
        if (!isApprover && def.fields.some((f) => f.key === 'employeeId')) {
          payload.employeeId = currentRow ? (currentRow.employeeId || uid) : uid;
          if (refs.employee && refs.employee[payload.employeeId]) {
            payload.employeeIdName = refs.employee[payload.employeeId];
          }
        }
        if (!isApprover && def.fields.some((f) => f.key === 'gtkId')) {
          payload.gtkId = currentRow ? (currentRow.gtkId || uid) : uid;
          const gField = def.fields.find((f) => f.key === 'gtkId');
          const gRefMap = refs[gField?.ref || 'gtk'] || refs.gtk || refs.employee || refs.teacher;
          if (gRefMap && gRefMap[payload.gtkId]) {
            payload.gtkIdName = gRefMap[payload.gtkId];
          }
        }
        if (!isApprover && def.fields.some((f) => f.key === 'vakasi')) {
          payload.vakasi = currentRow ? (currentRow.vakasi || 0) : 0;
        }
        if (!isApprover && def.fields.some((f) => f.key === 'humasFeedback')) {
          payload.humasFeedback = currentRow ? (currentRow.humasFeedback || '') : '';
        }
        (def.fields || []).forEach((f) => {
          if (f.ref && payload[f.key]) {
            const nameKey = `${f.key}Name`;
            if (!payload[nameKey]) {
              const refMap = refs[f.ref] || (f.ref === 'subject' ? refs.__ctx?.meta?.allSubjects : null);
              if (refMap && refMap[payload[f.key]]) {
                const item = refMap[payload[f.key]];
                payload[nameKey] = typeof item === 'object' ? (item.name || item.displayName || payload[f.key]) : item;
              }
            }
          }
        });
        if (def.node === 'personnel/leaves') {
          const typeStr = String(payload.type || '');
          const isSick = typeStr.toLowerCase().includes('sakit') || typeStr.toLowerCase().includes('medis');
          const isOfficialDutyHajj = typeStr.toLowerCase().includes('petugas');
          if ((isSick || isOfficialDutyHajj) && !payload.proof && !currentRow?.proof) {
            alert('Sesuai ketentuan, permohonan ' + (isSick ? 'Sakit / Udzur Medis wajib melampirkan Surat Keterangan Dokter (Foto/PDF).' : 'Petugas Haji wajib melampirkan Surat Tugas Resmi.'));
            throw new Error('Validation failed');
          }
          const leavePolicyTypes = AppConfig.GTK_LEAVE_POLICY?.TYPES || [];
          const matchedPolicy = leavePolicyTypes.find((t) => t.label === payload.type || t.key === payload.type);
          if (matchedPolicy && matchedPolicy.maxDays && Number(payload.totalDays || 1) > matchedPolicy.maxDays) {
            alert(`Jumlah hari yang diajukan (${payload.totalDays} hari) melebihi batas maksimal hak cuti resmi (${matchedPolicy.maxDays} hari) untuk jenis cuti ini.`);
            throw new Error('Validation failed');
          }
          const emp = refs.__rawRefs?.employee?.[payload.gtkId];
          const activeUser = Auth.userData || Auth.currentUser;
          const isApplicantUmmi = activeUser
            ? AppConfig.isPureGuruUmmi(activeUser)
            : Boolean(emp && (emp.role === 'guru_ummi' || emp.role === AppConfig.ROLES.GURU_UMMI));
          payload.isUmmi = isApplicantUmmi;
          payload.unit = isApplicantUmmi ? 'ummi' : 'gtk_umum';
          payload.verifikatorUnit = 'WAKA_HUMAS_PERSONALIA';
          payload.verifikatorLabel = 'Personalia';
          if (typeStr.includes('Kepentingan Pribadi')) {
            const reqMonth = payload.startDate ? payload.startDate.slice(0, 7) : '';
            const existingPersonal = state.rows.filter((r) => 
              r.id !== state.editing && 
              r.gtkId === payload.gtkId && 
              String(r.type || '').includes('Kepentingan Pribadi') &&
              String(r.startDate || '').startsWith(reqMonth) &&
              r.status !== 'Ditolak'
            );
            const countThisMonth = existingPersonal.length + 1;
            payload.personalLeaveMonthCount = countThisMonth;
            if (countThisMonth > 2) {
              payload.isExceedingLimit = true;
              const sanctionLevel = countThisMonth <= 5 ? 'Teguran Lisan' : 'Peringatan Tertulis';
              payload.sanctionWarning = `Izin pribadi ke-${countThisMonth} bulan ini. Batas maksimal 2 hari. Sanksi: ${sanctionLevel}.`;
              const proceed = confirm(`Peringatan Batasan Izin GTK:\n\nPengajuan ini adalah izin kepentingan pribadi ke-${countThisMonth} pada bulan ini.\nKetentuan: Batas maksimal izin pribadi adalah 2 hari per bulan.\nPengajuan ke-3 s.d. 5 dikenakan sanksi ${sanctionLevel}.\n\nApakah Anda tetap ingin mengajukan izin ini untuk diverifikasi oleh ${payload.verifikatorLabel}?`);
              if (!proceed) throw new Error('Validation failed');
            }
          }
          if ((AppConfig.isTeacher(Auth.currentRole, AppConfig.getRoleAssignments(Auth.userData || {})) || isApplicantUmmi) && !payload.teachingDuty && Number(payload.totalDays || 1) >= 1) {
            alert('Guru yang mengajukan izin wajib mengisi rincian pelimpahan tugas KBM siswa kepada guru pengganti/piket.');
            throw new Error('Validation failed');
          }
        }
        const ctx = refs.__ctx;
        const derived = def.derive ? def.derive(payload, ctx) : {};
        const stamp = firebase.database.ServerValue.TIMESTAMP;
        let recordId = state.editing;
        if (def.node === 'personnel/directory' && typeof DB !== 'undefined' && DB.saveGtkProfile) {
          const gtkRes = await DB.saveGtkProfile(state.editing || null, { ...payload, ...derived }, { createAuth: !state.editing });
          recordId = gtkRes?.empId || state.editing;
        } else if (state.editing) {
          await db.ref(`${def.node}/${state.editing}`).update({ ...payload, ...derived, updatedAt: stamp, updatedBy: uid });
        } else {
          const ref = db.ref(def.node).push();
          recordId = ref.key;
          if (def.node === 'student_affairs/achievements' && !payload.certificateNo && !derived.certificateNo) {
            const yr = payload.year || (payload.date ? payload.date.slice(0, 4) : new Date().getFullYear());
            derived.certificateNo = `0${String(recordId || '').slice(-4).toUpperCase()}/SERT-PRESTASI/SDM1/${yr}`;
          }
          await ref.set({ ...payload, ...derived, createdAt: stamp, createdBy: uid, createdByName: (Auth.userData && Auth.userData.name) || '' });
        }
        if (def.node === 'student_affairs/achievements' && payload.studentId) {
          await DB.syncStudentAchievement(payload.studentId, recordId, { ...payload, ...derived, id: recordId, updatedAt: stamp });
        }
        if (def.node === 'student_affairs/leaves') {
          await DB.syncLeaveToAttendance({ ...payload, ...derived, id: recordId });
        }
        if (def.node === 'personnel/leaves' && payload.status === 'Disetujui') {
          const approverTitle = 'Personalia';
          await DB.reviewGtkLeave(recordId, 'Disetujui', {
            reviewedBy: uid,
            reviewedByName: (Auth.userData && Auth.userData.name) || approverTitle,
            approverTitle: approverTitle,
            reviewNote: payload.reviewerFeedback || ''
          });
        }
        if (def.node === 'personnel/official_travel' && payload.status === 'Disetujui' && DB.syncOfficialTravelToAttendance) {
          await DB.syncOfficialTravelToAttendance({ ...payload, ...derived, id: recordId });
        }
        if (def.after && def.node !== 'personnel/directory') await def.after({ ...payload, ...derived }, ctx, recordId);
        this.audit(state.editing ? 'update' : 'create', def.node, recordId);
        if (typeof NotificationService !== 'undefined') {
          NotificationService.notifyModuleChange({
            node: def.node,
            noun: def.noun,
            payload,
            isEditing: state.editing,
            uid,
            uploaderName: (Auth.userData && Auth.userData.name) || (Auth.currentUser && Auth.currentUser.displayName) || 'GTK',
            isApprover
          });
          NotificationService.updateActionBadges();
        }
        closeForm();
        state.rows = await loadRows();
        paint();
      } catch (error) {
        if (error.message !== 'Validation failed') {
          console.error(error);
          alert('Gagal menyimpan atau mengunggah file. Pastikan Anda memiliki akses untuk unit ini.');
        }
      } finally {
        const btn = form.querySelector('#mk-save');
        btn.disabled = false;
        btn.textContent = 'Simpan';
      }
    });
  },
  audit(action, node, recordId) {
    if (!isDBReady()) return;
    const user = Auth.currentUser;
    if (!user) return;
    db.ref('audit_logs').push({
      uid: user.uid,
      name: (Auth.userData && Auth.userData.name) || '',
      role: Auth.currentRole || '',
      action,
      node,
      recordId: recordId || '',
      createdAt: firebase.database.ServerValue.TIMESTAMP
    }).catch((error) => console.error(error));
  },
  fieldHtml(field, refs) {
    const id = `mk-f-${field.key}`;
    const req = field.required ? ' required' : '';
    const dis = field.readonly ? ' disabled' : '';
    let control;
    if (field.type === 'multi') {
      const options = Object.entries(refs[field.ref] || {}).sort((a, b) => String(a[1]).localeCompare(String(b[1])));
      control = `<div id="${id}" class="checkbox-grid mk-multi">${options.map(([k, label]) => `<label class="checkbox-card"><input type="checkbox" value="${this.esc(k)}"><span>${this.esc(label)}</span></label>`).join('') || '<p class="text-muted">Belum ada pilihan tersedia.</p>'}</div>`;
    } else if (field.ref) {
      const isStudentRef = field.ref.toLowerCase().includes('student');
      const rawMap = refs.__rawRefs?.[field.ref];
      const classArr = refs.__ctx?.meta?.classArr;
      if (isStudentRef && rawMap && classArr) {
        const byClass = {};
        Object.entries(rawMap).forEach(([id, item]) => {
          if (!item) return;
          const cId = item.classId || 'other';
          if (!byClass[cId]) byClass[cId] = [];
          byClass[cId].push({ id, name: item.name || refs[field.ref]?.[id] || id, nis: item.nis });
        });
        let optGroupsHtml = '<option value="">-- Pilih --</option>';
        classArr.forEach(c => {
          const list = byClass[c.id];
          if (list && list.length) {
            list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
            optGroupsHtml += `<optgroup label="Kelas ${this.esc(c.name)}">`;
            optGroupsHtml += list.map(s => `<option value="${this.esc(s.id)}">${this.esc(s.name)}${s.nis ? ' (' + this.esc(s.nis) + ')' : ''}</option>`).join('');
            optGroupsHtml += '</optgroup>';
          }
        });
        if (byClass['other'] && byClass['other'].length) {
          byClass['other'].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
          optGroupsHtml += '<optgroup label="Lainnya / Tanpa Kelas">';
          optGroupsHtml += byClass['other'].map(s => `<option value="${this.esc(s.id)}">${this.esc(s.name)}${s.nis ? ' (' + this.esc(s.nis) + ')' : ''}</option>`).join('');
          optGroupsHtml += '</optgroup>';
        }
        control = `
          <div class="mk-student-picker">
            <select id="${id}_filter_class" class="form-select mk-filter-class-sub" style="margin-bottom:6px">
              <option value="all">Semua Kelas</option>
              ${classArr.map(c => `<option value="${this.esc(c.id)}">Filter: Kelas ${this.esc(c.name)}</option>`).join('')}
            </select>
            <select id="${id}"${req}${dis}>${optGroupsHtml}</select>
          </div>
        `;
      } else {
        const options = Object.entries(refs[field.ref] || {}).sort((a, b) => String(a[1]).localeCompare(String(b[1])));
        control = `<select id="${id}"${req}${dis}><option value="">-- Pilih --</option>${options.map(([k, label]) => `<option value="${this.esc(k)}">${this.esc(label)}</option>`).join('')}</select>`;
      }
    } else if (field.type === 'select') {
      let options = this.optionList(field);
      if (field.key === 'semester' && (!options || !options.length) && refs.__settings) {
        const s = refs.__settings;
        const y = s.currentAcademicYear || s.academicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
        const sem = (s.currentSemester === '2' || s.semester === 'Genap') ? 'Semester 2 (Genap)' : 'Semester 1 (Ganjil)';
        const otherSem = sem === 'Semester 1 (Ganjil)' ? 'Semester 2 (Genap)' : 'Semester 1 (Ganjil)';
        options = [
          { value: `${sem} - T.A. ${y}`, label: `${sem} - T.A. ${y}` },
          { value: `${otherSem} - T.A. ${y}`, label: `${otherSem} - T.A. ${y}` },
          { value: `1 Tahun Penuh - T.A. ${y}`, label: `1 Tahun Penuh - T.A. ${y}` }
        ];
      }
      control = `<select id="${id}"${req}${dis}>${field.required ? '' : '<option value="">-- Pilih --</option>'}${options.map((o) => `<option value="${this.esc(o.value)}">${this.esc(o.label)}</option>`).join('')}</select>`;
    } else if (field.type === 'textarea') {
      control = `<textarea id="${id}" rows="3"${req}${dis}></textarea>`;
    } else if (field.type === 'file') {
      control = `<div class="mk-file-box"><input type="hidden" id="${id}"><input type="file" id="${id}_file" class="mk-file-input" accept="${field.accept || '*/*'}"><div class="mk-file-hint text-muted"><i class="ph ph-upload-simple"></i> Unggah berkas dari perangkat (PDF, Dokumen, atau Gambar)</div><div id="${id}_hint_info" class="mk-file-hint-info mt-5 text-sm"></div><div id="${id}_current" class="mk-file-current"></div></div>`;
    } else if (field.type === 'money') {
      control = `<div class="input-money-wrap"><span class="input-money-prefix">Rp</span><input type="text" inputmode="numeric" id="${id}" class="input-money" placeholder="0" data-type="money"${req}${dis}></div>`;
    } else {
      const type = field.type === 'number' ? 'number' : (['date', 'time'].includes(field.type) ? field.type : 'text');
      const min = type === 'number' ? ' min="0" step="any"' : '';
      control = `<input type="${type}" id="${id}"${min}${req}${dis}>`;
    }
    return `<div class="form-group${field.wide ? ' mk-wide' : ''}"><label for="${id}">${this.esc(field.label)}</label>${control}</div>`;
  },
  async renderMyClasses(container, def, title) {
    Router.setTitle(title, def.subtitle || '');
    container.innerHTML = this.renderLoading('Memuat data...');
    const uid = Auth.currentUser ? Auth.currentUser.uid : '';
    const [classes, students, progress] = await Promise.all([
      this.fetchObject(def.classNode),
      DB.getAllStudents(),
      this.fetchObject(def.progressNode)
    ]);
    const all = this.isPrivileged() || this.hasUnit(def.allUnit);
    const mine = Object.entries(classes).filter(([, cls]) => all || cls[def.ownerKey] === uid);
    const cards = mine.map(([classId, cls]) => {
      const ids = Object.keys(cls.students || {});
      const rows = ids.map((sid) => {
        const student = (students || {})[sid] || {};
        const pos = progress[sid] || {};
        return `<tr><td>${this.esc(student.name || sid)}</td><td>${this.esc(pos.level || '-')}</td><td>${this.esc(pos.page || '-')}</td><td>${this.esc(pos.status || '-')}</td><td>${this.esc(pos.date || '-')}</td></tr>`;
      }).join('') || '<tr><td colspan="5" class="text-muted">Belum ada siswa di rombel ini.</td></tr>';
      return `
        <section class="card section-block" data-class="${this.esc(classId)}">
          <div class="card-header mk-header">
            <h3 class="card-title"><i class="ph ph-chalkboard-teacher"></i> ${this.esc(cls.name)}</h3>
            <span class="badge badge-primary">${this.esc(cls.level || '-')} - ${ids.length} siswa</span>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Siswa</th><th>Jilid / Level</th><th>Halaman</th><th>Capaian</th><th>Terakhir</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </section>`;
    }).join('');
    container.innerHTML = cards || '<div class="card section-block"><div class="card-body text-muted">Belum ada rombel yang ditugaskan kepada Anda. Hubungi koordinator.</div></div>';
  },
  async renderBackup(container, def, title) {
    Router.setTitle(title, def.subtitle || '');
    const history = (await this.fetchRows('it_admin/backups', 20)).reverse();
    container.innerHTML = `
      <section class="card section-block">
        <div class="card-header mk-header"><h3 class="card-title"><i class="ph ph-cloud-arrow-down"></i> Cadangkan Data</h3></div>
        <div class="card-body">
          <p class="text-muted">Pilih koleksi data yang akan diunduh sebagai berkas cadangan. Pemulihan data dilakukan melalui pusat kontrol admin demi keamanan.</p>
          <div class="checkbox-grid mk-multi" id="bk-nodes">
            ${def.nodes.map((node) => `<label class="checkbox-card"><input type="checkbox" value="${this.esc(node)}" checked><span>${this.esc(node)}</span></label>`).join('')}
          </div>
          <div class="mk-toolbar mk-actions">
            <button type="button" class="btn btn-primary" id="bk-run"><i class="ph ph-download-simple"></i> Unduh Cadangan</button>
            <span class="text-muted" id="bk-status"></span>
          </div>
        </div>
      </section>
      <section class="card section-block">
        <div class="card-header mk-header"><h3 class="card-title"><i class="ph ph-clock-counter-clockwise"></i> Riwayat Cadangan</h3></div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Waktu</th><th>Oleh</th><th>Koleksi</th><th>Ukuran</th></tr></thead>
            <tbody>${history.map((h) => `<tr><td>${this.esc(this.fmtStamp(h.createdAt))}</td><td>${this.esc(h.createdByName || '-')}</td><td>${this.esc(Object.keys(h.nodes || {}).join(', '))}</td><td>${this.esc(Math.round((h.bytes || 0) / 1024))} KB</td></tr>`).join('') || '<tr><td colspan="4" class="text-muted">Belum ada riwayat.</td></tr>'}</tbody>
          </table>
        </div>
      </section>`;
    const status = container.querySelector('#bk-status');
    container.querySelector('#bk-run').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const chosen = Array.from(container.querySelectorAll('#bk-nodes input:checked')).map((cb) => cb.value);
      if (!chosen.length) {
        alert('Pilih minimal satu koleksi.');
        return;
      }
      btn.disabled = true;
      status.textContent = 'Mengambil data...';
      try {
        const dump = {};
        for (const node of chosen) dump[node] = await this.fetchObject(node);
        const json = JSON.stringify({ exportedAt: new Date().toISOString(), data: dump });
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `backup_${this.today()}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        const flags = {};
        chosen.forEach((node) => {
          flags[node.replace(/\//g, '_')] = true;
        });
        await db.ref('it_admin/backups').push({
          nodes: flags,
          bytes: json.length,
          createdBy: Auth.currentUser.uid,
          createdByName: (Auth.userData && Auth.userData.name) || '',
          createdAt: firebase.database.ServerValue.TIMESTAMP
        });
        status.textContent = 'Cadangan berhasil diunduh.';
      } catch (error) {
        console.error(error);
        status.textContent = 'Gagal mengambil sebagian data. Periksa hak akses.';
      } finally {
        btn.disabled = false;
      }
    });
  },
  monthBounds(month) {
    const [y, m] = month.split('-').map(Number);
    const last = new Date(y, m, 0).getDate();
    return { start: `${month}-01`, end: `${month}-${String(last).padStart(2, '0')}` };
  },
  async renderCashbook(container, def, title, embedded = false) {
    if (!embedded) {
      Router.setTitle(title, def.subtitle || '');
    }
    const state = { month: this.today().slice(0, 7), rows: [], opening: 0 };
    container.innerHTML = `
      <div class="mk-screen-view">
        <section class="card-grid section-spacer" id="cb-summary"></section>
        <section class="card section-block">
          <div class="card-header mk-header">
            <h3 class="card-title"><i class="ph ph-book-open"></i> Buku Kas Umum</h3>
            <div class="mk-toolbar">
              <input type="month" id="cb-month" class="mk-filter" value="${state.month}">
              <button type="button" class="btn btn-outline btn-sm" id="cb-xls"><i class="ph ph-file-xls"></i> Excel</button>
              <button type="button" class="btn btn-outline btn-sm" id="cb-pdf"><i class="ph ph-printer"></i> Cetak PDF</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Tanggal</th><th>No. Bukti</th><th>Uraian</th><th class="text-right">Penerimaan</th><th class="text-right">Pengeluaran</th><th class="text-right">Saldo</th></tr></thead>
              <tbody id="cb-body"></tbody>
            </table>
          </div>
        </section>
      </div>
      <div id="cb-print-sheet" class="salary-slip-sheet mk-print-sheet"></div>`;
    const load = async () => {
      const bounds = this.monthBounds(state.month);
      const all = isDBReady()
        ? await db.ref('finance/ledger').orderByChild('date').endAt(bounds.end).once('value')
        : null;
      state.rows = [];
      state.opening = 0;
      if (all) {
        all.forEach((child) => {
          const row = { id: child.key, ...child.val() };
          const amount = Number(row.amount || 0);
          const signed = row.type === 'expense' ? -amount : amount;
          if (String(row.date || '') < bounds.start) state.opening += signed;
          else state.rows.push(row);
        });
      }
      state.rows.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id).localeCompare(String(b.id)));
      paint();
    };
    const lines = () => {
      let balance = state.opening;
      let income = 0;
      let expense = 0;
      const out = state.rows.map((row) => {
        const amount = Number(row.amount || 0);
        const isExp = row.type === 'expense';
        balance += isExp ? -amount : amount;
        if (isExp) expense += amount;
        else income += amount;
        return { date: row.date || '-', ref: row.refNo || '-', desc: row.description || '-', debit: isExp ? 0 : amount, credit: isExp ? amount : 0, balance };
      });
      return { out, income, expense, closing: balance };
    };
    const paint = () => {
      const { out, income, expense, closing } = lines();
      container.querySelector('#cb-body').innerHTML = `
        <tr class="mk-row-muted"><td colspan="5"><strong>Saldo Awal</strong></td><td class="text-right"><strong>${this.money(state.opening)}</strong></td></tr>
        ${out.map((l) => `<tr><td>${this.esc(l.date)}</td><td>${this.esc(l.ref)}</td><td>${this.esc(l.desc)}</td><td class="text-right">${l.debit ? this.money(l.debit) : '-'}</td><td class="text-right">${l.credit ? this.money(l.credit) : '-'}</td><td class="text-right">${this.money(l.balance)}</td></tr>`).join('') || '<tr><td colspan="6" class="text-muted">Tidak ada transaksi pada bulan ini.</td></tr>'}
        <tr class="mk-row-muted"><td colspan="3"><strong>Jumlah</strong></td><td class="text-right"><strong>${this.money(income)}</strong></td><td class="text-right"><strong>${this.money(expense)}</strong></td><td class="text-right"><strong>${this.money(closing)}</strong></td></tr>`;
      container.querySelector('#cb-summary').innerHTML = [
        ['Saldo Awal', state.opening, 'primary', 'ph-bank'],
        ['Penerimaan', income, 'success', 'ph-arrow-down-left'],
        ['Pengeluaran', expense, 'danger', 'ph-arrow-up-right'],
        ['Saldo Akhir', closing, 'warning', 'ph-wallet']
      ].map(([label, value, tone, icon]) => `
        <div class="card stat-card">
          <div class="stat-icon stat-icon--${tone}"><i class="ph ${icon}"></i></div>
          <div><p class="stat-value">${this.money(value)}</p><p class="stat-label text-muted">${label}</p></div>
        </div>`).join('');
    };
    container.querySelector('#cb-month').addEventListener('change', (e) => {
      if (!e.target.value) return;
      state.month = e.target.value;
      load();
    });
    container.querySelector('#cb-xls').addEventListener('click', () => {
      if (!window.XLSX) {
        alert('Library Excel belum dimuat.');
        return;
      }
      const { out, closing } = lines();
      const data = [{ Tanggal: '', 'No. Bukti': '', Uraian: 'Saldo Awal', Penerimaan: '', Pengeluaran: '', Saldo: state.opening }]
        .concat(out.map((l) => ({ Tanggal: l.date, 'No. Bukti': l.ref, Uraian: l.desc, Penerimaan: l.debit, Pengeluaran: l.credit, Saldo: l.balance })))
        .concat([{ Tanggal: '', 'No. Bukti': '', Uraian: 'Saldo Akhir', Penerimaan: '', Pengeluaran: '', Saldo: closing }]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'BKU');
      XLSX.writeFile(wb, `BKU_${state.month}.xlsx`);
    });
    container.querySelector('#cb-pdf').addEventListener('click', () => {
      const printSheet = container.querySelector('#cb-print-sheet');
      if (!printSheet) return;
      let pageStyle = document.getElementById('mk-print-page-style');
      if (!pageStyle) {
        pageStyle = document.createElement('style');
        pageStyle.id = 'mk-print-page-style';
        document.head.appendChild(pageStyle);
      }
      pageStyle.textContent = '@media print { @page { size: A4 landscape !important; margin: 8mm 10mm !important; } }';
      const { out, income, expense, closing } = lines();
      const stampDate = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      printSheet.innerHTML = `
        ${AppConfig.getOfficialKopHtml({ customClass: 'salary-slip-brand', showDivider: false })}
        <div class="salary-slip-doc-header">
          <h3 class="salary-slip-doc-title">BUKU KAS UMUM (BKU)</h3>
          <p class="salary-slip-doc-sub">Periode Bulan: <strong>${this.esc(state.month)}</strong> | Dicetak: <strong>${stampDate}</strong></p>
        </div>
        <table class="salary-slip-table mk-print-table">
          <thead>
            <tr>
              <th class="mk-col-no">No</th>
              <th>Tanggal</th>
              <th>No. Bukti</th>
              <th>Uraian Transaksi</th>
              <th class="text-right">Penerimaan</th>
              <th class="text-right">Pengeluaran</th>
              <th class="text-right">Saldo</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="mk-col-no">-</td>
              <td>-</td>
              <td>-</td>
              <td><strong>Saldo Awal</strong></td>
              <td class="text-right">-</td>
              <td class="text-right">-</td>
              <td class="text-right"><strong>${this.money(state.opening)}</strong></td>
            </tr>
            ${out.map((l, idx) => `
              <tr>
                <td class="mk-col-no">${idx + 1}</td>
                <td>${this.esc(l.date)}</td>
                <td>${this.esc(l.ref)}</td>
                <td>${this.esc(l.desc)}</td>
                <td class="text-right">${l.debit ? this.money(l.debit) : '-'}</td>
                <td class="text-right">${l.credit ? this.money(l.credit) : '-'}</td>
                <td class="text-right">${this.money(l.balance)}</td>
              </tr>
            `).join('')}
            <tr class="salary-slip-total-row">
              <td colspan="4" class="text-right"><strong>Total Saldo Akhir</strong></td>
              <td class="text-right"><strong>${this.money(income)}</strong></td>
              <td class="text-right"><strong>${this.money(expense)}</strong></td>
              <td class="text-right"><strong>${this.money(closing)}</strong></td>
            </tr>
          </tbody>
        </table>
        <div class="salary-slip-signatures">
          <div class="salary-slip-sig-box">
            <span>Mengetahui,</span><br>
            <strong>Kepala Sekolah</strong>
            <div class="salary-slip-sig-space"></div>
            <strong>Dhani Harsyahyadi, S.H.I.</strong><br>
            <small class="text-muted">SD Muhammadiyah 1 Sedati</small>
          </div>
          <div class="salary-slip-sig-box">
            <span>Sedati, ${stampDate}</span><br>
            <strong>Waka Keuangan</strong>
            <div class="salary-slip-sig-space"></div>
            <strong>Ainaini Ratna Noeri, M.Pd.</strong><br>
            <small class="text-muted">SD Muhammadiyah 1 Sedati</small>
          </div>
        </div>
      `;
      window.print();
    });
    await load();
  },
  showFilePreview(rawUrl, title = 'Pratinjau Berkas') {
    if (!rawUrl) return;
    document.querySelectorAll('.mk-preview-overlay').forEach((m) => m.remove());
    const url = rawUrl.trim();
    const driveId = typeof DriveBridge !== 'undefined' && DriveBridge.extractFileId ? DriveBridge.extractFileId(url) : (url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/))?.[1];
    const isImage = /\.(jpg|jpeg|png|webp|gif|bmp)(\?.*)?$/i.test(url) || url.startsWith('data:image/') || (title && (title.toLowerCase().includes('bukti') || title.toLowerCase().includes('presensi') || title.toLowerCase().includes('foto')));
    const viewerUrl = typeof DriveBridge !== 'undefined' && DriveBridge.getViewerUrl ? DriveBridge.getViewerUrl(url, title) : url;
    const downloadUrl = (driveId && typeof DriveBridge !== 'undefined' && DriveBridge.getDownloadUrl) ? DriveBridge.getDownloadUrl(driveId) : url;
    let contentHtml = '';
    if (isImage) {
      const imgSrc = typeof DriveBridge !== 'undefined' ? DriveBridge.normalizeDriveImageUrl(url, 'w1200', url) : url;
      contentHtml = `<div class="mk-preview-img-wrap"><img src="${this.esc(imgSrc)}" alt="${this.esc(title)}" class="mk-preview-img"></div>`;
    } else if (driveId) {
      contentHtml = `<div class="mk-preview-frame-wrap"><div class="mk-preview-corner-guard"></div><iframe src="https://drive.google.com/file/d/${this.esc(driveId)}/preview" class="mk-preview-frame" allow="autoplay"></iframe></div>`;
    } else if (/\.pdf(\?.*)?$/i.test(url)) {
      contentHtml = `<div class="mk-preview-frame-wrap"><div class="mk-preview-corner-guard"></div><iframe src="${this.esc(url)}" class="mk-preview-frame"></iframe></div>`;
    } else {
      contentHtml = `<div class="mk-preview-fallback"><i class="ph ph-file-arrow-down mk-preview-fallback-icon"></i><p class="text-muted">Pratinjau langsung tidak tersedia untuk format berkas ini.</p><a href="${this.esc(downloadUrl)}" class="btn btn-primary" download><i class="ph ph-download-simple"></i> Unduh Berkas</a></div>`;
    }
    const modal = document.createElement('div');
    modal.className = 'modal-overlay mk-preview-overlay active';
    modal.innerHTML = `
      <div class="modal modal-wide mk-preview-modal">
        <div class="modal-header">
          <h3 class="modal-title"><i class="ph ph-file-text"></i> ${this.esc(title)}</h3>
          <button class="btn-icon" type="button" data-close-preview="1"><i class="ph ph-x"></i></button>
        </div>
        <div class="modal-body mk-preview-body">
          ${contentHtml}
        </div>
        <div class="modal-footer">
          <a href="${this.esc(downloadUrl)}" class="btn btn-outline" download><i class="ph ph-download-simple"></i> Unduh</a>
          <a href="${this.esc(viewerUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline"><i class="ph ph-arrow-square-out"></i> Buka di Tab Baru</a>
          <button type="button" class="btn btn-primary" data-close-preview="1">Tutup</button>
        </div>
      </div>
    `;
    const closeModal = () => {
      document.removeEventListener('keydown', keyHandler);
      modal.remove();
    };
    const keyHandler = (e) => {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', keyHandler);
    modal.querySelectorAll('[data-close-preview]').forEach((el) => {
      el.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      };
    });
    modal.onclick = (e) => {
      if (e.target === modal) closeModal();
    };
    document.body.appendChild(modal);
  }
};