const https = require("https");
const crypto = require("crypto");
const { MongoClient } = require("mongodb");
require("dotenv").config({ path: ".env.local" });
require("dotenv").config();

const uri = process.env.MONGODB_URI;
const steamKey = process.env.STEAM_API_KEY;
const POLL_INTERVAL_MS = 60 * 1000; // Poll once every 60 seconds

// Auth codes are stored encrypted by the web app. This must stay identical to decryptAuthCode
// in lib/crypto.ts (AES-256-GCM, key = SHA-256 of ENCRYPTION_SECRET). Plain JS can't import it.
function readAuthCode(tokenDoc) {
  const enc = tokenDoc.authCodeEncrypted;
  if (!enc) return tokenDoc.authCode || null; // legacy plain-text document
  if (!process.env.ENCRYPTION_SECRET) {
    console.error("[Poller] ENCRYPTION_SECRET missing; cannot read encrypted auth codes.");
    return null;
  }
  try {
    const key = crypto.createHash("sha256").update(process.env.ENCRYPTION_SECRET).digest();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(enc.iv, "hex"));
    decipher.setAuthTag(Buffer.from(enc.authTag, "hex"));
    return decipher.update(enc.ciphertext, "hex", "utf8") + decipher.final("utf8");
  } catch (err) {
    console.error(`[Poller] Could not decrypt auth code for ${tokenDoc.steamId}:`, err.message);
    return null;
  }
}

async function pollOnce() {
  if (!uri || !steamKey) {
    console.error("[Poller] MONGODB_URI or STEAM_API_KEY missing.");
    return;
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db("cs2biodata");

    // Fetch all active tokens
    const tokens = await db.collection("valvetokens").find({
      $or: [{ authCodeEncrypted: { $exists: true } }, { authCode: { $exists: true, $ne: "" } }],
      lastKnownMatchCode: { $exists: true, $ne: "" }
    }).toArray();

    for (const tokenDoc of tokens) {
      const steamId = tokenDoc.steamId;
      const authCode = readAuthCode(tokenDoc);
      if (!authCode) continue;
      let currentCode = tokenDoc.lastKnownMatchCode;
      let matchesFound = 0;

      while (true) {
        const url = `https://api.steampowered.com/ICSGOPlayers_730/GetNextMatchSharingCode/v1?key=${steamKey}&steamidkey=${encodeURIComponent(authCode)}&steamid=${steamId}&knowncode=${encodeURIComponent(currentCode)}`;

        const resData = await new Promise((resolve) => {
          https.get(url, (res) => {
            let d = "";
            res.on("data", c => d += c);
            res.on("end", () => resolve({ status: res.statusCode, body: d }));
          }).on("error", () => resolve({ status: 500 }));
        });

        if (resData.status === 200) {
          try {
            const json = JSON.parse(resData.body);
            const nextCode = json.result?.nextcode;
            if (nextCode && nextCode !== "n/a") {
              console.log(`[Poller] New match detected for ${steamId}: ${nextCode}`);

              await db.collection("valve_matches").updateOne(
                { matchId: nextCode },
                {
                  $setOnInsert: {
                    matchId: nextCode,
                    shareCode: nextCode,
                    steamId,
                    steamId64: steamId,
                    status: "queued",
                    createdAt: new Date()
                  }
                },
                { upsert: true }
              );

              currentCode = nextCode;
              matchesFound++;
              continue;
            }
          } catch (e) {}
        }
        break;
      }

      if (matchesFound > 0) {
        await db.collection("valvetokens").updateOne(
          { steamId },
          { $set: { lastKnownMatchCode: currentCode, updatedAt: new Date() } }
        );
        console.log(`[Poller] Updated ${steamId} checkpoint to ${currentCode}`);
      }
    }
  } catch (err) {
    console.error("[Poller] Cycle error:", err.message);
  } finally {
    await client.close();
  }
}

async function start() {
  console.log("[Poller] Starting autonomous Valve match poller daemon (60s loop)...");
  while (true) {
    await pollOnce();
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));
  }
}

start();
