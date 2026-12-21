import type { Db } from "mongodb";
import { encryptAuthCode, decryptAuthCode } from "@/lib/crypto";

// Steam match history authentication codes are stored encrypted (AES-256-GCM, lib/crypto.ts)
// in valvetokens.authCodeEncrypted. Older documents still have a plain-text `authCode`; those
// are encrypted the first time they are read, so no bulk migration of the database is needed.

export type EncryptedAuthCode = ReturnType<typeof encryptAuthCode>;

export type ValveTokenDoc = {
  steamId: string;
  authCode?: string; // legacy plain text, removed as soon as it is re-saved encrypted
  authCodeEncrypted?: EncryptedAuthCode;
  lastKnownMatchCode?: string | null;
  lastCrawledAt?: Date;
  updatedAt?: Date;
};

// MongoDB filter for "has a saved auth code" in either format.
export const HAS_AUTH_CODE_FILTER = {
  $or: [{ authCodeEncrypted: { $exists: true } }, { authCode: { $exists: true, $ne: "" } }],
};

/** Update operators that store `authCode` encrypted and delete any plain-text copy. */
export function encryptedAuthCodeUpdate(authCode: string) {
  return {
    $set: { authCodeEncrypted: encryptAuthCode(authCode) },
    $unset: { authCode: "" as const },
  };
}

/**
 * Returns the plain auth code for a valvetokens document, or null if there is none or it
 * can't be decrypted (for example after ENCRYPTION_SECRET was changed).
 */
export async function readAuthCode(db: Db, doc: ValveTokenDoc): Promise<string | null> {
  if (doc.authCodeEncrypted) {
    try {
      const { ciphertext, iv, authTag } = doc.authCodeEncrypted;
      return decryptAuthCode(ciphertext, iv, authTag);
    } catch (err) {
      console.error(`[Valve Tokens] Could not decrypt auth code for ${doc.steamId}:`, err);
      return null;
    }
  }

  if (doc.authCode) {
    // Legacy plain-text code: encrypt it now so it doesn't stay readable in the database.
    await db
      .collection("valvetokens")
      .updateOne({ steamId: doc.steamId }, encryptedAuthCodeUpdate(doc.authCode))
      .catch((err) => console.error(`[Valve Tokens] Could not encrypt legacy auth code for ${doc.steamId}:`, err));
    return doc.authCode;
  }

  return null;
}
