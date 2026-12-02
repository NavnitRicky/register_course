// Vercel serverless entry — serves the same Express app as the local
// backend (api/index.js is auto-detected by Vercel as a function).
// The frontend calls it same-origin at /api/*, so no CORS setup needed.
const app = require('../backend/src/app');

module.exports = app;
