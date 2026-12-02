// Registrations store — plain JSON file, no database needed.
// File lives at backend/data/registrations.json and is gitignored, so
// real registrations stay on the machine running the backend and are
// never pushed to GitHub.
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const DATA_FILE = path.join(__dirname, '..', '..', 'data', 'registrations.json');

const COURSE = {
  id: 'ai-horror-content-masterclass',
  title: 'The Complete AI Horror Content Masterclass',
  price: 21,
  currency: 'INR',
};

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

async function createRegistration({ name, email, whatsapp }) {
  const errors = validateRegistration({ name, email, whatsapp });
  if (errors.length) {
    const err = new Error(errors.join(' '));
    err.status = 400;
    throw err;
  }
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanWhatsapp = normalizeWhatsapp(whatsapp);
  const all = await readAll();
  if (all.some((r) => r.email === cleanEmail)) {
    const err = new Error('This email is already registered for the masterclass.');
    err.status = 409;
    throw err;
  }
  const now = new Date().toISOString();
  const registration = {
    id: crypto.randomUUID ? crypto.randomUUID() : `reg-${Date.now()}`,
    courseId: COURSE.id,
    courseTitle: COURSE.title,
    name: String(name).trim(),
    email: cleanEmail,
    whatsapp: `+91${cleanWhatsapp}`,
    amount: COURSE.price,
    currency: COURSE.currency,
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

module.exports = { COURSE, validateRegistration, listRegistrations, createRegistration, updatePaymentStatus };
