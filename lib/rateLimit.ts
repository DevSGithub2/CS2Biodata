import { createHash } from "node:crypto";
import type { NextResponse } from "next/server";
import type { Collection } from "mongodb";
import { getMongoClient } from "@/lib/mongodb";
import { errorResponse } from "@/lib/apiResponse";

// Fixed-window rate limiting stored in MongoDB, so every Heroku dyno shares the same
// counters (memory would be per dyno and reset on every restart).
// One document per visitor, route group and time window:
//   { _id: "lookup:<hashed ip>:<window number>", count, expiresAt }
// A TTL index deletes each document once its window has ended.
// If MongoDB is down, requests are counted in memory instead (see countInMemory).

type RateLimitRule = { limit: number; windowSeconds: number };

export const RATE_LIMITS = {
  lookup: { limit: 30, windowSeconds: 60 }, // player search / profile lookups
  compare: { limit: 15, windowSeconds: 60 }, // compare page: two lookups per request
  data: { limit: 120, windowSeconds: 60 }, // player page tabs (~7 calls per page view)
  write: { limit: 10, windowSeconds: 600 }, // linking match codes, queuing matches
  crawl: { limit: 5, windowSeconds: 600 }, // manual match crawl
  auth: { limit: 20, windowSeconds: 600 }, // Steam login callback
} satisfies Record<string, RateLimitRule>;

export type RateLimitBucket = keyof typeof RATE_LIMITS;

type RateLimitDoc = { _id: string; count: number; expiresAt: Date };

let ttlIndexReady: Promise<unknown> | null = null;

async function getCollection(): Promise<Collection<RateLimitDoc>> {
  const client = await getMongoClient();
  const collection = client.db("cs2biodata").collection<RateLimitDoc>("rate_limits");
  // Created once per server instance; createIndex does nothing if the index already exists.
  ttlIndexReady ??= collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((err) => {
    ttlIndexReady = null;
    console.error("[Rate Limit] Could not create TTL index:", err);
  });
  await ttlIndexReady;
  return collection;
}

// The visitor's IP, as seen by Heroku's router. The router APPENDS the address it received
// the request from to X-Forwarded-For, so only the LAST entry is trustworthy: anything
// before it (and headers like X-Real-IP) can be typed by the visitor to dodge the limit.
// Only a hash is stored, so the rate_limits collection never contains raw IP addresses.
// Anything with request headers: a route's Request, or `{ headers: await headers() }` in a page.
type RequestLike = { headers: { get(name: string): string | null } };

function visitorKey(req: RequestLike): string {
  const forwardedFor = req.headers.get("x-forwarded-for") ?? "";
  const ip = forwardedFor.split(",").pop()?.trim() || "unknown";
  return createHash("sha256").update(ip).digest("base64url").slice(0, 22);
}

async function countInMongo(key: string, windowEnd: number): Promise<number> {
  const collection = await getCollection();
  // $inc on an upsert is atomic, so parallel requests can't both read the same count.
  const doc = await collection.findOneAndUpdate(
    { _id: key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(windowEnd) } },
    { upsert: true, returnDocument: "after" }
  );
  return doc?.count ?? 1;
}

// Backup counters, used only while MongoDB can't be reached. Same limits, but each dyno
// counts on its own and the counts reset on restart: weaker than MongoDB, but it keeps the
// site up during a database outage while still stopping a bot from spamming the Steam API.
const memoryCounters = new Map<string, { count: number; expiresAt: number }>();
const MEMORY_PRUNE_THRESHOLD = 5000;

function countInMemory(key: string, windowEnd: number): number {
  const now = Date.now();
  // Drop finished windows now and then, so the map can't grow without limit.
  if (memoryCounters.size > MEMORY_PRUNE_THRESHOLD) {
    for (const [storedKey, entry] of memoryCounters) {
      if (entry.expiresAt <= now) memoryCounters.delete(storedKey);
    }
  }
  const entry = memoryCounters.get(key);
  if (!entry || entry.expiresAt <= now) {
    memoryCounters.set(key, { count: 1, expiresAt: windowEnd });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

// Log the outage at most once a minute instead of once per request.
let lastOutageLogAt = 0;
function logMongoOutage(err: unknown) {
  if (Date.now() - lastOutageLogAt < 60_000) return;
  lastOutageLogAt = Date.now();
  console.error("[Rate Limit] MongoDB unreachable, counting requests in memory:", err);
}

function tooManyRequests(windowEnd: number, now: number): NextResponse {
  const retryAfterSeconds = Math.max(1, Math.ceil((windowEnd - now) / 1000));
  const response = errorResponse(
    `Too many requests. Please wait ${retryAfterSeconds} seconds and try again.`,
    429,
    "RATE_LIMITED"
  );
  response.headers.set("Retry-After", String(retryAfterSeconds));
  return response;
}

/**
 * Counts this request and returns a 429 response if the visitor is over the limit for
 * `bucket`, otherwise null. Usage at the top of a route:
 *   const limited = await rateLimit(req, "lookup");
 *   if (limited) return limited;
 */
export async function rateLimit(req: RequestLike, bucket: RateLimitBucket): Promise<NextResponse | null> {
  const { limit, windowSeconds } = RATE_LIMITS[bucket];
  const windowMs = windowSeconds * 1000;
  const now = Date.now();
  const window = Math.floor(now / windowMs);
  const windowEnd = (window + 1) * windowMs;
  const key = `${bucket}:${visitorKey(req)}:${window}`;

  let count: number;
  try {
    count = await countInMongo(key, windowEnd);
  } catch (err) {
    logMongoOutage(err);
    count = countInMemory(key, windowEnd);
  }

  return count > limit ? tooManyRequests(windowEnd, now) : null;
}
