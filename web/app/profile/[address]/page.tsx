"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Search,
  Trophy,
} from "lucide-react";
import { AddressSigil } from "@/components/address-sigil";
import { SourceBadge } from "@/components/source-badge";
import { useNetwork } from "@/components/network-provider";
import { getLeaderboard, getPlayer, getPlayerMatches } from "@/lib/chain";
import { DEMO_LEADERBOARD, getDemoMatches, getDemoPlayer } from "@/lib/demo";
import {
  formatBps,
  formatDate,
  formatGno,
  formatNumber,
  isLikelyAddress,
  outcomeLabel,
  shortAddress,
} from "@/lib/format";
import type { DataSource, MatchRecord, PlayerProfile } from "@/lib/types";

interface ProfileState {
  profile: PlayerProfile | null;
  matches: MatchRecord[];
  rank: number | null;
  source: DataSource;
  reason?: string;
}

function ProfileSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="skeleton h-[190px] rounded-[20px]" />
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="skeleton h-[112px] rounded-[16px]" />
        ))}
      </div>
      <div className="mt-5 skeleton h-[300px] rounded-[20px]" />
    </div>
  );
}

function resultTone(outcome: string): string {
  if (outcome === "win") return "badge-lime";
  if (outcome === "push") return "badge-gold";
  return "badge-coral";
}

