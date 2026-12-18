const AddressPicker = (() => {
  const BASE_URL = 'https://www.emsifa.com/api-wilayah-indonesia/v2';
  const CACHE_PREFIX = 'musada_wilayah_v2_';
  const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const memCache = new Map();
  const inFlight = new Map();
  async function fetchRegionList(endpoint) {
    if (memCache.has(endpoint)) return memCache.get(endpoint);
    if (inFlight.has(endpoint)) return inFlight.get(endpoint);
    const cacheKey = `${CACHE_PREFIX}${endpoint}`;
    try {
      const cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed && Array.isArray(parsed.data) && Date.now() - Number(parsed.ts || 0) < CACHE_TTL_MS) {
          memCache.set(endpoint, parsed.data);
          return parsed.data;
        }
      }
    } catch (_e) {}
    const req = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      try {
        const res = await fetch(`${BASE_URL}/${endpoint}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`Gagal memuat data wilayah (${res.status}).`);
        const json = await res.json();
        const list = Array.isArray(json) ? json : (Array.isArray(json?.data) ? json.data : []);
        memCache.set(endpoint, list);
        try {
          localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: list }));
        } catch (_e) {}
        return list;
      } finally {
        clearTimeout(timer);
        inFlight.delete(endpoint);
      }
    })();
    inFlight.set(endpoint, req);
    return req;
  }
  function getProvinces() {
    return fetchRegionList('provinces.json');
  }
  function getRegencies(provinceId) {
    if (!provinceId) return Promise.resolve([]);
    return fetchRegionList(`regencies/${provinceId}.json`);
  }
  function getDistricts(regencyId) {
    if (!regencyId) return Promise.resolve([]);
    return fetchRegionList(`districts/${regencyId}.json`);
  }
  function getVillages(districtId) {
    if (!districtId) return Promise.resolve([]);
    return fetchRegionList(`villages/${districtId}.json`);
  }
  function normMatch(s = '') {
    return String(s || '')
      .toLowerCase()
      .replace(/^(kabupaten|kab\.?|kota|kecamatan|kec\.?|provinsi|prov\.?|desa|kelurahan|kel\.?)\s+/i, '')
      .replace(/[^a-z0-9]/g, '');
  }
  function findRegionMatch(list = [], id = '', name = '') {
    if (!Array.isArray(list) || !list.length) return null;
    if (id) {
      const byId = list.find((item) => String(item.id) === String(id));
      if (byId) return byId;
    }
    const target = normMatch(name);
    if (!target) return null;
    return list.find((item) => normMatch(item.name) === target) || list.find((item) => normMatch(item.name).includes(target)) || null;
  }
  function parseLegacyAddress(rawAddress = '') {
    const clean = String(rawAddress || '').trim();
    if (!clean) return {};
    const rtRwMatch = clean.match(/(?:,\s*)?\brt\.?\s*(\d+)\s*[/, ]+\s*(?:rw\.?\s*)?(\d+)\b/i);
    const postalMatch = clean.match(/\b(\d{5})\b\s*$/);
    const street = clean
      .replace(/(?:,\s*)?\brt\.?\s*\d+\s*[/, ]+\s*(?:rw\.?\s*)?\d+\b/gi, '')
      .replace(/(?:,\s*)?\bprov\.?\s+[^,]+(?:\s+\d{5})?$/i, '')
      .replace(/(?:,\s*)?\bkab\.?\s+[^,]+$/i, '')
      .replace(/\s+\b\d{5}\b\s*$/i, '')
      .replace(/\s*,\s*,+/g, ',')
      .replace(/^[\s,]+|[\s,]+$/g, '')
      .replace(/\s+/g, ' ');
    return {
      street,
      rt: rtRwMatch ? AppConfig.padRtRwNumber(rtRwMatch[1]) : '',
      rw: rtRwMatch ? AppConfig.padRtRwNumber(rtRwMatch[2]) : '',
      postalCode: postalMatch ? postalMatch[1] : ''
    };
  }
  function createComboBox(wrapperEl, options = {}) {
    const input = wrapperEl.querySelector('.addr-combo-input');
    const clearBtn = wrapperEl.querySelector('.addr-combo-clear');
    const menu = wrapperEl.querySelector('.addr-combo-menu');
    const esc = AppConfig.escapeHtml;
    let items = [];
    let selectedItem = null;
    let isLoading = false;
    let disabled = false;
    let highlightedIndex = -1;
    function syncClearBtn() {
      const show = !disabled && Boolean(input.value || selectedItem);
      if (clearBtn) clearBtn.classList.toggle('hidden', !show);
      input.classList.toggle('has-clear', show);
    }
    function renderMenu(query = '') {
      if (disabled) {
        menu.classList.add('hidden');
        return;
      }
      if (isLoading) {
        menu.innerHTML = '<div class="addr-combo-state">Memuat data wilayah...</div>';
        menu.classList.remove('hidden');
        return;
      }
      const q = String(query || '').trim().toLowerCase();
      const filtered = q
        ? items
            .filter((item) => String(item.name || '').toLowerCase().includes(q))
            .sort((a, b) => {
              const as = String(a.name || '').toLowerCase().startsWith(q) ? 0 : 1;
              const bs = String(b.name || '').toLowerCase().startsWith(q) ? 0 : 1;
              return as !== bs ? as - bs : String(a.name || '').localeCompare(String(b.name || ''), 'id');
            })
        : items;
      if (!filtered.length) {
        menu.innerHTML = `<div class="addr-combo-state">${items.length ? 'Wilayah tidak ditemukan' : (options.emptyText || 'Pilih wilayah induk terlebih dahulu')}</div>`;
        menu.classList.remove('hidden');
        return;
      }
      const capped = filtered.slice(0, 80);
      menu.innerHTML = capped.map((item, idx) => {
        const active = selectedItem && String(selectedItem.id) === String(item.id) ? ' active' : '';
        const hi = idx === highlightedIndex ? ' highlighted' : '';
        const sub = item.postal_code ? `<small>${esc(item.postal_code)}</small>` : '';
        return `<button type="button" class="addr-combo-option${active}${hi}" data-id="${esc(item.id)}" data-idx="${idx}"><span>${esc(item.name)}</span>${sub}</button>`;
      }).join('');
      menu.classList.remove('hidden');
    }
    function closeMenu() {
      menu.classList.add('hidden');
      highlightedIndex = -1;
      if (selectedItem && input.value !== selectedItem.name) {
        input.value = selectedItem.name;
      } else if (!selectedItem && input.value && !options.allowCustom) {
        input.value = options.customValue || '';
      }
      syncClearBtn();
    }
    function chooseItem(item, emit = true) {
      selectedItem = item || null;
      input.value = item ? item.name : '';
      options.customValue = '';
      menu.classList.add('hidden');
      highlightedIndex = -1;
      syncClearBtn();
      if (emit && typeof options.onSelect === 'function') options.onSelect(selectedItem);
    }
    input.addEventListener('focus', () => {
      if (disabled) return;
      highlightedIndex = -1;
      renderMenu(selectedItem && input.value === selectedItem.name ? '' : input.value);
    });
    input.addEventListener('input', () => {
      if (disabled) return;
      highlightedIndex = 0;
      if (selectedItem && input.value !== selectedItem.name) {
        selectedItem = null;
      }
      syncClearBtn();
      renderMenu(input.value);
    });
    input.addEventListener('keydown', (ev) => {
      if (disabled) return;
      const opts = Array.from(menu.querySelectorAll('.addr-combo-option'));
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        if (menu.classList.contains('hidden')) renderMenu('');
        if (opts.length) {
          highlightedIndex = Math.min(opts.length - 1, highlightedIndex + 1);
          opts.forEach((el, i) => el.classList.toggle('highlighted', i === highlightedIndex));
          opts[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
        }
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (opts.length) {
          highlightedIndex = Math.max(0, highlightedIndex - 1);
          opts.forEach((el, i) => el.classList.toggle('highlighted', i === highlightedIndex));
          opts[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
        }
      } else if (ev.key === 'Enter' && !menu.classList.contains('hidden')) {
        const targetEl = opts[highlightedIndex >= 0 ? highlightedIndex : 0];
        if (targetEl) {
          ev.preventDefault();
          const item = items.find((x) => String(x.id) === String(targetEl.dataset.id));
          if (item) chooseItem(item, true);
        }
      } else if (ev.key === 'Escape') {
        closeMenu();
        input.blur();
      }
    });
    input.addEventListener('blur', () => {
      setTimeout(closeMenu, 140);
    });
    menu.addEventListener('mousedown', (ev) => {
      const btn = ev.target.closest('.addr-combo-option');
      if (!btn) return;
      ev.preventDefault();
      const item = items.find((x) => String(x.id) === String(btn.dataset.id));
      if (item) chooseItem(item, true);
    });
    clearBtn?.addEventListener('mousedown', (ev) => {
      ev.preventDefault();
      if (disabled) return;
      chooseItem(null, true);
      input.focus();
    });
    return {
      setItems(nextItems = []) {
        items = Array.isArray(nextItems) ? nextItems : [];
        isLoading = false;
      },
      setLoading(flag) {
        isLoading = Boolean(flag);
        if (!menu.classList.contains('hidden')) renderMenu(input.value);
      },
      setSelected(item = null, fallbackName = '') {
        selectedItem = item || null;
        options.customValue = item ? '' : String(fallbackName || '');
        input.value = item ? item.name : options.customValue;
        syncClearBtn();
      },
      setDisabled(flag) {
        disabled = Boolean(flag);
        input.disabled = disabled;
        if (disabled) menu.classList.add('hidden');
        syncClearBtn();
      },
      getSelected() {
        return selectedItem;
      },
      getDisplayValue() {
        return selectedItem ? selectedItem.name : (options.customValue || input.value.trim());
      }
    };
  }
  function mount(containerEl, opts = {}) {
    if (!containerEl) return null;
    const esc = AppConfig.escapeHtml;
    const pfx = String(opts.prefix || 'addr').replace(/[^a-zA-Z0-9_-]/g, '');
    const showHamlet = Boolean(opts.showHamlet);
    const initialRaw = opts.initialDetail && typeof opts.initialDetail === 'object' ? opts.initialDetail : {};
    const legacyParsed = !initialRaw.street && !initialRaw.village && opts.fallbackText ? parseLegacyAddress(opts.fallbackText) : {};
    const state = {
      ...AppConfig.normalizeAddressDetail({ ...legacyParsed, ...initialRaw }),
      fallbackText: String(opts.fallbackText || '').trim()
    };
    const renderComboField = (key, label, placeholder) => `
      <div class="profile-form-group">
        <label for="${pfx}-${key}">${esc(label)}</label>
        <div class="addr-combo" data-combo="${key}">
          <input type="text" class="addr-combo-input" id="${pfx}-${key}" autocomplete="off" placeholder="${esc(placeholder)}" value="">
          <button type="button" class="addr-combo-clear hidden" aria-label="Hapus pilihan ${esc(label)}" title="Hapus"><i class="ph ph-x"></i></button>
          <i class="ph ph-caret-down addr-combo-caret"></i>
          <div class="addr-combo-menu hidden"></div>
        </div>
      </div>
    `;
    const hamletHtml = showHamlet ? `
      <div class="profile-form-group">
        <label for="${pfx}-hamlet">Dusun / Lingkungan (Opsional)</label>
        <input type="text" id="${pfx}-hamlet" value="${esc(state.hamlet)}" placeholder="Contoh: Krajan">
      </div>
    ` : '';
    const legacyHintHtml = state.fallbackText && !initialRaw.province && !initialRaw.regency ? `
      <div class="addr-legacy-hint">
        <i class="ph ph-info"></i>
        <span>Alamat sebelumnya: <strong>${esc(state.fallbackText)}</strong> (pilih Provinsi s.d. Desa agar tersinkron otomatis)</span>
      </div>
    ` : '';
    containerEl.innerHTML = `
      <div class="addr-picker-box">
        ${legacyHintHtml}
        <div class="addr-api-error hidden" id="${pfx}-api-error">
          <i class="ph ph-warning-circle"></i>
          <span id="${pfx}-api-error-text">Gagal memuat daftar wilayah Indonesia.</span>
          <button type="button" class="btn btn-outline btn-xs" id="${pfx}-btn-retry">Coba Lagi</button>
        </div>
        <div class="profile-form-grid">
          ${renderComboField('province', 'Provinsi', 'Pilih / cari Provinsi...')}
          ${renderComboField('regency', 'Kabupaten / Kota', 'Pilih Kab. / Kota...')}
          ${renderComboField('district', 'Kecamatan', 'Pilih Kecamatan...')}
          ${renderComboField('village', 'Desa / Kelurahan', 'Pilih Desa / Kel....')}
          ${hamletHtml}
          <div class="profile-form-group${showHamlet ? '' : ' profile-span-2'}">
            <label for="${pfx}-postal">Kode Pos</label>
            <input type="text" id="${pfx}-postal" maxlength="5" inputmode="numeric" value="${esc(state.postalCode)}" placeholder="Terisi otomatis / isi 5 digit">
          </div>
          <div class="profile-form-group profile-span-2">
            <label for="${pfx}-street">Alamat Jalan / Blok / Perumahan / No. Rumah</label>
            <input type="text" id="${pfx}-street" value="${esc(state.street)}" placeholder="Contoh: Jl. Pemuda Blok A No. 12">
          </div>
          <div class="profile-form-group">
            <label for="${pfx}-rt">RT (Otomatis 3 Digit)</label>
            <input type="text" id="${pfx}-rt" maxlength="4" inputmode="numeric" value="${esc(state.rt)}" placeholder="Contoh: 013">
          </div>
          <div class="profile-form-group">
            <label for="${pfx}-rw">RW (Otomatis 3 Digit)</label>
            <input type="text" id="${pfx}-rw" maxlength="4" inputmode="numeric" value="${esc(state.rw)}" placeholder="Contoh: 004">
          </div>
        </div>
        <div class="addr-preview-box">
          <div class="addr-preview-label">Format Alamat Standar Tersimpan:</div>
          <div class="addr-preview-value" id="${pfx}-preview">-</div>
        </div>
      </div>
    `;
    const errBox = containerEl.querySelector(`#${pfx}-api-error`);
    const errText = containerEl.querySelector(`#${pfx}-api-error-text`);
    const retryBtn = containerEl.querySelector(`#${pfx}-btn-retry`);
    const streetEl = containerEl.querySelector(`#${pfx}-street`);
    const rtEl = containerEl.querySelector(`#${pfx}-rt`);
    const rwEl = containerEl.querySelector(`#${pfx}-rw`);
    const postalEl = containerEl.querySelector(`#${pfx}-postal`);
    const hamletEl = showHamlet ? containerEl.querySelector(`#${pfx}-hamlet`) : null;
    const previewEl = containerEl.querySelector(`#${pfx}-preview`);
    let isDisabled = false;
    function showError(msg) {
      if (errText) errText.textContent = msg;
      errBox?.classList.remove('hidden');
    }
    function hideError() {
      errBox?.classList.add('hidden');
    }
    function emitChange() {
      const current = getValue();
      if (previewEl) previewEl.textContent = current.formatted || '-';
      if (typeof opts.onChange === 'function') opts.onChange(current);
    }
    const provCombo = createComboBox(containerEl.querySelector('[data-combo="province"]'), {
      emptyText: 'Daftar provinsi belum tersedia',
      onSelect: async (item) => {
        state.provinceId = item?.id || '';
        state.province = item?.name || '';
        state.regencyId = '';
        state.regency = '';
        state.districtId = '';
        state.district = '';
        state.villageId = '';
        state.village = '';
        regCombo.setSelected(null, '');
        regCombo.setItems([]);
        distCombo.setSelected(null, '');
        distCombo.setItems([]);
        vilCombo.setSelected(null, '');
        vilCombo.setItems([]);
        emitChange();
        if (item?.id) await loadRegencies(item.id);
      }
    });
    const regCombo = createComboBox(containerEl.querySelector('[data-combo="regency"]'), {
      emptyText: 'Pilih Provinsi terlebih dahulu',
      onSelect: async (item) => {
        state.regencyId = item?.id || '';
        state.regency = item?.name || '';
        state.districtId = '';
        state.district = '';
        state.villageId = '';
        state.village = '';
        distCombo.setSelected(null, '');
        distCombo.setItems([]);
        vilCombo.setSelected(null, '');
        vilCombo.setItems([]);
        emitChange();
        if (item?.id) await loadDistricts(item.id);
      }
    });
    const distCombo = createComboBox(containerEl.querySelector('[data-combo="district"]'), {
      emptyText: 'Pilih Kabupaten / Kota terlebih dahulu',
      onSelect: async (item) => {
        state.districtId = item?.id || '';
        state.district = item?.name || '';
        state.villageId = '';
        state.village = '';
        vilCombo.setSelected(null, '');
        vilCombo.setItems([]);
        emitChange();
        if (item?.id) await loadVillages(item.id);
      }
    });
    const vilCombo = createComboBox(containerEl.querySelector('[data-combo="village"]'), {
      emptyText: 'Pilih Kecamatan terlebih dahulu',
      onSelect: (item) => {
        state.villageId = item?.id || '';
        state.village = item?.name || '';
        if (item?.postal_code && postalEl) {
          postalEl.value = String(item.postal_code).trim();
          state.postalCode = postalEl.value;
        }
        emitChange();
      }
    });
    async function loadVillages(districtId, hydrateTarget = null) {
      try {
        hideError();
        vilCombo.setLoading(true);
        const list = await getVillages(districtId);
        vilCombo.setItems(list);
        const target = hydrateTarget || state;
        const match = findRegionMatch(list, target.villageId, target.village);
        if (match) {
          state.villageId = match.id;
          state.village = match.name;
          vilCombo.setSelected(match);
          if (!state.postalCode && match.postal_code && postalEl) {
            state.postalCode = String(match.postal_code).trim();
            postalEl.value = state.postalCode;
          }
        } else if (target.village) {
          vilCombo.setSelected(null, target.village);
        }
        emitChange();
      } catch (err) {
        vilCombo.setLoading(false);
        showError(err.message || 'Gagal memuat daftar Desa/Kelurahan.');
      }
    }
    async function loadDistricts(regencyId, hydrateTarget = null) {
      try {
        hideError();
        distCombo.setLoading(true);
        const list = await getDistricts(regencyId);
        distCombo.setItems(list);
        const target = hydrateTarget || state;
        const match = findRegionMatch(list, target.districtId, target.district);
        if (match) {
          state.districtId = match.id;
          state.district = match.name;
          distCombo.setSelected(match);
          await loadVillages(match.id, target);
        } else if (target.district) {
          distCombo.setSelected(null, target.district);
        }
        emitChange();
      } catch (err) {
        distCombo.setLoading(false);
        showError(err.message || 'Gagal memuat daftar Kecamatan.');
      }
    }
    async function loadRegencies(provinceId, hydrateTarget = null) {
      try {
        hideError();
        regCombo.setLoading(true);
        const list = await getRegencies(provinceId);
        regCombo.setItems(list);
        const target = hydrateTarget || state;
        const match = findRegionMatch(list, target.regencyId, target.regency);
        if (match) {
          state.regencyId = match.id;
          state.regency = match.name;
          regCombo.setSelected(match);
          await loadDistricts(match.id, target);
        } else if (target.regency) {
          regCombo.setSelected(null, target.regency);
        }
        emitChange();
      } catch (err) {
        regCombo.setLoading(false);
        showError(err.message || 'Gagal memuat daftar Kabupaten/Kota.');
      }
    }
    async function hydrateRegions(targetDetail = state) {
      try {
        hideError();
        provCombo.setLoading(true);
        const provinces = await getProvinces();
        provCombo.setItems(provinces);
        const match = findRegionMatch(provinces, targetDetail.provinceId, targetDetail.province);
        if (match) {
          state.provinceId = match.id;
          state.province = match.name;
          provCombo.setSelected(match);
          await loadRegencies(match.id, targetDetail);
        } else {
          provCombo.setSelected(null, targetDetail.province || '');
          regCombo.setSelected(null, targetDetail.regency || '');
          distCombo.setSelected(null, targetDetail.district || '');
          vilCombo.setSelected(null, targetDetail.village || '');
        }
        emitChange();
      } catch (err) {
        provCombo.setLoading(false);
        showError(err.message || 'Gagal terhubung ke API wilayah Indonesia.');
      }
    }
    retryBtn?.addEventListener('click', () => hydrateRegions(state));
    streetEl?.addEventListener('input', emitChange);
    postalEl?.addEventListener('input', emitChange);
    hamletEl?.addEventListener('input', emitChange);
    [rtEl, rwEl].forEach((el) => {
      el?.addEventListener('input', emitChange);
      el?.addEventListener('blur', () => {
        el.value = AppConfig.padRtRwNumber(el.value);
        emitChange();
      });
    });
    function getValue() {
      const detail = AppConfig.normalizeAddressDetail({
        street: streetEl?.value || '',
        rt: rtEl?.value || '',
        rw: rwEl?.value || '',
        hamlet: hamletEl?.value || state.hamlet || '',
        village: vilCombo.getDisplayValue() || state.village || '',
        district: distCombo.getDisplayValue() || state.district || '',
        regency: regCombo.getDisplayValue() || state.regency || '',
        province: provCombo.getDisplayValue() || state.province || '',
        postalCode: postalEl?.value || '',
        provinceId: state.provinceId || '',
        regencyId: state.regencyId || '',
        districtId: state.districtId || '',
        villageId: state.villageId || ''
      });
      const formatted = AppConfig.composeIndonesianAddress(detail);
      return {
        detail,
        formatted: formatted || (detail.street ? detail.street : state.fallbackText || '')
      };
    }
    async function setValue(nextDetail = {}, nextFallbackText = '') {
      const norm = AppConfig.normalizeAddressDetail(nextDetail || {});
      Object.assign(state, norm);
      if (nextFallbackText !== undefined) state.fallbackText = String(nextFallbackText || '').trim();
      if (streetEl) streetEl.value = state.street;
      if (rtEl) rtEl.value = state.rt;
      if (rwEl) rwEl.value = state.rw;
      if (postalEl) postalEl.value = state.postalCode;
      if (hamletEl) hamletEl.value = state.hamlet;
      await hydrateRegions(state);
      emitChange();
    }
    function setDisabled(flag) {
      isDisabled = Boolean(flag);
      [provCombo, regCombo, distCombo, vilCombo].forEach((c) => c.setDisabled(isDisabled));
      [streetEl, rtEl, rwEl, postalEl, hamletEl].forEach((el) => {
        if (el) el.disabled = isDisabled;
      });
      containerEl.classList.toggle('addr-picker-disabled', isDisabled);
    }
    emitChange();
    hydrateRegions(state);
    return {
      getValue,
      setValue,
      setDisabled,
      refreshPreview: emitChange
    };
  }
  return {
    mount,
    parseLegacyAddress
  };
})();
window.AddressPicker = AddressPicker;
