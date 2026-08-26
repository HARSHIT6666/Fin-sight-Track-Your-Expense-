// components/dashboard/TransactionTable.jsx
import React from 'react';

const ICONS = {
  Food:'🍔', Transport:'🚗', Housing:'🏠', Health:'💊',
  Entertainment:'🎮', Shopping:'👗', Education:'📚', Utilities:'⚡', Other:'📦',
};

function SkeletonRow() {
  return (
    <div className="tx-item tx-skeleton" aria-hidden="true">
      <div className="skeleton-icon" />
      <div className="skeleton-lines">
        <div className="skeleton-line w60" />
        <div className="skeleton-line w40" />
      </div>
      <div className="skeleton-line w30" />
    </div>
  );
}

export default function TransactionTable({ transactions, onDelete, loading, compact }) {
  if (loading) {
    return (
      <div className={`tx-list${compact ? ' tx-list--compact' : ''}`}>
        {[1, 2, 3].map((n) => <SkeletonRow key={n} />)}
      </div>
    );
  }

  if (!transactions || transactions.length === 0) {
    return <div className="empty-state">No transactions yet.<br />Add one to get started!</div>;
  }

  return (
    <div className={`tx-list${compact ? ' tx-list--compact' : ''}`}>
      {transactions.map((tx) => (
        <div className="tx-item" key={tx.id}>
          <div className="tx-icon">{ICONS[tx.category] ?? '📦'}</div>
          <div className="tx-info">
            <p className="tx-name">{tx.title}</p>
            <p className="tx-meta">{tx.category}{tx.date ? ` · ${tx.date}` : ''}</p>
          </div>
          <span className="tx-amount">−₹{Number(tx.amount).toLocaleString('en-IN')}</span>
          <button className="tx-delete" onClick={() => onDelete(tx.id)} title="Delete">×</button>
        </div>
      ))}
    </div>
  );
}
