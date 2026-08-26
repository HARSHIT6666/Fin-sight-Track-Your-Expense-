// components/dashboard/AddTransactionForm.jsx
import React, { useState } from 'react';

const CATEGORIES = [
  { value: 'Food',          emoji: '🍔' },
  { value: 'Transport',     emoji: '🚗' },
  { value: 'Housing',       emoji: '🏠' },
  { value: 'Health',        emoji: '💊' },
  { value: 'Entertainment', emoji: '🎮' },
  { value: 'Shopping',      emoji: '👗' },
  { value: 'Education',     emoji: '📚' },
  { value: 'Utilities',     emoji: '⚡' },
  { value: 'Other',         emoji: '📦' },
];

const EMPTY = { title: '', amount: '', category: 'Food' };

export default function AddTransactionForm({ onAdd }) {
  const [form, setForm]     = useState(EMPTY);
  const [error, setError]   = useState('');
  const [adding, setAdding] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const title  = form.title.trim();
    const amount = parseFloat(form.amount);
    if (!title)              return setError('Please enter a description.');
    if (!amount || amount <= 0) return setError('Please enter a valid amount.');
    setAdding(true);
    try {
      await onAdd({ title, amount, category: form.category });
      setForm(EMPTY);
    } catch {
      setError('Failed to add transaction. Try again.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="panel">
      <p className="panel-title">Add Transaction</p>
      <form className="tx-form" onSubmit={handleSubmit} noValidate>
        <div className="form-row">
          <label className="form-label" htmlFor="tx-title">Description</label>
          <input id="tx-title" className="form-input" type="text"
            placeholder="e.g. Grocery shopping" value={form.title}
            onChange={set('title')} maxLength={80} autoComplete="off" />
        </div>
        <div className="form-row">
          <label className="form-label" htmlFor="tx-amount">Amount (₹)</label>
          <input id="tx-amount" className="form-input" type="number"
            placeholder="e.g. 2500" min="1" value={form.amount} onChange={set('amount')} />
        </div>
        <div className="form-row">
          <label className="form-label" htmlFor="tx-cat">Category</label>
          <select id="tx-cat" className="form-select" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.emoji} {c.value}</option>
            ))}
          </select>
        </div>
        {error && <p className="form-error">{error}</p>}
        <button type="submit" className="btn-add" disabled={adding}>
          {adding ? 'Adding…' : '+ Add Transaction'}
        </button>
      </form>
    </div>
  );
}
