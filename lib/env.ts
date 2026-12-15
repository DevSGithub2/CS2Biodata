// Single place for reading server-side environment variables.
// Values are read lazily (inside functions, not at import time) so `next build` works
// without secrets, while a missing variable fails loudly at request time instead of
// silently falling back to a hardcoded value.

type ServerEnvName =
  | "STEAM_API_KEY"
  | "FACEIT_API_KEY"
  | "MONGODB_URI"
  | "BETTER_AUTH_SECRET"
  | "BETTER_AUTH_URL"
  | "ENCRYPTION_SECRET"
  | "SESSION_SECRET"
  | "CRON_SECRET"
  | "NEXT_PUBLIC_APP_URL";

export function requireEnv(name: ServerEnvName): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. Add it to .env.local (see .env.example).`
    );
  }
  return value;
}

export function optionalEnv(name: ServerEnvName): string | undefined {
  return process.env[name] || undefined;
}
