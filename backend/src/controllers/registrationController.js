const { listRegistrations, createRegistration } = require('../services/registrationService');

// POST /api/register — the form on the registration page calls this.
// Body: { name, email, whatsapp }. Returns the saved registration.
async function register(req, res, next) {
  try {
    const registration = await createRegistration(req.body || {});
    res.status(201).json({ success: true, registration });
  } catch (err) {
    next(err);
  }
}

// GET /api/registrations — list all registrations, newest first.
// Used by the /admin page to verify the REST connection works.
async function list(req, res, next) {
  try {
    const registrations = await listRegistrations();
    res.json({ success: true, count: registrations.length, registrations });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, list };
