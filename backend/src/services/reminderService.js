// Masterclass reminders — Template 4, sent automatically before the
// class to users who paid AND consented to WhatsApp messages.
//
// Schedule: run this every 15 minutes from an external scheduler
// (e.g. cron-job.org, free) calling POST /api/reminders/run with the
// x-cron-secret header, or with `node backend/scripts/send-reminders.js`.
// Each reminder is sent once per registration: the 24-hour reminder
// when the class is 1–24 hours away, the 1-hour reminder when it is
// under 1 hour away. Delivery is tracked on the registration, so a
// re-run never sends a duplicate.
//
// Nothing is sent until MASTERCLASS_DATE is set in the backend .env.
const registrationService = require('./registrationService');
const whatsappService = require('./whatsappService');

const HOUR = 60 * 60 * 1000;

// Parse MASTERCLASS_DATE (YYYY-MM-DD) + MASTERCLASS_TIME ("03:00 PM",
// "3 PM" or "15:00") into a Date in Asia/Kolkata time. Returns null
// when the date is missing or unparsable.
function parseMasterclassStart() {
  const date = (process.env.MASTERCLASS_DATE || '').trim();
  const time = (process.env.MASTERCLASS_TIME || '').trim();
  if (!date) return null;
  let hours = 15;
  let minutes = 0;
  if (time) {
    const m = time.match(/(\d{1,2})(?::(\d{2}))?\s*([AaPp][Mm])?/);
    if (m) {
      hours = parseInt(m[1], 10);
      minutes = parseInt(m[2] || '0', 10);
      if (m[3] && m[3].toLowerCase() === 'pm' && hours < 12) hours += 12;
      if (m[3] && m[3].toLowerCase() === 'am' && hours === 12) hours = 0;
    }
  }
  const start = new Date(`${date}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00+05:30`);
  return Number.isNaN(start.getTime()) ? null : start;
}

async function runReminders(now = new Date()) {
  const start = parseMasterclassStart();
  if (!start) {
    return { ran: false, reason: 'masterclass-not-scheduled', message: 'MASTERCLASS_DATE is not set.' };
  }
  const msUntil = start.getTime() - now.getTime();
  // The class already started (more than 30 min ago) — nothing to do.
  if (msUntil < -30 * 60 * 1000) {
    return { ran: false, reason: 'masterclass-passed', message: 'The masterclass has already started.' };
  }
  const due24h = msUntil <= 24 * HOUR && msUntil > 1 * HOUR;
  const due1h = msUntil <= 1 * HOUR && msUntil >= 0;
  if (!due24h && !due1h) {
    return { ran: true, sent24h: 0, sent1h: 0, skipped: 0, message: 'No reminder is due yet.' };
  }

  const all = await registrationService.listRegistrations();
  const eligible = all.filter((r) => r.paymentStatus === 'paid' && r.whatsappConsent === true);
  let sent24h = 0;
  let sent1h = 0;
  let skipped = 0;
  for (const registration of eligible) {
    const status = registration.whatsappMessageStatus || {};
    if (due24h && status.reminder24h?.status !== 'sent') {
      const result = await whatsappService.sendReminder(registration, '24h');
      if (result.sent) sent24h += 1;
      else skipped += 1;
    }
    if (due1h && status.reminder1h?.status !== 'sent') {
      const result = await whatsappService.sendReminder(registration, '1h');
      if (result.sent) sent1h += 1;
      else skipped += 1;
    }
  }
  return { ran: true, sent24h, sent1h, skipped, eligible: eligible.length };
}

module.exports = { parseMasterclassStart, runReminders };
