import Link from "next/link";
import { ArrowUpRight, ChevronRight, Trophy } from "lucide-react";
import { AddressSigil } from "@/components/address-sigil";
import { SourceBadge } from "@/components/source-badge";
import { formatNumber, outcomeLabel, shortAddress } from "@/lib/format";
import type { LobbyData } from "./use-lobby";
import { Skeleton, netResult, outcomeTone } from "./shared";

export function LiveFloor({ lobby }: { lobby: LobbyData | null }) {
  const recent = lobby?.recent ?? [];
  const leaderboard = lobby?.leaderboard ?? [];

  return (
    <section className="border-y border-ink-700/60 bg-ink-950/40">
      <div className="wrap py-20 sm:py-24">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="label text-lime">Live floor</p>
            <h2 className="display mt-4 text-3xl text-paper sm:text-4xl">
              RECENT HANDS. REAL PLAYERS.
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <SourceBadge source={lobby?.source ?? "demo"} loading={!lobby} reason={lobby?.reason} />
            <Link href="/leaderboard" className="btn btn-secondary btn-sm">
              Full Hall of Fame <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Match feed */}
          <div className="panel-flat scroll-reveal overflow-hidden lg:col-span-7">
            <div className="flex items-center justify-between border-b border-ink-700/80 px-5 py-4">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-paper">
                <span className="status-dot" /> Latest settled rounds
              </span>
              <span className="tiny-caps text-muted">Hub feed</span>
            </div>

            {!lobby ? (
              <div className="divide-y divide-ink-700/70">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-4 px-5 py-4">
                    <Skeleton className="h-6 w-14 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-3.5 w-36" />
                      <Skeleton className="mt-2 h-3 w-52" />
                    </div>
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
              </div>
            ) : recent.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <p className="font-display text-lg text-paper">THE TABLE IS WARM.</p>
                <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                  No live rounds have settled on this hub yet. Take the first seat.
                </p>
                <Link href="/play/cards" className="btn btn-primary btn-sm mt-5">
                  Play Cards
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-ink-700/70">
                {recent.map((match) => {
                  const net = netResult(match);
                  return (
                    <li key={match.seq} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                      <span className={`badge w-[62px] justify-center ${outcomeTone(match.outcome)}`}>
                        {outcomeLabel(match.outcome)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/profile/${match.player}`}
                            className="num text-sm text-paper transition-colors hover:text-lime"
                          >
                            {shortAddress(match.player, 7, 5)}
                          </Link>
                          {match.practice && <span className="badge">Practice</span>}
                        </div>
                        <p className="mt-1 truncate text-xs text-muted">{match.detail}</p>
                      </div>
                      <div className="text-right">
                        <p className={`num text-sm ${net.tone}`}>{net.text}</p>
                        <p className="num mt-1 text-[0.65rem] text-muted">
                          block {formatNumber(match.height)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Leaderboard preview */}
          <div className="panel-flat scroll-reveal flex flex-col overflow-hidden lg:col-span-5">
            <div className="flex items-center justify-between border-b border-ink-700/80 px-5 py-4">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-paper">
                <Trophy size={15} className="text-gold" /> Top of the board
              </span>
              <span className="tiny-caps text-muted">By XP</span>
            </div>

            {!lobby ? (
              <div className="flex-1 divide-y divide-ink-700/70">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-3 px-5 py-3.5">
                    <Skeleton className="h-8 w-8 rounded-[10px]" />
                    <Skeleton className="h-4 flex-1" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                ))}
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-5 py-12 text-center">
                <p className="font-display text-lg text-paper">THE FIRST SEAT IS OPEN.</p>
                <p className="mt-2 max-w-xs text-sm text-muted">
                  Settle one live round and your Arcade Pass lands here.
                </p>
                <Link href="/play/cards" className="btn btn-primary btn-sm mt-5">
                  Be first on the board
                </Link>
              </div>
            ) : (
              <ol className="flex-1 divide-y divide-ink-700/70">
                {leaderboard.slice(0, 6).map((entry) => (
                  <li key={entry.address}>
                    <Link
                      href={`/profile/${entry.address}`}
                      className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-ink-750/60"
                    >
                      <span
                        className={`num grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border text-xs ${
                          entry.rank === 1
                            ? "border-lime/35 bg-lime/10 text-lime"
                            : "border-ink-600 bg-ink-950 text-muted"
                        }`}
                      >
                        {entry.rank}
                      </span>
                      <AddressSigil address={entry.address} size={30} />
                      <div className="min-w-0 flex-1">
                        <p className="num truncate text-sm text-paper transition-colors group-hover:text-lime">
                          {shortAddress(entry.address, 8, 5)}
                        </p>
                        <p className="mt-0.5 text-[0.68rem] text-muted">
                          {formatNumber(entry.gamesPlayed)} live rounds
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="num text-sm font-semibold text-paper">{formatNumber(entry.xp)}</p>
                        <p className="tiny-caps mt-0.5 text-muted">XP</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            )}

            <div className="border-t border-ink-700/80 p-4">
              <Link href="/leaderboard" className="btn btn-secondary btn-sm btn-block">
                View the full leaderboard <ChevronRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
