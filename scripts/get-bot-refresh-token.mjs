// One-time helper: logs the Steam bot in with its password + Steam Guard code (typed by you)
// and saves the resulting refresh token as STEAM_BOT_REFRESH_TOKEN in .env.local.
// The GC worker then logs in with that token, no Steam Guard code needed, for ~200 days.
//   npm run bot-token
// Never prints the token. Copy it to Heroku Config Vars yourself (see the message at the end).
// Note: logging in here disconnects the bot anywhere else it is logged in (e.g. the Heroku worker).
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { config } from "dotenv";
import SteamUser from "steam-user";

const ENV_FILE = ".env.local";
config({ path: ENV_FILE, quiet: true });

const accountName = (process.env.STEAM_BOT_USERNAME || "").trim();
const password = process.env.STEAM_BOT_PASSWORD || "";
if (!accountName || !password) {
  console.error(`Set STEAM_BOT_USERNAME and STEAM_BOT_PASSWORD in ${ENV_FILE} first.`);
  process.exit(1);
}

// Replaces the line if it exists, otherwise appends it; other lines stay untouched.
function saveToEnvFile(name, value) {
  const lines = readFileSync(ENV_FILE, "utf8").split("\n");
  const index = lines.findIndex((line) => line.startsWith(`${name}=`));
  if (index >= 0) lines[index] = `${name}=${value}`;
  else lines.splice(lines.at(-1) === "" ? lines.length - 1 : lines.length, 0, `${name}=${value}`);
  writeFileSync(ENV_FILE, lines.join("\n"), { mode: 0o600 });
}

// Refresh tokens are JWTs; "exp" says when Steam stops accepting this one.
function tokenExpiry(token) {
  const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
  return new Date(payload.exp * 1000).toDateString();
}

const prompt = createInterface({ input: process.stdin, output: process.stdout });
// autoRelogin off: one attempt only, so mistakes can't trigger Steam's login lockout.
const client = new SteamUser({ autoRelogin: false });

client.on("steamGuard", async (domain, submitCode, lastCodeWrong) => {
  if (lastCodeWrong) console.log("That code was wrong, try the newest one.");
  const where = domain ? `the email sent to ...@${domain}` : "your Steam mobile app";
  submitCode((await prompt.question(`Steam Guard code from ${where}: `)).trim());
});

client.on("refreshToken", (token) => {
  saveToEnvFile("STEAM_BOT_REFRESH_TOKEN", token);
  console.log(`\nSaved STEAM_BOT_REFRESH_TOKEN in ${ENV_FILE} (valid until ${tokenExpiry(token)}).`);
  console.log("Next: copy that value into Heroku Config Vars (STEAM_BOT_REFRESH_TOKEN). Don't paste it anywhere else.");
});

client.on("loggedOn", () => {
  console.log("Bot logged in. Logging off again.");
  prompt.close();
  client.logOff();
  setTimeout(() => process.exit(0), 1000);
});

client.on("error", (err) => {
  console.error(`Login failed: ${SteamUser.EResult[err.eresult] || err.message}`);
  prompt.close();
  process.exit(1);
});

client.logOn({ accountName, password });
