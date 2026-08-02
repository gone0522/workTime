/**
 * WorkTime System — Module: Year Transition
 * Wizard for FY year-end transition process.
 */

const YearTransition = (() => {
  let _container = null;

  function render(container) {
    _container = container;
    const settings = Store.getSettings();
    const fy = settings.currentFY;
    const engagements = Store.getEngagements();

    // Find projects eligible for transition
    const eligibleCarryover = engagements.filter(e =>
      (e.status === 'Open' || e.status === 'Doing') &&
      (Number(e.fyReservedNext) > 0 || Number(e.fyCarryover) > 0 || Number(e.fyNew) > 0)
    );

    const transitioned = engagements.filter(e =>
      e.status === '已結轉至下年度' || e.status === '新年度轉換'
    );

    _container.innerHTML = `
      <div class="animate-in">
        <!-- Info Card -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">🔄 年度轉換精靈</div>
          </div>
          <div class="card-body">
            <p style="color:var(--text-secondary); line-height:1.8;">
              年度轉換會將已結束的專案標記為「已結轉至下年度」，並將有剩餘公費的專案自動建立新年度記錄。
            </p>
            <div style="margin-top: var(--space-4); padding: var(--space-4); background: rgba(251, 191, 36, 0.08); border: 1px solid rgba(251, 191, 36, 0.2); border-radius: var(--radius-md);">
              <div style="font-weight:600; color:var(--accent-400); margin-bottom:var(--space-2);">⚠️ 注意事項</div>
              <ul style="color:var(--text-secondary); font-size:0.85rem; list-style: inside; line-height:1.8;">
                <li>已敲完無法使用的 code → 狀態調整為「已結轉至下年度」</li>
                <li>公費有剩下的專案 → 複製一筆新記錄（業績來源「FY留下」、狀態「空白」）</li>
                <li>原記錄狀態改為「新年度轉換」</li>
                <li>需到公司 EIS Report 進行數值修改</li>
              </ul>
            </div>

            <div style="margin-top: var(--space-4); padding: var(--space-4); background: var(--bg-input); border-radius: var(--radius-md); font-size:0.8rem; font-family:var(--font-mono); color:var(--text-muted); line-height:1.8;">
              EIS Report 路徑：PwC Taiwan Portal → EIS Reports → Finance Reports【Taiwan LoS】<br>
              → Revenue and WIP reconciliation report
            </div>
          </div>
        </div>

        <!-- Eligible projects -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">📋 可轉換專案 (${eligibleCarryover.length})</div>
          </div>
          <div class="card-body" style="padding:0;">
            <table>
              <thead>
                <tr>
                  <th style="width:30px;">
                    <input type="checkbox" id="select-all-transition">
                  </th>
                  <th>Client Code</th>
                  <th>Client Name</th>
                  <th>Job Code</th>
                  <th>Job Name</th>
                  <th>收入來源</th>
                  <th class="text-right">總金額</th>
                  <th class="text-right">預留下年度</th>
                  <th>轉換動作</th>
                </tr>
              </thead>
              <tbody>
                ${eligibleCarryover.length === 0 ? `
                  <tr><td colspan="9" class="text-muted text-center" style="padding:var(--space-6);">
                    無可轉換的專案
                  </td></tr>
                ` : eligibleCarryover.map(e => {
                  const total = (Number(e.fyCarryover) || 0) + (Number(e.fyNew) || 0);
                  const reserved = Number(e.fyReservedNext) || 0;
                  const action = reserved > 0 ? '複製 + 轉換' : '結轉';

                  return `
                    <tr>
                      <td><input type="checkbox" class="transition-check" data-id="${e.id}"></td>
                      <td class="text-mono">${e.clientCode || '-'}</td>
                      <td>${Formatters.truncate(e.clientName, 16)}</td>
                      <td class="text-mono">${e.jobCode || '-'}</td>
                      <td title="${e.jobName}">${Formatters.truncate(e.jobName, 20)}</td>
                      <td><span class="badge badge-doing">${e.revenueSource || '-'}</span></td>
                      <td class="money">${Formatters.money(total)}</td>
                      <td class="money" style="color:${reserved > 0 ? 'var(--accent-400)' : 'var(--text-muted)'};">
                        ${reserved > 0 ? Formatters.money(reserved) : '-'}
                      </td>
                      <td>
                        <span class="badge ${reserved > 0 ? 'badge-opportunity' : 'badge-transition'}">
                          ${action}
                        </span>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
          ${eligibleCarryover.length > 0 ? `
            <div class="card-footer" style="display:flex; justify-content:flex-end; gap:var(--space-3);">
              <button class="btn btn-secondary" id="btn-preview-transition">👁️ 預覽轉換結果</button>
              <button class="btn btn-primary" id="btn-execute-transition">⚡ 執行年度轉換</button>
            </div>
          ` : ''}
        </div>

        <!-- Already transitioned -->
        ${transitioned.length > 0 ? `
          <div class="card">
            <div class="card-header">
              <div class="card-title">✅ 已轉換記錄 (${transitioned.length})</div>
            </div>
            <div class="card-body" style="padding:0;">
              <table>
                <thead>
                  <tr>
                    <th>狀態</th>
                    <th>Client Name</th>
                    <th>Job Name</th>
                    <th>收入來源</th>
                    <th class="text-right">金額</th>
                  </tr>
                </thead>
                <tbody>
                  ${transitioned.map(e => {
                    const statusClass = e.status === '已結轉至下年度' ? 'badge-transition' : 'badge-opportunity';
                    const total = (Number(e.fyCarryover) || 0) + (Number(e.fyNew) || 0);
                    return `
                      <tr>
                        <td><span class="badge ${statusClass}">${e.status}</span></td>
                        <td>${e.clientName || '-'}</td>
                        <td title="${e.jobName}">${Formatters.truncate(e.jobName, 24)}</td>
                        <td>${e.revenueSource || '-'}</td>
                        <td class="money">${Formatters.money(total)}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    bindEvents(eligibleCarryover);
  }

  function bindEvents(eligibleCarryover) {
    // Select all
    const selectAll = _container.querySelector('#select-all-transition');
    if (selectAll) {
      selectAll.addEventListener('change', (e) => {
        _container.querySelectorAll('.transition-check').forEach(cb => {
          cb.checked = e.target.checked;
        });
      });
    }

    // Execute transition
    const execBtn = _container.querySelector('#btn-execute-transition');
    if (execBtn) {
      execBtn.addEventListener('click', () => {
        const selectedIds = [];
        _container.querySelectorAll('.transition-check:checked').forEach(cb => {
          selectedIds.push(cb.dataset.id);
        });

        if (selectedIds.length === 0) {
          showToast('請先勾選要轉換的專案', 'warning');
          return;
        }

        if (!confirm(`確定要執行 ${selectedIds.length} 個專案的年度轉換嗎？此操作執行後可透過手動調整還原。`)) {
          return;
        }

        let newCount = 0;
        selectedIds.forEach(id => {
          const e = Store.getEngagementById(id);
          if (!e) return;

          const reserved = Number(e.fyReservedNext) || 0;

          if (reserved > 0) {
            // Create new record for next FY
            Store.addEngagement({
              ...e,
              id: undefined,
              status: '',
              revenueSource: `${Store.getSettings().currentFY}留下`,
              fyCarryover: reserved,
              fyNew: 0,
              fyOpportunity: 0,
              fyReservedNext: 0,
              fyUsableCurrent: reserved,
              jobYear: (e.jobYear || 2026) + 1,
            });
            // Update original
            Store.updateEngagement(id, { status: '新年度轉換' });
            newCount++;
          } else {
            Store.updateEngagement(id, { status: '已結轉至下年度' });
          }
        });

        showToast(`年度轉換完成：${selectedIds.length} 個專案已處理，${newCount} 筆新記錄已建立`, 'success');
        render(_container);
      });
    }

    // Preview
    const previewBtn = _container.querySelector('#btn-preview-transition');
    if (previewBtn) {
      previewBtn.addEventListener('click', () => {
        const selectedIds = [];
        _container.querySelectorAll('.transition-check:checked').forEach(cb => {
          selectedIds.push(cb.dataset.id);
        });

        if (selectedIds.length === 0) {
          showToast('請先勾選要轉換的專案', 'warning');
          return;
        }

        let preview = '預覽轉換結果：\n\n';
        selectedIds.forEach(id => {
          const e = Store.getEngagementById(id);
          if (!e) return;
          const reserved = Number(e.fyReservedNext) || 0;
          if (reserved > 0) {
            preview += `✅ ${e.clientName} / ${e.jobName}\n`;
            preview += `   原記錄 → 狀態改為「新年度轉換」\n`;
            preview += `   新記錄 → 來源「FY留下」，金額 ${Formatters.money(reserved)}\n\n`;
          } else {
            preview += `🔄 ${e.clientName} / ${e.jobName}\n`;
            preview += `   狀態改為「已結轉至下年度」\n\n`;
          }
        });

        alert(preview);
      });
    }
  }

  return { render };
})();
