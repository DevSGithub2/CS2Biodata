"use client";

// Valve Matches tab: the player's stored official matches from /api/valve-history,
// one card per match with map, result, score, K/D/A, HS%, MVPs and a copyable share code.
import { useEffect, useState } from "react";
import { Crosshair, Loader2 } from "lucide-react";
import { FallbackImage } from "@/components/ui/FallbackImage";
import type { ValveMatchSummary } from "@/types/player";

// Older records store the player's stats on players[0] instead of on the match itself,
// so every number falls back to that.
function summarizeMatch(m: ValveMatchSummary) {
  const isWin = m.result === "WIN" || m.result === "VICTORY" || m.winnerTeam === 2 || Boolean(m.win);
  const rawMap = (m.map || "de_dust2").toLowerCase();
  const mapKey = rawMap.replace("de_", "").replace("cs_", "");
  const player = Array.isArray(m.players) && m.players.length > 0 ? m.players[0] : null;

  const kills = Number(m.kills ?? player?.kills ?? 0);
  const deaths = Number(m.deaths ?? player?.deaths ?? 0);
  const assists = Number(m.assists ?? player?.assists ?? 0);
  const headshots = Number(m.headshots ?? player?.headshots ?? 0);
  const mvps = player?.mvps ?? m.mvps ?? 0;
  const kdRatio = deaths > 0 ? (kills / deaths).toFixed(2) : kills > 0 ? kills.toFixed(2) : "1.00";
  const hsPct = kills > 0 && headshots > 0 ? Math.round((headshots / kills) * 100) : (m.headshotPct ?? null);

  const score = m.score || (m.scoreTeam1 != null && m.scoreTeam2 != null ? `${m.scoreTeam1} - ${m.scoreTeam2}` : "13 - 9");
  const playedAt = m.playedAt || m.matchTime;
  const date = playedAt
    ? new Date(playedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : (m.date || "Recent");

  return { isWin, rawMap, mapKey, kills, deaths, assists, mvps, kdRatio, hsPct, score, date };
}

function MatchStat({ label, value, valueClass }: { label: string; value: string; valueClass: string }) {
  return (
    <div>
      <span className="text-[9px] text-gray-500 block uppercase tracking-wider">{label}</span>
      <span className={`text-xs font-bold ${valueClass}`}>{value}</span>
    </div>
  );
}

function MatchCard({ match, copiedCode, onCopy }: { match: ValveMatchSummary; copiedCode: string | null; onCopy: (code: string) => void }) {
  const s = summarizeMatch(match);
  const mapImg = `/maps/${s.mapKey}.png`;

  return (
    <div className="group relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#090d14] p-3.5 transition-all duration-200 hover:border-white/20 hover:shadow-lg">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-20 transition-transform duration-500 group-hover:scale-105 pointer-events-none"
        style={{ backgroundImage: `url('${mapImg}')` }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#090d14] via-[#090d14]/85 to-[#090d14]/30 pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-[240px]">
          <div className="relative w-16 h-12 rounded-lg overflow-hidden border border-white/10 shrink-0 bg-black/60">
            {/* Some maps only exist under their full name (e.g. de_train.png). */}
            <FallbackImage
              src={mapImg}
              fallbackSrc={`/maps/de_${s.mapKey}.png`}
              alt={s.rawMap}
              width={64}
              height={48}
              className="w-full h-full object-cover"
            />
            <div className={`absolute inset-0 border-l-4 ${s.isWin ? "border-emerald-500" : "border-rose-500"}`} />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black tracking-wider text-white font-mono uppercase">{s.mapKey.toUpperCase()}</span>
              <span
                className={`text-[9px] font-black px-1.5 py-0.5 rounded tracking-wider uppercase ${
                  s.isWin
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                    : "bg-rose-500/15 text-rose-400 border border-rose-500/40"
                }`}
              >
                {s.isWin ? "VICTORY" : "DEFEAT"}
              </span>
            </div>
            <span className="text-[11px] text-gray-400 font-mono">{s.date}</span>
          </div>
        </div>

        <div className="flex items-center">
          <div className="px-3.5 py-1.5 rounded-lg bg-black/70 border border-white/[0.08] font-mono text-sm font-extrabold text-white tracking-widest shadow-inner">
            {s.score}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-5 font-mono text-center">
          <MatchStat label="K / D / A" value={`${s.kills}/${s.deaths}/${s.assists}`} valueClass="text-gray-200" />
          <MatchStat label="K/D" value={s.kdRatio} valueClass={Number(s.kdRatio) >= 1.0 ? "text-emerald-400" : "text-gray-300"} />
          <MatchStat label="HS%" value={s.hsPct != null ? `${s.hsPct}%` : "—"} valueClass="text-cyan-400" />
          <MatchStat label="MVPS" value={s.mvps > 0 ? `★ ${s.mvps}` : "—"} valueClass="text-amber-400" />
        </div>

        <div className="flex items-center justify-end">
          {match.shareCode && (
            <button
              onClick={() => onCopy(match.shareCode!)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-medium transition-all duration-150 border ${
                copiedCode === match.shareCode
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                  : "bg-white/[0.04] text-gray-300 border-white/[0.08] hover:bg-cyan-500/10 hover:text-cyan-300 hover:border-cyan-500/30"
              }`}
            >
              {copiedCode === match.shareCode ? "✓ COPIED" : "COPY SHARE CODE"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ValveHistoryTab({ steamId64 }: { steamId64: string }) {
  const [matches, setMatches] = useState<ValveMatchSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (!steamId64) return;
    fetch(`/api/valve-history?steamId64=${steamId64}`)
      .then((res) => res.json())
      .then((res) => {
        setMatches(Array.isArray(res.matches) ? res.matches : Array.isArray(res) ? res : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [steamId64]);

  function copyShareCode(code: string) {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  return (
    <div className="rounded-lg bg-[#070b12]/95 border border-white/[0.08] p-6 space-y-6 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
      <div className="flex items-center justify-between pb-4 border-b border-white/[0.06]">
        <div>
          <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Crosshair className="w-4 h-4 text-cyan-400" />
            Valve Match Telemetry & Share Codes
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">Direct telemetry extracted from Valve Game Coordinator & Steam Match History</p>
        </div>
        <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-white/[0.03] border border-white/[0.08] text-gray-400">
          {matches.length} RECORDED
        </span>
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-cyan-400">
          <Loader2 className="w-7 h-7 animate-spin" />
          <span className="text-xs font-mono tracking-wider">LOADING RECORDED MATCHES...</span>
        </div>
      ) : matches.length === 0 ? (
        <div className="py-14 text-center text-gray-500 text-xs">
          No recent matches stored in the buffer. Click &quot;Connect Telemetry&quot; above to link your credentials.
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((match, idx) => (
            <MatchCard key={match.matchId || idx} match={match} copiedCode={copiedCode} onCopy={copyShareCode} />
          ))}
        </div>
      )}
    </div>
  );
}
