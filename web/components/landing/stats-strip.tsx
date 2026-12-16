import { SourceBadge } from "@/components/source-badge";
import { formatNumber } from "@/lib/format";
import type { LobbyData } from "./use-lobby";
import { Skeleton } from "./shared";

export function StatsStrip({ lobby }: { lobby: LobbyData | null }) {
  const stats = lobby?.stats;
  return (
    <>
      <section className="border-b border-ink-700/60 bg-ink-950/50">
        <div className="wrap py-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="label text-paper">The floor right now</p>
            <SourceBadge source={lobby?.source ?? "demo"} loading={!lobby} reason={lobby?.reason} />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
            {stats ? (
              <>
                <div>
                  <p className="display text-2xl text-paper sm:text-3xl">{formatNumber(stats.games)}</p>
                  <p className="label mt-1.5">{stats.activeGames} active cabinets</p>
                </div>
                <div>
                  <p className="display text-2xl text-paper sm:text-3xl">{formatNumber(stats.players)}</p>
                  <p className="label mt-1.5">Arcade Passes</p>
                </div>
                <div>
                  <p className="display text-2xl text-paper sm:text-3xl">{formatNumber(stats.rounds)}</p>
                  <p className="label mt-1.5">Rounds settled</p>
                </div>
                <div>
                  <p className="display text-2xl text-lime sm:text-3xl">{formatNumber(stats.totalXp)}</p>
                  <p className="label mt-1.5">XP on the board</p>
                </div>
              </>
            ) : (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index}>
                  <Skeleton className="h-8 w-24" />
                  <Skeleton className="mt-2 h-3 w-28" />
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <div
        className="marquee-mask overflow-hidden border-b border-ink-700/60 bg-ink-900 py-3.5"
        aria-label="Arcade modules"
      >
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
              {["GIZMO CARDS", "HIGH-LOW", "GNODICE", "MINES", "BRING YOUR OWN CABINET"].map(
                (item, index) => (
                  <span key={`${copy}-${item}`} className="flex items-center">
                    <span
                      className={`px-6 font-display text-sm tracking-[0.04em] sm:text-base ${
                        index === 0 ? "text-lime" : index === 4 ? "text-gold" : "text-paper/80"
                      }`}
                    >
                      {item}
                    </span>
                    <span className="h-1.5 w-1.5 rotate-45 bg-ink-600" aria-hidden="true" />
                  </span>
                ),
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
