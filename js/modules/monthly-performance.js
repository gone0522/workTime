/**
 * WorkTime System — Module B: Monthly Performance
 * Monthly target vs actual billing tracking with cumulative view.
 */

const MonthlyPerformance = (() => {
  let _container = null;

  function render(container) {
    _container = container;
    const settings = Store.getSettings();
    const fy = settings.currentFY;
    const targets = Store.getMonthlyTargets(fy);
    const actuals = Store.getMonthlyActuals(fy);
    const months = Formatters.fyMonths();
    const cumTargets = Calculations.cumulativeMonthly(targets);
    const cumActuals = Calculations.cumulativeMonthly(actuals);

    const totalTarget = months.reduce((s, m) => s + (Number(targets[m]) || 0), 0);
    const totalActual = months.reduce((s, m) => s + (Number(actuals[m]) || 0), 0);
    const avgMonthly = totalTarget > 0 ? Math.round(totalTarget / 12) : 0;

    _container.innerHTML = `
      <div class="animate-in">
        <!-- Annual Target Setting -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">🎯 年度目標設定 (${fy})</div>
          </div>
          <div class="card-body">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">年度目標</label>
                <input type="number" class="form-input money" id="annual-target" value="${settings.annualTarget}" min="0" step="1000000">
              </div>
              <div class="form-group">
                <label class="form-label">平均每月公費</label>
                <div class="stat-value primary" style="font-size: 1.3rem; margin-top: var(--space-2);">
                  ${Formatters.money(avgMonthly)}
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">目前已敲累計</label>
                <div class="stat-value success" style="font-size: 1.3rem; margin-top: var(--space-2);">
                  ${Formatters.money(totalActual)}
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">達成率</label>
                <div class="stat-value ${totalActual / totalTarget >= 0.8 ? 'success' : 'warning'}" style="font-size: 1.3rem; margin-top: var(--space-2);">
                  ${totalTarget > 0 ? Formatters.percent(totalActual / totalTarget, 1) : '0%'}
                </div>
              </div>
            </div>
            <button class="btn btn-sm btn-secondary" id="btn-auto-fill" style="margin-top: var(--space-2);">
              ⚡ 平均分配至各月
            </button>
          </div>
        </div>

        <!-- KPI Progress -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">年度目標</div>
            <div class="stat-value primary">${Formatters.money(settings.annualTarget)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">目標累計</div>
            <div class="stat-value accent">${Formatters.money(totalTarget)}</div>
            <div class="stat-sub">${totalTarget !== settings.annualTarget ? `⚠️ 與年度目標差異 ${Formatters.money(totalTarget - settings.annualTarget, true)}` : '✅ 與年度目標一致'}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">實際累計</div>
            <div class="stat-value success">${Formatters.money(totalActual)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">差異</div>
            <div class="stat-value ${totalActual >= totalTarget ? 'success' : 'danger'}">
              ${Formatters.money(totalActual - totalTarget, true)}
            </div>
          </div>
        </div>

        <!-- Target Grid -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">📈 預估值 — 每月目標</div>
          </div>
          <div class="card-body">
            <div class="month-grid">
              <div class="grid-header">項目</div>
              ${months.map(m => `<div class="grid-header">${Formatters.monthName(m)}</div>`).join('')}
              <div class="grid-header">合計</div>

              <!-- 每月敲 (target) -->
              <div class="grid-label">每月敲</div>
              ${months.map(m => `
                <div class="grid-cell">
                  <input type="number" class="form-input money target-input" data-month="${m}"
                    value="${targets[m] || ''}" placeholder="0"
                    style="width:100%; padding:2px 4px; font-size:0.75rem; text-align:right; background:transparent; border:1px solid transparent;">
                </div>
              `).join('')}
              <div class="grid-cell grid-total">${Formatters.money(totalTarget)}</div>

              <!-- 每月累計 (cumulative target) -->
              <div class="grid-label">每月累計</div>
              ${months.map(m => `
                <div class="grid-cell" style="color: var(--primary-300); font-weight: 600;">${Formatters.money(cumTargets[m])}</div>
              `).join('')}
              <div class="grid-cell grid-total" style="font-weight:800;">${Formatters.money(cumTargets[6])}</div>
            </div>
          </div>
        </div>

        <!-- Actuals Grid -->
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">📊 實際值 — 每月已敲</div>
          </div>
          <div class="card-body">
            <div class="month-grid">
              <div class="grid-header">項目</div>
              ${months.map(m => `<div class="grid-header">${Formatters.monthName(m)}</div>`).join('')}
              <div class="grid-header">合計</div>

              <!-- 每月敲 (actual) -->
              <div class="grid-label">每月敲</div>
              ${months.map(m => `
                <div class="grid-cell">
                  <input type="number" class="form-input money actual-input" data-month="${m}"
                    value="${actuals[m] || ''}" placeholder="0"
                    style="width:100%; padding:2px 4px; font-size:0.75rem; text-align:right; background:transparent; border:1px solid transparent;">
                </div>
              `).join('')}
              <div class="grid-cell grid-total">${Formatters.money(totalActual)}</div>

              <!-- 每月累計 (cumulative actual) -->
              <div class="grid-label">每月累計</div>
              ${months.map(m => `
                <div class="grid-cell" style="color: var(--success-400); font-weight: 600;">${Formatters.money(cumActuals[m])}</div>
              `).join('')}
              <div class="grid-cell grid-total" style="font-weight:800; color: var(--success-400);">${Formatters.money(cumActuals[6])}</div>

              <!-- 差異 -->
              <div class="grid-label">差異 (實際-目標)</div>
              ${months.map(m => {
                const diff = (Number(actuals[m]) || 0) - (Number(targets[m]) || 0);
                const color = diff >= 0 ? 'var(--success-400)' : 'var(--danger-400)';
                return `<div class="grid-cell" style="color:${color};">${diff !== 0 ? Formatters.money(diff, true) : '-'}</div>`;
              }).join('')}
              <div class="grid-cell grid-total" style="color: ${totalActual - totalTarget >= 0 ? 'var(--success-400)' : 'var(--danger-400)'};">
                ${Formatters.money(totalActual - totalTarget, true)}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    const settings = Store.getSettings();
    const fy = settings.currentFY;

    // Annual target
    _container.querySelector('#annual-target').addEventListener('change', (e) => {
      Store.updateSettings({ annualTarget: Number(e.target.value) || 0 });
      render(_container);
    });

    // Auto-fill monthly targets
    _container.querySelector('#btn-auto-fill').addEventListener('click', () => {
      const target = Store.getSettings().annualTarget;
      const avg = Math.round(target / 12);
      const targets = {};
      Formatters.fyMonths().forEach(m => { targets[m] = avg; });
      // Adjust last month to make sum exact
      const sum = avg * 12;
      targets[6] += (target - sum);
      Store.setAllMonthlyTargets(fy, targets);
      showToast('已平均分配各月目標', 'success');
      render(_container);
    });

    // Target inputs
    _container.querySelectorAll('.target-input').forEach(input => {
      input.addEventListener('change', (e) => {
        const month = parseInt(e.target.dataset.month);
        Store.setMonthlyTarget(fy, month, Number(e.target.value) || 0);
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
    _container.querySelectorAll('.actual-input').forEach(input => {
      input.addEventListener('change', (e) => {
        const month = parseInt(e.target.dataset.month);
        Store.setMonthlyActual(fy, month, Number(e.target.value) || 0);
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
  }

  return { render };
})();
