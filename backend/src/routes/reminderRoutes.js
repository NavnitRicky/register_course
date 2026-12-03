const express = require('express');
const reminderController = require('../controllers/reminderController');

const router = express.Router();

// Both methods: cron services vary (cron-job.org can POST, Vercel Cron
// only does GET). The x-cron-secret header is required either way.
router.post('/reminders/run', reminderController.runReminderJob);
router.get('/reminders/run', reminderController.runReminderJob);

module.exports = router;
