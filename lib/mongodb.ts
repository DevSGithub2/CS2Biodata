import { MongoClient } from "mongodb";
import { requireEnv } from "@/lib/env";

// One shared MongoDB connection for the whole app.
// It is created on the first call (not at import time) so `next build` works without
// MONGODB_URI, and a missing URI gives a clear error when a request needs the database.

declare global {
  // In development, Next.js hot-reloads modules; keeping the promise on `global`
  // stops every reload from opening a new connection.
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

let clientPromise: Promise<MongoClient> | undefined;

function connect(): Promise<MongoClient> {
  return new MongoClient(requireEnv("MONGODB_URI")).connect();
}

export function getMongoClient(): Promise<MongoClient> {
  if (process.env.NODE_ENV === "development") {
    global._mongoClientPromise ??= connect();
    return global._mongoClientPromise;
  }
  clientPromise ??= connect();
  return clientPromise;
}
