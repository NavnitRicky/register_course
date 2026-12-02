const crypto = require('crypto');

// Protects GET /api/registrations: the caller must send the admin
// password in the x-admin-password header. The password itself lives only
// in the ADMIN_PASSWORD environment variable — never in code, git or chat.
function requireAdmin(req, res, next) {
  const configured = process.env.ADMIN_PASSWORD;
  if (!configured) {
    return res.status(503).json({
      success: false,
      message:
        'Admin password is not configured on the server. Set ADMIN_PASSWORD in the backend .env (locally) or in the Vercel environment variables (live site), then restart / redeploy.',
    });
  }
  const supplied = req.headers['x-admin-password'] || '';
  const a = Buffer.from(String(supplied));
  const b = Buffer.from(String(configured));
  const matches = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!matches) {
    return res.status(401).json({ success: false, message: 'Wrong admin password.' });
  }
  next();
}

module.exports = requireAdmin;
