"use client";

import { AlertTriangle, CheckCircle2, EyeOff, ShieldCheck } from "lucide-react";
import { useNetwork } from "@/components/network-provider";
import { cardLabel, verifyReveal } from "@/lib/blackjack";
import type { PlayMode, TableGame } from "@/lib/types";

export function VerifyPanel({ view, mode }: { view: TableGame | null; mode: PlayMode }) {
  const { network } = useNetwork();
  const revealed = view?.status === "done" && Boolean(view.seed) && Boolean(view.deck);
  const verification = revealed && view ? verifyReveal(view) : null;

  const drawnCards =
    revealed && view
      ? [
          view.hand[0],
          view.dealer[0],
          view.hand[1],
          view.dealer[1],
          ...view.hand.slice(2),
          ...view.dealer.slice(2),
        ]
      : [];
  const topOfDeck = view?.deck ? [...view.deck].slice(-10).reverse() : [];

  return (
    <section id="verify" className="panel-flat scroll-mt-24 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-700/80 px-5 py-4 sm:px-6">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-paper">
          <ShieldCheck size={16} className="text-lime" /> Shuffle verifier
        </span>
        {!revealed ? (
          <span className="badge">
            <EyeOff size={12} /> Sealed while live
          </span>
        ) : verification?.ok ? (
          <span className="badge badge-lime">
            <CheckCircle2 size={12} /> Verified locally
          </span>
        ) : (
          <span className="badge badge-coral">
            <AlertTriangle size={12} /> Check failed
          </span>
        )}
      </div>

      {!revealed || !view || !verification ? (
        <div className="grid items-start gap-4 p-5 sm:grid-cols-[auto_1fr] sm:p-6">
          <span className="grid h-11 w-11 place-items-center rounded-[12px] border border-sky/25 bg-sky/[0.07] text-sky">
            <EyeOff size={19} />
          </span>
          <div>
            <h2 className="display text-lg text-paper sm:text-xl">THE DECK STAYS SEALED WHILE LIVE.</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
              The realm commits a shuffle seed when the hand is dealt. Only the dealer&apos;s upcard is
              public until the hand settles. Then the seed, client seed, every dealt card, and the
              remaining deck unlock here for an exact replay.
            </p>
          </div>
          <div className="rounded-[12px] border border-ink-700 bg-ink-950/60 p-4 font-mono text-[0.68rem] leading-relaxed text-muted sm:col-span-2">
            <span className="text-paper">seed</span> = FNV-1a(client seed | player | height | unix nano |
            nonce) <span className="text-lime">-&gt;</span> SplitMix64 <span className="text-lime">-&gt;</span>{" "}
            Fisher-Yates <span className="text-lime">-&gt;</span> 52-card deck
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12">
          <div className="border-b border-ink-700/80 p-5 sm:p-6 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div className="flex items-start gap-2.5">
              {verification.ok ? (
                <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-lime" />
              ) : (
                <AlertTriangle size={17} className="mt-0.5 shrink-0 text-coral" />
              )}
              <p className={`text-sm leading-relaxed ${verification.ok ? "text-paper" : "text-[#ffc0b8]"}`}>
                {verification.reason}
              </p>
            </div>

            <dl className="mt-5 space-y-3">
              <div>
                <dt className="label">Revealed seed</dt>
                <dd className="num mt-1.5 break-all rounded-[10px] border border-ink-700 bg-ink-950/70 px-3 py-2.5 text-xs text-paper">
                  {view.seed}
                </dd>
              </div>
              <div>
                <dt className="label">Client seed</dt>
                <dd className="num mt-1.5 break-all rounded-[10px] border border-ink-700 bg-ink-950/70 px-3 py-2.5 text-xs text-paper">
                  {view.clientSeed || "(empty)"}
                </dd>
              </div>
              <div>
                <dt className="label">Replay call</dt>
                <dd className="num mt-1.5 break-all rounded-[10px] border border-ink-700 bg-ink-950/70 px-3 py-2.5 text-xs text-lime">
                  SolveDeck({view.seed})
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-[0.7rem] leading-relaxed text-muted">
              Source of truth: <span className="font-mono text-paper">{network.cardsRealm}/deck.gno</span>.
              The same verification runs on-chain through <span className="font-mono text-paper">SolveDeck(seed)</span>.
            </p>
          </div>

          <div className="p-5 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="label">Deal order, reconstructed</p>
              <span className="badge">{drawnCards.length} cards drawn</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {drawnCards.map((card, index) => (
                <span
                  key={`${index}-${card}`}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-ink-600 bg-ink-950 px-2 py-1 font-mono text-[0.7rem] text-paper"
                >
                  <span className="text-muted">{index + 1}</span>
                  {cardLabel(card)}
                </span>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <p className="label">Remaining deck, next card first</p>
              <span className="badge">{view.deck?.length ?? 0} left</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {topOfDeck.map((card, index) => (
                <span
                  key={`${index}-${card}`}
                  className="inline-block rounded-[8px] border border-ink-600 bg-ink-950 px-2 py-1 font-mono text-[0.7rem] text-muted"
                >
                  {cardLabel(card)}
                </span>
              ))}
              {(view.deck?.length ?? 0) > 10 && (
                <span className="inline-flex items-center px-1 font-mono text-[0.68rem] text-muted">
                  +{(view.deck?.length ?? 0) - 10} more
                </span>
              )}
            </div>

            <p className="mt-5 text-[0.7rem] leading-relaxed text-muted">
              {mode === "chain"
                ? "These values came from GetGameJSON for the settled hand. The replay ran in this browser with the same BigInt SplitMix64 wrap-around as Gno uint64."
                : "These values came from the local demo hand. The replay ran in this browser with the same BigInt SplitMix64 wrap-around as Gno uint64."}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
