// One-time migration: copy registrations from the JSON file store into
// MongoDB. Run once, after MONGODB_URI is set, when you switch a backend
// that already has JSON registrations (e.g. your Mac's
// backend/data/registrations.json) to MongoDB.
//
//   MONGODB_URI='mongodb+srv://...' node scripts/migrate-json-to-mongo.js
//
// It inserts only registrations whose (email, courseId) is not already in
// MongoDB, so running it twice is safe. It never deletes the JSON file.
const fs = require('fs/promises');
const path = require('path');
const { isMongoConfigured, getRegistrationsCollection } = require('../src/config/mongodb');

async function main() {
  if (!isMongoConfigured()) {
    console.error('MONGODB_URI is not set. Set it first, e.g.:');
    console.error("  MONGODB_URI='mongodb+srv://...' node scripts/migrate-json-to-mongo.js");
    process.exit(1);
  }
  const dataFile = path.join(__dirname, '..', 'data', 'registrations.json');
  let registrations = [];
  try {
    const raw = await fs.readFile(dataFile, 'utf8');
    const data = JSON.parse(raw);
    registrations = Array.isArray(data.registrations) ? data.registrations : [];
  } catch {
    console.log('No JSON file found at', dataFile, '— nothing to migrate.');
    process.exit(0);
  }
  if (registrations.length === 0) {
    console.log('JSON file has 0 registrations — nothing to migrate.');
    process.exit(0);
  }
  const collection = await getRegistrationsCollection();
  let inserted = 0;
  let skipped = 0;
  for (const registration of registrations) {
    try {
      await collection.insertOne(registration);
      inserted += 1;
    } catch (err) {
      if (err && err.code === 11000) skipped += 1;
      else throw err;
    }
  }
  console.log(`Done: ${inserted} migrated, ${skipped} already in MongoDB, ${registrations.length} total in JSON file.`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
