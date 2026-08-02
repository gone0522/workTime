/**
 * WorkTime System — Module O: Project Management
 * CRUD interface for managing engagements/projects.
 */

const ProjectManagement = (() => {
  let _container = null;
  let _filterStatus = 'all';
  let _filterSource = 'all';
  let _searchQuery = '';
  let _sortField = 'clientName';
  let _sortDir = 'asc';

  function render(container) {
    _container = container;
    _container.innerHTML = buildHTML();
    bindEvents();
  }

  function buildHTML() {
    const engagements = getFilteredEngagements();
    const stats = computeStats();

    return `
      <div class="animate-in">
        <!-- KPI Stats -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">專案總數</div>
            <div class="stat-value primary">${stats.totalCount}</div>
            <div class="stat-sub">Open: ${stats.openCount} · Doing: ${stats.doingCount} · Closed: ${stats.closedCount}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">已簽約金額</div>
            <div class="stat-value success">${Formatters.money(stats.signedTotal)}</div>
            <div class="stat-sub">狀態為 Open 之專案加總</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">FY留下 + FY新增</div>
            <div class="stat-value accent">${Formatters.money(stats.fyCarryover + stats.fyNew)}</div>
            <div class="stat-sub">留下: ${Formatters.money(stats.fyCarryover)} · 新增: ${Formatters.money(stats.fyNew)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">FY機會</div>
            <div class="stat-value warning">${Formatters.money(stats.fyOpportunity)}</div>
            <div class="stat-sub">尚未簽約之潛在收入</div>
          </div>
        </div>

        <!-- Toolbar -->
        <div class="toolbar">
          <div class="toolbar-left">
            <div class="search-box">
              <span class="search-icon">🔍</span>
              <input type="text" class="form-input" id="search-input" placeholder="搜尋專案名稱、客戶..." value="${_searchQuery}" style="padding-left:2.5rem; width:280px;">
            </div>
            <select class="form-select" id="filter-status" style="width:130px;">
              <option value="all" ${_filterStatus === 'all' ? 'selected' : ''}>全部狀態</option>
              <option value="Open" ${_filterStatus === 'Open' ? 'selected' : ''}>Open</option>
              <option value="Doing" ${_filterStatus === 'Doing' ? 'selected' : ''}>Doing</option>
              <option value="Closed" ${_filterStatus === 'Closed' ? 'selected' : ''}>Closed</option>
              <option value="" ${_filterStatus === '' ? 'selected' : ''}>空白</option>
            </select>
            <select class="form-select" id="filter-source" style="width:150px;">
              <option value="all" ${_filterSource === 'all' ? 'selected' : ''}>全部來源</option>
              <option value="FY25留下" ${_filterSource === 'FY25留下' ? 'selected' : ''}>FY25留下</option>
              <option value="FY26新增" ${_filterSource === 'FY26新增' ? 'selected' : ''}>FY26新增</option>
              <option value="FY26機會" ${_filterSource === 'FY26機會' ? 'selected' : ''}>FY26機會</option>
            </select>
          </div>
          <div class="toolbar-right">
            <button class="btn btn-primary" id="btn-add-project">
              <span>＋</span> 新增專案
            </button>
          </div>
        </div>

        <!-- Table -->
        <div class="card">
          <div class="table-wrapper" style="max-height: 65vh; overflow-y: auto;">
            <table>
              <thead>
                <tr>
                  <th class="sortable" data-sort="status" style="width:80px;">狀態</th>
                  <th class="sortable" data-sort="clientCode">Client Code</th>
                  <th class="sortable" data-sort="clientName">Client Name</th>
                  <th class="sortable" data-sort="jobYear" style="width:60px;">Year</th>
                  <th class="sortable" data-sort="jobCode">Job Code</th>
                  <th class="sortable" data-sort="jobName">Job Name</th>
                  <th class="sortable" data-sort="revenueSource">收入來源</th>
                  <th class="sortable text-right" data-sort="rRate">R-Rate</th>
                  <th class="sortable text-right" data-sort="totalEstNetFee">Total Est. Net Fee</th>
                  <th class="sortable text-right" data-sort="fyCarryover">FY留下</th>
                  <th class="sortable text-right" data-sort="fyNew">FY新增</th>
                  <th class="sortable text-right" data-sort="fyOpportunity">FY機會</th>
                  <th style="width:80px;">操作</th>
                </tr>
              </thead>
              <tbody id="project-table-body">
                ${engagements.length === 0 ? `
                  <tr>
                    <td colspan="13">
                      <div class="empty-state" style="padding: 3rem;">
                        <div class="empty-state-icon">📋</div>
                        <div class="empty-state-title">尚無專案資料</div>
                        <div class="empty-state-desc">點擊「新增專案」開始建立專案，或載入範例資料。</div>
                      </div>
                    </td>
                  </tr>
                ` : engagements.map(e => renderRow(e)).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Modal -->
      <div class="modal-overlay" id="project-modal-overlay">
        <div class="modal modal-wide" id="project-modal">
          <div class="modal-header">
            <h2 class="modal-title" id="modal-title">新增專案</h2>
            <button class="modal-close" id="modal-close">✕</button>
          </div>
          <div class="modal-body" id="modal-body"></div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="modal-cancel">取消</button>
            <button class="btn btn-primary" id="modal-save">💾 儲存</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderRow(e) {
    const statusClass = {
      'Open': 'badge-open',
      'Doing': 'badge-doing',
      'Closed': 'badge-closed',
      '已結轉至下年度': 'badge-transition',
      '新年度轉換': 'badge-transition',
    }[e.status] || 'badge-closed';

    const sourceClass = {
      'FY25留下': 'badge-doing',
      'FY26新增': 'badge-open',
      'FY26機會': 'badge-opportunity',
    }[e.revenueSource] || '';

    return `
      <tr data-id="${e.id}">
        <td>${e.status ? `<span class="badge ${statusClass}">${e.status}</span>` : '<span class="text-muted">-</span>'}</td>
        <td class="text-mono">${e.clientCode || '-'}</td>
        <td>${Formatters.truncate(e.clientName, 16)}</td>
        <td class="text-mono">${e.jobYear || '-'}</td>
        <td class="text-mono">${e.jobCode || '-'}</td>
        <td title="${e.jobName}">${Formatters.truncate(e.jobName, 24)}</td>
        <td>${e.revenueSource ? `<span class="badge ${sourceClass}">${e.revenueSource}</span>` : '-'}</td>
        <td class="money">${Formatters.percent(e.rRate)}</td>
        <td class="money">${Formatters.money(e.totalEstNetFee)}</td>
        <td class="money">${Formatters.money(e.fyCarryover)}</td>
        <td class="money">${Formatters.money(e.fyNew)}</td>
        <td class="money">${Formatters.money(e.fyOpportunity)}</td>
        <td>
          <div style="display:flex; gap:4px;">
            <button class="btn btn-sm btn-ghost btn-edit" data-id="${e.id}" title="編輯">✏️</button>
            <button class="btn btn-sm btn-ghost btn-delete" data-id="${e.id}" title="刪除">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }

  function renderModalForm(engagement = null) {
    const e = engagement || {};
    return `
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">狀態</label>
          <select class="form-select" id="f-status">
            <option value="" ${!e.status ? 'selected' : ''}>(空白)</option>
            <option value="Open" ${e.status === 'Open' ? 'selected' : ''}>Open</option>
            <option value="Doing" ${e.status === 'Doing' ? 'selected' : ''}>Doing</option>
            <option value="Closed" ${e.status === 'Closed' ? 'selected' : ''}>Closed</option>
            <option value="已結轉至下年度" ${e.status === '已結轉至下年度' ? 'selected' : ''}>已結轉至下年度</option>
            <option value="新年度轉換" ${e.status === '新年度轉換' ? 'selected' : ''}>新年度轉換</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">收入來源</label>
          <select class="form-select" id="f-revenueSource">
            <option value="" ${!e.revenueSource ? 'selected' : ''}>(空白)</option>
            <option value="FY25留下" ${e.revenueSource === 'FY25留下' ? 'selected' : ''}>FY25留下</option>
            <option value="FY26新增" ${e.revenueSource === 'FY26新增' ? 'selected' : ''}>FY26新增</option>
            <option value="FY26機會" ${e.revenueSource === 'FY26機會' ? 'selected' : ''}>FY26機會</option>
            <option value="FY26留下" ${e.revenueSource === 'FY26留下' ? 'selected' : ''}>FY26留下</option>
            <option value="FY27新增" ${e.revenueSource === 'FY27新增' ? 'selected' : ''}>FY27新增</option>
          </select>
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Client Code</label>
          <input type="text" class="form-input" id="f-clientCode" value="${e.clientCode || ''}" placeholder="e.g., 83000737">
        </div>
        <div class="form-group">
          <label class="form-label">Client Name</label>
          <input type="text" class="form-input" id="f-clientName" value="${e.clientName || ''}" placeholder="客戶名稱">
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Job Year</label>
          <input type="number" class="form-input" id="f-jobYear" value="${e.jobYear || new Date().getFullYear()}" min="2020" max="2030">
        </div>
        <div class="form-group">
          <label class="form-label">Job Code</label>
          <input type="text" class="form-input" id="f-jobCode" value="${e.jobCode || ''}" placeholder="e.g., 25P002">
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Job Name</label>
        <input type="text" class="form-input" id="f-jobName" value="${e.jobName || ''}" placeholder="專案名稱">
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Start Date</label>
          <input type="date" class="form-input" id="f-startDate" value="${e.startDate || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">End Date</label>
          <input type="date" class="form-input" id="f-endDate" value="${e.endDate || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">R-Rate</label>
          <input type="number" class="form-input" id="f-rRate" value="${e.rRate || 0}" step="0.01" min="0" max="1" placeholder="0.42">
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Total Est. Net Fee</label>
          <input type="number" class="form-input money" id="f-totalEstNetFee" value="${e.totalEstNetFee || 0}" min="0">
        </div>
        <div class="form-group">
          <label class="form-label">OPE</label>
          <input type="number" class="form-input money" id="f-ope" value="${e.ope || 0}" min="0">
        </div>
        <div class="form-group">
          <label class="form-label">Total Job Revenue</label>
          <input type="number" class="form-input money" id="f-totalJobRevenue" value="${e.totalJobRevenue || 0}" min="0">
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">FY留下 (上年度)</label>
          <input type="number" class="form-input money" id="f-fyCarryover" value="${e.fyCarryover || 0}" min="0">
        </div>
        <div class="form-group">
          <label class="form-label">FY新增 (本年度)</label>
          <input type="number" class="form-input money" id="f-fyNew" value="${e.fyNew || 0}" min="0">
        </div>
        <div class="form-group">
          <label class="form-label">FY機會</label>
          <input type="number" class="form-input money" id="f-fyOpportunity" value="${e.fyOpportunity || 0}" min="0">
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label class="form-label">預留下年度</label>
          <input type="number" class="form-input money" id="f-fyReservedNext" value="${e.fyReservedNext || 0}" min="0">
        </div>
        <div class="form-group">
          <label class="form-label">本年度可敲</label>
          <input type="number" class="form-input money" id="f-fyUsableCurrent" value="${e.fyUsableCurrent || 0}" min="0">
        </div>
      </div>

      <div style="border-top: 1px solid var(--border-default); margin-top: var(--space-4); padding-top: var(--space-4);">
        <div class="nav-section-title" style="padding:0 0 var(--space-3) 0;">專案人員</div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Engagement Partner</label>
            <input type="text" class="form-input" id="f-engagementPartner" value="${e.engagementPartner || ''}" placeholder="EP 姓名">
          </div>
          <div class="form-group">
            <label class="form-label">Engagement Manager</label>
            <input type="text" class="form-input" id="f-engagementManager" value="${e.engagementManager || ''}" placeholder="EM 姓名">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Second Partner</label>
            <input type="text" class="form-input" id="f-secondPartner" value="${e.secondPartner || ''}" placeholder="Second Partner 姓名">
          </div>
          <div class="form-group">
            <label class="form-label">Others</label>
            <input type="text" class="form-input" id="f-others" value="${e.others || ''}" placeholder="其他成員 (逗號分隔)">
          </div>
        </div>
      </div>
    `;
  }

  function getFilteredEngagements() {
    let data = Store.getEngagements();

    if (_filterStatus !== 'all') {
      data = data.filter(e => e.status === _filterStatus);
    }

    if (_filterSource !== 'all') {
      data = data.filter(e => e.revenueSource === _filterSource);
    }

    if (_searchQuery) {
      const q = _searchQuery.toLowerCase();
      data = data.filter(e =>
        (e.clientName || '').toLowerCase().includes(q) ||
        (e.jobName || '').toLowerCase().includes(q) ||
        (e.clientCode || '').toLowerCase().includes(q) ||
        (e.jobCode || '').toLowerCase().includes(q)
      );
    }

    // Sort
    data.sort((a, b) => {
      let va = a[_sortField] || '';
      let vb = b[_sortField] || '';
      if (typeof va === 'number' && typeof vb === 'number') {
        return _sortDir === 'asc' ? va - vb : vb - va;
      }
      va = String(va).toLowerCase();
      vb = String(vb).toLowerCase();
      if (va < vb) return _sortDir === 'asc' ? -1 : 1;
      if (va > vb) return _sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    return data;
  }

  function computeStats() {
    const all = Store.getEngagements();
    const revenue = Calculations.revenueBySource(all, 'Open');
    return {
      totalCount: all.length,
      openCount: all.filter(e => e.status === 'Open').length,
      doingCount: all.filter(e => e.status === 'Doing').length,
      closedCount: all.filter(e => e.status === 'Closed').length,
      signedTotal: revenue.total,
      fyCarryover: revenue.fyCarryover,
      fyNew: revenue.fyNew,
      fyOpportunity: revenue.fyOpportunity,
    };
  }

  function bindEvents() {
    // Search
    const searchInput = _container.querySelector('#search-input');
    searchInput.addEventListener('input', (e) => {
      _searchQuery = e.target.value;
      refreshTable();
    });

    // Filters
    _container.querySelector('#filter-status').addEventListener('change', (e) => {
      _filterStatus = e.target.value;
      refreshTable();
    });

    _container.querySelector('#filter-source').addEventListener('change', (e) => {
      _filterSource = e.target.value;
      refreshTable();
    });

    // Sort headers
    _container.querySelectorAll('th.sortable').forEach(th => {
      th.addEventListener('click', () => {
        const field = th.dataset.sort;
        if (_sortField === field) {
          _sortDir = _sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          _sortField = field;
          _sortDir = 'asc';
        }
        refreshTable();
        // Update sort indicator
        _container.querySelectorAll('th.sortable').forEach(h => {
          h.classList.remove('sorted', 'desc');
        });
        th.classList.add('sorted');
        if (_sortDir === 'desc') th.classList.add('desc');
      });
    });

    // Add project
    _container.querySelector('#btn-add-project').addEventListener('click', () => {
      openModal(null);
    });

    // Table edit/delete buttons (delegation)
    _container.querySelector('#project-table-body').addEventListener('click', (e) => {
      const editBtn = e.target.closest('.btn-edit');
      const deleteBtn = e.target.closest('.btn-delete');

      if (editBtn) {
        const engagement = Store.getEngagementById(editBtn.dataset.id);
        if (engagement) openModal(engagement);
      }

      if (deleteBtn) {
        if (confirm('確定要刪除此專案嗎？此操作無法復原。')) {
          Store.deleteEngagement(deleteBtn.dataset.id);
          showToast('專案已刪除', 'success');
          render(_container);
        }
      }
    });

    // Modal close
    _container.querySelector('#modal-close').addEventListener('click', closeModal);
    _container.querySelector('#modal-cancel').addEventListener('click', closeModal);
    _container.querySelector('#project-modal-overlay').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeModal();
    });
  }

  function refreshTable() {
    const engagements = getFilteredEngagements();
    const tbody = _container.querySelector('#project-table-body');
    if (engagements.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="13">
            <div class="empty-state" style="padding: 3rem;">
              <div class="empty-state-icon">🔍</div>
              <div class="empty-state-title">查無符合條件的專案</div>
              <div class="empty-state-desc">嘗試調整篩選條件</div>
            </div>
          </td>
        </tr>
      `;
    } else {
      tbody.innerHTML = engagements.map(e => renderRow(e)).join('');
    }

    // Re-bind edit/delete on new rows
    tbody.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const engagement = Store.getEngagementById(btn.dataset.id);
        if (engagement) openModal(engagement);
      });
    });
  }

  let _editingId = null;

  function openModal(engagement) {
    _editingId = engagement ? engagement.id : null;
    const overlay = _container.querySelector('#project-modal-overlay');
    const title = _container.querySelector('#modal-title');
    const body = _container.querySelector('#modal-body');

    title.textContent = engagement ? '編輯專案' : '新增專案';
    body.innerHTML = renderModalForm(engagement);

    overlay.classList.add('active');

    // Save handler
    const saveBtn = _container.querySelector('#modal-save');
    const newSaveBtn = saveBtn.cloneNode(true);
    saveBtn.parentNode.replaceChild(newSaveBtn, saveBtn);
    newSaveBtn.addEventListener('click', handleSave);
  }

  function closeModal() {
    const overlay = _container.querySelector('#project-modal-overlay');
    overlay.classList.remove('active');
    _editingId = null;
  }

  function handleSave() {
    const formData = {
      status: _container.querySelector('#f-status').value,
      revenueSource: _container.querySelector('#f-revenueSource').value,
      clientCode: _container.querySelector('#f-clientCode').value.trim(),
      clientName: _container.querySelector('#f-clientName').value.trim(),
      jobYear: parseInt(_container.querySelector('#f-jobYear').value) || new Date().getFullYear(),
      jobCode: _container.querySelector('#f-jobCode').value.trim(),
      jobName: _container.querySelector('#f-jobName').value.trim(),
      startDate: _container.querySelector('#f-startDate').value,
      endDate: _container.querySelector('#f-endDate').value,
      rRate: parseFloat(_container.querySelector('#f-rRate').value) || 0,
      totalEstNetFee: parseFloat(_container.querySelector('#f-totalEstNetFee').value) || 0,
      ope: parseFloat(_container.querySelector('#f-ope').value) || 0,
      totalJobRevenue: parseFloat(_container.querySelector('#f-totalJobRevenue').value) || 0,
      fyCarryover: parseFloat(_container.querySelector('#f-fyCarryover').value) || 0,
      fyNew: parseFloat(_container.querySelector('#f-fyNew').value) || 0,
      fyOpportunity: parseFloat(_container.querySelector('#f-fyOpportunity').value) || 0,
      fyReservedNext: parseFloat(_container.querySelector('#f-fyReservedNext').value) || 0,
      fyUsableCurrent: parseFloat(_container.querySelector('#f-fyUsableCurrent').value) || 0,
      engagementPartner: _container.querySelector('#f-engagementPartner').value.trim(),
      engagementManager: _container.querySelector('#f-engagementManager').value.trim(),
      secondPartner: _container.querySelector('#f-secondPartner').value.trim(),
      others: _container.querySelector('#f-others').value.trim(),
    };

    if (!formData.jobName) {
      showToast('請輸入 Job Name', 'warning');
      return;
    }

    if (_editingId) {
      Store.updateEngagement(_editingId, formData);
      showToast('專案已更新', 'success');
    } else {
      Store.addEngagement(formData);
      showToast('專案已新增', 'success');
    }

    closeModal();
    render(_container);
  }

  return { render };
})();
