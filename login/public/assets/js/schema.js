(function () {
  const RTDB_SCHEMA = Object.freeze({
    master: {
      label: 'Master data sekolah (SSOT)',
      collections: {
        users: 'users',
        students: 'students',
        classes: 'classes',
        subjects: 'subjects',
        ummiClasses: 'ummi_classes',
        extracurriculars: 'extracurriculars',
        characters: 'characters',
        settings: 'settings',
        publicGtk: 'public/gtk'
      }
    },
    admissions: {
      label: 'Penerimaan Siswa Baru',
      collections: {
        spmbRegistrations: 'spmb_registrations',
        promotions: 'student_promotions'
      }
    },
    finance: {
      label: 'Keuangan',
      collections: {
        invoices: 'finance/invoices',
        payments: 'finance/payments',
        studentBills: 'finance/student_bills',
        rkas: 'finance/rkas',
        ledger: 'finance/ledger',
        salaries: 'finance/salaries',
        payrollConfig: 'finance/payroll_config',
        payrollProfiles: 'finance/payroll_profiles',
        payrollPeriods: 'finance/payroll_periods',
        externalPayees: 'finance/external_payees',
        ekstraAssignments: 'finance/ekstra_assignments'
      }
    },
    curriculum: {
      label: 'Kurikulum',
      collections: {
        schedules: 'curriculum/schedules',
        settings: 'curriculum/settings',
        cocurricular: 'curriculum/cocurricular',
        academicGrades: 'academic_grades',
        assessments: 'assessments',
        reports: 'curriculum/reports'
      }
    },
    studentAffairs: {
      label: 'Kesiswaan',
      collections: {
        attendanceDaily: 'student_attendance_daily',
        leaves: 'student_affairs/leaves',
        violations: 'student_affairs/violations',
        achievements: 'student_affairs/achievements',
        alumni: 'student_affairs/alumni',
        scholarships: 'student_affairs/scholarships'
      }
    },
    personnel: {
      label: 'Humas & Personalia',
      collections: {
        directory: 'personnel/directory',
        attendance: 'teacher_attendance',
        leaves: 'personnel/leaves',
        evaluations: 'personnel/evaluations',
        officialTravel: 'personnel/official_travel',
        announcements: 'personnel/announcements',
        documents: 'personnel/documents'
      }
    },
    facilities: {
      label: 'Sarana & Prasarana',
      collections: {
        assets: 'facilities/assets',
        rooms: 'facilities/rooms',
        maintenance: 'facilities/maintenance'
      }
    },
    library: {
      label: 'Perpustakaan',
      collections: {
        books: 'library/books',
        members: 'library/members',
        transactions: 'library/transactions',
        visits: 'library/visits'
      }
    },
    itAdmin: {
      label: 'IT & Audit',
      collections: {
        syncLogs: 'it_admin/sync_logs',
        backups: 'it_admin/backups',
        auditLogs: 'audit_logs'
      }
    }
  });
  window.SCHOOL_RTDB_SCHEMA = Object.freeze(RTDB_SCHEMA);
})();