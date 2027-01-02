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
    return !!(typeof Auth !== 'undefined' && (Auth.currentRole === AppConfig.ROLES.ADMIN || (Auth.currentAssignments || []).includes('TIM_IT')));
  },
  _currentUserIsAcademicAuthority() {
    if (this._currentUserIsAdmin()) return true;
    if (typeof Auth === 'undefined') return false;
    const assigns = Auth.currentAssignments || [];
    return Auth.hasRole(AppConfig.ROLES.CURRICULUM) || Auth.hasUnit('WAKA_KURIKULUM') || Auth.hasUnit('STAF_KURIKULUM') || assigns.includes('WAKA_KURIKULUM') || assigns.includes('STAF_KURIKULUM');
  },
  _currentUserCanWriteTeacherAttendance() {
    if (this._currentUserIsAdmin()) return true;
    if (typeof Auth === 'undefined') return false;
    const assigns = Auth.currentAssignments || [];
    return Auth.hasRole(AppConfig.ROLES.PERSONNEL) || Auth.hasUnit('WAKA_HUMAS_PERSONALIA') || Auth.hasUnit('STAF_HUMAS_PERSONALIA') || assigns.includes('WAKA_HUMAS_PERSONALIA') || assigns.includes('STAF_HUMAS_PERSONALIA');
  },
  _currentUserCanWriteAssignments() {
    if (typeof Auth === 'undefined') return false;
    const assigns = Auth.currentAssignments || [];
    return Auth.currentRole === AppConfig.ROLES.ADMIN || assigns.includes('TIM_IT') || assigns.includes('WAKA_HUMAS_PERSONALIA');
  },
  _currentUserCanWriteClasses() {
    if (typeof Auth === 'undefined') return false;
    const assigns = Auth.currentAssignments || [];
    return Auth.currentRole === AppConfig.ROLES.ADMIN || Auth.currentRole === AppConfig.ROLES.CURRICULUM || assigns.includes('WAKA_KURIKULUM') || assigns.includes('STAF_KURIKULUM') || assigns.includes('TIM_IT');
  },
  _currentUserCanWriteEkstras() {
    if (typeof Auth === 'undefined') return false;
    const assigns = Auth.currentAssignments || [];
    return Auth.currentRole === AppConfig.ROLES.ADMIN || Auth.currentRole === AppConfig.ROLES.STUDENT_AFFAIRS || assigns.includes('WAKA_KESISWAAN') || assigns.includes('STAF_KESISWAAN') || assigns.includes('TIM_IT');
  },
  async _syncUserMasterAssignmentCode(uid, assignmentCode, shouldHave, prefix = '') {
    if (!isDBReady() || !uid || !assignmentCode || !this._currentUserCanWriteAssignments()) return;
    const user = await this.getUser(uid);
    if (!user) return;
    const baseList = AppConfig.normalizeAssignments(user.assignments || []).map((a) => AppConfig.normalizeAssignmentCode(a));
    const filtered = baseList.filter((a) => a && a !== assignmentCode && !(prefix === 'GURU_KELAS_' && AppConfig.extractClassIdFromAssignment(a) === AppConfig.extractClassIdFromAssignment(assignmentCode)));
    if (shouldHave) filtered.push(assignmentCode);
    const nextList = [...new Set(filtered)];
    const prevList = [...new Set(baseList)];
    if (nextList.length === prevList.length && nextList.every((v, i) => v === prevList[i])) return;
    await this.saveUser(uid, { assignments: nextList });
  },
  async syncAssignmentsToMasters(uid, nextAssignments = [], { classesMap = null, ekskulsMap = null } = {}) {
    if (!isDBReady() || !uid) return;
    const normalized = AppConfig.normalizeAssignments(nextAssignments).map((a) => AppConfig.normalizeAssignmentCode(a));
    const updates = {};
    if (this._currentUserCanWriteClasses()) {
      const classes = classesMap || await this.getClasses();
      const wantedClassIds = new Set(normalized.filter((a) => a.startsWith('GURU_KELAS_')).map((a) => AppConfig.extractClassIdFromAssignment(a)).filter(Boolean));
      Object.entries(classes || {}).forEach(([cid, cls]) => {
        if (!cls) return;
        if (wantedClassIds.has(cid) && cls.teacherId !== uid) {
          updates[`classes/${cid}/teacherId`] = uid;
          cls.teacherId = uid;
        } else if (!wantedClassIds.has(cid) && cls.teacherId === uid) {
          updates[`classes/${cid}/teacherId`] = null;
          cls.teacherId = null;
        }
      });
    }
    if (this._currentUserCanWriteEkstras()) {
      const ekskuls = ekskulsMap || await this.getExtracurriculars();
      const wantedEkstraCodes = new Set(normalized.filter((a) => a.startsWith('GURU_EKSTRA_')));
      Object.entries(ekskuls || {}).forEach(([eid, eks]) => {
        if (!eks) return;
        const code = AppConfig.getEkstraAssignmentCode({ id: eid, name: eks.name });
        if (code && wantedEkstraCodes.has(code) && eks.teacherId !== uid) {
          updates[`extracurriculars/${eid}/teacherId`] = uid;
          eks.teacherId = uid;
        } else if ((!code || !wantedEkstraCodes.has(code)) && eks.teacherId === uid) {
          updates[`extracurriculars/${eid}/teacherId`] = null;
          eks.teacherId = null;
        }
      });
    }
    if (Object.keys(updates).length) {
      await db.ref().update(updates);
    }
  },
  async _canManageClass(classId) {
    if (!classId || typeof Auth === 'undefined' || !Auth.currentUser) return true;
    if (this._currentUserIsAcademicAuthority()) return true;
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
    if (data.scheduleSnapshot && typeof data.scheduleSnapshot === 'object') payload.scheduleSnapshot = data.scheduleSnapshot;
    if (data.status) payload.status = String(data.status);
    if (data.notes) payload.notes = String(data.notes);
    if (data.leave_id) payload.leave_id = String(data.leave_id);
    if (data.leave_type) payload.leave_type = String(data.leave_type);
    if (data.official_travel_id) payload.official_travel_id = String(data.official_travel_id);
    if (typeof data.isLate === 'boolean') payload.isLate = data.isLate;
    if (Number.isFinite(Number(data.lateMinutes))) payload.lateMinutes = Math.max(0, Math.round(Number(data.lateMinutes)));
    if (Number.isFinite(Number(data.earlyLeaveMinutes))) payload.earlyLeaveMinutes = Math.max(0, Math.round(Number(data.earlyLeaveMinutes)));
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
  async saveProfilePhoto(uid, base64Data, mimeType = 'image/jpeg', options = {}) {
    if (!uid || !base64Data) return null;
    const fileUrl = await DriveBridge.uploadProfilePhoto(uid, base64Data, mimeType);
    if (!fileUrl) return null;
    const updates = {};
    updates[`users/${uid}/photoURL`] = fileUrl;
    if (options.studentId) updates[`students/${options.studentId}/photoURL`] = fileUrl;
    await db.ref().update(updates);
    return fileUrl;
  },
  async removeProfilePhoto(uid, options = {}) {
    if (!uid || !isDBReady()) return;
    const updates = {};
    updates[`users/${uid}/photoURL`] = null;
    if (options.studentId) updates[`students/${options.studentId}/photoURL`] = null;
    await db.ref().update(updates);
  },
  async savePublicPhoto(uid, empId, base64Data, mimeType = 'image/jpeg') {
    if (!uid || !base64Data || !isDBReady()) return null;
    const cleanB64 = String(base64Data).includes(',') ? String(base64Data).split(',')[1] : String(base64Data);
    const result = await DriveBridge.uploadBase64({
      fileName: `public_gtk_${empId || uid}_${Date.now()}.jpg`,
      mimeType,
      base64Data: cleanB64,
      folderKey: 'gtk_public'
    });
    const publicUrl = AppConfig.normalizePublicImageUrl(result?.fileUrl || '', 400, '');
    if (!publicUrl) return null;
    const updates = {};
    updates[`users/${uid}/publicPhotoURL`] = publicUrl;
    if (empId) {
      updates[`personnel/directory/${empId}/publicPhotoURL`] = publicUrl;
      updates[`personnel/directory/${empId}/updatedAt`] = new Date().toISOString();
      updates[`public/gtk/${empId}/foto`] = publicUrl;
      updates[`public/gtk/${empId}/updatedAt`] = new Date().toISOString();
    }
    await db.ref().update(updates);
    return publicUrl;
  },
  async removePublicPhoto(uid, empId) {
    if (!uid || !isDBReady()) return '/assets/img/logo/logo.webp';
    const fallback = '/assets/img/logo/logo.webp';
    const updates = {};
    updates[`users/${uid}/publicPhotoURL`] = null;
    if (empId) {
      updates[`personnel/directory/${empId}/publicPhotoURL`] = '';
      updates[`personnel/directory/${empId}/updatedAt`] = new Date().toISOString();
      updates[`public/gtk/${empId}/foto`] = fallback;
      updates[`public/gtk/${empId}/updatedAt`] = new Date().toISOString();
    }
    await db.ref().update(updates);
    return fallback;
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
  async deleteGtkSafely(idOrUid) {
    if (!isDBReady() || !idOrUid) return;
    const [users, dir, lib] = await Promise.all([
      this.getAllUsers().catch(() => ({})),
      this.getPersonnelDirectory().catch(() => ({})),
      this._readCollection('library/members', {}).catch(() => ({}))
    ]);
    let uid = users[idOrUid] ? idOrUid : '';
    let empId = dir[idOrUid] ? idOrUid : '';
    if (!uid && empId && dir[empId]?.userId) uid = dir[empId].userId;
    if (!empId && uid) {
      const matchedEmp = Object.entries(dir || {}).find(([, d]) => d && d.userId === uid);
      if (matchedEmp) empId = matchedEmp[0];
    }
    const existingUser = uid ? (users[uid] || {}) : {};
    const existingEmp = empId ? (dir[empId] || {}) : {};
    const updates = {};
    if (uid) updates[`users/${uid}`] = null;
    if (empId) {
      updates[`personnel/directory/${empId}`] = null;
      updates[`public/gtk/${empId}`] = null;
    }
    const candidateNbm = String(existingEmp.nbm || existingUser.nbm || '').trim();
    const candidateCodes = [candidateNbm, uid, empId].filter((c) => c && c !== '-' && lib[c]);
    const nowIso = new Date().toISOString();
    candidateCodes.forEach((code) => {
      updates[`library/members/${code}/status`] = 'Nonaktif';
      updates[`library/members/${code}/note`] = 'Keluar / Nonaktif';
      updates[`library/members/${code}/updatedAt`] = nowIso;
    });
    if (Object.keys(updates).length) {
      await db.ref().update(updates);
    }
    if (uid && this._getAuthWorkerUrl()) {
      const email = existingUser.email || existingEmp.email || AppConfig.getDefaultEmailFromUid(uid);
      await this._callAuthWorker({ action: 'delete_user', uid, email }, true).catch(() => {});
    }
  },
  async deleteUser(uid) {
    if (!isDBReady() || !uid) return;
    const u = await this.getUser(uid);
    if (u && AppConfig.isGTK(u)) {
      await this.deleteGtkSafely(uid);
      return;
    }
    await db.ref(`users/${uid}`).remove();
    if (this._getAuthWorkerUrl()) {
      const email = u?.email || AppConfig.getDefaultEmailFromUid(uid);
      await this._callAuthWorker({ action: 'delete_user', uid, email }, true).catch(() => {});
    }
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
  _extractTeacherHistory(val, teacherId) {
    const history = [];
    Object.entries(val || {}).forEach(([dateStr, byTeacher]) => {
      if (byTeacher && byTeacher[teacherId]) {
        history.push({ date: dateStr, ...byTeacher[teacherId] });
      }
    });
    return history.sort((a, b) => b.date.localeCompare(a.date));
  },
  async getTeacherAttendanceHistory(teacherId, limit = 60) {
    if (!isDBReady() || !teacherId) return [];
    const snap = await db.ref('teacher_attendance').limitToLast(limit).once('value');
    return this._extractTeacherHistory(snap.val(), teacherId);
  },
  async getTeacherAttendanceHistoryByRange(teacherId, startDate, endDate) {
    if (!isDBReady() || !teacherId || !startDate || !endDate) return [];
    const val = await this.getTeacherAttendanceRange(startDate, endDate);
    return this._extractTeacherHistory(val, teacherId);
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
    const canManageAny = this._currentUserCanWriteTeacherAttendance();
    if (typeof Auth !== 'undefined' && Auth.currentUser && teacherId !== Auth.currentUser.uid && !canManageAny) {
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
      const sched = AppConfig.getAttendanceSchedule(rules, isUmmi, dateStr || new Date(actionIso));
      if (typeof AppConfig !== 'undefined' && AppConfig.validateAttendanceWindow) {
        const val = AppConfig.validateAttendanceWindow(type, sched, timeStr || new Date(actionIso));
        if (!val.allowed) {
          throw new Error(val.reason);
        }
      }
      const existingRec = type === 'out' ? await this.getTeacherAttendance(dateStr, teacherId).catch(() => null) : null;
      const snapshot = AppConfig.buildAttendanceScheduleSnapshot ? AppConfig.buildAttendanceScheduleSnapshot(sched) : null;
      const snapshotPatch = {};
      if (type === 'in') {
        const evalLate = AppConfig.evaluateAttendanceLateness ? AppConfig.evaluateAttendanceLateness(timeStr, sched, directPayload) : { isLate: false, lateMinutes: 0 };
        snapshotPatch.isLate = evalLate.isLate;
        snapshotPatch.lateMinutes = evalLate.lateMinutes;
        if (snapshot) snapshotPatch.scheduleSnapshot = snapshot;
        if (!directPayload.attendance_type && sched.attendanceType) snapshotPatch.attendance_type = sched.attendanceType;
        if (!directPayload.activity_name && sched.customActivity) snapshotPatch.activity_name = sched.customActivity;
      } else {
        const outRefSched = (existingRec && existingRec.scheduleSnapshot) || sched;
        const curMin = AppConfig.timeToMinutes ? AppConfig.timeToMinutes(timeStr) : null;
        const outMin = AppConfig.timeToMinutes ? AppConfig.timeToMinutes(outRefSched.outStart) : null;
        snapshotPatch.earlyLeaveMinutes = (!outRefSched.isOff && !outRefSched.noLatePenalty && curMin !== null && outMin !== null && curMin < outMin)
          ? (outMin - curMin)
          : 0;
        if (snapshot && (!existingRec || !existingRec.scheduleSnapshot)) {
          snapshotPatch.scheduleSnapshot = snapshot;
        }
      }
      const finalPayload = {
        ...directPayload,
        ...snapshotPatch,
        submission_source: reason
      };
      await this.saveTeacherAttendance(dateStr, teacherId, finalPayload);
      if (photoDataUrl) {
        void this.saveTeacherAttendanceProof(dateStr, teacherId, photoDataUrl, 'image/jpeg', type);
      }
      return { status: 'success', proof_url: '', record: finalPayload, serverTimestamp: actionIso, source: reason };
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
    let targetId = id;
    if (!targetId) {
      const existing = await this.getCharacters();
      targetId = AppConfig.buildMasterId('CHAR', data?.name, existing, 28);
    }
    await db.ref(`characters/${targetId}`).set({ id: targetId, ...data });
    return targetId;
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
    const oldClass = id ? await this._read(`classes/${id}`, null) : null;
    let targetId = id;
    if (!targetId) {
      const existing = await this.getClasses();
      targetId = AppConfig.buildMasterId('CLASS', data?.name, existing);
      await db.ref(`classes/${targetId}`).set({ id: targetId, ...data });
    } else {
      await db.ref(`classes/${targetId}`).update(data);
    }
    if (data && data.teacherId !== undefined) {
      const code = AppConfig.getWaliKelasAssignmentCode({ id: targetId, name: data.name || oldClass?.name });
      const oldTeacherId = oldClass ? oldClass.teacherId : null;
      if (oldTeacherId && oldTeacherId !== data.teacherId) {
        await this._syncUserMasterAssignmentCode(oldTeacherId, code, false, 'GURU_KELAS_').catch(() => {});
      }
      if (data.teacherId) {
        await this._syncUserMasterAssignmentCode(data.teacherId, code, true, 'GURU_KELAS_').catch(() => {});
      }
    }
    return targetId;
  },
  async deleteClass(id) {
    if (!isDBReady()) return;
    const oldCls = await this._read(`classes/${id}`, null);
    await db.ref(`classes/${id}`).remove();
    if (oldCls?.teacherId) {
      const code = AppConfig.getWaliKelasAssignmentCode({ id, name: oldCls.name });
      await this._syncUserMasterAssignmentCode(oldCls.teacherId, code, false, 'GURU_KELAS_').catch(() => {});
    }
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
  async getMasterRooms() {
    return this._readCollection('rooms', {});
  },
  async updateUmmiClassRoom(classId, data = {}) {
    if (!isDBReady() || !classId) return null;
    const uid = typeof Auth !== 'undefined' && Auth.currentUser ? Auth.currentUser.uid : '';
    const cls = await this._read(`ummi_classes/${classId}`, null);
    if (!cls) throw new Error('Rombel UMMI tidak ditemukan.');
    const isAdminOrKoord = this._currentUserIsAcademicAuthority() || (typeof Auth !== 'undefined' && (Auth.hasRole(AppConfig.ROLES.KEPSEK) || Auth.hasUnit('KOORD_UMMI')));
    if (cls.teacherId !== uid && !isAdminOrKoord) {
      throw new Error('Anda hanya dapat memperbarui tempat belajar pada rombel yang Anda ampu.');
    }
    const patch = {
      room: String(data.room || '').trim(),
      updatedAt: Date.now(),
      roomUpdatedBy: uid,
      roomUpdatedAt: firebase.database.ServerValue.TIMESTAMP
    };
    if (data.level !== undefined && String(data.level).trim()) {
      patch.level = String(data.level).trim();
    }
    if (data.desc !== undefined) patch.desc = String(data.desc || '').trim();
    await db.ref(`ummi_classes/${classId}`).update(patch);
    return patch;
  },
  async saveUmmiClass(id, data) {
    if (!isDBReady()) return null;
    const payload = { ...(data || {}) };
    if (payload.teacherId) {
      const teacherUser = await this._read(`users/${payload.teacherId}`, null).catch(() => null);
      if (teacherUser) {
        payload.teacherName = AppConfig.formatUserName ? AppConfig.formatUserName(teacherUser) : (teacherUser.name || teacherUser.displayName || '');
      }
    }
    if (id) {
      const updates = {};
      Object.entries(payload).forEach(([k, v]) => {
        updates[`ummi_classes/${id}/${k}`] = v;
      });
      if (payload.name) {
        const clsStudents = await this._read(`ummi_classes/${id}/students`, {}).catch(() => ({}));
        Object.keys(clsStudents || {}).forEach((sid) => {
          if (clsStudents[sid]) updates[`students/${sid}/ummiClassName`] = payload.name;
        });
      }
      await db.ref().update(updates);
      return id;
    }
    const ref = db.ref('ummi_classes').push();
    const newId = ref.key;
    await ref.set({ ...payload, id: newId });
    return newId;
  },
  async deleteUmmiClass(id) {
    if (!isDBReady() || !id) return;
    const clsStudents = await this._read(`ummi_classes/${id}/students`, {}).catch(() => ({}));
    const updates = { [`ummi_classes/${id}`]: null };
    Object.keys(clsStudents || {}).forEach((sid) => {
      if (clsStudents[sid]) {
        updates[`students/${sid}/ummiClassId`] = null;
        updates[`students/${sid}/ummiClassName`] = null;
        updates[`students/${sid}/ummiSession`] = null;
      }
    });
    await db.ref().update(updates);
  },
  async assignStudentToUmmiRombel(studentId, targetRombelId = '', opts = {}) {
    if (!isDBReady() || !studentId) return false;
    const allUmmi = opts.ummiClasses || await this.getUmmiClasses().catch(() => ({}));
    const targetCls = targetRombelId ? (allUmmi[targetRombelId] || await this._read(`ummi_classes/${targetRombelId}`, null)) : null;
    const updates = {};
    Object.entries(allUmmi || {}).forEach(([cid, cls]) => {
      if (cid !== targetRombelId && cls && cls.students && cls.students[studentId]) {
        updates[`ummi_classes/${cid}/students/${studentId}`] = null;
      }
    });
    if (targetRombelId && targetCls) {
      const sess = targetCls.session || (/kelas 3|kelas 4/i.test(targetCls.name || '') ? '2' : (/kelas 5|kelas 6/i.test(targetCls.name || '') ? '3' : '1'));
      updates[`ummi_classes/${targetRombelId}/students/${studentId}`] = true;
      updates[`students/${studentId}/ummiClassId`] = targetRombelId;
      updates[`students/${studentId}/ummiClassName`] = targetCls.name || targetRombelId;
      updates[`students/${studentId}/ummiSession`] = String(sess);
    } else {
      updates[`students/${studentId}/ummiClassId`] = null;
      updates[`students/${studentId}/ummiClassName`] = null;
      updates[`students/${studentId}/ummiSession`] = null;
    }
    await db.ref().update(updates);
    return true;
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
  async verifyParentUmmiJournal(studentId, journalId, parentName = '') {
    if (!isDBReady() || !studentId || !journalId) return;
    await db.ref(`ummi_journals/${studentId}/${journalId}`).update({
      parentVerified: true,
      parentVerifiedBy: String(parentName || '').trim(),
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
      await this.updateStudentUmmiLevel(data.studentId, data.targetLevel, data.ummiClassId, data.targetUmmiClassId || '');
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
  async moveStudentUmmiClass(studentId, targetClassId = '', newLevel = '') {
    if (!isDBReady() || !studentId) return null;
    const [ummiClasses, stu] = await Promise.all([
      this.getUmmiClasses().catch(() => ({})),
      this._read(`students/${studentId}`, null)
    ]);
    const updates = {};
    let targetCls = null;
    Object.entries(ummiClasses || {}).forEach(([cid, cls]) => {
      if (!cls) return;
      if (cid === targetClassId) targetCls = { id: cid, ...cls };
      if (cls.students && cls.students[studentId] && cid !== targetClassId) {
        updates[`ummi_classes/${cid}/students/${studentId}`] = null;
      }
    });
    if (stu?.ummiClassId && stu.ummiClassId !== targetClassId) {
      updates[`ummi_classes/${stu.ummiClassId}/students/${studentId}`] = null;
    }
    if (targetClassId && targetCls) {
      updates[`ummi_classes/${targetClassId}/students/${studentId}`] = true;
      updates[`students/${studentId}/ummiClassId`] = targetClassId;
      updates[`students/${studentId}/ummiClassName`] = targetCls.name || targetClassId;
      const g = Number(targetCls.grade || 0);
      const inferredSess = (targetCls.session && String(targetCls.session))
        || (g >= 5 ? '3' : (g >= 3 ? '2' : '1'));
      updates[`students/${studentId}/ummiSession`] = inferredSess;
    }
    const normalizedLevel = newLevel && AppConfig.normalizeUmmiLevel ? AppConfig.normalizeUmmiLevel(newLevel, newLevel) : newLevel;
    if (normalizedLevel) {
      updates[`students/${studentId}/ummiLevel`] = normalizedLevel;
    }
    if (Object.keys(updates).length) {
      await db.ref().update(updates);
    }
    return targetCls;
  },
  async updateStudentUmmiLevel(studentId, newLevel, ummiClassId, targetUmmiClassId = '') {
    if (!isDBReady() || !studentId || !newLevel) return;
    const normalizedLevel = AppConfig.normalizeUmmiLevel ? AppConfig.normalizeUmmiLevel(newLevel, newLevel) : newLevel;
    if (targetUmmiClassId && targetUmmiClassId !== ummiClassId) {
      await this.moveStudentUmmiClass(studentId, targetUmmiClassId, normalizedLevel);
    } else {
      await db.ref(`students/${studentId}/ummiLevel`).set(normalizedLevel);
      if (ummiClassId) {
        const curEntry = await this._read(`ummi_classes/${ummiClassId}/students/${studentId}`, null);
        if (!curEntry || typeof curEntry === 'object') {
          await db.ref(`ummi_classes/${ummiClassId}/students/${studentId}`).set(true);
        }
      }
    }
    await this.syncStudentBTQGrade(studentId);
  },
  async correctStudentUmmiLevel(studentId, newLevel, { classId = '', reason = '' } = {}) {
    if (!isDBReady() || !studentId || !newLevel) return null;
    const uid = typeof Auth !== 'undefined' && Auth.currentUser ? Auth.currentUser.uid : '';
    const isAdminOrKoord = this._currentUserIsAcademicAuthority() || (typeof Auth !== 'undefined' && (Auth.hasRole(AppConfig.ROLES.KEPSEK) || Auth.hasUnit('KOORD_UMMI')));
    const stu = await this._read(`students/${studentId}`, null);
    if (!stu) throw new Error('Data santri tidak ditemukan.');
    const targetClsId = classId || stu.ummiClassId || '';
    if (!isAdminOrKoord) {
      const cls = targetClsId ? await this._read(`ummi_classes/${targetClsId}`, null) : null;
      if (!cls || cls.teacherId !== uid || !cls.students || !cls.students[studentId]) {
        throw new Error('Anda hanya dapat mengoreksi jilid santri pada rombel yang Anda ampu.');
      }
    }
    const normalizedLevel = AppConfig.normalizeUmmiLevel ? AppConfig.normalizeUmmiLevel(newLevel, newLevel) : String(newLevel).trim();
    const updates = {
      [`students/${studentId}/ummiLevel`]: normalizedLevel,
      [`students/${studentId}/ummiLevelUpdatedBy`]: uid,
      [`students/${studentId}/ummiLevelUpdatedAt`]: firebase.database.ServerValue.TIMESTAMP,
      [`students/${studentId}/ummiLevelCorrectedFrom`]: stu.ummiLevel || '',
      [`students/${studentId}/ummiLevelCorrectionReason`]: String(reason || '').trim()
    };
    if (targetClsId) {
      updates[`ummi_classes/${targetClsId}/students/${studentId}`] = true;
    }
    await db.ref().update(updates);
    await this.syncStudentBTQGrade(studentId);
    return normalizedLevel;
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
    const student = await this._read(`students/${studentId}`, null);
    if (student?.classId) {
      const fin = await this.getRaporFinalization(year, sem, student.classId);
      if (fin?.finalized) return;
    }
    const existingPath = `${this._raporPath('academic_grades', year, sem)}/${studentId}/SUB_BTQ`;
    const existing = await this._read(existingPath, null);
    const snap = await db.ref(`ummi_journals/${studentId}`).once('value');
    const journals = this.toArray(snap.val() || {});
    if (!journals.length) return;
    const semRange = AppConfig.getSemesterDateRange ? AppConfig.getSemesterDateRange(year, sem) : null;
    const learningJournals = journals.filter((j) => {
      if (!j) return false;
      const st = String(j.sessionType || j.status || 'belajar').trim().toLowerCase();
      if (st !== 'belajar') return false;
      const pageStr = String(j.page || '').trim().toUpperCase();
      if (pageStr.includes('TIDAK MASUK') || pageStr === '(ALPA)' || pageStr === '(SAKIT)' || pageStr === '(IZIN)') return false;
      if (semRange && j.date) {
        if (j.date < semRange.startDateStr || j.date > semRange.endDateStr) return false;
      }
      return Number(j.score) > 0;
    });
    if (!learningJournals.length) return;
    const scores = learningJournals.map((j) => Number(j.score) || 0).filter((s) => s > 0);
    if (!scores.length) return;
    const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const sorted = learningJournals.sort((a, b) => (Number(b.meetingNo || b.meetingNumber) || 0) - (Number(a.meetingNo || a.meetingNumber) || 0));
    const latest = sorted[0];
    const phVal = (existing?.phManual && Number.isFinite(Number(existing.ph))) ? Math.round(Number(existing.ph)) : avgScore;
    const semCode = AppConfig.normalizeSemesterCode ? AppConfig.normalizeSemesterCode(sem) : String(sem || '1');
    const stsVal = semCode === '2' ? existing?.sts2 : existing?.sts1;
    const examEndVal = semCode === '2' ? existing?.sat : existing?.sas;
    const summary = AppConfig.calculateGradeSummary
      ? AppConfig.calculateGradeSummary([{ chapterNo: 1, score: phVal }], stsVal, examEndVal, null, null, { sem: semCode, minScore: 0 })
      : { finalScore: phVal };
    const finalScore = (existing?.scoreManual && Number.isFinite(Number(existing.score)))
      ? Math.round(Number(existing.score))
      : (summary.finalScore !== null ? summary.finalScore : phVal);
    const existingComp = String(existing?.competency || existing?.descPositive || existing?.desc || '').trim();
    const useExistingComp = (Boolean(existing?.compManual) || existing?.source === 'manual_btq') && Boolean(existingComp);
    const compDesc = useExistingComp
      ? existingComp
      : `Ananda telah mencapai pembelajaran metode Ummi pada tingkat ${latest.level || 'Ummi'} (terakhir pada ${latest.page || 'halaman awal'}). Menunjukkan kualitas bacaan yang baik dan aktif dalam bimbingan tatap muka Al-Qur'an.`;
    await this.saveAcademicGrade(year, sem, studentId, 'SUB_BTQ', {
      ph: phVal,
      score: finalScore,
      competency: compDesc,
      descPositive: compDesc,
      source: existing?.source === 'manual_btq' ? 'manual_btq' : 'auto_ummi',
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    }, { merge: true, classId: student?.classId || '' });
  },
  getUmmiRoomRecommendations(ummiClasses, masterRooms = {}) {
    const roomMap = new Map();
    const addCandidate = (raw) => {
      const r = String(raw || '').trim();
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
    };
    this.toArray(masterRooms || {}).forEach((rm) => addCandidate(rm?.name || rm?.room));
    this.toArray(ummiClasses || {}).forEach((u) => addCandidate(u?.room));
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
      const userCleanNis = AppConfig.extractStudentNisFromEmail(userEmail);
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
  _getAuthWorkerUrl() {
    if (typeof AppConfig !== 'undefined' && AppConfig.getAuthWorkerUrl) {
      return AppConfig.getAuthWorkerUrl();
    }
    const fbUrl = typeof firebaseConfig !== 'undefined' && firebaseConfig.authWorkerUrl ? firebaseConfig.authWorkerUrl : '';
    return String(window.CLOUDFLARE_AUTH_WORKER_URL || fbUrl || '').trim();
  },
  async _callAuthWorker(payload = {}, requireAuth = true) {
    const workerUrl = this._getAuthWorkerUrl();
    if (!workerUrl) return null;
    const headers = { 'Content-Type': 'application/json' };
    if (requireAuth) {
      if (typeof auth === 'undefined' || !auth.currentUser) {
        throw new Error('Pengguna belum login.');
      }
      const idToken = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    }
    const res = await fetch(workerUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.status !== 'success') {
      throw new Error(data.message || `Auth Worker HTTP ${res.status}`);
    }
    return data;
  },
  async _createSecondaryAuthAccount(email, password, displayName, desiredUid = null) {
    if (!email || !password) {
      return { uid: null, email, alreadyExists: false };
    }
    const workerUrl = this._getAuthWorkerUrl();
    if (workerUrl && typeof auth !== 'undefined' && auth.currentUser) {
      try {
        const res = await this._callAuthWorker({
          action: 'create_user',
          uid: desiredUid || '',
          email,
          password,
          displayName: displayName || ''
        }, true);
        if (res && res.uid) {
          return { uid: res.uid, email: res.email || email, alreadyExists: Boolean(res.alreadyExists), viaWorker: true };
        }
      } catch (workerErr) {
        console.warn('Auth Worker fallback to Client SDK:', workerErr?.message || workerErr);
      }
    }
    if (typeof firebase === 'undefined' || typeof firebaseConfig === 'undefined') {
      return { uid: null, email, alreadyExists: false };
    }
    const secApp = firebase.initializeApp(firebaseConfig, 'SecAuth_' + Date.now() + '_' + Math.floor(Math.random() * 1000));
    try {
      const cred = await secApp.auth().createUserWithEmailAndPassword(email, password);
      if (displayName && cred.user) {
        await cred.user.updateProfile({ displayName });
      }
      return { uid: cred.user ? cred.user.uid : null, email, alreadyExists: false, viaWorker: false };
    } catch (err) {
      if (err && err.code === 'auth/email-already-in-use') {
        return { uid: null, email, alreadyExists: true };
      }
      throw err;
    } finally {
      await secApp.delete().catch(() => {});
    }
  },
  _buildStudentMultiPathUpdates(studentId, data = {}, existingStudent = null, classesMap = null, options = {}) {
    const updates = {};
    const cleanNis = AppConfig.normalizeNis(data.nis || existingStudent?.nis || String(studentId).replace(/^SISWA_/, ''));
    const nextClassId = data.classId !== undefined ? data.classId : (existingStudent?.classId || '');
    const nextUmmiClassId = data.ummiClassId !== undefined ? data.ummiClassId : (existingStudent?.ummiClassId || '');
    const nextStatus = data.status || existingStudent?.status || (nextClassId === 'ALUMNI' ? 'Lulus' : 'Aktif');
    const isInactiveStatus = ['Nonaktif', 'Keluar', 'Lulus', 'Alumni', 'Mutasi'].includes(nextStatus) || nextClassId === 'ALUMNI';
    const isActive = data.isActive !== undefined ? data.isActive !== false : !isInactiveStatus;
    const parentId = data.parentId || existingStudent?.parentId || studentId;
    const studentPayload = {
      ...(existingStudent || {}),
      ...data,
      nis: cleanNis,
      classId: nextClassId,
      parentId,
      status: nextStatus,
      isActive,
      updatedAt: new Date().toISOString()
    };
    if (nextUmmiClassId && isActive) studentPayload.ummiClassId = nextUmmiClassId;
    updates[`students/${studentId}`] = studentPayload;
    if (existingStudent?.classId && existingStudent.classId !== nextClassId && existingStudent.classId !== 'ALUMNI') {
      updates[`classes/${existingStudent.classId}/students/${studentId}`] = null;
    }
    if (nextClassId && nextClassId !== 'ALUMNI' && isActive) {
      updates[`classes/${nextClassId}/students/${studentId}`] = true;
    } else if (nextClassId && nextClassId !== 'ALUMNI' && !isActive) {
      updates[`classes/${nextClassId}/students/${studentId}`] = null;
    }
    if (existingStudent?.ummiClassId && (existingStudent.ummiClassId !== nextUmmiClassId || !isActive)) {
      updates[`ummi_classes/${existingStudent.ummiClassId}/students/${studentId}`] = null;
    }
    if (nextUmmiClassId && isActive && nextClassId !== 'ALUMNI') {
      updates[`ummi_classes/${nextUmmiClassId}/students/${studentId}`] = true;
    }
    const shouldWriteUser = Boolean(studentPayload.name) && (Boolean(existingStudent) || (isActive && options.skipUserNode !== true));
    if (shouldWriteUser) {
      const targetUserId = parentId || studentId;
      const keepUserAccess = isActive || nextStatus === 'Lulus' || nextStatus === 'Alumni' || nextClassId === 'ALUMNI';
      updates[`users/${targetUserId}/name`] = studentPayload.name;
      updates[`users/${targetUserId}/role`] = 'ortu';
      updates[`users/${targetUserId}/isActive`] = keepUserAccess;
      updates[`users/${targetUserId}/nis`] = cleanNis;
      updates[`users/${targetUserId}/studentId`] = studentId;
      updates[`users/${targetUserId}/isPraSd`] = null;
      updates[`users/${targetUserId}/status`] = nextStatus;
      if (!existingStudent && !updates[`users/${targetUserId}/email`]) {
        updates[`users/${targetUserId}/email`] = AppConfig.getStudentEmail(cleanNis);
      }
    }
    if (cleanNis) {
      const libPayload = AppConfig.buildLibraryMemberPayload('Siswa', studentPayload, studentId, classesMap);
      Object.entries(libPayload).forEach(([k, v]) => {
        updates[`library/members/${cleanNis}/${k}`] = v;
      });
    }
    return updates;
  },
  async saveStudent(id, data, options = {}) {
    if (!isDBReady()) return null;
    const cleanNis = AppConfig.normalizeNis(data?.nis || String(id || '').replace(/^SISWA_/, ''));
    const studentId = cleanNis ? AppConfig.getStudentUid(cleanNis) : (id || db.ref('students').push().key);
    const [existingStudent, classesMap] = await Promise.all([
      this.getStudent(studentId),
      options.classesMap ? Promise.resolve(options.classesMap) : this.getClasses().catch(() => ({}))
    ]);
    if (options.isCreate && existingStudent) {
      const err = new Error(`NIS ${cleanNis} sudah terdaftar atas nama "${existingStudent.name || studentId}".`);
      err.code = 'NIS_CONFLICT';
      err.conflictName = existingStudent.name || studentId;
      throw err;
    }
    let resolvedParentId = data?.parentId || existingStudent?.parentId || '';
    if (!existingStudent && options.ensureAuth !== false && cleanNis && (!resolvedParentId || resolvedParentId === studentId)) {
      const email = AppConfig.getStudentEmail(cleanNis);
      const defaultPwd = options.password || AppConfig.getStudentDefaultPassword(data?.birthDate || existingStudent?.birthDate || '');
      if (!defaultPwd) {
        throw new Error('Tanggal lahir siswa wajib diisi dengan format valid (DDMMYYYY) sebagai password default.');
      }
      try {
        const authRes = await this._createSecondaryAuthAccount(email, defaultPwd, data?.name || '', studentId);
        if (authRes.uid) resolvedParentId = authRes.uid;
      } catch (err) {
        console.warn('Auto Auth creation skipped:', err?.message || err);
      }
    }
    const payload = {
      ...data,
      name: (data?.name && AppConfig.formatPersonTitleCase) ? AppConfig.formatPersonTitleCase(data.name) : data?.name,
      birthPlace: (data?.birthPlace && AppConfig.normalizePlaceName) ? AppConfig.normalizePlaceName(data.birthPlace) : (data?.birthPlace || ''),
      originSchool: (data?.originSchool && AppConfig.formatSchoolName) ? AppConfig.formatSchoolName(data.originSchool) : (data?.originSchool || ''),
      nis: cleanNis,
      parentId: resolvedParentId || studentId
    };
    if (AppConfig.validateNumericRecord) AppConfig.validateNumericRecord(payload);
    const updates = this._buildStudentMultiPathUpdates(studentId, payload, existingStudent, classesMap);
    await db.ref().update(updates);
    if (payload.status === 'Lulus' || payload.classId === 'ALUMNI') {
      const settings = await this.getSettings().catch(() => ({}));
      await this.saveAlumni(studentId, {
        nis: cleanNis,
        nisn: payload.nisn || existingStudent?.nisn || '',
        name: payload.name || existingStudent?.name || '',
        gender: payload.gender || existingStudent?.gender || 'L',
        graduationYear: payload.graduationYear || existingStudent?.graduationYear || settings?.currentAcademicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear,
        status: 'Lulus',
        phone: payload.parentPhone || payload.phone || existingStudent?.parentPhone || ''
      }).catch(() => {});
    }
    await this._syncLastNisToActual().catch(() => {});
    return studentId;
  },
  _computeActualMaxNis(students = {}, spmb = {}) {
    let max = 0;
    for (const s of Object.values(students || {})) {
      const n = parseInt(s && s.nis, 10);
      if (!isNaN(n) && n > max) max = n;
    }
    for (const r of Object.values(spmb || {})) {
      const n = parseInt(r && r.nis, 10);
      if (!isNaN(n) && n > max) max = n;
    }
    return max;
  },
  resolveLastNisInfo({ students = {}, spmb = {}, lastNis = 0 } = {}) {
    const actualMax = this._computeActualMaxNis(students, spmb);
    const maxNum = Math.max(actualMax, parseInt(lastNis, 10) || 0, 996);
    return {
      lastNisNum: maxNum,
      lastNis: String(maxNum).padStart(4, '0'),
      nextNis: String(maxNum + 1).padStart(4, '0')
    };
  },
  async getLastNisInfo() {
    if (!isDBReady()) return { lastNisNum: 996, lastNis: '0996', nextNis: '0997' };
    const [studentsSnap, spmbSnap, lastNisSnap] = await Promise.all([
      db.ref('students').once('value'),
      db.ref('spmb_registrations').once('value'),
      db.ref('settings/lastNis').once('value')
    ]);
    return this.resolveLastNisInfo({
      students: studentsSnap.val() || {},
      spmb: spmbSnap.val() || {},
      lastNis: lastNisSnap.val() || 0
    });
  },
  async _syncLastNisToActual() {
    if (!isDBReady()) return 0;
    const [studentsSnap, spmbSnap, lastNisSnap] = await Promise.all([
      db.ref('students').once('value'),
      db.ref('spmb_registrations').once('value'),
      db.ref('settings/lastNis').once('value')
    ]);
    const actualMax = Math.max(this._computeActualMaxNis(studentsSnap.val() || {}, spmbSnap.val() || {}), 996);
    const curLast = parseInt(lastNisSnap.val(), 10) || 0;
    if (actualMax !== curLast) {
      await db.ref('settings/lastNis').set(actualMax);
    }
    return actualMax;
  },
  async getNextNis() {
    if (!isDBReady()) return '0997';
    const [studentsSnap, spmbSnap] = await Promise.all([
      db.ref('students').once('value'),
      db.ref('spmb_registrations').once('value')
    ]);
    const max = this._computeActualMaxNis(studentsSnap.val() || {}, spmbSnap.val() || {});
    const nextNum = Math.max(max, 996) + 1;
    return String(nextNum).padStart(4, '0');
  },
  async allocateNextNisAtomic() {
    if (!isDBReady()) return '0997';
    const [studentsSnap, spmbSnap] = await Promise.all([
      db.ref('students').once('value'),
      db.ref('spmb_registrations').once('value')
    ]);
    const studentsVal = studentsSnap.val() || {};
    const spmbVal = spmbSnap.val() || {};
    const usedNis = new Set();
    Object.values(studentsVal).forEach((s) => s && s.nis && usedNis.add(AppConfig.normalizeNis(s.nis)));
    Object.values(spmbVal).forEach((r) => r && r.nis && usedNis.add(AppConfig.normalizeNis(r.nis)));
    const actualMax = Math.max(this._computeActualMaxNis(studentsVal, spmbVal), 996);
    const txRes = await db.ref('settings/lastNis').transaction((cur) => {
      const base = Math.max(parseInt(cur, 10) || 0, actualMax, 996);
      let candidate = base + 1;
      while (usedNis.has(String(candidate).padStart(4, '0'))) {
        candidate += 1;
      }
      return candidate;
    });
    const claimed = parseInt(txRes?.snapshot?.val(), 10) || (actualMax + 1);
    return String(claimed).padStart(4, '0');
  },
  async deleteStudent(id) {
    if (!isDBReady() || !id) return;
    const [student, ekskuls, allStudents] = await Promise.all([
      this.getStudent(id),
      this.getExtracurriculars().catch(() => ({})),
      this._readCollection('students', {}).catch(() => ({}))
    ]);
    const updates = {};
    updates[`students/${id}`] = null;
    updates[`users/${id}`] = null;
    if (student) {
      if (student.parentId && student.parentId !== id) {
        const hasOtherChild = Object.entries(allStudents || {}).some(([sid, s]) => sid !== id && s && s.parentId === student.parentId);
        if (!hasOtherChild) updates[`users/${student.parentId}`] = null;
      }
      if (student.classId && student.classId !== 'ALUMNI') {
        updates[`classes/${student.classId}/students/${id}`] = null;
      }
      if (student.ummiClassId) {
        updates[`ummi_classes/${student.ummiClassId}/students/${id}`] = null;
      }
      const cleanNis = AppConfig.getStudentNis(student);
      if (cleanNis) {
        updates[`library/members/${cleanNis}/status`] = 'Nonaktif';
        updates[`library/members/${cleanNis}/note`] = 'Keluar / Nonaktif';
        updates[`library/members/${cleanNis}/updatedAt`] = new Date().toISOString();
      }
    }
    Object.entries(ekskuls || {}).forEach(([eid, eks]) => {
      if (eks && eks.students && eks.students[id]) {
        updates[`extracurriculars/${eid}/students/${id}`] = null;
      }
    });
    await db.ref().update(updates);
    await this._syncLastNisToActual().catch(() => {});
    if (this._getAuthWorkerUrl()) {
      const targetAuthUid = (student && student.parentId && !Object.entries(allStudents || {}).some(([sid, s]) => sid !== id && s && s.parentId === student.parentId))
        ? student.parentId
        : id;
      const fallbackEmail = student ? AppConfig.getStudentEmail(AppConfig.getStudentNis(student)) : '';
      await this._callAuthWorker({ action: 'delete_user', uid: targetAuthUid, email: fallbackEmail }, true).catch(() => {});
    }
  },
  async promoteStudentsBatch({ fromClassId, toClassId, studentIds = [], actorUid = '', actorName = '' } = {}) {
    if (!isDBReady() || !fromClassId || !toClassId || !studentIds.length) return null;
    const [settings, classesMap, studentsMap, existingAlumni] = await Promise.all([
      this.getSettings(),
      this.getClasses(),
      this._readCollection('students', {}),
      toClassId === 'LULUS_ALUMNI' ? this._readCollection('student_affairs/alumni', {}).catch(() => ({})) : Promise.resolve({})
    ]);
    const currentYear = settings.currentAcademicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
    const timestamp = new Date().toISOString();
    const fromClsName = classesMap[fromClassId]?.name || fromClassId;
    const toClsName = toClassId === 'LULUS_ALUMNI' ? 'Lulus / Alumni' : (classesMap[toClassId]?.name || toClassId);
    const promoKey = db.ref(`classes/${fromClassId}/promotion`).push().key;
    const promoLog = {
      id: promoKey,
      date: timestamp,
      academicYear: currentYear,
      fromClassId,
      fromClassName: fromClsName,
      toClassId,
      toClassName: toClsName,
      totalStudents: studentIds.length,
      studentIds,
      executedBy: actorUid
    };
    const updates = {};
    updates[`classes/${fromClassId}/promotion/${promoKey}`] = promoLog;
    updates[`student_promotions/${promoKey}`] = promoLog;
    studentIds.forEach((id) => {
      const stu = studentsMap[id] || {};
      const cleanNis = AppConfig.getStudentNis(stu);
      updates[`classes/${fromClassId}/students/${id}`] = null;
      if (toClassId === 'LULUS_ALUMNI') {
        const batchInfo = AppConfig.resolveAlumniBatchYear ? AppConfig.resolveAlumniBatchYear(currentYear) : { batch: 0, academicYear: currentYear };
        updates[`students/${id}/classId`] = 'ALUMNI';
        updates[`students/${id}/status`] = 'Lulus';
        updates[`students/${id}/isActive`] = false;
        updates[`students/${id}/graduationYear`] = batchInfo.academicYear || currentYear;
        updates[`students/${id}/graduationBatch`] = batchInfo.batch || 0;
        if (stu.ummiClassId) {
          updates[`ummi_classes/${stu.ummiClassId}/students/${id}`] = null;
        }
        const targetUserId = stu.parentId || id;
        const hasOtherActiveChild = Object.entries(studentsMap || {}).some(([sid, other]) => sid !== id && !studentIds.includes(sid) && other && (other.parentId === targetUserId || sid === targetUserId) && AppConfig.isActiveStudent(other));
        if (!hasOtherActiveChild) {
          updates[`users/${targetUserId}/isActive`] = true;
          updates[`users/${targetUserId}/status`] = 'Lulus';
          updates[`users/${targetUserId}/graduationYear`] = batchInfo.academicYear || currentYear;
        }
        const prev = existingAlumni[id] || {};
        const alumniRecord = {
          ...prev,
          id,
          studentId: id,
          nis: cleanNis || prev.nis || '',
          nisn: stu.nisn || prev.nisn || '',
          name: stu.name || prev.name || '',
          gender: (stu.gender === 'P' || String(stu.gender || '').startsWith('Perempuan')) ? 'Perempuan' : 'Laki-laki',
          graduationYear: batchInfo.academicYear || currentYear,
          graduationBatch: batchInfo.batch || prev.graduationBatch || 0,
          status: 'Lulus',
          isGraduated: true,
          destinationSchool: (prev.destinationSchool && prev.destinationSchool !== '-') ? prev.destinationSchool : 'Belum terdata',
          schoolType: prev.schoolType || 'SMP Negeri / Swasta',
          entryTrack: prev.entryTrack || 'Zonasi',
          phone: (prev.phone && prev.phone !== '-') ? prev.phone : (stu.parentPhone || ''),
          email: prev.email || '',
          currentActivity: prev.currentActivity || '',
          achievements: prev.achievements || '',
          note: (prev.note && prev.note !== 'Kelas 6 (Tingkat Akhir)') ? prev.note : '',
          updatedAt: timestamp
        };
        delete alumniRecord.lastClassName;
        updates[`student_affairs/alumni/${id}`] = alumniRecord;
        updates[`public/alumni/${id}`] = AppConfig.buildPublicAlumniPayload(id, alumniRecord);
      } else {
        updates[`students/${id}/classId`] = toClassId;
        updates[`students/${id}/status`] = 'Aktif';
        updates[`classes/${toClassId}/students/${id}`] = true;
      }
      if (cleanNis) {
        updates[`library/members/${cleanNis}/note`] = toClassId === 'LULUS_ALUMNI' ? 'Alumni' : AppConfig.formatClassLabelFromId(toClassId, 'Aktif', classesMap);
        updates[`library/members/${cleanNis}/updatedAt`] = timestamp;
      }
      updates[`students/${id}/promotionHistory/${promoKey}`] = {
        promoId: promoKey,
        date: timestamp,
        academicYear: currentYear,
        fromClassId,
        fromClassName: fromClsName,
        toClassId,
        toClassName: toClsName,
        executedBy: actorUid
      };
      updates[`students/${id}/lastPromotion`] = {
        date: timestamp,
        academicYear: currentYear,
        fromClassId,
        toClassId
      };
    });
    const auditKey = db.ref('audit_logs').push().key;
    updates[`audit_logs/${auditKey}`] = {
      action: 'PROMOSI_KELAS',
      actor: actorUid,
      actorName: actorName || 'Admin/Kurikulum',
      timestamp,
      detail: `Kenaikan rombel dari ${fromClsName} ke ${toClsName} (${studentIds.length} siswa). Tahun Ajaran: ${currentYear}`
    };
    await db.ref().update(updates);
    return promoLog;
  },
  async promoteSpmbToStudent(spmbId, { classId, nis } = {}) {
    if (!isDBReady() || !spmbId) throw new Error('Data pendaftar SPMB tidak valid.');
    if (!classId) throw new Error('Pilih kelas/rombel tujuan siswa.');
    const reg = await this._read(`spmb_registrations/${spmbId}`, null);
    if (!reg) throw new Error('Pendaftar SPMB tidak ditemukan.');
    const cleanNis = AppConfig.normalizeNis(nis || reg.nis || await this.getNextNis());
    if (!cleanNis) throw new Error('NIS siswa gagal ditentukan.');
    const studentId = AppConfig.getStudentUid(cleanNis);
    const name = reg.nama_lengkap || reg.nama_siswa || 'Siswa Baru';
    const rawGender = String(reg.jenis_kelamin || reg.gender || '').trim().toUpperCase();
    const gender = rawGender === 'P' || rawGender.startsWith('PEREMPUAN') ? 'P' : 'L';
    const classesMap = await this.getClasses().catch(() => ({}));
    let parentUid = reg.parentId || '';
    if (!parentUid) {
      const users = await this.getAllUsers().catch(() => ({}));
      const matchedUser = Object.entries(users || {}).find(([, u]) => u && (AppConfig.normalizeNis(u.nis) === cleanNis || (reg.email_orangtua && u.email && u.email.toLowerCase() === String(reg.email_orangtua).toLowerCase())));
      if (matchedUser) parentUid = matchedUser[0];
    }
    const studentBirthDate = reg.tanggal_lahir || reg.birthDate || '';
    if (!parentUid) {
      const email = AppConfig.getStudentEmail(cleanNis);
      const defaultPwd = AppConfig.getStudentDefaultPassword(studentBirthDate);
      if (!defaultPwd) {
        throw new Error('Tanggal lahir calon siswa belum valid untuk membuat password login (DDMMYYYY).');
      }
      try {
        const authRes = await this._createSecondaryAuthAccount(email, defaultPwd, name, studentId);
        parentUid = authRes.uid || studentId;
      } catch (err) {
        parentUid = studentId;
      }
    }
    const existingStudent = await this.getStudent(studentId);
    const updates = this._buildStudentMultiPathUpdates(studentId, {
      name: AppConfig.formatPersonTitleCase ? AppConfig.formatPersonTitleCase(name) : name,
      nis: cleanNis,
      nisn: reg.nisn || '',
      nik: reg.nik || '',
      birthDate: studentBirthDate,
      birthPlace: AppConfig.normalizePlaceName ? AppConfig.normalizePlaceName(reg.tempat_lahir || reg.birthPlace || '') : (reg.tempat_lahir || reg.birthPlace || ''),
      religion: reg.agama || reg.religion || '',
      originSchool: AppConfig.formatSchoolName ? AppConfig.formatSchoolName(reg.asal_tk || reg.originSchool || '') : (reg.asal_tk || reg.originSchool || ''),
      gender,
      classId,
      parentId: parentUid,
      phone: reg.wa_orangtua || reg.telepon_orangtua || '',
      emailOrangtua: reg.email_orangtua || '',
      registrationTrack: reg.registrationTrack || reg.jalur || 'Reguler',
      spmbId,
      status: 'Aktif',
      isActive: true
    }, existingStudent, classesMap);
    const nowIso = new Date().toISOString();
    updates[`spmb_registrations/${spmbId}/nis`] = cleanNis;
    updates[`spmb_registrations/${spmbId}/status`] = 'Diterima';
    updates[`spmb_registrations/${spmbId}/activatedStudentId`] = studentId;
    updates[`spmb_registrations/${spmbId}/assignedClassId`] = classId;
    updates[`spmb_registrations/${spmbId}/activatedAt`] = nowIso;
    await db.ref().update(updates);
    await this._syncLastNisToActual().catch(() => {});
    return { studentId, parentUid, nis: cleanNis, classId };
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
  async getSubjects() {
    if (!isDBReady()) return {};
    const snap = await db.ref('subjects').orderByChild('order').once('value');
    return snap.val() || {};
  },
  async saveSubject(id, data = {}) {
    if (!isDBReady()) return null;
    const payload = { ...data };
    if (typeof AppConfig !== 'undefined') {
      if (payload.category !== undefined && AppConfig.normalizeSubjectCategory) {
        payload.category = AppConfig.normalizeSubjectCategory(payload.category);
      }
      if ((payload.code !== undefined || payload.name) && AppConfig.normalizeSubjectCode && AppConfig.resolveSubjectCode) {
        payload.code = AppConfig.normalizeSubjectCode(payload.code) || AppConfig.resolveSubjectCode({ name: payload.name, code: payload.code });
      }
    }
    let targetId = id;
    if (!targetId) {
      const existing = await this.getSubjects();
      targetId = AppConfig.buildMasterId('SUB', payload.code || payload.name, existing);
    }
    const ref = db.ref(`subjects/${targetId}`);
    if (id) {
      await ref.update(payload);
    } else {
      await ref.set({ id: targetId, active: true, ...payload });
    }
    return targetId;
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
    const oldEks = id ? await this._read(`extracurriculars/${id}`, null) : null;
    let targetId = id;
    if (!targetId) {
      const existing = await this.getExtracurriculars();
      targetId = AppConfig.buildMasterId('EKS', data?.name, existing);
    }
    await db.ref(`extracurriculars/${targetId}`).set({ id: targetId, ...data });
    if (data && data.teacherId !== undefined) {
      const code = AppConfig.getEkstraAssignmentCode({ id: targetId, name: data.name || oldEks?.name });
      const oldTeacherId = oldEks ? oldEks.teacherId : null;
      if (oldTeacherId && oldTeacherId !== data.teacherId) {
        await this._syncUserMasterAssignmentCode(oldTeacherId, code, false, 'GURU_EKSTRA_').catch(() => {});
      }
      if (data.teacherId) {
        await this._syncUserMasterAssignmentCode(data.teacherId, code, true, 'GURU_EKSTRA_').catch(() => {});
      }
    }
    return targetId;
  },
  async deleteExtracurricular(id) {
    if (!isDBReady()) return;
    const [eksSnap, stuSnap] = await Promise.all([
      db.ref(`extracurriculars/${id}`).once('value'),
      db.ref(`extracurriculars/${id}/students`).once('value')
    ]);
    const oldEks = eksSnap.val() || null;
    const stu = stuSnap.val() || {};
    const updates = {};
    updates[`extracurriculars/${id}`] = null;
    Object.keys(stu).forEach(sid => {
      updates[`students/${sid}/extracurriculars/${id}`] = null;
    });
    await db.ref().update(updates);
    if (oldEks?.teacherId) {
      const code = AppConfig.getEkstraAssignmentCode({ id, name: oldEks.name });
      await this._syncUserMasterAssignmentCode(oldEks.teacherId, code, false, 'GURU_EKSTRA_').catch(() => {});
    }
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
      const start = AppConfig.parseLocalDateStr ? AppConfig.parseLocalDateStr(leave.startDate) : new Date(`${leave.startDate}T00:00:00`);
      const end = AppConfig.parseLocalDateStr ? AppConfig.parseLocalDateStr(leave.endDate) : new Date(`${leave.endDate}T00:00:00`);
      if (!start || !end || isNaN(start.getTime()) || isNaN(end.getTime())) return;
      const [settings, targetUser] = await Promise.all([
        this.getSettings().catch(() => ({})),
        this.getUser(leave.gtkId).catch(() => null)
      ]);
      const isUmmi = targetUser && AppConfig.isPureGuruUmmi ? AppConfig.isPureGuruUmmi(targetUser) : false;
      const rawType = String(leave.type || '').toLowerCase();
      let attStatus = 'leave';
      let leaveType = rawType || 'cuti';
      if (rawType.includes('sakit')) {
        attStatus = 'sick';
        leaveType = 'sakit';
      } else if (rawType.includes('dinas') || rawType.includes('tugas')) {
        attStatus = 'official_duty';
        leaveType = 'dinas';
      } else if (rawType.includes('pribadi')) {
        attStatus = 'permit';
        leaveType = 'pribadi';
      } else if (rawType.includes('keluar')) {
        attStatus = 'permit';
        leaveType = 'izin_keluar';
      }
      const note = `${leave.type || 'Izin/Cuti'} (ACC ${approverTitle})`;
      const pad = (n) => String(n).padStart(2, '0');
      const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      while (cur <= end) {
        const dStr = `${cur.getFullYear()}-${pad(cur.getMonth() + 1)}-${pad(cur.getDate())}`;
        const sched = AppConfig.getAttendanceSchedule ? AppConfig.getAttendanceSchedule(settings?.attendanceRules, isUmmi, dStr) : null;
        if (!sched || !sched.isOff) {
          await this.saveTeacherAttendance(dStr, leave.gtkId, {
            status: attStatus,
            leave_type: leaveType,
            notes: note,
            leave_id: id,
            appeal_status: 'approved',
            appeal_reviewed_by: reviewData.reviewedByName || approverTitle
          });
        }
        cur.setDate(cur.getDate() + 1);
      }
    }
  },
  async syncOfficialTravelToAttendance(travel = {}) {
    if (!isDBReady() || !travel || travel.status !== 'Disetujui' || !travel.gtkId || !travel.date) return;
    const dStr = String(travel.date).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr)) return;
    const note = `Tugas Dinas: ${travel.eventTheme || travel.invitingInstitution || 'Perjalanan Dinas'}`;
    await this.saveTeacherAttendance(dStr, travel.gtkId, {
      status: 'official_duty',
      leave_type: 'dinas',
      notes: note,
      ...(travel.id ? { official_travel_id: travel.id } : {}),
      appeal_status: 'approved',
      appeal_reviewed_by: 'Humas & Personalia'
    });
  },
  async _chunkedUpdate(updates = {}, chunkSize = 400) {
    if (!isDBReady()) return 0;
    const entries = Object.entries(updates || {});
    if (!entries.length) return 0;
    for (let i = 0; i < entries.length; i += chunkSize) {
      const chunk = Object.fromEntries(entries.slice(i, i + chunkSize));
      await db.ref().update(chunk);
    }
    return entries.length;
  },
  async auditAndSyncMasterSSOT({ dryRun = false, actorName = '' } = {}) {
    if (!isDBReady()) return null;
    const [students, users, classes, ummiClasses, ekskuls, dir, libMembers, publicGtk, lastNisSnap, spmbRegs] = await Promise.all([
      this._readCollection('students', {}),
      this.getAllUsers(),
      this.getClasses(),
      this.getUmmiClasses(),
      this.getExtracurriculars(),
      this.getPersonnelDirectory(),
      this._readCollection('library/members', {}),
      this._readCollection('public/gtk', {}),
      db.ref('settings/lastNis').once('value').then((s) => s.val() || 0).catch(() => 0),
      this.getPPDBRegistrations().catch(() => ({}))
    ]);
    const updates = {};
    const issues = {
      missingClassLinks: 0,
      orphanClassLinks: 0,
      missingUmmiLinks: 0,
      orphanUmmiLinks: 0,
      missingOrtuUsers: 0,
      missingStudentLib: 0,
      unlinkedDirectoryGtk: 0,
      missingPublicGtk: 0,
      missingGtkLib: 0,
      assignmentSyncFixes: 0,
      staleLastNis: false
    };
    let maxNis = Math.max(this._computeActualMaxNis(students, spmbRegs), 996);
    Object.entries(students || {}).forEach(([sid, s]) => {
      if (!s) return;
      const cleanNis = AppConfig.getStudentNis(s);
      const isActive = AppConfig.isActiveStudent(s);
      if (isActive && s.classId && classes[s.classId]) {
        if (!classes[s.classId].students || classes[s.classId].students[sid] !== true) {
          issues.missingClassLinks++;
          updates[`classes/${s.classId}/students/${sid}`] = true;
        }
      }
      if (isActive && s.ummiClassId && ummiClasses[s.ummiClassId]) {
        if (!ummiClasses[s.ummiClassId].students || ummiClasses[s.ummiClassId].students[sid] !== true) {
          issues.missingUmmiLinks++;
          updates[`ummi_classes/${s.ummiClassId}/students/${sid}`] = true;
        }
      }
      const pUid = s.parentId || sid;
      if (isActive && s.name && (!users[pUid] || users[pUid].role !== 'ortu')) {
        issues.missingOrtuUsers++;
        updates[`users/${pUid}/name`] = s.name;
        updates[`users/${pUid}/role`] = 'ortu';
        updates[`users/${pUid}/isActive`] = true;
        updates[`users/${pUid}/nis`] = cleanNis;
        updates[`users/${pUid}/studentId`] = sid;
      }
      if (cleanNis) {
        const expectedLib = AppConfig.buildLibraryMemberPayload('Siswa', s, sid, classes);
        const curLib = libMembers[cleanNis];
        if (!curLib || curLib.studentId !== sid || curLib.note !== expectedLib.note || curLib.name !== expectedLib.name) {
          issues.missingStudentLib++;
          Object.entries(expectedLib).forEach(([k, v]) => {
            updates[`library/members/${cleanNis}/${k}`] = v;
          });
        }
      }
    });
    Object.entries(classes || {}).forEach(([cid, cls]) => {
      Object.keys(cls?.students || {}).forEach((sid) => {
        const s = students[sid];
        const stillInClass = s && s.isActive !== false && s.status !== 'Lulus' && s.classId === cid;
        if (!stillInClass) {
          issues.orphanClassLinks++;
          updates[`classes/${cid}/students/${sid}`] = null;
        }
      });
    });
    Object.entries(ummiClasses || {}).forEach(([ucid, ucls]) => {
      Object.keys(ucls?.students || {}).forEach((sid) => {
        const s = students[sid];
        const stillInUmmi = s && s.isActive !== false && s.status !== 'Lulus' && s.ummiClassId === ucid;
        if (!stillInUmmi) {
          issues.orphanUmmiLinks++;
          updates[`ummi_classes/${ucid}/students/${sid}`] = null;
        }
      });
    });
    const userByCleanName = {};
    Object.entries(users || {}).forEach(([uid, u]) => {
      if (u && u.role !== 'ortu' && u.name) {
        const clean = AppConfig.cleanPersonName(u.name);
        if (clean) userByCleanName[clean] = { id: uid, ...u };
      }
    });
    const dirByUserId = {};
    Object.entries(dir || {}).forEach(([empId, d]) => {
      if (!d) return;
      let linkedUid = d.userId && users[d.userId] ? d.userId : '';
      if (!linkedUid && d.name) {
        const matched = userByCleanName[AppConfig.cleanPersonName(d.name)];
        if (matched) {
          linkedUid = matched.id;
          issues.unlinkedDirectoryGtk++;
          updates[`personnel/directory/${empId}/userId`] = linkedUid;
        }
      }
      if (linkedUid) dirByUserId[linkedUid] = empId;
      const linkedUser = linkedUid ? { id: linkedUid, ...users[linkedUid] } : null;
      if (!d.gender && linkedUser?.gender) {
        updates[`personnel/directory/${empId}/gender`] = linkedUser.gender;
        issues.unlinkedDirectoryGtk++;
      }
      const isEmpInactive = d.status === 'Nonaktif' || linkedUser?.isActive === false;
      if (isEmpInactive) {
        if (publicGtk[empId]) {
          updates[`public/gtk/${empId}`] = null;
          issues.missingPublicGtk++;
        }
      } else {
        const expectedPublic = AppConfig.buildGtkPublicRecord(empId, { ...d, userId: linkedUid }, linkedUser);
        const curPublic = publicGtk[empId];
        if (!curPublic || curPublic.nama !== expectedPublic.nama || curPublic.jabatan !== expectedPublic.jabatan || curPublic.foto !== expectedPublic.foto || curPublic.ttl !== expectedPublic.ttl || curPublic.hierarchyRank !== expectedPublic.hierarchyRank || (curPublic.joinDate || '') !== (expectedPublic.joinDate || '')) {
          issues.missingPublicGtk++;
          updates[`public/gtk/${empId}`] = expectedPublic;
        }
      }
      if (linkedUid && linkedUser) {
        if (d.nik && linkedUser.nik !== d.nik) updates[`users/${linkedUid}/nik`] = d.nik;
        if (d.nbm && linkedUser.nbm !== d.nbm) updates[`users/${linkedUid}/nbm`] = d.nbm;
        if (d.nuptk && linkedUser.nuptk !== d.nuptk) updates[`users/${linkedUid}/nuptk`] = d.nuptk;
        if (d.phone && linkedUser.phone !== d.phone) updates[`users/${linkedUid}/phone`] = d.phone;
        if (d.position && linkedUser.position !== d.position) updates[`users/${linkedUid}/position`] = d.position;
        if (d.employmentStatus && linkedUser.employmentStatus !== d.employmentStatus) updates[`users/${linkedUid}/employmentStatus`] = d.employmentStatus;
      }
      const libPayload = AppConfig.buildLibraryMemberPayload('GTK', { ...(linkedUser || {}), ...d, userId: linkedUid }, linkedUid || empId);
      const curLib = libMembers[libPayload.code];
      if (libPayload.code && (!curLib || curLib.name !== libPayload.name || curLib.note !== libPayload.note)) {
        issues.missingGtkLib++;
        Object.entries(libPayload).forEach(([k, v]) => {
          updates[`library/members/${libPayload.code}/${k}`] = v;
        });
      }
    });
    Object.entries(users || {}).forEach(([uid, u]) => {
      if (!u || !AppConfig.isGTK(u) || dirByUserId[uid]) return;
      const empId = AppConfig.getGtkEmpId(uid);
      if (!dir[empId]) {
        issues.unlinkedDirectoryGtk++;
        const newEmp = {
          id: empId,
          name: u.name || uid,
          nik: u.nik || '',
          nbm: u.nbm || '',
          nuptk: u.nuptk || '',
          position: u.position || u.jabatan || AppConfig.PRIMARY_ROLES[u.role] || 'GTK',
          employmentStatus: u.employmentStatus || 'GTY',
          phone: u.phone || '',
          email: u.email || AppConfig.getDefaultEmailFromUid(uid),
          gender: u.gender || '',
          userId: uid,
          status: u.isActive === false ? 'Nonaktif' : 'Aktif',
          updatedAt: new Date().toISOString()
        };
        updates[`personnel/directory/${empId}`] = newEmp;
        updates[`public/gtk/${empId}`] = AppConfig.buildGtkPublicRecord(empId, newEmp, { id: uid, ...u });
      }
    });
    Object.entries(users || {}).forEach(([uid, u]) => {
      if (!u || !AppConfig.isGTK(u)) return;
      const curRaw = AppConfig.normalizeAssignments(u.assignments || []);
      const effective = AppConfig.getUserEffectiveAssignments({ id: uid, ...u }, { classesMap: classes, ekskulsMap: ekskuls });
      if (JSON.stringify(curRaw) !== JSON.stringify(effective)) {
        issues.assignmentSyncFixes++;
        updates[`users/${uid}/assignments`] = effective.length ? effective : null;
        const flags = this._buildUnitFlags(effective);
        updates[`users/${uid}/unitFlags`] = Object.keys(flags).length ? flags : null;
      }
    });
    if (maxNis !== (parseInt(lastNisSnap, 10) || 0)) {
      issues.staleLastNis = true;
      updates['settings/lastNis'] = maxNis;
    }
    const updateCount = Object.keys(updates).length;
    if (!dryRun && updateCount > 0) {
      await this._chunkedUpdate(updates);
      await db.ref('it_admin/sync_logs').push({
        date: AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10),
        type: 'Sinkronisasi SSOT Lintas Node',
        records: updateCount,
        status: 'Berhasil',
        notes: `Audit & perbaikan relasi lintas-modul oleh ${actorName || 'Tim IT'}.`,
        createdAt: firebase.database.ServerValue.TIMESTAMP
      }).catch(() => {});
    }
    return {
      updateCount,
      issues,
      totals: {
        students: Object.keys(students || {}).length,
        classes: Object.keys(classes || {}).length,
        users: Object.keys(users || {}).length,
        directory: Object.keys(dir || {}).length,
        libraryMembers: Object.keys(libMembers || {}).length,
        publicGtk: Object.keys(publicGtk || {}).length,
        lastNis: maxNis
      }
    };
  },
  async importMasterBatch(kind = 'students', rows = [], { dryRun = true, createAuth = false, actorName = '' } = {}) {
    if (!isDBReady()) return null;
    const findVal = (row, ...keys) => {
      for (const k of keys) {
        const target = String(k).trim().toLowerCase();
        const foundKey = Object.keys(row || {}).find((rk) => rk.trim().toLowerCase() === target);
        if (foundKey && row[foundKey] !== undefined && String(row[foundKey]).trim() !== '') {
          return String(row[foundKey]).trim();
        }
      }
      return '';
    };
    const [students, users, classes, dir] = await Promise.all([
      this._readCollection('students', {}),
      this.getAllUsers(),
      this.getClasses(),
      this.getPersonnelDirectory()
    ]);
    const updates = {};
    const previewRows = [];
    const summary = { inserted: 0, updated: 0, unchanged: 0, skipped: 0, authCreated: 0 };
    if (kind === 'students') {
      const classByName = {};
      Object.entries(classes || {}).forEach(([cid, c]) => {
        if (c?.name) classByName[c.name.trim().toLowerCase()] = cid;
        classByName[cid.toLowerCase()] = cid;
      });
      const studentByNisn = {};
      Object.entries(students || {}).forEach(([sid, s]) => {
        if (s?.nisn) studentByNisn[String(s.nisn).trim()] = sid;
      });
      const spmbRegs = await this.getPPDBRegistrations().catch(() => ({}));
      let maxNis = Math.max(this._computeActualMaxNis(students, spmbRegs), 996);
      for (const row of rows) {
        const name = findVal(row, 'NAMA', 'Nama Lengkap', 'Nama Siswa', 'name');
        const rawNis = findVal(row, 'NO INDUK', 'NIS', 'nis');
        const nisn = findVal(row, 'NISN', 'nisn');
        const rawClass = findVal(row, 'KELAS/ROMBEL', 'KELAS', 'Kelas', 'classId');
        const rawGender = findVal(row, 'JENIS KELAMIN', 'L/P', 'JK', 'gender').toUpperCase();
        const rawBirthDate = findVal(row, 'TANGGAL LAHIR', 'Tanggal Lahir', 'birthDate');
        if (!name || name.toLowerCase() === 'nama') {
          summary.skipped++;
          continue;
        }
        const cleanNis = AppConfig.normalizeNis(rawNis);
        if (!cleanNis) {
          summary.skipped++;
          previewRows.push({ key: nisn || name, name, action: 'SKIP', detail: 'NIS kosong' });
          continue;
        }
        const matchedByNisn = nisn ? studentByNisn[nisn] : '';
        const sid = matchedByNisn || AppConfig.getStudentUid(cleanNis);
        const existing = students[sid] || null;
        const resolvedClassId = classByName[rawClass.toLowerCase()] || (rawClass ? ('CLASS_' + rawClass.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').toUpperCase()) : (existing?.classId || ''));
        const gender = rawGender.startsWith('P') ? 'P' : (rawGender.startsWith('L') ? 'L' : (existing?.gender || 'L'));
        const n = parseInt(cleanNis, 10);
        if (!isNaN(n) && n > maxNis) maxNis = n;
        if (!existing) {
          summary.inserted++;
          previewRows.push({ key: sid, name, action: 'BARU', detail: `${cleanNis} · ${rawClass || resolvedClassId}` });
          let parentUid = sid;
          if (!dryRun && createAuth) {
            try {
              const studentPwd = AppConfig.getStudentDefaultPassword(rawBirthDate);
              if (studentPwd) {
                const authRes = await this._createSecondaryAuthAccount(AppConfig.getStudentEmail(cleanNis), studentPwd, name, sid);
                if (authRes.uid) {
                  parentUid = authRes.uid;
                  summary.authCreated++;
                }
              }
            } catch (_) {}
          }
          Object.assign(updates, this._buildStudentMultiPathUpdates(sid, {
            name,
            nis: cleanNis,
            nisn: nisn || '',
            birthDate: rawBirthDate || '',
            gender,
            classId: resolvedClassId,
            parentId: parentUid,
            status: 'Aktif',
            isActive: true
          }, null, classes));
          if (resolvedClassId && !classes[resolvedClassId] && rawClass) {
            updates[`classes/${resolvedClassId}/name`] = rawClass;
            updates[`classes/${resolvedClassId}/students/${sid}`] = true;
          }
        } else {
          const changedFields = [];
          if (name && existing.name !== name) changedFields.push('nama');
          if (nisn && existing.nisn !== nisn) changedFields.push('nisn');
          if (resolvedClassId && existing.classId !== resolvedClassId) changedFields.push('kelas');
          if (gender && existing.gender !== gender) changedFields.push('L/P');
          if (!changedFields.length) {
            summary.unchanged++;
          } else {
            summary.updated++;
            previewRows.push({ key: sid, name, action: 'UPDATE', detail: changedFields.join(', ') });
            Object.assign(updates, this._buildStudentMultiPathUpdates(sid, {
              name,
              nis: cleanNis,
              nisn: nisn || existing.nisn || '',
              gender,
              classId: resolvedClassId || existing.classId
            }, existing, classes));
          }
        }
      }
      updates['settings/lastNis'] = maxNis;
    } else if (kind === 'gtk') {
      const userByClean = {};
      Object.entries(users || {}).forEach(([uid, u]) => {
        if (u && u.role !== 'ortu' && u.name) userByClean[AppConfig.cleanPersonName(u.name)] = { id: uid, ...u };
      });
      const dirByClean = {};
      Object.entries(dir || {}).forEach(([empId, d]) => {
        if (d?.name) dirByClean[AppConfig.cleanPersonName(d.name)] = { id: empId, ...d };
      });
      for (const row of rows) {
        const name = findVal(row, 'Nama', 'Nama Lengkap', 'name');
        if (!name || name.toLowerCase() === 'nama') {
          summary.skipped++;
          continue;
        }
        const jabatan = findVal(row, 'Jabatan', 'Posisi / Tugas Mengajar', 'position', 'Jenis PTK') || 'Guru';
        const genderRaw = findVal(row, 'Jenis Kelamin', 'JK', 'L/P', 'gender').toUpperCase();
        const gender = genderRaw.startsWith('P') ? 'P' : (genderRaw.startsWith('L') ? 'L' : '');
        const nik = findVal(row, 'NIK', 'nik');
        const nbm = findVal(row, 'NBM', 'NIP', 'nbm');
        const nuptk = findVal(row, 'NUPTK', 'nuptk');
        const phone = findVal(row, 'HP', 'Telepon', 'No. HP / WA', 'phone');
        const email = findVal(row, 'Email', 'email');
        const empStatus = findVal(row, 'Status Kepegawaian', 'employmentStatus') || 'GTY';
        const rawAssign = findVal(row, 'Tugas Tambahan', 'assignments');
        const cleanName = AppConfig.cleanPersonName(name);
        const existingUser = userByClean[cleanName] || null;
        const existingEmp = dirByClean[cleanName] || null;
        const uid = existingUser?.id || AppConfig.getGtkUid(name);
        const empId = existingEmp?.id || AppConfig.getGtkEmpId(uid);
        let role = existingUser?.role || 'guru';
        if (!existingUser) {
          if (jabatan === 'Tenaga Kependidikan') role = 'tendik';
          else if (jabatan === 'Kepala Sekolah') role = 'kepsek';
          else if (jabatan === 'Guru Ekstrakurikuler') role = 'guruEkskul';
          else if (jabatan === 'Guru UMMI') role = 'guruUmmi';
        }
        const assignList = rawAssign && rawAssign !== '-' ? AppConfig.normalizeAssignments(rawAssign.split(',').map((s) => s.trim()).filter(Boolean)) : (existingUser?.assignments || []);
        if (!existingUser && !existingEmp) {
          summary.inserted++;
          previewRows.push({ key: uid, name, action: 'BARU', detail: `${jabatan}` });
        } else {
          const diffs = [];
          if (name && (existingEmp?.name !== name || existingUser?.name !== name)) diffs.push('nama');
          if (jabatan && existingEmp?.position !== jabatan) diffs.push('jabatan');
          if (nbm && existingEmp?.nbm !== nbm) diffs.push('nbm');
          if (nuptk && existingEmp?.nuptk !== nuptk) diffs.push('nuptk');
          if (nik && existingEmp?.nik !== nik) diffs.push('nik');
          if (phone && existingEmp?.phone !== phone) diffs.push('hp');
          if (!diffs.length) {
            summary.unchanged++;
            continue;
          }
          summary.updated++;
          previewRows.push({ key: uid, name, action: 'UPDATE', detail: diffs.join(', ') });
        }
        let resolvedUid = uid;
        if (!dryRun && createAuth && !existingUser) {
          try {
            const authRes = await this._createSecondaryAuthAccount(email || AppConfig.getDefaultEmailFromUid(uid), 'Password123!', name, uid);
            if (authRes.uid) {
              resolvedUid = authRes.uid;
              summary.authCreated++;
            }
          } catch (_) {}
        }
        const userPayload = this._sanitizeUserPayload({
          ...(existingUser || {}),
          name,
          email: email || existingUser?.email || AppConfig.getDefaultEmailFromUid(resolvedUid),
          role,
          jabatan,
          position: jabatan,
          gender: gender || existingUser?.gender || '',
          nik: nik || existingUser?.nik || '',
          nbm: nbm || existingUser?.nbm || '',
          nuptk: nuptk || existingUser?.nuptk || '',
          phone: phone || existingUser?.phone || '',
          employmentStatus: empStatus,
          assignments: assignList,
          isActive: true
        });
        if (!existingUser) userPayload.createdAt = firebase.database.ServerValue.TIMESTAMP;
        updates[`users/${resolvedUid}`] = userPayload;
        const empPayload = {
          ...(existingEmp || {}),
          id: empId,
          name,
          nik: nik || existingEmp?.nik || '',
          nbm: nbm || existingEmp?.nbm || '',
          nuptk: nuptk || existingEmp?.nuptk || '',
          position: jabatan,
          employmentStatus: empStatus,
          phone: phone || existingEmp?.phone || '',
          email: email || existingEmp?.email || userPayload.email,
          gender: gender || existingEmp?.gender || '',
          userId: resolvedUid,
          status: existingEmp?.status || 'Aktif',
          updatedAt: new Date().toISOString()
        };
        if (AppConfig.validateNumericRecord) AppConfig.validateNumericRecord(empPayload);
    updates[`personnel/directory/${empId}`] = empPayload;
        updates[`public/gtk/${empId}`] = AppConfig.buildGtkPublicRecord(empId, empPayload, { ...userPayload, id: resolvedUid });
        const libPayload = AppConfig.buildLibraryMemberPayload('GTK', { ...userPayload, ...empPayload }, resolvedUid);
        if (libPayload.code) {
          Object.entries(libPayload).forEach(([k, v]) => {
            updates[`library/members/${libPayload.code}/${k}`] = v;
          });
        }
      }
    }
    if (!dryRun && Object.keys(updates).length) {
      await this._chunkedUpdate(updates);
      await db.ref('it_admin/sync_logs').push({
        date: AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10),
        type: kind === 'students' ? 'Siswa & Rombel' : 'Pegawai & PTK',
        records: summary.inserted + summary.updated,
        status: 'Berhasil',
        notes: `Impor Upsert (${summary.inserted} baru, ${summary.updated} update, ${summary.unchanged} sama) oleh ${actorName || 'Tim IT'}.`,
        createdAt: firebase.database.ServerValue.TIMESTAMP
      }).catch(() => {});
    }
    return { summary, previewRows, updateCount: Object.keys(updates).length };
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
  async savePersonnelMember(data, id = null) {
    return this.saveGtkProfile(id, data);
  },
  async syncGtkDirectoryToLinkedNodes(empId, empData = {}, userRecord = null) {
    if (!isDBReady() || !empId) return;
    const updates = {};
    const linkedUid = empData.userId || userRecord?.id || '';
    if (linkedUid) {
      if (empData.name) updates[`users/${linkedUid}/name`] = empData.name;
      if (empData.gender !== undefined) updates[`users/${linkedUid}/gender`] = empData.gender;
      if (empData.nbm !== undefined) updates[`users/${linkedUid}/nbm`] = empData.nbm;
      if (empData.nuptk !== undefined) updates[`users/${linkedUid}/nuptk`] = empData.nuptk;
      if (empData.nik !== undefined) updates[`users/${linkedUid}/nik`] = empData.nik;
      if (empData.phone !== undefined) updates[`users/${linkedUid}/phone`] = empData.phone;
      if (empData.position !== undefined) updates[`users/${linkedUid}/position`] = empData.position;
      if (empData.employmentStatus !== undefined) updates[`users/${linkedUid}/employmentStatus`] = empData.employmentStatus;
      if (empData.status !== undefined) updates[`users/${linkedUid}/isActive`] = empData.status !== 'Nonaktif';
    }
    if (empData.status === 'Nonaktif') {
      updates[`public/gtk/${empId}`] = null;
    } else {
      const publicRec = AppConfig.buildGtkPublicRecord(empId, empData, userRecord);
      updates[`public/gtk/${empId}`] = publicRec;
    }
    const libPayload = AppConfig.buildLibraryMemberPayload('GTK', { ...(userRecord || {}), ...empData }, linkedUid || empId);
    if (libPayload.code) {
      Object.entries(libPayload).forEach(([k, v]) => {
        updates[`library/members/${libPayload.code}/${k}`] = v;
      });
    }
    if (Object.keys(updates).length) {
      await db.ref().update(updates);
    }
  },
  async saveGtkProfile(idOrUid, data = {}, options = {}) {
    if (!isDBReady()) return null;
    const [users, dir] = await Promise.all([
      this.getAllUsers().catch(() => ({})),
      this.getPersonnelDirectory().catch(() => ({}))
    ]);
    const cleanTargetName = AppConfig.cleanPersonName(data.name || '');
    let uid = data.userId || (idOrUid && users[idOrUid] ? idOrUid : '');
    let empId = idOrUid && dir[idOrUid] ? idOrUid : '';
    if (!empId && uid) {
      const matchedDir = Object.entries(dir || {}).find(([, d]) => d && (d.userId === uid || (cleanTargetName && AppConfig.cleanPersonName(d.name) === cleanTargetName)));
      if (matchedDir) empId = matchedDir[0];
    }
    if (!uid && empId && dir[empId]?.userId) {
      uid = dir[empId].userId;
    }
    if (!uid && cleanTargetName) {
      const matchedUser = Object.entries(users || {}).find(([, u]) => u && u.role !== 'ortu' && AppConfig.cleanPersonName(u.name) === cleanTargetName);
      if (matchedUser) uid = matchedUser[0];
    }
    if (!uid && options.createAuth && (data.name || data.password)) {
      const desiredGtkUid = AppConfig.getGtkUid(data.name || 'gtk');
      const authEmail = AppConfig.getDefaultEmailFromUid(desiredGtkUid);
      const pwd = data.password || 'Password123!';
      try {
        const authRes = await this._createSecondaryAuthAccount(authEmail, pwd, data.name || '', desiredGtkUid);
        uid = authRes.uid || desiredGtkUid;
      } catch (err) {
        uid = desiredGtkUid;
      }
      if (!data.email) data.email = authEmail;
      if (!data.role) {
        const posLower = String(data.position || '').toLowerCase();
        if (posLower.includes('kepala sekolah')) data.role = AppConfig.ROLES.KEPSEK;
        else if (posLower.includes('tenaga kependidikan') || posLower.includes('tendik') || posLower.includes('kantor')) data.role = AppConfig.ROLES.TENDIK;
        else if (posLower.includes('ummi')) data.role = AppConfig.ROLES.GURU_UMMI;
        else if (posLower.includes('ekstra')) data.role = AppConfig.ROLES.GURU_EKSKUL;
        else data.role = AppConfig.ROLES.GURU;
      }
    }
    if (!empId) {
      empId = uid ? AppConfig.getGtkEmpId(uid) : (idOrUid || AppConfig.getGtkEmpId(data.name || ('EMP_' + Date.now())));
    }
    const existingEmp = dir[empId] || {};
    const existingUser = uid ? (users[uid] || {}) : {};
    const updates = {};
    const sameAsKtp = data.addressSameAsKtp !== undefined ? Boolean(data.addressSameAsKtp) : Boolean(existingEmp.addressSameAsKtp);
    const ktpDetail = AppConfig.normalizeAddressDetail ? AppConfig.normalizeAddressDetail(data.ktpAddressDetail !== undefined ? data.ktpAddressDetail : (existingEmp.ktpAddressDetail || {})) : (data.ktpAddressDetail || existingEmp.ktpAddressDetail || {});
    const rawKtpAddress = data.ktpAddress !== undefined ? data.ktpAddress : (existingEmp.ktpAddress || '');
    const normalizedKtpAddress = rawKtpAddress
      ? (AppConfig.normalizeGtkAddress ? AppConfig.normalizeGtkAddress(rawKtpAddress) : rawKtpAddress)
      : (AppConfig.composeIndonesianAddress ? AppConfig.composeIndonesianAddress(ktpDetail) : '');
    const rawDomDetail = sameAsKtp ? ktpDetail : (data.addressDetail !== undefined ? data.addressDetail : (existingEmp.addressDetail || {}));
    const domDetail = AppConfig.normalizeAddressDetail ? AppConfig.normalizeAddressDetail(rawDomDetail) : rawDomDetail;
    const rawDomAddress = sameAsKtp ? normalizedKtpAddress : (data.address !== undefined ? data.address : (existingEmp.address || ''));
    const normalizedDomAddress = rawDomAddress
      ? (AppConfig.normalizeGtkAddress ? AppConfig.normalizeGtkAddress(rawDomAddress) : rawDomAddress)
      : (AppConfig.composeIndonesianAddress ? AppConfig.composeIndonesianAddress(domDetail) : '');
    const empPayload = {
      ...existingEmp,
      id: empId,
      name: AppConfig.formatPersonTitleCase ? AppConfig.formatPersonTitleCase(data.name || existingEmp.name || existingUser.name || '') : (data.name || existingEmp.name || existingUser.name || ''),
      nik: data.nik !== undefined ? data.nik : (existingEmp.nik || ''),
      nbm: data.nbm !== undefined ? data.nbm : (existingEmp.nbm || ''),
      nuptk: data.nuptk !== undefined ? data.nuptk : (existingEmp.nuptk || ''),
      structuralPresetId: data.structuralPresetId !== undefined ? String(data.structuralPresetId).trim() : (existingEmp.structuralPresetId || ''),
      structuralAmanah: data.structuralAmanah !== undefined ? data.structuralAmanah : (existingEmp.structuralAmanah || ''),
      position: data.position || existingEmp.position || existingUser.jabatan || 'Guru',
      employmentStatus: data.employmentStatus || existingEmp.employmentStatus || 'GTY',
      gradePresetId: data.gradePresetId !== undefined ? String(data.gradePresetId).trim() : (existingEmp.gradePresetId || ''),
      golongan: data.golongan !== undefined ? data.golongan : (existingEmp.golongan || ''),
      maxTeachingLoad: data.maxTeachingLoad !== undefined ? Math.max(0, Number(data.maxTeachingLoad || 0)) : Number(existingEmp.maxTeachingLoad || 0),
      actualTeachingLoad: data.actualTeachingLoad !== undefined ? Math.max(0, Number(data.actualTeachingLoad || 0)) : Number(existingEmp.actualTeachingLoad || 0),
      maritalStatus: data.maritalStatus !== undefined ? String(data.maritalStatus).trim() : (existingEmp.maritalStatus || ''),
      childrenCount: data.childrenCount !== undefined ? Math.max(0, Number(data.childrenCount || 0)) : Number(existingEmp.childrenCount || 0),
      birthPlace: AppConfig.normalizePlaceName ? AppConfig.normalizePlaceName(data.birthPlace !== undefined ? data.birthPlace : (existingEmp.birthPlace || '')) : (data.birthPlace !== undefined ? data.birthPlace : (existingEmp.birthPlace || '')),
      birthDate: data.birthDate !== undefined ? data.birthDate : (existingEmp.birthDate || ''),
      phone: data.phone !== undefined ? data.phone : (existingEmp.phone || ''),
      email: data.email !== undefined ? data.email : (existingEmp.email || existingUser.email || ''),
      education: AppConfig.normalizeGtkEducation ? AppConfig.normalizeGtkEducation(data.education !== undefined ? data.education : (existingEmp.education || '')) : (data.education !== undefined ? data.education : (existingEmp.education || '')),
      graduationYear: AppConfig.normalizeGraduationYear ? AppConfig.normalizeGraduationYear(data.graduationYear !== undefined ? data.graduationYear : (existingEmp.graduationYear || '')) : (data.graduationYear !== undefined ? data.graduationYear : (existingEmp.graduationYear || '')),
      joinDate: data.joinDate !== undefined ? data.joinDate : (existingEmp.joinDate || ''),
      ktpAddress: normalizedKtpAddress,
      ktpAddressDetail: ktpDetail,
      addressSameAsKtp: sameAsKtp,
      address: normalizedDomAddress,
      addressDetail: domDetail,
      gender: data.gender !== undefined ? data.gender : (existingEmp.gender || existingUser.gender || ''),
      publicPhotoURL: data.publicPhotoURL !== undefined ? data.publicPhotoURL : (existingEmp.publicPhotoURL || ''),
      ktpUrl: data.ktpUrl !== undefined ? data.ktpUrl : (existingEmp.ktpUrl || ''),
      userId: uid || existingEmp.userId || '',
      status: data.status || existingEmp.status || 'Aktif',
      updatedAt: new Date().toISOString()
    };
    if (AppConfig.validateNumericRecord) AppConfig.validateNumericRecord(empPayload);
    updates[`personnel/directory/${empId}`] = empPayload;
    if (uid) {
      const nextAssignments = Array.isArray(data.assignments) ? data.assignments : (existingUser.assignments || []);
      const userPayload = this._sanitizeUserPayload({
        ...existingUser,
        name: empPayload.name,
        email: empPayload.email || existingUser.email || AppConfig.getDefaultEmailFromUid(uid),
        role: data.role || existingUser.role || 'guru',
        jabatan: empPayload.position,
        gender: empPayload.gender || existingUser.gender || '',
        nbm: empPayload.nbm,
        nuptk: empPayload.nuptk,
        nik: empPayload.nik,
        phone: empPayload.phone,
        position: empPayload.position,
        employmentStatus: empPayload.employmentStatus,
        assignments: nextAssignments,
        isActive: empPayload.status !== 'Nonaktif'
      });
      if (!existingUser.createdAt) userPayload.createdAt = firebase.database.ServerValue.TIMESTAMP;
      updates[`users/${uid}`] = userPayload;
    }
    if (empPayload.status === 'Nonaktif') {
      updates[`public/gtk/${empId}`] = null;
    } else {
      updates[`public/gtk/${empId}`] = AppConfig.buildGtkPublicRecord(empId, empPayload, { ...existingUser, id: uid });
    }
    const libPayload = AppConfig.buildLibraryMemberPayload('GTK', { ...existingUser, ...empPayload }, uid || empId);
    if (libPayload.code) {
      Object.entries(libPayload).forEach(([k, v]) => {
        updates[`library/members/${libPayload.code}/${k}`] = v;
      });
    }
    await db.ref().update(updates);
    return { uid, empId };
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
  async getAlumni() {
    return this._readCollection('student_affairs/alumni', {});
  },
  async saveAlumni(id, data = {}) {
    if (!isDBReady()) return null;
    const timestamp = new Date().toISOString();
    const cleanNis = AppConfig.normalizeNis(data.nis || '');
    let recordId = String(id || '').trim();
    if (!recordId) {
      recordId = cleanNis ? AppConfig.getStudentUid(cleanNis) : db.ref('student_affairs/alumni').push().key;
    }
    const [existingAlumniSnap, existingStuSnap] = await Promise.all([
      db.ref(`student_affairs/alumni/${recordId}`).once('value'),
      db.ref(`students/${recordId}`).once('value')
    ]);
    const existingAlumni = existingAlumniSnap.val() || {};
    const existingStu = existingStuSnap.val() || null;
    const batchInfo = AppConfig.resolveAlumniBatchYear(data.graduationYear || existingAlumni.graduationYear || '', data.graduationBatch || existingAlumni.graduationBatch || 0);
    const statusVal = String(data.status || existingAlumni.status || 'Lulus').trim();
    const isGraduated = statusVal === 'Lulus';
    const genderRaw = String(data.gender || existingAlumni.gender || 'Laki-laki').trim();
    const genderFull = (genderRaw === 'P' || genderRaw.toLowerCase().startsWith('perempuan')) ? 'Perempuan' : 'Laki-laki';
    const formattedName = (data.name && AppConfig.formatPersonTitleCase) ? AppConfig.formatPersonTitleCase(data.name) : (data.name || existingAlumni.name || '');
    const record = {
      ...existingAlumni,
      ...data,
      id: recordId,
      studentId: existingAlumni.studentId || recordId,
      nis: cleanNis || existingAlumni.nis || '',
      nisn: String(data.nisn !== undefined ? data.nisn : (existingAlumni.nisn || '')).trim(),
      name: formattedName,
      gender: genderFull,
      graduationBatch: batchInfo.batch || 0,
      graduationYear: batchInfo.academicYear || String(data.graduationYear || existingAlumni.graduationYear || '').trim(),
      status: statusVal,
      isGraduated,
      destinationSchool: String(data.destinationSchool !== undefined ? data.destinationSchool : (existingAlumni.destinationSchool || '')).trim(),
      schoolType: String(data.schoolType !== undefined ? data.schoolType : (existingAlumni.schoolType || '')).trim(),
      entryTrack: String(data.entryTrack !== undefined ? data.entryTrack : (existingAlumni.entryTrack || '')).trim(),
      phone: String(data.phone !== undefined ? data.phone : (existingAlumni.phone || '')).trim(),
      email: String(data.email !== undefined ? data.email : (existingAlumni.email || '')).trim(),
      currentActivity: String(data.currentActivity !== undefined ? data.currentActivity : (existingAlumni.currentActivity || '')).trim(),
      achievements: String(data.achievements !== undefined ? data.achievements : (existingAlumni.achievements || '')).trim(),
      note: String(data.note !== undefined ? data.note : (existingAlumni.note || '')).trim(),
      updatedAt: timestamp
    };
    delete record.lastClassName;
    const updates = {};
    updates[`student_affairs/alumni/${recordId}`] = record;
    updates[`public/alumni/${recordId}`] = isGraduated ? AppConfig.buildPublicAlumniPayload(recordId, record) : null;
    if (isGraduated || statusVal === 'Mutasi') {
      const canSyncStudentNode = !existingStu || !AppConfig.isActiveStudent(existingStu) || existingStu.nisn === record.nisn;
      if (canSyncStudentNode) {
        updates[`students/${recordId}/id`] = recordId;
        updates[`students/${recordId}/nis`] = record.nis;
        if (record.nisn) updates[`students/${recordId}/nisn`] = record.nisn;
        updates[`students/${recordId}/name`] = record.name;
        updates[`students/${recordId}/gender`] = genderFull === 'Perempuan' ? 'P' : 'L';
        updates[`students/${recordId}/classId`] = existingStu?.classId && AppConfig.isActiveStudent(existingStu) && !isGraduated ? existingStu.classId : 'ALUMNI';
        updates[`students/${recordId}/status`] = statusVal;
        updates[`students/${recordId}/isActive`] = false;
        updates[`students/${recordId}/graduationYear`] = record.graduationYear;
        updates[`students/${recordId}/graduationBatch`] = record.graduationBatch;
        updates[`students/${recordId}/lastClassName`] = null;
        updates[`students/${recordId}/updatedAt`] = timestamp;
      }
    }
    await db.ref().update(updates);
    return recordId;
  },
  async deleteAlumni(id) {
    if (!isDBReady() || !id) return;
    const updates = {};
    updates[`student_affairs/alumni/${id}`] = null;
    updates[`public/alumni/${id}`] = null;
    await db.ref().update(updates);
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
      await this.syncStudentAchievement(normalized.studentId, key, { ...normalized, id: key });
    }
    return key;
  },
  async syncStudentAchievement(studentId, recordId, syncData = null) {
    if (!isDBReady() || !studentId || !recordId) return;
    const stu = await this.getStudent(studentId).catch(() => null);
    const parentUid = stu?.parentId || studentId;
    const updates = {};
    updates[`students/${studentId}/achievements/${recordId}`] = syncData;
    updates[`users/${parentUid}/achievements/${recordId}`] = syncData;
    if (parentUid !== studentId) {
      updates[`users/${studentId}/achievements/${recordId}`] = syncData;
    }
    await db.ref().update(updates).catch(() => {});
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
    const key = AppConfig.getPeriodPathKey ? AppConfig.getPeriodPathKey(year, sem) : `${String(year || '').replace(/\//g, '-')}_${sem}`;
    return `${type}/${key}`;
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
  async invalidateClassRankings(year, sem, classId) {
    if (!isDBReady() || !year || !sem || !classId) return;
    const pathKey = `${AppConfig.getPeriodPathKey ? AppConfig.getPeriodPathKey(year, sem) : `${String(year).replace(/\//g, '-')}_${sem}`}/${classId}`;
    await db.ref(`class_rankings/${pathKey}`).remove().catch(() => {});
  },
  async getClassRankings(year, sem, classId, options = {}) {
    if (!year || !sem || !classId) return {};
    const periodKey = AppConfig.getPeriodPathKey ? AppConfig.getPeriodPathKey(year, sem) : `${String(year).replace(/\//g, '-')}_${sem}`;
    const pathKey = `${periodKey}/${classId}`;
    try {
      const [students, allGrades, allSubjects, classObj] = await Promise.all([
        this.getStudentsByClass(classId),
        this.getAllAcademicGrades(year, sem),
        this.getSubjects(),
        this._read(`classes/${classId}`, {})
      ]);
      const activeSubjects = options.activeSubjectIds
        ? null
        : (AppConfig.resolveRaporSubjects ? AppConfig.resolveRaporSubjects(allSubjects, classObj || {}, allGrades) : []);
      const activeSubjectIds = options.activeSubjectIds || (activeSubjects || []).map((s) => s.id);
      const rankings = window.AppConfig?.calculateClassRankings
        ? window.AppConfig.calculateClassRankings(students, allGrades, { activeSubjectIds })
        : {};
      if (rankings && Object.keys(rankings).length && isDBReady()) {
        const role = typeof Auth !== 'undefined' ? (Auth.currentRole || Auth.userData?.role) : '';
        if (role && role !== 'ortu' && role !== 'komite') {
          db.ref(`class_rankings/${pathKey}`).set(rankings).catch(() => {});
        }
      }
      return rankings;
    } catch (_) {
      try {
        return await this._readCollection(`class_rankings/${pathKey}`, {});
      } catch (_err) {
        return {};
      }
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
  async getStudentLearningHistory(studentId, options = {}) {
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
        const isCurrent = !options.skipCurrentEmpty && (year === currYear && sem === currSem);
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
    const primary = await this._read(`${this._raporPath('subject_chapters', year, sem)}/${classId}/${subjectId}`, null);
    if (primary !== null) return primary;
    const legacy = await this._read(`subject_chapters/${year}/${sem}/${classId}/${subjectId}`, []);
    return Array.isArray(legacy) ? legacy : [];
  },
  async saveSubjectChapters(year, sem, classId, subjectId, chapters) {
    if (!isDBReady()) return;
    await db.ref(`${this._raporPath('subject_chapters', year, sem)}/${classId}/${subjectId}`).set(chapters);
  },
  async getRaporFinalization(year, sem, classId) {
    const primary = await this._read(`${this._raporPath('rapor_finalization', year, sem)}/${classId}`, null);
    if (primary) return primary;
    return this._read(`rapor_finalization/${year}/${sem}/${classId}`, null);
  },
  async getRaporFinalizationsByPeriod(year, sem) {
    const primary = await this._readCollection(this._raporPath('rapor_finalization', year, sem), {});
    if (primary && Object.keys(primary).length) return primary;
    return this._readCollection(`rapor_finalization/${year}/${sem}`, {});
  },
  async saveRaporFinalization(year, sem, classId, data = {}) {
    if (!isDBReady()) return;
    const [settings, users, dir] = await Promise.all([
      this.getSettings().catch(() => ({})),
      this.getAllUsers().catch(() => ({})),
      this.getPersonnelDirectory().catch(() => ({}))
    ]);
    const kepsek = AppConfig.getHeadmasterProfile ? AppConfig.getHeadmasterProfile(settings, users, dir) : { name: AppConfig.SCHOOL_PROFILE.headmaster, nbm: AppConfig.SCHOOL_PROFILE.headmasterNbm };
    const waliUser = data.finalizedBy ? (users[data.finalizedBy] || null) : null;
    const waliEmp = data.finalizedBy ? Object.values(dir || {}).find((e) => e && e.userId === data.finalizedBy) : null;
    const waliNbm = AppConfig.resolveEmployeeNbm ? AppConfig.resolveEmployeeNbm(waliUser, waliEmp) : (waliEmp?.nbm || waliUser?.nbm || '-');
    await db.ref(`${this._raporPath('rapor_finalization', year, sem)}/${classId}`).set({
      ...data,
      academicYear: String(year || settings.currentAcademicYear || ''),
      semester: AppConfig.normalizeSemesterCode ? AppConfig.normalizeSemesterCode(sem) : String(sem || '1'),
      reportDate: data.reportDate || settings.reportDate || '',
      kepsekName: data.kepsekName || kepsek.name,
      kepsekNbm: data.kepsekNbm || kepsek.nbm,
      waliKelasName: data.waliKelasName || AppConfig.formatUserName?.(waliUser) || waliEmp?.name || '',
      waliKelasNbm: data.waliKelasNbm || waliNbm || '-',
      finalizedAt: firebase.database.ServerValue.TIMESTAMP
    });
  },
  async saveAcademicGrade(year, sem, studentId, subjectId, data = {}, options = {}) {
    if (!isDBReady() || !year || !sem || !studentId || !subjectId) return;
    const ref = db.ref(`${this._raporPath('academic_grades', year, sem)}/${studentId}/${subjectId}`);
    if (options.clear) {
      await ref.remove();
    } else if (options.merge) {
      await ref.update({
        ...data,
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      });
    } else {
      await ref.set({
        ...data,
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      });
    }
    const targetClassId = options.classId || (await this._read(`students/${studentId}/classId`, ''));
    if (targetClassId) await this.invalidateClassRankings(year, sem, targetClassId);
  },
  async recalculateStudentAttendanceFromDaily(classId, year, sem) {
    if (!isDBReady() || !classId) return {};
    const range = AppConfig.getSemesterDateRange ? AppConfig.getSemesterDateRange(year, sem) : AppConfig.getAcademicYearDateRange(year);
    const snap = await db.ref('student_attendance_daily').orderByKey().startAt(range.startDateStr).endAt(range.endDateStr).once('value');
    const dailyMap = snap.val() || {};
    const totals = {};
    Object.values(dailyMap).forEach((dateBucket) => {
      const classLog = dateBucket && dateBucket[classId];
      if (!classLog || typeof classLog !== 'object') return;
      Object.entries(classLog).forEach(([sid, rec]) => {
        if (!rec) return;
        const rawStatus = typeof rec === 'string' ? rec : (typeof rec === 'object' ? rec.status : '');
        const st = String(rawStatus || '').trim().toUpperCase();
        if (!st) return;
        if (!totals[sid]) totals[sid] = { sakit: 0, izin: 0, alpa: 0 };
        if (st === 'S' || st === 'SAKIT') totals[sid].sakit++;
        else if (st === 'I' || st === 'IZIN') totals[sid].izin++;
        else if (st === 'A' || st === 'ALPA' || st === 'ALPHA') totals[sid].alpa++;
      });
    });
    return totals;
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
  async getStudentBillsByStudentIds(studentIds = []) {
    if (!isDBReady()) return [];
    const ids = [...new Set((studentIds || []).filter(Boolean))];
    if (!ids.length) return [];
    const results = await Promise.all(ids.map(async (sid) => {
      try {
        const snap = await db.ref('finance/student_bills').orderByChild('studentId').equalTo(sid).once('value');
        return this.toArray(snap.val() || {});
      } catch (e) {
        return [];
      }
    }));
    return results.flat().sort((a, b) => (Number(b.createdAt || 0) - Number(a.createdAt || 0)));
  },
  async getVaIndex() {
    return this._readCollection('finance/va_index', {});
  },
  async getVaTransactions() {
    return this._readCollection('finance/va_transactions', {});
  },
  async getVaSession() {
    return this._read('finance/va_session', null);
  },
  _allocateUniqueVaNumber(usedSet, { paymentType, categoryCode, month, academicYear, dueDate, studentNis }) {
    for (let seq = 0; seq <= 99; seq++) {
      const candidate = AppConfig.generateMuamalatVaNumber({
        paymentType,
        categoryCode,
        month,
        academicYear,
        dueDate,
        studentNis,
        seq
      });
      if (!usedSet.has(candidate)) {
        usedSet.add(candidate);
        return candidate;
      }
    }
    const randSeq = Math.floor(1000 + Math.random() * 9000);
    const catDigits = String(categoryCode || '02').replace(/\D/g, '').padStart(2, '0').slice(-2);
    const payCode = paymentType === 'partial' ? '01' : '00';
    const nis4 = String(studentNis || '').replace(/\D/g, '').slice(-4).padStart(4, '0');
    const fallbackVa = `${AppConfig.VA_BIN_MUAMALAT || '7832'}${payCode}${catDigits}${randSeq}${nis4}`.slice(0, 16);
    usedSet.add(fallbackVa);
    return fallbackVa;
  },
  async saveStudentBill(data, id = null) {
    if (!isDBReady()) return null;
    const catMeta = AppConfig.getBillingCategoryMeta ? AppConfig.getBillingCategoryMeta(data.categoryCode || data.category) : { code: '02', shortLabel: 'SPP', ledgerCategory: 'SPP', defaultPaymentType: 'full' };
    const paymentType = data.paymentType === 'partial' || data.paymentType === 'full' ? data.paymentType : (catMeta.defaultPaymentType || 'full');
    const amount = Math.max(0, Math.round(Number(data.amount || 0)));
    let normStatus = 'Belum Lunas';
    const s = String(data.status || '').toLowerCase();
    if (s === 'paid' || s === 'lunas') normStatus = 'Lunas';
    else if (s.includes('beasiswa')) normStatus = 'Bebas Beasiswa';
    else if (s === 'dicicil' || Number(data.paidAmount || 0) > 0) normStatus = 'Dicicil';
    const paidAmount = normStatus === 'Lunas' ? amount : Math.max(0, Math.min(amount, Math.round(Number(data.paidAmount || 0))));
    const remainingAmount = normStatus === 'Bebas Beasiswa' ? 0 : Math.max(0, amount - paidAmount);
    const todayStr = typeof AppConfig !== 'undefined' && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10);
    const ref = id ? db.ref(`finance/student_bills/${id}`) : db.ref('finance/student_bills').push();
    const billKey = ref.key;
    let vaNumber = String(data.vaNumber || '').replace(/\D/g, '');
    if (vaNumber.length !== 16) {
      const existingIndex = await this.getVaIndex().catch(() => ({}));
      const usedSet = new Set(Object.keys(existingIndex || {}));
      vaNumber = this._allocateUniqueVaNumber(usedSet, {
        paymentType,
        categoryCode: catMeta.code,
        month: data.month || '',
        academicYear: data.academicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear,
        dueDate: data.dueDate || todayStr,
        studentNis: data.studentNis || ''
      });
    }
    const normalized = {
      academicYear: data.academicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear,
      month: data.month || '',
      studentId: data.studentId || '',
      studentIdName: data.studentIdName || '',
      studentNis: data.studentNis || '',
      category: data.category || catMeta.shortLabel,
      categoryCode: catMeta.code,
      paymentItemId: data.paymentItemId || '',
      ledgerCategory: data.ledgerCategory || catMeta.ledgerCategory || catMeta.shortLabel,
      paymentType,
      vaNumber,
      amount,
      paidAmount,
      remainingAmount,
      minPayment: Math.max(0, Math.round(Number(data.minPayment || 0))),
      dueDate: data.dueDate || data.paymentDate || todayStr,
      paymentDate: data.paymentDate || (normStatus === 'Lunas' ? todayStr : ''),
      status: normStatus,
      receipt: data.receipt || '',
      note: data.note || '',
      ledgerEntryId: data.ledgerEntryId || null,
      createdAt: data.createdAt || firebase.database.ServerValue.TIMESTAMP
    };
    const updates = {};
    updates[`finance/student_bills/${billKey}`] = normalized;
    updates[`finance/va_index/${vaNumber}`] = {
      billId: billKey,
      studentId: normalized.studentId,
      categoryCode: catMeta.code,
      paymentType,
      updatedAt: Date.now()
    };
    await db.ref().update(updates);
    return billKey;
  },
  async createStudentBillsBatch(billsList = []) {
    if (!isDBReady() || !Array.isArray(billsList) || !billsList.length) return { count: 0, ids: [], vaNumbers: [] };
    const existingIndex = await this.getVaIndex().catch(() => ({}));
    const usedSet = new Set(Object.keys(existingIndex || {}));
    const todayStr = typeof AppConfig !== 'undefined' && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10);
    const updates = {};
    const ids = [];
    const vaNumbers = [];
    billsList.forEach((data) => {
      if (!data || !data.studentId) return;
      const catMeta = AppConfig.getBillingCategoryMeta ? AppConfig.getBillingCategoryMeta(data.categoryCode || data.category) : { code: '02', shortLabel: 'SPP', ledgerCategory: 'SPP', defaultPaymentType: 'full' };
      const paymentType = data.paymentType === 'partial' || data.paymentType === 'full' ? data.paymentType : (catMeta.defaultPaymentType || 'full');
      const amount = Math.max(0, Math.round(Number(data.amount || 0)));
      const billKey = db.ref('finance/student_bills').push().key;
      const vaNumber = this._allocateUniqueVaNumber(usedSet, {
        paymentType,
        categoryCode: catMeta.code,
        month: data.month || '',
        academicYear: data.academicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear,
        dueDate: data.dueDate || todayStr,
        studentNis: data.studentNis || ''
      });
      updates[`finance/student_bills/${billKey}`] = {
        academicYear: data.academicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear,
        month: data.month || '',
        studentId: data.studentId,
        studentIdName: data.studentIdName || '',
        studentNis: data.studentNis || '',
        category: data.category || catMeta.shortLabel,
        categoryCode: catMeta.code,
        paymentItemId: data.paymentItemId || '',
        ledgerCategory: data.ledgerCategory || catMeta.ledgerCategory || catMeta.shortLabel,
        paymentType,
        vaNumber,
        amount,
        paidAmount: 0,
        remainingAmount: amount,
        minPayment: Math.max(0, Math.round(Number(data.minPayment || 0))),
        dueDate: data.dueDate || todayStr,
        paymentDate: '',
        status: 'Belum Lunas',
        receipt: '',
        note: data.note || '',
        ledgerEntryId: null,
        createdBy: data.createdBy || '',
        createdByName: data.createdByName || '',
        createdAt: firebase.database.ServerValue.TIMESTAMP
      };
      updates[`finance/va_index/${vaNumber}`] = {
        billId: billKey,
        studentId: data.studentId,
        categoryCode: catMeta.code,
        paymentType,
        updatedAt: Date.now()
      };
      ids.push(billKey);
      vaNumbers.push(vaNumber);
    });
    if (ids.length) {
      await db.ref().update(updates);
    }
    return { count: ids.length, ids, vaNumbers };
  },
  async deleteStudentBill(id) {
    if (!isDBReady() || !id) return;
    const [snap, claimsSnap] = await Promise.all([
      db.ref(`finance/student_bills/${id}`).once('value'),
      db.ref('finance/qris_claims').orderByChild('billId').equalTo(String(id)).once('value').catch(() => null)
    ]);
    const bill = snap.val();
    const updates = { [`finance/student_bills/${id}`]: null };
    if (bill && bill.vaNumber) {
      updates[`finance/va_index/${bill.vaNumber}`] = null;
    }
    if (bill && bill.ledgerEntryId) {
      updates[`finance/ledger/${bill.ledgerEntryId}`] = null;
    }
    if (bill && bill.installments && typeof bill.installments === 'object') {
      Object.values(bill.installments).forEach((inst) => {
        if (inst && inst.ledgerEntryId) updates[`finance/ledger/${inst.ledgerEntryId}`] = null;
      });
    }
    const linkedClaims = (claimsSnap && claimsSnap.val()) || {};
    Object.entries(linkedClaims).forEach(([cid, clm]) => {
      updates[`finance/qris_claims/${cid}`] = null;
      if (clm && clm.ledgerEntryId) updates[`finance/ledger/${clm.ledgerEntryId}`] = null;
    });
    await db.ref().update(updates);
  },
  async markStudentBillPaid(id, opts = {}) {
    if (!isDBReady() || !id) return null;
    const bills = await this.getStudentBills();
    const bill = bills[id];
    if (!bill) return null;
    const bal = AppConfig.getBillBalance ? AppConfig.getBillBalance(bill) : {
      total: Number(bill.amount || 0),
      paid: Number(bill.paidAmount || 0),
      remaining: Math.max(0, Number(bill.amount || 0) - Number(bill.paidAmount || 0))
    };
    if (bal.remaining <= 0) return bill.ledgerEntryId || null;
    const reqAmount = Number(opts.amount || 0);
    const payAmount = reqAmount > 0 ? Math.min(bal.remaining, Math.round(reqAmount)) : bal.remaining;
    const newPaid = bal.paid + payAmount;
    const newRemaining = Math.max(0, bal.total - newPaid);
    const newStatus = newRemaining <= 0 ? 'Lunas' : 'Dicicil';
    const payDate = opts.paymentDate || (typeof AppConfig !== 'undefined' && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10));
    const method = opts.method || 'Bank Muamalat (VA)';
    let studentName = opts.studentName || bill.studentIdName || '';
    if (!studentName && bill.studentId) {
      const student = await this.getStudent(bill.studentId);
      studentName = student?.name || bill.studentId;
    }
    const catLabel = bill.ledgerCategory || bill.category || 'SPP';
    const periodLabel = [bill.month, bill.academicYear].filter(Boolean).join(' ');
    const desc = `Pembayaran ${catLabel}${periodLabel ? ' ' + periodLabel : ''}${newStatus === 'Dicicil' ? ' (Angsuran)' : ''} - ${studentName || 'Siswa'}`.trim();
    const resolvedAcc = AppConfig.resolveFinanceAccounts ? AppConfig.resolveFinanceAccounts({ type: 'income', category: catLabel, method }) : null;
    const contraAcc = resolvedAcc ? resolvedAcc.credit : { code: '4-1010', name: 'Pendapatan SPP Siswa' };
    const lRef = db.ref('finance/ledger').push();
    const ledgerKey = lRef.key;
    const ledgerEntry = {
      id: ledgerKey,
      type: 'income',
      category: catLabel,
      accountCode: contraAcc.code,
      accountName: contraAcc.name,
      description: desc,
      amount: payAmount,
      date: payDate,
      method,
      refNo: opts.refNo || `${catLabel.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'TAG'}-${String(Date.now()).slice(-6)}`,
      sourceBillId: id,
      vaNumber: bill.vaNumber || '',
      proofUrl: opts.proofUrl || '',
      createdAt: firebase.database.ServerValue.TIMESTAMP
    };
    const updates = {
      [`finance/student_bills/${id}/paidAmount`]: newPaid,
      [`finance/student_bills/${id}/remainingAmount`]: newRemaining,
      [`finance/student_bills/${id}/status`]: newStatus,
      [`finance/student_bills/${id}/paymentDate`]: payDate,
      [`finance/student_bills/${id}/receipt`]: opts.proofUrl || bill.receipt || '',
      [`finance/student_bills/${id}/ledgerEntryId`]: bill.ledgerEntryId || ledgerKey,
      [`finance/student_bills/${id}/installments/${ledgerKey}`]: {
        amount: payAmount,
        paymentDate: payDate,
        method,
        refNo: ledgerEntry.refNo,
        ledgerEntryId: ledgerKey,
        recordedBy: opts.recordedBy || '',
        recordedById: opts.recordedById || '',
        recordedByNbm: opts.recordedByNbm || '',
        note: opts.note || '',
        proofUrl: opts.proofUrl || '',
        createdAt: Date.now()
      },
      [`finance/ledger/${ledgerKey}`]: ledgerEntry
    };
    await db.ref().update(updates);
    return ledgerKey;
  },
  async getPaymentItems() {
    return this._readCollection('finance/payment_items', {});
  },
  async ensureDefaultPaymentItems() {
    const existing = await this.getPaymentItems();
    if (existing && Object.keys(existing).length > 0) return existing;
    if (!isDBReady()) return {};
    const defaults = Array.isArray(AppConfig.BILLING_CATEGORIES) ? AppConfig.BILLING_CATEGORIES : [];
    const defaultAmounts = { '00': 2500000, '01': 1250000, '02': 500000, '03': 650000, '04': 150000, '05': 350000, '06': 300000, '07': 3000000 };
    const updates = {};
    defaults.forEach((cat, idx) => {
      const itemId = `POS_${cat.code}`;
      updates[`finance/payment_items/${itemId}`] = {
        id: itemId,
        code: cat.code,
        name: cat.shortLabel || cat.label,
        label: cat.label || cat.shortLabel,
        ledgerCategory: cat.ledgerCategory || cat.shortLabel || 'SPP',
        defaultAmount: Number(defaultAmounts[cat.code] || 0),
        paymentType: cat.defaultPaymentType === 'partial' ? 'partial' : 'full',
        minPayment: cat.defaultPaymentType === 'partial' ? 100000 : 0,
        description: cat.description || '',
        active: true,
        order: idx + 1,
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      };
    });
    await db.ref().update(updates);
    return this.getPaymentItems();
  },
  async savePaymentItem(data, id = null) {
    if (!isDBReady()) return null;
    const catMeta = AppConfig.getBillingCategoryMeta ? AppConfig.getBillingCategoryMeta(data.code || data.name || '02') : { code: '02', ledgerCategory: 'SPP' };
    const cleanCode = String(data.code || catMeta.code || '99').replace(/\D/g, '').padStart(2, '0').slice(-2);
    const ref = id ? db.ref(`finance/payment_items/${id}`) : db.ref('finance/payment_items').push();
    const itemId = ref.key;
    const payType = data.paymentType === 'partial' ? 'partial' : 'full';
    const item = {
      id: itemId,
      code: cleanCode,
      name: String(data.name || '').trim() || 'Pos Pembayaran',
      label: String(data.label || data.name || '').trim() || 'Pos Pembayaran',
      ledgerCategory: String(data.ledgerCategory || data.name || catMeta.ledgerCategory || 'SPP').trim(),
      defaultAmount: Math.max(0, Math.round(Number(data.defaultAmount || 0))),
      paymentType: payType,
      minPayment: payType === 'partial' ? Math.max(0, Math.round(Number(data.minPayment || 0))) : 0,
      description: String(data.description || '').trim(),
      active: data.active !== false,
      order: Math.max(1, Number(data.order || 99)),
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    };
    await ref.set(item);
    return itemId;
  },
  async deletePaymentItem(id) {
    if (!isDBReady() || !id) return;
    await db.ref(`finance/payment_items/${id}`).remove();
  },
  async getQrisConfig() {
    const raw = await this._read('finance/qris_config', {});
    const fallbackStatic = typeof QrisEngine !== 'undefined' && QrisEngine.DEFAULT_STATIC_QRIS ? QrisEngine.DEFAULT_STATIC_QRIS : '';
    const staticQris = String((raw && raw.staticQris) || fallbackStatic).trim();
    return {
      staticQris,
      merchantName: String((raw && raw.merchantName) || 'SD MUHAMMADIYAH 1 SEDATI').trim(),
      merchantCity: String((raw && raw.merchantCity) || 'KAB. SIDOARJO').trim(),
      bankLabel: String((raw && raw.bankLabel) || 'Bank Muamalat').trim(),
      enabled: !raw || raw.enabled !== false,
      note: String((raw && raw.note) || 'Scan QRIS menggunakan m-Banking atau E-Wallet (GoPay, OVO, DANA, ShopeePay, LinkAja, Muamalat DIN).').trim(),
      updatedAt: raw && raw.updatedAt ? raw.updatedAt : null
    };
  },
  async saveQrisConfig(data = {}) {
    if (!isDBReady()) return null;
    const cleanStatic = String(data.staticQris || '').trim().replace(/\s+/g, '');
    const payload = {
      staticQris: cleanStatic,
      merchantName: String(data.merchantName || 'SD MUHAMMADIYAH 1 SEDATI').trim(),
      merchantCity: String(data.merchantCity || 'KAB. SIDOARJO').trim(),
      bankLabel: String(data.bankLabel || 'Bank Muamalat').trim(),
      enabled: data.enabled !== false,
      note: String(data.note || '').trim(),
      updatedBy: data.updatedBy || '',
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    };
    await db.ref('finance/qris_config').set(payload);
    return payload;
  },
  async getQrisClaims() {
    return this._readCollection('finance/qris_claims', {});
  },
  async getQrisClaimsByStudentIds(studentIds = []) {
    if (!isDBReady() || !Array.isArray(studentIds) || !studentIds.length) return {};
    const merged = {};
    const uniqueIds = [...new Set(studentIds.map((id) => String(id || '').trim()).filter(Boolean))];
    await Promise.all(uniqueIds.map(async (sid) => {
      try {
        const snap = await db.ref('finance/qris_claims').orderByChild('studentId').equalTo(sid).once('value');
        const val = snap.val();
        if (val && typeof val === 'object') Object.assign(merged, val);
      } catch (e) {
        console.warn('getQrisClaimsByStudentIds fallback:', e?.message || e);
      }
    }));
    return merged;
  },
  async submitQrisClaim(data = {}) {
    if (!isDBReady() || !data.billId || !data.studentId) return null;
    const todayStr = typeof AppConfig !== 'undefined' && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10);
    const billIdStr = String(data.billId);
    const existingSnap = await db.ref('finance/qris_claims').orderByChild('billId').equalTo(billIdStr).once('value').catch(() => null);
    const existingMap = (existingSnap && existingSnap.val()) || {};
    const nonApproved = Object.entries(existingMap)
      .filter(([, c]) => c && c.status !== 'Disetujui')
      .sort((a, b) => Number(b[1].createdAt || 0) - Number(a[1].createdAt || 0));
    const claimId = nonApproved.length ? nonApproved[0][0] : db.ref('finance/qris_claims').push().key;
    const prevClaim = nonApproved.length ? nonApproved[0][1] : null;
    const authUser = typeof firebase !== 'undefined' && firebase.auth ? firebase.auth().currentUser : null;
    const cleanProof = String(data.proofUrl || '').trim();
    const payload = {
      id: claimId,
      billId: billIdStr,
      studentId: String(data.studentId),
      studentName: String(data.studentName || ''),
      studentNis: String(data.studentNis || ''),
      className: String(data.className || ''),
      category: String(data.category || ''),
      month: String(data.month || ''),
      academicYear: String(data.academicYear || ''),
      amount: Math.max(0, Math.round(Number(data.amount || 0))),
      paymentDate: String(data.paymentDate || todayStr),
      payerName: String(data.payerName || '').trim(),
      proofUrl: cleanProof || (prevClaim && prevClaim.proofUrl) || '',
      note: String(data.note || '').trim(),
      method: 'QRIS',
      status: 'Menunggu Verifikasi',
      submittedBy: (authUser && authUser.uid) || String(data.submittedBy || ''),
      rejectReason: null,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: firebase.database.ServerValue.TIMESTAMP
    };
    const updates = { [`finance/qris_claims/${claimId}`]: payload };
    nonApproved.slice(1).forEach(([dupId]) => {
      updates[`finance/qris_claims/${dupId}`] = null;
    });
    await db.ref().update(updates);
    return claimId;
  },
  async approveQrisClaim(claimId, opts = {}) {
    if (!isDBReady() || !claimId) return null;
    const snap = await db.ref(`finance/qris_claims/${claimId}`).once('value');
    const claim = snap.val();
    if (!claim) throw new Error('Data konfirmasi QRIS tidak ditemukan.');
    if (claim.status === 'Disetujui') return claim.ledgerEntryId || null;
    const method = opts.method || claim.method || 'QRIS';
    const ledgerKey = await this.markStudentBillPaid(claim.billId, {
      amount: Number(claim.amount || 0),
      paymentDate: claim.paymentDate || (AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10)),
      method,
      studentName: claim.studentName || '',
      refNo: opts.refNo || `QRIS-${String(claimId).replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()}`,
      recordedBy: opts.reviewerName || '',
      recordedById: opts.reviewerId || '',
      recordedByNbm: opts.reviewerNbm || '',
      proofUrl: claim.proofUrl || '',
      note: claim.note || 'Pembayaran QRIS'
    });
    const updates = {
      [`finance/qris_claims/${claimId}/status`]: 'Disetujui',
      [`finance/qris_claims/${claimId}/reviewedBy`]: opts.reviewerName || '',
      [`finance/qris_claims/${claimId}/reviewedById`]: opts.reviewerId || '',
      [`finance/qris_claims/${claimId}/reviewedByNbm`]: opts.reviewerNbm || '',
      [`finance/qris_claims/${claimId}/reviewedAt`]: firebase.database.ServerValue.TIMESTAMP,
      [`finance/qris_claims/${claimId}/ledgerEntryId`]: ledgerKey || ''
    };
    if (claim.billId) {
      const siblingSnap = await db.ref('finance/qris_claims').orderByChild('billId').equalTo(String(claim.billId)).once('value').catch(() => null);
      const siblings = (siblingSnap && siblingSnap.val()) || {};
      Object.entries(siblings).forEach(([sid, sc]) => {
        if (sid !== claimId && sc && sc.status !== 'Disetujui') {
          updates[`finance/qris_claims/${sid}`] = null;
        }
      });
    }
    await db.ref().update(updates);
    return ledgerKey;
  },
  async rejectQrisClaim(claimId, opts = {}) {
    if (!isDBReady() || !claimId) return;
    await db.ref(`finance/qris_claims/${claimId}`).update({
      status: 'Ditolak',
      rejectReason: String(opts.reason || 'Bukti transfer QRIS tidak valid / dana belum masuk mutasi.').trim(),
      reviewedBy: opts.reviewerName || 'Bendahara',
      reviewedAt: firebase.database.ServerValue.TIMESTAMP
    });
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
  async getPayrollConfig() {
    const raw = await this._read('finance/payroll_config', {});
    return AppConfig.normalizePayrollConfig ? AppConfig.normalizePayrollConfig(raw) : (raw || {});
  },
  async savePayrollConfig(cfg = {}) {
    if (!isDBReady()) return null;
    const normalized = AppConfig.normalizePayrollConfig ? AppConfig.normalizePayrollConfig(cfg) : cfg;
    const payload = {
      ...normalized,
      updatedAt: new Date().toISOString()
    };
    await db.ref('finance/payroll_config').set(payload);
    return payload;
  },
  async getPayrollProfiles() {
    return this._readCollection('finance/payroll_profiles', {});
  },
  async savePayrollProfile(empId, data = {}) {
    if (!isDBReady() || !empId) return null;
    const existing = await this._read(`finance/payroll_profiles/${empId}`, {});
    const nowIso = new Date().toISOString();
    const payload = {
      empId,
      userId: data.userId !== undefined ? data.userId : (existing.userId || ''),
      payrollActive: data.payrollActive !== undefined ? Boolean(data.payrollActive) : (existing.payrollActive !== false),
      overloadRateOverride: data.overloadRateOverride !== undefined ? Number(data.overloadRateOverride || 0) : Number(existing.overloadRateOverride || 0),
      healthEligible: data.healthEligible !== undefined ? Boolean(data.healthEligible) : (existing.healthEligible !== false),
      transportEligible: data.transportEligible !== undefined ? Boolean(data.transportEligible) : (existing.transportEligible !== false),
      onTimeEligible: data.onTimeEligible !== undefined ? Boolean(data.onTimeEligible) : (existing.onTimeEligible !== false),
      transportRateOverride: data.transportRateOverride !== undefined ? Number(data.transportRateOverride || 0) : Number(existing.transportRateOverride || 0),
      onTimeRateOverride: data.onTimeRateOverride !== undefined ? Number(data.onTimeRateOverride || 0) : Number(existing.onTimeRateOverride || 0),
      uigEligible: data.uigEligible !== undefined ? Boolean(data.uigEligible) : (existing.uigEligible !== false),
      bpjsDeduction: data.bpjsDeduction !== undefined ? Number(data.bpjsDeduction || 0) : Number(existing.bpjsDeduction || 0),
      defaultInstallment: data.defaultInstallment !== undefined ? Number(data.defaultInstallment || 0) : Number(existing.defaultInstallment || 0),
      bankAccount: data.bankAccount !== undefined ? String(data.bankAccount).trim() : (existing.bankAccount || ''),
      bankName: data.bankName !== undefined ? String(data.bankName).trim() : (existing.bankName || ''),
      orderIndex: data.orderIndex !== undefined ? Number(data.orderIndex) : Number(existing.orderIndex ?? 999),
      updatedAt: nowIso
    };
    await db.ref(`finance/payroll_profiles/${empId}`).set(payload);
    return payload;
  },
  async getPayrollSalaries(periodKey = '') {
    const all = await this._readCollection('finance/salaries', {});
    if (!periodKey) return all;
    const filtered = {};
    Object.entries(all || {}).forEach(([k, v]) => {
      if (v && (v.periodKey === periodKey || v.month === periodKey)) filtered[k] = v;
    });
    return filtered;
  },
  async getPayrollPeriods() {
    return this._readCollection('finance/payroll_periods', {});
  },
  async savePayrollBatch(periodKey, rows = [], periodMeta = {}) {
    if (!isDBReady() || !periodKey) return false;
    const nowIso = new Date().toISOString();
    const existingPeriod = await this._read(`finance/payroll_periods/${periodKey}`, {});
    const updates = {};
    let totalGtk = 0;
    let totalUmmi = 0;
    let totalDeductions = 0;
    let totalEkstra = 0;
    let totalNet = 0;
    rows.forEach((r) => {
      if (!r || !r.empId) return;
      const recId = `${periodKey}__${r.empId}`;
      const record = {
        ...r,
        id: recId,
        periodKey,
        month: periodKey,
        updatedAt: nowIso
      };
      updates[`finance/salaries/${recId}`] = record;
      if (r.salaryGroup === 'ummi') totalUmmi += Number(r.netSalary || 0);
      else if (r.salaryGroup === 'gtk') totalGtk += Number(r.netSalary || 0);
      totalDeductions += Number(r.totalDeductions || r.deductions || 0);
      totalEkstra += Number(r.ekstraHonor || 0) + Number(r.tahfidzHonor || 0);
      totalNet += Number(r.netSalary || 0);
    });
    updates[`finance/payroll_periods/${periodKey}`] = {
      ...existingPeriod,
      ...periodMeta,
      periodKey,
      totalGtk,
      totalUmmi,
      totalDeductions,
      totalEkstra,
      totalNet,
      employeeCount: rows.length,
      updatedAt: nowIso
    };
    await db.ref().update(updates);
    return true;
  },
  async bookPayrollToLedger(periodKey, periodData = {}, cfg = {}) {
    if (!isDBReady() || !periodKey) return null;
    const period = await this._read(`finance/payroll_periods/${periodKey}`, {});
    const totalAmount = Number(periodData.totalDisbursement ?? periodData.totalNet ?? period?.totalNet ?? 0);
    if (totalAmount <= 0) return null;
    const bku = (cfg && cfg.bkuAccount) || AppConfig.DEFAULT_PAYROLL_CONFIG?.bkuAccount || {
      category: 'Gaji & Honorarium GTK',
      accountCode: '5-1010',
      accountName: 'Beban Gaji, Tunjangan & Honorarium',
      method: 'Transfer Bank'
    };
    const payDate = periodData.date || (AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10));
    const entry = {
      type: 'expense',
      category: bku.category || 'Gaji & Honorarium GTK',
      accountCode: bku.accountCode || '5-1010',
      accountName: bku.accountName || 'Beban Gaji, Tunjangan & Honorarium',
      method: periodData.method || bku.method || 'Transfer Bank',
      refNo: periodData.refNo || `PAY-${periodKey}`,
      description: periodData.description || `Pembayaran Gaji GTK, Ummi & Ko-Ekskul Periode ${periodData.monthLabel || periodKey}`,
      amount: totalAmount,
      date: payDate,
      sourcePayrollPeriod: periodKey,
      createdAt: firebase.database.ServerValue.TIMESTAMP
    };
    const existingLedgerId = period?.ledgerEntryId || null;
    const ledgerRef = existingLedgerId ? db.ref(`finance/ledger/${existingLedgerId}`) : db.ref('finance/ledger').push();
    const ledgerKey = ledgerRef.key;
    entry.id = ledgerKey;
    const updates = {
      [`finance/ledger/${ledgerKey}`]: entry,
      [`finance/payroll_periods/${periodKey}/ledgerEntryId`]: ledgerKey,
      [`finance/payroll_periods/${periodKey}/ledgerBookedAt`]: new Date().toISOString(),
      [`finance/payroll_periods/${periodKey}/ledgerBookedAmount`]: totalAmount
    };
    await db.ref().update(updates);
    return ledgerKey;
  },
  async getExternalPayees() {
    return this._readCollection('finance/external_payees', {});
  },
  async saveExternalPayee(id, data = {}) {
    if (!isDBReady()) return null;
    const cleanName = String(data.name || '').trim();
    const derivedId = id || ('EXT_' + cleanName.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').toUpperCase());
    if (!derivedId || derivedId === 'EXT_') return null;
    const existing = await this._read(`finance/external_payees/${derivedId}`, {});
    const payload = {
      ...existing,
      id: derivedId,
      name: cleanName || existing.name || derivedId,
      specialty: data.specialty !== undefined ? String(data.specialty).trim() : (existing.specialty || ''),
      phone: data.phone !== undefined ? String(data.phone).trim() : (existing.phone || ''),
      bankName: data.bankName !== undefined ? String(data.bankName).trim() : (existing.bankName || ''),
      bankAccount: data.bankAccount !== undefined ? String(data.bankAccount).trim() : (existing.bankAccount || ''),
      linkedUserId: data.linkedUserId !== undefined ? String(data.linkedUserId).trim() : (existing.linkedUserId || ''),
      status: data.status || existing.status || 'Aktif',
      updatedAt: new Date().toISOString()
    };
    await db.ref(`finance/external_payees/${derivedId}`).set(payload);
    return payload;
  },
  async deleteExternalPayee(id) {
    if (!isDBReady() || !id) return;
    await db.ref(`finance/external_payees/${id}`).remove();
  },
  async getEkstraAssignments() {
    return this._readCollection('finance/ekstra_assignments', {});
  },
  async saveEkstraAssignment(id, data = {}) {
    if (!isDBReady()) return null;
    const ref = id ? db.ref(`finance/ekstra_assignments/${id}`) : db.ref('finance/ekstra_assignments').push();
    const payload = {
      id: ref.key,
      personId: data.personId || '',
      personName: data.personName || '',
      ekstraId: data.ekstraId || '',
      activityName: data.activityName || '',
      roleType: data.roleType || 'pembina',
      ratePerSession: Number(data.ratePerSession || 0),
      transportEligible: Boolean(data.transportEligible),
      transportRateOverride: Number(data.transportRateOverride || 0),
      payrollTargetColumn: data.payrollTargetColumn === 'tahfidz' ? 'tahfidz' : 'ekstra',
      defaultSessions: Number(data.defaultSessions || 0),
      active: data.active !== false,
      orderIndex: Number(data.orderIndex ?? 999),
      updatedAt: new Date().toISOString()
    };
    await ref.set(payload);
    return payload;
  },
  async deleteEkstraAssignment(id) {
    if (!isDBReady() || !id) return;
    await db.ref(`finance/ekstra_assignments/${id}`).remove();
  },
  async getEkstraAttendanceRange(startStr = '', endStr = '') {
    const all = await this._readCollection('ekstra/attendance', {});
    if (!startStr && !endStr) return all;
    const out = {};
    Object.entries(all || {}).forEach(([k, v]) => {
      if (!v || !v.date) return;
      if (startStr && v.date < startStr) return;
      if (endStr && v.date > endStr) return;
      out[k] = v;
    });
    return out;
  },
  async getAllEkstraPembinaCandidates() {
    const [users, externalPayees] = await Promise.all([
      this.getAllUsers(),
      this.getExternalPayees().catch(() => ({}))
    ]);
    return AppConfig.getEkstraPembinaCandidates(users, externalPayees);
  },
  async findRandomAuthUidTargets() {
    if (!isDBReady()) return [];
    const [students, users, dir] = await Promise.all([
      this._readCollection('students', {}),
      this.getAllUsers(),
      this.getPersonnelDirectory()
    ]);
    const targets = [];
    Object.entries(students || {}).forEach(([sid, s]) => {
      if (!s || !sid.startsWith('SISWA_')) return;
      const pUid = s.parentId || '';
      if (pUid && pUid !== sid && !pUid.startsWith('SISWA_') && users[pUid]) {
        const cleanNis = AppConfig.getStudentNis(s);
        targets.push({
          kind: 'student',
          oldUid: pUid,
          targetUid: sid,
          studentId: sid,
          name: s.name || sid,
          email: users[pUid]?.email || AppConfig.getStudentEmail(cleanNis),
          defaultPassword: AppConfig.getStudentDefaultPassword(s.birthDate || '')
        });
      }
    });
    Object.entries(dir || {}).forEach(([empId, d]) => {
      if (!d || !d.userId || !d.name) return;
      const u = users[d.userId];
      if (!u || u.role === 'ortu' || u.role === 'admin') return;
      if (!d.userId.startsWith('GTK_')) {
        const targetUid = AppConfig.getGtkUid(d.name);
        if (targetUid && targetUid !== d.userId) {
          targets.push({
            kind: 'gtk',
            oldUid: d.userId,
            targetUid,
            empId,
            name: d.name,
            email: u.email || d.email || AppConfig.getDefaultEmailFromUid(targetUid)
          });
        }
      }
    });
    return targets;
  },
  async normalizeRandomAuthUidsViaWorker() {
    if (!this._getAuthWorkerUrl()) {
      throw new Error('URL Auth Worker belum dikonfigurasi pada firebase-config.js.');
    }
    const targets = await this.findRandomAuthUidTargets();
    const results = [];
    for (const t of targets) {
      const res = await this._callAuthWorker({
        action: 'normalize_uid',
        oldUid: t.oldUid,
        targetUid: t.targetUid,
        email: t.email,
        displayName: t.name,
        studentId: t.studentId || '',
        empId: t.empId || '',
        ...(t.defaultPassword ? { password: t.defaultPassword } : {})
      }, true);
      results.push(res);
    }
    return results;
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
    const cleanUser = AppConfig.cleanPersonName(userName || '');
    return list.find(d => (d.userId && d.userId === uid) || (d.id && d.id === uid) || (cleanUser && d.name && AppConfig.cleanPersonName(d.name) === cleanUser)) || null;
  },
  async saveMyGtkProfile(uid, editablePayload = {}) {
    if (!isDBReady() || !uid) throw new Error('Koneksi database tidak siap.');
    const [existingUser, matchedEmp] = await Promise.all([
      this.getUser(uid),
      this.getMyEmployeeProfile(uid, editablePayload._fallbackName || editablePayload.name || '')
    ]);
    const allowed = new Set(AppConfig.GTK_SELF_EDITABLE_FIELDS || []);
    const cleanData = {};
    Object.entries(editablePayload || {}).forEach(([k, v]) => {
      if (allowed.has(k) && v !== undefined) {
        let val = typeof v === 'string' ? v.trim() : v;
        if (k === 'education' && AppConfig.normalizeGtkEducation) val = AppConfig.normalizeGtkEducation(val);
        else if ((k === 'address' || k === 'ktpAddress') && AppConfig.normalizeGtkAddress) val = AppConfig.normalizeGtkAddress(val);
        else if ((k === 'addressDetail' || k === 'ktpAddressDetail') && AppConfig.normalizeAddressDetail) val = AppConfig.normalizeAddressDetail(val);
        else if (k === 'addressSameAsKtp') val = Boolean(val);
        else if (k === 'graduationYear' && AppConfig.normalizeGraduationYear) val = AppConfig.normalizeGraduationYear(val);
        else if (k === 'birthPlace' && AppConfig.normalizePlaceName) val = AppConfig.normalizePlaceName(val);
        cleanData[k] = val;
      }
    });
    if (cleanData.addressSameAsKtp === true) {
      if (cleanData.ktpAddress !== undefined) cleanData.address = cleanData.ktpAddress;
      if (cleanData.ktpAddressDetail !== undefined) cleanData.addressDetail = cleanData.ktpAddressDetail;
    }
    if (AppConfig.validateNumericRecord) AppConfig.validateNumericRecord(cleanData);
    const nowIso = new Date().toISOString();
    const updates = {};
    if (cleanData.name) updates[`users/${uid}/name`] = cleanData.name;
    if (cleanData.gender !== undefined) updates[`users/${uid}/gender`] = cleanData.gender;
    if (cleanData.nik !== undefined) updates[`users/${uid}/nik`] = cleanData.nik;
    if (cleanData.nbm !== undefined) updates[`users/${uid}/nbm`] = cleanData.nbm;
    if (cleanData.nuptk !== undefined) updates[`users/${uid}/nuptk`] = cleanData.nuptk;
    if (cleanData.phone !== undefined) updates[`users/${uid}/phone`] = cleanData.phone;
    if (cleanData.publicPhotoURL !== undefined) {
      updates[`users/${uid}/publicPhotoURL`] = AppConfig.normalizePublicImageUrl(cleanData.publicPhotoURL, 400, '');
    }
    updates[`users/${uid}/updatedAt`] = nowIso;
    const empId = matchedEmp?.id || '';
    if (empId) {
      Object.entries(cleanData).forEach(([k, v]) => {
        updates[`personnel/directory/${empId}/${k}`] = v;
      });
      updates[`personnel/directory/${empId}/updatedAt`] = nowIso;
      const mergedEmp = { ...matchedEmp, ...cleanData };
      const publicRec = AppConfig.buildGtkPublicRecord(empId, mergedEmp, { ...(existingUser || {}), id: uid });
      updates[`public/gtk/${empId}/nama`] = publicRec.nama;
      updates[`public/gtk/${empId}/ttl`] = publicRec.ttl;
      updates[`public/gtk/${empId}/jenis_kelamin`] = publicRec.jenis_kelamin;
      updates[`public/gtk/${empId}/foto`] = publicRec.foto;
      updates[`public/gtk/${empId}/updatedAt`] = nowIso;
      const oldLibPayload = AppConfig.buildLibraryMemberPayload('GTK', { ...(existingUser || {}), ...matchedEmp }, uid);
      const libPayload = AppConfig.buildLibraryMemberPayload('GTK', { ...(existingUser || {}), ...mergedEmp }, uid);
      if (oldLibPayload.code && libPayload.code && oldLibPayload.code !== libPayload.code) {
        updates[`library/members/${oldLibPayload.code}`] = null;
        Object.entries(libPayload).forEach(([k, v]) => {
          updates[`library/members/${libPayload.code}/${k}`] = v;
        });
      } else if (libPayload.code) {
        updates[`library/members/${libPayload.code}/name`] = libPayload.name;
        updates[`library/members/${libPayload.code}/gender`] = libPayload.gender;
        updates[`library/members/${libPayload.code}/updatedAt`] = nowIso;
      }
    }
    await db.ref().update(updates);
    return { uid, empId };
  },
  async saveMyStudentDapodikProfile(studentId, parentUid, payload = {}, options = {}) {
    if (!isDBReady() || !studentId || !parentUid) throw new Error('Data siswa tidak valid.');
    const existing = await this._read(`students/${studentId}`, null);
    if (!existing) throw new Error('Data siswa tidak ditemukan.');
    const allowed = new Set(AppConfig.STUDENT_DAPODIK_FIELDS || []);
    const cleanData = {};
    Object.entries(payload || {}).forEach(([k, v]) => {
      if (allowed.has(k) && v !== undefined) {
        let val = typeof v === 'string' ? v.trim() : v;
        if (k === 'kkAddress' && AppConfig.normalizeGtkAddress) val = AppConfig.normalizeGtkAddress(val);
        else if ((k === 'kkAddressDetail' || k === 'addressDetail') && AppConfig.normalizeAddressDetail) val = AppConfig.normalizeAddressDetail(val);
        else if (k === 'addressSameAsKk') val = Boolean(val);
        else if ((k === 'rt' || k === 'rw') && AppConfig.padRtRwNumber) val = AppConfig.padRtRwNumber(val);
        else if ((k === 'village' || k === 'district' || k === 'regency' || k === 'province' || k === 'hamlet' || k === 'birthPlace') && AppConfig.normalizePlaceName) val = AppConfig.normalizePlaceName(val);
        else if ((k === 'fatherName' || k === 'motherName' || k === 'guardianName' || k === 'name') && AppConfig.formatPersonTitleCase) val = AppConfig.formatPersonTitleCase(val);
        else if (k === 'originSchool' && AppConfig.formatSchoolName) val = AppConfig.formatSchoolName(val);
        else if (k === 'address' && AppConfig.normalizeGtkAddress) val = AppConfig.normalizeGtkAddress(val);
        else if ((k === 'fatherEducation' || k === 'motherEducation' || k === 'guardianEducation') && AppConfig.normalizeDapodikEducation) val = AppConfig.normalizeDapodikEducation(val);
        else if ((k === 'fatherOccupation' || k === 'motherOccupation' || k === 'guardianOccupation') && AppConfig.normalizeDapodikOccupation) val = AppConfig.normalizeDapodikOccupation(val);
        else if ((k === 'fatherIncome' || k === 'motherIncome' || k === 'guardianIncome') && AppConfig.normalizeDapodikIncome) val = AppConfig.normalizeDapodikIncome(val);
        else if (k === 'residenceType' && AppConfig.normalizeDapodikResidence) val = AppConfig.normalizeDapodikResidence(val);
        else if (k === 'transportMode' && AppConfig.normalizeDapodikTransport) val = AppConfig.normalizeDapodikTransport(val);
        else if (k === 'specialNeeds' && AppConfig.normalizeDapodikSpecialNeeds) val = AppConfig.normalizeDapodikSpecialNeeds(val);
        cleanData[k] = val;
      }
    });
    if (cleanData.addressSameAsKk === true && cleanData.kkAddressDetail) {
      const kkd = cleanData.kkAddressDetail;
      cleanData.addressDetail = kkd;
      cleanData.address = kkd.street || cleanData.kkAddress || cleanData.address || '';
      cleanData.rt = kkd.rt || '';
      cleanData.rw = kkd.rw || '';
      cleanData.hamlet = kkd.hamlet || '';
      cleanData.village = kkd.village || '';
      cleanData.district = kkd.district || '';
      cleanData.regency = kkd.regency || '';
      cleanData.province = kkd.province || '';
      cleanData.postalCode = kkd.postalCode || '';
    }
    if (AppConfig.validateNumericRecord) AppConfig.validateNumericRecord(cleanData);
    const nowIso = new Date().toISOString();
    const updates = {};
    Object.entries(cleanData).forEach(([k, v]) => {
      updates[`students/${studentId}/${k}`] = v;
    });
    updates[`students/${studentId}/updatedAt`] = nowIso;
    updates[`students/${studentId}/dapodikUpdatedAt`] = nowIso;
    if (cleanData.phone !== undefined) updates[`users/${parentUid}/phone`] = cleanData.phone;
    if (cleanData.photoURL !== undefined) updates[`users/${parentUid}/photoURL`] = cleanData.photoURL;
    if (cleanData.name && options.syncUserName !== false) {
      updates[`users/${parentUid}/name`] = cleanData.name;
    }
    const mergedStudent = { ...existing, ...cleanData };
    const cleanNis = AppConfig.getStudentNis(mergedStudent) || AppConfig.normalizeNis(String(studentId).replace(/^SISWA_/, ''));
    if (cleanNis) {
      const g = String(mergedStudent.gender || '').trim().toUpperCase();
      updates[`library/members/${cleanNis}/name`] = mergedStudent.name || existing.name || 'Siswa';
      updates[`library/members/${cleanNis}/gender`] = g === 'L' || g.startsWith('LAKI') ? 'Laki-Laki' : (g === 'P' || g.startsWith('PEREMPUAN') ? 'Perempuan' : '');
      updates[`library/members/${cleanNis}/updatedAt`] = nowIso;
    }
    await db.ref().update(updates);
    return { studentId };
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
  }
};
Object.assign(DB, {
  toArray: AppConfig.toArray
});
