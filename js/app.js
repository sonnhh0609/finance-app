/* ================================================
   app.js — Main app: router, modal, toast, init
   ================================================ */

const App = (() => {

  /* ── State ── */
  let _currentPage  = 'dashboard';
  let _txType       = 'expense';
  let _toastTimer   = null;
  let _editingTxId  = null;

  const PAGE_TITLES = {
    dashboard:    'Tổng Quan',
    transactions: 'Giao Dịch',
    categories:   'Danh Mục',
    budget:       'Ngân Sách',
    reports:      'Báo Cáo',
  };

  const PAGE_RENDERERS = {
    dashboard:    () => Dashboard.render(),
    transactions: () => Transactions.render(),
    categories:   () => Categories.render(),
    budget:       () => Budget.render(),
    reports:      () => Reports.render(),
  };

  /* ── Init ── */
  function init() {
    // Seed sample data on first run
    FinanceData.seedSampleData();

    // Set current date
    const dateEl = document.getElementById('currentDate');
    if (dateEl) {
      dateEl.textContent = new Date().toLocaleDateString('vi-VN', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      });
    }

    // Bind sidebar nav
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      item.addEventListener('click', e => {
        e.preventDefault();
        navigate(item.getAttribute('data-page'));
        closeSidebar();
      });
    });

    // Hamburger (mobile)
    const hamburger = document.getElementById('hamburgerBtn');
    const sidebarEl = document.getElementById('sidebar');
    const overlay   = document.getElementById('sidebarOverlay');

    hamburger?.addEventListener('click', () => {
      sidebarEl.classList.toggle('open');
      overlay.classList.toggle('show');
    });
    overlay?.addEventListener('click', closeSidebar);

    // Transaction modal
    document.getElementById('addTransactionBtn')?.addEventListener('click', () => {
      openTransactionModal(null);
    });

    document.getElementById('modalClose')?.addEventListener('click', closeTransactionModal);
    document.getElementById('cancelBtn')?.addEventListener('click', closeTransactionModal);

    // Modal backdrop click
    document.getElementById('transactionModal')?.addEventListener('click', e => {
      if (e.target.id === 'transactionModal') closeTransactionModal();
    });

    // Type toggle in modal
    document.getElementById('btnIncome')?.addEventListener('click', () => setModalType('income'));
    document.getElementById('btnExpense')?.addEventListener('click', () => setModalType('expense'));

    // Form submit
    document.getElementById('transactionForm')?.addEventListener('submit', handleTransactionSubmit);

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeTransactionModal();
        document.getElementById('categoryModal').classList.remove('open');
        document.getElementById('budgetModal').classList.remove('open');
      }
      if (e.key === 'n' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        openTransactionModal(null);
      }
    });

    // Render initial page
    navigate('dashboard');
  }

  /* ── Navigate ── */
  function navigate(page) {
    if (!PAGE_RENDERERS[page]) return;

    _currentPage = page;

    // Update nav
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.getAttribute('data-page') === page);
    });

    // Update page title
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = PAGE_TITLES[page] || page;

    // Show/hide pages
    document.querySelectorAll('.page').forEach(p => {
      p.classList.toggle('active', p.id === `page-${page}`);
    });

    // Render page content
    PAGE_RENDERERS[page]();
  }

  /* ── Sidebar ── */
  function closeSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebarOverlay')?.classList.remove('show');
  }

  /* ── Transaction Modal ── */
  function openTransactionModal(existingTx) {
    const modal = document.getElementById('transactionModal');
    const form  = document.getElementById('transactionForm');

    form.reset();
    _editingTxId = null;

    if (existingTx) {
      _editingTxId = existingTx.id;
      document.getElementById('modalTitle').textContent = 'Sửa Giao Dịch';
      document.getElementById('txAmount').value = existingTx.amount;
      document.getElementById('txDate').value   = existingTx.date;
      document.getElementById('txNote').value   = existingTx.note || '';
      setModalType(existingTx.type, false);
      populateCategorySelect(existingTx.type, existingTx.category);
    } else {
      document.getElementById('modalTitle').textContent = 'Thêm Giao Dịch';
      setModalType('expense', false);
      populateCategorySelect('expense', null);
      // Default to today
      document.getElementById('txDate').value = new Date().toISOString().split('T')[0];
    }

    modal.classList.add('open');
    setTimeout(() => document.getElementById('txAmount')?.focus(), 100);
  }

  function closeTransactionModal() {
    document.getElementById('transactionModal')?.classList.remove('open');
    document.getElementById('transactionForm')?.reset();
    _editingTxId = null;
  }

  function setModalType(type, repopulate = true) {
    _txType = type;
    const incBtn = document.getElementById('btnIncome');
    const expBtn = document.getElementById('btnExpense');

    incBtn.classList.toggle('active', type === 'income');
    expBtn.classList.toggle('active', type === 'expense');

    if (repopulate) populateCategorySelect(type, null);
  }

  function populateCategorySelect(type, selectedId) {
    const select = document.getElementById('txCategory');
    if (!select) return;

    const cats = FinanceData.getCategoriesByType(type);
    select.innerHTML = `<option value="">Chọn danh mục...</option>` +
      cats.map(c => `<option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('');
  }

  /* ── Handle Form Submit ── */
  function handleTransactionSubmit(e) {
    e.preventDefault();

    const amount   = parseFloat(document.getElementById('txAmount').value);
    const category = document.getElementById('txCategory').value;
    const date     = document.getElementById('txDate').value;
    const note     = document.getElementById('txNote').value.trim();

    if (!amount || amount <= 0 || !category || !date) {
      showToast('Vui lòng điền đầy đủ thông tin!', 'error');
      return;
    }

    const txData = { type: _txType, amount, category, date, note };

    if (_editingTxId) {
      FinanceData.updateTransaction(_editingTxId, txData);
      showToast('Đã cập nhật giao dịch!', 'success');
    } else {
      FinanceData.addTransaction(txData);
      const cat = FinanceData.getCategoryById(category);
      showToast(`Đã thêm giao dịch ${cat.icon} ${cat.name}!`, 'success');
    }

    closeTransactionModal();

    // Refresh current page
    if (PAGE_RENDERERS[_currentPage]) PAGE_RENDERERS[_currentPage]();
  }

  /* ── Toast ── */
  function showToast(message, type = 'success') {
    const toast    = document.getElementById('toast');
    const msgEl    = document.getElementById('toastMessage');
    const iconEl   = document.getElementById('toastIcon');

    if (!toast) return;

    msgEl.textContent = message;
    iconEl.textContent = type === 'success' ? '✓' : '⚠';
    toast.className = `toast ${type} show`;

    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }

  /* ── Public API ── */
  return {
    init,
    navigate,
    openTransactionModal,
    showToast,
  };

})();

/* ── Bootstrap ── */
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
