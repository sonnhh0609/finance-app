/* ================================================
   budget.js — Budget page
   ================================================ */

const Budget = (() => {

  let _year  = new Date().getFullYear();
  let _month = new Date().getMonth();

  function render() {
    const page = document.getElementById('page-budget');
    page.innerHTML = `
      <div class="section-header mb-4">
        <div class="month-nav">
          <button id="budgetPrevMonth">&#8592;</button>
          <span id="budgetMonthLabel"></span>
          <button id="budgetNextMonth">&#8594;</button>
        </div>
        <button class="btn btn-primary btn-sm" id="addBudgetBtn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Đặt Ngân Sách
        </button>
      </div>

      <!-- Overview card -->
      <div id="budgetOverview" class="mb-6"></div>

      <!-- Budget list -->
      <div id="budgetList"></div>
    `;

    updateLabel();
    bindEvents();
    renderBudgets();
  }

  function updateLabel() {
    const el = document.getElementById('budgetMonthLabel');
    if (el) {
      const d = new Date(_year, _month, 1);
      el.textContent = d.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' });
    }
  }

  function bindEvents() {
    document.getElementById('budgetPrevMonth').addEventListener('click', () => {
      _month--;
      if (_month < 0) { _month = 11; _year--; }
      updateLabel();
      renderBudgets();
    });

    document.getElementById('budgetNextMonth').addEventListener('click', () => {
      const now = new Date();
      if (_year === now.getFullYear() && _month === now.getMonth()) return;
      _month++;
      if (_month > 11) { _month = 0; _year++; }
      updateLabel();
      renderBudgets();
    });

    document.getElementById('addBudgetBtn').addEventListener('click', () => {
      openBudgetModal(null);
    });
  }

  function renderBudgets() {
    const monthKey = FinanceData.toMonthKey(_year, _month);
    const budgets  = FinanceData.getBudgetsByMonth(monthKey);
    const txs      = FinanceData.getTransactionsByMonth(_year, _month).filter(t => t.type === 'expense');

    // Overview
    const overview = document.getElementById('budgetOverview');
    const totalBudget = budgets.reduce((s, b) => s + b.amount, 0);
    const totalSpent  = txs.reduce((s, t) => s + t.amount, 0);
    const pct = totalBudget > 0 ? Math.min(100, Math.round(totalSpent / totalBudget * 100)) : 0;
    const statusCls = pct >= 100 ? 'danger' : pct >= 80 ? 'warning' : 'safe';

    if (overview) {
      overview.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Tổng Ngân Sách Tháng Này</div>
              <div class="card-subtitle">Đã chi ${pct}% ngân sách</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:22px;font-weight:800;color:var(--text-primary)">${FinanceData.formatCurrency(totalSpent)}</div>
              <div style="font-size:12px;color:var(--text-muted)">/ ${FinanceData.formatCurrency(totalBudget)}</div>
            </div>
          </div>
          <div class="progress-bar" style="height:12px;">
            <div class="progress-fill ${statusCls}" style="width:${pct}%"></div>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:12px;color:var(--text-muted)">
            <span>Còn lại: <strong style="color:var(--text-primary)">${FinanceData.formatCurrency(Math.max(0, totalBudget - totalSpent))}</strong></span>
            <span>${budgets.length} danh mục có ngân sách</span>
          </div>
        </div>`;
    }

    // Budget list
    const container = document.getElementById('budgetList');
    if (!container) return;

    // Get expense categories + their spending
    const catSpending = {};
    txs.forEach(t => {
      catSpending[t.category] = (catSpending[t.category] || 0) + t.amount;
    });

    if (budgets.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">💼</div>
          <strong>Chưa có ngân sách</strong>
          <p>Nhấn "Đặt Ngân Sách" để thiết lập giới hạn chi tiêu</p>
        </div>`;
      return;
    }

    container.innerHTML = `
      <div class="section-group-title">Ngân Sách Theo Danh Mục</div>
      <div class="budget-list">
        ${budgets.map(b => {
          const cat   = FinanceData.getCategoryById(b.categoryId);
          const spent = catSpending[b.categoryId] || 0;
          const pct   = b.amount > 0 ? Math.min(100, Math.round(spent / b.amount * 100)) : 0;
          const cls   = pct >= 100 ? 'danger' : pct >= 80 ? 'warning' : 'safe';
          const remaining = Math.max(0, b.amount - spent);

          return `
            <div class="budget-item">
              <div class="budget-header">
                <div class="budget-cat-info">
                  <span class="budget-icon">${cat.icon}</span>
                  <div>
                    <div class="budget-name">${cat.name}</div>
                    <div style="font-size:11px;color:var(--text-muted)">Còn lại: ${FinanceData.formatCurrency(remaining)}</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <div class="budget-amounts">
                    <div class="budget-spent" style="color:${cls === 'danger' ? 'var(--expense)' : cls === 'warning' ? 'var(--warning)' : 'var(--text-primary)'}">${FinanceData.formatCurrency(spent)}</div>
                    <div style="font-size:11px;color:var(--text-muted)">/ ${FinanceData.formatCurrency(b.amount)}</div>
                  </div>
                  <div style="display:flex;gap:4px;">
                    <button class="btn btn-ghost btn-icon btn-sm" data-edit-budget="${b.categoryId}" title="Sửa">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button class="btn btn-danger btn-icon btn-sm" data-delete-budget="${b.categoryId}" title="Xóa ngân sách">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                    </button>
                  </div>
                </div>
              </div>
              <div class="progress-bar">
                <div class="progress-fill ${cls}" style="width:${pct}%"></div>
              </div>
              <div class="budget-footer">
                <span>${pct}% đã sử dụng</span>
                ${pct >= 100 ? '<span style="color:var(--expense);font-weight:600;">⚠ Vượt ngân sách!</span>'
                  : pct >= 80  ? '<span style="color:var(--warning);font-weight:600;">⚡ Gần đạt giới hạn</span>'
                  : '<span style="color:var(--income)">✓ Trong mức kiểm soát</span>'}
              </div>
            </div>`;
        }).join('')}
      </div>`;

    // Events
    container.querySelectorAll('[data-edit-budget]').forEach(btn => {
      btn.addEventListener('click', () => {
        const catId = btn.getAttribute('data-edit-budget');
        openBudgetModal(catId);
      });
    });

    container.querySelectorAll('[data-delete-budget]').forEach(btn => {
      btn.addEventListener('click', () => {
        const catId = btn.getAttribute('data-delete-budget');
        if (confirm('Xóa ngân sách của danh mục này?')) {
          FinanceData.deleteBudget(catId, monthKey);
          App.showToast('Đã xóa ngân sách', 'success');
          renderBudgets();
        }
      });
    });
  }

  /* ── Budget Modal ── */
  function openBudgetModal(categoryId) {
    const modal    = document.getElementById('budgetModal');
    const form     = document.getElementById('budgetForm');
    const titleEl  = document.getElementById('budgetModalTitle');
    const cancelBtn = document.getElementById('budgetModalCancel');
    const closeBtn  = document.getElementById('budgetModalClose');
    const monthKey  = FinanceData.toMonthKey(_year, _month);

    // Build category select if needed
    let selectEl = document.getElementById('budgetCategorySelect');
    if (!selectEl) {
      const amountGroup = form.querySelector('.form-group');
      const newGroup = document.createElement('div');
      newGroup.className = 'form-group';
      newGroup.innerHTML = `<label for="budgetCategorySelect">Danh Mục Chi Tiêu</label><select id="budgetCategorySelect"></select>`;
      form.insertBefore(newGroup, amountGroup);
      selectEl = document.getElementById('budgetCategorySelect');
    }

    // Populate categories
    const expCats = FinanceData.getCategoriesByType('expense');
    selectEl.innerHTML = expCats.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('');

    if (categoryId) {
      selectEl.value = categoryId;
      selectEl.disabled = true;
      titleEl.textContent = 'Sửa Ngân Sách';
      const existing = FinanceData.getBudget(categoryId, monthKey);
      if (existing) document.getElementById('budgetAmount').value = existing.amount;
    } else {
      selectEl.disabled = false;
      titleEl.textContent = 'Đặt Ngân Sách Mới';
      document.getElementById('budgetAmount').value = '';
    }

    modal.classList.add('open');
    document.getElementById('budgetAmount').focus();

    const close = () => {
      modal.classList.remove('open');
      form.reset();
      selectEl.disabled = false;
    };
    cancelBtn.onclick = close;
    closeBtn.onclick  = close;
    modal.onclick = e => { if (e.target === modal) close(); };

    form.onsubmit = e => {
      e.preventDefault();
      const catId  = document.getElementById('budgetCategorySelect').value;
      const amount = parseFloat(document.getElementById('budgetAmount').value);
      if (!catId || !amount || amount <= 0) return;

      FinanceData.setBudget(catId, amount, monthKey);
      const cat = FinanceData.getCategoryById(catId);
      App.showToast(`Đã đặt ngân sách cho "${cat.name}"`, 'success');
      close();
      renderBudgets();
    };
  }

  return { render };
})();
