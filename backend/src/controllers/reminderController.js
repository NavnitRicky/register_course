const { runReminders } = require('../services/reminderService');

// POST or GET /api/reminders/run — runs the due masterclass reminders.
// Protected by the CRON_SECRET env var: the caller must send it as the
// x-cron-secret header. Call it every 15 minutes from an external
// scheduler (e.g. cron-job.org). Without CRON_SECRET set, this endpoint
// stays disabled.
async function runReminderJob(req, res) {
  const secret = process.env.CRON_SECRET || '';
  if (!secret) {
    return res.status(503).json({
      success: false,
      message: 'Reminders are not configured. Set CRON_SECRET in backend/.env.',
    });
  }
  if (req.headers['x-cron-secret'] !== secret) {
    return res.status(401).json({ success: false, message: 'Invalid cron secret.' });
  }
  try {
    const result = await runReminders();
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Reminder run failed:', err.message);
    res.status(500).json({ success: false, message: 'Reminder run failed.' });
  }
}

module.exports = { runReminderJob };
