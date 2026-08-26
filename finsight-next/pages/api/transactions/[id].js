// pages/api/transactions/[id].js
// DELETE /api/transactions/42  → deletes transaction with id 42

import { deleteTransaction } from '../../../lib/db';
import { requireAuth } from '../../../lib/requireAuth';

export default async function handler(req, res) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = requireAuth(req, res);
  if (!session) return;

  const id = Number(req.query.id);
  if (!id || isNaN(id)) {
    return res.status(400).json({ error: 'Invalid transaction id' });
  }

  try {
    const result = await deleteTransaction(id, session.uid);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    return res.status(200).json({ ok: true, deletedId: id });
  } catch (err) {
    console.error('DELETE transaction error:', err.message);
    return res.status(500).json({ error: 'Could not delete transaction' });
  }
}