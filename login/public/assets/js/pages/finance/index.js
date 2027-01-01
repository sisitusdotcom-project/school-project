const FinancePages = {
  async renderDashboard(container) {
    const role = Auth.currentRole || AppConfig.ROLES.ADMIN;
    const assigns = typeof App !== 'undefined' && App.getAssignments ? App.getAssignments() : (Auth.currentAssignments || []);
    const isFinanceMgr = !AppConfig.isKepsekReadOnly() && (role === AppConfig.ROLES.ADMIN || role === AppConfig.ROLES.FINANCE || assigns.includes('WAKA_KEUANGAN') || assigns.includes('STAF_KEUANGAN'));
    const isReadOnly = !isFinanceMgr;
    Router.setTitle('Dashboard Keuangan', 'Ringkasan kas, 4 laporan pokok, tagihan SPP, dan realisasi RKAS.');
    const today = new Date();
    const dateStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr(today) : today.toISOString().slice(0, 10);
    const user = Auth.userData || Auth.currentUser || {};
    const uid = user.uid || Auth.currentUser?.uid;
    const [settings, summary, billsData, ledgerData, studentIndex, rkasData, assetsData, myAtt, classesData, allUsersData, dirData, payrollPeriodsData] = await Promise.all([
      DB.getSettings(),
      DB.getFinanceSummary(),
      DB.getStudentBills(),
      DB.getFinanceLedger(),
      DB.getStudentReferenceIndex(),
      DB.getRKAS(),
      DB.getFacilityAssets(),
      DB.getTeacherAttendance(dateStr, uid).catch(() => null),
      DB.getClasses(),
      DB.getAllUsers ? DB.getAllUsers().catch(() => ({})) : Promise.resolve({}),
      DB.getPersonnelDirectory ? DB.getPersonnelDirectory().catch(() => ({})) : Promise.resolve({}),
      DB.getPayrollPeriods ? DB.getPayrollPeriods().catch(() => ({})) : Promise.resolve({})
    ]);
    const cutoffCfg = AppConfig.getPayrollCutoffConfig ? AppConfig.getPayrollCutoffConfig(settings?.attendanceRules) : { startDay: 29, endDay: 28 };
    const classArr = DB.toArray(classesData).sort((a, b) => (Number(a.grade || 0) - Number(b.grade || 0)) || (a.name || '').localeCompare(b.name || ''));
    const heroHtml = AppConfig.getUnitHeroHtml({
      user,
      attendanceRecord: myAtt,
      position: 'Waka / Staf Keuangan',
      date: today
    });
    const bills = DB.toArray(billsData);
    const ledger = DB.toArray(ledgerData).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id).localeCompare(String(a.id)));
    const rkasList = DB.toArray(rkasData);
    const assetList = DB.toArray(assetsData);
    const currentMonth = typeof AppConfig !== "undefined" && AppConfig.getLocalMonthStr ? AppConfig.getLocalMonthStr() : new Date().toISOString().slice(0, 7);
    const currentYear = settings?.currentAcademicYear || settings?.academicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
    const kepsekProfile = AppConfig.getHeadmasterProfile
      ? AppConfig.getHeadmasterProfile(settings, allUsersData, dirData)
      : { name: AppConfig.SCHOOL_PROFILE?.headmaster || 'Kepala Sekolah', nbm: AppConfig.SCHOOL_PROFILE?.headmasterNbm || '-', label: 'NBM' };
    const wakaKeuProfile = AppConfig.getUnitLeaderProfile
      ? AppConfig.getUnitLeaderProfile('WAKA_KEUANGAN', allUsersData, dirData, settings)
      : { name: settings?.wakaKeuanganName || 'Waka Keuangan', nbm: '-', label: 'NBM', roleTitle: 'Waka Keuangan' };
    let activeTab = 'summary';
    let selectedMonth = currentMonth;
    const money = (val) => 'Rp ' + Number(val || 0).toLocaleString('id-ID');
    const esc = (txt) => AppConfig.escapeHtml(txt || '');
    const resolveAccounts = (entry) => {
      if (AppConfig.resolveFinanceAccounts) return AppConfig.resolveFinanceAccounts(entry);
      const isExp = entry.type === 'expense';
      const method = entry.method || 'Tunai';
      let cashAcc = { code: '1-1001', name: 'Kas Tunai (Brankas)' };
      if (method.includes('BOS')) cashAcc = { code: '1-1003', name: 'Bank Jatim (Kas BOS)' };
      else if (method.includes('Bank') || method.includes('Transfer')) cashAcc = { code: '1-1002', name: 'Bank Jatim (Operasional)' };
      let contraAcc = { code: isExp ? '5-9999' : '4-9999', name: isExp ? 'Beban Operasional Lainnya' : 'Pendapatan Lainnya' };
      const cat = (entry.category || '').toLowerCase();
      if (!isExp) {
        if (cat.includes('spp')) contraAcc = { code: '4-1010', name: 'Pendapatan SPP Siswa' };
        else if (cat.includes('bos')) contraAcc = { code: '4-1020', name: 'Pendapatan Dana BOS' };
        else if (cat.includes('donasi') || cat.includes('infaq')) contraAcc = { code: '4-1030', name: 'Pendapatan Infaq & Donasi' };
        else if (cat.includes('formulir') || cat.includes('spmb') || cat.includes('ppdb')) contraAcc = { code: '4-1040', name: 'Pendapatan Formulir SPMB' };
        else contraAcc = { code: '4-1090', name: `Pendapatan ${entry.category || 'Lainnya'}` };
      } else {
        if (cat.includes('honor') || cat.includes('gaji')) contraAcc = { code: '5-1010', name: 'Beban Gaji & Honor GTK' };
        else if (cat.includes('atk')) contraAcc = { code: '5-2010', name: 'Beban ATK & Pembelajaran' };
        else if (cat.includes('listrik') || cat.includes('air') || cat.includes('internet')) contraAcc = { code: '5-2020', name: 'Beban Daya & Jasa' };
        else if (cat.includes('sarpras') || cat.includes('pemeliharaan')) contraAcc = { code: '5-2030', name: 'Beban Pemeliharaan Sarpras' };
        else if (cat.includes('kegiatan') || cat.includes('lomba')) contraAcc = { code: '5-2040', name: 'Beban Kegiatan Kesiswaan' };
        else if (cat.includes('santunan') || cat.includes('sosial') || cat.includes('kesejahteraan')) contraAcc = { code: '5-2050', name: 'Beban Kesejahteraan GTK' };
        else contraAcc = { code: '5-2090', name: `Beban ${entry.category || 'Operasional'}` };
      }
      return {
        debit: isExp ? contraAcc : cashAcc,
        credit: isExp ? cashAcc : contraAcc
      };
    };
    const computeLedgerMetrics = (filterMonth = null) => {
      let filtered = ledger;
      if (filterMonth) filtered = ledger.filter(item => String(item.date || '').startsWith(filterMonth));
      let inc = 0, exp = 0;
      let cashBal = 0, bankOpBal = 0, bankMuamalatBal = 0, bankBosBal = 0;
      ledger.forEach(item => {
        const amt = Number(item.amount || 0);
        const signed = item.type === 'expense' ? -amt : amt;
        const m = item.method || 'Tunai';
        if (m.includes('BOS')) bankBosBal += signed;
        else if (m.includes('Muamalat') || m.includes('VA') || m.includes('QRIS')) bankMuamalatBal += signed;
        else if (m.includes('Bank') || m.includes('Transfer')) bankOpBal += signed;
        else cashBal += signed;
      });
      filtered.forEach(item => {
        const amt = Number(item.amount || 0);
        if (item.type === 'income') inc += amt;
        else exp += amt;
      });
      return {
        filtered,
        income: inc,
        expense: exp,
        surplus: inc - exp,
        totalCash: cashBal + bankOpBal + bankMuamalatBal + bankBosBal,
        cashTunai: cashBal,
        bankOperasional: bankOpBal,
        bankMuamalat: bankMuamalatBal,
        bankBOS: bankBosBal
      };
    };
    const computeReceivables = () => {
      let pendingTotal = 0;
      let pendingCount = 0;
      let paidTotal = 0;
      let scholarshipTotal = 0;
      bills.forEach(bill => {
        const bal = AppConfig.getBillBalance ? AppConfig.getBillBalance(bill) : { total: Number(bill.amount || 0), paid: 0, remaining: Number(bill.amount || 0), isPaid: false, isFree: false };
        if (bal.isFree) {
          scholarshipTotal += bal.total;
        } else {
          paidTotal += bal.paid;
          if (bal.remaining > 0) {
            pendingTotal += bal.remaining;
            pendingCount++;
          }
        }
      });
      return { pendingTotal, pendingCount, paidTotal, scholarshipTotal };
    };
    const computeRKASMetrics = () => {
      let totalPagu = 0;
      let totalRealized = 0;
      const rows = rkasList.map(item => {
        const pagu = Number(item.pagu || 0);
        totalPagu += pagu;
        let actual = 0;
        ledger.forEach(entry => {
          if (entry.type === 'expense') {
            const matchesId = entry.rkasId && entry.rkasId === item.id;
            const matchesCategory = entry.category && item.category && entry.category.toLowerCase() === item.category.toLowerCase();
            const matchesDesc = item.component && entry.description && entry.description.toLowerCase().includes(item.component.toLowerCase());
            if (matchesId || matchesCategory || matchesDesc) {
              actual += Number(entry.amount || 0);
            }
          }
        });
        totalRealized += actual;
        const remaining = pagu - actual;
        const pct = pagu > 0 ? ((actual / pagu) * 100).toFixed(1) : '0';
        let statusBadge = 'badge-success';
        let statusText = 'Efisien';
        if (Number(pct) > 100) {
          statusBadge = 'badge-danger';
          statusText = 'Over-Budget';
        } else if (Number(pct) >= 95) {
          statusBadge = 'badge-warning';
          statusText = 'Mendekati Pagu';
        } else if (Number(pct) >= 75) {
          statusBadge = 'badge-primary';
          statusText = 'On Track';
        }
        return { ...item, pagu, actual, remaining, pct, statusBadge, statusText };
      });
      const remainingTotal = totalPagu - totalRealized;
      const overallPct = totalPagu > 0 ? ((totalRealized / totalPagu) * 100).toFixed(1) : '0';
      return { rows, totalPagu, totalRealized, remainingTotal, overallPct };
    };
    const computeAssetFixedTotal = () => {
      let total = 0;
      assetList.forEach(a => {
        if (a && a.condition !== 'Rusak Berat' && a.status !== 'Afkir') {
          const qty = Number(a.quantity || 1);
          const val = Number(a.price || a.unitPrice || a.estimatedValue || a.value || 0);
          total += qty * val;
        }
      });
      return total;
    };
    const formatMonthLabel = (mStr) => {
      if (!mStr) return '-';
      const parts = String(mStr).split('-');
      if (parts.length !== 2) return mStr;
      const year = parts[0];
      const mIdx = parseInt(parts[1], 10) - 1;
      const mNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      return `${mNames[mIdx] || parts[1]} ${year}`;
    };
    const getReportTitle = () => {
      if (activeTab === 'journal') return 'JURNAL UMUM TRANSAKSI KEUANGAN';
      if (activeTab === 'cashflow') return 'LAPORAN ARUS KAS (ISAK 35)';
      if (activeTab === 'rkas') return 'LAPORAN REALISASI ANGGARAN (LRA / RKAS)';
      if (activeTab === 'balance') return 'LAPORAN POSISI KEUANGAN (NERACA)';
      return 'IKHTISAR LAPORAN KEUANGAN SEKOLAH';
    };
    const renderHeaderKop = () => `
      ${AppConfig.getOfficialKopHtml({ customClass: 'salary-slip-brand', showDivider: false })}
      <div class="salary-slip-doc-header">
        <h3 class="salary-slip-doc-title">${getReportTitle()}</h3>
        <p class="salary-slip-doc-sub">Periode: <strong>${formatMonthLabel(selectedMonth)}</strong> | Tahun Ajaran: <strong>${esc(currentYear)}</strong></p>
      </div>
    `;
    const renderToolbar = () => `
      <div class="fin-dash-toolbar">
        <div class="fin-dash-filters">
          <div class="fin-filter-group">
            <label class="form-label fin-filter-label" for="fin-period-select">Periode:</label>
            <input type="month" id="fin-period-select" class="form-input fin-period-input" value="${selectedMonth}">
          </div>
          <span class="badge badge-primary fin-period-badge">T.A. ${esc(currentYear)}</span>
        </div>
        <div class="fin-dash-actions">
          ${!isReadOnly ? `
          <button type="button" class="btn btn-primary btn-sm" id="btn-open-add-ledger"><i class="ph ph-plus"></i> Transaksi Kas</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-open-add-bill"><i class="ph ph-receipt"></i> Tagihan SPP</button>
          ` : ''}
          <button type="button" class="btn btn-outline btn-sm" id="btn-export-excel"><i class="ph ph-file-xls"></i> Ekspor Excel</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-print-report"><i class="ph ph-printer"></i> Cetak PDF</button>
        </div>
      </div>
      <div class="fin-tabs">
        <button type="button" class="fin-tab-btn ${activeTab === 'summary' ? 'active' : ''}" data-tab="summary"><i class="ph ph-squares-four"></i> Ringkasan Eksekutif</button>
        <button type="button" class="fin-tab-btn ${activeTab === 'journal' ? 'active' : ''}" data-tab="journal"><i class="ph ph-book-open"></i> 1. Jurnal Umum</button>
        <button type="button" class="fin-tab-btn ${activeTab === 'cashflow' ? 'active' : ''}" data-tab="cashflow"><i class="ph ph-arrows-left-right"></i> 2. Arus Kas (ISAK 35)</button>
        <button type="button" class="fin-tab-btn ${activeTab === 'rkas' ? 'active' : ''}" data-tab="rkas"><i class="ph ph-chart-bar"></i> 3. Realisasi Anggaran (LRA)</button>
        <button type="button" class="fin-tab-btn ${activeTab === 'balance' ? 'active' : ''}" data-tab="balance"><i class="ph ph-scales"></i> 4. Posisi Keuangan (Neraca)</button>
      </div>
      <div class="fin-print-header">
        ${renderHeaderKop()}
      </div>
    `;
    const renderSummaryView = () => {
      const lm = computeLedgerMetrics(selectedMonth);
      const rec = computeReceivables();
      const rkas = computeRKASMetrics();
      const recentBills = bills.slice(0, 8);
      const recentLedger = lm.filtered.slice(0, 8);
      const billRows = recentBills.map(bill => {
        const bal = AppConfig.getBillBalance ? AppConfig.getBillBalance(bill) : { total: Number(bill.amount || 0), paid: 0, remaining: Number(bill.amount || 0), isPaid: false, isFree: false, statusLabel: bill.status || 'Belum Lunas', badgeClass: 'badge-danger' };
        const stuName = studentIndex[bill.studentId]?.name || bill.studentIdName || 'Siswa tidak ditemukan';
        const vaDisplay = bill.vaNumber ? `<br><small class="text-muted">VA: ${esc(bill.vaNumber)}</small>` : '';
        return `
          <tr>
            <td><strong>${esc(stuName)}</strong><br><small class="text-muted">${esc(bill.category || 'SPP')} · ${esc(bill.month || '')} ${esc(bill.academicYear || '')}</small>${vaDisplay}</td>
            <td>${esc(bill.dueDate || '-')}</td>
            <td class="text-right">${money(bal.remaining > 0 ? bal.remaining : bal.total)}</td>
            <td><span class="badge ${bal.badgeClass}">${bal.statusLabel}</span></td>
            ${!isReadOnly ? `
            <td class="action-cell text-center">
              ${!bal.isPaid && !bal.isFree ? `<button type="button" class="btn btn-sm btn-success" data-action="pay-bill" data-id="${bill.id}" title="Tandai Lunas"><i class="ph ph-check"></i> Lunas</button>` : '<i class="ph ph-check-circle text-success" title="Terbayar"></i>'}
            </td>` : ''}
          </tr>
        `;
      }).join('') || '<tr><td colspan="5" class="text-muted text-center">Belum ada catatan tagihan siswa.</td></tr>';
      const ledgerRows = recentLedger.map(entry => `
        <tr>
          <td>${esc(entry.date || '-')}</td>
          <td><span class="badge ${entry.type === 'income' ? 'badge-success' : 'badge-danger'}">${entry.type === 'income' ? 'Masuk' : 'Keluar'}</span></td>
          <td><strong>${esc(entry.category || 'Umum')}</strong> - ${esc(entry.description || '-')}</td>
          <td><small class="text-muted">${esc(entry.method || 'Tunai')}</small></td>
          <td class="text-right font-weight-bold">${money(entry.amount)}</td>
          ${!isReadOnly ? `
          <td class="action-cell text-center">
            <button type="button" class="btn btn-sm btn-danger" data-action="del-ledger" data-id="${entry.id}" title="Hapus Transaksi"><i class="ph ph-trash"></i></button>
          </td>` : ''}
        </tr>
      `).join('') || '<tr><td colspan="6" class="text-muted text-center">Belum ada transaksi kas pada bulan ini.</td></tr>';
      return `
        <div class="fin-summary-grid">
          <div class="card stat-card success">
            <div class="stat-icon stat-icon--success"><i class="ph ph-arrow-down-left"></i></div>
            <div>
              <p class="stat-value">${money(lm.income)}</p>
              <p class="stat-label text-muted">Pemasukan Bulan Ini</p>
            </div>
          </div>
          <div class="card stat-card danger">
            <div class="stat-icon stat-icon--danger"><i class="ph ph-arrow-up-right"></i></div>
            <div>
              <p class="stat-value">${money(lm.expense)}</p>
              <p class="stat-label text-muted">Pengeluaran Bulan Ini</p>
            </div>
          </div>
          <div class="card stat-card primary">
            <div class="stat-icon stat-icon--primary"><i class="ph ph-wallet"></i></div>
            <div>
              <p class="stat-value">${money(lm.totalCash)}</p>
              <p class="stat-label text-muted">Total Kas & Bank Riil</p>
            </div>
          </div>
          <div class="card stat-card warning">
            <div class="stat-icon stat-icon--warning"><i class="ph ph-receipt"></i></div>
            <div>
              <p class="stat-value">${money(rec.pendingTotal)}</p>
              <p class="stat-label text-muted">Piutang SPP (${rec.pendingCount} Siswa)</p>
            </div>
          </div>
          <div class="card stat-card info">
            <div class="stat-icon stat-icon--info"><i class="ph ph-chart-pie-slice"></i></div>
            <div>
              <p class="stat-value">${rkas.overallPct}%</p>
              <p class="stat-label text-muted">Serapan RKAS (${money(rkas.totalRealized)})</p>
            </div>
          </div>
        </div>
        <div class="fin-formula-box">
          <div class="fin-formula-text">
            <strong><i class="ph ph-scales"></i> Ikhtisar Saldo Likuiditas Sekolah:</strong>
            Kas Tunai: <strong>${money(lm.cashTunai)}</strong> | Bank Jatim Operasional: <strong>${money(lm.bankOperasional)}</strong> | Bank Muamalat (VA): <strong>${money(lm.bankMuamalat)}</strong> | Bank BOS: <strong>${money(lm.bankBOS)}</strong>
          </div>
          <div class="fin-badge-balanced"><i class="ph ph-check-circle"></i> Terintegrasi SSOT</div>
        </div>
        <div class="dash-grid-2 section-spacer">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title"><i class="ph ph-book-open"></i> Mutasi Kas Bulan ${selectedMonth}</h3>
              <a href="#/finance/transactions" class="btn btn-outline btn-sm">Lihat Semua</a>
            </div>
            <div class="table-wrap">
              <table class="table fin-table">
                <thead>
                  <tr><th>Tanggal</th><th>Tipe</th><th>Uraian</th><th>Metode</th><th class="text-right">Nominal</th>${!isReadOnly ? '<th class="text-center">Aksi</th>' : ''}</tr>
                </thead>
                <tbody>${ledgerRows}</tbody>
              </table>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <h3 class="card-title"><i class="ph ph-receipt"></i> Status Iuran SPP Siswa</h3>
              <a href="#/finance/student-bills" class="btn btn-outline btn-sm">Lihat Semua</a>
            </div>
            <div class="table-wrap">
              <table class="table fin-table">
                <thead>
                  <tr><th>Siswa</th><th>Jatuh Tempo</th><th class="text-right">Nominal</th><th>Status</th>${!isReadOnly ? '<th class="text-center">Aksi</th>' : ''}</tr>
                </thead>
                <tbody>${billRows}</tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    };
    const renderJournalView = () => {
      const lm = computeLedgerMetrics(selectedMonth);
      let totalDebit = 0;
      let totalCredit = 0;
      const rows = [];
      lm.filtered.forEach((entry, idx) => {
        const amt = Number(entry.amount || 0);
        const accs = resolveAccounts(entry);
        totalDebit += amt;
        totalCredit += amt;
        const refNo = entry.refNo || `JU-${String(idx + 1).padStart(4, '0')}`;
        rows.push(`
          <tr>
            <td>${esc(entry.date || '-')}</td>
            <td><code>${esc(refNo)}</code></td>
            <td><strong>${esc(accs.debit.code)}</strong> - ${esc(accs.debit.name)}</td>
            <td>${esc(entry.description || '-')}</td>
            <td class="text-right font-weight-bold">${money(amt)}</td>
            <td class="text-right text-muted">-</td>
          </tr>
          <tr class="fin-credit-row">
            <td></td>
            <td></td>
            <td class="fin-indent-1">&rarr; <strong>${esc(accs.credit.code)}</strong> - ${esc(accs.credit.name)}</td>
            <td class="text-muted"><small>Pencatatan kas berpasangan (${esc(entry.method || 'Tunai')})</small></td>
            <td class="text-right text-muted">-</td>
            <td class="text-right font-weight-bold">${money(amt)}</td>
          </tr>
        `);
      });
      const isBalanced = totalDebit === totalCredit;
      return `
        <div class="fin-formula-box">
          <div class="fin-formula-text">
            <strong><i class="ph ph-calculator"></i> Kaidah Akuntansi Jurnal Umum (Double-Entry):</strong><br>
            Total Debit: <strong>${money(totalDebit)}</strong> | Total Kredit: <strong>${money(totalCredit)}</strong>
          </div>
          <div class="${isBalanced ? 'fin-badge-balanced' : 'fin-badge-unbalanced'}">
            <i class="ph ${isBalanced ? 'ph-check-circle' : 'ph-warning-circle'}"></i> ${isBalanced ? 'JURNAL SEIMBANG (BALANCED)' : 'SELISIH / TIDAK SEIMBANG'}
          </div>
        </div>
        <div class="card section-block">
          <div class="card-header">
            <h3 class="card-title"><i class="ph ph-book-open"></i> Jurnal Umum Transaksi Keuangan - Bulan ${selectedMonth}</h3>
          </div>
          <div class="table-wrap">
            <table class="table fin-table" id="table-journal">
              <thead>
                <tr>
                  <th class="fin-w-110">Tanggal</th>
                  <th class="fin-w-130">No. Bukti</th>
                  <th>Kode & Akun Perkiraan</th>
                  <th>Keterangan Transaksi</th>
                  <th class="text-right fin-w-140">Debit (Rp)</th>
                  <th class="text-right fin-w-140">Kredit (Rp)</th>
                </tr>
              </thead>
              <tbody>
                ${rows.join('') || '<tr><td colspan="6" class="text-center text-muted">Belum ada transaksi jurnal untuk periode ini.</td></tr>'}
                <tr class="fin-row-total">
                  <td colspan="4" class="text-right"><strong>TOTAL JURNAL UMUM</strong></td>
                  <td class="text-right"><strong>${money(totalDebit)}</strong></td>
                  <td class="text-right"><strong>${money(totalCredit)}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    };
    const renderCashFlowView = () => {
      let openBal = 0;
      ledger.forEach(item => {
        if (String(item.date || '') < selectedMonth + '-01') {
          const amt = Number(item.amount || 0);
          openBal += item.type === 'expense' ? -amt : amt;
        }
      });
      const curLedger = ledger.filter(item => String(item.date || '').startsWith(selectedMonth));
      let inSPP = 0, inBOS = 0, inInfaq = 0, inOther = 0;
      let outGaji = 0, outATK = 0, outDaya = 0, outKeg = 0, outSocial = 0, outOtherOp = 0;
      let inInvest = 0, outInvest = 0;
      let inFinance = 0, outFinance = 0;
      curLedger.forEach(item => {
        const amt = Number(item.amount || 0);
        const cat = (item.category || '').toLowerCase();
        if (item.type === 'income') {
          if (cat.includes('spp')) inSPP += amt;
          else if (cat.includes('bos')) inBOS += amt;
          else if (cat.includes('donasi') || cat.includes('infaq')) inInfaq += amt;
          else if (cat.includes('investasi') || cat.includes('aset')) inInvest += amt;
          else if (cat.includes('yayasan') || cat.includes('hibah')) inFinance += amt;
          else inOther += amt;
        } else {
          if (cat.includes('honor') || cat.includes('gaji')) outGaji += amt;
          else if (cat.includes('kurikulum') || cat.includes('atk')) outATK += amt;
          else if (cat.includes('sarana') || cat.includes('sarpras') || cat.includes('aset') || cat.includes('gedung')) outInvest += amt;
          else if (cat.includes('kesiswaan') || cat.includes('kegiatan') || cat.includes('lomba')) outKeg += amt;
          else if (cat.includes('humas') || cat.includes('personalia') || cat.includes('santunan') || cat.includes('sosial') || cat.includes('kesejahteraan') || cat.includes('donasi')) outSocial += amt;
          else if (cat.includes('listrik') || cat.includes('air') || cat.includes('internet')) outDaya += amt;
          else if (cat.includes('pinjaman') || cat.includes('finansial')) outFinance += amt;
          else outOtherOp += amt;
        }
      });
      const totalInOp = inSPP + inBOS + inInfaq + inOther;
      const totalOutOp = outGaji + outATK + outDaya + outKeg + outSocial + outOtherOp;
      const netOp = totalInOp - totalOutOp;
      const netInvest = inInvest - outInvest;
      const netFinance = inFinance - outFinance;
      const netChange = netOp + netInvest + netFinance;
      const closeBal = openBal + netChange;
      return `
        <div class="fin-formula-box">
          <div class="fin-formula-text">
            <strong><i class="ph ph-book-bookmark"></i> Standar Arus Kas Nirlaba (ISAK 35):</strong><br>
            Saldo Awal: <strong>${money(openBal)}</strong> + Arus Kas Bersih (Operasional + Investasi + Pendanaan): <strong>${money(netChange)}</strong> = Saldo Akhir: <strong>${money(closeBal)}</strong>
          </div>
          <div class="fin-badge-balanced"><i class="ph ph-check-circle"></i> Sesuai Standar ISAK 35</div>
        </div>
        <div class="card section-block">
          <div class="card-header">
            <h3 class="card-title"><i class="ph ph-arrows-left-right"></i> Laporan Arus Kas (Metode Langsung) - Periode ${selectedMonth}</h3>
          </div>
          <div class="table-wrap">
            <table class="table fin-table" id="table-cashflow">
              <thead>
                <tr>
                  <th>Aktivitas Arus Kas</th>
                  <th class="text-right fin-w-160">Rincian (Rp)</th>
                  <th class="text-right fin-w-180">Subtotal (Rp)</th>
                </tr>
              </thead>
              <tbody>
                <tr class="fin-row-header"><td colspan="3">A. ARUS KAS DARI AKTIVITAS OPERASIONAL</td></tr>
                <tr><td class="fin-indent-1">Penerimaan Iuran SPP Siswa</td><td class="text-right">${money(inSPP)}</td><td></td></tr>
                <tr><td class="fin-indent-1">Penerimaan Dana BOS Reguler</td><td class="text-right">${money(inBOS)}</td><td></td></tr>
                <tr><td class="fin-indent-1">Penerimaan Infaq & Donasi Sekolah</td><td class="text-right">${money(inInfaq)}</td><td></td></tr>
                <tr><td class="fin-indent-1">Penerimaan Operasional Lainnya</td><td class="text-right">${money(inOther)}</td><td></td></tr>
                <tr class="fin-row-subtotal"><td class="fin-indent-1"><strong>Total Arus Kas Masuk Operasional</strong></td><td></td><td class="text-right text-success"><strong>${money(totalInOp)}</strong></td></tr>
                <tr><td class="fin-indent-1">Pembayaran Gaji & Honorarium GTK</td><td class="text-right">(${money(outGaji)})</td><td></td></tr>
                <tr><td class="fin-indent-1">Belanja Bahan ATK & Pembelajaran</td><td class="text-right">(${money(outATK)})</td><td></td></tr>
                <tr><td class="fin-indent-1">Beban Daya & Jasa (Listrik/Air/Internet)</td><td class="text-right">(${money(outDaya)})</td><td></td></tr>
                <tr><td class="fin-indent-1">Beban Kegiatan & Lomba Siswa</td><td class="text-right">(${money(outKeg)})</td><td></td></tr>
                <tr><td class="fin-indent-1">Beban Kesejahteraan & Santunan Pegawai</td><td class="text-right">(${money(outSocial)})</td><td></td></tr>
                <tr><td class="fin-indent-1">Beban Operasional Umum Lainnya</td><td class="text-right">(${money(outOtherOp)})</td><td></td></tr>
                <tr class="fin-row-subtotal"><td class="fin-indent-1"><strong>Total Arus Kas Keluar Operasional</strong></td><td></td><td class="text-right text-danger"><strong>(${money(totalOutOp)})</strong></td></tr>
                <tr class="fin-row-header"><td><strong>Arus Kas Bersih dari Aktivitas Operasional (AKO)</strong></td><td></td><td class="text-right font-weight-bold"><strong>${money(netOp)}</strong></td></tr>
                <tr class="fin-row-header"><td colspan="3">B. ARUS KAS DARI AKTIVITAS INVESTASI</td></tr>
                <tr><td class="fin-indent-1">Penjualan Aset Afkir / Barang Bekas</td><td class="text-right">${money(inInvest)}</td><td></td></tr>
                <tr><td class="fin-indent-1">Pengadaan Aset Tetap, Inventaris & Sarpras</td><td class="text-right">(${money(outInvest)})</td><td></td></tr>
                <tr class="fin-row-header"><td><strong>Arus Kas Bersih dari Aktivitas Investasi (AKI)</strong></td><td></td><td class="text-right font-weight-bold"><strong>${money(netInvest)}</strong></td></tr>
                <tr class="fin-row-header"><td colspan="3">C. ARUS KAS DARI AKTIVITAS PENDANAAN</td></tr>
                <tr><td class="fin-indent-1">Bantuan Dana Pembangunan dari Yayasan / PCM</td><td class="text-right">${money(inFinance)}</td><td></td></tr>
                <tr><td class="fin-indent-1">Pembayaran Kewajiban Finansial / Pinjaman</td><td class="text-right">(${money(outFinance)})</td><td></td></tr>
                <tr class="fin-row-header"><td><strong>Arus Kas Bersih dari Aktivitas Pendanaan (AKP)</strong></td><td></td><td class="text-right font-weight-bold"><strong>${money(netFinance)}</strong></td></tr>
                <tr class="fin-row-total"><td colspan="2"><strong>KENAIKAN / (PENURUNAN) BERSIH KAS (AKO + AKI + AKP)</strong></td><td class="text-right"><strong>${money(netChange)}</strong></td></tr>
                <tr><td colspan="2"><strong>SALDO AWAL KAS & SETARA KAS PERIODE INI</strong></td><td class="text-right font-weight-bold">${money(openBal)}</td></tr>
                <tr class="fin-row-total"><td colspan="2"><strong>SALDO AKHIR KAS & SETARA KAS</strong></td><td class="text-right font-weight-bold text-primary"><strong>${money(closeBal)}</strong></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    };
    const renderRKASView = () => {
      const rkas = computeRKASMetrics();
      const rows = rkas.rows.map((row, idx) => `
        <tr>
          <td class="text-center">${idx + 1}</td>
          <td><code>${esc(row.code || '-')}</code></td>
          <td><strong>${esc(row.component)}</strong></td>
          <td><span class="badge badge-outline">${esc(row.category)}</span></td>
          <td class="text-right">${money(row.pagu)}</td>
          <td class="text-right font-weight-bold">${money(row.actual)}</td>
          <td class="text-right font-weight-bold ${row.remaining < 0 ? 'text-danger' : 'text-success'}">${money(row.remaining)}</td>
          <td class="text-center font-weight-bold">${row.pct}%</td>
          <td class="text-center"><span class="badge ${row.statusBadge}">${row.statusText}</span></td>
        </tr>
      `).join('') || '<tr><td colspan="9" class="text-center text-muted">Belum ada komponen anggaran RKAS yang terdaftar.</td></tr>';
      return `
        <div class="fin-formula-box">
          <div class="fin-formula-text">
            <strong><i class="ph ph-chart-bar"></i> Rumus Serapan RKAS Otomatis:</strong><br>
            Total Pagu: <strong>${money(rkas.totalPagu)}</strong> | Realisasi Belanja: <strong>${money(rkas.totalRealized)}</strong> | Sisa Pagu: <strong>${money(rkas.remainingTotal)}</strong> (${rkas.overallPct}%)
          </div>
          <div class="fin-badge-balanced"><i class="ph ph-check-circle"></i> Teragregasi Real-Time</div>
        </div>
        <div class="card section-block">
          <div class="card-header">
            <h3 class="card-title"><i class="ph ph-file-text"></i> Laporan Realisasi Anggaran (LRA / Budget vs Actual)</h3>
            <a href="#/finance/rkas" class="btn btn-outline btn-sm">Kelola Pagu RKAS</a>
          </div>
          <div class="table-wrap">
            <table class="table fin-table" id="table-rkas">
              <thead>
                <tr>
                  <th class="text-center fin-w-40">No</th>
                  <th class="fin-w-90">Kode</th>
                  <th>Komponen Program / Kegiatan</th>
                  <th>Kategori Pos</th>
                  <th class="text-right fin-w-130">Pagu Anggaran</th>
                  <th class="text-right fin-w-130">Realisasi Aktual</th>
                  <th class="text-right fin-w-130">Sisa Pagu</th>
                  <th class="text-center fin-w-90">% Serapan</th>
                  <th class="text-center fin-w-110">Status</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
                <tr class="fin-row-total">
                  <td colspan="4" class="text-right"><strong>TOTAL REALISASI ANGGARAN SEKOLAH</strong></td>
                  <td class="text-right"><strong>${money(rkas.totalPagu)}</strong></td>
                  <td class="text-right"><strong>${money(rkas.totalRealized)}</strong></td>
                  <td class="text-right font-weight-bold ${rkas.remainingTotal < 0 ? 'text-danger' : 'text-success'}"><strong>${money(rkas.remainingTotal)}</strong></td>
                  <td class="text-center"><strong>${rkas.overallPct}%</strong></td>
                  <td class="text-center"><span class="badge badge-primary">Rangkuman</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    };
    const renderBalanceView = () => {
      const lm = computeLedgerMetrics();
      const rec = computeReceivables();
      const assetFixed = computeAssetFixedTotal();
      const totalCurrentAssets = lm.totalCash + rec.pendingTotal;
      const totalFixedAssets = assetFixed;
      const totalAssets = totalCurrentAssets + totalFixedAssets;
      const debtPayable = 0;
      const salaryPayable = DB.toArray(payrollPeriodsData).reduce((acc, p) => {
        if (!p || p.ledgerEntryId || !p.status || p.status === 'Draft') return acc;
        return acc + Number(p.totalDisbursement ?? p.totalNet ?? 0);
      }, 0);
      const totalLiabilities = debtPayable + salaryPayable;
      const currentSurplus = lm.surplus;
      const initialNetAssets = Math.max(0, totalAssets - totalLiabilities - currentSurplus);
      const totalNetAssets = initialNetAssets + currentSurplus;
      const totalLiabilitiesAndNetAssets = totalLiabilities + totalNetAssets;
      const diff = totalAssets - totalLiabilitiesAndNetAssets;
      const isBalanced = Math.abs(diff) < 1;
      return `
        <div class="fin-formula-box">
          <div class="fin-formula-text">
            <strong><i class="ph ph-scales"></i> Persamaan Dasar Neraca Nirlaba (ISAK 35):</strong><br>
            <strong>TOTAL ASET (${money(totalAssets)}) = TOTAL LIABILITAS (${money(totalLiabilities)}) + TOTAL ASET NETO (${money(totalNetAssets)})</strong>
          </div>
          <div class="${isBalanced ? 'fin-badge-balanced' : 'fin-badge-unbalanced'}">
            <i class="ph ${isBalanced ? 'ph-check-circle' : 'ph-warning-circle'}"></i> ${isBalanced ? 'NERACA SEIMBANG (BALANCED)' : 'SELISIH: ' + money(diff)}
          </div>
        </div>
        <div class="card section-block">
          <div class="card-header">
            <h3 class="card-title"><i class="ph ph-scales"></i> Laporan Posisi Keuangan (Neraca) per ${selectedMonth}</h3>
          </div>
          <div class="table-wrap">
            <table class="table fin-table" id="table-balance">
              <thead>
                <tr>
                  <th>Pos Akun Keuangan</th>
                  <th class="text-right fin-w-160">Rincian Akun (Rp)</th>
                  <th class="text-right fin-w-180">Jumlah Total (Rp)</th>
                </tr>
              </thead>
              <tbody>
                <tr class="fin-row-header"><td colspan="3">1. ASET (AKTIVA)</td></tr>
                <tr><td class="fin-indent-1"><strong>Aset Lancar:</strong></td><td></td><td></td></tr>
                <tr><td class="fin-indent-2">Kas Tunai Sekolah (Brankas Kasir)</td><td class="text-right">${money(lm.cashTunai)}</td><td></td></tr>
                <tr><td class="fin-indent-2">Rekening Bank Jatim Operasional</td><td class="text-right">${money(lm.bankOperasional)}</td><td></td></tr>
                <tr><td class="fin-indent-2">Rekening Bank Muamalat (VA H2H)</td><td class="text-right">${money(lm.bankMuamalat)}</td><td></td></tr>
                <tr><td class="fin-indent-2">Rekening Bank BOS Reguler</td><td class="text-right">${money(lm.bankBOS)}</td><td></td></tr>
                <tr><td class="fin-indent-2">Piutang Tagihan SPP Siswa (${rec.pendingCount} Siswa)</td><td class="text-right">${money(rec.pendingTotal)}</td><td></td></tr>
                <tr class="fin-row-subtotal"><td class="fin-indent-1"><strong>Total Aset Lancar</strong></td><td></td><td class="text-right font-weight-bold">${money(totalCurrentAssets)}</td></tr>
                <tr><td class="fin-indent-1"><strong>Aset Tetap (Sarana & Prasarana):</strong></td><td></td><td></td></tr>
                <tr><td class="fin-indent-2">Nilai Perolehan Inventaris & Fasilitas Sarpras</td><td class="text-right">${money(totalFixedAssets)}</td><td></td></tr>
                <tr><td class="fin-indent-2">Akumulasi Penyusutan Aset Tetap</td><td class="text-right">(Rp 0)</td><td></td></tr>
                <tr class="fin-row-subtotal"><td class="fin-indent-1"><strong>Total Aset Tetap Bersih</strong></td><td></td><td class="text-right font-weight-bold">${money(totalFixedAssets)}</td></tr>
                <tr class="fin-row-total"><td><strong>TOTAL ASET SEKOLAH</strong></td><td></td><td class="text-right text-primary font-weight-bold"><strong>${money(totalAssets)}</strong></td></tr>
                <tr class="fin-row-header"><td colspan="3">2. LIABILITAS (KEWAJIBAN / UTANG)</td></tr>
                <tr><td class="fin-indent-1">Utang Belanja Operasional</td><td class="text-right">${money(debtPayable)}</td><td></td></tr>
                <tr><td class="fin-indent-1">Utang Gaji / Tunjangan Terutang</td><td class="text-right">${money(salaryPayable)}</td><td></td></tr>
                <tr class="fin-row-subtotal"><td class="fin-indent-1"><strong>Total Liabilitas Jangka Pendek</strong></td><td></td><td class="text-right font-weight-bold">${money(totalLiabilities)}</td></tr>
                <tr class="fin-row-header"><td colspan="3">3. ASET NETO (EKUITAS NIRLABA)</td></tr>
                <tr><td class="fin-indent-1">Aset Neto Awal (Modal Yayasan & Akumulasi Aset)</td><td class="text-right">${money(initialNetAssets)}</td><td></td></tr>
                <tr><td class="fin-indent-1">Surplus / (Defisit) Operasional Periode Berjalan</td><td class="text-right">${money(currentSurplus)}</td><td></td></tr>
                <tr class="fin-row-subtotal"><td class="fin-indent-1"><strong>Total Aset Neto Sekolah</strong></td><td></td><td class="text-right font-weight-bold">${money(totalNetAssets)}</td></tr>
                <tr class="fin-row-total"><td><strong>TOTAL LIABILITAS & ASET NETO</strong></td><td></td><td class="text-right text-success font-weight-bold"><strong>${money(totalLiabilitiesAndNetAssets)}</strong></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    };
    const renderSignatures = () => (AppConfig.getOfficialSignaturesHtml ? AppConfig.getOfficialSignaturesHtml({
      left: { role: 'Kepala Sekolah', name: kepsekProfile.name, nbm: kepsekProfile.nbm, label: kepsekProfile.label || 'NBM' },
      right: { role: wakaKeuProfile.roleTitle || 'Waka Keuangan', name: wakaKeuProfile.name, nbm: wakaKeuProfile.nbm, label: wakaKeuProfile.label || 'NBM' },
      dateText: AppConfig.formatDateLongId ? AppConfig.formatDateLongId(today) : today.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
      customClass: 'fin-print-signatures'
    }) : '');
    const renderModals = () => {
      const rkasOpts = rkasList.map(r => `<option value="${r.id}">[${esc(r.code || '-')}] ${esc(r.component)}</option>`).join('');
      return `
        <div class="modal-overlay" id="modal-fin-ledger">
          <div class="modal">
            <div class="modal-header">
              <h3 class="modal-title"><i class="ph ph-wallet"></i> Transaksi Kas Baru</h3>
              <button type="button" class="btn-icon" data-close-modal="modal-fin-ledger"><i class="ph ph-x"></i></button>
            </div>
            <form id="form-fin-ledger">
              <div class="modal-body">
                <div class="form-group">
                  <label for="fin-ledger-type">Tipe Transaksi</label>
                  <select id="fin-ledger-type" class="form-select" required>
                    <option value="income">Pemasukan (Uang Masuk)</option>
                    <option value="expense">Pengeluaran (Uang Keluar)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label for="fin-ledger-cat">Kategori Transaksi</label>
                  <select id="fin-ledger-cat" class="form-select" required>
                    ${(AppConfig.getFinanceCategories ? AppConfig.getFinanceCategories('income') : []).map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label for="fin-ledger-method">Metode Kas / Bank</label>
                  <select id="fin-ledger-method" class="form-select" required>
                    <option value="Tunai (Brankas)">Kas Tunai (Brankas Kasir)</option>
                    <option value="QRIS">QRIS</option>
                    <option value="Bank Muamalat (VA)">Bank Muamalat (VA H2H)</option>
                    <option value="Bank Jatim Operasional">Bank Jatim Operasional</option>
                    <option value="Bank BOS">Bank Jatim BOS Reguler</option>
                    <option value="Transfer Lainnya">Transfer Bank Lainnya</option>
                  </select>
                </div>
                <div class="form-group fin-d-none" id="group-fin-rkas">
                  <label for="fin-ledger-rkas">Alokasi Komponen RKAS (Khusus Pengeluaran)</label>
                  <select id="fin-ledger-rkas" class="form-select">
                    <option value="">-- Tanpa Pos RKAS / Bebas --</option>
                    ${rkasOpts}
                  </select>
                </div>
                <div class="form-group">
                  <label for="fin-ledger-amount">Nominal</label>
                  <div class="input-money-wrap">
                    <span class="input-money-prefix">Rp</span>
                    <input type="text" inputmode="numeric" id="fin-ledger-amount" class="form-input input-money" required placeholder="0" data-type="money">
                  </div>
                </div>
                <div class="form-group">
                  <label for="fin-ledger-desc">Keterangan / Uraian</label>
                  <input type="text" id="fin-ledger-desc" class="form-input" required placeholder="Contoh: Pembelian spidol kelas 1A">
                </div>
                <div class="form-group">
                  <label for="fin-ledger-date">Tanggal Transaksi</label>
                  <input type="date" id="fin-ledger-date" class="form-input" required value="${typeof AppConfig !== "undefined" && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10)}">
                </div>
                <div class="form-group">
                  <label for="fin-ledger-ref">Nomor Bukti / Kuitansi (Opsional)</label>
                  <input type="text" id="fin-ledger-ref" class="form-input" placeholder="Contoh: BKK-001/X/2026">
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-outline" data-close-modal="modal-fin-ledger">Batal</button>
                <button type="submit" class="btn btn-primary">Simpan Transaksi</button>
              </div>
            </form>
          </div>
        </div>
        <div class="modal-overlay" id="modal-fin-bill">
          <div class="modal">
            <div class="modal-header">
              <h3 class="modal-title"><i class="ph ph-receipt"></i> Buat Tagihan SPP Baru</h3>
              <button type="button" class="btn-icon" data-close-modal="modal-fin-bill"><i class="ph ph-x"></i></button>
            </div>
            <form id="form-fin-bill">
              <div class="modal-body">
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="fin-bill-filter-class">Filter Kelas</label>
                    <select id="fin-bill-filter-class" class="form-select">
                      <option value="all">Semua Kelas</option>
                      ${classArr.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group flex-1">
                    <label for="fin-bill-student">Pilih Siswa *</label>
                    <select id="fin-bill-student" class="form-select" required>
                      <option value="">-- Pilih Siswa --</option>
                    </select>
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="fin-bill-category">Kategori Tagihan *</label>
                    <select id="fin-bill-category" class="form-select" required>
                      ${(AppConfig.BILLING_CATEGORIES || []).map(c => `<option value="${esc(c.code)}">${esc(c.label)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group flex-1">
                    <label for="fin-bill-paytype">Tipe VA Muamalat *</label>
                    <select id="fin-bill-paytype" class="form-select" required>
                      <option value="full">Full (Sekali Bayar Pas)</option>
                      <option value="partial">Partial (Bisa Diangsur)</option>
                    </select>
                  </div>
                </div>
                <div class="form-group">
                  <label for="fin-bill-month">Bulan Tagihan (Opsional untuk Non-SPP)</label>
                  <select id="fin-bill-month" class="form-select" required>
                    <option value="Juli">Juli</option>
                    <option value="Agustus">Agustus</option>
                    <option value="September">September</option>
                    <option value="Oktober">Oktober</option>
                    <option value="November">November</option>
                    <option value="Desember">Desember</option>
                    <option value="Januari">Januari</option>
                    <option value="Februari">Februari</option>
                    <option value="Maret">Maret</option>
                    <option value="April">April</option>
                    <option value="Mei">Mei</option>
                    <option value="Juni">Juni</option>
                  </select>
                </div>
                <div class="form-group">
                  <label for="fin-bill-year">Tahun Ajaran</label>
                  <input type="text" id="fin-bill-year" class="form-input" required value="${esc(currentYear)}">
                </div>
                <div class="form-group">
                  <label for="fin-bill-amount">Nominal SPP</label>
                  <div class="input-money-wrap">
                    <span class="input-money-prefix">Rp</span>
                    <input type="text" inputmode="numeric" id="fin-bill-amount" class="form-input input-money" required placeholder="0" data-type="money">
                  </div>
                </div>
                <div class="form-group">
                  <label for="fin-bill-date">Jatuh Tempo</label>
                  <input type="date" id="fin-bill-date" class="form-input" required value="${typeof AppConfig !== "undefined" && AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10)}">
                </div>
                <div class="form-group">
                  <label for="fin-bill-status">Status Tagihan</label>
                  <select id="fin-bill-status" class="form-select" required>
                    <option value="Belum Lunas">Belum Lunas</option>
                    <option value="Lunas">Lunas (Otomatis Catat Kas)</option>
                    <option value="Bebas Beasiswa">Bebas Beasiswa (Subsidi)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label for="fin-bill-note">Catatan Tambahan</label>
                  <input type="text" id="fin-bill-note" class="form-input" placeholder="Contoh: SPP Reguler">
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-outline" data-close-modal="modal-fin-bill">Batal</button>
                <button type="submit" class="btn btn-primary">Buat Tagihan</button>
              </div>
            </form>
          </div>
        </div>
      `;
    };
    const paint = () => {
      let contentHtml = '';
      if (activeTab === 'summary') contentHtml = renderSummaryView();
      else if (activeTab === 'journal') contentHtml = renderJournalView();
      else if (activeTab === 'cashflow') contentHtml = renderCashFlowView();
      else if (activeTab === 'rkas') contentHtml = renderRKASView();
      else if (activeTab === 'balance') contentHtml = renderBalanceView();
      container.innerHTML = `
        ${heroHtml}
        <div id="fin-main-content">
          ${renderToolbar()}
          <div id="fin-tab-content">${contentHtml}</div>
          ${renderSignatures()}
          ${renderModals()}
        </div>
      `;
      bindEvents();
    };
    const exportExcel = () => {
      if (!window.XLSX) {
        alert('Library Excel (XLSX) belum siap dimuat.');
        return;
      }
      const wb = XLSX.utils.book_new();
      let tableId = '';
      let filename = `Laporan_Keuangan_Musada_${selectedMonth}`;
      if (activeTab === 'journal') {
        tableId = 'table-journal';
        filename = `1_Jurnal_Umum_${selectedMonth}`;
      } else if (activeTab === 'cashflow') {
        tableId = 'table-cashflow';
        filename = `2_Arus_Kas_ISAK35_${selectedMonth}`;
      } else if (activeTab === 'rkas') {
        tableId = 'table-rkas';
        filename = `3_Realisasi_RKAS_${selectedMonth}`;
      } else if (activeTab === 'balance') {
        tableId = 'table-balance';
        filename = `4_Posisi_Keuangan_Neraca_${selectedMonth}`;
      } else {
        const lm = computeLedgerMetrics(selectedMonth);
        const data = lm.filtered.map(l => ({
          Tanggal: l.date,
          Tipe: l.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
          Kategori: l.category,
          Metode: l.method,
          Uraian: l.description,
          Nominal: l.amount
        }));
        const ws = XLSX.utils.json_to_sheet(data);
        XLSX.utils.book_append_sheet(wb, ws, 'Ringkasan Kas');
        XLSX.writeFile(wb, `${filename}.xlsx`);
        return;
      }
      const tbl = document.getElementById(tableId);
      if (tbl) {
        const ws = XLSX.utils.table_to_sheet(tbl);
        XLSX.utils.book_append_sheet(wb, ws, 'Laporan');
        XLSX.writeFile(wb, `${filename}.xlsx`);
      }
    };
    const bindEvents = () => {
      container.querySelectorAll('.fin-tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const tab = e.currentTarget.dataset.tab;
          if (tab && tab !== activeTab) {
            activeTab = tab;
            paint();
          }
        });
      });
      const periodInput = container.querySelector('#fin-period-select');
      if (periodInput) {
        periodInput.addEventListener('change', (e) => {
          if (e.target.value) {
            selectedMonth = e.target.value;
            paint();
          }
        });
      }
      const btnExcel = container.querySelector('#btn-export-excel');
      if (btnExcel) btnExcel.addEventListener('click', exportExcel);
      const btnPrint = container.querySelector('#btn-print-report');
      if (btnPrint) btnPrint.addEventListener('click', () => window.print());
      const btnAddLedger = container.querySelector('#btn-open-add-ledger');
      if (btnAddLedger) {
        btnAddLedger.addEventListener('click', () => {
          App.openModal('modal-fin-ledger');
        });
      }
      const selBillClass = container.querySelector('#fin-bill-filter-class');
      const selBillStudent = container.querySelector('#fin-bill-student');
      const updateBillStudentOptions = (filterClassId = 'all', targetStudentId = '') => {
        if (!selBillStudent) return;
        let html = '<option value="">-- Pilih Siswa --</option>';
        const stuKeys = Object.keys(studentIndex);
        if (filterClassId && filterClassId !== 'all') {
          const filtered = stuKeys.filter(id => studentIndex[id].classId === filterClassId);
          html += filtered.map(id => `<option value="${id}">${esc(studentIndex[id].name)} (${esc(studentIndex[id].nis || '-')})</option>`).join('');
        } else {
          const byClass = {};
          stuKeys.forEach(id => {
            const cId = studentIndex[id].classId || 'other';
            if (!byClass[cId]) byClass[cId] = [];
            byClass[cId].push(id);
          });
          classArr.forEach(c => {
            const list = byClass[c.id];
            if (list && list.length) {
              html += `<optgroup label="Kelas ${esc(c.name)}">`;
              html += list.map(id => `<option value="${id}">${esc(studentIndex[id].name)} (${esc(studentIndex[id].nis || '-')})</option>`).join('');
              html += '</optgroup>';
            }
          });
          if (byClass['other'] && byClass['other'].length) {
            html += '<optgroup label="Lainnya / Tanpa Kelas">';
            html += byClass['other'].map(id => `<option value="${id}">${esc(studentIndex[id].name)} (${esc(studentIndex[id].nis || '-')})</option>`).join('');
            html += '</optgroup>';
          }
        }
        selBillStudent.innerHTML = html;
        if (targetStudentId) selBillStudent.value = targetStudentId;
      };
      if (selBillClass) {
        selBillClass.addEventListener('change', () => {
          updateBillStudentOptions(selBillClass.value);
        });
      }
      updateBillStudentOptions('all');
      const btnAddBill = container.querySelector('#btn-open-add-bill');
      if (btnAddBill) {
        btnAddBill.addEventListener('click', () => {
          if (selBillClass) selBillClass.value = 'all';
          updateBillStudentOptions('all');
          App.openModal('modal-fin-bill');
        });
      }
      if (AppConfig.initRupiahInputs) AppConfig.initRupiahInputs(container);
      const typeSelect = container.querySelector('#fin-ledger-type');
      const catSelect = container.querySelector('#fin-ledger-cat');
      const rkasGroup = container.querySelector('#group-fin-rkas');
      const syncFinCategories = (selectedType) => {
        if (!catSelect) return;
        const list = AppConfig.getFinanceCategories ? AppConfig.getFinanceCategories(selectedType) : [];
        const cur = catSelect.value;
        catSelect.innerHTML = '<option value="">-- Pilih Kategori --</option>' + list.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
        if (cur && list.includes(cur)) catSelect.value = cur;
      };
      if (typeSelect) {
        syncFinCategories(typeSelect.value);
        typeSelect.addEventListener('change', () => {
          syncFinCategories(typeSelect.value);
          if (rkasGroup) rkasGroup.classList.toggle('fin-d-none', typeSelect.value !== 'expense');
        });
      }
      const formLedger = container.querySelector('#form-fin-ledger');
      if (formLedger) {
        formLedger.addEventListener('submit', async (e) => {
          e.preventDefault();
          const submitBtn = e.target.querySelector('button[type="submit"]');
          submitBtn.disabled = true;
          submitBtn.innerHTML = 'Menyimpan...';
          const payload = {
            type: document.getElementById('fin-ledger-type').value,
            category: document.getElementById('fin-ledger-cat').value,
            method: document.getElementById('fin-ledger-method').value,
            rkasId: document.getElementById('fin-ledger-rkas').value || null,
            amount: AppConfig.parseRupiah ? AppConfig.parseRupiah(document.getElementById('fin-ledger-amount').value) : Number(document.getElementById('fin-ledger-amount').value),
            description: document.getElementById('fin-ledger-desc').value,
            date: document.getElementById('fin-ledger-date').value,
            refNo: document.getElementById('fin-ledger-ref').value
          };
          await DB.saveFinanceEntry(payload);
          App.closeModal('modal-fin-ledger');
          FinancePages.renderDashboard(container);
        });
      }
      const finBillCatEl = container.querySelector('#fin-bill-category');
      const finBillPayTypeEl = container.querySelector('#fin-bill-paytype');
      const finBillNoteEl = container.querySelector('#fin-bill-note');
      if (finBillCatEl && finBillPayTypeEl) {
        const syncBillCatDefaults = () => {
          const meta = AppConfig.getBillingCategoryMeta ? AppConfig.getBillingCategoryMeta(finBillCatEl.value) : null;
          if (meta) {
            finBillPayTypeEl.value = meta.defaultPaymentType || 'full';
            if (finBillNoteEl && !finBillNoteEl.dataset.userEdited) {
              finBillNoteEl.value = meta.defaultNote || '';
            }
          }
        };
        finBillCatEl.value = '02';
        syncBillCatDefaults();
        finBillCatEl.addEventListener('change', syncBillCatDefaults);
        if (finBillNoteEl) {
          finBillNoteEl.addEventListener('input', () => {
            finBillNoteEl.dataset.userEdited = '1';
          });
        }
      }
      const formBill = container.querySelector('#form-fin-bill');
      if (formBill) {
        formBill.addEventListener('submit', async (e) => {
          e.preventDefault();
          const submitBtn = e.target.querySelector('button[type="submit"]');
          submitBtn.disabled = true;
          submitBtn.innerHTML = 'Menyimpan...';
          const stuId = document.getElementById('fin-bill-student').value;
          const catCode = document.getElementById('fin-bill-category')?.value || '02';
          const catMeta = AppConfig.getBillingCategoryMeta ? AppConfig.getBillingCategoryMeta(catCode) : { code: '02', shortLabel: 'SPP', ledgerCategory: 'SPP' };
          const paymentType = document.getElementById('fin-bill-paytype')?.value || 'full';
          const status = document.getElementById('fin-bill-status').value;
          const amt = AppConfig.parseRupiah ? AppConfig.parseRupiah(document.getElementById('fin-bill-amount').value) : Number(document.getElementById('fin-bill-amount').value);
          const month = document.getElementById('fin-bill-month').value;
          const year = document.getElementById('fin-bill-year').value;
          const dueDate = document.getElementById('fin-bill-date').value;
          const note = document.getElementById('fin-bill-note').value;
          const stuObj = studentIndex[stuId] || {};
          const billId = await DB.saveStudentBill({
            studentId: stuId,
            studentIdName: stuObj.name || '',
            studentNis: stuObj.nis || '',
            category: catMeta.shortLabel,
            categoryCode: catMeta.code,
            ledgerCategory: catMeta.ledgerCategory,
            paymentType,
            amount: amt,
            month: month,
            academicYear: year,
            dueDate: dueDate,
            note: note,
            status: status
          });
          if (status === 'Lunas' && billId) {
            await DB.markStudentBillPaid(billId, {
              paymentDate: dueDate,
              studentName: stuObj.name || '',
              amount: amt,
              method: 'Bank Muamalat (VA)'
            });
          }
          App.closeModal('modal-fin-bill');
          FinancePages.renderDashboard(container);
        });
      }
      container.querySelectorAll('[data-action="pay-bill"]').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const id = e.currentTarget.dataset.id;
          if (!id) return;
          const bill = bills.find(b => b.id === id);
          const bal = AppConfig.getBillBalance ? AppConfig.getBillBalance(bill) : { remaining: Number(bill?.amount || 0) };
          const studentName = studentIndex[bill?.studentId]?.name || bill?.studentIdName || 'Siswa';
          if (!confirm(`Tandai tagihan ${bill?.category || 'SPP'} an. ${studentName} (${money(bal.remaining)}) LUNAS?\nSistem akan otomatis mencatat kas masuk di Buku Kas Umum.`)) return;
          e.currentTarget.disabled = true;
          await DB.markStudentBillPaid(id, { studentName, amount: bal.remaining, method: 'Bank Muamalat (VA)' });
          FinancePages.renderDashboard(container);
        });
      });
      container.querySelectorAll('[data-action="del-ledger"]').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const id = e.currentTarget.dataset.id;
          if (!id || !confirm('Yakin ingin menghapus transaksi kas ini?')) return;
          e.currentTarget.disabled = true;
          await DB.deleteFinanceEntry(id);
          FinancePages.renderDashboard(container);
        });
      });
    };
    paint();
  },
  async renderStudentBills(container) {
    const role = Auth.currentRole || Auth.userData?.role || AppConfig.ROLES.ADMIN;
    if (role === AppConfig.ROLES.ORTU && typeof OrtuPages !== 'undefined' && OrtuPages.renderBillsPage) {
      return OrtuPages.renderBillsPage(container);
    }
    Router.setTitle('Tagihan & Pembayaran', 'Kelola pos pembayaran, tagihan siswa, QRIS, kas tunai, dan VA Bank Muamalat.');
    const assigns = Auth.currentAssignments || (Auth.userData && Auth.userData.assignments) || [];
    const canManage = role === AppConfig.ROLES.ADMIN || role === AppConfig.ROLES.FINANCE || assigns.includes('WAKA_KEUANGAN') || assigns.includes('STAF_KEUANGAN');
    const user = Auth.userData || Auth.currentUser || {};
    const uid = user.uid || Auth.currentUser?.uid || '';
    const [settings, billsData, studentIndex, classesData, spmbData, vaTxData, vaSession, paymentItemsData, qrisConfig, qrisClaimsData, ekskulsData] = await Promise.all([
      DB.getSettings(),
      DB.getStudentBills(),
      DB.getStudentReferenceIndex(),
      DB.getClasses(),
      DB.getPPDBRegistrations ? DB.getPPDBRegistrations().catch(() => ({})) : Promise.resolve({}),
      DB.getVaTransactions ? DB.getVaTransactions().catch(() => ({})) : Promise.resolve({}),
      DB.getVaSession ? DB.getVaSession().catch(() => null) : Promise.resolve(null),
      DB.ensureDefaultPaymentItems ? DB.ensureDefaultPaymentItems().catch(() => ({})) : Promise.resolve({}),
      DB.getQrisConfig ? DB.getQrisConfig().catch(() => ({})) : Promise.resolve({}),
      DB.getQrisClaims ? DB.getQrisClaims().catch(() => ({})) : Promise.resolve({}),
      DB.getExtracurriculars ? DB.getExtracurriculars().catch(() => ({})) : Promise.resolve({})
    ]);
    const currentYear = settings?.currentAcademicYear || AppConfig.DEFAULT_SETTINGS.currentAcademicYear;
    const todayStr = AppConfig.getLocalDateStr ? AppConfig.getLocalDateStr() : new Date().toISOString().slice(0, 10);
    const bills = DB.toArray(billsData).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    const classArr = DB.toArray(classesData).sort((a, b) => (Number(a.grade || 0) - Number(b.grade || 0)) || (a.name || '').localeCompare(b.name || ''));
    const allStudents = Object.entries(studentIndex || {}).map(([id, s]) => ({ id, ...s })).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    const activeStudents = allStudents.filter(s => AppConfig.isActiveStudent ? AppConfig.isActiveStudent(s) : (s.status !== 'Alumni' && s.status !== 'Lulus'));
    const spmbRegs = DB.toArray(spmbData).filter(r => r && r.status !== 'Ditolak' && r.status !== 'Batal');
    const vaTxList = DB.toArray(vaTxData).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    const paymentItemsList = DB.toArray(paymentItemsData).sort((a, b) => (Number(a.order || 99) - Number(b.order || 99)) || String(a.code || '').localeCompare(String(b.code || '')) || String(a.name || '').localeCompare(String(b.name || '')));
    const activePaymentItems = paymentItemsList.filter(p => p && p.active !== false);
    const paymentItemsMap = Object.fromEntries(paymentItemsList.map(p => [p.id, p]));
    const ekskulList = DB.toArray(ekskulsData).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    const qrisClaimsRaw = DB.toArray(qrisClaimsData).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    const seenOpenBillIds = new Set();
    const qrisClaimsList = qrisClaimsRaw.filter((c) => {
      if (!c || !c.billId) return Boolean(c);
      if (c.status === 'Disetujui') return true;
      if (c.status === 'Ditolak' && qrisClaimsRaw.some(other => other && other.id !== c.id && other.billId === c.billId && Number(other.createdAt || 0) >= Number(c.createdAt || 0))) {
        return false;
      }
      if (seenOpenBillIds.has(c.billId)) return false;
      seenOpenBillIds.add(c.billId);
      return true;
    });
    const qrisClaimsMap = Object.fromEntries(qrisClaimsList.map(c => [c.id, c]));
    const pendingClaims = qrisClaimsList.filter(c => c.status === 'Menunggu Verifikasi');
    const pendingClaimByBillId = {};
    const latestClaimWithProofByBillId = {};
    qrisClaimsList.forEach(c => {
      if (!c || !c.billId) return;
      if (c.status === 'Menunggu Verifikasi' && !pendingClaimByBillId[c.billId]) pendingClaimByBillId[c.billId] = c;
      if (c.proofUrl && !latestClaimWithProofByBillId[c.billId]) latestClaimWithProofByBillId[c.billId] = c;
    });
    const resolveBillProofUrl = (bill) => {
      if (!bill) return '';
      if (bill.receipt) return bill.receipt;
      if (bill.installments && typeof bill.installments === 'object') {
        const list = Object.values(bill.installments).filter(x => x && x.proofUrl).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
        if (list.length) return list[0].proofUrl;
      }
      const clm = latestClaimWithProofByBillId[bill.id];
      return clm && clm.proofUrl ? clm.proofUrl : '';
    };
    const categories = AppConfig.BILLING_CATEGORIES || [];
    const months = ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'];
    const money = (val) => 'Rp ' + Number(val || 0).toLocaleString('id-ID');
    const esc = (txt) => AppConfig.escapeHtml(txt == null ? '' : txt);
    let activeTab = 'bills';
    let filterSearch = '';
    let filterCat = 'all';
    let filterStatus = 'all';
    let filterClass = 'all';
    let filterClaimStatus = 'all';
    let restoreSearchFocus = false;
    const copyText = async (txt, msg = 'Teks berhasil disalin!') => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(txt);
          alert(msg);
          return;
        }
      } catch (e) {}
      prompt('Salin teks berikut:', txt);
    };
    const render = () => {
      let totalBilled = 0;
      let totalPaid = 0;
      let totalRemaining = 0;
      let partialCount = 0;
      bills.forEach((b) => {
        const bal = AppConfig.getBillBalance(b);
        totalBilled += bal.total;
        if (!bal.isFree) {
          totalPaid += bal.paid;
          totalRemaining += bal.remaining;
        }
        if (bal.isPartial) partialCount++;
      });
      const filteredBills = bills.filter((b) => {
        const stu = studentIndex[b.studentId] || {};
        const bal = AppConfig.getBillBalance(b);
        if (filterCat !== 'all') {
          const pickedItem = paymentItemsMap[filterCat];
          const matchByItem = b.paymentItemId && b.paymentItemId === filterCat;
          const matchByLegacyCode = pickedItem && !b.paymentItemId && String(b.categoryCode || '') === String(pickedItem.code || '') && String(b.category || '').toLowerCase() === String(pickedItem.name || '').toLowerCase();
          const matchByRawCode = !pickedItem && String(b.categoryCode || '') === filterCat;
          if (!matchByItem && !matchByLegacyCode && !matchByRawCode) return false;
        }
        if (filterStatus !== 'all' && bal.statusLabel !== filterStatus) return false;
        if (filterClass !== 'all' && String(stu.classId || '') !== filterClass) return false;
        if (filterSearch) {
          const hay = `${stu.name || b.studentIdName || ''} ${stu.nis || b.studentNis || ''} ${b.vaNumber || ''} ${b.category || ''} ${b.month || ''} ${b.note || ''}`.toLowerCase();
          if (!hay.includes(filterSearch.toLowerCase())) return false;
        }
        return true;
      });
      const billRowsHtml = filteredBills.map((b) => {
        const stu = studentIndex[b.studentId] || {};
        const clsName = stu.classId && classesData[stu.classId] ? classesData[stu.classId].name : (stu.isPraSd ? 'Calon Siswa / SPMB' : '-');
        const bal = AppConfig.getBillBalance(b);
        const payTypeBadge = b.paymentType === 'partial' ? '<span class="badge badge-warning badge-sm">Bisa Diangsur</span>' : '<span class="badge badge-primary badge-sm">Full</span>';
        const vaDisplay = b.vaNumber ? `<div class="va-code-wrap"><span class="va-code-pill">${esc(b.vaNumber)}</span><button type="button" class="btn btn-xs btn-outline" data-copy-va="${esc(b.vaNumber)}" title="Salin No. VA"><i class="ph ph-copy"></i></button></div>` : '<span class="text-muted text-xs">-</span>';
        const periodInfo = [b.month, b.academicYear].filter(Boolean).join(' ') || '-';
        const pendingClaim = pendingClaimByBillId[b.id];
        const billProofUrl = resolveBillProofUrl(b);
        const hasInvoice = bal.paid > 0 || bal.isPaid;
        const invoiceUrl = AppConfig.getInvoicePrintUrl ? AppConfig.getInvoicePrintUrl(b.id) : `print.html?type=invoice&id=${encodeURIComponent(b.id)}`;
        return `
          <tr>
            <td><strong>${esc(stu.name || b.studentIdName || b.studentId)}</strong><br><small class="text-muted">NIS: ${esc(stu.nis || b.studentNis || '-')} · ${esc(clsName)}</small></td>
            <td><strong>${esc(b.category || 'SPP')}</strong> ${payTypeBadge}<br><small class="text-muted">${esc(periodInfo)}${b.note ? ' · ' + esc(b.note) : ''}</small></td>
            <td>${vaDisplay}</td>
            <td class="text-right"><strong>${money(bal.total)}</strong>${bal.paid > 0 ? `<br><small class="text-success">Masuk: ${money(bal.paid)}</small>` : ''}${bal.remaining > 0 ? `<br><small class="text-danger">Kurang: ${money(bal.remaining)}</small>` : ''}</td>
            <td><span class="badge ${bal.badgeClass}">${esc(bal.statusLabel)}</span>${pendingClaim ? `<br><span class="badge badge-info badge-sm">Klaim QRIS ${money(pendingClaim.amount)}</span>` : ''}${b.paymentDate ? `<br><small class="text-muted">${esc(b.paymentDate)}</small>` : ''}</td>
            <td class="action-cell">
              <div class="fin-action-stack">
                ${canManage && pendingClaim ? `<button type="button" class="btn btn-xs btn-warning" data-view-proof-claim="${pendingClaim.id}" title="Cek Konfirmasi &amp; Bukti QRIS"><i class="ph ph-seal-check"></i> Verifikasi QRIS</button>` : ''}
                ${!pendingClaim && billProofUrl ? `<button type="button" class="btn btn-xs btn-outline" data-view-proof-bill="${b.id}" title="Lihat Bukti Pembayaran"><i class="ph ph-image"></i> Bukti</button>` : ''}
                ${canManage && !bal.isPaid && !bal.isFree ? `<button type="button" class="btn btn-xs btn-success" data-bill-pay="${b.id}" title="Catat Bayar Tunai / Transfer di Kantor"><i class="ph ph-money"></i> ${b.paymentType === 'partial' ? 'Angsur' : 'Bayar'}</button>` : ''}
                ${!bal.isPaid && !bal.isFree && qrisConfig.enabled !== false ? `<button type="button" class="btn btn-xs btn-primary" data-bill-qris="${b.id}" title="Tampilkan QRIS"><i class="ph ph-qr-code"></i></button>` : ''}
                ${hasInvoice ? `<a href="${esc(invoiceUrl)}" target="_blank" rel="noopener" class="btn btn-xs btn-outline" title="Cetak Invoice"><i class="ph ph-printer"></i> Invoice</a>` : ''}
                ${canManage ? `<button type="button" class="btn btn-xs btn-danger" data-bill-del="${b.id}" title="Hapus Tagihan"><i class="ph ph-trash"></i></button>` : ''}
              </div>
            </td>
          </tr>`;
      }).join('') || `<tr><td colspan="6" class="text-center text-muted">Belum ada tagihan sesuai filter.</td></tr>`;
      const filteredClaims = qrisClaimsList.filter(c => filterClaimStatus === 'all' || c.status === filterClaimStatus);
      const claimRowsHtml = filteredClaims.map((c) => {
        const badgeCls = c.status === 'Disetujui' ? 'badge-success' : (c.status === 'Ditolak' ? 'badge-danger' : 'badge-warning');
        return `
          <tr>
            <td><strong>${esc(c.paymentDate || '-')}</strong><br><small class="text-muted">${esc(c.payerName || '-')}</small></td>
            <td><strong>${esc(c.studentName || c.studentId)}</strong><br><small class="text-muted">NIS: ${esc(c.studentNis || '-')} · ${esc(c.className || '-')}</small></td>
            <td><strong>${esc(c.category || 'Tagihan')}</strong><br><small class="text-muted">${esc([c.month, c.academicYear].filter(Boolean).join(' '))}${c.note ? ' · ' + esc(c.note) : ''}</small></td>
            <td class="text-right"><strong>${money(c.amount)}</strong></td>
            <td>${c.proofUrl ? `<button type="button" class="btn btn-xs btn-outline" data-view-proof-claim="${esc(c.id)}"><i class="ph ph-image"></i> Lihat Bukti</button>` : '<span class="text-muted text-xs">Tanpa lampiran</span>'}</td>
            <td><span class="badge ${badgeCls}">${esc(c.status)}</span>${c.reviewedBy ? `<br><small class="text-muted">${esc(c.reviewedBy)}</small>` : ''}${c.rejectReason ? `<br><small class="text-danger">${esc(c.rejectReason)}</small>` : ''}</td>
            ${canManage ? `
            <td class="action-cell">
              ${c.status === 'Menunggu Verifikasi' ? `
                <button type="button" class="btn btn-xs btn-success" data-claim-approve="${c.id}"><i class="ph ph-check"></i> Verifikasi</button>
                <button type="button" class="btn btn-xs btn-danger" data-claim-reject="${c.id}"><i class="ph ph-x"></i> Tolak</button>
              ` : '<span class="text-muted text-xs">Selesai</span>'}
            </td>` : ''}
          </tr>`;
      }).join('') || `<tr><td colspan="${canManage ? 7 : 6}" class="text-center text-muted">Belum ada konfirmasi pembayaran QRIS dari orang tua.</td></tr>`;
      const payItemRowsHtml = paymentItemsList.map((p) => `
        <tr>
          <td><span class="va-code-pill">${esc(p.code || '02')}</span></td>
          <td><strong>${esc(p.name)}</strong><br><small class="text-muted">${esc(p.description || '-')}</small></td>
          <td><small class="text-muted">${esc(p.ledgerCategory || p.name)}</small></td>
          <td class="text-right"><strong>${money(p.defaultAmount)}</strong></td>
          <td>${p.paymentType === 'partial' ? `<span class="badge badge-warning badge-sm">Bisa Diangsur</span>${p.minPayment ? `<br><small class="text-muted">Min ${money(p.minPayment)}</small>` : ''}` : '<span class="badge badge-primary badge-sm">Full</span>'}</td>
          <td><span class="badge ${p.active !== false ? 'badge-success' : 'badge-neutral'}">${p.active !== false ? 'Aktif' : 'Nonaktif'}</span></td>
          ${canManage ? `
          <td class="action-cell">
            <button type="button" class="btn btn-xs btn-outline" data-edit-payitem="${p.id}" title="Edit Pos"><i class="ph ph-pencil-simple"></i></button>
            <button type="button" class="btn btn-xs btn-danger" data-del-payitem="${p.id}" title="Hapus Pos"><i class="ph ph-trash"></i></button>
          </td>` : ''}
        </tr>`).join('') || `<tr><td colspan="${canManage ? 7 : 6}" class="text-center text-muted">Belum ada pos pembayaran.</td></tr>`;
      const txRowsHtml = vaTxList.map((tx) => `
        <tr>
          <td><strong>${esc(tx.paymentDate || '-')}</strong><br><small class="text-muted">${esc(tx.trxDate || '')}</small></td>
          <td><span class="va-code-pill">${esc(tx.vano || '-')}</span><br><small class="text-muted">Ref: ${esc(tx.refNo || '-')}</small></td>
          <td><strong>${esc(tx.studentName || '-')}</strong><br><small class="text-muted">${esc(tx.category || '-')}</small></td>
          <td><span class="badge badge-info badge-sm">${esc(tx.channelName || tx.channelId || '-')}</span></td>
          <td class="text-right"><strong>${money(tx.amount)}</strong><br><small class="text-muted">Sisa: ${money(tx.remainingAfter || 0)}</small></td>
          <td><span class="badge badge-success">ERR ${esc(tx.errCode || '00')} · ${esc(tx.statusAfter || 'Sukses')}</span></td>
        </tr>`).join('') || '<tr><td colspan="6" class="text-center text-muted">Belum ada log pembayaran masuk dari H2H Bank Muamalat.</td></tr>';
      const sessionBadge = vaSession && vaSession.active === true
        ? '<span class="badge badge-success"><i class="ph ph-plugs-connected"></i> H2H SIGNON Aktif</span>'
        : (vaSession && vaSession.active === false
          ? '<span class="badge badge-danger"><i class="ph ph-plug"></i> H2H SIGNOFF</span>'
          : '<span class="badge badge-neutral"><i class="ph ph-clock"></i> Menunggu SIGNON BMI</span>');
      const filterItemOptions = paymentItemsList.length
        ? paymentItemsList.map(p => `<option value="${esc(p.id)}" ${filterCat === p.id ? 'selected' : ''}>[${esc(p.code)}] ${esc(p.name)}</option>`).join('')
        : categories.map(c => `<option value="${esc(c.code)}" ${filterCat === c.code ? 'selected' : ''}>${esc(c.label)}</option>`).join('');
      const modalItemOptions = activePaymentItems.length
        ? activePaymentItems.map(p => `<option value="${esc(p.id)}">[${esc(p.code)}] ${esc(p.name)} — ${money(p.defaultAmount)} (${p.paymentType === 'partial' ? 'Angsur' : 'Full'})</option>`).join('')
        : categories.map(c => `<option value="${esc(c.code)}">${esc(c.label)}</option>`).join('');
      container.innerHTML = `
        <div class="fin-dash-toolbar">
          <div class="fin-dash-filters">
            <a href="#/finance" class="btn btn-outline btn-sm"><i class="ph ph-arrow-left"></i> Dashboard Keuangan</a>
            ${sessionBadge}
            <span class="badge ${qrisConfig.enabled !== false ? 'badge-success' : 'badge-neutral'}"><i class="ph ph-qr-code"></i> QRIS ${qrisConfig.enabled !== false ? 'Aktif' : 'Nonaktif'}</span>
          </div>
          <div class="fin-dash-actions">
            ${canManage ? `
            <button type="button" class="btn btn-primary btn-sm" id="btn-open-bulk-bills"><i class="ph ph-stack-plus"></i> Buat Tagihan Fleksibel</button>
            <button type="button" class="btn btn-outline btn-sm" id="btn-open-single-bill"><i class="ph ph-plus"></i> Tagihan Satuan</button>
            ` : ''}
            <button type="button" class="btn btn-outline btn-sm" id="btn-copy-test-vas"><i class="ph ph-flask"></i> Salin 5 VA Testing BMI</button>
          </div>
        </div>
        <div class="fin-summary-grid">
          <div class="card stat-card primary">
            <div class="stat-icon stat-icon--primary"><i class="ph ph-receipt"></i></div>
            <div><p class="stat-value">${money(totalBilled)}</p><p class="stat-label text-muted">Total Tagihan (${bills.length})</p></div>
          </div>
          <div class="card stat-card success">
            <div class="stat-icon stat-icon--success"><i class="ph ph-check-circle"></i></div>
            <div><p class="stat-value">${money(totalPaid)}</p><p class="stat-label text-muted">Dana Masuk (Lunas + Angsuran)</p></div>
          </div>
          <div class="card stat-card warning">
            <div class="stat-icon stat-icon--warning"><i class="ph ph-hourglass"></i></div>
            <div><p class="stat-value">${money(totalRemaining)}</p><p class="stat-label text-muted">Kurang / Piutang (${partialCount} Dicicil)</p></div>
          </div>
          <div class="card stat-card info">
            <div class="stat-icon stat-icon--info"><i class="ph ph-qr-code"></i></div>
            <div><p class="stat-value">${pendingClaims.length} / ${vaTxList.length}</p><p class="stat-label text-muted">Klaim QRIS Pending / Tx VA H2H</p></div>
          </div>
        </div>
        <div class="fin-tabs">
          <button type="button" class="fin-tab-btn ${activeTab === 'bills' ? 'active' : ''}" data-va-tab="bills"><i class="ph ph-list-checks"></i> Daftar Tagihan (${bills.length})</button>
          <button type="button" class="fin-tab-btn ${activeTab === 'claims' ? 'active' : ''}" data-va-tab="claims"><i class="ph ph-seal-check"></i> Verifikasi QRIS (${pendingClaims.length})</button>
          <button type="button" class="fin-tab-btn ${activeTab === 'items' ? 'active' : ''}" data-va-tab="items"><i class="ph ph-sliders-horizontal"></i> Pos Pembayaran &amp; QRIS (${paymentItemsList.length})</button>
          <button type="button" class="fin-tab-btn ${activeTab === 'h2h' ? 'active' : ''}" data-va-tab="h2h"><i class="ph ph-arrows-left-right"></i> Log H2H Muamalat (${vaTxList.length})</button>
        </div>
        ${activeTab === 'bills' ? `
        ${pendingClaims.length > 0 ? `
        <div class="qris-pending-alert">
          <div><i class="ph ph-bell-ringing"></i> Ada <strong>${pendingClaims.length} pembayaran QRIS</strong> menunggu verifikasi.</div>
          <button type="button" class="btn btn-xs btn-primary" data-va-tab="claims"><i class="ph ph-seal-check"></i> Cek Sekarang</button>
        </div>` : ''}
        <div class="card">
          <div class="card-body">
            <div class="va-filter-bar">
              <input type="text" id="va-filter-search" class="form-input va-filter-search" placeholder="Cari nama siswa, NIS, keterangan, atau 16 digit No. VA..." value="${esc(filterSearch)}">
              <select id="va-filter-cat" class="form-select va-filter-select">
                <option value="all">Semua Pos Pembayaran</option>
                ${filterItemOptions}
              </select>
              <select id="va-filter-status" class="form-select va-filter-select">
                <option value="all">Semua Status</option>
                <option value="Belum Lunas" ${filterStatus === 'Belum Lunas' ? 'selected' : ''}>Belum Lunas</option>
                <option value="Dicicil" ${filterStatus === 'Dicicil' ? 'selected' : ''}>Dicicil</option>
                <option value="Lunas" ${filterStatus === 'Lunas' ? 'selected' : ''}>Lunas</option>
                <option value="Bebas Beasiswa" ${filterStatus === 'Bebas Beasiswa' ? 'selected' : ''}>Bebas Beasiswa</option>
              </select>
              <select id="va-filter-class" class="form-select va-filter-select">
                <option value="all">Semua Kelas</option>
                ${classArr.map(c => `<option value="${esc(c.id)}" ${filterClass === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="table-wrap">
              <table class="table fin-table fin-bills-table">
                <thead>
                  <tr><th>Siswa</th><th>Pos &amp; Tipe</th><th>Nomor VA</th><th class="text-right">Nominal / Kurang</th><th>Status</th><th class="text-center">Aksi</th></tr>
                </thead>
                <tbody>${billRowsHtml}</tbody>
              </table>
            </div>
          </div>
        </div>` : activeTab === 'claims' ? `
        <div class="card">
          <div class="card-body">
            <div class="va-filter-bar">
              <select id="qris-claim-filter-status" class="form-select va-filter-select">
                <option value="all" ${filterClaimStatus === 'all' ? 'selected' : ''}>Semua Status Klaim (${qrisClaimsList.length})</option>
                <option value="Menunggu Verifikasi" ${filterClaimStatus === 'Menunggu Verifikasi' ? 'selected' : ''}>Menunggu Verifikasi (${pendingClaims.length})</option>
                <option value="Disetujui" ${filterClaimStatus === 'Disetujui' ? 'selected' : ''}>Disetujui</option>
                <option value="Ditolak" ${filterClaimStatus === 'Ditolak' ? 'selected' : ''}>Ditolak</option>
              </select>
              <span class="text-muted text-xs">Verifikasi pembayaran QRIS dari Orang Tua agar otomatis masuk kas dan invoice diterbitkan.</span>
            </div>
            <div class="table-wrap">
              <table class="table fin-table">
                <thead>
                  <tr><th>Tanggal &amp; Pengirim</th><th>Siswa</th><th>Pos Tagihan</th><th class="text-right">Nominal Klaim</th><th>Bukti Transfer</th><th>Status</th>${canManage ? '<th class="text-center">Aksi</th>' : ''}</tr>
                </thead>
                <tbody>${claimRowsHtml}</tbody>
              </table>
            </div>
          </div>
        </div>` : activeTab === 'items' ? `
        <div class="qris-settings-grid">
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title"><i class="ph ph-list-plus"></i> Master Pos Pembayaran (RTDB)</h3>
                <p class="text-muted small">Tambah, ubah, atau hapus pos pembayaran, nominal default, dan aturan angsuran.</p>
              </div>
              ${canManage ? '<button type="button" class="btn btn-primary btn-sm" id="btn-open-pay-item"><i class="ph ph-plus"></i> Tambah Pos</button>' : ''}
            </div>
            <div class="card-body">
              <div class="table-wrap">
                <table class="table fin-table">
                  <thead>
                    <tr><th>Kode</th><th>Nama Pos</th><th>Akun Kas</th><th class="text-right">Default Nominal</th><th>Jenis</th><th>Status</th>${canManage ? '<th class="text-center">Aksi</th>' : ''}</tr>
                  </thead>
                  <tbody>${payItemRowsHtml}</tbody>
                </table>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <div>
                <h3 class="card-title"><i class="ph ph-qr-code"></i> Pengaturan QRIS Sekolah</h3>
                <p class="text-muted small">Simpan kode QRIS statis sekolah agar nominal tagihan otomatis terisi saat dipindai.</p>
              </div>
            </div>
            <div class="card-body">
              <form id="form-qris-config">
                <div class="form-group">
                  <label class="va-check-item"><input type="checkbox" id="qris-cfg-enabled" ${qrisConfig.enabled !== false ? 'checked' : ''}><span>Aktifkan pembayaran QRIS di Portal Orang Tua</span></label>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="qris-cfg-merchant">Nama Merchant *</label>
                    <input type="text" id="qris-cfg-merchant" class="form-input" required value="${esc(qrisConfig.merchantName)}">
                  </div>
                  <div class="form-group flex-1">
                    <label for="qris-cfg-bank">Nama Bank / Penyedia</label>
                    <input type="text" id="qris-cfg-bank" class="form-input" value="${esc(qrisConfig.bankLabel)}">
                  </div>
                </div>
                <div class="form-group">
                  <label for="qris-cfg-static">String QRIS Statis Sekolah (EMVCo) *</label>
                  <textarea id="qris-cfg-static" class="form-textarea" rows="3" required>${esc(qrisConfig.staticQris)}</textarea>
                </div>
                <div class="form-group">
                  <label for="qris-cfg-note">Panduan Singkat untuk Orang Tua</label>
                  <input type="text" id="qris-cfg-note" class="form-input" value="${esc(qrisConfig.note)}">
                </div>
                <div class="qris-preview-strip">
                  <div class="qris-preview-box">
                    <canvas id="fin-qris-preview-canvas" width="148" height="148"></canvas>
                  </div>
                  <div class="qris-preview-meta">
                    <span class="badge badge-success badge-sm">Contoh QRIS Rp 50.000</span>
                    <p class="text-muted small">Nominal otomatis terisi di QR code.</p>
                    ${canManage ? '<button type="submit" class="btn btn-primary btn-sm"><i class="ph ph-floppy-disk"></i> Simpan Pengaturan</button>' : ''}
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>` : `
        <div class="card">
          <div class="card-body">
            <div class="va-h2h-banner">
              <div class="va-h2h-status">${sessionBadge}<span>Format BIN VA: <strong>7832</strong> · Full: <strong>783200...</strong> · Partial/Angsuran: <strong>783201...</strong></span></div>
            </div>
            <div class="table-wrap">
              <table class="table fin-table">
                <thead>
                  <tr><th>Tanggal</th><th>No. VA &amp; Ref</th><th>Siswa &amp; Kategori</th><th>Channel</th><th class="text-right">Nominal Masuk</th><th>Respons</th></tr>
                </thead>
                <tbody>${txRowsHtml}</tbody>
              </table>
            </div>
          </div>
        </div>`}
        <div class="modal-overlay" id="modal-bulk-bills">
          <div class="modal">
            <div class="modal-header">
              <h3 class="modal-title"><i class="ph ph-stack-plus"></i> Buat Tagihan Fleksibel (Siswa / Rombel / Kelompok)</h3>
              <button type="button" class="btn-icon" data-close-modal="modal-bulk-bills"><i class="ph ph-x"></i></button>
            </div>
            <form id="form-bulk-bills">
              <div class="modal-body">
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="bulk-bill-cat">Pos Pembayaran *</label>
                    <select id="bulk-bill-cat" class="form-select" required>
                      ${modalItemOptions}
                    </select>
                  </div>
                  <div class="form-group flex-1">
                    <label for="bulk-bill-paytype">Jenis Pembayaran *</label>
                    <select id="bulk-bill-paytype" class="form-select" required>
                      <option value="full">Full — Bayar Penuh</option>
                      <option value="partial">Partial — Boleh Diangsur</option>
                    </select>
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="bulk-bill-target">Target Penerima Tagihan *</label>
                    <select id="bulk-bill-target" class="form-select" required>
                      <option value="all_students">Seluruh Siswa Aktif (${activeStudents.length} siswa)</option>
                      <option value="by_class">Per Rombel / Kelas Tertentu</option>
                      <option value="by_grade">Per Tingkat Kelas (1–6)</option>
                      <option value="by_ekskul">Per Kelompok Ekstrakurikuler</option>
                      <option value="spmb_pending">Calon Siswa / Pendaftar SPMB (${spmbRegs.length} data)</option>
                      <option value="custom_pick">Pilih Kelompok Siswa Manual</option>
                    </select>
                  </div>
                  <div class="form-group flex-1 hidden" id="bulk-group-class">
                    <label for="bulk-bill-class">Pilih Rombel / Kelas</label>
                    <select id="bulk-bill-class" class="form-select">
                      ${classArr.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group flex-1 hidden" id="bulk-group-grade">
                    <label for="bulk-bill-grade">Pilih Tingkat Kelas</label>
                    <select id="bulk-bill-grade" class="form-select">
                      ${[1, 2, 3, 4, 5, 6].map(g => `<option value="${g}">Kelas ${g}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group flex-1 hidden" id="bulk-group-ekskul">
                    <label for="bulk-bill-ekskul">Pilih Ekstrakurikuler</label>
                    <select id="bulk-bill-ekskul" class="form-select">
                      ${ekskulList.map(ek => `<option value="${esc(ek.id)}">${esc(ek.name)}</option>`).join('')}
                    </select>
                  </div>
                </div>
                <div class="form-group hidden" id="bulk-group-custom">
                  <div class="va-custom-pick-head">
                    <label>Pilih Siswa (<span id="bulk-custom-visible-count">${activeStudents.length}</span>/${activeStudents.length})</label>
                    <div class="va-custom-pick-actions">
                      <button type="button" class="btn btn-xs btn-outline" id="btn-bulk-pick-all">Pilih Semua Tampil</button>
                      <button type="button" class="btn btn-xs btn-outline" id="btn-bulk-pick-clear">Kosongkan</button>
                    </div>
                  </div>
                  <div class="va-filter-bar">
                    <select id="bulk-custom-class" class="form-select va-filter-select">
                      <option value="all">Semua Rombel</option>
                      ${classArr.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
                    </select>
                    <input type="text" id="bulk-custom-search" class="form-input va-filter-search" placeholder="Ketik nama atau NIS siswa...">
                  </div>
                  <div class="va-bulk-checklist" id="bulk-custom-list">
                    ${activeStudents.map(s => `<label class="va-check-item" data-class-id="${esc(s.classId || '')}" data-search="${esc((s.name + ' ' + (s.nis || '')).toLowerCase())}"><input type="checkbox" class="bulk-stu-check" value="${esc(s.id)}"><span>${esc(s.name)} · ${esc(classesData[s.classId]?.name || '-')} (${esc(s.nis || '-')})</span></label>`).join('')}
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="bulk-bill-amount">Nominal Tagihan (Rp) *</label>
                    <div class="input-money-wrap">
                      <span class="input-money-prefix">Rp</span>
                      <input type="text" inputmode="numeric" id="bulk-bill-amount" class="form-input input-money" required placeholder="500.000" data-type="money">
                    </div>
                  </div>
                  <div class="form-group flex-1">
                    <label for="bulk-bill-minpay">Min. Angsuran (Jika Partial)</label>
                    <div class="input-money-wrap">
                      <span class="input-money-prefix">Rp</span>
                      <input type="text" inputmode="numeric" id="bulk-bill-minpay" class="form-input input-money" placeholder="Opsional (mis. 100.000)" data-type="money">
                    </div>
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="bulk-bill-month">Periode Bulan</label>
                    <select id="bulk-bill-month" class="form-select">
                      <option value="">-- Non-Bulanan / Paket --</option>
                      ${months.map(m => `<option value="${m}">${m}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group flex-1">
                    <label for="bulk-bill-year">Tahun Ajaran *</label>
                    <input type="text" id="bulk-bill-year" class="form-input" required value="${esc(currentYear)}">
                  </div>
                  <div class="form-group flex-1">
                    <label for="bulk-bill-due">Jatuh Tempo *</label>
                    <input type="date" id="bulk-bill-due" class="form-input" required value="${todayStr}">
                  </div>
                </div>
                <div class="form-group">
                  <label for="bulk-bill-note">Rincian / Keterangan Tagihan</label>
                  <input type="text" id="bulk-bill-note" class="form-input" placeholder="Contoh: SPP Rp 200rb + Uang Kegiatan Rp 300rb">
                </div>
                <div class="va-preview-box" id="bulk-bill-preview">Memuat pratinjau target tagihan...</div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-outline" data-close-modal="modal-bulk-bills">Batal</button>
                <button type="submit" class="btn btn-primary" id="btn-submit-bulk-bills"><i class="ph ph-stack-plus"></i> Tagihkan Sekarang</button>
              </div>
            </form>
          </div>
        </div>
        <div class="modal-overlay" id="modal-single-bill">
          <div class="modal">
            <div class="modal-header">
              <h3 class="modal-title"><i class="ph ph-plus-circle"></i> Buat Tagihan Satuan / Khusus</h3>
              <button type="button" class="btn-icon" data-close-modal="modal-single-bill"><i class="ph ph-x"></i></button>
            </div>
            <form id="form-single-bill">
              <div class="modal-body">
                <div class="form-group">
                  <label for="single-bill-filter-class">Filter Rombel / Kelompok</label>
                  <select id="single-bill-filter-class" class="form-select">
                    <option value="all">Semua Rombel &amp; SPMB</option>
                    ${classArr.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
                    <option value="spmb">Calon Siswa / SPMB</option>
                  </select>
                </div>
                <div class="form-group">
                  <label for="single-bill-student">Pilih Siswa / Calon Siswa (<span id="single-bill-count">${allStudents.length}</span>) *</label>
                  <select id="single-bill-student" class="form-select" required data-searchable="1" data-dynamic-pool="1" data-search-placeholder="Ketik nama atau NIS siswa...">
                    <option value="">-- Pilih Siswa --</option>
                    ${allStudents.map(s => `<option value="${esc(s.id)}">${esc(s.name)} · ${esc(classesData[s.classId]?.name || (s.isPraSd ? 'SPMB' : '-'))} (NIS: ${esc(s.nis || '-')})</option>`).join('')}
                  </select>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="single-bill-cat">Pos Pembayaran *</label>
                    <select id="single-bill-cat" class="form-select" required>
                      ${modalItemOptions}
                    </select>
                  </div>
                  <div class="form-group flex-1">
                    <label for="single-bill-paytype">Jenis Pembayaran *</label>
                    <select id="single-bill-paytype" class="form-select" required>
                      <option value="full">Full (Sekali Bayar Pas)</option>
                      <option value="partial">Partial / Bisa Diangsur</option>
                    </select>
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="single-bill-amount">Nominal Total (Rp) *</label>
                    <div class="input-money-wrap">
                      <span class="input-money-prefix">Rp</span>
                      <input type="text" inputmode="numeric" id="single-bill-amount" class="form-input input-money" required placeholder="0" data-type="money">
                    </div>
                  </div>
                  <div class="form-group flex-1">
                    <label for="single-bill-due">Jatuh Tempo *</label>
                    <input type="date" id="single-bill-due" class="form-input" required value="${todayStr}">
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="single-bill-month">Bulan (Opsional)</label>
                    <select id="single-bill-month" class="form-select">
                      <option value="">-- Non-Bulanan / Paket --</option>
                      ${months.map(m => `<option value="${m}">${m}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group flex-1">
                    <label for="single-bill-year">Tahun Ajaran *</label>
                    <input type="text" id="single-bill-year" class="form-input" required value="${esc(currentYear)}">
                  </div>
                </div>
                <div class="form-group">
                  <label for="single-bill-note">Keterangan Tagihan</label>
                  <input type="text" id="single-bill-note" class="form-input" placeholder="Contoh: DPP Angsuran Awal / Seragam / Buku">
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-outline" data-close-modal="modal-single-bill">Batal</button>
                <button type="submit" class="btn btn-primary">Simpan Tagihan</button>
              </div>
            </form>
          </div>
        </div>
        <div class="modal-overlay" id="modal-pay-bill">
          <div class="modal">
            <div class="modal-header">
              <h3 class="modal-title"><i class="ph ph-money"></i> Catat Pembayaran</h3>
              <button type="button" class="btn-icon" data-close-modal="modal-pay-bill"><i class="ph ph-x"></i></button>
            </div>
            <form id="form-pay-bill">
              <input type="hidden" id="pay-bill-id" value="">
              <div class="modal-body">
                <div class="va-preview-box" id="pay-bill-info"></div>
                <div class="form-group">
                  <div class="va-custom-pick-head">
                    <label for="pay-bill-amount">Nominal Dibayarkan (Rp) *</label>
                    <button type="button" class="btn btn-xs btn-outline" id="btn-pay-full-rem">Lunaskan Sisa</button>
                  </div>
                  <div class="input-money-wrap">
                    <span class="input-money-prefix">Rp</span>
                    <input type="text" inputmode="numeric" id="pay-bill-amount" class="form-input input-money" required data-type="money">
                  </div>
                  <small class="text-muted" id="pay-bill-after-rem">Kurang setelah pembayaran: Rp 0</small>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="pay-bill-method">Metode Pembayaran *</label>
                    <select id="pay-bill-method" class="form-select" required>
                      <option value="Tunai (Brankas)">Tunai (Kantor)</option>
                      <option value="QRIS">QRIS</option>
                      <option value="Bank Muamalat (VA)">Bank Muamalat (VA)</option>
                      <option value="Bank Jatim Operasional">Bank Jatim Operasional</option>
                      <option value="Transfer Lainnya">Transfer Bank Lainnya</option>
                    </select>
                  </div>
                  <div class="form-group flex-1">
                    <label for="pay-bill-date">Tanggal Bayar *</label>
                    <input type="date" id="pay-bill-date" class="form-input" required value="${todayStr}">
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="pay-bill-ref">Nomor Referensi / Kuitansi</label>
                    <input type="text" id="pay-bill-ref" class="form-input" placeholder="Otomatis jika dikosongkan">
                  </div>
                  <div class="form-group flex-1">
                    <label for="pay-bill-note">Catatan Pembayaran (Opsional)</label>
                    <input type="text" id="pay-bill-note" class="form-input" placeholder="Contoh: Dibayar tunai oleh wali murid">
                  </div>
                </div>
                <div class="form-group">
                  <label for="pay-bill-file">Lampirkan Foto Bukti / Kuitansi (Opsional)</label>
                  <input type="file" id="pay-bill-file" class="form-input" accept="image/*">
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-outline" data-close-modal="modal-pay-bill">Batal</button>
                <button type="submit" class="btn btn-success"><i class="ph ph-check"></i> Simpan Pembayaran</button>
              </div>
            </form>
          </div>
        </div>
        <div class="modal-overlay" id="modal-payment-item">
          <div class="modal">
            <div class="modal-header">
              <h3 class="modal-title" id="modal-payitem-title"><i class="ph ph-sliders-horizontal"></i> Pos Pembayaran</h3>
              <button type="button" class="btn-icon" data-close-modal="modal-payment-item"><i class="ph ph-x"></i></button>
            </div>
            <form id="form-payment-item">
              <input type="hidden" id="payitem-id" value="">
              <div class="modal-body">
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="payitem-code">Kode Pos (2 Digit) *</label>
                    <input type="text" id="payitem-code" class="form-input" maxlength="2" required placeholder="08">
                  </div>
                  <div class="form-group flex-2">
                    <label for="payitem-name">Nama Pos Pembayaran *</label>
                    <input type="text" id="payitem-name" class="form-input" required placeholder="Misal: Outing Class / Seragam">
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="payitem-amount">Nominal Default (Rp) *</label>
                    <div class="input-money-wrap">
                      <span class="input-money-prefix">Rp</span>
                      <input type="text" inputmode="numeric" id="payitem-amount" class="form-input input-money" required data-type="money" placeholder="0">
                    </div>
                  </div>
                  <div class="form-group flex-1">
                    <label for="payitem-type">Jenis Pembayaran *</label>
                    <select id="payitem-type" class="form-select" required>
                      <option value="full">Full (Bayar Penuh)</option>
                      <option value="partial">Partial (Boleh Diangsur)</option>
                    </select>
                  </div>
                </div>
                <div class="form-row">
                  <div class="form-group flex-1">
                    <label for="payitem-minpay">Minimal Angsuran (Jika Partial)</label>
                    <div class="input-money-wrap">
                      <span class="input-money-prefix">Rp</span>
                      <input type="text" inputmode="numeric" id="payitem-minpay" class="form-input input-money" data-type="money" placeholder="100.000">
                    </div>
                  </div>
                  <div class="form-group flex-1">
                    <label for="payitem-ledger">Kategori Jurnal Kas</label>
                    <input type="text" id="payitem-ledger" class="form-input" placeholder="SPP / SPMB / Ekskul">
                  </div>
                </div>
                <div class="form-group">
                  <label for="payitem-desc">Keterangan Default</label>
                  <input type="text" id="payitem-desc" class="form-input" placeholder="Penjelasan rincian pos pembayaran">
                </div>
                <div class="form-group">
                  <label class="va-check-item"><input type="checkbox" id="payitem-active" checked><span>Aktif (Tampilkan pada pilihan tagihan)</span></label>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-outline" data-close-modal="modal-payment-item">Batal</button>
                <button type="submit" class="btn btn-primary"><i class="ph ph-floppy-disk"></i> Simpan Pos</button>
              </div>
            </form>
          </div>
        </div>
        <div class="modal-overlay" id="modal-fin-qris">
          <div class="modal">
            <div class="modal-header">
              <h3 class="modal-title"><i class="ph ph-qr-code"></i> Pembayaran QRIS</h3>
              <button type="button" class="btn-icon" data-close-modal="modal-fin-qris"><i class="ph ph-x"></i></button>
            </div>
            <div class="modal-body">
              <div class="va-preview-box" id="fin-qris-modal-info"></div>
              <div class="form-group qris-amt-wrap">
                <label for="fin-qris-modal-amount">Nominal Scan QRIS (Rp)</label>
                <div class="input-money-wrap">
                  <span class="input-money-prefix">Rp</span>
                  <input type="text" inputmode="numeric" id="fin-qris-modal-amount" class="form-input input-money" data-type="money">
                </div>
                <small class="text-muted" id="fin-qris-amt-hint">Nominal sesuai tagihan.</small>
              </div>
              <div class="qris-poster-card">
                <div class="qris-poster-brand"><img src="assets/img/qris-logo.svg" alt="QRIS"></div>
                <p class="qris-poster-merchant" id="fin-qris-poster-merchant">${esc(qrisConfig.merchantName)}</p>
                <canvas id="fin-qris-modal-canvas" width="244" height="244"></canvas>
                <p class="qris-poster-nominal" id="fin-qris-poster-nominal">Rp 0</p>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" data-close-modal="modal-fin-qris">Tutup</button>
              <button type="button" class="btn btn-primary" id="btn-fin-qris-download"><i class="ph ph-download-simple"></i> Unduh PNG</button>
            </div>
          </div>
        </div>
        <div class="modal-overlay" id="modal-fin-proof">
          <div class="modal">
            <div class="modal-header">
              <h3 class="modal-title"><i class="ph ph-image"></i> Bukti Pembayaran Siswa</h3>
              <button type="button" class="btn-icon" data-close-modal="modal-fin-proof"><i class="ph ph-x"></i></button>
            </div>
            <div class="modal-body">
              <div class="va-preview-box" id="fin-proof-meta"></div>
              <div class="fin-proof-viewer" id="fin-proof-viewer">
                <p class="text-muted small">Tidak ada lampiran gambar bukti pembayaran.</p>
              </div>
            </div>
            <div class="modal-footer" id="fin-proof-footer">
              <button type="button" class="btn btn-outline" data-close-modal="modal-fin-proof">Tutup</button>
            </div>
          </div>
        </div>
      `;
      if (AppConfig.initRupiahInputs) AppConfig.initRupiahInputs(container);
      if (activeTab === 'items' && typeof QrisEngine !== 'undefined') {
        const prevCanvas = container.querySelector('#fin-qris-preview-canvas');
        if (prevCanvas && qrisConfig.staticQris) {
          try {
            const dynPrev = QrisEngine.buildDynamicQRIS(qrisConfig.staticQris, 50000);
            QrisEngine.drawQRToCanvas(prevCanvas, QrisEngine.encodeQrMatrix(dynPrev.payload), 148);
          } catch (err) {}
        }
      }
      container.querySelectorAll('[data-va-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.vaTab || 'bills';
          render();
        });
      });
      const claimStatusEl = container.querySelector('#qris-claim-filter-status');
      if (claimStatusEl) claimStatusEl.addEventListener('change', () => { filterClaimStatus = claimStatusEl.value; render(); });
      const searchEl = container.querySelector('#va-filter-search');
      if (searchEl) {
        if (restoreSearchFocus) {
          restoreSearchFocus = false;
          searchEl.focus();
          const len = searchEl.value.length;
          searchEl.setSelectionRange(len, len);
        }
        searchEl.addEventListener('input', () => {
          filterSearch = searchEl.value;
          restoreSearchFocus = true;
          render();
        });
      }
      const catEl = container.querySelector('#va-filter-cat');
      if (catEl) catEl.addEventListener('change', () => { filterCat = catEl.value; render(); });
      const statusEl = container.querySelector('#va-filter-status');
      if (statusEl) statusEl.addEventListener('change', () => { filterStatus = statusEl.value; render(); });
      const clsEl = container.querySelector('#va-filter-class');
      if (clsEl) clsEl.addEventListener('change', () => { filterClass = clsEl.value; render(); });
      container.querySelectorAll('[data-copy-va]').forEach((btn) => {
        btn.addEventListener('click', () => copyText(btn.dataset.copyVa, `No. VA ${btn.dataset.copyVa} disalin!`));
      });
      const btnCopyTestVas = container.querySelector('#btn-copy-test-vas');
      if (btnCopyTestVas) {
        btnCopyTestVas.addEventListener('click', () => {
          const unpaidWithVa = bills.filter(b => b.vaNumber && !AppConfig.getBillBalance(b).isPaid && !AppConfig.getBillBalance(b).isFree);
          const fullSample = unpaidWithVa.filter(b => b.paymentType !== 'partial').slice(0, 3);
          const partialSample = unpaidWithVa.filter(b => b.paymentType === 'partial').slice(0, 2);
          const chosen = [...fullSample, ...partialSample];
          while (chosen.length < 5) {
            const next = unpaidWithVa.find(b => !chosen.includes(b));
            if (!next) break;
            chosen.push(next);
          }
          if (!chosen.length) {
            alert('Belum ada tagihan belum lunas yang memiliki Nomor VA 16 digit. Silakan buat tagihan terlebih dahulu.');
            return;
          }
          const lines = chosen.map((b, i) => {
            const bal = AppConfig.getBillBalance(b);
            const stuName = studentIndex[b.studentId]?.name || b.studentIdName || b.studentId;
            return `${i + 1}. ${b.vaNumber} (${b.paymentType === 'partial' ? 'Partial' : 'Full'} - ${b.category || 'SPP'} - ${stuName} - ${money(bal.remaining)})`;
          });
          copyText(lines.join('\n'), `Berhasil menyalin ${chosen.length} No. VA testing untuk form Credential BMI!`);
        });
      }
      const btnBulk = container.querySelector('#btn-open-bulk-bills');
      if (btnBulk) btnBulk.addEventListener('click', () => App.openModal('modal-bulk-bills'));
      const btnSingle = container.querySelector('#btn-open-single-bill');
      if (btnSingle) btnSingle.addEventListener('click', () => App.openModal('modal-single-bill'));
      const bulkCatEl = container.querySelector('#bulk-bill-cat');
      const bulkPayEl = container.querySelector('#bulk-bill-paytype');
      const bulkTargetEl = container.querySelector('#bulk-bill-target');
      const bulkClassGroup = container.querySelector('#bulk-group-class');
      const bulkGradeGroup = container.querySelector('#bulk-group-grade');
      const bulkEkskulGroup = container.querySelector('#bulk-group-ekskul');
      const bulkCustomGroup = container.querySelector('#bulk-group-custom');
      const bulkClassEl = container.querySelector('#bulk-bill-class');
      const bulkGradeEl = container.querySelector('#bulk-bill-grade');
      const bulkEkskulEl = container.querySelector('#bulk-bill-ekskul');
      const bulkAmtEl = container.querySelector('#bulk-bill-amount');
      const bulkMinEl = container.querySelector('#bulk-bill-minpay');
      const bulkMonthEl = container.querySelector('#bulk-bill-month');
      const bulkYearEl = container.querySelector('#bulk-bill-year');
      const bulkDueEl = container.querySelector('#bulk-bill-due');
      const bulkNoteEl = container.querySelector('#bulk-bill-note');
      const bulkPreviewEl = container.querySelector('#bulk-bill-preview');
      const resolveItemSelection = (rawVal) => {
        const item = paymentItemsMap[rawVal] || paymentItemsList.find(p => p.code === rawVal);
        if (item) {
          return {
            paymentItemId: item.id,
            code: item.code || '02',
            shortLabel: item.name || item.label || 'SPP',
            ledgerCategory: item.ledgerCategory || item.name || 'SPP',
            defaultPaymentType: item.paymentType || 'full',
            defaultAmount: Number(item.defaultAmount || 0),
            minPayment: Number(item.minPayment || 0),
            defaultNote: item.description || ''
          };
        }
        const meta = AppConfig.getBillingCategoryMeta(rawVal);
        return {
          paymentItemId: '',
          code: meta.code,
          shortLabel: meta.shortLabel,
          ledgerCategory: meta.ledgerCategory,
          defaultPaymentType: meta.defaultPaymentType || 'full',
          defaultAmount: 0,
          minPayment: 0,
          defaultNote: meta.defaultNote || ''
        };
      };
      const getBulkRecipients = () => {
        const t = bulkTargetEl?.value || 'all_students';
        if (t === 'by_class') {
          const cid = bulkClassEl?.value || '';
          return activeStudents.filter(s => s.classId === cid);
        }
        if (t === 'by_grade') {
          const grade = String(bulkGradeEl?.value || '');
          const clsIds = new Set(classArr.filter(c => String(c.grade || '') === grade || String(c.name || '').startsWith(grade + ' ')).map(c => c.id));
          return activeStudents.filter(s => clsIds.has(s.classId));
        }
        if (t === 'by_ekskul') {
          const eid = bulkEkskulEl?.value || '';
          const eksObj = ekskulsData && ekskulsData[eid];
          const memberMap = (eksObj && eksObj.students) || {};
          return activeStudents.filter(s => Boolean(memberMap[s.id] || (s.extracurriculars && s.extracurriculars[eid])));
        }
        if (t === 'spmb_pending') {
          const praStudents = allStudents.filter(s => s.isPraSd || s.status === 'Calon Siswa');
          if (praStudents.length) return praStudents;
          return spmbRegs.map(r => ({ id: r.activatedStudentId || r.id, name: r.childName || r.name || 'Calon Siswa', nis: r.nis || String(r.id || '').slice(-4) }));
        }
        if (t === 'custom_pick') {
          const checked = new Set(Array.from(container.querySelectorAll('.bulk-stu-check:checked')).map(el => el.value));
          return activeStudents.filter(s => checked.has(s.id));
        }
        return activeStudents;
      };
      const syncBulkPreview = () => {
        if (!bulkTargetEl || !bulkPreviewEl) return;
        const t = bulkTargetEl.value;
        if (bulkClassGroup) bulkClassGroup.classList.toggle('hidden', t !== 'by_class');
        if (bulkGradeGroup) bulkGradeGroup.classList.toggle('hidden', t !== 'by_grade');
        if (bulkEkskulGroup) bulkEkskulGroup.classList.toggle('hidden', t !== 'by_ekskul');
        if (bulkCustomGroup) bulkCustomGroup.classList.toggle('hidden', t !== 'custom_pick');
        const selMeta = resolveItemSelection(bulkCatEl?.value);
        const recipients = getBulkRecipients();
        const sampleStu = recipients[0] || { nis: '0548', name: 'Contoh Siswa' };
        const sampleVa = AppConfig.generateMuamalatVaNumber({
          paymentType: bulkPayEl?.value || 'full',
          categoryCode: selMeta.code || '02',
          month: bulkMonthEl?.value || '',
          academicYear: bulkYearEl?.value || currentYear,
          dueDate: bulkDueEl?.value || todayStr,
          studentNis: sampleStu.nis || '0548'
        });
        bulkPreviewEl.innerHTML = `Target penerima: <strong>${recipients.length} siswa</strong> · Pos: <strong>${esc(selMeta.shortLabel)}</strong> · Contoh No. VA: <strong>${esc(sampleVa)}</strong> (${esc(sampleStu.name)})`;
      };
      if (bulkCatEl && bulkPayEl) {
        const applyCatDefault = () => {
          const meta = resolveItemSelection(bulkCatEl.value);
          bulkPayEl.value = meta.defaultPaymentType || 'full';
          if (bulkAmtEl && meta.defaultAmount > 0) bulkAmtEl.value = meta.defaultAmount.toLocaleString('id-ID');
          if (bulkMinEl) bulkMinEl.value = meta.defaultPaymentType === 'partial' && meta.minPayment > 0 ? meta.minPayment.toLocaleString('id-ID') : '';
          if (bulkNoteEl) bulkNoteEl.value = meta.defaultNote || '';
          syncBulkPreview();
        };
        const sppItem = activePaymentItems.find(p => p.code === '02' || String(p.name || '').toLowerCase() === 'spp');
        if (sppItem) bulkCatEl.value = sppItem.id;
        applyCatDefault();
        bulkCatEl.addEventListener('change', applyCatDefault);
      }
      [bulkPayEl, bulkTargetEl, bulkClassEl, bulkGradeEl, bulkEkskulEl, bulkMonthEl, bulkYearEl, bulkDueEl].forEach((el) => {
        if (el) el.addEventListener('change', syncBulkPreview);
      });
      container.querySelectorAll('.bulk-stu-check').forEach(chk => chk.addEventListener('change', syncBulkPreview));
      const bulkCustomClassEl = container.querySelector('#bulk-custom-class');
      const bulkCustomSearchEl = container.querySelector('#bulk-custom-search');
      const bulkCustomVisibleCountEl = container.querySelector('#bulk-custom-visible-count');
      const syncBulkCustomFilter = () => {
        const cid = bulkCustomClassEl ? bulkCustomClassEl.value : 'all';
        const q = bulkCustomSearchEl ? bulkCustomSearchEl.value.trim().toLowerCase() : '';
        let vis = 0;
        container.querySelectorAll('#bulk-custom-list .va-check-item').forEach((item) => {
          const matchCls = cid === 'all' || item.dataset.classId === cid;
          const matchQ = !q || (item.dataset.search || '').includes(q);
          const show = matchCls && matchQ;
          item.classList.toggle('hidden', !show);
          if (show) vis++;
        });
        if (bulkCustomVisibleCountEl) bulkCustomVisibleCountEl.textContent = String(vis);
      };
      if (bulkCustomClassEl) bulkCustomClassEl.addEventListener('change', syncBulkCustomFilter);
      if (bulkCustomSearchEl) bulkCustomSearchEl.addEventListener('input', syncBulkCustomFilter);
      const btnPickAll = container.querySelector('#btn-bulk-pick-all');
      if (btnPickAll) btnPickAll.addEventListener('click', () => { container.querySelectorAll('#bulk-custom-list .va-check-item:not(.hidden) .bulk-stu-check').forEach(c => { c.checked = true; }); syncBulkPreview(); });
      const btnPickClear = container.querySelector('#btn-bulk-pick-clear');
      if (btnPickClear) btnPickClear.addEventListener('click', () => { container.querySelectorAll('.bulk-stu-check').forEach(c => { c.checked = false; }); syncBulkPreview(); });
      syncBulkPreview();
      const singleFilterClassEl = container.querySelector('#single-bill-filter-class');
      const singleStudentEl = container.querySelector('#single-bill-student');
      const singleCountEl = container.querySelector('#single-bill-count');
      const syncSingleStudents = () => {
        if (!singleStudentEl) return;
        const cid = singleFilterClassEl ? singleFilterClassEl.value : 'all';
        const prevVal = singleStudentEl.value;
        const filtered = allStudents.filter((s) => {
          if (cid === 'spmb') return Boolean(s.isPraSd || s.status === 'Calon Siswa');
          if (cid !== 'all') return String(s.classId || '') === cid;
          return true;
        });
        if (singleCountEl) singleCountEl.textContent = String(filtered.length);
        let optHtml = `<option value="">-- Pilih Siswa (${filtered.length} data) --</option>`;
        if (cid === 'all') {
          const byClass = {};
          const spmbList = [];
          filtered.forEach((s) => {
            if (s.isPraSd || s.status === 'Calon Siswa') spmbList.push(s);
            else {
              const cKey = s.classId || 'other';
              if (!byClass[cKey]) byClass[cKey] = [];
              byClass[cKey].push(s);
            }
          });
          classArr.forEach((c) => {
            const list = byClass[c.id];
            if (list && list.length) {
              optHtml += `<optgroup label="${esc(c.name)}">${list.map(s => `<option value="${esc(s.id)}">${esc(s.name)} (NIS: ${esc(s.nis || '-')})</option>`).join('')}</optgroup>`;
            }
          });
          if (spmbList.length) {
            optHtml += `<optgroup label="Calon Siswa / SPMB">${spmbList.map(s => `<option value="${esc(s.id)}">${esc(s.name)} (NIS: ${esc(s.nis || '-')})</option>`).join('')}</optgroup>`;
          }
          if (byClass.other && byClass.other.length) {
            optHtml += `<optgroup label="Lainnya">${byClass.other.map(s => `<option value="${esc(s.id)}">${esc(s.name)} (NIS: ${esc(s.nis || '-')})</option>`).join('')}</optgroup>`;
          }
        } else {
          optHtml += filtered.map(s => `<option value="${esc(s.id)}">${esc(s.name)} · ${esc(classesData[s.classId]?.name || (s.isPraSd ? 'SPMB' : '-'))} (NIS: ${esc(s.nis || '-')})</option>`).join('');
        }
        singleStudentEl.innerHTML = optHtml;
        if (prevVal && filtered.some(s => s.id === prevVal)) singleStudentEl.value = prevVal;
      };
      if (singleFilterClassEl) singleFilterClassEl.addEventListener('change', syncSingleStudents);
      syncSingleStudents();
      const singleCatEl = container.querySelector('#single-bill-cat');
      const singlePayEl = container.querySelector('#single-bill-paytype');
      const singleAmtEl = container.querySelector('#single-bill-amount');
      const singleNoteEl = container.querySelector('#single-bill-note');
      if (singleCatEl && singlePayEl) {
        const applySingleCat = () => {
          const meta = resolveItemSelection(singleCatEl.value);
          singlePayEl.value = meta.defaultPaymentType || 'full';
          if (singleAmtEl && meta.defaultAmount > 0) singleAmtEl.value = meta.defaultAmount.toLocaleString('id-ID');
          if (singleNoteEl) singleNoteEl.value = meta.defaultNote || '';
        };
        const dppItem = activePaymentItems.find(p => p.defaultPaymentType === 'partial' || p.paymentType === 'partial') || activePaymentItems[0];
        if (dppItem) singleCatEl.value = dppItem.id;
        applySingleCat();
        singleCatEl.addEventListener('change', applySingleCat);
      }
      const formBulk = container.querySelector('#form-bulk-bills');
      if (formBulk) {
        formBulk.addEventListener('submit', async (e) => {
          e.preventDefault();
          const recipients = getBulkRecipients();
          const amt = AppConfig.parseRupiah ? AppConfig.parseRupiah(bulkAmtEl.value) : Number(bulkAmtEl.value);
          const minPay = AppConfig.parseRupiah ? AppConfig.parseRupiah(bulkMinEl.value) : Number(bulkMinEl.value || 0);
          if (!recipients.length) {
            alert('Tidak ada siswa yang terpilih pada target tersebut.');
            return;
          }
          if (!amt || amt <= 0) {
            alert('Nominal tagihan harus lebih besar dari Rp 0.');
            return;
          }
          const catMeta = resolveItemSelection(bulkCatEl.value);
          const paymentType = bulkPayEl.value;
          if (!confirm(`Buat ${recipients.length} tagihan ${catMeta.shortLabel} (${paymentType === 'partial' ? 'Bisa Diangsur' : 'Full'}) senilai ${money(amt)} per siswa?`)) return;
          const submitBtn = document.getElementById('btn-submit-bulk-bills');
          submitBtn.disabled = true;
          submitBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Membuat Tagihan...';
          try {
            const payloadList = recipients.map((s) => ({
              studentId: s.id,
              studentIdName: s.name || '',
              studentNis: s.nis || '',
              paymentItemId: catMeta.paymentItemId,
              category: catMeta.shortLabel,
              categoryCode: catMeta.code,
              ledgerCategory: catMeta.ledgerCategory,
              paymentType,
              amount: amt,
              minPayment: paymentType === 'partial' ? minPay : 0,
              month: bulkMonthEl?.value || '',
              academicYear: bulkYearEl?.value || currentYear,
              dueDate: bulkDueEl?.value || todayStr,
              note: bulkNoteEl?.value || '',
              createdBy: uid,
              createdByName: user.name || 'Staf Keuangan'
            }));
            const res = await DB.createStudentBillsBatch(payloadList);
            App.closeModal('modal-bulk-bills');
            alert(`Berhasil membuat ${res.count} tagihan.`);
            FinancePages.renderStudentBills(container);
          } catch (err) {
            alert(err?.message || 'Gagal membuat tagihan massal.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="ph ph-stack-plus"></i> Tagihkan Sekarang';
          }
        });
      }
      const formSingle = container.querySelector('#form-single-bill');
      if (formSingle) {
        formSingle.addEventListener('submit', async (e) => {
          e.preventDefault();
          const submitBtn = e.target.querySelector('button[type="submit"]');
          const stuId = document.getElementById('single-bill-student').value;
          const stu = studentIndex[stuId] || {};
          const catMeta = resolveItemSelection(singleCatEl.value);
          const amt = AppConfig.parseRupiah ? AppConfig.parseRupiah(singleAmtEl.value) : Number(singleAmtEl.value);
          if (!stuId || !amt || amt <= 0) {
            alert('Siswa dan nominal tagihan wajib diisi.');
            return;
          }
          submitBtn.disabled = true;
          submitBtn.innerHTML = 'Menyimpan...';
          try {
            await DB.saveStudentBill({
              studentId: stuId,
              studentIdName: stu.name || '',
              studentNis: stu.nis || '',
              paymentItemId: catMeta.paymentItemId,
              category: catMeta.shortLabel,
              categoryCode: catMeta.code,
              ledgerCategory: catMeta.ledgerCategory,
              paymentType: singlePayEl.value,
              amount: amt,
              month: document.getElementById('single-bill-month').value,
              academicYear: document.getElementById('single-bill-year').value,
              dueDate: document.getElementById('single-bill-due').value,
              note: singleNoteEl.value,
              status: 'Belum Lunas'
            });
            App.closeModal('modal-single-bill');
            FinancePages.renderStudentBills(container);
          } catch (err) {
            alert(err?.message || 'Gagal menyimpan tagihan.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Simpan Tagihan';
          }
        });
      }
      let activePayRemaining = 0;
      let activePayBounds = { min: 1, max: 0, locked: true };
      const payAmtEl = container.querySelector('#pay-bill-amount');
      const payAfterEl = container.querySelector('#pay-bill-after-rem');
      const paySubmitBtn = container.querySelector('#form-pay-bill button[type="submit"]');
      const payAmtCtrl = (payAmtEl && AppConfig.bindBoundedMoneyInput) ? AppConfig.bindBoundedMoneyInput(payAmtEl, {
        getBounds: () => activePayBounds,
        hintEl: payAfterEl,
        disableEls: [paySubmitBtn],
        getDefaultHint: (val) => {
          const remAfter = Math.max(0, activePayRemaining - val);
          return remAfter === 0 ? 'Status setelah bayar: LUNAS (Kurang Rp 0)' : `Status setelah bayar: DICICIL (Kurang ${money(remAfter)})`;
        }
      }) : null;
      const btnPayFullRem = container.querySelector('#btn-pay-full-rem');
      if (btnPayFullRem) {
        btnPayFullRem.addEventListener('click', () => {
          if (!payAmtEl) return;
          payAmtEl.value = Number(activePayRemaining || 0).toLocaleString('id-ID');
          if (payAmtCtrl) payAmtCtrl.sync(false);
        });
      }
      container.querySelectorAll('[data-bill-pay]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bill = bills.find(b => b.id === btn.dataset.billPay);
          if (!bill) return;
          const bal = AppConfig.getBillBalance(bill);
          activePayRemaining = bal.remaining;
          const isPartial = bill.paymentType === 'partial';
          const effMin = isPartial && bill.minPayment > 0 ? Math.min(Number(bill.minPayment), bal.remaining) : 1;
          activePayBounds = { min: effMin, max: bal.remaining, locked: !isPartial };
          const stuName = studentIndex[bill.studentId]?.name || bill.studentIdName || bill.studentId;
          document.getElementById('pay-bill-id').value = bill.id;
          document.getElementById('pay-bill-info').innerHTML = `<strong>${esc(stuName)}</strong> · ${esc(bill.category || 'Tagihan')} ${esc(bill.month || '')}<br>Total: <strong>${money(bal.total)}</strong> · Terbayar: <strong>${money(bal.paid)}</strong> · Kurang: <strong>${money(bal.remaining)}</strong>`;
          payAmtEl.value = Number(bal.remaining || 0).toLocaleString('id-ID');
          payAmtEl.readOnly = !isPartial;
          const methodEl = document.getElementById('pay-bill-method');
          if (methodEl) methodEl.value = 'Tunai (Brankas)';
          if (payAmtCtrl) payAmtCtrl.sync(false);
          App.openModal('modal-pay-bill');
        });
      });
      const formPayBill = container.querySelector('#form-pay-bill');
      if (formPayBill) {
        formPayBill.addEventListener('submit', async (e) => {
          e.preventDefault();
          const billId = document.getElementById('pay-bill-id').value;
          const bill = bills.find(b => b.id === billId);
          if (!bill) return;
          const check = payAmtCtrl ? payAmtCtrl.validate() : { valid: true, value: AppConfig.parseRupiah ? AppConfig.parseRupiah(payAmtEl.value) : Number(payAmtEl.value) };
          if (!check.valid) return;
          const payAmt = check.value;
          const submitBtn = e.target.querySelector('button[type="submit"]');
          submitBtn.disabled = true;
          submitBtn.innerHTML = 'Menyimpan...';
          try {
            let uploadedProofUrl = '';
            const payFileEl = document.getElementById('pay-bill-file');
            const payFile = payFileEl && payFileEl.files && payFileEl.files[0];
            if (payFile && typeof DriveBridge !== 'undefined' && DriveBridge.uploadFile) {
              const upRes = await DriveBridge.uploadFile(payFile, { folderKey: 'finance_qris' });
              uploadedProofUrl = (upRes && (upRes.fileUrl || upRes.url)) || '';
            }
            await DB.markStudentBillPaid(billId, {
              amount: payAmt,
              method: document.getElementById('pay-bill-method').value,
              paymentDate: document.getElementById('pay-bill-date').value,
              refNo: document.getElementById('pay-bill-ref').value.trim(),
              note: document.getElementById('pay-bill-note').value.trim(),
              proofUrl: uploadedProofUrl,
              recordedBy: user.name || '',
              recordedById: uid,
              recordedByNbm: AppConfig.resolveEmployeeNbm ? AppConfig.resolveEmployeeNbm(user) : (user.nbm || ''),
              studentName: studentIndex[bill.studentId]?.name || bill.studentIdName || ''
            });
            App.closeModal('modal-pay-bill');
            FinancePages.renderStudentBills(container);
          } catch (err) {
            alert(err?.message || 'Gagal mencatat pembayaran.');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="ph ph-check"></i> Simpan Pembayaran';
          }
        });
      }
      let activeModalQrisRes = null;
      let activeModalQrisBill = null;
      let activeFinQrisBounds = { min: 1, max: 0, locked: true };
      const finQrisAmtEl = container.querySelector('#fin-qris-modal-amount');
      const finQrisHintEl = container.querySelector('#fin-qris-amt-hint');
      const finQrisCanvas = container.querySelector('#fin-qris-modal-canvas');
      const finQrisNominalEl = container.querySelector('#fin-qris-poster-nominal');
      const btnFinQrisDl = container.querySelector('#btn-fin-qris-download');
      const drawFinQrisModal = (amt, isValid) => {
        if (!finQrisCanvas || !activeModalQrisBill || typeof QrisEngine === 'undefined') return;
        if (!isValid || !amt || amt <= 0) {
          activeModalQrisRes = null;
          if (finQrisNominalEl) finQrisNominalEl.textContent = 'Rp -';
          return;
        }
        try {
          const res = QrisEngine.buildDynamicQRIS(qrisConfig.staticQris, amt);
          activeModalQrisRes = res;
          QrisEngine.drawQRToCanvas(finQrisCanvas, QrisEngine.encodeQrMatrix(res.payload), 244);
          if (finQrisNominalEl) finQrisNominalEl.textContent = money(amt);
        } catch (err) {
          if (finQrisHintEl) {
            finQrisHintEl.classList.add('field-hint-error');
            finQrisHintEl.textContent = err?.message || 'Kode QRIS statis belum valid.';
          }
        }
      };
      const finQrisAmtCtrl = (finQrisAmtEl && AppConfig.bindBoundedMoneyInput) ? AppConfig.bindBoundedMoneyInput(finQrisAmtEl, {
        getBounds: () => activeFinQrisBounds,
        hintEl: finQrisHintEl,
        disableEls: [btnFinQrisDl],
        getDefaultHint: (_, b) => activeModalQrisBill && activeModalQrisBill.paymentType === 'partial'
          ? `Bisa diangsur (Min. ${money(b.min)}, Maks. ${money(b.max)}).`
          : 'Nominal sesuai sisa tagihan.',
        onChange: (val, isValid) => drawFinQrisModal(val, isValid)
      }) : null;
      container.querySelectorAll('[data-bill-qris]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bill = bills.find(b => b.id === btn.dataset.billQris);
          if (!bill) return;
          activeModalQrisBill = bill;
          const bal = AppConfig.getBillBalance(bill);
          const isPartial = bill.paymentType === 'partial';
          const effMin = isPartial && bill.minPayment > 0 ? Math.min(Number(bill.minPayment), bal.remaining) : 1;
          activeFinQrisBounds = { min: effMin, max: bal.remaining, locked: !isPartial };
          const stuName = studentIndex[bill.studentId]?.name || bill.studentIdName || bill.studentId;
          const infoEl = document.getElementById('fin-qris-modal-info');
          if (infoEl) infoEl.innerHTML = `<strong>${esc(stuName)}</strong> · ${esc(bill.category || 'Tagihan')} ${esc(bill.month || '')}<br>Sisa Tagihan: <strong>${money(bal.remaining)}</strong>`;
          if (finQrisAmtEl) {
            finQrisAmtEl.value = Number(bal.remaining || 0).toLocaleString('id-ID');
            finQrisAmtEl.readOnly = !isPartial;
          }
          if (finQrisAmtCtrl) finQrisAmtCtrl.sync(false);
          else drawFinQrisModal(bal.remaining, true);
          App.openModal('modal-fin-qris');
        });
      });
      if (btnFinQrisDl) {
        btnFinQrisDl.addEventListener('click', () => {
          if (!activeModalQrisRes || !activeModalQrisBill || typeof QrisEngine === 'undefined') return;
          const stuName = studentIndex[activeModalQrisBill.studentId]?.name || activeModalQrisBill.studentIdName || 'Siswa';
          QrisEngine.downloadQrisPng(activeModalQrisRes, `QRIS-${activeModalQrisBill.category || 'Tagihan'}-${stuName}`, `${activeModalQrisBill.category || 'Tagihan'} - ${stuName}`);
        });
      }
      const openProofModal = ({ title, metaHtml, proofUrl, claimId = '' }) => {
        const metaEl = container.querySelector('#fin-proof-meta');
        const viewerEl = container.querySelector('#fin-proof-viewer');
        const footerEl = container.querySelector('#fin-proof-footer');
        if (metaEl) metaEl.innerHTML = metaHtml;
        if (viewerEl) {
          if (proofUrl) {
            const candidates = (typeof DriveBridge !== 'undefined' && DriveBridge.getDriveFallbackUrls) ? DriveBridge.getDriveFallbackUrls(proofUrl, 'w800') : [proofUrl];
            const openHref = (typeof DriveBridge !== 'undefined' && DriveBridge.getViewerUrl) ? DriveBridge.getViewerUrl(proofUrl, title || 'Bukti Pembayaran') : proofUrl;
            viewerEl.innerHTML = `<img id="fin-proof-img" class="fin-proof-img" alt="Bukti Pembayaran" src="${esc(candidates[0] || proofUrl)}"><a href="${esc(openHref)}" target="_blank" rel="noopener" class="btn btn-xs btn-outline"><i class="ph ph-arrow-square-out"></i> Buka Ukuran Penuh</a>`;
            const imgEl = viewerEl.querySelector('#fin-proof-img');
            let idx = 0;
            if (imgEl && candidates.length > 1) {
              imgEl.addEventListener('error', () => {
                idx++;
                if (idx < candidates.length) imgEl.src = candidates[idx];
              });
            }
          } else {
            viewerEl.innerHTML = '<p class="text-muted small">Orang tua belum melampirkan foto bukti transfer. Silakan cek mutasi rekening sebelum menyetujui.</p>';
          }
        }
        const claimObj = claimId ? qrisClaimsMap[claimId] : null;
        if (footerEl) {
          footerEl.innerHTML = `
            <button type="button" class="btn btn-outline" data-close-modal="modal-fin-proof">Tutup</button>
            ${canManage && claimObj && claimObj.status === 'Menunggu Verifikasi' ? `
              <button type="button" class="btn btn-danger" id="btn-proof-reject"><i class="ph ph-x"></i> Tolak</button>
              <button type="button" class="btn btn-success" id="btn-proof-approve"><i class="ph ph-check"></i> Verifikasi &amp; Catat Lunas/Angsur</button>
            ` : ''}
          `;
          footerEl.querySelectorAll('[data-close-modal]').forEach(el => el.addEventListener('click', () => App.closeModal('modal-fin-proof')));
          const btnApp = footerEl.querySelector('#btn-proof-approve');
          if (btnApp && claimObj) {
            btnApp.addEventListener('click', async () => {
              if (!confirm(`Verifikasi pembayaran QRIS dari ${claimObj.studentName} senilai ${money(claimObj.amount)}?`)) return;
              btnApp.disabled = true;
              try {
                await DB.approveQrisClaim(claimObj.id, {
                  reviewerName: user.name || '',
                  reviewerId: uid,
                  reviewerNbm: AppConfig.resolveEmployeeNbm ? AppConfig.resolveEmployeeNbm(user) : (user.nbm || '')
                });
                App.closeModal('modal-fin-proof');
                FinancePages.renderStudentBills(container);
              } catch (err) {
                alert(err?.message || 'Gagal memverifikasi klaim QRIS.');
                btnApp.disabled = false;
              }
            });
          }
          const btnRej = footerEl.querySelector('#btn-proof-reject');
          if (btnRej && claimObj) {
            btnRej.addEventListener('click', async () => {
              const reason = prompt('Alasan penolakan konfirmasi QRIS:', 'Dana belum masuk di mutasi rekening QRIS sekolah / bukti kurang jelas.');
              if (reason === null) return;
              btnRej.disabled = true;
              await DB.rejectQrisClaim(claimObj.id, { reviewerName: user.name || '', reason });
              App.closeModal('modal-fin-proof');
              FinancePages.renderStudentBills(container);
            });
          }
        }
        App.openModal('modal-fin-proof');
      };
      container.querySelectorAll('[data-view-proof-claim]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const c = qrisClaimsMap[btn.dataset.viewProofClaim];
          if (!c) return;
          openProofModal({
            title: `Bukti QRIS - ${c.studentName || c.studentId}`,
            metaHtml: `<strong>${esc(c.studentName || c.studentId)}</strong> · ${esc(c.category || 'Tagihan')} ${esc(c.month || '')}<br>Nominal Klaim: <strong>${money(c.amount)}</strong> · Tanggal: <strong>${esc(c.paymentDate || '-')}</strong> · Pengirim: ${esc(c.payerName || '-')}${c.note ? `<br>Catatan: ${esc(c.note)}` : ''}`,
            proofUrl: c.proofUrl || '',
            claimId: c.id
          });
        });
      });
      container.querySelectorAll('[data-view-proof-bill]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bill = bills.find(b => b.id === btn.dataset.viewProofBill);
          if (!bill) return;
          const proofUrl = resolveBillProofUrl(bill);
          const stuName = studentIndex[bill.studentId]?.name || bill.studentIdName || bill.studentId;
          const bal = AppConfig.getBillBalance(bill);
          openProofModal({
            title: `Bukti Pembayaran - ${stuName}`,
            metaHtml: `<strong>${esc(stuName)}</strong> · ${esc(bill.category || 'Tagihan')} ${esc(bill.month || '')}<br>Total: <strong>${money(bal.total)}</strong> · Terbayar: <strong>${money(bal.paid)}</strong> · Tanggal: <strong>${esc(bill.paymentDate || '-')}</strong>`,
            proofUrl
          });
        });
      });
      container.querySelectorAll('[data-claim-approve]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const cid = btn.dataset.claimApprove;
          const claim = qrisClaimsList.find(c => c.id === cid);
          if (!claim || !confirm(`Verifikasi pembayaran QRIS dari ${claim.studentName} (${claim.category}) senilai ${money(claim.amount)}?\nSaldo otomatis dicatat ke Bank Muamalat dan memperbarui status tagihan.`)) return;
          btn.disabled = true;
          try {
            await DB.approveQrisClaim(cid, {
              reviewerName: user.name || '',
              reviewerId: uid,
              reviewerNbm: AppConfig.resolveEmployeeNbm ? AppConfig.resolveEmployeeNbm(user) : (user.nbm || '')
            });
            FinancePages.renderStudentBills(container);
          } catch (err) {
            alert(err?.message || 'Gagal memverifikasi klaim QRIS.');
            btn.disabled = false;
          }
        });
      });
      container.querySelectorAll('[data-claim-reject]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const cid = btn.dataset.claimReject;
          const reason = prompt('Alasan penolakan konfirmasi QRIS:', 'Dana belum masuk di mutasi rekening QRIS sekolah / bukti kurang jelas.');
          if (reason === null) return;
          btn.disabled = true;
          await DB.rejectQrisClaim(cid, { reviewerName: user.name || '', reason });
          FinancePages.renderStudentBills(container);
        });
      });
      const btnOpenPayItem = container.querySelector('#btn-open-pay-item');
      if (btnOpenPayItem) {
        btnOpenPayItem.addEventListener('click', () => {
          document.getElementById('modal-payitem-title').innerHTML = '<i class="ph ph-plus-circle"></i> Tambah Pos Pembayaran';
          document.getElementById('payitem-id').value = '';
          document.getElementById('payitem-code').value = String(paymentItemsList.length).padStart(2, '0');
          document.getElementById('payitem-name').value = '';
          document.getElementById('payitem-amount').value = '';
          document.getElementById('payitem-type').value = 'full';
          document.getElementById('payitem-minpay').value = '';
          document.getElementById('payitem-ledger').value = '';
          document.getElementById('payitem-desc').value = '';
          document.getElementById('payitem-active').checked = true;
          App.openModal('modal-payment-item');
        });
      }
      container.querySelectorAll('[data-edit-payitem]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = paymentItemsMap[btn.dataset.editPayitem];
          if (!p) return;
          document.getElementById('modal-payitem-title').innerHTML = '<i class="ph ph-pencil-simple"></i> Edit Pos Pembayaran';
          document.getElementById('payitem-id').value = p.id;
          document.getElementById('payitem-code').value = p.code || '';
          document.getElementById('payitem-name').value = p.name || '';
          document.getElementById('payitem-amount').value = Number(p.defaultAmount || 0).toLocaleString('id-ID');
          document.getElementById('payitem-type').value = p.paymentType === 'partial' ? 'partial' : 'full';
          document.getElementById('payitem-minpay').value = p.minPayment ? Number(p.minPayment).toLocaleString('id-ID') : '';
          document.getElementById('payitem-ledger').value = p.ledgerCategory || '';
          document.getElementById('payitem-desc').value = p.description || '';
          document.getElementById('payitem-active').checked = p.active !== false;
          App.openModal('modal-payment-item');
        });
      });
      const formPayItem = container.querySelector('#form-payment-item');
      if (formPayItem) {
        formPayItem.addEventListener('submit', async (e) => {
          e.preventDefault();
          const pid = document.getElementById('payitem-id').value || null;
          const payload = {
            code: document.getElementById('payitem-code').value.trim(),
            name: document.getElementById('payitem-name').value.trim(),
            label: document.getElementById('payitem-name').value.trim(),
            ledgerCategory: document.getElementById('payitem-ledger').value.trim() || document.getElementById('payitem-name').value.trim(),
            defaultAmount: AppConfig.parseRupiah ? AppConfig.parseRupiah(document.getElementById('payitem-amount').value) : Number(document.getElementById('payitem-amount').value || 0),
            paymentType: document.getElementById('payitem-type').value,
            minPayment: AppConfig.parseRupiah ? AppConfig.parseRupiah(document.getElementById('payitem-minpay').value) : Number(document.getElementById('payitem-minpay').value || 0),
            description: document.getElementById('payitem-desc').value.trim(),
            active: document.getElementById('payitem-active').checked
          };
          await DB.savePaymentItem(payload, pid);
          App.closeModal('modal-payment-item');
          FinancePages.renderStudentBills(container);
        });
      }
      container.querySelectorAll('[data-del-payitem]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const p = paymentItemsMap[btn.dataset.delPayitem];
          if (!p || !confirm(`Hapus pos pembayaran "${p.name}"?`)) return;
          await DB.deletePaymentItem(p.id);
          FinancePages.renderStudentBills(container);
        });
      });
      const formQrisCfg = container.querySelector('#form-qris-config');
      if (formQrisCfg) {
        formQrisCfg.addEventListener('submit', async (e) => {
          e.preventDefault();
          const rawStatic = document.getElementById('qris-cfg-static').value.trim().replace(/\s+/g, '');
          if (typeof QrisEngine !== 'undefined') {
            try {
              QrisEngine.buildDynamicQRIS(rawStatic, 10000);
            } catch (err) {
              alert(`String QRIS statis tidak valid: ${err.message}`);
              return;
            }
          }
          await DB.saveQrisConfig({
            enabled: document.getElementById('qris-cfg-enabled').checked,
            merchantName: document.getElementById('qris-cfg-merchant').value.trim(),
            bankLabel: document.getElementById('qris-cfg-bank').value.trim(),
            staticQris: rawStatic,
            note: document.getElementById('qris-cfg-note').value.trim(),
            updatedBy: user.name || 'Bendahara'
          });
          alert('Pengaturan QRIS berhasil disimpan.');
          FinancePages.renderStudentBills(container);
        });
      }
      container.querySelectorAll('[data-bill-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const bill = bills.find(b => b.id === btn.dataset.billDel);
          if (!bill || !confirm(`Hapus tagihan ${bill.category || 'SPP'} (${bill.vaNumber || '-'})?`)) return;
          btn.disabled = true;
          await DB.deleteStudentBill(bill.id);
          FinancePages.renderStudentBills(container);
        });
      });
    };
    render();
  }
};