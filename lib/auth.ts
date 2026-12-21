import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";
import { optionalEnv, requireEnv } from "@/lib/env";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/schemas";

// Better Auth handles email + password sign-in (Google comes later). Steam sign-in is separate
// (lib/session.ts), because Steam only supports OpenID 2.0, which Better Auth doesn't.

// Same database as the rest of the app. Better Auth's collections ("user", "session",
// "account", "verification") don't clash with the Steam "users" collection.
const DATABASE_NAME = "cs2biodata";

// Created on first use (not at import time) so `next build` doesn't need the secrets.
let authInstance: ReturnType<typeof createAuth> | null = null;

function createAuth() {
  const client = new MongoClient(requireEnv("MONGODB_URI"), { serverSelectionTimeoutMS: 5000 });
  return betterAuth({
    database: mongodbAdapter(client.db(DATABASE_NAME), { client }),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
    },
    secret: requireEnv("BETTER_AUTH_SECRET"),
    // When unset, Better Auth infers the base URL from the incoming request.
    baseURL: optionalEnv("BETTER_AUTH_URL"),
  });
}

export function getAuth() {
  authInstance ??= createAuth();
  return authInstance;
}
