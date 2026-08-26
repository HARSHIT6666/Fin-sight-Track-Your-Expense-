// pages/api/transactions/index.js
// GET  /api/transactions  → fetch all transactions
// POST /api/transactions  → add new transaction

import { getTransactions, addTransaction } from '../../../lib/db';
import { requireAuth } from '../../../lib/requireAuth';

export default async function handler(req, res) {
  const session = requireAuth(req, res);
  if (!session) return;

  // ── GET ──────────────────────────────────────
  if (req.method === 'GET') {
    try {
      const rows = await getTransactions(session.uid);
      return res.status(200).json({ transactions: rows });
    } catch (err) {
      console.error('GET transactions error:', err.message);
      return res.status(500).json({ error: 'Could not fetch transactions' });
    }
  }

  // ── POST ─────────────────────────────────────
  if (req.method === 'POST') {
    const { title, amount, category, date } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: 'A valid amount greater than 0 is required' });
    }

    try {
      const newTx = await addTransaction({
        userId:   session.uid,
        title:    title.trim(),
        amount:   parseFloat(amount),
        category: category || 'Other',
        date:     date || new Date().toLocaleDateString('en-IN'),
      });
      return res.status(201).json({ transaction: newTx });
    } catch (err) {
      console.error('POST transaction error:', err.message);
      return res.status(500).json({ error: 'Could not save transaction' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}