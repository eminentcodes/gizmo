"use client";

import { useCallback, useEffect, useState } from "react";
import { RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { PlayingCard } from "./playing-card";
import {
  randomClientSeed,
  standDemoHand,
  startDemoHand,
  type DemoHand,
} from "@/lib/blackjack";
import { formatGno, outcomeLabel } from "@/lib/format";

export function HeroDemoTable() {
  const [hand, setHand] = useState<DemoHand | null>(null);
  const [round, setRound] = useState(0);

  const deal = useCallback(() => {
    const next = standDemoHand(startDemoHand(500_000, randomClientSeed(), "demo-table"));
    setHand(next);
    setRound((value) => value + 1);
  }, []);

  useEffect(() => {
    deal();
  }, [deal]);

  const outcomeTone =
    hand?.outcome === "win" ? "badge-lime" : hand?.outcome === "push" ? "badge-gold" : "badge-coral";

  return (
    <div className="panel-raised overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div>
          <p className="tiny-caps text-lime">Gizmo Cards / demo table</p>
          <p className="mt-1.5 font-display text-[0.98rem] text-paper">BLACKJACK, ON-CHAIN</p>
        </div>
        <span className="badge badge-lime">
          <span className="status-dot blink-dot" /> Demo play
        </span>
      </div>
      <div className="bulbs opacity-70" />

      <div className="table-felt dot-grid relative px-4 py-5 sm:px-6 sm:py-6">
        <div className="pointer-events-none absolute inset-3 rounded-[16px] border border-lime/10" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="tiny-caps text-muted">Dealer</span>
            <span className="font-mono text-[0.64rem] text-muted">Stands on all 17</span>
          </div>
          <div className="mt-3 flex min-h-[112px] flex-wrap items-center justify-center gap-2">
            {hand ? (
              hand.dealer.map((card, index) => (
                <PlayingCard key={`dealer-${round}-${index}`} card={card} size="md" delay={index * 80 + 160} />
              ))
            ) : (
              <>
                <div className="h-[108px] w-[76px] rounded-[14px] border border-dashed border-ink-600 bg-ink-850/40" />
                <div className="h-[108px] w-[76px] rounded-[14px] border border-dashed border-ink-600 bg-ink-850/40" />
              </>
            )}
            {hand && (
              <span className="num ml-1 rounded-full border border-ink-600 bg-ink-950/80 px-2.5 py-1 text-xs text-paper">
                {hand.dealerTotal}
              </span>
            )}
          </div>

          <div className="my-3 flex items-center gap-3">
            <span className="h-px flex-1 bg-ink-600/80" />
            {hand ? (
              <span className={`badge ${outcomeTone}`}>{outcomeLabel(hand.outcome)}</span>
            ) : (
              <span className="badge">Shuffling</span>
            )}
            <span className="h-px flex-1 bg-ink-600/80" />
          </div>

          <div className="flex min-h-[112px] flex-wrap items-center justify-center gap-2">
            {hand ? (
              hand.hand.map((card, index) => (
                <PlayingCard key={`player-${round}-${index}`} card={card} size="md" delay={index * 80} />
              ))
            ) : (
              <>
                <div className="h-[108px] w-[76px] rounded-[14px] border border-dashed border-ink-600 bg-ink-850/40" />
                <div className="h-[108px] w-[76px] rounded-[14px] border border-dashed border-ink-600 bg-ink-850/40" />
              </>
            )}
            {hand && (
              <span className="num ml-1 rounded-full border border-lime/30 bg-ink-950/80 px-2.5 py-1 text-xs text-lime">
                {hand.playerTotal}
              </span>
            )}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="tiny-caps text-muted">You</span>
            <span className="font-mono text-[0.64rem] text-muted">Natural pays 2.5x</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-ink-700/80 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-h-[44px]">
          {hand ? (
            <>
              <p className="text-sm font-semibold text-paper">
                {hand.outcome === "win" ? (
                  <span className="inline-flex items-center gap-1.5 text-lime">
                    <Sparkles size={14} /> Paid {formatGno(hand.payout)}
                  </span>
                ) : hand.outcome === "push" ? (
                  <span className="text-gold">Stake returned</span>
                ) : (
                  <span className="text-coral">House takes this one</span>
                )}
              </p>
              <p className="mt-1 font-mono text-[0.66rem] text-muted">{hand.detail}</p>
            </>
          ) : (
            <p className="text-sm text-muted">Shuffling a fresh 52-card deck.</p>
          )}
        </div>
        <button type="button" className="btn btn-primary btn-sm shrink-0" onClick={deal}>
          <RotateCcw size={15} /> Deal demo hand
        </button>
      </div>
      <div className="flex items-center gap-2 border-t border-ink-700/80 px-4 py-3 text-[0.7rem] text-muted sm:px-5">
        <ShieldCheck size={14} className="shrink-0 text-lime" />
        Every card replays from SolveDeck(seed). No wallet needed for this table.
      </div>
    </div>
  );
}
