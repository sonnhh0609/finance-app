/* ================================================
   transactions.js — Transactions page
   ================================================ */

const Transactions = (() => {

  let _filterType = 'all';
  let _filterYear = new Date().getFullYear();
  let _filterMonth = new Date().getMonth();

  /* ── Render Page ── */
  function render() {
    const page = document.getElementById('page-transactions');
    page.innerHTML = `
      <div class="section-header mb-4">
        <div class="month-nav">
          <button id="txPrevMonth" title="Tháng trước">&#8592;</button>
          <span id="txMonthLabel"></span>
          <button id="txNextMonth" title="Tháng sau">&#8594;</button>
        </div>
        <div class="filter-bar" style="margin-bottom:0">
          <button class="filter-chip active" data-type="all"   id="chipAll">Tất cả</button>
          <button class="filter-chip income"  data-type="income" id="chipIncome">
            <span>▲</span> Thu nhập
          </button>
          <button class="filter-chip expense" data-type="expense" id="chipExpense">
            <span>▼</span> Chi tiêu
          </button>
        </div>
      </div>

      <!-- Summary chips -->
      <div class="summary-chips" id="txSummary"></div>

      <!-- List -->
      <div id="txListContainer"></div>
    `;

    updateMonthLabel();
    bindEvents();
    renderList();
  }

  /* ── Bind Events ── */
  function bindEvents() {
    document.getElementById('txPrevMonth').addEventListener('click', () => {
      _filterMonth--;
      if (_filterMonth < 0) { _filterMonth = 11; _filterYear--; }
      updateMonthLabel();
      renderList();
    });

    document.getElementById('txNextMonth').addEventListener('click', () => {
      const now = new Date();
      if (_filterYear === now.getFullYear() && _filterMonth === now.getMonth()) return;
      _filterMonth++;
      if (_filterMonth > 11) { _filterMonth = 0; _filterYear++; }
      updateMonthLabel();
      renderList();
    });

    ['all', 'income', 'expense'].forEach(type => {
      const btn = document.getElementById('chip' + capitalize(type));
      if (btn) {
        btn.addEventListener('click', () => {
          _filterType = type;
          document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
          btn.classList.add('active');
          renderList();
        });
      }
    });
  }

  function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ── Update Label ── */
  function updateMonthLabel() {
    const el = document.getElementById('txMonthLabel');
    if (el) {
      const d = new Date(_filterYear, _filterMonth, 1);
      el.textContent = d.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' });
    }
  }

  /* ── Render List ── */
  function renderList() {
    let txs = FinanceData.getTransactionsByMonth(_filterYear, _filterMonth);

    // Summary
    const summary = FinanceData.getMonthlySummary(_filterYear, _filterMonth);
    const summaryEl = document.getElementById('txSummary');
    if (summaryEl) {
      summaryEl.innerHTML = `
        <div class="summary-chip income-chip">
          <span class="chip-label">Thu Nhập</span>
          <span class="chip-value income">${FinanceData.formatCurrency(summary.income)}</span>
        </div>
        <div class="summary-chip expense-chip">
          <span class="chip-label">Chi Tiêu</span>
          <span class="chip-value expense">${FinanceData.formatCurrency(summary.expense)}</span>
        </div>
        <div class="summary-chip">
          <span class="chip-label">Số Dư</span>
          <span class="chip-value ${summary.balance >= 0 ? 'income' : 'expense'}">${FinanceData.formatCurrency(summary.balance)}</span>
        </div>
        <div class="summary-chip">
          <span class="chip-label">Giao Dịch</span>
          <span class="chip-value" style="color:var(--text-primary)">${summary.count}</span>
        </div>
      `;
    }

    // Filter
    if (_filterType !== 'all') txs = txs.filter(t => t.type === _filterType);

    const container = document.getElementById('txListContainer');
    if (!container) return;

    if (txs.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">💸</div>
          <strong>Không có giao dịch nào</strong>
          <p>Thêm giao dịch mới hoặc chọn tháng khác</p>
        </div>`;
      return;
    }

    // Group by date
    const grouped = {};
    txs.forEach(tx => {
      const dateKey = tx.date;
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(tx);
    });

    const sortedDates = Object.keys(grouped).sort((a, b) => new Date(b) - new Date(a));

    container.innerHTML = sortedDates.map(date => {
      const dayTxs = grouped[date];
      const dayIncome = dayTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const dayExpense = dayTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const d = new Date(date);
      const dateLabel = d.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });

      return `
        <div style="margin-bottom:20px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
            <span style="font-size:12px;font-weight:600;color:var(--text-secondary);">${dateLabel}</span>
            <div style="display:flex;gap:12px;font-size:12px;">
              ${dayIncome  > 0 ? `<span class="text-income">+${FinanceData.formatCurrency(dayIncome)}</span>` : ''}
              ${dayExpense > 0 ? `<span class="text-expense">-${FinanceData.formatCurrency(dayExpense)}</span>` : ''}
            </div>
          </div>
          <div class="tx-list">
            ${dayTxs.map(tx => renderTxItem(tx)).join('')}
          </div>
        </div>`;
    }).join('');

    // Bind delete buttons
    container.querySelectorAll('[data-delete-tx]').forEach(btn => {
      btn.addEventListener('click', e => {
        const id = btn.getAttribute('data-delete-tx');
        if (confirm('Xóa giao dịch này?')) {
          FinanceData.deleteTransaction(id);
          App.showToast('Đã xóa giao dịch', 'success');
          renderList();
          // Refresh dashboard stats if visible
        }
      });
    });

    // Bind edit buttons
    container.querySelectorAll('[data-edit-tx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-edit-tx');
        const tx = FinanceData.getTransactions().find(t => t.id === id);
        if (tx) App.openTransactionModal(tx);
      });
    });
  }

  /* ── Render single TX item ── */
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
        <div style="text-align:right;margin-right:8px;">
          <div class="tx-amount ${tx.type}">${sign}${FinanceData.formatCurrency(tx.amount)}</div>
        </div>
        <div class="tx-actions">
          <button class="btn btn-ghost btn-icon btn-sm" data-edit-tx="${tx.id}" title="Sửa">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="btn btn-danger btn-icon btn-sm" data-delete-tx="${tx.id}" title="Xóa">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </button>
        </div>
      </div>`;
  }

  /* ── Refresh (called after add/edit) ── */
  function refresh() {
    if (document.getElementById('page-transactions').classList.contains('active')) {
      renderList();
    }
  }

  return { render, refresh };
})();
