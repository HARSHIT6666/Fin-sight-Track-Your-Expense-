// pages/api/auth/login.js
// POST /api/auth/login
// Body: { name, email }

import crypto from 'crypto';
import { upsertUser } from '../../../lib/db';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, email } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'name and email are required' });
  }

  // Generate stable user ID from email
  const uid = crypto
    .createHash('sha256')
    .update(email.toLowerCase().trim())
    .digest('hex')
    .slice(0, 16);

  try {
    const user = await upsertUser({ id: uid, name, email });

    // Encode session as base64 cookie
    const cookieValue = Buffer
      .from(JSON.stringify({ uid, name, email }))
      .toString('base64');

    res.setHeader(
      'Set-Cookie',
      `finsight_session=${cookieValue}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`
    );

    return res.status(200).json({ user });

  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).json({ error: 'Login failed: ' + err.message });
  }
}