// ─────────────────────────────────────────────
//  components/ocr/OcrUploadSection.jsx
//
//  Uploads image to POST /api/ocr
//  Backend runs Tesseract.js first, then
//  falls back to Claude Vision if needed.
//  This component just handles the UI.
// ─────────────────────────────────────────────
import React, { useState, useRef, useCallback } from 'react';

const SOURCE_LABELS = {
  tesseract:         '🔍 Tesseract OCR',
  tesseract_partial: '🔍 Tesseract (partial)',
  claude:            '🤖 Claude Vision',
};

export default function OcrUploadSection({ onImport }) {
  const [dragging, setDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [items, setItems]       = useState([]);
  const [error, setError]       = useState('');
  const [done, setDone]         = useState(false);
  const [fileName, setFileName] = useState('');
  const [ocrSource, setOcrSource] = useState('');
  const inputRef = useRef(null);

  const processFile = useCallback(async (file) => {
    if (!file) return;
    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Please upload a PNG, JPG, or WebP image.');
      return;
    }

    setError('');
    setItems([]);
    setDone(false);
    setFileName(file.name);
    setScanning(true);

    try {
      const formData = new FormData();
      formData.append('receipt', file);

      const res  = await fetch('/api/ocr', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'OCR failed. Please try a clearer image.');
      } else {
        setItems(data.items || []);
        setOcrSource(data.source || 'tesseract');
      }
    } catch (err) {
      setError('Could not connect to server. Make sure the app is running.');
    } finally {
      setScanning(false);
    }
  }, []);

  // Drag-and-drop handlers
  const onDragOver  = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = ()  => setDragging(false);
  const onDrop      = (e) => { e.preventDefault(); setDragging(false); processFile(e.dataTransfer.files[0]); };
  const onFileChange = (e) => processFile(e.target.files[0]);

  const handleImport = () => {
    const txItems = items.map((item) => ({
      title:    item.title,
      amount:   Number(item.amount),
      category: item.category,
    }));
    onImport(txItems);
    setDone(true);
    setItems([]);
  };

  const reset = () => {
    setItems([]); setError(''); setDone(false);
    setFileName(''); setOcrSource('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const total = items.reduce((s, i) => s + Number(i.amount), 0);

  // ── Success state ─────────────────────────────
  if (done) return (
    <div className="panel ocr-panel">
      <p className="panel-title">Receipt Scanner</p>
      <div className="ocr-success">
        <div className="ocr-success-icon">✅</div>
        <p className="ocr-success-title">Receipt imported!</p>
        <p className="ocr-success-sub">All items added to your transactions.</p>
        <button className="btn-set" onClick={reset} style={{ marginTop: '1rem' }}>
          Scan another
        </button>
      </div>
    </div>
  );

  return (
    <div className="panel ocr-panel">
      <p className="panel-title">Receipt Scanner (OCR)</p>

      {/* Drop zone */}
      {!scanning && items.length === 0 && (
        <div
          className={`ocr-dropzone${dragging ? ' ocr-dropzone--drag' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        >
          <div className="ocr-drop-icon">📸</div>
          <p className="ocr-drop-title">Drop receipt here or click to upload</p>
          <p className="ocr-drop-sub">
            PNG, JPG, WebP · Scanned by Tesseract OCR on your server<br />
            <span style={{ color: 'var(--accent)', fontSize: '12px' }}>
              Claude Vision used automatically if Tesseract confidence is low
            </span>
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={onFileChange}
            style={{ display: 'none' }}
          />
        </div>
      )}

      {/* Scanning spinner */}
      {scanning && (
        <div className="ocr-scanning">
          <div className="loading-dots"><span /><span /><span /></div>
          <p>Scanning <strong>{fileName}</strong> on server…</p>
          <p style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '0.5rem' }}>
            Running Tesseract OCR (no API needed)
          </p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="ocr-error">
          ⚠️ {error}
          <button className="btn-ghost" onClick={reset} style={{ marginLeft: '0.75rem', fontSize: '12px' }}>
            Try again
          </button>
        </div>
      )}

      {/* Results */}
      {items.length > 0 && (
        <div className="ocr-results">
          <p className="ocr-results-title">
            Found <em>{items.length}</em> item{items.length > 1 ? 's' : ''} in <em>{fileName}</em>
            {ocrSource && (
              <span style={{ marginLeft: '0.5rem', fontSize: '11px', color: 'var(--accent)', fontWeight: 600 }}>
                · {SOURCE_LABELS[ocrSource] || ocrSource}
              </span>
            )}
          </p>

          <div className="ocr-items-list">
            {items.map((item, i) => (
              <div className="ocr-item-row" key={i}>
                <span className="ocr-item-name">{item.title}</span>
                <span className="ocr-item-cat">{item.category}</span>
                <span className="ocr-item-amount">₹{Number(item.amount).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>

          <div className="ocr-total-row">
            <span>Total</span>
            <span>₹{total.toLocaleString('en-IN')}</span>
          </div>

          <button className="btn-import" onClick={handleImport}>
            ↓ Import All to Transactions
          </button>
          <button className="btn-ghost" onClick={reset} style={{ marginLeft: '0.75rem' }}>
            Discard
          </button>
        </div>
      )}
    </div>
  );
}
