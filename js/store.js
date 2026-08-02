/**
 * WorkTime System — Data Store
 * Handles all data persistence via localStorage with structured models.
 */

const Store = (() => {
  const STORAGE_KEY = 'worktime_data';

  // ---------- Default data structure ----------
  const defaultData = () => ({
    version: 1,
    settings: {
      currentFY: 'FY27',
      fyStart: 7, // July
      annualTarget: 44000000,
      avgMonthlyTarget: 3666667,
    },
    engagements: [],
    teamMembers: [],
    billingRates: [
      { id: 'br-1', grade: 'Partner', abbreviation: 'P', ratePerHour: 14175, effectiveFrom: '2026-07-01', uRateTarget: 0.30 },
      { id: 'br-2', grade: 'Senior Manager / Associate Director', abbreviation: 'SM/AD', ratePerHour: 8820, effectiveFrom: '2026-07-01', uRateTarget: 0.50 },
      { id: 'br-3', grade: 'Manager', abbreviation: 'M', ratePerHour: 6930, effectiveFrom: '2026-07-01', uRateTarget: 0.70 },
      { id: 'br-4', grade: 'Senior Associate', abbreviation: 'SA', ratePerHour: 5670, effectiveFrom: '2026-07-01', uRateTarget: null },
      { id: 'br-5', grade: 'Associate', abbreviation: 'A', ratePerHour: 4725, effectiveFrom: '2026-07-01', uRateTarget: null },
    ],
    monthlyTargets: {},   // { 'FY27': { 7: 3200000, 8: 3200000, ... } }
    monthlyActuals: {},   // { 'FY27': { 7: 3200000, 8: 0, ... } }
    projectBillingPlans: {}, // { engagementId: { 7: amount, 8: amount, ... } }
    projectBillingActuals: {}, // { engagementId: { 7: amount, 8: amount, ... } }
    timeEntries: [],       // { id, memberId, engagementId, month, year, hours }
    monthlyWorkDays: {},   // { 'FY27': { 7: 20, 8: 22, ... } }
    memberLeaves: {},      // { memberId: { 'FY27': { 7: 0, 8: 8, ... } } }
  });

  // ---------- Load / Save ----------
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultData();
      const data = JSON.parse(raw);
      // Merge with defaults to handle new fields added in future versions
      return { ...defaultData(), ...data };
    } catch (e) {
      console.error('Store: failed to load data', e);
      return defaultData();
    }
  }

  function save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Store: failed to save data', e);
    }
  }

  let _data = load();

  // ---------- Generic helpers ----------
  function generateId() {
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function notify(eventName, payload) {
    window.dispatchEvent(new CustomEvent('store:' + eventName, { detail: payload }));
  }

  // ---------- Settings ----------
  function getSettings() {
    return { ..._data.settings };
  }

  function updateSettings(partial) {
    _data.settings = { ..._data.settings, ...partial };
    save(_data);
    notify('settings-changed', _data.settings);
  }

  // ---------- Engagements (Projects) ----------
  function getEngagements() {
    return [..._data.engagements];
  }

  function getEngagementById(id) {
    return _data.engagements.find(e => e.id === id) || null;
  }

  function addEngagement(engagement) {
    const item = {
      id: generateId(),
      createdAt: new Date().toISOString(),
      status: '',
      clientCode: '',
      clientName: '',
      jobYear: new Date().getFullYear(),
      jobCode: '',
      jobName: '',
      startDate: '',
      endDate: '',
      rRate: 0,
      totalEstNetFee: 0,
      ope: 0,
      totalJobRevenue: 0,
      fyCarryover: 0,   // FY25留下
      fyNew: 0,          // FY26新增
      fyOpportunity: 0,  // FY26機會
      fyReservedNext: 0, // 預留FY27
      fyUsableCurrent: 0, // FY26可敲
      revenueSource: '',  // FY25留下 / FY26新增 / FY26機會
      engagementPartner: '',
      engagementManager: '',
      secondPartner: '',
      others: '',
      ...engagement,
    };
    _data.engagements.push(item);
    save(_data);
    notify('engagements-changed', item);
    return item;
  }

  function updateEngagement(id, updates) {
    const idx = _data.engagements.findIndex(e => e.id === id);
    if (idx === -1) return null;
    _data.engagements[idx] = { ..._data.engagements[idx], ...updates };
    save(_data);
    notify('engagements-changed', _data.engagements[idx]);
    return _data.engagements[idx];
  }

  function deleteEngagement(id) {
    _data.engagements = _data.engagements.filter(e => e.id !== id);
    save(_data);
    notify('engagements-changed', null);
  }

  // ---------- Team Members ----------
  function getTeamMembers() {
    return [..._data.teamMembers];
  }

  function addTeamMember(member) {
    const item = {
      id: generateId(),
      name: '',
      grade: '',
      billingRateId: '',
      ...member,
    };
    _data.teamMembers.push(item);
    save(_data);
    notify('members-changed', item);
    return item;
  }

  function updateTeamMember(id, updates) {
    const idx = _data.teamMembers.findIndex(m => m.id === id);
    if (idx === -1) return null;
    _data.teamMembers[idx] = { ..._data.teamMembers[idx], ...updates };
    save(_data);
    notify('members-changed', _data.teamMembers[idx]);
    return _data.teamMembers[idx];
  }

  function deleteTeamMember(id) {
    _data.teamMembers = _data.teamMembers.filter(m => m.id !== id);
    save(_data);
    notify('members-changed', null);
  }

  // ---------- Billing Rates ----------
  function getBillingRates() {
    return [..._data.billingRates];
  }

  function updateBillingRate(id, updates) {
    const idx = _data.billingRates.findIndex(r => r.id === id);
    if (idx === -1) return null;
    _data.billingRates[idx] = { ..._data.billingRates[idx], ...updates };
    save(_data);
    notify('rates-changed', _data.billingRates[idx]);
    return _data.billingRates[idx];
  }

  // ---------- Monthly Targets ----------
  function getMonthlyTargets(fy) {
    return _data.monthlyTargets[fy] || {};
  }

  function setMonthlyTarget(fy, month, amount) {
    if (!_data.monthlyTargets[fy]) _data.monthlyTargets[fy] = {};
    _data.monthlyTargets[fy][month] = amount;
    save(_data);
    notify('targets-changed', { fy, month, amount });
  }

  function setAllMonthlyTargets(fy, targets) {
    _data.monthlyTargets[fy] = { ...targets };
    save(_data);
    notify('targets-changed', { fy });
  }

  // ---------- Monthly Actuals ----------
  function getMonthlyActuals(fy) {
    return _data.monthlyActuals[fy] || {};
  }

  function setMonthlyActual(fy, month, amount) {
    if (!_data.monthlyActuals[fy]) _data.monthlyActuals[fy] = {};
    _data.monthlyActuals[fy][month] = amount;
    save(_data);
    notify('actuals-changed', { fy, month, amount });
  }

  // ---------- Project Billing Plans / Actuals ----------
  function getProjectBillingPlan(engagementId) {
    return _data.projectBillingPlans[engagementId] || {};
  }

  function setProjectBillingPlan(engagementId, monthData) {
    _data.projectBillingPlans[engagementId] = { ...monthData };
    save(_data);
    notify('billing-plans-changed', { engagementId });
  }

  function getProjectBillingActual(engagementId) {
    return _data.projectBillingActuals[engagementId] || {};
  }

  function setProjectBillingActual(engagementId, month, amount) {
    if (!_data.projectBillingActuals[engagementId]) _data.projectBillingActuals[engagementId] = {};
    _data.projectBillingActuals[engagementId][month] = amount;
    save(_data);
    notify('billing-actuals-changed', { engagementId, month });
  }

  // ---------- Time Entries ----------
  function getTimeEntries(filters = {}) {
    let entries = [..._data.timeEntries];
    if (filters.memberId) entries = entries.filter(e => e.memberId === filters.memberId);
    if (filters.engagementId) entries = entries.filter(e => e.engagementId === filters.engagementId);
    if (filters.month) entries = entries.filter(e => e.month === filters.month);
    if (filters.year) entries = entries.filter(e => e.year === filters.year);
    return entries;
  }

  function addTimeEntry(entry) {
    const item = {
      id: generateId(),
      memberId: '',
      engagementId: '',
      month: 0,
      year: 0,
      hours: 0,
      ...entry,
    };
    _data.timeEntries.push(item);
    save(_data);
    notify('time-entries-changed', item);
    return item;
  }

  function updateTimeEntry(id, updates) {
    const idx = _data.timeEntries.findIndex(t => t.id === id);
    if (idx === -1) return null;
    _data.timeEntries[idx] = { ..._data.timeEntries[idx], ...updates };
    save(_data);
    notify('time-entries-changed', _data.timeEntries[idx]);
    return _data.timeEntries[idx];
  }

  function deleteTimeEntry(id) {
    _data.timeEntries = _data.timeEntries.filter(t => t.id !== id);
    save(_data);
    notify('time-entries-changed', null);
  }

  // ---------- Work days / Leaves ----------
  function getMonthlyWorkDays(fy) {
    return _data.monthlyWorkDays[fy] || {};
  }

  function setMonthlyWorkDays(fy, month, days) {
    if (!_data.monthlyWorkDays[fy]) _data.monthlyWorkDays[fy] = {};
    _data.monthlyWorkDays[fy][month] = days;
    save(_data);
  }

  function getMemberLeaves(memberId, fy) {
    return (_data.memberLeaves[memberId] && _data.memberLeaves[memberId][fy]) || {};
  }

  function setMemberLeave(memberId, fy, month, hours) {
    if (!_data.memberLeaves[memberId]) _data.memberLeaves[memberId] = {};
    if (!_data.memberLeaves[memberId][fy]) _data.memberLeaves[memberId][fy] = {};
    _data.memberLeaves[memberId][fy][month] = hours;
    save(_data);
  }

  // ---------- Export / Import ----------
  function exportData() {
    return JSON.stringify(_data, null, 2);
  }

  function importData(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      _data = { ...defaultData(), ...parsed };
      save(_data);
      notify('data-imported', null);
      return true;
    } catch (e) {
      console.error('Store: import failed', e);
      return false;
    }
  }

  function resetData() {
    _data = defaultData();
    save(_data);
    notify('data-reset', null);
  }

  // ---------- Seed demo data ----------
  function seedDemoData() {
    _data = defaultData();

    // Demo engagements from BA requirements
    const demos = [
      { status: 'Open', clientCode: '83000737', clientName: '三商美邦人壽保險股份有限公司', jobYear: 2025, jobCode: '25P002', jobName: 'IFRS17數據平台維運及需求開發案', startDate: '2025-02-01', endDate: '2026-03-31', rRate: 0.42, totalEstNetFee: 22800000, fyCarryover: 7108162, fyNew: 0, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY25留下', engagementPartner: '', engagementManager: '', secondPartner: '', others: '' },
      { status: 'Open', clientCode: '', clientName: '和泰產險', jobYear: 2025, jobCode: '', jobName: '車險前台核保、理賠營運模式顧問諮詢服務案(2025年)', startDate: '2025-01-01', endDate: '2025-12-31', rRate: 0.42, totalEstNetFee: 2035730, fyCarryover: 2035730, fyNew: 0, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY25留下' },
      { status: 'Open', clientCode: '', clientName: '松禾科技', jobYear: 2025, jobCode: '', jobName: '雇主雇補險暨團體傷害險系統建置案', startDate: '2025-01-01', endDate: '2025-12-31', rRate: 0.42, totalEstNetFee: 967656, fyCarryover: 967656, fyNew: 0, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY25留下' },
      { status: 'Open', clientCode: '', clientName: '統一證券', jobYear: 2025, jobCode: '', jobName: '資訊安全管理制度重審諮詢服務', startDate: '2025-01-01', endDate: '2025-12-31', rRate: 0.42, totalEstNetFee: 677500, fyCarryover: 677500, fyNew: 0, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY25留下' },
      { status: 'Open', clientCode: '', clientName: '和泰產險', jobYear: 2025, jobCode: '', jobName: '車險前台核保、理賠營運模式顧問諮詢服務案', startDate: '2025-01-01', endDate: '2025-12-31', rRate: 0.42, totalEstNetFee: 432854, fyCarryover: 432854, fyNew: 0, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY25留下' },
      { status: 'Open', clientCode: '', clientName: '明台產險', jobYear: 2026, jobCode: '', jobName: 'IFRS17資料處理人力委外服務案', startDate: '2025-07-01', endDate: '2026-06-30', rRate: 0.42, totalEstNetFee: 960000, fyCarryover: 0, fyNew: 960000, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26新增' },
      { status: 'Open', clientCode: '', clientName: '某數位保險公司', jobYear: 2026, jobCode: '', jobName: '申設數位保險公司', startDate: '2025-07-01', endDate: '2026-06-30', rRate: 0.42, totalEstNetFee: 2000000, fyCarryover: 0, fyNew: 2000000, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26新增' },
      { status: 'Open', clientCode: '', clientName: '新光人壽', jobYear: 2026, jobCode: '', jobName: '新光人壽IFRS17財會精算系統建置專案人力委外服務(2025年)', startDate: '2025-07-01', endDate: '2026-06-30', rRate: 0.42, totalEstNetFee: 1300000, fyCarryover: 0, fyNew: 1300000, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26新增' },
      { status: 'Open', clientCode: '', clientName: '某數位保險公司', jobYear: 2026, jobCode: '', jobName: '申設數位保險公司之營運計畫書商業模式顧問諮詢', startDate: '2025-07-01', endDate: '2026-06-30', rRate: 0.42, totalEstNetFee: 2000000, fyCarryover: 0, fyNew: 2000000, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26新增' },
      { status: 'Open', clientCode: '', clientName: '玉山金融控股股份有限公司', jobYear: 2026, jobCode: '', jobName: 'Project Beacon - ITDD', startDate: '2025-07-01', endDate: '2026-06-30', rRate: 0.42, totalEstNetFee: 1175000, fyCarryover: 0, fyNew: 1175000, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26新增' },
      { status: 'Open', clientCode: '83000737', clientName: '三商美邦人壽', jobYear: 2026, jobCode: '26P002', jobName: '新核心業務營運模式及流程優化顧問諮詢', startDate: '2025-07-01', endDate: '2026-06-30', rRate: 0.42, totalEstNetFee: 12500000, fyCarryover: 0, fyNew: 12500000, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26新增' },
      { status: 'Open', clientCode: '', clientName: '和泰產險', jobYear: 2026, jobCode: '', jobName: '車險商品前台營運模式建議顧問諮詢', startDate: '2025-07-01', endDate: '2026-06-30', rRate: 0.42, totalEstNetFee: 9500000, fyCarryover: 0, fyNew: 9500000, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26新增' },
      { status: 'Open', clientCode: '', clientName: '慷恩股份有限公司', jobYear: 2026, jobCode: '', jobName: '商業模式之顧問諮詢服務', startDate: '2025-07-01', endDate: '2026-06-30', rRate: 0.42, totalEstNetFee: 3000000, fyCarryover: 0, fyNew: 3000000, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26新增' },
      { status: 'Open', clientCode: '', clientName: '鼎昇投資股份有限公司', jobYear: 2026, jobCode: '', jobName: '保險經紀人公司顧問諮詢服務', startDate: '2025-07-01', endDate: '2026-06-30', rRate: 0.42, totalEstNetFee: 3000000, fyCarryover: 0, fyNew: 3000000, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26新增' },
      { status: 'Open', clientCode: '', clientName: '鼎昇投資股份有限公司', jobYear: 2026, jobCode: '', jobName: '資訊系統招標及建置專案管理顧問諮詢案', startDate: '2025-07-01', endDate: '2026-06-30', rRate: 0.42, totalEstNetFee: 5000000, fyCarryover: 0, fyNew: 5000000, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26新增' },
      // Opportunities
      { status: 'Open', clientCode: '', clientName: '松禾&中華開發產險', jobYear: 2026, jobCode: '', jobName: '新核心', startDate: '', endDate: '', rRate: 0.42, totalEstNetFee: 0, fyCarryover: 0, fyNew: 0, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26機會' },
      { status: 'Open', clientCode: '', clientName: '三商美邦人壽', jobYear: 2026, jobCode: '', jobName: 'IFRS17數據平台維運及需求開發案-延續案', startDate: '', endDate: '', rRate: 0.42, totalEstNetFee: 0, fyCarryover: 0, fyNew: 0, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26機會' },
      { status: 'Open', clientCode: '', clientName: '新光股份有限公司', jobYear: 2026, jobCode: '', jobName: '新一代核心系統', startDate: '', endDate: '', rRate: 0.42, totalEstNetFee: 0, fyCarryover: 0, fyNew: 0, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26機會' },
      { status: 'Open', clientCode: '', clientName: '守護保險經紀公司', jobYear: 2026, jobCode: '', jobName: '保經公司商業營運模式暨建置階段PMO顧問諮詢服務', startDate: '', endDate: '', rRate: 0.42, totalEstNetFee: 0, fyCarryover: 0, fyNew: 0, fyOpportunity: 0, fyReservedNext: 0, revenueSource: 'FY26機會' },
    ];

    demos.forEach(d => addEngagement(d));

    // Monthly targets from BA
    _data.monthlyTargets['FY26'] = {
      7: 3200000, 8: 3200000, 9: 3400000, 10: 3600000, 11: 3800000, 12: 4000000,
      1: 4000000, 2: 3800000, 3: 4000000, 4: 4000000, 5: 4000000, 6: 3000000
    };

    _data.monthlyActuals['FY26'] = {
      7: 3200000
    };

    _data.settings.annualTarget = 44000000;

    save(_data);
    notify('data-imported', null);
  }

  // ---------- Public API ----------
  return {
    getSettings,
    updateSettings,
    getEngagements,
    getEngagementById,
    addEngagement,
    updateEngagement,
    deleteEngagement,
    getTeamMembers,
    addTeamMember,
    updateTeamMember,
    deleteTeamMember,
    getBillingRates,
    updateBillingRate,
    getMonthlyTargets,
    setMonthlyTarget,
    setAllMonthlyTargets,
    getMonthlyActuals,
    setMonthlyActual,
    getProjectBillingPlan,
    setProjectBillingPlan,
    getProjectBillingActual,
    setProjectBillingActual,
    getTimeEntries,
    addTimeEntry,
    updateTimeEntry,
    deleteTimeEntry,
    getMonthlyWorkDays,
    setMonthlyWorkDays,
    getMemberLeaves,
    setMemberLeave,
    exportData,
    importData,
    resetData,
    seedDemoData,
    generateId,
  };
})();
