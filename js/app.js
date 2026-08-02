/**
 * WorkTime System — SPA Router & App Shell
 */

const App = (() => {
  let currentModule = null;

  const modules = {
    'project-management': { title: '專案管理', icon: '📋', loader: () => ProjectManagement },
    'annual-performance': { title: '年度業績', icon: '📊', loader: () => AnnualPerformance },
    'monthly-performance': { title: '月度業績', icon: '📈', loader: () => MonthlyPerformance },
    'project-billing': { title: '專案公費', icon: '💰', loader: () => ProjectBilling },
    'time-allocation': { title: '工時分配', icon: '⏱️', loader: () => TimeAllocation },
    'actual-hours': { title: '實際工時', icon: '📝', loader: () => ActualHours },
    'billing-rates': { title: '費率管理', icon: '🏷️', loader: () => BillingRates },
    'year-transition': { title: '年度轉換', icon: '🔄', loader: () => YearTransition },
  };

  function init() {
    renderShell();
    bindNavigation();
    bindFYSelector();

    // Navigate to initial route or default
    const hash = window.location.hash.slice(1) || 'project-management';
    navigateTo(hash);

    // Handle browser back/forward
    window.addEventListener('hashchange', () => {
      const hash = window.location.hash.slice(1) || 'project-management';
      navigateTo(hash);
    });
  }

  function renderShell() {
    const settings = Store.getSettings();
    document.getElementById('app').innerHTML = `
      <div class="app-layout">
        <!-- Sidebar -->
        <aside class="sidebar" id="sidebar">
          <div class="sidebar-header">
            <div class="sidebar-logo">WT</div>
            <div>
              <div class="sidebar-title">WorkTime</div>
              <div class="sidebar-subtitle">工時管理系統</div>
            </div>
          </div>

          <nav class="sidebar-nav" id="sidebar-nav">
            <div class="nav-section-title">專案管理</div>
            <div class="nav-item" data-route="project-management">
              <span class="nav-icon">📋</span>
              <span>專案管理</span>
            </div>

            <div class="nav-section-title">業績追蹤</div>
            <div class="nav-item" data-route="annual-performance">
              <span class="nav-icon">📊</span>
              <span>年度業績</span>
            </div>
            <div class="nav-item" data-route="monthly-performance">
              <span class="nav-icon">📈</span>
              <span>月度業績</span>
            </div>
            <div class="nav-item" data-route="project-billing">
              <span class="nav-icon">💰</span>
              <span>專案公費</span>
            </div>

            <div class="nav-section-title">工時管理</div>
            <div class="nav-item" data-route="time-allocation">
              <span class="nav-icon">⏱️</span>
              <span>工時分配</span>
            </div>
            <div class="nav-item" data-route="actual-hours">
              <span class="nav-icon">📝</span>
              <span>實際工時</span>
            </div>

            <div class="nav-section-title">系統設定</div>
            <div class="nav-item" data-route="billing-rates">
              <span class="nav-icon">🏷️</span>
              <span>費率管理</span>
            </div>
            <div class="nav-item" data-route="year-transition">
              <span class="nav-icon">🔄</span>
              <span>年度轉換</span>
            </div>
          </nav>

          <div class="sidebar-footer">
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <button class="btn btn-sm btn-ghost" id="btn-seed-demo" title="載入範例資料">📥 範例資料</button>
              <button class="btn btn-sm btn-ghost" id="btn-export" title="匯出資料">💾 匯出</button>
              <button class="btn btn-sm btn-ghost" id="btn-import" title="匯入資料">📂 匯入</button>
            </div>
            <div style="margin-top:8px; opacity:0.5; font-size:0.68rem;">v1.0.0 · WorkTime System</div>
          </div>
        </aside>

        <!-- Main Content -->
        <main class="main-content">
          <header class="top-header">
            <h1 class="page-title" id="page-title">專案管理</h1>
            <div class="header-actions">
              <div class="fy-selector">
                <span>📅</span>
                <select id="fy-select">
                  <option value="FY25">FY25</option>
                  <option value="FY26" ${settings.currentFY === 'FY26' ? 'selected' : ''}>FY26</option>
                  <option value="FY27" ${settings.currentFY === 'FY27' ? 'selected' : ''}>FY27</option>
                  <option value="FY28">FY28</option>
                </select>
              </div>
            </div>
          </header>

          <div class="page-content" id="page-content">
            <!-- Dynamic module content -->
          </div>
        </main>
      </div>

      <!-- Toast container -->
      <div class="toast-container" id="toast-container"></div>

      <!-- Hidden file input for import -->
      <input type="file" id="import-file-input" accept=".json" style="display:none;">
    `;

    // Bind sidebar footer buttons
    document.getElementById('btn-seed-demo').addEventListener('click', () => {
      if (confirm('這將會用範例資料取代所有現有資料，確定要繼續嗎？')) {
        Store.seedDemoData();
        showToast('已載入範例資料', 'success');
        navigateTo(currentModule || 'project-management');
      }
    });

    document.getElementById('btn-export').addEventListener('click', () => {
      const data = Store.exportData();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `worktime_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('資料已匯出', 'success');
    });

    document.getElementById('btn-import').addEventListener('click', () => {
      document.getElementById('import-file-input').click();
    });

    document.getElementById('import-file-input').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (Store.importData(ev.target.result)) {
          showToast('資料已匯入', 'success');
          navigateTo(currentModule || 'project-management');
        } else {
          showToast('匯入失敗：格式不正確', 'error');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
  }

  function bindNavigation() {
    document.getElementById('sidebar-nav').addEventListener('click', (e) => {
      const item = e.target.closest('.nav-item');
      if (!item) return;
      const route = item.dataset.route;
      if (route) {
        window.location.hash = route;
      }
    });
  }

  function bindFYSelector() {
    document.getElementById('fy-select').addEventListener('change', (e) => {
      Store.updateSettings({ currentFY: e.target.value });
      // Re-render current module
      if (currentModule) navigateTo(currentModule);
    });
  }

  function navigateTo(route) {
    const moduleDef = modules[route];
    if (!moduleDef) {
      navigateTo('project-management');
      return;
    }

    currentModule = route;

    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.route === route);
    });

    // Update page title
    document.getElementById('page-title').textContent = moduleDef.title;

    // Render module
    const container = document.getElementById('page-content');
    container.innerHTML = '<div class="page-view"></div>';
    const view = container.querySelector('.page-view');

    try {
      const module = moduleDef.loader();
      if (module && typeof module.render === 'function') {
        module.render(view);
      } else {
        view.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">${moduleDef.icon}</div>
            <div class="empty-state-title">${moduleDef.title}</div>
            <div class="empty-state-desc">此模組正在開發中…</div>
          </div>
        `;
      }
    } catch (err) {
      console.error('Module load error:', err);
      view.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">⚠️</div>
          <div class="empty-state-title">模組載入錯誤</div>
          <div class="empty-state-desc">${err.message}</div>
        </div>
      `;
    }
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    toast.innerHTML = `<span>${icons[type] || ''}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease-in';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // Expose showToast globally for modules
  window.showToast = function(msg, type) { showToast(msg, type); };

  return { init, navigateTo, showToast };
})();

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
