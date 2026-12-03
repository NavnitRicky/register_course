const { listRegistrations, createRegistration, getPaymentStats } = require('../services/registrationService');
const { countByStatus } = require('../services/whatsappLogService');
const whatsappService = require('../services/whatsappService');

// POST /api/register — the form on the registration page calls this.
// Body: { name, email, whatsapp, whatsappConsent }. Returns the saved
// registration.
async function register(req, res, next) {
  try {
    const registration = await createRegistration(req.body || {});
    // Template 1 — payment pending. Awaited, but never fatal: if
    // WhatsApp is not configured or the send fails, the registration
    // still succeeds and the outcome is logged.
    await whatsappService.sendPaymentPending(registration).catch(() => {});
    res.status(201).json({ success: true, registration });
  } catch (err) {
    next(err);
  }
}

// GET /api/registrations — list all registrations, newest first,
// plus dashboard stats (payment counts + WhatsApp sent/failed).
// Used by the /admin page to verify the REST connection works.
async function list(req, res, next) {
  try {
    const [registrations, paymentStats, whatsappStats] = await Promise.all([
      listRegistrations(),
      getPaymentStats(),
      countByStatus().catch(() => ({ sent: 0, failed: 0 })),
    ]);
    res.json({
      success: true,
      count: registrations.length,
      registrations,
      stats: { ...paymentStats, whatsappSent: whatsappStats.sent, whatsappFailed: whatsappStats.failed },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, list };
