"use client";

import { useEffect, useState } from "react";
import { getGames, getHubStats, getLeaderboard, getRecentMatches } from "@/lib/chain";
import { useNetwork } from "@/components/network-provider";
import {
  DEMO_GAMES,
  DEMO_LEADERBOARD,
  DEMO_RECENT_MATCHES,
  DEMO_STATS,
} from "@/lib/demo";
import type {
  DataSource,
  GameInfo,
  HubStats,
  LeaderboardEntry,
  MatchRecord,
} from "@/lib/types";

export interface LobbyData {
  stats: HubStats;
  games: GameInfo[];
  leaderboard: LeaderboardEntry[];
  recent: MatchRecord[];
  source: DataSource;
  reason?: string;
}

const DEMO_FALLBACK: LobbyData = {
  stats: DEMO_STATS,
  games: DEMO_GAMES,
  leaderboard: DEMO_LEADERBOARD.slice(0, 6),
  recent: DEMO_RECENT_MATCHES.slice(0, 7),
  source: "demo",
};

export function useLobby(): LobbyData | null {
  const { network, ready } = useNetwork();
  const [lobby, setLobby] = useState<LobbyData | null>(null);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    setLobby(null);

    const load = async () => {
      try {
        const [stats, games, leaderboard, recent] = await Promise.all([
          getHubStats(network),
          getGames(network),
          getLeaderboard(network, 6),
          getRecentMatches(network, 7),
        ]);
        if (!alive) return;
        setLobby({ stats, games, leaderboard, recent, source: "chain" });
      } catch (caught) {
        if (!alive) return;
        setLobby({
          ...DEMO_FALLBACK,
          reason: caught instanceof Error ? caught.message : "RPC unreachable",
        });
      }
    };

    void load();
    const timer = window.setInterval(() => void load(), 30_000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [network, ready]);

  return lobby;
}
