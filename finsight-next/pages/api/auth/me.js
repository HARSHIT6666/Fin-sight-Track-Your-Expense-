// pages/api/auth/me.js
// GET /api/auth/me — returns logged-in user from session cookie

import { getUserById } from '../../../lib/db';
import { getSession }  from '../../../lib/requireAuth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = getSession(req);
  if (!session) {
    return res.status(401).json({ error: 'Not logged in' });
  }

  try {
    const user = await getUserById(session.uid);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    return res.status(200).json({ user });
  } catch (err) {
    console.error('me.js error:', err.message);
    return res.status(500).json({ error: 'Could not fetch user' });
  }
}