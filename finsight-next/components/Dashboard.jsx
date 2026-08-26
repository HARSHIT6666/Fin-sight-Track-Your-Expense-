// ─────────────────────────────────────────────
//  components/Dashboard.jsx
//  Core state controller.
//  All data fetched from / saved to Next.js API
//  which persists to SQLite.
// ─────────────────────────────────────────────
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import DashboardLayout    from './layout/DashboardLayout';
import SummaryCard        from './dashboard/SummaryCard';
import AddTransactionForm from './dashboard/AddTransactionForm';
import TransactionTable   from './dashboard/TransactionTable';
import MonthComparison    from './dashboard/MonthComparison';
import AISuggestionPanel  from './dashboard/AISuggestionPanel';
import OcrUploadSection   from './ocr/OcrUploadSection';

const TABS        = ['Overview', 'Transactions', 'Monthly', 'OCR Upload'];
const CURR_MONTH  = new Date().toISOString().slice(0, 7); // "2026-04"

export default function Dashboard() {
  const { user } = useAuth();

  // ── State ─────────────────────────────────────
  const [income, setIncome]             = useState(0);
  const [incomeSet, setIncomeSet]       = useState(false);
  const [incomeInput, setIncomeInput]   = useState('');
  const [transactions, setTransactions] = useState([]);
  const [loadingTx, setLoadingTx]       = useState(true);
  const [activeTab, setActiveTab]       = useState('Overview');

  // ── Fetch income + transactions on mount ──────
  useEffect(() => {
    if (!user) return;

    // Fetch income
    fetch(`/api/income?month=${CURR_MONTH}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.income > 0) {
          setIncome(data.income);
          setIncomeSet(true);
        }
      })
      .catch(console.error);

    // Fetch transactions
    setLoadingTx(true);
    fetch('/api/transactions')
      .then((r) => r.json())
      .then((data) => setTransactions(data.transactions || []))
      .catch(console.error)
      .finally(() => setLoadingTx(false));
  }, [user]);

  // ── Derived values ────────────────────────────
  const totalExpenses = useMemo(
    () => transactions.reduce((s, t) => s + t.amount, 0),
    [transactions]
  );
  const savings = useMemo(
    () => Math.max(0, income - totalExpenses),
    [income, totalExpenses]
  );
  const expensePct = useMemo(
    () => income > 0 ? Math.min(100, Math.round((totalExpenses / income) * 100)) : 0,
    [income, totalExpenses]
  );
  const savingsPct = useMemo(
    () => income > 0 ? Math.round((savings / income) * 100) : 0,
    [income, savings]
  );
  const categoryBreakdown = useMemo(() => {
    const map = {};
    transactions.forEach((t) => { map[t.category] = (map[t.category] || 0) + t.amount; });
    return map;
  }, [transactions]);

  // ── Income handlers ───────────────────────────
  const handleSetIncome = useCallback(async () => {
    const val = parseFloat(incomeInput);
    if (!val || val <= 0) return;
    try {
      await fetch('/api/income', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ amount: val, month: CURR_MONTH }),
      });
      setIncome(val);
      setIncomeSet(true);
    } catch (err) {
      console.error('Failed to save income:', err);
    }
  }, [incomeInput]);

  const handleEditIncome = useCallback(() => {
    setIncomeInput(String(income));
    setIncomeSet(false);
  }, [income]);

  // ── Transaction handlers ──────────────────────
  const handleAddTransaction = useCallback(async (data) => {
    // Optimistic UI update
    const tempId  = `temp_${Date.now()}`;
    const tempRow = { id: tempId, ...data, date: new Date().toLocaleDateString('en-IN') };
    setTransactions((prev) => [tempRow, ...prev]);

    try {
      const res  = await fetch('/api/transactions', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(data),
      });
      const json = await res.json();
      if (json.transaction) {
        // Replace temp row with real DB row (has real integer id)
        setTransactions((prev) =>
          prev.map((t) => (t.id === tempId ? json.transaction : t))
        );
      }
    } catch (err) {
      console.error('Failed to add transaction:', err);
      // Rollback optimistic update
      setTransactions((prev) => prev.filter((t) => t.id !== tempId));
    }
  }, []);

  const handleDeleteTransaction = useCallback(async (id) => {
    // Optimistic remove
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    try {
      await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Failed to delete transaction:', err);
    }
  }, []);

  // ── OCR bulk import ───────────────────────────
  const handleOCRImport = useCallback(async (items) => {
    for (const item of items) {
      await handleAddTransaction(item);
    }
  }, [handleAddTransaction]);

  // ── Render ────────────────────────────────────
  return (
    <DashboardLayout activeTab={activeTab} tabs={TABS} onTabChange={setActiveTab}>

      {/* Income bar */}
      <div className="income-bar">
        <label className="income-label">Monthly Income</label>
        {!incomeSet ? (
          <div className="income-set-ui">
            <span className="currency-badge">₹</span>
            <input
              className="income-input"
              type="number"
              min="0"
              placeholder="e.g. 80000"
              value={incomeInput}
              onChange={(e) => setIncomeInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSetIncome()}
            />
            <button className="btn-set" onClick={handleSetIncome}>Set Income</button>
          </div>
        ) : (
          <div className="income-display">
            <span className="income-value">₹{income.toLocaleString('en-IN')}</span>
            <span className="income-period">/month</span>
            <button className="btn-edit-income" onClick={handleEditIncome}>edit</button>
          </div>
        )}
      </div>

      {/* ── Overview ── */}
      {activeTab === 'Overview' && (
        <div className="tab-panel">
          <div className="summary-grid">
            <SummaryCard title="Total Income"   amount={income}        sub="This month"                    variant="income"  />
            <SummaryCard title="Total Expenses" amount={totalExpenses} sub={`${expensePct}% of income`}    variant="expense" progressPct={expensePct} />
            <SummaryCard title="Net Savings"    amount={savings}       sub={`${savingsPct}% savings rate`} variant="savings" progressPct={savingsPct} />
          </div>
          <AISuggestionPanel
            income={income}
            totalExpenses={totalExpenses}
            savings={savings}
            categoryBreakdown={categoryBreakdown}
            transactions={transactions}
          />
          <div className="two-col">
            <AddTransactionForm onAdd={handleAddTransaction} />
            <div className="panel">
              <p className="panel-title">Recent Transactions</p>
              <TransactionTable
                transactions={transactions.slice(0, 6)}
                onDelete={handleDeleteTransaction}
                loading={loadingTx}
                compact
              />
            </div>
          </div>
        </div>
      )}

      {/* ── All Transactions ── */}
      {activeTab === 'Transactions' && (
        <div className="tab-panel">
          <div className="panel">
            <p className="panel-title">All Transactions</p>
            <TransactionTable
              transactions={transactions}
              onDelete={handleDeleteTransaction}
              loading={loadingTx}
            />
          </div>
        </div>
      )}

      {/* ── Monthly ── */}
      {activeTab === 'Monthly' && (
        <div className="tab-panel">
          <MonthComparison currentMonthExpenses={totalExpenses} />
        </div>
      )}

      {/* ── OCR ── */}
      {activeTab === 'OCR Upload' && (
        <div className="tab-panel">
          <OcrUploadSection onImport={handleOCRImport} />
        </div>
      )}

    </DashboardLayout>
  );
}
