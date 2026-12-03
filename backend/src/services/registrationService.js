// Registrations store — MongoDB when MONGODB_URI is set, JSON file otherwise.
// MongoDB (e.g. a free MongoDB Atlas cluster) is the real store: data
// survives on Vercel, where the filesystem is read-only except /tmp and
// /tmp does not survive between function instances.
// Without MONGODB_URI the store falls back to the JSON file, so local
// development still works with no setup:
//   locally  -> backend/data/registrations.json (gitignored)
//   Vercel   -> /tmp/register_course_data/registrations.json (TEMPORARY)
// The rest of the app only uses the functions exported below, so the
// storage backend can change without touching the API routes.
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { isMongoConfigured, getRegistrationsCollection, toPublic } = require('../config/mongodb');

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

// ---- JSON file store (fallback when MongoDB is not configured) ----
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

// ---- Shared validation for the REST API and any future caller ----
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

function duplicateError() {
  const err = new Error('This email is already registered for this masterclass.');
  err.status = 409;
  return err;
}

// Turn low-level MongoDB connection failures (SSL/TLS handshake, DNS,
// server selection, auth) into a clear message. The raw driver errors are
// OpenSSL/DNS text that means nothing to the person registering.
function mapMongoError(err) {
  if (err && err.status === 409) return err; // duplicate email — keep it
  const msg = String((err && err.message) || '');
  const code = String((err && err.code) || '');
  const isConnectionError =
    (err && typeof err.name === 'string' && err.name.startsWith('Mongo')) ||
    /ssl|tls|server selection|timed out|querySrv|srv|ENOTFOUND|ECONNREFUSED|ECONNRESET|EREFUSED|EAI_AGAIN|ETIMEDOUT|EHOSTUNREACH|EPIPE|auth/i.test(msg) ||
    /EREFUSED|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN/i.test(code);
  if (isConnectionError) {
    console.error('MongoDB connection error:', msg);
    const friendly = new Error(
      'Could not reach the database. Check that MONGODB_URI is correct in the backend .env (locally) or Vercel environment variables (live site), that the cluster is running, and that Network Access allows 0.0.0.0/0 — then restart / redeploy.'
    );
    friendly.status = 503;
    return friendly;
  }
  return err;
}

