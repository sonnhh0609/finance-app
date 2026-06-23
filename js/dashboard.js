/* ================================================
   dashboard.js — Dashboard page renderer
   ================================================ */

const Dashboard = (() => {

  let lineChart = null;
  let donutChart = null;

  /* ── Render ── */
  function render() {
    const page = document.getElementById('page-dashboard');
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const summary = FinanceData.getMonthlySummary(year, month);
    const balance = FinanceData.getAllTimeBalance();

    page.innerHTML = `
      <!-- Stats Row -->
      <div class="stats-grid mb-6">
        ${statCard('balance', 'Số Dư Hiện Tại', balance, balanceIcon(), null)}
        ${statCard('income-c', 'Thu Nhập Tháng Này', summary.income, incomeIcon(), 'positive')}
        ${statCard('expense-c', 'Chi Tiêu Tháng Này', summary.expense, expenseIcon(), 'negative')}
      </div>

      <!-- Charts Row -->
      <div class="dashboard-grid mb-6">
        <div class="card chart-card">
          <div class="card-header">
            <div>
              <div class="card-title">Thu Chi 7 Ngày Gần Nhất</div>
              <div class="card-subtitle">Biến động dòng tiền</div>
            </div>
          </div>
          <div class="chart-wrapper">
            <canvas id="lineChartCanvas"></canvas>
          </div>
        </div>

        <div class="card chart-card">
          <div class="card-header">
            <div>
              <div class="card-title">Chi Tiêu Theo Danh Mục</div>
              <div class="card-subtitle">Tháng ${month + 1}/${year}</div>
            </div>
          </div>
          <div class="chart-wrapper" style="height:200px;">
            <canvas id="donutChartCanvas"></canvas>
          </div>
          <div id="donutLegend" style="margin-top:12px;"></div>
        </div>
      </div>

      <!-- Recent Transactions -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">Giao Dịch Gần Đây</div>
          <button class="btn btn-ghost btn-sm" id="viewAllBtn">Xem tất cả</button>
        </div>
        <div id="recentTxList"></div>
      </div>
    `;

    // Events
    document.getElementById('viewAllBtn').addEventListener('click', () => {
      App.navigate('transactions');
    });

    renderLineChart();
    renderDonutChart(year, month);
    renderRecentTransactions();
  }

  /* ── Stat Card ── */
  function statCard(cls, label, amount, iconHTML, badgeType) {
    const isBalance = cls === 'balance';
    const badgeHTML = badgeType ? `
      <span class="stat-badge ${badgeType}">
        ${badgeType === 'positive' ? '▲' : '▼'} Tháng này
      </span>` : `<span class="stat-badge ${amount >= 0 ? 'positive' : 'negative'}">
        ${amount >= 0 ? '▲ Dương' : '▼ Âm'}
      </span>`;

    return `
      <div class="stat-card ${cls}">
        <div class="stat-icon">${iconHTML}</div>
        <div class="stat-label">${label}</div>
        <div class="stat-value">${FinanceData.formatCurrency(amount)}</div>
        ${badgeHTML}
      </div>
    `;
  }

  /* ── Icons ── */
  function balanceIcon() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
  }
  function incomeIcon() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`;
  }
  function expenseIcon() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>`;
  }

  /* ── Line Chart: last 7 days ── */
  function renderLineChart() {
    const ctx = document.getElementById('lineChartCanvas');
    if (!ctx) return;

    const labels = [];
    const incomeData = [];
    const expenseData = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      labels.push(d.toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric' }));

      const dayStr = d.toISOString().split('T')[0];
      const txs = FinanceData.getTransactions().filter(t => t.date === dayStr);
      incomeData.push(txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0));
      expenseData.push(txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0));
    }

    if (lineChart) lineChart.destroy();

    lineChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Thu Nhập',
            data: incomeData,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16,185,129,0.1)',
            borderWidth: 2.5,
            tension: 0.4,
            fill: true,
            pointBackgroundColor: '#10b981',
            pointRadius: 4,
            pointHoverRadius: 6,
          },
          {
            label: 'Chi Tiêu',
            data: expenseData,
            borderColor: '#f43f5e',
            backgroundColor: 'rgba(244,63,94,0.1)',
            borderWidth: 2.5,
            tension: 0.4,
            fill: true,
            pointBackgroundColor: '#f43f5e',
            pointRadius: 4,
            pointHoverRadius: 6,
          }
        ]
      },
      options: chartOptions()
    });
  }

  /* ── Donut Chart ── */
  function renderDonutChart(year, month) {
    const ctx = document.getElementById('donutChartCanvas');
    const legendEl = document.getElementById('donutLegend');
    if (!ctx) return;

    const txs = FinanceData.getTransactionsByMonth(year, month).filter(t => t.type === 'expense');
    const catMap = {};
    txs.forEach(t => {
      catMap[t.category] = (catMap[t.category] || 0) + t.amount;
    });

    const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 6);

    if (entries.length === 0) {
      if (donutChart) donutChart.destroy();
      ctx.parentElement.innerHTML = '<div class="empty-state" style="padding:40px 0"><div class="empty-icon">📊</div><strong>Chưa có chi tiêu</strong><p>Thêm giao dịch để xem biểu đồ</p></div>';
      if (legendEl) legendEl.innerHTML = '';
      return;
    }

    const labels = entries.map(([id]) => FinanceData.getCategoryById(id).name);
    const data   = entries.map(([, v]) => v);
    const colors = entries.map(([id]) => FinanceData.getCategoryById(id).color);

    if (donutChart) donutChart.destroy();
    donutChart = new Chart(ctx, {
      type: 'doughnut',
      data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 2, borderColor: '#12122a' }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => ' ' + FinanceData.formatCurrency(ctx.parsed)
            },
            backgroundColor: '#1a1a30', titleColor: '#f0f0ff',
            bodyColor: '#94a3b8', borderColor: 'rgba(255,255,255,0.08)', borderWidth: 1,
            padding: 12, cornerRadius: 8,
          }
        }
      }
    });

    // Legend
    if (legendEl) {
      const total = data.reduce((s, v) => s + v, 0);
      legendEl.innerHTML = entries.map(([id, amount], i) => {
        const pct = total > 0 ? Math.round(amount / total * 100) : 0;
        const cat = FinanceData.getCategoryById(id);
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;font-size:12px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="width:10px;height:10px;border-radius:50%;background:${colors[i]};display:inline-block;flex-shrink:0;"></span>
              <span style="color:var(--text-secondary)">${cat.icon} ${cat.name}</span>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span style="color:var(--text-muted)">${pct}%</span>
              <span style="font-weight:600;">${FinanceData.formatCurrency(amount)}</span>
            </div>
          </div>`;
      }).join('');
    }
  }

  /* ── Recent Transactions ── */
  function renderRecentTransactions() {
    const container = document.getElementById('recentTxList');
    if (!container) return;
    const txs = FinanceData.getTransactions().slice(0, 6);

    if (txs.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <strong>Chưa có giao dịch nào</strong>
          <p>Nhấn "Thêm Giao Dịch" để bắt đầu</p>
        </div>`;
      return;
    }

    container.innerHTML = `<div class="tx-list">${txs.map(tx => renderTxItem(tx)).join('')}</div>`;
  }

  function renderTxItem(tx) {
    const cat = FinanceData.getCategoryById(tx.category);
    const sign = tx.type === 'income' ? '+' : '-';
    return `
      <div class="tx-item">
        <div class="tx-icon" style="background:${cat.color}22;">${cat.icon}</div>
        <div class="tx-info">
          <div class="tx-name">${cat.name}</div>
          <div class="tx-note">${tx.note || '—'}</div>
        </div>
        <div style="text-align:right;">
          <div class="tx-amount ${tx.type}">${sign}${FinanceData.formatCurrency(tx.amount)}</div>
          <div class="tx-date">${FinanceData.formatDate(tx.date)}</div>
        </div>
      </div>`;
  }

  /* ── Shared Chart Options ── */
  function chartOptions() {
    return {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 }, usePointStyle: true, pointStyleWidth: 8 }
        },
        tooltip: {
          backgroundColor: '#1a1a30', titleColor: '#f0f0ff',
          bodyColor: '#94a3b8', borderColor: 'rgba(255,255,255,0.08)', borderWidth: 1,
          padding: 12, cornerRadius: 8,
          callbacks: { label: ctx => ' ' + FinanceData.formatCurrency(ctx.parsed.y) }
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#4a5568', font: { size: 11 } } },
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' }, ticks: {
            color: '#4a5568', font: { size: 11 },
            callback: v => {
              if (v >= 1000000) return (v / 1000000).toFixed(1) + 'M';
              if (v >= 1000) return (v / 1000).toFixed(0) + 'K';
              return v;
            }
          }
        }
      },
      interaction: { intersect: false, mode: 'index' }
    };
  }

  return { render };
})();
