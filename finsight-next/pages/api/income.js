// pages/api/income.js
// GET  /api/income?month=2026-04  → get income for that month
// POST /api/income                → set income

import { getIncome, setIncome } from '../../lib/db';
import { requireAuth } from '../../lib/requireAuth';

export default async function handler(req, res) {
  const session = requireAuth(req, res);
  if (!session) return;

  const currentMonth = new Date().toISOString().slice(0, 7); // "2026-04"

  // ── GET ──────────────────────────────────────
  if (req.method === 'GET') {
    const month = req.query.month || currentMonth;
    try {
      const row = await getIncome(session.uid, month);
      return res.status(200).json({ income: row?.amount ?? 0, month });
    } catch (err) {
      console.error('GET income error:', err.message);
      return res.status(500).json({ error: 'Could not fetch income' });
    }
  }

  // ── POST ─────────────────────────────────────
  if (req.method === 'POST') {
    const { amount, month } = req.body;

    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: 'A valid income amount is required' });
    }

    try {
      const row = await setIncome({
        userId: session.uid,
        amount: parseFloat(amount),
        month:  month || currentMonth,
      });
      return res.status(200).json({ income: row });
    } catch (err) {
      console.error('POST income error:', err.message);
      return res.status(500).json({ error: 'Could not save income' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}