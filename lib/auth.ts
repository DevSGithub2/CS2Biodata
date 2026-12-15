import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";
import { optionalEnv, requireEnv } from "@/lib/env";

// Created on first use (not at import time) so `next build` doesn't need the secrets.
let authInstance: ReturnType<typeof createAuth> | null = null;

function createAuth() {
  const client = new MongoClient(requireEnv("MONGODB_URI"));
  return betterAuth({
    database: mongodbAdapter(client.db(), { client }),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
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
