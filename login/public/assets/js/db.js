const DB = {
  _read(path, fallback = null) {
    if (!isDBReady()) return Promise.resolve(fallback);
    return db.ref(path).once('value').then((snap) => snap.val() ?? fallback);
  },
  _readCollection(path, fallback = {}) {
    return this._read(path, fallback);
  },
  _buildUnitFlags(assignments = []) {
    const flags = {};
    AppConfig.normalizeAssignments(assignments).forEach((item) => {
      const key = item.replace(/[.$#\[\]\/]/g, '_');
      flags[key] = true;
      if (key.startsWith('GURU_EKSTRA_')) flags.GURU_EKSTRA = true;
      if (key.startsWith('GURU_KELAS_')) flags.GURU_KELAS = true;
    });
    return flags;
  },
  _sanitizeUserPayload(data = {}) {
    const safeData = { ...data };
    delete safeData.password;
    if (Array.isArray(safeData.assignments)) {
      const flags = this._buildUnitFlags(safeData.assignments);
      safeData.unitFlags = Object.keys(flags).length ? flags : null;
    }
    return safeData;
  },
  async backfillUnitFlags() {
    if (!isDBReady() || !this._currentUserIsAdmin()) return;
    const users = await this.getAllUsers();
    const updates = {};
    Object.entries(users || {}).forEach(([uid, user]) => {
      const flags = this._buildUnitFlags(AppConfig.getRoleAssignments(user));
      const current = user.unitFlags || {};
      const same = JSON.stringify(Object.keys(flags).sort()) === JSON.stringify(Object.keys(current).sort());
      if (!same) updates[`users/${uid}/unitFlags`] = Object.keys(flags).length ? flags : null;
    });
    if (Object.keys(updates).length) await db.ref().update(updates);
  },
  _currentUserIsAdmin() {
    return !!(typeof Auth !== 'undefined' && (Auth.currentRole === AppConfig.ROLES.ADMIN || (Auth.currentAssignments || []).some((a) => a.startsWith('WAKA_') || a === 'TIM_IT')));
  },
  async _canManageClass(classId) {
    if (!classId || typeof Auth === 'undefined' || !Auth.currentUser) return true;
    if (this._currentUserIsAdmin()) return true;
    const isKesiswaan = (Auth.currentAssignments || []).some((a) => a === 'WAKA_KESISWAAN' || a === 'STAF_KESISWAAN') || Auth.currentRole === AppConfig.ROLES.STUDENT_AFFAIRS;
    if (isKesiswaan) return true;
    const classes = await this.getClasses();
    const cls = classes[classId] || null;
    return !!(cls && (cls.teacherId === Auth.currentUser.uid || (cls.subjectTeachers && Object.values(cls.subjectTeachers).includes(Auth.currentUser.uid))));
  },
  _buildAttendancePayload(data = {}) {
    const payload = {};
    if (data.time_in) payload.time_in = data.time_in;
    if (data.location_in) payload.location_in = data.location_in;
    if (data.time_out) payload.time_out = data.time_out;
    if (data.location_out) payload.location_out = data.location_out;
    if (data.proof_url) payload.proof_url = data.proof_url;
    if (data.proofUrl) payload.proof_url = data.proofUrl;
    if (data.proof_url_in) payload.proof_url_in = data.proof_url_in;
    if (data.proofUrlIn) payload.proof_url_in = data.proofUrlIn;
    if (data.proof_url_out) payload.proof_url_out = data.proof_url_out;
    if (data.proofUrlOut) payload.proof_url_out = data.proofUrlOut;
    if (data.late_reason) payload.late_reason = data.late_reason;
    if (data.lateReason) payload.late_reason = data.lateReason;
    if (data.appeal_status) payload.appeal_status = data.appeal_status;
    if (data.appealStatus) payload.appeal_status = data.appealStatus;
    if (data.appeal_note) payload.appeal_note = data.appeal_note;
    if (data.appealNote) payload.appeal_note = data.appealNote;
    if (data.appeal_reviewed_by) payload.appeal_reviewed_by = data.appeal_reviewed_by;
    if (data.appealReviewedBy) payload.appeal_reviewed_by = data.appealReviewedBy;
    if (data.appeal_reviewed_at) payload.appeal_reviewed_at = data.appeal_reviewed_at;
    if (data.appealReviewedAt) payload.appeal_reviewed_at = data.appealReviewedAt;
    if (data.attendance_type) payload.attendance_type = data.attendance_type;
    if (data.activity_name && data.attendance_type !== 'daily') payload.activity_name = data.activity_name;
    if (data.client_action_timestamp) payload.client_action_timestamp = data.client_action_timestamp;
    if (data.accuracy !== undefined && data.accuracy !== null) payload.accuracy = Number(data.accuracy);
    if (data.submission_source) payload.submission_source = data.submission_source;
    return payload;
  },
  _serializeStudentAttendance(data = {}) {
    const normalized = {};
    Object.entries(data || {}).forEach(([studentId, status]) => {
      if (['H', 'S', 'I', 'A'].includes(status)) normalized[studentId] = status;
    });
    return normalized;
  },
  async getUser(uid) {
    return this._read(`users/${uid}`, null);
  },
  async getAllUsers() {
    return this._readCollection('users', {});
  },
  async getUsersByRole(role) {
    const users = await this.getAllUsers();
    return this.toArray(users).filter(u => u.role === role);
  },
  async saveUser(uid, data) {
    if (!isDBReady()) return;
    await db.ref(`users/${uid}`).update(this._sanitizeUserPayload(data));
  },
  async saveProfilePhoto(uid, base64Data, mimeType = 'image/jpeg') {
    if (!uid || !base64Data) return null;
    const fileUrl = await DriveBridge.uploadProfilePhoto(uid, base64Data, mimeType);
    if (!fileUrl) return null;
    await db.ref(`users/${uid}/photoURL`).set(fileUrl);
    return fileUrl;
  },
  async removeProfilePhoto(uid) {
    if (!uid || !isDBReady()) return;
    await db.ref(`users/${uid}/photoURL`).remove();
  },
  async uploadDriveFile(fileName, mimeType, base64Data, folderId = null) {
    if (!fileName || !mimeType || !base64Data) return null;
    const result = await DriveBridge.uploadBase64({ fileName, mimeType, base64Data, folderId });
    return result.fileUrl || null;
  },
  async uploadFile(file, options = {}) {
    return DriveBridge.uploadFile(file, options);
  },
  async createUserInDB(uid, data) {
    if (!isDBReady()) return;
    await db.ref(`users/${uid}`).set({
      ...this._sanitizeUserPayload(data),
      createdAt: firebase.database.ServerValue.TIMESTAMP
    });
  },
  async deleteUser(uid) {
    if (!isDBReady()) return;
    await db.ref(`users/${uid}`).remove();
  },
  async getSettings() {
    const defaultSettings = AppConfig.DEFAULT_SETTINGS;
    if (!isDBReady()) return defaultSettings;
    const snap = await db.ref('settings').once('value');
    const current = snap.val() || {};
    return AppConfig.normalizeSettings(current);
  },
  async updateSettings(data) {
    if (!isDBReady()) return;
    await db.ref('settings').update(data);
  },
  async getSchoolSettings() {
    const defaultSettings = {
      location: {
        lat: null,
        lng: null,
        radius_meters: null
      }
    };
    if (!isDBReady()) return defaultSettings;
    const snap = await db.ref('school_settings').once('value');
    const current = snap.val() || {};
    return {
      ...defaultSettings,
      ...current,
      location: {
        lat: current.location?.lat ?? null,
        lng: current.location?.lng ?? null,
        radius_meters: current.location?.radius_meters ?? null
      }
    };
  },
  async updateSchoolSettings(data) {
    if (!isDBReady()) return;
    await db.ref('school_settings').update(data);
  },
  async getTeacherAttendance(dateStr, teacherId) {
    return this._read(`teacher_attendance/${dateStr}/${teacherId}`, null);
  },
  async getTeacherAttendanceByDate(dateStr) {
    return this._readCollection(`teacher_attendance/${dateStr}`, {});
  },
  async getTeacherAttendanceRange(startDate, endDate) {
    if (!isDBReady()) return {};
    const snap = await db.ref('teacher_attendance').orderByKey().startAt(startDate).endAt(endDate).once('value');
    return snap.val() || {};
  },
  async getTeacherAttendanceHistory(teacherId, limit = 60) {
    if (!isDBReady()) return [];
    const snap = await db.ref('teacher_attendance').limitToLast(limit).once('value');
    const val = snap.val() || {};
    const history = [];
    Object.entries(val).forEach(([dateStr, byTeacher]) => {
      if (byTeacher && byTeacher[teacherId]) {
        history.push({ date: dateStr, ...byTeacher[teacherId] });
      }
    });
    return history.sort((a, b) => b.date.localeCompare(a.date));
  },
  async getClassMonthlyLeaves(classId, monthStr) {
    if (!isDBReady()) return [];
    const snap = await db.ref('student_affairs/leaves').once('value');
    const val = snap.val() || {};
    const students = await this.getStudentsByClass(classId);
    const stuIds = new Set(Object.keys(students || {}));
    const leaves = [];
    Object.entries(val).forEach(([id, l]) => {
      if (l && stuIds.has(l.studentId)) {
        if (!monthStr || (l.startDate && l.startDate.startsWith(monthStr))) {
          leaves.push({ id, ...l });
        }
      }
    });
    return leaves;
  },
  async saveTeacherAttendance(dateStr, teacherId, data) {
    if (!isDBReady()) return;
    const isAdmin = this._currentUserIsAdmin();
    if (typeof Auth !== 'undefined' && Auth.currentUser && teacherId !== Auth.currentUser.uid && !isAdmin) {
      throw new Error('Anda tidak berwenang mengubah presensi guru lain.');
    }
    const payload = this._buildAttendancePayload(data || {});
    if (!Object.keys(payload).length) return;
    await db.ref(`teacher_attendance/${dateStr}/${teacherId}`).update(payload);
  },
  async saveTeacherAttendanceProof(dateStr, teacherId, base64Data, mimeType = 'image/jpeg', type = 'in') {
    if (!base64Data) return null;
    const fileUrl = await DriveBridge.uploadAttendanceProof(dateStr, teacherId, base64Data, mimeType);
    if (!fileUrl) return null;
    const proofPatch = type === 'out'
      ? { proof_url_out: fileUrl }
      : { proof_url_in: fileUrl, proof_url: fileUrl };
    await this.saveTeacherAttendance(dateStr, teacherId, proofPatch);
    return fileUrl;
  },
  async submitTeacherAttendanceToWorker({ dateStr, teacherId, type, photoDataUrl, location, accuracy, isUmmi, roleGroup, lateReason, attendanceType, activityName, clientTimestamp, actionTimeStr }) {
    const workerUrl = (window.CLOUDFLARE_ATTENDANCE_WORKER_URL || '').trim();
    const actionIso = clientTimestamp || new Date().toISOString();
    const actionDate = new Date(actionIso);
    const timeStr = actionTimeStr || new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).format(isNaN(actionDate.getTime()) ? new Date() : actionDate).replace('.', ':');
    const directPayload = {
      ...(type === 'in' ? { time_in: timeStr } : {}),
      ...(type === 'out' ? { time_out: timeStr } : {}),
      ...(location ? (type === 'in' ? { location_in: location } : { location_out: location }) : {}),
      ...(lateReason ? { late_reason: lateReason, appeal_status: 'pending', appeal_created_at: actionIso } : {}),
      ...(attendanceType ? { attendance_type: attendanceType } : {}),
      ...(activityName ? { activity_name: activityName } : {}),
      client_action_timestamp: actionIso,
      accuracy: Number(accuracy || 0)
    };
    const executeDirectFallback = async (reason = 'direct') => {
      const rules = await this.getSettings().then(s => s?.attendanceRules || {}).catch(() => ({}));
      const sched = AppConfig.getAttendanceSchedule(rules, isUmmi, new Date(actionIso));
      if (typeof AppConfig !== 'undefined' && AppConfig.validateAttendanceWindow) {
        const val = AppConfig.validateAttendanceWindow(type, sched, timeStr || new Date(actionIso));
        if (!val.allowed) {
          throw new Error(val.reason);
        }
      }
      await this.saveTeacherAttendance(dateStr, teacherId, {
        ...directPayload,
        submission_source: reason
      });
      if (photoDataUrl) {
        void this.saveTeacherAttendanceProof(dateStr, teacherId, photoDataUrl, 'image/jpeg', type);
      }
      return { status: 'success', proof_url: '', record: directPayload, serverTimestamp: actionIso, source: reason };
    };
    if (!workerUrl || workerUrl.includes('your-subdomain')) {
      return executeDirectFallback('no_worker_configured');
    }
    let controller = null;
    let timeoutId = null;
    try {
      const user = typeof firebase !== 'undefined' && firebase.auth ? firebase.auth().currentUser : null;
      const idToken = user ? await user.getIdToken() : '';
      if (typeof AbortController !== 'undefined') {
        controller = new AbortController();
        timeoutId = setTimeout(() => controller.abort(), 8500);
      }
      const response = await fetch(workerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: 'Bearer ' + idToken } : {})
        },
        signal: controller ? controller.signal : undefined,
        body: JSON.stringify({
          dateStr,
          teacherId,
          type,
          photoDataUrl,
          location,
          accuracy,
          isUmmi: !!isUmmi,
          roleGroup: roleGroup || (isUmmi ? 'ummi' : 'gtk'),
          clientTimestamp: actionIso,
          lateReason: lateReason || '',
          attendance_type: attendanceType || '',
          activity_name: activityName || ''
        })
      });
      if (timeoutId) clearTimeout(timeoutId);
      let result = {};
      try {
        result = await response.json();
      } catch (errParse) {
        result = { status: 'error', message: 'Respons worker tidak valid JSON.' };
      }
      if (response.ok && result.status === 'success') {
        return result;
      }
      if (response.status === 400 || response.status === 403) {
        throw new Error(result && result.message ? result.message : 'Presensi ditolak oleh aturan sistem.');
      }
      return await executeDirectFallback('worker_http_' + response.status);
    } catch (err) {
      if (timeoutId) clearTimeout(timeoutId);
      const msg = String(err && err.message ? err.message : err);
      if (msg.includes('Presensi ditolak') || msg.includes('di luar area') || msg.includes('libur') || msg.includes('baru dibuka') || msg.includes('belum dibuka') || msg.includes('belum dapat dilakukan')) {
        throw err;
      }
      return await executeDirectFallback('worker_fallback');
    }
  },
  async getDailyStudentAttendance(dateStr, classId) {
    return this._readCollection(`student_attendance_daily/${dateStr}/${classId}`, {});
  },
  async getDailyStudentAttendanceByDate(dateStr) {
    return this._readCollection(`student_attendance_daily/${dateStr}`, {});
  },
  async getStudentAbsenceContextByDate(dateStr, studentIds = null) {
    if (!isDBReady() || !dateStr) return {};
    const targetSet = Array.isArray(studentIds) && studentIds.length ? new Set(studentIds) : null;
    const [leavesRaw, dailyByClass] = await Promise.all([
      this._readCollection('student_affairs/leaves', {}).catch(() => ({})),
      this.getDailyStudentAttendanceByDate(dateStr).catch(() => ({}))
    ]);
    const dailyMap = {};
    Object.values(dailyByClass || {}).forEach((clsAtt) => {
      if (!clsAtt || typeof clsAtt !== 'object') return;
      Object.entries(clsAtt).forEach(([sid, code]) => {
        if (!targetSet || targetSet.has(sid)) dailyMap[sid] = code;
      });
    });
    const leaveMap = {};
    Object.entries(leavesRaw || {}).forEach(([id, l]) => {
      if (!l || !l.studentId) return;
      if (targetSet && !targetSet.has(l.studentId)) return;
      const start = String(l.startDate || '').trim();
      const end = String(l.endDate || l.startDate || '').trim();
      if (!start || start > dateStr || end < dateStr) return;
      if (l.status === 'Ditolak') return;
      const prev = leaveMap[l.studentId];
      if (!prev || (l.status === 'Disetujui' && prev.status !== 'Disetujui')) {
        leaveMap[l.studentId] = { id, ...l };
      }
    });
    const allIds = new Set([...Object.keys(dailyMap), ...Object.keys(leaveMap)]);
    const codeLabel = { H: 'Hadir', S: 'Sakit', I: 'Izin', A: 'Alpa' };
    const result = {};
    allIds.forEach((sid) => {
      const dailyCode = dailyMap[sid] || '';
      const leave = leaveMap[sid] || null;
      let code = '';
      let isAbsent = false;
      let hasNotice = false;
      let summaryText = '';
      if (dailyCode && dailyCode !== 'H') {
        code = dailyCode;
        isAbsent = true;
        hasNotice = true;
        summaryText = leave
          ? `${codeLabel[dailyCode] || dailyCode} KBM (${leave.type || codeLabel[dailyCode]}${leave.status ? ` · ${leave.status}` : ''})`
          : `Absen KBM: ${codeLabel[dailyCode] || dailyCode}`;
      } else if (leave) {
        const leaveCode = leave.type === 'Sakit' ? 'S' : 'I';
        if (dailyCode === 'H') {
          code = 'H';
          isAbsent = false;
          hasNotice = true;
          summaryText = `Catatan Izin (${leave.type || 'Izin'} · ${leave.status || 'Diajukan'}), ditandai Hadir di KBM`;
        } else if (leave.status === 'Disetujui') {
          code = leaveCode;
          isAbsent = true;
          hasNotice = true;
          summaryText = `Izin KBM: ${leave.type || 'Izin'} (Disetujui)`;
        } else {
          code = leaveCode;
          isAbsent = false;
          hasNotice = true;
          summaryText = `Izin Diajukan: ${leave.type || 'Izin'}`;
        }
      }
      if (hasNotice) {
        result[sid] = {
          code,
          statusLabel: codeLabel[code] || (leave ? (leave.type || 'Izin') : ''),
          dailyCode,
          leave,
          isAbsent,
          hasNotice,
          reason: (leave && leave.reason) || '',
          summaryText
        };
      }
    });
    return result;
  },
  async saveDailyStudentAttendance(dateStr, classId, data) {
    if (!isDBReady()) return;
    if (typeof Auth !== 'undefined' && Auth.currentUser && !this._currentUserIsAdmin()) {
      const canManage = await this._canManageClass(classId);
      if (!canManage) {
        throw new Error('Anda tidak berwenang mengisi absensi kelas ini.');
      }
    }
    const normalized = this._serializeStudentAttendance(data);
    if (!Object.keys(normalized).length) return;
    await db.ref(`student_attendance_daily/${dateStr}/${classId}`).update(normalized);
  },
  async getMonthlyStudentAttendance(monthStr, classId = null) {
    if (!isDBReady() || !monthStr) return {};
    const snap = await db.ref('student_attendance_daily')
      .orderByKey()
      .startAt(`${monthStr}-01`)
      .endAt(`${monthStr}-31`)
      .once('value');
    const val = snap.val() || {};
    if (!classId) return val;
    const result = {};
    Object.entries(val).forEach(([date, classMap]) => {
      if (classMap && classMap[classId]) {
        result[date] = classMap[classId];
      }
    });
    return result;
  },
  async syncLeaveToAttendance(leaveData) {
    if (!isDBReady() || !leaveData || !leaveData.studentId || !leaveData.startDate) return;
    const student = await this.getStudent(leaveData.studentId);
    const classId = student?.classId || leaveData.classId;
    if (!classId) return;
    const status = leaveData.status;
    let targetAtt = null;
    if (status === 'Ditolak') {
      targetAtt = 'A';
    } else if (status === 'Disetujui') {
      targetAtt = (leaveData.type === 'Sakit') ? 'S' : 'I';
    }
    if (!targetAtt) return;
    const start = new Date(leaveData.startDate);
    const end = leaveData.endDate ? new Date(leaveData.endDate) : new Date(leaveData.startDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return;
    const updates = {};
    const cur = new Date(start);
    while (cur <= end) {
      const dStr = cur.toISOString().slice(0, 10);
      updates[`student_attendance_daily/${dStr}/${classId}/${leaveData.studentId}`] = targetAtt;
      cur.setDate(cur.getDate() + 1);
    }
    if (Object.keys(updates).length > 0) {
      await db.ref().update(updates);
    }
  },
  async reviewStudentLeave(leaveId, newStatus, reviewerNote = '') {
    if (!isDBReady() || !leaveId || !newStatus) return;
    const snap = await db.ref(`student_affairs/leaves/${leaveId}`).once('value');
    const current = snap.val();
    if (!current) throw new Error('Data perizinan tidak ditemukan.');
    const reviewer = (Auth.userData && Auth.userData.name) || Auth.currentUser?.uid || 'Petugas';
    const updates = {
      status: newStatus,
      reviewedBy: reviewer,
      reviewedAt: new Date().toISOString(),
      updatedAt: firebase.database.ServerValue.TIMESTAMP,
      updatedBy: Auth.currentUser ? Auth.currentUser.uid : ''
    };
    if (reviewerNote) updates.reviewerNote = reviewerNote;
    await db.ref(`student_affairs/leaves/${leaveId}`).update(updates);
    await this.syncLeaveToAttendance({ ...current, ...updates, id: leaveId });
  },
  async getCharacters() {
    if (!isDBReady()) return {};
    const snap = await db.ref('characters').orderByChild('order').once('value');
    return snap.val() || {};
  },
  async saveCharacter(id, data) {
    if (!isDBReady()) return null;
    const ref = id ? db.ref(`characters/${id}`) : db.ref('characters').push();
    await ref.set(data);
    return ref.key;
  },
  async deleteCharacter(id) {
    if (!isDBReady()) return;
    await db.ref(`characters/${id}`).remove();
  },
  async getClasses() {
    return this._readCollection('classes', {});
  },
  async getAllClasses() {
    return this.getClasses();
  },
  async getClassesForTeacher(teacherUid) {
    const classes = await this.getClasses();
    return this.toArray(classes).filter(c => {
      const isWali = c.teacherId === teacherUid;
      const isMapel = c.subjectTeachers && Object.values(c.subjectTeachers).includes(teacherUid);
      return isWali || isMapel;
    });
  },
  buildTeachingLabels(userId, classes, subjects) {
    return AppConfig.buildTeachingLabels(userId, classes, subjects);
  },
  async saveClass(id, data) {
    if (!isDBReady()) return null;
    if (id) {
      await db.ref(`classes/${id}`).update(data);
      return id;
    }
    const ref = db.ref('classes').push();
    await ref.set(data);
    return ref.key;
  },
  async deleteClass(id) {
    if (!isDBReady()) return;
    await db.ref(`classes/${id}`).remove();
  },
  async saveClassSubjectTeachers(classId, subjectTeachers) {
    if (!isDBReady() || !classId) return;
    const updates = {};
    updates[`classes/${classId}/subjectTeachers`] = subjectTeachers;
    try {
      const [schedSnap, usersSnap] = await Promise.all([
        db.ref('curriculum/schedules').once('value'),
        db.ref('users').once('value')
      ]);
      const scheds = schedSnap.val() || {};
      const users = usersSnap.val() || {};
      for (const [sId, slot] of Object.entries(scheds)) {
        if (slot && slot.classId === classId && slot.subjectId && subjectTeachers[slot.subjectId]) {
          const newTeacherId = subjectTeachers[slot.subjectId];
          const newTeacherName = users[newTeacherId]?.name || users[newTeacherId]?.displayName || '';
          if (slot.teacherId !== newTeacherId) {
            updates[`curriculum/schedules/${sId}/teacherId`] = newTeacherId;
            updates[`curriculum/schedules/${sId}/teacherName`] = newTeacherName;
          }
        }
      }
      await db.ref().update(updates);
    } catch (err) {
      await db.ref(`classes/${classId}/subjectTeachers`).set(subjectTeachers);
    }
  },
  async getClassSubjects(classId) {
    if (!classId || !isDBReady()) return [];
    const [classes, subjects, users] = await Promise.all([
      this.getClasses(),
      this.getSubjects(),
      this.getAllUsers()
    ]);
    const cls = classes[classId];
    if (!cls) return [];
    const st = cls.subjectTeachers || {};
    const subMap = subjects || {};
    const userMap = users || {};
    const subKeys = Object.keys(st);
    if (!subKeys.length) {
      return this.toArray(subMap).sort((a, b) => (a.order || 0) - (b.order || 0)).map(s => ({
        id: s.id,
        name: s.name,
        category: s.category || 'standar',
        order: s.order || 99,
        teacherId: cls.teacherId || '',
        teacherName: cls.teacherId && userMap[cls.teacherId] ? userMap[cls.teacherId].name : 'Default Wali Kelas'
      }));
    }
    const result = [];
    for (const subId of subKeys) {
      const meta = subMap[subId] || (cls.customSubjects && cls.customSubjects[subId]) || { id: subId, name: subId, category: 'standar', order: 99 };
      const teacherId = st[subId] || '';
      const teacher = teacherId && userMap[teacherId] ? userMap[teacherId] : null;
      result.push({
        id: subId,
        name: meta.name || subId,
        category: meta.category || 'standar',
        order: meta.order !== undefined ? meta.order : 99,
        teacherId: teacherId,
        teacherName: teacher ? teacher.name : (cls.teacherId && userMap[cls.teacherId] ? `${userMap[cls.teacherId].name} (Wali Kelas)` : 'Belum Ditugaskan')
      });
    }
    return result.sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name));
  },
  async addSubjectToClass(classId, subjectId, teacherId = '') {
    if (!isDBReady() || !classId || !subjectId) return;
    await db.ref(`classes/${classId}/subjectTeachers/${subjectId}`).set(teacherId);
  },
  async removeSubjectFromClass(classId, subjectId) {
    if (!isDBReady() || !classId || !subjectId) return;
    await db.ref(`classes/${classId}/subjectTeachers/${subjectId}`).remove();
  },
  async getUmmiClasses() {
    return this._readCollection('ummi_classes', {});
  },
  async saveUmmiClass(id, data) {
    if (!isDBReady()) return null;
    if (id) {
      await db.ref(`ummi_classes/${id}`).update(data);
      return id;
    }
    const ref = db.ref('ummi_classes').push();
    await ref.set(data);
    return ref.key;
  },
  async deleteUmmiClass(id) {
    if (!isDBReady()) return;
    await db.ref(`ummi_classes/${id}`).remove();
  },
  async getUmmiJournals(studentId) {
    if (!isDBReady() || !studentId) return {};
    const snap = await db.ref(`ummi_journals/${studentId}`).once('value');
    return snap.val() || {};
  },
  async saveUmmiJournal(studentId, journalId, data, opts = {}) {
    if (!isDBReady() || !studentId) return null;
    let key = journalId;
    if (key) {
      await db.ref(`ummi_journals/${studentId}/${key}`).update({
        ...data,
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      });
    } else {
      const ref = db.ref(`ummi_journals/${studentId}`).push();
      key = ref.key;
      await ref.set({
        ...data,
        id: key,
        createdAt: firebase.database.ServerValue.TIMESTAMP
      });
    }
    if (!opts || !opts.skipSync) {
      await this.syncStudentBTQGrade(studentId);
    }
    return key;
  },
  async upsertUmmiJournalsBatch(entriesByStudent = {}) {
    if (!isDBReady() || !entriesByStudent) return { inserted: 0, updated: 0, studentCount: 0 };
    const studentIds = Object.keys(entriesByStudent).filter(id => Array.isArray(entriesByStudent[id]) && entriesByStudent[id].length > 0);
    let inserted = 0;
    let updated = 0;
    for (const studentId of studentIds) {
      const existingObj = await this.getUmmiJournals(studentId);
      const byMeeting = new Map();
      Object.entries(existingObj || {}).forEach(([k, val]) => {
        if (!val) return;
        const mNo = parseInt(val.meetingNo || val.meetingNumber, 10);
        if (mNo > 0) byMeeting.set(mNo, { id: k, item: val });
      });
      const updates = {};
      entriesByStudent[studentId].forEach((entry) => {
        const mNo = parseInt(entry.meetingNo, 10);
        if (!mNo || mNo < 1) return;
        const existing = byMeeting.get(mNo);
        if (existing) {
          const merged = {
            ...existing.item,
            ...entry,
            id: existing.id,
            meetingNo: mNo,
            createdAt: existing.item.createdAt || firebase.database.ServerValue.TIMESTAMP,
            updatedAt: firebase.database.ServerValue.TIMESTAMP
          };
          updates[existing.id] = merged;
          byMeeting.set(mNo, { id: existing.id, item: merged });
          updated++;
        } else {
          const newKey = db.ref(`ummi_journals/${studentId}`).push().key;
          const record = {
            ...entry,
            id: newKey,
            meetingNo: mNo,
            createdAt: firebase.database.ServerValue.TIMESTAMP
          };
          updates[newKey] = record;
          byMeeting.set(mNo, { id: newKey, item: record });
          inserted++;
        }
      });
      if (Object.keys(updates).length) {
        await db.ref(`ummi_journals/${studentId}`).update(updates);
        await this.syncStudentBTQGrade(studentId);
      }
    }
    return { inserted, updated, studentCount: studentIds.length };
  },
  async deleteUmmiJournal(studentId, journalId) {
    if (!isDBReady() || !studentId || !journalId) return;
    await db.ref(`ummi_journals/${studentId}/${journalId}`).remove();
    await this.syncStudentBTQGrade(studentId);
  },
  async verifyParentUmmiJournal(studentId, journalId) {
    if (!isDBReady() || !studentId || !journalId) return;
    await db.ref(`ummi_journals/${studentId}/${journalId}`).update({
      parentVerified: true,
      parentVerifiedAt: firebase.database.ServerValue.TIMESTAMP
    });
  },
  async getUmmiExams() {
    return this._readCollection('ummi_exams', {});
  },
  async saveUmmiExam(examId, data) {
    if (!isDBReady()) return null;
    let key = examId;
    if (key) {
      await db.ref(`ummi_exams/${key}`).update({
        ...data,
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      });
    } else {
      const ref = db.ref('ummi_exams').push();
      key = ref.key;
      await ref.set({
        ...data,
        id: key,
        createdAt: firebase.database.ServerValue.TIMESTAMP
      });
    }
    if (data.status === 'Lolos' && data.studentId && data.targetLevel) {
      await this.updateStudentUmmiLevel(data.studentId, data.targetLevel, data.ummiClassId);
    }
    return key;
  },
  async deleteUmmiExam(examId) {
    if (!isDBReady() || !examId) return;
    await db.ref(`ummi_exams/${examId}`).remove();
  },
  async getScheduledUmmiExamsCount(dateStr, examinerId) {
    if (!isDBReady() || !dateStr) return 0;
    const snap = await db.ref('ummi_exams').once('value');
    const exams = this.toArray(snap.val() || {});
    return exams.filter(e => e.scheduledDate === dateStr && (examinerId ? e.examinerId === examinerId : true) && (e.status === 'Dijadwalkan' || e.status === 'Lolos')).length;
  },
  async getUmmiTasmiPlotting() {
    return this._readCollection('ummi_tasmi_schedules', {});
  },
  async getUmmiTasmiSchedules() {
    return this.getUmmiTasmiPlotting();
  },
  async saveUmmiTasmiPlotting(id, data) {
    if (!isDBReady()) return null;
    let key = id;
    if (key) {
      await db.ref(`ummi_tasmi_schedules/${key}`).update({
        ...data,
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      });
    } else {
      const ref = db.ref('ummi_tasmi_schedules').push();
      key = ref.key;
      await ref.set({
        ...data,
        id: key,
        createdAt: firebase.database.ServerValue.TIMESTAMP
      });
    }
    return key;
  },
  async saveUmmiTasmiSchedule(id, data) {
    return this.saveUmmiTasmiPlotting(id, data);
  },
  async deleteUmmiTasmiPlotting(id) {
    if (!isDBReady() || !id) return;
    await db.ref(`ummi_tasmi_schedules/${id}`).remove();
  },
  async deleteUmmiTasmiSchedule(id) {
    return this.deleteUmmiTasmiPlotting(id);
  },
  async getUmmiTahfidz(studentId) {
    if (!isDBReady()) return {};
    if (studentId) {
      const snap = await db.ref(`ummi_tahfidz/${studentId}`).once('value');
      return snap.val() || {};
    }
    const snap = await db.ref('ummi_tahfidz').once('value');
    return snap.val() || {};
  },
  async saveUmmiTahfidz(studentId, tahfidzId, data) {
    if (!isDBReady() || !studentId) return null;
    let key = tahfidzId;
    if (key) {
      await db.ref(`ummi_tahfidz/${studentId}/${key}`).update({
        ...data,
        studentId,
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      });
    } else {
      const ref = db.ref(`ummi_tahfidz/${studentId}`).push();
      key = ref.key;
      await ref.set({
        ...data,
        id: key,
        studentId,
        createdAt: firebase.database.ServerValue.TIMESTAMP
      });
    }
    return key;
  },
  async deleteUmmiTahfidz(studentId, tahfidzId) {
    if (!isDBReady() || !studentId || !tahfidzId) return;
    await db.ref(`ummi_tahfidz/${studentId}/${tahfidzId}`).remove();
  },
  async saveUmmiTasmiResult(id, data) {
    return this.saveUmmiTasmiSchedule(id, data);
  },
  async updateStudentUmmiLevel(studentId, newLevel, ummiClassId) {
    if (!isDBReady() || !studentId || !newLevel) return;
    await db.ref(`students/${studentId}/ummiLevel`).set(newLevel);
    if (ummiClassId) {
      await db.ref(`ummi_classes/${ummiClassId}/students/${studentId}`).update({
        level: newLevel
      });
    }
    await this.syncStudentBTQGrade(studentId);
  },
  async syncStudentBTQGrade(studentId, explicitYear, explicitSem) {
    if (!isDBReady() || !studentId) return;
    let year = explicitYear;
    let sem = explicitSem;
    if (!year || !sem) {
      const settings = await this.getSettings();
      year = settings.currentAcademicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
      sem = settings.currentSemester || AppConfig.DEFAULT_SETTINGS.currentSemester;
    }
    const snap = await db.ref(`ummi_journals/${studentId}`).once('value');
    const journals = this.toArray(snap.val() || {});
    if (!journals.length) return;
    const learningJournals = journals.filter((j) => {
      const st = String((j && (j.sessionType || j.status)) || 'belajar').trim().toLowerCase();
      return st === 'belajar' && (Number(j.score) || 0) > 0;
    });
    if (!learningJournals.length) return;
    const scores = learningJournals.map(j => Number(j.score) || 0).filter(s => s > 0);
    if (!scores.length) return;
    const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const sorted = learningJournals.sort((a, b) => (Number(b.meetingNo || b.meetingNumber) || 0) - (Number(a.meetingNo || a.meetingNumber) || 0));
    const latest = sorted[0];
    const compDesc = `Ananda telah mencapai pembelajaran metode Ummi pada tingkat ${latest.level || 'Ummi'} (terakhir pada ${latest.page || 'halaman awal'}). Menunjukkan kualitas bacaan yang baik dan aktif dalam bimbingan tatap muka Al-Qur'an.`;
    await this.saveAcademicGrade(year, sem, studentId, 'SUB_BTQ', {
      score: avgScore,
      competency: compDesc,
      source: 'auto_ummi',
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    });
  },
  getUmmiRoomRecommendations(ummiClasses) {
    const uArr = this.toArray(ummiClasses || {});
    const roomMap = new Map();
    uArr.forEach(u => {
      const r = (u && u.room ? String(u.room) : '').trim();
      if (!r) return;
      const lower = r.toLowerCase();
      if (!roomMap.has(lower)) {
        roomMap.set(lower, r);
      } else {
        const existing = roomMap.get(lower);
        if (existing === existing.toUpperCase() && r !== r.toUpperCase()) {
          roomMap.set(lower, r);
        }
      }
    });
    return Array.from(roomMap.values()).sort((a, b) => a.localeCompare(b, 'id'));
  },
  async getAllStudents() {
    if (typeof Auth !== 'undefined' && Auth.currentUser && (Auth.currentRole === 'ortu' || Auth.userData?.role === 'ortu')) {
      return this.getStudentsByParent(Auth.currentUser.uid);
    }
    return this._readCollection('students', {});
  },
  async getStudents() {
    return this.getAllStudents();
  },
  async getPPDBRegistrations() {
    return this._readCollection('spmb_registrations', {});
  },
  async getAttendanceRecords(dateStr) {
    return this.getDailyStudentAttendanceByDate(dateStr);
  },
  async getStudentReferenceIndex() {
    const students = this.toArray(await this.getAllStudents());
    return students.reduce((index, student) => {
      index[student.id] = student;
      return index;
    }, {});
  },
  async getStudentsByClass(classId) {
    if (!isDBReady()) return {};
    const snap = await db.ref('students').orderByChild('classId').equalTo(classId).once('value');
    return snap.val() || {};
  },
  async getStudentsByParent(parentUid) {
    if (!isDBReady()) return {};
    const user = (typeof Auth !== 'undefined' && (Auth.userData || Auth.currentUser)) || {};
    if (user.isPraSd || user.status === 'Calon Siswa' || user.role === 'calon_siswa') {
      return {
        [parentUid]: {
          id: parentUid,
          name: user.name || user.nama_lengkap || user.nama_siswa || 'Calon Siswa',
          nis: user.nis || '',
          email: user.email || '',
          registrationTrack: user.registrationTrack || user.track || 'Reguler',
          isPraSd: true,
          status: 'Calon Siswa',
          ...(user.spmbData || {})
        }
      };
    }
    const snap = await db.ref('students').orderByChild('parentId').equalTo(parentUid).once('value').catch(() => null);
    let res = snap ? (snap.val() || {}) : {};
    if (!Object.keys(res).length) {
      const userEmail = (user.email || '').toLowerCase();
      const userCleanNis = userEmail.replace('@musada.sch.id', '').replace('siswa', '');
      try {
        const spmbSnap = await db.ref('spmb_registrations').once('value');
        const spmbVal = spmbSnap.val() || {};
        Object.entries(spmbVal).forEach(([id, reg]) => {
          if (!reg) return;
          const regEmail = (reg.email_orangtua || '').toLowerCase();
          const regNis = String(reg.nis || '').padStart(4, '0');
          if (reg.parentId === parentUid || (userEmail && regEmail === userEmail) || (userCleanNis && regNis === userCleanNis)) {
            res[id] = {
              id,
              ...reg,
              name: reg.nama_lengkap || reg.nama_siswa || 'Calon Siswa',
              isPraSd: true,
              status: reg.status || 'Calon Siswa'
            };
          }
        });
      } catch (_) {}
    }
    return res;
  },
  async getStudent(id) {
    return this._read(`students/${id}`, null);
  },
  async saveStudent(id, data) {
    if (!isDBReady()) return null;
    let studentId = id;
    if (!studentId && data && data.nis) {
      const cleanNis = String(data.nis).trim().padStart(4, '0');
      studentId = 'SISWA_' + cleanNis;
      data.nis = cleanNis;
      data.parentId = studentId;
    }
    const ref = studentId ? db.ref(`students/${studentId}`) : db.ref('students').push();
    await ref.set(data);
    if (studentId && data && data.name) {
      await db.ref(`users/${studentId}`).update({
        name: data.name,
        role: 'ortu',
        isActive: true
      });
    }
    if (data && data.nis) {
      const cleanNis = String(data.nis).trim().padStart(4, '0');
      const cName = data.status === 'Lulus' || data.classId === 'ALUMNI' ? 'Alumni' : (data.classId || '').replace('CLASS_', 'Kelas ').replace(/_/g, ' ');
      await db.ref(`library/members/${cleanNis}`).update({
        code: cleanNis,
        nis: cleanNis,
        studentId: studentId || ('SISWA_' + cleanNis),
        name: data.name || '',
        gender: data.gender === 'L' ? 'Laki-Laki' : (data.gender === 'P' ? 'Perempuan' : (data.gender || '')),
        type: 'Siswa',
        note: cName || 'Siswa Aktif',
        updatedAt: new Date().toISOString()
      });
    }
    return studentId || ref.key;
  },
  async getNextNis() {
    if (!isDBReady()) return '0997';
    const [settingsSnap, studentsSnap, spmbSnap] = await Promise.all([
      db.ref('settings/lastNis').once('value'),
      db.ref('students').once('value'),
      db.ref('spmb_registrations').once('value')
    ]);
    let max = settingsSnap.val() ? parseInt(settingsSnap.val(), 10) : 0;
    const students = studentsSnap.val() || {};
    for (const s of Object.values(students)) {
      if (s && s.nis) {
        const n = parseInt(s.nis, 10);
        if (!isNaN(n) && n > max) max = n;
      }
    }
    const spmb = spmbSnap.val() || {};
    for (const r of Object.values(spmb)) {
      if (r && r.nis) {
        const n = parseInt(r.nis, 10);
        if (!isNaN(n) && n > max) max = n;
      }
    }
    const nextNum = Math.max(max, 996) + 1;
    const nextNis = String(nextNum).padStart(4, '0');
    await db.ref('settings/lastNis').set(nextNum);
    return nextNis;
  },
  async deleteStudent(id) {
    if (!isDBReady()) return;
    await db.ref(`students/${id}`).remove();
    await db.ref(`users/${id}`).remove();
  },
  _assessPath(year, sem) {
    return `assessments/${year.replace('/', '-')}_${sem}`;
  },
  async getAssessments(year, sem, studentId) {
    return this._readCollection(`${this._assessPath(year, sem)}/${studentId}`, {});
  },
  async getAllAssessmentsForPeriod(year, sem) {
    return this._readCollection(this._assessPath(year, sem), {});
  },
  async saveAssessment(year, sem, studentId, charId, score, teacherId, extraPayload = {}) {
    if (!isDBReady()) return;
    const normalizedGrade = (window.AppConfig && AppConfig.normalizeCharacterGrade)
      ? AppConfig.normalizeCharacterGrade(score)
      : String(score || '').trim().toUpperCase();
    const payload = {
      score: normalizedGrade || '',
      updatedAt: firebase.database.ServerValue.TIMESTAMP,
      updatedBy: teacherId
    };
    if (extraPayload && typeof extraPayload === 'object') {
      if (typeof extraPayload.shortDescription === 'string') payload.shortDescription = extraPayload.shortDescription.trim();
      if (typeof extraPayload.description === 'string') payload.description = extraPayload.description.trim();
    }
    await db.ref(`${this._assessPath(year, sem)}/${studentId}/${charId}`).set(payload);
  },
  async getObservationsByStudent(studentId) {
    if (!isDBReady()) return {};
    const snap = await db.ref('observations').orderByChild('studentId').equalTo(studentId).once('value');
    return snap.val() || {};
  },
  async getObservationsByTeacher(teacherUid) {
    if (!isDBReady()) return {};
    const snap = await db.ref('observations').orderByChild('teacherId').equalTo(teacherUid).once('value');
    return snap.val() || {};
  },
  async getAllObservations() {
    return this._readCollection('observations', {});
  },
  async saveObservation(data) {
    if (!isDBReady()) return null;
    data.timestamp = firebase.database.ServerValue.TIMESTAMP;
    const ref = await db.ref('observations').push(data);
    return ref.key;
  },
  async deleteObservation(id) {
    if (!isDBReady()) return;
    await db.ref(`observations/${id}`).remove();
  },
  async getSubjects() {
    if (!isDBReady()) return {};
    const snap = await db.ref('subjects').orderByChild('order').once('value');
    return snap.val() || {};
  },
  async saveSubject(id, data) {
    if (!isDBReady()) return null;
    const ref = id ? db.ref(`subjects/${id}`) : db.ref('subjects').push();
    await ref.set(data);
    return ref.key;
  },
  async deleteSubject(id) {
    if (!isDBReady()) return;
    await db.ref(`subjects/${id}`).remove();
  },
  async getSchedules() {
    try {
      return await this._readCollection('curriculum/schedules', {});
    } catch (_) {
      return {};
    }
  },
  async getSchedulesByClass(classId) {
    if (!classId) return [];
    const all = await this.getSchedules();
    return Object.entries(all || {})
      .filter(([id, s]) => s && s.classId === classId)
      .map(([id, s]) => ({ id, ...s }));
  },
  async getSchedulesByTeacher(teacherId) {
    if (!teacherId) return [];
    const all = await this.getSchedules();
    return Object.entries(all || {})
      .filter(([id, s]) => s && s.teacherId === teacherId)
      .map(([id, s]) => ({ id, ...s }));
  },
  async saveSchedule(id, data) {
    if (!isDBReady()) return null;
    if (id) {
      await db.ref(`curriculum/schedules/${id}`).update({
        ...data,
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      });
      return id;
    }
    const ref = db.ref('curriculum/schedules').push();
    await ref.set({
      ...data,
      createdAt: firebase.database.ServerValue.TIMESTAMP
    });
    return ref.key;
  },
  async deleteSchedule(id) {
    if (!id || !isDBReady()) return;
    await db.ref(`curriculum/schedules/${id}`).remove();
  },
  async batchSaveSchedules(schedulesMap) {
    if (!schedulesMap || !isDBReady()) return;
    await db.ref('curriculum/schedules').update(schedulesMap);
  },
  async getScheduleSettings() {
    const s = await this._read('curriculum/settings', null);
    if (s) return s;
    return this._read('curriculum/schedule_settings', null);
  },
  async saveScheduleSettings(data) {
    if (!isDBReady() || !data) return;
    await db.ref('curriculum/settings').update(data);
    await db.ref('curriculum/schedule_settings').update(data);
  },
  async getExtracurriculars() {
    return this._readCollection('extracurriculars', {});
  },
  async saveExtracurricular(id, data) {
    if (!isDBReady()) return null;
    const ref = id ? db.ref(`extracurriculars/${id}`) : db.ref('extracurriculars').push();
    await ref.set(data);
    return ref.key;
  },
  async deleteExtracurricular(id) {
    if (!isDBReady()) return;
    const snap = await db.ref(`extracurriculars/${id}/students`).once('value');
    const stu = snap.val() || {};
    const updates = {};
    updates[`extracurriculars/${id}`] = null;
    Object.keys(stu).forEach(sid => {
      updates[`students/${sid}/extracurriculars/${id}`] = null;
    });
    await db.ref().update(updates);
  },
  async getGtkLeaves() {
    return this._readCollection('personnel/leaves', {});
  },
  async getGtkLeavesByGtk(gtkId) {
    if (!isDBReady()) return {};
    const snap = await db.ref('personnel/leaves').orderByChild('gtkId').equalTo(gtkId).once('value');
    return snap.val() || {};
  },
  async saveGtkLeave(id, data) {
    if (!isDBReady()) return null;
    const ref = id ? db.ref(`personnel/leaves/${id}`) : db.ref('personnel/leaves').push();
    const payload = {
      ...data,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    };
    if (!id) payload.createdAt = firebase.database.ServerValue.TIMESTAMP;
    await ref.update(payload);
    return ref.key;
  },
  async deleteGtkLeave(id) {
    if (!isDBReady()) return;
    return db.ref(`personnel/leaves/${id}`).remove();
  },
  async reviewGtkLeave(id, status, reviewData = {}) {
    if (!isDBReady()) return;
    const snap = await db.ref(`personnel/leaves/${id}`).once('value');
    const leave = snap.val();
    if (!leave) throw new Error('Data permohonan izin/cuti tidak ditemukan');
    const approverTitle = reviewData.approverTitle || 'Personalia';
    const updatePayload = {
      status,
      reviewedBy: reviewData.reviewedBy || '',
      reviewedByName: reviewData.reviewedByName || approverTitle,
      reviewedByTitle: approverTitle,
      reviewerFeedback: reviewData.reviewNote || reviewData.reviewerFeedback || '',
      reviewedAt: firebase.database.ServerValue.TIMESTAMP
    };
    await db.ref(`personnel/leaves/${id}`).update(updatePayload);
    if (status === 'Disetujui' && leave.startDate && leave.endDate && leave.gtkId) {
      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      const cur = new Date(start);
      const isSick = String(leave.type || '').toLowerCase().includes('sakit');
      const isCuti = String(leave.type || '').toLowerCase().includes('cuti');
      const attStatus = isSick ? 'Sakit' : (isCuti ? 'Cuti' : 'Izin');
      const note = `${leave.type || 'Izin/Cuti'} (ACC ${approverTitle})`;
      while (cur <= end) {
        const dStr = cur.toISOString().slice(0, 10);
        await this.saveTeacherAttendance(dStr, leave.gtkId, {
          status: attStatus,
          notes: note,
          leave_id: id,
          appeal_status: 'approved',
          appeal_reviewed_by: reviewData.reviewedByName || approverTitle
        });
        cur.setDate(cur.getDate() + 1);
      }
    }
  },
  async getFacilityAssets() {
    return this._readCollection('facilities/assets', {});
  },
  async saveFacilityAsset(data, id = null) {
    if (!isDBReady()) return null;
    const normalized = {
      name: data.name || 'Aset baru',
      category: data.category || 'Umum',
      condition: data.condition || 'Baik',
      quantity: Number(data.quantity || 1),
      room: data.room || '-',
      status: data.status || 'Aktif',
      notes: data.notes || '',
      createdAt: data.createdAt || firebase.database.ServerValue.TIMESTAMP
    };
    const ref = id ? db.ref(`facilities/assets/${id}`) : db.ref('facilities/assets').push();
    await ref.set(normalized);
    return ref.key;
  },
  async getFacilityRooms() {
    return this._readCollection('facilities/rooms', {});
  },
  async saveFacilityRoom(data, id = null) {
    if (!isDBReady()) return null;
    const normalized = {
      name: data.name || 'Ruangan baru',
      type: data.type || 'Kelas',
      location: data.location || '-',
      capacity: Number(data.capacity || 0),
      status: data.status || 'Aktif',
      notes: data.notes || '',
      createdAt: data.createdAt || firebase.database.ServerValue.TIMESTAMP
    };
    const ref = id ? db.ref(`facilities/rooms/${id}`) : db.ref('facilities/rooms').push();
    await ref.set(normalized);
    return ref.key;
  },
  async getFacilityMaintenance() {
    return this._readCollection('facilities/maintenance', {});
  },
  async saveFacilityMaintenance(data, id = null) {
    if (!isDBReady()) return null;
    const normalized = {
      itemName: data.itemName || 'Barang',
      type: data.type || 'Pemeliharaan',
      date: data.date || (typeof AppConfig !== "undefined" && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10)),
      description: data.description || '-',
      status: data.status || 'Diajukan',
      createdAt: data.createdAt || firebase.database.ServerValue.TIMESTAMP
    };
    const ref = id ? db.ref(`facilities/maintenance/${id}`) : db.ref('facilities/maintenance').push();
    await ref.set(normalized);
    return ref.key;
  },
  async getPersonnelDirectory() {
    return this._readCollection('personnel/employees', {});
  },
  async savePersonnelMember(data, id = null) {
    if (!isDBReady()) return null;
    const normalized = {
      name: data.name || 'Pegawai baru',
      position: data.position || 'Staf',
      department: data.department || 'Umum',
      email: data.email || '',
      phone: data.phone || '',
      status: data.status || 'Aktif',
      createdAt: data.createdAt || firebase.database.ServerValue.TIMESTAMP
    };
    const ref = id ? db.ref(`personnel/employees/${id}`) : db.ref('personnel/employees').push();
    await ref.set(normalized);
    return ref.key;
  },
  async getPersonnelAnnouncements() {
    return this._readCollection('personnel/announcements', {});
  },
  async savePersonnelAnnouncement(data, id = null) {
    if (!isDBReady()) return null;
    const normalized = {
      title: data.title || 'Pengumuman baru',
      audience: data.audience || 'Semua',
      description: data.description || '',
      author: data.author || '',
      authorRole: data.authorRole || '',
      date: data.date || (typeof AppConfig !== "undefined" && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10)),
      createdAt: data.createdAt || firebase.database.ServerValue.TIMESTAMP
    };
    const ref = id ? db.ref(`personnel/announcements/${id}`) : db.ref('personnel/announcements').push();
    await ref.set(normalized);
    return ref.key;
  },
  async deletePersonnelAnnouncement(id) {
    if (!isDBReady() || !id) return false;
    await db.ref(`personnel/announcements/${id}`).remove();
    return true;
  },
  async getStudentAchievements(studentId = null) {
    if (typeof Auth !== 'undefined' && Auth.currentUser && (Auth.currentRole === 'ortu' || Auth.userData?.role === 'ortu')) {
      const sId = studentId || Auth.currentUser.uid;
      try {
        const snap = await db.ref(`students/${sId}/achievements`).once('value');
        const val = snap.val() || {};
        if (Object.keys(val).length) return val;
      } catch (_) {}
      try {
        const snapUser = await db.ref(`users/${sId}/achievements`).once('value');
        const valUser = snapUser.val() || {};
        if (Object.keys(valUser).length) return valUser;
      } catch (_) {}
      return {};
    }
    return this._readCollection('student_affairs/achievements', {});
  },
  async saveStudentAchievement(data, id = null) {
    if (!isDBReady()) return null;
    const normalized = {
      studentId: data.studentId || '',
      studentName: data.studentName || data.studentIdName || '',
      title: data.title || 'Prestasi Baru',
      category: data.category || 'Umum',
      rank: data.rank || 'Juara',
      participationType: data.participationType || 'Juara',
      level: data.level || 'Sekolah',
      organizer: data.organizer || '',
      certificateNo: data.certificateNo || '',
      description: data.description || '',
      date: data.date || (typeof AppConfig !== "undefined" && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10)),
      year: data.year || new Date().getFullYear(),
      createdAt: data.createdAt || firebase.database.ServerValue.TIMESTAMP
    };
    const ref = id ? db.ref(`student_affairs/achievements/${id}`) : db.ref('student_affairs/achievements').push();
    await ref.set(normalized);
    const key = ref.key;
    if (normalized.studentId) {
      const syncPayload = { ...normalized, id: key };
      await db.ref(`students/${normalized.studentId}/achievements/${key}`).set(syncPayload).catch(() => {});
      await db.ref(`users/${normalized.studentId}/achievements/${key}`).set(syncPayload).catch(() => {});
    }
    return key;
  },
  async getStudentViolations() {
    return this._readCollection('student_affairs/violations', {});
  },
  async saveStudentViolation(data, id = null) {
    if (!isDBReady()) return null;
    const normalized = {
      studentId: data.studentId || '',
      title: data.title || 'Catatan Pelanggaran',
      category: data.category || 'Kedisiplinan',
      description: data.description || '',
      date: data.date || (typeof AppConfig !== "undefined" && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10)),
      createdAt: data.createdAt || firebase.database.ServerValue.TIMESTAMP
    };
    const ref = id ? db.ref(`student_affairs/violations/${id}`) : db.ref('student_affairs/violations').push();
    await ref.set(normalized);
    return ref.key;
  },
  _raporPath(type, year, sem) {
    return `${type}/${String(year || '').replace(/\//g, '-')}_${sem}`;
  },
  async getAcademicGrades(year, sem, studentId) {
    if (!year || !sem || !studentId) return {};
    try {
      return await this._readCollection(`${this._raporPath('academic_grades', year, sem)}/${studentId}`, {});
    } catch (_) {
      return {};
    }
  },
  async getAllAcademicGrades(year, sem) {
    if (!year || !sem) return {};
    try {
      return await this._readCollection(this._raporPath('academic_grades', year, sem), {});
    } catch (_) {
      return {};
    }
  },
  async getClassRankings(year, sem, classId) {
    if (!year || !sem || !classId) return {};
    const pathKey = `${String(year).replace('/', '-')}_${sem}/${classId}`;
    try {
      const cached = await this._readCollection(`class_rankings/${pathKey}`, {});
      if (cached && Object.keys(cached).length) return cached;
    } catch (_) {}
    try {
      const [students, allGrades] = await Promise.all([
        this.getStudentsByClass(classId),
        this.getAllAcademicGrades(year, sem)
      ]);
      const rankings = window.AppConfig?.calculateClassRankings ? window.AppConfig.calculateClassRankings(students, allGrades) : {};
      if (rankings && Object.keys(rankings).length && isDBReady()) {
        const isOrtu = typeof Auth !== 'undefined' && Auth.currentUser && Auth.currentUser.role === 'ortu';
        if (!isOrtu) {
          db.ref(`class_rankings/${pathKey}`).update(rankings).catch(() => {});
        }
      }
      return rankings;
    } catch (_) {
      return {};
    }
  },
  async getStudentClassRank(year, sem, studentId, classId) {
    if (!year || !sem || !studentId || !classId) return null;
    try {
      const rankings = await this.getClassRankings(year, sem, classId);
      return rankings[studentId] || null;
    } catch (_) {
      return null;
    }
  },
  async getPeriodReportBundle(year, sem, { studentId = '', classId = '', rankClassId = '' } = {}) {
    if (!year || !sem) return {};
    if (studentId && !classId) {
      const targetRankClass = rankClassId || classId;
      const [academic, cocu, stuEks, att, note, parentResp, chars, rankResult] = await Promise.all([
        this.getAcademicGrades(year, sem, studentId),
        this.getCocurricular(year, sem, studentId),
        this.getStudentExtracurriculars(year, sem, studentId),
        this.getAttendance(year, sem, studentId),
        this.getTeacherNote(year, sem, studentId),
        this.getParentResponse(year, sem, studentId),
        this.getAssessments(year, sem, studentId),
        targetRankClass ? this.getStudentClassRank(year, sem, studentId, targetRankClass).catch(() => null) : Promise.resolve(null)
      ]);
      return { academic, cocu, stuEks, att, note, parentResp, chars, rankResult };
    }
    const safeCol = (path) => this._readCollection(path, {}).catch(() => ({}));
    const [allAcademic, allCocu, allEks, allAtt, allNotes, allParentResp, allAssess, rankMap] = await Promise.all([
      safeCol(this._raporPath('academic_grades', year, sem)),
      safeCol(this._raporPath('cocurriculars', year, sem)),
      safeCol(this._raporPath('student_extracurriculars', year, sem)),
      safeCol(this._raporPath('attendances', year, sem)),
      safeCol(this._raporPath('teacher_notes', year, sem)),
      safeCol(this._raporPath('parent_responses', year, sem)),
      this.getAllAssessmentsForPeriod(year, sem).catch(() => ({})),
      classId ? this.getClassRankings(year, sem, classId).catch(() => ({})) : Promise.resolve({})
    ]);
    return { allAcademic, allCocu, allEks, allAtt, allNotes, allParentResp, allAssess, rankMap };
  },
  async getStudentLearningHistory(studentId) {
    if (!studentId) return [];
    try {
      const settings = await this.getSettings();
      const currYear = settings?.currentAcademicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
      const currSem = parseInt(settings?.currentSemester || AppConfig.DEFAULT_SETTINGS.currentSemester, 10);
      const startYearNum = parseInt(currYear.split('/')[0] || currYear.split('-')[0], 10) || 2026;
      const years = [];
      for (let i = 0; i < 6; i++) {
        const yStart = startYearNum - i;
        years.push(`${yStart}/${yStart + 1}`);
      }
      const periods = [];
      years.forEach((y) => {
        periods.push({ year: y, sem: 2 });
        periods.push({ year: y, sem: 1 });
      });
      const results = await Promise.all(periods.map(async ({ year, sem }) => {
        const [grades, att, note] = await Promise.all([
          this.getAcademicGrades(year, sem, studentId),
          this.getAttendance(year, sem, studentId),
          this.getTeacherNote(year, sem, studentId)
        ]);
        const gradeList = Object.values(grades || {});
        const hasGrades = gradeList.length > 0;
        const isCurrent = (year === currYear && sem === currSem);
        if (!hasGrades && !att && !note && !isCurrent) {
          return null;
        }
        let totalScore = 0;
        let scoredCount = 0;
        gradeList.forEach((g) => {
          const num = Number(g?.score);
          if (!isNaN(num) && num > 0) {
            totalScore += num;
            scoredCount++;
          }
        });
        const avgScore = scoredCount > 0 ? (totalScore / scoredCount).toFixed(1) : '-';
        return {
          year,
          sem,
          isCurrent,
          hasGrades,
          gradeCount: gradeList.length,
          avgScore,
          grades: grades || {},
          attendance: att || { sakit: 0, izin: 0, alpa: 0 },
          note: note?.note || '-'
        };
      }));
      return results.filter(Boolean).sort((a, b) => {
        const yA = parseInt(a.year.split('/')[0], 10) || 0;
        const yB = parseInt(b.year.split('/')[0], 10) || 0;
        if (yB !== yA) return yB - yA;
        return b.sem - a.sem;
      });
    } catch (_) {
      return [];
    }
  },
  async getSubjectChapters(year, sem, classId, subjectId) {
    return this._read(`subject_chapters/${year}/${sem}/${classId}/${subjectId}`, []);
  },
  async saveSubjectChapters(year, sem, classId, subjectId, chapters) {
    if (!isDBReady()) return;
    await db.ref(`subject_chapters/${year}/${sem}/${classId}/${subjectId}`).set(chapters);
  },
  async getRaporFinalization(year, sem, classId) {
    return this._read(`rapor_finalization/${year}/${sem}/${classId}`, null);
  },
  async saveRaporFinalization(year, sem, classId, data) {
    if (!isDBReady()) return;
    await db.ref(`rapor_finalization/${year}/${sem}/${classId}`).set({
      ...data,
      finalizedAt: firebase.database.ServerValue.TIMESTAMP
    });
  },
  async saveAcademicGrade(year, sem, studentId, subjectId, data) {
    if (!isDBReady()) return;
    await db.ref(`${this._raporPath('academic_grades', year, sem)}/${studentId}/${subjectId}`).set({
      ...data,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    });
  },
  async getStudentExtracurriculars(year, sem, studentId) {
    return this._readCollection(`${this._raporPath('student_extracurriculars', year, sem)}/${studentId}`, {});
  },
  async saveStudentExtracurricular(year, sem, studentId, ekskulId, data) {
    if (!isDBReady()) return;
    await db.ref(`${this._raporPath('student_extracurriculars', year, sem)}/${studentId}/${ekskulId}`).set({
      ...data,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    });
  },
  async deleteStudentExtracurricular(year, sem, studentId, ekskulId) {
    if (!isDBReady()) return;
    await db.ref(`${this._raporPath('student_extracurriculars', year, sem)}/${studentId}/${ekskulId}`).remove();
  },
  async getCocurricular(year, sem, studentId) {
    return this._read(`${this._raporPath('cocurriculars', year, sem)}/${studentId}`, null);
  },
  async saveCocurricular(year, sem, studentId, data) {
    if (!isDBReady()) return;
    await db.ref(`${this._raporPath('cocurriculars', year, sem)}/${studentId}`).set({
      ...data,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    });
  },
  async getCocurricularProjects() {
    try {
      return await this._readCollection('curriculum/cocurricular', {});
    } catch (_) {
      return {};
    }
  },
  async saveCocurricularProject(id, data) {
    if (!isDBReady()) return null;
    const ref = id ? db.ref(`curriculum/cocurricular/${id}`) : db.ref('curriculum/cocurricular').push();
    const payload = {
      ...data,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    };
    await ref.set(payload);
    return ref.key;
  },
  async deleteCocurricularProject(id) {
    if (!isDBReady() || !id) return;
    await db.ref(`curriculum/cocurricular/${id}`).remove();
  },
  async getAttendance(year, sem, studentId) {
    return this._read(`${this._raporPath('attendances', year, sem)}/${studentId}`, null);
  },
  async saveAttendance(year, sem, studentId, data) {
    if (!isDBReady()) return;
    await db.ref(`${this._raporPath('attendances', year, sem)}/${studentId}`).set({
      ...data,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    });
  },
  async getTeacherNote(year, sem, studentId) {
    return this._read(`${this._raporPath('teacher_notes', year, sem)}/${studentId}`, null);
  },
  async saveTeacherNote(year, sem, studentId, data) {
    if (!isDBReady()) return;
    await db.ref(`${this._raporPath('teacher_notes', year, sem)}/${studentId}`).set({
      ...data,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    });
  },
  async getParentResponse(year, sem, studentId) {
    return this._read(`${this._raporPath('parent_responses', year, sem)}/${studentId}`, null);
  },
  async saveParentResponse(year, sem, studentId, data) {
    if (!isDBReady()) return;
    await db.ref(`${this._raporPath('parent_responses', year, sem)}/${studentId}`).set({
      ...data,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    });
  },
  async getFinanceLedger() {
    return this._readCollection('finance/ledger', {});
  },
  async getFinanceSummary() {
    const entries = this.toArray(await this.getFinanceLedger());
    const summary = entries.reduce((acc, item) => {
      const amount = Number(item.amount || 0);
      if (!item || !item.type) return acc;
      if (item.type === 'income') acc.income += amount;
      if (item.type === 'expense') acc.expense += amount;
      acc.count += 1;
      return acc;
    }, { income: 0, expense: 0, count: 0 });
    summary.net = summary.income - summary.expense;
    return summary;
  },
  async saveFinanceEntry(data, id = null) {
    if (!isDBReady()) return null;
    const resolvedAcc = window.AppConfig?.resolveFinanceAccounts ? window.AppConfig.resolveFinanceAccounts(data) : null;
    const defaultContra = resolvedAcc ? (data.type === 'expense' ? resolvedAcc.debit : resolvedAcc.credit) : null;
    const entry = {
      id: id || data.id || null,
      type: data.type || 'income',
      category: data.category || 'Lainnya',
      accountCode: data.accountCode || defaultContra?.code || (data.type === 'expense' ? '5-9999' : '4-9999'),
      accountName: data.accountName || defaultContra?.name || (data.type === 'expense' ? 'Beban Operasional Lainnya' : 'Pendapatan Lainnya'),
      rkasId: data.rkasId || null,
      refNo: data.refNo || '',
      method: data.method || 'Tunai',
      description: data.description || 'Transaksi baru',
      amount: Number(data.amount || 0),
      date: data.date || (typeof AppConfig !== "undefined" && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10)),
      sourceBillId: data.sourceBillId || null,
      createdAt: data.createdAt || firebase.database.ServerValue.TIMESTAMP
    };
    const ref = id ? db.ref(`finance/ledger/${id}`) : db.ref('finance/ledger').push();
    await ref.set(entry);
    return ref.key;
  },
  async deleteFinanceEntry(id) {
    if (!isDBReady() || !id) return;
    await db.ref(`finance/ledger/${id}`).remove();
  },
  async getStudentBills() {
    return this._readCollection('finance/student_bills', {});
  },
  async saveStudentBill(data, id = null) {
    if (!isDBReady()) return null;
    let normStatus = 'Belum Lunas';
    const s = String(data.status || '').toLowerCase();
    if (s === 'paid' || s === 'lunas') normStatus = 'Lunas';
    else if (s.includes('beasiswa')) normStatus = 'Bebas Beasiswa';
    const normalized = {
      academicYear: data.academicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear,
      month: data.month || '',
      studentId: data.studentId || '',
      amount: Number(data.amount || 0),
      dueDate: data.dueDate || data.paymentDate || (typeof AppConfig !== "undefined" && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10)),
      paymentDate: data.paymentDate || (normStatus === 'Lunas' ? (typeof AppConfig !== "undefined" && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10)) : ''),
      status: normStatus,
      receipt: data.receipt || '',
      note: data.note || '',
      ledgerEntryId: data.ledgerEntryId || null,
      createdAt: data.createdAt || firebase.database.ServerValue.TIMESTAMP
    };
    const ref = id ? db.ref(`finance/student_bills/${id}`) : db.ref('finance/student_bills').push();
    await ref.set(normalized);
    return ref.key;
  },
  async markStudentBillPaid(id, opts = {}) {
    if (!isDBReady() || !id) return null;
    const bills = await this.getStudentBills();
    const bill = bills[id];
    if (!bill) return null;
    const payDate = opts.paymentDate || (typeof AppConfig !== "undefined" && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10));
    const method = opts.method || 'Transfer';
    const updates = {
      [`finance/student_bills/${id}/status`]: 'Lunas',
      [`finance/student_bills/${id}/paymentDate`]: payDate
    };
    let ledgerKey = bill.ledgerEntryId || null;
    if (!ledgerKey) {
      let studentName = opts.studentName || '';
      if (!studentName && bill.studentId) {
        const student = await this.getStudent(bill.studentId);
        studentName = student?.name || bill.studentId;
      }
      const periodLabel = [bill.month, bill.academicYear].filter(Boolean).join(' ');
      const desc = `Pembayaran SPP ${periodLabel ? periodLabel + ' ' : ''}- ${studentName || 'Siswa'}`.trim();
      const ledgerEntry = {
        type: 'income',
        category: 'SPP',
        accountCode: '4-1010',
        accountName: 'Pendapatan SPP Siswa',
        description: desc,
        amount: Number(bill.amount || 0),
        date: payDate,
        method: method,
        refNo: opts.refNo || `SPP-${String(Date.now()).slice(-6)}`,
        sourceBillId: id,
        createdAt: firebase.database.ServerValue.TIMESTAMP
      };
      const lRef = db.ref('finance/ledger').push();
      ledgerKey = lRef.key;
      ledgerEntry.id = ledgerKey;
      updates[`finance/ledger/${ledgerKey}`] = ledgerEntry;
      updates[`finance/student_bills/${id}/ledgerEntryId`] = ledgerKey;
    }
    await db.ref().update(updates);
    return ledgerKey;
  },
  async getRKAS() {
    return this._readCollection('finance/rkas', {});
  },
  async saveRKAS(data, id = null) {
    if (!isDBReady()) return null;
    const item = {
      fiscalYear: data.fiscalYear || '',
      code: data.code || '',
      component: data.component || 'Komponen Anggaran',
      category: data.category || 'Lainnya',
      pagu: Number(data.pagu || 0),
      realized: Number(data.realized || 0),
      status: data.status || 'Draft',
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    };
    const ref = id ? db.ref(`finance/rkas/${id}`) : db.ref('finance/rkas').push();
    await ref.set(item);
    return ref.key;
  },
  async getPersonnelDirectory() {
    return this._readCollection('personnel/directory', {});
  },
  async getPersonnelEvaluations() {
    return this._readCollection('personnel/evaluations', {});
  },
  async getMyEmployeeProfile(uid, userName) {
    const dir = await this.getPersonnelDirectory();
    const list = this.toArray(dir);
    const cleanUser = (userName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return list.find(d => (d.userId && d.userId === uid) || (d.id && d.id === uid) || (d.name && d.name.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanUser)) || null;
  },
  async getMyEvaluation(uid, userName) {
    const [evals, empProfile] = await Promise.all([
      this.getPersonnelEvaluations(),
      this.getMyEmployeeProfile(uid, userName)
    ]);
    const cleanUser = (userName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const empId = empProfile ? empProfile.id : '';
    const all = this.toArray(evals);
    const matches = all.filter(r => (empId && r.employeeId === empId) || (r.employeeId === uid) || (r.userId && r.userId === uid) || (r.employeeIdName && cleanUser && r.employeeIdName.toLowerCase().replace(/[^a-z0-9]/g, '') === cleanUser));
    return {
      profile: empProfile,
      evaluations: matches.sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    };
  },
  async getFacilityAssets() {
    return this._readCollection('facilities/assets', {});
  },
  async getFacilityRooms() {
    return this._readCollection('facilities/rooms', {});
  },
  async getFacilityMaintenance() {
    return this._readCollection('facilities/maintenance', {});
  }
};
Object.assign(DB, {
  toArray: AppConfig.toArray
});
