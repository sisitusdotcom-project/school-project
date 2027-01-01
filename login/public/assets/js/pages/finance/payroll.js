const FinancePayrollModule = {
  _state: {
    activeTab: 'sheet',
    periodKey: '',
    search: '',
    groupFilter: 'all',
    profileFilter: 'all',
    profileSearch: '',
    draftRows: {},
    ekstraRows: []
  },
  _isReadOnly() {
    if (AppConfig.isKepsekReadOnly && AppConfig.isKepsekReadOnly()) return true;
    const role = Auth.currentRole;
    const assigns = typeof App !== 'undefined' && App.getAssignments ? App.getAssignments() : (Auth.currentAssignments || []);
    return !(role === AppConfig.ROLES.ADMIN || role === AppConfig.ROLES.FINANCE || assigns.includes('WAKA_KEUANGAN') || assigns.includes('STAF_KEUANGAN'));
  },
  _esc(v) {
    return AppConfig.escapeHtml ? AppConfig.escapeHtml(v || '') : String(v || '');
  },
  _rp(v) {
    return 'Rp ' + Math.round(Number(v || 0)).toLocaleString('id-ID');
  },
  _shiftPeriod(periodKey, delta) {
    const m = String(periodKey || '').match(/^(\d{4})-(\d{2})$/);
    if (!m) return periodKey;
    const d = new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1 + delta, 1);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  },
  _matchDirectoryAndUser(usersMap = {}, dirMap = {}, payeesMap = {}) {
    const userByClean = {};
    const userList = DB.toArray(usersMap);
    userList.forEach((u) => {
      const c = AppConfig.cleanPersonName(u.name || '');
      if (c) userByClean[c] = u;
    });
    const dirByUid = {};
    const dirByClean = {};
    DB.toArray(dirMap).forEach((d) => {
      if (d.userId) dirByUid[d.userId] = d;
      const c = AppConfig.cleanPersonName(d.name || '');
      if (c) dirByClean[c] = d;
    });
    const payeesList = DB.toArray(payeesMap);
    const payeeById = {};
    const payeeByClean = {};
    payeesList.forEach((p) => {
      if (p.id) payeeById[p.id] = p;
      const c = AppConfig.cleanPersonName(p.name || '');
      if (c) payeeByClean[c] = p;
    });
    return { userList, userByClean, dirByUid, dirByClean, payeesList, payeeById, payeeByClean };
  },
  _resolvePersonIdentity(idOrName, maps, dirMap, usersMap) {
    const raw = String(idOrName || '').trim();
    if (!raw) return null;
    if (maps.payeeById[raw]) {
      const p = maps.payeeById[raw];
      return { personId: raw, empId: p.linkedUserId ? AppConfig.getGtkEmpId(p.linkedUserId) : raw, userId: p.linkedUserId || '', name: p.name, isExternal: !p.linkedUserId, externalPayee: p };
    }
    if (dirMap[raw]) {
      const d = dirMap[raw];
      const u = d.userId ? usersMap[d.userId] : null;
      return { personId: d.userId || raw, empId: raw, userId: d.userId || '', name: d.name || u?.name || raw, employee: d, user: u, isExternal: false };
    }
    if (usersMap[raw]) {
      const u = usersMap[raw];
      const d = maps.dirByUid[raw] || maps.dirByClean[AppConfig.cleanPersonName(u.name || '')] || null;
      const empId = d?.id || AppConfig.getGtkEmpId(raw);
      return { personId: raw, empId, userId: raw, name: d?.name || u.name || raw, employee: d || {}, user: u, isExternal: false };
    }
    const clean = AppConfig.cleanPersonName(raw);
    if (clean && maps.dirByClean[clean]) {
      const d = maps.dirByClean[clean];
      const u = d.userId ? usersMap[d.userId] : null;
      return { personId: d.userId || d.id, empId: d.id, userId: d.userId || '', name: d.name, employee: d, user: u, isExternal: false };
    }
    if (clean && maps.payeeByClean[clean]) {
      const p = maps.payeeByClean[clean];
      return { personId: p.id, empId: p.id, userId: p.linkedUserId || '', name: p.name, isExternal: !p.linkedUserId, externalPayee: p };
    }
    return { personId: raw, empId: raw, userId: '', name: raw, isExternal: true };
  },
  async _loadContext(periodKeyInput = '') {
    const settings = await DB.getSettings();
    const defaultKey = AppConfig.getDefaultSalaryPeriodKey ? AppConfig.getDefaultSalaryPeriodKey(new Date()) : AppConfig.getPayrollCutoffRange(new Date(), settings?.attendanceRules).periodKey;
    const periodKey = /^\d{4}-\d{2}$/.test(periodKeyInput) ? periodKeyInput : defaultKey;
    const cutoff = AppConfig.getPayrollCutoffRangeFromPeriodKey(periodKey, settings?.attendanceRules);
    const [usersMap, dirMap, payrollConfig, profilesMap, periodsMap, savedSalaries, payeesMap, ekstraAssignMap, ekskulsMap, rangeAttData, ekstraAttRange] = await Promise.all([
      DB.getAllUsers(),
      DB.getPersonnelDirectory(),
      DB.getPayrollConfig(),
      DB.getPayrollProfiles(),
      DB.getPayrollPeriods(),
      DB.getPayrollSalaries(periodKey),
      DB.getExternalPayees(),
      DB.getEkstraAssignments(),
      DB.getExtracurriculars(),
      DB.getTeacherAttendanceRange(cutoff.startStr, cutoff.endStr),
      DB.getEkstraAttendanceRange(cutoff.startStr, cutoff.endStr)
    ]);
    const maps = this._matchDirectoryAndUser(usersMap, dirMap, payeesMap);
    const periodMeta = periodsMap[periodKey] || {};
    const ekstraSummaryByEmp = {};
    const ekstraLines = this._computeEkstraLines({
      ekstraAssignMap,
      ekstraAttRange,
      ekskulsMap,
      payrollConfig,
      profilesMap,
      maps,
      dirMap,
      usersMap,
      savedPeriodLines: Array.isArray(periodMeta.ekstraLines) ? periodMeta.ekstraLines : null
    });
    ekstraLines.forEach((line) => {
      if (!line.empId) return;
      if (!ekstraSummaryByEmp[line.empId]) ekstraSummaryByEmp[line.empId] = { ekstraTotal: 0, tahfidzTotal: 0 };
      if (line.payrollTargetColumn === 'tahfidz') ekstraSummaryByEmp[line.empId].tahfidzTotal += Number(line.totalAmount || 0);
      else ekstraSummaryByEmp[line.empId].ekstraTotal += Number(line.totalAmount || 0);
    });
    const savedByEmpId = {};
    Object.values(savedSalaries || {}).forEach((s) => {
      if (!s) return;
      const key = s.empId || s.employeeId;
      if (key) savedByEmpId[key] = s;
    });
    const dirList = DB.toArray(dirMap).filter((d) => {
      const hasSaved = Boolean(savedByEmpId[d.id] || (d.userId && savedByEmpId[d.userId]));
      if (hasSaved) return true;
      if (d.status === 'Nonaktif') return false;
      const prof = profilesMap[d.id];
      if (prof && prof.payrollActive === false) return false;
      const u = d.userId ? usersMap[d.userId] : maps.userByClean[AppConfig.cleanPersonName(d.name || '')];
      const grp = AppConfig.resolveEmployeeSalaryGroup(prof || {}, d, u);
      return grp === 'gtk' || grp === 'ummi';
    });
    dirList.sort((a, b) => {
      const pa = profilesMap[a.id];
      const pb = profilesMap[b.id];
      const oa = pa && Number.isFinite(Number(pa.orderIndex)) ? Number(pa.orderIndex) : null;
      const ob = pb && Number.isFinite(Number(pb.orderIndex)) ? Number(pb.orderIndex) : null;
      if (oa !== null && ob !== null && oa !== ob) return oa - ob;
      return AppConfig.compareGtkHierarchy(a, b, usersMap);
    });
    const rows = dirList.map((emp) => {
      const user = (emp.userId && usersMap[emp.userId]) || maps.userByClean[AppConfig.cleanPersonName(emp.name || '')] || null;
      const profile = profilesMap[emp.id] || {};
      const uid = emp.userId || user?.id || '';
      const saved = savedByEmpId[emp.id] || (uid ? savedByEmpId[uid] : null) || null;
      const salaryGroup = AppConfig.resolveEmployeeSalaryGroup(profile, emp, user);
      const attSummary = AppConfig.summarizePayrollAttendanceRange({
        startStr: cutoff.startStr,
        endStr: cutoff.endStr,
        attendanceRules: settings?.attendanceRules,
        rangeAttData,
        user: user || { id: uid, role: salaryGroup === 'ummi' ? AppConfig.ROLES.GURU_UMMI : AppConfig.ROLES.GURU },
        userId: uid
      });
      const ekstraSummary = ekstraSummaryByEmp[emp.id] || (uid ? ekstraSummaryByEmp[uid] : null) || { ekstraTotal: 0, tahfidzTotal: 0 };
      const monthlyInput = saved
        ? {
            functionalSalary: saved.functionalSalary,
            structuralSalary: saved.structuralSalary,
            maxTeachingLoad: saved.maxTeachingLoad,
            actualTeachingLoad: saved.actualTeachingLoad,
            healthAllowance: saved.healthAllowance,
            familyAllowance: saved.familyAllowance,
            presentDays: saved.presentDays,
            onTimeDays: saved.onTimeDays,
            bpjsDeduction: saved.bpjsDeduction,
            installmentDeduction: saved.installmentDeduction,
            otherDeduction: saved.otherDeduction,
            otherDeductionNote: saved.otherDeductionNote || '',
            otherAllowance: saved.otherAllowance,
            otherAllowanceNote: saved.otherAllowanceNote || '',
            ekstraHonor: saved.ekstraHonor,
            tahfidzHonor: saved.tahfidzHonor
          }
        : {};
      const calc = AppConfig.calculatePayrollRow({
        profile,
        employee: emp,
        user,
        config: payrollConfig,
        attendanceSummary: attSummary,
        monthlyInput,
        ekstraSummary
      });
      return {
        empId: emp.id,
        employeeId: uid || emp.id,
        userId: uid,
        name: emp.name || user?.name || emp.id,
        nbm: emp.nbm || emp.nuptk || user?.nbm || '-',
        position: emp.structuralAmanah || emp.position || user?.jabatan || '-',
        employmentStatus: emp.employmentStatus || '-',
        employee: emp,
        user,
        profile,
        attSummary,
        ekstraSummary,
        saved,
        status: saved?.status || 'Belum Disimpan',
        ...calc
      };
    });
    return {
      settings,
      periodKey,
      cutoff,
      usersMap,
      dirMap,
      payrollConfig,
      profilesMap,
      periodsMap,
      periodMeta,
      savedSalaries,
      payeesMap,
      ekstraAssignMap,
      ekskulsMap,
      rangeAttData,
      ekstraAttRange,
      maps,
      ekstraLines,
      rows
    };
  },
  _computeEkstraLines({ ekstraAssignMap, ekstraAttRange, ekskulsMap, payrollConfig, profilesMap, maps, dirMap, usersMap, savedPeriodLines }) {
    const cfg = AppConfig.normalizePayrollConfig(payrollConfig || {});
    const attList = DB.toArray(ekstraAttRange);
    const assignList = DB.toArray(ekstraAssignMap)
      .filter((a) => a && a.active !== false)
      .sort((a, b) => Number(a.orderIndex ?? 999) - Number(b.orderIndex ?? 999));
    const savedById = {};
    if (Array.isArray(savedPeriodLines)) {
      savedPeriodLines.forEach((l) => {
        if (l && l.lineId) savedById[l.lineId] = l;
      });
    }
    const specialActivityIds = new Set(['', 'TAHFIDZ_CAMP', 'CLASMEETING', 'GURU_HW', 'INSIDENTAL']);
    const cleanAct = (s) => String(s || '').toLowerCase().replace(/\b(pembina|pendamping|ekskul|kelas\s*\d[\d-]*)\b/g, ' ').replace(/[^a-z0-9]/g, '');
    const lines = [];
    const usedAttSubIds = new Set();
    assignList.forEach((assign) => {
      const ident = this._resolvePersonIdentity(assign.personId || assign.personName, maps, dirMap, usersMap);
      const empId = ident?.empId || assign.personId;
      const userId = ident?.userId || '';
      const prof = profilesMap[empId] || {};
      const userObj = ident?.user || null;
      const salaryGroup = AppConfig.resolveEmployeeSalaryGroup(prof, ident?.employee || {}, userObj);
      const isInternalMain = !ident?.isExternal && (salaryGroup === 'gtk' || salaryGroup === 'ummi');
      const assignEksId = String(assign.ekstraId || '').trim();
      const assignActNorm = cleanAct(assign.activityName || '');
      let autoSessions = 0;
      attList.forEach((att) => {
        if (att.isSubstitute) return;
        const attEksId = String(att.ekstraId || '').trim();
        let matchEkstra = false;
        if (!specialActivityIds.has(assignEksId)) {
          matchEkstra = attEksId === assignEksId;
        } else if (assignEksId === '' && assignActNorm) {
          const attActNorm = cleanAct(att.ekstraName || ekskulsMap[attEksId]?.name || '');
          matchEkstra = Boolean(attActNorm && (attActNorm === assignActNorm || attActNorm.includes(assignActNorm) || assignActNorm.includes(attActNorm)));
        }
        if (!matchEkstra) return;
        const matchTeacher = att.teacherId && (att.teacherId === assign.personId || att.teacherId === userId || att.teacherId === empId);
        const matchCompanion = att.companionId && (att.companionId === assign.personId || att.companionId === userId || att.companionId === empId);
        if (assign.roleType === 'pendamping') {
          if (matchCompanion || matchTeacher) autoSessions += 1;
        } else if (matchTeacher) {
          autoSessions += 1;
        }
      });
      let subHonorAuto = 0;
      const subNotes = [];
      attList.forEach((att) => {
        if (!att.isSubstitute) return;
        const matchPerson = att.teacherId && (att.teacherId === assign.personId || att.teacherId === userId || att.teacherId === empId);
        if (!matchPerson) return;
        usedAttSubIds.add(att.id);
        const subRate = Number(att.substituteFeeRate) > 0 ? Number(att.substituteFeeRate) : cfg.rates.ekskulCoachRate;
        subHonorAuto += subRate;
        if (att.replacesName) subNotes.push(`Mengganti ${att.replacesName}`);
      });
      const lineId = `ASG_${assign.id}`;
      const savedLine = savedById[lineId] || null;
      const sessions = savedLine && savedLine.sessions !== undefined ? Number(savedLine.sessions) : (autoSessions > 0 ? autoSessions : Number(assign.defaultSessions || 0));
      const transportEligible = savedLine && savedLine.transportEligible !== undefined ? Boolean(savedLine.transportEligible) : Boolean(assign.transportEligible);
      const transportDays = savedLine && savedLine.transportDays !== undefined ? Number(savedLine.transportDays) : (transportEligible ? sessions : 0);
      const substituteHonor = savedLine && savedLine.substituteHonor !== undefined ? Number(savedLine.substituteHonor) : subHonorAuto;
      const ratePerSession = savedLine && savedLine.ratePerSession !== undefined ? Number(savedLine.ratePerSession) : undefined;
      const transportRate = savedLine && savedLine.transportRate !== undefined ? Number(savedLine.transportRate) : undefined;
      const payrollTargetColumn = savedLine && savedLine.payrollTargetColumn ? (savedLine.payrollTargetColumn === 'tahfidz' ? 'tahfidz' : 'ekstra') : (assign.payrollTargetColumn === 'tahfidz' ? 'tahfidz' : 'ekstra');
      const calc = AppConfig.calculateEkstraAssignmentLine({
        assignment: assign,
        config: cfg,
        ratePerSession,
        transportRate,
        transportEligible,
        sessions,
        transportDays,
        substituteHonor
      });
      lines.push({
        lineId,
        assignmentId: assign.id,
        personId: assign.personId,
        empId,
        userId,
        personName: ident?.name || assign.personName || assign.personId,
        ekstraId: assign.ekstraId || '',
        activityName: assign.activityName || (ekskulsMap[assign.ekstraId]?.name) || '-',
        roleType: assign.roleType || 'pembina',
        payrollTargetColumn,
        isInternalMain,
        autoSessions,
        note: (savedLine && savedLine.note !== undefined) ? savedLine.note : subNotes.join(', '),
        ...calc
      });
    });
    attList.forEach((att) => {
      if (!att.isSubstitute || usedAttSubIds.has(att.id)) return;
      const ident = this._resolvePersonIdentity(att.teacherId || att.teacherName, maps, dirMap, usersMap);
      const empId = ident?.empId || att.teacherId || att.teacherName;
      const prof = profilesMap[empId] || {};
      const salaryGroup = AppConfig.resolveEmployeeSalaryGroup(prof, ident?.employee || {}, ident?.user || null);
      const isInternalMain = !ident?.isExternal && (salaryGroup === 'gtk' || salaryGroup === 'ummi');
      const lineId = `SUB_${att.id}`;
      const savedLine = savedById[lineId] || null;
      const ratePerSession = savedLine && savedLine.ratePerSession !== undefined ? Number(savedLine.ratePerSession) : (Number(att.substituteFeeRate) > 0 ? Number(att.substituteFeeRate) : cfg.rates.ekskulCoachRate);
      const sessions = savedLine && savedLine.sessions !== undefined ? Number(savedLine.sessions) : 1;
      const transportDays = savedLine && savedLine.transportDays !== undefined ? Number(savedLine.transportDays) : 0;
      const transportEligible = savedLine && savedLine.transportEligible !== undefined ? Boolean(savedLine.transportEligible) : (transportDays > 0);
      const payrollTargetColumn = savedLine && savedLine.payrollTargetColumn === 'tahfidz' ? 'tahfidz' : 'ekstra';
      const calc = AppConfig.calculateEkstraAssignmentLine({
        assignment: { roleType: 'pembina', ratePerSession, transportEligible },
        config: cfg,
        ratePerSession,
        transportEligible,
        sessions,
        transportDays,
        substituteHonor: 0
      });
      lines.push({
        lineId,
        assignmentId: '',
        personId: ident?.personId || att.teacherId,
        empId,
        userId: ident?.userId || '',
        personName: ident?.name || att.teacherName || '-',
        ekstraId: att.ekstraId || '',
        activityName: att.ekstraName || 'Pengganti Ekskul',
        roleType: 'pengganti',
        payrollTargetColumn,
        isInternalMain,
        autoSessions: 1,
        note: (savedLine && savedLine.note !== undefined) ? savedLine.note : (att.replacesName ? `Mengganti ${att.replacesName}` : 'Pengganti Pertemuan'),
        ...calc
      });
    });
    if (Array.isArray(savedPeriodLines)) {
      savedPeriodLines.forEach((l) => {
        if (!l || !l.lineId || lines.some((x) => x.lineId === l.lineId)) return;
        const ident = this._resolvePersonIdentity(l.personId || l.empId || l.personName, maps, dirMap, usersMap);
        const empId = ident?.empId || l.empId || l.personId;
        const prof = profilesMap[empId] || {};
        const salaryGroup = AppConfig.resolveEmployeeSalaryGroup(prof, ident?.employee || {}, ident?.user || null);
        const isInternalMain = !ident?.isExternal && (salaryGroup === 'gtk' || salaryGroup === 'ummi');
        lines.push({
          ...l,
          empId,
          userId: ident?.userId || l.userId || '',
          personName: ident?.name || l.personName,
          isInternalMain
        });
      });
    }
    return lines;
  },
  async render(container) {
    Router.setTitle('Penggajian GTK, Ummi & Ko-Ekskul', 'Perhitungan gaji otomatis berbasis cutoff presensi, profil tetap, dan honor ekstrakurikuler.');
    container.innerHTML = '<div class="card"><p class="text-muted">Memuat data penggajian & rekap presensi...</p></div>';
    const ctx = await this._loadContext(this._state.periodKey);
    this._state.periodKey = ctx.periodKey;
    this._state.draftRows = {};
    ctx.rows.forEach((r) => {
      this._state.draftRows[r.empId] = { ...r };
    });
    this._state.ekstraRows = ctx.ekstraLines.map((l) => ({ ...l }));
    this._paint(container, ctx);
    if (typeof FeatureGuides !== 'undefined' && FeatureGuides.attach) {
      FeatureGuides.attach(container, '#/finance/salaries');
    }
  },
  _recalcDraftRow(empId, ctx) {
    const row = this._state.draftRows[empId];
    if (!row) return null;
    const calc = AppConfig.calculatePayrollRow({
      profile: row.profile,
      employee: row.employee,
      user: row.user,
      config: ctx.payrollConfig,
      attendanceSummary: row.attSummary,
      monthlyInput: {
        functionalSalary: row.functionalSalary,
        structuralSalary: row.structuralSalary,
        maxTeachingLoad: row.maxTeachingLoad,
        actualTeachingLoad: row.actualTeachingLoad,
        healthAllowance: row.healthAllowance,
        familyAllowance: row.familyAllowance,
        presentDays: row.presentDays,
        onTimeDays: row.onTimeDays,
        bpjsDeduction: row.bpjsDeduction,
        installmentDeduction: row.installmentDeduction,
        otherDeduction: row.otherDeduction,
        otherDeductionNote: row.otherDeductionNote || '',
        otherAllowance: row.otherAllowance,
        otherAllowanceNote: row.otherAllowanceNote || '',
        ekstraHonor: row.ekstraHonor,
        tahfidzHonor: row.tahfidzHonor
      },
      ekstraSummary: row.ekstraSummary
    });
    Object.assign(row, calc);
    return row;
  },
  _paint(container, ctx) {
    const tab = this._state.activeTab;
    const tabsHtml = `
      <div class="pay-tabs">
        <button type="button" class="pay-tab-btn ${tab === 'sheet' ? 'active' : ''}" data-pay-tab="sheet"><i class="ph ph-money"></i> Hitung Gaji Bulanan</button>
        <button type="button" class="pay-tab-btn ${tab === 'ekskul' ? 'active' : ''}" data-pay-tab="ekskul"><i class="ph ph-trophy"></i> Honor Ko-Ekskul &amp; Pengganti</button>
        <button type="button" class="pay-tab-btn ${tab === 'profiles' ? 'active' : ''}" data-pay-tab="profiles"><i class="ph ph-users-three"></i> Master Profil &amp; Eksternal</button>
        <button type="button" class="pay-tab-btn ${tab === 'config' ? 'active' : ''}" data-pay-tab="config"><i class="ph ph-sliders"></i> Konfigurasi Tarif</button>
      </div>
    `;
    let bodyHtml = '';
    if (tab === 'sheet') bodyHtml = this._renderSheetTab(ctx);
    else if (tab === 'ekskul') bodyHtml = this._renderEkskulTab(ctx);
    else if (tab === 'profiles') bodyHtml = this._renderProfilesTab(ctx);
    else bodyHtml = this._renderConfigTab(ctx);
    container.innerHTML = `
      <div class="pay-shell">
        ${tabsHtml}
        ${bodyHtml}
      </div>
      <div id="pay-modal-host"></div>
    `;
    container.querySelectorAll('[data-pay-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.payTab;
        if (this._state.activeTab === 'ekskul' && nextTab === 'sheet') {
          this._syncEkstraToDraftRows(ctx, false);
        }
        this._state.activeTab = nextTab;
        this._paint(container, ctx);
      });
    });
    if (tab === 'sheet') this._bindSheetTab(container, ctx);
    else if (tab === 'ekskul') this._bindEkskulTab(container, ctx);
    else if (tab === 'profiles') this._bindProfilesTab(container, ctx);
    else this._bindConfigTab(container, ctx);
    if (this._isReadOnly()) {
      const shell = container.querySelector('.pay-shell');
      if (shell) {
        const roBanner = document.createElement('div');
        roBanner.className = 'panel-callout panel-callout--primary';
        roBanner.innerHTML = '<i class="ph ph-eye"></i> <strong>Mode Pantau (Read-Only Kepala Sekolah):</strong> Anda dapat melihat rincian penggajian, mencetak laporan, dan mengunduh Excel tanpa mengubah data.';
        shell.insertBefore(roBanner, shell.firstChild);
      }
      container.querySelectorAll('#btn-pay-sync-att, #btn-pay-save-draft, #btn-pay-finalize, #btn-pay-book-bku, #btn-eks-add-manual, #btn-eks-sync-to-sheet, #btn-add-ext-payee, #btn-add-ekstra-asg, #btn-cfg-add-grade, #btn-cfg-add-struct, [data-del-eks-line], [data-zero-eks-line], [data-reset-eks-line], [data-edit-profile], [data-edit-ext], [data-del-ext], [data-edit-asg], [data-del-asg], [data-del-grade-row], [data-del-struct-row], #form-payroll-config button[type="submit"]').forEach((el) => el.remove());
      container.querySelectorAll('.pay-table input, .pay-table select, #form-payroll-config input, #form-payroll-config select').forEach((el) => {
        el.disabled = true;
      });
    }
  },
  _renderPeriodHeader(ctx) {
    const pm = ctx.periodMeta || {};
    const statusLabel = pm.status || (Object.keys(ctx.savedSalaries || {}).length ? 'Draft' : 'Belum Disimpan');
    const statusCls = statusLabel === 'Ditransfer Bank' || statusLabel === 'Disetujui Kepala Sekolah' || statusLabel === 'Dibayarkan Tunai' ? 'badge-success' : 'badge-warning';
    const bkuBadge = pm.ledgerEntryId
      ? `<span class="badge badge-success"><i class="ph ph-check-circle"></i> Tercatat di Arus Kas (${this._rp(pm.ledgerBookedAmount || 0)})</span>`
      : '<span class="badge badge-outline">Belum dibukukan ke Arus Kas</span>';
    return `
      <div class="pay-toolbar">
        <div>
          <div class="pay-period-controls">
            <button type="button" class="btn btn-outline btn-sm" id="btn-pay-prev" title="Bulan Sebelumnya"><i class="ph ph-caret-left"></i></button>
            <input type="month" id="pay-period-month" class="pay-period-input" value="${this._esc(ctx.periodKey)}">
            <button type="button" class="btn btn-outline btn-sm" id="btn-pay-next" title="Bulan Berikutnya"><i class="ph ph-caret-right"></i></button>
          </div>
          <div class="pay-period-meta">
            <span>Cutoff: <strong>${this._esc(ctx.cutoff.cutoffLabel)}</strong></span>
            <span class="badge ${statusCls}">${this._esc(statusLabel)}</span>
            ${bkuBadge}
          </div>
        </div>
        <div class="pay-actions-bar">
          <button type="button" class="btn btn-outline btn-sm" id="btn-pay-sync-att"><i class="ph ph-arrows-clockwise"></i> Tarik Presensi &amp; Ekskul</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-pay-save-draft"><i class="ph ph-floppy-disk"></i> Simpan Draf</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-pay-finalize"><i class="ph ph-check-circle"></i> Finalisasi &amp; Terbitkan</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-pay-book-bku"><i class="ph ph-book-bookmark"></i> Catat ke BKU</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-pay-export-xlsx"><i class="ph ph-file-xls"></i> Excel</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-pay-print-recap"><i class="ph ph-printer"></i> Cetak Rekap</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-pay-print-bank"><i class="ph ph-bank"></i> Daftar Transfer</button>
        </div>
      </div>
    `;
  },
  _renderSheetTab(ctx) {
    const allRows = Object.values(this._state.draftRows);
    const q = String(this._state.search || '').toLowerCase().trim();
    const gf = this._state.groupFilter;
    const filterFn = (r) => {
      if (gf !== 'all' && r.salaryGroup !== gf) return false;
      if (q && !`${r.name} ${r.position} ${r.golongan}`.toLowerCase().includes(q)) return false;
      return true;
    };
    const gtkRows = allRows.filter((r) => r.salaryGroup === 'gtk' && filterFn(r));
    const ummiRows = allRows.filter((r) => r.salaryGroup === 'ummi' && filterFn(r));
    const sumGtk = allRows.filter((r) => r.salaryGroup === 'gtk').reduce((a, b) => a + b.netSalary, 0);
    const sumUmmi = allRows.filter((r) => r.salaryGroup === 'ummi').reduce((a, b) => a + b.netSalary, 0);
    const sumDed = allRows.reduce((a, b) => a + b.totalDeductions, 0);
    const sumEkstraInternal = allRows.reduce((a, b) => a + (b.otherAllowance || 0) + b.ekstraHonor + b.tahfidzHonor, 0);
    const extEkstraTotal = this._state.ekstraRows.filter((l) => !l.isInternalMain).reduce((a, b) => a + Number(b.totalAmount || 0), 0);
    const grandTotal = sumGtk + sumUmmi + extEkstraTotal;
    const renderRowsHtml = (list) => {
      if (!list.length) return '<tr><td colspan="12" class="text-center text-muted">Tidak ada data pegawai pada filter ini.</td></tr>';
      return list.map((r, idx) => {
        const kesKel = r.healthAllowance + r.familyAllowance;
        const eksTah = (r.otherAllowance || 0) + r.ekstraHonor + r.tahfidzHonor;
        const stBadge = r.status === 'Draft' || r.status === 'Belum Disimpan' ? 'badge-warning' : 'badge-success';
        const autoTag = r.isAutoInferred ? '<span class="badge badge-outline">Auto</span>' : '';
        const otherDedSub = (r.otherDeduction || 0) > 0 ? `<span class="pay-cell-sub">Pot.Lain ${this._rp(r.otherDeduction)}</span>` : '';
        const otherAllSub = (r.otherAllowance || 0) > 0 ? `Lain ${this._rp(r.otherAllowance)}` : '';
        const eksSubParts = [
          otherAllSub,
          r.ekstraHonor > 0 ? `Eks ${this._rp(r.ekstraHonor)}` : '',
          r.tahfidzHonor > 0 ? `Tah ${this._rp(r.tahfidzHonor)}` : ''
        ].filter(Boolean).join(' · ');
        return `
          <tr data-row-emp="${this._esc(r.empId)}">
            <td class="text-center">${idx + 1}</td>
            <td>
              <p class="pay-emp-name">${this._esc(r.name)} ${autoTag}</p>
              <p class="pay-emp-sub">${this._esc(r.position)} · ${this._esc(r.employmentStatus)}</p>
            </td>
            <td class="text-center"><span class="badge badge-outline">${this._esc(r.golongan || '-')}</span></td>
            <td class="text-right">${this._rp(r.functionalSalary)}<span class="pay-cell-sub">Struk: ${this._rp(r.structuralSalary)}</span></td>
            <td class="text-right">${r.overloadSalary > 0 ? `${this._rp(r.overloadSalary)}<span class="pay-cell-sub">${r.excessHours} JP</span>` : '<span class="text-muted">-</span>'}</td>
            <td class="text-right">${this._rp(kesKel)}<span class="pay-cell-sub">Kes ${this._rp(r.healthAllowance)} · Kel ${this._rp(r.familyAllowance)}</span></td>
            <td class="text-center">
              <input type="number" min="0" max="31" class="pay-inline-num" data-edit-field="presentDays" data-emp-id="${this._esc(r.empId)}" value="${r.presentDays}">
              <span class="pay-cell-sub" data-cell-transport="${this._esc(r.empId)}">${this._rp(r.transportTotal)}</span>
            </td>
            <td class="text-center">
              <input type="number" min="0" max="31" class="pay-inline-num" data-edit-field="onTimeDays" data-emp-id="${this._esc(r.empId)}" value="${r.onTimeDays}">
              <span class="pay-cell-sub" data-cell-ontime="${this._esc(r.empId)}">${this._rp(r.onTimeTotal)}</span>
            </td>
            <td class="text-right">
              <span class="pay-cell-sub">BPJS ${this._rp(r.bpjsDeduction)} · UIG ${this._rp(r.uigDeduction)}</span>
              <input type="number" min="0" step="1000" class="pay-inline-money" title="Angsuran / Kasbon" data-edit-field="installmentDeduction" data-emp-id="${this._esc(r.empId)}" value="${r.installmentDeduction}">
              ${otherDedSub}
            </td>
            <td class="text-right">
              <span data-cell-ekstra="${this._esc(r.empId)}">${eksTah > 0 ? this._rp(eksTah) : '<span class="text-muted">-</span>'}</span>
              <span class="pay-cell-sub">${eksSubParts}</span>
            </td>
            <td class="text-right">
              <span class="pay-net-val" data-cell-net="${this._esc(r.empId)}">${this._rp(r.netSalary)}</span>
              <span class="pay-cell-sub"><span class="badge ${stBadge}">${this._esc(r.status)}</span></span>
            </td>
            <td class="action-cell">
              <button type="button" class="btn btn-outline btn-sm" data-view-slip="${this._esc(r.empId)}" title="Pratinjau Slip &amp; Sesuaikan Baris Bulan Ini"><i class="ph ph-receipt"></i></button>
            </td>
          </tr>
        `;
      }).join('');
    };
    const renderSectionTable = (title, list, sectionId) => {
      const secNet = list.reduce((a, b) => a + b.netSalary, 0);
      const secTrans = list.reduce((a, b) => a + b.transportTotal, 0);
      const secOnTime = list.reduce((a, b) => a + b.onTimeTotal, 0);
      const secDed = list.reduce((a, b) => a + b.totalDeductions, 0);
      const secEks = list.reduce((a, b) => a + (b.otherAllowance || 0) + b.ekstraHonor + b.tahfidzHonor, 0);
      return `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${this._esc(title)} (${list.length} Pegawai)</h3>
            <strong class="pay-net-val" data-sec-total="${sectionId}">Subtotal: ${this._rp(secNet)}</strong>
          </div>
          <div class="pay-table-wrap">
            <table class="pay-table">
              <thead>
                <tr>
                  <th class="text-center">No</th>
                  <th>Nama &amp; Amanah</th>
                  <th class="text-center">Gol</th>
                  <th class="text-right">Fungsional &amp; Struk.</th>
                  <th class="text-right">Lebih Beban</th>
                  <th class="text-right">Kes. &amp; Kel.</th>
                  <th class="text-center">Hadir / Transport</th>
                  <th class="text-center">Tepat / T. Waktu</th>
                  <th class="text-right">BPJS / UIG / Angsuran</th>
                  <th class="text-right">Ekstra &amp; Tahfidz</th>
                  <th class="text-right">Gaji Bersih</th>
                  <th class="text-center">Slip</th>
                </tr>
              </thead>
              <tbody>${renderRowsHtml(list)}</tbody>
              <tfoot>
                <tr class="pay-section-foot">
                  <td colspan="6" class="text-right">TOTAL ${this._esc(title.toUpperCase())}</td>
                  <td class="text-center">${this._rp(secTrans)}</td>
                  <td class="text-center">${this._rp(secOnTime)}</td>
                  <td class="text-right">${this._rp(secDed)}</td>
                  <td class="text-right">${this._rp(secEks)}</td>
                  <td class="text-right">${this._rp(secNet)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    };
    return `
      ${this._renderPeriodHeader(ctx)}
      <div class="pay-kpi-grid">
        <div class="pay-kpi-card">
          <p class="pay-kpi-label">Gaji GTK &amp; Tendik</p>
          <p class="pay-kpi-val" id="kpi-sum-gtk">${this._rp(sumGtk)}</p>
          <p class="pay-kpi-sub">${allRows.filter((r) => r.salaryGroup === 'gtk').length} pegawai</p>
        </div>
        <div class="pay-kpi-card">
          <p class="pay-kpi-label">Gaji Guru BTQ Ummi</p>
          <p class="pay-kpi-val" id="kpi-sum-ummi">${this._rp(sumUmmi)}</p>
          <p class="pay-kpi-sub">${allRows.filter((r) => r.salaryGroup === 'ummi').length} guru Ummi</p>
        </div>
        <div class="pay-kpi-card">
          <p class="pay-kpi-label">Total Potongan (BPJS+UIG+Angs.)</p>
          <p class="pay-kpi-val" id="kpi-sum-ded">${this._rp(sumDed)}</p>
          <p class="pay-kpi-sub">Otomatis terhitung dari profil</p>
        </div>
        <div class="pay-kpi-card">
          <p class="pay-kpi-label">Honor Ko-Ekskul (Internal + Eksternal)</p>
          <p class="pay-kpi-val" id="kpi-sum-ekskul">${this._rp(sumEkstraInternal + extEkstraTotal)}</p>
          <p class="pay-kpi-sub">Internal ${this._rp(sumEkstraInternal)} · Eksternal ${this._rp(extEkstraTotal)}</p>
        </div>
        <div class="pay-kpi-card pay-kpi-card--highlight">
          <p class="pay-kpi-label">Grand Total Belanja Gaji &amp; Ekskul</p>
          <p class="pay-kpi-val" id="kpi-grand-total">${this._rp(grandTotal)}</p>
          <p class="pay-kpi-sub">Periode ${this._esc(ctx.cutoff.monthLabel)}</p>
        </div>
      </div>
      <div class="pay-filter-bar">
        <input type="search" id="pay-search-input" class="pay-search-input" placeholder="Cari nama pegawai, jabatan, atau golongan..." value="${this._esc(this._state.search)}">
        <select id="pay-group-filter" class="pay-select-sm">
          <option value="all" ${gf === 'all' ? 'selected' : ''}>Semua Kelompok</option>
          <option value="gtk" ${gf === 'gtk' ? 'selected' : ''}>GTK &amp; Tendik</option>
          <option value="ummi" ${gf === 'ummi' ? 'selected' : ''}>Guru BTQ Ummi</option>
        </select>
      </div>
      ${(gf === 'all' || gf === 'gtk') ? renderSectionTable('Bagian A — GTK & Tenaga Kependidikan', gtkRows, 'gtk') : ''}
      ${(gf === 'all' || gf === 'ummi') ? renderSectionTable('Bagian B — Guru BTQ Ummi', ummiRows, 'ummi') : ''}
    `;
  },
  _syncEkstraToDraftRows(ctx, syncAttendance = false) {
    const byEmp = {};
    this._state.ekstraRows.filter((l) => l.isInternalMain).forEach((l) => {
      if (!l.empId) return;
      if (!byEmp[l.empId]) byEmp[l.empId] = { ekstraTotal: 0, tahfidzTotal: 0 };
      if (l.payrollTargetColumn === 'tahfidz') byEmp[l.empId].tahfidzTotal += Number(l.totalAmount || 0);
      else byEmp[l.empId].ekstraTotal += Number(l.totalAmount || 0);
    });
    Object.values(this._state.draftRows).forEach((row) => {
      if (syncAttendance) {
        row.presentDays = row.attSummary?.totalHadir ?? 0;
        row.onTimeDays = row.attSummary?.onTime ?? 0;
      }
      const s = byEmp[row.empId] || { ekstraTotal: 0, tahfidzTotal: 0 };
      row.ekstraSummary = s;
      row.ekstraHonor = s.ekstraTotal;
      row.tahfidzHonor = s.tahfidzTotal;
      this._recalcDraftRow(row.empId, ctx);
    });
  },
  _bindSheetTab(container, ctx) {
    const reloadPeriod = async (nextKey) => {
      this._state.periodKey = nextKey;
      await this.render(container);
    };
    container.querySelector('#btn-pay-prev')?.addEventListener('click', () => reloadPeriod(this._shiftPeriod(ctx.periodKey, -1)));
    container.querySelector('#btn-pay-next')?.addEventListener('click', () => reloadPeriod(this._shiftPeriod(ctx.periodKey, 1)));
    container.querySelector('#pay-period-month')?.addEventListener('change', (e) => {
      if (e.target.value) reloadPeriod(e.target.value);
    });
    container.querySelector('#pay-search-input')?.addEventListener('input', (e) => {
      this._state.search = e.target.value;
      this._paint(container, ctx);
    });
    container.querySelector('#pay-group-filter')?.addEventListener('change', (e) => {
      this._state.groupFilter = e.target.value;
      this._paint(container, ctx);
    });
    const refreshKpisDom = () => {
      const allRows = Object.values(this._state.draftRows);
      const sumGtk = allRows.filter((r) => r.salaryGroup === 'gtk').reduce((a, b) => a + b.netSalary, 0);
      const sumUmmi = allRows.filter((r) => r.salaryGroup === 'ummi').reduce((a, b) => a + b.netSalary, 0);
      const sumDed = allRows.reduce((a, b) => a + b.totalDeductions, 0);
      const sumEks = allRows.reduce((a, b) => a + (b.otherAllowance || 0) + b.ekstraHonor + b.tahfidzHonor, 0);
      const extEks = this._state.ekstraRows.filter((l) => !l.isInternalMain).reduce((a, b) => a + Number(b.totalAmount || 0), 0);
      const setTxt = (id, txt) => {
        const el = container.querySelector(id);
        if (el) el.textContent = txt;
      };
      setTxt('#kpi-sum-gtk', this._rp(sumGtk));
      setTxt('#kpi-sum-ummi', this._rp(sumUmmi));
      setTxt('#kpi-sum-ded', this._rp(sumDed));
      setTxt('#kpi-sum-ekskul', this._rp(sumEks + extEks));
      setTxt('#kpi-grand-total', this._rp(sumGtk + sumUmmi + extEks));
      const secGtk = container.querySelector('[data-sec-total="gtk"]');
      if (secGtk) secGtk.textContent = `Subtotal: ${this._rp(sumGtk)}`;
      const secUmmi = container.querySelector('[data-sec-total="ummi"]');
      if (secUmmi) secUmmi.textContent = `Subtotal: ${this._rp(sumUmmi)}`;
    };
    container.querySelectorAll('[data-edit-field]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const empId = inp.dataset.empId;
        const field = inp.dataset.editField;
        const row = this._state.draftRows[empId];
        if (!row) return;
        row[field] = Math.max(0, Number(inp.value || 0));
        this._recalcDraftRow(empId, ctx);
        const trEl = container.querySelector(`[data-cell-transport="${empId}"]`);
        if (trEl) trEl.textContent = this._rp(row.transportTotal);
        const otEl = container.querySelector(`[data-cell-ontime="${empId}"]`);
        if (otEl) otEl.textContent = this._rp(row.onTimeTotal);
        const netEl = container.querySelector(`[data-cell-net="${empId}"]`);
        if (netEl) netEl.textContent = this._rp(row.netSalary);
        refreshKpisDom();
      });
    });
    container.querySelector('#btn-pay-sync-att')?.addEventListener('click', () => {
      this._syncEkstraToDraftRows(ctx, true);
      this._paint(container, ctx);
      if (App.showToast) App.showToast('Hari hadir, tepat waktu, & honor Ko-Ekskul berhasil disinkronkan dari data terbaru.', 'success');
    });
    const saveBatchWithStatus = async (statusValue, sendNotifications = false) => {
      const btn = statusValue === 'Draft' ? container.querySelector('#btn-pay-save-draft') : container.querySelector('#btn-pay-finalize');
      if (btn) btn.disabled = true;
      try {
        const rowsPayload = Object.values(this._state.draftRows).map((r) => ({
          empId: r.empId,
          employeeId: r.employeeId,
          userId: r.userId,
          name: r.name,
          nbm: r.nbm,
          position: r.position,
          employmentStatus: r.employmentStatus,
          salaryGroup: r.salaryGroup,
          golongan: r.golongan,
          functionalSalary: r.functionalSalary,
          structuralSalary: r.structuralSalary,
          maxTeachingLoad: r.maxTeachingLoad,
          actualTeachingLoad: r.actualTeachingLoad,
          excessHours: r.excessHours,
          overloadSalary: r.overloadSalary,
          healthAllowance: r.healthAllowance,
          spouseAllowance: r.spouseAllowance,
          childAllowance: r.childAllowance,
          familyAllowance: r.familyAllowance,
          presentDays: r.presentDays,
          onTimeDays: r.onTimeDays,
          transportRate: r.transportRate,
          onTimeRate: r.onTimeRate,
          transportTotal: r.transportTotal,
          onTimeTotal: r.onTimeTotal,
          grossBase: r.grossBase,
          uigPercent: r.uigPercent,
          uigDeduction: r.uigDeduction,
          bpjsDeduction: r.bpjsDeduction,
          installmentDeduction: r.installmentDeduction,
          otherDeduction: r.otherDeduction,
          otherDeductionNote: r.otherDeductionNote || '',
          otherAllowance: r.otherAllowance || 0,
          otherAllowanceNote: r.otherAllowanceNote || '',
          totalDeductions: r.totalDeductions,
          baseNetSalary: r.baseNetSalary,
          ekstraHonor: r.ekstraHonor,
          tahfidzHonor: r.tahfidzHonor,
          grossSalary: r.grossSalary,
          netSalary: r.netSalary,
          basicSalary: r.basicSalary,
          functionalAllowance: r.functionalAllowance,
          teachingAllowance: r.teachingAllowance,
          deductions: r.deductions,
          cutoffStart: ctx.cutoff.startStr,
          cutoffEnd: ctx.cutoff.endStr,
          status: r._customRowStatus || statusValue
        }));
        const extLinesPayload = this._buildExternalSalaryRecords(ctx, statusValue);
        const combinedRows = [...rowsPayload, ...extLinesPayload];
        await DB.savePayrollBatch(ctx.periodKey, combinedRows, {
          monthLabel: ctx.cutoff.monthLabel,
          cutoffStart: ctx.cutoff.startStr,
          cutoffEnd: ctx.cutoff.endStr,
          status: statusValue,
          ekstraLines: this._state.ekstraRows
        });
        if (sendNotifications && typeof isDBReady === 'function' && isDBReady()) {
          const notifUpdates = {};
          const nowTs = Date.now();
          combinedRows.forEach((rec) => {
            const targetUid = rec.userId;
            if (!targetUid) return;
            const nKey = `pay_${ctx.periodKey}_${targetUid}`;
            notifUpdates[`notifications/${targetUid}/${nKey}`] = {
              id: nKey,
              type: 'payroll',
              title: `Slip Gaji ${ctx.cutoff.monthLabel} Diterbitkan`,
              message: `Status: ${rec.status} · Take Home Pay: ${this._rp(rec.netSalary)}.`,
              link: '#/gtk/salary-slip',
              read: false,
              createdAt: nowTs
            };
          });
          if (Object.keys(notifUpdates).length) {
            await db.ref().update(notifUpdates).catch(() => {});
          }
        }
        await this.render(container);
        if (App.showToast) App.showToast(`Penggajian periode ${ctx.cutoff.monthLabel} berhasil disimpan (${statusValue}).`, 'success');
      } finally {
        if (btn) btn.disabled = false;
      }
    };
    container.querySelector('#btn-pay-save-draft')?.addEventListener('click', () => saveBatchWithStatus('Draft', false));
    container.querySelector('#btn-pay-finalize')?.addEventListener('click', () => {
      this._openFinalizeModal(container, ctx, saveBatchWithStatus);
    });
    container.querySelector('#btn-pay-book-bku')?.addEventListener('click', () => {
      this._openBookBkuModal(container, ctx);
    });
    container.querySelector('#btn-pay-export-xlsx')?.addEventListener('click', () => this._exportExcel(ctx));
    container.querySelector('#btn-pay-print-recap')?.addEventListener('click', () => this._printRecap(ctx));
    container.querySelector('#btn-pay-print-bank')?.addEventListener('click', () => this._printBankTransfer(ctx));
    container.querySelectorAll('[data-view-slip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = this._state.draftRows[btn.dataset.viewSlip];
        if (r) this._openSlipPreviewModal(container, ctx, r);
      });
    });
  },
  _buildExternalSalaryRecords(ctx, statusValue = 'Draft') {
    const grouped = {};
    this._state.ekstraRows.filter((l) => !l.isInternalMain && l.totalAmount > 0).forEach((l) => {
      const key = l.empId || l.personId;
      if (!key) return;
      if (!grouped[key]) {
        grouped[key] = {
          empId: key,
          employeeId: l.userId || key,
          userId: l.userId || '',
          name: l.personName,
          nbm: '-',
          position: `Pembina ${l.activityName}`,
          employmentStatus: 'Pembina Eksternal',
          salaryGroup: 'ekskul',
          golongan: '-',
          functionalSalary: 0,
          structuralSalary: 0,
          overloadSalary: 0,
          healthAllowance: 0,
          familyAllowance: 0,
          presentDays: 0,
          onTimeDays: 0,
          transportTotal: 0,
          onTimeTotal: 0,
          uigDeduction: 0,
          bpjsDeduction: 0,
          installmentDeduction: 0,
          otherDeduction: 0,
          totalDeductions: 0,
          ekstraHonor: 0,
          tahfidzHonor: 0,
          grossSalary: 0,
          netSalary: 0,
          basicSalary: 0,
          functionalAllowance: 0,
          teachingAllowance: 0,
          deductions: 0,
          cutoffStart: ctx.cutoff.startStr,
          cutoffEnd: ctx.cutoff.endStr,
          status: statusValue
        };
      }
      if (l.payrollTargetColumn === 'tahfidz') grouped[key].tahfidzHonor += Number(l.totalAmount || 0);
      else grouped[key].ekstraHonor += Number(l.totalAmount || 0);
      grouped[key].teachingAllowance += Number(l.totalAmount || 0);
      grouped[key].grossSalary += Number(l.totalAmount || 0);
      grouped[key].netSalary += Number(l.totalAmount || 0);
    });
    return Object.values(grouped);
  },
  _renderEkskulTab(ctx) {
    const lines = this._state.ekstraRows;
    const internalTotal = lines.filter((l) => l.isInternalMain).reduce((a, b) => a + Number(b.totalAmount || 0), 0);
    const externalTotal = lines.filter((l) => !l.isInternalMain).reduce((a, b) => a + Number(b.totalAmount || 0), 0);
    const allPembina = AppConfig.getEkstraPembinaCandidates(ctx.usersMap, ctx.payeesMap);
    const rowsHtml = lines.length ? lines.map((l, idx) => {
      const roleLabels = { pembina: 'Pembina Ekskul', pendamping: 'Pendamping', tahfidz: 'HW / Tahfidz', tahfidz_camp_leader: 'Tahfidz Camp (Koord)', tahfidz_camp_staff: 'Tahfidz Camp (Pendamping)', pengganti: 'Pengganti' };
      const targetHtml = l.isInternalMain
        ? `<select class="pay-inline-select" data-eks-field="payrollTargetColumn" data-line-id="${this._esc(l.lineId)}">
            <option value="ekstra" ${l.payrollTargetColumn !== 'tahfidz' ? 'selected' : ''}>Gaji Utama (Ekstra)</option>
            <option value="tahfidz" ${l.payrollTargetColumn === 'tahfidz' ? 'selected' : ''}>Gaji Utama (Tahfidz/HW)</option>
          </select>`
        : '<span class="badge badge-warning">Transfer Eksternal</span>';
      return `
        <tr data-eks-line="${this._esc(l.lineId)}">
          <td class="text-center">${idx + 1}</td>
          <td>
            <p class="pay-emp-name">${this._esc(l.personName)}</p>
            <p class="pay-emp-sub">${this._esc(roleLabels[l.roleType] || l.roleType)}</p>
          </td>
          <td>${this._esc(l.activityName)}</td>
          <td>${targetHtml}</td>
          <td class="text-right">
            <input type="number" min="0" step="5000" class="pay-inline-money" data-eks-field="ratePerSession" data-line-id="${this._esc(l.lineId)}" value="${l.ratePerSession}">
          </td>
          <td class="text-center">
            <input type="number" min="0" class="pay-inline-num" data-eks-field="sessions" data-line-id="${this._esc(l.lineId)}" value="${l.sessions}">
            <span class="pay-cell-sub">Otomatis: ${l.autoSessions || 0}</span>
          </td>
          <td class="text-center">
            <input type="number" min="0" class="pay-inline-num" data-eks-field="transportDays" data-line-id="${this._esc(l.lineId)}" value="${l.transportDays}">
            <span class="pay-cell-sub" data-eks-tr="${this._esc(l.lineId)}">${this._rp(l.transportTotal)}</span>
          </td>
          <td class="text-right">
            <input type="number" min="0" step="5000" class="pay-inline-money" data-eks-field="substituteHonor" data-line-id="${this._esc(l.lineId)}" value="${l.substituteHonor || 0}">
          </td>
          <td>
            <input type="text" class="pay-inline-text" data-eks-field="note" data-line-id="${this._esc(l.lineId)}" value="${this._esc(l.note || '')}" placeholder="Catatan / mengganti...">
          </td>
          <td class="text-right"><strong class="pay-net-val" data-eks-total="${this._esc(l.lineId)}">${this._rp(l.totalAmount)}</strong></td>
          <td class="action-cell">
            ${l.lineId.startsWith('MAN_')
              ? `<button type="button" class="btn btn-danger btn-sm" data-del-eks-line="${this._esc(l.lineId)}" title="Hapus Baris Tambahan"><i class="ph ph-trash"></i></button>`
              : `<div class="pay-actions-bar">
                  <button type="button" class="btn btn-outline btn-sm" data-zero-eks-line="${this._esc(l.lineId)}" title="Nol-kan Honor Bulan Ini (0 Sesi)"><i class="ph ph-prohibit"></i></button>
                  <button type="button" class="btn btn-outline btn-sm" data-reset-eks-line="${this._esc(l.lineId)}" title="Kembalikan ke Hitungan Otomatis (${l.autoSessions || 0} Sesi)"><i class="ph ph-arrow-counter-clockwise"></i></button>
                </div>`}
          </td>
        </tr>
      `;
    }).join('') : '<tr><td colspan="11" class="text-center text-muted">Belum ada penugasan Ko-Ekstrakurikuler. Tambahkan di tab Master Profil &amp; Eksternal.</td></tr>';
    return `
      ${this._renderPeriodHeader(ctx)}
      <div class="pay-kpi-grid">
        <div class="pay-kpi-card">
          <p class="pay-kpi-label">Masuk Gaji Utama (GTK &amp; Ummi)</p>
          <p class="pay-kpi-val" id="eks-kpi-internal">${this._rp(internalTotal)}</p>
          <p class="pay-kpi-sub">Otomatis masuk kolom Ekstra/Tahfidz</p>
        </div>
        <div class="pay-kpi-card">
          <p class="pay-kpi-label">Transfer Pembina Eksternal</p>
          <p class="pay-kpi-val" id="eks-kpi-external">${this._rp(externalTotal)}</p>
          <p class="pay-kpi-sub">Dibayarkan langsung ke pelatih eksternal</p>
        </div>
        <div class="pay-kpi-card pay-kpi-card--highlight">
          <p class="pay-kpi-label">Total Honor Ko-Ekskul</p>
          <p class="pay-kpi-val" id="eks-kpi-total">${this._rp(internalTotal + externalTotal)}</p>
          <p class="pay-kpi-sub">${lines.length} baris penugasan &amp; pengganti</p>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Rincian Pertemuan, Pendamping, Tahfidz Camp &amp; Pengganti</h3>
          <div class="pay-actions-bar">
            <button type="button" class="btn btn-outline btn-sm" id="btn-eks-add-manual"><i class="ph ph-plus"></i> Tambah Pengganti / Insidental</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-eks-sync-to-sheet"><i class="ph ph-arrows-left-right"></i> Simpan &amp; Sinkronkan ke Gaji Bulanan</button>
            <button type="button" class="btn btn-outline btn-sm" id="btn-eks-print"><i class="ph ph-printer"></i> Cetak Ko-Ekskul</button>
          </div>
        </div>
        <div class="pay-ekstra-box" id="eks-quick-add-box">
          <div class="form-group">
            <label>Penerima (GTK / Eksternal / Bebas)</label>
            <select id="eks-add-person" class="pay-select-sm">
              <option value="">-- Pilih GTK / Pembina --</option>
              <option value="__custom__">+ Ketik Nama Pengganti / Baru...</option>
              ${allPembina.map((p) => `<option value="${this._esc(p.id)}">${this._esc(p.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" id="eks-custom-name-wrap">
            <label>Nama Pengganti Insidental</label>
            <input type="text" id="eks-add-custom-name" class="pay-search-input" placeholder="Mis. Sandriya">
            <label class="pay-checkbox-inline"><input type="checkbox" id="eks-add-save-ext"> Simpan ke Master Eksternal</label>
          </div>
          <div class="form-group">
            <label>Kegiatan / Tugas</label>
            <input type="text" id="eks-add-activity" class="pay-search-input" placeholder="Mis. Clasmeeting / Pengganti">
          </div>
          <div class="form-group">
            <label>Tarif per Sesi (Rp)</label>
            <input type="number" id="eks-add-amount" class="pay-search-input" min="0" step="5000" value="${ctx.payrollConfig.rates.ekskulCoachRate}">
          </div>
          <div class="form-group">
            <label>Sesi</label>
            <input type="number" id="eks-add-sessions" class="pay-search-input" min="0" value="1">
          </div>
          <div class="form-group">
            <label>Hari Transport</label>
            <input type="number" id="eks-add-transport-days" class="pay-search-input" min="0" value="0">
          </div>
          <div class="form-group">
            <label>Masuk Kolom</label>
            <select id="eks-add-col" class="pay-select-sm">
              <option value="ekstra">Kolom Ekstra</option>
              <option value="tahfidz">Kolom Tahfidz / HW</option>
            </select>
          </div>
          <div class="form-group">
            <label>Catatan</label>
            <input type="text" id="eks-add-note" class="pay-search-input" placeholder="Mis. Mengganti Bu Lina">
          </div>
          <div class="form-group">
            <label>&nbsp;</label>
            <button type="button" class="btn btn-primary btn-sm" id="btn-eks-confirm-add"><i class="ph ph-plus-circle"></i> Tambahkan Baris</button>
          </div>
        </div>
        <div class="pay-table-wrap">
          <table class="pay-table">
            <thead>
              <tr>
                <th class="text-center">No</th>
                <th>Nama Pembina</th>
                <th>Kegiatan / Tugas</th>
                <th>Jalur Pembayaran</th>
                <th class="text-right">Tarif/Sesi</th>
                <th class="text-center">Hadir/Sesi</th>
                <th class="text-center">Hari Transport</th>
                <th class="text-right">Honor Pengganti</th>
                <th>Catatan</th>
                <th class="text-right">Total</th>
                <th class="text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  },
  _bindEkskulTab(container, ctx) {
    const reloadPeriod = async (nextKey) => {
      this._state.periodKey = nextKey;
      await this.render(container);
    };
    container.querySelector('#btn-pay-prev')?.addEventListener('click', () => reloadPeriod(this._shiftPeriod(ctx.periodKey, -1)));
    container.querySelector('#btn-pay-next')?.addEventListener('click', () => reloadPeriod(this._shiftPeriod(ctx.periodKey, 1)));
    container.querySelector('#pay-period-month')?.addEventListener('change', (e) => {
      if (e.target.value) reloadPeriod(e.target.value);
    });
    const quickBox = container.querySelector('#eks-quick-add-box');
    const customWrap = container.querySelector('#eks-custom-name-wrap');
    if (quickBox) quickBox.hidden = true;
    if (customWrap) customWrap.hidden = true;
    container.querySelector('#btn-eks-add-manual')?.addEventListener('click', () => {
      if (quickBox) quickBox.hidden = !quickBox.hidden;
    });
    const eksAddSel = container.querySelector('#eks-add-person');
    if (eksAddSel) {
      if (typeof AppConfig !== 'undefined' && AppConfig.attachSearchableSelect) {
        AppConfig.attachSearchableSelect(eksAddSel, { placeholder: 'Ketik nama GTK / pembina...' });
      }
      eksAddSel.addEventListener('change', (e) => {
        if (customWrap) customWrap.hidden = e.target.value !== '__custom__';
      });
    }
    container.querySelector('#btn-eks-confirm-add')?.addEventListener('click', async () => {
      const personVal = container.querySelector('#eks-add-person')?.value || '';
      const customName = container.querySelector('#eks-add-custom-name')?.value.trim() || '';
      const saveAsExt = Boolean(container.querySelector('#eks-add-save-ext')?.checked);
      const activityName = container.querySelector('#eks-add-activity')?.value.trim() || 'Honor Tambahan / Pengganti';
      const ratePerSession = Math.max(0, Number(container.querySelector('#eks-add-amount')?.value || 0));
      const sessions = Math.max(0, Number(container.querySelector('#eks-add-sessions')?.value || 1));
      const transportDays = Math.max(0, Number(container.querySelector('#eks-add-transport-days')?.value || 0));
      const payrollTargetColumn = container.querySelector('#eks-add-col')?.value === 'tahfidz' ? 'tahfidz' : 'ekstra';
      const noteText = container.querySelector('#eks-add-note')?.value.trim() || activityName;
      if (!personVal || (personVal === '__custom__' && !customName)) {
        alert('Pilih pembina atau ketik nama penerima insidental terlebih dahulu.');
        return;
      }
      let personId = personVal;
      let empId = personVal;
      let userId = '';
      let personName = customName;
      let isInternalMain = false;
      if (personVal === '__custom__') {
        if (saveAsExt) {
          const savedExt = await DB.saveExternalPayee(null, { name: customName, specialty: activityName, status: 'Aktif' });
          if (savedExt && savedExt.id) {
            personId = savedExt.id;
            empId = savedExt.id;
            personName = savedExt.name;
            ctx.payeesMap[savedExt.id] = savedExt;
          }
        } else {
          personId = `TEMP_${Date.now()}`;
          empId = personId;
        }
      } else {
        const ident = this._resolvePersonIdentity(personVal, ctx.maps, ctx.dirMap, ctx.usersMap);
        const prof = ctx.profilesMap[ident?.empId] || {};
        const grp = AppConfig.resolveEmployeeSalaryGroup(prof, ident?.employee || {}, ident?.user || null);
        personId = ident?.personId || personVal;
        empId = ident?.empId || personVal;
        userId = ident?.userId || '';
        personName = ident?.name || personVal;
        isInternalMain = !ident?.isExternal && (grp === 'gtk' || grp === 'ummi');
      }
      const honorTotal = sessions * ratePerSession;
      const transportRate = ctx.payrollConfig.rates.ekskulTransportRate;
      const transportTotal = transportDays * transportRate;
      this._state.ekstraRows.push({
        lineId: `MAN_${Date.now()}`,
        assignmentId: '',
        personId,
        empId,
        userId,
        personName,
        ekstraId: '',
        activityName,
        roleType: 'pengganti',
        payrollTargetColumn,
        isInternalMain,
        autoSessions: 0,
        sessions,
        ratePerSession,
        honorTotal,
        transportEligible: transportDays > 0,
        transportDays,
        transportRate,
        transportTotal,
        substituteHonor: 0,
        totalAmount: honorTotal + transportTotal,
        note: noteText
      });
      this._paint(container, ctx);
    });
    container.querySelectorAll('[data-del-eks-line]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._state.ekstraRows = this._state.ekstraRows.filter((l) => l.lineId !== btn.dataset.delEksLine);
        this._paint(container, ctx);
      });
    });
    const updateEkstraRowInputs = (line) => {
      const tr = container.querySelector(`tr[data-eks-line="${line.lineId}"]`);
      if (tr) {
        const sInp = tr.querySelector('[data-eks-field="sessions"]');
        const tInp = tr.querySelector('[data-eks-field="transportDays"]');
        const subInp = tr.querySelector('[data-eks-field="substituteHonor"]');
        if (sInp) sInp.value = line.sessions;
        if (tInp) tInp.value = line.transportDays;
        if (subInp) subInp.value = line.substituteHonor || 0;
      }
      const trEl = container.querySelector(`[data-eks-tr="${line.lineId}"]`);
      if (trEl) trEl.textContent = this._rp(line.transportTotal);
      const totEl = container.querySelector(`[data-eks-total="${line.lineId}"]`);
      if (totEl) totEl.textContent = this._rp(line.totalAmount);
    };
    const refreshEkstraKpis = () => {
      const intTot = this._state.ekstraRows.filter((l) => l.isInternalMain).reduce((a, b) => a + Number(b.totalAmount || 0), 0);
      const extTot = this._state.ekstraRows.filter((l) => !l.isInternalMain).reduce((a, b) => a + Number(b.totalAmount || 0), 0);
      const setTxt = (id, txt) => {
        const el = container.querySelector(id);
        if (el) el.textContent = txt;
      };
      setTxt('#eks-kpi-internal', this._rp(intTot));
      setTxt('#eks-kpi-external', this._rp(extTot));
      setTxt('#eks-kpi-total', this._rp(intTot + extTot));
    };
    container.querySelectorAll('[data-zero-eks-line]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const line = this._state.ekstraRows.find((x) => x.lineId === btn.dataset.zeroEksLine);
        if (!line) return;
        line.sessions = 0;
        line.transportDays = 0;
        line.substituteHonor = 0;
        line.honorTotal = 0;
        line.transportTotal = 0;
        line.totalAmount = 0;
        updateEkstraRowInputs(line);
        refreshEkstraKpis();
      });
    });
    container.querySelectorAll('[data-reset-eks-line]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const line = this._state.ekstraRows.find((x) => x.lineId === btn.dataset.resetEksLine);
        if (!line) return;
        const autoSess = Number(line.autoSessions || 0);
        const asg = line.assignmentId ? (ctx.ekstraAssignMap[line.assignmentId] || {}) : {};
        line.sessions = autoSess > 0 ? autoSess : Number(asg.defaultSessions || (line.lineId.startsWith('SUB_') ? 1 : 0));
        line.transportDays = (asg.transportEligible || line.transportEligible) ? line.sessions : 0;
        line.honorTotal = line.sessions * Number(line.ratePerSession || 0);
        line.transportTotal = line.transportDays * Number(line.transportRate || ctx.payrollConfig.rates.ekskulTransportRate || 0);
        line.totalAmount = line.honorTotal + line.transportTotal + Number(line.substituteHonor || 0);
        updateEkstraRowInputs(line);
        refreshEkstraKpis();
      });
    });
    container.querySelectorAll('[data-eks-field]').forEach((inp) => {
      const eventName = inp.tagName === 'SELECT' ? 'change' : 'input';
      inp.addEventListener(eventName, () => {
        const line = this._state.ekstraRows.find((x) => x.lineId === inp.dataset.lineId);
        if (!line) return;
        const field = inp.dataset.eksField;
        if (field === 'note') {
          line.note = inp.value;
          return;
        }
        if (field === 'payrollTargetColumn') {
          line.payrollTargetColumn = inp.value === 'tahfidz' ? 'tahfidz' : 'ekstra';
          return;
        }
        line[field] = Math.max(0, Number(inp.value || 0));
        if (field === 'transportDays' && line.transportDays > 0) {
          line.transportEligible = true;
        }
        line.honorTotal = line.sessions * line.ratePerSession;
        line.transportTotal = line.transportDays * (line.transportRate || ctx.payrollConfig.rates.ekskulTransportRate);
        line.totalAmount = line.honorTotal + line.transportTotal + Number(line.substituteHonor || 0);
        const trEl = container.querySelector(`[data-eks-tr="${line.lineId}"]`);
        if (trEl) trEl.textContent = this._rp(line.transportTotal);
        const totEl = container.querySelector(`[data-eks-total="${line.lineId}"]`);
        if (totEl) totEl.textContent = this._rp(line.totalAmount);
        refreshEkstraKpis();
      });
    });
    container.querySelector('#btn-eks-sync-to-sheet')?.addEventListener('click', async () => {
      const byEmp = {};
      this._state.ekstraRows.filter((l) => l.isInternalMain).forEach((l) => {
        if (!byEmp[l.empId]) byEmp[l.empId] = { ekstraTotal: 0, tahfidzTotal: 0 };
        if (l.payrollTargetColumn === 'tahfidz') byEmp[l.empId].tahfidzTotal += Number(l.totalAmount || 0);
        else byEmp[l.empId].ekstraTotal += Number(l.totalAmount || 0);
      });
      Object.values(this._state.draftRows).forEach((row) => {
        const s = byEmp[row.empId] || { ekstraTotal: 0, tahfidzTotal: 0 };
        row.ekstraSummary = s;
        row.ekstraHonor = s.ekstraTotal;
        row.tahfidzHonor = s.tahfidzTotal;
        this._recalcDraftRow(row.empId, ctx);
      });
      const extRows = this._buildExternalSalaryRecords(ctx, ctx.periodMeta?.status || 'Draft');
      const mainRows = Object.values(this._state.draftRows).map((r) => ({ ...r }));
      await DB.savePayrollBatch(ctx.periodKey, [...mainRows, ...extRows], {
        monthLabel: ctx.cutoff.monthLabel,
        cutoffStart: ctx.cutoff.startStr,
        cutoffEnd: ctx.cutoff.endStr,
        ekstraLines: this._state.ekstraRows
      });
      if (App.showToast) App.showToast('Honor Ko-Ekskul & Pembina Eksternal tersinkron ke gaji periode ini.', 'success');
      this._state.activeTab = 'sheet';
      await this.render(container);
    });
    container.querySelector('#btn-eks-print')?.addEventListener('click', () => this._printEkskulRecap(ctx));
  },
  _renderProfilesTab(ctx) {
    const dirList = DB.toArray(ctx.dirMap)
      .filter((d) => d.status !== 'Nonaktif')
      .sort((a, b) => AppConfig.compareGtkHierarchy(a, b, ctx.usersMap));
    const pf = this._state.profileFilter;
    const pq = String(this._state.profileSearch || '').toLowerCase().trim();
    const filteredDir = dirList.filter((d) => {
      const p = ctx.profilesMap[d.id];
      const u = d.userId ? ctx.usersMap[d.userId] : null;
      const eff = AppConfig.resolvePayrollProfileDefaults(p || {}, d, u, ctx.payrollConfig);
      const grp = eff.salaryGroup;
      if (pf === 'missing' && eff.isHrComplete) return false;
      if ((pf === 'gtk' || pf === 'ummi' || pf === 'ekskul') && grp !== pf) return false;
      if (pq && !`${d.name || ''} ${d.position || ''} ${d.structuralAmanah || ''} ${eff.golongan || ''}`.toLowerCase().includes(pq)) return false;
      return true;
    });
    const profileRows = filteredDir.map((d, idx) => {
      const p = ctx.profilesMap[d.id] || {};
      const u = d.userId ? ctx.usersMap[d.userId] : null;
      const eff = AppConfig.resolvePayrollProfileDefaults(p, d, u, ctx.payrollConfig);
      const grp = eff.salaryGroup;
      const fam = (eff.spouseCount * ctx.payrollConfig.rates.spouseAllowance) + (eff.childCount * ctx.payrollConfig.rates.childAllowance);
      const hrBadge = !eff.isHrComplete && grp !== 'ekskul'
        ? '<span class="badge badge-warning">Lengkapi Golongan (Personalia)</span>'
        : '<span class="badge badge-success">Sumber Personalia</span>';
      return `
        <tr>
          <td class="text-center">${idx + 1}</td>
          <td>
            <p class="pay-emp-name">${this._esc(d.name)}</p>
            <p class="pay-emp-sub">${this._esc(d.structuralAmanah || d.position || '-')} · ${this._esc(grp.toUpperCase())}</p>
          </td>
          <td class="text-center">${this._esc(eff.golongan || '-')}</td>
          <td class="text-right">${this._rp(eff.functionalSalary)}</td>
          <td class="text-right">${this._rp(eff.structuralSalary)}</td>
          <td class="text-center">${eff.maxTeachingLoad} / ${eff.actualTeachingLoad}</td>
          <td class="text-right">${this._rp(fam)}</td>
          <td class="text-right">${this._rp(eff.bpjsDeduction)}</td>
          <td class="text-center">${eff.uigEligible === false ? '<span class="badge badge-outline">Tidak</span>' : '<span class="badge badge-success">Ya</span>'}</td>
          <td class="text-center">${hrBadge}</td>
          <td class="action-cell">
            <button type="button" class="btn btn-outline btn-sm" data-edit-profile="${this._esc(d.id)}"><i class="ph ph-bank"></i> Rekening &amp; Potongan</button>
          </td>
        </tr>
      `;
    }).join('');
    const extList = DB.toArray(ctx.payeesMap).sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'id'));
    const extRows = extList.length ? extList.map((e, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td><strong>${this._esc(e.name)}</strong></td>
        <td>${this._esc(e.specialty || '-')}</td>
        <td>${this._esc(e.phone || '-')}</td>
        <td>${this._esc([e.bankName, e.bankAccount].filter(Boolean).join(' · ') || '-')}</td>
        <td class="text-center"><span class="badge ${e.status === 'Nonaktif' ? 'badge-danger' : 'badge-success'}">${this._esc(e.status || 'Aktif')}</span></td>
        <td class="action-cell">
          <button type="button" class="btn btn-outline btn-sm" data-edit-ext="${this._esc(e.id)}"><i class="ph ph-pencil-simple"></i></button>
          <button type="button" class="btn btn-danger btn-sm" data-del-ext="${this._esc(e.id)}"><i class="ph ph-trash"></i></button>
        </td>
      </tr>
    `).join('') : '<tr><td colspan="7" class="text-center text-muted">Belum ada pembina eksternal non-GTK terdaftar.</td></tr>';
    const asgList = DB.toArray(ctx.ekstraAssignMap).sort((a, b) => Number(a.orderIndex ?? 999) - Number(b.orderIndex ?? 999));
    const asgRows = asgList.length ? asgList.map((a, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td><strong>${this._esc(a.personName || a.personId)}</strong></td>
        <td>${this._esc(a.activityName || a.ekstraId || '-')}</td>
        <td>${this._esc(a.roleType || 'pembina')}</td>
        <td class="text-right">${this._rp(a.ratePerSession)}</td>
        <td class="text-center">${a.transportEligible ? '<span class="badge badge-success">Ya</span>' : '<span class="badge badge-outline">Tidak</span>'}</td>
        <td class="text-center">${a.payrollTargetColumn === 'tahfidz' ? 'Tahfidz / HW' : 'Ekstra'}</td>
        <td class="action-cell">
          <button type="button" class="btn btn-outline btn-sm" data-edit-asg="${this._esc(a.id)}"><i class="ph ph-pencil-simple"></i></button>
          <button type="button" class="btn btn-danger btn-sm" data-del-asg="${this._esc(a.id)}"><i class="ph ph-trash"></i></button>
        </td>
      </tr>
    `).join('') : '<tr><td colspan="8" class="text-center text-muted">Belum ada penugasan Ko-Ekskul.</td></tr>';
    return `
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Master Finansial, Rekening &amp; Potongan Pegawai (${filteredDir.length})</h3>
          <div class="pay-actions-bar">
            <input type="search" id="pay-prof-search" class="pay-search-input" placeholder="Cari nama pegawai / golongan..." value="${this._esc(this._state.profileSearch)}">
            <select id="pay-prof-filter" class="pay-select-sm">
              <option value="all" ${pf === 'all' ? 'selected' : ''}>Semua Pegawai Aktif</option>
              <option value="gtk" ${pf === 'gtk' ? 'selected' : ''}>GTK &amp; Tendik</option>
              <option value="ummi" ${pf === 'ummi' ? 'selected' : ''}>Guru BTQ Ummi</option>
              <option value="ekskul" ${pf === 'ekskul' ? 'selected' : ''}>Pembina Ekskul</option>
              <option value="missing" ${pf === 'missing' ? 'selected' : ''}>Belum Ada Golongan di Personalia</option>
            </select>
          </div>
        </div>
        <div class="pay-table-wrap">
          <table class="pay-table">
            <thead>
              <tr>
                <th class="text-center">No</th>
                <th>Nama &amp; Kelompok</th>
                <th class="text-center">Gol</th>
                <th class="text-right">Gaji Fungsional</th>
                <th class="text-right">Gaji Struktural</th>
                <th class="text-center">Beban Maks / Ajar</th>
                <th class="text-right">T. Keluarga</th>
                <th class="text-right">BPJS</th>
                <th class="text-center">UIG</th>
                <th class="text-center">Profil</th>
                <th class="text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>${profileRows}</tbody>
          </table>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Master Pembina &amp; Penerima Eksternal Non-GTK (${extList.length})</h3>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-ext-payee"><i class="ph ph-plus"></i> Tambah Pembina Eksternal</button>
        </div>
        <div class="pay-table-wrap">
          <table class="pay-table">
            <thead>
              <tr>
                <th class="text-center">No</th>
                <th>Nama Penerima</th>
                <th>Bidang / Ekskul</th>
                <th>No. HP</th>
                <th>Rekening Bank</th>
                <th class="text-center">Status</th>
                <th class="text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>${extRows}</tbody>
          </table>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Pemetaan Penugasan &amp; Tarif Ko-Ekstrakurikuler (${asgList.length})</h3>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-ekstra-asg"><i class="ph ph-plus"></i> Tambah Penugasan Ekskul</button>
        </div>
        <div class="pay-table-wrap">
          <table class="pay-table">
            <thead>
              <tr>
                <th class="text-center">No</th>
                <th>Nama Pembina</th>
                <th>Cabang / Kegiatan</th>
                <th>Peran</th>
                <th class="text-right">Tarif/Sesi</th>
                <th class="text-center">Transport Ekskul</th>
                <th class="text-center">Kolom Gaji</th>
                <th class="text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>${asgRows}</tbody>
          </table>
        </div>
      </div>
    `;
  },
  _bindProfilesTab(container, ctx) {
    container.querySelector('#pay-prof-search')?.addEventListener('input', (e) => {
      this._state.profileSearch = e.target.value;
      this._paint(container, ctx);
    });
    container.querySelector('#pay-prof-filter')?.addEventListener('change', (e) => {
      this._state.profileFilter = e.target.value;
      this._paint(container, ctx);
    });
    container.querySelectorAll('[data-edit-profile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const emp = ctx.dirMap[btn.dataset.editProfile];
        if (emp) this._openProfileModal(container, ctx, emp);
      });
    });
    container.querySelector('#btn-add-ext-payee')?.addEventListener('click', () => this._openExternalPayeeModal(container, ctx, null));
    container.querySelectorAll('[data-edit-ext]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ext = ctx.payeesMap[btn.dataset.editExt];
        if (ext) this._openExternalPayeeModal(container, ctx, ext);
      });
    });
    container.querySelectorAll('[data-del-ext]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Hapus data pembina eksternal ini?')) return;
        await DB.deleteExternalPayee(btn.dataset.delExt);
        await this.render(container);
      });
    });
    container.querySelector('#btn-add-ekstra-asg')?.addEventListener('click', () => this._openEkstraAssignmentModal(container, ctx, null));
    container.querySelectorAll('[data-edit-asg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const asg = ctx.ekstraAssignMap[btn.dataset.editAsg];
        if (asg) this._openEkstraAssignmentModal(container, ctx, asg);
      });
    });
    container.querySelectorAll('[data-del-asg]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Hapus penugasan Ko-Ekstrakurikuler ini?')) return;
        await DB.deleteEkstraAssignment(btn.dataset.delAsg);
        await this.render(container);
      });
    });
  },
  _renderConfigTab(ctx) {
    const c = AppConfig.normalizePayrollConfig(ctx.payrollConfig || {});
    const r = c.rates;
    const bku = c.bkuAccount;
    const gradeRowsHtml = c.gradePresets.map((g, idx) => `
      <tr data-grade-row="${idx}" data-grade-id="${this._esc(g.id)}">
        <td class="text-center">${idx + 1}</td>
        <td>
          <select class="pay-inline-select" data-gp-field="group">
            <option value="gtk" ${g.group !== 'ummi' ? 'selected' : ''}>GTK &amp; Tendik</option>
            <option value="ummi" ${g.group === 'ummi' ? 'selected' : ''}>Guru Ummi</option>
          </select>
        </td>
        <td><input type="text" class="pay-preset-input" data-gp-field="grade" value="${this._esc(g.grade)}"></td>
        <td><input type="text" class="pay-preset-input" data-gp-field="label" value="${this._esc(g.label)}"></td>
        <td><input type="number" min="0" step="50000" class="pay-preset-num" data-gp-field="defaultFunctionalSalary" value="${g.defaultFunctionalSalary}"></td>
        <td><input type="number" min="0" class="pay-preset-num" data-gp-field="defaultMaxLoad" value="${g.defaultMaxLoad}"></td>
        <td class="action-cell"><button type="button" class="btn btn-danger btn-sm" data-del-grade-row title="Hapus Preset"><i class="ph ph-trash"></i></button></td>
      </tr>
    `).join('');
    const structRowsHtml = c.structuralPresets.map((s, idx) => `
      <tr data-struct-row="${idx}" data-struct-id="${this._esc(s.id)}">
        <td class="text-center">${idx + 1}</td>
        <td><input type="text" class="pay-preset-input" data-sp-field="label" value="${this._esc(s.label)}"></td>
        <td><input type="number" min="0" step="50000" class="pay-preset-num" data-sp-field="defaultStructuralSalary" value="${s.defaultStructuralSalary}"></td>
        <td><input type="number" min="0" class="pay-preset-num" data-sp-field="defaultMaxLoad" value="${s.defaultMaxLoad}"></td>
        <td class="action-cell"><button type="button" class="btn btn-danger btn-sm" data-del-struct-row title="Hapus Preset"><i class="ph ph-trash"></i></button></td>
      </tr>
    `).join('');
    return `
      <form id="form-payroll-config" class="pay-shell">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Tarif Dasar Gaji, Tunjangan &amp; Potongan</h3>
            <button type="submit" class="btn btn-primary btn-sm"><i class="ph ph-floppy-disk"></i> Simpan Konfigurasi</button>
          </div>
          <div class="pay-config-grid">
            <div class="form-group"><label>Tarif Transport per Hari Hadir (Rp)</label><input type="number" min="0" id="cfg-transportPerDay" value="${r.transportPerDay}"></div>
            <div class="form-group"><label>Tarif Tepat Waktu per Hari (Rp)</label><input type="number" min="0" id="cfg-onTimePerDay" value="${r.onTimePerDay}"></div>
            <div class="form-group"><label>Tunjangan Kesehatan Bulanan (Rp)</label><input type="number" min="0" id="cfg-healthAllowance" value="${r.healthAllowance}"></div>
            <div class="form-group"><label>Tunjangan Suami / Istri (Rp)</label><input type="number" min="0" id="cfg-spouseAllowance" value="${r.spouseAllowance}"></div>
            <div class="form-group"><label>Tunjangan Anak (Rp)</label><input type="number" min="0" id="cfg-childAllowance" value="${r.childAllowance}"></div>
            <div class="form-group"><label>Persentase Potongan UIG (%)</label><input type="number" min="0" max="100" step="0.1" id="cfg-uigPercent" value="${r.uigPercent}"></div>
            <div class="form-group"><label>Tarif Kelebihan Beban per JP (Rp)</label><input type="number" min="0" id="cfg-overloadPerHour" value="${r.overloadPerHour}"></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Tarif Honor Ko-Ekstrakurikuler &amp; Kegiatan</h3></div>
          <div class="pay-config-grid">
            <div class="form-group"><label>Honor Pembina Ekskul per Sesi (Rp)</label><input type="number" min="0" id="cfg-ekskulCoachRate" value="${r.ekskulCoachRate}"></div>
            <div class="form-group"><label>Honor Pendamping Ekskul per Sesi (Rp)</label><input type="number" min="0" id="cfg-ekskulCompanionRate" value="${r.ekskulCompanionRate}"></div>
            <div class="form-group"><label>Honor HW / Tahfidz Reguler per Sesi (Rp)</label><input type="number" min="0" id="cfg-ekskulTahfidzRate" value="${r.ekskulTahfidzRate}"></div>
            <div class="form-group"><label>Honor Tahfidz Camp Koord/Pembina (Rp)</label><input type="number" min="0" id="cfg-ekskulTahfidzCampLeaderRate" value="${r.ekskulTahfidzCampLeaderRate}"></div>
            <div class="form-group"><label>Honor Tahfidz Camp Pendamping (Rp)</label><input type="number" min="0" id="cfg-ekskulTahfidzCampStaffRate" value="${r.ekskulTahfidzCampStaffRate}"></div>
            <div class="form-group"><label>Transport Ko-Ekstrakurikuler per Hari (Rp)</label><input type="number" min="0" id="cfg-ekskulTransportRate" value="${r.ekskulTransportRate}"></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Master Preset Golongan &amp; Gaji Fungsional (${c.gradePresets.length})</h3>
            <button type="button" class="btn btn-outline btn-sm" id="btn-cfg-add-grade"><i class="ph ph-plus"></i> Tambah Preset Golongan</button>
          </div>
          <div class="pay-table-wrap">
            <table class="pay-table" id="cfg-grade-table">
              <thead>
                <tr>
                  <th class="text-center">No</th>
                  <th>Kelompok</th>
                  <th>Golongan</th>
                  <th>Label Preset</th>
                  <th class="text-right">Gaji Fungsional (Rp)</th>
                  <th class="text-right">Beban Maks (JP)</th>
                  <th class="text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>${gradeRowsHtml}</tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Master Preset Jabatan Struktural / Amanah (${c.structuralPresets.length})</h3>
            <button type="button" class="btn btn-outline btn-sm" id="btn-cfg-add-struct"><i class="ph ph-plus"></i> Tambah Preset Struktural</button>
          </div>
          <div class="pay-table-wrap">
            <table class="pay-table" id="cfg-struct-table">
              <thead>
                <tr>
                  <th class="text-center">No</th>
                  <th>Label Amanah / Jabatan</th>
                  <th class="text-right">Gaji Struktural (Rp)</th>
                  <th class="text-right">Beban Maks (JP)</th>
                  <th class="text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>${structRowsHtml}</tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Akun Otomatis Buku Kas Umum (Arus Kas)</h3></div>
          <div class="pay-config-grid">
            <div class="form-group"><label>Kategori Arus Kas</label><input type="text" id="cfg-bku-category" value="${this._esc(bku.category)}"></div>
            <div class="form-group"><label>Kode Akun Beban</label><input type="text" id="cfg-bku-code" value="${this._esc(bku.accountCode)}"></div>
            <div class="form-group"><label>Nama Akun Beban</label><input type="text" id="cfg-bku-name" value="${this._esc(bku.accountName)}"></div>
            <div class="form-group"><label>Metode Pembayaran Default</label><input type="text" id="cfg-bku-method" value="${this._esc(bku.method)}"></div>
          </div>
        </div>
      </form>
    `;
  },
  _bindConfigTab(container, ctx) {
    const form = container.querySelector('#form-payroll-config');
    if (!form) return;
    const renumberRows = (tbodySelector) => {
      container.querySelectorAll(`${tbodySelector} tr`).forEach((tr, idx) => {
        const firstTd = tr.querySelector('td');
        if (firstTd) firstTd.textContent = String(idx + 1);
      });
    };
    const bindRowDelete = (tr, tbodySelector) => {
      tr.querySelector('[data-del-grade-row], [data-del-struct-row]')?.addEventListener('click', () => {
        tr.remove();
        renumberRows(tbodySelector);
      });
    };
    container.querySelectorAll('#cfg-grade-table tbody tr').forEach((tr) => bindRowDelete(tr, '#cfg-grade-table tbody'));
    container.querySelectorAll('#cfg-struct-table tbody tr').forEach((tr) => bindRowDelete(tr, '#cfg-struct-table tbody'));
    container.querySelector('#btn-cfg-add-grade')?.addEventListener('click', () => {
      const tbody = container.querySelector('#cfg-grade-table tbody');
      if (!tbody) return;
      const idx = tbody.querySelectorAll('tr').length;
      const tr = document.createElement('tr');
      tr.dataset.gradeId = `grade_custom_${Date.now()}`;
      tr.innerHTML = `
        <td class="text-center">${idx + 1}</td>
        <td><select class="pay-inline-select" data-gp-field="group"><option value="gtk" selected>GTK &amp; Tendik</option><option value="ummi">Guru Ummi</option></select></td>
        <td><input type="text" class="pay-preset-input" data-gp-field="grade" placeholder="Mis. III/b"></td>
        <td><input type="text" class="pay-preset-input" data-gp-field="label" placeholder="Mis. III/b Baru"></td>
        <td><input type="number" min="0" step="50000" class="pay-preset-num" data-gp-field="defaultFunctionalSalary" value="0"></td>
        <td><input type="number" min="0" class="pay-preset-num" data-gp-field="defaultMaxLoad" value="20"></td>
        <td class="action-cell"><button type="button" class="btn btn-danger btn-sm" data-del-grade-row title="Hapus Preset"><i class="ph ph-trash"></i></button></td>
      `;
      tbody.appendChild(tr);
      bindRowDelete(tr, '#cfg-grade-table tbody');
    });
    container.querySelector('#btn-cfg-add-struct')?.addEventListener('click', () => {
      const tbody = container.querySelector('#cfg-struct-table tbody');
      if (!tbody) return;
      const idx = tbody.querySelectorAll('tr').length;
      const tr = document.createElement('tr');
      tr.dataset.structId = `str_custom_${Date.now()}`;
      tr.innerHTML = `
        <td class="text-center">${idx + 1}</td>
        <td><input type="text" class="pay-preset-input" data-sp-field="label" placeholder="Mis. Koordinator Tim"></td>
        <td><input type="number" min="0" step="50000" class="pay-preset-num" data-sp-field="defaultStructuralSalary" value="0"></td>
        <td><input type="number" min="0" class="pay-preset-num" data-sp-field="defaultMaxLoad" value="18"></td>
        <td class="action-cell"><button type="button" class="btn btn-danger btn-sm" data-del-struct-row title="Hapus Preset"><i class="ph ph-trash"></i></button></td>
      `;
      tbody.appendChild(tr);
      bindRowDelete(tr, '#cfg-struct-table tbody');
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const numVal = (id) => Math.max(0, Number(container.querySelector(id)?.value || 0));
      const strVal = (id) => String(container.querySelector(id)?.value || '').trim();
      const gradePresets = [];
      container.querySelectorAll('#cfg-grade-table tbody tr').forEach((tr, idx) => {
        const grade = String(tr.querySelector('[data-gp-field="grade"]')?.value || '').trim();
        const label = String(tr.querySelector('[data-gp-field="label"]')?.value || '').trim();
        if (!grade && !label) return;
        gradePresets.push({
          id: tr.dataset.gradeId || `grade_${idx}`,
          group: tr.querySelector('[data-gp-field="group"]')?.value === 'ummi' ? 'ummi' : 'gtk',
          grade: grade || label,
          label: label || grade,
          defaultFunctionalSalary: Math.max(0, Number(tr.querySelector('[data-gp-field="defaultFunctionalSalary"]')?.value || 0)),
          defaultMaxLoad: Math.max(0, Number(tr.querySelector('[data-gp-field="defaultMaxLoad"]')?.value || 0))
        });
      });
      const structuralPresets = [];
      container.querySelectorAll('#cfg-struct-table tbody tr').forEach((tr, idx) => {
        const label = String(tr.querySelector('[data-sp-field="label"]')?.value || '').trim();
        if (!label) return;
        structuralPresets.push({
          id: tr.dataset.structId || `str_${idx}`,
          label,
          defaultStructuralSalary: Math.max(0, Number(tr.querySelector('[data-sp-field="defaultStructuralSalary"]')?.value || 0)),
          defaultMaxLoad: Math.max(0, Number(tr.querySelector('[data-sp-field="defaultMaxLoad"]')?.value || 0))
        });
      });
      const nextCfg = {
        ...ctx.payrollConfig,
        rates: {
          transportPerDay: numVal('#cfg-transportPerDay'),
          onTimePerDay: numVal('#cfg-onTimePerDay'),
          healthAllowance: numVal('#cfg-healthAllowance'),
          spouseAllowance: numVal('#cfg-spouseAllowance'),
          childAllowance: numVal('#cfg-childAllowance'),
          uigPercent: numVal('#cfg-uigPercent'),
          overloadPerHour: numVal('#cfg-overloadPerHour'),
          ekskulCoachRate: numVal('#cfg-ekskulCoachRate'),
          ekskulCompanionRate: numVal('#cfg-ekskulCompanionRate'),
          ekskulTahfidzRate: numVal('#cfg-ekskulTahfidzRate'),
          ekskulTahfidzCampLeaderRate: numVal('#cfg-ekskulTahfidzCampLeaderRate'),
          ekskulTahfidzCampStaffRate: numVal('#cfg-ekskulTahfidzCampStaffRate'),
          ekskulTransportRate: numVal('#cfg-ekskulTransportRate')
        },
        gradePresets,
        structuralPresets,
        bkuAccount: {
          category: strVal('#cfg-bku-category'),
          accountCode: strVal('#cfg-bku-code'),
          accountName: strVal('#cfg-bku-name'),
          method: strVal('#cfg-bku-method')
        }
      };
      await DB.savePayrollConfig(nextCfg);
      if (App.showToast) App.showToast('Konfigurasi tarif, preset golongan & struktural berhasil disimpan.', 'success');
      await this.render(container);
    });
  },
  _openProfileModal(container, ctx, emp) {
    const host = container.querySelector('#pay-modal-host');
    if (!host) return;
    const prof = ctx.profilesMap[emp.id] || {};
    const user = emp.userId ? ctx.usersMap[emp.userId] : null;
    const c = AppConfig.normalizePayrollConfig(ctx.payrollConfig || {});
    const eff = AppConfig.resolvePayrollProfileDefaults(prof, emp, user, c);
    const grpLabel = eff.salaryGroup === 'ummi' ? 'Guru BTQ Ummi' : (eff.salaryGroup === 'ekskul' ? 'Pembina Ekskul Khusus' : 'GTK & Tendik');
    const golText = eff.matchedGradePresetLabel ? `${eff.matchedGradePresetLabel} (${eff.golongan})` : (eff.golongan || '-');
    const strText = eff.matchedStructPresetLabel ? `${eff.matchedStructPresetLabel}${eff.structuralRoleLabel && eff.structuralRoleLabel !== eff.matchedStructPresetLabel ? ` · ${eff.structuralRoleLabel}` : ''}` : (eff.structuralRoleLabel || '-');
    const famText = `${eff.spouseCount > 0 ? 'Menikah' : 'Belum Menikah'}${eff.childCount > 0 ? `, ${eff.childCount} Anak` : ''}`;
    host.innerHTML = `
      <div class="modal-overlay active" id="modal-pay-profile">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3 class="modal-title">Pengaturan Keuangan &amp; Rekening — ${this._esc(emp.name)}</h3>
            <button type="button" class="btn-icon" id="close-pay-prof"><i class="ph ph-x"></i></button>
          </div>
          <form id="form-pay-prof">
            <div class="modal-body">
              <div class="pay-hr-readonly-box">
                <div class="pay-hr-readonly-head">
                  <span><i class="ph ph-lock-key"></i> Data Kepegawaian Satu Pintu (Sumber: Personalia)</span>
                  <span class="badge ${eff.isHrComplete ? 'badge-success' : 'badge-warning'}">${eff.isHrComplete ? 'Tersinkron Otomatis' : 'Golongan Belum Diisi Personalia'}</span>
                </div>
                <div class="pay-hr-readonly-grid">
                  <div class="pay-hr-readonly-item"><span class="pay-hr-readonly-label">Kelompok</span><span class="pay-hr-readonly-val">${this._esc(grpLabel)}</span></div>
                  <div class="pay-hr-readonly-item"><span class="pay-hr-readonly-label">Skala &amp; Golongan</span><span class="pay-hr-readonly-val">${this._esc(golText)} (${this._rp(eff.functionalSalary)})</span></div>
                  <div class="pay-hr-readonly-item"><span class="pay-hr-readonly-label">Amanah Struktural</span><span class="pay-hr-readonly-val">${this._esc(strText)} (${this._rp(eff.structuralSalary)})</span></div>
                  <div class="pay-hr-readonly-item"><span class="pay-hr-readonly-label">Beban Mengajar (Maks / Aktual)</span><span class="pay-hr-readonly-val">${eff.maxTeachingLoad} / ${eff.actualTeachingLoad} JP</span></div>
                  <div class="pay-hr-readonly-item"><span class="pay-hr-readonly-label">Status Keluarga</span><span class="pay-hr-readonly-val">${this._esc(famText)}</span></div>
                </div>
                <p class="pay-hr-readonly-note">Perubahan pangkat, golongan, amanah struktural, beban mengajar (JP), dan keluarga dilakukan satu pintu oleh Personalia pada menu <strong>Data Kepegawaian</strong>. Keuangan hanya mengatur tarif skala serta rekening &amp; potongan di bawah ini.</p>
              </div>
              <div class="pay-modal-grid">
                <div class="form-group">
                  <label>Potongan BPJS Bulanan (Rp)</label>
                  <input type="number" min="0" id="prof-bpjsDeduction" value="${eff.bpjsDeduction}">
                </div>
                <div class="form-group">
                  <label>Angsuran Rutin Default (Rp)</label>
                  <input type="number" min="0" id="prof-defaultInstallment" value="${eff.defaultInstallment}">
                </div>
                <div class="form-group">
                  <label>Nama Bank</label>
                  <input type="text" id="prof-bankName" value="${this._esc(prof.bankName || '')}" placeholder="Contoh: BSI / Bank Jatim">
                </div>
                <div class="form-group">
                  <label>Nomor Rekening</label>
                  <input type="text" id="prof-bankAccount" value="${this._esc(prof.bankAccount || '')}">
                </div>
              </div>
              <div class="pay-check-row">
                <label class="pay-check-label"><input type="checkbox" id="prof-healthEligible" ${eff.healthEligible ? 'checked' : ''}> Dapat T. Kesehatan</label>
                <label class="pay-check-label"><input type="checkbox" id="prof-transportEligible" ${eff.transportEligible ? 'checked' : ''}> Dapat Transport Harian</label>
                <label class="pay-check-label"><input type="checkbox" id="prof-onTimeEligible" ${eff.onTimeEligible ? 'checked' : ''}> Dapat T. Tepat Waktu</label>
                <label class="pay-check-label"><input type="checkbox" id="prof-uigEligible" ${eff.uigEligible ? 'checked' : ''}> Potong UIG (${c.rates.uigPercent}%)</label>
                <label class="pay-check-label"><input type="checkbox" id="prof-payrollActive" ${prof.payrollActive !== false ? 'checked' : ''}> Aktif di Penggajian Bulanan</label>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="cancel-pay-prof">Batal</button>
              <button type="submit" class="btn btn-primary"><i class="ph ph-floppy-disk"></i> Simpan Data Keuangan</button>
            </div>
          </form>
        </div>
      </div>
    `;
    const close = () => { host.innerHTML = ''; };
    host.querySelector('#close-pay-prof')?.addEventListener('click', close);
    host.querySelector('#cancel-pay-prof')?.addEventListener('click', close);
    host.querySelector('#form-pay-prof')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await DB.savePayrollProfile(emp.id, {
        userId: emp.userId || '',
        bpjsDeduction: Number(host.querySelector('#prof-bpjsDeduction').value || 0),
        defaultInstallment: Number(host.querySelector('#prof-defaultInstallment').value || 0),
        bankName: host.querySelector('#prof-bankName').value.trim(),
        bankAccount: host.querySelector('#prof-bankAccount').value.trim(),
        healthEligible: host.querySelector('#prof-healthEligible').checked,
        transportEligible: host.querySelector('#prof-transportEligible').checked,
        onTimeEligible: host.querySelector('#prof-onTimeEligible').checked,
        uigEligible: host.querySelector('#prof-uigEligible').checked,
        payrollActive: host.querySelector('#prof-payrollActive').checked
      });
      close();
      if (App.showToast) App.showToast(`Pengaturan keuangan ${emp.name} diperbarui.`, 'success');
      await this.render(container);
    });
  },
  _openExternalPayeeModal(container, ctx, ext) {
    const host = container.querySelector('#pay-modal-host');
    if (!host) return;
    host.innerHTML = `
      <div class="modal-overlay active" id="modal-ext-payee">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title">${ext ? 'Edit' : 'Tambah'} Pembina Eksternal Non-GTK</h3>
            <button type="button" class="btn-icon" id="close-ext-payee"><i class="ph ph-x"></i></button>
          </div>
          <form id="form-ext-payee">
            <div class="modal-body">
              <div class="form-group"><label>Nama Lengkap</label><input type="text" id="ext-name" required value="${this._esc(ext?.name || '')}"></div>
              <div class="form-group"><label>Bidang / Ekskul</label><input type="text" id="ext-specialty" value="${this._esc(ext?.specialty || '')}" placeholder="Contoh: Pembina Futsal"></div>
              <div class="form-group"><label>No. HP / WhatsApp</label><input type="text" id="ext-phone" value="${this._esc(ext?.phone || '')}"></div>
              <div class="pay-modal-grid">
                <div class="form-group"><label>Nama Bank</label><input type="text" id="ext-bank" value="${this._esc(ext?.bankName || '')}"></div>
                <div class="form-group"><label>No. Rekening</label><input type="text" id="ext-acc" value="${this._esc(ext?.bankAccount || '')}"></div>
              </div>
              <div class="form-group">
                <label>Status</label>
                <select id="ext-status">
                  <option value="Aktif" ${ext?.status !== 'Nonaktif' ? 'selected' : ''}>Aktif</option>
                  <option value="Nonaktif" ${ext?.status === 'Nonaktif' ? 'selected' : ''}>Nonaktif</option>
                </select>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="cancel-ext-payee">Batal</button>
              <button type="submit" class="btn btn-primary"><i class="ph ph-floppy-disk"></i> Simpan</button>
            </div>
          </form>
        </div>
      </div>
    `;
    const close = () => { host.innerHTML = ''; };
    host.querySelector('#close-ext-payee')?.addEventListener('click', close);
    host.querySelector('#cancel-ext-payee')?.addEventListener('click', close);
    host.querySelector('#form-ext-payee')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await DB.saveExternalPayee(ext?.id || null, {
        name: host.querySelector('#ext-name').value.trim(),
        specialty: host.querySelector('#ext-specialty').value.trim(),
        phone: host.querySelector('#ext-phone').value.trim(),
        bankName: host.querySelector('#ext-bank').value.trim(),
        bankAccount: host.querySelector('#ext-acc').value.trim(),
        status: host.querySelector('#ext-status').value
      });
      close();
      await this.render(container);
    });
  },
  _openEkstraAssignmentModal(container, ctx, asg) {
    const host = container.querySelector('#pay-modal-host');
    if (!host) return;
    const candidates = AppConfig.getEkstraPembinaCandidates(ctx.usersMap, ctx.payeesMap);
    const ekskulArr = DB.toArray(ctx.ekskulsMap).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'id'));
    const c = AppConfig.normalizePayrollConfig(ctx.payrollConfig || {});
    host.innerHTML = `
      <div class="modal-overlay active" id="modal-ekstra-asg">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title">${asg ? 'Edit' : 'Tambah'} Penugasan Ko-Ekstrakurikuler</h3>
            <button type="button" class="btn-icon" id="close-ekstra-asg"><i class="ph ph-x"></i></button>
          </div>
          <form id="form-ekstra-asg">
            <div class="modal-body">
              <div class="form-group">
                <label>Nama Pembina / Pegawai</label>
                <select id="asg-person" required>
                  <option value="">-- Pilih Pembina (GTK / Eksternal) --</option>
                  ${candidates.map((p) => `<option value="${this._esc(p.id)}" ${asg?.personId === p.id ? 'selected' : ''}>${this._esc(p.name)} (${p.isExternalPayee ? 'Eksternal' : 'GTK'})</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Tautkan ke Cabang Ekskul (untuk tarik presensi otomatis)</label>
                <select id="asg-ekstraId">
                  <option value="">-- Kegiatan Non-Presensi Ekskul --</option>
                  <option value="TAHFIDZ_CAMP" ${asg?.ekstraId === 'TAHFIDZ_CAMP' ? 'selected' : ''}>Tahfidz Camp (Kegiatan Khusus)</option>
                  <option value="GURU_HW" ${asg?.ekstraId === 'GURU_HW' ? 'selected' : ''}>Hizbul Wathan (HW)</option>
                  <option value="CLASMEETING" ${asg?.ekstraId === 'CLASMEETING' ? 'selected' : ''}>Clasmeeting / Panitia</option>
                  <option value="INSIDENTAL" ${asg?.ekstraId === 'INSIDENTAL' ? 'selected' : ''}>Kegiatan Insidental Lainnya</option>
                  ${ekskulArr.map((e) => `<option value="${this._esc(e.id)}" ${asg?.ekstraId === e.id ? 'selected' : ''}>${this._esc(e.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group"><label>Nama Tugas / Kegiatan</label><input type="text" id="asg-activityName" required value="${this._esc(asg?.activityName || '')}" placeholder="Contoh: Futsal / Tahfidz Camp"></div>
              <div class="pay-modal-grid">
                <div class="form-group">
                  <label>Peran</label>
                  <select id="asg-roleType">
                    <option value="pembina" ${asg?.roleType === 'pembina' ? 'selected' : ''}>Pembina (${this._rp(c.rates.ekskulCoachRate)})</option>
                    <option value="pendamping" ${asg?.roleType === 'pendamping' ? 'selected' : ''}>Pendamping (${this._rp(c.rates.ekskulCompanionRate)})</option>
                    <option value="tahfidz" ${asg?.roleType === 'tahfidz' ? 'selected' : ''}>HW / Tahfidz (${this._rp(c.rates.ekskulTahfidzRate)})</option>
                    <option value="tahfidz_camp_leader" ${asg?.roleType === 'tahfidz_camp_leader' ? 'selected' : ''}>Tahfidz Camp Pembina (${this._rp(c.rates.ekskulTahfidzCampLeaderRate)})</option>
                    <option value="tahfidz_camp_staff" ${asg?.roleType === 'tahfidz_camp_staff' ? 'selected' : ''}>Tahfidz Camp Pendamping (${this._rp(c.rates.ekskulTahfidzCampStaffRate)})</option>
                  </select>
                </div>
                <div class="form-group"><label>Tarif per Sesi (Rp)</label><input type="number" min="0" id="asg-rate" value="${Number(asg?.ratePerSession || c.rates.ekskulCoachRate)}"></div>
              </div>
              <div class="pay-modal-grid">
                <div class="form-group">
                  <label>Masuk Kolom Gaji Utama</label>
                  <select id="asg-targetCol">
                    <option value="ekstra" ${asg?.payrollTargetColumn !== 'tahfidz' ? 'selected' : ''}>Kolom Ekstra</option>
                    <option value="tahfidz" ${asg?.payrollTargetColumn === 'tahfidz' ? 'selected' : ''}>Kolom Tahfidz / HW</option>
                  </select>
                </div>
                <div class="form-group"><label>Default Sesi (jika non-presensi)</label><input type="number" min="0" id="asg-defSessions" value="${Number(asg?.defaultSessions || 0)}"></div>
              </div>
              <div class="pay-check-row">
                <label class="pay-check-label"><input type="checkbox" id="asg-transport" ${asg?.transportEligible ? 'checked' : ''}> Berhak Transport Ekskul (${this._rp(c.rates.ekskulTransportRate)}/hari)</label>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="cancel-ekstra-asg">Batal</button>
              <button type="submit" class="btn btn-primary"><i class="ph ph-floppy-disk"></i> Simpan Penugasan</button>
            </div>
          </form>
        </div>
      </div>
    `;
    const close = () => { host.innerHTML = ''; };
    host.querySelector('#close-ekstra-asg')?.addEventListener('click', close);
    host.querySelector('#cancel-ekstra-asg')?.addEventListener('click', close);
    host.querySelector('#asg-ekstraId')?.addEventListener('change', (e) => {
      const ek = ekskulArr.find((x) => x.id === e.target.value);
      const actInp = host.querySelector('#asg-activityName');
      if (ek && actInp && !actInp.value.trim()) actInp.value = ek.name;
    });
    host.querySelector('#asg-roleType')?.addEventListener('change', (e) => {
      const rt = e.target.value;
      let val = c.rates.ekskulCoachRate;
      if (rt === 'pendamping') val = c.rates.ekskulCompanionRate;
      else if (rt === 'tahfidz') val = c.rates.ekskulTahfidzRate;
      else if (rt === 'tahfidz_camp_leader') val = c.rates.ekskulTahfidzCampLeaderRate;
      else if (rt === 'tahfidz_camp_staff') val = c.rates.ekskulTahfidzCampStaffRate;
      host.querySelector('#asg-rate').value = val;
    });
    host.querySelector('#form-ekstra-asg')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pid = host.querySelector('#asg-person').value;
      const cand = candidates.find((p) => p.id === pid);
      await DB.saveEkstraAssignment(asg?.id || null, {
        personId: pid,
        personName: cand?.name || pid,
        ekstraId: host.querySelector('#asg-ekstraId').value,
        activityName: host.querySelector('#asg-activityName').value.trim(),
        roleType: host.querySelector('#asg-roleType').value,
        ratePerSession: Number(host.querySelector('#asg-rate').value || 0),
        transportEligible: host.querySelector('#asg-transport').checked,
        payrollTargetColumn: host.querySelector('#asg-targetCol').value,
        defaultSessions: Number(host.querySelector('#asg-defSessions').value || 0),
        orderIndex: asg?.orderIndex ?? (Object.keys(ctx.ekstraAssignMap || {}).length + 1)
      });
      close();
      await this.render(container);
    });
  },
  _openFinalizeModal(container, ctx, saveBatchWithStatus) {
    const host = container.querySelector('#pay-modal-host');
    if (!host) return;
    host.innerHTML = `
      <div class="modal-overlay active" id="modal-pay-finalize">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title">Finalisasi &amp; Terbitkan Slip Gaji</h3>
            <button type="button" class="btn-icon" id="close-pay-fin"><i class="ph ph-x"></i></button>
          </div>
          <form id="form-pay-fin">
            <div class="modal-body">
              <p>Setelah difinalisasi, seluruh pegawai akan melihat status slip resmi untuk periode <strong>${this._esc(ctx.cutoff.monthLabel)}</strong>.</p>
              <div class="form-group">
                <label>Status Pembayaran Resmi</label>
                <select id="fin-status-select">
                  <option value="Disetujui Kepala Sekolah">Disetujui Kepala Sekolah</option>
                  <option value="Ditransfer Bank" selected>Ditransfer Bank</option>
                  <option value="Dibayarkan Tunai">Dibayarkan Tunai</option>
                </select>
              </div>
              <div class="pay-check-row">
                <label class="pay-check-label"><input type="checkbox" id="fin-send-notif" checked> Kirim notifikasi Slip Gaji ke akun masing-masing GTK</label>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="cancel-pay-fin">Batal</button>
              <button type="submit" class="btn btn-primary"><i class="ph ph-check-circle"></i> Terbitkan Sekarang</button>
            </div>
          </form>
        </div>
      </div>
    `;
    const close = () => { host.innerHTML = ''; };
    host.querySelector('#close-pay-fin')?.addEventListener('click', close);
    host.querySelector('#cancel-pay-fin')?.addEventListener('click', close);
    host.querySelector('#form-pay-fin')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = host.querySelector('#fin-status-select').value;
      const notify = Boolean(host.querySelector('#fin-send-notif')?.checked);
      close();
      await saveBatchWithStatus(val, notify);
    });
  },
  _openBookBkuModal(container, ctx) {
    const host = container.querySelector('#pay-modal-host');
    if (!host) return;
    const allRows = Object.values(this._state.draftRows);
    const extTotal = this._state.ekstraRows.filter((l) => !l.isInternalMain).reduce((a, b) => a + Number(b.totalAmount || 0), 0);
    const grandTotal = allRows.reduce((a, b) => a + b.netSalary, 0) + extTotal;
    const bku = ctx.payrollConfig?.bkuAccount || {};
    const todayStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10);
    host.innerHTML = `
      <div class="modal-overlay active" id="modal-pay-bku">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title">Catat Realisasi Gaji ke Buku Kas Umum</h3>
            <button type="button" class="btn-icon" id="close-pay-bku"><i class="ph ph-x"></i></button>
          </div>
          <form id="form-pay-bku">
            <div class="modal-body">
              <div class="form-group"><label>Total Pengeluaran Gaji &amp; Ekskul (Rp)</label><input type="number" id="bku-amount" value="${grandTotal}" required></div>
              <div class="pay-modal-grid">
                <div class="form-group"><label>Tanggal Pencairan</label><input type="date" id="bku-date" value="${todayStr}" required></div>
                <div class="form-group"><label>Metode</label><input type="text" id="bku-method" value="${this._esc(bku.method || 'Transfer Bank')}" required></div>
              </div>
              <div class="form-group"><label>Uraian Transaksi BKU</label><input type="text" id="bku-desc" value="${this._esc(`Pembayaran Gaji GTK, Ummi & Ko-Ekskul Periode ${ctx.cutoff.monthLabel}`)}" required></div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="cancel-pay-bku">Batal</button>
              <button type="submit" class="btn btn-primary"><i class="ph ph-book-bookmark"></i> ${ctx.periodMeta?.ledgerEntryId ? 'Perbarui Catatan BKU' : 'Catat ke BKU'}</button>
            </div>
          </form>
        </div>
      </div>
    `;
    const close = () => { host.innerHTML = ''; };
    host.querySelector('#close-pay-bku')?.addEventListener('click', close);
    host.querySelector('#cancel-pay-bku')?.addEventListener('click', close);
    host.querySelector('#form-pay-bku')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await DB.bookPayrollToLedger(ctx.periodKey, {
        totalDisbursement: Number(host.querySelector('#bku-amount').value || 0),
        date: host.querySelector('#bku-date').value,
        method: host.querySelector('#bku-method').value.trim(),
        description: host.querySelector('#bku-desc').value.trim(),
        monthLabel: ctx.cutoff.monthLabel
      }, ctx.payrollConfig);
      close();
      if (App.showToast) App.showToast('Pengeluaran gaji berhasil dibukukan ke Buku Kas Umum.', 'success');
      await this.render(container);
    });
  },
  _openSlipPreviewModal(container, ctx, row) {
    const host = container.querySelector('#pay-modal-host');
    if (!host) return;
    const slip = AppConfig.resolveSalarySlipData(row.user || { name: row.name }, row.employee, row, {
      totalPresent: row.presentDays,
      onTimeCount: row.onTimeDays,
      lateCount: row.attSummary?.late || 0,
      totalWorkDays: row.attSummary?.workDays || 0
    }, { payrollConfig: ctx.payrollConfig, payrollProfile: row.profile });
    const incomeHtml = (slip.incomeItems || []).map((it) => `<tr><td>${this._esc(it.label)}</td><td class="text-right">${this._rp(it.amount)}</td></tr>`).join('');
    const dedHtml = (slip.deductionItems && slip.deductionItems.length)
      ? slip.deductionItems.map((it) => `<tr><td>${this._esc(it.label)}</td><td class="text-right">${this._rp(it.amount)}</td></tr>`).join('')
      : '<tr><td>Tidak ada potongan</td><td class="text-right">Rp 0</td></tr>';
    host.innerHTML = `
      <div class="modal-overlay active" id="modal-pay-slip">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3 class="modal-title">Pratinjau &amp; Penyesuaian Slip — ${this._esc(slip.name)}</h3>
            <button type="button" class="btn-icon" id="close-pay-slip"><i class="ph ph-x"></i></button>
          </div>
          <div class="modal-body" id="pay-slip-print-area">
            <div class="pay-ekstra-box pay-no-print">
              <div class="form-group"><label>Gaji Fungsional Bulan Ini (Rp)</label><input type="number" min="0" step="50000" id="slip-adj-func" value="${Number(row.functionalSalary || 0)}"></div>
              <div class="form-group"><label>Gaji Struktural Bulan Ini (Rp)</label><input type="number" min="0" step="50000" id="slip-adj-struc" value="${Number(row.structuralSalary || 0)}"></div>
              <div class="form-group"><label>Beban Ajar Aktual (JP)</label><input type="number" min="0" id="slip-adj-load" value="${Number(row.actualTeachingLoad || 0)}"></div>
              <div class="form-group"><label>Tunjangan Kesehatan (Rp)</label><input type="number" min="0" step="10000" id="slip-adj-health" value="${Number(row.healthAllowance || 0)}"></div>
              <div class="form-group"><label>Tunjangan Keluarga (Rp)</label><input type="number" min="0" step="50000" id="slip-adj-family" value="${Number(row.familyAllowance || 0)}"></div>
              <div class="form-group"><label>Potongan BPJS Bulan Ini (Rp)</label><input type="number" min="0" step="1000" id="slip-adj-bpjs" value="${Number(row.bpjsDeduction || 0)}"></div>
              <div class="form-group"><label>Angsuran / Kasbon (Rp)</label><input type="number" min="0" step="10000" id="slip-adj-inst" value="${Number(row.installmentDeduction || 0)}"></div>
              <div class="form-group"><label>Potongan Lainnya (Rp)</label><input type="number" min="0" step="1000" id="slip-adj-other" value="${Number(row.otherDeduction || 0)}"></div>
              <div class="form-group"><label>Keterangan Potongan Lain</label><input type="text" id="slip-adj-other-note" value="${this._esc(row.otherDeductionNote || '')}" placeholder="Opsional"></div>
              <div class="form-group"><label>Tunjangan / Bonus Lain (Rp)</label><input type="number" min="0" step="10000" id="slip-adj-bonus" value="${Number(row.otherAllowance || 0)}"></div>
              <div class="form-group"><label>Keterangan Tunjangan Lain</label><input type="text" id="slip-adj-bonus-note" value="${this._esc(row.otherAllowanceNote || '')}" placeholder="Mis. Panitia Clasmeeting"></div>
              <div class="form-group"><label>Honor Ekstra (Rp)</label><input type="number" min="0" step="5000" id="slip-adj-ekstra" value="${Number(row.ekstraHonor || 0)}"></div>
              <div class="form-group"><label>Honor Tahfidz / HW (Rp)</label><input type="number" min="0" step="5000" id="slip-adj-tahfidz" value="${Number(row.tahfidzHonor || 0)}"></div>
              <div class="form-group">
                <label>Status Khusus Baris Ini</label>
                <select id="slip-adj-status">
                  <option value="" ${!row._customRowStatus ? 'selected' : ''}>Ikuti Batch (${this._esc(row.status)})</option>
                  <option value="Draft" ${row._customRowStatus === 'Draft' ? 'selected' : ''}>Draft</option>
                  <option value="Disetujui Kepala Sekolah" ${row._customRowStatus === 'Disetujui Kepala Sekolah' ? 'selected' : ''}>Disetujui Kepala Sekolah</option>
                  <option value="Ditransfer Bank" ${row._customRowStatus === 'Ditransfer Bank' ? 'selected' : ''}>Ditransfer Bank</option>
                  <option value="Dibayarkan Tunai" ${row._customRowStatus === 'Dibayarkan Tunai' ? 'selected' : ''}>Dibayarkan Tunai</option>
                </select>
              </div>
              <div class="form-group">
                <label>&nbsp;</label>
                <div class="pay-actions-bar">
                  <button type="button" class="btn btn-primary btn-sm" id="btn-apply-slip-adj"><i class="ph ph-check"></i> Terapkan</button>
                  <button type="button" class="btn btn-outline btn-sm" id="btn-reset-slip-adj"><i class="ph ph-arrow-counter-clockwise"></i> Reset Master</button>
                </div>
              </div>
            </div>
            <div class="salary-slip-sheet">
              ${AppConfig.getOfficialKopHtml({ customClass: 'salary-slip-brand', showDivider: false })}
              <div class="salary-slip-doc-header">
                <h3 class="salary-slip-doc-title">SURAT BUKTI RINCIAN HONORARIUM &amp; GAJI PEGAWAI</h3>
                <p class="salary-slip-doc-sub">Periode: <strong>${this._esc(ctx.cutoff.monthLabel)}</strong> (${this._esc(ctx.cutoff.cutoffLabel)})</p>
              </div>
              <div class="salary-slip-info">
                <div class="salary-slip-info-row"><span class="salary-slip-label">Nama Pegawai</span><span class="salary-slip-sep">:</span><span class="salary-slip-val">${this._esc(slip.name)}</span></div>
                <div class="salary-slip-info-row"><span class="salary-slip-label">NBM / NUPTK</span><span class="salary-slip-sep">:</span><span class="salary-slip-val">${this._esc(slip.nbm)}</span></div>
                <div class="salary-slip-info-row"><span class="salary-slip-label">Jabatan / Amanah</span><span class="salary-slip-sep">:</span><span class="salary-slip-val">${this._esc(slip.position)}</span></div>
                <div class="salary-slip-info-row"><span class="salary-slip-label">Kehadiran</span><span class="salary-slip-sep">:</span><span class="salary-slip-val">${slip.presentDays} Hadir · ${slip.onTimeDays} Tepat Waktu</span></div>
              </div>
              <table class="salary-slip-table">
                <thead><tr><th>Rincian Penghasilan &amp; Tunjangan</th><th class="text-right">Nominal (Rp)</th></tr></thead>
                <tbody>${incomeHtml}<tr><td><strong>Total Penghasilan Kotor</strong></td><td class="text-right"><strong>${this._rp(slip.grossSalary)}</strong></td></tr></tbody>
              </table>
              <table class="salary-slip-table">
                <thead><tr><th>Rincian Potongan</th><th class="text-right">Nominal (Rp)</th></tr></thead>
                <tbody>${dedHtml}<tr class="salary-slip-total-row"><td><strong>TOTAL GAJI BERSIH (TAKE HOME PAY)</strong></td><td class="text-right"><strong>${this._rp(slip.netSalary)}</strong></td></tr></tbody>
              </table>
              ${AppConfig.getOfficialSignaturesHtml({
                left: { topLine: 'Penerima,', role: 'Pegawai Bersangkutan', name: slip.name, nbm: slip.nbm },
                right: { role: 'Waka Keuangan', ...(AppConfig.getUnitLeaderProfile('WAKA_KEUANGAN', ctx.usersMap, ctx.dirMap, ctx.settings)) },
                dateText: `${ctx.cutoff.endDay || 28} ${ctx.cutoff.monthLabel}`
              })}
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" id="cancel-pay-slip">Tutup</button>
            <button type="button" class="btn btn-primary" id="btn-print-modal-slip"><i class="ph ph-printer"></i> Cetak Slip</button>
          </div>
        </div>
      </div>
    `;
    const adjBox = host.querySelector('.pay-ekstra-box');
    if (adjBox && this._isReadOnly()) adjBox.remove();
    const close = () => { host.innerHTML = ''; };
    host.querySelector('#close-pay-slip')?.addEventListener('click', close);
    host.querySelector('#cancel-pay-slip')?.addEventListener('click', close);
    host.querySelector('#btn-print-modal-slip')?.addEventListener('click', () => window.print());
    host.querySelector('#btn-apply-slip-adj')?.addEventListener('click', () => {
      row.functionalSalary = Math.max(0, Number(host.querySelector('#slip-adj-func')?.value || 0));
      row.structuralSalary = Math.max(0, Number(host.querySelector('#slip-adj-struc')?.value || 0));
      row.actualTeachingLoad = Math.max(0, Number(host.querySelector('#slip-adj-load')?.value || 0));
      row.healthAllowance = Math.max(0, Number(host.querySelector('#slip-adj-health')?.value || 0));
      row.familyAllowance = Math.max(0, Number(host.querySelector('#slip-adj-family')?.value || 0));
      row.bpjsDeduction = Math.max(0, Number(host.querySelector('#slip-adj-bpjs')?.value || 0));
      row.installmentDeduction = Math.max(0, Number(host.querySelector('#slip-adj-inst')?.value || 0));
      row.otherDeduction = Math.max(0, Number(host.querySelector('#slip-adj-other')?.value || 0));
      row.otherDeductionNote = String(host.querySelector('#slip-adj-other-note')?.value || '').trim();
      row.otherAllowance = Math.max(0, Number(host.querySelector('#slip-adj-bonus')?.value || 0));
      row.otherAllowanceNote = String(host.querySelector('#slip-adj-bonus-note')?.value || '').trim();
      row.ekstraHonor = Math.max(0, Number(host.querySelector('#slip-adj-ekstra')?.value || 0));
      row.tahfidzHonor = Math.max(0, Number(host.querySelector('#slip-adj-tahfidz')?.value || 0));
      row._customRowStatus = host.querySelector('#slip-adj-status')?.value || '';
      if (row._customRowStatus) row.status = row._customRowStatus;
      this._recalcDraftRow(row.empId, ctx);
      this._paint(container, ctx);
      this._openSlipPreviewModal(container, ctx, this._state.draftRows[row.empId]);
    });
    host.querySelector('#btn-reset-slip-adj')?.addEventListener('click', () => {
      const resetCalc = AppConfig.calculatePayrollRow({
        profile: row.profile,
        employee: row.employee,
        user: row.user,
        config: ctx.payrollConfig,
        attendanceSummary: row.attSummary,
        monthlyInput: {},
        ekstraSummary: row.ekstraSummary
      });
      row._customRowStatus = '';
      row.status = ctx.periodMeta?.status || 'Draft';
      Object.assign(row, resetCalc);
      this._paint(container, ctx);
      this._openSlipPreviewModal(container, ctx, this._state.draftRows[row.empId]);
    });
  },
  _exportExcel(ctx) {
    if (typeof XLSX === 'undefined') {
      alert('Pustaka Excel belum dimuat.');
      return;
    }
    const rows = Object.values(this._state.draftRows);
    const sheet1Data = rows.map((r, i) => ({
      No: i + 1,
      Kelompok: r.salaryGroup === 'ummi' ? 'Guru BTQ Ummi' : 'GTK & Tendik',
      Nama: r.name,
      Amanah: r.position,
      Golongan: r.golongan,
      Gaji_Fungsional: r.functionalSalary,
      Gaji_Struktural: r.structuralSalary,
      Lebih_Beban_JP: r.excessHours,
      Honor_Lebih_Beban: r.overloadSalary,
      T_Kesehatan: r.healthAllowance,
      T_Keluarga: r.familyAllowance,
      Hari_Hadir: r.presentDays,
      Tarif_Transport: r.transportRate,
      T_Transport: r.transportTotal,
      Hari_Tepat_Waktu: r.onTimeDays,
      Tarif_Tepat_Waktu: r.onTimeRate,
      T_Tepat_Waktu: r.onTimeTotal,
      BPJS: r.bpjsDeduction,
      UIG: r.uigDeduction,
      Angsuran: r.installmentDeduction,
      Potongan_Lain: r.otherDeduction,
      Ket_Potongan: r.otherDeductionNote || '',
      Tunjangan_Lain: r.otherAllowance || 0,
      Ket_Tunjangan: r.otherAllowanceNote || '',
      Ekstra: r.ekstraHonor,
      Tahfidz_HW: r.tahfidzHonor,
      Gaji_Bersih: r.netSalary,
      Bank: r.profile?.bankName || '',
      Rekening: r.profile?.bankAccount || '',
      Status: r.status
    }));
    sheet1Data.push({
      No: '',
      Kelompok: '',
      Nama: 'TOTAL',
      Amanah: `${rows.length} Pegawai`,
      Golongan: '',
      Gaji_Fungsional: rows.reduce((a, b) => a + b.functionalSalary, 0),
      Gaji_Struktural: rows.reduce((a, b) => a + b.structuralSalary, 0),
      Lebih_Beban_JP: rows.reduce((a, b) => a + b.excessHours, 0),
      Honor_Lebih_Beban: rows.reduce((a, b) => a + b.overloadSalary, 0),
      T_Kesehatan: rows.reduce((a, b) => a + b.healthAllowance, 0),
      T_Keluarga: rows.reduce((a, b) => a + b.familyAllowance, 0),
      Hari_Hadir: rows.reduce((a, b) => a + b.presentDays, 0),
      Tarif_Transport: '',
      T_Transport: rows.reduce((a, b) => a + b.transportTotal, 0),
      Hari_Tepat_Waktu: rows.reduce((a, b) => a + b.onTimeDays, 0),
      Tarif_Tepat_Waktu: '',
      T_Tepat_Waktu: rows.reduce((a, b) => a + b.onTimeTotal, 0),
      BPJS: rows.reduce((a, b) => a + b.bpjsDeduction, 0),
      UIG: rows.reduce((a, b) => a + b.uigDeduction, 0),
      Angsuran: rows.reduce((a, b) => a + b.installmentDeduction, 0),
      Potongan_Lain: rows.reduce((a, b) => a + (b.otherDeduction || 0), 0),
      Ket_Potongan: '',
      Tunjangan_Lain: rows.reduce((a, b) => a + (b.otherAllowance || 0), 0),
      Ket_Tunjangan: '',
      Ekstra: rows.reduce((a, b) => a + b.ekstraHonor, 0),
      Tahfidz_HW: rows.reduce((a, b) => a + b.tahfidzHonor, 0),
      Gaji_Bersih: rows.reduce((a, b) => a + b.netSalary, 0),
      Bank: '',
      Rekening: '',
      Status: ''
    });
    const sheet2Data = this._state.ekstraRows.map((l, i) => ({
      No: i + 1,
      Nama: l.personName,
      Kegiatan: l.activityName,
      Peran: l.roleType,
      Jalur: l.isInternalMain ? `Masuk Gaji Utama (${l.payrollTargetColumn})` : 'Transfer Eksternal',
      Tarif_Sesi: l.ratePerSession,
      Sesi: l.sessions,
      Honor_Sesi: l.honorTotal,
      Hari_Transport: l.transportDays,
      Transport: l.transportTotal,
      Honor_Pengganti: l.substituteHonor,
      Total: l.totalAmount,
      Catatan: l.note || ''
    }));
    sheet2Data.push({
      No: '',
      Nama: 'TOTAL',
      Kegiatan: `${this._state.ekstraRows.length} Baris`,
      Peran: '',
      Jalur: '',
      Tarif_Sesi: '',
      Sesi: this._state.ekstraRows.reduce((a, b) => a + Number(b.sessions || 0), 0),
      Honor_Sesi: this._state.ekstraRows.reduce((a, b) => a + Number(b.honorTotal || 0), 0),
      Hari_Transport: this._state.ekstraRows.reduce((a, b) => a + Number(b.transportDays || 0), 0),
      Transport: this._state.ekstraRows.reduce((a, b) => a + Number(b.transportTotal || 0), 0),
      Honor_Pengganti: this._state.ekstraRows.reduce((a, b) => a + Number(b.substituteHonor || 0), 0),
      Total: this._state.ekstraRows.reduce((a, b) => a + Number(b.totalAmount || 0), 0),
      Catatan: ''
    });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet1Data), 'GAJI_GTK_UMMI');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet2Data), 'KO_EKSTRAKURIKULER');
    XLSX.writeFile(wb, `Rekap_Gaji_Musada_${ctx.periodKey}.xlsx`);
  },
  _printDocument(title, bodyHtml, ctx) {
    const kepsek = AppConfig.getHeadmasterProfile(ctx.settings, ctx.usersMap, ctx.dirMap);
    const wakaKeu = AppConfig.getUnitLeaderProfile('WAKA_KEUANGAN', ctx.usersMap, ctx.dirMap, ctx.settings);
    const sigHtml = AppConfig.getOfficialSignaturesHtml({
      left: { role: 'Kepala Sekolah', name: kepsek.name, nbm: kepsek.nbm, label: kepsek.label },
      right: { role: wakaKeu.roleTitle || 'Waka Keuangan', name: wakaKeu.name, nbm: wakaKeu.nbm, label: wakaKeu.label },
      dateText: AppConfig.formatDateLongId(new Date())
    });
    const tableBody = String(bodyHtml || '').replace(/<table>/g, '<table class="official-print-table">');
    AppConfig.openOfficialPrintWindow({
      title,
      subtitle: `Periode Cutoff: ${ctx.cutoff.monthLabel} (${ctx.cutoff.cutoffLabel})`,
      bodyHtml: tableBody,
      signaturesHtml: sigHtml
    });
  },
  _printRecap(ctx) {
    const rows = Object.values(this._state.draftRows);
    const tot = rows.reduce((a, b) => a + b.netSalary, 0);
    const trs = rows.map((r, i) => `<tr><td class="c">${i + 1}</td><td>${this._esc(r.name)}</td><td>${this._esc(r.position)}</td><td class="c">${this._esc(r.golongan || '-')}</td><td class="r">${this._rp(r.functionalSalary + r.structuralSalary + r.overloadSalary)}</td><td class="r">${this._rp(r.healthAllowance + r.familyAllowance)}</td><td class="r">${this._rp(r.transportTotal + r.onTimeTotal)}</td><td class="r">${this._rp(r.totalDeductions)}</td><td class="r">${this._rp(r.ekstraHonor + r.tahfidzHonor)}</td><td class="r"><strong>${this._rp(r.netSalary)}</strong></td></tr>`).join('');
    const html = `<table><thead><tr><th class="c">No</th><th>Nama</th><th>Amanah</th><th class="c">Gol</th><th class="r">Pokok+Struk</th><th class="r">Kes+Kel</th><th class="r">Trans+T.Wkt</th><th class="r">Potongan</th><th class="r">Ekstra/Tah</th><th class="r">Bersih</th></tr></thead><tbody>${trs}<tr class="tot"><td colspan="9" class="r">GRAND TOTAL GTK &amp; UMMI</td><td class="r">${this._rp(tot)}</td></tr></tbody></table>`;
    this._printDocument('REKAPITULASI GAJI GTK & GURU BTQ UMMI — SD MUHAMMADIYAH 1 SEDATI', html, ctx);
  },
  _printEkskulRecap(ctx) {
    const lines = this._state.ekstraRows;
    const tot = lines.reduce((a, b) => a + Number(b.totalAmount || 0), 0);
    const trs = lines.map((l, i) => `<tr><td class="c">${i + 1}</td><td>${this._esc(l.personName)}</td><td>${this._esc(l.activityName)}</td><td>${l.isInternalMain ? 'Masuk Gaji Utama' : 'Transfer Eksternal'}</td><td class="c">${l.sessions}</td><td class="r">${this._rp(l.honorTotal)}</td><td class="r">${this._rp(l.transportTotal)}</td><td class="r">${this._rp(l.substituteHonor)}</td><td class="r"><strong>${this._rp(l.totalAmount)}</strong></td></tr>`).join('');
    const html = `<table><thead><tr><th class="c">No</th><th>Nama</th><th>Kegiatan</th><th>Jalur</th><th class="c">Sesi</th><th class="r">Honor</th><th class="r">Transport</th><th class="r">Pengganti</th><th class="r">Total</th></tr></thead><tbody>${trs}<tr class="tot"><td colspan="8" class="r">TOTAL HONOR KO-EKSTRAKURIKULER</td><td class="r">${this._rp(tot)}</td></tr></tbody></table>`;
    this._printDocument('REKAPITULASI HONOR KO-EKSTRAKURIKULER & PENGGANTI — SD MUHAMMADIYAH 1 SEDATI', html, ctx);
  },
  _printBankTransfer(ctx) {
    const mainRows = Object.values(this._state.draftRows).map((r) => ({
      name: r.name,
      group: r.salaryGroup === 'ummi' ? 'Guru Ummi' : 'GTK & Tendik',
      bank: r.profile?.bankName || '-',
      acc: r.profile?.bankAccount || '-',
      amount: r.netSalary
    }));
    const extRows = this._buildExternalSalaryRecords(ctx, ctx.periodMeta?.status || 'Draft').map((r) => {
      const ext = ctx.payeesMap[r.empId] || ctx.profilesMap[r.empId] || {};
      return {
        name: r.name,
        group: 'Ko-Ekskul / Eksternal',
        bank: ext.bankName || '-',
        acc: ext.bankAccount || '-',
        amount: r.netSalary
      };
    });
    const list = [...mainRows, ...extRows].filter((x) => x.amount > 0);
    const tot = list.reduce((a, b) => a + b.amount, 0);
    const trs = list.map((x, i) => `<tr><td class="c">${i + 1}</td><td>${this._esc(x.name)}</td><td>${this._esc(x.group)}</td><td>${this._esc(x.bank)}</td><td>${this._esc(x.acc)}</td><td class="r"><strong>${this._rp(x.amount)}</strong></td></tr>`).join('');
    const html = `<table><thead><tr><th class="c">No</th><th>Nama Penerima</th><th>Kelompok</th><th>Bank</th><th>No. Rekening</th><th class="r">Nominal Transfer</th></tr></thead><tbody>${trs}<tr class="tot"><td colspan="5" class="r">TOTAL TRANSFER BANK (${list.length} PENERIMA)</td><td class="r">${this._rp(tot)}</td></tr></tbody></table>`;
    this._printDocument('DAFTAR TRANSFER GAJI & HONORARIUM — SD MUHAMMADIYAH 1 SEDATI', html, ctx);
  }
};
window.FinancePayrollModule = FinancePayrollModule;
