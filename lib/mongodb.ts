import { MongoClient } from "mongodb";
import { requireEnv } from "@/lib/env";

// One shared MongoDB connection for the whole app.
// It is created on the first call (not at import time) so `next build` works without
// MONGODB_URI, and a missing URI gives a clear error when a request needs the database.

// Give up looking for the database after 5 s (the driver default is 30 s), so during an
// outage requests fail quickly instead of hanging.
const SERVER_SELECTION_TIMEOUT_MS = 5000;

type ClientCache = { promise?: Promise<MongoClient> };

declare global {
  // In development, Next.js hot-reloads modules; keeping the cache on `global`
  // stops every reload from opening a new connection.
  var _mongoClientCache: ClientCache | undefined;
}

const cache: ClientCache =
  process.env.NODE_ENV === "development" ? (global._mongoClientCache ??= {}) : {};

export function getMongoClient(): Promise<MongoClient> {
  if (cache.promise) return cache.promise;

  const promise = new MongoClient(requireEnv("MONGODB_URI"), {
    serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
  }).connect();
  cache.promise = promise;

  // If connecting fails, forget the failed attempt so the next request tries again.
  // (Keeping it would leave the site without a database until the dyno restarts.)
  promise.catch(() => {
    if (cache.promise === promise) cache.promise = undefined;
  });
  return promise;
}
