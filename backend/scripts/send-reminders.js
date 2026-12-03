// Run due masterclass reminders from the command line or a local cron.
//   node backend/scripts/send-reminders.js
// Reads backend/.env (MONGODB_URI, MASTERCLASS_DATE, MASTERCLASS_TIME,
// WhatsApp credentials). Prints what was sent and exits.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { runReminders } = require('../src/services/reminderService');

runReminders()
  .then((result) => {
    console.log(JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch((err) => {
    console.error('Reminder run failed:', err.message);
    process.exit(1);
  });
