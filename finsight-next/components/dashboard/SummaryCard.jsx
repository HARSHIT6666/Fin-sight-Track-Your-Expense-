// components/dashboard/SummaryCard.jsx
import React from 'react';

const BAR_COLORS = {
  income:  'var(--accent2)',
  expense: 'var(--red)',
  savings: 'var(--green)',
};

export default function SummaryCard({ title, amount, sub, variant = 'income', progressPct }) {
  return (
    <div className={`scard scard--${variant}`}>
      <p className="scard-label">{title}</p>
      <p className="scard-amount">
        <span className="scard-currency">₹</span>
        {Number(amount).toLocaleString('en-IN')}
      </p>
      {sub && <p className="scard-sub">{sub}</p>}
      {progressPct !== undefined && (
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${progressPct}%`, background: BAR_COLORS[variant] }}
          />
        </div>
      )}
    </div>
  );
}
