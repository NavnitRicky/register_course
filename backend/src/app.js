// Course registration REST API — the Express app, without listening.
// server.js (local dev) listens on it; api/index.js (Vercel) exports it
// as a serverless function. Keep listen() out of here so requiring this
// file never starts a server by itself.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
const registrationRoutes = require('./routes/registrationRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const reminderRoutes = require('./routes/reminderRoutes');
const webhookController = require('./controllers/webhookController');
const { COURSES } = require('./services/registrationService');

const app = express();

app.use(cors());

// Razorpay webhook — mounted BEFORE express.json() because the webhook
// signature is computed over the RAW request body. express.raw() keeps
// the body as a Buffer for verification (see webhookController).
app.post(
  '/api/payment/webhook',
  express.raw({ type: 'application/json' }),
  webhookController.handleWebhook
);

app.use(express.json());

app.get('/', (req, res) => res.send('register_course backend is running!'));
app.get('/api/health', (req, res) =>
  res.json({ status: 'OK', message: 'Backend server is running', timestamp: new Date().toISOString() })
);
app.get('/api/courses', (req, res) => res.json({ success: true, courses: Object.values(COURSES) }));
app.get('/api/course/:id', (req, res) => {
  const course = COURSES[req.params.id];
  if (!course) return res.status(404).json({ success: false, message: 'Course not found.' });
  res.json({ success: true, course });
});

app.use('/api', registrationRoutes);
app.use('/api', paymentRoutes);
app.use('/api', reminderRoutes);

// Error handler — validation errors (400 / 409) come back as JSON
// with a readable message; anything else is a 500.
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({ success: false, message: err.message || 'Something went wrong.' });
});

module.exports = app;
