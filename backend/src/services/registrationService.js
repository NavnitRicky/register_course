// Registrations store — plain JSON file, no database needed.
// Locally the file lives at backend/data/registrations.json and is
// gitignored, so real registrations stay on the machine running the
// backend and are never pushed to GitHub.
// On Vercel the filesystem is read-only except /tmp, and /tmp does not
// survive between function instances — so registrations saved on the
// deployed site are TEMPORARY and can disappear. Before sharing the
// live link widely, move this store to a database (e.g. Supabase).
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const DATA_FILE =
  process.env.VERCEL === '1'
    ? path.join(os.tmpdir(), 'register_course_data', 'registrations.json')
    : path.join(__dirname, '..', '..', 'data', 'registrations.json');

const COURSES = {
  'ai-website-development-masterclass': {
    id: 'ai-website-development-masterclass',
    title: 'AI Website Development Masterclass',
    price: 29,
    currency: 'INR',
  },
};
const DEFAULT_COURSE_ID = 'ai-website-development-masterclass';

async function readAll() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const data = JSON.parse(raw);
    return Array.isArray(data.registrations) ? data.registrations : [];
  } catch {
    return [];
  }
}

async function writeAll(registrations) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify({ registrations }, null, 2), 'utf8');
}

// Shared validation for the REST API and any future caller.
// Returns an array of error messages (empty = valid).
function validateRegistration({ name, email, whatsapp }) {
  const errors = [];
  if (!name || !String(name).trim() || String(name).trim().length < 2) {
    errors.push('Name is required.');
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    errors.push('A valid email address is required.');
  }
  const digits = String(whatsapp || '').replace(/\D/g, '').replace(/^(91|0)/, '');
  if (!/^[6-9]\d{9}$/.test(digits)) {
    errors.push('A valid 10-digit WhatsApp number is required.');
  }
  return errors;
}

function normalizeWhatsapp(whatsapp) {
  return String(whatsapp).replace(/\D/g, '').replace(/^(91|0)/, '');
}

async function listRegistrations() {
  const all = await readAll();
  return [...all].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function createRegistration({ name, email, whatsapp, courseId }) {
  const errors = validateRegistration({ name, email, whatsapp });
  const course = COURSES[courseId] || COURSES[DEFAULT_COURSE_ID];
  if (courseId && !COURSES[courseId]) {
    errors.push('Unknown course.');
  }
  if (errors.length) {
    const err = new Error(errors.join(' '));
    err.status = 400;
    throw err;
  }
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanWhatsapp = normalizeWhatsapp(whatsapp);
  const all = await readAll();
  if (all.some((r) => r.email === cleanEmail && r.courseId === course.id)) {
    const err = new Error('This email is already registered for this masterclass.');
    err.status = 409;
    throw err;
  }
  const now = new Date().toISOString();
  const registration = {
    id: crypto.randomUUID ? crypto.randomUUID() : `reg-${Date.now()}`,
    courseId: course.id,
    courseTitle: course.title,
    name: String(name).trim(),
    email: cleanEmail,
    whatsapp: `+91${cleanWhatsapp}`,
    amount: course.price,
    currency: course.currency,
    status: 'registered',
    paymentStatus: 'pending',
    paymentId: null,
    createdAt: now,
  };
  all.push(registration);
  await writeAll(all);
  return registration;
}

// Mark a registration paid after Razorpay signature verification.
// Returns the updated registration, or null when the id is unknown.
async function updatePaymentStatus(id, paymentStatus, paymentId) {
  const all = await readAll();
  const registration = all.find((r) => r.id === id);
  if (!registration) return null;
  registration.paymentStatus = paymentStatus;
  registration.paymentId = paymentId || registration.paymentId || null;
  registration.updatedAt = new Date().toISOString();
  await writeAll(all);
  return registration;
}

module.exports = { COURSES, DEFAULT_COURSE_ID, validateRegistration, listRegistrations, createRegistration, updatePaymentStatus };
