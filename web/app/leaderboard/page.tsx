"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronRight, Crown, Flame, Trophy } from "lucide-react";
import { AddressSigil } from "@/components/address-sigil";
import { SourceBadge } from "@/components/source-badge";
import { useNetwork } from "@/components/network-provider";
import { getLeaderboard } from "@/lib/chain";
import { DEMO_LEADERBOARD } from "@/lib/demo";
import { formatBps, formatNumber, shortAddress } from "@/lib/format";
import type { DataSource, LeaderboardEntry } from "@/lib/types";

interface BoardState {
  entries: LeaderboardEntry[];
  source: DataSource;
  reason?: string;
}

function BoardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="grid gap-4 md:grid-cols-3 md:items-end">
        {[2, 1, 3].map((rank) => (
          <div
            key={rank}
            className={`skeleton rounded-[20px] ${rank === 1 ? "h-[300px]" : "h-[240px]"} ${
              rank === 2 ? "md:order-first" : ""
            }`}
          />
        ))}
      </div>
      <div className="panel-flat mt-8 overflow-hidden">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 border-b border-ink-700/70 px-5 py-4 last:border-b-0">
            <span className="skeleton h-8 w-8 rounded-[10px]" />
            <span className="skeleton h-8 w-8 rounded-[10px]" />
            <span className="skeleton h-4 flex-1" />
            <span className="skeleton h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

function PodiumCard({ entry, featured = false }: { entry: LeaderboardEntry; featured?: boolean }) {
  return (
    <article
      className={`${
        featured ? "panel-raised md:min-h-[300px]" : "panel-flat md:min-h-[244px]"
      } relative flex flex-col justify-between overflow-hidden p-5 sm:p-6`}
    >
      {featured && (
        <>
          <div className="bulbs absolute inset-x-0 top-0 opacity-80" />
          <span className="badge badge-gold absolute right-4 top-4">
            <Crown size={12} /> Leader
          </span>
        </>
      )}

      <div className={featured ? "pt-3" : ""}>
        <div className="flex items-center gap-3">
          <span
            className={`num grid h-9 w-9 place-items-center rounded-[10px] border text-sm ${
              entry.rank === 1
                ? "border-lime/40 bg-lime/10 text-lime"
                : entry.rank === 2
                  ? "border-sky/35 bg-sky/10 text-sky"
                  : "border-coral/35 bg-coral/10 text-coral"
            }`}
          >
            {entry.rank}
          </span>
          <AddressSigil address={entry.address} size={featured ? 46 : 40} />
          <div className="min-w-0">
            <p className="tiny-caps text-muted">
              {entry.rank === 1 ? "First seat" : entry.rank === 2 ? "Second seat" : "Third seat"}
            </p>
            <p className="num mt-1 truncate text-sm text-paper">{shortAddress(entry.address, 9, 6)}</p>
          </div>
        </div>
      </div>

      <div className="mt-7">
        <p className="label">Total XP</p>
        <p className={`display mt-2 ${featured ? "text-4xl text-lime" : "text-3xl text-paper"}`}>
          {formatNumber(entry.xp)}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-700/80 pt-4 text-sm">
          <div>
            <p className="num font-semibold text-paper">{formatBps(entry.winRateBps)}</p>
            <p className="mt-0.5 text-[0.68rem] text-muted">Win rate</p>
          </div>
          <div>
            <p className="num font-semibold text-paper">{formatNumber(entry.gamesPlayed)}</p>
            <p className="mt-0.5 text-[0.68rem] text-muted">Live rounds</p>
          </div>
        </div>
      </div>

      <Link
        href={`/profile/${entry.address}`}
        className="mt-5 inline-flex items-center justify-between rounded-[12px] border border-ink-600 bg-ink-950/60 px-3 py-2.5 text-xs font-medium text-paper transition-colors hover:border-lime/50 hover:text-lime"
      >
        View Arcade Pass
        <ChevronRight size={14} />
      </Link>
    </article>
  );
}