export default function ProfilePage() {
  const { network, ready } = useNetwork();
  const params = useParams<{ address: string }>();
  const router = useRouter();
  const rawParam = Array.isArray(params.address) ? params.address[0] : params.address;
  const rawAddress = rawParam ? decodeURIComponent(rawParam).trim() : "";
  const validAddress = isLikelyAddress(rawAddress);
  const [state, setState] = useState<ProfileState | null>(null);
  const [query, setQuery] = useState("");
  const [queryError, setQueryError] = useState("");

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    setState(null);

    if (!rawAddress) return;
    if (!isLikelyAddress(rawAddress)) {
      setState({ profile: null, matches: [], rank: null, source: "demo", reason: "Invalid address" });
      return;
    }

    const load = async () => {
      try {
        const [playerResponse, matches, board] = await Promise.all([
          getPlayer(network, rawAddress),
          getPlayerMatches(network, rawAddress, 12),
          getLeaderboard(network, 100).catch(() => []),
        ]);
        if (!alive) return;
        const profile = playerResponse.found ? playerResponse.profile : null;
        const rank = profile
          ? (board.find((entry) => entry.address === rawAddress)?.rank ?? null)
          : null;
        setState({
          profile,
          matches: profile ? matches : [],
          rank,
          source: "chain",
        });
      } catch (caught) {
        if (!alive) return;
        const demoProfile = getDemoPlayer(rawAddress);
        const demoRank = DEMO_LEADERBOARD.find((entry) => entry.address === rawAddress)?.rank ?? null;
        setState({
          profile: demoProfile,
          matches: demoProfile ? getDemoMatches(rawAddress) : [],
          rank: demoRank,
          source: "demo",
          reason: caught instanceof Error ? caught.message : "RPC unreachable",
        });
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, [network, rawAddress, ready]);

  const submitLookup = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = query.trim().toLowerCase();
    if (!isLikelyAddress(next)) {
      setQueryError("Enter a full 40-character Gno address starting with g1.");
      return;
    }
    setQueryError("");
    router.push(`/profile/${next}`);
  };

  const profile = state?.profile ?? null;
  const matches = state?.matches ?? [];
  const totalRecorded = profile ? profile.wins + profile.losses + profile.pushes : 0;
  const winPct = totalRecorded > 0 ? (profile!.wins / totalRecorded) * 100 : 0;
  const lossPct = totalRecorded > 0 ? (profile!.losses / totalRecorded) * 100 : 0;
  const pushPct = totalRecorded > 0 ? (profile!.pushes / totalRecorded) * 100 : 0;

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink-700/60 bg-ink-950/40">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="wrap relative py-11 sm:py-14">
          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-2 text-xs font-medium text-muted transition-colors hover:text-lime"
              >
                <ArrowLeft size={14} /> Back to Hall of Fame
              </Link>
              <p className="label mt-6 text-lime">The Arcade Pass</p>
              <h1 className="display mt-4 text-3xl text-paper sm:text-5xl">ONE ADDRESS. EVERY CABINET.</h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted">
                Your pass tracks live rounds, XP, streaks, and verified match history across every game
                registered with the Gizmo hub.
              </p>
            </div>

            <form onSubmit={submitLookup} className="w-full max-w-md" noValidate>
              <label htmlFor="address-lookup" className="label">
                Look up an address
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id="address-lookup"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    if (queryError) setQueryError("");
                  }}
                  className="field font-mono text-xs"
                  placeholder="g1..."
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={Boolean(queryError)}
                  aria-describedby={queryError ? "address-lookup-error" : undefined}
                />
                <button type="submit" className="btn btn-secondary btn-sm shrink-0">
                  <Search size={14} /> Look up
                </button>
              </div>
              {queryError && (
                <p id="address-lookup-error" className="mt-2 text-xs text-coral">
                  {queryError}
                </p>
              )}
            </form>
          </div>
        </div>
      </section>

      <section className="wrap py-10 sm:py-14">
        {!validAddress ? (
          <div className="panel px-6 py-14 text-center sm:py-16">
            <p className="badge badge-coral mx-auto">Invalid address</p>
            <h2 className="display mt-5 text-2xl text-paper">THAT IS NOT A GNO ADDRESS.</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
              Gno addresses start with g1 and contain 40 lowercase characters. Paste a full address in
              the lookup box above, or open a player from the leaderboard.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/leaderboard" className="btn btn-primary">
                <Trophy size={16} /> Open leaderboard
              </Link>
              <Link href="/play/cards" className="btn btn-secondary">
                Play Cards
              </Link>
            </div>
          </div>
        ) : !state ? (
          <ProfileSkeleton />
        ) : !profile ? (
          <div className="panel px-6 py-14 text-center sm:py-16">
            <SourceBadge source={state.source} reason={state.reason} />
            <h2 className="display mt-6 text-2xl text-paper sm:text-3xl">NO PASS FOR THIS ADDRESS YET.</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
              An Arcade Pass is created the first time this address settles a round in a registered Gizmo
              game. {state.source === "demo" ? "Preview data covers the sample players on the board, not this address." : "Play a hand to open this pass."}
            </p>
            <p className="num mx-auto mt-4 max-w-lg break-all rounded-[10px] border border-ink-700 bg-ink-950/70 px-3 py-2 text-xs text-muted">
              {rawAddress}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/play/cards" className="btn btn-primary">
                Open this pass in Cards
              </Link>
              <Link href="/leaderboard" className="btn btn-secondary">
                View top players
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Pass header */}
            <div className="panel-raised overflow-hidden">
              <div className="bulbs opacity-70" />
              <div className="flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-start gap-4 sm:gap-5">
                  <AddressSigil address={profile.address} size={72} className="mt-0.5" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge badge-lime">Arcade Pass</span>
                      <SourceBadge source={state.source} reason={state.reason} />
                    </div>
                    <p className="mt-3 text-lg font-semibold text-paper">
                      {shortAddress(profile.address, 12, 8)}
                    </p>
                    <p className="num mt-1 break-all text-xs text-muted">{profile.address}</p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-3 lg:flex-col lg:items-end">
                  {state.rank ? (
                    <span className="badge badge-gold">
                      <Trophy size={12} /> Rank #{state.rank} globally
                    </span>
                  ) : (
                    <span className="badge">Unranked</span>
                  )}
                  <span className="font-mono text-[0.68rem] text-muted">
                    Last settled round: {formatDate(profile.lastPlayed)}
                  </span>
                  <a
                    href={network.links.hub}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    Open in gnoweb <ExternalLink size={13} />
                  </a>
                </div>
              </div>
            </div>

            {/* Pass metrics */}
            <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-ink-700 bg-ink-700 md:grid-cols-3">
              <div className="bg-ink-800 p-5 sm:p-6">
                <p className="label">Total XP</p>
                <p className="display mt-2 text-3xl text-lime sm:text-4xl">{formatNumber(profile.xp)}</p>
                <p className="mt-2 text-xs text-muted">Current streak: {formatNumber(profile.streak)}</p>
              </div>
              <div className="bg-ink-800 p-5 sm:p-6">
                <p className="label">Win rate</p>
                <p className="display mt-2 text-3xl text-paper sm:text-4xl">{formatBps(profile.winRateBps)}</p>
                <p className="mt-2 text-xs text-muted">Best streak: {formatNumber(profile.bestStreak)} wins</p>
              </div>
              <div className="col-span-2 bg-ink-800 p-5 sm:p-6 md:col-span-1">
                <p className="label">Live record</p>
                <p className="num mt-2 text-2xl font-semibold text-paper sm:text-[1.8rem]">
                  {formatNumber(profile.wins)}W / {formatNumber(profile.losses)}L / {formatNumber(profile.pushes)}P
                </p>
                <p className="mt-2 text-xs text-muted">
                  {formatNumber(profile.gamesPlayed)} live rounds, {formatNumber(profile.practiceGames)} practice
                </p>
              </div>
              <div className="bg-ink-800 p-5 sm:p-6">
                <p className="label">Total wagered</p>
                <p className="num mt-2 text-xl font-semibold text-paper sm:text-2xl">{formatGno(profile.wagered)}</p>
                <p className="mt-2 text-xs text-muted">Across live rounds</p>
              </div>
              <div className="bg-ink-800 p-5 sm:p-6">
                <p className="label">Returned by games</p>
                <p className="num mt-2 text-xl font-semibold text-paper sm:text-2xl">{formatGno(profile.won)}</p>
                <p className="mt-2 text-xs text-muted">Stake included in payouts</p>
              </div>
              <div className="bg-ink-800 p-5 sm:p-6">
                <p className="label">Net from play</p>
                <p
                  className={`num mt-2 text-xl font-semibold sm:text-2xl ${
                    profile.won - profile.wagered > 0
                      ? "text-lime"
                      : profile.won - profile.wagered < 0
                        ? "text-coral"
                        : "text-paper"
                  }`}
                >
                  {profile.won - profile.wagered > 0 ? "+" : ""}
                  {formatGno(profile.won - profile.wagered)}
                </p>
                <p className="mt-2 text-xs text-muted">Payouts minus wagers</p>
              </div>
            </div>

            {/* Record bar */}
            <div className="mt-5 rounded-[20px] border border-ink-700 bg-ink-950/45 p-5 sm:p-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="label text-paper">Round distribution</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.68rem] text-muted">
                  <span><span className="text-lime">Wins</span> {formatNumber(profile.wins)}</span>
                  <span><span className="text-coral">Losses</span> {formatNumber(profile.losses)}</span>
                  <span><span className="text-gold">Pushes</span> {formatNumber(profile.pushes)}</span>
                </div>
              </div>
              {totalRecorded > 0 ? (
                <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-ink-800" role="img" aria-label={`${profile.wins} wins, ${profile.losses} losses, ${profile.pushes} pushes`}>
                  {winPct > 0 && <span className="bg-lime" style={{ width: `${winPct}%` }} />}
                  {lossPct > 0 && <span className="bg-coral" style={{ width: `${lossPct}%` }} />}
                  {pushPct > 0 && <span className="bg-gold" style={{ width: `${pushPct}%` }} />}
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted">No live rounds recorded yet.</p>
              )}
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-12">
              {/* Verified match history */}
              <div className="panel-flat overflow-hidden lg:col-span-8">
                <div className="flex flex-col gap-2 border-b border-ink-700/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-paper">
                    <CheckCircle2 size={16} className="text-lime" /> Verified match history
                  </div>
                  <span className="tiny-caps text-muted">Newest first, last 12</span>
                </div>

                {matches.length === 0 ? (
                  <div className="px-5 py-12 text-center">
                    <p className="font-display text-lg text-paper">NO SETTLED HANDS YET.</p>
                    <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                      Your first settled round will be written here by the game realm through the hub.
                    </p>
                    <Link href="/play/cards" className="btn btn-primary btn-sm mt-5">
                      Play Cards
                    </Link>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] border-collapse text-left">
                      <thead>
                        <tr className="border-b border-ink-700/80">
                          <th scope="col" className="tiny-caps px-5 py-3.5 font-medium text-muted">Seq</th>
                          <th scope="col" className="tiny-caps px-5 py-3.5 font-medium text-muted">Result</th>
                          <th scope="col" className="tiny-caps px-5 py-3.5 text-right font-medium text-muted">Wager</th>
                          <th scope="col" className="tiny-caps px-5 py-3.5 text-right font-medium text-muted">Return</th>
                          <th scope="col" className="tiny-caps px-5 py-3.5 font-medium text-muted">Detail</th>
                          <th scope="col" className="tiny-caps px-5 py-3.5 text-right font-medium text-muted">Block</th>
                        </tr>
                      </thead>
                      <tbody>
                        {matches.map((match) => (
                          <tr
                            key={match.seq}
                            className="border-b border-ink-700/60 last:border-b-0 hover:bg-ink-750/40"
                          >
                            <td className="num px-5 py-4 text-xs text-muted">#{match.seq}</td>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-2">
                                <span className={`badge min-w-[58px] justify-center ${resultTone(match.outcome)}`}>
                                  {outcomeLabel(match.outcome)}
                                </span>
                                {match.practice && <span className="badge">Practice</span>}
                              </div>
                            </td>
                            <td className="num px-5 py-4 text-right text-sm text-muted">
                              {match.practice ? "Free" : formatGno(match.wager)}
                            </td>
                            <td className="num px-5 py-4 text-right text-sm text-paper">
                              {match.practice ? "0 GNO" : formatGno(match.payout)}
                            </td>
                            <td className="max-w-[240px] px-5 py-4 text-sm text-muted">{match.detail}</td>
                            <td className="num px-5 py-4 text-right text-xs text-muted">
                              {formatNumber(match.height)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Pass notes */}
              <aside className="panel-flat flex flex-col p-5 sm:p-6 lg:col-span-4">
                <p className="label text-lime">How this pass stays honest</p>
                <h2 className="display mt-3 text-xl text-paper">WRITTEN BY GAMES. CHECKED BY CALLER.</h2>
                <ul className="mt-5 space-y-4 text-sm leading-relaxed text-muted">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-lime" />
                    Profiles live in gizmo/hub, not inside any single game realm.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-lime" />
                    Only registered, active game module paths can record a match.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-lime" />
                    Practice rounds appear in history but add zero XP and stay off the leaderboard.
                  </li>
                </ul>
                <div className="mt-auto pt-6">
                  <a
                    href={network.links.hub}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm btn-block"
                  >
                    Inspect hub on gnoweb <ArrowUpRight size={14} />
                  </a>
                </div>
              </aside>
            </div>
          </>
        )}
      </section>
    </>
  );
}
