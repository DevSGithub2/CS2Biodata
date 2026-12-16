"use client";

// Tab bar of the player page. Each tab lives in its own component and loads its own data.
import { useEffect, useState } from "react";
import { Activity, Award, Briefcase, Gamepad2, Trophy, Users, type LucideIcon } from "lucide-react";
import type { PlayerPageData } from "@/types/player";
import { fetchApi } from "@/lib/fetchApi";
import { FaceitTab } from "@/components/player/FaceitTab";
import { SkillGroupsTab } from "@/components/player/SkillGroupsTab";
import { OverviewTab } from "@/components/player/OverviewTab";
import { InventoryTab } from "@/components/player/InventoryTab";
import { ValveHistoryTab } from "@/components/player/ValveHistoryTab";
import { FriendsTab } from "@/components/player/FriendsTab";

type TabKey = "overview" | "ranks" | "faceit" | "valve" | "inventory" | "friends";

const TABS: { id: TabKey; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "ranks", label: "Skill Groups", icon: Trophy },
  { id: "faceit", label: "FACEIT Intel", icon: Award },
  { id: "valve", label: "Valve Matches", icon: Gamepad2 },
  { id: "inventory", label: "Inventory", icon: Briefcase },
  { id: "friends", label: "Friends", icon: Users },
];

// These tabs stay mounted (just hidden) after their first visit, so switching back
// doesn't reload their data or reset filters. Overview mounts immediately because its
// combat stats were always requested as soon as the page opened.
const KEEP_ALIVE_TABS: TabKey[] = ["overview", "inventory", "valve", "friends"];

export function DossierTabs({ data }: { data: PlayerPageData }) {
  const [activeTab, setActiveTab] = useState<TabKey>("inventory");
  const [visitedTabs, setVisitedTabs] = useState<Set<TabKey>>(() => new Set<TabKey>(["inventory", "overview"]));
  const [mapRanks, setMapRanks] = useState<Partial<PlayerPageData> | null>(null);

  const steamId64 = data?.steam?.steamId64 || data?.steamId64 || "";

  function openTab(tab: TabKey) {
    setActiveTab(tab);
    setVisitedTabs((prev) => (prev.has(tab) ? prev : new Set(prev).add(tab)));
  }

  // Skill Groups is unmounted when hidden, so its rank data is kept here to avoid refetching.
  useEffect(() => {
    if (!steamId64 || activeTab !== "ranks" || mapRanks) return;
    fetchApi<Partial<PlayerPageData>>(`/api/gc/player-rank?steamId64=${steamId64}`)
      .then((ranks) => setMapRanks(ranks))
      .catch(() => {});
  }, [activeTab, steamId64, mapRanks]);

  function renderKeepAliveTab(tab: TabKey) {
    switch (tab) {
      case "overview":
        return <OverviewTab data={data} steamId64={steamId64} />;
      case "inventory":
        return <InventoryTab steamId64={steamId64} />;
      case "valve":
        return <ValveHistoryTab steamId64={steamId64} />;
      case "friends":
        return <FriendsTab steamId64={steamId64} />;
      default:
        return null;
    }
  }

  return (
    <div className="space-y-6 font-mono">
      <div className="w-full border-b border-white/[0.08] bg-[#070b12]/90 backdrop-blur-md rounded-lg p-1.5 flex items-center justify-start overflow-x-auto no-scrollbar gap-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => openTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap active:scale-95 ${
                isActive
                  ? "bg-cyan-500/10 border border-cyan-400/50 text-cyan-300 shadow-[0_0_12px_rgba(0,255,204,0.15)]"
                  : "text-gray-400 hover:text-gray-200 hover:bg-white/[0.03] border border-transparent"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-cyan-400" : "text-gray-500"}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="min-h-[440px]">
        {KEEP_ALIVE_TABS.filter((tab) => visitedTabs.has(tab)).map((tab) => (
          <div key={tab} hidden={activeTab !== tab}>
            {renderKeepAliveTab(tab)}
          </div>
        ))}

        {activeTab === "ranks" && <SkillGroupsTab data={{ ...data, ...(mapRanks ?? {}) }} />}

        {activeTab === "faceit" && <FaceitTab data={data} />}
      </div>
    </div>
  );
}