export default function LeaderboardPage() {
  const { network, ready } = useNetwork();
  const [board, setBoard] = useState<BoardState | null>(null);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    setBoard(null);
    const load = async () => {
      try {
        const entries = await getLeaderboard(network, 50);
        if (alive) setBoard({ entries, source: "chain" });
      } catch (caught) {
        if (!alive) return;
        setBoard({
          entries: DEMO_LEADERBOARD,
          source: "demo",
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

  const entries = board?.entries ?? [];
  const podium = entries.length >= 3 ? [entries[1], entries[0], entries[2]] : [];

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink-700/60 bg-ink-950/40">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="wrap relative py-12 sm:py-16">
          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="label text-lime">Hall of Fame</p>
              <h1 className="display mt-4 text-3xl text-paper sm:text-5xl">TOP OF THE STACK.</h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted">
                Every live round settled across the arcade feeds one global ranking. Practice rounds are
                free, stay off the board, and never earn XP.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <SourceBadge source={board?.source ?? "demo"} loading={!board} reason={board?.reason} />
              <Link href="/play/cards" className="btn btn-primary btn-sm">
                Play a live hand <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap py-10 sm:py-14">
        {!board ? (
          <BoardSkeleton />
        ) : entries.length === 0 ? (
          <div className="panel relative overflow-hidden px-6 py-16 text-center sm:py-20">
            <div className="bulbs mx-auto max-w-xs opacity-70" />
            <span className="mx-auto mt-8 grid h-14 w-14 place-items-center rounded-[16px] border border-lime/30 bg-lime/10 text-lime">
              <Trophy size={24} />
            </span>
            <h2 className="display mt-6 text-2xl text-paper sm:text-3xl">THE FIRST SEAT IS OPEN.</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
              No live rounds have settled on this hub yet. Take a seat at Gizmo Cards and the first
              Arcade Pass on the board can be yours.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/play/cards" className="btn btn-primary">
                Play Cards
              </Link>
              <Link href="/" className="btn btn-secondary">
                Back to arcade
              </Link>
            </div>
          </div>
        ) : (
          <>
            {podium.length === 3 && (
              <div className="grid gap-4 md:grid-cols-3 md:items-end">
                <div className="md:order-1">
                  <PodiumCard entry={podium[0]} />
                </div>
                <div className="md:order-2">
                  <PodiumCard entry={podium[1]} featured />
                </div>
                <div className="md:order-3">
                  <PodiumCard entry={podium[2]} />
                </div>
              </div>
            )}

            <div className={`${podium.length === 3 ? "mt-10" : ""} panel-flat overflow-hidden`}>
              <div className="flex flex-col gap-2 border-b border-ink-700/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-paper">
                  <Trophy size={15} className="text-gold" /> Global rankings
                </div>
                <div className="flex items-center gap-2 font-mono text-[0.66rem] text-muted">
                  <Flame size={13} className="text-coral" /> Sorted by XP, then wins, then best streak
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-ink-700/80">
                      <th scope="col" className="tiny-caps px-5 py-3.5 font-medium text-muted">Rank</th>
                      <th scope="col" className="tiny-caps px-5 py-3.5 font-medium text-muted">Player</th>
                      <th scope="col" className="tiny-caps px-5 py-3.5 text-right font-medium text-muted">XP</th>
                      <th scope="col" className="tiny-caps px-5 py-3.5 text-right font-medium text-muted">Live rounds</th>
                      <th scope="col" className="tiny-caps px-5 py-3.5 text-right font-medium text-muted">Win rate</th>
                      <th scope="col" className="tiny-caps px-5 py-3.5 text-right font-medium text-muted">Best streak</th>
                      <th scope="col" className="tiny-caps px-5 py-3.5 text-right font-medium text-muted">Pass</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr
                        key={entry.address}
                        className="border-b border-ink-700/60 transition-colors last:border-b-0 hover:bg-ink-750/45"
                      >
                        <td className="px-5 py-4">
                          <span
                            className={`num inline-grid h-8 min-w-8 place-items-center rounded-[10px] border px-2 text-xs ${
                              entry.rank === 1
                                ? "border-lime/35 bg-lime/10 text-lime"
                                : entry.rank === 2
                                  ? "border-sky/30 bg-sky/10 text-sky"
                                  : entry.rank === 3
                                    ? "border-coral/30 bg-coral/10 text-coral"
                                    : "border-ink-600 bg-ink-950 text-muted"
                            }`}
                          >
                            {entry.rank}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <Link href={`/profile/${entry.address}`} className="group inline-flex items-center gap-3">
                            <AddressSigil address={entry.address} size={34} />
                            <span className="num text-sm text-paper transition-colors group-hover:text-lime">
                              {entry.address}
                            </span>
                          </Link>
                        </td>
                        <td className="num px-5 py-4 text-right text-sm font-semibold text-paper">
                          {formatNumber(entry.xp)}
                        </td>
                        <td className="num px-5 py-4 text-right text-sm text-muted">
                          {formatNumber(entry.gamesPlayed)}
                        </td>
                        <td className="num px-5 py-4 text-right text-sm text-paper">
                          {formatBps(entry.winRateBps)}
                        </td>
                        <td className="num px-5 py-4 text-right text-sm text-paper">
                          {formatNumber(entry.bestStreak)}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/profile/${entry.address}`}
                            aria-label={`View Arcade Pass for ${entry.address}`}
                            className="inline-grid h-8 w-8 place-items-center rounded-full border border-ink-600 text-muted transition-colors hover:border-lime/50 hover:text-lime"
                          >
                            <ChevronRight size={15} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 rounded-[16px] border border-ink-700 bg-ink-950/40 px-5 py-4 text-xs leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between">
              <p>
                <span className="font-semibold text-paper">How XP works:</span> win 35, push 15, loss 10.
                Add 1 XP per 1 GNO wagered, capped at +10. Practice rounds earn 0.
              </p>
              <span className="tiny-caps shrink-0 text-muted">XP is set by the hub</span>
            </div>
          </>
        )}
      </section>
    </>
  );
}
