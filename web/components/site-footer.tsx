"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Wordmark } from "./brand-mark";
import { useNetwork } from "./network-provider";

export function SiteFooter() {
  const { network } = useNetwork();
  const external = [
    { label: "Arcade package", href: network.links.arcade },
    { label: "Hub realm", href: network.links.hub },
    { label: "Cards realm", href: network.links.cards },
    { label: "Gno.land docs", href: network.links.docs },
  ];

  return (
    <footer className="mt-24 border-t border-ink-700/80 bg-ink-950/60">
      <div className="wrap grid gap-10 py-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <Link href="/" aria-label="Gizmo Arcade home" className="inline-block rounded-[10px]">
            <Wordmark />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            Bite-sized arcade games with one persistent pass, a shared leaderboard, and payouts settled
            inside the same Gno transaction.
          </p>
          <p className="mt-5 inline-flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.16em] text-lime">
            <span className="status-dot" /> Insert coin. Play on-chain.
          </p>
        </div>

        <div className="lg:col-span-2">
          <p className="tiny-caps text-muted">Play</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/" className="text-paper/90 transition-colors hover:text-lime">
                Arcade floor
              </Link>
            </li>
            <li>
              <Link href="/play/cards" className="text-paper/90 transition-colors hover:text-lime">
                Gizmo Cards
              </Link>
            </li>
            <li>
              <Link href="/leaderboard" className="text-paper/90 transition-colors hover:text-lime">
                Leaderboard
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-3">
          <p className="tiny-caps text-muted">Build</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {external.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-paper/90 transition-colors hover:text-lime"
                >
                  {item.label}
                  <ArrowUpRight size={13} className="text-muted" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-2">
          <p className="tiny-caps text-muted">Network</p>
          <dl className="mt-4 space-y-3 text-xs">
            <div>
              <dt className="text-muted">Network</dt>
              <dd className="num mt-0.5 text-paper">{network.name}</dd>
            </div>
            <div>
              <dt className="text-muted">Chain</dt>
              <dd className="num mt-0.5 text-paper">{network.chainId}</dd>
            </div>
            <div>
              <dt className="text-muted">RPC</dt>
              <dd className="num mt-0.5 break-all text-paper">{network.rpcHost}</dd>
            </div>
            <div>
              <dt className="text-muted">Replay</dt>
              <dd className="num mt-0.5 text-paper">SolveDeck(seed)</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="border-t border-ink-700/80">
        <div className="wrap flex flex-col gap-2 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>2026 Gizmo Arcade. Independent build on Gno.land.</p>
          <p>Play responsibly. Wager only what you can afford to lose.</p>
        </div>
      </div>
    </footer>
  );
}
