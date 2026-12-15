import axios from "axios";
import bz2 from "unbzip2-stream";
import fs from "fs";
import path from "path";
import { parseEvent } from "@laihoe/demoparser2";
import { getMongoClient } from "@/lib/mongodb";

// demoparser2 returns plain objects keyed by the requested field names.
interface DemoEvent {
  attacker_steamid?: string;
  user_steamid?: string;
  assist_player_steamid?: string;
  headshot?: boolean | number;
  dmg_health?: number | string;
}

interface DemoPlayerStats {
  steamId64: string;
  kills: number;
  deaths: number;
  assists: number;
  headshots: number;
  totalDamage: number;
  adr: number;
  hsPercent: number;
  score: number;
}

export async function processDemo(matchId: string, demoUrl: string) {
  const demoPath = path.join("/tmp", `${matchId}.dem`);

  try {
    const response = await axios({ method: "get", url: demoUrl, responseType: "stream" });
    
    const writer = fs.createWriteStream(demoPath);
    response.data.pipe(bz2()).pipe(writer);

    await new Promise((resolve, reject) => {
      writer.on("finish", () => resolve(true));
      writer.on("error", reject);
    });

    // 1. Parse round ends, kills, and damage
    const roundEvents = parseEvent(demoPath, "round_end", [], ["total_rounds_played"]) || [];
    const totalRounds = Math.max(roundEvents.length, 1);

    const deathEvents = parseEvent(
      demoPath,
      "player_death",
      ["attacker_steamid", "user_steamid", "assist_player_steamid", "headshot"],
      []
    ) || [];

    const damageEvents = parseEvent(
      demoPath,
      "player_hurt",
      ["attacker_steamid", "user_steamid", "dmg_health"],
      []
    ) || [];

    // 2. Aggregate per-player metrics
    const stats: Record<string, DemoPlayerStats> = {};

    function initPlayer(id: string) {
      if (id && id !== "0" && !stats[id]) {
        stats[id] = {
          steamId64: String(id),
          kills: 0,
          deaths: 0,
          assists: 0,
          headshots: 0,
          totalDamage: 0,
          adr: 0,
          hsPercent: 0,
          score: 0,
        };
      }
    }

    damageEvents.forEach((ev: DemoEvent) => {
      const attacker = ev.attacker_steamid;
      const dmg = Number(ev.dmg_health) || 0;
      if (attacker && attacker !== "0") {
        initPlayer(attacker);
        stats[attacker].totalDamage += dmg;
      }
    });

    deathEvents.forEach((ev: DemoEvent) => {
      const killer = ev.attacker_steamid;
      const victim = ev.user_steamid;
      const assister = ev.assist_player_steamid;
      const isHs = ev.headshot === true || ev.headshot === 1;

      [killer, victim, assister].forEach(initPlayer);

      if (victim && victim !== "0" && stats[victim]) {
        stats[victim].deaths += 1;
      }

      if (killer && killer !== "0" && killer !== victim && stats[killer]) {
        stats[killer].kills += 1;
        stats[killer].score += 2;
        if (isHs) stats[killer].headshots += 1;
      }

      if (assister && assister !== "0" && stats[assister]) {
        stats[assister].assists += 1;
        stats[assister].score += 1;
      }
    });

    // 3. Compute final averages
    Object.values(stats).forEach((p) => {
      p.adr = Math.round(p.totalDamage / totalRounds);
      p.hsPercent = p.kills > 0 ? Math.round((p.headshots / p.kills) * 100) : 0;
    });

    const scoreboard = Object.values(stats);
    const client = await getMongoClient();
    const db = client.db("cs2pulse");

    await db.collection("matches").updateOne(
      { shareCode: matchId },
      { 
        $set: { 
          scoreboard,
          totalRounds,
          status: "demo_parsed",
          parsedAt: new Date()
        } 
      }
    );
  } catch (error: unknown) {
    console.error("Demo parsing failed:", error instanceof Error ? error.message : error);
  } finally {
    if (fs.existsSync(demoPath)) fs.unlinkSync(demoPath);
  }
}
