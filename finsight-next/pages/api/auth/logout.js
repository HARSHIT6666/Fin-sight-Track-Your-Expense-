// pages/api/auth/logout.js
// POST /api/auth/logout — clears session cookie

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  res.setHeader('Set-Cookie', 'finsight_session=; Path=/; HttpOnly; Max-Age=0');
  return res.status(200).json({ ok: true });
}