const LegerModule = {
  currentData: null,
  async render(container, rawParams = {}) {
    Router.setTitle('Buku Leger Rapor', 'Rekapitulasi nilai hasil belajar murid per rombongan belajar secara komprehensif, terpadu, dan sah.');
    const params = typeof rawParams === 'string' ? { classId: rawParams } : (rawParams || {});
    const user = Auth.userData || Auth.currentUser || {};
    const uid = user.uid || Auth.currentUser?.uid;
    const assignments = typeof App !== 'undefined' && App.getAssignments ? App.getAssignments() : (Auth.currentAssignments || []);
    const [settings, classes, subjects, users, characters] = await Promise.all([
      DB.getSettings(),
      DB.getClasses(),
      DB.getSubjects(),
      DB.getAllUsers(),
      DB.getCharacters()
    ]);
    const classList = DB.toArray(classes).sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name, 'id'));
    if (!classList.length) {
      container.innerHTML = '<div class="card"><p class="text-muted">Data rombongan belajar belum tersedia.</p></div>';
      return;
    }
    const hash = window.location.hash || '';
    const queryPart = hash.includes('?') ? hash.split('?')[1] : '';
    const queryParams = new URLSearchParams(queryPart);
    let defaultClassId = params.classId || queryParams.get('classId');
    if (!defaultClassId) {
      const myWaliClass = classList.find(c => c.teacherId === uid || assignments.includes(`WALI_KELAS_${c.id}`));
      defaultClassId = myWaliClass ? myWaliClass.id : classList[0].id;
    }
    const currentYear = settings.currentAcademicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
    const currentSem = String(settings.currentSemester || AppConfig.DEFAULT_SETTINGS.currentSemester);
    const yearOptions = [
      currentYear,
      '2025/2026',
      '2026/2027',
      '2027/2028'
    ].filter((v, i, a) => a.indexOf(v) === i).map(y => `<option value="${y}" ${y === currentYear ? 'selected' : ''}>T.A. ${y}</option>`).join('');
    const classOptions = classList.map(c => `<option value="${c.id}" ${c.id === defaultClassId ? 'selected' : ''}>${AppConfig.escapeHtml(c.name)}</option>`).join('');
    container.innerHTML = `
      <section class="card section-spacer leger-toolbar-panel">
        <div class="card-body">
          <div class="leger-controls-grid">
            <div class="form-group compact-field leger-field-class">
              <label for="leger-class-select"><i class="ph ph-chalkboard"></i> Rombongan Belajar</label>
              <select id="leger-class-select" class="form-select">${classOptions}</select>
            </div>
            <div class="form-group compact-field">
              <label for="leger-year-select"><i class="ph ph-calendar"></i> Tahun Ajaran</label>
              <select id="leger-year-select" class="form-select">${yearOptions}</select>
            </div>
            <div class="form-group compact-field">
              <label for="leger-sem-select"><i class="ph ph-clock"></i> Semester</label>
              <select id="leger-sem-select" class="form-select">
                <option value="1" ${currentSem === '1' ? 'selected' : ''}>Semester 1</option>
                <option value="2" ${currentSem === '2' ? 'selected' : ''}>Semester 2</option>
              </select>
            </div>
            <div class="form-group compact-field">
              <label for="leger-sort-select"><i class="ph ph-sort-ascending"></i> Urutan</label>
              <select id="leger-sort-select" class="form-select">
                <option value="no">No Urut</option>
                <option value="name">Nama (A-Z)</option>
                <option value="rank">Rangking</option>
                <option value="nis">NIS</option>
              </select>
            </div>
            <div class="form-group compact-field leger-field-search">
              <label for="leger-search-input"><i class="ph ph-magnifying-glass"></i> Cari Siswa</label>
              <div class="leger-search-input-wrap">
                <i class="ph ph-magnifying-glass"></i>
                <input id="leger-search-input" type="search" placeholder="Ketik nama / NIS...">
              </div>
            </div>
          </div>
          <div class="leger-actions-row">
            <button id="leger-btn-excel" type="button" class="btn btn-success"><i class="ph ph-file-xls"></i> Unduh Excel</button>
            <button id="leger-btn-print" type="button" class="btn btn-primary"><i class="ph ph-printer"></i> Cetak Leger</button>
          </div>
          <div class="leger-toggles-bar">
            <span class="leger-toggles-label"><i class="ph ph-sliders"></i> Tampilkan Kolom:</span>
            <div class="leger-toggles-chips">
              <label class="leger-chip"><input type="checkbox" id="toggle-col-char" checked><span>Karakter (P3)</span></label>
              <label class="leger-chip"><input type="checkbox" id="toggle-col-ekskul" checked><span>Ekstrakurikuler</span></label>
              <label class="leger-chip"><input type="checkbox" id="toggle-col-att" checked><span>Presensi (S/I/A)</span></label>
              <label class="leger-chip"><input type="checkbox" id="toggle-col-note" checked><span>Catatan Wali</span></label>
            </div>
          </div>
        </div>
      </section>
      <div id="leger-stats-container"></div>
      <div id="leger-sheet-container"></div>
    `;
    const classSel = container.querySelector('#leger-class-select');
    const yearSel = container.querySelector('#leger-year-select');
    const semSel = container.querySelector('#leger-sem-select');
    const sortSel = container.querySelector('#leger-sort-select');
    const searchInp = container.querySelector('#leger-search-input');
    const btnExcel = container.querySelector('#leger-btn-excel');
    const btnPrint = container.querySelector('#leger-btn-print');
    const toggleChar = container.querySelector('#toggle-col-char');
    const toggleEks = container.querySelector('#toggle-col-ekskul');
    const toggleAtt = container.querySelector('#toggle-col-att');
    const toggleNote = container.querySelector('#toggle-col-note');
    const statsContainer = container.querySelector('#leger-stats-container');
    const sheetContainer = container.querySelector('#leger-sheet-container');
    const reload = async () => {
      const clsId = classSel.value;
      const yr = yearSel.value;
      const sm = semSel.value;
      await this.loadData({
        classId: clsId,
        year: yr,
        semester: sm,
        classes,
        classList,
        subjects,
        users,
        characters,
        statsContainer,
        sheetContainer
      });
    };
    classSel.addEventListener('change', reload);
    yearSel.addEventListener('change', reload);
    semSel.addEventListener('change', reload);
    sortSel.addEventListener('change', () => {
      this.applySort(sortSel.value);
    });
    searchInp.addEventListener('input', () => {
      this.applyFilter(searchInp.value.trim());
    });
    toggleChar.addEventListener('change', () => this.toggleColClass('col-char', toggleChar.checked));
    toggleEks.addEventListener('change', () => this.toggleColClass('col-ekskul', toggleEks.checked));
    toggleAtt.addEventListener('change', () => this.toggleColClass('col-att', toggleAtt.checked));
    toggleNote.addEventListener('change', () => this.toggleColClass('col-note', toggleNote.checked));
    btnPrint.addEventListener('click', () => {
      window.print();
    });
    btnExcel.addEventListener('click', () => {
      this.exportExcel();
    });
    await reload();
  },
  async loadData(ctx) {
    const { classId, year, semester, classes, classList, subjects, users, characters, statsContainer, sheetContainer } = ctx;
    this.currentSort = 'no';
    this.currentFilter = '';
    sheetContainer.innerHTML = '<div class="loader-wrap"><div class="loader"></div></div>';
    statsContainer.innerHTML = '';
    const rawClass = (classes && classes[classId]) || (classList && classList.find(c => c.id === classId));
    const currentClass = rawClass ? { ...rawClass, id: rawClass.id || classId } : null;
    if (!currentClass) {
      sheetContainer.innerHTML = '<div class="card"><p class="text-danger">Data kelas tidak ditemukan.</p></div>';
      return;
    }
    const [students, rawGrades, rawAssessments, rawAttendances, rawNotes, rawExtracurriculars, rawEkskulMaster, settings, directoryObj, finalization] = await Promise.all([
      DB.getStudentsByClass(classId),
      DB.getAllAcademicGrades(year, semester),
      DB.getAllAssessmentsForPeriod(year, semester),
      DB._readCollection ? DB._readCollection(DB._raporPath('attendances', year, semester), {}) : Promise.resolve({}),
      DB._readCollection ? DB._readCollection(DB._raporPath('teacher_notes', year, semester), {}) : Promise.resolve({}),
      DB._readCollection ? DB._readCollection(DB._raporPath('student_extracurriculars', year, semester), {}) : Promise.resolve({}),
      DB.getExtracurriculars ? DB.getExtracurriculars().catch(() => ({})) : Promise.resolve({}),
      DB.getSettings ? DB.getSettings().catch(() => ({})) : Promise.resolve({}),
      DB.getPersonnelDirectory ? DB.getPersonnelDirectory().catch(() => ({})) : Promise.resolve({}),
      DB.getRaporFinalization ? DB.getRaporFinalization(year, semester, classId).catch(() => null) : Promise.resolve(null)
    ]);
    const allAcademicGrades = rawGrades || {};
    const allAssessments = rawAssessments || {};
    const attendances = rawAttendances || {};
    const teacherNotes = rawNotes || {};
    const extracurriculars = rawExtracurriculars || {};
    const eksMaster = rawEkskulMaster || {};
    const studentList = DB.toArray(students).filter(s => AppConfig.isActiveStudent ? AppConfig.isActiveStudent(s) : (s && s.isActive !== false)).sort((a, b) => (a.nis || '').localeCompare(b.nis || '') || a.name.localeCompare(b.name, 'id'));
    if (!studentList.length) {
      sheetContainer.innerHTML = '<div class="card"><p class="text-muted">Belum ada murid aktif yang terdaftar di rombel ini.</p></div>';
      return;
    }
    const classGradesSubset = {};
    studentList.forEach(st => {
      if (allAcademicGrades[st.id]) classGradesSubset[st.id] = allAcademicGrades[st.id];
    });
    const activeSubjects = AppConfig.resolveRaporSubjects
      ? AppConfig.resolveRaporSubjects(subjects, currentClass, classGradesSubset, { includeBtq: true })
      : DB.toArray(subjects).filter(s => s && s.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
    const activeSubjectIds = activeSubjects.map(s => s.id);
    const rankings = (AppConfig.calculateClassRankings ? AppConfig.calculateClassRankings(studentList, allAcademicGrades, { activeSubjectIds }) : {}) || {};
    const walasUser = (currentClass.teacherId && users && users[currentClass.teacherId]) ? users[currentClass.teacherId] : { name: currentClass.teacherName || '-', nbm: '-' };
    const dirList = DB.toArray(directoryObj || {});
    const walasDir = dirList.find(d => d && currentClass.teacherId && d.userId === currentClass.teacherId) || null;
    const walasNbm = AppConfig.resolveEmployeeNbm ? AppConfig.resolveEmployeeNbm(walasUser, walasDir) : (walasUser.nbm || '-');
    const kepsekProfile = AppConfig.getHeadmasterProfile
      ? AppConfig.getHeadmasterProfile(settings, users, directoryObj, finalization)
      : { name: AppConfig.SCHOOL_PROFILE.headmaster, nbm: AppConfig.SCHOOL_PROFILE.headmasterNbm, label: 'NBM' };
    const reportDateLabel = AppConfig.formatReportDateId ? AppConfig.formatReportDateId(settings?.reportDate, year, semester, finalization) : new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const isCurrentPeriod = settings && String(year) === String(settings.currentAcademicYear || '') && String(semester) === String(settings.currentSemester || '');
    const processedStudents = studentList.map((st, idx) => {
      const sId = st.id || st.nis;
      const grades = allAcademicGrades[sId] || (st.nis ? allAcademicGrades[st.nis] : null) || {};
      const subjectScores = {};
      let totalScore = 0;
      let scoredCount = 0;
      activeSubjects.forEach(sub => {
        const entry = grades[sub.id];
        const raw = entry?.score;
        const val = (raw !== null && raw !== undefined && String(raw).trim() !== '') ? Number(raw) : NaN;
        if (Number.isFinite(val) && val >= 0) {
          const rounded = Math.round(val);
          subjectScores[sub.id] = rounded;
          totalScore += rounded;
          scoredCount++;
        } else {
          subjectScores[sub.id] = null;
        }
      });
      const avgScore = scoredCount > 0 ? (totalScore / scoredCount) : 0;
      const rankInfo = (rankings[sId] || (st.nis ? rankings[st.nis] : null)) || {};
      const charEntries = allAssessments[sId] || (st.nis ? allAssessments[st.nis] : null) || {};
      let totalChar = 0;
      let countChar = 0;
      Object.values(charEntries).forEach(c => {
        const sc = AppConfig.characterGradeToNumeric(c?.score);
        if (sc > 0) {
          totalChar += sc;
          countChar++;
        }
      });
      const avgChar = countChar > 0 ? (totalChar / countChar) : null;
      const stuEks = extracurriculars[sId] || (st.nis ? extracurriculars[st.nis] : null) || {};
      const eksMap = new Map();
      if (isCurrentPeriod) {
        Object.entries(eksMaster).forEach(([eksId, x]) => {
          if (x && x.students && (x.students[sId] || (st.nis && x.students[st.nis]))) {
            eksMap.set(eksId, { id: eksId });
          }
        });
      }
      Object.entries(stuEks).forEach(([eksId, v]) => {
        if (v && (v.score || v.predicate || v.description)) eksMap.set(eksId, v);
      });
      const eksList = Array.from(eksMap.entries()).map(([k, v]) => {
        const master = eksMaster[k];
        const name = (master && master.name) || v?.name || v?.ekskulName || k;
        const rawPred = v?.score || v?.predicate;
        const pred = rawPred ? ((AppConfig.normalizeEkstraGrade && AppConfig.normalizeEkstraGrade(rawPred)) || rawPred) : '-';
        return `${name} (${pred})`;
      }).join(', ');
      const att = attendances[sId] || (st.nis ? attendances[st.nis] : null) || {};
      const note = teacherNotes[sId] || (st.nis ? teacherNotes[st.nis] : null) || {};
      const decisionText = note.note || note.decision || note.notes || '-';
      const rawGender = String(st.gender || st.jenisKelamin || '').trim().toUpperCase();
      const gender = rawGender.startsWith('L') ? 'L' : (rawGender.startsWith('P') ? 'P' : '-');
      return {
        initialNo: idx + 1,
        id: sId,
        nis: st.nis || '-',
        nisn: st.nisn || '-',
        name: st.name || '-',
        gender,
        subjectScores,
        totalScore,
        avgScore,
        scoredCount,
        rank: rankInfo.rank || null,
        avgChar,
        ekskulText: eksList || '-',
        sick: Number(att.sick || att.sakit || 0),
        permitted: Number(att.permitted || att.izin || 0),
        unexcused: Number(att.unexcused || att.alpa || 0),
        decisionText
      };
    });
    const subjectMetrics = {};
    activeSubjects.forEach(sub => {
      let sum = 0;
      let count = 0;
      let max = -Infinity;
      let min = Infinity;
      processedStudents.forEach(st => {
        const val = st.subjectScores[sub.id];
        if (val !== null) {
          sum += val;
          count++;
          if (val > max) max = val;
          if (val < min) min = val;
        }
      });
      subjectMetrics[sub.id] = {
        sum,
        count,
        avg: count > 0 ? (sum / count) : 0,
        max: count > 0 ? max : 0,
        min: count > 0 ? min : 0
      };
    });
    let grandSum = 0;
    let grandCount = 0;
    let maxTotal = 0;
    let minTotal = Infinity;
    let studentWithMax = '-';
    let studentWithMin = '-';
    let totalSick = 0;
    let totalPermitted = 0;
    let totalUnexcused = 0;
    let maleCount = 0;
    let femaleCount = 0;
    processedStudents.forEach(st => {
      if (st.gender === 'L') maleCount++;
      if (st.gender === 'P') femaleCount++;
      if (st.totalScore > 0) {
        grandSum += st.avgScore;
        grandCount++;
        if (st.totalScore > maxTotal) {
          maxTotal = st.totalScore;
          studentWithMax = st.name;
        }
        if (st.totalScore < minTotal) {
          minTotal = st.totalScore;
          studentWithMin = st.name;
        }
      }
      totalSick += st.sick;
      totalPermitted += st.permitted;
      totalUnexcused += st.unexcused;
    });
    const classAvg = grandCount > 0 ? (grandSum / grandCount) : 0;
    if (minTotal === Infinity) minTotal = 0;
    this.currentData = {
      classId,
      year,
      semester,
      currentClass,
      activeSubjects,
      students: processedStudents,
      subjectMetrics,
      walasUser: { ...walasUser, nbm: walasNbm },
      kepsekUser: kepsekProfile,
      reportDateLabel,
      meta: {
        totalStudents: processedStudents.length,
        scoredStudentsCount: processedStudents.filter(st => st.rank).length,
        maxRank: processedStudents.reduce((mx, st) => Math.max(mx, st.rank || 0), 0),
        maleCount,
        femaleCount,
        classAvg,
        maxTotal,
        minTotal,
        studentWithMax,
        studentWithMin,
        totalSick,
        totalPermitted,
        totalUnexcused
      }
    };
    statsContainer.innerHTML = `
      <section class="leger-stats-grid section-spacer">
        <div class="card stat-card">
          <div class="stat-icon stat-icon--primary"><i class="ph ph-users-three"></i></div>
          <div class="stat-meta">
            <p class="stat-value">${processedStudents.length} <span class="text-sm text-muted">(${maleCount}L / ${femaleCount}P)</span></p>
            <p class="stat-label text-muted">Peserta Didik</p>
          </div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon stat-icon--success"><i class="ph ph-chart-line-up"></i></div>
          <div class="stat-meta">
            <p class="stat-value">${classAvg.toFixed(2)}</p>
            <p class="stat-label text-muted">Rata-rata Rombel</p>
          </div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon stat-icon--warning"><i class="ph ph-trophy"></i></div>
          <div class="stat-meta">
            <p class="stat-value">${maxTotal > 0 ? maxTotal : '-'}</p>
            <p class="stat-label text-muted" title="${AppConfig.escapeHtml(studentWithMax)}">Tertinggi: ${AppConfig.escapeHtml(studentWithMax)}</p>
          </div>
        </div>
        <div class="card stat-card">
          <div class="stat-icon stat-icon--danger"><i class="ph ph-trend-down"></i></div>
          <div class="stat-meta">
            <p class="stat-value">${minTotal > 0 ? minTotal : '-'}</p>
            <p class="stat-label text-muted" title="${AppConfig.escapeHtml(studentWithMin)}">Terendah: ${AppConfig.escapeHtml(studentWithMin)}</p>
          </div>
        </div>
      </section>
    `;
    this.renderSheet(sheetContainer);
  },
  renderSheet(container) {
    const d = this.currentData;
    if (!d) return;
    const { currentClass, activeSubjects, students, subjectMetrics, walasUser, kepsekUser, reportDateLabel, year, semester, meta } = d;
    const phase = AppConfig.getClassPhase ? AppConfig.getClassPhase(currentClass) : 'Fase Fondasi';
    const cityLabel = (AppConfig.SCHOOL_PROFILE && AppConfig.SCHOOL_PROFILE.city) || 'Sedati';
    const dateFormatted = reportDateLabel || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const subjectThCols = activeSubjects.map(sub => {
      const code = AppConfig.resolveSubjectCode ? AppConfig.resolveSubjectCode(sub) : (sub.code || sub.name);
      return `<th class="leger-th-sub" title="${AppConfig.escapeHtml(sub.name)}">${AppConfig.escapeHtml(code)}</th>`;
    }).join('');
    const legendItems = activeSubjects.map(sub => {
      const code = AppConfig.resolveSubjectCode ? AppConfig.resolveSubjectCode(sub) : (sub.code || sub.name);
      return `<span class="leger-legend-item"><strong>${AppConfig.escapeHtml(code)}</strong>: ${AppConfig.escapeHtml(sub.name)}</span>`;
    }).join('');
    container.innerHTML = `
      <section class="card section-spacer leger-sheet">
        ${AppConfig.getOfficialKopHtml({ customClass: 'leger-kop', showDivider: false })}
        <div class="leger-title-box">
          <h2 class="leger-title">BUKU LEGER NILAI HASIL BELAJAR PESERTA DIDIK</h2>
          <p class="leger-subtitle">Tahun Ajaran ${AppConfig.escapeHtml(year)} · Semester ${semester === '1' ? '1 (Ganjil)' : '2 (Genap)'}</p>
        </div>
        <div class="leger-meta-grid">
          <div class="leger-meta-item">
            <span class="leger-meta-label">Rombongan Belajar:</span>
            <span class="leger-meta-val">${AppConfig.escapeHtml(currentClass.name)}</span>
          </div>
          <div class="leger-meta-item">
            <span class="leger-meta-label">Fase Belajar:</span>
            <span class="leger-meta-val">${AppConfig.escapeHtml(phase)}</span>
          </div>
          <div class="leger-meta-item">
            <span class="leger-meta-label">Wali Kelas:</span>
            <span class="leger-meta-val">${AppConfig.escapeHtml(walasUser.name || '-')}</span>
          </div>
          <div class="leger-meta-item">
            <span class="leger-meta-label">Kepala Sekolah:</span>
            <span class="leger-meta-val">${AppConfig.escapeHtml(kepsekUser.name || '-')}</span>
          </div>
        </div>
        <div class="table-wrap leger-table-wrap">
          <table id="leger-main-table" class="table leger-table">
            <thead>
              <tr>
                <th rowspan="2" class="leger-cell-no">No</th>
                <th rowspan="2" class="leger-cell-nis">NIS</th>
                <th rowspan="2" class="leger-cell-name">Nama Peserta Didik</th>
                <th rowspan="2" class="leger-cell-lp">L/P</th>
                <th colspan="${activeSubjects.length}" class="leger-th-group">Mata Pelajaran (Nilai Akhir)</th>
                <th colspan="3" class="leger-th-group">Prestasi Akademik</th>
                <th rowspan="2" class="col-char leger-cell-char">Karakter (P3)</th>
                <th rowspan="2" class="col-ekskul leger-cell-ekskul">Ekstrakurikuler</th>
                <th colspan="3" class="col-att leger-th-group">Ketidakhadiran</th>
                <th rowspan="2" class="col-note leger-cell-decision">Catatan / Keputusan</th>
              </tr>
              <tr>
                ${subjectThCols}
                <th class="leger-th-sub" title="Jumlah Nilai">JML</th>
                <th class="leger-th-sub" title="Rata-rata Nilai">RATA</th>
                <th class="leger-th-sub" title="Peringkat Kelas">PKT</th>
                <th class="col-att leger-th-sub" title="Sakit">S</th>
                <th class="col-att leger-th-sub" title="Izin">I</th>
                <th class="col-att leger-th-sub" title="Alpa / Tanpa Keterangan">A</th>
              </tr>
            </thead>
            <tbody id="leger-table-body">
              ${this.buildTableRows(students, activeSubjects)}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="4" class="text-right"><strong>Jumlah Nilai Rombel</strong></td>
                ${activeSubjects.map(sub => `<td class="leger-cell-score">${subjectMetrics[sub.id]?.sum || '-'}</td>`).join('')}
                <td class="leger-cell-total">${meta.maxTotal > 0 ? students.reduce((acc, s) => acc + s.totalScore, 0) : '-'}</td>
                <td class="leger-cell-avg">-</td>
                <td class="leger-cell-rank">-</td>
                <td class="col-char">-</td>
                <td class="col-ekskul">-</td>
                <td class="col-att">${meta.totalSick}</td>
                <td class="col-att">${meta.totalPermitted}</td>
                <td class="col-att">${meta.totalUnexcused}</td>
                <td class="col-note">-</td>
              </tr>
              <tr>
                <td colspan="4" class="text-right"><strong>Rata-rata Nilai Kelas</strong></td>
                ${activeSubjects.map(sub => `<td class="leger-cell-score">${subjectMetrics[sub.id]?.count > 0 ? subjectMetrics[sub.id].avg.toFixed(1) : '-'}</td>`).join('')}
                <td class="leger-cell-total">-</td>
                <td class="leger-cell-avg">${meta.classAvg.toFixed(2)}</td>
                <td class="leger-cell-rank">-</td>
                <td class="col-char">-</td>
                <td class="col-ekskul">-</td>
                <td class="col-att">-</td>
                <td class="col-att">-</td>
                <td class="col-att">-</td>
                <td class="col-note">-</td>
              </tr>
              <tr>
                <td colspan="4" class="text-right"><strong>Nilai Tertinggi</strong></td>
                ${activeSubjects.map(sub => `<td class="leger-cell-score">${subjectMetrics[sub.id]?.count > 0 ? subjectMetrics[sub.id].max : '-'}</td>`).join('')}
                <td class="leger-cell-total">${meta.maxTotal > 0 ? meta.maxTotal : '-'}</td>
                <td class="leger-cell-avg">-</td>
                <td class="leger-cell-rank">${meta.scoredStudentsCount > 0 ? 1 : '-'}</td>
                <td class="col-char">-</td>
                <td class="col-ekskul">-</td>
                <td class="col-att">-</td>
                <td class="col-att">-</td>
                <td class="col-att">-</td>
                <td class="col-note">-</td>
              </tr>
              <tr>
                <td colspan="4" class="text-right"><strong>Nilai Terendah</strong></td>
                ${activeSubjects.map(sub => `<td class="leger-cell-score">${subjectMetrics[sub.id]?.count > 0 ? subjectMetrics[sub.id].min : '-'}</td>`).join('')}
                <td class="leger-cell-total">${meta.minTotal > 0 ? meta.minTotal : '-'}</td>
                <td class="leger-cell-avg">-</td>
                <td class="leger-cell-rank">${meta.maxRank > 0 ? meta.maxRank : '-'}</td>
                <td class="col-char">-</td>
                <td class="col-ekskul">-</td>
                <td class="col-att">-</td>
                <td class="col-att">-</td>
                <td class="col-att">-</td>
                <td class="col-note">-</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div class="leger-legend">
          <span class="leger-legend-title">Keterangan Kode Mapel:</span>
          <div class="leger-legend-list">${legendItems}</div>
        </div>
        <div class="leger-signatures">
          <div class="leger-sig-box">
            <p class="leger-sig-title">Mengetahui,</p>
            <p class="leger-sig-role">Kepala SD Muhammadiyah 1 Sedati</p>
            <div class="leger-sig-spacer"></div>
            <p class="leger-sig-name">${AppConfig.escapeHtml(kepsekUser.name)}</p>
            <p class="leger-sig-nbm">${AppConfig.escapeHtml(kepsekUser.label || 'NBM')}: ${AppConfig.escapeHtml(kepsekUser.nbm || '-')}</p>
          </div>
          <div class="leger-sig-box">
            <p class="leger-sig-title">${AppConfig.escapeHtml(cityLabel)}, ${dateFormatted}</p>
            <p class="leger-sig-role">Wali Kelas ${AppConfig.escapeHtml(currentClass.name)}</p>
            <div class="leger-sig-spacer"></div>
            <p class="leger-sig-name">${AppConfig.escapeHtml(walasUser.name || '-')}</p>
            <p class="leger-sig-nbm">NBM: ${AppConfig.escapeHtml(walasUser.nbm || '-')}</p>
          </div>
        </div>
      </section>
    `;
  },
  buildTableRows(students, subjects) {
    return students.map((st, idx) => {
      const subjectCols = subjects.map(sub => {
        const val = st.subjectScores[sub.id];
        return `<td class="leger-cell-score ${val === null ? 'empty' : ''}">${val !== null ? val : '-'}</td>`;
      }).join('');
      const charVal = st.avgChar !== null ? AppConfig.numericToCharacterGrade(st.avgChar) : '-';
      return `
        <tr class="leger-row" data-id="${st.id}" data-name="${AppConfig.escapeHtml(st.name.toLowerCase())}" data-nis="${AppConfig.escapeHtml(st.nis)}">
          <td class="leger-cell-no">${st.initialNo || (idx + 1)}</td>
          <td class="leger-cell-nis">${AppConfig.escapeHtml(st.nis)}</td>
          <td class="leger-cell-name" title="${AppConfig.escapeHtml(st.name)}">${AppConfig.escapeHtml(st.name)}</td>
          <td class="leger-cell-lp">${st.gender}</td>
          ${subjectCols}
          <td class="leger-cell-total">${st.totalScore > 0 ? st.totalScore : '-'}</td>
          <td class="leger-cell-avg">${st.avgScore > 0 ? st.avgScore.toFixed(2) : '-'}</td>
          <td class="leger-cell-rank">${st.rank ? st.rank : '-'}</td>
          <td class="col-char leger-cell-char">${charVal}</td>
          <td class="col-ekskul leger-cell-ekskul" title="${AppConfig.escapeHtml(st.ekskulText)}">${AppConfig.escapeHtml(st.ekskulText)}</td>
          <td class="col-att leger-cell-att">${st.sick}</td>
          <td class="col-att leger-cell-att">${st.permitted}</td>
          <td class="col-att leger-cell-att">${st.unexcused}</td>
          <td class="col-note leger-cell-decision" title="${AppConfig.escapeHtml(st.decisionText)}">${AppConfig.escapeHtml(st.decisionText)}</td>
        </tr>
      `;
    }).join('');
  },
  getFilteredSortedStudents() {
    if (!this.currentData) return [];
    const key = this.currentSort || 'no';
    const q = (this.currentFilter || '').toLowerCase();
    const list = [...this.currentData.students].filter(st => {
      if (!q) return true;
      return String(st.name || '').toLowerCase().includes(q) || String(st.nis || '').toLowerCase().includes(q);
    });
    if (key === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'id'));
    } else if (key === 'rank') {
      list.sort((a, b) => (a.rank || 9999) - (b.rank || 9999) || (b.totalScore - a.totalScore) || a.name.localeCompare(b.name, 'id'));
    } else if (key === 'nis') {
      list.sort((a, b) => a.nis.localeCompare(b.nis));
    } else {
      list.sort((a, b) => a.initialNo - b.initialNo);
    }
    return list;
  },
  applySort(key) {
    if (!this.currentData) return;
    this.currentSort = key || 'no';
    const sorted = this.getFilteredSortedStudents();
    const tbody = document.getElementById('leger-table-body');
    if (tbody) {
      tbody.innerHTML = this.buildTableRows(sorted, this.currentData.activeSubjects);
    }
  },
  applyFilter(query) {
    this.currentFilter = String(query || '').trim();
    const tbody = document.getElementById('leger-table-body');
    if (tbody && this.currentData) {
      tbody.innerHTML = this.buildTableRows(this.getFilteredSortedStudents(), this.currentData.activeSubjects);
    }
  },
  toggleColClass(cls, show) {
    const cells = document.querySelectorAll(`.${cls}`);
    cells.forEach(el => {
      el.classList.toggle('hidden', !show);
    });
  },
  exportExcel() {
    if (!window.XLSX) {
      alert('Library SheetJS (XLSX) belum siap dimuat.');
      return;
    }
    const d = this.currentData;
    if (!d) {
      alert('Tidak ada data leger untuk diunduh.');
      return;
    }
    const { currentClass, activeSubjects, subjectMetrics, walasUser, kepsekUser, reportDateLabel, year, semester, meta } = d;
    const students = this.getFilteredSortedStudents();
    const showChar = document.getElementById('toggle-col-char')?.checked !== false;
    const showEks = document.getElementById('toggle-col-ekskul')?.checked !== false;
    const showAtt = document.getElementById('toggle-col-att')?.checked !== false;
    const showNote = document.getElementById('toggle-col-note')?.checked !== false;
    const cityLabel = (AppConfig.SCHOOL_PROFILE && AppConfig.SCHOOL_PROFILE.city) || 'Sedati';
    const aoa = [
      ...AppConfig.getOfficialKopAoa('BUKU LEGER NILAI HASIL BELAJAR PESERTA DIDIK (E-RAPOR)'),
      [''],
      ['Rombongan Belajar:', currentClass.name, '', 'Tahun Ajaran:', year],
      ['Fase Belajar:', AppConfig.getClassPhase ? AppConfig.getClassPhase(currentClass) : 'Fase Fondasi', '', 'Semester:', semester === '1' ? '1 (Ganjil)' : '2 (Genap)'],
      ['Wali Kelas:', walasUser.name || '-', '', 'Kepala Sekolah:', kepsekUser.name],
      []
    ];
    const headerRow1 = ['No', 'NIS', 'NISN', 'Nama Peserta Didik', 'L/P'];
    activeSubjects.forEach(s => {
      const code = AppConfig.resolveSubjectCode ? AppConfig.resolveSubjectCode(s) : (s.code || s.name);
      headerRow1.push(`${code} (${s.name})`);
    });
    headerRow1.push('Jumlah', 'Rata-rata', 'Peringkat');
    if (showChar) headerRow1.push('Karakter (P3)');
    if (showEks) headerRow1.push('Ekstrakurikuler');
    if (showAtt) headerRow1.push('Sakit', 'Izin', 'Alpa');
    if (showNote) headerRow1.push('Catatan / Keputusan');
    aoa.push(headerRow1);
    students.forEach((st, idx) => {
      const row = [
        idx + 1,
        st.nis,
        st.nisn,
        st.name,
        st.gender
      ];
      activeSubjects.forEach(sub => {
        row.push(st.subjectScores[sub.id] !== null ? st.subjectScores[sub.id] : '');
      });
      row.push(
        st.totalScore > 0 ? st.totalScore : '',
        st.avgScore > 0 ? Number(st.avgScore.toFixed(2)) : '',
        st.rank || ''
      );
      if (showChar) row.push(st.avgChar !== null ? AppConfig.numericToCharacterGrade(st.avgChar) : '');
      if (showEks) row.push(st.ekskulText);
      if (showAtt) row.push(st.sick, st.permitted, st.unexcused);
      if (showNote) row.push(st.decisionText);
      aoa.push(row);
    });
    const appendSummaryRow = (label, mapValuesFn) => {
      const r = [label, '', '', '', ''];
      activeSubjects.forEach(sub => r.push(mapValuesFn(sub)));
      return r;
    };
    const appendTrailingBlanks = (r, { total = '', avg = '', rank = '', sick = '', perm = '', unexc = '' } = {}) => {
      r.push(total, avg, rank);
      if (showChar) r.push('');
      if (showEks) r.push('');
      if (showAtt) r.push(sick, perm, unexc);
      if (showNote) r.push('');
      return r;
    };
    aoa.push([]);
    aoa.push(appendTrailingBlanks(
      appendSummaryRow('JUMLAH NILAI', (sub) => subjectMetrics[sub.id]?.sum || 0),
      { total: d.students.reduce((acc, s) => acc + s.totalScore, 0), sick: meta.totalSick, perm: meta.totalPermitted, unexc: meta.totalUnexcused }
    ));
    aoa.push(appendTrailingBlanks(
      appendSummaryRow('RATA-RATA KELAS', (sub) => (subjectMetrics[sub.id]?.count > 0 ? Number(subjectMetrics[sub.id].avg.toFixed(1)) : '')),
      { avg: Number(meta.classAvg.toFixed(2)) }
    ));
    aoa.push(appendTrailingBlanks(
      appendSummaryRow('NILAI TERTINGGI', (sub) => (subjectMetrics[sub.id]?.count > 0 ? subjectMetrics[sub.id].max : '')),
      { total: meta.maxTotal, rank: meta.scoredStudentsCount > 0 ? 1 : '' }
    ));
    aoa.push(appendTrailingBlanks(
      appendSummaryRow('NILAI TERENDAH', (sub) => (subjectMetrics[sub.id]?.count > 0 ? subjectMetrics[sub.id].min : '')),
      { total: meta.minTotal, rank: meta.maxRank > 0 ? meta.maxRank : '' }
    ));
    aoa.push([]);
    aoa.push([]);
    const dateFormatted = reportDateLabel || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    aoa.push(['Mengetahui,', '', '', '', '', '', '', `${cityLabel}, ${dateFormatted}`]);
    aoa.push(['Kepala SD Muhammadiyah 1 Sedati', '', '', '', '', '', '', `Wali Kelas ${currentClass.name}`]);
    aoa.push([]);
    aoa.push([]);
    aoa.push([]);
    aoa.push([kepsekUser.name, '', '', '', '', '', '', walasUser.name || '-']);
    aoa.push([`${kepsekUser.label || 'NBM'}: ${kepsekUser.nbm || '-'}`, '', '', '', '', '', '', `NBM: ${walasUser.nbm || '-'}`]);
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const colWidths = [
      { wch: 5 },
      { wch: 12 },
      { wch: 14 },
      { wch: 30 },
      { wch: 6 }
    ];
    activeSubjects.forEach(() => colWidths.push({ wch: 16 }));
    colWidths.push({ wch: 10 }, { wch: 10 }, { wch: 10 });
    if (showChar) colWidths.push({ wch: 14 });
    if (showEks) colWidths.push({ wch: 30 });
    if (showAtt) colWidths.push({ wch: 8 }, { wch: 8 }, { wch: 8 });
    if (showNote) colWidths.push({ wch: 25 });
    ws['!cols'] = colWidths;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Leger Rapor');
    const safeClassName = currentClass.name.replace(/[^A-Za-z0-9]+/g, '_');
    const safeYear = String(year).replace(/[^A-Za-z0-9]+/g, '-');
    const fileName = `Leger_Rapor_${safeClassName}_${safeYear}_Sem${semester}.xlsx`;
    XLSX.writeFile(wb, fileName);
  }
};
window.LegerModule = LegerModule;