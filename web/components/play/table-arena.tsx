"use client";

import { Lock, Octagon, ShieldCheck, Sparkles } from "lucide-react";
import { PlayingCard } from "@/components/playing-card";
import { useNetwork } from "@/components/network-provider";
import { isSoftHand } from "@/lib/blackjack";
import { formatGno, outcomeLabel } from "@/lib/format";
import type { HouseStats, PlayMode, TableGame } from "@/lib/types";

function GhostSlots() {
  return (
    <>
      <div className="h-[128px] w-[90px] rounded-[14px] border border-dashed border-ink-600/80 bg-ink-850/35 sm:h-[152px] sm:w-[108px]" />
      <div className="h-[128px] w-[90px] rounded-[14px] border border-dashed border-ink-600/80 bg-ink-850/35 sm:h-[152px] sm:w-[108px]" />
    </>
  );
}

export function TableArena({
  view,
  mode,
  house,
  epoch,
  busyLabel,
  lastTx,
}: {
  view: TableGame | null;
  mode: PlayMode;
  house: HouseStats;
  epoch: number;
  busyLabel?: string | null;
  lastTx?: string | null;
}) {
  const { network } = useNetwork();
  const active = view?.status === "player";
  const done = view?.status === "done";
  const playerSoft = view ? isSoftHand(view.hand) : false;

  const outcomeClass =
    view?.outcome === "win" ? "badge-lime" : view?.outcome === "push" ? "badge-gold" : "badge-coral";

  return (
    <div className="panel-raised overflow-hidden">
      {/* Cabinet header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-[10px] border border-lime/30 bg-ink-950 font-display text-sm text-lime">
            G
          </span>
          <div>
            <p className="tiny-caps text-muted">Gizmo Cards / table</p>
            <p className="mt-0.5 font-display text-sm text-paper sm:text-base">BLACKJACK</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {view?.practice && view.status !== "player" && <span className="badge">Practice</span>}
          <span className={`badge ${mode === "chain" ? "badge-lime" : "badge-gold"}`}>
            <span className={`status-dot ${mode === "chain" ? "" : "status-dot-demo"}`} />
            {mode === "chain" ? `On-chain / ${network.chainId}` : "Demo table"}
          </span>
        </div>
      </div>
      <div className="bulbs opacity-70" />

      {/* Felt */}
      <div className="table-felt dot-grid relative overflow-hidden px-3 py-5 sm:px-6 sm:py-7">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid select-none place-items-center font-display text-5xl text-lime/[0.035] sm:text-7xl"
        >
          GIZMO
        </span>
        <div className="pointer-events-none absolute inset-3 rounded-[18px] border border-lime/10 sm:inset-4" />

        <div className="relative">
          {/* Dealer */}
          <div className="flex items-center justify-between px-1">
            <span className="tiny-caps text-muted">Dealer</span>
            <span className="font-mono text-[0.64rem] text-muted">Stands on all 17</span>
          </div>
          <div className="mt-3 flex min-h-[132px] flex-wrap items-center justify-center gap-2 sm:min-h-[158px] sm:gap-3">
            {view ? (
              <>
                {view.dealer.map((card, index) => (
                  <PlayingCard
                    key={`dealer-${epoch}-${index}`}
                    card={card}
                    size="lg"
                    delay={index * 75 + 130}
                  />
                ))}
                {view.dealerHidden && view.dealer.length > 0 && (
                  <PlayingCard hidden size="lg" delay={view.dealer.length * 75 + 130} label="Dealer hole card" />
                )}
                {view.dealer.length > 0 && (
                  <span
                    className={`num ml-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
                      view.dealerHidden
                        ? "border-ink-600 bg-ink-950/85 text-muted"
                        : "border-ink-600 bg-ink-950/85 text-paper"
                    }`}
                  >
                    {view.dealerHidden ? <Lock size={11} /> : null}
                    {view.dealerHidden ? `Upcard ${view.dealerTotal}` : `Total ${view.dealerTotal}`}
                  </span>
                )}
              </>
            ) : (
              <GhostSlots />
            )}
          </div>

          {/* Status rail */}
          <div className="my-3 flex items-center gap-3 sm:my-4">
            <span className="h-px flex-1 bg-ink-600/80" />
            <div className="flex min-h-[38px] max-w-[78%] flex-col items-center justify-center text-center">
              {!view ? (
                <>
                  <span className="badge">Table open</span>
                  <span className="mt-1.5 hidden text-xs text-muted sm:block">
                    Set a wager and deal when you are ready.
                  </span>
                </>
              ) : active ? (
                <>
                  <span className="badge badge-lime">
                    <span className="status-dot blink-dot" /> {busyLabel || "Your move"}
                  </span>
                  <span className="mt-1.5 hidden text-xs text-muted sm:block">
                    Hit for another card or stand. Dealer plays out from 16 and below.
                  </span>
                </>
              ) : done ? (
                <>
                  <span className={`badge ${outcomeClass}`}>
                    {view.outcome === "win" && <Sparkles size={12} />}
                    {outcomeLabel(view.outcome)}
                  </span>
                  <p className="mt-2 text-sm font-semibold text-paper">
                    {view.outcome === "win"
                      ? view.practice
                        ? "Winning practice hand."
                        : `Paid ${formatGno(view.payout)}.`
                      : view.outcome === "push"
                        ? view.practice
                          ? "Practice push."
                          : `Stake returned: ${formatGno(view.payout)}.`
                        : "House takes this hand."}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{view.detail}</p>
                </>
              ) : null}
            </div>
            <span className="h-px flex-1 bg-ink-600/80" />
          </div>

          {/* Player */}
          <div className="flex min-h-[132px] flex-wrap items-center justify-center gap-2 sm:min-h-[158px] sm:gap-3">
            {view ? (
              <>
                {view.hand.map((card, index) => (
                  <PlayingCard
                    key={`player-${epoch}-${index}`}
                    card={card}
                    size="lg"
                    delay={index * 75}
                  />
                ))}
                <span className="num ml-1 inline-flex items-center gap-1.5 rounded-full border border-lime/30 bg-ink-950/85 px-2.5 py-1 text-xs text-lime">
                  {playerSoft ? `Soft ${view.playerTotal}` : `Total ${view.playerTotal}`}
                </span>
              </>
            ) : (
              <GhostSlots />
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="tiny-caps text-muted">Player seat</span>
            <div className="flex items-center gap-2">
              {view?.playerNatural && view.status === "done" && (
                <span className="badge badge-gold">Natural 21</span>
              )}
              {view ? (
                <span className="badge">
                  {view.practice ? "Practice / 0 GNO" : `Wager ${formatGno(view.wager)}`}
                </span>
              ) : (
                <span className="font-mono text-[0.64rem] text-muted">
                  Range {formatGno(house.minWager)} to {formatGno(house.maxWager)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-ink-700/80 px-4 py-3.5 text-[0.68rem] text-muted sm:px-6">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck size={14} className="shrink-0 text-lime" />
          Fisher-Yates shuffle committed when the hand is dealt
        </span>
        <span className="flex items-center gap-4 font-mono">
          <span>2.5x natural / 2x win / push returns stake</span>
          {lastTx && (
            <span className="hidden items-center gap-1 text-sky sm:inline-flex" title={lastTx}>
              <Octagon size={11} /> tx {lastTx.slice(0, 10)}...
            </span>
          )}
        </span>
      </div>
    </div>
  );
}
