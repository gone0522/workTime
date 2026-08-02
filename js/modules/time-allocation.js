/**
 * WorkTime System — Module D: Time Allocation
 * Member-project time entry and billing calculation with U-rate tracking.
 */

const TimeAllocation = (() => {
  let _container = null;
  let _selectedMonth = 7;

  function render(container) {
    _container = container;
    const settings = Store.getSettings();
    const fy = settings.currentFY;
    const months = Formatters.fyMonths();
    const engagements = Store.getEngagements().filter(e => e.status === 'Open' || e.status === 'Doing');
    const members = Store.getTeamMembers();
    const rates = Store.getBillingRates();
    const workDays = Store.getMonthlyWorkDays(fy);
    const currentWorkHours = (workDays[_selectedMonth] || 20) * 8;

    _container.innerHTML = `
      <div class="animate-in">
        <!-- Month selector -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">⏱️ 工時分配 — ${fy}</div>
          </div>
          <div class="card-body">
            <div class="form-row" style="align-items: flex-end;">
              <div class="form-group">
                <label class="form-label">選擇月份</label>
                <select class="form-select" id="month-selector">
                  ${months.map(m => `<option value="${m}" ${m === _selectedMonth ? 'selected' : ''}>${Formatters.monthName(m)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">當月工作天數</label>
                <input type="number" class="form-input" id="work-days-input" value="${workDays[_selectedMonth] || 20}" min="1" max="31" style="width:80px;">
              </div>
              <div class="form-group">
                <label class="form-label">當月工作時數</label>
                <div class="stat-value primary" style="font-size:1.1rem;">${currentWorkHours} 小時</div>
              </div>
            </div>
          </div>
        </div>

        <!-- U-rate Target Reference -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">📋 各職級 U-Rate 目標</div>
          </div>
          <div class="card-body" style="padding:0;">
            <table>
              <thead>
                <tr>
                  ${rates.map(r => `<th class="text-center">${r.abbreviation}<br><span class="text-xs text-muted">${r.grade}</span></th>`).join('')}
                </tr>
              </thead>
              <tbody>
                <tr>
                  ${rates.map(r => `
                    <td class="text-center">
                      <span style="font-weight:700; color:var(--primary-300);">
                        ${r.uRateTarget ? Formatters.percent(r.uRateTarget) : '-'}
                      </span>
                      <br>
                      <span class="text-xs text-muted">${Formatters.money(r.ratePerHour)}/hr</span>
                    </td>
                  `).join('')}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Team Members -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">👥 團隊成員</div>
            <button class="btn btn-sm btn-primary" id="btn-add-member">＋ 新增成員</button>
          </div>
          <div class="card-body" style="padding:0;">
            <table>
              <thead>
                <tr>
                  <th>姓名</th>
                  <th>職級</th>
                  <th class="text-right">Billing Rate</th>
                  <th class="text-right">當月請假 (hrs)</th>
                  <th class="text-right">可用時數</th>
                  <th class="text-right">已分配時數</th>
                  <th class="text-right">U-Rate</th>
                  <th class="text-right">U-Rate 目標</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody id="member-table-body">
                ${members.length === 0 ? `
                  <tr><td colspan="9" class="text-muted text-center" style="padding:var(--space-6);">
                    尚無團隊成員。點擊「新增成員」開始建立。
                  </td></tr>
                ` : members.map(m => renderMemberRow(m, engagements, fy, currentWorkHours, rates)).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Time Allocation per Member -->
        ${members.length > 0 && engagements.length > 0 ? `
          <div class="card mb-6">
            <div class="card-header">
              <div class="card-title">⏱️ ${Formatters.monthName(_selectedMonth)} — 工時分配明細</div>
            </div>
            <div class="card-body" style="padding:0;">
              <div class="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th style="min-width:120px;">成員</th>
                      ${engagements.map(e => `
                        <th class="text-right" style="min-width:80px;" title="${e.jobName}">
                          ${Formatters.truncate(e.clientName, 8)}
                        </th>
                      `).join('')}
                      <th class="text-right">合計時數</th>
                      <th class="text-right">合計公費</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${members.map(m => renderTimeAllocationRow(m, engagements, fy, rates)).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- Modal for adding/editing members -->
        <div class="modal-overlay" id="member-modal-overlay">
          <div class="modal">
            <div class="modal-header">
              <h2 class="modal-title" id="member-modal-title">新增成員</h2>
              <button class="modal-close" id="member-modal-close">✕</button>
            </div>
            <div class="modal-body" id="member-modal-body"></div>
            <div class="modal-footer">
              <button class="btn btn-secondary" id="member-modal-cancel">取消</button>
              <button class="btn btn-primary" id="member-modal-save">💾 儲存</button>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents(engagements, fy, currentWorkHours, rates);
  }

  function renderMemberRow(member, engagements, fy, totalWorkHours, rates) {
    const rate = rates.find(r => r.id === member.billingRateId);
    const leaves = Store.getMemberLeaves(member.id, fy);
    const leaveHours = Number(leaves[_selectedMonth]) || 0;
    const availableHours = totalWorkHours - leaveHours;

    // Calculate total hours for this member this month
    const entries = Store.getTimeEntries({
      memberId: member.id,
      month: _selectedMonth,
    });
    const totalHours = entries.reduce((s, e) => s + (Number(e.hours) || 0), 0);
    const memberURate = Calculations.uRate(totalHours, totalWorkHours, leaveHours);
    const target = rate ? rate.uRateTarget : null;

    return `
      <tr>
        <td style="font-weight:600;">${member.name}</td>
        <td><span class="badge badge-doing">${rate ? rate.abbreviation : '-'}</span></td>
        <td class="money">${rate ? Formatters.money(rate.ratePerHour) : '-'}</td>
        <td class="money">
          <input type="number" class="form-input leave-input" data-mid="${member.id}" value="${leaveHours}" min="0"
            style="width:70px; padding:2px 4px; font-size:0.78rem; text-align:right;">
        </td>
        <td class="money">${availableHours}</td>
        <td class="money" style="font-weight:600;">${totalHours}</td>
        <td class="money" style="font-weight:700; color:${memberURate >= (target || 0) ? 'var(--success-400)' : 'var(--warning-400)'};">
          ${Formatters.percent(memberURate, 1)}
        </td>
        <td class="money">${target ? Formatters.percent(target) : '-'}</td>
        <td>
          <div style="display:flex; gap:4px;">
            <button class="btn btn-sm btn-ghost btn-edit-member" data-mid="${member.id}" title="編輯">✏️</button>
            <button class="btn btn-sm btn-ghost btn-delete-member" data-mid="${member.id}" title="刪除">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }

  function renderTimeAllocationRow(member, engagements, fy, rates) {
    const rate = rates.find(r => r.id === member.billingRateId);
    const billingRate = rate ? rate.ratePerHour : 0;
    let totalHours = 0;
    let totalFee = 0;

    const cells = engagements.map(e => {
      const entries = Store.getTimeEntries({
        memberId: member.id,
        engagementId: e.id,
        month: _selectedMonth,
      });
      const hours = entries.reduce((s, te) => s + (Number(te.hours) || 0), 0);
      const entryId = entries.length > 0 ? entries[0].id : null;
      const fee = Calculations.billingFee(billingRate, hours, Number(e.rRate) || 0);
      totalHours += hours;
      totalFee += fee;

      return `
        <td class="money">
          <input type="number" class="form-input time-input" 
            data-mid="${member.id}" data-eid="${e.id}" data-entry-id="${entryId || ''}"
            value="${hours || ''}" placeholder="0" min="0"
            style="width:70px; padding:2px 4px; font-size:0.75rem; text-align:right; background:transparent; border:1px solid transparent;"
            title="公費: ${Formatters.money(fee)}">
        </td>
      `;
    }).join('');

    return `
      <tr>
        <td style="font-weight:600;">${member.name} <span class="text-xs text-muted">${rate ? rate.abbreviation : ''}</span></td>
        ${cells}
        <td class="money" style="font-weight:700;">${totalHours}</td>
        <td class="money" style="font-weight:700; color:var(--success-400);">${Formatters.money(totalFee)}</td>
      </tr>
    `;
  }

  function bindEvents(engagements, fy, workHours, rates) {
    // Month selector
    _container.querySelector('#month-selector').addEventListener('change', (e) => {
      _selectedMonth = parseInt(e.target.value);
      render(_container);
    });

    // Work days input
    _container.querySelector('#work-days-input').addEventListener('change', (e) => {
      Store.setMonthlyWorkDays(fy, _selectedMonth, Number(e.target.value) || 20);
      render(_container);
    });

    // Leave inputs
    _container.querySelectorAll('.leave-input').forEach(input => {
      input.addEventListener('change', (e) => {
        const memberId = e.target.dataset.mid;
        Store.setMemberLeave(memberId, fy, _selectedMonth, Number(e.target.value) || 0);
        render(_container);
      });
    });

    // Time inputs
    _container.querySelectorAll('.time-input').forEach(input => {
      input.addEventListener('change', (e) => {
        const memberId = e.target.dataset.mid;
        const engagementId = e.target.dataset.eid;
        const entryId = e.target.dataset.entryId;
        const hours = Number(e.target.value) || 0;

        if (entryId) {
          Store.updateTimeEntry(entryId, { hours });
        } else if (hours > 0) {
          Store.addTimeEntry({
            memberId,
            engagementId,
            month: _selectedMonth,
            year: new Date().getFullYear(),
            hours,
          });
        }
        render(_container);
      });
      input.addEventListener('focus', (e) => {
        e.target.style.borderColor = 'var(--primary-500)';
        e.target.style.background = 'var(--bg-input)';
      });
      input.addEventListener('blur', (e) => {
        e.target.style.borderColor = 'transparent';
        e.target.style.background = 'transparent';
      });
    });

    // Add member
    _container.querySelector('#btn-add-member').addEventListener('click', () => openMemberModal(null));

    // Edit/delete member
    _container.querySelectorAll('.btn-edit-member').forEach(btn => {
      btn.addEventListener('click', () => {
        const member = Store.getTeamMembers().find(m => m.id === btn.dataset.mid);
        if (member) openMemberModal(member);
      });
    });

    _container.querySelectorAll('.btn-delete-member').forEach(btn => {
      btn.addEventListener('click', () => {
        if (confirm('確定要刪除此成員嗎？')) {
          Store.deleteTeamMember(btn.dataset.mid);
          showToast('成員已刪除', 'success');
          render(_container);
        }
      });
    });

    // Modal
    _container.querySelector('#member-modal-close').addEventListener('click', closeMemberModal);
    _container.querySelector('#member-modal-cancel').addEventListener('click', closeMemberModal);
    _container.querySelector('#member-modal-overlay').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeMemberModal();
    });
  }

  let _editingMemberId = null;

  function openMemberModal(member) {
    _editingMemberId = member ? member.id : null;
    const overlay = _container.querySelector('#member-modal-overlay');
    const title = _container.querySelector('#member-modal-title');
    const body = _container.querySelector('#member-modal-body');
    const rates = Store.getBillingRates();

    title.textContent = member ? '編輯成員' : '新增成員';
    body.innerHTML = `
      <div class="form-group">
        <label class="form-label">姓名</label>
        <input type="text" class="form-input" id="f-member-name" value="${member ? member.name : ''}" placeholder="成員姓名">
      </div>
      <div class="form-group">
        <label class="form-label">職級 / Billing Rate</label>
        <select class="form-select" id="f-member-rate">
          <option value="">請選擇</option>
          ${rates.map(r => `
            <option value="${r.id}" ${member && member.billingRateId === r.id ? 'selected' : ''}>
              ${r.abbreviation} — ${r.grade} (${Formatters.money(r.ratePerHour)}/hr)
            </option>
          `).join('')}
        </select>
      </div>
    `;

    overlay.classList.add('active');

    const saveBtn = _container.querySelector('#member-modal-save');
    const newSaveBtn = saveBtn.cloneNode(true);
    saveBtn.parentNode.replaceChild(newSaveBtn, saveBtn);
    newSaveBtn.addEventListener('click', () => {
      const name = _container.querySelector('#f-member-name').value.trim();
      const billingRateId = _container.querySelector('#f-member-rate').value;

      if (!name) {
        showToast('請輸入姓名', 'warning');
        return;
      }

      const rateObj = Store.getBillingRates().find(r => r.id === billingRateId);

      if (_editingMemberId) {
        Store.updateTeamMember(_editingMemberId, { name, billingRateId, grade: rateObj ? rateObj.abbreviation : '' });
        showToast('成員已更新', 'success');
      } else {
        Store.addTeamMember({ name, billingRateId, grade: rateObj ? rateObj.abbreviation : '' });
        showToast('成員已新增', 'success');
      }

      closeMemberModal();
      render(_container);
    });
  }

  function closeMemberModal() {
    _container.querySelector('#member-modal-overlay').classList.remove('active');
    _editingMemberId = null;
  }

  return { render };
})();
