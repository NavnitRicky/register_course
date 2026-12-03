const { MongoClient } = require('mongodb');

// MongoDB connection for registrations. The URI comes from MONGODB_URI
// (MongoDB Atlas connection string, e.g.
// mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/register_course).
// The URI holds a password, so it lives only in .env / Vercel env vars —
// never in code, git or chat. When MONGODB_URI is not set, the app uses
// the JSON file store instead (see registrationService.js).
const MONGODB_URI = process.env.MONGODB_URI || '';
const DB_NAME = process.env.MONGODB_DB || 'register_course';

let clientPromise = null;
let indexReady = false;

function isMongoConfigured() {
  return Boolean(MONGODB_URI);
}

function getClient() {
  if (!clientPromise) {
    const client = new MongoClient(MONGODB_URI, {
      // Fail fast (5s) instead of hanging the request for 30s when the
      // cluster is unreachable or the URI is wrong.
      serverSelectionTimeoutMS: 5000,
    });
    clientPromise = client.connect().catch((err) => {
      // Let the next call retry instead of caching a dead client.
      clientPromise = null;
      throw err;
    });
  }
  return clientPromise;
}

// The registrations collection. Creates the unique index that enforces
// "one registration per email per course" at the database level.
// If index creation fails (e.g. the cluster is still starting), it is
// retried on the next call instead of silently leaving the collection
// without the index — a swallowed failure here once let duplicate
// registrations through in testing.
async function getRegistrationsCollection() {
  return getCollection('registrations', async (collection) => {
    if (!indexReady) {
      try {
        await collection.createIndex({ email: 1, courseId: 1 }, { unique: true });
        indexReady = true;
      } catch (err) {
        console.warn('MongoDB: could not create registrations unique index, will retry on next call:', err.message);
      }
    }
  });
}

// Shared collection accessor for other stores (e.g. the WhatsApp log).
// ensureIndex, when given, runs once per process before first use.
async function getCollection(name, ensureIndex) {
  const client = await getClient();
  const collection = client.db(DB_NAME).collection(name);
  if (ensureIndex) await ensureIndex(collection);
  return collection;
}

// Strip Mongo's internal _id so API responses keep the exact shape the
// JSON store used to return.
function toPublic(doc) {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return rest;
}

module.exports = { isMongoConfigured, getRegistrationsCollection, getCollection, toPublic };
