"use client";

import React, { useState } from "react";
import Image from "next/image";
import { getFaceitLevelFromElo, getPremierTier } from "@/lib/cs2-assets";
import { getSteamLevelStyle } from "@/lib/utils/steamLevel";
import Link from "next/link";
import { ExternalLink, Database, ArrowRightLeft } from "lucide-react";
import { SteamTelemetryCard } from "@/components/player/SteamTelemetryCard";
import { HeroRankBadges, type HeroSecurity } from "@/components/player/HeroRankBadges";
import { STATUS_STYLES } from "@/components/player/friendsHelpers";
import { RawDataDrawer } from "@/components/player/RawDataDrawer";
import { steamIdToCsFriendCode } from "@/lib/steamFriendCode";
import type { PlayerPageData } from "@/types/player";

export function DossierHero({ data }: { data: PlayerPageData }) {
  const [showDrawer, setShowDrawer] = useState(false);
  // Read the clock once on mount: rendering must not call Date.now() (React requires pure renders).
  const [now] = useState(() => Date.now());

  const steam = data?.steam || data?.player || {};
  const bans = steam?.bans || data?.bans || {};
  const faceit = data?.faceit || steam?.faceit;
  const premier = data?.premier || steam?.premier;

  const personaName = steam?.personaName || steam?.personaname || "Unknown Operative";
  const steamId64 = steam?.steamId64 || steam?.steamid || data?.steamId64 || "";
  const avatar = steam?.avatar || steam?.avatarfull || "";
  const country = steam?.country || steam?.loccountrycode;
  const profileUrl = steam?.profileUrl || steam?.profileurl || (steamId64 ? `https://steamcommunity.com/profiles/${steamId64}` : "#");

  // Level & Age Parsing
  const rawLvl = data?.steamLevel ?? steam?.steamLevel ?? steam?.level ?? data?.level;
  const steamLevel = rawLvl !== undefined && rawLvl !== null ? Number(rawLvl) : null;

  const rawTime = steam?.timeCreated ?? steam?.timecreated ?? data?.timeCreated;
  const timeCreated = rawTime ? Number(rawTime) : null;

  // Live Steam presence (online / in game / away / offline / private) from the profile lookup.
  const status = steam?.status ?? "offline";
  const statusStyle = STATUS_STYLES[status];
  const presenceLabel = status === "in-game" && steam?.gameName ? `In game: ${steam.gameName}` : statusStyle.label;

  // Premier State
  const premierRating = Number(
    premier?.activeSeason?.rating ??
    premier?.rating ??
    premier?.score ??
    data?.premierRating ??
    data?.premier_rank ??
    data?.player?.premier_rank ??
    (Array.isArray(data?.rankings) ? data.rankings.find(r => r.rank_type_id === 6 || r.rank_type_id === 2)?.score : 0) ??
    0
  );

  // Commendations only exist when the Steam bot synced this player; otherwise they're hidden (not shown as 0).
  const rawCommends = data?.commendations || steam?.commendations || data?.gc?.commendations;
  const normalizedCommendations = rawCommends
    ? {
        friendly: rawCommends.friendly ?? rawCommends.cmd_friendly ?? 0,
        leader: rawCommends.leader ?? rawCommends.cmd_leader ?? 0,
        teacher: rawCommends.teacher ?? rawCommends.cmd_teaching ?? 0,
      }
    : null;
  const resolvedXpLevel = data?.playerLevel ?? data?.xpLevel ?? steam?.playerLevel ?? steam?.xpLevel ?? data?.cs2ProfileRank ?? null;

  const premierTier = getPremierTier(premierRating);

  // These counts arrive under different keys depending on which API filled the data.
  const friendsCount =
    data?.friendsCount ??
    data?.player?.friendsCount ??
    data?.steam?.friendsCount ??
    steam?.friendsCount ??
    (Array.isArray(data?.friends) ? data.friends.length : null);
  const playtimeTotalHours =
    data?.playtimeTotalHours ??
    data?.player?.playtimeTotalHours ??
    data?.steam?.playtimeTotalHours ??
    steam?.playtimeTotalHours ??
    data?.playtimeHours ??
    data?.player?.playtimeHours ??
    (data?.stats?.playtime ? Math.round(Number(data.stats.playtime)) : null);

  // FACEIT State
  const faceitElo = Number(faceit?.elo || data?.faceitElo || 0);

  // Ban record from Steam. The service sends numberOfVacBans; older data used numberOfVACBans.
  const vacBans = Number(bans?.numberOfVacBans ?? bans?.numberOfVACBans ?? 0) || (bans?.vacBanned || bans?.vac_banned ? 1 : 0);
  const security: HeroSecurity = {
    vacBans,
    gameBans: Number(bans?.numberOfGameBans ?? 0),
    communityBanned: Boolean(bans?.communityBanned || bans?.community_banned),
    economyBan: bans?.economyBan || "none",
    daysSinceLastBan: bans?.daysSinceLastBan ?? null,
  };

  const rawFaceitElo = Number(data?.faceit?.elo ?? data?.player?.faceit?.elo ?? 0);
  const rawFaceitLevel = data?.faceit?.skill_level ?? data?.faceit?.level ?? data?.player?.faceit?.skill_level ?? data?.player?.faceit?.level;
  const resolvedFaceitLevel = rawFaceitElo > 0 ? getFaceitLevelFromElo(rawFaceitElo) : (rawFaceitLevel ? Number(rawFaceitLevel) : null);

  const steamLevelTier = getSteamLevelStyle(Number(steamLevel || 0));
  const accountAgeYears = timeCreated
    ? Math.max(0, Math.floor((now - Number(timeCreated) * 1000) / (1000 * 60 * 60 * 24 * 365.25)))
    : null;

  return (
    <>
      <div className="relative rounded-2xl bg-[#040810]/95 border border-white/[0.08] p-4 sm:p-6 shadow-2xl backdrop-blur-xl overflow-hidden">
        {/* Ambient background glow */}
        <div className="absolute top-0 right-1/4 w-96 h-32 bg-cyan-500/[0.04] blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6 w-full">
        {/* Left Cluster: Player Avatar & Identity + Profile Info Card */}
        <div className="flex flex-col lg:flex-row items-center gap-6 lg:gap-8 w-full xl:w-auto xl:flex-1 xl:justify-between">
          {/* Section 1: Left - Player Avatar & Personal Metadata */}
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 w-full sm:w-auto">
            {/* Avatar with Status Indicator */}
            <div className="flex flex-col items-center shrink-0">
              <div className="relative">
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-white/[0.12] bg-[#0c1322] shadow-lg">
                  {avatar ? (
                    <Image src={avatar} alt={personaName} fill sizes="96px" loading="eager" className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-mono font-bold text-gray-500">CS2</div>
                  )}
                </div>
                <span
                  className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-[#040810] ${statusStyle.dot}`}
                  aria-hidden="true"
                />
              </div>

              {/* Tactical Save Settings / Cloud Backup Button */}
              <a
                href="https://indiepaste.online"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 w-full flex items-center justify-center gap-1.5 px-2 py-1 rounded bg-cyan-950/40 hover:bg-cyan-900/60 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 text-[10px] font-mono tracking-wider transition-all duration-200 shadow-[0_0_10px_rgba(6,182,212,0.15)] group"
                title="Save settings & configs to IndiePaste"
              >
                <svg
                  className="w-3 h-3 text-cyan-400 group-hover:rotate-12 transition-transform duration-200"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                <span className="font-semibold uppercase tracking-wider">SAVE SETTINGS</span>
              </a>
            </div>

            {/* Persona, Badges & Actions */}
            <div className="flex flex-col gap-2 min-w-0 w-full sm:w-auto items-center sm:items-start text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight font-mono break-words min-w-0">
                  {personaName}
                </h1>
                <span
                  style={{
                    borderColor: steamLevelTier.border?.replace("border-", "") || undefined,
                    color: steamLevelTier.text?.replace("text-", "") || undefined,
                    boxShadow: steamLevelTier.glow,
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-mono font-bold bg-[#070b10] ${steamLevelTier.border} ${steamLevelTier.text}`}
                >
                  <span className="text-[9px] font-black opacity-60 uppercase">LVL</span>
                  {steamLevel ?? 0}
                </span>

                {accountAgeYears !== null && (
                  <span
                    title="Steam account age"
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-300 text-xs font-mono font-bold shadow-[0_0_10px_rgba(245,158,11,0.2)]"
                  >
                    <span className="text-amber-400">★</span> {accountAgeYears} YRS
                  </span>
                )}
              </div>

              <div className={`flex items-center gap-1.5 text-xs font-mono font-semibold ${statusStyle.text}`}>
                <span className={`h-2 w-2 rounded-full ${statusStyle.dot}`} aria-hidden="true" />
                <span className="truncate max-w-[260px]">{presenceLabel}</span>
              </div>

              {/* Original Buttons */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => setShowDrawer(true)}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-semibold transition-all shadow-[0_0_10px_rgba(6,182,212,0.15)]"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Raw data</span>
                </button>

                <a
                  href={profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white text-xs font-mono font-semibold transition-all"
                >
                  <span>Steam Profile</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>

                {/* Opens /compare with this player already filled in as player A. */}
                <Link
                  href={`/compare?a=${encodeURIComponent(steamId64)}`}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white text-xs font-mono font-semibold transition-all"
                >
                  <ArrowRightLeft className="w-3 h-3 opacity-70" aria-hidden="true" />
                  <span>Compare</span>
                </Link>
              </div>

            </div>
          </div>

          {/* Section 2: Middle - Dynamic Steam Telemetry Grid Template */}
          <div className="shrink-0 w-full lg:w-auto">
            <SteamTelemetryCard
              steamId64={steamId64}
              friendCode={steamIdToCsFriendCode(steamId64)}
              vanityUrl={steam?.vanity || steam?.customURL || (profileUrl && profileUrl.includes("/id/") ? profileUrl.split("/id/")[1]?.replace(/\//g, "") : steam?.personaname)}
              xpLevel={resolvedXpLevel}
              timeCreated={timeCreated}
              friendsCount={friendsCount}
              playtimeTotalHours={playtimeTotalHours}
              playtimeRecentHours={data?.cs2RecentHours || steam?.cs2RecentHours}
              commendations={normalizedCommendations}
              country={country || steam?.loccountrycode || data?.loccountrycode}
            />
          </div>
          </div>

          <HeroRankBadges
            premierRating={premierRating}
            premierTier={premierTier}
            resolvedFaceitLevel={resolvedFaceitLevel}
            faceitElo={faceitElo}
            security={security}
          />
        </div>
      </div>

      {showDrawer && <RawDataDrawer data={data} onClose={() => setShowDrawer(false)} />}
    </>
  );
}
