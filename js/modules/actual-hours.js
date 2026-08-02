/**
 * WorkTime System — Module E: Actual Hours
 * View actual hours logged and compare to planned allocations.
 */

const ActualHours = (() => {
  let _container = null;
  let _selectedMonth = 7;

  function render(container) {
    _container = container;
    const settings = Store.getSettings();
    const fy = settings.currentFY;
    const months = Formatters.fyMonths();
    const members = Store.getTeamMembers();
    const engagements = Store.getEngagements().filter(e => e.status === 'Open' || e.status === 'Doing');
    const rates = Store.getBillingRates();
    const workDays = Store.getMonthlyWorkDays(fy);

    _container.innerHTML = `
      <div class="animate-in">
        <!-- Summary -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">📝 每月實際工時總覽 — ${fy}</div>
          </div>
          <div class="card-body" style="padding:0;">
            <div class="table-wrapper" style="overflow-x:auto;">
              <table>
                <thead>
                  <tr>
                    <th style="min-width:100px;">成員</th>
                    <th>職級</th>
                    ${months.map(m => `<th class="text-right" style="min-width:70px;">${Formatters.monthName(m)}</th>`).join('')}
                    <th class="text-right">年度合計</th>
                  </tr>
                </thead>
                <tbody>
                  ${members.length === 0 ? `
                    <tr><td colspan="${months.length + 3}" class="text-muted text-center" style="padding:var(--space-6);">
                      尚無團隊成員。請先在「工時分配」中新增成員。
                    </td></tr>
                  ` : members.map(m => {
                    const rate = rates.find(r => r.id === m.billingRateId);
                    let yearTotal = 0;
                    const monthCells = months.map(mo => {
                      const entries = Store.getTimeEntries({ memberId: m.id, month: mo });
                      const hrs = entries.reduce((s, e) => s + (Number(e.hours) || 0), 0);
                      yearTotal += hrs;
                      return `<td class="money">${hrs || '-'}</td>`;
                    }).join('');

                    return `
                      <tr>
                        <td style="font-weight:600;">${m.name}</td>
                        <td><span class="badge badge-doing">${rate ? rate.abbreviation : '-'}</span></td>
                        ${monthCells}
                        <td class="money" style="font-weight:700; color:var(--primary-300);">${yearTotal}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Monthly U-Rate Overview -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">📊 U-Rate 月度追蹤</div>
          </div>
          <div class="card-body" style="padding:0;">
            <div class="table-wrapper" style="overflow-x:auto;">
              <table>
                <thead>
                  <tr>
                    <th style="min-width:100px;">成員</th>
                    <th>目標</th>
                    ${months.map(m => `<th class="text-right" style="min-width:70px;">${Formatters.monthName(m)}</th>`).join('')}
                    <th class="text-right">年度平均</th>
                  </tr>
                </thead>
                <tbody>
                  ${members.map(m => {
                    const rate = rates.find(r => r.id === m.billingRateId);
                    const target = rate ? rate.uRateTarget : null;
                    let totalURate = 0;
                    let validMonths = 0;

                    const monthCells = months.map(mo => {
                      const wd = workDays[mo] || 20;
                      const wh = wd * 8;
                      const leaves = Store.getMemberLeaves(m.id, fy);
                      const leaveHrs = Number(leaves[mo]) || 0;
                      const entries = Store.getTimeEntries({ memberId: m.id, month: mo });
                      const hrs = entries.reduce((s, e) => s + (Number(e.hours) || 0), 0);
                      const ur = Calculations.uRate(hrs, wh, leaveHrs);

                      if (hrs > 0) {
                        totalURate += ur;
                        validMonths++;
                      }

                      const color = hrs === 0 ? 'var(--text-muted)' :
                        (ur >= (target || 0) ? 'var(--success-400)' : 'var(--warning-400)');

                      return `<td class="money" style="color:${color};">${hrs > 0 ? Formatters.percent(ur, 1) : '-'}</td>`;
                    }).join('');

                    const avgURate = validMonths > 0 ? totalURate / validMonths : 0;

                    return `
                      <tr>
                        <td style="font-weight:600;">${m.name}</td>
                        <td>${target ? Formatters.percent(target) : '-'}</td>
                        ${monthCells}
                        <td class="money" style="font-weight:700; color:var(--primary-300);">
                          ${validMonths > 0 ? Formatters.percent(avgURate, 1) : '-'}
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Monthly Billing Fee Summary -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">💰 公費計算明細</div>
            <select class="form-select" id="billing-month-selector" style="width:100px;">
              ${months.map(m => `<option value="${m}" ${m === _selectedMonth ? 'selected' : ''}>${Formatters.monthName(m)}</option>`).join('')}
            </select>
          </div>
          <div class="card-body" style="padding:0;">
            ${renderBillingDetail(members, engagements, rates, fy)}
          </div>
        </div>

        <!-- EIS Report Info -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">📋 EIS Report 路徑</div>
          </div>
          <div class="card-body">
            <div style="background:var(--bg-input); padding:var(--space-4); border-radius:var(--radius-md); font-family:var(--font-mono); font-size:0.8rem; color:var(--text-secondary); line-height:1.8;">
              PwC Taiwan Portal → EIS Reports → Time Reports → Time Detail Report
            </div>
            <p class="text-sm text-muted mt-4">
              ⚠️ 提醒：填寫 time code 的日期須在建立 job code 的日期之後。
            </p>
            <p class="text-sm text-muted mt-2">
              ⚠️ 獨立性提醒：承接專案期間 +6 個月，專案成員不得持有該客戶股票。
            </p>
          </div>
        </div>
      </div>
    `;

    bindEvents();
  }

  function renderBillingDetail(members, engagements, rates, fy) {
    if (members.length === 0 || engagements.length === 0) {
      return `<div class="text-muted text-center" style="padding:var(--space-6);">請先新增成員與專案</div>`;
    }

    let grandTotal = 0;
    const rows = [];

    members.forEach(m => {
      const rate = rates.find(r => r.id === m.billingRateId);
      const billingRate = rate ? rate.ratePerHour : 0;

      engagements.forEach(e => {
        const entries = Store.getTimeEntries({
          memberId: m.id,
          engagementId: e.id,
          month: _selectedMonth,
        });
        const hours = entries.reduce((s, te) => s + (Number(te.hours) || 0), 0);
        if (hours === 0) return;

        const fee = Calculations.billingFee(billingRate, hours, Number(e.rRate) || 0);
        grandTotal += fee;

        rows.push(`
          <tr>
            <td style="font-weight:600;">${m.name}</td>
            <td>${rate ? rate.abbreviation : '-'}</td>
            <td title="${e.jobName}">${Formatters.truncate(e.clientName, 12)} : ${Formatters.truncate(e.jobName, 16)}</td>
            <td class="money">${Formatters.money(billingRate)}</td>
            <td class="money">${hours}</td>
            <td class="money">${Formatters.percent(e.rRate)}</td>
            <td class="money" style="font-weight:700; color:var(--success-400);">${Formatters.money(fee)}</td>
            <td class="text-xs text-muted">${Formatters.money(billingRate)}×${hours}×${Formatters.percent(e.rRate)}</td>
          </tr>
        `);
      });
    });

    return `
      <table>
        <thead>
          <tr>
            <th>成員</th>
            <th>職級</th>
            <th>專案</th>
            <th class="text-right">Billing Rate</th>
            <th class="text-right">時數</th>
            <th class="text-right">R-Rate</th>
            <th class="text-right">公費</th>
            <th>計算式</th>
          </tr>
        </thead>
        <tbody>
          ${rows.length === 0 ? `
            <tr><td colspan="8" class="text-muted text-center" style="padding:var(--space-4);">
              ${Formatters.monthName(_selectedMonth)} 尚無工時記錄
            </td></tr>
          ` : rows.join('')}
          ${rows.length > 0 ? `
            <tr style="border-top: 2px solid var(--border-default);">
              <td colspan="6" style="font-weight:800;">公費合計</td>
              <td class="money" style="font-weight:800; color:var(--primary-300); font-size:0.95rem;">${Formatters.money(grandTotal)}</td>
              <td></td>
            </tr>
          ` : ''}
        </tbody>
      </table>
    `;
  }

  function bindEvents() {
    _container.querySelector('#billing-month-selector').addEventListener('change', (e) => {
      _selectedMonth = parseInt(e.target.value);
      render(_container);
    });
  }

  return { render };
})();
