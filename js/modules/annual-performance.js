/**
 * WorkTime System — Module A: Annual Performance
 * Dashboard showing signed revenue, FY allocation, and project breakdown.
 */

const AnnualPerformance = (() => {
  let _container = null;

  function render(container) {
    _container = container;
    const settings = Store.getSettings();
    const engagements = Store.getEngagements();
    const openEngagements = engagements.filter(e => e.status === 'Open' || e.status === 'Doing');
    const revenue = Calculations.revenueBySource(openEngagements, null);
    const allocation = Calculations.fyAllocation(openEngagements);

    // Group by source
    const bySource = { 'FY25留下': [], 'FY26新增': [], 'FY26機會': [] };
    openEngagements.forEach(e => {
      const key = e.revenueSource || '';
      if (bySource[key]) bySource[key].push(e);
    });

    _container.innerHTML = `
      <div class="animate-in">
        <!-- KPI Cards -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">已簽約金額 (Total)</div>
            <div class="stat-value primary">${Formatters.money(revenue.total)}</div>
            <div class="stat-sub">Open/Doing 狀態專案合計</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">去年度留下</div>
            <div class="stat-value success">${Formatters.money(revenue.fyCarryover)}</div>
            <div class="stat-sub">${bySource['FY25留下'].length} 個專案</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">今年度簽約</div>
            <div class="stat-value accent">${Formatters.money(revenue.fyNew)}</div>
            <div class="stat-sub">${bySource['FY26新增'].length} 個專案</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">今年度機會</div>
            <div class="stat-value warning">${Formatters.money(revenue.fyOpportunity)}</div>
            <div class="stat-sub">${bySource['FY26機會'].length} 個專案 (尚未簽約)</div>
          </div>
        </div>

        <!-- FY Allocation -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">📊 年度收入分配</div>
          </div>
          <div class="card-body">
            <div class="stats-grid" style="margin-bottom: var(--space-4);">
              <div class="stat-card">
                <div class="stat-label">使用在今年度 (${settings.currentFY})</div>
                <div class="stat-value primary">${Formatters.money(allocation.usableCurrent)}</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">預留明年度</div>
                <div class="stat-value accent">${Formatters.money(allocation.reservedNext)}</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">驗證</div>
                <div class="stat-value ${allocation.isBalanced ? 'success' : 'danger'}">
                  ${allocation.isBalanced ? '✅ 平衡' : '⚠️ 不平衡'}
                </div>
                <div class="stat-sub">
                  今年度 + 明年度 = ${Formatters.money(allocation.usableCurrent + allocation.reservedNext)}
                  ${allocation.isBalanced ? '' : ` ≠ 已簽約 ${Formatters.money(revenue.total)}`}
                </div>
              </div>
            </div>

            <!-- Progress bar -->
            <div style="margin-top: var(--space-4);">
              <div style="display:flex; justify-content:space-between; margin-bottom: var(--space-2); font-size: 0.78rem;">
                <span>今年度使用比例</span>
                <span>${revenue.total > 0 ? Formatters.percent(allocation.usableCurrent / revenue.total) : '0%'}</span>
              </div>
              <div class="progress-bar" style="height: 10px;">
                <div class="progress-fill" style="width: ${revenue.total > 0 ? (allocation.usableCurrent / revenue.total * 100) : 0}%"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Breakdown by source -->
        ${renderSourceSection('FY25留下', bySource['FY25留下'], revenue.fyCarryover)}
        ${renderSourceSection('FY26新增', bySource['FY26新增'], revenue.fyNew)}
        ${renderSourceSection('FY26機會', bySource['FY26機會'], revenue.fyOpportunity)}
      </div>
    `;
  }

  function renderSourceSection(title, engagements, total) {
    const badgeClass = {
      'FY25留下': 'badge-doing',
      'FY26新增': 'badge-open',
      'FY26機會': 'badge-opportunity',
    }[title] || '';

    return `
      <div class="card mb-6">
        <div class="card-header">
          <div class="card-title">
            <span class="badge ${badgeClass}">${title}</span>
            <span style="margin-left: var(--space-2); font-family: var(--font-mono);">${Formatters.money(total)}</span>
          </div>
          <span class="text-muted text-sm">${engagements.length} 個專案</span>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Client Name</th>
                <th>Job Name</th>
                <th class="text-right">FY留下</th>
                <th class="text-right">FY新增</th>
                <th class="text-right">FY機會</th>
                <th class="text-right">小計</th>
              </tr>
            </thead>
            <tbody>
              ${engagements.length === 0 ? `
                <tr><td colspan="6" class="text-muted text-center" style="padding:var(--space-6);">無資料</td></tr>
              ` : engagements.map(e => `
                <tr>
                  <td>${e.clientName || '-'}</td>
                  <td title="${e.jobName}">${Formatters.truncate(e.jobName, 30)}</td>
                  <td class="money">${Formatters.money(e.fyCarryover)}</td>
                  <td class="money">${Formatters.money(e.fyNew)}</td>
                  <td class="money">${Formatters.money(e.fyOpportunity)}</td>
                  <td class="money" style="font-weight:700; color: var(--primary-300);">
                    ${Formatters.money((Number(e.fyCarryover) || 0) + (Number(e.fyNew) || 0) + (Number(e.fyOpportunity) || 0))}
                  </td>
                </tr>
              `).join('')}
              <tr style="border-top: 2px solid var(--border-default);">
                <td colspan="5" style="font-weight:700;">小計</td>
                <td class="money" style="font-weight:800; color: var(--primary-300); font-size: 0.95rem;">
                  ${Formatters.money(total)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  return { render };
})();
