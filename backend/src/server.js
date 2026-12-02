// Course registration REST API.
// Serves the register_course frontend: POST /api/register saves a
// registration, GET /api/registrations lists them.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
const registrationRoutes = require('./routes/registrationRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const { COURSES } = require('./services/registrationService');

const app = express();
const PORT = process.env.PORT || 5002;

app.use(cors());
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

// Error handler — validation errors (400 / 409) come back as JSON
// with a readable message; anything else is a 500.
app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({ success: false, message: err.message || 'Something went wrong.' });
});

app.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