async function listRegistrations() {
  if (isMongoConfigured()) {
    try {
      const collection = await getRegistrationsCollection();
      const docs = await collection.find({}).sort({ createdAt: -1 }).toArray();
      return docs.map(toPublic);
    } catch (err) {
      throw mapMongoError(err);
    }
  }
  const all = await readAll();
  return [...all].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function createRegistration({ name, email, whatsapp, courseId, whatsappConsent }) {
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
  const now = new Date().toISOString();
  const registration = {
    id: crypto.randomUUID ? crypto.randomUUID() : `reg-${Date.now()}`,
    courseId: course.id,
    courseTitle: course.title,
    name: String(name).trim(),
    email: cleanEmail,
    whatsapp: `+91${cleanWhatsapp}`,
    // WhatsApp Business API needs the number without "+" (e.g. 917667761697).
    whatsappNumber: `91${cleanWhatsapp}`,
    amount: course.price,
    currency: course.currency,
    status: 'registered',
    paymentStatus: 'pending',
    paymentId: null,
    createdAt: now,
  };
  // Fields the WhatsApp notification system needs (kept alongside the
  // originals so existing code and the admin page keep working).
  registration.registrationId = registration.id;
  registration.razorpayOrderId = null;
  registration.razorpayPaymentId = null;
  // Explicit opt-in from the registration form checkbox. No consent
  // means no WhatsApp messages, ever.
  registration.whatsappConsent = whatsappConsent === true;
  // Per-template delivery record, e.g. { paymentPending: { status: 'sent',
  // messageId, sentAt } }. Updated by the WhatsApp service, never by hand.
  registration.whatsappMessageStatus = {};

  if (isMongoConfigured()) {
    try {
      const collection = await getRegistrationsCollection();
      // App-level check first, so a duplicate is rejected with the friendly
      // 409 even if the unique index has not been built yet; the index is
      // the backstop for the race where two requests arrive at once.
      const existing = await collection.findOne({ email: cleanEmail, courseId: course.id });
      if (existing) throw duplicateError();
      await collection.insertOne(registration);
      return registration;
    } catch (err) {
      // 11000 = unique index hit (same email + course already stored).
      if (err && err.code === 11000) throw duplicateError();
      throw mapMongoError(err);
    }
  }

  const all = await readAll();
  if (all.some((r) => r.email === cleanEmail && r.courseId === course.id)) {
    throw duplicateError();
  }
  all.push(registration);
  await writeAll(all);
  return registration;
}

// Mark a registration paid after Razorpay signature verification.
// Returns the updated registration, or null when the id is unknown.
async function updatePaymentStatus(id, paymentStatus, paymentId) {
  const fields = { paymentStatus, updatedAt: new Date().toISOString() };
  if (paymentId) {
    fields.paymentId = paymentId;
    fields.razorpayPaymentId = paymentId;
  }
  return updateRegistrationFields(id, fields);
}

// Find one registration by its id (either `id` or `registrationId`).
async function getRegistrationById(id) {
  if (!id) return null;
  if (isMongoConfigured()) {
    const collection = await getRegistrationsCollection();
    const doc = await collection.findOne({ $or: [{ id }, { registrationId: id }] });
    return doc ? toPublic(doc) : null;
  }
  const all = await readAll();
  return all.find((r) => r.id === id || r.registrationId === id) || null;
}

// Store the Razorpay order id on the registration when an order is
// created — the webhook later finds the registration through it.
async function setRazorpayOrderId(id, orderId) {
  return updateRegistrationFields(id, {
    razorpayOrderId: orderId,
    updatedAt: new Date().toISOString(),
  });
}

// Record one WhatsApp template's delivery outcome on the registration,
// e.g. updateWhatsappStatus(id, 'paymentConfirmed', { status: 'sent',
// messageId, sentAt }). Merges into whatsappMessageStatus, keeps the rest.
async function updateWhatsappStatus(id, key, entry) {
  const registration = await getRegistrationById(id);
  if (!registration) return null;
  const status = { ...(registration.whatsappMessageStatus || {}), [key]: entry };
  return updateRegistrationFields(id, {
    whatsappMessageStatus: status,
    updatedAt: new Date().toISOString(),
  });
}

// Find one registration by its Razorpay order id (used by the webhook).
async function getRegistrationByOrderId(orderId) {
  if (!orderId) return null;
  if (isMongoConfigured()) {
    const collection = await getRegistrationsCollection();
    const doc = await collection.findOne({ razorpayOrderId: orderId });
    return doc ? toPublic(doc) : null;
  }
  const all = await readAll();
  return all.find((r) => r.razorpayOrderId === orderId) || null;
}

// Find one registration by its Razorpay payment id (used by refunds).
async function getRegistrationByPaymentId(paymentId) {
  if (!paymentId) return null;
  if (isMongoConfigured()) {
    const collection = await getRegistrationsCollection();
    const doc = await collection.findOne({
      $or: [{ razorpayPaymentId: paymentId }, { paymentId }],
    });
    return doc ? toPublic(doc) : null;
  }
  const all = await readAll();
  return all.find((r) => r.razorpayPaymentId === paymentId || r.paymentId === paymentId) || null;
}

// Generic field update used by the helpers above.
async function updateRegistrationFields(id, fields) {
  if (isMongoConfigured()) {
    try {
      const collection = await getRegistrationsCollection();
      const result = await collection.findOneAndUpdate(
        { $or: [{ id }, { registrationId: id }] },
        { $set: fields },
        { returnDocument: 'after' }
      );
      return result ? toPublic(result) : null;
    } catch (err) {
      throw mapMongoError(err);
    }
  }
  const all = await readAll();
  const registration = all.find((r) => r.id === id || r.registrationId === id);
  if (!registration) return null;
  Object.assign(registration, fields);
  await writeAll(all);
  return registration;
}

// Counts for the admin dashboard: total + per payment status.
async function getPaymentStats() {
  const all = await listRegistrations();
  const stats = { total: all.length, pending: 0, paid: 0, failed: 0, refunded: 0 };
  for (const r of all) {
    if (stats[r.paymentStatus] !== undefined) stats[r.paymentStatus] += 1;
  }
  return stats;
}

module.exports = { COURSES, DEFAULT_COURSE_ID, validateRegistration, listRegistrations, createRegistration, updatePaymentStatus, getRegistrationById, getRegistrationByOrderId, getRegistrationByPaymentId, setRazorpayOrderId, updateWhatsappStatus, getPaymentStats };
