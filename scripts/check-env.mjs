// Reports which environment variables in .env.local are set or missing.
// It prints only names and status, never values, so its output is safe to share.
import { config } from "dotenv";

const loaded = config({ path: ".env.local", quiet: true });
if (loaded.error) {
  console.error("No .env.local found. Create it with: cp .env.example .env.local");
  process.exit(1);
}

const GROUPS = [
  {
    title: "Required for the website",
    required: true,
    names: ["STEAM_API_KEY", "FACEIT_API_KEY", "MONGODB_URI", "SESSION_SECRET", "ENCRYPTION_SECRET"],
  },
  { title: "Required in production", required: false, names: ["CRON_SECRET"] },
  {
    title: "Heroku GC worker (bot)",
    required: false,
    names: ["STEAM_BOT_USERNAME", "STEAM_BOT_PASSWORD", "STEAM_BOT_REFRESH_TOKEN"],
  },
  {
    title: "Optional",
    required: false,
    names: [
      "APP_URL",
      "SENTRY_DSN",
      "NEXT_PUBLIC_SENTRY_DSN",
      "NEXT_PUBLIC_ADSENSE_CLIENT_ID",
      "NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION",
    ],
  },
];

// Catches values copied from the template or tutorials that were never replaced.
const PLACEHOLDER = /^(your[-_]|changeme|xxx|<.*>$)|USER:PASSWORD/i;

// Format checks catch the most common copy/paste mistakes without revealing the value.
const FORMAT_CHECKS = {
  MONGODB_URI: (value) => /^mongodb(\+srv)?:\/\//.test(value) || "should start with mongodb:// or mongodb+srv://",
  STEAM_API_KEY: (value) => /^[A-F0-9]{32}$/i.test(value) || "should be 32 hex characters",
  FACEIT_API_KEY: (value) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) || "should look like a UUID",
  SESSION_SECRET: (value) => value.length >= 32 || "should be at least 32 characters",
};

function describe(name) {
  const value = (process.env[name] ?? "").trim();
  if (!value) return { ok: false, note: "missing" };
  if (PLACEHOLDER.test(value)) return { ok: false, note: "still a placeholder" };
  const formatResult = FORMAT_CHECKS[name]?.(value);
  if (typeof formatResult === "string") return { ok: false, note: `set, but ${formatResult}` };
  return { ok: true, note: "set" };
}

let missingRequired = 0;
for (const group of GROUPS) {
  console.log(`\n${group.title}`);
  for (const name of group.names) {
    const { ok, note } = describe(name);
    if (!ok && group.required) missingRequired += 1;
    const mark = ok ? "OK  " : group.required ? "FAIL" : "--  ";
    console.log(`  ${mark} ${name.padEnd(38)} ${note}`);
  }
}

console.log(
  missingRequired === 0
    ? "\nAll required variables are set. Restart `npm run dev` if it is already running."
    : `\n${missingRequired} required variable(s) need attention in .env.local.`,
);
process.exit(missingRequired === 0 ? 0 : 1);
