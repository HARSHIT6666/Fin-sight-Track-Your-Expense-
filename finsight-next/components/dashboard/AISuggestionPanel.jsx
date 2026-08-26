// ─────────────────────────────────────────────
//  components/dashboard/AISuggestionPanel.jsx
//
//  Calls POST /api/suggestions
//  The backend tries Claude first, falls back to
//  the local ML engine automatically.
//  This component just renders whatever comes back.
// ─────────────────────────────────────────────
import React, { useState, useCallback } from 'react';

// Source badge labels
const SOURCE_LABELS = {
  claude:   { label: 'Claude AI',     color: '#7c6af7' },
  ml:       { label: 'Smart ML',      color: '#4ecdc4' },
  fallback: { label: 'Basic Tips',    color: '#f7b731' },
};

export default function AISuggestionPanel({
  income, totalExpenses, savings, categoryBreakdown, transactions,
}) {
  const [tips, setTips]       = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [fetched, setFetched] = useState(false);
  const [source, setSource]   = useState('');

  const fetchSuggestions = useCallback(async () => {
    if (!income) { setError('Please set your monthly income first.'); return; }
    setLoading(true);
    setError('');
    try {
      const res  = await fetch('/api/suggestions', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          income,
          totalExpenses,
          savings,
          categoryBreakdown,
          transactions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setTips(data.suggestions || []);
      setSource(data.source || 'ml');
      setFetched(true);
    } catch (err) {
      setError('Could not load suggestions. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [income, totalExpenses, savings, categoryBreakdown, transactions]);

  const srcInfo = SOURCE_LABELS[source] || SOURCE_LABELS.ml;

  return (
    <div className="ai-panel">
      <div className="ai-header">
        <p className="panel-title" style={{ margin: 0 }}>AI Suggestions</p>
        <div className="ai-header-right">
          {/* Source badge — shows which engine responded */}
          <div className="ai-badge" style={{ borderColor: `${srcInfo.color}55` }}>
            <span className="ai-dot" style={{ background: srcInfo.color }} />
            {fetched ? srcInfo.label : 'Powered by Claude + ML'}
          </div>
          <button
            className="btn-refresh"
            onClick={fetchSuggestions}
            disabled={loading}
          >
            {loading ? '…' : fetched ? '↻ Refresh' : 'Get Suggestions'}
          </button>
        </div>
      </div>

      <div className="ai-body">
        {loading && (
          <div className="ai-loading">
            <span className="loading-dots"><span /><span /><span /></span>
            Analysing your finances…
          </div>
        )}

        {!loading && error && (
          <div className="ai-tip ai-tip--error">
            <span className="ai-tip-icon">⚠️</span>
            <span className="ai-tip-text">{error}</span>
          </div>
        )}

        {!loading && !error && !fetched && (
          <p className="ai-empty">
            Add transactions then click <strong>Get Suggestions</strong> for personalised advice.
            Uses Claude AI when available, smart ML engine as fallback.
          </p>
        )}

        {!loading && !error && tips.map((t, i) => (
          <div className="ai-tip" key={i}>
            <span className="ai-tip-icon">{t.icon}</span>
            <span
              className="ai-tip-text"
              dangerouslySetInnerHTML={{ __html: t.tip }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
