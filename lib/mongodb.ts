import { MongoClient, MongoClientOptions, Db } from 'mongodb';

const options: MongoClientOptions = {
  maxPoolSize: 5,
  minPoolSize: 0,
  maxIdleTimeMS: 5000,
  serverSelectionTimeoutMS: 5000,
};

let client: MongoClient | null = null;
let db: Db | null = null;

async function ensureIndexes(database: Db): Promise<void> {
  try {
    await Promise.all([
      database.collection("users").createIndex({ email: 1 }, { unique: true }),
      database
        .collection("mod_logs")
        .createIndex({ actorId: 1, createdAt: -1 }),
      database.collection("mod_logs").createIndex({ createdAt: -1 }),
      database.collection("municipal_events").createIndex({ blacklist: 1 }),
      database.collection("municipal_events").createIndex({ verified: 1 }),
      database.collection("municipal_events").createIndex({ originalUrl: 1 }),
    ]);
  } catch (err) {
    console.warn("Index setup failed:", err);
  }
}

export async function connectToDatabase(): Promise<Db> {
  if (db) return db;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set in environment variables.');
  }

  client = new MongoClient(uri, options);
  await client.connect();
  db = client.db('events_db');
  await ensureIndexes(db);
  return db;
}

export async function closeConnection(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}
