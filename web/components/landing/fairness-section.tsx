"use client";

import Link from "next/link";
import { ArrowUpRight, ShieldCheck, Terminal } from "lucide-react";
import { useNetwork } from "@/components/network-provider";
import { cardLabel, solveDeck } from "@/lib/blackjack";

const SAMPLE_SEED = "12648430";
const SAMPLE_DEAL = [...solveDeck(SAMPLE_SEED).slice(44)].reverse();

export function FairnessSection() {
  const { network } = useNetwork();
  return (
    <section className="wrap py-20 sm:py-24">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="scroll-reveal lg:col-span-5">
          <p className="label text-lime">Fair by replay</p>
          <h2 className="display mt-4 text-3xl text-paper sm:text-4xl">THE DECK SHOWS ITS WORK.</h2>
          <p className="mt-5 text-base leading-relaxed text-muted">
            No shuffled black box. The realm commits a shuffle seed when cards are dealt, hides the
            dealer hole card while the hand is live, and reveals the seed and full deck the moment it
            settles. Anyone can replay every card in a browser or on the command line.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-paper/90">
            {[
              "SplitMix64 drives a Fisher-Yates shuffle over a fresh 52-card deck.",
              "Seed = client seed + player + block height + timestamp + realm nonce.",
              "Gizmo Cards, SolveDeck(seed) and the browser verifier use the same math.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-lime" />
                {item}
              </li>
            ))}
          </ul>
          <Link href="/play/cards#verify" className="btn btn-secondary mt-7">
            Open the live verifier <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="panel scroll-reveal overflow-hidden lg:col-span-7">
          <div className="flex items-center justify-between gap-3 border-b border-ink-700 px-4 py-3.5 sm:px-5">
            <span className="inline-flex items-center gap-2">
              <Terminal size={15} className="text-lime" />
              <span className="tiny-caps text-paper">Verifier / Gizmo Cards</span>
            </span>
            <span className="badge badge-lime">Replayable</span>
          </div>
          <div className="p-4 font-mono text-[0.7rem] leading-relaxed sm:p-6 sm:text-xs">
            <p className="text-muted">$ gnokey query vm/qeval \</p>
            <p className="break-all pl-4 text-sky">
              {network.cardsRealm}.GetGameJSON(&quot;g1...&quot;)
            </p>

            <div className="mt-5 rounded-[14px] border border-ink-700 bg-ink-900/80 p-4">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-muted">seed</span>
                <span className="text-paper">{SAMPLE_SEED}</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-muted">SolveDeck(seed)[44..51]</span>
                {SAMPLE_DEAL.map((card, index) => (
                  <span
                    key={`${card}-${index}`}
                    className="inline-block rounded-[6px] border border-ink-600 bg-ink-950 px-1.5 py-0.5 text-paper"
                  >
                    {cardLabel(card)}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              {[
                "shuffle == SplitMix64 + Fisher-Yates",
                "dealer hole card hidden while hand is live",
                "seed + remaining deck revealed on settle",
              ].map((line) => (
                <p key={line} className="flex items-start gap-2.5">
                  <span className="text-lime">OK</span>
                  <span className="text-muted">{line}</span>
                </p>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-ink-700 px-4 py-3 text-[0.68rem] text-muted sm:px-5">
            <span>52 cards. 0 trust.</span>
            <span className="num">state: {network.rpcHost}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
