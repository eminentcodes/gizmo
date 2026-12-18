"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Bomb,
  CheckCircle2,
  ChevronRight,
  Code2,
  Dices,
  Lock,
  TrendingUp,
} from "lucide-react";
import { PlayingCard } from "@/components/playing-card";
import { useNetwork } from "@/components/network-provider";
import type { LobbyData } from "./use-lobby";

const UPCOMING = [
  {
    id: "high-low",
    name: "High-Low",
    tagline: "Call the next card. Cash out before the run ends.",
    icon: TrendingUp,
  },
  {
    id: "gnodice",
    name: "GnoDice",
    tagline: "Roll over or under a target. Every roll replayable.",
    icon: Dices,
  },
  {
    id: "mines",
    name: "Mines",
    tagline: "Reveal tiles, build a multiplier, step off the grid.",
    icon: Bomb,
  },
] as const;

export function ArcadeFloor({ lobby }: { lobby: LobbyData | null }) {
  const { network } = useNetwork();
  const cardsInfo = lobby?.games.find((game) => game.id === "cards");
  const cardsLive = lobby?.source === "chain" && Boolean(cardsInfo?.active);
  const cardsStatus = cardsLive
    ? "Live on hub"
    : lobby?.source === "demo"
      ? "Demo ready"
      : "Ready to register";

  return (
    <section id="arcade" className="wrap scroll-mt-24 py-20 sm:py-24">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="label text-lime">The arcade floor</p>
          <h2 className="display mt-4 text-3xl text-paper sm:text-4xl">
            PICK A CABINET. KEEP YOUR PASS.
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-muted">
          Each game is its own Gno realm. They share one registry, one profile, and one payout
          reputation, so a new cabinet never starts from an empty room.
        </p>
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-12">
        <article className="panel-raised scroll-reveal overflow-hidden lg:col-span-7">
          <div className="bulbs opacity-70" />
          <div className="grid gap-6 p-6 sm:grid-cols-[1fr_210px] sm:items-center sm:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge badge-lime">Flagship cabinet</span>
                <span className={`badge ${cardsLive ? "badge-lime" : "badge-sky"}`}>{cardsStatus}</span>
              </div>
              <h3 className="display mt-5 text-2xl text-paper sm:text-[1.8rem]">GIZMO CARDS</h3>
              <p className="mt-3 text-base leading-relaxed text-muted">
                On-chain blackjack dealt in seconds. Take a free practice hand or put ugnot on the table
                and get paid in the same transaction.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-paper/90">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-lime" />
                  Wagers from 0.1 to 10 GNO, or zero-stake practice
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-lime" />
                  Natural blackjack pays 2.5x. Every other win pays 2x.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-lime" />
                  Dealer stands on all 17. Push returns your stake.
                </li>
              </ul>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/play/cards" className="btn btn-primary">
                  Take a seat <ArrowUpRight size={16} />
                </Link>
                <a href={network.links.cards} target="_blank" rel="noreferrer" className="btn btn-secondary">
                  Read the rules
                </a>
              </div>
            </div>

            <div className="relative hidden h-[240px] sm:block" aria-hidden="true">
              <div className="absolute inset-0 rounded-[18px] border border-lime/15 bg-ink-950/70" />
              <div className="dot-grid absolute inset-0 rounded-[18px] opacity-40" />
              <div className="absolute left-2 top-11 rotate-[-10deg]">
                <PlayingCard card={51} size="lg" />
              </div>
              <div className="absolute right-0 top-16 rotate-[8deg]">
                <PlayingCard card={37} size="lg" delay={90} />
              </div>
              <span className="badge badge-gold absolute bottom-4 left-1/2 -translate-x-1/2">
                Natural = 2.5x
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-ink-700/80 px-6 py-3.5 sm:px-8">
            <span className="font-mono text-[0.66rem] text-muted">
              {network.links.cards.replace("https://", "")}
            </span>
            <span className="tiny-caps text-muted">Flagship module</span>
          </div>
        </article>

        <div className="flex flex-col gap-4 lg:col-span-5">
          {UPCOMING.map((cabinet) => {
            const Icon = cabinet.icon;
            return (
              <div key={cabinet.id} className="panel-flat flex items-center gap-4 p-4 sm:p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] border border-ink-600 bg-ink-950 text-muted">
                  <Icon size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm text-paper">{cabinet.name.toUpperCase()}</h3>
                    <span className="inline-flex items-center gap-1 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted">
                      <Lock size={11} /> In development
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-snug text-muted">{cabinet.tagline}</p>
                </div>
              </div>
            );
          })}

          <Link
            href="#builders"
            className="group flex flex-1 items-center gap-4 rounded-[20px] border border-dashed border-lime/35 bg-lime/[0.04] p-4 transition-colors hover:border-lime/70 hover:bg-lime/[0.07] sm:p-5"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] border border-lime/30 bg-ink-950 text-lime">
              <Code2 size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-sm text-lime">YOUR GAME HERE</h3>
              <p className="mt-1.5 text-sm leading-snug text-muted">
                Build a standalone realm. Register once. Inherit the whole arcade.
              </p>
            </div>
            <ChevronRight
              size={18}
              className="shrink-0 text-lime transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
