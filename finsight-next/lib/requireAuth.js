// ═══════════════════════════════════════════════════════════
//  lib/requireAuth.js  —  Session Helper
//
//  Every API route that needs a logged-in user calls this.
//  It reads the session cookie and returns the user info.
//  If no valid session exists, it sends a 401 error.
// ═══════════════════════════════════════════════════════════

// Reads the session cookie and returns user info (or null)
export function getSession(req) {
  const cookie = req.cookies?.finsight_session;
  if (!cookie) return null;
  try {
    // Cookie is base64-encoded JSON: { uid, name, email }
    const decoded = Buffer.from(cookie, 'base64').toString('utf8');
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

// Use this in every protected API route
// Returns the session object, OR sends 401 and returns null
export function requireAuth(req, res) {
  const session = getSession(req);
  if (!session) {
    res.status(401).json({ error: 'Not logged in. Please sign in first.' });
    return null;
  }
  return session;
}
