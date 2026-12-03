// WhatsApp message log — every template send is recorded here so the
// admin can see what went out, and so the same message is never sent
// twice (a webhook delivered twice, a double-click, a retry).
//
// Storage mirrors the registrations store: MongoDB collection
// `whatsapp_messages` when MONGODB_URI is set, otherwise the JSON file
// backend/data/whatsapp_messages.json (gitignored).
//
// Idempotency: one log row per (registrationId, template, eventKey).
// eventKey identifies the trigger — the Razorpay payment id for payment
// events, the order id for the pending message, '24h' / '1h' for
// reminders. A row with status 'sent' blocks any later send of the same
// message; 'failed' / 'skipped' rows can be claimed again for a retry.
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { isMongoConfigured, getCollection } = require('../config/mongodb');

const LOG_FILE =
  process.env.VERCEL === '1'
    ? path.join(os.tmpdir(), 'register_course_data', 'whatsapp_messages.json')
    : path.join(__dirname, '..', '..', 'data', 'whatsapp_messages.json');

let indexReady = false;

async function getLogCollection() {
  // Shared MongoDB client from the registrations config; only the
  // collection name differs. Ensures the idempotency index exists.
  return getCollection('whatsapp_messages', async (collection) => {
    if (!indexReady) {
      try {
        await collection.createIndex(
          { registrationId: 1, template: 1, eventKey: 1 },
          { unique: true }
        );
        indexReady = true;
      } catch (err) {
        console.warn('WhatsApp log: could not create unique index, will retry:', err.message);
      }
    }
  });
}

async function readAllLogs() {
  try {
    const raw = await fs.readFile(LOG_FILE, 'utf8');
    const data = JSON.parse(raw);
    return Array.isArray(data.messages) ? data.messages : [];
  } catch {
    return [];
  }
}

async function writeAllLogs(messages) {
  await fs.mkdir(path.dirname(LOG_FILE), { recursive: true });
  await fs.writeFile(LOG_FILE, JSON.stringify({ messages }, null, 2), 'utf8');
}

function newLog({ registrationId, template, eventKey, to }) {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `msg-${Date.now()}`,
    registrationId,
    template,
    eventKey,
    to,
    status: 'sending',
    messageId: null,
    error: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// Claim the right to send this message. Returns { claimed: true, log }
// on first claim, or { claimed: false, reason } when an identical
// message was already sent ('already-sent') or is being sent right now
// ('in-progress'). A previous 'failed' / 'skipped' row can be claimed
// again — that is the retry path.
async function claimMessage({ registrationId, template, eventKey, to }) {
  if (isMongoConfigured()) {
    const collection = await getLogCollection();
    const log = newLog({ registrationId, template, eventKey, to });
    try {
      await collection.insertOne(log);
      const { _id, ...rest } = log;
      return { claimed: true, log: rest };
    } catch (err) {
      if (!err || err.code !== 11000) throw err;
      const existing = await collection.findOne({ registrationId, template, eventKey });
      if (!existing) return { claimed: false, reason: 'already-sent' };
      if (existing.status === 'sent') return { claimed: false, reason: 'already-sent' };
      if (existing.status === 'sending') {
        const ageMs = Date.now() - new Date(existing.createdAt).getTime();
        if (ageMs < 10 * 60 * 1000) return { claimed: false, reason: 'in-progress' };
      }
      await collection.updateOne(
        { registrationId, template, eventKey },
        { $set: { status: 'sending', messageId: null, error: null, updatedAt: new Date().toISOString() } }
      );
      const { _id, ...rest } = existing;
      return { claimed: true, log: { ...rest, status: 'sending' } };
    }
  }
  const logs = await readAllLogs();
  const existing = logs.find(
    (l) => l.registrationId === registrationId && l.template === template && l.eventKey === eventKey
  );
  if (existing) {
    if (existing.status === 'sent') return { claimed: false, reason: 'already-sent' };
    if (existing.status === 'sending') {
      const ageMs = Date.now() - new Date(existing.createdAt).getTime();
      if (ageMs < 10 * 60 * 1000) return { claimed: false, reason: 'in-progress' };
    }
    existing.status = 'sending';
    existing.messageId = null;
    existing.error = null;
    existing.updatedAt = new Date().toISOString();
    await writeAllLogs(logs);
    return { claimed: true, log: existing };
  }
  const log = newLog({ registrationId, template, eventKey, to });
  logs.push(log);
  await writeAllLogs(logs);
  return { claimed: true, log };
}

// Record the outcome of a claimed send. Creates the row if it does
// not exist yet, so no outcome is ever lost (e.g. a failure before the
// claim, or a skipped send).
async function recordResult({ registrationId, template, eventKey, status, messageId, error, to }) {
  const patch = { status, updatedAt: new Date().toISOString() };
  if (messageId !== undefined) patch.messageId = messageId;
  if (error !== undefined) patch.error = error;
  if (isMongoConfigured()) {
    const collection = await getLogCollection();
    // $setOnInsert must not repeat any path $set covers (MongoDB
    // rejects the update otherwise), so strip those fields out.
    const { status: _s, messageId: _m, error: _e, updatedAt: _u, ...insertDoc } = newLog({
      registrationId,
      template,
      eventKey,
      to: to || '',
    });
    await collection.updateOne(
      { registrationId, template, eventKey },
      { $set: patch, $setOnInsert: insertDoc },
      { upsert: true }
    );
    return;
  }
  const logs = await readAllLogs();
  const existing = logs.find(
    (l) => l.registrationId === registrationId && l.template === template && l.eventKey === eventKey
  );
  if (existing) {
    Object.assign(existing, patch);
  } else {
    logs.push({ ...newLog({ registrationId, template, eventKey, to: to || '' }), ...patch });
  }
  await writeAllLogs(logs);
}

// Totals for the admin dashboard.
async function countByStatus() {
  if (isMongoConfigured()) {
    const collection = await getLogCollection();
    const rows = await collection.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]).toArray();
    const counts = { sent: 0, failed: 0 };
    for (const row of rows) {
      if (counts[row._id] !== undefined) counts[row._id] = row.count;
    }
    return counts;
  }
  const logs = await readAllLogs();
  return {
    sent: logs.filter((l) => l.status === 'sent').length,
    failed: logs.filter((l) => l.status === 'failed').length,
  };
}

module.exports = { claimMessage, recordResult, countByStatus };
