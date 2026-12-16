import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { HeroDemoTable } from "@/components/hero-demo-table";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-ink-700/60">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(7,11,20,0.2)_0%,rgba(7,11,20,0.86)_72%,#070b14_100%)]"
        aria-hidden="true"
      />
      <div className="wrap relative grid gap-12 py-14 sm:py-20 lg:grid-cols-12 lg:items-center lg:gap-10 lg:py-24">
        <div className="enter-up lg:col-span-7">
          <span className="inline-flex items-center gap-2 rounded-full border border-lime/25 bg-lime/[0.06] px-3 py-1.5">
            <span className="status-dot blink-dot" />
            <span className="tiny-caps text-lime">The arcade layer for Gno.land</span>
          </span>

          <h1 className="display mt-6 text-[1.95rem] leading-[0.97] sm:text-[3.15rem] lg:text-[clamp(2.85rem,5vw,4.1rem)]">
            <span className="block text-paper">INSERT COIN.</span>
            <span className="block text-lime">PLAY ON-CHAIN.</span>
          </h1>

          <p className="text-pretty mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Thirty-second arcade games with one persistent Arcade Pass, a shared leaderboard, and
            payouts that settle in the same hand. No bridges, no backend, no house black box.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/play/cards" className="btn btn-primary btn-lg">
              Play Blackjack <ArrowUpRight size={18} />
            </Link>
            <Link href="/leaderboard" className="btn btn-secondary btn-lg">
              See leaderboard
            </Link>
          </div>

          <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5 text-sm text-muted">
            {["Free practice rounds", "2.5x natural blackjack", "Same-transaction payouts"].map(
              (item) => (
                <li key={item} className="inline-flex items-center gap-2">
                  <Check size={14} className="text-lime" />
                  {item}
                </li>
              ),
            )}
          </ul>
        </div>

        <div className="enter-up lg:col-span-5 [animation-delay:140ms]">
          <HeroDemoTable />
        </div>
      </div>
    </section>
  );
}
