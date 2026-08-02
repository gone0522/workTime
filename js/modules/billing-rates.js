/**
 * WorkTime System — Billing Rates Management
 */

const BillingRates = (() => {
  let _container = null;

  function render(container) {
    _container = container;
    const rates = Store.getBillingRates();

    _container.innerHTML = `
      <div class="animate-in">
        <div class="card mb-6">
          <div class="card-header">
            <div class="card-title">🏷️ 各職級 Billing Rate 管理</div>
          </div>
          <div class="card-body">
            <p class="text-sm text-muted mb-6">
              Billing Rate 為各職級每小時收費金額，由公司每年 7 月不定期更新。<br>
              資料來源：FY27 Billing rate and Std cost rate_confirmed_20260622.pdf (Email)
            </p>

            <div class="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>職級</th>
                    <th>縮寫</th>
                    <th class="text-right">Billing Rate (每小時)</th>
                    <th class="text-right">U-Rate 目標</th>
                    <th class="text-right">生效日期</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  ${rates.map(r => `
                    <tr>
                      <td style="font-weight:600;">${r.grade}</td>
                      <td><span class="badge badge-doing">${r.abbreviation}</span></td>
                      <td class="money">
                        <input type="number" class="form-input money rate-input" data-rid="${r.id}" data-field="ratePerHour"
                          value="${r.ratePerHour}" min="0"
                          style="width:120px; padding:2px 8px; font-size:0.85rem; text-align:right;">
                      </td>
                      <td class="money">
                        <input type="number" class="form-input rate-input" data-rid="${r.id}" data-field="uRateTarget"
                          value="${r.uRateTarget || ''}" min="0" max="1" step="0.01" placeholder="N/A"
                          style="width:80px; padding:2px 8px; font-size:0.85rem; text-align:right;">
                      </td>
                      <td class="money">
                        <input type="date" class="form-input rate-input" data-rid="${r.id}" data-field="effectiveFrom"
                          value="${r.effectiveFrom}"
                          style="width:140px; padding:2px 8px; font-size:0.85rem;">
                      </td>
                      <td>
                        <button class="btn btn-sm btn-secondary btn-save-rate" data-rid="${r.id}">💾</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Billing Fee Calculator -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">🧮 公費試算器</div>
          </div>
          <div class="card-body">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">職級</label>
                <select class="form-select" id="calc-grade">
                  ${rates.map(r => `<option value="${r.ratePerHour}">${r.abbreviation} — ${Formatters.money(r.ratePerHour)}/hr</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">時數</label>
                <input type="number" class="form-input" id="calc-hours" value="8" min="0">
              </div>
              <div class="form-group">
                <label class="form-label">R-Rate</label>
                <input type="number" class="form-input" id="calc-rrate" value="0.42" min="0" max="1" step="0.01">
              </div>
            </div>
            <div style="margin-top:var(--space-4); padding:var(--space-4); background:var(--bg-input); border-radius:var(--radius-md);">
              <div class="text-sm text-muted">計算結果</div>
              <div class="stat-value primary" style="font-size:1.5rem; margin-top:var(--space-2);" id="calc-result">-</div>
              <div class="text-sm text-muted mt-2" id="calc-formula">-</div>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents();
    updateCalculator();
  }

  function bindEvents() {
    // Save rate
    _container.querySelectorAll('.btn-save-rate').forEach(btn => {
      btn.addEventListener('click', () => {
        const rid = btn.dataset.rid;
        const row = btn.closest('tr');
        const inputs = row.querySelectorAll('.rate-input');
        const updates = {};

        inputs.forEach(input => {
          const field = input.dataset.field;
          if (field === 'ratePerHour') updates[field] = Number(input.value) || 0;
          else if (field === 'uRateTarget') updates[field] = input.value ? Number(input.value) : null;
          else if (field === 'effectiveFrom') updates[field] = input.value;
        });

        Store.updateBillingRate(rid, updates);
        showToast('費率已更新', 'success');
      });
    });

    // Calculator
    ['calc-grade', 'calc-hours', 'calc-rrate'].forEach(id => {
      _container.querySelector('#' + id).addEventListener('input', updateCalculator);
    });
  }

  function updateCalculator() {
    const rate = Number(_container.querySelector('#calc-grade').value) || 0;
    const hours = Number(_container.querySelector('#calc-hours').value) || 0;
    const rRate = Number(_container.querySelector('#calc-rrate').value) || 0;
    const fee = Calculations.billingFee(rate, hours, rRate);

    _container.querySelector('#calc-result').textContent = Formatters.money(fee);
    _container.querySelector('#calc-formula').textContent =
      `${Formatters.money(rate)} × ${hours} 小時 × ${Formatters.percent(rRate)} = ${Formatters.money(fee)}`;
  }

  return { render };
})();
