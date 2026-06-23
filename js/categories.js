/* ================================================
   categories.js — Categories page
   ================================================ */

const Categories = (() => {

  let _catType = 'expense';

  function render() {
    const page = document.getElementById('page-categories');
    page.innerHTML = `
      <div class="section-header mb-4">
        <div class="filter-bar" style="margin-bottom:0">
          <button class="filter-chip expense active" data-cat-type="expense" id="catChipExpense">Chi Tiêu</button>
          <button class="filter-chip income"  data-cat-type="income"  id="catChipIncome">Thu Nhập</button>
        </div>
        <button class="btn btn-primary btn-sm" id="addCategoryBtn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="14" height="14"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Thêm Danh Mục
        </button>
      </div>

      <div id="catGrid"></div>
    `;

    bindEvents();
    renderGrid();
  }

  function bindEvents() {
    ['expense', 'income'].forEach(type => {
      const btn = document.getElementById('catChip' + (type === 'expense' ? 'Expense' : 'Income'));
      if (btn) btn.addEventListener('click', () => {
        _catType = type;
        document.querySelectorAll('[data-cat-type]').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        renderGrid();
      });
    });

    document.getElementById('addCategoryBtn').addEventListener('click', () => {
      openCategoryModal();
    });
  }

  function renderGrid() {
    const container = document.getElementById('catGrid');
    if (!container) return;

    const cats = FinanceData.getCategoriesByType(_catType);
    const isDefault = id => FinanceData.isDefaultCategory(id);

    if (cats.length === 0) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">🏷️</div><strong>Không có danh mục</strong><p>Thêm danh mục mới</p></div>`;
      return;
    }

    container.innerHTML = `
      <div class="section-group-title">${_catType === 'expense' ? 'Danh mục chi tiêu' : 'Danh mục thu nhập'} (${cats.length})</div>
      <div class="cat-grid">
        ${cats.map(cat => `
          <div class="cat-card">
            <div class="cat-icon-wrap" style="background:${cat.color}20;">${cat.icon}</div>
            <div class="cat-name">${cat.name}</div>
            <span class="cat-type-badge ${cat.type}">${cat.type === 'expense' ? 'Chi tiêu' : 'Thu nhập'}</span>
            ${!isDefault(cat.id) ? `
              <button class="btn btn-danger btn-icon btn-sm cat-delete" data-delete-cat="${cat.id}" title="Xóa danh mục">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="12" height="12"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>` : ''}
          </div>
        `).join('')}
      </div>`;

    // Delete events
    container.querySelectorAll('[data-delete-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-cat');
        if (confirm('Xóa danh mục này? Các giao dịch đã dùng danh mục này vẫn được giữ.')) {
          FinanceData.deleteCategory(id);
          App.showToast('Đã xóa danh mục', 'success');
          renderGrid();
        }
      });
    });
  }

  /* ── Category Modal ── */
  function openCategoryModal() {
    const modal = document.getElementById('categoryModal');
    const form  = document.getElementById('categoryForm');
    const cancelBtn = document.getElementById('categoryModalCancel');
    const closeBtn  = document.getElementById('categoryModalClose');

    // Set default type to current tab
    const expBtn = document.getElementById('catTypeExpense');
    const incBtn = document.getElementById('catTypeIncome');
    if (_catType === 'expense') {
      expBtn.classList.add('active'); incBtn.classList.remove('active');
    } else {
      incBtn.classList.add('active'); expBtn.classList.remove('active');
    }

    expBtn.onclick = () => { expBtn.classList.add('active'); incBtn.classList.remove('active'); };
    incBtn.onclick = () => { incBtn.classList.add('active'); expBtn.classList.remove('active'); };

    modal.classList.add('open');
    document.getElementById('catName').focus();

    const close = () => { modal.classList.remove('open'); form.reset(); };
    cancelBtn.onclick = close;
    closeBtn.onclick  = close;
    modal.addEventListener('click', e => { if (e.target === modal) close(); }, { once: true });

    form.onsubmit = e => {
      e.preventDefault();
      const name  = document.getElementById('catName').value.trim();
      const icon  = document.getElementById('catIcon').value.trim();
      const color = document.getElementById('catColor').value;
      const type  = document.getElementById('catTypeExpense').classList.contains('active') ? 'expense' : 'income';

      if (!name || !icon) return;

      FinanceData.addCategory({ name, icon, color, type });
      App.showToast(`Đã thêm danh mục "${name}"`, 'success');
      close();
      renderGrid();
    };
  }

  return { render };
})();
