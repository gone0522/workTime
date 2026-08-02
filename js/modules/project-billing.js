/**
 * WorkTime System — Module C: Project Billing
 * Per-project monthly billing plan vs actual.
 */

const ProjectBilling = (() => {
  let _container = null;

  function render(container) {
    _container = container;
    const engagements = Store.getEngagements().filter(e => e.status === 'Open' || e.status === 'Doing');
    const months = Formatters.fyMonths();

    _container.innerHTML = `
      <div class="animate-in">
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">💰 各專案每月公費安排</div>
            <button class="btn btn-sm btn-secondary" id="btn-auto-distribute">⚡ 自動平均分配</button>
          </div>
          <div class="card-body" style="padding:0;">
            <div class="table-wrapper" style="max-height:70vh; overflow:auto;">
              <table>
                <thead>
                  <tr>
                    <th style="position:sticky; left:0; z-index:10; background:rgba(15,23,42,0.95); min-width:200px;">專案名稱</th>
                    <th class="text-right" style="min-width:100px;">總收入</th>
                    <th class="text-right" style="min-width:100px;">可敲金額</th>
                    ${months.map(m => `<th class="text-right" style="min-width:90px;">${Formatters.monthName(m)}</th>`).join('')}
                    <th class="text-right" style="min-width:100px;">計畫合計</th>
                    <th class="text-right" style="min-width:100px;">差異</th>
                  </tr>
                </thead>
                <tbody>
                  ${engagements.length === 0 ? `
                    <tr><td colspan="${months.length + 5}" class="text-muted text-center" style="padding:var(--space-8);">
                      無 Open/Doing 狀態專案，請先在專案管理中建立專案。
                    </td></tr>
                  ` : engagements.map(e => renderProjectRow(e, months, 'plan')).join('')}
                  ${engagements.length > 0 ? renderTotalRow(engagements, months, 'plan') : ''}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Actuals Section -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">📊 各專案每月實際已敲公費</div>
          </div>
          <div class="card-body" style="padding:0;">
            <div class="table-wrapper" style="max-height:70vh; overflow:auto;">
              <table>
                <thead>
                  <tr>
                    <th style="position:sticky; left:0; z-index:10; background:rgba(15,23,42,0.95); min-width:200px;">專案名稱</th>
                    <th class="text-right" style="min-width:100px;">計畫合計</th>
                    ${months.map(m => `<th class="text-right" style="min-width:90px;">${Formatters.monthName(m)}</th>`).join('')}
                    <th class="text-right" style="min-width:100px;">實際合計</th>
                    <th class="text-right" style="min-width:100px;">差異</th>
                  </tr>
                </thead>
                <tbody>
                  ${engagements.length === 0 ? `
                    <tr><td colspan="${months.length + 4}" class="text-muted text-center" style="padding:var(--space-8);">無資料</td></tr>
                  ` : engagements.map(e => renderProjectRow(e, months, 'actual')).join('')}
                  ${engagements.length > 0 ? renderTotalRow(engagements, months, 'actual') : ''}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents(engagements, months);
  }

  function renderProjectRow(e, months, mode) {
    const plan = Store.getProjectBillingPlan(e.id);
    const actual = Store.getProjectBillingActual(e.id) || {};
    const usable = (Number(e.fyCarryover) || 0) + (Number(e.fyNew) || 0) - (Number(e.fyReservedNext) || 0);
    const totalRevenue = (Number(e.fyCarryover) || 0) + (Number(e.fyNew) || 0) + (Number(e.fyOpportunity) || 0);

    if (mode === 'plan') {
      const planTotal = months.reduce((s, m) => s + (Number(plan[m]) || 0), 0);
      const diff = usable - planTotal;

      return `
        <tr data-id="${e.id}">
          <td style="position:sticky; left:0; background:rgba(30,41,59,0.95); z-index:5;">
            <div style="font-weight:600; font-size:0.82rem;">${Formatters.truncate(e.clientName, 12)}</div>
            <div style="font-size:0.7rem; color:var(--text-muted);">${Formatters.truncate(e.jobName, 20)}</div>
          </td>
          <td class="money">${Formatters.money(totalRevenue)}</td>
          <td class="money" style="color:var(--primary-300);">${Formatters.money(usable)}</td>
          ${months.map(m => `
            <td class="money">
              <input type="number" class="form-input money plan-input" data-eid="${e.id}" data-month="${m}"
                value="${plan[m] || ''}" placeholder="0"
                style="width:100%; padding:2px 4px; font-size:0.75rem; text-align:right; background:transparent; border:1px solid transparent;">
            </td>
          `).join('')}
          <td class="money" style="font-weight:700;">${Formatters.money(planTotal)}</td>
          <td class="money ${diff >= 0 ? '' : 'negative'}" style="color:${diff >= 0 ? 'var(--success-400)' : 'var(--danger-400)'};">
            ${Formatters.money(diff, true)}
          </td>
        </tr>
      `;
    } else {
      const planTotal = months.reduce((s, m) => s + (Number(plan[m]) || 0), 0);
      const actualTotal = months.reduce((s, m) => s + (Number(actual[m]) || 0), 0);
      const diff = actualTotal - planTotal;

      return `
        <tr data-id="${e.id}">
          <td style="position:sticky; left:0; background:rgba(30,41,59,0.95); z-index:5;">
            <div style="font-weight:600; font-size:0.82rem;">${Formatters.truncate(e.clientName, 12)}</div>
            <div style="font-size:0.7rem; color:var(--text-muted);">${Formatters.truncate(e.jobName, 20)}</div>
          </td>
          <td class="money">${Formatters.money(planTotal)}</td>
          ${months.map(m => `
            <td class="money">
              <input type="number" class="form-input money actual-bill-input" data-eid="${e.id}" data-month="${m}"
                value="${actual[m] || ''}" placeholder="0"
                style="width:100%; padding:2px 4px; font-size:0.75rem; text-align:right; background:transparent; border:1px solid transparent;">
            </td>
          `).join('')}
          <td class="money" style="font-weight:700; color:var(--success-400);">${Formatters.money(actualTotal)}</td>
          <td class="money" style="color:${diff >= 0 ? 'var(--success-400)' : 'var(--danger-400)'};">
            ${Formatters.money(diff, true)}
          </td>
        </tr>
      `;
    }
  }

  function renderTotalRow(engagements, months, mode) {
    const totals = {};
    months.forEach(m => { totals[m] = 0; });
    let grandTotal = 0;

    engagements.forEach(e => {
      const data = mode === 'plan' ? Store.getProjectBillingPlan(e.id) : (Store.getProjectBillingActual(e.id) || {});
      months.forEach(m => {
        const val = Number(data[m]) || 0;
        totals[m] += val;
        grandTotal += val;
      });
    });

    const colCount = mode === 'plan' ? 3 : 2;

    return `
      <tr style="border-top: 2px solid var(--border-default); font-weight:700;">
        <td style="position:sticky; left:0; background:rgba(15,23,42,0.95); z-index:5; font-weight:800;" colspan="${colCount}">合計</td>
        ${months.map(m => `
          <td class="money" style="color:var(--primary-300); font-weight:700;">${Formatters.money(totals[m])}</td>
        `).join('')}
        <td class="money" style="color:var(--primary-300); font-weight:800; font-size:0.9rem;">${Formatters.money(grandTotal)}</td>
        <td></td>
      </tr>
    `;
  }

  function bindEvents(engagements, months) {
    // Plan inputs
    _container.querySelectorAll('.plan-input').forEach(input => {
      input.addEventListener('change', (e) => {
        const eid = e.target.dataset.eid;
        const month = parseInt(e.target.dataset.month);
        const plan = Store.getProjectBillingPlan(eid);
        plan[month] = Number(e.target.value) || 0;
        Store.setProjectBillingPlan(eid, plan);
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

    // Actual inputs
    _container.querySelectorAll('.actual-bill-input').forEach(input => {
      input.addEventListener('change', (e) => {
        const eid = e.target.dataset.eid;
        const month = parseInt(e.target.dataset.month);
        Store.setProjectBillingActual(eid, month, Number(e.target.value) || 0);
        render(_container);
      });
      input.addEventListener('focus', (e) => {
        e.target.style.borderColor = 'var(--success-500)';
        e.target.style.background = 'var(--bg-input)';
      });
      input.addEventListener('blur', (e) => {
        e.target.style.borderColor = 'transparent';
        e.target.style.background = 'transparent';
      });
    });

    // Auto distribute
    _container.querySelector('#btn-auto-distribute').addEventListener('click', () => {
      engagements.forEach(e => {
        const usable = (Number(e.fyCarryover) || 0) + (Number(e.fyNew) || 0) - (Number(e.fyReservedNext) || 0);
        if (usable <= 0) return;

        const projMonths = Calculations.projectMonthsInFY(e.startDate, e.endDate, 2026);
        if (projMonths.length === 0) return;

        const monthlyAvg = Math.round(usable / projMonths.length);
        const plan = {};
        projMonths.forEach((m, i) => {
          plan[m] = i === projMonths.length - 1 ? usable - monthlyAvg * (projMonths.length - 1) : monthlyAvg;
        });
        Store.setProjectBillingPlan(e.id, plan);
      });
      showToast('已自動分配各專案月度公費', 'success');
      render(_container);
    });
  }

  return { render };
})();
