/* ================================================
   data.js — Data layer: LocalStorage CRUD + helpers
   ================================================ */

const FinanceData = (() => {

  /* ── Default Categories ── */
  const DEFAULT_CATEGORIES = [
    { id: 'food',          name: 'Ăn uống',     icon: '🍔', color: '#f59e0b', type: 'expense' },
    { id: 'transport',     name: 'Di chuyển',   icon: '🚗', color: '#3b82f6', type: 'expense' },
    { id: 'shopping',      name: 'Mua sắm',     icon: '🛍️', color: '#ec4899', type: 'expense' },
    { id: 'entertainment', name: 'Giải trí',    icon: '🎮', color: '#8b5cf6', type: 'expense' },
    { id: 'health',        name: 'Y tế',        icon: '💊', color: '#ef4444', type: 'expense' },
    { id: 'education',     name: 'Giáo dục',    icon: '📚', color: '#06b6d4', type: 'expense' },
    { id: 'bills',         name: 'Hóa đơn',     icon: '💡', color: '#f97316', type: 'expense' },
    { id: 'housing',       name: 'Nhà ở',       icon: '🏠', color: '#a78bfa', type: 'expense' },
    { id: 'other_exp',     name: 'Chi khác',    icon: '📦', color: '#6b7280', type: 'expense' },
    { id: 'salary',        name: 'Lương',       icon: '💼', color: '#10b981', type: 'income'  },
    { id: 'bonus',         name: 'Thưởng',      icon: '🎁', color: '#f59e0b', type: 'income'  },
    { id: 'investment',    name: 'Đầu tư',      icon: '📈', color: '#6366f1', type: 'income'  },
    { id: 'business',      name: 'Kinh doanh',  icon: '🏪', color: '#14b8a6', type: 'income'  },
    { id: 'other_inc',     name: 'Thu khác',    icon: '💰', color: '#84cc16', type: 'income'  },
  ];

  /* ── Storage Keys ── */
  const KEYS = {
    transactions: 'fin_transactions',
    categories:   'fin_categories',
    budgets:      'fin_budgets',
    initialized:  'fin_initialized',
  };

  /* ── Helpers ── */
  function load(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); }
    catch { return null; }
  }

  function save(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  function genId() {
    return '_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  /* ── Format currency VNĐ ── */
  function formatCurrency(amount) {
    if (amount === undefined || amount === null) return '₫0';
    const formatted = new Intl.NumberFormat('vi-VN').format(Math.abs(amount));
    return '₫' + formatted;
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function toMonthKey(year, month) {
    return `${year}-${String(month + 1).padStart(2, '0')}`;
  }

  /* ── Categories ── */
  function getCategories() {
    const custom = load(KEYS.categories) || [];
    return [...DEFAULT_CATEGORIES, ...custom];
  }

  function getCategoriesByType(type) {
    return getCategories().filter(c => c.type === type);
  }

  function getCategoryById(id) {
    return getCategories().find(c => c.id === id) || {
      id: 'unknown', name: 'Không rõ', icon: '❓', color: '#6b7280', type: 'expense'
    };
  }

  function addCategory(cat) {
    const custom = load(KEYS.categories) || [];
    const newCat = { ...cat, id: 'cat' + genId() };
    custom.push(newCat);
    save(KEYS.categories, custom);
    return newCat;
  }

  function deleteCategory(id) {
    const custom = (load(KEYS.categories) || []).filter(c => c.id !== id);
    save(KEYS.categories, custom);
  }

  function isDefaultCategory(id) {
    return DEFAULT_CATEGORIES.some(c => c.id === id);
  }

  /* ── Transactions ── */
  function getTransactions() {
    return load(KEYS.transactions) || [];
  }

  function addTransaction(tx) {
    const list = getTransactions();
    const newTx = { ...tx, id: 'tx' + genId(), createdAt: new Date().toISOString() };
    list.unshift(newTx);
    save(KEYS.transactions, list);
    return newTx;
  }

  function updateTransaction(id, changes) {
    const list = getTransactions();
    const idx = list.findIndex(t => t.id === id);
    if (idx < 0) return null;
    list[idx] = { ...list[idx], ...changes };
    save(KEYS.transactions, list);
    return list[idx];
  }

  function deleteTransaction(id) {
    const list = getTransactions().filter(t => t.id !== id);
    save(KEYS.transactions, list);
  }

  function getTransactionsByMonth(year, month) {
    return getTransactions().filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === year && d.getMonth() === month;
    });
  }

  function getMonthlySummary(year, month) {
    const txs = getTransactionsByMonth(year, month);
    const income  = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, balance: income - expense, count: txs.length };
  }

  function getAllTimeBalance() {
    const txs = getTransactions();
    const income  = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return income - expense;
  }

  /* ── Budgets ── */
  function getBudgets() {
    return load(KEYS.budgets) || [];
  }

  function getBudget(categoryId, monthKey) {
    return (getBudgets()).find(b => b.categoryId === categoryId && b.month === monthKey) || null;
  }

  function getBudgetsByMonth(monthKey) {
    return getBudgets().filter(b => b.month === monthKey);
  }

  function setBudget(categoryId, amount, monthKey) {
    const budgets = getBudgets();
    const idx = budgets.findIndex(b => b.categoryId === categoryId && b.month === monthKey);
    if (idx >= 0) {
      budgets[idx].amount = amount;
    } else {
      budgets.push({ categoryId, amount, month: monthKey });
    }
    save(KEYS.budgets, budgets);
  }

  function deleteBudget(categoryId, monthKey) {
    const filtered = getBudgets().filter(b => !(b.categoryId === categoryId && b.month === monthKey));
    save(KEYS.budgets, filtered);
  }

  /* ── Seed Sample Data ── */
  function seedSampleData() {
    if (load(KEYS.initialized)) return;

    const now = new Date();
    const txs = [];

    const expenseCats = [
      { id: 'food',          min: 200000,  max: 800000  },
      { id: 'transport',     min: 150000,  max: 600000  },
      { id: 'shopping',      min: 300000,  max: 2000000 },
      { id: 'entertainment', min: 100000,  max: 500000  },
      { id: 'bills',         min: 300000,  max: 1200000 },
      { id: 'health',        min: 100000,  max: 800000  },
    ];
    const notes = {
      food: ['Ăn trưa', 'Cà phê buổi sáng', 'Bữa tối gia đình', 'Đặt đồ ăn online'],
      transport: ['Đổ xăng', 'Grab đi làm', 'Vé xe buýt tháng', 'Taxi đi sân bay'],
      shopping: ['Quần áo mới', 'Đồ dùng gia đình', 'Mua sắm online', 'Tạp hóa'],
      entertainment: ['Xem phim', 'Karaoke với bạn', 'Sách mới', 'Game online'],
      bills: ['Tiền điện', 'Tiền nước', 'Internet + điện thoại', 'Tiền nhà'],
      health: ['Khám sức khỏe', 'Mua thuốc', 'Gym tháng', 'Vitamin'],
    };

    for (let m = 0; m < 6; m++) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const yr = d.getFullYear();
      const mo = d.getMonth();

      // Salary
      txs.push({
        id: 'tx' + genId(), type: 'income', amount: 18000000 + Math.floor(Math.random() * 4000000),
        category: 'salary', note: `Lương tháng ${mo + 1}/${yr}`,
        date: new Date(yr, mo, 5).toISOString().split('T')[0],
        createdAt: new Date().toISOString()
      });

      // Bonus (some months)
      if (m % 3 === 0) {
        txs.push({
          id: 'tx' + genId(), type: 'income', amount: 3000000 + Math.floor(Math.random() * 2000000),
          category: 'bonus', note: 'Thưởng hiệu suất',
          date: new Date(yr, mo, 15).toISOString().split('T')[0],
          createdAt: new Date().toISOString()
        });
      }

      // Expenses
      expenseCats.forEach(({ id, min, max }) => {
        const count = 2 + Math.floor(Math.random() * 4);
        const notesArr = notes[id] || ['Chi tiêu'];
        for (let i = 0; i < count; i++) {
          const day = 1 + Math.floor(Math.random() * 27);
          txs.push({
            id: 'tx' + genId(), type: 'expense',
            amount: min + Math.floor(Math.random() * (max - min)),
            category: id,
            note: notesArr[Math.floor(Math.random() * notesArr.length)],
            date: new Date(yr, mo, day).toISOString().split('T')[0],
            createdAt: new Date().toISOString()
          });
        }
      });
    }

    // Sort by date desc
    txs.sort((a, b) => new Date(b.date) - new Date(a.date));
    save(KEYS.transactions, txs);

    // Sample budgets for current month
    const monthKey = toMonthKey(now.getFullYear(), now.getMonth());
    const budgets = [
      { categoryId: 'food',          amount: 5000000,  month: monthKey },
      { categoryId: 'transport',     amount: 2000000,  month: monthKey },
      { categoryId: 'shopping',      amount: 4000000,  month: monthKey },
      { categoryId: 'entertainment', amount: 2000000,  month: monthKey },
      { categoryId: 'bills',         amount: 3500000,  month: monthKey },
      { categoryId: 'health',        amount: 1500000,  month: monthKey },
    ];
    save(KEYS.budgets, budgets);

    save(KEYS.initialized, true);
  }

  /* ── Public API ── */
  return {
    DEFAULT_CATEGORIES,
    // Categories
    getCategories, getCategoriesByType, getCategoryById,
    addCategory, deleteCategory, isDefaultCategory,
    // Transactions
    getTransactions, addTransaction, updateTransaction,
    deleteTransaction, getTransactionsByMonth,
    getMonthlySummary, getAllTimeBalance,
    // Budgets
    getBudgets, getBudget, getBudgetsByMonth,
    setBudget, deleteBudget,
    // Helpers
    formatCurrency, formatDate, toMonthKey,
    seedSampleData,
  };
})();
