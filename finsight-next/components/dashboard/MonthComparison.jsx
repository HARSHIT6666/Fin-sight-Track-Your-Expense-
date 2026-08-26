// components/dashboard/MonthComparison.jsx
import React, { useMemo } from 'react';

const PAST = [
  { label: 'Jun', value: 42000 },
  { label: 'Jul', value: 38000 },
  { label: 'Aug', value: 51000 },
  { label: 'Sep', value: 45000 },
  { label: 'Oct', value: 39000 },
  { label: 'Nov', value: 58000 },
  { label: 'Dec', value: 43000 },
  { label: 'Jan', value: 47000 },
  { label: 'Feb', value: 36000 },
  { label: 'Mar', value: 52000 },
  { label: 'Apr', value: 41000 },
];

export default function MonthComparison({ currentMonthExpenses }) {
  const all    = useMemo(() => [...PAST, { label: 'Now', value: currentMonthExpenses, isCurrent: true }], [currentMonthExpenses]);
  const maxVal = useMemo(() => Math.max(...all.map((m) => m.value), 1), [all]);
  const avg    = useMemo(() => Math.round(all.reduce((s, m) => s + m.value, 0) / all.length), [all]);
  const best   = useMemo(() => all.reduce((a, b) => a.value < b.value ? a : b), [all]);
  const worst  = useMemo(() => all.reduce((a, b) => a.value > b.value ? a : b), [all]);

  return (
    <div className="panel">
      <p className="panel-title">Monthly Spending Comparison</p>
      <div className="month-bars">
        {all.map((m) => (
          <div className="month-row" key={m.label}>
            <span className="month-label">{m.label}</span>
            <div className="bar-track">
              <div
                className={`bar-fill${m.isCurrent ? ' bar-fill--current' : ''}`}
                style={{ width: `${Math.round((m.value / maxVal) * 100)}%` }}
              />
            </div>
            <span className="bar-value">₹{m.value.toLocaleString('en-IN')}</span>
          </div>
        ))}
      </div>
      <div className="compare-footer">
        <div className="compare-stat">
          <span className="compare-stat-label">Avg monthly spend</span>
          <span className="compare-stat-value" style={{ color: 'var(--amber)' }}>₹{avg.toLocaleString('en-IN')}</span>
        </div>
        <div className="compare-stat">
          <span className="compare-stat-label">Best month</span>
          <span className="compare-stat-value" style={{ color: 'var(--green)' }}>{best.label} (₹{best.value.toLocaleString('en-IN')})</span>
        </div>
        <div className="compare-stat">
          <span className="compare-stat-label">Highest spend</span>
          <span className="compare-stat-value" style={{ color: 'var(--red)' }}>{worst.label} (₹{worst.value.toLocaleString('en-IN')})</span>
        </div>
      </div>
    </div>
  );
}
