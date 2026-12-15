import crypto from "crypto";
import { requireEnv } from "@/lib/env";

const ALGORITHM = "aes-256-gcm";

// AES-256 needs exactly 32 bytes. Hashing ENCRYPTION_SECRET with SHA-256 gives a
// 32-byte key from a secret of any length or format.
function getEncryptionKey(): Buffer {
  return crypto.createHash("sha256").update(requireEnv("ENCRYPTION_SECRET")).digest();
}

export function encryptAuthCode(text: string): { ciphertext: string; iv: string; authTag: string } {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, getEncryptionKey(), iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");

  return {
    ciphertext: encrypted,
    iv: iv.toString("hex"),
    authTag,
  };
}

export function decryptAuthCode(ciphertext: string, iv: string, authTag: string): string {
  const decipher = crypto.createDecipheriv(ALGORITHM, getEncryptionKey(), Buffer.from(iv, "hex"));
  decipher.setAuthTag(Buffer.from(authTag, "hex"));
  let decrypted = decipher.update(ciphertext, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}
