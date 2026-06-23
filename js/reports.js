/* ================================================
   reports.js — Reports page with yearly charts
   ================================================ */

const Reports = (() => {

  let _year = new Date().getFullYear();
  let barChart  = null;
  let pieChart  = null;
  let trendChart = null;

  function render() {
    const page = document.getElementById('page-reports');
    page.innerHTML = `
      <div class="section-header mb-6">
        <div class="month-nav">
          <button id="rptPrevYear">&#8592;</button>
          <span id="rptYearLabel" style="font-size:16px;font-weight:700;"></span>
          <button id="rptNextYear">&#8594;</button>
        </div>
      </div>

      <!-- Year Summary -->
      <div class="stats-grid mb-6" id="rptSummaryCards"></div>

      <!-- Charts -->
      <div class="reports-grid">
        <!-- Bar chart: monthly income vs expense -->
        <div class="card chart-card full-width">
          <div class="card-header">
            <div>
              <div class="card-title">Thu Chi Theo Tháng</div>
              <div class="card-subtitle">Biểu đồ so sánh thu nhập và chi tiêu năm ${_year}</div>
            </div>
          </div>
          <div class="chart-wrapper" style="height:260px;">
            <canvas id="rptBarCanvas"></canvas>
          </div>
        </div>

        <!-- Donut: expense by category (yearly) -->
        <div class="card chart-card">
          <div class="card-header">
            <div>
              <div class="card-title">Chi Tiêu Theo Danh Mục</div>
              <div class="card-subtitle">Cả năm ${_year}</div>
            </div>
          </div>
          <div class="chart-wrapper" style="height:220px;">
            <canvas id="rptPieCanvas"></canvas>
          </div>
          <div id="rptPieLegend" style="margin-top:12px;"></div>
        </div>

        <!-- Donut: income by category (yearly) -->
        <div class="card chart-card">
          <div class="card-header">
            <div>
              <div class="card-title">Thu Nhập Theo Danh Mục</div>
              <div class="card-subtitle">Cả năm ${_year}</div>
            </div>
          </div>
          <div class="chart-wrapper" style="height:220px;">
            <canvas id="rptIncPieCanvas"></canvas>
          </div>
          <div id="rptIncLegend" style="margin-top:12px;"></div>
        </div>
      </div>
    `;

    updateLabel();
    bindEvents();
    renderAll();
  }

  function updateLabel() {
    const el = document.getElementById('rptYearLabel');
    if (el) el.textContent = `Năm ${_year}`;
  }

  function bindEvents() {
    document.getElementById('rptPrevYear').addEventListener('click', () => {
      _year--;
      updateLabel();
      renderAll();
    });
    document.getElementById('rptNextYear').addEventListener('click', () => {
      if (_year >= new Date().getFullYear()) return;
      _year++;
      updateLabel();
      renderAll();
    });
  }

  function renderAll() {
    renderSummaryCards();
    renderBarChart();
    renderPieChart('expense', 'rptPieCanvas', 'rptPieLegend');
    renderPieChart('income',  'rptIncPieCanvas', 'rptIncLegend');
  }

  /* ── Summary Cards ── */
  function renderSummaryCards() {
    let totalIncome = 0, totalExpense = 0;
    for (let m = 0; m < 12; m++) {
      const s = FinanceData.getMonthlySummary(_year, m);
      totalIncome  += s.income;
      totalExpense += s.expense;
    }
    const balance = totalIncome - totalExpense;
    const txs = FinanceData.getTransactions().filter(t => new Date(t.date).getFullYear() === _year);

    const cards = document.getElementById('rptSummaryCards');
    if (!cards) return;
    cards.innerHTML = `
      <div class="stat-card balance">
        <div class="stat-icon">${walletIcon()}</div>
        <div class="stat-label">Số Dư Năm</div>
        <div class="stat-value">${FinanceData.formatCurrency(balance)}</div>
        <span class="stat-badge ${balance >= 0 ? 'positive' : 'negative'}">${txs.length} giao dịch</span>
      </div>
      <div class="stat-card income-c">
        <div class="stat-icon">${incIcon()}</div>
        <div class="stat-label">Tổng Thu Nhập</div>
        <div class="stat-value">${FinanceData.formatCurrency(totalIncome)}</div>
        <span class="stat-badge positive">Cả năm ${_year}</span>
      </div>
      <div class="stat-card expense-c">
        <div class="stat-icon">${expIcon()}</div>
        <div class="stat-label">Tổng Chi Tiêu</div>
        <div class="stat-value">${FinanceData.formatCurrency(totalExpense)}</div>
        <span class="stat-badge negative">Cả năm ${_year}</span>
      </div>
    `;
  }

  /* ── Bar Chart ── */
  function renderBarChart() {
    const ctx = document.getElementById('rptBarCanvas');
    if (!ctx) return;

    const months = ['T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12'];
    const incomeData  = [];
    const expenseData = [];

    for (let m = 0; m < 12; m++) {
      const s = FinanceData.getMonthlySummary(_year, m);
      incomeData.push(s.income);
      expenseData.push(s.expense);
    }

    if (barChart) barChart.destroy();
    barChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: months,
        datasets: [
          {
            label: 'Thu Nhập',
            data: incomeData,
            backgroundColor: 'rgba(16,185,129,0.7)',
            borderColor: '#10b981',
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false,
          },
          {
            label: 'Chi Tiêu',
            data: expenseData,
            backgroundColor: 'rgba(244,63,94,0.7)',
            borderColor: '#f43f5e',
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false,
          }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 }, usePointStyle: true, pointStyleWidth: 8 } },
          tooltip: {
            backgroundColor: '#1a1a30', titleColor: '#f0f0ff',
            bodyColor: '#94a3b8', borderColor: 'rgba(255,255,255,0.08)', borderWidth: 1,
            padding: 12, cornerRadius: 8,
            callbacks: { label: ctx => ' ' + FinanceData.formatCurrency(ctx.parsed.y) }
          }
        },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#4a5568' } },
          y: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: {
              color: '#4a5568',
              callback: v => {
                if (v >= 1000000) return (v / 1000000).toFixed(0) + 'M';
                if (v >= 1000) return (v / 1000).toFixed(0) + 'K';
                return v;
              }
            }
          }
        }
      }
    });
  }

  /* ── Pie Chart ── */
  function renderPieChart(type, canvasId, legendId) {
    const ctx = document.getElementById(canvasId);
    const legendEl = document.getElementById(legendId);
    if (!ctx) return;

    const txs = FinanceData.getTransactions().filter(t =>
      t.type === type && new Date(t.date).getFullYear() === _year
    );

    const catMap = {};
    txs.forEach(t => { catMap[t.category] = (catMap[t.category] || 0) + t.amount; });
    const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 7);

    if (entries.length === 0) {
      ctx.parentElement.innerHTML = `<div class="empty-state" style="padding:30px 0"><div class="empty-icon">${type === 'expense' ? '📉' : '📈'}</div><p>Không có dữ liệu</p></div>`;
      if (legendEl) legendEl.innerHTML = '';
      return;
    }

    const labels = entries.map(([id]) => FinanceData.getCategoryById(id).name);
    const data   = entries.map(([, v]) => v);
    const colors = entries.map(([id]) => FinanceData.getCategoryById(id).color);
    const total  = data.reduce((s, v) => s + v, 0);

    // Destroy old chart
    const existingId = canvasId + '_inst';
    if (window[existingId]) window[existingId].destroy();

    window[existingId] = new Chart(ctx, {
      type: 'doughnut',
      data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 2, borderColor: '#1a1a30' }] },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '60%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1a1a30', titleColor: '#f0f0ff',
            bodyColor: '#94a3b8', borderColor: 'rgba(255,255,255,0.08)', borderWidth: 1,
            padding: 12, cornerRadius: 8,
            callbacks: { label: ctx => ' ' + FinanceData.formatCurrency(ctx.parsed) }
          }
        }
      }
    });

    if (legendEl) {
      legendEl.innerHTML = entries.map(([id, amount], i) => {
        const pct = total > 0 ? Math.round(amount / total * 100) : 0;
        const cat = FinanceData.getCategoryById(id);
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;font-size:12px;">
            <div style="display:flex;align-items:center;gap:7px;">
              <span style="width:9px;height:9px;border-radius:50%;background:${colors[i]};display:inline-block;flex-shrink:0;"></span>
              <span style="color:var(--text-secondary)">${cat.icon} ${cat.name}</span>
            </div>
            <div style="display:flex;gap:8px;">
              <span style="color:var(--text-muted)">${pct}%</span>
              <span style="font-weight:600;">${FinanceData.formatCurrency(amount)}</span>
            </div>
          </div>`;
      }).join('');
    }
  }

  /* ── Icons ── */
  function walletIcon() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`;
  }
  function incIcon() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`;
  }
  function expIcon() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>`;
  }

  return { render };
})();
