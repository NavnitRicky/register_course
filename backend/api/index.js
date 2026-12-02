// Vercel serverless entry for the backend service (root: backend).
// Exports the Express app — no listen() here, Vercel serves it.
const app = require('../src/app');

module.exports = app;
