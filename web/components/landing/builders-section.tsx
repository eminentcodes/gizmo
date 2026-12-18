"use client";

import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { useNetwork } from "@/components/network-provider";

export function BuildersSection() {
  const { network } = useNetwork();
  const buildSteps = [
    `Import ${network.arcadePkg} for the shared record types.`,
    "Register once through gizmo/hub with your game metadata and wager limits.",
    "Report settled rounds from your own realm. The hub verifies the caller path.",
  ];

  return (
    <section id="builders" className="wrap scroll-mt-24 pb-6">
      <div className="panel-raised scroll-reveal overflow-hidden">
        <div className="bulbs opacity-60" />
        <div className="grid lg:grid-cols-12">
          <div className="p-6 sm:p-9 lg:col-span-6 lg:p-10">
            <p className="label text-lime">For Gno builders</p>
            <h2 className="display mt-4 text-3xl text-paper sm:text-4xl">
              BUILD A CABINET. KEEP THE PLAYERS.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted">
              A game realm does not need its own profile system, leaderboard, or escrow boilerplate.
              Implement the shared match shape, register your module path with the hub, and every Gizmo
              player arrives with a history.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-paper/90">
              {buildSteps.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-lime" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap gap-3">
              <a href={network.links.docs} target="_blank" rel="noreferrer" className="btn btn-primary">
                Read Gno docs <ArrowUpRight size={16} />
              </a>
              <a href={network.links.hub} target="_blank" rel="noreferrer" className="btn btn-secondary">
                Inspect the hub
              </a>
            </div>

            <div className="mt-8 border-t border-ink-700/80 pt-5 font-mono text-[0.66rem] leading-relaxed text-muted">
              <p>
                <span className="text-paper">Now:</span> Gizmo Cards on the hub
              </p>
              <p className="mt-1">
                <span className="text-paper">Next:</span> High-Low, GnoDice, Mines
              </p>
              <p className="mt-1">
                <span className="text-paper">Then:</span> open submissions and creator fee share
              </p>
            </div>
          </div>

          <div className="border-t border-ink-700 bg-ink-950/70 lg:col-span-6 lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between border-b border-ink-700 px-5 py-3.5">
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-coral" />
                <span className="h-2 w-2 rounded-full bg-gold" />
                <span className="h-2 w-2 rounded-full bg-lime" />
                <span className="ml-2 font-mono text-[0.68rem] text-muted">your_game.gno</span>
              </span>
              <span className="tiny-caps text-lime">Report to hub</span>
            </div>
            <pre className="no-scrollbar overflow-x-auto p-5 font-mono text-[0.72rem] leading-[1.8] text-paper sm:p-7 sm:text-xs">
              <code>
                <span className="text-muted">{"// Your realm already settled the round."}</span>
                {"\n"}
                <span className="text-sky">hub</span>
                <span className="text-paper">.</span>
                <span className="text-lime">RecordMatch</span>
                <span className="text-paper">(</span>
                <span className="text-gold">cross</span>
                <span className="text-paper">(</span>
                <span className="text-gold">cur</span>
                <span className="text-paper">{"), "}</span>
                <span className="text-sky">arcade</span>
                <span className="text-paper">.</span>
                <span className="text-lime">MatchRecord</span>
                <span className="text-paper">{"{"}</span>
                {"\n"}
                {"    Player:  "}
                <span className="text-gold">player</span>
                <span className="text-paper">,</span>
                {"\n"}
                {"    Outcome: "}
                <span className="text-sky">arcade</span>
                <span className="text-paper">.</span>
                <span className="text-gold">OutcomeWin</span>
                <span className="text-paper">,</span>
                {"\n"}
                {"    Wager:   "}
                <span className="text-gold">wager</span>
                <span className="text-paper">,</span>
                {"\n"}
                {"    Payout:  "}
                <span className="text-gold">payout</span>
                <span className="text-paper">,</span>
                {"\n"}
                {"    Detail:  "}
                <span className="text-gold">detail</span>
                <span className="text-paper">,</span>
                {"\n"}
                <span className="text-paper">{"})"}</span>
              </code>
            </pre>
            <div className="border-t border-ink-700 px-5 py-4 font-mono text-[0.66rem] leading-relaxed text-muted sm:px-7">
              The hub fills in the game ID, practice flag, block height, XP, streak, and leaderboard rank.
              Unregistered callers are rejected by package path.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
