import { decodeShareCode } from "@/lib/sharecode";
import { getMongoClient } from "@/lib/mongodb";

export async function processMatchSync(shareCode: string) {
  const decoded = decodeShareCode(shareCode);
  if (!decoded) {
    throw new Error("Invalid match share code format.");
  }

  const client = await getMongoClient();
  const db = client.db("cs2biodata");

  const matchDocument = {
    shareCode,
    matchId: decoded.matchId?.toString() || null,
    // The decoder calls these outcomeId / tokenId; they are the reservation id and TV port.
    reservationId: decoded.outcomeId?.toString() || null,
    tvPort: decoded.tokenId || null,
    status: "queued",
    createdAt: new Date(),
  };

  await db.collection("matches").updateOne(
    { shareCode },
    { $set: matchDocument },
    { upsert: true }
  );

  return matchDocument;
}
